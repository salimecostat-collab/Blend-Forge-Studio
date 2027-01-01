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

export interface B25DialogueChoice {
  id: 'next' | 'ask_lake' | 'ask_villain' | 'mark_route' | 'close';
  label: string;
  primary?: boolean;
}

export interface B25DialogueState {
  informantId: number;
  speakerName: string;
  speakerTitle: string;
  chapterNumber: number;
  coatColor: string;
  accentColor: string;
  lines: string[];
  lineIndex: number;
  directionHint: string;
  targetName: string;
  targetX: number;
  targetY: number;
  extraReply: string | null;
  choices: B25DialogueChoice[];
}

export interface B25RoutePoint {
  x: number;
  y: number;
  label: string;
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
  keyCueText?: string | null;
  keyCueIntensity?: number;
  keyCueKind?: 'seal' | 'prisoner' | 'informant' | 'boss' | 'portal' | null;
  toastText: string | null;
  toastSub: string | null;
  isGliding: boolean;
  isMounted: boolean;
  isGalloping: boolean;
  horseStamina: number;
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
  playerHeading: number;
  playerTrail: { x: number; y: number }[];
  horseX: number;
  horseY: number;
  nearestFriend: { name: string; distance: number; color: string } | null;
  portalReady: boolean;
  weaponIndex: number;
  weaponName: string;
  weaponLevel: number;
  weaponColor: string;
  treasuresFound: number;
  totalTreasures: number;
  mapRevealed: boolean;
  mapPonds: {
    name: string;
    x: number;
    y: number;
    rx: number;
    ry: number;
    bridge: boolean;
    bridgeDir?: 'vertical' | 'horizontal';
  }[];
  mapRiverPoints: { x: number; y: number }[];
  mapRiverHalfWidth: number;
  mapRiverName?: string;
  mapHouses: {
    x: number;
    y: number;
    kind: 'teahouse' | 'house' | 'cottage';
  }[];
  minimapItems: {
    x: number;
    y: number;
    color: string;
    kind:
      | 'friend'
      | 'freed'
      | 'hollow'
      | 'boss'
      | 'puzzle'
      | 'orb'
      | 'portal'
      | 'bell'
      | 'crystal'
      | 'chest'
      | 'informant'
      | 'waypoint';
    label?: string;
  }[];
  chapterNumber: number;
  chapterTitle: string;
  storyObjective: string;
  storyDirectionHint: string;
  storyTargetX: number;
  storyTargetY: number;
  storyRoutePoints: B25RoutePoint[];
  activeDialogue: B25DialogueState | null;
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
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  bridge: boolean;
  bridgeDir?: 'vertical' | 'horizontal';
}

interface Informant25D {
  id: number;
  chapterIndex: number;
  name: string;
  title: string;
  x: number;
  y: number;
  coatColor: string;
  hatColor: string;
  accentColor: string;
  talked: boolean;
  nextStopName: string;
  targetX: number;
  targetY: number;
  lines: string[];
  lakeIntel: string;
  villainIntel: string;
}

const B25_LAKE_NAMES = [
  'Mirror Soul Lake',
  'Shattered Pier Basin',
  'Moonveil Waters',
  'Crescent Reed Lagoon',
  'Lantern Mist Cove',
  'Azure Horizon Lake',
  'Lotus Crossing Waters',
  'Whispering Springs',
  'Spirit River Crossing',
  'Sovereign Mirror Sea',
  'Jade Dragon Lagoon',
  'Silver Bamboo Basin',
  'Obsidian Tide Cove',
  'Dawnlight Pearl Lake',
  'Starfall Oasis',
];

function formatCompass25D(fx: number, fy: number, tx: number, ty: number) {
  const dx = tx - fx;
  const dy = ty - fy;
  const dist = Math.round(Math.hypot(dx, dy) / 10);
  const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return { cardinal, dist, label: `${cardinal} · ${dist}m` };
}

type B25LayoutArchetype =
  | 'radial_crossroads'
  | 'archipelago'
  | 'ring_boulevard'
  | 'grand_avenue'
  | 'oasis_basin'
  | 'twin_citadels';

type B25LandmarkKind = 'torii' | 'pyramid' | 'obelisk' | 'crystal' | 'ruin_arch' | 'pagoda';
type B25HouseKind = 'house' | 'teahouse' | 'cottage';
type B25RichTreeSpecies =
  | 'pine'
  | 'snowpine'
  | 'sakura'
  | 'oak'
  | 'bamboo'
  | 'palm'
  | 'dead'
  | 'crystal'
  | 'maple'
  | 'willow'
  | 'birch'
  | 'cypress';

interface HouseSpec {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  kind: B25HouseKind;
  roofColor: string;
  wallColor: string;
  trimColor: string;
}

interface CellPropSpec {
  x: number;
  y: number;
  sc: number;
  kind: 'tree' | 'rock' | 'lantern';
  species: B25RichTreeSpecies;
  seed: number;
}

interface SanctuarySpec {
  x: number;
  y: number;
  radius: number;
  color: string;
  kind: 'shrine' | 'citadel' | 'crossroads' | 'sanctum' | 'cliffs';
}

interface B25RiverSpec {
  name: string;
  yBase: number;
  amp1: number;
  freq1: number;
  amp2: number;
  freq2: number;
  phase: number;
  halfWidth: number;
}

interface OrbEntity {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

interface TreasureEntity {
  id: number;
  kind: 'chest' | 'shrine';
  name: string;
  x: number;
  y: number;
  opened: boolean;
  surprise: number;
}

const WEAPONS_25D = [
  { name: 'Zangetsu Cleaver', color: '#38bdf8', dmgMult: 1.0, rangeBonus: 0 },
  { name: 'Twin Tensa Blades', color: '#f43f5e', dmgMult: 1.12, rangeBonus: 12 },
  { name: 'Senbonzakura Petal', color: '#f472b6', dmgMult: 1.18, rangeBonus: 26 },
  { name: 'Hyorinmaru Frost', color: '#22d3ee', dmgMult: 1.16, rangeBonus: 18 },
] as const;

interface WaveProj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  life: number;
  maxLife: number;
  bankai: boolean;
  waveColor?: string;
  chill?: boolean;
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
  private radarHeading = 0;
  private playerTrail: { x: number; y: number }[] = [];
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
  private isSwimming = false;
  private isInWaterNow = false;
  private wasInWater = false;
  private swimPhase = 0;
  private wetness = 0;
  private waterRippleTimer = 0;
  private waterDripTimer = 0;
  private wetStepTimer = 0;
  private wetToastCd = 0;
  private riverToastCd = 0;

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
  private camDragX = 0;
  private camDragY = 0;
  private camCursorX = 0;
  private camCursorY = 0;
  private camUserZoom = 1.0;
  private camDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  private toastText: string | null = null;
  private toastSub: string | null = null;
  private toastTimer = 0;

  private portalX = 0;
  private portalY = -150;
  private layoutArchetype: B25LayoutArchetype = 'radial_crossroads';
  private landmarkKind: B25LandmarkKind = 'torii';
  private landmarkProps: { x: number; y: number; kind: B25LandmarkKind; sc: number }[] = [];
  private houses: HouseSpec[] = [];
  private mazeWalls: { x: number; y: number; w: number; d: number; h: number }[] = [];
  private mazeCenters: [number, number][] = [];
  private sanctuaries: SanctuarySpec[] = [];
  private ponds: PondSpec[] = [];
  private grandRiver: B25RiverSpec | null = null;
  private friends: FriendEntity[] = [];
  private hollows: HollowEntity[] = [];
  private pillars: PillarEntity[] = [];
  private crystals: CrystalEntity[] = [];
  private plates: PlateEntity[] = [];
  private bells: BellEntity[] = [];
  private solvedPuzzles = new Set<number>();
  private totalPuzzleCount = 6;
  private orbs: OrbEntity[] = [];
  private treasures: TreasureEntity[] = [];
  private treasuresFound = 0;
  private treasuresRevealed = false;
  private informants: Informant25D[] = [];
  private storyStep = 0;
  private activeDialogue: B25DialogueState | null = null;
  private isMounted = false;
  private isGalloping = false;
  private horseX = -150;
  private horseY = 230;
  private horseFacing = 1;
  private horseStamina = 100;
  private horseGait = 0;
  private hoofTimer = 0;
  private horseWhistleCd = 0;
  private horseTrampleToastCd = 0;
  private weaponIndex = 0;
  private weaponLevel = 1;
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
  private _pd: (e: PointerEvent) => void = () => {};
  private _pm: (e: PointerEvent) => void = () => {};
  private _pu: (e: PointerEvent) => void = () => {};
  private _pl: () => void = () => {};
  private _wh: (e: WheelEvent) => void = () => {};
  private _dc: () => void = () => {};
  private _cm: (e: MouseEvent) => void = () => {};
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

      if (down && !e.repeat && this.activeDialogue) {
        if (c === 'Enter' || k === 'enter' || c === 'Space' || k === ' ') {
          e.preventDefault();
          const hasMore = this.activeDialogue.lineIndex < this.activeDialogue.lines.length - 1;
          this.selectDialogueAction(hasMore ? 'next' : 'mark_route');
          return;
        }
        if (c === 'Escape' || k === 'escape') {
          e.preventDefault();
          this.selectDialogueAction('close');
          return;
        }
      }

