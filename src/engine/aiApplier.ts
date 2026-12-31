import { CHARACTER_POSE_PRESETS } from './characterBuilder';
import {
  createCameraObject,
  createCharacterRigObject,
  createDefaultMaterial,
  createEmptyObject,
  createLightObject,
  createMeshObject,
  nextId,
} from './defaultScene';
import {
  AnimationSettings,
  CinemaSettings,
  CinemaShot,
  CompositePartSpec,
  InteractionMode,
  Keyframe,
  LightKind,
  MeshPrimitiveType,
  ModifierItem,
  ModifierType,
  PrincipledMaterial,
  RigPresetType,
  SceneObjectData,
  ViewportSettings,
  WorldSettings,
} from '../types/studio';
import { makeShotId } from './cinemaPresets';

export interface AIAddObjectInstruction {
  name: string;
  kind: 'mesh' | 'rig' | 'light' | 'camera' | 'empty';
  primitive?: MeshPrimitiveType;
  rigPreset?: RigPresetType;
  posePreset?: string;
  lightKind?: LightKind;
  lightColor?: string;
  lightIntensity?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  material?: Partial<PrincipledMaterial>;
  compositeParts?: CompositePartSpec[];
  modifiers?: Array<{
    type: ModifierType;
    levels?: number;
    count?: number;
    offsetX?: number;
    offsetY?: number;
    offsetZ?: number;
    axisX?: boolean;
    axisY?: boolean;
    axisZ?: boolean;
    strength?: number;
    frequency?: number;
    angle?: number;
    factor?: number;
  }>;
  animatePreset?: 'none' | 'turntable' | 'bounce' | 'float' | 'orbit';
}

export interface AIUpdateObjectInstruction {
  targetId?: string;
  targetName?: string;
  newName?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  posePreset?: string;
  material?: Partial<PrincipledMaterial>;
  addModifier?: AIAddObjectInstruction['modifiers'] extends Array<infer U> ? U : never;
  animatePreset?: 'none' | 'turntable' | 'bounce' | 'float' | 'orbit';
}

export interface AIStudioCommandResponse {
  summary: string;
  clearExisting?: boolean;
  addObjects?: AIAddObjectInstruction[];
  updateObjects?: AIUpdateObjectInstruction[];
  deleteTargetNames?: string[];
  updateWorld?: Partial<WorldSettings>;
  updateViewport?: {
    shading?: ViewportSettings['shading'];
    interactionMode?: InteractionMode;
    showGrid?: boolean;
  };
  addShots?: Array<{
    code: string;
    title: string;
    cameraPosition: [number, number, number];
    cameraTarget: [number, number, number];
    focalLength: number;
    startFrame?: number;
    endFrame?: number;
    notes?: string;
  }>;
  updateCinema?: Partial<CinemaSettings>;
  triggerPlayAnimation?: boolean;
  triggerRender?: boolean;
}

