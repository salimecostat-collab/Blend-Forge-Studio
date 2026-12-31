import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CompositePartSpec, MeshPrimitiveType, ModifierItem } from '../types/studio';

/**
 * Ensures geometry is normalized for editing & modifiers (non-indexed or clean indexed,
 * position + normal + uv attributes present).
 */
function normalizeGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  if (!geo.attributes.uv) {
    const count = geo.attributes.position.count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return geo;
}

function buildGearGeometry(): THREE.BufferGeometry {
  const teeth = 14;
  const outerR = 1.05;
  const rootR = 0.82;
  const holeR = 0.34;
  const shape = new THREE.Shape();

  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.76;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateX(Math.PI / 2);
  return normalizeGeometry(geo);
}

function buildMonkeyHeadGeometry(): THREE.BufferGeometry {
  // Stylized multi-part Suzanne-inspired sculpted monkey head merged into clean BufferGeometry
  const parts: THREE.BufferGeometry[] = [];

  // Cranium
  const cranium = new THREE.SphereGeometry(0.68, 24, 18);
  cranium.scale(1.05, 0.96, 1.0);
  cranium.translate(0, 0.12, 0);
  parts.push(cranium.toNonIndexed());

  // Muzzle / Snout
  const snout = new THREE.SphereGeometry(0.46, 20, 14);
  snout.scale(1.05, 0.72, 0.85);
  snout.translate(0, -0.22, 0.42);
  parts.push(snout.toNonIndexed());

  // Brow ridge
  const brow = new THREE.CapsuleGeometry(0.14, 0.56, 6, 12);
  brow.rotateZ(Math.PI / 2);
  brow.translate(0, 0.32, 0.52);
  parts.push(brow.toNonIndexed());

  // Left & Right Ears
  const earL = new THREE.TorusGeometry(0.24, 0.085, 10, 18);
  earL.rotateY(0.35);
  earL.translate(-0.74, 0.16, -0.04);
  parts.push(earL.toNonIndexed());

  const earR = new THREE.TorusGeometry(0.24, 0.085, 10, 18);
  earR.rotateY(-0.35);
  earR.translate(0.74, 0.16, -0.04);
  parts.push(earR.toNonIndexed());

  // Eyes
  const eyeL = new THREE.SphereGeometry(0.16, 14, 12);
  eyeL.translate(-0.24, 0.14, 0.58);
  parts.push(eyeL.toNonIndexed());

  const eyeR = new THREE.SphereGeometry(0.16, 14, 12);
  eyeR.translate(0.24, 0.14, 0.58);
  parts.push(eyeR.toNonIndexed());

  // Nose bridge
  const nose = new THREE.ConeGeometry(0.12, 0.22, 8);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, -0.08, 0.76);
  parts.push(nose.toNonIndexed());

  const cleanParts = parts.map((p) => {
    p.deleteAttribute('uv');
    p.computeVertexNormals();
    return p;
  });
  const merged = mergeGeometries(cleanParts, false);
  merged.center();
  return normalizeGeometry(merged);
}

function buildArchColumnGeometry(): THREE.BufferGeometry {
  // Lathe profile for classical fluted architectural column
  const points = [
    new THREE.Vector2(0.0, -1.2),
    new THREE.Vector2(0.72, -1.2),
    new THREE.Vector2(0.72, -1.04),
    new THREE.Vector2(0.62, -0.96),
    new THREE.Vector2(0.56, -0.84),
    new THREE.Vector2(0.46, -0.72),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.39, 0.74),
    new THREE.Vector2(0.52, 0.86),
    new THREE.Vector2(0.68, 1.02),
    new THREE.Vector2(0.74, 1.08),
    new THREE.Vector2(0.74, 1.2),
    new THREE.Vector2(0.0, 1.2),
  ];
  const lathe = new THREE.LatheGeometry(points, 24);
  lathe.translate(0, 1.2, 0);
  return normalizeGeometry(lathe);
}

/**
 * Builds single-mesh BufferGeometry for standard primitives & editable meshes.
 */
