import { FireworksEngine } from './fireworks.js';
import { CountdownRenderer, CharacterStage } from './pixelart.js';
import { JokeController } from './jokes.js';
import { RetroAudio } from './audio.js';
import { ChiptunePlayer } from './music.js';
import { SkyCameraController } from './sky-sensor.js';
import { RetentionStore } from './retention-store.js';
import { GlobalSkyClient } from './global-sky.js';
import { RetentionHubController } from './retention-hub.js';

const SYNC_INTERVAL_MS = 30_000;
const FALLBACK_TARGET_UTC_MS = Date.UTC(2027, 0, 1, 0, 0, 0);
const TARGET_2028_UTC_MS = Date.UTC(2028, 0, 1, 0, 0, 0);
const MODE_2028_STORAGE_KEY = 'ny2027_countdown_2028_mode';
const TZ_STORAGE_KEY = 'ny2027_selected_tz';

const TZ_LABELS = {
  '0': 'UTC',
  '420': 'WIB',
  '-480': 'PST',
  '-300': 'EST',
  '540': 'JST',
};

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

// DOM Elements
const fireworksCanvas = document.getElementById('fireworks-canvas');
const countdownCanvas = document.getElementById('countdown-canvas');
const characterCanvas = document.getElementById('character-canvas');

const syncStatusEl = document.getElementById('sync-status');
const syncLabelEl = document.getElementById('sync-label');
const serverClockEl = document.getElementById('server-clock');
const clockTzTagEl = document.getElementById('clock-tz-tag');
const tzSelectEl = document.getElementById('tz-select');
const tzLocalOptionEl = document.getElementById('tz-local-option');

const btnMuteEl = document.getElementById('btn-mute');
const btnCrtEl = document.getElementById('btn-crt');
const btnCrtLabelEl = document.getElementById('btn-crt-label');
const btnSkyViewEl = document.getElementById('btn-sky-view');
const btnMenuEl = document.getElementById('btn-menu');
const hudMenuEl = document.getElementById('hud-menu');
const btnLiveReturnEl = document.getElementById('btn-live-return');
const btnTestModeEl = document.getElementById('btn-test-mode');
const btnTestLabelEl = document.getElementById('btn-test-label');

const musicHudEl = document.getElementById('music-hud');
const btnMusicPrevEl = document.getElementById('btn-music-prev');
const btnMusicToggleEl = document.getElementById('btn-music-toggle');
const musicToggleGlyphEl = document.getElementById('music-toggle-glyph');
const btnMusicNextEl = document.getElementById('btn-music-next');
const btnMusicListEl = document.getElementById('btn-music-list');
const musicEqEl = document.getElementById('music-eq');
const musicTrackIndexEl = document.getElementById('music-track-index');
const musicTrackTitleEl = document.getElementById('music-track-title');
const musicVolumeEl = document.getElementById('music-volume');
const musicPopoverEl = document.getElementById('music-popover');
const musicTrackListEl = document.getElementById('music-track-list');
const musicVolumePopEl = document.getElementById('music-volume-pop');
const musicVolPctPopEl = document.getElementById('music-vol-pct-pop');
const musicVolumeMenuEl = document.getElementById('music-volume-menu');
const musicVolPctMenuEl = document.getElementById('music-vol-pct-menu');
const audioEngineStatusEl = document.getElementById('audio-engine-status');

const skyCompassEl = document.getElementById('sky-compass');
const skyModeChipEl = document.getElementById('sky-mode-chip');
const skyHeadingEl = document.getElementById('sky-heading');
const santaRadarEl = document.getElementById('santa-radar');
const btnSkyRecenterEl = document.getElementById('btn-sky-recenter');
const skyHintToastEl = document.getElementById('sky-hint-toast');

const countdownMiniPillEl = document.getElementById('countdown-mini-pill');
const miniCountdownTextEl = document.getElementById('mini-countdown-text');
const btnMinimizeCountdownEl = document.getElementById('btn-minimize-countdown');

const countdownStageEl = document.getElementById('countdown-stage');
const celebrationStageEl = document.getElementById('celebration-stage');
const yearOldEl = document.getElementById('year-old');
const yearNewEl = document.getElementById('year-new');
const countdownCanvasEl = document.getElementById('countdown-canvas');
const countdownSrTextEl = document.getElementById('countdown-sr-text');
const targetSubtitleEl = document.getElementById('target-subtitle');
const btnCountdownTzEl = document.getElementById('btn-countdown-tz');
const countdownTzTextEl = document.getElementById('countdown-tz-text');
const btnBack2027JokesEl = document.getElementById('btn-back-2027-jokes');

const jokePanelEl = document.getElementById('joke-panel');
const jokeTagEl = document.getElementById('joke-tag');
const jokeCounterEl = document.getElementById('joke-counter');
const jokeSetupEl = document.getElementById('joke-setup');
const jokePunchlineEl = document.getElementById('joke-punchline');
const rpgCaretEl = document.getElementById('rpg-caret');

const btnPrevJokeEl = document.getElementById('btn-prev-joke');
const btnNextJokeEl = document.getElementById('btn-next-joke');
const btnReplayFlipEl = document.getElementById('btn-replay-flip');
const btnSalvoEl = document.getElementById('btn-salvo');
const btnAutoplayEl = document.getElementById('btn-autoplay');
const btnStart2028El = document.getElementById('btn-start-2028');
const srAnnouncerEl = document.getElementById('sr-announcer');

const chargeHudEl = document.getElementById('charge-hud');
const chargeTierEl = document.getElementById('charge-tier');
const chargeMultEl = document.getElementById('charge-mult');
const chargeSegEls = Array.from(chargeHudEl.querySelectorAll('.charge-seg'));

const CHARGE_SHOW_DELAY_MS = 120;
const PROP_HOLD_TO_CHARGE_MS = 260;
const CHARGE_TAP_MAX_MS = 130;
const CHARGE_FULL_DURATION_MS = 1480;
const PAN_THRESHOLD_PX = 10;
const TOUCH_PAN_THRESHOLD_PX = 8;
const TOUCH_PAN_CANCEL_CHARGE_MAX = 0.25;
const TOUCH_PAN_DIAG_RATIO = 0.75;
const MAX_CHARGE_PATTERNS = ['six', 'starburst', 'seven', 'heart'];
const PASSPORT_TOWN_TYPES = new Set([
  'tree',
  'bell',
  'banner',
  'snowman',
  'villager',
  'wheel',
  'bridge',
  'market',
  'pagoda',
  'lighthouse',
]);
const SNOWBALL_TOAST_MILESTONES = new Set([3, 5, 7]);

// Application State
const state = {
  serverOffsetMs: 0,
  targetUtcBaseMs: FALLBACK_TARGET_UTC_MS,
  hasSynced: false,
  syncFailed: false,

  tzKey: '0',
  tzOffsetMinutes: 0,

  previewMode: false,
  previewStartVirtualMs: 0,
  previewPerfStart: 0,

  isCelebrating: false,
  countdownTo2028: false,
  jokesStarted: false,
  jokeFallbackTimer: null,
  fireworksMode: 'ambient',

  countdownMinimized: false,
  countdownAutoMinimized: false,
  lastMiniSecond: null,
  menuOpen: false,
  musicPopoverOpen: false,

  lastFramePerfMs: 0,
  lastSkySensorMode: 'off',
  lastHeadingText: '',
  lastRadarText: '',
  lastRadarInView: false,
  skyToastTimer: null,

  lastWholeSecond: null,
  lastClockSecond: null,
  lastSrMinute: null,
  autoMusicAttempted: false,
  punchlineToggle: false,
  maxPatternIndex: 0,
  autoPlay: true,

  // Retention / Arcade state caches
  unlockAllAdvent: false,
  snowballResetTimer: null,
  bgCountdownTimerId: null,
  lastCountdownText: '',
  lastTrackCount: 7,
  lastSyncedWeather: null,
  lastSyncedPropsKey: '',
  lastSyncedHatsKey: '',
  lastSyncedVillagerKey: '',
  lastSyncedSecretJokes: null,
  lastSyncedBonusTrack: null,
};

const chargeState = {
  active: false,
  pointerId: null,
  pointerType: 'mouse',
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  clientX: 0,
  clientY: 0,
  downPerfMs: 0,
  charge: 0,
  previewShown: false,
  maxPlayed: false,
  isPanning: false,
  isFlatPanning: false,
  downOnTownProp: false,
};

const snowShovelState = {
  active: false,
  pointerId: null,
};

// Format local timezone offset label nicely
function getLocalOffsetMinutes() {
  return -new Date().getTimezoneOffset();
}

function formatUtcOffset(offsetMinutes) {
  if (offsetMinutes === 0) return 'UTC';
  const sign = offsetMinutes > 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  return mins === 0 ? `UTC${sign}${hrs}` : `UTC${sign}${hrs}:${String(mins).padStart(2, '0')}`;
}

const IANA_TZ_CODES = {
  'Asia/Jakarta': 'WIB',
  'Asia/Pontianak': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
  'Asia/Singapore': 'SGT',
  'Asia/Kuala_Lumpur': 'MYT',
  'Asia/Bangkok': 'ICT',
  'Asia/Manila': 'PHT',
  'Asia/Tokyo': 'JST',
  'Asia/Seoul': 'KST',
  'Asia/Shanghai': 'CST',
  'Asia/Hong_Kong': 'HKT',
  'Asia/Taipei': 'CST',
  'Asia/Kolkata': 'IST',
  'Asia/Dubai': 'GST',
};

function getLocalTzAbbrev(offsetMinutes) {
  try {
    const iana = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (iana && IANA_TZ_CODES[iana]) return IANA_TZ_CODES[iana];
    const parts = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(new Date());
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (tzPart && /^[A-Z]{2,5}$/.test(tzPart)) return tzPart;
  } catch {
    // Fallback cleanly to UTC offset below
  }
  return formatUtcOffset(offsetMinutes);
}

function getSelectedTzShortLabel() {
  if (state.tzKey === 'local') {
    return getLocalTzAbbrev(state.tzOffsetMinutes);
  }
  return TZ_LABELS[state.tzKey] || formatUtcOffset(state.tzOffsetMinutes);
}

function initLocalOptionLabel() {
  const localMins = getLocalOffsetMinutes();
  const code = getLocalTzAbbrev(localMins);
  const offset = formatUtcOffset(localMins);
  tzLocalOptionEl.textContent = code === offset ? `Local (${offset})` : `Local (${code} · ${offset})`;
}

// Authoritative Synced Time Helpers
function getRealServerNowMs() {
  return Date.now() + state.serverOffsetMs;
}

function get2027TargetMidnightMs() {
  return state.targetUtcBaseMs - state.tzOffsetMinutes * 60_000;
}

function getActiveTargetUtcBaseMs() {
  return state.countdownTo2028 ? TARGET_2028_UTC_MS : state.targetUtcBaseMs;
}

function getTargetMidnightMs() {
  return getActiveTargetUtcBaseMs() - state.tzOffsetMinutes * 60_000;
}

function hasReal2027Arrived() {
  return getRealServerNowMs() >= get2027TargetMidnightMs();
}

