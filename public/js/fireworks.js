/**
 * Authentic 8-bit Pixelated Full-Screen Fireworks & Night-Sky Canvas Engine.
 * Zero blurry gradients or antialiased circles: every pixel snaps to an integer
 * chunky pixel grid (`PX`) with `imageSmoothingEnabled = false`.
 */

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
]);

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
  '-': ['...', '...', 'XXX', '...', '...'],
  '→': ['..X.', '...X', 'XXXX', '...X', '..X.'],
  '★': ['..X..', '.XXX.', 'XXXXX', '.X.X.', 'X...X'],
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
  constructor(canvas, { onExplode, onSantaBell, onLaunch, onTownInteract } = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;
    this._onExplode = typeof onExplode === 'function' ? onExplode : null;
    this._onSantaBell = typeof onSantaBell === 'function' ? onSantaBell : null;
    this._onLaunch = typeof onLaunch === 'function' ? onLaunch : null;
    this._onTownInteract = typeof onTownInteract === 'function' ? onTownInteract : null;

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

    // Offscreen cache for static stepped night sky + dither + moon + far skyline
    this._bgCanvas = null;
    this._bgCtx = null;

    // Scene elements
    this._stars = [];
    this._moonPos = { gx: 0, gy: 0 };
    this._shootingStar = null;
    this._nextShootingStarAt = rand(5, 11);

    this._farBuildings = [];
    this._buildings = [];
    this._nextWindowBlinkAt = 0.4;

    // Festive interactive town & snow state
    this._musicPlaying = false;
    this._countdownRemainingMs = Infinity;
    this._isCelebration = false;
    this._snowflakes = [];
    this._snowballs = [];
    this._townPopups = [];
    this._townNotes = [];
    this._townChimneyPuffs = [];
    this._townProps = [];
    this._villagers = [];
    this._snowmen = [];
    this._garlandSwags = [];
    this._streetlamps = [];
    this._treeWaveUntil = -1;
    this._bellRingTimer = 0;
    this._bannerFlashUntil = -1;
    this._crowdCheerUntil = -1;
    this._carolerNoteTimer = 0;
    this._chimneyTimer = 0;
    this._nextVillagerBubbleAt = rand(1.4, 2.8);
    this._nextVillager360BubbleAt = rand(1.1, 2.3);
    this._wheelBoostUntil = -1;
    this._landmarkGlowUntil = { pagoda: -1, bridge: -1, market: -1, lighthouse: -1 };

    // Fireworks entities
    this._rockets = [];
    this._particles = [];
    this._confetti = [];
    this._flashes = [];
    this._scheduledLaunches = [];
    this._scheduledSubBursts = [];
    this._chargePreview = null;

    // 8-bit Flying Santa & Reindeer Sleigh (flat mode)
    this._santa = null;
    this._nextSantaAt = null;
    this._santaNotes = [];
    this._santaPopups = [];
    this._santaDust = [];

    // 360° Panoramic Pixel Sky Dome & Globe-Orbiting Santa
    this._skyView = {
      enabled: false,
      yawDeg: 0,
      pitchDeg: 18,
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
      speedDegPerSec: 14,
      direction: 'ltr',
      age: 0,
      hopTimer: 0,
      dustTimer: 0,
      nextBellAt: 4.5,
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
      this._motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this._reducedMotion = Boolean(this._motionQuery.matches);
      this._onMotionChange = (e) => {
        this._reducedMotion = Boolean(e.matches);
      };
      if (typeof this._motionQuery.addEventListener === 'function') {
        this._motionQuery.addEventListener('change', this._onMotionChange);
      } else if (typeof this._motionQuery.addListener === 'function') {
        this._motionQuery.addListener(this._onMotionChange);
      }
    }

    this._boundLoop = this._loop.bind(this);

    if (this.canvas) {
      this.canvas.style.imageRendering = 'pixelated';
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

  resize() {
    if (!this.canvas || !this.ctx) return;

    const rect = this.canvas.getBoundingClientRect();
    const fallbackW = typeof window !== 'undefined' ? window.innerWidth : 800;
    const fallbackH = typeof window !== 'undefined' ? window.innerHeight : 600;

    const w = Math.max(1, Math.round(rect.width > 0 ? rect.width : fallbackW));
    const h = Math.max(1, Math.round(rect.height > 0 ? rect.height : fallbackH));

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

  setMode(mode) {
    const nextMode = VALID_MODES.has(mode) ? mode : 'ambient';
    if (this._mode === nextMode) return;
    this._mode = nextMode;

    // Immediately adjust auto-launch cadence so mode transitions feel instant
    if (nextMode === 'celebration') {
      this._nextAutoLaunchAt = this._elapsed + 0.12;
      this._nextConfettiAt = this._elapsed + 0.05;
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

  setMusicPlaying(playing) {
    this._musicPlaying = Boolean(playing);
  }

  setCountdownInfo({ remainingMs = Infinity, isCelebration = false } = {}) {
    this._countdownRemainingMs = Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : Infinity;
    this._isCelebration = Boolean(isCelebration);
  }

  _pickVillagerBubbleText(villager) {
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
    const proj = this._projectSky(azDeg, elDeg);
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
    this._pinParticlesToSky(pStartIdx, azDeg, elDeg);
  }

  hitTestTownProp(clientX, clientY) {
    if (!this.canvas) return false;
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    if (this._skyView.enabled) {
      return this._findSky360PropAt(lx, ly) !== null;
    }
    return this._findTownPropAt(lx, ly) !== null;
  }

  _findTownPropAt(lx, ly) {
    const pad = 6;
    // Check live patrolling villagers & carolers first so they remain easy to click near the tree
    const groundY = (this._rows - 2) * PX;
    for (let i = this._villagers.length - 1; i >= 0; i--) {
      const v = this._villagers[i];
      const vx = v.x;
      const vy = groundY - PX * 5 - (v.jumpY || 0);
      if (lx >= vx - PX * 2 && lx <= vx + PX * 3 && ly >= vy - PX && ly <= groundY + PX) {
        return { type: 'villager', ref: v, cx: vx + PX * 0.5, cy: vy };
      }
    }
    // Check smallest/most specific props first (snowmen pushed last, then banner, bell, tree)
    for (let i = this._townProps.length - 1; i >= 0; i--) {
      const p = this._townProps[i];
      if (lx >= p.x - pad && lx <= p.x + p.w + pad && ly >= p.y - pad && ly <= p.y + p.h + pad) {
        return p;
      }
    }
    return null;
  }

  _findSky360PropAt(lx, ly) {
    const sv = this._skyView;
    const horizon = this._projectSky(sv.yawDeg, 0);
    const hy = snap(horizon.sy);
    const pad = 6;
    const maxAz = sv.fovXDeg * 0.65;

    // 1. Visible villagers & carolers first
    for (let i = this._villagers360.length - 1; i >= 0; i--) {
      const v = this._villagers360[i];
      const p = this._projectSky(v.azDeg, 0);
      if (Math.abs(p.dAz) > maxAz) continue;
      const vy = hy - (v.jumpY || 0);
      if (lx >= p.sx - PX * 3 && lx <= p.sx + PX * 3 && ly >= vy - PX * 7 && ly <= hy + PX * 2) {
        return { type: 'villager', ref: v, az: v.azDeg, sx: p.sx, hy };
      }
    }

    // 2. Visible snowmen
    for (let i = this._snowmen360.length - 1; i >= 0; i--) {
      const sm = this._snowmen360[i];
      const p = this._projectSky(sm.azDeg, 0);
      if (Math.abs(p.dAz) > maxAz) continue;
      if (lx >= p.sx - PX * 3.5 && lx <= p.sx + PX * 3.5 && ly >= hy - PX * 8 && ly <= hy + PX * 2) {
        return { type: 'snowman', ref: sm, az: sm.azDeg, sx: p.sx, hy };
      }
    }

    // 3. All 8 iconic festive compass landmarks
    const landmarks = [
      { type: 'bell', az: 0, halfW: 7 * PX, top: 38 * PX, bot: 2 * PX },
      { type: 'tree', az: 42, halfW: 9 * PX, top: 27 * PX, bot: 2 * PX },
      { type: 'wheel', az: 90, halfW: 12 * PX, top: 26 * PX, bot: 2 * PX },
      { type: 'banner', az: 135, halfW: 14 * PX, top: 18 * PX, bot: 2 * PX },
      { type: 'bridge', az: 180, halfW: 22 * PX, top: 21 * PX, bot: 8 * PX },
      { type: 'market', az: 225, halfW: 15 * PX, top: 16 * PX, bot: 2 * PX },
      { type: 'pagoda', az: 270, halfW: 16 * PX, top: 27 * PX, bot: 2 * PX },
      { type: 'lighthouse', az: 315, halfW: 14 * PX, top: 26 * PX, bot: 2 * PX },
    ];
    for (const lm of landmarks) {
      const p = this._projectSky(lm.az, 0);
      if (Math.abs(p.dAz) > maxAz) continue;
      if (
        lx >= p.sx - lm.halfW - pad &&
        lx <= p.sx + lm.halfW + pad &&
        ly >= hy - lm.top - pad &&
        ly <= hy + lm.bot + pad
      ) {
        return { type: lm.type, az: lm.az, sx: p.sx, hy };
      }
    }
    return null;
  }

  _clickSky360Prop(lx, ly) {
    const prop = this._findSky360PropAt(lx, ly);
    if (!prop) return false;
    const now = this._elapsed;

    if (prop.type === 'tree') {
      this._treeWaveUntil = now + 2.4;
      this._spawnTownPopup360('MERRY XMAS!', 42, 16, '#39ff14');
      this._spawnTownBurst360(42, 9, ['#ffe600', '#ff3b7f', '#39ff14', '#ffffff'], 18);
      this._spawnTownNotes360(42, 10, 4);
      this._spawnSkyRocket(42, rand(28, 42), 'starburst', false, 1.3);
      if (this._rockets.length > 0) {
        this._rockets[this._rockets.length - 1].palette = pick([
          { main: '#ff3b7f', light: '#ff9ec0', dark: '#a3154d' },
          { main: '#39ff14', light: '#b8ffaa', dark: '#138c00' },
          { main: '#ffe600', light: '#fff7a8', dark: '#c78800' },
        ]);
      }
      this._notifyTownInteract('tree');
      return true;
    }

    if (prop.type === 'bell') {
      this._bellRingTimer = 2.0;
      this._spawnTownPopup360('DING DONG!', 0, 21, '#ffe600');
      this._spawnTownBurst360(0, 14, ['#ffe600', '#fff7a8', '#00f5ff', '#ffffff'], 16);
      this._spawnSkyRocket(0, rand(32, 46), 'ring', false, 1.35);
      this._notifyTownInteract('bell');
      return true;
    }

    if (prop.type === 'banner') {
      this._bannerFlashUntil = now + 2.8;
      this._crowdCheerUntil = Math.max(this._crowdCheerUntil, now + 2.6);
      this._spawnTownPopup360('HELLO 2027!', 135, 13, '#00f5ff');
      this._spawnTownBurst360(135, 6, HOLIDAY_LIGHT_COLORS, 20);
      this._scheduledLaunches.push(
        { fireAt: now, isSky3D: true, az: 125, el: 30, pattern: 'six', fast: true, scale: 1.2 },
        { fireAt: now + 0.16, isSky3D: true, az: 135, el: 36, pattern: 'starburst', fast: true, scale: 1.35 },
        { fireAt: now + 0.32, isSky3D: true, az: 145, el: 30, pattern: 'seven', fast: true, scale: 1.2 }
      );
      this._notifyTownInteract('banner');
      return true;
    }

    if (prop.type === 'wheel') {
      this._wheelBoostUntil = now + 3.0;
      this._spawnTownPopup360('FESTIVAL SPIN!', 90, 16, '#00f5ff');
      this._spawnTownBurst360(90, 9, ['#00f5ff', '#ffe600', '#ff3b7f', '#c85cff'], 18);
      this._spawnSkyRocket(90, rand(30, 44), 'starburst', false, 1.25);
      this._notifyTownInteract('wheel');
      return true;
    }

    if (prop.type === 'bridge') {
      this._landmarkGlowUntil.bridge = now + 2.4;
      this._spawnTownPopup360('BAY PARTY!', 180, 14, '#ff3b7f');
      this._spawnTownBurst360(180, 6, HOLIDAY_LIGHT_COLORS, 18);
      this._spawnSkyRocket(180, rand(28, 42), 'willow', false, 1.3);
      this._notifyTownInteract('bridge');
      return true;
    }

    if (prop.type === 'market') {
      this._landmarkGlowUntil.market = now + 2.4;
      this._spawnTownPopup360('HOT COCOA!', 225, 13, '#ffe66d');
      this._spawnTownBurst360(225, 6, ['#ffe600', '#ff3b7f', '#ffffff', '#39ff14'], 16);
      this._spawnSkyRocket(225, rand(26, 40), 'heart', false, 1.25);
      this._notifyTownInteract('market');
      return true;
    }

    if (prop.type === 'pagoda') {
      this._landmarkGlowUntil.pagoda = now + 2.4;
      this._spawnTownPopup360('LUCKY 2027!', 270, 16, '#ffe600');
      this._spawnTownBurst360(270, 9, ['#ffe600', '#ff2e55', '#c85cff', '#ffffff'], 18);
      this._spawnSkyRocket(270, rand(30, 44), 'willow', false, 1.3);
      this._notifyTownInteract('pagoda');
      return true;
    }

    if (prop.type === 'lighthouse') {
      this._landmarkGlowUntil.lighthouse = now + 2.4;
      this._spawnTownPopup360('NORTH POLE!', 315, 16, '#00f5ff');
      this._spawnTownBurst360(315, 10, ['#ff2e55', '#ffffff', '#ffe600', '#00f5ff'], 18);
      this._spawnSkyRocket(315, rand(30, 44), 'ring', false, 1.3);
      this._notifyTownInteract('lighthouse');
      return true;
    }

    if (prop.type === 'snowman') {
      const sm = prop.ref;
      if (sm) {
        sm.hopTimer = 0.65;
        let targetAz = normalizeYaw(sm.azDeg + (Math.random() < 0.5 ? 16 : -16));
        let bestDist = Infinity;
        for (const other of this._snowmen360) {
          if (other === sm) continue;
          const d = Math.abs(shortestDelta(sm.azDeg, other.azDeg));
          if (d < bestDist && d <= 48) {
            bestDist = d;
            targetAz = other.azDeg;
          }
        }
        const deltaAz = shortestDelta(sm.azDeg, targetAz);
        this._snowballs360.push({
          startAz: sm.azDeg,
          endAz: targetAz,
          deltaAz,
          az: sm.azDeg,
          yOffPx: PX * 3,
          arcPx: clamp(Math.abs(deltaAz) * 2.4, 42, 96),
          age: 0,
          life: clamp(Math.abs(deltaAz) / 36, 0.5, 0.95),
        });
      }
      this._spawnTownPopup360('SNOWBALL!', prop.az, 8, '#ffffff');
      this._notifyTownInteract('snowman');
      return true;
    }

    if (prop.type === 'villager') {
      this._crowdCheerUntil = Math.max(this._crowdCheerUntil, now + 2.6);
      this._giveVillagerBubble(prop.ref);
      const cheerText = this._isCelebration || Math.random() < 0.45 ? 'HAPPY 2027!' : 'HOORAY!';
      this._spawnTownPopup360(cheerText, prop.az, 10, '#ff3b7f');
      this._spawnTownNotes360(prop.az, 4, 5);
      this._spawnTownBurst360(prop.az, 4, ['#ffe600', '#ff3b7f', '#00f5ff', '#39ff14'], 12);
      this._notifyTownInteract('villager');
      return true;
    }

    return false;
  }

  clickTownProp(clientX, clientY) {
    if (!this.canvas) return false;
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    if (this._skyView.enabled) {
      return this._clickSky360Prop(lx, ly);
    }
    const prop = this._findTownPropAt(lx, ly);
    if (!prop) return false;

    const now = this._elapsed;
    if (prop.type === 'tree') {
      this._treeWaveUntil = now + 2.2;
      this._spawnTownPopup('MERRY XMAS!', prop.cx, prop.y - PX * 3, '#39ff14');
      this._spawnTownBurst(prop.cx, prop.y + PX * 2, ['#ffe600', '#ff3b7f', '#39ff14', '#ffffff'], 16);
      this._spawnTownNotes(prop.cx, prop.y + PX * 3, 4);
      const colors = [
        { main: '#ff3b7f', light: '#ff9ec0', dark: '#a3154d' },
        { main: '#39ff14', light: '#b8ffaa', dark: '#138c00' },
        { main: '#ffe600', light: '#fff7a8', dark: '#c78800' },
      ];
      this._spawnRocket(
        clamp(prop.cx, PX * 10, this._width - PX * 10),
        clamp(this._skylineTopPx - PX * 14, this._height * 0.14, this._height * 0.36),
        'starburst',
        false,
        1.25
      );
      if (this._rockets.length > 0) {
        this._rockets[this._rockets.length - 1].palette = pick(colors);
      }
      this._notifyTownInteract('tree');
      return true;
    }

    if (prop.type === 'bell') {
      this._bellRingTimer = 1.8;
      this._spawnTownPopup('DING DONG!', prop.cx, prop.y - PX * 3, '#ffe600');
      this._spawnTownBurst(prop.cx, prop.bellY, ['#ffe600', '#fff7a8', '#00f5ff', '#ffffff'], 14);
      this._spawnRocket(
        clamp(prop.cx, PX * 10, this._width - PX * 10),
        clamp(this._skylineTopPx - PX * 16, this._height * 0.14, this._height * 0.34),
        'ring',
        false,
        1.3
      );
      this._notifyTownInteract('bell');
      return true;
    }

    if (prop.type === 'banner') {
      this._bannerFlashUntil = now + 2.6;
      this._crowdCheerUntil = Math.max(this._crowdCheerUntil, now + 2.4);
      this._spawnTownPopup('HELLO 2027!', prop.cx, prop.y - PX * 4, '#00f5ff');
      this._spawnTownBurst(prop.cx, prop.y + prop.h * 0.5, HOLIDAY_LIGHT_COLORS, 18);
      for (let i = -1; i <= 1; i++) {
        this._scheduledLaunches.push({
          fireAt: now + (i + 1) * 0.16,
          tx: clamp(prop.cx + i * PX * 18, PX * 10, this._width - PX * 10),
          ty: clamp(this._skylineTopPx - PX * (14 + (i === 0 ? 6 : 2)), this._height * 0.12, this._height * 0.38),
          pattern: i === -1 ? 'six' : i === 1 ? 'seven' : 'starburst',
          fast: true,
          scale: i === 0 ? 1.35 : 1.15,
        });
      }
      this._notifyTownInteract('banner');
      return true;
    }

    if (prop.type === 'snowman') {
      const sm = prop.ref;
      if (sm) {
        sm.hopTimer = 0.65;
        // Aim snowball toward another snowman if present, else arc playfully across plaza
        const others = this._snowmen.filter((o) => o !== sm);
        const target = others.length > 0 ? pick(others) : { x: sm.x + (sm.x < this._width * 0.5 ? 140 : -140), y: sm.y };
        const startX = sm.x;
        const startY = sm.y - PX * 3;
        const endX = clamp(target.x + rand(-PX * 2, PX * 2), PX * 4, this._width - PX * 4);
        const endY = (this._rows - 2) * PX - PX * 2;
        this._snowballs.push({
          startX,
          startY,
          endX,
          endY,
          x: startX,
          y: startY,
          age: 0,
          life: clamp(Math.abs(endX - startX) / 260, 0.5, 0.95),
          arcH: clamp(Math.abs(endX - startX) * 0.34, 46, 110),
        });
      }
      this._spawnTownPopup('SNOWBALL!', prop.cx, prop.y - PX * 4, '#ffffff');
      this._notifyTownInteract('snowman');
      return true;
    }

    if (prop.type === 'villager') {
      this._crowdCheerUntil = now + 2.5;
      this._giveVillagerBubble(prop.ref);
      const cheerText = this._isCelebration || Math.random() < 0.45 ? 'HAPPY 2027!' : 'HOORAY!';
      this._spawnTownPopup(cheerText, prop.cx, prop.cy - PX * 4, '#ff3b7f');
      this._spawnTownNotes(prop.cx, prop.cy - PX, 5);
      this._spawnTownBurst(prop.cx, prop.cy, ['#ffe600', '#ff3b7f', '#00f5ff', '#39ff14'], 12);
      this._notifyTownInteract('villager');
      return true;
    }

    return false;
  }

  _notifyTownInteract(type) {
    if (!this._onTownInteract) return;
    try {
      this._onTownInteract({ type });
    } catch {
      // Keep canvas resilient if listener throws
    }
  }

  setSkyView({ enabled, yawDeg = 0, pitchDeg = 14, fovXDeg = 72, fovYDeg = 58 } = {}) {
    const prevEnabled = this._skyView.enabled;
    const nextEnabled = Boolean(enabled);
    const nextYaw = normalizeYaw(Number.isFinite(yawDeg) ? yawDeg : 0);
    const nextPitch = clamp(Number.isFinite(pitchDeg) ? pitchDeg : 14, -12, 82);
    const nextFovX = clamp(Number.isFinite(fovXDeg) ? fovXDeg : 72, 30, 130);
    const nextFovY = clamp(Number.isFinite(fovYDeg) ? fovYDeg : 58, 24, 120);

    this._skyView.enabled = nextEnabled;
    this._skyView.yawDeg = nextYaw;
    this._skyView.pitchDeg = nextPitch;
    this._skyView.fovXDeg = nextFovX;
    this._skyView.fovYDeg = nextFovY;

    if (nextEnabled && !prevEnabled) {
      // Smoothly spawn globe-orbiting Santa nearby so users spot him quickly!
      if (!this._santa360.active) {
        this._santa360.active = true;
        this._santa360.azDeg = normalizeYaw(nextYaw + 26);
        this._santa360.baseElDeg = clamp(nextPitch + 8, 24, 44);
        this._santa360.elDeg = this._santa360.baseElDeg;
        this._santa360.speedDegPerSec = 14;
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

    // 180 deterministic spherical stars across (0..360° az, 4..88° el)
    this._skyStars = [];
    for (let i = 0; i < 180; i++) {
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
    for (let i = 0; i < 62; i++) {
      const az = (i / 62) * 360 + (rng() - 0.5) * 6;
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
      const nearNE = Math.abs(shortestDelta(az, 42)) < 10;
      const nearEast = Math.abs(shortestDelta(az, 90)) < 13;
      const nearSE = Math.abs(shortestDelta(az, 135)) < 12;
      const nearSouth = Math.abs(shortestDelta(az, 180)) < 20;
      const nearSW = Math.abs(shortestDelta(az, 225)) < 12;
      const nearWest = Math.abs(shortestDelta(az, 270)) < 16;
      const nearNW = Math.abs(shortestDelta(az, 315)) < 11;
      if (nearNorth || nearNE || nearEast || nearSE || nearSouth || nearSW || nearWest || nearNW) continue;

      const isFar = i % 3 === 0 || rng() < 0.28;
      const heightCells = isFar ? 4 + Math.floor(rng() * 9) : 6 + Math.floor(rng() * 13);
      const windows = [];
      if (!isFar) {
        const wRows = Math.floor(heightCells / 2);
        for (let r = 1; r < wRows; r++) {
          if (rng() < 0.68) {
            windows.push({
              cx: rng() < 0.5 ? 0 : 1,
              ry: r * 2,
              color: WINDOW_COLORS[Math.floor(rng() * WINDOW_COLORS.length)],
              phase: rng() * Math.PI * 2,
            });
          }
        }
      }
      const hasChimney = !isFar && rng() < 0.28;
      const chimneyH = hasChimney ? 2 + Math.floor(rng() * 2) : 0;
      const hasWreath = !isFar && heightCells >= 7 && rng() < 0.28;
      const wreathRow = hasWreath ? 3 + Math.floor(rng() * Math.max(1, heightCells - 6)) : 0;
      const hasMiniTree = !isFar && heightCells >= 7 && rng() < 0.22;
      const hasCrown = !isFar && heightCells >= 11 && rng() < 0.3;
      const icicles = !isFar && rng() < 0.65 ? [1 + Math.floor(rng() * 2), 1 + Math.floor(rng() * 2)] : [];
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
      if (dAz > 0 && dAz <= 6 && Math.abs(a.heightCells - b.heightCells) <= 5 && rng() < 0.55) {
        this._garlandSwags360.push({
          az0: a.azDeg,
          h0: a.heightCells,
          az1: b.azDeg,
          h1: b.heightCells,
          sagPx: PX * (1.8 + rng() * 1.6),
          phase: rng() * 6,
        });
      }
    }

    // 360° Cozy glowing streetlamps along the snowy promenade
    this._streetlamps360 = [14, 28, 56, 72, 108, 120, 152, 208, 242, 252, 290, 302, 330, 346];

    // 360° Snowmen around the compass
    const snowmanAzimuths = [20, 62, 114, 154, 206, 246, 296, 338];
    this._snowmen360 = snowmanAzimuths.map((azDeg, idx) => ({
      id: `sm360-${idx}`,
      azDeg,
      hatStyle: idx % 2 === 0 ? 'santa' : 'top',
      scarfColor: HOLIDAY_LIGHT_COLORS[idx % HOLIDAY_LIGHT_COLORS.length],
      hopTimer: 0,
    }));

    // 360° Villagers & singing carolers (22 total; carolers near NE Tree, SE 2027 Arch, NW Workshop)
    const coatColors = ['#ff2e55', '#00b8cc', '#39ff14', '#c85cff', '#ff7a00', '#ffe600'];
    const carolerAzimuths = [36, 47, 50, 128, 141, 145, 309, 322];
    const strollerAzimuths = [8, 24, 60, 76, 104, 118, 156, 204, 236, 248, 286, 300, 332, 349];
    this._villagers360 = [];
    carolerAzimuths.forEach((azDeg, idx) => {
      this._villagers360.push({
        azDeg,
        dir: idx % 2 === 0 ? 1 : -1,
        speedDeg: 0,
        coat: coatColors[idx % coatColors.length],
        scarf: HOLIDAY_LIGHT_COLORS[(idx + 2) % HOLIDAY_LIGHT_COLORS.length],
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
        isCaroler: false,
        phase: ci * 1.19,
        jumpY: 0,
        waveArms: false,
        bubble: null,
        lastBubbleText: null,
      });
    });

    // 28 floating glowing 8-bit sky lanterns drifting gently across the 360° night dome
    this._skyLanterns360 = [];
    for (let i = 0; i < 28; i++) {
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
      s.speedDegPerSec = dir === 'ltr' ? 14 : -14;
      s.azDeg = normalizeYaw(this._skyView.yawDeg + (dir === 'ltr' ? -18 : 18));
      s.baseElDeg = clamp(this._skyView.pitchDeg + 4, 18, 52);
      s.elDeg = s.baseElDeg;
      s.age = 0;
      s.hopTimer = 0;
      s.dustTimer = 0;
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
    const isCompact = this._height <= 500;

    // Keep skyline proportional (bottom ~15% to 21%, slightly tighter on short landscape)
    const maxNearH = clamp(Math.floor(rows * (isCompact ? 0.16 : 0.19)), 7, isCompact ? 18 : 26);
    const minNearH = Math.max(4, Math.floor(maxNearH * 0.45));
    const maxFarH = clamp(Math.floor(rows * (isCompact ? 0.19 : 0.23)), 9, isCompact ? 22 : 32);

    // Far silhouette layer
    this._farBuildings = [];
    let fx = 0;
    while (fx < cols) {
      const bw = randInt(7, 16);
      const bh = randInt(Math.max(5, minNearH + 2), maxFarH);
      const hasStep = Math.random() < 0.45 && bw >= 9;
      this._farBuildings.push({
        gx: fx,
        gw: Math.min(bw, cols - fx),
        gh: bh,
        gy: rows - bh,
        hasStep,
      });
      fx += bw - randInt(0, 2);
    }

    // Near foreground festive town skyline with snow caps, icicles, chimneys, wreaths & string lights
    this._buildings = [];
    let nx = 0;
    let highestRoofRow = rows - minNearH;
    const rng = createRng(20271225 + cols * 7);

    while (nx < cols) {
      const bw = 6 + Math.floor(rng() * 8);
      const actualW = Math.min(bw, cols - nx);
      const bh = minNearH + Math.floor(rng() * Math.max(1, maxNearH - minNearH + 1));
      const gy = rows - bh;
      if (gy < highestRoofRow) highestRoofRow = gy;

      const roofStyle = rng();
      const antenna =
        roofStyle < 0.22 && actualW >= 6
          ? {
              gx: nx + Math.floor(actualW / 2),
              height: 2 + Math.floor(rng() * 3),
              blinkPhase: rng() * Math.PI * 2,
            }
          : null;

      const chimney =
        !antenna && roofStyle >= 0.22 && roofStyle < 0.56 && actualW >= 6
          ? {
              gx: nx + 1 + Math.floor(rng() * Math.max(1, actualW - 3)),
              h: 2,
              phase: rng() * Math.PI * 2,
            }
          : null;

      const waterTower =
        !antenna && !chimney && roofStyle >= 0.56 && roofStyle < 0.7 && actualW >= 8
          ? { gx: nx + 1 + Math.floor(rng() * Math.max(1, actualW - 4)) }
          : null;

      const steppedCrown =
        !antenna && !waterTower && roofStyle >= 0.7 && actualW >= 8;

      // Pixel icicles under snow-capped roof eaves
      const icicles = [];
      for (let ix = nx + 1; ix < nx + actualW - 1; ix += 2) {
        if (rng() < 0.48) {
          icicles.push({ gx: ix, len: rng() < 0.35 ? 2 : 1 });
        }
      }

      // Evergreen holiday wreath with red bow on wider facades
      const wreath =
        actualW >= 8 && bh >= 7 && rng() < 0.62
          ? { gx: nx + Math.floor(actualW / 2) - 1, gy: gy + 3 }
          : null;

      // Warm holiday window grid (keep clear of bottom 2-row snowy plaza strip)
      const windows = [];
      for (let wy = gy + 2; wy < rows - 3; wy += 2) {
        for (let wx = nx + 1; wx < nx + actualW - 1; wx += 2) {
          if (wreath && wx >= wreath.gx - 1 && wx <= wreath.gx + 2 && wy >= wreath.gy - 1 && wy <= wreath.gy + 2) {
            continue;
          }
          if (rng() < 0.74) {
            windows.push({
              gx: wx,
              gy: wy,
              lit: rng() < (this._mode === 'celebration' ? 0.78 : 0.52),
              color: WINDOW_COLORS[Math.floor(rng() * WINDOW_COLORS.length)],
            });
          }
        }
      }

      // Subtle glowing indoor mini-tree silhouette on wide ground floors
      const miniTree =
        actualW >= 9 && bh >= 9 && rng() < 0.4
          ? { gx: nx + actualW - 4, gy: rows - 5 }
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
      if (Math.abs(a.gy - b.gy) <= 6 && (i % 2 === 0 || rng() < 0.55)) {
        this._garlandSwags.push({
          x0: (a.gx + a.gw - 1) * PX,
          y0: (a.gy + 1) * PX,
          x1: (b.gx + 1) * PX,
          y1: (b.gy + 1) * PX,
          sag: PX * (1.8 + rng() * 1.4),
          phase: i * 1.3,
        });
      }
    }

    this._skylineTopPx = Math.max(PX * 16, highestRoofRow * PX);
    this._buildTownProps();
    this._buildSnowflakes();
  }

  _buildTownProps() {
    const cols = this._cols;
    const rows = this._rows;
    const isNarrow = this._width < 540;
    const isCompact = this._height <= 500;
    const groundRow = rows - 2;
    const groundY = groundRow * PX;

    // 1. Giant Decorated Christmas Tree (left-center plaza landmark)
    const treeHeightCells = isCompact ? 13 : isNarrow ? 15 : 20;
    const treeCenterCol = clamp(Math.round(cols * (isNarrow ? 0.16 : 0.18)), 7, Math.max(8, cols - 8));
    const treeCx = treeCenterCol * PX;
    const treeBaseW = (isCompact ? 11 : isNarrow ? 11 : 15) * PX;
    const treeTopY = groundY - treeHeightCells * PX;

    const treeProp = {
      type: 'tree',
      id: 'tree',
      cx: treeCx,
      heightCells: treeHeightCells,
      groundY,
      x: treeCx - treeBaseW * 0.55,
      y: treeTopY - PX * 2,
      w: treeBaseW * 1.1,
      h: (treeHeightCells + 2) * PX,
    };

    // 2. Town Hall Clock Tower with Live Countdown Clock & Swinging Holiday Bell (right-center)
    const towerHeightCells = isCompact ? 17 : isNarrow ? 19 : 25;
    const towerCenterCol = clamp(Math.round(cols * (isNarrow ? 0.84 : 0.82)), 8, Math.max(9, cols - 8));
    const towerCx = towerCenterCol * PX;
    const towerW = (isNarrow ? 9 : 11) * PX;
    const towerTopY = groundY - towerHeightCells * PX;
    const bellY = towerTopY + PX * 5;

    const bellProp = {
      type: 'bell',
      id: 'bell',
      cx: towerCx,
      heightCells: towerHeightCells,
      groundY,
      bellY,
      x: towerCx - towerW * 0.6,
      y: towerTopY - PX * 3,
      w: towerW * 1.2,
      h: (towerHeightCells + 3) * PX,
    };

    // 3. Glowing "2027" Festive Arch / Banner spanning town square
    const bannerCx = Math.round(cols * 0.5) * PX;
    const bannerSpanCells = isNarrow ? clamp(Math.floor(cols * 0.36), 20, 26) : clamp(Math.floor(cols * 0.2), 26, 36);
    const bannerW = bannerSpanCells * PX;
    const bannerH = (isCompact ? 10 : isNarrow ? 11 : 13) * PX;
    const bannerTopY = groundY - bannerH;

    const bannerProp = {
      type: 'banner',
      id: 'banner',
      cx: bannerCx,
      groundY,
      spanW: bannerW,
      heightPx: bannerH,
      x: bannerCx - bannerW * 0.5 - PX,
      y: bannerTopY - PX * 2,
      w: bannerW + PX * 2,
      h: bannerH + PX * 2,
    };

    // 4. Cute 8-Bit Snowmen along the snowy plaza
    const snowmanFracs = isNarrow ? [0.31, 0.69] : [0.07, 0.34, 0.66];
    this._snowmen = snowmanFracs.map((frac, idx) => {
      const sx = clamp(Math.round(cols * frac), 3, Math.max(4, cols - 4)) * PX;
      const sm = {
        id: `snowman-${idx}`,
        x: sx,
        y: groundY,
        hatStyle: idx % 2 === 0 ? 'top' : 'santa',
        scarfColor: idx === 0 ? '#ff3b7f' : idx === 1 ? '#00f5ff' : '#39ff14',
        hopTimer: 0,
      };
      return sm;
    });

    // 5. Cozy pixel streetlamps framing the plaza
    const lampFracs = isNarrow ? [0.05, 0.95] : [0.03, 0.28, 0.72, 0.97];
    this._streetlamps = lampFracs.map((frac) => clamp(Math.round(cols * frac), 2, Math.max(3, cols - 3)) * PX);

    // 6. Festive Villagers & Carolers (Santa hats, coats, scarves)
    const villagerCount = isNarrow ? 6 : clamp(Math.floor(cols / 28), 8, 12);
    const carolerCount = isNarrow ? 2 : 3;
    const coatColors = ['#ff2e55', '#00b8cc', '#39ff14', '#c85cff', '#ff7a00', '#ffe600'];
    this._villagers = [];
    for (let i = 0; i < villagerCount; i++) {
      const isCaroler = i < carolerCount;
      const baseX = isCaroler
        ? clamp(treeCx + (i - Math.floor(carolerCount / 2)) * PX * 4 + PX * 8, PX * 4, this._width - PX * 4)
        : rand(PX * 4, Math.max(PX * 8, this._width - PX * 4));
      this._villagers.push({
        x: baseX,
        dir: i % 2 === 0 ? 1 : -1,
        speed: isCaroler ? 0 : rand(14, 26),
        coat: coatColors[i % coatColors.length],
        scarf: HOLIDAY_LIGHT_COLORS[(i + 2) % HOLIDAY_LIGHT_COLORS.length],
        isCaroler,
        phase: i * 1.17,
        jumpY: 0,
        waveArms: false,
        bubble: null,
        lastBubbleText: null,
      });
    }

    // Store clickable bounding boxes (larger props first; snowmen pushed last so they win overlaps)
    this._townProps = [treeProp, bellProp, bannerProp];
    for (const sm of this._snowmen) {
      this._townProps.push({
        type: 'snowman',
        id: sm.id,
        ref: sm,
        cx: sm.x,
        x: sm.x - PX * 3,
        y: groundY - PX * 7,
        w: PX * 6,
        h: PX * 7,
      });
    }
  }

  _buildSnowflakes() {
    const area = Math.max(1, this._width * this._height);
    const target = clamp(Math.round(area / 14500), 48, 92);
    this._snowflakes = [];
    for (let i = 0; i < target; i++) {
      this._snowflakes.push({
        x: rand(0, this._width),
        y: rand(0, this._height),
        vy: rand(18, 46),
        swayAmp: rand(8, 22),
        swayFreq: rand(0.9, 2.1),
        phase: rand(0, Math.PI * 2),
        size: Math.random() < 0.22 ? 2 : 1,
        color: pick(SNOW_COLORS),
      });
    }
  }

  _buildStars() {
    this._stars = [];
    const maxStarRow = Math.max(6, Math.floor(this._skylineTopPx / PX) - 3);
    const areaCells = this._cols * maxStarRow;
    const count = clamp(Math.floor(areaCells / 260), 32, 115);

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

    // 3. Far city skyline silhouette (muted indigo depth layer)
    bctx.fillStyle = '#151238';
    for (const fb of this._farBuildings) {
      bctx.fillRect(fb.gx * PX, fb.gy * PX, fb.gw * PX, fb.gh * PX);
      if (fb.hasStep && fb.gw >= 6) {
        bctx.fillRect((fb.gx + 2) * PX, (fb.gy - 2) * PX, (fb.gw - 4) * PX, 2 * PX);
      }
    }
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

  _spawnSkyRocket(targetAz, targetEl, pattern = 'random', fast = false, scale = 1) {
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
      { startAz, startEl, targetAz: safeTargetAz, targetEl: safeTargetEl, startX: startProj.sx, startY: startProj.sy }
    );
    return rocket;
  }

  _spawnRocket(targetX, targetY, pattern = 'random', fast = false, scale = 1, skySpec = null) {
    if (this._rockets.length >= MAX_ROCKETS) {
      this._rockets.shift();
    }

    const safeScale = clamp(Number.isFinite(scale) ? scale : 1, 1, MAX_SCALE);
    const chargeNorm = clamp((safeScale - 1) / (MAX_SCALE - 1), 0, 1);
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

    if (safeScale >= 1.35) {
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
    const safeScale = clamp(Number.isFinite(scale) ? scale : 1, 1, MAX_SCALE);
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
    const scale = clamp(Number.isFinite(rocket.scale) ? rocket.scale : 1, 1, MAX_SCALE);
    const metrics = this._getScaleMetrics(scale);
    const secondary = pick(PALETTE.filter((p) => p.main !== palette.main));

    // Record sky/rooftop flash (scaled for charged mega shots)
    const baseFlashCells = pattern === 'six' || pattern === 'seven' ? 16 : 13;
    const flash = {
      x,
      y,
      color: palette.main,
      light: palette.light,
      age: 0,
      life: 0.42 * metrics.lifeScale,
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
      case 'starburst':
      default:
        this._burstStarburst(x, y, palette, secondary, metrics);
        break;
    }

    if (isSky3D) {
      this._pinParticlesToSky(pStartIdx, rocket.targetAz, rocket.targetEl);
    }

    // Secondary crackling mini-bursts for charged mega fireworks (scale >= 1.9)
    if (scale >= 1.9) {
      const subCount = this._reducedMotion
        ? 2
        : scale >= 2.5
          ? 5
          : 3;
      const spreadR = this.getChargeBurstRadius(metrics.charge) * 0.68;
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
            scale,
          });
        } else {
          this._scheduledSubBursts.push({
            fireAt: this._elapsed + 0.18 + i * 0.065 + rand(0, 0.05),
            x: clamp(x + Math.cos(a) * dist, PX * 6, this._width - PX * 6),
            y: clamp(y + Math.sin(a) * dist, PX * 6, this._skylineTopPx - PX * 4),
            palette: pick(PALETTE),
            scale,
          });
        }
      }
    }

    // Trigger town crowd cheer on big bursts or 6/7 fireworks
    if (scale >= 1.5 || pattern === 'six' || pattern === 'seven') {
      this._crowdCheerUntil = Math.max(this._crowdCheerUntil, this._elapsed + (scale >= 2.0 ? 2.4 : 1.4));
    }

    // Throttled audio/event callback (high-scale >= 1.6 bursts always fire boom SFX!)
    const now = performance.now();
    const bypassThrottle = scale >= 1.6;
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

  _burstDigit(x, y, digitKey, primary, secondary, metrics = this._getScaleMetrics(1)) {
    const { scale, velScale, countScale, lifeScale, isMega } = metrics;
    const bitmap = DIGIT_BITMAPS[digitKey];
    if (!bitmap) return;

    const rows = bitmap.length;
    const cols = bitmap[0].length;

    // Vivid high-contrast color choice for "6" (hot pink / orange / cyan) and "7" (gold / lime / cyan)
    const digitPalette =
      digitKey === 'six'
        ? pick([PALETTE[0], PALETTE[4], PALETTE[1], PALETTE[5]])
        : pick([PALETTE[2], PALETTE[3], PALETTE[1], PALETTE[0]]);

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
            ox: (c - (cols - 1) / 2) * cellStep,
            oy: (r - (rows - 1) / 2) * cellStep,
          });
        }
      }
    }

    const accentCount = Math.round((this._reducedMotion ? 6 : 12) * countScale);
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

    // 3. Occasional pixel shooting star (flat mode)
    if (!this._skyView.enabled) {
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

    // 1. Falling crisp pixel snowflakes (flat & 360° sky)
    const activeCount = this._reducedMotion ? Math.floor(this._snowflakes.length * 0.55) : this._snowflakes.length;
    for (let i = 0; i < activeCount; i++) {
      const sf = this._snowflakes[i];
      sf.y += sf.vy * speedFactor * dt;
      if (sf.y > this._height + PX * 2) {
        sf.y = -PX * 2;
        sf.x = rand(0, this._width);
      }
    }

    // 2. Town Hall bell ringing timer
    if (this._bellRingTimer > 0) {
      this._bellRingTimer = Math.max(0, this._bellRingTimer - dt);
    }

    // 3. Snowmen hop timers (flat & 360°)
    for (const sm of this._snowmen) {
      if (sm.hopTimer > 0) {
        sm.hopTimer = Math.max(0, sm.hopTimer - dt);
      }
    }
    for (const sm of this._snowmen360) {
      if (sm.hopTimer > 0) {
        sm.hopTimer = Math.max(0, sm.hopTimer - dt);
      }
    }

    // 4. Flat-mode vs 360°-mode town life
    if (!this._skyView.enabled) {
      // Chimney smoke puffs
      this._chimneyTimer += dt;
      if (this._chimneyTimer >= (this._reducedMotion ? 0.95 : 0.48)) {
        this._chimneyTimer = 0;
        const chimneys = this._buildings.filter((b) => b.chimney);
        if (chimneys.length > 0 && this._townChimneyPuffs.length < 22) {
          const b = pick(chimneys);
          this._townChimneyPuffs.push({
            x: (b.chimney.gx + 0.5) * PX,
            y: (b.gy - 3) * PX,
            vx: rand(5, 14),
            vy: rand(-18, -11),
            age: 0,
            life: rand(1.6, 2.5),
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
            const groundY = (this._rows - 2) * PX;
            this._spawnTownNotes(c.x, groundY - PX * 6, 1);
          }
        }
      }

      // Villagers stroll, cheer & update speech bubbles
      const cheering =
        this._mode === 'celebration' ||
        this._mode === 'countdown_final' ||
        t < this._crowdCheerUntil;
      const minX = PX * 3;
      const maxX = Math.max(PX * 8, this._width - PX * 3);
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
          v.jumpY = Math.max(0, Math.sin(t * 7.5 + v.phase)) * PX * 1.4;
        } else if (this._musicPlaying && v.isCaroler && !this._reducedMotion) {
          v.jumpY = Math.max(0, Math.sin(t * 4.6 + v.phase)) * PX * 0.65;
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

      // Random white 8-bit villager speech bubbles (flat mode)
      if (t >= this._nextVillagerBubbleAt && this._villagers.length > 0) {
        const maxBubbles = this._width < 640 ? 2 : 3;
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
        this._nextVillagerBubbleAt = t + (this._reducedMotion ? rand(3.2, 5.2) : rand(1.8, 3.6));
      }

      // Snowballs flying in playful parabolic arcs
      for (let i = this._snowballs.length - 1; i >= 0; i--) {
        const sb = this._snowballs[i];
        sb.age += dt;
        const u = clamp(sb.age / sb.life, 0, 1);
        sb.x = sb.startX + (sb.endX - sb.startX) * u;
        sb.y = sb.startY + (sb.endY - sb.startY) * u - 4 * u * (1 - u) * sb.arcH;
        if (u >= 1) {
          this._snowballs.splice(i, 1);
          this._spawnTownBurst(sb.endX, sb.endY, SNOW_COLORS, 12);
          this._notifyTownInteract('snowball_splat');
        }
      }
    } else {
      const sv = this._skyView;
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
          const azDeg = useWorkshop ? 318 : pick(chimneys).azDeg;
          const startHCells = useWorkshop ? 10 : pick(chimneys).heightCells + 2;
          this._town360ChimneyPuffs.push({
            azDeg,
            startHCells,
            dyPx: 0,
            vAz: rand(0.4, 1.1),
            vyPx: rand(-18, -11),
            age: 0,
            life: rand(1.6, 2.5),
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
            this._spawnTownNotes360(c.azDeg, 2.2, 1);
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
          v.jumpY = Math.max(0, Math.sin(t * 7.5 + v.phase)) * PX * 1.4;
        } else if (this._musicPlaying && v.isCaroler && !this._reducedMotion) {
          v.jumpY = Math.max(0, Math.sin(t * 4.6 + v.phase)) * PX * 0.65;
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
        const maxBubbles = this._width < 640 ? 2 : 3;
        const visHalf = sv.fovXDeg * 0.44;
        const visible = this._villagers360.filter(
          (v) => Math.abs(shortestDelta(sv.yawDeg, v.azDeg)) <= visHalf
        );
        const speaking = visible.filter((v) => v.bubble);
        if (speaking.length < maxBubbles && visible.length > 0) {
          const speakingSx = speaking.map((s) => this._projectSky(s.azDeg, 0).sx);
          const spaced = visible.filter((v) => {
            if (v.bubble) return false;
            const sx = this._projectSky(v.azDeg, 0).sx;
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

      // 4d. 360° Parabolic snowballs
      for (let i = this._snowballs360.length - 1; i >= 0; i--) {
        const sb = this._snowballs360[i];
        sb.age += dt;
        const u = clamp(sb.age / sb.life, 0, 1);
        sb.az = normalizeYaw(sb.startAz + sb.deltaAz * u);
        sb.yOffPx = PX * 3 + 4 * u * (1 - u) * sb.arcPx;
        if (u >= 1) {
          this._snowballs360.splice(i, 1);
          this._spawnTownBurst360(sb.endAz, 1.5, SNOW_COLORS, 14);
          this._notifyTownInteract('snowball_splat');
        }
      }

      // 4e. 360° Floating glowing sky lanterns
      const lanternFactor = this._reducedMotion ? 0.35 : 1;
      for (const ln of this._skyLanterns360) {
        ln.elDeg += ln.riseSpeed * lanternFactor * dt;
        if (ln.elDeg > 78) {
          ln.elDeg = rand(8, 14);
          ln.azDeg = rand(0, 360);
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

      // 4g. 360° Pixel shooting star
      if (!this._shootingStar360 && t >= this._nextShootingStar360At) {
        const dir = Math.random() < 0.55 ? 1 : -1;
        this._shootingStar360 = {
          az: normalizeYaw(sv.yawDeg + rand(-35, 35)),
          el: rand(30, 68),
          vAz: dir * (this._reducedMotion ? 14 : 24),
          vEl: this._reducedMotion ? -5 : -9,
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

    // 5. Flat-mode town popups & notes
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

    const speed = this._reducedMotion ? rand(82, 102) : rand(92, 124);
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
      maxAutoBells: randInt(2, 3),
      nextBellAt: rand(1.4, 2.5),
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

    // 2. Subtle stepped pixel sky-flash illumination (disabled in reduced motion)
    if (!this._reducedMotion && this._flashes.length > 0) {
      this._renderSkyFlashes(ctx);
    }

    // 3. Twinkling 8-bit stars & occasional shooting star
    this._renderStars(ctx);
    if (this._shootingStar) {
      this._renderShootingStar(ctx, this._shootingStar);
    }

    // 4. Rockets & firework particles (behind foreground city skyline)
    this._renderRockets(ctx);
    this._renderParticles(ctx);

    // 5. Pixel-art festive town skyline + decorations + plaza + villagers + popups
    this._renderSkyline(ctx);

    // 5b. Falling 8-bit pixel snowflakes
    if (this._snowflakes.length > 0) {
      this._renderSnowflakes(ctx);
    }

    // 6. Flying 8-bit Santa & reindeer sleigh + stardust + notes + "HO HO HO!"
    if (this._santaDust.length > 0 || this._santa || this._santaNotes.length > 0 || this._santaPopups.length > 0) {
      this._renderSantaLayer(ctx);
    }

    // 7. Celebration drifting 8-bit pixel confetti sparkles
    if (this._confetti.length > 0) {
      this._renderConfetti(ctx);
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

    // 2. Milky Way pixel dust + 180 spherical stars + constellations (Big Dipper, "6", "7") + Shooting Star + Moon
    this._renderSky360StarsAndConstellations(ctx);
    if (this._shootingStar360) {
      this._renderSky360ShootingStar(ctx);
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

    // 5. Seamless 360° wraparound festive town + promenade + 8 interactive compass landmarks + villagers & bubbles
    const horizon = this._projectSky(this._skyView.yawDeg, 0);
    if (horizon.sy < this._height + 120) {
      this._renderSky360HorizonAndLandmarks(ctx, horizon.sy);
    }

    // 5b. Falling 8-bit pixel snow across 360° sky dome
    if (this._snowflakes.length > 0) {
      this._renderSnowflakes(ctx);
    }

    // 6. Globe-orbiting 8-bit Santa & reindeer sleigh + stardust + notes + "HO HO HO!"
    this._renderSky360SantaLayer(ctx);

    // 7. Celebration drifting 8-bit confetti
    if (this._confetti.length > 0) {
      this._renderConfetti(ctx);
    }

    // 8. Top-most true-to-scale 8-bit cursor charge preview ring
    if (this._chargePreview && this._chargePreview.active) {
      this._renderChargePreview(ctx, this._chargePreview);
    }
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
    const waveRate = this._reducedMotion ? 0.25 : 0.72;
    const ribbons = [
      { azStart: 255, span: 215, baseEl: 26, heightCells: 14, alphaBase: 0.22, offset: 0 },
      { azStart: 120, span: 125, baseEl: 31, heightCells: 11, alphaBase: 0.15, offset: 2.1 },
    ];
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
          ctx.globalAlpha = r.alphaBase * edgeFade * (c === 0 ? 1.15 : c === 3 ? 0.55 : 0.85);
          ctx.fillRect(gx, sy, colW, segH * PX);
        }
      }
    }
    ctx.restore();
  }

  _renderSky360ShootingStar(ctx) {
    const st = this._shootingStar360;
    if (!st) return;
    const stepCount = 6;
    const dirSign = st.vAz >= 0 ? 1 : -1;
    for (let i = 0; i < stepCount; i++) {
      const az = normalizeYaw(st.az - dirSign * i * 0.9);
      const el = st.el - (st.vEl / Math.max(1, Math.abs(st.vAz))) * i * 0.9;
      const p = this._projectSky(az, el);
      if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.62) continue;
      ctx.fillStyle =
        i === 0 ? '#ffffff' : i <= 2 ? '#00f5ff' : i <= 4 ? '#7c8cff' : '#3a4282';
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
      const w = ln.size * PX;
      const h = (ln.size + 1) * PX;
      // Soft stepped warm halo
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#ff9d00';
      ctx.fillRect(gx - PX, gy - PX, w + PX * 2, h + PX * 2);
      // Lantern paper body + glowing candle base
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = ln.color;
      ctx.fillRect(gx, gy, w, h);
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

  _renderSky360HorizonAndLandmarks(ctx, horizonY) {
    const sv = this._skyView;
    const hy = snap(horizonY);
    const lightShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.6);

    // 1. Far horizon indigo silhouette band & dark ground/water base
    if (hy < this._height) {
      ctx.fillStyle = '#07061a';
      ctx.fillRect(0, Math.max(0, hy), this._width, Math.max(0, this._height - Math.max(0, hy)));

      // Shimmering waterfront bay reflections below horizon
      const waterStart = Math.max(hy + PX * 2, 0);
      if (waterStart < this._height) {
        const shimmerTick = Math.floor(this._elapsed * (this._reducedMotion ? 1.2 : 2.6));
        const bayColors = ['#00f5ff', '#ffe600', '#ff3b7f', '#39ff14', '#c85cff'];
        for (let row = 0; row < 14; row++) {
          const wy = hy + (2 + row * 2) * PX;
          if (wy >= this._height) break;
          ctx.fillStyle = row % 2 === 0 ? '#111036' : '#0b0a26';
          ctx.fillRect(0, wy, this._width, PX);

          // Sparkle dashes anchored to azimuth so reflections pan with the world!
          const stepDeg = 8;
          const startBucket = Math.floor((sv.yawDeg - sv.fovXDeg * 0.6) / stepDeg);
          const endBucket = Math.ceil((sv.yawDeg + sv.fovXDeg * 0.6) / stepDeg);
          for (let b = startBucket; b <= endBucket; b++) {
            const az = normalizeYaw(b * stepDeg + ((row * 3) % 7));
            const hash = Math.abs(Math.sin(b * 12.9898 + row * 78.233 + shimmerTick * 0.35));
            if (hash < 0.68) continue;
            const proj = this._projectSky(az, 0);
            ctx.fillStyle = bayColors[Math.floor((hash * 10 + b + row) % bayColors.length)];
            ctx.save();
            ctx.globalAlpha = 0.26;
            ctx.fillRect(snap(proj.sx), wy, PX * (hash > 0.88 ? 3 : 2), PX);
            ctx.restore();
          }
        }

        // Subtle landmark reflection columns shimmering in the bay below all 8 landmarks
        const lmReflect = [
          { az: 0, color: '#00f5ff' },
          { az: 42, color: '#39ff14' },
          { az: 90, color: '#ff3b7f' },
          { az: 135, color: '#ffe600' },
          { az: 180, color: '#ff3b7f' },
          { az: 225, color: '#ffe66d' },
          { az: 270, color: '#c85cff' },
          { az: 315, color: '#ff2e55' },
        ];
        for (const lr of lmReflect) {
          const lp = this._projectSky(lr.az, 0);
          if (Math.abs(lp.dAz) > sv.fovXDeg * 0.6) continue;
          const rx = snap(lp.sx);
          ctx.save();
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = lr.color;
          for (let row = 0; row < 6; row++) {
            const ry = hy + (3 + row * 2) * PX;
            if (ry >= this._height) break;
            const jitter = ((shimmerTick + row) % 3 - 1) * PX;
            const rw = Math.max(PX * 2, (8 - row) * PX);
            ctx.fillRect(rx - Math.floor(rw / 2) + jitter, ry, rw, PX);
          }
          ctx.restore();
        }
      }
    }

    // 1b. 360° Rising chimney smoke puffs (behind rooftops)
    for (const pf of this._town360ChimneyPuffs) {
      const p = this._projectSky(pf.azDeg, 0);
      if (Math.abs(p.dAz) > sv.fovXDeg * 0.62) continue;
      const u = pf.age / pf.life;
      if (u > 0.72 && Math.floor(pf.age * 10) % 2 === 0) continue;
      const py = hy - pf.startHCells * PX + pf.dyPx;
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, (1 - u) * 0.55);
      ctx.fillStyle = u < 0.35 ? '#eef7ff' : '#9aaed8';
      ctx.fillRect(snap(p.sx), snap(py), u > 0.45 ? PX * 2 : PX, PX);
      ctx.restore();
    }

    // 2. Seamless 360° wraparound festive pixel buildings (180 columns, 2° each)
    const minAzOff = -sv.fovXDeg * 0.62;
    const maxAzOff = sv.fovXDeg * 0.62;
    const colW = Math.max(PX * 2, Math.ceil(((2 / sv.fovXDeg) * this._width) / PX) * PX + PX);
    const hasFlashes = this._flashes.length > 0;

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
        // Stepped crown + snow cap
        if (col.hasCrown && colW >= PX * 3) {
          const cx = sx + PX;
          const cw = Math.max(PX, colW - PX * 2);
          ctx.fillStyle = '#0f0c2b';
          ctx.fillRect(cx, by - PX * 2, cw, PX * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx, by - PX * 3, cw, PX);
          ctx.fillStyle = '#b9dcff';
          ctx.fillRect(cx, by - PX * 2, cw, PX);
        }

        // Brick chimney + snow rim
        if (col.hasChimney) {
          const chx = sx + (i % 2 === 0 ? 0 : Math.max(0, colW - PX * 2));
          const chy = by - col.chimneyH * PX;
          ctx.fillStyle = '#7a2335';
          ctx.fillRect(chx, chy, PX * 2, col.chimneyH * PX);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(chx, chy - PX, PX * 2, PX);
        }
      }

      // Rooftop flash reflection from nearby 360° fireworks
      let rimColor = col.isFar ? '#211c52' : '#1c1747';
      if (!col.isFar && hasFlashes) {
        for (const f of this._flashes) {
          if (!f.isSky3D) continue;
          const distAz = Math.abs(shortestDelta(col.azDeg, f.az));
          if (distAz < 26) {
            const strength = 1 - f.age / f.life;
            if (strength > 0.25) {
              rimColor = strength > 0.65 && !this._reducedMotion ? f.light : f.color;
              break;
            }
          }
        }
      }

      // Thick 2-row snowdrift + rim + hanging icicles + full-width string lights on foreground buildings
      if (!col.isFar) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, by - PX, colW, PX);
        ctx.fillStyle = '#b9dcff';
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

      // Blinking golden/cyan pixel windows
      if (!col.isFar) {
        for (const win of col.windows) {
          const on = Math.sin(this._elapsed * 0.8 + win.phase) > -0.35;
          if (!on) continue;
          const wx = sx + Math.min(colW - PX, win.cx * PX);
          const wy = by + win.ry * PX;
          if (wy < hy - PX * 2) {
            ctx.fillStyle = win.color;
            ctx.fillRect(wx, wy, PX, PX);
          }
        }

        // Festive evergreen wreath with red bow on facade
        if (col.hasWreath && colW >= PX * 3) {
          const wx = sx + Math.floor((colW - PX * 3) / 2);
          const wy = by + col.wreathRow * PX;
          if (wy + PX * 3 < hy - PX) {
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

        // Cozy glowing indoor mini-tree on ground floor
        if (col.hasMiniTree && colW >= PX * 3) {
          const mx = sx + Math.floor((colW - PX * 3) / 2);
          const my = hy - PX * 4;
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
      const p0 = this._projectSky(swag.az0, 0);
      const p1 = this._projectSky(swag.az1, 0);
      if (Math.abs(p0.dAz) > sv.fovXDeg * 0.65 && Math.abs(p1.dAz) > sv.fovXDeg * 0.65) continue;
      if (Math.abs(p1.sx - p0.sx) > this._width * 0.6) continue;
      const y0 = hy - (swag.h0 - 1) * PX;
      const y1 = hy - (swag.h1 - 1) * PX;
      const steps = 8;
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

    // 2c. 360° Snowy Town Promenade Strip (leaving open South Bay water cutout under [161°..199°])
    if (hy > -PX * 4 && hy < this._height + PX * 2) {
      const bayL = this._projectSky(161, 0);
      const bayR = this._projectSky(199, 0);
      const drawsSnowSegment = (x0, x1) => {
        const sx0 = snap(Math.max(0, x0));
        const sx1 = snap(Math.min(this._width, x1));
        if (sx1 <= sx0) return;
        ctx.fillStyle = '#dceeff';
        ctx.fillRect(sx0, hy - PX, sx1 - sx0, PX);
        ctx.fillStyle = '#a9d0f5';
        ctx.fillRect(sx0, hy, sx1 - sx0, PX * 2);
      };
      const bayVisible = Math.abs(shortestDelta(sv.yawDeg, 180)) < sv.fovXDeg * 0.72;
      if (!bayVisible || bayR.sx < 0 || bayL.sx > this._width) {
        drawsSnowSegment(0, this._width);
      } else {
        drawsSnowSegment(0, bayL.sx);
        drawsSnowSegment(bayR.sx, this._width);
      }

      // Azimuth-anchored sparkling snow glints along the promenade
      const glintStep = 4;
      const gStart = Math.floor((sv.yawDeg - sv.fovXDeg * 0.58) / glintStep);
      const gEnd = Math.ceil((sv.yawDeg + sv.fovXDeg * 0.58) / glintStep);
      for (let g = gStart; g <= gEnd; g++) {
        const az = normalizeYaw(g * glintStep);
        if (az > 160 && az < 200) continue;
        const gp = this._projectSky(az, 0);
        const lit = (Math.abs(g) + lightShift) % 3 === 0;
        ctx.fillStyle = lit ? '#ffffff' : '#8fbce8';
        ctx.fillRect(snap(gp.sx), hy, PX * 2, PX);
      }
    }

    // 2d. 360° Cozy glowing streetlamps along the promenade
    for (const lampAz of this._streetlamps360) {
      const lp = this._projectSky(lampAz, 0);
      if (Math.abs(lp.dAz) > sv.fovXDeg * 0.62) continue;
      const lx = snap(lp.sx);
      const topY = hy - PX * 8;
      ctx.fillStyle = '#26214f';
      ctx.fillRect(lx, topY, PX, PX * 8);
      ctx.fillRect(lx - PX, hy - PX, PX * 3, PX);
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(lx - PX * 2, topY - PX * 2, PX * 5, PX * 4);
      ctx.restore();
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(lx - PX, topY - PX, PX * 3, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx, topY - PX, PX, PX);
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

    // 3b. 360° Snowmen around the promenade (reusing flat-mode _renderSnowman)
    for (const sm of this._snowmen360) {
      const sp = this._projectSky(sm.azDeg, 0);
      if (Math.abs(sp.dAz) > sv.fovXDeg * 0.62) continue;
      this._renderSnowman(ctx, { ...sm, x: sp.sx }, hy);
    }

    // 3c. 360° Animated Santa-hat villagers & singing carolers
    for (const v of this._villagers360) {
      const vp = this._projectSky(v.azDeg, 0);
      if (Math.abs(vp.dAz) > sv.fovXDeg * 0.62) continue;
      const vx = snap(vp.sx);
      const vy = snap(hy - (v.jumpY || 0));
      ctx.fillStyle = v.coat;
      ctx.fillRect(vx - PX * 0.5, vy - PX * 3, PX * 2, PX * 2.5);
      ctx.fillStyle = v.scarf;
      ctx.fillRect(vx - PX * 0.5, vy - PX * 3, PX * 2, PX * 0.6);
      ctx.fillStyle = '#ffcca8';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 4.5, PX * 2, PX * 1.5);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 5.8, PX * 2, PX * 1.3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 4.8, PX * 2, PX * 0.6);
      ctx.fillRect(vx + (v.dir > 0 ? -PX * 0.8 : PX * 1.4), vy - PX * 5.8, PX * 0.7, PX * 0.7);
      if (v.waveArms) {
        ctx.fillStyle = v.coat;
        ctx.fillRect(vx - PX * 1.2, vy - PX * 4.2, PX * 0.8, PX * 1.5);
        ctx.fillRect(vx + PX * 1.4, vy - PX * 4.2, PX * 0.8, PX * 1.5);
        if (Math.floor(this._elapsed * 10 + v.phase) % 2 === 0) {
          ctx.fillStyle = '#ffe600';
          ctx.fillRect(vx + PX * 1.6, vy - PX * 5, PX * 0.8, PX * 0.8);
        }
      }
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 0.5, PX * 0.8, PX * 0.6);
      ctx.fillRect(vx + PX * 0.7, vy - PX * 0.5, PX * 0.8, PX * 0.6);
    }

    // 3d. 360° Flying parabolic snowballs
    for (const sb of this._snowballs360) {
      const bp = this._projectSky(sb.az, 0);
      if (Math.abs(bp.dAz) > sv.fovXDeg * 0.65) continue;
      const bx = snap(bp.sx);
      const by = snap(hy - sb.yOffPx);
      ctx.fillStyle = '#b9dcff';
      ctx.fillRect(bx - PX * 0.5, by - PX * 0.5, PX * 2, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by - PX * 0.5, PX * 1.5, PX * 1.5);
    }

    // 3e. 360° World-pinned pixel music notes & popups
    const fxPx = this._width < 480 ? 2 : 3;
    for (const n of this._town360Notes) {
      const np = this._projectSky(n.az, n.el);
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
      const pp = this._projectSky(pop.az, pop.el);
      if (Math.abs(pp.dAz) > sv.fovXDeg * 0.62) continue;
      const progress = pop.age / pop.life;
      if (progress > 0.72 && Math.floor(pop.age * 16) % 2 === 0) continue;
      const fill = progress < 0.16 ? '#ffffff' : pop.color;
      this._drawMicroText(ctx, pop.text, pp.sx, pp.sy, fxPx, fill, true);
    }

    // 3f. 360° Readable white 8-bit villager speech bubbles
    for (const v of this._villagers360) {
      if (!v.bubble) continue;
      const vp = this._projectSky(v.azDeg, 0);
      if (Math.abs(vp.dAz) > sv.fovXDeg * 0.56) continue;
      this._renderVillagerSpeechBubble(
        ctx,
        snap(vp.sx) + PX * 0.5,
        snap(hy - (v.jumpY || 0)) - PX * 6,
        v.bubble
      );
    }

    // 4. Crisp horizon compass markers (N / E / S / W bright + NE / SE / SW / NW subtle)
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
    for (const c of cardinals) {
      const p = this._projectSky(c.az, 0);
      if (Math.abs(p.dAz) > sv.fovXDeg * 0.58) continue;
      const cx = snap(p.sx);
      ctx.fillStyle = c.color;
      ctx.fillRect(cx, hy, PX, c.major ? PX * 2 : PX);
      if (hy + PX * 9 < this._height) {
        this._drawMicroText(ctx, c.label, p.sx, hy + PX * 3, c.major ? PX : 2, c.color, false);
      }
    }
  }

  _renderClockTowerLandmark(ctx, hy) {
    // NORTH (0°): Grand Town Hall Countdown Clock Tower with Swinging Golden Holiday Bell
    const p = this._projectSky(0, 0);
    if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.68) return;
    const cx = snap(p.sx);
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.8);

    // Base & main tower shaft
    ctx.fillStyle = '#0c0926';
    ctx.fillRect(cx - PX * 5, hy - PX * 10, PX * 10, PX * 12);
    ctx.fillRect(cx - PX * 4, hy - PX * 24, PX * 8, PX * 14);
    // Side outlines
    ctx.fillStyle = '#2c256e';
    ctx.fillRect(cx - PX * 4, hy - PX * 24, PX, PX * 14);
    ctx.fillRect(cx + PX * 3, hy - PX * 24, PX, PX * 14);
    // Warm arched doorway
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - PX, hy - PX * 4, PX * 2, PX * 4);
    ctx.fillStyle = '#ff7a00';
    ctx.fillRect(cx - PX, hy - PX * 3, PX * 2, PX * 3);
    // Glowing vertical window strips
    ctx.fillStyle = '#ffe600';
    for (let ry = 6; ry <= 14; ry += 3) {
      ctx.fillRect(cx - PX * 2, hy - PX * ry, PX, PX * 2);
      ctx.fillRect(cx + PX, hy - PX * ry, PX, PX * 2);
    }

    // Illuminated Clock Face tracking live countdown to 12:00!
    const faceCol = this._isCelebration
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#00f5ff';
    ctx.fillStyle = faceCol;
    ctx.fillRect(cx - PX * 3, hy - PX * 22, PX * 6, PX * 6);
    ctx.fillStyle = '#fff8d4';
    ctx.fillRect(cx - PX * 2, hy - PX * 21, PX * 4, PX * 4);
    const hCenterX = cx - PX * 0.5;
    const hCenterY = hy - PX * 19.5;
    ctx.fillStyle = '#131033';
    ctx.fillRect(snap(hCenterX), snap(hCenterY), PX, PX);
    if (this._isCelebration) {
      ctx.fillRect(snap(hCenterX), hy - PX * 21, PX, PX * 2);
    } else {
      const remSec = Number.isFinite(this._countdownRemainingMs)
        ? Math.max(0, Math.floor(this._countdownRemainingMs / 1000))
        : 0;
      const handAngle = ((60 - (remSec % 60)) / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.fillRect(
        snap(hCenterX + Math.cos(handAngle) * PX * 1.4),
        snap(hCenterY + Math.sin(handAngle) * PX * 1.4),
        PX,
        PX
      );
      ctx.fillRect(snap(hCenterX), hy - PX * 21, PX, PX);
    }

    // Open belfry pillars + swinging golden Holiday Bell!
    const belfryTop = hy - PX * 29;
    ctx.fillStyle = '#26205c';
    ctx.fillRect(cx - PX * 3, belfryTop, PX, PX * 5);
    ctx.fillRect(cx + PX * 2, belfryTop, PX, PX * 5);
    const ringing = this._bellRingTimer > 0;
    const swingOff = ringing && !this._reducedMotion
      ? Math.round(Math.sin(this._elapsed * 24) * 1.4) * PX
      : 0;
    const bellX = cx - PX + swingOff;
    const bellY = belfryTop + PX;
    ctx.fillStyle = ringing ? '#fff7a8' : '#ffe600';
    ctx.fillRect(bellX, bellY, PX * 2, PX * 2);
    ctx.fillRect(bellX - PX * 0.5, bellY + PX * 2, PX * 3, PX);
    ctx.fillStyle = '#ff9d00';
    ctx.fillRect(bellX + PX * 0.5, bellY + PX * 3, PX, PX);

    // Expanding pixel chime waves when bell is ringing
    if (ringing) {
      const waveR = Math.round(((2.0 - this._bellRingTimer) * 3) % 3 + 1) * PX * 2;
      ctx.save();
      ctx.globalAlpha = clamp(this._bellRingTimer / 2.0, 0.2, 0.85);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(cx - waveR - PX, bellY + PX, PX, PX * 2);
      ctx.fillRect(cx + waveR, bellY + PX, PX, PX * 2);
      ctx.restore();
    }

    // Snow-capped crimson pitched belfry roof & tall spire needle
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(cx - PX * 4, belfryTop - PX, PX * 8, PX * 2);
    ctx.fillRect(cx - PX * 2, belfryTop - PX * 3, PX * 4, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - PX * 4, belfryTop - PX, PX * 8, PX);
    ctx.fillRect(cx - PX * 2, belfryTop - PX * 3, PX * 4, PX);
    ctx.fillStyle = '#00f5ff';
    ctx.fillRect(cx, hy - PX * 36, PX, PX * 4);
    // Blinking top beacon (<= 2 Hz)
    const beacon = Math.floor(this._elapsed * 1.8) % 2 === 0;
    ctx.fillStyle = beacon ? '#ffe600' : '#00f5ff';
    ctx.fillRect(cx, hy - PX * 37, PX, PX);
    if (beacon) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - PX, hy - PX * 37, PX, PX);
      ctx.fillRect(cx + PX, hy - PX * 37, PX, PX);
    }

    // Holiday string lights & non-clamped "2027" micro badge
    for (let i = -3; i <= 2; i++) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(i + 6 + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(cx + i * PX, hy - PX * 24, PX, PX);
    }
    if (hy - PX * 14 > 0) {
      this._drawMicroText(ctx, '2027', cx, hy - PX * 15, 2, '#ffe600', false);
    }
  }

  _renderChristmasTree360Landmark(ctx, hy) {
    // NORTHEAST (42°): Fuller Giant Decorated 8-Bit Christmas Tree with Garland Wave, Star & 5 Gifts
    const p = this._projectSky(42, 0);
    if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.7) return;
    const cx = snap(p.sx);
    const waveActive = this._elapsed < this._treeWaveUntil;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (waveActive ? 2 : 1.6));

    // Sturdy trunk
    ctx.fillStyle = '#6e3d19';
    ctx.fillRect(cx - PX, hy - PX * 3, PX * 2, PX * 4);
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
      const ty = hy - (tr.y + tr.h) * PX;
      const lx = cx - (tr.w * PX) * 0.5;
      ctx.fillStyle = tIdx % 2 === 0 ? '#0b4d24' : '#137338';
      ctx.fillRect(lx, ty, tr.w * PX, tr.h * PX);
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(lx + PX, ty, Math.max(PX, (tr.w - 2) * PX), PX);
      // Snow tips
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx, ty + tr.h * PX - PX, PX, PX);
      ctx.fillRect(lx + (tr.w - 1) * PX, ty + tr.h * PX - PX, PX, PX);
      // Diagonal golden garland (rainbow wave when clicked!) & ornaments
      for (let ox = 1; ox < tr.w - 1; ox++) {
        if ((ox + tIdx) % 3 === 0) {
          ctx.fillStyle = waveActive
            ? HOLIDAY_LIGHT_COLORS[(ox + tIdx + shift) % HOLIDAY_LIGHT_COLORS.length]
            : '#ffe66d';
          ctx.fillRect(lx + ox * PX, ty + PX, PX, PX);
        } else if ((ox + tIdx * 2) % 4 === 1 && tr.h >= 3) {
          ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(ox * 2 + tIdx + shift) % HOLIDAY_LIGHT_COLORS.length];
          ctx.fillRect(lx + ox * PX, ty + PX * 2, PX, PX);
        }
      }
    }
    // Pulsing big golden/white star topper
    const starBright = waveActive || Math.floor(this._elapsed * 1.8) % 2 === 0;
    ctx.fillStyle = starBright ? '#fff7a8' : '#ffe600';
    ctx.fillRect(cx - PX, hy - PX * 25, PX * 2, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, hy - PX * 26, PX, PX * 4);
    ctx.fillRect(cx - PX * 2, hy - PX * 25, PX * 4, PX);
    // 5 colorful wrapped gift boxes
    const gifts = [
      { ox: -6, w: 3, h: 2, box: '#ff3b7f', rib: '#ffe600' },
      { ox: -3, w: 2, h: 2, box: '#00f5ff', rib: '#ff3b7f' },
      { ox: -1, w: 2, h: 3, box: '#39ff14', rib: '#ff2e55' },
      { ox: 1, w: 3, h: 3, box: '#c85cff', rib: '#ffe600' },
      { ox: 4, w: 2, h: 2, box: '#ffe600', rib: '#ff2e55' },
    ];
    for (const g of gifts) {
      const gx = cx + g.ox * PX;
      const gy = hy - g.h * PX;
      ctx.fillStyle = g.box;
      ctx.fillRect(gx, gy, g.w * PX, g.h * PX);
      ctx.fillStyle = g.rib;
      ctx.fillRect(gx + Math.floor(g.w / 2) * PX, gy, PX, g.h * PX);
      ctx.fillRect(gx, gy + PX, g.w * PX, PX);
    }
  }

  _renderFerrisWheelLandmark(ctx, hy) {
    // EAST (90°): Festive Holiday Ferris Wheel with Candy-Cane Legs, Ticket Kiosk & Snowflake Hub
    const p = this._projectSky(90, 0);
    if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.7) return;
    const cx = snap(p.sx);
    const wheelCy = hy - PX * 13;
    const radiusPx = PX * 9;
    const boosted = this._elapsed < this._wheelBoostUntil;
    const bulbShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (boosted ? 2.0 : 1.5));

    // Candy-cane accented A-frame support legs
    for (let s = 0; s <= 13; s++) {
      const off = Math.round((s / 13) * 7) * PX;
      ctx.fillStyle = s % 2 === 0 ? '#ff2e55' : '#ffffff';
      ctx.fillRect(cx - off, wheelCy + s * PX, PX, PX);
      ctx.fillRect(cx + off, wheelCy + s * PX, PX, PX);
    }

    // Snowy festive ticket kiosk at base
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(cx - PX * 3, hy - PX * 4, PX * 6, PX * 4);
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(cx - PX * 2, hy - PX * 3, PX * 4, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - PX * 3, hy - PX * 5, PX * 6, PX);

    // Rotating pixel spokes
    const spinSpeed = this._reducedMotion ? 0.14 : boosted ? 1.35 : 0.42;
    const spin = this._elapsed * spinSpeed;
    const spokeCount = 8;
    ctx.fillStyle = boosted ? '#ffe600' : '#00f5ff';
    for (let i = 0; i < spokeCount; i++) {
      const a = spin + (i / spokeCount) * Math.PI * 2;
      for (let d = 2; d <= 8; d += 2) {
        ctx.fillRect(snap(cx + Math.cos(a) * d * PX), snap(wheelCy + Math.sin(a) * d * PX), PX, PX);
      }
    }

    // Crisp multicolored holiday chasing wheel rim
    const rimSteps = 32;
    for (let i = 0; i < rimSteps; i++) {
      const a = (i / rimSteps) * Math.PI * 2;
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(i + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(snap(cx + Math.cos(a) * radiusPx), snap(wheelCy + Math.sin(a) * radiusPx), PX, PX);
    }

    // Colorful upright neon gondola cabins
    const cabinColors = ['#ff3b7f', '#00f5ff', '#ffe600', '#39ff14', '#c85cff', '#ff7a00', '#00f5ff', '#ff3b7f'];
    for (let i = 0; i < spokeCount; i++) {
      const a = spin + (i / spokeCount) * Math.PI * 2;
      const gx = snap(cx + Math.cos(a) * (radiusPx + PX));
      const gy = snap(wheelCy + Math.sin(a) * (radiusPx + PX));
      ctx.fillStyle = cabinColors[i];
      ctx.fillRect(gx, gy, PX * 2, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx, gy, PX, PX);
    }

    // Spinning snowflake / star hub
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - PX, wheelCy - PX, PX * 2, PX * 2);
    ctx.fillStyle = boosted ? '#ff3b7f' : '#ffe600';
    ctx.fillRect(cx - PX * 2, wheelCy, PX, PX);
    ctx.fillRect(cx + PX, wheelCy, PX, PX);
    ctx.fillRect(cx, wheelCy - PX * 2, PX, PX);
    ctx.fillRect(cx, wheelCy + PX, PX, PX);
  }

  _renderBannerArch360Landmark(ctx, hy) {
    // SOUTHEAST (135°): Grand Candy-Cane "2027" / "★2027★" Festival Arch & Mini Pines
    const p = this._projectSky(135, 0);
    if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.72) return;
    const cx = snap(p.sx);
    const halfW = PX * 11;
    const topY = hy - PX * 14;
    const flashActive = this._elapsed < this._bannerFlashUntil || this._isCelebration;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (flashActive ? 2.0 : 1.5));

    // Mini flanking pine trees outside pillars
    for (const side of [-1, 1]) {
      const tx = cx + side * (halfW + PX * 3);
      ctx.fillStyle = '#6e3d19';
      ctx.fillRect(tx, hy - PX * 2, PX, PX * 2);
      ctx.fillStyle = '#0f6e33';
      ctx.fillRect(tx - PX, hy - PX * 5, PX * 3, PX * 3);
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(tx, hy - PX * 7, PX, PX * 2);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(tx, hy - PX * 8, PX, PX);
    }

    // Twin candy-cane striped pillars + golden caps + wreaths
    for (const px of [cx - halfW, cx + halfW - PX * 2]) {
      for (let py = topY; py < hy; py += PX) {
        const stripe = Math.floor((py - topY) / PX) % 2 === 0;
        ctx.fillStyle = stripe ? '#ff2e55' : '#ffffff';
        ctx.fillRect(px, py, PX * 2, PX);
      }
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(px - PX * 0.5, topY - PX, PX * 3, PX);
      // Small wreath on each pillar
      ctx.fillStyle = '#178a42';
      ctx.fillRect(px - PX * 0.5, topY + PX * 8, PX * 3, PX * 3);
      ctx.fillStyle = '#0c0926';
      ctx.fillRect(px + PX * 0.5, topY + PX * 9, PX, PX);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(px + PX * 0.5, topY + PX * 10, PX, PX);
    }

    // Festive marquee header plate
    const plateH = PX * 7;
    ctx.fillStyle = '#120a33';
    ctx.fillRect(cx - halfW, topY, halfW * 2, plateH);
    for (let lx = cx - halfW; lx < cx + halfW; lx += PX * 2) {
      const cIdx = (Math.floor((lx - (cx - halfW)) / PX) + shift) % HOLIDAY_LIGHT_COLORS.length;
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[cIdx];
      ctx.fillRect(lx, topY, PX, PX);
      ctx.fillRect(lx, topY + plateH - PX, PX, PX);
    }

    // Non-clamped crisp "2027" / "★2027★" micro-pixel sign
    const label = this._isCelebration ? '★2027★' : '2027';
    const textColor = flashActive
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#ffe600';
    this._drawMicroText(ctx, label, cx, topY + PX * 1.6, 3, textColor, false);
  }

  _renderBridgeLandmark(ctx, hy) {
    // SOUTH (180°): Sweeping Festive Bay Suspension Bridge + Wreaths + Holiday Bay Boat
    const pCenter = this._projectSky(180, 0);
    if (Math.abs(pCenter.dAz) > this._skyView.fovXDeg * 0.85) return;

    const pLeft = this._projectSky(170, 0);
    const pRight = this._projectSky(190, 0);
    const pFarL = this._projectSky(160, 0);
    const pFarR = this._projectSky(200, 0);

    const lx = snap(pLeft.sx);
    const rx = snap(pRight.sx);
    const flx = snap(pFarL.sx);
    const frx = snap(pFarR.sx);
    const towerTop = hy - PX * 19;
    const glowing = this._elapsed < this._landmarkGlowUntil.bridge;

    // Bridge road deck + warm golden deck lamps
    const deckY = hy - PX * 5;
    ctx.fillStyle = '#181442';
    ctx.fillRect(flx, deckY, Math.max(PX * 4, frx - flx), PX * 2);
    for (let x = flx; x <= frx; x += PX * 3) {
      if (x >= -PX && x <= this._width + PX) {
        ctx.fillStyle = glowing ? '#00f5ff' : '#ffe600';
        ctx.fillRect(x, deckY - PX, PX, PX);
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x, hy + PX * 3, PX, PX * 2);
        ctx.restore();
      }
    }

    // Twin tall crimson/gold bridge pylons + snow caps + Christmas wreaths
    for (const tx of [lx, rx]) {
      ctx.fillStyle = '#c41f46';
      ctx.fillRect(tx - PX, towerTop, PX * 3, PX * 20);
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(tx, towerTop, PX, PX * 19);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(tx - PX * 2, towerTop + PX * 4, PX * 5, PX);
      ctx.fillRect(tx - PX * 2, towerTop + PX * 10, PX * 5, PX);
      // Snow cap on pylon top
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx - PX * 2, towerTop - PX, PX * 5, PX);
      // Festive evergreen wreath with red bow mounted on pylon
      ctx.fillStyle = '#178a42';
      ctx.fillRect(tx - PX, towerTop + PX * 5, PX * 3, PX * 3);
      ctx.fillStyle = '#c41f46';
      ctx.fillRect(tx, towerTop + PX * 6, PX, PX);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(tx, towerTop + PX * 7, PX, PX);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(tx - PX, towerTop + PX * 6, PX, PX);
      ctx.fillRect(tx + PX, towerTop + PX * 6, PX, PX);
      // Beacon tip (<= 2 Hz)
      const lit = Math.floor(this._elapsed * 1.8) % 2 === 0;
      ctx.fillStyle = lit ? '#ffffff' : '#ffe600';
      ctx.fillRect(tx, towerTop - PX * 2, PX, PX);
    }

    // Parabolic main suspension cable between towers + outer anchor spans
    const spanSteps = 22;
    const bulbShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.6));
    for (let i = 0; i <= spanSteps; i++) {
      const u = i / spanSteps;
      const sx = snap(lx + (rx - lx) * u);
      const sag = 4 * u * (1 - u);
      const cy = snap(towerTop + sag * (deckY - towerTop - PX * 2));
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
    const bp = this._projectSky(boat.azDeg, 0);
    if (Math.abs(bp.dAz) <= this._skyView.fovXDeg * 0.65 && hy + PX * 7 < this._height) {
      const bx = snap(bp.sx);
      const by = hy + PX * 5;
      // Boat hull
      ctx.fillStyle = '#9e112e';
      ctx.fillRect(bx - PX * 5, by, PX * 10, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - PX * 4, by - PX, PX * 8, PX);
      // Warm lit cabin + mini Christmas tree on deck
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(bx - PX * 3, by - PX * 3, PX * 4, PX * 2);
      ctx.fillStyle = '#0f6e33';
      ctx.fillRect(bx + PX * 2, by - PX * 3, PX * 2, PX * 2);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(bx + PX * 2.5, by - PX * 4, PX, PX);
      // Hull string lights
      for (let li = -4; li <= 4; li += 2) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(li + 6 + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(bx + li * PX, by, PX, PX);
      }
      // Subtle trailing wake pixels
      const wakeDir = boat.dir > 0 ? -1 : 1;
      ctx.fillStyle = '#b5feff';
      ctx.fillRect(bx + wakeDir * PX * 6, by + PX, PX * 2, PX);
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillRect(bx + wakeDir * PX * 9, by + PX, PX, PX);
      ctx.restore();
    }
  }

  _renderWinterMarket360Landmark(ctx, hy) {
    // SOUTHWEST (225°): Cozy Winter Holiday Market Stalls & Giant King Snowman
    const p = this._projectSky(225, 0);
    if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.72) return;
    const cx = snap(p.sx);
    const glowing = this._elapsed < this._landmarkGlowUntil.market;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.5));

    // Left & right cozy market stalls with candy-striped awnings
    for (const side of [-1, 1]) {
      const sx = cx + side * PX * 8;
      // Stall wood booth & glowing interior counter
      ctx.fillStyle = '#6e3d19';
      ctx.fillRect(sx - PX * 4, hy - PX * 6, PX * 8, PX * 6);
      ctx.fillStyle = glowing ? '#fff7a8' : '#ffe66d';
      ctx.fillRect(sx - PX * 3, hy - PX * 5, PX * 6, PX * 2);
      // Counter snow edge + gift crates
      ctx.fillStyle = '#9e112e';
      ctx.fillRect(sx - PX * 4, hy - PX * 3, PX * 8, PX);
      ctx.fillStyle = '#ff3b7f';
      ctx.fillRect(sx - PX * 3, hy - PX * 2, PX * 2, PX * 2);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(sx + PX, hy - PX * 2, PX * 2, PX * 2);
      // Candy-striped awning + snow roof + bulbs
      for (let ax = -4; ax <= 3; ax++) {
        ctx.fillStyle = (ax + 4) % 2 === 0 ? '#ff2e55' : '#ffffff';
        ctx.fillRect(sx + ax * PX, hy - PX * 8, PX, PX * 2);
        if (ax % 2 === 0) {
          ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(ax + 6 + shift) % HOLIDAY_LIGHT_COLORS.length];
          ctx.fillRect(sx + ax * PX, hy - PX * 6, PX, PX);
        }
      }
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(sx - PX * 4, hy - PX * 9, PX * 8, PX);
    }

    // Centerpiece Giant King Snowman with Golden Crown!
    const hopOff = glowing && !this._reducedMotion ? Math.round(Math.abs(Math.sin(this._elapsed * 6)) * PX * 2) : 0;
    const ky = hy - hopOff;
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(cx - PX * 3, ky - PX * 4, PX * 6, PX * 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - PX * 2, ky - PX * 4, PX * 4, PX * 3);
    ctx.fillRect(cx - PX * 2, ky - PX * 8, PX * 4, PX * 3);
    ctx.fillStyle = '#ff3b7f';
    ctx.fillRect(cx - PX * 2.5, ky - PX * 5, PX * 5, PX);
    ctx.fillRect(cx + PX * 1.5, ky - PX * 4, PX, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - PX * 1.5, ky - PX * 11, PX * 3, PX * 2);
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(cx, ky - PX * 3, PX, PX);
    ctx.fillRect(cx, ky - PX * 6, PX, PX);
    ctx.fillRect(cx - PX, ky - PX * 10, PX * 0.6, PX * 0.6);
    ctx.fillRect(cx + PX * 0.4, ky - PX * 10, PX * 0.6, PX * 0.6);
    ctx.fillStyle = '#ff7a00';
    ctx.fillRect(cx, ky - PX * 9.5, PX * 1.8, PX * 0.7);
    // Golden crown
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - PX * 1.5, ky - PX * 12, PX * 3, PX);
    ctx.fillRect(cx - PX * 1.5, ky - PX * 13, PX, PX);
    ctx.fillRect(cx - PX * 0.5, ky - PX * 13.5, PX, PX * 1.5);
    ctx.fillRect(cx + PX * 0.5, ky - PX * 13, PX, PX);
  }

  _renderPagodaLandmark(ctx, hy) {
    // WEST (270°): Festive Lantern Pagoda & Twin Neon Holiday Towers
    const p = this._projectSky(270, 0);
    if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.72) return;
    const cx = snap(p.sx);
    const glowing = this._elapsed < this._landmarkGlowUntil.pagoda;
    const bulbShift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.6));

    // Twin flanking neon skyscrapers with holiday light strings
    for (const side of [-1, 1]) {
      const tx = cx + side * PX * 10;
      const tw = PX * 6;
      const th = PX * 20;
      ctx.fillStyle = '#0d0a29';
      ctx.fillRect(tx - tw * 0.5, hy - th, tw, th + PX * 2);
      ctx.fillStyle = glowing ? '#ffe600' : '#c85cff';
      ctx.fillRect(tx - tw * 0.5, hy - th, tw, PX);
      ctx.fillRect(tx - tw * 0.5, hy - th, PX, th);
      ctx.fillRect(tx + tw * 0.5 - PX, hy - th, PX, th);
      // Snow cap
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(tx - tw * 0.5, hy - th - PX, tw, PX);
      for (let bx = 0; bx < 6; bx += 2) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(bx + bulbShift + side + 4) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(tx - tw * 0.5 + bx * PX, hy - th + PX, PX, PX);
      }
      for (let r = 3; r <= 17; r += 3) {
        const lit = Math.floor(this._elapsed * 1.4 + r + side) % 3 !== 0;
        ctx.fillStyle = lit ? (r % 2 === 0 ? '#ff3b7f' : '#ffe600') : '#291e52';
        ctx.fillRect(tx - PX, hy - r * PX, PX, PX);
        ctx.fillRect(tx + PX, hy - r * PX, PX, PX);
      }
    }

    // Festive garland draping between Pagoda and flanking neon towers
    for (const side of [-1, 1]) {
      for (let k = 1; k <= 4; k++) {
        const gx = cx + side * (PX * 3 + k * PX);
        const gy = hy - PX * 16 + (k === 2 || k === 3 ? PX : 0);
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(k + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(gx, gy, PX, PX);
      }
    }

    // 3-tiered crimson & gold Pagoda with hanging lanterns & holiday bulbs
    const tiers = [
      { y: 0, bodyW: 8, bodyH: 6, roofW: 12 },
      { y: 7, bodyW: 6, bodyH: 5, roofW: 10 },
      { y: 13, bodyW: 4, bodyH: 5, roofW: 8 },
    ];
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const tr = tiers[tIdx];
      const by = hy - (tr.y + tr.bodyH) * PX;
      ctx.fillStyle = '#9e112e';
      ctx.fillRect(cx - (tr.bodyW * PX) * 0.5, by, tr.bodyW * PX, tr.bodyH * PX);
      ctx.fillStyle = glowing ? '#fff7a8' : '#ffe600';
      ctx.fillRect(cx - PX, by + PX * 2, PX * 2, PX * 2);
      const ry = by - PX;
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(cx - (tr.roofW * PX) * 0.5, ry, tr.roofW * PX, PX);
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(cx - (tr.roofW * PX) * 0.5, ry - PX, tr.roofW * PX, PX);
      for (let bx = -Math.floor(tr.roofW / 2); bx < Math.floor(tr.roofW / 2); bx += 2) {
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(bx + 10 + tIdx + bulbShift) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(cx + bx * PX, ry + PX, PX, PX);
      }
      // Swaying crimson/gold hanging 8-bit lanterns under eave tips
      const sway = this._reducedMotion ? 0 : Math.floor(this._elapsed * 1.5 + tIdx) % 2 === 0 ? 0 : 1;
      for (const side of [-1, 1]) {
        const lanX = cx + side * Math.floor(tr.roofW / 2) * PX + (side < 0 ? sway : -sway);
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(lanX, ry + PX * 2, PX, PX * 2);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(lanX, ry + PX * 2, PX, PX);
      }
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(cx - (tr.roofW * PX) * 0.5 - PX, ry - PX, PX * 2, PX);
      ctx.fillRect(cx + (tr.roofW * PX) * 0.5 - PX, ry - PX, PX * 2, PX);
    }
    // Golden spire finial
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx, hy - PX * 24, PX, PX * 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, hy - PX * 25, PX, PX);
  }

  _renderNorthPole360Landmark(ctx, hy) {
    // NORTHWEST (315°): Candy-Cane North Pole Lighthouse (with Sweeping Beacon) & Santa's Workshop
    const p = this._projectSky(315, 0);
    if (Math.abs(p.dAz) > this._skyView.fovXDeg * 0.72) return;
    const cx = snap(p.sx);
    const glowing = this._elapsed < this._landmarkGlowUntil.lighthouse;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (glowing ? 2.0 : 1.6));

    // Left: Tall Candy-Cane Lighthouse Tower
    const lhx = cx - PX * 6;
    for (let r = 0; r < 18; r++) {
      const wCells = r < 5 ? 6 : r < 13 ? 4 : 4;
      ctx.fillStyle = r % 3 === 0 ? '#ff2e55' : '#ffffff';
      ctx.fillRect(lhx - (wCells * PX) * 0.5, hy - (r + 1) * PX, wCells * PX, PX);
    }
    // Lantern room + golden beacon dome
    const lanY = hy - PX * 21;
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(lhx - PX * 2, lanY, PX * 4, PX * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lhx - PX, lanY + PX, PX * 2, PX);
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(lhx - PX * 2, lanY - PX, PX * 4, PX);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lhx - PX, lanY - PX * 2, PX * 2, PX);

    // Sweeping stepped pixel golden light beam across the night sky
    const beamDir = Math.sin(this._elapsed * (this._reducedMotion ? 0.35 : 0.9)) >= 0 ? 1 : -1;
    ctx.save();
    ctx.globalAlpha = glowing ? 0.24 : 0.14;
    ctx.fillStyle = '#ffe66d';
    for (let step = 1; step <= 10; step++) {
      const bx = lhx + beamDir * step * PX * 2;
      const spread = Math.ceil(step * 0.45);
      const by = lanY + PX - Math.floor(spread / 2) * PX;
      ctx.fillRect(bx, by, PX * 2, Math.max(PX, spread * PX));
    }
    ctx.restore();

    // Right: Cozy snow-roofed Santa's Workshop cottage with brick chimney & mini tree
    const wx = cx + PX * 5;
    ctx.fillStyle = '#7a2335';
    ctx.fillRect(wx - PX * 5, hy - PX * 7, PX * 10, PX * 7);
    // Warm golden workshop windows & door
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(wx - PX * 3, hy - PX * 5, PX * 2, PX * 2);
    ctx.fillRect(wx + PX, hy - PX * 5, PX * 2, PX * 2);
    ctx.fillStyle = '#0f6e33';
    ctx.fillRect(wx - PX, hy - PX * 3, PX * 2, PX * 3);
    // Roof + thick snowdrift + string lights
    ctx.fillStyle = '#178a42';
    ctx.fillRect(wx - PX * 6, hy - PX * 9, PX * 12, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx - PX * 6, hy - PX * 10, PX * 12, PX);
    for (let lx = -5; lx <= 4; lx += 2) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(lx + 8 + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(wx + lx * PX, hy - PX * 7, PX, PX);
    }
    // Brick chimney with snow rim (puffs smoke in _updateTown!)
    ctx.fillStyle = '#5e1628';
    ctx.fillRect(wx + PX * 2, hy - PX * 12, PX * 2, PX * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx + PX * 2, hy - PX * 13, PX * 2, PX);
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

    for (let i = 0; i < stepCount; i++) {
      const tx = snap(st.x - dirX * i * PX * 1.4);
      const ty = snap(st.y - slopeY * i * PX * 1.4);
      ctx.fillStyle =
        i === 0 ? '#ffffff' : i <= 2 ? '#00f5ff' : i <= 4 ? '#7c8cff' : '#3a4282';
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
    const groundRow = this._rows - 2;
    const groundY = groundRow * PX;

    // 1. Rising cozy chimney smoke puffs (behind rooftops)
    for (const pf of this._townChimneyPuffs) {
      const u = pf.age / pf.life;
      if (u > 0.72 && Math.floor(pf.age * 10) % 2 === 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0.12, (1 - u) * 0.55);
      ctx.fillStyle = u < 0.35 ? '#eef7ff' : '#9aaed8';
      ctx.fillRect(snap(pf.x), snap(pf.y), u > 0.45 ? PX * 2 : PX, PX);
      ctx.restore();
    }

    // 2. Festive buildings with snow-covered roofs, icicles, chimneys, wreaths & holiday string lights
    for (const b of this._buildings) {
      const bx = b.gx * PX;
      const by = b.gy * PX;
      const bw = b.gw * PX;
      const bh = b.gh * PX;

      // Building dark silhouette body
      ctx.fillStyle = '#0a0820';
      ctx.fillRect(bx, by, bw, bh);

      // Stepped art-deco crown + snow cap
      if (b.steppedCrown) {
        const cx = (b.gx + 2) * PX;
        const cw = (b.gw - 4) * PX;
        ctx.fillRect(cx, (b.gy - 2) * PX, cw, 2 * PX);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, (b.gy - 3) * PX, cw, PX);
        ctx.fillStyle = '#b9dcff';
        ctx.fillRect(cx, (b.gy - 2) * PX, cw, PX);
      }

      // Cozy festive brick chimney + snow rim
      if (b.chimney) {
        const chx = b.chimney.gx * PX;
        const chy = (b.gy - b.chimney.h) * PX;
        ctx.fillStyle = '#7a2335';
        ctx.fillRect(chx, chy, PX * 2, b.chimney.h * PX);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(chx - PX * 0.5, chy - PX, PX * 3, PX);
      }

      // Rooftop water tower silhouette + snow lid
      if (b.waterTower) {
        const wx = b.waterTower.gx * PX;
        ctx.fillStyle = '#181442';
        ctx.fillRect(wx, (b.gy - 4) * PX, 3 * PX, 2 * PX);
        ctx.fillRect(wx, (b.gy - 2) * PX, PX, 2 * PX);
        ctx.fillRect(wx + 2 * PX, (b.gy - 2) * PX, PX, 2 * PX);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(wx, (b.gy - 5) * PX, 3 * PX, PX);
      }

      // Radio antenna + blinking festive beacon pixel
      if (b.antenna) {
        const ax = b.antenna.gx * PX;
        const ay = (b.gy - b.antenna.height) * PX;
        ctx.fillStyle = '#1b1642';
        ctx.fillRect(ax, ay, PX, b.antenna.height * PX);
        const beaconLit = Math.sin(this._elapsed * 3.0 + b.antenna.blinkPhase) > 0;
        ctx.fillStyle = beaconLit ? '#ff3b7f' : '#5e1635';
        ctx.fillRect(ax, ay - PX, PX, PX);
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

      // Snow-covered roof drift + shadow lip + icicles
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by - PX, bw, PX);
      ctx.fillStyle = '#b9dcff';
      ctx.fillRect(bx, by, bw, PX);
      ctx.fillStyle = rimColor;
      ctx.fillRect(bx, by + PX, bw, PX);

      // Icicles hanging under eaves
      ctx.fillStyle = '#b5feff';
      for (const ic of b.icicles) {
        ctx.fillRect(ic.gx * PX, by + PX, PX, ic.len * PX);
      }

      // Twinkling holiday string lights along roofline
      for (let lx = b.gx; lx < b.gx + b.gw; lx += 2) {
        const cIdx = (lx + b.lightsOffset + lightShift) % HOLIDAY_LIGHT_COLORS.length;
        ctx.fillStyle = HOLIDAY_LIGHT_COLORS[cIdx];
        ctx.fillRect(lx * PX, by + PX, PX, PX);
      }

      // Lit holiday pixel windows
      for (const win of b.windows) {
        if (!win.lit) continue;
        ctx.fillStyle = win.color;
        ctx.fillRect(win.gx * PX, win.gy * PX, PX, PX);
      }

      // Festive evergreen wreath with red bow on facade
      if (b.wreath) {
        const wx = b.wreath.gx * PX;
        const wy = b.wreath.gy * PX;
        ctx.fillStyle = '#178a42';
        ctx.fillRect(wx, wy, PX * 3, PX * 3);
        ctx.fillStyle = '#0a0820';
        ctx.fillRect(wx + PX, wy + PX, PX, PX);
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(wx + PX, wy + PX * 2, PX, PX);
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(wx, wy + PX, PX, PX);
        ctx.fillRect(wx + PX * 2, wy + PX, PX, PX);
      }

      // Cozy glowing indoor mini-tree silhouette on wider ground floors
      if (b.miniTree) {
        const mx = b.miniTree.gx * PX;
        const my = b.miniTree.gy * PX;
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(mx, my - PX, PX * 3, PX * 4);
        ctx.fillStyle = '#0f6e33';
        ctx.fillRect(mx + PX, my - PX, PX, PX);
        ctx.fillRect(mx, my, PX * 3, PX);
        ctx.fillRect(mx, my + PX, PX * 3, PX);
        ctx.fillStyle = '#ff3b7f';
        ctx.fillRect(mx + PX, my, PX, PX);
      }
    }

    // 3. Catenary festive garland swags between neighboring buildings
    for (const swag of this._garlandSwags) {
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const sx = snap(swag.x0 + (swag.x1 - swag.x0) * u);
        const sag = 4 * u * (1 - u) * swag.sag;
        const sy = snap(swag.y0 + (swag.y1 - swag.y0) * u + sag);
        ctx.fillStyle = i % 2 === 0 ? '#1b3b2e' : HOLIDAY_LIGHT_COLORS[(Math.floor(i + lightShift + swag.phase) % HOLIDAY_LIGHT_COLORS.length + HOLIDAY_LIGHT_COLORS.length) % HOLIDAY_LIGHT_COLORS.length];
        ctx.fillRect(sx, sy, PX, PX);
      }
    }

    // 4. Snowy Town Plaza ground strip
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(0, groundY, this._width, PX);
    ctx.fillStyle = '#a9d0f5';
    ctx.fillRect(0, groundY + PX, this._width, Math.max(PX, this._height - (groundY + PX)));
    // Subtle festive snow sparkle dots
    for (let sx = 0; sx < this._width; sx += PX * 6) {
      const lit = ((sx / PX + lightShift) % 3) === 0;
      ctx.fillStyle = lit ? '#ffffff' : '#8fbce8';
      ctx.fillRect(sx, groundY + PX, PX * 2, PX);
    }

    // 5. Cozy glowing pixel streetlamps
    for (const lx of this._streetlamps) {
      const topY = groundY - PX * 8;
      ctx.fillStyle = '#26214f';
      ctx.fillRect(lx, topY, PX, PX * 8);
      ctx.fillRect(lx - PX, groundY - PX, PX * 3, PX);
      // Warm glowing lantern halo
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(lx - PX * 2, topY - PX * 2, PX * 5, PX * 4);
      ctx.restore();
      ctx.fillStyle = '#ffe66d';
      ctx.fillRect(lx - PX, topY - PX, PX * 3, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx, topY - PX, PX, PX);
    }

    // 6. Major Town Landmarks (Tree, Clock Tower w/ Bell, 2027 Festive Arch)
    for (const p of this._townProps) {
      if (p.type === 'banner') {
        this._renderBannerArch(ctx, p, groundY);
      } else if (p.type === 'tree') {
        this._renderChristmasTreeLandmark(ctx, p, groundY);
      } else if (p.type === 'bell') {
        this._renderTownClockTower(ctx, p, groundY);
      }
    }

    // 7. Cute 8-bit Snowmen
    for (const sm of this._snowmen) {
      this._renderSnowman(ctx, sm, groundY);
    }

    // 8. Animated Festive Villagers & Carolers
    this._renderVillagers(ctx, groundY);

    // 9. Flying parabolic snowballs
    this._renderSnowballs(ctx);

    // 10. Floating pixel music notes & crisp MICRO_FONT town popups
    this._renderTownEffects(ctx);

    // 11. Readable white 8-bit villager speech bubbles (top-most over town props)
    for (const v of this._villagers) {
      if (!v.bubble) continue;
      this._renderVillagerSpeechBubble(
        ctx,
        snap(v.x) + PX * 0.5,
        snap(groundY - (v.jumpY || 0)) - PX * 6,
        v.bubble
      );
    }
  }

  _renderSnowflakes(ctx) {
    const t = this._elapsed;
    const count = this._reducedMotion ? Math.floor(this._snowflakes.length * 0.55) : this._snowflakes.length;
    for (let i = 0; i < count; i++) {
      const sf = this._snowflakes[i];
      const sway = this._reducedMotion ? 0 : Math.sin(t * sf.swayFreq + sf.phase) * sf.swayAmp;
      const gx = snap(sf.x + sway);
      const gy = snap(sf.y);
      ctx.fillStyle = sf.color;
      ctx.fillRect(gx, gy, sf.size * PX, sf.size * PX);
    }
  }

  _renderChristmasTreeLandmark(ctx, prop, groundY) {
    const cx = snap(prop.cx);
    const heightCells = prop.heightCells;
    const waveActive = this._elapsed < this._treeWaveUntil;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (waveActive ? 6 : 1.8));

    // Sturdy trunk
    ctx.fillStyle = '#6e3d19';
    ctx.fillRect(cx - PX, groundY - PX * 2, PX * 2, PX * 2);

    // Layered pine tiers (wider at bottom, pointed top)
    const tierCount = heightCells >= 18 ? 6 : 5;
    const startYCells = 2;
    const tierH = Math.max(2, Math.floor((heightCells - startYCells) / tierCount));
    for (let i = 0; i < tierCount; i++) {
      const yCells = startYCells + i * tierH;
      const halfCols = Math.max(1, (tierCount - i) + (heightCells >= 18 ? 1 : 0));
      const wPx = halfCols * 2 * PX;
      const tx = cx - halfCols * PX;
      const ty = groundY - (yCells + tierH) * PX;

      ctx.fillStyle = i % 2 === 0 ? '#0b4d24' : '#137338';
      ctx.fillRect(tx, ty, wPx, tierH * PX);
      ctx.fillStyle = '#28c75e';
      ctx.fillRect(tx + PX, ty, Math.max(PX, wPx - PX * 2), PX);

      // Snow-dusted pine branch tips
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx, ty + tierH * PX - PX, PX, PX);
      ctx.fillRect(tx + wPx - PX, ty + tierH * PX - PX, PX, PX);

      // Diagonal golden garland & twinkling ornaments
      for (let ox = 1; ox < halfCols * 2 - 1; ox++) {
        const bx = tx + ox * PX;
        const onGarland = (ox + i) % 3 === 0;
        if (onGarland) {
          ctx.fillStyle = waveActive
            ? HOLIDAY_LIGHT_COLORS[(ox + i + shift) % HOLIDAY_LIGHT_COLORS.length]
            : '#ffe66d';
          ctx.fillRect(bx, ty + PX, PX, PX);
        } else if ((ox + i * 2) % 4 === 1 && tierH >= 3) {
          ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(ox * 2 + i + shift) % HOLIDAY_LIGHT_COLORS.length];
          ctx.fillRect(bx, ty + PX * 2, PX, PX);
        }
      }
    }

    // Pulsing golden pixel star topper
    const starY = groundY - (startYCells + tierCount * tierH + 1) * PX;
    const starBright = waveActive || Math.floor(this._elapsed * 2.5) % 2 === 0;
    ctx.fillStyle = starBright ? '#fff7a8' : '#ffe600';
    ctx.fillRect(cx - PX, starY - PX, PX * 2, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, starY - PX * 2, PX, PX * 4);
    ctx.fillRect(cx - PX * 2, starY - PX, PX * 4, PX);

    // Colorful wrapped gift boxes piled at base
    const gifts = [
      { ox: -5, w: 3, h: 2, box: '#ff3b7f', rib: '#ffe600' },
      { ox: -2, w: 2, h: 2, box: '#00f5ff', rib: '#ff3b7f' },
      { ox: 1, w: 3, h: 3, box: '#c85cff', rib: '#ffe600' },
      { ox: 4, w: 2, h: 2, box: '#ffe600', rib: '#ff2e55' },
    ];
    for (const g of gifts) {
      const gx = cx + g.ox * PX;
      const gy = groundY - g.h * PX;
      ctx.fillStyle = g.box;
      ctx.fillRect(gx, gy, g.w * PX, g.h * PX);
      ctx.fillStyle = g.rib;
      ctx.fillRect(gx + Math.floor(g.w / 2) * PX, gy, PX, g.h * PX);
      ctx.fillRect(gx, gy + PX, g.w * PX, PX);
    }
  }

  _renderTownClockTower(ctx, prop, groundY) {
    const cx = snap(prop.cx);
    const hCells = prop.heightCells;
    const bodyW = (this._width < 540 ? 8 : 10) * PX;
    const topY = groundY - hCells * PX;
    const halfW = bodyW * 0.5;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * 2);

    // Main dark brick/indigo tower body
    ctx.fillStyle = '#120e36';
    ctx.fillRect(cx - halfW, topY + PX * 7, bodyW, hCells * PX - PX * 7);
    ctx.fillStyle = '#2c256e';
    ctx.fillRect(cx - halfW, topY + PX * 7, PX, hCells * PX - PX * 7);
    ctx.fillRect(cx + halfW - PX, topY + PX * 7, PX, hCells * PX - PX * 7);

    // Warm arched doorway & side windows
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(cx - PX, groundY - PX * 4, PX * 2, PX * 4);
    ctx.fillStyle = '#ff7a00';
    ctx.fillRect(cx - PX, groundY - PX * 3, PX * 2, PX * 3);

    // Open belfry pillars + swinging golden Holiday Bell!
    const belfryTop = topY + PX * 3;
    ctx.fillStyle = '#26205c';
    ctx.fillRect(cx - halfW + PX, belfryTop, PX, PX * 5);
    ctx.fillRect(cx + halfW - PX * 2, belfryTop, PX, PX * 5);

    const ringing = this._bellRingTimer > 0;
    const swingOff = ringing
      ? Math.round(Math.sin(this._elapsed * 24) * 1.4) * PX
      : 0;
    const bellX = cx - PX + swingOff;
    const bellY = belfryTop + PX;
    ctx.fillStyle = ringing ? '#fff7a8' : '#ffe600';
    ctx.fillRect(bellX, bellY, PX * 2, PX * 2);
    ctx.fillRect(bellX - PX * 0.5, bellY + PX * 2, PX * 3, PX);
    ctx.fillStyle = '#ff9d00';
    ctx.fillRect(bellX + PX * 0.5, bellY + PX * 3, PX, PX);

    // Expanding pixel chime waves when bell is ringing
    if (ringing) {
      const waveR = Math.round(((1.8 - this._bellRingTimer) * 3) % 3 + 1) * PX * 2;
      ctx.save();
      ctx.globalAlpha = clamp(this._bellRingTimer / 1.8, 0.2, 0.85);
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(cx - waveR - PX, bellY + PX, PX, PX * 2);
      ctx.fillRect(cx + waveR, bellY + PX, PX, PX * 2);
      ctx.restore();
    }

    // Snow-capped pitched belfry roof + spire
    ctx.fillStyle = '#9e112e';
    ctx.fillRect(cx - halfW - PX, belfryTop - PX, bodyW + PX * 2, PX * 2);
    ctx.fillRect(cx - halfW + PX, belfryTop - PX * 3, bodyW - PX * 2, PX * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - halfW - PX, belfryTop - PX, bodyW + PX * 2, PX);
    ctx.fillRect(cx - halfW + PX, belfryTop - PX * 3, bodyW - PX * 2, PX);
    ctx.fillStyle = '#00f5ff';
    ctx.fillRect(cx - PX * 0.5, belfryTop - PX * 6, PX, PX * 3);
    ctx.fillStyle = shift % 2 === 0 ? '#ffe600' : '#ffffff';
    ctx.fillRect(cx - PX * 0.5, belfryTop - PX * 7, PX, PX);

    // Illuminated Clock Face tracking countdown proximity to 12:00!
    const faceY = topY + PX * 9;
    const faceCol = this._isCelebration
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#00f5ff';
    ctx.fillStyle = faceCol;
    ctx.fillRect(cx - PX * 3, faceY, PX * 6, PX * 6);
    ctx.fillStyle = '#fff8d4';
    ctx.fillRect(cx - PX * 2, faceY + PX, PX * 4, PX * 4);

    // Clock hands: point straight to 12:00 in celebration, else track minute/hour hand
    const hCenterX = cx - PX * 0.5;
    const hCenterY = faceY + PX * 2.5;
    ctx.fillStyle = '#131033';
    ctx.fillRect(snap(hCenterX), snap(hCenterY), PX, PX);
    if (this._isCelebration) {
      ctx.fillRect(snap(hCenterX), faceY + PX, PX, PX * 2);
    } else {
      const remSec = Number.isFinite(this._countdownRemainingMs)
        ? Math.max(0, Math.floor(this._countdownRemainingMs / 1000))
        : 0;
      const handAngle = ((60 - (remSec % 60)) / 60) * Math.PI * 2 - Math.PI / 2;
      const hx = snap(hCenterX + Math.cos(handAngle) * PX * 1.4);
      const hy = snap(hCenterY + Math.sin(handAngle) * PX * 1.4);
      ctx.fillRect(hx, hy, PX, PX);
      ctx.fillRect(snap(hCenterX), faceY + PX, PX, PX);
    }

    // Festive garland bulbs under clock face
    for (let bx = -halfW; bx < halfW; bx += PX * 2) {
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[(Math.floor((bx + 20) / PX) + shift) % HOLIDAY_LIGHT_COLORS.length];
      ctx.fillRect(cx + bx, faceY + PX * 7, PX, PX);
    }
  }

  _renderBannerArch(ctx, prop, groundY) {
    const cx = snap(prop.cx);
    const halfW = snap(prop.spanW * 0.5);
    const topY = groundY - prop.heightPx;
    const flashActive = this._elapsed < this._bannerFlashUntil || this._isCelebration;
    const shift = this._reducedMotion ? 0 : Math.floor(this._elapsed * (flashActive ? 5 : 1.5));

    // Twin candy-cane striped pillars
    for (const px of [cx - halfW, cx + halfW - PX * 2]) {
      for (let py = topY; py < groundY; py += PX) {
        const stripe = Math.floor((py - topY) / PX) % 2 === 0;
        ctx.fillStyle = stripe ? '#ff2e55' : '#ffffff';
        ctx.fillRect(px, py, PX * 2, PX);
      }
      // Snow cap on pillar top
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(px - PX * 0.5, topY - PX, PX * 3, PX);
    }

    // Festive header banner plate across the pillars
    const plateH = PX * 7;
    ctx.fillStyle = '#120a33';
    ctx.fillRect(cx - halfW, topY, halfW * 2, plateH);
    // Twinkling border lights
    for (let lx = cx - halfW; lx < cx + halfW; lx += PX * 2) {
      const cIdx = (Math.floor(lx / PX) + shift) % HOLIDAY_LIGHT_COLORS.length;
      ctx.fillStyle = HOLIDAY_LIGHT_COLORS[cIdx];
      ctx.fillRect(lx, topY, PX, PX);
      ctx.fillRect(lx, topY + plateH - PX, PX, PX);
    }

    // Crisp micro-pixel "2027" text centered in banner
    const label = this._isCelebration ? '★2027★' : '2027';
    const textCell = this._width < 420 ? 2 : 3;
    const textColor = flashActive
      ? HOLIDAY_LIGHT_COLORS[shift % HOLIDAY_LIGHT_COLORS.length]
      : '#ffe600';
    this._drawMicroText(ctx, label, cx, topY + PX * 1.6, textCell, textColor);
  }

  _renderSnowman(ctx, sm, groundY) {
    const hopOffset = sm.hopTimer > 0 && !this._reducedMotion
      ? Math.round(Math.sin((sm.hopTimer / 0.65) * Math.PI) * PX * 3)
      : 0;
    const x = snap(sm.x);
    const y = groundY - hopOffset;

    // Bottom snowball
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(x - PX * 2, y - PX * 3, PX * 4, PX * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - PX, y - PX * 3, PX * 2, PX * 2);
    // Coal buttons
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(x, y - PX * 2, PX, PX);

    // Scarf
    ctx.fillStyle = sm.scarfColor;
    ctx.fillRect(x - PX * 2, y - PX * 4, PX * 4, PX);
    ctx.fillRect(x + PX, y - PX * 3, PX, PX);

    // Head snowball
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - PX * 1.5, y - PX * 6, PX * 3, PX * 2);
    // Coal eyes + orange carrot nose
    ctx.fillStyle = '#140b2c';
    ctx.fillRect(x - PX, y - PX * 5.5, PX * 0.6, PX * 0.6);
    ctx.fillRect(x + PX * 0.4, y - PX * 5.5, PX * 0.6, PX * 0.6);
    ctx.fillStyle = '#ff7a00';
    ctx.fillRect(x, y - PX * 5, PX * 1.5, PX * 0.6);

    // Hat (classic top hat or Santa hat)
    if (sm.hatStyle === 'santa') {
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(x - PX, y - PX * 7.5, PX * 2, PX * 1.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - PX * 1.5, y - PX * 6.5, PX * 3, PX * 0.8);
      ctx.fillRect(x + PX, y - PX * 7.5, PX * 0.8, PX * 0.8);
    } else {
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(x - PX * 2, y - PX * 6.5, PX * 4, PX * 0.7);
      ctx.fillRect(x - PX, y - PX * 8, PX * 2, PX * 1.6);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(x - PX, y - PX * 7, PX * 2, PX * 0.6);
    }
  }

  _renderVillagers(ctx, groundY) {
    for (const v of this._villagers) {
      const vx = snap(v.x);
      const vy = snap(groundY - (v.jumpY || 0));

      // Winter coat body
      ctx.fillStyle = v.coat;
      ctx.fillRect(vx - PX * 0.5, vy - PX * 3, PX * 2, PX * 2.5);
      // Scarf accent
      ctx.fillStyle = v.scarf;
      ctx.fillRect(vx - PX * 0.5, vy - PX * 3, PX * 2, PX * 0.6);
      // Face
      ctx.fillStyle = '#ffcca8';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 4.5, PX * 2, PX * 1.5);
      // Red & white Santa hat
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 5.8, PX * 2, PX * 1.3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 4.8, PX * 2, PX * 0.6);
      ctx.fillRect(vx + (v.dir > 0 ? -PX * 0.8 : PX * 1.4), vy - PX * 5.8, PX * 0.7, PX * 0.7);
      // Raised cheering arms & tiny sparkler!
      if (v.waveArms) {
        ctx.fillStyle = v.coat;
        ctx.fillRect(vx - PX * 1.2, vy - PX * 4.2, PX * 0.8, PX * 1.5);
        ctx.fillRect(vx + PX * 1.4, vy - PX * 4.2, PX * 0.8, PX * 1.5);
        if (Math.floor(this._elapsed * 10 + v.phase) % 2 === 0) {
          ctx.fillStyle = '#ffe600';
          ctx.fillRect(vx + PX * 1.6, vy - PX * 5, PX * 0.8, PX * 0.8);
        }
      }
      // Little boots
      ctx.fillStyle = '#140b2c';
      ctx.fillRect(vx - PX * 0.5, vy - PX * 0.5, PX * 0.8, PX * 0.6);
      ctx.fillRect(vx + PX * 0.7, vy - PX * 0.5, PX * 0.8, PX * 0.6);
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
      ? this._width < 520 ? 8 : 9
      : this._width < 520 ? 10 : 11;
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
      ctx.fillRect(sx - PX * 0.5, sy - PX * 0.5, PX * 2, PX * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy - PX * 0.5, PX * 1.5, PX * 1.5);
    }
  }

  _renderTownEffects(ctx) {
    const fxPx = this._width < 480 ? 2 : 3;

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
}
