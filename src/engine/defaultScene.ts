import {
  LightKind,
  MeshPrimitiveType,
  PrincipledMaterial,
  RigPresetType,
  SceneObjectData,
  WorldSettings,
} from '../types/studio';

let uidCounter = 100;
export function nextId(prefix = 'obj'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function createDefaultMaterial(overrides?: Partial<PrincipledMaterial>): PrincipledMaterial {
  return {
    name: 'Principled BSDF',
    baseColor: '#c8cdd4',
    metallic: 0.05,
    roughness: 0.42,
    ior: 1.45,
    transmission: 0,
    clearcoat: 0,
    clearcoatRoughness: 0.1,
    sheen: 0,
    sheenColor: '#ffffff',
    emissionColor: '#000000',
    emissionStrength: 0,
    opacity: 1,
    flatShading: false,
    wireframe: false,
    textureType: 'none',
    textureScale: 2,
    bumpScale: 0.03,
    ...overrides,
  };
}

export function createMeshObject(
  primitive: MeshPrimitiveType,
  name?: string,
  position: [number, number, number] = [0, 0.8, 0],
  materialOverrides?: Partial<PrincipledMaterial>,
): SceneObjectData {
  const defaultNames: Record<MeshPrimitiveType, string> = {
    cube: 'Cube',
    sphere: 'UV Sphere',
    icosphere: 'Ico Sphere',
    cylinder: 'Cylinder',
    cone: 'Cone',
    torus: 'Torus',
    plane: 'Plane',
    torusKnot: 'Torus Knot',
    gear: 'Precision Gear',
    monkey: 'Suzanne Head',
    tree: 'Stylized Tree',
    car: 'Concept Car',
    lamp: 'Studio Desk Lamp',
    archColumn: 'Classical Column',
    composite: 'AI Assembly',
  };

  return {
    id: nextId('mesh'),
    name: name ?? defaultNames[primitive],
    kind: 'mesh',
    primitive,
    parentId: null,
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial(materialOverrides),
    modifiers: [],
    keyframes: [],
  };
}

export function createCharacterRigObject(
  preset: RigPresetType,
  name?: string,
  position: [number, number, number] = [0, 0, 0],
): SceneObjectData {
  const names: Record<RigPresetType, string> = {
    humanoid: 'Humanoid Character Rig',
    mech: 'Sci-Fi Mech Rig',
    creature: 'Stylized Creature Rig',
  };
  const colors: Record<RigPresetType, string> = {
    humanoid: '#5c7ea8',
    mech: '#9ea6b2',
    creature: '#648f5a',
  };

  return {
    id: nextId('rig'),
    name: name ?? names[preset],
    kind: 'rig',
    rigPreset: preset,
    parentId: null,
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial({
      name: `${names[preset]} Shader`,
      baseColor: colors[preset],
      metallic: preset === 'mech' ? 0.65 : 0.08,
      roughness: preset === 'mech' ? 0.34 : 0.55,
    }),
    modifiers: [],
    bonePoses: {
      UpperArm_L: { rx: 6, ry: 0, rz: -68 },
      Forearm_L: { rx: -18, ry: 0, rz: -12 },
      UpperArm_R: { rx: 4, ry: 0, rz: 68 },
      Forearm_R: { rx: -16, ry: 0, rz: 12 },
    },
    keyframes: [],
  };
}

export function createLightObject(
  lightKind: LightKind,
  name?: string,
  position: [number, number, number] = [3.5, 4.5, 3.5],
): SceneObjectData {
  const labels: Record<LightKind, string> = {
    point: 'Point Light',
    directional: 'Sun Light',
    spot: 'Spot Light',
    area: 'Area Light',
  };
  return {
    id: nextId('light'),
    name: name ?? labels[lightKind],
    kind: 'light',
    parentId: null,
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: lightKind === 'directional' ? [-45, 35, 0] : [0, 0, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial({ baseColor: '#ffe7b3' }),
    modifiers: [],
    lightProps: {
      lightKind,
      color: lightKind === 'directional' ? '#fff3dc' : '#ffffff',
      intensity: lightKind === 'directional' ? 2.4 : lightKind === 'area' ? 5.0 : 3.5,
      distance: 28,
      angle: 38,
      penumbra: 0.45,
      castShadow: lightKind !== 'area',
      width: 3,
      height: 2,
    },
    keyframes: [],
  };
}

export function createCameraObject(
  name = 'Scene Camera',
  position: [number, number, number] = [5.5, 3.4, 6.2],
): SceneObjectData {
  return {
    id: nextId('cam'),
    name,
    kind: 'camera',
    parentId: null,
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: [-18, 40, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial(),
    modifiers: [],
    cameraProps: {
      fov: 45,
      near: 0.1,
      far: 200,
      focalLength: 35,
    },
    keyframes: [],
  };
}

export function createEmptyObject(
  name = 'Empty Axis',
  position: [number, number, number] = [0, 0, 0],
): SceneObjectData {
  return {
    id: nextId('empty'),
    name,
    kind: 'empty',
    parentId: null,
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial(),
    modifiers: [],
    keyframes: [],
  };
}

export const DEFAULT_WORLD_SETTINGS: WorldSettings = {
  backgroundColor: '#24272d',
  horizonColor: '#191b1f',
  useGradientSky: true,
  environmentIntensity: 0.85,
  fogEnabled: false,
  fogDensity: 0.02,
  exposure: 1.1,
  shadowsEnabled: true,
  ambientIntensity: 0.45,
  renderWidth: 1920,
  renderHeight: 1080,
};

export function createStarterScene(): SceneObjectData[] {
  const floor = createMeshObject('plane', 'Studio Floor', [0, 0, 0], {
    name: 'Studio Matte Floor',
    baseColor: '#31353d',
    roughness: 0.82,
    metallic: 0.05,
    textureType: 'grid',
    textureScale: 4,
    bumpScale: 0.01,
  });
  floor.scale = [4.5, 1, 4.5];

  const heroRig = createCharacterRigObject('humanoid', 'Hero Character', [0, 0, 0]);

  const suzanne = createMeshObject('monkey', 'Suzanne Sculpt', [-2.3, 1.05, 0.4], {
    name: 'Clay Sculpt Shader',
    baseColor: '#d98245',
    roughness: 0.36,
    metallic: 0.12,
    clearcoat: 0.25,
  });
  suzanne.rotation = [0, 28, 0];

  const gear = createMeshObject('gear', 'Precision Gear', [2.2, 0.65, -0.3], {
    name: 'Brushed Steel',
    baseColor: '#b7bec9',
    metallic: 0.92,
    roughness: 0.22,
    textureType: 'brushedMetal',
    textureScale: 2,
    bumpScale: 0.02,
  });
  gear.rotation = [55, -20, 12];

  const keyLight = createLightObject('directional', 'Key Sun Light', [5.5, 7.5, 5.0]);
  const rimLight = createLightObject('point', 'Rim Accent Light', [-4.0, 3.8, -3.5]);
  if (rimLight.lightProps) {
    rimLight.lightProps.color = '#7db4ff';
    rimLight.lightProps.intensity = 4.2;
    rimLight.lightProps.castShadow = false;
  }

  const cam = createCameraObject('Main Camera', [5.5, 3.4, 6.2]);

  return [floor, heroRig, suzanne, gear, keyLight, rimLight, cam];
}

export function createScenePreset(
  preset: 'studio' | 'character' | 'automotive' | 'outdoor',
): SceneObjectData[] {
  if (preset === 'studio') {
    return createStarterScene();
  }
  if (preset === 'character') {
    const stage = createMeshObject('cylinder', 'Turntable Stage', [0, -0.1, 0], {
      baseColor: '#2c3038',
      roughness: 0.4,
      metallic: 0.25,
    });
    stage.scale = [2.6, 0.1, 2.6];

    const mech = createCharacterRigObject('mech', 'Vanguard Mech', [-1.15, 0, 0]);
    mech.rotation = [0, 16, 0];
    const hero = createCharacterRigObject('humanoid', 'Pilot Character', [1.15, 0, 0.2]);
    hero.rotation = [0, -18, 0];

    const lamp = createMeshObject('lamp', 'Studio Lamp', [2.6, 0, -1.2], {
      baseColor: '#374151',
      metallic: 0.75,
      roughness: 0.3,
    });
    lamp.rotation = [0, -40, 0];

    const key = createLightObject('directional', 'Key Light', [4.5, 6.5, 4.5]);
    const cam = createCameraObject('Portrait Camera', [0, 1.8, 5.2]);
    return [stage, mech, hero, lamp, key, cam];
  }
  if (preset === 'automotive') {
    const floor = createMeshObject('plane', 'Showroom Floor', [0, 0, 0], {
      baseColor: '#20242b',
      roughness: 0.25,
      metallic: 0.35,
      textureType: 'checker',
      textureScale: 6,
    });
    floor.scale = [6, 1, 6];

    const car = createMeshObject('car', 'Prototype Coupe', [0, 0, 0], {
      baseColor: '#c93b2b',
      metallic: 0.85,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    car.rotation = [0, 28, 0];

    const key = createLightObject('directional', 'Showroom Key', [6, 8, 4]);
    const spot = createLightObject('spot', 'Overhead Spot', [0, 6.5, 0]);
    const cam = createCameraObject('Showroom Camera', [5.2, 2.2, 5.6]);
    return [floor, car, key, spot, cam];
  }

  // outdoor
  const ground = createMeshObject('plane', 'Terrain Ground', [0, 0, 0], {
    baseColor: '#485b3c',
    roughness: 0.92,
    metallic: 0.0,
  });
  ground.scale = [7, 1, 7];
  ground.modifiers = [
    {
      id: nextId('mod'),
      type: 'displace',
      name: 'Terrain Undulation',
      enabled: true,
      strength: 0.22,
      frequency: 0.9,
    },
  ];

  const tree1 = createMeshObject('tree', 'Oak Tree A', [-2.4, 0, -1.6], {
    baseColor: '#3f7041',
    roughness: 0.8,
  });
  const tree2 = createMeshObject('tree', 'Oak Tree B', [2.8, 0, -2.1], {
    baseColor: '#4b7e48',
    roughness: 0.82,
  });
  tree2.scale = [0.85, 0.9, 0.85];

  const col = createMeshObject('archColumn', 'Ruins Column', [1.4, 0, 1.4], {
    baseColor: '#d4cfc4',
    roughness: 0.72,
    textureType: 'marble',
    textureScale: 2,
  });
  const creature = createCharacterRigObject('creature', 'Forest Companion', [-0.6, 0, 1.1]);
  creature.rotation = [0, 25, 0];
  const sun = createLightObject('directional', 'Afternoon Sun', [7, 9, 5]);
  const cam = createCameraObject('Scenic Camera', [5.8, 3.2, 6.5]);
  return [ground, tree1, tree2, col, creature, sun, cam];
}
