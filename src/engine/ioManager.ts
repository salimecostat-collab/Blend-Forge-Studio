import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { CinemaSettings, CinemaShot, SceneObjectData, WorldSettings } from '../types/studio';
import { createDefaultMaterial, nextId } from './defaultScene';

export interface BlendForgeProjectFile {
  version: 1;
  app: 'BlendForge Studio';
  savedAt: string;
  objects: SceneObjectData[];
  world: WorldSettings;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProjectJSON(objects: SceneObjectData[], world: WorldSettings) {
  const payload: BlendForgeProjectFile = {
    version: 1,
    app: 'BlendForge Studio',
    savedAt: new Date().toISOString(),
    objects,
    world,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'scene_project.blendforge.json');
}

export function exportSceneGLB(exportGroup: THREE.Group, filename = 'scene_export.glb') {
  const exporter = new GLTFExporter();
  exporter.parse(
    exportGroup,
    (result) => {
      if (result instanceof ArrayBuffer) {
        downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), filename);
      } else {
        const json = JSON.stringify(result, null, 2);
        downloadBlob(new Blob([json], { type: 'application/json' }), filename.replace('.glb', '.gltf'));
      }
    },
    (err) => {
      console.error('GLTF export failed:', err);
    },
    { binary: true },
  );
}

export function exportSceneOBJ(exportGroup: THREE.Group, filename = 'scene_export.obj') {
  const exporter = new OBJExporter();
  const objText = exporter.parse(exportGroup);
  downloadBlob(new Blob([objText], { type: 'text/plain' }), filename);
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '').trim();
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(n)) return '(0.8, 0.8, 0.8, 1.0)';
  const r = (((n >> 16) & 255) / 255).toFixed(4);
  const g = (((n >> 8) & 255) / 255).toFixed(4);
  const b = ((n & 255) / 255).toFixed(4);
  return `(${r}, ${g}, ${b}, 1.0)`;
}

/**
 * Exports a runnable Blender 4.x Python (bpy) script recreating the scene objects,
 * materials, modifiers, lights, world exposure, cinema camera, keyframes, and shot markers.
 */
