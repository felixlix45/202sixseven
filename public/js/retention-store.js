/**
 * Persistent Client-Side Retention Store
 * Handles 7-day Advent Calendar, 12-stamp 2027 Passport, Weather & Plaza Upgrades,
 * Custom Named Villager, Timezone Hopper Progress, and Arcade Combo/Streak Stats.
 * Safely falls back to in-memory state if localStorage is unavailable or blocked.
 */

const STORAGE_KEY = '202sixseven_retention_v1';
const RHYTHM_MILESTONES = Object.freeze({
  6: 10,
  7: 15,
  15: 25,
  30: 40,
  67: 100,
});
const BASE_HATS = new Set(['santa', 'none', 'tophat', 'beanie']);
const MAX_VILLAGER_NAME = 12;
const MAX_VILLAGER_GREETING = 28;

export const ADVENT_DAYS = [
  {
    day: 1,
    dateLabel: 'DEC 25',
    unlockUtcMs: Date.UTC(2026, 11, 25, 0, 0, 0),
    title: 'SNOWFLAKE BURST',
    rewardLabel: 'Snowflake pattern + 25★',
    rewardType: 'pattern',
    rewardValue: 'snowflake',
    extraHat: null,
    stars: 25,
  },
  {
    day: 2,
    dateLabel: 'DEC 26',
    unlockUtcMs: Date.UTC(2026, 11, 26, 0, 0, 0),
    title: 'SECRET 6-7 JOKES',
    rewardLabel: '6 Secret 6-7 jokes + 25★',
    rewardType: 'jokes',
    rewardValue: 'secret',
    extraHat: null,
    stars: 25,
  },
  {
    day: 3,
    dateLabel: 'DEC 27',
    unlockUtcMs: Date.UTC(2026, 11, 27, 0, 0, 0),
    title: 'CROWN & ROYAL HAT',
    rewardLabel: 'Crown pattern + Crown hat + 30★',
    rewardType: 'pattern',
    rewardValue: 'crown',
    extraHat: 'crown',
    stars: 30,
  },
  {
    day: 4,
    dateLabel: 'DEC 28',
    unlockUtcMs: Date.UTC(2026, 11, 28, 0, 0, 0),
    title: 'NEON COMET',
    rewardLabel: 'Comet pattern + 35★',
    rewardType: 'pattern',
    rewardValue: 'comet',
    extraHat: null,
    stars: 35,
  },
  {
    day: 5,
    dateLabel: 'DEC 29',
    unlockUtcMs: Date.UTC(2026, 11, 29, 0, 0, 0),
    title: 'BONUS TRACK #8',
    rewardLabel: '6-7 Hyperdrive track + 40★',
    rewardType: 'music',
    rewardValue: 'six-seven-hyperdrive',
    extraHat: null,
    stars: 40,
  },
  {
    day: 6,
    dateLabel: 'DEC 30',
    unlockUtcMs: Date.UTC(2026, 11, 30, 0, 0, 0),
    title: 'TWIN 6-7 SUPER-BURST',
    rewardLabel: '6-7 burst + Elf hat + 50★',
    rewardType: 'pattern',
    rewardValue: 'six_seven',
    extraHat: 'elf',
    stars: 50,
  },
  {
    day: 7,
    dateLabel: 'DEC 31',
    unlockUtcMs: Date.UTC(2026, 11, 31, 0, 0, 0),
    title: 'RAINBOW NOVA CROWN',
    rewardLabel: 'Nova Crown pattern + 100★',
    rewardType: 'pattern',
    rewardValue: 'nova_crown',
    extraHat: null,
    stars: 100,
  },
];

