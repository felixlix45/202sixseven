/**
 * Six iconic tall skyscraper world landmarks rendered in integer-snapped 8-bit pixel art.
 * Pure ES module with zero DOM globals (safe under Node and browser).
 *
 * Exported landmarks (centered on baseX, bottom flush at groundY):
 *   1. burj_khalifa (Dubai, 18x84)
 *   2. empire_state (New York, 16x68)
 *   3. taipei_101 (Taipei, 14x66)
 *   4. petronas (Kuala Lumpur, 22x64)
 *   5. cn_tower (Toronto, 12x74)
 *   6. tokyo_tower (Tokyo, 16x68)
 */

import {
  WORLD_PALETTE,
  HOLIDAY_ACCENTS,
  clamp,
  snapPx,
  pickFlashRim,
  drawPixelBeacon,
  drawVerticalWindowStrip,
} from './shared.js';

function normalizeOpts(opts, baseH) {
  const px =
    opts && Number.isFinite(opts.px) && opts.px > 0
      ? Math.max(1, Math.round(opts.px))
      : 4;
  const heightScale =
    opts && Number.isFinite(opts.heightScale) && opts.heightScale > 0
      ? opts.heightScale
      : 1;
  const cx = snapPx(opts && Number.isFinite(opts.baseX) ? opts.baseX : 0, px);
  const gy = snapPx(opts && Number.isFinite(opts.groundY) ? opts.groundY : 0, px);
  const totalH = Math.max(8, Math.round(baseH * heightScale));
  const elapsed = opts && Number.isFinite(opts.elapsed) ? opts.elapsed : 0;
  const reducedMotion = Boolean(opts && opts.reducedMotion);
  const hovered = Boolean(opts && opts.hovered);
  const celebration = Boolean(opts && opts.celebration);
  const glow = clamp(opts && Number.isFinite(opts.glow) ? opts.glow : 0, 0, 1);
  const waveBoost = clamp(
    opts && Number.isFinite(opts.waveBoost) ? opts.waveBoost : 0,
    0,
    1
  );
  const activeBoost = clamp(
    Math.max(glow, waveBoost, celebration ? 0.55 : 0),
    0,
    1
  );
  const flashColor = opts ? opts.flashColor : null;
  const flashLight = opts ? opts.flashLight : null;
  const flashStrength =
    opts && Number.isFinite(opts.flashStrength) ? opts.flashStrength : 0;

  const scaleY = totalH / baseH;
  const topY = gy - totalH * px;

  // Integer cell row mapping [0..baseH] -> [0..totalH] (bottom-up)
  const rCell = (r) => clamp(Math.round(r * scaleY), 0, totalH);
  const rowToY = (r) => gy - rCell(r) * px;

  const rect = (xCell, r0, r1, wCells, color) => {
    const c0 = rCell(r0);
    const c1 = rCell(r1);
    if (c1 <= c0 || wCells <= 0) return;
    ctxFillSafe(cx + xCell * px, gy - c1 * px, wCells * px, (c1 - c0) * px, color);
  };

  let ctxRef = null;
  const bind = (ctx) => {
    ctxRef = ctx;
  };
  const ctxFillSafe = (x, y, w, h, color) => {
    if (!ctxRef || w <= 0 || h <= 0) return;
    ctxRef.fillStyle = color;
    ctxRef.fillRect(x, y, w, h);
  };

  // Draws an exact-height band anchored at design row rAnchor (bottom-up),
  // clamped within [topY, gy] so key architectural features never disappear at 0.62x scale.
  const cellBand = (xCell, cBottom, wCells, hCells, color) => {
    if (wCells <= 0 || hCells <= 0) return;
    const clampedBot = clamp(cBottom, 0, totalH - 1);
    const clampedTop = clamp(clampedBot + hCells, clampedBot + 1, totalH);
    ctxFillSafe(
      cx + xCell * px,
      gy - clampedTop * px,
      wCells * px,
      (clampedTop - clampedBot) * px,
      color
    );
  };

  // Draws a 1-row architectural highlight ledge right inside the top of [r0, r1].
  const topLedge = (xCell, r1, wCells, color) => {
    const c1 = rCell(r1);
    if (c1 <= 0 || wCells <= 0) return;
    ctxFillSafe(cx + xCell * px, gy - c1 * px, wCells * px, px, color);
  };

  return {
    bind,
    px,
    cx,
    gy,
    topY,
    totalH,
    elapsed,
    reducedMotion,
    hovered,
    celebration,
    glow,
    waveBoost,
    activeBoost,
    flashColor,
    flashLight,
    flashStrength,
    rCell,
    rowToY,
    fillCellRect: (xCell, cBottom, wCells, hCells, color) => {
      cellBand(xCell, cBottom, wCells, hCells, color);
    },
    fillRows: rect,
    topLedge,
    rawFill: (xCell, y, wCells, hPx, color) => {
      ctxFillSafe(cx + xCell * px, y, wCells * px, hPx, color);
    },
  };
}

function getAccentColor(index) {
  const len = HOLIDAY_ACCENTS.length;
  return HOLIDAY_ACCENTS[((index % len) + len) % len];
}