export function exportBlenderPythonScript(
  objects: SceneObjectData[],
  world: WorldSettings,
  cinema: CinemaSettings,
  shots: CinemaShot[],
  fps = 24,
  endFrame = 120,
) {
  const lines: string[] = [
    '# BlendForge Studio -> Blender 4.x Python Scene Script',
    '# Open Blender -> Scripting -> Open this file -> Run Script (Alt+P)',
    'import bpy',
    'import math',
    '',
    'bpy.ops.wm.read_factory_settings(use_empty=True)',
    'scene = bpy.context.scene',
    `scene.render.fps = ${fps}`,
    'scene.frame_start = 1',
    `scene.frame_end = ${endFrame}`,
    `scene.render.resolution_x = ${world.renderWidth}`,
    `scene.render.resolution_y = ${world.renderHeight}`,
    "scene.view_settings.view_transform = 'AgX'",
    `scene.view_settings.exposure = ${(world.exposure - 1).toFixed(3)}`,
    '',
    'world = bpy.data.worlds.new("CinemaWorld")',
    'scene.world = world',
    'world.use_nodes = True',
    'bg_node = world.node_tree.nodes.get("Background")',
    'if bg_node:',
    `    bg_node.inputs[0].default_value = ${hexToRgbTuple(world.backgroundColor)}`,
    `    bg_node.inputs[1].default_value = ${world.ambientIntensity.toFixed(2)}`,
    '',
    'def apply_principled(obj, name, color, metallic, roughness, clearcoat, emission, emission_str):',
    '    mat = bpy.data.materials.new(name=name)',
    '    mat.use_nodes = True',
    '    bsdf = mat.node_tree.nodes.get("Principled BSDF")',
    '    if bsdf:',
    '        bsdf.inputs["Base Color"].default_value = color',
    '        bsdf.inputs["Metallic"].default_value = metallic',
    '        bsdf.inputs["Roughness"].default_value = roughness',
    '        if "Coat Weight" in bsdf.inputs:',
    '            bsdf.inputs["Coat Weight"].default_value = clearcoat',
    '        if "Emission Color" in bsdf.inputs:',
    '            bsdf.inputs["Emission Color"].default_value = emission',
    '        if "Emission Strength" in bsdf.inputs:',
    '            bsdf.inputs["Emission Strength"].default_value = emission_str',
    '    obj.data.materials.append(mat)',
    '',
  ];

  // Note: Three.js Y-up -> Blender Z-up mapping: (x, -z, y)
  const toBlPos = (p: [number, number, number]) =>
    `(${p[0].toFixed(3)}, ${(-p[2]).toFixed(3)}, ${p[1].toFixed(3)})`;
  const toBlRot = (r: [number, number, number]) =>
    `(math.radians(${r[0].toFixed(2)}), math.radians(${(-r[2]).toFixed(2)}), math.radians(${r[1].toFixed(2)}))`;

  objects.forEach((obj, idx) => {
    const varName = `obj_${idx}`;
    if (obj.kind === 'light') {
      const lp = obj.lightProps;
      const bType =
        lp?.lightKind === 'directional'
          ? 'SUN'
          : lp?.lightKind === 'spot'
            ? 'SPOT'
            : lp?.lightKind === 'area'
              ? 'AREA'
              : 'POINT';
      lines.push(`ldata_${idx} = bpy.data.lights.new(name=${JSON.stringify(obj.name)}, type='${bType}')`);
      lines.push(`ldata_${idx}.color = ${hexToRgbTuple(lp?.color ?? '#ffffff')}[:3]`);
      lines.push(`ldata_${idx}.energy = ${((lp?.intensity ?? 2) * (bType === 'SUN' ? 2.5 : 80)).toFixed(2)}`);
      lines.push(`${varName} = bpy.data.objects.new(name=${JSON.stringify(obj.name)}, object_data=ldata_${idx})`);
      lines.push(`scene.collection.objects.link(${varName})`);
      lines.push(`${varName}.location = ${toBlPos(obj.position)}`);
      lines.push(`${varName}.rotation_euler = ${toBlRot(obj.rotation)}`);
      lines.push('');
      return;
    }

    if (obj.kind === 'mesh') {
      const p = obj.primitive ?? 'cube';
      if (p === 'sphere' || p === 'icosphere') {
        lines.push(`bpy.ops.mesh.primitive_uv_sphere_add(location=${toBlPos(obj.position)})`);
      } else if (p === 'cylinder' || p === 'archColumn') {
        lines.push(`bpy.ops.mesh.primitive_cylinder_add(location=${toBlPos(obj.position)})`);
      } else if (p === 'cone') {
        lines.push(`bpy.ops.mesh.primitive_cone_add(location=${toBlPos(obj.position)})`);
      } else if (p === 'torus' || p === 'torusKnot') {
        lines.push(`bpy.ops.mesh.primitive_torus_add(location=${toBlPos(obj.position)})`);
      } else if (p === 'plane') {
        lines.push(`bpy.ops.mesh.primitive_plane_add(size=12, location=${toBlPos(obj.position)})`);
      } else if (p === 'monkey') {
        lines.push(`bpy.ops.mesh.primitive_monkey_add(location=${toBlPos(obj.position)})`);
      } else {
        lines.push(`bpy.ops.mesh.primitive_cube_add(location=${toBlPos(obj.position)})`);
      }
      lines.push(`${varName} = bpy.context.active_object`);
      lines.push(`${varName}.name = ${JSON.stringify(obj.name)}`);
      lines.push(`${varName}.rotation_euler = ${toBlRot(obj.rotation)}`);
      lines.push(`${varName}.scale = (${obj.scale[0].toFixed(3)}, ${obj.scale[2].toFixed(3)}, ${obj.scale[1].toFixed(3)})`);
      const m = obj.material;
      lines.push(
        `apply_principled(${varName}, ${JSON.stringify(m.name)}, ${hexToRgbTuple(m.baseColor)}, ${m.metallic.toFixed(2)}, ${m.roughness.toFixed(2)}, ${m.clearcoat.toFixed(2)}, ${hexToRgbTuple(m.emissionColor)}, ${m.emissionStrength.toFixed(2)})`,
      );
      obj.modifiers.forEach((mod) => {
        if (!mod.enabled) return;
        if (mod.type === 'subdivision') {
          lines.push(`sub_${idx} = ${varName}.modifiers.new(name="Subdivision", type='SUBSURF')`);
          lines.push(`sub_${idx}.levels = ${mod.levels ?? 2}`);
        } else if (mod.type === 'mirror') {
          lines.push(`${varName}.modifiers.new(name="Mirror", type='MIRROR')`);
        } else if (mod.type === 'array') {
          lines.push(`arr_${idx} = ${varName}.modifiers.new(name="Array", type='ARRAY')`);
          lines.push(`arr_${idx}.count = ${mod.count ?? 3}`);
        }
      });
      obj.keyframes.forEach((kf) => {
        lines.push(`${varName}.location = ${toBlPos(kf.position)}`);
        lines.push(`${varName}.rotation_euler = ${toBlRot(kf.rotation)}`);
        lines.push(`${varName}.keyframe_insert(data_path="location", frame=${kf.frame})`);
        lines.push(`${varName}.keyframe_insert(data_path="rotation_euler", frame=${kf.frame})`);
      });
      lines.push('');
    }
  });

  // Master Cinema Camera + Shot Markers
  lines.push('cam_data = bpy.data.cameras.new(name="CinemaCamera")');
  lines.push(`cam_data.lens = ${cinema.focalLength}`);
  lines.push('cam_obj = bpy.data.objects.new(name="CinemaCamera", object_data=cam_data)');
  lines.push('scene.collection.objects.link(cam_obj)');
  lines.push('scene.camera = cam_obj');
  shots.forEach((shot) => {
    lines.push(`# Shot ${shot.code}: ${shot.title} (${shot.focalLength}mm)`);
    lines.push(`scene.timeline_markers.new(${JSON.stringify(shot.code + '_' + shot.title)}, frame=${shot.startFrame})`);
    lines.push(`cam_obj.location = ${toBlPos(shot.cameraPosition)}`);
    lines.push(`cam_obj.keyframe_insert(data_path="location", frame=${shot.startFrame})`);
    lines.push(`cam_data.lens = ${shot.focalLength}`);
    lines.push(`cam_data.keyframe_insert(data_path="lens", frame=${shot.startFrame})`);
  });

  const script = lines.join('\n');
  const safeName = cinema.sequenceName.toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  downloadBlob(new Blob([script], { type: 'text/x-python' }), `blendforge_${safeName}_blender.py`);
}

