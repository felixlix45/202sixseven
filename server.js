import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, '.data');
const LANTERNS_FILE = path.join(DATA_DIR, 'lanterns.json');
const TARGET_UTC_MS = Date.UTC(2027, 0, 1, 0, 0, 0);
const TARGET_ISO = '2027-01-01T00:00:00.000Z';

const MAX_LANTERNS = 40;
const MAX_WISH_LEN = 48;
const MAX_NAME_LEN = 14;
const DEFAULT_NAME = 'STARGAZER';
const HEARTBEAT_MS = 20000;
const FIREWORK_RATE_LIMIT_MS = 400;
const LANTERN_RATE_LIMIT_MS = 4000;
const RATE_MAP_PRUNE_SIZE = 500;
const RATE_MAP_TTL_MS = 60000;

const ALLOWED_PATTERNS = new Set([
  'random',
  'starburst',
  'ring',
  'six',
  'seven',
  'heart',
  'willow',
  'snowflake',
  'crown',
  'comet',
  'six_seven',
  'nova_crown',
]);

const STARTER_WISHES = [
  {
    id: 'seed-1',
    name: 'MIRA',
    wish: 'Peace, bright pixels & lucky days in 2027!',
    colorIdx: 0,
    createdAt: Date.UTC(2026, 11, 29, 4, 30, 0),
  },
  {
    id: 'seed-2',
    name: 'KAI',
    wish: 'Ship big dreams and catch every sunrise.',
    colorIdx: 1,
    createdAt: Date.UTC(2026, 11, 29, 4, 0, 0),
  },
  {
    id: 'seed-3',
    name: 'LUNA',
    wish: 'More ramen nights with my favorite crew!',
    colorIdx: 2,
    createdAt: Date.UTC(2026, 11, 29, 3, 30, 0),
  },
  {
    id: 'seed-4',
    name: 'OTTO',
    wish: 'Six-seven cheers to a fearless new year!',
    colorIdx: 3,
    createdAt: Date.UTC(2026, 11, 29, 3, 0, 0),
  },
  {
    id: 'seed-5',
    name: 'HANA',
    wish: 'Good health, kind hearts, and clear skies.',
    colorIdx: 0,
    createdAt: Date.UTC(2026, 11, 29, 2, 30, 0),
  },
  {
    id: 'seed-6',
    name: 'JULES',
    wish: 'Keep leveling up, one cozy day at a time.',
    colorIdx: 2,
    createdAt: Date.UTC(2026, 11, 29, 2, 0, 0),
  },
];

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function parseStrictNumber(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

function sanitizePlainText(raw, maxLen) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(cleaned).slice(0, maxLen).join('').trim();
}

function sanitizeClientId(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function sanitizeColorIdx(raw) {
  const num = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(num)) return 0;
  return clamp(Math.floor(num), 0, 3);
}

function sanitizeStoredLantern(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const wish = sanitizePlainText(entry.wish, MAX_WISH_LEN);
  if (!wish) return null;
  const name = sanitizePlainText(entry.name, MAX_NAME_LEN) || DEFAULT_NAME;
  const id = sanitizeClientId(entry.id) || `l-${crypto.randomBytes(6).toString('hex')}`;
  const createdAt = Number.isFinite(Number(entry.createdAt)) ? Number(entry.createdAt) : Date.now();
  return {
    id,
    name,
    wish,
    colorIdx: sanitizeColorIdx(entry.colorIdx),
    createdAt,
  };
}

function cloneStarterWishes() {
  return STARTER_WISHES.map((item) => ({ ...item }));
}

function loadLanterns() {
  try {
    if (!fs.existsSync(LANTERNS_FILE)) {
      return cloneStarterWishes();
    }
    const raw = fs.readFileSync(LANTERNS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return cloneStarterWishes();
    }
    const sanitized = parsed.map(sanitizeStoredLantern).filter(Boolean).slice(0, MAX_LANTERNS);
    return sanitized.length > 0 ? sanitized : cloneStarterWishes();
  } catch {
    return cloneStarterWishes();
  }
}

