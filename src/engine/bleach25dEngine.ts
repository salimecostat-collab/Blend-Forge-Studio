import { bleachAudio } from './bleachAudio';
import {
  B25_HALF_H,
  B25_HALF_W,
  B25_WORLD_H,
  B25_WORLD_W,
  B25_WORLDS,
  B25WorldTheme,
  b25Hash,
} from './bleach25dWorlds';

export type B25Phase = 'TITLE' | 'PLAYING' | 'VICTORY' | 'DEFEATED';
export type B25HollowKind = 'adjuchas' | 'brute' | 'cero' | 'boss';
export type B25LockKind = 'danger' | 'enemy' | 'puzzle' | 'friend' | 'portal' | 'none';

export interface B25FriendSpec {
  id: string;
  name: string;
  region: string;
  x: number;
  y: number;
  robe: string;
  hair: string;
  accent: string;
  quote: string;
}

export interface B25HudSnapshot {
  phase: B25Phase;
  worldId: number;
  worldName: string;
  worldSubtitle: string;
  totalWorlds: number;
  worldScaleLabel: string;
  worldsCleared: number;
  difficulty: number;
  weatherLabel: string;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  stamina: number;
  maxStamina: number;
  bankaiCharge: number;
  bankaiActive: boolean;
  bankaiTimeLeft: number;
  rescuedCount: number;
  totalFriends: number;
  puzzlesSolved: number;
  totalPuzzles: number;
  orbs: number;
  hollowsDefeated: number;
  score: number;
  regionName: string;
  comboCount: number;
  bossName: string | null;
  bossHpPct: number;
  lockTargetKind: B25LockKind;
  lockTargetLabel: string | null;
  dangerAlert: boolean;
  promptText: string | null;
  toastText: string | null;
  toastSub: string | null;
  isGliding: boolean;
  gamepadConnected: boolean;
  gamepadName: string | null;
  showIdleHint: boolean;
  soulFever: boolean;
  bossEnraged: boolean;
  perfectDodges: number;
  damageFlash: number;
  speedFlash: number;
  playerX: number;
  playerY: number;
  nearestFriend: { name: string; distance: number; color: string } | null;
  portalReady: boolean;
  minimapItems: {
    x: number;
    y: number;
    color: string;
    kind: 'friend' | 'freed' | 'hollow' | 'boss' | 'puzzle' | 'orb' | 'portal' | 'bell' | 'crystal';
    label?: string;
  }[];
}

export interface B25Input {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  dash: boolean;
  attack: boolean;
  getsuga: boolean;
  bankai: boolean;
  interact: boolean;
  warp: boolean;
}

// Re-exported for Minimap & external callers (60x larger area than original 4200x3400)
export const WORLD_W = B25_WORLD_W;
export const WORLD_H = B25_WORLD_H;
const HALF_W = B25_HALF_W;
const HALF_H = B25_HALF_H;
const PROP_CELL = 360;
const GRASS_CELL = 210;

const BASE_FRIEND_TEMPLATES = [
  {
    id: 'rukia',
    name: 'Rukia Kuchiki',
    region: 'Northern Shrine',
    dirX: 0,
    dirY: -0.68,
    robe: '#1e2433',
    hair: '#0f172a',
    accent: '#38bdf8',
    quote: 'You carved your way through the entire realm!',
  },
  {
    id: 'orihime',
    name: 'Orihime Inoue',
    region: 'Eastern Sanctuary',
    dirX: 0.66,
    dirY: -0.18,
    robe: '#f8fafc',
    hair: '#ea580c',
    accent: '#f472b6',
    quote: 'Kurosaki-kun! Your blade shone so bright!',
  },
  {
    id: 'chad',
    name: 'Chad (Yasutora)',
    region: 'Western Wastes',
    dirX: -0.68,
    dirY: -0.15,
    robe: '#334155',
    hair: '#1c1917',
    accent: '#f59e0b',
    quote: 'My fists are with you in every world.',
  },
  {
    id: 'uryu',
    name: 'Uryu Ishida',
    region: 'Southeast Cliffs',
    dirX: 0.56,
    dirY: 0.58,
    robe: '#e2e8f0',
    hair: '#1e293b',
    accent: '#60a5fa',
    quote: 'Impressive precision—every threat tracked!',
  },
  {
    id: 'renji',
    name: 'Renji Abarai',
    region: 'Boss Citadel',
    dirX: -0.58,
    dirY: 0.58,
    robe: '#111827',
    hair: '#dc2626',
    accent: '#ef4444',
    quote: 'Let us tear through the next Senkaimon gate!',
  },
];

interface FriendEntity {
  spec: B25FriendSpec;
  rescued: boolean;
  cageHp: number;
  maxCageHp: number;
}

interface HollowEntity {
  id: number;
  kind: B25HollowKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  cooldown: number;
  windup: number;
  ceroCharge: number;
  slamWarn: number;
  stunTimer: number;
  homeX: number;
  homeY: number;
}

interface PillarEntity {
  id: number;
  puzzleId: number;
  friendId: string;
  x: number;
  y: number;
  color: string;
  lit: boolean;
}

interface CrystalEntity {
  id: number;
  puzzleId: number;
  x: number;
  y: number;
  color: string;
  active: boolean;
  hitFlash: number;
}

interface PlateEntity {
  id: number;
  puzzleId: number;
  x: number;
  y: number;
  color: string;
  pressed: boolean;
  timer: number;
}

interface BellEntity {
  x: number;
  y: number;
  rung: boolean;
  swing: number;
}

interface PondSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
  bridge: boolean;
}

interface SanctuarySpec {
  x: number;
  y: number;
  radius: number;
  color: string;
  kind: 'shrine' | 'citadel' | 'crossroads' | 'sanctum' | 'cliffs';
}

interface OrbEntity {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

interface WaveProj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  life: number;
  maxLife: number;
  bankai: boolean;
  hitIds: Set<number>;
}

interface CeroProj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  radius: number;
}

interface Afterimage {
  x: number;
  y: number;
  z: number;
  facing: number;
  life: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  glow?: boolean;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatNum {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big?: boolean;
}

interface WeatherDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  phase: number;
}

interface SlashTrail {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  heavy: boolean;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

interface ImpactSpark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  len: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Renderable {
  y: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

export class Bleach25DEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHud: (hud: B25HudSnapshot) => void;
  private raf = 0;
  private disposed = false;
  private lastTime = 0;
  private hudTimer = 0;
  private elapsed = 0;

  private phase: B25Phase = 'TITLE';
  private worldId = 0;
  private worldsCleared = new Set<number>();
  private theme: B25WorldTheme = B25_WORLDS[0];

  private px = 0;
  private py = 240;
  private pz = 0;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private facing = 1;
  private aimAngle = -Math.PI / 2;
  private lookAngle = -Math.PI / 2;
  private lockKind: B25LockKind = 'none';
  private lockX = 0;
  private lockY = -120;
  private lockLabel: string | null = null;
  private lockHollowId: number | null = null;
  private dangerAlert = false;
  private dangerAngle = 0;
  private dangerSoundCd = 0;
  private warpCooldown = 0;

  private grounded = true;
  private isGliding = false;
  private walkPhase = 0;
  private dustTimer = 0;
  private squash = 0;

  private hp = 140;
  private maxHp = 140;
  private sp = 100;
  private maxSp = 100;
  private stamina = 100;
  private maxStamina = 100;
  private bankaiCharge = 25;
  private bankaiActive = false;
  private bankaiTimeLeft = 0;
  private score = 0;
  private hollowsDefeated = 0;
  private orbsCollected = 0;
  private comboCount = 0;
  private comboReset = 0;
  private lastComboBanner = 0;

  private attackTimer = 0;
  private attackDur = 0.27;
  private attackCombo = 0;
  private attackHitIds = new Set<number>();
  private dashTimer = 0;
  private dashCooldown = 0;
  private getsugaCooldown = 0;
  private invulnTimer = 0;
  private hitStop = 0;
  private camShake = 0;
  private damageFlash = 0;
  private speedFlash = 0;
  private lightningFlash = 0;
  private lightningTimer = 5.0;
  private trailTimer = 0;
  private inCombat = false;
  private bossRoared = false;
  private bossEnraged = false;
  private slowMoTimer = 0;
  private counterBuff = false;
  private perfectDodges = 0;
  private idleSec = 0;
  private gamepadName: string | null = null;
  private surgeEvent: { x: number; y: number; timer: number; maxTimer: number } | null = null;
  private surgeSpawnCd = 9.0;
  private scarfNodes: { x: number; y: number }[] = Array.from({ length: 5 }, () => ({ x: 0, y: 0 }));

  private camX = 0;
  private camY = 180;
  private camZoom = 1.0;

  private toastText: string | null = null;
  private toastSub: string | null = null;
  private toastTimer = 0;

  private portalX = 0;
  private portalY = -150;
  private sanctuaries: SanctuarySpec[] = [];
  private ponds: PondSpec[] = [];
  private friends: FriendEntity[] = [];
  private hollows: HollowEntity[] = [];
  private pillars: PillarEntity[] = [];
  private crystals: CrystalEntity[] = [];
  private plates: PlateEntity[] = [];
  private bells: BellEntity[] = [];
  private solvedPuzzles = new Set<number>();
  private totalPuzzleCount = 6;
  private orbs: OrbEntity[] = [];
  private waves: WaveProj[] = [];
  private ceroOrbs: CeroProj[] = [];
  private afterimages: Afterimage[] = [];
  private particles: Particle[] = [];
  private rings: ShockRing[] = [];
  private floatNums: FloatNum[] = [];
  private slashTrails: SlashTrail[] = [];
  private lightningBolts: LightningBolt[] = [];
  private impactSparks: ImpactSpark[] = [];
  private weather: WeatherDrop[] = [];
  private ambientMotes: { x: number; y: number; r: number; phase: number; vx: number; vy: number }[] = [];
  private footDustTimer = 0;
  private impactFlash = 0;
  private viewW = 1280;
  private viewH = 720;

  private input: B25Input = {
    up: false,
    down: false,
    left: false,
    right: false,
    jump: false,
    dash: false,
    attack: false,
    getsuga: false,
    bankai: false,
    interact: false,
    warp: false,
  };
  private prev: Record<string, boolean> = {};
  private prevGp: Record<number, boolean> = {};
  private stickX = 0;
  private stickY = 0;
  private gamepadConnected = false;

  private _kd: (e: KeyboardEvent) => void = () => {};
  private _ku: (e: KeyboardEvent) => void = () => {};
  private _blur: () => void = () => {};
  private _ro: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, onHud: (hud: B25HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onHud = onHud;
    this.buildWorld(0);
    this.bindEvents();
    this.resize();
    this.lastTime = performance.now();
    this.emitHud();
    this.loop();
  }

  private resize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(320, parent?.clientWidth ?? window.innerWidth);
    const h = Math.max(240, parent?.clientHeight ?? window.innerHeight);
    this.viewW = w;
    this.viewH = h;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private bindEvents() {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      const c = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c) || ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (c === 'KeyW' || c === 'ArrowUp' || k === 'w' || k === 'arrowup') this.input.up = down;
      if (c === 'KeyS' || c === 'ArrowDown' || k === 's' || k === 'arrowdown') this.input.down = down;
      if (c === 'KeyA' || c === 'ArrowLeft' || k === 'a' || k === 'arrowleft') this.input.left = down;
      if (c === 'KeyD' || c === 'ArrowRight' || k === 'd' || k === 'arrowright') this.input.right = down;
      if (c === 'Space' || k === ' ') this.input.jump = down;
      if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyL' || k === 'shift' || k === 'l') this.input.dash = down;

      const isSlash = c === 'KeyJ' || c === 'KeyG' || k === 'j' || k === 'g' || k === 'ت' || k === 'ل';
      const isGetsuga = c === 'KeyK' || c === 'KeyR' || k === 'k' || k === 'r' || k === 'ن';
      const isBankai = c === 'KeyV' || k === 'v' || k === 'ر';
      const isInteract = c === 'KeyF' || k === 'f' || k === 'ب';
      const isWarp = c === 'KeyT' || k === 't' || k === 'ف';

