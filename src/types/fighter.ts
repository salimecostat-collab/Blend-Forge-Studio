export type FighterUniverse = 'marvel' | 'dc' | 'streetfighter';

export type FighterId =
  // Marvel (14)
  | 'spiderman'
  | 'ironman'
  | 'captainamerica'
  | 'thor'
  | 'hulk'
  | 'wolverine'
  | 'blackpanther'
  | 'doctorstrange'
  | 'venom'
  | 'goblin'
  | 'thanos'
  | 'loki'
  | 'magneto'
  | 'doctordoom'
  // DC (14)
  | 'batman'
  | 'superman'
  | 'wonderwoman'
  | 'flash'
  | 'greenlantern'
  | 'aquaman'
  | 'cyborg'
  | 'shazam'
  | 'joker'
  | 'bane'
  | 'darkseid'
  | 'lexluthor'
  | 'harleyquinn'
  | 'deathstroke'
  // Street Fighter (12)
  | 'ryu'
  | 'ken'
  | 'chunli'
  | 'guile'
  | 'cammy'
  | 'blanka'
  | 'dhalsim'
  | 'mbison'
  | 'akuma'
  | 'vega'
  | 'sagat'
  | 'zangief';

export type FighterAlignment = 'hero' | 'villain';

export type FighterStageId =
  | 'gotham_rooftop'
  | 'metropolis_skyline'
  | 'brooklyn_bridge'
  | 'asgard_bifrost'
  | 'titan_ruins'
  | 'suzaku_castle'
  | 'shadaloo_base';

export type FighterMode = 'vs_ai' | 'vs_p2' | 'arcade';

export type FighterDifficulty = 'easy' | 'normal' | 'hard';

export type FighterPhase = 'SELECT' | 'INTRO' | 'FIGHT' | 'ROUND_END' | 'MATCH_END';

export type FighterAction =
  | 'idle'
  | 'walk_f'
  | 'walk_b'
  | 'crouch'
  | 'jump'
  | 'dash'
  | 'block'
  | 'light'
  | 'heavy'
  | 'kick'
  | 'special'
  | 'super'
  | 'hit'
  | 'knockdown'
  | 'victory';

export type FighterProjectileKind =
  | 'web'
  | 'batarang'
  | 'repulsor'
  | 'shield'
  | 'heat_vision'
  | 'mjolnir'
  | 'claw_wave'
  | 'mystic_ring'
  | 'lasso_arc'
  | 'speed_bolt'
  | 'lantern_blast'
  | 'trident_wave'
  | 'plasma'
  | 'lightning_orb'
  | 'card'
  | 'tendril'
  | 'pumpkin'
  | 'power_wave'
  | 'shock_boulder'
  | 'scepter_bolt'
  | 'mag_pulse'
  | 'doom_blast'
  | 'omega_beam'
  | 'mallet_boom'
  | 'hadouken'
  | 'shoryu_fire'
  | 'kiko_ken'
  | 'sonic_boom'
  | 'yoga_fire'
  | 'psycho_orb'
  | 'tiger_shot';

export interface FighterProfile {
  id: FighterId;
  name: string;
  title: string;
  universe: FighterUniverse;
  alignment: FighterAlignment;
  maxHp: number;
  walkSpeed: number;
  jumpForce: number;
  power: number;
  defense: number;
  scale: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  eyeColor: string;
  projectileKind: FighterProjectileKind;
  specialName: string;
  superName: string;
  winQuote: string;
  reach: number;
}

export interface FighterStageSpec {
  id: FighterStageId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  moonColor: string;
  farCityColor: string;
  midCityColor: string;
  floorTop: string;
  floorEdge: string;
  floorAccent: string;
  weather: 'rain' | 'embers' | 'aurora' | 'sakura' | 'clear';
  glowColor: string;
}

export interface FighterInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  light: boolean;
  heavy: boolean;
  kick: boolean;
  special: boolean;
  super: boolean;
  dash: boolean;
}

export interface FighterAfterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  alpha: number;
  color: string;
  action: FighterAction;
}

export interface FighterEntity {
  slot: 0 | 1;
  id: FighterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  displayHp: number;
  maxHp: number;
  superMeter: number;
  roundsWon: number;
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  attackHitDone: boolean;
  hitStun: number;
  blockStun: number;
  hitFlash: number;
  invulnTimer: number;
  grounded: boolean;
  crouching: boolean;
  dashCooldown: number;
  specialCooldown: number;
  comboCount: number;
  comboTimer: number;
  animTime: number;
  aiThinkTimer: number;
  aiPlan: 'approach' | 'retreat' | 'pressure' | 'jump_in' | 'zone' | 'guard';
  afterimages: FighterAfterimage[];
  prevLight: boolean;
  prevHeavy: boolean;
  prevKick: boolean;
  prevSpecial: boolean;
  prevSuper: boolean;
  prevDash: boolean;
  prevUp: boolean;
}

export interface FighterProjectile {
  id: number;
  owner: 0 | 1;
  kind: FighterProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  accent: string;
  life: number;
  rot: number;
  isSuper?: boolean;
  gravity?: number;
}

export interface FighterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  ring?: boolean;
  spark?: boolean;
}

export interface FighterFloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface FighterRuntimeState {
  phase: FighterPhase;
  mode: FighterMode;
  difficulty: FighterDifficulty;
  stageId: FighterStageId;
  round: number;
  roundTimer: number;
  phaseTimer: number;
  bannerText: string;
  bannerSub: string;
  winnerSlot: 0 | 1 | 'draw' | null;
  hitStop: number;
  screenShake: number;
  superFlashTimer: number;
  superFlashColor: string;
  superFlashOwner: 0 | 1 | null;
  superFlashName: string;
  elapsed: number;
  nextProjectileId: number;
  camX: number;
  camZoom: number;
  arcadeIndex: number;
  arcadeOrder: FighterId[];
  score: number;
  fighters: [FighterEntity, FighterEntity];
  projectiles: FighterProjectile[];
  particles: FighterParticle[];
  floatingTexts: FighterFloatingText[];
  rainDrops: { x: number; y: number; len: number; speed: number }[];
  sfxQueue: string[];
  koSlowMo: number;
}

export interface FighterHudSnapshot {
  phase: FighterPhase;
  mode: FighterMode;
  stageId: FighterStageId;
  round: number;
  roundTimer: number;
  bannerText: string;
  bannerSub: string;
  winnerSlot: 0 | 1 | 'draw' | null;
  arcadeIndex: number;
  arcadeTotal: number;
  score: number;
  p1: {
    id: FighterId;
    name: string;
    universe: FighterUniverse;
    hp: number;
    displayHp: number;
    maxHp: number;
    superMeter: number;
    roundsWon: number;
    comboCount: number;
  };
  p2: {
    id: FighterId;
    name: string;
    universe: FighterUniverse;
    hp: number;
    displayHp: number;
    maxHp: number;
    superMeter: number;
    roundsWon: number;
    comboCount: number;
  };
}