// ---------------------------------------------------------------------------
// 1. BURJ KHALIFA (Dubai, 18×84) — asymmetric Y-wing setbacks + LED shimmer
// ---------------------------------------------------------------------------
function renderBurjKhalifa(ctx, opts) {
  const d = normalizeOpts(opts, 84);
  d.bind(ctx);
  const {
    px,
    cx,
    gy,
    topY,
    totalH,
    elapsed,
    reducedMotion,
    hovered,
    celebration,
    glow,
    waveBoost,
    activeBoost,
    flashColor,
    flashLight,
    flashStrength,
    rCell,
    fillRows,
    fillCellRect,
    topLedge,
  } = d;

  const rimColor = hovered
    ? WORLD_PALETTE.glowWhite
    : pickFlashRim(
        WORLD_PALETTE.marbleDark,
        flashColor,
        flashLight,
        flashStrength,
        reducedMotion
      );
  const bodyColor = activeBoost > 0.45 ? WORLD_PALETTE.bodyLight : WORLD_PALETTE.bodyMid;
  const sideLight = hovered
    ? WORLD_PALETTE.snowShade
    : activeBoost > 0.5
      ? WORLD_PALETTE.marbleShade
      : WORLD_PALETTE.ledge;
  const rightShadow = WORLD_PALETTE.shadow;

  // Asymmetric spiral Y-wing setbacks tapering into needle spire
  const tiers = [
    { x: -8, w: 17, r0: 0, r1: 12 },
    { x: -7, w: 15, r0: 12, r1: 20 },
    { x: -7, w: 13, r0: 20, r1: 28 },
    { x: -5, w: 11, r0: 28, r1: 35 },
    { x: -5, w: 9, r0: 35, r1: 43 },
    { x: -3, w: 7, r0: 43, r1: 50 },
    { x: -3, w: 5, r0: 50, r1: 57 },
    { x: -1, w: 3, r0: 57, r1: 63 },
    { x: -1, w: 2, r0: 63, r1: 69 },
  ];

  // Solid base & Y-wing tiers with silver-indigo ribs + chamfer setback ledges
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    fillRows(t.x, t.r0, t.r1, t.w, bodyColor);

    // Subtle glass-curtain central band for depth
    if (t.w >= 5) {
      fillRows(t.x + 2, t.r0, t.r1, t.w - 4, WORLD_PALETTE.glassDark);
    }
    // Left highlight bevel & right shadow edge
    fillRows(t.x, t.r0, t.r1, 1, sideLight);
    if (t.w >= 3) {
      fillRows(t.x + t.w - 1, t.r0, t.r1, 1, hovered ? WORLD_PALETTE.snowShade : rightShadow);
    }
    // Inner tubular vertical ribs echoing the bundled Y-tube structure
    if (t.w >= 9) {
      fillRows(-2, t.r0, t.r1, 1, WORLD_PALETTE.bevel);
      fillRows(2, t.r0, t.r1, 1, WORLD_PALETTE.bevel);
    } else if (t.w >= 5) {
      fillRows(0, t.r0, t.r1, 1, WORLD_PALETTE.marbleDark);
    }

    // Crisp horizontal setback cap (catches firework flash / hover / glow)
    topLedge(t.x, t.r1, t.w, i >= 5 && activeBoost > 0.3 ? WORLD_PALETTE.glowWhite : rimColor);
  }

  // Upward-traveling LED facade shimmer (Option D idle + waveBoost + glow)
  const spireStartC = rCell(69);
  const spireEndC = totalH - 1;
  const maxRibC = Math.min(spireStartC, totalH - 1);
  if (reducedMotion) {
    for (let c = 2; c < maxRibC; c += 4) {
      const col = activeBoost > 0.3 ? WORLD_PALETTE.glowCyan : WORLD_PALETTE.marbleShade;
      fillCellRect(0, c, 1, 1, col);
      if (c < rCell(43)) {
        fillCellRect(-2, c, 1, 1, WORLD_PALETTE.marbleDark);
        fillCellRect(2, c, 1, 1, WORLD_PALETTE.marbleDark);
      }
    }
  } else {
    const waveSpeed = celebration || waveBoost > 0.15 ? 24 : 9.5;
    const pulse = (elapsed * waveSpeed) % (maxRibC + 10);
    for (let c = 1; c < maxRibC; c += 2) {
      const dist = Math.abs(c - pulse);
      const isBand = dist < (activeBoost > 0.35 ? 6 : 2.5);
      const sparkle = Math.sin(elapsed * 2.4 + c * 0.7) > (activeBoost > 0.35 ? -0.35 : 0.45);
      if (isBand || sparkle) {
        const ledColor =
          activeBoost > 0.55
            ? getAccentColor(Math.floor(c * 0.25 + elapsed * 3))
            : dist < 1.5
              ? WORLD_PALETTE.glowWhite
              : glow > 0.25
                ? WORLD_PALETTE.glowGold
                : WORLD_PALETTE.glowCyan;
        fillCellRect(0, c, 1, 1, ledColor);
        if ((waveBoost > 0.2 || celebration || dist < 1.2) && c < rCell(50)) {
          const flankX = c % 4 === 1 ? -2 : 2;
          if (c < rCell(35) || flankX === -2) {
            fillCellRect(flankX, c, 1, 1, isBand ? WORLD_PALETTE.marbleShade : WORLD_PALETTE.glassMid);
          }
        }
      }
    }
  }

  // Super-tall tapering silver needle spire
  if (spireEndC > spireStartC) {
    const spireColor =
      hovered || activeBoost > 0.45
        ? WORLD_PALETTE.snow
        : pickFlashRim(
            WORLD_PALETTE.marbleShade,
            flashColor,
            flashLight,
            flashStrength,
            reducedMotion
          );
    fillCellRect(0, spireStartC, 1, spireEndC - spireStartC, spireColor);
    // Tiny upper spire shimmer node
    if (!reducedMotion && spireEndC - spireStartC >= 5) {
      const nodeC = spireStartC + Math.floor((spireEndC - spireStartC) * 0.55);
      if (Math.sin(elapsed * 3.8 + 0.6) > 0.1 || activeBoost > 0.3) {
        fillCellRect(0, nodeC, 1, 1, WORLD_PALETTE.glowWhite);
      }
    }
  }

  // Blinking red aviation beacon at apex
  drawPixelBeacon(
    ctx,
    cx,
    topY,
    px,
    elapsed,
    0.3,
    glow > 0.4 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.beaconRed,
    WORLD_PALETTE.beaconOff,
    reducedMotion
  );
}