function buildAnimationPresetKeyframes(
  preset: 'none' | 'turntable' | 'bounce' | 'float' | 'orbit' | undefined,
  pos: [number, number, number],
  rot: [number, number, number],
  scale: [number, number, number],
  startFrame: number,
  endFrame: number,
): Keyframe[] {
  if (!preset || preset === 'none') return [];
  const mid = Math.round((startFrame + endFrame) / 2);

  if (preset === 'turntable') {
    return [
      { frame: startFrame, position: pos, rotation: rot, scale, interpolation: 'linear' },
      { frame: endFrame, position: pos, rotation: [rot[0], rot[1] + 360, rot[2]], scale, interpolation: 'linear' },
    ];
  }
  if (preset === 'bounce') {
    return [
      { frame: startFrame, position: pos, rotation: rot, scale, interpolation: 'smooth' },
      { frame: mid, position: [pos[0], pos[1] + 1.4, pos[2]], rotation: rot, scale, interpolation: 'smooth' },
      { frame: endFrame, position: pos, rotation: rot, scale, interpolation: 'smooth' },
    ];
  }
  if (preset === 'float') {
    return [
      { frame: startFrame, position: pos, rotation: rot, scale, interpolation: 'smooth' },
      { frame: mid, position: [pos[0], pos[1] + 0.45, pos[2]], rotation: [rot[0], rot[1] + 25, rot[2]], scale, interpolation: 'smooth' },
      { frame: endFrame, position: pos, rotation: rot, scale, interpolation: 'smooth' },
    ];
  }
  // orbit
  const r = Math.max(2.2, Math.hypot(pos[0], pos[2]));
  const q1 = Math.round(startFrame + (endFrame - startFrame) * 0.25);
  const q3 = Math.round(startFrame + (endFrame - startFrame) * 0.75);
  return [
    { frame: startFrame, position: [r, pos[1], 0], rotation: rot, scale, interpolation: 'linear' },
    { frame: q1, position: [0, pos[1], r], rotation: [rot[0], rot[1] + 90, rot[2]], scale, interpolation: 'linear' },
    { frame: mid, position: [-r, pos[1], 0], rotation: [rot[0], rot[1] + 180, rot[2]], scale, interpolation: 'linear' },
    { frame: q3, position: [0, pos[1], -r], rotation: [rot[0], rot[1] + 270, rot[2]], scale, interpolation: 'linear' },
    { frame: endFrame, position: [r, pos[1], 0], rotation: [rot[0], rot[1] + 360, rot[2]], scale, interpolation: 'linear' },
  ];
}

function makeModifierFromAI(m: NonNullable<AIAddObjectInstruction['modifiers']>[number]): ModifierItem {
  const names: Record<ModifierType, string> = {
    subdivision: 'Subdivision Surface',
    mirror: 'Mirror',
    array: 'Array',
    displace: 'Displace Wave',
    twist: 'Simple Deform: Twist',
    taper: 'Simple Deform: Taper',
    wireframe: 'Wireframe',
  };
  return {
    id: nextId('mod'),
    type: m.type,
    name: names[m.type] ?? m.type,
    enabled: true,
    levels: m.levels ?? 1,
    count: m.count ?? 3,
    offsetX: m.offsetX ?? 2.1,
    offsetY: m.offsetY ?? 0,
    offsetZ: m.offsetZ ?? 0,
    axisX: m.axisX ?? true,
    axisY: m.axisY ?? false,
    axisZ: m.axisZ ?? false,
    strength: m.strength ?? 0.2,
    frequency: m.frequency ?? 2.5,
    angle: m.angle ?? 60,
    factor: m.factor ?? 0.45,
  };
}

