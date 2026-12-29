/**
 * High-Resolution Multi-Ratio 8-Bit New Year Postcard Composer & Share/Download Helpers
 * Supports 16:9 (2560×1440), 4:3 (2400×1800), 1:1 (2160×2160), 3:4 (1800×2400),
 * and 9:16 (1440×2560) crisp integer-scaled 8-bit PNG snapshots with an
 * unobstructed showcase of the 2× festive town, sky fireworks, and stats bezel.
 */

export const POSTCARD_RATIOS = [
  {
    id: '16:9',
    label: '16:9',
    title: 'Widescreen',
    fileTag: '16x9',
    width: 2560,
    height: 1440,
    cssAspect: '16 / 9',
  },
  {
    id: '4:3',
    label: '4:3',
    title: 'Classic',
    fileTag: '4x3',
    width: 2400,
    height: 1800,
    cssAspect: '4 / 3',
  },
  {
    id: '1:1',
    label: '1:1',
    title: 'Square',
    fileTag: '1x1',
    width: 2160,
    height: 2160,
    cssAspect: '1 / 1',
  },
  {
    id: '3:4',
    label: '3:4',
    title: 'Portrait',
    fileTag: '3x4',
    width: 1800,
    height: 2400,
    cssAspect: '3 / 4',
  },
  {
    id: '9:16',
    label: '9:16',
    title: 'Story',
    fileTag: '9x16',
    width: 1440,
    height: 2560,
    cssAspect: '9 / 16',
  },
];

export const DEFAULT_POSTCARD_RATIO = '16:9';

export function getPostcardRatio(ratioId = DEFAULT_POSTCARD_RATIO) {
  return (
    POSTCARD_RATIOS.find((item) => item.id === ratioId) ||
    POSTCARD_RATIOS[0]
  );
}

const PIXEL_FONT = "'Press Start 2P', 'Courier New', Courier, monospace";
const SCENE_PIXEL_SCALE = 2; // Exact 2x integer upscale for razor-sharp 8-bit pixel blocks

const COLORS = {
  void: '#070516',
  voidDeep: '#050312',
  indigo: '#120a36',
  bezel: '#090620',
  panel: 'rgba(7, 5, 22, 0.86)',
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

function drawFallbackBackdrop(ctx, cardW, sceneH) {
  const grad = ctx.createLinearGradient(0, 0, 0, sceneH);
  grad.addColorStop(0, '#070516');
  grad.addColorStop(0.65, '#120a36');
  grad.addColorStop(1, '#1b1145');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cardW, sceneH);

  // Deterministic pixel stars so fallback cards still feel festive
  for (let i = 0; i < 96; i += 1) {
    const sx = ((i * 293 + 67) % Math.max(100, cardW - 120)) + 60;
    const sy = ((i * 199 + 43) % Math.max(100, Math.floor(sceneH * 0.72))) + 60;
    const sz = i % 7 === 0 ? 8 : 4;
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

  if (Math.abs(srcAspect - dstAspect) < 0.002) {
    sx = 0;
    sy = 0;
    sWidth = sw;
    sHeight = sh;
  } else if (srcAspect > dstAspect) {
    sWidth = sh * dstAspect;
    sx = (sw - sWidth) * 0.5;
  } else {
    sHeight = sw / dstAspect;
    // Anchor portrait/tall crops to the bottom so the 2x town skyline stays in frame
    sy = Math.max(0, sh - sHeight);
  }

  try {
    ctx.imageSmoothingEnabled = false;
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
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(srcCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
    return { dx, dy, dw, dh };
  } catch {
    return null;
  }
}

function drawPixelBolt(ctx, cx, cy) {
  const size = 28;
  const half = size / 2;
  const x = Math.round(cx - half);
  const y = Math.round(cy - half);
  ctx.fillStyle = COLORS.voidDeep;
  ctx.fillRect(x + 4, y + 4, size, size);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = COLORS.void;
  ctx.fillRect(x + 4, y + 4, size - 8, size - 8);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(x + 8, y + 8, size - 16, size - 16);
}

function drawArcadeFrame(ctx, cardW, cardH) {
  // Subtle top vignette so neon frame pops cleanly over bright bursts
  ctx.fillStyle = 'rgba(7, 5, 22, 0.22)';
  ctx.fillRect(0, 0, cardW, 52);

  // Outer void border (16px)
  ctx.lineWidth = 16;
  ctx.strokeStyle = COLORS.void;
  ctx.strokeRect(8, 8, cardW - 16, cardH - 16);

  // Gold outer neon line (8px)
  ctx.lineWidth = 8;
  ctx.strokeStyle = COLORS.gold;
  ctx.strokeRect(20, 20, cardW - 40, cardH - 40);

  // Dark recess (8px)
  ctx.lineWidth = 8;
  ctx.strokeStyle = COLORS.voidDeep;
  ctx.strokeRect(28, 28, cardW - 56, cardH - 56);

  // Pink middle neon line (6px)
  ctx.lineWidth = 6;
  ctx.strokeStyle = COLORS.pink;
  ctx.strokeRect(35, 35, cardW - 70, cardH - 70);

  // Cyan inner neon line (6px)
  ctx.lineWidth = 6;
  ctx.strokeStyle = COLORS.cyan;
  ctx.strokeRect(43, 43, cardW - 86, cardH - 86);

  // Corner bolts
  drawPixelBolt(ctx, 38, 38);
  drawPixelBolt(ctx, cardW - 38, 38);
  drawPixelBolt(ctx, 38, cardH - 38);
  drawPixelBolt(ctx, cardW - 38, cardH - 38);
}

function drawLightScanlines(ctx, cardW, cardH) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let y = 0; y < cardH; y += 8) {
    ctx.fillRect(0, y, cardW, 2);
  }
}