// ---------------------------------------------------------------------------
// 2. EMPIRE STATE (New York, 16×68) — Art Deco setbacks + color-cycling crown
// ---------------------------------------------------------------------------
function renderEmpireState(ctx, opts) {
  const d = normalizeOpts(opts, 68);
  d.bind(ctx);
  const {
    px,
    cx,
    gy,
    topY,
    totalH,
    elapsed,
    reducedMotion,
    hovered,
    celebration,
    glow,
    waveBoost,
    activeBoost,
    flashColor,
    flashLight,
    flashStrength,
    rCell,
    fillRows,
    fillCellRect,
    topLedge,
  } = d;

  const baseRim = hovered
    ? WORLD_PALETTE.glowWhite
    : pickFlashRim(
        WORLD_PALETTE.marbleDark,
        flashColor,
        flashLight,
        flashStrength,
        reducedMotion
      );
  const sideEdge = hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.ledge;
  const shadowEdge = hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.shadow;

  // Classic NYC holiday crown color pairings
  const crownPairs = [
    [WORLD_PALETTE.glowRed, WORLD_PALETTE.glowLime],
    [WORLD_PALETTE.glowGold, WORLD_PALETTE.glowWhite],
    [WORLD_PALETTE.glowCyan, WORLD_PALETTE.glowPink],
    [getAccentColor(5), WORLD_PALETTE.glowWhite],
  ];
  const cycleSpeed = celebration || waveBoost > 0.25 ? 2.4 : glow > 0.2 ? 3.2 : 0.45;
  const pairIdx = reducedMotion ? 1 : Math.floor(elapsed * cycleSpeed) % crownPairs.length;
  const [crownA, crownB] = crownPairs[pairIdx];

  // Lower podium & classic Art Deco setbacks
  fillRows(-7, 0, 18, 15, WORLD_PALETTE.bodyMid);
  fillRows(-6, 18, 26, 13, WORLD_PALETTE.bodyMid);
  fillRows(-5, 26, 36, 11, WORLD_PALETTE.bodyLight);
  fillRows(-3, 36, 51, 7, WORLD_PALETTE.bodyLight);

  // Outer silhouette bevels & shadows
  fillRows(-7, 0, 18, 1, sideEdge);
  fillRows(7, 0, 18, 1, shadowEdge);
  fillRows(-6, 18, 26, 1, sideEdge);
  fillRows(6, 18, 26, 1, shadowEdge);
  fillRows(-5, 26, 36, 1, sideEdge);
  fillRows(5, 26, 36, 1, shadowEdge);
  fillRows(-3, 36, 51, 1, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.marbleDark);
  fillRows(3, 36, 51, 1, shadowEdge);

  // Recessed Art Deco vertical limestone window flutes
  fillRows(-2, 18, 50, 1, WORLD_PALETTE.glassDark);
  fillRows(0, 6, 50, 1, WORLD_PALETTE.glassDark);
  fillRows(2, 18, 50, 1, WORLD_PALETTE.glassDark);

  // Vertical office window strips inside recessed flutes
  const winCountLow = Math.max(1, Math.floor((rCell(48) - rCell(20)) / 3));
  const winYStart = gy - rCell(48) * px;
  const winBoost = reducedMotion ? 0 : activeBoost * 0.85;
  const winOn = glow > 0.35 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.glowAmber;
  drawVerticalWindowStrip(
    ctx,
    cx - 2 * px,
    winYStart,
    winCountLow,
    px * 3,
    px,
    winOn,
    WORLD_PALETTE.glassMid,
    reducedMotion ? 0 : elapsed,
    1.1,
    winBoost
  );
  drawVerticalWindowStrip(
    ctx,
    cx,
    winYStart,
    winCountLow,
    px * 3,
    px,
    WORLD_PALETTE.glowGold,
    WORLD_PALETTE.glassDark,
    reducedMotion ? 0 : elapsed,
    2.7,
    winBoost
  );
  drawVerticalWindowStrip(
    ctx,
    cx + 2 * px,
    winYStart,
    winCountLow,
    px * 3,
    px,
    winOn,
    WORLD_PALETTE.glassMid,
    reducedMotion ? 0 : elapsed,
    4.3,
    winBoost
  );

  // Crisp horizontal Art Deco setback caps (drawn after windows so ledges never break)
  topLedge(-7, 18, 15, baseRim);
  topLedge(-6, 26, 13, baseRim);
  topLedge(-5, 36, 11, baseRim);

  // 86th-floor observation deck collar (protruding 1-cell parapet)
  const collarC = clamp(rCell(50), 2, totalH - 8);
  fillCellRect(-4, collarC, 9, 1, hovered ? WORLD_PALETTE.glowWhite : baseRim);

  // Floodlit upper tiers (color-cycling Art Deco crown)
  const tier1Bot = collarC + 1;
  const tier1H = Math.max(2, rCell(54) - rCell(51));
  fillCellRect(-2, tier1Bot, 5, tier1H, WORLD_PALETTE.bevel);
  fillCellRect(-2, tier1Bot, 5, 1, crownA);
  fillCellRect(-1, tier1Bot + 1, 3, Math.max(1, tier1H - 1), crownB);
  // Subtle lit window dots on gallery face
  fillCellRect(-2, tier1Bot + 1, 1, 1, crownA);
  fillCellRect(2, tier1Bot + 1, 1, 1, crownA);

  // Mooring mast crown
  const mastBot = tier1Bot + tier1H;
  const mastTop = Math.min(totalH - 3, Math.max(mastBot + 2, rCell(59)));
  fillCellRect(-1, mastBot, 3, mastTop - mastBot, WORLD_PALETTE.marbleDark);
  fillCellRect(-1, mastBot, 1, mastTop - mastBot, crownB);
  fillCellRect(1, mastBot, 1, mastTop - mastBot, crownB);
  fillCellRect(0, mastBot, 1, mastTop - mastBot, activeBoost > 0.3 ? WORLD_PALETTE.glowWhite : crownA);

  // Tall antenna needle spire + cross-collar ring
  const spireH = totalH - 1 - mastTop;
  if (spireH > 0) {
    fillCellRect(0, mastTop, 1, spireH, hovered || activeBoost > 0.4 ? WORLD_PALETTE.snow : WORLD_PALETTE.marbleShade);
    if (spireH >= 4) {
      fillCellRect(
        -1,
        mastTop + Math.floor(spireH * 0.45),
        3,
        1,
        activeBoost > 0.3 ? crownA : baseRim
      );
    }
  }

  // Apex blinking aviation beacon
  drawPixelBeacon(
    ctx,
    cx,
    topY,
    px,
    elapsed,
    1.5,
    glow > 0.4 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.beaconRed,
    WORLD_PALETTE.beaconOff,
    reducedMotion
  );
}

