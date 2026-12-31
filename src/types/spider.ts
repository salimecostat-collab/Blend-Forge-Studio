export type SpiderSuitId = 'classic' | 'miles' | 'gwen' | 'symbiote' | 'miguel2099' | 'iron';

export type SpiderDistrictThemeId =
  | 'sunset'
  | 'rain_night'
  | 'dawn'
  | 'cyber_lab'
  | 'storm_bridge'
  | 'symbiote_hive'
  | 'mirrorverse'
  | 'refinery_inferno'
  | 'arctic_spire'
  | 'golden_citadel';

export type SpiderGameMode = 'campaign' | 'patrol' | 'timetrial';

export type SpiderPlayState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type SpiderPuzzleKind =
  | 'circuit_sequence'
  | 'shield_pylons'
  | 'illusion_reveal'
  | 'bomb_cipher';

export type SpiderArchitectureStyle =
  | 'art_deco'
  | 'pagoda_cyber'
  | 'mansard_paris'
  | 'sandstone_pyramid'
  | 'gothic_clock'
  | 'terrace_tropical'
  | 'futurist_glass'
  | 'roman_colonnade'
  | 'bauhaus_steel'
  | 'onion_citadel'
  | 'imperial_spire'
  | 'marble_dome'
  | 'aztec_stepped'
  | 'harbor_sail'
  | 'hanok_neon'
  | 'aurora_glass'
  | 'acropolis_marble'
  | 'bosphorus_dome'
  | 'nordic_timber'
  | 'orbital_monolith';

export type SpiderLandmarkKind =
  | 'empire_state'
  | 'mt_fuji_torii'
  | 'eiffel_tower'
  | 'giza_pyramids'
  | 'big_ben'
  | 'sugarloaf_peak'
  | 'burj_spire'
  | 'colosseum'
  | 'tv_tower'
  | 'kremlin_domes'
  | 'oriental_pearl'
  | 'taj_mahal'
  | 'chichen_pyramid'
  | 'opera_sails'
  | 'namsan_tower'
  | 'cn_tower'
  | 'parthenon'
  | 'minarets_bridge'
  | 'aurora_fjords'
  | 'orbital_ring';

export type SpiderTrapKind =
  | 'laser_tripwire'
  | 'electric_coil'
  | 'cryo_vent'
  | 'fire_vent'
  | 'saw_blade'
  | 'symbiote_thorn';

export type SpiderWeaponStyle =
  | 'seismic_wave'
  | 'cyber_shuriken'
  | 'pumpkin_bomb'
  | 'venom_acid'
  | 'tesla_arc'
  | 'magma_shell'
  | 'mirage_orb'
  | 'cryo_lance'
  | 'symbiote_blade'
  | 'plasma_beam'
  | 'thunderbolt'
  | 'boomerang_disc'
  | 'chakra_ring'
  | 'scimitar_arc'
  | 'solar_ankh';

export type SpiderBossArchetype =
  | 'liberty_titan'
  | 'shogun_samurai'
  | 'napoleon_emperor'
  | 'pharaoh_anubis'
  | 'king_arthur'
  | 'carnival_jaguar'
  | 'falcon_sovereign'
  | 'emperor_caesar'
  | 'kaiser_barbarossa'
  | 'tsar_frost'
  | 'sun_wukong'
  | 'maharaja_chakra'
  | 'quetzal_luchador'
  | 'outback_hunter'
  | 'admiral_yi'
  | 'mountie_titan'
  | 'zeus_olympus'
  | 'sultan_ottoman'
  | 'thor_viking'
  | 'kronos_omega';


export type SpiderMissionKind =
  | 'reach_and_boss'
  | 'puzzle_gate_boss'
  | 'bomb_defusal_boss'
  | 'drone_purge_boss';

export interface SpiderSuitSpec {
  id: SpiderSuitId;
  characterName: string;
  suitName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentGlow: string;
  eyeColor: string;
  webColor: string;
  maxHp: number;
  swingBoost: number;
  zipImpulse: number;
  attackPower: number;
  hasCapeOrWings?: boolean;
  bioElectric?: boolean;
}