function readStored2028Mode() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MODE_2028_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStored2028Mode(enabled) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (enabled) {
      localStorage.setItem(MODE_2028_STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(MODE_2028_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}

function readStoredTimezone() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TZ_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

function writeStoredTimezone(tzKey) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (tzKey) {
      localStorage.setItem(TZ_STORAGE_KEY, String(tzKey));
    } else {
      localStorage.removeItem(TZ_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}

function getSyncedServerNowMs() {
  if (state.previewMode) {
    return state.previewStartVirtualMs + (performance.now() - state.previewPerfStart);
  }
  return getRealServerNowMs();
}

function formatClockHMS(ms, offsetMinutes) {
  const shifted = new Date(ms + offsetMinutes * 60_000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return { text: `${hh}:${mm}:${ss}`, iso: shifted.toISOString() };
}

function announce(message) {
  if (!srAnnouncerEl || !message) return;
  srAnnouncerEl.textContent = '';
  requestAnimationFrame(() => {
    srAnnouncerEl.textContent = message;
  });
}

// Sync Indicator & Target Subtitle UI
function updateSyncBadge() {
  syncStatusEl.classList.remove('is-syncing', 'is-preview', 'is-offline');

  if (state.previewMode) {
    syncStatusEl.classList.add('is-preview');
    syncLabelEl.textContent = state.isCelebrating ? 'PREVIEW 2027' : 'PREVIEW T-5s';
  } else if (state.hasSynced) {
    syncLabelEl.textContent = 'SERVER SYNC';
  } else if (state.syncFailed) {
    syncStatusEl.classList.add('is-offline');
    syncLabelEl.textContent = 'RETRYING';
  } else {
    syncStatusEl.classList.add('is-syncing');
    syncLabelEl.textContent = 'SYNCING';
  }
}

function updateTargetSubtitle() {
  const tzTag = getSelectedTzShortLabel();
  const offsetTag = formatUtcOffset(state.tzOffsetMinutes);
  const displayZone = tzTag === offsetTag ? tzTag : `${tzTag} (${offsetTag})`;
  const badgeText = tzTag === offsetTag ? tzTag : `${tzTag} · ${offsetTag}`;
  const targetYear = state.countdownTo2028 ? '2028' : '2027';
  targetSubtitleEl.textContent = `${targetYear} ${displayZone} · SWIPE CITIES · HOLD SKY FOR MEGA!`;
  clockTzTagEl.textContent = tzTag;
  if (countdownTzTextEl) {
    countdownTzTextEl.textContent = badgeText;
  }
  if (btnCountdownTzEl) {
    btnCountdownTzEl.setAttribute('aria-label', `Change timezone (currently ${displayZone})`);
  }
}

function updateCountdownYearUI() {
  const is2028 = state.countdownTo2028;
  if (yearOldEl) yearOldEl.textContent = is2028 ? '2027' : '2026';
  if (yearNewEl) yearNewEl.textContent = is2028 ? '2028' : '2027';
  if (countdownCanvasEl) {
    countdownCanvasEl.setAttribute(
      'aria-label',
      `8-bit pixel countdown timer to ${is2028 ? '2028' : '2027'}`
    );
  }
  if (btnBack2027JokesEl) {
    btnBack2027JokesEl.hidden = !is2028;
  }
  if (!state.isCelebrating) {
    document.title = is2028
      ? '2027 → 2028 | 8-Bit New Year Countdown'
      : '2026 → 2027 | 8-Bit New Year Countdown';
  }
  state.lastSrMinute = null;
  state.lastMiniSecond = null;
  updateTargetSubtitle();
}

function updateTestButtonUI() {
  if (state.previewMode) {
    btnTestModeEl.classList.add('is-live-return');
    btnTestModeEl.setAttribute('aria-pressed', 'true');
    btnTestLabelEl.textContent = '↺ LIVE SERVER TIME';
    btnLiveReturnEl.hidden = false;
  } else {
    btnTestModeEl.classList.remove('is-live-return');
    btnTestModeEl.setAttribute('aria-pressed', 'false');
    btnTestLabelEl.textContent = '⚡ TEST 2027 (T-5s)';
    btnLiveReturnEl.hidden = true;
  }
  updateSyncBadge();
}

function setMusicPopoverOpen(open, { restoreFocus = false } = {}) {
  state.musicPopoverOpen = Boolean(open);
  if (musicPopoverEl) {
    musicPopoverEl.hidden = !state.musicPopoverOpen;
  }
  if (btnMusicListEl) {
    btnMusicListEl.setAttribute('aria-expanded', String(state.musicPopoverOpen));
  }
  if (state.musicPopoverOpen && state.menuOpen) {
    setMenuOpen(false);
  }
  if (state.musicPopoverOpen && hub && hub.isOpen()) {
    hub.close({ restoreFocus: false });
  }
  if (!state.musicPopoverOpen && restoreFocus && btnMusicListEl) {
    btnMusicListEl.focus();
  }
}

function closeMusicPopover(opts = {}) {
  if (state.musicPopoverOpen) {
    setMusicPopoverOpen(false, opts);
  }
}

function toggleMusicPopover() {
  setMusicPopoverOpen(!state.musicPopoverOpen);
}

function setMenuOpen(open, { restoreFocus = false } = {}) {
  state.menuOpen = Boolean(open);
  hudMenuEl.hidden = !state.menuOpen;
  btnMenuEl.setAttribute('aria-expanded', String(state.menuOpen));
  btnMenuEl.classList.toggle('is-open', state.menuOpen);
  if (btnCountdownTzEl) {
    btnCountdownTzEl.setAttribute('aria-expanded', String(state.menuOpen));
  }
  if (state.menuOpen && state.musicPopoverOpen) {
    setMusicPopoverOpen(false);
  }
  if (state.menuOpen && hub && hub.isOpen()) {
    hub.close({ restoreFocus: false });
  }
  if (!state.menuOpen && restoreFocus) {
    btnMenuEl.focus();
  }
}

function closeMenu(opts = {}) {
  if (state.menuOpen) {
    setMenuOpen(false, opts);
  }
}

function toggleMenu() {
  setMenuOpen(!state.menuOpen);
}

// Fetch Authoritative Server Time with RTT Midpoint Compensation
async function syncServerTime() {
  try {
    const t0 = Date.now();
    const response = await fetch('/api/time', { cache: 'no-store' });
    const t1 = Date.now();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (typeof data.serverNowMs === 'number' && Number.isFinite(data.serverNowMs)) {
      const midpoint = (t0 + t1) / 2;
      state.serverOffsetMs = data.serverNowMs - midpoint;
      if (typeof data.targetUtcMs === 'number' && Number.isFinite(data.targetUtcMs)) {
        state.targetUtcBaseMs = data.targetUtcMs;
      }
      state.hasSynced = true;
      state.syncFailed = false;
      if (typeof fireworks !== 'undefined' && typeof fireworks.setServerNowMs === 'function') {
        fireworks.setServerNowMs(getSyncedServerNowMs());
      }
      updateSyncBadge();
    }
  } catch {
    if (!state.hasSynced) {
      state.syncFailed = true;
      updateSyncBadge();
    }
  }
}

// Instantiate Engines
const audio = new RetroAudio();
const store = new RetentionStore();
let globalSky = null;
let hub = null;

function recordPassportStamp(id) {
  const res = store.recordStamp(id);
  if (!res || !res.newlyEarned || !res.stamp) return res;

  audio.playAchievementChime();
  const count = store.getState().earnedStamps.length;
  if (hub) {
    hub.showToast({
      icon: res.stamp.icon || '🛂',
      title: `STAMP: ${res.stamp.title}`,
      sub: `+${res.starsAwarded}★ (${count}/12 Passport)`,
    });
  }
  announce(`Passport stamp earned: ${res.stamp.title}! Plus ${res.starsAwarded} stars.`);

  if (res.completedAll) {
    fireworks.launchSalvo(6);
    if (hub) {
      hub.showToast(
        {
          icon: '👑',
          title: '★ PASSPORT 12/12 COMPLETE! ★',
          sub: 'Golden Finale weather is now FREE in Town!',
        },
        4800
      );
    }
    announce('Explorer Passport complete! Golden Rainbow Finale weather is now free!');
  }
  return res;
}

function recordZoneCelebratedIfDue(tzKey) {
  const res = store.recordMidnightZone(tzKey);
  if (!res || !res.newlyEarned || !res.zone) return res;
  audio.playAchievementChime();
  if (hub) {
    hub.showToast({
      icon: '🌍',
      title: `${res.zone.city} 2027 BADGE!`,
      sub: `+${res.starsAwarded}★ (${res.totalCelebrated}/5 cities)`,
    });
  }
  announce(`Collected ${res.zone.city} 2027 Midnight Badge! Plus ${res.starsAwarded} stars.`);
  return res;
}

const fireworks = new FireworksEngine(fireworksCanvas, {
  onExplode: (scale) => {
    audio.playFireworkPop(scale);
  },
  onSantaBell: ({ source, proximity } = {}) => {
    audio.playSantaBell(source === 'click', proximity ?? 1);
  },
  onLaunch: ({ scale, duration } = {}) => {
    audio.playRocketLaunch(scale, duration);
  },
  onTownInteract: ({ type, landmark } = {}) => {
    if (type === 'world_landmark' && landmark) {
      if (landmark.sfx === 'cheer') {
        audio.playTownCheer();
      } else if (landmark.sfx === 'chime') {
        audio.playAchievementChime();
      } else {
        audio.playTownBell();
      }
      if (landmark.announceText) {
        announce(landmark.announceText);
      }
      return;
    }

    if (type === 'advent_gift') {
      if (hub) {
        hub.claimNextReadyAdvent();
      }
      return;
    }

    if (type === 'tree') {
      audio.playTownBell();
      announce('Giant Christmas tree lit up! Merry Christmas!');
    } else if (type === 'bell') {
      audio.playTownBell();
      announce('Town hall holiday bell rang! Ding dong!');
    } else if (type === 'snowman') {
      audio.playSnowballThrow();
      announce('Snowman threw a snowball!');
    } else if (type === 'snowball_splat') {
      audio.playSnowballSplat();
    } else if (type === 'villager') {
      audio.playTownCheer();
      announce('Town carolers and villagers cheered!');
    } else if (type === 'custom_villager') {
      audio.playTownCheer();
      announce('Your custom VIP villager cheered for 2027!');
    } else if (type === 'cocoa_stand') {
      audio.playTownCheer();
      announce('Hot cocoa stand serving warm mugs!');
    } else if (type === 'ice_rink') {
      audio.playTownCheer();
      announce('Skaters did a dizzy ice spin!');
    } else if (type === 'pixel_train') {
      audio.playTrainWhistle();
      announce('Holiday Express blew its whistle! Choo choo!');
    } else if (type === 'banner') {
      audio.playTownCheer();
      announce('Hello 2027 festive fireworks salvo!');
    } else if (type === 'wheel') {
      audio.playTownCheer();
      announce('Festive Ferris wheel boosted!');
    } else if (type === 'bridge') {
      audio.playTownCheer();
      announce('Holiday bay bridge party lit up!');
    } else if (type === 'market') {
      audio.playTownCheer();
      announce('Winter market cheers with warm cocoa!');
    } else if (type === 'pagoda') {
      audio.playTownBell();
      announce('Lantern pagoda chimed for lucky 2027!');
    } else if (type === 'lighthouse') {
      audio.playTownBell();
      announce('North Pole lighthouse beacon flashed!');
    }

    if (PASSPORT_TOWN_TYPES.has(type)) {
      recordPassportStamp(type);
    }
  },
  onGiftCatch: () => {
    const res = store.recordSantaGiftCatch();
    audio.playGiftCatch();
    if (hub) {
      hub.showToast({
        icon: '🎁',
        title: 'SANTA GIFT CAUGHT!',
        sub: `+${res.starsAwarded}★ (${res.count} caught)`,
      });
    }
    announce(`Caught Santa's parachute gift! Plus ${res.starsAwarded} stars.`);
  },
  onSnowballHit: ({ x, y } = {}) => {
    const res = store.recordSnowballHit();
    if (state.snowballResetTimer) {
      clearTimeout(state.snowballResetTimer);
    }
    state.snowballResetTimer = setTimeout(() => {
      state.snowballResetTimer = null;
      store.resetSnowballStreak();
    }, 6000);

    if (res.streak >= 2 && Number.isFinite(x) && Number.isFinite(y)) {
      fireworks.spawnTownFeedback(
        `SNOWBALL x${res.streak}!`,
        x,
        y - 24,
        res.streak >= 7 ? '#ffe600' : '#00f5ff'
      );
    }
    if (SNOWBALL_TOAST_MILESTONES.has(res.streak) || (res.streak >= 10 && res.streak % 5 === 0)) {
      audio.playAchievementChime();
      if (hub) {
        hub.showToast({
          icon: '⛄',
          title: `SNOWBALL STREAK x${res.streak}!`,
          sub: `+${res.starsAwarded}★ bonus earned!`,
        });
      }
      announce(`Snowball streak ${res.streak}! Plus ${res.starsAwarded} bonus stars.`);
    }
  },
  onLanternRead: (lantern) => {
    const res = store.recordLanternRead();
    audio.playTownBell();
    if (hub) {
      hub.showToast({
        icon: '🏮',
        title: `WISH READ +${res.starsAwarded}★`,
        sub: lantern && lantern.name ? `From ${lantern.name}` : '2027 Wish Lantern',
      });
    }
    if (lantern && lantern.wish) {
      announce(`Wish from ${lantern.name || 'Stargazer'}: ${lantern.wish}`);
    }
  },
  onSnowScoop: ({ amount = 1 } = {}) => {
    audio.playSnowScoop();
    store.recordSnowScoop({ amount, stars: 1 });
  },
  onSnowmanBuilt: ({ count } = {}) => {
    audio.playSnowmanBuilt();
    const res = store.recordSnowmanBuilt({ stars: 8 });
    const stampRes = recordPassportStamp('snowman');
    const totalBuilt = res?.snowmenBuilt || count || 1;
    if (hub && !(stampRes && stampRes.completedAll)) {
      const sub =
        stampRes && stampRes.newlyEarned
          ? `Passport stamped (+${stampRes.starsAwarded}★) · #${totalBuilt} built!`
          : `Built #${totalBuilt} on the plaza! Tap it for snowballs!`;
      hub.showToast({
        icon: '⛄',
        title: 'SNOWMAN BUILT! +8★',
        sub,
      });
    }
    announce(`Snowman built! Plus 8 stars. ${totalBuilt} total built.`);
  },
  onSnowTreasure: () => {
    audio.playSnowTreasure();
    store.recordSnowTreasure({ stars: 5 });
    if (hub) {
      hub.showToast({
        icon: '★',
        title: 'BURIED STAR FOUND! +5★',
        sub: 'Dug out of a deep snowdrift!',
      });
    }
    announce('Buried star found in a deep snowdrift! Plus 5 stars.');
  },
});

let music = null;
let musicTrackBtns = [];

function syncVolumeInputs(volume) {
  const pct = Math.round(Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.45)) * 100);
  if (musicVolumeEl && Number(musicVolumeEl.value) !== pct) musicVolumeEl.value = String(pct);
  if (musicVolumePopEl && Number(musicVolumePopEl.value) !== pct) musicVolumePopEl.value = String(pct);
  if (musicVolumeMenuEl && Number(musicVolumeMenuEl.value) !== pct) musicVolumeMenuEl.value = String(pct);
  if (musicVolPctPopEl) musicVolPctPopEl.textContent = `${pct}%`;
  if (musicVolPctMenuEl) musicVolPctMenuEl.textContent = `${pct}%`;
}

function updateAudioStatusUI() {
  if (!audioEngineStatusEl) return;
  audioEngineStatusEl.classList.remove('is-running', 'is-muted', 'is-interrupted', 'is-waiting');
  if (audio.isMuted()) {
    audioEngineStatusEl.textContent = 'MUTED';
    audioEngineStatusEl.classList.add('is-muted');
    return;
  }
  const ctxState = audio.getState();
  if (ctxState === 'running') {
    audioEngineStatusEl.textContent = 'RUNNING';
    audioEngineStatusEl.classList.add('is-running');
  } else if (ctxState === 'interrupted') {
    audioEngineStatusEl.textContent = 'INTERRUPTED — TAP';
    audioEngineStatusEl.classList.add('is-interrupted');
  } else {
    audioEngineStatusEl.textContent = 'TAP TO ENABLE';
    audioEngineStatusEl.classList.add('is-waiting');
  }
}

function updateMusicUI(musicState) {
  if (!musicState) return;
  const isPlaying = Boolean(musicState.playing);
  const audioRunning = Boolean(musicState.audioRunning);
  const isAudiblyPlaying = isPlaying && audioRunning && !audio.isMuted();
  const track = musicState.track || { title: 'We Wish You a Merry Christmas', shortTitle: 'WE WISH YOU...' };

  if (musicHudEl) {
    musicHudEl.classList.toggle('is-playing', isAudiblyPlaying);
  }
  if (musicEqEl) {
    musicEqEl.classList.toggle('is-playing', isAudiblyPlaying);
  }
  if (musicToggleGlyphEl) {
    musicToggleGlyphEl.textContent = isAudiblyPlaying ? '❚❚' : '▶';
  }
  if (btnMusicToggleEl) {
    btnMusicToggleEl.setAttribute(
      'aria-label',
      isAudiblyPlaying ? 'Pause background music' : 'Play background music'
    );
  }
  if (musicTrackIndexEl) {
    musicTrackIndexEl.textContent = `${musicState.trackIndex + 1}/${musicState.total}`;
  }
  if (musicTrackTitleEl) {
    musicTrackTitleEl.textContent = track.shortTitle || track.title;
    musicTrackTitleEl.setAttribute('title', track.title);
  }
  if (btnMusicListEl) {
    btnMusicListEl.setAttribute('title', `${track.title} — Click for playlist`);
  }

  for (let i = 0; i < musicTrackBtns.length; i++) {
    const btn = musicTrackBtns[i];
    const active = i === musicState.trackIndex;
    btn.classList.toggle('is-active', active);
    if (active) {
      btn.setAttribute('aria-current', 'true');
    } else {
      btn.removeAttribute('aria-current');
    }
    const numSpan = btn.querySelector('.music-item-num');
    if (numSpan) {
      numSpan.textContent = active && isAudiblyPlaying ? '▶' : `${i + 1}.`;
    }
  }

  syncVolumeInputs(musicState.volume);
  updateAudioStatusUI();
  fireworks.setMusicPlaying(isAudiblyPlaying);
}

function renderMusicTrackList() {
  if (!musicTrackListEl || !music) return;
  musicTrackListEl.textContent = '';
  musicTrackBtns = [];
  const tracks = music.getTracks();
  for (const t of tracks) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'music-track-item';

    const left = document.createElement('span');
    left.className = 'music-item-left';

    const num = document.createElement('span');
    num.className = 'music-item-num';
    num.textContent = `${t.index + 1}.`;

    const name = document.createElement('span');
    name.className = 'music-item-name';
    name.textContent = t.title;

    left.append(num, name);

    const badge = document.createElement('span');
    const themeKey = String(t.theme || 'XMAS').toLowerCase();
    badge.className = `music-theme-badge theme-${themeKey}`;
    badge.textContent = t.theme || 'XMAS';

    btn.append(left, badge);
    btn.addEventListener('click', () => {
      ensureAudioUnlocked({ skipAutoStart: true });
      ensureUnmutedForMusic();
      music.selectTrack(t.index, { autoPlay: true });
      announce(`Now playing: ${t.title}`);
      closeMusicPopover();
    });

    li.appendChild(btn);
    musicTrackListEl.appendChild(li);
    musicTrackBtns.push(btn);
  }
}

function ensureUnmutedForMusic() {
  if (audio.isMuted()) {
    audio.setMuted(false);
    updateMuteUI();
  }
}

music = new ChiptunePlayer(audio, {
  onStateChange: updateMusicUI,
});

audio.setOnStateChange((ctxState) => {
  if (ctxState === 'running' && music) {
    music.onAudioUnlocked();
  }
  updateAudioStatusUI();
  if (music) {
    updateMusicUI(music.getState());
  }
});

if (typeof audio.setMediaActionHandlers === 'function') {
  audio.setMediaActionHandlers({
    onPlay: () => {
      ensureUnmutedForMusic();
      music.play({ fromGesture: false });
      announce(`Playing ${music.getState().track.title}`);
    },
    onPause: () => {
      music.pause({ byUser: true });
      announce('Music paused');
    },
    onPreviousTrack: () => {
      ensureUnmutedForMusic();
      const st = music.prev();
      announce(`Previous song: ${st.track.title}`);
    },
    onNextTrack: () => {
      ensureUnmutedForMusic();
      const st = music.next();
      announce(`Next song: ${st.track.title}`);
    },
  });
}

const skyCamera = new SkyCameraController({
  onChange: () => {
    if (skyCamera.isActive()) {
      syncSkyViewToEngine();
    }
  },
  onStatusChange: (statusState) => {
    if (!statusState) return;
    if (statusState.active) {
      updateSkyCompassUI(statusState);
      if (statusState.sensorMode !== state.lastSkySensorMode) {
        state.lastSkySensorMode = statusState.sensorMode;
        if (statusState.sensorMode === 'gyro') {
          showSkyToast('POINT PHONE TO THE SKY & TURN 360° TO FIND SANTA!');
        } else if (statusState.sensorMode === 'drag') {
          showSkyToast('DRAG SKY TO LOOK 360° • TAP LANDMARKS • HOLD TO CHARGE');
        }
      }
    }
  },
});

const countdownRenderer = new CountdownRenderer(countdownCanvas);

const characterStage = new CharacterStage(characterCanvas, {
  onPhaseChange: (phase) => {
    if (!state.isCelebrating) return;

    if (phase === 'rising') {
      audio.playFaceRise();
    } else if (phase === 'six_seven_vibe') {
      revealAndStartJokes();
    }
  },
  onFlipSixToSeven: () => {
    if (!state.isCelebrating) return;
    audio.playFlipSixToSeven();
    fireworks.launchSalvo(6);

    const w = window.innerWidth;
    const h = window.innerHeight;
    fireworks.launchAt(w * 0.24, h * 0.24, 'six');
    setTimeout(() => {
      if (state.isCelebrating) {
        fireworks.launchAt(w * 0.76, h * 0.24, 'seven');
      }
    }, 180);
  },
});

function updateMuteUI() {
  const muted = audio.isMuted();
  btnMuteEl.setAttribute('aria-pressed', String(muted));
  btnMuteEl.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  btnMuteEl.setAttribute('title', muted ? 'Sound Off (M)' : 'Sound On (M)');
  updateAudioStatusUI();
  if (music) {
    const ms = music.getState();
    fireworks.setMusicPlaying(Boolean(ms.playing && ms.audioRunning && !muted));
  }
}

function updateAutoPlayUI(enabled) {
  state.autoPlay = Boolean(enabled);
  btnAutoplayEl.setAttribute('aria-pressed', String(state.autoPlay));
  btnAutoplayEl.textContent = state.autoPlay ? 'AUTO: ON' : 'AUTO: OFF';
}

function ensureAudioUnlocked({ skipAutoStart = false } = {}) {
  if (!audio.isRunning()) {
    audio.unlock({ fromGesture: true });
  }
  updateMuteUI();
  updateAudioStatusUI();
  if (music && !skipAutoStart && !state.autoMusicAttempted) {
    state.autoMusicAttempted = true;
    music.startFromGesture();
  }
}

// Firework Long-Press Charge Helpers
function getChargeTier(charge) {
  if (charge >= 0.94) {
    return { cls: 'tier-max', label: '★ MAX NOVA ★' };
  }
  if (charge >= 0.85) {
    return { cls: 'tier-pink', label: 'MEGA!!' };
  }
  if (charge >= 0.65) {
    return { cls: 'tier-orange', label: 'SUPER!' };
  }
  if (charge >= 0.32) {
    return { cls: 'tier-gold', label: 'BIG!' };
  }
  return { cls: 'tier-cyan', label: 'CHARGE' };
}

function renderChargeHud(clientX, clientY, charge, pointerType) {
  const tier = getChargeTier(charge);
  const scale = 1.0 + charge * 1.8;
  const filledCount = charge >= 0.98 ? 10 : Math.max(1, Math.min(10, Math.floor(charge * 10) + 1));

  if (chargeHudEl.hidden) {
    chargeHudEl.hidden = false;
  }

  chargeHudEl.classList.remove('tier-cyan', 'tier-gold', 'tier-orange', 'tier-pink', 'tier-max');
  chargeHudEl.classList.add('is-active', tier.cls);

  chargeTierEl.textContent = tier.label;
  chargeMultEl.textContent = charge >= 0.995 ? '2.8x MAX' : `${scale.toFixed(1)}x`;

  for (let i = 0; i < chargeSegEls.length; i++) {
    chargeSegEls[i].classList.toggle('is-filled', i < filledCount);
  }

  const burstRadius =
    typeof fireworks.getChargeBurstRadius === 'function'
      ? Math.round(fireworks.getChargeBurstRadius(charge))
      : Math.round(38 + charge * 182);
  chargeHudEl.dataset.radius = String(burstRadius);

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 12;
  const hudRect = chargeHudEl.getBoundingClientRect();
  const hudW = Math.ceil(hudRect.width) || chargeHudEl.offsetWidth || 184;
  const hudH = Math.ceil(hudRect.height) || chargeHudEl.offsetHeight || 58;
  const ringLift = Math.min(16, Math.round(burstRadius * 0.06));

  let rawX;
  let rawY;

  if (pointerType === 'touch') {
    rawX = clientX - hudW / 2;
    rawY = clientY - hudH - 76 - ringLift;
    if (rawY < pad) {
      rawY = clientY + 46;
    }
  } else {
    rawX = clientX + 22;
    rawY = clientY - hudH - 22 - ringLift;
    if (rawX + hudW > vw - pad) {
      rawX = clientX - hudW - 22;
    }
    if (rawY < pad) {
      rawY = clientY + 26;
    }
  }

  const maxX = Math.max(pad, vw - hudW - pad);
  const maxY = Math.max(pad, vh - hudH - pad);
  const x = Math.max(pad, Math.min(maxX, rawX));
  const y = Math.max(pad, Math.min(maxY, rawY));
  chargeHudEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
}

function hideChargeHud() {
  chargeHudEl.classList.remove(
    'is-active',
    'tier-cyan',
    'tier-gold',
    'tier-orange',
    'tier-pink',
    'tier-max'
  );
  chargeHudEl.hidden = true;
}

function cancelChargeState() {
  chargeState.active = false;
  chargeState.pointerId = null;
  chargeState.charge = 0;
  chargeState.previewShown = false;
  chargeState.maxPlayed = false;
  chargeState.isPanning = false;
  chargeState.isFlatPanning = false;
  chargeState.downOnTownProp = false;

  fireworks.setChargePreview({ active: false });
  hideChargeHud();
}

function updateChargeHold() {
  if (!chargeState.active || chargeState.isPanning || chargeState.isFlatPanning) return;

  const showDelayMs = chargeState.downOnTownProp ? PROP_HOLD_TO_CHARGE_MS : CHARGE_SHOW_DELAY_MS;
  const elapsed = performance.now() - chargeState.downPerfMs;
  if (elapsed < showDelayMs) return;

  const charge = Math.max(0, Math.min(1, (elapsed - showDelayMs) / CHARGE_FULL_DURATION_MS));
  chargeState.charge = charge;
  chargeState.previewShown = true;

  fireworks.setChargePreview({
    active: true,
    clientX: chargeState.clientX,
    clientY: chargeState.clientY,
    charge,
  });
  renderChargeHud(chargeState.clientX, chargeState.clientY, charge, chargeState.pointerType);

  if (charge < 1) {
    audio.playChargeStep(charge);
  } else if (!chargeState.maxPlayed) {
    chargeState.maxPlayed = true;
    audio.playChargeMax();
  }
}

// Minimizable Countdown Pill & 360° Sky Camera UI Helpers
function hideSkyToast() {
  if (state.skyToastTimer) {
    clearTimeout(state.skyToastTimer);
    state.skyToastTimer = null;
  }
  skyHintToastEl.hidden = true;
}

function showSkyToast(message, durationMs = 3500) {
  if (state.skyToastTimer) {
    clearTimeout(state.skyToastTimer);
  }
  skyHintToastEl.textContent = message;
  skyHintToastEl.hidden = false;
  state.skyToastTimer = setTimeout(() => {
    skyHintToastEl.hidden = true;
    state.skyToastTimer = null;
  }, durationMs);
}

function setCountdownMinimized(minimized, { isAuto = false } = {}) {
  if (state.isCelebrating) {
    state.countdownMinimized = false;
    state.countdownAutoMinimized = false;
    countdownMiniPillEl.hidden = true;
    document.body.classList.remove('is-countdown-minimized');
    return;
  }

  state.countdownMinimized = Boolean(minimized);
  state.countdownAutoMinimized = state.countdownMinimized ? Boolean(isAuto) : false;

  countdownStageEl.hidden = state.countdownMinimized;
  countdownMiniPillEl.hidden = !state.countdownMinimized;
  document.body.classList.toggle('is-countdown-minimized', state.countdownMinimized);

  if (!state.countdownMinimized) {
    countdownRenderer.resize();
    requestAnimationFrame(() => {
      countdownRenderer.resize();
    });
  }
}

function syncSkyViewToEngine() {
  const sky = skyCamera.getState();
  if (!sky.active) {
    fireworks.setSkyView({ enabled: false });
    return;
  }
  fireworks.setSkyView({
    enabled: true,
    yawDeg: sky.yawDeg,
    pitchDeg: sky.pitchDeg,
    fovXDeg: sky.fovXDeg,
    fovYDeg: sky.fovYDeg,
  });
}

function updateSkyCompassUI(skyStateOverride = null) {
  const sky = skyStateOverride || skyCamera.getState();
  if (!sky.active) return;

  const isGyro = sky.sensorMode === 'gyro';
  skyModeChipEl.textContent = isGyro ? 'GYRO 360°' : 'DRAG 360°';
  skyModeChipEl.classList.toggle('is-gyro', isGyro);
  skyModeChipEl.classList.toggle('is-drag', !isGyro);

  const normYaw = ((Math.round(sky.yawDeg) % 360) + 360) % 360;
  const cardinal = CARDINALS[Math.round(normYaw / 45) % 8];
  const yawStr = String(normYaw).padStart(3, '0');
  const pitchRounded = Math.round(sky.pitchDeg);
  const pitchArrow = pitchRounded > 2 ? '↑' : pitchRounded < -2 ? '↓' : '→';
  const headingText = `${cardinal} ${yawStr}° · ${pitchArrow}${Math.abs(pitchRounded)}°`;

  if (headingText !== state.lastHeadingText) {
    state.lastHeadingText = headingText;
    skyHeadingEl.textContent = headingText;
  }

  const radar = typeof fireworks.getSkyRadarState === 'function' ? fireworks.getSkyRadarState() : null;
  const santa = radar && radar.santa ? radar.santa : null;

  let radarText = 'SANTA ORBITING…';
  let inView = false;
  if (santa && santa.active) {
    if (santa.inView) {
      radarText = '★ SANTA! TAP! ★';
      inView = true;
    } else {
      const deg = Math.max(1, Math.round(Math.abs(santa.relAzDeg)));
      const elHint = santa.relElDeg > 16 ? ' ▲' : santa.relElDeg < -16 ? ' ▼' : '';
      radarText = santa.relAzDeg >= 0 ? `SANTA ▶ ${deg}°${elHint}` : `◀ ${deg}° SANTA${elHint}`;
    }
  }

  if (radarText !== state.lastRadarText) {
    state.lastRadarText = radarText;
    santaRadarEl.textContent = radarText;
  }
  if (inView !== state.lastRadarInView) {
    state.lastRadarInView = inView;
    santaRadarEl.classList.toggle('is-in-view', inView);
  }
}

function enterSkyViewUI(sensorMode) {
  btnSkyViewEl.setAttribute('aria-pressed', 'true');
  btnSkyViewEl.classList.add('is-active');
  document.body.classList.add('is-sky-view');
  skyCompassEl.hidden = false;

  if (typeof skyCamera.setViewport === 'function') {
    skyCamera.setViewport(window.innerWidth, window.innerHeight);
  }

  state.lastHeadingText = '';
  state.lastRadarText = '';
  state.lastRadarInView = false;
  state.lastSkySensorMode = sensorMode || skyCamera.getSensorMode();

  if (state.lastSkySensorMode === 'drag' && typeof fireworks.getFlatYawDeg === 'function') {
    const curSky = skyCamera.getState();
    skyCamera.setAngles(fireworks.getFlatYawDeg(), curSky.pitchDeg, true);
  }

  syncSkyViewToEngine();
  updateSkyCompassUI();

  if (
    !state.isCelebrating &&
    !document.body.classList.contains('is-final-ten') &&
    !state.countdownMinimized
  ) {
    setCountdownMinimized(true, { isAuto: true });
  }

  if (state.lastSkySensorMode === 'gyro') {
    showSkyToast('POINT PHONE TO THE SKY & TURN 360° TO FIND SANTA!');
  } else {
    showSkyToast('DRAG SKY TO LOOK 360° • HOLD STILL TO CHARGE');
  }
}

function exitSkyViewUI() {
  const prevSkyYaw = skyCamera.getState().yawDeg;
  skyCamera.disable();
  fireworks.setSkyView({ enabled: false });
  if (typeof fireworks.setFlatYawDeg === 'function' && Number.isFinite(prevSkyYaw)) {
    fireworks.setFlatYawDeg(prevSkyYaw);
  }
  btnSkyViewEl.setAttribute('aria-pressed', 'false');
  btnSkyViewEl.classList.remove('is-active');
  document.body.classList.remove('is-sky-view');
  skyCompassEl.hidden = true;
  state.lastSkySensorMode = 'off';
  hideSkyToast();

  if (state.countdownAutoMinimized && !state.isCelebrating) {
    setCountdownMinimized(false);
  }
}

function pickLaunchPattern(scale) {
  const unlocked = store.getUnlockedPatterns();
  if (scale >= 2.6) {
    const pool = unlocked.length > 0 ? [...MAX_CHARGE_PATTERNS, ...unlocked] : MAX_CHARGE_PATTERNS;
    const pattern = pool[state.maxPatternIndex % pool.length];
    state.maxPatternIndex += 1;
    return pattern;
  }
  if (unlocked.length > 0 && Math.random() < 0.36) {
    return unlocked[Math.floor(Math.random() * unlocked.length)];
  }
  if (state.isCelebrating && Math.random() < 0.35) {
    return Math.random() < 0.5 ? 'six' : 'seven';
  }
  return 'random';
}

function extractJokePayload(payload = {}) {
  const joke = payload.joke || {};
  const index = typeof payload.index === 'number' ? payload.index : 0;
  const total = typeof payload.total === 'number' ? payload.total : 22;
  const phase = payload.phase || 'setup';

  const setupText =
    payload.setupText ??
    payload.displayedSetup ??
    payload.visibleSetup ??
    payload.typedSetup ??
    payload.setup ??
    joke.setup ??
    '';

  const punchlineText =
    payload.punchlineText ??
    payload.displayedPunchline ??
    payload.visiblePunchline ??
    payload.typedPunchline ??
    payload.punchline ??
    (phase === 'punchline' || phase === 'done' || phase === 'complete' ? joke.punchline || '' : '');

  return {
    joke,
    index,
    total,
    phase,
    autoPlay: typeof payload.autoPlay === 'boolean' ? payload.autoPlay : state.autoPlay,
    setupText,
    punchlineText,
  };
}

const jokes = new JokeController({
  onUpdate: (payload) => {
    const info = extractJokePayload(payload);
    jokeTagEl.textContent = info.joke.tag || 'SIX-SEVEN';
    jokeCounterEl.textContent = `${info.index + 1} / ${info.total}`;
    jokeSetupEl.textContent = info.setupText;
    jokePunchlineEl.textContent = info.punchlineText;

    const showCaret = info.phase === 'punchline' && !payload.isTyping && Boolean(info.punchlineText);
    rpgCaretEl.classList.toggle('is-hidden', !showCaret);
    updateAutoPlayUI(info.autoPlay);
  },
  onTypeTick: () => {
    audio.playTypeBlip();
  },
  onPunchline: (joke) => {
    audio.playPunchline();
    characterStage.triggerSixSevenBounce();

    jokePunchlineEl.classList.remove('is-landed');
    void jokePunchlineEl.offsetWidth;
    jokePunchlineEl.classList.add('is-landed');

    state.punchlineToggle = !state.punchlineToggle;
    const pattern = state.punchlineToggle ? 'six' : 'seven';
    const x = window.innerWidth * (0.2 + Math.random() * 0.6);
    const y = window.innerHeight * (0.14 + Math.random() * 0.22);
    fireworks.launchAt(x, y, pattern);

    if (joke && joke.setup && joke.punchline) {
      announce(`${joke.setup} ${joke.punchline}`);
    }
  },
  onMoodChange: (mood) => {
    if (mood) {
      characterStage.setReaction(mood);
    }
  },
});

function revealAndStartJokes() {
  if (!state.isCelebrating || state.jokesStarted) return;
  state.jokesStarted = true;
  if (state.jokeFallbackTimer) {
    clearTimeout(state.jokeFallbackTimer);
    state.jokeFallbackTimer = null;
  }

  jokePanelEl.classList.remove('is-pre-vibe');
  jokePanelEl.classList.add('is-pop-in');
  jokes.start();
}

function setFireworksMode(mode) {
  if (state.fireworksMode !== mode) {
    state.fireworksMode = mode;
    fireworks.setMode(mode);
  }
}

function enterCelebration({ skipIntro = false } = {}) {
  if (state.isCelebrating) return;
  state.isCelebrating = true;
  state.jokesStarted = false;
  state.lastWholeSecond = null;

  state.countdownMinimized = false;
  state.countdownAutoMinimized = false;
  countdownMiniPillEl.hidden = true;
  document.body.classList.remove('is-final-ten', 'is-countdown-minimized');
  document.body.classList.add('is-celebrating');
  document.title = 'HAPPY NEW YEAR 2027! | 8-Bit Six-Seven Celebration';

  countdownStageEl.hidden = true;
  celebrationStageEl.hidden = false;

  updateSyncBadge();
  setFireworksMode('celebration');
  fireworks.setCountdownInfo({ remainingMs: 0, isCelebration: true });

  characterStage.resize();
  if (skipIntro) {
    // Jump directly back into the flipped 2027 celebration & jokes screen
    if (typeof characterStage.skipToVibe === 'function') {
      characterStage.skipToVibe();
    } else {
      characterStage.start();
      characterStage.startSequence();
    }
    audio.playTownCheer();
    revealAndStartJokes();
    requestAnimationFrame(() => {
      characterStage.resize();
    });
    announce('Back to the 2027 New Year jokes and celebration!');
    return;
  }

  jokePanelEl.classList.remove('is-pop-in');
  jokePanelEl.classList.add('is-pre-vibe');

  fireworks.launchSalvo(8);
  audio.playMidnightFanfare();

  characterStage.start();
  characterStage.startSequence();

  // Ensure layout dimensions have settled after un-hiding
  requestAnimationFrame(() => {
    characterStage.resize();
  });

  // Safety fallback in case phase timing ever finishes late
  state.jokeFallbackTimer = setTimeout(() => {
    revealAndStartJokes();
  }, 4300);

  recordZoneCelebratedIfDue(state.tzKey);
  announce('Happy New Year 2027! The 8-bit six-seven celebration has begun!');
}

function exitCelebration() {
  if (!state.isCelebrating) return;
  state.isCelebrating = false;
  state.jokesStarted = false;

  if (state.jokeFallbackTimer) {
    clearTimeout(state.jokeFallbackTimer);
    state.jokeFallbackTimer = null;
  }

  jokes.stop();
  characterStage.stop();
  characterStage.reset();

  state.countdownMinimized = false;
  state.countdownAutoMinimized = false;
  countdownMiniPillEl.hidden = true;
  document.body.classList.remove('is-celebrating', 'is-countdown-minimized');

  celebrationStageEl.hidden = true;
  countdownStageEl.hidden = false;

  jokePanelEl.classList.remove('is-pop-in');
  jokePanelEl.classList.add('is-pre-vibe');

  updateCountdownYearUI();
  updateSyncBadge();
  setFireworksMode('ambient');
  fireworks.setCountdownInfo({
    remainingMs: Math.max(0, getTargetMidnightMs() - getSyncedServerNowMs()),
    isCelebration: false,
  });

  countdownRenderer.resize();
  requestAnimationFrame(() => {
    countdownRenderer.resize();
  });
}

function startCountdownTo2028() {
  state.countdownTo2028 = true;
  // Switch to real live time so the 2028 countdown ticks accurately toward Jan 1, 2028
  state.previewMode = false;
  state.lastWholeSecond = null;
  if (hasReal2027Arrived()) {
    writeStored2028Mode(true);
  }
  updateTestButtonUI();

  if (state.isCelebrating) {
    exitCelebration();
  } else {
    updateCountdownYearUI();
    setFireworksMode('ambient');
    fireworks.setCountdownInfo({
      remainingMs: Math.max(0, getTargetMidnightMs() - getSyncedServerNowMs()),
      isCelebration: false,
    });
    countdownRenderer.resize();
  }

  audio.playTownBell();
  announce('Countdown to 2028 started! Use Back to 2027 Jokes anytime to return.');
}

function returnTo2027Jokes() {
  state.countdownTo2028 = false;
  writeStored2028Mode(false);
  // If real 2027 hasn't hit yet (e.g., opened via ?celebrate=1 or preview), keep virtual clock at 2027 midnight
  if (!hasReal2027Arrived()) {
    state.previewMode = true;
    state.previewStartVirtualMs = get2027TargetMidnightMs();
    state.previewPerfStart = performance.now();
  }
  updateTestButtonUI();
  updateCountdownYearUI();
  enterCelebration({ skipIntro: true });
}

// Preview / Demo Mode Controls
function startPreviewCountdown(secondsRemaining = 5) {
  state.countdownTo2028 = false;
  writeStored2028Mode(false);
  updateCountdownYearUI();

  const targetMs = getTargetMidnightMs();
  const clamped = Math.max(0, Number(secondsRemaining) || 0);

  state.previewMode = true;
  state.previewStartVirtualMs = targetMs - clamped * 1000;
  state.previewPerfStart = performance.now();
  state.lastWholeSecond = null;

  if (clamped > 0 && state.isCelebrating) {
    exitCelebration();
  }
  updateTestButtonUI();

  if (clamped <= 0) {
    enterCelebration();
  } else {
    announce(`Preview started at T minus ${Math.ceil(clamped)} seconds to 2027.`);
  }
}

function stopPreviewMode() {
  state.previewMode = false;
  state.countdownTo2028 = false;
  writeStored2028Mode(false);
  state.lastWholeSecond = null;
  updateCountdownYearUI();
  updateTestButtonUI();

  const remainingMs = getTargetMidnightMs() - getSyncedServerNowMs();
  if (remainingMs > 0 && state.isCelebrating) {
    exitCelebration();
    announce('Returned to live server countdown.');
  } else if (remainingMs <= 0 && !state.isCelebrating) {
    enterCelebration();
  }
}

function syncRetentionState(snapshot = store.getState(), { force = false } = {}) {
  if (force || state.lastSyncedWeather !== snapshot.weather) {
    state.lastSyncedWeather = snapshot.weather;
    fireworks.setWeather(snapshot.weather);
  }

  const propsKey = JSON.stringify(snapshot.activeProps);
  if (force || state.lastSyncedPropsKey !== propsKey) {
    state.lastSyncedPropsKey = propsKey;
    fireworks.setTownUpgrades(snapshot.activeProps);
  }

  const hats = store.getUnlockedHats();
  const hatsKey = hats.join(',');
  if (force || state.lastSyncedHatsKey !== hatsKey) {
    state.lastSyncedHatsKey = hatsKey;
    fireworks.setUnlockedHats(hats);
  }

  const villagerKey = JSON.stringify(snapshot.customVillager);
  if (force || state.lastSyncedVillagerKey !== villagerKey) {
    state.lastSyncedVillagerKey = villagerKey;
    fireworks.setCustomVillager(snapshot.customVillager);
  }

  const adventOverview = store.getAdventOverview(getRealServerNowMs(), state.unlockAllAdvent);
  fireworks.setHasUnclaimedAdvent(adventOverview.readyCount > 0);

  const secretJokesUnlocked = store.hasSecretJokes();
  if (force || state.lastSyncedSecretJokes !== secretJokesUnlocked) {
    state.lastSyncedSecretJokes = secretJokesUnlocked;
    jokes.setSecretJokesUnlocked(secretJokesUnlocked);
  }

  const bonusTrackUnlocked = store.hasBonusTrack();
  if (music && (force || state.lastSyncedBonusTrack !== bonusTrackUnlocked)) {
    state.lastSyncedBonusTrack = bonusTrackUnlocked;
    music.setBonusTrackUnlocked(bonusTrackUnlocked);
    const totalTracks = music.getTracks().length;
    if (totalTracks !== state.lastTrackCount || force) {
      state.lastTrackCount = totalTracks;
      renderMusicTrackList();
      updateMusicUI(music.getState());
    }
  }
}

function applyTimezone(tzKey, { persist = true } = {}) {
  const key = String(tzKey);
  const previousRemaining = getTargetMidnightMs() - getSyncedServerNowMs();
  const hasOption =
    !tzSelectEl || Array.from(tzSelectEl.options).some((opt) => opt.value === key);
  if (!hasOption) return;

  state.tzKey = key;
  state.tzOffsetMinutes =
    key === 'local' ? getLocalOffsetMinutes() : Number(key) || 0;

  if (tzSelectEl && tzSelectEl.value !== key) {
    tzSelectEl.value = key;
  }

  if (persist) {
    writeStoredTimezone(key);
  }

  if (state.previewMode) {
    state.previewStartVirtualMs = getTargetMidnightMs() - previousRemaining;
    state.previewPerfStart = performance.now();
  }

  state.lastClockSecond = null;
  updateTargetSubtitle();

  if (!state.previewMode && getTargetMidnightMs() - getSyncedServerNowMs() <= 0) {
    recordZoneCelebratedIfDue(state.tzKey);
  }
}

function handleSkyFireworkLaunched(x, y, pattern, scale = 1) {
  store.recordFireworkLaunch();

  if (scale >= 2.6) {
    recordPassportStamp('max_nova');
  }

  if (globalSky) {
    const vw = Math.max(1, window.innerWidth || 1);
    const vh = Math.max(1, window.innerHeight || 1);
    globalSky.sendFirework({
      xNorm: x / vw,
      yNorm: y / vh,
      pattern: pattern || 'random',
      scale: Number.isFinite(scale) ? scale : 1,
    });
  }
}

globalSky = new GlobalSkyClient({
  onPresence: () => {
    if (hub) {
      hub.updateTopHud();
      hub.refreshLanterns();
    }
  },
  onStatusChange: () => {
    if (hub) {
      hub.updateTopHud();
      hub.refreshLanterns();
    }
  },
  onLanternsInit: (lanterns) => {
    fireworks.setWishLanterns(lanterns);
    if (hub) {
      hub.refreshLanterns();
    }
  },
  onLanternAdded: (lantern) => {
    fireworks.addWishLantern(lantern);
    if (hub) {
      hub.refreshLanterns();
    }
  },
  onRemoteFirework: (fw) => {
    fireworks.launchRemoteFirework(fw);
  },
});

const initialParams = new URLSearchParams(window.location.search);
state.unlockAllAdvent = (initialParams.get('advent') || '').toLowerCase() === 'all';

hub = new RetentionHubController({
  store,
  globalSky,
  fireworks,
  music,
  jokes,
  audio,
  getNowMs: getSyncedServerNowMs,
  getRealNowMs: getRealServerNowMs,
  getTargetMidnightMs,
  getTargetUtcBaseMs: () => state.targetUtcBaseMs,
  getSelectedTzKey: () => state.tzKey,
  getSelectedTzLabel: getSelectedTzShortLabel,
  getIsCelebrating: () => state.isCelebrating,
  getCountdownText: () => state.lastCountdownText,
  selectTimezone: (tzKey) => {
    applyTimezone(tzKey);
  },
  triggerPreviewMidnight: (tzKey) => {
    applyTimezone(tzKey);
    startPreviewCountdown(5);
  },
  getCanvases: () => ({
    fireworksCanvas,
    countdownCanvas,
    characterCanvas,
  }),
  announce,
  unlockAllAdvent: state.unlockAllAdvent,
  onBeforeOpen: () => {
    closeMenu();
    closeMusicPopover();
    if (chargeState.active) {
      cancelChargeState();
    }
    if (snowShovelState.active) {
      cancelSnowShovelState();
    }
    setSantaHover(false);
    setTownHover(false);
  },
});

store.subscribe((snapshot) => {
  syncRetentionState(snapshot);
});

function checkCountdownAudioAndCelebration(nowMs, remainingMs) {
  if (remainingMs <= 0) {
    if (!state.isCelebrating) {
      enterCelebration();
    }
    return true;
  }
  if (state.isCelebrating) {
    return false;
  }
  const isFinalTen = remainingMs <= 10_000;
  const wholeSecCeil = Math.ceil(remainingMs / 1000);
  if (wholeSecCeil !== state.lastWholeSecond) {
    state.lastWholeSecond = wholeSecCeil;
    if (isFinalTen) {
      audio.playTick(true);
    } else if (wholeSecCeil <= 60) {
      audio.playTick(false);
    }
  }
  return false;
}

function backgroundCountdownTick() {
  if (typeof document === 'undefined' || !document.hidden) return;
  const nowMs = getSyncedServerNowMs();
  const remainingMs = getTargetMidnightMs() - nowMs;
  checkCountdownAudioAndCelebration(nowMs, remainingMs);
}

function stopBackgroundCountdownTimer() {
  if (state.bgCountdownTimerId === null) return;
  if (typeof audio.clearBackgroundInterval === 'function') {
    audio.clearBackgroundInterval(state.bgCountdownTimerId);
  } else {
    clearInterval(state.bgCountdownTimerId);
  }
  state.bgCountdownTimerId = null;
}

function startBackgroundCountdownTimer() {
  if (state.bgCountdownTimerId !== null) return;
  if (typeof audio.createBackgroundInterval === 'function') {
    state.bgCountdownTimerId = audio.createBackgroundInterval(backgroundCountdownTick, 250);
  } else {
    state.bgCountdownTimerId = setInterval(backgroundCountdownTick, 250);
  }
}

// Main Frame Loop
function tick() {
  const perfNow = performance.now();
  const dt = state.lastFramePerfMs
    ? Math.max(0.001, Math.min(0.05, (perfNow - state.lastFramePerfMs) / 1000))
    : 1 / 60;
  state.lastFramePerfMs = perfNow;

  const nowMs = getSyncedServerNowMs();
  const targetMs = getTargetMidnightMs();
  const remainingMs = targetMs - nowMs;

  // Drive 360° gyroscope/compass/drag camera & radar every frame when active
  if (skyCamera.isActive()) {
    skyCamera.update(dt);
    syncSkyViewToEngine();
    updateSkyCompassUI();
  }

  // Update active long-press firework charge preview every frame
  updateChargeHold();

  // Update top HUD synced clock, town clock info, Advent badge & zone countdowns once per second
  const currentSec = Math.floor(nowMs / 1000);
  if (currentSec !== state.lastClockSecond) {
    state.lastClockSecond = currentSec;
    const formatted = formatClockHMS(nowMs, state.tzOffsetMinutes);
    serverClockEl.textContent = formatted.text;
    serverClockEl.setAttribute('datetime', formatted.iso);
    if (typeof fireworks.setServerNowMs === 'function') {
      fireworks.setServerNowMs(nowMs);
    }
    fireworks.setCountdownInfo({
      remainingMs: Math.max(0, remainingMs),
      isCelebration: state.isCelebrating,
    });
    if (hub) {
      hub.updateTopHud();
      hub.updateLiveTick();
    }
  }

  if (remainingMs <= 0) {
    checkCountdownAudioAndCelebration(nowMs, remainingMs);
  } else {
    if (state.isCelebrating) {
      exitCelebration();
    }

    const isFinalTen = remainingMs <= 10_000;
    document.body.classList.toggle('is-final-ten', isFinalTen);
    setFireworksMode(isFinalTen ? 'countdown_final' : 'ambient');

    // Never let user miss T-10 final countdown while minimized
    if (isFinalTen && state.countdownMinimized) {
      setCountdownMinimized(false);
    }

    const totalSecFloor = Math.floor(remainingMs / 1000);

    const days = Math.floor(totalSecFloor / 86400);
    const hours = Math.floor((totalSecFloor % 86400) / 3600);
    const minutes = Math.floor((totalSecFloor % 3600) / 60);
    const seconds = totalSecFloor % 60;
    const ms = Math.floor(remainingMs % 1000);

    if (totalSecFloor !== state.lastMiniSecond) {
      state.lastMiniSecond = totalSecFloor;
      const hh = String(hours).padStart(2, '0');
      const mm = String(minutes).padStart(2, '0');
      const ss = String(seconds).padStart(2, '0');
      const cdText =
        days > 0 ? `${String(days).padStart(2, '0')}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
      state.lastCountdownText = cdText;
      miniCountdownTextEl.textContent = cdText;
    }

    checkCountdownAudioAndCelebration(nowMs, remainingMs);

    const targetYear = state.countdownTo2028 ? '2028' : '2027';
    const currentMin = Math.floor(totalSecFloor / 60);
    if (currentMin !== state.lastSrMinute) {
      state.lastSrMinute = currentMin;
      countdownSrTextEl.textContent = `${days} days, ${hours} hours, ${minutes} minutes remaining until ${targetYear}.`;
    }

    if (!state.countdownMinimized) {
      countdownRenderer.render({
        days,
        hours,
        minutes,
        seconds,
        ms,
        isFinalTen,
        isCelebration: false,
        yearLabel: targetYear,
        timeMs: nowMs,
      });
    }
  }

  requestAnimationFrame(tick);
}

const INTERACTIVE_UI_SELECTOR =
  'button, select, input, a, label, #hud-menu, #btn-menu, #btn-countdown-tz, #music-hud, #music-popover, #btn-live-return, #btn-back-2027-jokes, .hud-right, .hud-left, .sub-hud-stack, #sky-compass, #countdown-mini-pill, .rpg-box, .arcade-controls, .arcade-hub-backdrop, .arcade-hub-dialog, .retention-hud-strip, .stars-pill, .live-pill, .btn-arcade-hub, .retention-toast';

function hitInteractiveUI(e) {
  return Boolean(e.target && typeof e.target.closest === 'function' && e.target.closest(INTERACTIVE_UI_SELECTOR));
}

function setSantaHover(isHovering) {
  document.body.classList.toggle('santa-hover', Boolean(isHovering));
}

function setTownHover(isHovering) {
  const active = Boolean(isHovering);
  document.body.classList.toggle('town-hover', active);
  if (!active && typeof fireworks.clearTownHover === 'function') {
    fireworks.clearTownHover();
  }
}

function cancelSnowShovelState() {
  snowShovelState.active = false;
  snowShovelState.pointerId = null;
}

function getCanvasLocalPoint(clientX, clientY) {
  const rect = fireworksCanvas.getBoundingClientRect();
  return {
    lx: clientX - rect.left,
    ly: clientY - rect.top,
  };
}

// Event Listeners — Popover Dismiss, Clickable Santa & Town, Snow Shoveling, Gifts, Wish Lanterns, 360° Drag-to-Look & Mega Fireworks
window.addEventListener('pointerdown', (e) => {
  const isToggleBtn = Boolean(
    e.target && typeof e.target.closest === 'function' && e.target.closest('#btn-music-toggle')
  );
  const isAudioControl = Boolean(
    e.target && typeof e.target.closest === 'function' && e.target.closest('#music-hud, #music-popover, #btn-mute')
  );
  if (!(isToggleBtn && music && music.getState().playing && !audio.isRunning())) {
    ensureAudioUnlocked({ skipAutoStart: isAudioControl });
  }

  if (hub && hub.isOpen()) {
    return;
  }

  if (state.menuOpen) {
    const inMenu = Boolean(
      e.target &&
        typeof e.target.closest === 'function' &&
        e.target.closest('#hud-menu, #btn-menu, #btn-countdown-tz')
    );
    if (!inMenu) {
      closeMenu();
    }
    return;
  }

  if (state.musicPopoverOpen) {
    const inPop = Boolean(
      e.target && typeof e.target.closest === 'function' && e.target.closest('#music-popover, #btn-music-list')
    );
    if (!inPop) {
      closeMusicPopover();
    }
    return;
  }

  if (e.pointerType === 'mouse' && e.button !== 0) return;

  if (hitInteractiveUI(e)) return;

  if (fireworks.clickFallingGift(e.clientX, e.clientY)) {
    setSantaHover(false);
    setTownHover(false);
    return;
  }

  if (fireworks.clickSanta(e.clientX, e.clientY)) {
    setSantaHover(false);
    setTownHover(false);
    recordPassportStamp('santa');
    announce("Santa's sleigh bell rang! Ho ho ho!");
    return;
  }

  if (fireworks.clickWishLantern(e.clientX, e.clientY)) {
    setSantaHover(false);
    setTownHover(false);
    return;
  }

  if (snowShovelState.active || chargeState.active) return;

  const downOnTownProp =
    !skyCamera.isActive() &&
    typeof fireworks.hitTestTownProp === 'function' &&
    fireworks.hitTestTownProp(e.clientX, e.clientY);

  const { lx, ly } = getCanvasLocalPoint(e.clientX, e.clientY);
  const overSkyProp = skyCamera.isActive() && fireworks.hitTestTownProp(e.clientX, e.clientY);
  if (
    !downOnTownProp &&
    !overSkyProp &&
    typeof fireworks.isSnowBandHit === 'function' &&
    fireworks.isSnowBandHit(lx, ly)
  ) {
    setSantaHover(false);
    setTownHover(false);
    snowShovelState.active = true;
    snowShovelState.pointerId = e.pointerId;
    fireworks.handleSnowDrag(lx, ly);
    return;
  }

  setSantaHover(false);
  setTownHover(false);
  chargeState.active = true;
  chargeState.pointerId = e.pointerId;
  chargeState.pointerType = e.pointerType || 'mouse';
  chargeState.startX = e.clientX;
  chargeState.startY = e.clientY;
  chargeState.lastX = e.clientX;
  chargeState.lastY = e.clientY;
  chargeState.clientX = e.clientX;
  chargeState.clientY = e.clientY;
  chargeState.downPerfMs = performance.now();
  chargeState.charge = 0;
  chargeState.previewShown = false;
  chargeState.maxPlayed = false;
  chargeState.isPanning = false;
  chargeState.isFlatPanning = false;
  chargeState.downOnTownProp = downOnTownProp;
});

window.addEventListener('pointermove', (e) => {
  if (hub && hub.isOpen()) {
    setSantaHover(false);
    setTownHover(false);
    return;
  }

  if (snowShovelState.active) {
    if (e.pointerId !== snowShovelState.pointerId) return;
    setSantaHover(false);
    setTownHover(false);
    const { lx, ly } = getCanvasLocalPoint(e.clientX, e.clientY);
    fireworks.handleSnowDrag(lx, ly);
    return;
  }

  if (!chargeState.active) {
    const blocked = hitInteractiveUI(e);
    const overGift = !blocked && fireworks.hitTestFallingGift(e.clientX, e.clientY);
    const overSanta = !blocked && !overGift && fireworks.hitTestSanta(e.clientX, e.clientY);
    const overLantern =
      !blocked && !overGift && !overSanta && fireworks.hitTestWishLantern(e.clientX, e.clientY);
    const overTown =
      !blocked &&
      !overGift &&
      !overSanta &&
      !overLantern &&
      fireworks.hitTestTownProp(e.clientX, e.clientY);
    if (!overTown && typeof fireworks.clearTownHover === 'function') {
      fireworks.clearTownHover();
    }
    let overSnow = false;
    if (
      !blocked &&
      !overGift &&
      !overSanta &&
      !overLantern &&
      !overTown &&
      typeof fireworks.isSnowBandHit === 'function'
    ) {
      const { lx, ly } = getCanvasLocalPoint(e.clientX, e.clientY);
      overSnow = fireworks.isSnowBandHit(lx, ly);
    }
    setSantaHover(overSanta);
    setTownHover(overGift || overLantern || overTown || overSnow);
    return;
  }

  if (e.pointerId !== chargeState.pointerId) return;

  setSantaHover(false);
  setTownHover(false);
  const dx = e.clientX - chargeState.lastX;
  const dy = e.clientY - chargeState.lastY;
  chargeState.lastX = e.clientX;
  chargeState.lastY = e.clientY;
  chargeState.clientX = e.clientX;
  chargeState.clientY = e.clientY;

  const skyState = skyCamera.getState();
  const canDragPan = skyState.active && skyState.sensorMode === 'drag';
  const canFlatPan = !skyState.active;
  const isTouch = chargeState.pointerType === 'touch';
  const panThreshold = isTouch ? TOUCH_PAN_THRESHOLD_PX : PAN_THRESHOLD_PX;
  const diagRatio = isTouch ? TOUCH_PAN_DIAG_RATIO : 0.9;
  const canStartFlatPan =
    canFlatPan &&
    (!chargeState.previewShown || (isTouch && chargeState.charge < TOUCH_PAN_CANCEL_CHARGE_MAX));

  if (chargeState.isPanning) {
    skyCamera.panByPixels(dx, dy, window.innerWidth, window.innerHeight);
    syncSkyViewToEngine();
    updateSkyCompassUI();
    return;
  }

  if (chargeState.isFlatPanning) {
    if (typeof fireworks.panFlatByPixels === 'function') {
      fireworks.panFlatByPixels(dx);
    }
    return;
  }

  if (canDragPan && !chargeState.previewShown) {
    const totalDist = Math.hypot(e.clientX - chargeState.startX, e.clientY - chargeState.startY);
    const elapsed = performance.now() - chargeState.downPerfMs;
    if (totalDist > PAN_THRESHOLD_PX && elapsed < CHARGE_SHOW_DELAY_MS) {
      chargeState.isPanning = true;
      skyCamera.panByPixels(
        e.clientX - chargeState.startX,
        e.clientY - chargeState.startY,
        window.innerWidth,
        window.innerHeight
      );
      syncSkyViewToEngine();
      updateSkyCompassUI();
      return;
    }
  } else if (canStartFlatPan) {
    const startDx = e.clientX - chargeState.startX;
    const startDy = e.clientY - chargeState.startY;
    if (Math.abs(startDx) > panThreshold && Math.abs(startDx) >= Math.abs(startDy) * diagRatio) {
      chargeState.isFlatPanning = true;
      chargeState.previewShown = false;
      chargeState.charge = 0;
      fireworks.setChargePreview({ active: false });
      hideChargeHud();
      if (typeof fireworks.panFlatByPixels === 'function') {
        fireworks.panFlatByPixels(startDx);
      }
      return;
    }
  }

  if (chargeState.previewShown) {
    fireworks.setChargePreview({
      active: true,
      clientX: chargeState.clientX,
      clientY: chargeState.clientY,
      charge: chargeState.charge,
    });
    renderChargeHud(chargeState.clientX, chargeState.clientY, chargeState.charge, chargeState.pointerType);
  }
});

window.addEventListener('pointerup', (e) => {
  if (snowShovelState.active && e.pointerId === snowShovelState.pointerId) {
    cancelSnowShovelState();
    return;
  }

  if (!chargeState.active || e.pointerId !== chargeState.pointerId) return;

  if (hub && hub.isOpen()) {
    if (chargeState.isFlatPanning && typeof fireworks.releaseFlatPan === 'function') {
      fireworks.releaseFlatPan();
    }
    cancelChargeState();
    return;
  }

  if (chargeState.isPanning) {
    cancelChargeState();
    return;
  }

  if (chargeState.isFlatPanning) {
    if (typeof fireworks.releaseFlatPan === 'function') {
      fireworks.releaseFlatPan();
    }
    cancelChargeState();
    return;
  }

  const downOnTownProp = chargeState.downOnTownProp;
  const previewShown = chargeState.previewShown;
  const startX = chargeState.startX;
  const startY = chargeState.startY;
  const showDelayMs = downOnTownProp ? PROP_HOLD_TO_CHARGE_MS : CHARGE_SHOW_DELAY_MS;
  const elapsed = performance.now() - chargeState.downPerfMs;
  const charge =
    elapsed < showDelayMs
      ? 0
      : Math.max(0, Math.min(1, (elapsed - showDelayMs) / CHARGE_FULL_DURATION_MS));
  const scale = elapsed < CHARGE_TAP_MAX_MS || !previewShown ? 1 : 1 + charge * 1.8;
  const launchX = Number.isFinite(e.clientX) ? e.clientX : chargeState.clientX;
  const launchY = Number.isFinite(e.clientY) ? e.clientY : chargeState.clientY;
  const moveDist = Math.hypot(launchX - startX, launchY - startY);

  cancelChargeState();

  if (
    !skyCamera.isActive() &&
    !previewShown &&
    downOnTownProp &&
    moveDist <= PAN_THRESHOLD_PX
  ) {
    if (fireworks.clickTownProp(startX, startY) || fireworks.clickTownProp(launchX, launchY)) {
      setTownHover(false);
      return;
    }
  }

  if (skyCamera.isActive() && elapsed < CHARGE_SHOW_DELAY_MS) {
    if (
      fireworks.clickFallingGift(launchX, launchY) ||
      fireworks.clickWishLantern(launchX, launchY) ||
      fireworks.clickTownProp(launchX, launchY)
    ) {
      setTownHover(false);
      return;
    }
  }

  const pattern = pickLaunchPattern(scale);
  fireworks.launchAt(launchX, launchY, pattern, scale);
  handleSkyFireworkLaunched(launchX, launchY, pattern, scale);

  if (state.isCelebrating && scale >= 1.9) {
    characterStage.triggerSixSevenBounce();
  }
});

window.addEventListener('pointercancel', (e) => {
  if (snowShovelState.active && e.pointerId === snowShovelState.pointerId) {
    cancelSnowShovelState();
    return;
  }
  if (!chargeState.active || e.pointerId !== chargeState.pointerId) return;
  if (chargeState.isFlatPanning && typeof fireworks.releaseFlatPan === 'function') {
    fireworks.releaseFlatPan();
  }
  cancelChargeState();
});

function handleGlobalAudioUnlock(e) {
  const isToggleBtn = Boolean(
    e.target && typeof e.target.closest === 'function' && e.target.closest('#btn-music-toggle')
  );
  if (isToggleBtn && music && music.getState().playing && !audio.isRunning()) {
    return;
  }
  const isAudioControl = Boolean(
    e.target && typeof e.target.closest === 'function' && e.target.closest('#music-hud, #music-popover, #btn-mute')
  );
  ensureAudioUnlocked({ skipAutoStart: isAudioControl });
}
window.addEventListener('touchstart', handleGlobalAudioUnlock, { passive: true, capture: true });
window.addEventListener('touchend', handleGlobalAudioUnlock, { passive: true, capture: true });
window.addEventListener('pointerup', handleGlobalAudioUnlock, { passive: true, capture: true });
window.addEventListener('click', handleGlobalAudioUnlock, { capture: true });

document.addEventListener('pointerleave', () => {
  setSantaHover(false);
  setTownHover(false);
});

window.addEventListener('blur', () => {
  setSantaHover(false);
  setTownHover(false);
  if (chargeState.active) {
    if (chargeState.isFlatPanning && typeof fireworks.releaseFlatPan === 'function') {
      fireworks.releaseFlatPan();
    }
    cancelChargeState();
  }
  if (snowShovelState.active) {
    cancelSnowShovelState();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    setSantaHover(false);
    setTownHover(false);
    if (chargeState.active) {
      if (chargeState.isFlatPanning && typeof fireworks.releaseFlatPan === 'function') {
        fireworks.releaseFlatPan();
      }
      cancelChargeState();
    }
    if (snowShovelState.active) {
      cancelSnowShovelState();
    }
    startBackgroundCountdownTimer();
  } else {
    stopBackgroundCountdownTimer();
  }
});

window.addEventListener('contextmenu', (e) => {
  if (chargeState.active || snowShovelState.active) {
    e.preventDefault();
  }
});

window.addEventListener('keydown', (e) => {
  const isAudioKey =
    e.key === 'p' || e.key === 'P' || e.key === '[' || e.key === ']' || e.key === 'm' || e.key === 'M';
  const waitingOnAudioForP =
    (e.key === 'p' || e.key === 'P') && music && music.getState().playing && !audio.isRunning();
  ensureAudioUnlocked({ skipAutoStart: isAudioKey });

  if (e.key === 'Escape' && hub && hub.isOpen()) {
    e.preventDefault();
    hub.close({ restoreFocus: true });
    return;
  }

  if (e.key === 'Escape' && state.menuOpen) {
    e.preventDefault();
    closeMenu({ restoreFocus: true });
    return;
  }

  if (e.key === 'Escape' && state.musicPopoverOpen) {
    e.preventDefault();
    closeMusicPopover({ restoreFocus: true });
    return;
  }

  const activeTag = document.activeElement?.tagName;
  const isFormControl = activeTag === 'SELECT' || activeTag === 'INPUT' || activeTag === 'TEXTAREA';

  if ((e.key === 'g' || e.key === 'G') && !isFormControl && hub) {
    e.preventDefault();
    hub.toggle();
    return;
  }

  if (hub && hub.isOpen()) {
    return;
  }

  if ((e.key === 'm' || e.key === 'M') && !isFormControl) {
    e.preventDefault();
    audio.toggleMute();
    updateMuteUI();
    return;
  }

  if ((e.key === 'p' || e.key === 'P') && !isFormControl && music) {
    e.preventDefault();
    if (waitingOnAudioForP) {
      ensureUnmutedForMusic();
      music.play();
      announce(`Playing ${music.getState().track.title}`);
      return;
    }
    if (!music.getState().playing) ensureUnmutedForMusic();
    const playing = music.togglePlay();
    announce(playing ? `Playing ${music.getState().track.title}` : 'Music paused');
    return;
  }

  if (e.key === '[' && !isFormControl && music) {
    e.preventDefault();
    ensureUnmutedForMusic();
    const st = music.prev();
    announce(`Previous song: ${st.track.title}`);
    return;
  }

  if (e.key === ']' && !isFormControl && music) {
    e.preventDefault();
    ensureUnmutedForMusic();
    const st = music.next();
    announce(`Next song: ${st.track.title}`);
    return;
  }

  if (
    (e.key === 'h' || e.key === 'H') &&
    !isFormControl &&
    !state.isCelebrating &&
    !document.body.classList.contains('is-final-ten')
  ) {
    e.preventDefault();
    setCountdownMinimized(!state.countdownMinimized);
    return;
  }

  if (e.code === 'Space' && !isFormControl && activeTag !== 'BUTTON') {
    e.preventDefault();
    if (state.isCelebrating && state.jokesStarted) {
      jokes.next();
    } else {
      const x = window.innerWidth * (0.18 + Math.random() * 0.64);
      const y = window.innerHeight * (0.15 + Math.random() * 0.38);
      const pattern = pickLaunchPattern(1);
      fireworks.launchAt(x, y, pattern);
      handleSkyFireworkLaunched(x, y, pattern, 1);
    }
    return;
  }

  // Smooth desktop arrow panning when 360° Sky Mode is active
  if (skyCamera.isActive() && !isFormControl && !(state.isCelebrating && state.jokesStarted)) {
    const sky = skyCamera.getState();
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      skyCamera.setAngles(sky.yawDeg - 12, sky.pitchDeg);
      syncSkyViewToEngine();
      updateSkyCompassUI();
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      skyCamera.setAngles(sky.yawDeg + 12, sky.pitchDeg);
      syncSkyViewToEngine();
      updateSkyCompassUI();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      skyCamera.setAngles(sky.yawDeg, sky.pitchDeg + 8);
      syncSkyViewToEngine();
      updateSkyCompassUI();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      skyCamera.setAngles(sky.yawDeg, sky.pitchDeg - 8);
      syncSkyViewToEngine();
      updateSkyCompassUI();
      return;
    }
  }

  if (!skyCamera.isActive() && !isFormControl && !(state.isCelebrating && state.jokesStarted)) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (typeof fireworks.panFlatByDegrees === 'function') {
        fireworks.panFlatByDegrees(-14);
      }
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (typeof fireworks.panFlatByDegrees === 'function') {
        fireworks.panFlatByDegrees(14);
      }
      return;
    }
  }

  if (e.key === 'ArrowRight' && !isFormControl) {
    e.preventDefault();
    if (state.isCelebrating && state.jokesStarted) {
      jokes.next();
    } else {
      const x = window.innerWidth * (0.18 + Math.random() * 0.64);
      const y = window.innerHeight * (0.15 + Math.random() * 0.38);
      const pattern = pickLaunchPattern(1);
      fireworks.launchAt(x, y, pattern);
      handleSkyFireworkLaunched(x, y, pattern, 1);
    }
    return;
  }

  if (e.key === 'ArrowLeft' && !isFormControl && state.isCelebrating && state.jokesStarted) {
    e.preventDefault();
    jokes.prev();
  }
});

tzSelectEl.addEventListener('change', () => {
  applyTimezone(tzSelectEl.value);
});

btnMuteEl.addEventListener('click', () => {
  ensureAudioUnlocked({ skipAutoStart: true });
  audio.toggleMute();
  updateMuteUI();
});

if (btnMusicPrevEl) {
  btnMusicPrevEl.addEventListener('click', () => {
    ensureAudioUnlocked({ skipAutoStart: true });
    ensureUnmutedForMusic();
    const st = music.prev();
    announce(`Previous song: ${st.track.title}`);
  });
}

if (btnMusicToggleEl) {
  btnMusicToggleEl.addEventListener('click', () => {
    const waitingOnAudio = music.getState().playing && !audio.isRunning();
    ensureAudioUnlocked({ skipAutoStart: true });
    if (waitingOnAudio) {
      ensureUnmutedForMusic();
      music.play();
      announce(`Playing ${music.getState().track.title}`);
      return;
    }
    if (!music.getState().playing) {
      ensureUnmutedForMusic();
    }
    const playing = music.togglePlay();
    announce(playing ? `Playing ${music.getState().track.title}` : 'Music paused');
  });
}

if (btnMusicNextEl) {
  btnMusicNextEl.addEventListener('click', () => {
    ensureAudioUnlocked({ skipAutoStart: true });
    ensureUnmutedForMusic();
    const st = music.next();
    announce(`Next song: ${st.track.title}`);
  });
}

if (btnMusicListEl) {
  btnMusicListEl.addEventListener('click', () => {
    ensureAudioUnlocked({ skipAutoStart: true });
    toggleMusicPopover();
  });
}

function handleVolumeSliderInput(e) {
  const val = Number(e.target.value);
  if (!Number.isFinite(val)) return;
  ensureAudioUnlocked({ skipAutoStart: true });
  music.setVolume(Math.max(0, Math.min(1, val / 100)));
}

for (const slider of [musicVolumeEl, musicVolumePopEl, musicVolumeMenuEl]) {
  if (slider) {
    slider.addEventListener('input', handleVolumeSliderInput);
  }
}

btnMenuEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  toggleMenu();
});

if (btnCountdownTzEl) {
  btnCountdownTzEl.addEventListener('click', () => {
    ensureAudioUnlocked();
    const opening = !state.menuOpen;
    setMenuOpen(opening);
    if (opening && tzSelectEl) {
      tzSelectEl.focus({ preventScroll: true });
    }
  });
}

btnLiveReturnEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  stopPreviewMode();
});

btnCrtEl.addEventListener('click', () => {
  const active = document.body.classList.toggle('crt-active');
  btnCrtEl.setAttribute('aria-pressed', String(active));
  if (btnCrtLabelEl) {
    btnCrtLabelEl.textContent = active ? 'ON' : 'OFF';
  }
});

btnSkyViewEl.addEventListener('click', async () => {
  ensureAudioUnlocked();
  if (skyCamera.isActive()) {
    exitSkyViewUI();
    return;
  }
  // Invoke enable() synchronously inside click handler for iOS DeviceOrientationEvent permission
  const enablePromise = skyCamera.enable({ preferGyro: true });
  const result = await enablePromise;
  if (result && result.ok) {
    enterSkyViewUI(result.sensorMode);
  }
});

btnSkyRecenterEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  skyCamera.recenter();
  syncSkyViewToEngine();
  updateSkyCompassUI();
});

btnMinimizeCountdownEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  if (!state.isCelebrating && !document.body.classList.contains('is-final-ten')) {
    setCountdownMinimized(true);
  }
});

countdownMiniPillEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  setCountdownMinimized(false);
});

btnTestModeEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  closeMenu();
  if (state.previewMode) {
    stopPreviewMode();
  } else {
    startPreviewCountdown(5);
  }
});

btnPrevJokeEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  jokes.prev();
});

btnNextJokeEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  jokes.next();
});

btnReplayFlipEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  characterStage.replayFlip();
});

btnSalvoEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  fireworks.launchSalvo(7);
  characterStage.triggerSixSevenBounce();
});

btnAutoplayEl.addEventListener('click', () => {
  ensureAudioUnlocked();
  const nextAuto = !state.autoPlay;
  jokes.setAutoPlay(nextAuto);
  updateAutoPlayUI(nextAuto);
});

if (btnStart2028El) {
  btnStart2028El.addEventListener('click', () => {
    ensureAudioUnlocked();
    startCountdownTo2028();
  });
}

if (btnBack2027JokesEl) {
  btnBack2027JokesEl.addEventListener('click', () => {
    ensureAudioUnlocked();
    returnTo2027Jokes();
  });
}

// Responsive Canvas Resizing
let resizeRaf = null;
function handleResize() {
  if (resizeRaf) cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    fireworks.resize();
    if (typeof skyCamera.setViewport === 'function') {
      skyCamera.setViewport(window.innerWidth, window.innerHeight);
    }
    if (skyCamera.isActive()) {
      syncSkyViewToEngine();
      updateSkyCompassUI();
    }
    if (state.isCelebrating) {
      characterStage.resize();
    } else if (!state.countdownMinimized) {
      countdownRenderer.resize();
    }
    if (chargeState.previewShown) {
      renderChargeHud(chargeState.clientX, chargeState.clientY, chargeState.charge, chargeState.pointerType);
    }
  });
}

window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', handleResize);

// Bootstrap Application
function init() {
  initLocalOptionLabel();
  const savedTz = readStoredTimezone();
  if (savedTz !== null) {
    applyTimezone(savedTz, { persist: false });
  }
  updateTargetSubtitle();
  renderMusicTrackList();
  if (music) {
    music.tryAutoPlay();
    state.autoMusicAttempted = true;
  }
  updateMusicUI(music.getState());
  updateMuteUI();
  updateTestButtonUI();

  fireworks.resize();
  if (typeof fireworks.setServerNowMs === 'function') {
    fireworks.setServerNowMs(getSyncedServerNowMs());
  }
  syncRetentionState(store.getState(), { force: true });
  fireworks.setWishLanterns(globalSky.getState().lanterns);
  fireworks.start();
  if (typeof document !== 'undefined' && document.hidden) {
    startBackgroundCountdownTimer();
  }
  if (typeof skyCamera.setViewport === 'function') {
    skyCamera.setViewport(window.innerWidth, window.innerHeight);
  }
  countdownRenderer.resize();
  hub.updateTopHud();
  globalSky.connect();

  // Handle URL Preview Parameters (?celebrate=1, ?demo=N, ?santa=1, ?sky=1, ?advent=all)
  const params = new URLSearchParams(window.location.search);
  const celebrateParam = params.get('celebrate');
  const demoParam = params.get('demo');
  const santaParam = params.get('santa');
  const skyParam = params.get('sky');
  const wantsSanta = santaParam === '1' || santaParam === 'true';
  const wantsSky = skyParam === '1' || skyParam === 'true';

  if (celebrateParam === '1' || celebrateParam === 'true') {
    startPreviewCountdown(0);
  } else if (demoParam !== null) {
    const parsed = Number(demoParam);
    if (Number.isFinite(parsed) && parsed >= 0) {
      startPreviewCountdown(Math.min(60, parsed));
    }
  } else if (hasReal2027Arrived() && readStored2028Mode()) {
    state.countdownTo2028 = true;
    updateCountdownYearUI();
  }

  if (wantsSky) {
    skyCamera.enable({ preferGyro: false }).then((res) => {
      if (res && res.ok) {
        enterSkyViewUI(res.sensorMode);
        if (wantsSanta) {
          fireworks.spawnSantaNow();
          updateSkyCompassUI();
        }
      } else if (wantsSanta) {
        fireworks.spawnSantaNow();
      }
    });
  } else if (wantsSanta) {
    fireworks.spawnSantaNow();
  }

  // Initial authoritative server sync + periodic 30s re-sync
  syncServerTime();
  setInterval(syncServerTime, SYNC_INTERVAL_MS);

  requestAnimationFrame(tick);
}

init();
