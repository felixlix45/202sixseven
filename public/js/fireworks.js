/**
 * Authentic 8-bit Pixelated Full-Screen Fireworks & Night-Sky Canvas Engine.
 * Zero blurry gradients or antialiased circles: every pixel snaps to an integer
 * chunky pixel grid (`PX`) with `imageSmoothingEnabled = false`.
 */

import {
  WORLD_LANDMARK_MAP,
  WORLD_LANDMARK_SLOTS_360,
  computeLandmarkHeightScale,
  computeLandmarkUnitPx,
  computeWorldWaveBoost,
  formatLocalCityTime,
  getHorizonFovXDeg,
  getHorizonFovYDeg,
  getLowCutoutCapForAz,
  projectLandmarkHitBox,
} from './landmarks/index.js';

const PX = 4;
const MAX_PARTICLES = 1200;
const MAX_CHARGED_PARTICLES = 1480;
const MAX_ROCKETS = 28;
const MAX_CONFETTI = 72;
const EXPLODE_CALLBACK_THROTTLE_MS = 110;
const MAX_SCALE = 2.8;
const MIN_CHARGE_RADIUS = 38;
const MAX_CHARGE_RADIUS = 220;

// Vibrant NES / arcade neon palette with highlight & shadow tones
const PALETTE = [
  { main: '#ff3b7f', light: '#ff9ec0', dark: '#a3154d' }, // Hot Pink
  { main: '#00f5ff', light: '#b5feff', dark: '#0088aa' }, // Electric Cyan
  { main: '#ffe600', light: '#fff7a8', dark: '#c78800' }, // Arcade Gold
  { main: '#39ff14', light: '#b8ffaa', dark: '#138c00' }, // Neon Lime
  { main: '#ff7a00', light: '#ffc580', dark: '#ad4000' }, // Arcade Orange
  { main: '#c85cff', light: '#ebc2ff', dark: '#6d1fa8' }, // Electric Purple
  { main: '#ffffff', light: '#ffffff', dark: '#9eb0d6' }, // Crisp White
];

const RAINBOW_HEX = ['#ff3b7f', '#ffe600', '#39ff14', '#00f5ff', '#c85cff', '#ff7a00'];

// Stepped 8-bit midnight-to-indigo night sky bands (top -> bottom)
const SKY_BANDS = [
  '#050414',
  '#080721',
  '#0d0b33',
  '#131047',
  '#1b165c',
  '#251c6e',
  '#31227d',
  '#3e2887',
];

const STAR_COLORS = ['#6d7ab8', '#9eb0e8', '#ffffff', '#ffe600', '#00f5ff'];
const WINDOW_COLORS = ['#ffe600', '#ffbb22', '#00f5ff', '#ff5c99', '#39ff14', '#ff3b7f'];
const HOLIDAY_LIGHT_COLORS = ['#ff3b7f', '#ffe600', '#39ff14', '#00f5ff', '#ff7a00', '#c85cff'];
const SNOW_COLORS = ['#ffffff', '#e0f6ff', '#b9dcff'];

const VILLAGER_BUBBLES_XMAS = [
  'MERRY XMAS!',
  'HO HO HO!',
  'NICE TREE!',
  'SNOW DAY!',
  'COZY NIGHT!',
  'FA LA LA!',
  'WARM COCOA!',
  "SANTA'S HERE!",
  'JINGLE BELLS!',
  'DECK THE HALLS!',
];

const VILLAGER_BUBBLES_NY = [
  'HAPPY 2027!',
  'HELLO 2027!',
  'BYE 2026!',
  'CHEERS 2027!',
  'SIX SEVEN!',
  'WOO FIREWORKS!',
  'MAKE A WISH!',
  "LET'S PARTY!",
  'NEW YEAR TIME!',
  'COUNTDOWN!',
];

const VILLAGER_BUBBLES_MUSIC = [
  'FA LA LA!',
  'NICE TUNE!',
  'SING ALONG!',
  'JINGLE BELLS!',
  'LOVE THIS SONG!',
];

const AURORA_COLORS = ['#39ff14', '#00f5ff', '#c85cff', '#ff3b7f'];
const LANTERN_COLORS = ['#ffe66d', '#ff9d00', '#ff3b7f', '#ffbb22'];

// 13x13 pixel-art crescent moon sprite
// H = bright cream, M = moon gold, S = warm shade
const MOON_BITMAP = [
  '....HHH......',
  '..HHMMMH.....',
  '.HMMMMMMH....',
  '.HMMMM..H....',
  'HMMMM........',
  'HMMMS........',
  'HMMM.........',
  'HMMMS........',
  'HMMMM........',
  '.HMMMM..S....',
  '.SMMMMMMS....',
  '..SSMMMMS....',
  '....SSSS.....',
];

const MOON_COLORS = {
  H: '#fff8d4',
  M: '#ffe66d',
  S: '#d99e26',
};

// Bold 7x9 pixel bitmaps for literal "6" and "7" sky fireworks
const DIGIT_BITMAPS = {
  six: [
    '..####.',
    '.##..##',
    '##.....',
    '######.',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '.#####.',
  ],
  seven: [
    '#######',
    '##...##',
    '.....##',
    '....##.',
    '...##..',
    '..##...',
    '..##...',
    '..##...',
    '..##...',
  ],
};

const VALID_MODES = new Set(['ambient', 'countdown_final', 'celebration']);
const VALID_PATTERNS = new Set([
  'random',
  'starburst',
  'ring',
  'six',
  'seven',
  'heart',
  'willow',
  'snowflake',
  'crown',
  'comet',
  'six_seven',
  'nova_crown',
]);
const VALID_WEATHERS = new Set(['snow', 'blizzard', 'aurora', 'meteor', 'golden']);

// 13x8 crisp 8-bit 3-peak royal crown bitmap for firework bursts
// G = gold, H = bright highlight, J = magenta jewel, C = cyan jewel
const CROWN_BITMAP = [
  '......J......',
  '.C...GGG...C.',
  'GGG..GGG..GGG',
  'GGGGGGGGGGGGG',
  'GGHGGHGHGGHGG',
  'GGGGJCGCJGGGG',
  '.GGGGGGGGGGG.',
  '.HHHHHHHHHHH.',
];

// 44x12 crisp 8-bit Santa + Gift Sack + Sleigh + 2 Galloping Reindeer (facing right ->)
// Frame A (legs outstretched) and Frame B (legs tucked mid-stride)
const SANTA_COLORS = {
  R: '#ff2e55', // Bright Santa red / sleigh body
  D: '#9e112e', // Dark crimson shading
  G: '#ffe600', // Gold trim, bells, runners, reins
  O: '#ff9d00', // Deep gold shade
  W: '#ffffff', // Fur trim, beard, pom-pom
  S: '#ffcca8', // Santa skin
  E: '#160d29', // Eye / hoof / outline accent
  B: '#38b6ff', // Blue gift
  L: '#39ff14', // Lime gift
  P: '#c85cff', // Purple gift
  N: '#b06c35', // Reindeer warm brown
  T: '#6e3d19', // Antlers / tail / dark brown
  C: '#de9a5b', // Reindeer chest highlight
  X: '#ff2e55', // Rudolph glowing nose (animated bright/dim)
};

// Rows 0..11, exactly 44 chars wide each
const SANTA_FRAME_A = [
  '.....W......................T.T.........T.T.',
  '....RRR....................TTTT........TTTT.',
  '...WWWWW.....................NN..........NN.',
  '.BL.SSES....................NEN.........NEN.',
  'BGPRWWWW..W............NN..NNNC....NN..NNNXX',
  'BGLPRRRR.RR...........NNNNNNNN....NNNNNNNN..',
  '.DDDRRRRRR...GG..GGGG.NNCGNNNC.GG.NNCGNNNC..',
  '.RRRRRRRRRRRRRGGGGGG...NNNNNN......NNNNNN...',
  '.RRRRGGGRRRRRR........N......N....N......N..',
  '..DDRRRRRRRDD........E........E..E........E.',
  '..O........O...G............................',
  '.GGGGGGGGGGGGGG.............................',
];

const SANTA_FRAME_B = [
  '......W.....................T.T.........T.T.',
  '....RRR....................TTTT........TTTT.',
  '...WWWWW.....................NN..........NN.',
  '.BL.SSES....................NEN.........NEN.',
  'BGPRWWWW...W...........NN..NNNC....NN..NNNXX',
  'BGLPRRRR..RR..........NNNNNNNN....NNNNNNNN..',
  '.DDDRRRRRR...GG..GGGG.NNCGNNNC.GG.NNCGNNNC..',
  '.RRRRRRRRRRRRRGGGGGG...NNNNNN......NNNNNN...',
  '.RRRRGGGRRRRRR..........N..N........N..N....',
  '..DDRRRRRRRDD...........E..E........E..E....',
  '..O........O...G............................',
  '.GGGGGGGGGGGGGG.............................',
];

const NOTE_BITMAP = [
  '..###',
  '..#.#',
  '..#..',
  '###..',
  '###..',
];

const MICRO_FONT = {
  A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'],
  B: ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'],
  C: ['.XX', 'X..', 'X..', 'X..', '.XX'],
  D: ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'],
  E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'],
  F: ['XXX', 'X..', 'XX.', 'X..', 'X..'],
  G: ['.XX', 'X..', 'X.X', 'X.X', '.XX'],
  H: ['X.X', 'X.X', 'XXX', 'X.X', 'X.X'],
  I: ['XXX', '.X.', '.X.', '.X.', 'XXX'],
  J: ['..X', '..X', '..X', 'X.X', '.X.'],
  K: ['X.X', 'X.X', 'XX.', 'X.X', 'X.X'],
  L: ['X..', 'X..', 'X..', 'X..', 'XXX'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'],
  N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
  O: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
  P: ['XX.', 'X.X', 'XX.', 'X..', 'X..'],
  Q: ['XXX', 'X.X', 'X.X', 'XXX', '..X'],
  R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'],
  S: ['XXX', 'X..', 'XXX', '..X', 'XXX'],
  T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
  U: ['X.X', 'X.X', 'X.X', 'X.X', 'XXX'],
  V: ['X.X', 'X.X', 'X.X', '.X.', '.X.'],
  W: ['X...X', 'X...X', 'X.X.X', 'XX.XX', 'X...X'],
  X: ['X.X', 'X.X', '.X.', 'X.X', 'X.X'],
  Y: ['X.X', 'X.X', '.X.', '.X.', '.X.'],
  Z: ['XXX', '..X', '.X.', 'X..', 'XXX'],
  '0': ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
  '1': ['.X.', 'XX.', '.X.', '.X.', 'XXX'],
  '2': ['XXX', '..X', 'XXX', 'X..', 'XXX'],
  '3': ['XXX', '..X', 'XXX', '..X', 'XXX'],
  '4': ['X.X', 'X.X', 'XXX', '..X', '..X'],
  '5': ['XXX', 'X..', 'XXX', '..X', 'XXX'],
  '6': ['XXX', 'X..', 'XXX', 'X.X', 'XXX'],
  '7': ['XXX', '..X', '..X', '.X.', '.X.'],
  '8': ['XXX', 'X.X', 'XXX', 'X.X', 'XXX'],
  '9': ['XXX', 'X.X', 'XXX', '..X', 'XXX'],
  '!': ['X', 'X', 'X', '.', 'X'],
  '+': ['...', '.X.', 'XXX', '.X.', '...'],
  '-': ['...', '...', 'XXX', '...', '...'],
  '.': ['.', '.', '.', '.', 'X'],
  ',': ['.', '.', '.', 'X', 'X'],
  ':': ['.', 'X', '.', 'X', '.'],
  '/': ['..X', '..X', '.X.', 'X..', 'X..'],
  '?': ['XXX', '..X', '.X.', '...', '.X.'],
  "'": ['X', 'X', '.', '.', '.'],
  '[': ['XX', 'X.', 'X.', 'X.', 'XX'],
  ']': ['XX', '.X', '.X', '.X', 'XX'],
  '—': ['...', '...', 'XXX', '...', '...'],
  '→': ['..X.', '...X', 'XXXX', '...X', '..X.'],
  '★': ['..X..', '.XXX.', 'XXXXX', '.X.X.', 'X...X'],
  '⛄': ['..X..', '.XXX.', '..X..', '.XXX.', 'XXXXX'],
  ' ': ['..', '..', '..', '..', '..'],
};

const SKY_DEG_PER_PX = 0.078;
const MOON_SKY = { azDeg: 35, elDeg: 36 };

// Pixel constellations: Big Dipper (North), "6" (West), "7" (East)
const CONSTELLATIONS = [
  {
    name: 'BigDipper',
    starColor: '#00f5ff',
    lineColor: '#3a569e',
    nodes: [
      [344, 52],
      [352, 50],
      [358, 46],
      [4, 43],
      [6, 36],
      [15, 37],
      [17, 44],
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  {
    name: 'Six',
    starColor: '#ff3b7f',
    lineColor: '#6d306d',
    nodes: [
      [287, 50],
      [278, 48],
      [274, 40],
      [275, 32],
      [285, 32],
      [287, 40],
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]],
  },
  {
    name: 'Seven',
    starColor: '#ffe600',
    lineColor: '#6e5c24',
    nodes: [
      [66, 51],
      [75, 51],
      [84, 51],
      [78, 42],
      [73, 33],
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
];

function createRng(seed = 20262027) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function normalizeYaw(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

function shortestDelta(fromDeg, toDeg) {
  let d = (toDeg - fromDeg) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function snap(v) {
  return Math.floor(v / PX) * PX;
}

export class FireworksEngine {
  constructor(
    canvas,
    {
      onExplode,
      onSantaBell,
      onLaunch,
      onTownInteract,
      onGiftCatch,
      onSnowballHit,
      onLanternRead,
      onSnowScoop,
      onSnowmanBuilt,
      onSnowTreasure,
      isSnapshot = false,
      width = 0,
      height = 0,
    } = {}
  ) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;
    this._isSnapshot = Boolean(isSnapshot);
    this._fixedWidth = width > 0 ? Math.round(width) : 0;
    this._fixedHeight = height > 0 ? Math.round(height) : 0;
    this._onExplode = typeof onExplode === 'function' ? onExplode : null;
    this._onSantaBell = typeof onSantaBell === 'function' ? onSantaBell : null;
    this._onLaunch = typeof onLaunch === 'function' ? onLaunch : null;
    this._onTownInteract = typeof onTownInteract === 'function' ? onTownInteract : null;
    this._onGiftCatch = typeof onGiftCatch === 'function' ? onGiftCatch : null;
    this._onSnowballHit = typeof onSnowballHit === 'function' ? onSnowballHit : null;
    this._onLanternRead = typeof onLanternRead === 'function' ? onLanternRead : null;
    this._onSnowScoop = typeof onSnowScoop === 'function' ? onSnowScoop : null;
    this._onSnowmanBuilt = typeof onSnowmanBuilt === 'function' ? onSnowmanBuilt : null;
    this._onSnowTreasure = typeof onSnowTreasure === 'function' ? onSnowTreasure : null;

    this._mode = 'ambient';
    this._running = false;
    this._rafId = 0;
    this._lastFrameMs = 0;
    this._elapsed = 0;

    this._width = 0;
    this._height = 0;
    this._cols = 0;
    this._rows = 0;
    this._skylineTopPx = 0;
    this._farSkylineTopPx = 0;

    // Offscreen cache for static stepped night sky + dither + moon + far skyline
    this._bgCanvas = null;
    this._bgCtx = null;

    // Scene elements
    this._stars = [];
    this._moonPos = { gx: 0, gy: 0 };
    this._shootingStar = null;
    this._meteors = [];
    this._nextShootingStarAt = rand(5, 11);

    this._farBuildings = [];
    this._buildings = [];
    this._nextWindowBlinkAt = 0.4;

    // Festive interactive town & snow state
    this._musicPlaying = false;
    this._countdownRemainingMs = Infinity;
    this._isCelebration = false;
    this._weather = 'snow';
    this._windStreaks = [];
    this._windStreaks360 = [];
    this._snowflakes = [];
    this._snowflakes360 = [];
    this._snowballs = [];
    this._townPopups = [];
    this._townNotes = [];
    this._townChimneyPuffs = [];
    this._plazaSteamPuffs = [];
    this._townProps = [];
    this._plazaPines = [];
    this._villagers = [];
    this._snowmen = [];
    this._garlandSwags = [];
    this._streetlamps = [];
    this._treeWaveUntil = -1;
    this._hasUnclaimedAdvent = false;
    this._bellRingTimer = 0;
    this._bannerFlashUntil = -1;
    this._crowdCheerUntil = -1;
    this._carolerNoteTimer = 0;
    this._chimneyTimer = 0;
    this._wingSteamTimer = 0;
    this._nextVillagerBubbleAt = rand(1.4, 2.8);
    this._nextVillager360BubbleAt = rand(1.1, 2.3);
    this._wheelBoostUntil = -1;
    this._landmarkGlowUntil = { pagoda: -1, bridge: -1, market: -1, lighthouse: -1 };

    // Interactive Snow Accumulation & Player-Built Snowmen state
    this._snowDriftCols = [];
    this._snowDrift360Cols = new Array(72).fill(0);
    this._builtSnowmen = [];
    this._builtSnowmen360 = [];
    this._snowScoopMeter = 0;
    this._lastScoopCallbackMs = -Infinity;
    this._pendingScoopAmount = 0;
    this._lastTreasureAt = -10;
    this._nextBuiltSnowmanId = 1;

    // Plaza upgrade props
    this._townUpgrades = { cocoaStand: false, iceRink: false, pixelTrain: false };
    this._trainX = -320;
    this._trainSteamTimer = 0;
    this._trainBoostUntil = -1;
    this._cocoaSteamTimer = 0;
    this._cocoaBoostUntil = -1;
    this._rinkSpinUntil = -1;

    // Unlocked hats & custom VIP villager
    this._unlockedHats = new Set();
    this._customVillagerConfig = {
      enabled: false,
      name: 'VIP',
      greeting: 'HAPPY 2027!',
      coat: '#ff3b7f',
      hat: 'santa',
    };

    // Floating interactive 2027 Wish Lanterns
    this._wishLanternData = [];
    this._wishLanternsFlat = [];
    this._activeWishBubble = null;
    this._nextWishLanternId = 1;

    // Fireworks entities
    this._rockets = [];
    this._particles = [];
    this._confetti = [];
    this._flashes = [];
    this._scheduledLaunches = [];
    this._scheduledSubBursts = [];
    this._chargePreview = null;

    // 8-bit Flying Santa & Reindeer Sleigh (flat mode) + Parachute Gift Catcher
    this._santa = null;
    this._nextSantaAt = null;
    this._santaNotes = [];
    this._santaPopups = [];
    this._santaDust = [];
    this._fallingGifts = [];
    this._nextGiftId = 1;

    // 360° Panoramic Pixel Sky Dome & Globe-Orbiting Santa
    this._flatYawDeg = 0;
    this._flatYawVel = 0;
    this._lastFlatPanMs = 0;
    this._serverNowMs = Date.now();
    this._worldLandmarkGlowUntil = new Map();
    this._worldWaveStartAt = -1;
    this._hoveredWorldLandmarkId = null;

    this._skyView = {
      enabled: false,
      yawDeg: 0,
      pitchDeg: clamp(58 * 0.44, 18, 36),
      fovXDeg: 72,
      fovYDeg: 58,
    };
    this._skyStars = [];
    this._milkyWay = [];
    this._skyline360 = [];
    this._garlandSwags360 = [];
    this._streetlamps360 = [];
    this._snowmen360 = [];
    this._villagers360 = [];
    this._skyLanterns360 = [];
    this._shootingStar360 = null;
    this._meteors360 = [];
    this._nextShootingStar360At = rand(4, 10);
    this._town360ChimneyPuffs = [];
    this._town360Popups = [];
    this._town360Notes = [];
    this._snowballs360 = [];
    this._bayBoat360 = { azDeg: 174, dir: 1, speedDegPerSec: 2.2 };
    this._chimney360Timer = 0;
    this._caroler360NoteTimer = 0;
    this._santa360 = {
      active: false,
      azDeg: 25,
      baseElDeg: 34,
      elDeg: 34,
      speedDegPerSec: 10.5,
      direction: 'ltr',
      age: 0,
      hopTimer: 0,
      dustTimer: 0,
      nextBellAt: 4.5,
      midGiftDropped: false,
      cellPx: PX,
      width: 44 * PX,
      height: 12 * PX,
      screenX: -9999,
      screenY: -9999,
      inView: false,
      relAzDeg: 0,
      relElDeg: 0,
    };
    this._santa360Dust = [];
    this._santa360Notes = [];
    this._santa360Popups = [];
    this._initSkyDomeData();

    this._nextAutoLaunchAt = 1.0;
    this._autoLaunchCount = 0;
    this._nextConfettiAt = 0;
    this._lastExplodeNotifyMs = -Infinity;

    // Reduced motion support (live reactive)
    this._reducedMotion = false;
    this._motionQuery = null;
    this._onMotionChange = null;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this._reducedMotion = Boolean(mq.matches);
      if (!this._isSnapshot) {
        this._motionQuery = mq;
        this._onMotionChange = (e) => {
          this._reducedMotion = Boolean(e.matches);
        };
        if (typeof this._motionQuery.addEventListener === 'function') {
          this._motionQuery.addEventListener('change', this._onMotionChange);
        } else if (typeof this._motionQuery.addListener === 'function') {
          this._motionQuery.addListener(this._onMotionChange);
        }
      }
    }

    this._boundLoop = this._loop.bind(this);

    if (this.canvas) {
      if (this.canvas.style) {
        this.canvas.style.imageRendering = 'pixelated';
      }
      this.resize();
    }
  }

  start() {
    if (!this.canvas || !this.ctx) return;
    if (this._running) return;

    if (this._width <= 0 || this._height <= 0) {
      this.resize();
    }

    if (!this._santa && this._nextSantaAt === null) {
      this._nextSantaAt = this._elapsed + rand(7, 13);
    }

    this._running = true;
    this._lastFrameMs = performance.now();
    this._render();
    this._rafId = requestAnimationFrame(this._boundLoop);
  }

  stop() {
    this._running = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._scheduledLaunches.length = 0;
    this._scheduledSubBursts.length = 0;
    this._chargePreview = null;
  }

  resize(explicitW = 0, explicitH = 0) {
    if (!this.canvas || !this.ctx) return;

    if (explicitW > 0 && explicitH > 0) {
      this._fixedWidth = Math.round(explicitW);
      this._fixedHeight = Math.round(explicitH);
    }

    let w;
    let h;
    if (this._fixedWidth > 0 && this._fixedHeight > 0) {
      w = Math.max(1, this._fixedWidth);
      h = Math.max(1, this._fixedHeight);
    } else {
      const rect = this.canvas.getBoundingClientRect();
      const fallbackW = typeof window !== 'undefined' ? window.innerWidth : 800;
      const fallbackH = typeof window !== 'undefined' ? window.innerHeight : 600;
      w = Math.max(1, Math.round(rect.width > 0 ? rect.width : fallbackW));
      h = Math.max(1, Math.round(rect.height > 0 ? rect.height : fallbackH));
    }

    this._width = w;
    this._height = h;
    this._cols = Math.ceil(w / PX);
    this._rows = Math.ceil(h / PX);

    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;

    this._buildSkyline();
    this._buildStars();
    this._buildBackgroundCache();

    if (this._santa) {
      const s = this._santa;
      const nextCellPx = w < 480 ? 3 : PX;
      const spriteCols = SANTA_FRAME_A[0].length;
      const spriteRows = SANTA_FRAME_A.length;
      s.cellPx = nextCellPx;
      s.width = spriteCols * nextCellPx;
      s.height = spriteRows * nextCellPx;
      const { minY, maxY } = this._getSantaBand(w, h, s.height, nextCellPx);
      s.baseY = clamp(s.baseY, minY, maxY);
      s.renderY = s.baseY;
    }

    if (!this._running) {
      this._render();
    }
  }

  _getTownGroundRow() {
    return this._height <= 500 ? this._rows - 3 : this._rows - 4;
  }

  _getTownGroundY() {
    return this._getTownGroundRow() * PX;
  }

  _getTownUnit360() {
    return this._height <= 500 ? 5 : this._width < 520 ? 6 : 8;
  }

  setMode(mode) {
    const nextMode = VALID_MODES.has(mode) ? mode : 'ambient';
    if (this._mode === nextMode) return;
    this._mode = nextMode;

    // Immediately adjust auto-launch cadence so mode transitions feel instant
    if (nextMode === 'celebration') {
      this._nextAutoLaunchAt = this._elapsed + 0.12;
      this._nextConfettiAt = this._elapsed + 0.05;
      this.triggerWorldWave();
      // Light up extra festive city windows
      for (const b of this._buildings) {
        for (const win of b.windows) {
          if (Math.random() < 0.45) {
            win.lit = true;
          }
        }
      }
    } else if (nextMode === 'countdown_final') {
      this._nextAutoLaunchAt = this._elapsed + 0.15;
    } else {
      this._nextAutoLaunchAt = this._elapsed + rand(1.4, 2.2);
    }
  }

  setOnExplode(fn) {
    this._onExplode = typeof fn === 'function' ? fn : null;
  }

  setOnSantaBell(fn) {
    this._onSantaBell = typeof fn === 'function' ? fn : null;
  }

  setOnLaunch(fn) {
    this._onLaunch = typeof fn === 'function' ? fn : null;
  }

  setOnTownInteract(fn) {
    this._onTownInteract = typeof fn === 'function' ? fn : null;
  }

  setOnGiftCatch(fn) {
    this._onGiftCatch = typeof fn === 'function' ? fn : null;
  }

  setOnSnowballHit(fn) {
    this._onSnowballHit = typeof fn === 'function' ? fn : null;
  }

  setOnLanternRead(fn) {
    this._onLanternRead = typeof fn === 'function' ? fn : null;
  }

  setOnSnowScoop(fn) {
    this._onSnowScoop = typeof fn === 'function' ? fn : null;
  }

  setOnSnowmanBuilt(fn) {
    this._onSnowmanBuilt = typeof fn === 'function' ? fn : null;
  }

  setOnSnowTreasure(fn) {
    this._onSnowTreasure = typeof fn === 'function' ? fn : null;
  }

  setHasUnclaimedAdvent(hasUnclaimed) {
    this._hasUnclaimedAdvent = Boolean(hasUnclaimed);
  }

  spawnTownFeedback(text, clientX, clientY, color = '#ffe600') {
    const clean = String(text || '').trim().toUpperCase();
    if (!clean) return;
    let lx = this._width * 0.5;
    let ly = this._height * 0.34;
    if (this.canvas && Number.isFinite(clientX) && Number.isFinite(clientY)) {
      const rect = this.canvas.getBoundingClientRect();
      lx = clientX - rect.left;
      ly = clientY - rect.top;
    }
    this._spawnTownPopup(clean, clamp(lx, 40, Math.max(40, this._width - 40)), clamp(ly, 52, Math.max(52, this._height - 32)), color);
  }

  setWeather(mode) {
    const next = VALID_WEATHERS.has(mode) ? mode : 'snow';
    if (this._weather === next) return;
    this._weather = next;
    this._windStreaks = [];
    this._windStreaks360 = [];
    if (next === 'blizzard') {
      if (this._width > 0) {
        for (let i = 0; i < (this._reducedMotion ? 8 : 22); i++) {
          this._windStreaks.push({
            x: rand(0, this._width),
            y: rand(0, this._height),
            vx: rand(260, 420),
            lenCells: randInt(4, 9),
            alpha: rand(0.18, 0.38),
          });
        }
      }
      for (let i = 0; i < (this._reducedMotion ? 12 : 28); i++) {
        this._windStreaks360.push({
          azDeg: rand(0, 360),
          elDeg: rand(3, 76),
          vAzDeg: rand(24, 42),
          vElDeg: rand(-3.5, -1.5),
          lenCells: randInt(4, 9),
          alpha: rand(0.18, 0.36),
        });
      }
    }
    if (next === 'meteor') {
      this._nextShootingStarAt = this._elapsed + 0.25;
      this._nextShootingStar360At = this._elapsed + 0.25;
    }
    if (this._width > 0 && this._height > 0) {
      this._buildSnowflakes();
    }
    this._buildSnowflakes360();
  }

  _initSnowDriftsFlat(preserveExisting = true) {
    const cols = Math.max(1, this._cols);
    if (preserveExisting && this._snowDriftCols.length > 0) {
      const prev = this._snowDriftCols;
      const next = new Array(cols);
      for (let c = 0; c < cols; c++) {
        const srcIdx = Math.min(prev.length - 1, Math.floor((c / cols) * prev.length));
        next[c] = clamp(Number.isFinite(prev[srcIdx]) ? prev[srcIdx] : 1.2, 0, 7);
      }
      this._snowDriftCols = next;
      return;
    }
    const next = new Array(cols);
    for (let c = 0; c < cols; c++) {
      // Natural scalloped starter snow dusting (0.8..2.2 cells) ready to scoop right away
      const wave =
        1.45 +
        Math.sin(c * 0.085) * 0.42 +
        Math.cos(c * 0.19 + 1.1) * 0.24 +
        Math.sin(c * 0.031 + 2.4) * 0.14;
      next[c] = clamp(wave, 0.8, 2.2);
    }
    this._snowDriftCols = next;
  }

  _initSnowDrifts360() {
    this._snowDrift360Cols = new Array(72);
    for (let b = 0; b < 72; b++) {
      const az = b * 5 + 2.5;
      if (az > 160 && az < 200) {
        // Keep South Bay water free of snowbanks
        this._snowDrift360Cols[b] = 0;
      } else {
        const wave = 1.45 + Math.sin(b * 0.48) * 0.42 + Math.cos(b * 0.95 + 0.7) * 0.24;
        this._snowDrift360Cols[b] = clamp(wave, 0.85, 2.15);
      }
    }
  }

  _depositSnowFlat(col, amount) {
    if (!this._snowDriftCols || this._snowDriftCols.length === 0) return;
    const len = this._snowDriftCols.length;
    const c = clamp(col, 0, len - 1);
    this._snowDriftCols[c] = clamp(this._snowDriftCols[c] + amount, 0, 7);
    // Gentle lateral smoothing so drifts form organic 8-bit snowbanks
    if (c > 0) {
      this._snowDriftCols[c - 1] = clamp(this._snowDriftCols[c - 1] + amount * 0.35, 0, 7);
    }
    if (c < len - 1) {
      this._snowDriftCols[c + 1] = clamp(this._snowDriftCols[c + 1] + amount * 0.35, 0, 7);
    }
  }

  _depositSnow360(azDeg, amount) {
    if (!this._snowDrift360Cols || this._snowDrift360Cols.length !== 72) return;
    const az = normalizeYaw(azDeg);
    if (az > 160 && az < 200) return;
    const bin = Math.floor(az / 5) % 72;
    this._snowDrift360Cols[bin] = clamp(this._snowDrift360Cols[bin] + amount, 0, 6);
    const prevBin = (bin + 71) % 72;
    const nextBin = (bin + 1) % 72;
    const prevAz = prevBin * 5 + 2.5;
    const nextAz = nextBin * 5 + 2.5;
    if (!(prevAz > 160 && prevAz < 200)) {
      this._snowDrift360Cols[prevBin] = clamp(this._snowDrift360Cols[prevBin] + amount * 0.3, 0, 6);
    }
    if (!(nextAz > 160 && nextAz < 200)) {
      this._snowDrift360Cols[nextBin] = clamp(this._snowDrift360Cols[nextBin] + amount * 0.3, 0, 6);
    }
  }

  _buildSnowflakes360() {
    const isBlizzard = this._weather === 'blizzard';
    const isGolden = this._weather === 'golden';
    const target = isBlizzard ? 340 : 210;
    const goldPalette = ['#ffe66d', '#fff7a8', '#ffffff', '#ffe600'];
    const layers = [
      { depth: 0.72, vMin: 3.2, vMax: 5.0, sizeChance2: 0.0, alpha: 0.62, colors: ['#b9dcff', '#9ec7f5'] },
      { depth: 1.0, vMin: 4.8, vMax: 7.4, sizeChance2: 0.14, alpha: 0.85, colors: ['#e0f6ff', '#ffffff', '#b9dcff'] },
      { depth: 1.25, vMin: 6.6, vMax: 9.8, sizeChance2: 0.42, alpha: 1.0, colors: ['#ffffff', '#e0f6ff'] },
    ];
    this._snowflakes360 = [];
    for (let i = 0; i < target; i++) {
      const layer = layers[i % 3];
      const vMult = isBlizzard ? 1.85 : 1.0;
      this._snowflakes360.push({
        azDeg: rand(0, 360),
        elDeg: rand(1, 86),
        depth: layer.depth,
        vElDeg: rand(layer.vMin, layer.vMax) * vMult,
        swayAzAmp: isBlizzard ? rand(1.2, 2.8) : rand(0.9, 2.2),
        swayFreq: rand(0.8, 1.8),
        phase: rand(0, Math.PI * 2),
        size: isGolden
          ? Math.random() < (layer.depth > 1.1 ? 0.48 : 0.22) ? 2 : 1
          : Math.random() < layer.sizeChance2 ? 2 : 1,
        alpha: layer.alpha,
        color: isGolden ? pick(goldPalette) : pick(layer.colors),
      });
    }
  }

  _spawnSnowSpray(lx, ly, count = 8, isSky3D = false, skyOrigin = null) {
    const sprayColors =
      this._weather === 'golden'
        ? ['#fff7d4', '#ffe66d', '#ffffff', '#ffe600']
        : ['#ffffff', '#e0f6ff', '#cde9ff', '#b5feff'];
    const safeCount = this._reducedMotion ? Math.max(3, Math.floor(count * 0.5)) : count;
    this._reserveParticles(safeCount, 1);
    const pStartIdx = this._particles.length;
    for (let i = 0; i < safeCount; i++) {
      const a = -Math.PI * 0.5 + rand(-1.05, 1.05);
      const sp = rand(48, 138);
      const col = pick(sprayColors);
      this._particles.push({
        x: lx + rand(-PX * 2, PX * 2),
        y: ly + rand(-PX, PX),
        prevX: lx,
        prevY: ly,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 24,
        color: col,
        light: '#ffffff',
        dark: this._weather === 'golden' ? '#d9a938' : '#8db4e8',
        age: 0,
        life: rand(0.28, 0.58),
        gravity: 230,
        drag: 1.8,
        size: i % 3 === 0 ? 2 : 1,
        twinkle: false,
        trail: false,
      });
    }
    if (isSky3D && skyOrigin) {
      this._pinParticlesToSky(pStartIdx, skyOrigin.az, skyOrigin.el);
    }
  }

  _placeBuiltSnowmanFlat(lx, ly) {
    const groundY = this._getTownGroundY();
    const maxBuilt = clamp(Math.floor(this._width / 260), 4, 12);
    let sx = snap(clamp(lx, PX * 8, Math.max(PX * 10, this._width - PX * 8)));
    // Gently nudge away if landing right on top of another built snowman
    for (let attempt = 0; attempt < 3; attempt++) {
      const crowded = this._builtSnowmen.some((o) => Math.abs(o.x - sx) < PX * 9);
      if (!crowded) break;
      const offset = (attempt % 2 === 0 ? 1 : -1) * PX * (10 + attempt * 4);
      sx = snap(clamp(sx + offset, PX * 8, Math.max(PX * 10, this._width - PX * 8)));
    }
    const hatChoices = ['santa', 'top', 'beanie', 'elf'];
    const sm = {
      id: `built-sm-${this._nextBuiltSnowmanId++}`,
      x: sx,
      xNorm: sx / Math.max(1, this._width),
      y: groundY,
      hatStyle: pick(hatChoices),
      scarfColor: pick(HOLIDAY_LIGHT_COLORS),
      hopTimer: 0.65,
      buildPopTimer: 0.65,
      isPlayerBuilt: true,
    };
    this._builtSnowmen.push(sm);
    if (this._builtSnowmen.length > maxBuilt) {
      this._builtSnowmen.shift();
    }
    this._spawnSnowSpray(sx, groundY - PX * 4, 14, false, null);
    this._spawnTownBurst(sx, groundY - PX * 8, ['#ffffff', '#00f5ff', '#ffe600', '#ff3b7f'], 14);
    this._spawnTownPopup('⛄ SNOWMAN BUILT! +8★', sx, groundY - PX * 17, '#00f5ff');
    if (this._onSnowmanBuilt) {
      try {
        this._onSnowmanBuilt({ lx: sx, ly: groundY - PX * 6, count: this._builtSnowmen.length });
      } catch {
        // Keep canvas resilient if listener throws
      }
    }
    return sm;
  }

  _placeBuiltSnowman360(azDeg, lx, ly) {
    let az = normalizeYaw(azDeg);
    if (az > 159 && az < 201) {
      az = az <= 180 ? 158 : 202;
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const crowded = this._builtSnowmen360.some((o) => Math.abs(shortestDelta(o.azDeg, az)) < 5.5);
      if (!crowded) break;
      const cand = normalizeYaw(az + (attempt % 2 === 0 ? 6.5 : -6.5));
      if (!(cand > 159 && cand < 201)) az = cand;
    }
    const hatChoices = ['santa', 'top', 'beanie', 'elf'];
    const sm = {
      id: `built-sm360-${this._nextBuiltSnowmanId++}`,
      azDeg: az,
      hatStyle: pick(hatChoices),
      scarfColor: pick(HOLIDAY_LIGHT_COLORS),
      hopTimer: 0.65,
      buildPopTimer: 0.65,
      isPlayerBuilt: true,
    };
    this._builtSnowmen360.push(sm);
    if (this._builtSnowmen360.length > 12) {
      this._builtSnowmen360.shift();
    }
    this._spawnTownBurst360(az, 4, ['#ffffff', '#00f5ff', '#ffe600', '#ff3b7f'], 16);
    this._spawnTownPopup360('⛄ SNOWMAN BUILT! +8★', az, 14, '#00f5ff');
    if (this._onSnowmanBuilt) {
      try {
        this._onSnowmanBuilt({ lx, ly, count: this._builtSnowmen360.length });
      } catch {
        // Keep canvas resilient if listener throws
      }
    }
    return sm;
  }

  isSnowBandHit(lx, ly) {
    if (!Number.isFinite(lx) || !Number.isFinite(ly) || this._width <= 0 || this._height <= 0) {
      return false;
    }
    const sv = this._getActiveHorizonView();
    const hy = this._skyView.enabled ? snap(this._projectSky(sv.yawDeg, 0).sy) : this._getTownGroundY();
    if (ly < hy - 8 * PX - 22 || ly > this._height + 6) return false;
    // Preserve unclaimed Advent gift pile clicks under NE Christmas Tree
    if (this._hasUnclaimedAdvent) {
      const tp = this._projectHorizon(42, 0);
      const U = this._getTownUnit360();
      if (Math.abs(tp.dAz) <= sv.fovXDeg * 0.65 && Math.abs(lx - tp.sx) <= 8 * U + 10 && ly >= hy - 12 * U - 10) {
        return false;
      }
    }
    const az = this._unprojectHorizonAz(lx);
    if (az > 160 && az < 200) return false;
    const bin = Math.floor(az / 5) % 72;
    let maxH = 0;
    for (let off = -1; off <= 1; off++) {
      const b = (bin + off + 72) % 72;
      const h = this._snowDrift360Cols[b] || 0;
      if (h > maxH) maxH = h;
    }
    if (maxH < 0.6) return false;
    return ly >= hy - maxH * PX - 22 && ly <= this._height + 6;
  }

  handleSnowDrag(lx, ly) {
    if (!Number.isFinite(lx) || !Number.isFinite(ly) || this._width <= 0 || this._height <= 0) {
      return { scooped: 0, builtSnowman: false, foundTreasure: false };
    }

    let scoopedRaw = 0;
    let maxPrevH = 0;
    let builtSnowman = false;
    let foundTreasure = false;
    const sv = this._getActiveHorizonView();
    const hy = this._skyView.enabled ? snap(this._projectSky(sv.yawDeg, 0).sy) : this._getTownGroundY();
    if (ly < hy - 12 * PX - 24 || ly > this._height + 16) {
      return { scooped: 0, builtSnowman: false, foundTreasure: false };
    }
    const skyAz = this._unprojectHorizonAz(lx);
    if (skyAz > 160 && skyAz < 200) {
      return { scooped: 0, builtSnowman: false, foundTreasure: false };
    }
    const bin0 = Math.floor(skyAz / 5) % 72;
    for (let off = -1; off <= 1; off++) {
      const b = (bin0 + off + 72) % 72;
      const bAz = b * 5 + 2.5;
      if (bAz > 160 && bAz < 200) continue;
      const prevH = this._snowDrift360Cols[b] || 0;
      if (prevH < 0.12) continue;
      if (prevH > maxPrevH) maxPrevH = prevH;
      const falloff = off === 0 ? 1.0 : 0.65;
      const take = Math.min(prevH, 1.05 * falloff + 0.25);
      this._snowDrift360Cols[b] = Math.max(0, prevH - take);
      scoopedRaw += take;
    }
    const sprayY = hy - Math.max(PX, maxPrevH * PX * 0.6);

    if (scoopedRaw <= 0.05) {
      return { scooped: 0, builtSnowman: false, foundTreasure: false };
    }

    const scoopedUnits = clamp(scoopedRaw * 1.15, 0.8, 3.2);

    // Flying crisp pixel snow spray particles
    if (this._skyView.enabled) {
      this._spawnSnowSpray(lx, sprayY, 7, true, { az: skyAz, el: 1.8 });
    } else {
      this._spawnSnowSpray(lx, sprayY, 7, false, null);
    }

    // Throttled onSnowScoop callback (immediate on first scoop, then every ~130ms while dragging)
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._pendingScoopAmount += Math.max(1, Math.round(scoopedUnits));
    if (nowMs - this._lastScoopCallbackMs >= 130) {
      const emitAmount = this._pendingScoopAmount;
      this._pendingScoopAmount = 0;
      this._lastScoopCallbackMs = nowMs;
      if (this._onSnowScoop) {
        try {
          this._onSnowScoop({ amount: emitAmount, lx, ly });
        } catch {
          // Keep canvas resilient if listener throws
        }
      }
    }

    // ~14% chance on deep drifts (>= 3 cells) to pop out a gleaming buried gold star!
    if (maxPrevH >= 3.0 && this._elapsed - this._lastTreasureAt >= 1.1 && Math.random() < 0.14) {
      foundTreasure = true;
      this._lastTreasureAt = this._elapsed;
      this._spawnTownBurst360(skyAz, 5, ['#ffe600', '#fff7a8', '#ffffff', '#ff9d00'], 16);
      this._spawnTownPopup360('★ BURIED STAR! +5★', skyAz, 13, '#ffe600');
      if (this._onSnowTreasure) {
        try {
          this._onSnowTreasure({ lx, ly });
        } catch {
          // Keep canvas resilient if listener throws
        }
      }
    }

    // Accumulate scoop meter & auto-build a Player-Built 8-Bit Snowman every 10 scooped units!
    this._snowScoopMeter += scoopedUnits;
    if (this._snowScoopMeter >= 10) {
      this._snowScoopMeter -= 10;
      builtSnowman = true;
      this._placeBuiltSnowman360(skyAz, lx, ly);
    }

    return { scooped: scoopedUnits, builtSnowman, foundTreasure };
  }

  triggerSnowPlowSweep() {
    let totalCleared = 0;
    for (let b = 0; b < this._snowDrift360Cols.length; b++) {
      totalCleared += this._snowDrift360Cols[b] || 0;
      this._snowDrift360Cols[b] = 0;
    }
    const sv = this._getActiveHorizonView();
    const bursts = this._reducedMotion ? 6 : 12;
    for (let i = 0; i < bursts; i++) {
      const frac = (i + 0.5) / bursts;
      const az = normalizeYaw(sv.yawDeg + (frac - 0.5) * sv.fovXDeg * 0.9);
      if (az > 160 && az < 200) continue;
      this._spawnTownBurst360(az, 2.2, ['#ffffff', '#cde9ff', '#00f5ff', '#ffe600'], 6);
    }
    this._spawnTownPopup360('SNOW PLOW SWEEP!', sv.yawDeg, 16, '#00f5ff');
    return { clearedCells: Math.round(totalCleared) };
  }

  getSnowStatus() {
    let sum = 0;
    let landBins = 0;
    for (let b = 0; b < this._snowDrift360Cols.length; b++) {
      const az = b * 5 + 2.5;
      if (az > 160 && az < 200) continue;
      landBins++;
      sum += this._snowDrift360Cols[b] || 0;
    }
    const avg = landBins > 0 ? sum / landBins : 0;
    return {
      depthPct: clamp(Math.round((avg / 6) * 100), 0, 100),
      piledCells: Math.round(sum),
      builtSnowmenCount: this._builtSnowmen360.length,
    };
  }

  handleClick(lx, ly) {
    if (!this.canvas || !Number.isFinite(lx) || !Number.isFinite(ly)) return false;
    const rect = this.canvas.getBoundingClientRect();
    const clientX = rect.left + lx;
    const clientY = rect.top + ly;
    if (this.clickFallingGift(clientX, clientY)) return true;
    if (this.clickSanta(clientX, clientY)) return true;
    if (this.clickWishLantern(clientX, clientY)) return true;
    if (this.clickTownProp(clientX, clientY)) return true;
    if (this.isSnowBandHit(lx, ly)) {
      const res = this.handleSnowDrag(lx, ly);
      return Boolean(res && res.scooped > 0);
    }
    return false;
  }

  setTownUpgrades({ cocoaStand, iceRink, pixelTrain } = {}) {
    if (cocoaStand !== undefined) this._townUpgrades.cocoaStand = Boolean(cocoaStand);
    if (iceRink !== undefined) this._townUpgrades.iceRink = Boolean(iceRink);
    if (pixelTrain !== undefined) {
      const wasOn = this._townUpgrades.pixelTrain;
      this._townUpgrades.pixelTrain = Boolean(pixelTrain);
      if (this._townUpgrades.pixelTrain && !wasOn && this._width > 0) {
        this._trainX = Math.max(PX * 10, this._width * 0.18);
      }
    }
    this._syncUpgradeProps();
  }

  setUnlockedHats(hats) {
    const next = new Set(
      Array.isArray(hats)
        ? hats.filter((h) => h === 'crown' || h === 'elf' || h === 'santa' || h === 'beanie' || h === 'top')
        : []
    );
    this._unlockedHats = next;
    this._applyUnlockedHatsToVillagers();
  }

  _applyUnlockedHatsToVillagers() {
    const bonusHats = [];
    if (this._unlockedHats.has('crown')) bonusHats.push('crown');
    if (this._unlockedHats.has('elf')) bonusHats.push('elf');

    const assign = (list) => {
      list.forEach((v, idx) => {
        if (v.isCustom) return;
        if (!v.baseHatStyle) v.baseHatStyle = v.hatStyle;
        if (bonusHats.length === 0) {
          v.hatStyle = v.baseHatStyle;
        } else if (idx % 3 === 1) {
          v.hatStyle = bonusHats[Math.floor(idx / 3) % bonusHats.length];
        } else {
          v.hatStyle = v.baseHatStyle;
        }
      });
    };
    assign(this._villagers);
    assign(this._villagers360);
  }

  setCustomVillager({ enabled = false, name = 'VIP', greeting = 'HAPPY 2027!', coat = '#ff3b7f', hat = 'santa' } = {}) {
    const safeName = String(name || 'VIP').trim().slice(0, 12).toUpperCase() || 'VIP';
    const safeGreeting = String(greeting || 'HAPPY 2027!').trim().slice(0, 26).toUpperCase() || 'HAPPY 2027!';
    const safeCoat = typeof coat === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(coat.trim()) ? coat.trim() : '#ff3b7f';
    const safeHat = hat === 'crown' || hat === 'elf' || hat === 'beanie' || hat === 'top' || hat === 'santa' ? hat : 'santa';

    this._customVillagerConfig = {
      enabled: Boolean(enabled),
      name: safeName,
      greeting: safeGreeting,
      coat: safeCoat,
      hat: safeHat,
    };
    this._syncCustomVillager(true);
  }

  _syncCustomVillager(announce = false) {
    const cfg = this._customVillagerConfig;
    const prevFlatIdx = this._villagers.findIndex((v) => v.isCustom);
    const prev360Idx = this._villagers360.findIndex((v) => v.isCustom);

    if (!cfg.enabled) {
      if (prevFlatIdx !== -1) this._villagers.splice(prevFlatIdx, 1);
      if (prev360Idx !== -1) this._villagers360.splice(prev360Idx, 1);
      return;
    }

    const line = `${cfg.name}: ${cfg.greeting}`;
    if (prevFlatIdx !== -1) {
      const v = this._villagers[prevFlatIdx];
      v.coat = cfg.coat;
      v.hatStyle = cfg.hat;
      v.customName = cfg.name;
      v.customGreeting = cfg.greeting;
      v.scarf = '#ffe600';
      if (announce) this._giveVillagerBubble(v, line);
    } else if (this._width > 0) {
      const vip = {
        x: this._width * 0.48,
        dir: 1,
        speed: 22,
        coat: cfg.coat,
        scarf: '#ffe600',
        hatStyle: cfg.hat,
        isCaroler: false,
        isCustom: true,
        customName: cfg.name,
        customGreeting: cfg.greeting,
        phase: 0.4,
        jumpY: 0,
        waveArms: false,
        bubble: null,
        lastBubbleText: null,
      };
      this._villagers.push(vip);
      if (announce) this._giveVillagerBubble(vip, line);
    }

    if (prev360Idx !== -1) {
      const v3 = this._villagers360[prev360Idx];
      v3.coat = cfg.coat;
      v3.hatStyle = cfg.hat;
      v3.customName = cfg.name;
      v3.customGreeting = cfg.greeting;
      v3.scarf = '#ffe600';
      if (announce) this._giveVillagerBubble(v3, line);
    } else {
      const vip3 = {
        azDeg: normalizeYaw(this._skyView.enabled ? this._skyView.yawDeg : this._flatYawDeg + 6),
        dir: 1,
        speedDeg: 1.9,
        coat: cfg.coat,
        scarf: '#ffe600',
        hatStyle: cfg.hat,
        isCaroler: false,
        isCustom: true,
        customName: cfg.name,
        customGreeting: cfg.greeting,
        phase: 0.4,
        jumpY: 0,
        waveArms: false,
        bubble: null,
        lastBubbleText: null,
      };
      this._villagers360.push(vip3);
      if (announce) this._giveVillagerBubble(vip3, line);
    }
  }

  setWishLanterns(lanterns) {
    const clean = Array.isArray(lanterns)
      ? lanterns
          .filter((l) => l && typeof l.wish === 'string' && l.wish.trim().length > 0)
          .slice(-40)
          .map((l, idx) => ({
            id: l.id ?? `wl-${idx}-${Date.now()}`,
            name: String(l.name || 'STARGAZER').trim().slice(0, 14).toUpperCase(),
            wish: String(l.wish).trim().slice(0, 48),
            colorIdx: Number.isInteger(l.colorIdx) ? Math.abs(l.colorIdx) % LANTERN_COLORS.length : idx % LANTERN_COLORS.length,
          }))
      : [];
    this._wishLanternData = clean;
    this._rebuildFlatWishLanterns();
    this._attachWishDataToSky360Lanterns();
  }

  addWishLantern(lantern) {
    if (!lantern || typeof lantern.wish !== 'string' || !lantern.wish.trim()) return;
    const item = {
      id: lantern.id ?? `wl-local-${this._nextWishLanternId++}-${Date.now()}`,
      name: String(lantern.name || 'STARGAZER').trim().slice(0, 14).toUpperCase(),
      wish: String(lantern.wish).trim().slice(0, 48),
      colorIdx: Number.isInteger(lantern.colorIdx)
        ? Math.abs(lantern.colorIdx) % LANTERN_COLORS.length
        : Math.floor(Math.random() * LANTERN_COLORS.length),
    };
    const existingIdx = this._wishLanternData.findIndex((l) => l.id === item.id);
    if (existingIdx !== -1) {
      this._wishLanternData[existingIdx] = item;
    } else {
      this._wishLanternData.push(item);
      if (this._wishLanternData.length > 40) this._wishLanternData.shift();
    }

    // Spawn rising prominently in flat mode right away
    const maxY = Math.max(PX * 16, this._skylineTopPx > 0 ? this._skylineTopPx - PX * 8 : this._height * 0.52);
    const flatEntry = {
      wishData: item,
      x: this._width > 0 ? clamp(this._width * 0.5 + rand(-PX * 18, PX * 18), PX * 10, this._width - PX * 10) : 200,
      y: this._height > 0 ? Math.min(this._height * 0.68, maxY + PX * 2) : 300,
      vy: rand(14, 22),
      swayAmp: rand(10, 20),
      swayFreq: rand(0.65, 1.15),
      phase: rand(0, Math.PI * 2),
      color: LANTERN_COLORS[item.colorIdx],
      glowUntil: this._elapsed + 3.2,
      renderX: 0,
      renderY: 0,
    };
    flatEntry.renderX = flatEntry.x;
    flatEntry.renderY = flatEntry.y;
    this._wishLanternsFlat.push(flatEntry);
    if (this._wishLanternsFlat.length > 14) this._wishLanternsFlat.shift();

    // Attach to a prominent nearby 360° lantern
    if (this._skyLanterns360.length > 0) {
      const target = this._skyLanterns360[this._wishLanternData.length % this._skyLanterns360.length];
      target.azDeg = normalizeYaw(this._skyView.yawDeg + rand(-18, 18));
      target.elDeg = clamp(this._skyView.pitchDeg - 4, 12, 42);
      target.color = LANTERN_COLORS[item.colorIdx];
      target.wishData = item;
      target.glowUntil = this._elapsed + 3.2;
      target.size = 2;
    }
  }

  _rebuildFlatWishLanterns() {
    this._wishLanternsFlat = [];
    if (this._wishLanternData.length === 0) return;
    const count = Math.min(14, this._wishLanternData.length);
    const w = this._width > 0 ? this._width : 800;
    const maxY = Math.max(PX * 16, this._skylineTopPx > 0 ? this._skylineTopPx - PX * 8 : (this._height || 600) * 0.56);
    const minY = PX * 12;
    for (let i = 0; i < count; i++) {
      const data = this._wishLanternData[this._wishLanternData.length - count + i];
      const frac = (i + 0.5) / count;
      const baseX = clamp(frac * w + rand(-w * 0.04, w * 0.04), PX * 10, Math.max(PX * 12, w - PX * 10));
      const baseY = rand(minY, Math.max(minY + PX * 4, maxY));
      this._wishLanternsFlat.push({
        wishData: data,
        x: baseX,
        y: baseY,
        vy: rand(8, 16),
        swayAmp: rand(8, 18),
        swayFreq: rand(0.55, 1.05),
        phase: rand(0, Math.PI * 2),
        color: LANTERN_COLORS[data.colorIdx % LANTERN_COLORS.length],
        glowUntil: -1,
        renderX: baseX,
        renderY: baseY,
      });
    }
  }

  _attachWishDataToSky360Lanterns() {
    if (!this._skyLanterns360 || this._skyLanterns360.length === 0) return;
    if (this._wishLanternData.length === 0) {
      for (const ln of this._skyLanterns360) ln.wishData = null;
      return;
    }
    for (let i = 0; i < this._skyLanterns360.length; i++) {
      const ln = this._skyLanterns360[i];
      if (i < Math.min(20, this._wishLanternData.length * 2)) {
        const d = this._wishLanternData[i % this._wishLanternData.length];
        ln.wishData = d;
        ln.color = LANTERN_COLORS[d.colorIdx % LANTERN_COLORS.length];
      } else {
        ln.wishData = null;
      }
    }
  }

  _findWishLanternAt(lx, ly) {
    const halfBox = 24; // >= 48x48px touch hitbox
    if (this._skyView.enabled) {
      const sv = this._skyView;
      const t = this._elapsed;
      const swayMult = this._reducedMotion ? 0.25 : 1;
      for (let i = this._skyLanterns360.length - 1; i >= 0; i--) {
        const ln = this._skyLanterns360[i];
        if (!ln.wishData) continue;
        const az = normalizeYaw(ln.azDeg + Math.sin(t * ln.swayFreq + ln.phase) * ln.swayAmp * swayMult);
        const p = this._projectSky(az, ln.elDeg);
        if (Math.abs(p.dAz) > sv.fovXDeg * 0.58 || Math.abs(p.relEl) > sv.fovYDeg * 0.58) continue;
        const cx = p.sx + ln.size * PX * 0.5;
        const cy = p.sy + (ln.size + 1) * PX * 0.5;
        if (lx >= cx - halfBox && lx <= cx + halfBox && ly >= cy - halfBox && ly <= cy + halfBox) {
          return { isSky3D: true, ref: ln, cx, cy, az, el: ln.elDeg };
        }
      }
      return null;
    }

    for (let i = this._wishLanternsFlat.length - 1; i >= 0; i--) {
      const ln = this._wishLanternsFlat[i];
      const cx = ln.renderX + PX * 1.5;
      const cy = ln.renderY + PX * 2;
      if (lx >= cx - halfBox && lx <= cx + halfBox && ly >= cy - halfBox && ly <= cy + halfBox) {
        return { isSky3D: false, ref: ln, cx, cy };
      }
    }
    return null;
  }

  hitTestWishLantern(clientX, clientY) {
    if (!this.canvas || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const rect = this.canvas.getBoundingClientRect();
    return this._findWishLanternAt(clientX - rect.left, clientY - rect.top) !== null;
  }

  clickWishLantern(clientX, clientY) {
    if (!this.canvas || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const rect = this.canvas.getBoundingClientRect();
    const hit = this._findWishLanternAt(clientX - rect.left, clientY - rect.top);
    if (!hit || !hit.ref || !hit.ref.wishData) return false;

    const lantern = hit.ref.wishData;
    hit.ref.glowUntil = this._elapsed + 5.5;
    if (hit.isSky3D) {
      this._spawnTownBurst360(hit.az, hit.el, ['#ffe600', '#fff7a8', '#ff9d00', '#ffffff'], 14);
      this._activeWishBubble = {
        lantern,
        isSky3D: true,
        az: hit.az,
        el: hit.el,
        x: hit.cx,
        y: hit.cy,
        age: 0,
        life: 5.5,
      };
    } else {
      this._spawnTownBurst(hit.cx, hit.cy, ['#ffe600', '#fff7a8', '#ff9d00', '#ffffff'], 14);
      this._activeWishBubble = {
        lantern,
        isSky3D: false,
        ref: hit.ref,
        x: hit.cx,
        y: hit.cy,
        age: 0,
        life: 5.5,
      };
    }

    if (this._onLanternRead) {
      try {
        this._onLanternRead(lantern);
      } catch {
        // Keep canvas resilient if listener throws
      }
    }
    return true;
  }

  _spawnParachuteGifts(originFlat, originSky, count = 1) {
    const giftPalettes = [
      { box: '#ff3b7f', rib: '#ffe600', stripe: '#ff3b7f' },
      { box: '#00f5ff', rib: '#ff3b7f', stripe: '#00b8cc' },
      { box: '#39ff14', rib: '#ff2e55', stripe: '#178a42' },
      { box: '#c85cff', rib: '#ffe600', stripe: '#c85cff' },
      { box: '#ffe600', rib: '#ff2e55', stripe: '#ff7a00' },
    ];
    for (let i = 0; i < count; i++) {
      const pal = pick(giftPalettes);
      const spread = count === 1 ? 0 : (i - (count - 1) / 2);
      if (originSky) {
        const startAz = normalizeYaw(originSky.az + spread * 4.2 + rand(-1.5, 1.5));
        const startEl = clamp(originSky.el - rand(1.5, 3.5), 14, 66);
        const proj = this._projectSky(startAz, startEl);
        this._fallingGifts.push({
          id: this._nextGiftId++,
          isSky3D: true,
          az: startAz,
          startAz,
          el: startEl,
          vElDeg: rand(3.2, 4.8),
          swayAmpDeg: rand(1.6, 3.1),
          swayFreq: rand(1.4, 2.3),
          phase: rand(0, Math.PI * 2),
          color: pal.box,
          ribbon: pal.rib,
          stripeColor: pal.stripe,
          age: 0,
          renderX: proj.sx,
          renderY: proj.sy,
        });
      } else if (originFlat) {
        const startX = clamp(
          originFlat.x + spread * PX * 8 + rand(-PX * 3, PX * 3),
          PX * 10,
          Math.max(PX * 12, this._width - PX * 10)
        );
        const startY = originFlat.y + rand(0, PX * 3);
        this._fallingGifts.push({
          id: this._nextGiftId++,
          isSky3D: false,
          x: startX,
          startX,
          y: startY,
          vy: rand(38, 55),
          swayAmp: rand(14, 26),
          swayFreq: rand(1.5, 2.5),
          phase: rand(0, Math.PI * 2),
          color: pal.box,
          ribbon: pal.rib,
          stripeColor: pal.stripe,
          age: 0,
          renderX: startX,
          renderY: startY,
        });
      }
    }
    if (this._fallingGifts.length > 16) {
      this._fallingGifts.splice(0, this._fallingGifts.length - 16);
    }
  }

  _findFallingGiftAt(lx, ly) {
    const halfW = Math.max(24, PX * 6); // >= 48x48px touch hitbox
    const halfH = Math.max(24, PX * 7);
    for (let i = this._fallingGifts.length - 1; i >= 0; i--) {
      const g = this._fallingGifts[i];
      if (Boolean(g.isSky3D) !== this._skyView.enabled) continue;
      if (
        lx >= g.renderX - halfW &&
        lx <= g.renderX + halfW &&
        ly >= g.renderY - halfH - PX * 2 &&
        ly <= g.renderY + halfH
      ) {
        return { index: i, gift: g };
      }
    }
    return null;
  }

  hitTestFallingGift(clientX, clientY) {
    if (!this.canvas || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const rect = this.canvas.getBoundingClientRect();
    return this._findFallingGiftAt(clientX - rect.left, clientY - rect.top) !== null;
  }

  clickFallingGift(clientX, clientY) {
    if (!this.canvas || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const rect = this.canvas.getBoundingClientRect();
    const hit = this._findFallingGiftAt(clientX - rect.left, clientY - rect.top);
    if (!hit) return false;

    const { index, gift } = hit;
    this._fallingGifts.splice(index, 1);

    // Colorful confetti celebration burst + crisp floating popup
    if (gift.isSky3D) {
      this._spawnTownBurst360(gift.az, gift.el, HOLIDAY_LIGHT_COLORS, 20);
    } else {
      this._spawnTownBurst(gift.renderX, gift.renderY, HOLIDAY_LIGHT_COLORS, 20);
    }
    for (let i = 0; i < (this._reducedMotion ? 5 : 10); i++) {
      const pal = pick(PALETTE);
      this._confetti.push({
        x: gift.renderX + rand(-PX * 4, PX * 4),
        y: gift.renderY + rand(-PX * 4, PX * 2),
        vy: rand(35, 85),
        swayAmp: rand(12, 24),
        swayFreq: rand(2.5, 4.5),
        phase: rand(0, Math.PI * 2),
        color: pal.main,
        light: pal.light,
        age: 0,
      });
    }
    this._spawnTownPopup('CAUGHT! +15★', gift.renderX, gift.renderY - PX * 4, '#ffe600');

    if (this._onGiftCatch) {
      try {
        this._onGiftCatch({ x: rect.left + gift.renderX, y: rect.top + gift.renderY });
      } catch {
        // Keep canvas resilient if listener throws
      }
    }
    return true;
  }

  launchRemoteFirework({ xNorm = 0.5, yNorm = 0.25, pattern = 'random', scale = 1 } = {}) {
    if (!this.canvas || this._width <= 0 || this._height <= 0) return;
    const safeXNorm = clamp(Number.isFinite(xNorm) ? xNorm : 0.5, 0.05, 0.95);
    const safeYNorm = clamp(Number.isFinite(yNorm) ? yNorm : 0.25, 0.08, 0.65);
    const safePattern = VALID_PATTERNS.has(pattern) ? pattern : 'random';
    const rawScale = clamp(Number.isFinite(scale) ? scale : 1, 1, MAX_SCALE);
    // Keep remote visitor fireworks gentle & distant (0.78..1.05) with zero SFX
    const remoteScale = 0.78 + ((rawScale - 1) / (MAX_SCALE - 1)) * (1.05 - 0.78);

    if (this._skyView.enabled) {
      const sv = this._skyView;
      const targetAz = normalizeYaw(sv.yawDeg + (safeXNorm - 0.5) * sv.fovXDeg * 0.92);
      const targetEl = clamp(sv.pitchDeg + (0.45 - safeYNorm) * sv.fovYDeg * 0.85, 14, 72);
      this._spawnSkyRocket(targetAz, targetEl, safePattern, false, remoteScale, { isRemote: true });
    } else {
      const tx = clamp(safeXNorm * this._width, PX * 8, Math.max(PX * 10, this._width - PX * 8));
      const maxY = Math.max(PX * 14, this._skylineTopPx - PX * 6);
      const ty = clamp(safeYNorm * this._height, PX * 10, maxY);
      this._spawnRocket(tx, ty, safePattern, false, remoteScale, null, { isRemote: true });
    }
  }

  setMusicPlaying(playing) {
    this._musicPlaying = Boolean(playing);
  }

  setCountdownInfo({ remainingMs = Infinity, isCelebration = false } = {}) {
    this._countdownRemainingMs = Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : Infinity;
    this._isCelebration = Boolean(isCelebration);
  }

  _pickVillagerBubbleText(villager) {
    if (villager && villager.isCustom) {
      return `${villager.customName || 'VIP'}: ${villager.customGreeting || 'HAPPY 2027!'}`;
    }
    let pool;
    if (this._isCelebration && Math.random() < 0.7) {
      pool = VILLAGER_BUBBLES_NY;
    } else if (villager && villager.isCaroler && this._musicPlaying && Math.random() < 0.55) {
      pool = VILLAGER_BUBBLES_MUSIC;
    } else {
      pool = Math.random() < 0.5 ? VILLAGER_BUBBLES_XMAS : VILLAGER_BUBBLES_NY;
    }
    if (villager && villager.lastBubbleText && pool.length > 1) {
      const filtered = pool.filter((t) => t !== villager.lastBubbleText);
      return pick(filtered);
    }
    return pick(pool);
  }

  _giveVillagerBubble(villager, customText = null) {
    if (!villager) return;
    const text = customText || this._pickVillagerBubbleText(villager);
    villager.bubble = {
      text: String(text).toUpperCase(),
      age: 0,
      life: rand(3.5, 4.8),
    };
    villager.lastBubbleText = villager.bubble.text;
  }

  _spawnTownPopup360(text, azDeg, elDeg, color = '#ffe600') {
    this._town360Popups.push({
      text: String(text || '').toUpperCase(),
      az: normalizeYaw(azDeg),
      el: elDeg,
      vEl: 4.5,
      color,
      age: 0,
      life: 1.5,
    });
    if (this._town360Popups.length > 10) this._town360Popups.shift();
  }

  _spawnTownNotes360(azDeg, elDeg, count = 3) {
    for (let i = 0; i < count; i++) {
      this._town360Notes.push({
        az: normalizeYaw(azDeg + rand(-1.8, 1.8)),
        el: elDeg + rand(0.5, 2.0),
        vAz: rand(-1.6, 1.6),
        vEl: rand(2.5, 4.5),
        color: pick(HOLIDAY_LIGHT_COLORS),
        age: 0,
        life: rand(1.0, 1.5),
      });
    }
    if (this._town360Notes.length > 28) {
      this._town360Notes.splice(0, this._town360Notes.length - 28);
    }
  }

  _spawnTownBurst360(azDeg, elDeg, colors, count = 14) {
    const proj = this._projectHorizon(azDeg, elDeg);
    this._reserveParticles(count, 1);
    const pStartIdx = this._particles.length;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand(-0.25, 0.25);
      const speed = rand(40, 125);
      const col = pick(colors);
      this._particles.push({
        x: proj.sx,
        y: proj.sy,
        prevX: proj.sx,
        prevY: proj.sy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 22,
        color: col,
        light: '#ffffff',
        dark: col,
        age: 0,
        life: rand(0.38, 0.78),
        gravity: 115,
        drag: 2.2,
        size: i % 3 === 0 ? 2 : 1,
        twinkle: true,
        trail: false,
      });
    }
    if (this._skyView.enabled) {
      this._pinParticlesToSky(pStartIdx, azDeg, elDeg);
    }
  }

  clearTownHover() {
    this._hoveredWorldLandmarkId = null;
  }

  hitTestTownProp(clientX, clientY) {
    if (!this.canvas) {
      this._hoveredWorldLandmarkId = null;
      return false;
    }
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const hit = this._findSky360PropAt(lx, ly);
    this._hoveredWorldLandmarkId = hit && hit.type === 'world_landmark' ? hit.id : null;
    return hit !== null;
  }

  _findTownPropAt(lx, ly) {
    const pad = 10;
    const groundY = this._getTownGroundY();
    const maxPropBottomY = groundY - PX;
    // 0. Unclaimed Advent gift pile & [!] badge under the Christmas Tree always wins over carolers
    if (this._hasUnclaimedAdvent) {
      const treeProp = this._townProps.find((p) => p.type === 'tree');
      if (
        treeProp &&
        lx >= treeProp.x - pad &&
        lx <= treeProp.x + treeProp.w + pad &&
        ly >= treeProp.groundY - Math.max(PX * 16, treeProp.h * 0.36) &&
        ly <= treeProp.groundY + PX * 4
      ) {
        return treeProp;
      }
    }
    // Leave the bottom snowy sidewalk & snowbank band strictly clear for shoveling
    if (ly > maxPropBottomY) {
      return null;
    }
    // Check live patrolling villagers & carolers next so they remain easy to click near the tree
    for (let i = this._villagers.length - 1; i >= 0; i--) {
      const v = this._villagers[i];
      const vx = v.x;
      const vy = groundY - PX * 11 - (v.jumpY || 0);
      if (lx >= vx - PX * 6 && lx <= vx + PX * 6 && ly >= vy - PX * 2 && ly <= maxPropBottomY) {
        return { type: 'villager', ref: v, cx: vx + PX * 0.5, cy: vy };
      }
    }
    // Check player-built snowmen so tapping one makes it cheer & toss a snowball
    for (let i = this._builtSnowmen.length - 1; i >= 0; i--) {
      const sm = this._builtSnowmen[i];
      if (lx >= sm.x - PX * 6 - pad && lx <= sm.x + PX * 6 + pad && ly >= groundY - PX * 16 - pad && ly <= maxPropBottomY) {
        return {
          type: 'snowman',
          id: sm.id,
          ref: sm,
          cx: sm.x,
          x: sm.x - PX * 6,
          y: groundY - PX * 15,
          w: PX * 12,
          h: PX * 15,
        };
      }
    }
    // Check smallest/most specific props first (upgrade props & snowmen pushed last, then wing landmarks, banner, bell, tree)
    const isCompact = this._height <= 500;
    for (let i = this._townProps.length - 1; i >= 0; i--) {
      const p = this._townProps[i];
      const minPadX = Math.max(pad, (48 - p.w) * 0.5);
      const minPadY = Math.max(pad, (48 - p.h) * 0.5);
      const bottomY = Math.min(p.y + p.h, maxPropBottomY);
      if (
        lx >= p.x - minPadX &&
        lx <= p.x + p.w + minPadX &&
        ly >= p.y - minPadY &&
        ly <= bottomY
      ) {
        // Leave the open walkway beneath the "2027" arch crossbar clear for snow shoveling
        if (p.type === 'banner') {
          const crossbarBottom = p.y + (isCompact ? PX * 13 : PX * 15);
          const innerLeft = p.x + PX * 6;
          const innerRight = p.x + p.w - PX * 6;
          if (ly > crossbarBottom && lx > innerLeft && lx < innerRight) {
            continue;
          }
        }
        return p;
      }
    }
    // Check chugging Holiday Express train last (runs behind front landmarks)
    if (this._townUpgrades.pixelTrain) {
      const trainW = PX * 46;
      const trainH = PX * 9;
      const trainTop = groundY - trainH;
      const padY = Math.max(8, (48 - trainH) * 0.5);
      if (lx >= this._trainX - 8 && lx <= this._trainX + trainW + 8 && ly >= trainTop - padY && ly <= maxPropBottomY) {
        return {
          type: 'pixel_train',
          cx: clamp(lx, this._trainX + PX * 4, this._trainX + trainW - PX * 4),
          y: trainTop,
        };
      }
    }
    return null;
  }

  _findSky360PropAt(lx, ly) {
    const sv = this._getActiveHorizonView();
    const hy = this._skyView.enabled ? snap(this._projectSky(sv.yawDeg, 0).sy) : this._getTownGroundY();
    const maxPropBottomY = hy - PX;
    const U = this._getTownUnit360();
    const pad = 10;
    const maxAz = sv.fovXDeg * 0.65;

    // 0. Unclaimed Advent gift pile & [!] badge under the NE 360° Christmas Tree
    if (this._hasUnclaimedAdvent) {
      const tp = this._projectHorizon(42, 0);
      if (
        Math.abs(tp.dAz) <= maxAz &&
        lx >= tp.sx - 8 * U - pad &&
        lx <= tp.sx + 8 * U + pad &&
        ly >= hy - 12 * U - pad &&
        ly <= hy + 3 * U + pad
      ) {
        return { type: 'tree', az: 42, sx: tp.sx, hy };
      }
    }

    // 1. Visible villagers & carolers first
    if (ly <= maxPropBottomY) {
      for (let i = this._villagers360.length - 1; i >= 0; i--) {
        const v = this._villagers360[i];
        const p = this._projectHorizon(v.azDeg, 0);
        if (Math.abs(p.dAz) > maxAz) continue;
        const vy = hy - (v.jumpY || 0);
        if (lx >= p.sx - PX * 6 && lx <= p.sx + PX * 6 && ly >= vy - PX * 13 && ly <= maxPropBottomY) {
          return { type: 'villager', ref: v, az: v.azDeg, sx: p.sx, hy };
        }
      }

      // 2. Visible player-built snowmen & town snowmen
      for (let i = this._builtSnowmen360.length - 1; i >= 0; i--) {
        const sm = this._builtSnowmen360[i];
        const p = this._projectHorizon(sm.azDeg, 0);
        if (Math.abs(p.dAz) > maxAz) continue;
        if (lx >= p.sx - PX * 6 - pad && lx <= p.sx + PX * 6 + pad && ly >= hy - PX * 16 - pad && ly <= maxPropBottomY) {
          return { type: 'snowman', ref: sm, az: sm.azDeg, sx: p.sx, hy };
        }
      }
      for (let i = this._snowmen360.length - 1; i >= 0; i--) {
        const sm = this._snowmen360[i];
        const p = this._projectHorizon(sm.azDeg, 0);
        if (Math.abs(p.dAz) > maxAz) continue;
        if (lx >= p.sx - PX * 6 && lx <= p.sx + PX * 6 && ly >= hy - PX * 15 && ly <= maxPropBottomY) {
          return { type: 'snowman', ref: sm, az: sm.azDeg, sx: p.sx, hy };
        }
      }
    }

    // 2b. Unlocked Cocoa Stand (350°), Ice Rink (9°), and flat-mode Holiday Express Train
    if (this._townUpgrades.cocoaStand && ly <= maxPropBottomY) {
      const cp = this._projectHorizon(350, 0);
      if (Math.abs(cp.dAz) <= maxAz) {
        const cw = PX * 12;
        const ch = PX * 10;
        if (lx >= cp.sx - cw * 0.5 - pad && lx <= cp.sx + cw * 0.5 + pad && ly >= hy - ch - pad && ly <= maxPropBottomY) {
          return { type: 'cocoa_stand', az: 350, sx: cp.sx, hy, cx: cp.sx, y: hy - ch };
        }
      }
    }
    if (this._townUpgrades.iceRink && ly <= hy + PX * 4) {
      const ip = this._projectHorizon(9, 0);
      if (Math.abs(ip.dAz) <= maxAz) {
        const rw = PX * 18;
        if (lx >= ip.sx - rw * 0.5 - pad && lx <= ip.sx + rw * 0.5 + pad && ly >= hy - PX * 6 - pad && ly <= hy + PX * 4) {
          return { type: 'ice_rink', az: 9, sx: ip.sx, hy, cx: ip.sx, y: hy - PX * 4 };
        }
      }
    }
    if (!this._skyView.enabled && this._townUpgrades.pixelTrain && ly <= maxPropBottomY) {
      const trainW = PX * 46;
      const trainH = PX * 9;
      const trainTop = hy - trainH;
      const padY = Math.max(8, (48 - trainH) * 0.5);
      if (lx >= this._trainX - 8 && lx <= this._trainX + trainW + 8 && ly >= trainTop - padY && ly <= maxPropBottomY) {
        return {
          type: 'pixel_train',
          cx: clamp(lx, this._trainX + PX * 4, this._trainX + trainW - PX * 4),
          sx: clamp(lx, this._trainX + PX * 4, this._trainX + trainW - PX * 4),
          y: trainTop,
          hy,
        };
      }
    }

    // 3. All 8 iconic festive compass landmarks (non-bridge capped at hy - PX so snowy promenade stays shovelable)
    const landmarks = [
      { type: 'bell', az: 0, halfW: 7 * U, top: 38 * U, maxBottomY: maxPropBottomY },
      { type: 'tree', az: 42, halfW: 9 * U, top: 27 * U, maxBottomY: maxPropBottomY },
      { type: 'wheel', az: 90, halfW: 12 * U, top: 26 * U, maxBottomY: maxPropBottomY },
      { type: 'banner', az: 135, halfW: 14 * U, top: 18 * U, maxBottomY: maxPropBottomY },
      { type: 'bridge', az: 180, halfW: 22 * U, top: 21 * U, maxBottomY: hy + 8 * U + pad },
      { type: 'market', az: 225, halfW: 15 * U, top: 16 * U, maxBottomY: maxPropBottomY },
      { type: 'pagoda', az: 270, halfW: 16 * U, top: 27 * U, maxBottomY: maxPropBottomY },
      { type: 'lighthouse', az: 315, halfW: 14 * U, top: 26 * U, maxBottomY: maxPropBottomY },
    ];
    for (const lm of landmarks) {
      const p = this._projectHorizon(lm.az, 0);
      if (Math.abs(p.dAz) > maxAz) continue;
      if (
        lx >= p.sx - lm.halfW - pad &&
        lx <= p.sx + lm.halfW + pad &&
        ly >= hy - lm.top - pad &&
        ly <= lm.maxBottomY
      ) {
        return { type: lm.type, az: lm.az, sx: p.sx, hy };
      }
    }

    // 4. Lowest priority: 12 iconic background world landmarks (never block foreground props or snow band)
    if (ly <= maxPropBottomY) {
      const unitPx = computeLandmarkUnitPx(this._width, this._height);
      const baseHScale = computeLandmarkHeightScale(this._height);
      for (const slot of WORLD_LANDMARK_SLOTS_360) {
        const def = WORLD_LANDMARK_MAP.get(slot.id);
        if (!def) continue;
        const p = this._projectHorizon(slot.azDeg, 0);
        if (Math.abs(p.dAz) > sv.fovXDeg * 0.68) continue;
        const box = projectLandmarkHitBox(def, p.sx, hy, unitPx, baseHScale * (slot.heightScaleMult || 1));
        const bottomY = Math.min(hy - PX * 8, maxPropBottomY);
        if (
          lx >= box.x - 6 &&
          lx <= box.x + box.w + 6 &&
          ly >= box.topY - 8 &&
          ly <= bottomY
        ) {
          return {
            type: 'world_landmark',
            id: def.id,
            def,
            slot,
            az: slot.azDeg,
            sx: box.cx,
            cx: box.cx,
            topY: box.topY,
            hy,
          };
        }
      }
    }
    return null;
  }

  _spawnHorizonRocket(azDeg, screenX, targetEl, targetY, pattern = 'random', fast = false, scale = 1, palette = null) {
    let rocket = null;
    if (this._skyView.enabled) {
      rocket = this._spawnSkyRocket(azDeg, clamp(targetEl, 18, 68), pattern, fast, scale);
    } else {
      const tx = clamp(screenX, PX * 10, Math.max(PX * 12, this._width - PX * 10));
      const minY = Math.max(PX * 10, this._height * 0.14);
      const maxY = Math.max(minY + PX * 4, Math.min(this._height * 0.42, this._skylineTopPx - PX * 10));
      const ty = clamp(targetY, minY, maxY);
      rocket = this._spawnRocket(tx, ty, pattern, fast, scale);
    }
    if (rocket && palette) {
      rocket.palette = palette;
    }
    return rocket;
  }

  _clickSky360Prop(lx, ly) {
    const prop = this._findSky360PropAt(lx, ly);
    if (!prop) {
      if (this.isSnowBandHit(lx, ly)) {
        const res = this.handleSnowDrag(lx, ly);
        return Boolean(res && res.scooped > 0);
      }
      return false;
    }
    const now = this._elapsed;

    if (prop.type === 'tree') {
      const U = this._getTownUnit360();
      const clickedGiftPile = this._hasUnclaimedAdvent && ly >= prop.hy - U * 9 && ly <= prop.hy + U * 3;
      this._treeWaveUntil = now + 2.4;
      this._spawnTownPopup360(clickedGiftPile ? 'ADVENT GIFT!' : 'MERRY XMAS!', 42, 22, clickedGiftPile ? '#ffe600' : '#39ff14');
      this._spawnTownBurst360(42, clickedGiftPile ? 6 : 13, ['#ffe600', '#ff3b7f', '#39ff14', '#ffffff'], 18);
      this._spawnTownNotes360(42, 14, 4);
      this._spawnHorizonRocket(
        42,
        prop.sx,
        rand(28, 42),
        this._skylineTopPx - PX * 14,
        'starburst',
        false,
        1.3,
        pick([
          { main: '#ff3b7f', light: '#ff9ec0', dark: '#a3154d' },
          { main: '#39ff14', light: '#b8ffaa', dark: '#138c00' },
          { main: '#ffe600', light: '#fff7a8', dark: '#c78800' },
        ])
      );
      this._notifyTownInteract(clickedGiftPile ? 'advent_gift' : 'tree');
      return true;
    }

    if (prop.type === 'bell') {
      this._bellRingTimer = 2.0;
      this._spawnTownPopup360('DING DONG!', 0, 28, '#ffe600');
      this._spawnTownBurst360(0, 19, ['#ffe600', '#fff7a8', '#00f5ff', '#ffffff'], 16);
      this._spawnHorizonRocket(0, prop.sx, rand(32, 46), this._skylineTopPx - PX * 16, 'ring', false, 1.35);
      this._notifyTownInteract('bell');
      return true;
    }

    if (prop.type === 'banner') {
      this._bannerFlashUntil = now + 2.8;
      this._crowdCheerUntil = Math.max(this._crowdCheerUntil, now + 2.6);
      this.triggerWorldWave();
      this._spawnTownPopup360('HELLO 2027!', 135, 18, '#00f5ff');
      this._spawnTownBurst360(135, 10, HOLIDAY_LIGHT_COLORS, 20);
      if (this._skyView.enabled) {
        this._scheduledLaunches.push(
          { fireAt: now, isSky3D: true, az: 125, el: 30, pattern: 'six', fast: true, scale: 1.2 },
          { fireAt: now + 0.16, isSky3D: true, az: 135, el: 36, pattern: 'starburst', fast: true, scale: 1.35 },
          { fireAt: now + 0.32, isSky3D: true, az: 145, el: 30, pattern: 'seven', fast: true, scale: 1.2 }
        );
      } else {
        for (let i = -1; i <= 1; i++) {
          this._scheduledLaunches.push({
            fireAt: now + (i + 1) * 0.16,
            tx: clamp(prop.sx + i * PX * 18, PX * 10, Math.max(PX * 12, this._width - PX * 10)),
            ty: clamp(this._skylineTopPx - PX * (14 + (i === 0 ? 6 : 2)), this._height * 0.12, this._height * 0.38),
            pattern: i === -1 ? 'six' : i === 1 ? 'seven' : 'starburst',
            fast: true,
            scale: i === 0 ? 1.35 : 1.15,
          });
        }
      }
      this._notifyTownInteract('banner');
      return true;
    }

    if (prop.type === 'wheel') {
      this._wheelBoostUntil = now + 3.0;
      this._spawnTownPopup360('FESTIVAL SPIN!', 90, 22, '#00f5ff');
      this._spawnTownBurst360(90, 13, ['#00f5ff', '#ffe600', '#ff3b7f', '#c85cff'], 18);
      this._spawnHorizonRocket(90, prop.sx, rand(30, 44), this._skylineTopPx - PX * 14, 'starburst', false, 1.25);
      this._notifyTownInteract('wheel');
      return true;
    }

    if (prop.type === 'bridge') {
      this._landmarkGlowUntil.bridge = now + 2.4;
      this._spawnTownPopup360('BAY PARTY!', 180, 19, '#ff3b7f');
      this._spawnTownBurst360(180, 10, HOLIDAY_LIGHT_COLORS, 18);
      this._spawnHorizonRocket(180, prop.sx, rand(28, 42), this._skylineTopPx - PX * 14, 'willow', false, 1.3);
      this._notifyTownInteract('bridge');
      return true;
    }

    if (prop.type === 'market') {
      this._landmarkGlowUntil.market = now + 2.4;
      this._spawnTownPopup360('HOT COCOA!', 225, 17, '#ffe66d');
      this._spawnTownBurst360(225, 10, ['#ffe600', '#ff3b7f', '#ffffff', '#39ff14'], 16);
      this._spawnHorizonRocket(225, prop.sx, rand(26, 40), this._skylineTopPx - PX * 14, 'heart', false, 1.25);
      this._notifyTownInteract('market');
      return true;
    }

    if (prop.type === 'pagoda') {
      this._landmarkGlowUntil.pagoda = now + 2.4;
      this._spawnTownPopup360('LUCKY 2027!', 270, 23, '#ffe600');
      this._spawnTownBurst360(270, 13, ['#ffe600', '#ff2e55', '#c85cff', '#ffffff'], 18);
      this._spawnHorizonRocket(270, prop.sx, rand(30, 44), this._skylineTopPx - PX * 15, 'willow', false, 1.3);
      this._notifyTownInteract('pagoda');
      return true;
    }

    if (prop.type === 'lighthouse') {
      this._landmarkGlowUntil.lighthouse = now + 2.4;
      this._spawnTownPopup360('NORTH POLE!', 315, 23, '#00f5ff');
      this._spawnTownBurst360(315, 14, ['#ff2e55', '#ffffff', '#ffe600', '#00f5ff'], 18);
      this._spawnHorizonRocket(315, prop.sx, rand(30, 44), this._skylineTopPx - PX * 15, 'ring', false, 1.3);
      this._notifyTownInteract('lighthouse');
      return true;
    }

    if (prop.type === 'cocoa_stand') {
      this._cocoaBoostUntil = now + 2.4;
      this._spawnTownPopup360('WARM COCOA!', prop.az, 14, '#ffe66d');
      this._spawnTownBurst360(prop.az, 7, ['#ffe66d', '#ff3b7f', '#ffffff'], 14);
      this._notifyTownInteract('cocoa_stand');
      return true;
    }

    if (prop.type === 'ice_rink') {
      this._rinkSpinUntil = now + 2.4;
      this._spawnTownPopup360('ICE SPIN!', prop.az, 12, '#00f5ff');
      this._spawnTownBurst360(prop.az, 5, ['#b5feff', '#00f5ff', '#ffffff', '#ffe600'], 16);
      this._notifyTownInteract('ice_rink');
      return true;
    }

    if (prop.type === 'pixel_train') {
      this._trainBoostUntil = now + 2.8;
      for (let i = 0; i < 8; i++) {
        this._plazaSteamPuffs.push({
          x: this._trainX + PX * 42 + rand(-PX, PX * 2),
          y: prop.y - PX,
          vx: rand(-24, 10),
          vy: rand(-52, -26),
          age: 0,
          life: rand(0.9, 1.6),
          color: i % 3 === 0 ? '#ffe600' : '#eef7ff',
        });
      }
      this._spawnTownPopup('CHOO CHOO!', prop.cx, prop.y - PX * 4, '#ffe600');
      this._spawnTownBurst(prop.cx, prop.y + PX, ['#ffe600', '#ff2e55', '#ffffff'], 14);
      this._notifyTownInteract('pixel_train');
      return true;
    }

    if (prop.type === 'snowman') {
      const sm = prop.ref;
      if (sm) {
        sm.hopTimer = 0.65;
        let targetAz = normalizeYaw(sm.azDeg + (Math.random() < 0.5 ? 16 : -16));
        let bestDist = Infinity;
        const allSnowmen360 = [...this._snowmen360, ...this._builtSnowmen360];
        for (const other of allSnowmen360) {
          if (other === sm) continue;
          const d = Math.abs(shortestDelta(sm.azDeg, other.azDeg));
          if (d < bestDist && d <= 48) {
            bestDist = d;
            targetAz = other.azDeg;
          }
        }
        const deltaAz = shortestDelta(sm.azDeg, targetAz);
        this._snowballs360.push({
          sourceRef: sm,
          startAz: sm.azDeg,
          endAz: targetAz,
          deltaAz,
          az: sm.azDeg,
          yOffPx: PX * 7,
          arcPx: clamp(Math.abs(deltaAz) * 2.8, 60, 130),
          age: 0,
          life: clamp(Math.abs(deltaAz) / 36, 0.5, 0.95),
        });
        if (sm.isPlayerBuilt) {
          this._spawnTownBurst360(sm.azDeg, 5, ['#00f5ff', '#ffe600', '#ffffff'], 12);
        }
      }
      this._spawnTownPopup360(sm && sm.isPlayerBuilt ? 'SNOWMAN CHEER!' : 'SNOWBALL!', prop.az, 12, sm && sm.isPlayerBuilt ? '#00f5ff' : '#ffffff');
      this._notifyTownInteract('snowman');
      return true;
    }

    if (prop.type === 'villager') {
      this._crowdCheerUntil = Math.max(this._crowdCheerUntil, now + 2.6);
      const isCustom = Boolean(prop.ref && prop.ref.isCustom);
      this._giveVillagerBubble(prop.ref);
      const cheerText = isCustom
        ? `${prop.ref.customName || 'VIP'}!`
        : this._isCelebration || Math.random() < 0.45
          ? 'HAPPY 2027!'
          : 'HOORAY!';
      this._spawnTownPopup360(cheerText, prop.az, 14, isCustom ? '#ffe600' : '#ff3b7f');
      this._spawnTownNotes360(prop.az, 8, 5);
      this._spawnTownBurst360(prop.az, 8, ['#ffe600', '#ff3b7f', '#00f5ff', '#39ff14'], 12);
      this._notifyTownInteract(isCustom ? 'custom_villager' : 'villager');
      return true;
    }

    if (prop.type === 'world_landmark') {
      const { def, slot } = prop;
      this._worldLandmarkGlowUntil.set(def.id, now + 3.2);
      const mainHex = (def.salutePalette && def.salutePalette.main) || '#ffe600';
      const lightHex = (def.salutePalette && def.salutePalette.light) || '#ffffff';
      const burstColors = [mainHex, lightHex, '#ffffff'];
      if (def.saluteSecondary) burstColors.push(def.saluteSecondary);

      const sv = this._getActiveHorizonView();
      const pxAbove = Math.max(12, prop.hy - prop.topY);
      const apexEl = clamp((pxAbove / Math.max(1, this._height)) * sv.fovYDeg, 10, 48);

      if (this._skyView.enabled) {
        this._spawnTownPopup360(def.greeting, slot.azDeg, clamp(apexEl + 4, 16, 54), mainHex);
        this._spawnTownBurst360(slot.azDeg, clamp(apexEl * 0.88, 8, 46), burstColors, 20);
        this._spawnTownNotes360(slot.azDeg, clamp(apexEl * 0.72, 6, 40), 3);
      } else {
        this._spawnTownPopup(def.greeting, prop.cx, Math.max(PX * 10, prop.topY - PX * 4), mainHex);
        this._spawnTownBurst(prop.cx, Math.max(PX * 12, prop.topY + PX * 2), burstColors, 20);
        this._spawnTownNotes(prop.cx, Math.max(PX * 14, prop.topY + PX * 6), 3);
      }

      const primaryRocket = this._spawnHorizonRocket(
        slot.azDeg,
        prop.cx,
        clamp(apexEl + 14, 26, 62),
        Math.min(this._skylineTopPx - PX * 12, prop.topY - PX * 10),
        def.salutePattern || 'starburst',
        false,
        1.35,
        def.salutePalette || null
      );
      if (def.saluteSecondary && primaryRocket) {
        const secPal = { main: def.saluteSecondary, light: '#ffffff', dark: def.saluteSecondary };
        this._spawnHorizonRocket(
          normalizeYaw(slot.azDeg + (Math.random() < 0.5 ? -5 : 5)),
          prop.cx + (Math.random() < 0.5 ? -PX * 12 : PX * 12),
          clamp(apexEl + 10, 22, 58),
          Math.min(this._skylineTopPx - PX * 8, prop.topY - PX * 6),
          'ring',
          true,
          1.12,
          secPal
        );
      }

      this._notifyTownInteract('world_landmark', {
        landmark: {
          id: def.id,
          name: def.name,
          city: def.city,
          greeting: def.greeting,
          announceText: def.announceText,
          sfx: def.sfx || 'bell',
        },
      });
      return true;
    }

    return false;
  }

  clickTownProp(clientX, clientY) {
    if (!this.canvas) return false;
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    return this._clickSky360Prop(lx, ly);
  }

  _notifyTownInteract(type, extra = null) {
    if (!this._onTownInteract) return;
    try {
      this._onTownInteract(extra ? { type, ...extra } : { type });
    } catch {
      // Keep canvas resilient if listener throws
    }
  }

  _getActiveHorizonView() {
    if (this._skyView.enabled) {
      return this._skyView;
    }
    const w = Math.max(1, this._width || 1280);
    const h = Math.max(1, this._height || 720);
    return {
      enabled: false,
      yawDeg: this._flatYawDeg,
      pitchDeg: 0,
      fovXDeg: getHorizonFovXDeg(w, h),
      fovYDeg: getHorizonFovYDeg(w, h),
    };
  }

  _projectHorizon(azDeg, elDeg = 0) {
    const sv = this._getActiveHorizonView();
    const dAz = shortestDelta(sv.yawDeg, azDeg);
    const sx = this._width * 0.5 + (dAz / sv.fovXDeg) * this._width;
    const sy = this._skyView.enabled
      ? this._height * 0.5 - ((elDeg - sv.pitchDeg) / sv.fovYDeg) * this._height
      : this._getTownGroundY() - (elDeg / sv.fovYDeg) * this._height;
    return { sx, sy, dAz, relEl: elDeg - (this._skyView.enabled ? sv.pitchDeg : 0) };
  }

  _unprojectHorizonAz(screenX) {
    const sv = this._getActiveHorizonView();
    const dAz = ((screenX - this._width * 0.5) / Math.max(1, this._width)) * sv.fovXDeg;
    return normalizeYaw(sv.yawDeg + dAz);
  }

  getFlatYawDeg() {
    return this._flatYawDeg;
  }

  setFlatYawDeg(deg) {
    this._flatYawDeg = normalizeYaw(Number.isFinite(deg) ? deg : 0);
    this._flatYawVel = 0;
    this._hoveredWorldLandmarkId = null;
    return this._flatYawDeg;
  }

  panFlatByDegrees(deltaDeg) {
    if (!Number.isFinite(deltaDeg)) return this._flatYawDeg;
    this._flatYawDeg = normalizeYaw(this._flatYawDeg + deltaDeg);
    this._flatYawVel = 0;
    this._hoveredWorldLandmarkId = null;
    return this._flatYawDeg;
  }

  panFlatByPixels(dx) {
    if (!Number.isFinite(dx) || dx === 0) return this._flatYawDeg;
    const w = Math.max(1, this._width || 1280);
    const h = Math.max(1, this._height || 720);
    const fovX = getHorizonFovXDeg(w, h);
    const deltaDeg = -(dx / w) * fovX;
    this._flatYawDeg = normalizeYaw(this._flatYawDeg + deltaDeg);
    this._hoveredWorldLandmarkId = null;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dtSec = this._lastFlatPanMs > 0 ? Math.max(0.012, (nowMs - this._lastFlatPanMs) / 1000) : 0.016;
    const instVel = clamp(deltaDeg / dtSec, -220, 220);
    this._flatYawVel = this._lastFlatPanMs > 0 && nowMs - this._lastFlatPanMs < 140
      ? this._flatYawVel * 0.35 + instVel * 0.65
      : instVel;
    this._lastFlatPanMs = nowMs;
    return this._flatYawDeg;
  }

  releaseFlatPan() {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (this._reducedMotion || (this._lastFlatPanMs > 0 && nowMs - this._lastFlatPanMs > 120)) {
      this._flatYawVel = 0;
    }
    this._lastFlatPanMs = 0;
  }

  setServerNowMs(ms) {
    if (Number.isFinite(ms)) {
      this._serverNowMs = ms;
    }
  }

  triggerWorldWave() {
    this._worldWaveStartAt = this._elapsed;
  }

  setSkyView({ enabled, yawDeg = 0, pitchDeg, fovXDeg = 72, fovYDeg = 58 } = {}) {
    const prevEnabled = this._skyView.enabled;
    const nextEnabled = Boolean(enabled);
    const nextYaw = normalizeYaw(Number.isFinite(yawDeg) ? yawDeg : 0);
    const nextFovX = clamp(Number.isFinite(fovXDeg) ? fovXDeg : 72, 30, 175);
    const nextFovY = clamp(Number.isFinite(fovYDeg) ? fovYDeg : 58, 24, 120);
    // Dynamic minimum pitch matching sky-sensor.js so el=0° horizon sits flush near bottom snowy plaza (sy ≈ 0.94*H)
    const minPitch = clamp(nextFovY * 0.44, 18, 36);
    const nextPitch = clamp(Number.isFinite(pitchDeg) ? pitchDeg : minPitch, minPitch, 82);

    this._skyView.enabled = nextEnabled;
    this._skyView.yawDeg = nextYaw;
    this._skyView.pitchDeg = nextPitch;
    this._skyView.fovXDeg = nextFovX;
    this._skyView.fovYDeg = nextFovY;

    if (nextEnabled && !prevEnabled) {
      // Smoothly spawn globe-orbiting Santa nearby at calm angular velocity (~9.5-11.5°/s)
      if (!this._santa360.active) {
        this._santa360.active = true;
        this._santa360.azDeg = normalizeYaw(nextYaw + 26);
        this._santa360.baseElDeg = clamp(nextPitch + 8, 26, 46);
        this._santa360.elDeg = this._santa360.baseElDeg;
        this._santa360.speedDegPerSec = rand(9.5, 11.5);
        this._santa360.direction = 'ltr';
        this._santa360.age = 0;
        this._santa360.hopTimer = 0;
        this._santa360.dustTimer = 0;
        this._santa360.nextBellAt = rand(3.5, 6.2);
      }
      this._syncSanta360Projection();
      this._nextAutoLaunchAt = Math.min(this._nextAutoLaunchAt, this._elapsed + 0.35);
    } else if (nextEnabled) {
      this._syncSanta360Projection();
    } else if (!nextEnabled && prevEnabled) {
      // Returning cleanly to flat mode
      this._nextAutoLaunchAt = this._elapsed + 0.8;
    }
  }

  getSkyRadarState() {
    const sv = this._skyView;
    const s = this._santa360;
    const santaAz = sv.enabled ? s.azDeg : 0;
    const santaEl = sv.enabled ? s.elDeg : 0;
    const relAzDeg = sv.enabled ? shortestDelta(sv.yawDeg, santaAz) : 0;
    const relElDeg = sv.enabled ? santaEl - sv.pitchDeg : 0;
    const inView = sv.enabled ? Boolean(s.active && s.inView) : Boolean(this._santa);
    const moonRelAz = shortestDelta(sv.yawDeg, MOON_SKY.azDeg);
    return {
      enabled: sv.enabled,
      yawDeg: sv.yawDeg,
      pitchDeg: sv.pitchDeg,
      santa: {
        active: sv.enabled ? s.active : Boolean(this._santa),
        azDeg: santaAz,
        elDeg: santaEl,
        relAzDeg,
        relElDeg,
        inView,
      },
      moon: {
        azDeg: MOON_SKY.azDeg,
        elDeg: MOON_SKY.elDeg,
        relAzDeg: moonRelAz,
      },
      activeFireworksCount: this._rockets.length,
    };
  }

  _projectSky(azDeg, elDeg) {
    const sv = this._skyView;
    const dAz = shortestDelta(sv.yawDeg, azDeg);
    const relEl = elDeg - sv.pitchDeg;
    const sx = this._width * 0.5 + (dAz / sv.fovXDeg) * this._width;
    const sy = this._height * 0.5 - (relEl / sv.fovYDeg) * this._height;
    return { sx, sy, dAz, relEl };
  }

  _unprojectScreen(screenX, screenY) {
    const sv = this._skyView;
    const dAz = ((screenX - this._width * 0.5) / Math.max(1, this._width)) * sv.fovXDeg;
    const dEl = -((screenY - this._height * 0.5) / Math.max(1, this._height)) * sv.fovYDeg;
    return {
      azDeg: normalizeYaw(sv.yawDeg + dAz),
      elDeg: sv.pitchDeg + dEl,
    };
  }

  _initSkyDomeData() {
    const rng = createRng(20262027);

    // 260 deterministic spherical stars across (0..360° az, 4..88° el) for lush ultrawide panoramas
    this._skyStars = [];
    for (let i = 0; i < 260; i++) {
      this._skyStars.push({
        azDeg: rng() * 360,
        elDeg: 4 + rng() * 84,
        isCross: rng() < 0.17,
        color: STAR_COLORS[Math.floor(rng() * STAR_COLORS.length)],
        phase: rng() * Math.PI * 2,
        speed: 1.0 + rng() * 2.4,
      });
    }

    // Subtle pixelated Milky Way ribbon arcing diagonally overhead
    this._milkyWay = [];
    for (let i = 0; i < 76; i++) {
      const az = (i / 76) * 360 + (rng() - 0.5) * 6;
      const el = 48 + Math.sin(((az - 30) * Math.PI) / 180) * 24 + (rng() - 0.5) * 14;
      if (el < 8 || el > 88) continue;
      this._milkyWay.push({
        azDeg: normalizeYaw(az),
        elDeg: el,
        color: rng() < 0.55 ? '#9eb0e8' : rng() < 0.85 ? '#c85cff' : '#00f5ff',
        phase: rng() * Math.PI * 2,
        speed: 0.8 + rng() * 1.6,
      });
    }

    // 180-column seamless 360° city skyline (2° per slot) with scenic gaps around all 8 festive landmarks
    this._skyline360 = [];
    for (let i = 0; i < 180; i++) {
      const az = i * 2;
      const nearNorth = Math.abs(shortestDelta(az, 0)) < 10;
      const nearNE = Math.abs(shortestDelta(az, 42)) < 11;
      const nearEast = Math.abs(shortestDelta(az, 90)) < 14;
      const nearSE = Math.abs(shortestDelta(az, 135)) < 15;
      const nearSouth = Math.abs(shortestDelta(az, 180)) < 20;
      const nearSW = Math.abs(shortestDelta(az, 225)) < 16;
      const nearWest = Math.abs(shortestDelta(az, 270)) < 17;
      const nearNW = Math.abs(shortestDelta(az, 315)) < 15;
      if (nearNorth || nearNE || nearEast || nearSE || nearSouth || nearSW || nearWest || nearNW) continue;

      const isFar = i % 3 === 0 || rng() < 0.28;
      const cutoutCap = getLowCutoutCapForAz(az);
      const hasCutout = Number.isFinite(cutoutCap);
      let heightCells = isFar ? 8 + Math.floor(rng() * 15) : 12 + Math.floor(rng() * 21);
      if (hasCutout) {
        heightCells = Math.min(heightCells, cutoutCap);
      }
      const hasAwning = !isFar && !hasCutout && heightCells >= 14 && rng() < 0.5;
      const awningColor = rng() < 0.65 ? '#ff2e55' : '#178a42';
      const hasDoor = !isFar && !hasAwning && heightCells >= 9 && rng() < 0.55;
      const hasLedge = !isFar && !hasCutout && heightCells >= 20 && rng() < 0.6;
      const windows = [];
      if (!isFar) {
        const minRow = hasAwning ? 8 : 5;
        for (let ry = 4; ry <= heightCells - minRow; ry += 4) {
          if (rng() < 0.78) {
            windows.push({
              cx: rng() < 0.5 ? 0 : 1,
              ry,
              color: WINDOW_COLORS[Math.floor(rng() * WINDOW_COLORS.length)],
              phase: rng() * Math.PI * 2,
              mullion: rng() < 0.6,
            });
          }
        }
      }
      const hasChimney = !isFar && !hasCutout && rng() < 0.34;
      const chimneyH = hasChimney ? 3 + Math.floor(rng() * 2) : 0;
      const hasWreath = !isFar && !hasCutout && heightCells >= 15 && rng() < 0.32;
      const wreathRow = hasWreath ? 5 + Math.floor(rng() * Math.max(1, heightCells - 12)) : 0;
      const hasMiniTree = !isFar && !hasCutout && !hasAwning && heightCells >= 14 && rng() < 0.26;
      const hasCrown = !isFar && !hasCutout && heightCells >= 19 && rng() < 0.34;
      const icicles = !isFar && !hasCutout && rng() < 0.68 ? [1 + Math.floor(rng() * 3), 1 + Math.floor(rng() * 3)] : [];
      this._skyline360.push({
        azDeg: az,
        heightCells,
        isFar,
        windows,
        lightsOffset: Math.floor(rng() * HOLIDAY_LIGHT_COLORS.length),
        hasChimney,
        chimneyH,
        hasWreath,
        wreathRow,
        hasMiniTree,
        hasCrown,
        hasAwning,
        awningColor,
        hasDoor,
        hasLedge,
        icicles,
      });
    }

    // Catenary festive garland swags between neighboring foreground 360° buildings
    this._garlandSwags360 = [];
    const fgCols = this._skyline360.filter((c) => !c.isFar);
    for (let i = 0; i < fgCols.length; i++) {
      const a = fgCols[i];
      const b = fgCols[(i + 1) % fgCols.length];
      const dAz = shortestDelta(a.azDeg, b.azDeg);
      if (dAz > 0 && dAz <= 6 && Math.abs(a.heightCells - b.heightCells) <= 9 && rng() < 0.58) {
        this._garlandSwags360.push({
          az0: a.azDeg,
          h0: a.heightCells,
          az1: b.azDeg,
          h1: b.heightCells,
          sagPx: PX * (2.6 + rng() * 2.2),
          phase: rng() * 6,
        });
      }
    }

    // 360° Cozy glowing streetlamps along the snowy promenade (18 lamps for lush panoramic views)
    this._streetlamps360 = [12, 26, 54, 68, 80, 104, 118, 150, 158, 202, 212, 238, 250, 260, 286, 298, 328, 344];

    // 360° Snowmen around the compass (10 snowmen outside South Bay)
    const snowmanAzimuths = [20, 62, 110, 152, 206, 242, 256, 294, 336, 352];
    this._snowmen360 = snowmanAzimuths.map((azDeg, idx) => ({
      id: `sm360-${idx}`,
      azDeg,
      hatStyle: idx % 3 === 0 ? 'santa' : idx % 3 === 1 ? 'top' : 'beanie',
      scarfColor: HOLIDAY_LIGHT_COLORS[idx % HOLIDAY_LIGHT_COLORS.length],
      hopTimer: 0,
    }));

    // 360° Villagers & singing carolers (30 total for vibrant 135°+ panoramic views)
    const coatColors = ['#ff2e55', '#00b8cc', '#39ff14', '#c85cff', '#ff7a00', '#ffe600'];
    const carolerAzimuths = [34, 46, 50, 126, 141, 145, 219, 232, 308, 322];
    const strollerAzimuths = [
      6, 18, 29, 58, 74, 84, 102, 116, 155, 205, 214, 246, 254, 264, 284, 298, 304, 330, 342, 354,
    ];
    this._villagers360 = [];
    carolerAzimuths.forEach((azDeg, idx) => {
      this._villagers360.push({
        azDeg,
        dir: idx % 2 === 0 ? 1 : -1,
        speedDeg: 0,
        coat: coatColors[idx % coatColors.length],
        scarf: HOLIDAY_LIGHT_COLORS[(idx + 2) % HOLIDAY_LIGHT_COLORS.length],
        hatStyle: idx % 3 === 0 ? 'beanie' : 'santa',
        isCaroler: true,
        phase: idx * 1.13,
        jumpY: 0,
        waveArms: false,
        bubble: null,
        lastBubbleText: null,
      });
    });
    strollerAzimuths.forEach((azDeg, idx) => {
      const ci = idx + carolerAzimuths.length;
      this._villagers360.push({
        azDeg,
        dir: idx % 2 === 0 ? 1 : -1,
        speedDeg: 1.4 + rng() * 1.8,
        coat: coatColors[ci % coatColors.length],
        scarf: HOLIDAY_LIGHT_COLORS[(ci + 3) % HOLIDAY_LIGHT_COLORS.length],
        hatStyle: ci % 2 === 0 ? 'santa' : 'beanie',
        isCaroler: false,
        phase: ci * 1.19,
        jumpY: 0,
        waveArms: false,
        bubble: null,
        lastBubbleText: null,
      });
    });

    // 32 floating glowing 8-bit sky lanterns drifting gently across the 360° night dome
    this._skyLanterns360 = [];
    for (let i = 0; i < 32; i++) {
      this._skyLanterns360.push({
        azDeg: rng() * 360,
        elDeg: 10 + rng() * 62,
        riseSpeed: 0.45 + rng() * 0.75,
        swayAmp: 0.9 + rng() * 1.4,
        swayFreq: 0.5 + rng() * 0.7,
        phase: rng() * Math.PI * 2,
        color: LANTERN_COLORS[Math.floor(rng() * LANTERN_COLORS.length)],
        size: rng() < 0.3 ? 2 : 1,
      });
    }

    // Initialize 360° snowdrifts (72 angular bins) and world-anchored spherical snowfield
    this._initSnowDrifts360();
    this._buildSnowflakes360();
  }

  _syncSanta360Projection() {
    const s = this._santa360;
    const cellPx = this._width < 480 ? 3 : PX;
    s.cellPx = cellPx;
    s.width = SANTA_FRAME_A[0].length * cellPx;
    s.height = SANTA_FRAME_A.length * cellPx;

    const proj = this._projectSky(s.azDeg, s.elDeg);
    const hopPhase = s.hopTimer > 0 ? Math.sin((s.hopTimer / 0.55) * Math.PI) : 0;
    const hopOffset = -hopPhase * cellPx * 4.5;

    s.relAzDeg = proj.dAz;
    s.relElDeg = proj.relEl;
    s.screenX = proj.sx - s.width * 0.5;
    s.screenY = proj.sy - s.height * 0.5 + hopOffset;
    s.inView =
      s.active &&
      s.screenX + s.width >= 0 &&
      s.screenX <= this._width &&
      s.screenY + s.height >= 0 &&
      s.screenY <= this._height;
  }

  _emitSanta360SparklesAndNotes(az, el, isClick = false) {
    const noteCount = isClick ? 3 : 2;
    for (let i = 0; i < noteCount; i++) {
      this._santa360Notes.push({
        az: normalizeYaw(az + rand(-4, 4)),
        el: el + rand(1, 3),
        vAz: rand(-3, 3),
        vEl: isClick ? rand(5, 8) : rand(3.5, 5.5),
        color: i % 2 === 0 ? '#ffe600' : '#00f5ff',
        age: 0,
        life: isClick ? 1.25 : 1.0,
      });
    }

    if (isClick || this._santa360.inView) {
      const proj = this._projectSky(az, el);
      const sparkleCount = isClick ? (this._reducedMotion ? 10 : 18) : 6;
      this._reserveParticles(sparkleCount, isClick ? 1.3 : 1);
      const pStartIdx = this._particles.length;
      for (let i = 0; i < sparkleCount; i++) {
        const a = (i / sparkleCount) * Math.PI * 2 + rand(-0.2, 0.2);
        const sp = isClick ? rand(55, 130) : rand(26, 58);
        const pal = i % 3 === 0 ? PALETTE[2] : i % 3 === 1 ? PALETTE[1] : PALETTE[6];
        this._particles.push({
          x: proj.sx,
          y: proj.sy,
          prevX: proj.sx,
          prevY: proj.sy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 12,
          color: pal.main,
          light: '#ffffff',
          dark: pal.dark,
          age: 0,
          life: isClick ? rand(0.45, 0.85) : rand(0.35, 0.6),
          gravity: 48,
          drag: 2.8,
          size: isClick && i % 4 === 0 ? 2 : 1,
          twinkle: true,
          trail: false,
        });
      }
      this._pinParticlesToSky(pStartIdx, az, el);
    }
  }

  _updateSanta360(dt) {
    const s = this._santa360;
    if (s.active) {
      s.age += dt;
      s.azDeg = normalizeYaw(s.azDeg + s.speedDegPerSec * dt);
      s.elDeg = clamp((s.baseElDeg ?? 35) + Math.sin(s.age * 0.42) * 8, 18, 56);
      if (s.hopTimer > 0) {
        s.hopTimer = Math.max(0, s.hopTimer - dt);
      }
      this._syncSanta360Projection();

      // World-pinned stardust trail behind globe-orbiting sleigh
      s.dustTimer += dt;
      const dustInterval = this._reducedMotion ? 0.16 : 0.085;
      if (s.dustTimer >= dustInterval && this._santa360Dust.length < 44) {
        s.dustTimer = 0;
        const tailAz = normalizeYaw(s.azDeg + (s.direction === 'ltr' ? -5.5 : 5.5));
        this._santa360Dust.push({
          az: tailAz,
          el: s.elDeg + rand(-1.4, 1.4),
          vAz: (s.direction === 'ltr' ? -1 : 1) * rand(1, 2.5),
          vEl: rand(-0.6, 0.8),
          color: Math.random() < 0.6 ? '#ffe600' : '#00f5ff',
          age: 0,
          life: rand(0.65, 1.15),
        });
      }

      // Drop 1 automatic bonus parachute gift midway across the current viewport pass
      if (!s.midGiftDropped && s.inView && Math.abs(s.relAzDeg) <= 6) {
        s.midGiftDropped = true;
        this._spawnParachuteGifts(null, { az: s.azDeg, el: s.elDeg }, 1);
      } else if (s.midGiftDropped && Math.abs(s.relAzDeg) > 40) {
        s.midGiftDropped = false;
      }

      // Random auto sleigh bells with proximity volume based on relAzDeg
      if (s.age >= s.nextBellAt) {
        s.nextBellAt = s.age + rand(4.5, 8.0);
        const proximity = clamp(1 - (Math.abs(s.relAzDeg) / 180) * 0.78, 0.22, 1);
        this._emitSanta360SparklesAndNotes(s.azDeg, s.elDeg, false);
        if (this._onSantaBell && this.canvas) {
          const rect = this.canvas.getBoundingClientRect();
          try {
            this._onSantaBell({
              source: 'auto',
              x: rect.left + s.screenX + s.width * 0.5,
              y: rect.top + s.screenY + s.height * 0.5,
              proximity,
            });
          } catch {
            // Keep animation loop resilient if listener throws
          }
        }
      }
    }

    for (let i = this._santa360Dust.length - 1; i >= 0; i--) {
      const d = this._santa360Dust[i];
      d.age += dt;
      d.az = normalizeYaw(d.az + d.vAz * dt);
      d.el += d.vEl * dt;
      if (d.age >= d.life) this._santa360Dust.splice(i, 1);
    }
    for (let i = this._santa360Notes.length - 1; i >= 0; i--) {
      const n = this._santa360Notes[i];
      n.age += dt;
      n.az = normalizeYaw(n.az + (n.vAz + Math.sin(n.age * 6) * 2) * dt);
      n.el += n.vEl * dt;
      if (n.age >= n.life) this._santa360Notes.splice(i, 1);
    }
    for (let i = this._santa360Popups.length - 1; i >= 0; i--) {
      const pop = this._santa360Popups[i];
      pop.age += dt;
      pop.el += 3.6 * dt;
      if (pop.age >= pop.life) this._santa360Popups.splice(i, 1);
    }
  }

  spawnSantaNow(direction = 'ltr') {
    if (this._width <= 0 || this._height <= 0) {
      if (this.canvas) {
        this.resize();
      } else {
        return;
      }
    }
    const dir =
      direction === 'ltr' || direction === 'rtl'
        ? direction
        : Math.random() < 0.5
          ? 'ltr'
          : 'rtl';
    if (this._skyView.enabled) {
      const s = this._santa360;
      s.active = true;
      s.direction = dir;
      s.speedDegPerSec = (dir === 'ltr' ? 1 : -1) * rand(9.5, 11.5);
      s.azDeg = normalizeYaw(this._skyView.yawDeg + (dir === 'ltr' ? -18 : 18));
      s.baseElDeg = clamp(this._skyView.pitchDeg + 4, 24, 52);
      s.elDeg = s.baseElDeg;
      s.age = 0;
      s.hopTimer = 0;
      s.dustTimer = 0;
      s.midGiftDropped = false;
      s.nextBellAt = rand(2.5, 5.0);
      this._syncSanta360Projection();
      return;
    }
    this._spawnSanta(dir, true);
  }

  getSantaBounds() {
    if (!this.canvas) return { active: false };
    const rect = this.canvas.getBoundingClientRect();
    if (this._skyView.enabled) {
      const s = this._santa360;
      if (!s.active || !s.inView) return { active: false };
      return {
        active: true,
        x: rect.left + s.screenX,
        y: rect.top + s.screenY,
        width: s.width,
        height: s.height,
      };
    }
    if (!this._santa) {
      return { active: false };
    }
    const s = this._santa;
    return {
      active: true,
      x: rect.left + s.x,
      y: rect.top + s.renderY,
      width: s.width,
      height: s.height,
    };
  }

  hitTestSanta(clientX, clientY) {
    if (!this.canvas) return false;
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;

    if (this._skyView.enabled) {
      const s = this._santa360;
      if (!s.active || !s.inView) return false;
      const padX = Math.max(18, (48 - s.width) * 0.5);
      const padY = Math.max(18, (48 - s.height) * 0.5);
      return (
        lx >= s.screenX - padX &&
        lx <= s.screenX + s.width + padX &&
        ly >= s.screenY - padY &&
        ly <= s.screenY + s.height + padY
      );
    }

    if (!this._santa) return false;
    const s = this._santa;
    const padX = Math.max(18, (48 - s.width) * 0.5);
    const padY = Math.max(18, (48 - s.height) * 0.5);
    return (
      lx >= s.x - padX &&
      lx <= s.x + s.width + padX &&
      ly >= s.renderY - padY &&
      ly <= s.renderY + s.height + padY
    );
  }

  clickSanta(clientX, clientY) {
    if (!this.hitTestSanta(clientX, clientY)) return false;
    const rect = this.canvas.getBoundingClientRect();

    if (this._skyView.enabled) {
      const s = this._santa360;
      s.hopTimer = 0.55;
      this._syncSanta360Projection();
      this._emitSanta360SparklesAndNotes(s.azDeg, s.elDeg, true);
      this._spawnParachuteGifts(null, { az: s.azDeg, el: s.elDeg }, randInt(3, 4));
      this._santa360Popups.push({
        text: 'HO HO HO!',
        az: s.azDeg,
        el: s.elDeg + 6,
        age: 0,
        life: 1.45,
      });
      if (this._onSantaBell) {
        try {
          this._onSantaBell({
            source: 'click',
            x: rect.left + s.screenX + s.width * 0.5,
            y: rect.top + s.screenY + s.height * 0.4,
            proximity: 1,
          });
        } catch {
          // Keep animation loop resilient if listener throws
        }
      }
      return true;
    }

    const s = this._santa;
    const cx = s.x + s.width * 0.5;
    const cy = s.renderY + s.height * 0.4;

    s.hopTimer = 0.55;
    this._emitSantaSparklesAndNotes(cx, cy, true);
    this._spawnParachuteGifts({ x: cx, y: s.renderY + s.height * 0.72 }, null, randInt(3, 4));
    this._santaPopups.push({
      text: 'HO HO HO!',
      x: cx,
      y: s.renderY - PX * 4,
      age: 0,
      life: 1.45,
    });

    if (this._onSantaBell) {
      try {
        this._onSantaBell({
          source: 'click',
          x: rect.left + cx,
          y: rect.top + cy,
          proximity: 1,
        });
      } catch {
        // Keep animation loop resilient if listener throws
      }
    }
    return true;
  }

  getChargeBurstRadius(charge = 0) {
    const c = clamp(Number.isFinite(charge) ? charge : 0, 0, 1);
    const minDim =
      this._width > 0 && this._height > 0
        ? Math.min(this._width, this._height)
        : 600;
    const cap = Math.max(20, minDim * 0.36);
    const radius = MIN_CHARGE_RADIUS + (MAX_CHARGE_RADIUS - MIN_CHARGE_RADIUS) * c;
    return Math.min(radius, cap);
  }

  setChargePreview(preview) {
    if (!preview || !preview.active) {
      this._chargePreview = null;
      return;
    }
    const clientX = Number.isFinite(preview.clientX) ? preview.clientX : this._width * 0.5;
    const clientY = Number.isFinite(preview.clientY) ? preview.clientY : this._height * 0.35;
    const charge = clamp(Number.isFinite(preview.charge) ? preview.charge : 0, 0, 1);
    this._chargePreview = { active: true, clientX, clientY, charge };
  }

  launchAt(clientX, clientY, pattern = 'random', scale = 1) {
    if (!this.canvas || this._width <= 0 || this._height <= 0) return;

    const rect = this.canvas.getBoundingClientRect();
    const safePattern = VALID_PATTERNS.has(pattern) ? pattern : 'random';
    const safeScale = clamp(Number.isFinite(scale) ? scale : 1, 1, MAX_SCALE);

    let rocket;
    if (this._skyView.enabled) {
      let targetAz;
      let targetEl;
      if (Number.isFinite(clientX) && Number.isFinite(clientY)) {
        const u = this._unprojectScreen(clientX - rect.left, clientY - rect.top);
        targetAz = u.azDeg;
        targetEl = clamp(u.elDeg, 10, 84);
      } else {
        targetAz = normalizeYaw(this._skyView.yawDeg + rand(-28, 28));
        targetEl = clamp(this._skyView.pitchDeg + rand(-6, 18), 16, 72);
      }
      rocket = this._spawnSkyRocket(targetAz, targetEl, safePattern, true, safeScale);
    } else {
      let targetX;
      let targetY;

      if (Number.isFinite(clientX) && Number.isFinite(clientY)) {
        targetX = clientX - rect.left;
        targetY = clientY - rect.top;
      } else {
        targetX = rand(this._width * 0.14, this._width * 0.86);
        targetY = rand(this._height * 0.14, Math.max(this._height * 0.35, this._skylineTopPx - PX * 10));
      }

      const minX = PX * 8;
      const maxX = Math.max(minX + PX, this._width - PX * 8);
      const minY = Math.max(PX * 10, this._height * 0.1);
      const maxY = Math.max(minY + PX * 4, this._skylineTopPx - PX * 6);

      targetX = clamp(targetX, minX, maxX);
      targetY = clamp(targetY, minY, maxY);

      rocket = this._spawnRocket(targetX, targetY, safePattern, true, safeScale);
    }

    if (this._onLaunch && rocket) {
      try {
        this._onLaunch({
          scale: safeScale,
          duration: rocket.duration + rocket.apexPause,
          x: rocket.startX,
          y: rocket.startY,
        });
      } catch {
        // Keep animation loop resilient if listener throws
      }
    }
  }

  launchSalvo(count = 5) {
    if (!this.canvas || this._width <= 0 || this._height <= 0) return;

    const rawCount = Number.isFinite(count) ? Math.round(count) : 5;
    let safeCount = clamp(rawCount, 1, 18);
    if (this._reducedMotion) {
      safeCount = Math.max(2, Math.ceil(safeCount * 0.6));
    }

    if (this._skyView.enabled) {
      const sv = this._skyView;
      const span = Math.max(60, sv.fovXDeg * 1.15);
      for (let i = 0; i < safeCount; i++) {
        const frac = safeCount === 1 ? 0.5 : i / (safeCount - 1);
        const az = normalizeYaw(sv.yawDeg - span * 0.5 + frac * span + rand(-8, 8));
        const el = clamp(sv.pitchDeg + rand(-2, 22), 16, 68);
        let pattern = 'random';
        if (safeCount >= 4 && i === 1) pattern = 'six';
        else if (safeCount >= 4 && i === 2) pattern = 'seven';
        const delay = i * (this._reducedMotion ? 0.16 : 0.085) + rand(0, 0.04);
        this._scheduledLaunches.push({
          fireAt: this._elapsed + delay,
          isSky3D: true,
          az,
          el,
          pattern,
          fast: true,
          scale: 1,
        });
      }
      return;
    }

    const minX = this._width * 0.12;
    const maxX = this._width * 0.88;
    const span = Math.max(PX * 10, maxX - minX);
    const minY = Math.max(PX * 12, this._height * 0.14);
    const maxY = Math.max(minY + PX * 8, Math.min(this._height * 0.56, this._skylineTopPx - PX * 8));

    // Spread rockets evenly across sky slices with jitter for a wide arcade fan
    const indices = Array.from({ length: safeCount }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    for (let i = 0; i < safeCount; i++) {
      const slot = indices[i];
      const frac = safeCount === 1 ? 0.5 : slot / (safeCount - 1);
      const jitter = safeCount > 1 ? rand(-span / (safeCount * 3), span / (safeCount * 3)) : 0;
      const tx = clamp(minX + frac * span + jitter, PX * 8, this._width - PX * 8);
      const ty = rand(minY, maxY);

      let pattern = 'random';
      if (safeCount >= 4 && i === 1) {
        pattern = 'six';
      } else if (safeCount >= 4 && i === 2) {
        pattern = 'seven';
      }

      const delay = i * (this._reducedMotion ? 0.16 : 0.085) + rand(0, 0.04);
      this._scheduledLaunches.push({
        fireAt: this._elapsed + delay,
        tx,
        ty,
        pattern,
        fast: true,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Scene Construction (Sky, Moon, Stars, City Skyline)
  // ---------------------------------------------------------------------------

  _buildSkyline() {
    const cols = this._cols;
    const rows = this._rows;
    const isNarrow = this._width < 540;
    const isCompact = this._height <= 500;
    const groundRow = this._getTownGroundRow();

    // Keep enlarged festive town ~2x taller & richer while leaving open night sky for fireworks
    const maxNearH = isCompact
      ? clamp(Math.floor(rows * 0.27), 12, 26)
      : isNarrow
        ? clamp(Math.floor(rows * 0.25), 16, 42)
        : clamp(Math.floor(rows * 0.28), 18, 48);
    const minNearH = Math.max(10, Math.floor(maxNearH * 0.46));
    const maxFarH = isCompact
      ? clamp(Math.floor(rows * 0.31), 15, 30)
      : isNarrow
        ? clamp(Math.floor(rows * 0.29), 20, 48)
        : clamp(Math.floor(rows * 0.32), 22, 56);

    // Far silhouette layer
    this._farBuildings = [];
    let fx = 0;
    let highestFarRoofRow = rows - minNearH;
    while (fx < cols) {
      const bw = randInt(11, 24);
      const bh = randInt(Math.max(minNearH + 2, 11), maxFarH);
      const gy = rows - bh;
      if (gy < highestFarRoofRow) highestFarRoofRow = gy;
      const hasStep = Math.random() < 0.5 && bw >= 14;
      this._farBuildings.push({
        gx: fx,
        gw: Math.min(bw, cols - fx),
        gh: bh,
        gy,
        hasStep,
      });
      fx += bw - randInt(0, 3);
    }

    // Near foreground festive town skyline with snow caps, icicles, chimneys, wreaths, shopfronts & string lights
    this._buildings = [];
    let nx = 0;
    let highestRoofRow = rows - minNearH;
    const rng = createRng(20271225 + cols * 7);

    while (nx < cols) {
      const bw = isNarrow ? (9 + Math.floor(rng() * 8)) : (11 + Math.floor(rng() * 12));
      const actualW = Math.min(bw, cols - nx);
      const bh = minNearH + Math.floor(rng() * Math.max(1, maxNearH - minNearH + 1));
      const gy = rows - bh;
      if (gy < highestRoofRow) highestRoofRow = gy;

      const roofStyle = rng();
      const antenna =
        roofStyle < 0.2 && actualW >= 10
          ? {
              gx: nx + Math.floor(actualW / 2),
              height: 4 + Math.floor(rng() * 3),
              blinkPhase: rng() * Math.PI * 2,
            }
          : null;

      const chimney =
        !antenna && roofStyle >= 0.2 && roofStyle < 0.58 && actualW >= 9
          ? {
              gx: nx + 1 + Math.floor(rng() * Math.max(1, actualW - 5)),
              h: 3 + Math.floor(rng() * 2),
              phase: rng() * Math.PI * 2,
            }
          : null;

      const waterTower =
        !antenna && !chimney && roofStyle >= 0.58 && roofStyle < 0.72 && actualW >= 12
          ? { gx: nx + 2 + Math.floor(rng() * Math.max(1, actualW - 7)) }
          : null;

      const steppedCrown =
        !antenna && !waterTower && roofStyle >= 0.72 && actualW >= 11;

      const hasLedge = bh >= 22 && rng() < 0.62;

      // Ground-floor festive shopfront awning or cozy arched doorway
      const awning =
        actualW >= 12 && bh >= 16 && rng() < 0.55
          ? {
              stripeColor: rng() < 0.65 ? '#ff2e55' : '#178a42',
            }
          : null;

      const door =
        !awning && actualW >= 10 && bh >= 12 && rng() < 0.65
          ? {
              gx: nx + Math.floor(actualW / 2) - 1,
            }
          : null;

      // Longer pixel icicles under snow-capped roof eaves
      const icicles = [];
      for (let ix = nx + 1; ix < nx + actualW - 1; ix += 2) {
        if (rng() < 0.52) {
          const r = rng();
          icicles.push({ gx: ix, len: r < 0.28 ? 3 : r < 0.68 ? 2 : 1 });
        }
      }

      // Larger 5x5 evergreen holiday wreath with red bow on wider facades
      const wreath =
        actualW >= 11 && bh >= 15 && rng() < 0.65
          ? { gx: nx + Math.floor(actualW / 2) - 2, gy: gy + 4 }
          : null;

      // 2x2 framed holiday window grid (clear of ground-floor awning/door & plaza strip)
      const windows = [];
      const winBottomLimit = groundRow - (awning ? 8 : door ? 6 : 5);
      for (let wy = gy + 4; wy <= winBottomLimit; wy += 4) {
        for (let wx = nx + 2; wx < nx + actualW - 3; wx += 4) {
          if (
            wreath &&
            wx + 1 >= wreath.gx - 1 &&
            wx <= wreath.gx + 5 &&
            wy + 1 >= wreath.gy - 1 &&
            wy <= wreath.gy + 5
          ) {
            continue;
          }
          if (rng() < 0.78) {
            windows.push({
              gx: wx,
              gy: wy,
              lit: rng() < (this._mode === 'celebration' ? 0.82 : 0.6),
              color: WINDOW_COLORS[Math.floor(rng() * WINDOW_COLORS.length)],
              mullion: rng() < 0.58,
            });
          }
        }
      }

      // Larger 5x6 glowing indoor parlor tree silhouette on wide ground floors without awnings
      const miniTree =
        !awning && actualW >= 13 && bh >= 16 && rng() < 0.48
          ? { gx: nx + actualW - 6, gy: groundRow - 6 }
          : null;

      this._buildings.push({
        gx: nx,
        gw: actualW,
        gh: bh,
        gy,
        antenna,
        chimney,
        waterTower,
        steppedCrown,
        hasLedge,
        awning,
        door,
        icicles,
        wreath,
        miniTree,
        windows,
        lightsOffset: Math.floor(rng() * HOLIDAY_LIGHT_COLORS.length),
      });

      nx += actualW;
    }

    // Catenary festive garland light strings between neighboring rooftops
    this._garlandSwags = [];
    for (let i = 0; i < this._buildings.length - 1; i++) {
      const a = this._buildings[i];
      const b = this._buildings[i + 1];
      if (Math.abs(a.gy - b.gy) <= 10 && (i % 2 === 0 || rng() < 0.58)) {
        this._garlandSwags.push({
          x0: (a.gx + a.gw - 1) * PX,
          y0: (a.gy + 1) * PX,
          x1: (b.gx + 1) * PX,
          y1: (b.gy + 1) * PX,
          sag: PX * (2.6 + rng() * 2.2),
          phase: i * 1.3,
        });
      }
    }

    this._skylineTopPx = Math.max(PX * 16, highestRoofRow * PX);
    this._farSkylineTopPx = Math.max(PX * 16, highestFarRoofRow * PX);
    this._initSnowDriftsFlat(true);
    this._buildTownProps();
    this._buildSnowflakes();
  }

  _buildTownProps() {
    const cols = this._cols;
    const isNarrow = this._width < 540;
    const isCompact = this._height <= 500;
    const isWide = this._width >= 1500;
    const hasWings = this._width >= 1600;
    const groundRow = this._getTownGroundRow();
    const groundY = groundRow * PX;
    const centerCol = Math.round(cols * 0.5);

    // 1. Giant Decorated Christmas Tree (left-center plaza landmark, balanced pixel-capped spacing on ultrawide!)
    const treeHeightCells = isCompact ? 22 : isNarrow ? 30 : 39;
    const treeBaseCells = isCompact ? 17 : isNarrow ? 20 : 28;
    const coreOffsetCols = clamp(Math.round(cols * 0.25), 96, 128);
    const treeCenterCol = isWide
      ? clamp(centerCol - coreOffsetCols, Math.ceil(treeBaseCells * 0.5) + 4, Math.max(10, centerCol - 48))
      : clamp(
          Math.round(cols * (isNarrow ? 0.14 : 0.17)),
          Math.ceil(treeBaseCells * 0.5) + 1,
          Math.max(10, cols - 10)
        );
    const treeCx = treeCenterCol * PX;
    const treeBaseW = treeBaseCells * PX;
    const treeTopY = groundY - treeHeightCells * PX;

    const treeProp = {
      type: 'tree',
      id: 'tree',
      cx: treeCx,
      heightCells: treeHeightCells,
      baseCells: treeBaseCells,
      groundY,
      x: treeCx - treeBaseW * 0.55,
      y: treeTopY - PX * 5,
      w: treeBaseW * 1.1,
      h: (treeHeightCells + 5) * PX,
    };

    // 2. Town Hall Clock Tower with Live Countdown Clock & Swinging Holiday Bell (right-center)
    const towerHeightCells = isCompact ? 24 : isNarrow ? 37 : 47;
    const towerBodyCells = isCompact ? 12 : isNarrow ? 14 : 18;
    const spireExtra = towerBodyCells <= 14 ? 7 : 10;
    const towerCenterCol = isWide
      ? clamp(centerCol + coreOffsetCols, Math.min(cols - 10, centerCol + 48), Math.max(10, cols - Math.ceil(towerBodyCells * 0.5) - 4))
      : clamp(
          Math.round(cols * (isNarrow ? 0.86 : 0.83)),
          10,
          Math.max(10, cols - Math.ceil(towerBodyCells * 0.5) - 2)
        );
    const towerCx = towerCenterCol * PX;
    const towerW = (towerBodyCells + 4) * PX;
    const towerTopY = groundY - towerHeightCells * PX;
    const bellY = towerTopY + PX * (isCompact ? 6 : 9);

    const bellProp = {
      type: 'bell',
      id: 'bell',
      cx: towerCx,
      heightCells: towerHeightCells,
      bodyCells: towerBodyCells,
      groundY,
      bellY,
      x: towerCx - towerW * 0.5,
      y: towerTopY - PX * spireExtra,
      w: towerW,
      h: (towerHeightCells + spireExtra) * PX,
    };

    // 3. Glowing "2027" Festive Arch / Banner spanning town square
    const bannerCx = centerCol * PX;
    const bannerSpanCells = isCompact
      ? clamp(Math.floor(cols * 0.28), 34, 46)
      : isNarrow
        ? clamp(Math.floor(cols * 0.4), 32, 40)
        : clamp(Math.floor(cols * 0.28), 46, 62);
    const bannerW = bannerSpanCells * PX;
    const bannerH = (isCompact ? 15 : isNarrow ? 20 : 24) * PX;
    const bannerTopY = groundY - bannerH;

    const bannerProp = {
      type: 'banner',
      id: 'banner',
      cx: bannerCx,
      groundY,
      spanW: bannerW,
      heightPx: bannerH,
      x: bannerCx - bannerW * 0.5 - PX,
      y: bannerTopY - PX * 3,
      w: bannerW + PX * 2,
      h: bannerH + PX * 3,
    };

    // 3b. Wide / Ultrawide Wing District Landmarks (>= 1600px) & Decorated Plaza Evergreen Pines
    const wingProps = [];
    let marketGazeboProp = null;
    let toyWorkshopProp = null;
    this._plazaPines = [];

    if (hasWings) {
      // Left Wing: Cozy Festive Winter Market Gazebo (striped awning, warm lights, steaming cocoa barrels, clickable!)
      const gazeboW = (isCompact ? 22 : 28) * PX;
      const gazeboH = (isCompact ? 18 : 24) * PX;
      const leftZoneMax = treeProp.x - PX * 8;
      const marketCx = snap(clamp(Math.round(leftZoneMax * 0.5), gazeboW * 0.5 + PX * 6, Math.max(gazeboW * 0.5 + PX * 6, leftZoneMax - gazeboW * 0.5)));
      marketGazeboProp = {
        type: 'market_gazebo',
        id: 'market_gazebo',
        cx: marketCx,
        groundY,
        x: marketCx - gazeboW * 0.5,
        y: groundY - gazeboH,
        w: gazeboW,
        h: gazeboH,
      };
      wingProps.push(marketGazeboProp);

      // Right Wing: North Pole Toy Workshop / Candy-Cane Gazebo (glowing windows, festive beacon, clickable!)
      const workshopW = (isCompact ? 24 : 30) * PX;
      const workshopH = (isCompact ? 21 : 28) * PX;
      const rightZoneMin = bellProp.x + bellProp.w + PX * 8;
      const workshopCx = snap(clamp(Math.round((rightZoneMin + this._width) * 0.5), Math.min(this._width - workshopW * 0.5 - PX * 6, rightZoneMin + workshopW * 0.5), this._width - workshopW * 0.5 - PX * 6));
      toyWorkshopProp = {
        type: 'toy_workshop',
        id: 'toy_workshop',
        cx: workshopCx,
        groundY,
        x: workshopCx - workshopW * 0.5,
        y: groundY - workshopH,
        w: workshopW,
        h: workshopH,
      };
      wingProps.push(toyWorkshopProp);

      // Extra decorated Plaza Evergreen Pines framing left & right holiday wings
      const pineCandidates = [];
      if (this._width >= 2400) {
        pineCandidates.push(
          { x: Math.round(marketGazeboProp.x * 0.45), hCells: 18 },
          { x: Math.round((marketGazeboProp.x + marketGazeboProp.w + treeProp.x) * 0.5), hCells: 16 },
          { x: Math.round((bellProp.x + bellProp.w + toyWorkshopProp.x) * 0.5), hCells: 16 },
          { x: Math.round((toyWorkshopProp.x + toyWorkshopProp.w + this._width) * 0.5), hCells: 18 }
        );
        if (this._width >= 3000) {
          pineCandidates.push(
            { x: Math.round(marketGazeboProp.x * 0.18), hCells: 14 },
            { x: Math.round(this._width - marketGazeboProp.x * 0.18), hCells: 14 }
          );
        }
      } else {
        pineCandidates.push(
          { x: Math.round(PX * 12), hCells: 15 },
          { x: Math.round(this._width - PX * 12), hCells: 15 }
        );
      }
      for (let pi = 0; pi < pineCandidates.length; pi++) {
        const pc = pineCandidates[pi];
        const px = snap(clamp(pc.x, PX * 8, this._width - PX * 8));
        const collides = [treeProp, bellProp, bannerProp, ...wingProps].some(
          (lp) => px >= lp.x - PX * 5 && px <= lp.x + lp.w + PX * 5
        );
        if (!collides) {
          this._plazaPines.push({
            x: px,
            hCells: isCompact ? Math.max(12, pc.hCells - 4) : pc.hCells,
            phase: pi * 1.7,
          });
        }
      }
    }

    const majorLandmarks = [treeProp, bellProp, bannerProp, ...wingProps];
    const isNearMajorLandmark = (px, marginPx) =>
      majorLandmarks.some((lp) => px >= lp.x - marginPx && px <= lp.x + lp.w + marginPx);

    // 4. Cute 8-Bit Snowmen along the snowy plaza (3 on desktop, scaling up to 7 on 3440px ultrawide!)
    if (isWide) {
      const targetSnowmen = clamp(Math.round(this._width / 480), 4, 7);
      const smScarfPool = ['#ff3b7f', '#00f5ff', '#39ff14', '#ffe600', '#c85cff', '#ff7a00', '#ff3b7f'];
      const smHats = ['top', 'santa', 'beanie', 'elf'];
      this._snowmen = [];
      for (let i = 0; i < targetSnowmen; i++) {
        const frac = (i + 0.5) / targetSnowmen;
        let sx = snap(clamp(Math.round(this._width * frac), PX * 10, this._width - PX * 10));
        // Nudge slightly if sitting directly on top of a landmark doorway center
        if (isNearMajorLandmark(sx, PX * 2)) {
          const leftTry = snap(clamp(sx - PX * 16, PX * 10, this._width - PX * 10));
          const rightTry = snap(clamp(sx + PX * 16, PX * 10, this._width - PX * 10));
          if (!isNearMajorLandmark(leftTry, PX * 2)) sx = leftTry;
          else if (!isNearMajorLandmark(rightTry, PX * 2)) sx = rightTry;
        }
        this._snowmen.push({
          id: `snowman-${i}`,
          x: sx,
          y: groundY,
          hatStyle: smHats[i % smHats.length],
          scarfColor: smScarfPool[i % smScarfPool.length],
          hopTimer: 0,
        });
      }
    } else {
      const snowmanFracs = isNarrow ? [0.28, 0.72] : [0.07, 0.34, 0.66];
      this._snowmen = snowmanFracs.map((frac, idx) => {
        const sx = clamp(Math.round(cols * frac), 6, Math.max(7, cols - 7)) * PX;
        return {
          id: `snowman-${idx}`,
          x: sx,
          y: groundY,
          hatStyle: idx % 2 === 0 ? 'top' : 'santa',
          scarfColor: idx === 0 ? '#ff3b7f' : idx === 1 ? '#00f5ff' : '#39ff14',
          hopTimer: 0,
        };
      });
    }

    // Remap any player-built snowmen smoothly to current viewport width & groundY
    for (const bsm of this._builtSnowmen) {
      if (Number.isFinite(bsm.xNorm)) {
        bsm.x = snap(clamp(bsm.xNorm * this._width, PX * 8, Math.max(PX * 10, this._width - PX * 8)));
      }
      bsm.y = groundY;
    }

    // 5. Cozy ornate pixel streetlamps framing the plaza (every ~235-255px on wide/ultrawide!)
    if (isNarrow) {
      this._streetlamps = [0.035, 0.965].map((frac) => clamp(Math.round(cols * frac), 3, Math.max(4, cols - 4)) * PX);
    } else if (isWide) {
      const lampCount = clamp(Math.round(this._width / 245), 6, 15);
      this._streetlamps = [];
      for (let i = 0; i < lampCount; i++) {
        const frac = lampCount === 1 ? 0.5 : i / (lampCount - 1);
        let lx = snap(clamp(PX * 10 + frac * Math.max(PX * 10, this._width - PX * 20), PX * 5, this._width - PX * 6));
        if (majorLandmarks.some((lp) => Math.abs(lx - lp.cx) < PX * 10)) {
          lx = snap(clamp(lx + (i % 2 === 0 ? -PX * 14 : PX * 14), PX * 5, this._width - PX * 6));
        }
        this._streetlamps.push(lx);
      }
    } else {
      const lampFracs = [0.03, 0.28, 0.72, 0.97];
      this._streetlamps = lampFracs.map((frac) => clamp(Math.round(cols * frac), 3, Math.max(4, cols - 4)) * PX);
    }

    // 6. Festive Villagers & Caroler Choirs (scales proportionally up to ~24 lively villagers on 3440px!)
    const villagerCount = isNarrow ? 5 : clamp(Math.round(this._width / 145), 8, 24);
    const carolerAnchors = [treeCx];
    if (marketGazeboProp) carolerAnchors.push(marketGazeboProp.cx);
    if (toyWorkshopProp) carolerAnchors.push(toyWorkshopProp.cx);
    const carolerCount = isNarrow ? 2 : hasWings ? Math.min(9, carolerAnchors.length * 3) : 3;
    const coatColors = ['#ff2e55', '#00b8cc', '#39ff14', '#c85cff', '#ff7a00', '#ffe600'];
    this._villagers = [];
    for (let i = 0; i < villagerCount; i++) {
      const isCaroler = i < carolerCount;
      let baseX;
      if (isCaroler) {
        const groupIdx = hasWings ? Math.floor(i / 3) % carolerAnchors.length : 0;
        const memberIdx = hasWings ? i % 3 : i;
        const groupSize = hasWings ? 3 : carolerCount;
        const anchorX = carolerAnchors[groupIdx];
        baseX = clamp(
          anchorX + (memberIdx - (groupSize - 1) / 2) * PX * 6 + (isNarrow ? PX * 2 : PX * 10),
          PX * 6,
          this._width - PX * 6
        );
      } else {
        const strollerIdx = i - carolerCount;
        const strollerTotal = Math.max(1, villagerCount - carolerCount);
        const sliceX = ((strollerIdx + 0.5) / strollerTotal) * this._width;
        baseX = clamp(sliceX + rand(-this._width * 0.04, this._width * 0.04), PX * 6, Math.max(PX * 10, this._width - PX * 6));
      }
      this._villagers.push({
        x: baseX,
        dir: i % 2 === 0 ? 1 : -1,
        speed: isCaroler ? 0 : rand(18, 32),
        coat: coatColors[i % coatColors.length],
        scarf: HOLIDAY_LIGHT_COLORS[(i + 2) % HOLIDAY_LIGHT_COLORS.length],
        hatStyle: i % 3 === 1 ? 'beanie' : 'santa',
        isCaroler,
        phase: i * 1.17,
        jumpY: 0,
        waveArms: false,
        bubble: null,
        lastBubbleText: null,
      });
    }

    // Store clickable bounding boxes (larger props first; snowmen pushed last so they win overlaps)
    this._townProps = [treeProp, bellProp, bannerProp, ...wingProps];
    for (const sm of this._snowmen) {
      this._townProps.push({
        type: 'snowman',
        id: sm.id,
        ref: sm,
        cx: sm.x,
        x: sm.x - PX * 6,
        y: groundY - PX * 15,
        w: PX * 12,
        h: PX * 15,
      });
    }

    this._syncUpgradeProps();
    this._applyUnlockedHatsToVillagers();
    this._syncCustomVillager(false);
    if (this._wishLanternData.length > 0 && this._wishLanternsFlat.length === 0) {
      this._rebuildFlatWishLanterns();
    }
    this._attachWishDataToSky360Lanterns();
  }

  _syncUpgradeProps() {
    // Strip previously added upgrade entries, preserving base landmarks and snowmen
    this._townProps = this._townProps.filter(
      (p) => p.type !== 'cocoa_stand' && p.type !== 'ice_rink'
    );
    if (this._width <= 0 || this._height <= 0) return;

    const isNarrow = this._width < 540;
    const isWide = this._width >= 1500;
    const isCompact = this._height <= 500;
    const groundY = this._getTownGroundY();
    const treeProp = this._townProps.find((p) => p.type === 'tree');
    const bannerProp = this._townProps.find((p) => p.type === 'banner');
    const bellProp = this._townProps.find((p) => p.type === 'bell');
    const snowmen = this._snowmen || [];

    if (this._townUpgrades.cocoaStand) {
      // Cozy Hot Cocoa Booth cleanly tucked between Tree & Banner on desktop/ultrawide
      const boothCellsW = isCompact ? 11 : 13;
      const boothCellsH = isCompact ? 9 : 11;
      const boothW = boothCellsW * PX;
      const boothH = boothCellsH * PX;
      let cx = Math.round(this._width * (isNarrow ? 0.23 : 0.265));
      if (isWide && treeProp && bannerProp) {
        cx = Math.round((treeProp.x + treeProp.w + bannerProp.x) * 0.5);
      } else if (treeProp && !isNarrow && snowmen.length >= 2) {
        const leftBound = treeProp.x + treeProp.w + PX * 2;
        const rightBound = snowmen[1].x - PX * 8;
        if (rightBound - leftBound >= boothW * 0.7) {
          cx = Math.round((leftBound + rightBound) * 0.5);
        } else {
          cx = Math.round(this._width * 0.24);
        }
      } else if (isNarrow && snowmen.length >= 1) {
        cx = clamp(Math.round(this._width * 0.23), Math.ceil(boothW * 0.5) + PX, Math.max(PX * 10, snowmen[0].x - PX * 4));
      }
      cx = snap(clamp(cx, boothW * 0.5 + PX * 2, Math.max(boothW * 0.5 + PX * 2, this._width - boothW * 0.5 - PX * 2)));
      this._townProps.push({
        type: 'cocoa_stand',
        id: 'cocoa_stand',
        cx,
        groundY,
        x: cx - boothW * 0.5,
        y: groundY - boothH,
        w: boothW,
        h: boothH,
      });
    }

    if (this._townUpgrades.iceRink) {
      // Shimmering icy-cyan pixel skating patch along center-right plaza
      const rinkCellsW = isCompact ? 14 : isNarrow ? 14 : 18;
      const rinkW = rinkCellsW * PX;
      const rinkH = PX * (isCompact ? 5 : 6);
      let cx = Math.round(this._width * (isNarrow ? 0.78 : 0.615));
      if (isWide && bannerProp && bellProp) {
        cx = Math.round((bannerProp.x + bannerProp.w + bellProp.x) * 0.5);
      } else if (!isNarrow && bannerProp && bellProp && snowmen.length >= 3) {
        const gapLeft = bannerProp.x + bannerProp.w + PX;
        const gapRight = snowmen[2].x - PX * 7;
        const altLeft = snowmen[2].x + PX * 7;
        const altRight = bellProp.x - PX * 2;
        if (gapRight - gapLeft >= rinkW * 0.85) {
          cx = Math.round((gapLeft + gapRight) * 0.5);
        } else if (altRight - altLeft >= rinkW * 0.85) {
          cx = Math.round((altLeft + altRight) * 0.5);
        } else {
          cx = Math.round(this._width * 0.62);
        }
      } else if (isNarrow && bellProp && snowmen.length >= 2) {
        const leftB = snowmen[1].x + PX * 5;
        const rightB = bellProp.x - PX;
        if (rightB - leftB >= rinkW * 0.7) {
          cx = Math.round((leftB + rightB) * 0.5);
        }
      }
      cx = snap(clamp(cx, rinkW * 0.5 + PX * 2, Math.max(rinkW * 0.5 + PX * 2, this._width - rinkW * 0.5 - PX * 2)));
      // Keep ice rink grounded right on the snowy plaza band
      this._townProps.push({
        type: 'ice_rink',
        id: 'ice_rink',
        cx,
        groundY,
        x: cx - rinkW * 0.5,
        y: groundY - PX * 3,
        w: rinkW,
        h: Math.max(rinkH, PX * 6),
      });
    }
  }

  _buildSnowflakes() {
    const area = Math.max(1, this._width * this._height);
    // Raise cap smoothly up to 220 normal / 340 blizzard on ultrawide displays
    const baseTarget = clamp(Math.round(area / 15500), 54, 220);
    const isBlizzard = this._weather === 'blizzard';
    const isGolden = this._weather === 'golden';
    const target = isBlizzard ? Math.min(340, Math.round(baseTarget * 1.65)) : baseTarget;
    const goldPalette = ['#ffe66d', '#fff7a8', '#ffffff', '#ffe600'];
    const bgSnowPalette = ['#9ec7f5', '#b9dcff', '#8fbce8'];
    this._snowflakes = [];
    for (let i = 0; i < target; i++) {
      // Split flat falling snow into background (behind buildings) & foreground (collides with snowdrifts!)
      const isBg = i % 5 < 2;
      const baseVy = isBlizzard ? rand(62, 118) : isGolden ? rand(20, 44) : rand(18, 46);
      this._snowflakes.push({
        layer: isBg ? 'bg' : 'fg',
        x: rand(0, this._width),
        y: rand(0, this._height),
        vx: isBlizzard ? rand(110, 195) * (isBg ? 0.72 : 1) : 0,
        vy: baseVy * (isBg ? 0.68 : 1),
        swayAmp: (isBlizzard ? rand(4, 10) : rand(8, 22)) * (isBg ? 0.7 : 1),
        swayFreq: rand(0.9, 2.1),
        phase: rand(0, Math.PI * 2),
        size: isBg ? 1 : isGolden ? (Math.random() < 0.34 ? 2 : 1) : Math.random() < 0.24 ? 2 : 1,
        alpha: isBg ? 0.68 : 1,
        color: isGolden ? pick(goldPalette) : isBg ? pick(bgSnowPalette) : pick(SNOW_COLORS),
      });
    }
  }

  _buildStars() {
    this._stars = [];
    const highestTopPx = Math.min(this._skylineTopPx, this._farSkylineTopPx || this._skylineTopPx);
    const maxStarRow = Math.max(6, Math.floor(highestTopPx / PX) - 3);
    const areaCells = this._cols * maxStarRow;
    const count = clamp(Math.floor(areaCells / 260), 32, 240);

    // Position crescent moon in upper right, safely below top HUD bar
    const moonX = clamp(Math.floor(this._cols * 0.84), 8, Math.max(8, this._cols - 18));
    const moonY = clamp(Math.max(16, Math.floor(this._rows * 0.13)), 10, Math.max(12, maxStarRow - 14));
    this._moonPos = { gx: moonX, gy: moonY };

    for (let i = 0; i < count; i++) {
      const gx = randInt(1, Math.max(2, this._cols - 2));
      const gy = randInt(1, Math.max(2, maxStarRow));

      // Keep stars clear of the moon sprite area
      if (
        gx >= moonX - 2 &&
        gx <= moonX + 14 &&
        gy >= moonY - 2 &&
        gy <= moonY + 14
      ) {
        continue;
      }

      this._stars.push({
        gx,
        gy,
        isCross: Math.random() < 0.16,
        color: pick(STAR_COLORS),
        phase: rand(0, Math.PI * 2),
        speed: rand(1.1, 3.2),
      });
    }

    // Add one cute twinkling companion star nestled inside the crescent moon
    this._stars.push({
      gx: moonX + 10,
      gy: moonY + 6,
      isCross: true,
      color: '#ffe66d',
      phase: 0,
      speed: 2.2,
    });
  }

  _buildBackgroundCache() {
    if (typeof document === 'undefined') {
      this._bgCanvas = null;
      this._bgCtx = null;
      return;
    }

    if (!this._bgCanvas) {
      this._bgCanvas = document.createElement('canvas');
      this._bgCtx = this._bgCanvas.getContext('2d', { alpha: false });
    }

    this._bgCanvas.width = this._width;
    this._bgCanvas.height = this._height;
    const bctx = this._bgCtx;
    bctx.imageSmoothingEnabled = false;

    const bandCount = SKY_BANDS.length;
    const rows = this._rows;
    const cols = this._cols;

    // 1. Stepped 8-bit sky bands with classic 1-row checkerboard pixel dither
    for (let i = 0; i < bandCount; i++) {
      const yStart = Math.floor((i * rows) / bandCount);
      const yEnd = Math.floor(((i + 1) * rows) / bandCount);
      bctx.fillStyle = SKY_BANDS[i];
      bctx.fillRect(0, yStart * PX, this._width, (yEnd - yStart + 1) * PX);

      if (i > 0 && yStart > 0) {
        // Checkerboard dither seam between previous band and current band
        bctx.fillStyle = SKY_BANDS[i];
        const seamRowAbove = yStart - 1;
        for (let gx = 0; gx < cols; gx += 2) {
          bctx.fillRect(gx * PX, seamRowAbove * PX, PX, PX);
        }
        bctx.fillStyle = SKY_BANDS[i - 1];
        for (let gx = 1; gx < cols; gx += 2) {
          bctx.fillRect(gx * PX, yStart * PX, PX, PX);
        }
      }
    }

    // 2. Cute 8-bit pixel-art crescent moon
    const { gx: mx, gy: my } = this._moonPos;
    for (let r = 0; r < MOON_BITMAP.length; r++) {
      const line = MOON_BITMAP[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch !== '.') {
          bctx.fillStyle = MOON_COLORS[ch];
          bctx.fillRect((mx + c) * PX, (my + r) * PX, PX, PX);
        }
      }
    }

    // Far city skyline is rendered dynamically inside the unified pannable 360° horizon.
  }

  // ---------------------------------------------------------------------------
  // Rocket & Pattern Spawning
  // ---------------------------------------------------------------------------

  _pickPatternForMode() {
    if (this._mode === 'celebration') {
      const pool = [
        'six',
        'seven',
        'starburst',
        'six',
        'seven',
        'ring',
        'willow',
        'heart',
        'starburst',
        'six',
        'seven',
      ];
      return pick(pool);
    }
    if (this._mode === 'countdown_final') {
      return pick(['starburst', 'ring', 'six', 'seven', 'starburst', 'willow', 'heart']);
    }
    return pick(['starburst', 'ring', 'willow', 'heart', 'starburst', 'six', 'seven']);
  }

  _pinParticlesToSky(startIdx, azDeg, elDeg) {
    for (let i = startIdx; i < this._particles.length; i++) {
      const p = this._particles[i];
      p.isSky3D = true;
      p.az = azDeg;
      p.el = elDeg;
      p.prevAz = azDeg;
      p.prevEl = elDeg;
      p.vAz = p.vx * SKY_DEG_PER_PX;
      p.vEl = -p.vy * SKY_DEG_PER_PX;
      p.gravityEl = p.gravity * SKY_DEG_PER_PX;
      const proj = this._projectSky(azDeg, elDeg);
      p.x = proj.sx;
      p.y = proj.sy;
      p.prevX = proj.sx;
      p.prevY = proj.sy;
    }
  }

  _spawnMortarPuff(x, y, palette, scale, skyOrigin = null) {
    const chargeNorm = clamp((scale - 1) / (MAX_SCALE - 1), 0, 1);
    if (!this._reducedMotion) {
      const flash = {
        x,
        y: y - PX,
        color: '#ffe600',
        light: '#ffffff',
        age: 0,
        life: 0.24,
        radiusCells: Math.round(5 + chargeNorm * 5),
      };
      if (skyOrigin) {
        flash.isSky3D = true;
        flash.az = skyOrigin.az;
        flash.el = skyOrigin.el;
      }
      this._flashes.push(flash);
      if (this._flashes.length > 10) {
        this._flashes.shift();
      }
    }

    const puffCount = Math.round((this._reducedMotion ? 5 : 8) + chargeNorm * 6);
    this._reserveParticles(puffCount, scale);
    const pStartIdx = this._particles.length;
    for (let i = 0; i < puffCount; i++) {
      const spreadAngle = -Math.PI * 0.5 + rand(-0.68, 0.68);
      const speed = rand(38, 105 + chargeNorm * 45);
      this._particles.push({
        x: x + rand(-PX, PX),
        y: y - PX,
        prevX: x,
        prevY: y,
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed,
        color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffe600' : palette.main,
        light: '#ffffff',
        dark: '#ff7a00',
        age: 0,
        life: rand(0.28, 0.52),
        gravity: 90,
        drag: 3.4,
        size: i % 4 === 0 && scale >= 2.0 ? 2 : 1,
        twinkle: true,
        trail: false,
        isSmoke: true,
      });
    }
    if (skyOrigin) {
      this._pinParticlesToSky(pStartIdx, skyOrigin.az, skyOrigin.el);
    }
  }

  _spawnSkyRocket(targetAz, targetEl, pattern = 'random', fast = false, scale = 1, opts = {}) {
    const safeTargetAz = normalizeYaw(targetAz);
    const safeTargetEl = clamp(targetEl, 10, 84);
    const startAz = normalizeYaw(safeTargetAz + rand(-4.5, 4.5));
    const startEl = 0.5;
    const startProj = this._projectSky(startAz, startEl);
    const targetProj = this._projectSky(safeTargetAz, safeTargetEl);

    const rocket = this._spawnRocket(
      targetProj.sx,
      targetProj.sy,
      pattern,
      fast,
      scale,
      { startAz, startEl, targetAz: safeTargetAz, targetEl: safeTargetEl, startX: startProj.sx, startY: startProj.sy },
      opts
    );
    return rocket;
  }

  _spawnRocket(targetX, targetY, pattern = 'random', fast = false, scale = 1, skySpec = null, opts = {}) {
    if (this._rockets.length >= MAX_ROCKETS) {
      this._rockets.shift();
    }

    const isRemote = Boolean(opts && opts.isRemote);
    const safeScale = isRemote
      ? clamp(Number.isFinite(scale) ? scale : 0.9, 0.78, 1.05)
      : clamp(Number.isFinite(scale) ? scale : 1, 1, MAX_SCALE);
    const chargeNorm = isRemote ? 0 : clamp((safeScale - 1) / (MAX_SCALE - 1), 0, 1);
    const resolvedPattern =
      pattern === 'random' || !VALID_PATTERNS.has(pattern)
        ? this._pickPatternForMode()
        : pattern;

    const startX = skySpec ? skySpec.startX : clamp(targetX + rand(-48, 48), PX * 4, this._width - PX * 4);
    const startY = skySpec ? skySpec.startY : this._height - PX * 2;
    const baseTravel = fast ? rand(0.30, 0.42) : rand(0.45, 0.72);
    const extraAscent = chargeNorm * (this._reducedMotion ? 1.02 : 1.54);
    const travelTime = baseTravel + extraAscent;
    const easePow = 1.8 + chargeNorm * 1.4;
    const apexPause =
      chargeNorm > 0.18
        ? chargeNorm * (this._reducedMotion ? 0.12 : 0.22)
        : 0;
    const palette = pick(PALETTE);

    if (!isRemote && safeScale >= 1.35) {
      this._spawnMortarPuff(
        startX,
        startY,
        palette,
        safeScale,
        skySpec ? { az: skySpec.startAz, el: skySpec.startEl } : null
      );
    }

    const rocket = {
      startX,
      startY,
      x: startX,
      y: startY,
      targetX,
      targetY,
      age: 0,
      duration: travelTime,
      easePow,
      apexPause,
      chargeNorm,
      inApexHang: false,
      pattern: resolvedPattern,
      palette,
      scale: safeScale,
      isRemote,
      trailTimer: 0,
    };

    if (skySpec) {
      rocket.isSky3D = true;
      rocket.startAz = skySpec.startAz;
      rocket.startEl = skySpec.startEl;
      rocket.targetAz = skySpec.targetAz;
      rocket.targetEl = skySpec.targetEl;
      rocket.az = skySpec.startAz;
      rocket.el = skySpec.startEl;
    }

    this._rockets.push(rocket);
    return rocket;
  }

  _spawnSixSevenPair() {
    const spread = clamp(this._width * 0.14, PX * 14, PX * 36);
    const centerX = rand(this._width * 0.34, this._width * 0.66);
    const minY = Math.max(PX * 14, this._height * 0.16);
    const maxY = Math.max(minY + PX * 6, Math.min(this._height * 0.44, this._skylineTopPx - PX * 12));
    const y = rand(minY, maxY);

    const x6 = clamp(centerX - spread, PX * 12, this._width - PX * 24);
    const x7 = clamp(centerX + spread, PX * 24, this._width - PX * 12);

    this._spawnRocket(x6, y, 'six', true, 1);
    this._scheduledLaunches.push({
      fireAt: this._elapsed + 0.11,
      tx: x7,
      ty: clamp(y + rand(-PX * 3, PX * 3), minY, maxY),
      pattern: 'seven',
      fast: true,
      scale: 1,
    });
  }

  _reserveParticles(incomingCount, scale = 1) {
    const cap = scale >= 1.9 ? MAX_CHARGED_PARTICLES : scale > 1.05 ? MAX_PARTICLES + 150 : MAX_PARTICLES;
    let overflow = this._particles.length + incomingCount - cap;
    if (overflow <= 0) return;

    // For charged mega bursts, evict smoke and fading embers first so lush mega bursts stay intact
    if (scale > 1.05) {
      for (let i = 0; i < this._particles.length && overflow > 0; ) {
        const p = this._particles[i];
        if (p.isSmoke || p.age / p.life > 0.55) {
          this._particles.splice(i, 1);
          overflow--;
        } else {
          i++;
        }
      }
      for (let i = 0; i < this._particles.length && overflow > 0; ) {
        const p = this._particles[i];
        if (!p.isMega && !p.isGlyph) {
          this._particles.splice(i, 1);
          overflow--;
        } else {
          i++;
        }
      }
    }

    if (overflow > 0) {
      this._particles.splice(0, Math.min(overflow, this._particles.length));
    }
  }

  _getScaleMetrics(scale = 1) {
    const safeScale = clamp(Number.isFinite(scale) ? scale : 1, 0.78, MAX_SCALE);
    if (safeScale < 0.999) {
      return {
        scale: safeScale,
        charge: 0,
        velScale: safeScale,
        countScale: clamp(safeScale * 0.85, 0.65, 1),
        lifeScale: 0.92,
        isMega: false,
      };
    }
    if (safeScale <= 1.001) {
      return { scale: 1, charge: 0, velScale: 1, countScale: 1, lifeScale: 1, isMega: false };
    }
    const charge = (safeScale - 1) / (MAX_SCALE - 1);
    const maxRadiusAtFull = this.getChargeBurstRadius(1);
    const targetMaxVel = clamp(maxRadiusAtFull / 92, 1.45, 2.42);
    return {
      scale: safeScale,
      charge,
      velScale: 1 + charge * (targetMaxVel - 1),
      countScale: 1 + charge * 1.15,
      lifeScale: 1 + charge * 0.45,
      isMega: true,
    };
  }

  _explodeRocket(rocket) {
    const { targetX: x, targetY: y, pattern, palette } = rocket;
    const isSky3D = Boolean(rocket.isSky3D);
    const isRemote = Boolean(rocket.isRemote);
    const scale = isRemote
      ? clamp(Number.isFinite(rocket.scale) ? rocket.scale : 0.9, 0.78, 1.05)
      : clamp(Number.isFinite(rocket.scale) ? rocket.scale : 1, 1, MAX_SCALE);
    const metrics = this._getScaleMetrics(scale);
    const secondary = pick(PALETTE.filter((p) => p.main !== palette.main));

    // Record sky/rooftop flash (scaled for charged mega shots; gentler for remote)
    const baseFlashCells =
      pattern === 'nova_crown' ? 24 : pattern === 'six_seven' ? 22 : pattern === 'six' || pattern === 'seven' ? 16 : 13;
    const flash = {
      x,
      y,
      color: palette.main,
      light: palette.light,
      age: 0,
      life: (isRemote ? 0.3 : 0.42) * metrics.lifeScale,
      radiusCells: Math.round(baseFlashCells * Math.min(2.15, metrics.velScale)),
    };
    if (isSky3D) {
      flash.isSky3D = true;
      flash.az = rocket.targetAz;
      flash.el = rocket.targetEl;
    }
    this._flashes.push(flash);
    if (this._flashes.length > 10) {
      this._flashes.shift();
    }

    const pStartIdx = this._particles.length;
    switch (pattern) {
      case 'ring':
        this._burstRing(x, y, palette, secondary, metrics);
        break;
      case 'willow':
        this._burstWillow(x, y, palette, metrics);
        break;
      case 'heart':
        this._burstHeart(x, y, metrics);
        break;
      case 'six':
        this._burstDigit(x, y, 'six', palette, secondary, metrics);
        break;
      case 'seven':
        this._burstDigit(x, y, 'seven', palette, secondary, metrics);
        break;
      case 'snowflake':
        this._burstSnowflake(x, y, metrics);
        break;
      case 'crown':
        this._burstCrown(x, y, palette, metrics);
        break;
      case 'comet':
        this._burstComet(x, y, palette, secondary, metrics);
        break;
      case 'six_seven':
        this._burstSixSeven(x, y, metrics);
        break;
      case 'nova_crown':
        this._burstNovaCrown(x, y, metrics);
        break;
      case 'starburst':
      default:
        this._burstStarburst(x, y, palette, secondary, metrics);
        break;
    }

    if (isSky3D) {
      this._pinParticlesToSky(pStartIdx, rocket.targetAz, rocket.targetEl);
    }

    // Secondary crackling mini-bursts for charged mega fireworks (scale >= 1.9) or nova_crown
    if (!isRemote && (scale >= 1.9 || pattern === 'nova_crown')) {
      const subCount = this._reducedMotion
        ? 2
        : pattern === 'nova_crown'
          ? 4
          : scale >= 2.5
            ? 5
            : 3;
      const spreadR = pattern === 'nova_crown' && scale < 1.9 ? 115 : this.getChargeBurstRadius(metrics.charge) * 0.68;
      for (let i = 0; i < subCount; i++) {
        const a = (i / subCount) * Math.PI * 2 + rand(-0.35, 0.35);
        const dist = rand(spreadR * 0.45, spreadR * 0.92);
        if (isSky3D) {
          const azOff = Math.cos(a) * dist * SKY_DEG_PER_PX;
          const elOff = -Math.sin(a) * dist * SKY_DEG_PER_PX;
          this._scheduledSubBursts.push({
            fireAt: this._elapsed + 0.18 + i * 0.065 + rand(0, 0.05),
            isSky3D: true,
            az: normalizeYaw(rocket.targetAz + azOff),
            el: clamp(rocket.targetEl + elOff, 8, 86),
            x,
            y,
            palette: pick(PALETTE),
            scale: Math.max(scale, 1.9),
          });
        } else {
          this._scheduledSubBursts.push({
            fireAt: this._elapsed + 0.18 + i * 0.065 + rand(0, 0.05),
            x: clamp(x + Math.cos(a) * dist, PX * 6, this._width - PX * 6),
            y: clamp(y + Math.sin(a) * dist, PX * 6, this._skylineTopPx - PX * 4),
            palette: pick(PALETTE),
            scale: Math.max(scale, 1.9),
          });
        }
      }
    }

    // Remote global fireworks stay ambient and silent (no crowd cheer or explosion SFX)
    if (isRemote) return;

    // Trigger town crowd cheer on big bursts or 6/7/nova_crown fireworks
    if (
      scale >= 1.5 ||
      pattern === 'six' ||
      pattern === 'seven' ||
      pattern === 'six_seven' ||
      pattern === 'nova_crown'
    ) {
      this._crowdCheerUntil = Math.max(
        this._crowdCheerUntil,
        this._elapsed + (scale >= 2.0 || pattern === 'nova_crown' ? 2.4 : 1.4)
      );
    }

    // Throttled audio/event callback (high-scale >= 1.6 bursts always fire boom SFX!)
    const now = performance.now();
    const bypassThrottle = scale >= 1.6 || pattern === 'nova_crown';
    if (this._onExplode && (bypassThrottle || now - this._lastExplodeNotifyMs >= EXPLODE_CALLBACK_THROTTLE_MS)) {
      this._lastExplodeNotifyMs = now;
      try {
        this._onExplode(scale);
      } catch {
        // Keep animation loop resilient if listener throws
      }
    }
  }

  _spawnCrackles(x, y, palette, scale = 1.9, skyOrigin = null) {
    const count = this._reducedMotion ? 8 : scale >= 2.5 ? 16 : 12;
    this._reserveParticles(count, scale);
    const pStartIdx = this._particles.length;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.18, 0.18);
      const speed = rand(48, 118);
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: i % 3 === 0 ? '#ffffff' : palette.main,
        light: '#ffffff',
        dark: palette.dark,
        age: 0,
        life: rand(0.32, 0.56),
        gravity: 95,
        drag: 3.1,
        size: 1,
        twinkle: true,
        trail: false,
        isMega: true,
      });
    }
    if (skyOrigin) {
      this._pinParticlesToSky(pStartIdx, skyOrigin.az, skyOrigin.el);
    }
  }

  _burstStarburst(x, y, primary, secondary, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const outerCount = Math.round((this._reducedMotion ? 24 : 38) * countScale);
    const innerCount = Math.round((this._reducedMotion ? 10 : 16) * countScale);
    const extraRingCount = scale >= 1.9 ? (this._reducedMotion ? 14 : 24) : 0;
    this._reserveParticles(outerCount + innerCount + extraRingCount + 1, scale);

    // Bright center core flash (chunkier for mega shots)
    this._particles.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      color: '#ffffff',
      light: '#ffffff',
      dark: primary.main,
      age: 0,
      life: 0.16 * lifeScale,
      gravity: 0,
      drag: 6,
      size: scale >= 1.9 ? 3 : 2,
      twinkle: false,
      trail: false,
      isMega,
    });

    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2 + rand(-0.08, 0.08);
      const speed = rand(105, 215) * velScale;
      const useChunky = isMega ? i % 2 === 0 : i % 5 === 0;
      const pal = scale >= 2.5 && i % 4 === 0 ? pick(PALETTE) : primary;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: pal.main,
        light: pal.light,
        dark: pal.dark,
        age: 0,
        life: rand(0.75, 1.25) * lifeScale,
        gravity: 115,
        drag: 2.1,
        size: useChunky ? 2 : 1,
        twinkle: true,
        trail: true,
        longTrail: scale >= 1.9,
        isMega,
      });
    }

    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2 + rand(-0.1, 0.1);
      const speed = rand(50, 105) * velScale;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: secondary.main,
        light: secondary.light,
        dark: secondary.dark,
        age: 0,
        life: rand(0.55, 0.9) * lifeScale,
        gravity: 95,
        drag: 2.4,
        size: isMega && i % 3 === 0 ? 2 : 1,
        twinkle: true,
        trail: isMega,
        isMega,
      });
    }

    // Extra multi-color mid ring for mega starbursts
    if (extraRingCount > 0) {
      const ringSpeed = 148 * velScale;
      for (let i = 0; i < extraRingCount; i++) {
        const angle = (i / extraRingCount) * Math.PI * 2;
        const pal = PALETTE[i % (PALETTE.length - 1)];
        this._particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * ringSpeed,
          vy: Math.sin(angle) * ringSpeed,
          color: pal.main,
          light: '#ffffff',
          dark: pal.dark,
          age: 0,
          life: rand(0.75, 1.05) * lifeScale,
          gravity: 55,
          drag: 2.35,
          size: 2,
          twinkle: true,
          trail: false,
          isMega: true,
        });
      }
    }
  }

  _burstRing(x, y, primary, secondary, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const outerCount = Math.round((this._reducedMotion ? 22 : 32) * countScale);
    const innerCount = Math.round((this._reducedMotion ? 10 : 16) * countScale);
    const midCount = scale >= 1.6 ? Math.round((this._reducedMotion ? 14 : 22) * (countScale * 0.85)) : 0;
    this._reserveParticles(outerCount + innerCount + midCount, scale);

    const outerSpeed = rand(145, 185) * velScale;
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2;
      const pal = scale >= 2.5 ? PALETTE[i % (PALETTE.length - 1)] : primary;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * outerSpeed,
        vy: Math.sin(angle) * outerSpeed,
        color: pal.main,
        light: pal.light,
        dark: pal.dark,
        age: 0,
        life: rand(0.85, 1.1) * lifeScale,
        gravity: 55,
        drag: 2.4,
        size: isMega ? 2 : 1,
        twinkle: true,
        trail: true,
        longTrail: scale >= 2.0,
        isMega,
      });
    }

    if (midCount > 0) {
      const midSpeed = outerSpeed * 0.74;
      const thirdPal = pick(PALETTE.filter((p) => p.main !== primary.main && p.main !== secondary.main));
      for (let i = 0; i < midCount; i++) {
        const angle = (i / midCount) * Math.PI * 2 + 0.08;
        this._particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * midSpeed,
          vy: Math.sin(angle) * midSpeed,
          color: thirdPal.main,
          light: thirdPal.light,
          dark: thirdPal.dark,
          age: 0,
          life: rand(0.8, 1.05) * lifeScale,
          gravity: 50,
          drag: 2.5,
          size: scale >= 2.0 ? 2 : 1,
          twinkle: true,
          trail: false,
          isMega: true,
        });
      }
    }

    const innerSpeed = outerSpeed * 0.52;
    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2 + 0.12;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * innerSpeed,
        vy: Math.sin(angle) * innerSpeed,
        color: secondary.main,
        light: secondary.light,
        dark: secondary.dark,
        age: 0,
        life: rand(0.7, 0.95) * lifeScale,
        gravity: 50,
        drag: 2.6,
        size: scale >= 2.0 ? 2 : 1,
        twinkle: true,
        trail: false,
        isMega,
      });
    }
  }

  _burstWillow(x, y, primary, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const count = Math.round((this._reducedMotion ? 26 : 42) * countScale);
    this._reserveParticles(count, scale);

    // Classic willow favors arcade gold, crisp white, or electric cyan
    const willowPalette =
      Math.random() < 0.55
        ? PALETTE[2] // Arcade Gold
        : Math.random() < 0.5
          ? PALETTE[6] // White
          : primary;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.08, 0.08);
      const speed = rand(65, 165) * velScale;
      const pal = scale >= 2.2 && i % 5 === 0 ? primary : willowPalette;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 22 * Math.sqrt(velScale),
        color: pal.main,
        light: pal.light,
        dark: '#ff7a00',
        age: 0,
        life: rand(1.35, 1.95) * lifeScale,
        gravity: 145,
        drag: 2.35,
        size: isMega && i % 2 === 0 ? 2 : 1,
        twinkle: true,
        trail: true,
        longTrail: true,
        isMega,
      });
    }
  }

  _burstHeart(x, y, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const count = Math.round((this._reducedMotion ? 26 : 36) * Math.min(1.65, countScale));
    const sparkleCount = Math.round((this._reducedMotion ? 4 : 8) * countScale);
    this._reserveParticles(count + sparkleCount, scale);

    const heartPalette = Math.random() < 0.72 ? PALETTE[0] : PALETTE[5]; // Hot pink or purple
    const baseHeartScale = clamp(Math.min(this._width, this._height) * 0.0052, 2.6, 4.4);
    const heartScale = baseHeartScale * (1 + (velScale - 1) * 0.85);
    const k = 5.4;

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * heartScale;
      const hy =
        -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * heartScale;

      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: hx * k,
        vy: hy * k,
        color: heartPalette.main,
        light: heartPalette.light,
        dark: heartPalette.dark,
        age: 0,
        life: rand(1.15, 1.45) * lifeScale,
        gravity: 22,
        drag: k,
        size: scale >= 1.6 ? 2 : 1,
        twinkle: true,
        trail: isMega,
        isMega,
      });
    }

    // Inner gold core sparkles
    for (let i = 0; i < sparkleCount; i++) {
      const a = (i / sparkleCount) * Math.PI * 2;
      const sp = rand(40, 85) * velScale;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color: '#ffe600',
        light: '#fff7a8',
        dark: '#c78800',
        age: 0,
        life: rand(0.6, 0.9) * lifeScale,
        gravity: 35,
        drag: 3.2,
        size: scale >= 2.0 ? 2 : 1,
        twinkle: true,
        trail: false,
        isMega,
      });
    }
  }

  _burstDigit(
    x,
    y,
    digitKey,
    primary,
    secondary,
    metrics = this._getScaleMetrics(1),
    forcedPalette = null,
    offsetX = 0,
    skipHalo = false
  ) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const bitmap = DIGIT_BITMAPS[digitKey];
    if (!bitmap) return;

    const rows = bitmap.length;
    const cols = bitmap[0].length;

    // Vivid high-contrast color choice for "6" (hot pink / orange / cyan) and "7" (gold / lime / cyan)
    const digitPalette =
      forcedPalette ||
      (digitKey === 'six'
        ? pick([PALETTE[0], PALETTE[4], PALETTE[1], PALETTE[5]])
        : pick([PALETTE[2], PALETTE[3], PALETTE[1], PALETTE[0]]));

    // Cell spacing scaled cleanly for both normal & charged mega digits
    const minDim = Math.min(this._width, this._height);
    const baseCell = clamp(Math.round((minDim * 0.017) / PX) * PX, PX * 2, PX * 3);
    const maxMegaCell = Math.max(baseCell, Math.floor((this.getChargeBurstRadius(1) * 1.55) / (rows * PX)) * PX);
    const cellStep = isMega
      ? clamp(Math.round((baseCell * velScale) / PX) * PX, baseCell, Math.min(PX * 6, maxMegaCell))
      : baseCell;
    const k = 6.2;

    const glyphCells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (bitmap[r][c] === '#') {
          glyphCells.push({
            ox: (c - (cols - 1) / 2) * cellStep + offsetX,
            oy: (r - (rows - 1) / 2) * cellStep,
          });
        }
      }
    }

    const accentCount = skipHalo ? 0 : Math.round((this._reducedMotion ? 6 : 12) * countScale);
    this._reserveParticles(glyphCells.length + accentCount, scale);

    for (const cell of glyphCells) {
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: cell.ox * k,
        vy: cell.oy * k,
        color: digitPalette.main,
        light: '#ffffff',
        dark: digitPalette.dark,
        age: 0,
        life: rand(1.45, 1.75) * lifeScale,
        gravity: 16,
        drag: k,
        size: isMega && cellStep >= PX * 4 ? 3 : cellStep >= PX * 3 ? 2 : 1,
        twinkle: true,
        trail: false,
        isGlyph: true,
        isMega,
      });
    }

    // Outer halo sparkles so the digit feels like an explosive celebration
    for (let i = 0; i < accentCount; i++) {
      const a = (i / accentCount) * Math.PI * 2 + rand(-0.1, 0.1);
      const sp = rand(145, 225) * velScale;
      const pal = scale >= 2.5 ? PALETTE[i % (PALETTE.length - 1)] : i % 2 === 0 ? secondary : primary;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color: pal.main,
        light: pal.light,
        dark: pal.dark,
        age: 0,
        life: rand(0.55, 0.85) * lifeScale,
        gravity: 85,
        drag: 2.6,
        size: scale >= 2.0 ? 2 : 1,
        twinkle: true,
        trail: false,
        isMega,
      });
    }
  }

  _burstSnowflake(x, y, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, lifeScale, isMega } = metrics;
    const branches = 6;
    const rotOffset = rand(-0.12, 0.12);
    const armSteps = this._reducedMotion ? 5 : 7;
    const baseRadius = clamp(Math.min(this._width, this._height) * 0.115, 62, 108) * velScale;
    const k = 5.4;
    const incoming = branches * (armSteps + 4) + 12 + 1;
    this._reserveParticles(incoming, scale);

    // Bright icy center star
    this._particles.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      color: '#ffffff',
      light: '#ffffff',
      dark: '#00f5ff',
      age: 0,
      life: 1.45 * lifeScale,
      gravity: 10,
      drag: k,
      size: 2,
      twinkle: true,
      trail: false,
      isGlyph: true,
      isMega,
    });

    // Crisp 6-branch symmetrical crystal + V-shaped side barbs
    for (let b = 0; b < branches; b++) {
      const a = rotOffset + (b / branches) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      for (let s = 1; s <= armSteps; s++) {
        const dist = (s / armSteps) * baseRadius;
        const isTip = s === armSteps;
        this._particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: cosA * dist * k,
          vy: sinA * dist * k,
          color: s % 2 === 0 || isTip ? '#ffffff' : '#b5feff',
          light: '#ffffff',
          dark: '#00f5ff',
          age: 0,
          life: rand(1.3, 1.65) * lifeScale,
          gravity: 14,
          drag: k,
          size: isTip || isMega ? 2 : 1,
          twinkle: true,
          trail: false,
          isGlyph: true,
          isMega,
        });
      }
      // Symmetrical side barbs branching at +/- 34 deg from 55% and 78% along each arm
      const barbFracs = [0.55, 0.78];
      for (const frac of barbFracs) {
        const anchorDist = baseRadius * frac;
        const barbLen = baseRadius * (frac < 0.7 ? 0.28 : 0.19);
        for (const sign of [-1, 1]) {
          const ba = a + sign * 0.59;
          const bx = cosA * anchorDist + Math.cos(ba) * barbLen;
          const by = sinA * anchorDist + Math.sin(ba) * barbLen;
          this._particles.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: bx * k,
            vy: by * k,
            color: '#00f5ff',
            light: '#ffffff',
            dark: '#0088aa',
            age: 0,
            life: rand(1.2, 1.55) * lifeScale,
            gravity: 14,
            drag: k,
            size: 1,
            twinkle: true,
            trail: false,
            isGlyph: true,
            isMega,
          });
        }
      }
    }

    // Inner icy hexagonal ring
    for (let i = 0; i < 12; i++) {
      const a = rotOffset + (i / 12) * Math.PI * 2;
      const r = baseRadius * 0.34;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * r * k,
        vy: Math.sin(a) * r * k,
        color: i % 2 === 0 ? '#b5feff' : '#00f5ff',
        light: '#ffffff',
        dark: '#0088aa',
        age: 0,
        life: rand(1.15, 1.45) * lifeScale,
        gravity: 14,
        drag: k,
        size: 1,
        twinkle: true,
        trail: false,
        isGlyph: true,
        isMega,
      });
    }
  }

  _burstCrown(x, y, palette, metrics = this._getScaleMetrics(1), scaleMult = 1, skipHalo = false) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const rows = CROWN_BITMAP.length;
    const cols = CROWN_BITMAP[0].length;
    const minDim = Math.min(this._width, this._height);
    const cellStep = clamp(Math.round((minDim * 0.0155 * scaleMult) / PX) * PX, PX * 1.5, PX * 3.5) * Math.min(1.55, velScale);
    const k = 5.8;

    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = CROWN_BITMAP[r][c];
        if (ch === '.') continue;
        const col =
          ch === 'J'
            ? '#ff3b7f'
            : ch === 'C'
              ? '#00f5ff'
              : ch === 'H'
                ? '#fff7a8'
                : '#ffe600';
        const dark = ch === 'J' ? '#a3154d' : ch === 'C' ? '#0088aa' : '#c78800';
        cells.push({
          ox: (c - (cols - 1) / 2) * cellStep,
          oy: (r - (rows - 1) / 2) * cellStep,
          color: col,
          dark,
          isJewel: ch === 'J' || ch === 'C',
        });
      }
    }

    const haloCount = skipHalo ? 0 : Math.round((this._reducedMotion ? 8 : 14) * countScale);
    this._reserveParticles(cells.length + haloCount, scale);

    for (const cell of cells) {
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: cell.ox * k,
        vy: cell.oy * k,
        color: cell.color,
        light: '#ffffff',
        dark: cell.dark,
        age: 0,
        life: rand(1.45, 1.8) * lifeScale,
        gravity: 16,
        drag: k,
        size: cell.isJewel || isMega ? 2 : 1,
        twinkle: true,
        trail: false,
        isGlyph: true,
        isMega,
      });
    }

    for (let i = 0; i < haloCount; i++) {
      const a = (i / haloCount) * Math.PI * 2;
      const sp = rand(140, 210) * velScale;
      const isPink = i % 2 === 0;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color: isPink ? '#ff3b7f' : palette ? palette.main : '#ffe600',
        light: '#ffffff',
        dark: isPink ? '#a3154d' : '#c78800',
        age: 0,
        life: rand(0.6, 0.95) * lifeScale,
        gravity: 82,
        drag: 2.5,
        size: 1,
        twinkle: true,
        trail: false,
        isMega,
      });
    }
  }

  _burstComet(x, y, primary, secondary, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const arms = 3;
    const perArm = Math.round((this._reducedMotion ? 8 : 14) * Math.min(1.5, countScale));
    const tailCount = this._reducedMotion ? 10 : 18;
    const baseAngle = rand(0, Math.PI * 2);
    this._reserveParticles(arms * perArm + tailCount + 1, scale);

    // Bright star core flash
    this._particles.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      color: '#ffffff',
      light: '#ffffff',
      dark: '#ffe600',
      age: 0,
      life: 0.34 * lifeScale,
      gravity: 0,
      drag: 5,
      size: 3,
      twinkle: false,
      trail: false,
      isMega: true,
    });

    const armColors = [
      { main: '#00f5ff', dark: '#0088aa' },
      { main: '#ff3b7f', dark: '#a3154d' },
      { main: '#ffe600', dark: '#c78800' },
    ];
    for (let arm = 0; arm < arms; arm++) {
      const a0 = baseAngle + (arm / arms) * Math.PI * 2;
      const pal = armColors[arm % armColors.length];
      for (let i = 0; i < perArm; i++) {
        const u = i / Math.max(1, perArm - 1);
        const angle = a0 + u * 2.15;
        const speed = (65 + u * 165) * velScale;
        this._particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: u > 0.8 ? '#ffffff' : pal.main,
          light: '#ffffff',
          dark: pal.dark,
          age: 0,
          life: rand(0.95, 1.5) * lifeScale,
          gravity: 58,
          drag: 1.9,
          size: u > 0.72 || isMega ? 2 : 1,
          twinkle: true,
          trail: true,
          longTrail: true,
          isMega,
        });
      }
    }

    // Sweeping glowing comet ribbon tail
    const tailAngle = baseAngle + Math.PI * 0.75;
    for (let i = 0; i < tailCount; i++) {
      const u = i / Math.max(1, tailCount - 1);
      const speed = (30 + u * 210) * velScale;
      const jitter = rand(-0.09, 0.09);
      const col = u < 0.3 ? '#ffffff' : i % 2 === 0 ? primary.main : secondary.main;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(tailAngle + jitter) * speed,
        vy: Math.sin(tailAngle + jitter) * speed,
        color: col,
        light: '#ffffff',
        dark: '#c85cff',
        age: 0,
        life: rand(0.75, 1.35) * lifeScale,
        gravity: 90,
        drag: 1.75,
        size: u > 0.65 ? 2 : 1,
        twinkle: true,
        trail: true,
        longTrail: true,
        isMega,
      });
    }
  }

  _burstSixSeven(x, y, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, lifeScale, isMega } = metrics;
    const minDim = Math.min(this._width, this._height);
    const baseCell = clamp(Math.round((minDim * 0.017) / PX) * PX, PX * 2, PX * 3);
    const cellStep = isMega
      ? clamp(Math.round((baseCell * velScale) / PX) * PX, baseCell, PX * 5)
      : baseCell;
    const gapOffset = 7 * cellStep * 0.64;

    // Hot pink "6" on left, gold/cyan "7" on right
    this._burstDigit(x, y, 'six', PALETTE[0], PALETTE[1], metrics, PALETTE[0], -gapOffset, true);
    this._burstDigit(x, y, 'seven', PALETTE[2], PALETTE[1], metrics, PALETTE[2], gapOffset, true);

    // Grand rainbow ring framing the twin 6-7 burst
    const haloCount = this._reducedMotion ? 16 : 26;
    this._reserveParticles(haloCount, scale);
    const haloSpeed = clamp(gapOffset * 2.15 + 110, 165, 255) * Math.min(1.5, velScale);
    for (let i = 0; i < haloCount; i++) {
      const a = (i / haloCount) * Math.PI * 2;
      const col = i % 3 === 0 ? '#00f5ff' : RAINBOW_HEX[i % RAINBOW_HEX.length];
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * haloSpeed,
        vy: Math.sin(a) * haloSpeed,
        color: col,
        light: '#ffffff',
        dark: col,
        age: 0,
        life: rand(0.9, 1.25) * lifeScale,
        gravity: 48,
        drag: 2.35,
        size: 2,
        twinkle: true,
        trail: true,
        isMega: true,
      });
    }
  }

  _burstNovaCrown(x, y, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, lifeScale } = metrics;
    const outerCount = this._reducedMotion ? 26 : 42;
    const midCount = this._reducedMotion ? 14 : 22;
    this._reserveParticles(outerCount + midCount + 90, Math.max(scale, 2.0));

    // Inner gleaming 3-peak royal golden crown
    this._burstCrown(x, y, PALETTE[2], { ...metrics, velScale: Math.max(1, velScale) }, 0.92, true);

    // Massive rainbow outer ring
    const outerSpeed = rand(185, 225) * Math.max(1, velScale * 0.95);
    for (let i = 0; i < outerCount; i++) {
      const a = (i / outerCount) * Math.PI * 2;
      const col = RAINBOW_HEX[i % RAINBOW_HEX.length];
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * outerSpeed,
        vy: Math.sin(a) * outerSpeed,
        color: col,
        light: '#ffffff',
        dark: col,
        age: 0,
        life: rand(1.15, 1.55) * lifeScale,
        gravity: 48,
        drag: 2.15,
        size: 2,
        twinkle: true,
        trail: true,
        longTrail: true,
        isMega: true,
      });
    }

    // Sparkling secondary diamond ring
    const midSpeed = outerSpeed * 0.72;
    for (let i = 0; i < midCount; i++) {
      const a = (i / midCount) * Math.PI * 2 + 0.14;
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * midSpeed,
        vy: Math.sin(a) * midSpeed,
        color: i % 2 === 0 ? '#ffffff' : '#ffe600',
        light: '#ffffff',
        dark: '#ff9d00',
        age: 0,
        life: rand(0.95, 1.35) * lifeScale,
        gravity: 42,
        drag: 2.35,
        size: i % 2 === 0 ? 2 : 1,
        twinkle: true,
        trail: false,
        isMega: true,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Main Loop (Update & Render)
  // ---------------------------------------------------------------------------

  _loop(nowMs) {
    if (!this._running) return;

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this._lastFrameMs) / 1000));
    this._lastFrameMs = nowMs;

    this._update(dt);
    this._render();

    this._rafId = requestAnimationFrame(this._boundLoop);
  }

  _update(dt) {
    this._elapsed += dt;

    // 1. Process scheduled salvo / pair launches
    if (this._scheduledLaunches.length > 0) {
      for (let i = this._scheduledLaunches.length - 1; i >= 0; i--) {
        const job = this._scheduledLaunches[i];
        if (this._elapsed >= job.fireAt) {
          if (job.isSky3D) {
            this._spawnSkyRocket(job.az, job.el, job.pattern, job.fast, job.scale ?? 1);
          } else {
            this._spawnRocket(job.tx, job.ty, job.pattern, job.fast, job.scale ?? 1);
          }
          this._scheduledLaunches.splice(i, 1);
        }
      }
    }

    // 1b. Process secondary crackling mini-bursts from charged mega fireworks
    if (this._scheduledSubBursts.length > 0) {
      for (let i = this._scheduledSubBursts.length - 1; i >= 0; i--) {
        const sb = this._scheduledSubBursts[i];
        if (this._elapsed >= sb.fireAt) {
          this._spawnCrackles(
            sb.x,
            sb.y,
            sb.palette,
            sb.scale,
            sb.isSky3D ? { az: sb.az, el: sb.el } : null
          );
          this._scheduledSubBursts.splice(i, 1);
        }
      }
    }

    // 2. Mode-driven automatic rocket launches
    if (this._elapsed >= this._nextAutoLaunchAt) {
      this._autoLaunchCount++;
      this._triggerAutoLaunch();
    }

    // 3. Occasional pixel shooting star (flat mode) + meteor shower weather mode
    if (!this._skyView.enabled) {
      const isMeteor = this._weather === 'meteor';
      if (isMeteor) {
        if (this._elapsed >= this._nextShootingStarAt && this._meteors.length < (this._reducedMotion ? 3 : 6)) {
          const fromLeft = Math.random() < 0.7;
          const startX = fromLeft ? rand(this._width * 0.04, this._width * 0.65) : rand(this._width * 0.35, this._width * 0.96);
          const startY = rand(this._height * 0.03, this._height * 0.28);
          const speed = this._reducedMotion ? 240 : rand(380, 520);
          const colors = ['#00f5ff', '#ff3b7f', '#ffe600', '#39ff14', '#c85cff'];
          this._meteors.push({
            x: startX,
            y: startY,
            vx: (fromLeft ? 1 : -1) * speed,
            vy: speed * rand(0.32, 0.56),
            color: pick(colors),
            age: 0,
            life: rand(0.55, 0.95),
          });
          this._nextShootingStarAt = this._elapsed + (this._reducedMotion ? rand(1.4, 2.4) : rand(0.8, 1.8));
        }
        for (let i = this._meteors.length - 1; i >= 0; i--) {
          const m = this._meteors[i];
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.age += dt;
          if (m.age >= m.life) this._meteors.splice(i, 1);
        }
      } else {
        if (this._meteors.length > 0) this._meteors.length = 0;
        if (!this._shootingStar && this._elapsed >= this._nextShootingStarAt) {
          const fromLeft = Math.random() < 0.65;
          const startX = fromLeft ? rand(this._width * 0.05, this._width * 0.55) : rand(this._width * 0.45, this._width * 0.95);
          const startY = rand(this._height * 0.05, this._height * 0.28);
          const speed = this._reducedMotion ? 220 : 380;
          this._shootingStar = {
            x: startX,
            y: startY,
            vx: (fromLeft ? 1 : -1) * speed,
            vy: speed * rand(0.32, 0.52),
            color: '#00f5ff',
            age: 0,
            life: rand(0.55, 0.85),
          };
          this._nextShootingStarAt = this._elapsed + (this._reducedMotion ? rand(12, 20) : rand(6, 13));
        } else if (this._shootingStar) {
          this._shootingStar.x += this._shootingStar.vx * dt;
          this._shootingStar.y += this._shootingStar.vy * dt;
          this._shootingStar.age += dt;
          if (this._shootingStar.age >= this._shootingStar.life) {
            this._shootingStar = null;
          }
        }
      }
    }

    // 3b. Horizontal flat-pan inertia damping (non-360 manual 360° swipe)
    if (!this._skyView.enabled && Math.abs(this._flatYawVel) > 0.25) {
      if (this._reducedMotion) {
        this._flatYawVel = 0;
      } else {
        this._flatYawDeg = normalizeYaw(this._flatYawDeg + this._flatYawVel * dt);
        this._flatYawVel *= Math.exp(-5.2 * dt);
        if (Math.abs(this._flatYawVel) <= 0.25) {
          this._flatYawVel = 0;
        }
      }
    }

    // 4. Blink random city skyline windows
    if (this._elapsed >= this._nextWindowBlinkAt) {
      const toggles = this._mode === 'celebration' ? 5 : 2;
      if (this._buildings.length > 0) {
        for (let i = 0; i < toggles; i++) {
          const b = pick(this._buildings);
          if (b.windows.length > 0) {
            const win = pick(b.windows);
            win.lit = this._mode === 'celebration' ? Math.random() < 0.72 : !win.lit;
            if (win.lit && Math.random() < 0.25) {
              win.color = pick(WINDOW_COLORS);
            }
          }
        }
      }
      this._nextWindowBlinkAt = this._elapsed + (this._mode === 'celebration' ? 0.22 : 0.65);
    }

    // 5. Update rockets & emit stepped smoke/spark trails (cinematic slow climb + apex hang for big shells)
    for (let i = this._rockets.length - 1; i >= 0; i--) {
      const r = this._rockets[i];
      r.age += dt;

      const rScale = r.scale ?? 1;
      const chargeNorm = r.chargeNorm ?? 0;
      const easePow = r.easePow ?? 1.8;
      const apexPause = r.apexPause ?? 0;
      const totalDuration = r.duration + apexPause;
      const isCharged = rScale > 1.1;

      if (r.age < r.duration) {
        const t = clamp(r.age / r.duration, 0, 1);
        const ease = 1 - Math.pow(1 - t, easePow);
        if (r.isSky3D) {
          r.az = normalizeYaw(r.startAz + shortestDelta(r.startAz, r.targetAz) * t);
          r.el = r.startEl + (r.targetEl - r.startEl) * ease;
          const proj = this._projectSky(r.az, r.el);
          r.x = proj.sx;
          r.y = proj.sy;
        } else {
          r.x = r.startX + (r.targetX - r.startX) * t;
          r.y = r.startY + (r.targetY - r.startY) * ease;
        }
        r.inApexHang = false;

        r.trailTimer += dt;
        const baseInterval = this._reducedMotion ? 0.045 : 0.024;
        const slowFactor = isCharged ? 1 + t * 0.35 : 1; // trail gently thins near apex
        const trailInterval = isCharged
          ? baseInterval * clamp(1 / (1 + (rScale - 1) * 0.4), 0.52, 1) * slowFactor
          : baseInterval;
        if (r.trailTimer >= trailInterval) {
          r.trailTimer = 0;
          const sparksToEmit = !this._reducedMotion && rScale >= 1.9 && t < 0.85 ? 2 : 1;
          this._reserveParticles(sparksToEmit, rScale);
          const pStartIdx = this._particles.length;
          for (let k = 0; k < sparksToEmit; k++) {
            const spread = isCharged ? rScale * 2.5 : 2;
            const tailMaxLife = isCharged ? 0.38 + chargeNorm * 0.26 : 0.34;
            this._particles.push({
              x: r.x + rand(-spread, spread),
              y: r.y + (rScale >= 1.45 ? PX * 2 : PX),
              prevX: r.x,
              prevY: r.y,
              vx: rand(-18, 18) * (isCharged ? 1.25 : 0.8),
              vy: rand(16, isCharged ? 48 : 38),
              color:
                rScale >= 2.2 && k === 1
                  ? r.palette.main
                  : Math.random() < 0.72
                    ? '#ffe600'
                    : '#ff7a00',
              light: '#ffffff',
              dark: isCharged ? '#ff7a00' : '#6c5c9e',
              age: 0,
              life: rand(isCharged ? 0.24 : 0.18, tailMaxLife),
              gravity: isCharged ? 55 : 40,
              drag: isCharged ? 2.2 : 3.0,
              size: rScale >= 2.0 && k === 0 ? 2 : 1,
              twinkle: isCharged,
              trail: false,
              isSmoke: !isCharged,
              isMega: isCharged,
            });
          }
          if (r.isSky3D) {
            this._pinParticlesToSky(pStartIdx, r.az, r.el);
          }
        }
      } else if (r.age < totalDuration) {
        // Dramatic apex hang / fuse beat right at target position
        if (r.isSky3D) {
          r.az = r.targetAz;
          r.el = r.targetEl;
          const proj = this._projectSky(r.az, r.el);
          r.x = proj.sx;
          r.y = proj.sy;
        } else {
          r.x = r.targetX;
          r.y = r.targetY;
        }
        r.inApexHang = true;

        r.trailTimer += dt;
        if (r.trailTimer >= 0.048) {
          r.trailTimer = 0;
          this._reserveParticles(1, rScale);
          const pStartIdx = this._particles.length;
          this._particles.push({
            x: r.x + rand(-PX, PX),
            y: r.y + rand(-PX, PX),
            prevX: r.x,
            prevY: r.y,
            vx: rand(-26, 26),
            vy: rand(-18, 22),
            color: Math.random() < 0.5 ? '#ffffff' : '#ffe600',
            light: '#ffffff',
            dark: r.palette.main,
            age: 0,
            life: rand(0.12, 0.22),
            gravity: 40,
            drag: 4.5,
            size: 1,
            twinkle: false,
            trail: false,
            isMega: true,
          });
          if (r.isSky3D) {
            this._pinParticlesToSky(pStartIdx, r.az, r.el);
          }
        }
      } else {
        this._rockets.splice(i, 1);
        this._explodeRocket(r);
      }
    }

    // 6. Update explosion & trail particles
    for (let i = this._particles.length - 1; i >= 0; i--) {
      const p = this._particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this._particles.splice(i, 1);
        continue;
      }

      if (p.isSky3D) {
        p.prevAz = p.az;
        p.prevEl = p.el;
        const damping = Math.exp(-p.drag * dt);
        p.vAz *= damping;
        p.vEl *= damping;
        p.vEl -= p.gravityEl * dt;
        p.az = normalizeYaw(p.az + p.vAz * dt);
        p.el += p.vEl * dt;
        if (this._skyView.enabled) {
          const cur = this._projectSky(p.az, p.el);
          const prv = this._projectSky(p.prevAz, p.prevEl);
          p.x = cur.sx;
          p.y = cur.sy;
          p.prevX = prv.sx;
          p.prevY = prv.sy;
        }
      } else {
        p.prevX = p.x;
        p.prevY = p.y;

        const damping = Math.exp(-p.drag * dt);
        p.vx *= damping;
        p.vy *= damping;
        p.vy += p.gravity * dt;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    // 7. Update sky/rooftop flashes
    for (let i = this._flashes.length - 1; i >= 0; i--) {
      const f = this._flashes[i];
      f.age += dt;
      if (f.age >= f.life) {
        this._flashes.splice(i, 1);
      }
    }

    // 8. Celebration mode drifting 8-bit confetti sparkles
    if (this._mode === 'celebration' && this._elapsed >= this._nextConfettiAt) {
      const spawnCap = this._reducedMotion ? Math.floor(MAX_CONFETTI * 0.45) : MAX_CONFETTI;
      if (this._confetti.length < spawnCap) {
        const pal = pick(PALETTE);
        this._confetti.push({
          x: rand(PX * 2, this._width - PX * 2),
          y: -PX,
          vy: rand(34, 72),
          swayAmp: rand(12, 28),
          swayFreq: rand(2.2, 4.5),
          phase: rand(0, Math.PI * 2),
          color: pal.main,
          light: pal.light,
          age: 0,
        });
      }
      this._nextConfettiAt = this._elapsed + (this._reducedMotion ? 0.28 : 0.11);
    }

    for (let i = this._confetti.length - 1; i >= 0; i--) {
      const c = this._confetti[i];
      c.age += dt;
      c.y += c.vy * dt;
      if (c.y > this._height + PX * 2) {
        this._confetti.splice(i, 1);
      }
    }

    // 9. Update flying 8-bit Santa (flat mode OR 360° globe-orbiting mode)
    if (this._skyView.enabled) {
      this._updateSanta360(dt);
    } else {
      this._updateSanta(dt);
    }

    // 10. Update falling snow & festive interactive town props/villagers/snowballs
    this._updateTown(dt);
  }

  _spawnTownPopup(text, x, y, color = '#ffe600') {
    this._townPopups.push({
      text: String(text || '').toUpperCase(),
      x,
      y,
      vy: -24,
      color,
      age: 0,
      life: 1.45,
    });
    if (this._townPopups.length > 8) this._townPopups.shift();
  }

  _spawnTownNotes(x, y, count = 2) {
    for (let i = 0; i < count; i++) {
      this._townNotes.push({
        x: x + rand(-PX * 2, PX * 2),
        y: y + rand(-PX, PX),
        vx: rand(-14, 14),
        vy: rand(-34, -20),
        color: pick(HOLIDAY_LIGHT_COLORS),
        age: 0,
        life: rand(0.95, 1.45),
      });
    }
    if (this._townNotes.length > 24) {
      this._townNotes.splice(0, this._townNotes.length - 24);
    }
  }

  _spawnTownBurst(x, y, colors, count = 14) {
    this._reserveParticles(count, 1);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand(-0.25, 0.25);
      const speed = rand(40, 120);
      const col = pick(colors);
      this._particles.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 22,
        color: col,
        light: '#ffffff',
        dark: col,
        age: 0,
        life: rand(0.35, 0.72),
        gravity: 120,
        drag: 2.2,
        size: 1,
        twinkle: true,
        trail: false,
      });
    }
  }

  _updateTown(dt) {
    const t = this._elapsed;
    const speedFactor = this._reducedMotion ? 0.45 : 1;
    const isBlizzard = this._weather === 'blizzard';
    const groundYFlat = this._getTownGroundY();

    // 1. Falling crisp pixel snowflakes:
    //    - Flat mode: bg flakes fall behind town; fg flakes physically land & accumulate on _snowDriftCols!
    //    - 360° mode: spherical world-anchored _snowflakes360 fall in world elevation & accumulate on _snowDrift360Cols!
    if (this._skyView.enabled) {
      const active360 = this._reducedMotion
        ? Math.floor(this._snowflakes360.length * 0.55)
        : this._snowflakes360.length;
      const windAz = isBlizzard ? 14 : 0;
      const depositAmt360 = isBlizzard ? 0.24 : 0.12;
      for (let i = 0; i < active360; i++) {
        const sf = this._snowflakes360[i];
        sf.elDeg -= sf.vElDeg * speedFactor * dt;
        const swayAz = this._reducedMotion ? 0 : Math.sin(t * sf.swayFreq + sf.phase) * sf.swayAzAmp;
        sf.azDeg = normalizeYaw(sf.azDeg + (windAz + swayAz) * speedFactor * dt);
        if (sf.elDeg <= 0) {
          this._depositSnow360(sf.azDeg, depositAmt360);
          sf.elDeg = rand(68, 86);
          sf.azDeg = rand(0, 360);
        }
      }

      if (isBlizzard) {
        const want360 = this._reducedMotion ? 10 : 28;
        while (this._windStreaks360.length < want360) {
          this._windStreaks360.push({
            azDeg: rand(0, 360),
            elDeg: rand(3, 76),
            vAzDeg: rand(24, 42),
            vElDeg: rand(-3.5, -1.5),
            lenCells: randInt(4, 9),
            alpha: rand(0.18, 0.36),
          });
        }
        for (const ws of this._windStreaks360) {
          ws.azDeg = normalizeYaw(ws.azDeg + ws.vAzDeg * speedFactor * dt);
          ws.elDeg += ws.vElDeg * speedFactor * dt;
          if (ws.elDeg < 2) {
            ws.elDeg = rand(28, 76);
            ws.azDeg = rand(0, 360);
          }
        }
      }
    } else {
      const activeCount = this._reducedMotion ? Math.floor(this._snowflakes.length * 0.55) : this._snowflakes.length;
      const depositAmtFlat = isBlizzard ? 0.3 : 0.14;
      for (let i = 0; i < activeCount; i++) {
        const sf = this._snowflakes[i];
        sf.y += sf.vy * speedFactor * dt;
        if (isBlizzard && sf.vx) {
          sf.x += sf.vx * speedFactor * dt;
          if (sf.x > this._width + PX * 3) sf.x = -PX * 3;
        }
        if (sf.layer !== 'bg' && this._cols > 0) {
          const sway = this._reducedMotion ? 0 : Math.sin(t * sf.swayFreq + sf.phase) * sf.swayAmp;
          const landAz = this._unprojectHorizonAz(sf.x + sway);
          const inBay = landAz > 160 && landAz < 200;
          const bin = Math.floor(landAz / 5) % 72;
          const driftH = inBay ? 0 : (this._snowDrift360Cols[bin] || 0) * PX;
          const surfaceY = groundYFlat - driftH;
          if (sf.y >= surfaceY) {
            if (!inBay) {
              this._depositSnow360(landAz, depositAmtFlat);
            }
            sf.y = -PX * 2;
            sf.x = rand(0, this._width);
            continue;
          }
        }
        if (sf.y > this._height + PX * 2) {
          sf.y = -PX * 2;
          sf.x = rand(0, this._width);
        }
      }

      // 1b. Blizzard pixel wind-streak dashes (flat mode)
      if (isBlizzard) {
        const want = this._reducedMotion ? 6 : clamp(Math.round(this._width / 80), 14, 34);
        while (this._windStreaks.length < want && this._width > 0) {
          this._windStreaks.push({
            x: rand(-this._width * 0.2, this._width),
            y: rand(0, this._height),
            vx: rand(270, 440),
            lenCells: randInt(4, 9),
            alpha: rand(0.18, 0.36),
          });
        }
        for (const ws of this._windStreaks) {
          ws.x += ws.vx * speedFactor * dt;
          ws.y += 28 * dt;
          if (ws.x > this._width + ws.lenCells * PX) {
            ws.x = -ws.lenCells * PX;
            ws.y = rand(0, this._height);
          }
          if (ws.y > this._height) ws.y = rand(0, this._height * 0.5);
        }
      }
    }

    // 1c. Falling Santa parachute gifts (flat & 360°)
    for (let i = this._fallingGifts.length - 1; i >= 0; i--) {
      const g = this._fallingGifts[i];
      g.age += dt;
      if (g.isSky3D) {
        g.el -= g.vElDeg * speedFactor * dt;
        const swayAz = this._reducedMotion ? 0 : Math.sin(g.age * g.swayFreq + g.phase) * g.swayAmpDeg;
        g.az = normalizeYaw(g.startAz + swayAz);
        const proj = this._projectSky(g.az, g.el);
        g.renderX = proj.sx;
        g.renderY = proj.sy;
        if (g.el <= 2.5 || g.age > 24) {
          this._spawnTownBurst360(g.az, Math.max(2, g.el), [g.color, '#ffe600', '#ffffff'], 8);
          this._fallingGifts.splice(i, 1);
        }
      } else {
        g.y += g.vy * speedFactor * dt;
        const swayX = this._reducedMotion ? 0 : Math.sin(g.age * g.swayFreq + g.phase) * g.swayAmp;
        g.renderX = clamp(g.startX + swayX, PX * 6, Math.max(PX * 8, this._width - PX * 6));
        g.renderY = g.y;
        if (g.y >= groundYFlat - PX * 4 || g.age > 26) {
          this._spawnTownBurst(g.renderX, groundYFlat - PX * 3, [g.color, '#ffe600', '#ffffff'], 8);
          this._fallingGifts.splice(i, 1);
        }
      }
    }

    // 1d. Active clicked Wish Lantern bubble timer
    if (this._activeWishBubble) {
      const wb = this._activeWishBubble;
      wb.age += dt;
      if (!wb.isSky3D && wb.ref) {
        wb.x = wb.ref.renderX + PX * 1.5;
        wb.y = wb.ref.renderY + PX * 2;
      }
      if (wb.age >= wb.life) {
        this._activeWishBubble = null;
      }
    }

    // 2. Town Hall bell ringing timer
    if (this._bellRingTimer > 0) {
      this._bellRingTimer = Math.max(0, this._bellRingTimer - dt);
    }

    // 3. Snowmen hop & build-pop timers (flat, 360°, & player-built snowmen)
    for (const sm of this._snowmen) {
      if (sm.hopTimer > 0) sm.hopTimer = Math.max(0, sm.hopTimer - dt);
    }
    for (const sm of this._builtSnowmen) {
      if (sm.hopTimer > 0) sm.hopTimer = Math.max(0, sm.hopTimer - dt);
      if (sm.buildPopTimer > 0) sm.buildPopTimer = Math.max(0, sm.buildPopTimer - dt);
    }
    for (const sm of this._snowmen360) {
      if (sm.hopTimer > 0) sm.hopTimer = Math.max(0, sm.hopTimer - dt);
    }
    for (const sm of this._builtSnowmen360) {
      if (sm.hopTimer > 0) sm.hopTimer = Math.max(0, sm.hopTimer - dt);
      if (sm.buildPopTimer > 0) sm.buildPopTimer = Math.max(0, sm.buildPopTimer - dt);
    }

    // 4. Flat-mode vs 360°-mode town life
    if (!this._skyView.enabled) {
      // Flat wish lanterns drifting upward gently across night sky
      const maxLanternY = Math.max(PX * 16, this._skylineTopPx > 0 ? this._skylineTopPx - PX * 8 : this._height * 0.56);
      for (const ln of this._wishLanternsFlat) {
        ln.y -= ln.vy * (this._reducedMotion ? 0.35 : 1) * dt;
        const swayX = this._reducedMotion ? 0 : Math.sin(t * ln.swayFreq + ln.phase) * ln.swayAmp;
        ln.renderX = clamp(ln.x + swayX, PX * 4, Math.max(PX * 6, this._width - PX * 6));
        ln.renderY = ln.y;
        if (ln.y < -PX * 8) {
          ln.y = maxLanternY + rand(0, PX * 6);
          ln.x = rand(PX * 10, Math.max(PX * 12, this._width - PX * 10));
        }
      }

      // Plaza upgrade & ultrawide wing landmark steam puffs (Cocoa Stand, Winter Market Gazebo, Holiday Express Train)
      if (this._townUpgrades.cocoaStand) {
        this._cocoaSteamTimer += dt;
        if (this._cocoaSteamTimer >= (this._elapsed < this._cocoaBoostUntil ? 0.22 : 0.62)) {
          this._cocoaSteamTimer = 0;
          const cp = this._projectHorizon(350, 0);
          if (Math.abs(cp.dAz) <= this._getActiveHorizonView().fovXDeg * 0.65 && this._plazaSteamPuffs.length < 30) {
            this._plazaSteamPuffs.push({
              x: cp.sx + rand(-PX * 2, PX * 2),
              y: groundYFlat - PX * 6,
              vx: rand(-5, 9),
              vy: rand(-24, -14),
              age: 0,
              life: rand(1.1, 1.7),
              color: '#fff8ee',
            });
          }
        }
      }
      this._wingSteamTimer += dt;
      if (this._wingSteamTimer >= (this._reducedMotion ? 1.1 : 0.58)) {
        this._wingSteamTimer = 0;
        const market = this._townProps.find((p) => p.type === 'market_gazebo');
        if (market && this._plazaSteamPuffs.length < 34) {
          this._plazaSteamPuffs.push({
            x: market.cx + rand(-PX * 6, PX * 6),
            y: market.groundY - PX * 8,
            vx: rand(-6, 10),
            vy: rand(-24, -14),
            age: 0,
            life: rand(1.1, 1.8),
            color: '#fff8ee',
          });
        }
        const workshop = this._townProps.find((p) => p.type === 'toy_workshop');
        if (workshop && this._plazaSteamPuffs.length < 34) {
          this._plazaSteamPuffs.push({
            x: workshop.x + workshop.w - PX * 7,
            y: workshop.y - PX * 2,
            vx: rand(6, 16),
            vy: rand(-26, -15),
            age: 0,
            life: rand(1.4, 2.2),
            color: '#eef7ff',
          });
        }
      }
      if (this._townUpgrades.pixelTrain) {
        const trainW = PX * 46;
        const trainBoost = t < this._trainBoostUntil ? 1.85 : 1;
        const trainSpeed = (this._reducedMotion ? 32 : 66) * trainBoost;
        this._trainX += trainSpeed * dt;
        if (this._trainX > this._width + PX * 10) {
          this._trainX = -trainW - PX * 10;
        }
        this._trainSteamTimer += dt;
        if (this._trainSteamTimer >= (t < this._trainBoostUntil ? 0.14 : 0.34)) {
          this._trainSteamTimer = 0;
          if (this._plazaSteamPuffs.length < 34) {
            this._plazaSteamPuffs.push({
              x: this._trainX + PX * 42,
              y: groundYFlat - PX * 9,
              vx: rand(-18, -6),
              vy: rand(-28, -16),
              age: 0,
              life: rand(1.0, 1.8),
              color: '#eef7ff',
            });
          }
        }
      }
      for (let i = this._plazaSteamPuffs.length - 1; i >= 0; i--) {
        const sp = this._plazaSteamPuffs[i];
        sp.age += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.age >= sp.life) this._plazaSteamPuffs.splice(i, 1);
      }

      // Chimney smoke puffs
      this._chimneyTimer += dt;
      if (this._chimneyTimer >= (this._reducedMotion ? 0.95 : 0.45)) {
        this._chimneyTimer = 0;
        const chimneys = this._buildings.filter((b) => b.chimney);
        if (chimneys.length > 0 && this._townChimneyPuffs.length < 30) {
          const b = pick(chimneys);
          this._townChimneyPuffs.push({
            x: (b.chimney.gx + 1) * PX,
            y: (b.gy - b.chimney.h - 1) * PX,
            vx: rand(6, 16),
            vy: rand(-22, -13),
            age: 0,
            life: rand(1.7, 2.7),
          });
        }
      }
      for (let i = this._townChimneyPuffs.length - 1; i >= 0; i--) {
        const pf = this._townChimneyPuffs[i];
        pf.age += dt;
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        if (pf.age >= pf.life) this._townChimneyPuffs.splice(i, 1);
      }

      // Caroler music notes while BGM is playing!
      if (this._musicPlaying && !this._reducedMotion) {
        this._carolerNoteTimer += dt;
        if (this._carolerNoteTimer >= 0.72) {
          this._carolerNoteTimer = 0;
          const carolers = this._villagers.filter((v) => v.isCaroler);
          if (carolers.length > 0) {
            const c = pick(carolers);
            const groundY = this._getTownGroundY();
            this._spawnTownNotes(c.x, groundY - PX * 12, 1);
          }
        }
      }

      // Villagers stroll, cheer & update speech bubbles
      const cheering =
        this._mode === 'celebration' ||
        this._mode === 'countdown_final' ||
        t < this._crowdCheerUntil;
      const minX = PX * 4;
      const maxX = Math.max(PX * 10, this._width - PX * 4);
      for (const v of this._villagers) {
        if (!v.isCaroler && v.speed > 0 && !this._reducedMotion) {
          v.x += v.dir * v.speed * dt;
          if (v.x < minX) {
            v.x = minX;
            v.dir = 1;
          } else if (v.x > maxX) {
            v.x = maxX;
            v.dir = -1;
          }
        }
        v.waveArms = cheering;
        if (cheering && !this._reducedMotion) {
          v.jumpY = Math.max(0, Math.sin(t * 7.5 + v.phase)) * PX * 2.4;
        } else if (this._musicPlaying && v.isCaroler && !this._reducedMotion) {
          v.jumpY = Math.max(0, Math.sin(t * 4.6 + v.phase)) * PX * 1.1;
        } else {
          v.jumpY = 0;
        }
        if (v.bubble) {
          v.bubble.age += dt;
          if (v.bubble.age >= v.bubble.life) {
            v.bubble = null;
          }
        }
      }

      // Random white 8-bit villager speech bubbles (flat mode, scales cleanly on ultrawide!)
      if (t >= this._nextVillagerBubbleAt && this._villagers.length > 0) {
        const maxBubbles = this._width >= 2000 ? 5 : this._width < 640 ? 2 : 3;
        const speaking = this._villagers.filter((v) => v.bubble);
        if (speaking.length < maxBubbles) {
          const spaced = this._villagers.filter(
            (v) => !v.bubble && speaking.every((s) => Math.abs(v.x - s.x) >= 135)
          );
          const candidates =
            spaced.length > 0
              ? spaced
              : speaking.length < 2
                ? this._villagers.filter((v) => !v.bubble)
                : [];
          if (candidates.length > 0) {
            this._giveVillagerBubble(pick(candidates));
          }
        }
        this._nextVillagerBubbleAt = t + (this._reducedMotion ? rand(3.2, 5.2) : rand(1.6, 3.2));
      }

      // Snowballs flying in playful parabolic arcs + target hit callbacks
      for (let i = this._snowballs.length - 1; i >= 0; i--) {
        const sb = this._snowballs[i];
        sb.age += dt;
        const u = clamp(sb.age / sb.life, 0, 1);
        sb.x = sb.startX + (sb.endX - sb.startX) * u;
        sb.y = sb.startY + (sb.endY - sb.startY) * u - 4 * u * (1 - u) * sb.arcH;
        if (u >= 1) {
          this._snowballs.splice(i, 1);
          this._spawnTownBurst(sb.endX, sb.endY, SNOW_COLORS, 12);
          let targetType = 'snow';
          const allSnowmen = [...this._snowmen, ...this._builtSnowmen];
          const hitSnowman = allSnowmen.find(
            (o) => o !== sb.sourceRef && Math.abs(o.x - sb.endX) <= PX * 9
          );
          const bellProp = this._townProps.find((p) => p.type === 'bell');
          const hitVillager = !hitSnowman
            ? this._villagers.find((v) => Math.abs(v.x - sb.endX) <= PX * 7)
            : null;
          if (hitSnowman) {
            targetType = 'snowman';
            hitSnowman.hopTimer = 0.65;
          } else if (hitVillager) {
            targetType = 'villager';
            hitVillager.waveArms = true;
            this._giveVillagerBubble(hitVillager);
          } else if (bellProp && sb.endX >= bellProp.x - PX * 2 && sb.endX <= bellProp.x + bellProp.w + PX * 2) {
            targetType = 'bell';
            this._bellRingTimer = Math.max(this._bellRingTimer, 0.9);
          }
          if (this._onSnowballHit && this.canvas) {
            const rect = this.canvas.getBoundingClientRect();
            try {
              this._onSnowballHit({
                targetType,
                x: rect.left + sb.endX,
                y: rect.top + sb.endY,
              });
            } catch {
              // Keep canvas resilient if listener throws
            }
          }
          this._notifyTownInteract('snowball_splat');
        }
      }
    }

    // 4-horizon. Unified 360° horizon town life (runs in BOTH flat-swipe and 360° dome modes)
    {
      const sv = this._getActiveHorizonView();
      const halfVis = sv.fovXDeg * 0.52;

      // 4a. 360° Chimney smoke puffs
      this._chimney360Timer += dt;
      if (this._chimney360Timer >= (this._reducedMotion ? 0.9 : 0.42)) {
        this._chimney360Timer = 0;
        const chimneys = this._skyline360.filter(
          (c) => c.hasChimney && Math.abs(shortestDelta(sv.yawDeg, c.azDeg)) <= halfVis
        );
        const workshopVis = Math.abs(shortestDelta(sv.yawDeg, 318)) <= halfVis;
        if (this._town360ChimneyPuffs.length < 26 && (chimneys.length > 0 || workshopVis)) {
          const useWorkshop = workshopVis && (chimneys.length === 0 || Math.random() < 0.25);
          const chosen = useWorkshop ? null : pick(chimneys);
          const azDeg = useWorkshop ? 318 : chosen.azDeg;
          const startHCells = useWorkshop
            ? Math.round((13 * this._getTownUnit360()) / PX)
            : chosen.heightCells + chosen.chimneyH;
          this._town360ChimneyPuffs.push({
            azDeg,
            startHCells,
            dyPx: 0,
            vAz: rand(0.4, 1.1),
            vyPx: rand(-22, -13),
            age: 0,
            life: rand(1.7, 2.7),
          });
        }
      }
      for (let i = this._town360ChimneyPuffs.length - 1; i >= 0; i--) {
        const pf = this._town360ChimneyPuffs[i];
        pf.age += dt;
        pf.azDeg = normalizeYaw(pf.azDeg + pf.vAz * dt);
        pf.dyPx += pf.vyPx * dt;
        if (pf.age >= pf.life) this._town360ChimneyPuffs.splice(i, 1);
      }

      // 4b. 360° Singing carolers ♪ notes while BGM is playing
      if (this._musicPlaying && !this._reducedMotion) {
        this._caroler360NoteTimer += dt;
        if (this._caroler360NoteTimer >= 0.65) {
          this._caroler360NoteTimer = 0;
          const carolers = this._villagers360.filter(
            (v) => v.isCaroler && Math.abs(shortestDelta(sv.yawDeg, v.azDeg)) <= halfVis
          );
          if (carolers.length > 0) {
            const c = pick(carolers);
            this._spawnTownNotes360(c.azDeg, 4.5, 1);
          }
        }
      }

      // 4c. 360° Villagers stroll, bounce cleanly outside South Bay [159°..201°], cheer & update bubbles
      const cheering =
        this._mode === 'celebration' ||
        this._mode === 'countdown_final' ||
        t < this._crowdCheerUntil;
      for (const v of this._villagers360) {
        if (!v.isCaroler && v.speedDeg > 0 && !this._reducedMotion) {
          const nextAz = normalizeYaw(v.azDeg + v.dir * v.speedDeg * dt);
          if (nextAz > 159 && nextAz < 201) {
            // Bounce back cleanly along snowy promenade edge so villagers never walk on water
            v.dir = v.azDeg <= 180 ? -1 : 1;
            v.azDeg = v.azDeg <= 180 ? 159 : 201;
          } else {
            v.azDeg = nextAz;
          }
        }
        v.waveArms = cheering;
        if (cheering && !this._reducedMotion) {
          v.jumpY = Math.max(0, Math.sin(t * 7.5 + v.phase)) * PX * 2.4;
        } else if (this._musicPlaying && v.isCaroler && !this._reducedMotion) {
          v.jumpY = Math.max(0, Math.sin(t * 4.6 + v.phase)) * PX * 1.1;
        } else {
          v.jumpY = 0;
        }
        if (v.bubble) {
          v.bubble.age += dt;
          if (v.bubble.age >= v.bubble.life) {
            v.bubble = null;
          }
        }
      }

      // Random white 8-bit villager speech bubbles (360° mode, visible villagers)
      if (t >= this._nextVillager360BubbleAt && this._villagers360.length > 0) {
        const maxBubbles = this._width >= 2000 ? 5 : this._width < 640 ? 2 : 3;
        const visHalf = sv.fovXDeg * 0.44;
        const visible = this._villagers360.filter(
          (v) => Math.abs(shortestDelta(sv.yawDeg, v.azDeg)) <= visHalf
        );
        const speaking = visible.filter((v) => v.bubble);
        if (speaking.length < maxBubbles && visible.length > 0) {
          const speakingSx = speaking.map((s) => this._projectHorizon(s.azDeg, 0).sx);
          const spaced = visible.filter((v) => {
            if (v.bubble) return false;
            const sx = this._projectHorizon(v.azDeg, 0).sx;
            return speakingSx.every((os) => Math.abs(sx - os) >= 140);
          });
          const candidates =
            spaced.length > 0
              ? spaced
              : speaking.length < 2
                ? visible.filter((v) => !v.bubble)
                : [];
          if (candidates.length > 0) {
            this._giveVillagerBubble(pick(candidates));
          }
        }
        this._nextVillager360BubbleAt = t + (this._reducedMotion ? rand(3.0, 4.8) : rand(1.5, 3.1));
      }

      // 4d. 360° Parabolic snowballs + target hit callbacks
      for (let i = this._snowballs360.length - 1; i >= 0; i--) {
        const sb = this._snowballs360[i];
        sb.age += dt;
        const u = clamp(sb.age / sb.life, 0, 1);
        sb.az = normalizeYaw(sb.startAz + sb.deltaAz * u);
        sb.yOffPx = PX * 7 + 4 * u * (1 - u) * sb.arcPx;
        if (u >= 1) {
          this._snowballs360.splice(i, 1);
          this._spawnTownBurst360(sb.endAz, 2.5, SNOW_COLORS, 14);
          let targetType = 'snow';
          const allSnowmen360 = [...this._snowmen360, ...this._builtSnowmen360];
          const hitSnowman = allSnowmen360.find(
            (o) => o !== sb.sourceRef && Math.abs(shortestDelta(o.azDeg, sb.endAz)) <= 8
          );
          const hitVillager = !hitSnowman
            ? this._villagers360.find((v) => Math.abs(shortestDelta(v.azDeg, sb.endAz)) <= 7)
            : null;
          if (hitSnowman) {
            targetType = 'snowman';
            hitSnowman.hopTimer = 0.65;
          } else if (hitVillager) {
            targetType = 'villager';
            hitVillager.waveArms = true;
            this._giveVillagerBubble(hitVillager);
          } else if (Math.abs(shortestDelta(0, sb.endAz)) <= 10) {
            targetType = 'bell';
            this._bellRingTimer = Math.max(this._bellRingTimer, 0.9);
          }
          if (this._onSnowballHit && this.canvas) {
            const rect = this.canvas.getBoundingClientRect();
            const proj = this._projectHorizon(sb.endAz, 2);
            try {
              this._onSnowballHit({
                targetType,
                x: rect.left + proj.sx,
                y: rect.top + proj.sy,
              });
            } catch {
              // Keep canvas resilient if listener throws
            }
          }
          this._notifyTownInteract('snowball_splat');
        }
      }

      // 4e. 360° Floating glowing sky lanterns (3D dome mode only)
      if (this._skyView.enabled) {
        const lanternFactor = this._reducedMotion ? 0.35 : 1;
        for (const ln of this._skyLanterns360) {
          ln.elDeg += ln.riseSpeed * lanternFactor * dt;
          if (ln.elDeg > 78) {
            ln.elDeg = rand(8, 14);
            ln.azDeg = rand(0, 360);
          }
        }
      }

      // 4f. 360° Illuminated Holiday Bay Boat cruising back & forth across South Bay
      const boat = this._bayBoat360;
      boat.azDeg += boat.dir * boat.speedDegPerSec * (this._reducedMotion ? 0.35 : 1) * dt;
      if (boat.azDeg >= 194) {
        boat.azDeg = 194;
        boat.dir = -1;
      } else if (boat.azDeg <= 166) {
        boat.azDeg = 166;
        boat.dir = 1;
      }

      // 4g. 360° Pixel shooting star + meteor shower mode (3D dome mode only)
      if (this._skyView.enabled) {
        if (this._weather === 'meteor') {
          if (t >= this._nextShootingStar360At && this._meteors360.length < (this._reducedMotion ? 3 : 6)) {
            const dir = Math.random() < 0.6 ? 1 : -1;
            const colors = ['#00f5ff', '#ff3b7f', '#ffe600', '#39ff14', '#c85cff'];
            this._meteors360.push({
              az: normalizeYaw(sv.yawDeg + rand(-42, 42)),
              el: rand(26, 72),
              vAz: dir * (this._reducedMotion ? 16 : rand(24, 34)),
              vEl: this._reducedMotion ? -6 : rand(-13, -8),
              color: pick(colors),
              age: 0,
              life: rand(0.65, 1.0),
            });
            this._nextShootingStar360At = t + (this._reducedMotion ? rand(1.4, 2.4) : rand(0.8, 1.8));
          }
          for (let i = this._meteors360.length - 1; i >= 0; i--) {
            const m = this._meteors360[i];
            m.az = normalizeYaw(m.az + m.vAz * dt);
            m.el += m.vEl * dt;
            m.age += dt;
            if (m.age >= m.life) this._meteors360.splice(i, 1);
          }
        } else {
          if (this._meteors360.length > 0) this._meteors360.length = 0;
          if (!this._shootingStar360 && t >= this._nextShootingStar360At) {
            const dir = Math.random() < 0.55 ? 1 : -1;
            this._shootingStar360 = {
              az: normalizeYaw(sv.yawDeg + rand(-35, 35)),
              el: rand(30, 68),
              vAz: dir * (this._reducedMotion ? 14 : 24),
              vEl: this._reducedMotion ? -5 : -9,
              color: '#00f5ff',
              age: 0,
              life: rand(0.65, 0.95),
            };
            this._nextShootingStar360At = t + (this._reducedMotion ? rand(12, 20) : rand(5, 11));
          } else if (this._shootingStar360) {
            const st = this._shootingStar360;
            st.az = normalizeYaw(st.az + st.vAz * dt);
            st.el += st.vEl * dt;
            st.age += dt;
            if (st.age >= st.life) {
              this._shootingStar360 = null;
            }
          }
        }
      }

      // 4h. 360° World-pinned popups & music notes
      for (let i = this._town360Popups.length - 1; i >= 0; i--) {
        const pop = this._town360Popups[i];
        pop.age += dt;
        pop.el += pop.vEl * dt;
        if (pop.age >= pop.life) this._town360Popups.splice(i, 1);
      }
      for (let i = this._town360Notes.length - 1; i >= 0; i--) {
        const n = this._town360Notes[i];
        n.age += dt;
        n.az = normalizeYaw(n.az + n.vAz * dt);
        n.el += n.vEl * dt;
        if (n.age >= n.life) this._town360Notes.splice(i, 1);
      }
    }

    // 5. Flat-mode town popups & notes (also renders screen-space spawnTownFeedback popups in 360° mode)
    for (let i = this._townPopups.length - 1; i >= 0; i--) {
      const pop = this._townPopups[i];
      pop.age += dt;
      pop.y += pop.vy * dt;
      if (pop.age >= pop.life) this._townPopups.splice(i, 1);
    }
    for (let i = this._townNotes.length - 1; i >= 0; i--) {
      const n = this._townNotes[i];
      n.age += dt;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      if (n.age >= n.life) this._townNotes.splice(i, 1);
    }
  }

  _getSantaBand(w, h, spriteHeight, cellPx) {
    if (w <= 520 && h > w) {
      const minY = Math.max(56, Math.floor(h * 0.10));
      const maxAllowed = Math.min(Math.floor(h * 0.33), this._skylineTopPx - spriteHeight - cellPx * 8);
      const maxY = Math.max(minY + PX * 4, maxAllowed);
      return { minY, maxY };
    }
    const minY = w <= 520 ? Math.max(96, Math.floor(h * 0.17)) : Math.max(92, Math.floor(h * 0.14));
    const maxAllowed = Math.min(h * 0.42, this._skylineTopPx - spriteHeight - cellPx * 8);
    const maxY = Math.max(minY + cellPx * 2, maxAllowed);
    return { minY, maxY };
  }

  _spawnSanta(direction = 'ltr', immediate = false) {
    const cellPx = this._width < 480 ? 3 : PX;
    const spriteCols = SANTA_FRAME_A[0].length;
    const spriteRows = SANTA_FRAME_A.length;
    const width = spriteCols * cellPx;
    const height = spriteRows * cellPx;

    const { minY, maxY } = this._getSantaBand(this._width, this._height, height, cellPx);
    const baseY = clamp(rand(minY, maxY), 56, Math.max(56, this._height - height - cellPx * 8));

    // Constant real-world horizontal speed in CSS px/sec (never scales with viewport width!)
    const speed = this._reducedMotion ? rand(85, 105) : rand(110, 145);
    const x = immediate
      ? direction === 'ltr'
        ? Math.min(cellPx * 4, Math.max(0, this._width - width))
        : Math.max(0, this._width - width - cellPx * 4)
      : direction === 'ltr'
        ? -width - cellPx * 4
        : this._width + cellPx * 4;

    this._santa = {
      direction,
      x,
      baseY,
      renderY: baseY,
      cellPx,
      width,
      height,
      speed,
      age: 0,
      hopTimer: 0,
      dustTimer: 0,
      bellsRung: 0,
      maxAutoBells: clamp(Math.round(this._width / 480), 2, 5),
      nextBellAt: rand(1.4, 2.5),
      midGiftDropped: false,
    };
    this._nextSantaAt = Infinity;
  }

  _emitSantaSparklesAndNotes(cx, cy, isClick = false) {
    const noteCount = isClick ? 3 : 2;
    for (let i = 0; i < noteCount; i++) {
      this._santaNotes.push({
        x: cx + rand(-PX * 6, PX * 6),
        y: cy - PX * 2,
        vx: rand(-22, 22),
        vy: isClick ? rand(-58, -36) : rand(-42, -26),
        color: i % 2 === 0 ? '#ffe600' : '#00f5ff',
        age: 0,
        life: isClick ? 1.2 : 0.95,
      });
    }

    const sparkleCount = isClick ? (this._reducedMotion ? 10 : 18) : 6;
    this._reserveParticles(sparkleCount, isClick ? 1.3 : 1);
    for (let i = 0; i < sparkleCount; i++) {
      const a = (i / sparkleCount) * Math.PI * 2 + rand(-0.2, 0.2);
      const sp = isClick ? rand(55, 130) : rand(26, 58);
      const pal = i % 3 === 0 ? PALETTE[2] : i % 3 === 1 ? PALETTE[1] : PALETTE[6];
      this._particles.push({
        x: cx + rand(-PX * 3, PX * 3),
        y: cy + rand(-PX * 2, PX * 2),
        prevX: cx,
        prevY: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 12,
        color: pal.main,
        light: '#ffffff',
        dark: pal.dark,
        age: 0,
        life: isClick ? rand(0.45, 0.85) : rand(0.35, 0.6),
        gravity: 48,
        drag: 2.8,
        size: isClick && i % 4 === 0 ? 2 : 1,
        twinkle: true,
        trail: false,
      });
    }
  }

  _updateSanta(dt) {
    // Schedule random flight pass
    if (!this._santa && this._nextSantaAt !== null && this._elapsed >= this._nextSantaAt) {
      this._spawnSanta(Math.random() < 0.5 ? 'ltr' : 'rtl', false);
    }

    if (this._santa) {
      const s = this._santa;
      s.age += dt;
      s.x += (s.direction === 'ltr' ? 1 : -1) * s.speed * dt;

      if (s.hopTimer > 0) {
        s.hopTimer = Math.max(0, s.hopTimer - dt);
      }

      const bobAmp = this._reducedMotion ? PX * 0.7 : PX * 2;
      const bob = Math.sin(s.age * 2.5) * bobAmp;
      const hopPhase = s.hopTimer > 0 ? Math.sin((s.hopTimer / 0.55) * Math.PI) : 0;
      const hopOffset = -hopPhase * PX * 4.5;
      s.renderY = s.baseY + bob + hopOffset;

      // Drop 1 automatic bonus parachute gift midway through each Santa pass
      const midX = s.x + s.width * 0.5;
      if (
        !s.midGiftDropped &&
        ((s.direction === 'ltr' && midX >= this._width * 0.5) ||
          (s.direction === 'rtl' && midX <= this._width * 0.5))
      ) {
        s.midGiftDropped = true;
        this._spawnParachuteGifts({ x: midX, y: s.renderY + s.height * 0.72 }, null, 1);
      }

      // Trailing golden/cyan pixel stardust behind the sleigh
      s.dustTimer += dt;
      const dustInterval = this._reducedMotion ? 0.14 : 0.065;
      if (s.dustTimer >= dustInterval && this._santaDust.length < 40) {
        s.dustTimer = 0;
        const tailX = s.direction === 'ltr' ? s.x + PX : s.x + s.width - PX;
        this._santaDust.push({
          x: tailX + rand(-PX, PX),
          y: s.renderY + s.height * 0.6 + rand(-PX * 2, PX * 2),
          vx: (s.direction === 'ltr' ? -1 : 1) * rand(10, 26),
          vy: rand(-6, 14),
          color: Math.random() < 0.6 ? '#ffe600' : '#00f5ff',
          age: 0,
          life: rand(0.55, 0.95),
        });
      }

      // Random sleigh bell ringing while on screen (1-3 times per crossing)
      const onScreen = s.x + s.width > PX * 6 && s.x < this._width - PX * 6;
      if (onScreen && s.bellsRung < s.maxAutoBells && s.age >= s.nextBellAt) {
        s.bellsRung++;
        s.nextBellAt = s.age + rand(2.4, 4.8);
        const cx = s.x + s.width * 0.5;
        const cy = s.renderY + s.height * 0.35;
        this._emitSantaSparklesAndNotes(cx, cy, false);
        if (this._onSantaBell && this.canvas) {
          const rect = this.canvas.getBoundingClientRect();
          try {
            this._onSantaBell({
              source: 'auto',
              x: rect.left + cx,
              y: rect.top + cy,
              proximity: 1,
            });
          } catch {
            // Keep animation loop resilient if listener throws
          }
        }
      }

      // Clean exit once fully past viewport edge
      const exitedRight = s.direction === 'ltr' && s.x > this._width + PX * 8;
      const exitedLeft = s.direction === 'rtl' && s.x + s.width < -PX * 8;
      if (exitedRight || exitedLeft) {
        this._santa = null;
        this._nextSantaAt = this._elapsed + rand(18, 36);
      }
    }

    // Update stardust trail
    for (let i = this._santaDust.length - 1; i >= 0; i--) {
      const d = this._santaDust[i];
      d.age += dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.age >= d.life) {
        this._santaDust.splice(i, 1);
      }
    }

    // Update rising music note particles
    for (let i = this._santaNotes.length - 1; i >= 0; i--) {
      const n = this._santaNotes[i];
      n.age += dt;
      n.x += n.vx * dt + Math.sin(n.age * 7) * 14 * dt;
      n.y += n.vy * dt;
      if (n.age >= n.life) {
        this._santaNotes.splice(i, 1);
      }
    }

    // Update "HO HO HO!" pixel popups
    for (let i = this._santaPopups.length - 1; i >= 0; i--) {
      const pop = this._santaPopups[i];
      pop.age += dt;
      pop.y -= 26 * dt;
      if (pop.age >= pop.life) {
        this._santaPopups.splice(i, 1);
      }
    }
  }

  _triggerAutoLaunch() {
    if (this._skyView.enabled) {
      const sv = this._skyView;
      if (this._mode === 'celebration') {
        const span = !this._reducedMotion && Math.random() < 0.35 ? 160 : 75;
        if (!this._reducedMotion && this._autoLaunchCount % 4 === 0) {
          const cAz = normalizeYaw(sv.yawDeg + rand(-36, 36));
          const el = rand(24, 52);
          this._spawnSkyRocket(normalizeYaw(cAz - 12), el, 'six', true, 1);
          this._scheduledLaunches.push({
            fireAt: this._elapsed + 0.11,
            isSky3D: true,
            az: normalizeYaw(cAz + 12),
            el: clamp(el + rand(-4, 4), 16, 68),
            pattern: 'seven',
            fast: true,
            scale: 1,
          });
        } else {
          this._spawnSkyRocket(
            normalizeYaw(sv.yawDeg + rand(-span, span)),
            rand(18, 62),
            'random',
            true,
            1
          );
          if (!this._reducedMotion && Math.random() < 0.4) {
            this._scheduledLaunches.push({
              fireAt: this._elapsed + rand(0.08, 0.2),
              isSky3D: true,
              az: normalizeYaw(sv.yawDeg + rand(-110, 110)),
              el: rand(18, 64),
              pattern: 'random',
              fast: true,
              scale: 1,
            });
          }
        }
        this._nextAutoLaunchAt =
          this._elapsed + (this._reducedMotion ? rand(0.75, 1.1) : rand(0.26, 0.46));
      } else if (this._mode === 'countdown_final') {
        this._spawnSkyRocket(
          normalizeYaw(sv.yawDeg + rand(-70, 70)),
          rand(18, 56),
          'random',
          true,
          1
        );
        this._nextAutoLaunchAt =
          this._elapsed + (this._reducedMotion ? rand(0.75, 1.0) : rand(0.38, 0.55));
      } else {
        this._spawnSkyRocket(
          normalizeYaw(sv.yawDeg + rand(-75, 75)),
          rand(18, 56),
          'random',
          false,
          1
        );
        this._nextAutoLaunchAt =
          this._elapsed + (this._reducedMotion ? rand(3.2, 4.4) : rand(1.9, 2.7));
      }
      return;
    }

    const minY = Math.max(PX * 12, this._height * 0.12);
    const maxY = Math.max(minY + PX * 8, Math.min(this._height * 0.56, this._skylineTopPx - PX * 8));

    if (this._mode === 'celebration') {
      if (!this._reducedMotion && this._autoLaunchCount % 4 === 0) {
        this._spawnSixSevenPair();
      } else {
        const tx = rand(this._width * 0.1, this._width * 0.9);
        const ty = rand(minY, maxY);
        this._spawnRocket(tx, ty, 'random', true, 1);

        // Occasional rapid bonus burst for dense joyous celebration energy
        if (!this._reducedMotion && Math.random() < 0.35) {
          this._scheduledLaunches.push({
            fireAt: this._elapsed + rand(0.08, 0.18),
            tx: rand(this._width * 0.12, this._width * 0.88),
            ty: rand(minY, maxY),
            pattern: 'random',
            fast: true,
            scale: 1,
          });
        }
      }

      this._nextAutoLaunchAt =
        this._elapsed + (this._reducedMotion ? rand(0.75, 1.1) : rand(0.24, 0.42));
    } else if (this._mode === 'countdown_final') {
      const tx = rand(this._width * 0.12, this._width * 0.88);
      const ty = rand(minY, maxY);
      this._spawnRocket(tx, ty, 'random', true, 1);
      this._nextAutoLaunchAt =
        this._elapsed + (this._reducedMotion ? rand(0.75, 1.0) : rand(0.38, 0.52));
    } else {
      // 'ambient'
      const tx = rand(this._width * 0.14, this._width * 0.86);
      const ty = rand(minY, maxY);
      this._spawnRocket(tx, ty, 'random', false, 1);
      this._nextAutoLaunchAt =
        this._elapsed + (this._reducedMotion ? rand(3.4, 4.6) : rand(2.1, 2.9));
    }
  }

  // ---------------------------------------------------------------------------
  // Pure 8-Bit Crisp Rendering
  // ---------------------------------------------------------------------------

  _render() {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    if (this._skyView.enabled) {
      this._renderSky360(ctx);
      return;
    }

    // 1. Pre-rendered stepped pixel night sky, dither seams, moon, far skyline
    if (this._bgCanvas) {
      ctx.drawImage(this._bgCanvas, 0, 0);
    } else {
      ctx.fillStyle = SKY_BANDS[0];
      ctx.fillRect(0, 0, this._width, this._height);
    }

    // 1b. Flat-mode Aurora Borealis curtains when weather is 'aurora'
    if (this._weather === 'aurora') {
      this._renderFlatAurora(ctx);
    }

    // 2. Subtle stepped pixel sky-flash illumination (disabled in reduced motion)
    if (!this._reducedMotion && this._flashes.length > 0) {
      this._renderSkyFlashes(ctx);
    }

    // 3. Twinkling 8-bit stars, occasional shooting star, or multi-color meteor shower
    this._renderStars(ctx);
    if (this._weather === 'meteor') {
      for (const m of this._meteors) {
        this._renderShootingStar(ctx, m);
      }
    } else if (this._shootingStar) {
      this._renderShootingStar(ctx, this._shootingStar);
    }

    // 3b. Floating interactive 2027 Wish Lanterns (flat mode)
    if (this._wishLanternsFlat.length > 0) {
      this._renderFlatWishLanterns(ctx);
    }

    // 4. Rockets & firework particles (behind foreground city skyline)
    this._renderRockets(ctx);
    this._renderParticles(ctx);

    // 4b. Background falling 8-bit snowflakes drifting *behind* foreground town buildings & landmarks
    if (this._snowflakes.length > 0) {
      this._renderSnowflakes(ctx, 'bg');
    }

    // 5. Unified pannable 360° horizon (12 world landmarks + ordinary city + 8 festive landmarks + plaza + snowdrifts + villagers)
    this._renderSky360HorizonAndLandmarks(ctx, this._getTownGroundY());
    this._renderTownEffects(ctx);

    // 5b. Foreground falling 8-bit pixel snowflakes (collide with snowdrifts!) & blizzard wind dashes
    if (this._snowflakes.length > 0) {
      this._renderSnowflakes(ctx, 'fg');
    }
    if (this._weather === 'blizzard' && this._windStreaks.length > 0) {
      this._renderWindStreaks(ctx);
    }

    // 6. Flying 8-bit Santa & reindeer sleigh + stardust + notes + "HO HO HO!" + parachute gifts
    if (this._santaDust.length > 0 || this._santa || this._santaNotes.length > 0 || this._santaPopups.length > 0) {
      this._renderSantaLayer(ctx);
    }
    if (this._fallingGifts.length > 0) {
      this._renderFallingGifts(ctx, false);
    }

    // 7. Celebration drifting 8-bit pixel confetti sparkles
    if (this._confetti.length > 0) {
      this._renderConfetti(ctx);
    }

    // 7b. Active Wish Lantern bubble/card (top-most readable UI)
    if (this._activeWishBubble && !this._activeWishBubble.isSky3D) {
      this._renderActiveWishBubble(ctx);
    }

    // 8. Top-most true-to-scale 8-bit cursor charge preview ring
    if (this._chargePreview && this._chargePreview.active) {
      this._renderChargePreview(ctx, this._chargePreview);
    }
  }

  _renderSky360(ctx) {
    // 1. Pitch-responsive stepped 8-bit sky dome gradient (deep zenith -> indigo horizon)
    this._renderSky360Bands(ctx);

    // 1b. Shimmering 8-bit Aurora Borealis (Northern Lights) ribbons across the sky dome
    this._renderSky360Aurora(ctx);

    // 2. Milky Way pixel dust + 260 spherical stars + constellations (Big Dipper, "6", "7") + Shooting Star / Meteors + Moon
    this._renderSky360StarsAndConstellations(ctx);
    if (this._weather === 'meteor') {
      for (const m of this._meteors360) {
        this._renderSky360ShootingStar(ctx, m);
      }
    } else if (this._shootingStar360) {
      this._renderSky360ShootingStar(ctx, this._shootingStar360);
    }
    this._renderSky360Moon(ctx);

    // 2b. Floating glowing 8-bit sky lanterns drifting gently overhead
    if (this._skyLanterns360.length > 0) {
      this._renderSky360Lanterns(ctx);
    }

    // 3. Subtle stepped pixel sky-flash illumination (reprojected in 360° space)
    if (!this._reducedMotion && this._flashes.length > 0) {
      this._renderSkyFlashes(ctx, true);
    }

    // 4. World-pinned rockets & firework particles (behind wraparound skyline)
    this._renderRockets(ctx, true);
    this._renderParticles(ctx, true);

    // 4b. Far-depth world-anchored spherical snowflakes drifting *behind* 360° town buildings
    if (this._snowflakes360.length > 0) {
      this._renderSnowflakes360(ctx, 'far');
    }

    // 5. Seamless 360° wraparound festive town + flush snowy promenade + snowdrifts + 8 landmarks + villagers & bubbles
    const horizon = this._projectSky(this._skyView.yawDeg, 0);
    if (horizon.sy < this._height + 340) {
      this._renderSky360HorizonAndLandmarks(ctx, horizon.sy);
    }

    // 5b. Mid & near world-anchored spherical 360° snowflakes + world-space blizzard wind dashes
    if (this._snowflakes360.length > 0) {
      this._renderSnowflakes360(ctx, 'near');
    }
    if (this._weather === 'blizzard' && this._windStreaks360.length > 0) {
      this._renderWindStreaks360(ctx);
    }

    // 6. Globe-orbiting 8-bit Santa & reindeer sleigh + stardust + notes + "HO HO HO!" + parachute gifts
    this._renderSky360SantaLayer(ctx);
    if (this._fallingGifts.length > 0) {
      this._renderFallingGifts(ctx, true);
    }

    // 7. Celebration drifting 8-bit confetti
    if (this._confetti.length > 0) {
      this._renderConfetti(ctx);
    }

    // 7b. Screen-space feedback popups (spawnTownFeedback / gift catch) + active Wish Lantern card
    if (this._townPopups.length > 0) {
      const fxPx = this._width < 480 ? 3 : 4;
      for (const pop of this._townPopups) {
        const progress = pop.age / pop.life;
        if (progress > 0.72 && Math.floor(pop.age * 16) % 2 === 0) continue;
        const fill = progress < 0.16 ? '#ffffff' : pop.color;
        this._drawMicroText(ctx, pop.text, pop.x, pop.y, fxPx, fill);
      }
    }
    if (this._activeWishBubble && this._activeWishBubble.isSky3D) {
      this._renderActiveWishBubble(ctx);
    }

    // 8. Top-most true-to-scale 8-bit cursor charge preview ring
    if (this._chargePreview && this._chargePreview.active) {
      this._renderChargePreview(ctx, this._chargePreview);
    }
  }

  _renderFlatAurora(ctx) {
    const t = this._elapsed;
    const waveRate = this._reducedMotion ? 0.25 : 0.8;
    const colW = PX * 2;
    const cols = Math.ceil(this._width / colW);
    const maxSkyY = this._skylineTopPx > 0 ? this._skylineTopPx : this._height * 0.65;
    const bands = [
      { baseY: Math.max(PX * 18, maxSkyY * 0.42), hCells: 18, alpha: 0.34, freq: 0.08, off: 0 },
      { baseY: Math.max(PX * 24, maxSkyY * 0.6), hCells: 14, alpha: 0.24, freq: 0.11, off: 2.3 },
    ];
    ctx.save();
    for (const band of bands) {
      for (let i = 0; i < cols; i++) {
        const edgeFade = Math.sin((i / Math.max(1, cols - 1)) * Math.PI);
        if (edgeFade <= 0.05) continue;
        const gx = i * colW;
        const wave = Math.sin(t * waveRate + i * band.freq + band.off) * PX * 6 +
          Math.cos(t * waveRate * 0.6 - i * band.freq * 0.5) * PX * 3;
        const botY = snap(band.baseY + wave);
        const colH = Math.max(6, Math.round(band.hCells * (0.55 + 0.45 * edgeFade)));
        for (let c = 0; c < 4; c++) {
          const segH = Math.max(1, Math.floor(colH / 4));
          const sy = botY - (c + 1) * segH * PX;
          const colorIdx = (c + Math.floor((i * 0.2 + t * 1.1) % AURORA_COLORS.length) + AURORA_COLORS.length) % AURORA_COLORS.length;
          ctx.fillStyle = c === 0 ? '#39ff14' : c === 1 ? '#00f5ff' : AURORA_COLORS[colorIdx];
          ctx.globalAlpha = band.alpha * edgeFade * (c === 0 ? 1.1 : c === 3 ? 0.5 : 0.85);
          ctx.fillRect(gx, sy, colW, segH * PX);
        }
      }
    }
    ctx.restore();
  }

  _renderFlatWishLanterns(ctx) {
    const t = this._elapsed;
    ctx.save();
    for (const ln of this._wishLanternsFlat) {
      const gx = snap(ln.renderX);
      const gy = snap(ln.renderY);
      const highlighted = t < ln.glowUntil;
      const w = PX * 3;
      const h = PX * 4;
      // Warm stepped outer halo
      ctx.globalAlpha = highlighted ? 0.42 : 0.2;
      ctx.fillStyle = highlighted ? '#ffe600' : '#ff9d00';
      ctx.fillRect(gx - PX, gy - PX, w + PX * 2, h + PX * 2);
      // Lantern paper body + gold top rim + flickering candle flame
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = ln.color;
      ctx.fillRect(gx, gy, w, h);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(gx, gy, w, Math.max(2, PX * 0.5));
      ctx.fillStyle = '#fff7a8';
      ctx.fillRect(gx + PX * 0.5, gy + h - PX, PX * 2, PX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx + PX, gy + h - PX, PX, PX);
      if (highlighted) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(gx - PX * 2, gy + PX, PX, PX);
        ctx.fillRect(gx + w + PX, gy + PX, PX, PX);
        ctx.fillRect(gx + PX, gy - PX * 2, PX, PX);
      }
    }
    ctx.restore();
  }

  _renderWindStreaks(ctx) {
    ctx.save();
    ctx.fillStyle = '#dcf4ff';
    for (const ws of this._windStreaks) {
      ctx.globalAlpha = ws.alpha;
      ctx.fillRect(snap(ws.x), snap(ws.y), ws.lenCells * PX, Math.max(2, Math.floor(PX * 0.5)));
    }
    ctx.restore();
  }

  _renderWindStreaks360(ctx) {
    const sv = this._skyView;
    const cullX = sv.fovXDeg * 0.6;
    const cullY = sv.fovYDeg * 0.6;
    ctx.save();
    ctx.fillStyle = '#dcf4ff';
    for (const ws of this._windStreaks360) {
      const p = this._projectSky(ws.azDeg, ws.elDeg);
      if (Math.abs(p.dAz) > cullX || Math.abs(p.relEl) > cullY) continue;
      ctx.globalAlpha = ws.alpha;
      ctx.fillRect(snap(p.sx), snap(p.sy), ws.lenCells * PX, Math.max(2, Math.floor(PX * 0.5)));
    }
    ctx.restore();
  }

  _renderSnowflakes360(ctx, pass = 'all') {
    const sv = this._skyView;
    const cullX = sv.fovXDeg * 0.58;
    const cullY = sv.fovYDeg * 0.58;
    const count = this._reducedMotion
      ? Math.floor(this._snowflakes360.length * 0.55)
      : this._snowflakes360.length;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const sf = this._snowflakes360[i];
      if (pass === 'far' && sf.depth >= 0.9) continue;
      if (pass === 'near' && sf.depth < 0.9) continue;
      const p = this._projectSky(sf.azDeg, sf.elDeg);
      if (Math.abs(p.dAz) > cullX || Math.abs(p.relEl) > cullY) continue;
      if (p.sx < -PX * 2 || p.sx > this._width + PX * 2 || p.sy < -PX * 2 || p.sy > this._height + PX * 2) continue;
      ctx.globalAlpha = sf.alpha ?? 1;
      ctx.fillStyle = sf.color;
      ctx.fillRect(snap(p.sx), snap(p.sy), sf.size * PX, sf.size * PX);
    }
    ctx.restore();
  }

  _renderFallingGifts(ctx, inSky3D = false) {
    for (const g of this._fallingGifts) {
      if (Boolean(g.isSky3D) !== inSky3D) continue;
      if (inSky3D) {
        const proj = this._projectSky(g.az, g.el);
        if (Math.abs(proj.dAz) > this._skyView.fovXDeg * 0.62) continue;
      }
      const cx = snap(g.renderX);
      const cy = snap(g.renderY);

      // 1. White/striped 8-bit parachute canopy above gift box
      const canopyY = cy - PX * 7;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - PX * 2, canopyY, PX * 4, PX);
      ctx.fillRect(cx - PX * 3, canopyY + PX, PX * 6, PX * 2);
      ctx.fillStyle = g.stripeColor;
      ctx.fillRect(cx - PX, canopyY, PX * 2, PX * 3);
      ctx.fillRect(cx - PX * 3, canopyY + PX * 2, PX, PX);
      ctx.fillRect(cx + PX * 2, canopyY + PX * 2, PX, PX);

      // 2. Thin diagonal parachute cords linking canopy to gift
      ctx.fillStyle = '#e0f6ff';
      ctx.fillRect(cx - PX * 2, canopyY + PX * 3, 2, PX * 2);
      ctx.fillRect(cx - PX, canopyY + PX * 4, 2, PX * 2);
      ctx.fillRect(cx + PX * 2 - 2, canopyY + PX * 3, 2, PX * 2);
      ctx.fillRect(cx + PX - 2, canopyY + PX * 4, 2, PX * 2);

      // 3. Wrapped 4x4 pixel gift box + cross ribbon + golden bow
      const bx = cx - PX * 2;
      const by = cy - PX * 2;
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(bx - 2, by - 2, PX * 4 + 4, PX * 4 + 4);
      ctx.fillStyle = g.color;
      ctx.fillRect(bx, by, PX * 4, PX * 4);
      ctx.fillStyle = g.ribbon;
      ctx.fillRect(cx - Math.floor(PX * 0.5), by, PX, PX * 4);
      ctx.fillRect(bx, by + Math.floor(PX * 1.5), PX * 4, PX);
      ctx.fillRect(cx - PX, by - PX, PX, PX);
      ctx.fillRect(cx, by - PX, PX, PX);
    }
  }

  _renderActiveWishBubble(ctx) {
    const wb = this._activeWishBubble;
    if (!wb || !wb.lantern) return;
    let anchorX = wb.x;
    let anchorY = wb.y;
    if (wb.isSky3D) {
      const p = this._projectSky(wb.az, wb.el);
      if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.65) return;
      anchorX = p.sx;
      anchorY = p.sy;
    }
    const text = `"${wb.lantern.wish}" — ${wb.lantern.name}`;
    const b = 2;
    const tailH = 6;
    const hasPixelFont =
      typeof document !== 'undefined' &&
      document.fonts &&
      typeof document.fonts.check === 'function' &&
      document.fonts.check('10px "Press Start 2P"');
    const fontSize = hasPixelFont ? (this._width < 520 ? 9 : 10) : this._width < 520 ? 11 : 12;
    const fontFamily = hasPixelFont ? '"Press Start 2P", monospace' : '"Courier New", monospace';
    const fontWeight = hasPixelFont ? '' : 'bold ';

    const rem = wb.life - wb.age;
    const alpha = rem < 0.45 ? clamp(rem / 0.45, 0, 1) : 1;
    if (alpha <= 0.02) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${fontWeight}${fontSize}px ${fontFamily}`;
    const textW = Math.ceil(ctx.measureText(text).width);
    const padX = 10;
    const padY = 6;
    const maxBoxW = Math.max(160, this._width - 24);
    const boxW = Math.min(maxBoxW, Math.ceil((textW + padX * 2) / 2) * 2);
    const boxH = Math.ceil((fontSize + padY * 2) / 2) * 2;
    const boxX = Math.round(clamp(anchorX - boxW * 0.5, 10, Math.max(10, this._width - boxW - 10)));
    const boxY = Math.round(clamp(anchorY - tailH - boxH - 12, 58, Math.max(58, this._height - boxH - 24)));
    const tailX = Math.round(clamp(anchorX, boxX + 10, boxX + boxW - 10));

    // Drop shadow
    ctx.fillStyle = 'rgba(10, 6, 30, 0.58)';
    ctx.fillRect(boxX + 4, boxY + 4, boxW, boxH);
    // Warm cream notched card
    ctx.fillStyle = '#fffcf0';
    ctx.fillRect(boxX + b, boxY, boxW - b * 2, boxH);
    ctx.fillRect(boxX, boxY + b, boxW, boxH - b * 2);
    // Golden border + dark ink trim
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(boxX + b, boxY, boxW - b * 2, b);
    ctx.fillRect(boxX + b, boxY + boxH - b, boxW - b * 2, b);
    ctx.fillRect(boxX, boxY + b, b, boxH - b * 2);
    ctx.fillRect(boxX + boxW - b, boxY + b, b, boxH - b * 2);
    // Downward pointer tail
    ctx.fillStyle = '#fffcf0';
    ctx.fillRect(tailX - b, boxY + boxH - b, b * 2, b + 4);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(tailX - b * 2, boxY + boxH, b, b);
    ctx.fillRect(tailX + b, boxY + boxH, b, b);
    ctx.fillRect(tailX - b, boxY + boxH + b, b * 2, b);

    ctx.fillStyle = '#140b2c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, Math.round(boxX + boxW * 0.5), Math.round(boxY + boxH * 0.5 + 0.5), boxW - padX * 2);
    ctx.restore();
  }

  _renderSky360Bands(ctx) {
    const sv = this._skyView;
    const bands = [
      { elMin: 68, elMax: 100, color: '#03020d' },
      { elMin: 52, elMax: 68, color: '#06041a' },
      { elMin: 38, elMax: 52, color: '#0b082b' },
      { elMin: 26, elMax: 38, color: '#110d3d' },
      { elMin: 16, elMax: 26, color: '#191352' },
      { elMin: 8, elMax: 16, color: '#241a66' },
      { elMin: 2, elMax: 8, color: '#31217a' },
      { elMin: -4, elMax: 2, color: '#3f288a' },
      { elMin: -90, elMax: -4, color: '#0a0822' },
    ];

    // Base deep midnight fill
    ctx.fillStyle = '#03020d';
    ctx.fillRect(0, 0, this._width, this._height);

    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const topSy = this._height * 0.5 - ((b.elMax - sv.pitchDeg) / sv.fovYDeg) * this._height;
      const botSy = this._height * 0.5 - ((b.elMin - sv.pitchDeg) / sv.fovYDeg) * this._height;
      const y0 = snap(Math.max(-PX, topSy));
      const y1 = snap(Math.min(this._height + PX, botSy + PX));
      if (y1 <= y0 || y1 <= 0 || y0 >= this._height) continue;

      ctx.fillStyle = b.color;
      ctx.fillRect(0, y0, this._width, y1 - y0);

      // Checkerboard pixel dither seam along upper transition edge
      if (i > 0 && i < bands.length - 1 && topSy >= 0 && topSy < this._height) {
        const seamY = snap(topSy);
        const shift = Math.floor(sv.yawDeg / 2) % 2;
        ctx.fillStyle = b.color;
        for (let x = shift * PX; x < this._width; x += PX * 2) {
          ctx.fillRect(x, seamY - PX, PX, PX);
        }
      }
    }
  }

  _renderSky360Aurora(ctx) {
    const sv = this._skyView;
    const t = this._elapsed;
    const boosted = this._weather === 'aurora';
    const waveRate = this._reducedMotion ? 0.25 : boosted ? 0.95 : 0.72;
    const alphaMult = boosted ? 1.65 : 1;
    const ribbons = [
      { azStart: 255, span: 215, baseEl: 26, heightCells: boosted ? 18 : 14, alphaBase: 0.22, offset: 0 },
      { azStart: 120, span: 125, baseEl: 31, heightCells: boosted ? 15 : 11, alphaBase: 0.15, offset: 2.1 },
    ];
    if (boosted) {
      ribbons.push({ azStart: 15, span: 185, baseEl: 42, heightCells: 14, alphaBase: 0.2, offset: 4.2 });
    }
    const stepDeg = 2.0;
    const colW = Math.max(PX * 2, Math.ceil(((stepDeg / sv.fovXDeg) * this._width) / PX) * PX + PX);

    ctx.save();
    for (const r of ribbons) {
      const steps = Math.floor(r.span / stepDeg);
      for (let i = 0; i <= steps; i++) {
        const az = normalizeYaw(r.azStart + i * stepDeg);
        const edgeFade = Math.sin((i / steps) * Math.PI);
        if (edgeFade <= 0.08) continue;

        const azRad = (az * Math.PI) / 180;
        const ripple =
          Math.sin(t * waveRate + azRad * 4 + r.offset) * 5 +
          Math.cos(t * waveRate * 0.65 - azRad * 2) * 3;
        const proj = this._projectSky(az, r.baseEl + ripple);
        if (Math.abs(proj.dAz) > sv.fovXDeg * 0.62) continue;
        if (proj.sx < -colW || proj.sx > this._width + colW) continue;

        const gx = snap(proj.sx);
        const colH = Math.max(4, Math.round(r.heightCells * (0.55 + 0.45 * edgeFade)));
        const botY = snap(proj.sy);

        // Stepped 4-tier vertical pixel curtain (emerald -> cyan -> violet -> pink)
        for (let c = 0; c < 4; c++) {
          const segH = Math.max(1, Math.floor(colH / 4));
          const sy = botY - (c + 1) * segH * PX;
          if (sy > this._height || sy + segH * PX < 0) continue;
          const colorIdx = (c + Math.floor(normalizeYaw(az + t * 8) / 90)) % AURORA_COLORS.length;
          // Prefer classic emerald/cyan near base of primary curtain
          ctx.fillStyle = c === 0 ? AURORA_COLORS[0] : c === 1 ? AURORA_COLORS[1] : AURORA_COLORS[colorIdx];
          ctx.globalAlpha = Math.min(0.62, r.alphaBase * alphaMult * edgeFade * (c === 0 ? 1.15 : c === 3 ? 0.55 : 0.85));
          ctx.fillRect(gx, sy, colW, segH * PX);
        }
      }
    }
    ctx.restore();
  }

  _renderSky360ShootingStar(ctx, st = this._shootingStar360) {
    if (!st) return;
    const stepCount = 6;
    const dirSign = st.vAz >= 0 ? 1 : -1;
    const accent = st.color || '#00f5ff';
    for (let i = 0; i < stepCount; i++) {
      const az = normalizeYaw(st.az - dirSign * i * 0.9);
      const el = st.el - (st.vEl / Math.max(1, Math.abs(st.vAz))) * i * 0.9;
      const p = this._projectSky(az, el);
      if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.62) continue;
      ctx.fillStyle =
        i === 0 ? '#ffffff' : i <= 2 ? accent : i <= 4 ? '#7c8cff' : '#3a4282';
      ctx.fillRect(snap(p.sx), snap(p.sy), PX, PX);
    }
  }

  _renderSky360Lanterns(ctx) {
    const sv = this._skyView;
    const t = this._elapsed;
    const swayMult = this._reducedMotion ? 0.25 : 1;
    ctx.save();
    for (const ln of this._skyLanterns360) {
      const az = normalizeYaw(ln.azDeg + Math.sin(t * ln.swayFreq + ln.phase) * ln.swayAmp * swayMult);
      const p = this._projectSky(az, ln.elDeg);
      if (Math.abs(p.dAz) > sv.fovXDeg * 0.58 || Math.abs(p.relEl) > sv.fovYDeg * 0.58) continue;
      if (p.sx < -PX * 3 || p.sx > this._width + PX * 3 || p.sy < -PX * 3 || p.sy > this._height + PX * 3) continue;
      const gx = snap(p.sx);
      const gy = snap(p.sy);
      const hasWish = Boolean(ln.wishData);
      const highlighted = hasWish && t < (ln.glowUntil || -1);
      const w = (hasWish ? Math.max(2, ln.size) : ln.size) * PX;
      const h = ((hasWish ? Math.max(2, ln.size) : ln.size) + 1) * PX;
      // Soft stepped warm halo
      ctx.globalAlpha = highlighted ? 0.44 : hasWish ? 0.28 : 0.2;
      ctx.fillStyle = highlighted ? '#ffe600' : '#ff9d00';
      ctx.fillRect(gx - PX, gy - PX, w + PX * 2, h + PX * 2);
      // Lantern paper body + glowing candle base
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = ln.color;
      ctx.fillRect(gx, gy, w, h);
      if (hasWish) {
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(gx, gy, w, Math.max(2, PX * 0.5));
      }
      ctx.fillStyle = '#fff7a8';
      ctx.fillRect(gx, gy + h - PX, w, PX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx, gy + h - PX, PX, PX);
    }
    ctx.restore();
  }

  _renderSky360StarsAndConstellations(ctx) {
    const sv = this._skyView;
    const t = this._elapsed;
    const cullHalfX = sv.fovXDeg * 0.58;
    const cullHalfY = sv.fovYDeg * 0.58;

    // Subtle Milky Way diagonal pixel stardust ribbon arcing overhead
    for (const mw of this._milkyWay) {
      const p = this._projectSky(mw.azDeg, mw.elDeg);
      if (Math.abs(p.dAz) > cullHalfX || Math.abs(p.relEl) > cullHalfY) continue;
      if (p.sx < -PX || p.sx > this._width + PX || p.sy < -PX || p.sy > this._height + PX) continue;
      const wave = Math.sin(t * mw.speed + mw.phase);
      ctx.save();
      ctx.globalAlpha = wave > 0.2 ? 0.36 : 0.18;
      ctx.fillStyle = mw.color;
      ctx.fillRect(snap(p.sx), snap(p.sy), PX, PX);
      ctx.restore();
    }

    // 180 spherical stars
    for (const s of this._skyStars) {
      const p = this._projectSky(s.azDeg, s.elDeg);
      if (Math.abs(p.dAz) > cullHalfX || Math.abs(p.relEl) > cullHalfY) continue;
      if (p.sx < -PX * 2 || p.sx > this._width + PX * 2 || p.sy < -PX * 2 || p.sy > this._height + PX * 2) continue;

      const wave = Math.sin(t * s.speed + s.phase);
      const gx = snap(p.sx);
      const gy = snap(p.sy);

      if (s.isCross) {
        ctx.fillStyle = wave > 0.35 ? '#ffffff' : s.color;
        ctx.fillRect(gx, gy, PX, PX);
        if (wave > 0.22) {
          ctx.fillStyle = s.color;
          ctx.fillRect(gx - PX, gy, PX, PX);
          ctx.fillRect(gx + PX, gy, PX, PX);
          ctx.fillRect(gx, gy - PX, PX, PX);
          ctx.fillRect(gx, gy + PX, PX, PX);
        }
      } else {
        ctx.fillStyle = wave < -0.55 ? '#363c6e' : wave > 0.65 ? '#ffffff' : s.color;
        ctx.fillRect(gx, gy, PX, PX);
      }
    }

    // Pixel constellations (Big Dipper N, "6" W, "7" E)
    for (const c of CONSTELLATIONS) {
      // Dotted connector lines
      ctx.save();
      ctx.fillStyle = c.lineColor;
      ctx.globalAlpha = 0.55;
      for (const [aIdx, bIdx] of c.edges) {
        const na = c.nodes[aIdx];
        const nb = c.nodes[bIdx];
        const pa = this._projectSky(na[0], na[1]);
        const pb = this._projectSky(nb[0], nb[1]);
        if (Math.abs(pa.dAz) > cullHalfX + 20 && Math.abs(pb.dAz) > cullHalfX + 20) continue;
        // Skip wrapping jump across back of dome
        if (Math.abs(pa.sx - pb.sx) > this._width * 0.85) continue;
        const dist = Math.hypot(pb.sx - pa.sx, pb.sy - pa.sy);
        const steps = Math.max(2, Math.floor(dist / (PX * 3)));
        for (let k = 1; k < steps; k++) {
          const u = k / steps;
          const dx = snap(pa.sx + (pb.sx - pa.sx) * u);
          const dy = snap(pa.sy + (pb.sy - pa.sy) * u);
          if (dx >= -PX && dx <= this._width + PX && dy >= -PX && dy <= this._height + PX) {
            ctx.fillRect(dx, dy, PX, PX);
          }
        }
      }
      ctx.restore();

      // Bright constellation star nodes
      for (let i = 0; i < c.nodes.length; i++) {
        const p = this._projectSky(c.nodes[i][0], c.nodes[i][1]);
        if (Math.abs(p.dAz) > cullHalfX || Math.abs(p.relEl) > cullHalfY) continue;
        const gx = snap(p.sx);
        const gy = snap(p.sy);
        const pulse = Math.sin(t * 2.2 + i * 0.9) > 0.2;
        ctx.fillStyle = pulse ? '#ffffff' : c.starColor;
        ctx.fillRect(gx, gy, PX, PX);
        if (pulse) {
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = c.starColor;
          ctx.fillRect(gx - PX, gy, PX, PX);
          ctx.fillRect(gx + PX, gy, PX, PX);
          ctx.fillRect(gx, gy - PX, PX, PX);
          ctx.fillRect(gx, gy + PX, PX, PX);
          ctx.restore();
        }
      }
    }
  }

  _renderSky360Moon(ctx) {
    const p = this._projectSky(MOON_SKY.azDeg, MOON_SKY.elDeg);
    const moonW = MOON_BITMAP[0].length * PX;
    const moonH = MOON_BITMAP.length * PX;
    if (p.sx + moonW < -PX * 4 || p.sx - moonW > this._width + PX * 4) return;
    if (p.sy + moonH < -PX * 4 || p.sy - moonH > this._height + PX * 4) return;

    const mx = snap(p.sx - moonW * 0.5);
    const my = snap(p.sy - moonH * 0.5);
    for (let r = 0; r < MOON_BITMAP.length; r++) {
      const line = MOON_BITMAP[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch !== '.') {
          ctx.fillStyle = MOON_COLORS[ch];
          ctx.fillRect(mx + c * PX, my + r * PX, PX, PX);
        }
      }
    }
  }

  _renderSnowDrifts360(ctx, hy) {
    if (!this._snowDrift360Cols || this._snowDrift360Cols.length !== 72) return;
    const sv = this._getActiveHorizonView();
    const isGolden = this._weather === 'golden';
    const lightShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.6);
    const maxAz = sv.fovXDeg * 0.62;

    for (let b = 0; b < 72; b++) {
      const val = this._snowDrift360Cols[b] || 0;
      if (val < 0.45) continue;
      const az0 = b * 5;
      if (az0 >= 160 && az0 < 200) continue;
      const azMid = az0 + 2.5;
      const pMid = this._projectHorizon(azMid, 0);
      if (Math.abs(pMid.dAz) > maxAz) continue;

      const p0 = this._projectHorizon(az0, 0);
      const p1 = this._projectHorizon(az0 + 5, 0);
      if (Math.abs(p1.sx - p0.sx) > this._width * 0.6) continue;

      const sx0 = snap(Math.min(p0.sx, p1.sx));
      const sx1 = snap(Math.max(p0.sx, p1.sx)) + PX;
      const w = Math.max(PX * 2, sx1 - sx0);
      if (sx1 < 0 || sx0 > this._width) continue;

      const hCells = Math.max(1, Math.min(6, Math.round(val)));
      const topY = hy - hCells * PX;

      // Base icy shadow layer
      if (hCells >= 3) {
        ctx.fillStyle = isGolden ? '#d9a938' : '#8db4e8';
        ctx.fillRect(sx0, hy - (hCells - 2) * PX, w, (hCells - 2) * PX);
      }
      // Midtone snow layer
      if (hCells >= 2) {
        ctx.fillStyle = isGolden ? '#ffe66d' : '#cde9ff';
        ctx.fillRect(sx0, topY + PX, w, Math.min(2, hCells - 1) * PX);
      }
      // Bright crisp snow cap
      ctx.fillStyle = isGolden && (b + lightShift) % 3 === 0 ? '#fff7d4' : '#ffffff';
      ctx.fillRect(sx0, topY, w, PX);
    }
  }

  _renderSky360HorizonAndLandmarks(ctx, horizonY) {
    const sv = this._getActiveHorizonView();
    const hy = snap(horizonY);
    const isCompact = this._height <= 500;
    const lightShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.6);
    const goldenPlaza = this._weather === 'golden';
    const bayVisible = Math.abs(shortestDelta(sv.yawDeg, 180)) < sv.fovXDeg * 0.72;
    const bayL = this._projectHorizon(161, 0);
    const bayR = this._projectHorizon(199, 0);

    // 1. Flush bottom ground base (snowy plaza everywhere, shimmering South Bay water ONLY under [161°..199°])
    if (hy < this._height) {
      const groundTop = Math.max(0, hy);
      const groundH = Math.max(0, this._height - groundTop);
      // Solid icy plaza shadow fill eliminates any dark underground void below the street
      ctx.fillStyle = goldenPlaza ? '#b88c28' : '#6a96c9';
      ctx.fillRect(0, groundTop, this._width, groundH);

      // Shimmering waterfront bay water ONLY within South Bay cutout [161°..199°]
      if (bayVisible && bayR.sx > 0 && bayL.sx < this._width) {
        const bx0 = snap(Math.max(0, bayL.sx));
        const bx1 = snap(Math.min(this._width, bayR.sx));
        const bw = Math.max(0, bx1 - bx0);
        if (bw > 0) {
          ctx.fillStyle = '#090928';
          ctx.fillRect(bx0, groundTop, bw, groundH);

          const shimmerTick = Math.floor(this._elapsed * (this._reducedMotion ? 1.2 : 2.6));
          const bayColors = ['#00f5ff', '#ffe600', '#ff3b7f', '#39ff14', '#c85cff'];
          for (let row = 0; row < 12; row++) {
            const wy = hy + (1 + row * 2) * PX;
            if (wy >= this._height) break;
            ctx.fillStyle = row % 2 === 0 ? '#111036' : '#0b0a26';
            ctx.fillRect(bx0, wy, bw, PX);

            for (let az = 162; az <= 198; az += 4) {
              const hash = Math.abs(Math.sin(az * 12.9898 + row * 78.233 + shimmerTick * 0.35));
              if (hash < 0.64) continue;
              const proj = this._projectHorizon(az, 0);
              const px = snap(proj.sx);
              if (px < bx0 || px >= bx1) continue;
              ctx.fillStyle = bayColors[Math.floor((hash * 10 + az + row) % bayColors.length)];
              ctx.save();
              ctx.globalAlpha = 0.28;
              ctx.fillRect(px, wy, PX * (hash > 0.88 ? 3 : 2), PX);
              ctx.restore();
            }
          }

          // Subtle shimmering bridge reflection column in South Bay water
          const bp = this._projectHorizon(180, 0);
          if (Math.abs(bp.dAz) <= sv.fovXDeg * 0.6) {
            const rx = snap(bp.sx);
            ctx.save();
            ctx.globalAlpha = 0.2;
            ctx.fillStyle = '#ff3b7f';
            for (let row = 0; row < 6; row++) {
              const ry = hy + (2 + row * 2) * PX;
              if (ry >= this._height) break;
              const jitter = ((shimmerTick + row) % 3 - 1) * PX;
              const rw = Math.max(PX * 2, (8 - row) * PX);
              const drawX = clamp(rx - Math.floor(rw / 2) + jitter, bx0, Math.max(bx0, bx1 - PX));
              const drawW = Math.max(0, Math.min(rw, bx1 - drawX));
              if (drawW > 0) ctx.fillRect(drawX, ry, drawW, PX);
            }
            ctx.restore();
          }
        }
      }
    }

    // 1b. 360° Rising chimney smoke puffs (behind rooftops)
    for (const pf of this._town360ChimneyPuffs) {
      const p = this._projectHorizon(pf.azDeg, 0);
      if (Math.abs(p.dAz) > sv.fovXDeg * 0.62) continue;
      const u = pf.age / pf.life;
      if (u > 0.72 && Math.floor(pf.age * 10) % 2 === 0) continue;
      const py = hy - pf.startHCells * PX + pf.dyPx;
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, (1 - u) * 0.55);
      ctx.fillStyle = u < 0.35 ? '#eef7ff' : '#9aaed8';
      ctx.fillRect(snap(p.sx), snap(py), u > 0.4 ? PX * 3 : PX * 2, u > 0.4 ? PX * 2 : PX);
      ctx.restore();
    }

    // 1c. Iconic 8-bit World Landmarks rising behind ordinary city buildings (Monas mandatory at 16°!)
    const unitPx = computeLandmarkUnitPx(this._width, this._height);
    const baseHScale = computeLandmarkHeightScale(this._height);
    const hasFlashes = this._flashes.length > 0;
    const isCelebration = this._mode === 'celebration';
    for (const slot of WORLD_LANDMARK_SLOTS_360) {
      const def = WORLD_LANDMARK_MAP.get(slot.id);
      if (!def) continue;
      const p = this._projectHorizon(slot.azDeg, 0);
      if (Math.abs(p.dAz) > sv.fovXDeg * 0.72) continue;

      let flashColor = null;
      let flashLight = null;
      let flashStrength = 0;
      if (hasFlashes) {
        for (const f of this._flashes) {
          if (this._skyView.enabled) {
            if (!f.isSky3D) continue;
            const distAz = Math.abs(shortestDelta(slot.azDeg, f.az));
            if (distAz < 28) {
              const s = 1 - f.age / f.life;
              if (s > flashStrength) {
                flashStrength = s;
                flashColor = f.color;
                flashLight = f.light;
              }
            }
          } else if (!f.isSky3D) {
            const distX = Math.abs(f.x - p.sx);
            if (distX < this._width * 0.34) {
              const s = 1 - f.age / f.life;
              if (s > flashStrength) {
                flashStrength = s;
                flashColor = f.color;
                flashLight = f.light;
              }
            }
          }
        }
      }

      const glowUntil = this._worldLandmarkGlowUntil.get(slot.id) ?? -1;
      const glow = glowUntil > this._elapsed ? clamp((glowUntil - this._elapsed) / 3.2, 0, 1) : 0;
      const waveBoost = computeWorldWaveBoost(this._worldWaveStartAt, this._elapsed, slot.azDeg);
      def.render(ctx, {
        baseX: snap(p.sx),
        groundY: hy,
        px: unitPx,
        heightScale: baseHScale * (slot.heightScaleMult || 1),
        elapsed: this._elapsed,
        reducedMotion: this._reducedMotion,
        hovered: this._hoveredWorldLandmarkId === slot.id,
        glow,
        waveBoost,
        celebration: isCelebration,
        flashColor,
        flashLight,
        flashStrength,
      });
    }

    // 2. Seamless 360° wraparound festive pixel buildings (180 columns, 2° each)
    const minAzOff = -sv.fovXDeg * 0.62;
    const maxAzOff = sv.fovXDeg * 0.62;
    const colW = Math.max(PX * 3, Math.ceil(((2 / sv.fovXDeg) * this._width) / PX) * PX + PX);

    for (let i = 0; i < this._skyline360.length; i++) {
      const col = this._skyline360[i];
      const dAz = shortestDelta(sv.yawDeg, col.azDeg);
      if (dAz < minAzOff || dAz > maxAzOff) continue;

      const sx = snap(this._width * 0.5 + (dAz / sv.fovXDeg) * this._width);
      const bh = col.heightCells * PX;
      const by = hy - bh;

      // Subtle dark building body
      ctx.fillStyle = col.isFar ? '#131033' : '#09071d';
      ctx.fillRect(sx, by, colW, bh + PX * 2);

      if (!col.isFar) {
        // Optional subtle side highlight edge
        ctx.fillStyle = '#17133d';
        ctx.fillRect(sx, by, Math.min(PX, colW), bh);

        // Optional mid-facade horizontal cornice ledge
        if (col.hasLedge) {
          const ly = by + Math.floor(col.heightCells * 0.52) * PX;
          ctx.fillStyle = '#1c1747';
          ctx.fillRect(sx, ly, colW, PX);
        }

        // Stepped crown + snow cap
        if (col.hasCrown && colW >= PX * 4) {
          const cx = sx + PX;
          const cw = Math.max(PX * 2, colW - PX * 2);
          ctx.fillStyle = '#0f0c2b';
          ctx.fillRect(cx, by - PX * 3, cw, PX * 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx, by - PX * 4, cw, PX);
          ctx.fillStyle = '#b9dcff';
          ctx.fillRect(cx, by - PX * 3, cw, PX);
        }

        // Brick chimney + snow rim
        if (col.hasChimney) {
          const cw = Math.min(colW, PX * 3);
          const chx = sx + (i % 2 === 0 ? 0 : Math.max(0, colW - cw));
          const chy = by - col.chimneyH * PX;
          ctx.fillStyle = '#7a2335';
          ctx.fillRect(chx, chy, cw, col.chimneyH * PX);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(chx, chy - PX, cw, PX);
        }
      }

      // Rooftop flash reflection from nearby 360° fireworks
      let rimColor = col.isFar ? '#211c52' : '#1c1747';
      if (!col.isFar && hasFlashes) {
        for (const f of this._flashes) {
          if (this._skyView.enabled) {
            if (!f.isSky3D) continue;
            const distAz = Math.abs(shortestDelta(col.azDeg, f.az));
            if (distAz < 26) {
              const strength = 1 - f.age / f.life;
              if (strength > 0.25) {
                rimColor = strength > 0.65 && !this._reducedMotion ? f.light : f.color;
                break;
              }
            }
          } else if (!f.isSky3D && Math.abs(f.x - sx) < this._width * 0.34) {
            const strength = 1 - f.age / f.life;
            if (strength > 0.25) {
              rimColor = strength > 0.65 && !this._reducedMotion ? f.light : f.color;
              break;
            }
          }
        }
      }

      // Thick 2-row snowdrift + rim + hanging icicles + gentle twinkling holiday string lights
      const goldenSheen = this._weather === 'golden';
      if (!col.isFar) {
        ctx.fillStyle = goldenSheen && (i + lightShift) % 3 === 0 ? '#fff7a8' : '#ffffff';
        ctx.fillRect(sx, by - PX, colW, PX);
        ctx.fillStyle = goldenSheen ? '#ffe66d' : '#b9dcff';
        ctx.fillRect(sx, by, colW, PX);
        ctx.fillStyle = rimColor;
        ctx.fillRect(sx, by + PX, colW, PX);

        if (col.icicles && col.icicles.length > 0) {
          ctx.fillStyle = '#b5feff';
          for (let icIdx = 0; icIdx < col.icicles.length; icIdx++) {
            const icx = sx + Math.min(colW - PX, icIdx * PX * 2);
            ctx.fillRect(icx, by + PX, PX, col.icicles[icIdx] * PX);
          }
        }

        for (let lx = 0; lx < colW; lx += PX * 2) {
          ctx.fillStyle =
            HOLIDAY_LIGHT_COLORS[(i + Math.floor(lx / PX) + col.lightsOffset + lightShift) % HOLIDAY_LIGHT_COLORS.length];
          ctx.fillRect(sx + lx, by + PX, PX, PX);
        }
      } else {
        ctx.fillStyle = rimColor;
        ctx.fillRect(sx, by, colW, PX);
      }

      // Enriched 2x2 framed pixel windows, wreaths, shopfront awnings, doors & parlor mini-trees
      if (!col.isFar) {
        const winSize = colW >= PX * 4 ? PX * 2 : PX;
        for (const win of col.windows) {
          const on = Math.sin(this._elapsed * 0.8 + win.phase) > -0.35;
          const wx = sx + Math.min(Math.max(0, colW - winSize), Math.max(PX, win.cx * PX));
          const wy = by + win.ry * PX;
          if (wy + winSize >= hy - (col.hasAwning ? PX * 7 : PX * 2)) continue;
          ctx.fillStyle = '#181442';
          ctx.fillRect(wx - 1, wy - 1, winSize + 2, winSize + 2);
          ctx.fillStyle = '#2d266b';
          ctx.fillRect(wx - 1, wy + winSize, winSize + 2, 2);
          if (!on) {
            ctx.fillStyle = '#120e33';
            ctx.fillRect(wx, wy, winSize, winSize);
            continue;
          }
          ctx.fillStyle = win.color;
          ctx.fillRect(wx, wy, winSize, winSize);
          if (winSize >= PX * 2 && win.mullion) {
            ctx.fillStyle = '#151038';
            ctx.fillRect(wx + PX - 1, wy, 2, winSize);
            ctx.fillRect(wx, wy + PX - 1, winSize, 2);
          }
        }

        // Festive evergreen wreath with red bow on facade (5x5 on wide cols, else 3x3)
        if (col.hasWreath && colW >= PX * 5) {
          const wx = sx + Math.floor((colW - PX * 5) / 2);
          const wy = by + col.wreathRow * PX;
          if (wy + PX * 5 < hy - PX * 6) {
            ctx.fillStyle = '#0f6e33';
            ctx.fillRect(wx + PX, wy, PX * 3, PX);
            ctx.fillRect(wx, wy + PX, PX * 5, PX * 3);
            ctx.fillRect(wx + PX, wy + PX * 4, PX * 3, PX);
            ctx.fillStyle = '#28c75e';
            ctx.fillRect(wx + PX, wy, PX * 2, PX);
            ctx.fillStyle = '#09071d';
            ctx.fillRect(wx + PX * 2, wy + PX * 2, PX, PX);
            ctx.fillStyle = '#ff2e55';
            ctx.fillRect(wx + PX * 2, wy + PX * 4, PX, PX);
            ctx.fillStyle = '#ffe600';
            ctx.fillRect(wx + PX, wy + PX, PX, PX);
            ctx.fillRect(wx + PX * 3, wy + PX, PX, PX);
          }
        } else if (col.hasWreath && colW >= PX * 3) {
          const wx = sx + Math.floor((colW - PX * 3) / 2);
          const wy = by + col.wreathRow * PX;
          if (wy + PX * 3 < hy - PX * 2) {
            ctx.fillStyle = '#178a42';
            ctx.fillRect(wx, wy, PX * 3, PX * 3);
            ctx.fillStyle = '#09071d';
            ctx.fillRect(wx + PX, wy + PX, PX, PX);
            ctx.fillStyle = '#ff2e55';
            ctx.fillRect(wx + PX, wy + PX * 2, PX, PX);
            ctx.fillStyle = '#ffe600';
            ctx.fillRect(wx, wy + PX, PX, PX);
            ctx.fillRect(wx + PX * 2, wy + PX, PX, PX);
          }
        }

        // Ground-floor festive striped awning + warm glowing display window
        if (col.hasAwning) {
          const ay = hy - PX * 6;
          ctx.fillStyle = '#ffbb22';
          ctx.fillRect(sx + PX, ay + PX * 2, Math.max(PX, colW - PX * 2), PX * 3);
          const stripeCols = Math.floor(colW / PX);
          for (let c = 0; c < stripeCols; c++) {
            ctx.fillStyle = c % 2 === 0 ? col.awningColor : '#ffffff';
            ctx.fillRect(sx + c * PX, ay, PX, PX * 2);
          }
          ctx.fillStyle = '#e6f6ff';
          ctx.fillRect(sx, ay - 2, colW, 2);
        } else if (col.hasDoor) {
          const dx = sx + Math.floor((colW - PX * 2) / 2);
          ctx.fillStyle = '#5e2918';
          ctx.fillRect(dx - 1, hy - PX * 5, PX * 2 + 2, PX * 5);
          ctx.fillStyle = '#ffe66d';
          ctx.fillRect(dx, hy - PX * 4, PX * 2, PX * 2);
        }

        // Cozy glowing indoor parlor tree on ground floor
        if (col.hasMiniTree && colW >= PX * 5) {
          const mx = sx + Math.floor((colW - PX * 5) / 2);
          const my = hy - PX * 7;
          ctx.fillStyle = '#ffe66d';
          ctx.fillRect(mx, my, PX * 5, PX * 6);
          ctx.fillStyle = '#0f6e33';
          ctx.fillRect(mx + PX * 2, my + PX, PX, PX);
          ctx.fillRect(mx + PX, my + PX * 2, PX * 3, PX);
          ctx.fillRect(mx, my + PX * 4, PX * 5, PX);
          ctx.fillStyle = '#ff3b7f';
          ctx.fillRect(mx + PX, my + PX * 3, PX, PX);
          ctx.fillStyle = '#ffe600';
          ctx.fillRect(mx + PX * 2, my, PX, PX);
        } else if (col.hasMiniTree && colW >= PX * 3) {
          const mx = sx + Math.floor((colW - PX * 3) / 2);
          const my = hy - PX * 5;
          ctx.fillStyle = '#ffe600';
          ctx.fillRect(mx, my - PX, PX * 3, PX * 3);
          ctx.fillStyle = '#0f6e33';
          ctx.fillRect(mx + PX, my - PX, PX, PX);
          ctx.fillRect(mx, my, PX * 3, PX);
          ctx.fillRect(mx, my + PX, PX * 3, PX);
          ctx.fillStyle = '#ff3b7f';
          ctx.fillRect(mx + PX, my, PX, PX);
        }
      }
    }

    // 2b. Catenary festive garland swags draped between neighboring foreground 360° buildings
    for (const swag of this._garlandSwags360) {
      const p0 = this._projectHorizon(swag.az0, 0);
      const p1 = this._projectHorizon(swag.az1, 0);
      if (Math.abs(p0.dAz) > sv.fovXDeg * 0.65 && Math.abs(p1.dAz) > sv.fovXDeg * 0.65) continue;
      if (Math.abs(p1.sx - p0.sx) > this._width * 0.6) continue;
      const y0 = hy - (swag.h0 - 1) * PX;
      const y1 = hy - (swag.h1 - 1) * PX;
      const steps = 10;
      for (let sIdx = 0; sIdx <= steps; sIdx++) {
        const u = sIdx / steps;
        const sx = snap(p0.sx + (p1.sx - p0.sx) * u);
        const sy = snap(y0 + (y1 - y0) * u + 4 * u * (1 - u) * swag.sagPx);
        ctx.fillStyle =
          sIdx % 2 === 0
            ? '#1b3b2e'
            : HOLIDAY_LIGHT_COLORS[
                (Math.floor(sIdx + lightShift + swag.phase) % HOLIDAY_LIGHT_COLORS.length +
                  HOLIDAY_LIGHT_COLORS.length) %
                  HOLIDAY_LIGHT_COLORS.length
              ];
        ctx.fillRect(sx, sy, PX, PX);
      }
    }

    // 2c. 360° Flush Snowy Town Promenade (fills cleanly all the way to bottom edge; open South Bay cutout [161°..199°])
    if (hy > -PX * 4 && hy < this._height + PX * 4) {
      const plazaBottomH = Math.max(PX * 4, this._height - (hy - PX));
      const drawSnowSegment = (x0, x1) => {
        const sx0 = snap(Math.max(0, x0));
        const sx1 = snap(Math.min(this._width, x1));
        if (sx1 <= sx0) return;
        const sw = sx1 - sx0;
        ctx.fillStyle = goldenPlaza ? '#fff7d4' : '#ffffff';
        ctx.fillRect(sx0, hy - PX, sw, PX);
        ctx.fillStyle = goldenPlaza ? '#ffe66d' : '#dceeff';
        ctx.fillRect(sx0, hy, sw, PX);
        ctx.fillStyle = goldenPlaza ? '#e8c456' : '#a9d0f5';
        ctx.fillRect(sx0, hy + PX, sw, PX * 2);
        const remTop = hy + PX * 3;
        if (remTop < this._height) {
          ctx.fillStyle = goldenPlaza ? '#c9a13a' : '#8fbce8';
          ctx.fillRect(sx0, remTop, sw, Math.min(PX * 4, this._height - remTop));
          if (remTop + PX * 4 < this._height) {
            ctx.fillStyle = goldenPlaza ? '#ad8528' : '#7ea8d8';
            ctx.fillRect(sx0, remTop + PX * 4, sw, this._height - (remTop + PX * 4));
          }
        }
        // Subtle cobblestone brick joints across lower plaza band
        ctx.fillStyle = goldenPlaza ? '#ad8528' : '#6a96c9';
        for (let row = 0; row < 5; row++) {
          const cy = hy + (3 + row * 3) * PX;
          if (cy >= this._height) break;
          const offset = (row % 2) * PX * 3;
          for (let cx = sx0 + offset; cx < sx1; cx += PX * 6) {
            ctx.fillRect(cx, cy, Math.min(PX * 2, sx1 - cx), PX);
          }
        }
      };
      if (!bayVisible || bayR.sx < 0 || bayL.sx > this._width) {
        drawSnowSegment(0, this._width);
      } else {
        drawSnowSegment(0, bayL.sx);
        drawSnowSegment(bayR.sx, this._width);
      }

      // Azimuth-anchored sparkling snow glints along the promenade
      const glintStep = 4;
      const gStart = Math.floor((sv.yawDeg - sv.fovXDeg * 0.58) / glintStep);
      const gEnd = Math.ceil((sv.yawDeg + sv.fovXDeg * 0.58) / glintStep);
      for (let g = gStart; g <= gEnd; g++) {
        const az = normalizeYaw(g * glintStep);
        if (az > 160 && az < 200) continue;
        const gp = this._projectHorizon(az, 0);
        const lit = (Math.abs(g) + lightShift) % 3 === 0;
        ctx.fillStyle = goldenPlaza ? (lit ? '#ffffff' : '#ffe600') : lit ? '#ffffff' : '#8fbce8';
        ctx.fillRect(snap(gp.sx), hy, PX * 2, Math.max(2, Math.floor(PX * 0.6)));
      }
      void plazaBottomH;
    }

    // 2c-ii. Unlocked Holiday Express Train (flat-swipe mode) & Plaza Steam Puffs
    if (!this._skyView.enabled && this._townUpgrades.pixelTrain) {
      this._renderPixelTrain(ctx, hy);
    }
    if (!this._skyView.enabled && this._plazaSteamPuffs.length > 0) {
      for (const sp of this._plazaSteamPuffs) {
        const u = sp.age / sp.life;
        if (u > 0.72 && Math.floor(sp.age * 10) % 2 === 0) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0.14, (1 - u) * 0.65);
        ctx.fillStyle = sp.color || '#eef7ff';
        ctx.fillRect(snap(sp.x), snap(sp.y), u > 0.45 ? PX * 3 : PX * 2, u > 0.45 ? PX * 2 : PX);
        ctx.restore();
      }
    }

    // 2d. 360° Cozy ornate glowing streetlamps along the promenade
    for (const lampAz of this._streetlamps360) {
      const lp = this._projectHorizon(lampAz, 0);
      if (Math.abs(lp.dAz) > sv.fovXDeg * 0.62) continue;
      this._drawStreetlamp(ctx, snap(lp.sx), hy, isCompact);
    }

    // 3. All 8 Iconic 8-Bit Festive Compass Landmarks around the full 360° horizon
    this._renderClockTowerLandmark(ctx, hy);
    this._renderChristmasTree360Landmark(ctx, hy);
    this._renderFerrisWheelLandmark(ctx, hy);
    this._renderBannerArch360Landmark(ctx, hy);
    this._renderBridgeLandmark(ctx, hy);
    this._renderWinterMarket360Landmark(ctx, hy);
    this._renderPagodaLandmark(ctx, hy);
    this._renderNorthPole360Landmark(ctx, hy);

    // 3-up. Unlocked Cocoa Stand (350°) and Ice Rink (9°) flanking North 0° plaza
    if (this._townUpgrades.cocoaStand) {
      const cp = this._projectHorizon(350, 0);
      if (Math.abs(cp.dAz) <= sv.fovXDeg * 0.65) {
        const cw = PX * 12;
        const ch = PX * 10;
        this._renderCocoaStand(ctx, { x: cp.sx - cw * 0.5, w: cw, h: ch, cx: cp.sx, groundY: hy }, hy);
      }
    }
    if (this._townUpgrades.iceRink) {
      const ip = this._projectHorizon(9, 0);
      if (Math.abs(ip.dAz) <= sv.fovXDeg * 0.65) {
        const rw = PX * 18;
        this._renderIceRink(ctx, { x: ip.sx - rw * 0.5, w: rw, h: PX * 4, cx: ip.sx, groundY: hy }, hy);
      }
    }

    // 3a. Interactive 8-bit 360° snowdrifts piled along the snowy promenade
    this._renderSnowDrifts360(ctx, hy);

    // 3b. 360° Town Snowmen & Player-Built Snowmen around the promenade
    for (const sm of this._snowmen360) {
      const sp = this._projectHorizon(sm.azDeg, 0);
      if (Math.abs(sp.dAz) > sv.fovXDeg * 0.62) continue;
      this._renderSnowman(ctx, { ...sm, x: sp.sx }, hy);
    }
    for (const sm of this._builtSnowmen360) {
      const sp = this._projectHorizon(sm.azDeg, 0);
      if (Math.abs(sp.dAz) > sv.fovXDeg * 0.62) continue;
      this._renderSnowman(ctx, { ...sm, x: sp.sx }, hy);
    }

    // 3c. 360° Animated Santa-hat / beanie villagers & singing carolers
    for (const v of this._villagers360) {
      const vp = this._projectHorizon(v.azDeg, 0);
      if (Math.abs(vp.dAz) > sv.fovXDeg * 0.62) continue;
      this._drawVillagerSprite(ctx, snap(vp.sx), snap(hy - (v.jumpY || 0)), v, isCompact);
    }

    // 3d. 360° Flying parabolic snowballs (3x3 cells)
    for (const sb of this._snowballs360) {
      const bp = this._projectHorizon(sb.az, 0);
      if (Math.abs(bp.dAz) > sv.fovXDeg * 0.65) continue;
      const bx = snap(bp.sx);
      const by = snap(hy - sb.yOffPx);
      ctx.fillStyle = '#b9dcff';
      ctx.fillRect(bx - PX, by - PX, PX * 3, PX * 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - PX * 0.5, by - PX, PX * 2, PX * 2);
    }

    // 3e. 360° World-pinned pixel music notes & popups
    const fxPx = this._width < 480 ? 3 : 4;
    for (const n of this._town360Notes) {
      const np = this._projectHorizon(n.az, n.el);
      if (Math.abs(np.dAz) > sv.fovXDeg * 0.62) continue;
      const progress = n.age / n.life;
      if (progress > 0.68 && Math.floor(n.age * 16) % 2 === 0) continue;
      const nx = snap(np.sx);
      const ny = snap(np.sy);
      ctx.fillStyle = '#140b2c';
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        for (let c = 0; c < NOTE_BITMAP[r].length; c++) {
          if (NOTE_BITMAP[r][c] === '#') ctx.fillRect(nx + (c + 1) * fxPx, ny + (r + 1) * fxPx, fxPx, fxPx);
        }
      }
      ctx.fillStyle = progress < 0.2 ? '#ffffff' : n.color;
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        for (let c = 0; c < NOTE_BITMAP[r].length; c++) {
          if (NOTE_BITMAP[r][c] === '#') ctx.fillRect(nx + c * fxPx, ny + r * fxPx, fxPx, fxPx);
        }
      }
    }
    for (const pop of this._town360Popups) {
      const pp = this._projectHorizon(pop.az, pop.el);
      if (Math.abs(pp.dAz) > sv.fovXDeg * 0.62) continue;
      const progress = pop.age / pop.life;
      if (progress > 0.72 && Math.floor(pop.age * 16) % 2 === 0) continue;
      const fill = progress < 0.16 ? '#ffffff' : pop.color;
      this._drawMicroText(ctx, pop.text, pp.sx, pp.sy, fxPx, fill, true);
    }

    // 3f. 360° Readable white 8-bit villager speech bubbles
    const bubbleOffset = PX * (isCompact ? 10 : 12);
    for (const v of this._villagers360) {
      if (!v.bubble) continue;
      const vp = this._projectHorizon(v.azDeg, 0);
      if (Math.abs(vp.dAz) > sv.fovXDeg * 0.56) continue;
      this._renderVillagerSpeechBubble(
        ctx,
        snap(vp.sx) + PX * 0.5,
        snap(hy - (v.jumpY || 0)) - bubbleOffset,
        v.bubble
      );
    }

    // 4. Crisp horizon compass markers (dark backing pill + top accent + zero overlap with tick or snow band)
    const cardinals = [
      { label: 'N', az: 0, color: '#00f5ff', major: true },
      { label: 'NE', az: 42, color: '#39ff14', major: false },
      { label: 'E', az: 90, color: '#ffe600', major: true },
      { label: 'SE', az: 135, color: '#00f5ff', major: false },
      { label: 'S', az: 180, color: '#ff3b7f', major: true },
      { label: 'SW', az: 225, color: '#ffe66d', major: false },
      { label: 'W', az: 270, color: '#c85cff', major: true },
      { label: 'NW', az: 315, color: '#ff9ec0', major: false },
    ];
    const spaceBelowHy = this._height - hy;
    if (spaceBelowHy >= 11) {
      for (const c of cardinals) {
        const p = this._projectHorizon(c.az, 0);
        if (Math.abs(p.dAz) > sv.fovXDeg * 0.58) continue;

        const cell = spaceBelowHy >= 34 && c.major && this._width >= 480 ? 3 : 2;
        let textCols = 0;
        for (const ch of c.label) {
          const g = MICRO_FONT[ch];
          if (g) textCols += g[0].length + 1;
        }
        textCols = Math.max(0, textCols - 1);
        const textW = textCols * cell;
        const textH = cell * 5;
        const padX = cell === 2 ? 3 : 4;
        const padY = cell === 2 ? 1 : 2;
        const pillW = textW + padX * 2;
        const pillH = textH + padY * 2;

        // Show vertical horizon tick above pill whenever there is room; else pill top accent serves as tick
        const tickH = spaceBelowHy >= pillH + 7 ? (c.major ? 4 : 3) : 0;
        const gap = tickH > 0 ? 2 : 1;
        const pillY = Math.round(clamp(hy + tickH + gap, hy + 1, Math.max(hy + 1, this._height - pillH - 1)));
        const pillX = Math.round(clamp(p.sx - pillW * 0.5, 2, Math.max(2, this._width - pillW - 2)));

        if (tickH > 0) {
          const tickW = c.major ? 3 : 2;
          const tickX = Math.round(p.sx - tickW * 0.5);
          ctx.fillStyle = '#0b0820';
          ctx.fillRect(tickX - 1, hy, tickW + 2, tickH + 1);
          ctx.fillStyle = c.color;
          ctx.fillRect(tickX, hy, tickW, tickH);
        }

        // Crisp dark pixel backing pill with subtle border & colored top accent bar
        ctx.fillStyle = '#1c1747';
        ctx.fillRect(pillX - 1, pillY - 1, pillW + 2, pillH + 2);
        ctx.fillStyle = '#0b0820';
        ctx.fillRect(pillX, pillY, pillW, pillH);
        ctx.fillStyle = c.color;
        ctx.fillRect(pillX, pillY - 1, pillW, 1);

        // Draw MICRO_FONT glyphs directly inside pill without protruding drop-shadow bleed
        let colOff = 0;
        const glyphStartX = pillX + padX;
        const glyphStartY = pillY + padY;
        ctx.fillStyle = c.color;
        for (const ch of c.label) {
          const glyph = MICRO_FONT[ch];
          if (!glyph) continue;
          for (let r = 0; r < glyph.length; r++) {
            const line = glyph[r];
            for (let col = 0; col < line.length; col++) {
              if (line[col] === 'X') {
                ctx.fillRect(glyphStartX + (colOff + col) * cell, glyphStartY + r * cell, cell, cell);
              }
            }
          }
          colOff += glyph[0].length + 1;
        }
      }
    }

    // 5. Option B: Crisp hover nameplate pill showing CITY - LANDMARK & live local time (ASCII MICRO_FONT safe)
    if (this._hoveredWorldLandmarkId) {
      const hoverSlot = WORLD_LANDMARK_SLOTS_360.find((s) => s.id === this._hoveredWorldLandmarkId);
      const hoverDef = hoverSlot ? WORLD_LANDMARK_MAP.get(hoverSlot.id) : null;
      if (hoverSlot && hoverDef) {
        const hp = this._projectHorizon(hoverSlot.azDeg, 0);
        if (Math.abs(hp.dAz) <= sv.fovXDeg * 0.68) {
          const hBox = projectLandmarkHitBox(
            hoverDef,
            hp.sx,
            hy,
            unitPx,
            baseHScale * (hoverSlot.heightScaleMult || 1)
          );
          const cell = this._width < 480 ? 2 : 3;
          const line1 = `${hoverDef.city} - ${hoverDef.name}`.toUpperCase();
          const line2 = `LOCAL ${formatLocalCityTime(this._serverNowMs, hoverDef.utcOffsetMin)}`;
          const measure = (str) => {
            let cols = 0;
            for (const ch of str) {
              const g = MICRO_FONT[ch];
              if (g) cols += g[0].length + 1;
            }
            return Math.max(0, cols - 1) * cell;
          };
          const w1 = measure(line1);
          const w2 = measure(line2);
          const padX = cell * 3;
          const padY = cell * 2;
          const lineGap = cell * 2;
          const pillW = Math.max(w1, w2) + padX * 2;
          const pillH = cell * 5 * 2 + lineGap + padY * 2;
          const pillX = Math.round(clamp(hBox.cx - pillW * 0.5, 8, Math.max(8, this._width - pillW - 8)));
          const pillY = Math.round(clamp(hBox.topY - pillH - cell * 4, 58, Math.max(58, this._height - pillH - 12)));
          const borderCol = hoverDef.id === 'monas' ? '#ffe600' : (hoverDef.salutePalette && hoverDef.salutePalette.main) || '#00f5ff';

          ctx.fillStyle = borderCol;
          ctx.fillRect(pillX - 2, pillY - 2, pillW + 4, pillH + 4);
          ctx.fillStyle = '#0b0820';
          ctx.fillRect(pillX, pillY, pillW, pillH);
          this._drawMicroText(ctx, line1, pillX + pillW * 0.5, pillY + padY, cell, '#ffffff', false);
          this._drawMicroText(ctx, line2, pillX + pillW * 0.5, pillY + padY + cell * 5 + lineGap, cell, borderCol, false);
        }
      }
    }
  }

  _renderClockTowerLandmark(ctx, hy) {
    // NORTH (0°): Grand Town Hall Countdown Clock Tower with Swinging Golden Holiday Bell
    const p = this._projectHorizon(0, 0);
    if (Math.abs(p.dAz) > this._getActiveHorizonView().fovXDeg * 0.68) return;
    const U = this._getTownUnit360();
    const cx = snap(p.sx);
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.8);

    // Base & main tower shaft with masonry corner quoins
    ctx.fillStyle = '#0c0926';
    ctx.fillRect(cx - U * 5, hy - U * 10, U * 10, U * 10);
    ctx.fillRect(cx - U * 4, hy - U * 24, U * 8, U * 14);
    ctx.fillStyle = '#2c256e';
    ctx.fillRect(cx - U * 4, hy - U * 24, U, U * 14);
    ctx.fillRect(cx + U * 3, hy - U * 24, U, U * 14);
    ctx.fillStyle = '#3d348f';
    for (let qy = 6; qy <= 22; qy += 4) {
      ctx.fillRect(cx - U * 4, hy - U * qy, U * 1.5, Math.max(PX, Math.floor(U * 0.6)));
      ctx.fillRect(cx + U * 2.5, hy - U * qy, U * 1.5, Math.max(PX, Math.floor(U * 0.6)));
    }
    // Stone plinth & cornice
    ctx.fillStyle = '#221c52';
    ctx.fillRect(cx - U * 5.5, hy - U * 2, U * 11, U * 2);
    ctx.fillStyle = '#373073';
    ctx.fillRect(cx - U * 4.5, hy - U * 10, U * 9, U);
    // Warm arched doorway & mini wreath
    ctx.fillStyle = '#5e2918';
    ctx.fillRect(cx - U * 1.5, hy - U * 5, U * 3, U * 5);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - U, hy - U * 4, U * 2, U * 4);
    ctx.fillStyle = '#ff7a00';
    ctx.fillRect(cx - U, hy - U * 3, U * 2, U * 3);
    ctx.fillStyle = '#0f6e33';
    ctx.fillRect(cx - U, hy - U * 7, U * 2, U * 1.5);
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(cx - Math.floor(PX * 0.5), hy - U * 6, PX, PX);
    // Glowing vertical window strips
    ctx.fillStyle = '#ffe600';
    for (let ry = 7; ry <= 13; ry += 3) {
      ctx.fillRect(cx - U * 2.5, hy - U * ry, U, U * 2);
      ctx.fillRect(cx + U * 1.5, hy - U * ry, U, U * 2);
    }

    // Illuminated Clock Face with golden bezel, ivory dial, ticks & live countdown hands
    const faceCol = this._isCelebration
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#00f5ff';
    ctx.fillStyle = faceCol;
    ctx.fillRect(cx - U * 3, hy - U * 22, U * 6, U * 6);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - U * 2.5, hy - U * 21.5, U * 5, U * 5);
    ctx.fillStyle = '#fff8d4';
    ctx.fillRect(cx - U * 2, hy - U * 21, U * 4, U * 4);
    const hCenterX = cx;
    const hCenterY = hy - U * 19;
    // 12 / 3 / 6 / 9 ticks
    ctx.fillStyle = '#131033';
    ctx.fillRect(cx - Math.floor(PX * 0.5), hy - U * 21, PX, Math.max(PX, Math.floor(U * 0.6)));
    ctx.fillRect(cx - Math.floor(PX * 0.5), hy - U * 17 - PX, PX, Math.max(PX, Math.floor(U * 0.6)));
    ctx.fillRect(cx - U * 2, hCenterY - Math.floor(PX * 0.5), Math.max(PX, Math.floor(U * 0.6)), PX);
    ctx.fillRect(cx + U * 2 - PX, hCenterY - Math.floor(PX * 0.5), Math.max(PX, Math.floor(U * 0.6)), PX);
    if (this._isCelebration) {
      ctx.fillRect(cx - Math.floor(PX * 0.5), hy - U * 21, PX, U * 2);
    } else {
      const remSec = Number.isFinite(this._countdownRemainingMs)
        ? Math.max(0, Math.floor(this._countdownRemainingMs / 1000))
        : 0;
      const handAngle = ((60 - (remSec % 60)) / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.fillRect(
        snap(hCenterX + Math.cos(handAngle) * U * 1.4) - 2,
        snap(hCenterY + Math.sin(handAngle) * U * 1.4) - 2,
        PX,
        PX
      );
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(cx - 1, hy - U * 20.5, 3, U * 1.5);
    }
    ctx.fillStyle = '#c78800';
    ctx.fillRect(cx - 2, hCenterY - 2, PX, PX);

    // Open belfry pillars + sculpted swinging golden Holiday Bell!
    const belfryTop = hy - U * 29;
    ctx.fillStyle = '#0a0720';
    ctx.fillRect(cx - U * 2, belfryTop + U, U * 4, U * 4);
    ctx.fillStyle = '#26205c';
    ctx.fillRect(cx - U * 3, belfryTop, U, U * 5);
    ctx.fillRect(cx + U * 2, belfryTop, U, U * 5);
    const ringing = this._bellRingTimer > 0;
    const swingOff = ringing && !this._reducedMotion
      ? Math.round(Math.sin(this._elapsed * 24) * 1.4) * U
      : 0;
    const bellX = cx - U + swingOff;
    const bellY = belfryTop + U;
    ctx.fillStyle = ringing ? '#fff7a8' : '#ffe600';
    ctx.fillRect(bellX, bellY, U * 2, U * 2);
    ctx.fillRect(bellX - U * 0.5, bellY + U * 2, U * 3, U);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bellX, bellY, Math.max(PX, Math.floor(U * 0.6)), U * 2);
    ctx.fillStyle = '#ff9d00';
    ctx.fillRect(bellX + U * 0.5, bellY + U * 3, U, U);

    // Expanding pixel chime waves when bell is ringing
    if (ringing) {
      const waveR = Math.round(((2.0 - this._bellRingTimer) * 3) % 3 + 1) * U * 2;
      ctx.save();
      ctx.globalAlpha = clamp(this._bellRingTimer / 2.0, 0.2, 0.85);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(cx - waveR - U, bellY + U, U, U * 2);
      ctx.fillRect(cx + waveR, bellY + U, U, U * 2);
      ctx.restore();
    }

    // Snow-capped crimson pitched belfry roof & tall spire needle
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(cx - U * 4, belfryTop - U, U * 8, U * 2);
    ctx.fillRect(cx - U * 2, belfryTop - U * 3, U * 4, U * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - U * 4, belfryTop - U, U * 8, U);
    ctx.fillRect(cx - U * 2, belfryTop - U * 3, U * 4, U);
    ctx.fillStyle = '#00f5ff';
    ctx.fillRect(cx, hy - U * 36, U, U * 4);
    const beacon = Math.floor(this._elapsed * 1.8) % 2 === 0;
    ctx.fillStyle = beacon ? '#ffe600' : '#00f5ff';
    ctx.fillRect(cx, hy - U * 37, U, U);
    if (beacon) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - U, hy - U * 37, U, U);
      ctx.fillRect(cx + U, hy - U * 37, U, U);
    }

    // Holiday string lights & non-clamped "2027" micro badge
    for (let i = -3; i <= 2; i++) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(i + 6 + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(cx + i * U, hy - U * 24, U, Math.max(PX, Math.floor(U * 0.7)));
    }
    if (hy - U * 14 > 0) {
      this._drawMicroText(ctx, '2027', cx, hy - U * 15, this._width < 480 ? 2 : 3, '#ffe600', false);
    }
  }

  _renderChristmasTree360Landmark(ctx, hy) {
    // NORTHEAST (42°): Fuller Giant Decorated 8-Bit Christmas Tree with Garland Wave, Star & 5 Gifts
    const p = this._projectHorizon(42, 0);
    if (Math.abs(p.dAz) > this._getActiveHorizonView().fovXDeg * 0.7) return;
    const U = this._getTownUnit360();
    const cx = snap(p.sx);
    const waveActive = this._elapsed < this._treeWaveUntil;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (waveActive ? 2 : 1.6));

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.34)';
    ctx.fillRect(cx - U * 7, hy, U * 14, PX);

    // Sturdy shaded trunk
    ctx.fillStyle = '#592e12';
    ctx.fillRect(cx - U, hy - U * 3, U * 2, U * 3);
    ctx.fillStyle = '#7d4620';
    ctx.fillRect(cx - Math.floor(U * 0.5), hy - U * 3, U, U * 3);
    // 7 layered pine tiers
    const tiers = [
      { y: 3, w: 14, h: 3 },
      { y: 6, w: 12, h: 3 },
      { y: 9, w: 10, h: 3 },
      { y: 12, w: 8, h: 3 },
      { y: 15, w: 6, h: 3 },
      { y: 18, w: 4, h: 3 },
      { y: 21, w: 2, h: 2 },
    ];
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const tr = tiers[tIdx];
      const ty = hy - (tr.y + tr.h) * U;
      const lx = cx - (tr.w * U) * 0.5;
      ctx.fillStyle = tIdx % 2 === 0 ? '#0b4d24' : '#137338';
      ctx.fillRect(lx, ty, tr.w * U, tr.h * U);
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(lx + U, ty, Math.max(U, (tr.w - 2) * U), U);
      // Snow tips
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx, ty + tr.h * U - U, U, U);
      ctx.fillRect(lx + (tr.w - 1) * U, ty + tr.h * U - U, U, U);
      // Diagonal golden garland (rainbow wave when clicked!) & shiny ornaments
      for (let ox = 1; ox < tr.w - 1; ox++) {
        if ((ox + tIdx) % 3 === 0) {
          ctx.fillStyle = waveActive
            ? HOLIDAY_LIGHT_COLORS[(ox + tIdx + shift) % HOLIDAY_LIGHT_COLORS.length]
            : '#ffe66d';
          ctx.fillRect(lx + ox * U, ty + U, U, U);
        } else if ((ox + tIdx * 2) % 4 === 1 && tr.h >= 3) {
          ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(ox * 2 + tIdx + shift) % HOLIDAY_LIGHT_COLORS.length];
          ctx.fillRect(lx + ox * U, ty + U * 2, U, U);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(lx + ox * U, ty + U * 2, 2, 2);
        }
      }
    }
    // Pulsing big golden/white star topper with glow halo
    const starBright = waveActive || Math.floor(this._elapsed * 1.8) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = waveActive ? 0.34 : 0.2;
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - U * 3, hy - U * 27, U * 6, U * 6);
    ctx.restore();
    ctx.fillStyle = starBright ? '#fff7a8' : '#ffe600';
    ctx.fillRect(cx - U, hy - U * 25, U * 2, U * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, hy - U * 26, U, U * 4);
    ctx.fillRect(cx - U * 2, hy - U * 25, U * 4, U);
    // 5 colorful wrapped gift boxes with cross-ribbons & top bows
    const gifts = [
      { ox: -6, w: 3, h: 2, box: '#ff3b7f', rib: '#ffe600' },
      { ox: -3, w: 2, h: 2, box: '#00f5ff', rib: '#ff3b7f' },
      { ox: -1, w: 2, h: 3, box: '#39ff14', rib: '#ff2e55' },
      { ox: 1, w: 3, h: 3, box: '#c85cff', rib: '#ffe600' },
      { ox: 4, w: 2, h: 2, box: '#ffe600', rib: '#ff2e55' },
    ];
    for (const g of gifts) {
      const gx = cx + g.ox * U;
      const gy = hy - g.h * U;
      ctx.fillStyle = g.box;
      ctx.fillRect(gx, gy, g.w * U, g.h * U);
      ctx.fillStyle = g.rib;
      const ribX = gx + Math.floor(g.w / 2) * U;
      ctx.fillRect(ribX, gy, U, g.h * U);
      ctx.fillRect(gx, gy + U, g.w * U, Math.max(PX, Math.floor(U * 0.6)));
      ctx.fillRect(ribX - Math.floor(U * 0.5), gy - PX, PX, PX);
      ctx.fillRect(ribX + Math.floor(U * 0.5), gy - PX, PX, PX);
    }

    if (this._hasUnclaimedAdvent) {
      this._renderAdventGiftBadge(ctx, cx, hy - U * 2, U * 6, U * 4);
    }
  }

  _renderFerrisWheelLandmark(ctx, hy) {
    // EAST (90°): Festive Holiday Ferris Wheel with Candy-Cane Legs, Ticket Kiosk & Snowflake Hub
    const p = this._projectHorizon(90, 0);
    if (Math.abs(p.dAz) > this._getActiveHorizonView().fovXDeg * 0.7) return;
    const U = this._getTownUnit360();
    const cx = snap(p.sx);
    const wheelCy = hy - U * 13;
    const radiusPx = U * 9;
    const boosted = this._elapsed < this._wheelBoostUntil;
    const bulbShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (boosted ? 2.0 : 1.5));

    // Candy-cane accented A-frame support legs
    for (let s = 0; s < 13; s++) {
      const off = Math.round((s / 13) * 7) * U;
      ctx.fillStyle = s % 2 === 0 ? '#ff2e55' : '#ffffff';
      ctx.fillRect(cx - off, wheelCy + s * U, U, U);
      ctx.fillRect(cx + off, wheelCy + s * U, U, U);
    }

    // Snowy festive ticket kiosk at base with window frame & holly wreath
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(cx - U * 3, hy - U * 4, U * 6, U * 4);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(cx - U * 2, hy - U * 3, U * 4, U * 2);
    ctx.fillStyle = '#5e2918';
    ctx.fillRect(cx - 1, hy - U * 3, 2, U * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - U * 3, hy - U * 5, U * 6, U);
    ctx.fillStyle = '#0f6e33';
    ctx.fillRect(cx - Math.floor(U * 0.5), hy - U * 5, U, Math.max(PX, Math.floor(U * 0.8)));

    // Rotating pixel spokes
    const spinSpeed = this._reducedMotion ? 0.14 : boosted ? 1.35 : 0.42;
    const spin = this._elapsed * spinSpeed;
    const spokeCount = 8;
    ctx.fillStyle = boosted ? '#ffe600' : '#00f5ff';
    for (let i = 0; i < spokeCount; i++) {
      const a = spin + (i / spokeCount) * Math.PI * 2;
      for (let d = 2; d <= 8; d += 2) {
        ctx.fillRect(snap(cx + Math.cos(a) * d * U), snap(wheelCy + Math.sin(a) * d * U), U, U);
      }
    }

    // Crisp multicolored holiday chasing wheel rim
    const rimSteps = 32;
    for (let i = 0; i < rimSteps; i++) {
      const a = (i / rimSteps) * Math.PI * 2;
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(i + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(snap(cx + Math.cos(a) * radiusPx), snap(wheelCy + Math.sin(a) * radiusPx), U, U);
    }

    // Colorful upright neon gondola cabins with lit windows
    const cabinColors = ['#ff3b7f', '#00f5ff', '#ffe600', '#39ff14', '#c85cff', '#ff7a00', '#00f5ff', '#ff3b7f'];
    for (let i = 0; i < spokeCount; i++) {
      const a = spin + (i / spokeCount) * Math.PI * 2;
      const gx = snap(cx + Math.cos(a) * (radiusPx + U));
      const gy = snap(wheelCy + Math.sin(a) * (radiusPx + U));
      ctx.fillStyle = cabinColors[i];
      ctx.fillRect(gx, gy, U * 2, U * 2);
      ctx.fillStyle = '#fff8d4';
      ctx.fillRect(gx + 2, gy + 2, Math.max(PX, U - 2), Math.max(PX, U - 2));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx, gy, U, Math.max(2, Math.floor(U * 0.4)));
    }

    // Spinning snowflake / star hub
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - U, wheelCy - U, U * 2, U * 2);
    ctx.fillStyle = boosted ? '#ff3b7f' : '#ffe600';
    ctx.fillRect(cx - U * 2, wheelCy - Math.floor(U * 0.5), U, U);
    ctx.fillRect(cx + U, wheelCy - Math.floor(U * 0.5), U, U);
    ctx.fillRect(cx - Math.floor(U * 0.5), wheelCy - U * 2, U, U);
    ctx.fillRect(cx - Math.floor(U * 0.5), wheelCy + U, U, U);
  }

  _renderBannerArch360Landmark(ctx, hy) {
    // SOUTHEAST (135°): Grand Candy-Cane "2027" / "★2027★" Festival Arch & Mini Pines
    const p = this._projectHorizon(135, 0);
    if (Math.abs(p.dAz) > this._getActiveHorizonView().fovXDeg * 0.72) return;
    const U = this._getTownUnit360();
    const cx = snap(p.sx);
    const halfW = U * 11;
    const topY = hy - U * 14;
    const flashActive = this._elapsed < this._bannerFlashUntil || this._isCelebration;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (flashActive ? 2.0 : 1.5));

    // Mini flanking pine trees outside pillars
    for (const side of [-1, 1]) {
      const tx = cx + side * (halfW + U * 3);
      ctx.fillStyle = '#6e3d19';
      ctx.fillRect(tx, hy - U * 2, U, U * 2);
      ctx.fillStyle = '#0f6e33';
      ctx.fillRect(tx - U, hy - U * 5, U * 3, U * 3);
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(tx, hy - U * 7, U, U * 2);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(tx, hy - U * 8, U, U);
    }

    // Twin candy-cane striped pillars + plinths + golden caps + wreaths
    for (const px of [cx - halfW, cx + halfW - U * 2]) {
      for (let py = topY; py < hy; py += U) {
        const stripe = Math.floor((py - topY) / U) % 2 === 0;
        ctx.fillStyle = stripe ? '#ff2e55' : '#ffffff';
        ctx.fillRect(px, py, U * 2, U);
      }
      ctx.fillStyle = '#221c52';
      ctx.fillRect(px - Math.floor(U * 0.5), hy - U, U * 3, U);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(px - U * 0.5, topY - U, U * 3, U);
      // Small wreath on each pillar
      ctx.fillStyle = '#178a42';
      ctx.fillRect(px - U * 0.5, topY + U * 8, U * 3, U * 3);
      ctx.fillStyle = '#0c0926';
      ctx.fillRect(px + U * 0.5, topY + U * 9, U, U);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(px + U * 0.5, topY + U * 10, U, U);
    }

    // Festive marquee header plate with gold corner brackets
    const plateH = U * 7;
    ctx.fillStyle = '#120a33';
    ctx.fillRect(cx - halfW, topY, halfW * 2, plateH);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - halfW, topY, U * 2, Math.max(PX, Math.floor(U * 0.6)));
    ctx.fillRect(cx + halfW - U * 2, topY, U * 2, Math.max(PX, Math.floor(U * 0.6)));
    for (let lx = cx - halfW; lx < cx + halfW; lx += U * 2) {
      const cIdx = (Math.floor((lx - (cx - halfW)) / U) + shift) % HOLIDAY_LIGHT_COLORS.length;
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[cIdx];
      ctx.fillRect(lx, topY, U, Math.max(PX, Math.floor(U * 0.7)));
      ctx.fillRect(lx, topY + plateH - U, U, Math.max(PX, Math.floor(U * 0.7)));
    }

    // Non-clamped crisp "2027" / "★2027★" micro-pixel sign
    const label = this._isCelebration ? '★2027★' : '2027';
    const textCell = this._width < 480 ? 3 : 5;
    const textColor = flashActive
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#ffe600';
    this._drawMicroText(ctx, label, cx, topY + Math.round((plateH - textCell * 5) * 0.5), textCell, textColor, false);
  }

  _renderBridgeLandmark(ctx, hy) {
    // SOUTH (180°): Sweeping Festive Bay Suspension Bridge + Wreaths + Holiday Bay Boat
    const pCenter = this._projectHorizon(180, 0);
    if (Math.abs(pCenter.dAz) > this._getActiveHorizonView().fovXDeg * 0.85) return;
    const U = this._getTownUnit360();

    const pLeft = this._projectHorizon(170, 0);
    const pRight = this._projectHorizon(190, 0);
    const pFarL = this._projectHorizon(160, 0);
    const pFarR = this._projectHorizon(200, 0);

    const lx = snap(pLeft.sx);
    const rx = snap(pRight.sx);
    const flx = snap(pFarL.sx);
    const frx = snap(pFarR.sx);
    const towerTop = hy - U * 19;
    const glowing = this._elapsed < this._landmarkGlowUntil.bridge;

    // Bridge road deck + warm golden deck lamps
    const deckY = hy - U * 5;
    ctx.fillStyle = '#181442';
    ctx.fillRect(flx, deckY, Math.max(U * 4, frx - flx), U * 2);
    for (let x = flx; x <= frx; x += U * 3) {
      if (x >= -U && x <= this._width + U) {
        ctx.fillStyle = glowing ? '#00f5ff' : '#ffe600';
        ctx.fillRect(x, deckY - U, PX, PX);
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x, hy + PX * 3, PX, PX * 2);
        ctx.restore();
      }
    }

    // Twin tall crimson/gold bridge pylons + snow caps + Christmas wreaths
    for (const tx of [lx, rx]) {
      ctx.fillStyle = '#c41f46';
      ctx.fillRect(tx - U, towerTop, U * 3, U * 20);
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(tx, towerTop, U, U * 19);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(tx - U * 2, towerTop + U * 4, U * 5, U);
      ctx.fillRect(tx - U * 2, towerTop + U * 10, U * 5, U);
      // Snow cap on pylon top
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx - U * 2, towerTop - U, U * 5, U);
      // Festive evergreen wreath with red bow mounted on pylon
      ctx.fillStyle = '#178a42';
      ctx.fillRect(tx - U, towerTop + U * 5, U * 3, U * 3);
      ctx.fillStyle = '#c41f46';
      ctx.fillRect(tx, towerTop + U * 6, U, U);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(tx, towerTop + U * 7, U, U);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(tx - U, towerTop + U * 6, U, U);
      ctx.fillRect(tx + U, towerTop + U * 6, U, U);
      const lit = Math.floor(this._elapsed * 1.8) % 2 === 0;
      ctx.fillStyle = lit ? '#ffffff' : '#ffe600';
      ctx.fillRect(tx, towerTop - U * 2, U, U);
    }

    // Parabolic main suspension cable between towers + outer anchor spans
    const spanSteps = 24;
    const bulbShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.6));
    for (let i = 0; i <= spanSteps; i++) {
      const u = i / spanSteps;
      const sx = snap(lx + (rx - lx) * u);
      const sag = 4 * u * (1 - u);
      const cy = snap(towerTop + sag * (deckY - towerTop - U * 2));
      ctx.fillStyle =
        i % 2 === 0
          ? HOLIDAY_LIGHT_COLORS[(i + bulbShift) % HOLIDAY_LIGHT_COLORS.length]
          : '#ff9d00';
      ctx.fillRect(sx, cy, PX, PX);
      if (i > 1 && i < spanSteps - 1 && i % 3 === 0) {
        ctx.fillStyle = '#3c3480';
        for (let yy = cy + PX; yy < deckY; yy += PX * 2) {
          ctx.fillRect(sx, yy, PX, PX);
        }
      }
    }
    for (const [x0, x1] of [[flx, lx], [rx, frx]]) {
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const sx = snap(x0 + (x1 - x0) * u);
        const hRatio = x0 < x1 ? u * u : (1 - u) * (1 - u);
        const cy = snap(deckY - hRatio * (deckY - towerTop));
        ctx.fillStyle =
          i % 3 === 0
            ? HOLIDAY_LIGHT_COLORS[(i + bulbShift) % HOLIDAY_LIGHT_COLORS.length]
            : '#ff9d00';
        ctx.fillRect(sx, cy, PX, PX);
      }
    }

    // Illuminated Holiday Festival Boat cruising gently beneath the bridge
    const boat = this._bayBoat360;
    const bp = this._projectHorizon(boat.azDeg, 0);
    if (Math.abs(bp.dAz) <= this._getActiveHorizonView().fovXDeg * 0.65 && hy + U * 6 < this._height) {
      const bx = snap(bp.sx);
      const by = hy + PX * 5;
      // Boat hull
      ctx.fillStyle = '#9e112e';
      ctx.fillRect(bx - U * 5, by, U * 10, U * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - U * 4, by - U, U * 8, U);
      // Warm lit cabin + windows + mini Christmas tree on deck
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(bx - U * 3, by - U * 3, U * 4, U * 2);
      ctx.fillStyle = '#5e2918';
      ctx.fillRect(bx - U, by - U * 3, 2, U * 2);
      ctx.fillStyle = '#0f6e33';
      ctx.fillRect(bx + U * 2, by - U * 3, U * 2, U * 2);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(bx + U * 2.5, by - U * 4, U, U);
      // Hull string lights
      for (let li = -4; li <= 4; li += 2) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(li + 6 + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(bx + li * U, by, PX, PX);
      }
      // Trailing wake pixels
      const wakeDir = boat.dir > 0 ? -1 : 1;
      ctx.fillStyle = '#b5feff';
      ctx.fillRect(bx + wakeDir * U * 6, by + U, U * 2, PX);
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillRect(bx + wakeDir * U * 9, by + U, U, PX);
      ctx.restore();
    }
  }

  _renderWinterMarket360Landmark(ctx, hy) {
    // SOUTHWEST (225°): Cozy Winter Holiday Market Stalls & Giant King Snowman
    const p = this._projectHorizon(225, 0);
    if (Math.abs(p.dAz) > this._getActiveHorizonView().fovXDeg * 0.72) return;
    const U = this._getTownUnit360();
    const cx = snap(p.sx);
    const glowing = this._elapsed < this._landmarkGlowUntil.market;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.5));

    // Left & right cozy market stalls with candy-striped awnings & steaming cocoa mugs
    for (const side of [-1, 1]) {
      const sx = cx + side * U * 8;
      ctx.fillStyle = '#6e3d19';
      ctx.fillRect(sx - U * 4, hy - U * 6, U * 8, U * 6);
      ctx.fillStyle = glowing ? '#fff7a8' : '#ffe66d';
      ctx.fillRect(sx - U * 3, hy - U * 5, U * 6, U * 2);
      // Steaming hot cocoa mug silhouette on counter
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(sx - U * 2, hy - U * 4, PX, PX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - U * 2, hy - U * 5, 2, 3);
      // Counter snow edge + gift crates
      ctx.fillStyle = '#9e112e';
      ctx.fillRect(sx - U * 4, hy - U * 3, U * 8, U);
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(sx - U * 3, hy - U * 2, U * 2, U * 2);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(sx + U, hy - U * 2, U * 2, U * 2);
      // Candy-striped awning + snow roof + bulbs
      for (let ax = -4; ax <= 3; ax++) {
        ctx.fillStyle = (ax + 4) % 2 === 0 ? '#ff2e55' : '#ffffff';
        ctx.fillRect(sx + ax * U, hy - U * 8, U, U * 2);
        if (ax % 2 === 0) {
          ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(ax + 6 + shift) % HOLIDAY_LIGHT_COLORS.length];
          ctx.fillRect(sx + ax * U, hy - U * 6, PX, PX);
        }
      }
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(sx - U * 4, hy - U * 9, U * 8, U);
    }

    // Centerpiece Giant King Snowman with Stick Arms, Rosy Cheeks & Golden Crown!
    const hopOff = glowing && !this._reducedMotion ? Math.round(Math.abs(Math.sin(this._elapsed * 6)) * U * 2) : 0;
    const ky = hy - hopOff;
    ctx.fillStyle = '#6e3d19';
    ctx.fillRect(cx - U * 4, ky - U * 7, U * 2, Math.max(PX, Math.floor(U * 0.6)));
    ctx.fillRect(cx + U * 2, ky - U * 7, U * 2, Math.max(PX, Math.floor(U * 0.6)));
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(cx - U * 3, ky - U * 4, U * 6, U * 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - U * 2, ky - U * 4, U * 4, U * 3);
    ctx.fillRect(cx - U * 2, ky - U * 8, U * 4, U * 3);
    ctx.fillStyle = '#ff3b7f';
    ctx.fillRect(cx - U * 2.5, ky - U * 5, U * 5, U);
    ctx.fillRect(cx + U * 1.5, ky - U * 4, U, U * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - U * 1.5, ky - U * 11, U * 3, U * 2);
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(cx, ky - U * 3, U, Math.max(PX, Math.floor(U * 0.8)));
    ctx.fillRect(cx, ky - U * 6, U, Math.max(PX, Math.floor(U * 0.8)));
    ctx.fillRect(cx - U, ky - U * 10, Math.max(PX, Math.floor(U * 0.6)), Math.max(PX, Math.floor(U * 0.6)));
    ctx.fillRect(cx + U * 0.4, ky - U * 10, Math.max(PX, Math.floor(U * 0.6)), Math.max(PX, Math.floor(U * 0.6)));
    ctx.fillStyle = '#ff9ec0';
    ctx.fillRect(cx - U * 1.2, ky - U * 9.2, PX, Math.max(2, PX * 0.5));
    ctx.fillRect(cx + U * 0.8, ky - U * 9.2, PX, Math.max(2, PX * 0.5));
    ctx.fillStyle = '#ff7a00';
    ctx.fillRect(cx, ky - U * 9.5, U * 1.8, Math.max(PX, Math.floor(U * 0.7)));
    // Golden crown
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - U * 1.5, ky - U * 12, U * 3, U);
    ctx.fillRect(cx - U * 1.5, ky - U * 13, U, U);
    ctx.fillRect(cx - U * 0.5, ky - U * 13.5, U, U * 1.5);
    ctx.fillRect(cx + U * 0.5, ky - U * 13, U, U);
  }

  _renderPagodaLandmark(ctx, hy) {
    // WEST (270°): Festive Lantern Pagoda & Twin Neon Holiday Towers
    const p = this._projectHorizon(270, 0);
    if (Math.abs(p.dAz) > this._getActiveHorizonView().fovXDeg * 0.72) return;
    const U = this._getTownUnit360();
    const cx = snap(p.sx);
    const glowing = this._elapsed < this._landmarkGlowUntil.pagoda;
    const bulbShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.6));

    // Twin flanking neon skyscrapers with holiday light strings
    for (const side of [-1, 1]) {
      const tx = cx + side * U * 10;
      const tw = U * 6;
      const th = U * 20;
      ctx.fillStyle = '#0d0a29';
      ctx.fillRect(tx - tw * 0.5, hy - th, tw, th);
      ctx.fillStyle = glowing ? '#ffe600' : '#c85cff';
      ctx.fillRect(tx - tw * 0.5, hy - th, tw, U);
      ctx.fillRect(tx - tw * 0.5, hy - th, U, th);
      ctx.fillRect(tx + tw * 0.5 - U, hy - th, U, th);
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(tx - tw * 0.5, hy - th - U, tw, U);
      for (let bx = 0; bx < 6; bx += 2) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(bx + bulbShift + side + 4) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(tx - tw * 0.5 + bx * U, hy - th + U, PX, PX);
      }
      for (let r = 3; r <= 17; r += 3) {
        const lit = Math.floor(this._elapsed * 1.4 + r + side) % 3 !== 0;
        ctx.fillStyle = lit ? (r % 2 === 0 ? '#ff3b7f' : '#ffe600') : '#291e52';
        ctx.fillRect(tx - U, hy - r * U, U, U);
        ctx.fillRect(tx + U, hy - r * U, U, U);
      }
    }

    // Festive garland draping between Pagoda and flanking neon towers
    for (const side of [-1, 1]) {
      for (let k = 1; k <= 4; k++) {
        const gx = cx + side * (U * 3 + k * U);
        const gy = hy - U * 16 + (k === 2 || k === 3 ? U : 0);
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(k + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(gx, gy, PX, PX);
      }
    }

    // 3-tiered crimson & gold Pagoda with hanging lanterns & glowing halos
    const tiers = [
      { y: 0, bodyW: 8, bodyH: 6, roofW: 12 },
      { y: 7, bodyW: 6, bodyH: 5, roofW: 10 },
      { y: 13, bodyW: 4, bodyH: 5, roofW: 8 },
    ];
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const tr = tiers[tIdx];
      const by = hy - (tr.y + tr.bodyH) * U;
      ctx.fillStyle = '#9e112e';
      ctx.fillRect(cx - (tr.bodyW * U) * 0.5, by, tr.bodyW * U, tr.bodyH * U);
      ctx.fillStyle = glowing ? '#fff7a8' : '#ffe600';
      ctx.fillRect(cx - U, by + U * 2, U * 2, U * 2);
      ctx.fillStyle = '#9e112e';
      ctx.fillRect(cx - 1, by + U * 2, 2, U * 2);
      const ry = by - U;
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(cx - (tr.roofW * U) * 0.5, ry, tr.roofW * U, U);
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(cx - (tr.roofW * U) * 0.5, ry - U, tr.roofW * U, U);
      for (let bx = -Math.floor(tr.roofW / 2); bx < Math.floor(tr.roofW / 2); bx += 2) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(bx + 10 + tIdx + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(cx + bx * U, ry + U, PX, PX);
      }
      // Swaying crimson/gold hanging lanterns with warm glow halo
      const sway = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.5 + tIdx) % 2 === 0 ? 0 : 1;
      for (const side of [-1, 1]) {
        const lanX = cx + side * Math.floor(tr.roofW / 2) * U + (side < 0 ? sway : -sway);
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(lanX - PX, ry + U, U + PX * 2, U * 2 + PX * 2);
        ctx.restore();
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(lanX, ry + U * 2, U, U * 2);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(lanX, ry + U * 2, U, Math.max(PX, Math.floor(U * 0.7)));
      }
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(cx - (tr.roofW * U) * 0.5 - U, ry - U, U * 2, U);
      ctx.fillRect(cx + (tr.roofW * U) * 0.5 - U, ry - U, U * 2, U);
    }
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx, hy - U * 24, U, U * 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, hy - U * 25, U, U);
  }

  _renderNorthPole360Landmark(ctx, hy) {
    // NORTHWEST (315°): Candy-Cane North Pole Lighthouse (with Sweeping Beacon) & Santa's Workshop
    const p = this._projectHorizon(315, 0);
    if (Math.abs(p.dAz) > this._getActiveHorizonView().fovXDeg * 0.72) return;
    const U = this._getTownUnit360();
    const cx = snap(p.sx);
    const glowing = this._elapsed < this._landmarkGlowUntil.lighthouse;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.6));

    // Left: Tall Candy-Cane Lighthouse Tower
    const lhx = cx - U * 6;
    for (let r = 0; r < 18; r++) {
      const wCells = r < 5 ? 6 : 4;
      ctx.fillStyle = r % 3 === 0 ? '#ff2e55' : '#ffffff';
      ctx.fillRect(lhx - (wCells * U) * 0.5, hy - (r + 1) * U, wCells * U, U);
    }
    // Lantern room + golden beacon dome
    const lanY = hy - U * 21;
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(lhx - U * 2, lanY, U * 4, U * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lhx - U, lanY + U, U * 2, U);
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(lhx - U * 2, lanY - U, U * 4, U);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lhx - U, lanY - U * 2, U * 2, U);

    // Sweeping stepped pixel golden light beam across the night sky
    const beamDir = Math.sin(this._elapsed * (this._reducedMotion ? 0.35 : 0.9)) >= 0 ? 1 : -1;
    ctx.save();
    ctx.globalAlpha = glowing ? 0.24 : 0.14;
    ctx.fillStyle = '#ffe66d';
    for (let step = 1; step <= 10; step++) {
      const bx = lhx + beamDir * step * U * 2;
      const spread = Math.ceil(step * 0.45);
      const by = lanY + U - Math.floor(spread / 2) * U;
      ctx.fillRect(bx, by, U * 2, Math.max(U, spread * U));
    }
    ctx.restore();

    // Right: Cozy snow-roofed Santa's Workshop cottage with brick chimney, wreath & glowing windows
    const wx = cx + U * 5;
    ctx.fillStyle = '#7a2335';
    ctx.fillRect(wx - U * 5, hy - U * 7, U * 10, U * 7);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(wx - U * 3, hy - U * 5, U * 2, U * 2);
    ctx.fillRect(wx + U, hy - U * 5, U * 2, U * 2);
    ctx.fillStyle = '#0f6e33';
    ctx.fillRect(wx - U, hy - U * 3, U * 2, U * 3);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(wx + Math.floor(U * 0.5), hy - U * 1.5, PX, PX);
    // Tiny wreath on workshop door
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(wx - Math.floor(PX * 0.5), hy - U * 2.5, PX, PX);
    // Roof + thick snowdrift + string lights
    ctx.fillStyle = '#178a42';
    ctx.fillRect(wx - U * 6, hy - U * 9, U * 12, U * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx - U * 6, hy - U * 10, U * 12, U);
    for (let lx = -5; lx <= 4; lx += 2) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(lx + 8 + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(wx + lx * U, hy - U * 7, PX, PX);
    }
    // Brick chimney with snow rim (puffs smoke in _updateTown!)
    ctx.fillStyle = '#5e1628';
    ctx.fillRect(wx + U * 2, hy - U * 12, U * 2, U * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx + U * 2, hy - U * 13, U * 2, U);
  }

  _renderSky360SantaLayer(ctx) {
    // 1. Stardust trail in sky coordinates
    for (const d of this._santa360Dust) {
      const p = this._projectSky(d.az, d.el);
      if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.62) continue;
      const progress = d.age / d.life;
      if (progress > 0.6 && Math.floor(d.age * 16) % 2 === 0) continue;
      ctx.fillStyle = progress < 0.25 ? '#ffffff' : d.color;
      ctx.fillRect(snap(p.sx), snap(p.sy), PX, PX);
    }

    // 2. Globe-orbiting Santa sprite
    const s = this._santa360;
    if (s.active && s.inView) {
      const cellPx = s.cellPx || PX;
      const frame = Math.floor(s.age * (this._reducedMotion ? 3 : 6)) % 2 === 0 ? SANTA_FRAME_A : SANTA_FRAME_B;
      const cols = frame[0].length;
      const sx = Math.floor(s.screenX / cellPx) * cellPx;
      const sy = Math.floor(s.screenY / cellPx) * cellPx;
      const mirror = s.direction === 'rtl';
      const noseTick = Math.floor(this._elapsed * (this._reducedMotion ? 2 : 7)) % 3;
      const noseColor = noseTick === 0 ? '#ffffff' : noseTick === 1 ? '#ff9ec0' : '#ff2e55';

      for (let r = 0; r < frame.length; r++) {
        const line = frame[r];
        for (let c = 0; c < cols; c++) {
          const ch = line[c];
          if (ch === '.') continue;
          const dc = mirror ? cols - 1 - c : c;
          ctx.fillStyle = ch === 'X' ? noseColor : SANTA_COLORS[ch];
          ctx.fillRect(sx + dc * cellPx, sy + r * cellPx, cellPx, cellPx);
        }
      }
    }

    const fxPx = this._width < 480 ? 3 : PX;

    // 3. Rising pixel music notes in sky coordinates
    for (const n of this._santa360Notes) {
      const p = this._projectSky(n.az, n.el);
      if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.62) continue;
      const progress = n.age / n.life;
      if (progress > 0.65 && Math.floor(n.age * 18) % 2 === 0) continue;
      const nx = Math.floor(p.sx / fxPx) * fxPx;
      const ny = Math.floor(p.sy / fxPx) * fxPx;
      ctx.fillStyle = '#140b2c';
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        for (let c = 0; c < NOTE_BITMAP[r].length; c++) {
          if (NOTE_BITMAP[r][c] === '#') ctx.fillRect(nx + (c + 1) * fxPx, ny + (r + 1) * fxPx, fxPx, fxPx);
        }
      }
      ctx.fillStyle = progress < 0.2 ? '#ffffff' : n.color;
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        for (let c = 0; c < NOTE_BITMAP[r].length; c++) {
          if (NOTE_BITMAP[r][c] === '#') ctx.fillRect(nx + c * fxPx, ny + r * fxPx, fxPx, fxPx);
        }
      }
    }

    // 4. Floating "HO HO HO!" pixel popups anchored in sky coordinates
    for (const pop of this._santa360Popups) {
      const p = this._projectSky(pop.az, pop.el);
      if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.62) continue;
      const progress = pop.age / pop.life;
      if (progress > 0.72 && Math.floor(pop.age * 18) % 2 === 0) continue;
      const fill =
        progress < 0.15
          ? '#ffffff'
          : RAINBOW_HEX[Math.floor(pop.age * 10) % RAINBOW_HEX.length];
      this._drawMicroText(ctx, pop.text, p.sx, p.sy, fxPx, fill);
    }
  }

  _drawMicroText(ctx, text, centerX, startY, cellPx, fill, clampToScreen = true) {
    let totalCols = 0;
    for (const ch of text) {
      const g = MICRO_FONT[ch];
      if (g) totalCols += g[0].length + 1;
    }
    totalCols = Math.max(0, totalCols - 1);

    const popupWidth = totalCols * cellPx;
    const rawStartX = centerX - popupWidth / 2;
    if (!clampToScreen && (rawStartX + popupWidth < 0 || rawStartX > this._width)) {
      return;
    }
    const clampedStartX = clampToScreen
      ? clamp(rawStartX, cellPx * 2, Math.max(cellPx * 2, this._width - popupWidth - cellPx * 2))
      : rawStartX;
    const startX = Math.floor(clampedStartX / cellPx) * cellPx;
    const sy = clampToScreen
      ? Math.max(cellPx * 2, Math.floor(startY / cellPx) * cellPx)
      : Math.floor(startY / cellPx) * cellPx;

    let colOffset = 0;
    for (const ch of text) {
      const glyph = MICRO_FONT[ch];
      if (!glyph) continue;
      for (let r = 0; r < glyph.length; r++) {
        const line = glyph[r];
        for (let c = 0; c < line.length; c++) {
          if (line[c] === 'X') {
            const gx = startX + (colOffset + c) * cellPx;
            const gy = sy + r * cellPx;
            ctx.fillStyle = '#140b2c';
            ctx.fillRect(gx + cellPx, gy + cellPx, cellPx, cellPx);
            ctx.fillStyle = fill;
            ctx.fillRect(gx, gy, cellPx, cellPx);
          }
        }
      }
      colOffset += glyph[0].length + 1;
    }
  }

  _renderSkyFlashes(ctx, inSky3D = false) {
    for (const f of this._flashes) {
      const progress = f.age / f.life;
      if (progress >= 1) continue;

      let fx = f.x;
      let fy = f.y;
      if (inSky3D) {
        if (!f.isSky3D) continue;
        const proj = this._projectSky(f.az, f.el);
        if (Math.abs(proj.dAz) > this._skyView.fovXDeg * 0.75) continue;
        fx = proj.sx;
        fy = proj.sy;
      } else if (f.isSky3D) {
        continue;
      }

      // Quantize brightness into 3 crisp retro steps (no smooth fade)
      const stepAlpha = progress < 0.25 ? 0.16 : progress < 0.6 ? 0.09 : 0.04;
      const cx = Math.floor(fx / PX);
      const cy = Math.floor(fy / PX);
      const r = f.radiusCells;

      ctx.save();
      ctx.fillStyle = f.color;
      ctx.globalAlpha = stepAlpha;
      // Stepped pixel octagon / diamond aura (strictly blocky squares)
      const half = Math.floor(r * 0.55);
      ctx.fillRect((cx - r) * PX, (cy - half) * PX, r * 2 * PX, half * 2 * PX);
      ctx.fillRect((cx - half) * PX, (cy - r) * PX, half * 2 * PX, r * 2 * PX);

      ctx.globalAlpha = stepAlpha * 1.3;
      const inner = Math.floor(r * 0.45);
      ctx.fillRect((cx - inner) * PX, (cy - inner) * PX, inner * 2 * PX, inner * 2 * PX);
      ctx.restore();
    }
  }

  _renderStars(ctx) {
    const t = this._elapsed;
    for (const s of this._stars) {
      const wave = Math.sin(t * s.speed + s.phase);
      const x = s.gx * PX;
      const y = s.gy * PX;

      if (s.isCross) {
        ctx.fillStyle = wave > 0.35 ? '#ffffff' : s.color;
        ctx.fillRect(x, y, PX, PX);
        if (wave > 0.2) {
          ctx.fillStyle = s.color;
          ctx.fillRect(x - PX, y, PX, PX);
          ctx.fillRect(x + PX, y, PX, PX);
          ctx.fillRect(x, y - PX, PX, PX);
          ctx.fillRect(x, y + PX, PX, PX);
        }
      } else {
        if (wave < -0.55) {
          ctx.fillStyle = '#363c6e';
        } else if (wave > 0.65) {
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = s.color;
        }
        ctx.fillRect(x, y, PX, PX);
      }
    }
  }

  _renderShootingStar(ctx, st) {
    const stepCount = 6;
    const dirX = st.vx > 0 ? 1 : -1;
    const slopeY = st.vy / Math.abs(st.vx);
    const accent = st.color || '#00f5ff';

    for (let i = 0; i < stepCount; i++) {
      const tx = snap(st.x - dirX * i * PX * 1.4);
      const ty = snap(st.y - slopeY * i * PX * 1.4);
      ctx.fillStyle =
        i === 0 ? '#ffffff' : i <= 2 ? accent : i <= 4 ? '#7c8cff' : '#3a4282';
      ctx.fillRect(tx, ty, PX, PX);
    }
  }

  _renderRockets(ctx, inSky3D = false) {
    for (const r of this._rockets) {
      if (inSky3D) {
        if (!r.isSky3D) continue;
        if (Math.abs(shortestDelta(this._skyView.yawDeg, r.az)) > this._skyView.fovXDeg * 0.65) continue;
      } else if (r.isSky3D) {
        continue;
      }
      const rx = snap(r.x);
      const ry = snap(r.y);
      const s = r.scale ?? 1;

      if (r.inApexHang) {
        // Brief suspenseful apex fuse sparkle right before the massive burst!
        const flicker = Math.floor(this._elapsed * (this._reducedMotion ? 10 : 28)) % 3;
        const glowColor = flicker === 0 ? '#ffffff' : flicker === 1 ? '#ffe600' : r.palette.light;
        ctx.fillStyle = r.palette.main;
        ctx.fillRect(rx - PX, ry, PX * 3, PX);
        ctx.fillRect(rx, ry - PX, PX, PX * 3);
        ctx.fillStyle = glowColor;
        ctx.fillRect(rx, ry, flicker === 0 ? PX * 2 : PX, flicker === 0 ? PX * 2 : PX);
        if (flicker === 1 && s >= 2.0) {
          ctx.fillStyle = '#ffe600';
          ctx.fillRect(rx - PX, ry - PX, PX, PX);
          ctx.fillRect(rx + PX * 2, ry + PX * 2, PX, PX);
        }
        continue;
      }

      if (s >= 1.9) {
        // Big glowing charged rocket head + cross flare
        ctx.fillStyle = r.palette.main;
        ctx.fillRect(rx - PX, ry, PX * 4, PX * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx, ry, PX * 2, PX * 2);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(rx, ry + PX * 2, PX * 2, PX);
        ctx.fillStyle = '#ff7a00';
        ctx.fillRect(rx, ry + PX * 3, PX, PX);
      } else if (s >= 1.35) {
        // Beefier charged rocket head
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx, ry, PX * 2, PX * 2);
        ctx.fillStyle = r.palette.main;
        ctx.fillRect(rx, ry + PX * 2, PX * 2, PX);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx, ry, PX, PX);
        ctx.fillStyle = r.palette.main;
        ctx.fillRect(rx, ry + PX, PX, PX);
      }
    }
  }

  _renderParticles(ctx, inSky3D = false) {
    for (const p of this._particles) {
      if (inSky3D) {
        if (!p.isSky3D) continue;
        if (Math.abs(shortestDelta(this._skyView.yawDeg, p.az)) > this._skyView.fovXDeg * 0.65) continue;
        if (p.x < -PX * 4 || p.x > this._width + PX * 4 || p.y < -PX * 4 || p.y > this._height + PX * 4) continue;
      } else if (p.isSky3D) {
        continue;
      }
      const progress = p.age / p.life;

      // Retro arcade blink-out in the final 35% of life
      if (p.twinkle && progress > 0.65) {
        const blinkTick = Math.floor(p.age * 22);
        if (blinkTick % 2 === 0) continue;
      }

      // Color phase: brief bright white spark -> primary neon -> shaded ember
      let fill;
      if (p.isSmoke) {
        fill = progress < 0.3 ? p.light : progress < 0.7 ? p.color : p.dark;
      } else if (p.isGlyph) {
        // Glittering shimmer on "6" & "7" glyph pixels
        const shimmer = Math.floor(p.age * 14 + p.x * 0.1) % 7 === 0;
        fill = progress < 0.08 || shimmer ? p.light : progress > 0.8 ? p.dark : p.color;
      } else {
        fill = progress < 0.1 ? p.light : progress > 0.76 ? p.dark : p.color;
      }

      const gx = snap(p.x);
      const gy = snap(p.y);

      // Stepped pixel trail behind moving sparks
      if (p.trail && progress < 0.78) {
        const px = snap(p.prevX);
        const py = snap(p.prevY);
        if (px !== gx || py !== gy) {
          ctx.fillStyle = p.dark;
          ctx.fillRect(px, py, PX, PX);
          if (p.longTrail) {
            const px2 = snap(p.prevX - p.vx * 0.025);
            const py2 = snap(p.prevY - p.vy * 0.025);
            ctx.fillRect(px2, py2, PX, PX);
          }
        }
      }

      ctx.fillStyle = fill;
      let dim = PX;
      if (p.size >= 3 && progress < 0.45) {
        dim = PX * 3;
      } else if (p.size >= 2 && progress < 0.58) {
        dim = PX * 2;
      }
      ctx.fillRect(gx, gy, dim, dim);
    }
  }

  _renderSkyline(ctx) {
    const hasFlashes = this._flashes.length > 0;
    const lightShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.6);
    const groundRow = this._getTownGroundRow();
    const groundY = groundRow * PX;
    const isCompact = this._height <= 500;

    // 1. Rising cozy chimney smoke puffs (behind rooftops)
    for (const pf of this._townChimneyPuffs) {
      const u = pf.age / pf.life;
      if (u > 0.72 && Math.floor(pf.age * 10) % 2 === 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, (1 - u) * 0.55);
      ctx.fillStyle = u < 0.35 ? '#eef7ff' : '#9aaed8';
      ctx.fillRect(snap(pf.x), snap(pf.y), u > 0.4 ? PX * 3 : PX * 2, u > 0.4 ? PX * 2 : PX);
      ctx.restore();
    }

    // 2. Festive buildings with snow-covered roofs, icicles, chimneys, wreaths, shopfronts & string lights
    for (const b of this._buildings) {
      const bx = b.gx * PX;
      const by = b.gy * PX;
      const bw = b.gw * PX;
      const bh = b.gh * PX;

      // Building dark silhouette body with subtle vertical edge depth
      ctx.fillStyle = '#0a0820';
      ctx.fillRect(bx, by, bw, bh);
      if (bw >= PX * 4) {
        ctx.fillStyle = '#17133d';
        ctx.fillRect(bx, by, PX, bh);
        ctx.fillStyle = '#060414';
        ctx.fillRect(bx + bw - PX, by, PX, bh);
      }

      // Optional mid-facade horizontal stone cornice ledge with light snow dusting
      if (b.hasLedge) {
        const ledgeY = by + Math.floor(b.gh * 0.52) * PX;
        ctx.fillStyle = '#1c1747';
        ctx.fillRect(bx, ledgeY, bw, PX);
        ctx.fillStyle = '#b9dcff';
        ctx.fillRect(bx, ledgeY - PX, bw, Math.max(2, Math.floor(PX * 0.5)));
      }

      // Stepped art-deco crown + snow cap
      if (b.steppedCrown) {
        const inset = b.gw >= 11 ? 3 : 2;
        const cx = (b.gx + inset) * PX;
        const cw = Math.max(PX * 3, (b.gw - inset * 2) * PX);
        ctx.fillStyle = '#0f0c2b';
        ctx.fillRect(cx, (b.gy - 3) * PX, cw, 3 * PX);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, (b.gy - 4) * PX, cw, PX);
        ctx.fillStyle = '#b9dcff';
        ctx.fillRect(cx, (b.gy - 3) * PX, cw, PX);
      }

      // Cozy festive 3-wide brick chimney with mortar accent & snow rim
      if (b.chimney) {
        const chx = b.chimney.gx * PX;
        const chy = (b.gy - b.chimney.h) * PX;
        ctx.fillStyle = '#7a2335';
        ctx.fillRect(chx, chy, PX * 3, b.chimney.h * PX);
        ctx.fillStyle = '#521523';
        ctx.fillRect(chx + PX * 2, chy, PX, b.chimney.h * PX);
        ctx.fillRect(chx, chy + PX, PX * 2, Math.max(1, Math.floor(PX * 0.35)));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(chx - PX * 0.5, chy - PX, PX * 4, PX);
      }

      // Detailed rooftop water tower silhouette + iron bands + sloped snow lid
      if (b.waterTower) {
        const wx = b.waterTower.gx * PX;
        ctx.fillStyle = '#181442';
        ctx.fillRect(wx, (b.gy - 6) * PX, 5 * PX, 3 * PX);
        ctx.fillStyle = '#2c256e';
        ctx.fillRect(wx, (b.gy - 5) * PX, 5 * PX, PX);
        ctx.fillRect(wx + PX, (b.gy - 3) * PX, PX, 3 * PX);
        ctx.fillRect(wx + 3 * PX, (b.gy - 3) * PX, PX, 3 * PX);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(wx, (b.gy - 7) * PX, 5 * PX, PX);
        ctx.fillRect(wx + PX, (b.gy - 8) * PX, 3 * PX, PX);
      }

      // Radio antenna + cross-brace + blinking festive beacon pixel
      if (b.antenna) {
        const ax = b.antenna.gx * PX;
        const ay = (b.gy - b.antenna.height) * PX;
        ctx.fillStyle = '#1b1642';
        ctx.fillRect(ax, ay, PX, b.antenna.height * PX);
        ctx.fillRect(ax - PX, ay + PX * 2, PX * 3, PX);
        const beaconLit = Math.sin(this._elapsed * 3.0 + b.antenna.blinkPhase) > 0;
        ctx.fillStyle = beaconLit ? '#ff3b7f' : '#5e1635';
        ctx.fillRect(ax, ay - PX, PX, PX);
        if (beaconLit) {
          ctx.fillStyle = '#ffe6f0';
          ctx.fillRect(ax - PX, ay - PX, PX, Math.max(2, PX * 0.5));
          ctx.fillRect(ax + PX, ay - PX, PX, Math.max(2, PX * 0.5));
        }
      }

      // Dynamic sky-flash reflection beneath snowcap
      let rimColor = '#1c1747';
      if (hasFlashes) {
        const bCenterX = bx + bw * 0.5;
        let bestFlash = null;
        let bestDist = Infinity;
        for (const f of this._flashes) {
          const dist = Math.abs(f.x - bCenterX);
          if (dist < bestDist && dist < this._width * 0.38) {
            bestDist = dist;
            bestFlash = f;
          }
        }
        if (bestFlash) {
          const strength = 1 - bestFlash.age / bestFlash.life;
          if (strength > 0.25) {
            rimColor = strength > 0.65 && !this._reducedMotion ? bestFlash.light : bestFlash.color;
          }
        }
      }

      // Snow-covered roof drift + shadow lip + icicles (with golden weather sheen)
      const goldenSheen = this._weather === 'golden';
      ctx.fillStyle = goldenSheen && (b.gx + lightShift) % 3 === 0 ? '#fff7a8' : '#ffffff';
      ctx.fillRect(bx, by - PX, bw, PX);
      ctx.fillStyle = goldenSheen ? '#ffe66d' : '#b9dcff';
      ctx.fillRect(bx, by, bw, PX);
      ctx.fillStyle = rimColor;
      ctx.fillRect(bx, by + PX, bw, PX);

      // Icicles hanging under eaves
      ctx.fillStyle = '#b5feff';
      for (const ic of b.icicles) {
        ctx.fillRect(ic.gx * PX, by + PX, PX, ic.len * PX);
      }

      // Gentle twinkling holiday string lights along roofline
      for (let lx = b.gx; lx < b.gx + b.gw; lx += 2) {
        const cIdx = (lx + b.lightsOffset + lightShift) % HOLIDAY_LIGHT_COLORS.length;
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[cIdx];
        ctx.fillRect(lx * PX, by + PX, PX, PX);
      }

      // 2x2 framed holiday pixel windows with sill & crisp mullion accent
      for (const win of b.windows) {
        const wx = win.gx * PX;
        const wy = win.gy * PX;
        // Dark recess / frame + window sill
        ctx.fillStyle = '#181442';
        ctx.fillRect(wx - 1, wy - 1, PX * 2 + 2, PX * 2 + 2);
        ctx.fillStyle = '#2d266b';
        ctx.fillRect(wx - 2, wy + PX * 2, PX * 2 + 4, 3);
        if (!win.lit) {
          ctx.fillStyle = '#120e33';
          ctx.fillRect(wx, wy, PX * 2, PX * 2);
          continue;
        }
        ctx.fillStyle = win.color;
        ctx.fillRect(wx, wy, PX * 2, PX * 2);
        // Subtle warm pane highlight along top edge
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.4;
        ctx.fillRect(wx, wy, PX * 2, 2);
        ctx.globalAlpha = 1;
        // Optional crisp cross mullion divider
        if (win.mullion) {
          ctx.fillStyle = '#151038';
          ctx.fillRect(wx + PX - 1, wy, 2, PX * 2);
          ctx.fillRect(wx, wy + PX - 1, PX * 2, 2);
        }
      }

      // Larger 5x5 evergreen holly wreath with red bow & berries
      if (b.wreath) {
        const wx = b.wreath.gx * PX;
        const wy = b.wreath.gy * PX;
        ctx.fillStyle = '#0f6e33';
        ctx.fillRect(wx + PX, wy, PX * 3, PX);
        ctx.fillRect(wx, wy + PX, PX * 5, PX * 3);
        ctx.fillRect(wx + PX, wy + PX * 4, PX * 3, PX);
        // Bright pine highlights
        ctx.fillStyle = '#28c75e';
        ctx.fillRect(wx + PX, wy, PX * 2, PX);
        ctx.fillRect(wx, wy + PX, PX, PX * 2);
        ctx.fillRect(wx + PX * 3, wy + PX * 2, PX, PX);
        // Dark hollow center
        ctx.fillStyle = '#0a0820';
        ctx.fillRect(wx + PX * 2, wy + PX * 2, PX, PX);
        // Golden/red berry accents & crimson bow
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(wx + PX, wy + PX, PX, PX);
        ctx.fillRect(wx + PX * 3, wy + PX, PX, PX);
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(wx + PX, wy + PX * 3, PX, PX);
        ctx.fillRect(wx + PX * 3, wy + PX * 3, PX, PX);
        ctx.fillRect(wx + PX * 2, wy + PX * 4, PX, PX);
      }

      // Festive ground-floor shopfront awning + glowing display window + door
      if (b.awning) {
        const sx = bx + PX;
        const sw = Math.max(PX * 8, bw - PX * 2);
        const awningY = groundY - PX * 6;
        // Warm glowing storefront interior
        ctx.fillStyle = '#241438';
        ctx.fillRect(sx, awningY + PX * 2, sw, PX * 4);
        const winW = Math.max(PX * 4, sw - PX * 5);
        ctx.fillStyle = '#ffbb22';
        ctx.fillRect(sx + PX, awningY + PX * 2, winW, PX * 3);
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(sx + PX, awningY + PX * 2, winW, PX * 2);
        // Tiny colorful gift silhouettes in shop window
        ctx.fillStyle = '#ff3b7f';
        ctx.fillRect(sx + PX * 2, awningY + PX * 3 + 2, PX, PX + 2);
        if (winW >= PX * 5) {
          ctx.fillStyle = '#00b8cc';
          ctx.fillRect(sx + PX * 4, awningY + PX * 4, PX, PX);
        }
        // Recessed wooden doorway
        const dx = sx + sw - PX * 3;
        ctx.fillStyle = '#5e2918';
        ctx.fillRect(dx, awningY + PX * 2, PX * 2, PX * 4);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(dx + PX, awningY + PX * 4, 2, 2);
        // Striped awning canopy + snow cap
        const cols = Math.floor(sw / PX);
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = c % 2 === 0 ? b.awning.stripeColor : '#ffffff';
          ctx.fillRect(sx + c * PX, awningY, PX, PX * 2);
        }
        ctx.fillStyle = '#e6f6ff';
        ctx.fillRect(sx, awningY - Math.max(2, Math.floor(PX * 0.5)), sw, Math.max(2, Math.floor(PX * 0.5)));
      } else if (b.door) {
        // Cozy arched wooden doorway with warm glow & snow step
        const dx = b.door.gx * PX;
        ctx.fillStyle = '#5e2918';
        ctx.fillRect(dx - 2, groundY - PX * 5, PX * 3 + 4, PX * 5);
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(dx, groundY - PX * 4, PX * 3 - 2, PX * 2);
        ctx.fillStyle = '#7a3720';
        ctx.fillRect(dx, groundY - PX * 2, PX * 3 - 2, PX * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(dx - PX, groundY - PX, PX * 5, PX);
      }

      // Larger 5x6 glowing indoor parlor tree silhouette on wide ground floors
      if (b.miniTree) {
        const mx = b.miniTree.gx * PX;
        const my = b.miniTree.gy * PX;
        ctx.fillStyle = '#2d266b';
        ctx.fillRect(mx - 2, my - 2, PX * 5 + 4, PX * 6 + 4);
        ctx.fillStyle = '#ffbb22';
        ctx.fillRect(mx, my, PX * 5, PX * 6);
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(mx, my, PX * 5, PX * 4);
        // Pine tree silhouette inside glowing window
        ctx.fillStyle = '#0f6e33';
        ctx.fillRect(mx + PX * 2, my + PX, PX, PX);
        ctx.fillRect(mx + PX, my + PX * 2, PX * 3, PX);
        ctx.fillRect(mx + PX * 0.5, my + PX * 3, PX * 4, PX);
        ctx.fillRect(mx, my + PX * 4, PX * 5, PX);
        ctx.fillStyle = '#5e2918';
        ctx.fillRect(mx + PX * 2, my + PX * 5, PX, PX);
        // Star + tiny ornaments
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(mx + PX * 2, my, PX, PX);
        ctx.fillStyle = '#ff3b7f';
        ctx.fillRect(mx + PX, my + PX * 3, PX, PX);
        ctx.fillStyle = '#00f5ff';
        ctx.fillRect(mx + PX * 3, my + PX * 4, PX, PX);
      }
    }

    // 3. Catenary festive garland swags between neighboring buildings
    for (const swag of this._garlandSwags) {
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const sx = snap(swag.x0 + (swag.x1 - swag.x0) * u);
        const sag = 4 * u * (1 - u) * swag.sag;
        const sy = snap(swag.y0 + (swag.y1 - swag.y0) * u + sag);
        ctx.fillStyle =
          i % 2 === 0
            ? '#1b3b2e'
            : HOLIDAY_LIGHT_COLORS[
                (Math.floor(i + lightShift + swag.phase) % HOLIDAY_LIGHT_COLORS.length +
                  HOLIDAY_LIGHT_COLORS.length) %
                  HOLIDAY_LIGHT_COLORS.length
              ];
        ctx.fillRect(sx, sy, PX, PX);
      }
    }

    // 4. Layered Snowy Town Plaza cobblestone ground strip flush to bottom edge
    const goldenPlaza = this._weather === 'golden';
    const plazaH = Math.max(PX * 3, this._height - groundY);
    ctx.fillStyle = goldenPlaza ? '#fff7d4' : '#ffffff';
    ctx.fillRect(0, groundY, this._width, PX);
    ctx.fillStyle = goldenPlaza ? '#ffe66d' : '#dceeff';
    ctx.fillRect(0, groundY + PX, this._width, PX);
    ctx.fillStyle = '#a9d0f5';
    ctx.fillRect(0, groundY + PX * 2, this._width, Math.max(PX, plazaH - PX * 2));
    // Lower darker curb shadow edge
    if (plazaH >= PX * 4) {
      ctx.fillStyle = '#6a96c9';
      ctx.fillRect(0, groundY + PX * 3, this._width, plazaH - PX * 3);
      ctx.fillStyle = '#8fbce8';
      ctx.fillRect(0, groundY + PX * 2, this._width, PX);
    }
    // Staggered ice-blue cobblestone joints
    ctx.fillStyle = '#8fbce8';
    for (let sx = 0; sx < this._width; sx += PX * 6) {
      ctx.fillRect(sx, groundY + PX * 2, PX, PX);
      if (plazaH >= PX * 4) {
        ctx.fillStyle = '#7ea8d8';
        ctx.fillRect(sx + PX * 3, groundY + PX * 3, PX * 2, PX);
        ctx.fillStyle = '#8fbce8';
      }
    }
    // Subtle festive snow sparkle dots
    for (let sx = 0; sx < this._width; sx += PX * 7) {
      const lit = (sx / PX + lightShift) % 3 === 0;
      ctx.fillStyle = goldenPlaza ? (lit ? '#ffffff' : '#ffe600') : lit ? '#ffffff' : '#b5feff';
      ctx.fillRect(sx, groundY + PX, PX * 2, Math.max(2, Math.floor(PX * 0.5)));
    }

    // 4b. Holiday Express Steam Train chugging across the town behind the front plaza landmarks!
    if (this._townUpgrades.pixelTrain) {
      this._renderPixelTrain(ctx, groundY);
    }

    // 4c. Steam puffs for Cocoa Stand, Winter Market Gazebo, Toy Workshop & Holiday Express Train
    for (const sp of this._plazaSteamPuffs) {
      const u = sp.age / sp.life;
      if (u > 0.72 && Math.floor(sp.age * 10) % 2 === 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0.14, (1 - u) * 0.65);
      ctx.fillStyle = sp.color || '#eef7ff';
      ctx.fillRect(snap(sp.x), snap(sp.y), u > 0.45 ? PX * 3 : PX * 2, u > 0.45 ? PX * 2 : PX);
      ctx.restore();
    }

    // 4d. Decorated Plaza Evergreen Pines on wide/ultrawide wings
    for (const pine of this._plazaPines) {
      this._renderPlazaPine(ctx, pine, groundY);
    }

    // 5. Cozy ornate glowing pixel streetlamps
    for (const lx of this._streetlamps) {
      this._drawStreetlamp(ctx, lx, groundY, isCompact);
    }

    // 6. Major Town Landmarks, Ultrawide Wing Districts & Unlocked Plaza Upgrades
    for (const p of this._townProps) {
      if (p.type === 'banner') {
        this._renderBannerArch(ctx, p, groundY);
      } else if (p.type === 'tree') {
        this._renderChristmasTreeLandmark(ctx, p, groundY);
      } else if (p.type === 'bell') {
        this._renderTownClockTower(ctx, p, groundY);
      } else if (p.type === 'market_gazebo') {
        this._renderMarketGazebo(ctx, p, groundY);
      } else if (p.type === 'toy_workshop') {
        this._renderToyWorkshop(ctx, p, groundY);
      } else if (p.type === 'cocoa_stand') {
        this._renderCocoaStand(ctx, p, groundY);
      } else if (p.type === 'ice_rink') {
        this._renderIceRink(ctx, p, groundY);
      }
    }

    // 6b. Interactive stepped 8-bit Snowbanks along the snowy plaza
    this._renderSnowDriftsFlat(ctx, groundY);

    // 7. Cute 8-bit Town Snowmen & Player-Built Snowmen
    for (const sm of this._snowmen) {
      this._renderSnowman(ctx, sm, groundY);
    }
    for (const sm of this._builtSnowmen) {
      this._renderSnowman(ctx, sm, groundY);
    }

    // 8. Animated Festive Villagers & Carolers
    this._renderVillagers(ctx, groundY);

    // 9. Flying parabolic snowballs
    this._renderSnowballs(ctx);

    // 10. Floating pixel music notes & crisp MICRO_FONT town popups
    this._renderTownEffects(ctx);

    // 11. Readable white 8-bit villager speech bubbles (top-most over town props)
    const bubbleOffset = PX * (isCompact ? 10 : 12);
    for (const v of this._villagers) {
      if (!v.bubble) continue;
      this._renderVillagerSpeechBubble(
        ctx,
        snap(v.x) + PX * 0.5,
        snap(groundY - (v.jumpY || 0)) - bubbleOffset,
        v.bubble
      );
    }
  }

  _renderSnowDriftsFlat(ctx, groundY) {
    if (!this._snowDriftCols || this._snowDriftCols.length === 0) return;
    const len = this._snowDriftCols.length;
    const isGolden = this._weather === 'golden';
    const lightShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.6);

    for (let c = 0; c < len; c++) {
      const val = this._snowDriftCols[c] || 0;
      if (val < 0.45) continue;
      const hCells = Math.max(1, Math.min(7, Math.round(val)));
      const x = c * PX;
      const topY = groundY - hCells * PX;

      // Base icy shadow layer
      if (hCells >= 3) {
        ctx.fillStyle = isGolden ? '#d9a938' : '#8db4e8';
        ctx.fillRect(x, groundY - (hCells - 2) * PX, PX, (hCells - 2) * PX);
      }
      // Midtone snow layer
      if (hCells >= 2) {
        ctx.fillStyle = isGolden ? '#ffe66d' : '#cde9ff';
        ctx.fillRect(x, topY + PX, PX, Math.min(2, hCells - 1) * PX);
      }
      // Bright crisp top snow cap (with golden sparkle shimmer in golden weather)
      ctx.fillStyle = isGolden && (c + lightShift) % 4 === 0 ? '#fff7d4' : '#ffffff';
      ctx.fillRect(x, topY, PX, PX);
    }
  }

  _renderPlazaPine(ctx, pine, groundY) {
    const cx = snap(pine.x);
    const hCells = pine.hCells || 16;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.8 + pine.phase);

    // Shadow & sturdy trunk
    ctx.fillStyle = 'rgba(16, 22, 62, 0.34)';
    ctx.fillRect(cx - PX * 4, groundY, PX * 8, PX);
    ctx.fillStyle = '#592e12';
    ctx.fillRect(cx - PX, groundY - PX * 3, PX * 2, PX * 3);

    // 4 layered snow-tipped pine tiers
    const tiers = 4;
    const usableH = Math.max(8, hCells - 3);
    for (let i = 0; i < tiers; i++) {
      const y0 = 3 + Math.floor((i * usableH) / tiers);
      const y1 = 3 + Math.floor(((i + 1) * usableH) / tiers);
      const tierH = Math.max(2, y1 - y0 + (i < tiers - 1 ? 1 : 0));
      const halfCols = Math.max(1, 5 - i);
      const tx = cx - halfCols * PX;
      const ty = groundY - (y0 + tierH) * PX;
      const wPx = halfCols * 2 * PX;

      ctx.fillStyle = '#083b1b';
      ctx.fillRect(tx, ty, wPx, tierH * PX);
      ctx.fillStyle = '#0f6e33';
      ctx.fillRect(tx + PX, ty, Math.max(PX, wPx - PX * 2), Math.max(PX, (tierH - 1) * PX));
      ctx.fillStyle = '#24b856';
      ctx.fillRect(tx + PX, ty, Math.max(PX, wPx - PX * 2), PX);
      // Snow tips
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx, ty + (tierH - 1) * PX, PX, PX);
      ctx.fillRect(tx + wPx - PX, ty + (tierH - 1) * PX, PX, PX);
      // Twinkling ornament
      if (halfCols >= 2) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(i * 2 + shift) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(cx + (i % 2 === 0 ? -PX : PX), ty + PX, PX, PX);
      }
    }
    // Tiny golden star topper
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - Math.floor(PX * 0.5), groundY - (hCells + 1) * PX, PX, PX);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - Math.floor(PX * 0.5), groundY - (hCells + 2) * PX, PX, PX);
  }

  _renderMarketGazebo(ctx, prop, groundY) {
    const bx = snap(prop.x);
    const bw = snap(prop.w);
    const bh = snap(prop.h);
    const cx = snap(prop.cx);
    const topY = groundY - bh;
    const glowing = this._elapsed < this._landmarkGlowUntil.market;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 4 : 1.8));

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.36)';
    ctx.fillRect(bx - PX, groundY, bw + PX * 2, PX);

    // Cozy warm glowing gazebo interior & counter
    const roofH = PX * 8;
    const bodyTop = topY + roofH;
    const bodyH = groundY - bodyTop;
    ctx.fillStyle = '#3b1814';
    ctx.fillRect(bx + PX * 2, bodyTop, bw - PX * 4, bodyH);
    ctx.fillStyle = glowing ? '#fff7a8' : '#ffe66d';
    ctx.fillRect(bx + PX * 4, bodyTop + PX * 2, bw - PX * 8, Math.max(PX * 5, bodyH - PX * 8));

    // Timber side posts & candy-cane trim accents
    ctx.fillStyle = '#6e3d19';
    ctx.fillRect(bx + PX * 2, bodyTop, PX * 2, bodyH);
    ctx.fillRect(bx + bw - PX * 4, bodyTop, PX * 2, bodyH);
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(bx + PX * 2, groundY - PX * 6, bw - PX * 4, PX * 6);
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(bx + PX, groundY - PX * 6, bw - PX * 2, PX);

    // Steaming cocoa barrels & festive mugs along the counter
    for (const ox of [-7, 0, 6]) {
      const mx = cx + ox * PX;
      ctx.fillStyle = '#7a3720';
      ctx.fillRect(mx - PX, groundY - PX * 9, PX * 3, PX * 3);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(mx - PX, groundY - PX * 8, PX * 3, Math.max(2, PX * 0.5));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx, groundY - PX * 10 - (shift % 2) * 2, PX, PX);
    }

    // Gift crates stacked near counter base
    ctx.fillStyle = '#ff3b7f';
    ctx.fillRect(bx + PX * 4, groundY - PX * 3, PX * 3, PX * 3);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(bx + PX * 5, groundY - PX * 3, PX, PX * 3);
    ctx.fillStyle = '#00f5ff';
    ctx.fillRect(bx + bw - PX * 8, groundY - PX * 4, PX * 4, PX * 4);
    ctx.fillStyle = '#ff3b7f';
    ctx.fillRect(bx + bw - PX * 6, groundY - PX * 4, PX, PX * 4);

    // Pitched red-and-white striped Winter Market Gazebo roof + thick snow cap
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const inset = t * PX * 2;
      const rx = bx + inset;
      const rw = Math.max(PX * 6, bw - inset * 2);
      const ry = bodyTop - (t + 1) * PX * 2;
      const cols = Math.floor(rw / PX);
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (c + t) % 2 === 0 ? '#ff2e55' : '#ffffff';
        ctx.fillRect(rx + c * PX, ry, PX, PX * 2);
      }
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(rx, ry, rw, PX);
    }
    // Golden lantern finial on roof peak
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - PX, topY - PX * 2, PX * 2, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - Math.floor(PX * 0.5), topY - PX * 3, PX, PX);

    // Warm string lights draped under gazebo eaves
    for (let lx = bx + PX; lx < bx + bw - PX; lx += PX * 2) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(Math.floor(lx / PX) + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(lx, bodyTop, PX, PX);
    }

    // Crisp "MARKET" signboard on frieze
    this._drawMicroText(ctx, 'COCOA', cx, bodyTop + PX * 2, 2, glowing ? '#ffffff' : '#ff2e55', false);
  }

  _renderToyWorkshop(ctx, prop, groundY) {
    const bx = snap(prop.x);
    const bw = snap(prop.w);
    const bh = snap(prop.h);
    const cx = snap(prop.cx);
    const topY = groundY - bh;
    const glowing = this._elapsed < this._landmarkGlowUntil.lighthouse;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 4.5 : 1.8));

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.36)';
    ctx.fillRect(bx - PX, groundY, bw + PX * 2, PX);

    // Smoking brick chimney on right roof slope
    ctx.fillStyle = '#5e1628';
    ctx.fillRect(bx + bw - PX * 8, topY - PX * 2, PX * 3, PX * 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + bw - PX * 8.5, topY - PX * 3, PX * 4, PX);

    // Cozy crimson timber workshop cottage walls
    const roofH = PX * 9;
    const bodyTop = topY + roofH;
    const bodyH = groundY - bodyTop;
    ctx.fillStyle = '#7a2335';
    ctx.fillRect(bx + PX * 2, bodyTop, bw - PX * 4, bodyH);
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(bx + PX * 3, bodyTop, bw - PX * 6, bodyH - PX);

    // Twin candy-cane corner pillars framing the workshop
    for (const px of [bx + PX, bx + bw - PX * 3]) {
      for (let py = bodyTop; py < groundY; py += PX) {
        const stripe = Math.floor((py - bodyTop) / PX) % 2 === 0;
        ctx.fillStyle = stripe ? '#ff2e55' : '#ffffff';
        ctx.fillRect(px, py, PX * 2, PX);
      }
    }

    // Glowing multi-pane holiday workshop windows with toy silhouettes
    const winW = PX * 6;
    const winH = PX * 6;
    const winY = groundY - PX * 12;
    for (const wx of [bx + PX * 4, bx + bw - PX * 10]) {
      ctx.fillStyle = '#241438';
      ctx.fillRect(wx - 2, winY - 2, winW + 4, winH + 4);
      ctx.fillStyle = glowing ? '#fff7a8' : '#ffe66d';
      ctx.fillRect(wx, winY, winW, winH);
      // Toy box & miniature pine silhouette inside window
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(wx + PX, winY + PX * 3, PX * 2, PX * 2);
      ctx.fillStyle = '#00b8cc';
      ctx.fillRect(wx + PX * 3.5, winY + PX * 4, PX * 2, PX * 2);
      // Crisp window cross mullions & snowy sill
      ctx.fillStyle = '#5e2918';
      ctx.fillRect(wx + winW * 0.5 - 1, winY, 2, winH);
      ctx.fillRect(wx, winY + winH * 0.5 - 1, winW, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wx - PX * 0.5, winY + winH, winW + PX, PX);
    }

    // Festive emerald workshop doorway + wreath + golden knob
    const doorW = PX * 5;
    const doorH = PX * 9;
    ctx.fillStyle = '#0f6e33';
    ctx.fillRect(cx - doorW * 0.5, groundY - doorH, doorW, doorH);
    ctx.fillStyle = '#28c75e';
    ctx.fillRect(cx - doorW * 0.5 + PX, groundY - doorH + PX, doorW - PX * 2, doorH - PX * 2);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx + PX, groundY - PX * 4, PX, PX);
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(cx - PX * 0.5, groundY - PX * 7, PX, PX);

    // Steep snow-laden emerald workshop gable roof
    for (let t = 0; t < 4; t++) {
      const inset = t * PX * 2.5;
      const rx = bx + inset;
      const rw = Math.max(PX * 6, bw - inset * 2);
      const ry = bodyTop - (t + 1) * PX * 2;
      ctx.fillStyle = '#0f6e33';
      ctx.fillRect(rx, ry, rw, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx, ry, rw, PX);
    }

    // Glowing North Pole beacon sign & star finial on roof peak
    const beaconCol = shift % 2 === 0 ? '#ffe600' : '#00f5ff';
    ctx.fillStyle = '#120a33';
    ctx.fillRect(cx - PX * 7, bodyTop - PX * 5, PX * 14, PX * 4);
    ctx.fillStyle = beaconCol;
    ctx.fillRect(cx - PX * 7, bodyTop - PX * 5, PX * 14, PX * 0.6);
    this._drawMicroText(ctx, 'TOYS', cx, bodyTop - PX * 4, 2, glowing ? '#ffffff' : '#ffe600', false);
    ctx.fillStyle = beaconCol;
    ctx.fillRect(cx - PX, topY - PX * 2, PX * 2, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - Math.floor(PX * 0.5), topY - PX * 3, PX, PX);

    // Chasing holiday lights along eaves
    for (let lx = bx + PX; lx < bx + bw - PX; lx += PX * 2) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(Math.floor(lx / PX) + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(lx, bodyTop, PX, PX);
    }
  }

  _renderAdventGiftBadge(ctx, cx, baseY, wPx, hPx) {
    const t = this._elapsed;
    const pulse = 0.2 + 0.16 * (Math.floor(t * (this._reducedMotion ? 2 : 5)) % 2 === 0 ? 1 : 0.25);
    const bounce = this._reducedMotion ? 0 : Math.round(Math.abs(Math.sin(t * 5.2)) * PX * 1.5);

    // Pulsing golden shimmer halo behind/over the gift pile
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(snap(cx - wPx * 0.55), snap(baseY - hPx), Math.round(wPx * 1.1), Math.round(hPx));
    ctx.restore();

    // Twinkling pixel sparkles around presents
    const sparkTick = Math.floor(t * 6);
    ctx.fillStyle = sparkTick % 2 === 0 ? '#ffffff' : '#ffe600';
    ctx.fillRect(snap(cx - wPx * 0.5), snap(baseY - hPx * 0.85), PX, PX);
    ctx.fillRect(snap(cx + wPx * 0.4), snap(baseY - hPx * 0.65), PX, PX);

    // Crisp bouncing pixel [!] gift badge above the presents
    const bx = snap(cx) - PX * 3;
    const by = snap(baseY - hPx - PX * 7) - bounce;
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(bx - 2, by - 2, PX * 6 + 4, PX * 6 + 4);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(bx, by, PX * 6, PX * 6);
    ctx.fillStyle = '#fff7a8';
    ctx.fillRect(bx, by, PX * 6, PX);
    // Bold dark '!' inside badge
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(bx + PX * 2.5, by + PX, PX, PX * 2.5);
    ctx.fillRect(bx + PX * 2.5, by + PX * 4, PX, PX);
  }

  _renderPixelTrain(ctx, groundY) {
    const x0 = snap(this._trainX);
    const boosted = this._elapsed < this._trainBoostUntil;
    const wheelShift = Math.floor(this._elapsed * (boosted ? 12 : 6)) % 2;
    const bulbShift = Math.floor(this._elapsed * (boosted ? 6 : 2.5));

    // Faint steel rail line right above the plaza curb
    ctx.fillStyle = '#4e5b88';
    ctx.fillRect(0, groundY - PX, this._width, Math.max(2, Math.floor(PX * 0.5)));

    // 3 Festive lit passenger / gift cars behind the steam engine
    const cars = [
      { ox: 0, w: 10, body: '#178a42', stripe: '#ffe600', isGift: true },
      { ox: 11, w: 10, body: '#9e112e', stripe: '#ffe600', isGift: false },
      { ox: 22, w: 10, body: '#25398c', stripe: '#00f5ff', isGift: false },
    ];
    for (let ci = 0; ci < cars.length; ci++) {
      const car = cars[ci];
      const cx = x0 + car.ox * PX;
      const cw = car.w * PX;
      const cy = groundY - PX * 7;
      // Coupling bar to next car
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(cx + cw, groundY - PX * 3, PX, PX);
      // Car roof + snow trim + holiday bulbs
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 2, cy - PX, cw + 4, PX);
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(ci + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(cx + PX, cy, PX, PX);
      ctx.fillRect(cx + cw - PX * 2, cy, PX, PX);
      // Main body
      ctx.fillStyle = car.body;
      ctx.fillRect(cx, cy, cw, PX * 5);
      ctx.fillStyle = car.stripe;
      ctx.fillRect(cx, cy + PX * 4, cw, PX);
      if (car.isGift) {
        // Piled colorful gift boxes on flatbed car
        ctx.fillStyle = '#ff3b7f';
        ctx.fillRect(cx + PX, cy - PX * 2, PX * 3, PX * 2);
        ctx.fillStyle = '#00f5ff';
        ctx.fillRect(cx + PX * 5, cy - PX * 3, PX * 4, PX * 3);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(cx + PX * 2, cy - PX * 2, PX, PX * 2);
        ctx.fillRect(cx + PX * 6.5, cy - PX * 3, PX, PX * 3);
      } else {
        // Warm illuminated passenger windows
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(cx + PX, cy + PX, PX * 2, PX * 2);
        ctx.fillRect(cx + PX * 4, cy + PX, PX * 2, PX * 2);
        ctx.fillRect(cx + PX * 7, cy + PX, PX * 2, PX * 2);
      }
      // Gold-rimmed spinning wheels
      for (const wx of [cx + PX * 1.5, cx + cw - PX * 3]) {
        ctx.fillStyle = '#140b2c';
        ctx.fillRect(wx, groundY - PX * 2, PX * 2, PX * 2);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(wx + (wheelShift ? PX : 0), groundY - PX * 2 + (wheelShift ? 0 : PX), PX, PX);
      }
    }

    // Crimson & Gold Steam Engine at front (ox = 33..45)
    const ex = x0 + 33 * PX;
    const ey = groundY - PX * 9;
    // Engineer cab
    ctx.fillStyle = '#c41f46';
    ctx.fillRect(ex, ey, PX * 5, PX * 7);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(ex + PX, ey + PX * 1.5, PX * 3, PX * 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex - PX, ey - PX, PX * 7, PX);
    // Boiler barrel + brass stripes
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(ex + PX * 5, groundY - PX * 6, PX * 7, PX * 4);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(ex + PX * 7, groundY - PX * 6, PX, PX * 4);
    ctx.fillRect(ex + PX * 10, groundY - PX * 6, PX, PX * 4);
    // Smokestack + gold rim
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(ex + PX * 9, groundY - PX * 9, PX * 2, PX * 3);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(ex + PX * 8.5, groundY - PX * 9, PX * 3, PX);
    // Cowcatcher wedge
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(ex + PX * 12, groundY - PX * 3, PX, PX * 2);
    ctx.fillRect(ex + PX * 13, groundY - PX * 2, PX, PX);
    // Bright headlamp glow beam
    ctx.fillStyle = '#fff7a8';
    ctx.fillRect(ex + PX * 12, groundY - PX * 5, PX, PX * 2);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(ex + PX * 13, groundY - PX * 6, PX * 8, PX * 4);
    ctx.restore();
    // Engine wheels
    for (const wx of [ex + PX, ex + PX * 5.5, ex + PX * 9.5]) {
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(wx, groundY - PX * 2, PX * 2, PX * 2);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(wx + (wheelShift ? PX : 0), groundY - PX * 2 + (wheelShift ? 0 : PX), PX, PX);
    }
  }

  _renderCocoaStand(ctx, prop, groundY) {
    const bx = snap(prop.x);
    const bw = snap(prop.w);
    const bh = snap(prop.h);
    const topY = groundY - bh;
    const boosted = this._elapsed < this._cocoaBoostUntil;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.34)';
    ctx.fillRect(bx - PX, groundY, bw + PX * 2, PX);

    // Cozy timber stall interior & counter
    ctx.fillStyle = '#5e2918';
    ctx.fillRect(bx + PX, topY + PX * 3, bw - PX * 2, bh - PX * 3);
    ctx.fillStyle = boosted ? '#fff7a8' : '#ffe66d';
    ctx.fillRect(bx + PX * 2, topY + PX * 4, bw - PX * 4, Math.max(PX * 3, bh - PX * 8));
    // Lower painted crimson stall base
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(bx + PX, groundY - PX * 4, bw - PX * 2, PX * 4);
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(bx, groundY - PX * 4, bw, PX);
    // Tiny steaming cocoa mugs lined on counter
    const mugCount = bw >= PX * 12 ? 3 : 2;
    for (let m = 0; m < mugCount; m++) {
      const mx = bx + PX * 3 + m * PX * 3;
      ctx.fillStyle = m % 2 === 0 ? '#ff3b7f' : '#00f5ff';
      ctx.fillRect(mx, groundY - PX * 5, PX * 1.5, PX * 1.2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx + 2, groundY - PX * 6 - ((Math.floor(this._elapsed * 5 + m) % 2) * 2), 2, 3);
    }
    // Red & white striped awning roof + snow cap + mini lights
    const stripeCols = Math.max(4, Math.floor(bw / PX));
    for (let c = 0; c < stripeCols; c++) {
      ctx.fillStyle = c % 2 === 0 ? '#ff2e55' : '#ffffff';
      ctx.fillRect(bx + c * PX, topY + PX, PX, PX * 2);
      if (c % 2 === 0) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(c + Math.floor(this._elapsed * 2.4)) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(bx + c * PX, topY + PX * 3, PX, Math.max(2, Math.floor(PX * 0.6)));
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, topY, bw, PX);
  }

  _renderIceRink(ctx, prop, groundY) {
    const rx = snap(prop.x);
    const rw = snap(prop.w);
    const boosted = this._elapsed < this._rinkSpinUntil;

    // Shimmering icy-cyan pixel skating patch along the snowy plaza
    ctx.fillStyle = '#b9dcff';
    ctx.fillRect(rx - PX, groundY - PX, rw + PX * 2, PX * 5);
    ctx.fillStyle = '#5eeeff';
    ctx.fillRect(rx, groundY, rw, PX * 3);
    ctx.fillStyle = '#b5feff';
    ctx.fillRect(rx + PX, groundY + PX, rw - PX * 2, PX);
    // Crisp moving ice glint highlights
    const glintX = rx + ((Math.floor(this._elapsed * 22) % Math.max(PX * 4, rw - PX * 4)));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(snap(glintX), groundY, PX * 3, PX);
    ctx.fillRect(rx + PX * 2, groundY + PX * 2, PX * 2, Math.max(2, Math.floor(PX * 0.5)));

    // Cute tiny wooden side posts with festive fairy bulbs
    for (const px of [rx - PX, rx + rw]) {
      ctx.fillStyle = '#6e3d19';
      ctx.fillRect(px, groundY - PX * 4, PX, PX * 4);
      ctx.fillStyle = boosted ? '#ffe600' : '#ff3b7f';
      ctx.fillRect(px, groundY - PX * 5, PX, PX);
    }

    // 2 tiny animated pixel skaters gliding & twirling!
    const skaters = [
      { coat: '#ff3b7f', scarf: '#ffe600', phase: 0, speed: boosted ? 4.8 : 1.7 },
      { coat: '#c85cff', scarf: '#39ff14', phase: Math.PI, speed: boosted ? 5.2 : 1.9 },
    ];
    for (let i = 0; i < skaters.length; i++) {
      const sk = skaters[i];
      const u = Math.sin(this._elapsed * sk.speed + sk.phase);
      const sx = snap(rx + rw * 0.5 + u * (rw * 0.34));
      const spinHop = boosted && !this._reducedMotion ? Math.round(Math.abs(Math.sin(this._elapsed * 12 + i)) * PX * 3) : 0;
      const sy = groundY - spinHop;
      // Ice skate blades
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(sx - PX, sy, PX, Math.max(2, PX * 0.6));
      ctx.fillRect(sx + PX, sy, PX, Math.max(2, PX * 0.6));
      // Body & head
      ctx.fillStyle = sk.coat;
      ctx.fillRect(sx - PX, sy - PX * 3, PX * 2.5, PX * 3);
      ctx.fillStyle = sk.scarf;
      ctx.fillRect(sx - PX, sy - PX * 3.5, PX * 2.5, Math.max(2, PX * 0.6));
      ctx.fillStyle = '#ffcca8';
      ctx.fillRect(sx - PX * 0.5, sy - PX * 5, PX * 2, PX * 1.8);
      // Twirl sparkle star when rink is tapped
      if (boosted && Math.floor(this._elapsed * 14 + i) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + PX * 1.5, sy - PX * 5.5, PX, PX);
      }
    }
  }

  _drawStreetlamp(ctx, lx, groundY, isCompact = false) {
    const x = snap(lx);
    const postH = (isCompact ? 11 : 15) * PX;
    const topY = groundY - postH;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.34)';
    ctx.fillRect(x - PX * 2, groundY, PX * 6, PX);

    // Flared cast-iron base
    ctx.fillStyle = '#1b1642';
    ctx.fillRect(x - PX, groundY - PX * 2, PX * 4, PX * 2);
    ctx.fillStyle = '#373073';
    ctx.fillRect(x - PX, groundY - PX * 2, PX, PX * 2);

    // 2-wide shaded lamppost column
    ctx.fillStyle = '#1b1642';
    ctx.fillRect(x, topY + PX, PX * 2, postH - PX);
    ctx.fillStyle = '#373073';
    ctx.fillRect(x, topY + PX, PX, postH - PX);

    // Crossbar & hanging festive mini holly wreath
    const barY = topY + PX * 4;
    ctx.fillStyle = '#373073';
    ctx.fillRect(x - PX * 2, barY, PX * 6, PX);
    if (!isCompact) {
      ctx.fillStyle = '#0f6e33';
      ctx.fillRect(x, barY + PX, PX * 2, PX * 2);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(x, barY + PX, PX, PX);
    }

    // Translucent warm golden halo around ornate lantern head
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(x - PX * 4, topY - PX * 4, PX * 10, PX * 8);
    ctx.restore();

    // Glowing 4x4 lantern glass flame + cast-iron cap + snow puff
    ctx.fillStyle = '#1b1642';
    ctx.fillRect(x - PX, topY - PX * 3, PX * 4, PX);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(x - PX, topY - PX * 2, PX * 4, PX * 3);
    ctx.fillStyle = '#fff8d4';
    ctx.fillRect(x, topY - PX, PX * 2, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, topY - PX, PX, PX);
    // Iron lid & snow cap
    ctx.fillStyle = '#1b1642';
    ctx.fillRect(x - PX * 2, topY - PX * 3, PX * 6, PX);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - PX, topY - PX * 4, PX * 4, PX);
  }

  _renderSnowflakes(ctx, layer = 'all') {
    const t = this._elapsed;
    const count = this._reducedMotion ? Math.floor(this._snowflakes.length * 0.55) : this._snowflakes.length;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const sf = this._snowflakes[i];
      if (layer !== 'all' && (sf.layer || 'fg') !== layer) continue;
      const sway = this._reducedMotion ? 0 : Math.sin(t * sf.swayFreq + sf.phase) * sf.swayAmp;
      const gx = snap(sf.x + sway);
      const gy = snap(sf.y);
      ctx.globalAlpha = sf.alpha ?? 1;
      ctx.fillStyle = sf.color;
      ctx.fillRect(gx, gy, sf.size * PX, sf.size * PX);
    }
    ctx.restore();
  }

  _renderChristmasTreeLandmark(ctx, prop, groundY) {
    const cx = snap(prop.cx);
    const heightCells = prop.heightCells;
    const baseCells = prop.baseCells || 26;
    const waveActive = this._elapsed < this._treeWaveUntil;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (waveActive ? 6 : 1.8));

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.36)';
    ctx.fillRect(cx - Math.floor(baseCells * 0.48) * PX, groundY, Math.floor(baseCells * 0.96) * PX, PX);

    // Sturdy 4-wide shaded trunk & snowy base mound
    ctx.fillStyle = '#592e12';
    ctx.fillRect(cx - PX * 2, groundY - PX * 4, PX * 4, PX * 4);
    ctx.fillStyle = '#7d4620';
    ctx.fillRect(cx - PX, groundY - PX * 4, PX * 2, PX * 4);
    ctx.fillStyle = '#eef7ff';
    ctx.fillRect(cx - PX * 3, groundY - PX, PX * 6, PX);

    // 7–8 jagged 3-tone pine bough tiers with 2-cell snowy tips
    const tierCount = heightCells >= 34 ? 8 : 7;
    const startYCells = 4;
    const usableH = Math.max(14, heightCells - startYCells);
    const maxHalfCols = Math.max(7, Math.floor(baseCells * 0.5));
    for (let i = 0; i < tierCount; i++) {
      const y0 = startYCells + Math.floor((i * usableH) / tierCount);
      const y1 = startYCells + Math.floor(((i + 1) * usableH) / tierCount);
      const tierH = Math.max(3, y1 - y0 + (i < tierCount - 1 ? 1 : 0));
      const halfCols = Math.max(2, Math.round(maxHalfCols - (i / Math.max(1, tierCount - 1)) * (maxHalfCols - 2)));
      const wPx = halfCols * 2 * PX;
      const tx = cx - halfCols * PX;
      const ty = groundY - (y0 + tierH) * PX;

      // Deep pine shadow base
      ctx.fillStyle = '#083b1b';
      ctx.fillRect(tx, ty, wPx, tierH * PX);
      // Mid-tone evergreen body
      ctx.fillStyle = '#0f612d';
      ctx.fillRect(tx + PX, ty, Math.max(PX, wPx - PX * 2), Math.max(PX, (tierH - 1) * PX));
      // Bright top needle highlight
      ctx.fillStyle = '#24b856';
      ctx.fillRect(tx + PX * 2, ty, Math.max(PX, wPx - PX * 4), PX);
      // Jagged drooping lower bough edge pixels
      ctx.fillStyle = '#083b1b';
      for (let bx = 0; bx < halfCols * 2; bx += 3) {
        ctx.fillRect(tx + bx * PX, ty + tierH * PX, PX * 2, Math.floor(PX * 0.5));
      }
      // 2-cell snow-dusted pine branch tips
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx, ty + (tierH - 1) * PX, PX * 2, PX);
      ctx.fillRect(tx + wPx - PX * 2, ty + (tierH - 1) * PX, PX * 2, PX);

      // Diagonal golden garland wave
      for (let ox = 1; ox < halfCols * 2 - 1; ox++) {
        if ((ox + i) % 3 === 0) {
          ctx.fillStyle = waveActive
            ? HOLIDAY_LIGHT_COLORS[(ox + i + shift) % HOLIDAY_LIGHT_COLORS.length]
            : '#ffe66d';
          const gyOff = (ox % 2 === 0 ? 1 : 2) * PX;
          if (gyOff < tierH * PX) {
            ctx.fillRect(tx + ox * PX, ty + gyOff, PX, PX);
          }
        }
      }

      // Chunky 2x2 shaded ornaments with white shine pixel & occasional candy canes
      if (halfCols >= 4 && tierH >= 3) {
        const ornCount = Math.min(4, Math.max(1, Math.floor(halfCols / 3)));
        for (let oi = 0; oi < ornCount; oi++) {
          const frac = (oi + 0.5) / ornCount;
          const ox = tx + Math.round(PX * 2 + frac * Math.max(0, wPx - PX * 6));
          const oy = ty + PX;
          const oCol = HOLIDAY_LIGHT_COLORS[(oi * 2 + i * 3 + shift) % HOLIDAY_LIGHT_COLORS.length];
          if (i % 2 === 1 && oi === 0 && halfCols >= 6) {
            // Pixel candy cane hook!
            ctx.fillStyle = '#ff2e55';
            ctx.fillRect(ox, oy, PX, PX * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(ox, oy + PX, PX, Math.floor(PX * 0.5));
            ctx.fillRect(ox + PX, oy, PX, Math.floor(PX * 0.5));
          } else {
            ctx.fillStyle = oCol;
            ctx.fillRect(ox, oy, PX * 2, PX * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(ox, oy, Math.max(2, Math.floor(PX * 0.6)), Math.max(2, Math.floor(PX * 0.6)));
          }
        }
      }
    }

    // 5x5 pulsing golden pixel star topper with translucent glow halo
    const starY = groundY - (heightCells + 2) * PX;
    const starBright = waveActive || Math.floor(this._elapsed * 2.5) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = waveActive ? 0.36 : 0.22;
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - PX * 4, starY - PX * 4, PX * 8, PX * 8);
    ctx.restore();
    ctx.fillStyle = starBright ? '#fff7a8' : '#ffe600';
    ctx.fillRect(cx - PX, starY - PX * 2, PX * 2, PX * 5);
    ctx.fillRect(cx - PX * 2, starY - PX, PX * 4, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, starY - PX * 3, PX, PX * 6);
    ctx.fillRect(cx - PX * 3, starY, PX * 6, PX);

    // 5–6 detailed wrapped gift boxes with cross-ribbons & top bows
    const gifts = baseCells >= 24
      ? [
          { ox: -11, w: 5, h: 4, box: '#ff3b7f', rib: '#ffe600' },
          { ox: -6, w: 4, h: 3, box: '#00f5ff', rib: '#ff3b7f' },
          { ox: -2, w: 4, h: 5, box: '#39ff14', rib: '#ff2e55' },
          { ox: 2, w: 5, h: 4, box: '#c85cff', rib: '#ffe600' },
          { ox: 7, w: 4, h: 3, box: '#ffe600', rib: '#ff2e55' },
          { ox: 11, w: 3, h: 2, box: '#ff7a00', rib: '#ffffff' },
        ]
      : [
          { ox: -9, w: 4, h: 3, box: '#ff3b7f', rib: '#ffe600' },
          { ox: -5, w: 4, h: 4, box: '#00f5ff', rib: '#ff3b7f' },
          { ox: -1, w: 4, h: 3, box: '#c85cff', rib: '#ffe600' },
          { ox: 3, w: 4, h: 4, box: '#ffe600', rib: '#ff2e55' },
          { ox: 7, w: 3, h: 2, box: '#39ff14', rib: '#ffffff' },
        ];
    for (const g of gifts) {
      const gx = cx + g.ox * PX;
      const gy = groundY - g.h * PX;
      ctx.fillStyle = g.box;
      ctx.fillRect(gx, gy, g.w * PX, g.h * PX);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(gx + (g.w - 1) * PX, gy, PX, g.h * PX);
      // Cross ribbon + top bow loops
      const ribX = gx + Math.floor(g.w / 2) * PX;
      ctx.fillStyle = g.rib;
      ctx.fillRect(ribX, gy, PX, g.h * PX);
      ctx.fillRect(gx, gy + Math.floor(g.h * 0.45) * PX, g.w * PX, PX);
      ctx.fillRect(ribX - PX, gy - PX, PX, PX);
      ctx.fillRect(ribX + PX, gy - PX, PX, PX);
    }

    if (this._hasUnclaimedAdvent) {
      this._renderAdventGiftBadge(ctx, cx, groundY, Math.max(PX * 16, baseCells * PX * 0.8), PX * 7);
    }
  }

  _renderTownClockTower(ctx, prop, groundY) {
    const cx = snap(prop.cx);
    const hCells = prop.heightCells;
    const bodyCells = prop.bodyCells || 16;
    const bodyW = bodyCells * PX;
    const topY = groundY - hCells * PX;
    const halfW = bodyW * 0.5;
    const isSmall = bodyCells <= 14;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 2);

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.36)';
    ctx.fillRect(cx - halfW - PX * 2, groundY, bodyW + PX * 4, PX);

    // Wide masonry stone plinth + porch steps
    ctx.fillStyle = '#221c52';
    ctx.fillRect(cx - halfW - PX, groundY - PX * 3, bodyW + PX * 2, PX * 3);
    ctx.fillStyle = '#b9dcff';
    ctx.fillRect(cx - halfW - PX, groundY - PX * 3, bodyW + PX * 2, Math.max(2, PX * 0.4));

    // Main dark brick/indigo tower body + side trims & masonry quoins
    const shaftTop = topY + PX * (isSmall ? 10 : 12);
    ctx.fillStyle = '#120e36';
    ctx.fillRect(cx - halfW, shaftTop, bodyW, groundY - shaftTop);
    ctx.fillStyle = '#2c256e';
    ctx.fillRect(cx - halfW, shaftTop, PX, groundY - shaftTop);
    ctx.fillRect(cx + halfW - PX, shaftTop, PX, groundY - shaftTop);
    ctx.fillStyle = '#3d348f';
    for (let qy = shaftTop + PX * 2; qy < groundY - PX * 3; qy += PX * 4) {
      ctx.fillRect(cx - halfW, qy, PX * 2, PX);
      ctx.fillRect(cx + halfW - PX * 2, qy, PX * 2, PX);
    }

    // Horizontal stone cornices
    ctx.fillStyle = '#373073';
    ctx.fillRect(cx - halfW - PX, shaftTop, bodyW + PX * 2, PX);
    ctx.fillRect(cx - halfW - PX, groundY - PX * 12, bodyW + PX * 2, PX);

    // Grand arched double doors + doorway holiday wreath
    const doorW = isSmall ? 4 * PX : 6 * PX;
    const doorH = 7 * PX;
    ctx.fillStyle = '#5e2918';
    ctx.fillRect(cx - doorW * 0.5 - 2, groundY - doorH - 2, doorW + 4, doorH + 2);
    ctx.fillStyle = '#ff9d00';
    ctx.fillRect(cx - doorW * 0.5, groundY - doorH, doorW, doorH);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(cx - doorW * 0.5 + PX * 0.5, groundY - doorH + PX, doorW - PX, doorH - PX * 2);
    ctx.fillStyle = '#5e2918';
    ctx.fillRect(cx - 1, groundY - doorH, 2, doorH);
    // Tiny wreath over doorway
    ctx.fillStyle = '#0f6e33';
    ctx.fillRect(cx - PX, groundY - doorH - PX * 3, PX * 2, PX * 2);
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(cx - 2, groundY - doorH - PX, PX, PX);

    // Flanking tall glowing lancet windows
    if (bodyCells >= 14) {
      for (const side of [-1, 1]) {
        const lx = cx + side * Math.round(halfW - PX * 3);
        ctx.fillStyle = '#00f5ff';
        ctx.fillRect(lx - PX * 0.5, groundY - PX * 10, PX, PX * 5);
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(lx - PX * 0.5, groundY - PX * 9, PX, PX * 3);
      }
    }

    // Open ornate belfry + big sculpted 6x5 golden Holiday Bell!
    const belfryH = isSmall ? 7 * PX : 9 * PX;
    const belfryTop = shaftTop - belfryH;
    ctx.fillStyle = '#0a0720';
    ctx.fillRect(cx - halfW + PX * 2, belfryTop + PX, bodyW - PX * 4, belfryH - PX);
    ctx.fillStyle = '#3d348f';
    ctx.fillRect(cx - halfW + PX, belfryTop, PX * 2, belfryH);
    ctx.fillRect(cx + halfW - PX * 3, belfryTop, PX * 2, belfryH);

    const ringing = this._bellRingTimer > 0;
    const swingOff = ringing ? Math.round(Math.sin(this._elapsed * 24) * 1.8) * PX : 0;
    const bellW = isSmall ? 4 : 6;
    const bellH = isSmall ? 4 : 5;
    const bellX = cx - Math.floor((bellW * PX) * 0.5) + swingOff;
    const bellY = belfryTop + PX * 2;
    ctx.fillStyle = ringing ? '#fff7a8' : '#ffe600';
    ctx.fillRect(bellX + PX, bellY, (bellW - 2) * PX, PX);
    ctx.fillRect(bellX + PX * 0.5, bellY + PX, (bellW - 1) * PX, (bellH - 2) * PX);
    ctx.fillRect(bellX, bellY + (bellH - 2) * PX, bellW * PX, PX);
    // Bright bell highlight & dark swinging clapper
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bellX + PX, bellY + PX, PX, (bellH - 2) * PX);
    ctx.fillStyle = '#ff9d00';
    ctx.fillRect(cx - PX * 0.5 + Math.round(swingOff * 1.3), bellY + (bellH - 1) * PX, PX, PX);

    // Expanding twin pixel chime wave arcs when bell rings
    if (ringing) {
      const waveR = Math.round(((1.8 - this._bellRingTimer) * 3.5) % 4 + 1) * PX * 2;
      ctx.save();
      ctx.globalAlpha = clamp(this._bellRingTimer / 1.8, 0.25, 0.9);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(cx - waveR - PX * 2, bellY + PX, PX, PX * 3);
      ctx.fillRect(cx + waveR + PX, bellY + PX, PX, PX * 3);
      ctx.fillRect(cx - waveR - PX, bellY, PX, PX);
      ctx.fillRect(cx + waveR, bellY, PX, PX);
      ctx.restore();
    }

    // Steep snow-laden crimson gable roof + tall spire & twinkling beacon
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(cx - halfW - PX * 2, belfryTop - PX * 2, bodyW + PX * 4, PX * 3);
    ctx.fillRect(cx - halfW, belfryTop - PX * 5, bodyW, PX * 3);
    ctx.fillRect(cx - PX * 3, belfryTop - PX * 7, PX * 6, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - halfW - PX * 2, belfryTop - PX * 2, bodyW + PX * 4, PX);
    ctx.fillRect(cx - halfW, belfryTop - PX * 5, bodyW, PX);
    ctx.fillRect(cx - PX * 3, belfryTop - PX * 7, PX * 6, PX);
    const spireTopOff = isSmall ? 9 : 11;
    const spireH = isSmall ? 2 : 4;
    const beaconOff = spireTopOff + 1;
    ctx.fillStyle = '#00f5ff';
    ctx.fillRect(cx - PX * 0.5, belfryTop - PX * spireTopOff, PX, PX * spireH);
    ctx.fillStyle = shift % 2 === 0 ? '#ffe600' : '#ffffff';
    ctx.fillRect(cx - PX * 0.5, belfryTop - PX * beaconOff, PX, PX);
    if (shift % 2 === 0) {
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(cx - PX * 1.5, belfryTop - PX * beaconOff, PX, PX);
      ctx.fillRect(cx + PX * 0.5, belfryTop - PX * beaconOff, PX, PX);
    }

    // Large illuminated Clock Face (10x10 desktop / 8x8 narrow-compact) with bezel, ticks & hands
    const faceCells = isSmall ? 8 : 10;
    const facePx = faceCells * PX;
    const faceX = cx - facePx * 0.5;
    const faceY = shaftTop + PX * 3;
    const faceCol = this._isCelebration
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#00f5ff';
    ctx.fillStyle = faceCol;
    ctx.fillRect(faceX, faceY, facePx, facePx);
    // Golden inner rim bezel
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(faceX + PX * 0.5, faceY + PX * 0.5, facePx - PX, facePx - PX);
    // Warm ivory clock dial
    ctx.fillStyle = '#fff8d4';
    ctx.fillRect(faceX + PX, faceY + PX, facePx - PX * 2, facePx - PX * 2);
    // 12 / 3 / 6 / 9 hour ticks
    const midX = cx;
    const midY = faceY + facePx * 0.5;
    ctx.fillStyle = '#131033';
    ctx.fillRect(midX - 2, faceY + PX, 4, PX);
    ctx.fillRect(midX - 2, faceY + facePx - PX * 2, 4, PX);
    ctx.fillRect(faceX + PX, midY - 2, PX, 4);
    ctx.fillRect(faceX + facePx - PX * 2, midY - 2, PX, 4);

    // Clock hands pointing straight to 12:00 during celebration, else live countdown seconds
    const handR = (faceCells * 0.5 - 2) * PX;
    if (this._isCelebration) {
      ctx.fillRect(midX - 2, faceY + PX * 1.5, 4, handR + 2);
    } else {
      const remSec = Number.isFinite(this._countdownRemainingMs)
        ? Math.max(0, Math.floor(this._countdownRemainingMs / 1000))
        : 0;
      const handAngle = ((60 - (remSec % 60)) / 60) * Math.PI * 2 - Math.PI / 2;
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const d = (s / steps) * handR;
        ctx.fillRect(snap(midX + Math.cos(handAngle) * d) - 1, snap(midY + Math.sin(handAngle) * d) - 1, PX, PX);
      }
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(midX - 1, faceY + PX * 2, 3, Math.max(PX, midY - (faceY + PX * 2)));
    }
    ctx.fillStyle = '#c78800';
    ctx.fillRect(midX - 2, midY - 2, 4, 4);

    // Festive garland bulbs under clock face cornice
    for (let bx = -halfW; bx < halfW; bx += PX * 2) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(Math.floor((bx + 40) / PX) + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(cx + bx, faceY + facePx + PX * 2, PX, PX);
    }
  }

  _renderBannerArch(ctx, prop, groundY) {
    const cx = snap(prop.cx);
    const halfW = snap(prop.spanW * 0.5);
    const topY = groundY - prop.heightPx;
    const isCompact = this._height <= 500;
    const flashActive = this._elapsed < this._bannerFlashUntil || this._isCelebration;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (flashActive ? 5 : 1.5));

    // Optional flanking mini potted pine trees on wider screens
    if (this._width >= 640) {
      for (const side of [-1, 1]) {
        const tx = cx + side * (halfW + PX * 4);
        ctx.fillStyle = 'rgba(16, 22, 62, 0.34)';
        ctx.fillRect(tx - PX * 2, groundY, PX * 5, PX);
        ctx.fillStyle = '#9e112e';
        ctx.fillRect(tx - PX * 1.5, groundY - PX * 3, PX * 4, PX * 3);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(tx - PX * 1.5, groundY - PX * 3, PX * 4, PX);
        ctx.fillStyle = '#0f612d';
        ctx.fillRect(tx - PX * 2, groundY - PX * 6, PX * 5, PX * 3);
        ctx.fillRect(tx - PX, groundY - PX * 9, PX * 3, PX * 3);
        ctx.fillStyle = '#24b856';
        ctx.fillRect(tx, groundY - PX * 11, PX, PX * 2);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(tx, groundY - PX * 12, PX, PX);
      }
    }

    // Thick 4-cell wide diagonal candy-cane striped pillars with plinths, finials & wreaths
    const pillarW = PX * 4;
    for (const px of [cx - halfW, cx + halfW - pillarW]) {
      ctx.fillStyle = 'rgba(16, 22, 62, 0.36)';
      ctx.fillRect(px - PX, groundY, pillarW + PX * 2, PX);
      for (let py = topY; py < groundY; py += PX) {
        const rowIdx = Math.floor((py - topY) / PX);
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (rowIdx + c) % 4 < 2 ? '#ff2e55' : '#ffffff';
          ctx.fillRect(px + c * PX, py, PX, PX);
        }
      }
      // Stone base plinth
      ctx.fillStyle = '#221c52';
      ctx.fillRect(px - PX, groundY - PX * 2, pillarW + PX * 2, PX * 2);
      ctx.fillStyle = '#dceeff';
      ctx.fillRect(px - PX, groundY - PX * 2, pillarW + PX * 2, Math.max(2, PX * 0.4));
      // Golden finial cap
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(px - PX * 0.5, topY - PX, pillarW + PX, PX);
      ctx.fillStyle = '#fff7a8';
      ctx.fillRect(px + PX, topY - PX * 2, PX * 2, PX);
      // Mounted pillar wreath with red bow
      const wy = topY + Math.floor(prop.heightPx * 0.58);
      if (wy + PX * 3 < groundY - PX * 2) {
        ctx.fillStyle = '#0f6e33';
        ctx.fillRect(px, wy, PX * 4, PX * 3);
        ctx.fillStyle = '#28c75e';
        ctx.fillRect(px + PX, wy, PX * 2, PX);
        ctx.fillStyle = '#120a33';
        ctx.fillRect(px + PX * 1.5, wy + PX, PX, PX);
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(px + PX * 1.5, wy + PX * 2, PX, PX);
      }
    }

    // Tall ornate marquee header banner plate (11 cells normally, 9 compact)
    const plateH = (isCompact ? 9 : 11) * PX;
    ctx.fillStyle = '#120a33';
    ctx.fillRect(cx - halfW, topY, halfW * 2, plateH);
    // Gold corner brackets
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - halfW, topY, PX * 3, PX);
    ctx.fillRect(cx - halfW, topY, PX, PX * 3);
    ctx.fillRect(cx + halfW - PX * 3, topY, PX * 3, PX);
    ctx.fillRect(cx + halfW - PX, topY, PX, PX * 3);
    ctx.fillRect(cx - halfW, topY + plateH - PX, PX * 3, PX);
    ctx.fillRect(cx + halfW - PX * 3, topY + plateH - PX, PX * 3, PX);
    // Holly leaf & berry corner accents
    ctx.fillStyle = '#28c75e';
    ctx.fillRect(cx - halfW + PX * 2, topY + PX, PX * 2, PX);
    ctx.fillRect(cx + halfW - PX * 4, topY + PX, PX * 2, PX);
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(cx - halfW + PX * 2, topY + PX * 2, PX, PX);
    ctx.fillRect(cx + halfW - PX * 3, topY + PX * 2, PX, PX);
    // Double-row chasing border holiday bulbs
    for (let lx = cx - halfW + PX * 2; lx < cx + halfW - PX; lx += PX * 2) {
      const cIdx = (Math.floor(lx / PX) + shift) % HOLIDAY_LIGHT_COLORS.length;
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[cIdx];
      ctx.fillRect(lx, topY, PX, PX);
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(cIdx + 2) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(lx, topY + plateH - PX, PX, PX);
    }

    // Larger crisp micro-pixel "2027" / "★2027★" text centered in banner
    const label = this._isCelebration ? '★2027★' : '2027';
    const textCell = isCompact ? 3 : this._width < 420 ? 4 : 5;
    const textColor = flashActive
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#ffe600';
    const textY = topY + Math.round((plateH - textCell * 5) * 0.5);
    this._drawMicroText(ctx, label, cx, textY, textCell, textColor);
  }

  _renderSnowman(ctx, sm, groundY) {
    const isCompact = this._height <= 500;
    const hopOffset = sm.hopTimer > 0 && !this._reducedMotion
      ? Math.round(Math.sin((sm.hopTimer / 0.65) * Math.PI) * PX * 4.5)
      : 0;
    const x = snap(sm.x);
    const y = groundY - hopOffset;
    const armLift = sm.hopTimer > 0 ? -PX * 2 : 0;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(16, 22, 62, 0.34)';
    ctx.fillRect(x - PX * 4, groundY, PX * 8, PX);

    if (isCompact) {
      // Compact proportional plump snowman (~11 cells tall)
      ctx.fillStyle = '#dceeff';
      ctx.fillRect(x - PX * 3, y - PX * 4, PX * 6, PX * 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - PX * 2, y - PX * 4, PX * 4, PX * 3);
      ctx.fillStyle = '#6e3d19';
      ctx.fillRect(x - PX * 5, y - PX * 6 + armLift, PX * 2, PX);
      ctx.fillRect(x + PX * 3, y - PX * 6 + armLift, PX * 2, PX);
      ctx.fillStyle = '#dceeff';
      ctx.fillRect(x - PX * 2.5, y - PX * 7, PX * 5, PX * 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - PX * 2, y - PX * 7, PX * 4, PX * 2);
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(x, y - PX * 3, PX, PX);
      ctx.fillRect(x, y - PX * 6, PX, PX);
      ctx.fillStyle = sm.scarfColor;
      ctx.fillRect(x - PX * 2.5, y - PX * 7, PX * 5, PX);
      ctx.fillRect(x + PX * 1.5, y - PX * 6, PX, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - PX * 2, y - PX * 10, PX * 4, PX * 3);
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(x - PX, y - PX * 9, PX, PX);
      ctx.fillRect(x + PX, y - PX * 9, PX, PX);
      ctx.fillStyle = '#ff7a00';
      ctx.fillRect(x, y - PX * 8, PX * 2, PX);
      if (sm.hatStyle === 'santa') {
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(x - PX * 1.5, y - PX * 12, PX * 3, PX * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - PX * 2, y - PX * 10.5, PX * 4, PX);
        ctx.fillRect(x + PX * 1.5, y - PX * 12, PX, PX);
      } else if (sm.hatStyle === 'beanie') {
        ctx.fillStyle = sm.scarfColor;
        ctx.fillRect(x - PX * 1.8, y - PX * 12, PX * 3.6, PX * 2);
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(x - PX * 1.8, y - PX * 11, PX * 3.6, Math.max(2, PX * 0.5));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - PX * 2, y - PX * 10.4, PX * 4, PX * 0.7);
        ctx.fillRect(x - PX * 0.5, y - PX * 13, PX, PX);
      } else if (sm.hatStyle === 'elf') {
        ctx.fillStyle = '#178a42';
        ctx.fillRect(x - PX * 1.8, y - PX * 12, PX * 3.6, PX * 2);
        ctx.fillRect(x - PX * 0.5, y - PX * 13.5, PX * 2, PX * 1.5);
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(x - PX * 2, y - PX * 10.4, PX * 4, PX * 0.8);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(x + PX * 1.4, y - PX * 13, PX, PX);
      } else {
        ctx.fillStyle = '#140b2c';
        ctx.fillRect(x - PX * 2.5, y - PX * 10.5, PX * 5, PX);
        ctx.fillRect(x - PX * 1.5, y - PX * 13, PX * 3, PX * 2.5);
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(x - PX * 1.5, y - PX * 11, PX * 3, PX);
      }
      return;
    }

    // 1. Base plump snowball (8x5 cells)
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(x - PX * 4, y - PX * 4, PX * 8, PX * 4);
    ctx.fillRect(x - PX * 3, y - PX * 5, PX * 6, PX * 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - PX * 3, y - PX * 4, PX * 5, PX * 3);
    // Coal button on base
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(x - PX * 0.5, y - PX * 3, PX, PX);

    // 2. Forked wooden stick arms (tilt upward when hopping!)
    ctx.fillStyle = '#6e3d19';
    ctx.fillRect(x - PX * 5, y - PX * 7 + armLift, PX * 2, PX);
    ctx.fillRect(x - PX * 6, y - PX * 8 + armLift, PX, PX);
    ctx.fillRect(x - PX * 6, y - PX * 6 + armLift, PX, PX);
    ctx.fillRect(x + PX * 3, y - PX * 7 + armLift, PX * 2, PX);
    ctx.fillRect(x + PX * 5, y - PX * 8 + armLift, PX, PX);
    ctx.fillRect(x + PX * 5, y - PX * 6 + armLift, PX, PX);

    // 3. Middle torso snowball (6x4 cells) + 2 coal buttons
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(x - PX * 3, y - PX * 8, PX * 6, PX * 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - PX * 2, y - PX * 8, PX * 4, PX * 3);
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(x - PX * 0.5, y - PX * 6, PX, PX);
    ctx.fillRect(x - PX * 0.5, y - PX * 8, PX, PX);

    // 4. Striped knit scarf with dangling tassel
    ctx.fillStyle = sm.scarfColor;
    ctx.fillRect(x - PX * 3, y - PX * 9, PX * 6, PX);
    ctx.fillRect(x + PX * 2, y - PX * 8, PX, PX * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - PX, y - PX * 9, PX, PX);
    ctx.fillRect(x + PX * 2, y - PX * 7, PX, PX);
    ctx.fillRect(x + PX * 2, y - PX * 5, PX, Math.max(2, PX * 0.5));

    // 5. Head snowball (5x4 cells) + eyes + rosy cheeks + smile + 3-cell carrot nose
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(x - PX * 2.5, y - PX * 13, PX * 5, PX * 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - PX * 2, y - PX * 13, PX * 4, PX * 3);
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(x - PX * 1.5, y - PX * 12, PX, PX);
    ctx.fillRect(x + PX * 0.5, y - PX * 12, PX, PX);
    // Rosy pink cheeks
    ctx.fillStyle = '#ff9ec0';
    ctx.fillRect(x - PX * 2, y - PX * 10.5, PX, Math.max(2, PX * 0.6));
    ctx.fillRect(x + PX, y - PX * 10.5, PX, Math.max(2, PX * 0.6));
    // Smile dots
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(x - PX, y - PX * 9.5, 2, 2);
    ctx.fillRect(x, y - PX * 9.5, 2, 2);
    ctx.fillRect(x + PX - 2, y - PX * 9.5, 2, 2);
    // 3-cell shaded orange carrot nose
    ctx.fillStyle = '#ff7a00';
    ctx.fillRect(x, y - PX * 11, PX * 2.5, PX * 0.8);
    ctx.fillStyle = '#ffaa33';
    ctx.fillRect(x, y - PX * 11, PX * 1.5, PX * 0.4);

    // 6. Detailed Top Hat (with holly), drooping Santa Hat, Knit Beanie, or Elf Hat
    if (sm.hatStyle === 'santa') {
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(x - PX * 2, y - PX * 15, PX * 4, PX * 2);
      ctx.fillRect(x - PX, y - PX * 16, PX * 3, PX);
      ctx.fillRect(x + PX, y - PX * 15, PX * 2, PX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - PX * 2.5, y - PX * 13.5, PX * 5, PX);
      ctx.fillRect(x + PX * 2.5, y - PX * 14.5, PX * 1.2, PX * 1.2);
    } else if (sm.hatStyle === 'beanie') {
      ctx.fillStyle = sm.scarfColor;
      ctx.fillRect(x - PX * 2.2, y - PX * 15.4, PX * 4.4, PX * 2.4);
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(x - PX * 2.2, y - PX * 14.3, PX * 4.4, Math.max(2, PX * 0.6));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - PX * 2.5, y - PX * 13.4, PX * 5, PX * 0.8);
      ctx.fillRect(x - PX * 0.6, y - PX * 16.6, PX * 1.3, PX * 1.3);
    } else if (sm.hatStyle === 'elf') {
      ctx.fillStyle = '#178a42';
      ctx.fillRect(x - PX * 2.2, y - PX * 15.2, PX * 4.4, PX * 2.2);
      ctx.fillRect(x - PX, y - PX * 16.8, PX * 3, PX * 1.8);
      ctx.fillRect(x + PX, y - PX * 16.6, PX * 2, PX);
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(x - PX, y - PX * 16.4, PX, PX * 1.6);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(x - PX * 2.5, y - PX * 13.5, PX * 5, PX * 0.9);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(x + PX * 2.6, y - PX * 15.8, PX * 1.2, PX * 1.2);
    } else {
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(x - PX * 3, y - PX * 13.5, PX * 6, PX);
      ctx.fillRect(x - PX * 2, y - PX * 16.5, PX * 4, PX * 3);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(x - PX * 2, y - PX * 14.5, PX * 4, PX);
      // Holly leaf & berry on hatband
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(x + PX, y - PX * 15, PX, PX);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(x + PX * 1.5, y - PX * 14.5, 2, 2);
    }

    // Subtle celebration sparkle around newly built player snowmen
    if (sm.buildPopTimer > 0 && Math.floor(this._elapsed * 14) % 2 === 0) {
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(x - PX * 5, y - PX * 13, PX, PX);
      ctx.fillRect(x + PX * 4, y - PX * 14, PX, PX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y - PX * 18, PX, PX);
    }
  }

  _drawVillagerSprite(ctx, vx, vy, v, isCompact = false) {
    const dir = v.dir || 1;
    const isWalking = !v.isCaroler && (v.speed > 0 || v.speedDeg > 0) && !this._reducedMotion;
    const stride = isWalking ? Math.floor(this._elapsed * 6 + v.phase) % 2 : 0;

    // Ground contact shadow (stay anchored even when jumping)
    ctx.fillStyle = 'rgba(16, 22, 62, 0.34)';
    ctx.fillRect(vx - PX * 2, vy + (v.jumpY || 0), PX * 5, PX);

    if (isCompact) {
      // Compact crisp ~9-cell villager
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(vx - PX + (stride ? 2 : 0), vy - PX, PX, PX);
      ctx.fillRect(vx + PX - (stride ? 2 : 0), vy - PX, PX, PX);
      ctx.fillStyle = v.coat;
      ctx.fillRect(vx - PX * 1.5, vy - PX * 4, PX * 4, PX * 3);
      ctx.fillStyle = v.scarf;
      ctx.fillRect(vx - PX * 1.5, vy - PX * 4.5, PX * 4, PX);
      ctx.fillStyle = '#ffcca8';
      ctx.fillRect(vx - PX, vy - PX * 6.5, PX * 3, PX * 2);
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(vx + (dir > 0 ? PX : -PX * 0.5), vy - PX * 6, 2, 2);
      if (v.hatStyle === 'crown') {
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(vx - PX, vy - PX * 8, PX * 3, PX * 1.5);
        ctx.fillRect(vx - PX, vy - PX * 9, PX * 0.8, PX);
        ctx.fillRect(vx + PX * 0.1, vy - PX * 9.5, PX * 0.8, PX * 1.5);
        ctx.fillRect(vx + PX * 1.2, vy - PX * 9, PX * 0.8, PX);
        ctx.fillStyle = '#ff3b7f';
        ctx.fillRect(vx + PX * 0.2, vy - PX * 7.6, 2, 2);
      } else if (v.hatStyle === 'elf') {
        ctx.fillStyle = '#178a42';
        ctx.fillRect(vx - PX, vy - PX * 8.6, PX * 3, PX * 2);
        ctx.fillRect(vx, vy - PX * 9.8, PX * 1.6, PX * 1.2);
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(vx - PX * 1.2, vy - PX * 7, PX * 3.4, PX * 0.8);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(vx + (dir > 0 ? -PX * 1.2 : PX * 1.6), vy - PX * 9.6, PX, PX);
      } else {
        ctx.fillStyle = v.hatStyle === 'beanie' ? v.scarf : '#ff2e55';
        ctx.fillRect(vx - PX, vy - PX * 8.5, PX * 3, PX * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(vx - PX * 1.2, vy - PX * 7, PX * 3.4, PX * 0.8);
        ctx.fillRect(vx, vy - PX * 9.5, PX, PX);
      }
      if (v.isCustom) {
        const starBounce = this._reducedMotion ? 0 : Math.round(Math.abs(Math.sin(this._elapsed * 5)) * PX);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(vx, vy - PX * 12 - starBounce, PX, PX);
      }
      if (v.waveArms) {
        ctx.fillStyle = v.coat;
        ctx.fillRect(vx - PX * 2.5, vy - PX * 6, PX, PX * 2);
        ctx.fillRect(vx + PX * 2.5, vy - PX * 6, PX, PX * 2);
        if (Math.floor(this._elapsed * 10 + v.phase) % 2 === 0) {
          ctx.fillStyle = '#ffe600';
          ctx.fillRect(vx + PX * 2.5, vy - PX * 7.5, PX, PX);
        }
      }
      return;
    }

    // 1. Alternating striding winter boots
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(vx - PX + (stride ? 3 : -1), vy - PX * 1.2, PX * 1.4, PX * 1.2);
    ctx.fillRect(vx + PX * 0.8 + (stride ? -3 : 1), vy - PX * 1.2, PX * 1.4, PX * 1.2);

    // 2. Shaded winter coat body (4x4 cells) with light hem trim & buttons
    ctx.fillStyle = v.coat;
    ctx.fillRect(vx - PX * 1.5, vy - PX * 5.2, PX * 4, PX * 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(vx - PX * 1.5, vy - PX * 5.2, PX, PX * 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(vx - PX * 1.5, vy - PX * 1.8, PX * 4, Math.max(2, PX * 0.5));
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(vx + PX * 0.2, vy - PX * 4.2, 2, 2);
    ctx.fillRect(vx + PX * 0.2, vy - PX * 3, 2, 2);

    // 3. Knit scarf with side tail
    ctx.fillStyle = v.scarf;
    ctx.fillRect(vx - PX * 1.5, vy - PX * 5.8, PX * 4, PX * 0.9);
    ctx.fillRect(vx + (dir > 0 ? -PX * 1.5 : PX * 1.5), vy - PX * 4.9, PX, PX * 2);

    // 4. Face (4x3 cells) with pixel eyes & rosy cheeks
    ctx.fillStyle = '#ffcca8';
    ctx.fillRect(vx - PX * 1.5, vy - PX * 8.5, PX * 4, PX * 2.8);
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(vx - PX * 0.5, vy - PX * 7.5, 2, 2);
    ctx.fillRect(vx + PX, vy - PX * 7.5, 2, 2);
    ctx.fillStyle = '#ff9ec0';
    ctx.fillRect(vx - PX, vy - PX * 6.6, 2, 2);
    ctx.fillRect(vx + PX * 1.4, vy - PX * 6.6, 2, 2);

    // 5. Hat: unlocked golden Crown, Elf hat w/ gold bell, Top hat, Beanie, or plush Santa hat
    if (v.hatStyle === 'crown') {
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(vx - PX * 1.6, vy - PX * 10.2, PX * 4.2, PX * 1.8);
      ctx.fillRect(vx - PX * 1.6, vy - PX * 11.4, PX, PX * 1.2);
      ctx.fillRect(vx - PX * 0.1, vy - PX * 12, PX * 1.2, PX * 1.8);
      ctx.fillRect(vx + PX * 1.6, vy - PX * 11.4, PX, PX * 1.2);
      ctx.fillStyle = '#fff7a8';
      ctx.fillRect(vx - PX * 1.6, vy - PX * 9.2, PX * 4.2, Math.max(2, PX * 0.5));
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(vx + PX * 0.2, vy - PX * 10.1, PX * 0.6, PX * 0.8);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(vx - PX * 1.1, vy - PX * 9.9, 2, 2);
      ctx.fillRect(vx + PX * 1.8, vy - PX * 9.9, 2, 2);
    } else if (v.hatStyle === 'elf') {
      ctx.fillStyle = '#178a42';
      ctx.fillRect(vx - PX * 1.5, vy - PX * 10.6, PX * 4, PX * 2.1);
      ctx.fillRect(vx - PX * 0.5, vy - PX * 12.1, PX * 2.4, PX * 1.6);
      ctx.fillRect(vx + (dir > 0 ? -PX * 1.6 : PX * 1.5), vy - PX * 12.1, PX * 1.6, PX);
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 11.8, PX, PX * 1.4);
      // Red zigzag brim + hanging golden bell
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(vx - PX * 1.8, vy - PX * 8.9, PX * 4.6, PX * 0.8);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(vx + (dir > 0 ? -PX * 2.1 : PX * 2.4), vy - PX * 11.4, PX * 1.1, PX * 1.1);
    } else if (v.hatStyle === 'top') {
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(vx - PX * 2.1, vy - PX * 8.9, PX * 5.2, PX * 0.8);
      ctx.fillRect(vx - PX * 1.4, vy - PX * 11.8, PX * 3.8, PX * 3);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(vx - PX * 1.4, vy - PX * 9.7, PX * 3.8, PX * 0.8);
    } else if (v.hatStyle === 'beanie') {
      ctx.fillStyle = v.scarf;
      ctx.fillRect(vx - PX * 1.5, vy - PX * 10.6, PX * 4, PX * 2.2);
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(vx - PX * 1.5, vy - PX * 9.5, PX * 4, Math.max(2, PX * 0.5));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx - PX * 1.7, vy - PX * 8.8, PX * 4.4, PX * 0.7);
      ctx.fillRect(vx, vy - PX * 11.6, PX, PX);
    } else {
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(vx - PX * 1.5, vy - PX * 10.8, PX * 4, PX * 2.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx - PX * 1.8, vy - PX * 8.9, PX * 4.6, PX * 0.9);
      ctx.fillRect(vx + (dir > 0 ? -PX * 2.1 : PX * 2.1), vy - PX * 10.8, PX * 1.2, PX * 1.2);
    }

    // 5b. Custom VIP villager bouncing golden overhead star marker
    if (v.isCustom) {
      const starBounce = this._reducedMotion ? 0 : Math.round(Math.abs(Math.sin(this._elapsed * 5.2)) * PX * 1.5);
      const sy = vy - PX * 14.5 - starBounce;
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(vx, sy, PX, PX * 3);
      ctx.fillRect(vx - PX, sy + PX, PX * 3, PX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx, sy + PX, PX, PX);
    }

    // 6. Cheering raised mitten arms + animated golden sparkler, OR caroler songbook / lantern
    if (v.waveArms) {
      ctx.fillStyle = v.coat;
      ctx.fillRect(vx - PX * 2.8, vy - PX * 7.8, PX * 1.3, PX * 2.8);
      ctx.fillRect(vx + PX * 2.5, vy - PX * 7.8, PX * 1.3, PX * 2.8);
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(vx - PX * 2.8, vy - PX * 8.4, PX * 1.3, PX * 0.9);
      ctx.fillRect(vx + PX * 2.5, vy - PX * 8.4, PX * 1.3, PX * 0.9);
      if (Math.floor(this._elapsed * 10 + v.phase) % 2 === 0) {
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(vx + PX * 2.6, vy - PX * 10, PX * 1.4, PX * 1.4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(vx + PX * 3, vy - PX * 9.6, PX * 0.6, PX * 0.6);
      }
    } else if (v.isCaroler) {
      // Open songbook in hands
      const bx = vx + (dir > 0 ? PX * 1.6 : -PX * 2.8);
      ctx.fillStyle = '#5e2918';
      ctx.fillRect(bx, vy - PX * 4.4, PX * 2.2, PX * 1.6);
      ctx.fillStyle = '#fff8d4';
      ctx.fillRect(bx + 2, vy - PX * 4.2, PX * 2.2 - 4, PX * 1.2);
    } else if (Math.floor(v.phase * 10) % 2 === 0) {
      // Cozy glowing hand lantern for half the strollers
      const lx = vx + (dir > 0 ? PX * 2.4 : -PX * 2.8);
      ctx.fillStyle = '#1b1642';
      ctx.fillRect(lx, vy - PX * 4.5, PX * 1.2, PX * 0.5);
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(lx, vy - PX * 4, PX * 1.2, PX * 1.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx + 1, vy - PX * 3.8, 2, 2);
    }
  }

  _renderVillagers(ctx, groundY) {
    const isCompact = this._height <= 500;
    for (const v of this._villagers) {
      const vx = snap(v.x);
      const vy = snap(groundY - (v.jumpY || 0));
      this._drawVillagerSprite(ctx, vx, vy, v, isCompact);
    }
  }

  _renderVillagerSpeechBubble(ctx, anchorX, headTopY, bubble) {
    if (!bubble || !bubble.text) return;
    const text = bubble.text;
    const b = 2;
    const tailH = 6;
    const hasPixelFont =
      typeof document !== 'undefined' &&
      document.fonts &&
      typeof document.fonts.check === 'function' &&
      document.fonts.check('10px "Press Start 2P"');
    const fontSize = hasPixelFont
      ? this._width < 520 ? 9 : 10
      : this._width < 520 ? 11 : 12;
    const fontFamily = hasPixelFont
      ? '"Press Start 2P", monospace'
      : '"Courier New", monospace';
    const fontWeight = hasPixelFont ? '' : 'bold ';

    const popLift =
      bubble.age < 0.15 && !this._reducedMotion
        ? Math.round((1 - bubble.age / 0.15) * 4)
        : 0;
    const rem = bubble.life - bubble.age;
    const alpha = rem < 0.35 ? clamp(rem / 0.35, 0, 1) : 1;
    if (alpha <= 0.02) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${fontWeight}${fontSize}px ${fontFamily}`;
    const textW = Math.ceil(ctx.measureText(text).width);
    const padX = 8;
    const padY = 5;
    const boxW = Math.ceil((textW + padX * 2) / 2) * 2;
    const boxH = Math.ceil((fontSize + padY * 2) / 2) * 2;

    const boxX = Math.round(clamp(anchorX - boxW * 0.5, 8, Math.max(8, this._width - boxW - 8)));
    const boxY = Math.round(Math.max(54, headTopY - tailH - boxH - 4 - popLift));
    const tailX = Math.round(clamp(anchorX, boxX + 8, boxX + boxW - 10));

    // Subtle offset 8-bit drop shadow
    ctx.fillStyle = 'rgba(10, 6, 30, 0.55)';
    ctx.fillRect(boxX + b + 2, boxY + 2, boxW - b * 2, boxH);
    ctx.fillRect(boxX + 2, boxY + b + 2, boxW, boxH - b * 2);
    ctx.fillRect(tailX - b * 2 + 2, boxY + boxH + 2, b * 4, b);
    ctx.fillRect(tailX - b + 2, boxY + boxH + b + 2, b * 2, b);

    // Pure white notched interior fill
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(boxX + b, boxY, boxW - b * 2, boxH);
    ctx.fillRect(boxX, boxY + b, boxW, boxH - b * 2);

    // Subtle cool-white retro bottom bevel strip
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(boxX + b, boxY + boxH - b * 2, boxW - b * 2, b);

    // Crisp dark ink 2px stepped border (bottom bar splits symmetrically around tail opening)
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(boxX + b, boxY, boxW - b * 2, b); // top
    ctx.fillRect(boxX, boxY + b, b, boxH - b * 2); // left
    ctx.fillRect(boxX + boxW - b, boxY + b, b, boxH - b * 2); // right
    const leftBottomW = Math.max(0, tailX - b - (boxX + b));
    if (leftBottomW > 0) {
      ctx.fillRect(boxX + b, boxY + boxH - b, leftBottomW, b);
    }
    const rightBottomStart = tailX + b;
    const rightBottomW = Math.max(0, boxX + boxW - b - rightBottomStart);
    if (rightBottomW > 0) {
      ctx.fillRect(rightBottomStart, boxY + boxH - b, rightBottomW, b);
    }

    // Symmetrical downward stepped 8-bit speech tail
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tailX - b, boxY + boxH - b, b * 2, b);
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(tailX - b * 2, boxY + boxH, b, b);
    ctx.fillRect(tailX + b, boxY + boxH, b, b);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tailX - b, boxY + boxH, b * 2, b);
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(tailX - b, boxY + boxH + b, b * 2, b);

    // High-contrast readable dark pixel text
    ctx.fillStyle = '#140b2c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, Math.round(boxX + boxW * 0.5), Math.round(boxY + boxH * 0.5 + 0.5));
    ctx.restore();
  }

  _renderSnowballs(ctx) {
    for (const sb of this._snowballs) {
      const sx = snap(sb.x);
      const sy = snap(sb.y);
      ctx.fillStyle = '#b9dcff';
      ctx.fillRect(sx - PX, sy - PX, PX * 3, PX * 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - PX * 0.5, sy - PX, PX * 2, PX * 2);
    }
  }

  _renderTownEffects(ctx) {
    const fxPx = this._width < 480 ? 3 : 4;

    // Floating pixel music notes (♪) from carolers & clicks
    for (const n of this._townNotes) {
      const progress = n.age / n.life;
      if (progress > 0.68 && Math.floor(n.age * 16) % 2 === 0) continue;
      const nx = snap(n.x);
      const ny = snap(n.y);
      ctx.fillStyle = '#140b2c';
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        const row = NOTE_BITMAP[r];
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') ctx.fillRect(nx + (c + 1) * fxPx, ny + (r + 1) * fxPx, fxPx, fxPx);
        }
      }
      ctx.fillStyle = progress < 0.2 ? '#ffffff' : n.color;
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        const row = NOTE_BITMAP[r];
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') ctx.fillRect(nx + c * fxPx, ny + r * fxPx, fxPx, fxPx);
        }
      }
    }

    // Crisp pixel popups ("MERRY XMAS!", "DING DONG!", "SNOWBALL!", "HELLO 2027!")
    for (const pop of this._townPopups) {
      const progress = pop.age / pop.life;
      if (progress > 0.72 && Math.floor(pop.age * 16) % 2 === 0) continue;
      const fill = progress < 0.16 ? '#ffffff' : pop.color;
      this._drawMicroText(ctx, pop.text, pop.x, pop.y, fxPx, fill);
    }
  }

  _renderSantaLayer(ctx) {
    // 1. Twinkling stardust trail behind sleigh
    for (const d of this._santaDust) {
      const progress = d.age / d.life;
      if (progress > 0.6 && Math.floor(d.age * 16) % 2 === 0) continue;
      ctx.fillStyle = progress < 0.25 ? '#ffffff' : d.color;
      ctx.fillRect(snap(d.x), snap(d.y), PX, PX);
    }

    // 2. 8-bit Santa + sleigh + 2 galloping reindeer sprite
    if (this._santa) {
      const s = this._santa;
      const cellPx = s.cellPx || PX;
      const frame = Math.floor(s.age * (this._reducedMotion ? 3 : 6)) % 2 === 0 ? SANTA_FRAME_A : SANTA_FRAME_B;
      const cols = frame[0].length;
      const sx = Math.floor(s.x / cellPx) * cellPx;
      const sy = Math.floor(s.renderY / cellPx) * cellPx;
      const mirror = s.direction === 'rtl';
      const noseTick = Math.floor(this._elapsed * (this._reducedMotion ? 2 : 7)) % 3;
      const noseColor = noseTick === 0 ? '#ffffff' : noseTick === 1 ? '#ff9ec0' : '#ff2e55';

      for (let r = 0; r < frame.length; r++) {
        const line = frame[r];
        for (let c = 0; c < cols; c++) {
          const ch = line[c];
          if (ch === '.') continue;
          const dc = mirror ? cols - 1 - c : c;
          ctx.fillStyle = ch === 'X' ? noseColor : SANTA_COLORS[ch];
          ctx.fillRect(sx + dc * cellPx, sy + r * cellPx, cellPx, cellPx);
        }
      }
    }

    const fxPx = this._width < 480 ? 3 : PX;

    // 3. Rising pixel music notes (♪)
    for (const n of this._santaNotes) {
      const progress = n.age / n.life;
      if (progress > 0.65 && Math.floor(n.age * 18) % 2 === 0) continue;
      const nx = Math.floor(n.x / fxPx) * fxPx;
      const ny = Math.floor(n.y / fxPx) * fxPx;
      ctx.fillStyle = '#140b2c';
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        const row = NOTE_BITMAP[r];
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') ctx.fillRect(nx + (c + 1) * fxPx, ny + (r + 1) * fxPx, fxPx, fxPx);
        }
      }
      ctx.fillStyle = progress < 0.2 ? '#ffffff' : n.color;
      for (let r = 0; r < NOTE_BITMAP.length; r++) {
        const row = NOTE_BITMAP[r];
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') ctx.fillRect(nx + c * fxPx, ny + r * fxPx, fxPx, fxPx);
        }
      }
    }

    // 4. Floating 8-bit pixel "HO HO HO!" popups (clamped horizontally inside viewport)
    for (const pop of this._santaPopups) {
      const progress = pop.age / pop.life;
      if (progress > 0.72 && Math.floor(pop.age * 18) % 2 === 0) continue;

      let totalCols = 0;
      for (const ch of pop.text) {
        const g = MICRO_FONT[ch];
        if (g) totalCols += g[0].length + 1;
      }
      totalCols = Math.max(0, totalCols - 1);

      const popupWidth = totalCols * fxPx;
      const rawStartX = pop.x - popupWidth / 2;
      const clampedStartX = clamp(rawStartX, fxPx * 2, Math.max(fxPx * 2, this._width - popupWidth - fxPx * 2));
      const startX = Math.floor(clampedStartX / fxPx) * fxPx;
      const startY = Math.max(fxPx * 2, Math.floor(pop.y / fxPx) * fxPx);
      const fill =
        progress < 0.15
          ? '#ffffff'
          : RAINBOW_HEX[Math.floor(pop.age * 10) % RAINBOW_HEX.length];

      let colOffset = 0;
      for (const ch of pop.text) {
        const glyph = MICRO_FONT[ch];
        if (!glyph) continue;
        for (let r = 0; r < glyph.length; r++) {
          const line = glyph[r];
          for (let c = 0; c < line.length; c++) {
            if (line[c] === 'X') {
              const gx = startX + (colOffset + c) * fxPx;
              const gy = startY + r * fxPx;
              ctx.fillStyle = '#140b2c';
              ctx.fillRect(gx + fxPx, gy + fxPx, fxPx, fxPx);
              ctx.fillStyle = fill;
              ctx.fillRect(gx, gy, fxPx, fxPx);
            }
          }
        }
        colOffset += glyph[0].length + 1;
      }
    }
  }

  _renderChargePreview(ctx, preview) {
    const rect = this.canvas ? this.canvas.getBoundingClientRect() : { left: 0, top: 0 };
    const cx = preview.clientX - rect.left;
    const cy = preview.clientY - rect.top;
    const charge = preview.charge;
    const radius = this.getChargeBurstRadius(charge);
    const snapCx = snap(cx);
    const snapCy = snap(cy);

    // Tier color progression
    let primaryColor;
    let lightColor;
    let darkColor;
    let isMaxTier = false;

    if (charge < 0.32) {
      primaryColor = '#00f5ff';
      lightColor = '#b5feff';
      darkColor = '#006a85';
    } else if (charge < 0.65) {
      primaryColor = '#ffe600';
      lightColor = '#fff7a8';
      darkColor = '#996c00';
    } else if (charge < 0.94) {
      primaryColor = Math.floor(this._elapsed * 10) % 2 === 0 ? '#ff3b7f' : '#ff7a00';
      lightColor = '#ffd4b5';
      darkColor = '#94214d';
    } else {
      isMaxTier = true;
      const rate = this._reducedMotion ? 3 : 14;
      const idx = Math.floor(this._elapsed * rate) % RAINBOW_HEX.length;
      primaryColor = RAINBOW_HEX[idx];
      lightColor = '#ffffff';
      darkColor = RAINBOW_HEX[(idx + 3) % RAINBOW_HEX.length];
    }

    // 1. Faint stepped vertical dotted launch-trajectory guide line from bottom up to cursor
    const startY = this._rows * PX;
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = primaryColor;
    for (let y = startY; y > snapCy + PX * 2; y -= PX * 3) {
      ctx.fillRect(snapCx, y, PX, PX);
    }
    ctx.restore();

    // 2. Rotating / marching dashed 8-bit stepped pixel ring showing EXACT burst radius
    const steps = clamp(Math.round((2 * Math.PI * radius) / (PX * 1.35)), 28, 160);
    const marchSpeed = this._reducedMotion ? 1.5 : isMaxTier ? 16 : 6 + charge * 7;
    const phaseShift = Math.floor(this._elapsed * marchSpeed);

    for (let i = 0; i < steps; i++) {
      // Crisp 3-on, 1-off marching dash pattern
      if ((i + phaseShift) % 4 === 3) continue;
      const a = (i / steps) * Math.PI * 2;
      const px = snap(cx + Math.cos(a) * radius);
      const py = snap(cy + Math.sin(a) * radius);
      ctx.fillStyle = isMaxTier ? RAINBOW_HEX[(i + phaseShift) % RAINBOW_HEX.length] : primaryColor;
      ctx.fillRect(px, py, PX, PX);
    }

    // Energetic pulsing double-ring at MAX power (0.94-1.00)
    if (isMaxTier) {
      const pulseCells = this._reducedMotion ? 3 : 2 + (Math.floor(this._elapsed * 12) % 3);
      const innerR = Math.max(PX * 4, radius - pulseCells * PX);
      const innerSteps = clamp(Math.round((2 * Math.PI * innerR) / (PX * 1.8)), 20, 120);
      for (let i = 0; i < innerSteps; i++) {
        if ((i - phaseShift + innerSteps) % 3 === 0) continue;
        const a = (i / innerSteps) * Math.PI * 2;
        const px = snap(cx + Math.cos(a) * innerR);
        const py = snap(cy + Math.sin(a) * innerR);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : darkColor;
        ctx.fillRect(px, py, PX, PX);
      }
    }

    // 3. Four cardinal pixel reticle ticks (N, E, S, W)
    const tickRadius = Math.round(radius / PX) * PX;
    ctx.fillStyle = lightColor;
    for (let t = -1; t <= 2; t++) {
      ctx.fillRect(snapCx + tickRadius + t * PX, snapCy, PX, PX);
      ctx.fillRect(snapCx - tickRadius - t * PX, snapCy, PX, PX);
      ctx.fillRect(snapCx, snapCy + tickRadius + t * PX, PX, PX);
      ctx.fillRect(snapCx, snapCy - tickRadius - t * PX, PX, PX);
    }

    // 4. Inward-spiraling 8-bit charge sparks pulling into the cursor
    const sparkCount = this._reducedMotion ? 4 : Math.round(6 + charge * 6);
    const swirlSpeed = this._reducedMotion ? 1.1 : 3.2 + charge * 3.5;
    for (let i = 0; i < sparkCount; i++) {
      const u = ((this._elapsed * (0.85 + charge * 0.9) + i / sparkCount) % 1);
      const dist = (1 - u) * radius * 0.92 + PX;
      const angle = (i / sparkCount) * Math.PI * 2 + this._elapsed * swirlSpeed + u * 2.2;
      const sx = snap(cx + Math.cos(angle) * dist);
      const sy = snap(cy + Math.sin(angle) * dist);
      ctx.fillStyle = u > 0.65 ? '#ffffff' : isMaxTier ? RAINBOW_HEX[i % RAINBOW_HEX.length] : primaryColor;
      ctx.fillRect(sx, sy, PX, PX);
    }

    // 5. Glowing pulsing pixel core at cursor
    const pulseOn = Math.floor(this._elapsed * (isMaxTier ? 16 : 8)) % 2 === 0;
    ctx.fillStyle = primaryColor;
    ctx.fillRect(snapCx - PX, snapCy, PX * 3, PX);
    ctx.fillRect(snapCx, snapCy - PX, PX, PX * 3);
    if (pulseOn || isMaxTier) {
      ctx.fillStyle = lightColor;
      ctx.fillRect(snapCx - PX, snapCy - PX, PX * 3, PX * 3);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(snapCx, snapCy, PX, PX);
  }

  _renderConfetti(ctx) {
    for (const c of this._confetti) {
      const swayX = c.x + Math.sin(c.age * c.swayFreq + c.phase) * c.swayAmp;
      const gx = snap(swayX);
      const gy = snap(c.y);
      const flip = Math.floor(c.age * 8 + c.phase) % 2 === 0;
      ctx.fillStyle = flip ? c.color : c.light;
      ctx.fillRect(gx, gy, PX, PX);
    }
  }

  _advanceSnapshotParticles(dt) {
    for (let i = this._particles.length - 1; i >= 0; i--) {
      const p = this._particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this._particles.splice(i, 1);
        continue;
      }
      if (p.isSky3D) {
        p.prevAz = p.az;
        p.prevEl = p.el;
        const damping = Math.exp(-p.drag * dt);
        p.vAz *= damping;
        p.vEl *= damping;
        p.vEl -= p.gravityEl * dt;
        p.az = normalizeYaw(p.az + p.vAz * dt);
        p.el += p.vEl * dt;
        if (this._skyView.enabled) {
          const cur = this._projectSky(p.az, p.el);
          const prv = this._projectSky(p.prevAz, p.prevEl);
          p.x = cur.sx;
          p.y = cur.sy;
          p.prevX = prv.sx;
          p.prevY = prv.sy;
        }
      } else {
        p.prevX = p.x;
        p.prevY = p.y;
        const damping = Math.exp(-p.drag * dt);
        p.vx *= damping;
        p.vy *= damping;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  /**
   * Render a crisp, non-destructive offscreen snapshot of the live 8-bit sky,
   * fireworks, wish lanterns, Santa, weather, and full enlarged festive town at
   * any target logical resolution (ideal for multi-aspect-ratio HD postcards).
   *
   * @param {number} targetW
   * @param {number} targetH
   * @returns {HTMLCanvasElement|null}
   */
  renderSnapshot(targetW, targetH) {
    if (typeof document === 'undefined') return null;
    const w = Math.max(320, Math.round(targetW || this._width || 1280));
    const h = Math.max(320, Math.round(targetH || this._height || 720));

    const offCanvas = document.createElement('canvas');
    offCanvas.width = w;
    offCanvas.height = h;

    const snapEngine = new FireworksEngine(offCanvas, {
      isSnapshot: true,
      width: w,
      height: h,
    });

    snapEngine._mode = this._mode;
    snapEngine._elapsed = this._elapsed;
    snapEngine._musicPlaying = this._musicPlaying;
    snapEngine._countdownRemainingMs = this._countdownRemainingMs;
    snapEngine._isCelebration = this._isCelebration;
    snapEngine._hasUnclaimedAdvent = this._hasUnclaimedAdvent;
    snapEngine._flatYawDeg = this._flatYawDeg;
    snapEngine._flatYawVel = 0;
    snapEngine._serverNowMs = this._serverNowMs;
    snapEngine._worldWaveStartAt = this._worldWaveStartAt;
    snapEngine._worldLandmarkGlowUntil = new Map(this._worldLandmarkGlowUntil);
    snapEngine._hoveredWorldLandmarkId = null;
    snapEngine._skyView = { ...this._skyView };
    snapEngine._bayBoat360 = { ...this._bayBoat360 };
    snapEngine._landmarkGlowUntil = { ...this._landmarkGlowUntil };
    snapEngine._treeWaveUntil = this._treeWaveUntil;
    snapEngine._bellRingTimer = this._bellRingTimer;
    snapEngine._bannerFlashUntil = this._bannerFlashUntil;
    snapEngine._crowdCheerUntil = this._crowdCheerUntil;
    snapEngine._wheelBoostUntil = this._wheelBoostUntil;
    snapEngine._cocoaBoostUntil = this._cocoaBoostUntil;
    snapEngine._rinkSpinUntil = this._rinkSpinUntil;
    snapEngine._trainBoostUntil = this._trainBoostUntil;

    snapEngine.setWeather(this._weather);
    snapEngine.setTownUpgrades(this._townUpgrades);
    snapEngine.setUnlockedHats(Array.from(this._unlockedHats));
    if (this._customVillagerConfig && this._customVillagerConfig.enabled) {
      snapEngine.setCustomVillager(this._customVillagerConfig);
      // Keep the VIP villager crisp in town without forcing an unrequested popup
      for (const v of snapEngine._villagers) {
        if (v.isCustom) v.bubble = null;
      }
      for (const v3 of snapEngine._villagers360) {
        if (v3.isCustom) v3.bubble = null;
      }
    }
    snapEngine.setWishLanterns(this._wishLanternData);

    // Preserve interactive snowdrifts & player-built snowmen cleanly in HD postcards
    if (this._snowDriftCols.length > 0 && snapEngine._cols > 0) {
      const nextDrifts = new Array(snapEngine._cols);
      for (let c = 0; c < snapEngine._cols; c++) {
        const srcIdx = Math.min(this._snowDriftCols.length - 1, Math.floor((c / snapEngine._cols) * this._snowDriftCols.length));
        nextDrifts[c] = this._snowDriftCols[srcIdx] || 0;
      }
      snapEngine._snowDriftCols = nextDrifts;
    }
    if (this._snowDrift360Cols.length === 72) {
      snapEngine._snowDrift360Cols = [...this._snowDrift360Cols];
    }
    const snapGroundY = snapEngine._getTownGroundY();
    snapEngine._builtSnowmen = this._builtSnowmen.map((sm) => {
      const frac = Number.isFinite(sm.xNorm) ? sm.xNorm : sm.x / Math.max(1, this._width || w);
      return {
        ...sm,
        x: snap(clamp(frac * w, PX * 8, Math.max(PX * 10, w - PX * 8))),
        y: snapGroundY,
        buildPopTimer: 0,
      };
    });
    snapEngine._builtSnowmen360 = this._builtSnowmen360.map((sm) => ({ ...sm, buildPopTimer: 0 }));

    // Light up extra festive windows in celebration mode
    if (snapEngine._mode === 'celebration') {
      for (const b of snapEngine._buildings) {
        for (const win of b.windows) {
          if (!win.lit && ((win.gx + win.gy) % 3 === 0)) {
            win.lit = true;
          }
        }
      }
    }

    // Keep unlocked Holiday Express train clearly framed along the plaza
    if (snapEngine._townUpgrades.pixelTrain) {
      const liveFrac = this._width > 0 ? this._trainX / this._width : 0.24;
      snapEngine._trainX =
        liveFrac > 0.05 && liveFrac < 0.78
          ? Math.round((liveFrac * w) / PX) * PX
          : Math.round((w * 0.24) / PX) * PX;
    }

    const srcW = Math.max(1, this._width || w);
    const srcH = Math.max(1, this._height || h);
    const sx = w / srcW;
    const sy = h / srcH;

    if (snapEngine._skyView.enabled) {
      snapEngine._particles = this._particles
        .filter((p) => p.isSky3D)
        .map((p) => {
          const copy = { ...p };
          const cur = snapEngine._projectSky(copy.az, copy.el);
          const prv = snapEngine._projectSky(copy.prevAz ?? copy.az, copy.prevEl ?? copy.el);
          copy.x = cur.sx;
          copy.y = cur.sy;
          copy.prevX = prv.sx;
          copy.prevY = prv.sy;
          return copy;
        });
      snapEngine._rockets = this._rockets
        .filter((r) => r.isSky3D)
        .map((r) => ({ ...r, trail: Array.isArray(r.trail) ? r.trail.map((t) => ({ ...t })) : [] }));
      snapEngine._flashes = this._flashes.filter((f) => f.isSky3D).map((f) => ({ ...f }));
      snapEngine._meteors360 = this._meteors360.map((m) => ({ ...m }));
      snapEngine._shootingStar360 = this._shootingStar360 ? { ...this._shootingStar360 } : null;
      snapEngine._santa360 = { ...this._santa360 };
      snapEngine._santa360Dust = this._santa360Dust.map((d) => ({ ...d }));
      snapEngine._snowflakes360 = this._snowflakes360.map((sf) => ({ ...sf }));
      snapEngine._windStreaks360 = this._windStreaks360.map((ws) => ({ ...ws }));

      if (snapEngine._particles.length < 24) {
        const yaw = snapEngine._skyView.yawDeg;
        const burstSpecs = [
          { az: normalizeYaw(yaw - 19), el: 34, pattern: 'starburst', palette: PALETTE[1] },
          { az: normalizeYaw(yaw + 19), el: 30, pattern: 'crown', palette: PALETTE[2] },
        ];
        for (const spec of burstSpecs) {
          const proj = snapEngine._projectSky(spec.az, spec.el);
          snapEngine._explodeRocket({
            targetX: proj.sx,
            targetY: proj.sy,
            targetAz: spec.az,
            targetEl: spec.el,
            isSky3D: true,
            pattern: spec.pattern,
            palette: spec.palette,
            scale: 1.45,
          });
        }
        for (let step = 0; step < 10; step++) {
          snapEngine._advanceSnapshotParticles(0.018);
        }
      }
    } else {
      const skyCeiling = Math.max(PX * 16, snapEngine._skylineTopPx - PX * 4);
      const srcSkyCeiling = Math.max(PX * 16, this._skylineTopPx - PX * 4);
      const skySy = skyCeiling / srcSkyCeiling;

      snapEngine._particles = this._particles
        .filter((p) => !p.isSky3D)
        .map((p) => ({
          ...p,
          x: p.x * sx,
          y: Math.min(skyCeiling, p.y * skySy),
          prevX: (p.prevX ?? p.x) * sx,
          prevY: Math.min(skyCeiling, (p.prevY ?? p.y) * skySy),
        }));
      snapEngine._rockets = this._rockets
        .filter((r) => !r.isSky3D)
        .map((r) => ({
          ...r,
          x: r.x * sx,
          y: r.y * sy,
          startX: r.startX * sx,
          startY: r.startY * sy,
          targetX: r.targetX * sx,
          targetY: Math.min(skyCeiling, r.targetY * skySy),
          trail: Array.isArray(r.trail)
            ? r.trail.map((t) => ({ ...t, x: t.x * sx, y: t.y * sy }))
            : [],
        }));
      snapEngine._flashes = this._flashes
        .filter((f) => !f.isSky3D)
        .map((f) => ({
          ...f,
          x: f.x * sx,
          y: Math.min(skyCeiling, f.y * skySy),
        }));
      snapEngine._meteors = this._meteors.map((m) => ({
        ...m,
        x: m.x * sx,
        y: Math.min(skyCeiling, m.y * skySy),
      }));
      snapEngine._shootingStar = this._shootingStar
        ? {
            ...this._shootingStar,
            x: this._shootingStar.x * sx,
            y: Math.min(skyCeiling, this._shootingStar.y * skySy),
          }
        : null;
      snapEngine._fallingGifts = this._fallingGifts
        .filter((g) => !g.isSky3D)
        .map((g) => ({ ...g, x: g.x * sx, y: g.y * sy }));

      if (this._santa) {
        const sCopy = { ...this._santa };
        sCopy.cellPx = PX;
        sCopy.width = SANTA_FRAME_A[0].length * PX;
        sCopy.height = SANTA_FRAME_A.length * PX;
        sCopy.x = clamp(this._santa.x * sx, PX * 4, Math.max(PX * 4, w - sCopy.width - PX * 4));
        const band = snapEngine._getSantaBand(w, h, sCopy.height, PX);
        sCopy.baseY = clamp(this._santa.baseY * skySy, band.minY, band.maxY);
        sCopy.renderY = sCopy.baseY;
        snapEngine._santa = sCopy;
        snapEngine._santaDust = this._santaDust.map((d) => ({
          ...d,
          x: d.x * sx,
          y: clamp(d.y * skySy, band.minY, band.maxY + sCopy.height),
        }));
      }

      // Ensure crisp vibrant 8-bit fireworks appear even if captured between auto-launches
      if (snapEngine._particles.length < 28) {
        const isTall = h > w;
        const burstSpecs = isTall
          ? [
              { x: w * 0.24, y: h * 0.24, pattern: 'starburst', palette: PALETTE[1], scale: 1.5 },
              { x: w * 0.76, y: h * 0.28, pattern: 'crown', palette: PALETTE[2], scale: 1.55 },
              { x: w * 0.5, y: h * 0.54, pattern: 'ring', palette: PALETTE[0], scale: 1.45 },
            ]
          : [
              { x: w * 0.19, y: h * 0.28, pattern: 'starburst', palette: PALETTE[1], scale: 1.55 },
              { x: w * 0.81, y: h * 0.26, pattern: 'crown', palette: PALETTE[2], scale: 1.6 },
            ];
        for (const spec of burstSpecs) {
          snapEngine._explodeRocket({
            targetX: spec.x,
            targetY: spec.y,
            pattern: spec.pattern,
            palette: spec.palette,
            scale: spec.scale,
          });
        }
        for (let step = 0; step < 11; step++) {
          snapEngine._advanceSnapshotParticles(0.018);
        }
      }
    }

    snapEngine._confetti = this._confetti.map((c) => ({
      ...c,
      x: c.x * sx,
      y: c.y * sy,
    }));

    snapEngine._render();
    return offCanvas;
  }
}
