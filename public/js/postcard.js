/**
 * 8-Bit New Year Postcard Composer & Share/Download Helpers
 * Composes a crisp 1200×675 (16:9) PNG snapshot of the live fireworks sky,
 * customized town, countdown/celebration character, and retention stats.
 */

const CARD_W = 1200;
const CARD_H = 675;
const PIXEL_FONT = "'Press Start 2P', 'Courier New', Courier, monospace";

const COLORS = {
  void: '#070516',
  voidDeep: '#050312',
  indigo: '#120a36',
  panel: 'rgba(7, 5, 22, 0.82)',
  panelSoft: 'rgba(10, 7, 30, 0.72)',
  cyan: '#00f5ff',
  pink: '#ff3b7f',
  gold: '#ffe600',
  lime: '#39ff14',
  orange: '#ff7a00',
  violet: '#c85cff',
  white: '#ffffff',
  soft: '#d5e4ff',
  muted: '#9aaed8',
};

function sanitizeInt(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback;
}

function sanitizeLabel(value, maxLen = 24, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

function drawFallbackBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, CARD_H);
  grad.addColorStop(0, '#070516');
  grad.addColorStop(0.65, '#120a36');
  grad.addColorStop(1, '#1b1145');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Deterministic pixel stars so fallback cards still feel festive
  for (let i = 0; i < 64; i += 1) {
    const sx = ((i * 197 + 43) % (CARD_W - 80)) + 40;
    const sy = ((i * 131 + 29) % 420) + 40;
    const sz = i % 7 === 0 ? 4 : 2;
    ctx.fillStyle = i % 5 === 0 ? COLORS.cyan : i % 3 === 0 ? COLORS.gold : COLORS.soft;
    ctx.fillRect(sx, sy, sz, sz);
  }
}

function drawCoverCanvas(ctx, srcCanvas, dx, dy, dw, dh) {
  if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return false;
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const srcAspect = sw / sh;
  const dstAspect = dw / dh;

  let sx = 0;
  let sy = 0;
  let sWidth = sw;
  let sHeight = sh;

  if (srcAspect > dstAspect) {
    sWidth = sh * dstAspect;
    sx = (sw - sWidth) * 0.5;
  } else {
    sHeight = sw / dstAspect;
    // Anchor portrait/tall crops to the bottom so the 2× town skyline stays in frame
    sy = Math.max(0, sh - sHeight);
  }

  try {
    ctx.drawImage(srcCanvas, sx, sy, sWidth, sHeight, dx, dy, dw, dh);
    return true;
  } catch {
    return false;
  }
}

function drawContainCanvas(ctx, srcCanvas, boxX, boxY, boxW, boxH) {
  if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const scale = Math.min(boxW / sw, boxH / sh);
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));
  const dx = Math.round(boxX + (boxW - dw) * 0.5);
  const dy = Math.round(boxY + (boxH - dh) * 0.5);

  try {
    ctx.drawImage(srcCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
    return { dx, dy, dw, dh };
  } catch {
    return null;
  }
}

function drawPixelBolt(ctx, cx, cy) {
  const size = 14;
  const half = size / 2;
  const x = Math.round(cx - half);
  const y = Math.round(cy - half);
  ctx.fillStyle = COLORS.voidDeep;
  ctx.fillRect(x + 2, y + 2, size, size);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = COLORS.void;
  ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(x + 4, y + 4, size - 8, size - 8);
}

function drawArcadeFrame(ctx) {
  // Subtle edge vignette to help frame pop over bright fireworks bursts
  ctx.fillStyle = 'rgba(7, 5, 22, 0.25)';
  ctx.fillRect(0, 0, CARD_W, 30);
  ctx.fillRect(0, CARD_H - 30, CARD_W, 30);

  // Outer void border (8px)
  ctx.lineWidth = 8;
  ctx.strokeStyle = COLORS.void;
  ctx.strokeRect(4, 4, CARD_W - 8, CARD_H - 8);

  // Gold outer neon line (4px)
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.gold;
  ctx.strokeRect(10, 10, CARD_W - 20, CARD_H - 20);

  // Dark recess (4px)
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.voidDeep;
  ctx.strokeRect(14, 14, CARD_W - 28, CARD_H - 28);

  // Pink middle neon line (3px)
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.pink;
  ctx.strokeRect(17.5, 17.5, CARD_W - 35, CARD_H - 35);

  // Cyan inner neon line (3px)
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.cyan;
  ctx.strokeRect(21.5, 21.5, CARD_W - 43, CARD_H - 43);

  // Corner bolts
  drawPixelBolt(ctx, 19, 19);
  drawPixelBolt(ctx, CARD_W - 19, 19);
  drawPixelBolt(ctx, 19, CARD_H - 19);
  drawPixelBolt(ctx, CARD_W - 19, CARD_H - 19);
}

