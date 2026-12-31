/**
 * Shared palette, geometry, lighting, and clock helpers for 8-bit world landmarks.
 * Pure ES module with zero DOM globals (safe under Node and browser).
 */

export const WORLD_PX = 4;

// Atmospheric twilight palette aligned with fireworks.js SKY_BANDS & ordinary town
export const WORLD_PALETTE = {
  bodyDeep: '#110e30',
  bodyMid: '#151238',
  bodyLight: '#181442',
  bevel: '#231d56',
  shadow: '#0c0926',
  ledge: '#2d266b',
  glassDark: '#1b1647',
  glassMid: '#26215c',
  glowGold: '#ffe600',
  glowAmber: '#ffbb22',
  glowWhite: '#fff7a8',
  glowCyan: '#00f5ff',
  glowPink: '#ff3b7f',
  glowLime: '#39ff14',
  glowRed: '#ff2e55',
  beaconRed: '#ff3b7f',
  beaconOff: '#5e1635',
  snow: '#ffffff',
  snowShade: '#b9dcff',
  marble: '#eef2ff',
  marbleShade: '#b9dcff',
  marbleDark: '#8091c2',
  flameCore: '#fff7a8',
  flameMid: '#ffe600',
  flameHot: '#ff7a00',
  steelRed: '#ff4242',
  steelRedDark: '#a81c2b',
  steelWhite: '#f0f4ff',
  jade: '#1aa68f',
  jadeLight: '#5ce6cf',
};

export const HOLIDAY_ACCENTS = [
  '#ff3b7f',
  '#ffe600',
  '#39ff14',
  '#00f5ff',
  '#ff7a00',
  '#c85cff',
];

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function normalizeYaw(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function shortestDelta(fromDeg, toDeg) {
  let d = (toDeg - fromDeg) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

export function snapPx(v, px = WORLD_PX) {
  const step = px > 0 ? px : WORLD_PX;
  return Math.floor(v / step) * step;
}

export function computeLandmarkUnitPx(width, height) {
  const w = Number.isFinite(width) ? width : 1280;
  const h = Number.isFinite(height) ? height : 720;
  return w < 480 || h <= 500 ? 3 : 4;
}

export function computeLandmarkHeightScale(height) {
  const h = Number.isFinite(height) ? height : 720;
  if (h <= 500) return 0.62;
  if (h < 620) return 0.8;
  return 1.0;
}

export function pickFlashRim(
  baseColor,
  flashColor,
  flashLight,
  flashStrength = 0,
  reducedMotion = false
) {
  if (!flashColor || !(flashStrength > 0.25)) return baseColor;
  if (flashStrength > 0.65 && !reducedMotion && flashLight) {
    return flashLight;
  }
  return flashColor;
}

export function drawPixelBeacon(
  ctx,
  cx,
  topY,
  px = WORLD_PX,
  elapsed = 0,
  phase = 0,
  colorOn = WORLD_PALETTE.beaconRed,
  colorOff = WORLD_PALETTE.beaconOff,
  reducedMotion = false
) {
  const x = snapPx(cx, px);
  const y = snapPx(topY, px);
  const lit = reducedMotion ? true : Math.sin(elapsed * 3.2 + phase) > 0;
  ctx.fillStyle = lit ? colorOn : colorOff;
  ctx.fillRect(x, y, px, px);
  if (lit && !reducedMotion) {
    const wingH = Math.max(1, Math.floor(px * 0.5));
    const wingY = y + Math.floor((px - wingH) * 0.5);
    ctx.fillStyle = WORLD_PALETTE.glowWhite;
    ctx.fillRect(x - px, wingY, px, wingH);
    ctx.fillRect(x + px, wingY, px, wingH);
  }
}

export function drawVerticalWindowStrip(
  ctx,
  x,
  y,
  count,
  stepY,
  px = WORLD_PX,
  colorOn = WORLD_PALETTE.glowGold,
  colorOff = WORLD_PALETTE.glassDark,
  elapsed = 0,
  seed = 0,
  activeBoost = 0
) {
  if (!ctx || count <= 0) return;
  const wx = snapPx(x, px);
  const step = stepY > 0 ? stepY : px * 2;
  const boost = clamp(Number.isFinite(activeBoost) ? activeBoost : 0, 0, 1);
  const litThreshold = -0.35 - boost * 0.85;
  for (let i = 0; i < count; i++) {
    const wy = snapPx(y + i * step, px);
    const wave = Math.sin(elapsed * 1.1 + seed * 1.7 + i * 0.85);
    ctx.fillStyle = boost > 0.35 || wave > litThreshold ? colorOn : colorOff;
    ctx.fillRect(wx, wy, px, px);
  }
}

export function formatLocalCityTime(serverNowMs, utcOffsetMin = 0) {
  const baseMs = Number.isFinite(serverNowMs) ? serverNowMs : Date.now();
  const offsetMs = (Number.isFinite(utcOffsetMin) ? utcOffsetMin : 0) * 60000;
  const shifted = new Date(baseMs + offsetMs);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Computes a smooth left-to-right traveling light wave pulse (0..1)
 * across the 360° skyline when the 2027 arch click or Celebration triggers it.
 */
export function computeWorldWaveBoost(worldWaveStartAt, elapsed, azDeg = 0) {
  if (!Number.isFinite(worldWaveStartAt) || worldWaveStartAt < 0) return 0;
  const dt = elapsed - worldWaveStartAt;
  const sweepDuration = 2.6;
  const totalDuration = 3.4;
  if (dt < 0 || dt > totalDuration) return 0;

  const waveAz = normalizeYaw((dt / sweepDuration) * 360);
  const distDeg = Math.abs(shortestDelta(normalizeYaw(azDeg), waveAz));
  const halfWidthDeg = 58;
  if (distDeg >= halfWidthDeg) return 0;

  const spatial = Math.cos(((distDeg / halfWidthDeg) * Math.PI) * 0.5);
  const fadeIn = dt < 0.18 ? dt / 0.18 : 1;
  const fadeOut = dt > sweepDuration ? 1 - (dt - sweepDuration) / (totalDuration - sweepDuration) : 1;
  return clamp(spatial * spatial * fadeIn * fadeOut, 0, 1);
}