export const PASSPORT_STAMPS = [
  {
    id: 'tree',
    title: 'FESTIVAL TREE',
    hint: 'Tap the Giant Christmas Tree',
    icon: '🎄',
    is360: false,
    stars: 20,
  },
  {
    id: 'bell',
    title: 'CLOCK TOWER BELL',
    hint: 'Ring the Town Clock Tower',
    icon: '🔔',
    is360: false,
    stars: 20,
  },
  {
    id: 'banner',
    title: '2027 ARCHWAY',
    hint: 'Cheer under the 2027 Banner',
    icon: '✨',
    is360: false,
    stars: 20,
  },
  {
    id: 'snowman',
    title: 'SNOWMAN DUEL',
    hint: 'Tap a Snowman to toss snow',
    icon: '⛄',
    is360: false,
    stars: 20,
  },
  {
    id: 'villager',
    title: 'TOWN GREETER',
    hint: 'Chat with a walking villager',
    icon: '🧣',
    is360: false,
    stars: 20,
  },
  {
    id: 'santa',
    title: 'SLEIGH SPOTTER',
    hint: 'Tap Santa flying across the sky',
    icon: '🎅',
    is360: false,
    stars: 20,
  },
  {
    id: 'max_nova',
    title: 'MAX CHARGE NOVA',
    hint: 'Hold to launch a full-power shell',
    icon: '💥',
    is360: false,
    stars: 20,
  },
  {
    id: 'wheel',
    title: 'HARBOR WHEEL',
    hint: 'Find & tap the Ferris Wheel in 360°',
    icon: '🎡',
    is360: true,
    stars: 20,
  },
  {
    id: 'bridge',
    title: 'NEON BRIDGE',
    hint: 'Find & tap the Suspension Bridge in 360°',
    icon: '🌉',
    is360: true,
    stars: 20,
  },
  {
    id: 'market',
    title: 'WINTER MARKET',
    hint: 'Find & tap the Market Stalls in 360°',
    icon: '🎪',
    is360: true,
    stars: 20,
  },
  {
    id: 'pagoda',
    title: 'SNOW PAGODA',
    hint: 'Find & tap the Pagoda in 360°',
    icon: '🏯',
    is360: true,
    stars: 20,
  },
  {
    id: 'lighthouse',
    title: 'BEACON TOWER',
    hint: 'Find & tap the Lighthouse in 360°',
    icon: '🗼',
    is360: true,
    stars: 20,
  },
];

export const WEATHER_CATALOG = [
  {
    id: 'snow',
    title: 'CLASSIC SNOW',
    icon: '❄',
    cost: 0,
    desc: 'Gentle pixel flakes drifting over the square.',
  },
  {
    id: 'blizzard',
    title: 'BLIZZARD RUSH',
    icon: '🌬',
    cost: 40,
    desc: 'Fast slanted flurries and crisp wind streaks.',
  },
  {
    id: 'aurora',
    title: 'NORTHERN LIGHTS',
    icon: '🌌',
    cost: 60,
    desc: 'Stepped 8-bit aurora curtains across the sky.',
  },
  {
    id: 'meteor',
    title: 'METEOR SHOWER',
    icon: '☄',
    cost: 80,
    desc: 'Multi-color pixel shooting stars all night.',
  },
  {
    id: 'golden',
    title: 'GOLDEN FINALE',
    icon: '👑',
    cost: 150,
    desc: 'Gold sparkle snow + rainbow roofs (free at 12/12).',
  },
];

export const PROP_CATALOG = [
  {
    id: 'cocoaStand',
    title: 'HOT COCOA STAND',
    icon: '☕',
    cost: 50,
    desc: 'Steaming striped booth tucked on the left plaza.',
  },
  {
    id: 'iceRink',
    title: 'SKATING RINK',
    icon: '⛸',
    cost: 75,
    desc: 'Gliding pixel skaters on a shimmering ice patch.',
  },
  {
    id: 'pixelTrain',
    title: 'HOLIDAY EXPRESS',
    icon: '🚂',
    cost: 100,
    desc: 'Lit crimson steam train puffing across town.',
  },
];

export const HOPPER_ZONES = [
  { key: '540', city: 'TOKYO', tag: 'JST', offsetMinutes: 540 },
  { key: '420', city: 'JAKARTA', tag: 'WIB', offsetMinutes: 420 },
  { key: '0', city: 'LONDON', tag: 'UTC', offsetMinutes: 0 },
  { key: '-300', city: 'NEW YORK', tag: 'EST', offsetMinutes: -300 },
  { key: '-480', city: 'LOS ANGELES', tag: 'PST', offsetMinutes: -480 },
];