function drawLightScanlines(ctx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let y = 0; y < CARD_H; y += 4) {
    ctx.fillRect(0, y, CARD_W, 1);
  }
}

function drawPixelPanel(ctx, x, y, w, h, borderColor, accentColor) {
  // Hard arcade drop shadow
  ctx.fillStyle = 'rgba(5, 3, 18, 0.85)';
  ctx.fillRect(x + 5, y + 5, w, h);

  // Translucent fill
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, h);

  // Primary pixel border
  ctx.lineWidth = 3;
  ctx.strokeStyle = borderColor;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);

  // Corner accent pixels
  ctx.fillStyle = accentColor;
  ctx.fillRect(x + 3, y + 3, 6, 3);
  ctx.fillRect(x + w - 9, y + 3, 6, 3);
  ctx.fillRect(x + 3, y + h - 6, 6, 3);
  ctx.fillRect(x + w - 9, y + h - 6, 6, 3);
}

function drawTopBanner(ctx, { isCelebrating, countdownText, tzLabel }) {
  const bx = 36;
  const by = 36;
  const bw = CARD_W - 72;
  const bh = 64;

  drawPixelPanel(ctx, bx, by, bw, bh, isCelebrating ? COLORS.gold : COLORS.cyan, COLORS.pink);

  // Left: "2026 → 2027"
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 22px ${PIXEL_FONT}`;
  const midY = by + bh * 0.5 + 1;

  let cursorX = bx + 22;
  const segments = [
    { text: '2026', color: COLORS.orange, shadow: '#3a0d00' },
    { text: ' → ', color: COLORS.white, shadow: COLORS.voidDeep },
    { text: '2027', color: COLORS.cyan, shadow: '#00354a' },
  ];
  for (const seg of segments) {
    ctx.fillStyle = seg.shadow;
    ctx.fillText(seg.text, cursorX + 3, midY + 3);
    ctx.fillStyle = seg.color;
    ctx.fillText(seg.text, cursorX, midY);
    cursorX += ctx.measureText(seg.text).width;
  }

  // Right: Celebration badge or countdown + tzLabel
  const safeTz = sanitizeLabel(tzLabel, 12, 'UTC').toUpperCase();
  const safeCountdown = sanitizeLabel(countdownText, 24, '');
  const statusText = isCelebrating
    ? 'HAPPY NEW YEAR 2027!'
    : safeCountdown || 'COUNTDOWN LIVE';

  ctx.textAlign = 'right';
  const tzFontSize = 11;
  ctx.font = `700 ${tzFontSize}px ${PIXEL_FONT}`;
  const tzChipW = Math.ceil(ctx.measureText(safeTz).width) + 18;
  const tzChipH = 28;
  const tzChipX = bx + bw - 20 - tzChipW;
  const tzChipY = by + (bh - tzChipH) * 0.5;

  ctx.fillStyle = '#1b1145';
  ctx.fillRect(tzChipX, tzChipY, tzChipW, tzChipH);
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.gold;
  ctx.strokeRect(tzChipX + 1, tzChipY + 1, tzChipW - 2, tzChipH - 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(safeTz, tzChipX + tzChipW * 0.5, tzChipY + tzChipH * 0.5 + 1);

  // Status badge immediately to the left of the timezone chip
  const maxStatusW = Math.max(120, tzChipX - cursorX - 36);
  let statusFontSize = isCelebrating ? 14 : 15;
  ctx.font = `700 ${statusFontSize}px ${PIXEL_FONT}`;
  while (statusFontSize > 9 && ctx.measureText(statusText).width > maxStatusW) {
    statusFontSize -= 1;
    ctx.font = `700 ${statusFontSize}px ${PIXEL_FONT}`;
  }

  ctx.textAlign = 'right';
  const statusX = tzChipX - 18;
  ctx.fillStyle = isCelebrating ? '#42001d' : COLORS.voidDeep;
  ctx.fillText(statusText, statusX + 2, midY + 2);
  ctx.fillStyle = isCelebrating ? COLORS.gold : COLORS.lime;
  ctx.fillText(statusText, statusX, midY);
}

function drawCenterStageOverlay(ctx, { isCelebrating, countdownCanvas, characterCanvas }) {
  if (isCelebrating && characterCanvas && characterCanvas.width > 0 && characterCanvas.height > 0) {
    // Subtle dark halo behind the celebrating character for contrast against fireworks
    const haloX = 390;
    const haloY = 118;
    const haloW = 420;
    const haloH = 310;
    const cx = haloX + haloW * 0.5;
    const cy = haloY + haloH * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 30, cx, cy, 220);
    grad.addColorStop(0, 'rgba(7, 5, 22, 0.55)');
    grad.addColorStop(1, 'rgba(7, 5, 22, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(haloX - 40, haloY - 20, haloW + 80, haloH + 60);

    const placed = drawContainCanvas(ctx, characterCanvas, haloX, haloY, haloW, haloH);
    if (placed) {
      const pillText = '★ SIX-SEVEN 2027 ★';
      ctx.font = `700 12px ${PIXEL_FONT}`;
      const pw = Math.ceil(ctx.measureText(pillText).width) + 28;
      const ph = 30;
      const px = Math.round((CARD_W - pw) * 0.5);
      const py = Math.min(540, placed.dy + placed.dh + 8);
      drawPixelPanel(ctx, px, py, pw, ph, COLORS.pink, COLORS.gold);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.gold;
      ctx.fillText(pillText, px + pw * 0.5, py + ph * 0.5 + 1);
    }
    return;
  }

  if (!isCelebrating && countdownCanvas && countdownCanvas.width > 0 && countdownCanvas.height > 0) {
    const frameW = 540;
    const frameH = 158;
    const fx = Math.round((CARD_W - frameW) * 0.5);
    const fy = 132;
    drawPixelPanel(ctx, fx, fy, frameW, frameH, COLORS.cyan, COLORS.pink);
    ctx.fillStyle = 'rgba(10, 7, 30, 0.45)';
    ctx.fillRect(fx + 6, fy + 6, frameW - 12, frameH - 12);
    drawContainCanvas(ctx, countdownCanvas, fx + 18, fy + 16, frameW - 36, frameH - 32);
  }
}

function drawFooterStatsStrip(ctx, { stats, customVillagerName }) {
  const fx = 36;
  const fh = 56;
  const fy = CARD_H - 36 - fh;
  const fw = CARD_W - 72;

  drawPixelPanel(ctx, fx, fy, fw, fh, COLORS.gold, COLORS.cyan);

  const stars = sanitizeInt(stats?.stars, 0);
  const stamps = sanitizeInt(stats?.stamps, 0);
  const bestCombo = sanitizeInt(stats?.bestCombo, 0);
  const zones = sanitizeInt(stats?.zones, 0);
  const vipName = sanitizeLabel(customVillagerName, 14, '');

  const items = [
    { label: `★ ${stars} STARS`, color: COLORS.gold },
    { label: `PASSPORT ${stamps}/12`, color: COLORS.cyan },
    { label: `COMBO x${bestCombo}`, color: COLORS.pink },
    { label: `ZONES ${zones}/5`, color: COLORS.lime },
  ];
  if (vipName) {
    items.push({ label: `VIP: ${vipName.toUpperCase()}`, color: COLORS.violet });
  }

  const brand = '202SIXSEVEN';
  const rightMargin = fx + fw - 20;
  ctx.textBaseline = 'middle';
  const midY = fy + fh * 0.5 + 1;

  // Draw right-aligned brand watermark
  ctx.font = `700 12px ${PIXEL_FONT}`;
  const brandW = Math.ceil(ctx.measureText(brand).width);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.voidDeep;
  ctx.fillText(brand, rightMargin + 2, midY + 2);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText(brand, rightMargin, midY);

  // Small gold dot before watermark
  const brandLeftX = rightMargin - brandW - 14;
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(brandLeftX, midY - 4, 6, 6);

  // Fit stats chips cleanly in available left space
  const startX = fx + 20;
  const availableW = Math.max(200, brandLeftX - startX - 18);

  let fontSize = 11;
  let gap = 16;
  const sep = '·';

  const measureRow = (fs, g) => {
    ctx.font = `700 ${fs}px ${PIXEL_FONT}`;
    const sepW = ctx.measureText(sep).width;
    let total = 0;
    for (let i = 0; i < items.length; i += 1) {
      total += ctx.measureText(items[i].label).width;
      if (i < items.length - 1) total += g + sepW + g * 0.4;
    }
    return { total, sepW };
  };

  let layout = measureRow(fontSize, gap);
  while (fontSize > 8 && layout.total > availableW) {
    fontSize -= 1;
    gap = Math.max(8, gap - 2);
    layout = measureRow(fontSize, gap);
  }

  ctx.textAlign = 'left';
  ctx.font = `700 ${fontSize}px ${PIXEL_FONT}`;
  let cx = startX;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    ctx.fillStyle = COLORS.voidDeep;
    ctx.fillText(item.label, cx + 2, midY + 2);
    ctx.fillStyle = item.color;
    ctx.fillText(item.label, cx, midY);
    cx += ctx.measureText(item.label).width;
    if (i < items.length - 1) {
      cx += gap * 0.7;
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(sep, cx, midY);
      cx += layout.sepW + gap * 0.7;
    }
  }
}

/**
 * Compose a crisp 1200×675 (16:9) 8-bit New Year postcard canvas.
 *
 * @param {object} opts
 * @param {HTMLCanvasElement|null} [opts.fireworksCanvas]
 * @param {HTMLCanvasElement|null} [opts.countdownCanvas]
 * @param {HTMLCanvasElement|null} [opts.characterCanvas]
 * @param {boolean} [opts.isCelebrating=false]
 * @param {string} [opts.countdownText='']
 * @param {string} [opts.tzLabel='UTC']
 * @param {{ stars?: number, stamps?: number, bestCombo?: number, zones?: number }} [opts.stats={}]
 * @param {string} [opts.customVillagerName='']
 * @returns {HTMLCanvasElement}
 */
export function composePostcardCanvas({
  fireworksCanvas = null,
  countdownCanvas = null,
  characterCanvas = null,
  isCelebrating = false,
  countdownText = '',
  tzLabel = 'UTC',
  stats = {},
  customVillagerName = '',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;

  drawFallbackBackdrop(ctx);
  drawCoverCanvas(ctx, fireworksCanvas, 0, 0, CARD_W, CARD_H);
  drawLightScanlines(ctx);
  drawCenterStageOverlay(ctx, { isCelebrating, countdownCanvas, characterCanvas });
  drawTopBanner(ctx, { isCelebrating, countdownText, tzLabel });
  drawFooterStatsStrip(ctx, { stats, customVillagerName });
  drawArcadeFrame(ctx);

  return canvas;
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = /data:([^;]+);/.exec(header || '');
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (!canvas) {
      reject(new Error('No postcard canvas provided.'));
      return;
    }
    if (typeof canvas.toBlob === 'function') {
      try {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
            return;
          }
          try {
            resolve(dataUrlToBlob(canvas.toDataURL('image/png')));
          } catch (err) {
            reject(err);
          }
        }, 'image/png');
        return;
      } catch {
        // Fallback to toDataURL below
      }
    }
    try {
      resolve(dataUrlToBlob(canvas.toDataURL('image/png')));
    } catch (err) {
      reject(err);
    }
  });
}

function triggerAnchorDownload(href, filename) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Trigger a clean PNG download via `toBlob` (falling back to `toDataURL`).
 *
 * @param {HTMLCanvasElement} canvas
 * @param {string} [filename='202sixseven-2027-postcard.png']
 * @returns {boolean}
 */
export function downloadPostcard(canvas, filename = '202sixseven-2027-postcard.png') {
  if (!canvas) return false;

  if (typeof canvas.toBlob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          try {
            triggerAnchorDownload(canvas.toDataURL('image/png'), filename);
          } catch {
            // Ignored: canvas unavailable or tainted
          }
          return;
        }
        const url = URL.createObjectURL(blob);
        triggerAnchorDownload(url, filename);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'image/png');
      return true;
    } catch {
      // Fall through to toDataURL
    }
  }

  try {
    triggerAnchorDownload(canvas.toDataURL('image/png'), filename);
    return true;
  } catch {
    return false;
  }
}

/**
 * Share the composed postcard via Web Share API (files), Clipboard image write,
 * or PNG download fallback.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {object} [opts]
 * @param {string} [opts.title]
 * @param {string} [opts.text]
 * @param {string} [opts.filename]
 * @returns {Promise<{ ok: boolean, method: 'share' | 'clipboard' | 'download', cancelled?: boolean }>}
 */
export async function sharePostcard(
  canvas,
  {
    title = '2026 → 2027 8-Bit New Year Postcard',
    text = 'Celebrating 2027 in 202sixseven!',
    filename = '202sixseven-2027-postcard.png',
  } = {}
) {
  const blob = await canvasToPngBlob(canvas);

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File === 'function'
  ) {
    const file = new File([blob], filename, { type: 'image/png' });
    let canShareFile = false;
    try {
      canShareFile = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
    } catch {
      canShareFile = false;
    }
    if (canShareFile) {
      try {
        await navigator.share({ files: [file], title, text });
        return { ok: true, method: 'share' };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { ok: false, method: 'share', cancelled: true };
        }
        // Fall through to clipboard then download
      }
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem === 'function'
  ) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return { ok: true, method: 'clipboard' };
    } catch {
      // Fall through to download
    }
  }

  downloadPostcard(canvas, filename);
  return { ok: true, method: 'download' };
}