      if (isSlash) {
        this.input.attack = down;
        if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
          this.prev.attack = true;
          this.doSlash();
        }
      }
      if (isGetsuga) {
        this.input.getsuga = down;
        if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
          this.prev.getsuga = true;
          this.doGetsuga();
        }
      }
      if (isBankai) {
        this.input.bankai = down;
        if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
          this.prev.bankai = true;
          this.doBankai();
        }
      }
      if (isInteract) this.input.interact = down;
      if (isWarp) this.input.warp = down;
      if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
        if (c === 'KeyB' || k === 'b' || k === 'لا') this.toggleHorseMount();
        if (c === 'KeyC' || k === 'c' || k === 'ؤ') this.recenterCamera();
        if (c === 'Digit1' || k === '1') this.selectWeapon(0);
        if (c === 'Digit2' || k === '2') this.selectWeapon(1);
        if (c === 'Digit3' || k === '3') this.selectWeapon(2);
        if (c === 'Digit4' || k === '4') this.selectWeapon(3);
      }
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
      this.camDragging = false;
      this.camCursorX = 0;
      this.camCursorY = 0;
      this.canvas.style.cursor = '';
    };
    const onPointerDown = (e: PointerEvent) => {
      if (this.phase !== 'PLAYING' || this.activeDialogue) return;
      this.camDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.canvas.style.cursor = 'grabbing';
    };
    const onPointerMove = (e: PointerEvent) => {
      if (this.phase === 'PLAYING' && !this.activeDialogue) {
        const rect = this.canvas.getBoundingClientRect();
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
          const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
          this.camCursorX = (nx * 150) / Math.max(0.55, this.camUserZoom);
          this.camCursorY = (ny * 105) / Math.max(0.55, this.camUserZoom);
        }
      }
      if (!this.camDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      const z = Math.max(0.45, this.camZoom);
      this.camDragX = Math.max(-1200, Math.min(1200, this.camDragX - dx / z));
      this.camDragY = Math.max(-850, Math.min(850, this.camDragY - dy / z));
    };
    const onPointerUp = () => {
      if (!this.camDragging) return;
      this.camDragging = false;
      this.canvas.style.cursor = this.phase === 'PLAYING' ? 'grab' : '';
    };
    const onPointerLeave = () => {
      if (!this.camDragging) {
        this.camCursorX = 0;
        this.camCursorY = 0;
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (this.phase !== 'PLAYING' || this.activeDialogue) return;
      e.preventDefault();
      this.camUserZoom = Math.max(0.55, Math.min(1.55, this.camUserZoom * (1 - e.deltaY * 0.0011)));
    };
    const onDblClick = () => {
      if (this.phase !== 'PLAYING' || this.activeDialogue) return;
      this.recenterCamera();
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    this._kd = (e) => onKey(e, true);
    this._ku = (e) => onKey(e, false);
    this._blur = onBlur;
    this._pd = onPointerDown;
    this._pm = onPointerMove;
    this._pu = onPointerUp;
    this._pl = onPointerLeave;
    this._wh = onWheel;
    this._dc = onDblClick;
    this._cm = onContext;

    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
    window.addEventListener('blur', this._blur);
    this.canvas.addEventListener('pointerdown', this._pd);
    window.addEventListener('pointermove', this._pm);
    window.addEventListener('pointerup', this._pu);
    window.addEventListener('pointercancel', this._pu);
    this.canvas.addEventListener('pointerleave', this._pl);
    this.canvas.addEventListener('wheel', this._wh, { passive: false });
    this.canvas.addEventListener('dblclick', this._dc);
    this.canvas.addEventListener('contextmenu', this._cm);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement);
    }
  }

  public recenterCamera() {
    this.camDragX = 0;
    this.camDragY = 0;
    this.camUserZoom = 1.0;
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
    this.camDragX = 0;
    this.camDragY = 0;
    this.camCursorX = 0;
    this.camCursorY = 0;
    this.camUserZoom = 1.0;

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
    this.treasures = [];
    this.treasuresFound = 0;
    this.treasuresRevealed = false;
    this.informants = [];
    this.storyStep = 0;
    this.activeDialogue = null;
    this.isMounted = false;
    this.isGalloping = false;
    this.horseX = -150;
    this.horseY = 230;
    this.horseFacing = 1;
    this.horseStamina = 100;
    this.playerTrail = [];
    this.radarHeading = 0;
    this.isSwimming = false;
    this.isInWaterNow = false;
    this.wasInWater = false;
    this.swimPhase = 0;
    this.wetness = 0;
    this.waterRippleTimer = 0;
    this.waterDripTimer = 0;
    this.wetStepTimer = 0;
    this.riverToastCd = 0;

    // Sweeping unbridged Grand River across the realm that must be crossed by swimming or on horseback!
    const riverNames = [
      'Grand Karakura River',
      'Sovereign Spirit Rapids',
      'Rukongai Azure Channel',
      'Hueco Tide Gorge',
      'Soul King Cascade',
    ];
    this.grandRiver = {
      name: riverNames[this.worldId % riverNames.length],
      yBase: -1320,
      amp1: 220 + (this.worldId % 3) * 45,
      freq1: 0.00055,
      amp2: 95,
      freq2: 0.00135,
      phase: this.worldId * 0.85,
      halfWidth: 245,
    };

    // Scale coordinates across the massive 60x open world (32600 x 26400)!
    this.portalX = 0;
    this.portalY = -120;

    // Pick a distinct spatial topology & architectural identity for each of the 20 worlds!
    const archetypes: B25LayoutArchetype[] = [
      'radial_crossroads',
      'ring_boulevard',
      'archipelago',
      'grand_avenue',
      'oasis_basin',
      'twin_citadels',
    ];
    this.layoutArchetype = this.worldId === 0 ? 'radial_crossroads' : archetypes[this.worldId % archetypes.length];
    this.landmarkKind =
      this.theme.treeStyle === 'crystal'
        ? 'crystal'
        : this.theme.treeStyle === 'palm'
          ? 'pyramid'
          : this.theme.treeStyle === 'dead'
            ? 'obelisk'
            : this.theme.treeStyle === 'bamboo' || this.theme.treeStyle === 'willow'
              ? 'pagoda'
              : this.worldId % 3 === 0
                ? 'torii'
                : 'ruin_arch';

    // Rotate & reshape friend positions uniquely per world!
    const rotBase = this.worldId === 0 ? 0 : this.worldId * 1.14;
    const friendPositions: { spec: B25FriendSpec }[] = BASE_FRIEND_TEMPLATES.map((tpl, i) => {
      let fx = 0;
      let fy = 0;
      if (this.worldId === 0) {
        fx = tpl.dirX * HALF_W;
        fy = tpl.dirY * HALF_H;
      } else if (this.layoutArchetype === 'ring_boulevard') {
        const ang = rotBase + (i / 5) * Math.PI * 2;
        const radX = HALF_W * 0.62;
        const radY = HALF_H * 0.62;
        fx = Math.cos(ang) * radX;
        fy = Math.sin(ang) * radY;
      } else if (this.layoutArchetype === 'grand_avenue') {
        const lane = [
          [0, -0.72],
          [-0.45, -0.35],
          [0.45, -0.35],
          [-0.48, 0.42],
          [0.0, 0.72],
        ][i];
        fx = lane[0] * HALF_W + (b25Hash(i, 12, this.worldId) - 0.5) * 1400;
        fy = lane[1] * HALF_H;
      } else if (this.layoutArchetype === 'twin_citadels') {
        const side = i < 2 ? -1 : i < 4 ? 1 : 0;
        const row = i % 2 === 0 ? -0.36 : 0.36;
        fx = side === 0 ? 0 : side * HALF_W * 0.66;
        fy = side === 0 ? -HALF_H * 0.7 : row * HALF_H;
      } else {
        const ang = rotBase + (i / 5) * Math.PI * 2 + (b25Hash(i + 1, 7, this.worldId + 11) - 0.5) * 0.45;
        const distScale = 0.54 + b25Hash(i + 3, 19, this.worldId + 11) * 0.24;
        fx = Math.cos(ang) * HALF_W * distScale;
        fy = Math.sin(ang) * HALF_H * distScale;
      }
      fx = Math.max(-HALF_W + 2200, Math.min(HALF_W - 2200, fx));
      fy = Math.max(-HALF_H + 2200, Math.min(HALF_H - 2200, fy));
      const ryFriend = this.grandRiverYAt(fx);
      const safeFriendRiverBand = (this.grandRiver?.halfWidth ?? 245) + 580;
      if (Math.abs(fy - ryFriend) < safeFriendRiverBand) {
        fy = fy <= ryFriend ? ryFriend - safeFriendRiverBand : ryFriend + safeFriendRiverBand;
        fy = Math.max(-HALF_H + 2200, Math.min(HALF_H - 2200, fy));
      }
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

    // Richly expanded named bridged lakes, archipelago lagoons & oasis basins across the 10x world!
    this.ponds = [];
    const nameAt = (idx: number) => B25_LAKE_NAMES[(idx + this.worldId) % B25_LAKE_NAMES.length];
    if (this.worldId === 0) {
      this.ponds = [
        { name: nameAt(0), x: 1580, y: 580, rx: 680, ry: 440, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(1), x: -1820, y: -560, rx: 620, ry: 420, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(2), x: 6400, y: -4200, rx: 950, ry: 600, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(3), x: -7200, y: 3800, rx: 900, ry: 560, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(4), x: 5200, y: 4200, rx: 860, ry: 540, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(5), x: -5600, y: -4400, rx: 840, ry: 560, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(6), x: 11800, y: 1200, rx: 1180, ry: 720, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(7), x: -12400, y: -1400, rx: 1160, ry: 700, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(8), x: 14500, y: -9600, rx: 1320, ry: 820, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(9), x: -15200, y: 9200, rx: 1280, ry: 780, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(10), x: 19800, y: 8400, rx: 1420, ry: 860, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(11), x: -20600, y: -8800, rx: 1380, ry: 840, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(12), x: 0, y: 14600, rx: 1480, ry: 880, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(13), x: 0, y: -15200, rx: 1440, ry: 860, bridge: true, bridgeDir: 'horizontal' },
      ];
    } else if (this.layoutArchetype === 'archipelago') {
      const count = 13;
      for (let i = 0; i < count; i++) {
        const a = rotBase + (i / count) * Math.PI * 2 + 0.3;
        const r = i < 2 ? 1750 : i < 7 ? 3800 + (i % 2) * 4200 : 12200 + (i % 3) * 4600;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.8;
        if (this.friends.some((f) => Math.hypot(px - f.spec.x, py - f.spec.y) < 1600)) continue;
        this.ponds.push({
          name: nameAt(i),
          x: Math.round(px),
          y: Math.round(py),
          rx: i < 2 ? 680 : 1020 + Math.round(b25Hash(i, 5, this.worldId) * 580),
          ry: i < 2 ? 450 : 680 + Math.round(b25Hash(i, 9, this.worldId) * 420),
          bridge: true,
          bridgeDir: i % 2 === 0 ? 'vertical' : 'horizontal',
        });
      }
    } else if (this.layoutArchetype === 'oasis_basin') {
      this.ponds.push(
        { name: nameAt(0), x: 1620, y: 620, rx: 660, ry: 440, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(1), x: 0, y: 2450, rx: 1450, ry: 640, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(2), x: 0, y: -2650, rx: 1350, ry: 620, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(3), x: 4600, y: 0, rx: 880, ry: 1120, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(4), x: -4600, y: 0, rx: 880, ry: 1120, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(5), x: 6800, y: 4800, rx: 920, ry: 600, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(6), x: -6800, y: -4800, rx: 920, ry: 600, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(7), x: 13600, y: -6200, rx: 1280, ry: 780, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(8), x: -13800, y: 6400, rx: 1280, ry: 780, bridge: true, bridgeDir: 'horizontal' },
        { name: nameAt(9), x: 18400, y: 9200, rx: 1380, ry: 840, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(10), x: -18600, y: -9600, rx: 1360, ry: 820, bridge: true, bridgeDir: 'horizontal' },
      );
    } else if (this.layoutArchetype === 'twin_citadels') {
      // Dramatic central river dividing East & West realms with 9 grand bridges + frontier lakes!
      for (let i = -4; i <= 4; i++) {
        this.ponds.push({
          name: nameAt(i + 4),
          x: i === 0 ? 1550 : 0,
          y: i * 3200 + (i === 0 ? 520 : 0),
          rx: 820,
          ry: 1050,
          bridge: true,
          bridgeDir: 'horizontal',
        });
      }
      this.ponds.push(
        { name: nameAt(9), x: 13200, y: -4200, rx: 1240, ry: 780, bridge: true, bridgeDir: 'vertical' },
        { name: nameAt(10), x: -13200, y: 4200, rx: 1240, ry: 780, bridge: true, bridgeDir: 'vertical' },
      );
    } else {
      // Guarantee 2 scenic Crossroads Lakes first, then 9-12 outer frontier lakes!
      const nearA = rotBase + 0.52;
      this.ponds.push(
        {
          name: nameAt(0),
          x: Math.round(Math.cos(nearA) * 1650),
          y: Math.round(Math.sin(nearA) * 1150),
          rx: 660,
          ry: 430,
          bridge: true,
          bridgeDir: 'vertical',
        },
        {
          name: nameAt(1),
          x: Math.round(-Math.cos(nearA) * 1850),
          y: Math.round(-Math.sin(nearA) * 1250),
          rx: 620,
          ry: 410,
          bridge: true,
          bridgeDir: 'horizontal',
        },
      );
      const pondCount = 9 + (this.worldId % 4);
      for (let i = 0; i < pondCount; i++) {
        const a = rotBase + i * 1.72 + 0.45;
        const dist = 2800 + b25Hash(i, 31, this.worldId) * 19500;
        const px = Math.cos(a) * dist;
        const py = Math.sin(a) * dist * 0.78;
        if (this.friends.some((f) => Math.hypot(px - f.spec.x, py - f.spec.y) < 1650)) continue;
        this.ponds.push({
          name: nameAt(i + 2),
          x: Math.round(px),
          y: Math.round(py),
          rx: 780 + Math.round(b25Hash(i, 17, this.worldId) * 620),
          ry: 520 + Math.round(b25Hash(i, 23, this.worldId) * 420),
          bridge: true,
          bridgeDir: i % 2 === 0 ? 'horizontal' : 'vertical',
        });
      }
    }

    // Ensure no bridged lake overlaps the unbridged Grand River channel
    this.ponds = this.ponds.filter((po) => {
      const ry = this.grandRiverYAt(po.x);
      const minSep = po.ry + (this.grandRiver?.halfWidth ?? 245) + 260;
      return Math.abs(po.y - ry) >= minSep;
    });

    const nudgeClearOfRiver = (x: number, y: number, pad = 160): [number, number] => {
      const ry = this.grandRiverYAt(x);
      const minSep = (this.grandRiver?.halfWidth ?? 245) + pad;
      if (Math.abs(y - ry) < minSep) {
        return [Math.round(x), Math.round(y <= ry ? ry - minSep : ry + minSep)];
      }
      return [Math.round(x), Math.round(y)];
    };

    // World-themed monumental landmark props framing crossroads, sanctuaries & roads!
    this.landmarkProps = [];
    for (let i = 0; i < 4; i++) {
      const a = rotBase + (i / 4) * Math.PI * 2 + Math.PI / 4;
      this.landmarkProps.push({
        x: Math.round(Math.cos(a) * 820),
        y: Math.round(Math.sin(a) * 680),
        kind: this.landmarkKind,
        sc: 1.05,
      });
    }
    this.friends.forEach((f, idx) => {
      this.landmarkProps.push({
        x: f.spec.x - 420,
        y: f.spec.y - 360,
        kind: this.landmarkKind,
        sc: idx === 4 ? 1.45 : 1.15,
      });
      this.landmarkProps.push({
        x: f.spec.x + 420,
        y: f.spec.y - 360,
        kind: this.landmarkKind,
        sc: idx === 4 ? 1.45 : 1.15,
      });
    });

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

    // Puzzle 3: Expanded Reiatsu Crystal Switch Array (8 glowing crystals spanning Crossroads & frontier!)
    const rawCrystals = [
      { id: 0, puzzleId: 3, x: -580, y: 120, color: '#22d3ee', active: false, hitFlash: 0 },
      { id: 1, puzzleId: 3, x: 580, y: 120, color: '#22d3ee', active: false, hitFlash: 0 },
      { id: 2, puzzleId: 3, x: this.friends[1].spec.x - 420, y: this.friends[1].spec.y + 340, color: '#f472b6', active: false, hitFlash: 0 },
      { id: 3, puzzleId: 3, x: this.friends[1].spec.x + 420, y: this.friends[1].spec.y + 340, color: '#f472b6', active: false, hitFlash: 0 },
      { id: 4, puzzleId: 3, x: 3400, y: -1800, color: '#38bdf8', active: false, hitFlash: 0 },
      { id: 5, puzzleId: 3, x: -3600, y: 2100, color: '#38bdf8', active: false, hitFlash: 0 },
      { id: 6, puzzleId: 3, x: 7800, y: 2600, color: '#a855f7', active: false, hitFlash: 0 },
      { id: 7, puzzleId: 3, x: -8200, y: -2800, color: '#a855f7', active: false, hitFlash: 0 },
    ];
    this.crystals = rawCrystals.map((c) => {
      const [nx, ny] = nudgeClearOfRiver(c.x, c.y, 150);
      return { ...c, x: nx, y: ny };
    });

    // Puzzle 4: Expanded Golden Pressure Seal Plates (8 synchronized runes!)
    const rawPlates = [
      { id: 0, puzzleId: 4, x: -320, y: 660, color: '#facc15', pressed: false, timer: 0 },
      { id: 1, puzzleId: 4, x: 320, y: 660, color: '#facc15', pressed: false, timer: 0 },
      { id: 2, puzzleId: 4, x: this.friends[3].spec.x - 360, y: this.friends[3].spec.y - 260, color: '#38bdf8', pressed: false, timer: 0 },
      { id: 3, puzzleId: 4, x: this.friends[3].spec.x + 360, y: this.friends[3].spec.y - 260, color: '#38bdf8', pressed: false, timer: 0 },
      { id: 4, puzzleId: 4, x: 4200, y: 3100, color: '#f59e0b', pressed: false, timer: 0 },
      { id: 5, puzzleId: 4, x: -4400, y: -3200, color: '#f59e0b', pressed: false, timer: 0 },
      { id: 6, puzzleId: 4, x: 9400, y: -3900, color: '#4ade80', pressed: false, timer: 0 },
      { id: 7, puzzleId: 4, x: -9600, y: 4100, color: '#4ade80', pressed: false, timer: 0 },
    ];
    this.plates = rawPlates.map((pl) => {
      const [nx, ny] = nudgeClearOfRiver(pl.x, pl.y, 150);
      return { ...pl, x: nx, y: ny };
    });

    // Puzzle 5: Expanded Sacred Spirit Torii Bells (7 resonating shrines!)
    const rawBells = [
      { x: 0, y: -560, rung: false, swing: 0 },
      { x: this.friends[0].spec.x, y: this.friends[0].spec.y - 620, rung: false, swing: 0 },
      { x: this.friends[4].spec.x, y: this.friends[4].spec.y - 650, rung: false, swing: 0 },
      { x: 2800, y: 1200, rung: false, swing: 0 },
      { x: -3100, y: -1350, rung: false, swing: 0 },
      { x: 6800, y: -2400, rung: false, swing: 0 },
      { x: -7200, y: 2600, rung: false, swing: 0 },
    ];
    this.bells = rawBells.map((b) => {
      const [nx, ny] = nudgeClearOfRiver(b.x, b.y, 160);
      return { ...b, x: nx, y: ny };
    });
    this.totalPuzzleCount = 6;

    // Solid Japanese village houses, teahouses & cottages around Crossroads, sanctuaries & countryside!
    this.houses = [];
    const roofPalette =
      this.theme.treeStyle === 'snowpine'
        ? '#475569'
        : this.theme.treeStyle === 'dead'
          ? '#451a1a'
          : this.theme.treeStyle === 'crystal'
            ? '#312e81'
            : this.theme.treeStyle === 'palm'
              ? '#92400e'
              : '#1e293b';
    const wallPalette =
      this.theme.treeStyle === 'dead'
        ? '#d6d3d1'
        : this.theme.treeStyle === 'palm'
          ? '#fef3c7'
          : '#f8fafc';
    const trimPalette =
      this.theme.treeStyle === 'sakura'
        ? '#78350f'
        : this.theme.treeStyle === 'crystal'
          ? '#4338ca'
          : '#573b26';

    const tryAddHouse = (hx: number, hy: number, kind: B25HouseKind) => {
      const w = kind === 'teahouse' ? 104 : kind === 'house' ? 88 : 72;
      const d = kind === 'teahouse' ? 58 : kind === 'house' ? 50 : 44;
      const h = kind === 'teahouse' ? 142 : kind === 'house' ? 122 : 104;
      if (Math.abs(hx) > HALF_W - 600 || Math.abs(hy) > HALF_H - 600) return;
      if (Math.hypot(hx, hy) < 690) return; // keep central Crossroads plaza & spawn/portal clear
      if (this.isInWater(hx, hy) || this.isInGrandRiver(hx, hy, 140) || this.isNearRoad(hx, hy, 225)) return;
      if (this.friends.some((f) => Math.hypot(hx - f.spec.x, hy - f.spec.y) < 330)) return;
      if (this.landmarkProps.some((lm) => Math.hypot(hx - lm.x, hy - lm.y) < 230)) return;
      if (this.pillars.some((p) => Math.hypot(hx - p.x, hy - p.y) < 185)) return;
      if (this.crystals.some((c) => Math.hypot(hx - c.x, hy - c.y) < 185)) return;
      if (this.plates.some((pl) => Math.hypot(hx - pl.x, hy - pl.y) < 185)) return;
      if (this.bells.some((b) => Math.hypot(hx - b.x, hy - b.y) < 210)) return;
      if (this.ponds.some((po) => Math.hypot((hx - po.x) / (po.rx + 180), (hy - po.y) / (po.ry + 150)) < 1.0)) return;
      if (this.houses.some((other) => Math.abs(hx - other.x) < w + other.w + 95 && Math.abs(hy - other.y) < d + other.d + 85)) return;
      this.houses.push({
        x: Math.round(hx),
        y: Math.round(hy),
        w,
        d,
        h,
        kind,
        roofColor: roofPalette,
        wallColor: wallPalette,
        trimColor: trimPalette,
      });
    };

    // Crossroads District Village
    const crossOffsets: [number, number, B25HouseKind][] = [
      [-860, -420, 'teahouse'],
      [860, -420, 'house'],
      [-940, 380, 'house'],
      [940, 380, 'teahouse'],
      [-520, -860, 'cottage'],
      [540, -840, 'cottage'],
      [-740, 820, 'cottage'],
      [760, 820, 'house'],
    ];
    for (const [ox, oy, kind] of crossOffsets) {
      tryAddHouse(ox, oy, kind);
    }

    // Settlements near each friend sanctuary & along outer scenic districts
    this.friends.forEach((f, idx) => {
      const fx = f.spec.x;
      const fy = f.spec.y;
      tryAddHouse(fx - 640, fy - 120, idx % 2 === 0 ? 'teahouse' : 'house');
      tryAddHouse(fx + 650, fy + 140, 'house');
      tryAddHouse(fx - 260, fy + 640, 'cottage');
      tryAddHouse(fx + 280, fy - 680, 'cottage');
    });

    // Lakeside teahouses & cottages around every scenic lake!
    for (const po of this.ponds) {
      if (po.bridgeDir === 'horizontal') {
        tryAddHouse(po.x, po.y - po.ry - 240, 'teahouse');
        tryAddHouse(po.x - po.rx * 0.55, po.y + po.ry + 240, 'house');
        tryAddHouse(po.x + po.rx * 0.55, po.y + po.ry + 240, 'cottage');
      } else {
        tryAddHouse(po.x - po.rx - 260, po.y, 'teahouse');
        tryAddHouse(po.x + po.rx + 260, po.y - 180, 'house');
        tryAddHouse(po.x + po.rx + 260, po.y + 220, 'cottage');
      }
    }

    // 4 Solid Navigable Ancient Stone Mazes across the 10x expanded world!
    this.mazeWalls = [];
    this.mazeCenters = [];
    const rawMazeCenters25D: [number, number][] = [
      [1650, -1080],
      [-2350, 1280],
      [6400, 4200],
      [-8200, -5600],
    ];
    rawMazeCenters25D.forEach(([rcx, rcy], mi) => {
      let mx = rcx;
      let my = rcy;
      if (this.ponds.some((po) => Math.hypot((mx - po.x) / (po.rx + 780), (my - po.y) / (po.ry + 720)) < 1.0)) {
        mx += 1450 * (mi % 2 === 0 ? 1 : -1);
        my += 1100;
      }
      if (this.friends.some((f) => Math.hypot(mx - f.spec.x, my - f.spec.y) < 920)) {
        mx += 950;
        my -= 720;
      }
      [mx, my] = nudgeClearOfRiver(mx, my, 700);
      this.mazeCenters.push([mx, my]);

      const grid = 5;
      const cell = 220;
      const hw = 16;
      const wallH = 98;
      const halfSpan = (grid * cell) * 0.5;
      const hWalls = Array.from({ length: grid + 1 }, () => Array<boolean>(grid).fill(true));
      const vWalls = Array.from({ length: grid }, () => Array<boolean>(grid + 1).fill(true));
      const visited = Array.from({ length: grid }, () => Array<boolean>(grid).fill(false));
      const stack: [number, number][] = [[2, 2]];
      visited[2][2] = true;
      let seed = 1337 + this.worldId * 149 + mi * 83;
      const nextR = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      while (stack.length > 0) {
        const [cx, cy] = stack[stack.length - 1];
        const dirs: [number, number, string][] = [];
        if (cx > 0 && !visited[cx - 1][cy]) dirs.push([cx - 1, cy, 'L']);
        if (cx < grid - 1 && !visited[cx + 1][cy]) dirs.push([cx + 1, cy, 'R']);
        if (cy > 0 && !visited[cx][cy - 1]) dirs.push([cx, cy - 1, 'U']);
        if (cy < grid - 1 && !visited[cx][cy + 1]) dirs.push([cx, cy + 1, 'D']);
        if (dirs.length === 0) {
          stack.pop();
          continue;
        }
        const [nx, ny, d] = dirs[Math.floor(nextR() * dirs.length)];
        if (d === 'L') vWalls[cy][cx] = false;
        else if (d === 'R') vWalls[cy][cx + 1] = false;
        else if (d === 'U') hWalls[cy][cx] = false;
        else hWalls[cy + 1][cx] = false;
        visited[nx][ny] = true;
        stack.push([nx, ny]);
      }
      // Open clear North & South grand entry gates + extra cross-opening for mounted horse weaving!
      hWalls[0][2] = false;
      hWalls[grid][2] = false;
      if (mi % 2 === 0) vWalls[2][2] = false;
      else hWalls[2][1] = false;

      for (let gy = 0; gy <= grid; gy++) {
        for (let gx = 0; gx < grid; gx++) {
          if (!hWalls[gy][gx]) continue;
          this.mazeWalls.push({
            x: Math.round(mx - halfSpan + gx * cell + cell * 0.5),
            y: Math.round(my - halfSpan + gy * cell),
            w: Math.round(cell * 0.5 + hw),
            d: hw,
            h: wallH,
          });
        }
      }
      for (let gy = 0; gy < grid; gy++) {
        for (let gx = 0; gx <= grid; gx++) {
          if (!vWalls[gy][gx]) continue;
          this.mazeWalls.push({
            x: Math.round(mx - halfSpan + gx * cell),
            y: Math.round(my - halfSpan + gy * cell + cell * 0.5),
            w: hw,
            d: Math.round(cell * 0.5 + hw),
            h: wallH,
          });
        }
      }
    });

    for (let i = 0; i < 160; i++) {
      const a = rotBase + i * 1.618;
      const dist = 1750 + b25Hash(i, 53, this.worldId + 19) * (HALF_W * 0.82);
      const hx = Math.cos(a) * dist;
      const hy = Math.sin(a) * dist * 0.8;
      if (this.mazeCenters.some(([mx, my]) => Math.hypot(hx - mx, hy - my) < 760)) continue;
      const kind: B25HouseKind = i % 3 === 0 ? 'teahouse' : i % 3 === 1 ? 'house' : 'cottage';
      tryAddHouse(hx, hy, kind);
    }

    // 72 Hidden Treasures, Maze Vault Chests & Ancient Map-Revealing Shrines!
    const treasureNames = [
      'Gotei Relic Chest',
      'Kido Vault Chest',
      'Zanpakuto Temper Cache',
      'Seireitei Strongbox',
      'Hollow Gold Coffer',
      'Spirit King Shrine',
      'Urahara Secret Supply',
      'Royal Guard Stash',
      'Labyrinth Vault Relic',
      'Frontier Emperor Chest',
      'Horizon Legend Coffer',
      'Celestial Map Shrine',
    ];
    let tId = 1;
    const tryAddTreasure = (tx: number, ty: number, surprise: number, forcedName?: string, skipChecks = false) => {
      if (this.treasures.length >= 72) return;
      if (!skipChecks) {
        if (Math.abs(tx) > HALF_W - 700 || Math.abs(ty) > HALF_H - 700) return;
        if (this.isInWater(tx, ty) || this.isInGrandRiver(tx, ty, 90)) return;
        if (this.houses.some((hs) => Math.abs(tx - hs.x) < hs.w + 90 && Math.abs(ty - hs.y) < hs.d + 80)) return;
        if (this.friends.some((f) => Math.hypot(tx - f.spec.x, ty - f.spec.y) < 280)) return;
        if (this.treasures.some((o) => Math.hypot(tx - o.x, ty - o.y) < 420)) return;
      }
      const kind: 'chest' | 'shrine' = !forcedName && this.treasures.length % 3 === 2 ? 'shrine' : 'chest';
      this.treasures.push({
        id: tId++,
        kind,
        name: forcedName ?? treasureNames[(tId + this.worldId) % treasureNames.length],
        x: Math.round(tx),
        y: Math.round(ty),
        opened: false,
        surprise: surprise % 5,
      });
    };
    // Guaranteed Legendary Golden Chest inside the center of EVERY Stone Maze!
    this.mazeCenters.forEach(([mx, my], mi) => {
      tryAddTreasure(mx, my, mi === 0 ? 3 : 0, `Labyrinth Vault Chest #${mi + 1}`, true);
    });
    tryAddTreasure(520, 420, 3); // Immediate discovery near Crossroads revealing treasure map!
    tryAddTreasure(-620, 380, 0);
    for (let li = 0; li < this.ponds.length; li++) {
      const po = this.ponds[li];
      tryAddTreasure(po.x + (po.bridgeDir === 'horizontal' ? 0 : po.rx + 180), po.y + (po.bridgeDir === 'horizontal' ? -po.ry - 170 : 0), li % 5);
    }
    for (let fi = 0; fi < this.friends.length; fi++) {
      const f = this.friends[fi].spec;
      tryAddTreasure(f.x + (fi % 2 === 0 ? 480 : -480), f.y - 360, fi % 5);
    }
    for (let i = 0; i < 96 && this.treasures.length < 72; i++) {
      const ang = rotBase + i * 2.39996;
      const dist = 1200 + b25Hash(i, 89, this.worldId + 33) * (HALF_W * 0.82);
      tryAddTreasure(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.78, i % 5);
    }

    // 4 Named Story Informants (RDR-style trail: Crossroads -> Lake Pier -> Frontier -> Citadel!)
    const lake0 = this.ponds[0] ?? {
      name: 'Mirror Soul Lake',
      x: 1580,
      y: 580,
      rx: 680,
      ry: 440,
      bridge: true,
      bridgeDir: 'vertical' as const,
    };
    const lake1 = this.ponds[1] ?? lake0;
    const boatmanX = lake0.x - lake0.rx - 140;
    const boatmanY = lake0.y + 80;
    const frontierF = this.friends[2]?.spec ?? this.friends[0].spec;
    const [scoutX, scoutY] = nudgeClearOfRiver(Math.round(frontierF.x * 0.56), Math.round(frontierF.y * 0.56), 150);
    const bossF = this.friends[4]?.spec ?? this.friends[this.friends.length - 1].spec;
    const [sentX, sentY] = nudgeClearOfRiver(Math.round(bossF.x * 0.78), Math.round(bossF.y * 0.78), 150);

    const c1 = formatCompass25D(260, 120, boatmanX, boatmanY);
    const c2 = formatCompass25D(boatmanX, boatmanY, scoutX, scoutY);
    const c3 = formatCompass25D(scoutX, scoutY, sentX, sentY);
    const c4 = formatCompass25D(sentX, sentY, bossF.x, bossF.y);

    this.informants = [
      {
        id: 1,
        chapterIndex: 0,
        name: 'Watchman Kenji',
        title: 'Crossroads Outpost Watchman',
        x: 260,
        y: 120,
        coatColor: '#7c2d12',
        hatColor: '#451a03',
        accentColor: '#f59e0b',
        talked: false,
        nextStopName: `Boatman Jin at ${lake0.name}`,
        targetX: boatmanX,
        targetY: boatmanY,
        lines: [
          `Traveler, stay alert — ${this.theme.bossName} and their Hollow horde sealed all five sanctuaries across ${this.theme.name}.`,
          `Our lookouts spotted Boatman Jin docked along the west pier of ${lake0.name} (${c1.label} from here).`,
          `Cross the plains to the lakeside dock and speak with Jin. He knows the safe bridges and patrol gaps.`,
        ],
        lakeIntel: `${lake0.name} is ${c1.label} with a solid bridge and moored boat, and ${lake1.name} hides treasure chests nearby!`,
        villainIntel: `${this.theme.bossName} guards ${bossF.name} in ${bossF.region}. Rescue your friends along the route before the final duel!`,
      },
      {
        id: 2,
        chapterIndex: 1,
        name: 'Boatman Jin',
        title: `${lake0.name} Ferryman`,
        x: boatmanX,
        y: boatmanY,
        coatColor: '#1e3a5f',
        hatColor: '#92400e',
        accentColor: '#38bdf8',
        talked: false,
        nextStopName: 'Scout Captain Hana (Frontier Camp)',
        targetX: scoutX,
        targetY: scoutY,
        lines: [
          `Glad to see a Soul Reaper at ${lake0.name}. Hollow patrols prowl the reeds after sundown.`,
          `Use the wooden bridge over deep water so you never lose speed mid-crossing.`,
          `Head ${c2.label} overland to find Scout Captain Hana — she mapped the frontier trail toward ${frontierF.region}.`,
        ],
        lakeIntel: `I marked all ${this.ponds.length} lakes and every lakeside village and treasure onto your Tactical Map (press G)!`,
        villainIntel: `Watch for ${this.theme.bossName}'s crimson shockwave slam ring — use Shunpo (Shift) right before impact to trigger Counter Slow-Mo!`,
      },
      {
        id: 3,
        chapterIndex: 2,
        name: 'Scout Captain Hana',
        title: 'Frontier Cartographer',
        x: scoutX,
        y: scoutY,
        coatColor: '#14532d',
        hatColor: '#713f12',
        accentColor: '#4ade80',
        talked: false,
        nextStopName: 'Sentinel Toma (Citadel Vanguard)',
        targetX: sentX,
        targetY: sentY,
        lines: [
          `Right on time. I charted the ridge lines from ${frontierF.region} straight to the outer fortifications.`,
          `Remember to ignite all 3 Rune Seal Pillars before breaking open any locked friend cages.`,
          `Ride ${c3.label} toward Sentinel Toma at the Citadel approach — he is watching ${this.theme.bossName}'s fortress.`,
        ],
        lakeIntel: `Ancient shrines and treasure chests rest beside every lake and mountain village. Slash them open to upgrade Zangetsu!`,
        villainIntel: `${this.theme.bossName} rallies every brute near ${bossF.region}. Charge your Bankai gauge (V) on minions before engaging!`,
      },
      {
        id: 4,
        chapterIndex: 3,
        name: 'Sentinel Toma',
        title: 'Citadel Vanguard',
        x: sentX,
        y: sentY,
        coatColor: '#581c87',
        hatColor: '#1e1b4b',
        accentColor: '#c084fc',
        talked: false,
        nextStopName: `${bossF.region} Citadel & Portal`,
        targetX: bossF.x,
        targetY: bossF.y,
        lines: [
          `Stay low — ${this.theme.bossName} commands the bastion just ${c4.label} ahead in ${bossF.region}.`,
          `Shatter the boss, free ${bossF.name} and any remaining friends, and break the last seals.`,
          `Once all 5 allies stand free, return to the Senkaimon Portal at Crossroads to advance to the next realm!`,
        ],
        lakeIntel: `Ring any Sacred Torii Bell nearby to stun surrounding Hollows and heal yourself mid-journey!`,
        villainIntel: `When ${this.theme.bossName} enters Phase 2 crimson rage, keep moving with Shunpo and unleash Getsuga Tensho (K)!`,
      },
    ];

    // Spawn Hollows (initial vanguard near Crossroads so action starts fast + guards around every sanctuary!)
    const sc = this.theme.enemyScale;
    let nextId = 1;
    this.hollows = [];
    const addHollow = (kind: B25HollowKind, rawX: number, rawY: number, name: string, baseHp: number) => {
      const [x, y] = nudgeClearOfRiver(rawX, rawY, 120);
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
        const ox = f.spec.x * t + wave;
        const oy = f.spec.y * t - wave * 0.5;
        if (this.isInGrandRiver(ox, oy, 30)) continue;
        this.orbs.push({
          id: orbId++,
          x: ox,
          y: oy,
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
    this.canvas.style.cursor = 'grab';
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

  public selectWeapon(index: number) {
    const idx = ((index % WEAPONS_25D.length) + WEAPONS_25D.length) % WEAPONS_25D.length;
    if (this.weaponIndex === idx) return;
    this.weaponIndex = idx;
    const wep = WEAPONS_25D[idx];
    this.spawnRing(this.px, this.py, 110, wep.color, 0.36);
    this.spawnBurst(this.px, this.py, 26, wep.color, 14, 190, true);
    this.spawnFloat(this.px, this.py, 74, wep.name.toUpperCase(), wep.color, true);
    bleachAudio.play('comboChime', 1.1 + idx * 0.1);
    this.toast(`Weapon Equipped: ${wep.name}`, `Temper Lv.${this.weaponLevel} · Press 1–4 to switch`);
    this.emitHud();
  }

  public warpToPoint(wx: number, wy: number) {
    if (this.phase !== 'PLAYING') return;
    this.spawnBurst(this.px, this.py, 20, this.theme.accent, 22, 240, true);
    this.px = Math.max(-HALF_W + 260, Math.min(HALF_W - 260, wx));
    this.py = Math.max(-HALF_H + 260, Math.min(HALF_H - 260, wy));
    const resolved = this.resolveObstacles25D(this.px, this.py, this.pz, 18);
    this.px = resolved.x;
    this.py = resolved.y;
    this.camX = this.px;
    this.camY = this.py;
    this.camDragX = 0;
    this.camDragY = 0;
    this.speedFlash = 0.65;
    this.invulnTimer = 0.85;
    this.spawnRing(this.px, this.py, 220, this.theme.accent, 0.55);
    this.spawnBurst(this.px, this.py, 22, '#fef08a', 22, 260, true);
    this.spawnFloat(this.px, this.py, 72, 'SHUNPO WARP!', this.theme.accent, true);
    bleachAudio.play('portalWhoosh');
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
    const resolved = this.resolveObstacles25D(this.px, this.py, this.pz, 18);
    this.px = resolved.x;
    this.py = resolved.y;
    this.camX = this.px;
    this.camY = this.py;
    this.camDragX = 0;
    this.camDragY = 0;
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

  public toggleHorseMount() {
    if (this.phase !== 'PLAYING' || this.activeDialogue) return;
    if (this.isMounted) {
      this.isMounted = false;
      this.isGalloping = false;
      this.horseX = this.px;
      this.horseY = this.py;
      this.horseFacing = this.facing;
      const safe = this.resolveObstacles25D(
        Math.max(-HALF_W + 180, Math.min(HALF_W - 180, this.px - this.facing * 68)),
        Math.max(-HALF_H + 180, Math.min(HALF_H - 180, this.py)),
        this.pz,
        18,
        0,
        0,
      );
      this.px = safe.x;
      this.py = safe.y;
      this.spawnBurst(this.horseX, this.horseY, 8, '#e2e8f0', 8, 95);
      bleachAudio.play('land');
      this.toast('Dismounted Warhorse', 'Press B anytime to whistle and ride again');
    } else {
      if (this.horseWhistleCd > 0) return;
      this.horseWhistleCd = 0.4;
      this.isMounted = true;
      this.isGliding = false;
      this.horseX = this.px;
      this.horseY = this.py;
      this.horseFacing = this.facing;
      this.horseStamina = Math.max(this.horseStamina, 55);
      bleachAudio.play('horseWhistle');
      this.spawnRing(this.px, this.py, 110, '#facc15', 0.48);
      this.spawnBurst(this.px, this.py, 18, '#fde047', 14, 150, true);
      this.toast('Mounted Warhorse!', 'Hold Shift to Gallop fast · Space to Jump · B to Dismount');
    }
    this.emitHud();
  }

  public triggerAction(kind: 'attack' | 'getsuga' | 'bankai' | 'dash' | 'jump' | 'interact' | 'warp' | 'horse') {
    if (this.phase !== 'PLAYING') return;
    if (kind === 'attack') this.doSlash();
    else if (kind === 'getsuga') this.doGetsuga();
    else if (kind === 'bankai') this.doBankai();
    else if (kind === 'dash') this.doDash();
    else if (kind === 'jump') this.doJump();
    else if (kind === 'interact') this.doInteract();
    else if (kind === 'warp') this.warpToObjective();
    else if (kind === 'horse') this.toggleHorseMount();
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

  private grandRiverYAt(x: number): number {
    const r = this.grandRiver;
    if (!r) return -999999;
    return (
      r.yBase +
      Math.sin(x * r.freq1 + r.phase) * r.amp1 +
      Math.sin(x * r.freq2 - r.phase * 0.7) * r.amp2
    );
  }

  private isInGrandRiver(x: number, y: number, margin = 0): boolean {
    const r = this.grandRiver;
    if (!r) return false;
    return Math.abs(y - this.grandRiverYAt(x)) < r.halfWidth + margin;
  }

  private isInWater(x: number, y: number): boolean {
    if (this.isInGrandRiver(x, y)) return true;
    for (const p of this.ponds) {
      if (p.bridge) {
        if (p.bridgeDir === 'horizontal') {
          if (Math.abs(y - p.y) < 170 && Math.abs(x - p.x) < p.rx + 120) return false;
        } else {
          if (Math.abs(x - p.x) < 170 && Math.abs(y - p.y) < p.ry + 120) return false;
        }
      }
      if (Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 0.94) return true;
    }
    return false;
  }

  private isNearRoad(x: number, y: number, pad = 165): boolean {
    for (const f of this.friends) {
      const l2 = f.spec.x * f.spec.x + f.spec.y * f.spec.y;
      if (l2 < 1) continue;
      const t = Math.max(0, Math.min(1, (x * f.spec.x + y * f.spec.y) / l2));
      if (Math.hypot(x - f.spec.x * t, y - f.spec.y * t) < pad) return true;
    }
    return false;
  }

  private sampleWind(x: number, y: number): { gust: number; lift: number; swell: number } {
    const w = this.theme.weather;
    const strength =
      w === 'lightning' || w === 'sand'
        ? 1.52
        : w === 'rain' || w === 'snow'
          ? 1.24
          : w === 'leaves' || w === 'sakura'
            ? 1.12
            : 0.92;
    const t = this.elapsed;
    const swell = Math.sin(x * 0.0014 + y * 0.001 - t * 0.62) * 0.45 + 0.25;
    const wave1 = Math.sin(x * 0.0029 + y * 0.0019 - t * 1.38);
    const wave2 = Math.sin(x * 0.0064 - y * 0.0038 - t * 2.25 + 1.4) * 0.34;
    const gust = (swell + wave1 * 0.58 + wave2) * strength;
    const lift = (Math.cos(x * 0.0042 + y * 0.0039 - t * 1.85) * 0.42 + Math.sin(t * 0.92 + x * 0.002) * 0.22) * strength;
    return { gust, lift, swell };
  }

  private pickTreeSpecies(baseStyle: B25WorldTheme['treeStyle'], h: number): B25RichTreeSpecies {
    const r = (h * 7.919) % 1;
    switch (baseStyle) {
      case 'sakura':
        if (r < 0.36) return 'sakura';
        if (r < 0.56) return 'oak';
        if (r < 0.7) return 'willow';
        if (r < 0.82) return 'maple';
        if (r < 0.91) return 'birch';
        return 'cypress';
      case 'snowpine':
        if (r < 0.44) return 'snowpine';
        if (r < 0.66) return 'pine';
        if (r < 0.82) return 'birch';
        if (r < 0.92) return 'cypress';
        return 'dead';
      case 'bamboo':
        if (r < 0.42) return 'bamboo';
        if (r < 0.6) return 'willow';
        if (r < 0.75) return 'oak';
        if (r < 0.86) return 'sakura';
        if (r < 0.94) return 'cypress';
        return 'maple';
      case 'palm':
        if (r < 0.44) return 'palm';
        if (r < 0.64) return 'cypress';
        if (r < 0.8) return 'dead';
        if (r < 0.92) return 'oak';
        return 'bamboo';
      case 'maple':
        if (r < 0.4) return 'maple';
        if (r < 0.6) return 'oak';
        if (r < 0.76) return 'birch';
        if (r < 0.87) return 'willow';
        if (r < 0.94) return 'cypress';
        return 'sakura';
      case 'willow':
        if (r < 0.38) return 'willow';
        if (r < 0.56) return 'bamboo';
        if (r < 0.72) return 'oak';
        if (r < 0.85) return 'birch';
        if (r < 0.94) return 'cypress';
        return 'maple';
      case 'dead':
        if (r < 0.44) return 'dead';
        if (r < 0.64) return 'cypress';
        if (r < 0.78) return 'pine';
        if (r < 0.9) return 'birch';
        return 'palm';
      case 'crystal':
        if (r < 0.42) return 'crystal';
        if (r < 0.62) return 'cypress';
        if (r < 0.77) return 'birch';
        if (r < 0.9) return 'pine';
        return 'dead';
      case 'pine':
      default:
        if (r < 0.36) return 'pine';
        if (r < 0.56) return 'cypress';
        if (r < 0.74) return 'oak';
        if (r < 0.86) return 'birch';
        if (r < 0.94) return 'maple';
        return 'willow';
    }
  }

  private getCellProp(cx: number, cy: number): CellPropSpec | null {
    const hv = b25Hash(cx, cy, this.worldId + 211);
    if (hv < 0.24) return null;
    const ox = (b25Hash(cx + 5, cy + 9, this.worldId + 307) - 0.5) * 240;
    const oy = (b25Hash(cx - 4, cy + 17, this.worldId + 401) - 0.5) * 240;
    const x = cx * PROP_CELL + ox;
    const y = cy * PROP_CELL + oy;
    if (Math.hypot(x, y) < 620 || this.isInWater(x, y) || this.isInGrandRiver(x, y, 55)) return null;
    if (this.friends.some((f) => Math.hypot(x - f.spec.x, y - f.spec.y) < 520)) return null;
    if (this.isNearRoad(x, y, 165)) return null;
    if (this.houses.some((hs) => Math.abs(x - hs.x) < hs.w + 95 && Math.abs(y - hs.y) < hs.d + 85)) return null;
    const sc = 0.85 + hv * 0.65;
    const kind: CellPropSpec['kind'] = hv > 0.91 ? 'lantern' : hv > 0.82 ? 'rock' : 'tree';
    const seed = b25Hash(cx * 3 + 7, cy * 5 - 11, this.worldId + 509);
    const species = this.pickTreeSpecies(this.theme.treeStyle, seed);
    return { x, y, sc, kind, species, seed };
  }

  private pushOutEllipse(
    px: number,
    py: number,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    bodyR: number,
  ): { x: number; y: number; nx: number; ny: number } | null {
    const erx = rx + bodyR;
    const ery = ry + bodyR * 0.72;
    const dx = px - cx;
    const dy = py - cy;
    const nx = dx / erx;
    const ny = dy / ery;
    const d2 = nx * nx + ny * ny;
    if (d2 >= 1) return null;
    if (d2 < 1e-6) {
      return { x: cx, y: cy + ery, nx: 0, ny: 1 };
    }
    const d = Math.sqrt(d2);
    const outX = cx + (nx / d) * erx;
    const outY = cy + (ny / d) * ery;
    const gnLen = Math.max(1e-5, Math.hypot(outX - cx, outY - cy));
    return {
      x: outX,
      y: outY,
      nx: (outX - cx) / gnLen,
      ny: (outY - cy) / gnLen,
    };
  }

  private pushOutBox(
    px: number,
    py: number,
    bx: number,
    by: number,
    hw: number,
    hd: number,
    bodyR: number,
  ): { x: number; y: number; nx: number; ny: number } | null {
    const clX = Math.max(bx - hw, Math.min(bx + hw, px));
    const clY = Math.max(by - hd, Math.min(by + hd, py));
    const dx = px - clX;
    const dy = py - clY;
    const dist = Math.hypot(dx, dy);
    if (dist >= bodyR) return null;
    if (dist > 1e-4) {
      const nx = dx / dist;
      const ny = dy / dist;
      return { x: clX + nx * bodyR, y: clY + ny * bodyR, nx, ny };
    }
    const penL = px - (bx - hw);
    const penR = bx + hw - px;
    const penT = py - (by - hd);
    const penB = by + hd - py;
    const minP = Math.min(penL, penR, penT, penB);
    if (minP === penL) return { x: bx - hw - bodyR, y: py, nx: -1, ny: 0 };
    if (minP === penR) return { x: bx + hw + bodyR, y: py, nx: 1, ny: 0 };
    if (minP === penT) return { x: px, y: by - hd - bodyR, nx: 0, ny: -1 };
    return { x: px, y: by + hd + bodyR, nx: 0, ny: 1 };
  }

  private resolveObstacles25D(
    x: number,
    y: number,
    z: number,
    bodyR: number,
    vx = 0,
    vy = 0,
  ): { x: number; y: number; vx: number; vy: number } {
    let rx = x;
    let ry = y;
    let rvx = vx;
    let rvy = vy;

    const applyHit = (hit: { x: number; y: number; nx: number; ny: number } | null) => {
      if (!hit) return;
      rx = hit.x;
      ry = hit.y;
      const vn = rvx * hit.nx + rvy * hit.ny;
      if (vn < 0) {
        rvx -= vn * hit.nx;
        rvy -= vn * hit.ny;
      }
    };

    for (let pass = 0; pass < 2; pass++) {
      // 1. Solid Japanese houses, teahouses & cottages
      for (const h of this.houses) {
        if (Math.abs(rx - h.x) > h.w + bodyR + 40 || Math.abs(ry - h.y) > h.d + bodyR + 40) continue;
        applyHit(this.pushOutBox(rx, ry, h.x, h.y - 6, h.w, h.d, bodyR));
      }

      // 1b. Solid Ancient Stone Maze Walls
      for (const mw of this.mazeWalls) {
        if (z >= mw.h) continue;
        if (Math.abs(rx - mw.x) > mw.w + bodyR + 18 || Math.abs(ry - mw.y) > mw.d + bodyR + 18) continue;
        applyHit(this.pushOutBox(rx, ry, mw.x, mw.y, mw.w, mw.d, bodyR));
      }

      // 2. Deterministic Trees, Rocks & Stone Lanterns in 3x3 surrounding cells
      const pcx = Math.floor(rx / PROP_CELL);
      const pcy = Math.floor(ry / PROP_CELL);
      for (let cx = pcx - 1; cx <= pcx + 1; cx++) {
        for (let cy = pcy - 1; cy <= pcy + 1; cy++) {
          const prop = this.getCellProp(cx, cy);
          if (!prop) continue;
          if (prop.kind === 'rock') {
            if (z > 32 * prop.sc) continue;
            applyHit(this.pushOutEllipse(rx, ry, prop.x, prop.y - 4 * prop.sc, 29 * prop.sc, 14 * prop.sc, bodyR));
          } else if (prop.kind === 'lantern') {
            if (z > 64 * prop.sc) continue;
            applyHit(this.pushOutEllipse(rx, ry, prop.x, prop.y, 14 * prop.sc, 9 * prop.sc, bodyR));
          } else {
            const trunkRx =
              prop.species === 'crystal'
                ? 24 * prop.sc
                : prop.species === 'bamboo'
                  ? 18 * prop.sc
                  : 19 * prop.sc;
            const trunkRy =
              prop.species === 'crystal'
                ? 13 * prop.sc
                : prop.species === 'bamboo'
                  ? 10 * prop.sc
                  : 11 * prop.sc;
            applyHit(this.pushOutEllipse(rx, ry, prop.x, prop.y, trunkRx, trunkRy, bodyR));
          }
        }
      }

      // 3. Monumental Landmarks
      for (const lm of this.landmarkProps) {
        if (Math.abs(rx - lm.x) > 130 * lm.sc || Math.abs(ry - lm.y) > 90 * lm.sc) continue;
        if (lm.kind === 'torii') {
          applyHit(this.pushOutEllipse(rx, ry, lm.x - 38 * lm.sc, lm.y, 10 * lm.sc, 7 * lm.sc, bodyR));
          applyHit(this.pushOutEllipse(rx, ry, lm.x + 38 * lm.sc, lm.y, 10 * lm.sc, 7 * lm.sc, bodyR));
        } else if (lm.kind === 'ruin_arch') {
          applyHit(this.pushOutEllipse(rx, ry, lm.x - 36 * lm.sc, lm.y, 13 * lm.sc, 8 * lm.sc, bodyR));
          applyHit(this.pushOutEllipse(rx, ry, lm.x + 36 * lm.sc, lm.y, 13 * lm.sc, 8 * lm.sc, bodyR));
        } else if (lm.kind === 'pyramid') {
          applyHit(this.pushOutBox(rx, ry, lm.x, lm.y - 8, 62 * lm.sc, 20 * lm.sc, bodyR));
        } else if (lm.kind === 'pagoda') {
          applyHit(this.pushOutBox(rx, ry, lm.x, lm.y - 6, 44 * lm.sc, 20 * lm.sc, bodyR));
        } else if (lm.kind === 'obelisk') {
          applyHit(this.pushOutEllipse(rx, ry, lm.x, lm.y, 28 * lm.sc, 14 * lm.sc, bodyR));
        } else {
          applyHit(this.pushOutEllipse(rx, ry, lm.x, lm.y, 32 * lm.sc, 16 * lm.sc, bodyR));
        }
      }

      // 4. Senkaimon Portal Torii Posts & Spirit Bell Posts
      applyHit(this.pushOutEllipse(rx, ry, this.portalX - 77, this.portalY, 13, 9, bodyR));
      applyHit(this.pushOutEllipse(rx, ry, this.portalX + 77, this.portalY, 13, 9, bodyR));
      for (const b of this.bells) {
        if (Math.abs(rx - b.x) > 85 || Math.abs(ry - b.y) > 55) continue;
        applyHit(this.pushOutEllipse(rx, ry, b.x - 32, b.y, 9, 7, bodyR));
        applyHit(this.pushOutEllipse(rx, ry, b.x + 32, b.y, 9, 7, bodyR));
      }

      // 5. Rune Seal Pillars, Reiatsu Crystals & Locked Friend Cages
      for (const p of this.pillars) {
        if (Math.abs(rx - p.x) > 65 || Math.abs(ry - p.y) > 55) continue;
        applyHit(this.pushOutBox(rx, ry, p.x, p.y - 4, 16, 10, bodyR));
      }
      for (const c of this.crystals) {
        if (Math.abs(rx - c.x) > 65 || Math.abs(ry - c.y) > 55) continue;
        applyHit(this.pushOutEllipse(rx, ry, c.x, c.y, 18, 10, bodyR));
      }
      for (const f of this.friends) {
        if (f.rescued || f.cageHp <= 0) continue;
        if (Math.abs(rx - f.spec.x) > 90 || Math.abs(ry - f.spec.y) > 75) continue;
        applyHit(this.pushOutEllipse(rx, ry, f.spec.x, f.spec.y, 38, 22, bodyR));
      }

      // 6. Solid Wooden Bridge Side-Railings & Deep Lake Water Barriers (cannot pass through bridge rails or deep lakes!)
      for (const p of this.ponds) {
        let onBridge = false;
        if (p.bridge) {
          if (p.bridgeDir === 'horizontal') {
            const bw = p.rx + 58;
            if (Math.abs(rx - p.x) <= bw && Math.abs(ry - p.y) < 104) onBridge = true;
            if (Math.abs(rx - p.x) <= bw + bodyR && z < 46) {
              applyHit(this.pushOutBox(rx, ry, p.x, p.y - 105, bw, 9, bodyR));
              applyHit(this.pushOutBox(rx, ry, p.x, p.y + 105, bw, 9, bodyR));
            }
          } else {
            const bd = p.ry + 58;
            if (Math.abs(ry - p.y) <= bd && Math.abs(rx - p.x) < 104) onBridge = true;
            if (Math.abs(ry - p.y) <= bd + bodyR && z < 46) {
              applyHit(this.pushOutBox(rx, ry, p.x - 105, p.y, 9, bd, bodyR));
              applyHit(this.pushOutBox(rx, ry, p.x + 105, p.y, 9, bd, bodyR));
            }
          }
        }
        if (!onBridge && z < 18) {
          applyHit(this.pushOutEllipse(rx, ry, p.x, p.y, p.rx * 0.72, p.ry * 0.72, bodyR));
        }
      }

      // 7. Solid un-penetrable parked Warhorse (3 overlapping ellipses covering haunches, barrel & chest)
      if (!this.isMounted && z < 56) {
        if (Math.abs(rx - this.horseX) < 110 + bodyR && Math.abs(ry - this.horseY) < 60 + bodyR) {
          const f = this.horseFacing >= 0 ? 1 : -1;
          applyHit(this.pushOutEllipse(rx, ry, this.horseX - f * 22, this.horseY - 2, 16, 13, bodyR));
          applyHit(this.pushOutEllipse(rx, ry, this.horseX, this.horseY - 2, 22, 14, bodyR));
          applyHit(this.pushOutEllipse(rx, ry, this.horseX + f * 22, this.horseY - 2, 16, 13, bodyR));
        }
      }
    }

    return { x: rx, y: ry, vx: rvx, vy: rvy };
  }

  private hitsObstacle25D(x: number, y: number, r: number): boolean {
    for (const h of this.houses) {
      if (this.pushOutBox(x, y, h.x, h.y - 6, h.w, h.d, r)) return true;
    }
    for (const mw of this.mazeWalls) {
      if (this.pushOutBox(x, y, mw.x, mw.y, mw.w, mw.d, r)) return true;
    }
    for (const p of this.ponds) {
      if (!p.bridge) continue;
      if (p.bridgeDir === 'horizontal') {
        const bw = p.rx + 58;
        if (this.pushOutBox(x, y, p.x, p.y - 105, bw, 9, r) || this.pushOutBox(x, y, p.x, p.y + 105, bw, 9, r)) return true;
      } else {
        const bd = p.ry + 58;
        if (this.pushOutBox(x, y, p.x - 105, p.y, 9, bd, r) || this.pushOutBox(x, y, p.x + 105, p.y, 9, bd, r)) return true;
      }
    }
    const pcx = Math.floor(x / PROP_CELL);
    const pcy = Math.floor(y / PROP_CELL);
    for (let cx = pcx - 1; cx <= pcx + 1; cx++) {
      for (let cy = pcy - 1; cy <= pcy + 1; cy++) {
        const prop = this.getCellProp(cx, cy);
        if (!prop) continue;
        if (prop.kind === 'rock') {
          if (this.pushOutEllipse(x, y, prop.x, prop.y - 4 * prop.sc, 29 * prop.sc, 14 * prop.sc, r)) return true;
        } else if (prop.kind === 'lantern') {
          if (this.pushOutEllipse(x, y, prop.x, prop.y, 14 * prop.sc, 9 * prop.sc, r)) return true;
        } else {
          if (this.pushOutEllipse(x, y, prop.x, prop.y, 18 * prop.sc, 10 * prop.sc, r)) return true;
        }
      }
    }
    for (const lm of this.landmarkProps) {
      if (lm.kind === 'torii' || lm.kind === 'ruin_arch') {
        if (
          this.pushOutEllipse(x, y, lm.x - 37 * lm.sc, lm.y, 11 * lm.sc, 8 * lm.sc, r) ||
          this.pushOutEllipse(x, y, lm.x + 37 * lm.sc, lm.y, 11 * lm.sc, 8 * lm.sc, r)
        ) {
          return true;
        }
      } else if (this.pushOutEllipse(x, y, lm.x, lm.y, 38 * lm.sc, 18 * lm.sc, r)) {
        return true;
      }
    }
    for (const p of this.pillars) {
      if (this.pushOutBox(x, y, p.x, p.y - 4, 16, 10, r)) return true;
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
    // Smooth shortest-angle turn toward threat/goal for targeting rays
    let diff = desiredAngle - this.lookAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.lookAngle += diff * 0.24;
    this.aimAngle = this.lookAngle;
    // Only turn character facing toward target when standing still in immediate combat or mid-swing (never moonwalk while moving!)
    const combatClose =
      (this.lockKind === 'danger' || this.lockKind === 'enemy') &&
      Math.hypot(this.lockX - this.px, this.lockY - this.py) < 480;
    const movingOnFoot = Math.hypot(this.pvx, this.pvy) > 24;
    if (!this.isMounted && (this.attackTimer > 0 || (!movingOnFoot && combatClose)) && Math.abs(Math.cos(this.lookAngle)) > 0.08) {
      this.facing = Math.cos(this.lookAngle) >= 0 ? 1 : -1;
    }
  }

  private openTreasure(t: TreasureEntity) {
    if (t.opened) return;
    t.opened = true;
    this.treasuresFound += 1;
    this.score += 320;
    this.spawnRing(t.x, t.y, 190, '#fde047', 0.55);
    this.spawnBurst(t.x, t.y, 34, '#fde047', 26, 260, true);
    bleachAudio.play('puzzleSolved');

    if (t.surprise === 0) {
      this.weaponLevel += 1;
      const wep = WEAPONS_25D[this.weaponIndex];
      this.spawnFloat(t.x, t.y, 82, `TEMPER LV.${this.weaponLevel}!`, wep.color, true);
      this.toast(`${t.name}: Weapon Tempered!`, `${wep.name} upgraded to Lv.${this.weaponLevel} (+14% Power)!`);
    } else if (t.surprise === 1) {
      this.bankaiCharge = 100;
      this.sp = this.maxSp;
      this.spawnFloat(t.x, t.y, 82, 'BANKAI 100%!', '#ef4444', true);
      this.toast(`${t.name}: Spirit Surge!`, 'Bankai Gauge & SP restored to 100% — press V!');
    } else if (t.surprise === 2) {
      this.score += 420;
      for (let k = -1; k <= 1; k += 2) {
        const bx = t.x + k * 140;
        const by = t.y + 90;
        const hp = Math.round(115 * this.theme.enemyScale);
        this.hollows.push({
          id: 9000 + t.id * 10 + (k + 1),
          kind: 'brute',
          name: 'Treasure Mimic Guard',
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          facing: -k,
          hp,
          maxHp: hp,
          alive: true,
          hitFlash: 0,
          cooldown: 0.9,
          windup: 0,
          ceroCharge: 0,
          slamWarn: 0,
          stunTimer: 0,
          homeX: bx,
          homeY: by,
        });
      }
      for (let o = -1; o <= 1; o++) {
        this.orbs.push({ id: 9000 + t.id * 10 + o, x: t.x + o * 60, y: t.y - 55, collected: false });
      }
      this.spawnFloat(t.x, t.y, 82, 'MIMIC AMBUSH +420!', '#f97316', true);
      this.toast(`${t.name}: Hollow Ambush!`, 'Defeat the Mimic Guards & collect bonus Soul Orbs!');
    } else if (t.surprise === 3 || t.kind === 'shrine') {
      this.treasuresRevealed = true;
      this.score += t.kind === 'shrine' ? 350 : 0;
      this.spawnFloat(t.x, t.y, 82, 'TREASURE MAP!', '#38bdf8', true);
      this.toast(`${t.name}: Ancient Map Unrolled!`, `All ${this.treasures.length} Treasures & Shrines revealed on Tactical Map [G]!`);
    } else {
      this.maxHp += 15;
      this.hp = this.maxHp;
      this.score += 450;
      this.spawnFloat(t.x, t.y, 82, 'MAX HP +15!', '#4ade80', true);
      this.toast(`${t.name}: Soul Blessing!`, `Full heal + permanent Max HP increased to ${this.maxHp}!`);
    }
  }

  private doSlash() {
    if (this.attackTimer > 0.06) return;
    const wep = WEAPONS_25D[this.weaponIndex];
    this.attackCombo = (this.attackCombo + 1) % 3;
    const speedFactor = this.weaponIndex === 1 ? 0.86 : 1.0;
    this.attackDur = (this.bankaiActive ? 0.2 : this.attackCombo === 2 ? 0.34 : 0.24) * speedFactor;
    this.attackTimer = this.attackDur;
    this.attackHitIds.clear();
    // Snap blade toward immediate enemy if nearby; otherwise slash forward in travel/facing direction!
    const combatLock =
      (this.lockKind === 'danger' || this.lockKind === 'enemy') &&
      Math.hypot(this.lockX - this.px, this.lockY - this.py) < 560;
    const moveSpd = Math.hypot(this.pvx, this.pvy);
    const travelAng = moveSpd > 30 ? Math.atan2(this.pvy, this.pvx) : this.facing >= 0 ? 0 : Math.PI;
    this.aimAngle = combatLock ? this.lookAngle : travelAng;
    if (!this.isMounted && combatLock && Math.abs(Math.cos(this.aimAngle)) > 0.08) {
      this.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
    }
    const lunge = this.attackCombo === 2 ? 240 : 140;
    if (this.isMounted) {
      // While riding, keep horse charging forward instead of lunging backwards
      const aimX = Math.cos(this.aimAngle);
      const fwdX = aimX * this.horseFacing >= -0.15 ? aimX : this.horseFacing * 0.45;
      this.pvx += fwdX * lunge * 0.65;
      this.pvy += Math.sin(this.aimAngle) * lunge * 0.65;
    } else {
      this.pvx += Math.cos(this.aimAngle) * lunge;
      this.pvy += Math.sin(this.aimAngle) * lunge;
    }
    bleachAudio.play(this.attackCombo === 2 ? 'slashHeavy' : 'slash');
    const slashCol = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#fde047' : wep.color;
    this.slashTrails.push({
      x: this.px,
      y: this.py,
      angle: this.aimAngle,
      radius: (this.bankaiActive ? 116 : this.attackCombo === 2 ? 106 : 92) + wep.rangeBonus * 0.5,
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
    const reach = (this.bankaiActive ? 185 : 150) + WEAPONS_25D[this.weaponIndex].rangeBonus;
    for (const t of this.treasures) {
      if (!t.opened && Math.hypot(t.x - this.px, t.y - this.py) < reach) {
        this.openTreasure(t);
      }
    }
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
    const wep = WEAPONS_25D[this.weaponIndex];
    this.getsugaCooldown = this.bankaiActive ? 0.34 : 0.62;
    const combatLock =
      (this.lockKind === 'danger' || this.lockKind === 'enemy') &&
      Math.hypot(this.lockX - this.px, this.lockY - this.py) < 720;
    const moveSpd = Math.hypot(this.pvx, this.pvy);
    const angle = combatLock
      ? this.lookAngle
      : moveSpd > 30
        ? Math.atan2(this.pvy, this.pvx)
        : this.facing >= 0
          ? 0
          : Math.PI;
    const spd = (this.bankaiActive ? 960 : 780) + (this.weaponIndex === 3 ? 160 : 0);
    const col = this.bankaiActive ? '#ef4444' : wep.color;
    const offsets =
      this.weaponIndex === 2 ? [-0.22, 0, 0.22] : this.weaponIndex === 1 ? [-0.08, 0.08] : [0];
    for (const off of offsets) {
      const a = angle + off;
      this.waves.push({
        x: this.px + Math.cos(a) * 44,
        y: this.py + Math.sin(a) * 44,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        angle: a,
        life: 1.25,
        maxLife: 1.25,
        bankai: this.bankaiActive,
        waveColor: col,
        chill: this.weaponIndex === 3,
        hitIds: new Set(),
      });
    }
    if (!this.isMounted) {
      this.facing = Math.cos(angle) >= 0 ? 1 : -1;
    }
    this.speedFlash = 0.52;
    this.impactFlash = Math.max(this.impactFlash, this.bankaiActive ? 0.34 : 0.18);
    this.camShake = Math.max(this.camShake, this.bankaiActive ? 9.5 : 5.5);
    this.spawnRing(this.px, this.py, this.bankaiActive ? 175 : 120, col, 0.42);
    this.spawnBurst(this.px, this.py, 28, col, 20, 290, true);
    this.spawnSparks(this.px + Math.cos(angle) * 42, this.py + Math.sin(angle) * 32, 32, col, 12);
    if (this.bankaiActive) {
      this.spawnLightningBolt(this.px, this.py - 260, this.px + Math.cos(angle) * 60, this.py + Math.sin(angle) * 40, '#ef4444', 4);
    }
    bleachAudio.play('getsuga');
    this.toast(this.bankaiActive ? 'GETSUGA KUROI!' : `${wep.name.toUpperCase()} WAVE!`, this.bankaiActive ? 'Bankai Crimson Crescent!' : 'Reiatsu Wave Unleashed');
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
    if (this.isSwimming || (this.isMounted && this.isInWaterNow)) {
      this.pvz = this.isMounted ? 560 : 470;
      this.grounded = false;
      this.isSwimming = false;
      this.isGliding = false;
      this.squash = 0.25;
      this.spawnRing(this.px, this.py, 88, '#bae6fd', 0.44);
      this.spawnBurst(this.px, this.py, 8, '#e0f2fe', 16, 175, true);
      bleachAudio.play('waterSplash', 1.15);
      return;
    }
    if (this.grounded) {
      this.pvz = this.isMounted ? 580 : this.bankaiActive ? 540 : 480;
      this.grounded = false;
      this.isGliding = false;
      this.squash = 0.28;
      this.spawnBurst(this.px, this.py, 4, this.isMounted ? '#fde047' : '#e2e8f0', this.isMounted ? 12 : 8, 110);
      bleachAudio.play(this.isMounted ? 'hoofbeat' : 'jump');
    } else if (!this.isMounted && !this.isGliding && this.pvz < 80) {
      this.isGliding = true;
      this.spawnRing(this.px, this.py, 68, this.theme.accent, 0.28);
    } else {
      this.isGliding = false;
    }
  }

  private buildDialogueState(inf: Informant25D, lineIndex: number, extraReply: string | null = null): B25DialogueState {
    const idx = Math.max(0, Math.min(inf.lines.length - 1, lineIndex));
    const hasMore = idx < inf.lines.length - 1;
    const comp = formatCompass25D(this.px, this.py, inf.targetX, inf.targetY);
    return {
      informantId: inf.id,
      speakerName: inf.name,
      speakerTitle: inf.title,
      chapterNumber: inf.chapterIndex + 1,
      coatColor: inf.coatColor,
      accentColor: inf.accentColor,
      lines: inf.lines,
      lineIndex: idx,
      directionHint: comp.label,
      targetName: inf.nextStopName,
      targetX: inf.targetX,
      targetY: inf.targetY,
      extraReply,
      choices: hasMore
        ? [
            { id: 'next', label: 'Continue Reading (Enter)', primary: true },
            { id: 'mark_route', label: 'Mark Map Route & Ride' },
            { id: 'close', label: 'Close' },
          ]
        : [
            { id: 'mark_route', label: 'Mark Route on Map & Ride', primary: true },
            { id: 'ask_lake', label: 'Ask About Lakes & Secrets' },
            { id: 'ask_villain', label: 'Ask About Villain Leader' },
            { id: 'close', label: 'Close' },
          ],
    };
  }

  private openInformantDialogue(inf: Informant25D) {
    this.activeDialogue = this.buildDialogueState(inf, 0, null);
    this.input.up = false;
    this.input.down = false;
    this.input.left = false;
    this.input.right = false;
    bleachAudio.play('comboChime');
    this.emitHud();
  }

  public selectDialogueAction(action: 'next' | 'ask_lake' | 'ask_villain' | 'mark_route' | 'close') {
    if (!this.activeDialogue) return;
    const inf = this.informants.find((item) => item.id === this.activeDialogue?.informantId);
    if (!inf || action === 'close') {
      this.activeDialogue = null;
      this.emitHud();
      return;
    }
    if (action === 'next') {
      const nextIdx = Math.min(inf.lines.length - 1, this.activeDialogue.lineIndex + 1);
      this.activeDialogue = this.buildDialogueState(inf, nextIdx, null);
      bleachAudio.play('comboChime');
      this.emitHud();
      return;
    }
    if (action === 'ask_lake') {
      if (inf.chapterIndex >= 1) this.treasuresRevealed = true;
      this.activeDialogue = this.buildDialogueState(inf, this.activeDialogue.lineIndex, inf.lakeIntel);
      bleachAudio.play('orbPickup');
      this.emitHud();
      return;
    }
    if (action === 'ask_villain') {
      this.activeDialogue = this.buildDialogueState(inf, this.activeDialogue.lineIndex, inf.villainIntel);
      bleachAudio.play('ceroCharge');
      this.emitHud();
      return;
    }
    if (action === 'mark_route') {
      const firstTalk = !inf.talked;
      inf.talked = true;
      this.storyStep = Math.max(this.storyStep, inf.chapterIndex + 1);
      if (firstTalk) {
        this.score += 250;
        this.sp = Math.min(this.maxSp, this.sp + 24);
      }
      this.activeDialogue = null;
      const comp = formatCompass25D(this.px, this.py, inf.targetX, inf.targetY);
      this.spawnRing(inf.x, inf.y, 175, '#facc15', 0.55);
      bleachAudio.play('bellGong');
      this.toast(`Map Updated · ${inf.nextStopName}`, `Follow the golden route ${comp.label} (Press G for Tactical Map)`);
      this.emitHud();
    }
  }

  private getCurrentStoryStatus(): {
    chapterNumber: number;
    chapterTitle: string;
    storyObjective: string;
    targetX: number;
    targetY: number;
    routePoints: B25RoutePoint[];
  } {
    const inf0 = this.informants[0];
    const inf1 = this.informants[1];
    const inf2 = this.informants[2];
    const inf3 = this.informants[3];
    const allFreed = this.friends.length > 0 && this.friends.every((f) => f.rescued);
    const nextFriend = this.friends.find((f) => !f.rescued);

    const routePoints: B25RoutePoint[] = [];
    if (inf0) routePoints.push({ x: inf0.x, y: inf0.y, label: 'Ch.1 Outpost' });
    if (inf1) routePoints.push({ x: inf1.x, y: inf1.y, label: 'Ch.2 Lake Pier' });
    if (inf2) routePoints.push({ x: inf2.x, y: inf2.y, label: 'Ch.3 Frontier' });
    if (inf3) routePoints.push({ x: inf3.x, y: inf3.y, label: 'Ch.4 Citadel' });
    if (nextFriend) routePoints.push({ x: nextFriend.spec.x, y: nextFriend.spec.y, label: 'Shrine Siege' });
    routePoints.push({ x: this.portalX, y: this.portalY, label: 'Senkaimon' });

    if (this.storyStep === 0 && inf0 && !inf0.talked) {
      return {
        chapterNumber: 1,
        chapterTitle: 'Echoes at the Crossroads',
        storyObjective: `Speak with ${inf0.name} (Press F) to learn the first lead`,
        targetX: inf0.x,
        targetY: inf0.y,
        routePoints,
      };
    }
    if (this.storyStep <= 1 && inf1 && !inf1.talked) {
      return {
        chapterNumber: 2,
        chapterTitle: 'Waters of the Ferryman',
        storyObjective: `Cross to ${inf1.title} & talk to ${inf1.name} (F)`,
        targetX: inf1.x,
        targetY: inf1.y,
        routePoints,
      };
    }
    if (this.storyStep <= 2 && inf2 && !inf2.talked) {
      return {
        chapterNumber: 3,
        chapterTitle: 'Frontier Cartography',
        storyObjective: `Follow the frontier map to ${inf2.name} (F)`,
        targetX: inf2.x,
        targetY: inf2.y,
        routePoints,
      };
    }
    if (this.storyStep <= 3 && inf3 && !inf3.talked) {
      return {
        chapterNumber: 4,
        chapterTitle: 'Shadows Before the Gate',
        storyObjective: `Meet ${inf3.name} near the Citadel vanguard (F)`,
        targetX: inf3.x,
        targetY: inf3.y,
        routePoints,
      };
    }
    if (!allFreed && nextFriend) {
      return {
        chapterNumber: 4,
        chapterTitle: 'Reclaim the Sanctuaries',
        storyObjective: `Free ${nextFriend.spec.name} (${this.friends.filter((f) => f.rescued).length}/${this.friends.length}) & defeat ${this.theme.bossName}`,
        targetX: nextFriend.spec.x,
        targetY: nextFriend.spec.y,
        routePoints,
      };
    }
    return {
      chapterNumber: 4,
      chapterTitle: 'Dawn Beyond the Gate',
      storyObjective: 'All allies saved! Return to the Senkaimon Portal (F)',
      targetX: this.portalX,
      targetY: this.portalY,
      routePoints,
    };
  }

  private doInteract() {
    if (this.activeDialogue) {
      const hasMore = this.activeDialogue.lineIndex < this.activeDialogue.lines.length - 1;
      this.selectDialogueAction(hasMore ? 'next' : 'mark_route');
      return;
    }
    for (const inf of this.informants) {
      if (Math.hypot(inf.x - this.px, inf.y - this.py) < 150) {
        this.openInformantDialogue(inf);
        return;
      }
    }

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

    // Open nearby Treasures & Shrines
    for (const t of this.treasures) {
      if (!t.opened && Math.hypot(t.x - this.px, t.y - this.py) < 120) {
        this.openTreasure(t);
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
    if (this.activeDialogue) {
      if (keyEdge('interact')) this.doInteract();
      keyEdge('attack');
      keyEdge('getsuga');
      keyEdge('bankai');
      keyEdge('dash');
      keyEdge('jump');
      keyEdge('warp');
      this.pvx *= Math.exp(-14 * dt);
      this.pvy *= Math.exp(-14 * dt);
      return;
    }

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

    if (this.horseWhistleCd > 0) this.horseWhistleCd -= dt;
    if (this.horseTrampleToastCd > 0) this.horseTrampleToastCd -= dt;
    // Movement (faster in the vast 60x world — Warhorse rockets across realms!)
    if (this.dashTimer > 0 && !this.isMounted) {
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

      const wantGallop = this.isMounted && this.input.dash && len > 0.12 && this.horseStamina > 4;
      this.isGalloping = wantGallop;
      if (this.isGalloping) {
        this.horseStamina = Math.max(0, this.horseStamina - dt * 13);
        this.speedFlash = Math.max(this.speedFlash, 0.22);
      } else {
        this.horseStamina = Math.min(100, this.horseStamina + dt * 24);
      }

      const feverBoost = this.comboCount >= 10 ? 1.16 : 1.0;
      const inWaterGround = this.isInWater(this.px, this.py) && this.pz < 14;
      this.isInWaterNow = inWaterGround;
      this.isSwimming = inWaterGround && !this.isMounted;
      if (this.wetToastCd > 0) this.wetToastCd -= dt;
      if (this.riverToastCd > 0) this.riverToastCd -= dt;

      if (inWaterGround && !this.wasInWater) {
        this.isGliding = false;
        this.spawnRing(this.px, this.py, 96, '#bae6fd', 0.52);
        this.spawnBurst(this.px, this.py, 8, '#e0f2fe', 18, 200, true);
        bleachAudio.play('waterSplash', 0.94 + Math.random() * 0.14);
        if (this.isInGrandRiver(this.px, this.py, 20) && this.riverToastCd <= 0) {
          this.riverToastCd = 14.0;
          this.toast(
            this.isMounted
              ? `Warhorse Crossing ${this.grandRiver?.name ?? 'Grand River'}!`
              : `Swimming ${this.grandRiver?.name ?? 'Grand River'}!`,
            this.isMounted
              ? 'Your horse swims across — Space to leap onto the riverbank'
              : 'Hold Shift to swim faster or press Space to leap onto the bank',
          );
        }
      }

      if (inWaterGround) {
        this.wetness = 1.0;
      } else {
        if (this.wasInWater && this.wetness > 0.5) {
          bleachAudio.play('waterSplash', 1.24);
          this.spawnBurst(this.px, this.py, 16, '#bae6fd', 10, 110, true);
          if (this.wetToastCd <= 0) {
            this.wetToastCd = 10.5;
            this.toast('Soaked!', 'Emerging wet from the water — water drips as you dry');
          }
        }
        const dryRate = this.bankaiActive ? 1 / 5.5 : 1 / 14.0;
        this.wetness = Math.max(0, this.wetness - dt * dryRate);
      }
      this.wasInWater = inWaterGround;

      const waterSlow = inWaterGround ? (this.isMounted ? 0.78 : this.input.dash ? 0.96 : 0.74) : 1;
      const moveSpd =
        (this.isMounted
          ? this.isGalloping
            ? this.bankaiActive
              ? 960
              : 860
            : this.bankaiActive
              ? 640
              : 560
          : this.bankaiActive
            ? 485
            : 365) *
        feverBoost *
        waterSlow;
      const lerp = 1 - Math.exp(-(this.isMounted ? 10 : this.isSwimming ? 11 : 14) * dt);
      this.pvx += (mx * moveSpd - this.pvx) * lerp;
      this.pvy += (my * moveSpd - this.pvy) * lerp;

      if (this.isMounted) {
        if (Math.abs(mx) > 0.06) {
          const desiredDir = mx >= 0 ? 1 : -1;
          this.horseFacing = desiredDir;
          // Crisp turn-around braking so the horse pivots immediately instead of sliding backwards
          if (this.pvx * desiredDir < 0) {
            this.pvx *= Math.exp(-28 * dt);
          }
        } else if (len > 0.12 && Math.abs(this.pvx) > 22) {
          this.horseFacing = this.pvx >= 0 ? 1 : -1;
        }
      } else if (this.attackTimer <= 0) {
        if (Math.abs(mx) > 0.06) {
          const desiredDir = mx >= 0 ? 1 : -1;
          this.facing = desiredDir;
          if (this.pvx * desiredDir < 0) {
            this.pvx *= Math.exp(-28 * dt);
          }
        } else if (len > 0.12 && Math.abs(this.pvx) > 22) {
          this.facing = this.pvx >= 0 ? 1 : -1;
        }
      }

      if (this.isSwimming) {
        this.swimPhase += dt * (len > 0.15 ? (this.input.dash ? 12.2 : 8.4) : 3.1);
        this.waterRippleTimer -= dt;
        if (this.waterRippleTimer <= 0) {
          this.waterRippleTimer = len > 0.15 ? 0.24 : 0.52;
          this.spawnRing(this.px, this.py, len > 0.15 ? 62 : 44, '#bae6fd', 0.55);
          if (len > 0.15) {
            this.spawnBurst(this.px, this.py, 4, '#e0f2fe', 5, 115, true);
            bleachAudio.play('swimStroke', 0.94 + Math.random() * 0.14);
          }
        }
      } else if (inWaterGround && this.isMounted) {
        this.swimPhase += dt * (len > 0.15 ? 9.6 : 3.2);
        this.waterRippleTimer -= dt;
        if (this.waterRippleTimer <= 0) {
          this.waterRippleTimer = len > 0.15 ? 0.2 : 0.5;
          this.spawnRing(this.px, this.py, len > 0.15 ? 72 : 52, '#bae6fd', 0.46);
          if (len > 0.15) {
            this.spawnBurst(this.px, this.py, 4, '#e0f2fe', 6, 125, true);
            bleachAudio.play('swimStroke', 0.86 + Math.random() * 0.14);
          }
        }
      } else if (!inWaterGround && this.wetness > 0.08) {
        this.waterDripTimer -= dt;
        if (this.waterDripTimer <= 0) {
          this.waterDripTimer = 0.09 + (1 - this.wetness) * 0.22;
          this.particles.push({
            x: this.px + (Math.random() - 0.5) * 24,
            y: this.py + (Math.random() - 0.5) * 8,
            z: 22 + Math.random() * 34,
            vx: (Math.random() - 0.5) * 18,
            vy: (Math.random() - 0.5) * 10,
            vz: -40 - Math.random() * 45,
            size: 3.1,
            color: '#bae6fd',
            life: 0.34,
            maxLife: 0.34,
            glow: true,
          });
        }
        if (this.wetness > 0.28 && len > 0.15 && this.grounded) {
          this.wetStepTimer -= dt;
          if (this.wetStepTimer <= 0) {
            this.wetStepTimer = 0.26;
            this.spawnRing(this.px, this.py, 26, '#7dd3fc', 0.36);
          }
        }
      }

      if (len > 0.15 && this.grounded) {
        if (this.isMounted) {
          this.horseGait += dt * (this.isGalloping ? 19.5 : 12.2);
          this.hoofTimer -= dt;
          if (this.hoofTimer <= 0) {
            this.hoofTimer = this.isGalloping ? 0.19 : 0.31;
            bleachAudio.play(inWaterGround ? 'waterSplash' : 'hoofbeat', inWaterGround ? 1.25 : 1);
            this.particles.push({
              x: this.px - this.horseFacing * 20 + (Math.random() - 0.5) * 14,
              y: this.py + 5,
              z: 2,
              vx: -this.pvx * 0.18 + (Math.random() - 0.5) * 32,
              vy: -this.pvy * 0.14 + (Math.random() - 0.5) * 18,
              vz: 30 + Math.random() * 28,
              size: this.isGalloping ? 6.8 : 4.8,
              color: inWaterGround ? '#e0f2fe' : this.isGalloping ? '#fde68a' : 'rgba(226,232,240,0.8)',
              life: 0.36,
              maxLife: 0.36,
            });
          }
        } else if (!this.isSwimming) {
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
    }
    if (this.isMounted) {
      this.facing = this.horseFacing;
      this.horseX = this.px;
      this.horseY = this.py;
    }

    const stepX = this.pvx * dt;
    const stepY = this.pvy * dt;
    const subSteps = Math.max(1, Math.ceil(Math.hypot(stepX, stepY) / 18));
    for (let s = 0; s < subSteps; s++) {
      this.px = Math.max(-HALF_W + 180, Math.min(HALF_W - 180, this.px + stepX / subSteps));
      this.py = Math.max(-HALF_H + 180, Math.min(HALF_H - 180, this.py + stepY / subSteps));
      const res = this.resolveObstacles25D(this.px, this.py, this.pz, this.isMounted ? 26 : 18, this.pvx, this.pvy);
      this.px = res.x;
      this.py = res.y;
      this.pvx = res.vx;
      this.pvy = res.vy;
    }

    const radarMoveSpd = Math.hypot(this.pvx, this.pvy);
    const targetHeading = radarMoveSpd > 16 ? Math.atan2(this.pvy, this.pvx) : this.facing >= 0 ? 0 : Math.PI;
    let hDiff = targetHeading - this.radarHeading;
    while (hDiff > Math.PI) hDiff -= Math.PI * 2;
    while (hDiff < -Math.PI) hDiff += Math.PI * 2;
    this.radarHeading += hDiff * Math.min(1, dt * 14);

    const lastTrailPt = this.playerTrail[this.playerTrail.length - 1];
    if (!lastTrailPt || Math.hypot(this.px - lastTrailPt.x, this.py - lastTrailPt.y) >= 140) {
      this.playerTrail.push({ x: this.px, y: this.py });
      if (this.playerTrail.length > 26) this.playerTrail.shift();
    }

    // Mounted Warhorse acts as a lethal charging weapon — colliding with any enemy instantly kills it!
    if (this.isMounted && (Math.hypot(this.pvx, this.pvy) > 25 || this.isGalloping)) {
      const hitPad = this.isGalloping ? 22 : 10;
      const chestX = this.px + this.facing * 26;
      for (const h of this.hollows) {
        if (!h.alive) continue;
        if (this.pz > 78) continue;
        const rad = (h.kind === 'boss' ? 96 : h.kind === 'brute' ? 76 : 64) + hitPad;
        const dBody = Math.hypot(h.x - this.px, h.y - this.py);
        const dChest = Math.hypot(h.x - chestX, h.y - this.py);
        if (dBody < rad || dChest < rad) {
          const dx = h.x - this.px || this.facing;
          const dy = h.y - this.py;
          this.hitHollow(h, Math.max(h.maxHp * 4, 9999), dx, dy, true);
          this.spawnRing(h.x, h.y, h.kind === 'boss' ? 240 : 120, '#facc15', 0.45);
          this.spawnBurst(h.x, h.y, 24, '#fde047', 22, 300, true);
          this.camShake = Math.max(this.camShake, h.kind === 'boss' ? 14 : 9);
          if (this.horseTrampleToastCd <= 0) {
            this.horseTrampleToastCd = 1.1;
            this.toast(
              h.kind === 'boss' ? 'BOSS TRAMPLED!' : 'WARHORSE TRAMPLE!',
              'Enemy crushed instantly by your Warhorse!',
            );
          }
        }
      }
    }

    // Update trailing dynamic scarf ribbon physics
    if (this.scarfNodes.length > 0) {
      this.scarfNodes[0].x = this.px - this.facing * 8;
      this.scarfNodes[0].y = this.py - this.pz - 52 - (this.isMounted ? 28 : 0);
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
        if (!this.isInWater(this.px, this.py)) {
          this.spawnBurst(this.px, this.py, 2, '#e2e8f0', 9, 105);
          bleachAudio.play('land');
        }
      }
    }

    // ALWAYS look at enemies, danger, and objectives!
    this.updateAutoTarget();

    // Proximity collection for Treasure Chests / Ancient Shrines
    for (const t of this.treasures) {
      if (!t.opened && Math.hypot(t.x - this.px, t.y - this.py) < 72) {
        this.openTreasure(t);
      }
    }

    // Melee slash hit check
    const wep = WEAPONS_25D[this.weaponIndex];
    const wepMult = wep.dmgMult * (1 + (this.weaponLevel - 1) * 0.14);
    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      const reach = (this.bankaiActive ? 175 : 142) + wep.rangeBonus;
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
          const base = Math.round(((this.attackCombo === 2 ? 42 : 24) + (this.bankaiActive ? 20 : 0)) * mult * wepMult);
          const dmg = this.registerComboHit(base, isCrit);
          if (this.weaponIndex === 3) h.stunTimer = Math.max(h.stunTimer, 1.4);
          this.hitHollow(h, dmg, dx, dy, isCrit);
        }
      }
    }

    // Update Getsuga waves (also triggers Reiatsu Crystals & Treasures!)
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.life -= dt;
      for (const t of this.treasures) {
        if (!t.opened && Math.hypot(t.x - w.x, t.y - w.y) < 76) {
          this.openTreasure(t);
        }
      }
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
          const waveDmgBase = Math.round((w.bankai ? 95 : 64) * wepMult * (this.weaponIndex === 2 ? 0.85 : 1));
          const dmg = this.registerComboHit(waveDmgBase, w.bankai);
          if (w.chill) h.stunTimer = Math.max(h.stunTimer, 1.8);
          this.hitHollow(h, dmg, w.vx, w.vy, w.bankai);
        }
      }
      if (w.life <= 0) this.waves.splice(i, 1);
    }

    // Update Cero enemy orbs (blocked by solid houses, rocks, trees & pillars!)
    for (let i = this.ceroOrbs.length - 1; i >= 0; i--) {
      const c = this.ceroOrbs[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.life -= dt;
      if (this.hitsObstacle25D(c.x, c.y, c.radius)) {
        this.spawnBurst(c.x, c.y, 24, '#fb7185', 10, 150, true);
        this.ceroOrbs.splice(i, 1);
        continue;
      }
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
      const hRad = h.kind === 'boss' ? 34 : h.kind === 'brute' ? 22 : 16;
      const hRes = this.resolveObstacles25D(h.x + h.vx * dt, h.y + h.vy * dt, 0, hRad, h.vx, h.vy);
      h.x = hRes.x;
      h.y = hRes.y;
      h.vx = hRes.vx;
      h.vy = hRes.vy;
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

    // Subtle footstep dust / Reiatsu sparks while sprinting on dry land!
    const moveSpd = Math.hypot(this.pvx, this.pvy);
    if (this.grounded && !this.isSwimming && !this.isInWaterNow && moveSpd > 140) {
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

    // Smooth Zelda-style camera with threat look-ahead + interactive mouse pan/peek/zoom!
    if (!this.camDragging && moveSpd > 90) {
      const relax = Math.exp(-0.55 * dt);
      this.camDragX *= relax;
      this.camDragY *= relax;
    }
    const lookBiasX = Math.cos(this.lookAngle) * (this.lockKind === 'danger' || this.lockKind === 'enemy' ? 68 : 28);
    const lookBiasY = Math.sin(this.lookAngle) * (this.lockKind === 'danger' || this.lockKind === 'enemy' ? 50 : 20);
    const targetCamX = this.px + this.pvx * 0.12 + lookBiasX + this.camDragX + this.camCursorX;
    const targetCamY = this.py + this.pvy * 0.12 + lookBiasY + this.camDragY + this.camCursorY;
    const camLerp = 1 - Math.exp(-(this.camDragging ? 18 : 8) * dt);
    this.camX += (targetCamX - this.camX) * camLerp;
    this.camY += (targetCamY - this.camY) * camLerp;
    const targetZoom = (this.bankaiActive ? 1.07 : this.dangerAlert ? 0.96 : 1.0) * this.camUserZoom;
    this.camZoom += (targetZoom - this.camZoom) * 0.12;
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

    // 1. Distinct biome ground textures (dunes, flagstones, cracks, meadows!)
    const tileStep = 440;
    const tx0 = Math.floor(minX / tileStep) * tileStep;
    const ty0 = Math.floor(minY / tileStep) * tileStep;
    for (let x = tx0; x <= maxX; x += tileStep) {
      for (let y = ty0; y <= maxY; y += tileStep) {
        const hv = b25Hash(Math.round(x / tileStep), Math.round(y / tileStep), this.worldId + 3);
        ctx.fillStyle = hv > 0.5 ? T.groundA : T.groundB;
        ctx.fillRect(x, y, tileStep + 1, tileStep + 1);
        if (T.treeStyle === 'palm') {
          // Wind-sculpted desert dune arcs
          ctx.strokeStyle = T.meadowHighlight;
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x + 20, y + tileStep * 0.3);
          ctx.quadraticCurveTo(x + tileStep * 0.5, y + tileStep * 0.1 + hv * 90, x + tileStep - 20, y + tileStep * 0.45);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (T.treeStyle === 'crystal' || this.layoutArchetype === 'ring_boulevard') {
          // Architectural flagstone paving grid
          ctx.strokeStyle = T.roadEdge;
          ctx.globalAlpha = 0.16;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 12, y + 12, tileStep - 24, tileStep - 24);
          ctx.globalAlpha = 1;
        } else if (T.treeStyle === 'dead') {
          // Cracked volcanic / obsidian fissures
          ctx.strokeStyle = T.bossColor;
          ctx.globalAlpha = hv > 0.65 ? 0.22 : 0.1;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x + hv * 120, y + 40);
          ctx.lineTo(x + tileStep * 0.5, y + tileStep * 0.52);
          ctx.lineTo(x + tileStep * (0.4 + hv * 0.4), y + tileStep - 35);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (hv > 0.72) {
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

    // 2. Varied Road Topologies (radial, ring boulevard, twin corridor, grand avenue!)
    ctx.lineCap = 'round';
    const strokeRoads = (color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (const f of this.friends) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        if (this.layoutArchetype === 'grand_avenue' || this.layoutArchetype === 'twin_citadels') {
          ctx.lineTo(f.spec.x, 0);
          ctx.lineTo(f.spec.x, f.spec.y);
        } else if (this.layoutArchetype === 'radial_crossroads' || this.layoutArchetype === 'archipelago') {
          const midX = f.spec.x * 0.5 + (f.spec.y * 0.08);
          const midY = f.spec.y * 0.5 - (f.spec.x * 0.08);
          ctx.quadraticCurveTo(midX, midY, f.spec.x, f.spec.y);
        } else {
          ctx.lineTo(f.spec.x, f.spec.y);
        }
        ctx.stroke();
      }
      if (this.layoutArchetype === 'ring_boulevard') {
        ctx.beginPath();
        ctx.ellipse(0, 0, HALF_W * 0.62, HALF_H * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };
    strokeRoads(T.roadEdge, this.layoutArchetype === 'grand_avenue' ? 186 : 148);
    strokeRoads(T.road, this.layoutArchetype === 'grand_avenue' ? 146 : 114);

    // Distinct Crossroads Plaza geometry per topology!
    const drawPlaza = (color: string, sx: number, sy: number) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      if (this.layoutArchetype === 'grand_avenue' || this.layoutArchetype === 'twin_citadels') {
        // Stepped rectangular fortress courtyard
        ctx.roundRect(-sx, -sy, sx * 2, sy * 2, 42);
      } else if (this.layoutArchetype === 'ring_boulevard' || this.layoutArchetype === 'oasis_basin') {
        // Grand octagonal shrine plaza
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          const px = Math.cos(a) * sx;
          const py = Math.sin(a) * sy;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.ellipse(0, 0, sx, sy, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    drawPlaza(T.roadEdge, 580, 480);
    drawPlaza(T.road, 530, 435);
    // Decorative inner ring mosaic
    ctx.strokeStyle = `${T.accent}66`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 320, 260, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3a. Grand Winding River (Tomb Raider–style layered gorge waterway: swim or ride Warhorse across!)
    if (this.grandRiver) {
      const gr = this.grandRiver;
      const rSpanMargin = gr.amp1 + gr.amp2 + gr.halfWidth + 160;
      if (maxY >= gr.yBase - rSpanMargin && minY <= gr.yBase + rSpanMargin) {
        const xStart = Math.floor((minX - 280) / 140) * 140;
        const xEnd = Math.ceil((maxX + 280) / 140) * 140;
        const samples: { x: number; y: number }[] = [];
        for (let rx = xStart; rx <= xEnd; rx += 140) {
          samples.push({ x: rx, y: this.grandRiverYAt(rx) });
        }
        const traceRiverBand = (expand: number) => {
          ctx.beginPath();
          for (let i = 0; i < samples.length; i++) {
            const p = samples[i];
            if (i === 0) ctx.moveTo(p.x, p.y - (gr.halfWidth + expand));
            else ctx.lineTo(p.x, p.y - (gr.halfWidth + expand));
          }
          for (let i = samples.length - 1; i >= 0; i--) {
            const p = samples[i];
            ctx.lineTo(p.x, p.y + (gr.halfWidth + expand));
          }
          ctx.closePath();
        };

        // Layered gorge riverbanks: mossy earth lip -> wet slate shingle -> dark glossy waterline
        ctx.fillStyle = 'rgba(42, 60, 40, 0.56)';
        traceRiverBand(48);
        ctx.fill();
        ctx.fillStyle = 'rgba(84, 72, 58, 0.72)';
        traceRiverBand(24);
        ctx.fill();
        ctx.fillStyle = 'rgba(14, 24, 30, 0.58)';
        traceRiverBand(8);
        ctx.fill();

        // Shallow turquoise water body -> mid emerald-teal -> deep midnight-indigo channel
        ctx.fillStyle = T.water;
        traceRiverBand(0);
        ctx.fill();
        ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
        traceRiverBand(-gr.halfWidth * 0.08);
        ctx.fill();
        ctx.fillStyle = 'rgba(12, 74, 110, 0.36)';
        traceRiverBand(-gr.halfWidth * 0.28);
        ctx.fill();
        ctx.fillStyle = 'rgba(4, 22, 42, 0.44)';
        traceRiverBand(-gr.halfWidth * 0.56);
        ctx.fill();

        // Submerged riverbed pebbles visible through clear shallow margins
        const pebStart = Math.floor(xStart / 90) * 90;
        for (let px = pebStart; px <= xEnd; px += 90) {
          const h = Math.abs(Math.sin(px * 0.137 + 1.9));
          const side = Math.sin(px * 0.071) >= 0 ? 1 : -1;
          const py = this.grandRiverYAt(px) + side * gr.halfWidth * (0.64 + h * 0.28);
          ctx.fillStyle = h > 0.5 ? 'rgba(52, 78, 86, 0.52)' : 'rgba(78, 92, 84, 0.48)';
          ctx.beginPath();
          ctx.ellipse(px + h * 26, py, 10 + h * 11, 6 + h * 6, h * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Animated Tomb Raider underwater sun caustics lattice shimmering over the riverbed
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.28)';
        ctx.lineWidth = 2.2;
        for (let cLane = -1; cLane <= 1; cLane++) {
          const laneShift = cLane * gr.halfWidth * 0.48;
          ctx.beginPath();
          for (let i = 0; i < samples.length; i++) {
            const p = samples[i];
            const wob =
              Math.sin(p.x * 0.022 + this.elapsed * 2.1 + cLane * 1.9) * 14 +
              Math.cos(p.x * 0.041 - this.elapsed * 1.6) * 8;
            if (i === 0) ctx.moveTo(p.x, p.y + laneShift + wob);
            else ctx.lineTo(p.x, p.y + laneShift + wob);
          }
          ctx.stroke();
        }

        // Lapping whitewater shoreline foam along north & south banks
        ctx.lineCap = 'round';
        for (const sign of [-1, 1] as const) {
          ctx.strokeStyle = T.waterGlow;
          ctx.lineWidth = 4.2;
          ctx.globalAlpha = 0.62;
          ctx.beginPath();
          for (let x = xStart; x <= xEnd; x += 55) {
            const surf = Math.sin(x * 0.028 - this.elapsed * 2.5 + sign) * 3.8;
            const sy = this.grandRiverYAt(x) + sign * (gr.halfWidth - 6 + surf);
            if (x === xStart) ctx.moveTo(x, sy);
            else ctx.lineTo(x, sy);
          }
          ctx.stroke();

          ctx.strokeStyle = 'rgba(240, 249, 255, 0.55)';
          ctx.lineWidth = 1.8;
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          for (let x = xStart; x <= xEnd; x += 55) {
            const surf2 = Math.cos(x * 0.036 - this.elapsed * 3.1 - sign) * 4.5;
            const sy2 = this.grandRiverYAt(x) + sign * (gr.halfWidth - 15 + surf2);
            if (x === xStart) ctx.moveTo(x, sy2);
            else ctx.lineTo(x, sy2);
          }
          ctx.stroke();
        }

        // Sinuous downstream rapids ribbons & sparkling sun glints
        const flowOffsetA = (this.elapsed * 210) % 340;
        const flowOffsetB = (this.elapsed * 285) % 280;
        ctx.strokeStyle = '#e0f2fe';
        for (let lane = -2; lane <= 2; lane++) {
          const laneOff = lane * (gr.halfWidth * 0.32);
          ctx.lineWidth = lane === 0 ? 3.0 : 2.1;
          ctx.globalAlpha = 0.22 + (lane === 0 ? 0.16 : 0.04);
          const stepW = lane % 2 === 0 ? 340 : 280;
          const offT = lane % 2 === 0 ? flowOffsetA : flowOffsetB;
          for (let sx = xStart - stepW + offT; sx < xEnd; sx += stepW) {
            const sy0 = this.grandRiverYAt(sx) + laneOff;
            const sy1 = this.grandRiverYAt(sx + 125) + laneOff;
            ctx.beginPath();
            ctx.moveTo(sx, sy0);
            ctx.quadraticCurveTo(sx + 62, (sy0 + sy1) * 0.5 + Math.sin(this.elapsed * 3.4 + sx * 0.015) * 6, sx + 125, sy1);
            ctx.stroke();
          }
        }
        // Crisp sunlit diamond sparkles dancing across wave crests
        ctx.fillStyle = '#ffffff';
        for (let spx = pebStart; spx <= xEnd; spx += 130) {
          const phase = Math.sin(spx * 0.19 + this.elapsed * 4.4);
          if (phase < 0.25) continue;
          const spy = this.grandRiverYAt(spx) + Math.sin(spx * 0.07) * gr.halfWidth * 0.6;
          ctx.globalAlpha = (phase - 0.25) * 0.85;
          ctx.beginPath();
          ctx.ellipse(spx + ((this.elapsed * 95) % 130), spy, 7, 2.2, 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Wet mossy riverbank & edge shoal boulders with upstream whitewater foam collars + swaying reeds (keep central ford |x|<260 clear!)
        const rockStart = Math.floor(xStart / 210) * 210;
        for (let bx = rockStart; bx <= xEnd; bx += 210) {
          if (Math.abs(bx) < 260) continue;
          const seedA = Math.abs(Math.sin(bx * 0.093 + 0.7));
          const seedB = Math.abs(Math.cos(bx * 0.147));
          const side = Math.sin(bx * 0.043) >= 0 ? 1 : -1;
          const inEdgeWater = seedA > 0.58;
          const distRatio = inEdgeWater ? 0.74 + seedB * 0.16 : 1.03 + seedB * 0.14;
          const by = this.grandRiverYAt(bx) + side * gr.halfWidth * distRatio;
          const rx = 20 + seedA * 18;
          const ry = 13 + seedB * 11;

          // Waterline foam collar & downstream V-wake when sitting in river margin
          if (inEdgeWater) {
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.62)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(bx + 3, by, rx + 7 + Math.sin(this.elapsed * 4 + bx) * 2, ry + 5, 0, Math.PI * 0.4, Math.PI * 1.6);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bx + rx * 0.6, by - ry * 0.65);
            ctx.lineTo(bx + rx + 44, by - ry * 1.15);
            ctx.moveTo(bx + rx * 0.6, by + ry * 0.65);
            ctx.lineTo(bx + rx + 44, by + ry * 1.15);
            ctx.stroke();
          }

          // Wet dark slate rock base + mossy upper highlight
          ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.beginPath();
          ctx.ellipse(bx + 4, by + 5, rx + 3, ry + 2, 0.12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2b3a3e';
          ctx.beginPath();
          ctx.ellipse(bx, by, rx, ry, 0.12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#475e50';
          ctx.beginPath();
          ctx.ellipse(bx - rx * 0.12, by - ry * 0.2, rx * 0.66, ry * 0.56, 0.1, 0, Math.PI * 2);
          ctx.fill();

          // Swaying shoreline reed clump opposite boulder bank
          const reedSide = -side;
          const reedY = this.grandRiverYAt(bx + 70) + reedSide * (gr.halfWidth + 14);
          const sway = Math.sin(this.elapsed * 2.4 + bx * 0.02) * 5;
          ctx.strokeStyle = '#3f6212';
          ctx.lineWidth = 2.4;
          for (let rIdx = -2; rIdx <= 2; rIdx++) {
            ctx.beginPath();
            ctx.moveTo(bx + 70 + rIdx * 5, reedY + 4);
            ctx.quadraticCurveTo(bx + 70 + rIdx * 6 + sway * 0.5, reedY - 12, bx + 70 + rIdx * 8 + sway, reedY - 22 - (rIdx & 1) * 6);
            ctx.stroke();
          }
        }

        // Scenic south-bank wooden crossing dock & warning lantern (no bridge!)
        const dockX = 0;
        const dockY = this.grandRiverYAt(dockX) + gr.halfWidth + 24;
        if (dockX > minX - 240 && dockX < maxX + 240 && dockY > minY - 220 && dockY < maxY + 220) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(dockX - 68, dockY - 34, 136, 74);
          ctx.fillStyle = '#b45309';
          for (let pk = 0; pk < 5; pk++) {
            ctx.fillRect(dockX - 60 + pk * 25, dockY - 30, 20, 66);
          }
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(dockX - 58, dockY - 28, 7.5 + Math.sin(this.elapsed * 4) * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3b. Scenic ponds / lava / astral lakes with Tomb Raider depth gradient, caustics, shore rocks & bridges
    for (const p of this.ponds) {
      if (p.x + p.rx < minX - 200 || p.x - p.rx > maxX + 200 || p.y + p.ry < minY - 200 || p.y - p.ry > maxY + 200) continue;
      // Layered mossy/wet stone rim
      ctx.fillStyle = 'rgba(42, 60, 42, 0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx + 38, p.ry + 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(18, 28, 32, 0.46)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx + 14, p.ry + 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Radial shallow-to-deep water body
      ctx.fillStyle = T.water;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(6, 30, 52, 0.34)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx * 0.66, p.ry * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();

      // Submerged shore pebbles & animated concentric ripples
      for (let st = 0; st < 8; st++) {
        const ang = st * (Math.PI * 2 / 8) + 0.35;
        const sx = p.x + Math.cos(ang) * p.rx * 0.88;
        const sy = p.y + Math.sin(ang) * p.ry * 0.88;
        ctx.fillStyle = 'rgba(56, 78, 84, 0.56)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 12 + (st % 3) * 4, 8 + (st % 2) * 4, ang, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = T.waterGlow;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.46;
      for (let k = 0; k < 3; k++) {
        const phase = (this.elapsed * 0.42 + k * 0.33) % 1;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx * (0.26 + phase * 0.64), p.ry * (0.26 + phase * 0.64), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Sparkling sunlit water caustics shimmer
      ctx.fillStyle = '#ffffff';
      for (let cIdx = 0; cIdx < 8; cIdx++) {
        const sx = p.x + Math.sin(this.elapsed * 0.78 + cIdx * 1.9) * p.rx * 0.58;
        const sy = p.y + Math.cos(this.elapsed * 0.64 + cIdx * 2.4) * p.ry * 0.52;
        ctx.globalAlpha = 0.24 + 0.2 * Math.sin(this.elapsed * 3.6 + cIdx);
        ctx.beginPath();
        ctx.ellipse(sx, sy, 20 + (cIdx % 3) * 9, 4.8, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (p.bridge) {
        if (p.bridgeDir === 'horizontal') {
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(p.x - p.rx - 60, p.y - 105, p.rx * 2 + 120, 210);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(p.x - p.rx - 50, p.y - 92, p.rx * 2 + 100, 184);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(p.x - p.rx - 60, p.y - 112, p.rx * 2 + 120, 14);
          ctx.fillRect(p.x - p.rx - 60, p.y + 98, p.rx * 2 + 120, 14);
        } else {
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(p.x - 105, p.y - p.ry - 60, 210, p.ry * 2 + 120);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(p.x - 92, p.y - p.ry - 50, 184, p.ry * 2 + 100);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(p.x - 112, p.y - p.ry - 60, 14, p.ry * 2 + 120);
          ctx.fillRect(p.x + 98, p.y - p.ry - 60, 14, p.ry * 2 + 120);
        }
      }
      // Lakeside wooden pier, glowing lantern & moored wooden rowboat on shore!
      const pierX = p.x - p.rx - 22;
      const pierY = p.y + 82;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(pierX - 75, pierY - 22, 165, 44);
      ctx.fillStyle = '#b45309';
      for (let pk = 0; pk < 6; pk++) {
        ctx.fillRect(pierX - 70 + pk * 26, pierY - 18, 22, 36);
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(pierX + 76, pierY - 22, 7 + Math.sin(this.elapsed * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      const boatBob = Math.sin(this.elapsed * 2.3 + p.x * 0.01) * 4;
      ctx.save();
      ctx.translate(pierX + 125, pierY + 26 + boatBob);
      ctx.fillStyle = '#7c2d12';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 16, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-14, -7, 28, 5);
      ctx.restore();
    }

    // 3c. Live Interactive Water Surface Wakes, Bow Waves & Stroke Rings for Swimming Hero & Horse!
    const drawSurfaceWake = (wx: number, wy: number, vx: number, vy: number, isHorse: boolean, activePhase: number) => {
      if (wx < minX - 240 || wx > maxX + 240 || wy < minY - 220 || wy > maxY + 220) return;
      const spd = Math.hypot(vx, vy);
      const ang = spd > 22 ? Math.atan2(vy, vx) : (isHorse ? (this.horseFacing >= 0 ? 0 : Math.PI) : (this.facing >= 0 ? 0 : Math.PI));
      const scaleW = isHorse ? 1.48 : 1.0;

      ctx.save();
      ctx.translate(wx, wy);

      // Concentric expanding surface rings synced to swim strokes
      for (let r = 0; r < 4; r++) {
        const rp = (this.elapsed * (spd > 30 ? 1.25 : 0.65) + r * 0.25) % 1;
        ctx.strokeStyle = r % 2 === 0 ? 'rgba(224, 242, 254, 0.85)' : T.waterGlow;
        ctx.globalAlpha = (1 - rp) * (spd > 30 ? 0.72 : 0.45);
        ctx.lineWidth = (3.4 - rp * 2.1) * scaleW;
        ctx.beginPath();
        ctx.ellipse(0, 2, (20 + rp * 54) * scaleW, (8 + rp * 22) * scaleW, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Directional Kelvin V-wake + foaming bow wave crest + trailing turbulent current
      if (spd > 28) {
        ctx.rotate(ang);
        const tailLen = Math.min(185, 68 + spd * 0.16) * scaleW;
        const spread = (32 + Math.sin(activePhase) * 4) * scaleW;
        ctx.strokeStyle = 'rgba(240, 249, 255, 0.78)';
        ctx.lineWidth = 3.2 * scaleW;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.74;
        ctx.beginPath();
        ctx.moveTo(18 * scaleW, -6 * scaleW);
        ctx.quadraticCurveTo(-tailLen * 0.35, -spread * 0.55, -tailLen, -spread);
        ctx.moveTo(18 * scaleW, 6 * scaleW);
        ctx.quadraticCurveTo(-tailLen * 0.35, spread * 0.55, -tailLen, spread);
        ctx.stroke();

        // Inner lacy V-wake eddies
        ctx.strokeStyle = T.waterGlow;
        ctx.lineWidth = 1.8 * scaleW;
        ctx.globalAlpha = 0.48;
        ctx.beginPath();
        ctx.moveTo(8 * scaleW, 0);
        ctx.lineTo(-tailLen * 0.82, -spread * 0.52);
        ctx.moveTo(8 * scaleW, 0);
        ctx.lineTo(-tailLen * 0.82, spread * 0.52);
        ctx.stroke();

        // Foaming forward bow wave arc pushing ahead of chest / swimmer arms
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.4 * scaleW;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.arc(14 * scaleW, 0, 18 * scaleW, -0.82, 0.82);
        ctx.stroke();
      }
      ctx.restore();
    };
    if (this.isInWaterNow && this.pz < 14) {
      drawSurfaceWake(this.px, this.py, this.pvx, this.pvy, this.isMounted, this.isMounted ? this.horseGait : this.swimPhase);
    }
    if (!this.isMounted && this.isInWater(this.horseX, this.horseY)) {
      drawSurfaceWake(this.horseX, this.horseY, 0, 0, true, this.elapsed * 4.2);
    }

    // 4. Chunked wind-reactive prairie grass tufts, ferns, wildflowers & mossy fallen logs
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
        const { gust } = this.sampleWind(px, py);
        const bend = gust * 9.5 + Math.sin(this.elapsed * 4.4 + h1 * 12) * 2.4;

        // Occasional weathered mossy fallen log on forest floor
        if (h1 > 0.94 && h2 < 0.38) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate((h2 - 0.19) * 1.4);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.ellipse(2, 6, 36, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          const lGrad = ctx.createLinearGradient(0, -7, 0, 7);
          lGrad.addColorStop(0, '#6b4a33');
          lGrad.addColorStop(0.55, '#47301f');
          lGrad.addColorStop(1, '#2b1c12');
          ctx.fillStyle = lGrad;
          ctx.beginPath();
          ctx.roundRect(-34, -6, 68, 12, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(101,132,58,0.62)';
          ctx.beginPath();
          ctx.ellipse(-10, -4, 15, 4, 0, 0, Math.PI * 2);
          ctx.ellipse(14, -3, 10, 3.2, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        // Dense 5-blade fanning prairie grass tuft with warm sunlit gold tips
        ctx.strokeStyle = h2 > 0.52 ? T.meadowHighlight : '#a3b16c';
        ctx.lineWidth = 2.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px - 8, py + 1);
        ctx.quadraticCurveTo(px - 11 + bend * 0.4, py - 10, px - 16 + bend * 0.9, py - 15);
        ctx.moveTo(px - 4, py);
        ctx.quadraticCurveTo(px - 5 + bend * 0.52, py - 13, px - 7 + bend * 1.05, py - 19);
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + 2 + bend * 0.62, py - 15, px + 6 + bend * 1.25, py - 22);
        ctx.moveTo(px + 5, py);
        ctx.quadraticCurveTo(px + 8 + bend * 0.5, py - 12, px + 13 + bend, py - 17);
        ctx.moveTo(px + 9, py + 1);
        ctx.quadraticCurveTo(px + 13 + bend * 0.4, py - 8, px + 19 + bend * 0.85, py - 12);
        ctx.stroke();

        // Delicate nodding meadow wildflower clusters
        if (h1 > 0.72) {
          const fwX = px + 12 + bend * 0.45;
          const fwY = py - 8;
          ctx.fillStyle = h2 > 0.6 ? '#fef08a' : T.accentAlt;
          ctx.beginPath();
          ctx.arc(fwX, fwY, 3.0, 0, Math.PI * 2);
          ctx.arc(fwX - 8, fwY + 6, 2.3, 0, Math.PI * 2);
          ctx.arc(fwX + 6, fwY + 5, 2.1, 0, Math.PI * 2);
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

    // 5b. Ancient Stone Maze floor sanctuaries & golden center beacons
    for (const [mx, my] of this.mazeCenters) {
      if (mx < minX - 700 || mx > maxX + 700 || my < minY - 700 || my > maxY + 700) continue;
      ctx.save();
      ctx.translate(mx, my);
      ctx.fillStyle = 'rgba(28, 25, 23, 0.34)';
      ctx.fillRect(-560, -560, 1120, 1120);
      const beaconGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 130);
      beaconGrad.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
      beaconGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = beaconGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 74 + Math.sin(this.elapsed * 3) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5c. Subtle hairline ground aura under nearby essential non-skippable targets
    if (this.phase === 'PLAYING' && !this.activeDialogue) {
      const drawSoftAura = (ax: number, ay: number, r: number, col: string) => {
        if (ax < minX - 180 || ax > maxX + 180 || ay < minY - 180 || ay > maxY + 180) return;
        const dist = Math.hypot(ax - this.px, ay - this.py);
        if (dist > 680) return;
        const alpha = Math.max(0.08, Math.min(0.42, (1 - dist / 680) * 0.48));
        const pulseR = r + Math.sin(this.elapsed * 1.9) * 8;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.strokeStyle = col;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, pulseR, pulseR * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };
      for (const p of this.pillars) {
        if (!p.lit && p.friendId) drawSoftAura(p.x, p.y, 58, '#38bdf8');
      }
      for (const f of this.friends) {
        if (!f.rescued) drawSoftAura(f.spec.x, f.spec.y, 76, '#fbbf24');
      }
      for (const inf of this.informants) {
        if (!inf.talked) drawSoftAura(inf.x, inf.y, 54, '#fcd34d');
      }
      if (this.friends.every((f) => f.rescued)) {
        drawSoftAura(this.portalX, this.portalY, 92, '#c084fc');
      }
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

    // Chunked procedural trees (diversified & wind-animated), lanterns, rocks
    const pcx0 = Math.floor(minX / PROP_CELL);
    const pcx1 = Math.ceil(maxX / PROP_CELL);
    const pcy0 = Math.floor(minY / PROP_CELL);
    const pcy1 = Math.ceil(maxY / PROP_CELL);
    for (let cx = pcx0; cx <= pcx1; cx++) {
      for (let cy = pcy0; cy <= pcy1; cy++) {
        const prop = this.getCellProp(cx, cy);
        if (!prop) continue;
        list.push({
          y: prop.y,
          draw: (c) => {
            if (prop.kind === 'lantern') this.drawLantern(c, prop.x, prop.y, prop.sc);
            else if (prop.kind === 'rock') this.drawRock(c, prop.x, prop.y, prop.sc);
            else this.drawTree(c, prop.x, prop.y, prop.sc, T, prop.species, prop.seed);
          },
        });
      }
    }

    // Solid Japanese village houses, teahouses & cottages
    for (const hs of this.houses) {
      if (hs.x < minX - 240 || hs.x > maxX + 240 || hs.y < minY - 260 || hs.y > maxY + 240) continue;
      list.push({ y: hs.y, draw: (c) => this.drawHouse25D(c, hs, T) });
    }

    // Solid Ancient Stone Maze Walls (Y-sorted for proper depth occlusion)
    for (const mw of this.mazeWalls) {
      if (mw.x < minX - mw.w - 60 || mw.x > maxX + mw.w + 60 || mw.y < minY - mw.d - mw.h - 40 || mw.y > maxY + mw.d + 60) continue;
      list.push({ y: mw.y + mw.d, draw: (c) => this.drawMazeWall25D(c, mw) });
    }

    // World-themed architectural landmarks framing crossroads & sanctuaries!
    for (const lm of this.landmarkProps) {
      if (lm.x < minX - 240 || lm.x > maxX + 240 || lm.y < minY - 260 || lm.y > maxY + 240) continue;
      list.push({ y: lm.y, draw: (c) => this.drawLandmarkProp(c, lm.x, lm.y, lm.kind, lm.sc, T) });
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

    // Treasure Chests & Ancient Lore Shrines
    for (const tr of this.treasures) {
      if (tr.x < minX - 100 || tr.x > maxX + 100 || tr.y < minY - 120 || tr.y > maxY + 100) continue;
      list.push({ y: tr.y, draw: (c) => this.drawTreasure25D(c, tr) });
    }

    // Trapped & Rescued Friends
    for (const f of this.friends) {
      if (f.spec.x < minX - 200 || f.spec.x > maxX + 200 || f.spec.y < minY - 260 || f.spec.y > maxY + 200) continue;
      list.push({ y: f.spec.y, draw: (c) => this.drawFriend(c, f) });
    }

    // Story Chapter Informant NPCs
    for (const inf of this.informants) {
      if (inf.x < minX - 200 || inf.x > maxX + 200 || inf.y < minY - 260 || inf.y > maxY + 200) continue;
      list.push({ y: inf.y, draw: (c) => this.drawInformant25D(c, inf) });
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

    // Loyal parked Warhorse when dismounted
    if (!this.isMounted) {
      list.push({ y: this.horseY, draw: (c) => this.drawHorse25D(c, this.horseX, this.horseY, 0, this.horseFacing, false) });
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
      const col = wv.bankai ? '#ef4444' : wv.waveColor ?? '#38bdf8';
      // Outer additive Reiatsu bloom
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42 * lifeRatio;
      ctx.strokeStyle = col;
      ctx.lineWidth = wv.bankai ? 26 : 20;
      ctx.beginPath();
      ctx.arc(-4, 0, rad, -1.24, 1.24);
      ctx.stroke();
      // Trailing energy wisp ribbon
      ctx.globalAlpha = 0.5 * lifeRatio;
      ctx.strokeStyle = wv.bankai ? '#f97316' : col;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(-22, 0, rad * 0.88, -1.0, 1.0);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      // Core crescent blade
      ctx.fillStyle = wv.bankai ? '#09090b' : col;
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

    // 16. Volumetric Crepuscular God Rays + Rayleigh Atmospheric Horizon Glow!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rayOriginX = w * 0.82;
    const rayOriginY = -h * 0.14;
    for (let i = 0; i < 6; i++) {
      const baseAng = 1.95 + i * 0.17 + Math.sin(this.elapsed * 0.25 + i * 1.4) * 0.025;
      const spread = 0.045 + (i % 2) * 0.025;
      const rayLen = Math.hypot(w, h) * 1.25;
      const rGrad = ctx.createLinearGradient(
        rayOriginX,
        rayOriginY,
        rayOriginX + Math.cos(baseAng) * rayLen,
        rayOriginY + Math.sin(baseAng) * rayLen,
      );
      rGrad.addColorStop(0, this.bankaiActive ? 'rgba(248,113,113,0.2)' : 'rgba(255,246,204,0.2)');
      rGrad.addColorStop(0.55, this.bankaiActive ? 'rgba(239,68,68,0.06)' : 'rgba(253,224,71,0.06)');
      rGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(rayOriginX, rayOriginY);
      ctx.lineTo(rayOriginX + Math.cos(baseAng - spread) * rayLen, rayOriginY + Math.sin(baseAng - spread) * rayLen);
      ctx.lineTo(rayOriginX + Math.cos(baseAng + spread) * rayLen, rayOriginY + Math.sin(baseAng + spread) * rayLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Rayleigh atmospheric horizon scattering gradient
    const sky = ctx.createRadialGradient(w * 0.72, h * 0.06, 40, w * 0.5, h * 0.52, Math.max(w, h) * 0.85);
    sky.addColorStop(0, this.bankaiActive ? 'rgba(220,38,38,0.18)' : T.skyGlow);
    sky.addColorStop(0.45, 'rgba(125,211,252,0.05)');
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
      } else if (T.weather === 'sakura' || T.weather === 'leaves') {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = T.weatherColor;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(-d.size * 1.25, 0);
        ctx.quadraticCurveTo(0, -d.size * 0.9, d.size * 1.3, 0);
        ctx.quadraticCurveTo(0, d.size * 0.9, -d.size * 1.25, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-d.size * 0.9, 0);
        ctx.lineTo(d.size * 0.9, 0);
        ctx.stroke();
        ctx.restore();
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
    // Sweeping diagonal golden-hour god-ray light shafts for RDR2 frontier atmosphere
    ctx.save();
    for (let gi = 0; gi < 3; gi++) {
      const gx = ((gi * 0.42 + Math.sin(this.elapsed * 0.08 + gi * 1.7) * 0.06) * w);
      const beamW = 140 + gi * 45;
      const gRay = ctx.createLinearGradient(gx - 90, 0, gx + 180, h);
      gRay.addColorStop(0, 'rgba(255, 240, 198, 0.075)');
      gRay.addColorStop(0.55, 'rgba(255, 232, 172, 0.032)');
      gRay.addColorStop(1, 'rgba(255, 232, 172, 0)');
      ctx.fillStyle = gRay;
      ctx.beginPath();
      ctx.moveTo(gx - beamW * 0.5, 0);
      ctx.lineTo(gx + beamW * 0.5, 0);
      ctx.lineTo(gx + beamW * 1.4, h);
      ctx.lineTo(gx + beamW * 0.05, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Faint sweeping translucent wind-breeze ribbons gliding across the viewport
    ctx.strokeStyle = T.weather === 'sakura' ? 'rgba(255,241,242,0.18)' : 'rgba(226,232,240,0.14)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let wi = 0; wi < 4; wi++) {
      const wy = ((wi * 197 + 90) % Math.max(260, h - 120)) + Math.sin(this.elapsed * 0.9 + wi) * 24;
      const wx = w + 180 - ((this.elapsed * (150 + wi * 28) + wi * 380) % (w + 460));
      const len = 110 + (wi % 2) * 55;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.bezierCurveTo(wx + len * 0.35, wy - 14, wx + len * 0.7, wy + 12, wx + len, wy - 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMazeWall25D(
    ctx: CanvasRenderingContext2D,
    mw: { x: number; y: number; w: number; d: number; h: number },
  ) {
    const left = mw.x - mw.w;
    const width = mw.w * 2;
    const frontY = mw.y + mw.d;
    const depth = mw.d * 2;
    const topY = mw.y - mw.d - mw.h;

    ctx.save();
    // Contact shadow along the ground base
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(left + 6, frontY - 4, width, 16);

    // Front vertical carved stone facade
    const faceGrad = ctx.createLinearGradient(0, frontY - mw.h, 0, frontY);
    faceGrad.addColorStop(0, '#57534e');
    faceGrad.addColorStop(0.55, '#44403c');
    faceGrad.addColorStop(1, '#292524');
    ctx.fillStyle = faceGrad;
    ctx.fillRect(left, frontY - mw.h, width, mw.h);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2;
    ctx.strokeRect(left, frontY - mw.h, width, mw.h);

    // Subtle ashlar stone course lines
    ctx.strokeStyle = 'rgba(28,25,23,0.48)';
    ctx.lineWidth = 1.5;
    for (let cy = frontY - mw.h + 24; cy < frontY - 10; cy += 24) {
      ctx.beginPath();
      ctx.moveTo(left, cy);
      ctx.lineTo(left + width, cy);
      ctx.stroke();
    }

    // Upper stone capstone surface with warm highlight rim
    ctx.fillStyle = '#78716c';
    ctx.fillRect(left - 2, topY, width + 4, depth);
    ctx.strokeStyle = '#a8a29e';
    ctx.lineWidth = 2;
    ctx.strokeRect(left - 2, topY, width + 4, depth);
    ctx.restore();
  }

  private drawHouse25D(ctx: CanvasRenderingContext2D, hs: HouseSpec, T: B25WorldTheme) {
    const { x, y, w, d, h, kind, roofColor, wallColor, trimColor } = hs;
    ctx.save();
    ctx.translate(x, y);

    // Soft grounded shadow under entire house footprint
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(8, 8, w + 28, d + 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone foundation plinth
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-w - 6, -16, (w + 6) * 2, 24);
    ctx.strokeRect(-w - 6, -16, (w + 6) * 2, 24);

    // Main timber & plaster walls
    const wallH = h * 0.56;
    const wallTop = -14 - wallH;
    const wallGrad = ctx.createLinearGradient(-w, wallTop, w, -14);
    wallGrad.addColorStop(0, wallColor);
    wallGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(-w, wallTop, w * 2, wallH);
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(-w, wallTop, w * 2, wallH);

    // Timber columns & horizontal crossbeam
    ctx.fillStyle = trimColor;
    for (const px of [-w, -w * 0.36, w * 0.36, w - 7]) {
      ctx.fillRect(px, wallTop, 7, wallH);
    }
    ctx.fillRect(-w, wallTop + wallH * 0.36, w * 2, 5);

    // Glowing Shoji lattice doorway & warm windows
    ctx.fillStyle = '#fef08a';
    const doorW = kind === 'teahouse' ? 34 : 26;
    const doorH = wallH * 0.62;
    ctx.fillRect(-doorW * 0.5, -14 - doorH, doorW, doorH);
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(-doorW * 0.5, -14 - doorH, doorW, doorH);
    ctx.beginPath();
    ctx.moveTo(0, -14 - doorH);
    ctx.lineTo(0, -14);
    ctx.stroke();

    // Flanking glowing paper windows
    for (const wx of [-w * 0.68, w * 0.68]) {
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(wx - 15, wallTop + 14, 30, 22);
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(wx - 15, wallTop + 14, 30, 22);
      ctx.beginPath();
      ctx.moveTo(wx, wallTop + 14);
      ctx.lineTo(wx, wallTop + 36);
      ctx.moveTo(wx - 15, wallTop + 25);
      ctx.lineTo(wx + 15, wallTop + 25);
      ctx.stroke();
    }

    // Teahouse Noren entrance banner
    if (kind === 'teahouse') {
      ctx.fillStyle = T.accent;
      ctx.fillRect(-20, -14 - doorH - 2, 40, 12);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-20, -14 - doorH - 2, 40, 12);
    }

    // Curved kawara tiled roof + secondary tier for teahouses
    const drawRoof = (rw: number, yBot: number, yPeak: number) => {
      const rGrad = ctx.createLinearGradient(0, yPeak, 0, yBot);
      rGrad.addColorStop(0, roofColor);
      rGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-rw, yBot);
      ctx.quadraticCurveTo(-rw * 0.45, (yBot + yPeak) * 0.54, 0, yPeak);
      ctx.quadraticCurveTo(rw * 0.45, (yBot + yPeak) * 0.54, rw, yBot);
      ctx.quadraticCurveTo(0, yBot + 8, -rw, yBot);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden/wood roof ridge ornament
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-rw * 0.42, yPeak - 4, rw * 0.84, 6);
    };

    drawRoof(w + 26, wallTop + 6, -h);
    if (kind === 'teahouse') {
      drawRoof(w * 0.68, -h + 18, -h - 32);
    }

    // Swaying porch paper lantern reacting gently to wind
    const { gust } = this.sampleWind(x, y);
    const lx = w * 0.54 + gust * 4;
    const ly = wallTop + 20;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w * 0.54, wallTop + 6);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 6, 5.5, 7.5, gust * 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    sc: number,
    T: B25WorldTheme,
    species: B25RichTreeSpecies = 'sakura',
    seed = 0.5,
  ) {
    ctx.save();
    ctx.translate(x, y);

    const wind = this.sampleWind(x, y);
    const phase = seed * 6.283;
    const flexFactor =
      species === 'crystal'
        ? 0.0
        : species === 'bamboo'
          ? 1.65
          : species === 'palm'
            ? 1.38
            : species === 'willow' || species === 'birch'
              ? 1.15
              : species === 'dead'
                ? 0.34
                : species === 'pine' || species === 'snowpine' || species === 'cypress'
                  ? 0.68
                  : 0.95;

    // Smooth non-jerky layered elastic harmonic wave synced with travelling valley wind
    const slowHarm = Math.sin(this.elapsed * 0.88 + phase) * 0.32 + Math.sin(this.elapsed * 1.62 + phase * 1.4) * 0.18;
    const windCurve = (wind.gust * 0.78 + slowHarm) * flexFactor;
    const flutter =
      Math.sin(this.elapsed * 2.7 + phase) * 2.4 +
      Math.sin(this.elapsed * 4.3 + phase * 1.9) * 0.95 +
      wind.gust * 5.6;

    // True quadratic bend offset along trunk height (root stays 100% locked to soil at h = 0!)
    const bendX = (h: number) => {
      const t = Math.max(0, Math.min(1.4, h / 100));
      return windCurve * 12.5 * t * t * sc;
    };

    // Grounded soft ambient occlusion shadow drifting smoothly with the swaying canopy
    const shOffX = 8 * sc + bendX(85) * 0.52;
    const shGrad = ctx.createRadialGradient(shOffX, 6 * sc, 5 * sc, shOffX * 0.85, 6 * sc, 58 * sc);
    shGrad.addColorStop(0, 'rgba(0,0,0,0.36)');
    shGrad.addColorStop(0.62, 'rgba(0,0,0,0.16)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(shOffX * 0.78, 6 * sc, 58 * sc, 19 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Helper: Flared buttressed bark trunk bending smoothly along a quadratic wind curve!
    const drawBarkTrunk = (
      wBase: number,
      wTop: number,
      height: number,
      tiltX = 0,
      barkMain = T.trunk,
      barkLight = '#9c6e4b',
      barkDark = '#21130c',
    ) => {
      const topBX = tiltX + bendX(height);
      const midBX = tiltX * 0.38 + bendX(height * 0.45);
      // Splayed root buttresses gripping the soil firmly
      ctx.fillStyle = barkDark;
      for (const rs of [-1, -0.48, 0.48, 1]) {
        ctx.beginPath();
        ctx.moveTo(rs * wBase * 0.3, -12 * sc);
        ctx.quadraticCurveTo(rs * wBase * 0.64, -1 * sc, rs * wBase * 1.08, 6 * sc);
        ctx.lineTo(rs * wBase * 0.58, 7.5 * sc);
        ctx.quadraticCurveTo(rs * wBase * 0.25, 0, rs * wBase * 0.14, -8 * sc);
        ctx.closePath();
        ctx.fill();
      }
      const grad = ctx.createLinearGradient(-wBase * 0.65, 0, wBase * 0.65 + topBX * 0.4, 0);
      grad.addColorStop(0, barkLight);
      grad.addColorStop(0.28, barkMain);
      grad.addColorStop(0.84, barkDark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-wBase * 0.8, 5 * sc);
      ctx.quadraticCurveTo(-wBase * 0.36 + midBX, -height * 0.4, -wTop * 0.5 + topBX, -height);
      ctx.lineTo(wTop * 0.5 + topBX, -height);
      ctx.quadraticCurveTo(wBase * 0.36 + midBX, -height * 0.4, wBase * 0.84, 5 * sc);
      ctx.closePath();
      ctx.fill();
      // Organic furrowed bark striations curving seamlessly with the trunk
      ctx.strokeStyle = 'rgba(18,10,6,0.44)';
      ctx.lineWidth = Math.max(1, 1.3 * sc);
      for (const frac of [-0.3, -0.08, 0.14, 0.34]) {
        ctx.beginPath();
        ctx.moveTo(wBase * frac * 0.92, 3 * sc);
        ctx.quadraticCurveTo(
          wBase * frac * 0.45 + midBX,
          -height * 0.48,
          wTop * frac * 0.78 + topBX,
          -height + 8 * sc,
        );
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(38,68,32,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 3 * sc, wBase * 0.8, 7 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // Helper: Natural forked wooden primary boughs + delicate phase-lagged secondary twiglets
    const drawForkedLimbs = (startY: number, spread: number, barkCol: string, swayExtra: number) => {
      const originX = bendX(startY);
      ctx.strokeStyle = barkCol;
      ctx.lineCap = 'round';
      const boughDefs: [number, number, number][] = [
        [-spread * 0.96, startY + 26, -0.25],
        [spread * 0.96, startY + 24, 0.25],
        [-spread * 0.42, startY + 42, -0.1],
        [spread * 0.44, startY + 40, 0.12],
      ];
      for (let bi = 0; bi < boughDefs.length; bi++) {
        const [ex, endH, bend] = boughDefs[bi];
        const lag = Math.sin(this.elapsed * 2.05 + phase + bi * 1.15) * 2.8 * sc;
        const tipX = ex * sc + bendX(endH) + swayExtra * 0.6 + lag;
        const tipY = -endH * sc + Math.cos(this.elapsed * 1.7 + phase + bi) * 1.6 * sc;
        const midX = originX + (tipX - originX) * 0.46;
        const midY = -startY * sc + (tipY + startY * sc) * 0.42 + bend * 10 * sc;
        ctx.lineWidth = 5.4 * sc;
        ctx.beginPath();
        ctx.moveTo(originX, -startY * sc);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();

        // Fine forked secondary twig branching smoothly upward from mid-bough
        const twigX = tipX + (bi % 2 === 0 ? -9 : 9) * sc + lag * 0.55;
        const twigY = tipY - 11 * sc;
        ctx.lineWidth = 2.6 * sc;
        ctx.beginPath();
        ctx.moveTo(midX, midY);
        ctx.quadraticCurveTo((midX + twigX) * 0.5, midY - 6 * sc, twigX, twigY);
        ctx.stroke();
      }
    };

    // Helper: Lush organic scalloped botanical leaf cluster with silky wave-rippling blades & midrib sheen
    const drawLeafCluster = (
      cx: number,
      cy: number,
      r: number,
      colLight: string,
      colMid: string,
      colDark: string,
      idx: number,
      isBlossom = false,
    ) => {
      const hAbs = -cy;
      const anchorBX = bendX(hAbs);
      const leafLag =
        (flutter * (0.58 + (idx % 3) * 0.16) +
          Math.sin(this.elapsed * 2.4 + phase + idx * 1.1) * 2.8) *
        sc;
      const leafLift = (wind.lift * 2.4 + Math.cos(this.elapsed * 2.1 + phase + idx * 0.9) * 1.2) * sc;
      const gx = cx * sc + anchorBX + leafLag;
      const gy = cy * sc + leafLift;
      const rad = r * sc;

      // Deep shaded inner core mass
      ctx.fillStyle = colDark;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + phase * 0.3;
        const rr = rad * (0.84 + Math.sin(k * 2.7 + idx) * 0.17);
        const px = gx + Math.cos(a) * rr * 1.1;
        const py = gy + Math.sin(a) * rr * 0.86 + 3 * sc;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Overlapping fanning botanical leaf blades rippling smoothly like wind waves
      const leafCount = 15;
      for (let k = 0; k < leafCount; k++) {
        const wavePh = this.elapsed * 3.1 + phase + k * 0.55 + idx * 0.9;
        const a = (k / leafCount) * Math.PI * 2 + idx * 0.45 + Math.sin(wavePh) * 0.085;
        const dist = rad * (0.3 + (k % 3) * 0.25);
        const lx = gx + Math.cos(a) * dist * 1.09 + Math.sin(wavePh) * 1.3 * sc;
        const ly = gy + Math.sin(a) * dist * 0.82 + Math.cos(wavePh * 0.85) * 0.7 * sc;
        const topBias = -Math.sin(a) + Math.max(0, wind.swell) * 0.22;
        const fill = topBias > 0.36 ? colLight : topBias > -0.24 ? colMid : colDark;
        const lw = (9.6 + (k % 3) * 3.0) * sc;
        const lh = (5.0 + (k % 2) * 1.7) * sc;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(a + Math.sin(wavePh * 1.08) * 0.16 + wind.gust * 0.12);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(-lw, 0);
        ctx.quadraticCurveTo(0, -lh * 1.52, lw * 1.06, 0);
        ctx.quadraticCurveTo(0, lh * 1.52, -lw, 0);
        ctx.fill();
        if (topBias > 0.22) {
          ctx.strokeStyle = isBlossom ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,235,0.22)';
          ctx.lineWidth = Math.max(0.6, 0.85 * sc);
          ctx.beginPath();
          ctx.moveTo(-lw * 0.72, 0);
          ctx.lineTo(lw * 0.78, 0);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sunlit rim highlight sprigs & delicate sakura 5-petal sparkle accents
      ctx.fillStyle = colLight;
      for (let s = 0; s < 6; s++) {
        const a = -Math.PI * 0.94 + (s / 5) * Math.PI * 0.82;
        const sp = this.elapsed * 3.4 + phase + s * 1.2 + idx;
        const sx = gx + Math.cos(a) * rad * 0.74 + Math.sin(sp) * 1.4 * sc;
        const sy = gy + Math.sin(a) * rad * 0.58 + Math.cos(sp) * 0.8 * sc;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + Math.sin(sp) * 0.18);
        ctx.beginPath();
        ctx.ellipse(0, 0, (isBlossom ? 5.2 : 7.6) * sc, (isBlossom ? 4.4 : 3.6) * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        if (isBlossom && s % 2 === 0) {
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(0, 0, 1.3 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = colLight;
        }
        ctx.restore();
      }
    };

    if (species === 'crystal') {
      const grad = ctx.createLinearGradient(-26 * sc, -90 * sc, 26 * sc, 0);
      grad.addColorStop(0, '#e0f2fe');
      grad.addColorStop(0.45, T.foliageA);
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -118 * sc);
      ctx.lineTo(24 * sc, -30 * sc);
      ctx.lineTo(12 * sc, 6 * sc);
      ctx.lineTo(-14 * sc, 6 * sc);
      ctx.lineTo(-26 * sc, -30 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.moveTo(0, -118 * sc);
      ctx.lineTo(6 * sc, -26 * sc);
      ctx.lineTo(-14 * sc, -32 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = T.foliageB;
      ctx.beginPath();
      ctx.moveTo(28 * sc, -66 * sc);
      ctx.lineTo(38 * sc, -14 * sc);
      ctx.lineTo(16 * sc, 4 * sc);
      ctx.lineTo(12 * sc, -26 * sc);
      ctx.closePath();
      ctx.fill();
    } else if (species === 'bamboo') {
      const stalks: [number, number][] = [[-14, 0.92], [0, 1.12], [14, 0.88]];
      for (let idx = 0; idx < stalks.length; idx++) {
        const [ox, hScale] = stalks[idx];
        const hTot = 118 * sc * hScale;
        const tipBend = bendX(118 * hScale) + (flutter * 0.85 + Math.sin(this.elapsed * 2.5 + phase + idx) * 4.2) * sc;
        const g = ctx.createLinearGradient((ox - 4) * sc, 0, (ox + 4) * sc, 0);
        g.addColorStop(0, '#a3e635');
        g.addColorStop(0.5, '#15803d');
        g.addColorStop(1, '#14532d');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo((ox - 3.8) * sc, 2 * sc);
        ctx.quadraticCurveTo(ox * sc + tipBend * 0.32, -hTot * 0.5, ox * sc + tipBend - 2.8 * sc, -hTot);
        ctx.lineTo(ox * sc + tipBend + 2.8 * sc, -hTot);
        ctx.quadraticCurveTo((ox + 4) * sc + tipBend * 0.32, -hTot * 0.5, (ox + 3.8) * sc, 2 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(254,249,195,0.68)';
        ctx.lineWidth = 2 * sc;
        for (let ny = 18; ny < 108; ny += 19) {
          const frac = ny / 118;
          const bx = ox * sc + tipBend * frac * frac;
          const by = -ny * sc * hScale;
          ctx.beginPath();
          ctx.moveTo(bx - 4.2 * sc, by);
          ctx.lineTo(bx + 4.2 * sc, by);
          ctx.stroke();
        }
        // Fluttering pointed lance-shaped bamboo leaf plumes at two heights!
        for (const hFrac of [0.76, 0.94]) {
          const fanBaseX = ox * sc + tipBend * hFrac * hFrac;
          const fanBaseY = -hTot * hFrac;
          const leavesHere = hFrac > 0.85 ? 8 : 5;
          for (let lf = 0; lf < leavesHere; lf++) {
            const la =
              -Math.PI +
              0.22 +
              (lf / Math.max(1, leavesHere - 1)) * (Math.PI - 0.44) +
              Math.sin(this.elapsed * 3.8 + phase + idx + lf * 0.7) * 0.14 +
              wind.gust * 0.14;
            ctx.save();
            ctx.translate(fanBaseX, fanBaseY + (lf % 2) * 5 * sc);
            ctx.rotate(la);
            ctx.fillStyle = lf % 3 === 0 ? '#6ee7b7' : lf % 2 === 0 ? '#10b981' : '#059669';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(15 * sc, -4.4 * sc, 30 * sc, 0);
            ctx.quadraticCurveTo(15 * sc, 4.4 * sc, 0, 0);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    } else if (species === 'dead') {
      drawBarkTrunk(24 * sc, 8 * sc, 88 * sc, 2 * sc, '#3f3834', '#57534e', '#1c1917');
      ctx.strokeStyle = '#3f3834';
      ctx.lineWidth = 6 * sc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bendX(48), -48 * sc);
      ctx.quadraticCurveTo(-18 * sc + bendX(62), -62 * sc, -36 * sc + bendX(84), -84 * sc);
      ctx.moveTo(-18 * sc + bendX(64), -64 * sc);
      ctx.lineTo(-14 * sc + bendX(92), -92 * sc);
      ctx.moveTo(bendX(58), -58 * sc);
      ctx.quadraticCurveTo(16 * sc + bendX(70), -70 * sc, 32 * sc + bendX(96), -96 * sc);
      ctx.moveTo(14 * sc + bendX(74), -74 * sc);
      ctx.lineTo(24 * sc + bendX(102), -102 * sc);
      ctx.stroke();
    } else if (species === 'cypress') {
      drawBarkTrunk(16 * sc, 8 * sc, 46 * sc);
      for (let tier = 0; tier < 6; tier++) {
        const wTier = (27 - tier * 3.4) * sc;
        const hBot = 22 + tier * 17;
        const hTop = 52 + tier * 19;
        const bxBot = bendX(hBot);
        const bxTop = bendX(hTop) + flutter * (0.24 + tier * 0.22) * sc;
        const cGrad = ctx.createLinearGradient(-wTier + bxTop, -hTop * sc, wTier + bxBot, -hBot * sc);
        cGrad.addColorStop(0, T.foliageB);
        cGrad.addColorStop(0.5, '#15803d');
        cGrad.addColorStop(1, '#052e16');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.moveTo(bxTop, -hTop * sc);
        ctx.quadraticCurveTo(wTier * 1.05 + bxBot * 0.6 + bxTop * 0.4, (-(hTop + hBot) * 0.58) * sc, wTier * 0.92 + bxBot, -hBot * sc);
        ctx.lineTo(wTier * 0.36 + bxBot, -hBot * sc + 4 * sc);
        ctx.lineTo(bxBot, -hBot * sc + 1 * sc);
        ctx.lineTo(-wTier * 0.36 + bxBot, -hBot * sc + 4 * sc);
        ctx.lineTo(-wTier * 0.92 + bxBot, -hBot * sc);
        ctx.quadraticCurveTo(-wTier * 1.05 + bxBot * 0.6 + bxTop * 0.4, (-(hTop + hBot) * 0.58) * sc, bxTop, -hTop * sc);
        ctx.closePath();
        ctx.fill();
      }
    } else if (species === 'pine' || species === 'snowpine') {
      drawBarkTrunk(21 * sc, 9 * sc, 64 * sc);
      // 6 lush feathery curving conifer bough tiers with per-tier wind phase lag!
      for (let tier = 0; tier < 6; tier++) {
        const wTier = (56 - tier * 7.8) * sc;
        const hBot = 18 + tier * 15.5;
        const hTop = 54 + tier * 15.5;
        const bxBot = bendX(hBot);
        const bxTop = bendX(hTop);
        const tierLag = Math.sin(this.elapsed * 2.3 + phase + tier * 0.72) * (1.2 + tier * 0.75) * sc + flutter * (0.14 + tier * 0.14) * sc;
        const yBot = -hBot * sc;
        const yTop = -hTop * sc;
        // Underside deep shadow layer
        ctx.fillStyle = '#081710';
        ctx.beginPath();
        ctx.moveTo(bxTop + tierLag, yTop + 5 * sc);
        ctx.quadraticCurveTo(wTier * 0.65 + bxBot + tierLag * 0.5, yBot - 6 * sc, wTier + 2 * sc + bxBot + tierLag * 0.48, yBot + 5 * sc);
        ctx.lineTo(wTier * 0.44 + bxBot + tierLag * 0.36, yBot + 10 * sc);
        ctx.lineTo(bxBot + tierLag * 0.3, yBot + 5 * sc);
        ctx.lineTo(-wTier * 0.44 + bxBot + tierLag * 0.36, yBot + 10 * sc);
        ctx.lineTo(-wTier - 2 * sc + bxBot + tierLag * 0.48, yBot + 5 * sc);
        ctx.closePath();
        ctx.fill();
        // Rich shaded conifer needles with jagged scalloped bough skirts
        const fGrad = ctx.createLinearGradient(-wTier * 0.5 + bxTop, yTop, wTier * 0.5 + bxBot, yBot);
        fGrad.addColorStop(0, tier >= 4 && species === 'snowpine' ? '#f8fafc' : species === 'pine' ? '#4ade80' : T.foliageB);
        fGrad.addColorStop(0.55, species === 'pine' ? '#166534' : T.foliageA);
        fGrad.addColorStop(1, '#0d2b1c');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(bxTop + tierLag, yTop);
        ctx.quadraticCurveTo(wTier * 0.52 + bxBot * 0.4 + bxTop * 0.6 + tierLag * 0.6, (yTop + yBot) * 0.55, wTier + bxBot + tierLag * 0.48, yBot);
        ctx.lineTo(wTier * 0.68 + bxBot + tierLag * 0.42, yBot + 5.5 * sc);
        ctx.lineTo(wTier * 0.42 + bxBot + tierLag * 0.38, yBot + 1 * sc);
        ctx.lineTo(wTier * 0.18 + bxBot + tierLag * 0.34, yBot + 6.5 * sc);
        ctx.lineTo(bxBot + tierLag * 0.32, yBot + 2 * sc);
        ctx.lineTo(-wTier * 0.18 + bxBot + tierLag * 0.34, yBot + 6.5 * sc);
        ctx.lineTo(-wTier * 0.42 + bxBot + tierLag * 0.38, yBot + 1 * sc);
        ctx.lineTo(-wTier * 0.68 + bxBot + tierLag * 0.42, yBot + 5.5 * sc);
        ctx.lineTo(-wTier + bxBot + tierLag * 0.48, yBot);
        ctx.quadraticCurveTo(-wTier * 0.52 + bxBot * 0.4 + bxTop * 0.6 + tierLag * 0.6, (yTop + yBot) * 0.55, bxTop + tierLag, yTop);
        ctx.closePath();
        ctx.fill();
        if (species === 'snowpine' && tier < 5) {
          ctx.fillStyle = 'rgba(248,250,252,0.92)';
          ctx.beginPath();
          ctx.moveTo(bxTop + tierLag, yTop);
          ctx.lineTo(wTier * 0.52 + bxBot * 0.4 + bxTop * 0.6 + tierLag * 0.62, yTop + 16 * sc);
          ctx.quadraticCurveTo(wTier * 0.2 + bxTop + tierLag * 0.55, yTop + 21 * sc, bxTop + tierLag * 0.55, yTop + 16 * sc);
          ctx.quadraticCurveTo(-wTier * 0.2 + bxTop + tierLag * 0.55, yTop + 21 * sc, -wTier * 0.52 + bxBot * 0.4 + bxTop * 0.6 + tierLag * 0.62, yTop + 16 * sc);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (species === 'palm') {
      const palmBaseArch = 14 * sc;
      const palmTopX = palmBaseArch + bendX(94) + flutter * 0.45 * sc;
      drawBarkTrunk(22 * sc, 9 * sc, 94 * sc, palmBaseArch);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.6 * sc;
      for (let ry = 14; ry < 88; ry += 9) {
        const t = ry / 94;
        const cx = palmBaseArch * t + bendX(ry) * 0.96;
        ctx.beginPath();
        ctx.moveTo(cx - (8 - t * 3.5) * sc, -ry * sc);
        ctx.lineTo(cx + (8 - t * 3.5) * sc, -ry * sc);
        ctx.stroke();
      }
      // Coconut cluster tucked cleanly under the frond crown
      ctx.fillStyle = '#451a03';
      for (const [ox, oy] of [[-5, -86], [5, -86], [0, -83]]) {
        ctx.beginPath();
        ctx.arc(palmTopX + ox * sc, oy * sc, 3.6 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      // 9 sweeping feathery pinnate fronds with paired leaflets swaying continuously in waves!
      for (let f = 0; f < 9; f++) {
        const frondFlutter = Math.sin(this.elapsed * 3.0 + phase + f * 0.78) * 0.13 + wind.gust * 0.15;
        const ang = -Math.PI * 0.98 + (f / 8) * Math.PI * 1.24 + frondFlutter;
        const fLen = (50 + (f % 2) * 9) * sc;
        const midX = palmTopX + Math.cos(ang) * fLen * 0.56;
        const midY = -92 * sc + Math.sin(ang) * fLen * 0.34 - 11 * sc;
        const endX = palmTopX + Math.cos(ang) * fLen;
        const endY = -92 * sc + Math.sin(ang) * fLen * 0.58 + 16 * sc;

        ctx.strokeStyle = '#3f6212';
        ctx.lineWidth = 2.6 * sc;
        ctx.beginPath();
        ctx.moveTo(palmTopX, -92 * sc);
        ctx.quadraticCurveTo(midX, midY, endX, endY);
        ctx.stroke();

        // Paired drooping leaflets along both sides of the curving rachis
        for (let lf = 1; lf <= 9; lf++) {
          const lt = lf / 9;
          const bx = (1 - lt) * (1 - lt) * palmTopX + 2 * (1 - lt) * lt * midX + lt * lt * endX;
          const by = (1 - lt) * (1 - lt) * -92 * sc + 2 * (1 - lt) * lt * midY + lt * lt * endY;
          const lLen = (15.5 - lt * 5.5) * sc;
          const leafWag = Math.sin(this.elapsed * 4.2 + phase + f + lf * 0.5) * 1.8 * sc;
          ctx.fillStyle = lf % 2 === 0 ? '#65a30d' : '#15803d';
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ang + 1.1) * lLen * 0.55 + leafWag, by + lLen);
          ctx.lineTo(bx + Math.cos(ang) * 4 * sc, by + 2 * sc);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (species === 'willow') {
      drawBarkTrunk(25 * sc, 13 * sc, 72 * sc);
      drawForkedLimbs(48, 34, '#3d2817', flutter * 0.55 * sc);
      drawLeafCluster(-22, -78, 25, '#bef264', '#65a30d', '#166534', 0);
      drawLeafCluster(22, -76, 24, '#bef264', '#65a30d', '#166534', 1);
      drawLeafCluster(0, -90, 29, '#d9f99d', '#84cc16', '#365314', 2);

      // 16 graceful flowing willow curtains adorned with tiny rippling leaf droplets!
      const crownBX = bendX(74);
      for (let d = -7; d <= 8; d++) {
        const ox = d * 6.5 * sc + crownBX + flutter * 0.35 * sc;
        const vineWave = (wind.gust * 16 + Math.sin(this.elapsed * 2.4 + d * 0.58 + phase) * 9.5) * sc;
        const dropLen = (50 + (Math.abs(d) % 3) * 11) * sc;
        const startY = -72 * sc;
        ctx.strokeStyle = d % 2 === 0 ? '#a3e635' : '#4d7c0f';
        ctx.lineWidth = (2.0 + (d % 2) * 0.45) * sc;
        ctx.beginPath();
        ctx.moveTo(ox, startY);
        ctx.bezierCurveTo(
          ox + vineWave * 0.36,
          startY + dropLen * 0.36,
          ox + vineWave * 0.88,
          startY + dropLen * 0.72,
          ox + vineWave * 1.18,
          startY + dropLen,
        );
        ctx.stroke();

        // Tiny drooping willow leaflets along each vine
        ctx.fillStyle = d % 2 === 0 ? '#bef264' : '#65a30d';
        for (let lt = 0.3; lt <= 0.92; lt += 0.3) {
          const lx = ox + vineWave * (lt * lt * 1.12);
          const ly = startY + dropLen * lt;
          ctx.beginPath();
          ctx.ellipse(lx + (d % 2 === 0 ? 2 : -2) * sc, ly, 2.8 * sc, 1.3 * sc, 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (species === 'birch') {
      drawBarkTrunk(16 * sc, 8 * sc, 72 * sc, 0, '#e2e8f0', '#f8fafc', '#94a3b8');
      ctx.fillStyle = '#1e293b';
      for (let sy = 14; sy <= 58; sy += 10) {
        ctx.fillRect(-5 * sc + bendX(sy), -sy * sc, 7 * sc, 2.2 * sc);
      }
      drawForkedLimbs(48, 22, '#cbd5e1', flutter * 0.52 * sc);
      drawLeafCluster(-24, -70, 22, '#fef08a', '#84cc16', '#3f6212', 0);
      drawLeafCluster(24, -68, 21, '#fef08a', '#84cc16', '#3f6212', 1);
      drawLeafCluster(-8, -92, 26, '#fef9c3', '#a3e635', '#4d7c0f', 2);
      drawLeafCluster(16, -86, 23, '#fef08a', '#84cc16', '#3f6212', 3);
      drawLeafCluster(2, -106, 22, '#fefce8', '#bef264', '#4d7c0f', 4);
    } else if (species === 'maple') {
      drawBarkTrunk(22 * sc, 12 * sc, 60 * sc);
      drawForkedLimbs(40, 26, '#3a2214', flutter * 0.48 * sc);
      drawLeafCluster(-28, -62, 26, '#fb923c', '#ea580c', '#7c2d12', 0);
      drawLeafCluster(28, -60, 25, '#fb923c', '#dc2626', '#7f1d1d', 1);
      drawLeafCluster(-10, -84, 30, '#fdba74', '#ef4444', '#991b1b', 2);
      drawLeafCluster(14, -78, 28, '#fde047', '#f97316', '#9a3412', 3);
      drawLeafCluster(0, -98, 26, '#fef08a', '#fb923c', '#b91c1c', 4);
    } else if (species === 'oak') {
      drawBarkTrunk(28 * sc, 15 * sc, 62 * sc);
      drawForkedLimbs(40, 32, '#3a2518', flutter * 0.42 * sc);
      drawLeafCluster(-34, -58, 30, '#4ade80', '#15803d', '#052e16', 0);
      drawLeafCluster(34, -56, 29, '#4ade80', '#15803d', '#052e16', 1);
      drawLeafCluster(0, -66, 35, '#86efac', '#16a34a', '#14532d', 2);
      drawLeafCluster(-20, -86, 32, '#86efac', '#22c55e', '#15803d', 3);
      drawLeafCluster(20, -84, 30, '#86efac', '#22c55e', '#15803d', 4);
      drawLeafCluster(0, -100, 28, '#bbf7d0', '#4ade80', '#16a34a', 5);
    } else {
      // Lush Sakura blossom tree with visible forked branches, blossom clusters & golden stamen glints!
      drawBarkTrunk(26 * sc, 14 * sc, 62 * sc);
      drawForkedLimbs(42, 30, '#472a25', flutter * 0.5 * sc);
      drawLeafCluster(-32, -58, 29, '#fbcfe8', '#ec4899', '#831843', 0, true);
      drawLeafCluster(32, -56, 28, '#fbcfe8', '#ec4899', '#831843', 1, true);
      drawLeafCluster(0, -66, 34, '#fce7f3', '#f472b6', '#9d174d', 2, true);
      drawLeafCluster(-18, -84, 31, '#fdf2f8', '#f9a8d4', '#be185d', 3, true);
      drawLeafCluster(18, -82, 29, '#fdf2f8', '#f9a8d4', '#be185d', 4, true);
      drawLeafCluster(0, -98, 28, '#ffffff', '#fbcfe8', '#db2777', 5, true);
    }
    ctx.restore();
  }

  private drawLandmarkProp(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    kind: B25LandmarkKind,
    sc: number,
    T: B25WorldTheme,
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 62 * sc, 20 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'pyramid') {
      ctx.fillStyle = '#c2a16d';
      ctx.beginPath();
      ctx.moveTo(0, -118 * sc);
      ctx.lineTo(68 * sc, 4);
      ctx.lineTo(-68 * sc, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e6c993';
      ctx.beginPath();
      ctx.moveTo(0, -118 * sc);
      ctx.lineTo(14 * sc, 4);
      ctx.lineTo(-68 * sc, 4);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'obelisk') {
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = T.bossColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -148 * sc);
      ctx.lineTo(22 * sc, -116 * sc);
      ctx.lineTo(28 * sc, 4);
      ctx.lineTo(-28 * sc, 4);
      ctx.lineTo(-22 * sc, -116 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = T.bossColor;
      ctx.fillRect(-4 * sc, -108 * sc, 8 * sc, 78 * sc);
    } else if (kind === 'crystal') {
      ctx.fillStyle = T.accent;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -144 * sc);
      ctx.lineTo(32 * sc, -48 * sc);
      ctx.lineTo(16 * sc, 4);
      ctx.lineTo(-26 * sc, 4);
      ctx.lineTo(-36 * sc, -62 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, -144 * sc);
      ctx.lineTo(12 * sc, -48 * sc);
      ctx.lineTo(-14 * sc, -58 * sc);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'pagoda') {
      for (let tier = 0; tier < 3; tier++) {
        const wTier = (56 - tier * 10) * sc;
        const base = (-tier * 36) * sc;
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-wTier * 0.6, base - 26 * sc, wTier * 1.2, 28 * sc);
        ctx.fillStyle = T.bossColor;
        ctx.beginPath();
        ctx.moveTo(-wTier, base - 24 * sc);
        ctx.lineTo(0, base - 46 * sc);
        ctx.lineTo(wTier, base - 24 * sc);
        ctx.closePath();
        ctx.fill();
      }
    } else if (kind === 'ruin_arch') {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.fillRect(-46 * sc, -108 * sc, 20 * sc, 112 * sc);
      ctx.strokeRect(-46 * sc, -108 * sc, 20 * sc, 112 * sc);
      ctx.fillRect(26 * sc, -108 * sc, 20 * sc, 112 * sc);
      ctx.strokeRect(26 * sc, -108 * sc, 20 * sc, 112 * sc);
      ctx.fillRect(-52 * sc, -122 * sc, 104 * sc, 18 * sc);
      ctx.strokeRect(-52 * sc, -122 * sc, 104 * sc, 18 * sc);
    } else {
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(-44 * sc, -104 * sc, 12 * sc, 108 * sc);
      ctx.fillRect(32 * sc, -104 * sc, 12 * sc, 108 * sc);
      ctx.fillRect(-58 * sc, -110 * sc, 116 * sc, 12 * sc);
      ctx.fillRect(-48 * sc, -88 * sc, 96 * sc, 8 * sc);
    }
    ctx.restore();
  }

  private drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number) {
    ctx.save();
    ctx.translate(x, y);
    // Warm light pool glowing on ground beneath stone lantern
    const pool = ctx.createRadialGradient(0, 3 * sc, 2 * sc, 0, 3 * sc, 48 * sc);
    pool.addColorStop(0, 'rgba(253,224,71,0.34)');
    pool.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(0, 3 * sc, 48 * sc, 18 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    // Carved shaded stone base & pillar
    const sGrad = ctx.createLinearGradient(-10 * sc, 0, 10 * sc, 0);
    sGrad.addColorStop(0, '#cbd5e1');
    sGrad.addColorStop(0.55, '#64748b');
    sGrad.addColorStop(1, '#334155');
    ctx.fillStyle = sGrad;
    ctx.fillRect(-13 * sc, -7 * sc, 26 * sc, 10 * sc);
    ctx.fillRect(-6 * sc, -38 * sc, 12 * sc, 32 * sc);
    ctx.fillRect(-14 * sc, -42 * sc, 28 * sc, 6 * sc);
    // Glowing lantern firebox & ambient halo
    const grd = ctx.createRadialGradient(0, -48 * sc, 2, 0, -48 * sc, 54 * sc);
    grd.addColorStop(0, 'rgba(254,249,195,0.9)');
    grd.addColorStop(0.45, 'rgba(253,224,71,0.42)');
    grd.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, -48 * sc, 54 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-8 * sc, -55 * sc, 16 * sc, 14 * sc);
    // Carved stone lattice corner mullions
    ctx.fillStyle = '#334155';
    ctx.fillRect(-9 * sc, -55 * sc, 3 * sc, 14 * sc);
    ctx.fillRect(6 * sc, -55 * sc, 3 * sc, 14 * sc);
    ctx.fillRect(-1.2 * sc, -55 * sc, 2.4 * sc, 14 * sc);
    // Curved pagoda stone cap with finial
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-19 * sc, -54 * sc);
    ctx.quadraticCurveTo(-7 * sc, -61 * sc, 0, -66 * sc);
    ctx.quadraticCurveTo(7 * sc, -61 * sc, 19 * sc, -54 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -68 * sc, 3.2 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number) {
    ctx.save();
    ctx.translate(x, y);
    // Soft grounded ambient occlusion shadow
    const shGrad = ctx.createRadialGradient(6 * sc, 5 * sc, 3 * sc, 5 * sc, 5 * sc, 40 * sc);
    shGrad.addColorStop(0, 'rgba(15,20,16,0.42)');
    shGrad.addColorStop(0.65, 'rgba(15,20,16,0.16)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(5 * sc, 5 * sc, 40 * sc, 14 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stratified weathered granite boulder (warm sunlit top, cool slate flank)
    const rGrad = ctx.createLinearGradient(-28 * sc, -34 * sc, 28 * sc, 6 * sc);
    rGrad.addColorStop(0, '#d6d3c9');
    rGrad.addColorStop(0.38, '#8d928e');
    rGrad.addColorStop(0.72, '#575e62');
    rGrad.addColorStop(1, '#2f353b');
    ctx.fillStyle = rGrad;
    ctx.beginPath();
    ctx.moveTo(-30 * sc, 3 * sc);
    ctx.lineTo(-25 * sc, -16 * sc);
    ctx.lineTo(-9 * sc, -33 * sc);
    ctx.lineTo(14 * sc, -30 * sc);
    ctx.lineTo(28 * sc, -12 * sc);
    ctx.lineTo(32 * sc, 4 * sc);
    ctx.closePath();
    ctx.fill();

    // Warm sunlit upper-left ridge facet
    ctx.fillStyle = 'rgba(255,244,218,0.34)';
    ctx.beginPath();
    ctx.moveTo(-25 * sc, -16 * sc);
    ctx.lineTo(-9 * sc, -33 * sc);
    ctx.lineTo(14 * sc, -30 * sc);
    ctx.lineTo(4 * sc, -13 * sc);
    ctx.closePath();
    ctx.fill();

    // Deep cool right shadow facet
    ctx.fillStyle = 'rgba(18,24,36,0.42)';
    ctx.beginPath();
    ctx.moveTo(4 * sc, -13 * sc);
    ctx.lineTo(14 * sc, -30 * sc);
    ctx.lineTo(28 * sc, -12 * sc);
    ctx.lineTo(32 * sc, 4 * sc);
    ctx.lineTo(6 * sc, 4 * sc);
    ctx.closePath();
    ctx.fill();

    // Stratified mineral bands & crisp geological fracture lines
    ctx.strokeStyle = 'rgba(22,28,34,0.42)';
    ctx.lineWidth = Math.max(1, 1.3 * sc);
    ctx.beginPath();
    ctx.moveTo(-12 * sc, -21 * sc);
    ctx.lineTo(-4 * sc, -10 * sc);
    ctx.lineTo(-8 * sc, 2 * sc);
    ctx.moveTo(-22 * sc, -8 * sc);
    ctx.lineTo(22 * sc, -6 * sc);
    ctx.stroke();

    // Lush mossy lichen cap draping the upper ridge + base damp moss
    ctx.fillStyle = 'rgba(104,134,58,0.56)';
    ctx.beginPath();
    ctx.ellipse(-4 * sc, -26 * sc, 13 * sc, 5 * sc, -0.1, 0, Math.PI * 2);
    ctx.ellipse(9 * sc, -23 * sc, 8 * sc, 3.8 * sc, 0.16, 0, Math.PI * 2);
    ctx.ellipse(-18 * sc, 1 * sc, 10 * sc, 4.2 * sc, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Tiny companion pebbles for natural grounded silhouette
    ctx.fillStyle = '#475159';
    ctx.beginPath();
    ctx.ellipse(27 * sc, 5 * sc, 7 * sc, 4.2 * sc, 0.2, 0, Math.PI * 2);
    ctx.ellipse(-28 * sc, 5 * sc, 5.2 * sc, 3.4 * sc, -0.2, 0, Math.PI * 2);
    ctx.fill();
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

  private drawTreasure25D(ctx: CanvasRenderingContext2D, t: TreasureEntity) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!t.opened) {
      const grd = ctx.createRadialGradient(0, -18, 4, 0, -18, 44);
      grd.addColorStop(0, t.kind === 'shrine' ? 'rgba(56,189,248,0.5)' : 'rgba(250,204,21,0.52)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(0, -18, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    if (t.kind === 'shrine') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-18, -10, 36, 12);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-12, -38, 24, 28);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-22, -38);
      ctx.lineTo(0, -52);
      ctx.lineTo(22, -38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = t.opened ? '#64748b' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -24 + Math.sin(this.elapsed * 4 + t.id) * 2, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-20, -26, 40, 26);
      ctx.strokeRect(-20, -26, 40, 26);
      ctx.fillStyle = t.opened ? '#451a03' : '#92400e';
      ctx.fillRect(-21, t.opened ? -38 : -34, 42, 10);
      ctx.strokeRect(-21, t.opened ? -38 : -34, 42, 10);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-4, -22, 8, 9);
    }

    if (!t.opened) {
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.kind === 'shrine' ? 'RELIC [F]' : 'TREASURE [F]', 0, -56);
    }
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
    const isChad = s.id === 'chad';
    const isRukia = s.id === 'rukia';
    const isOrihime = s.id === 'orihime';
    const isUryu = s.id === 'uryu';
    const isRenji = s.id === 'renji';
    const sc = isChad ? 1.18 : isRukia ? 0.92 : 1.0;

    ctx.save();
    ctx.translate(s.x, s.y);
    // Tall glowing sky beacon pillar so you can spot trapped friends across huge vistas!
    if (!f.rescued) {
      const beam = ctx.createLinearGradient(0, 0, 0, -480);
      beam.addColorStop(0, `${s.accent}66`);
      beam.addColorStop(1, `${s.accent}00`);
      ctx.fillStyle = beam;
      ctx.fillRect(-26, -480, 52, 480);
    }
    // Soft ground contact shadow
    const sh = ctx.createRadialGradient(0, 4, 2, 0, 4, 28 * sc);
    sh.addColorStop(0, 'rgba(0,0,0,0.38)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 4, 28 * sc, 10 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.scale(sc, sc);
    const bob = f.rescued ? Math.sin(this.elapsed * 3.4 + s.x) * 2.5 : 0;
    ctx.translate(0, bob);

    // Uryu's flowing white Quincy shoulder cape behind body
    if (isUryu) {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-16, -48);
      ctx.lineTo(-26, -2);
      ctx.lineTo(26, -2);
      ctx.lineTo(16, -48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Orihime's long cascading orange-chestnut hair behind shoulders
    if (isOrihime) {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.roundRect(-18, -68, 36, 52, 10);
      ctx.fill();
    }

    // Lower body / pleated hakama / school skirt / tunic
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.8;
    if (isRukia || isRenji) {
      ctx.fillStyle = '#0e131d';
      ctx.beginPath();
      ctx.moveTo(-14, -28);
      ctx.lineTo(-20, -4);
      ctx.lineTo(20, -4);
      ctx.lineTo(14, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White tabi & straw waraji sandals
      for (const sx of [-7, 7]) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sx - 4, -5, 8, 5);
        ctx.fillStyle = '#c7aa77';
        ctx.fillRect(sx - 5, -1, 10, 4);
      }
      // Upper Shihakusho kosode
      ctx.fillStyle = '#0e131d';
      ctx.beginPath();
      ctx.roundRect(-15, -52, 30, 28, 5);
      ctx.fill();
      ctx.stroke();
      // White shitagi V-collar + obi waist sash
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-7, -50);
      ctx.lineTo(0, -39);
      ctx.lineTo(7, -50);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-15, -29, 30, 6);
      if (isRenji) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-15, -27, 30, 2.5);
      }
    } else if (isOrihime) {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-12, -26);
      ctx.lineTo(-18, -6);
      ctx.lineTo(18, -6);
      ctx.lineTo(12, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-13, -50, 26, 26, 5);
      ctx.fill();
      ctx.stroke();
      // Crimson school ribbon bow
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-6, -47, 12, 5);
      ctx.fillRect(-4, -44, 3, 10);
      ctx.fillRect(1, -44, 3, 10);
    } else if (isUryu) {
      // Crisp white Quincy tunic with signature cobalt blue cross
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-15, -52, 30, 48, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-2.5, -48, 5, 32);
      ctx.fillRect(-12, -38, 24, 5);
      ctx.fillRect(-15, -28, 30, 5);
    } else {
      // Chad muscular torso + open collar + dark jeans + silver coin necklace
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-15, -26, 30, 28);
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(-18, -54, 36, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b9835b';
      ctx.beginPath();
      ctx.moveTo(-7, -53);
      ctx.lineTo(0, -37);
      ctx.lineTo(7, -53);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, -40, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iconic Signature Weapons & Arms!
    if (isChad) {
      // Massive black-and-crimson armored Brazo Derecha de Gigante right arm!
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(14, -52, 16, 40, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(15, -44, 14, 4);
      ctx.fillRect(15, -32, 14, 4);
    } else if (isRukia) {
      // White Sode no Shirayuki sword & flowing silk ribbon
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(14, -36);
      ctx.lineTo(36, -64);
      ctx.stroke();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(12, -32);
      ctx.quadraticCurveTo(22, -16, 16, -2);
      ctx.stroke();
    } else if (isUryu) {
      // Glowing cobalt-blue Ginrei Kojaku spiritual bow
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(-20, -36, 18, -Math.PI * 0.6, Math.PI * 0.6);
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-24, -36);
      ctx.lineTo(4, -36);
      ctx.stroke();
    } else if (isRenji) {
      // Segmented jagged Zabimaru whip blade
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      for (let k = 0; k < 4; k++) {
        ctx.fillRect(14 + k * 6, -42 - k * 8, 8, 6);
        ctx.strokeRect(14 + k * 6, -42 - k * 8, 8, 6);
      }
      // 6th Division white armband
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-19, -46, 7, 5);
    } else if (isOrihime) {
      // 6 tiny glowing Shun Shun Rikka petals orbiting softly
      for (let k = 0; k < 6; k++) {
        const a = this.elapsed * 2 + (k / 6) * Math.PI * 2;
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 28, -42 + Math.sin(a) * 14, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Head with authentic anime jawline & skin tone
    ctx.fillStyle = isChad ? '#b9835b' : '#f5cfb2';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -61, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes + Uryu's gleaming glasses!
    const eyeCol = isRukia ? '#6366f1' : isOrihime ? '#b45309' : isUryu ? '#2563eb' : isRenji ? '#d97706' : '#29170a';
    for (const sx of [-4.5, 4.5]) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx - 2.6, -63, 5.2, 3.6);
      ctx.fillStyle = eyeCol;
      ctx.fillRect(sx - 1.6, -62.5, 3.2, 2.8);
      if (isUryu) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(sx - 3.6, -64.2, 7.2, 5.2);
      }
    }

    // Authentic Hairstyles & Signature Headgear
    ctx.fillStyle = s.hair;
    if (isRukia) {
      // Flared jet-black bob + iconic SINGLE center strand hanging on forehead!
      ctx.beginPath();
      ctx.arc(0, -64, 13.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillRect(-14, -64, 5, 13);
      ctx.fillRect(9, -64, 5, 13);
      ctx.beginPath();
      ctx.moveTo(-2, -74);
      ctx.lineTo(2, -74);
      ctx.lineTo(0, -56);
      ctx.closePath();
      ctx.fill();
    } else if (isOrihime) {
      // Orange bangs + unmistakable twin pale-blue 6-petal hairpins!
      ctx.beginPath();
      ctx.arc(0, -64, 13.8, Math.PI, Math.PI * 2);
      ctx.fill();
      for (const px of [-12, 12]) {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(px, -62, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isRenji) {
      // Wild blazing crimson spiky high ponytail + white visor headband + tribal brow tattoo!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-13, -72, 26, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-8, -68, 16, 2);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-8, -73);
      ctx.lineTo(-18, -94);
      ctx.lineTo(-2, -82);
      ctx.lineTo(0, -98);
      ctx.lineTo(6, -82);
      ctx.lineTo(18, -92);
      ctx.lineTo(10, -73);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -65, 13.2, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
    }

    ctx.restore();

    // Energy cage if still trapped
    if (!f.rescued) {
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.72;
      ctx.strokeRect(-28 * sc, -84 * sc, 56 * sc, 88 * sc);
      for (const bx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(bx * sc, -84 * sc);
        ctx.lineTo(bx * sc, 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = f.rescued ? '#86efac' : '#fde047';
    ctx.font = '800 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.rescued ? `${s.name} (FREED)` : s.name, 0, -98 * sc);
    ctx.restore();
  }

  private drawInformant25D(ctx: CanvasRenderingContext2D, inf: Informant25D) {
    ctx.save();
    ctx.translate(inf.x, inf.y);

    // Pulsing ground quest ring
    ctx.strokeStyle = inf.talked ? '#94a3b8' : inf.accentColor;
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = inf.talked ? 0.4 : 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 3, 30 + Math.sin(this.elapsed * 4 + inf.id) * 4, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Frontier traveler coat
    ctx.fillStyle = inf.coatColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -48);
    ctx.lineTo(16, -48);
    ctx.lineTo(22, -4);
    ctx.lineTo(-22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scroll satchel strap
    ctx.strokeStyle = inf.accentColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-12, -46);
    ctx.lineTo(13, -18);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f2c9a8';
    ctx.beginPath();
    ctx.arc(0, -58, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Wide traveler kasa / cowboy hat
    ctx.fillStyle = inf.hatColor;
    ctx.beginPath();
    ctx.ellipse(0, -65, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -66, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bobbing quest marker (?) or (✓)
    const bob = Math.sin(this.elapsed * 4.2 + inf.id) * 5;
    ctx.fillStyle = inf.talked ? '#4ade80' : '#fbbf24';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -96 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.font = '900 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(inf.talked ? '✓' : '?', 0, -95 + bob);

    // Name label
    ctx.fillStyle = inf.talked ? '#cbd5e1' : '#fef08a';
    ctx.font = '800 11px sans-serif';
    ctx.fillText(inf.name, 0, -118 + bob);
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

  private drawHorse25D(
    ctx: CanvasRenderingContext2D,
    hx: number,
    hy: number,
    hz: number,
    facing: number,
    moving: boolean,
  ) {
    ctx.save();
    ctx.translate(hx, hy);

    // Layered soft ground contact shadow (or water ripples when Warhorse swims!)
    const horseInWater = this.isMounted ? this.isInWaterNow : this.isInWater(hx, hy) && hz < 14;
    const shScale = Math.max(0.4, 1 - hz / 200);
    if (horseInWater) {
      for (let r = 0; r < 2; r++) {
        const rp = (this.elapsed * 0.85 + r * 0.5) % 1;
        ctx.strokeStyle = r === 0 ? '#e0f2fe' : this.theme.waterGlow;
        ctx.globalAlpha = (1 - rp) * 0.72;
        ctx.lineWidth = 2.8 - rp * 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 3, 38 + rp * 34, 14 + rp * 13, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      const shGrad = ctx.createRadialGradient(0, 4, 6 * shScale, 0, 4, 48 * shScale);
      shGrad.addColorStop(0, 'rgba(10,6,4,0.52)');
      shGrad.addColorStop(0.6, 'rgba(10,6,4,0.28)');
      shGrad.addColorStop(1, 'rgba(10,6,4,0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(0, 4, 48 * shScale, 15 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle golden speed aura while galloping
    if (moving && this.isGalloping && !horseInWater) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 3, 55 + Math.sin(this.elapsed * 16) * 4, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const t = this.elapsed;
    const pawCycle = t % 5.4;
    const idlePaw = !moving && !horseInWater && pawCycle > 4.0 && pawCycle < 4.9
      ? Math.sin(((pawCycle - 4.0) / 0.9) * Math.PI)
      : 0;
    const swishPulse = !moving && !horseInWater ? Math.pow(Math.max(0, Math.sin(t * 0.65)), 6) : 0;
    const earTwitch = !moving ? Math.pow(Math.max(0, Math.sin(t * 1.85 + 0.9)), 18) * 3.5 : 0;
    const grazeDip = !moving && !horseInWater ? Math.pow(Math.max(0, Math.sin(t * 0.42 - 0.6)), 2) * 6.5 : 0;

    const surfaceWaveBob = horseInWater ? Math.sin(hx * 0.02 - t * 2.8) * 3.2 : 0;
    const bob = horseInWater
      ? surfaceWaveBob + Math.sin(this.swimPhase) * (moving ? 3.4 : 2.1)
      : moving
        ? Math.abs(Math.sin(this.horseGait)) * (this.isGalloping ? 7.2 : 3.4)
        : Math.sin(t * 2.2) * 1.7;
    const pitch = horseInWater
      ? (moving ? -0.11 : -0.04) + Math.sin(this.swimPhase * 0.7) * 0.032
      : moving
        ? Math.sin(this.horseGait) * (this.isGalloping ? 0.085 : 0.032)
        : Math.sin(t * 1.05) * 0.016;
    const swimSinkY = horseInWater ? 27 : 0;
    ctx.translate(0, -hz - bob + swimSinkY);
    ctx.scale(facing >= 0 ? 1 : -1, 1);
    ctx.rotate(pitch);

    const p = horseInWater ? (moving ? this.horseGait : t * 4.4) : this.horseGait;
    const amp = horseInWater ? (moving ? 17.5 : 8.5) : moving ? (this.isGalloping ? 22 : 12.5) : 0;
    const headBob = horseInWater
      ? -6.5 + Math.sin(p * 0.5) * 2.2 // Proudly lifted head & muzzle above water waves!
      : moving
        ? Math.sin(p - 0.3) * (this.isGalloping ? 5.5 : 2.6)
        : Math.sin(t * 1.45) * 3.2 + grazeDip;
    const tailSway = horseInWater
      ? -28 + Math.sin(t * 3.2) * 6.5
      : moving
        ? (this.isGalloping ? -30 : -15) + Math.sin(p * 1.25) * 7
        : Math.sin(t * 2.1) * 5.2 + Math.sin(t * 10.5) * 9.0 * swishPulse;

    // Articulated equine leg renderer (muscular upper thigh/arm, knee/hock, slim cannon, fetlock, white sock, flared hoof & iron shoe)
    const drawLeg = (
      hipX: number,
      hipY: number,
      isHind: boolean,
      sOff: number,
      farSide: boolean,
      hasSock: boolean,
    ) => {
      const pawThis = !moving && !horseInWater && !isHind && !farSide;
      const swingX = horseInWater
        ? Math.sin(p + sOff) * amp
        : moving
          ? Math.sin(p + sOff) * amp
          : pawThis
            ? 2 + idlePaw * 8.5
            : isHind
              ? -2 + Math.sin(t * 0.72) * 0.8
              : 1 - Math.sin(t * 0.72) * 0.8;
      const liftY = horseInWater
        ? (Math.cos(p + sOff) * 0.5 + 0.65) * (moving ? 14 : 8)
        : moving
          ? Math.max(0, Math.cos(p + sOff)) * (this.isGalloping ? 13 : 6)
          : pawThis
            ? idlePaw * 9.5
            : 0;
      const hoofX = hipX + swingX;
      const hoofY = -3 - liftY;
      // Realistic hind hock angles back; front knee angles gently forward
      const midX = isHind
        ? hipX * 0.6 + hoofX * 0.4 - 7.5
        : hipX * 0.45 + hoofX * 0.55 + 4.5;
      const midY = (hipY + hoofY) * 0.52 - (moving ? liftY * 0.25 : 0);
      const fetX = midX * 0.14 + hoofX * 0.86 + (isHind ? 1.5 : 2.2);
      const fetY = hoofY - 6.5;

      const coatUpper = farSide ? '#321b0f' : '#5e351d';
      const coatLower = farSide ? '#23130a' : '#3a2011';
      const sockCol = farSide ? '#cbd5e1' : '#f1f5f9';

      // Muscular upper leg (thigh / forearm)
      ctx.fillStyle = coatUpper;
      ctx.beginPath();
      if (isHind) {
        ctx.moveTo(hipX - 8.5, hipY - 2);
        ctx.quadraticCurveTo(hipX + 7, hipY + 4, midX + 3.8, midY);
        ctx.lineTo(midX - 3.6, midY + 1);
        ctx.quadraticCurveTo(hipX - 11, hipY + 12, hipX - 8.5, hipY - 2);
      } else {
        ctx.moveTo(hipX - 6.5, hipY - 1);
        ctx.lineTo(hipX + 6.5, hipY - 1);
        ctx.lineTo(midX + 3.1, midY);
        ctx.lineTo(midX - 3.2, midY);
      }
      ctx.closePath();
      ctx.fill();

      // Slight highlight sheen on near-side shoulder/thigh muscle
      if (!farSide) {
        ctx.strokeStyle = 'rgba(210, 148, 96, 0.36)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hipX + 2, hipY + 3);
        ctx.lineTo(midX + 1.5, midY - 2);
        ctx.stroke();
      }

      // Slim cannon bone
      ctx.strokeStyle = coatLower;
      ctx.lineWidth = 5.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(fetX, fetY);
      ctx.stroke();

      // White sock marking on lower cannon + pastern
      if (hasSock) {
        ctx.strokeStyle = sockCol;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(midX * 0.42 + fetX * 0.58, midY * 0.42 + fetY * 0.58);
        ctx.lineTo(fetX, fetY);
        ctx.lineTo(hoofX - 1, hoofY - 2.5);
        ctx.stroke();
      } else {
        ctx.strokeStyle = coatLower;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(fetX, fetY);
        ctx.lineTo(hoofX - 1, hoofY - 2.5);
        ctx.stroke();
      }

      // Fetlock tuft
      ctx.fillStyle = farSide ? '#140c08' : '#21140d';
      ctx.beginPath();
      ctx.moveTo(fetX - 2, fetY - 1);
      ctx.lineTo(fetX - 5.5, fetY + 4.5);
      ctx.lineTo(fetX + 0.5, fetY + 2);
      ctx.closePath();
      ctx.fill();

      // Flared dark glossy hoof + metallic iron shoe rim
      ctx.fillStyle = '#15100c';
      ctx.beginPath();
      ctx.moveTo(hoofX - 4.2, hoofY - 4.2);
      ctx.lineTo(hoofX + 3.2, hoofY - 4.2);
      ctx.lineTo(hoofX + 5.2, hoofY + 1.5);
      ctx.lineTo(hoofX - 4.8, hoofY + 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hoofX - 4.5, hoofY + 1.3);
      ctx.lineTo(hoofX + 5.0, hoofY + 1.3);
      ctx.stroke();
    };

    if (horseInWater) {
      // Faint translucent underwater paddling legs seen beneath the river surface (never dry on top of water!)
      ctx.save();
      ctx.globalAlpha = 0.24;
      drawLeg(-23, -34, true, Math.PI, true, true);
      drawLeg(21, -33, false, Math.PI, true, false);
      drawLeg(-19, -33, true, 0, false, true);
      drawLeg(25, -33, false, 0, false, true);
      ctx.restore();

      // Clip horse torso, saddle, neck, head & tail strictly ABOVE the chest waterline (y <= -28)!
      ctx.save();
      ctx.beginPath();
      ctx.rect(-140, -175, 280, 147);
      ctx.clip();
    } else {
      // Far-side legs (behind torso)
      drawLeg(-23, -34, true, Math.PI, true, true);
      drawLeg(21, -33, false, this.isGalloping ? 0.8 : Math.PI, true, false);
    }

    // Multi-layered lush flowing tail
    const drawTailStrand = (ox: number, w: number, col: string, lift: number, drop: number) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-34, -44 + ox);
      ctx.bezierCurveTo(
        -50 + tailSway * 0.35,
        -43 + lift,
        -55 + tailSway * 0.72,
        -29 + lift,
        -53 + tailSway,
        -12 + drop + (this.isGalloping && moving ? -12 : 0),
      );
      ctx.stroke();
    };
    drawTailStrand(1, 9.5, '#120b07', 2, 2);
    drawTailStrand(-1, 6.2, '#1f130b', -1, -2);
    drawTailStrand(0, 3.2, '#472816', 0, -4);

    // Sculpted anatomical torso (haunches, narrow waist/flank, broad chest & high withers)
    const bodyGrad = ctx.createLinearGradient(0, -56, 0, -20);
    bodyGrad.addColorStop(0, '#7c4727'); // Sunlit warm bay top line
    bodyGrad.addColorStop(0.32, '#5e351d'); // Rich chestnut coat
    bodyGrad.addColorStop(0.75, '#432413'); // Deep flank shadow
    bodyGrad.addColorStop(1, '#2a160b'); // Dark underside belly
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#1f1008';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-33, -43);
    ctx.bezierCurveTo(-39, -30, -34, -22, -20, -23); // Rounded hindquarter
    ctx.bezierCurveTo(-6, -20, 8, -20, 22, -22); // Ribcage & belly
    ctx.bezierCurveTo(37, -23, 41, -35, 34, -46); // Deep muscular chest
    ctx.quadraticCurveTo(23, -55, 13, -52); // High withers slope
    ctx.quadraticCurveTo(-4, -50, -19, -53); // Back / croup rise
    ctx.quadraticCurveTo(-30, -54, -33, -43);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft sunlit coat specular highlights on rump & shoulder
    ctx.fillStyle = 'rgba(234, 179, 128, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-22, -45, 11, 5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(24, -40, 8.5, 5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Near-side legs (dry/on-land only — when swimming they are submerged under the waterline clip!)
    if (!horseInWater) {
      drawLeg(-19, -33, true, 0, false, true);
      drawLeg(25, -33, false, this.isGalloping ? Math.PI + 0.8 : 0, false, true);
    }

    // Girth cinch strap under barrel
    ctx.strokeStyle = '#24140b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(9, -39);
    ctx.lineTo(11, -21);
    ctx.stroke();

    // Chest breastplate leather collar + brushed gold medallion
    ctx.strokeStyle = '#3d1c0c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -46);
    ctx.quadraticCurveTo(28, -36, 37, -37);
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(34, -37, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Quilted crimson & gold frontier-samurai saddle blanket
    ctx.fillStyle = '#8f1d1d';
    ctx.beginPath();
    ctx.roundRect(-18, -53, 33, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Embroidered corner diamond trim
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(-12, -35);
    ctx.lineTo(-9, -38);
    ctx.lineTo(-6, -35);
    ctx.lineTo(-9, -32);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -35);
    ctx.lineTo(11, -38);
    ctx.lineTo(14, -35);
    ctx.lineTo(11, -32);
    ctx.closePath();
    ctx.fill();

    // Rolled canvas bedroll behind saddle cantle
    ctx.fillStyle = '#c8b89d';
    ctx.strokeStyle = '#5c4b34';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-21, -59, 9, 10, 4);
    ctx.fill();
    ctx.stroke();

    // Hanging leather saddlebag with brass buckle
    ctx.fillStyle = '#4e230f';
    ctx.strokeStyle = '#241007';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-18, -44, 11, 12, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-14, -39, 3, 2.6);

    // Contoured leather saddle seat, high cantle & pommel horn
    ctx.fillStyle = '#662b12';
    ctx.strokeStyle = '#2a1207';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -56);
    ctx.quadraticCurveTo(-2, -50, 9, -56);
    ctx.lineTo(13, -60); // Pommel horn
    ctx.lineTo(15, -52);
    ctx.quadraticCurveTo(-1, -46, -15, -50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Leather fender strap + brushed brass stirrup
    ctx.strokeStyle = '#4a200d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-1, -48);
    ctx.lineTo(0, -33);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-4.5, -34, 9, 7, 3);
    ctx.stroke();

    // Sculpted arched muscular neck (seamless taper from chest/withers to poll)
    const neckGrad = ctx.createLinearGradient(20, -40, 48, -76);
    neckGrad.addColorStop(0, '#5e351d');
    neckGrad.addColorStop(0.55, '#6e3f23');
    neckGrad.addColorStop(1, '#4c2a16');
    ctx.fillStyle = neckGrad;
    ctx.strokeStyle = '#1f1008';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(15, -51);
    ctx.bezierCurveTo(25, -72 + headBob * 0.6, 36, -80 + headBob, 45, -78 + headBob); // High crest
    ctx.lineTo(44, -61 + headBob); // Throatlatch
    ctx.bezierCurveTo(42, -50 + headBob * 0.4, 38, -36, 33, -31); // Muscular neck front
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Layered flowing dark mane strands + wind whip
    const maneWhip = moving ? (this.isGalloping ? -11 : -5) + Math.sin(p * 1.4) * 3 : Math.sin(this.elapsed * 2.5) * 1.5;
    for (let m = 0; m < 6; m++) {
      const t = m / 5;
      const mx = 18 + t * 24;
      const my = -52 - Math.sin(t * Math.PI * 0.72) * 26 + headBob * t;
      ctx.strokeStyle = m % 2 === 0 ? '#140c08' : '#26170e';
      ctx.lineWidth = 5.4 - t * 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx - 6 + maneWhip * 0.6, my + 7, mx - 9 + maneWhip, my + 14 - t * 2);
      ctx.stroke();
    }

    // Back ear (far side)
    ctx.fillStyle = '#381e10';
    ctx.beginPath();
    ctx.moveTo(39, -76 + headBob);
    ctx.lineTo(41, -87 + headBob);
    ctx.lineTo(46, -77 + headBob);
    ctx.closePath();
    ctx.fill();

    // Realistic dished equine head (cranium, rounded cheek jowl, tapered nasal bridge, muzzle & chin)
    ctx.fillStyle = '#5e351d';
    ctx.strokeStyle = '#1f1008';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(41, -78 + headBob); // Poll
    ctx.quadraticCurveTo(50, -76 + headBob, 53, -68 + headBob); // Forehead
    ctx.quadraticCurveTo(57, -64 + headBob, 63, -58 + headBob); // Gently dished nasal bridge
    ctx.quadraticCurveTo(66, -54 + headBob, 62, -50 + headBob); // Soft muzzle tip
    ctx.quadraticCurveTo(58, -48 + headBob, 53, -52 + headBob); // Chin & lower jaw
    ctx.quadraticCurveTo(46, -53 + headBob, 40, -61 + headBob); // Muscular cheek jowl
    ctx.quadraticCurveTo(38, -70 + headBob, 41, -78 + headBob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forelock tuft between ears
    ctx.strokeStyle = '#140c08';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(46, -78 + headBob);
    ctx.quadraticCurveTo(51, -74 + headBob, 53, -68 + headBob);
    ctx.stroke();

    // Alert curved near ear with shadowed inner hollow + idle twitch
    ctx.fillStyle = '#5e351d';
    ctx.strokeStyle = '#1f1008';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(42, -76 + headBob);
    ctx.quadraticCurveTo(42 - earTwitch, -88 + headBob, 47 - earTwitch * 1.2, -89 + headBob);
    ctx.quadraticCurveTo(49 - earTwitch * 0.4, -82 + headBob, 48, -75 + headBob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#29150c';
    ctx.beginPath();
    ctx.moveTo(44, -77 + headBob);
    ctx.lineTo(46, -85 + headBob);
    ctx.lineTo(47.2, -76.5 + headBob);
    ctx.closePath();
    ctx.fill();

    // Tapered white facial blaze + soft pinkish muzzle snip
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(51, -72 + headBob);
    ctx.lineTo(61.5, -58.5 + headBob);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 194, 194, 0.58)';
    ctx.beginPath();
    ctx.ellipse(62.5, -54.5 + headBob, 2.5, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Dark flared nostril
    ctx.fillStyle = '#180c08';
    ctx.beginPath();
    ctx.ellipse(60.6, -55 + headBob, 1.5, 2.2, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Glossy liquid dark eye with specular catchlight
    ctx.fillStyle = '#090706';
    ctx.beginPath();
    ctx.arc(49.5, -67.5 + headBob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(50.3, -68.3 + headBob, 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Leather headstall bridle (browband, cheek strap & noseband) + brass bit ring
    ctx.strokeStyle = '#2d150a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(45, -75 + headBob);
    ctx.lineTo(54, -55 + headBob);
    ctx.moveTo(46, -73 + headBob);
    ctx.lineTo(52, -70 + headBob);
    ctx.moveTo(55, -59 + headBob);
    ctx.lineTo(62, -52 + headBob);
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(56.5, -52.5 + headBob, 3.0, 0, Math.PI * 2);
    ctx.stroke();

    // Flowing curved leather reins from bit ring sweeping smoothly back to saddle pommel
    ctx.strokeStyle = '#241007';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(55, -52.5 + headBob);
    ctx.quadraticCurveTo(34, -44 + headBob * 0.4, 13, -57);
    ctx.stroke();

    // Translucent river waterline meniscus, bow-wave foam collar & splashes while Warhorse swims!
    if (horseInWater) {
      ctx.restore(); // End chest waterline clip before drawing the foaming water surface meniscus!
      ctx.save();
      ctx.rotate(-pitch);
      // Translucent shallow-teal water veil covering everything below the chest line
      ctx.fillStyle = this.theme.water;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(2, -16, 56, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      // Curving frothy whitewater meniscus wrapping chest, shoulder & flanks at y = -28
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3.0;
      ctx.globalAlpha = 0.94;
      ctx.beginPath();
      ctx.moveTo(-48, -28 + Math.sin(p) * 2.4);
      ctx.quadraticCurveTo(4, -36 + Math.cos(p * 0.6) * 2, 48, -28 - Math.sin(p) * 2.4);
      ctx.stroke();
      // Equine bow-wave crest splashes ahead of chest
      ctx.fillStyle = '#ffffff';
      for (let sp = 0; sp < 4; sp++) {
        const spPhase = Math.sin(p * 1.4 + sp * 1.7);
        if (spPhase < 0) continue;
        ctx.globalAlpha = spPhase * 0.82;
        ctx.beginPath();
        ctx.arc(43 + sp * 5, -29 - spPhase * 8, 2.7 + (sp & 1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawIchigo(ctx: CanvasRenderingContext2D) {
    // Dynamic flowing scarf / Zangetsu bandage ribbon drawn in world coordinates behind Ichigo!
    if (this.scarfNodes.length >= 2) {
      ctx.save();
      ctx.strokeStyle = this.bankaiActive ? '#dc2626' : this.counterBuff ? '#fde047' : '#f8fafc';
      ctx.lineWidth = 6.5;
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

    if (this.isMounted) {
      this.drawHorse25D(ctx, this.px, this.py, this.pz, this.horseFacing, Math.hypot(this.pvx, this.pvy) > 40);
    }

    ctx.save();
    ctx.translate(this.px, this.py);

    // Shrinking ground shadow (or animated surface water ripples when swimming!)
    const shScale = Math.max(0.35, 1 - this.pz / 180);
    if (this.isSwimming) {
      for (let r = 0; r < 2; r++) {
        const rp = (this.elapsed * 0.85 + r * 0.5) % 1;
        ctx.strokeStyle = r === 0 ? '#e0f2fe' : this.theme.waterGlow;
        ctx.globalAlpha = (1 - rp) * 0.72;
        ctx.lineWidth = 2.6 - rp * 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 2, 22 + rp * 26, 9 + rp * 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (!this.isMounted) {
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 28 * shScale, 11 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bankai / Counter / Soul Fever aura ring at feet
    if (this.bankaiActive || this.dangerAlert || this.counterBuff || this.comboCount >= 10) {
      ctx.strokeStyle = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#fde047' : this.comboCount >= 10 ? '#facc15' : '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, (this.isMounted ? 50 : 38) + Math.sin(this.elapsed * 9) * 4, this.isMounted ? 19 : 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const swimMoving = this.isSwimming && Math.hypot(this.pvx, this.pvy) > 35;
    const waveSurfBob = this.isInWaterNow ? Math.sin(this.px * 0.02 - this.elapsed * 2.8) * 3.2 : 0;
    const mountSink = this.isMounted && this.isInWaterNow ? -27 : 0;
    const mountLift = this.isMounted
      ? 28 + mountSink + (this.isInWaterNow ? waveSurfBob + Math.sin(this.swimPhase) * 3.2 : Math.hypot(this.pvx, this.pvy) > 40 ? Math.abs(Math.sin(this.horseGait)) * (this.isGalloping ? 6 : 3) : 0)
      : 0;
    const swimLift = this.isSwimming ? -24 + waveSurfBob + Math.sin(this.swimPhase) * 3.2 : 0;
    ctx.translate(0, -this.pz - mountLift - swimLift);
    const sx = 1 + this.squash * 0.25;
    const sy = 1 - this.squash * 0.22;
    ctx.scale(this.facing * sx, sy);
    if (this.isSwimming) {
      ctx.rotate(swimMoving ? 0.38 : 0.14);
    }

    // Far-side swimming arm (alternating opposite stroke behind torso!)
    if (this.isSwimming) {
      const farReach = Math.sin(this.swimPhase + Math.PI) * (swimMoving ? 15 : 6);
      const farDip = Math.cos(this.swimPhase + Math.PI) * (swimMoving ? 8 : 3.5);
      ctx.strokeStyle = this.bankaiActive ? '#050507' : '#0f1624';
      ctx.lineWidth = 6.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -51);
      ctx.quadraticCurveTo(18 + farReach * 0.5, -52 + farDip, 26 + farReach, -42 + farDip * 0.85);
      ctx.stroke();
      ctx.fillStyle = '#d9ac8a';
      ctx.beginPath();
      ctx.arc(26 + farReach, -42 + farDip * 0.85, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }

    const stride = !this.isMounted && !this.isSwimming && this.grounded && Math.hypot(this.pvx, this.pvy) > 35 ? Math.sin(this.walkPhase) * 10 : 0;

    // White Tabi Socks & Woven Straw Waraji Sandals (submerged softly when swimming or riding through water!)
    const riderSubmergedLegs = this.isSwimming || (this.isMounted && this.isInWaterNow);
    ctx.save();
    if (riderSubmergedLegs) {
      ctx.globalAlpha = this.isSwimming ? 0.26 : 0.42;
      if (this.isMounted) {
        // Clip rider boots slightly below horse's chest waterline when riding through water
        ctx.beginPath();
        ctx.rect(-70, -80, 140, 74);
        ctx.clip();
      }
    }
    for (const [legOff, sDir] of [[-10, 0.45], [5, -0.45]] as const) {
      const flutter = this.isSwimming ? Math.sin(this.swimPhase * 2.2 + (sDir > 0 ? 0 : Math.PI)) * (swimMoving ? 11 : 5) : 0;
      const lx = legOff + stride * sDir + (this.isSwimming ? -flutter * 0.45 : 0);
      const lyKick = this.isSwimming ? flutter * 0.45 : 0;
      // Wide pleated black hakama trouser leg
      ctx.fillStyle = this.bankaiActive ? '#09090b' : '#0f141e';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 4, -32);
      ctx.lineTo(lx + 11, -32);
      ctx.lineTo(lx + 13, -7 + lyKick);
      ctx.lineTo(lx - 7, -7 + lyKick);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Subtle hakama pleat highlight line
      ctx.strokeStyle = '#273248';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx + 3, -30);
      ctx.lineTo(lx + 3, -9 + lyKick);
      ctx.stroke();
      // White tabi ankle/foot
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(lx - 2, -7 + lyKick, 10, 5.5);
      // Straw waraji sole + crimson strap
      ctx.fillStyle = '#c7aa77';
      ctx.fillRect(lx - 3, -2 + lyKick, 13, 3.2);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(lx + 2, -5.5 + lyKick, 4.5, 3);
    }
    ctx.restore();

    // Tailored Shihakusho Kosode Upper Robe
    ctx.fillStyle = this.bankaiActive ? '#09090b' : '#111622';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-17, -58);
    ctx.lineTo(17, -58);
    ctx.lineTo(14, -32);
    ctx.lineTo(-14, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flared kimono sleeve & white cuff
    ctx.fillStyle = this.bankaiActive ? '#09090b' : '#182030';
    ctx.beginPath();
    ctx.moveTo(-16, -56);
    ctx.lineTo(-24, -38);
    ctx.lineTo(-12, -37);
    ctx.lineTo(-8, -50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-19, -40, 6, 4);

    // Crisp White Inner Shitagi V-Collar
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-7, -58);
    ctx.lineTo(0, -45);
    ctx.lineTo(7, -58);
    ctx.lineTo(10, -58);
    ctx.lineTo(0, -41);
    ctx.lineTo(-10, -58);
    ctx.closePath();
    ctx.fill();

    // Wide White Obi Waist Sash + Hanging Cloth Tails
    ctx.fillStyle = this.bankaiActive ? '#dc2626' : '#f4f6f8';
    ctx.fillRect(-15, -36, 30, 6.5);
    ctx.fillRect(-3, -30, 5.5, 11);

    // Iconic Diagonal Crimson Substitute-Shinigami Chest Strap + Silver Clasp!
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(-13, -58);
    ctx.lineTo(12, -34);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-1, -46, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Neck & Sharp Anime Jawline Head
    ctx.fillStyle = '#f2c9a8';
    ctx.fillRect(-4.5, -62, 9, 6);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-10, -76);
    ctx.quadraticCurveTo(0, -83, 11, -76);
    ctx.lineTo(12, -65);
    ctx.quadraticCurveTo(7, -57, 1, -56); // sharp anime chin
    ctx.quadraticCurveTo(-8, -58, -11, -67);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fierce Determined Amber-Brown Eye (white sclera + dark lash + amber iris + sharp brow!)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, -70, 7, 3.6);
    ctx.fillStyle = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#f59e0b' : '#b45309';
    ctx.fillRect(5, -69.8, 3.2, 3.2);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(6, -69.2, 1.4, 2);
    ctx.fillRect(1.5, -70.8, 8, 1.3);
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1.5, -73);
    ctx.lineTo(9.5, -71.2);
    ctx.stroke();

    // Unmistakable Blazing Orange Layered Spiky Ichigo Hair with Sweeping Bangs!
    const hGrad = ctx.createLinearGradient(-12, -94, 14, -66);
    hGrad.addColorStop(0, '#fb923c');
    hGrad.addColorStop(0.55, '#f97316');
    hGrad.addColorStop(1, '#c2410c');
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -66);
    ctx.lineTo(-20, -76);
    ctx.lineTo(-13, -78);
    ctx.lineTo(-16, -90);
    ctx.lineTo(-6, -84);
    ctx.lineTo(-3, -95);
    ctx.lineTo(5, -84);
    ctx.lineTo(13, -92);
    ctx.lineTo(14, -80);
    ctx.lineTo(22, -75);
    ctx.lineTo(13, -69);
    // Signature asymmetrical sweeping bangs across forehead & beside eye
    ctx.lineTo(11, -63);
    ctx.lineTo(6, -71);
    ctx.lineTo(1, -64);
    ctx.lineTo(-2, -71);
    ctx.lineTo(-9, -62);
    ctx.lineTo(-10, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright orange-gold anime sheen highlight arcs
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -83);
    ctx.lineTo(1, -88);
    ctx.moveTo(6, -82);
    ctx.lineTo(12, -86);
    ctx.stroke();

    // ICONIC ZANGETSU / SELECTED WEAPON HELD IN HAND!
    ctx.save();
    ctx.translate(7, -45);
    const swordAngle =
      this.attackTimer > 0
        ? (this.attackCombo === 1 ? -1.4 : -2.2) + (1 - this.attackTimer / this.attackDur) * 3.9
        : -0.95 + Math.sin(this.elapsed * 3) * 0.05;
    ctx.rotate(swordAngle);
    if (this.bankaiActive || this.weaponIndex === 1) {
      // Tensa Zangetsu / Twin Tensa crimson-edged sleek katana!
      ctx.shadowColor = this.weaponIndex === 1 ? '#f43f5e' : '#ef4444';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = this.weaponIndex === 1 ? '#f43f5e' : '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.fillRect(4, -3.5, 86, 7);
      ctx.strokeRect(4, -3.5, 86, 7);
      if (this.weaponIndex === 1) {
        ctx.fillRect(6, -12, 68, 5);
        ctx.strokeRect(6, -12, 68, 5);
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-14, -3, 18, 6);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(2, -9, 4, 18);
    } else if (this.weaponIndex === 2) {
      // Senbonzakura blossom-pink noble katana!
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#fbcfe8';
      ctx.strokeStyle = '#db2777';
      ctx.lineWidth = 2;
      ctx.fillRect(4, -3, 88, 6);
      ctx.strokeRect(4, -3, 88, 6);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(-14, -3, 18, 6);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(2, -8, 4, 16);
    } else if (this.weaponIndex === 3) {
      // Hyorinmaru crystalline ice blade!
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#cffafe';
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2.2;
      ctx.fillRect(4, -3.5, 92, 7);
      ctx.strokeRect(4, -3.5, 92, 7);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-14, -3, 18, 6);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(2, -9, 4, 18);
    } else {
      // Classic Giant Shikai Zangetsu Butcher-Knife Cleaver!
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(72, -16);
      ctx.quadraticCurveTo(86, -4, 90, 2);
      ctx.lineTo(70, 9);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const bGrad = ctx.createLinearGradient(0, -12, 86, -2);
      bGrad.addColorStop(0, '#94a3b8');
      bGrad.addColorStop(0.5, '#f8fafc');
      bGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(2, -10);
      ctx.lineTo(72, -15);
      ctx.lineTo(88, 1);
      ctx.lineTo(66, -3);
      ctx.lineTo(2, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-18, -4.5, 20, 9);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      for (let bx = -14; bx <= -2; bx += 4) {
        ctx.beginPath();
        ctx.moveTo(bx, -4.5);
        ctx.lineTo(bx + 2, 4.5);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Dual-layered glowing crescent slash ribbon during melee attack!
    if (this.attackTimer > 0) {
      const prog = 1 - this.attackTimer / this.attackDur;
      const wep = WEAPONS_25D[this.weaponIndex];
      ctx.strokeStyle = this.bankaiActive ? '#ef4444' : this.counterBuff ? '#fde047' : wep.color;
      ctx.lineWidth = 14 * (1 - prog * 0.5);
      ctx.globalAlpha = 1 - prog;
      ctx.beginPath();
      ctx.arc(8, -42, this.bankaiActive ? 102 : 86 + wep.rangeBonus * 0.4, -1.28, 1.35);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.arc(8, -42, this.bankaiActive ? 96 : 80 + wep.rangeBonus * 0.4, -1.0, 1.15);
      ctx.stroke();
    }

    // Animated near-side freestyle swimming arm + stroke water-entry splashes + submerged waterline meniscus!
    if (this.isSwimming) {
      const armReach = Math.sin(this.swimPhase) * (swimMoving ? 16 : 6.5);
      const armDip = Math.cos(this.swimPhase) * (swimMoving ? 8.5 : 3.5);
      ctx.strokeStyle = this.bankaiActive ? '#09090b' : '#182030';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, -50);
      ctx.quadraticCurveTo(16 + armReach * 0.5, -50 + armDip, 25 + armReach, -40 + armDip * 0.85);
      ctx.stroke();
      ctx.fillStyle = '#f2c9a8';
      ctx.beginPath();
      ctx.arc(25 + armReach, -40 + armDip * 0.85, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic water-entry droplet spray synced to swim strokes
      if (swimMoving) {
        const entryPulse = Math.max(0, Math.sin(this.swimPhase * 2));
        ctx.fillStyle = '#e0f2fe';
        for (let ds = 0; ds < 3; ds++) {
          ctx.globalAlpha = entryPulse * 0.8;
          ctx.beginPath();
          ctx.arc(20 + armReach * 0.7 + ds * 4, -34 - entryPulse * (6 + ds * 2), 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Translucent waterline across lower torso/waist + frothy bow meniscus
      ctx.save();
      ctx.rotate(swimMoving ? -0.38 : -0.14);
      ctx.fillStyle = this.theme.water;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, -17, 31, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(-28, -24 + Math.sin(this.swimPhase) * 2.1);
      ctx.quadraticCurveTo(0, -31, 28, -24 - Math.sin(this.swimPhase) * 2.1);
      ctx.stroke();
      ctx.restore();
    }

    // Wet glossy sheen + clinging/dripping water droplets when soaked or freshly out of water!
    if (this.wetness > 0.05) {
      const wAlpha = Math.min(0.85, this.wetness);
      // Damp specular water highlights on hair spikes, shoulders & hakama
      ctx.save();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineCap = 'round';
      ctx.globalAlpha = wAlpha * 0.58;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-11, -55);
      ctx.lineTo(-14, -42);
      ctx.moveTo(9, -56);
      ctx.lineTo(12, -43);
      ctx.moveTo(-6, -86);
      ctx.lineTo(3, -89);
      ctx.stroke();

      // Clinging water drops sliding down sleeves, robes & spiky hair
      ctx.fillStyle = '#e0f2fe';
      const dripSlots: [number, number, number][] = [
        [-17, -38, 0.0],
        [11, -33, 0.35],
        [-5, -9, 0.68],
        [8, -11, 0.18],
        [-13, -72, 0.52],
        [14, -71, 0.84],
      ];
      for (const [dx, dy, phaseOff] of dripSlots) {
        const dropT = (this.elapsed * 1.9 + phaseOff) % 1;
        const dropY = dy + dropT * 14;
        ctx.globalAlpha = wAlpha * (1 - dropT * 0.7);
        ctx.beginPath();
        ctx.ellipse(dx, dropY, 1.6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private emitHud() {
    const rescuedCount = this.friends.filter((f) => f.rescued).length;
    const boss = this.hollows.find((h) => h.kind === 'boss' && h.alive) ?? null;
    const bossNear = boss && Math.hypot(boss.x - this.px, boss.y - this.py) < 1100;

    let promptText: string | null = null;
    if (this.phase === 'PLAYING' && !this.activeDialogue) {
      if (!this.isMounted && Math.hypot(this.horseX - this.px, this.horseY - this.py) < 120) {
        promptText = 'Press B — Mount Warhorse (Hold Shift to Gallop)';
      }
      for (const inf of this.informants) {
        if (Math.hypot(inf.x - this.px, inf.y - this.py) < 150) {
          promptText = `Press F / RB — Talk to ${inf.name} (${inf.title})`;
          break;
        }
      }
      const allFreed = rescuedCount === this.friends.length;
      if (!promptText && allFreed && Math.hypot(this.px - this.portalX, this.py - this.portalY) < 170) {
        promptText = 'Press F / RB — Enter Senkaimon Portal (Next World!)';
      }
      if (!promptText) {
        for (const p of this.pillars) {
          if (!p.lit && Math.hypot(p.x - this.px, p.y - this.py) < 135) {
            promptText = 'Press F / RB — Ignite Rune Seal Pillar';
            break;
          }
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

    // Subtle proximity cue for essential non-skippable 2.5D world-completion objectives
    let keyCueText: string | null = null;
    let keyCueIntensity = 0;
    let keyCueKind: 'seal' | 'prisoner' | 'informant' | 'boss' | 'portal' | null = null;
    let bestCueDist = Infinity;
    const considerCue = (
      tx: number,
      ty: number,
      maxR: number,
      kind: 'seal' | 'prisoner' | 'informant' | 'boss' | 'portal',
      text: string,
    ) => {
      const d = Math.hypot(tx - this.px, ty - this.py);
      if (d > maxR || d >= bestCueDist) return;
      bestCueDist = d;
      keyCueKind = kind;
      keyCueText = text;
      keyCueIntensity = Math.max(0.18, Math.min(1, 1 - d / maxR));
    };
    if (this.phase === 'PLAYING' && !this.activeDialogue) {
      for (const p of this.pillars) {
        if (!p.lit && p.friendId) {
          considerCue(p.x, p.y, 640, 'seal', 'Essential seal nearby · Break to free ally');
        }
      }
      for (const f of this.friends) {
        if (!f.rescued) {
          const locked = this.pillars.some((p) => p.friendId === f.spec.id && !p.lit);
          considerCue(
            f.spec.x,
            f.spec.y,
            720,
            'prisoner',
            locked
              ? 'Sealed ally · Linked runes must be broken'
              : 'Essential ally · Rescue required to proceed',
          );
        }
      }
      for (const inf of this.informants) {
        if (!inf.talked) {
          considerCue(inf.x, inf.y, 560, 'informant', 'Key lead nearby · Speak to proceed');
        }
      }
      if (bossNear && boss) {
        considerCue(boss.x, boss.y, 920, 'boss', 'Realm guardian · Must be defeated to advance');
      }
      if (rescuedCount === this.friends.length) {
        considerCue(this.portalX, this.portalY, 700, 'portal', 'World gate unsealed · Enter to complete realm');
      }
    }

    const storyStatus = this.getCurrentStoryStatus();
    const storyComp = formatCompass25D(this.px, this.py, storyStatus.targetX, storyStatus.targetY);

    const wep = WEAPONS_25D[this.weaponIndex];
    const visibleTreasures = this.treasures
      .filter((t) => !t.opened && (this.treasuresRevealed || Math.hypot(t.x - this.px, t.y - this.py) < 2800))
      .map((t) => ({ x: t.x, y: t.y, color: '#facc15', kind: 'chest' as const }));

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
      ...visibleTreasures,
      ...this.informants.map((inf) => ({
        x: inf.x,
        y: inf.y,
        color: inf.talked ? '#94a3b8' : '#fbbf24',
        kind: 'informant' as const,
        label: '?',
      })),
      {
        x: storyStatus.targetX,
        y: storyStatus.targetY,
        color: '#fde047',
        kind: 'waypoint' as const,
        label: '★',
      },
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
      keyCueText,
      keyCueIntensity,
      keyCueKind,
      toastText: this.toastText,
      toastSub: this.toastSub,
      isGliding: this.isGliding,
      isMounted: this.isMounted,
      isGalloping: this.isGalloping,
      horseStamina: Math.round(this.horseStamina),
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
      playerHeading: this.radarHeading,
      playerTrail: this.playerTrail.slice(),
      horseX: this.horseX,
      horseY: this.horseY,
      nearestFriend: nearest,
      portalReady: rescuedCount === this.friends.length,
      weaponIndex: this.weaponIndex,
      weaponName: wep.name,
      weaponLevel: this.weaponLevel,
      weaponColor: wep.color,
      treasuresFound: this.treasuresFound,
      totalTreasures: this.treasures.length,
      mapRevealed: this.treasuresRevealed,
      mapPonds: this.ponds,
      mapRiverPoints: this.grandRiver
        ? Array.from({ length: 37 }, (_, i) => {
            const rx = -HALF_W + (i / 36) * (HALF_W * 2);
            return { x: Math.round(rx), y: Math.round(this.grandRiverYAt(rx)) };
          })
        : [],
      mapRiverHalfWidth: this.grandRiver?.halfWidth ?? 245,
      mapRiverName: this.grandRiver?.name ?? 'Grand Karakura River',
      mapHouses: [
        ...this.houses.map((hs) => ({ x: hs.x, y: hs.y, kind: hs.kind })),
        ...this.mazeCenters.map(([mx, my]) => ({ x: mx, y: my, kind: 'teahouse' as const })),
      ],
      minimapItems,
      chapterNumber: storyStatus.chapterNumber,
      chapterTitle: storyStatus.chapterTitle,
      storyObjective: storyStatus.storyObjective,
      storyDirectionHint: storyComp.label,
      storyTargetX: storyStatus.targetX,
      storyTargetY: storyStatus.targetY,
      storyRoutePoints: storyStatus.routePoints,
      activeDialogue: this.activeDialogue,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    window.removeEventListener('blur', this._blur);
    this.canvas.removeEventListener('pointerdown', this._pd);
    window.removeEventListener('pointermove', this._pm);
    window.removeEventListener('pointerup', this._pu);
    window.removeEventListener('pointercancel', this._pu);
    this.canvas.removeEventListener('pointerleave', this._pl);
    this.canvas.removeEventListener('wheel', this._wh);
    this.canvas.removeEventListener('dblclick', this._dc);
    this.canvas.removeEventListener('contextmenu', this._cm);
    this._ro?.disconnect();
    bleachAudio.stopMusic();
  }
}