// ---------------------------------------------------------------------------
// 3. TAIPEI 101 (Taipei, 14×66) — 8 stacked bamboo-box segments + gold rims
// ---------------------------------------------------------------------------
function renderTaipei101(ctx, opts) {
  const d = normalizeOpts(opts, 66);
  d.bind(ctx);
  const {
    px,
    cx,
    topY,
    totalH,
    elapsed,
    reducedMotion,
    hovered,
    celebration,
    glow,
    waveBoost,
    activeBoost,
    flashColor,
    flashLight,
    flashStrength,
    rCell,
    fillRows,
    fillCellRect,
    topLedge,
  } = d;

  const rimColor = hovered
    ? WORLD_PALETTE.glowWhite
    : pickFlashRim(
        WORLD_PALETTE.glowAmber,
        flashColor,
        flashLight,
        flashStrength,
        reducedMotion
      );

  // Sloped monumental podium base (0..10)
  fillRows(-6, 0, 5, 13, WORLD_PALETTE.bodyDeep);
  fillRows(-6, 0, 5, 1, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.jade);
  fillRows(6, 0, 5, 1, hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.shadow);
  topLedge(-6, 5, 13, WORLD_PALETTE.ledge);

  fillRows(-5, 5, 10, 11, WORLD_PALETTE.bodyMid);
  fillRows(-4, 5, 10, 9, WORLD_PALETTE.glassDark);
  fillRows(-5, 5, 10, 1, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.jade);
  fillRows(5, 5, 10, 1, hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.shadow);
  topLedge(-5, 10, 11, rimColor);

  // 8 unmistakable stacked outward-flared "bamboo-box" segments (10..58)
  const segStart = rCell(10);
  const segEnd = rCell(58);
  const activeBox = reducedMotion
    ? -1
    : Math.floor(elapsed * (celebration || waveBoost > 0.2 ? 9 : 2.6)) % 8;

  for (let k = 0; k < 8; k++) {
    const c0 = segStart + Math.round((k * (segEnd - segStart)) / 8);
    const c1 = segStart + Math.round(((k + 1) * (segEnd - segStart)) / 8);
    const segH = c1 - c0;
    if (segH <= 0) continue;

    const isChased = k === activeBox || waveBoost > 0.35 || glow > 0.35 || celebration;
    const bodyJade =
      activeBoost > 0.55
        ? getAccentColor(k + Math.floor(elapsed * 2))
        : isChased && !reducedMotion
          ? WORLD_PALETTE.jadeLight
          : WORLD_PALETTE.jade;
    const lipGold =
      hovered
        ? WORLD_PALETTE.glowWhite
        : activeBoost > 0.45 && k === activeBox
          ? WORLD_PALETTE.glowWhite
          : rimColor;

    // 1) Tucked waist at bottom of segment (shows distinct inward notch)
    fillCellRect(-3, c0, 7, 1, WORLD_PALETTE.shadow);

    // 2) Flared jade-teal trapezoidal body
    if (segH >= 3) {
      fillCellRect(-4, c0 + 1, 9, segH - 2, bodyJade);
      // Darker glass window core so bamboo silhouette breathes
      fillCellRect(-3, c0 + 1, 7, segH - 2, isChased && glow > 0.3 ? WORLD_PALETTE.jade : WORLD_PALETTE.glassDark);
      // Crisp lit edges & right shadow
      fillCellRect(-4, c0 + 1, 1, segH - 2, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.jadeLight);
      fillCellRect(4, c0 + 1, 1, segH - 2, hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.bodyDeep);
      // Vertical jade rib dividers
      fillCellRect(-1, c0 + 1, 1, segH - 2, bodyJade);
      fillCellRect(1, c0 + 1, 1, segH - 2, bodyJade);
    }

    // 3) Outward-flared top rim lip (11 cells wide) + hanging coin medallions!
    if (segH >= 2) {
      fillCellRect(-5, c1 - 1, 11, 1, lipGold);
      // Tiny central gold Ruyi emblem on mid-upper box faces
      if (segH >= 4) {
        fillCellRect(0, c1 - 2, 1, 1, isChased ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.glowGold);
      }
      // Corner hanging gold coin medallion pixels
      if (segH >= 3) {
        fillCellRect(-5, c1 - 2, 1, 1, WORLD_PALETTE.glowGold);
        fillCellRect(5, c1 - 2, 1, 1, WORLD_PALETTE.glowGold);
      }
    } else {
      fillCellRect(-5, c0, 11, 1, lipGold);
    }
  }

  // Tapered lotus crown + spire (58..66)
  const crownTop = Math.min(totalH - 2, segEnd + Math.max(2, rCell(62) - segEnd));
  fillCellRect(-3, segEnd, 7, 1, WORLD_PALETTE.jade);
  if (crownTop > segEnd + 1) {
    fillCellRect(-2, segEnd + 1, 5, crownTop - (segEnd + 1), hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.glowGold);
  }
  // Tapered needle spire
  const spireH = totalH - 1 - crownTop;
  if (spireH > 0) {
    fillCellRect(0, crownTop, 1, spireH, hovered || activeBoost > 0.35 ? WORLD_PALETTE.snow : WORLD_PALETTE.marbleShade);
    if (spireH >= 2) {
      fillCellRect(-1, crownTop, 3, 1, rimColor);
    }
  }

  drawPixelBeacon(
    ctx,
    cx,
    topY,
    px,
    elapsed,
    2.2,
    glow > 0.4 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.beaconRed,
    WORLD_PALETTE.beaconOff,
    reducedMotion
  );
}