export interface SpiderDistrictTheme {
  id: SpiderDistrictThemeId;
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunOrMoonColor: string;
  farBuildingColor: string;
  midBuildingFront: string;
  midBuildingSide: string;
  rooftopFront: string;
  rooftopSide: string;
  rooftopTop: string;
  windowGlow: string;
  neonAccent: string;
  fogTint: string;
  rain: boolean;
  embers?: boolean;
  snow?: boolean;
  lightning?: boolean;
  aurora?: boolean;
}

export interface SpiderLevelConfig {
  level: number; // 1..20
  title: string;
  country: string;
  city: string;
  districtName: string;
  themeId: SpiderDistrictThemeId;
  architectureStyle: SpiderArchitectureStyle;
  landmarkKind: SpiderLandmarkKind;
  trapKind: SpiderTrapKind;
  trapLabel: string;
  weaponStyle: SpiderWeaponStyle;
  weaponLabel: string;
  factionName: string;
  factionColor: string;
  recommendedSuit: SpiderSuitId;
  missionKind: SpiderMissionKind;
  missionLabel: string;
  puzzleKind: SpiderPuzzleKind;
  puzzlePropName: string;
  puzzleHint: string;
  puzzleStepCount: number;
  lengthMeters: number;
  enemyDensity: number;
  enemyMix: Array<'drone' | 'thug' | 'sniper' | 'symbiote_spawn' | 'turret'>;
  bossName: string;
  bossTitle: string;
  bossArchetype: SpiderBossArchetype;
  bossBaseHp: number;
  bossColor: string;
  difficultyMultiplier: number; // 1.012 ^ (level - 1)
  storyBrief: string;
}

export interface SpiderBuilding {
  id: string;
  x: number;
  w: number;
  topY: number;
  frontColor: string;
  sideColor: string;
  architectureStyle: SpiderArchitectureStyle;
  hasWaterTower: boolean;
  hasSpire: boolean;
  hasBillboard: boolean;
  billboardText: string;
  billboardColor: string;
  hasHelipad: boolean;
  anchorX: number;
  anchorY: number;
  windowSeed: number;
}

export interface SpiderRooftopTrap {
  id: string;
  kind: SpiderTrapKind;
  x: number;
  y: number;
  phase: number;
  damage: number;
}

export interface SpiderPuzzleNode {
  id: string;
  kind: SpiderPuzzleKind;
  propName: string;
  x: number;
  y: number;
  orderIndex: number;
  label: string;
  color: string;
  activated: boolean;
  isDecoy?: boolean;
  gateX: number;
}

export interface SpiderLaserGate {
  id: string;
  x: number;
  topY: number;
  unlocked: boolean;
  puzzleLabel: string;
}

export interface SpiderEnemy {
  id: string;
  kind: 'drone' | 'thug' | 'sniper' | 'symbiote_spawn' | 'turret' | 'boss';
  bossArchetype?: SpiderBossArchetype;
  weaponStyle: SpiderWeaponStyle;
  factionColor: string;
  name?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  webbedTimer: number;
  attackTimer: number;
  telegraphTimer: number;
  originX: number;
  originY: number;
  hitFlash: number;
  alive: boolean;
  color: string;
}

export interface SpiderCollectible {
  id: string;
  kind: 'ring' | 'token' | 'medkit';
  x: number;
  y: number;
  collected: boolean;
  pulse: number;
}

export interface SpiderProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  kind:
    | 'web_bolt'
    | 'bio_bolt'
    | SpiderWeaponStyle;
  radius: number;
  damage: number;
  life: number;
  color: string;
  spin: number;
}

export interface SpiderHudSnapshot {
  hp: number;
  maxHp: number;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number;
  speedMph: number;
  distanceM: number;
  targetDistanceM: number;
  timeRemaining: number;
  tokensCollected: number;
  puzzleProgress: string;
  puzzleHint: string;
  countryLabel: string;
  bossName: string | null;
  bossTitle: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  spiderSenseActive: boolean;
  callout: string | null;
}
