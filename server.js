import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const PUBLIC_DIR = path.join(__dirname, 'public');
const TARGET_UTC_MS = Date.UTC(2027, 0, 1, 0, 0, 0);
const TARGET_ISO = '2027-01-01T00:00:00.000Z';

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