// ---------------------------------------------------------------------------
// 4. PETRONAS (Kuala Lumpur, 22×64) — Twin tapered towers + 2-deck Skybridge
// ---------------------------------------------------------------------------
function renderPetronas(ctx, opts) {
  const d = normalizeOpts(opts, 64);
  d.bind(ctx);
  const {
    px,
    cx,
    gy,
    topY,
    totalH,
    elapsed,
    reducedMotion,
    hovered,
    celebration,
    glow,
    waveBoost,
    activeBoost,
    flashColor,
    flashLight,
    flashStrength,
    rCell,
    fillRows,
    fillCellRect,
    topLedge,
  } = d;

  const rimColor = hovered
    ? WORLD_PALETTE.glowWhite
    : pickFlashRim(
        WORLD_PALETTE.marbleShade,
        flashColor,
        flashLight,
        flashStrength,
        reducedMotion
      );
  const steelLit = hovered ? WORLD_PALETTE.snow : WORLD_PALETTE.marbleDark;
  const bodyColor = activeBoost > 0.45 ? WORLD_PALETTE.bodyLight : WORLD_PALETTE.bodyMid;

  // Symmetric twin tower centers: cL = -6, cR = +6 (open sky gap between them!)
  const centers = [-6, 6];

  for (let ti = 0; ti < 2; ti++) {
    const tc = centers[ti];

    // Base tier (0..20, width 9) — 3-cell open gap between towers
    fillRows(tc - 4, 0, 20, 9, bodyColor);
    fillRows(tc - 3, 0, 20, 7, WORLD_PALETTE.glassDark);
    fillRows(tc - 4, 0, 20, 1, ti === 0 ? steelLit : WORLD_PALETTE.bevel);
    fillRows(tc + 4, 0, 20, 1, ti === 1 ? (hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.shadow) : WORLD_PALETTE.bevel);
    // Vertical faceted stainless base ribs echoing upper tiers
    fillRows(tc - 2, 0, 20, 1, WORLD_PALETTE.bevel);
    fillRows(tc, 0, 20, 1, WORLD_PALETTE.marbleDark);
    fillRows(tc + 2, 0, 20, 1, WORLD_PALETTE.bevel);
    topLedge(tc - 4, 20, 9, rimColor);

    // Mid tier (20..38, width 7) — widens sky gap to 5 cells for the iconic Skybridge!
    fillRows(tc - 3, 20, 38, 7, bodyColor);
    fillRows(tc - 2, 20, 38, 5, WORLD_PALETTE.glassDark);
    fillRows(tc - 3, 20, 38, 1, ti === 0 ? steelLit : WORLD_PALETTE.marbleDark);
    fillRows(tc + 3, 20, 38, 1, ti === 1 ? (hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.shadow) : WORLD_PALETTE.marbleDark);
    // Vertical faceted stainless center rib
    fillRows(tc, 20, 38, 1, WORLD_PALETTE.marbleDark);
    topLedge(tc - 3, 38, 7, rimColor);

    // Upper setback tier (38..46, width 5)
    fillRows(tc - 2, 38, 46, 5, bodyColor);
    fillRows(tc - 1, 38, 46, 3, WORLD_PALETTE.glassMid);
    fillRows(tc - 2, 38, 46, 1, ti === 0 ? steelLit : WORLD_PALETTE.marbleDark);
    fillRows(tc + 2, 38, 46, 1, ti === 1 ? (hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.shadow) : WORLD_PALETTE.marbleDark);
    topLedge(tc - 2, 46, 5, rimColor);

    // Faceted Islamic pinnacle crown (46..54, width 3)
    const pinBot = rCell(46);
    const pinTop = Math.min(totalH - 5, Math.max(pinBot + 3, rCell(54)));
    fillCellRect(tc - 1, pinBot, 3, pinTop - pinBot, WORLD_PALETTE.marbleDark);
    fillCellRect(tc, pinBot, 1, pinTop - pinBot, activeBoost > 0.35 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.marbleShade);
    // Pinnacle ring accent near crown top
    fillCellRect(tc - 2, pinBot, 5, 1, rimColor);

    // Tall stainless needle spire (54..63, width 1)
    const spireH = totalH - 1 - pinTop;
    if (spireH > 0) {
      fillCellRect(
        tc,
        pinTop,
        1,
        spireH,
        hovered || activeBoost > 0.4 ? WORLD_PALETTE.snow : WORLD_PALETTE.marbleShade
      );
    }

    // Horizontal stainless-steel spandrel bands & twinkling windows (base through upper tiers)
    const winBot = rCell(3);
    const winTop = rCell(45);
    const tierMidBot = rCell(20);
    const tierUpBot = rCell(38);
    for (let c = winBot; c < winTop; c += 3) {
      if (c === tierMidBot - 1 || c === tierUpBot - 1) continue;
      const lit = reducedMotion
        ? c % 6 === 0
        : Math.sin(elapsed * 2.0 + c * 0.65 + ti * 0.9) > (activeBoost > 0.35 ? -0.45 : 0.05);
      const winColor =
        activeBoost > 0.55
          ? getAccentColor(Math.floor(c * 0.3 + elapsed * 3))
          : lit
            ? glow > 0.3
              ? WORLD_PALETTE.glowGold
              : WORLD_PALETTE.glowCyan
            : WORLD_PALETTE.bevel;
      if (c < tierUpBot) {
        fillCellRect(tc - 2, c, 1, 1, winColor);
        fillCellRect(tc + 2, c, 1, 1, winColor);
      }
      fillCellRect(tc - 1, c, 1, 1, lit ? WORLD_PALETTE.snowShade : WORLD_PALETTE.glassDark);
      fillCellRect(tc + 1, c, 1, 1, lit ? WORLD_PALETTE.snowShade : WORLD_PALETTE.glassDark);
    }

    // Twin blinking aviation beacons flush on top of each tower spire
    drawPixelBeacon(
      ctx,
      cx + tc * px,
      topY,
      px,
      elapsed,
      3.1 + ti * 0.4,
      glow > 0.4 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.beaconRed,
      WORLD_PALETTE.beaconOff,
      reducedMotion
    );
  }

  // Signature glowing 2-deck SKYBRIDGE spanning open night sky (gap -2..+2 = 5 cells)
  const sbBot = clamp(rCell(30), 4, totalH - 12);
  // Diagonal A-frame arch support legs anchoring bridge center to tower inner walls
  fillCellRect(0, sbBot - 1, 1, 1, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.marbleShade);
  fillCellRect(-1, sbBot - 2, 1, 1, steelLit);
  fillCellRect(1, sbBot - 2, 1, 1, steelLit);
  fillCellRect(-2, sbBot - 3, 1, 1, steelLit);
  fillCellRect(2, sbBot - 3, 1, 1, steelLit);

  // Lower deck glass + divider girder + upper deck glass + roof beam
  const bridgePulse =
    reducedMotion || activeBoost > 0.4
      ? true
      : Math.sin(elapsed * 2.8) > -0.65;
  const lowerGlow =
    activeBoost > 0.5
      ? WORLD_PALETTE.glowWhite
      : bridgePulse
        ? WORLD_PALETTE.glowCyan
        : WORLD_PALETTE.marbleShade;
  const upperGlow =
    celebration && !reducedMotion
      ? getAccentColor(Math.floor(elapsed * 3))
      : WORLD_PALETTE.glowWhite;

  // Spans -3..+3 (7 cells wide, firmly anchored into both towers' inner frames)
  fillCellRect(-3, sbBot, 7, 1, rimColor); // bottom girder
  fillCellRect(-2, sbBot + 1, 5, 1, lowerGlow); // glowing lower skybridge deck
  fillCellRect(-3, sbBot + 2, 7, 1, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.marbleDark); // mid beam
  fillCellRect(-2, sbBot + 3, 5, 1, upperGlow); // glowing upper skybridge deck
  fillCellRect(-3, sbBot + 4, 7, 1, rimColor); // top walkway rail
}