function saveLanterns(list) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = `${LANTERNS_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(list), 'utf8');
    fs.renameSync(tmpFile, LANTERNS_FILE);
  } catch {
    // Best-effort persistence: read-only or ephemeral filesystems fall back to memory.
  }
}

const sseClients = new Map();
const fireworkRateMap = new Map();
const lanternRateMap = new Map();
const lanterns = loadLanterns();

function checkRateLimit(map, key, minIntervalMs, nowMs) {
  if (map.size > RATE_MAP_PRUNE_SIZE) {
    for (const [k, ts] of map.entries()) {
      if (nowMs - ts > RATE_MAP_TTL_MS) {
        map.delete(k);
      }
    }
  }
  const lastMs = map.get(key) || 0;
  if (nowMs - lastMs < minIntervalMs) {
    return false;
  }
  map.set(key, nowMs);
  return true;
}

function formatSseEvent(event, data) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function writeSse(clientId, res, payload) {
  try {
    if (!res.writableEnded && !res.destroyed) {
      res.write(payload);
    }
  } catch {
    if (sseClients.get(clientId) === res) {
      sseClients.delete(clientId);
    }
  }
}

function broadcastEvent(event, data, excludeClientId = '') {
  const payload = formatSseEvent(event, data);
  for (const [id, clientRes] of sseClients.entries()) {
    if (excludeClientId && id === excludeClientId) continue;
    writeSse(id, clientRes, payload);
  }
}

function broadcastPresence() {
  broadcastEvent('presence', { count: sseClients.size });
}

app.use(express.json({ limit: '8kb' }));

app.use((err, _req, res, next) => {
  if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
    return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
  }
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    return res.status(413).json({ ok: false, error: 'Payload too large' });
  }
  return next(err);
});

app.get('/api/time', (_req, res) => {
  const nowMs = Date.now();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    serverNowMs: nowMs,
    serverIso: new Date(nowMs).toISOString(),
    targetUtcMs: TARGET_UTC_MS,
    targetIso: TARGET_ISO,
  });
});

app.get('/api/live', (req, res) => {
  const requestedId = sanitizeClientId(typeof req.query.clientId === 'string' ? req.query.clientId : '');
  const clientId = requestedId || `srv-${crypto.randomBytes(6).toString('hex')}`;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  req.socket?.setTimeout?.(0);
  res.flushHeaders?.();

  const existingRes = sseClients.get(clientId);
  if (existingRes && existingRes !== res) {
    try {
      existingRes.end();
    } catch {
      // Ignore already-closed socket errors.
    }
  }

  sseClients.set(clientId, res);

  writeSse(clientId, res, formatSseEvent('init', { count: sseClients.size, lanterns }));
  broadcastPresence();

  const heartbeat = setInterval(() => {
    writeSse(clientId, res, ': ping\n\n');
  }, HEARTBEAT_MS);
  heartbeat.unref?.();

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    clearInterval(heartbeat);
    if (sseClients.get(clientId) === res) {
      sseClients.delete(clientId);
      broadcastPresence();
    }
  };

  req.on('close', cleanup);
  res.on('error', cleanup);
});

app.post('/api/firework', (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: 'Invalid firework payload' });
  }

  const clientId = sanitizeClientId(body.clientId);
  const rateKey = clientId || req.ip || 'anon';
  const nowMs = Date.now();

  const rawX = parseStrictNumber(body.xNorm);
  const rawY = parseStrictNumber(body.yNorm);
  if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) {
    return res.status(400).json({ ok: false, error: 'Invalid coordinates' });
  }

  const rawScale = body.scale === undefined ? 1 : parseStrictNumber(body.scale);
  if (!Number.isFinite(rawScale)) {
    return res.status(400).json({ ok: false, error: 'Invalid scale' });
  }

  if (!checkRateLimit(fireworkRateMap, rateKey, FIREWORK_RATE_LIMIT_MS, nowMs)) {
    return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
  }

  const pattern =
    typeof body.pattern === 'string' && ALLOWED_PATTERNS.has(body.pattern) ? body.pattern : 'random';
  const xNorm = Math.round(clamp(rawX, 0.05, 0.95) * 1000) / 1000;
  const yNorm = Math.round(clamp(rawY, 0.08, 0.65) * 1000) / 1000;
  const scale = Math.round(clamp(rawScale, 1, 2.8) * 100) / 100;

  broadcastEvent('firework', { xNorm, yNorm, pattern, scale, ts: nowMs }, clientId);
  return res.json({ ok: true });
});

app.get('/api/lanterns', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ lanterns });
});

app.post('/api/lanterns', (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: 'Invalid lantern payload' });
  }

  const wish = sanitizePlainText(body.wish, MAX_WISH_LEN);
  if (!wish) {
    return res.status(400).json({ ok: false, error: 'Wish is required (1-48 chars)' });
  }

  const clientId = sanitizeClientId(body.clientId);
  const rateKey = clientId || req.ip || 'anon';
  const nowMs = Date.now();

  if (!checkRateLimit(lanternRateMap, rateKey, LANTERN_RATE_LIMIT_MS, nowMs)) {
    return res.status(429).json({ ok: false, error: 'Please wait before releasing another lantern' });
  }

  const name = sanitizePlainText(body.name, MAX_NAME_LEN) || DEFAULT_NAME;
  const colorIdx = sanitizeColorIdx(body.colorIdx);
  const lantern = {
    id: `l-${nowMs.toString(36)}-${crypto.randomBytes(4).toString('hex')}`,
    name,
    wish,
    colorIdx,
    createdAt: nowMs,
  };

  lanterns.unshift(lantern);
  if (lanterns.length > MAX_LANTERNS) {
    lanterns.length = MAX_LANTERNS;
  }
  saveLanterns(lanterns);
  broadcastEvent('lantern', lantern);

  return res.status(201).json({ ok: true, lantern });
});

app.use(
  express.static(PUBLIC_DIR, {
    etag: true,
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`202sixseven server listening on http://0.0.0.0:${PORT}`);
});
