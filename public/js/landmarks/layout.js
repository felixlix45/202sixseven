/**
 * Unified 360° horizon placement layout & projection helpers for all 12 world landmarks.
 * Verified clear of the 8 existing festive compass landmarks
 * (0°, 42°, 90°, 135°, 180°, 225°, 270°, 315°) and South Bay water [161°..199°].
 *
 * Monas (Jakarta) is placed at 16° so it is ALWAYS visible at default yaw = 0°
 * across every viewport width including narrow 390×844 mobile (±22° half-FOV).
 */

import { WORLD_PX, clamp, shortestDelta, snapPx } from './shared.js';

export const WORLD_LANDMARK_SLOTS_360 = [
  // NNE corridor (10°–31°): visible immediately right of North 0° Clock Tower
  {
    id: 'monas',
    azDeg: 16,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },
  {
    id: 'eiffel_tower',
    azDeg: 26,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },

  // ENE corridor (53°–76°)
  {
    id: 'burj_khalifa',
    azDeg: 60,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },
  {
    id: 'oriental_pearl',
    azDeg: 71,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },

  // ESE corridor (104°–120°)
  {
    id: 'empire_state',
    azDeg: 107,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },
  {
    id: 'tokyo_tower',
    azDeg: 117,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },

  // SSE bay shore (150°–160°): low cutout keeps Sydney sails crisp above waterfront
  {
    id: 'sydney_opera_house',
    azDeg: 155,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 6,
    lowCutoutMaxCells: 10,
  },

  // SSW bay shore (200°–209°): ultra-slim CN Tower fits cleanly beside South Bay
  {
    id: 'cn_tower',
    azDeg: 204,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },

  // WSW corridor (241°–253°)
  {
    id: 'petronas',
    azDeg: 247,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },

  // WNW corridor (287°–300°)
  {
    id: 'taipei_101',
    azDeg: 293,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },

  // NNW corridor (330°–350°): frames North 0° Clock Tower on startup
  {
    id: 'marina_bay_sands',
    azDeg: 336,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 0,
    lowCutoutMaxCells: Infinity,
  },
  {
    id: 'taj_mahal',
    azDeg: 346,
    heightScaleMult: 1.0,
    lowCutoutHalfDeg: 6,
    lowCutoutMaxCells: 11,
  },
];

export function getHorizonFovYDeg(width, height) {
  const w = Number.isFinite(width) && width > 0 ? width : 1280;
  const h = Number.isFinite(height) && height > 0 ? height : 720;
  return h > w ? 72 : 58;
}

/**
 * Matches sky-sensor.js isotropic horizontal FOV clamped to [44, 135]
 * so toggling between non-360 manual swipe and 360° dome mode has zero scale jump.
 */
export function getHorizonFovXDeg(width, height) {
  const w = Number.isFinite(width) && width > 0 ? width : 1280;
  const h = Number.isFinite(height) && height > 0 ? height : 720;
  const fovY = getHorizonFovYDeg(w, h);
  return clamp(fovY * (w / h), 44, 135);
}

/**
 * Returns max ordinary-building heightCells cap in front of low-profile landmarks
 * (Sydney Opera House, Taj Mahal), or Infinity when no cutout applies.
 */
export function getLowCutoutCapForAz(azDeg) {
  let minCap = Infinity;
  for (let i = 0; i < WORLD_LANDMARK_SLOTS_360.length; i++) {
    const slot = WORLD_LANDMARK_SLOTS_360[i];
    if (slot.lowCutoutHalfDeg > 0 && Number.isFinite(slot.lowCutoutMaxCells)) {
      if (Math.abs(shortestDelta(azDeg, slot.azDeg)) <= slot.lowCutoutHalfDeg) {
        if (slot.lowCutoutMaxCells < minCap) {
          minCap = slot.lowCutoutMaxCells;
        }
      }
    }
  }
  return minCap;
}

/**
 * Computes screen-space hit-testing box and nameplate anchor for a world landmark.
 */
export function projectLandmarkHitBox(
  def,
  sx,
  groundY,
  px = WORLD_PX,
  heightScale = 1
) {
  const unitPx = px > 0 ? px : WORLD_PX;
  const safeScale = Number.isFinite(heightScale) && heightScale > 0 ? heightScale : 1;
  const widthCells = def && Number.isFinite(def.widthCells) ? def.widthCells : 16;
  const heightCells = def && Number.isFinite(def.heightCells) ? def.heightCells : 48;
  const w = Math.max(unitPx * 6, Math.round(widthCells) * unitPx);
  const h = Math.max(unitPx * 8, Math.round(heightCells * safeScale) * unitPx);
  const cx = snapPx(sx, unitPx);
  const gy = snapPx(groundY, unitPx);
  const x = snapPx(cx - w * 0.5, unitPx);
  const topY = gy - h;
  return {
    x,
    y: topY,
    w,
    h,
    cx,
    topY,
  };
}