// ---------------------------------------------------------------------------
// 5. CN TOWER (Toronto, 12×74) — Slim shaft, cyan/pink pod, SkyPod & tall mast
// ---------------------------------------------------------------------------
function renderCnTower(ctx, opts) {
  const d = normalizeOpts(opts, 74);
  d.bind(ctx);
  const {
    px,
    cx,
    topY,
    totalH,
    elapsed,
    reducedMotion,
    hovered,
    celebration,
    glow,
    waveBoost,
    activeBoost,
    flashColor,
    flashLight,
    flashStrength,
    rCell,
    fillRows,
    fillCellRect,
  } = d;

  const rimColor = hovered
    ? WORLD_PALETTE.glowWhite
    : pickFlashRim(
        WORLD_PALETTE.marbleShade,
        flashColor,
        flashLight,
        flashStrength,
        reducedMotion
      );

  // CN Tower signature cyan / magenta night LED palette
  const phase = reducedMotion ? 0 : Math.sin(elapsed * (celebration || waveBoost > 0.2 ? 3.5 : 0.9));
  const podMain =
    activeBoost > 0.55 && !reducedMotion
      ? getAccentColor(Math.floor(elapsed * 4))
      : phase >= 0
        ? WORLD_PALETTE.glowCyan
        : WORLD_PALETTE.glowPink;
  const podAlt =
    phase >= 0 ? WORLD_PALETTE.glowPink : WORLD_PALETTE.glowCyan;

  // Tapered tripod buttress base (0..10)
  fillRows(-3, 0, 4, 7, WORLD_PALETTE.bodyMid);
  fillRows(-3, 0, 4, 1, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.marbleDark);
  fillRows(3, 0, 4, 1, hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.shadow);
  fillRows(-1, 0, 2, 1, WORLD_PALETTE.shadow);
  fillRows(1, 0, 2, 1, WORLD_PALETTE.shadow);

  fillRows(-2, 4, 10, 5, WORLD_PALETTE.bodyLight);
  fillRows(-2, 4, 10, 1, WORLD_PALETTE.marbleDark);
  fillRows(2, 4, 10, 1, WORLD_PALETTE.shadow);

  // Ultra-slim concrete shaft (10..mainPod)
  const mainPodBot = clamp(rCell(42), 10, totalH - 16);
  const shaftBot = rCell(10);
  if (mainPodBot > shaftBot) {
    fillCellRect(-1, shaftBot, 3, mainPodBot - shaftBot, WORLD_PALETTE.bodyLight);
    fillCellRect(-1, shaftBot, 1, mainPodBot - shaftBot, hovered ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.marbleDark);
    fillCellRect(0, shaftBot, 1, mainPodBot - shaftBot, WORLD_PALETTE.marbleShade);
    fillCellRect(1, shaftBot, 1, mainPodBot - shaftBot, hovered ? WORLD_PALETTE.snowShade : WORLD_PALETTE.bevel);

    // Subtle vertical shaft elevator/LED chase (Option D)
    if (reducedMotion) {
      for (let c = shaftBot + 2; c < mainPodBot; c += 4) {
        fillCellRect(0, c, 1, 1, WORLD_PALETTE.glowCyan);
      }
    } else {
      const chaseC = shaftBot + ((elapsed * (waveBoost > 0.2 || celebration ? 24 : 11)) % Math.max(1, mainPodBot - shaftBot));
      for (let c = shaftBot; c < mainPodBot; c += 2) {
        const dist = Math.abs(c - chaseC);
        if (dist < (activeBoost > 0.35 ? 4.5 : 2.2)) {
          fillCellRect(
            0,
            c,
            1,
            1,
            dist < 1.2 ? WORLD_PALETTE.glowWhite : podMain
          );
        }
      }
    }
  }

  // Iconic Main Observation Pod saucer (guaranteed 5 rows tall even at 0.62x)
  fillCellRect(-2, mainPodBot, 5, 1, WORLD_PALETTE.shadow); // underside taper
  fillCellRect(-4, mainPodBot + 1, 9, 1, WORLD_PALETTE.marbleDark); // flared hull
  fillCellRect(-5, mainPodBot + 2, 11, 1, podMain); // glowing cyan/pink outer ring
  fillCellRect(-5, mainPodBot + 3, 11, 1, WORLD_PALETTE.glassDark); // panoramic glass band
  // Sparkling observation deck window pixels
  for (let wx = -4; wx <= 4; wx += 2) {
    const lit =
      reducedMotion || activeBoost > 0.3 || Math.sin(elapsed * 2.5 + wx * 0.9) > -0.3;
    fillCellRect(wx, mainPodBot + 3, 1, 1, lit ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.glassMid);
  }
  fillCellRect(-3, mainPodBot + 4, 7, 1, rimColor); // upper dome cap

  // Slender neck between Main Pod and SkyPod
  const skyPodBot = clamp(
    Math.max(mainPodBot + 6, rCell(53)),
    mainPodBot + 5,
    totalH - 7
  );
  fillCellRect(-1, mainPodBot + 5, 3, skyPodBot - (mainPodBot + 5), WORLD_PALETTE.marbleDark);
  fillCellRect(0, mainPodBot + 5, 1, skyPodBot - (mainPodBot + 5), podMain);

  // Upper SkyPod collar saucer (guaranteed 3 rows tall)
  fillCellRect(-2, skyPodBot, 5, 1, WORLD_PALETTE.bevel);
  fillCellRect(-3, skyPodBot + 1, 7, 1, glow > 0.35 ? WORLD_PALETTE.glowWhite : podAlt);
  fillCellRect(-2, skyPodBot + 2, 5, 1, rimColor);

  // Ultra-tall white/silver antenna broadcast mast + lit rings
  const mastBot = skyPodBot + 3;
  const mastH = totalH - 1 - mastBot;
  if (mastH > 0) {
    fillCellRect(
      0,
      mastBot,
      1,
      mastH,
      hovered || activeBoost > 0.4 ? WORLD_PALETTE.snow : WORLD_PALETTE.marble
    );
    if (mastH >= 6) {
      const r1 = mastBot + Math.floor(mastH * 0.35);
      const r2 = mastBot + Math.floor(mastH * 0.7);
      fillCellRect(-1, r1, 3, 1, podMain);
      fillCellRect(-1, r2, 3, 1, podAlt);
    }
  }

  drawPixelBeacon(
    ctx,
    cx,
    topY,
    px,
    elapsed,
    0.8,
    glow > 0.4 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.beaconRed,
    WORLD_PALETTE.beaconOff,
    reducedMotion
  );
}

