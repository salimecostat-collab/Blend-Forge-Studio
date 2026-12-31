export type WorkspaceTab =
  | 'Layout'
  | 'Modeling'
  | 'Sculpting'
  | 'Shading'
  | 'Animation'
  | 'Cinema'
  | 'Pipeline'
  | 'Game2D'
  | 'Elden22D'
  | 'Spider25D'
  | 'Fighter2D'
  | 'Bleach3D'
  | 'Bleach25D'
  | 'SteamExport';

export type CinemaAspectRatio = '2.39:1' | '16:9' | '1.85:1' | '1:1';

export type CinemaLightingPreset =
  | 'pixar_studio'
  | 'golden_hour'
  | 'noir_silhouette'
  | 'scifi_neon';

export interface CinemaShot {
  id: string;
  code: string;
  title: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  focalLength: number; // 24, 35, 50, 85, 135 mm
  startFrame: number;
  endFrame: number;
  notes?: string;
}

export interface CinemaSettings {
  projectTitle: string;
  sequenceName: string;
  aspectRatio: CinemaAspectRatio;
  showLetterbox: boolean;
  showSafeGuides: boolean;
  showRuleOfThirds: boolean;
  focalLength: number;
  directorCutPlayback: boolean;
  activeShotId: string | null;
}

export interface VideoRenderProgress {
  active: boolean;
  currentFrame: number;
  totalFrames: number;
  shotCode: string;
  percent: number;
}

export type CinemaColorGrade =
  | 'aces_filmic'
  | 'pixar_warm'
  | 'disney_enchanted'
  | 'noir_contrast'
  | 'cyber_neon'
  | 'golden_hour';

export interface PostProcessSettings {
  colorGrade: CinemaColorGrade;
  contrast: number;
  saturation: number;
  bloomGlow: number;
  vignette: number;
  filmGrain: number;
  burnInLetterbox: boolean;
  titleCardFrames: number;
}

export interface CinemaVideoOutput {
  url: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  durationSec: number;
  colorGrade?: CinemaColorGrade;
  pipelineName?: string;
}

export type InteractionMode = 'object' | 'edit' | 'sculpt' | 'pose';

export type TransformTool = 'select' | 'cursor' | 'move' | 'rotate' | 'scale';

export type TransformSpace = 'global' | 'local';

export type ShadingMode = 'wireframe' | 'solid' | 'material' | 'rendered';

export type EditSelectMode = 'vertex' | 'edge' | 'face';

export type SculptBrushType = 'draw' | 'clay' | 'inflate' | 'smooth' | 'flatten' | 'pinch' | 'grab';

export type ProceduralTextureType =
  | 'none'
  | 'checker'
  | 'wood'
  | 'brushedMetal'
  | 'marble'
  | 'brick'
  | 'carbon'
  | 'grid'
  | 'fabric';

export type ObjectKind = 'mesh' | 'rig' | 'light' | 'camera' | 'empty';

export type MeshPrimitiveType =
  | 'cube'
  | 'sphere'
  | 'icosphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'plane'
  | 'torusKnot'
  | 'gear'
  | 'monkey'
  | 'tree'
  | 'car'
  | 'lamp'
  | 'archColumn'
  | 'composite';

export interface CompositePartSpec {
  shape: 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'icosphere';
  position: [number, number, number];
  rotation?: [number, number, number];
  scale: [number, number, number];
  color: string;
  metallic?: number;
  roughness?: number;
  emissionColor?: string;
  emissionStrength?: number;
}

export type RigPresetType = 'humanoid' | 'mech' | 'creature';

export type LightKind = 'point' | 'directional' | 'spot' | 'area';

export type ModifierType =
  | 'subdivision'
  | 'mirror'
  | 'array'
  | 'displace'
  | 'twist'
  | 'taper'
  | 'wireframe';

export interface ModifierItem {
  id: string;
  type: ModifierType;
  name: string;
  enabled: boolean;
  // Subdivision
  levels?: number;
  // Mirror
  axisX?: boolean;
  axisY?: boolean;
  axisZ?: boolean;
  mirrorOffset?: number;
  // Array
  count?: number;
  offsetX?: number;
  offsetY?: number;
  offsetZ?: number;
  // Displace
  strength?: number;
  frequency?: number;
  // Twist / Taper
  angle?: number;
  factor?: number;
}