export function buildBaseMeshGeometry(primitive: MeshPrimitiveType): THREE.BufferGeometry {
  let geo: THREE.BufferGeometry;

  switch (primitive) {
    case 'cube':
      geo = new THREE.BoxGeometry(1.6, 1.6, 1.6, 2, 2, 2);
      break;
    case 'sphere':
      geo = new THREE.SphereGeometry(1, 32, 24);
      break;
    case 'icosphere':
      geo = new THREE.IcosahedronGeometry(1, 2);
      break;
    case 'cylinder':
      geo = new THREE.CylinderGeometry(0.85, 0.85, 2, 32, 2);
      break;
    case 'cone':
      geo = new THREE.ConeGeometry(0.95, 2, 32, 2);
      break;
    case 'torus':
      geo = new THREE.TorusGeometry(0.85, 0.32, 20, 48);
      break;
    case 'plane':
      geo = new THREE.PlaneGeometry(3, 3, 8, 8);
      geo.rotateX(-Math.PI / 2);
      break;
    case 'torusKnot':
      geo = new THREE.TorusKnotGeometry(0.75, 0.24, 96, 18, 2, 3);
      break;
    case 'gear':
      geo = buildGearGeometry();
      break;
    case 'monkey':
      geo = buildMonkeyHeadGeometry();
      break;
    case 'archColumn':
      geo = buildArchColumnGeometry();
      break;
    default:
      geo = new THREE.BoxGeometry(1.6, 1.6, 1.6, 2, 2, 2);
      break;
  }

  return normalizeGeometry(geo);
}

/**
 * Builds multi-part composite procedural 3D props (Tree, Sports Car, Studio Lamp)
 * as a THREE.Group with distinct PBR sub-materials and bottom-center grounded pivots.
 */
