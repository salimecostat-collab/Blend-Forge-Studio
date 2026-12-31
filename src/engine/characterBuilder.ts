import * as THREE from 'three';
import { BonePoseMap, RigPresetType } from '../types/studio';

export interface CharacterRigResult {
  root: THREE.Group;
  bones: Record<string, THREE.Object3D>;
  boneHelperGroup: THREE.Group;
}

export const RIG_BONE_NAMES = [
  'Hips',
  'Spine',
  'Chest',
  'Neck',
  'Head',
  'UpperArm_L',
  'Forearm_L',
  'Hand_L',
  'UpperArm_R',
  'Forearm_R',
  'Hand_R',
  'Thigh_L',
  'Shin_L',
  'Foot_L',
  'Thigh_R',
  'Shin_R',
  'Foot_R',
] as const;

export const CHARACTER_POSE_PRESETS: Record<string, BonePoseMap> = {
  'T-Pose': {
    Hips: { rx: 0, ry: 0, rz: 0, px: 0, py: 0, pz: 0 },
    Spine: { rx: 0, ry: 0, rz: 0 },
    Chest: { rx: 0, ry: 0, rz: 0 },
    Neck: { rx: 0, ry: 0, rz: 0 },
    Head: { rx: 0, ry: 0, rz: 0 },
    UpperArm_L: { rx: 0, ry: 0, rz: 0 },
    Forearm_L: { rx: 0, ry: 0, rz: 0 },
    UpperArm_R: { rx: 0, ry: 0, rz: 0 },
    Forearm_R: { rx: 0, ry: 0, rz: 0 },
    Thigh_L: { rx: 0, ry: 0, rz: 0 },
    Shin_L: { rx: 0, ry: 0, rz: 0 },
    Thigh_R: { rx: 0, ry: 0, rz: 0 },
    Shin_R: { rx: 0, ry: 0, rz: 0 },
  },
  'Relaxed Idle': {
    Hips: { rx: 0, ry: 4, rz: 0 },
    Spine: { rx: 3, ry: -2, rz: 0 },
    Chest: { rx: -2, ry: -2, rz: 0 },
    Head: { rx: 4, ry: 5, rz: 0 },
    UpperArm_L: { rx: 6, ry: 0, rz: -68 },
    Forearm_L: { rx: -18, ry: 0, rz: -12 },
    UpperArm_R: { rx: 4, ry: 0, rz: 68 },
    Forearm_R: { rx: -16, ry: 0, rz: 12 },
    Thigh_L: { rx: -4, ry: 4, rz: -3 },
    Shin_L: { rx: 8, ry: 0, rz: 0 },
    Thigh_R: { rx: 3, ry: -4, rz: 3 },
    Shin_R: { rx: 4, ry: 0, rz: 0 },
  },
  'Heroic Stance': {
    Hips: { rx: -3, ry: -18, rz: 0 },
    Spine: { rx: 5, ry: 8, rz: 0 },
    Chest: { rx: -6, ry: 12, rz: 0 },
    Head: { rx: 2, ry: -8, rz: 0 },
    UpperArm_L: { rx: 14, ry: 12, rz: -56 },
    Forearm_L: { rx: -38, ry: 0, rz: -10 },
    UpperArm_R: { rx: -15, ry: -10, rz: 52 },
    Forearm_R: { rx: -48, ry: 0, rz: 18 },
    Thigh_L: { rx: -14, ry: 6, rz: -8 },
    Shin_L: { rx: 20, ry: 0, rz: 0 },
    Thigh_R: { rx: 16, ry: -8, rz: 8 },
    Shin_R: { rx: 12, ry: 0, rz: 0 },
  },
  'Friendly Wave': {
    Hips: { rx: 0, ry: 10, rz: 0 },
    Spine: { rx: 2, ry: 4, rz: -3 },
    Chest: { rx: -3, ry: 6, rz: -4 },
    Head: { rx: -5, ry: -8, rz: 6 },
    UpperArm_L: { rx: 8, ry: 0, rz: -70 },
    Forearm_L: { rx: -15, ry: 0, rz: -8 },
    UpperArm_R: { rx: -12, ry: 15, rz: -52 },
    Forearm_R: { rx: 0, ry: 0, rz: -85 },
    Hand_R: { rx: 0, ry: 0, rz: 15 },
    Thigh_L: { rx: -3, ry: 3, rz: -2 },
    Shin_L: { rx: 6, ry: 0, rz: 0 },
    Thigh_R: { rx: 2, ry: -4, rz: 2 },
    Shin_R: { rx: 4, ry: 0, rz: 0 },
  },
  'Run Stride': {
    Hips: { rx: 10, ry: 0, rz: 0 },
    Spine: { rx: 8, ry: 10, rz: 0 },
    Chest: { rx: 6, ry: 12, rz: 0 },
    Head: { rx: -12, ry: -10, rz: 0 },
    UpperArm_L: { rx: -45, ry: 0, rz: -64 },
    Forearm_L: { rx: -70, ry: 0, rz: 0 },
    UpperArm_R: { rx: 38, ry: 0, rz: 64 },
    Forearm_R: { rx: -65, ry: 0, rz: 0 },
    Thigh_L: { rx: 42, ry: 0, rz: 0 },
    Shin_L: { rx: 48, ry: 0, rz: 0 },
    Thigh_R: { rx: -48, ry: 0, rz: 0 },
    Shin_R: { rx: 35, ry: 0, rz: 0 },
  },
};