export interface PrincipledMaterial {
  name: string;
  baseColor: string;
  metallic: number;
  roughness: number;
  ior: number;
  transmission: number;
  clearcoat: number;
  clearcoatRoughness: number;
  sheen: number;
  sheenColor: string;
  emissionColor: string;
  emissionStrength: number;
  opacity: number;
  flatShading: boolean;
  wireframe: boolean;
  textureType: ProceduralTextureType;
  textureScale: number;
  bumpScale: number;
}

export interface LightProperties {
  lightKind: LightKind;
  color: string;
  intensity: number;
  distance: number;
  angle: number; // degrees for spot
  penumbra: number;
  castShadow: boolean;
  width: number; // area
  height: number; // area
}

export interface CameraProperties {
  fov: number;
  near: number;
  far: number;
  focalLength: number;
}

export interface BonePose {
  rx: number;
  ry: number;
  rz: number;
  px?: number;
  py?: number;
  pz?: number;
}

export type BonePoseMap = Record<string, BonePose>;

export interface Keyframe {
  frame: number;
  position: [number, number, number];
  rotation: [number, number, number]; // degrees
  scale: [number, number, number];
  bonePoses?: BonePoseMap;
  interpolation: 'linear' | 'smooth' | 'step';
}

export interface SceneObjectData {
  id: string;
  name: string;
  kind: ObjectKind;
  primitive?: MeshPrimitiveType;
  compositeParts?: CompositePartSpec[];
  rigPreset?: RigPresetType;
  parentId: string | null;
  visible: boolean;
  renderVisible: boolean;
  locked: boolean;
  position: [number, number, number];
  rotation: [number, number, number]; // degrees
  scale: [number, number, number];
  material: PrincipledMaterial;
  modifiers: ModifierItem[];
  lightProps?: LightProperties;
  cameraProps?: CameraProperties;
  bonePoses?: BonePoseMap;
  keyframes: Keyframe[];
  // Custom vertex edits (serialized Float32Array positions for base mesh)
  customPositions?: number[];
  customNormals?: number[];
  customIndices?: number[];
}

export interface WorldSettings {
  backgroundColor: string;
  horizonColor: string;
  useGradientSky: boolean;
  environmentIntensity: number;
  fogEnabled: boolean;
  fogDensity: number;
  exposure: number;
  shadowsEnabled: boolean;
  ambientIntensity: number;
  renderWidth: number;
  renderHeight: number;
}

export interface ViewportSettings {
  shading: ShadingMode;
  showGrid: boolean;
  showAxes: boolean;
  showGizmos: boolean;
  showWireframeOverlay: boolean;
  showBones: boolean;
  showStats: boolean;
  isOrthographic: boolean;
  snapToGrid: boolean;
  snapIncrement: number;
}

export interface SculptSettings {
  brush: SculptBrushType;
  radius: number;
  strength: number;
  symmetryX: boolean;
  invert: boolean;
}

export interface AnimationSettings {
  currentFrame: number;
  startFrame: number;
  endFrame: number;
  fps: number;
  isPlaying: boolean;
  autoKeyframe: boolean;
}

export interface SceneStats {
  objects: number;
  meshes: number;
  vertices: number;
  triangles: number;
}

export type PropertiesTab = 'object' | 'modifiers' | 'material' | 'data' | 'world';

export type PipelinePhase = 'produce' | 'process' | 'master';

export type PipelineStageKind =
  | 'ai_concept'
  | 'blender_bridge'
  | 'scene_layout'
  | 'modeling'
  | 'modifiers'
  | 'sculpting'
  | 'rigging_pose'
  | 'shading'
  | 'lighting_world'
  | 'post_fx'
  | 'animation'
  | 'render_export'
  | 'custom_ai';

export interface PipelineStageNode {
  id: string;
  kind: PipelineStageKind;
  phase?: PipelinePhase;
  title: string;
  subtitle: string;
  enabled: boolean;
  status: 'idle' | 'active' | 'running' | 'completed' | 'bypassed';
  aiPrompt?: string;
  notes?: string;
  // Editable stage-level parameters synced with studio state
  params: Record<string, string | number | boolean>;
}

export interface PipelineProfile {
  id: string;
  name: string;
  category: 'Feature Film' | 'Blender Bridge' | 'Character Short' | 'Commercial' | 'Custom';
  description: string;
  aspectRatio: CinemaAspectRatio;
  defaultFps: number;
  defaultEndFrame: number;
  lightingPreset: CinemaLightingPreset;
  postProcess: PostProcessSettings;
  nodes: PipelineStageNode[];
}

