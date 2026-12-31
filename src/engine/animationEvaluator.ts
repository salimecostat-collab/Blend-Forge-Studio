import { BonePoseMap, Keyframe, SceneObjectData } from '../types/studio';

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface EvaluatedTransform {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  bonePoses?: BonePoseMap;
}

export function evaluateObjectAtFrame(
  obj: SceneObjectData,
  frame: number,
): EvaluatedTransform {
  const kfs = obj.keyframes;
  if (!kfs || kfs.length === 0) {
    return {
      position: obj.position,
      rotation: obj.rotation,
      scale: obj.scale,
      bonePoses: obj.bonePoses,
    };
  }

  const sorted = [...kfs].sort((a, b) => a.frame - b.frame);
  if (frame <= sorted[0].frame) {
    return {
      position: sorted[0].position,
      rotation: sorted[0].rotation,
      scale: sorted[0].scale,
      bonePoses: sorted[0].bonePoses ?? obj.bonePoses,
    };
  }
  const last = sorted[sorted.length - 1];
  if (frame >= last.frame) {
    return {
      position: last.position,
      rotation: last.rotation,
      scale: last.scale,
      bonePoses: last.bonePoses ?? obj.bonePoses,
    };
  }

  let k0: Keyframe = sorted[0];
  let k1: Keyframe = last;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (frame >= sorted[i].frame && frame <= sorted[i + 1].frame) {
      k0 = sorted[i];
      k1 = sorted[i + 1];
      break;
    }
  }

  const span = Math.max(1, k1.frame - k0.frame);
  let t = (frame - k0.frame) / span;
  if (k0.interpolation === 'step') {
    t = 0;
  } else if (k0.interpolation === 'smooth') {
    t = smoothstep(t);
  }

  const position: [number, number, number] = [
    lerp(k0.position[0], k1.position[0], t),
    lerp(k0.position[1], k1.position[1], t),
    lerp(k0.position[2], k1.position[2], t),
  ];
  const rotation: [number, number, number] = [
    lerp(k0.rotation[0], k1.rotation[0], t),
    lerp(k0.rotation[1], k1.rotation[1], t),
    lerp(k0.rotation[2], k1.rotation[2], t),
  ];
  const scale: [number, number, number] = [
    lerp(k0.scale[0], k1.scale[0], t),
    lerp(k0.scale[1], k1.scale[1], t),
    lerp(k0.scale[2], k1.scale[2], t),
  ];

  let bonePoses: BonePoseMap | undefined = obj.bonePoses;
  if (k0.bonePoses || k1.bonePoses) {
    const merged: BonePoseMap = {};
    const names = new Set([
      ...Object.keys(k0.bonePoses ?? {}),
      ...Object.keys(k1.bonePoses ?? {}),
    ]);
    names.forEach((bName) => {
      const b0 = k0.bonePoses?.[bName] ?? { rx: 0, ry: 0, rz: 0 };
      const b1 = k1.bonePoses?.[bName] ?? { rx: 0, ry: 0, rz: 0 };
      merged[bName] = {
        rx: lerp(b0.rx, b1.rx, t),
        ry: lerp(b0.ry, b1.ry, t),
        rz: lerp(b0.rz, b1.rz, t),
      };
    });
    bonePoses = merged;
  }

  return { position, rotation, scale, bonePoses };
}