// ---------------------------------------------------------------------------
// 6. TOKYO TOWER (Tokyo, 16×68) — Red-orange & white open A-frame lattice
// ---------------------------------------------------------------------------
function renderTokyoTower(ctx, opts) {
  const d = normalizeOpts(opts, 68);
  d.bind(ctx);
  const {
    px,
    cx,
    topY,
    totalH,
    elapsed,
    reducedMotion,
    hovered,
    celebration,
    glow,
    waveBoost,
    activeBoost,
    flashColor,
    flashLight,
    flashStrength,
    rCell,
    fillCellRect,
  } = d;

  const rimColor = hovered
    ? WORLD_PALETTE.glowWhite
    : pickFlashRim(
        WORLD_PALETTE.steelWhite,
        flashColor,
        flashLight,
        flashStrength,
        reducedMotion
      );

  // Alternating red-orange & white horizontal steel band palette
  const bandColor = (isRed, bandIdx) => {
    if (waveBoost > 0.35 || (celebration && !reducedMotion)) {
      if (Math.sin(elapsed * 5 + bandIdx * 1.4) > 0.55) {
        return getAccentColor(bandIdx + Math.floor(elapsed * 3));
      }
    }
    if (glow > 0.35) {
      return isRed ? WORLD_PALETTE.glowRed : WORLD_PALETTE.glowWhite;
    }
    return isRed ? WORLD_PALETTE.steelRed : WORLD_PALETTE.steelWhite;
  };

  // Key structural vertical anchors (guaranteed legible even at 0.62x scale)
  const mainDeckBot = clamp(rCell(28), 8, totalH - 18);
  const mainDeckH = Math.max(3, rCell(33) - rCell(28));
  const mainDeckTop = mainDeckBot + mainDeckH;

  const topDeckBot = clamp(
    Math.max(mainDeckTop + 5, rCell(49)),
    mainDeckTop + 4,
    totalH - 7
  );
  const topDeckH = Math.max(3, rCell(53) - rCell(49));
  const topDeckTop = topDeckBot + topDeckH;

  // Lower arched A-frame open steel legs (0..mainDeckBot): white -> red -> white
  for (let c = 0; c < mainDeckBot; c++) {
    const t = c / Math.max(1, mainDeckBot - 1);
    const bandIdx = t < 0.34 ? 0 : t < 0.68 ? 1 : 2;
    const isRed = bandIdx === 1;
    const steel = bandColor(isRed, bandIdx);
    const steelShadow = isRed ? WORLD_PALETTE.steelRedDark : WORLD_PALETTE.marbleDark;

    // Concave flared inward taper from outer half-width 7 down to 3
    const halfOut = Math.round(3 + 4 * Math.pow(1 - t, 1.45));
    const legW = t < 0.5 ? 2 : 1;

    // Left A-frame leg (open sky shines between legs!)
    fillCellRect(-halfOut, c, 1, 1, hovered ? WORLD_PALETTE.glowWhite : steel);
    if (legW === 2) {
      fillCellRect(-halfOut + 1, c, 1, 1, steelShadow);
    }

    // Right A-frame leg
    fillCellRect(halfOut, c, 1, 1, hovered ? WORLD_PALETTE.snowShade : steel);
    if (legW === 2) {
      fillCellRect(halfOut - 1, c, 1, 1, steelShadow);
    }

    // Open sky arch under lower legs; sparse X-lattice cross-braces near upper throat
    const archTopC = Math.round(mainDeckBot * 0.58);
    if (c === archTopC) {
      // Crisp arch crown lintel
      fillCellRect(-halfOut + 1, c, halfOut * 2 - 1, 1, steelShadow);
    } else if (c > archTopC) {
      const innerHalf = halfOut - legW;
      if (innerHalf >= 1) {
        if (c % 2 === 0) {
          fillCellRect(-innerHalf + 1, c, 1, 1, steelShadow);
          fillCellRect(innerHalf - 1, c, 1, 1, steelShadow);
        } else if (c % 4 === 1) {
          fillCellRect(0, c, 1, 1, steel);
        }
      }
    }
  }

  // Main Observation Deck (bold two-story box with glowing warm windows)
  fillCellRect(-4, mainDeckBot, 9, mainDeckH, bandColor(true, 3));
  fillCellRect(-4, mainDeckBot, 9, 1, WORLD_PALETTE.steelRedDark);
  fillCellRect(-4, mainDeckTop - 1, 9, 1, rimColor);
  // Panoramic warm glowing deck windows
  const deckWinC = mainDeckBot + 1;
  fillCellRect(-3, deckWinC, 7, Math.max(1, mainDeckH - 2), WORLD_PALETTE.glassDark);
  for (let wx = -3; wx <= 3; wx += 2) {
    const lit =
      reducedMotion || activeBoost > 0.3 || Math.sin(elapsed * 2.2 + wx * 1.1) > -0.5;
    fillCellRect(
      wx,
      deckWinC,
      1,
      Math.max(1, mainDeckH - 2),
      lit ? WORLD_PALETTE.glowGold : WORLD_PALETTE.glowAmber
    );
  }

  // Upper tapering steel lattice shaft (mainDeckTop..topDeckBot): red -> white
  const midSpan = topDeckBot - mainDeckTop;
  for (let i = 0; i < midSpan; i++) {
    const c = mainDeckTop + i;
    const t = i / Math.max(1, midSpan - 1);
    const isRed = t < 0.5;
    const steel = bandColor(isRed, isRed ? 4 : 5);
    const steelShadow = isRed ? WORLD_PALETTE.steelRedDark : WORLD_PALETTE.marbleDark;

    if (isRed) {
      // 5-cell wide open lattice with sky peeking through center!
      fillCellRect(-2, c, 1, 1, hovered ? WORLD_PALETTE.glowWhite : steel);
      fillCellRect(2, c, 1, 1, hovered ? WORLD_PALETTE.snowShade : steel);
      fillCellRect(i % 2 === 0 ? -1 : 1, c, 1, 1, steelShadow);
      if (i % 3 === 0) fillCellRect(0, c, 1, 1, steel);
    } else {
      // 3-cell wide upper tapered steel neck aligned cleanly with white band
      fillCellRect(-1, c, 1, 1, hovered ? WORLD_PALETTE.glowWhite : steel);
      fillCellRect(1, c, 1, 1, hovered ? WORLD_PALETTE.snowShade : steel);
      if (i % 2 === 0) fillCellRect(0, c, 1, 1, steelShadow);
    }
  }

  // Top Observation Deck collar
  fillCellRect(-2, topDeckBot, 5, topDeckH, bandColor(false, 6));
  fillCellRect(-2, topDeckBot, 5, 1, WORLD_PALETTE.steelRed);
  fillCellRect(-2, topDeckTop - 1, 5, 1, rimColor);
  const topWinC = topDeckBot + 1;
  fillCellRect(-1, topWinC, 3, Math.max(1, topDeckH - 2), activeBoost > 0.35 ? WORLD_PALETTE.glowCyan : WORLD_PALETTE.glowWhite);

  // Red & white banded broadcast antenna mast
  const mastH = totalH - 1 - topDeckTop;
  if (mastH > 0) {
    for (let i = 0; i < mastH; i++) {
      const c = topDeckTop + i;
      const t = i / Math.max(1, mastH);
      const bandIdx = t < 0.34 ? 7 : t < 0.67 ? 8 : 9;
      const isRed = bandIdx !== 8;
      const steel = hovered ? WORLD_PALETTE.snow : bandColor(isRed, bandIdx);
      if (i === 0 && mastH >= 3) {
        fillCellRect(-1, c, 3, 1, steel);
      } else {
        fillCellRect(0, c, 1, 1, steel);
      }
    }
  }

  drawPixelBeacon(
    ctx,
    cx,
    topY,
    px,
    elapsed,
    1.1,
    glow > 0.4 ? WORLD_PALETTE.glowWhite : WORLD_PALETTE.beaconRed,
    WORLD_PALETTE.beaconOff,
    reducedMotion
  );
}