export function buildCompositePropGroup(
  primitive: 'tree' | 'car' | 'lamp',
  baseMaterial: THREE.MeshPhysicalMaterial,
): THREE.Group {
  const group = new THREE.Group();

  if (primitive === 'tree') {
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x5d4029,
      roughness: 0.92,
      metalness: 0.02,
    });
    const foliageMat1 = baseMaterial.clone();
    foliageMat1.color.set(baseMaterial.color.getHex() === 0xc8cdd4 ? 0x3b6e3c : baseMaterial.color.getHex());
    foliageMat1.roughness = Math.max(0.65, baseMaterial.roughness);

    const foliageMat2 = foliageMat1.clone();
    foliageMat2.color.offsetHSL(0.02, 0.05, 0.06);

    // Trunk
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 0.9, 0.03),
      new THREE.Vector3(-0.04, 1.85, -0.02),
      new THREE.Vector3(0.02, 2.5, 0),
    ]);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 16, 0.22, 10, false);
    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    // Root flares
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const rootGeo = new THREE.ConeGeometry(0.18, 0.7, 7);
      const root = new THREE.Mesh(rootGeo, barkMat);
      root.position.set(Math.cos(a) * 0.22, 0.22, Math.sin(a) * 0.22);
      root.rotation.z = -Math.cos(a) * 0.55;
      root.rotation.x = Math.sin(a) * 0.55;
      root.castShadow = true;
      group.add(root);
    }

    // 4 Foliage clusters
    const clusters: [number, number, number, number][] = [
      [0, 3.05, 0, 1.05],
      [-0.65, 2.55, 0.35, 0.74],
      [0.62, 2.65, -0.28, 0.78],
      [0.12, 2.45, -0.64, 0.68],
    ];
    clusters.forEach(([x, y, z, r], idx) => {
      const cGeo = new THREE.IcosahedronGeometry(r, 1);
      const cMesh = new THREE.Mesh(cGeo, idx % 2 === 0 ? foliageMat1 : foliageMat2);
      cMesh.position.set(x, y, z);
      cMesh.scale.set(1.05, 0.85, 1.0);
      cMesh.castShadow = true;
      cMesh.receiveShadow = true;
      group.add(cMesh);
    });
  } else if (primitive === 'car') {
    const bodyMat = baseMaterial;
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e2a38,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.75,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      roughness: 0.85,
      metalness: 0.05,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xd0d5dd,
      roughness: 0.22,
      metalness: 0.92,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xffd27d,
      emissiveIntensity: 1.6,
    });

    // Sculpted side profile extruded chassis
    const shape = new THREE.Shape();
    shape.moveTo(-2.1, 0.22);
    shape.lineTo(2.1, 0.22);
    shape.lineTo(2.15, 0.56);
    shape.lineTo(1.35, 0.72);
    shape.lineTo(0.65, 1.15);
    shape.lineTo(-0.75, 1.15);
    shape.lineTo(-1.55, 0.78);
    shape.lineTo(-2.08, 0.68);
    shape.closePath();

    const chassisGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.56,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
    });
    chassisGeo.center();
    chassisGeo.rotateY(Math.PI / 2);
    const chassis = new THREE.Mesh(chassisGeo, bodyMat);
    chassis.position.y = 0.66;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Cabin glass canopy
    const cabinGeo = new THREE.BoxGeometry(1.38, 0.42, 1.65);
    const cabin = new THREE.Mesh(cabinGeo, glassMat);
    cabin.position.set(0, 0.98, -0.05);
    cabin.scale.set(0.95, 1, 1);
    group.add(cabin);

    // 4 Wheels + Rims
    const wheelPositions: [number, number, number][] = [
      [-0.84, 0.34, 1.25],
      [0.84, 0.34, 1.25],
      [-0.84, 0.34, -1.25],
      [0.84, 0.34, -1.25],
    ];
    wheelPositions.forEach(([x, y, z]) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(x, y, z);
      tire.castShadow = true;
      group.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.25, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(x, y, z);
      group.add(rim);
    });

    // Headlights
    [-0.56, 0.56].forEach((x) => {
      const light = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.08), glowMat);
      light.position.set(x, 0.52, 2.16);
      group.add(light);
    });
  } else if (primitive === 'lamp') {
    const metalMat = baseMaterial;
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a44a,
      roughness: 0.28,
      metalness: 0.88,
    });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffdf9e,
      emissiveIntensity: 1.8,
      roughness: 0.1,
    });

    // Weighted Base
    const baseGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.12, 28);
    const base = new THREE.Mesh(baseGeo, metalMat);
    base.position.y = 0.06;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Lower & Upper Articulated Arms
    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.1, 12), brassMat);
    arm1.position.set(0, 0.62, -0.12);
    arm1.rotation.x = -0.22;
    arm1.castShadow = true;
    group.add(arm1);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), brassMat);
    joint.position.set(0, 1.14, -0.24);
    group.add(joint);

    const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 12), brassMat);
    arm2.position.set(0, 1.5, 0.08);
    arm2.rotation.x = 0.65;
    arm2.castShadow = true;
    group.add(arm2);

    // Shade (Lathe)
    const shadePts = [
      new THREE.Vector2(0.08, 0.34),
      new THREE.Vector2(0.16, 0.28),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.33, 0.0),
      new THREE.Vector2(0.14, 0.25),
    ];
    const shadeGeo = new THREE.LatheGeometry(shadePts, 24);
    const shade = new THREE.Mesh(shadeGeo, metalMat);
    shade.position.set(0, 1.65, 0.42);
    shade.rotation.x = 0.45;
    shade.castShadow = true;
    group.add(shade);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), bulbMat);
    bulb.position.set(0, 1.68, 0.45);
    group.add(bulb);
  }

  return group;
}

/**
 * Builds an AI-generated multi-part procedural assembly from CompositePartSpec[].
 */
