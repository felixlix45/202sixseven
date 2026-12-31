/**
 * pixelart.js — Crisp 8-bit pixel-art canvas renderers for 2026 -> 2027 ("Six-Seven!")
 * Exports:
 *   - CountdownRenderer
 *   - CharacterStage
 */

// =============================================================================
// 1. CRISP 8-BIT BITMAP PIXEL FONTS
// =============================================================================

/**
 * Bold 7x9 arcade display digits (plus 4x9 colon) with beveled corners.
 */
const FONT_7X9 = {
  '0': [
    '.XXXXX.',
    'XXXXXXX',
    'XX...XX',
    'XX..XXX',
    'XX.XXXX',
    'XXXX.XX',
    'XX...XX',
    'XXXXXXX',
    '.XXXXX.',
  ],
  '1': [
    '...XXX.',
    '..XXXX.',
    '.XXXXX.',
    '...XXX.',
    '...XXX.',
    '...XXX.',
    '...XXX.',
    'XXXXXXX',
    'XXXXXXX',
  ],
  '2': [
    '.XXXXX.',
    'XXXXXXX',
    'XX...XX',
    '....XXX',
    '..XXXX.',
    '.XXXX..',
    'XXX....',
    'XXXXXXX',
    'XXXXXXX',
  ],
  '3': [
    '.XXXXX.',
    'XXXXXXX',
    'XX...XX',
    '...XXX.',
    '...XXX.',
    '.....XX',
    'XX...XX',
    'XXXXXXX',
    '.XXXXX.',
  ],
  '4': [
    '...XXX.',
    '..XXXX.',
    '.XX.XX.',
    'XX..XX.',
    'XXXXXXX',
    'XXXXXXX',
    '....XX.',
    '....XX.',
    '....XX.',
  ],
  '5': [
    'XXXXXXX',
    'XXXXXXX',
    'XX.....',
    'XXXXXX.',
    '.XXXXXX',
    '.....XX',
    'XX...XX',
    'XXXXXXX',
    '.XXXXX.',
  ],
  '6': [
    '..XXXX.',
    '.XXXXXX',
    'XX.....',
    'XXXXXX.',
    'XXXXXXX',
    'XX...XX',
    'XX...XX',
    'XXXXXXX',
    '.XXXXX.',
  ],
  '7': [
    'XXXXXXX',
    'XXXXXXX',
    'XX...XX',
    '....XX.',
    '...XX..',
    '..XX...',
    '..XX...',
    '..XX...',
    '..XX...',
  ],
  '8': [
    '.XXXXX.',
    'XXXXXXX',
    'XX...XX',
    '.XXXXX.',
    '.XXXXX.',
    'XX...XX',
    'XX...XX',
    'XXXXXXX',
    '.XXXXX.',
  ],
  '9': [
    '.XXXXX.',
    'XXXXXXX',
    'XX...XX',
    'XXXXXXX',
    '.XXXXXX',
    '.....XX',
    'XX...XX',
    'XXXXXX.',
    '.XXXX..',
  ],
  ':': [
    '....',
    '....',
    '.XX.',
    '.XX.',
    '....',
    '.XX.',
    '.XX.',
    '....',
    '....',
  ],
};

/**
 * Crisp 5x7 pixel font for arcade labels and celebratory pixel banners.
 */
const FONT_5X7 = {
  A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  B: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
  C: ['.XXXX', 'X....', 'X....', 'X....', 'X....', 'X....', '.XXXX'],
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  F: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....'],
  G: ['.XXXX', 'X....', 'X....', 'X..XX', 'X...X', 'X...X', '.XXXX'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  I: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', 'XXXXX'],
  J: ['..XXX', '...X.', '...X.', '...X.', 'X..X.', 'X..X.', '.XX..'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  L: ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X', 'X...X', 'X...X'],
  N: ['X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X', 'X...X'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
  Q: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X.X.X', 'X..X.', '.XX.X'],
  R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
  S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
  T: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  V: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
  W: ['X...X', 'X...X', 'X...X', 'X...X', 'X.X.X', 'XX.XX', 'X...X'],
  X: ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'],
  Y: ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
  Z: ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
  '0': ['.XXX.', 'X..XX', 'X.X.X', 'X.X.X', 'XX..X', 'X...X', '.XXX.'],
  '1': ['..X..', '.XX..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
  '2': ['.XXX.', 'X...X', '....X', '..XX.', '.X...', 'X....', 'XXXXX'],
  '3': ['XXXX.', '....X', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
  '4': ['X...X', 'X...X', 'X...X', 'XXXXX', '....X', '....X', '....X'],
  '5': ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.'],
  '6': ['.XXX.', 'X....', 'XXXX.', 'X...X', 'X...X', 'X...X', '.XXX.'],
  '7': ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...', '.X...'],
  '8': ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'],
  '9': ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '...X.', '.XX..'],
  '!': ['..X..', '..X..', '..X..', '..X..', '..X..', '.....', '..X..'],
  ':': ['.....', '..X..', '..X..', '.....', '..X..', '..X..', '.....'],
  '-': ['.....', '.....', '.....', 'XXXXX', '.....', '.....', '.....'],
  '+': ['.....', '..X..', '..X..', 'XXXXX', '..X..', '..X..', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '..X..', '..X..'],
  '*': ['..X..', 'X.X.X', '.XXX.', 'XXXXX', '.XXX.', 'X.X.X', '..X..'],
  '>': ['..X..', '...X.', 'XXXXX', '...X.', '..X..', '.....', '.....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

// =============================================================================
// 2. JOYFUL 8-BIT ARCADE COLOR RAMPS & DRAWING PRIMITIVES
// =============================================================================

const ARCADE_RAMPS = [
  // Electric Cyan
  { hi: '#d6ffff', main: '#2ef2ff', shade: '#00b4d8', deep: '#0077a8', glow: '#2ef2ff' },
  // Sunny Arcade Gold
  { hi: '#fff9c4', main: '#ffd93d', shade: '#ff9f1c', deep: '#d96b00', glow: '#ffd93d' },
  // Hot Neon Magenta
  { hi: '#ffd1eb', main: '#ff3b9a', shade: '#d6146e', deep: '#8f0a4b', glow: '#ff3b9a' },
  // Neon Lime Mint
  { hi: '#e2ffcf', main: '#55ff6e', shade: '#18c94b', deep: '#0b8a34', glow: '#55ff6e' },
  // Arcade Tangerine
  { hi: '#ffe5b8', main: '#ff7b29', shade: '#e04810', deep: '#9e2605', glow: '#ff7b29' },
  // Electric Lavender
  { hi: '#f0d9ff', main: '#b967ff', shade: '#8338ec', deep: '#5518b0', glow: '#b967ff' },
];

const RAMP_GOLD_RAINBOW = {
  hi: '#ffffff',
  main: '#ffe44d',
  shade: '#ffaa00',
  deep: '#d46a00',
  glow: '#ffe44d',
};

const RAMP_SIX_FIRE = {
  hi: '#ffe3b3',
  main: '#ff6a1a',
  shade: '#ff2478',
  deep: '#a60e4d',
  glow: '#ff5252',
};

const OUTLINE_DARK = '#0d071c';
const SHADOW_DARK = '#1b0d38';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function easeOutBackStepped(t, steps = 18) {
  const qt = Math.floor(clamp(t, 0, 1) * steps) / steps;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(qt - 1, 3) + c1 * Math.pow(qt - 1, 2);
}

function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function dynamicRainbowRamp(hueDeg) {
  return {
    hi: hslToHex(hueDeg, 100, 88),
    main: hslToHex(hueDeg, 100, 58),
    shade: hslToHex(hueDeg + 14, 92, 44),
    deep: hslToHex(hueDeg + 22, 88, 30),
    glow: hslToHex(hueDeg, 100, 62),
  };
}

/**
 * Draw a crisp 7x9 arcade glyph with 3D stepped shadow, 1px dark outline,
 * multi-band stepped shading, bright top-left pixel highlights, and optional diagonal glint.
 */
function drawGlyph7x9(ctx, ch, x, y, px, ramp, opts = {}) {
  const rows = FONT_7X9[ch];
  if (!rows) return;
  const h = rows.length;
  const w = rows[0].length;
  const ox = Math.round(x);
  const oy = Math.round(y);
  const shadowOffX = opts.shadowX ?? 2;
  const shadowOffY = opts.shadowY ?? 2;
  const outline = opts.outline ?? OUTLINE_DARK;
  const shadow = opts.shadow ?? SHADOW_DARK;
  const shimmerPos = opts.shimmerPos ?? -99;

  // 1. 3D stepped drop shadow
  ctx.fillStyle = shadow;
  for (let r = 0; r < h; r++) {
    const row = rows[r];
    for (let c = 0; c < w; c++) {
      if (row[c] === 'X') {
        ctx.fillRect(ox + (c + shadowOffX) * px, oy + (r + shadowOffY) * px, px, px);
        if (shadowOffY >= 2) {
          ctx.fillRect(ox + (c + shadowOffX - 1) * px, oy + (r + shadowOffY) * px, px, px);
        }
      }
    }
  }

  // 2. Dark 1-pixel outline (8-directional stamp for clean arcade readability)
  ctx.fillStyle = outline;
  for (let r = 0; r < h; r++) {
    const row = rows[r];
    for (let c = 0; c < w; c++) {
      if (row[c] === 'X') {
        ctx.fillRect(ox + (c - 1) * px, oy + (r - 1) * px, px * 3, px * 3);
      }
    }
  }

  // 3. Multi-tone stepped bevel fill + top-left highlights + optional glint
  for (let r = 0; r < h; r++) {
    const row = rows[r];
    for (let c = 0; c < w; c++) {
      if (row[c] !== 'X') continue;
      const aboveOpen = r === 0 || rows[r - 1][c] !== 'X';
      const leftOpen = c === 0 || row[c - 1] !== 'X';
      const belowOpen = r === h - 1 || rows[r + 1][c] !== 'X';

      let color = ramp.main;
      if (r >= h - 2 || belowOpen) {
        color = r === h - 1 ? ramp.deep : ramp.shade;
      } else if (r >= Math.floor(h * 0.58)) {
        color = ramp.shade;
      }

      // Bright top-left pixel highlights
      if (aboveOpen || (leftOpen && r <= 3)) {
        color = ramp.hi;
      }

      // Optional diagonal shimmer band (e.g. shimmering gold '7')
      if (shimmerPos > -20) {
        const diag = c + r * 0.8;
        if (Math.abs(diag - shimmerPos) < 1.25) {
          color = '#ffffff';
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(ox + c * px, oy + r * px, px, px);
    }
  }
}

/**
 * Draw centered 5x7 crisp pixel string with dark outline and stepped shadow.
 */
function drawText5x7(ctx, text, centerX, topY, px, color, outlineColor = OUTLINE_DARK, shadowColor = SHADOW_DARK) {
  const str = String(text).toUpperCase();
  const charW = 5;
  const gap = 1;
  const totalCols = str.length * (charW + gap) - gap;
  const startX = Math.round(centerX - (totalCols * px) / 2);
  const startY = Math.round(topY);

  // Drop shadow + outline pass
  for (let i = 0; i < str.length; i++) {
    const glyph = FONT_5X7[str[i]] || FONT_5X7[' '];
    const gx = startX + i * (charW + gap) * px;

    if (shadowColor) {
      ctx.fillStyle = shadowColor;
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (glyph[r][c] === 'X') {
            ctx.fillRect(gx + (c + 1) * px, startY + (r + 2) * px, px, px);
          }
        }
      }
    }

    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (glyph[r][c] === 'X') {
            ctx.fillRect(gx + (c - 1) * px, startY + (r - 1) * px, px * 3, px * 3);
          }
        }
      }
    }
  }

  // Foreground fill pass (with bright top-pixel accent)
  for (let i = 0; i < str.length; i++) {
    const glyph = FONT_5X7[str[i]] || FONT_5X7[' '];
    const gx = startX + i * (charW + gap) * px;
    const fillCol = typeof color === 'function' ? color(i, str.length) : color;
    ctx.fillStyle = fillCol;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === 'X') {
          ctx.fillRect(gx + c * px, startY + r * px, px, px);
        }
      }
    }
  }
}

