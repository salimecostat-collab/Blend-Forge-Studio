export type BleachGamePhase = 'TITLE' | 'PLAYING' | 'VICTORY' | 'DEFEATED';

export type BleachRegionId =
  | 'crossroads'
  | 'seireitei_shrine'
  | 'sakura_woods'
  | 'hueco_sands'
  | 'watchtower_cliffs'
  | 'obsidian_citadel'
  | 'world_frontier';

export type FriendId = 'rukia' | 'orihime' | 'chad' | 'uryu' | 'renji';

export type HollowKind = 'adjuchas' | 'brute' | 'cero' | 'boss' | 'rival';

export type CrossoverRole = 'ally' | 'rival';

export type WorldWeather =
  | 'petals'
  | 'snow'
  | 'rain'
  | 'embers'
  | 'sparks'
  | 'ash'
  | 'leaves'
  | 'sand'
  | 'stars'
  | 'none';

export type WorldLandmarkStyle =
  | 'pagoda'
  | 'torii'
  | 'pyramid'
  | 'crystal'
  | 'skyscraper'
  | 'obelisk'
  | 'watchtower'
  | 'bone_arch'
  | 'dojo'
  | 'colosseum';

export type HeroAccessory =
  | 'sword'
  | 'cape'
  | 'halo'
  | 'horns'
  | 'headband'
  | 'hat'
  | 'wings'
  | 'gauntlets'
  | 'scarf'
  | 'shield'
  | 'visor';

export interface CrossoverHeroSpec {
  name: string;
  title: string;
  role: CrossoverRole; // 'ally' fights beside Ichigo, 'rival' duels Ichigo!
  robeColor: string;
  secondaryColor: string;
  hairColor: string;
  skinColor: string;
  accentColor: string;
  energyColor: string;
  accessory: HeroAccessory;
  quoteAlly: string;
  quoteRival: string;
  quoteDefeated: string;
}

export interface WorldVillainTheme {
  minionName: string;
  bruteName: string;
  rangedName: string;
  bossName: string;
  bodyColor: string;
  maskColor: string;
  eyeColor: string;
  accentColor: string;
  hasWings?: boolean;
  hasHalo?: boolean;
  hasCape?: boolean;
}

export interface AnimeWorld3DSpec {
  index: number; // 0..39
  id: string;
  name: string;
  series: string;
  landmark: WorldLandmarkStyle;
  weather: WorldWeather;
  // Terrain & Atmosphere
  groundPrimary: string;
  groundSecondary: string;
  groundHigh: string;
  pathColor: string;
  waterColor: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunColor: string;
  fogColor: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  treePrimary: string;
  treeSecondary: string;
  rockColor: string;
  terrainAmp: number;
  hasWater: boolean;
  moodIndex: number; // mapped into bleachAudio WORLD_MOODS (0..19)
  hero: CrossoverHeroSpec;
  villains: WorldVillainTheme;
}

export interface FriendSpec {
  id: FriendId;
  name: string;
  role: string;
  regionId: BleachRegionId;
  regionName: string;
  x: number;
  z: number;
  robeColor: string;
  hairColor: string;
  accentColor: string;
  beaconColor: string;
  quote: string;
  pleaQuote: string;
  rescuedReply: string;
  bondTitle: string;
}

export interface BleachStoryCard {
  name: string;
  role: string;
  quote: string;
  reply?: string;
  mood: 'plea' | 'rescue';
  color: string;
  rescuedCount: number;
  totalFriends: number;
}

export interface BleachMinimapEntity {
  x: number;
  z: number;
  kind:
    | 'friend_trapped'
    | 'friend_freed'
    | 'hollow'
    | 'boss'
    | 'puzzle'
    | 'orb'
    | 'chest'
    | 'hero_ally'
    | 'hero_rival'
    | 'portal'
    | 'surge'
    | 'informant'
    | 'waypoint';
  color: string;
  label?: string;
}

export interface BleachMapLake {
  x: number;
  z: number;
  radius: number;
  hasBridge: boolean;
  bridgeRot: number;
  name?: string;
}

export interface BleachMapHouse {
  x: number;
  z: number;
  kind: string;
}