function drawPixelPanel(ctx, x, y, w, h, borderColor, accentColor) {
  // Hard arcade drop shadow
  ctx.fillStyle = 'rgba(5, 3, 18, 0.88)';
  ctx.fillRect(x + 10, y + 10, w, h);

  // Translucent fill
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, h);

  // Primary pixel border
  ctx.lineWidth = 6;
  ctx.strokeStyle = borderColor;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

  // Corner accent pixels
  ctx.fillStyle = accentColor;
  ctx.fillRect(x + 6, y + 6, 12, 6);
  ctx.fillRect(x + w - 18, y + 6, 12, 6);
  ctx.fillRect(x + 6, y + h - 12, 12, 6);
  ctx.fillRect(x + w - 18, y + h - 12, 12, 6);
}

function drawTopBanner(ctx, cardW, { isCelebrating, countdownText, tzLabel }) {
  const isNarrowCard = cardW < 1800;
  const bx = 68;
  const by = 68;
  const bw = cardW - 136;
  const bh = isNarrowCard ? 192 : 124;

  drawPixelPanel(ctx, bx, by, bw, bh, isCelebrating ? COLORS.gold : COLORS.cyan, COLORS.pink);

  const safeTz = sanitizeLabel(tzLabel, 12, 'UTC').toUpperCase();
  const safeCountdown = sanitizeLabel(countdownText, 24, '');
  const statusText = isCelebrating
    ? 'HAPPY NEW YEAR 2027!'
    : safeCountdown || 'COUNTDOWN LIVE';

  ctx.textBaseline = 'middle';

  if (isNarrowCard) {
    // 2-row arcade marquee for 9:16 vertical cards
    const row1Y = by + 58;
    const row2Y = by + 136;

    ctx.font = `700 46px ${PIXEL_FONT}`;
    const segments = [
      { text: '2026', color: COLORS.orange, shadow: '#3a0d00' },
      { text: ' → ', color: COLORS.white, shadow: COLORS.voidDeep },
      { text: '2027', color: COLORS.cyan, shadow: '#00354a' },
    ];
    const totalTitleW = segments.reduce((sum, seg) => sum + ctx.measureText(seg.text).width, 0);
    let cursorX = Math.round(bx + (bw - totalTitleW) * 0.5);
    ctx.textAlign = 'left';
    for (const seg of segments) {
      ctx.fillStyle = seg.shadow;
      ctx.fillText(seg.text, cursorX + 5, row1Y + 5);
      ctx.fillStyle = seg.color;
      ctx.fillText(seg.text, cursorX, row1Y);
      cursorX += ctx.measureText(seg.text).width;
    }

    // Subtle divider pixel line
    ctx.fillStyle = 'rgba(0, 245, 255, 0.22)';
    ctx.fillRect(bx + 28, by + 98, bw - 56, 3);

    // Row 2: status text + timezone chip centered together
    ctx.font = `700 22px ${PIXEL_FONT}`;
    const tzChipW = Math.ceil(ctx.measureText(safeTz).width) + 36;
    const tzChipH = 48;
    const maxStatusW = Math.max(240, bw - tzChipW - 96);

    let statusFontSize = isCelebrating ? 28 : 30;
    ctx.font = `700 ${statusFontSize}px ${PIXEL_FONT}`;
    while (statusFontSize > 18 && ctx.measureText(statusText).width > maxStatusW) {
      statusFontSize -= 2;
      ctx.font = `700 ${statusFontSize}px ${PIXEL_FONT}`;
    }
    const statusW = ctx.measureText(statusText).width;
    const pairGap = 24;
    const pairStartX = Math.round(bx + (bw - (statusW + pairGap + tzChipW)) * 0.5);

    ctx.textAlign = 'left';
    ctx.fillStyle = isCelebrating ? '#42001d' : COLORS.voidDeep;
    ctx.fillText(statusText, pairStartX + 4, row2Y + 4);
    ctx.fillStyle = isCelebrating ? COLORS.gold : COLORS.lime;
    ctx.fillText(statusText, pairStartX, row2Y);

    const tzChipX = Math.round(pairStartX + statusW + pairGap);
    const tzChipY = Math.round(row2Y - tzChipH * 0.5);
    ctx.fillStyle = '#1b1145';
    ctx.fillRect(tzChipX, tzChipY, tzChipW, tzChipH);
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.gold;
    ctx.strokeRect(tzChipX + 2, tzChipY + 2, tzChipW - 4, tzChipH - 4);
    ctx.font = `700 22px ${PIXEL_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(safeTz, tzChipX + tzChipW * 0.5, tzChipY + tzChipH * 0.5 + 2);

    return by + bh;
  }

  // Single-row wide/square top banner (16:9, 4:3, 1:1, 3:4)
  const midY = by + bh * 0.5 + 2;
  ctx.textAlign = 'left';
  ctx.font = `700 42px ${PIXEL_FONT}`;

  let cursorX = bx + 42;
  const segments = [
    { text: '2026', color: COLORS.orange, shadow: '#3a0d00' },
    { text: ' → ', color: COLORS.white, shadow: COLORS.voidDeep },
    { text: '2027', color: COLORS.cyan, shadow: '#00354a' },
  ];
  for (const seg of segments) {
    ctx.fillStyle = seg.shadow;
    ctx.fillText(seg.text, cursorX + 5, midY + 5);
    ctx.fillStyle = seg.color;
    ctx.fillText(seg.text, cursorX, midY);
    cursorX += ctx.measureText(seg.text).width;
  }

  // Right timezone chip
  ctx.font = `700 22px ${PIXEL_FONT}`;
  const tzChipW = Math.ceil(ctx.measureText(safeTz).width) + 36;
  const tzChipH = 54;
  const tzChipX = bx + bw - 36 - tzChipW;
  const tzChipY = by + (bh - tzChipH) * 0.5;

  ctx.fillStyle = '#1b1145';
  ctx.fillRect(tzChipX, tzChipY, tzChipW, tzChipH);
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.gold;
  ctx.strokeRect(tzChipX + 2, tzChipY + 2, tzChipW - 4, tzChipH - 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(safeTz, tzChipX + tzChipW * 0.5, tzChipY + tzChipH * 0.5 + 2);

  // Status badge immediately to the left of the timezone chip
  const maxStatusW = Math.max(240, tzChipX - cursorX - 64);
  let statusFontSize = isCelebrating ? 28 : 30;
  ctx.font = `700 ${statusFontSize}px ${PIXEL_FONT}`;
  while (statusFontSize > 16 && ctx.measureText(statusText).width > maxStatusW) {
    statusFontSize -= 2;
    ctx.font = `700 ${statusFontSize}px ${PIXEL_FONT}`;
  }

  ctx.textAlign = 'right';
  const statusX = tzChipX - 32;
  ctx.fillStyle = isCelebrating ? '#42001d' : COLORS.voidDeep;
  ctx.fillText(statusText, statusX + 4, midY + 4);
  ctx.fillStyle = isCelebrating ? COLORS.gold : COLORS.lime;
  ctx.fillText(statusText, statusX, midY);

  return by + bh;
}

function drawCenterStageOverlay(
  ctx,
  cardW,
  sceneH,
  bannerBottomY,
  { isCelebrating, countdownCanvas, characterCanvas }
) {
  // Keep center overlay well above the 2x festive town skyline (~460px from bottom of scene)
  const townClearance = Math.min(Math.round(sceneH * 0.4), 480);
  const skyTop = bannerBottomY + 36;
  const skyBottom = Math.max(skyTop + 260, sceneH - townClearance);
  const skyAvailH = Math.max(240, skyBottom - skyTop);

  if (isCelebrating && characterCanvas && characterCanvas.width > 0 && characterCanvas.height > 0) {
    const haloW = Math.min(Math.round(cardW * 0.72), 1040);
    const haloH = Math.min(Math.round(skyAvailH * 0.76), 720);
    const haloX = Math.round((cardW - haloW) * 0.5);
    const haloY = Math.round(skyTop + Math.max(0, (skyAvailH - haloH - 76) * 0.42));

    const cx = haloX + haloW * 0.5;
    const cy = haloY + haloH * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 60, cx, cy, Math.max(haloW, haloH) * 0.55);
    grad.addColorStop(0, 'rgba(7, 5, 22, 0.58)');
    grad.addColorStop(1, 'rgba(7, 5, 22, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(haloX - 80, haloY - 40, haloW + 160, haloH + 120);

    const placed = drawContainCanvas(ctx, characterCanvas, haloX, haloY, haloW, haloH);
    if (placed) {
      const pillText = '★ SIX-SEVEN 2027 ★';
      ctx.font = `700 24px ${PIXEL_FONT}`;
      const pw = Math.ceil(ctx.measureText(pillText).width) + 56;
      const ph = 58;
      const px = Math.round((cardW - pw) * 0.5);
      const py = Math.min(skyBottom - ph, placed.dy + placed.dh + 18);
      drawPixelPanel(ctx, px, py, pw, ph, COLORS.pink, COLORS.gold);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.gold;
      ctx.fillText(pillText, px + pw * 0.5, py + ph * 0.5 + 2);
    }
    return;
  }

  if (!isCelebrating && countdownCanvas && countdownCanvas.width > 0 && countdownCanvas.height > 0) {
    const frameW = Math.min(Math.round((cardW - 144) * 0.88), 1160);
    const frameH = Math.min(Math.round(skyAvailH * 0.62), 344);
    const fx = Math.round((cardW - frameW) * 0.5);
    const fy = Math.round(skyTop + Math.max(12, (skyAvailH - frameH) * 0.36));

    drawPixelPanel(ctx, fx, fy, frameW, frameH, COLORS.cyan, COLORS.pink);
    ctx.fillStyle = 'rgba(10, 7, 30, 0.45)';
    ctx.fillRect(fx + 12, fy + 12, frameW - 24, frameH - 24);
    drawContainCanvas(ctx, countdownCanvas, fx + 34, fy + 30, frameW - 68, frameH - 60);
  }
}

function drawFooterStatsStrip(ctx, cardW, cardH, footerH, { stats, customVillagerName, ratioLabel }) {
  const isNarrowCard = cardW < 1800;
  const fx = 68;
  const fy = cardH - 68 - footerH;
  const fw = cardW - 136;

  drawPixelPanel(ctx, fx, fy, fw, footerH, COLORS.gold, COLORS.cyan);

  const stars = sanitizeInt(stats?.stars, 0);
  const stamps = sanitizeInt(stats?.stamps, 0);
  const snowmen = sanitizeInt(stats?.snowmen, 0);
  const snowScooped = sanitizeInt(stats?.snowScooped, 0);
  const zones = sanitizeInt(stats?.zones, 0);
  const vipName = sanitizeLabel(customVillagerName, 14, '');

  const items = [
    { label: `★ ${stars} STARS`, color: COLORS.gold },
    { label: `PASSPORT ${stamps}/12`, color: COLORS.cyan },
    { label: snowmen > 0 ? `⛄ ${snowmen} SNOWMEN` : `❄ ${snowScooped} SNOW`, color: COLORS.pink },
    { label: `ZONES ${zones}/5`, color: COLORS.lime },
  ];
  if (vipName) {
    items.push({ label: `VIP: ${vipName.toUpperCase()}`, color: COLORS.violet });
  }

  const brand = `202SIXSEVEN · ${ratioLabel}`;
  const sep = '·';
  ctx.textBaseline = 'middle';

  const drawChipRow = (rowItems, startX, maxW, centerY, initialFontSize, centered = false) => {
    let fontSize = initialFontSize;
    let gap = 28;
    const measure = (fs, g) => {
      ctx.font = `700 ${fs}px ${PIXEL_FONT}`;
      const sepW = ctx.measureText(sep).width;
      let total = 0;
      for (let i = 0; i < rowItems.length; i += 1) {
        total += ctx.measureText(rowItems[i].label).width;
        if (i < rowItems.length - 1) total += g + sepW + g * 0.4;
      }
      return { total, sepW };
    };
    let layout = measure(fontSize, gap);
    while (fontSize > 14 && layout.total > maxW) {
      fontSize -= 2;
      gap = Math.max(12, gap - 4);
      layout = measure(fontSize, gap);
    }

    ctx.textAlign = 'left';
    ctx.font = `700 ${fontSize}px ${PIXEL_FONT}`;
    let cx = centered ? Math.round(startX + (maxW - layout.total) * 0.5) : startX;
    for (let i = 0; i < rowItems.length; i += 1) {
      const item = rowItems[i];
      ctx.fillStyle = COLORS.voidDeep;
      ctx.fillText(item.label, cx + 3, centerY + 3);
      ctx.fillStyle = item.color;
      ctx.fillText(item.label, cx, centerY);
      cx += ctx.measureText(item.label).width;
      if (i < rowItems.length - 1) {
        cx += gap * 0.7;
        ctx.fillStyle = COLORS.muted;
        ctx.fillText(sep, cx, centerY);
        cx += layout.sepW + gap * 0.7;
      }
    }
  };

  if (isNarrowCard) {
    // Clean 2-row footer for 9:16 vertical cards
    const row1 = items.slice(0, 3);
    const row2 = items.slice(3);
    row2.push({ label: brand, color: COLORS.cyan });

    drawChipRow(row1, fx + 30, fw - 60, fy + footerH * 0.32, 22, true);

    ctx.fillStyle = 'rgba(255, 230, 0, 0.2)';
    ctx.fillRect(fx + 28, Math.round(fy + footerH * 0.52), fw - 56, 3);

    drawChipRow(row2, fx + 30, fw - 60, fy + footerH * 0.75, 20, true);
    return;
  }

  // Single-row footer for 16:9, 4:3, 1:1, 3:4
  const midY = fy + footerH * 0.5 + 2;
  const rightMargin = fx + fw - 36;

  ctx.font = `700 20px ${PIXEL_FONT}`;
  const brandW = Math.ceil(ctx.measureText(brand).width);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.voidDeep;
  ctx.fillText(brand, rightMargin + 3, midY + 3);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText(brand, rightMargin, midY);

  const brandLeftX = rightMargin - brandW - 24;
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(brandLeftX, midY - 6, 10, 10);

  const startX = fx + 36;
  const availableW = Math.max(360, brandLeftX - startX - 28);
  drawChipRow(items, startX, availableW, midY, 22, false);
}

/**
 * Compose a high-resolution, crisp 8-bit New Year postcard canvas in the
 * chosen aspect ratio (`16:9`, `4:3`, `1:1`, `3:4`, or `9:16`).
 *
 * @param {object} opts
 * @param {object|null} [opts.fireworksEngine] - Optional FireworksEngine with renderSnapshot(w, h)
 * @param {HTMLCanvasElement|null} [opts.fireworksCanvas] - Fallback live canvas
 * @param {HTMLCanvasElement|null} [opts.countdownCanvas]
 * @param {HTMLCanvasElement|null} [opts.characterCanvas]
 * @param {boolean} [opts.isCelebrating=false]
 * @param {string} [opts.countdownText='']
 * @param {string} [opts.tzLabel='UTC']
 * @param {{ stars?: number, stamps?: number, snowmen?: number, snowScooped?: number, zones?: number }} [opts.stats={}]
 * @param {string} [opts.customVillagerName='']
 * @param {string} [opts.ratio='16:9']
 * @param {boolean} [opts.crtActive=false]
 * @returns {HTMLCanvasElement}
 */
export function composePostcardCanvas({
  fireworksEngine = null,
  fireworksCanvas = null,
  countdownCanvas = null,
  characterCanvas = null,
  isCelebrating = false,
  countdownText = '',
  tzLabel = 'UTC',
  stats = {},
  customVillagerName = '',
  ratio = DEFAULT_POSTCARD_RATIO,
  crtActive = false,
} = {}) {
  const preset = getPostcardRatio(ratio);
  const cardW = preset.width;
  const cardH = preset.height;
  const isNarrowCard = cardW < 1800;
  const footerH = isNarrowCard ? 152 : 108;

  // Reserve a dedicated bottom bezel for the stats strip so the 2x festive town is 100% unobstructed
  const bezelH = 68 + footerH + 16;
  const sceneOutH = cardH - bezelH;
  const sceneRenderW = Math.round(cardW / SCENE_PIXEL_SCALE);
  const sceneRenderH = Math.round(sceneOutH / SCENE_PIXEL_SCALE);

  const canvas = document.createElement('canvas');
  canvas.width = cardW;
  canvas.height = cardH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;

  // Fill entire card & bottom arcade bezel
  ctx.fillStyle = COLORS.bezel;
  ctx.fillRect(0, 0, cardW, cardH);

  drawFallbackBackdrop(ctx, cardW, sceneOutH);

  // Prefer native high-res aspect-matched snapshot directly from FireworksEngine
  let sceneSource = null;
  if (fireworksEngine && typeof fireworksEngine.renderSnapshot === 'function') {
    try {
      sceneSource = fireworksEngine.renderSnapshot(sceneRenderW, sceneRenderH);
    } catch {
      sceneSource = null;
    }
  }
  if (!sceneSource) {
    sceneSource = fireworksCanvas;
  }

  drawCoverCanvas(ctx, sceneSource, 0, 0, cardW, sceneOutH);

  // Crisp pixel separator between festive snowy ground and the stats bezel
  ctx.fillStyle = COLORS.voidDeep;
  ctx.fillRect(0, sceneOutH, cardW, 6);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(46, sceneOutH, cardW - 92, 3);

  if (crtActive) {
    drawLightScanlines(ctx, cardW, cardH);
  }

  const bannerBottomY = drawTopBanner(ctx, cardW, { isCelebrating, countdownText, tzLabel });
  drawCenterStageOverlay(ctx, cardW, sceneOutH, bannerBottomY, {
    isCelebrating,
    countdownCanvas,
    characterCanvas,
  });
  drawFooterStatsStrip(ctx, cardW, cardH, footerH, {
    stats,
    customVillagerName,
    ratioLabel: preset.label,
  });
  drawArcadeFrame(ctx, cardW, cardH);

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