/**
 * Draw a 4-point 8-bit twinkling pixel star.
 * phase: 0 (tiny dot), 1 (plus), 2 (full star with white core)
 */
function drawPixelStar(ctx, cx, cy, phase, px, color, core = '#ffffff') {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const p = Math.max(1, Math.round(px));
  ctx.fillStyle = color;
  if (phase <= 0) {
    ctx.fillRect(x, y, p, p);
    return;
  }
  if (phase === 1) {
    ctx.fillRect(x - p, y, p * 3, p);
    ctx.fillRect(x, y - p, p, p * 3);
    ctx.fillStyle = core;
    ctx.fillRect(x, y, p, p);
    return;
  }
  // Full 5x5 pixel sparkle
  ctx.fillRect(x - p * 2, y, p * 5, p);
  ctx.fillRect(x, y - p * 2, p, p * 5);
  ctx.fillStyle = core;
  ctx.fillRect(x - p, y, p * 3, p);
  ctx.fillRect(x, y - p, p, p * 3);
}

/**
 * Draw an authentic stepped Bresenham midpoint pixel circle ring (no smooth strokes).
 */
function drawPixelCircleRing(ctx, cx, cy, radiusCells, px, color, alpha = 1) {
  const r = Math.round(radiusCells);
  if (r <= 1) return;
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = color;

  let x = r;
  let y = 0;
  let err = 1 - x;

  const plot = (dx, dy) => {
    ctx.fillRect(ox + dx * px, oy + dy * px, px, px);
  };

  while (x >= y) {
    plot(x, y);
    plot(y, x);
    plot(-y, x);
    plot(-x, y);
    plot(-x, -y);
    plot(-y, -x);
    plot(y, -x);
    plot(x, -y);
    y++;
    if (err < 0) {
      err += 2 * y + 1;
    } else {
      x--;
      err += 2 * (y - x + 1);
    }
  }
  ctx.globalAlpha = prevAlpha;
}

/**
 * Draw a chunky stepped-corner 8-bit pixel plate/tile (used for year tiles and mobile cards).
 */
function drawPixelTile(ctx, x, y, cols, rows, px, style) {
  const ox = Math.round(x);
  const oy = Math.round(y);
  const {
    fill = '#1a1038',
    border = '#2ef2ff',
    hi = '#ffffff',
    shade = '#0f0824',
    outline = OUTLINE_DARK,
  } = style;

  // Drop shadow
  ctx.fillStyle = SHADOW_DARK;
  ctx.fillRect(ox + 2 * px, oy + 2 * px, (cols - 1) * px, rows * px);
  ctx.fillRect(ox + px, oy + 3 * px, cols * px, (rows - 1) * px);

  // Outer black notched border
  ctx.fillStyle = outline;
  ctx.fillRect(ox + px, oy, (cols - 2) * px, rows * px);
  ctx.fillRect(ox, oy + px, cols * px, (rows - 2) * px);

  // Colored bevel frame
  ctx.fillStyle = border;
  ctx.fillRect(ox + px, oy + px, (cols - 2) * px, (rows - 2) * px);

  // Top & left bright bevel highlight
  ctx.fillStyle = hi;
  ctx.fillRect(ox + 2 * px, oy + px, (cols - 4) * px, px);
  ctx.fillRect(ox + px, oy + 2 * px, px, (rows - 4) * px);

  // Bottom & right deep bevel shade
  ctx.fillStyle = shade;
  ctx.fillRect(ox + 2 * px, oy + (rows - 2) * px, (cols - 3) * px, px);
  ctx.fillRect(ox + (cols - 2) * px, oy + 2 * px, px, (rows - 3) * px);

  // Inner plate fill
  ctx.fillStyle = fill;
  ctx.fillRect(ox + 2 * px, oy + 2 * px, (cols - 4) * px, (rows - 4) * px);
}

/**
 * Draw a character-mapped 8-bit pixel matrix sprite.
 */
function drawSprite(ctx, matrix, palette, ox, oy, px, opts = {}) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const flipX = Boolean(opts.flipX);
  const flipY = Boolean(opts.flipY);
  const baseX = Math.round(ox);
  const baseY = Math.round(oy);

  for (let r = 0; r < rows; r++) {
    const row = matrix[flipY ? rows - 1 - r : r];
    for (let c = 0; c < cols; c++) {
      const ch = row[flipX ? cols - 1 - c : c];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(baseX + c * px, baseY + r * px, px, px);
    }
  }
}

// =============================================================================
// 3. 8-BIT SPRITE MATRICES (CHARACTER FACE, PARTY HAT, EXPRESSIONS, HANDS)
// =============================================================================

const CHAR_PALETTE = {
  K: '#120a24', // Deep arcade outline
  S: '#ffca92', // Skin mid
  L: '#ffe7c4', // Skin bright highlight
  D: '#e5985e', // Skin warm shade
  C: '#bc6d40', // Deep skin / ear shadow
  H: '#3a226a', // Hair base (retro cosmic indigo)
  h: '#6845b8', // Hair highlight
  I: '#9e7df7', // Hair specular shine
  W: '#ffffff', // Pure white
  P: '#ff6495', // Rosy cheek / tongue
  p: '#ffa8c6', // Rosy cheek highlight
  T: '#2ef2ff', // Collar / cuff electric cyan
  t: '#0d9eb8', // Collar / cuff shade
  Y: '#ffd93d', // Arcade gold
  y: '#f29f05', // Gold shade
  M: '#ff2e88', // Party hat hot magenta
  m: '#b31259', // Party hat magenta shade
  B: '#38f2ff', // Party hat bright cyan
  b: '#0c9ebe', // Party hat cyan shade
  R: '#2e0824', // Open mouth interior
  G: '#0a0a16', // Sunglasses black frame
  g: '#20223b', // Sunglasses dark lens
  A: '#80f8ff', // Sunglasses glint cyan
  Z: '#4df4ff', // Sweatdrop / shock cyan
};

// 30w x 24h symmetric shaded 8-bit character head with hair, ears, collar
const SPRITE_FACE_BASE = [
  '..........KKKK..KKKK..........',
  '........KKhHHKKKKHHhKK........',
  '......KKhIHHHHhhHHHHhKK.......',
  '.....KhhIHHHHHHHHHHHHhHK......',
  '....KHHhHHHHHHHHHHHHHHhHK.....',
  '...KHHHHHHHHHHHHHHHHHHHHHK....',
  '...KHHhHHKKKLLLLLLKKKHHHHK....',
  '..KHHHHKKLLLLLLLLLLSSKKHHHK...',
  '..KHHHKLLLLLLLLLLSSSSSSKHHK...',
  '..KHHKLLLLLLLLSSSSSSSSSDKKK...',
  '..KHKLLLLLLLSSSSSSSSSSSSDKHK..',
  '.KKKLLLLLLSSSSSSSSSSSSSSSDKKK.',
  'KLSKLLLLLLSSSSSSSSSSSSSSSDKSDK',
  'KCSKLLLLLLSSSSSSSSSSSSSSSDKSCK',
  'KDSKLLLLLSSSSSSSSSSSSSSSSDKCDK',
  '.KKKLLLLSSSSSSSSSSSSSSSSSDKKK.',
  '..KKLLLSSSSSSSSSSSSSSSSSDDKK..',
  '...KKLLSSSSSSSSSSSSSSSSDDKK...',
  '....KKLSSSSSSSSSSSSSSSDDKK....',
  '.....KKKSSSSSSSSSSSSSDKKK.....',
  '.......KKKSSDDDDDDSSKKK.......',
  '.........KKKKDDDDKKKK.........',
  '.........KKtTTYYTTtKK.........',
  '..........KKKKKKKKKK..........',
];

// 18w x 11h festive diagonal-striped party hat (sits cleanly on top of head)
const SPRITE_PARTY_HAT = [
  '........KK........',
  '.......KYYK.......',
  '......KMMYYK......',
  '.....KMWMMmYK.....',
  '....KBBmMMmBBK....',
  '...KBBbBmmbBBBK...',
  '..KYYBbbBBbBYYYK..',
  '..KYYyYBBBBYyyYK..',
  '.KMMmYYYYYYYYmMMK.',
  '.KYYYYYYYYYYYYYYK.',
  '..KKKKKKKKKKKKKK..',
];

// 4x4 fluffy bouncing pixel pom-pom
const SPRITE_POM_POM = [
  '.YY.',
  'YWYY',
  'YYYY',
  '.yy.',
];

// 18w x 18h detailed 8-bit reaching/pointing hand for Phase 2 (flip 6 -> 7)
const SPRITE_HAND_REACH = [
  '......KK..........',
  '.....KLLK.........',
  '.....KLSK.KK......',
  '.....KLSKKLLK.....',
  '..KK.KLSKKLSK.KK..',
  '.KLLKKLSKKLSKKLLK.',
  '.KLSKKLSKKLSKKLSK.',
  '.KLSKKLSSKLSKKLSK.',
  '.KLSSKLSSKLSSKLSD.',
  '..KLLSSSSSSSSSSDK.',
  '..KLLLSSSSSSSSDDK.',
  '.KKLLLSSSSSSSSDDK.',
  'KLLKLLSSSSSSSSDDK.',
  'KLSSLLSSSSSSSDDDK.',
  '.KDDSSSSSSSSSDDK..',
  '..KKWTTTTTTTWKK...',
  '...KWTTtTTtTWK....',
  '...KKKKKKKKKK.....',
];

// 18w x 16h curled grabbing/flicking pixel hand for grabbing 6 & slamming 7
const SPRITE_HAND_GRAB = [
  '....KKKKKKKKKK....',
  '...KLLKKLLKKLLK...',
  '..KLLSKLLSKLLSDK..',
  '..KLSKKLSKKLSDDK..',
  '.KKLSSSSSSSSSDDDK.',
  'KLLKLLSSSSSSSSDDK.',
  'KLSKLLSSSSSSSSDDK.',
  'KDSSLLSSSSSSSSDDK.',
  '.KDDSSSSSSSSSDDDK.',
  '..KDDSSSSSSSSDDK..',
  '...KDDSSSSSSDDK...',
  '...KKWTTTTTTWKK...',
  '....KWTTtTTtWK....',
  '....KKKKKKKKKK....',
  '..................',
  '..................',
];