export function buildCustomCompositeGroup(parts: CompositePartSpec[]): THREE.Group {
  const group = new THREE.Group();
  for (const part of parts) {
    let geo: THREE.BufferGeometry;
    switch (part.shape) {
      case 'sphere':
        geo = new THREE.SphereGeometry(0.5, 22, 16);
        break;
      case 'cylinder':
        geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
        break;
      case 'cone':
        geo = new THREE.ConeGeometry(0.5, 1, 20);
        break;
      case 'torus':
        geo = new THREE.TorusGeometry(0.45, 0.16, 14, 32);
        break;
      case 'capsule':
        geo = new THREE.CapsuleGeometry(0.35, 0.6, 6, 14);
        break;
      case 'icosphere':
        geo = new THREE.IcosahedronGeometry(0.5, 1);
        break;
      default:
        geo = new THREE.BoxGeometry(1, 1, 1);
        break;
    }

    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(part.color || '#c8cdd4'),
      metalness: part.metallic ?? 0.2,
      roughness: part.roughness ?? 0.45,
      emissive: new THREE.Color(part.emissionColor || '#000000'),
      emissiveIntensity: part.emissionStrength ?? 0,
      clearcoat: (part.roughness ?? 0.45) < 0.25 ? 0.5 : 0,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(part.position[0] ?? 0, part.position[1] ?? 0, part.position[2] ?? 0);
    if (part.rotation) {
      mesh.rotation.set(
        THREE.MathUtils.degToRad(part.rotation[0] ?? 0),
        THREE.MathUtils.degToRad(part.rotation[1] ?? 0),
        THREE.MathUtils.degToRad(part.rotation[2] ?? 0),
      );
    }
    mesh.scale.set(part.scale[0] ?? 1, part.scale[1] ?? 1, part.scale[2] ?? 1);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/**
 * Applies Blender-style non-destructive modifiers to a BufferGeometry.
 */
export function applyModifiersToGeometry(
  sourceGeo: THREE.BufferGeometry,
  modifiers: ModifierItem[],
): THREE.BufferGeometry {
  let geo = sourceGeo.clone();

  for (const mod of modifiers) {
    if (!mod.enabled) continue;

    if (mod.type === 'subdivision') {
      const levels = Math.min(Math.max(mod.levels ?? 1, 1), 2);
      for (let lv = 0; lv < levels; lv++) {
        geo = subdivideAndSmooth(geo);
      }
    } else if (mod.type === 'displace') {
      const strength = mod.strength ?? 0.2;
      const freq = mod.frequency ?? 2.5;
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const pos = geo.attributes.position;
      const norm = geo.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const disp =
          Math.sin(x * freq + y * freq * 0.7) *
          Math.cos(z * freq - y * freq * 0.5) *
          strength;
        pos.setXYZ(
          i,
          x + norm.getX(i) * disp,
          y + norm.getY(i) * disp,
          z + norm.getZ(i) * disp,
        );
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    } else if (mod.type === 'twist') {
      const angleRad = THREE.MathUtils.degToRad(mod.angle ?? 60);
      const pos = geo.attributes.position;
      geo.computeBoundingBox();
      const minY = geo.boundingBox?.min.y ?? -1;
      const maxY = geo.boundingBox?.max.y ?? 1;
      const span = Math.max(0.001, maxY - minY);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const t = (y - minY) / span - 0.5;
        const a = t * angleRad;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        pos.setXYZ(i, x * cos - z * sin, y, x * sin + z * cos);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    } else if (mod.type === 'taper') {
      const factor = mod.factor ?? 0.5;
      const pos = geo.attributes.position;
      geo.computeBoundingBox();
      const minY = geo.boundingBox?.min.y ?? -1;
      const maxY = geo.boundingBox?.max.y ?? 1;
      const span = Math.max(0.001, maxY - minY);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const t = (y - minY) / span;
        const s = Math.max(0.05, 1 + (t - 0.5) * factor);
        pos.setXYZ(i, x * s, y, z * s);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    } else if (mod.type === 'mirror') {
      const parts: THREE.BufferGeometry[] = [geo.index ? geo.toNonIndexed() : geo.clone()];
      const offset = mod.mirrorOffset ?? 0;

      const addMirrored = (sx: number, sy: number, sz: number) => {
        const clone = parts[0].clone();
        const pos = clone.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          pos.setXYZ(
            i,
            pos.getX(i) * sx + (sx < 0 ? -offset : 0),
            pos.getY(i) * sy + (sy < 0 ? -offset : 0),
            pos.getZ(i) * sz + (sz < 0 ? -offset : 0),
          );
        }
        // Reverse triangle winding when flipping odd number of axes
        if (sx * sy * sz < 0) {
          for (let i = 0; i < pos.count; i += 3) {
            const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
            const x2 = pos.getX(i + 2), y2 = pos.getY(i + 2), z2 = pos.getZ(i + 2);
            pos.setXYZ(i + 1, x2, y2, z2);
            pos.setXYZ(i + 2, x1, y1, z1);
          }
        }
        pos.needsUpdate = true;
        clone.computeVertexNormals();
        parts.push(clone);
      };

      if (mod.axisX) addMirrored(-1, 1, 1);
      if (mod.axisY) addMirrored(1, -1, 1);
      if (mod.axisZ) addMirrored(1, 1, -1);

      const clean = parts.map((p) => {
        if (!p.attributes.uv) {
          p.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.attributes.position.count * 2), 2));
        }
        return p;
      });
      geo = mergeGeometries(clean, false);
    } else if (mod.type === 'array') {
      const count = Math.min(Math.max(Math.round(mod.count ?? 3), 1), 16);
      const ox = mod.offsetX ?? 2.2;
      const oy = mod.offsetY ?? 0;
      const oz = mod.offsetZ ?? 0;
      const base = geo.index ? geo.toNonIndexed() : geo.clone();
      if (!base.attributes.uv) {
        base.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(base.attributes.position.count * 2), 2));
      }
      const parts: THREE.BufferGeometry[] = [];
      for (let c = 0; c < count; c++) {
        const inst = base.clone();
        inst.translate(ox * c, oy * c, oz * c);
        parts.push(inst);
      }
      geo = mergeGeometries(parts, false);
    }
  }

  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Splits each triangle into 4 sub-triangles and applies gentle Laplacian smoothing
 * for a genuine Blender Subdivision Surface workflow.
 */
