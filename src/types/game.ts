export type GameDimensionMode = '2d_platformer' | '25d_parallax' | '25d_isometric';

export type GamePlayState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type GameTileStyle = 'temple' | 'cyber' | 'nature' | 'volcanic';

export type GameWeatherEffect = 'none' | 'fireflies' | 'embers' | 'snow' | 'rain';

export type GamePowerupKind = 'shield' | 'speed' | 'magnet';

export type GameDecorKind = 'crystal' | 'tree' | 'lantern' | 'column';

export type GameEditorTool =
  | 'select'
  | 'block'
  | 'pillar'
  | 'moving'
  | 'bounce'
  | 'hazard'
  | 'checkpoint'
  | 'coin'
  | 'powerup'
  | 'decor'
  | 'enemy'
  | 'spawn'
  | 'goal'
  | 'erase';

export type GameTileKind =
  | 'solid'
  | 'pillar'
  | 'bounce'
  | 'hazard'
  | 'moving'
  | 'checkpoint';

export interface GameBlock {
  id: string;
  x: number; // grid col (0..cols-1)
  y: number; // 2D: row (0..rows-1) from top; Isometric: z grid row (0..rows-1)
  w: number; // width in tiles
  h: number; // 2D height in tiles; Isometric depth in z tiles
  elevation: number; // 2.5D extrusion height (1..5 levels)
  kind: GameTileKind;
  color?: string;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
}

export interface GameCoin {
  id: string;
  x: number;
  y: number;
  elevation: number;
  value: number;
  color?: string;
}

export interface GamePowerup {
  id: string;
  x: number;
  y: number;
  elevation: number;
  kind: GamePowerupKind;
}

export interface GameDecor {
  id: string;
  x: number;
  y: number;
  elevation: number;
  kind: GameDecorKind;
  color?: string;
}

export interface GameEnemy {
  id: string;
  name: string;
  x: number;
  y: number;
  elevation: number;
  patrolRange: number;
  speed: number;
  axis: 'x' | 'y';
  color: string;
}

export interface GameTheme {
  skyTop: string;
  skyBottom: string;
  gridColor: string;
  blockTop: string;
  blockSide: string;
  blockAccent: string;
  heroColor: string;
  heroAccent: string;
  fogGlow: string;
  tileStyle?: GameTileStyle;
  weather?: GameWeatherEffect;
}

export interface GamePhysicsConfig {
  gravity: number;
  moveSpeed: number;
  jumpForce: number;
  depthScale25D: number;
  doubleJump: boolean;
  dashEnabled?: boolean;
}

export interface GameProject {
  id: string;
  title: string;
  subtitle: string;
  mode: GameDimensionMode;
  cols: number;
  rows: number;
  spawn: { x: number; y: number; elevation: number };
  goal: { x: number; y: number; elevation: number };
  theme: GameTheme;
  physics: GamePhysicsConfig;
  blocks: GameBlock[];
  coins: GameCoin[];
  enemies: GameEnemy[];
  powerups?: GamePowerup[];
  decors?: GameDecor[];
}