const ADVENT_BY_DAY = new Map(ADVENT_DAYS.map((d) => [d.day, d]));
const STAMP_BY_ID = new Map(PASSPORT_STAMPS.map((s) => [s.id, s]));
const WEATHER_BY_ID = new Map(WEATHER_CATALOG.map((w) => [w.id, w]));
const PROP_BY_ID = new Map(PROP_CATALOG.map((p) => [p.id, p]));
const ZONE_BY_KEY = new Map(HOPPER_ZONES.map((z) => [z.key, z]));

function sanitizePlainText(raw, maxLen, fallback) {
  const cleaned = String(raw ?? '')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeHexColor(raw, fallback) {
  const val = String(raw ?? '').trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val)) {
    return val.toLowerCase();
  }
  return fallback;
}

function toNonNegInt(raw, fallback = 0) {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback;
}

function uniqueValidStrings(list, validator) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item !== 'string' || seen.has(item)) continue;
    if (validator && !validator(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

function uniqueValidDays(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const day = Number(item);
    if (!Number.isInteger(day) || !ADVENT_BY_DAY.has(day) || seen.has(day)) continue;
    seen.add(day);
    out.push(day);
  }
  return out.sort((a, b) => a - b);
}

function createInitialState() {
  return {
    stars: 30,
    weather: 'snow',
    unlockedWeathers: ['snow'],
    unlockedProps: [],
    activeProps: {
      cocoaStand: false,
      iceRink: false,
      pixelTrain: false,
    },
    customVillager: {
      enabled: false,
      name: 'VIP',
      greeting: 'HAPPY 2027!',
      coat: '#ff3b7f',
      hat: 'santa',
    },
    claimedAdventDays: [],
    earnedStamps: [],
    celebratedZones: [],
    stats: {
      fireworksLaunched: 0,
      snowballStreak: 0,
      bestSnowballStreak: 0,
      rhythmCombo: 0,
      bestRhythmCombo: 0,
      santaGiftsCaught: 0,
      lanternsReleased: 0,
      lanternsRead: 0,
    },
  };
}

function cloneState(state) {
  return {
    stars: state.stars,
    weather: state.weather,
    unlockedWeathers: [...state.unlockedWeathers],
    unlockedProps: [...state.unlockedProps],
    activeProps: { ...state.activeProps },
    customVillager: { ...state.customVillager },
    claimedAdventDays: [...state.claimedAdventDays],
    earnedStamps: [...state.earnedStamps],
    celebratedZones: [...state.celebratedZones],
    stats: { ...state.stats },
  };
}

function getUnlockedHatsForDays(claimedAdventDays) {
  const claimed = new Set(claimedAdventDays);
  const hats = [];
  for (const entry of ADVENT_DAYS) {
    if (claimed.has(entry.day) && entry.extraHat && !hats.includes(entry.extraHat)) {
      hats.push(entry.extraHat);
    }
  }
  return hats;
}

function normalizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const claimedAdventDays = uniqueValidDays(raw.claimedAdventDays);
  const earnedStamps = uniqueValidStrings(raw.earnedStamps, (id) => STAMP_BY_ID.has(id));
  const unlockedWeathers = uniqueValidStrings(raw.unlockedWeathers, (id) => WEATHER_BY_ID.has(id));
  if (!unlockedWeathers.includes('snow')) {
    unlockedWeathers.unshift('snow');
  }

  const weather =
    typeof raw.weather === 'string' && unlockedWeathers.includes(raw.weather)
      ? raw.weather
      : 'snow';

  const unlockedProps = uniqueValidStrings(raw.unlockedProps, (id) => PROP_BY_ID.has(id));
  const rawActiveProps = raw.activeProps && typeof raw.activeProps === 'object' ? raw.activeProps : {};
  const activeProps = {
    cocoaStand: unlockedProps.includes('cocoaStand') && Boolean(rawActiveProps.cocoaStand),
    iceRink: unlockedProps.includes('iceRink') && Boolean(rawActiveProps.iceRink),
    pixelTrain: unlockedProps.includes('pixelTrain') && Boolean(rawActiveProps.pixelTrain),
  };

  const unlockedExtraHats = new Set(getUnlockedHatsForDays(claimedAdventDays));
  const rawVillager =
    raw.customVillager && typeof raw.customVillager === 'object' ? raw.customVillager : {};
  const candidateHat = typeof rawVillager.hat === 'string' ? rawVillager.hat : 'santa';
  const hat =
    BASE_HATS.has(candidateHat) || unlockedExtraHats.has(candidateHat) ? candidateHat : 'santa';

  const celebratedZones = uniqueValidStrings(
    Array.isArray(raw.celebratedZones) ? raw.celebratedZones.map((z) => String(z)) : [],
    (key) => ZONE_BY_KEY.has(key)
  );

  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const snowballStreak = toNonNegInt(rawStats.snowballStreak);
  const bestSnowballStreak = Math.max(snowballStreak, toNonNegInt(rawStats.bestSnowballStreak));
  const rhythmCombo = toNonNegInt(rawStats.rhythmCombo);
  const bestRhythmCombo = Math.max(rhythmCombo, toNonNegInt(rawStats.bestRhythmCombo));

  return {
    stars: toNonNegInt(raw.stars, base.stars),
    weather,
    unlockedWeathers,
    unlockedProps,
    activeProps,
    customVillager: {
      enabled: Boolean(rawVillager.enabled),
      name: sanitizePlainText(rawVillager.name, MAX_VILLAGER_NAME, base.customVillager.name),
      greeting: sanitizePlainText(
        rawVillager.greeting,
        MAX_VILLAGER_GREETING,
        base.customVillager.greeting
      ),
      coat: sanitizeHexColor(rawVillager.coat, base.customVillager.coat),
      hat,
    },
    claimedAdventDays,
    earnedStamps,
    celebratedZones,
    stats: {
      fireworksLaunched: toNonNegInt(rawStats.fireworksLaunched),
      snowballStreak,
      bestSnowballStreak,
      rhythmCombo,
      bestRhythmCombo,
      santaGiftsCaught: toNonNegInt(rawStats.santaGiftsCaught),
      lanternsReleased: toNonNegInt(rawStats.lanternsReleased),
      lanternsRead: toNonNegInt(rawStats.lanternsRead),
    },
  };
}

