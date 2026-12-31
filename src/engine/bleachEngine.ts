import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AnimeWorld3DSpec,
  BleachGamePhase,
  BleachHudSnapshot,
  BleachInputState,
  BleachMinimapEntity,
  BleachStoryCard,
  FriendId,
  HollowKind,
} from '../types/bleach';
import { ANIME_WORLDS_3D, getWorld3D } from './bleach3dWorlds';
import { bleachAudio } from './bleachAudio';
import {
  buildBoneArch,
  buildCloudCluster,
  buildColosseumArch,
  buildCrossoverHero,
  buildCrystalSpire,
  buildDojoHall,
  buildFriendCharacter,
  buildHollowEnemy,
  buildIchigoHero,
  buildObsidianObelisk,
  buildPagodaTower,
  buildPyramid,
  buildRunePillar,
  buildSenkaimonPortal,
  buildSkyDome,
  buildSkyscraper,
  buildSoulOrb,
  buildSpiritualCage,
  buildStoneLantern,
  buildToriiGate,
  buildWatchtower,
  buildWoodenBridge,
  CrossoverHeroRig,
  HeroRig,
} from './bleachModels';
import {
  configureTerrainForWorld,
  createBrushedSteelTexture,
  createBumpGrainTexture,
  createContactShadowTexture,
  createGrassGrainTexture,
  createSoftGlowTexture,
  createWaterRippleTexture,
  FRIEND_SPECS,
  getRegionAt,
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
  attackCooldown: number;
  windup: number;
  ceroCharge: number;
  chargeOrb: THREE.Mesh | null;
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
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
  friendId: FriendId;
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

interface PuzzleSpec {
  id: number;
  name: string;
  friendId: FriendId;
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
];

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
  private crossoverNpc: CrossoverNpcState | null = null;
  private portal: { group: THREE.Group; ring: THREE.Mesh; core: THREE.Mesh } | null = null;
  private portalPos = { x: 0, z: 62 };

  private friends: FriendState[] = [];
  private hollows: HollowState[] = [];
  private runePillars: RunePillarState[] = [];
  private solvedPuzzles = new Set<number>();
  private orbs: SoulOrbState[] = [];
  private waves: GetsugaWave[] = [];
  private projectiles: ProjectileOrb[] = [];
  private particles: BurstParticle[] = [];
  private groundRings: GroundRingVfx[] = [];
  private clouds: CloudItem[] = [];

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private bounceLight!: THREE.DirectionalLight;
  private sunDisc!: THREE.Mesh;
  private skyDomeMat: THREE.ShaderMaterial | null = null;
  private fogRef: THREE.FogExp2 | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private waterTex!: THREE.CanvasTexture;
  private grainTex!: THREE.CanvasTexture;
  private bumpTex!: THREE.CanvasTexture;
  private steelTex!: THREE.CanvasTexture;
  private shadowTex!: THREE.CanvasTexture;
  private glowTex!: THREE.CanvasTexture;
  private weatherPoints: THREE.Points | null = null;
  private dustPoints: THREE.Points | null = null;
  private grassMesh: THREE.InstancedMesh | null = null;
  private citadelLight: THREE.PointLight | null = null;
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
  private grounded = true;
  private isGliding = false;
  private gaitPhase = 0;
  private landSquash = 0;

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
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7cc4fa');
    this.fogRef = new THREE.FogExp2('#c5def2', 0.0014);
    this.scene.fog = this.fogRef;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 2200);
    this.renderer.setSize(w, h, false);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.sharedDisposables.push(envTex);
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.grainTex = createGrassGrainTexture(maxAniso);
    this.bumpTex = createBumpGrainTexture();
    this.steelTex = createBrushedSteelTexture(maxAniso);
    this.shadowTex = createContactShadowTexture();
    this.waterTex = createWaterRippleTexture();
    this.glowTex = createSoftGlowTexture();
    this.sharedDisposables.push(
      this.grainTex,
      this.bumpTex,
      this.steelTex,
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
    this.hemiLight = new THREE.HemisphereLight('#dff1ff', '#52683a', 1.02);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff3d1', 2.45);
    this.sunLight.position.set(85, 115, 55);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    this.sunLight.shadow.radius = 2.6;
    // Tight follow-player shadow frustum = ultra crisp shadows anywhere in the 10× world!
    const d = 76;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.032;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#8cd7ff', 0.88);
    this.rimLight.position.set(-70, 52, -90);
    this.scene.add(this.rimLight);

    // Subtle warm ground-bounce fill for realistic multi-bounce outdoor shading
    this.bounceLight = new THREE.DirectionalLight('#f8d5a8', 0.36);
    this.bounceLight.position.set(25, -40, 30);
    this.scene.add(this.bounceLight);

    const skyDome = buildSkyDome();
    this.skyDomeMat = skyDome.material as THREE.ShaderMaterial;
    this.scene.add(skyDome);

    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(34, 22, 22),
      new THREE.MeshBasicMaterial({ color: '#fffbe0', fog: false }),
    );
    this.sunDisc.position.set(520, 440, -680);
    this.scene.add(this.sunDisc);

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
      size: 0.38,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);
    this.sharedDisposables.push(dustGeo, dustMat);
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
    this.waterMesh = null;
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
    this.projectiles = [];
    this.particles = [];
    this.groundRings = [];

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
      this.fogRef.density = w.fogDensity;
    }

    this.buildWorldTerrain(w);
    this.spawnWorldEntities(w);

    if (keepPlaying) {
      this.phase = 'PLAYING';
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

  private buildWorldTerrain(w: AnimeWorld3DSpec) {
    // 10× area rolling terrain mesh with bump grain & biome vertex colors
    const segs = 144;
    const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const h = terrainHeightAt(vx, vz);
      pos.setY(i, h);
      terrainColorAt(vx, vz, h, _tmpColor, w);
      colors[i * 3] = _tmpColor.r;
      colors[i * 3 + 1] = _tmpColor.g;
      colors[i * 3 + 2] = _tmpColor.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.grainTex,
      bumpMap: this.bumpTex,
      bumpScale: 0.56,
      roughness: 0.88,
      metalness: w.id === 'digital_core' ? 0.25 : 0.04,
      envMapIntensity: 0.72,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.worldGroup.add(terrain);
    this.worldDisposables.push(terrainGeo, terrainMat);

    // Deterministic world-seeded PRNG
    let seed = 107 + w.index * 997;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // High-altitude drifting clouds
    for (let i = 0; i < 18; i++) {
      const c = buildCloudCluster();
      const ang = (i / 18) * Math.PI * 2 + rand() * 0.4;
      const dist = 160 + rand() * 440;
      c.position.set(Math.cos(ang) * dist, 125 + rand() * 68, Math.sin(ang) * dist);
      c.rotation.y = rand() * Math.PI * 2;
      c.scale.setScalar(1.2 + rand() * 1.4);
      this.worldGroup.add(c);
      this.clouds.push({ group: c, speed: 3.0 + rand() * 4.2 });
    }

    // Scenic Crystal Lagoon + Arched Bridge (when world supports water)
    if (w.hasWater) {
      const waterGeo = new THREE.CircleGeometry(98, 42);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: w.waterColor,
        map: this.waterTex,
        roughness: 0.08,
        metalness: 0.18,
        transparent: true,
        opacity: 0.84,
        clearcoat: 1.0,
      });
      this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
      this.waterMesh.position.set(190, WATER_LEVEL, 32);
      this.worldGroup.add(this.waterMesh);
      this.worldDisposables.push(waterGeo, waterMat);

      const bridge = buildWoodenBridge();
      bridge.position.set(190, WATER_LEVEL + 0.3, 32);
      bridge.rotation.y = -0.35;
      this.worldGroup.add(bridge);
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

    // Grand avenue leading north from spawn to the Crossover Hero / Northern Shrine
    for (const tz of [-35, -108, -168, -214]) {
      const gate = buildToriiGate(tz === -214 ? 1.55 : 1.2, w.villains.accentColor);
      gate.position.set(0, terrainHeightAt(0, tz) - 0.2, tz);
      this.worldGroup.add(gate);
      for (const lx of [-8.5, 8.5]) {
        const lan = buildStoneLantern();
        const ly = terrainHeightAt(lx, tz);
        lan.position.set(lx, ly, tz + 3);
        this.worldGroup.add(lan);
        addLanternHalo(lx, ly + 2.75, tz + 3, w.hero.accentColor, 4.0);
      }
    }

    // Series-Themed Iconic Mega-Landmarks across the 10× horizon!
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

    const mainMonument = buildLandmark(1.35);
    mainMonument.position.set(0, terrainHeightAt(0, -285) - 0.6, -285);
    this.worldGroup.add(mainMonument);

    const landmarkSpots: [number, number, number][] = [
      [-185, -120, 0.95],
      [185, -155, 1.0],
      [285, 130, 1.15],
      [-310, 85, 1.05],
      [115, 295, 1.1],
      [-95, -340, 1.2],
      [340, -220, 1.1],
      [-340, -260, 1.25],
    ];
    for (const [lx, lz, sc] of landmarkSpots) {
      const m = buildLandmark(sc * (0.85 + rand() * 0.3));
      m.position.set(lx, terrainHeightAt(lx, lz) - 0.8, lz);
      m.rotation.y = rand() * Math.PI * 2;
      this.worldGroup.add(m);
    }

    // Obsidian Boss Citadel Ring
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const ox = -230 + Math.cos(ang) * 32;
      const oz = 245 + Math.sin(ang) * 32;
      const ob = buildObsidianObelisk(w.villains.eyeColor);
      ob.position.set(ox, terrainHeightAt(ox, oz) - 0.5, oz);
      ob.rotation.y = ang;
      this.worldGroup.add(ob);
    }

    // Boss Citadel dynamic light
    this.citadelLight = new THREE.PointLight(w.villains.accentColor, 180, 140, 1.4);
    this.citadelLight.position.set(-230, 26, 245);
    this.worldGroup.add(this.citadelLight);

    // Spawn plaza lanterns
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const lx = Math.cos(ang) * 14;
      const lz = Math.sin(ang) * 14 + 10;
      const lan = buildStoneLantern();
      const ly = terrainHeightAt(lx, lz);
      lan.position.set(lx, ly, lz);
      this.worldGroup.add(lan);
      addLanternHalo(lx, ly + 2.75, lz, '#fde047', 3.4);
    }

    // Instanced Trees / Crystal Spires (320 scaled across the 10× open world!)
    const treeCount = 320;
    const isCrystalWorld = w.landmark === 'crystal' || w.id === 'digital_core';
    const trunkGeo = new THREE.CylinderGeometry(0.45, 0.72, 6.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: isCrystalWorld ? w.groundHigh : '#5c3a21',
      roughness: isCrystalWorld ? 0.35 : 0.92,
      metalness: isCrystalWorld ? 0.5 : 0.0,
    });
    const canopyGeo = isCrystalWorld
      ? new THREE.OctahedronGeometry(3.8, 0)
      : new THREE.ConeGeometry(4.2, 8.6, 7);
    const canopyMat = new THREE.MeshStandardMaterial({
      roughness: isCrystalWorld ? 0.2 : 0.86,
      metalness: isCrystalWorld ? 0.45 : 0.0,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    trunks.castShadow = !this.isSoftwareGl;
    canopies.castShadow = !this.isSoftwareGl;

    let placed = 0;
    for (let attempt = 0; attempt < 2400 && placed < treeCount; attempt++) {
      const ang = rand() * Math.PI * 2;
      const r = 48 + rand() * (WORLD_RADIUS - 105);
      const tx = Math.cos(ang) * r;
      const tz = Math.sin(ang) * r;
      if (w.hasWater && Math.hypot(tx - 190, tz - 32) < 96) continue;
      if (FRIEND_SPECS.some((fr) => Math.hypot(tx - fr.x, tz - fr.z) < 32)) continue;
      if (Math.hypot(tx, tz + 88) < 36 || Math.hypot(tx, tz - 62) < 28) continue;

      const ty = terrainHeightAt(tx, tz);
      if (w.hasWater && ty < WATER_LEVEL + 1.0) continue;

      const sc = 0.9 + rand() * 0.72;
      _tmpObj.position.set(tx, ty + 2.8 * sc, tz);
      _tmpObj.rotation.set(0, rand() * Math.PI * 2, 0);
      _tmpObj.scale.set(sc, sc, sc);
      _tmpObj.updateMatrix();
      trunks.setMatrixAt(placed, _tmpObj.matrix);

      _tmpObj.position.set(tx, ty + 8.0 * sc, tz);
      _tmpObj.scale.set(sc * (0.9 + rand() * 0.25), sc * (0.85 + rand() * 0.35), sc * (0.9 + rand() * 0.25));
      _tmpObj.updateMatrix();
      canopies.setMatrixAt(placed, _tmpObj.matrix);

      _tmpColor.set(rand() > 0.45 ? w.treePrimary : w.treeSecondary);
      canopies.setColorAt(placed, _tmpColor);
      placed += 1;
    }
    trunks.count = placed;
    canopies.count = placed;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    this.worldGroup.add(trunks, canopies);
    this.worldDisposables.push(trunkGeo, trunkMat, canopyGeo, canopyMat);

    // Instanced Grass Tufts around central & mid valleys
    if (!this.isSoftwareGl) {
      const grassCount = 850;
      const gGeo = new THREE.ConeGeometry(0.28, 1.35, 4);
      gGeo.translate(0, 0.65, 0);
      const gMat = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0 });
      const grass = new THREE.InstancedMesh(gGeo, gMat, grassCount);
      let gPlaced = 0;
      for (let attempt = 0; attempt < 2600 && gPlaced < grassCount; attempt++) {
        const ang = rand() * Math.PI * 2;
        const r = 16 + rand() * 290;
        const gx = Math.cos(ang) * r;
        const gz = Math.sin(ang) * r;
        if (w.hasWater && Math.hypot(gx - 190, gz - 32) < 92) continue;
        const gy = terrainHeightAt(gx, gz);
        if (w.hasWater && gy < WATER_LEVEL + 0.6) continue;
        const sc = 0.7 + rand() * 0.85;
        _tmpObj.position.set(gx, gy - 0.08, gz);
        _tmpObj.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
        _tmpObj.scale.set(sc, sc * (0.8 + rand() * 0.55), sc);
        _tmpObj.updateMatrix();
        grass.setMatrixAt(gPlaced, _tmpObj.matrix);
        _tmpColor.set(rand() > 0.5 ? w.groundSecondary : w.groundPrimary);
        grass.setColorAt(gPlaced, _tmpColor);
        gPlaced += 1;
      }
      grass.count = gPlaced;
      grass.computeBoundingSphere();
      this.worldGroup.add(grass);
      this.grassMesh = grass;
      this.worldDisposables.push(gGeo, gMat);
    }

    // Instanced Boulders (140 across the 10× world)
    const rockCount = 140;
    const rockGeo = new THREE.DodecahedronGeometry(2.6, 0);
    const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.06 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = !this.isSoftwareGl;
    rocks.receiveShadow = true;
    for (let i = 0; i < rockCount; i++) {
      const ang = rand() * Math.PI * 2;
      const r = 55 + rand() * (WORLD_RADIUS - 110);
      const rx = Math.cos(ang) * r;
      const rz = Math.sin(ang) * r;
      const ry = terrainHeightAt(rx, rz);
      const sc = 0.75 + rand() * 1.9;
      _tmpObj.position.set(rx, ry + sc * 0.8, rz);
      _tmpObj.rotation.set(rand() * 2, rand() * 3, rand() * 2);
      _tmpObj.scale.set(sc * (0.9 + rand() * 0.4), sc * 0.72, sc * (0.9 + rand() * 0.4));
      _tmpObj.updateMatrix();
      rocks.setMatrixAt(i, _tmpObj.matrix);
      _tmpColor.set(w.rockColor);
      rocks.setColorAt(i, _tmpColor);
    }
    rocks.computeBoundingSphere();
    this.worldGroup.add(rocks);
    this.worldDisposables.push(rockGeo, rockMat);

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
        size: w.weather === 'snow' || w.weather === 'petals' ? 0.65 : w.weather === 'rain' ? 0.42 : 0.55,
        transparent: true,
        opacity: 0.82,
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

    // Spawn the Series Main Hero NPC! (Ally fights beside Ichigo, Rival duels Ichigo!)
    const npcRig = buildCrossoverHero(w.hero);
    const isAlly = w.hero.role === 'ally';
    const npcX = isAlly ? -5.5 : 0;
    const npcZ = isAlly ? 12 : -58;
    const npcY = terrainHeightAt(npcX, npcZ);
    npcRig.root.position.set(npcX, npcY, npcZ);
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

    // Spawn 5 Friend Shrines + Series-Themed Villain Squads
    for (const spec of FRIEND_SPECS) {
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
          maskMat: hm.maskMat,
          hpBarFill: hm.hpBarFill,
          hpBarGroup: hm.hpBarGroup,
        });
      }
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
        maskMat: hm.maskMat,
        hpBarFill: hm.hpBarFill,
        hpBarGroup: hm.hpBarGroup,
      });
    }

    // 3 Spiritual Seal Rune Pillar Puzzles
    let pillarId = 1;
    for (const pSpec of PUZZLE_SPECS) {
      for (const [px, pz] of pSpec.pillars) {
        const py = terrainHeightAt(px, pz);
        const rp = buildRunePillar(pSpec.color);
        rp.group.position.set(px, py, pz);
        this.entityGroup.add(rp.group);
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

    // Trail Soul Orbs guiding players through the massive 10× landscape
    let orbId = 1;
    const trailOrbs: [number, number][] = [
      [0, -18],
      [0, -42],
      [0, -130],
      [0, -178],
      [55, -14],
      [120, -28],
      [190, 32],
      [-55, -12],
      [-125, -24],
      [-190, -34],
      [58, 62],
      [125, 130],
      [175, 185],
      [-58, 64],
      [-125, 135],
      [-175, 190],
    ];
    for (const [ox, oz] of trailOrbs) {
      this.addSoulOrb(ox, oz, orbId++);
    }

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

  public triggerAction(
    kind: 'attack' | 'getsuga' | 'bankai' | 'dash' | 'jump' | 'interact' | 'lockOn',
  ) {
    if (this.phase !== 'PLAYING') return;
    if (kind === 'attack') this.performSlash();
    else if (kind === 'getsuga') this.fireGetsuga();
    else if (kind === 'bankai') this.activateBankai();
    else if (kind === 'dash') this.performShunpo();
    else if (kind === 'jump') this.performJump();
    else if (kind === 'interact') this.tryInteract();
    else if (kind === 'lockOn') this.toggleLockOn();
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
    bleachAudio.play('bankai');
    this.triggerSwordSlowMo(0.85, 0.24, 'BANKAI · TENSA ZANGETSU', this.playerX, this.playerY + 1.5, this.playerZ, '#ef4444', true);
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#ef4444', 14.5, 0.85);
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#facc15', 10.2, 0.58);
    this.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, '#ef4444', 36, 15.0);
    this.showToast('BANKAI: Tensa Zangetsu!', 'Blazing crimson power & speed unleashed!');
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

      const fr = this.friends.find((f) => f.id === spec.friendId);
      if (fr && !fr.rescued) {
        fr.cageHp = Math.max(10, fr.cageHp - 40);
        this.spawnGroundRing(fr.x, fr.y, fr.z, spec.color, 11.0, 0.85);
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
    if (this.grounded) {
      this.playerVy = 13.8;
      this.grounded = false;
      this.isGliding = false;
      this.landSquash = -0.15;
      bleachAudio.play('jump');
      this.spawnBurst(this.playerX, this.playerY + 0.18, this.playerZ, '#e2e8f0', 8, 5.0);
      this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, '#e2e8f0', 2.8, 0.34);
    } else {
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
    if (this.attackTimer > 0.08) return;
    this.attackCombo = (this.attackCombo % 3) + 1;
    this.attackDuration = this.attackCombo === 3 ? 0.44 : 0.34;
    this.attackTimer = this.attackDuration;
    this.comboResetTimer = 1.3;
    this.attackHitIds.clear();

    const fx = -Math.sin(this.playerYaw);
    const fz = -Math.cos(this.playerYaw);
    this.playerVx += fx * (this.attackCombo === 3 ? 12.0 : 8.5);
    this.playerVz += fz * (this.attackCombo === 3 ? 12.0 : 8.5);

    bleachAudio.play(this.counterBuff ? 'critSlash' : this.attackCombo === 3 ? 'slashHeavy' : 'slash');

    const outerMat = this.hero.slashArcOuter.material as THREE.MeshBasicMaterial;
    const innerMat = this.hero.slashArcInner.material as THREE.MeshBasicMaterial;
    if (this.counterBuff) {
      outerMat.color.set('#facc15');
    } else if (this.attackCombo === 1) {
      this.hero.slashArcOuter.rotation.set(-Math.PI / 2 + 0.35, 0, -0.42);
      this.hero.slashArcInner.rotation.set(-Math.PI / 2 + 0.35, 0, -0.42);
      outerMat.color.set(this.bankaiActive ? '#ef4444' : '#0ea5e9');
    } else if (this.attackCombo === 2) {
      this.hero.slashArcOuter.rotation.set(-Math.PI / 2 - 0.08, 0, 0.36);
      this.hero.slashArcInner.rotation.set(-Math.PI / 2 - 0.08, 0, 0.36);
      outerMat.color.set(this.bankaiActive ? '#dc2626' : '#38bdf8');
    } else {
      this.hero.slashArcOuter.rotation.set(-Math.PI / 2, 0, 0);
      this.hero.slashArcInner.rotation.set(-Math.PI / 2, 0, 0);
      outerMat.color.set('#facc15');
      this.spawnGroundRing(this.playerX + fx * 2.4, this.playerY, this.playerZ + fz * 2.4, '#facc15', 5.8, 0.42);
    }
    innerMat.color.set('#f0f9ff');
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

    const fx = -Math.sin(this.playerYaw);
    const fz = -Math.cos(this.playerYaw);

    const group = new THREE.Group();
    const arcGeo = new THREE.TorusGeometry(
      this.bankaiActive ? 3.8 : 3.0,
      this.bankaiActive ? 0.48 : 0.36,
      8,
      24,
      Math.PI * 0.92,
    );
    const coreColor = this.bankaiActive ? '#111827' : '#f0f9ff';
    const glowColor = this.bankaiActive ? '#ef4444' : '#0ea5e9';
    const coreMat = new THREE.MeshBasicMaterial({ color: coreColor });
    const glowMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(arcGeo, coreMat);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(this.bankaiActive ? 3.8 : 3.0, this.bankaiActive ? 0.95 : 0.76, 8, 24, Math.PI * 0.92),
      glowMat,
    );
    group.add(core, halo);
    group.position.set(this.playerX + fx * 2.6, this.playerY + 1.6, this.playerZ + fz * 2.6);
    group.rotation.y = this.playerYaw;
    group.rotation.z = Math.PI * 0.5;
    this.entityGroup.add(group);
    this.entityDisposables.push(arcGeo, coreMat, glowMat);

    this.waves.push({
      mesh: group,
      x: group.position.x,
      y: group.position.y,
      z: group.position.z,
      vx: fx * (this.bankaiActive ? 52 : 44),
      vz: fz * (this.bankaiActive ? 52 : 44),
      life: 1.65,
      hitIds: new Set(),
    });
    this.speedFlash = Math.max(this.speedFlash, 0.48);
    this.targetFov = 65;
    bleachAudio.play('getsuga');
    this.spawnBurst(group.position.x, group.position.y, group.position.z, glowColor, 22, 12);
    this.spawnGroundRing(this.playerX, this.playerY, this.playerZ, glowColor, 7.2, 0.52);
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
    let mult = this.bankaiActive ? 1.55 : 1;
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

  private tryInteract() {
    // Check Senkaimon Portal first!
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
    for (const f of this.friends) {
      if (f.rescued) continue;
      if (Math.hypot(f.x - this.playerX, f.z - this.playerZ) < 8.5) {
        this.completeRescue(f);
        return;
      }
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

      if (isSlashKey) {
        this.input.attack = down;
        if (down && this.phase === 'PLAYING' && !e.repeat) {
          this.prevAttack = true;
          this.performSlash();
        }
      }
      if (isGetsugaKey) {
        this.input.getsuga = down;
        if (down && this.phase === 'PLAYING' && !e.repeat) {
          this.prevGetsuga = true;
          this.fireGetsuga();
        }
      }
      if (isBankaiKey) {
        this.input.bankai = down;
        if (down && this.phase === 'PLAYING' && !e.repeat) {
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
        if (down && this.phase === 'PLAYING' && !e.repeat) {
          this.prevLock = true;
          this.toggleLockOn();
        }
      }
      if (down && !e.repeat && (c === 'Space' || k === ' ') && this.phase === 'PLAYING') {
        this.prevJump = true;
        this.performJump();
      }
      if (down && !e.repeat && (c === 'KeyM' || k === 'm' || k === 'ة') && this.onOpenAtlas) this.onOpenAtlas();
      if (down && !e.repeat && (c === 'KeyN' || k === 'n' || k === 'ى') && this.phase === 'PLAYING') this.nextWorld();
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
    this.renderer.render(this.scene, this.camera);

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
    h.root.position.set(this.playerX, this.playerY, this.playerZ);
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
      auraMat.color.set(this.counterBuff ? '#facc15' : this.bankaiActive ? '#ef4444' : '#38bdf8');
      auraMat.opacity = (this.bankaiActive ? 0.34 : 0.16) + Math.sin(p * Math.PI) * 0.56;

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

        for (const hl of this.hollows) {
          if (!hl.alive || this.attackHitIds.has(hl.id)) continue;
          if (Math.hypot(hl.x - bladeX, hl.z - bladeZ) < (hl.isBoss ? 6.0 : 4.6)) {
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
      }
      return;
    }

    (h.slashArcOuter.material as THREE.MeshBasicMaterial).opacity = 0;
    (h.slashArcInner.material as THREE.MeshBasicMaterial).opacity = 0;
    const auraMatIdle = h.bladeAura.material as THREE.MeshBasicMaterial;
    auraMatIdle.color.set(this.counterBuff ? '#facc15' : this.bankaiActive ? '#ef4444' : '#38bdf8');
    auraMatIdle.opacity = damp(
      auraMatIdle.opacity,
      this.bankaiActive ? 0.38 + Math.sin(this.elapsed * 12) * 0.12 : this.counterBuff ? 0.42 : 0.08 + runRatio * 0.1,
      10,
      dt,
    );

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
        // Signature ranged blast!
        if (dist > 9 && dist < 38 && npc.blastCooldown <= 0) {
          npc.blastCooldown = 2.6;
          this.spawnEnergyProjectile(
            npc.x,
            npc.y + 1.8,
            npc.z,
            (dx / dist) * 32,
            ((target.y + 1.5) - (npc.y + 1.8)) * 0.5,
            (dz / dist) * 32,
            spec.energyColor,
            true,
            26,
            1.6,
          );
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

    npc.y = terrainHeightAt(npc.x, npc.z);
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

    // Drifting clouds, scrolling water, weather cloud centered on player!
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 640) c.group.position.x = -640;
    }
    if (this.waterMesh) {
      this.waterMesh.position.y = WATER_LEVEL + Math.sin(this.elapsed * 1.6) * 0.08;
      this.waterTex.offset.x += dt * 0.025;
      this.waterTex.offset.y += dt * 0.018;
    }
    if (this.citadelLight) {
      this.citadelLight.intensity = 155 + Math.sin(this.elapsed * 5.2) * 38;
    }
    if (this.grassMesh) {
      this.grassMesh.rotation.z = Math.sin(this.elapsed * 1.3) * 0.004;
    }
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

    // Animate procedural drifting cirrus clouds in the realistic sky dome
    if (this.skyDomeMat?.uniforms.uTime) {
      this.skyDomeMat.uniforms.uTime.value = this.elapsed;
    }
    // Gentle sunlit golden dust motes around the player
    if (this.dustPoints) {
      this.dustPoints.position.set(this.playerX, this.playerY, this.playerZ);
      this.dustPoints.rotation.y += dt * 0.035;
    }

    // Dynamic Bankai atmospheric fog & sky tint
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
        this.bankaiActive ? Math.max(w.fogDensity, 0.002) : w.fogDensity,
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

    // Follow-player Sun Shadow Camera for razor-sharp shadows everywhere in the 10× world!
    this.sunLight.position.set(this.playerX + 85, this.playerY + 115, this.playerZ + 55);
    this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ);

    // Title screen orbit showcasing Ichigo + Ally/Rival Hero + Mega-Landmark!
    if (this.phase === 'TITLE') {
      const a = this.elapsed * 0.22;
      const targetX = 0;
      const targetZ = 18;
      const targetY = terrainHeightAt(targetX, targetZ) + 2.3;
      this.camera.position.set(
        targetX + Math.sin(a) * 14.8,
        targetY + 5.2,
        targetZ + Math.cos(a) * 14.8,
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
      if (rx !== 0) this.cameraYaw -= rx * 2.7 * rawDt;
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
      if (this.input.camLeft) this.cameraYaw += 2.3 * rawDt;
      if (this.input.camRight) this.cameraYaw -= 2.3 * rawDt;
      if (lockTrig) this.toggleLockOn();
      if (jumpTrig) this.performJump();
      if (dashTrig) this.performShunpo();
      if (atkTrig) this.performSlash();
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

      if (this.dashTimer > 0) {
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
        // High-speed traversal tuned for the 10× open world!
        const sprintMult = this.input.sprint ? 1.48 : 1.0;
        const feverMult = fever ? 1.16 : 1.0;
        const baseSpd = (this.bankaiActive ? 25.0 : this.isGliding ? 22.0 : 18.2) * sprintMult * feverMult;
        const speed = baseSpd * clampedMag;
        const fwdX = -Math.sin(this.cameraYaw);
        const fwdZ = -Math.cos(this.cameraYaw);
        const rightX = Math.cos(this.cameraYaw);
        const rightZ = -Math.sin(this.cameraYaw);
        const wx = fwdX * moveZ + rightX * moveX;
        const wz = fwdZ * moveZ + rightZ * moveX;
        this.playerVx = THREE.MathUtils.damp(this.playerVx, wx * speed, 10, rawDt);
        this.playerVz = THREE.MathUtils.damp(this.playerVz, wz * speed, 10, rawDt);
        const targetYaw = Math.atan2(-wx, -wz);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, rawDt * 12);
      } else {
        this.playerVx = THREE.MathUtils.damp(this.playerVx, 0, 12, rawDt);
        this.playerVz = THREE.MathUtils.damp(this.playerVz, 0, 12, rawDt);
      }
    }

    this.playerX += this.playerVx * rawDt;
    this.playerZ += this.playerVz * rawDt;
    const distFromCenter = Math.hypot(this.playerX, this.playerZ);
    if (distFromCenter > WORLD_RADIUS - 88) {
      const k = (WORLD_RADIUS - 88) / distFromCenter;
      this.playerX *= k;
      this.playerZ *= k;
    }

    const groundH = Math.max(WATER_LEVEL - 0.5, terrainHeightAt(this.playerX, this.playerZ));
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
        bleachAudio.play('land');
        this.spawnGroundRing(this.playerX, groundH, this.playerZ, '#e2e8f0', 3.2, 0.35);
      }
    } else {
      this.playerY = THREE.MathUtils.damp(this.playerY, groundH, 16, rawDt);
    }

    const speedMag = Math.hypot(this.playerVx, this.playerVz);
    this.heroShadow.position.set(this.playerX, groundH + 0.08, this.playerZ);
    const altScale = THREE.MathUtils.clamp(1 - (this.playerY - groundH) * 0.06, 0.45, 1.0);
    this.heroShadow.scale.setScalar(altScale);

    this.animateIchigoHero(dt, speedMag);
    this.stepCrossoverNpc(dt);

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
      wv.mesh.position.set(wv.x, Math.max(wv.y, terrainHeightAt(wv.x, wv.z) + 1.5), wv.z);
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
      if (p.fromAlly) {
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
        h.maskMat.emissive.set('#ffffff');
        h.maskMat.emissiveIntensity = h.hitFlash > 0 ? 1.4 : 0;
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
          const baseSpeed = h.isBoss ? 6.2 : h.kind === 'brute' ? 5.2 : 7.2;
          const speed = h.enraged ? baseSpeed * 1.32 : baseSpeed;
          if (dist > (h.isBoss ? 5.0 : h.kind === 'brute' ? 3.4 : 2.8)) {
            h.x += (dx / dist) * speed * dt;
            h.z += (dz / dist) * speed * dt;
          } else if (h.attackCooldown <= 0) {
            h.attackCooldown = h.isBoss ? (h.enraged ? 1.15 : 1.55) : h.kind === 'brute' ? 2.0 : 1.8;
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
          // Enraged Boss ranged crimson spread!
          if (h.isBoss && h.enraged && dist > 11 && h.attackCooldown <= 0) {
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

      h.x += h.vx * dt;
      h.z += h.vz * dt;
      h.vx = THREE.MathUtils.damp(h.vx, 0, 8, dt);
      h.vz = THREE.MathUtils.damp(h.vz, 0, 8, dt);
      h.y = terrainHeightAt(h.x, h.z);
      h.root.position.set(h.x, h.y + Math.sin(this.elapsed * 3.5 + h.id) * 0.16, h.z);
      h.root.rotation.y = h.yaw;
      const armSwing = h.windup > 0 ? -1.45 : Math.sin(this.elapsed * 4.5 + h.id) * 0.3;
      h.windup = Math.max(0, h.windup - dt);
      h.leftArm.rotation.x = armSwing;
      h.rightArm.rotation.x = -armSwing;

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
    const activeDist = this.cameraDist * slowMoZoom;
    const horiz = Math.cos(this.cameraPitch) * activeDist;
    const vert = Math.sin(this.cameraPitch) * activeDist;
    const desiredX = this.playerX + Math.sin(this.cameraYaw) * horiz;
    const desiredZ = this.playerZ + Math.cos(this.cameraYaw) * horiz;
    const minCamY = terrainHeightAt(desiredX, desiredZ) + 2.2;
    const desiredY = Math.max(minCamY, this.playerY + 2.4 + vert);

    _tmpVec.set(desiredX, desiredY, desiredZ);
    _tmpVec2.set(this.playerX, this.playerY + 2.2, this.playerZ);

    this.curCamPos.x = THREE.MathUtils.damp(this.curCamPos.x, _tmpVec.x, 9, rawDt);
    this.curCamPos.y = THREE.MathUtils.damp(this.curCamPos.y, _tmpVec.y, 9, rawDt);
    this.curCamPos.z = THREE.MathUtils.damp(this.curCamPos.z, _tmpVec.z, 9, rawDt);
    this.curCamTarget.x = THREE.MathUtils.damp(this.curCamTarget.x, _tmpVec2.x, 12, rawDt);
    this.curCamTarget.y = THREE.MathUtils.damp(this.curCamTarget.y, _tmpVec2.y, 12, rawDt);
    this.curCamTarget.z = THREE.MathUtils.damp(this.curCamTarget.z, _tmpVec2.z, 12, rawDt);

    const baseFov =
      this.slowMoTimer > 0
        ? 50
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
    if (Math.hypot(this.portalPos.x - this.playerX, this.portalPos.z - this.playerZ) < 10.5) {
      promptText = `Press F to enter Senkaimon Portal → World ${((this.currentWorldIndex + 1) % ANIME_WORLDS_3D.length) + 1}`;
    } else {
      for (const rp of this.runePillars) {
        if (!rp.lit && Math.hypot(rp.x - this.playerX, rp.z - this.playerZ) < 6.5) {
          promptText = 'Press F or Slash to activate Rune Seal Pillar';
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
        color: h.isBoss ? '#ef4444' : h.kind === 'cero' ? '#fb7185' : '#f97316',
      });
    }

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
      toastText: this.toastText,
      toastSub: this.toastSub,
      isGliding: this.isGliding,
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
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