export function applyAICommandResponse(
  response: AIStudioCommandResponse,
  currentObjects: SceneObjectData[],
  animation: AnimationSettings,
  currentShots: CinemaShot[] = [],
): {
  nextObjects: SceneObjectData[];
  lastAddedId: string | null;
  nextShots: CinemaShot[];
} {
  let nextObjects = response.clearExisting ? [] : structuredClone(currentObjects);
  let lastAddedId: string | null = null;
  let nextShots = response.clearExisting && response.addShots?.length ? [] : structuredClone(currentShots);

  // 1. Delete requested objects
  if (response.deleteTargetNames && response.deleteTargetNames.length > 0) {
    const lowerTargets = new Set(response.deleteTargetNames.map((n) => n.toLowerCase()));
    nextObjects = nextObjects.filter((o) => !lowerTargets.has(o.name.toLowerCase()));
  }

  // 2. Update existing objects
  if (response.updateObjects) {
    for (const upd of response.updateObjects) {
      const idx = nextObjects.findIndex(
        (o) =>
          (upd.targetId && o.id === upd.targetId) ||
          (upd.targetName && o.name.toLowerCase() === upd.targetName.toLowerCase()),
      );
      if (idx < 0) continue;
      const obj = nextObjects[idx];
      if (upd.newName) obj.name = upd.newName;
      if (upd.position && upd.position.length === 3) obj.position = upd.position;
      if (upd.rotation && upd.rotation.length === 3) obj.rotation = upd.rotation;
      if (upd.scale && upd.scale.length === 3) obj.scale = upd.scale;
      if (upd.material) {
        obj.material = { ...obj.material, ...upd.material };
      }
      if (upd.posePreset && obj.kind === 'rig' && CHARACTER_POSE_PRESETS[upd.posePreset]) {
        obj.bonePoses = structuredClone(CHARACTER_POSE_PRESETS[upd.posePreset]);
      }
      if (upd.addModifier) {
        obj.modifiers = [...obj.modifiers, makeModifierFromAI(upd.addModifier)];
      }
      if (upd.animatePreset && upd.animatePreset !== 'none') {
        obj.keyframes = buildAnimationPresetKeyframes(
          upd.animatePreset,
          obj.position,
          obj.rotation,
          obj.scale,
          animation.startFrame,
          animation.endFrame,
        );
      }
    }
  }

  // 3. Add new objects
  if (response.addObjects) {
    for (const item of response.addObjects) {
      const pos: [number, number, number] =
        item.position && item.position.length === 3 ? item.position : [0, 0, 0];
      const rot: [number, number, number] =
        item.rotation && item.rotation.length === 3 ? item.rotation : [0, 0, 0];
      const scl: [number, number, number] =
        item.scale && item.scale.length === 3 ? item.scale : [1, 1, 1];

      let created: SceneObjectData;

      if (item.kind === 'rig') {
        created = createCharacterRigObject(item.rigPreset ?? 'humanoid', item.name, pos);
        if (item.posePreset && CHARACTER_POSE_PRESETS[item.posePreset]) {
          created.bonePoses = structuredClone(CHARACTER_POSE_PRESETS[item.posePreset]);
        }
      } else if (item.kind === 'light') {
        created = createLightObject(item.lightKind ?? 'point', item.name, pos);
        if (created.lightProps) {
          if (item.lightColor) created.lightProps.color = item.lightColor;
          if (typeof item.lightIntensity === 'number') {
            created.lightProps.intensity = item.lightIntensity;
          }
        }
      } else if (item.kind === 'camera') {
        created = createCameraObject(item.name, pos);
      } else if (item.kind === 'empty') {
        created = createEmptyObject(item.name, pos);
      } else {
        const prim: MeshPrimitiveType =
          item.compositeParts && item.compositeParts.length > 0
            ? 'composite'
            : (item.primitive ?? 'cube');
        created = createMeshObject(prim, item.name, pos, item.material);
        if (prim === 'composite' && item.compositeParts) {
          created.compositeParts = item.compositeParts;
        }
      }

      created.rotation = rot;
      created.scale = scl;
      if (item.material) {
        created.material = createDefaultMaterial({ ...created.material, ...item.material });
      }
      if (item.modifiers && item.modifiers.length > 0) {
        created.modifiers = item.modifiers.map(makeModifierFromAI);
      }
      if (item.animatePreset && item.animatePreset !== 'none') {
        created.keyframes = buildAnimationPresetKeyframes(
          item.animatePreset,
          created.position,
          created.rotation,
          created.scale,
          animation.startFrame,
          animation.endFrame,
        );
      }

      nextObjects.push(created);
      lastAddedId = created.id;
    }
  }

  // 4. Add AI storyboard camera shots
  if (response.addShots && response.addShots.length > 0) {
    const count = response.addShots.length;
    const span = Math.max(10, Math.floor((animation.endFrame - animation.startFrame + 1) / count));
    response.addShots.forEach((s, idx) => {
      const startFrame = s.startFrame ?? animation.startFrame + idx * span;
      const endFrame =
        s.endFrame ?? (idx === count - 1 ? animation.endFrame : startFrame + span - 1);
      nextShots.push({
        id: makeShotId(),
        code: s.code || `SH0${(nextShots.length + 1) * 10}`,
        title: s.title || 'AI Cinema Shot',
        cameraPosition:
          s.cameraPosition && s.cameraPosition.length === 3 ? s.cameraPosition : [5, 2.5, 6],
        cameraTarget:
          s.cameraTarget && s.cameraTarget.length === 3 ? s.cameraTarget : [0, 1.1, 0],
        focalLength: Math.max(16, Math.min(135, s.focalLength || 35)),
        startFrame,
        endFrame,
        notes: s.notes,
      });
    });
  }

  return { nextObjects, lastAddedId, nextShots };
}
