/**
 * 6 iconic world landmark silhouettes (8-bit integer-grid pixel art):
 *   1. monas (Jakarta — hero landmark, always visible at default yaw on mobile & desktop)
 *   2. eiffel_tower (Paris)
 *   3. marina_bay_sands (Singapore)
 *   4. sydney_opera_house (Sydney — needsLowCutout)
 *   5. oriental_pearl (Shanghai)
 *   6. taj_mahal (Agra — needsLowCutout)
 *
 * Pure ES module with zero DOM globals. Strict integer px-snapped fillRect only,
 * zero gradients, zero antialiasing, zero ctx.save() leaks.
 */

import {
  WORLD_PALETTE as P,
  HOLIDAY_ACCENTS,
  clamp,
  snapPx,
  pickFlashRim,
  drawPixelBeacon,
  drawVerticalWindowStrip,
} from './shared.js';

function createPainter(ctx, opts) {
  const u = Number.isFinite(opts.px) && opts.px > 0 ? Math.round(opts.px) : 4;
  const hs = Number.isFinite(opts.heightScale) && opts.heightScale > 0 ? opts.heightScale : 1;
  const cx = snapPx(opts.baseX, u);
  const gy = snapPx(opts.groundY, u);

  const row = (c) => Math.round(c * hs);

  const box = (col, y0, w, h, color) => {
    const r0 = row(y0);
    const r1 = row(y0 + h);
    const ch = Math.max(1, r1 - r0);
    ctx.fillStyle = color;
    ctx.fillRect(cx + col * u, gy - r1 * u, w * u, ch * u);
  };

  const rawRect = (col, rBottom, w, hCells, color) => {
    if (w <= 0 || hCells <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(cx + col * u, gy - (rBottom + hCells) * u, w * u, hCells * u);
  };

  const trim = (col, y0, w, hCells, color) => {
    const r0 = row(y0);
    const ch = Math.max(1, Math.round(hCells));
    ctx.fillStyle = color;
    ctx.fillRect(cx + col * u, gy - (r0 + ch) * u, w * u, ch * u);
  };

  const dot = (col, y0, color) => {
    const r0 = row(y0);
    ctx.fillStyle = color;
    ctx.fillRect(cx + col * u, gy - (r0 + 1) * u, u, u);
  };

  return { u, hs, cx, gy, row, box, rawRect, trim, dot };
}

function getFx(opts) {
  const reducedMotion = Boolean(opts.reducedMotion);
  const rawGlow = clamp(Number.isFinite(opts.glow) ? opts.glow : 0, 0, 1);
  const rawWave = clamp(Number.isFinite(opts.waveBoost) ? opts.waveBoost : 0, 0, 1);
  const celebration = Boolean(opts.celebration);
  const celebBoost = celebration ? (reducedMotion ? 0.32 : 0.48) : 0;
  const boost = clamp(Math.max(rawGlow, rawWave, celebBoost), 0, 1);
  const hovered = Boolean(opts.hovered);
  const t = reducedMotion ? 0 : (Number.isFinite(opts.elapsed) ? opts.elapsed : 0);
  const flash = (base) =>
    pickFlashRim(base, opts.flashColor, opts.flashLight, opts.flashStrength, reducedMotion);
  return { reducedMotion, rawGlow, rawWave, celebration, boost, hovered, t, flash };
}

// ---------------------------------------------------------------------------
// 1. MONAS — National Monument, Jakarta (HERO LANDMARK, 16x66)
// ---------------------------------------------------------------------------
function renderMonas(ctx, opts) {
  const { u, hs, row, box, rawRect, trim, dot } = createPainter(ctx, opts);
  const { reducedMotion, boost, rawGlow, hovered, t, flash } = getFx(opts);

  const rimLeft = hovered
    ? P.glowWhite
    : flash(boost > 0.25 ? P.glowWhite : P.marble);
  const rimRight = hovered
    ? P.glowGold
    : flash(P.marbleDark);
  const indRed = boost > 0.2 ? '#ff4f73' : '#e6213f';
  const indRedBright = '#ff6b81';
  const indWhite = boost > 0.2 ? '#ffffff' : P.marble;

  // Wide stepped plaza plinth (y = 0..6)
  box(-7, 0, 15, 3, P.marbleDark);
  box(-7, 2, 15, 1, P.marbleShade);
  box(-6, 3, 13, 3, P.marbleShade);
  box(-6, 5, 13, 1, P.marble);
  trim(-7, 0, 15, 1, P.shadow);
  // Subtle dark lower museum arcade portals
  trim(-4, 1, 2, 1, P.bodyDeep);
  trim(3, 1, 2, 1, P.bodyDeep);
  trim(-1, 3, 3, 2, P.glassDark);
  dot(0, 3, boost > 0.2 ? P.glowWhite : P.glowAmber);
  if (hovered) {
    rawRect(-7, 0, 1, row(3), P.glowGold);
    rawRect(7, 0, 1, row(3), P.glowGold);
  }

  // Lower museum pedestal & goblet stem (y = 6..15)
  box(-5, 6, 11, 4, P.marbleShade);
  box(-5, 6, 2, 4, P.marble);
  box(4, 6, 2, 4, P.marbleDark);
  trim(-4, 6, 9, 1, P.marbleDark);
  // Warm subtle museum entrance glow on pedestal front
  trim(-2, 7, 5, 1, boost > 0.15 ? P.glowGold : P.glassMid);
  trim(-1, 7, 3, 1, boost > 0.15 ? P.glowWhite : P.glowAmber);
  // Narrow goblet stem (creates unmistakable negative space under the cawan cup)
  box(-3, 10, 7, 5, P.marbleDark);
  box(-3, 10, 4, 5, P.marbleShade);
  box(-3, 10, 1, 5, rimLeft);
  box(3, 10, 1, 5, rimRight);
  // Subtle upward red/white wash accents along the goblet stem
  if (boost > 0.12 || hovered) {
    dot(-2, 13, indRed);
    dot(2, 13, indRed);
    dot(0, 12, indWhite);
  }

  // Signature flared goblet pedestal — Cawan (y = 15..22)
  box(-5, 15, 11, 2, P.marbleDark);
  box(-5, 15, 6, 2, P.marbleShade);
  box(-5, 15, 1, 2, rimLeft);
  box(5, 15, 1, 2, rimRight);

  box(-6, 17, 13, 2, P.marbleShade);
  box(-6, 17, 7, 2, P.marble);
  box(4, 17, 3, 2, P.marbleDark);
  box(-6, 17, 1, 2, rimLeft);
  box(6, 17, 1, 2, rimRight);

  box(-7, 19, 15, 3, P.marbleShade);
  box(-7, 19, 9, 3, P.marble);
  box(5, 19, 3, 3, P.marbleDark);
  box(-7, 19, 1, 3, rimLeft);
  box(7, 19, 1, 3, rimRight);

  // Festive Merah Putih (Indonesian red & white) uplighting across the cawan lip
  const rimPulse = !reducedMotion && Math.sin(t * 2.2) > 0.35;
  trim(-6, 19, 13, 1, boost > 0.25 || rimPulse ? indRedBright : indRed);
  trim(-7, 20, 15, 1, indWhite);
  trim(-7, 21, 15, 1, hovered ? P.glowWhite : (boost > 0.2 ? indRedBright : P.marble));
  // Subtle under-lip red/white shadow ticks so the goblet reads sharply even at px=3
  dot(-5, 18, indRed);
  dot(-2, 18, indWhite);
  dot(2, 18, indWhite);
  dot(5, 18, indRed);

  // Bowl recess collar where the marble obelisk rises from the cawan (y = 22..24)
  box(-4, 22, 9, 2, P.marbleDark);
  box(-3, 22, 7, 2, P.marbleShade);
  box(-2, 23, 5, 1, indRed);
  dot(-1, 23, indWhite);
  dot(1, 23, indWhite);

  // Slender tapering ivory-marble obelisk shaft (y = 24..51)
  // Lower shaft (w = 5)
  box(-2, 24, 5, 14, P.marbleShade);
  box(-2, 24, 3, 14, P.marble);
  box(-2, 24, 1, 14, rimLeft);
  box(2, 24, 1, 14, rimRight);
  // Inner crisp bevel flute
  box(0, 25, 1, 13, boost > 0.35 ? P.glowWhite : P.marble);

  // Upper tapering shaft (w = 3)
  box(-1, 38, 3, 13, P.marbleShade);
  box(-1, 38, 2, 13, P.marble);
  box(-1, 38, 1, 13, rimLeft);
  box(1, 38, 1, 13, rimRight);

  // Subtle upward red/white/gold festive shimmer pulse along the marble obelisk
  if (!reducedMotion && (boost > 0.1 || Math.sin(t * 0.9) > 0.2)) {
    const pulseRow = row(25) + (Math.floor(t * (boost > 0.2 ? 12 : 4)) % Math.max(4, row(51) - row(25)));
    const narrow = pulseRow >= row(38);
    const pulseColor = boost > 0.35 ? P.glowGold : (pulseRow % 2 === 0 ? indRedBright : indWhite);
    rawRect(narrow ? -1 : -2, pulseRow, narrow ? 3 : 5, 1, pulseColor);
  }
  if (boost > 0.15) {
    // Warm golden glow kissing the top obelisk neck directly beneath the observation deck
    trim(-1, 49, 3, 2, P.glowAmber);
    dot(-1, 50, P.glowWhite);
  }

  // Square upper observation deck collar — Pelataran Puncak (y = 51..54)
  box(-2, 51, 5, 1, P.marbleDark);
  box(-3, 52, 7, 2, P.marbleShade);
  box(-3, 52, 4, 2, P.marble);
  box(-3, 52, 1, 2, rimLeft);
  box(3, 52, 1, 2, rimRight);
  // Observation deck lit panoramic window band
  trim(-2, 52, 5, 1, P.glassDark);
  const deckLit = boost > 0.12 || hovered ? P.glowWhite : P.glowGold;
  dot(-2, 52, deckLit);
  dot(0, 52, deckLit);
  dot(2, 52, deckLit);
  // Upper white/red parapet rim
  trim(-3, 53, 7, 1, hovered ? P.glowWhite : (boost > 0.25 ? P.glowGold : P.marble));
  if (boost > 0.2) {
    dot(-3, 53, indRedBright);
    dot(3, 53, indRedBright);
  }

  // Golden bronze cup supporting the flame (y = 54..56, kept clear of parapet at compact hs)
  const collarTop = Math.max(row(53) + 1, row(54));
  rawRect(-2, collarTop, 5, 1, P.flameHot);
  rawRect(-1, collarTop, 3, 1, P.glowAmber);
  rawRect(-2, collarTop + 1, 5, 1, boost > 0.2 ? P.glowWhite : P.glowGold);

  // Signature flickering golden Lidah Api (Flame of Independence, y = 56..66)
  const flameBase = collarTop + 2;
  const maxFlameH = Math.max(5, row(66) - flameBase);
  const phase = reducedMotion ? 0 : Math.floor(t * (boost > 0.2 ? 9.5 : 4.8));
  const sway = reducedMotion ? 0 : (phase % 3 === 0 ? -1 : phase % 3 === 1 ? 0 : 1);
  const tallBonus = !reducedMotion && (boost > 0.25 || phase % 4 === 0) ? 1 : 0;

  // Flare halo wings on click glow / waveBoost / celebration
  if (boost > 0.25 || rawGlow > 0.15) {
    rawRect(-3, flameBase + 1, 1, Math.min(2, maxFlameH - 2), P.flameHot);
    rawRect(3, flameBase + 1, 1, Math.min(2, maxFlameH - 2), P.flameHot);
    if (boost > 0.55) {
      rawRect(-3, flameBase + 2, 1, 1, P.glowGold);
      rawRect(3, flameBase + 2, 1, 1, P.glowGold);
    }
  }

  // Lower flame belly (always bold & bright)
  const bellyH = Math.max(2, Math.round(maxFlameH * 0.42));
  rawRect(-2, flameBase, 5, bellyH, hovered ? P.glowGold : P.flameHot);
  rawRect(-1, flameBase, 3, bellyH, P.flameMid);
  rawRect(0, flameBase + 1, 1, Math.max(1, bellyH - 1), P.flameCore);
  if (boost > 0.2) {
    rawRect(-1, flameBase + 1, 3, Math.max(1, bellyH - 1), P.flameCore);
  }

  // Mid tapering flame body
  const midStart = flameBase + bellyH;
  const midH = Math.max(2, Math.round(maxFlameH * 0.34));
  const midShift = maxFlameH >= 7 && sway > 0 ? 1 : 0;
  rawRect(-1, midStart, 3, midH, P.flameHot);
  rawRect(-1 + midShift, midStart, 2, midH, P.flameMid);
  rawRect(0, midStart, 1, Math.max(1, midH - 1), boost > 0.25 ? '#ffffff' : P.flameCore);

  // Upper flickering flame tongue (stays strictly within heightCells = 66)
  const tipStart = midStart + midH;
  const availTip = Math.max(1, row(66) - tipStart);
  const tipH = clamp(Math.max(1, Math.round(maxFlameH * 0.24) + tallBonus), 1, availTip);
  const tipCol = reducedMotion ? 0 : (sway < 0 ? -1 : sway > 0 ? 1 : 0);
  rawRect(tipCol, tipStart, 1, tipH, boost > 0.2 ? P.flameCore : P.flameMid);
  if (tipH >= 2) {
    rawRect(tipCol, tipStart + tipH - 1, 1, 1, boost > 0.25 ? '#ffffff' : P.flameCore);
  }
  if (boost > 0.5 && availTip >= 2) {
    // Festive spark dancing directly beside the flame tip
    rawRect(-tipCol, tipStart + 1, 1, 1, P.glowWhite);
  }

  // Subtle steady hover outline sparkle at flame crown
  if (hovered) {
    rawRect(-2, flameBase + bellyH - 1, 1, 1, P.glowWhite);
    rawRect(2, flameBase + bellyH - 1, 1, 1, P.glowWhite);
  }
}

// ---------------------------------------------------------------------------
// 2. EIFFEL TOWER — Paris (20x72)
// ---------------------------------------------------------------------------
const EIFFEL_SPARKLES = [
  [-7, 5], [7, 7], [-5, 13], [5, 14], [-3, 18], [4, 18],
  [-4, 24], [4, 27], [-3, 33], [3, 32], [0, 37], [-1, 42],
  [1, 46], [-1, 51], [1, 54], [0, 58], [-6, 10], [6, 9],
  [-2, 21], [2, 29], [0, 48], [-1, 59], [2, 37], [-5, 22],
];

function renderEiffelTower(ctx, opts) {
  const { u, gy, row, box, trim, dot } = createPainter(ctx, opts);
  const { reducedMotion, boost, celebration, hovered, t, flash } = getFx(opts);

  // Warm wrought-iron Parisian night floodlight tones
  const ironDark = '#241838';
  const ironMid = boost > 0.2 ? '#7d4f28' : '#4a2f3a';
  const ironWarm = boost > 0.2 ? P.glowAmber : '#a87033';
  const ironLit = hovered ? P.glowWhite : flash(boost > 0.35 ? P.glowGold : '#d99b38');

  // Curved open-lattice base legs framing semicircular sky arch (y = 0..17)
  // Left & right legs step inward cleanly — sky shines straight through the center!
  const baseLegs = [
    { y: 0, h: 4, colL: -9, colR: 6, w: 4 },
    { y: 4, h: 4, colL: -8, colR: 6, w: 3 },
    { y: 8, h: 4, colL: -7, colR: 5, w: 3 },
    { y: 12, h: 5, colL: -6, colR: 4, w: 3 },
  ];
  for (let i = 0; i < baseLegs.length; i++) {
    const s = baseLegs[i];
    box(s.colL, s.y, s.w, s.h, ironDark);
    box(s.colL + 1, s.y, Math.max(1, s.w - 2), s.h, ironMid);
    box(s.colL, s.y, 1, s.h, ironLit);

    box(s.colR, s.y, s.w, s.h, ironDark);
    box(s.colR + 1, s.y, Math.max(1, s.w - 2), s.h, ironMid);
    box(s.colR + s.w - 1, s.y, 1, s.h, ironWarm);
  }
  // Base masonry shoes
  trim(-9, 0, 4, 1, P.ledge);
  trim(6, 0, 4, 1, P.ledge);

  // Semicircular ornamental iron arch rib spanning the open base gap (y = 10..15)
  trim(-4, 10, 1, 1, ironWarm);
  trim(4, 10, 1, 1, ironWarm);
  trim(-3, 12, 1, 1, ironWarm);
  trim(3, 12, 1, 1, ironWarm);
  trim(-2, 13, 5, 1, ironDark);
  trim(-2, 14, 5, 1, ironLit);
  dot(0, 14, P.glowWhite);

  // First Viewing Deck (y = 17..20)
  box(-7, 17, 15, 3, ironDark);
  box(-7, 18, 15, 1, ironWarm);
  trim(-7, 19, 15, 1, hovered ? P.glowWhite : ironLit);
  for (let x = -6; x <= 6; x += 3) {
    dot(x, 18, boost > 0.15 ? P.glowWhite : P.glowGold);
  }

  // Mid tapering open A-frame lattice legs (y = 20..36) — open sky between legs
  const midLegs = [
    { y: 20, h: 5, colL: -6, colR: 4, w: 3 },
    { y: 25, h: 6, colL: -5, colR: 4, w: 2 },
    { y: 31, h: 5, colL: -4, colR: 3, w: 2 },
  ];
  for (let i = 0; i < midLegs.length; i++) {
    const s = midLegs[i];
    box(s.colL, s.y, s.w, s.h, ironDark);
    box(s.colL, s.y, 1, s.h, ironLit);
    box(s.colR, s.y, s.w, s.h, ironDark);
    box(s.colR + s.w - 1, s.y, 1, s.h, ironWarm);
  }
  // Subtle cross-brace truss across the mid gap (leaves clear sky above & below)
  trim(-3, 27, 7, 1, ironMid);
  dot(-1, 27, ironWarm);
  dot(1, 27, ironWarm);

  // Second Viewing Deck (y = 36..39)
  box(-4, 36, 9, 3, ironDark);
  box(-4, 37, 9, 1, ironWarm);
  trim(-4, 38, 9, 1, hovered ? P.glowWhite : ironLit);
  dot(-2, 37, P.glowGold);
  dot(0, 37, P.glowWhite);
  dot(2, 37, P.glowGold);

  // Upper tapering shaft (y = 39..56)
  box(-2, 39, 5, 8, ironDark);
  box(-2, 39, 1, 8, ironLit);
  box(2, 39, 1, 8, ironWarm);
  // Hollow vertical lattice slits on upper shaft
  dot(0, 40, ironWarm);
  dot(0, 42, ironMid);
  dot(0, 44, ironWarm);
  dot(0, 46, ironMid);

  box(-1, 47, 3, 9, ironMid);
  box(-1, 47, 1, 9, ironLit);
  box(1, 47, 1, 9, ironWarm);

  // Summit observation lantern gallery (y = 56..60)
  box(-2, 56, 5, 4, ironDark);
  trim(-2, 57, 5, 1, boost > 0.15 ? P.glowWhite : P.glowGold);
  trim(-2, 59, 5, 1, ironLit);

  // Tapered upper dome & antenna spire (y = 60..71)
  box(-1, 60, 3, 4, ironWarm);
  box(0, 64, 1, 7, hovered ? P.glowWhite : flash(P.marble));

  // Signature Parisian hourly twinkling white sparkles (Option D)
  const sparkleDensity = celebration || boost > 0.35 ? 0.25 : 0.72;
  for (let i = 0; i < EIFFEL_SPARKLES.length; i++) {
    const [sx, sy] = EIFFEL_SPARKLES[i];
    if (reducedMotion) {
      if (i % 6 === 0) dot(sx, sy, P.glowWhite);
      continue;
    }
    const wave = Math.sin(t * (boost > 0.25 ? 8.5 : 4.2) + i * 2.17);
    if (wave > sparkleDensity) {
      dot(sx, sy, i % 3 === 0 ? '#ffffff' : P.glowWhite);
    }
  }

  // Summit aviation beacon (cell row 71..72)
  drawPixelBeacon(
    ctx,
    opts.baseX,
    gy - row(72) * u,
    u,
    t,
    0.8,
    boost > 0.25 ? P.glowWhite : P.beaconRed,
    P.beaconOff,
    reducedMotion
  );
}

// ---------------------------------------------------------------------------
// 3. MARINA BAY SANDS — Singapore (26x56)
// ---------------------------------------------------------------------------
function renderMarinaBaySands(ctx, opts) {
  const { u, cx, gy, row, box, trim, dot } = createPainter(ctx, opts);
  const { reducedMotion, boost, celebration, hovered, t, flash } = getFx(opts);

  const edgeRim = hovered ? P.glowCyan : flash(boost > 0.3 ? P.glowCyan : P.marbleShade);
  const towerCenters = [-7, 0, 7];

  // 3 distinct splayed twin-leg hotel towers with wide open night sky gaps between them
  for (let ti = 0; ti < towerCenters.length; ti++) {
    const tc = towerCenters[ti];

    // Lower splayed twin-blade legs (y = 0..14) with 1-cell center atrium slit
    box(tc - 2, 0, 2, 14, P.bodyDeep);
    box(tc + 1, 0, 2, 14, P.bodyMid);
    box(tc - 2, 0, 1, 14, edgeRim);
    box(tc + 2, 0, 1, 14, P.bevel);

    // Inner atrium glass bridge connecting twin legs mid-height (y = 11..14)
    box(tc, 11, 1, 3, P.glassDark);

    // Tapered middle & upper hotel shaft (y = 14..44) — wide 2..4 cell sky gaps remain!
    box(tc - 2, 14, 5, 10, P.bodyMid);
    box(tc - 2, 14, 1, 10, edgeRim);
    box(tc + 2, 14, 1, 10, P.bevel);

    box(tc - 1, 24, 3, 20, P.bodyMid);
    box(tc - 1, 24, 1, 20, edgeRim);
    box(tc + 1, 24, 1, 20, P.glassMid);

    // Subtle horizontal architectural floor ledges
    for (let fy = 18; fy <= 40; fy += 6) {
      trim(fy >= 24 ? tc - 1 : tc - 2, fy, fy >= 24 ? 3 : 5, 1, P.ledge);
    }

    // Lit hotel room window strips
    const winColor = boost > 0.35 ? P.glowCyan : P.glowGold;
    drawVerticalWindowStrip(
      ctx,
      cx + tc * u,
      gy - row(42) * u,
      5,
      row(4) * u,
      u,
      winColor,
      P.glassDark,
      reducedMotion ? 0 : t,
      ti * 1.9 + 0.5,
      boost
    );
    // Warm lower twin-leg lobby strips
    dot(tc - 1, 5, boost > 0.15 ? P.glowWhite : P.glowAmber);
    dot(tc + 1, 9, boost > 0.15 ? P.glowCyan : P.glowGold);

    // Tiny golden tower-crown uplight kissing the underside of the SkyPark deck
    trim(tc - 1, 43, 3, 1, boost > 0.2 ? P.glowCyan : P.glowAmber);
  }

  // Signature cantilevered SkyPark surfboard deck (y = 44..50)
  // Overhangs modestly past Tower 1 (-11) and boldly cantilevers past Tower 3 (+12)!
  box(-10, 44, 21, 1, P.bodyDeep);
  box(-11, 45, 23, 2, P.ledge);
  box(-10, 45, 21, 1, P.marbleDark);
  // Upward-curving cantilevered surfboard prow on the right (+8..+12)
  box(9, 46, 4, 2, P.marbleShade);
  box(11, 47, 2, 2, P.marble);
  // Rear tail taper
  box(-11, 46, 2, 1, P.marbleShade);

  // Subtle amber hull stripe under the infinity pool deck
  trim(-10, 45, 19, 1, boost > 0.2 ? P.glowGold : P.bevel);

  // Glowing cyan Infinity Pool rim along the top of the SkyPark deck (y = 47..48)
  const poolBase = boost > 0.25 || hovered ? '#88fcff' : P.glowCyan;
  trim(-9, 47, 18, 1, poolBase);
  // Animated infinity pool shimmer glint
  if (!reducedMotion) {
    const glintCol = -9 + (Math.floor(t * (boost > 0.2 ? 9 : 3.5)) % 18);
    dot(glintCol, 47, '#ffffff');
    if (boost > 0.35) {
      const glintCol2 = -9 + ((Math.floor(t * 9) + 9) % 18);
      dot(glintCol2, 47, P.glowWhite);
    }
  } else {
    dot(-4, 47, '#ffffff');
    dot(3, 47, '#ffffff');
  }

  // Rooftop SkyPark pavilion & palm silhouettes (y = 48..52)
  box(-2, 48, 5, 2, P.bodyLight);
  trim(-1, 48, 3, 1, boost > 0.15 ? P.glowWhite : P.glowGold);
  const palmColor = boost > 0.3 ? P.glowLime : '#178a42';
  dot(-8, 48, palmColor);
  dot(-7, 49, palmColor);
  dot(-6, 48, palmColor);
  dot(4, 48, palmColor);
  dot(5, 49, palmColor);
  dot(6, 48, palmColor);
  dot(11, 49, hovered ? P.glowWhite : P.glowCyan);

  // Optional celebratory Spectra laser accent ticks strictly <= heightCells (56)
  if (boost > 0.35 || celebration) {
    dot(-8, 52, P.glowCyan);
    dot(0, 53, P.glowWhite);
    dot(11, 54, P.glowCyan);
    if (boost > 0.6) {
      dot(11, 55, '#ffffff');
    }
  }
}

// ---------------------------------------------------------------------------
// 4. SYDNEY OPERA HOUSE — Sydney (26x34, needsLowCutout: true)
// ---------------------------------------------------------------------------
function renderSydneyOperaHouse(ctx, opts) {
  const { u, row, box, rawRect, trim, dot } = createPainter(ctx, opts);
  const { reducedMotion, boost, rawGlow, celebration, hovered, t, flash } = getFx(opts);

  // Stepped Bennelong Point harbor podium base (y = 0..10; cutout clears up to 10)
  box(-12, 0, 25, 4, P.bodyDeep);
  trim(-12, 0, 25, 1, P.shadow);
  box(-12, 4, 25, 4, P.bodyMid);
  // Warm amber harbor promenade colonnade gallery windows
  for (let wx = -10; wx <= 10; wx += 4) {
    trim(wx, 5, 2, 1, boost > 0.2 ? P.glowWhite : P.glowAmber);
  }
  box(-11, 8, 23, 2, P.ledge);
  trim(-11, 9, 23, 1, hovered ? P.glowCyan : P.marbleDark);
  // Subtle promenade lamp dots right below the vaulted sails
  for (let lx = -9; lx <= 9; lx += 6) {
    dot(lx, 9, P.glowGold);
  }

  // Projection wash helper (Vivid Sydney festive sail illumination!)
  const pickSailWash = (sailIdx, dyFromBase) => {
    if (reducedMotion && boost < 0.25) return null;
    if (celebration || boost > 0.35 || rawGlow > 0.15) {
      const shift = reducedMotion ? 0 : Math.floor(t * 3.0);
      return HOLIDAY_ACCENTS[(sailIdx * 2 + Math.floor(dyFromBase / 4) + shift) % HOLIDAY_ACCENTS.length];
    }
    if (!reducedMotion && Math.sin(t * 1.1 + sailIdx * 1.8) > 0.55) {
      return sailIdx === 1 ? P.glowCyan : P.glowAmber;
    }
    return null;
  };

  // Renders a crisp curved stepped Opera House shell sail rising from y = 10 to peakY
  const drawSail = (xBase, xPeak, yBase, yPeak, dir, sailIdx, drawMouth) => {
    const rBase = row(yBase);
    const rPeak = row(yPeak);
    const totalR = Math.max(2, rPeak - rBase);
    const crestColor = hovered ? P.glowWhite : flash(P.snow);
    const wash = pickSailWash(sailIdx, 0);

    for (let k = 0; k < totalR; k++) {
      const f = k / Math.max(1, totalR - 1);
      // Graceful curved convex sail spine easing into sharp peak
      const curve = Math.pow(f, 0.72);
      const backX = Math.round(xBase + (xPeak - xBase) * curve);
      // Slight overhanging lip curvature on the open mouth edge
      const frontX = xPeak + (dir > 0 ? Math.round((1 - f) * 1.1) : -Math.round((1 - f) * 1.1));
      const xL = Math.min(backX, frontX);
      const xR = Math.max(backX, frontX);
      const w = Math.max(1, xR - xL + 1);
      const rr = rBase + k;

      // Base ice-blue/marble shell volume
      const bodyColor = wash && k >= 1 && k < totalR - 1 && (k % 3 !== 0) ? wash : P.marble;
      rawRect(xL, rr, w, 1, bodyColor);
      // Cool curved shadow rib toward inner sail overlap
      if (w >= 3) {
        const shadeX = dir > 0 ? xR - 1 : xL + 1;
        rawRect(shadeX, rr, 1, 1, P.marbleShade);
      }
      // Crisp white outer spine crest so overlapping sails read unmistakably
      rawRect(dir > 0 ? xL : xR, rr, 1, 1, crestColor);
      // Overlap divider shadow at the mouth edge
      if (w >= 2) {
        rawRect(dir > 0 ? xR : xL, rr, 1, 1, P.marbleDark);
      }
      // Recessed warm amber foyer glass inside main sail mouths
      if (drawMouth && f < 0.48 && w >= 4) {
        const mx = dir > 0 ? xR - 2 : xL + 1;
        rawRect(mx, rr, 2, 1, k === 1 ? P.glowAmber : P.glassDark);
      }
    }
    // Razor-sharp apex peak cap pixel
    rawRect(xPeak, rPeak - 1, 1, 1, hovered ? '#ffffff' : crestColor);
  };

  // Back-to-front overlapping shell sails (classic Sydney harbor profile!)
  // 1. Tall Main Concert Hall Sail (left center, soaring to y = 34)
  drawSail(-11, -3, 10, 34, 1, 0, true);
  // 2. Second Large Joan Sutherland Theatre Sail (center right, soaring to y = 29)
  drawSail(-2, 4, 10, 29, 1, 1, true);
  // 3. Opposing Bennelong Sail (far right, angled opposite — unmistakable silhouette!)
  drawSail(12, 7, 10, 23, -1, 2, true);
  // 4. Nested smaller foreground front sails
  drawSail(-11, -7, 10, 23, 1, 3, false);
  drawSail(-1, 2, 10, 19, 1, 4, false);
}

// ---------------------------------------------------------------------------
// 5. ORIENTAL PEARL TOWER — Shanghai (16x72)
// ---------------------------------------------------------------------------
function renderOrientalPearl(ctx, opts) {
  const { u, gy, row, box, rawRect, trim, dot } = createPainter(ctx, opts);
  const { reducedMotion, boost, celebration, hovered, t, flash } = getFx(opts);

  const cycleShift = reducedMotion ? 0 : Math.floor(t * (boost > 0.25 ? 6.0 : 2.2));
  const neonPink = boost > 0.3 ? '#ff70a6' : P.glowPink;
  const neonCyan = boost > 0.3 ? '#80fcff' : P.glowCyan;
  const neonViolet = '#c85cff';
  const shaftDark = P.bodyMid;
  const shaftEdge = hovered ? P.glowCyan : flash(P.marbleShade);

  // Circular base plaza podium (y = 0..3)
  box(-7, 0, 15, 2, P.bodyDeep);
  trim(-7, 2, 15, 1, P.ledge);
  trim(-5, 2, 11, 1, boost > 0.15 ? neonCyan : P.marbleDark);

  // Central vertical rear core column (y = 3..21)
  box(-1, 3, 3, 18, shaftDark);
  box(0, 3, 1, 18, P.bevel);

  // Signature slanted tripod support legs sweeping inward to the Lower Sphere (open sky gaps!)
  const legSteps = [
    { y: 3, h: 3, off: 6 },
    { y: 6, h: 3, off: 5 },
    { y: 9, h: 4, off: 4 },
    { y: 13, h: 4, off: 3 },
    { y: 17, h: 4, off: 2 },
  ];
  for (let i = 0; i < legSteps.length; i++) {
    const s = legSteps[i];
    box(-(s.off + 1), s.y, 2, s.h, P.marbleDark);
    box(-(s.off + 1), s.y, 1, s.h, shaftEdge);
    box(s.off, s.y, 2, s.h, P.marbleDark);
    box(s.off + 1, s.y, 1, s.h, P.bevel);
    // Subtle pink/cyan neon chase lights climbing the slanted tripod legs
    const litChase = !reducedMotion && (i + cycleShift) % 5 === 0;
    dot(-s.off, s.y + 1, litChase ? neonPink : P.glassMid);
    dot(s.off, s.y + 1, litChase ? neonCyan : P.glassMid);
  }

  // Open vertical twin neon tubes flanking a sky-slit core column (y = 29..45)
  box(-2, 29, 1, 16, shaftEdge);
  box(0, 29, 1, 16, shaftDark);
  box(2, 29, 1, 16, P.marbleDark);
  for (let ry = 33; ry <= 41; ry += 4) {
    trim(-2, ry, 5, 1, P.marbleDark);
    dot(-2, ry, neonCyan);
    dot(2, ry, neonPink);
  }
  // Animated vertical neon chase climbing between lower & upper spheres (Option D)
  if (!reducedMotion) {
    const rLow = row(29);
    const rHigh = row(44);
    const span = Math.max(2, rHigh - rLow);
    const chaseR = rLow + (Math.floor(t * (boost > 0.25 ? 14 : 6)) % span);
    rawRect(-2, chaseR, 1, 1, neonPink);
    rawRect(2, chaseR, 1, 1, neonCyan);
    if (boost > 0.35 || celebration) {
      rawRect(0, Math.min(rHigh, chaseR + 2), 1, 1, P.glowWhite);
    }
  }

  // Upper neck column (y = 51..62, drawn behind spheres so no gap appears at any heightScale)
  box(-1, 51, 3, 11, P.marbleDark);
  box(0, 51, 1, 11, shaftEdge);

  // Upper needle spire & aviation beacon (y = 62..72)
  box(-1, 62, 3, 2, P.marbleShade);
  box(0, 64, 1, 7, hovered ? '#ffffff' : flash(P.marble));
  if (!reducedMotion && boost > 0.25) {
    const spireSpan = Math.max(2, row(71) - row(64));
    const sr = row(64) + (Math.floor(t * 10) % spireSpan);
    rawRect(0, sr, 1, 1, neonCyan);
  }

  // Helper: mathematically round pixelated neon sphere at every heightScale
  const drawSphere = (yCenterCell, radiusX, primaryColor, bandColor, rimAccent) => {
    const rCenter = row(yCenterCell);
    const rRad = Math.max(2, Math.round(radiusX * Math.max(0.76, opts.heightScale || 1)));
    for (let dy = -rRad; dy <= rRad; dy++) {
      const ny = dy / (rRad + 0.35);
      const halfSpan = Math.round(radiusX * Math.sqrt(Math.max(0, 1 - ny * ny)));
      if (halfSpan < 1 && Math.abs(dy) === rRad) {
        rawRect(0, rCenter + dy, 1, 1, hovered ? P.glowWhite : primaryColor);
        continue;
      }
      const w = halfSpan * 2 + 1;
      const rr = rCenter + dy;
      rawRect(-halfSpan, rr, w, 1, dy < -1 ? '#7d1546' : primaryColor);
      // Glowing equatorial neon band
      if (dy === 0) {
        rawRect(-halfSpan, rr, w, 1, boost > 0.25 ? '#ffffff' : bandColor);
      } else if (dy === 1 && rRad >= 3) {
        rawRect(-halfSpan, rr, 1, 1, neonViolet);
        rawRect(halfSpan, rr, 1, 1, neonViolet);
      }
      // Upper-left specular neon highlight arc
      if (dy >= 1 && dy <= rRad - 1 && halfSpan >= 2) {
        rawRect(-Math.max(1, halfSpan - 1), rr, 1, 1, rimAccent);
      }
      // Crisp hover rim tint on horizontal sphere edges
      if (hovered) {
        rawRect(-halfSpan, rr, 1, 1, P.glowWhite);
        rawRect(halfSpan, rr, 1, 1, P.glowWhite);
      }
    }
  };

  // 3 stacked glowing neon spheres (iconic Pudong triad!)
  const swapColors = !reducedMotion && (celebration || boost > 0.45) && cycleShift % 2 === 1;
  // Large Lower Sphere (yCenter = 24, radius = 5)
  drawSphere(24, 5, swapColors ? neonViolet : neonPink, swapColors ? neonPink : neonCyan, '#ffc2dc');
  // Large Upper Sphere (yCenter = 48, radius = 4)
  drawSphere(48, 4, swapColors ? neonCyan : neonPink, swapColors ? P.glowWhite : neonCyan, '#ffc2dc');
  // Small Space-Module Top Sphere (yCenter = 59.5, radius = 2)
  drawSphere(59.5, 2, swapColors ? neonPink : neonCyan, P.glowWhite, '#ffffff');

  drawPixelBeacon(
    ctx,
    opts.baseX,
    gy - row(72) * u,
    u,
    t,
    1.5,
    boost > 0.25 ? neonCyan : P.beaconRed,
    P.beaconOff,
    reducedMotion
  );
}

// ---------------------------------------------------------------------------
// 6. TAJ MAHAL — Agra (22x42, needsLowCutout: true)
// ---------------------------------------------------------------------------
function renderTajMahal(ctx, opts) {
  const { u, row, box, rawRect, trim, dot } = createPainter(ctx, opts);
  const { reducedMotion, boost, celebration, hovered, t, flash } = getFx(opts);

  const warmGlow = boost > 0.25 ? P.glowGold : (celebration ? P.glowWhite : P.glowAmber);
  const rimLit = hovered ? P.glowWhite : flash(boost > 0.3 ? P.glowWhite : P.marble);
  const domeLit = boost > 0.25 ? '#fff8d6' : P.snow;
  const domeShade = boost > 0.25 ? '#d9ccf2' : P.marbleShade;

  // Raised wide ivory-marble plinth (y = 0..10; cutout clears up to 11)
  box(-10, 0, 21, 8, P.marbleDark);
  box(-10, 0, 12, 8, P.marbleShade);
  trim(-10, 0, 21, 1, P.shadow);
  // Recessed plinth terrace arcades
  for (let ax = -8; ax <= 8; ax += 4) {
    trim(ax, 3, 2, 2, P.bodyDeep);
    dot(ax, 3, boost > 0.2 ? P.glowGold : P.glassMid);
  }
  box(-10, 8, 21, 2, P.marble);
  trim(-10, 9, 21, 1, hovered ? P.glowGold : P.marbleShade);

  // 4 slender outer minarets with clear 1-cell night sky slits between EVERY tower!
  // Rear/inner minaret pair (col = -7 & +7, slightly shorter & cooler for depth)
  for (const mx of [-7, 7]) {
    box(mx, 10, 1, 12, P.marbleShade);
    trim(mx, 15, 1, 1, P.marbleDark);
    trim(mx, 20, 1, 1, P.marbleDark);
    trim(mx, 22, 1, 1, P.marble);
    dot(mx, 23, boost > 0.2 ? P.glowWhite : P.glowAmber);
  }
  // Front/outer minaret pair (col = -9 & +9, taller ivory shafts + outward balcony ticks)
  for (const mx of [-9, 9]) {
    const outDir = mx < 0 ? -1 : 1;
    box(mx, 10, 1, 16, P.marble);
    trim(mx, 15, 1, 1, P.marbleShade);
    dot(mx + outDir, 15, P.marbleShade);
    trim(mx, 21, 1, 1, P.marbleShade);
    dot(mx + outDir, 21, P.marbleShade);
    trim(mx, 25, 1, 1, hovered ? P.glowGold : P.marbleShade);
    dot(mx, 26, P.marble);
    dot(mx, 27, boost > 0.2 ? P.glowWhite : P.glowGold);
  }

  // Symmetrical Central Mausoleum Facade (col = -5..+5, w = 11, y = 10..21)
  box(-5, 10, 11, 11, P.marbleShade);
  box(-5, 10, 7, 11, P.marble);
  box(-5, 10, 1, 11, rimLit);
  box(5, 10, 1, 11, P.marbleDark);

  // Raised central Pishtaq frame (y = 20..22)
  box(-2, 10, 5, 12, P.marble);
  box(2, 10, 1, 12, P.marbleShade);
  trim(-2, 21, 5, 1, hovered ? P.glowWhite : P.snow);

  // Flanking double-tier arched side niches
  for (const nx of [-4, 4]) {
    trim(nx, 11, 1, 2, P.glassDark);
    trim(nx, 15, 1, 2, P.glassDark);
    dot(nx, 11, boost > 0.15 ? P.glowGold : P.glassMid);
  }

  // Iconic central recessed Pishtaq archway with warm golden sanctuary glow
  box(-1, 10, 3, 8, P.bodyDeep);
  dot(0, 18, P.bodyDeep);
  // Subtle warm inner lantern glow inside the archway
  const archGlow = !reducedMotion && Math.sin(t * 1.4) > 0.1 ? warmGlow : P.glowAmber;
  trim(-1, 10, 3, 1, archGlow);
  dot(0, 11, boost > 0.2 ? P.glowWhite : P.glowGold);
  dot(0, 12, archGlow);

  // Flanking Chhatri domelets (y = 21..26)
  for (const cxOff of [-4, 4]) {
    box(cxOff - 1, 21, 3, 2, P.marbleShade);
    dot(cxOff, 21, P.glassDark);
    trim(cxOff - 1, 23, 3, 1, domeLit);
    dot(cxOff, 24, domeLit);
    dot(cxOff, 25, P.glowGold);
  }

  // Marble drum supporting the central onion dome (y = 22..25)
  box(-3, 22, 7, 3, P.marbleShade);
  box(-3, 22, 4, 3, P.marble);
  trim(-3, 24, 7, 1, boost > 0.25 ? P.glowWhite : P.glowAmber);

  // Iconic bulbous ivory-marble Onion Dome (flares wider than its drum! y = 25..36)
  const domeRows = [
    { y: 25, h: 1, col: -3, w: 7 },
    { y: 26, h: 4, col: -4, w: 9 },
    { y: 30, h: 2, col: -3, w: 7 },
    { y: 32, h: 2, col: -2, w: 5 },
    { y: 34, h: 2, col: -1, w: 3 },
  ];
  for (let i = 0; i < domeRows.length; i++) {
    const dr = domeRows[i];
    box(dr.col, dr.y, dr.w, dr.h, domeShade);
    // Sunlit ivory/warm-gold western half
    const litW = Math.max(1, Math.ceil(dr.w * 0.58));
    box(dr.col, dr.y, litW, dr.h, domeLit);
    // Outer highlight crest & right twilight crescent
    box(dr.col, dr.y, 1, dr.h, hovered ? P.glowWhite : flash(P.snow));
    box(dr.col + dr.w - 1, dr.y, 1, dr.h, P.marbleDark);
  }
  // Subtle warm golden uplighting kiss along lower onion dome belly
  const bellyR = row(26);
  if (boost > 0.12 || (!reducedMotion && Math.sin(t * 1.1) > -0.2)) {
    rawRect(-3, bellyR, 4, 1, boost > 0.3 ? P.glowWhite : '#ffebad');
  }

  // Golden finial (kalasha) crowning the dome apex (y = 36..42)
  const finialBase = row(36);
  const finialTop = row(42);
  const finialH = Math.max(3, finialTop - finialBase);
  rawRect(0, finialBase, 1, finialH, hovered ? P.glowWhite : P.glowGold);
  rawRect(0, finialBase, 1, 1, P.glowAmber);
  if (finialH >= 4) {
    rawRect(0, finialTop - 1, 1, 1, boost > 0.25 ? '#ffffff' : P.glowWhite);
  }
}

export const GLOBAL_ICON_LANDMARKS = [
  {
    id: 'monas',
    name: 'MONAS',
    city: 'JAKARTA',
    utcOffsetMin: 420,
    greeting: 'SELAMAT 2027!',
    announceText: 'Monas in Jakarta lit its golden flame! Selamat 2027!',
    sfx: 'bell',
    salutePattern: 'crown',
    salutePalette: { main: '#ffe600', light: '#fff7a8', dark: '#c78800' },
    saluteSecondary: '#ff2e55',
    widthCells: 16,
    heightCells: 66,
    needsLowCutout: false,
    render: renderMonas,
  },
  {
    id: 'eiffel_tower',
    name: 'EIFFEL TOWER',
    city: 'PARIS',
    utcOffsetMin: 60,
    greeting: 'BONNE ANNEE!',
    announceText: 'Eiffel Tower in Paris sparkled in golden lights! Bonne annee!',
    sfx: 'chime',
    salutePattern: 'willow',
    salutePalette: { main: '#ffbb22', light: '#fff7a8', dark: '#a66200' },
    saluteSecondary: '#ffffff',
    widthCells: 20,
    heightCells: 72,
    needsLowCutout: false,
    render: renderEiffelTower,
  },
  {
    id: 'marina_bay_sands',
    name: 'MARINA BAY SANDS',
    city: 'SINGAPORE',
    utcOffsetMin: 480,
    greeting: 'MAJULAH 2027!',
    announceText: 'Marina Bay Sands lit the SkyPark pool over Singapore! Majulah 2027!',
    sfx: 'chime',
    salutePattern: 'comet',
    salutePalette: { main: '#00f5ff', light: '#d6fbff', dark: '#008299' },
    saluteSecondary: '#ffe600',
    widthCells: 26,
    heightCells: 56,
    needsLowCutout: false,
    render: renderMarinaBaySands,
  },
  {
    id: 'sydney_opera_house',
    name: 'OPERA HOUSE',
    city: 'SYDNEY',
    utcOffsetMin: 600,
    greeting: "G'DAY 2027!",
    announceText: "Sydney Opera House sails lit over the harbor! G'day 2027!",
    sfx: 'cheer',
    salutePattern: 'willow',
    salutePalette: { main: '#ffffff', light: '#e6f6ff', dark: '#8091c2' },
    saluteSecondary: '#00f5ff',
    widthCells: 26,
    heightCells: 34,
    needsLowCutout: true,
    render: renderSydneyOperaHouse,
  },
  {
    id: 'oriental_pearl',
    name: 'ORIENTAL PEARL',
    city: 'SHANGHAI',
    utcOffsetMin: 480,
    greeting: 'XIN NIAN HAO!',
    announceText: 'Oriental Pearl Tower glowed neon over Shanghai! Xin nian hao!',
    sfx: 'chime',
    salutePattern: 'ring',
    salutePalette: { main: '#ff3b7f', light: '#ffc2dc', dark: '#9e1146' },
    saluteSecondary: '#00f5ff',
    widthCells: 16,
    heightCells: 72,
    needsLowCutout: false,
    render: renderOrientalPearl,
  },
  {
    id: 'taj_mahal',
    name: 'TAJ MAHAL',
    city: 'AGRA',
    utcOffsetMin: 330,
    greeting: 'NAYA SAAL MUBARAK!',
    announceText: 'The Taj Mahal glowed softly under the stars! Naya saal mubarak!',
    sfx: 'bell',
    salutePattern: 'crown',
    salutePalette: { main: '#ffe600', light: '#fff7a8', dark: '#b58a3c' },
    saluteSecondary: '#eef2ff',
    widthCells: 22,
    heightCells: 42,
    needsLowCutout: true,
    render: renderTajMahal,
  },
];