/**
 * Imports a user-uploaded .glb / .gltf / .obj file and converts its meshes into editable SceneObjectData records.
 */
export async function importModelFile(file: File): Promise<SceneObjectData[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const imported: SceneObjectData[] = [];

  const extractMeshes = (root: THREE.Object3D, baseName: string) => {
    root.updateMatrixWorld(true);
    let idx = 0;
    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const nonIdx = geo.index ? geo.toNonIndexed() : geo;
        const posArr = Array.from(nonIdx.attributes.position.array as Float32Array);
        const normArr = Array.from(nonIdx.attributes.normal.array as Float32Array);

        const stdMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const colorHex =
          stdMat && (stdMat as THREE.MeshStandardMaterial).color
            ? `#${(stdMat as THREE.MeshStandardMaterial).color.getHexString()}`
            : '#c8cdd4';

        idx += 1;
        imported.push({
          id: nextId('imp'),
          name: mesh.name || `${baseName}_${idx}`,
          kind: 'mesh',
          primitive: 'cube',
          parentId: null,
          visible: true,
          renderVisible: true,
          locked: false,
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          material: createDefaultMaterial({
            baseColor: colorHex,
            roughness: (stdMat as THREE.MeshStandardMaterial)?.roughness ?? 0.45,
            metallic: (stdMat as THREE.MeshStandardMaterial)?.metalness ?? 0.1,
          }),
          modifiers: [],
          keyframes: [],
          customPositions: posArr,
          customNormals: normArr,
        });
      }
    });
  };

  if (ext === 'glb' || ext === 'gltf') {
    const buffer = await file.arrayBuffer();
    const loader = new GLTFLoader();
    await new Promise<void>((resolve, reject) => {
      loader.parse(
        buffer,
        '',
        (gltf) => {
          extractMeshes(gltf.scene, file.name.replace(/\.(glb|gltf)$/i, ''));
          resolve();
        },
        reject,
      );
    });
  } else if (ext === 'obj') {
    const text = await file.text();
    const loader = new OBJLoader();
    const group = loader.parse(text);
    extractMeshes(group, file.name.replace(/\.obj$/i, ''));
  }

  return imported;
}