// 18w x 13h expressive palms-up 8-bit weighing/juggling hand (mirrored for right hand)
const SPRITE_HAND_PALM_UP = [
  '...........KK.....',
  '..........KLLK....',
  '.........KLLSK....',
  '..KKKKKKKKLSSK....',
  '.KLLSSLLSSLLSKKK..',
  'KLLSSSSSSSSSSLLLK.',
  'KLLSSSSSSSSSSSSDK.',
  'KDDSSSSSSSSSSSDDK.',
  '.KKDDDDDDDDDDDDK..',
  '..KKWWTTTTTWWKK...',
  '...KWWTTtTTWWK....',
  '...KKKKKKKKKK.....',
  '..................',
];

// =============================================================================
// 4. COUNTDOWN RENDERER
// =============================================================================

export class CountdownRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.dpr = 1;
    this.cssWidth = 0;
    this.cssHeight = 0;
    this._lastFinalNum = null;
    this._shockwaves = [];
    this._sparks = [];
    this._lastRenderTime = 0;

    // Seed deterministic perimeter sparkles (fractional positions along frame border)
    this._borderStars = [];
    for (let i = 0; i < 18; i++) {
      const side = i % 4;
      const frac = ((i * 37) % 86 + 7) / 100;
      this._borderStars.push({
        side,
        frac,
        speed: 2.2 + (i % 5) * 0.65,
        phaseOffset: i * 1.17,
        colorIdx: i % ARCADE_RAMPS.length,
      });
    }

    this.resize();
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect
      ? this.canvas.getBoundingClientRect()
      : { width: this.canvas.width || 640, height: this.canvas.height || 240 };

    const w = Math.max(1, Math.round(rect.width || this.canvas.clientWidth || this.canvas.width || 640));
    const h = Math.max(1, Math.round(rect.height || this.canvas.clientHeight || this.canvas.height || 240));
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);

    this.dpr = dpr;
    this.cssWidth = w;
    this.cssHeight = h;

    const targetW = Math.max(1, Math.round(w * dpr));
    const targetH = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.ctx.imageSmoothingEnabled = false;
  }

  _ensureSize() {
    if (!this.canvas || !this.ctx) return false;
    const rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : null;
    if (rect && rect.width > 0 && rect.height > 0) {
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (Math.abs(w - this.cssWidth) > 1 || Math.abs(h - this.cssHeight) > 1) {
        this.resize();
      }
    }
    if (this.canvas.width <= 0 || this.canvas.height <= 0) {
      this.resize();
    }
    this.ctx.imageSmoothingEnabled = false;
    return this.canvas.width > 0 && this.canvas.height > 0;
  }

  render(state = {}) {
    if (!this._ensureSize()) return;

    const {
      days = 0,
      hours = 0,
      minutes = 0,
      seconds = 0,
      ms = 0,
      isFinalTen = false,
      isCelebration = false,
      yearLabel = '2027',
      timeMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    } = state;

    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const dt = this._lastRenderTime ? clamp((timeMs - this._lastRenderTime) / 1000, 0, 0.1) : 0.016;
    this._lastRenderTime = timeMs;

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    if (isCelebration) {
      this._renderCelebrationBanner(ctx, W, H, yearLabel, timeMs);
      return;
    }

    if (isFinalTen) {
      this._renderFinalTen(ctx, W, H, seconds, ms, yearLabel, timeMs, dt);
      return;
    }

    this._lastFinalNum = null;
    this._shockwaves.length = 0;
    this._sparks.length = 0;

    this._renderStandardCountdown(ctx, W, H, days, hours, minutes, seconds, ms, timeMs);
  }

  _renderBorderSparkles(ctx, W, H, px, timeSec, compact = false) {
    const starPx = Math.max(1, Math.floor(px * 0.75));
    const pad = Math.max(starPx * 3, Math.round(Math.min(W, H) * 0.045));
    const step = compact ? 2 : 1;
    const minWave = compact ? 0.36 : 0.28;
    for (let i = 0; i < this._borderStars.length; i += step) {
      const s = this._borderStars[i];
      const wave = (Math.sin(timeSec * s.speed + s.phaseOffset) + 1) * 0.5;
      if (wave < minWave) continue;
      const phase = wave > 0.78 ? 2 : wave > 0.52 ? 1 : 0;
      let x = 0, y = 0;
      if (s.side === 0) {
        x = pad + s.frac * (W - pad * 2);
        y = pad;
      } else if (s.side === 1) {
        x = W - pad;
        y = pad + s.frac * (H - pad * 2);
      } else if (s.side === 2) {
        x = pad + s.frac * (W - pad * 2);
        y = H - pad;
      } else {
        x = pad;
        y = pad + s.frac * (H - pad * 2);
      }
      const ramp = ARCADE_RAMPS[(s.colorIdx + Math.floor(timeSec * 0.8)) % ARCADE_RAMPS.length];
      drawPixelStar(ctx, x, y, phase, starPx, ramp.main, '#ffffff');
    }
  }

  _renderStandardCountdown(ctx, W, H, days, hours, minutes, seconds, ms, timeMs) {
    const timeSec = timeMs / 1000;
    const dStr = String(Math.max(0, Math.floor(days))).padStart(2, '0');
    const hStr = String(clamp(Math.floor(hours), 0, 99)).padStart(2, '0');
    const mStr = String(clamp(Math.floor(minutes), 0, 99)).padStart(2, '0');
    const sStr = String(clamp(Math.floor(seconds), 0, 99)).padStart(2, '0');

    const groups = [
      { value: dStr, label: 'DAYS', baseHue: 185 }, // Electric Cyan
      { value: hStr, label: 'HRS', baseHue: 45 },   // Sunny Gold
      { value: mStr, label: 'MIN', baseHue: 325 },  // Hot Magenta
      { value: sStr, label: 'SEC', baseHue: 125 },  // Neon Lime
    ];

    const isNarrow = this.cssWidth < 560;
    if (isNarrow) {
      this._renderMobileRow(ctx, W, H, groups, ms, timeSec);
    } else {
      this._renderDesktopRow(ctx, W, H, groups, ms, timeSec);
    }
  }

  _renderDesktopRow(ctx, W, H, groups, ms, timeSec) {
    // Calculate total horizontal art-pixel columns needed:
    // Each digit = 7w + 2px spacing; each colon = 4w + 2px spacing.
    const digitW = 7;
    const digitGap = 2;
    const colonW = 4;
    const colonGap = 2;

    let totalCols = 0;
    for (let g = 0; g < groups.length; g++) {
      const len = groups[g].value.length;
      totalCols += len * digitW + (len - 1) * digitGap;
      if (g < groups.length - 1) {
        totalCols += colonGap + colonW + colonGap;
      }
    }
    // Vertical columns needed: 9 (digits) + 3 (gap) + 4.5 (label) + 4 (margin/bounce) = ~21 cells
    const totalRows = 22;

    const px = Math.max(2, Math.floor(Math.min((W * 0.90) / totalCols, (H * 0.84) / totalRows)));
    const labelPx = Math.max(1, Math.floor(px * 0.52));

    this._renderBorderSparkles(ctx, W, H, Math.max(2, Math.floor(px * 0.65)), timeSec);

    const contentW = totalCols * px;
    const digitH = 9 * px;
    const labelH = 7 * labelPx;
    const labelGap = Math.max(px * 2, Math.round(px * 2.4));
    const totalH = digitH + labelGap + labelH;

    let cursorX = Math.round((W - contentW) / 2);
    const baseY = Math.round((H - totalH) / 2);

    // Subtle rainbow shift over time
    const hueDrift = (timeSec * 22) % 360;
    const colonPulseOn = ms < 520;
    let digitIndex = 0;

    for (let g = 0; g < groups.length; g++) {
      const grp = groups[g];
      const len = grp.value.length;
      const groupStartX = cursorX;
      const groupWidthPx = (len * digitW + (len - 1) * digitGap) * px;

      // Subtle stepped underline bar beneath each digit group
      const grpRamp = dynamicRainbowRamp(grp.baseHue + hueDrift);
      const barY = baseY + digitH + Math.round(px * 1.15);
      ctx.fillStyle = OUTLINE_DARK;
      ctx.fillRect(groupStartX - px, barY - Math.max(1, Math.floor(px * 0.3)), groupWidthPx + px * 2, px + Math.max(1, Math.floor(px * 0.6)));
      ctx.fillStyle = grpRamp.shade;
      ctx.fillRect(groupStartX, barY, groupWidthPx, px);
      ctx.fillStyle = grpRamp.hi;
      ctx.fillRect(groupStartX, barY, Math.round(groupWidthPx * 0.45), Math.max(1, Math.floor(px * 0.5)));

      // Draw each digit with quantized bouncing pixel wave
      for (let d = 0; d < len; d++) {
        const bounceSteps = Math.round(Math.sin(timeSec * 4.2 + digitIndex * 0.7) * 0.65);
        const dy = baseY + bounceSteps * px;
        const digitRamp = dynamicRainbowRamp(grp.baseHue + hueDrift + d * 10);
        const shimmer = ((timeSec * 9 + digitIndex * 2.3) % 18) - 4;

        drawGlyph7x9(ctx, grp.value[d], cursorX, dy, px, digitRamp, {
          shimmerPos: shimmer < 12 ? shimmer : -99,
        });

        cursorX += digitW * px;
        if (d < len - 1) cursorX += digitGap * px;
        digitIndex++;
      }

      // Crisp pixel unit label centered below group
      const groupCenterX = groupStartX + groupWidthPx / 2;
      drawText5x7(
        ctx,
        grp.label,
        groupCenterX,
        baseY + digitH + labelGap,
        labelPx,
        grpRamp.hi,
        OUTLINE_DARK,
        SHADOW_DARK
      );

      // Pulsing pixel colon between groups
      if (g < groups.length - 1) {
        cursorX += colonGap * px;
        const colonRamp = colonPulseOn
          ? dynamicRainbowRamp(50 + hueDrift)
          : { hi: '#8e7cc3', main: '#5c4b8a', shade: '#3c2e66', deep: '#241a42' };
        const colonBounce = colonPulseOn ? -Math.floor(px * 0.35) : 0;
        drawGlyph7x9(ctx, ':', cursorX, baseY + colonBounce, px, colonRamp, {
          shadowX: 1,
          shadowY: 2,
        });
        cursorX += (colonW + colonGap) * px;
      }
    }
  }

  _renderMobileRow(ctx, W, H, groups, ms, timeSec) {
    // Sleek compact single horizontal row (DD : HH : MM : SS) for narrow mobile screens (< 560px)
    // Leaves most of the phone screen open for the night sky, city skyline, Santa, and fireworks!
    const digitW = 7;
    const digitGap = 1;
    const colonW = 4;
    const colonGap = 1;

    let totalCols = 0;
    for (let g = 0; g < groups.length; g++) {
      const len = groups[g].value.length;
      totalCols += len * digitW + (len - 1) * digitGap;
      if (g < groups.length - 1) {
        totalCols += colonGap + colonW + colonGap;
      }
    }
    const colsWithPad = totalCols + 4; // 1px outline left/right + 2px shadow right
    const totalRows = 17.5;

    const px = Math.max(1, Math.floor(Math.min((W * 0.94) / colsWithPad, (H * 0.88) / totalRows)));
    const twoDigitGroupW = (2 * digitW + digitGap + 4) * px;
    const labelPx = Math.max(
      1,
      Math.min(Math.round(px * 0.52), Math.floor(twoDigitGroupW / 26))
    );

    this._renderBorderSparkles(ctx, W, H, Math.max(1, Math.floor(px * 0.55)), timeSec, true);

    const contentW = totalCols * px;
    const digitH = 9 * px;
    const labelH = 7 * labelPx;
    // Leave clean clearance below the digit 2px drop shadow before the outlined unit label
    const labelGap = Math.max(Math.round(px * 2.1), 2 * px + labelPx + 1);
    const totalVisualH = digitH + labelGap + labelH + labelPx;

    let cursorX = Math.round((W - contentW) / 2);
    const baseY = Math.round((H - totalVisualH) / 2);

    const hueDrift = (timeSec * 24) % 360;
    const colonPulseOn = ms < 520;
    let digitIndex = 0;

    for (let g = 0; g < groups.length; g++) {
      const grp = groups[g];
      const len = grp.value.length;
      const groupStartX = cursorX;
      const groupWidthPx = (len * digitW + (len - 1) * digitGap) * px;
      const grpRamp = dynamicRainbowRamp(grp.baseHue + hueDrift);

      // Draw each digit with gentle quantized bouncing wave & crisp dark outline + 3D shadow
      for (let d = 0; d < len; d++) {
        const bouncePx = Math.round(Math.sin(timeSec * 4.2 + digitIndex * 0.7) * px * 0.45);
        const dy = baseY + bouncePx;
        const digitRamp = dynamicRainbowRamp(grp.baseHue + hueDrift + d * 10);
        const shimmer = ((timeSec * 9 + digitIndex * 2.3) % 18) - 4;

        drawGlyph7x9(ctx, grp.value[d], cursorX, dy, px, digitRamp, {
          shadowX: 1,
          shadowY: 2,
          shimmerPos: shimmer < 12 ? shimmer : -99,
        });

        cursorX += digitW * px;
        if (d < len - 1) cursorX += digitGap * px;
        digitIndex++;
      }

      // Crisp outlined pixel unit label centered beneath the group
      drawText5x7(
        ctx,
        grp.label,
        groupStartX + groupWidthPx / 2,
        baseY + digitH + labelGap,
        labelPx,
        grpRamp.hi,
        OUTLINE_DARK,
        SHADOW_DARK
      );

      // Pulsing pixel colon between groups
      if (g < groups.length - 1) {
        cursorX += colonGap * px;
        const colonRamp = colonPulseOn
          ? dynamicRainbowRamp(50 + hueDrift)
          : { hi: '#9c8ad4', main: '#655399', shade: '#40326e', deep: '#241a42' };
        const colonBounce = colonPulseOn ? -Math.max(1, Math.round(px * 0.3)) : 0;
        drawGlyph7x9(ctx, ':', cursorX, baseY + colonBounce, px, colonRamp, {
          shadowX: 1,
          shadowY: 2,
        });
        cursorX += (colonW + colonGap) * px;
      }
    }
  }

  _renderFinalTen(ctx, W, H, seconds, ms, yearLabel, timeMs, dt) {
    const timeSec = timeMs / 1000;
    // Map remaining seconds/ms cleanly to 10..1
    const displayNum = clamp(ms > 0 ? Math.floor(seconds) + 1 : Math.floor(seconds), 1, 10);
    const numStr = String(displayNum);

    // Spawn a fresh pixel shockwave ring + spark burst each time the countdown number steps
    if (this._lastFinalNum !== displayNum) {
      this._lastFinalNum = displayNum;
      const hue = (displayNum * 38 + 15) % 360;
      this._shockwaves.push({
        age: 0,
        maxAge: 0.95,
        color: hslToHex(hue, 100, 62),
        color2: hslToHex((hue + 60) % 360, 100, 75),
      });
      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14 + (displayNum * 0.25);
        const speed = 75 + (i % 4) * 38;
        this._sparks.push({
          x: W / 2,
          y: H / 2,
          vx: Math.cos(angle) * speed * this.dpr,
          vy: Math.sin(angle) * speed * this.dpr,
          age: 0,
          maxAge: 0.55 + (i % 3) * 0.14,
          color: ARCADE_RAMPS[i % ARCADE_RAMPS.length].main,
        });
      }
    }

    const cx = Math.round(W / 2);
    const cy = Math.round(H / 2);
    const ringPx = Math.max(2, Math.floor(Math.min(W, H) / 72));

    // Update & draw radiating stepped pixel shockwave rings
    const maxRadiusCells = Math.ceil(Math.hypot(W, H) / (2 * ringPx));
    for (let i = this._shockwaves.length - 1; i >= 0; i--) {
      const sw = this._shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.maxAge) {
        this._shockwaves.splice(i, 1);
        continue;
      }
      const p = sw.age / sw.maxAge;
      const rad = Math.round(easeOutCubic(p) * maxRadiusCells * 0.92);
      const alpha = 1 - p;
      drawPixelCircleRing(ctx, cx, cy, rad, ringPx, sw.color, alpha);
      if (rad > 5) {
        drawPixelCircleRing(ctx, cx, cy, rad - 3, ringPx, sw.color2, alpha * 0.65);
      }
    }

    // Update & draw pixel sparks
    const sparkPx = Math.max(2, Math.floor(ringPx * 1.1));
    for (let i = this._sparks.length - 1; i >= 0; i--) {
      const sp = this._sparks[i];
      sp.age += dt;
      if (sp.age >= sp.maxAge) {
        this._sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const alpha = 1 - sp.age / sp.maxAge;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      const sx = Math.round(sp.x / sparkPx) * sparkPx;
      const sy = Math.round(sp.y / sparkPx) * sparkPx;
      ctx.fillStyle = OUTLINE_DARK;
      ctx.fillRect(sx - sparkPx, sy - sparkPx, sparkPx * 3, sparkPx * 3);
      ctx.fillStyle = sp.color;
      ctx.fillRect(sx, sy, sparkPx, sparkPx);
      ctx.globalAlpha = 1;
    }

    // Giant pulsing single-number dead-center!
    const frac = ms > 0 ? (1000 - ms) / 1000 : 0; // 0 right on tick -> 1 end of second
    const popBoost = frac < 0.22 ? 1 + (1 - frac / 0.22) * 0.22 : 1;

    const totalCols = numStr.length * 7 + (numStr.length - 1) * 2;
    const basePx = Math.max(4, Math.floor(Math.min((W * 0.62) / totalCols, (H * 0.60) / 9)));
    const maxJitter = displayNum <= 3 ? Math.max(1, Math.floor(basePx * 0.15)) : 0;
    const maxPxForH = Math.max(4, Math.floor((H - 4 - maxJitter * 2) / 12));
    const px = Math.max(4, Math.min(Math.round(basePx * popBoost), maxPxForH));

    // Rapid arcade rainbow color cycle
    const rapidHue = (timeSec * 240 + displayNum * 45) % 360;
    const ramp = dynamicRainbowRamp(rapidHue);
    const shimmer = ((timeSec * 22) % 16) - 2;

    const glyphTotalW = totalCols * px;
    const glyphTotalH = 9 * px;
    // Center the full inked silhouette (1px outline top + 9px glyph + 2px shadow bottom)
    let gx = Math.round(cx - (glyphTotalW + px) / 2);
    const gy = Math.round(cy - (glyphTotalH + px) / 2);

    // Subtle urgent jitter on last 3 seconds
    const jitterX = displayNum <= 3 ? Math.round(Math.sin(timeSec * 48) * 1) * Math.max(1, Math.floor(px * 0.15)) : 0;
    const jitterY = displayNum <= 3 ? Math.round(Math.cos(timeSec * 52) * 1) * Math.max(1, Math.floor(px * 0.15)) : 0;

    for (let i = 0; i < numStr.length; i++) {
      drawGlyph7x9(ctx, numStr[i], gx + jitterX, gy + jitterY, px, ramp, {
        shadowX: 2,
        shadowY: 2,
        shimmerPos: shimmer,
      });
      gx += 9 * px;
    }

    // Crisp arcade top/bottom prompts only when clean clearance exists around outline & shadow
    const labelPx = Math.max(1, Math.floor(Math.min(W / 120, H / 48)));
    const digitOutlineTop = gy - px + jitterY;
    const digitShadowBottom = gy + glyphTotalH + 2 * px + jitterY;
    const topSpace = digitOutlineTop;
    const bottomSpace = H - digitShadowBottom;
    if (topSpace >= labelPx * 11 && bottomSpace >= labelPx * 11) {
      drawText5x7(
        ctx,
        'FINAL COUNTDOWN!',
        cx,
        Math.max(labelPx * 2, digitOutlineTop - labelPx * 10),
        labelPx,
        (idx) => ARCADE_RAMPS[(idx + Math.floor(timeSec * 12)) % ARCADE_RAMPS.length].hi,
        OUTLINE_DARK,
        SHADOW_DARK
      );
      drawText5x7(
        ctx,
        `* ${yearLabel} INCOMING *`,
        cx,
        Math.min(H - labelPx * 10, digitShadowBottom + labelPx * 2),
        labelPx,
        '#ffd93d',
        OUTLINE_DARK,
        SHADOW_DARK
      );
    }
  }

  _renderCelebrationBanner(ctx, W, H, yearLabel, timeMs) {
    const timeSec = timeMs / 1000;
    const text = `HAPPY NEW YEAR ${yearLabel}!`;
    const cols = text.length * 6 - 1 + 4;
    const px = Math.max(1, Math.floor(Math.min((W * 0.92) / cols, (H * 0.45) / 7)));
    this._renderBorderSparkles(ctx, W, H, Math.max(2, Math.floor(px * 0.8)), timeSec);
    const bounceY = Math.round(Math.sin(timeSec * 6) * px);
    drawText5x7(
      ctx,
      text,
      W / 2,
      H / 2 - (7 * px) / 2 + bounceY,
      px,
      (i) => ARCADE_RAMPS[(i + Math.floor(timeSec * 10)) % ARCADE_RAMPS.length].main,
      OUTLINE_DARK,
      SHADOW_DARK
    );
  }
}

