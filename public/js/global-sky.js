/**
 * Live Shared "Global Sky" & Floating 2027 Wish Lanterns client.
 *
 * Connects to `/api/live` via Server-Sent Events with exponential backoff
 * (2s -> 30s) and graceful offline fallback using STARTER_WISHES.
 */

const MAX_LANTERNS = 40;
const MAX_WISH_LEN = 48;
const MAX_NAME_LEN = 14;
const DEFAULT_NAME = 'STARGAZER';
const FIREWORK_THROTTLE_MS = 500;
const RECONNECT_BASE_MS = 2000;
const RECONNECT_MAX_MS = 30000;

export const STARTER_WISHES = [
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

function generateClientId(prefix = 'c') {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      return `${prefix}-${globalThis.crypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // Fall back to Math.random when Web Crypto is unavailable.
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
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

function sanitizeColorIdx(raw) {
  const num = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(num)) return 0;
  return clamp(Math.floor(num), 0, 3);
}

function normalizeLantern(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const wish = sanitizePlainText(entry.wish, MAX_WISH_LEN);
  if (!wish) return null;
  const name = sanitizePlainText(entry.name, MAX_NAME_LEN) || DEFAULT_NAME;
  const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim().slice(0, 64) : generateClientId('l');
  const createdAt = Number.isFinite(Number(entry.createdAt)) ? Number(entry.createdAt) : Date.now();
  return {
    id,
    name,
    wish,
    colorIdx: sanitizeColorIdx(entry.colorIdx),
    createdAt,
  };
}

function cloneLantern(lantern) {
  return { ...lantern };
}

function cloneStarterWishes() {
  return STARTER_WISHES.map(cloneLantern);
}

function safeParseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export class GlobalSkyClient {
  constructor({ onPresence, onRemoteFirework, onLanternsInit, onLanternAdded, onStatusChange } = {}) {
    this._onPresence = typeof onPresence === 'function' ? onPresence : null;
    this._onRemoteFirework = typeof onRemoteFirework === 'function' ? onRemoteFirework : null;
    this._onLanternsInit = typeof onLanternsInit === 'function' ? onLanternsInit : null;
    this._onLanternAdded = typeof onLanternAdded === 'function' ? onLanternAdded : null;
    this._onStatusChange = typeof onStatusChange === 'function' ? onStatusChange : null;

    this._clientId = generateClientId('sky');
    this._connected = false;
    this._hasEmittedOffline = false;
    this._liveCount = 1;
    this._lanterns = cloneStarterWishes();
    this._seenLanternIds = new Set(this._lanterns.map((item) => item.id));
    this._remoteFireworksEnabled = true;

    this._es = null;
    this._manualDisconnect = false;
    this._backoffMs = RECONNECT_BASE_MS;
    this._reconnectTimer = null;
    this._lastFireworkSentMs = 0;

    this._handleWindowOnline = () => {
      if (this._manualDisconnect || this._es || this._connected) return;
      this._clearReconnectTimer();
      this._backoffMs = RECONNECT_BASE_MS;
      this._openStream();
    };
    this._onlineBound = false;
  }

  getClientId() {
    return this._clientId;
  }

  getState() {
    return {
      connected: this._connected,
      liveCount: this._liveCount,
      lanterns: this._lanterns.map(cloneLantern),
      remoteFireworksEnabled: this._remoteFireworksEnabled,
    };
  }

  setRemoteFireworksEnabled(enabled) {
    this._remoteFireworksEnabled = Boolean(enabled);
  }

  connect() {
    this._manualDisconnect = false;
    this._bindOnlineListener();
    if (this._es) return;
    this._clearReconnectTimer();
    this._openStream();
  }

  disconnect() {
    this._manualDisconnect = true;
    this._clearReconnectTimer();
    this._unbindOnlineListener();
    this._closeStream();
    if (this._connected) {
      this._connected = false;
      this._emitStatus();
    }
  }

  sendFirework({ xNorm, yNorm, pattern = 'random', scale = 1 } = {}) {
    if (typeof fetch !== 'function') return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

    const nowMs = Date.now();
    if (nowMs - this._lastFireworkSentMs < FIREWORK_THROTTLE_MS) {
      return false;
    }

    const parseNum = (v) => {
      if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
      if (typeof v === 'string' && v.trim() !== '') {
        const n = Number(v);
        return Number.isFinite(n) ? n : NaN;
      }
      return NaN;
    };

    const rawX = parseNum(xNorm);
    const rawY = parseNum(yNorm);
    if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) {
      return false;
    }

    const rawScale = parseNum(scale);
    const safeScale = Number.isFinite(rawScale) ? clamp(rawScale, 1, 2.8) : 1;

    this._lastFireworkSentMs = nowMs;

    const body = JSON.stringify({
      clientId: this._clientId,
      xNorm: Math.round(clamp(rawX, 0.05, 0.95) * 1000) / 1000,
      yNorm: Math.round(clamp(rawY, 0.08, 0.65) * 1000) / 1000,
      pattern: typeof pattern === 'string' && pattern ? pattern : 'random',
      scale: Math.round(safeScale * 100) / 100,
    });

    try {
      Promise.resolve(
        fetch('/api/firework', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
      ).catch(() => {
        // Fire-and-forget: swallow offline/network errors silently.
      });
    } catch {
      return false;
    }

    return true;
  }

  async releaseLantern({ name, wish, colorIdx = 0 } = {}) {
    const cleanWish = sanitizePlainText(wish, MAX_WISH_LEN);
    if (!cleanWish) {
      return { ok: false, error: 'Wish is required', lantern: null, localOnly: false };
    }

    const cleanName = sanitizePlainText(name, MAX_NAME_LEN) || DEFAULT_NAME;
    const cleanColor = sanitizeColorIdx(colorIdx);

    const createLocalFallback = () => {
      const localLantern = {
        id: generateClientId('local'),
        name: cleanName,
        wish: cleanWish,
        colorIdx: cleanColor,
        createdAt: Date.now(),
      };
      this._ingestLantern(localLantern);
      return { ok: true, lantern: cloneLantern(localLantern), localOnly: true };
    };

    if (typeof fetch !== 'function' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return createLocalFallback();
    }

    try {
      const response = await fetch('/api/lanterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: this._clientId,
          name: cleanName,
          wish: cleanWish,
          colorIdx: cleanColor,
        }),
      });

      if (response.status === 400 || response.status === 429) {
        let errorMsg = response.status === 429 ? 'Please wait before releasing another lantern' : 'Invalid wish';
        try {
          const errPayload = await response.json();
          if (errPayload && typeof errPayload.error === 'string' && errPayload.error) {
            errorMsg = errPayload.error;
          }
        } catch {
          // Keep default error message.
        }
        return { ok: false, error: errorMsg, lantern: null, localOnly: false };
      }

      if (!response.ok) {
        return createLocalFallback();
      }

      const data = await response.json();
      const serverLantern = normalizeLantern(data?.lantern);
      if (!serverLantern) {
        return createLocalFallback();
      }

      this._ingestLantern(serverLantern);
      return { ok: true, lantern: cloneLantern(serverLantern), localOnly: false };
    } catch {
      return createLocalFallback();
    }
  }

  _openStream() {
    if (typeof EventSource !== 'function') {
      this._handleStreamFailure(false);
      return;
    }

    this._closeStream();

    let es;
    try {
      es = new EventSource(`/api/live?clientId=${encodeURIComponent(this._clientId)}`);
    } catch {
      this._handleStreamFailure(true);
      return;
    }

    this._es = es;

    es.addEventListener('open', () => {
      if (this._es !== es) return;
      this._backoffMs = RECONNECT_BASE_MS;
      const changed = !this._connected;
      this._connected = true;
      this._hasEmittedOffline = false;
      if (changed) {
        this._emitStatus();
      }
    });

    es.addEventListener('init', (event) => {
      if (this._es !== es) return;
      const payload = safeParseJson(event.data);
      if (!payload || typeof payload !== 'object') return;

      const count = Number(payload.count);
      if (Number.isFinite(count) && count >= 1) {
        this._liveCount = Math.floor(count);
        this._onPresence?.(this._liveCount);
      }

      if (Array.isArray(payload.lanterns)) {
        const normalized = payload.lanterns.map(normalizeLantern).filter(Boolean);
        const serverIds = new Set(normalized.map((item) => item.id));
        const localOnly = this._lanterns.filter(
          (item) => item.id.startsWith('local-') && !serverIds.has(item.id)
        );
        const merged = [...localOnly, ...normalized].slice(0, MAX_LANTERNS);
        this._lanterns = merged.length > 0 ? merged : cloneStarterWishes();
        this._seenLanternIds = new Set(this._lanterns.map((item) => item.id));
        this._onLanternsInit?.(this._lanterns.map(cloneLantern));
      }
    });

    es.addEventListener('presence', (event) => {
      if (this._es !== es) return;
      const payload = safeParseJson(event.data);
      const count = Number(payload?.count);
      if (Number.isFinite(count) && count >= 1) {
        this._liveCount = Math.floor(count);
        this._onPresence?.(this._liveCount);
      }
    });

    es.addEventListener('firework', (event) => {
      if (this._es !== es || !this._remoteFireworksEnabled) return;
      const payload = safeParseJson(event.data);
      if (!payload || typeof payload !== 'object') return;
      const xNorm = Number(payload.xNorm);
      const yNorm = Number(payload.yNorm);
      if (!Number.isFinite(xNorm) || !Number.isFinite(yNorm)) return;
      const rawScale = Number(payload.scale);
      this._onRemoteFirework?.({
        xNorm: clamp(xNorm, 0.05, 0.95),
        yNorm: clamp(yNorm, 0.08, 0.65),
        pattern: typeof payload.pattern === 'string' ? payload.pattern : 'random',
        scale: Number.isFinite(rawScale) ? clamp(rawScale, 1, 2.8) : 1,
        ts: Number.isFinite(Number(payload.ts)) ? Number(payload.ts) : Date.now(),
      });
    });

    es.addEventListener('lantern', (event) => {
      if (this._es !== es) return;
      const lantern = normalizeLantern(safeParseJson(event.data));
      if (!lantern) return;
      this._ingestLantern(lantern);
    });

    es.addEventListener('error', () => {
      if (this._es !== es) return;
      this._closeStream();
      this._handleStreamFailure(true);
    });
  }

  _closeStream() {
    if (!this._es) return;
    try {
      this._es.close();
    } catch {
      // Ignore close errors.
    }
    this._es = null;
  }

  _handleStreamFailure(shouldRetry) {
    const wasConnected = this._connected;
    this._connected = false;
    if (wasConnected || !this._hasEmittedOffline) {
      this._hasEmittedOffline = true;
      this._emitStatus();
    }

    if (!shouldRetry || this._manualDisconnect) return;

    this._clearReconnectTimer();
    const delayMs = this._backoffMs;
    this._backoffMs = Math.min(RECONNECT_MAX_MS, this._backoffMs * 2);
    this._reconnectTimer = setTimeout(() => {
      this._reconnectTimer = null;
      if (!this._manualDisconnect) {
        this._openStream();
      }
    }, delayMs);
  }

  _clearReconnectTimer() {
    if (this._reconnectTimer !== null) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
  }

  _ingestLantern(lantern) {
    if (this._seenLanternIds.has(lantern.id)) {
      return false;
    }
    this._seenLanternIds.add(lantern.id);
    this._lanterns.unshift(lantern);
    if (this._lanterns.length > MAX_LANTERNS) {
      const removed = this._lanterns.splice(MAX_LANTERNS);
      for (const old of removed) {
        this._seenLanternIds.delete(old.id);
      }
    }
    this._onLanternAdded?.(cloneLantern(lantern));
    return true;
  }

  _emitStatus() {
    this._onStatusChange?.({
      connected: this._connected,
      liveCount: this._liveCount,
    });
  }

  _bindOnlineListener() {
    if (this._onlineBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }
    window.addEventListener('online', this._handleWindowOnline);
    this._onlineBound = true;
  }

  _unbindOnlineListener() {
    if (!this._onlineBound || typeof window === 'undefined' || typeof window.removeEventListener !== 'function') {
      return;
    }
    window.removeEventListener('online', this._handleWindowOnline);
    this._onlineBound = false;
  }
}
