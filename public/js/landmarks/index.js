/**
 * Barrel registry exporting all 12 world landmark renderers plus shared & layout helpers.
 */

import { TALL_TOWER_LANDMARKS } from './towers-tall.js';
import { GLOBAL_ICON_LANDMARKS } from './icons-global.js';

export const WORLD_LANDMARKS = [...GLOBAL_ICON_LANDMARKS, ...TALL_TOWER_LANDMARKS];

export const WORLD_LANDMARK_MAP = new Map(
  WORLD_LANDMARKS.map((landmark) => [landmark.id, landmark])
);

export function getWorldLandmark(id) {
  return WORLD_LANDMARK_MAP.get(String(id)) || null;
}

export * from './shared.js';
export * from './layout.js';