// =============================================================================
// 5. CHARACTER STAGE (THE 2027 SHOWSTOPPER!)
// =============================================================================

const VALID_MOODS = new Set(['smirk', 'laugh', 'wink', 'shocked', 'shades', 'hype']);

export class CharacterStage {
  constructor(canvas, { onPhaseChange, onFlipSixToSeven } = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.onPhaseChange = typeof onPhaseChange === 'function' ? onPhaseChange : null;
    this.onFlipSixToSeven = typeof onFlipSixToSeven === 'function' ? onFlipSixToSeven : null;

    this.dpr = 1;
    this.cssWidth = 0;
    this.cssHeight = 0;

    // Animation loop state
    this._rafId = null;
    this._running = false;
    this._lastTs = 0;
    this._elapsed = 0;

    // Phase state machine: 'idle' | 'rising' | 'flip_6_to_7' | 'six_seven_vibe'
    this._phase = 'idle';
    this._phaseTime = 0;
    this._flipFired = false;
    this._isSevenActive = false;

    // Reaction & mood state
    this._mood = 'smirk';
    this._reactionPop = 0;
    this._shadesProgress = 1; // 0 -> 1 slides shades down onto eyes
    this._blinkTimer = 2.6;
    this._blinkDuration = 0;

    // 6-7 weighing & bounce energy
    this._bounceBoost = 0;
    this._vibeIntro = 0; // 0 -> 1 hands sliding into view in Phase 3

    // Screen shake & banner shimmer
    this._shakeTime = 0;
    this._bannerTime = 0;

    // Pixel dust, starburst, and sparkle particles (in virtual art-pixel coordinates centered at stage origin)
    this._particles = [];
    this._dustSpawnAccum = 0;

    // Flying '6' tile physics during Phase 2 flick
    this._flyingSix = null;

    this.resize();
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect
      ? this.canvas.getBoundingClientRect()
      : { width: this.canvas.width || 640, height: this.canvas.height || 340 };

    const w = Math.max(1, Math.round(rect.width || this.canvas.clientWidth || this.canvas.width || 640));
    const h = Math.max(1, Math.round(rect.height || this.canvas.clientHeight || this.canvas.height || 340));
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);