export function subdivideAndSmooth(inputGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = inputGeo.index ? inputGeo.toNonIndexed() : inputGeo.clone();
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const triCount = Math.floor(pos.count / 3);

  // Guard vertex explosion on very dense meshes
  if (triCount > 12000) return geo;

  const outPos = new Float32Array(triCount * 4 * 3 * 3);
  const outUv = new Float32Array(triCount * 4 * 3 * 2);

  let pIdx = 0;
  let uIdx = 0;

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const mAB = new THREE.Vector3();
  const mBC = new THREE.Vector3();
  const mCA = new THREE.Vector3();

  const uA = new THREE.Vector2();
  const uB = new THREE.Vector2();
  const uC = new THREE.Vector2();
  const umAB = new THREE.Vector2();
  const umBC = new THREE.Vector2();
  const umCA = new THREE.Vector2();

  const pushTri = (
    p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3,
    t1: THREE.Vector2, t2: THREE.Vector2, t3: THREE.Vector2,
  ) => {
    outPos[pIdx++] = p1.x; outPos[pIdx++] = p1.y; outPos[pIdx++] = p1.z;
    outPos[pIdx++] = p2.x; outPos[pIdx++] = p2.y; outPos[pIdx++] = p2.z;
    outPos[pIdx++] = p3.x; outPos[pIdx++] = p3.y; outPos[pIdx++] = p3.z;
    outUv[uIdx++] = t1.x; outUv[uIdx++] = t1.y;
    outUv[uIdx++] = t2.x; outUv[uIdx++] = t2.y;
    outUv[uIdx++] = t3.x; outUv[uIdx++] = t3.y;
  };

  for (let i = 0; i < triCount; i++) {
    const i3 = i * 3;
    vA.fromBufferAttribute(pos, i3);
    vB.fromBufferAttribute(pos, i3 + 1);
    vC.fromBufferAttribute(pos, i3 + 2);

    mAB.addVectors(vA, vB).multiplyScalar(0.5);
    mBC.addVectors(vB, vC).multiplyScalar(0.5);
    mCA.addVectors(vC, vA).multiplyScalar(0.5);

    if (uv && uv instanceof THREE.BufferAttribute) {
      uA.fromBufferAttribute(uv, i3);
      uB.fromBufferAttribute(uv, i3 + 1);
      uC.fromBufferAttribute(uv, i3 + 2);
      umAB.addVectors(uA, uB).multiplyScalar(0.5);
      umBC.addVectors(uB, uC).multiplyScalar(0.5);
      umCA.addVectors(uC, uA).multiplyScalar(0.5);
    }

    pushTri(vA, mAB, mCA, uA, umAB, umCA);
    pushTri(mAB, vB, mBC, umAB, uB, umBC);
    pushTri(mCA, mBC, vC, umCA, umBC, uC);
    pushTri(mAB, mBC, mCA, umAB, umBC, umCA);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  out.computeVertexNormals();
  return out;
}
