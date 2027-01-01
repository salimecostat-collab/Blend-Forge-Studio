import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  AnimeWorld3DSpec,
  BleachDialogueState,
  BleachGamePhase,
  BleachHudSnapshot,
  BleachInputState,
  BleachMapHouse,
  BleachMapLake,
  BleachMinimapEntity,
  BleachRoutePoint,
  BleachStoryCard,
  CrossoverHeroSpec,
  FriendId,
  HollowKind,
} from '../types/bleach';
import { ANIME_WORLDS_3D, getWorld3D } from './bleach3dWorlds';
import { bleachAudio } from './bleachAudio';
import {
  buildBirdRig,
  buildBladeTrapRig,
  buildBoneArch,
  buildCloudCluster,
  buildColosseumArch,
  buildCrepuscularRays,
  buildCrossoverHero,
  buildCrystalSpire,
  buildDojoHall,
  buildFriendCharacter,
  buildGeyserTrapRig,
  buildHollowEnemy,
  buildHollowRiftRig,
  buildIchigoHero,
  buildJapaneseHouse,
  buildLakesideDockAndBoat,
  buildMineTrapRig,
  buildObsidianObelisk,
  buildPagodaTower,
  buildPyramid,
  buildRunePillar,
  buildSecretChestRig,
  buildSecretShrineRig,
  buildSenkaimonPortal,
  buildSkyDome,
  buildSkyscraper,
  buildSoulOrb,
  buildSpikeTrapRig,
  buildSpiritBoostRing,
  buildSpiritualCage,
  buildStoneCottage,
  buildStoneLantern,
  buildTeahouse,
  buildToriiGate,
  buildTravelerNpcRig,
  buildVillageWell,
  buildWarhorseRig,
  buildWatchtower,
  buildWoodenBridge,
  createInteriorMappingMaterial,
  CrossoverHeroRig,
  HeroRig,
  WarhorseRig,
} from './bleachModels';
import { generateWfcDistrict } from './bleachWfc';
import { getHeroAbilityProfile, getIchigoProfile, HeroBlastStyle } from './heroAbilities';
import { BleachVillainSpec, getWorldVillainCommander, villainToPortraitSpec } from './bleachVillains';
import {
  buildClipmapRingGeometry,
  configureTerrainForWorld,
  createBarkBumpTexture,
  createBarkTexture,
  createBrushedSteelTexture,
  createBumpGrainTexture,
  createContactShadowTexture,
  createGrassGrainTexture,
  createLeafCanopyTexture,
  createLeafSprigAlphaTexture,
  createPineFrondAlphaTexture,
  createRockBumpTexture,
  createRockTexture,
  createSoftGlowTexture,
  createWaterRippleTexture,
  createWoodTexture,
  FRIEND_SPECS,
  getActiveFriendSpecs,
  getActiveWorldLayout3D,
  getRegionAt,
  grandRiverCenterZAt,
  grandRiverSlopeAt,
  isInGrandRiverBand,
  terrainColorAt,
  terrainHeightAt,
  TERRAIN_SIZE,
  WATER_LEVEL,
  WORLD_RADIUS,
} from './bleachWorld';

interface FriendState {
  id: FriendId;
  x: number;
  z: number;
  y: number;
  rescued: boolean;
  cageHp: number;
  maxCageHp: number;
  mesh: THREE.Group;
  cage: { group: THREE.Group; shield: THREE.Mesh; beacon: THREE.Mesh; rings: THREE.Mesh[] };
}

interface HollowState {
  id: number;
  name: string;
  kind: HollowKind;
  isBoss: boolean;
  enraged: boolean;
  homeFriendId: FriendId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  chillTimer?: number;
  attackCooldown: number;
  windup: number;
  ceroCharge: number;
  chargeOrb: THREE.Mesh | null;
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  cape?: THREE.Mesh | null;
  auraRing?: THREE.Mesh;
  baseEmissiveColor?: string;
  baseEmissiveIntensity?: number;
  maskMat: THREE.MeshStandardMaterial;
  hpBarFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
}

interface CrossoverNpcState {
  rig: CrossoverHeroRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  attackCooldown: number;
  blastCooldown: number;
  hitFlash: number;
  enraged: boolean;
  walkPhase: number;
}

interface RunePillarState {
  id: number;
  puzzleId: number;
  friendId: FriendId | '';
  x: number;
  y: number;
  z: number;
  lit: boolean;
  color: string;
  group: THREE.Group;
  crystal: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
}

interface SoulOrbState {
  id: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

interface GetsugaWave {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  hitIds: Set<number>;
}

interface StretchyArmAttack {
  group: THREE.Group;
  armMesh: THREE.Mesh;
  fistGroup: THREE.Group;
  auraRing: THREE.Mesh;
  disposables: { dispose: () => void }[];
  originX: number;
  originY: number;
  originZ: number;
  dirX: number;
  dirZ: number;
  sideOffset: number;
  maxLen: number;
  timer: number;
  duration: number;
  dmg: number;
  isHaki: boolean;
  isGear5: boolean;
  fromPlayer: boolean;
  hitIds: Set<number>;
  followOwner: 'player' | 'npc';
  peakBursted: boolean;
}

interface ProjectileOrb {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  fromAlly: boolean;
  damage: number;
  color: string;
}

type WorldObstacle =
  | {
      id: number;
      kind: 'circle';
      x: number;
      z: number;
      r: number;
      minY: number;
      maxY: number;
      solidCover: boolean;
    }
  | {
      id: number;
      kind: 'obb';
      x: number;
      z: number;
      hx: number;
      hz: number;
      cosR: number;
      sinR: number;
      minY: number;
      maxY: number;
      solidCover: boolean;
    };

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface GroundRingVfx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface CloudItem {
  group: THREE.Group;
  speed: number;
}

interface TrapState {
  id: number;
  kind: 'spike' | 'blade' | 'geyser' | 'mine';
  x: number;
  y: number;
  z: number;
  phase: number;
  cycleSpeed: number;
  detonated: boolean;
  group: THREE.Group;
  spikes?: THREE.Group;
  spinner?: THREE.Group;
  pillar?: THREE.Mesh;
  ringMat?: THREE.MeshBasicMaterial;
  orbMat?: THREE.MeshStandardMaterial;
}

interface SecretState {
  id: number;
  kind: 'chest' | 'shrine';
  name: string;
  x: number;
  y: number;
  z: number;
  found: boolean;
  openProgress: number;
  group: THREE.Group;
  lid?: THREE.Group;
  ring?: THREE.Mesh;
  orb?: THREE.Mesh;
  beam: THREE.Mesh;
}

interface BoostRingState {
  id: number;
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirZ: number;
  cooldown: number;
  group: THREE.Group;
  outer: THREE.Mesh;
  inner: THREE.Mesh;
}

interface BirdState {
  centerX: number;
  centerZ: number;
  altitude: number;
  radius: number;
  angle: number;
  speed: number;
  flapPhase: number;
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
}

interface ActiveRiftState {
  x: number;
  y: number;
  z: number;
  timer: number;
  spawned: boolean;
  rig: { group: THREE.Group; core: THREE.Mesh; ring: THREE.Mesh };
}

interface InformantState {
  id: number;
  chapterIndex: number;
  name: string;
  title: string;
  x: number;
  y: number;
  z: number;
  coatColor: string;
  hatColor: string;
  accentColor: string;
  hairColor: string;
  talked: boolean;
  nextStopName: string;
  targetX: number;
  targetZ: number;
  lines: string[];
  lakeIntel: string;
  villainIntel: string;
  group: THREE.Group;
  beacon: THREE.Mesh;
  ring: THREE.Mesh;
}

function formatCompass3D(fx: number, fz: number, tx: number, tz: number) {
  const dx = tx - fx;
  const dz = tz - fz;
  const dist = Math.round(Math.hypot(dx, dz));
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return { cardinal, dist, label: `${cardinal} · ${dist}m` };
}

function makeInformantPortrait(
  name: string,
  title: string,
  accent: string,
  hair: string,
  cloak: string,
): CrossoverHeroSpec {
  return {
    name,
    title,
    role: 'ally',
    robeColor: cloak,
    secondaryColor: '#e2e8f0',
    hairColor: hair,
    skinColor: '#f1d0b5',
    accentColor: accent,
    energyColor: accent,
    accessory: 'hat',
    quoteAlly: 'Safe travels across the realm.',
    quoteRival: 'Stay sharp out there.',
    quoteDefeated: 'The road continues.',
  };
}

interface PuzzleSpec {
  id: number;
  name: string;
  friendId: FriendId | '';
  color: string;
  pillars: [number, number][];
}

const PUZZLE_SPECS: PuzzleSpec[] = [
  {
    id: 0,
    name: 'Northern Shrine Seal',
    friendId: 'rukia',
    color: '#38bdf8',
    pillars: [
      [-26, -195],
      [26, -195],
      [0, -216],
    ],
  },
  {
    id: 1,
    name: 'Western Crystal Seal',
    friendId: 'chad',
    color: '#f59e0b',
    pillars: [
      [-215, -62],
      [-255, -62],
      [-235, -18],
    ],
  },
  {
    id: 2,
    name: 'Citadel War Seal',
    friendId: 'renji',
    color: '#f97316',
    pillars: [
      [-182, 212],
      [-214, 212],
      [-198, 248],
    ],
  },
  {
    id: 3,
    name: 'Eastern Labyrinth Seal',
    friendId: '',
    color: '#22d3ee',
    pillars: [
      [420, 120],
      [456, 120],
      [438, 160],
    ],
  },
  {
    id: 4,
    name: 'Moonveil Relic Seal',
    friendId: '',
    color: '#a855f7',
    pillars: [
      [-480, 420],
      [-444, 420],
      [-462, 462],
    ],
  },
  {
    id: 5,
    name: 'Grand Horizon Seal',
    friendId: '',
    color: '#facc15',
    pillars: [
      [1120, -980],
      [1156, -980],
      [1138, -938],
    ],
  },
];

const WEAPONS_3D = [
  { id: 0, name: 'Zangetsu Cleaver', color: '#38bdf8', dmgMult: 1.0, rangeBoost: 0, cdMult: 1.0 },
  { id: 1, name: 'Twin Tensa Blades', color: '#f43f5e', dmgMult: 0.94, rangeBoost: 0.65, cdMult: 0.76 },
  { id: 2, name: 'Senbonzakura Petal', color: '#f472b6', dmgMult: 1.08, rangeBoost: 1.65, cdMult: 0.94 },
  { id: 3, name: 'Hyorinmaru Frost', color: '#22d3ee', dmgMult: 1.12, rangeBoost: 1.0, cdMult: 1.0 },
] as const;

const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _tmpObj = new THREE.Object3D();

export function emptyBleachInput(): BleachInputState {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    camLeft: false,
    camRight: false,
    jump: false,
    dash: false,
    attack: false,
    getsuga: false,
    bankai: false,
    interact: false,
    lockOn: false,
    sprint: false,
  };
}

export class BleachWorldController {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private windTimeUniform = { value: 0 };
  private petalPoints: THREE.Points | null = null;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;

  private worldGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private worldDisposables: { dispose: () => void }[] = [];
  private entityDisposables: { dispose: () => void }[] = [];

  private currentWorldIndex = 0;
  private currentWorld: AnimeWorld3DSpec = getWorld3D(0);
  private clearedWorlds = new Set<number>();

  private hero!: HeroRig;
  private heroShadow!: THREE.Mesh;
  private playableCompanionRig: CrossoverHeroRig | null = null;
  private playingAsHero = false;
  private worldIntroTimer = 0;
  private commanderSpec: BleachVillainSpec = getWorldVillainCommander(0);
  private commanderState: HollowState | null = null;
  private commanderBlastCd = 2.4;
  private commanderAuraRing: THREE.Mesh | null = null;
  private crossoverNpc: CrossoverNpcState | null = null;
  private portal: { group: THREE.Group; ring: THREE.Mesh; core: THREE.Mesh } | null = null;
  private portalPos = { x: 0, z: 62 };

  private friends: FriendState[] = [];
  private hollows: HollowState[] = [];
  private runePillars: RunePillarState[] = [];
  private solvedPuzzles = new Set<number>();
  private orbs: SoulOrbState[] = [];
  private waves: GetsugaWave[] = [];
  private stretchyArms: StretchyArmAttack[] = [];
  private projectiles: ProjectileOrb[] = [];
  private particles: BurstParticle[] = [];
  private groundRings: GroundRingVfx[] = [];
  private clouds: CloudItem[] = [];
  private traps: TrapState[] = [];
  private secrets: SecretState[] = [];
  private secretsFound = 0;
  private weaponIndex = 0;
  private weaponLevel = 1;
  private treasuresRevealed = false;
  private activeBridges: {
    x: number;
    z: number;
    rotY: number;
    cosR: number;
    sinR: number;
    scaleX: number;
    scaleZ: number;
    halfLen: number;
    halfWidth: number;
  }[] = [];
  private mapHousesList: BleachMapHouse[] = [];
  private mazeCenters3D: [number, number][] = [];
  private boostRings: BoostRingState[] = [];
  private birds: BirdState[] = [];
  private activeRift: ActiveRiftState | null = null;
  private riftCooldown = 26;
  private hitStopTimer = 0;
  private informants: InformantState[] = [];
  private storyStep = 0;
  private lastKeyCueId = '';
  private activeDialogue: BleachDialogueState | null = null;
  private horseRig: WarhorseRig | null = null;
  private isMounted = false;
  private isGalloping = false;
  private horseX = -6.5;
  private horseZ = 18;
  private horseY = 0;
  private horseYaw = 0.25;
  private horseStamina = 100;
  private horseGaitPhase = 0;
  private horseHoofTimer = 0;
  private horseSaddleLift = 0;
  private horseWhistleCooldown = 0;
  private horseTrampleToastCd = 0;
  private leafSprigTex!: THREE.CanvasTexture;
  private pineFrondTex!: THREE.CanvasTexture;

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private bounceLight!: THREE.DirectionalLight;
  private heroFillLight!: THREE.PointLight;
  private sunDisc!: THREE.Mesh;
  private pmremGen!: THREE.PMREMGenerator;
  private activeEnvRT: THREE.WebGLRenderTarget | null = null;
  private skyDomeMesh: THREE.Mesh | null = null;
  private skyDomeMat: THREE.ShaderMaterial | null = null;
  private crepuscularRig: { group: THREE.Group; mat: THREE.ShaderMaterial } | null = null;
  private sunDirNorm = new THREE.Vector3(210, 175, -240).normalize();
  private clipmapLevels: {
    mesh: THREE.Mesh;
    geo: THREE.BufferGeometry;
    snapStep: number;
    lastSnapX: number;
    lastSnapZ: number;
  }[] = [];
  private fogRef: THREE.FogExp2 | null = null;
  private waterMeshes: THREE.Mesh[] = [];
  private waterPlayerVec = new THREE.Vector3(0, 0, 0);
  private waterHeroDirVec = new THREE.Vector4(0, 1, 0, 0);
  private waterTex!: THREE.CanvasTexture;
  private grainTex!: THREE.CanvasTexture;
  private bumpTex!: THREE.CanvasTexture;
  private steelTex!: THREE.CanvasTexture;
  private barkTex!: THREE.CanvasTexture;
  private barkBumpTex!: THREE.CanvasTexture;
  private leafTex!: THREE.CanvasTexture;
  private rockTex!: THREE.CanvasTexture;
  private rockBumpTex!: THREE.CanvasTexture;
  private woodTex!: THREE.CanvasTexture;
  private shadowTex!: THREE.CanvasTexture;
  private glowTex!: THREE.CanvasTexture;
  private weatherPoints: THREE.Points | null = null;
  private dustPoints: THREE.Points | null = null;
  private grassMesh: THREE.InstancedMesh | null = null;
  private citadelLight: THREE.PointLight | null = null;
  private obstacleGrid = new Map<number, WorldObstacle[]>();
  private nextObstacleId = 1;
  private sharedDisposables: { dispose: () => void }[] = [];

  // Shared VFX geometries/materials
  private particleGeo = new THREE.OctahedronGeometry(0.18, 0);
  private ringGeo = new THREE.RingGeometry(0.55, 0.94, 28);
  private orbGeo = new THREE.SphereGeometry(0.56, 10, 10);
  private chargeOrbGeo = new THREE.SphereGeometry(0.48, 10, 10);
  private chargeOrbMat = new THREE.MeshBasicMaterial({
    color: '#ff1e56',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Game state
  private phase: BleachGamePhase = 'TITLE';
  private playerX = 0;
  private playerY = 0;
  private playerZ = 18;
  private playerVx = 0;
  private playerVy = 0;
  private playerVz = 0;
  private playerYaw = 0;
  private playerTrail: { x: number; z: number }[] = [];
  private grounded = true;
  private isGliding = false;
  private gaitPhase = 0;
  private landSquash = 0;
  private isSwimming = false;
  private isInWaterNow = false;
  private wasInWater = false;
  private swimPhase = 0;
  private wetness = 0;
  private lastAppliedWet = -1;
  private waterRippleTimer = 0;
  private waterDripTimer = 0;
  private wetStepTimer = 0;
  private wetToastCd = 0;
  private heroWetMatCache: {
    mat: THREE.MeshStandardMaterial;
    origColor: THREE.Color;
    origRoughness: number;
    origEnv: number;
    origClearcoat?: number;
  }[] = [];
  private companionWetMatCache: {
    mat: THREE.MeshStandardMaterial;
    origColor: THREE.Color;
    origRoughness: number;
    origEnv: number;
    origClearcoat?: number;
  }[] = [];

  private hp = 140;
  private maxHp = 140;
  private reiatsu = 100;
  private maxReiatsu = 100;
  private stamina = 100;
  private maxStamina = 100;
  private bankaiCharge = 0;
  private bankaiActive = false;
  private bankaiTimeLeft = 0;
  private counterBuff = false;
  private perfectDodges = 0;
  private slowMoTimer = 0;
  private slowMoTotal = 0;
  private slowMoScale = 0.28;
  private slowMoCooldown = 0;
  private slowMoLabel: string | null = null;
  private slowMoWasActive = false;
  private idleSec = 0;
  private score = 0;
  private hollowsDefeated = 0;
  private soulOrbsCollected = 0;
  private elapsed = 0;
  private timeOfDay = 0.24;

  private attackTimer = 0;
  private attackDuration = 0.36;
  private attackCombo = 0;
  private comboResetTimer = 0;
  private attackHitIds = new Set<number>();
  private dashTimer = 0;
  private dashCooldown = 0;
  private getsugaCooldown = 0;
  private getsugaPoseTimer = 0;
  private invulnTimer = 0;
  private hitStop = 0;
  private camShake = 0;
  private damageFlash = 0;
  private speedFlash = 0;
  private comboCount = 0;
  private inCombat = false;
  private bankaiEmberTimer = 0;
  private trailTimer = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slashBufferTimer = 0;

  // Gamepad & Virtual Joystick
  private virtualStickX = 0;
  private virtualStickY = 0;
  private gamepadConnected = false;
  private gamepadName: string | null = null;
  private prevGpButtons: Record<number, boolean> = {};
  private lastComboRank = 0;

  // Zelda-style orbit camera
  private cameraYaw = 0;
  private cameraPitch = 0.31;
  private cameraDist = 11.8;
  private manualCamCooldown = 0;
  private southLatchActive = false;
  private southBasisYaw = 0;
  private targetFov = 58;
  private curCamPos = new THREE.Vector3(0, 7, 30);
  private curCamTarget = new THREE.Vector3(0, 2, 18);
  private isLocked = false;
  private lockTargetId: number | null = null; // -999 = Rival Hero NPC

  private toastText: string | null = null;
  private toastSub: string | null = null;
  private toastTimer = 0;
  private storyCard: BleachStoryCard | null = null;
  private storyTimer = 0;
  private pleaShownIds = new Set<FriendId>();

  private prevJump = false;
  private prevAttack = false;
  private prevGetsuga = false;
  private prevBankai = false;
  private prevDash = false;
  private prevLock = false;
  private prevInteract = false;

  private input: BleachInputState = emptyBleachInput();
  private onHudUpdate: (hud: BleachHudSnapshot) => void;
  private onOpenAtlas?: () => void;
  private hudTick = 0;

  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: BleachHudSnapshot) => void,
    onOpenAtlas?: () => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onOpenAtlas = onOpenAtlas;
    this.ringGeo.rotateX(-Math.PI / 2);

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7cc4fa');
    this.fogRef = new THREE.FogExp2('#c5def2', 0.00055);
    this.scene.fog = this.fogRef;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.35, 190000);
    this.renderer.setSize(w, h, false);

    // Hardware HDR Post-Processing: selective cinematic bloom + ACES OutputPass (Astra 6.3 grade!)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.48, 0.91);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    this.pmremGen = new THREE.PMREMGenerator(this.renderer);
    this.pmremGen.compileEquirectangularShader();
    const initEnvRT = this.pmremGen.fromScene(new RoomEnvironment(), 0.04);
    this.activeEnvRT = initEnvRT;
    this.scene.environment = initEnvRT.texture;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.grainTex = createGrassGrainTexture(maxAniso);
    this.bumpTex = createBumpGrainTexture();
    this.steelTex = createBrushedSteelTexture(maxAniso);
    this.barkTex = createBarkTexture(maxAniso);
    this.barkBumpTex = createBarkBumpTexture();
    this.leafTex = createLeafCanopyTexture(maxAniso);
    this.leafSprigTex = createLeafSprigAlphaTexture(maxAniso);
    this.pineFrondTex = createPineFrondAlphaTexture(maxAniso);
    this.rockTex = createRockTexture(maxAniso);
    this.rockBumpTex = createRockBumpTexture();
    this.woodTex = createWoodTexture(maxAniso);
    this.shadowTex = createContactShadowTexture();
    this.waterTex = createWaterRippleTexture();
    this.glowTex = createSoftGlowTexture();
    this.sharedDisposables.push(
      this.grainTex,
      this.bumpTex,
      this.steelTex,
      this.barkTex,
      this.barkBumpTex,
      this.leafTex,
      this.leafSprigTex,
      this.pineFrondTex,
      this.rockTex,
      this.rockBumpTex,
      this.woodTex,
      this.shadowTex,
      this.waterTex,
      this.glowTex,
    );

    this.setupLighting();
    this.scene.add(this.worldGroup);
    this.scene.add(this.entityGroup);

    // Persistent Hero Ichigo rig
    this.hero = buildIchigoHero(this.steelTex);
    this.scene.add(this.hero.root);
    this.cacheHeroWetMaterials();

    const shGeo = new THREE.PlaneGeometry(3.0, 3.0);
    shGeo.rotateX(-Math.PI / 2);
    const shMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    });
    this.heroShadow = new THREE.Mesh(shGeo, shMat);
    this.scene.add(this.heroShadow);
    this.sharedDisposables.push(shGeo, shMat);

    this.loadWorld(0, false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();
    this.lastTime = performance.now();
    this.scheduleNext(true);
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight('#cce8ff', '#4a5d32', 1.08);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffe8ba', 2.65);
    this.sunLight.position.set(85, 115, 55);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    this.sunLight.shadow.radius = 2.8;
    // Tight follow-player shadow frustum = ultra crisp shadows anywhere in the 40× world!
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.028;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#7ec8ff', 0.98);
    this.rimLight.position.set(-70, 52, -90);
    this.scene.add(this.rimLight);

    // Subtle warm ground-bounce fill for realistic multi-bounce outdoor shading
    this.bounceLight = new THREE.DirectionalLight('#f8d5a8', 0.42);
    this.bounceLight.position.set(25, -40, 30);
    this.scene.add(this.bounceLight);

    // Dedicated cinematic follow-hero fill light so faces, eyes, hair sheen & fabric pleats read naturally!
    this.heroFillLight = new THREE.PointLight('#fff6eb', 2.6, 22, 1.5);
    this.heroFillLight.position.set(2, 4, 22);
    this.scene.add(this.heroFillLight);

    const skyDome = buildSkyDome();
    this.skyDomeMesh = skyDome;
    this.skyDomeMat = skyDome.material as THREE.ShaderMaterial;
    (this.skyDomeMat.uniforms.sunDir.value as THREE.Vector3).copy(this.sunDirNorm);
    this.scene.add(skyDome);

    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(720, 28, 24),
      new THREE.MeshBasicMaterial({ color: '#fffbe0', fog: false }),
    );
    this.sunDisc.position.copy(this.sunDirNorm).multiplyScalar(24000);
    this.scene.add(this.sunDisc);

    // Volumetric Crepuscular Rays (Sun God Rays) fanning down from the solar direction
    this.crepuscularRig = buildCrepuscularRays();
    this.crepuscularRig.group.position.copy(this.sunDirNorm).multiplyScalar(4200);
    this.crepuscularRig.group.scale.setScalar(4.2);
    this.crepuscularRig.group.lookAt(0, 0, 0);
    this.scene.add(this.crepuscularRig.group);

    // Floating sunlit ambient motes around the hero for atmospheric depth
    const dustCount = 160;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 68;
      dustPos[i * 3 + 1] = Math.random() * 14;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 68;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#fff5d1',
      size: 0.42,
      map: this.glowTex,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);
    this.sharedDisposables.push(dustGeo, dustMat);

    // Drifting blossom petals / autumn leaves / spirit wisps around Ichigo for serene beauty!
    const petalCount = 120;
    const petalPos = new Float32Array(petalCount * 3);
    for (let i = 0; i < petalCount; i++) {
      petalPos[i * 3] = (Math.random() - 0.5) * 90;
      petalPos[i * 3 + 1] = Math.random() * 24 + 1.5;
      petalPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
    const petalMat = new THREE.PointsMaterial({
      color: '#fbcfe8',
      size: 0.62,
      map: this.glowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.petalPoints = new THREE.Points(petalGeo, petalMat);
    this.scene.add(this.petalPoints);
    this.sharedDisposables.push(petalGeo, petalMat);
  }

  private clearGroup(grp: THREE.Group, disposables: { dispose: () => void }[]) {
    while (grp.children.length > 0) grp.remove(grp.children[0]);
    for (const d of disposables) d.dispose();
    disposables.length = 0;
  }

  public loadWorld(index: number, keepPlaying = true) {
    const n = ANIME_WORLDS_3D.length;
    this.currentWorldIndex = ((index % n) + n) % n;
    this.currentWorld = getWorld3D(this.currentWorldIndex);
    const w = this.currentWorld;

    configureTerrainForWorld(w);
    bleachAudio.setWorldMood(w.moodIndex);

    // Clear previous world geometry & entities
    this.clearGroup(this.worldGroup, this.worldDisposables);
    this.clearGroup(this.entityGroup, this.entityDisposables);
    this.clouds = [];
    this.waterMeshes = [];
    this.waterPlayerVec.set(0, 0, 0);
    this.waterHeroDirVec.set(0, 1, 0, 0);
    this.clipmapLevels = [];
    this.weatherPoints = null;
    this.grassMesh = null;
    this.citadelLight = null;
    this.crossoverNpc = null;
    this.portal = null;
    this.friends = [];
    this.hollows = [];
    this.runePillars = [];
    this.solvedPuzzles.clear();
    this.orbs = [];
    this.waves = [];
    for (const sa of this.stretchyArms) {
      sa.disposables.forEach((d) => d.dispose());
    }
    this.stretchyArms = [];
    this.projectiles = [];
    this.particles = [];
    this.groundRings = [];
    this.traps = [];
    this.secrets = [];
    this.secretsFound = 0;
    this.treasuresRevealed = false;
    this.activeBridges = [];
    this.mapHousesList = [];
    this.boostRings = [];
    this.birds = [];
    this.activeRift = null;
    this.riftCooldown = 26;
    this.hitStopTimer = 0;
    this.informants = [];
    this.storyStep = 0;
    this.activeDialogue = null;
    this.horseRig = null;
    this.isMounted = false;
    this.isGalloping = false;
    this.horseStamina = 100;
    this.horseSaddleLift = 0;
    this.horseX = -6.5;
    this.horseZ = 18;
    this.horseYaw = 0.25;
    this.playerTrail = [];
    this.isSwimming = false;
    this.isInWaterNow = false;
    this.wasInWater = false;
    this.swimPhase = 0;
    this.wetness = 0;
    this.lastAppliedWet = -1;
    this.waterRippleTimer = 0;
    this.waterDripTimer = 0;
    this.wetStepTimer = 0;
    this.companionWetMatCache = [];
    this.applyWetnessToHero(0);
    this.obstacleGrid.clear();
    this.nextObstacleId = 1;

    // Atmosphere & lighting colors themed to this animated series world
    this.scene.background = new THREE.Color(w.skyMid);
    this.hemiLight.color.set(w.hemiSky);
    this.hemiLight.groundColor.set(w.hemiGround);
    this.sunLight.color.set(w.sunColor);
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.set(w.sunColor);
    if (this.skyDomeMat) {
      (this.skyDomeMat.uniforms.topColor.value as THREE.Color).set(w.skyTop);
      (this.skyDomeMat.uniforms.midColor.value as THREE.Color).set(w.skyMid);
      (this.skyDomeMat.uniforms.horizonColor.value as THREE.Color).set(w.skyHorizon);
      (this.skyDomeMat.uniforms.sunGlowColor.value as THREE.Color).set(w.sunColor);
    }
    if (this.fogRef) {
      this.fogRef.color.set(w.fogColor);
      // Layered RDR2 atmospheric aerial haze separating foreground groves, mid ridges & distant blue-gold peaks
      this.fogRef.density = Math.max(0.00014, w.fogDensity * 0.14);
    }
    this.bakeWorldIBL(w);
    this.buildWorldTerrain(w);
    if (this.petalPoints) {
      const pMat = this.petalPoints.material as THREE.PointsMaterial;
      pMat.color.set(w.treeSecondary).lerp(new THREE.Color('#fff5f7'), 0.42);
      pMat.opacity = getActiveWorldLayout3D().floraStyle === 'dead' ? 0.35 : 0.76;
    }
    this.spawnWorldEntities(w);

    if (keepPlaying) {
      this.phase = 'PLAYING';
      this.worldIntroTimer = 6.2;
      bleachAudio.play('worldShift');
      const roleNote =
        w.hero.role === 'ally'
          ? `Ally: ${w.hero.name} fights with you!`
          : `Rival: ${w.hero.name} challenges you!`;
      this.showToast(`World ${w.index + 1}/40: ${w.name}`, `${w.series} · ${roleNote}`);
      this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, w.hero.accentColor, 14, 0.8);
      this.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, w.hero.energyColor, 26, 12);
    }
    this.emitHud();
  }

  private refreshClipmapLevel(
    lvl: {
      mesh: THREE.Mesh;
      geo: THREE.BufferGeometry;
      snapStep: number;
      lastSnapX: number;
      lastSnapZ: number;
    },
    snapX: number,
    snapZ: number,
    w: AnimeWorld3DSpec,
  ) {
    lvl.lastSnapX = snapX;
    lvl.lastSnapZ = snapZ;
    lvl.mesh.position.set(snapX, 0, snapZ);

    const pos = lvl.geo.attributes.position as THREE.BufferAttribute;
    const col = lvl.geo.attributes.color as THREE.BufferAttribute;
    const uv = lvl.geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = lx + snapX;
      const wz = lz + snapZ;
      const h = terrainHeightAt(wx, wz);
      pos.setY(i, h);
      uv.setXY(i, wx * 0.028, wz * 0.028);
      terrainColorAt(wx, wz, h, _tmpColor, w);
      col.setXYZ(i, _tmpColor.r, _tmpColor.g, _tmpColor.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    uv.needsUpdate = true;
    lvl.geo.computeVertexNormals();
  }

  private updateClipmaps(force: boolean) {
    if (this.clipmapLevels.length === 0) return;
    const w = this.currentWorld;
    for (const lvl of this.clipmapLevels) {
      const snapX = Math.round(this.playerX / lvl.snapStep) * lvl.snapStep;
      const snapZ = Math.round(this.playerZ / lvl.snapStep) * lvl.snapStep;
      if (force || snapX !== lvl.lastSnapX || snapZ !== lvl.lastSnapZ) {
        this.refreshClipmapLevel(lvl, snapX, snapZ, w);
      }
    }
  }

  /**
   * Dynamic Outdoor Sky Image-Based Lighting (IBL) baked into a PMREM cubemap from the
   * active world's Rayleigh sky dome, glowing solar disk, and biome ground bounce hemisphere!
   */
  private bakeWorldIBL(w: AnimeWorld3DSpec) {
    if (!this.pmremGen) return;
    const iblScene = new THREE.Scene();

    const iblSky = buildSkyDome();
    const iblSkyMat = iblSky.material as THREE.ShaderMaterial;
    (iblSkyMat.uniforms.topColor.value as THREE.Color).set(w.skyTop);
    (iblSkyMat.uniforms.midColor.value as THREE.Color).set(w.skyMid);
    (iblSkyMat.uniforms.horizonColor.value as THREE.Color).set(w.skyHorizon);
    (iblSkyMat.uniforms.sunGlowColor.value as THREE.Color).set(w.sunColor);
    (iblSkyMat.uniforms.sunDir.value as THREE.Vector3).copy(this.sunDirNorm);
    iblSky.scale.setScalar(0.015);
    iblScene.add(iblSky);

    // Bright emissive solar hotspot so steel blades, armor & water catch sharp sun reflections
    const sunSpotGeo = new THREE.SphereGeometry(4.5, 10, 10);
    const sunSpotMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(w.sunColor).multiplyScalar(2.6),
    });
    const sunSpot = new THREE.Mesh(sunSpotGeo, sunSpotMat);
    sunSpot.position.copy(this.sunDirNorm).multiplyScalar(32);
    iblScene.add(sunSpot);

    // Ground bounce hemisphere below horizon so shadowed undersides inherit biome color
    const groundGeo = new THREE.SphereGeometry(40, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
    const groundMat = new THREE.MeshBasicMaterial({
      color: w.hemiGround,
      side: THREE.BackSide,
    });
    const groundBowl = new THREE.Mesh(groundGeo, groundMat);
    iblScene.add(groundBowl);

    const newEnvRT = this.pmremGen.fromScene(iblScene, 0.025);
    this.scene.environment = newEnvRT.texture;
    if (this.activeEnvRT) this.activeEnvRT.dispose();
    this.activeEnvRT = newEnvRT;

    iblSky.geometry.dispose();
    iblSkyMat.dispose();
    sunSpotGeo.dispose();
    sunSpotMat.dispose();
    groundGeo.dispose();
    groundMat.dispose();
  }

  private obsCellKey(cx: number, cz: number): number {
    return ((cx + 2048) << 12) | ((cz + 2048) & 0xfff);
  }

  private registerObstacle(obs: WorldObstacle, boundR: number) {
    const cellSize = 48;
    const minCx = Math.floor((obs.x - boundR) / cellSize);
    const maxCx = Math.floor((obs.x + boundR) / cellSize);
    const minCz = Math.floor((obs.z - boundR) / cellSize);
    const maxCz = Math.floor((obs.z + boundR) / cellSize);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = this.obsCellKey(cx, cz);
        let bucket = this.obstacleGrid.get(key);
        if (!bucket) {
          bucket = [];
          this.obstacleGrid.set(key, bucket);
        }
        bucket.push(obs);
      }
    }
  }

  private addCircleObstacle(
    x: number,
    z: number,
    r: number,
    minY: number,
    maxY: number,
    solidCover = true,
  ) {
    if (r <= 0.05) return;
    this.registerObstacle(
      { id: this.nextObstacleId++, kind: 'circle', x, z, r, minY, maxY, solidCover },
      r,
    );
  }

  private addBoxObstacle(
    x: number,
    z: number,
    hx: number,
    hz: number,
    rotY: number,
    minY: number,
    maxY: number,
    solidCover = true,
  ) {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    this.registerObstacle(
      { id: this.nextObstacleId++, kind: 'obb', x, z, hx, hz, cosR, sinR, minY, maxY, solidCover },
      Math.hypot(hx, hz),
    );
  }

  private addLandmarkObstacle(
    x: number,
    y: number,
    z: number,
    scale: number,
    rotY: number,
    kind: string,
  ) {
    switch (kind) {
      case 'pyramid':
        this.addBoxObstacle(x, z, 15.6 * scale, 15.6 * scale, rotY + Math.PI / 4, y - 1, y + 28 * scale);
        break;
      case 'crystal':
        this.addCircleObstacle(x, z, 5.2 * scale, y - 1, y + 26 * scale);
        break;
      case 'skyscraper':
        this.addBoxObstacle(x, z, 7.2, 7.2, rotY, y - 1, y + 54 * scale);
        break;
      case 'colosseum': {
        for (let i = 0; i < 6; i++) {
          const a = (i / 5) * Math.PI * 1.3;
          const lx = Math.cos(a) * 20 * scale;
          const lz = Math.sin(a) * 20 * scale;
          const wx = x + lx * Math.cos(rotY) + lz * Math.sin(rotY);
          const wz = z - lx * Math.sin(rotY) + lz * Math.cos(rotY);
          this.addCircleObstacle(wx, wz, 2.2 * scale, y - 1, y + 14 * scale);
        }
        break;
      }
      case 'dojo':
        this.addBoxObstacle(x, z, 11.2, 8.2, rotY, y - 1, y + 16);
        break;
      case 'bone_arch': {
        for (const sx of [-13.5 * scale, 13.5 * scale]) {
          const wx = x + sx * Math.cos(rotY);
          const wz = z - sx * Math.sin(rotY);
          this.addCircleObstacle(wx, wz, 1.8 * scale, y - 1, y + 13 * scale);
        }
        break;
      }
      case 'watchtower':
        this.addCircleObstacle(x, z, 5.6, y - 1, y + 28);
        break;
      case 'obelisk':
        this.addCircleObstacle(x, z, 2.8, y - 1, y + 24);
        break;
      case 'torii': {
        const s = 2.4 * scale;
        for (const sx of [-3.6 * s, 3.6 * s]) {
          const wx = x + sx * Math.cos(rotY);
          const wz = z - sx * Math.sin(rotY);
          this.addCircleObstacle(wx, wz, 0.72 * s, y - 1, y + 9.2 * s);
        }
        break;
      }
      default:
        this.addBoxObstacle(x, z, 10.2, 10.2, rotY, y - 1, y + 34);
        break;
    }
  }

  private getBridgeSurfaceAndCollision(
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ): { x: number; z: number; floorBoostY: number; hitSolid: boolean } {
    let rx = x;
    let rz = z;
    let floorBoostY = -1e6;
    let hitSolid = false;

    for (const b of this.activeBridges) {
      const dx = rx - b.x;
      const dz = rz - b.z;
      const lx = dx * b.cosR - dz * b.sinR;
      const lz = dx * b.sinR + dz * b.cosR;
      if (Math.abs(lx) > b.halfLen + radius || Math.abs(lz) > b.halfWidth + radius + 1.2) continue;

      const u = THREE.MathUtils.clamp(lx / b.scaleX, -25, 25);
      const deckY = WATER_LEVEL + 0.3 + Math.cos((u / 25) * (Math.PI / 2)) * 3.8 + 0.22;

      if (y >= deckY - 2.35) {
        if (Math.abs(lz) < 3.86 * b.scaleZ) {
          floorBoostY = Math.max(floorBoostY, deckY);
        }
        // Solid bridge side-railings prevent falling or clipping through bridge sides
        const railZ = 3.9 * b.scaleZ;
        const halfRail = 0.42;
        if (y < deckY + 2.65 && Math.abs(lx) < b.halfLen - 0.3) {
          const absLz = Math.abs(lz);
          if (Math.abs(absLz - railZ) < halfRail + radius) {
            hitSolid = true;
            const signZ = lz >= 0 ? 1 : -1;
            const pushDir = absLz < railZ ? -signZ : signZ;
            const targetLz = signZ * railZ + pushDir * (halfRail + radius);
            const plz = targetLz - lz;
            rx += plz * b.sinR;
            rz += plz * b.cosR;
          }
        }
        if (y <= deckY + 0.45 && Math.abs(lz) < b.halfWidth + radius) {
          hitSolid = true;
        }
      } else if (y + height > WATER_LEVEL - 4.0 && Math.abs(lz) < b.halfWidth + radius) {
        // Solid under-bridge pilings & lower deck block horizontal penetration from water
        hitSolid = true;
        const penX = b.halfLen + radius - Math.abs(lx);
        const penZ = b.halfWidth + radius - Math.abs(lz);
        let plx = 0;
        let plz = 0;
        if (penX < penZ) plx = lx >= 0 ? penX : -penX;
        else plz = lz >= 0 ? penZ : -penZ;
        rx += plx * b.cosR + plz * b.sinR;
        rz += -plx * b.sinR + plz * b.cosR;
      }
    }
    return { x: rx, z: rz, floorBoostY, hitSolid };
  }

  private resolveWorldObstacles(
    x: number,
    y: number,
    z: number,
    radius: number,
    height = 2.2,
  ): { x: number; z: number; floorBoostY: number } {
    const cellSize = 48;
    const cx0 = Math.floor((x - radius - 2) / cellSize);
    const cx1 = Math.floor((x + radius + 2) / cellSize);
    const cz0 = Math.floor((z - radius - 2) / cellSize);
    const cz1 = Math.floor((z + radius + 2) / cellSize);

    let rx = x;
    let rz = z;
    let floorBoostY = -1e6;
    const seen = new Set<number>();
    const candidates: WorldObstacle[] = [];

    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const bucket = this.obstacleGrid.get(this.obsCellKey(cx, cz));
        if (!bucket) continue;
        for (const obs of bucket) {
          if (seen.has(obs.id)) continue;
          seen.add(obs.id);
          candidates.push(obs);
        }
      }
    }

    for (let pass = 0; pass < 2; pass++) {
      const bRes = this.getBridgeSurfaceAndCollision(rx, y, rz, radius, height);
      rx = bRes.x;
      rz = bRes.z;
      floorBoostY = Math.max(floorBoostY, bRes.floorBoostY);

      for (const obs of candidates) {
        if (y + height < obs.minY) continue;
        if (obs.kind === 'circle') {
          const dx = rx - obs.x;
          const dz = rz - obs.z;
          const minD = obs.r + radius;
          const d2 = dx * dx + dz * dz;
          if (y >= obs.maxY - 0.55) {
            if (d2 < (obs.r + radius * 0.45) ** 2) {
              floorBoostY = Math.max(floorBoostY, obs.maxY);
            }
            continue;
          }
          if (d2 < minD * minD) {
            const d = Math.sqrt(d2);
            if (d > 1e-4) {
              const push = minD - d;
              rx += (dx / d) * push;
              rz += (dz / d) * push;
            } else {
              rx += minD;
            }
          }
        } else {
          const dx = rx - obs.x;
          const dz = rz - obs.z;
          const lx = dx * obs.cosR - dz * obs.sinR;
          const lz = dx * obs.sinR + dz * obs.cosR;
          if (y >= obs.maxY - 0.55) {
            if (Math.abs(lx) < obs.hx + radius * 0.35 && Math.abs(lz) < obs.hz + radius * 0.35) {
              floorBoostY = Math.max(floorBoostY, obs.maxY);
            }
            continue;
          }
          const clx = Math.max(-obs.hx, Math.min(obs.hx, lx));
          const clz = Math.max(-obs.hz, Math.min(obs.hz, lz));
          const dlx = lx - clx;
          const dlz = lz - clz;
          const d2 = dlx * dlx + dlz * dlz;
          if (Math.abs(lx) < obs.hx && Math.abs(lz) < obs.hz) {
            const penX = obs.hx - Math.abs(lx) + radius;
            const penZ = obs.hz - Math.abs(lz) + radius;
            let plx = 0;
            let plz = 0;
            if (penX < penZ) plx = lx >= 0 ? penX : -penX;
            else plz = lz >= 0 ? penZ : -penZ;
            rx += plx * obs.cosR + plz * obs.sinR;
            rz += -plx * obs.sinR + plz * obs.cosR;
          } else if (d2 < radius * radius) {
            const d = Math.sqrt(d2);
            const push = radius - d;
            const nx = d > 1e-4 ? dlx / d : 1;
            const nz = d > 1e-4 ? dlz / d : 0;
            const plx = nx * push;
            const plz = nz * push;
            rx += plx * obs.cosR + plz * obs.sinR;
            rz += -plx * obs.sinR + plz * obs.cosR;
          }
        }
      }

      // Dynamic collision against active sealed friend cages (opens once broken!)
      for (const fr of this.friends) {
        if (fr.rescued || fr.cageHp <= 0) continue;
        const dx = rx - fr.x;
        const dz = rz - fr.z;
        const cageR = 2.85;
        const minD = cageR + radius;
        const d2 = dx * dx + dz * dz;
        if (y >= fr.y + 4.4) continue;
        if (d2 < minD * minD) {
          const d = Math.sqrt(d2);
          if (d > 1e-4) {
            const push = minD - d;
            rx += (dx / d) * push;
            rz += (dz / d) * push;
          } else {
            rz += minD;
          }
        }
      }

      // Solid un-penetrable parked Warhorse (3 overlapping body spheres along oriented spine)
      if (!this.isMounted && this.horseRig && y < this.horseY + 2.45 && y + height > this.horseY - 0.5) {
        const fwdX = -Math.sin(this.horseYaw);
        const fwdZ = -Math.cos(this.horseYaw);
        const spineOffsets = [-0.82, 0, 0.82];
        const spineRadii = [0.82, 0.88, 0.86];
        for (let si = 0; si < 3; si++) {
          const sx = this.horseX + fwdX * spineOffsets[si];
          const sz = this.horseZ + fwdZ * spineOffsets[si];
          const dx = rx - sx;
          const dz = rz - sz;
          const minD = spineRadii[si] + radius;
          const d2 = dx * dx + dz * dz;
          if (d2 < minD * minD) {
            const d = Math.sqrt(d2);
            if (d > 1e-4) {
              const push = minD - d;
              rx += (dx / d) * push;
              rz += (dz / d) * push;
            } else {
              // Push cleanly to the horse's left flank if overlapping center exactly
              rx -= Math.cos(this.horseYaw) * minD;
              rz += Math.sin(this.horseYaw) * minD;
            }
          }
        }
      }
    }

    return { x: rx, z: rz, floorBoostY };
  }

  private hitsSolidObstacle(x: number, y: number, z: number, radius = 0.4): boolean {
    if (this.getBridgeSurfaceAndCollision(x, y, z, radius, 0.5).hitSolid) return true;
    const cellSize = 48;
    const cx = Math.floor(x / cellSize);
    const cz = Math.floor(z / cellSize);
    for (let dxC = -1; dxC <= 1; dxC++) {
      for (let dzC = -1; dzC <= 1; dzC++) {
        const bucket = this.obstacleGrid.get(this.obsCellKey(cx + dxC, cz + dzC));
        if (!bucket) continue;
        for (const obs of bucket) {
          if (!obs.solidCover || y < obs.minY || y > obs.maxY) continue;
          if (obs.kind === 'circle') {
            const dx = x - obs.x;
            const dz = z - obs.z;
            if (dx * dx + dz * dz < (obs.r + radius) ** 2) return true;
          } else {
            const dx = x - obs.x;
            const dz = z - obs.z;
            const lx = dx * obs.cosR - dz * obs.sinR;
            const lz = dx * obs.sinR + dz * obs.cosR;
            if (Math.abs(lx) < obs.hx + radius && Math.abs(lz) < obs.hz + radius) return true;
          }
        }
      }
    }
    return false;
  }

  private buildWorldTerrain(w: AnimeWorld3DSpec) {
    // 3-Tier Nested Geometry Clipmaps with real-time GPU Texture Splatting + Tomb Raider underwater caustics!
    const rockTexRef = this.rockTex;
    const waterTexRef = this.waterTex;
    const terrainTimeRef = this.windTimeUniform;
    const hasWaterVal = 1.0;
    const snowColorVal = new THREE.Color(w.groundHigh).lerp(new THREE.Color('#eef2f6'), 0.65);
    const shoreColorVal = new THREE.Color(w.pathColor).multiplyScalar(0.72);
    const cliffColorVal = new THREE.Color(w.rockColor).multiplyScalar(0.95);
    const deepBedTint = new THREE.Color(w.waterColor).lerp(new THREE.Color('#04262c'), 0.62);

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.grainTex,
      bumpMap: this.bumpTex,
      bumpScale: 0.62,
      roughness: 0.88,
      metalness: w.id === 'digital_core' ? 0.25 : 0.04,
      envMapIntensity: 0.92,
    });

    // GPU World-Space Texture Splatting: blend grass/soil, triplanar cliff strata, shoreline sand, underwater caustics & wet gloss!
    terrainMat.onBeforeCompile = (shader) => {
      shader.uniforms.uRockMap = { value: rockTexRef };
      shader.uniforms.uWaterTex = { value: waterTexRef };
      shader.uniforms.uTime = terrainTimeRef;
      shader.uniforms.uHasWater = { value: hasWaterVal };
      shader.uniforms.uWaterLevel = { value: WATER_LEVEL };
      shader.uniforms.uSnowColor = { value: snowColorVal };
      shader.uniforms.uShoreColor = { value: shoreColorVal };
      shader.uniforms.uCliffColor = { value: cliffColorVal };
      shader.uniforms.uDeepBedTint = { value: deepBedTint };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          varying vec3 vSplatWorldPos;
          varying vec3 vSplatWorldNormal;
          `,
        )
        .replace(
          '#include <worldpos_vertex>',
          `
          #include <worldpos_vertex>
          vSplatWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vSplatWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
          `,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform sampler2D uRockMap;
          uniform sampler2D uWaterTex;
          uniform float uTime;
          uniform float uHasWater;
          uniform float uWaterLevel;
          uniform vec3 uSnowColor;
          uniform vec3 uShoreColor;
          uniform vec3 uCliffColor;
          uniform vec3 uDeepBedTint;
          varying vec3 vSplatWorldPos;
          varying vec3 vSplatWorldNormal;
          `,
        )
        .replace(
          '#include <map_fragment>',
          `
          #ifdef USE_MAP
            // Multi-octave organic world-space variation (lush emerald meadow, golden prairie, damp forest loam & scree)
            vec2 wpXZ = vSplatWorldPos.xz;
            vec4 macroGrass = texture2D(map, wpXZ * 0.009);
            vec4 microGrass = texture2D(map, wpXZ * 0.068);
            vec3 grassSample = mix(macroGrass.rgb, microGrass.rgb, 0.56);

            float fbmA = sin(wpXZ.x * 0.0052 + sin(wpXZ.y * 0.0041) * 1.6) * cos(wpXZ.y * 0.0047);
            float fbmB = sin(wpXZ.x * 0.017 - wpXZ.y * 0.013) * 0.5 + cos(wpXZ.x * 0.0088 + wpXZ.y * 0.0115) * 0.5;
            float prairiePatch = smoothstep(0.1, 0.72, fbmA * 0.6 + fbmB * 0.45);
            float loamPatch = smoothstep(0.22, 0.8, -fbmA * 0.55 + fbmB * 0.5) * smoothstep(26.0, 2.0, vSplatWorldPos.y);

            vec3 baseGround = diffuseColor.rgb * grassSample;
            vec3 goldenPrairie = baseGround * vec3(1.24, 1.06, 0.66) + vec3(0.03, 0.022, 0.0);
            vec3 forestLoam = baseGround * vec3(0.58, 0.5, 0.36);
            vec3 organicGround = mix(baseGround, goldenPrairie, prairiePatch * 0.56);
            organicGround = mix(organicGround, forestLoam, loamPatch * 0.46);

            // Slope-driven triplanar cliff rock texture splatting + dusty scree transition skirt
            float slope = 1.0 - clamp(vSplatWorldNormal.y, 0.0, 1.0);
            float screeWeight = smoothstep(0.09, 0.24, slope);
            float cliffWeight = smoothstep(0.16, 0.44, slope);
            vec3 rockX = texture2D(uRockMap, vSplatWorldPos.zy * 0.032).rgb;
            vec3 rockZ = texture2D(uRockMap, vSplatWorldPos.xy * 0.032).rgb;
            vec3 rockSample = mix(rockZ, rockX, abs(vSplatWorldNormal.x)) * uCliffColor * 1.18;
            vec3 screeCol = mix(rockSample * 0.88, forestLoam * 1.18, 0.35);

            // Elevation-driven crisp alpine snow clinging to ridges & flat shelves (vertical cliffs stay granite!)
            float peakHeight = smoothstep(52.0, 148.0, vSplatWorldPos.y) * smoothstep(0.56, 0.14, slope);

            vec3 splatted = mix(organicGround, screeCol, screeWeight * 0.52);
            splatted = mix(splatted, rockSample, cliffWeight * 0.94);
            splatted = mix(splatted, uSnowColor * (0.88 + 0.12 * microGrass.r), peakHeight * 0.88);

            // Wet glossy darkened shoreline pebbles, riverbed stones & Tomb Raider submerged sun caustics!
            if (uHasWater > 0.5) {
              float shoreBand = 1.0 - smoothstep(uWaterLevel - 1.5, uWaterLevel + 5.2, vSplatWorldPos.y);
              float wetEdge = 1.0 - smoothstep(uWaterLevel - 0.5, uWaterLevel + 2.3, vSplatWorldPos.y);
              vec3 pebbleGrain = texture2D(uRockMap, wpXZ * 0.085).rgb;
              vec3 shoreTex = mix(uShoreColor, pebbleGrain * uCliffColor * 0.85, 0.52);
              splatted = mix(splatted, shoreTex, shoreBand * 0.88);
              splatted *= mix(1.0, 0.48, wetEdge * 0.78);

              float subDepth = max(0.0, uWaterLevel - vSplatWorldPos.y);
              if (subDepth > 0.01) {
                float cA = texture2D(uWaterTex, wpXZ * 0.055 + vec2(uTime * 0.048, uTime * 0.022)).r;
                float cB = texture2D(uWaterTex, wpXZ * 0.082 + vec2(-uTime * 0.024, uTime * 0.038)).r;
                float causticWeb = pow(clamp((cA + cB) * 0.65, 0.0, 1.0), 1.9);
                float causticFade = smoothstep(0.02, 0.45, subDepth) * exp(-subDepth * 0.28);
                splatted = mix(splatted, uDeepBedTint, clamp(subDepth * 0.16, 0.0, 0.68));
                splatted += vec3(0.42, 0.86, 0.92) * causticWeb * causticFade * 0.85;
              }
            }

            diffuseColor.rgb = splatted;
          #endif
          `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          if (uHasWater > 0.5) {
            float wetGloss = 1.0 - smoothstep(uWaterLevel - 0.4, uWaterLevel + 2.4, vSplatWorldPos.y);
            roughnessFactor = mix(roughnessFactor, 0.18, wetGloss * 0.85);
          }
          `,
        );
    };
    this.worldDisposables.push(terrainMat);

    // 5-Tier Nested Geometry Clipmaps reaching 64,000m for the 10× expanded 28 km continent!
    const tiers: { outer: number; inner: number; segs: number; snap: number; shadows: boolean }[] = [
      { outer: 720, inner: 0, segs: this.isSoftwareGl ? 56 : 88, snap: 18, shadows: true },
      { outer: 2600, inner: 660, segs: this.isSoftwareGl ? 52 : 80, snap: 64, shadows: true },
      { outer: 8800, inner: 2450, segs: this.isSoftwareGl ? 48 : 76, snap: 220, shadows: false },
      { outer: 25600, inner: 8400, segs: this.isSoftwareGl ? 44 : 70, snap: 680, shadows: false },
      { outer: 64000, inner: 24600, segs: this.isSoftwareGl ? 40 : 64, snap: 1800, shadows: false },
    ];
    for (const t of tiers) {
      const geo = buildClipmapRingGeometry(t.outer, t.inner, t.segs);
      const mesh = new THREE.Mesh(geo, terrainMat);
      mesh.receiveShadow = t.shadows;
      mesh.frustumCulled = false;
      this.worldGroup.add(mesh);
      this.worldDisposables.push(geo);
      this.clipmapLevels.push({
        mesh,
        geo,
        snapStep: t.snap,
        lastSnapX: Number.NaN,
        lastSnapZ: Number.NaN,
      });
    }
    this.updateClipmaps(true);

    // Deterministic world-seeded PRNG
    let seed = 107 + w.index * 997;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // High-altitude drifting cloudbanks sweeping over the colossal 10× alpine horizon
    for (let i = 0; i < 72; i++) {
      const c = buildCloudCluster();
      const ang = (i / 72) * Math.PI * 2 + rand() * 0.4;
      const dist = 550 + rand() * 11800;
      c.position.set(Math.cos(ang) * dist, 440 + rand() * 520, Math.sin(ang) * dist);
      c.rotation.y = rand() * Math.PI * 2;
      c.scale.setScalar(4.6 + rand() * 5.2);
      this.worldGroup.add(c);
      this.clouds.push({ group: c, speed: 11.0 + rand() * 14.0 });
    }

    const layout = getActiveWorldLayout3D();
    const activeFriends = layout.friendPositions;

    // Dynamic Scenic Lakes + Sweeping Grand River (Tomb Raider–grade physical water shader!)
    if (layout.waterBasins.length > 0 || layout.grandRiver) {
      const wTime = this.windTimeUniform;
      const skyTint = new THREE.Color(w.skyMid).lerp(new THREE.Color(w.sunColor), 0.32);
      const sunCol = new THREE.Color(w.sunColor);
      const shallowCol = new THREE.Color(w.waterColor).lerp(new THREE.Color('#22d3ee'), 0.42);
      const deepCol = new THREE.Color(w.waterColor).lerp(new THREE.Color('#062833'), 0.64);
      const sunVecW = this.sunDirNorm;
      const playerWakeRef = this.waterPlayerVec;
      const heroDirRef = this.waterHeroDirVec;

      const buildTombRaiderWaterMat = (isRiver: boolean) => {
        const mat = new THREE.MeshPhysicalMaterial({
          color: w.waterColor,
          map: this.waterTex,
          roughness: 0.04,
          metalness: 0.16,
          transparent: true,
          opacity: 0.88,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          envMapIntensity: 1.35,
          side: THREE.DoubleSide,
        });
        mat.customProgramCacheKey = () => 'water-tomb-raider-v2';
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uTime = wTime;
          shader.uniforms.uSkyRefl = { value: skyTint };
          shader.uniforms.uSunCol = { value: sunCol };
          shader.uniforms.uShallowCol = { value: shallowCol };
          shader.uniforms.uDeepCol = { value: deepCol };
          shader.uniforms.uSunDir = { value: sunVecW };
          shader.uniforms.uPlayerWater = { value: playerWakeRef };
          shader.uniforms.uHeroDir = { value: heroDirRef };
          shader.uniforms.uIsRiver = { value: isRiver ? 1.0 : 0.0 };

          shader.vertexShader = shader.vertexShader
            .replace(
              '#include <common>',
              `
              #include <common>
              uniform float uTime;
              uniform float uIsRiver;
              uniform vec3 uPlayerWater;
              uniform vec4 uHeroDir;
              varying vec2 vWaterUV;
              varying vec3 vWaterWP;
              `,
            )
            .replace(
              '#include <begin_vertex>',
              `
              #include <begin_vertex>
              vec3 wApprox = (modelMatrix * vec4(transformed, 1.0)).xyz;
              float bankDamp = uIsRiver > 0.5 ? sin(clamp(uv.x, 0.0, 1.0) * 3.14159265) : clamp(1.0 - length(uv - vec2(0.5)) * 1.9, 0.0, 1.0);
              float swellA = uIsRiver > 0.5
                ? sin(wApprox.x * 0.16 - uTime * 2.4 + wApprox.z * 0.09) * 0.16 + cos(wApprox.x * 0.34 - uTime * 3.8 - wApprox.z * 0.21) * 0.07
                : sin(wApprox.x * 0.14 + uTime * 1.45) * cos(wApprox.z * 0.16 - uTime * 1.2) * 0.10;
              // Real-time interactive 3D surface displacement from swimming hero & swimming horse strokes!
              vec2 vToHero = wApprox.xz - uPlayerWater.xy;
              float vHeroDist = length(vToHero);
              float wakeRad = mix(15.0, 22.0, uHeroDir.z);
              float vWakeFalloff = smoothstep(wakeRad, 0.5, vHeroDist) * uPlayerWater.z;
              float bowPush = dot(normalize(vToHero + vec2(1e-4)), uHeroDir.xy);
              float ringVert = sin(vHeroDist * 2.1 - uTime * 7.6 + uHeroDir.w * 2.5) * 0.26 * vWakeFalloff;
              float bowHeave = max(0.0, bowPush) * smoothstep(7.5, 0.6, vHeroDist) * 0.24 * uPlayerWater.z * (1.0 + uHeroDir.z * 0.45);
              transformed.y += swellA * (0.35 + 0.65 * bankDamp) + ringVert + bowHeave;
              `,
            )
            .replace(
              '#include <worldpos_vertex>',
              `
              #include <worldpos_vertex>
              vWaterUV = uv;
              vWaterWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
              `,
            );

          shader.fragmentShader = shader.fragmentShader
            .replace(
              '#include <common>',
              `
              #include <common>
              uniform float uTime;
              uniform vec3 uSkyRefl;
              uniform vec3 uSunCol;
              uniform vec3 uShallowCol;
              uniform vec3 uDeepCol;
              uniform vec3 uSunDir;
              uniform vec3 uPlayerWater;
              uniform vec4 uHeroDir;
              uniform float uIsRiver;
              varying vec2 vWaterUV;
              varying vec3 vWaterWP;
              `,
            )
            .replace(
              '#include <map_fragment>',
              `
              #ifdef USE_MAP
                vec2 wp = vWaterWP.xz;
                // Directional river rapids flow (+X) vs gentle cross-breeze lake drift
                vec2 flowDirA = uIsRiver > 0.5 ? vec2(-uTime * 0.16, uTime * 0.018) : vec2(uTime * 0.026, uTime * 0.014);
                vec2 flowDirB = uIsRiver > 0.5 ? vec2(-uTime * 0.27, -uTime * 0.028) : vec2(-uTime * 0.018, uTime * 0.024);

                vec3 rip1 = texture2D(map, wp * 0.038 + flowDirA).rgb;
                vec3 rip2 = texture2D(map, wp * 0.068 + flowDirB).rgb;
                vec3 ripMicro = texture2D(map, wp * 0.145 + flowDirB * 1.4).rgb;

                // Analytical multi-octave capillary slope + live hero/horse concentric ripples & Kelvin V-wake!
                float nx = (rip1.g - rip2.g) * 0.55 + (ripMicro.g - 0.5) * 0.34;
                float nz = (rip2.r - rip1.r) * 0.45 + (ripMicro.r - 0.5) * 0.28;
                vec2 toHero = wp - uPlayerWater.xy;
                float heroDist = length(toHero);
                float wakeSpan = mix(15.5, 23.0, uHeroDir.z);
                float wakeBand = smoothstep(wakeSpan, 0.7, heroDist) * smoothstep(0.15, 1.3, heroDist) * uPlayerWater.z;
                float wakeWave = sin(heroDist * 2.9 - uTime * 8.2 + uHeroDir.w * 1.8) * wakeBand;
                float wakeSlope = cos(heroDist * 2.9 - uTime * 8.2 + uHeroDir.w * 1.8) * wakeBand * 0.68;
                vec2 wakeDir = heroDist > 0.05 ? toHero / heroDist : vec2(0.0);
                nx += wakeDir.x * wakeSlope;
                nz += wakeDir.y * wakeSlope;

                // Directional Kelvin V-wake chevron arms & turbulent trail behind swimmer / horse!
                vec2 fwd = normalize(uHeroDir.xy + vec2(1e-4));
                vec2 sideDir = vec2(-fwd.y, fwd.x);
                float backDist = -dot(toHero, fwd);
                float latDist = abs(dot(toHero, sideDir));
                float vRadius = 0.7 + backDist * 0.44 + uHeroDir.z * 0.6;
                float vArm = smoothstep(1.35 + uHeroDir.z * 0.55, 0.0, abs(latDist - vRadius)) * smoothstep(0.0, 2.2, backDist) * smoothstep(18.0 + uHeroDir.z * 7.0, 2.5, backDist) * uPlayerWater.z;
                float bowArc = smoothstep(2.4 + uHeroDir.z * 1.0, 0.2, abs(heroDist - (1.1 + uHeroDir.z * 0.8))) * smoothstep(-0.2, 0.6, dot(wakeDir, fwd)) * uPlayerWater.z;
                nx += sideDir.x * vArm * 0.42;
                nz += sideDir.y * vArm * 0.42;

                vec3 wNorm = normalize(vec3(nx, 1.0, nz));
                vec3 vDir = normalize(cameraPosition - vWaterWP);

                // Channel depth profile: shallow clear turquoise edges -> deep moody emerald-navy channel
                float edgeNorm = uIsRiver > 0.5
                  ? clamp(abs(vWaterUV.x - 0.5) * 2.0, 0.0, 1.0)
                  : clamp(length(vWaterUV - vec2(0.5)) * 2.0, 0.0, 1.0);
                float deepMask = 1.0 - smoothstep(0.12, 0.84, edgeNorm);
                float shallowMask = smoothstep(0.45, 0.96, edgeNorm);

                // Underwater caustics visibility + subsurface crest scattering
                float causticsGlow = pow(clamp((rip1.r + rip2.r) * 0.58, 0.0, 1.0), 1.8);
                vec3 baseWater = mix(uShallowCol, uDeepCol, deepMask);
                baseWater += vec3(0.16, 0.52, 0.56) * causticsGlow * (0.35 + 0.65 * shallowMask);

                // Backlit sun subsurface scatter through wave crests
                float crestScatter = pow(max(0.0, dot(vDir, -uSunDir)), 3.0) * (0.4 + 0.6 * rip1.g);
                baseWater += vec3(0.08, 0.38, 0.34) * crestScatter * 0.65;

                // Physically grounded Schlick Fresnel + razor-sharp sun glints
                float ndotv = clamp(dot(vDir, wNorm), 0.0, 1.0);
                float fres = 0.03 + 0.97 * pow(1.0 - ndotv, 4.4);
                vec3 reflDir = reflect(-uSunDir, wNorm);
                float specBroad = pow(max(dot(reflDir, vDir), 0.0), 34.0);
                float specSharp = pow(max(dot(reflDir, vDir), 0.0), 160.0);

                // Lacy whitewater surf on shores + winding downstream river rapids + hero/horse plunge & V-wake foam
                float surfCycle = sin(edgeNorm * 24.0 - uTime * 2.4 + wp.x * 0.19) * 0.5 + 0.5;
                float shoreFoam = smoothstep(0.76, 0.985, edgeNorm) * smoothstep(0.24, 0.78, rip1.b * 0.7 + ripMicro.b * 0.5 + surfCycle * 0.45);
                float riverStreak = uIsRiver > 0.5
                  ? smoothstep(0.58, 0.88, rip1.b * 0.68 + rip2.r * 0.52) * (0.35 + 0.65 * (1.0 - abs(edgeNorm - 0.35)))
                  : 0.0;
                float heroFoam = smoothstep(3.8 + uHeroDir.z * 1.4, 0.55, heroDist) * uPlayerWater.z * (0.55 + 0.45 * ripMicro.b);
                float vWakeFoam = (vArm * 0.78 + bowArc * 0.85) * (0.55 + 0.45 * ripMicro.b);
                float totalFoam = clamp(shoreFoam * 0.88 + riverStreak * 0.42 + heroFoam * 0.9 + vWakeFoam + max(0.0, wakeWave) * 0.25, 0.0, 1.0);

                vec3 col = mix(baseWater, uSkyRefl, fres * 0.76);
                col += uSunCol * (specBroad * 0.36 + specSharp * 1.45);
                col = mix(col, vec3(0.92, 0.97, 1.0), totalFoam * 0.85);

                diffuseColor.rgb = col;
                diffuseColor.a = clamp(mix(0.62, 0.95, deepMask * 0.65 + fres * 0.45) + totalFoam * 0.32, 0.56, 0.98);
              #endif
              `,
            );
        };
        this.worldDisposables.push(mat);
        return mat;
      };

      // Multi-ring polar lake geometry so lake surfaces visibly heave and ripple under swimming hero & horse!
      const buildLakeWaterGeo = (radius: number, thetaSegs = 52, radialSegs = 18) => {
        const g = new THREE.RingGeometry(0.001, radius, thetaSegs, radialSegs);
        g.rotateX(-Math.PI / 2);
        const uvAttr = g.attributes.uv as THREE.BufferAttribute;
        const posAttr = g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          const px = posAttr.getX(i);
          const pz = posAttr.getZ(i);
          uvAttr.setXY(i, 0.5 + (px / (radius * 2)), 0.5 + (pz / (radius * 2)));
        }
        return g;
      };

      const lakeMat = buildTombRaiderWaterMat(false);
      const riverMat = buildTombRaiderWaterMat(true);
      for (const basin of layout.waterBasins) {
        const waterGeo = buildLakeWaterGeo(basin.radius + 4, 52, 18);
        const wm = new THREE.Mesh(waterGeo, lakeMat);
        wm.position.set(basin.x, WATER_LEVEL, basin.z);
        this.worldGroup.add(wm);
        this.waterMeshes.push(wm);
        this.worldDisposables.push(waterGeo);

        // Wooden pier, lantern post & moored wooden boat on every lake shoreline!
        const dockAng = basin.bridgeRot + Math.PI * 0.5;
        const dockR = Math.max(12, basin.radius - 2);
        const dockX = basin.x + Math.cos(dockAng) * dockR;
        const dockZ = basin.z + Math.sin(dockAng) * dockR;
        const dock = buildLakesideDockAndBoat(this.woodTex);
        dock.position.set(dockX, WATER_LEVEL + 0.12, dockZ);
        dock.rotation.y = Math.atan2(-(basin.x - dockX), -(basin.z - dockZ));
        this.worldGroup.add(dock);

        if (basin.hasBridge) {
          const scaleX = Math.max(0.88, (basin.radius * 2.02) / 50);
          const scaleZ = 1.35;
          const bridge = buildWoodenBridge(this.woodTex);
          bridge.position.set(basin.x, WATER_LEVEL + 0.3, basin.z);
          bridge.rotation.y = basin.bridgeRot;
          bridge.scale.set(scaleX, 1.0, scaleZ);
          this.worldGroup.add(bridge);
          this.activeBridges.push({
            x: basin.x,
            z: basin.z,
            rotY: basin.bridgeRot,
            cosR: Math.cos(basin.bridgeRot),
            sinR: Math.sin(basin.bridgeRot),
            scaleX,
            scaleZ,
            halfLen: 26.275 * scaleX,
            halfWidth: 4.2 * scaleZ,
          });
        }
      }

      // Sweeping Grand River ribbon with high-detail central swimming corridor (bridge-free: swim or ride Warhorse!)
      const river = layout.grandRiver;
      const rSpanX = 28000;
      const rxSamples: number[] = [];
      for (let i = 0; i < 40; i++) rxSamples.push(-rSpanX + (i / 40) * (rSpanX - 4200));
      const denseSegs = 900;
      for (let i = 0; i <= denseSegs; i++) rxSamples.push(-4200 + (i / denseSegs) * 8400);
      for (let i = 1; i <= 40; i++) rxSamples.push(4200 + (i / 40) * (rSpanX - 4200));
      const rCols = 11; // 11 cross-channel vertices for smooth vertex swells & bow-wave displacement!
      const rHalf = river.halfWidth + 8;
      const rPos = new Float32Array(rxSamples.length * rCols * 3);
      const rNorm = new Float32Array(rxSamples.length * rCols * 3);
      const rUv = new Float32Array(rxSamples.length * rCols * 2);
      const rIdx: number[] = [];
      for (let ix = 0; ix < rxSamples.length; ix++) {
        const rx = rxSamples[ix];
        const cz = grandRiverCenterZAt(rx, river);
        const sl = grandRiverSlopeAt(rx, river);
        const invL = 1 / Math.hypot(1, sl);
        const nx = -sl * invL;
        const nz = invL;
        for (let ic = 0; ic < rCols; ic++) {
          const u = ic / (rCols - 1);
          const off = (u * 2 - 1) * rHalf;
          const vi = ix * rCols + ic;
          rPos[vi * 3] = rx + nx * off;
          rPos[vi * 3 + 1] = WATER_LEVEL;
          rPos[vi * 3 + 2] = cz + nz * off;
          rNorm[vi * 3] = 0;
          rNorm[vi * 3 + 1] = 1;
          rNorm[vi * 3 + 2] = 0;
          rUv[vi * 2] = u;
          rUv[vi * 2 + 1] = rx * 0.014;
        }
      }
      for (let ix = 0; ix < rxSamples.length - 1; ix++) {
        for (let ic = 0; ic < rCols - 1; ic++) {
          const a = ix * rCols + ic;
          const b = a + 1;
          const c = (ix + 1) * rCols + ic;
          const d = c + 1;
          rIdx.push(a, c, b, b, c, d);
        }
      }
      const riverGeo = new THREE.BufferGeometry();
      riverGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
      riverGeo.setAttribute('normal', new THREE.BufferAttribute(rNorm, 3));
      riverGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2));
      riverGeo.setIndex(rIdx);
      const riverMesh = new THREE.Mesh(riverGeo, riverMat);
      riverMesh.frustumCulled = false;
      this.worldGroup.add(riverMesh);
      this.waterMeshes.push(riverMesh);
      this.worldDisposables.push(riverGeo);

      // Scenic wooden riverbank dock & warning lantern on the south approach (x = -26) without building a bridge!
      const dockX = -26;
      const dockZ = grandRiverCenterZAt(dockX, river) + river.halfWidth + 1;
      const riverDock = buildLakesideDockAndBoat(this.woodTex);
      riverDock.position.set(dockX, WATER_LEVEL + 0.14, dockZ);
      riverDock.rotation.y = Math.PI;
      this.worldGroup.add(riverDock);
    }

    const addLanternHalo = (x: number, y: number, z: number, color: string, size = 3.8) => {
      const sMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(sMat);
      sp.position.set(x, y, z);
      sp.scale.set(size, size, 1);
      this.worldGroup.add(sp);
      this.worldDisposables.push(sMat);
    };

    // Helper: Build iconic landmark matching each animated series
    const buildLandmark = (scale = 1): THREE.Group => {
      switch (w.landmark) {
        case 'pyramid':
          return buildPyramid(scale, w.groundSecondary);
        case 'crystal':
          return buildCrystalSpire(scale, w.hero.accentColor);
        case 'skyscraper':
          return buildSkyscraper(54 * scale, w.groundHigh, w.hero.accentColor);
        case 'colosseum':
          return buildColosseumArch(scale, w.pathColor);
        case 'dojo':
          return buildDojoHall(w.villains.accentColor);
        case 'bone_arch':
          return buildBoneArch(scale);
        case 'watchtower':
          return buildWatchtower(w.hero.accentColor);
        case 'obelisk':
          return buildObsidianObelisk(w.villains.accentColor);
        case 'torii':
          return buildToriiGate(2.4 * scale, w.hero.accentColor);
        default:
          return buildPagodaTower(w.hero.accentColor);
      }
    };

    // World-themed Avenue Structures leading from Central Plaza toward the Lead Shrine!
    const buildAvenueGate = (heavy: boolean): THREE.Group => {
      const sc = heavy ? 1.35 : 1.0;
      if (w.landmark === 'skyscraper') {
        const g = new THREE.Group();
        const t1 = buildSkyscraper(20 * sc, w.groundHigh, w.hero.accentColor);
        t1.position.x = -12;
        const t2 = buildSkyscraper(20 * sc, w.groundHigh, w.villains.accentColor);
        t2.position.x = 12;
        const beamGeo = new THREE.BoxGeometry(26, 2.2, 3.2);
        const beamMat = new THREE.MeshStandardMaterial({
          color: w.groundHigh,
          emissive: w.hero.accentColor,
          emissiveIntensity: 0.9,
          metalness: 0.65,
          roughness: 0.25,
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.y = 14.5 * sc;
        g.add(t1, t2, beam);
        this.worldDisposables.push(beamGeo, beamMat);
        return g;
      }
      if (w.landmark === 'colosseum') return buildColosseumArch(heavy ? 1.1 : 0.85, w.pathColor);
      if (w.landmark === 'bone_arch') return buildBoneArch(heavy ? 1.15 : 0.9);
      if (w.landmark === 'crystal') {
        const g = new THREE.Group();
        const c1 = buildCrystalSpire(0.62 * sc, w.hero.accentColor);
        c1.position.x = -9.5;
        const c2 = buildCrystalSpire(0.62 * sc, w.hero.accentColor);
        c2.position.x = 9.5;
        g.add(c1, c2);
        return g;
      }
      if (w.landmark === 'pyramid' || w.landmark === 'obelisk') {
        const g = new THREE.Group();
        const o1 = buildObsidianObelisk(w.landmark === 'pyramid' ? w.hero.accentColor : w.villains.accentColor);
        o1.position.x = -10.5;
        o1.scale.setScalar(0.85 * sc);
        const o2 = buildObsidianObelisk(w.landmark === 'pyramid' ? w.hero.accentColor : w.villains.accentColor);
        o2.position.x = 10.5;
        o2.scale.setScalar(0.85 * sc);
        g.add(o1, o2);
        return g;
      }
      if (w.landmark === 'watchtower') {
        const g = new THREE.Group();
        const w1 = buildWatchtower(w.hero.accentColor);
        w1.position.x = -11.5;
        w1.scale.setScalar(0.55 * sc);
        const w2 = buildWatchtower(w.hero.accentColor);
        w2.position.x = 11.5;
        w2.scale.setScalar(0.55 * sc);
        g.add(w1, w2);
        return g;
      }
      return buildToriiGate(heavy ? 1.55 : 1.2, w.villains.accentColor);
    };

    const leadFriend = activeFriends[0];
    const leadLen = Math.hypot(leadFriend.x, leadFriend.z) || 1;
    const leadDirX = leadFriend.x / leadLen;
    const leadDirZ = leadFriend.z / leadLen;
    const leadYaw = Math.atan2(leadDirX, leadDirZ);
    const perpX = -leadDirZ;
    const perpZ = leadDirX;

    for (const frac of [0.12, 0.28, 0.45, 0.62, 0.78, 0.92]) {
      const gx = leadDirX * (leadLen * frac);
      const gz = leadDirZ * (leadLen * frac);
      if (layout.waterBasins.some((b) => Math.hypot(gx - b.x, gz - b.z) < b.radius + 14)) continue;
      if (isInGrandRiverBand(gx, gz, layout.grandRiver, 22)) continue;
      const gate = buildAvenueGate(frac > 0.75);
      const gy = terrainHeightAt(gx, gz);
      if (gy < WATER_LEVEL + 0.8) continue;
      gate.position.set(gx, gy - 0.2, gz);
      gate.rotation.y = leadYaw;
      this.worldGroup.add(gate);
      const scGate = frac > 0.75 ? 1.35 : 1.0;
      if (w.landmark === 'skyscraper') {
        for (const side of [-12, 12]) {
          this.addBoxObstacle(gx + Math.cos(leadYaw) * side, gz - Math.sin(leadYaw) * side, 7.2, 7.2, leadYaw, gy - 1, gy + 20 * scGate);
        }
      } else if (w.landmark === 'colosseum') {
        this.addLandmarkObstacle(gx, gy, gz, frac > 0.75 ? 1.1 : 0.85, leadYaw, 'colosseum');
      } else if (w.landmark === 'bone_arch') {
        this.addLandmarkObstacle(gx, gy, gz, frac > 0.75 ? 1.15 : 0.9, leadYaw, 'bone_arch');
      } else if (w.landmark === 'crystal') {
        for (const side of [-9.5, 9.5]) {
          this.addCircleObstacle(gx + Math.cos(leadYaw) * side, gz - Math.sin(leadYaw) * side, 3.4 * scGate, gy - 1, gy + 16 * scGate);
        }
      } else if (w.landmark === 'pyramid' || w.landmark === 'obelisk') {
        for (const side of [-10.5, 10.5]) {
          this.addCircleObstacle(gx + Math.cos(leadYaw) * side, gz - Math.sin(leadYaw) * side, 2.5 * scGate, gy - 1, gy + 22 * scGate);
        }
      } else if (w.landmark === 'watchtower') {
        for (const side of [-11.5, 11.5]) {
          this.addCircleObstacle(gx + Math.cos(leadYaw) * side, gz - Math.sin(leadYaw) * side, 3.2 * scGate, gy - 1, gy + 18 * scGate);
        }
      } else {
        const s = frac > 0.75 ? 1.55 : 1.2;
        for (const side of [-3.6 * s, 3.6 * s]) {
          this.addCircleObstacle(gx + Math.cos(leadYaw) * side, gz - Math.sin(leadYaw) * side, 0.72 * s, gy - 1, gy + 9.2 * s);
        }
      }
      for (const side of [-1, 1]) {
        const lx = gx + perpX * side * 11.5;
        const lz = gz + perpZ * side * 11.5;
        const ly = terrainHeightAt(lx, lz);
        if (ly < WATER_LEVEL + 0.5) continue;
        const lan = buildStoneLantern(this.rockTex, this.rockBumpTex);
        lan.position.set(lx, ly, lz);
        this.worldGroup.add(lan);
        this.addCircleObstacle(lx, lz, 1.05, ly - 0.5, ly + 3.8);
        addLanternHalo(lx, ly + 2.75, lz, w.hero.accentColor, 4.4);
      }
    }

    // Series-Themed Iconic Mega-Landmarks in unique per-world formations!
    const [mainX, mainZ] = layout.mainMonumentPos;
    const mainY = terrainHeightAt(mainX, mainZ);
    const mainMonument = buildLandmark(2.2);
    mainMonument.position.set(mainX, mainY - 0.8, mainZ);
    mainMonument.rotation.y = leadYaw + Math.PI;
    this.worldGroup.add(mainMonument);
    this.addLandmarkObstacle(mainX, mainY, mainZ, 2.2, leadYaw + Math.PI, w.landmark);

    for (const [lx, lz, sc] of layout.landmarkSpots) {
      if (layout.waterBasins.some((b) => Math.hypot(lx - b.x, lz - b.z) < b.radius + 14)) continue;
      if (isInGrandRiverBand(lx, lz, layout.grandRiver, 24)) continue;
      const lmScale = sc * (0.95 + rand() * 0.35);
      const lmRot =
        layout.formation === 'avenue_city' || layout.formation === 'ring_fortress'
          ? Math.atan2(-lx, -lz)
          : rand() * Math.PI * 2;
      const m = buildLandmark(lmScale);
      const ly = terrainHeightAt(lx, lz);
      m.position.set(lx, ly - 0.8, lz);
      m.rotation.y = lmRot;
      this.worldGroup.add(m);
      this.addLandmarkObstacle(lx, ly, lz, lmScale, lmRot, w.landmark);
    }

    // Dynamic World-Themed Boss Citadel Ring around the active world's Renji shrine!
    const bossFriend = activeFriends[4];
    const ringCount = w.landmark === 'colosseum' ? 8 : w.landmark === 'skyscraper' ? 6 : 6;
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * Math.PI * 2;
      const ox = bossFriend.x + Math.cos(ang) * 48;
      const oz = bossFriend.z + Math.sin(ang) * 48;
      const oy = terrainHeightAt(ox, oz);
      const ringRot = ang + Math.PI / 2;
      const ringPiece =
        w.landmark === 'crystal'
          ? buildCrystalSpire(0.85, w.villains.eyeColor)
          : w.landmark === 'colosseum'
            ? buildColosseumArch(0.85, w.pathColor)
            : w.landmark === 'bone_arch'
              ? buildBoneArch(0.95)
              : w.landmark === 'skyscraper'
                ? buildSkyscraper(38, w.groundHigh, w.villains.eyeColor)
                : w.landmark === 'watchtower'
                  ? buildWatchtower(w.villains.eyeColor)
                  : buildObsidianObelisk(w.villains.eyeColor);
      ringPiece.position.set(ox, oy - 0.5, oz);
      ringPiece.rotation.y = ringRot;
      this.worldGroup.add(ringPiece);
      const ringKind =
        w.landmark === 'crystal' || w.landmark === 'colosseum' || w.landmark === 'bone_arch' || w.landmark === 'skyscraper' || w.landmark === 'watchtower'
          ? w.landmark
          : 'obelisk';
      this.addLandmarkObstacle(ox, oy, oz, ringKind === 'bone_arch' ? 0.95 : 0.85, ringRot, ringKind);
    }

    // Boss Citadel dynamic light
    this.citadelLight = new THREE.PointLight(w.villains.accentColor, 240, 280, 1.4);
    this.citadelLight.position.set(bossFriend.x, terrainHeightAt(bossFriend.x, bossFriend.z) + 26, bossFriend.z);
    this.worldGroup.add(this.citadelLight);

    // Spawn plaza lanterns
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const lx = Math.cos(ang) * 14;
      const lz = Math.sin(ang) * 14 + 10;
      const lan = buildStoneLantern(this.rockTex, this.rockBumpTex);
      const ly = terrainHeightAt(lx, lz);
      lan.position.set(lx, ly, lz);
      this.worldGroup.add(lan);
      this.addCircleObstacle(lx, lz, 1.05, ly - 0.5, ly + 3.8);
      addLanternHalo(lx, ly + 2.75, lz, '#fde047', 3.4);
    }

    // Smooth Multi-Species Biome Flora (3 distinct smooth tree archetypes + smooth rounded shrubs in every world!)
    const fStyle = layout.floraStyle;
    const isOrganicBark = fStyle !== 'crystal' && fStyle !== 'cyber';
    const treeCount = fStyle === 'dead' ? 300 : 460;

    // Weather-aware global wind strength shared across trunks, limbs, leaves, shrubs & grass
    const weatherWind =
      w.weather === 'sparks' || w.weather === 'sand'
        ? 1.48
        : w.weather === 'rain' || w.weather === 'snow'
          ? 1.24
          : w.weather === 'petals' || w.weather === 'leaves'
            ? 1.08
            : 0.92;

    // Shared GLSL world-space wind formula so trunks, branches, leaves, and shrubs bend together in exact harmony!
    const sharedWindFn = `
      vec3 evalTreeWindDelta(vec3 worldPos, vec4 anchor, float t, float wStr, out float gustOut, out float hNormOut) {
        vec2 windDir = vec2(0.878, 0.479);
        float hAbove = max(0.0, worldPos.y - anchor.z);
        float hScale = max(0.65, anchor.w);
        hNormOut = clamp(hAbove / (11.2 * hScale), 0.0, 1.35);
        float ph1 = anchor.x * 0.0145 + anchor.y * 0.0112 - t * 0.92;
        float ph2 = anchor.x * 0.0048 - anchor.y * 0.0041 - t * 0.36;
        float macro = sin(ph1) * 0.52 + sin(ph1 * 1.87 + 1.15) * 0.22 + sin(ph2) * 0.36 + 0.28;
        gustOut = macro * wStr;
        float flex = hNormOut * hNormOut;
        float latSway = sin(t * 0.78 + anchor.x * 0.036 + anchor.y * 0.028) * 0.24 * wStr;
        vec3 delta = vec3(
          windDir.x * gustOut * 0.88 - windDir.y * latSway,
          -abs(gustOut) * 0.065 * flex,
          windDir.y * gustOut * 0.88 + windDir.x * latSway
        ) * flex * hScale;
        // Secondary phase-lagged branch sway outward from trunk axis
        float rFromTrunk = length(worldPos.xz - anchor.xy);
        float branchReach = smoothstep(0.35, 3.4 * hScale, rFromTrunk);
        float brPh = t * 1.48 + anchor.x * 0.14 + anchor.y * 0.11 + rFromTrunk * 0.28;
        float brPush = sin(brPh) * 0.24 * wStr * branchReach * hNormOut;
        delta.x += (windDir.x * brPush - windDir.y * cos(brPh * 0.82) * 0.12 * wStr * branchReach * hNormOut) * hScale;
        delta.z += (windDir.y * brPush + windDir.x * cos(brPh * 0.82) * 0.12 * wStr * branchReach * hNormOut) * hScale;
        delta.y += cos(brPh * 0.95 + worldPos.x * 0.16) * 0.11 * wStr * branchReach * hNormOut * hScale;
        return delta;
      }
    `;

    // Smooth bark material shared across trunks & limbs (exact locked wind bend + mossy root AO!)
    const trunkMat = new THREE.MeshStandardMaterial({
      color:
        fStyle === 'crystal'
          ? w.groundHigh
          : fStyle === 'cyber'
            ? '#1e293b'
            : fStyle === 'bamboo'
              ? '#4d7c0f'
              : fStyle === 'dead'
                ? '#3f3834'
                : '#6e472b',
      map: isOrganicBark ? this.barkTex : null,
      bumpMap: isOrganicBark ? this.barkBumpTex : null,
      bumpScale: isOrganicBark ? 0.42 : 0,
      roughness: fStyle === 'crystal' || fStyle === 'cyber' ? 0.28 : 0.9,
      metalness: fStyle === 'crystal' || fStyle === 'cyber' ? 0.52 : 0.0,
      envMapIntensity: fStyle === 'crystal' || fStyle === 'cyber' ? 1.4 : 0.78,
    });
    if (isOrganicBark) {
      const mossTint = new THREE.Color(w.groundPrimary).multiplyScalar(0.82);
      const windTime = this.windTimeUniform;
      trunkMat.onBeforeCompile = (shader) => {
        shader.uniforms.uMossCol = { value: mossTint };
        shader.uniforms.uTime = windTime;
        shader.uniforms.uWindStr = { value: weatherWind };
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform float uTime;
            uniform float uWindStr;
            attribute vec4 aWindAnchor;
            varying float vTreeH;
            ${sharedWindFn}`,
          )
          .replace(
            '#include <project_vertex>',
            `
            #include <project_vertex>
            vec4 _twBase = vec4( transformed, 1.0 );
            #ifdef USE_INSTANCING
              _twBase = instanceMatrix * _twBase;
            #endif
            _twBase = modelMatrix * _twBase;
            float _tGust;
            float _tHNorm;
            vec3 _twOff = evalTreeWindDelta(_twBase.xyz, aWindAnchor, uTime, uWindStr, _tGust, _tHNorm);
            vTreeH = _tHNorm;
            mvPosition = viewMatrix * vec4(_twBase.xyz + _twOff, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            `,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nuniform vec3 uMossCol;\nvarying float vTreeH;`)
          .replace(
            '#include <color_fragment>',
            `
            #include <color_fragment>
            float baseMoss = smoothstep(0.18, 0.0, vTreeH);
            diffuseColor.rgb = mix(diffuseColor.rgb, uMossCol * 0.68, baseMoss * 0.52);
            diffuseColor.rgb *= mix(0.66, 1.08, smoothstep(0.0, 0.62, vTreeH));
            `,
          );
      };
    }

    const isLeafy = fStyle !== 'crystal' && fStyle !== 'cyber' && fStyle !== 'dead';
    const canopyMat = new THREE.MeshStandardMaterial({
      map: isLeafy ? this.leafTex : null,
      bumpMap: isLeafy ? this.leafTex : null,
      bumpScale: isLeafy ? 0.22 : 0,
      roughness: fStyle === 'crystal' || fStyle === 'cyber' ? 0.16 : 0.78,
      metalness: fStyle === 'crystal' || fStyle === 'cyber' ? 0.55 : 0.0,
      envMapIntensity: fStyle === 'crystal' || fStyle === 'cyber' ? 1.5 : 0.86,
    });
    if (isLeafy) {
      const sunCol = new THREE.Color(w.sunColor);
      const sunVec = this.sunDirNorm;
      const windTime = this.windTimeUniform;
      canopyMat.onBeforeCompile = (shader) => {
        shader.uniforms.uSunCol = { value: sunCol };
        shader.uniforms.uSunDir = { value: sunVec };
        shader.uniforms.uTime = windTime;
        shader.uniforms.uWindStr = { value: weatherWind };
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform float uTime;
            uniform float uWindStr;
            attribute vec4 aWindAnchor;
            varying vec3 vLeafWorldN;
            ${sharedWindFn}`,
          )
          .replace(
            '#include <project_vertex>',
            `
            #include <project_vertex>
            vec4 _cwBase = vec4( transformed, 1.0 );
            #ifdef USE_INSTANCING
              _cwBase = instanceMatrix * _cwBase;
            #endif
            _cwBase = modelMatrix * _cwBase;
            float _cGust;
            float _cHNorm;
            vec3 _cwOff = evalTreeWindDelta(_cwBase.xyz, aWindAnchor, uTime, uWindStr, _cGust, _cHNorm);
            vec3 _cInstN = objectNormal;
            #ifdef USE_INSTANCING
              _cInstN = mat3(instanceMatrix) * _cInstN;
            #endif
            vLeafWorldN = normalize(mat3(modelMatrix) * _cInstN);
            mvPosition = viewMatrix * vec4(_cwBase.xyz + _cwOff, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            `,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nuniform vec3 uSunCol;\nuniform vec3 uSunDir;\nvarying vec3 vLeafWorldN;`)
          .replace(
            '#include <color_fragment>',
            `
            #include <color_fragment>
            float crownLight = clamp(dot(vLeafWorldN, uSunDir) * 0.5 + 0.5, 0.0, 1.0);
            diffuseColor.rgb *= mix(0.72, 1.16, crownLight);
            diffuseColor.rgb += uSunCol * pow(crownLight, 4.0) * 0.1;
            `,
          );
      };
    }

    // Real Botanical Multi-Branching Trees with Silky World-Space Wind-Swaying Volumetric Leaf Clusters & Horizontal Drooping Pine Whorls!
    const isBotanicalLeaf = fStyle !== 'crystal' && fStyle !== 'cyber' && fStyle !== 'dead';
    const isDeadWorld = fStyle === 'dead';
    const leafCardMat = new THREE.MeshStandardMaterial({
      map: isBotanicalLeaf ? this.leafSprigTex : null,
      alphaTest: isBotanicalLeaf ? 0.24 : 0,
      side: THREE.DoubleSide,
      roughness: 0.68,
      metalness: 0.0,
      envMapIntensity: 1.04,
    });
    const pineCardMat = new THREE.MeshStandardMaterial({
      map: isBotanicalLeaf ? this.pineFrondTex : null,
      alphaTest: isBotanicalLeaf ? 0.24 : 0,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.0,
      envMapIntensity: 0.96,
    });
    if (isBotanicalLeaf) {
      const sunCol = new THREE.Color(w.sunColor);
      const sunVec = this.sunDirNorm;
      const windTime = this.windTimeUniform;
      for (const fm of [leafCardMat, pineCardMat]) {
        fm.onBeforeCompile = (shader) => {
          shader.uniforms.uSunCol = { value: sunCol };
          shader.uniforms.uSunDir = { value: sunVec };
          shader.uniforms.uTime = windTime;
          shader.uniforms.uWindStr = { value: weatherWind };
          shader.vertexShader = shader.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
              uniform float uTime;
              uniform float uWindStr;
              attribute vec4 aWindAnchor;
              attribute float aLeafAO;
              varying vec3 vFoliageWN;
              varying vec3 vFoliageWP;
              varying float vLeafH;
              varying float vEdgeMask;
              varying float vGustShade;
              varying float vLeafAO;
              ${sharedWindFn}`,
            )
            .replace(
              '#include <project_vertex>',
              `
              #include <project_vertex>
              vec4 _fwBase = vec4( transformed, 1.0 );
              #ifdef USE_INSTANCING
                _fwBase = instanceMatrix * _fwBase;
              #endif
              _fwBase = modelMatrix * _fwBase;
              float _fGust;
              float _fHNorm;
              vec3 _fwOff = evalTreeWindDelta(_fwBase.xyz, aWindAnchor, uTime, uWindStr, _fGust, _fHNorm);
              // Individual outer-leaf aerodynamic flutter & silky travelling breeze ripple (base glued cleanly to twig!)
              float _stem = smoothstep(0.0, 0.78, uv.y);
              float _edge = clamp(length(uv - vec2(0.5, 0.18)) * 1.44, 0.0, 1.0);
              float _leafPh = uTime * 2.85 + _fwBase.x * 0.34 + _fwBase.z * 0.28 + _fwBase.y * 0.22;
              float _gustLift = 0.14 + 0.18 * clamp(abs(_fGust), 0.0, 1.65);
              float _flutterAmp = _edge * _edge * (0.28 + 0.72 * _stem) * _gustLift * uWindStr;
              vec3 _flutter = vec3(
                sin(_leafPh) * _flutterAmp + sin(_leafPh * 1.64 + uv.x * 4.2) * _flutterAmp * 0.3,
                cos(_leafPh * 0.82 + uv.x * 3.1) * _flutterAmp * 0.54 + _fGust * 0.09 * _edge * _stem,
                cos(_leafPh * 1.14 + uv.y * 3.4) * _flutterAmp * 0.86
              );
              // Shrubs/ferns anchored close to ground skip full trunk bend and sway gracefully via stem uv.y
              float _isCanopy = smoothstep(0.14, 0.36, _fHNorm);
              vec3 _shrubBend = vec3(0.878, 0.0, 0.479) * _fGust * 0.26 * _stem * _stem * (1.0 - _isCanopy);
              vec3 _finalWP = _fwBase.xyz + _fwOff * _isCanopy + _shrubBend + _flutter;
              vec3 _instN = objectNormal;
              #ifdef USE_INSTANCING
                _instN = mat3(instanceMatrix) * _instN;
              #endif
              vFoliageWN = normalize(mat3(modelMatrix) * _instN);
              vFoliageWP = _finalWP;
              vLeafH = clamp(_fHNorm, 0.0, 1.0);
              vEdgeMask = _edge;
              vGustShade = clamp(0.5 + _fGust * 0.22 + sin(_leafPh * 0.42) * 0.09, 0.0, 1.0);
              vLeafAO = aLeafAO;
              mvPosition = viewMatrix * vec4(_finalWP, 1.0);
              gl_Position = projectionMatrix * mvPosition;
              `,
            );
          shader.fragmentShader = shader.fragmentShader
            .replace(
              '#include <common>',
              `#include <common>
              uniform vec3 uSunCol;
              uniform vec3 uSunDir;
              varying vec3 vFoliageWN;
              varying vec3 vFoliageWP;
              varying float vLeafH;
              varying float vEdgeMask;
              varying float vGustShade;
              varying float vLeafAO;`,
            )
            .replace(
              '#include <color_fragment>',
              `
              #include <color_fragment>
              // Volumetric inner-to-outer occlusion + sky-lit crown gradient + subsurface backlit translucency!
              vec3 viewDirW = normalize(cameraPosition - vFoliageWP);
              float crownSun = clamp(dot(vFoliageWN, uSunDir) * 0.5 + 0.5, 0.0, 1.0);
              float backLight = pow(clamp(dot(-viewDirW, uSunDir), 0.0, 1.0), 2.5);
              float heightAO = mix(0.68, 1.24, vLeafH);
              float rimBoost = mix(0.88, 1.14, vEdgeMask);
              float breezeSheen = mix(0.94, 1.09, vGustShade * (0.32 + 0.68 * vEdgeMask));
              diffuseColor.rgb *= vLeafAO * heightAO * rimBoost * breezeSheen * mix(0.76, 1.22, crownSun);
              diffuseColor.rgb += uSunCol * (pow(crownSun, 2.8) * 0.16 + backLight * 0.34 * (0.28 + 0.72 * vEdgeMask));
              `,
            );
        };
      }
    }

    // Helper: create a fresh InstancedBufferAttribute holding [treeBaseX, treeBaseZ, treeBaseY, treeScale]
    const makeAnchorAttr = (count: number) => {
      const arr = new Float32Array(count * 4);
      return new THREE.InstancedBufferAttribute(arr, 4);
    };
    const setAnchor = (attr: THREE.InstancedBufferAttribute, idx: number, x: number, z: number, y: number, sc: number) => {
      attr.setXYZW(idx, x, z, y, sc);
    };

    // Species A: Real Broadleaf Oak / Sakura / Maple (5-lobe buttress roots + 6 primary & 4 secondary curved limbs + 16 domed leaf clusters)
    const broadTrunkGeo = new THREE.CylinderGeometry(0.28, 1.02, 7.2, 14, 7);
    {
      const tp = broadTrunkGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < tp.count; i++) {
        const vx = tp.getX(i);
        const vy = tp.getY(i);
        const vz = tp.getZ(i);
        const ang = Math.atan2(vz, vx);
        const baseT = Math.max(0, 1 - (vy + 3.6) / 2.7);
        const rootLobe = 1 + Math.max(0, Math.cos(ang * 5.0)) * 0.38 * baseT * baseT;
        const flare = (1 + baseT * baseT * 0.64) * rootLobe;
        tp.setX(i, vx * flare + Math.sin(vy * 0.34) * 0.24);
        tp.setZ(i, vz * flare + Math.cos(vy * 0.28) * 0.18);
      }
      broadTrunkGeo.computeVertexNormals();
    }
    const branchGeoA = new THREE.CylinderGeometry(0.075, 0.28, 4.8, 10, 5);
    {
      const bp = branchGeoA.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bp.count; i++) {
        const bx = bp.getX(i);
        const by = bp.getY(i) + 2.4;
        const t = by / 4.8;
        bp.setY(i, by);
        bp.setX(i, bx + Math.sin(t * Math.PI) * 0.32);
        bp.setZ(i, bp.getZ(i) + t * t * 0.56);
      }
      branchGeoA.computeVertexNormals();
    }
    const branchGeoC = branchGeoA.clone();

    // Volumetric Multi-Shell Broadleaf Foliage Cluster (5 cupped varied-pitch sprig shells fused with baked aLeafAO!)
    const buildVolumetricLeafClusterGeo = (scaleW: number, scaleH: number) => {
      if (!isBotanicalLeaf) {
        const g = new THREE.OctahedronGeometry(2.35, 1);
        const count = g.attributes.position.count;
        g.setAttribute('aLeafAO', new THREE.BufferAttribute(new Float32Array(count).fill(1.0), 1));
        return g;
      }
      const pos: number[] = [];
      const norm: number[] = [];
      const uvs: number[] = [];
      const aos: number[] = [];
      const idx: number[] = [];
      const tmpV = new THREE.Vector3();
      const tmpN = new THREE.Vector3();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const shells: { rx: number; ry: number; rz: number; ox: number; oy: number; oz: number; sc: number; ao: number }[] = [
        { rx: -0.22, ry: 0.0, rz: 0.0, ox: 0, oy: 0.12, oz: 0, sc: 1.0, ao: 0.92 },
        { rx: 0.28, ry: 1.12, rz: 0.14, ox: 0.55, oy: 0.28, oz: -0.22, sc: 0.96, ao: 0.98 },
        { rx: -0.34, ry: -1.16, rz: -0.18, ox: -0.58, oy: -0.05, oz: 0.28, sc: 0.94, ao: 0.88 },
        { rx: 0.92, ry: 0.45, rz: 0.22, ox: 0.08, oy: 0.95, oz: 0.18, sc: 0.92, ao: 1.12 },
        { rx: -0.78, ry: 2.38, rz: -0.12, ox: -0.12, oy: -0.22, oz: -0.34, sc: 0.9, ao: 0.72 },
      ];
      const cols = 3;
      const rows = 3;
      let vOff = 0;
      for (const sh of shells) {
        e.set(sh.rx, sh.ry, sh.rz);
        q.setFromEuler(e);
        const wSpan = scaleW * sh.sc;
        const hSpan = scaleH * sh.sc;
        for (let ry = 0; ry <= rows; ry++) {
          const vt = ry / rows;
          const ly = (vt - 0.5) * hSpan;
          for (let rx = 0; rx <= cols; rx++) {
            const ut = rx / cols;
            const lx = (ut - 0.5) * wSpan;
            const dist = Math.hypot(ut - 0.5, vt - 0.5) * 2.0;
            const lz = 0.65 - (lx * lx * 0.058 + ly * ly * 0.048);
            tmpV.set(lx, ly, lz).applyQuaternion(q);
            pos.push(tmpV.x + sh.ox, tmpV.y + sh.oy, tmpV.z + sh.oz);
            tmpN.set(lx * 0.14, ly * 0.18 + 0.45, 0.88).normalize().applyQuaternion(q);
            norm.push(tmpN.x, tmpN.y, tmpN.z);
            uvs.push(ut, vt);
            aos.push(THREE.MathUtils.clamp(sh.ao * (0.58 + dist * 0.48), 0.52, 1.18));
          }
        }
        const stride = cols + 1;
        for (let ry = 0; ry < rows; ry++) {
          for (let rx = 0; rx < cols; rx++) {
            const i0 = vOff + ry * stride + rx;
            idx.push(i0, i0 + 1, i0 + stride, i0 + 1, i0 + stride + 1, i0 + stride);
          }
        }
        vOff += (rows + 1) * stride;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aLeafAO', new THREE.Float32BufferAttribute(aos, 1));
      g.setIndex(idx);
      return g;
    };

    const leafCardGeoA = buildVolumetricLeafClusterGeo(5.6, 4.9);
    const leafCardGeoC = buildVolumetricLeafClusterGeo(5.1, 4.6);

    // Species B: Real Ponderosa / Douglas-Fir Conifer (buttressed tapered trunk + 9 horizontal drooping whorls!)
    const pineTrunkGeo = new THREE.CylinderGeometry(0.11, 0.78, 16.2, 12, 7);
    {
      const pp = pineTrunkGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) {
        const vx = pp.getX(i);
        const vy = pp.getY(i);
        const vz = pp.getZ(i);
        const baseT = Math.max(0, 1 - (vy + 8.1) / 3.0);
        const ang = Math.atan2(vz, vx);
        const flare = 1 + baseT * baseT * (0.48 + 0.24 * Math.max(0, Math.cos(ang * 4.0)));
        pp.setX(i, vx * flare + Math.sin(vy * 0.16) * 0.1);
        pp.setZ(i, vz * flare + Math.cos(vy * 0.14) * 0.08);
      }
      pineTrunkGeo.computeVertexNormals();
    }

    // Horizontal Drooping Evergreen Bough Whorl: 6 arched drooping conifer boughs radiating 360° horizontally!
    const buildPineWhorlGeo = () => {
      if (!isBotanicalLeaf) {
        const g = new THREE.ConeGeometry(4.2, 3.2, 7);
        const count = g.attributes.position.count;
        g.setAttribute('aLeafAO', new THREE.BufferAttribute(new Float32Array(count).fill(1.0), 1));
        return g;
      }
      const pos: number[] = [];
      const norm: number[] = [];
      const uvs: number[] = [];
      const aos: number[] = [];
      const idx: number[] = [];
      const spokes = 6;
      const boughLen = 5.4;
      const boughWid = 3.1;
      const cols = 3;
      const rows = 4;
      let vOff = 0;
      for (let s = 0; s < spokes; s++) {
        const az = (s / spokes) * Math.PI * 2 + (s % 2) * 0.11;
        const ca = Math.cos(az);
        const sa = Math.sin(az);
        const droopAngle = 0.34 + (s % 2) * 0.12; // ~19°–26° natural downward sweep!
        for (let ry = 0; ry <= rows; ry++) {
          const vt = ry / rows; // 0 = trunk stem, 1 = sunlit outer needle tip
          const rDist = vt * boughLen;
          // Heavy gravity sag in mid-span, subtle sunlit upward curl right at the outer tip!
          const ySag = -Math.sin(droopAngle) * rDist * (1 - vt * 0.16) + Math.pow(vt, 3.0) * 0.42;
          const xAlong = Math.cos(droopAngle) * rDist;
          for (let rx = 0; rx <= cols; rx++) {
            const ut = rx / cols;
            const lat = (ut - 0.5) * boughWid * (0.88 + (1 - vt) * 0.24);
            // Slight V-fold along each bough spine so it catches overhead golden sunlight naturally
            const wingLift = Math.abs(ut - 0.5) * 0.46 * (0.35 + vt * 0.65);
            const wx = xAlong * ca - lat * sa;
            const wz = xAlong * sa + lat * ca;
            const wy = ySag + wingLift;
            pos.push(wx, wy, wz);
            norm.push(ca * 0.18, 0.94, sa * 0.18);
            uvs.push(ut, vt);
            aos.push(THREE.MathUtils.clamp(0.52 + vt * 0.64, 0.52, 1.18));
          }
        }
        const stride = cols + 1;
        for (let ry = 0; ry < rows; ry++) {
          for (let rx = 0; rx < cols; rx++) {
            const i0 = vOff + ry * stride + rx;
            idx.push(i0, i0 + 1, i0 + stride, i0 + 1, i0 + stride + 1, i0 + stride);
          }
        }
        vOff += (rows + 1) * stride;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aLeafAO', new THREE.Float32BufferAttribute(aos, 1));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const pineFrondGeo = buildPineWhorlGeo();

    // Species C: Graceful Tall Willow / Birch / Palm (arched slender trunk + 4 crown limbs + volumetric clusters)
    const tallTrunkGeo = new THREE.CylinderGeometry(0.17, 0.52, 12.4, 12, 7);
    {
      const tp = tallTrunkGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < tp.count; i++) {
        const vx = tp.getX(i);
        const vy = tp.getY(i);
        const vz = tp.getZ(i);
        const baseT = Math.max(0, 1 - (vy + 6.2) / 2.4);
        const flare = 1 + baseT * baseT * 0.48;
        tp.setX(i, vx * flare + Math.sin((vy + 6.2) * 0.24) * 0.78);
        tp.setZ(i, vz * flare);
      }
      tallTrunkGeo.computeVertexNormals();
    }

    const totalTrees = isDeadWorld ? 1000 : 2600;
    const anchorTrunksA = makeAnchorAttr(totalTrees);
    const anchorLimbsA = makeAnchorAttr(totalTrees * 10);
    const anchorCardsA = makeAnchorAttr(totalTrees * 10);
    const anchorTrunksB = makeAnchorAttr(totalTrees);
    const anchorFrondsB = makeAnchorAttr(totalTrees * 9);
    const anchorTrunksC = makeAnchorAttr(totalTrees);
    const anchorLimbsC = makeAnchorAttr(totalTrees * 4);
    const anchorCardsC = makeAnchorAttr(totalTrees * 7);

    broadTrunkGeo.setAttribute('aWindAnchor', anchorTrunksA);
    branchGeoA.setAttribute('aWindAnchor', anchorLimbsA);
    leafCardGeoA.setAttribute('aWindAnchor', anchorCardsA);
    pineTrunkGeo.setAttribute('aWindAnchor', anchorTrunksB);
    pineFrondGeo.setAttribute('aWindAnchor', anchorFrondsB);
    tallTrunkGeo.setAttribute('aWindAnchor', anchorTrunksC);
    branchGeoC.setAttribute('aWindAnchor', anchorLimbsC);
    leafCardGeoC.setAttribute('aWindAnchor', anchorCardsC);

    const trunksA = new THREE.InstancedMesh(broadTrunkGeo, trunkMat, totalTrees);
    const limbsA = new THREE.InstancedMesh(branchGeoA, trunkMat, totalTrees * 10);
    const cardsA = new THREE.InstancedMesh(leafCardGeoA, isBotanicalLeaf ? leafCardMat : canopyMat, totalTrees * 10);
    const trunksB = new THREE.InstancedMesh(pineTrunkGeo, trunkMat, totalTrees);
    const frondsB = new THREE.InstancedMesh(pineFrondGeo, isBotanicalLeaf ? pineCardMat : canopyMat, totalTrees * 9);
    const trunksC = new THREE.InstancedMesh(tallTrunkGeo, trunkMat, totalTrees);
    const limbsC = new THREE.InstancedMesh(branchGeoC, trunkMat, totalTrees * 4);
    const cardsC = new THREE.InstancedMesh(leafCardGeoC, isBotanicalLeaf ? leafCardMat : canopyMat, totalTrees * 7);
    for (const im of [trunksA, limbsA, cardsA, trunksB, frondsB, trunksC, limbsC, cardsC]) {
      im.castShadow = !this.isSoftwareGl;
      im.receiveShadow = true;
    }

    const shadeDark = new THREE.Color();
    const shadeMid = new THREE.Color();
    const shadeTop = new THREE.Color();
    let placedA = 0;
    let limbIdxA = 0;
    let cIdxA = 0;
    let placedB = 0;
    let fIdxB = 0;
    let placedC = 0;
    let limbIdxC = 0;
    let cIdxC = 0;

    for (let attempt = 0; attempt < 22000 && placedA + placedB + placedC < totalTrees; attempt++) {
      const ang = rand() * Math.PI * 2;
      // 62% lush forest groves concentrated within r = 55..1550m, alternating with sunlit open meadows!
      const isNear = rand() < 0.62;
      const r = isNear ? 55 + Math.pow(rand(), 0.85) * 1495 : 1550 + rand() * (WORLD_RADIUS - 2800);
      const tx = Math.cos(ang) * r;
      const tz = Math.sin(ang) * r;
      // Clustered RDR2 woodland grove density mask so meadows breathe naturally between dense stands
      const groveField = Math.sin(tx * 0.008) * Math.cos(tz * 0.007) + Math.sin((tx + tz) * 0.0042) * 0.45;
      if (isNear && groveField < -0.22 && rand() < 0.72) continue;

      if (layout.waterBasins.some((b) => Math.hypot(tx - b.x, tz - b.z) < b.radius + 12)) continue;
      if (isInGrandRiverBand(tx, tz, layout.grandRiver, 14)) continue;
      if (activeFriends.some((fr) => Math.hypot(tx - fr.x, tz - fr.z) < 42)) continue;
      if (Math.hypot(tx, tz + 88) < 42 || Math.hypot(tx, tz - 62) < 34 || Math.hypot(tx, tz - 18) < 58) continue;

      const ty = terrainHeightAt(tx, tz);
      if (ty < WATER_LEVEL + 1.2) continue;
      if (ty > 178) continue; // Keep towering alpine snowcaps above tree line!

      const sc = 0.86 + rand() * 1.05;
      const baseRot = rand() * Math.PI * 2;
      const pick = rand();
      const baseHex = rand() > 0.42 ? w.treePrimary : w.treeSecondary;
      const hueJitter = (rand() - 0.5) * 0.14;
      shadeDark.set(baseHex).multiplyScalar(0.62 + rand() * 0.08);
      shadeMid.set(baseHex).multiplyScalar(0.95 + hueJitter);
      shadeTop.set(baseHex).lerp(new THREE.Color('#fef3c7'), 0.28 + rand() * 0.12);

      // Dead worlds: gnarled bare oaks/snags only — zero toothpick cones or ugly cards!
      const isPinePick = !isDeadWorld && (fStyle === 'pine' || ty > 24 ? pick < 0.64 : pick < 0.36);
      const isTallPick = !isDeadWorld && !isPinePick && (fStyle === 'palm' || fStyle === 'bamboo' ? pick < 0.84 : pick < 0.62);

      if (isPinePick) {
        _tmpObj.position.set(tx, ty + 7.6 * sc, tz);
        _tmpObj.rotation.set((rand() - 0.5) * 0.04, baseRot, (rand() - 0.5) * 0.04);
        _tmpObj.scale.set(sc, sc, sc);
        _tmpObj.updateMatrix();
        trunksB.setMatrixAt(placedB, _tmpObj.matrix);
        setAnchor(anchorTrunksB, placedB, tx, tz, ty, sc);
        _tmpColor.set('#ffffff').multiplyScalar(0.84 + rand() * 0.26);
        trunksB.setColorAt(placedB, _tmpColor);
        placedB++;
        this.addCircleObstacle(tx, tz, 0.88 * sc, ty - 1, ty + 14.5 * sc);
        // 9 dense alternating horizontal drooping evergreen whorls tapering smoothly to a feathery spire peak!
        const pineWhorls = 9;
        for (let ti = 0; ti < pineWhorls; ti++) {
          const frac = ti / (pineWhorls - 1);
          const hOff = 4.2 + frac * 11.4;
          const radSc = (1.38 - frac * 1.06) * (0.94 + Math.sin(ti * 1.9 + baseRot) * 0.08);
          _tmpObj.position.set(tx, ty + hOff * sc, tz);
          _tmpObj.rotation.set((rand() - 0.5) * 0.06, baseRot + ti * 0.56, (rand() - 0.5) * 0.06);
          _tmpObj.scale.set(sc * radSc, sc * (0.9 + (1 - frac) * 0.24), sc * radSc);
          _tmpObj.updateMatrix();
          frondsB.setMatrixAt(fIdxB, _tmpObj.matrix);
          setAnchor(anchorFrondsB, fIdxB, tx, tz, ty, sc);
          frondsB.setColorAt(fIdxB, ti <= 2 ? shadeDark : ti < 6 ? shadeMid : shadeTop);
          fIdxB++;
        }
      } else if (isTallPick) {
        _tmpObj.position.set(tx, ty + 5.9 * sc, tz);
        _tmpObj.rotation.set((rand() - 0.5) * 0.07, baseRot, (rand() - 0.5) * 0.07);
        _tmpObj.scale.set(sc, sc, sc);
        _tmpObj.updateMatrix();
        trunksC.setMatrixAt(placedC, _tmpObj.matrix);
        setAnchor(anchorTrunksC, placedC, tx, tz, ty, sc);
        _tmpColor.set('#ffffff').multiplyScalar(0.84 + rand() * 0.28);
        trunksC.setColorAt(placedC, _tmpColor);
        placedC++;
        this.addCircleObstacle(tx, tz, 0.68 * sc, ty - 1, ty + 11.4 * sc);
        for (let bi = 0; bi < 4; bi++) {
          const ba = baseRot + bi * (Math.PI / 2) + (rand() - 0.5) * 0.28;
          _tmpObj.position.set(tx, ty + 9.1 * sc, tz);
          _tmpObj.rotation.set(0.68 + (bi % 2) * 0.1, ba, 0);
          _tmpObj.scale.set(sc * 0.7, sc * 0.64, sc * 0.7);
          _tmpObj.updateMatrix();
          limbsC.setMatrixAt(limbIdxC, _tmpObj.matrix);
          setAnchor(anchorLimbsC, limbIdxC, tx, tz, ty, sc);
          _tmpColor.set('#ffffff').multiplyScalar(0.82 + rand() * 0.26);
          limbsC.setColorAt(limbIdxC, _tmpColor);
          limbIdxC++;
          // Volumetric cluster at each diverging limb tip
          _tmpObj.position.set(
            tx + Math.sin(ba) * 2.15 * sc,
            ty + (11.1 + (bi % 2) * 0.65) * sc,
            tz + Math.cos(ba) * 2.15 * sc,
          );
          _tmpObj.rotation.set((rand() - 0.5) * 0.25, ba, (rand() - 0.5) * 0.2);
          _tmpObj.scale.set(sc * 0.96, sc * 0.88, sc * 0.96);
          _tmpObj.updateMatrix();
          cardsC.setMatrixAt(cIdxC, _tmpObj.matrix);
          setAnchor(anchorCardsC, cIdxC, tx, tz, ty, sc);
          cardsC.setColorAt(cIdxC, bi % 2 === 0 ? shadeDark : shadeMid);
          cIdxC++;
        }
        // 3 lush crown apex volumetric clusters uniting the tall canopy seamlessly
        for (let ci = 0; ci < 3; ci++) {
          const ca = baseRot + (ci / 3) * Math.PI * 2 + 0.35;
          _tmpObj.position.set(
            tx + Math.cos(ca) * (ci === 0 ? 0.1 : 1.05) * sc,
            ty + (ci === 0 ? 12.9 : 12.1) * sc,
            tz + Math.sin(ca) * (ci === 0 ? 0.1 : 1.05) * sc,
          );
          _tmpObj.rotation.set((rand() - 0.5) * 0.2, ca, (rand() - 0.5) * 0.18);
          _tmpObj.scale.set(sc * 1.05, sc * 0.95, sc * 1.05);
          _tmpObj.updateMatrix();
          cardsC.setMatrixAt(cIdxC, _tmpObj.matrix);
          setAnchor(anchorCardsC, cIdxC, tx, tz, ty, sc);
          cardsC.setColorAt(cIdxC, shadeTop);
          cIdxC++;
        }
      } else {
        // Real Broadleaf Oak / Sakura / Maple (or gnarled bare deadwood oak): flared buttress trunk + 6 primary + 4 secondary limbs!
        _tmpObj.position.set(tx, ty + 3.2 * sc, tz);
        _tmpObj.rotation.set((rand() - 0.5) * (isDeadWorld ? 0.14 : 0.06), baseRot, (rand() - 0.5) * (isDeadWorld ? 0.14 : 0.06));
        _tmpObj.scale.set(sc, sc, sc);
        _tmpObj.updateMatrix();
        trunksA.setMatrixAt(placedA, _tmpObj.matrix);
        setAnchor(anchorTrunksA, placedA, tx, tz, ty, sc);
        _tmpColor.set('#ffffff').multiplyScalar(0.84 + rand() * 0.28);
        trunksA.setColorAt(placedA, _tmpColor);
        placedA++;
        this.addCircleObstacle(tx, tz, 1.08 * sc, ty - 1, ty + 8.4 * sc);

        for (let bi = 0; bi < 6; bi++) {
          const ba = baseRot + bi * ((Math.PI * 2) / 6) + (rand() - 0.5) * 0.32;
          _tmpObj.position.set(tx, ty + 4.7 * sc, tz);
          _tmpObj.rotation.set((isDeadWorld ? 0.56 : 0.68) + (bi % 2) * 0.12, ba, (rand() - 0.5) * 0.12);
          _tmpObj.scale.set(sc * (isDeadWorld ? 0.92 : 1.0), sc * (0.86 + rand() * 0.32), sc);
          _tmpObj.updateMatrix();
          limbsA.setMatrixAt(limbIdxA, _tmpObj.matrix);
          setAnchor(anchorLimbsA, limbIdxA, tx, tz, ty, sc);
          _tmpColor.set('#ffffff').multiplyScalar(0.76 + rand() * 0.28);
          limbsA.setColorAt(limbIdxA, _tmpColor);
          limbIdxA++;

          if (!isDeadWorld) {
            const tipX = tx + Math.sin(ba) * 2.95 * sc;
            const tipZ = tz + Math.cos(ba) * 2.95 * sc;
            const tipY = ty + (8.1 + (bi % 2) * 1.05) * sc;
            _tmpObj.position.set(tipX, tipY, tipZ);
            _tmpObj.rotation.set((rand() - 0.5) * 0.28, ba + rand() * 1.2, (rand() - 0.5) * 0.24);
            _tmpObj.scale.set(sc * (1.02 + rand() * 0.28), sc * (0.94 + rand() * 0.22), sc * (1.02 + rand() * 0.28));
            _tmpObj.updateMatrix();
            cardsA.setMatrixAt(cIdxA, _tmpObj.matrix);
            setAnchor(anchorCardsA, cIdxA, tx, tz, ty, sc);
            cardsA.setColorAt(cIdxA, bi === 0 ? shadeDark : bi < 4 ? shadeMid : shadeTop);
            cIdxA++;
          }
        }
        // 4 secondary forked upper twig-limbs (gives dramatic silhouetted skeletons on dead oaks & natural structure inside living crowns!)
        for (let si = 0; si < 4; si++) {
          const sa = baseRot + si * (Math.PI / 2) + 0.42 + (rand() - 0.5) * 0.2;
          _tmpObj.position.set(tx, ty + 6.35 * sc, tz);
          _tmpObj.rotation.set((isDeadWorld ? 0.36 : 0.48) + (si % 2) * 0.14, sa, (rand() - 0.5) * 0.16);
          _tmpObj.scale.set(sc * 0.62, sc * (isDeadWorld ? 0.82 : 0.68), sc * 0.62);
          _tmpObj.updateMatrix();
          limbsA.setMatrixAt(limbIdxA, _tmpObj.matrix);
          setAnchor(anchorLimbsA, limbIdxA, tx, tz, ty, sc);
          _tmpColor.set('#ffffff').multiplyScalar(0.84 + rand() * 0.24);
          limbsA.setColorAt(limbIdxA, _tmpColor);
          limbIdxA++;
        }
        if (!isDeadWorld) {
          // 4 full sunlit upper umbrella volumetric clusters uniting all 6 limbs seamlessly from every view angle!
          for (let topC = 0; topC < 4; topC++) {
            const ta = baseRot + topC * (Math.PI / 2) + 0.25;
            _tmpObj.position.set(
              tx + Math.cos(ta) * (topC === 0 ? 0.15 : 1.15) * sc,
              ty + (topC === 0 ? 11.4 : 10.35 + (topC % 2) * 0.68) * sc,
              tz + Math.sin(ta) * (topC === 0 ? 0.15 : 1.15) * sc,
            );
            _tmpObj.rotation.set((rand() - 0.5) * 0.22, ta, (rand() - 0.5) * 0.22);
            _tmpObj.scale.set(sc * 1.16, sc * 1.0, sc * 1.16);
            _tmpObj.updateMatrix();
            cardsA.setMatrixAt(cIdxA, _tmpObj.matrix);
            setAnchor(anchorCardsA, cIdxA, tx, tz, ty, sc);
            cardsA.setColorAt(cIdxA, shadeTop);
            cIdxA++;
          }
        }
      }
    }
    trunksA.count = placedA;
    limbsA.count = limbIdxA;
    cardsA.count = cIdxA;
    trunksB.count = placedB;
    frondsB.count = fIdxB;
    trunksC.count = placedC;
    limbsC.count = limbIdxC;
    cardsC.count = cIdxC;
    for (const im of [trunksA, limbsA, cardsA, trunksB, frondsB, trunksC, limbsC, cardsC]) {
      im.computeBoundingSphere();
      if (im.boundingSphere) im.boundingSphere.radius += 10;
      this.worldGroup.add(im);
    }
    this.worldDisposables.push(
      broadTrunkGeo,
      branchGeoA,
      branchGeoC,
      leafCardGeoA,
      leafCardGeoC,
      pineTrunkGeo,
      pineFrondGeo,
      tallTrunkGeo,
      trunkMat,
      canopyMat,
      leafCardMat,
      pineCardMat,
    );

    // Realistic Leafy Alpha-Cutout Shrubs (3 crossed arched leaf sprays swaying smoothly in the exact same wind!)
    const shrubCount = 680;
    const anchorShrubs = makeAnchorAttr(shrubCount);
    const shrubGeo = (() => {
      if (!isBotanicalLeaf) {
        const g = new THREE.SphereGeometry(1.45, 16, 12);
        g.scale(1.22, 0.78, 1.14);
        return g;
      }
      const pos: number[] = [];
      const norm: number[] = [];
      const uvs: number[] = [];
      const aos: number[] = [];
      const idx: number[] = [];
      let vOff = 0;
      const angles = [0, Math.PI / 3, (Math.PI * 2) / 3];
      for (const a of angles) {
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const cols = 3;
        const rows = 2;
        const wSpan = 3.4;
        const hSpan = 2.25;
        for (let ry = 0; ry <= rows; ry++) {
          const vt = ry / rows;
          const py = vt * hSpan - 0.15;
          for (let rx = 0; rx <= cols; rx++) {
            const ut = rx / cols;
            const px = (ut - 0.5) * wSpan;
            const arch = 0.28 - (ut - 0.5) * (ut - 0.5) * 0.9;
            pos.push(px * ca - arch * sa, py, px * sa + arch * ca);
            norm.push(0, 0.78, 0.62);
            uvs.push(ut, vt);
            aos.push(THREE.MathUtils.clamp(0.56 + vt * 0.58, 0.55, 1.15));
          }
        }
        const stride = cols + 1;
        for (let ry = 0; ry < rows; ry++) {
          for (let rx = 0; rx < cols; rx++) {
            const i0 = vOff + ry * stride + rx;
            idx.push(i0, i0 + 1, i0 + stride, i0 + 1, i0 + stride + 1, i0 + stride);
          }
        }
        vOff += (rows + 1) * stride;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aLeafAO', new THREE.Float32BufferAttribute(aos, 1));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    })();
    shrubGeo.setAttribute('aWindAnchor', anchorShrubs);
    const shrubMesh = new THREE.InstancedMesh(shrubGeo, isBotanicalLeaf ? leafCardMat : canopyMat, shrubCount);
    shrubMesh.castShadow = !this.isSoftwareGl;
    shrubMesh.receiveShadow = true;
    let sPlaced = 0;
    for (let attempt = 0; attempt < 3000 && sPlaced < shrubCount; attempt++) {
      const ang = rand() * Math.PI * 2;
      const r = rand() < 0.45 ? 24 + rand() * 2200 : 24 + rand() * (WORLD_RADIUS - 1200);
      const sx = Math.cos(ang) * r;
      const sz = Math.sin(ang) * r;
      if (layout.waterBasins.some((b) => Math.hypot(sx - b.x, sz - b.z) < b.radius + 7)) continue;
      if (isInGrandRiverBand(sx, sz, layout.grandRiver, 9)) continue;
      if (Math.hypot(sx, sz - 18) < 12) continue;
      const sy = terrainHeightAt(sx, sz);
      if (sy < WATER_LEVEL + 0.8) continue;
      if (sy > 165) continue;
      const ssc = 0.72 + rand() * 0.92;
      _tmpObj.position.set(sx, sy + (isBotanicalLeaf ? 0.05 : ssc * 0.62), sz);
      _tmpObj.rotation.set(0, rand() * Math.PI * 2, 0);
      _tmpObj.scale.set(ssc, ssc * (0.85 + rand() * 0.3), ssc);
      _tmpObj.updateMatrix();
      shrubMesh.setMatrixAt(sPlaced, _tmpObj.matrix);
      setAnchor(anchorShrubs, sPlaced, sx, sz, sy, ssc);
      _tmpColor.set(rand() > 0.5 ? w.treePrimary : w.treeSecondary).multiplyScalar(0.86 + rand() * 0.25);
      shrubMesh.setColorAt(sPlaced, _tmpColor);
      this.addCircleObstacle(sx, sz, 1.48 * ssc, sy - 0.5, sy + 1.8 * ssc, false);
      sPlaced++;
    }
    shrubMesh.count = sPlaced;
    shrubMesh.computeBoundingSphere();
    if (shrubMesh.boundingSphere) shrubMesh.boundingSphere.radius += 3;
    this.worldGroup.add(shrubMesh);
    this.worldDisposables.push(shrubGeo);

    // Dense 3-Blade Arching Meadow Grass Tufts (4,600 instances = 13,800 blades!) aligned to world-space gust waves
    if (!this.isSoftwareGl && layout.archetype !== 'urban_grid') {
      const grassCount = 4600;
      const gPos: number[] = [];
      const gNorm: number[] = [];
      const gIdx: number[] = [];
      let gvOff = 0;
      const bladeDefs = [
        { ox: -0.09, oz: 0.04, rot: -0.22, h: 0.72, arch: 0.24 },
        { ox: 0.01, oz: -0.06, rot: 0.08, h: 0.86, arch: 0.28 },
        { ox: 0.1, oz: 0.05, rot: 0.32, h: 0.62, arch: 0.2 },
      ];
      for (const bd of bladeDefs) {
        const cr = Math.cos(bd.rot);
        const sr = Math.sin(bd.rot);
        const segs = 3;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const wHalf = 0.068 * (1 - t * 0.9);
          const py = t * bd.h;
          const droop = t * t * bd.arch;
          for (const side of [-1, 1]) {
            const lx = side * wHalf;
            gPos.push(bd.ox + lx * cr - droop * sr, py, bd.oz + lx * sr + droop * cr);
            gNorm.push(0, 0.75, 0.66);
          }
        }
        for (let s = 0; s < segs; s++) {
          const i0 = gvOff + s * 2;
          gIdx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
        }
        gvOff += (segs + 1) * 2;
      }
      const gGeo = new THREE.BufferGeometry();
      gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
      gGeo.setAttribute('normal', new THREE.Float32BufferAttribute(gNorm, 3));
      gGeo.setIndex(gIdx);
      gGeo.computeVertexNormals();
      const gMat = new THREE.MeshStandardMaterial({
        roughness: 0.88,
        metalness: 0,
        side: THREE.DoubleSide,
      });
      const windTime = this.windTimeUniform;
      gMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = windTime;
        shader.uniforms.uWindStr = { value: weatherWind };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\nuniform float uTime;\nuniform float uWindStr;\nvarying float vGrassTip;`)
          .replace(
            '#include <project_vertex>',
            `
            #include <project_vertex>
            vec4 _gwBase = vec4( transformed, 1.0 );
            #ifdef USE_INSTANCING
              _gwBase = instanceMatrix * _gwBase;
            #endif
            _gwBase = modelMatrix * _gwBase;
            float gTip = clamp(position.y / 0.86, 0.0, 1.0);
            vGrassTip = gTip;
            float gPh = _gwBase.x * 0.0145 + _gwBase.z * 0.0112 - uTime * 0.92;
            float gGust = (sin(gPh) * 0.52 + sin(gPh * 1.87 + 1.15) * 0.22 + sin(_gwBase.x * 0.0048 - uTime * 0.36) * 0.36 + 0.28) * uWindStr;
            float gRip = sin(uTime * 2.55 + _gwBase.x * 0.28 + _gwBase.z * 0.22) * 0.16 * uWindStr;
            float gBend = gTip * gTip;
            _gwBase.x += (0.878 * (gGust * 0.34 + gRip) - 0.479 * cos(uTime * 1.9 + _gwBase.z * 0.2) * 0.08) * gBend;
            _gwBase.z += (0.479 * (gGust * 0.34 + gRip) + 0.878 * cos(uTime * 1.9 + _gwBase.x * 0.2) * 0.08) * gBend;
            mvPosition = viewMatrix * _gwBase;
            gl_Position = projectionMatrix * mvPosition;
            `,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying float vGrassTip;`)
          .replace(
            '#include <color_fragment>',
            `
            #include <color_fragment>
            // Grounded dark root occlusion blending smoothly into golden sunlit meadow tips!
            vec3 tipTint = diffuseColor.rgb * vec3(1.36, 1.24, 0.78);
            diffuseColor.rgb = mix(diffuseColor.rgb * 0.44, tipTint, smoothstep(0.05, 0.95, vGrassTip));
            `,
          );
      };
      const grass = new THREE.InstancedMesh(gGeo, gMat, grassCount);
      let gPlaced = 0;
      for (let attempt = 0; attempt < 9600 && gPlaced < grassCount; attempt++) {
        const ang = rand() * Math.PI * 2;
        const r = 16 + Math.pow(rand(), 0.78) * 1650;
        const gx = Math.cos(ang) * r;
        const gz = Math.sin(ang) * r;
        if (layout.waterBasins.some((b) => Math.hypot(gx - b.x, gz - b.z) < b.radius + 6)) continue;
        if (isInGrandRiverBand(gx, gz, layout.grandRiver, 7)) continue;
        const gy = terrainHeightAt(gx, gz);
        if (gy < WATER_LEVEL + 0.7) continue;
        const sc = 0.78 + rand() * 0.88;
        _tmpObj.position.set(gx, gy - 0.04, gz);
        _tmpObj.rotation.set((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
        _tmpObj.scale.set(sc, sc * (0.78 + rand() * 0.56), sc);
        _tmpObj.updateMatrix();
        grass.setMatrixAt(gPlaced, _tmpObj.matrix);
        _tmpColor.set(w.groundPrimary).lerp(new THREE.Color(w.groundSecondary), 0.25 + rand() * 0.6);
        grass.setColorAt(gPlaced, _tmpColor);
        gPlaced += 1;
      }
      grass.count = gPlaced;
      grass.computeBoundingSphere();
      if (grass.boundingSphere) grass.boundingSphere.radius += 2;
      this.worldGroup.add(grass);
      this.grassMesh = grass;
      this.worldDisposables.push(gGeo, gMat);
    }

    // Woodland Ferns & Wildflower Ground Clusters (5 fanning arched fronds per cluster!)
    if (isBotanicalLeaf && layout.archetype !== 'urban_grid') {
      const fernCount = 720;
      const fPos: number[] = [];
      const fNorm: number[] = [];
      const fUv: number[] = [];
      const fAo: number[] = [];
      const fIdx: number[] = [];
      let fvOff = 0;
      const fronds = 5;
      for (let fi = 0; fi < fronds; fi++) {
        const fa = (fi / fronds) * Math.PI * 2 + (fi % 2) * 0.18;
        const ca = Math.cos(fa);
        const sa = Math.sin(fa);
        const len = 1.48 + (fi % 2) * 0.25;
        const wid = 0.72;
        for (let r = 0; r <= 3; r++) {
          const vt = r / 3;
          const out = vt * len;
          const archY = Math.sin(vt * Math.PI * 0.86) * 0.82 + 0.08;
          for (let c = 0; c <= 1; c++) {
            const ut = c;
            const lat = (ut - 0.5) * wid * (1 - vt * 0.35);
            fPos.push(out * ca - lat * sa, archY, out * sa + lat * ca);
            fNorm.push(ca * 0.2, 0.96, sa * 0.2);
            fUv.push(ut, vt);
            fAo.push(0.58 + vt * 0.54);
          }
        }
        for (let r = 0; r < 3; r++) {
          const i0 = fvOff + r * 2;
          fIdx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
        }
        fvOff += 8;
      }
      const fernGeo = new THREE.BufferGeometry();
      fernGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
      fernGeo.setAttribute('normal', new THREE.Float32BufferAttribute(fNorm, 3));
      fernGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
      fernGeo.setAttribute('aLeafAO', new THREE.Float32BufferAttribute(fAo, 1));
      fernGeo.setIndex(fIdx);
      fernGeo.computeVertexNormals();
      const fernAnchors = makeAnchorAttr(fernCount);
      fernGeo.setAttribute('aWindAnchor', fernAnchors);
      const fernMesh = new THREE.InstancedMesh(fernGeo, leafCardMat, fernCount);
      fernMesh.receiveShadow = true;
      let fnPlaced = 0;
      const wildCol = new THREE.Color('#fef08a');
      for (let attempt = 0; attempt < 2600 && fnPlaced < fernCount; attempt++) {
        const ang = rand() * Math.PI * 2;
        const r = 18 + Math.pow(rand(), 0.8) * 1450;
        const fx = Math.cos(ang) * r;
        const fz = Math.sin(ang) * r;
        if (layout.waterBasins.some((b) => Math.hypot(fx - b.x, fz - b.z) < b.radius + 4)) continue;
        if (isInGrandRiverBand(fx, fz, layout.grandRiver, 6)) continue;
        const fy = terrainHeightAt(fx, fz);
        if (fy < WATER_LEVEL + 0.7) continue;
        if (fy > 120) continue;
        const fsc = 0.72 + rand() * 0.86;
        _tmpObj.position.set(fx, fy - 0.04, fz);
        _tmpObj.rotation.set(0, rand() * Math.PI * 2, 0);
        _tmpObj.scale.set(fsc, fsc * (0.76 + rand() * 0.42), fsc);
        _tmpObj.updateMatrix();
        fernMesh.setMatrixAt(fnPlaced, _tmpObj.matrix);
        setAnchor(fernAnchors, fnPlaced, fx, fz, fy, fsc);
        // Mix lush forest ferns with subtle sun-dappled golden wildflower accents
        if (rand() < 0.22) {
          _tmpColor.set(w.treeSecondary).lerp(wildCol, 0.42);
        } else {
          _tmpColor.set(w.treePrimary).multiplyScalar(0.84 + rand() * 0.28);
        }
        fernMesh.setColorAt(fnPlaced, _tmpColor);
        fnPlaced++;
      }
      fernMesh.count = fnPlaced;
      fernMesh.computeBoundingSphere();
      if (fernMesh.boundingSphere) fernMesh.boundingSphere.radius += 2;
      this.worldGroup.add(fernMesh);
      this.worldDisposables.push(fernGeo);
    }

    // Weathered Mossy Fallen Forest Logs grounding RDR2 woodlands!
    if (isOrganicBark && layout.archetype !== 'urban_grid') {
      const logCount = 130;
      const logGeo = new THREE.CylinderGeometry(0.46, 0.58, 5.8, 12, 5);
      logGeo.rotateZ(Math.PI / 2);
      const lp = logGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < lp.count; i++) {
        const vx = lp.getX(i);
        const vy = lp.getY(i);
        const vz = lp.getZ(i);
        lp.setY(i, vy + Math.sin(vx * 0.6) * 0.09);
        lp.setZ(i, vz + Math.cos(vx * 0.45) * 0.08);
      }
      logGeo.computeVertexNormals();
      const logMat = new THREE.MeshStandardMaterial({
        color: '#573b26',
        map: this.barkTex,
        bumpMap: this.barkBumpTex,
        bumpScale: 0.46,
        roughness: 0.94,
        metalness: 0.0,
      });
      const logMossCol = new THREE.Color(w.groundPrimary).lerp(new THREE.Color('#4d6b34'), 0.52);
      logMat.onBeforeCompile = (shader) => {
        shader.uniforms.uLogMoss = { value: logMossCol };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vLogN;`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLogN = normalize(objectNormal);`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nuniform vec3 uLogMoss;\nvarying vec3 vLogN;`)
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>\nfloat lMoss = smoothstep(0.32, 0.86, vLogN.y);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uLogMoss * 0.82, lMoss * 0.62);`,
          );
      };
      const logMesh = new THREE.InstancedMesh(logGeo, logMat, logCount);
      logMesh.castShadow = !this.isSoftwareGl;
      logMesh.receiveShadow = true;
      let lPlaced = 0;
      for (let attempt = 0; attempt < 900 && lPlaced < logCount; attempt++) {
        const ang = rand() * Math.PI * 2;
        const r = 46 + rand() * 1450;
        const lx = Math.cos(ang) * r;
        const lz = Math.sin(ang) * r;
        if (layout.waterBasins.some((b) => Math.hypot(lx - b.x, lz - b.z) < b.radius + 9)) continue;
        if (isInGrandRiverBand(lx, lz, layout.grandRiver, 10)) continue;
        if (Math.hypot(lx, lz - 18) < 26) continue;
        const ly = terrainHeightAt(lx, lz);
        if (ly < WATER_LEVEL + 1.0) continue;
        const lsc = 0.8 + rand() * 0.65;
        _tmpObj.position.set(lx, ly + 0.24 * lsc, lz);
        _tmpObj.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
        _tmpObj.scale.set(lsc, lsc * 0.92, lsc);
        _tmpObj.updateMatrix();
        logMesh.setMatrixAt(lPlaced, _tmpObj.matrix);
        _tmpColor.set('#ffffff').multiplyScalar(0.76 + rand() * 0.34);
        logMesh.setColorAt(lPlaced, _tmpColor);
        lPlaced++;
      }
      logMesh.count = lPlaced;
      logMesh.computeBoundingSphere();
      this.worldGroup.add(logMesh);
      this.worldDisposables.push(logGeo, logMat);
    }

    // Smooth Diverse Rock Archetypes (3 distinct smooth shapes + smooth companion pebbles!)
    const rockCount = 460;
    const rStyle = layout.rockStyle;

    // Archetype 0: Smooth Rounded River Boulder with flat grounded bottom
    const boulderGeo = new THREE.SphereGeometry(2.6, 20, 14);
    {
      const rp = boulderGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rp.count; i++) {
        let vx = rp.getX(i);
        let vy = rp.getY(i);
        let vz = rp.getZ(i);
        const disp = 1 + Math.sin(vx * 0.82 + vy * 0.7) * Math.cos(vz * 0.9 - vy * 0.5) * 0.14;
        vx *= disp;
        vz *= disp;
        if (vy < -1.0) vy = -1.0 + (vy + 1.0) * 0.32;
        rp.setXYZ(i, vx, vy * 0.84, vz);
      }
      boulderGeo.computeVertexNormals();
    }

    // Archetype 1: Smooth Stratified Ledge Slab
    const slabGeo = new THREE.CylinderGeometry(2.75, 3.65, 1.85, 20, 4);
    {
      const rp = slabGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rp.count; i++) {
        const vx = rp.getX(i);
        const vy = rp.getY(i);
        const vz = rp.getZ(i);
        const soft = 1 + Math.sin(vx * 0.65 - vz * 0.72) * 0.12;
        rp.setXYZ(i, vx * soft, vy, vz * soft);
      }
      slabGeo.computeVertexNormals();
    }

    // Archetype 2: Smooth Standing Monolith
    const monolithGeo = new THREE.SphereGeometry(1.85, 18, 14);
    {
      const rp = monolithGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rp.count; i++) {
        const vx = rp.getX(i);
        let vy = rp.getY(i) * 1.95;
        const vz = rp.getZ(i);
        const disp = 1 + Math.sin(vx * 0.95 + vy * 0.32) * 0.1;
        if (vy < -2.4) vy = -2.4 + (vy + 2.4) * 0.25;
        rp.setXYZ(i, vx * disp, vy, vz * disp);
      }
      monolithGeo.computeVertexNormals();
    }

    const rockMat = new THREE.MeshStandardMaterial({
      map: this.rockTex,
      bumpMap: this.rockBumpTex,
      bumpScale: rStyle === 'shard' ? 0.12 : 0.34,
      roughness: rStyle === 'shard' ? 0.2 : 0.86,
      metalness: rStyle === 'shard' ? 0.48 : 0.04,
      envMapIntensity: rStyle === 'shard' ? 1.5 : 0.88,
    });
    if (rStyle !== 'shard') {
      const lichenCol = new THREE.Color(w.groundPrimary).lerp(new THREE.Color('#657a52'), 0.42);
      rockMat.onBeforeCompile = (shader) => {
        shader.uniforms.uLichenCol = { value: lichenCol };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vRockN;\nvarying float vRockY;`)
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>\nvRockN = normalize(objectNormal);\nvRockY = position.y;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nuniform vec3 uLichenCol;\nvarying vec3 vRockN;\nvarying float vRockY;`)
          .replace(
            '#include <color_fragment>',
            `
            #include <color_fragment>
            float topMoss = smoothstep(0.4, 0.85, vRockN.y);
            float strata = sin(vRockY * 3.8 + vRockN.x * 2.2) * 0.07;
            diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + strata), uLichenCol * 0.9, topMoss * 0.48);
            diffuseColor.rgb *= mix(0.62, 1.08, smoothstep(-1.8, 1.2, vRockY));
            `,
          );
      };
    }

    const rockMeshes = [
      new THREE.InstancedMesh(boulderGeo, rockMat, rockCount * 2),
      new THREE.InstancedMesh(slabGeo, rockMat, rockCount),
      new THREE.InstancedMesh(monolithGeo, rockMat, rockCount),
    ];
    for (const rm of rockMeshes) {
      rm.castShadow = !this.isSoftwareGl;
      rm.receiveShadow = true;
    }
    const rCounts = [0, 0, 0];
    for (let i = 0; i < rockCount; i++) {
      const ang = rand() * Math.PI * 2;
      const r = 52 + rand() * (WORLD_RADIUS - 1200);
      const rx = Math.cos(ang) * r;
      const rz = Math.sin(ang) * r;
      const ry = terrainHeightAt(rx, rz);
      const sc = 0.78 + rand() * 1.9;
      const kindIdx = i % 3;
      const rm = rockMeshes[kindIdx];

      _tmpObj.position.set(rx, ry + sc * (kindIdx === 2 ? 1.75 : kindIdx === 1 ? 0.48 : 0.6), rz);
      _tmpObj.rotation.set(
        kindIdx === 0 ? rand() * 0.32 : (rand() - 0.5) * 0.08,
        rand() * Math.PI * 2,
        kindIdx === 0 ? rand() * 0.32 : (rand() - 0.5) * 0.08,
      );
      _tmpObj.scale.set(
        sc * (kindIdx === 1 ? 1.48 : 0.94 + rand() * 0.36),
        sc * (kindIdx === 2 ? 1.35 : 0.76 + rand() * 0.22),
        sc * (kindIdx === 1 ? 1.34 : 0.94 + rand() * 0.36),
      );
      _tmpObj.updateMatrix();
      rm.setMatrixAt(rCounts[kindIdx], _tmpObj.matrix);
      _tmpColor.set(rStyle === 'shard' ? w.hero.accentColor : w.rockColor).multiplyScalar(0.84 + rand() * 0.32);
      rm.setColorAt(rCounts[kindIdx], _tmpColor);
      rCounts[kindIdx]++;
      const rockR = kindIdx === 1 ? 3.8 * sc : kindIdx === 2 ? 2.15 * sc : 2.65 * sc;
      const rockMaxY = ry + sc * (kindIdx === 2 ? 5.1 : kindIdx === 1 ? 1.75 : 2.4);
      this.addCircleObstacle(rx, rz, rockR, ry - 1, rockMaxY);

      // Smooth companion pebble nestled beside each boulder
      const sa = rand() * Math.PI * 2;
      const sd = sc * (2.2 + rand() * 1.4);
      const sx = rx + Math.cos(sa) * sd;
      const sz = rz + Math.sin(sa) * sd;
      const sy = terrainHeightAt(sx, sz);
      const ssc = sc * (0.28 + rand() * 0.24);
      _tmpObj.position.set(sx, sy + ssc * 0.42, sz);
      _tmpObj.rotation.set(rand() * 0.35, rand() * Math.PI * 2, rand() * 0.35);
      _tmpObj.scale.set(ssc * 1.18, ssc * 0.66, ssc);
      _tmpObj.updateMatrix();
      rockMeshes[0].setMatrixAt(rCounts[0], _tmpObj.matrix);
      _tmpColor.set(rStyle === 'shard' ? w.hero.accentColor : w.rockColor).multiplyScalar(0.78 + rand() * 0.26);
      rockMeshes[0].setColorAt(rCounts[0], _tmpColor);
      rCounts[0]++;
      if (ssc > 0.42) {
        this.addCircleObstacle(sx, sz, 2.35 * ssc, sy - 0.5, sy + 1.8 * ssc);
      }
    }
    rockMeshes.forEach((rm, idx) => {
      rm.count = rCounts[idx];
      rm.computeBoundingSphere();
      this.worldGroup.add(rm);
    });
    this.worldDisposables.push(boulderGeo, slabGeo, monolithGeo, rockMat);

    // Tomb Raider River Gorge Framing: wet mossy shoreline boulders, flat stone shelves & edge shoals along Grand River!
    if (layout.grandRiver) {
      const gr = layout.grandRiver;
      const wetRiverRockMat = new THREE.MeshStandardMaterial({
        map: this.rockTex,
        bumpMap: this.rockBumpTex,
        bumpScale: 0.36,
        roughness: 0.28,
        metalness: 0.08,
        envMapIntensity: 1.25,
      });
      const rBoulderCount = 260;
      const rBoulderMesh = new THREE.InstancedMesh(boulderGeo, wetRiverRockMat, rBoulderCount);
      const rSlabMesh = new THREE.InstancedMesh(slabGeo, wetRiverRockMat, rBoulderCount);
      rBoulderMesh.castShadow = !this.isSoftwareGl;
      rBoulderMesh.receiveShadow = true;
      rSlabMesh.castShadow = !this.isSoftwareGl;
      rSlabMesh.receiveShadow = true;
      let rbIdx = 0;
      let rsIdx = 0;

      for (let i = 0; i < rBoulderCount; i++) {
        const rx = -3400 + (i / (rBoulderCount - 1)) * 6800 + (rand() - 0.5) * 28;
        // Keep central Crossroads crossing corridor & dock clear!
        if (Math.abs(rx) < 42) continue;
        const cz = grandRiverCenterZAt(rx, gr);
        const sideSign = i % 2 === 0 ? -1 : 1;
        // Mix of wet bank boulders (just outside waterline) and shallow edge shoal rocks (0.76..1.18 * halfWidth)
        const bankDist = gr.halfWidth * (0.78 + rand() * 0.42);
        const bx = rx + (rand() - 0.5) * 6;
        const bz = cz + sideSign * bankDist;
        const by = terrainHeightAt(bx, bz);
        const sc = 0.72 + rand() * 1.45;
        const useSlab = i % 3 === 1 && rsIdx < rBoulderCount;

        _tmpObj.position.set(bx, Math.max(by, WATER_LEVEL - 1.1) + sc * (useSlab ? 0.35 : 0.58), bz);
        _tmpObj.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.22);
        _tmpObj.scale.set(
          sc * (useSlab ? 1.55 : 1.05 + rand() * 0.35),
          sc * (useSlab ? 0.65 : 0.74 + rand() * 0.24),
          sc * (useSlab ? 1.32 : 0.96 + rand() * 0.32),
        );
        _tmpObj.updateMatrix();
        _tmpColor.set(w.rockColor).lerp(new THREE.Color('#1f2f2b'), 0.42).multiplyScalar(0.75 + rand() * 0.28);

        if (useSlab) {
          rSlabMesh.setMatrixAt(rsIdx, _tmpObj.matrix);
          rSlabMesh.setColorAt(rsIdx, _tmpColor);
          rsIdx++;
        } else if (rbIdx < rBoulderCount) {
          rBoulderMesh.setMatrixAt(rbIdx, _tmpObj.matrix);
          rBoulderMesh.setColorAt(rbIdx, _tmpColor);
          rbIdx++;
        }
        // Only register obstacle for large bank boulders so water swimming stays silky smooth
        if (bankDist >= gr.halfWidth * 0.92 && sc > 1.05) {
          this.addCircleObstacle(bx, bz, (useSlab ? 3.2 : 2.35) * sc, by - 1, WATER_LEVEL + 2.4 * sc);
        }
      }
      rBoulderMesh.count = rbIdx;
      rSlabMesh.count = rsIdx;
      rBoulderMesh.computeBoundingSphere();
      rSlabMesh.computeBoundingSphere();
      this.worldGroup.add(rBoulderMesh, rSlabMesh);
      this.worldDisposables.push(wetRiverRockMat);
    }

    // Shared GPU Parallax Interior Mapping shaders for ALL building windows (zero extra geometry!)
    const houseInteriorMat = createInteriorMappingMaterial(w.hero.accentColor, 2.0, 2.0, 0.78);
    const towerInteriorMat = createInteriorMappingMaterial(w.hero.accentColor, 5.0, 12.0, 0.72);
    this.worldDisposables.push(houseInteriorMat, towerInteriorMat);

    // Living Villages, Houses, Teahouses, Cottages & Village Wells across the colossal world!
    const roofPalette = [w.landmark === 'skyscraper' ? '#0f172a' : '#1e293b', '#7f1d1d', '#334155', '#4c1d95'];
    const placeBuilding = (bx: number, bz: number, rotY: number, kind: 'house' | 'teahouse' | 'cottage' | 'well') => {
      if (layout.waterBasins.some((b) => Math.hypot(bx - b.x, bz - b.z) < b.radius + 14)) return;
      if (isInGrandRiverBand(bx, bz, layout.grandRiver, 18)) return;
      if (Math.hypot(bx, bz - 18) < 28 || Math.hypot(bx, bz - 62) < 24) return;
      if (activeFriends.some((fr) => Math.hypot(bx - fr.x, bz - fr.z) < 28)) return;
      const by = terrainHeightAt(bx, bz);
      if (by < WATER_LEVEL + 1.2) return;
      const rCol = roofPalette[Math.floor(rand() * roofPalette.length)];
      const obj =
        kind === 'teahouse'
          ? buildTeahouse(w.hero.accentColor, this.woodTex, this.rockTex, houseInteriorMat)
          : kind === 'cottage'
            ? buildStoneCottage(rCol, this.rockTex, this.rockBumpTex, houseInteriorMat)
            : kind === 'well'
              ? buildVillageWell(this.woodTex, this.rockTex)
              : buildJapaneseHouse(rCol, '#f3ede0', this.woodTex, this.rockTex, houseInteriorMat);
      obj.position.set(bx, by - 0.18, bz);
      obj.rotation.y = rotY;
      this.worldGroup.add(obj);
      if (kind === 'teahouse') {
        this.addBoxObstacle(bx, bz, 7.2, 5.7, rotY, by - 0.5, by + 13.5);
        this.mapHousesList.push({ x: bx, z: bz, kind: 'teahouse' });
      } else if (kind === 'cottage') {
        this.addBoxObstacle(bx, bz, 4.4, 3.9, rotY, by - 0.5, by + 8.5);
        this.mapHousesList.push({ x: bx, z: bz, kind: 'cottage' });
      } else if (kind === 'well') {
        this.addCircleObstacle(bx, bz, 1.95, by - 0.5, by + 4.8);
      } else {
        this.addBoxObstacle(bx, bz, 6.1, 4.8, rotY, by - 0.5, by + 9.5);
        this.mapHousesList.push({ x: bx, z: bz, kind: 'house' });
      }
      if (kind !== 'well') {
        addLanternHalo(bx, by + 3.2, bz, '#fde68a', kind === 'teahouse' ? 6.2 : 4.2);
      }
    };

    // 1. Crossroads Starting Village District (warm welcoming village flanking spawn!)
    placeBuilding(-38, 18, Math.PI / 2, 'teahouse');
    placeBuilding(38, 14, -Math.PI / 2, 'house');
    placeBuilding(-36, -12, Math.PI * 0.42, 'house');
    placeBuilding(38, -14, -Math.PI * 0.4, 'cottage');
    placeBuilding(-20, 42, Math.PI * 0.85, 'cottage');
    placeBuilding(24, 42, -Math.PI * 0.85, 'house');
    placeBuilding(-18, 22, 0, 'well');

    // Lakeside waterfront cottages, teahouses & inns framing every scenic lake!
    if (layout.waterBasins.length > 0) {
      layout.waterBasins.forEach((basin, bi) => {
        const perp = basin.bridgeRot + Math.PI / 2;
        const rShore = basin.radius + 24;
        placeBuilding(
          basin.x + Math.cos(perp) * rShore,
          basin.z - Math.sin(perp) * rShore,
          perp + Math.PI,
          bi % 2 === 0 ? 'teahouse' : 'house',
        );
        placeBuilding(
          basin.x - Math.cos(perp) * rShore,
          basin.z + Math.sin(perp) * rShore,
          perp,
          'cottage',
        );
        placeBuilding(
          basin.x + Math.cos(basin.bridgeRot) * (basin.radius + 28),
          basin.z - Math.sin(basin.bridgeRot) * (basin.radius + 28),
          basin.bridgeRot + Math.PI,
          'house',
        );
      });
    }

    // 2. Five Friend Sanctuary Hamlets
    for (let fi = 0; fi < activeFriends.length; fi++) {
      const fr = activeFriends[fi];
      const baseAng = Math.atan2(fr.z, fr.x) + Math.PI * 0.5;
      placeBuilding(fr.x + Math.cos(baseAng) * 52, fr.z + Math.sin(baseAng) * 52, baseAng + Math.PI, fi % 2 === 0 ? 'teahouse' : 'house');
      placeBuilding(fr.x - Math.cos(baseAng) * 54, fr.z - Math.sin(baseAng) * 54, baseAng, 'cottage');
      placeBuilding(fr.x + Math.cos(baseAng + 0.72) * 62, fr.z + Math.sin(baseAng + 0.72) * 62, baseAng + 2.2, 'house');
      placeBuilding(fr.x + Math.cos(baseAng) * 38, fr.z + Math.sin(baseAng) * 38, 0, 'well');
    }

    // 3. Wave Function Collapse (WFC) Procedural Village & City Districts with Connected Roads!
    const roadTileGeo = new THREE.PlaneGeometry(24, 24);
    roadTileGeo.rotateX(-Math.PI / 2);
    const roadTileMat = new THREE.MeshStandardMaterial({
      color: w.pathColor,
      map: this.rockTex,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.worldDisposables.push(roadTileGeo, roadTileMat);

    const wfcCenters: [number, number, boolean][] = [
      [-125, -45, layout.archetype === 'urban_grid'],
      [135, -55, layout.archetype === 'urban_grid'],
      [680, 360, w.index % 2 === 0],
      [-760, 420, true],
      [0, -1180, layout.archetype === 'urban_grid'],
      [-860, -680, false],
      // Provincial cities & valley towns
      [1850, 1080, w.index % 2 === 0],
      [-2120, 1280, false],
      [2380, -1420, layout.archetype === 'urban_grid'],
      [-2240, -1540, true],
      [340, 2680, false],
      [-420, -2760, w.index % 2 === 1],
      // 6 Colossal Far-Frontier Metropolises across the 10× expanse!
      [4800, 2600, true],
      [-5100, 2900, layout.archetype === 'urban_grid'],
      [5400, -3200, layout.archetype === 'urban_grid'],
      [-5200, -3400, w.index % 2 === 0],
      [600, 7400, false],
      [-800, -7600, true],
      // 12 Deep-Realm Outer Citadels & Crossroads Towns across the 88 km world!
      [9600, 4400, true],
      [-9800, 4900, false],
      [10400, -5600, layout.archetype === 'urban_grid'],
      [-10800, -5400, w.index % 2 === 0],
      [14800, 8200, true],
      [-15200, -7800, layout.archetype === 'urban_grid'],
      [16400, -9200, false],
      [-16800, 9600, true],
      [21000, 2400, layout.archetype === 'urban_grid'],
      [-21600, -2800, false],
      [2200, 20800, true],
      [-2600, -21400, w.index % 2 === 1],
    ];
    wfcCenters.forEach(([cx, cz, urban], wi) => {
      const cells = generateWfcDistrict(5, 193 + w.index * 47 + wi * 131, urban);
      const cellSize = 24;
      for (const cell of cells) {
        const bx = cx + (cell.gx - 2) * cellSize;
        const bz = cz + (cell.gz - 2) * cellSize;
        if (layout.waterBasins.some((b) => Math.hypot(bx - b.x, bz - b.z) < b.radius + 16)) continue;
        if (isInGrandRiverBand(bx, bz, layout.grandRiver, 18)) continue;
        if (activeFriends.some((fr) => Math.hypot(bx - fr.x, bz - fr.z) < 42)) continue;
        const by = terrainHeightAt(bx, bz);
        if (by < WATER_LEVEL + 1.2) continue;

        const kind = cell.rule.kind;
        if (kind.startsWith('road') || kind === 'plaza_well') {
          const road = new THREE.Mesh(roadTileGeo, roadTileMat);
          road.position.set(bx, by + 0.14, bz);
          road.receiveShadow = true;
          this.worldGroup.add(road);
          if (kind === 'plaza_well') {
            const well = buildVillageWell(this.woodTex, this.rockTex);
            well.position.set(bx, by - 0.1, bz);
            this.worldGroup.add(well);
            this.addCircleObstacle(bx, bz, 1.95, by - 0.5, by + 4.8);
            addLanternHalo(bx, by + 3.0, bz, w.hero.accentColor, 5.2);
          }
        } else if (kind === 'tower_block') {
          const h = 44 + (rand() * 38);
          const tower = buildSkyscraper(h, '#1e293b', w.hero.accentColor, towerInteriorMat);
          tower.position.set(bx, by - 0.25, bz);
          tower.rotation.y = cell.rule.rotY;
          this.worldGroup.add(tower);
          this.addBoxObstacle(bx, bz, 7.2, 7.2, cell.rule.rotY, by - 0.5, by + h + 2);
          this.mapHousesList.push({ x: bx, z: bz, kind: 'tower' });
        } else if (kind === 'teahouse_block') {
          placeBuilding(bx, bz, cell.rule.rotY, 'teahouse');
        } else if (kind === 'cottage_block') {
          placeBuilding(bx, bz, cell.rule.rotY, 'cottage');
        } else if (kind === 'house_block') {
          placeBuilding(bx, bz, cell.rule.rotY, 'house');
        }
      }
    });

    // 3b. Four Solid Navigable Ancient Stone Mazes (Labyrinths) with Carved Corridors & Corner Lanterns!
    const mazeWallMat = new THREE.MeshStandardMaterial({
      color: w.rockColor,
      map: this.rockTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    const mazeCapMat = new THREE.MeshStandardMaterial({
      color: '#57534e',
      roughness: 0.82,
    });
    const mazeCenters: [number, number][] = [
      [340, -180],
      [-540, 290],
      [1480, 960],
      [-2160, -1480],
    ];
    this.worldDisposables.push(mazeWallMat, mazeCapMat);
    const buildMazeWall = (wx: number, wz: number, lenX: number, lenZ: number, wallH = 5.4) => {
      const wy = Math.max(WATER_LEVEL + 0.5, terrainHeightAt(wx, wz));
      const slab = new THREE.Mesh(new THREE.BoxGeometry(lenX, wallH, lenZ), mazeWallMat);
      slab.position.set(wx, wy + wallH * 0.5 - 0.35, wz);
      slab.castShadow = true;
      slab.receiveShadow = true;
      this.worldGroup.add(slab);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(lenX + 0.45, 0.45, lenZ + 0.45), mazeCapMat);
      cap.position.set(wx, wy + wallH - 0.15, wz);
      this.worldGroup.add(cap);
      this.addBoxObstacle(wx, wz, lenX * 0.5, lenZ * 0.5, 0, wy - 0.6, wy + wallH + 0.5);
    };
    this.mazeCenters3D = [];
    mazeCenters.forEach(([rawCx, rawCz], mi) => {
      let mx = rawCx;
      let mz = rawCz;
      if (layout.waterBasins.some((b) => Math.hypot(mx - b.x, mz - b.z) < b.radius + 58) || isInGrandRiverBand(mx, mz, layout.grandRiver, 68)) {
        mx += 190 * (mi % 2 === 0 ? 1 : -1);
        mz += 220;
      }
      this.mazeCenters3D.push([mx, mz]);
      const grid = 5;
      const cell = 13.5;
      const thick = 1.6;
      const halfSpan = (grid * cell) * 0.5;
      // Deterministic carved DFS maze connectivity
      const hWalls = Array.from({ length: grid + 1 }, () => Array<boolean>(grid).fill(true));
      const vWalls = Array.from({ length: grid }, () => Array<boolean>(grid + 1).fill(true));
      const visited = Array.from({ length: grid }, () => Array<boolean>(grid).fill(false));
      const stack: [number, number][] = [[2, 2]];
      visited[2][2] = true;
      let seed = 917 + w.index * 131 + mi * 71;
      const nextR = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      while (stack.length > 0) {
        const [cx, cz] = stack[stack.length - 1];
        const dirs: [number, number, string][] = [];
        if (cx > 0 && !visited[cx - 1][cz]) dirs.push([cx - 1, cz, 'L']);
        if (cx < grid - 1 && !visited[cx + 1][cz]) dirs.push([cx + 1, cz, 'R']);
        if (cz > 0 && !visited[cx][cz - 1]) dirs.push([cx, cz - 1, 'U']);
        if (cz < grid - 1 && !visited[cx][cz + 1]) dirs.push([cx, cz + 1, 'D']);
        if (dirs.length === 0) {
          stack.pop();
          continue;
        }
        const [nx, nz, d] = dirs[Math.floor(nextR() * dirs.length)];
        if (d === 'L') vWalls[cz][cx] = false;
        else if (d === 'R') vWalls[cz][cx + 1] = false;
        else if (d === 'U') hWalls[cz][cx] = false;
        else hWalls[cz + 1][cx] = false;
        visited[nx][nz] = true;
        stack.push([nx, nz]);
      }
      // Open clear North & South grand entry gates!
      hWalls[0][2] = false;
      hWalls[grid][2] = false;
      // Extra cross-passages for fun Warhorse weaving
      if (mi % 2 === 0) vWalls[2][2] = false;
      else hWalls[2][1] = false;

      for (let gz = 0; gz <= grid; gz++) {
        for (let gx = 0; gx < grid; gx++) {
          if (!hWalls[gz][gx]) continue;
          const wx = mx - halfSpan + gx * cell + cell * 0.5;
          const wz = mz - halfSpan + gz * cell;
          buildMazeWall(wx, wz, cell + thick, thick, 5.4);
        }
      }
      for (let gz = 0; gz < grid; gz++) {
        for (let gx = 0; gx <= grid; gx++) {
          if (!vWalls[gz][gx]) continue;
          const wx = mx - halfSpan + gx * cell;
          const wz = mz - halfSpan + gz * cell + cell * 0.5;
          buildMazeWall(wx, wz, thick, cell + thick, 5.4);
        }
      }
      // Golden center beacon halo & map marker so players spot the labyrinth from afar!
      const cy = Math.max(WATER_LEVEL + 0.6, terrainHeightAt(mx, mz));
      addLanternHalo(mx, cy + 4.8, mz, '#facc15', 14.0);
      addLanternHalo(mx, cy + 5.8, mz - halfSpan - 1.5, '#38bdf8', 7.5);
      addLanternHalo(mx, cy + 5.8, mz + halfSpan + 1.5, '#38bdf8', 7.5);
      this.mapHousesList.push({ x: mx, z: mz, kind: 'tower' });
    });

    // 4. Soaring Bird Flocks circling mountains, shrines & far 10× frontier metropolises!
    const flockCenters: [number, number, number][] = [
      [0, -220, 110],
      [620, 380, 155],
      [-740, -340, 168],
      [1350, -820, 210],
      [-1480, 920, 225],
      [2520, 1460, 280],
      [-2860, 1640, 295],
      [3140, -1840, 320],
      [-3220, -1920, 300],
      [4800, 2600, 390],
      [-5200, -3400, 410],
      [600, 7200, 440],
    ];
    for (const [fx, fz, alt] of flockCenters) {
      for (let bi = 0; bi < 5; bi++) {
        const bird = buildBirdRig();
        bird.group.scale.setScalar(1.3 + rand() * 0.9);
        this.worldGroup.add(bird.group);
        this.birds.push({
          centerX: fx,
          centerZ: fz,
          altitude: alt + (rand() - 0.5) * 32,
          radius: 75 + rand() * 145,
          angle: (bi / 5) * Math.PI * 2 + rand() * 0.6,
          speed: 0.22 + rand() * 0.16,
          flapPhase: rand() * Math.PI * 2,
          group: bird.group,
          leftWing: bird.leftWing,
          rightWing: bird.rightWing,
        });
      }
    }

    // World-Themed Weather Particle Cloud (follows player smoothly!)
    if (w.weather !== 'none') {
      const count = 650;
      const posArr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        posArr[i * 3] = (rand() - 0.5) * 140;
        posArr[i * 3 + 1] = rand() * 44;
        posArr[i * 3 + 2] = (rand() - 0.5) * 140;
      }
      const wGeo = new THREE.BufferGeometry();
      wGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      const weatherColor =
        w.weather === 'petals'
          ? '#fbcfe8'
          : w.weather === 'snow'
            ? '#f8fafc'
            : w.weather === 'rain'
              ? '#7dd3fc'
              : w.weather === 'embers'
                ? '#fb923c'
                : w.weather === 'sparks'
                  ? w.hero.accentColor
                  : w.weather === 'sand'
                    ? '#fde68a'
                    : w.weather === 'leaves'
                      ? '#86efac'
                      : w.weather === 'stars'
                        ? '#fef08a'
                        : '#94a3b8';
      const wMat = new THREE.PointsMaterial({
        color: weatherColor,
        size: w.weather === 'snow' || w.weather === 'petals' ? 0.72 : w.weather === 'rain' ? 0.46 : 0.6,
        map: this.glowTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      this.weatherPoints = new THREE.Points(wGeo, wMat);
      this.worldGroup.add(this.weatherPoints);
      this.worldDisposables.push(wGeo, wMat);
    }

    // Senkaimon World Gate Portal to travel between all 40 animated-series worlds!
    this.portal = buildSenkaimonPortal();
    const py = terrainHeightAt(this.portalPos.x, this.portalPos.z);
    this.portal.group.position.set(this.portalPos.x, py, this.portalPos.z);
    this.worldGroup.add(this.portal.group);
    this.addCircleObstacle(this.portalPos.x - 4.4, this.portalPos.z, 0.72, py, py + 9.0);
    this.addCircleObstacle(this.portalPos.x + 4.4, this.portalPos.z, 0.72, py, py + 9.0);
  }

  private addSoulOrb(x: number, z: number, id: number) {
    const y = Math.max(WATER_LEVEL + 0.8, terrainHeightAt(x, z)) + 1.5;
    const mesh = buildSoulOrb();
    mesh.position.set(x, y, z);
    this.entityGroup.add(mesh);
    this.orbs.push({ id, x, y, z, collected: false, mesh });
  }

  private spawnWorldEntities(w: AnimeWorld3DSpec) {
    let nextId = 1;
    const hpScale = 1 + w.index * 0.04;

    // Build Playable Companion Hero rig (toggled with C so you can clear the whole world AS them!)
    const pComp = buildCrossoverHero(w.hero);
    pComp.hpBarGroup.visible = false;
    pComp.root.visible = this.playingAsHero;
    pComp.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.entityGroup.add(pComp.root);
    this.playableCompanionRig = pComp;
    this.cacheCompanionWetMaterials(pComp.root, pComp.energyMat);
    this.hero.root.visible = !this.playingAsHero;

    // Spawn the Series Main Hero NPC! (Ally fights beside Ichigo, Rival duels Ichigo!)
    const npcRig = buildCrossoverHero(w.hero);
    const isAlly = w.hero.role === 'ally';
    const npcX = isAlly ? -5.5 : 0;
    const npcZ = isAlly ? 12 : -58;
    const npcY = terrainHeightAt(npcX, npcZ);
    npcRig.root.position.set(npcX, npcY, npcZ);
    npcRig.root.visible = !(this.playingAsHero && isAlly);
    this.entityGroup.add(npcRig.root);

    const npcMaxHp = isAlly ? 240 : Math.round(280 * hpScale);
    this.crossoverNpc = {
      rig: npcRig,
      x: npcX,
      y: npcY,
      z: npcZ,
      vx: 0,
      vz: 0,
      yaw: isAlly ? 0 : Math.PI,
      hp: npcMaxHp,
      maxHp: npcMaxHp,
      alive: true,
      attackCooldown: 0.9,
      blastCooldown: 2.2,
      hitFlash: 0,
      enraged: false,
      walkPhase: 0,
    };

    // Spawn 5 Friend Shrines + Series-Themed Villain Squads at per-world dynamic positions!
    const activeFriends = getActiveFriendSpecs();
    for (const spec of activeFriends) {
      const fy = terrainHeightAt(spec.x, spec.z);
      const mesh = buildFriendCharacter(spec);
      mesh.position.set(spec.x, fy + 0.5, spec.z);
      this.entityGroup.add(mesh);

      const cage = buildSpiritualCage(spec.beaconColor);
      cage.group.position.set(spec.x, fy, spec.z);
      this.entityGroup.add(cage.group);

      this.friends.push({
        id: spec.id,
        x: spec.x,
        z: spec.z,
        y: fy,
        rescued: false,
        cageHp: 70,
        maxCageHp: 70,
        mesh,
        cage,
      });

      const squad: HollowKind[] =
        spec.id === 'renji'
          ? ['boss', 'brute', 'brute', 'cero', 'cero', 'adjuchas', 'adjuchas']
          : spec.id === 'chad'
            ? ['brute', 'brute', 'cero', 'adjuchas', 'adjuchas']
            : spec.id === 'uryu'
              ? ['cero', 'cero', 'brute', 'adjuchas', 'adjuchas']
              : ['brute', 'cero', 'adjuchas', 'adjuchas', 'adjuchas'];

      for (let i = 0; i < squad.length; i++) {
        const kind = squad[i];
        const isBoss = kind === 'boss';
        const ang = (i / squad.length) * Math.PI * 2 + 0.4;
        const rad = isBoss ? 14.5 : kind === 'cero' ? 20.0 : 14.0;
        const hx = spec.x + Math.cos(ang) * rad;
        const hz = spec.z + Math.sin(ang) * rad;
        const hy = terrainHeightAt(hx, hz);
        const hm = buildHollowEnemy(kind, w.villains);
        hm.root.position.set(hx, hy, hz);
        this.entityGroup.add(hm.root);

        const baseHp = kind === 'boss' ? 320 : kind === 'brute' ? 155 : kind === 'cero' ? 85 : 95;
        const maxHp = Math.round(baseHp * hpScale);
        const label =
          kind === 'boss'
            ? w.villains.bossName
            : kind === 'brute'
              ? w.villains.bruteName
              : kind === 'cero'
                ? w.villains.rangedName
                : w.villains.minionName;

        this.hollows.push({
          id: nextId++,
          name: label,
          kind,
          isBoss,
          enraged: false,
          homeFriendId: spec.id,
          x: hx,
          y: hy,
          z: hz,
          vx: 0,
          vz: 0,
          yaw: 0,
          hp: maxHp,
          maxHp,
          alive: true,
          hitFlash: 0,
          attackCooldown: 1.0 + i * 0.35,
          windup: 0,
          ceroCharge: 0,
          chargeOrb: null,
          root: hm.root,
          body: hm.body,
          leftArm: hm.leftArm,
          rightArm: hm.rightArm,
          leftLeg: hm.leftLeg,
          rightLeg: hm.rightLeg,
          auraRing: hm.auraRing,
          maskMat: hm.maskMat,
          hpBarFill: hm.hpBarFill,
          hpBarGroup: hm.hpBarGroup,
        });
      }
    }

    // Spawn the Iconic Bleach Anime Villain Commander leading the world's enemy squads!
    const vSpec = getWorldVillainCommander(w.index);
    this.commanderSpec = vSpec;
    this.commanderBlastCd = 2.4;
    const cmdRig = buildCrossoverHero(villainToPortraitSpec(vSpec));
    cmdRig.root.scale.setScalar(vSpec.scale);
    cmdRig.hpBarGroup.visible = true;
    cmdRig.hpBarGroup.scale.setScalar(1.35);
    const cmdX = 0;
    const cmdZ = -108;
    const cmdY = terrainHeightAt(cmdX, cmdZ);
    cmdRig.root.position.set(cmdX, cmdY, cmdZ);
    this.entityGroup.add(cmdRig.root);
    this.commanderAuraRing = cmdRig.auraRing;

    const cmdMaxHp = Math.round(520 * hpScale);
    const cmdState: HollowState = {
      id: -777,
      name: vSpec.name,
      kind: 'boss',
      isBoss: true,
      enraged: false,
      homeFriendId: 'rukia',
      x: cmdX,
      y: cmdY,
      z: cmdZ,
      vx: 0,
      vz: 0,
      yaw: 0,
      hp: cmdMaxHp,
      maxHp: cmdMaxHp,
      alive: true,
      hitFlash: 0,
      attackCooldown: 1.4,
      windup: 0,
      ceroCharge: 0,
      chargeOrb: null,
      root: cmdRig.root,
      body: cmdRig.body,
      leftArm: cmdRig.leftArm,
      rightArm: cmdRig.rightArm,
      leftLeg: cmdRig.leftLeg,
      rightLeg: cmdRig.rightLeg,
      cape: cmdRig.cape,
      auraRing: cmdRig.auraRing,
      baseEmissiveColor: vSpec.energyColor,
      baseEmissiveIntensity: 0.85,
      maskMat: cmdRig.energyMat,
      hpBarFill: cmdRig.hpBarFill,
      hpBarGroup: cmdRig.hpBarGroup,
    };
    this.hollows.push(cmdState);
    this.commanderState = cmdState;

    // 4 Loyal Elite Escort Guards flanking the Bleach Villain Commander!
    const guardOffsets: [number, number, HollowKind][] = [
      [-11, -98, 'brute'],
      [11, -98, 'brute'],
      [-16, -114, 'cero'],
      [16, -114, 'cero'],
    ];
    for (const [gx, gz, kind] of guardOffsets) {
      const gy = terrainHeightAt(gx, gz);
      const gm = buildHollowEnemy(kind, w.villains);
      gm.root.position.set(gx, gy, gz);
      this.entityGroup.add(gm.root);
      const maxHp = Math.round((kind === 'brute' ? 165 : 95) * hpScale);
      this.hollows.push({
        id: nextId++,
        name: kind === 'brute' ? w.villains.bruteName : w.villains.rangedName,
        kind,
        isBoss: false,
        enraged: false,
        homeFriendId: 'rukia',
        x: gx,
        y: gy,
        z: gz,
        vx: 0,
        vz: 0,
        yaw: 0,
        hp: maxHp,
        maxHp,
        alive: true,
        hitFlash: 0,
        attackCooldown: 1.2,
        windup: 0,
        ceroCharge: 0,
        chargeOrb: null,
        root: gm.root,
        body: gm.body,
        leftArm: gm.leftArm,
        rightArm: gm.rightArm,
        leftLeg: gm.leftLeg,
        rightLeg: gm.rightLeg,
        auraRing: gm.auraRing,
        maskMat: gm.maskMat,
        hpBarFill: gm.hpBarFill,
        hpBarGroup: gm.hpBarGroup,
      });
    }

    // Expanded roaming villain patrols across crossroads, shrines & outer wilds!
    const scouts: [number, number, HollowKind][] = [
      [18, -28, 'adjuchas'],
      [-18, -30, 'adjuchas'],
      [14, -95, 'brute'],
      [-24, -98, 'cero'],
      [42, -16, 'adjuchas'],
      [-48, -14, 'cero'],
      [62, -62, 'brute'],
      [-64, -56, 'adjuchas'],
      [88, 22, 'adjuchas'],
      [-92, 24, 'brute'],
      [128, -42, 'cero'],
      [-128, -36, 'cero'],
      [115, 118, 'brute'],
      [-115, 128, 'adjuchas'],
      [0, -155, 'brute'],
      [34, 96, 'adjuchas'],
    ];
    for (const [sx, sz, kind] of scouts) {
      const sy = terrainHeightAt(sx, sz);
      const hm = buildHollowEnemy(kind, w.villains);
      hm.root.position.set(sx, sy, sz);
      this.entityGroup.add(hm.root);
      const baseHp = kind === 'brute' ? 140 : kind === 'cero' ? 75 : 70;
      const maxHp = Math.round(baseHp * hpScale);
      this.hollows.push({
        id: nextId++,
        name: kind === 'brute' ? w.villains.bruteName : kind === 'cero' ? w.villains.rangedName : w.villains.minionName,
        kind,
        isBoss: false,
        enraged: false,
        homeFriendId: 'rukia',
        x: sx,
        y: sy,
        z: sz,
        vx: 0,
        vz: 0,
        yaw: 0,
        hp: maxHp,
        maxHp,
        alive: true,
        hitFlash: 0,
        attackCooldown: 1.2,
        windup: 0,
        ceroCharge: 0,
        chargeOrb: null,
        root: hm.root,
        body: hm.body,
        leftArm: hm.leftArm,
        rightArm: hm.rightArm,
        leftLeg: hm.leftLeg,
        rightLeg: hm.rightLeg,
        auraRing: hm.auraRing,
        maskMat: hm.maskMat,
        hpBarFill: hm.hpBarFill,
        hpBarGroup: hm.hpBarGroup,
      });
    }

    // 3 Spiritual Seal Rune Pillar Puzzles anchored around the active world's friend shrines!
    let pillarId = 1;
    const puzzleOffsets: [number, number][] = [
      [-24, 34],
      [24, 34],
      [0, -28],
    ];
    for (const pSpec of PUZZLE_SPECS) {
      const hostFriend = activeFriends.find((fr) => fr.id === pSpec.friendId);
      const basePts = hostFriend
        ? puzzleOffsets.map(([ox, oz]): [number, number] => [hostFriend.x + ox, hostFriend.z + oz])
        : pSpec.pillars;
      for (const [px, pz] of basePts) {
        const py = terrainHeightAt(px, pz);
        const rp = buildRunePillar(pSpec.color);
        rp.group.position.set(px, py, pz);
        this.entityGroup.add(rp.group);
        this.addCircleObstacle(px, pz, 1.25, py - 0.5, py + 4.8);
        this.runePillars.push({
          id: pillarId++,
          puzzleId: pSpec.id,
          friendId: pSpec.friendId,
          x: px,
          y: py,
          z: pz,
          lit: false,
          color: pSpec.color,
          group: rp.group,
          crystal: rp.crystal,
          crystalMat: rp.crystalMat,
        });
      }
    }

    // Trail Soul Orbs curving from Central Plaza out to all 5 active world shrines!
    let orbId = 1;
    for (const fr of activeFriends) {
      for (const t of [0.16, 0.34, 0.52, 0.7, 0.86]) {
        const sway = Math.sin(t * Math.PI * 2 + w.index) * 24;
        this.addSoulOrb(fr.x * t + sway, fr.z * t - sway * 0.5, orbId++);
      }
    }

    // 34 Interactive Traps guarding avenues, ruins, friend shrines & outer secret trails!
    const trapKinds: TrapState['kind'][] = ['spike', 'blade', 'geyser', 'mine'];
    let trapId = 1;
    const spawnTrap = (tx: number, tz: number, kind: TrapState['kind']) => {
      const ty = terrainHeightAt(tx, tz);
      if (kind === 'spike') {
        const rig = buildSpikeTrapRig();
        rig.group.position.set(tx, ty, tz);
        this.entityGroup.add(rig.group);
        this.traps.push({
          id: trapId++,
          kind,
          x: tx,
          y: ty,
          z: tz,
          phase: trapId * 0.9,
          cycleSpeed: 1.55,
          detonated: false,
          group: rig.group,
          spikes: rig.spikes,
          ringMat: rig.ringMat,
        });
      } else if (kind === 'blade') {
        const rig = buildBladeTrapRig();
        rig.group.position.set(tx, ty, tz);
        this.entityGroup.add(rig.group);
        this.traps.push({
          id: trapId++,
          kind,
          x: tx,
          y: ty,
          z: tz,
          phase: trapId * 0.7,
          cycleSpeed: 2.35,
          detonated: false,
          group: rig.group,
          spinner: rig.spinner,
        });
      } else if (kind === 'geyser') {
        const rig = buildGeyserTrapRig();
        rig.group.position.set(tx, ty, tz);
        this.entityGroup.add(rig.group);
        this.traps.push({
          id: trapId++,
          kind,
          x: tx,
          y: ty,
          z: tz,
          phase: trapId * 1.15,
          cycleSpeed: 1.28,
          detonated: false,
          group: rig.group,
          pillar: rig.pillar,
          ringMat: rig.ringMat,
        });
      } else {
        const rig = buildMineTrapRig();
        rig.group.position.set(tx, ty, tz);
        this.entityGroup.add(rig.group);
        this.traps.push({
          id: trapId++,
          kind,
          x: tx,
          y: ty,
          z: tz,
          phase: trapId * 0.6,
          cycleSpeed: 3.1,
          detonated: false,
          group: rig.group,
          orbMat: rig.orbMat,
        });
      }
    };

    // Place traps along the 5 shrine avenues
    for (let fi = 0; fi < activeFriends.length; fi++) {
      const fr = activeFriends[fi];
      for (let ti = 0; ti < 3; ti++) {
        const t = 0.28 + ti * 0.25;
        const side = (ti % 2 === 0 ? 1 : -1) * 11;
        const len = Math.hypot(fr.x, fr.z) || 1;
        const px = (-fr.z / len) * side;
        const pz = (fr.x / len) * side;
        spawnTrap(fr.x * t + px, fr.z * t + pz, trapKinds[(fi + ti) % 4]);
      }
    }
    // Outer ring & boss citadel perimeter traps
    for (let i = 0; i < 19; i++) {
      const ang = (i / 19) * Math.PI * 2 + w.index * 0.21;
      const dist = i < 7 ? 240 + i * 48 : 820 + (i % 5) * 190;
      spawnTrap(Math.cos(ang) * dist, Math.sin(ang) * dist, trapKinds[i % 4]);
    }

    // 36 Spinning Spirit Boost Rings launching heroes across the colossal 10× expanded continent!
    let boostId = 1;
    for (const fr of activeFriends) {
      const len = Math.hypot(fr.x, fr.z) || 1;
      const dirX = fr.x / len;
      const dirZ = fr.z / len;
      const yaw = Math.atan2(dirX, dirZ);
      for (const frac of [0.24, 0.52, 0.78]) {
        const bx = fr.x * frac;
        const bz = fr.z * frac;
        const by = Math.max(WATER_LEVEL + 0.5, terrainHeightAt(bx, bz));
        const rig = buildSpiritBoostRing(w.hero.accentColor);
        rig.group.position.set(bx, by, bz);
        rig.group.rotation.y = yaw;
        this.entityGroup.add(rig.group);
        this.boostRings.push({
          id: boostId++,
          x: bx,
          y: by,
          z: bz,
          dirX,
          dirZ,
          cooldown: 0,
          group: rig.group,
          outer: rig.outer,
          inner: rig.inner,
        });
      }
    }
    for (let i = 0; i < 21; i++) {
      const ang = (i / 21) * Math.PI * 2 + 0.35;
      const r = i < 7 ? 1100 + (i % 2) * 580 : i < 14 ? 2600 + (i % 3) * 760 : 5200 + (i % 3) * 800;
      const bx = Math.cos(ang) * r;
      const bz = Math.sin(ang) * r;
      const by = Math.max(WATER_LEVEL + 0.5, terrainHeightAt(bx, bz));
      const rig = buildSpiritBoostRing(i < 7 ? '#38bdf8' : w.hero.energyColor);
      rig.group.position.set(bx, by, bz);
      rig.group.rotation.y = ang + Math.PI / 2;
      this.entityGroup.add(rig.group);
      this.boostRings.push({
        id: boostId++,
        x: bx,
        y: by,
        z: bz,
        dirX: -Math.sin(ang),
        dirZ: Math.cos(ang),
        cooldown: 0,
        group: rig.group,
        outer: rig.outer,
        inner: rig.inner,
      });
    }

    // 44 Hidden Discoverable Treasures & Surprises (30 Ornate Treasure Chests + 14 Ancient Lore Shrines!)
    const secretNames = [
      'Gotei Relic Chest',
      'Kido Vault Chest',
      'Zanpakuto Temper Cache',
      'Seireitei Strongbox',
      'Hueco Gold Chest',
      'Quincy Crest Chest',
      'Soul King Coffer',
      'Captain Supply Chest',
      'Spirit Pearl Box',
      'Hollow Fang Chest',
      'Karakura Vault Chest',
      'Vizard Cache Chest',
      'Fullbring Trunk',
      'Squad Zero Coffer',
      'Sokyoku Strongbox',
      'Royal Guard Chest',
      'Shunpo Relic Box',
      'Lakeside Pearl Chest',
      'Dragon Vein Coffer',
      'Sakura Vault Chest',
      'Frostblade Cache',
      'Twin Moon Strongbox',
      'Crimson Dawn Chest',
      'Spirit Forge Chest',
      'Celestial Trunk',
      'Hidden Oasis Coffer',
      'Reiatsu Tome Box',
      'Golden Lotus Chest',
      'Phantom Treasure Box',
      'Elder Forge Coffer',
      'Shrine of Dawn',
      'Shrine of Echoes',
      'Shrine of Blades',
      'Shrine of Starlight',
      'Shrine of Resolve',
      'Shrine of Tempest',
      'Shrine of Zenith',
      'Shrine of Eternity',
      'Shrine of Hyorinmaru',
      'Shrine of Senbonzakura',
      'Shrine of Tensa',
      'Shrine of Lakes',
      'Shrine of Atlas',
      'Shrine of Legends',
    ];
    const worldLayout = getActiveWorldLayout3D();
    const mazeChestCenters: [number, number][] =
      this.mazeCenters3D.length === 4
        ? this.mazeCenters3D
        : [
            [340, -180],
            [-540, 290],
            [1480, 960],
            [-2160, -1480],
          ];
    for (let si = 0; si < 76; si++) {
      const isShrine = si >= 54;
      let sx = 0;
      let sz = 0;
      if (si < 4) {
        // Guaranteed Legendary Golden Chest right inside the center of EVERY Stone Maze!
        sx = mazeChestCenters[si][0];
        sz = mazeChestCenters[si][1];
      } else if (si < 14 && worldLayout.waterBasins.length > 0) {
        const basin = worldLayout.waterBasins[(si - 4) % worldLayout.waterBasins.length];
        const bAng = basin.bridgeRot + Math.PI * 0.35 + si * 0.72;
        sx = basin.x + Math.cos(bAng) * (basin.radius + 16);
        sz = basin.z + Math.sin(bAng) * (basin.radius + 16);
      } else {
        const ang = (si / 76) * Math.PI * 2 + w.index * 0.42 + (isShrine ? 0.14 : 0);
        const dist = isShrine
          ? 920 + (si % 7) * 1150
          : 170 + (si % 9) * 580 + (si > 34 ? 3200 : 0);
        sx = Math.cos(ang) * dist;
        sz = Math.sin(ang) * dist;
      }
      if (
        si >= 4 &&
        (worldLayout.waterBasins.some((b) => Math.hypot(sx - b.x, sz - b.z) < b.radius + 10) ||
          isInGrandRiverBand(sx, sz, worldLayout.grandRiver, 14))
      ) {
        const rcz = grandRiverCenterZAt(sx, worldLayout.grandRiver);
        sz = rcz + (sz >= rcz ? 1 : -1) * (worldLayout.grandRiver.halfWidth + 24);
      }
      const sy = Math.max(WATER_LEVEL + 0.8, terrainHeightAt(sx, sz));
      if (isShrine) {
        const rig = buildSecretShrineRig('#22d3ee');
        rig.group.position.set(sx, sy, sz);
        this.entityGroup.add(rig.group);
        this.addCircleObstacle(sx, sz, 1.9, sy - 0.5, sy + 5.8);
        this.secrets.push({
          id: si + 1,
          kind: 'shrine',
          name: secretNames[si % secretNames.length],
          x: sx,
          y: sy,
          z: sz,
          found: false,
          openProgress: 0,
          group: rig.group,
          ring: rig.ring,
          orb: rig.orb,
          beam: rig.beam,
        });
      } else {
        const rig = buildSecretChestRig('#facc15');
        rig.group.position.set(sx, sy, sz);
        rig.group.rotation.y = -(si * 0.65) + Math.PI / 2;
        this.entityGroup.add(rig.group);
        this.addCircleObstacle(sx, sz, 1.15, sy - 0.5, sy + 1.8);
        this.secrets.push({
          id: si + 1,
          kind: 'chest',
          name: si < 4 ? `Labyrinth Vault Chest #${si + 1}` : secretNames[si % secretNames.length],
          x: sx,
          y: sy,
          z: sz,
          found: false,
          openProgress: 0,
          group: rig.group,
          lid: rig.lid,
          beam: rig.glowBeam,
        });
      }
    }

    // 4 Named Story Informants (RDR-style trail from Crossroads -> Lake Pier -> Frontier -> Citadel!)
    const lake0 = worldLayout.waterBasins[0] ?? {
      name: 'Mirror Soul Lake',
      x: 210,
      z: -165,
      radius: 42,
      hasBridge: true,
      bridgeRot: 0.4,
    };
    const lake1 = worldLayout.waterBasins[1] ?? lake0;
    const dockAng0 = lake0.bridgeRot + Math.PI * 0.5;
    const boatmanX = lake0.x + Math.cos(dockAng0) * (lake0.radius + 9);
    const boatmanZ = lake0.z + Math.sin(dockAng0) * (lake0.radius + 9);
    const frontierFriend = activeFriends[2] ?? activeFriends[0];
    const scoutX = frontierFriend.x * 0.55;
    const scoutZ = frontierFriend.z * 0.55;
    const bossFriend = activeFriends[4] ?? activeFriends[activeFriends.length - 1];
    const sentX = bossFriend.x * 0.78;
    const sentZ = bossFriend.z * 0.78;

    const boatCompass = formatCompass3D(14, 6, boatmanX, boatmanZ);
    const scoutCompass = formatCompass3D(boatmanX, boatmanZ, scoutX, scoutZ);
    const sentCompass = formatCompass3D(scoutX, scoutZ, sentX, sentZ);
    const bossCompass = formatCompass3D(sentX, sentZ, bossFriend.x, bossFriend.z);

    const informantSeeds: Omit<InformantState, 'y' | 'group' | 'beacon' | 'ring'>[] = [
      {
        id: 1,
        chapterIndex: 0,
        name: 'Watchman Kenji',
        title: 'Crossroads Outpost Watchman',
        x: 14,
        z: 6,
        coatColor: '#7c2d12',
        hatColor: '#451a03',
        accentColor: '#f59e0b',
        hairColor: '#3f2e21',
        talked: false,
        nextStopName: `Boatman Jin at ${lake0.name}`,
        targetX: boatmanX,
        targetZ: boatmanZ,
        lines: [
          `Traveler, stay sharp — ${this.commanderSpec.name} and their legion locked down all five sanctuaries across ${w.name}.`,
          `My patrol spotted Boatman Jin anchoring his skiff along ${lake0.name} (${boatCompass.label} from here).`,
          `Ride to the lake pier and speak with Jin. He has charted the safe bridge crossings and enemy patrol routes.`,
        ],
        lakeIntel: `${lake0.name} lies ${boatCompass.label} with a solid timber bridge and moored boat, while ${lake1.name} holds pearl chests along its reeds.`,
        villainIntel: `${this.commanderSpec.name} (${this.commanderSpec.title}) waits deep in the ${bossFriend.regionName}. Rescue allies along the way before assaulting their stronghold!`,
      },
      {
        id: 2,
        chapterIndex: 1,
        name: 'Boatman Jin',
        title: `${lake0.name} Ferryman`,
        x: boatmanX,
        z: boatmanZ,
        coatColor: '#1e3a5f',
        hatColor: '#92400e',
        accentColor: '#38bdf8',
        hairColor: '#94a3b8',
        talked: false,
        nextStopName: 'Scout Captain Hana (Frontier Camp)',
        targetX: scoutX,
        targetZ: scoutZ,
        lines: [
          `Good to see an unbroken blade at ${lake0.name}. The mists have been restless since those cages slammed shut.`,
          `Use the wooden bridge whenever you cross deep basins — Hollows try to ambush travelers at the riverbanks.`,
          `Take the overland trail ${scoutCompass.label} to reach Scout Captain Hana. She tracked the road straight to the high citadel.`,
        ],
        lakeIntel: `I marked every lakeside chest and village house onto your World Map (press U). There are ${worldLayout.waterBasins.length} named lakes across this realm!`,
        villainIntel: `Beware ${this.commanderSpec.name}'s ${this.commanderSpec.signatureAttack} — dodge with Shift when their spirit aura flares crimson.`,
      },
      {
        id: 3,
        chapterIndex: 2,
        name: 'Scout Captain Hana',
        title: 'Frontier Cartographer',
        x: scoutX,
        z: scoutZ,
        coatColor: '#14532d',
        hatColor: '#713f12',
        accentColor: '#4ade80',
        hairColor: '#1e293b',
        talked: false,
        nextStopName: 'Sentinel Toma (Citadel Vanguard)',
        targetX: sentX,
        targetZ: sentZ,
        lines: [
          `Right on schedule, warrior. I charted the ridge lines from ${frontierFriend.regionName} all the way to the outer fortifications.`,
          `Our captive friends are sealed in ${activeFriends.map((af) => af.regionName).slice(0, 3).join(', ')} and beyond.`,
          `Push ${sentCompass.label} to rendezvous with Sentinel Toma outside the Citadel gates — he has eyes on ${this.commanderSpec.name}.`,
        ],
        lakeIntel: `Ancient chests and shrines sit beside lakeshores and mountain hamlets. Break them open to temper your Zanpakuto level!`,
        villainIntel: `${this.commanderSpec.name} commands every squad in ${w.series} here. Defeating them shatters enemy morale across a 120m radius!`,
      },
      {
        id: 4,
        chapterIndex: 3,
        name: 'Sentinel Toma',
        title: 'Citadel Vanguard',
        x: sentX,
        z: sentZ,
        coatColor: '#581c87',
        hatColor: '#1e1b4b',
        accentColor: '#c084fc',
        hairColor: '#e2e8f0',
        talked: false,
        nextStopName: `${bossFriend.regionName} Citadel & Portal`,
        targetX: bossFriend.x,
        targetZ: bossFriend.z,
        lines: [
          `Keep your voice low — ${this.commanderSpec.name}'s command banner is just ${bossCompass.label} ahead at ${bossFriend.regionName}.`,
          `Shatter the final spiritual cage, cut down ${this.commanderSpec.name}, and free any remaining friends across the compass.`,
          `Once every ally stands free, the Senkaimon Portal back at Crossroads opens to the next realm. Good hunting!`,
        ],
        lakeIntel: `If your health drops, fall back along the lakeshore inns or collect glowing Soul Orbs near shrines.`,
        villainIntel: `Unleash Bankai (V) as soon as ${this.commanderSpec.name} enters their enraged crimson phase!`,
      },
    ];

    for (const seed of informantSeeds) {
      const iy = Math.max(WATER_LEVEL + 0.6, terrainHeightAt(seed.x, seed.z));
      const rig = buildTravelerNpcRig(seed.coatColor, seed.hatColor, seed.accentColor);
      rig.root.position.set(seed.x, iy, seed.z);
      rig.root.rotation.y = Math.atan2(-seed.x, -seed.z);
      this.entityGroup.add(rig.root);
      this.addCircleObstacle(seed.x, seed.z, 0.9, iy - 0.5, iy + 2.6);
      this.informants.push({
        ...seed,
        y: iy,
        group: rig.root,
        beacon: rig.beacon,
        ring: rig.ring,
      });
    }

    // Spawn the hero's loyal Warhorse right beside the Crossroads plaza!
    this.horseX = -6.5;
    this.horseZ = 18;
    this.horseY = Math.max(WATER_LEVEL + 0.4, terrainHeightAt(this.horseX, this.horseZ));
    this.horseYaw = 0.35;
    const hRig = buildWarhorseRig('#5d341c', '#18100a', '#662b12', w.hero.accentColor || '#d97706');
    hRig.root.position.set(this.horseX, this.horseY, this.horseZ);
    hRig.root.rotation.y = this.horseYaw;
    this.entityGroup.add(hRig.root);
    this.horseRig = hRig;

    // Reset player transform
    this.playerX = 0;
    this.playerZ = 18;
    this.playerY = terrainHeightAt(this.playerX, this.playerZ);
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.playerYaw = 0;
    this.cameraYaw = 0;
    this.cameraPitch = 0.3;
    this.manualCamCooldown = 0;
    this.southLatchActive = false;
    this.southBasisYaw = 0;
    this.grounded = true;
    this.isGliding = false;
    this.gaitPhase = 0;
    this.landSquash = 0;
    this.hp = 140;
    this.maxHp = 140;
    this.reiatsu = 100;
    this.maxReiatsu = 100;
    this.stamina = 100;
    this.bankaiCharge = 0;
    this.bankaiActive = false;
    this.bankaiTimeLeft = 0;
    this.counterBuff = false;
    this.damageFlash = 0;
    this.speedFlash = 0;
    this.slowMoTimer = 0;
    this.slowMoTotal = 0;
    this.slowMoCooldown = 0;
    this.slowMoLabel = null;
    this.slowMoWasActive = false;
    this.storyCard = null;
    this.storyTimer = 0;
    this.pleaShownIds.clear();
    this.inCombat = false;
    this.lastComboRank = 0;
    this.isLocked = false;
    this.lockTargetId = null;
    this.comboCount = 0;
    this.idleSec = 0;
    this.targetFov = 58;
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.curCamPos.set(0, this.playerY + 6.8, this.playerZ + 13);
    this.curCamTarget.set(0, this.playerY + 2.1, this.playerZ - 2);
  }

  public startGame() {
    this.score = 0;
    this.hollowsDefeated = 0;
    this.soulOrbsCollected = 0;
    this.perfectDodges = 0;
    this.elapsed = 0;
    this.loadWorld(this.currentWorldIndex, true);
    bleachAudio.setCombatMode(false);
    bleachAudio.startMusic();
  }

  public warpToWorld(index: number) {
    this.loadWorld(index, true);
    bleachAudio.startMusic();
  }

  public nextWorld() {
    this.loadWorld(this.currentWorldIndex + 1, true);
  }

  public setVirtualStick(x: number, y: number) {
    this.virtualStickX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualStickY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public dismissWorldIntro() {
    this.worldIntroTimer = 0;
  }

  public togglePlayableHero(force?: boolean) {
    const next = force !== undefined ? force : !this.playingAsHero;
    if (next === this.playingAsHero) return;
    this.playingAsHero = next;
    if (this.hero) this.hero.root.visible = !next;
    if (this.playableCompanionRig) {
      this.playableCompanionRig.root.visible = next;
      this.playableCompanionRig.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.playableCompanionRig.root.rotation.y = this.playerYaw;
    }
    if (this.crossoverNpc && this.currentWorld.hero.role === 'ally') {
      this.crossoverNpc.rig.root.visible = !next;
    }
    const w = this.currentWorld;
    const prof = next ? getHeroAbilityProfile(w) : getIchigoProfile();
    const col = next ? w.hero.energyColor : '#38bdf8';
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, col, 9.5, 0.55);
    this.spawnBurst(this.playerX, this.playerY + 1.6, this.playerZ, col, 24, 11);
    bleachAudio.play('bankai');
    this.showToast(
      `Now Playing: ${next ? w.hero.name : 'Ichigo Kurosaki'}`,
      `${prof.meleeName} · ${prof.blastName} · ${prof.ultimateName}`,
    );
  }

  public selectWeapon(index: number) {
    const idx = Math.max(0, Math.min(WEAPONS_3D.length - 1, Math.floor(index)));
    this.weaponIndex = idx;
    if (this.hero?.weaponGroups) {
      this.hero.weaponGroups.forEach((wg, wi) => {
        wg.visible = wi === idx;
      });
    }
    const wInfo = WEAPONS_3D[idx];
    this.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, wInfo.color, 18, 9);
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, wInfo.color, 5.4, 0.42);
    bleachAudio.play('comboChime');
    this.showToast(`${wInfo.name} Equipped (Lv.${this.weaponLevel})`, 'Signature Zanpakuto form active!');
    this.emitHud();
  }

  public warpToPoint(x: number, z: number) {
    if (this.phase !== 'PLAYING') return;
    const lim = WORLD_RADIUS - 120;
    const wx = THREE.MathUtils.clamp(x, -lim, lim);
    const wz = THREE.MathUtils.clamp(z, -lim, lim);
    const baseTerrain = Math.max(WATER_LEVEL + 0.5, terrainHeightAt(wx, wz));
    const bRes = this.getBridgeSurfaceAndCollision(wx, baseTerrain + 4.5, wz, 0.74, 2.2);
    const targetY = Math.max(baseTerrain, bRes.floorBoostY) + 0.35;
    const col = this.resolveWorldObstacles(wx, targetY, wz, 0.74, 2.2);
    this.playerX = col.x;
    this.playerZ = col.z;
    this.playerY = Math.max(WATER_LEVEL + 0.5, terrainHeightAt(col.x, col.z), col.floorBoostY);
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.grounded = true;
    this.isGliding = false;
    this.playerYaw = this.cameraYaw;
    this.curCamTarget.set(this.playerX, this.playerY + 2.2, this.playerZ);
    this.curCamPos.set(
      this.playerX + Math.sin(this.cameraYaw) * this.cameraDist,
      this.playerY + 6.5,
      this.playerZ + Math.cos(this.cameraYaw) * this.cameraDist,
    );
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#38bdf8', 9.0, 0.55);
    this.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, '#facc15', 22, 11);
    bleachAudio.play('shunpo');
    this.showToast('SHUNPO MAP WARP!', `Arrived at ${getRegionAt(this.playerX, this.playerZ, this.currentWorld).name}`);
    this.emitHud();
  }

  public toggleHorseMount() {
    if (this.phase !== 'PLAYING' || this.activeDialogue || !this.horseRig) return;
    if (this.isMounted) {
      this.isMounted = false;
      this.isGalloping = false;
      this.horseX = this.playerX;
      this.horseZ = this.playerZ;
      this.horseY = this.playerY;
      this.horseYaw = this.playerYaw;
      // Step smoothly to the left side of the horse, resolved clear of walls & horse body
      const rightX = Math.cos(this.playerYaw);
      const rightZ = -Math.sin(this.playerYaw);
      const rawDx = this.playerX - rightX * 2.45;
      const rawDz = this.playerZ - rightZ * 2.45;
      const safeDismount = this.resolveWorldObstacles(rawDx, this.playerY, rawDz, 0.74, 2.2);
      this.playerX = safeDismount.x;
      this.playerZ = safeDismount.z;
      this.spawnBurst(this.horseX, this.horseY + 0.6, this.horseZ, '#e2e8f0', 7, 4.0);
      bleachAudio.play('land');
      this.showToast('Dismounted Warhorse', 'Press B anytime to whistle and ride again');
    } else {
      if (this.horseWhistleCooldown > 0) return;
      this.horseWhistleCooldown = 0.45;
      this.isMounted = true;
      this.isGliding = false;
      this.horseX = this.playerX;
      this.horseZ = this.playerZ;
      this.horseY = this.playerY;
      this.horseYaw = this.playerYaw;
      this.horseStamina = Math.max(this.horseStamina, 55);
      bleachAudio.play('horseWhistle');
      this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#facc15', 5.2, 0.5);
      this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, '#fde047', 12, 6.2);
      this.showToast('Mounted Warhorse!', 'Hold Shift to Gallop fast · Space to Jump · B to Dismount');
    }
    this.emitHud();
  }

  public triggerAction(
    kind: 'attack' | 'getsuga' | 'bankai' | 'dash' | 'jump' | 'interact' | 'lockOn' | 'switchHero' | 'horse',
  ) {
    if (this.phase !== 'PLAYING') return;
    if (kind === 'attack') this.performSlash();
    else if (kind === 'getsuga') this.fireGetsuga();
    else if (kind === 'bankai') this.activateBankai();
    else if (kind === 'dash') this.performShunpo();
    else if (kind === 'jump') this.performJump();
    else if (kind === 'interact') this.tryInteract();
    else if (kind === 'lockOn') this.toggleLockOn();
    else if (kind === 'switchHero') this.togglePlayableHero();
    else if (kind === 'horse') this.toggleHorseMount();
  }

  private activateBankai() {
    if (this.bankaiActive || this.bankaiCharge < 100) return;
    this.bankaiActive = true;
    this.bankaiTimeLeft = 11.5;
    this.bankaiCharge = 0;
    this.reiatsu = this.maxReiatsu;
    this.stamina = this.maxStamina;
    this.camShake = Math.max(this.camShake, 0.8);
    this.speedFlash = 0.95;
    this.targetFov = 70;
    const activeProf = this.playingAsHero ? getHeroAbilityProfile(this.currentWorld) : getIchigoProfile();
    const ultCol = activeProf.ultColor;
    const label = this.playingAsHero ? activeProf.ultimateName.toUpperCase() : 'BANKAI · TENSA ZANGETSU';
    bleachAudio.play('bankai');
    this.triggerSwordSlowMo(0.85, 0.24, label, this.playerX, this.playerY + 1.5, this.playerZ, ultCol, true);
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, ultCol, 14.5, 0.85);
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#facc15', 10.2, 0.58);
    this.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, ultCol, 36, 15.0);
    this.showToast(
      `${activeProf.ultimateName}!`,
      this.playingAsHero ? `${this.currentWorld.hero.name} unleashed full power!` : 'Blazing crimson power & speed unleashed!',
    );
  }

  private triggerSwordSlowMo(
    duration: number,
    scale: number,
    label: string,
    x: number,
    y: number,
    z: number,
    color: string,
    force = false,
  ) {
    if (!force && this.slowMoCooldown > 0) return;
    this.slowMoTimer = duration;
    this.slowMoTotal = duration;
    this.slowMoScale = scale;
    this.slowMoCooldown = force ? 2.4 : 4.2;
    this.slowMoLabel = label;
    this.slowMoWasActive = true;
    this.speedFlash = Math.max(this.speedFlash, 0.92);
    this.camShake = Math.max(this.camShake, 0.48);
    this.targetFov = 50;
    bleachAudio.play('slowMoBlade');

    // Dramatic angled steel-slash shockwave rings at the sword impact point
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i === 0 ? '#ffffff' : color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.ringGeo, mat);
      ring.position.set(x, y, z);
      ring.rotation.set(i === 0 ? 0.55 : -0.42, this.playerYaw + (i === 0 ? 0.35 : -0.65), 0.72);
      this.entityGroup.add(ring);
      this.groundRings.push({ mesh: ring, life: duration * 0.95, maxLife: duration * 0.95, maxScale: i === 0 ? 6.8 : 9.2 });
    }
    this.spawnBurst(x, y, z, color, 20, 12.5);
  }

  private showToast(text: string, sub: string) {
    this.toastText = text;
    this.toastSub = sub;
    this.toastTimer = 3.4;
  }

  private showStoryCard(card: BleachStoryCard, duration = 6.2) {
    this.storyCard = card;
    this.storyTimer = duration;
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number, speed = 8) {
    const mat = new THREE.MeshBasicMaterial({ color });
    this.entityDisposables.push(mat);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.entityGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 1.8 + Math.random() * sp * 0.85,
        vz: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  private collectWetMaterials(
    root: THREE.Object3D,
    excludeMats: Set<THREE.Material>,
  ): {
    mat: THREE.MeshStandardMaterial;
    origColor: THREE.Color;
    origRoughness: number;
    origEnv: number;
    origClearcoat?: number;
  }[] {
    const seen = new Set<THREE.Material>();
    const out: {
      mat: THREE.MeshStandardMaterial;
      origColor: THREE.Color;
      origRoughness: number;
      origEnv: number;
      origClearcoat?: number;
    }[] = [];
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (seen.has(m) || excludeMats.has(m)) continue;
        seen.add(m);
        if (m instanceof THREE.MeshStandardMaterial && !m.transparent && m.emissiveIntensity <= 0.05) {
          out.push({
            mat: m,
            origColor: m.color.clone(),
            origRoughness: m.roughness,
            origEnv: m.envMapIntensity,
            origClearcoat: m instanceof THREE.MeshPhysicalMaterial ? m.clearcoat : undefined,
          });
        }
      }
    });
    return out;
  }

  private cacheHeroWetMaterials() {
    this.heroWetMatCache = this.collectWetMaterials(this.hero.root, new Set([this.hero.bladeMat]));
  }

  private cacheCompanionWetMaterials(root: THREE.Object3D, energyMat: THREE.Material) {
    this.companionWetMatCache = this.collectWetMaterials(root, new Set([energyMat]));
  }

  private applyWetnessToHero(wet: number) {
    const clamped = THREE.MathUtils.clamp(wet, 0, 1);
    if (clamped <= 0.004 && this.lastAppliedWet <= 0.004) return;
    this.lastAppliedWet = clamped;
    const all = [...this.heroWetMatCache, ...this.companionWetMatCache];
    for (const entry of all) {
      entry.mat.color.copy(entry.origColor).multiplyScalar(1 - clamped * 0.28);
      entry.mat.roughness = THREE.MathUtils.lerp(entry.origRoughness, 0.14, clamped);
      entry.mat.envMapIntensity = entry.origEnv * (1 + clamped * 0.85);
      if (entry.origClearcoat !== undefined && entry.mat instanceof THREE.MeshPhysicalMaterial) {
        entry.mat.clearcoat = THREE.MathUtils.lerp(entry.origClearcoat, 0.92, clamped);
      }
    }
  }

  private spawnWaterDrip(x: number, y: number, z: number, color = '#bae6fd', count = 1) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
    this.entityDisposables.push(mat);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.72, y + Math.random() * 0.9, z + (Math.random() - 0.5) * 0.72);
      m.scale.setScalar(0.55);
      this.entityGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.4 - Math.random() * 0.65,
        vz: (Math.random() - 0.5) * 0.45,
        life: 0.32 + Math.random() * 0.16,
        maxLife: 0.48,
      });
    }
  }

  private spawnGroundRing(
    x: number,
    y: number,
    z: number,
    color: string,
    maxScale = 4.6,
    maxLife = 0.45,
  ) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(x, y + 0.14, z);
    mesh.scale.setScalar(0.35);
    this.entityGroup.add(mesh);
    this.groundRings.push({ mesh, life: maxLife, maxLife, maxScale });
  }

  private spawnEnergyProjectile(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: string,
    fromAlly: boolean,
    damage: number,
    life = 2.4,
  ) {
    const mat = new THREE.MeshBasicMaterial({ color });
    this.entityDisposables.push(mat);
    const mesh = new THREE.Mesh(this.orbGeo, mat);
    mesh.position.set(x, y, z);
    this.entityGroup.add(mesh);
    this.projectiles.push({ mesh, x, y, z, vx, vy, vz, life, fromAlly, damage, color });
  }

  private lightPillar(rp: RunePillarState) {
    if (rp.lit) return;
    rp.lit = true;
    rp.crystalMat.emissiveIntensity = 2.6;
    rp.crystal.scale.setScalar(1.26);
    this.score += 250;
    this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 25);
    this.spawnBurst(rp.x, rp.y + 4.0, rp.z, rp.color, 20, 9.5);
    this.spawnGroundRing(rp.x, rp.y, rp.z, rp.color, 6.2, 0.55);
    bleachAudio.play('crystalHit');

    const groupPillars = this.runePillars.filter((p) => p.puzzleId === rp.puzzleId);
    if (groupPillars.every((p) => p.lit) && !this.solvedPuzzles.has(rp.puzzleId)) {
      this.solvedPuzzles.add(rp.puzzleId);
      const spec = PUZZLE_SPECS.find((s) => s.id === rp.puzzleId)!;
      this.score += 900;
      bleachAudio.play('puzzleSolved');
      this.showToast(`${spec.name} Unlocked!`, 'Seal weakened & bonus Soul Orbs spawned!');

      if (spec.friendId) {
        const fr = this.friends.find((f) => f.id === spec.friendId);
        if (fr && !fr.rescued) {
          fr.cageHp = Math.max(10, fr.cageHp - 40);
          this.spawnGroundRing(fr.x, fr.y, fr.z, spec.color, 11.0, 0.85);
        }
      } else {
        // Bonus Ancient Relic Puzzle unlocks map knowledge, heals hero & boosts Bankai!
        this.treasuresRevealed = true;
        this.hp = this.maxHp;
        this.bankaiCharge = Math.min(100, this.bankaiCharge + 45);
        this.score += 500;
        this.showToast(`${spec.name} Solved!`, 'Full Heal + Map Updated with Hidden Chests!');
      }
      if (rp.puzzleId === 2) {
        for (const h of this.hollows) {
          if (h.alive && h.isBoss) this.damageHollow(h, 110);
        }
      }
      let nextOrbId = 1000 + rp.puzzleId * 10;
      this.addSoulOrb(rp.x + 3.5, rp.z + 2.5, nextOrbId++);
      this.addSoulOrb(rp.x - 3.5, rp.z - 2.5, nextOrbId++);
    }
  }

  private toggleLockOn() {
    if (this.isLocked) {
      this.isLocked = false;
      this.lockTargetId = null;
      return;
    }
    let bestId: number | null = null;
    let bestD = 48;
    // Include Rival Hero NPC if alive!
    if (this.currentWorld.hero.role === 'rival' && this.crossoverNpc?.alive) {
      const d = Math.hypot(this.crossoverNpc.x - this.playerX, this.crossoverNpc.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        bestId = -999;
      }
    }
    for (const h of this.hollows) {
      if (!h.alive) continue;
      const d = Math.hypot(h.x - this.playerX, h.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        bestId = h.id;
      }
    }
    if (bestId !== null) {
      this.isLocked = true;
      this.lockTargetId = bestId;
    }
  }

  private performJump() {
    if (this.isSwimming || (this.isMounted && this.isInWaterNow)) {
      this.playerVy = this.isMounted ? 16.2 : 15.2;
      this.grounded = false;
      this.isSwimming = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.isGliding = false;
      bleachAudio.play('waterSplash', 1.15);
      this.spawnBurst(this.playerX, WATER_LEVEL + 0.1, this.playerZ, '#bae6fd', this.isMounted ? 18 : 12, 6.8);
      this.spawnGroundRing(this.playerX, WATER_LEVEL + 0.05, this.playerZ, '#e0f2fe', this.isMounted ? 5.8 : 4.6, 0.44);
      return;
    }
    if (this.grounded || this.coyoteTimer > 0) {
      this.playerVy = this.isMounted ? 16.4 : 14.4;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.isGliding = false;
      this.landSquash = -0.16;
      bleachAudio.play(this.isMounted ? 'hoofbeat' : 'jump');
      this.spawnBurst(this.playerX, this.playerY + 0.18, this.playerZ, '#e2e8f0', this.isMounted ? 12 : 8, 5.5);
      this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, this.isMounted ? '#fde047' : '#e2e8f0', 3.4, 0.34);
    } else if (!this.isMounted) {
      this.isGliding = !this.isGliding;
    }
  }

  private performShunpo() {
    if (this.dashCooldown > 0 || this.stamina < 16) return;
    this.stamina -= this.bankaiActive ? 8 : 16;
    this.dashTimer = 0.24;
    this.dashCooldown = this.bankaiActive ? 0.32 : 0.48;
    this.invulnTimer = 0.38;
    this.speedFlash = Math.max(this.speedFlash, 0.56);
    this.targetFov = 67;
    const fx = -Math.sin(this.playerYaw);
    const fz = -Math.cos(this.playerYaw);
    const col = this.bankaiActive ? '#ef4444' : '#38bdf8';

    // Check Shunpo Perfect Dodge Counter!
    let dodged = false;
    for (const p of this.projectiles) {
      if (p.fromAlly) continue;
      if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 6.5) {
        dodged = true;
        break;
      }
    }
    if (!dodged) {
      for (const h of this.hollows) {
        if (h.alive && Math.hypot(h.x - this.playerX, h.z - this.playerZ) < (h.isBoss ? 9.5 : 5.8) && h.windup > 0) {
          dodged = true;
          break;
        }
      }
    }
    if (!dodged && this.currentWorld.hero.role === 'rival' && this.crossoverNpc?.alive) {
      if (
        Math.hypot(this.crossoverNpc.x - this.playerX, this.crossoverNpc.z - this.playerZ) < 8.5 &&
        this.crossoverNpc.attackCooldown < 0.45
      ) {
        dodged = true;
      }
    }

    if (dodged) {
      this.perfectDodges += 1;
      this.counterBuff = true;
      this.triggerSwordSlowMo(0.72, 0.24, 'SHUNPO COUNTER', this.playerX, this.playerY + 1.4, this.playerZ, '#facc15', true);
      this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 35);
      this.bankaiCharge = Math.min(100, this.bankaiCharge + 24);
      this.score += 300;
      this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#facc15', 7.5, 0.55);
      this.spawnBurst(this.playerX, this.playerY + 1.3, this.playerZ, '#facc15', 22, 11);
      bleachAudio.play('comboChime');
      this.showToast('SHUNPO COUNTER!', 'Next slash deals 1.85× critical damage!');
    } else {
      this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, col, 4.2, 0.34);
      this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, col, 16, 9.0);
    }

    this.playerVx = fx * (this.bankaiActive ? 54 : 44);
    this.playerVz = fz * (this.bankaiActive ? 54 : 44);
    bleachAudio.play('shunpo');
  }

  private performSlash() {
    if (this.attackTimer > 0.08) {
      this.slashBufferTimer = 0.18;
      return;
    }
    const wep = WEAPONS_3D[this.weaponIndex] ?? WEAPONS_3D[0];
    this.slashBufferTimer = 0;
    this.attackCombo = (this.attackCombo % 3) + 1;
    this.attackDuration = (this.attackCombo === 3 ? 0.42 : 0.32) * wep.cdMult;
    this.attackTimer = this.attackDuration;
    this.comboResetTimer = 1.45;
    this.attackHitIds.clear();

    // Magnetic Soft-Target Assist: gently snaps facing toward nearest active enemy/rival within 14m!
    let bestDist = 14.5;
    let aimX: number | null = null;
    let aimZ: number | null = null;
    for (const h of this.hollows) {
      if (!h.alive) continue;
      const d = Math.hypot(h.x - this.playerX, h.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        aimX = h.x;
        aimZ = h.z;
      }
    }
    if (this.currentWorld.hero.role === 'rival' && this.crossoverNpc?.alive) {
      const rd = Math.hypot(this.crossoverNpc.x - this.playerX, this.crossoverNpc.z - this.playerZ);
      if (rd < bestDist) {
        aimX = this.crossoverNpc.x;
        aimZ = this.crossoverNpc.z;
      }
    }
    if (aimX !== null && aimZ !== null) {
      this.playerYaw = Math.atan2(-(aimX - this.playerX), -(aimZ - this.playerZ));
    }

    const fx = -Math.sin(this.playerYaw);
    const fz = -Math.cos(this.playerYaw);
    const wid = this.currentWorld.id;
    const isLuffy = this.playingAsHero && wid === 'grand_line';
    const isLevi = this.playingAsHero && (wid === 'wall_rose' || wid === 'starlight_dojo');
    const activeProf = this.playingAsHero ? getHeroAbilityProfile(this.currentWorld) : getIchigoProfile();

    const lungeBoost = isLevi ? 1.55 : isLuffy ? 1.1 : 1.0;
    this.playerVx += fx * (this.attackCombo === 3 ? 13.5 : 9.5) * lungeBoost;
    this.playerVz += fz * (this.attackCombo === 3 ? 13.5 : 9.5) * lungeBoost;
    this.targetFov = Math.max(this.targetFov, this.attackCombo === 3 ? 63.5 : 60.5);

    bleachAudio.play(this.counterBuff ? 'critSlash' : this.attackCombo === 3 ? 'slashHeavy' : 'slash');

    // LUFFY: Real 3D Stretching Rubber Arm weapon!
    if (isLuffy) {
      if (this.attackCombo === 3) {
        // Gum-Gum Jet Gatling: 3 rapid staggered elastic arms!
        this.spawnRubberArmStrike('player', -0.68, this.bankaiActive ? 28 : 19, 34, false, this.bankaiActive, 0.0, 0.34);
        this.spawnRubberArmStrike('player', 0.68, this.bankaiActive ? 29 : 20, 34, false, this.bankaiActive, 0.07, 0.34);
        this.spawnRubberArmStrike('player', 0.0, this.bankaiActive ? 31 : 21, 44, this.bankaiActive, this.bankaiActive, 0.14, 0.38);
        this.spawnGroundRing(
          this.playerX + fx * 2.2,
          this.playerY,
          this.playerZ + fz * 2.2,
          this.bankaiActive ? '#f8fafc' : '#fb923c',
          6.8,
          0.42,
        );
      } else {
        // Gum-Gum Pistol: crisp long-range elastic straight punch!
        const side = this.attackCombo === 1 ? 0.52 : -0.52;
        this.spawnRubberArmStrike(
          'player',
          side,
          this.bankaiActive ? 28 : 16.5,
          this.bankaiActive ? 54 : 38,
          false,
          this.bankaiActive,
          0.0,
          0.3,
        );
      }
      this.camShake = Math.max(this.camShake, this.attackCombo === 3 ? 0.36 : 0.22);
      return;
    }

    // Authentic anime signature combo finishers for other playable heroes!
    if (this.playingAsHero && this.attackCombo === 3) {
      const fxPos = this.playerX + fx * 2.6;
      const fzPos = this.playerZ + fz * 2.6;
      if (wid === 'seireitei') {
        // Rukia: Sode no Shirayuki First Dance ice ring
        this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#bae6fd', 9.2, 0.55);
        this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, '#7dd3fc', 24, 11);
        for (const hl of this.hollows) {
          if (hl.alive && Math.hypot(hl.x - this.playerX, hl.z - this.playerZ) < 9.2) {
            this.damageHollow(hl, 30, true);
          }
        }
      } else if (wid === 'shibuya_night') {
        // Gojo: Limitless gravity vortex pull + shockwave
        this.spawnGroundRing(fxPos, this.playerY, fzPos, '#a855f7', 9.5, 0.5);
        this.spawnBurst(fxPos, this.playerY + 1.4, fzPos, '#c084fc', 24, 12);
        for (const hl of this.hollows) {
          if (!hl.alive) continue;
          const d = Math.hypot(hl.x - fxPos, hl.z - fzPos);
          if (d < 11.5 && d > 1.8) {
            hl.x += ((fxPos - hl.x) / d) * 3.2;
            hl.z += ((fzPos - hl.z) / d) * 3.2;
            this.damageHollow(hl, 26, true);
          }
        }
      } else if (wid === 'hidden_leaf') {
        // Naruto: Twin Shadow Clone flank burst
        this.spawnBurst(this.playerX - fz * 2.6, this.playerY + 1.3, this.playerZ + fx * 2.6, '#fbbf24', 18, 9);
        this.spawnBurst(this.playerX + fz * 2.6, this.playerY + 1.3, this.playerZ - fx * 2.6, '#38bdf8', 18, 9);
        this.spawnGroundRing(fxPos, this.playerY, fzPos, '#f97316', 8.0, 0.45);
        for (const hl of this.hollows) {
          if (hl.alive && Math.hypot(hl.x - this.playerX, hl.z - this.playerZ) < 8.4) {
            this.damageHollow(hl, 28, true);
          }
        }
      } else if (wid === 'whale_island' || wid === 'asgard_bifrost' || wid === 'indigo_plateau') {
        // Electric surge ring (Killua / Thor / Ash)
        this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, activeProf.blastColor, 8.8, 0.45);
        this.spawnBurst(fxPos, this.playerY + 1.5, fzPos, activeProf.blastColor, 26, 13);
        for (const hl of this.hollows) {
          if (hl.alive && Math.hypot(hl.x - this.playerX, hl.z - this.playerZ) < 8.8) {
            this.damageHollow(hl, 28, true);
          }
        }
      } else if (isLevi) {
        // Levi / Kenshin spinning steel double ring
        this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#e2e8f0', 8.2, 0.36);
        this.spawnGroundRing(fxPos, this.playerY, fzPos, '#38bdf8', 6.8, 0.42);
      }
    }

    if (!this.playingAsHero && this.weaponIndex === 2) {
      this.spawnBurst(this.playerX + fx * 2.2, this.playerY + 1.4, this.playerZ + fz * 2.2, '#f472b6', 14, 9.5);
    } else if (!this.playingAsHero && this.weaponIndex === 3) {
      this.spawnBurst(this.playerX + fx * 2.2, this.playerY + 1.4, this.playerZ + fz * 2.2, '#22d3ee', 12, 8.5);
    }

    const outerMat = this.hero.slashArcOuter.material as THREE.MeshBasicMaterial;
    const innerMat = this.hero.slashArcInner.material as THREE.MeshBasicMaterial;
    if (this.counterBuff) {
      outerMat.color.set('#facc15');
    } else if (this.attackCombo === 1) {
      this.hero.slashArcOuter.rotation.set(-Math.PI / 2 + 0.35, 0, -0.42);
      this.hero.slashArcInner.rotation.set(-Math.PI / 2 + 0.35, 0, -0.42);
      outerMat.color.set(
        this.bankaiActive ? '#ef4444' : this.playingAsHero ? activeProf.slashColor : wep.color,
      );
    } else if (this.attackCombo === 2) {
      this.hero.slashArcOuter.rotation.set(-Math.PI / 2 - 0.08, 0, 0.36);
      this.hero.slashArcInner.rotation.set(-Math.PI / 2 - 0.08, 0, 0.36);
      outerMat.color.set(
        this.bankaiActive
          ? '#dc2626'
          : this.playingAsHero && wid === 'wisteria_woods'
            ? '#f97316'
            : this.playingAsHero
              ? activeProf.blastColor
              : wep.color,
      );
    } else {
      this.hero.slashArcOuter.rotation.set(-Math.PI / 2, 0, 0);
      this.hero.slashArcInner.rotation.set(-Math.PI / 2, 0, 0);
      outerMat.color.set(this.playingAsHero ? activeProf.ultColor : this.weaponIndex === 0 ? '#facc15' : wep.color);
      this.spawnGroundRing(
        this.playerX + fx * 2.4,
        this.playerY,
        this.playerZ + fz * 2.4,
        this.playingAsHero ? activeProf.blastColor : wep.color,
        5.8 + wep.rangeBoost,
        0.42,
      );
    }
    innerMat.color.set('#f0f9ff');
  }

  private spawnRubberArmStrike(
    owner: 'player' | 'npc',
    sideOffset: number,
    maxLen: number,
    dmg: number,
    isHaki: boolean,
    isGear5: boolean,
    delay: number,
    duration: number,
  ) {
    const yaw = owner === 'player' ? this.playerYaw : this.crossoverNpc?.yaw ?? this.playerYaw;
    const baseX = owner === 'player' ? this.playerX : this.crossoverNpc?.x ?? this.playerX;
    const baseY = (owner === 'player' ? this.playerY : this.crossoverNpc?.y ?? this.playerY) + 1.48;
    const baseZ = owner === 'player' ? this.playerZ : this.crossoverNpc?.z ?? this.playerZ;
    const dirX = -Math.sin(yaw);
    const dirZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const group = new THREE.Group();
    const disposables: { dispose: () => void }[] = [];

    const armRadius = isGear5 ? 0.34 : isHaki ? 0.28 : 0.19;
    const fistScale = isGear5 ? 1.55 : isHaki ? 1.32 : 1.0;

    const armColor = isGear5 ? '#f8fafc' : isHaki ? '#1e1b4b' : '#f1c29e';
    const armEmissive = isGear5 ? '#fef08a' : isHaki ? '#ef4444' : '#7c2d12';
    const armMat = new THREE.MeshStandardMaterial({
      color: armColor,
      emissive: armEmissive,
      emissiveIntensity: isGear5 ? 0.95 : isHaki ? 0.72 : 0.06,
      roughness: isHaki ? 0.22 : 0.52,
      metalness: isHaki ? 0.55 : 0.05,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 });
    const auraColor = isGear5 ? '#fde047' : isHaki ? '#f97316' : '#ffffff';
    const auraMat = new THREE.MeshBasicMaterial({
      color: auraColor,
      transparent: true,
      opacity: isHaki || isGear5 ? 0.92 : 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(armMat, sleeveMat, auraMat);

    // Cylinder stretched along +Z unit length (scaled dynamically by curLen)
    const armGeo = new THREE.CylinderGeometry(armRadius * 0.86, armRadius * 1.02, 1, 10);
    armGeo.rotateX(Math.PI / 2);
    const armMesh = new THREE.Mesh(armGeo, armMat);
    armMesh.scale.z = 0.05;
    armMesh.position.z = 0.025;
    disposables.push(armGeo);

    // Iconic red shoulder sleeve cuff
    const sleeveGeo = new THREE.CylinderGeometry(armRadius * 1.32, armRadius * 1.4, 0.52, 10);
    sleeveGeo.rotateX(Math.PI / 2);
    const sleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeveMesh.position.z = 0.22;
    disposables.push(sleeveGeo);

    // Oversized clenched rubber fist at the stretching tip
    const fistGroup = new THREE.Group();
    const palmGeo = new THREE.SphereGeometry(0.46 * fistScale, 12, 10);
    const palm = new THREE.Mesh(palmGeo, armMat);
    palm.scale.set(1.05, 0.92, 1.18);
    const knuckleGeo = new THREE.BoxGeometry(0.76 * fistScale, 0.34 * fistScale, 0.32 * fistScale);
    const knuckle = new THREE.Mesh(knuckleGeo, armMat);
    knuckle.position.set(0, 0.06 * fistScale, 0.34 * fistScale);
    const thumbGeo = new THREE.SphereGeometry(0.18 * fistScale, 8, 8);
    const thumb = new THREE.Mesh(thumbGeo, armMat);
    thumb.position.set(-0.36 * fistScale, -0.1 * fistScale, 0.14 * fistScale);
    fistGroup.add(palm, knuckle, thumb);
    disposables.push(palmGeo, knuckleGeo, thumbGeo);

    // Shock/flame ring around the clenched fist
    const ringGeo = new THREE.TorusGeometry(0.68 * fistScale, 0.11 * fistScale, 8, 20);
    const auraRing = new THREE.Mesh(ringGeo, auraMat);
    fistGroup.add(auraRing);
    disposables.push(ringGeo);

    group.add(armMesh, sleeveMesh, fistGroup);
    const ox = baseX + rightX * sideOffset;
    const oz = baseZ + rightZ * sideOffset;
    group.position.set(ox, baseY, oz);
    group.rotation.y = yaw + Math.PI; // cylinder +Z points along (-sin(yaw), -cos(yaw))
    this.entityGroup.add(group);

    if (delay <= 0) {
      this.spawnBurst(ox + dirX * 1.1, baseY, oz + dirZ * 1.1, auraColor, isHaki ? 14 : 6, 8);
    }

    this.stretchyArms.push({
      group,
      armMesh,
      fistGroup,
      auraRing,
      disposables,
      originX: ox,
      originY: baseY,
      originZ: oz,
      dirX,
      dirZ,
      sideOffset,
      maxLen,
      timer: -delay,
      duration,
      dmg,
      isHaki,
      isGear5,
      fromPlayer: owner === 'player',
      hitIds: new Set(),
      followOwner: owner,
      peakBursted: false,
    });
  }

  private stepStretchyArms(dt: number) {
    for (let i = this.stretchyArms.length - 1; i >= 0; i--) {
      const sa = this.stretchyArms[i];
      sa.timer += dt;
      if (sa.timer < 0) {
        sa.group.visible = false;
        continue;
      }
      sa.group.visible = true;

      // Anchor arm base smoothly to Luffy's current shoulder position
      const baseX = sa.followOwner === 'player' ? this.playerX : this.crossoverNpc?.x ?? sa.originX;
      const baseY = (sa.followOwner === 'player' ? this.playerY : this.crossoverNpc?.y ?? sa.originY - 1.48) + 1.48;
      const baseZ = sa.followOwner === 'player' ? this.playerZ : this.crossoverNpc?.z ?? sa.originZ;
      const rightX = -sa.dirZ;
      const rightZ = sa.dirX;
      sa.originX = baseX + rightX * sa.sideOffset;
      sa.originY = baseY;
      sa.originZ = baseZ + rightZ * sa.sideOffset;
      sa.group.position.set(sa.originX, sa.originY, sa.originZ);

      const t = Math.min(1, sa.timer / sa.duration);
      // Fast snap-out extension (0 -> 0.44), brief impact hang (0.44 -> 0.56), snappy rubber recoil (0.56 -> 1)
      let ext = 0;
      if (t < 0.44) {
        const u = t / 0.44;
        ext = 1 - Math.pow(1 - u, 2.2);
      } else if (t < 0.56) {
        ext = 1.0;
      } else {
        const u = (t - 0.56) / 0.44;
        ext = Math.max(0.01, 1 - u * u);
      }
      const curLen = Math.max(0.35, sa.maxLen * ext);
      sa.armMesh.scale.z = curLen;
      sa.armMesh.position.z = curLen * 0.5;
      sa.fistGroup.position.z = curLen;
      sa.auraRing.rotation.z += dt * 16;
      sa.auraRing.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.55);

      const tipX = sa.originX + sa.dirX * curLen;
      const tipY = sa.originY;
      const tipZ = sa.originZ + sa.dirZ * curLen;

      if ((sa.isHaki || sa.isGear5) && Math.random() < 0.55) {
        this.spawnBurst(
          tipX,
          tipY,
          tipZ,
          sa.isGear5 ? '#fde047' : '#ef4444',
          2,
          5.5,
        );
      }

      if (!sa.peakBursted && t >= 0.44) {
        sa.peakBursted = true;
        if (sa.isHaki || sa.isGear5) {
          this.spawnGroundRing(tipX, terrainHeightAt(tipX, tipZ), tipZ, sa.isGear5 ? '#fde047' : '#ef4444', 6.8, 0.46);
          this.spawnBurst(tipX, tipY, tipZ, sa.isGear5 ? '#fef08a' : '#f97316', 20, 12);
          this.camShake = Math.max(this.camShake, 0.36);
        }
      }

      // Check collisions along the stretched fist tip!
      if (ext > 0.15) {
        const hitRad = sa.isGear5 ? 4.4 : sa.isHaki ? 3.8 : 2.9;
        for (const hl of this.hollows) {
          if (!hl.alive || sa.hitIds.has(hl.id)) continue;
          const d = Math.hypot(hl.x - tipX, hl.z - tipZ);
          if (d < (hl.isBoss ? hitRad + 1.8 : hitRad)) {
            sa.hitIds.add(hl.id);
            this.damageHollow(hl, sa.dmg, sa.fromPlayer);
            // Elastic knockback punch!
            const kb = sa.isGear5 ? 5.6 : sa.isHaki ? 4.5 : 2.8;
            hl.x += sa.dirX * kb;
            hl.z += sa.dirZ * kb;
            this.spawnBurst(hl.x, hl.y + 1.6, hl.z, sa.isHaki ? '#f97316' : '#f8fafc', 12, 9);
            if (sa.fromPlayer && (sa.isHaki || sa.isGear5)) {
              this.hitStopTimer = 0.045;
              this.camShake = Math.max(this.camShake, 0.42);
            }
          }
        }
        if (sa.fromPlayer) {
          for (const fr of this.friends) {
            const fid = -100 - this.friends.indexOf(fr);
            if (fr.rescued || sa.hitIds.has(fid)) continue;
            if (Math.hypot(fr.x - tipX, fr.z - tipZ) < hitRad + 1.4) {
              sa.hitIds.add(fid);
              this.damageCage(fr, sa.isHaki ? 46 : 30);
            }
          }
          for (const rp of this.runePillars) {
            const rid = -300 - rp.id;
            if (rp.lit || sa.hitIds.has(rid)) continue;
            if (Math.hypot(rp.x - tipX, rp.z - tipZ) < hitRad + 1.4) {
              sa.hitIds.add(rid);
              this.lightPillar(rp);
            }
          }
          for (const s of this.secrets) {
            const sid = -500 - s.id;
            if (s.found || sa.hitIds.has(sid)) continue;
            if (Math.hypot(s.x - tipX, s.z - tipZ) < hitRad + 1.6) {
              sa.hitIds.add(sid);
              this.claimSecret(s);
            }
          }
        }
      }

      if (sa.timer >= sa.duration) {
        this.entityGroup.remove(sa.group);
        sa.disposables.forEach((d) => d.dispose());
        this.stretchyArms.splice(i, 1);
      }
    }
  }

  private buildSignatureBlastMesh(style: HeroBlastStyle, glowColor: string, boosted: boolean): THREE.Group {
    const group = new THREE.Group();
    const scale = boosted ? 1.28 : 1.0;
    const glowMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: boosted ? '#fef08a' : '#f8fafc' });

    if (style === 'beam') {
      const beamGeo = new THREE.CylinderGeometry(0.62 * scale, 0.95 * scale, 7.2 * scale, 12);
      beamGeo.rotateX(Math.PI / 2);
      const beam = new THREE.Mesh(beamGeo, glowMat);
      const coreGeo = new THREE.CylinderGeometry(0.28 * scale, 0.42 * scale, 7.4 * scale, 10);
      coreGeo.rotateX(Math.PI / 2);
      group.add(beam, new THREE.Mesh(coreGeo, coreMat));
      this.entityDisposables.push(beamGeo, coreGeo);
    } else if (style === 'orb') {
      const orbGeo = new THREE.SphereGeometry(1.45 * scale, 16, 14);
      const ringGeo = new THREE.TorusGeometry(2.15 * scale, 0.16 * scale, 8, 24);
      const ring = new THREE.Mesh(ringGeo, glowMat);
      ring.rotation.x = Math.PI / 2;
      group.add(new THREE.Mesh(orbGeo, coreMat), ring);
      this.entityDisposables.push(orbGeo, ringGeo);
    } else if (style === 'ring') {
      const rGeo = new THREE.TorusGeometry(2.6 * scale, 0.34 * scale, 10, 28);
      const r2Geo = new THREE.TorusGeometry(1.7 * scale, 0.24 * scale, 8, 24);
      const r1 = new THREE.Mesh(rGeo, glowMat);
      const r2 = new THREE.Mesh(r2Geo, coreMat);
      r1.rotation.x = Math.PI / 2;
      r2.rotation.x = Math.PI / 2;
      group.add(r1, r2);
      this.entityDisposables.push(rGeo, r2Geo);
    } else if (style === 'lightning') {
      const boltGeo = new THREE.OctahedronGeometry(1.35 * scale, 1);
      const haloGeo = new THREE.TorusGeometry(2.2 * scale, 0.18 * scale, 6, 16);
      const halo = new THREE.Mesh(haloGeo, glowMat);
      halo.rotation.y = Math.PI / 3;
      group.add(new THREE.Mesh(boltGeo, coreMat), halo);
      this.entityDisposables.push(boltGeo, haloGeo);
    } else {
      const arcGeo = new THREE.TorusGeometry(3.0 * scale, 0.38 * scale, 8, 24, Math.PI * 0.92);
      const haloGeo = new THREE.TorusGeometry(3.0 * scale, 0.78 * scale, 8, 24, Math.PI * 0.92);
      const core = new THREE.Mesh(arcGeo, coreMat);
      const halo = new THREE.Mesh(haloGeo, glowMat);
      group.add(core, halo);
      group.rotation.z = Math.PI * 0.5;
      this.entityDisposables.push(arcGeo, haloGeo);
    }
    this.entityDisposables.push(coreMat, glowMat);
    return group;
  }

  private fireGetsuga() {
    if (this.getsugaCooldown > 0 || this.reiatsu < 25) return;
    this.reiatsu -= 25;
    this.getsugaCooldown = 0.68;
    this.getsugaPoseTimer = 0.42;
    this.attackTimer = 0.42;
    this.attackDuration = 0.42;
    this.attackCombo = 3;
    this.camShake = Math.max(this.camShake, 0.46);

    const activeProf = this.playingAsHero ? getHeroAbilityProfile(this.currentWorld) : getIchigoProfile();
    const fx = -Math.sin(this.playerYaw);
    const fz = -Math.cos(this.playerYaw);
    const glowColor = this.bankaiActive
      ? activeProf.ultColor
      : activeProf.blastColor;

    // LUFFY: Gum-Gum Red Hawk / Gear 5 Giant Stretching Arm!
    if (this.playingAsHero && this.currentWorld.id === 'grand_line') {
      this.spawnRubberArmStrike(
        'player',
        0.38,
        this.bankaiActive ? 31 : 26,
        this.bankaiActive ? 115 : 88,
        true,
        this.bankaiActive,
        0.0,
        0.48,
      );
      this.speedFlash = Math.max(this.speedFlash, 0.56);
      this.targetFov = 66;
      bleachAudio.play('getsuga');
      this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, this.bankaiActive ? '#fde047' : '#ef4444', 8.2, 0.52);
      this.showToast(
        this.bankaiActive ? 'Gear 5: Bajrang Gun!' : 'Gum-Gum Red Hawk!',
        'Monkey D. Luffy',
      );
      return;
    }

    const wep = WEAPONS_3D[this.weaponIndex] ?? WEAPONS_3D[0];
    const waveCol = this.playingAsHero ? glowColor : this.bankaiActive ? '#ef4444' : wep.color;
    const baseSpd = (this.bankaiActive ? 54 : 46) * (this.weaponIndex === 3 && !this.playingAsHero ? 1.22 : 1.0);
    const spawnOneWave = (offsetAngle: number, sideShift: number) => {
      const a = this.playerYaw + offsetAngle;
      const wfx = -Math.sin(a);
      const wfz = -Math.cos(a);
      const rightX = Math.cos(this.playerYaw);
      const rightZ = -Math.sin(this.playerYaw);
      const group = this.buildSignatureBlastMesh(
        this.weaponIndex === 2 && !this.playingAsHero ? 'ring' : activeProf.blastStyle,
        waveCol,
        this.bankaiActive,
      );
      group.position.set(
        this.playerX + wfx * 2.6 + rightX * sideShift,
        this.playerY + 1.6,
        this.playerZ + wfz * 2.6 + rightZ * sideShift,
      );
      group.rotation.y = a;
      this.entityGroup.add(group);
      this.waves.push({
        mesh: group,
        x: group.position.x,
        y: group.position.y,
        z: group.position.z,
        vx: wfx * baseSpd,
        vz: wfz * baseSpd,
        life: 1.65,
        hitIds: new Set(),
      });
    };

    if (!this.playingAsHero && this.weaponIndex === 1) {
      spawnOneWave(0, -1.2);
      spawnOneWave(0, 1.2);
    } else if (!this.playingAsHero && this.weaponIndex === 2) {
      spawnOneWave(-0.22, 0);
      spawnOneWave(0, 0);
      spawnOneWave(0.22, 0);
    } else {
      spawnOneWave(0, 0);
    }
    this.speedFlash = Math.max(this.speedFlash, 0.48);
    this.targetFov = 65;
    bleachAudio.play('getsuga');
    this.spawnBurst(this.playerX + fx * 2.4, this.playerY + 1.6, this.playerZ + fz * 2.4, waveCol, 22, 12);
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, waveCol, 7.2, 0.52);
    if (this.playingAsHero) {
      this.showToast(activeProf.blastName, this.currentWorld.hero.name);
    } else if (this.weaponIndex > 0) {
      this.showToast(`${wep.name} Wave!`, 'Signature Zanpakuto strike unleashed!');
    }
  }

  private damageRival(dmg: number, fromPlayer = true) {
    const npc = this.crossoverNpc;
    if (!npc || !npc.alive || this.currentWorld.hero.role !== 'rival') return;
    let mult = this.bankaiActive ? 1.55 : 1;
    if (fromPlayer && this.counterBuff) {
      mult *= 1.85;
      this.counterBuff = false;
    }
    const finalDmg = Math.round(dmg * mult);
    npc.hp -= finalDmg;
    npc.hitFlash = 0.18;
    npc.rig.hpBarGroup.visible = true;
    const pct = Math.max(0.001, npc.hp / npc.maxHp);
    npc.rig.hpBarFill.scale.x = pct;
    npc.rig.hpBarFill.position.x = -(1 - pct) * 0.96;

    if (fromPlayer) {
      this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 10);
      if (!this.bankaiActive) this.bankaiCharge = Math.min(100, this.bankaiCharge + 14);
      this.comboCount += 1;
      this.camShake = Math.max(this.camShake, 0.3);
      this.hitStop = 0.04;
    }
    this.spawnBurst(npc.x, npc.y + 1.8, npc.z, this.currentWorld.hero.energyColor, 14, 9);
    bleachAudio.play('hit');

    if (!npc.enraged && npc.hp > 0 && npc.hp < npc.maxHp * 0.5) {
      npc.enraged = true;
      bleachAudio.play('bossRoar');
      this.spawnGroundRing(npc.x, npc.y, npc.z, this.currentWorld.hero.energyColor, 12, 0.65);
      this.showToast(`${this.currentWorld.hero.name} Powered Up!`, 'Brace for faster energy barrages!');
    }

    if (npc.hp <= 0) {
      npc.alive = false;
      npc.rig.hpBarGroup.visible = false;
      this.score += 2500;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.reiatsu = this.maxReiatsu;
      this.bankaiCharge = Math.min(100, this.bankaiCharge + 45);
      this.spawnBurst(npc.x, npc.y + 2.0, npc.z, this.currentWorld.hero.accentColor, 34, 13);
      this.spawnGroundRing(npc.x, npc.y, npc.z, this.currentWorld.hero.accentColor, 12, 0.8);
      this.triggerSwordSlowMo(1.05, 0.2, 'RIVAL CLASH · FINISHER', npc.x, npc.y + 1.9, npc.z, this.currentWorld.hero.accentColor, true);
      bleachAudio.play('rescue');
      this.showToast(
        `Rival Defeated: ${this.currentWorld.hero.name}!`,
        this.currentWorld.hero.quoteDefeated || 'Incredible clash of legends!',
      );
      if (this.lockTargetId === -999) {
        this.isLocked = false;
        this.lockTargetId = null;
      }
      this.checkWorldCleared();
    }
  }

  private damageHollow(h: HollowState, dmg: number, fromPlayer = true) {
    if (!h.alive) return;
    const wep = WEAPONS_3D[this.weaponIndex] ?? WEAPONS_3D[0];
    let mult = this.bankaiActive ? 1.55 : 1;
    if (fromPlayer) {
      mult *= wep.dmgMult * (1 + (this.weaponLevel - 1) * 0.14);
      if (this.weaponIndex === 3) {
        h.chillTimer = 3.4;
      }
    }
    if (fromPlayer && this.counterBuff) {
      mult *= 1.85;
      this.counterBuff = false;
    }
    const finalDmg = Math.round(dmg * mult);
    h.hp -= finalDmg;
    h.hitFlash = 0.16;
    h.hpBarGroup.visible = true;
    const pct = Math.max(0.001, h.hp / h.maxHp);
    h.hpBarFill.scale.x = pct;
    const barW = h.isBoss ? 3.72 : 1.47;
    h.hpBarFill.position.x = -(1 - pct) * (barW * 0.5);

    if (fromPlayer) {
      this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 9);
      if (!this.bankaiActive) {
        this.bankaiCharge = Math.min(100, this.bankaiCharge + (h.isBoss ? 15 : 11));
        if (this.bankaiCharge >= 100 && this.lastComboRank < 99) {
          this.lastComboRank = 99;
          this.showToast('BANKAI READY!', 'Press V or tap Bankai to unleash crimson power!');
        }
      }
      this.comboCount += 1;
      if (this.comboCount === 10 && this.lastComboRank < 2) {
        this.lastComboRank = 2;
        this.showToast('SOUL FEVER!', '10+ Hit Combo · Speed & energy surging!');
        bleachAudio.play('comboChime');
      }
      this.camShake = Math.max(this.camShake, this.bankaiActive ? 0.36 : 0.25);
      this.hitStop = 0.036;
      bleachAudio.play('hit');
    }
    this.spawnBurst(h.x, h.y + 1.8, h.z, fromPlayer && this.bankaiActive ? '#ef4444' : this.currentWorld.villains.accentColor, 12, 8.2);

    // Boss Phase 2 Enrage at 50% HP!
    if (h.isBoss && !h.enraged && h.hp > 0 && h.hp < h.maxHp * 0.5) {
      h.enraged = true;
      bleachAudio.play('bossRoar');
      this.spawnGroundRing(h.x, h.y, h.z, '#ef4444', 15, 0.72);
      this.spawnBurst(h.x, h.y + 2.5, h.z, '#ef4444', 28, 13);
      this.showToast(`${h.name} ENRAGED!`, 'Phase 2 · Watch for crimson spreads!');
    }

    const dx = h.x - this.playerX;
    const dz = h.z - this.playerZ;
    const len = Math.hypot(dx, dz) || 1;
    const kb = h.isBoss ? 4.5 : h.kind === 'brute' ? 7 : 12.5;
    h.vx += (dx / len) * kb;
    h.vz += (dz / len) * kb;

    if (h.hp <= 0) {
      h.alive = false;
      h.root.visible = false;
      if (h.chargeOrb) {
        this.entityGroup.remove(h.chargeOrb);
        h.chargeOrb = null;
      }
      this.hollowsDefeated += 1;
      this.score += h.isBoss ? 1800 : h.kind === 'brute' ? 550 : 350;
      this.spawnBurst(h.x, h.y + 2.0, h.z, h.isBoss ? '#ef4444' : this.currentWorld.villains.accentColor, 28, 12.5);
      this.spawnGroundRing(h.x, h.y, h.z, h.isBoss ? '#ef4444' : '#f97316', h.isBoss ? 12 : 5.4, 0.58);
      bleachAudio.play('hollowDefeat');
      if (fromPlayer && (h.isBoss || (this.attackCombo === 3 && h.kind === 'brute') || Math.random() < 0.34)) {
        this.triggerSwordSlowMo(
          h.isBoss ? 1.15 : 0.62,
          h.isBoss ? 0.19 : 0.28,
          h.isBoss ? 'BOSS EXECUTED · ZANGETSU' : 'FINISHING SLASH',
          h.x,
          h.y + 1.8,
          h.z,
          this.bankaiActive ? '#ef4444' : '#38bdf8',
          h.isBoss,
        );
      }
      if (h.id === -777) {
        this.score += 2500;
        this.bankaiCharge = Math.min(100, this.bankaiCharge + 50);
        // Shatter nearby enemy morale when their Bleach Villain Commander falls!
        for (const m of this.hollows) {
          if (m.alive && m.id !== -777 && Math.hypot(m.x - h.x, m.z - h.z) < 120) {
            m.hp = Math.max(1, m.hp - 35);
            this.spawnBurst(m.x, m.y + 1.4, m.z, '#facc15', 8, 6);
          }
        }
        this.showToast(
          `${this.commanderSpec.name} Defeated!`,
          'Enemy squad morale shattered! +2,500 Score & +50% Bankai!',
        );
      }
      if (h.kind === 'brute' || h.isBoss) {
        this.addSoulOrb(h.x, h.z, 2000 + h.id);
      }
    }
  }

  private damageCage(f: FriendState, dmg: number) {
    if (f.rescued) return;
    f.cageHp -= dmg;
    bleachAudio.play('cageCrack');
    this.spawnBurst(f.x, f.y + 2.0, f.z, '#facc15', 10, 6.5);
    if (f.cageHp <= 0) {
      this.completeRescue(f);
    }
  }

  private buildDialogueState(inf: InformantState, lineIndex: number, extraReply: string | null = null): BleachDialogueState {
    const idx = Math.max(0, Math.min(inf.lines.length - 1, lineIndex));
    const hasMore = idx < inf.lines.length - 1;
    const comp = formatCompass3D(this.playerX, this.playerZ, inf.targetX, inf.targetZ);
    return {
      informantId: inf.id,
      speakerName: inf.name,
      speakerTitle: inf.title,
      chapterNumber: inf.chapterIndex + 1,
      portraitSpec: makeInformantPortrait(inf.name, inf.title, inf.accentColor, inf.hairColor, inf.coatColor),
      lines: inf.lines,
      lineIndex: idx,
      directionHint: comp.label,
      targetName: inf.nextStopName,
      targetX: inf.targetX,
      targetZ: inf.targetZ,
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

  private openInformantDialogue(inf: InformantState) {
    this.activeDialogue = this.buildDialogueState(inf, 0, null);
    this.input.forward = false;
    this.input.backward = false;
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
        this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 20);
      }
      this.activeDialogue = null;
      const comp = formatCompass3D(this.playerX, this.playerZ, inf.targetX, inf.targetZ);
      this.spawnGroundRing(inf.x, inf.y, inf.z, '#facc15', 7.5, 0.55);
      bleachAudio.play('bellGong');
      this.showToast(`Map Updated · ${inf.nextStopName}`, `Follow the golden route ${comp.label} (Press U for Tactical Map)`);
      this.emitHud();
    }
  }

  private getCurrentStoryStatus(): {
    chapterNumber: number;
    chapterTitle: string;
    storyObjective: string;
    targetX: number;
    targetZ: number;
    routePoints: BleachRoutePoint[];
  } {
    const inf0 = this.informants[0];
    const inf1 = this.informants[1];
    const inf2 = this.informants[2];
    const inf3 = this.informants[3];
    const allFreed = this.friends.length > 0 && this.friends.every((f) => f.rescued);
    const nextFriend = this.friends.find((f) => !f.rescued);

    const routePoints: BleachRoutePoint[] = [];
    if (inf0) routePoints.push({ x: inf0.x, z: inf0.z, label: 'Ch.1 Outpost' });
    if (inf1) routePoints.push({ x: inf1.x, z: inf1.z, label: 'Ch.2 Lake Pier' });
    if (inf2) routePoints.push({ x: inf2.x, z: inf2.z, label: 'Ch.3 Frontier' });
    if (inf3) routePoints.push({ x: inf3.x, z: inf3.z, label: 'Ch.4 Citadel' });
    if (nextFriend) {
      routePoints.push({ x: nextFriend.x, z: nextFriend.z, label: 'Shrine Siege' });
    }
    routePoints.push({ x: this.portalPos.x, z: this.portalPos.z, label: 'Senkaimon' });

    if (this.storyStep === 0 && inf0 && !inf0.talked) {
      return {
        chapterNumber: 1,
        chapterTitle: 'Echoes at the Crossroads',
        storyObjective: `Speak with ${inf0.name} (Press F) to learn the first lead`,
        targetX: inf0.x,
        targetZ: inf0.z,
        routePoints,
      };
    }
    if (this.storyStep <= 1 && inf1 && !inf1.talked) {
      return {
        chapterNumber: 2,
        chapterTitle: 'Waters of the Ferryman',
        storyObjective: `Ride to ${inf1.nextStopName.replace('Scout Captain Hana (Frontier Camp)', '') || inf1.title} & talk to ${inf1.name} (F)`,
        targetX: inf1.x,
        targetZ: inf1.z,
        routePoints,
      };
    }
    if (this.storyStep <= 2 && inf2 && !inf2.talked) {
      return {
        chapterNumber: 3,
        chapterTitle: 'Frontier Cartography',
        storyObjective: `Follow the trail to ${inf2.name} for the Citadel chart (F)`,
        targetX: inf2.x,
        targetZ: inf2.z,
        routePoints,
      };
    }
    if (this.storyStep <= 3 && inf3 && !inf3.talked) {
      return {
        chapterNumber: 4,
        chapterTitle: 'Shadows Before the Gate',
        storyObjective: `Meet ${inf3.name} near the Citadel vanguard (F)`,
        targetX: inf3.x,
        targetZ: inf3.z,
        routePoints,
      };
    }
    if (!allFreed && nextFriend) {
      const spec = FRIEND_SPECS.find((s) => s.id === nextFriend.id);
      return {
        chapterNumber: 4,
        chapterTitle: 'Reclaim the Sanctuaries',
        storyObjective: `Free ${spec?.name ?? 'All Allies'} (${this.friends.filter((f) => f.rescued).length}/${this.friends.length}) & defeat ${this.commanderSpec.name}`,
        targetX: nextFriend.x,
        targetZ: nextFriend.z,
        routePoints,
      };
    }
    return {
      chapterNumber: 4,
      chapterTitle: 'Dawn Beyond the Gate',
      storyObjective: 'All allies saved! Return to the Senkaimon Portal (F)',
      targetX: this.portalPos.x,
      targetZ: this.portalPos.z,
      routePoints,
    };
  }

  private tryInteract() {
    if (this.activeDialogue) {
      const hasMore = this.activeDialogue.lineIndex < this.activeDialogue.lines.length - 1;
      this.selectDialogueAction(hasMore ? 'next' : 'mark_route');
      return;
    }
    for (const inf of this.informants) {
      if (Math.hypot(inf.x - this.playerX, inf.z - this.playerZ) < 8.2) {
        this.openInformantDialogue(inf);
        return;
      }
    }
    // Check Senkaimon Portal next!
    if (Math.hypot(this.portalPos.x - this.playerX, this.portalPos.z - this.playerZ) < 10.5) {
      this.nextWorld();
      return;
    }
    for (const rp of this.runePillars) {
      if (!rp.lit && Math.hypot(rp.x - this.playerX, rp.z - this.playerZ) < 6.5) {
        this.lightPillar(rp);
        return;
      }
    }
    for (const s of this.secrets) {
      if (!s.found && Math.hypot(s.x - this.playerX, s.z - this.playerZ) < 6.8) {
        this.claimSecret(s);
        return;
      }
    }
    for (const f of this.friends) {
      if (f.rescued) continue;
      if (Math.hypot(f.x - this.playerX, f.z - this.playerZ) < 8.5) {
        this.completeRescue(f);
        return;
      }
    }
  }

  private claimSecret(s: SecretState) {
    if (s.found) return;
    s.found = true;
    this.secretsFound += 1;
    const isShrine = s.kind === 'shrine';
    let bonus = isShrine ? 900 : 650;
    this.hp = Math.min(this.maxHp, this.hp + 45);
    this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 55);
    this.bankaiCharge = Math.min(100, this.bankaiCharge + 25);
    s.beam.visible = false;
    if (s.orb) s.orb.visible = false;

    const surprise = s.id % 5;
    let surpriseTitle = `Treasure ${this.secretsFound}/${this.secrets.length} Found!`;
    let surpriseSub = `${s.name} · +${bonus} Score & Spirit Boost`;
    let col = isShrine ? '#22d3ee' : '#facc15';

    if (surprise === 0) {
      this.weaponLevel += 1;
      col = '#facc15';
      surpriseTitle = `SURPRISE: ZANPAKUTO TEMPERED (Lv.${this.weaponLevel})!`;
      surpriseSub = `${s.name} · All weapon strikes deal +14% permanent damage!`;
    } else if (surprise === 1) {
      this.bankaiCharge = 100;
      this.reiatsu = this.maxReiatsu;
      this.stamina = this.maxStamina;
      col = '#ef4444';
      surpriseTitle = 'SURPRISE: FULL BANKAI SURGE!';
      surpriseSub = `${s.name} · Bankai & Spirit Pressure maxed to 100%!`;
    } else if (surprise === 2) {
      bonus += 750;
      col = '#f97316';
      surpriseTitle = 'SURPRISE: MIMIC AMBUSH + SOUL CACHE!';
      surpriseSub = `${s.name} · Guard Brutes & 3 Soul Orbs appeared (+${bonus} Score)!`;
      for (let k = 0; k < 2; k++) {
        const ang = k * Math.PI + 0.4;
        const hx = s.x + Math.cos(ang) * 7.5;
        const hz = s.z + Math.sin(ang) * 7.5;
        const hy = Math.max(WATER_LEVEL + 0.5, terrainHeightAt(hx, hz));
        const hm = buildHollowEnemy('brute', this.currentWorld.villains);
        hm.root.position.set(hx, hy, hz);
        this.entityGroup.add(hm.root);
        this.hollows.push({
          id: 95000 + s.id * 10 + k,
          name: `Mimic ${this.currentWorld.villains.bruteName}`,
          kind: 'brute',
          isBoss: false,
          enraged: true,
          homeFriendId: 'rukia',
          x: hx,
          y: hy,
          z: hz,
          vx: 0,
          vz: 0,
          yaw: 0,
          hp: 150,
          maxHp: 150,
          alive: true,
          hitFlash: 0,
          attackCooldown: 1.0,
          windup: 0,
          ceroCharge: 0,
          chargeOrb: null,
          root: hm.root,
          body: hm.body,
          leftArm: hm.leftArm,
          rightArm: hm.rightArm,
          leftLeg: hm.leftLeg,
          rightLeg: hm.rightLeg,
          auraRing: hm.auraRing,
          maskMat: hm.maskMat,
          hpBarFill: hm.hpBarFill,
          hpBarGroup: hm.hpBarGroup,
        });
      }
      for (let oi = 0; oi < 3; oi++) {
        this.addSoulOrb(s.x + (oi - 1) * 3.8, s.z + 4.0, 96000 + s.id * 10 + oi);
      }
    } else if (surprise === 3) {
      this.treasuresRevealed = true;
      bonus += 450;
      col = '#38bdf8';
      surpriseTitle = 'SURPRISE: ANCIENT TREASURE MAP!';
      surpriseSub = `${s.name} · Every chest, house & lake revealed on World Map!`;
    } else {
      this.maxHp += 16;
      this.hp = this.maxHp;
      col = '#4ade80';
      surpriseTitle = 'SURPRISE: SPIRIT BLESSING!';
      surpriseSub = `${s.name} · Max HP increased (+16) & fully healed!`;
    }

    this.score += bonus;
    this.spawnBurst(s.x, s.y + 1.8, s.z, col, 26, 11.5);
    this.spawnGroundRing(s.x, s.y, s.z, col, 7.6, 0.7);
    bleachAudio.play(isShrine || surprise === 0 ? 'bellGong' : 'orbPickup');
    this.showToast(surpriseTitle, surpriseSub);
    this.emitHud();
  }

  private hurtPlayerFromTrap(amount: number, trapX: number, trapZ: number, color: string) {
    if (this.phase !== 'PLAYING' || this.invulnTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.72;
    this.damageFlash = 0.85;
    this.camShake = Math.max(this.camShake, 0.52);
    const dx = this.playerX - trapX;
    const dz = this.playerZ - trapZ;
    const len = Math.hypot(dx, dz) || 1;
    this.playerVx = (dx / len) * 20;
    this.playerVz = (dz / len) * 20;
    this.playerVy = Math.max(this.playerVy, 7.5);
    this.grounded = false;
    bleachAudio.play('hurt');
    this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, color, 16, 8.5);
    if (this.hp <= 0) {
      this.phase = 'DEFEATED';
      this.showToast('Fallen in Battle', 'Rise again to rescue your friends');
    }
  }

  private completeRescue(f: FriendState) {
    if (f.rescued) return;
    f.rescued = true;
    f.cage.group.visible = false;
    this.score += 1200;
    this.maxHp += 15;
    this.hp = this.maxHp;
    this.reiatsu = this.maxReiatsu;

    const spec = FRIEND_SPECS.find((s) => s.id === f.id)!;
    const rescuedCount = this.friends.filter((fr) => fr.rescued).length;
    this.spawnBurst(f.x, f.y + 2.0, f.z, spec.accentColor, 40, 13.5);
    this.spawnBurst(f.x, f.y + 2.4, f.z, '#fef08a', 18, 9.0);
    this.spawnGroundRing(f.x, f.y, f.z, spec.accentColor, 13.0, 0.95);
    this.spawnGroundRing(f.x, f.y + 0.3, f.z, '#fef08a', 9.0, 0.72);
    bleachAudio.play('rescue');
    bleachAudio.play('emotionalSwell');
    this.triggerSwordSlowMo(0.68, 0.36, 'SOUL FREED · BOND RESTORED', f.x, f.y + 2.1, f.z, spec.accentColor, true);
    this.showStoryCard(
      {
        name: spec.name,
        role: spec.bondTitle,
        quote: spec.rescuedReply,
        reply:
          rescuedCount === this.friends.length
            ? 'All five souls stand together once more. The chains of despair are shattered forever!'
            : `${rescuedCount} of ${this.friends.length} friends saved — keep going, they are waiting for you.`,
        mood: 'rescue',
        color: spec.accentColor,
        rescuedCount,
        totalFriends: this.friends.length,
      },
      7.4,
    );
    this.showToast(`${spec.name} Rescued! (${rescuedCount}/${this.friends.length})`, spec.quote);
    this.checkWorldCleared();
    this.emitHud();
  }

  private checkWorldCleared() {
    const allFriendsFreed = this.friends.every((fr) => fr.rescued);
    if (allFriendsFreed && !this.clearedWorlds.has(this.currentWorldIndex)) {
      this.clearedWorlds.add(this.currentWorldIndex);
      bleachAudio.play('victory');
      this.showToast(
        `${this.currentWorld.name} Cleared!`,
        `Step into the Senkaimon Portal or press N for World ${((this.currentWorldIndex + 1) % ANIME_WORLDS_3D.length) + 1}!`,
      );
      if (this.clearedWorlds.size >= ANIME_WORLDS_3D.length) {
        this.phase = 'VICTORY';
      }
    }
  }

  private bindEvents() {
    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
      this.composer?.setSize(w, h);
      this.bloomPass?.setSize(w, h);
    };

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      const c = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(c) || ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) {
        e.preventDefault();
      }
      if (c === 'KeyW' || c === 'ArrowUp' || k === 'w' || k === 'arrowup') this.input.forward = down;
      if (c === 'KeyS' || c === 'ArrowDown' || k === 's' || k === 'arrowdown') this.input.backward = down;
      if (c === 'KeyA' || k === 'a') this.input.left = down;
      if (c === 'KeyD' || k === 'd') this.input.right = down;
      if (c === 'KeyQ' || c === 'ArrowLeft' || k === 'q' || k === 'arrowleft') this.input.camLeft = down;
      if (c === 'KeyE' || c === 'ArrowRight' || k === 'e' || k === 'arrowright') this.input.camRight = down;
      if (c === 'Space' || k === ' ') this.input.jump = down;
      if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyL' || k === 'shift' || k === 'l') {
        this.input.dash = down;
        this.input.sprint = down;
      }
      const isSlashKey = c === 'KeyJ' || c === 'KeyG' || k === 'j' || k === 'g' || k === 'ت' || k === 'ل';
      const isGetsugaKey = c === 'KeyK' || c === 'KeyR' || k === 'k' || k === 'r' || k === 'ن';
      const isBankaiKey = c === 'KeyV' || k === 'v' || k === 'ر';
      const isInteractKey = c === 'KeyF' || k === 'f' || k === 'ب';
      const isLockKey = c === 'KeyZ' || c === 'Tab' || k === 'z' || k === 'tab';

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

      if (isSlashKey) {
        this.input.attack = down;
        if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
          this.prevAttack = true;
          this.performSlash();
        }
      }
      if (isGetsugaKey) {
        this.input.getsuga = down;
        if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
          this.prevGetsuga = true;
          this.fireGetsuga();
        }
      }
      if (isBankaiKey) {
        this.input.bankai = down;
        if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
          this.prevBankai = true;
          this.activateBankai();
        }
      }
      if (isInteractKey) {
        this.input.interact = down;
        if (down && this.phase === 'PLAYING' && !e.repeat) {
          this.prevInteract = true;
          this.tryInteract();
        }
      }
      if (isLockKey) {
        this.input.lockOn = down;
        if (down && this.phase === 'PLAYING' && !this.activeDialogue && !e.repeat) {
          this.prevLock = true;
          this.toggleLockOn();
        }
      }
      if (down && !e.repeat && (c === 'Space' || k === ' ') && this.phase === 'PLAYING' && !this.activeDialogue) {
        this.prevJump = true;
        this.performJump();
      }
      if (down && !e.repeat && (c === 'KeyM' || k === 'm' || k === 'ة') && this.onOpenAtlas) this.onOpenAtlas();
      if (down && !e.repeat && (c === 'KeyN' || k === 'n' || k === 'ى') && this.phase === 'PLAYING' && !this.activeDialogue) this.nextWorld();
      if (down && !e.repeat && (c === 'KeyC' || k === 'c' || k === 'ؤ') && this.phase === 'PLAYING' && !this.activeDialogue) this.togglePlayableHero();
      if (down && !e.repeat && (c === 'KeyB' || k === 'b' || k === 'لا') && this.phase === 'PLAYING' && !this.activeDialogue) this.toggleHorseMount();
      if (down && !e.repeat && this.phase === 'PLAYING' && !this.activeDialogue) {
        if (c === 'Digit1' || e.key === '1') this.selectWeapon(0);
        if (c === 'Digit2' || e.key === '2') this.selectWeapon(1);
        if (c === 'Digit3' || e.key === '3') this.selectWeapon(2);
        if (c === 'Digit4' || e.key === '4') this.selectWeapon(3);
      }
    };

    const onBlur = () => {
      this.input = emptyBleachInput();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (this.phase !== 'PLAYING') return;
      this.dragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.cameraYaw -= dx * 0.0055;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.004, 0.14, 0.92);
      this.manualCamCooldown = 1.6;
      this.southLatchActive = false;
    };

    const onPointerUp = () => {
      this.dragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      this.cameraDist = THREE.MathUtils.clamp(this.cameraDist + e.deltaY * 0.012, 6.8, 28);
    };

    const onContext = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', (this._kd = (e) => onKey(e, true)));
    window.addEventListener('keyup', (this._ku = (e) => onKey(e, false)));
    window.addEventListener('blur', onBlur);
    this.renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    this.renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', onContext);

    this._cleanupListeners = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', this._kd);
      window.removeEventListener('keyup', this._ku);
      window.removeEventListener('blur', onBlur);
      this.renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      this.renderer.domElement.removeEventListener('wheel', onWheel);
      this.renderer.domElement.removeEventListener('contextmenu', onContext);
    };
  }

  private _kd: (e: KeyboardEvent) => void = () => {};
  private _ku: (e: KeyboardEvent) => void = () => {};
  private _cleanupListeners: () => void = () => {};

  private scheduleNext(initial = false) {
    if (this.disposed) return;
    if (!this.isSoftwareGl || initial) {
      this.frameId = requestAnimationFrame(() => this.tick());
    } else {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    }
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.stepSimulation(rawDt);
    this.windTimeUniform.value = this.elapsed;
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.hudTick += rawDt;
    if (this.hudTick >= 0.08) {
      this.hudTick = 0;
      this.emitHud();
    }
    this.scheduleNext(false);
  }

  private animateIchigoHero(dt: number, speedMag: number) {
    const h = this.hero;
    const damp = THREE.MathUtils.damp;
    const runRatio = THREE.MathUtils.clamp(speedMag / 16.5, 0, 1);

    this.landSquash = damp(this.landSquash, 0, 10, dt);
    const scaleY = 1 - this.landSquash;
    const scaleXZ = 1 + this.landSquash * 0.45;
    h.root.scale.set(scaleXZ, scaleY, scaleXZ);
    const saddleBob = this.isMounted && speedMag > 1.2 ? Math.abs(Math.sin(this.horseGaitPhase)) * 0.14 : 0;
    h.root.position.set(this.playerX, this.playerY + this.horseSaddleLift + saddleBob, this.playerZ);
    h.root.rotation.y = this.playerYaw;

    h.reishiWings.visible = this.isGliding;
    if (this.isGliding) {
      h.reishiWings.rotation.x = Math.sin(this.elapsed * 8) * 0.08;
    }

    // Bankai / Soul Fever spiritual pressure ring at Ichigo's feet
    const ringMat = h.bankaiRing.material as THREE.MeshBasicMaterial;
    const fever = this.comboCount >= 10;
    if (this.bankaiActive || fever || this.counterBuff) {
      ringMat.color.set(this.bankaiActive ? '#ef4444' : '#facc15');
      ringMat.opacity = damp(ringMat.opacity, 0.72 + Math.sin(this.elapsed * 10) * 0.18, 12, dt);
      h.bankaiRing.scale.setScalar(1.0 + Math.sin(this.elapsed * 8) * 0.09);
      h.bankaiRing.rotation.z += dt * 3.5;
    } else {
      ringMat.opacity = damp(ringMat.opacity, 0, 10, dt);
    }

    // Darken blade slightly during Bankai Tensa Zangetsu transformation!
    h.bladeMat.color.set(this.bankaiActive ? '#1e293b' : '#e5e7eb');

    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      const p = 1 - Math.max(0, this.attackTimer / this.attackDuration);
      const ease = 1 - Math.pow(1 - p, 2);

      const auraMat = h.bladeAura.material as THREE.MeshBasicMaterial;
      h.bladeAura.visible = true;
      auraMat.color.set(this.counterBuff ? '#facc15' : this.bankaiActive ? '#ef4444' : '#38bdf8');
      auraMat.opacity = (this.bankaiActive ? 0.34 : 0.16) + Math.sin(p * Math.PI) * 0.5;

      if (this.getsugaPoseTimer > 0) {
        this.getsugaPoseTimer -= dt;
        const arc = -1.2 + ease * 2.2;
        h.torso.rotation.set(-0.22 * ease, Math.sin(p * Math.PI) * 0.45, 0);
        h.rightShoulder.rotation.set(1.65 - arc * 0.9, -0.15, 0.25);
        h.rightElbow.rotation.set(0.35, 0, 0);
        h.handSwordMount.rotation.set(-1.35 * ease, 0, 0);
        h.leftShoulder.rotation.set(0.9 - arc * 0.5, 0.2, -0.45);
        h.leftElbow.rotation.set(0.55, 0, 0);
      } else if (this.attackCombo === 1) {
        h.torso.rotation.set(-0.18, 0.65 - ease * 1.4, 0.08);
        h.rightShoulder.rotation.set(1.45 - ease * 0.95, 0.35 - ease * 1.1, 0.65 - ease * 0.45);
        h.rightElbow.rotation.set(0.28 + ease * 0.25, 0, 0);
        h.handSwordMount.rotation.set(-0.9 - ease * 0.55, 0.4, -0.3);
        h.leftShoulder.rotation.set(-0.3 + ease * 0.5, 0, -0.5);
        h.leftElbow.rotation.set(0.45, 0, 0);
      } else if (this.attackCombo === 2) {
        h.torso.rotation.set(-0.12, -0.8 + ease * 1.75, -0.06);
        h.rightShoulder.rotation.set(1.05, -0.9 + ease * 1.85, 0.85);
        h.rightElbow.rotation.set(0.22, 0, 0);
        h.handSwordMount.rotation.set(-1.45, -0.5 + ease * 1.0, 0.8);
        h.leftShoulder.rotation.set(0.35, 0.3, -0.6);
        h.leftElbow.rotation.set(0.6, 0, 0);
      } else {
        h.torso.rotation.set(-0.26, ease * Math.PI * 2, 0);
        h.rightShoulder.rotation.set(1.15, 0.2, 1.05);
        h.rightElbow.rotation.set(0.18, 0, 0);
        h.handSwordMount.rotation.set(-1.48, 0.1, 0.35);
        h.leftShoulder.rotation.set(0.55, 0, -0.85);
        h.leftElbow.rotation.set(0.35, 0, 0);
      }

      h.hips.position.y = damp(h.hips.position.y, 0.94, 16, dt);
      h.leftHip.rotation.x = damp(h.leftHip.rotation.x, 0.42, 16, dt);
      h.leftKnee.rotation.x = damp(h.leftKnee.rotation.x, -0.55, 16, dt);
      h.rightHip.rotation.x = damp(h.rightHip.rotation.x, -0.35, 16, dt);
      h.rightKnee.rotation.x = damp(h.rightKnee.rotation.x, -0.25, 16, dt);

      const op = Math.sin(p * Math.PI);
      (h.slashArcOuter.material as THREE.MeshBasicMaterial).opacity = op * 0.9;
      (h.slashArcInner.material as THREE.MeshBasicMaterial).opacity = op * 0.96;

      if (p > 0.18 && p < 0.82) {
        const fx = -Math.sin(this.playerYaw);
        const fz = -Math.cos(this.playerYaw);
        const bladeX = this.playerX + fx * 2.85;
        const bladeZ = this.playerZ + fz * 2.85;

        // Hit Rival Hero NPC!
        if (
          this.currentWorld.hero.role === 'rival' &&
          this.crossoverNpc?.alive &&
          !this.attackHitIds.has(-999) &&
          Math.hypot(this.crossoverNpc.x - bladeX, this.crossoverNpc.z - bladeZ) < 4.8
        ) {
          this.attackHitIds.add(-999);
          this.damageRival(this.attackCombo === 3 ? 52 : 34, true);
          if (this.attackCombo === 3 && this.crossoverNpc.alive && Math.random() < 0.45) {
            this.triggerSwordSlowMo(
              0.52,
              0.28,
              'CLASH SLASH · SLOW-MO',
              this.crossoverNpc.x,
              this.crossoverNpc.y + 1.8,
              this.crossoverNpc.z,
              this.currentWorld.hero.energyColor,
            );
          }
        }

        const wepRange = this.playingAsHero ? 0 : (WEAPONS_3D[this.weaponIndex] ?? WEAPONS_3D[0]).rangeBoost;
        for (const hl of this.hollows) {
          if (!hl.alive || this.attackHitIds.has(hl.id)) continue;
          if (Math.hypot(hl.x - bladeX, hl.z - bladeZ) < (hl.isBoss ? 6.0 : 4.6) + wepRange) {
            this.attackHitIds.add(hl.id);
            this.damageHollow(hl, this.attackCombo === 3 ? 50 : 32, true);
            if (this.attackCombo === 3 && hl.alive && Math.random() < 0.28) {
              this.triggerSwordSlowMo(
                0.48,
                0.29,
                'ZANGETSU · CRITICAL SLASH',
                hl.x,
                hl.y + 1.7,
                hl.z,
                this.bankaiActive ? '#ef4444' : '#38bdf8',
              );
            }
          }
        }
        for (const fr of this.friends) {
          if (fr.rescued || this.attackHitIds.has(-100 - this.friends.indexOf(fr))) continue;
          if (Math.hypot(fr.x - bladeX, fr.z - bladeZ) < 5.0) {
            this.attackHitIds.add(-100 - this.friends.indexOf(fr));
            this.damageCage(fr, 28);
          }
        }
        for (const rp of this.runePillars) {
          if (rp.lit || this.attackHitIds.has(-300 - rp.id)) continue;
          if (Math.hypot(rp.x - bladeX, rp.z - bladeZ) < 5.2) {
            this.attackHitIds.add(-300 - rp.id);
            this.lightPillar(rp);
          }
        }
        for (const s of this.secrets) {
          if (s.found || this.attackHitIds.has(-500 - s.id)) continue;
          if (Math.hypot(s.x - bladeX, s.z - bladeZ) < 5.4) {
            this.attackHitIds.add(-500 - s.id);
            this.claimSecret(s);
          }
        }
      }
      return;
    }

    (h.slashArcOuter.material as THREE.MeshBasicMaterial).opacity = 0;
    (h.slashArcInner.material as THREE.MeshBasicMaterial).opacity = 0;
    const auraMatIdle = h.bladeAura.material as THREE.MeshBasicMaterial;
    const showIdleAura = this.bankaiActive || this.counterBuff;
    h.bladeAura.visible = showIdleAura;
    if (showIdleAura) {
      auraMatIdle.color.set(this.counterBuff ? '#facc15' : '#ef4444');
      auraMatIdle.opacity = damp(
        auraMatIdle.opacity,
        this.bankaiActive ? 0.32 + Math.sin(this.elapsed * 12) * 0.1 : 0.36,
        10,
        dt,
      );
    } else {
      auraMatIdle.opacity = 0;
    }

    if (this.isMounted) {
      const gallopLean = this.isInWaterNow ? -0.26 : this.isGalloping ? -0.34 : -0.14;
      const bounce = speedMag > 1.2 ? Math.sin(this.horseGaitPhase) * (this.isInWaterNow ? 0.03 : this.isGalloping ? 0.08 : 0.04) : 0;
      h.hips.position.y = damp(h.hips.position.y, this.isInWaterNow ? 0.82 : 0.92, 12, dt);
      h.torso.rotation.set(damp(h.torso.rotation.x, gallopLean + bounce, 10, dt), damp(h.torso.rotation.y, 0, 10, dt), 0);
      h.head.rotation.x = this.isGalloping ? 0.24 : 0.08;
      // Legs straddling saddle, knees bent toward brass stirrups
      h.leftHip.rotation.x = damp(h.leftHip.rotation.x, 0.85, 10, dt);
      h.rightHip.rotation.x = damp(h.rightHip.rotation.x, 0.85, 10, dt);
      h.leftHip.rotation.z = damp(h.leftHip.rotation.z, -0.36, 10, dt);
      h.rightHip.rotation.z = damp(h.rightHip.rotation.z, 0.36, 10, dt);
      h.leftKnee.rotation.x = damp(h.leftKnee.rotation.x, -1.12, 10, dt);
      h.rightKnee.rotation.x = damp(h.rightKnee.rotation.x, -1.12, 10, dt);
      // Left hand forward holding reins, right hand cradling Zangetsu ready to cleave!
      h.leftShoulder.rotation.set(damp(h.leftShoulder.rotation.x, 0.72, 10, dt), 0, -0.12);
      h.leftElbow.rotation.set(damp(h.leftElbow.rotation.x, 0.78, 10, dt), 0, 0);
      h.rightShoulder.rotation.set(damp(h.rightShoulder.rotation.x, -0.22, 10, dt), 0, 0.26);
      h.rightElbow.rotation.set(damp(h.rightElbow.rotation.x, 1.32, 10, dt), 0, 0);
      h.handSwordMount.rotation.set(0.96, -0.25, -0.24);
      h.hakamaBack.rotation.x = (this.isGalloping ? 0.92 : 0.56) + Math.sin(this.elapsed * 14) * 0.09;
      h.swordRibbon.rotation.x = (this.isGalloping ? 1.15 : 0.72) + Math.sin(this.elapsed * 16) * 0.14;
      return;
    }

    if (this.isSwimming) {
      const stroke = this.swimPhase;
      const swimRatio = THREE.MathUtils.clamp(speedMag / 14, 0, 1);
      const glidePitch = -1.08 - swimRatio * 0.22;
      h.hips.position.y = damp(h.hips.position.y, 0.86, 10, dt);
      h.torso.rotation.set(
        damp(h.torso.rotation.x, glidePitch, 10, dt),
        damp(h.torso.rotation.y, Math.sin(stroke) * swimRatio * 0.24, 10, dt),
        damp(h.torso.rotation.z, Math.sin(stroke) * (0.1 + swimRatio * 0.34), 10, dt),
      );
      h.head.rotation.set(
        damp(h.head.rotation.x, 0.88 + swimRatio * 0.14, 10, dt),
        damp(h.head.rotation.y, Math.sin(stroke) * swimRatio * 0.18, 10, dt),
        0,
      );
      h.leftHip.rotation.z = damp(h.leftHip.rotation.z, -0.09, 10, dt);
      h.rightHip.rotation.z = damp(h.rightHip.rotation.z, 0.09, 10, dt);

      if (swimRatio > 0.12) {
        // Athletic alternating front-crawl arms + brisk flutter kick
        const kick = Math.sin(stroke * 2.2);
        const lPull = Math.sin(stroke);
        const rPull = Math.sin(stroke + Math.PI);
        h.leftHip.rotation.x = kick * 0.52 + 0.16;
        h.rightHip.rotation.x = -kick * 0.52 + 0.16;
        h.leftKnee.rotation.x = -Math.max(0.08, -kick * 0.62 + 0.22);
        h.rightKnee.rotation.x = -Math.max(0.08, kick * 0.62 + 0.22);
        h.leftShoulder.rotation.set(lPull * 1.62 - 0.58, 0.22, -0.42 - Math.max(0, Math.cos(stroke)) * 0.35);
        h.leftElbow.rotation.set(0.45 + Math.max(0, Math.cos(stroke)) * 0.85, 0, 0);
        h.rightShoulder.rotation.set(rPull * 1.62 - 0.58, -0.22, 0.42 + Math.max(0, -Math.cos(stroke)) * 0.35);
        h.rightElbow.rotation.set(0.45 + Math.max(0, -Math.cos(stroke)) * 0.85, 0, 0);
      } else {
        // Rhythmic treading water: gentle sculling palms & eggbeater leg kick
        const tread = Math.sin(stroke);
        h.leftHip.rotation.x = tread * 0.32 + 0.22;
        h.rightHip.rotation.x = -tread * 0.32 + 0.22;
        h.leftKnee.rotation.x = -0.62 - Math.cos(stroke) * 0.22;
        h.rightKnee.rotation.x = -0.62 + Math.cos(stroke) * 0.22;
        h.leftShoulder.rotation.set(0.28 + Math.cos(stroke) * 0.24, 0.28, -0.52 - tread * 0.44);
        h.leftElbow.rotation.set(0.78, 0, 0);
        h.rightShoulder.rotation.set(0.28 - Math.cos(stroke) * 0.24, -0.28, 0.52 + tread * 0.44);
        h.rightElbow.rotation.set(0.78, 0, 0);
      }
      h.handSwordMount.rotation.set(1.15, -0.2, -0.2);
      h.hakamaBack.rotation.x = 0.78 + Math.sin(stroke * 1.6) * 0.16;
      h.swordRibbon.rotation.x = 0.86 + Math.sin(stroke * 1.8) * 0.18;
      return;
    }

    h.leftHip.rotation.z = damp(h.leftHip.rotation.z, 0, 10, dt);
    h.rightHip.rotation.z = damp(h.rightHip.rotation.z, 0, 10, dt);

    if (!this.grounded) {
      if (this.isGliding) {
        h.hips.position.y = damp(h.hips.position.y, 1.02, 10, dt);
        h.torso.rotation.set(damp(h.torso.rotation.x, -0.35, 8, dt), damp(h.torso.rotation.y, 0, 8, dt), 0);
        h.leftHip.rotation.x = damp(h.leftHip.rotation.x, -0.32, 8, dt);
        h.leftKnee.rotation.x = damp(h.leftKnee.rotation.x, -0.58, 8, dt);
        h.rightHip.rotation.x = damp(h.rightHip.rotation.x, -0.22, 8, dt);
        h.rightKnee.rotation.x = damp(h.rightKnee.rotation.x, -0.42, 8, dt);
        h.leftShoulder.rotation.set(-0.2, 0, -1.05);
        h.leftElbow.rotation.set(0.25, 0, 0);
        h.rightShoulder.rotation.set(-0.25, 0, 0.85);
        h.rightElbow.rotation.set(0.65, 0, 0);
        h.handSwordMount.rotation.set(1.05, -0.2, -0.25);
        h.hakamaBack.rotation.x = 0.72 + Math.sin(this.elapsed * 9) * 0.08;
        h.swordRibbon.rotation.x = 0.95 + Math.sin(this.elapsed * 13) * 0.14;
      } else {
        const rising = this.playerVy > 0;
        h.hips.position.y = damp(h.hips.position.y, 1.05, 12, dt);
        h.torso.rotation.set(damp(h.torso.rotation.x, rising ? -0.18 : 0.08, 10, dt), damp(h.torso.rotation.y, 0, 10, dt), 0);
        h.leftHip.rotation.x = damp(h.leftHip.rotation.x, rising ? 0.65 : 0.25, 10, dt);
        h.leftKnee.rotation.x = damp(h.leftKnee.rotation.x, rising ? -1.05 : -0.45, 10, dt);
        h.rightHip.rotation.x = damp(h.rightHip.rotation.x, rising ? -0.3 : -0.15, 10, dt);
        h.rightKnee.rotation.x = damp(h.rightKnee.rotation.x, rising ? -0.55 : -0.25, 10, dt);
        h.leftShoulder.rotation.set(damp(h.leftShoulder.rotation.x, rising ? 0.55 : 0.25, 10, dt), 0, -0.42);
        h.leftElbow.rotation.set(0.55, 0, 0);
        h.rightShoulder.rotation.set(damp(h.rightShoulder.rotation.x, -0.18, 10, dt), 0, 0.36);
        h.rightElbow.rotation.set(damp(h.rightElbow.rotation.x, 1.25, 10, dt), 0, 0);
        h.handSwordMount.rotation.set(0.88, -0.28, -0.24);
        h.hakamaBack.rotation.x = rising ? 0.25 : 0.68;
        h.swordRibbon.rotation.x = 0.72 + Math.sin(this.elapsed * 14) * 0.14;
      }
      return;
    }

    if (speedMag > 0.45) {
      const freq = 7.4 + runRatio * 7.2;
      this.gaitPhase += dt * freq;
      const s = Math.sin(this.gaitPhase);
      const c = Math.cos(this.gaitPhase);
      const amp = 0.28 + runRatio * 0.65;

      h.hips.position.y = 1.0 + Math.abs(c) * 0.085 * runRatio - runRatio * 0.04;
      h.torso.rotation.x = damp(h.torso.rotation.x, -0.12 - runRatio * 0.28, 12, dt);
      h.torso.rotation.y = damp(h.torso.rotation.y, -s * 0.14 * runRatio, 12, dt);
      h.torso.rotation.z = damp(h.torso.rotation.z, 0, 12, dt);
      h.head.rotation.x = 0.08 + runRatio * 0.18;

      h.leftHip.rotation.x = s * amp;
      h.rightHip.rotation.x = -s * amp;
      h.leftKnee.rotation.x = -Math.max(0.06, -c * 0.96 * (0.4 + runRatio * 0.6));
      h.rightKnee.rotation.x = -Math.max(0.06, c * 0.96 * (0.4 + runRatio * 0.6));

      h.leftShoulder.rotation.set(-s * amp * 0.85, 0, -0.18);
      h.leftElbow.rotation.set(0.55 + Math.max(0, -s) * 0.45 * runRatio, 0, 0);

      h.rightShoulder.rotation.set(damp(h.rightShoulder.rotation.x, -0.25 + s * 0.12 * runRatio, 12, dt), 0, 0.28);
      h.rightElbow.rotation.set(damp(h.rightElbow.rotation.x, 1.38 + c * 0.08, 12, dt), 0, 0);
      h.handSwordMount.rotation.set(
        damp(h.handSwordMount.rotation.x, 0.96 + runRatio * 0.25, 10, dt),
        damp(h.handSwordMount.rotation.y, -0.28, 10, dt),
        damp(h.handSwordMount.rotation.z, -0.26, 10, dt),
      );

      h.hakamaBack.rotation.x = 0.18 + runRatio * 0.64 + Math.sin(this.elapsed * 12) * 0.07;
      h.hakamaFrontL.rotation.x = Math.max(0, s * amp * 0.65);
      h.hakamaFrontR.rotation.x = Math.max(0, -s * amp * 0.65);
      h.swordRibbon.rotation.x = 0.3 + runRatio * 0.82 + Math.sin(this.elapsed * 14) * 0.16;
    } else {
      const breath = Math.sin(this.elapsed * 2.2);
      h.hips.position.y = damp(h.hips.position.y, 1.02 + breath * 0.015, 10, dt);
      h.torso.rotation.set(
        damp(h.torso.rotation.x, breath * 0.02, 8, dt),
        damp(h.torso.rotation.y, 0.12, 8, dt),
        damp(h.torso.rotation.z, 0, 8, dt),
      );
      h.head.rotation.set(0, -0.1, 0);

      h.leftHip.rotation.x = damp(h.leftHip.rotation.x, 0.06, 10, dt);
      h.rightHip.rotation.x = damp(h.rightHip.rotation.x, -0.08, 10, dt);
      h.leftKnee.rotation.x = damp(h.leftKnee.rotation.x, -0.06, 10, dt);
      h.rightKnee.rotation.x = damp(h.rightKnee.rotation.x, -0.04, 10, dt);

      h.leftShoulder.rotation.set(damp(h.leftShoulder.rotation.x, 0.08, 8, dt), 0, -0.18);
      h.leftElbow.rotation.set(damp(h.leftElbow.rotation.x, 0.32, 8, dt), 0, 0);

      h.rightShoulder.rotation.set(damp(h.rightShoulder.rotation.x, -0.12, 8, dt), 0, 0.24);
      h.rightElbow.rotation.set(damp(h.rightElbow.rotation.x, 1.48, 8, dt), 0, 0);
      h.handSwordMount.rotation.set(
        damp(h.handSwordMount.rotation.x, 0.86, 8, dt),
        damp(h.handSwordMount.rotation.y, -0.22, 8, dt),
        damp(h.handSwordMount.rotation.z, -0.2, 8, dt),
      );

      h.hakamaBack.rotation.x = 0.08 + breath * 0.03;
      h.hakamaFrontL.rotation.x = 0.02;
      h.hakamaFrontR.rotation.x = 0.02;
      h.swordRibbon.rotation.x = 0.22 + Math.sin(this.elapsed * 3.5) * 0.08;
    }
  }

  private stepCrossoverNpc(dt: number) {
    const npc = this.crossoverNpc;
    if (!npc || !npc.alive) return;
    const spec = this.currentWorld.hero;
    if (this.playingAsHero && spec.role === 'ally') {
      npc.rig.root.visible = false;
      return;
    }
    npc.rig.root.visible = true;

    if (npc.hitFlash > 0) {
      npc.hitFlash -= dt;
      npc.rig.energyMat.emissiveIntensity = npc.hitFlash > 0 ? 2.4 : 0.75;
    }
    npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);
    npc.blastCooldown = Math.max(0, npc.blastCooldown - dt);

    let speed = 0;

    if (spec.role === 'ally') {
      // ALLY AI: Finds nearest alive enemy and fights beside Ichigo!
      let target: HollowState | null = null;
      let bestD = 54;
      for (const h of this.hollows) {
        if (!h.alive) continue;
        const d = Math.hypot(h.x - npc.x, h.z - npc.z);
        if (d < bestD) {
          bestD = d;
          target = h;
        }
      }
      if (target && this.phase === 'PLAYING') {
        const dx = target.x - npc.x;
        const dz = target.z - npc.z;
        const dist = Math.hypot(dx, dz) || 1;
        npc.yaw = Math.atan2(-dx, -dz);
        if (dist > 5.0) {
          npc.x += (dx / dist) * 14.5 * dt;
          npc.z += (dz / dist) * 14.5 * dt;
          speed = 14.5;
        }
        // Melee strike!
        if (dist < 6.4 && npc.attackCooldown <= 0) {
          npc.attackCooldown = 1.25;
          this.damageHollow(target, 22, false);
          this.spawnGroundRing(target.x, target.y, target.z, spec.energyColor, 3.8, 0.3);
        }
        // Authentic anime signature ranged blast (Luffy stretches his real rubber arm!)
        if (dist > 6 && dist < 42 && npc.blastCooldown <= 0) {
          if (this.currentWorld.id === 'grand_line') {
            npc.blastCooldown = 1.9;
            const useRedHawk = Math.random() < 0.42;
            this.spawnRubberArmStrike(
              'npc',
              0.42,
              Math.min(26, dist + 3.5),
              useRedHawk ? 46 : 30,
              useRedHawk,
              false,
              0,
              useRedHawk ? 0.46 : 0.34,
            );
            bleachAudio.play(useRedHawk ? 'getsuga' : 'slash');
          } else {
            npc.blastCooldown = 2.2;
            const heroProf = getHeroAbilityProfile(this.currentWorld);
            const waveMesh = this.buildSignatureBlastMesh(heroProf.blastStyle, heroProf.blastColor, false);
            waveMesh.position.set(npc.x, npc.y + 1.8, npc.z);
            waveMesh.rotation.y = npc.yaw;
            this.entityGroup.add(waveMesh);
            this.waves.push({
              mesh: waveMesh,
              x: npc.x,
              y: npc.y + 1.8,
              z: npc.z,
              vx: (dx / dist) * 38,
              vz: (dz / dist) * 38,
              life: 1.35,
              hitIds: new Set(),
            });
            this.spawnBurst(npc.x, npc.y + 1.8, npc.z, heroProf.blastColor, 12, 8);
            bleachAudio.play('getsuga');
          }
        }
      } else {
        // Stay heroically beside Ichigo!
        const followX = this.playerX - Math.cos(this.playerYaw) * 5.2;
        const followZ = this.playerZ + Math.sin(this.playerYaw) * 5.2;
        const dx = followX - npc.x;
        const dz = followZ - npc.z;
        const d = Math.hypot(dx, dz);
        if (d > 4.0) {
          const sp = d > 18 ? 22 : 12.5;
          npc.x += (dx / d) * sp * dt;
          npc.z += (dz / d) * sp * dt;
          npc.yaw = Math.atan2(-dx, -dz);
          speed = sp;
        } else {
          npc.yaw = this.playerYaw;
        }
        // Teleport close if player zoomed far across the 10× map
        if (d > 65) {
          npc.x = followX;
          npc.z = followZ;
        }
      }
    } else if (this.phase === 'PLAYING') {
      // RIVAL AI: Duels Ichigo with dashes and signature energy waves!
      const dx = this.playerX - npc.x;
      const dz = this.playerZ - npc.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist < 62) {
        npc.yaw = Math.atan2(-dx, -dz);
        const moveSpd = npc.enraged ? 13.8 : 10.6;
        if (dist > 4.6) {
          npc.x += (dx / dist) * moveSpd * dt;
          npc.z += (dz / dist) * moveSpd * dt;
          speed = moveSpd;
        } else if (npc.attackCooldown <= 0) {
          npc.attackCooldown = npc.enraged ? 1.25 : 1.75;
          if (this.invulnTimer <= 0) {
            this.hp = Math.max(0, this.hp - (npc.enraged ? 18 : 13));
            this.invulnTimer = 0.65;
            this.damageFlash = 0.85;
            this.camShake = Math.max(this.camShake, 0.45);
            bleachAudio.play('hurt');
            this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, spec.energyColor, 14, 7.5);
            if (this.hp <= 0) {
              this.phase = 'DEFEATED';
              this.showToast('Fallen in Battle', 'Rise again to defeat your rival');
            }
          }
        }
        if (dist > 7.5 && dist < 44 && npc.blastCooldown <= 0) {
          npc.blastCooldown = npc.enraged ? 2.1 : 3.1;
          const count = npc.enraged ? 3 : 1;
          for (let k = 0; k < count; k++) {
            const spread = count === 1 ? 0 : (k - 1) * 0.22;
            const ang = Math.atan2(dz, dx) + spread;
            this.spawnEnergyProjectile(
              npc.x,
              npc.y + 1.9,
              npc.z,
              Math.cos(ang) * 26,
              ((this.playerY + 1.2) - (npc.y + 1.9)) * 0.55,
              Math.sin(ang) * 26,
              spec.energyColor,
              false,
              14,
              2.2,
            );
          }
          bleachAudio.play('ceroCharge');
        }
      }
    }

    const npcHit = this.resolveWorldObstacles(npc.x, npc.y, npc.z, 0.78, 2.2);
    npc.x = npcHit.x;
    npc.z = npcHit.z;
    npc.y = Math.max(terrainHeightAt(npc.x, npc.z), npcHit.floorBoostY);
    npc.rig.root.position.set(npc.x, npc.y, npc.z);
    npc.rig.root.rotation.y = npc.yaw;
    npc.rig.auraRing.rotation.z += dt * (npc.enraged ? 4.8 : 2.2);

    if (speed > 0.5) {
      npc.walkPhase += dt * (7 + speed * 0.35);
      const s = Math.sin(npc.walkPhase);
      npc.rig.leftLeg.rotation.x = s * 0.55;
      npc.rig.rightLeg.rotation.x = -s * 0.55;
      npc.rig.leftArm.rotation.x = -s * 0.48;
      npc.rig.rightArm.rotation.x = npc.attackCooldown > 1.0 ? -1.4 : s * 0.48;
      if (npc.rig.cape) npc.rig.cape.rotation.x = 0.55 + Math.sin(this.elapsed * 10) * 0.1;
    } else {
      npc.rig.leftLeg.rotation.x = 0;
      npc.rig.rightLeg.rotation.x = 0;
      npc.rig.leftArm.rotation.x = 0;
      npc.rig.rightArm.rotation.x = 0;
      if (npc.rig.cape) npc.rig.cape.rotation.x = 0.22 + Math.sin(this.elapsed * 3) * 0.06;
    }

    if (npc.rig.hpBarGroup.visible) {
      npc.rig.hpBarGroup.lookAt(this.camera.position);
    }
  }

  private stepSimulation(rawDt: number) {
    // Hit-stop micro-freeze for crisp sword impact & secret discovery feel!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      return;
    }

    // Dramatic Sword Slow-Motion time dilation!
    this.slowMoCooldown = Math.max(0, this.slowMoCooldown - rawDt);
    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      const frac = this.slowMoTotal > 0 ? this.slowMoTimer / this.slowMoTotal : 0;
      timeScale = THREE.MathUtils.lerp(1.0, this.slowMoScale, Math.sin(Math.min(1, frac * 1.4) * Math.PI * 0.5));
    } else if (this.slowMoWasActive) {
      this.slowMoWasActive = false;
      this.slowMoLabel = null;
      bleachAudio.play('slowMoRelease');
    }
    const dt = rawDt * timeScale;
    this.elapsed += dt;
    this.timeOfDay = (this.timeOfDay + dt * 0.002) % 1;

    if (this.toastTimer > 0) {
      this.toastTimer -= rawDt;
      if (this.toastTimer <= 0) {
        this.toastText = null;
        this.toastSub = null;
      }
    }
    if (this.storyTimer > 0) {
      this.storyTimer -= rawDt;
      if (this.storyTimer <= 0) {
        this.storyCard = null;
      }
    }

    // Drifting cloudbanks across the colossal 10× skyline
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 13200) c.group.position.x = -13200;
    }
    // Soaring bird flocks circling mountains & WFC districts
    for (const b of this.birds) {
      b.angle += b.speed * dt;
      const bx = b.centerX + Math.cos(b.angle) * b.radius;
      const bz = b.centerZ + Math.sin(b.angle) * b.radius;
      const by = b.altitude + Math.sin(this.elapsed * 0.8 + b.flapPhase) * 4.5;
      b.group.position.set(bx, by, bz);
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(this.elapsed * 6.5 + b.flapPhase) * 0.42;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }
    if (this.waterMeshes.length > 0) {
      const bobY = WATER_LEVEL + Math.sin(this.elapsed * 1.45) * 0.06;
      for (const wm of this.waterMeshes) wm.position.y = bobY;
      const moveMag = Math.hypot(this.playerVx, this.playerVz);
      const wakeTarget = this.isInWaterNow ? Math.min(1.45, 0.55 + moveMag * 0.072) : 0.0;
      const smoothWake = THREE.MathUtils.lerp(this.waterPlayerVec.z, wakeTarget, Math.min(1, rawDt * 8));
      this.waterPlayerVec.set(this.playerX, this.playerZ, smoothWake);
      const fwdX = moveMag > 0.6 ? this.playerVx / moveMag : -Math.sin(this.playerYaw);
      const fwdZ = moveMag > 0.6 ? this.playerVz / moveMag : -Math.cos(this.playerYaw);
      const activePhase = this.isMounted ? this.horseGaitPhase : this.swimPhase;
      this.waterHeroDirVec.set(fwdX, fwdZ, this.isMounted ? 1.0 : 0.0, activePhase * 0.25);
    }
    if (this.citadelLight) {
      this.citadelLight.intensity = 220 + Math.sin(this.elapsed * 5.2) * 45;
    }
    // Grass now sways smoothly & organically per-blade in the shared world-space wind shader (stays 100% grounded!)
    if (this.portal) {
      this.portal.ring.rotation.z += dt * 1.8;
      this.portal.core.rotation.z -= dt * 2.5;
    }
    if (this.weatherPoints) {
      this.weatherPoints.position.set(this.playerX, this.playerY, this.playerZ);
      const wType = this.currentWorld.weather;
      const arr = (this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      const vy = wType === 'embers' ? 4.8 : wType === 'rain' ? -28 : wType === 'snow' ? -6.5 : -3.8;
      const vx = wType === 'sand' ? 16 : 2.2;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += vx * dt;
        arr[i + 1] += vy * dt;
        if (arr[i] > 70) arr[i] = -70;
        if (arr[i + 1] < -4) arr[i + 1] = 42;
        if (arr[i + 1] > 44) arr[i + 1] = 0;
      }
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Animate procedural Rayleigh sky dome & drifting clouds centered around player!
    if (this.skyDomeMesh) {
      this.skyDomeMesh.position.set(this.playerX, 0, this.playerZ);
    }
    if (this.sunDisc) {
      this.sunDisc.position
        .copy(this.sunDirNorm)
        .multiplyScalar(24000)
        .add(_tmpVec.set(this.playerX, 0, this.playerZ));
    }
    if (this.skyDomeMat?.uniforms.uTime) {
      this.skyDomeMat.uniforms.uTime.value = this.elapsed;
    }
    if (this.skyDomeMat?.uniforms.uBankai) {
      this.skyDomeMat.uniforms.uBankai.value = THREE.MathUtils.lerp(
        this.skyDomeMat.uniforms.uBankai.value as number,
        this.bankaiActive ? 1.0 : 0.0,
        rawDt * 2.4,
      );
    }

    // Update volumetric Crepuscular Rays facing camera-sun view axis!
    if (this.crepuscularRig) {
      this.crepuscularRig.group.position
        .copy(this.sunDirNorm)
        .multiplyScalar(4200)
        .add(_tmpVec.set(this.playerX, this.playerY + 140, this.playerZ));
      this.crepuscularRig.group.lookAt(this.playerX, this.playerY + 12, this.playerZ);
      this.crepuscularRig.mat.uniforms.uTime.value = this.elapsed;
      _tmpColor.set(this.bankaiActive ? '#f87171' : this.currentWorld.sunColor);
      (this.crepuscularRig.mat.uniforms.uColor.value as THREE.Color).lerp(
        _tmpColor,
        rawDt * 2.2,
      );
      this.camera.getWorldDirection(_tmpVec2);
      const sunLook = Math.max(0, _tmpVec2.dot(this.sunDirNorm));
      const targetRayOp = this.bankaiActive ? 0.16 + sunLook * 0.24 : 0.12 + sunLook * 0.34;
      this.crepuscularRig.mat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        this.crepuscularRig.mat.uniforms.uOpacity.value as number,
        targetRayOp,
        rawDt * 2.5,
      );
    }

    // Re-snap Geometry Clipmap LOD terrain rings seamlessly as Ichigo roams
    this.updateClipmaps(false);

    // Gentle sunlit golden dust motes & drifting petals around the player
    if (this.dustPoints) {
      this.dustPoints.position.set(this.playerX, this.playerY, this.playerZ);
      this.dustPoints.rotation.y += dt * 0.035;
    }
    if (this.petalPoints) {
      this.petalPoints.position.set(
        this.playerX + Math.sin(this.elapsed * 0.36) * 11,
        this.playerY + Math.sin(this.elapsed * 0.58) * 1.9,
        this.playerZ + Math.cos(this.elapsed * 0.28) * 9,
      );
      this.petalPoints.rotation.y -= dt * 0.14;
    }

    // Dynamic Bankai atmospheric fog & sky tint (keeps horizon mountains crisp!)
    if (this.skyDomeMat && this.fogRef) {
      const w = this.currentWorld;
      const topTarget = _tmpColor.set(w.skyTop);
      if (this.bankaiActive) topTarget.lerp(new THREE.Color('#450a0a'), 0.55);
      (this.skyDomeMat.uniforms.topColor.value as THREE.Color).lerp(topTarget, rawDt * 2.0);
      this.fogRef.color.lerp(
        this.bankaiActive ? new THREE.Color('#7f1d1d') : new THREE.Color(w.fogColor),
        rawDt * 2.0,
      );
      this.fogRef.density = THREE.MathUtils.lerp(
        this.fogRef.density,
        this.bankaiActive ? Math.max(w.fogDensity * 0.25, 0.00028) : Math.max(0.000045, w.fogDensity * 0.08),
        rawDt * 2.0,
      );
    }

    // Spin friend spiritual cages, trigger heartfelt plea when approaching trapped friends
    for (const f of this.friends) {
      if (!f.rescued) {
        f.cage.rings[0].rotation.z += dt * 1.25;
        f.cage.rings[1].rotation.z -= dt * 1.55;
        f.cage.shield.rotation.y += dt * 0.45;
        if (
          this.phase === 'PLAYING' &&
          !this.pleaShownIds.has(f.id) &&
          Math.hypot(f.x - this.playerX, f.z - this.playerZ) < 48
        ) {
          this.pleaShownIds.add(f.id);
          const spec = FRIEND_SPECS.find((s) => s.id === f.id)!;
          const rescuedCount = this.friends.filter((fr) => fr.rescued).length;
          this.showStoryCard(
            {
              name: spec.name,
              role: `Captive · ${spec.regionName}`,
              quote: spec.pleaQuote,
              reply: 'Defeat the guards & break the spiritual cage to free them!',
              mood: 'plea',
              color: spec.beaconColor,
              rescuedCount,
              totalFriends: this.friends.length,
            },
            6.5,
          );
          bleachAudio.play('bellGong');
        }
      } else {
        f.mesh.position.y = f.y + 0.5 + Math.sin(this.elapsed * 3.2) * 0.1;
      }
    }
    for (const rp of this.runePillars) {
      rp.crystal.rotation.y += dt * (rp.lit ? 3.2 : 1.0);
      rp.crystal.position.y = 4.0 + Math.sin(this.elapsed * 2.5 + rp.id) * 0.25;
    }
    for (const inf of this.informants) {
      inf.beacon.rotation.y += dt * 2.4;
      inf.beacon.position.y = 3.1 + Math.sin(this.elapsed * 3.2 + inf.id) * 0.2;
      inf.ring.rotation.z += dt * 1.4;
      if (Math.hypot(this.playerX - inf.x, this.playerZ - inf.z) < 22) {
        inf.group.rotation.y = Math.atan2(-(this.playerX - inf.x), -(this.playerZ - inf.z));
      }
    }
    for (const orb of this.orbs) {
      if (orb.collected) continue;
      orb.mesh.rotation.y += dt * 2.8;
      orb.mesh.position.y = orb.y + Math.sin(this.elapsed * 3.2 + orb.id) * 0.28;
      if (this.phase === 'PLAYING' && Math.hypot(orb.x - this.playerX, orb.z - this.playerZ) < 3.4) {
        orb.collected = true;
        orb.mesh.visible = false;
        this.soulOrbsCollected += 1;
        this.score += 180;
        this.hp = Math.min(this.maxHp, this.hp + 15);
        this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 24);
        this.spawnBurst(orb.x, orb.y, orb.z, '#fde047', 12, 7.0);
        bleachAudio.play('orbPickup');
      }
    }

    // Animate & collide interactive traps!
    for (const tr of this.traps) {
      if (tr.detonated) continue;
      const dist = Math.hypot(tr.x - this.playerX, tr.z - this.playerZ);
      if (dist > 180) continue; // Lightweight distance culling in 20× world
      if (tr.kind === 'spike' && tr.spikes && tr.ringMat) {
        const wave = Math.sin(this.elapsed * tr.cycleSpeed + tr.phase);
        const active = wave > 0.35;
        const targetY = active ? 0.0 : wave > -0.1 ? -2.2 : -3.4;
        tr.spikes.position.y = THREE.MathUtils.lerp(tr.spikes.position.y, targetY, dt * 10);
        tr.ringMat.opacity = active ? 0.92 : wave > -0.1 ? 0.58 : 0.2;
        if (active && dist < 3.4 && this.playerY < tr.y + 3.0) {
          this.hurtPlayerFromTrap(18, tr.x, tr.z, '#f43f5e');
        }
      } else if (tr.kind === 'blade' && tr.spinner) {
        tr.spinner.rotation.y += dt * tr.cycleSpeed;
        if (dist < 5.3 && this.playerY < tr.y + 2.5) {
          const rot = tr.spinner.rotation.y;
          const bx = Math.cos(-rot);
          const bz = Math.sin(-rot);
          const dx = this.playerX - tr.x;
          const dz = this.playerZ - tr.z;
          const cross = Math.abs(dx * bz - dz * bx);
          if (cross < 1.5) {
            this.hurtPlayerFromTrap(20, tr.x, tr.z, '#fb7185');
          }
        }
      } else if (tr.kind === 'geyser' && tr.pillar && tr.ringMat) {
        const wave = Math.sin(this.elapsed * tr.cycleSpeed + tr.phase);
        const erupt = wave > 0.42;
        const pMat = tr.pillar.material as THREE.MeshBasicMaterial;
        pMat.opacity = THREE.MathUtils.lerp(pMat.opacity, erupt ? 0.52 : 0.0, dt * 8);
        tr.ringMat.opacity = erupt ? 0.92 : wave > 0 ? 0.52 : 0.18;
        if (erupt && dist < 3.0 && this.playerY < tr.y + 12.0) {
          this.hurtPlayerFromTrap(16, tr.x, tr.z, '#fb923c');
          this.playerVy = Math.max(this.playerVy, 14.5);
        }
      } else if (tr.kind === 'mine' && tr.orbMat) {
        tr.group.position.y = tr.y + Math.sin(this.elapsed * 3.0 + tr.phase) * 0.25;
        tr.orbMat.emissiveIntensity = 0.7 + Math.sin(this.elapsed * 6.5 + tr.phase) * 0.4;
        if (this.phase === 'PLAYING' && dist < 2.8 && Math.abs(this.playerY - tr.y) < 3.2) {
          tr.detonated = true;
          tr.group.visible = false;
          this.spawnBurst(tr.x, tr.y + 1.6, tr.z, '#ef4444', 24, 13.0);
          this.spawnGroundRing(tr.x, tr.y, tr.z, '#f97316', 7.5, 0.55);
          this.hurtPlayerFromTrap(24, tr.x, tr.z, '#ef4444');
        }
      }
    }

    // Animate & auto-discover hidden chests & lore shrines!
    for (const s of this.secrets) {
      if (s.found) {
        if (s.lid && s.openProgress < 1) {
          s.openProgress = Math.min(1, s.openProgress + dt * 3.2);
          s.lid.rotation.x = -s.openProgress * 1.9;
        }
        continue;
      }
      if (s.ring) {
        s.ring.rotation.y += dt * 1.6;
        s.ring.rotation.x = Math.sin(this.elapsed * 1.2 + s.id) * 0.35;
      }
      if (s.orb) {
        s.orb.position.y = 4.6 + Math.sin(this.elapsed * 2.8 + s.id) * 0.28;
      }
      if (
        this.phase === 'PLAYING' &&
        Math.hypot(s.x - this.playerX, s.z - this.playerZ) < (s.kind === 'shrine' ? 3.8 : 3.4)
      ) {
        this.claimSecret(s);
        this.hitStopTimer = 0.04;
      }
    }

    // Spirit Boost Rings: launch Ichigo forward at blazing Shunpo speed!
    for (const br of this.boostRings) {
      br.outer.rotation.z += dt * 1.4;
      br.inner.rotation.z -= dt * 2.8;
      if (br.cooldown > 0) br.cooldown -= rawDt;
      const dist = Math.hypot(br.x - this.playerX, br.z - this.playerZ);
      if (this.phase === 'PLAYING' && br.cooldown <= 0 && dist < 5.6 && Math.abs(this.playerY - br.y) < 10.5) {
        br.cooldown = 3.2;
        this.playerVx = br.dirX * 82;
        this.playerVz = br.dirZ * 82;
        this.playerVy = Math.max(this.playerVy, 9.5);
        this.stamina = 100;
        this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + 20);
        this.speedFlash = 0.95;
        this.targetFov = 76;
        this.dashTimer = 0.58;
        this.spawnGroundRing(br.x, br.y + 1.0, br.z, '#38bdf8', 11, 0.55);
        this.spawnBurst(br.x, br.y + 4.5, br.z, '#e0f2fe', 16, 12);
        bleachAudio.play('shunpo');
      }
    }

    // Dynamic Hollow Rift Surge Ambush events for nonstop tension & excitement!
    if (this.phase === 'PLAYING') {
      if (this.activeRift) {
        this.activeRift.timer -= rawDt;
        this.activeRift.rig.ring.rotation.z += dt * 4.5;
        this.activeRift.rig.core.scale.set(
          0.45 + Math.sin(this.elapsed * 9) * 0.08,
          2.25 + Math.cos(this.elapsed * 7) * 0.14,
          1.35,
        );
        if (!this.activeRift.spawned && this.activeRift.timer < 3.6) {
          this.activeRift.spawned = true;
          const w = this.currentWorld;
          const waveKinds: HollowKind[] = ['adjuchas', 'cero', 'brute'];
          waveKinds.forEach((kind, idx) => {
            const ang = (idx / waveKinds.length) * Math.PI * 2;
            const hx = this.activeRift!.x + Math.cos(ang) * 7.5;
            const hz = this.activeRift!.z + Math.sin(ang) * 7.5;
            const hy = terrainHeightAt(hx, hz);
            const hm = buildHollowEnemy(kind, w.villains);
            hm.root.position.set(hx, hy, hz);
            this.entityGroup.add(hm.root);
            const maxHp = Math.round((kind === 'brute' ? 160 : 90) * (1 + w.index * 0.04));
            this.hollows.push({
              id: 9000 + Math.floor(Math.random() * 99999),
              name: kind === 'brute' ? w.villains.bruteName : kind === 'cero' ? w.villains.rangedName : w.villains.minionName,
              kind,
              isBoss: false,
              enraged: true,
              homeFriendId: 'rukia',
              x: hx,
              y: hy,
              z: hz,
              vx: 0,
              vz: 0,
              yaw: 0,
              hp: maxHp,
              maxHp,
              alive: true,
              hitFlash: 0,
              attackCooldown: 0.9,
              windup: 0,
              ceroCharge: 0,
              chargeOrb: null,
              root: hm.root,
              body: hm.body,
              leftArm: hm.leftArm,
              rightArm: hm.rightArm,
              leftLeg: hm.leftLeg,
              rightLeg: hm.rightLeg,
              auraRing: hm.auraRing,
              maskMat: hm.maskMat,
              hpBarFill: hm.hpBarFill,
              hpBarGroup: hm.hpBarGroup,
            });
          });
          this.spawnBurst(this.activeRift.x, this.activeRift.y + 4, this.activeRift.z, '#ef4444', 28, 14);
          this.spawnGroundRing(this.activeRift.x, this.activeRift.y, this.activeRift.z, '#ef4444', 14, 0.75);
          bleachAudio.play('bellGong');
        }
        if (this.activeRift.timer <= 0) {
          this.entityGroup.remove(this.activeRift.rig.group);
          this.activeRift = null;
          this.riftCooldown = 38 + Math.random() * 14;
        }
      } else {
        this.riftCooldown -= rawDt;
        const nearAlive = this.hollows.filter(
          (h) => h.alive && Math.hypot(h.x - this.playerX, h.z - this.playerZ) < 65,
        ).length;
        if (this.riftCooldown <= 0 && nearAlive < 5) {
          const ang = this.cameraYaw + Math.PI + (Math.random() - 0.5) * 0.8;
          const rx = this.playerX + Math.sin(ang) * 32;
          const rz = this.playerZ + Math.cos(ang) * 32;
          const ry = Math.max(WATER_LEVEL + 0.5, terrainHeightAt(rx, rz));
          const rig = buildHollowRiftRig();
          rig.group.position.set(rx, ry, rz);
          rig.group.lookAt(this.playerX, ry + 5, this.playerZ);
          this.entityGroup.add(rig.group);
          this.activeRift = { x: rx, y: ry, z: rz, timer: 5.5, spawned: false, rig };
          this.camShake = Math.max(this.camShake, 0.45);
          this.showToast('Garganta Rift Opening!', 'Ambush wave incoming — prepare to fight!');
          bleachAudio.play('ceroCharge');
        }
      }
    }

    // Follow-player Sun Shadow Camera + Cinematic Hero Key-Fill Light!
    this.sunLight.position.set(this.playerX + 85, this.playerY + 115, this.playerZ + 55);
    this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ);
    const fillAng = this.phase === 'TITLE' ? this.elapsed * 0.22 - 0.35 : this.cameraYaw - 0.45;
    this.heroFillLight.position.set(
      this.playerX + Math.sin(fillAng) * 4.2,
      this.playerY + 3.4,
      this.playerZ + Math.cos(fillAng) * 4.2,
    );

    // Title screen orbit showcasing Ichigo + Ally/Rival Hero + Mega-Landmark!
    if (this.phase === 'TITLE') {
      const a = this.elapsed * 0.22;
      const targetX = 0;
      const targetZ = 18;
      const targetY = terrainHeightAt(targetX, targetZ) + 2.1;
      this.camera.position.set(
        targetX + Math.sin(a) * 11.4,
        targetY + 3.2,
        targetZ + Math.cos(a) * 11.4,
      );
      this.camera.lookAt(targetX, targetY, targetZ);
      this.playerX = targetX;
      this.playerZ = targetZ;
      this.playerY = terrainHeightAt(targetX, targetZ);
      this.heroShadow.position.set(targetX, this.playerY + 0.06, targetZ);
      this.animateIchigoHero(dt, 0);
      this.stepCrossoverNpc(dt);
      return;
    }

    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      return;
    }

    this.invulnTimer = Math.max(0, this.invulnTimer - rawDt);
    this.dashCooldown = Math.max(0, this.dashCooldown - rawDt);
    this.getsugaCooldown = Math.max(0, this.getsugaCooldown - rawDt);
    this.camShake = Math.max(0, this.camShake - rawDt * 2.2);
    this.damageFlash = Math.max(0, this.damageFlash - rawDt * 2.8);
    this.speedFlash = Math.max(0, this.speedFlash - rawDt * 2.4);
    const fever = this.comboCount >= 10;
    this.reiatsu = Math.min(this.maxReiatsu, this.reiatsu + rawDt * (this.bankaiActive ? 15 : fever ? 10 : 6.2));
    this.stamina = Math.min(this.maxStamina, this.stamina + rawDt * (this.bankaiActive ? 34 : 22));

    if (this.bankaiActive) {
      this.bankaiTimeLeft -= rawDt;
      this.bankaiEmberTimer -= rawDt;
      if (this.bankaiEmberTimer <= 0) {
        this.bankaiEmberTimer = 0.08;
        this.spawnBurst(
          this.playerX + (Math.random() - 0.5) * 1.5,
          this.playerY + 0.5,
          this.playerZ + (Math.random() - 0.5) * 1.5,
          '#ef4444',
          2,
          4.5,
        );
      }
      if (this.bankaiTimeLeft <= 0) {
        this.bankaiActive = false;
        this.lastComboRank = 0;
        this.targetFov = 58;
        this.showToast('Bankai Subsided', 'Build your gauge again in battle');
      }
    }

    // Hardware Gamepad API polling (Left Stick + D-Pad + Right Stick Camera + Buttons!)
    let gpMoveX = 0;
    let gpMoveY = 0;
    let gpJump = false;
    let gpDash = false;
    let gpAttack = false;
    let gpGetsuga = false;
    let gpBankai = false;
    let gpInteract = false;
    let gpLock = false;
    const gamepads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = Array.from(gamepads).find((g) => g && g.connected) ?? null;
    if (gp) {
      this.gamepadConnected = true;
      this.gamepadName = gp.id.split('(')[0].trim().slice(0, 26) || 'Controller';
      const dead = (v: number) => (Math.abs(v) > 0.16 ? v : 0);
      gpMoveX = dead(gp.axes[0] ?? 0);
      gpMoveY = -dead(gp.axes[1] ?? 0);
      if (gp.buttons[12]?.pressed) gpMoveY = 1;
      if (gp.buttons[13]?.pressed) gpMoveY = -1;
      if (gp.buttons[14]?.pressed) gpMoveX = -1;
      if (gp.buttons[15]?.pressed) gpMoveX = 1;

      const rx = dead(gp.axes[2] ?? 0);
      const ry = dead(gp.axes[3] ?? 0);
      if (rx !== 0) {
        this.cameraYaw -= rx * 2.7 * rawDt;
        this.manualCamCooldown = 1.6;
        this.southLatchActive = false;
      }
      if (ry !== 0) this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + ry * 1.6 * rawDt, 0.14, 0.92);

      const btn = (idx: number) => Boolean(gp.buttons[idx]?.pressed);
      const edge = (idx: number) => {
        const cur = btn(idx);
        const was = Boolean(this.prevGpButtons[idx]);
        this.prevGpButtons[idx] = cur;
        return cur && !was;
      };
      gpJump = edge(0);
      gpDash = edge(1);
      gpAttack = edge(2);
      gpGetsuga = edge(3) || edge(7);
      gpLock = edge(4);
      gpInteract = edge(5);
      gpBankai = edge(6);
      if (edge(9) && this.phase !== 'PLAYING') this.startGame();
    } else {
      this.gamepadConnected = false;
      this.gamepadName = null;
    }

    const jumpTrig = (this.input.jump && !this.prevJump) || gpJump;
    const atkTrig = (this.input.attack && !this.prevAttack) || gpAttack;
    const getTrig = (this.input.getsuga && !this.prevGetsuga) || gpGetsuga;
    const bankaiTrig = (this.input.bankai && !this.prevBankai) || gpBankai;
    const dashTrig = (this.input.dash && !this.prevDash) || gpDash;
    const lockTrig = (this.input.lockOn && !this.prevLock) || gpLock;
    const intTrig = (this.input.interact && !this.prevInteract) || gpInteract;
    this.prevJump = this.input.jump;
    this.prevAttack = this.input.attack;
    this.prevGetsuga = this.input.getsuga;
    this.prevBankai = this.input.bankai;
    this.prevDash = this.input.dash;
    this.prevLock = this.input.lockOn;
    this.prevInteract = this.input.interact;

    if (this.phase === 'PLAYING') {
      if (this.input.camLeft) {
        this.cameraYaw += 2.3 * rawDt;
        this.manualCamCooldown = 1.6;
        this.southLatchActive = false;
      }
      if (this.input.camRight) {
        this.cameraYaw -= 2.3 * rawDt;
        this.manualCamCooldown = 1.6;
        this.southLatchActive = false;
      }
      if (this.grounded) {
        this.coyoteTimer = 0.14;
      } else if (this.coyoteTimer > 0) {
        this.coyoteTimer -= rawDt;
      }
      if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= rawDt;
      if (this.slashBufferTimer > 0) this.slashBufferTimer -= rawDt;

      if (this.activeDialogue) {
        if (intTrig) this.tryInteract();
        this.playerVx = THREE.MathUtils.damp(this.playerVx, 0, 14, rawDt);
        this.playerVz = THREE.MathUtils.damp(this.playerVz, 0, 14, rawDt);
      } else {
        if (lockTrig) this.toggleLockOn();
        if (jumpTrig) this.jumpBufferTimer = 0.14;
        if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
          this.performJump();
        } else if (jumpTrig && !this.grounded) {
          this.performJump();
        }
        if (dashTrig) this.performShunpo();
        if (atkTrig) this.performSlash();
        else if (this.slashBufferTimer > 0 && this.attackTimer <= 0.08) this.performSlash();
        if (getTrig) this.fireGetsuga();
        if (bankaiTrig) this.activateBankai();
        if (intTrig) this.tryInteract();

        let moveZ = gpMoveY + this.virtualStickY;
        let moveX = gpMoveX + this.virtualStickX;
        if (this.input.forward) moveZ += 1;
        if (this.input.backward) moveZ -= 1;
        if (this.input.left) moveX -= 1;
        if (this.input.right) moveX += 1;
        const moveLen = Math.hypot(moveX, moveZ);

        if (moveLen > 0.08 || atkTrig || getTrig || jumpTrig || dashTrig || intTrig) {
          this.idleSec = 0;
        } else {
          this.idleSec += rawDt;
        }

        if (this.horseWhistleCooldown > 0) this.horseWhistleCooldown -= rawDt;
        if (this.horseTrampleToastCd > 0) this.horseTrampleToastCd -= rawDt;
        const canGallop = this.isMounted && this.input.sprint && moveLen > 0.08 && this.horseStamina > 4;
        this.isGalloping = canGallop;
        if (this.isGalloping) {
          this.horseStamina = Math.max(0, this.horseStamina - rawDt * 12.5);
          this.speedFlash = Math.max(this.speedFlash, 0.24);
        } else {
          this.horseStamina = Math.min(100, this.horseStamina + rawDt * 24.0);
        }

        if (this.dashTimer > 0 && !this.isMounted) {
          this.dashTimer -= rawDt;
          this.trailTimer -= rawDt;
          if (this.trailTimer <= 0) {
            this.trailTimer = 0.04;
            this.spawnBurst(
              this.playerX,
              this.playerY + 1.1,
              this.playerZ,
              this.bankaiActive ? '#ef4444' : '#38bdf8',
              3,
              3.0,
            );
          }
        } else if (moveLen > 0.08) {
          const clampedMag = Math.min(1, moveLen);
          moveX /= moveLen;
          moveZ /= moveLen;
          // High-speed exhilarating traversal — mounted Warhorse rockets across the 10× continent!
          const sprintMult = this.isMounted
            ? this.isGalloping
              ? 1.62
              : 1.0
            : this.isSwimming
              ? this.input.sprint
                ? 1.48
                : 1.0
              : this.input.sprint
                ? 1.8
                : 1.0;
          const feverMult = fever ? 1.24 : 1.0;
          const baseSpd =
            (this.isMounted
              ? (this.bankaiActive ? 62.0 : 54.0) * (this.isInWaterNow ? 0.74 : 1.0)
              : this.isSwimming
                ? this.bankaiActive
                  ? 25.0
                  : 18.0
                : this.bankaiActive
                  ? 46.0
                  : this.isGliding
                    ? 39.0
                    : this.isInWaterNow
                      ? 23.0
                      : 32.0) *
            sprintMult *
            feverMult;
          const speed = baseSpd * clampedMag;
          const pressingBack = moveZ < -0.15;
          if (pressingBack && !this.isLocked && this.attackTimer <= 0 && this.getsugaPoseTimer <= 0) {
            if (!this.southLatchActive) {
              this.southBasisYaw = this.cameraYaw;
              this.southLatchActive = true;
            }
          } else {
            this.southLatchActive = false;
          }
          const basisYaw = this.southLatchActive ? this.southBasisYaw : this.cameraYaw;
          const fwdX = -Math.sin(basisYaw);
          const fwdZ = -Math.cos(basisYaw);
          const rightX = Math.cos(basisYaw);
          const rightZ = -Math.sin(basisYaw);
          const wx = fwdX * moveZ + rightX * moveX;
          const wz = fwdZ * moveZ + rightZ * moveX;
          const dampRate = this.isMounted ? 8.5 : 10;
          this.playerVx = THREE.MathUtils.damp(this.playerVx, wx * speed, dampRate, rawDt);
          this.playerVz = THREE.MathUtils.damp(this.playerVz, wz * speed, dampRate, rawDt);
          const targetYaw = Math.atan2(-wx, -wz);
          let diff = targetYaw - this.playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerYaw += diff * Math.min(1, rawDt * (this.isMounted ? 9.5 : 12));

          // Keep chase camera cleanly behind hero's back while moving (never leave hero running face-first toward camera!)
          if (!this.dragging && !this.isLocked) {
            if (this.manualCamCooldown > 0) this.manualCamCooldown = Math.max(0, this.manualCamCooldown - rawDt);
            let camDiff = this.playerYaw - this.cameraYaw;
            while (camDiff > Math.PI) camDiff -= Math.PI * 2;
            while (camDiff < -Math.PI) camDiff += Math.PI * 2;
            const facingCam = Math.abs(camDiff) > Math.PI * 0.56;
            if (facingCam) this.manualCamCooldown = 0;
            if (this.manualCamCooldown <= 0) {
              const chaseRate = this.southLatchActive
                ? 3.8
                : facingCam
                  ? 3.4
                  : Math.abs(moveX) > 0.12
                    ? this.isMounted
                      ? 2.5
                      : 2.0
                    : this.isMounted
                      ? 1.5
                      : 1.1;
              this.cameraYaw += camDiff * Math.min(1, rawDt * chaseRate);
            }
          }
        } else {
          this.southLatchActive = false;
          this.isGalloping = false;
          this.playerVx = THREE.MathUtils.damp(this.playerVx, 0, this.isMounted ? 9.5 : 12, rawDt);
          this.playerVz = THREE.MathUtils.damp(this.playerVz, 0, this.isMounted ? 9.5 : 12, rawDt);
        }
      }
    }

    const prevPlayerX = this.playerX;
    const prevPlayerZ = this.playerZ;
    this.playerX += this.playerVx * rawDt;
    this.playerZ += this.playerVz * rawDt;
    const distFromCenter = Math.hypot(this.playerX, this.playerZ);
    if (distFromCenter > WORLD_RADIUS - 88) {
      const k = (WORLD_RADIUS - 88) / distFromCenter;
      this.playerX *= k;
      this.playerZ *= k;
    }

    const pRad = this.isMounted ? 1.12 : 0.74;
    const col = this.resolveWorldObstacles(this.playerX, this.playerY, this.playerZ, pRad, 2.2);
    if (col.x !== this.playerX || col.z !== this.playerZ) {
      const nx = col.x - this.playerX;
      const nz = col.z - this.playerZ;
      const nLen = Math.hypot(nx, nz);
      if (nLen > 1e-4) {
        const ux = nx / nLen;
        const uz = nz / nLen;
        const into = this.playerVx * ux + this.playerVz * uz;
        if (into < 0) {
          this.playerVx -= into * ux;
          this.playerVz -= into * uz;
        }
      }
      this.playerX = col.x;
      this.playerZ = col.z;
    }
    void prevPlayerX;
    void prevPlayerZ;

    const layoutNow = getActiveWorldLayout3D();
    const rawTerrainH = terrainHeightAt(this.playerX, this.playerZ);
    const onBridge = col.floorBoostY >= WATER_LEVEL - 0.18;
    const nearBasin =
      layoutNow.waterBasins.length > 0 &&
      layoutNow.waterBasins.some((b) => Math.hypot(this.playerX - b.x, this.playerZ - b.z) < b.radius + 3.5);
    const inGrandRiver = isInGrandRiverBand(this.playerX, this.playerZ, layoutNow.grandRiver, 4.5);
    const inWaterColumn = (nearBasin || inGrandRiver) && !onBridge && rawTerrainH < WATER_LEVEL + 0.08;
    const waterDepth = inWaterColumn ? Math.max(0, WATER_LEVEL - rawTerrainH) : 0;
    const floorMin = inWaterColumn ? WATER_LEVEL - 3.0 : WATER_LEVEL - 0.5;
    const groundH = Math.max(floorMin, rawTerrainH, col.floorBoostY);

    const atWaterSurface = inWaterColumn && this.playerY <= WATER_LEVEL + 0.45;
    const deepSwimFoot = inWaterColumn && !this.isMounted && waterDepth >= 0.92 && this.playerY <= WATER_LEVEL + 0.25;
    const deepSwimMounted = inWaterColumn && this.isMounted && waterDepth >= 0.72 && this.playerY <= WATER_LEVEL + 0.45;
    this.isInWaterNow = atWaterSurface;
    if (this.wetToastCd > 0) this.wetToastCd -= rawDt;

    if (atWaterSurface && !this.wasInWater) {
      const plungeImpact = Math.min(1.6, Math.max(0.55, Math.abs(this.playerVy) / 13));
      this.isGliding = false;
      bleachAudio.play('waterSplash', 0.92 + Math.random() * 0.14);
      this.spawnBurst(
        this.playerX,
        WATER_LEVEL + 0.15,
        this.playerZ,
        '#e0f2fe',
        Math.round((this.isMounted ? 20 : 14) * plungeImpact),
        (this.isMounted ? 7.6 : 6.5) * plungeImpact,
      );
      this.spawnGroundRing(this.playerX, WATER_LEVEL + 0.04, this.playerZ, '#bae6fd', (this.isMounted ? 7.2 : 5.4) * plungeImpact, 0.55);
      if (inGrandRiver && this.wetToastCd <= 0) {
        this.wetToastCd = 11.0;
        this.showToast(
          this.isMounted ? `${layoutNow.grandRiver.name} · Warhorse Swimming!` : `${layoutNow.grandRiver.name}`,
          this.isMounted ? 'Ride straight across or press Space to leap onto the bank' : 'Swim across with WASD · Shift for faster strokes · Space to leap out',
        );
      }
    }

    if ((deepSwimFoot || deepSwimMounted) && this.playerVy < 5.5) {
      this.isSwimming = deepSwimFoot;
      this.isGliding = false;
      const waveHeave = inGrandRiver
        ? Math.sin(this.playerX * 0.16 - this.elapsed * 2.4 + this.playerZ * 0.09) * 0.16 +
          Math.sin(this.elapsed * 1.45) * 0.06
        : Math.sin(this.playerX * 0.14 + this.elapsed * 1.45) * Math.cos(this.playerZ * 0.16 - this.elapsed * 1.2) * 0.1 +
          Math.sin(this.elapsed * 1.45) * 0.06;
      const strokeBob = deepSwimMounted
        ? Math.sin(this.horseGaitPhase * 0.5) * 0.11
        : Math.sin(this.swimPhase * 0.5) * 0.11;
      const swimY = (deepSwimMounted ? WATER_LEVEL - 1.66 : WATER_LEVEL - 1.24) + waveHeave + strokeBob;
      if (this.playerY <= WATER_LEVEL + 0.45) {
        this.playerVy += (swimY - this.playerY) * 24 * rawDt;
        this.playerVy *= Math.exp(-5.4 * rawDt);
        this.playerY += this.playerVy * rawDt;
        if (Math.abs(this.playerY - swimY) < 0.95 && this.playerVy > -5) {
          this.grounded = true;
        }
      }
      if (this.playerY < groundH) {
        this.playerY = groundH;
        this.playerVy = Math.max(0, this.playerVy);
      }
    } else {
      this.isSwimming = false;
      if (!this.grounded) {
        const grav = this.isGliding && this.playerVy < 0 ? 3.8 : 29.0;
        this.playerVy -= grav * rawDt;
        if (this.isGliding && this.playerVy < -3.0) this.playerVy = -3.0;
        this.playerY += this.playerVy * rawDt;
        if (this.playerY <= groundH) {
          this.playerY = groundH;
          this.playerVy = 0;
          this.grounded = true;
          this.isGliding = false;
          this.landSquash = 0.22;
          if (!atWaterSurface) {
            bleachAudio.play('land');
            this.spawnGroundRing(this.playerX, groundH, this.playerZ, '#e2e8f0', 3.2, 0.35);
          }
        }
      } else {
        // Strictly never sink beneath rising slopes or curved bridge decks!
        if (groundH >= this.playerY) {
          this.playerY = groundH;
        } else {
          this.playerY = Math.max(groundH, THREE.MathUtils.damp(this.playerY, groundH, 16, rawDt));
        }
      }
      this.playerY = Math.max(groundH, this.playerY);
    }

    if (atWaterSurface) {
      this.wetness = 1.0;
    } else {
      if (this.wasInWater && this.wetness > 0.5) {
        bleachAudio.play('waterSplash', 1.25);
        this.spawnBurst(this.playerX, this.playerY + 0.8, this.playerZ, '#bae6fd', 9, 3.8);
        if (this.wetToastCd <= 0) {
          this.wetToastCd = 11.0;
          this.showToast('Soaked!', 'Emerging wet from the water — dripping as you dry');
        }
      }
      const dryRate = this.bankaiActive ? 1 / 5.5 : 1 / 15.0;
      this.wetness = Math.max(0, this.wetness - rawDt * dryRate);
    }
    this.wasInWater = atWaterSurface;
    this.applyWetnessToHero(this.wetness);

    const lastPt = this.playerTrail[this.playerTrail.length - 1];
    if (!lastPt || Math.hypot(this.playerX - lastPt.x, this.playerZ - lastPt.z) >= 22) {
      this.playerTrail.push({ x: this.playerX, z: this.playerZ });
      if (this.playerTrail.length > 26) this.playerTrail.shift();
    }

    const speedMag = Math.hypot(this.playerVx, this.playerVz);
    if (this.isSwimming) {
      this.swimPhase += rawDt * (speedMag > 1.2 ? (this.input.sprint ? 10.5 : 7.2) : 2.6);
      this.waterRippleTimer -= rawDt;
      if (this.waterRippleTimer <= 0) {
        this.waterRippleTimer = speedMag > 1.2 ? 0.25 : 0.52;
        this.spawnGroundRing(this.playerX, WATER_LEVEL + 0.04, this.playerZ, '#bae6fd', speedMag > 1.2 ? 4.4 : 3.1, 0.55);
        if (speedMag > 1.2) {
          this.spawnBurst(this.playerX, WATER_LEVEL + 0.06, this.playerZ, '#e0f2fe', 4, 3.6);
          bleachAudio.play('swimStroke', 0.94 + Math.random() * 0.14);
        }
      }
    } else if (atWaterSurface && speedMag > 1.0) {
      this.waterRippleTimer -= rawDt;
      if (this.waterRippleTimer <= 0) {
        this.waterRippleTimer = this.isMounted ? 0.2 : 0.24;
        this.spawnGroundRing(this.playerX, WATER_LEVEL + 0.04, this.playerZ, '#bae6fd', this.isMounted ? 5.2 : 3.4, 0.48);
        this.spawnBurst(this.playerX, WATER_LEVEL + 0.08, this.playerZ, '#e0f2fe', this.isMounted ? 5 : 3, this.isMounted ? 4.2 : 2.8);
        if (this.isMounted) {
          bleachAudio.play('swimStroke', 0.85 + Math.random() * 0.14);
        }
      }
    } else if (this.wetness > 0.08 && !atWaterSurface) {
      this.waterDripTimer -= rawDt;
      if (this.waterDripTimer <= 0) {
        this.waterDripTimer = 0.11 + (1 - this.wetness) * 0.24;
        this.spawnWaterDrip(this.playerX, this.playerY + 0.75 + (this.isMounted ? 1.1 : 0), this.playerZ, '#bae6fd', this.wetness > 0.55 ? 2 : 1);
      }
      if (this.wetness > 0.25 && speedMag > 1.2 && this.grounded) {
        this.wetStepTimer -= rawDt;
        if (this.wetStepTimer <= 0) {
          this.wetStepTimer = 0.26;
          this.spawnGroundRing(this.playerX, groundH + 0.02, this.playerZ, '#7dd3fc', 1.75, 0.36);
        }
      }
    }

    this.heroShadow.position.set(this.playerX, (this.isSwimming || deepSwimMounted ? WATER_LEVEL : groundH) + 0.08, this.playerZ);
    const altScale = this.isSwimming || deepSwimMounted ? 0.72 : THREE.MathUtils.clamp(1 - (this.playerY - groundH) * 0.06, 0.45, 1.0);
    this.heroShadow.scale.setScalar(altScale);

    if (this.worldIntroTimer > 0) this.worldIntroTimer = Math.max(0, this.worldIntroTimer - rawDt);

    // Smoothly raise/lower rider into the saddle & animate articulated Warhorse!
    this.horseSaddleLift = THREE.MathUtils.damp(this.horseSaddleLift, this.isMounted ? (deepSwimMounted ? 1.18 : 1.32) : 0, 14, rawDt);
    if (this.horseRig) {
      const hr = this.horseRig;
      let horseInWater = deepSwimMounted;
      if (this.isMounted) {
        this.horseX = this.playerX;
        this.horseZ = this.playerZ;
        this.horseY = this.playerY;
        this.horseYaw = this.playerYaw;
      } else {
        const hRawY = terrainHeightAt(this.horseX, this.horseZ);
        const hInRiver = isInGrandRiverBand(this.horseX, this.horseZ, layoutNow.grandRiver, 4.5);
        const hInBasin =
          layoutNow.waterBasins.length > 0 &&
          layoutNow.waterBasins.some((b) => Math.hypot(this.horseX - b.x, this.horseZ - b.z) < b.radius + 3.5);
        horseInWater = (hInRiver || hInBasin) && hRawY < WATER_LEVEL - 0.55;
        const hWaveHeave = horseInWater
          ? (hInRiver
              ? Math.sin(this.horseX * 0.16 - this.elapsed * 2.4 + this.horseZ * 0.09) * 0.16
              : Math.sin(this.horseX * 0.14 + this.elapsed * 1.45) * Math.cos(this.horseZ * 0.16 - this.elapsed * 1.2) * 0.1) +
            Math.sin(this.elapsed * 1.45) * 0.06
          : 0;
        this.horseY = horseInWater
          ? WATER_LEVEL - 1.66 + hWaveHeave + Math.sin(this.horseGaitPhase * 0.5) * 0.09
          : Math.max(WATER_LEVEL - 1.65, hRawY);
      }
      hr.root.position.set(this.horseX, this.horseY, this.horseZ);
      hr.root.rotation.y = this.horseYaw;

      const moving = this.isMounted && speedMag > 1.2;
      const horseSwimming = horseInWater;
      const gSpeed = horseSwimming ? (moving ? 11.4 : 5.4) : this.isGalloping ? 19.5 : 12.0;
      if (moving || horseSwimming) {
        this.horseGaitPhase += rawDt * gSpeed;
        const p = this.horseGaitPhase;
        const amp = horseSwimming ? (moving ? 0.78 : 0.48) : this.isGalloping ? 0.78 : 0.48;
        // Authentic 4-beat diagonal/gallop/equine swimming paddle cycle
        hr.legFL.rotation.x = Math.sin(p) * amp;
        hr.legFR.rotation.x = Math.sin(p + (horseSwimming ? Math.PI : this.isGalloping ? 0.85 : Math.PI)) * amp;
        hr.legBL.rotation.x = Math.sin(p + Math.PI) * amp;
        hr.legBR.rotation.x = Math.sin(p + (horseSwimming ? 0 : this.isGalloping ? Math.PI + 0.85 : 0)) * amp;
        hr.lowerFL.rotation.x = -Math.max(0, Math.cos(p)) * (horseSwimming ? 0.85 : this.isGalloping ? 0.72 : 0.44);
        hr.lowerFR.rotation.x = -Math.max(0, Math.cos(p + (horseSwimming ? Math.PI : this.isGalloping ? 0.85 : Math.PI))) * (horseSwimming ? 0.85 : this.isGalloping ? 0.72 : 0.44);
        hr.lowerBL.rotation.x = Math.max(0, Math.cos(p + Math.PI)) * (horseSwimming ? 0.62 : 0.36);
        hr.lowerBR.rotation.x = Math.max(0, Math.cos(p + (horseSwimming ? 0 : Math.PI + 0.85))) * (horseSwimming ? 0.62 : 0.36);
        hr.bodyGroup.position.y = 1.54 + (horseSwimming ? Math.sin(p * 0.5) * 0.08 : Math.abs(Math.sin(p)) * (this.isGalloping ? 0.14 : 0.065));
        hr.bodyGroup.rotation.x = horseSwimming ? -0.11 + Math.sin(p) * 0.05 : Math.sin(p) * (this.isGalloping ? 0.075 : 0.028);
        hr.bodyGroup.rotation.z = THREE.MathUtils.damp(hr.bodyGroup.rotation.z, horseSwimming ? Math.sin(p * 0.5) * 0.04 : 0, 10, rawDt);
        // Proudly lifted neck & muzzle clearing water waves when horse swims!
        hr.neckPivot.rotation.x = (horseSwimming ? 0.24 : -0.05) + Math.sin(p) * (horseSwimming ? 0.08 : this.isGalloping ? 0.12 : 0.055);
        hr.neckPivot.rotation.y = THREE.MathUtils.damp(hr.neckPivot.rotation.y, 0, 10, rawDt);
        hr.headGroup.rotation.x = THREE.MathUtils.damp(hr.headGroup.rotation.x, horseSwimming ? -0.34 : -0.74, 10, rawDt);
        hr.headGroup.rotation.y = THREE.MathUtils.damp(hr.headGroup.rotation.y, 0, 10, rawDt);
        hr.earL.rotation.x = THREE.MathUtils.damp(hr.earL.rotation.x, -0.18, 10, rawDt);
        hr.earR.rotation.x = THREE.MathUtils.damp(hr.earR.rotation.x, -0.18, 10, rawDt);
        // Floating tail trailing on water surface behind the swimming Warhorse
        hr.tailPivot.rotation.x = -0.18 - (horseSwimming ? 0.52 : this.isGalloping ? 0.42 : 0.18) + Math.sin(p * 1.1) * 0.14;
        hr.tailPivot.rotation.z = Math.sin(p * 0.55) * 0.09;

        if (this.grounded && !atWaterSurface && !horseInWater && moving) {
          this.horseHoofTimer -= rawDt;
          if (this.horseHoofTimer <= 0) {
            this.horseHoofTimer = this.isGalloping ? 0.19 : 0.31;
            bleachAudio.play('hoofbeat');
            this.spawnBurst(this.horseX, this.horseY + 0.15, this.horseZ, this.isGalloping ? '#fde68a' : '#d6d3d1', this.isGalloping ? 4 : 2, this.isGalloping ? 5.2 : 2.8);
          }
        } else if (horseInWater && moving) {
          this.horseHoofTimer -= rawDt;
          if (this.horseHoofTimer <= 0) {
            this.horseHoofTimer = 0.16;
            const fwdX = -Math.sin(this.horseYaw);
            const fwdZ = -Math.cos(this.horseYaw);
            this.spawnBurst(this.horseX + fwdX * 1.1, WATER_LEVEL + 0.08, this.horseZ + fwdZ * 1.1, '#e0f2fe', 4, 4.4);
          }
        }
      } else {
        const t = this.elapsed;
        // Occasional gentle front-right hoof paw every ~5.6 seconds
        const pawCycle = t % 5.6;
        const pawActive = pawCycle > 4.2 && pawCycle < 5.1;
        const pawPhase = pawActive ? Math.sin(((pawCycle - 4.2) / 0.9) * Math.PI * 2) : 0;
        const pawLift = pawActive ? Math.max(0, Math.sin(((pawCycle - 4.2) / 0.9) * Math.PI)) : 0;

        // Gentle occasional head dip toward the ground
        const grazeCycle = Math.max(0, Math.sin(t * 0.38 - 0.8));
        const grazeDip = grazeCycle * grazeCycle;

        // Occasional brisk tail fly-swish pulse
        const swishBurst = Math.max(0, Math.sin(t * 0.55)) ** 6;

        // Subtle independent alert ear flicks
        const flickL = Math.max(0, Math.sin(t * 1.7 + 0.4)) ** 18;
        const flickR = Math.max(0, Math.sin(t * 1.3 + 2.6)) ** 18;

        hr.legFL.rotation.x = THREE.MathUtils.damp(hr.legFL.rotation.x, Math.sin(t * 0.72) * 0.03, 8, rawDt);
        hr.legFR.rotation.x = THREE.MathUtils.damp(hr.legFR.rotation.x, pawLift * 0.34 + pawPhase * 0.14, 12, rawDt);
        hr.legBL.rotation.x = THREE.MathUtils.damp(hr.legBL.rotation.x, -Math.sin(t * 0.72) * 0.025, 8, rawDt);
        hr.legBR.rotation.x = THREE.MathUtils.damp(hr.legBR.rotation.x, Math.sin(t * 0.72) * 0.025, 8, rawDt);
        hr.lowerFL.rotation.x = THREE.MathUtils.damp(hr.lowerFL.rotation.x, 0, 10, rawDt);
        hr.lowerFR.rotation.x = THREE.MathUtils.damp(hr.lowerFR.rotation.x, -pawLift * 0.52, 12, rawDt);
        hr.lowerBL.rotation.x = THREE.MathUtils.damp(hr.lowerBL.rotation.x, 0, 10, rawDt);
        hr.lowerBR.rotation.x = THREE.MathUtils.damp(hr.lowerBR.rotation.x, 0, 10, rawDt);

        hr.bodyGroup.position.y = 1.54 + Math.sin(t * 2.1) * 0.022;
        hr.bodyGroup.rotation.x = Math.sin(t * 1.05) * 0.015;
        hr.bodyGroup.rotation.z = Math.sin(t * 0.72) * 0.024;

        // Smooth curious head & neck movement (look left/right + gentle nods)
        hr.neckPivot.rotation.x = -0.02 + Math.sin(t * 1.1) * 0.065 - grazeDip * 0.28;
        hr.neckPivot.rotation.y = Math.sin(t * 0.62) * 0.13;
        hr.headGroup.rotation.x = -0.74 + Math.sin(t * 1.35 + 0.4) * 0.09 + grazeDip * 0.14;
        hr.headGroup.rotation.y = Math.sin(t * 0.62 + 0.55) * 0.26;
        hr.earL.rotation.x = -0.06 - flickL * 0.48 + Math.sin(t * 1.9) * 0.04;
        hr.earR.rotation.x = -0.06 - flickR * 0.48 - Math.sin(t * 1.6) * 0.04;

        hr.tailPivot.rotation.x = -0.09 + Math.sin(t * 2.2) * 0.09 - swishBurst * 0.18;
        hr.tailPivot.rotation.z = Math.sin(t * 1.4) * 0.09 + Math.sin(t * 9.5) * 0.26 * swishBurst;
      }

      const grMat = hr.gallopRing.material as THREE.MeshBasicMaterial;
      grMat.opacity = THREE.MathUtils.damp(grMat.opacity, this.isGalloping && moving ? 0.42 : 0, 8, rawDt);
      hr.gallopRing.scale.setScalar(1 + Math.sin(this.elapsed * 14) * 0.08);

      // Mounted Warhorse acts as a lethal charging weapon — colliding with any enemy instantly kills it!
      if (this.isMounted && (speedMag > 0.8 || this.isGalloping)) {
        const fwdX = -Math.sin(this.horseYaw);
        const fwdZ = -Math.cos(this.horseYaw);
        const chestX = this.horseX + fwdX * 1.05;
        const chestZ = this.horseZ + fwdZ * 1.05;
        const hitPad = this.isGalloping ? 0.85 : 0.35;
        for (const h of this.hollows) {
          if (!h.alive) continue;
          if (Math.abs(h.y - this.horseY) > 3.8) continue;
          const baseRad = (h.isBoss ? 3.9 : h.kind === 'brute' ? 3.1 : 2.75) + hitPad;
          const dBody = Math.hypot(h.x - this.horseX, h.z - this.horseZ);
          const dChest = Math.hypot(h.x - chestX, h.z - chestZ);
          if (dBody < baseRad || dChest < baseRad) {
            this.damageHollow(h, Math.max(h.maxHp * 4, 9999), true);
            this.spawnGroundRing(h.x, h.y, h.z, '#facc15', h.isBoss ? 14 : 7.0, 0.52);
            this.spawnBurst(h.x, h.y + 1.6, h.z, '#fde047', h.isBoss ? 30 : 18, 12.5);
            this.camShake = Math.max(this.camShake, h.isBoss ? 0.65 : 0.42);
            this.hitStop = 0.048;
            if (this.horseTrampleToastCd <= 0) {
              this.horseTrampleToastCd = 1.1;
              this.showToast(
                h.isBoss ? 'BOSS TRAMPLED!' : 'WARHORSE TRAMPLE!',
                `${h.name} crushed instantly by your Warhorse!`,
              );
            }
          }
        }
      }
    }

    this.animateIchigoHero(dt, speedMag);
    if (this.playingAsHero && this.playableCompanionRig) {
      const pr = this.playableCompanionRig;
      pr.root.visible = true;
      this.hero.root.visible = false;
      const saddleBob = this.isMounted && speedMag > 1.2 ? Math.abs(Math.sin(this.horseGaitPhase)) * 0.14 : 0;
      pr.root.position.set(this.playerX, this.playerY + this.horseSaddleLift + saddleBob, this.playerZ);
      pr.root.rotation.y = this.playerYaw;
      pr.root.rotation.x = this.isSwimming ? -0.95 : 0;
      pr.auraRing.rotation.z += dt * (this.bankaiActive ? 5.2 : 2.5);
      pr.energyMat.emissiveIntensity = this.bankaiActive ? 2.4 : 0.9;
      if (this.isSwimming) {
        const st = this.swimPhase;
        pr.leftLeg.rotation.x = Math.sin(st * 2) * 0.45 + 0.2;
        pr.rightLeg.rotation.x = -Math.sin(st * 2) * 0.45 + 0.2;
        pr.leftArm.rotation.x = Math.sin(st) * 1.3 - 0.5;
        pr.rightArm.rotation.x = this.attackTimer > 0 ? -1.85 + Math.sin(this.attackTimer * 22) * 0.65 : Math.sin(st + Math.PI) * 1.3 - 0.5;
      } else {
        const g = Math.sin(this.gaitPhase * 1.15);
        pr.leftLeg.rotation.x = this.isMounted ? -0.95 : speedMag > 0.6 ? g * 0.62 : 0;
        pr.rightLeg.rotation.x = this.isMounted ? -0.95 : speedMag > 0.6 ? -g * 0.62 : 0;
        pr.leftArm.rotation.x = this.isMounted ? -0.42 : speedMag > 0.6 ? -g * 0.48 : 0;
        pr.rightArm.rotation.x = this.attackTimer > 0 ? -1.85 + Math.sin(this.attackTimer * 22) * 0.65 : speedMag > 0.6 ? g * 0.45 : 0;
      }
      if (pr.cape) pr.cape.rotation.x = 0.25 + (speedMag > 0.6 ? 0.45 : 0) + Math.sin(this.elapsed * 5) * 0.1;
    }
    this.stepCrossoverNpc(dt);
    this.stepStretchyArms(dt);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= rawDt;
      if (this.comboResetTimer <= 0) this.comboCount = 0;
    }

    // Update Getsuga Tensho waves
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i];
      wv.life -= dt;
      wv.x += wv.vx * dt;
      wv.z += wv.vz * dt;
      const wvFloor = Math.max(
        terrainHeightAt(wv.x, wv.z),
        this.getBridgeSurfaceAndCollision(wv.x, wv.y, wv.z, 0.2, 0.2).floorBoostY,
      );
      wv.mesh.position.set(wv.x, Math.max(wv.y, wvFloor + 1.5), wv.z);
      wv.mesh.scale.setScalar(1 + (1.65 - wv.life) * 0.65);

      if (
        this.currentWorld.hero.role === 'rival' &&
        this.crossoverNpc?.alive &&
        !wv.hitIds.has(-999) &&
        Math.hypot(this.crossoverNpc.x - wv.x, this.crossoverNpc.z - wv.z) < 5.4
      ) {
        wv.hitIds.add(-999);
        this.damageRival(78, true);
      }
      for (const h of this.hollows) {
        if (!h.alive || wv.hitIds.has(h.id)) continue;
        if (Math.hypot(h.x - wv.x, h.z - wv.z) < 5.5) {
          wv.hitIds.add(h.id);
          this.damageHollow(h, 78, true);
        }
      }
      for (const fr of this.friends) {
        if (fr.rescued || wv.hitIds.has(-200 - this.friends.indexOf(fr))) continue;
        if (Math.hypot(fr.x - wv.x, fr.z - wv.z) < 5.4) {
          wv.hitIds.add(-200 - this.friends.indexOf(fr));
          this.damageCage(fr, 48);
        }
      }
      for (const rp of this.runePillars) {
        if (!rp.lit && Math.hypot(rp.x - wv.x, rp.z - wv.z) < 5.2) {
          this.lightPillar(rp);
        }
      }
      if (wv.life <= 0) {
        this.entityGroup.remove(wv.mesh);
        this.waves.splice(i, 1);
      }
    }

    // Update Allied & Enemy Energy Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let hit = false;
      const pGround = Math.max(WATER_LEVEL - 0.3, terrainHeightAt(p.x, p.z) + 0.15);
      if (this.hitsSolidObstacle(p.x, p.y, p.z, 0.38) || p.y <= pGround) {
        this.spawnBurst(p.x, Math.max(p.y, pGround), p.z, p.color, 8, 5.5);
        hit = true;
      } else if (p.fromAlly) {
        for (const h of this.hollows) {
          if (!h.alive) continue;
          if (Math.hypot(h.x - p.x, h.z - p.z) < (h.isBoss ? 4.2 : 2.6)) {
            this.damageHollow(h, p.damage, false);
            hit = true;
            break;
          }
        }
      } else if (this.phase === 'PLAYING') {
        if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 2.0 && Math.abs(p.y - (this.playerY + 1.3)) < 2.2) {
          if (this.invulnTimer <= 0) {
            this.hp = Math.max(0, this.hp - p.damage);
            this.invulnTimer = 0.65;
            this.damageFlash = 0.85;
            this.camShake = Math.max(this.camShake, 0.44);
            bleachAudio.play('hurt');
            this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, p.color, 14, 7.5);
            if (this.hp <= 0) {
              this.phase = 'DEFEATED';
              this.showToast('Fallen in Battle', 'Rise again to rescue your friends');
            }
          }
          hit = true;
        }
      }
      if (hit || p.life <= 0) {
        this.entityGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update Villain AI (with Phase 2 enraged Boss multi-orb spreads!)
    let enemyNear = this.currentWorld.hero.role === 'rival' && Boolean(this.crossoverNpc?.alive) &&
      Math.hypot((this.crossoverNpc?.x ?? 0) - this.playerX, (this.crossoverNpc?.z ?? 0) - this.playerZ) < 38;

    for (const h of this.hollows) {
      if (!h.alive) continue;
      if (h.hitFlash > 0) {
        h.hitFlash -= rawDt;
        if (h.hitFlash > 0) {
          h.maskMat.emissive.set('#ffffff');
          h.maskMat.emissiveIntensity = 1.4;
        } else {
          h.maskMat.emissive.set(h.baseEmissiveColor ?? '#000000');
          h.maskMat.emissiveIntensity = h.baseEmissiveIntensity ?? 0;
        }
      }
      h.attackCooldown = Math.max(0, h.attackCooldown - dt);
      const dx = this.playerX - h.x;
      const dz = this.playerZ - h.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 34) enemyNear = true;

      if (dist < 44 && this.phase === 'PLAYING') {
        h.yaw = Math.atan2(-dx, -dz);

        if (h.kind === 'cero') {
          if (h.ceroCharge > 0) {
            h.ceroCharge -= dt;
            if (h.chargeOrb) {
              h.chargeOrb.position.set(h.x, h.y + 2.4, h.z);
              const pulse = 0.55 + (0.6 - Math.max(0, h.ceroCharge)) * 1.5;
              h.chargeOrb.scale.setScalar(pulse);
            }
            if (h.ceroCharge <= 0) {
              if (h.chargeOrb) {
                this.entityGroup.remove(h.chargeOrb);
                h.chargeOrb = null;
              }
              const len = dist || 1;
              this.spawnEnergyProjectile(
                h.x,
                h.y + 2.0,
                h.z,
                (dx / len) * 25,
                ((this.playerY + 1.2) - (h.y + 2.0)) * 0.65,
                (dz / len) * 25,
                this.currentWorld.villains.eyeColor,
                false,
                14,
                2.4,
              );
            }
          } else {
            if (dist > 20) {
              h.x += (dx / dist) * 5.8 * dt;
              h.z += (dz / dist) * 5.8 * dt;
            } else if (dist < 10) {
              h.x -= (dx / dist) * 4.8 * dt;
              h.z -= (dz / dist) * 4.8 * dt;
            }
            if (h.attackCooldown <= 0 && dist < 34) {
              h.attackCooldown = 2.9;
              h.ceroCharge = 0.6;
              h.windup = 0.6;
              const orb = new THREE.Mesh(this.chargeOrbGeo, this.chargeOrbMat);
              orb.position.set(h.x, h.y + 2.4, h.z);
              this.entityGroup.add(orb);
              h.chargeOrb = orb;
              bleachAudio.play('ceroCharge');
            }
          }
        } else {
          // Commander Rally Aura: nearby minions fight faster & stronger while their Bleach leader stands!
          const rallied =
            h.id !== -777 &&
            Boolean(this.commanderState?.alive) &&
            Math.hypot(h.x - this.commanderState!.x, h.z - this.commanderState!.z) < 130;
          if (h.chillTimer && h.chillTimer > 0) h.chillTimer = Math.max(0, h.chillTimer - dt);
          const chillMult = h.chillTimer && h.chillTimer > 0 ? 0.45 : 1.0;
          const baseSpeed = h.id === -777 ? 8.2 : h.isBoss ? 6.2 : h.kind === 'brute' ? 5.2 : 7.2;
          const speed = baseSpeed * (h.enraged ? 1.32 : 1.0) * (rallied ? 1.24 : 1.0) * chillMult;
          if (dist > (h.isBoss ? 5.0 : h.kind === 'brute' ? 3.4 : 2.8)) {
            h.x += (dx / dist) * speed * dt;
            h.z += (dz / dist) * speed * dt;
          } else if (h.attackCooldown <= 0) {
            h.attackCooldown = h.isBoss ? (h.enraged ? 1.1 : 1.45) : h.kind === 'brute' ? 2.0 : 1.8;
            h.windup = 0.35;
            if (this.invulnTimer <= 0) {
              const dmg = h.isBoss ? (h.enraged ? 28 : 22) : h.kind === 'brute' ? 18 : 12;
              this.hp = Math.max(0, this.hp - dmg);
              this.invulnTimer = 0.65;
              this.damageFlash = 0.9;
              this.camShake = Math.max(this.camShake, 0.45);
              bleachAudio.play('hurt');
              this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, '#ef4444', 10, 6);
              if (this.hp <= 0) {
                this.phase = 'DEFEATED';
                this.showToast('Fallen in Battle', 'Rise again to rescue your friends');
              }
            }
          }
          // Bleach Villain Commander casts their authentic anime signature attacks!
          if (h.id === -777) {
            this.commanderBlastCd -= dt;
            if (this.commanderAuraRing) this.commanderAuraRing.rotation.z += dt * (h.enraged ? 5.4 : 2.6);
            if (this.commanderBlastCd <= 0 && dist > 6.5 && dist < 58) {
              this.commanderBlastCd = h.enraged ? 2.1 : 3.2;
              const shots = h.enraged ? 3 : 1;
              const baseAng = Math.atan2(dz, dx);
              for (let k = 0; k < shots; k++) {
                const spread = shots === 1 ? 0 : (k - 1) * 0.24;
                const a = baseAng + spread;
                this.spawnEnergyProjectile(
                  h.x,
                  h.y + 3.0,
                  h.z,
                  Math.cos(a) * 28,
                  ((this.playerY + 1.2) - (h.y + 3.0)) * 0.55,
                  Math.sin(a) * 28,
                  this.commanderSpec.energyColor,
                  false,
                  h.enraged ? 18 : 14,
                  2.6,
                );
              }
              this.spawnGroundRing(h.x, h.y, h.z, this.commanderSpec.energyColor, 10, 0.48);
              bleachAudio.play('ceroCharge');
            }
          } else if (h.isBoss && h.enraged && dist > 11 && h.attackCooldown <= 0) {
            // Enraged Boss ranged crimson spread!
            h.attackCooldown = 2.4;
            const baseAng = Math.atan2(dz, dx);
            for (let k = -1; k <= 1; k++) {
              const a = baseAng + k * 0.25;
              this.spawnEnergyProjectile(
                h.x,
                h.y + 3.0,
                h.z,
                Math.cos(a) * 24,
                ((this.playerY + 1.2) - (h.y + 3.0)) * 0.5,
                Math.sin(a) * 24,
                '#ef4444',
                false,
                16,
                2.5,
              );
            }
          }
        }
      }

      const prevX = h.root.position.x;
      const prevZ = h.root.position.z;
      h.x += h.vx * dt;
      h.z += h.vz * dt;
      h.vx = THREE.MathUtils.damp(h.vx, 0, 8, dt);
      h.vz = THREE.MathUtils.damp(h.vz, 0, 8, dt);
      const hRad = h.kind === 'boss' ? 1.35 : h.kind === 'brute' ? 1.08 : 0.82;
      const hCol = this.resolveWorldObstacles(h.x, h.y + (h.kind === 'cero' ? 0.6 : 0), h.z, hRad, 2.6);
      h.x = hCol.x;
      h.z = hCol.z;
      h.y = Math.max(terrainHeightAt(h.x, h.z), hCol.floorBoostY);
      const isStriding = Math.hypot(h.x - prevX, h.z - prevZ) > 0.008;
      const bobY =
        h.kind === 'cero'
          ? 0.2 + Math.sin(this.elapsed * 3.5 + h.id) * 0.16
          : isStriding
            ? Math.abs(Math.sin(this.elapsed * 8.5 + h.id)) * 0.07
            : 0;
      h.root.position.set(h.x, h.y + bobY, h.z);
      h.root.rotation.y = h.yaw;
      const armSwing = h.windup > 0 ? -1.45 : Math.sin(this.elapsed * (isStriding ? 8.5 : 4.2) + h.id) * 0.38;
      h.windup = Math.max(0, h.windup - dt);
      h.leftArm.rotation.x = armSwing;
      h.rightArm.rotation.x = -armSwing;
      if (h.leftLeg && h.rightLeg) {
        const legSwing = isStriding ? Math.sin(this.elapsed * 8.5 + h.id) * 0.56 : 0;
        h.leftLeg.rotation.x = legSwing;
        h.rightLeg.rotation.x = -legSwing;
      }
      if (h.cape) {
        h.cape.rotation.x = 0.22 + (isStriding ? 0.36 : 0.04) + Math.sin(this.elapsed * 4.5 + h.id) * 0.08;
      }
      if (h.auraRing && h.id !== -777) {
        h.auraRing.rotation.z += dt * (h.isBoss ? 2.4 : 1.6);
      }

      if (h.hpBarGroup.visible) {
        h.hpBarGroup.lookAt(this.camera.position);
      }
    }

    if (this.phase === 'PLAYING' && enemyNear !== this.inCombat) {
      this.inCombat = enemyNear;
      bleachAudio.setCombatMode(enemyNear);
    }

    // Update ground rings & burst particles
    for (let i = this.groundRings.length - 1; i >= 0; i--) {
      const r = this.groundRings[i];
      r.life -= rawDt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(0.35 + t * r.maxScale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      if (r.life <= 0) {
        this.entityGroup.remove(r.mesh);
        (r.mesh.material as THREE.MeshBasicMaterial).dispose();
        this.groundRings.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= rawDt;
      p.mesh.position.x += p.vx * rawDt;
      p.mesh.position.y += p.vy * rawDt;
      p.mesh.position.z += p.vz * rawDt;
      p.vy -= 14 * rawDt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
      if (p.life <= 0) {
        this.entityGroup.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Smooth Zelda-style orbit camera with Lock-On (supports Rival NPC & Boss!)
    if (this.isLocked && this.lockTargetId !== null) {
      let tx = 0;
      let tz = 0;
      let valid = false;
      if (this.lockTargetId === -999 && this.crossoverNpc?.alive) {
        tx = this.crossoverNpc.x;
        tz = this.crossoverNpc.z;
        valid = true;
      } else {
        const tgt = this.hollows.find((h) => h.id === this.lockTargetId && h.alive);
        if (tgt) {
          tx = tgt.x;
          tz = tgt.z;
          valid = true;
        }
      }
      if (!valid) {
        this.isLocked = false;
        this.lockTargetId = null;
      } else {
        const yawToTarget = Math.atan2(-(tx - this.playerX), -(tz - this.playerZ));
        let diff = yawToTarget - this.cameraYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.cameraYaw += diff * Math.min(1, rawDt * 6.5);
      }
    }

    const slowMoZoom = this.slowMoTimer > 0 ? 0.78 : 1.0;
    const mountZoom = this.isMounted ? (this.isGalloping ? 1.32 : 1.18) : 1.0;
    const activeDist = this.cameraDist * slowMoZoom * mountZoom;
    const horiz = Math.cos(this.cameraPitch) * activeDist;
    const vert = Math.sin(this.cameraPitch) * activeDist;
    const desiredX = this.playerX + Math.sin(this.cameraYaw) * horiz;
    const desiredZ = this.playerZ + Math.cos(this.cameraYaw) * horiz;
    const camBridge = this.getBridgeSurfaceAndCollision(desiredX, this.playerY + 4.5, desiredZ, 0.4, 0.4);
    const minCamY = Math.max(terrainHeightAt(desiredX, desiredZ), camBridge.floorBoostY) + 2.2;
    const desiredY = Math.max(minCamY, this.playerY + 2.4 + vert);

    _tmpVec.set(desiredX, desiredY, desiredZ);
    _tmpVec2.set(this.playerX, this.playerY + 2.2 + (this.isMounted ? 1.0 : 0), this.playerZ);

    this.curCamPos.x = THREE.MathUtils.damp(this.curCamPos.x, _tmpVec.x, 9, rawDt);
    this.curCamPos.y = THREE.MathUtils.damp(this.curCamPos.y, _tmpVec.y, 9, rawDt);
    this.curCamPos.z = THREE.MathUtils.damp(this.curCamPos.z, _tmpVec.z, 9, rawDt);
    this.curCamTarget.x = THREE.MathUtils.damp(this.curCamTarget.x, _tmpVec2.x, 12, rawDt);
    this.curCamTarget.y = THREE.MathUtils.damp(this.curCamTarget.y, _tmpVec2.y, 12, rawDt);
    this.curCamTarget.z = THREE.MathUtils.damp(this.curCamTarget.z, _tmpVec2.z, 12, rawDt);

    const baseFov =
      this.slowMoTimer > 0
        ? 50
        : this.isGalloping
          ? 70
          : this.isMounted && speedMag > 16
            ? 64
            : this.bankaiActive
              ? 64
              : this.input.sprint && speedMag > 16
                ? 63
                : 58;
    this.targetFov = THREE.MathUtils.damp(this.targetFov, baseFov, 5.5, rawDt);
    if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 8, rawDt);
      this.camera.updateProjectionMatrix();
    }

    const sx = (Math.random() - 0.5) * this.camShake;
    const sy = (Math.random() - 0.5) * this.camShake;
    this.camera.position.set(this.curCamPos.x + sx, this.curCamPos.y + sy, this.curCamPos.z);
    this.camera.lookAt(this.curCamTarget);
  }

  private emitHud() {
    const w = this.currentWorld;
    const region = getRegionAt(this.playerX, this.playerZ, w);

    let promptText: string | null = null;
    if (!this.activeDialogue) {
      if (!this.isMounted && this.horseRig && Math.hypot(this.horseX - this.playerX, this.horseZ - this.playerZ) < 6.5) {
        promptText = 'Press B to Mount Warhorse (Hold Shift to Gallop)';
      }
      for (const inf of this.informants) {
        if (Math.hypot(inf.x - this.playerX, inf.z - this.playerZ) < 8.2) {
          promptText = `Press F to Talk — ${inf.name} (${inf.title})`;
          break;
        }
      }
    }
    if (!promptText && Math.hypot(this.portalPos.x - this.playerX, this.portalPos.z - this.playerZ) < 10.5) {
      promptText = `Press F to enter Senkaimon Portal → World ${((this.currentWorldIndex + 1) % ANIME_WORLDS_3D.length) + 1}`;
    } else if (!promptText) {
      for (const rp of this.runePillars) {
        if (!rp.lit && Math.hypot(rp.x - this.playerX, rp.z - this.playerZ) < 6.5) {
          promptText = 'Press F or Slash to activate Rune Seal Pillar';
          break;
        }
      }
    }
    if (!promptText) {
      for (const s of this.secrets) {
        if (!s.found && Math.hypot(s.x - this.playerX, s.z - this.playerZ) < 6.8) {
          promptText = `Press F to claim ${s.name}`;
          break;
        }
      }
    }
    if (!promptText) {
      for (const f of this.friends) {
        if (!f.rescued && Math.hypot(f.x - this.playerX, f.z - this.playerZ) < 8.5) {
          const spec = FRIEND_SPECS.find((s) => s.id === f.id)!;
          promptText = `Press F to rescue ${spec.name}`;
          break;
        }
      }
    }

    let lockTargetName: string | null = null;
    let lockTargetHpPct = 0;
    if (this.isLocked && this.lockTargetId !== null) {
      if (this.lockTargetId === -999 && this.crossoverNpc?.alive) {
        lockTargetName = `${w.hero.name} (Rival)`;
        lockTargetHpPct = Math.max(0, this.crossoverNpc.hp / this.crossoverNpc.maxHp);
      } else {
        const lh = this.hollows.find((h) => h.id === this.lockTargetId && h.alive);
        if (lh) {
          lockTargetName = lh.name;
          lockTargetHpPct = Math.max(0, lh.hp / lh.maxHp);
        }
      }
    }

    const minimapEntities: BleachMinimapEntity[] = [];
    minimapEntities.push({
      x: this.portalPos.x,
      z: this.portalPos.z,
      kind: 'portal',
      color: '#c084fc',
      label: 'P',
    });
    if (this.crossoverNpc?.alive) {
      minimapEntities.push({
        x: this.crossoverNpc.x,
        z: this.crossoverNpc.z,
        kind: w.hero.role === 'ally' ? 'hero_ally' : 'hero_rival',
        color: w.hero.role === 'ally' ? '#22c55e' : '#ef4444',
        label: w.hero.role === 'ally' ? 'A' : 'R',
      });
    }
    for (const orb of this.orbs) {
      if (orb.collected) continue;
      minimapEntities.push({ x: orb.x, z: orb.z, kind: 'orb', color: '#fde047' });
    }
    for (const rp of this.runePillars) {
      if (rp.lit) continue;
      minimapEntities.push({ x: rp.x, z: rp.z, kind: 'puzzle', color: rp.color });
    }
    for (const s of this.secrets) {
      if (s.found) continue;
      minimapEntities.push({
        x: s.x,
        z: s.z,
        kind: s.kind === 'shrine' ? 'puzzle' : 'chest',
        color: s.kind === 'shrine' ? '#22d3ee' : '#facc15',
        label: s.kind === 'shrine' ? 'S' : 'T',
      });
    }
    if (this.activeRift) {
      minimapEntities.push({
        x: this.activeRift.x,
        z: this.activeRift.z,
        kind: 'surge',
        color: '#ef4444',
        label: '!',
      });
    }
    for (const f of this.friends) {
      const spec = FRIEND_SPECS.find((s) => s.id === f.id)!;
      minimapEntities.push({
        x: f.x,
        z: f.z,
        kind: f.rescued ? 'friend_freed' : 'friend_trapped',
        color: f.rescued ? '#4ade80' : spec.beaconColor,
        label: spec.name[0],
      });
    }
    for (const h of this.hollows) {
      if (!h.alive) continue;
      minimapEntities.push({
        x: h.x,
        z: h.z,
        kind: h.isBoss ? 'boss' : 'hollow',
        color: h.id === -777 ? '#dc2626' : h.isBoss ? '#ef4444' : h.kind === 'cero' ? '#fb7185' : '#f97316',
        label: h.id === -777 ? 'V' : undefined,
      });
    }
    for (const inf of this.informants) {
      minimapEntities.push({
        x: inf.x,
        z: inf.z,
        kind: 'informant',
        color: inf.talked ? '#94a3b8' : '#fbbf24',
        label: '?',
      });
    }
    const storyStatus = this.getCurrentStoryStatus();
    const storyComp = formatCompass3D(this.playerX, this.playerZ, storyStatus.targetX, storyStatus.targetZ);
    minimapEntities.push({
      x: storyStatus.targetX,
      z: storyStatus.targetZ,
      kind: 'waypoint',
      color: '#fde047',
      label: '★',
    });

    // Show Rival Hero bar when dueling closely, else nearby World Boss!
    const nearRival =
      w.hero.role === 'rival' &&
      this.crossoverNpc?.alive &&
      Math.hypot(this.crossoverNpc.x - this.playerX, this.crossoverNpc.z - this.playerZ) < 55;
    const boss = this.hollows.find(
      (h) => h.isBoss && h.alive && Math.hypot(h.x - this.playerX, h.z - this.playerZ) < 62,
    );

    const bossName = nearRival
      ? `${w.hero.name} · ${w.series} Rival`
      : boss?.name ?? null;
    const bossHpPct = nearRival && this.crossoverNpc
      ? Math.max(0, this.crossoverNpc.hp / this.crossoverNpc.maxHp)
      : boss
        ? Math.max(0, boss.hp / boss.maxHp)
        : 0;
    const bossEnraged = nearRival ? Boolean(this.crossoverNpc?.enraged) : Boolean(boss?.enraged);

    const heroAbility = getHeroAbilityProfile(w);
    const activeAbility = this.playingAsHero ? heroAbility : getIchigoProfile();

    // Subtle proximity sense for essential non-skippable world-completion objectives
    let keyCueText: string | null = null;
    let keyCueIntensity = 0;
    let keyCueKind: 'seal' | 'prisoner' | 'informant' | 'boss' | 'portal' | null = null;
    let bestCueDist = Infinity;
    let bestCueId = '';
    let bestCuePos: { x: number; y: number; z: number; col: string } | null = null;

    const considerCue = (
      id: string,
      tx: number,
      ty: number,
      tz: number,
      maxR: number,
      kind: 'seal' | 'prisoner' | 'informant' | 'boss' | 'portal',
      text: string,
      col: string,
    ) => {
      const d = Math.hypot(tx - this.playerX, tz - this.playerZ);
      if (d > maxR || d >= bestCueDist) return;
      bestCueDist = d;
      bestCueId = id;
      keyCueKind = kind;
      keyCueText = text;
      keyCueIntensity = Math.max(0.18, Math.min(1, 1 - d / maxR));
      bestCuePos = { x: tx, y: ty, z: tz, col };
    };

    if (this.phase === 'PLAYING' && !this.activeDialogue) {
      for (const rp of this.runePillars) {
        if (!rp.lit && rp.friendId) {
          considerCue(
            `seal_${rp.id}`,
            rp.x,
            rp.y,
            rp.z,
            46,
            'seal',
            'Essential seal nearby · Break to free ally',
            '#38bdf8',
          );
        }
      }
      for (const fr of this.friends) {
        if (!fr.rescued) {
          const locked = this.runePillars.some((rp) => rp.friendId === fr.id && !rp.lit);
          considerCue(
            `friend_${fr.id}`,
            fr.x,
            fr.y,
            fr.z,
            52,
            'prisoner',
            locked
              ? 'Sealed ally · Linked runes must be broken'
              : 'Essential ally · Rescue required to proceed',
            '#fbbf24',
          );
        }
      }
      for (const inf of this.informants) {
        if (!inf.talked) {
          considerCue(
            `inf_${inf.id}`,
            inf.x,
            inf.y,
            inf.z,
            38,
            'informant',
            'Key lead nearby · Speak to proceed',
            '#fcd34d',
          );
        }
      }
      if (boss) {
        considerCue(
          `boss_${boss.id}`,
          boss.x,
          boss.y,
          boss.z,
          72,
          'boss',
          'Realm guardian · Must be defeated to advance',
          '#fb7185',
        );
      }
      if (this.friends.every((f) => f.rescued)) {
        const pyGate = terrainHeightAt(this.portalPos.x, this.portalPos.z);
        considerCue(
          'portal_ready',
          this.portalPos.x,
          pyGate,
          this.portalPos.z,
          50,
          'portal',
          'World gate unsealed · Enter to complete realm',
          '#c084fc',
        );
      }
    }
    if (bestCueId && bestCueId !== this.lastKeyCueId && keyCueIntensity >= 0.34 && bestCuePos) {
      this.lastKeyCueId = bestCueId;
      const cuePos: { x: number; y: number; z: number; col: string } = bestCuePos;
      this.spawnGroundRing(cuePos.x, cuePos.y + 0.08, cuePos.z, cuePos.col, 5.2, 0.9);
    } else if (!bestCueId) {
      this.lastKeyCueId = '';
    }

    this.onHudUpdate({
      phase: this.phase,
      worldIndex: this.currentWorldIndex,
      totalWorlds: ANIME_WORLDS_3D.length,
      worldName: w.name,
      worldSeries: w.series,
      worldCleared: this.clearedWorlds.has(this.currentWorldIndex),
      clearedWorldIndices: Array.from(this.clearedWorlds),
      heroName: w.hero.name,
      heroTitle: w.hero.title,
      heroRole: w.hero.role,
      heroHpPct: this.crossoverNpc ? Math.max(0, this.crossoverNpc.hp / this.crossoverNpc.maxHp) : 0,
      heroAlive: Boolean(this.crossoverNpc?.alive),
      heroAccent: w.hero.accentColor,
      heroSpec: w.hero,
      heroBioLine: heroAbility.bioLine,
      heroMeleeName: heroAbility.meleeName,
      heroBlastName: heroAbility.blastName,
      heroUltimateName: heroAbility.ultimateName,
      playingAsHero: this.playingAsHero,
      activePlayerName: this.playingAsHero ? w.hero.name : 'Ichigo Kurosaki',
      activeMeleeName: activeAbility.meleeName,
      activeBlastName: activeAbility.blastName,
      activeUltimateName: activeAbility.ultimateName,
      activeDashName: activeAbility.dashName,
      activeAccentColor: this.playingAsHero ? w.hero.accentColor : '#f59e0b',
      worldIntroVisible: this.phase === 'PLAYING' && this.worldIntroTimer > 0,
      villainSpec: villainToPortraitSpec(this.commanderSpec),
      villainName: this.commanderSpec.name,
      villainTitle: this.commanderSpec.title,
      villainArc: this.commanderSpec.arc,
      villainAttack: this.commanderSpec.signatureAttack,
      villainAlive: Boolean(this.commanderState?.alive),
      villainHpPct: this.commanderState ? Math.max(0, this.commanderState.hp / this.commanderState.maxHp) : 0,
      villainEnraged: Boolean(this.commanderState?.enraged),
      villainLeadingCount: this.hollows.filter((m) => m.alive && m.id !== -777).length,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      reiatsu: Math.round(this.reiatsu),
      maxReiatsu: this.maxReiatsu,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      bankaiCharge: Math.round(this.bankaiCharge),
      bankaiActive: this.bankaiActive,
      bankaiTimeLeft: Number(this.bankaiTimeLeft.toFixed(1)),
      counterBuff: this.counterBuff,
      soulFever: this.comboCount >= 10,
      perfectDodges: this.perfectDodges,
      rescuedCount: this.friends.filter((f) => f.rescued).length,
      totalFriends: this.friends.length,
      puzzlesSolved: this.solvedPuzzles.size,
      totalPuzzles: PUZZLE_SPECS.length,
      soulOrbs: this.soulOrbsCollected,
      hollowsDefeated: this.hollowsDefeated,
      score: this.score,
      regionName: region.name,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      cameraYaw: this.cameraYaw,
      playerTrail: this.playerTrail.slice(),
      horseX: this.horseX,
      horseZ: this.horseZ,
      comboCount: this.comboCount,
      lockTargetName,
      lockTargetHpPct,
      bossName,
      bossHpPct,
      bossEnraged,
      inCombat: this.inCombat,
      damageFlash: this.damageFlash,
      speedFlash: this.speedFlash,
      slowMoActive: this.slowMoTimer > 0,
      slowMoIntensity:
        this.slowMoTimer > 0 && this.slowMoTotal > 0
          ? Math.min(1, this.slowMoTimer / (this.slowMoTotal * 0.55))
          : 0,
      slowMoLabel: this.slowMoTimer > 0 ? this.slowMoLabel : null,
      storyCard: this.storyCard,
      gamepadConnected: this.gamepadConnected,
      gamepadName: this.gamepadName,
      showIdleHint: this.phase === 'PLAYING' && this.idleSec >= 4.0,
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
      isLocked: this.isLocked,
      timeOfDay: this.timeOfDay,
      friends: this.friends.map((f) => {
        const spec = FRIEND_SPECS.find((s) => s.id === f.id)!;
        return {
          id: f.id,
          name: spec.name,
          regionName: spec.regionName,
          rescued: f.rescued,
          distance: Math.round(Math.hypot(f.x - this.playerX, f.z - this.playerZ)),
          accentColor: spec.accentColor,
        };
      }),
      minimapEntities,
      weaponIndex: this.weaponIndex,
      weaponName: WEAPONS_3D[this.weaponIndex]?.name ?? 'Zangetsu Cleaver',
      weaponLevel: this.weaponLevel,
      weaponColor: WEAPONS_3D[this.weaponIndex]?.color ?? '#38bdf8',
      treasuresFound: this.secretsFound,
      totalTreasures: this.secrets.length,
      mapRevealed: this.treasuresRevealed,
      mapLakes: getActiveWorldLayout3D().waterBasins.map((b): BleachMapLake => ({
        name: b.name,
        x: b.x,
        z: b.z,
        radius: b.radius,
        hasBridge: b.hasBridge,
        bridgeRot: b.bridgeRot,
      })),
      mapRiverPoints: (() => {
        const rv = getActiveWorldLayout3D().grandRiver;
        const pts: { x: number; z: number }[] = [];
        for (let rx = -24000; rx <= 24000; rx += 800) {
          pts.push({ x: rx, z: Math.round(grandRiverCenterZAt(rx, rv)) });
        }
        return pts;
      })(),
      mapRiverHalfWidth: getActiveWorldLayout3D().grandRiver.halfWidth,
      mapRiverName: getActiveWorldLayout3D().grandRiver.name,
      mapHouses: this.mapHousesList,
      chapterNumber: storyStatus.chapterNumber,
      chapterTitle: storyStatus.chapterTitle,
      storyObjective: storyStatus.storyObjective,
      storyDirectionHint: storyComp.label,
      storyTargetX: storyStatus.targetX,
      storyTargetZ: storyStatus.targetZ,
      storyRoutePoints: storyStatus.routePoints,
      activeDialogue: this.activeDialogue,
      elapsedSec: Math.floor(this.elapsed),
    });
  }

  public dispose() {
    this.disposed = true;
    bleachAudio.stopMusic();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this._cleanupListeners();
    this.clearGroup(this.worldGroup, this.worldDisposables);
    this.clearGroup(this.entityGroup, this.entityDisposables);
    this.sharedDisposables.forEach((d) => d.dispose());
    this.particleGeo.dispose();
    this.ringGeo.dispose();
    this.orbGeo.dispose();
    this.chargeOrbGeo.dispose();
    this.chargeOrbMat.dispose();
    this.activeEnvRT?.dispose();
    this.pmremGen?.dispose();
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
