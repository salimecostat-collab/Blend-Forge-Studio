export type EldenBuildClass = 'vagabond' | 'spellblade' | 'paladin';

export type EldenPlayState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'YOU_DIED';

export type EldenEditorTool =
  | 'select'
  | 'stone'
  | 'wall'
  | 'pillar'
  | 'trap'
  | 'grace'
  | 'torch'
  | 'rune'
  | 'soldier'
  | 'knight'
  | 'boss'
  | 'spawn'
  | 'erase';

export type EldenTileKind = 'stone' | 'wall' | 'pillar' | 'trap' | 'bridge';

export interface EldenTile {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  elevation: number; // 2.2D oblique thickness (1..4)
  kind: EldenTileKind;
}

export interface EldenEnemy {
  id: string;
  name: string;
  title?: string;
  x: number;
  y: number;
  tier: 'soldier' | 'knight' | 'boss';
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  patrolRange: number;
  color: string;
}

export interface EldenGrace {
  id: string;
  name: string;
  x: number;
  y: number;
}

export interface EldenTorch {
  id: string;
  x: number;
  y: number;
  color: string;
}

export interface EldenRunePickup {
  id: string;
  x: number;
  y: number;
  amount: number;
}

export interface EldenTheme {
  skyTop: string;
  skyBottom: string;
  treeGlow: string;
  stoneTop: string;
  stoneSide: string;
  fogColor: string;
  accentGold: string;
  ashWeather: 'gold_ash' | 'scarlet_embers' | 'moon_mist' | 'none';
}

export interface EldenProject {
  id: string;
  title: string;
  subtitle: string;
  cols: number;
  rows: number;
  depthTilt: number; // 0.16..0.34 for 2.2D oblique projection
  buildClass: EldenBuildClass;
  spawn: { x: number; y: number };
  theme: EldenTheme;
  tiles: EldenTile[];
  graces: EldenGrace[];
  torches: EldenTorch[];
  runes: EldenRunePickup[];
  enemies: EldenEnemy[];
}