function createBoneOctahedron(length: number, radius = 0.055): THREE.Mesh {
  const geo = new THREE.OctahedronGeometry(radius, 0);
  geo.scale(1, length / (radius * 2), 1);
  geo.translate(0, length * 0.5, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    wireframe: true,
    depthTest: false,
    transparent: true,
    opacity: 0.78,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 999;
  mesh.userData.isBoneHelper = true;
  return mesh;
}

/**
 * Constructs an articulated, poseable 3D character rig with distinct multi-part geometry
 * and realistic PBR materials (primary suit/body, secondary armor/accent, visor/eyes).
 */
export function buildCharacterRig(
  preset: RigPresetType,
  primaryMat: THREE.MeshPhysicalMaterial,
  objectId: string,
): CharacterRigResult {
  const root = new THREE.Group();
  const bones: Record<string, THREE.Object3D> = {};
  const boneHelperGroup = new THREE.Group();

  const isMech = preset === 'mech';
  const isCreature = preset === 'creature';

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: isMech ? 0x262b34 : isCreature ? 0x3b4d3b : 0x2d3542,
    roughness: isMech ? 0.35 : 0.78,
    metalness: isMech ? 0.82 : 0.1,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: isMech ? 0xe57324 : isCreature ? 0xc29b61 : 0x4772b3,
    roughness: 0.32,
    metalness: isMech ? 0.65 : 0.25,
  });

  const visorMat = new THREE.MeshStandardMaterial({
    color: isMech ? 0x38bdf8 : 0x111827,
    emissive: isMech ? 0x0ea5e9 : 0x000000,
    emissiveIntensity: isMech ? 1.4 : 0,
    roughness: 0.12,
    metalness: 0.9,
  });

  const registerBone = (name: string, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const bone = new THREE.Group();
    bone.name = name;
    bone.position.set(x, y, z);
    bone.userData.studioId = objectId;
    bone.userData.boneName = name;
    parent.add(bone);
    bones[name] = bone;
    return bone;
  };

  const addMeshPart = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    boneName: string,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.studioId = objectId;
    m.userData.boneName = boneName;
    parent.add(m);
    return m;
  };

  // Grounded Hips at Y = 0.96 so feet rest at Y = 0
  const hips = registerBone('Hips', root, 0, isCreature ? 0.72 : 0.96, 0);
  addMeshPart(
    hips,
    isMech ? new THREE.BoxGeometry(0.42, 0.22, 0.26) : new THREE.CapsuleGeometry(0.16, 0.14, 6, 14),
    secondaryMat,
    0,
    0,
    0,
    'Hips',
  );
  if (!isMech) {
    // Rotate pelvis capsule horizontally
    hips.children[hips.children.length - 1].rotation.z = Math.PI / 2;
  }

  // Spine & Chest
  const spine = registerBone('Spine', hips, 0, 0.14, 0);
  addMeshPart(
    spine,
    isMech ? new THREE.CylinderGeometry(0.16, 0.14, 0.24, 12) : new THREE.CylinderGeometry(0.15, 0.14, 0.24, 14),
    secondaryMat,
    0,
    0.1,
    0,
    'Spine',
  );

  const chest = registerBone('Chest', spine, 0, 0.22, 0);
  addMeshPart(
    chest,
    isMech ? new THREE.BoxGeometry(0.56, 0.38, 0.34) : new THREE.CapsuleGeometry(0.21, 0.22, 8, 16),
    primaryMat,
    0,
    0.18,
    0,
    'Chest',
  );
  // Chest emblem / armor accent
  addMeshPart(
    chest,
    new THREE.BoxGeometry(0.22, 0.14, 0.08),
    accentMat,
    0,
    0.22,
    isMech ? 0.18 : 0.19,
    'Chest',
  );

  if (isMech) {
    // Jetpack Thruster on Mech back
    addMeshPart(chest, new THREE.BoxGeometry(0.32, 0.3, 0.16), secondaryMat, 0, 0.18, -0.22, 'Chest');
  }

  // Neck & Head
  const neck = registerBone('Neck', chest, 0, 0.4, 0);
  addMeshPart(neck, new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12), secondaryMat, 0, 0.05, 0, 'Neck');

  const head = registerBone('Head', neck, 0, 0.1, 0);
  if (isCreature) {
    addMeshPart(head, new THREE.SphereGeometry(0.2, 18, 16), primaryMat, 0, 0.15, 0.04, 'Head');
    // Snout & Ears
    addMeshPart(head, new THREE.ConeGeometry(0.11, 0.24, 10), accentMat, 0, 0.12, 0.24, 'Head').rotation.x = Math.PI / 2;
    addMeshPart(head, new THREE.ConeGeometry(0.07, 0.22, 8), accentMat, -0.14, 0.34, -0.02, 'Head').rotation.z = 0.25;
    addMeshPart(head, new THREE.ConeGeometry(0.07, 0.22, 8), accentMat, 0.14, 0.34, -0.02, 'Head').rotation.z = -0.25;
    addMeshPart(head, new THREE.SphereGeometry(0.04, 8, 8), visorMat, -0.08, 0.18, 0.2, 'Head');
    addMeshPart(head, new THREE.SphereGeometry(0.04, 8, 8), visorMat, 0.08, 0.18, 0.2, 'Head');
  } else if (isMech) {
    addMeshPart(head, new THREE.BoxGeometry(0.28, 0.26, 0.28), primaryMat, 0, 0.14, 0, 'Head');
    addMeshPart(head, new THREE.BoxGeometry(0.24, 0.08, 0.06), visorMat, 0, 0.16, 0.14, 'Head');
    addMeshPart(head, new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), accentMat, 0.15, 0.24, -0.04, 'Head');
  } else {
    // Stylized Humanoid Head
    addMeshPart(head, new THREE.SphereGeometry(0.17, 20, 16), primaryMat, 0, 0.16, 0, 'Head');
    addMeshPart(head, new THREE.BoxGeometry(0.2, 0.07, 0.06), visorMat, 0, 0.17, 0.145, 'Head');
    addMeshPart(head, new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), accentMat, 0, 0.18, -0.01, 'Head');
  }

  // Arms Builder (Left = -X, Right = +X in T-Pose extending horizontally)
  const buildArm = (side: 'L' | 'R') => {
    const dir = side === 'L' ? -1 : 1;
    const upper = registerBone(`UpperArm_${side}`, chest, dir * 0.31, 0.3, 0);

    // Shoulder Pad
    addMeshPart(
      upper,
      isMech ? new THREE.BoxGeometry(0.18, 0.16, 0.2) : new THREE.SphereGeometry(0.095, 14, 12),
      accentMat,
      0,
      0,
      0,
      `UpperArm_${side}`,
    );

    const upperMesh = addMeshPart(
      upper,
      isMech ? new THREE.BoxGeometry(0.28, 0.11, 0.11) : new THREE.CapsuleGeometry(0.065, 0.2, 6, 12),
      primaryMat,
      dir * 0.16,
      0,
      0,
      `UpperArm_${side}`,
    );
    if (!isMech) upperMesh.rotation.z = Math.PI / 2;

    const forearm = registerBone(`Forearm_${side}`, upper, dir * 0.32, 0, 0);
    const foreMesh = addMeshPart(
      forearm,
      isMech ? new THREE.BoxGeometry(0.26, 0.1, 0.1) : new THREE.CapsuleGeometry(0.055, 0.19, 6, 12),
      secondaryMat,
      dir * 0.14,
      0,
      0,
      `Forearm_${side}`,
    );
    if (!isMech) foreMesh.rotation.z = Math.PI / 2;

    const hand = registerBone(`Hand_${side}`, forearm, dir * 0.3, 0, 0);
    addMeshPart(
      hand,
      new THREE.BoxGeometry(0.12, 0.06, 0.09),
      accentMat,
      dir * 0.06,
      0,
      0,
      `Hand_${side}`,
    );
  };

  buildArm('L');
  buildArm('R');

  // Legs Builder
  const legScale = isCreature ? 0.72 : 1;
  const buildLeg = (side: 'L' | 'R') => {
    const dir = side === 'L' ? -1 : 1;
    const thigh = registerBone(`Thigh_${side}`, hips, dir * 0.14, -0.05, 0);
    addMeshPart(
      thigh,
      isMech ? new THREE.BoxGeometry(0.15, 0.38 * legScale, 0.16) : new THREE.CapsuleGeometry(0.085, 0.28 * legScale, 6, 12),
      primaryMat,
      0,
      -0.21 * legScale,
      0,
      `Thigh_${side}`,
    );

    const shin = registerBone(`Shin_${side}`, thigh, 0, -0.43 * legScale, 0);
    addMeshPart(
      shin,
      isMech ? new THREE.BoxGeometry(0.14, 0.38 * legScale, 0.15) : new THREE.CapsuleGeometry(0.07, 0.28 * legScale, 6, 12),
      secondaryMat,
      0,
      -0.2 * legScale,
      0,
      `Shin_${side}`,
    );

    const foot = registerBone(`Foot_${side}`, shin, 0, -0.42 * legScale, 0);
    addMeshPart(
      foot,
      new THREE.BoxGeometry(0.14, 0.09, 0.24),
      accentMat,
      0,
      -0.02,
      0.05,
      `Foot_${side}`,
    );
  };

  buildLeg('L');
  buildLeg('R');

  // Creature Tail
  if (isCreature) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.52, 8), accentMat);
    tail.position.set(0, 0.05, -0.26);
    tail.rotation.x = -1.1;
    tail.castShadow = true;
    hips.add(tail);
  }

  // Visual Bone Helpers attached to bones for Pose Mode
  const boneVisuals: [string, number, [number, number, number]][] = [
    ['Hips', 0.16, [0, 0, 0]],
    ['Spine', 0.22, [0, 0, 0]],
    ['Chest', 0.38, [0, 0, 0]],
    ['Neck', 0.1, [0, 0, 0]],
    ['Head', 0.26, [0, 0, 0]],
    ['UpperArm_L', 0.32, [0, 0, Math.PI / 2]],
    ['Forearm_L', 0.3, [0, 0, Math.PI / 2]],
    ['UpperArm_R', 0.32, [0, 0, -Math.PI / 2]],
    ['Forearm_R', 0.3, [0, 0, -Math.PI / 2]],
    ['Thigh_L', 0.42 * legScale, [Math.PI, 0, 0]],
    ['Shin_L', 0.42 * legScale, [Math.PI, 0, 0]],
    ['Thigh_R', 0.42 * legScale, [Math.PI, 0, 0]],
    ['Shin_R', 0.42 * legScale, [Math.PI, 0, 0]],
  ];

  boneVisuals.forEach(([bName, len, rot]) => {
    const b = bones[bName];
    if (!b) return;
    const helper = createBoneOctahedron(len, 0.045);
    helper.rotation.set(rot[0], rot[1], rot[2]);
    helper.userData.boneName = bName;
    helper.userData.studioId = objectId;
    b.add(helper);
  });

  return { root, bones, boneHelperGroup };
}