// ---------------------------------------------------------------------------
// Exported Landmark Registry
// ---------------------------------------------------------------------------
export const TALL_TOWER_LANDMARKS = [
  {
    id: 'burj_khalifa',
    name: 'BURJ KHALIFA',
    city: 'DUBAI',
    utcOffsetMin: 240,
    greeting: "SANA SA'IDA!",
    announceText: 'Burj Khalifa in Dubai shimmered across the sky! Sana Saida!',
    sfx: 'chime',
    salutePattern: 'willow',
    salutePalette: { main: '#00f5ff', light: '#d6ffff', dark: '#0088aa' },
    saluteSecondary: '#ffe600',
    widthCells: 18,
    heightCells: 84,
    needsLowCutout: false,
    render: renderBurjKhalifa,
  },
  {
    id: 'empire_state',
    name: 'EMPIRE STATE',
    city: 'NEW YORK',
    utcOffsetMin: -300,
    greeting: 'HAPPY 2027 NYC!',
    announceText: 'Empire State Building lit up Midtown Manhattan! Happy 2027 NYC!',
    sfx: 'cheer',
    salutePattern: 'starburst',
    salutePalette: { main: '#ff3b7f', light: '#ffd1e3', dark: '#9e134b' },
    saluteSecondary: '#ffe600',
    widthCells: 16,
    heightCells: 68,
    needsLowCutout: false,
    render: renderEmpireState,
  },
  {
    id: 'taipei_101',
    name: 'TAIPEI 101',
    city: 'TAIPEI',
    utcOffsetMin: 480,
    greeting: 'XIN NIAN KUAI LE!',
    announceText: 'Taipei 101 glowed jade and gold for the New Year! Xin Nian Kuai Le!',
    sfx: 'chime',
    salutePattern: 'ring',
    salutePalette: { main: '#5ce6cf', light: '#dbfff8', dark: '#117060' },
    saluteSecondary: '#ffbb22',
    widthCells: 14,
    heightCells: 66,
    needsLowCutout: false,
    render: renderTaipei101,
  },
  {
    id: 'petronas',
    name: 'PETRONAS TOWERS',
    city: 'KUALA LUMPUR',
    utcOffsetMin: 480,
    greeting: 'SELAMAT TAHUN BARU!',
    announceText: 'Petronas Twin Towers lit their skybridge in Kuala Lumpur! Selamat Tahun Baru!',
    sfx: 'bell',
    salutePattern: 'starburst',
    salutePalette: { main: '#b9dcff', light: '#ffffff', dark: '#4d6f9e' },
    saluteSecondary: '#00f5ff',
    widthCells: 22,
    heightCells: 64,
    needsLowCutout: false,
    render: renderPetronas,
  },
  {
    id: 'cn_tower',
    name: 'CN TOWER',
    city: 'TORONTO',
    utcOffsetMin: -300,
    greeting: 'HAPPY 2027!',
    announceText: 'CN Tower pulsed cyan and magenta over Toronto! Happy 2027!',
    sfx: 'chime',
    salutePattern: 'ring',
    salutePalette: { main: '#00f5ff', light: '#ccffff', dark: '#007a8a' },
    saluteSecondary: '#ff3b7f',
    widthCells: 12,
    heightCells: 74,
    needsLowCutout: false,
    render: renderCnTower,
  },
  {
    id: 'tokyo_tower',
    name: 'TOKYO TOWER',
    city: 'TOKYO',
    utcOffsetMin: 540,
    greeting: 'AKEMASHITE 2027!',
    announceText: 'Tokyo Tower beamed red and white across the night! Akemashite 2027!',
    sfx: 'bell',
    salutePattern: 'starburst',
    salutePalette: { main: '#ff4242', light: '#ffd4d4', dark: '#a81c2b' },
    saluteSecondary: '#f0f4ff',
    widthCells: 16,
    heightCells: 68,
    needsLowCutout: false,
    render: renderTokyoTower,
  },
];