    this.dpr = dpr;
    this.cssWidth = w;
    this.cssHeight = h;

    const targetW = Math.max(1, Math.round(w * dpr));
    const targetH = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.ctx.imageSmoothingEnabled = false;
    this._renderFrame();
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const loop = (ts) => {
      if (!this._running) return;
      const now = ts || (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const dt = clamp((now - this._lastTs) / 1000, 0, 0.08);
      this._lastTs = now;
      this._update(dt);
      this._renderFrame();
      this._rafId = requestAnimationFrame(loop);
    };
    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(loop);
    }
  }

  stop() {
    this._running = false;
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
    }
    this._rafId = null;
  }

  reset() {
    this._phase = 'idle';
    this._phaseTime = 0;
    this._flipFired = false;
    this._isSevenActive = false;
    this._mood = 'smirk';
    this._reactionPop = 0;
    this._shadesProgress = 1;
    this._bounceBoost = 0;
    this._vibeIntro = 0;
    this._shakeTime = 0;
    this._bannerTime = 0;
    this._particles.length = 0;
    this._flyingSix = null;
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  _ensureSize() {
    if (!this.canvas || !this.ctx) return false;
    const rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : null;
    if (rect && rect.width > 0 && rect.height > 0) {
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (Math.abs(w - this.cssWidth) > 1 || Math.abs(h - this.cssHeight) > 1) {
        const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        this.dpr = dpr;
        this.cssWidth = w;
        this.cssHeight = h;
        const targetW = Math.max(1, Math.round(w * dpr));
        const targetH = Math.max(1, Math.round(h * dpr));
        if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
          this.canvas.width = targetW;
          this.canvas.height = targetH;
        }
      }
    }
    this.ctx.imageSmoothingEnabled = false;
    return this.canvas.width > 0 && this.canvas.height > 0;
  }

  startSequence() {
    this.reset();
    this._ensureSize();
    this._setPhase('rising');
    this.start();
  }

  replayFlip() {
    this._isSevenActive = false;
    this._flipFired = false;
    this._flyingSix = null;
    this._shakeTime = 0;
    this._bannerTime = 0;
    this._vibeIntro = 0;
    this._setPhase('flip_6_to_7');
    this.start();
  }

  skipToVibe() {
    this.reset();
    this._ensureSize();
    this._riseProgress = 1;
    this._isSevenActive = true;
    this._flipFired = true;
    this._flyingSix = null;
    this._vibeIntro = 1;
    this._shakeTime = 0;
    this._bannerTime = 0;
    this._setPhase('six_seven_vibe');
    this.start();
  }

  setReaction(mood) {
    const nextMood = VALID_MOODS.has(mood) ? mood : 'smirk';
    this._mood = nextMood;
    this._reactionPop = 1.0;

    if (nextMood === 'shades') {
      this._shadesProgress = 0;
    } else {
      this._shadesProgress = 1;
    }

    // Burst a few mood-matched pixel sparkles around the head
    const color =
      nextMood === 'hype' ? '#ffe438'
      : nextMood === 'laugh' ? '#ff6495'
      : nextMood === 'wink' ? '#2ef2ff'
      : nextMood === 'shocked' ? '#4df4ff'
      : nextMood === 'shades' ? '#b967ff'
      : '#ffd93d';

    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7 - Math.PI / 2;
      this._spawnParticle({
        x: Math.cos(a) * 16,
        y: 62 + Math.sin(a) * 14,
        vx: Math.cos(a) * (16 + (i % 3) * 8),
        vy: Math.sin(a) * (16 + (i % 3) * 8) - 6,
        life: 0.45 + (i % 3) * 0.12,
        color,
        kind: i % 2 === 0 ? 'star' : 'dot',
      });
    }
  }

  triggerSixSevenBounce() {
    this._bounceBoost = 1.0;
    this._reactionPop = Math.max(this._reactionPop, 0.75);

    // Emit energetic orange/magenta (left '6') & gold/cyan (right '7') pixel sparkles!
    for (let i = 0; i < 12; i++) {
      const isLeft = i < 6;
      const baseX = isLeft ? -43 : 43;
      const baseY = 58;
      const angle = -Math.PI * 0.85 + ((i % 6) / 5) * Math.PI * 0.7;
      const speed = 22 + (i % 3) * 12;
      this._spawnParticle({
        x: baseX,
        y: baseY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 8,
        life: 0.55 + (i % 3) * 0.14,
        color: isLeft
          ? (i % 2 === 0 ? '#ff6a1a' : '#ff2e88')
          : (i % 2 === 0 ? '#ffe438' : '#2ef2ff'),
        kind: i % 2 === 0 ? 'star' : 'dot',
      });
    }
  }

  _setPhase(phase) {
    this._phase = phase;
    this._phaseTime = 0;
    if (this.onPhaseChange) {
      this.onPhaseChange(phase);
    }
  }

  _spawnParticle(p) {
    this._particles.push({
      x: p.x,
      y: p.y,
      vx: p.vx || 0,
      vy: p.vy || 0,
      gravity: p.gravity ?? 28,
      age: 0,
      life: p.life || 0.6,
      color: p.color || '#ffd93d',
      kind: p.kind || 'dot', // 'dot' | 'star' | 'dust'
    });
  }

  _spawnStarburst(cx, cy, count = 26) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.12;
      const speed = 26 + (i % 5) * 14;
      const palette = ['#ffe44d', '#ffffff', '#2ef2ff', '#ff2e88', '#55ff6e', '#ff9f1c'];
      this._spawnParticle({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        gravity: 34,
        life: 0.55 + (i % 4) * 0.18,
        color: palette[i % palette.length],
        kind: i % 2 === 0 ? 'star' : 'dot',
      });
    }
  }

  _update(dt) {
    this._elapsed += dt;
    this._phaseTime += dt;

    // Timers
    if (this._reactionPop > 0) this._reactionPop = Math.max(0, this._reactionPop - dt * 3.4);
    if (this._shadesProgress < 1) this._shadesProgress = Math.min(1, this._shadesProgress + dt * 2.9);
    if (this._bounceBoost > 0) this._bounceBoost = Math.max(0, this._bounceBoost - dt * 1.15);
    if (this._shakeTime > 0) this._shakeTime = Math.max(0, this._shakeTime - dt);
    if (this._bannerTime > 0) this._bannerTime = Math.max(0, this._bannerTime - dt);

    // Natural eye blink timer
    if (this._blinkDuration > 0) {
      this._blinkDuration -= dt;
    } else {
      this._blinkTimer -= dt;
      if (this._blinkTimer <= 0) {
        this._blinkDuration = 0.13;
        this._blinkTimer = 2.6 + ((Math.sin(this._elapsed * 13.7) + 1) * 0.9);
      }
    }

    // Phase-specific logic
    if (this._phase === 'rising') {
      // Spawn joyful pixel dust & sparkle puffs while sliding up
      if (this._phaseTime < 1.15) {
        this._dustSpawnAccum += dt;
        while (this._dustSpawnAccum > 0.065) {
          this._dustSpawnAccum -= 0.065;
          const side = Math.random() < 0.5 ? -1 : 1;
          this._spawnParticle({
            x: side * (6 + Math.random() * 14),
            y: 92 - easeOutBackStepped(this._phaseTime / 1.15) * 12,
            vx: side * (10 + Math.random() * 16),
            vy: 6 + Math.random() * 12,
            gravity: -12,
            life: 0.45 + Math.random() * 0.25,
            color: Math.random() < 0.45 ? '#ffffff' : (Math.random() < 0.5 ? '#2ef2ff' : '#ffd93d'),
            kind: Math.random() < 0.4 ? 'star' : 'dust',
          });
        }
      }
      if (this._phaseTime >= 1.4) {
        this._setPhase('flip_6_to_7');
      }
    } else if (this._phase === 'flip_6_to_7') {
      // Choreographed 2.2s sequence:
      // 0.00 - 0.45s: hand rises up to the '6' tile
      // 0.45 - 0.85s: hand grabs & flicks '6' off-screen with spin + burst of pixel stars
      // 0.85 - 1.25s: hand reaches back & swoops in holding gleaming neon-gold '7'
      // 1.25s: SLAM! 6 -> 7 swap fires onFlipSixToSeven(), screen-shake, golden starburst, "HAPPY NEW YEAR 2027!" shimmer
      // 1.25 - 2.20s: hand exits cleanly, '7' settles with sparkles -> transitions to 'six_seven_vibe'
      if (this._phaseTime >= 0.48 && !this._flyingSix && !this._isSevenActive) {
        // Launch spinning '6' off-screen!
        const tile6Pos = this._getYearTileCenter(3);
        this._flyingSix = {
          x: tile6Pos.x,
          y: tile6Pos.y,
          vx: 58,
          vy: -42,
          angle: 0,
          vAngle: 11,
          age: 0,
        };
        this._spawnStarburst(tile6Pos.x, tile6Pos.y, 14);
      }

      if (this._flyingSix) {
        this._flyingSix.age += dt;
        this._flyingSix.x += this._flyingSix.vx * dt;
        this._flyingSix.y += this._flyingSix.vy * dt;
        this._flyingSix.vy += 95 * dt;
        this._flyingSix.angle += this._flyingSix.vAngle * dt;
      }

      if (this._phaseTime >= 1.25 && !this._flipFired) {
        this._flipFired = true;
        this._isSevenActive = true;
        this._shakeTime = 0.34;
        this._bannerTime = 2.6;
        this._reactionPop = 1.0;
        const tile7Pos = this._getYearTileCenter(3);
        this._spawnStarburst(tile7Pos.x, tile7Pos.y, 30);
        if (this.onFlipSixToSeven) {
          this.onFlipSixToSeven();
        }
      }

      if (this._phaseTime >= 2.2) {
        this._flyingSix = null;
        this._setPhase('six_seven_vibe');
      }
    } else if (this._phase === 'six_seven_vibe') {
      this._vibeIntro = Math.min(1, this._vibeIntro + dt * 2.6);
    }

    // Update particles
    for (let i = this._particles.length - 1; i >= 0; i--) {
      const p = this._particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this._particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
  }

  /**
   * Returns virtual art-pixel center (x relative to stage center, y from stage top) for year tile 0..3.
   */
  _getYearTileCenter(idx) {
    const tileW = 15;
    const tileGap = 3;
    const totalW = 4 * tileW + 3 * tileGap; // 69 art pixels
    const startX = -totalW / 2;
    return {
      x: startX + idx * (tileW + tileGap) + tileW / 2,
      y: 13.5,
    };
  }

  _computeStageMetrics() {
    const W = this.canvas.width;
    const H = this.canvas.height;
    // Virtual stage spans ~136w x 106h art pixels
    const px = Math.max(2, Math.floor(Math.min(W / 140, H / 108)));
    const stageH = 104 * px;
    const originX = Math.round(W / 2);
    const originY = Math.round((H - stageH) / 2);
    return { W, H, px, originX, originY };
  }

  _renderFrame() {
    if (!this._ensureSize()) return;

    const ctx = this.ctx;
    const { W, H, px, originX, originY } = this._computeStageMetrics();

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    if (this._phase === 'idle') return;

    // Quantized festive screen-shake during 6 -> 7 slam!
    let shakeX = 0;
    let shakeY = 0;
    if (this._shakeTime > 0) {
      const mag = Math.ceil((this._shakeTime / 0.34) * 2.5);
      shakeX = Math.round(Math.sin(this._elapsed * 95) * mag) * px;
      shakeY = Math.round(Math.cos(this._elapsed * 112) * mag) * px;
    }

    const sx = originX + shakeX;
    const sy = originY + shakeY;

    // 1. Draw Year Tiles (`2 0 2 6` -> `2 0 2 7`) at top of stage
    this._drawYearTiles(ctx, sx, sy, px);

    // 2. Draw shimmering "HAPPY NEW YEAR 2027!" pixel banner during swap celebration & periodically in vibe
    if (this._isSevenActive && (this._bannerTime > 0 || this._phase === 'six_seven_vibe')) {
      const bannerAlpha =
        this._phase === 'flip_6_to_7'
          ? 1
          : this._bannerTime > 0
            ? clamp(this._bannerTime / 0.8, 0.78, 1)
            : 0.85;
      this._drawHappy2027Banner(ctx, sx, sy, px, bannerAlpha);
    }

    // 3. Draw The 8-Bit Face in center-middle
    this._drawCharacterFace(ctx, sx, sy, px);

    // 4. Draw Phase 2 Hand & Flying/Incoming Tiles OR Phase 3 Dual "6-7!" Juggling Hands
    if (this._phase === 'flip_6_to_7') {
      this._drawFlipHandAndTiles(ctx, sx, sy, px);
    } else if (this._phase === 'six_seven_vibe') {
      this._drawSixSevenHands(ctx, sx, sy, px);
    }

    // 5. Draw Pixel Particles (dust puffs, golden starburst, sparkles)
    this._drawParticles(ctx, sx, sy, px);
  }

  _drawYearTiles(ctx, sx, sy, px) {
    const tileW = 15;
    const tileH = 17;
    const tileGap = 3;
    const totalW = 4 * tileW + 3 * tileGap;
    const startX = -Math.floor(totalW / 2);
    const baseY = 5;

    const digits = ['2', '0', '2', this._isSevenActive ? '7' : '6'];
    const hideSlot3 =
      this._phase === 'flip_6_to_7' &&
      this._phaseTime >= 0.48 &&
      this._phaseTime < 1.25;

    for (let i = 0; i < 4; i++) {
      // Staggered retro pop-in during Phase 1 ('rising')
      let appearOffsetY = 0;
      if (this._phase === 'rising') {
        const delay = i * 0.14;
        const t = clamp((this._phaseTime - delay) / 0.52, 0, 1);
        if (t <= 0) continue;
        appearOffsetY = Math.round((1 - easeOutBackStepped(t, 12)) * -26);
      }

      if (i === 3 && hideSlot3) continue;

      let tileX = startX + i * (tileW + tileGap);
      let tileY = baseY + appearOffsetY;

      // Subtle living bob for tiles
      if (this._phase === 'six_seven_vibe') {
        tileY += Math.round(Math.sin(this._elapsed * 3.8 + i * 0.9) * 0.6);
      }

      // Slam bounce settle on slot 3 right after 7 lands
      if (i === 3 && this._isSevenActive && this._phase === 'flip_6_to_7') {
        const landT = clamp((this._phaseTime - 1.25) / 0.45, 0, 1);
        const bounce = Math.round(Math.sin(landT * Math.PI * 2.5) * (1 - landT) * 3.5);
        tileY -= bounce;
      }

      // Highlighted '6' eager wiggle before flip
      if (i === 3 && !this._isSevenActive) {
        const wiggle = Math.round(Math.sin(this._elapsed * 9) * 0.7);
        tileY += wiggle;
      }

      const drawX = sx + tileX * px;
      const drawY = sy + tileY * px;

      // Tile frame & digit ramp
      let tileStyle;
      let digitRamp;
      let shimmerPos = -99;

      if (i < 3) {
        const hue = (195 + i * 32 + this._elapsed * 18) % 360;
        const r = dynamicRainbowRamp(hue);
        tileStyle = { fill: '#19103d', border: r.shade, hi: r.hi, shade: r.deep, outline: OUTLINE_DARK };
        digitRamp = r;
      } else if (!this._isSevenActive) {
        // Warm arcade orange/magenta highlight for '6'
        const pulse = Math.sin(this._elapsed * 10) > 0;
        tileStyle = {
          fill: '#330d2b',
          border: pulse ? '#ff6a1a' : '#ff2e88',
          hi: '#ffe3b3',
          shade: '#9c0e49',
          outline: OUTLINE_DARK,
        };
        digitRamp = RAMP_SIX_FIRE;
      } else {
        // Shimmering neon-gold / rainbow-trimmed '7'!
        const rainbowBorder = hslToHex((this._elapsed * 180) % 360, 100, 60);
        tileStyle = {
          fill: '#2b184a',
          border: rainbowBorder,
          hi: '#ffffff',
          shade: '#b56700',
          outline: OUTLINE_DARK,
        };
        digitRamp = RAMP_GOLD_RAINBOW;
        shimmerPos = ((this._elapsed * 14) % 16) - 2;
      }

      drawPixelTile(ctx, drawX, drawY, tileW, tileH, px, tileStyle);
      drawGlyph7x9(ctx, digits[i], drawX + 4 * px, drawY + 4 * px, px, digitRamp, {
        shadowX: 1,
        shadowY: 1,
        shimmerPos,
      });

      // Twinkling corner stars around the proud '7' tile!
      if (i === 3 && this._isSevenActive) {
        const starPhase1 = Math.floor((this._elapsed * 6) % 3);
        const starPhase2 = Math.floor((this._elapsed * 6 + 1.5) % 3);
        drawPixelStar(ctx, drawX - px, drawY - px, starPhase1, px, '#ffe44d', '#ffffff');
        drawPixelStar(ctx, drawX + tileW * px, drawY + (tileH - 2) * px, starPhase2, px, '#2ef2ff', '#ffffff');
        drawPixelStar(ctx, drawX + (tileW + 1) * px, drawY + px, (starPhase1 + 1) % 3, px, '#ff2e88', '#ffffff');
      }
    }
  }

  _drawHappy2027Banner(ctx, sx, sy, px, alpha) {
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const text = '* HAPPY NEW YEAR 2027! *';
    const totalCols = text.length * 6 - 1 + 4; // +4 for 1px outline & stepped drop shadow
    const W = this.canvas ? this.canvas.width : 0;
    const maxPxByWidth = W > 0 ? Math.floor((W * 0.94) / totalCols) : px;
    const maxPxByGap = Math.max(1, Math.floor((12 * px) / 10));
    const preferredPx = Math.max(1, Math.round(px * 0.8));
    const labelPx = Math.max(1, Math.min(preferredPx, maxPxByWidth, maxPxByGap));
    const shimmerSpeed = this._phase === 'flip_6_to_7' ? 16 : 8;
    const bounceAmp = Math.max(1, Math.floor(px * 0.5));
    const bounce = this._phase === 'flip_6_to_7' ? Math.round(Math.sin(this._elapsed * 14)) * bounceAmp : 0;
    // Center vertically between year tiles bottom (~24px) and hat pom-pom top (~36..42px)
    const gapMidY = sy + 29.5 * px;
    const textY = Math.round(gapMidY - (7 * labelPx) / 2) + bounce;

    drawText5x7(
      ctx,
      text,
      sx,
      textY,
      labelPx,
      (idx) => ARCADE_RAMPS[(idx + Math.floor(this._elapsed * shimmerSpeed)) % ARCADE_RAMPS.length].hi,
      OUTLINE_DARK,
      SHADOW_DARK
    );
    ctx.globalAlpha = prevAlpha;
  }

  _drawCharacterFace(ctx, sx, sy, px) {
    // Base position of the 30x24 head in virtual art-pixels
    const headBaseX = -15;
    let headBaseY = 54;

    // Phase 1: Authentic retro stepped-pixel ease-out overshoot bounce from below the canvas!
    if (this._phase === 'rising') {
      const t = clamp(this._phaseTime / 1.15, 0, 1);
      const eased = easeOutBackStepped(t, 20);
      const startY = 112;
      headBaseY = Math.round(startY + (54 - startY) * eased);
    } else {
      // Joyful living idle bob + reaction pop + 6-7 bounce energy
      const bobSpeed = this._mood === 'hype' || this._mood === 'laugh' ? 7.5 : 4.2;
      const bobAmp = this._mood === 'hype' ? 1.8 : 1.1;
      const bob = Math.round(Math.sin(this._elapsed * bobSpeed) * bobAmp);
      const pop = Math.round(Math.sin(this._reactionPop * Math.PI) * -3);
      const boostBob =
        this._bounceBoost > 0
          ? Math.round(Math.abs(Math.sin(this._elapsed * 14)) * -2.8 * this._bounceBoost)
          : 0;
      headBaseY += bob + pop + boostBob;
    }

    const hx = sx + headBaseX * px;
    const hy = sy + headBaseY * px;

    // Determine effective expression during phases:
    // - During Phase 1 rising: excited 'hype' / 'smirk'
    // - During Phase 2 flip: cheeky 'smirk' watching the 6, then 'hype' when 7 slams in!
    // - During Phase 3 vibe: immediately reflects this._mood!
    let mood = this._mood;
    if (this._phase === 'rising') {
      mood = this._phaseTime < 0.7 ? 'shocked' : 'hype';
    } else if (this._phase === 'flip_6_to_7') {
      mood = this._isSevenActive ? 'hype' : 'smirk';
    }

    // 1. Party Hat (with playful 1px delayed spring bounce!)
    const hatLag = Math.round(Math.sin(this._elapsed * 4.2 - 0.55) * 0.9);
    const hatX = hx + 6 * px;
    const hatY = hy - 9 * px + hatLag * px;
    drawSprite(ctx, SPRITE_PARTY_HAT, CHAR_PALETTE, hatX, hatY, px);

    // Bouncing fluffy pixel pom-pom on top of the party hat
    const pomLagY = Math.round(Math.sin(this._elapsed * 6.5 - 1.1) * 1.1) - (this._bounceBoost > 0.2 ? 1 : 0);
    const pomLagX = Math.round(Math.cos(this._elapsed * 4.2 - 0.9) * 0.7);
    drawSprite(ctx, SPRITE_POM_POM, CHAR_PALETTE, hatX + (7 + pomLagX) * px, hatY - (3 - pomLagY) * px, px);

    // Occasional sparkle on pom-pom
    if (Math.sin(this._elapsed * 7) > 0.55) {
      drawPixelStar(ctx, hatX + (9 + pomLagX) * px, hatY - (4 - pomLagY) * px, 1, Math.max(1, Math.floor(px * 0.75)), '#ffffff', '#ffd93d');
    }

    // 2. Base shaded head, hair, ears & bowtie
    drawSprite(ctx, SPRITE_FACE_BASE, CHAR_PALETTE, hx, hy, px);

    // 3. Glowing rosy cheeks (brighter on laugh/hype!)
    const cheekBright = mood === 'laugh' || mood === 'hype' || Math.sin(this._elapsed * 5) > 0.3;
    const cheekMain = cheekBright ? '#ff548e' : '#ff7da8';
    const cheekHi = '#ffc2d9';
    // Left cheek (cols 6..8, rows 15..16)
    ctx.fillStyle = cheekMain;
    ctx.fillRect(hx + 6 * px, hy + 15 * px, 3 * px, 2 * px);
    ctx.fillStyle = cheekHi;
    ctx.fillRect(hx + 6 * px, hy + 15 * px, px, px);
    // Right cheek (cols 21..23, rows 15..16)
    ctx.fillStyle = cheekMain;
    ctx.fillRect(hx + 21 * px, hy + 15 * px, 3 * px, 2 * px);
    ctx.fillStyle = cheekHi;
    ctx.fillRect(hx + 21 * px, hy + 15 * px, px, px);

    // 4. Expressive Eyes, Eyebrows & Mouth (all strictly integer pixel-grid blocks!)
    const isBlinking =
      this._blinkDuration > 0 &&
      (mood === 'smirk' || mood === 'hype');

    // Eye glance offset: tracks the 6->7 flip or the alternating 6-7 juggling hands!
    let glanceX = 0;
    let glanceY = 0;
    if (this._phase === 'flip_6_to_7') {
      glanceX = 1;
      glanceY = -1;
    } else if (this._phase === 'six_seven_vibe') {
      const sway = Math.sin(this._elapsed * 5.2);
      glanceX = sway > 0.35 ? 1 : sway < -0.35 ? -1 : 0;
    }

    this._drawMoodFeatures(ctx, hx, hy, px, mood, isBlinking, glanceX, glanceY);
  }

  _drawMoodFeatures(ctx, hx, hy, px, mood, isBlinking, glanceX, glanceY) {
    const p = (c, r, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(hx + c * px, hy + r * px, w * px, h * px);
    };

    if (mood === 'laugh') {
      // Raised happy eyebrows
      p(8, 9, 4, 1, '#120a24');
      p(18, 9, 4, 1, '#120a24');
      // Joyful ^ ^ squinting eyes
      // Left ^
      p(8, 13, 1, 1, '#120a24');
      p(9, 12, 2, 1, '#120a24');
      p(11, 13, 1, 1, '#120a24');
      p(9, 11, 2, 1, '#ffe7c4');
      // Right ^
      p(18, 13, 1, 1, '#120a24');
      p(19, 12, 2, 1, '#120a24');
      p(21, 13, 1, 1, '#120a24');
      p(19, 11, 2, 1, '#ffe7c4');

      // Animated open laughing mouth (bounces between wide and super-wide)
      const wide = Math.sin(this._elapsed * 16) > -0.2;
      p(10, 16, 10, 1, '#120a24');
      p(11, 17, 8, 1, '#ffffff'); // upper teeth
      p(10, 17, 1, wide ? 3 : 2, '#120a24');
      p(19, 17, 1, wide ? 3 : 2, '#120a24');
      p(11, 18, 8, wide ? 2 : 1, '#2e0824'); // interior
      p(13, wide ? 19 : 18, 4, 1, '#ff5c8a'); // rosy tongue
      p(11, wide ? 20 : 19, 8, 1, '#120a24');
      return;
    }

    if (mood === 'wink') {
      // Left brow raised playfully, right brow angled down
      p(8, 9, 4, 1, '#120a24');
      p(18, 10, 4, 1, '#120a24');

      // Left open sparkling eye (cols 8..11, rows 11..14)
      p(8, 11, 4, 4, '#ffffff');
      p(9, 11, 3, 4, '#120a24');
      p(9, 12, 1, 1, '#ffffff'); // glint
      p(11, 14, 1, 1, '#2ef2ff');

      // Right cheeky wink '>' eye
      p(18, 11, 2, 1, '#120a24');
      p(20, 12, 2, 1, '#120a24');
      p(18, 13, 2, 1, '#120a24');

      // Cute winking sparkle outside right eye!
      drawPixelStar(ctx, hx + 25 * px, hy + 11 * px, Math.floor((this._elapsed * 6) % 3), Math.max(1, Math.floor(px * 0.7)), '#ffd93d', '#ffffff');

      // Cheeky confident grin
      p(11, 17, 7, 1, '#120a24');
      p(18, 16, 2, 1, '#120a24');
      p(12, 18, 5, 1, '#ffffff');
      p(12, 19, 5, 1, '#120a24');
      return;
    }

    if (mood === 'shocked') {
      // High arched surprised eyebrows
      p(8, 8, 4, 1, '#120a24');
      p(18, 8, 4, 1, '#120a24');

      // HUGE wide-open O O eyes with pinprick pupils
      // Left eye
      p(8, 10, 4, 5, '#120a24');
      p(8, 11, 4, 3, '#ffffff');
      p(9, 10, 2, 5, '#ffffff');
      p(10, 12, 1, 1, '#120a24'); // tiny shocked pupil
      // Right eye
      p(18, 10, 4, 5, '#120a24');
      p(18, 11, 4, 3, '#ffffff');
      p(19, 10, 2, 5, '#ffffff');
      p(19, 12, 1, 1, '#120a24');

      // Open shocked 'O' mouth (vibrates slightly)
      const jitter = Math.sin(this._elapsed * 28) > 0 ? 0 : 1;
      p(13, 16, 4, 1, '#120a24');
      p(12, 17, 1, 3, '#120a24');
      p(17, 17, 1, 3, '#120a24');
      p(13, 17, 4, 3, '#2e0824');
      p(14, 19, 2, 1, '#ff5c8a');
      p(13, 20, 4, 1, '#120a24');

      // Animated pixel sweatdrop & shock marks beside head
      const dropY = 8 + Math.round((this._elapsed * 4) % 3);
      p(26, dropY, 1, 1, '#4df4ff');
      p(25, dropY + 1, 3, 2, '#4df4ff');
      p(26, dropY + 1, 1, 1, '#ffffff');
      // Left shock bolts
      p(1 - jitter, 7, 2, 1, '#ffd93d');
      p(0, 10 - jitter, 2, 1, '#ff2e88');
      return;
    }

    if (mood === 'hype') {
      // Excited high eyebrows
      p(8, 9, 4, 1, '#120a24');
      p(18, 9, 4, 1, '#120a24');

      // Animated sparkling starry eyes!
      const alt = Math.floor(this._elapsed * 8) % 2 === 0;
      const starCol = alt ? '#ffe438' : '#2ef2ff';
      const starCore = '#ffffff';

      // Dark starry eye backdrop so stars pop vividly
      p(8, 11, 4, 4, '#1b0d38');
      p(18, 11, 4, 4, '#1b0d38');

      // Left star (centered around 9.5, 12.5)
      p(9, 10, 2, 6, starCol);
      p(7, 12, 6, 2, starCol);
      p(9, 12, 2, 2, starCore);
      // Right star (centered around 19.5, 12.5)
      p(19, 10, 2, 6, starCol);
      p(17, 12, 6, 2, starCol);
      p(19, 12, 2, 2, starCore);

      // Huge celebratory beaming smile (:D)
      p(10, 16, 10, 1, '#120a24');
      p(10, 17, 10, 1, '#ffffff');
      p(10, 17, 1, 3, '#120a24');
      p(19, 17, 1, 3, '#120a24');
      p(11, 18, 8, 2, '#2e0824');
      p(13, 19, 4, 1, '#ff5c8a');
      p(11, 20, 8, 1, '#120a24');

      // Extra twinkling hype sparkles beside face
      drawPixelStar(ctx, hx + 2 * px, hy + 14 * px, Math.floor((this._elapsed * 8) % 3), Math.max(1, Math.floor(px * 0.75)), '#ffe438', '#ffffff');
      drawPixelStar(ctx, hx + 27 * px, hy + 14 * px, Math.floor((this._elapsed * 8 + 1.5) % 3), Math.max(1, Math.floor(px * 0.75)), '#2ef2ff', '#ffffff');
      return;
    }

    if (mood === 'shades') {
      // Subtle normal eyes underneath while shades slide down
      if (this._shadesProgress < 0.85) {
        p(8, 11, 4, 4, '#ffffff');
        p(9, 12, 2, 3, '#120a24');
        p(18, 11, 4, 4, '#ffffff');
        p(19, 12, 2, 3, '#120a24');
      }

      // Iconic "Deal With It" 8-bit pixel sunglasses sliding down from forehead!
      const slideT = easeOutCubic(this._shadesProgress);
      const shadesY = Math.round(3 + (10 - 3) * slideT);

      // Bridge & temple bars
      p(4, shadesY + 1, 22, 1, '#0a0a16');
      // Left lens frame (cols 6..13)
      p(6, shadesY, 8, 5, '#0a0a16');
      p(7, shadesY + 1, 6, 3, '#1d2038');
      // Right lens frame (cols 16..23)
      p(16, shadesY, 8, 5, '#0a0a16');
      p(17, shadesY + 1, 6, 3, '#1d2038');
      // Nose bridge
      p(14, shadesY + 1, 2, 2, '#0a0a16');

      // Classic white pixel glint + animated diagonal glint sweep!
      const glintSweep = Math.floor((this._elapsed * 9) % 16);
      const drawLensGlint = (lx) => {
        // Permanent crisp retro top-left reflection pixels
        p(lx + 1, shadesY + 1, 2, 1, '#ffffff');
        p(lx + 1, shadesY + 2, 1, 1, '#80f8ff');
        // Sweeping diagonal sheen
        if (glintSweep < 7) {
          for (let r = 0; r < 3; r++) {
            const c = lx + glintSweep - r;
            if (c >= lx && c < lx + 6) {
              p(c, shadesY + 1 + r, 1, 1, '#ffffff');
            }
          }
        }
      };
      drawLensGlint(7);
      drawLensGlint(17);

      // Cool confident smirk mouth underneath
      p(12, 18, 5, 1, '#120a24');
      p(17, 17, 2, 1, '#120a24');
      p(13, 19, 3, 1, '#e5985e');
      return;
    }

    // Default: 'smirk' (knowing confident "six-seven" smirk!)
    // Asymmetric eyebrows: right brow cocked up higher!
    p(8, 10, 4, 1, '#120a24');
    p(18, 9, 3, 1, '#120a24');
    p(21, 10, 1, 1, '#120a24');

    if (isBlinking) {
      // Clean closed blink lines
      p(8, 13, 4, 1, '#120a24');
      p(18, 13, 4, 1, '#120a24');
    } else {
      // Expressive eyes glancing subtly toward the 6/7 action
      const gx = clamp(glanceX, -1, 1);
      const gy = clamp(glanceY, -1, 0);
      // Left eye
      p(8, 11, 4, 4, '#ffffff');
      p(9 + gx, 12 + gy, 2, 3, '#120a24');
      p(9 + gx, 12 + gy, 1, 1, '#ffffff'); // eye shine
      // Right eye
      p(18, 11, 4, 4, '#ffffff');
      p(19 + gx, 12 + gy, 2, 3, '#120a24');
      p(19 + gx, 12 + gy, 1, 1, '#ffffff');
    }

    // Cheeky asymmetric pixel smirk curving up on the right!
    p(11, 18, 6, 1, '#120a24');
    p(17, 17, 2, 1, '#120a24');
    p(19, 16, 1, 1, '#120a24');
    p(16, 18, 2, 1, '#ffffff'); // cheeky smirk highlight
  }

  /**
   * Phase 2 ('flip_6_to_7'): Detailed 8-bit hand grabs & flicks '6' off-screen,
   * then brings in and slams the shimmering neon-gold '7' into place!
   */
  _drawFlipHandAndTiles(ctx, sx, sy, px) {
    const t = this._phaseTime;
    const slot3 = this._getYearTileCenter(3);

    // 1. Draw the spinning flying '6' tile after flick
    if (this._flyingSix && this._flyingSix.age < 1.1) {
      ctx.save();
      const fx = sx + Math.round(this._flyingSix.x) * px;
      const fy = sy + Math.round(this._flyingSix.y) * px;
      ctx.translate(fx, fy);
      // Quantize rotation to 15-degree retro steps for authentic 8-bit tumble!
      const steppedAngle = Math.round(this._flyingSix.angle / (Math.PI / 12)) * (Math.PI / 12);
      ctx.rotate(steppedAngle);
      drawPixelTile(ctx, -7 * px, -8 * px, 15, 17, px, {
        fill: '#330d2b',
        border: '#ff2e88',
        hi: '#ffe3b3',
        shade: '#9c0e49',
      });
      drawGlyph7x9(ctx, '6', -3 * px, -4 * px, px, RAMP_SIX_FIRE, { shadowX: 1, shadowY: 1 });
      ctx.restore();
    }

    // 2. Compute 8-bit hand trajectory & pose across Phase 2 (0.0s .. 2.2s)
    let handX = slot3.x + 28;
    let handY = 108;
    let useGrabPose = false;
    let holdingSeven = false;

    if (t < 0.45) {
      // Reach up smoothly to the '6' tile
      const p = easeOutCubic(t / 0.45);
      handX = slot3.x + 26 * (1 - p) - 2;
      handY = 106 + (slot3.y + 3 - 106) * p;
      useGrabPose = p > 0.82;
    } else if (t < 0.85) {
      // Grab & flick '6' forcefully up-right!
      const p = (t - 0.45) / 0.40;
      useGrabPose = p < 0.35;
      handX = slot3.x - 2 + easeOutCubic(p) * 32;
      handY = slot3.y + 3 - Math.sin(p * Math.PI) * 14 + p * 18;
    } else if (t < 1.25) {
      // Swoop back holding the shimmering neon-gold '7' tile to slam into slot 3!
      const p = easeInOutQuad((t - 0.85) / 0.40);
      useGrabPose = true;
      holdingSeven = true;
      handX = slot3.x + 30 + (slot3.x - 3 - (slot3.x + 30)) * p;
      handY = slot3.y + 22 + (slot3.y + 2 - (slot3.y + 22)) * p - Math.sin(p * Math.PI) * 8;
    } else if (t < 1.95) {
      // Release & gracefully exit down-right after slamming '7' in!
      const p = easeInOutQuad((t - 1.25) / 0.70);
      useGrabPose = p < 0.16;
      handX = slot3.x - 3 + p * 38;
      handY = slot3.y + 2 + p * 96;
    } else {
      return; // Hand exited cleanly
    }

    const hx = sx + Math.round(handX - 9) * px;
    const hy = sy + Math.round(handY - 6) * px;

    // Draw incoming shimmering neon-gold '7' tile carried by the hand before slam!
    if (holdingSeven) {
      const tx = sx + Math.round(handX - 7) * px;
      const ty = sy + Math.round(handY - 11) * px;
      const rainbowBorder = hslToHex((this._elapsed * 220) % 360, 100, 62);
      drawPixelTile(ctx, tx, ty, 15, 17, px, {
        fill: '#2b184a',
        border: rainbowBorder,
        hi: '#ffffff',
        shade: '#b56700',
      });
      drawGlyph7x9(ctx, '7', tx + 4 * px, ty + 4 * px, px, RAMP_GOLD_RAINBOW, {
        shadowX: 1,
        shadowY: 1,
        shimmerPos: ((this._elapsed * 16) % 14) - 2,
      });
    }

    // Draw the detailed 8-bit hand sprite!
    const sprite = useGrabPose ? SPRITE_HAND_GRAB : SPRITE_HAND_REACH;
    drawSprite(ctx, sprite, CHAR_PALETTE, hx, hy, px);

    // Motion flick lines right at the flick moment
    if (t >= 0.45 && t < 0.65) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx - 2 * px, hy - 3 * px, 4 * px, px);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(hx - 4 * px, hy - 1 * px, 3 * px, px);
    }
  }

  /**
   * Phase 3 ('six_seven_vibe'): Two expressive 8-bit hands left & right of the face
   * doing the iconic "6-7!" alternating palms-up weighing/juggling motion,
   * with a glowing pixel '6' hovering over the left hand & glowing pixel '7' over the right hand!
   */
  _drawSixSevenHands(ctx, sx, sy, px) {
    const intro = easeOutBackStepped(this._vibeIntro, 14);
    const freq = this._bounceBoost > 0.05 ? 9.5 : 5.2;
    const amp = 5.5 + this._bounceBoost * 5.2;

    // Alternating seesaw motion: left hand up while right hand down, and vice versa!
    const osc = Math.sin(this._elapsed * freq);
    const leftHandDy = Math.round(osc * amp);
    const rightHandDy = Math.round(-osc * amp);

    // Slight phase lag for the hovering '6' and '7' so they float with juicy juggling inertia!
    const floatOsc = Math.sin(this._elapsed * freq - 0.55);
    const leftDigitDy = Math.round(floatOsc * (amp + 2.5));
    const rightDigitDy = Math.round(-floatOsc * (amp + 2.5));

    // Slide hands in from outer edges during vibe intro
    const slideOffset = Math.round((1 - intro) * 34);
    const leftCenterX = -43 - slideOffset;
    const rightCenterX = 43 + slideOffset;
    const handBaseY = 72;

    // --- LEFT HAND + GLOWING PIXEL '6' ---
    const lhX = sx + (leftCenterX - 9) * px;
    const lhY = sy + (handBaseY + leftHandDy) * px;

    // Subtle pixel aura glow dots under hovering '6'
    const sixX = sx + (leftCenterX - 3) * px;
    const sixY = sy + (handBaseY - 16 + leftDigitDy) * px;

    // Motion bounce lines beneath rising hand
    if (osc < -0.35 || this._bounceBoost > 0.25) {
      ctx.fillStyle = '#ff6a1a';
      ctx.fillRect(lhX + 5 * px, lhY + 13 * px, 8 * px, px);
      ctx.fillStyle = '#ff2e88';
      ctx.fillRect(lhX + 7 * px, lhY + 15 * px, 4 * px, px);
    }

    drawSprite(ctx, SPRITE_HAND_PALM_UP, CHAR_PALETTE, lhX, lhY, px, { flipX: false });

    // Glowing pixel '6' hovering above left palm
    drawGlyph7x9(ctx, '6', sixX, sixY, px, RAMP_SIX_FIRE, {
      shadowX: 1,
      shadowY: 2,
      shimmerPos: ((this._elapsed * 10) % 16) - 3,
    });
    // Sparkle accents orbiting '6'
    drawPixelStar(
      ctx,
      sixX - 2 * px,
      sixY + px,
      Math.floor((this._elapsed * 6) % 3),
      Math.max(1, Math.floor(px * 0.75)),
      '#ff6a1a',
      '#ffffff'
    );
    drawPixelStar(
      ctx,
      sixX + 8 * px,
      sixY + 7 * px,
      Math.floor((this._elapsed * 6 + 1.5) % 3),
      Math.max(1, Math.floor(px * 0.75)),
      '#ff2e88',
      '#ffe3b3'
    );

    // --- RIGHT HAND + GLOWING PIXEL '7' ---
    const rhX = sx + (rightCenterX - 9) * px;
    const rhY = sy + (handBaseY + rightHandDy) * px;
    const sevenX = sx + (rightCenterX - 3) * px;
    const sevenY = sy + (handBaseY - 16 + rightDigitDy) * px;

    if (osc > 0.35 || this._bounceBoost > 0.25) {
      ctx.fillStyle = '#ffe44d';
      ctx.fillRect(rhX + 5 * px, rhY + 13 * px, 8 * px, px);
      ctx.fillStyle = '#2ef2ff';
      ctx.fillRect(rhX + 7 * px, rhY + 15 * px, 4 * px, px);
    }

    drawSprite(ctx, SPRITE_HAND_PALM_UP, CHAR_PALETTE, rhX, rhY, px, { flipX: true });

    // Glowing neon-gold pixel '7' hovering above right palm
    drawGlyph7x9(ctx, '7', sevenX, sevenY, px, RAMP_GOLD_RAINBOW, {
      shadowX: 1,
      shadowY: 2,
      shimmerPos: ((this._elapsed * 12 + 4) % 16) - 3,
    });
    // Sparkle accents orbiting '7'
    drawPixelStar(
      ctx,
      sevenX + 8 * px,
      sevenY + px,
      Math.floor((this._elapsed * 6 + 1) % 3),
      Math.max(1, Math.floor(px * 0.75)),
      '#ffe44d',
      '#ffffff'
    );
    drawPixelStar(
      ctx,
      sevenX - 2 * px,
      sevenY + 7 * px,
      Math.floor((this._elapsed * 6 + 2.2) % 3),
      Math.max(1, Math.floor(px * 0.75)),
      '#2ef2ff',
      '#ffffff'
    );
  }

  _drawParticles(ctx, sx, sy, px) {
    for (let i = 0; i < this._particles.length; i++) {
      const pt = this._particles[i];
      const lifeFrac = 1 - pt.age / pt.life;
      if (lifeFrac <= 0) continue;
      const x = sx + Math.round(pt.x) * px;
      const y = sy + Math.round(pt.y) * px;

      const prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = clamp(lifeFrac * 1.15, 0, 1);

      if (pt.kind === 'star') {
        const starPhase = lifeFrac > 0.65 ? 2 : lifeFrac > 0.3 ? 1 : 0;
        drawPixelStar(ctx, x, y, starPhase, px, pt.color, '#ffffff');
      } else if (pt.kind === 'dust') {
        const sz = lifeFrac > 0.5 ? px * 2 : px;
        ctx.fillStyle = OUTLINE_DARK;
        ctx.fillRect(x - px, y - px, sz + px * 2, sz + px * 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(x, y, sz, sz);
      } else {
        ctx.fillStyle = OUTLINE_DARK;
        ctx.fillRect(x - px, y - px, px * 3, px * 3);
        ctx.fillStyle = pt.color;
        ctx.fillRect(x, y, px, px);
      }
      ctx.globalAlpha = prevAlpha;
    }
  }
}