export interface BleachDialogueChoice {
  id: 'next' | 'ask_lake' | 'ask_villain' | 'mark_route' | 'close';
  label: string;
  primary?: boolean;
}

export interface BleachDialogueState {
  informantId: number;
  speakerName: string;
  speakerTitle: string;
  chapterNumber: number;
  portraitSpec: CrossoverHeroSpec;
  lines: string[];
  lineIndex: number;
  directionHint: string;
  targetName: string;
  targetX: number;
  targetZ: number;
  extraReply: string | null;
  choices: BleachDialogueChoice[];
}

export interface BleachRoutePoint {
  x: number;
  z: number;
  label: string;
  done?: boolean;
  active?: boolean;
}

export interface BleachHudSnapshot {
  phase: BleachGamePhase;
  worldIndex: number;
  totalWorlds: number;
  worldName: string;
  worldSeries: string;
  worldCleared: boolean;
  clearedWorldIndices: number[];
  heroName: string;
  heroTitle: string;
  heroRole: CrossoverRole;
  heroHpPct: number;
  heroAlive: boolean;
  heroAccent: string;
  heroSpec: CrossoverHeroSpec;
  heroBioLine: string;
  heroMeleeName: string;
  heroBlastName: string;
  heroUltimateName: string;
  playingAsHero: boolean;
  activePlayerName: string;
  activeMeleeName: string;
  activeBlastName: string;
  activeUltimateName: string;
  activeDashName: string;
  activeAccentColor: string;
  weaponIndex: number;
  weaponName: string;
  weaponLevel: number;
  weaponColor: string;
  treasuresFound: number;
  totalTreasures: number;
  mapRevealed: boolean;
  mapLakes: BleachMapLake[];
  mapRiverPoints: { x: number; z: number }[];
  mapRiverHalfWidth: number;
  mapRiverName?: string;
  mapHouses: BleachMapHouse[];
  chapterNumber: number;
  chapterTitle: string;
  storyObjective: string;
  storyDirectionHint: string;
  storyTargetX: number;
  storyTargetZ: number;
  storyRoutePoints: BleachRoutePoint[];
  activeDialogue: BleachDialogueState | null;
  worldIntroVisible: boolean;
  villainSpec: CrossoverHeroSpec;
  villainName: string;
  villainTitle: string;
  villainArc: string;
  villainAttack: string;
  villainAlive: boolean;
  villainHpPct: number;
  villainEnraged: boolean;
  villainLeadingCount: number;
  hp: number;
  maxHp: number;
  reiatsu: number;
  maxReiatsu: number;
  stamina: number;
  maxStamina: number;
  bankaiCharge: number; // 0..100
  bankaiActive: boolean;
  bankaiTimeLeft: number;
  counterBuff: boolean;
  soulFever: boolean;
  perfectDodges: number;
  rescuedCount: number;
  totalFriends: number;
  puzzlesSolved: number;
  totalPuzzles: number;
  soulOrbs: number;
  hollowsDefeated: number;
  score: number;
  regionName: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  playerTrail: { x: number; z: number }[];
  horseX: number;
  horseZ: number;
  comboCount: number;
  lockTargetName: string | null;
  lockTargetHpPct: number;
  bossName: string | null;
  bossHpPct: number;
  bossEnraged: boolean;
  inCombat: boolean;
  damageFlash: number; // 0..1
  speedFlash: number; // 0..1
  slowMoActive: boolean;
  slowMoIntensity: number; // 0..1
  slowMoLabel: string | null;
  storyCard: BleachStoryCard | null;
  gamepadConnected: boolean;
  gamepadName: string | null;
  showIdleHint: boolean;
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
  isLocked: boolean;
  timeOfDay: number; // 0..1
  friends: {
    id: FriendId;
    name: string;
    regionName: string;
    rescued: boolean;
    distance: number;
    accentColor: string;
  }[];
  minimapEntities: BleachMinimapEntity[];
  elapsedSec: number;
}

export interface BleachInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  camLeft: boolean;
  camRight: boolean;
  jump: boolean;
  dash: boolean;
  attack: boolean;
  getsuga: boolean;
  bankai: boolean;
  interact: boolean;
  lockOn: boolean;
  sprint: boolean;
}