function getDefaultStorage() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      return localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export class RetentionStore {
  constructor({ storageKey = STORAGE_KEY, storage = null } = {}) {
    this._storageKey = storageKey;
    this._storage = storage || getDefaultStorage();
    this._listeners = new Set();
    this._rhythmMissGrace = 0;
    this._state = this._load();
  }

  _load() {
    if (!this._storage) return createInitialState();
    try {
      const raw = this._storage.getItem(this._storageKey);
      if (!raw) return createInitialState();
      return normalizeState(JSON.parse(raw));
    } catch {
      return createInitialState();
    }
  }

  _save() {
    if (!this._storage) return;
    try {
      this._storage.setItem(this._storageKey, JSON.stringify(this._state));
    } catch {
      // Fall back to in-memory persistence if storage is blocked or full
    }
  }

  _emit() {
    const snapshot = this.getState();
    for (const listener of this._listeners) {
      try {
        listener(snapshot);
      } catch {
        // Keep other subscribers healthy if one throws
      }
    }
  }

  _commit() {
    this._save();
    this._emit();
  }

  getState() {
    return cloneState(this._state);
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this._listeners.add(fn);
    return () => {
      this._listeners.delete(fn);
    };
  }

  addStars(n) {
    const amount = toNonNegInt(n, 0);
    if (amount <= 0) return this._state.stars;
    this._state.stars += amount;
    this._commit();
    return this._state.stars;
  }

  spendStars(n) {
    const cost = toNonNegInt(n, 0);
    if (cost <= 0) return true;
    if (this._state.stars < cost) return false;
    this._state.stars -= cost;
    this._commit();
    return true;
  }

  getAdventOverview(nowMs = Date.now(), unlockAll = false) {
    const now = Number.isFinite(nowMs) ? nowMs : Date.now();
    const claimedSet = new Set(this._state.claimedAdventDays);
    let readyCount = 0;
    let claimedCount = 0;
    let nextUnlockMs = null;

    const days = ADVENT_DAYS.map((entry) => {
      const unlocked = Boolean(unlockAll) || now >= entry.unlockUtcMs;
      const claimed = claimedSet.has(entry.day);
      const ready = unlocked && !claimed;
      const msUntilUnlock = unlocked ? 0 : Math.max(0, entry.unlockUtcMs - now);

      if (claimed) claimedCount += 1;
      if (ready) readyCount += 1;
      if (!unlocked && (nextUnlockMs === null || entry.unlockUtcMs < nextUnlockMs)) {
        nextUnlockMs = entry.unlockUtcMs;
      }

      return {
        ...entry,
        unlocked,
        claimed,
        ready,
        msUntilUnlock,
      };
    });

    return {
      days,
      readyCount,
      claimedCount,
      total: ADVENT_DAYS.length,
      nextUnlockMs,
    };
  }

  claimAdventDay(day, nowMs = Date.now(), unlockAll = false) {
    const dayNum = Number(day);
    const entry = ADVENT_BY_DAY.get(dayNum);
    if (!entry) {
      return {
        ok: false,
        reason: 'invalid_day',
        alreadyClaimed: false,
        locked: false,
        entry: null,
        starsAwarded: 0,
        totalStars: this._state.stars,
      };
    }

    if (this._state.claimedAdventDays.includes(entry.day)) {
      return {
        ok: false,
        reason: 'already_claimed',
        alreadyClaimed: true,
        locked: false,
        entry: { ...entry },
        starsAwarded: 0,
        totalStars: this._state.stars,
      };
    }

    const now = Number.isFinite(nowMs) ? nowMs : Date.now();
    if (!unlockAll && now < entry.unlockUtcMs) {
      return {
        ok: false,
        reason: 'locked',
        alreadyClaimed: false,
        locked: true,
        entry: { ...entry },
        starsAwarded: 0,
        msUntilUnlock: Math.max(0, entry.unlockUtcMs - now),
        totalStars: this._state.stars,
      };
    }

    this._state.claimedAdventDays = [...this._state.claimedAdventDays, entry.day].sort(
      (a, b) => a - b
    );
    this._state.stars += entry.stars;
    this._commit();

    return {
      ok: true,
      reason: null,
      alreadyClaimed: false,
      locked: false,
      entry: { ...entry },
      starsAwarded: entry.stars,
      totalStars: this._state.stars,
    };
  }

  getUnlockedPatterns() {
    const claimedSet = new Set(this._state.claimedAdventDays);
    const patterns = [];
    for (const entry of ADVENT_DAYS) {
      if (claimedSet.has(entry.day) && entry.rewardType === 'pattern' && entry.rewardValue) {
        if (!patterns.includes(entry.rewardValue)) {
          patterns.push(entry.rewardValue);
        }
      }
    }
    return patterns;
  }

  getUnlockedHats() {
    return getUnlockedHatsForDays(this._state.claimedAdventDays);
  }

  hasSecretJokes() {
    return ADVENT_DAYS.some(
      (entry) =>
        entry.rewardType === 'jokes' &&
        entry.rewardValue === 'secret' &&
        this._state.claimedAdventDays.includes(entry.day)
    );
  }

  hasBonusTrack() {
    return ADVENT_DAYS.some(
      (entry) =>
        entry.rewardType === 'music' &&
        entry.rewardValue === 'six-seven-hyperdrive' &&
        this._state.claimedAdventDays.includes(entry.day)
    );
  }

  hasGoldenFinale() {
    return this._state.earnedStamps.length >= PASSPORT_STAMPS.length;
  }

  recordStamp(id) {
    const stamp = STAMP_BY_ID.get(String(id));
    if (!stamp) {
      return {
        newlyEarned: false,
        stamp: null,
        completedAll: this.hasGoldenFinale(),
        starsAwarded: 0,
      };
    }

    if (this._state.earnedStamps.includes(stamp.id)) {
      return {
        newlyEarned: false,
        stamp: { ...stamp },
        completedAll: this.hasGoldenFinale(),
        starsAwarded: 0,
      };
    }

    this._state.earnedStamps.push(stamp.id);
    this._state.stars += stamp.stars;
    const completedAll = this.hasGoldenFinale();
    this._commit();

    return {
      newlyEarned: true,
      stamp: { ...stamp },
      completedAll,
      starsAwarded: stamp.stars,
    };
  }

  recordSnowballHit() {
    const streak = this._state.stats.snowballStreak + 1;
    this._state.stats.snowballStreak = streak;
    if (streak > this._state.stats.bestSnowballStreak) {
      this._state.stats.bestSnowballStreak = streak;
    }

    let starsAwarded = 2;
    if (streak === 3) starsAwarded = 5;
    else if (streak === 5) starsAwarded = 10;
    else if (streak === 7) starsAwarded = 20;
    else if (streak >= 10 && streak % 5 === 0) starsAwarded = 25;

    this._state.stars += starsAwarded;
    this._commit();

    return {
      streak,
      bestStreak: this._state.stats.bestSnowballStreak,
      starsAwarded,
    };
  }

  resetSnowballStreak() {
    if (this._state.stats.snowballStreak === 0) return 0;
    this._state.stats.snowballStreak = 0;
    this._commit();
    return 0;
  }

  recordRhythmHit(onBeat) {
    if (onBeat) {
      this._rhythmMissGrace = 0;
      const combo = this._state.stats.rhythmCombo + 1;
      this._state.stats.rhythmCombo = combo;
      if (combo > this._state.stats.bestRhythmCombo) {
        this._state.stats.bestRhythmCombo = combo;
      }

      const milestone = Object.prototype.hasOwnProperty.call(RHYTHM_MILESTONES, combo)
        ? combo
        : null;
      const starsAwarded = milestone !== null ? RHYTHM_MILESTONES[milestone] : 0;
      if (starsAwarded > 0) {
        this._state.stars += starsAwarded;
      }
      this._commit();

      return {
        combo,
        bestCombo: this._state.stats.bestRhythmCombo,
        milestone,
        starsAwarded,
      };
    }

    // Allow 1 off-beat miss grace before resetting an active combo
    if (this._state.stats.rhythmCombo > 0) {
      if (this._rhythmMissGrace < 1) {
        this._rhythmMissGrace += 1;
        return {
          combo: this._state.stats.rhythmCombo,
          bestCombo: this._state.stats.bestRhythmCombo,
          milestone: null,
          starsAwarded: 0,
          graced: true,
        };
      }
      this._rhythmMissGrace = 0;
      this._state.stats.rhythmCombo = 0;
      this._commit();
    }

    return {
      combo: 0,
      bestCombo: this._state.stats.bestRhythmCombo,
      milestone: null,
      starsAwarded: 0,
      graced: false,
    };
  }

  recordSantaGiftCatch() {
    const starsAwarded = 15;
    this._state.stats.santaGiftsCaught += 1;
    this._state.stars += starsAwarded;
    this._commit();
    return {
      count: this._state.stats.santaGiftsCaught,
      starsAwarded,
      totalStars: this._state.stars,
    };
  }

  recordLanternRelease() {
    const starsAwarded = 10;
    this._state.stats.lanternsReleased += 1;
    this._state.stars += starsAwarded;
    this._commit();
    return {
      count: this._state.stats.lanternsReleased,
      starsAwarded,
      totalStars: this._state.stars,
    };
  }

  recordLanternRead() {
    const starsAwarded = 5;
    this._state.stats.lanternsRead += 1;
    this._state.stars += starsAwarded;
    this._commit();
    return {
      count: this._state.stats.lanternsRead,
      starsAwarded,
      totalStars: this._state.stars,
    };
  }

  recordFireworkLaunch() {
    this._state.stats.fireworksLaunched += 1;
    this._commit();
    return this._state.stats.fireworksLaunched;
  }

  unlockOrSelectWeather(id) {
    const weatherId = String(id);
    const entry = WEATHER_BY_ID.get(weatherId);
    if (!entry) {
      return {
        ok: false,
        reason: 'invalid_weather',
        weather: this._state.weather,
        unlocked: false,
        freeUnlock: false,
        starsSpent: 0,
      };
    }

    if (this._state.unlockedWeathers.includes(weatherId)) {
      if (this._state.weather !== weatherId) {
        this._state.weather = weatherId;
        this._commit();
      }
      return {
        ok: true,
        weather: weatherId,
        unlocked: false,
        freeUnlock: false,
        starsSpent: 0,
      };
    }

    const freeUnlock = weatherId === 'golden' && this.hasGoldenFinale();
    const cost = freeUnlock ? 0 : entry.cost;
    if (this._state.stars < cost) {
      return {
        ok: false,
        reason: 'insufficient_stars',
        weather: this._state.weather,
        cost,
        needed: cost - this._state.stars,
        unlocked: false,
        freeUnlock: false,
        starsSpent: 0,
      };
    }

    this._state.stars -= cost;
    this._state.unlockedWeathers.push(weatherId);
    this._state.weather = weatherId;
    this._commit();

    return {
      ok: true,
      weather: weatherId,
      unlocked: true,
      freeUnlock,
      starsSpent: cost,
    };
  }

  unlockOrToggleProp(id) {
    const propId = String(id);
    const entry = PROP_BY_ID.get(propId);
    if (!entry) {
      return {
        ok: false,
        reason: 'invalid_prop',
        id: propId,
        active: false,
        unlocked: false,
        starsSpent: 0,
      };
    }

    if (this._state.unlockedProps.includes(propId)) {
      const nextActive = !this._state.activeProps[propId];
      this._state.activeProps[propId] = nextActive;
      this._commit();
      return {
        ok: true,
        id: propId,
        active: nextActive,
        unlocked: false,
        starsSpent: 0,
      };
    }

    if (this._state.stars < entry.cost) {
      return {
        ok: false,
        reason: 'insufficient_stars',
        id: propId,
        cost: entry.cost,
        needed: entry.cost - this._state.stars,
        active: false,
        unlocked: false,
        starsSpent: 0,
      };
    }

    this._state.stars -= entry.cost;
    this._state.unlockedProps.push(propId);
    this._state.activeProps[propId] = true;
    this._commit();

    return {
      ok: true,
      id: propId,
      active: true,
      unlocked: true,
      starsSpent: entry.cost,
    };
  }

  updateCustomVillager(patch = {}) {
    if (!patch || typeof patch !== 'object') {
      return { ...this._state.customVillager };
    }

    const curr = this._state.customVillager;
    const unlockedHats = new Set(this.getUnlockedHats());
    const next = { ...curr };

    if ('enabled' in patch) {
      next.enabled = Boolean(patch.enabled);
    }
    if ('name' in patch) {
      next.name = sanitizePlainText(patch.name, MAX_VILLAGER_NAME, 'VIP');
    }
    if ('greeting' in patch) {
      next.greeting = sanitizePlainText(patch.greeting, MAX_VILLAGER_GREETING, 'HAPPY 2027!');
    }
    if ('coat' in patch) {
      next.coat = sanitizeHexColor(patch.coat, curr.coat);
    }
    if ('hat' in patch && typeof patch.hat === 'string') {
      const hatId = patch.hat;
      if (BASE_HATS.has(hatId) || unlockedHats.has(hatId)) {
        next.hat = hatId;
      }
    }

    this._state.customVillager = next;
    this._commit();
    return { ...next };
  }

  recordMidnightZone(tzKey) {
    const strKey = String(tzKey);
    let zone = ZONE_BY_KEY.get(strKey) || null;
    if (!zone) {
      const num = Number(tzKey);
      if (Number.isFinite(num)) {
        zone = HOPPER_ZONES.find((z) => z.offsetMinutes === num) || null;
      }
    }

    if (!zone) {
      return {
        newlyEarned: false,
        zone: null,
        totalCelebrated: this._state.celebratedZones.length,
        starsAwarded: 0,
      };
    }

    if (this._state.celebratedZones.includes(zone.key)) {
      return {
        newlyEarned: false,
        zone: { ...zone },
        totalCelebrated: this._state.celebratedZones.length,
        starsAwarded: 0,
      };
    }

    const starsAwarded = 25;
    this._state.celebratedZones.push(zone.key);
    this._state.stars += starsAwarded;
    this._commit();

    return {
      newlyEarned: true,
      zone: { ...zone },
      totalCelebrated: this._state.celebratedZones.length,
      starsAwarded,
    };
  }
}