      if (isSlash) {
        this.input.attack = down;
        if (down && this.phase === 'PLAYING' && !e.repeat) {
          this.prev.attack = true;
          this.doSlash();
        }
      }
      if (isGetsuga) {
        this.input.getsuga = down;
        if (down && this.phase === 'PLAYING' && !e.repeat) {
          this.prev.getsuga = true;
          this.doGetsuga();
        }
      }
      if (isBankai) {
        this.input.bankai = down;
        if (down && this.phase === 'PLAYING' && !e.repeat) {
          this.prev.bankai = true;
          this.doBankai();
        }
      }
      if (isInteract) this.input.interact = down;
      if (isWarp) this.input.warp = down;
    };
    const onBlur = () => {
      this.input.up = false;
      this.input.down = false;
      this.input.left = false;
      this.input.right = false;
      this.input.jump = false;
      this.input.dash = false;
      this.input.attack = false;
      this.input.getsuga = false;
      this.input.bankai = false;
      this.input.interact = false;
      this.input.warp = false;
    };
    this._kd = (e) => onKey(e, true);
    this._ku = (e) => onKey(e, false);
    this._blur = onBlur;
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
    window.addEventListener('blur', this._blur);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement);
    }
  }

  private buildWorld(worldIdx: number) {
    this.worldId = ((worldIdx % B25_WORLDS.length) + B25_WORLDS.length) % B25_WORLDS.length;
    this.theme = B25_WORLDS[this.worldId];
    bleachAudio.setWorldMood(this.worldId);

    this.px = 0;
    this.py = 340;
    this.pz = 0;
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.grounded = true;
    this.isGliding = false;
    this.camX = 0;
    this.camY = 260;
    this.camZoom = 1.0;

    this.hp = this.maxHp;
    this.sp = this.maxSp;
    this.stamina = this.maxStamina;
    this.comboCount = 0;
    this.comboReset = 0;
    this.bossRoared = false;
    this.bossEnraged = false;
    this.slowMoTimer = 0;
    this.counterBuff = false;
    this.perfectDodges = 0;
    this.idleSec = 0;
    this.surgeEvent = null;
    this.surgeSpawnCd = 9.0;
    this.scarfNodes = Array.from({ length: 5 }, () => ({ x: this.px, y: this.py }));
    this.inCombat = false;
    this.dangerAlert = false;
    this.attackTimer = 0;
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.damageFlash = 0;
    this.speedFlash = 0;
    this.lightningFlash = 0;
    this.waves = [];
    this.ceroOrbs = [];
    this.afterimages = [];
    this.particles = [];
    this.rings = [];
    this.slashTrails = [];
    this.lightningBolts = [];
    this.impactSparks = [];
    this.impactFlash = 0;
    if (this.ambientMotes.length === 0) {
      for (let i = 0; i < 42; i++) {
        this.ambientMotes.push({
          x: Math.random() * 1400,
          y: Math.random() * 900,
          r: 1.5 + Math.random() * 3.4,
          phase: Math.random() * Math.PI * 2,
          vx: 8 + Math.random() * 14,
          vy: -6 - Math.random() * 14,
        });
      }
    }
    this.floatNums = [];
    this.solvedPuzzles.clear();

    // Scale coordinates across the massive 60x open world (32600 x 26400)!
    this.portalX = 0;
    this.portalY = -120;

    const friendPositions: { spec: B25FriendSpec }[] = BASE_FRIEND_TEMPLATES.map((tpl, i) => {
      const jitterX = (b25Hash(i + 1, 7, this.worldId + 11) - 0.5) * 2600;
      const jitterY = (b25Hash(i + 3, 19, this.worldId + 11) - 0.5) * 2000;
      const fx = Math.max(-HALF_W + 2200, Math.min(HALF_W - 2200, tpl.dirX * HALF_W + jitterX));
      const fy = Math.max(-HALF_H + 2200, Math.min(HALF_H - 2200, tpl.dirY * HALF_H + jitterY));
      return {
        spec: {
          id: tpl.id,
          name: tpl.name,
          region: tpl.region,
          x: Math.round(fx),
          y: Math.round(fy),
          robe: tpl.robe,
          hair: tpl.hair,
          accent: tpl.accent,
          quote: tpl.quote,
        },
      };
    });

    this.friends = friendPositions.map(({ spec }) => ({
      spec,
      rescued: false,
      cageHp: 3,
      maxCageHp: 3,
    }));

    // Sanctuaries around Crossroads + each Friend
    this.sanctuaries = [
      { x: 0, y: 0, radius: 980, color: this.theme.accentAlt, kind: 'crossroads' },
      { x: this.friends[0].spec.x, y: this.friends[0].spec.y, radius: 1350, color: this.theme.accent, kind: 'shrine' },
      { x: this.friends[1].spec.x, y: this.friends[1].spec.y, radius: 1350, color: '#f472b6', kind: 'sanctum' },
      { x: this.friends[2].spec.x, y: this.friends[2].spec.y, radius: 1350, color: '#f59e0b', kind: 'cliffs' },
      { x: this.friends[3].spec.x, y: this.friends[3].spec.y, radius: 1350, color: '#60a5fa', kind: 'cliffs' },
      { x: this.friends[4].spec.x, y: this.friends[4].spec.y, radius: 1500, color: this.theme.bossColor, kind: 'citadel' },
    ];

    // Scenic ponds / lava pools / astral lakes with bridges
    this.ponds = [
      { x: 1850, y: 680, rx: 680, ry: 440, bridge: true },
      { x: -2100, y: -620, rx: 620, ry: 420, bridge: true },
      { x: 6400, y: -4200, rx: 950, ry: 600, bridge: true },
      { x: -7200, y: 3800, rx: 900, ry: 560, bridge: true },
    ];

    // MULTI-TYPE PUZZLES across the vast world:
    // Puzzles 0, 1, 2: Rune Seal Pillar Triads unlocking Rukia, Chad, Renji cages!
    this.pillars = [];
    const pillarFriends = [0, 2, 4];
    pillarFriends.forEach((fIdx, pId) => {
      const f = this.friends[fIdx].spec;
      const offsets: [number, number][] = [
        [-420, 260],
        [420, 260],
        [0, -400],
      ];
      offsets.forEach(([ox, oy], k) => {
        this.pillars.push({
          id: pId * 10 + k,
          puzzleId: pId,
          friendId: f.id,
          x: f.x + ox,
          y: f.y + oy,
          color: f.accent,
          lit: false,
        });
      });
    });

    // Puzzle 3: Reiatsu Crystal Switch Array (strike 4 glowing crystals near Crossroads & East!)
    this.crystals = [
      { id: 0, puzzleId: 3, x: -580, y: 120, color: '#22d3ee', active: false, hitFlash: 0 },
      { id: 1, puzzleId: 3, x: 580, y: 120, color: '#22d3ee', active: false, hitFlash: 0 },
      { id: 2, puzzleId: 3, x: this.friends[1].spec.x - 420, y: this.friends[1].spec.y + 340, color: '#f472b6', active: false, hitFlash: 0 },
      { id: 3, puzzleId: 3, x: this.friends[1].spec.x + 420, y: this.friends[1].spec.y + 340, color: '#f472b6', active: false, hitFlash: 0 },
    ];

    // Puzzle 4: Golden Pressure Seal Plates (step onto synchronized runes near Crossroads & South-East!)
    this.plates = [
      { id: 0, puzzleId: 4, x: -320, y: 660, color: '#facc15', pressed: false, timer: 0 },
      { id: 1, puzzleId: 4, x: 320, y: 660, color: '#facc15', pressed: false, timer: 0 },
      { id: 2, puzzleId: 4, x: this.friends[3].spec.x - 360, y: this.friends[3].spec.y - 260, color: '#38bdf8', pressed: false, timer: 0 },
      { id: 3, puzzleId: 4, x: this.friends[3].spec.x + 360, y: this.friends[3].spec.y - 260, color: '#38bdf8', pressed: false, timer: 0 },
    ];

    // Puzzle 5: Sacred Spirit Torii Bells (strike to heal, stun Hollows & spawn bonus orbs!)
    this.bells = [
      { x: 0, y: -560, rung: false, swing: 0 },
      { x: this.friends[0].spec.x, y: this.friends[0].spec.y - 620, rung: false, swing: 0 },
      { x: this.friends[4].spec.x, y: this.friends[4].spec.y - 650, rung: false, swing: 0 },
    ];
    this.totalPuzzleCount = 6;

    // Spawn Hollows (initial vanguard near Crossroads so action starts fast + guards around every sanctuary!)
    const sc = this.theme.enemyScale;
    let nextId = 1;
    this.hollows = [];
    const addHollow = (kind: B25HollowKind, x: number, y: number, name: string, baseHp: number) => {
      const hp = Math.round(baseHp * sc);
      this.hollows.push({
        id: nextId++,
        kind,
        name,
        x,
        y,
        vx: 0,
        vy: 0,
        facing: 1,
        hp,
        maxHp: hp,
        alive: true,
        hitFlash: 0,
        cooldown: 1.0 + Math.random() * 1.4,
        windup: 0,
        ceroCharge: 0,
        slamWarn: 0,
        stunTimer: 0,
        homeX: x,
        homeY: y,
      });
    };

    // Crossroads scouting party (immediate excitement on frame 1!)
    addHollow('adjuchas', -420, -240, 'Adjuchas', 75);
    addHollow('adjuchas', 460, -260, 'Adjuchas', 75);
    addHollow('cero', 0, -980, 'Cero Caster', 85);

    // Guards around every friend sanctuary
    this.friends.forEach((f, idx) => {
      const fx = f.spec.x;
      const fy = f.spec.y;
      addHollow('adjuchas', fx - 380, fy + 180, 'Adjuchas', 82);
      addHollow('brute', fx + 360, fy - 140, 'Hollow Brute', 125);
      addHollow('cero', fx, fy + 480, 'Cero Caster', 90);
      addHollow('adjuchas', fx - 540, fy - 380, 'Adjuchas', 85);
      if (idx === 1 || idx === 3) {
        addHollow('brute', fx - 640, fy + 460, 'Hollow Brute', 130);
      }
      if (idx === 4) {
        // Grand Realm Boss guarding Renji!
        addHollow('boss', fx + 120, fy - 240, this.theme.bossName, 560);
      }
    });

    // Roaming patrols along the pilgrimage roads of this huge 60x world
    for (let i = 0; i < 12; i++) {
      const f = this.friends[i % this.friends.length].spec;
      const t = 0.25 + ((i * 0.19) % 0.55);
      const jitter = (b25Hash(i, 42, this.worldId + 5) - 0.5) * 900;
      const px = f.x * t + jitter;
      const py = f.y * t - jitter * 0.5;
      const kind: B25HollowKind = i % 3 === 0 ? 'cero' : i % 3 === 1 ? 'brute' : 'adjuchas';
      addHollow(
        kind,
        px,
        py,
        kind === 'cero' ? 'Cero Caster' : kind === 'brute' ? 'Hollow Brute' : 'Adjuchas',
        kind === 'brute' ? 120 : 80,
      );
    }

    // Collectible Soul Orbs lining the roads & sanctuaries
    this.orbs = [];
    let orbId = 1;
    // Crossroads ring
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.orbs.push({ id: orbId++, x: Math.cos(a) * 440, y: Math.sin(a) * 440, collected: false });
    }
    // Trail orbs toward all 5 friends
    this.friends.forEach((f, idx) => {
      for (let s = 1; s <= 7; s++) {
        const t = s / 8;
        const wave = Math.sin(s * 1.4 + idx) * 260;
        this.orbs.push({
          id: orbId++,
          x: f.spec.x * t + wave,
          y: f.spec.y * t - wave * 0.5,
          collected: false,
        });
      }
    });

    // Ambient weather particles in screen-wrapped space
    this.weather = [];
    const count = this.theme.weather === 'rain' ? 140 : this.theme.weather === 'snow' ? 110 : 75;
    for (let i = 0; i < count; i++) {
      this.weather.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        vx: this.theme.weather === 'sand' ? -240 - Math.random() * 140 : this.theme.weather === 'rain' ? -90 : -28 - Math.random() * 25,
        vy:
          this.theme.weather === 'rain'
            ? 560 + Math.random() * 240
            : this.theme.weather === 'embers' || this.theme.weather === 'fireflies'
              ? -22 - Math.random() * 35
              : 24 + Math.random() * 36,
        size: this.theme.weather === 'rain' ? 10 : 2.5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public resetWorld() {
    this.score = 0;
    this.hollowsDefeated = 0;
    this.orbsCollected = 0;
    this.bankaiCharge = 25;
    this.bankaiActive = false;
    this.bankaiTimeLeft = 0;
    this.buildWorld(this.worldId);
  }

  public startGame() {
    this.resetWorld();
    this.phase = 'PLAYING';
    bleachAudio.setCombatMode(false);
    bleachAudio.startMusic();
    this.toast(`Realm ${this.worldId + 1}: ${this.theme.name}`, `${this.theme.subtitle} · 60x Open World · Press M for 20 Worlds`);
    this.emitHud();
  }

  public selectWorld(worldIdx: number) {
    const next = ((worldIdx % B25_WORLDS.length) + B25_WORLDS.length) % B25_WORLDS.length;
    this.buildWorld(next);
    if (this.phase !== 'TITLE') {
      this.phase = 'PLAYING';
      bleachAudio.play('worldShift');
      this.spawnRing(this.px, this.py, 260, this.theme.accent, 0.7);
      this.spawnBurst(this.px, this.py, 24, this.theme.accent, 28, 280);
      this.speedFlash = 0.7;
    }
    this.toast(`World ${next + 1}/20: ${this.theme.name}`, `${this.theme.subtitle} · Press T to Warp to Objective`);
    this.emitHud();
  }

  public warpToObjective() {
    if (this.phase !== 'PLAYING' || this.warpCooldown > 0) return;
    let tx = this.portalX;
    let ty = this.portalY + 120;
    let label = 'Senkaimon Portal';

    const trapped = this.friends
      .filter((f) => !f.rescued)
      .sort((a, b) => Math.hypot(a.spec.x - this.px, a.spec.y - this.py) - Math.hypot(b.spec.x - this.px, b.spec.y - this.py));

    if (trapped.length > 0) {
      const target = trapped[0].spec;
      tx = target.x + (this.px < target.x ? -420 : 420);
      ty = target.y + 380;
      label = target.name;
    }

    this.spawnBurst(this.px, this.py, 20, this.theme.accent, 22, 240);
    this.px = Math.max(-HALF_W + 300, Math.min(HALF_W - 300, tx));
    this.py = Math.max(-HALF_H + 300, Math.min(HALF_H - 300, ty));
    this.camX = this.px;
    this.camY = this.py;
    this.warpCooldown = 2.0;
    this.speedFlash = 0.65;
    this.invulnTimer = 0.85;
    this.spawnRing(this.px, this.py, 220, this.theme.accent, 0.55);
    this.spawnBurst(this.px, this.py, 22, '#fef08a', 22, 260);
    this.spawnFloat(this.px, this.py, 72, 'SHUNPO WARP!', this.theme.accent, true);
    bleachAudio.play('portalWhoosh');
    this.toast(`Warped Near ${label}`, 'Clear Hollows & break the seal!');
    this.emitHud();
  }

  public setVirtualStick(x: number, y: number) {
    this.stickX = Math.max(-1, Math.min(1, x));
    this.stickY = Math.max(-1, Math.min(1, y));
  }

  public triggerAction(kind: 'attack' | 'getsuga' | 'bankai' | 'dash' | 'jump' | 'interact' | 'warp') {
    if (this.phase !== 'PLAYING') return;
    if (kind === 'attack') this.doSlash();
    else if (kind === 'getsuga') this.doGetsuga();
    else if (kind === 'bankai') this.doBankai();
    else if (kind === 'dash') this.doDash();
    else if (kind === 'jump') this.doJump();
    else if (kind === 'interact') this.doInteract();
    else if (kind === 'warp') this.warpToObjective();
  }

  private toast(text: string, sub: string) {
    this.toastText = text;
    this.toastSub = sub;
    this.toastTimer = 3.2;
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number, speed = 190, glow = false) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x, y, z,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        vz: 70 + Math.random() * 160,
        size: 2.5 + Math.random() * 4.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        glow,
      });
    }
  }

  private spawnRing(x: number, y: number, maxR: number, color: string, maxLife = 0.45) {
    this.rings.push({ x, y, r: 12, maxR, color, life: maxLife, maxLife });
  }

  private spawnFloat(x: number, y: number, z: number, text: string, color: string, big = false) {
    this.floatNums.push({ x, y, z, text, color, life: big ? 1.15 : 0.85, maxLife: big ? 1.15 : 0.85, big });
  }

  private registerComboHit(baseDmg: number, isCrit = false): number {
    this.comboCount += 1;
    this.comboReset = 3.0;
    const pitch = Math.min(1.65, 1 + this.comboCount * 0.045);
    bleachAudio.play('comboChime', pitch);
    if (this.comboCount >= 5 && this.comboCount % 5 === 0 && this.comboCount !== this.lastComboBanner) {
      this.lastComboBanner = this.comboCount;
      this.spawnFloat(this.px, this.py, 78, `${this.comboCount} HIT!`, '#fde047', true);
    }
    return isCrit ? Math.round(baseDmg * 1.65) : baseDmg;
  }

  private getRegionName(x: number, y: number): string {
    if (Math.hypot(x, y) < 1100) return 'Soul Crossroads';
    for (const f of this.friends) {
      if (Math.hypot(x - f.spec.x, y - f.spec.y) < 1650) return f.spec.region;
    }
    return this.theme.name;
  }

  private isInWater(x: number, y: number): boolean {
    for (const p of this.ponds) {
      if (p.bridge && Math.abs(x - p.x) < 170 && Math.abs(y - p.y) < p.ry + 120) return false;
      if (Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 0.94) return true;
    }
    return false;
  }

  // Always lock Ichigo's gaze, facing & sword direction toward immediate danger, enemies, puzzles, or objectives!
  private updateAutoTarget() {
    this.lockKind = 'none';
    this.lockLabel = null;
    this.lockHollowId = null;
    this.dangerAlert = false;

    let bestScore = Infinity;
    let foundDanger = false;

    // 1. Incoming Cero projectiles (highest danger priority!)
    for (const c of this.ceroOrbs) {
      const d = Math.hypot(c.x - this.px, c.y - this.py);
      if (d < 680 && d < bestScore) {
        bestScore = d;
        this.lockKind = 'danger';
        this.lockX = c.x;
        this.lockY = c.y;
        this.lockLabel = 'CERO INCOMING!';
        this.dangerAlert = true;
        this.dangerAngle = Math.atan2(c.y - this.py, c.x - this.px);
        foundDanger = true;
      }
    }

    // 2. Charging Cero casters or slamming Boss (immediate threat!)
    for (const h of this.hollows) {
      if (!h.alive) continue;
      const d = Math.hypot(h.x - this.px, h.y - this.py);
      if ((h.ceroCharge > 0 || h.slamWarn > 0) && d < 820) {
        if (!foundDanger || d < bestScore) {
          bestScore = d;
          this.lockKind = 'danger';
          this.lockX = h.x;
          this.lockY = h.y;
          this.lockLabel = h.slamWarn > 0 ? 'SLAM WARNING!' : 'CERO CHARGE!';
          this.lockHollowId = h.id;
          this.dangerAlert = true;
          this.dangerAngle = Math.atan2(h.y - this.py, h.x - this.px);
          foundDanger = true;
        }
      }
    }

    if (this.dangerAlert && this.dangerSoundCd <= 0) {
      bleachAudio.play('dangerAlert');
      this.dangerSoundCd = 1.65;
    }

    // 3. Nearest enemy Hollow or Boss
    if (!foundDanger) {
      let enemyDist = 720;
      for (const h of this.hollows) {
        if (!h.alive) continue;
        const d = Math.hypot(h.x - this.px, h.y - this.py);
        if (d < enemyDist) {
          enemyDist = d;
          this.lockKind = 'enemy';
          this.lockX = h.x;
          this.lockY = h.y;
          this.lockLabel = h.name;
          this.lockHollowId = h.id;
        }
      }
    }

    // 4. Nearest active puzzle object (pillar, crystal, plate, bell) within range
    if (this.lockKind === 'none') {
      let pDist = 1100;
      for (const p of this.pillars) {
        if (p.lit) continue;
        const d = Math.hypot(p.x - this.px, p.y - this.py);
        if (d < pDist) {
          pDist = d;
          this.lockKind = 'puzzle';
          this.lockX = p.x;
          this.lockY = p.y;
          this.lockLabel = 'Rune Seal Pillar';
        }
      }
      for (const c of this.crystals) {
        if (c.active) continue;
        const d = Math.hypot(c.x - this.px, c.y - this.py);
        if (d < pDist) {
          pDist = d;
          this.lockKind = 'puzzle';
          this.lockX = c.x;
          this.lockY = c.y;
          this.lockLabel = 'Reiatsu Crystal';
        }
      }
      for (const pl of this.plates) {
        if (pl.pressed) continue;
        const d = Math.hypot(pl.x - this.px, pl.y - this.py);
        if (d < pDist) {
          pDist = d;
          this.lockKind = 'puzzle';
          this.lockX = pl.x;
          this.lockY = pl.y;
          this.lockLabel = 'Rune Floor Plate';
        }
      }
      for (const b of this.bells) {
        if (b.rung) continue;
        const d = Math.hypot(b.x - this.px, b.y - this.py);
        if (d < pDist) {
          pDist = d;
          this.lockKind = 'puzzle';
          this.lockX = b.x;
          this.lockY = b.y;
          this.lockLabel = 'Spirit Bell';
        }
      }
    }

    // 5. Nearest unrescued Friend (anywhere in the 60x world!)
    if (this.lockKind === 'none') {
      const trapped = this.friends
        .filter((f) => !f.rescued)
        .sort((a, b) => Math.hypot(a.spec.x - this.px, a.spec.y - this.py) - Math.hypot(b.spec.x - this.px, b.spec.y - this.py))[0];
      if (trapped) {
        this.lockKind = 'friend';
        this.lockX = trapped.spec.x;
        this.lockY = trapped.spec.y;
        this.lockLabel = trapped.spec.name;
      } else {
        // 6. All rescued -> point directly to the Senkaimon Gate!
        this.lockKind = 'portal';
        this.lockX = this.portalX;
        this.lockY = this.portalY;
        this.lockLabel = 'Senkaimon Portal';
      }
    }

    const desiredAngle = Math.atan2(this.lockY - this.py, this.lockX - this.px);
    // Smooth shortest-angle turn so Ichigo naturally keeps eyes & blade locked onto threats/goals!
    let diff = desiredAngle - this.lookAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.lookAngle += diff * 0.24;
    this.aimAngle = this.lookAngle;
    if (Math.abs(Math.cos(this.lookAngle)) > 0.08) {
      this.facing = Math.cos(this.lookAngle) >= 0 ? 1 : -1;
    }
  }

  private doSlash() {
    if (this.attackTimer > 0.06) return;
    this.attackCombo = (this.attackCombo + 1) % 3;
    this.attackDur = this.bankaiActive ? 0.2 : this.attackCombo === 2 ? 0.34 : 0.24;
    this.attackTimer = this.attackDur;
    this.attackHitIds.clear();
    // Snap blade toward active enemy/danger/objective!
    this.aimAngle = this.lookAngle;
    this.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
    const lunge = this.attackCombo === 2 ? 240 : 140;
    this.pvx += Math.cos(this.aimAngle) * lunge;
    this.pvy += Math.sin(this.aimAngle) * lunge;
    bleachAudio.play(this.attackCombo === 2 ? 'slashHeavy' : 'slash');
    const slashCol = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#fde047' : '#38bdf8';
    this.slashTrails.push({
      x: this.px,
      y: this.py,
      angle: this.aimAngle,
      radius: this.bankaiActive ? 116 : this.attackCombo === 2 ? 106 : 92,
      color: slashCol,
      life: this.attackCombo === 2 ? 0.3 : 0.22,
      maxLife: this.attackCombo === 2 ? 0.3 : 0.22,
      heavy: this.attackCombo === 2,
    });
    this.spawnSparks(
      this.px + Math.cos(this.aimAngle) * 58,
      this.py + Math.sin(this.aimAngle) * 44,
      36,
      slashCol,
      this.attackCombo === 2 ? 10 : 6,
    );
    this.checkMeleePuzzles();
  }

  private spawnSparks(x: number, y: number, z: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 260 + Math.random() * 440;
      this.impactSparks.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        len: 14 + Math.random() * 24,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.16 + Math.random() * 0.16,
        maxLife: 0.32,
      });
    }
  }

  private spawnLightningBolt(x1: number, y1: number, x2: number, y2: number, color: string, width = 3.5) {
    const segs = 9;
    const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 72;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningBolts.push({ points: pts, color, life: 0.28, maxLife: 0.28, width });
  }

  private checkMeleePuzzles() {
    const reach = this.bankaiActive ? 185 : 150;
    // Strike Reiatsu Crystals to activate them!
    for (const c of this.crystals) {
      if (c.active) continue;
      if (Math.hypot(c.x - this.px, c.y - this.py) < reach) {
        c.active = true;
        c.hitFlash = 0.4;
        this.score += 120;
        this.bankaiCharge = Math.min(100, this.bankaiCharge + 10);
        this.spawnBurst(c.x, c.y, 40, c.color, 20, 220, true);
        this.spawnRing(c.x, c.y, 130, c.color, 0.45);
        this.spawnFloat(c.x, c.y, 70, 'CRYSTAL LIT!', c.color, true);
        bleachAudio.play('crystalHit');
        if (this.crystals.every((x) => x.active) && !this.solvedPuzzles.has(3)) {
          this.solvedPuzzles.add(3);
          this.hp = Math.min(this.maxHp, this.hp + 45);
          this.sp = this.maxSp;
          this.bankaiCharge = 100;
          this.score += 550;
          this.toast('Crystal Array Unlocked!', 'Bankai fully charged · HP & SP restored!');
          bleachAudio.play('puzzleSolved');
        }
      }
    }

    // Strike Sacred Spirit Bells to heal, stun Hollows & spawn bonus orbs!
    for (const b of this.bells) {
      if (Math.hypot(b.x - this.px, b.y - this.py) < reach + 25) {
        b.swing = 1.0;
        bleachAudio.play('bellGong');
        this.spawnRing(b.x, b.y, 380, '#fde047', 0.85);
        this.spawnBurst(b.x, b.y, 55, '#fef08a', 24, 240, true);
        this.camShake = Math.max(this.camShake, 8);
        for (const h of this.hollows) {
          if (h.alive && Math.hypot(h.x - b.x, h.y - b.y) < 520) {
            h.stunTimer = 2.6;
            h.ceroCharge = 0;
            h.slamWarn = 0;
            this.spawnFloat(h.x, h.y, 72, 'STUNNED!', '#fde047');
          }
        }
        if (!b.rung) {
          b.rung = true;
          this.hp = Math.min(this.maxHp, this.hp + 35);
          this.score += 200;
          this.spawnFloat(b.x, b.y, 90, 'SPIRIT HEAL +35', '#4ade80', true);
          bleachAudio.play('healChime');
          if (this.bells.every((x) => x.rung) && !this.solvedPuzzles.has(5)) {
            this.solvedPuzzles.add(5);
            this.score += 600;
            this.toast('All Spirit Bells Resonated!', 'Ancient power blesses your Zangetsu!');
            bleachAudio.play('puzzleSolved');
          }
        }
      }
    }
  }

  private doGetsuga() {
    if (this.getsugaCooldown > 0 || this.sp < 18) return;
    this.sp -= 18;
    this.getsugaCooldown = this.bankaiActive ? 0.34 : 0.62;
    const angle = this.lookAngle;
    const spd = this.bankaiActive ? 960 : 780;
    this.waves.push({
      x: this.px + Math.cos(angle) * 44,
      y: this.py + Math.sin(angle) * 44,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      angle,
      life: 1.25,
      maxLife: 1.25,
      bankai: this.bankaiActive,
      hitIds: new Set(),
    });
    this.facing = Math.cos(angle) >= 0 ? 1 : -1;
    this.speedFlash = 0.52;
    this.impactFlash = Math.max(this.impactFlash, this.bankaiActive ? 0.34 : 0.18);
    this.camShake = Math.max(this.camShake, this.bankaiActive ? 9.5 : 5.5);
    this.spawnRing(this.px, this.py, this.bankaiActive ? 175 : 120, this.bankaiActive ? '#ef4444' : '#38bdf8', 0.42);
    this.spawnBurst(this.px, this.py, 28, this.bankaiActive ? '#ef4444' : '#7dd3fc', 20, 290, true);
    this.spawnSparks(this.px + Math.cos(angle) * 42, this.py + Math.sin(angle) * 32, 32, this.bankaiActive ? '#ef4444' : '#7dd3fc', 12);
    if (this.bankaiActive) {
      this.spawnLightningBolt(this.px, this.py - 260, this.px + Math.cos(angle) * 60, this.py + Math.sin(angle) * 40, '#ef4444', 4);
    }
    bleachAudio.play('getsuga');
    this.toast(this.bankaiActive ? 'GETSUGA KUROI!' : 'GETSUGA TENSHO!', this.bankaiActive ? 'Bankai Crimson Crescent!' : 'Reiatsu Wave Unleashed');
  }

  private doBankai() {
    if (this.bankaiActive || this.bankaiCharge < 100) return;
    this.bankaiActive = true;
    this.bankaiTimeLeft = 12.0;
    this.bankaiCharge = 0;
    this.sp = this.maxSp;
    this.hp = Math.min(this.maxHp, this.hp + 40);
    this.speedFlash = 1.0;
    this.impactFlash = 0.65;
    this.camShake = 15;
    this.hitStop = 0.08;
    this.spawnRing(this.px, this.py, 360, '#ef4444', 0.78);
    this.spawnRing(this.px, this.py, 260, '#111827', 0.58);
    this.spawnRing(this.px, this.py, 190, '#fde047', 0.44);
    this.spawnBurst(this.px, this.py, 35, '#ef4444', 48, 390, true);
    this.spawnSparks(this.px, this.py, 38, '#ef4444', 22);
    for (let i = 0; i < 4; i++) {
      const ox = (Math.random() - 0.5) * 320;
      this.spawnLightningBolt(this.px + ox, this.py - 420, this.px + ox * 0.25, this.py, i % 2 === 0 ? '#ef4444' : '#fef08a', 4.5);
    }
    bleachAudio.play('bankai');
    this.toast('BANKAI: TENSA ZANGETSU', 'Blazing Speed · Crimson Power · Rapid Getsuga!');
  }

  private doDash() {
    if (this.dashCooldown > 0 || this.stamina < 16) return;
    this.stamina -= 16;
    this.dashTimer = 0.24;
    this.dashCooldown = 0.42;
    this.invulnTimer = Math.max(this.invulnTimer, 0.36);

    // Perfect Dodge / Shunpo Counter when dashing right as a Cero orb or slam threatens you!
    const nearCero = this.ceroOrbs.some((c) => Math.hypot(c.x - this.px, c.y - this.py) < 190);
    const nearSlam = this.hollows.some((h) => h.alive && h.slamWarn > 0 && Math.hypot(h.x - this.px, h.y - this.py) < 270);
    if ((nearCero || nearSlam) && this.slowMoTimer <= 0) {
      this.perfectDodges += 1;
      this.slowMoTimer = 0.55;
      this.counterBuff = true;
      this.sp = Math.min(this.maxSp, this.sp + 35);
      this.bankaiCharge = Math.min(100, this.bankaiCharge + 24);
      this.score += 250;
      this.speedFlash = 0.9;
      this.impactFlash = 0.42;
      this.spawnRing(this.px, this.py, 210, '#fde047', 0.5);
      this.spawnBurst(this.px, this.py, 30, '#fde047', 26, 290, true);
      this.spawnSparks(this.px, this.py, 34, '#fde047', 16);
      this.spawnLightningBolt(this.px, this.py - 320, this.px, this.py, '#fde047', 4.2);
      this.spawnFloat(this.px, this.py, 84, 'SHUNPO COUNTER!', '#fde047', true);
      bleachAudio.play('critSlash');
      this.toast('SHUNPO COUNTER!', 'Perfect Dodge · Next slash deals MASSIVE crit!');
    }

    const hasMove = Math.hypot(this.pvx, this.pvy) > 30;
    const angle = hasMove ? Math.atan2(this.pvy, this.pvx) : this.lookAngle;
    const spd = this.bankaiActive ? 1120 : 900;
    this.pvx = Math.cos(angle) * spd;
    this.pvy = Math.sin(angle) * spd;
    this.speedFlash = Math.max(this.speedFlash, 0.44);
    this.spawnBurst(this.px, this.py, 16, this.bankaiActive ? '#ef4444' : '#7dd3fc', 12, 180, true);
    this.spawnRing(this.px, this.py, 75, this.bankaiActive ? '#ef4444' : '#38bdf8', 0.28);
    bleachAudio.play('shunpo');
  }

  private doJump() {
    if (this.grounded) {
      this.pvz = this.bankaiActive ? 540 : 480;
      this.grounded = false;
      this.isGliding = false;
      this.squash = 0.28;
      this.spawnBurst(this.px, this.py, 4, '#e2e8f0', 8, 95);
      bleachAudio.play('jump');
    } else if (!this.isGliding && this.pvz < 80) {
      this.isGliding = true;
      this.spawnRing(this.px, this.py, 68, this.theme.accent, 0.28);
    } else {
      this.isGliding = false;
    }
  }

  private doInteract() {
    // Enter Senkaimon Portal if all friends rescued!
    const allFreed = this.friends.every((f) => f.rescued);
    if (allFreed && Math.hypot(this.px - this.portalX, this.py - this.portalY) < 170) {
      const nextWorld = (this.worldId + 1) % B25_WORLDS.length;
      this.worldsCleared.add(this.worldId);
      this.score += 1200;
      this.selectWorld(nextWorld);
      return;
    }

    // Activate Rune Seal Pillars
    for (const p of this.pillars) {
      if (p.lit) continue;
      if (Math.hypot(p.x - this.px, p.y - this.py) < 135) {
        p.lit = true;
        this.score += 160;
        this.bankaiCharge = Math.min(100, this.bankaiCharge + 14);
        this.spawnBurst(p.x, p.y, 44, p.color, 22, 220, true);
        this.spawnRing(p.x, p.y, 130, p.color, 0.5);
        this.spawnFloat(p.x, p.y, 82, 'SEAL LIT!', p.color, true);
        bleachAudio.play('cageCrack');

        const group = this.pillars.filter((x) => x.puzzleId === p.puzzleId);
        if (group.every((x) => x.lit)) {
          this.solvedPuzzles.add(p.puzzleId);
          this.score += 500;
          const friend = this.friends.find((f) => f.spec.id === p.friendId);
          if (friend) {
            friend.cageHp = 0;
            this.toast(`Seal Broken: ${friend.spec.region}!`, `Press F near ${friend.spec.name} to rescue!`);
            this.spawnRing(friend.spec.x, friend.spec.y, 210, friend.spec.accent, 0.65);
          }
          bleachAudio.play('puzzleSolved');
        }
        return;
      }
    }

    // Rescue Friends
    for (const f of this.friends) {
      if (f.rescued) continue;
      if (Math.hypot(f.spec.x - this.px, f.spec.y - this.py) < 155) {
        const locked = this.pillars.some((p) => p.friendId === f.spec.id && !p.lit);
        if (locked) {
          this.toast('Cage Sealed!', 'Ignite all 3 glowing Rune Pillars nearby first!');
          return;
        }
        f.rescued = true;
        this.score += 900;
        this.hp = Math.min(this.maxHp, this.hp + 30);
        this.bankaiCharge = Math.min(100, this.bankaiCharge + 35);
        this.spawnBurst(f.spec.x, f.spec.y, 35, f.spec.accent, 34, 280, true);
        this.spawnRing(f.spec.x, f.spec.y, 220, f.spec.accent, 0.65);
        this.spawnFloat(f.spec.x, f.spec.y, 92, 'RESCUED!', '#fde047', true);
        bleachAudio.play('rescue');
        this.toast(`Rescued ${f.spec.name}!`, f.spec.quote);

        if (this.friends.every((x) => x.rescued)) {
          this.worldsCleared.add(this.worldId);
          this.score += 1800;
          bleachAudio.play('victory');
          if (this.worldsCleared.size >= B25_WORLDS.length) {
            this.phase = 'VICTORY';
          } else {
            this.toast('Realm Cleared!', 'Enter the Senkaimon Portal at Crossroads or pick any of the 20 Worlds (M)!');
          }
        }
        return;
      }
    }

    // Allow striking bells/crystals via Interact too
    this.checkMeleePuzzles();
  }

  private damagePlayer(dmg: number, sx: number, sy: number) {
    if (this.invulnTimer > 0 || this.phase !== 'PLAYING') return;
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.72;
    this.damageFlash = 0.92;
    this.camShake = Math.max(this.camShake, 12);
    this.hitStop = 0.05;
    this.comboCount = 0;
    const a = Math.atan2(this.py - sy, this.px - sx);
    this.pvx += Math.cos(a) * 320;
    this.pvy += Math.sin(a) * 320;
    this.spawnBurst(this.px, this.py, 26, '#ef4444', 18, 220, true);
    this.spawnFloat(this.px, this.py, 72, `-${dmg}`, '#f87171', true);
    bleachAudio.play('hurt');
    if (this.hp <= 0) {
      this.phase = 'DEFEATED';
      bleachAudio.stopMusic();
    }
  }

  private loop = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.045, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += rawDt;

    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
    } else {
      const simDt = this.slowMoTimer > 0 ? rawDt * 0.42 : rawDt;
      if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      this.update(simDt);
    }
    this.render();

    this.hudTimer += rawDt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    // Update screen-wrapped weather particles
    const ww = Math.max(1280, this.viewW);
    const wh = Math.max(720, this.viewH);
    for (const p of this.weather) {
      p.x += (p.vx + Math.sin(this.elapsed * 1.4 + p.phase) * 18) * dt;
      p.y += p.vy * dt;
      p.rot += dt * (this.theme.weather === 'leaves' ? 2.5 : 1.1);
      if (p.y > wh + 40) { p.y = -30; p.x = Math.random() * ww; }
      if (p.y < -40) { p.y = wh + 30; p.x = Math.random() * ww; }
      if (p.x < -40) p.x = ww + 30;
      if (p.x > ww + 40) p.x = -30;
    }

    // Periodic lightning flashes in Storm Plateau!
    if (this.theme.weather === 'lightning') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.72;
        this.lightningTimer = 4.2 + Math.random() * 5.2;
        if (this.phase === 'PLAYING') bleachAudio.play('thunderCrack');
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.2);

    // Update bells & crystals flash
    for (const b of this.bells) b.swing = Math.max(0, b.swing - dt * 1.4);
    for (const c of this.crystals) c.hitFlash = Math.max(0, c.hitFlash - dt * 2.5);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) { this.toastText = null; this.toastSub = null; }
    }
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    this.speedFlash = Math.max(0, this.speedFlash - dt * 2.1);
    this.camShake = Math.max(0, this.camShake - dt * 24);
    this.warpCooldown = Math.max(0, this.warpCooldown - dt);
    this.dangerSoundCd = Math.max(0, this.dangerSoundCd - dt);
    if (this.comboReset > 0) {
      this.comboReset -= dt;
      if (this.comboReset <= 0) { this.comboCount = 0; this.lastComboBanner = 0; }
    }

    // Poll hardware Gamepad API (analog stick + D-Pad support!)
    let gx = 0;
    let gy = 0;
    const gps = navigator.getGamepads?.() ?? [];
    const gp = Array.from(gps).find((g) => g && g.connected) ?? null;
    this.gamepadConnected = Boolean(gp);
    this.gamepadName = gp ? gp.id.split('(')[0].trim().slice(0, 28) : null;
    if (gp) {
      const dz = 0.2;
      if (Math.abs(gp.axes[0] ?? 0) > dz) gx = gp.axes[0];
      if (Math.abs(gp.axes[1] ?? 0) > dz) gy = gp.axes[1];
      if (gp.buttons[12]?.pressed) gy = -1;
      if (gp.buttons[13]?.pressed) gy = 1;
      if (gp.buttons[14]?.pressed) gx = -1;
      if (gp.buttons[15]?.pressed) gx = 1;
      const edge = (i: number) => {
        const down = Boolean(gp.buttons[i]?.pressed);
        const was = Boolean(this.prevGp[i]);
        this.prevGp[i] = down;
        return down && !was;
      };
      if (this.phase === 'PLAYING') {
        if (edge(0)) this.doJump();
        if (edge(1)) this.doDash();
        if (edge(2)) this.doSlash();
        if (edge(3) || edge(7)) this.doGetsuga();
        if (edge(5)) this.doInteract();
        if (edge(6)) this.doBankai();
        if (edge(4)) this.warpToObjective();
      }
      if (edge(9) && this.phase !== 'PLAYING') this.startGame();
    }

    if (this.phase !== 'PLAYING') {
      this.camX = Math.sin(this.elapsed * 0.14) * 240;
      this.camY = Math.cos(this.elapsed * 0.11) * 140;
      this.camZoom = 1.05;
      this.updateAutoTarget();
      return;
    }

    const keyEdge = (k: keyof B25Input) => {
      const d = this.input[k];
      const w = Boolean(this.prev[k]);
      this.prev[k] = d;
      return d && !w;
    };
    if (keyEdge('attack')) this.doSlash();
    if (keyEdge('getsuga')) this.doGetsuga();
    if (keyEdge('bankai')) this.doBankai();
    if (keyEdge('dash')) this.doDash();
    if (keyEdge('jump')) this.doJump();
    if (keyEdge('interact')) this.doInteract();
    if (keyEdge('warp')) this.warpToObjective();

    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.getsugaCooldown = Math.max(0, this.getsugaCooldown - dt);
    this.squash = Math.max(0, this.squash - dt * 2.5);
    this.sp = Math.min(this.maxSp, this.sp + dt * (this.bankaiActive ? 22 : 10));
    this.stamina = Math.min(this.maxStamina, this.stamina + dt * 26);

    if (this.bankaiActive) {
      this.bankaiTimeLeft -= dt;
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = 0.055;
        this.afterimages.push({ x: this.px, y: this.py, z: this.pz, facing: this.facing, life: 0.24, color: '#ef4444' });
      }
      if (this.bankaiTimeLeft <= 0) {
        this.bankaiActive = false;
        this.toast('Bankai Ended', 'Fight & shatter seals to recharge.');
      }
    }

    // Movement (faster in the vast 60x world!)
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = 0.032;
        this.afterimages.push({
          x: this.px, y: this.py, z: this.pz, facing: this.facing, life: 0.22,
          color: this.bankaiActive ? '#ef4444' : '#38bdf8',
        });
      }
    } else {
      let mx = gx + this.stickX + (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      let my = gy + this.stickY + (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0);
      const len = Math.hypot(mx, my);
      if (len > 1) { mx /= len; my /= len; }
      if (len > 0.12 || this.attackTimer > 0) this.idleSec = 0;
      else this.idleSec += dt;

      const feverBoost = this.comboCount >= 10 ? 1.16 : 1.0;
      const moveSpd = (this.bankaiActive ? 485 : 365) * feverBoost * (this.isInWater(this.px, this.py) ? 0.72 : 1);
      const lerp = 1 - Math.exp(-14 * dt);
      this.pvx += (mx * moveSpd - this.pvx) * lerp;
      this.pvy += (my * moveSpd - this.pvy) * lerp;

      if (len > 0.15 && this.grounded) {
        this.walkPhase += dt * (this.bankaiActive ? 16 : 12.5);
        this.dustTimer -= dt;
        if (this.dustTimer <= 0) {
          this.dustTimer = this.bankaiActive ? 0.08 : 0.15;
          this.particles.push({
            x: this.px + (Math.random() - 0.5) * 14,
            y: this.py + 4,
            z: 2,
            vx: -this.pvx * 0.14 + (Math.random() - 0.5) * 28,
            vy: -this.pvy * 0.14 + (Math.random() - 0.5) * 18,
            vz: 24 + Math.random() * 24,
            size: this.bankaiActive ? 5.5 : 4.2,
            color: this.bankaiActive ? '#f87171' : this.comboCount >= 10 ? '#fde047' : 'rgba(226,232,240,0.75)',
            life: 0.3,
            maxLife: 0.3,
          });
        }
      }
    }

    this.px = Math.max(-HALF_W + 180, Math.min(HALF_W - 180, this.px + this.pvx * dt));
    this.py = Math.max(-HALF_H + 180, Math.min(HALF_H - 180, this.py + this.pvy * dt));

    // Update trailing dynamic scarf ribbon physics
    if (this.scarfNodes.length > 0) {
      this.scarfNodes[0].x = this.px - this.facing * 8;
      this.scarfNodes[0].y = this.py - this.pz - 52;
      for (let i = 1; i < this.scarfNodes.length; i++) {
        const prev = this.scarfNodes[i - 1];
        const curr = this.scarfNodes[i];
        curr.x += (prev.x - this.facing * 9 - curr.x) * Math.min(1, dt * 16);
        curr.y += (prev.y + 3 + Math.sin(this.elapsed * 9 + i) * 2.2 - curr.y) * Math.min(1, dt * 14);
      }
    }

    // Timed Spirit Surge Bonus Events for excitement & momentum!
    if (this.surgeEvent) {
      this.surgeEvent.timer -= dt;
      if (Math.hypot(this.px - this.surgeEvent.x, this.py - this.surgeEvent.y) < 76) {
        this.hp = Math.min(this.maxHp, this.hp + 30);
        this.sp = this.maxSp;
        this.bankaiCharge = Math.min(100, this.bankaiCharge + 30);
        this.score += 400;
        this.spawnRing(this.surgeEvent.x, this.surgeEvent.y, 190, '#fde047', 0.6);
        this.spawnBurst(this.surgeEvent.x, this.surgeEvent.y, 26, '#fef08a', 26, 260, true);
        this.spawnFloat(this.surgeEvent.x, this.surgeEvent.y, 78, 'SPIRIT SURGE +400!', '#fde047', true);
        bleachAudio.play('healChime');
        this.surgeEvent = null;
        this.surgeSpawnCd = 16.0;
      } else if (this.surgeEvent.timer <= 0) {
        this.surgeEvent = null;
        this.surgeSpawnCd = 12.0;
      }
    } else {
      this.surgeSpawnCd -= dt;
      if (this.surgeSpawnCd <= 0) {
        const a = Math.random() * Math.PI * 2;
        const dist = 300 + Math.random() * 240;
        this.surgeEvent = {
          x: Math.max(-HALF_W + 300, Math.min(HALF_W - 300, this.px + Math.cos(a) * dist)),
          y: Math.max(-HALF_H + 300, Math.min(HALF_H - 300, this.py + Math.sin(a) * dist)),
          timer: 10.0,
          maxTimer: 10.0,
        };
        this.toast('SPIRIT SURGE APPEARED!', 'Dash into the golden ring before it fades!');
        bleachAudio.play('crystalHit');
      }
    }

    // Pressure seal plates puzzle check!
    for (const pl of this.plates) {
      if (Math.hypot(this.px - pl.x, this.py - pl.y) < 58 && this.grounded) {
        if (!pl.pressed) {
          pl.pressed = true;
          pl.timer = 18.0;
          this.score += 110;
          this.spawnRing(pl.x, pl.y, 110, pl.color, 0.45);
          this.spawnFloat(pl.x, pl.y, 48, 'PLATE ACTIVE!', pl.color);
          bleachAudio.play('plateStep');
          if (this.plates.every((x) => x.pressed) && !this.solvedPuzzles.has(4)) {
            this.solvedPuzzles.add(4);
            this.hp = Math.min(this.maxHp, this.hp + 40);
            this.score += 550;
            this.bankaiCharge = Math.min(100, this.bankaiCharge + 40);
            this.toast('Floor Runes Aligned!', 'Spiritual surge restored HP & Bankai!');
            bleachAudio.play('puzzleSolved');
          }
        }
      }
    }

    // Vertical 2.5D jump & Reishi glide physics
    if (!this.grounded) {
      const grav = this.isGliding ? 280 : 1280;
      this.pvz -= grav * dt;
      if (this.isGliding) this.pvz = Math.max(this.pvz, -95);
      this.pz += this.pvz * dt;
      if (this.pz <= 0) {
        this.pz = 0;
        this.pvz = 0;
        this.grounded = true;
        this.isGliding = false;
        this.squash = 0.28;
        this.spawnBurst(this.px, this.py, 2, '#e2e8f0', 9, 105);
        bleachAudio.play('land');
      }
    }

    // ALWAYS look at enemies, danger, and objectives!
    this.updateAutoTarget();

    // Melee slash hit check
    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      const reach = this.bankaiActive ? 175 : 142;
      for (const h of this.hollows) {
        if (!h.alive || this.attackHitIds.has(h.id)) continue;
        const dx = h.x - this.px;
        const dy = h.y - this.py;
        const d = Math.hypot(dx, dy);
        if (d < reach) {
          this.attackHitIds.add(h.id);
          const isCrit = this.counterBuff || this.attackCombo === 2 || this.bankaiActive || Math.random() < 0.24;
          const mult = this.counterBuff ? 1.85 : 1.0;
          if (this.counterBuff) this.counterBuff = false;
          const base = Math.round(((this.attackCombo === 2 ? 42 : 24) + (this.bankaiActive ? 20 : 0)) * mult);
          const dmg = this.registerComboHit(base, isCrit);
          this.hitHollow(h, dmg, dx, dy, isCrit);
        }
      }
    }

    // Update Getsuga waves (also triggers Reiatsu Crystals!)
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.life -= dt;
      for (const c of this.crystals) {
        if (!c.active && Math.hypot(c.x - w.x, c.y - w.y) < 78) {
          c.active = true;
          c.hitFlash = 0.4;
          bleachAudio.play('crystalHit');
          this.spawnBurst(c.x, c.y, 40, c.color, 18, 220, true);
          this.spawnFloat(c.x, c.y, 70, 'CRYSTAL LIT!', c.color, true);
          if (this.crystals.every((x) => x.active) && !this.solvedPuzzles.has(3)) {
            this.solvedPuzzles.add(3);
            this.bankaiCharge = 100;
            this.score += 550;
            this.toast('Crystal Array Unlocked!', 'Bankai fully charged!');
            bleachAudio.play('puzzleSolved');
          }
        }
      }
      for (const h of this.hollows) {
        if (!h.alive || w.hitIds.has(h.id)) continue;
        if (Math.hypot(h.x - w.x, h.y - w.y) < (w.bankai ? 98 : 78)) {
          w.hitIds.add(h.id);
          const dmg = this.registerComboHit(w.bankai ? 95 : 64, w.bankai);
          this.hitHollow(h, dmg, w.vx, w.vy, w.bankai);
        }
      }
      if (w.life <= 0) this.waves.splice(i, 1);
    }

    // Update Cero enemy orbs
    for (let i = this.ceroOrbs.length - 1; i >= 0; i--) {
      const c = this.ceroOrbs[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.life -= dt;
      if (Math.hypot(c.x - this.px, c.y - this.py) < 28 + c.radius && this.pz < 46) {
        this.damagePlayer(18, c.x, c.y);
        this.spawnBurst(c.x, c.y, 26, '#fb7185', 16, 200, true);
        this.ceroOrbs.splice(i, 1);
        continue;
      }
      if (c.life <= 0) this.ceroOrbs.splice(i, 1);
    }

    // Update Hollows AI
    let combatNow = false;
    for (const h of this.hollows) {
      if (!h.alive) continue;
      h.hitFlash = Math.max(0, h.hitFlash - dt * 5);
      if (h.stunTimer > 0) { h.stunTimer -= dt; continue; }
      const dx = this.px - h.x;
      const dy = this.py - h.y;
      const d = Math.hypot(dx, dy);
      if (d > 1400) continue; // spatial dormancy in huge 60x world
      const aggro = h.kind === 'boss' ? 880 : 620;
      if (d < aggro) {
        combatNow = true;
        if (h.kind === 'boss' && !this.bossRoared) {
          this.bossRoared = true;
          this.camShake = 14;
          bleachAudio.play('bossRoar');
          this.spawnRing(h.x, h.y, 260, this.theme.bossColor, 0.7);
          this.toast(this.theme.bossName.toUpperCase(), 'Watch the ground slam ring & strike back!');
        }
        h.facing = dx >= 0 ? 1 : -1;
        h.cooldown -= dt;

        if (h.kind === 'cero') {
          if (h.ceroCharge > 0) {
            h.ceroCharge -= dt;
            if (h.ceroCharge <= 0) {
              const a = Math.atan2(dy, dx);
              this.ceroOrbs.push({ x: h.x, y: h.y, vx: Math.cos(a) * 510, vy: Math.sin(a) * 510, life: 2.3, radius: 13 });
              this.spawnRing(h.x, h.y, 70, '#ef4444', 0.25);
              h.cooldown = 2.6;
            }
          } else {
            if (d > 300) {
              h.vx = (dx / d) * 105;
              h.vy = (dy / d) * 105;
            } else {
              h.vx *= 0.85;
              h.vy *= 0.85;
            }
            if (h.cooldown <= 0 && d < 660) {
              h.ceroCharge = 0.9;
              bleachAudio.play('ceroCharge');
            }
          }
        } else if (h.kind === 'boss') {
          if (!this.bossEnraged && h.hp / h.maxHp < 0.5) {
            this.bossEnraged = true;
            this.camShake = 18;
            bleachAudio.play('bossRoar');
            this.spawnRing(h.x, h.y, 320, '#ef4444', 0.8);
            this.spawnBurst(h.x, h.y, 44, '#ef4444', 36, 320, true);
            this.toast(`${this.theme.bossName.toUpperCase()} ENRAGED!`, 'Phase 2 · Faster attacks & wider Cero volleys!');
          }
          const rageSpd = this.bossEnraged ? 1.38 : 1.0;
          if (h.slamWarn > 0) {
            h.slamWarn -= dt;
            h.vx *= 0.8;
            h.vy *= 0.8;
            if (h.slamWarn <= 0) {
              this.spawnRing(h.x, h.y, this.bossEnraged ? 290 : 250, this.bossEnraged ? '#ef4444' : this.theme.bossColor, 0.58);
              this.camShake = Math.max(this.camShake, this.bossEnraged ? 16 : 14);
              bleachAudio.play('slashHeavy');
              if (d < (this.bossEnraged ? 250 : 225) && this.pz < 38) this.damagePlayer(this.bossEnraged ? 30 : 26, h.x, h.y);
              h.cooldown = this.bossEnraged ? 1.9 : 2.7;
            }
          } else {
            h.vx = (dx / d) * 125 * rageSpd;
            h.vy = (dy / d) * 125 * rageSpd;
            if (h.cooldown <= 0 && d < 260) {
              h.slamWarn = this.bossEnraged ? 0.72 : 0.9;
              bleachAudio.play('ceroCharge');
            } else if (h.cooldown <= 0 && d > 310) {
              const a = Math.atan2(dy, dx);
              const spread = this.bossEnraged ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.22, 0, 0.22];
              for (const off of spread) {
                this.ceroOrbs.push({ x: h.x, y: h.y, vx: Math.cos(a + off) * (this.bossEnraged ? 510 : 440), vy: Math.sin(a + off) * (this.bossEnraged ? 510 : 440), life: 2.3, radius: 14 });
              }
              h.cooldown = this.bossEnraged ? 2.1 : 2.8;
            }
          }
        } else {
          const spd = h.kind === 'brute' ? 115 : 158;
          if (d > 48) {
            h.vx += ((dx / d) * spd - h.vx) * 0.14;
            h.vy += ((dy / d) * spd - h.vy) * 0.14;
          } else if (h.cooldown <= 0 && this.pz < 30) {
            this.damagePlayer(h.kind === 'brute' ? 16 : 10, h.x, h.y);
            h.cooldown = 1.25;
          }
        }
      } else {
        h.vx *= 0.9;
        h.vy *= 0.9;
      }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
    }

    if (combatNow !== this.inCombat) {
      this.inCombat = combatNow;
      bleachAudio.setCombatMode(combatNow);
    }

    // Collect Soul Orbs
    for (const o of this.orbs) {
      if (o.collected) continue;
      if (Math.hypot(o.x - this.px, o.y - this.py) < 62) {
        o.collected = true;
        this.orbsCollected += 1;
        this.score += 65;
        this.hp = Math.min(this.maxHp, this.hp + 5);
        this.sp = Math.min(this.maxSp, this.sp + 14);
        this.bankaiCharge = Math.min(100, this.bankaiCharge + 7);
        this.spawnBurst(o.x, o.y, 18, '#38bdf8', 10, 130, true);
        this.spawnFloat(o.x, o.y, 44, '+ORB', '#7dd3fc');
        bleachAudio.play('orbPickup');
      }
    }

    // Update particles / afterimages / rings / floating text
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vz -= 460 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      r.r = r.maxR * (1 - Math.pow(1 - t, 2.2));
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.floatNums.length - 1; i >= 0; i--) {
      const f = this.floatNums[i];
      f.z += 56 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floatNums.splice(i, 1);
    }
    for (let i = this.slashTrails.length - 1; i >= 0; i--) {
      this.slashTrails[i].life -= dt;
      if (this.slashTrails[i].life <= 0) this.slashTrails.splice(i, 1);
    }
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life -= dt;
      if (this.lightningBolts[i].life <= 0) this.lightningBolts.splice(i, 1);
    }
    for (let i = this.impactSparks.length - 1; i >= 0; i--) {
      const sp = this.impactSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.88;
      sp.vy *= 0.88;
      sp.life -= dt;
      if (sp.life <= 0) this.impactSparks.splice(i, 1);
    }
    this.impactFlash = Math.max(0, this.impactFlash - dt * 2.2);

    // Subtle footstep dust / Reiatsu sparks while sprinting!
    const moveSpd = Math.hypot(this.pvx, this.pvy);
    if (this.grounded && moveSpd > 140) {
      this.footDustTimer -= dt;
      if (this.footDustTimer <= 0) {
        this.footDustTimer = this.bankaiActive ? 0.05 : 0.1;
        this.particles.push({
          x: this.px + (Math.random() - 0.5) * 18,
          y: this.py + (Math.random() - 0.5) * 8,
          z: 4,
          vx: -this.pvx * 0.16 + (Math.random() - 0.5) * 28,
          vy: -this.pvy * 0.16 + (Math.random() - 0.5) * 24,
          vz: 24 + Math.random() * 28,
          size: this.bankaiActive ? 4.5 : 3.6,
          color: this.bankaiActive ? '#ef4444' : this.theme.meadowHighlight,
          life: 0.34,
          maxLife: 0.34,
          glow: this.bankaiActive,
        });
      }
    }

    // Update drifting ambient spiritual motes in screen space
    for (const m of this.ambientMotes) {
      m.x = (m.x + m.vx * dt) % Math.max(1, this.viewW);
      m.y -= Math.abs(m.vy) * dt;
      if (m.y < -12) m.y = this.viewH + 12;
    }

    // Smooth Zelda-style camera with subtle look-ahead toward locked threat/objective!
    const lookBiasX = Math.cos(this.lookAngle) * (this.lockKind === 'danger' || this.lockKind === 'enemy' ? 68 : 28);
    const lookBiasY = Math.sin(this.lookAngle) * (this.lockKind === 'danger' || this.lockKind === 'enemy' ? 50 : 20);
    const targetCamX = this.px + this.pvx * 0.12 + lookBiasX;
    const targetCamY = this.py + this.pvy * 0.12 + lookBiasY;
    const camLerp = 1 - Math.exp(-8 * dt);
    this.camX += (targetCamX - this.camX) * camLerp;
    this.camY += (targetCamY - this.camY) * camLerp;
    const targetZoom = this.bankaiActive ? 1.07 : this.dangerAlert ? 0.96 : 1.0;
    this.camZoom += (targetZoom - this.camZoom) * 0.08;
  }

  private hitHollow(h: HollowEntity, dmg: number, dx: number, dy: number, isCrit: boolean) {
    h.hp -= dmg;
    h.hitFlash = 1;
    const dist = Math.max(1, Math.hypot(dx, dy));
    h.vx += (dx / dist) * (h.kind === 'boss' ? 85 : 270);
    h.vy += (dy / dist) * (h.kind === 'boss' ? 85 : 270);
    this.bankaiCharge = Math.min(100, this.bankaiCharge + (this.bankaiActive ? 0 : 9));
    this.hitStop = isCrit ? 0.055 : 0.032;
    this.camShake = Math.max(this.camShake, isCrit ? 8.5 : 4.5);
    this.spawnBurst(h.x, h.y, 26, isCrit ? '#fde047' : this.bankaiActive ? '#ef4444' : '#38bdf8', isCrit ? 18 : 11, 240, true);
    this.spawnSparks(h.x, h.y, 34, isCrit ? '#fde047' : this.bankaiActive ? '#ef4444' : '#7dd3fc', isCrit ? 14 : 8);
    if (isCrit) {
      this.impactFlash = Math.max(this.impactFlash, 0.25);
      this.spawnRing(h.x, h.y, 92, '#fde047', 0.32);
    }
    this.spawnFloat(h.x, h.y, 64, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? '#fde047' : '#ffffff', isCrit);
    bleachAudio.play(isCrit ? 'critSlash' : 'hit');

    if (h.hp <= 0) {
      h.alive = false;
      this.hollowsDefeated += 1;
      this.score += h.kind === 'boss' ? 1600 : h.kind === 'brute' ? 280 : 180;
      this.bankaiCharge = Math.min(100, this.bankaiCharge + (h.kind === 'boss' ? 50 : 16));
      this.spawnBurst(h.x, h.y, 32, this.theme.accent, h.kind === 'boss' ? 48 : 22, 320, true);
      this.spawnSparks(h.x, h.y, 38, h.kind === 'boss' ? '#ef4444' : this.theme.accent, h.kind === 'boss' ? 26 : 12);
      this.spawnRing(h.x, h.y, h.kind === 'boss' ? 300 : 130, '#ffffff', 0.58);
      if (h.kind === 'boss') {
        this.impactFlash = 0.62;
        this.spawnLightningBolt(h.x, h.y - 420, h.x, h.y, '#ef4444', 5);
        this.spawnLightningBolt(h.x - 80, h.y - 360, h.x + 20, h.y, '#fde047', 3.5);
      }
      bleachAudio.play('hollowDefeat');
      if (h.kind === 'boss') {
        this.toast(`${this.theme.bossName} Defeated!`, 'Free Renji & enter the Senkaimon Portal!');
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    const T = this.theme;

    ctx.save();
    ctx.fillStyle = T.groundB;
    ctx.fillRect(0, 0, w, h);

    const shakeX = (Math.random() - 0.5) * this.camShake;
    const shakeY = (Math.random() - 0.5) * this.camShake;

    ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    const halfViewW = (w * 0.55) / this.camZoom;
    const halfViewH = (h * 0.58) / this.camZoom;
    const minX = this.camX - halfViewW;
    const maxX = this.camX + halfViewW;
    const minY = this.camY - halfViewH;
    const maxY = this.camY + halfViewH;

    // 1. Layered painted terrain tiles with meadow texture variation
    const tileStep = 440;
    const tx0 = Math.floor(minX / tileStep) * tileStep;
    const ty0 = Math.floor(minY / tileStep) * tileStep;
    for (let x = tx0; x <= maxX; x += tileStep) {
      for (let y = ty0; y <= maxY; y += tileStep) {
        const hv = b25Hash(Math.round(x / tileStep), Math.round(y / tileStep), this.worldId + 3);
        ctx.fillStyle = hv > 0.5 ? T.groundA : T.groundB;
        ctx.fillRect(x, y, tileStep + 1, tileStep + 1);
        if (hv > 0.72) {
          ctx.fillStyle = T.meadowHighlight;
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.ellipse(x + tileStep * 0.5, y + tileStep * 0.5, tileStep * 0.42, tileStep * 0.3, hv, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    // Sanctuary biome ground halos
    for (const s of this.sanctuaries) {
      if (s.x + s.radius < minX || s.x - s.radius > maxX || s.y + s.radius < minY || s.y - s.radius > maxY) continue;
      const grd = ctx.createRadialGradient(s.x, s.y, 120, s.x, s.y, s.radius);
      grd.addColorStop(0, `${s.color}36`);
      grd.addColorStop(1, `${s.color}00`);
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Winding pilgrimage dirt roads connecting Crossroads to all 5 Friends
    ctx.lineCap = 'round';
    ctx.strokeStyle = T.roadEdge;
    ctx.lineWidth = 148;
    for (const f of this.friends) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(f.spec.x, f.spec.y);
      ctx.stroke();
    }
    ctx.strokeStyle = T.road;
    ctx.lineWidth = 114;
    for (const f of this.friends) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(f.spec.x, f.spec.y);
      ctx.stroke();
    }
    // Crossroads courtyard plaza
    ctx.fillStyle = T.roadEdge;
    ctx.beginPath();
    ctx.ellipse(0, 0, 560, 460, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = T.road;
    ctx.beginPath();
    ctx.ellipse(0, 0, 515, 420, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Scenic ponds / lava / astral lakes with animated ripples & bridges
    for (const p of this.ponds) {
      if (p.x + p.rx < minX - 200 || p.x - p.rx > maxX + 200 || p.y + p.ry < minY - 200 || p.y - p.ry > maxY + 200) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx + 28, p.ry + 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = T.water;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = T.waterGlow;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.45;
      for (let k = 0; k < 3; k++) {
        const phase = (this.elapsed * 0.45 + k * 0.33) % 1;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx * (0.28 + phase * 0.58), p.ry * (0.28 + phase * 0.58), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Sparkling sunlit water caustics shimmer
      ctx.fillStyle = '#ffffff';
      for (let cIdx = 0; cIdx < 6; cIdx++) {
        const sx = p.x + Math.sin(this.elapsed * 0.8 + cIdx * 1.9) * p.rx * 0.56;
        const sy = p.y + Math.cos(this.elapsed * 0.65 + cIdx * 2.4) * p.ry * 0.5;
        ctx.globalAlpha = 0.22 + 0.18 * Math.sin(this.elapsed * 3.4 + cIdx);
        ctx.beginPath();
        ctx.ellipse(sx, sy, 22 + (cIdx % 3) * 10, 5.5, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (p.bridge) {
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(p.x - 105, p.y - p.ry - 60, 210, p.ry * 2 + 120);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(p.x - 92, p.y - p.ry - 50, 184, p.ry * 2 + 100);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(p.x - 112, p.y - p.ry - 60, 14, p.ry * 2 + 120);
        ctx.fillRect(p.x + 98, p.y - p.ry - 60, 14, p.ry * 2 + 120);
      }
    }

    // 4. Chunked grass tufts / pebbles / wildflowers (60x world runs effortlessly!)
    const gx0 = Math.floor(minX / GRASS_CELL);
    const gx1 = Math.ceil(maxX / GRASS_CELL);
    const gy0 = Math.floor(minY / GRASS_CELL);
    const gy1 = Math.ceil(maxY / GRASS_CELL);
    for (let cx = gx0; cx <= gx1; cx++) {
      for (let cy = gy0; cy <= gy1; cy++) {
        const h1 = b25Hash(cx, cy, this.worldId + 71);
        const h2 = b25Hash(cx + 13, cy - 7, this.worldId + 93);
        const px = cx * GRASS_CELL + h1 * GRASS_CELL;
        const py = cy * GRASS_CELL + h2 * GRASS_CELL;
        if (Math.hypot(px, py) < 520 || this.isInWater(px, py)) continue;
        ctx.strokeStyle = T.meadowHighlight;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px - 6, py);
        ctx.quadraticCurveTo(px - 8, py - 12, px - 12, py - 16);
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + 2, py - 14, px + 5, py - 18);
        ctx.moveTo(px + 6, py);
        ctx.quadraticCurveTo(px + 9, py - 10, px + 14, py - 14);
        ctx.stroke();
        if (h1 > 0.78) {
          ctx.fillStyle = T.accentAlt;
          ctx.beginPath();
          ctx.arc(px + 12, py + 4, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 5. Drifting soft cloud shadows for rich depth
    ctx.fillStyle = T.cloudShadow;
    for (let i = 0; i < 4; i++) {
      const sx = ((this.camX + i * 740 + this.elapsed * 26) % 2960) - 1480 + this.camX;
      const sy = this.camY + Math.sin(this.elapsed * 0.2 + i * 2.1) * 320;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 340, 145, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Golden Pressure Seal Plates (floor layer)
    for (const pl of this.plates) {
      if (pl.x < minX - 100 || pl.x > maxX + 100 || pl.y < minY - 100 || pl.y > maxY + 100) continue;
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.fillStyle = pl.pressed ? pl.color : 'rgba(15,23,42,0.72)';
      ctx.strokeStyle = pl.pressed ? '#fef08a' : pl.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      if (pl.pressed) {
        const pulse = 54 + Math.sin(this.elapsed * 5) * 8;
        ctx.strokeStyle = `${pl.color}88`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Shockwave Rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Boss slam warning rings & Cero telegraph sightline
    for (const ho of this.hollows) {
      if (!ho.alive) continue;
      if (ho.slamWarn > 0) {
        ctx.save();
        ctx.strokeStyle = T.bossColor;
        ctx.fillStyle = `${T.bossColor}38`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(ho.x, ho.y, 230, 170, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (ho.ceroCharge > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(ho.x, ho.y - 26);
        ctx.lineTo(this.px, this.py - 26);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 9. Diegetic Threat / Objective Lock Sightline under active target!
    if (this.phase === 'PLAYING' && this.lockKind !== 'none') {
      const col =
        this.lockKind === 'danger' ? '#ef4444' :
        this.lockKind === 'enemy' ? '#f97316' :
        this.lockKind === 'puzzle' ? '#22d3ee' :
        this.lockKind === 'portal' ? '#a855f7' : '#fde047';
      const dist = Math.hypot(this.lockX - this.px, this.lockY - this.py);
      if (dist < 1400) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(this.px, this.py);
        ctx.lineTo(this.lockX, this.lockY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.translate(this.lockX, this.lockY);
        const rr = 34 + Math.sin(this.elapsed * 7) * 5;
        ctx.beginPath();
        ctx.ellipse(0, 0, rr, rr * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 10. Painter's Algorithm Y-Sorted 2.5D Render List
    const list: Renderable[] = [];

    // Chunked procedural trees, lanterns, rocks, torii arches
    const pcx0 = Math.floor(minX / PROP_CELL);
    const pcx1 = Math.ceil(maxX / PROP_CELL);
    const pcy0 = Math.floor(minY / PROP_CELL);
    const pcy1 = Math.ceil(maxY / PROP_CELL);
    for (let cx = pcx0; cx <= pcx1; cx++) {
      for (let cy = pcy0; cy <= pcy1; cy++) {
        const hv = b25Hash(cx, cy, this.worldId + 211);
        if (hv < 0.24) continue;
        const ox = (b25Hash(cx + 5, cy + 9, this.worldId + 307) - 0.5) * 240;
        const oy = (b25Hash(cx - 4, cy + 17, this.worldId + 401) - 0.5) * 240;
        const x = cx * PROP_CELL + ox;
        const y = cy * PROP_CELL + oy;
        if (Math.hypot(x, y) < 620 || this.isInWater(x, y)) continue;
        // Keep friend clearings open
        if (this.friends.some((f) => Math.hypot(x - f.spec.x, y - f.spec.y) < 520)) continue;
        // Keep roads clear
        let onRoad = false;
        for (const f of this.friends) {
          const l2 = f.spec.x * f.spec.x + f.spec.y * f.spec.y;
          const t = Math.max(0, Math.min(1, (x * f.spec.x + y * f.spec.y) / l2));
          if (Math.hypot(x - f.spec.x * t, y - f.spec.y * t) < 165) { onRoad = true; break; }
        }
        if (onRoad) continue;
        const sc = 0.85 + hv * 0.65;
        list.push({
          y,
          draw: (c) => {
            if (hv > 0.91) this.drawLantern(c, x, y, sc);
            else if (hv > 0.82) this.drawRock(c, x, y, sc);
            else this.drawTree(c, x, y, sc, T);
          },
        });
      }
    }

    // Senkaimon Dimensional Portal at Soul Crossroads
    list.push({
      y: this.portalY,
      draw: (c) => this.drawPortal(c, this.portalX, this.portalY, this.friends.every((f) => f.rescued)),
    });

    // Sacred Spirit Bells
    for (const b of this.bells) {
      if (b.x < minX - 180 || b.x > maxX + 180 || b.y < minY - 240 || b.y > maxY + 180) continue;
      list.push({ y: b.y, draw: (c) => this.drawBell(c, b) });
    }

    // Rune Seal Pillars
    for (const p of this.pillars) {
      if (p.x < minX - 140 || p.x > maxX + 140 || p.y < minY - 220 || p.y > maxY + 140) continue;
      list.push({ y: p.y, draw: (c) => this.drawPillar(c, p) });
    }

    // Reiatsu Crystal Switches
    for (const cr of this.crystals) {
      if (cr.x < minX - 140 || cr.x > maxX + 140 || cr.y < minY - 200 || cr.y > maxY + 140) continue;
      list.push({ y: cr.y, draw: (c) => this.drawCrystal(c, cr) });
    }

    // Soul Orbs
    for (const o of this.orbs) {
      if (o.collected || o.x < minX - 80 || o.x > maxX + 80 || o.y < minY - 80 || o.y > maxY + 80) continue;
      list.push({ y: o.y, draw: (c) => this.drawOrb(c, o.x, o.y) });
    }

    // Trapped & Rescued Friends
    for (const f of this.friends) {
      if (f.spec.x < minX - 200 || f.spec.x > maxX + 200 || f.spec.y < minY - 260 || f.spec.y > maxY + 200) continue;
      list.push({ y: f.spec.y, draw: (c) => this.drawFriend(c, f) });
    }

    // Hollows & Boss
    for (const ho of this.hollows) {
      if (!ho.alive || ho.x < minX - 220 || ho.x > maxX + 220 || ho.y < minY - 260 || ho.y > maxY + 220) continue;
      list.push({ y: ho.y, draw: (c) => this.drawHollow(c, ho) });
    }

    // Afterimages
    for (const ai of this.afterimages) {
      list.push({
        y: ai.y - 1,
        draw: (c) => {
          c.save();
          c.globalAlpha = Math.max(0, ai.life * 2.2);
          c.translate(ai.x, ai.y - ai.z);
          c.fillStyle = ai.color;
          c.beginPath();
          c.ellipse(0, -34, 16, 30, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        },
      });
    }

    // Hero Ichigo with Zangetsu locked toward threats & objectives!
    list.push({ y: this.py, draw: (c) => this.drawIchigo(c) });

    list.sort((a, b) => a.y - b.y);
    for (const item of list) item.draw(ctx);

    // 11. Multi-layered glowing Getsuga Tensho waves with additive bloom aura!
    for (const wv of this.waves) {
      ctx.save();
      ctx.translate(wv.x, wv.y - 30);
      ctx.rotate(wv.angle);
      const rad = wv.bankai ? 72 : 56;
      const lifeRatio = Math.max(0.2, wv.life / wv.maxLife);
      // Outer additive Reiatsu bloom
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42 * lifeRatio;
      ctx.strokeStyle = wv.bankai ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = wv.bankai ? 26 : 20;
      ctx.beginPath();
      ctx.arc(-4, 0, rad, -1.24, 1.24);
      ctx.stroke();
      // Trailing energy wisp ribbon
      ctx.globalAlpha = 0.5 * lifeRatio;
      ctx.strokeStyle = wv.bankai ? '#f97316' : '#7dd3fc';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(-22, 0, rad * 0.88, -1.0, 1.0);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      // Core crescent blade
      ctx.fillStyle = wv.bankai ? '#09090b' : '#38bdf8';
      ctx.strokeStyle = wv.bankai ? '#ef4444' : '#f0f9ff';
      ctx.lineWidth = wv.bankai ? 6.5 : 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, -1.18, 1.18);
      ctx.quadraticCurveTo(wv.bankai ? 18 : 14, 0, Math.cos(-1.18) * rad, Math.sin(-1.18) * rad);
      ctx.fill();
      ctx.stroke();
      // Incandescent white leading edge
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(3, 0, rad - 1, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // 11b. Persistent glowing anime sword slash ribbons!
    for (const st of this.slashTrails) {
      const a = Math.max(0, st.life / st.maxLife);
      ctx.save();
      ctx.translate(st.x, st.y - 36);
      ctx.rotate(st.angle);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.78;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = (st.heavy ? 24 : 16) * a;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, st.radius, -1.15, 1.15);
      ctx.stroke();
      ctx.globalAlpha = a * 0.95;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (st.heavy ? 7 : 4.5) * a;
      ctx.beginPath();
      ctx.arc(2, 0, st.radius - 4, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // 11c. Branching crackling spiritual lightning bolts!
    for (const bolt of this.lightningBolts) {
      const a = Math.max(0, bolt.life / bolt.maxLife);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      bolt.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.globalAlpha = a * 0.72;
      ctx.strokeStyle = bolt.color;
      ctx.lineWidth = bolt.width * 3.2;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = bolt.width * 0.95;
      ctx.stroke();
      ctx.restore();
    }

    // 11d. Razor-sharp directional impact sparks!
    for (const sp of this.impactSparks) {
      const a = Math.max(0, sp.life / sp.maxLife);
      const spd = Math.hypot(sp.vx, sp.vy) || 1;
      const nx = sp.vx / spd;
      const ny = sp.vy / spd;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.6 * a + 0.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y - sp.z);
      ctx.lineTo(sp.x - nx * sp.len, sp.y - sp.z - ny * sp.len);
      ctx.stroke();
      ctx.restore();
    }

    // 12. Cero enemy projectiles with plasma rings & fiery tails
    for (const c of this.ceroOrbs) {
      ctx.save();
      const sp = Math.hypot(c.vx, c.vy) || 1;
      const tx = -c.vx / sp;
      const ty = -c.vy / sp;
      // Glowing plasma comet tail
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(239,68,68,0.68)';
      ctx.lineWidth = c.radius * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 26);
      ctx.lineTo(c.x + tx * 46, c.y - 26 + ty * 46);
      ctx.stroke();
      const grd = ctx.createRadialGradient(c.x, c.y - 26, 2, c.x, c.y - 26, c.radius * 2.5);
      grd.addColorStop(0, '#ffffff');
      grd.addColorStop(0.32, '#ef4444');
      grd.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(c.x, c.y - 26, c.radius * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 13. Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.z, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 14. In-world golden Objective Compass Arrow & red Danger Indicator orbiting Ichigo!
    if (this.phase === 'PLAYING') {
      const ca = Math.atan2(this.lockY - this.py, this.lockX - this.px);
      const ax = this.px + Math.cos(ca) * 76;
      const ay = this.py + Math.sin(ca) * 56;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ca);
      ctx.fillStyle = this.dangerAlert ? '#ef4444' : this.lockKind === 'enemy' ? '#f97316' : this.lockKind === 'puzzle' ? '#22d3ee' : '#fde047';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 15. Floating damage & crit popups
    for (const f of this.floatNums) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = f.big ? '900 18px sans-serif' : '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y - f.z);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - f.z);
      ctx.restore();
    }

    ctx.restore();

    // Draw Timed Spirit Surge ring if active (in world space, drawn before restore via screen coords? Actually let's draw surge ring right here cleanly in screen coords!)
    if (this.surgeEvent) {
      const sx = (this.surgeEvent.x - this.camX) * this.camZoom + w * 0.5;
      const sy = (this.surgeEvent.y - this.camY) * this.camZoom + h * 0.5;
      const ratio = Math.max(0, this.surgeEvent.timer / this.surgeEvent.maxTimer);
      ctx.save();
      ctx.translate(sx, sy);
      const grd = ctx.createRadialGradient(0, 0, 8, 0, 0, 66 * this.camZoom);
      grd.addColorStop(0, 'rgba(254,240,138,0.68)');
      grd.addColorStop(0.6, 'rgba(250,204,21,0.28)');
      grd.addColorStop(1, 'rgba(250,204,21,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(0, 0, 66 * this.camZoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 48 * this.camZoom, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.font = '900 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SURGE ${Math.ceil(this.surgeEvent.timer)}s`, 0, -56 * this.camZoom);
      ctx.restore();
    }

    // 16. Screen-space volumetric diagonal god-rays, daylight glow, speed lines & weather!
    ctx.save();
    ctx.fillStyle = T.skyGlow;
    for (let i = 0; i < 3; i++) {
      const rx = ((i * w * 0.36 + this.elapsed * 14) % (w + 300)) - 150;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 140, 0);
      ctx.lineTo(rx - 180, h);
      ctx.lineTo(rx - 320, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const sky = ctx.createRadialGradient(w * 0.5, h * 0.14, 60, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
    sky.addColorStop(0, T.skyGlow);
    sky.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Dynamic anime speed lines during Bankai, Getsuga flash, or Soul Fever!
    if ((this.bankaiActive || this.speedFlash > 0.25 || this.comboCount >= 10) && this.phase === 'PLAYING') {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      const col = this.bankaiActive ? 'rgba(239,68,68,0.26)' : this.comboCount >= 10 ? 'rgba(250,204,21,0.2)' : 'rgba(125,211,252,0.22)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      const lineCount = 18;
      for (let i = 0; i < lineCount; i++) {
        const ang = (i / lineCount) * Math.PI * 2 + Math.sin(this.elapsed * 11 + i) * 0.08;
        const r0 = Math.min(w, h) * 0.34 + (Math.sin(this.elapsed * 16 + i * 3) + 1) * 28;
        const r1 = Math.max(w, h) * 0.72;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Soft drifting cloud shadows sweeping across the screen for 2.5D depth
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.08)';
    for (let i = 0; i < 3; i++) {
      const cx = ((i * w * 0.48 + this.elapsed * 26) % (w + 520)) - 260;
      const cy = h * (0.24 + i * 0.27);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 220, 74, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Glowing floating ambient spiritual motes
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.ambientMotes) {
      const pulse = 0.28 + 0.55 * Math.abs(Math.sin(this.elapsed * 2.1 + m.phase));
      ctx.fillStyle = this.bankaiActive ? '#fca5a5' : T.weatherColor;
      ctx.globalAlpha = pulse * 0.6;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Dramatic impact flash on Bankai, crits, Getsuga & boss defeat!
    if (this.impactFlash > 0.01) {
      ctx.save();
      const fg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      fg.addColorStop(0, `rgba(255,255,255,${(this.impactFlash * 0.36).toFixed(2)})`);
      fg.addColorStop(1, this.bankaiActive ? `rgba(239,68,68,${(this.impactFlash * 0.28).toFixed(2)})` : `rgba(250,204,21,${(this.impactFlash * 0.22).toFixed(2)})`);
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Cinematic letterbox bars during Shunpo slow-motion counter!
    if (this.slowMoTimer > 0 && this.phase === 'PLAYING') {
      const barH = Math.min(34, Math.round(this.slowMoTimer * 95));
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
    }

    if (this.lightningFlash > 0.01) {
      ctx.fillStyle = `rgba(224,242,254,${(this.lightningFlash * 0.55).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.save();
    for (const d of this.weather) {
      if (T.weather === 'rain') {
        ctx.strokeStyle = T.weatherColor;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + 18);
        ctx.stroke();
      } else if (T.weather === 'fireflies' || T.weather === 'stardust') {
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(this.elapsed * 2.5 + d.phase));
        ctx.fillStyle = T.weatherColor;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      } else if (T.weather === 'mist') {
        ctx.fillStyle = T.weatherColor;
        ctx.globalAlpha = 0.08;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.size * 20, d.size * 7, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = T.weatherColor;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 0, d.size, d.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number, T: B25WorldTheme) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 42 * sc, 16 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    if (T.treeStyle === 'crystal') {
      ctx.fillStyle = T.foliageA;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -108 * sc);
      ctx.lineTo(24 * sc, -24 * sc);
      ctx.lineTo(0, 6 * sc);
      ctx.lineTo(-24 * sc, -24 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = T.foliageB;
      ctx.beginPath();
      ctx.moveTo(0, -108 * sc);
      ctx.lineTo(12 * sc, -22 * sc);
      ctx.lineTo(-6 * sc, -22 * sc);
      ctx.closePath();
      ctx.fill();
    } else if (T.treeStyle === 'bamboo') {
      ctx.fillStyle = T.trunk;
      for (const ox of [-10, 0, 12]) {
        ctx.fillRect((ox - 3) * sc, -110 * sc, 6 * sc, 114 * sc);
      }
      ctx.fillStyle = T.foliageA;
      ctx.beginPath();
      ctx.ellipse(0, -96 * sc, 36 * sc, 22 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = T.foliageB;
      ctx.beginPath();
      ctx.ellipse(10 * sc, -106 * sc, 22 * sc, 12 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (T.treeStyle === 'dead') {
      ctx.strokeStyle = T.trunk;
      ctx.lineWidth = 8 * sc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -82 * sc);
      ctx.moveTo(0, -48 * sc);
      ctx.lineTo(-28 * sc, -78 * sc);
      ctx.moveTo(0, -56 * sc);
      ctx.lineTo(26 * sc, -88 * sc);
      ctx.stroke();
    } else {
      ctx.fillStyle = T.trunk;
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.fillRect(-10 * sc, -48 * sc, 20 * sc, 52 * sc);
      ctx.strokeRect(-10 * sc, -48 * sc, 20 * sc, 52 * sc);
      ctx.fillStyle = T.foliageA;
      ctx.beginPath();
      ctx.arc(0, -76 * sc, 42 * sc, 0, Math.PI * 2);
      ctx.arc(-28 * sc, -58 * sc, 28 * sc, 0, Math.PI * 2);
      ctx.arc(28 * sc, -58 * sc, 28 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = T.foliageB;
      ctx.beginPath();
      ctx.arc(-8 * sc, -86 * sc, 24 * sc, 0, Math.PI * 2);
      ctx.arc(16 * sc, -72 * sc, 18 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 18 * sc, 7 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-6 * sc, -36 * sc, 12 * sc, 38 * sc);
    const grd = ctx.createRadialGradient(0, -40 * sc, 2, 0, -40 * sc, 44 * sc);
    grd.addColorStop(0, 'rgba(253,224,71,0.8)');
    grd.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, -40 * sc, 44 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-8 * sc, -48 * sc, 16 * sc, 14 * sc);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-16 * sc, -48 * sc);
    ctx.lineTo(0, -60 * sc);
    ctx.lineTo(16 * sc, -48 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 28 * sc, 11 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26 * sc, 2);
    ctx.lineTo(-16 * sc, -26 * sc);
    ctx.lineTo(12 * sc, -30 * sc);
    ctx.lineTo(28 * sc, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawPortal(ctx: CanvasRenderingContext2D, x: number, y: number, ready: boolean) {
    ctx.save();
    ctx.translate(x, y);
    // Torii Gate frame around Senkaimon!
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 120, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    const col = ready ? '#a855f7' : this.theme.accent;
    const grd = ctx.createRadialGradient(0, -76, 10, 0, -76, 92);
    grd.addColorStop(0, ready ? '#f5d0fe' : '#e0f2fe');
    grd.addColorStop(0.55, col);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(0, -76, 78 + Math.sin(this.elapsed * 4) * 5, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red torii pillars
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    ctx.fillRect(-86, -162, 18, 170);
    ctx.strokeRect(-86, -162, 18, 170);
    ctx.fillRect(68, -162, 18, 170);
    ctx.strokeRect(68, -162, 18, 170);
    ctx.fillRect(-114, -172, 228, 18);
    ctx.strokeRect(-114, -172, 228, 18);
    ctx.fillRect(-98, -138, 196, 12);
    ctx.strokeRect(-98, -138, 196, 12);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ready ? 'SENKAIMON OPEN [F]' : 'SENKAIMON GATE', 0, -184);
    ctx.restore();
  }

  private drawBell(ctx: CanvasRenderingContext2D, b: BellEntity) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-38, -86, 12, 92);
    ctx.fillRect(26, -86, 12, 92);
    ctx.fillRect(-48, -94, 96, 14);
    ctx.save();
    ctx.translate(0, -82);
    ctx.rotate(Math.sin(this.elapsed * 16) * b.swing * 0.45);
    ctx.fillStyle = b.rung ? '#fde047' : '#d97706';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-18, 42);
    ctx.lineTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.lineTo(18, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = b.rung ? '#86efac' : '#fde047';
    ctx.font = '700 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.rung ? 'BELL RUNG' : 'HIT BELL [J]', 0, -104);
    ctx.restore();
  }

  private drawPillar(ctx: CanvasRenderingContext2D, p: PillarEntity) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.lit ? '#f8fafc' : '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-16, -86, 32, 88);
    ctx.strokeRect(-16, -86, 32, 88);
    ctx.fillStyle = p.lit ? p.color : '#64748b';
    ctx.beginPath();
    ctx.arc(0, -56, p.lit ? 11 + Math.sin(this.elapsed * 7) * 2 : 8, 0, Math.PI * 2);
    ctx.fill();
    if (p.lit) {
      const grd = ctx.createRadialGradient(0, -56, 4, 0, -56, 65);
      grd.addColorStop(0, `${p.color}88`);
      grd.addColorStop(1, `${p.color}00`);
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(0, -56, 65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCrystal(ctx: CanvasRenderingContext2D, c: CrystalEntity) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = Math.sin(this.elapsed * 3.5 + c.id) * 5;
    ctx.fillStyle = c.active ? c.color : '#475569';
    ctx.strokeStyle = c.hitFlash > 0 ? '#ffffff' : '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -70 + bob);
    ctx.lineTo(18, -36 + bob);
    ctx.lineTo(0, -4 + bob);
    ctx.lineTo(-18, -36 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawOrb(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const bob = Math.sin(this.elapsed * 4.5 + x * 0.01) * 5;
    ctx.save();
    ctx.translate(x, y - 18 + bob);
    const grd = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.45, '#38bdf8');
    grd.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawFriend(ctx: CanvasRenderingContext2D, f: FriendEntity) {
    const s = f.spec;
    ctx.save();
    ctx.translate(s.x, s.y);
    // Tall glowing sky beacon pillar so you can spot trapped friends across huge 60x vistas!
    if (!f.rescued) {
      const beam = ctx.createLinearGradient(0, 0, 0, -480);
      beam.addColorStop(0, `${s.accent}66`);
      beam.addColorStop(1, `${s.accent}00`);
      ctx.fillStyle = beam;
      ctx.fillRect(-26, -480, 52, 480);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = s.robe;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -44, 28, 44, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -56, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.hair;
    ctx.beginPath();
    ctx.arc(0, -61, 12, Math.PI, Math.PI * 2);
    ctx.fill();

    // Energy cage if still trapped
    if (!f.rescued) {
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.72;
      ctx.strokeRect(-28, -82, 56, 86);
      for (const bx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(bx, -82);
        ctx.lineTo(bx, 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = f.rescued ? '#86efac' : '#fde047';
    ctx.font = '800 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.rescued ? `${s.name} (FREED)` : s.name, 0, -94);
    ctx.restore();
  }

  private drawHollow(ctx: CanvasRenderingContext2D, h: HollowEntity) {
    const isBoss = h.kind === 'boss';
    const enraged = isBoss && this.bossEnraged;
    const sc = isBoss ? 2.2 : h.kind === 'brute' ? 1.38 : 1.0;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 28 * sc, 11 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Enraged Phase 2 Boss pulsing halo
    if (enraged) {
      const aura = ctx.createRadialGradient(0, -40 * sc, 12, 0, -40 * sc, 62 * sc);
      aura.addColorStop(0, 'rgba(239,68,68,0.45)');
      aura.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -40 * sc, 62 * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    const bob = Math.sin(this.elapsed * (enraged ? 8 : 5) + h.id) * 3.5;
    ctx.scale(h.facing, 1);

    // Mantle / body silhouette
    ctx.fillStyle = h.hitFlash > 0 ? '#ffffff' : h.stunTimer > 0 ? '#475569' : enraged ? '#1c0b12' : '#0b1120';
    ctx.strokeStyle = enraged ? '#ef4444' : isBoss ? this.theme.bossColor : h.kind === 'cero' ? '#ef4444' : '#334155';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-24 * sc, 0);
    ctx.quadraticCurveTo(-22 * sc, -48 * sc + bob, 0, -68 * sc + bob);
    ctx.quadraticCurveTo(22 * sc, -48 * sc + bob, 24 * sc, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Clawed arms reaching forward
    ctx.strokeStyle = h.hitFlash > 0 ? '#ffffff' : '#1e293b';
    ctx.lineWidth = 6 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8 * sc, -38 * sc + bob);
    ctx.lineTo(24 * sc, -26 * sc + bob + Math.sin(this.elapsed * 6 + h.id) * 4);
    ctx.stroke();

    // Chest rib bone highlights for Menos / Brutes
    if (isBoss || h.kind === 'brute') {
      ctx.strokeStyle = 'rgba(241,245,249,0.5)';
      ctx.lineWidth = 2.2;
      for (let r = 0; r < 3; r++) {
        const ry = (-44 + r * 11) * sc + bob;
        ctx.beginPath();
        ctx.moveTo(-10 * sc, ry);
        ctx.quadraticCurveTo(0, ry + 5 * sc, 11 * sc, ry);
        ctx.stroke();
      }
    }

    // Bone Hollow mask with curved horns!
    ctx.fillStyle = h.hitFlash > 0 ? '#ffffff' : '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    // Horns
    ctx.beginPath();
    ctx.moveTo(-4 * sc, -72 * sc + bob);
    ctx.lineTo(-14 * sc, -94 * sc + bob);
    ctx.lineTo(2 * sc, -76 * sc + bob);
    ctx.moveTo(8 * sc, -72 * sc + bob);
    ctx.lineTo(18 * sc, -96 * sc + bob);
    ctx.lineTo(14 * sc, -72 * sc + bob);
    ctx.fill();
    ctx.stroke();

    // Skull mask
    ctx.beginPath();
    ctx.ellipse(4 * sc, -62 * sc + bob, 14.5 * sc, 16.5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cracked cheek markings
    ctx.strokeStyle = enraged ? '#ef4444' : '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2 * sc, -54 * sc + bob);
    ctx.lineTo(8 * sc, -48 * sc + bob);
    ctx.stroke();
    // Glowing eye
    ctx.fillStyle = enraged ? '#fde047' : isBoss ? this.theme.bossColor : '#ef4444';
    ctx.beginPath();
    ctx.arc(9 * sc, -62 * sc + bob, 3.6 * sc, 0, Math.PI * 2);
    ctx.fill();

    // Health bar above non-boss damaged Hollows
    ctx.restore();
    if (!isBoss && h.hp < h.maxHp) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(h.x - 24, h.y - 102 * sc, 48, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(h.x - 23, h.y - 101 * sc, 46 * Math.max(0, h.hp / h.maxHp), 4);
    }
  }

  private drawIchigo(ctx: CanvasRenderingContext2D) {
    // Dynamic flowing scarf / ribbon drawn in world coordinates behind Ichigo!
    if (this.scarfNodes.length >= 2) {
      ctx.save();
      ctx.strokeStyle = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#fde047' : '#f8fafc';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(this.scarfNodes[0].x, this.scarfNodes[0].y);
      for (let i = 1; i < this.scarfNodes.length; i++) {
        ctx.lineTo(this.scarfNodes[i].x, this.scarfNodes[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.px, this.py);

    // Shrinking ground shadow for crisp 2.5D jump height readability
    const shScale = Math.max(0.35, 1 - this.pz / 180);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 26 * shScale, 10 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bankai / Counter / Soul Fever aura ring at feet
    if (this.bankaiActive || this.dangerAlert || this.counterBuff || this.comboCount >= 10) {
      ctx.strokeStyle = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#fde047' : this.comboCount >= 10 ? '#facc15' : '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, 36 + Math.sin(this.elapsed * 9) * 4, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, -this.pz);
    const sx = 1 + this.squash * 0.25;
    const sy = 1 - this.squash * 0.22;
    ctx.scale(this.facing * sx, sy);

    const stride = this.grounded && Math.hypot(this.pvx, this.pvy) > 35 ? Math.sin(this.walkPhase) * 9.5 : 0;

    // Legs / Hakama with subtle cel highlight
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-14 + stride * 0.42, -28, 12, 28, 4);
    ctx.roundRect(2 - stride * 0.42, -28, 12, 28, 4);
    ctx.fill();
    ctx.stroke();

    // Flowing Shihakusho / Bankai coat tails
    ctx.fillStyle = this.bankaiActive ? '#09090b' : '#111827';
    ctx.beginPath();
    ctx.roundRect(-16, -56, 32, 35, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = this.bankaiActive ? '#ef4444' : '#f8fafc';
    ctx.fillRect(-16, -36, 32, 5);
    ctx.fillRect(-3.5, -55, 7, 19);

    // Head & spiky orange Ichigo hair with anime sheen
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -68, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Focused glowing eyes pointing toward threat/objective!
    ctx.fillStyle = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#f59e0b' : '#0f172a';
    ctx.fillRect(4, -70, 4, 2.8);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-15, -70);
    ctx.lineTo(-10, -88);
    ctx.lineTo(-2, -80);
    ctx.lineTo(4, -90);
    ctx.lineTo(10, -79);
    ctx.lineTo(17, -74);
    ctx.lineTo(12, -66);
    ctx.lineTo(-12, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glossy hair highlight arc
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -80);
    ctx.lineTo(4, -84);
    ctx.stroke();

    // Giant Zangetsu held in hand with hilt wraps & metallic edge sheen!
    ctx.save();
    ctx.translate(6, -44);
    const swordAngle =
      this.attackTimer > 0
        ? (this.attackCombo === 1 ? -1.4 : -2.2) + (1 - this.attackTimer / this.attackDur) * 3.9
        : -0.95 + Math.sin(this.elapsed * 3) * 0.05;
    ctx.rotate(swordAngle);
    if (this.bankaiActive) {
      // Tensa Zangetsu sleek black katana with blazing crimson aura & chain!
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.6;
      ctx.fillRect(0, -4, 82, 8);
      ctx.strokeRect(0, -4, 82, 8);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-10, -3, 12, 6);
    } else {
      // Classic Giant Cleaver Zangetsu with silver bevel!
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(68, -13);
      ctx.lineTo(82, 0);
      ctx.lineTo(64, 7);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(6, -10, 58, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-10, -4, 12, 8);
    }
    ctx.restore();

    // Dual-layered glowing crescent slash ribbon during melee attack!
    if (this.attackTimer > 0) {
      const prog = 1 - this.attackTimer / this.attackDur;
      ctx.strokeStyle = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 14 * (1 - prog * 0.5);
      ctx.globalAlpha = 1 - prog;
      ctx.beginPath();
      ctx.arc(8, -42, this.bankaiActive ? 102 : 86, -1.28, 1.35);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.arc(8, -42, this.bankaiActive ? 96 : 80, -1.0, 1.15);
      ctx.stroke();
    }

    ctx.restore();
  }

  private emitHud() {
    const rescuedCount = this.friends.filter((f) => f.rescued).length;
    const boss = this.hollows.find((h) => h.kind === 'boss' && h.alive) ?? null;
    const bossNear = boss && Math.hypot(boss.x - this.px, boss.y - this.py) < 1100;

    let promptText: string | null = null;
    if (this.phase === 'PLAYING') {
      const allFreed = rescuedCount === this.friends.length;
      if (allFreed && Math.hypot(this.px - this.portalX, this.py - this.portalY) < 170) {
        promptText = 'Press F / RB — Enter Senkaimon Portal (Next World!)';
      }
      for (const p of this.pillars) {
        if (!p.lit && Math.hypot(p.x - this.px, p.y - this.py) < 135) {
          promptText = 'Press F / RB — Ignite Rune Seal Pillar';
          break;
        }
      }
      if (!promptText) {
        for (const f of this.friends) {
          if (!f.rescued && Math.hypot(f.spec.x - this.px, f.spec.y - this.py) < 155) {
            const locked = this.pillars.some((p) => p.friendId === f.spec.id && !p.lit);
            promptText = locked
              ? `Seal Active — Ignite 3 Rune Pillars for ${f.spec.name}`
              : `Press F / RB — Rescue ${f.spec.name}!`;
            break;
          }
        }
      }
    }

    const nearest = this.friends
      .filter((f) => !f.rescued)
      .map((f) => ({
        name: f.spec.name,
        distance: Math.round(Math.hypot(f.spec.x - this.px, f.spec.y - this.py) / 10),
        color: f.spec.accent,
      }))
      .sort((a, b) => a.distance - b.distance)[0] ?? null;

    const minimapItems: B25HudSnapshot['minimapItems'] = [
      { x: this.portalX, y: this.portalY, color: rescuedCount === this.friends.length ? '#c084fc' : '#94a3b8', kind: 'portal' },
      ...this.friends.map((f) => ({
        x: f.spec.x,
        y: f.spec.y,
        color: f.rescued ? '#4ade80' : f.spec.accent,
        kind: (f.rescued ? 'freed' : 'friend') as 'freed' | 'friend',
        label: f.spec.name[0],
      })),
      ...this.pillars.filter((p) => !p.lit).map((p) => ({ x: p.x, y: p.y, color: '#22d3ee', kind: 'puzzle' as const })),
      ...this.crystals.filter((c) => !c.active).map((c) => ({ x: c.x, y: c.y, color: '#f472b6', kind: 'crystal' as const })),
      ...this.bells.filter((b) => !b.rung).map((b) => ({ x: b.x, y: b.y, color: '#fde047', kind: 'bell' as const })),
      ...this.hollows.filter((h) => h.alive).map((h) => ({
        x: h.x,
        y: h.y,
        color: h.kind === 'boss' ? this.theme.bossColor : '#f87171',
        kind: (h.kind === 'boss' ? 'boss' : 'hollow') as 'boss' | 'hollow',
      })),
      ...this.orbs.filter((o) => !o.collected).slice(0, 26).map((o) => ({ x: o.x, y: o.y, color: '#7dd3fc', kind: 'orb' as const })),
    ];

    this.onHud({
      phase: this.phase,
      worldId: this.worldId,
      worldName: this.theme.name,
      worldSubtitle: this.theme.subtitle,
      totalWorlds: B25_WORLDS.length,
      worldScaleLabel: '60× World',
      worldsCleared: this.worldsCleared.size,
      difficulty: this.theme.difficulty,
      weatherLabel: this.theme.weather,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      sp: Math.round(this.sp),
      maxSp: this.maxSp,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      bankaiCharge: Math.round(this.bankaiCharge),
      bankaiActive: this.bankaiActive,
      bankaiTimeLeft: Number(this.bankaiTimeLeft.toFixed(1)),
      rescuedCount,
      totalFriends: this.friends.length,
      puzzlesSolved: this.solvedPuzzles.size,
      totalPuzzles: this.totalPuzzleCount,
      orbs: this.orbsCollected,
      hollowsDefeated: this.hollowsDefeated,
      score: this.score,
      regionName: this.getRegionName(this.px, this.py),
      comboCount: this.comboCount,
      bossName: bossNear && boss ? boss.name : null,
      bossHpPct: bossNear && boss ? Math.max(0, boss.hp / boss.maxHp) : 0,
      lockTargetKind: this.lockKind,
      lockTargetLabel: this.lockLabel,
      dangerAlert: this.dangerAlert,
      promptText,
      toastText: this.toastText,
      toastSub: this.toastSub,
      isGliding: this.isGliding,
      gamepadConnected: this.gamepadConnected,
      gamepadName: this.gamepadName,
      showIdleHint: this.phase === 'PLAYING' && this.idleSec >= 3.8,
      soulFever: this.comboCount >= 10,
      bossEnraged: this.bossEnraged,
      perfectDodges: this.perfectDodges,
      damageFlash: this.damageFlash,
      speedFlash: this.speedFlash,
      playerX: this.px,
      playerY: this.py,
      nearestFriend: nearest,
      portalReady: rescuedCount === this.friends.length,
      minimapItems,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    window.removeEventListener('blur', this._blur);
    this._ro?.disconnect();
    bleachAudio.stopMusic();
  }
}
