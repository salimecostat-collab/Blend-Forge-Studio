import * as THREE from 'three';
import { CrossoverHeroSpec, FriendSpec, HollowKind, WorldVillainTheme } from '../types/bleach';

export interface HeroRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  handSwordMount: THREE.Group;
  bladeAura: THREE.Mesh;
  swordRibbon: THREE.Mesh;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  hakamaBack: THREE.Group;
  hakamaFrontL: THREE.Group;
  hakamaFrontR: THREE.Group;
  slashArcOuter: THREE.Mesh;
  slashArcInner: THREE.Mesh;
  reishiWings: THREE.Group;
  bankaiRing: THREE.Mesh;
  bladeMat: THREE.MeshPhysicalMaterial;
  weaponGroups: THREE.Group[];
}

export interface CrossoverHeroRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cape: THREE.Mesh | null;
  auraRing: THREE.Mesh;
  energyMat: THREE.MeshStandardMaterial;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
}

// ── Shared Procedural PBR Character Textures & Sculpting Helpers ──
let _clothBumpTex: THREE.CanvasTexture | null = null;
let _hairStrandTex: THREE.CanvasTexture | null = null;
let _bandageTex: THREE.CanvasTexture | null = null;
let _strawTex: THREE.CanvasTexture | null = null;
let _tanjiroHaoriTex: THREE.CanvasTexture | null = null;

function getClothWeaveTexture(): THREE.CanvasTexture {
  if (_clothBumpTex) return _clothBumpTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 2) {
    for (let x = 0; x < s; x += 2) {
      const warp = ((x + y) % 4 === 0 ? 22 : -18) + (Math.sin(x * 0.45) + Math.cos(y * 0.45)) * 8;
      const v = Math.max(0, Math.min(255, Math.round(128 + warp)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  _clothBumpTex = tex;
  return tex;
}

function getHairStrandTexture(): THREE.CanvasTexture {
  if (_hairStrandTex) return _hairStrandTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#828282';
  ctx.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x++) {
    const streak = 118 + Math.sin(x * 0.9) * 32 + Math.cos(x * 2.3) * 18;
    const v = Math.max(40, Math.min(230, Math.round(streak)));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  _hairStrandTex = tex;
  return tex;
}

function getBandageWrapTexture(): THREE.CanvasTexture {
  if (_bandageTex) return _bandageTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(100,116,139,0.42)';
  ctx.lineWidth = 3;
  for (let i = -s; i < s * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + s, s);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  _bandageTex = tex;
  return tex;
}

function getStrawWeaveTexture(): THREE.CanvasTexture {
  if (_strawTex) return _strawTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d6b672';
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(146,105,40,0.28)' : 'rgba(255,244,210,0.22)';
    ctx.fillRect(0, y, s, 2);
  }
  for (let x = 0; x < s; x += 6) {
    ctx.fillStyle = 'rgba(120,82,25,0.16)';
    ctx.fillRect(x, 0, 2, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  _strawTex = tex;
  return tex;
}

function getTanjiroHaoriTexture(): THREE.CanvasTexture {
  if (_tanjiroHaoriTex) return _tanjiroHaoriTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cell = 32;
  for (let y = 0; y < s; y += cell) {
    for (let x = 0; x < s; x += cell) {
      const dark = ((x / cell) + (y / cell)) % 2 === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#10b981';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < s; y += 4) {
    ctx.fillRect(0, y, s, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2.5);
  _tanjiroHaoriTex = tex;
  return tex;
}

function makeSkinMat(color: string, faceTex?: THREE.CanvasTexture): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: faceTex ? '#ffffff' : color,
    map: faceTex ?? null,
    roughness: 0.56,
    metalness: 0.01,
    sheen: 0.34,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color('#ff9d7a'),
    clearcoat: 0.05,
    clearcoatRoughness: 0.55,
  });
}

function makeClothMat(
  color: string,
  opts: { roughness?: number; side?: THREE.Side; sheenColor?: string; map?: THREE.CanvasTexture } = {},
): THREE.MeshPhysicalMaterial {
  const baseCol = new THREE.Color(color);
  const sheenCol = opts.sheenColor ? new THREE.Color(opts.sheenColor) : baseCol.clone().lerp(new THREE.Color('#cbd5e1'), 0.45);
  return new THREE.MeshPhysicalMaterial({
    color: opts.map ? '#ffffff' : color,
    map: opts.map ?? null,
    bumpMap: getClothWeaveTexture(),
    bumpScale: 0.014,
    roughness: opts.roughness ?? 0.82,
    metalness: 0.04,
    sheen: 0.62,
    sheenRoughness: 0.7,
    sheenColor: sheenCol,
    side: opts.side ?? THREE.FrontSide,
  });
}

function makeHairMat(color: string, darken = 1.0): THREE.MeshPhysicalMaterial {
  const col = new THREE.Color(color).multiplyScalar(darken);
  return new THREE.MeshPhysicalMaterial({
    color: col,
    bumpMap: getHairStrandTexture(),
    bumpScale: 0.012,
    roughness: 0.36,
    metalness: 0.08,
    anisotropy: 0.72,
    sheen: 0.45,
    sheenRoughness: 0.52,
    sheenColor: col.clone().lerp(new THREE.Color('#ffffff'), 0.4),
    clearcoat: 0.16,
    clearcoatRoughness: 0.34,
  });
}

/** Smooth subdivided curved tapered hair lock (no stiff flat pyramids!) */
function createCurvedHairLockGeo(rad: number, len: number, bend = 0.24): THREE.BufferGeometry {
  const safeLen = Math.max(1e-4, len);
  const geo = new THREE.CylinderGeometry(rad * 0.06, rad, safeLen, 10, 6, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + safeLen * 0.5) / safeLen)); // clamp [0, 1] to avoid float-negative NaN in Math.pow
    const zOffset = Math.pow(t, 1.85) * safeLen * bend;
    const bulge = 1 + Math.sin(t * Math.PI) * 0.14;
    pos.setX(i, pos.getX(i) * bulge);
    pos.setZ(i, pos.getZ(i) * bulge + zOffset);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Sculpted anime skull & tapered V-chin geometry preserving SphereGeometry -Z equirectangular UVs (u=0.75) */
function createAnimeHeadGeo(radius: number, isFemale = false): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 36, 28);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / radius;
    const ny = y / radius;
    const nz = z / radius;

    // Slim skull width slightly & add graceful anime vertical cranial proportion
    x *= isFemale ? 0.91 : 0.945;
    y *= 1.055;

    // Taper lower half into an authentic anime jawline & softly pointed chin toward -Z
    if (ny < -0.1) {
      const jawT = Math.min(1, (-ny - 0.1) / 0.85);
      const sideTaper = 1 - Math.pow(jawT, 1.35) * (isFemale ? 0.48 : 0.42);
      x *= sideTaper;
      if (nz < 0) {
        z *= 1 - jawT * 0.12;
        z -= Math.pow(jawT, 1.4) * radius * (isFemale ? 0.08 : 0.1);
      } else {
        z *= 1 - jawT * 0.24;
      }
      y -= jawT * radius * 0.075;
    }

    // Subtle facial sculpting on -Z face: delicate cheekbones, orbital hollows & 3D nose bridge!
    if (nz < -0.3) {
      const frontMask = Math.min(1, (-nz - 0.3) / 0.65);
      const absX = Math.abs(nx);
      // Slight eye-socket recess around orbital band
      if (ny > -0.16 && ny < 0.22 && absX > 0.14 && absX < 0.62) {
        const eyeHole = Math.sin(((absX - 0.14) / 0.48) * Math.PI) * Math.sin(((ny + 0.16) / 0.38) * Math.PI);
        z += eyeHole * frontMask * radius * 0.045;
      }
      // Gentle 3D nose bridge ridge along center face
      if (ny > -0.34 && ny < 0.1 && absX < 0.15) {
        const bridge = (1 - absX / 0.15) * Math.sin(((ny + 0.34) / 0.44) * Math.PI);
        z -= bridge * frontMask * radius * (isFemale ? 0.068 : 0.084);
      }
      // Subtle cheekbone prominence
      if (ny > -0.36 && ny < -0.05 && absX > 0.32 && absX < 0.72) {
        const cheek = Math.sin(((absX - 0.32) / 0.4) * Math.PI);
        z -= cheek * frontMask * radius * 0.025;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Anatomical LatheGeometry torso with tapered waist, full ribcage & pectoral/shoulder contour */
function createSculptedTorsoGeo(
  chestR: number,
  waistR: number,
  hipR: number,
  height: number,
  depthScale = 0.78,
): THREE.BufferGeometry {
  const halfH = height * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(hipR * 0.96, -halfH),
    new THREE.Vector2(hipR * 1.02, -halfH + height * 0.12),
    new THREE.Vector2(waistR * 0.98, -halfH + height * 0.34),
    new THREE.Vector2(waistR * 1.03, -halfH + height * 0.52),
    new THREE.Vector2(chestR * 0.97, -halfH + height * 0.74),
    new THREE.Vector2(chestR * 1.03, -halfH + height * 0.89),
    new THREE.Vector2(chestR * 0.82, halfH),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i) * depthScale;
    const ny = (y + halfH) / height;
    // Slight forward pectoral swell on upper front (-Z) and natural spine curve on back (+Z)
    if (z < 0 && ny > 0.52 && ny < 0.92) {
      const pecWave = Math.sin(((ny - 0.52) / 0.4) * Math.PI);
      const centerSplit = 1 - Math.exp(-Math.pow(x / (chestR * 0.25), 2)) * 0.35;
      z -= pecWave * centerSplit * chestR * 0.11;
    }
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Anatomical LatheGeometry limb (bicep/forearm/thigh/calf taper instead of uniform straight tubes) */
function createSculptedLimbGeo(
  rTop: number,
  rMid: number,
  rBot: number,
  height: number,
  muscular = 0.08,
): THREE.BufferGeometry {
  const halfH = height * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(rBot * 0.95, -halfH),
    new THREE.Vector2(rBot * (1 + muscular * 0.4), -halfH + height * 0.18),
    new THREE.Vector2(rMid * (1 + muscular), -halfH + height * 0.46),
    new THREE.Vector2(rMid * (1 + muscular * 0.5), -halfH + height * 0.72),
    new THREE.Vector2(rTop, halfH),
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  geo.computeVertexNormals();
  return geo;
}

/** Sleek forged curved katana blade geometry with tapered kissaki tip & mune ridge bevel */
function createCurvedKatanaGeo(len: number, width = 0.056): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, 0);
  s.lineTo(width * 0.5, 0);
  s.quadraticCurveTo(width * 0.72, -len * 0.52, width * 0.36, -len * 0.88);
  s.lineTo(width * 0.02, -len);
  s.quadraticCurveTo(-width * 0.28, -len * 0.85, -width * 0.32, -len * 0.48);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.008);
  geo.computeVertexNormals();
  return geo;
}

/** Detailed outer anime ear with recessed inner concha */
function buildDetailedEar(skinMat: THREE.Material, scale = 1.0, side: number = 1): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.SphereGeometry(0.041 * scale, 12, 10), skinMat);
  outer.scale.set(0.46, 1.12, 0.68);
  g.add(outer);
  const innerShade = new THREE.Mesh(
    new THREE.SphereGeometry(0.024 * scale, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#c48f72', roughness: 0.78 }),
  );
  innerShade.scale.set(0.32, 0.78, 0.48);
  innerShade.position.set(side * 0.009 * scale, -0.003 * scale, -0.004 * scale);
  g.add(innerShade);
  return g;
}

/** Sculpted Hollow skull mask geometry with pinched cheekbones, protruding jaw/snout, and optional Menos nose */
function createHollowMaskGeo(radius: number, elongated = false): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 30, 22);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / radius;
    const ny = y / radius;
    const nz = z / radius;

    // Narrow skull laterally and elongate vertically for a fierce bony mask profile
    x *= 0.82;
    y *= elongated ? 1.48 : 1.18;

    if (ny < 0) {
      const jt = Math.min(1, -ny);
      x *= 1 - jt * 0.42;
      if (nz < -0.15) {
        // Protruding serrated jaw on -Z
        z -= radius * jt * 0.24 * Math.min(1, -nz * 1.4);
      }
    }
    if (nz < -0.25) {
      const front = Math.min(1, (-nz - 0.25) / 0.75);
      // Hollowed cheekbone dips below eyes
      if (ny > -0.45 && ny < 0.08 && Math.abs(nx) > 0.26) {
        z += radius * 0.08 * front;
      }
      // Sunken eye sockets + pronounced brow ridge
      if (ny > 0.02 && ny < 0.28 && Math.abs(nx) > 0.14 && Math.abs(nx) < 0.56) {
        z += radius * 0.095 * front;
      }
      // Iconic pinched Menos Grande / Hollow snout ridge
      if (Math.abs(nx) < 0.2 && ny > -0.32 && ny < 0.18) {
        const snoutFactor = Math.cos((Math.abs(nx) / 0.2) * (Math.PI * 0.5));
        z -= radius * (elongated ? 0.85 : 0.26) * snoutFactor * front;
      }
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 512×256 Equirectangular painted Hollow skull mask texture (-Z at u=0.75) */
function createHollowMaskTexture(
  maskColor: string,
  markColor: string,
  eyeColor: string,
  elongated = false,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = maskColor;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.75;
  const cy = h * 0.5;

  // Bone shading + subtle fracture lines
  const boneGrad = ctx.createRadialGradient(cx, cy - 10, 8, cx, cy, 96);
  boneGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
  boneGrad.addColorStop(0.7, 'rgba(148,163,184,0.12)');
  boneGrad.addColorStop(1, 'rgba(15,23,42,0.34)');
  ctx.fillStyle = boneGrad;
  ctx.fillRect(cx - 100, cy - 110, 200, 220);

  // Subtle bone hairline cracks
  ctx.strokeStyle = 'rgba(30,41,59,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy - 54);
  ctx.lineTo(cx - 22, cy - 30);
  ctx.lineTo(cx - 28, cy - 16);
  ctx.moveTo(cx + 28, cy - 48);
  ctx.lineTo(cx + 20, cy - 26);
  ctx.stroke();

  // Iconic Arrancar / Menos vertical facial markings
  ctx.fillStyle = markColor;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * 19, cy - 24);
    ctx.lineTo(cx + sx * 30, cy - 20);
    ctx.lineTo(cx + sx * 26, cy + 32);
    ctx.lineTo(cx + sx * 17, cy + 28);
    ctx.closePath();
    ctx.fill();
  }

  // Deep obsidian sunken eye sockets with glowing slit eyes
  for (const sx of [-1, 1]) {
    const ex = cx + sx * (elongated ? 19 : 24);
    const ey = cy - 6;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, elongated ? 11 : 15, elongated ? 8.5 : 10, sx * -0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#030712';
    ctx.fill();

    // Glowing anime Hollow eye pupil inside black socket
    ctx.beginPath();
    ctx.ellipse(ex + sx * 1.2, ey + 0.5, 6.2, 3.6, sx * -0.22, 0, Math.PI * 2);
    ctx.fillStyle = eyeColor;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ex + sx * 1.2, ey + 0.5, 2.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#020617';
    ctx.fill();
    ctx.restore();
  }

  // Dark nasal slits
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + sx * 3.5, cy + (elongated ? 16 : 11), 2.2, 5.2, sx * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
  }

  // Jagged grinning skull teeth row!
  const mouthY = cy + (elongated ? 36 : 32);
  ctx.fillStyle = '#05070c';
  ctx.beginPath();
  ctx.moveTo(cx - 32, mouthY - 5);
  ctx.quadraticCurveTo(cx, mouthY + 18, cx + 32, mouthY - 5);
  ctx.quadraticCurveTo(cx, mouthY + 2, cx - 32, mouthY - 5);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  for (let t = -26; t <= 26; t += 7.5) {
    const curveDrop = (1 - Math.pow(t / 34, 2)) * 5;
    ctx.fillRect(cx + t - 2.6, mouthY - 3 + curveDrop * 0.25, 5.2, 8.5);
    ctx.strokeRect(cx + t - 2.6, mouthY - 3 + curveDrop * 0.25, 5.2, 8.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Hunched predatory Hollow / Vasto Lorde torso with broad back and gaunt waist */
function createHollowTorsoGeo(
  chestR: number,
  waistR: number,
  hipR: number,
  height: number,
  depthRatio = 0.82,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -height * 0.5),
    new THREE.Vector2(hipR * 0.9, -height * 0.44),
    new THREE.Vector2(waistR * 0.86, -height * 0.14),
    new THREE.Vector2(waistR * 0.95, 0.04 * height),
    new THREE.Vector2(chestR * 1.06, height * 0.28),
    new THREE.Vector2(chestR * 0.96, height * 0.44),
    new THREE.Vector2(chestR * 0.42, height * 0.5),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.scale(1.06, 1.0, depthRatio);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Hunched predatory shoulder arch leaning slightly forward on -Z
    const arch = Math.max(0, y / (height * 0.5)) * chestR * 0.22;
    pos.setZ(i, z - arch);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 3D Extruded scalloped anime bat/demon wing membrane (for Ulquiorra & Vasto Lorde bosses) */
function createBatWingGeo(span: number, drop: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(span * 0.45, drop * 0.48, span, drop * 0.36);
  s.quadraticCurveTo(span * 0.82, drop * 0.02, span * 0.78, -drop * 0.34);
  s.quadraticCurveTo(span * 0.6, -drop * 0.14, span * 0.46, -drop * 0.52);
  s.quadraticCurveTo(span * 0.3, -drop * 0.2, span * 0.14, -drop * 0.48);
  s.quadraticCurveTo(span * 0.06, -drop * 0.18, 0, -drop * 0.26);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.016);
  geo.computeVertexNormals();
  return geo;
}

/** Anatomically sculpted anime hand with palm, curved finger cluster, and opposing thumb */
function buildSculptedHand(mat: THREE.Material, scale = 1.0, side: -1 | 1 = 1): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052 * scale, 0.042 * scale, 6, 10), mat);
  palm.scale.set(0.88, 1.05, 1.12);
  hand.add(palm);

  const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.042 * scale, 0.055 * scale, 6, 10), mat);
  fingers.position.set(0, -0.055 * scale, -0.018 * scale);
  fingers.rotation.x = 0.38;
  fingers.scale.set(0.9, 1.0, 0.72);
  hand.add(fingers);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019 * scale, 0.038 * scale, 5, 8), mat);
  thumb.position.set(-side * 0.044 * scale, -0.02 * scale, -0.038 * scale);
  thumb.rotation.set(0.55, 0, side * -0.45);
  hand.add(thumb);
  return hand;
}

export function buildIchigoHero(steelTex: THREE.CanvasTexture): HeroRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 1.03;
  root.add(hips);

  const blackCloth = makeClothMat('#141924', { roughness: 0.84, sheenColor: '#475569' });
  const blackPleat = makeClothMat('#1d2434', { roughness: 0.78, sheenColor: '#64748b' });
  const blackSkirt = makeClothMat('#151a26', { roughness: 0.84, side: THREE.DoubleSide, sheenColor: '#475569' });
  const whiteCloth = makeClothMat('#f4f6f9', { roughness: 0.74, sheenColor: '#ffffff' });
  const redSash = makeClothMat('#c81e1e', { roughness: 0.6, sheenColor: '#fca5a5' });
  const bandageMat = makeClothMat('#f1f5f9', { roughness: 0.76, map: getBandageWrapTexture() });
  const strawMat = makeClothMat('#d6b672', { roughness: 0.9, map: getStrawWeaveTexture() });
  const skinMat = makeSkinMat('#f2c9a8');
  const hairMat = makeHairMat('#f97316', 1.0);
  const hairDeepMat = makeHairMat('#ea580c', 0.86);
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: '#1e2533',
    roughness: 0.28,
    metalness: 0.88,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.16,
    metalness: 0.94,
  });
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: '#f1f5f9',
    map: steelTex,
    roughness: 0.11,
    metalness: 0.96,
    anisotropy: 0.85,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5,
  });

  // Wide White Obi Waist Sash + Sculpted Front Knot + Flowing Tails
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.282, 0.19, 20), whiteCloth);
  obi.position.y = 0.06;
  obi.scale.set(1.04, 1, 0.84);
  obi.castShadow = true;
  hips.add(obi);
  const obiBand = new THREE.Mesh(new THREE.TorusGeometry(0.256, 0.022, 8, 24), whiteCloth);
  obiBand.rotation.x = Math.PI / 2;
  obiBand.scale.set(1.04, 0.84, 1);
  obiBand.position.y = 0.08;
  hips.add(obiBand);
  const obiKnot = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.06, 6, 10), whiteCloth);
  obiKnot.rotation.z = Math.PI / 2;
  obiKnot.position.set(0.02, 0.06, -0.225);
  hips.add(obiKnot);
  for (const side of [-1, 1]) {
    const obiTail = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.36, 0.022), whiteCloth);
    obiTail.position.set(0.02 + side * 0.048, -0.14, -0.235);
    obiTail.rotation.z = side * 0.15;
    obiTail.rotation.x = -0.1;
    hips.add(obiTail);
  }

  // Flowing Tapered Curved Pleated Hakama Skirt Panels (zero flat brick look!)
  const hakamaBack = new THREE.Group();
  hakamaBack.position.set(0, 0.02, 0.05);
  const backShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.42, 0.78, 16, 1, true, Math.PI * 0.62, Math.PI * 0.76),
    blackSkirt,
  );
  backShell.position.set(0, -0.37, 0);
  backShell.scale.set(1.06, 1, 0.9);
  backShell.castShadow = true;
  hakamaBack.add(backShell);
  for (const ang of [-0.42, -0.15, 0.15, 0.42]) {
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.76, 6), blackPleat);
    ridge.position.set(Math.sin(ang) * 0.29, -0.37, Math.cos(ang) * 0.24);
    ridge.rotation.x = 0.18;
    hakamaBack.add(ridge);
  }
  hips.add(hakamaBack);

  const makeFrontHakama = (side: -1 | 1) => {
    const grp = new THREE.Group();
    grp.position.set(side * 0.145, 0.0, -0.12);
    const arcStart = side < 0 ? Math.PI * 1.48 : Math.PI * 1.78;
    const panel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.64, 10, 1, true, arcStart, Math.PI * 0.42),
      blackSkirt,
    );
    panel.position.set(-side * 0.06, -0.31, 0.04);
    panel.castShadow = true;
    grp.add(panel);
    for (const px of [-0.05, 0.04]) {
      const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, 0.62, 6), blackPleat);
      pleat.position.set(px, -0.31, -0.075);
      pleat.rotation.x = -0.1;
      grp.add(pleat);
    }
    return grp;
  };
  const hakamaFrontL = makeFrontHakama(-1);
  const hakamaFrontR = makeFrontHakama(1);
  hips.add(hakamaFrontL, hakamaFrontR);

  // Upper Torso — Tailored Anatomical Shihakusho Kosode
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const chest = new THREE.Mesh(createSculptedTorsoGeo(0.322, 0.222, 0.258, 0.67, 0.8), blackCloth);
  chest.position.y = 0.335;
  chest.castShadow = true;
  torso.add(chest);

  const shoulderCap = new THREE.Mesh(new THREE.CapsuleGeometry(0.132, 0.49, 10, 16), blackCloth);
  shoulderCap.rotation.z = Math.PI / 2;
  shoulderCap.position.y = 0.605;
  shoulderCap.scale.set(0.95, 1, 0.84);
  shoulderCap.castShadow = true;
  torso.add(shoulderCap);

  // Sculpted trapezius / collar-bone transition
  const trap = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.245, 0.13, 18), blackPleat);
  trap.position.y = 0.665;
  trap.scale.set(1.12, 1, 0.82);
  torso.add(trap);

  // Crisp White Inner Shitagi Crossed-V Collar + Black Outer Lapels + Sculpted Throat & Clavicles
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.38, 0.026), whiteCloth);
  collarL.position.set(-0.072, 0.54, -0.236);
  collarL.rotation.set(0.14, 0, -0.34);
  torso.add(collarL);
  const collarR = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.38, 0.026), whiteCloth);
  collarR.position.set(0.072, 0.54, -0.24);
  collarR.rotation.set(0.14, 0, 0.34);
  torso.add(collarR);

  const outerLapelL = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.41, 0.028), blackPleat);
  outerLapelL.position.set(-0.112, 0.52, -0.24);
  outerLapelL.rotation.set(0.14, 0, -0.34);
  torso.add(outerLapelL);
  const outerLapelR = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.41, 0.028), blackPleat);
  outerLapelR.position.set(0.112, 0.52, -0.244);
  outerLapelR.rotation.set(0.14, 0, 0.34);
  torso.add(outerLapelR);

  const throatV = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.056, 0.22, 12), skinMat);
  throatV.scale.set(1.1, 1, 0.42);
  throatV.position.set(0, 0.61, -0.214);
  throatV.rotation.x = 0.14;
  torso.add(throatV);

  // Subtle collarbone definition at neck base
  for (const side of [-1, 1]) {
    const clav = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.075, 4, 8), skinMat);
    clav.rotation.z = Math.PI / 2 + side * 0.22;
    clav.position.set(side * 0.05, 0.655, -0.222);
    torso.add(clav);
  }

  // Iconic Wide Diagonal Crimson Substitute-Shinigami Strap + Silver Rosary Clasp
  const strapFront = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.87, 0.032), redSash);
  strapFront.position.set(0.0, 0.34, -0.262);
  strapFront.rotation.z = -0.56;
  torso.add(strapFront);
  const strapBack = strapFront.clone();
  strapBack.position.z = 0.262;
  strapBack.rotation.z = 0.56;
  torso.add(strapBack);
  const strapShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.078, 0.53), redSash);
  strapShoulder.position.set(-0.22, 0.65, 0);
  torso.add(strapShoulder);

  const claspRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.017, 10, 22), silverMat);
  claspRing.position.set(-0.02, 0.38, -0.286);
  torso.add(claspRing);
  const claspCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), silverMat);
  claspCore.position.set(-0.02, 0.38, -0.292);
  torso.add(claspCore);
  for (const offset of [-0.044, 0.044]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.85, 0.035), whiteCloth);
    seam.position.set(offset * 0.85, 0.34, -0.263);
    seam.rotation.z = -0.56;
    torso.add(seam);
  }
  const neckGuard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.165, 0.11, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    blackSkirt,
  );
  neckGuard.position.set(0, 0.695, 0.03);
  neckGuard.rotation.x = -0.14;
  torso.add(neckGuard);

  // Sculpted Realistic Anime Head — Ichigo Kurosaki with High-Res Painted Face Texture + Sculpted Chin/Nose!
  const head = new THREE.Group();
  head.position.set(0, 0.725, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.095, 0.19, 16), skinMat);
  neck.position.y = -0.01;
  head.add(neck);

  const ichigoFaceTex = createAnimeFaceTexture('#f2c9a8', '#d97706', '#9a3412', {
    isIchigo: true,
    serious: true,
  });
  const headFaceMat = makeSkinMat('#f2c9a8', ichigoFaceTex);
  const cranium = new THREE.Mesh(createAnimeHeadGeo(0.222, false), headFaceMat);
  cranium.position.y = 0.142;
  cranium.castShadow = true;
  head.add(cranium);

  for (const side of [-1, 1]) {
    const ear = buildDetailedEar(skinMat, 1.0, side);
    ear.position.set(side * 0.198, 0.125, 0.015);
    head.add(ear);
  }

  // Iconic Blazing Orange Layered Spiky Ichigo Hair (Curved Tapered Locks, 100% Clear Eyes/Brows!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.236, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.position.set(0, 0.2, 0.034);
  hairCap.rotation.x = 0.24;
  hairCap.scale.set(1.04, 0.94, 1.08);
  hairCap.castShadow = true;
  head.add(hairCap);

  const spikeDefs: [number, number, number, number, number, number, number, number, boolean][] = [
    // Dramatic crown spikes fanning upward and back
    [0, 0.43, 0.03, 0.084, 0.35, -0.22, 0, 0.22, false],
    [-0.1, 0.4, 0.06, 0.074, 0.32, -0.28, 0.42, 0.24, false],
    [0.1, 0.4, 0.06, 0.074, 0.32, -0.28, -0.42, 0.24, false],
    [-0.18, 0.33, 0.03, 0.07, 0.29, -0.2, 0.85, 0.22, true],
    [0.18, 0.33, 0.03, 0.07, 0.29, -0.2, -0.85, 0.22, true],
    // Side flaring tufts & jaw-framing sideburns
    [-0.22, 0.25, -0.01, 0.064, 0.27, -0.16, 1.18, 0.2, false],
    [0.22, 0.25, -0.01, 0.064, 0.27, -0.16, -1.18, 0.2, false],
    [-0.2, 0.11, -0.075, 0.042, 0.25, Math.PI + 0.18, 0.18, 0.18, true],
    [0.2, 0.11, -0.075, 0.042, 0.25, Math.PI + 0.18, -0.18, 0.18, true],
    // Layered swept back spikes & nape
    [0, 0.3, 0.22, 0.092, 0.34, 1.05, 0, 0.26, false],
    [-0.12, 0.28, 0.21, 0.076, 0.3, 1.02, 0.42, 0.24, true],
    [0.12, 0.28, 0.21, 0.076, 0.3, 1.02, -0.42, 0.24, true],
    [0, 0.14, 0.24, 0.088, 0.28, 1.52, 0, 0.2, true],
    [-0.13, 0.12, 0.22, 0.072, 0.25, 1.58, 0.35, 0.2, true],
    [0.13, 0.12, 0.22, 0.072, 0.25, 1.58, -0.35, 0.2, true],
    // Iconic asymmetric forehead bangs & slender bridge lock between fierce amber eyes!
    [-0.015, 0.258, -0.218, 0.032, 0.22, Math.PI + 0.26, 0.16, -0.18, false],
    [-0.1, 0.278, -0.205, 0.048, 0.18, Math.PI + 0.34, 0.24, -0.16, false],
    [0.1, 0.278, -0.205, 0.048, 0.18, Math.PI + 0.34, -0.24, -0.16, false],
    [-0.165, 0.248, -0.165, 0.044, 0.18, Math.PI + 0.36, 0.42, -0.14, true],
    [0.165, 0.248, -0.165, 0.044, 0.18, Math.PI + 0.36, -0.42, -0.14, true],
    [-0.04, 0.365, -0.12, 0.056, 0.25, -0.95, 0.14, 0.18, false],
    [0.06, 0.355, -0.11, 0.052, 0.23, -1.0, -0.18, 0.18, true],
    [-0.14, 0.355, -0.05, 0.05, 0.22, -0.78, 0.56, 0.18, false],
    [0.14, 0.355, -0.05, 0.05, 0.22, -0.78, -0.56, 0.18, true],
  ];
  for (const [sx, sy, sz, rad, len, rx, rz, bend, deep] of spikeDefs) {
    const spike = new THREE.Mesh(createCurvedHairLockGeo(rad, len, bend), deep ? hairDeepMat : hairMat);
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    spike.castShadow = true;
    head.add(spike);
  }
  torso.add(head);

  // Articulated Arms with Flared Sculpted Shinigami Kimono Sleeves + Sculpted Hands
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.365, 0.56, 0);

    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), blackCloth);
    delt.scale.set(1.02, 1.08, 0.94);
    delt.castShadow = true;
    shoulder.add(delt);

    const upper = new THREE.Mesh(createSculptedLimbGeo(0.106, 0.118, 0.128, 0.33, 0.06), blackCloth);
    upper.position.y = -0.15;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.31, 0);
    shoulder.add(elbow);

    const fore = new THREE.Mesh(createSculptedLimbGeo(0.114, 0.138, 0.154, 0.28, 0.08), blackPleat);
    fore.position.y = -0.14;
    fore.castShadow = true;
    elbow.add(fore);

    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 0.11, 12), bandageMat);
    wrap.position.y = -0.29;
    elbow.add(wrap);

    const hand = buildSculptedHand(skinMat, 1.04, side);
    hand.position.y = -0.36;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const left = makeArm(-1);
  const right = makeArm(1);
  torso.add(left.shoulder, right.shoulder);

  // ICONIC SELECTABLE ARSENAL (0: Shikai Zangetsu, 1: Twin Tensa, 2: Senbonzakura, 3: Hyorinmaru)
  const handSwordMount = new THREE.Group();
  handSwordMount.position.set(0, -0.36, -0.02);
  right.elbow.add(handSwordMount);

  // Weapon 0: Shikai Zangetsu Cleaver
  const w0Group = new THREE.Group();
  handSwordMount.add(w0Group);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.88, 14), bandageMat);
  hilt.position.y = 0.05;
  w0Group.add(hilt);
  for (let w = 0; w < 8; w++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 6, 14), silverMat);
    band.rotation.x = Math.PI / 2 + (w % 2 === 0 ? 0.18 : -0.18);
    band.position.y = -0.3 + w * 0.1;
    w0Group.add(band);
  }
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.09, 12), gunmetalMat);
  pommel.position.y = -0.38;
  w0Group.add(pommel);
  for (let cl = 0; cl < 4; cl++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), silverMat);
    link.position.set(0, -0.44 - cl * 0.048, 0.02);
    link.rotation.y = cl % 2 === 0 ? 0 : Math.PI / 2;
    w0Group.add(link);
  }

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.09, 0.0);
  bladeShape.lineTo(0.32, 0.0);
  bladeShape.quadraticCurveTo(0.46, 1.35, 0.36, 2.55);
  bladeShape.quadraticCurveTo(0.24, 3.05, -0.02, 3.24);
  bladeShape.quadraticCurveTo(-0.14, 2.2, -0.11, 0.0);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0.46, -0.022);
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.castShadow = true;
  w0Group.add(bladeMesh);

  const spineShape = new THREE.Shape();
  spineShape.moveTo(-0.12, 0.0);
  spineShape.lineTo(0.11, 0.0);
  spineShape.quadraticCurveTo(0.18, 1.4, 0.09, 2.98);
  spineShape.lineTo(-0.04, 3.16);
  spineShape.quadraticCurveTo(-0.16, 2.0, -0.12, 0.0);
  const spineGeo = new THREE.ExtrudeGeometry(spineShape, { depth: 0.06, bevelEnabled: false });
  spineGeo.translate(0, 0.46, -0.03);
  const spineMesh = new THREE.Mesh(spineGeo, gunmetalMat);
  w0Group.add(spineMesh);

  // Weapon 1: Twin Tensa Zangetsu (Black & Crimson Katana + Offhand Cleaver)
  const w1Group = new THREE.Group();
  w1Group.visible = false;
  handSwordMount.add(w1Group);
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#991b1b',
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const blackSteelMat = new THREE.MeshStandardMaterial({
    color: '#09090b',
    emissive: '#450a0a',
    emissiveIntensity: 0.35,
    metalness: 0.9,
    roughness: 0.18,
  });
  const tensaHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.66, 12), crimsonMat);
  tensaHilt.position.y = 0.04;
  const tensaGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 8), blackSteelMat);
  tensaGuard.position.y = 0.39;
  const tensaBlade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.9, 0.036), blackSteelMat);
  tensaBlade.position.set(0.02, 1.86, 0);
  tensaBlade.castShadow = true;
  const tensaEdge = new THREE.Mesh(new THREE.BoxGeometry(0.025, 2.86, 0.042), crimsonMat);
  tensaEdge.position.set(0.075, 1.86, 0);
  w1Group.add(tensaHilt, tensaGuard, tensaBlade, tensaEdge);

  // Weapon 2: Senbonzakura Blossom Katana (Golden Guard + Sakura Pink Edge)
  const w2Group = new THREE.Group();
  w2Group.visible = false;
  handSwordMount.add(w2Group);
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.88, roughness: 0.22 });
  const sakuraBladeMat = new THREE.MeshStandardMaterial({
    color: '#f9a8d4',
    emissive: '#ec4899',
    emissiveIntensity: 0.42,
    metalness: 0.72,
    roughness: 0.16,
  });
  const sHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.62, 12), new THREE.MeshStandardMaterial({ color: '#9d174d', roughness: 0.6 }));
  sHilt.position.y = 0.04;
  const sGuard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.24), goldMat);
  sGuard.position.y = 0.37;
  const sBlade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.75, 0.032), bladeMat);
  sBlade.position.set(0, 1.76, 0);
  const sPetalEdge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.72, 0.038), sakuraBladeMat);
  sPetalEdge.position.set(0.07, 1.76, 0);
  w2Group.add(sHilt, sGuard, sBlade, sPetalEdge);

  // Weapon 3: Hyorinmaru Frost Odachi (Ice-Crystal Crescent Guard + Cyan Frost Blade)
  const w3Group = new THREE.Group();
  w3Group.visible = false;
  handSwordMount.add(w3Group);
  const iceMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.62,
    metalness: 0.55,
    roughness: 0.12,
  });
  const hHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.72, 12), new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.55 }));
  hHilt.position.y = 0.04;
  const hStarGuard = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
  hStarGuard.scale.set(1.2, 0.32, 1.2);
  hStarGuard.position.y = 0.41;
  const hBlade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.25, 0.04), iceMat);
  hBlade.position.set(0.03, 2.04, 0);
  hBlade.castShadow = true;
  w3Group.add(hHilt, hStarGuard, hBlade);

  const auraMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bladeAura = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.72, 0.06), auraMat);
  bladeAura.position.set(0.32, 2.02, 0);
  bladeAura.visible = false;
  handSwordMount.add(bladeAura);

  const ribbonMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  const swordRibbon = new THREE.Mesh(new THREE.PlaneGeometry(0.001, 0.001), ribbonMat);
  swordRibbon.visible = false;

  // Articulated Legs — Wide Pleated Hakama, Smooth Tabi Socks & Woven Waraji Sandals!
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, -0.02, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.19, 0.48, 16), blackCloth);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.46, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.145, 0.36, 16), blackPleat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.19, 12), whiteCloth);
    ankle.position.y = -0.41;
    knee.add(ankle);

    const sandal = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 6, 10), strawMat);
    sandal.rotation.x = Math.PI / 2;
    sandal.scale.set(1.15, 1, 0.42);
    sandal.position.set(0, -0.535, -0.055);
    sandal.castShadow = true;
    knee.add(sandal);

    const tabiFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.14, 6, 10), whiteCloth);
    tabiFoot.rotation.x = Math.PI / 2;
    tabiFoot.scale.set(1.02, 1, 0.72);
    tabiFoot.position.set(0, -0.485, -0.05);
    knee.add(tabiFoot);

    const sandalStrap = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.024, 0.07), redSash);
    sandalStrap.position.set(0, -0.46, -0.095);
    knee.add(sandalStrap);

    return { hip, knee };
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  hips.add(leftLeg.hip, rightLeg.hip);

  // Dual Layered Sweeping Slash Crescents
  const slashOuterMat = new THREE.MeshBasicMaterial({
    color: '#0ea5e9',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const slashArcOuter = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 4.35, 28, 1, -Math.PI * 0.72, Math.PI * 1.25),
    slashOuterMat,
  );
  slashArcOuter.rotation.x = -Math.PI / 2;
  slashArcOuter.position.set(0, 1.35, -1.55);
  root.add(slashArcOuter);

  const slashInnerMat = new THREE.MeshBasicMaterial({
    color: '#f0f9ff',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const slashArcInner = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 3.95, 24, 1, -Math.PI * 0.65, Math.PI * 1.12),
    slashInnerMat,
  );
  slashArcInner.rotation.x = -Math.PI / 2;
  slashArcInner.position.set(0, 1.36, -1.55);
  root.add(slashArcInner);

  // Reishi Air-Walk / Glide Wings
  const reishiWings = new THREE.Group();
  reishiWings.position.set(0, 1.45, 0.25);
  const wingMat = new THREE.MeshBasicMaterial({
    color: '#7dd3fc',
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.66), wingMat);
    w.position.set(side * 1.08, 0, 0.1);
    w.rotation.z = side * -0.22;
    w.rotation.y = side * 0.28;
    reishiWings.add(w);
  }
  reishiWings.visible = false;
  root.add(reishiWings);

  // Orbiting Bankai / Soul Fever spiritual pressure ring at Ichigo's feet
  const bankaiRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  bankaiRing.rotation.x = Math.PI / 2;
  bankaiRing.position.y = 0.22;
  root.add(bankaiRing);

  return {
    root,
    hips,
    torso,
    head,
    leftShoulder: left.shoulder,
    leftElbow: left.elbow,
    rightShoulder: right.shoulder,
    rightElbow: right.elbow,
    handSwordMount,
    bladeAura,
    swordRibbon,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    hakamaBack,
    hakamaFrontL,
    hakamaFrontR,
    slashArcOuter,
    slashArcInner,
    reishiWings,
    bankaiRing,
    bladeMat,
    weaponGroups: [w0Group, w1Group, w2Group, w3Group],
  };
}

/**
 * Composite 3D anime crossover hero (Ally fighting with Ichigo or Rival dueling Ichigo!)
 */
/**
 * Equirectangular 1024×512 semi-realistic anime-3D face texture mapped onto the head sphere.
 * In Three.js SphereGeometry, u = 0.75 points straight along -Z (the character's forward face).
 */
function createAnimeFaceTexture(
  skinColor: string,
  irisColor: string,
  browColor: string,
  opts: {
    isFemale?: boolean;
    isRukia?: boolean;
    isIchigo?: boolean;
    grin?: boolean;
    visor?: boolean;
    serious?: boolean;
    luffyScar?: boolean;
    whiskers?: boolean;
    tanjiroScar?: boolean;
    renjiTattoo?: boolean;
    tearsColor?: string;
    eyeMarkColor?: string;
    eyepatch?: 'left' | 'right';
    scar?: 'diagonal';
    mustache?: boolean;
    glasses?: boolean;
    hollowEyes?: boolean;
    squintSmile?: boolean;
    skullFace?: boolean;
  } = {},
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Smooth warm base skin tone across head sphere
  ctx.fillStyle = opts.skullFace ? '#e2e8f0' : skinColor;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical skin-tone subsurface warmth (warmer ears/cheeks/neck, lighter forehead/nose)
  const cx = w * 0.75; // exact -Z forward face center
  const cy = h * 0.5;
  const faceGlow = ctx.createRadialGradient(cx, cy - 8, 12, cx, cy + 12, 130);
  faceGlow.addColorStop(0, opts.skullFace ? 'rgba(255,255,255,0.22)' : 'rgba(255, 244, 234, 0.16)');
  faceGlow.addColorStop(0.6, 'rgba(255, 224, 200, 0.05)');
  faceGlow.addColorStop(1, opts.skullFace ? 'rgba(15, 23, 42, 0.35)' : 'rgba(124, 45, 18, 0.12)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(cx - 160, cy - 140, 320, 280);

  // Soft lower jawline / under-chin volumetric contour
  const jawShade = ctx.createLinearGradient(0, cy + 44, 0, cy + 108);
  jawShade.addColorStop(0, 'rgba(120, 53, 15, 0)');
  jawShade.addColorStop(1, opts.skullFace ? 'rgba(15, 23, 42, 0.42)' : 'rgba(120, 53, 15, 0.22)');
  ctx.fillStyle = jawShade;
  ctx.fillRect(cx - 115, cy + 44, 230, 66);

  if (opts.visor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // Soft cheekbone blush, forehead hair-fringe shadow & temple contour
  if (!opts.skullFace && !opts.hollowEyes) {
    for (const side of [-1, 1]) {
      const bx = cx + side * 56;
      const by = cy + 28;
      const blush = ctx.createRadialGradient(bx, by, 4, bx, by, 38);
      blush.addColorStop(0, opts.isFemale ? 'rgba(244, 114, 182, 0.36)' : 'rgba(234, 88, 12, 0.15)');
      blush.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = blush;
      ctx.fillRect(bx - 42, by - 42, 84, 84);
    }
  }

  // Subtle top forehead hair-cast shadow & brow-ridge ambient occlusion
  const topShadow = ctx.createLinearGradient(0, cy - 82, 0, cy + 12);
  topShadow.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
  topShadow.addColorStop(0.55, 'rgba(15, 23, 42, 0.08)');
  topShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(cx - 114, cy - 82, 228, 94);

  // Expressive semi-realistic cinematic anime eyes
  const drawEye = (side: -1 | 1) => {
    const ex = cx + side * 43;
    const ey = cy - 4;
    const ew = opts.isFemale ? 28.5 : 26;
    const eh = opts.isFemale ? 18.5 : 15.2;

    if (opts.squintSmile) {
      // Gin Ichimaru iconic sly fox-curved closed eyes
      ctx.beginPath();
      ctx.moveTo(ex - ew * 0.9, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 10, ex + ew * 0.95, ey + 3);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(ex - side * 25, ey - 18);
      ctx.quadraticCurveTo(ex, ey - 24, ex + side * 27, ey - 22);
      ctx.strokeStyle = browColor;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      return;
    }

    if (opts.skullFace) {
      // Barragan dark sunken skeletal eye cavity with fiery crimson/violet pinprick soul flame
      ctx.beginPath();
      ctx.ellipse(ex, ey, ew * 1.05, eh * 1.25, side * -0.1, 0, Math.PI * 2);
      ctx.fillStyle = '#020617';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = irisColor;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      return;
    }

    // Soft orbital eye socket shadow
    const sock = ctx.createRadialGradient(ex, ey - 2, ew * 0.4, ex, ey, ew * 1.45);
    sock.addColorStop(0, 'rgba(124, 45, 18, 0.11)');
    sock.addColorStop(1, 'rgba(124, 45, 18, 0)');
    ctx.fillStyle = sock;
    ctx.fillRect(ex - 48, ey - 32, 96, 64);

    // Optional Grimmjow / Espada outer eye shadow flare
    if (opts.eyeMarkColor) {
      ctx.fillStyle = opts.eyeMarkColor;
      ctx.beginPath();
      ctx.moveTo(ex + side * ew * 0.4, ey - eh * 0.6);
      ctx.lineTo(ex + side * (ew + 16), ey - eh * 1.05);
      ctx.lineTo(ex + side * (ew + 10), ey + eh * 0.4);
      ctx.closePath();
      ctx.fill();
    }

    // Sclera almond shape (jet-black for Hollow Ichigo / White Zangetsu, bright white otherwise)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, ew, eh, side * -0.055, 0, Math.PI * 2);
    if (opts.hollowEyes) {
      ctx.fillStyle = '#030712';
    } else {
      const sclGrad = ctx.createRadialGradient(ex, ey, 4, ex, ey, ew);
      sclGrad.addColorStop(0, '#ffffff');
      sclGrad.addColorStop(0.75, '#f8fafc');
      sclGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = sclGrad;
    }
    ctx.fill();
    ctx.clip();

    if (!opts.hollowEyes) {
      const lidOcc = ctx.createLinearGradient(0, ey - eh, 0, ey + 2);
      lidOcc.addColorStop(0, 'rgba(51, 65, 85, 0.38)');
      lidOcc.addColorStop(1, 'rgba(51, 65, 85, 0)');
      ctx.fillStyle = lidOcc;
      ctx.fillRect(ex - ew, ey - eh, ew * 2, eh * 0.9);
    }

    const ir = opts.isFemale ? 14.2 : opts.isIchigo ? 12.2 : 12.6;
    const ix = ex - side * 1.2;
    const iy = ey + 1.5;

    // Outer limbal ring
    ctx.beginPath();
    ctx.ellipse(ix, iy, ir, ir * 1.08, 0, 0, Math.PI * 2);
    ctx.fillStyle = opts.hollowEyes ? '#b45309' : '#0f172a';
    ctx.fill();

    // Main vibrant iris gradient
    const ig = ctx.createLinearGradient(ix, iy - ir, ix, iy + ir);
    ig.addColorStop(0, opts.hollowEyes ? '#facc15' : '#1e293b');
    ig.addColorStop(0.32, opts.hollowEyes ? '#fde047' : irisColor);
    ig.addColorStop(0.78, opts.hollowEyes ? '#eab308' : irisColor);
    ig.addColorStop(1, opts.hollowEyes ? '#fef9c3' : '#e0f2fe');
    ctx.beginPath();
    ctx.ellipse(ix, iy, ir * 0.87, ir * 0.95, 0, 0, Math.PI * 2);
    ctx.fillStyle = ig;
    ctx.fill();

    // Radial iris fiber highlights
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 14; r++) {
      const a = (r / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ix + Math.cos(a) * ir * 0.38, iy + Math.sin(a) * ir * 0.42);
      ctx.lineTo(ix + Math.cos(a) * ir * 0.82, iy + Math.sin(a) * ir * 0.88);
      ctx.stroke();
    }
    ctx.restore();

    // Deep pupil
    ctx.beginPath();
    ctx.ellipse(ix, iy, ir * 0.38, ir * 0.46, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#020617';
    ctx.fill();

    // Lower-iris luminous crescent bounce + crisp dual specular catchlights
    ctx.beginPath();
    ctx.ellipse(ix, iy + ir * 0.42, ir * 0.56, ir * 0.28, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ix - side * 4.4 - 2.4, iy - 4.6, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ix + 4.8, iy + 5.6, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Delicate wet tear-line gleam along lower sclera
    ctx.beginPath();
    ctx.moveTo(ex - side * ew * 0.65, ey + eh * 0.72);
    ctx.quadraticCurveTo(ex, ey + eh * 0.95, ex + side * ew * 0.75, ey + eh * 0.65);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Crisp tapered upper lash line + outer corner eyelash flick
    ctx.beginPath();
    ctx.moveTo(ex - side * ew * 1.06, ey + 2.2);
    ctx.quadraticCurveTo(ex, ey - eh * 1.32, ex + side * ew * 1.24, ey - (opts.isFemale ? 4.2 : 1.5));
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = opts.isFemale ? 5.8 : 4.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (opts.isFemale) {
      ctx.beginPath();
      ctx.moveTo(ex + side * ew * 1.12, ey - 3.0);
      ctx.lineTo(ex + side * ew * 1.36, ey - 8.5);
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    // Subtle upper double-eyelid crease above eye
    ctx.beginPath();
    ctx.moveTo(ex - side * ew * 0.72, ey - eh * 1.05);
    ctx.quadraticCurveTo(ex, ey - eh * 1.62, ex + side * ew * 0.85, ey - eh * 0.92);
    ctx.strokeStyle = 'rgba(124, 45, 18, 0.36)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Subtle lower lash contour
    ctx.beginPath();
    ctx.moveTo(ex - side * ew * 0.55, ey + eh * 0.84);
    ctx.quadraticCurveTo(ex, ey + eh * 1.04, ex + side * ew * 0.7, ey + eh * 0.74);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Feathered expressive eyebrow
    const browInY = ey - (opts.serious ? 23 : 28);
    const browOutY = ey - (opts.serious ? 33 : 32);
    ctx.beginPath();
    ctx.moveTo(ex - side * 25, browInY);
    ctx.quadraticCurveTo(ex, ey - (opts.serious ? 31 : 36), ex + side * 27, browOutY);
    ctx.strokeStyle = browColor;
    ctx.lineWidth = opts.isFemale ? 4.0 : 5.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Iconic Ulquiorra emerald tear streaks down cheeks
    if (opts.tearsColor) {
      ctx.fillStyle = opts.tearsColor;
      ctx.beginPath();
      ctx.moveTo(ex - 9, ey + eh * 0.85);
      ctx.lineTo(ex + 9, ey + eh * 0.85);
      ctx.lineTo(ex + 5, ey + 64);
      ctx.lineTo(ex - 5, ey + 64);
      ctx.closePath();
      ctx.fill();
    }
  };
  drawEye(-1);
  drawEye(1);

  // Strapped anime eyepatch (side = -1 -> character right eye at cx-43, side = +1 -> character left eye at cx+43)
  if (opts.eyepatch) {
    const pSide = opts.eyepatch === 'right' ? -1 : 1;
    const px = cx + pSide * 43;
    const py = cy - 4;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(cx - 130, py - 24);
    ctx.lineTo(px, py);
    ctx.lineTo(cx + 130, py + 12);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(px, py + 2, 31, 24, pSide * -0.08, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Sleek rectangular anime spectacles (Aizen / Szayelaporro)
  if (opts.glasses) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.2;
    for (const s of [-1, 1]) {
      ctx.strokeRect(cx + s * 43 - 26, cy - 20, 52, 28);
    }
    ctx.beginPath();
    ctx.moveTo(cx - 17, cy - 8);
    ctx.lineTo(cx + 17, cy - 8);
    ctx.stroke();
  }

  // Kenpachi fierce diagonal facial scar across left cheek/eye
  if (opts.scar === 'diagonal') {
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 46);
    ctx.lineTo(cx + 68, cy + 44);
    ctx.stroke();
  }

  // Realistic subtle anime nose bridge highlight + nostril shadow
  const bridgeGrad = ctx.createLinearGradient(cx, cy - 6, cx, cy + 34);
  bridgeGrad.addColorStop(0, 'rgba(255, 250, 244, 0)');
  bridgeGrad.addColorStop(0.65, 'rgba(255, 250, 244, 0.38)');
  bridgeGrad.addColorStop(1, 'rgba(255, 250, 244, 0)');
  ctx.fillStyle = bridgeGrad;
  ctx.fillRect(cx - 3.5, cy - 6, 7, 40);

  ctx.fillStyle = 'rgba(124, 45, 18, 0.36)';
  ctx.beginPath();
  ctx.moveTo(cx + 2.5, cy + 16);
  ctx.lineTo(cx - 3.5, cy + 32);
  ctx.lineTo(cx + 5.0, cy + 33.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - 6, cy + 34, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 6, cy + 34, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(124, 45, 18, 0.28)';
  ctx.fill();

  // Iconic facial markings baked sharply onto skin
  if (opts.luffyScar) {
    ctx.strokeStyle = '#6b2718';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 54, cy + 20);
    ctx.quadraticCurveTo(cx - 42, cy + 28, cx - 28, cy + 24);
    ctx.stroke();
    for (const sx of [-48, -40, -33]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx, cy + 19);
      ctx.lineTo(cx + sx - 1, cy + 29);
      ctx.stroke();
    }
  }
  if (opts.whiskers) {
    ctx.strokeStyle = 'rgba(55, 48, 42, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let wIdx = -1; wIdx <= 1; wIdx++) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 42, cy + 26 + wIdx * 9);
        ctx.lineTo(cx + side * 74, cy + 28 + wIdx * 11);
        ctx.stroke();
      }
    }
  }
  if (opts.tanjiroScar) {
    ctx.fillStyle = '#9f1239';
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 52);
    ctx.lineTo(cx - 18, cy - 66);
    ctx.lineTo(cx - 10, cy - 48);
    ctx.lineTo(cx - 22, cy - 38);
    ctx.closePath();
    ctx.fill();
  }
  if (opts.renjiTattoo) {
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 14, cy - 58);
      ctx.lineTo(cx + side * 66, cy - 48);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + side * 38, cy - 53);
      ctx.lineTo(cx + side * 52, cy - 68);
      ctx.stroke();
    }
  }

  // Yhwach iconic sweeping Quincy King mustache & goatee
  if (opts.mustache) {
    ctx.fillStyle = '#09090b';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 40);
      ctx.quadraticCurveTo(cx + s * 22, cy + 36, cx + s * 36, cy + 54);
      ctx.quadraticCurveTo(cx + s * 20, cy + 49, cx, cy + 47);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 68);
    ctx.lineTo(cx + 10, cy + 68);
    ctx.lineTo(cx, cy + 88);
    ctx.closePath();
    ctx.fill();
  }

  // Natural 3D shaded lips / confident grin / skeletal teeth
  if (opts.skullFace) {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(cx - 28, cy + 46, 56, 16);
    ctx.fillStyle = '#f8fafc';
    for (let tx = -24; tx <= 22; tx += 8) {
      ctx.fillRect(cx + tx, cy + 47, 5, 14);
    }
  } else if (opts.squintSmile) {
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 49);
    ctx.quadraticCurveTo(cx, cy + 65, cx + 26, cy + 46);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (opts.grin) {
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 51);
    ctx.quadraticCurveTo(cx, cy + 64, cx + 22, cy + 49);
    ctx.quadraticCurveTo(cx, cy + 53, cx - 22, cy + 51);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else if (opts.isFemale) {
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 52);
    ctx.quadraticCurveTo(cx - 4, cy + 49.5, cx, cy + 52.5);
    ctx.quadraticCurveTo(cx + 4, cy + 49.5, cx + 14, cy + 52);
    ctx.strokeStyle = '#be6a6d';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy + 56.5, 9, 3.2, 0, 0, Math.PI);
    ctx.fillStyle = 'rgba(225, 130, 140, 0.42)';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 53);
    ctx.quadraticCurveTo(cx + 2, cy + 56, cx + 18, cy + 50);
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.9;
    ctx.lineCap = 'round';
    ctx.stroke();

    const lipShade = ctx.createRadialGradient(cx, cy + 58, 2, cx, cy + 58, 12);
    lipShade.addColorStop(0, 'rgba(124, 45, 18, 0.24)');
    lipShade.addColorStop(1, 'rgba(124, 45, 18, 0)');
    ctx.fillStyle = lipShade;
    ctx.fillRect(cx - 14, cy + 52, 28, 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildCrossoverHero(spec: CrossoverHeroSpec): CrossoverHeroRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.04;
  root.add(body);

  const nm = spec.name.toLowerCase();
  const isGoku = nm.includes('goku');
  const isLuffy = nm.includes('luffy');
  const isNaruto = nm.includes('naruto');
  const isRukia = nm.includes('rukia');
  const isTanjiro = nm.includes('tanjiro');
  const isGojo = nm.includes('gojo');
  const isLevi = nm.includes('levi');
  const isKillua = nm.includes('killua');
  const isNatsu = nm.includes('natsu');
  const isAizen = nm.includes('aizen');
  const isUlquiorra = nm.includes('ulquiorra');
  const isGrimmjow = nm.includes('grimmjow');
  const isYhwach = nm.includes('yhwach');
  const isByakuya = nm.includes('byakuya');
  const isKenpachi = nm.includes('kenpachi');
  const isGin = nm.includes('gin') && !nm.includes('ginjo');
  const isGinjo = nm.includes('ginjo');
  const isTosen = nm.includes('tosen');
  const isBarragan = nm.includes('barragan');
  const isStarrk = nm.includes('starrk');
  const isNnoitra = nm.includes('nnoitra');
  const isSzayel = nm.includes('szayel');
  const isYammy = nm.includes('yammy');
  const isTsukishima = nm.includes('tsukishima');
  const isAskin = nm.includes('askin');
  const isBambietta = nm.includes('bambietta');
  const isBazzB = nm.includes('bazz-b');
  const isJugram = nm.includes('jugram');
  const isWhiteZangetsu = nm.includes('white zangetsu');
  const isFemale = isRukia || isBambietta || nm.includes('saber') || nm.includes('artoria');
  const isVillainCmd =
    spec.role === 'rival' &&
    (isAizen ||
      isUlquiorra ||
      isGrimmjow ||
      isYhwach ||
      isByakuya ||
      isKenpachi ||
      isGin ||
      isGinjo ||
      isTosen ||
      isBarragan ||
      isStarrk ||
      isNnoitra ||
      isSzayel ||
      isYammy ||
      isTsukishima ||
      isAskin ||
      isBambietta ||
      isBazzB ||
      isJugram ||
      isWhiteZangetsu);
  const isEspadaWithHole = isUlquiorra || isGrimmjow || isNnoitra || isStarrk || isYammy;

  // Authentic portrait-matched color overrides (lifted slightly above pure black so cloth folds read in 3D!)
  const torsoCol = isGoku
    ? '#f97316'
    : isLuffy
      ? '#dc2626'
      : isNaruto
        ? '#f97316'
        : isRukia
          ? '#161c2b'
          : isTanjiro
            ? '#161c2b'
            : isGojo
              ? '#161d2f'
              : isLevi
                ? '#365314'
                : isKillua
                  ? '#1e293b'
                  : isNatsu
                    ? '#1c1f2b'
                    : spec.robeColor;
  const innerCol = isGoku
    ? '#1d4ed8'
    : isLuffy
      ? spec.skinColor
      : isNaruto
        ? '#141923'
        : isRukia
          ? '#e2e8f0'
          : isTanjiro
            ? '#10b981'
            : isLevi
              ? '#f8fafc'
              : isNatsu
                ? '#f8fafc'
                : spec.secondaryColor;
  const pantsCol = isGoku
    ? '#ea580c'
    : isLuffy
      ? '#1d4ed8'
      : isNaruto
        ? '#ea580c'
        : isRukia
          ? '#131824'
          : isLevi
            ? '#f1f5f9'
            : isKillua
              ? '#334155'
              : isNatsu
                ? '#1e293b'
                : spec.robeColor;
  const beltCol = isGoku
    ? '#1d4ed8'
    : isLuffy
      ? '#facc15'
      : isRukia
        ? '#f8fafc'
        : isTanjiro
          ? '#f8fafc'
          : isNatsu
            ? '#f59e0b'
            : spec.secondaryColor;
  const bootCol = isGoku
    ? '#1e3a8a'
    : isLuffy
      ? '#78350f'
      : isLevi
        ? '#451a03'
        : isRukia
          ? '#f8fafc'
          : '#161c28';
  const hairCol = isGoku
    ? '#141822'
    : isNatsu
      ? '#fb7185'
      : isRukia
        ? '#141924'
        : isKillua
          ? '#f1f5f9'
          : isGojo
            ? '#f8fafc'
            : spec.hairColor;
  const armSleeveCol = isGoku || isLuffy || isNatsu ? spec.skinColor : torsoCol;
  const cuffCol = isGoku
    ? '#1d4ed8'
    : isLuffy
      ? spec.skinColor
      : isNatsu
        ? '#141822'
        : spec.secondaryColor;

  const primaryMat = makeClothMat(torsoCol, { roughness: 0.78 });
  const secMat = makeClothMat(innerCol, { roughness: 0.68 });
  const pantsMat = makeClothMat(pantsCol, { roughness: 0.82 });
  const beltMat = makeClothMat(beltCol, { roughness: 0.68 });
  const bootMat = new THREE.MeshStandardMaterial({ color: bootCol, roughness: 0.5, metalness: 0.16 });
  const hairMat = makeHairMat(hairCol, 1.0);
  const hairDarkMat = makeHairMat(hairCol, 0.78);
  const skinMat = makeSkinMat(spec.skinColor);
  const sleeveMat =
    armSleeveCol === spec.skinColor ? skinMat : makeClothMat(armSleeveCol, { roughness: 0.76 });
  const cuffMat = makeClothMat(cuffCol, { roughness: 0.62 });
  const strawMat = makeClothMat('#d9b672', { roughness: 0.9, map: getStrawWeaveTexture() });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.7 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.22, metalness: 0.86 });
  const iceMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.55,
  });
  const energyMat = new THREE.MeshStandardMaterial({
    color: spec.energyColor,
    emissive: spec.energyColor,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.48,
  });

  // ── 1. Sculpted Anatomical Legs & Authentic Footwear ──
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx, 0.02, 0);

    const isHakama = isRukia || isVillainCmd;
    const thigh = new THREE.Mesh(
      createSculptedLimbGeo(isHakama ? 0.175 : 0.152, isHakama ? 0.195 : 0.146, isHakama ? 0.208 : 0.128, 0.5, isHakama ? 0.04 : 0.12),
      pantsMat,
    );
    thigh.position.y = -0.25;
    thigh.castShadow = true;
    leg.add(thigh);

    if (isLuffy) {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.136, 0.026, 8, 18),
        makeClothMat('#e2e8f0'),
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.49;
      const calf = new THREE.Mesh(createSculptedLimbGeo(0.104, 0.108, 0.076, 0.38, 0.14), skinMat);
      calf.position.y = -0.7;
      calf.castShadow = true;
      const sandal = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 6, 10), strawMat);
      sandal.rotation.x = Math.PI / 2;
      sandal.scale.set(1.14, 1, 0.45);
      sandal.position.set(0, -0.955, -0.045);
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.13, 6, 10), skinMat);
      foot.rotation.x = Math.PI / 2;
      foot.scale.set(1.0, 1, 0.72);
      foot.position.set(0, -0.92, -0.045);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.08), primaryMat);
      strap.position.set(0, -0.905, -0.08);
      leg.add(cuff, calf, sandal, foot, strap);
    } else if (isRukia) {
      const shin = new THREE.Mesh(createSculptedLimbGeo(0.206, 0.19, 0.158, 0.36, 0.04), pantsMat);
      shin.position.y = -0.62;
      shin.castShadow = true;
      const tabiCloth = makeClothMat('#f8fafc');
      const tabiAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.07, 0.2, 12), tabiCloth);
      tabiAnkle.position.y = -0.84;
      const tabiFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.14, 6, 10), tabiCloth);
      tabiFoot.rotation.x = Math.PI / 2;
      tabiFoot.scale.set(1.02, 1, 0.72);
      tabiFoot.position.set(0, -0.94, -0.06);
      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.14, 6, 10), strawMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.12, 1, 0.4);
      sole.position.set(0, -0.98, -0.06);
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.135, 0.024, 0.065),
        makeClothMat('#141924'),
      );
      strap.position.set(0, -0.915, -0.09);
      leg.add(shin, tabiAnkle, tabiFoot, sole, strap);
    } else {
      const shin = new THREE.Mesh(
        createSculptedLimbGeo(isHakama ? 0.202 : 0.134, isHakama ? 0.188 : 0.128, isHakama ? 0.145 : 0.098, 0.34, 0.1),
        pantsMat,
      );
      shin.position.y = -0.62;
      shin.castShadow = true;
      const bootCuff = new THREE.Mesh(createSculptedLimbGeo(0.122, 0.118, 0.106, 0.22, 0.04), bootMat);
      bootCuff.position.y = -0.82;
      bootCuff.castShadow = true;
      const bootTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.118, 0.018, 8, 18),
        isGoku ? makeClothMat('#ef4444') : cuffMat,
      );
      bootTrim.rotation.x = Math.PI / 2;
      bootTrim.position.y = -0.72;
      const smoothFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 6, 12), bootMat);
      smoothFoot.rotation.x = Math.PI / 2;
      smoothFoot.scale.set(1.06, 1, 0.82);
      smoothFoot.position.set(0, -0.94, -0.07);
      smoothFoot.castShadow = true;
      leg.add(shin, bootCuff, bootTrim, smoothFoot);
    }
    return leg;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  body.add(leftLeg, rightLeg);

  // ── 2. Sculpted Athletic Torso, Flush Crossed-V Collar, Embroidery & Hanging Obi Sash ──
  const pelvis = new THREE.Mesh(createSculptedLimbGeo(0.225, 0.245, 0.24, 0.18, 0.04), pantsMat);
  pelvis.scale.set(1.02, 1, 0.82);
  pelvis.position.y = 0.05;
  body.add(pelvis);

  const waistBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.264, 0.15, 22), beltMat);
  waistBelt.scale.set(1.02, 1, 0.82);
  waistBelt.position.y = 0.13;
  waistBelt.castShadow = true;
  body.add(waistBelt);

  const beltRing = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.024, 8, 22), beltMat);
  beltRing.rotation.x = Math.PI / 2;
  beltRing.scale.set(1.02, 0.82, 1);
  beltRing.position.y = 0.13;
  body.add(beltRing);

  if (isGoku || isLuffy || isRukia || isVillainCmd) {
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(0.072, side === -1 ? 0.42 : 0.34, 0.024),
        beltMat,
      );
      tail.position.set(side * 0.085, -0.08, isGoku ? -0.235 : 0.225);
      tail.rotation.z = side * 0.18;
      tail.rotation.x = isGoku ? -0.12 : 0.14;
      body.add(tail);
    }
  }

  const chestW = isFemale ? 0.285 : isGoku ? 0.335 : 0.322;
  const waistW = isFemale ? 0.205 : 0.228;
  const chest = new THREE.Mesh(
    createSculptedTorsoGeo(chestW, waistW, isFemale ? 0.255 : 0.252, 0.68, isFemale ? 0.76 : 0.8),
    primaryMat,
  );
  chest.position.y = 0.49;
  chest.castShadow = true;
  body.add(chest);

  const shoulderCap = new THREE.Mesh(
    new THREE.CapsuleGeometry(isFemale ? 0.118 : 0.138, isFemale ? 0.42 : 0.51, 10, 16),
    primaryMat,
  );
  shoulderCap.rotation.z = Math.PI / 2;
  shoulderCap.position.y = 0.745;
  shoulderCap.scale.set(0.95, 1, 0.84);
  shoulderCap.castShadow = true;
  body.add(shoulderCap);

  // Flush layered crossed-V kimono/undershirt collar
  if (isLuffy) {
    // Open crimson vest revealing sculpted bare chest, sternum groove & 3D X-scar!
    const chestSkin = new THREE.Mesh(createSculptedTorsoGeo(0.24, 0.185, 0.2, 0.56, 0.72), skinMat);
    chestSkin.position.set(0, 0.49, -0.045);
    body.add(chestSkin);
    const scarMat = new THREE.MeshStandardMaterial({ color: '#c27b64', roughness: 0.68 });
    for (const r of [-0.62, 0.62]) {
      const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.22, 4, 8), scarMat);
      s.position.set(0, 0.56, -0.235);
      s.rotation.z = r;
      body.add(s);
    }
    for (const by of [0.46, 0.6]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 12), goldMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(-0.145, by, -0.225);
      body.add(btn);
    }
  } else {
    const collarStripGeo = new THREE.BoxGeometry(0.064, 0.36, 0.024);
    const leftLapel = new THREE.Mesh(collarStripGeo, secMat);
    leftLapel.position.set(-0.068, 0.66, -0.232);
    leftLapel.rotation.set(0.14, 0, -0.34);
    const rightLapel = new THREE.Mesh(collarStripGeo, secMat);
    rightLapel.position.set(0.068, 0.66, -0.237);
    rightLapel.rotation.set(0.14, 0, 0.34);
    body.add(leftLapel, rightLapel);

    const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.052, 0.22, 12), skinMat);
    throat.scale.set(1.1, 1, 0.42);
    throat.position.set(0, 0.72, -0.214);
    throat.rotation.x = 0.12;
    body.add(throat);
  }

  if (isGojo || (isVillainCmd && !isGrimmjow && !isUlquiorra && !isByakuya && !isKenpachi) || isNaruto) {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.185, isGojo || isVillainCmd ? 0.2 : 0.12, 18, 1, true),
      makeClothMat(isNnoitra ? '#f8fafc' : torsoCol, { side: THREE.DoubleSide }),
    );
    collar.position.y = isGojo || isVillainCmd ? 0.87 : 0.835;
    body.add(collar);
  }

  // Iconic Bleach Anime Villain Torso Features (Hollow Holes, Hogyoku, Quincy Cross, Windflower Scarf, etc.)
  if (isEspadaWithHole) {
    // Open Espada coat revealing bare pale/bronzed chest + unmistakable Void Hollow Hole!
    const chestSkin = new THREE.Mesh(createSculptedTorsoGeo(0.22, 0.175, 0.19, 0.56, 0.72), skinMat);
    chestSkin.position.set(0, 0.5, -0.055);
    body.add(chestSkin);

    const holeY = isUlquiorra ? 0.63 : isGrimmjow ? 0.44 : 0.54;
    const voidHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.08, 16),
      new THREE.MeshBasicMaterial({ color: '#020617' }),
    );
    voidHole.rotation.x = Math.PI / 2;
    voidHole.position.set(0, holeY, -0.22);
    const holeRim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 8, 18), energyMat);
    holeRim.position.set(0, holeY, -0.252);
    body.add(voidHole, holeRim);
  }
  if (isAizen) {
    // Glowing purple Hogyoku diamond embedded in Aizen's chest!
    const hogyoku = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.058, 0),
      new THREE.MeshStandardMaterial({
        color: '#c084fc',
        emissive: '#9333ea',
        emissiveIntensity: 1.4,
        roughness: 0.1,
        metalness: 0.5,
      }),
    );
    hogyoku.position.set(0, 0.61, -0.245);
    const hogRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.01, 8, 20), silverMat);
    hogRing.position.set(0, 0.61, -0.245);
    body.add(hogyoku, hogRing);
  }
  if (isYhwach || isJugram || isAskin || isBambietta || isBazzB) {
    // 5-pointed Quincy Cross clasp & cape mantle
    const qMat = new THREE.MeshStandardMaterial({
      color: isYhwach ? '#ef4444' : '#f8fafc',
      emissive: spec.energyColor,
      emissiveIntensity: 0.65,
      metalness: 0.8,
      roughness: 0.2,
    });
    const qStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), qMat);
    qStar.scale.set(1.2, 1.2, 0.35);
    qStar.position.set(0.11, 0.68, -0.245);
    body.add(qStar);
  }
  if (isByakuya) {
    // Silver-White Windflower Scarf (Ginpakukazahana no Usuginu) draped across shoulders + Kido sash
    const scarfMat = makeClothMat('#e2e8f0', { roughness: 0.42, sheenColor: '#ffffff' });
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.052, 10, 24), scarfMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.82, 0.01);
    const frontDrop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.032), scarfMat);
    frontDrop.position.set(0.08, 0.5, -0.245);
    frontDrop.rotation.z = -0.14;
    body.add(wrap, frontDrop);
  }
  if (isNnoitra) {
    // Nnoitra's iconic tall white Crescent-Spoon Arrancar Hood collar behind head
    const hoodMat = makeClothMat('#f8fafc', { side: THREE.DoubleSide });
    const spoon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.2, 0.52, 16, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      hoodMat,
    );
    spoon.position.set(0, 0.98, 0.06);
    body.add(spoon);
  }
  if (isStarrk) {
    // Starrk's white bone jaw fragment collar around throat
    const jawCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.028, 8, 16, Math.PI * 1.1),
      makeClothMat('#f8fafc'),
    );
    jawCollar.rotation.set(Math.PI * 0.46, 0, Math.PI * 0.95);
    jawCollar.position.set(0, 0.82, -0.06);
    body.add(jawCollar);
  }

  if (isRukia) {
    // Crisp dark Shinigami outer lapels + sculpted white chest sash + Kido ice crest
    const outerLapel = new THREE.BoxGeometry(0.048, 0.38, 0.026);
    for (const s of [-1, 1]) {
      const ol = new THREE.Mesh(outerLapel, primaryMat);
      ol.position.set(s * 0.102, 0.65, -0.236);
      ol.rotation.set(0.14, 0, s * 0.34);
      body.add(ol);
    }
    const chestBand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.272, 0.072, 20), silverMat);
    chestBand.scale.set(1.04, 1, 0.8);
    chestBand.position.y = 0.56;
    body.add(chestBand);
    const snowGrp = new THREE.Group();
    snowGrp.position.set(0, 0.56, -0.246);
    for (let k = 0; k < 3; k++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.016, 0.016), iceMat);
      bar.rotation.z = (k * Math.PI) / 3;
      snowGrp.add(bar);
    }
    body.add(snowGrp);
    for (const sx of [-0.21, 0.21]) {
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 18), silverMat);
      cord.rotation.y = Math.PI / 2;
      cord.position.set(sx, 0.68, 0);
      body.add(cord);
    }
  }

  if (isGoku) {
    // Exposed Royal-Blue Martial Arts Undershirt V-neck & Kame chest crest!
    const blueUnder = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.19, 0.24, 18), secMat);
    blueUnder.scale.set(1.05, 1, 0.81);
    blueUnder.position.set(0, 0.72, -0.005);
    body.add(blueUnder);
    for (const sx of [-0.27, 0.27]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.032, 8, 18), secMat);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 0.68, 0);
      body.add(strap);
    }
    const kameBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.016, 16), makeClothMat('#fef3c7'));
    kameBadge.rotation.x = Math.PI / 2;
    kameBadge.position.set(-0.14, 0.56, -0.252);
    body.add(kameBadge);
  }
  if (isTanjiro) {
    // Textured woven emerald-and-charcoal Ichimatsu Haori coat!
    const haoriMat = makeClothMat('#10b981', {
      roughness: 0.76,
      side: THREE.DoubleSide,
      map: getTanjiroHaoriTexture(),
    });
    const backCoat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.76, 18, 1, true, Math.PI * 0.42, Math.PI * 1.16),
      haoriMat,
    );
    backCoat.position.set(0, 0.44, 0.02);
    backCoat.scale.set(1.08, 1, 0.9);
    backCoat.castShadow = true;
    body.add(backCoat);
  }

  // ── 3. Sculpted Articulated Arms + Sleeves/Wristbands + Sculpted Hands ──
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * (isFemale ? 0.32 : 0.365), 0.72, 0);

    const delt = new THREE.Mesh(
      new THREE.SphereGeometry(isFemale ? 0.105 : isGoku ? 0.136 : 0.12, 14, 12),
      isGoku ? secMat : isLuffy || isNatsu ? primaryMat : sleeveMat,
    );
    delt.scale.set(1.02, 1.06, 0.94);
    delt.castShadow = true;
    arm.add(delt);

    const upper = new THREE.Mesh(
      createSculptedLimbGeo(
        isFemale ? 0.09 : isGoku ? 0.114 : 0.106,
        isFemale ? 0.086 : isGoku ? 0.122 : 0.104,
        isFemale ? 0.078 : 0.092,
        0.32,
        isGoku ? 0.18 : 0.08,
      ),
      sleeveMat,
    );
    upper.position.y = -0.17;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Mesh(
      createSculptedLimbGeo(
        isRukia ? 0.1 : isFemale ? 0.082 : 0.096,
        isRukia ? 0.11 : isFemale ? 0.078 : 0.092,
        isRukia ? 0.122 : isFemale ? 0.068 : 0.074,
        0.31,
        isGoku ? 0.14 : 0.06,
      ),
      sleeveMat,
    );
    forearm.position.y = -0.45;
    forearm.castShadow = true;
    arm.add(forearm);

    if (isGoku || isNatsu || spec.accessory === 'gauntlets') {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.082, 0.14, 16),
        spec.accessory === 'gauntlets' ? energyMat : cuffMat,
      );
      band.position.y = -0.53;
      arm.add(band);
    }

    const hand = buildSculptedHand(
      spec.accessory === 'gauntlets' ? energyMat : skinMat,
      isFemale ? 0.92 : 1.04,
      side,
    );
    hand.position.y = -0.65;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // ── 4. Sculpted Neck + 1024×512 Painted Anime Face on Sculpted Jaw/Nose Head ──
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.094, 0.2, 16), skinMat);
  neck.position.y = 0.87;
  body.add(neck);

  const headGrp = new THREE.Group();
  headGrp.position.y = 1.095;
  body.add(headGrp);

  const irisCol = isGoku
    ? '#1e293b'
    : isRukia
      ? '#38bdf8'
      : isNaruto
        ? '#0284c7'
        : isKillua
          ? '#0ea5e9'
          : isNatsu
            ? '#d97706'
            : isGojo
              ? '#38bdf8'
              : isUlquiorra
                ? '#10b981'
                : isGrimmjow
                  ? '#38bdf8'
                  : isAizen
                    ? '#7c3aed'
                    : isByakuya
                      ? '#475569'
                      : isWhiteZangetsu
                        ? '#facc15'
                        : spec.role === 'rival'
                          ? '#dc2626'
                          : spec.accentColor;

  const faceTex = createAnimeFaceTexture(spec.skinColor, irisCol, hairCol, {
    isFemale,
    isRukia,
    grin: isGoku || isLuffy || isNatsu || isGrimmjow || isKenpachi || isWhiteZangetsu,
    visor: spec.accessory === 'visor',
    serious: isLevi || (isVillainCmd && !isGrimmjow && !isKenpachi) || isTanjiro,
    luffyScar: isLuffy,
    whiskers: isNaruto,
    tanjiroScar: isTanjiro,
    tearsColor: isUlquiorra ? '#10b981' : undefined,
    eyeMarkColor: isGrimmjow ? '#0ea5e9' : undefined,
    eyepatch: isKenpachi ? 'right' : isNnoitra ? 'left' : undefined,
    scar: isKenpachi ? 'diagonal' : undefined,
    mustache: isYhwach,
    glasses: isSzayel,
    hollowEyes: isWhiteZangetsu,
    squintSmile: isGin,
    skullFace: isBarragan,
  });
  const headFaceMat = makeSkinMat(spec.skinColor, faceTex);
  const cranium = new THREE.Mesh(createAnimeHeadGeo(0.228, isFemale), headFaceMat);
  cranium.castShadow = true;
  headGrp.add(cranium);

  for (const sx of [-1, 1]) {
    const ear = buildDetailedEar(skinMat, isFemale ? 0.94 : 1.0, sx);
    ear.position.set(sx * 0.206, -0.015, 0.015);
    headGrp.add(ear);
    if (isTanjiro) {
      // Hanafuda sun-card earrings
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.092, 0.052),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
      );
      card.position.set(sx * 0.214, -0.088, 0.012);
      const sunDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ef4444' }),
      );
      sunDot.position.set(sx * 0.22, -0.072, 0.012);
      headGrp.add(card, sunDot);
    }
  }

  // ── 5. Gorgeous 360° Open-Front Anime Hair & Iconic Villain Headpieces ──
  if (!isBarragan) {
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.242, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat,
    );
    hairCrown.position.set(0, 0.048, 0.032);
    hairCrown.rotation.x = 0.26;
    hairCrown.scale.set(1.04, 0.96, 1.08);
    hairCrown.castShadow = true;
    headGrp.add(hairCrown);
  }

  const addSpike = (
    px: number,
    py: number,
    pz: number,
    rx: number,
    ry: number,
    rz: number,
    rad: number,
    len: number,
    dark = false,
    bend = 0.18,
  ) => {
    const sp = new THREE.Mesh(createCurvedHairLockGeo(rad, len, bend), dark ? hairDarkMat : hairMat);
    sp.position.set(px, py, pz);
    sp.rotation.set(rx, ry, rz);
    sp.castShadow = true;
    headGrp.add(sp);
  };

  const boneHelmMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28, metalness: 0.14 });

  if (isRukia) {
    const backShell = new THREE.Mesh(new THREE.SphereGeometry(0.255, 22, 16), hairMat);
    backShell.scale.set(1.04, 1.18, 0.68);
    backShell.position.set(0, -0.04, 0.13);
    backShell.castShadow = true;
    headGrp.add(backShell);

    for (const sx of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 8, 12), hairMat);
      sideLock.position.set(sx * 0.228, -0.065, -0.035);
      sideLock.rotation.z = sx * 0.16;
      sideLock.rotation.x = -0.14;
      sideLock.castShadow = true;
      const sideTip = new THREE.Mesh(createCurvedHairLockGeo(0.056, 0.17, 0.2), hairDarkMat);
      sideTip.position.set(sx * 0.205, -0.25, -0.06);
      sideTip.rotation.x = Math.PI + 0.12;
      sideTip.rotation.z = sx * -0.28;
      headGrp.add(sideLock, sideTip);
    }

    for (const [bx, rz] of [
      [-0.14, 0.18],
      [-0.065, 0.06],
      [0.065, -0.06],
      [0.14, -0.18],
    ] as [number, number][]) {
      addSpike(bx, 0.165, -0.195, Math.PI + 0.34, 0, rz, 0.048, 0.14, false, -0.16);
    }
    addSpike(-0.015, 0.13, -0.228, Math.PI + 0.22, 0, 0.24, 0.024, 0.22, true, -0.22);

    const hBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.232, 0.022, 8, 28, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.45 }),
    );
    hBand.rotation.set(-Math.PI * 0.44, 0, 0);
    hBand.position.set(0, 0.17, 0.012);
    headGrp.add(hBand);

    const crest = new THREE.Group();
    crest.position.set(0, 0.205, -0.205);
    crest.rotation.x = -0.28;
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.014, 0.014), iceMat);
      b.rotation.z = (k * Math.PI) / 3;
      crest.add(b);
    }
    headGrp.add(crest);
  } else if (isAizen) {
    // Sleek swept-back Hueco Mundo hair + iconic single curved bang over forehead!
    const sweptBack = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 16), hairMat);
    sweptBack.scale.set(1.02, 1.05, 0.85);
    sweptBack.position.set(0, 0.01, 0.1);
    headGrp.add(sweptBack);
    for (let i = 0; i < 6; i++) {
      addSpike(-0.14 + i * 0.056, 0.18, 0.1, 0.88, 0, (-0.14 + i * 0.056) * -1.1, 0.068, 0.24, i % 2 === 1, 0.25);
    }
    // Iconic loose curved strand hanging across face
    addSpike(0.02, 0.14, -0.23, Math.PI + 0.18, 0, -0.22, 0.024, 0.25, true, -0.24);
  } else if (isUlquiorra) {
    // Jet-black swept bangs + left-side broken white Arrancar skull helmet with curved horn!
    const backMass = new THREE.Mesh(new THREE.SphereGeometry(0.248, 20, 14), hairMat);
    backMass.scale.set(1.04, 1.08, 0.72);
    backMass.position.set(0, 0.01, 0.11);
    headGrp.add(backMass);
    for (const [bx, rz] of [
      [-0.14, 0.22],
      [-0.04, 0.12],
      [0.05, -0.1],
      [0.15, -0.24],
    ] as [number, number][]) {
      addSpike(bx, 0.17, -0.2, Math.PI + 0.34, 0, rz, 0.052, 0.17, false, -0.18);
    }
    // Left half-skull helmet crown (-X)
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.254, 18, 14, Math.PI * 0.85, Math.PI * 0.68, 0, Math.PI * 0.56),
      boneHelmMat,
    );
    helm.position.set(-0.02, 0.055, 0.02);
    headGrp.add(helm);
    const helmHorn = new THREE.Mesh(createCurvedHairLockGeo(0.055, 0.32, 0.28), boneHelmMat);
    helmHorn.position.set(-0.24, 0.18, -0.02);
    helmHorn.rotation.z = 0.78;
    helmHorn.rotation.x = 0.22;
    headGrp.add(helmHorn);
  } else if (isGrimmjow) {
    // Wild electric-blue spiky hair + right-cheek white bone Arrancar jaw mask!
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.236, 18, 14), hairMat);
    backCap.scale.set(1.02, 0.96, 0.72);
    backCap.position.set(0, 0.02, 0.11);
    headGrp.add(backCap);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      addSpike(
        Math.cos(a) * 0.21,
        0.16 + Math.sin(a) * 0.06,
        Math.sin(a) * 0.21,
        Math.sin(a) * 0.65,
        0,
        -Math.cos(a) * 0.68,
        0.088,
        0.34,
        i % 2 === 1,
        0.24,
      );
    }
    for (const bx of [-0.11, 0, 0.11]) {
      addSpike(bx, 0.16, -0.2, Math.PI + 0.35, 0, -bx * 1.4, 0.054, 0.17, false, -0.15);
    }
    // Right-jaw bone Arrancar half-mask (+X)
    const jawPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.22), boneHelmMat);
    jawPlate.position.set(0.145, -0.085, -0.11);
    jawPlate.rotation.y = -0.35;
    jawPlate.rotation.z = 0.18;
    headGrp.add(jawPlate);
    for (let t = 0; t < 3; t++) {
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 5), boneHelmMat);
      ridge.position.set(0.205, -0.04 + t * 0.032, -0.16 + t * 0.045);
      ridge.rotation.z = -1.2;
      headGrp.add(ridge);
    }
  } else if (isKenpachi) {
    // Tall black liberty-spikes tipped with gleaming brass bells!
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const sx = Math.cos(a) * 0.19;
      const sz = Math.sin(a) * 0.19;
      addSpike(sx, 0.22, sz, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45, 0.066, 0.38, false, 0.1);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), goldMat);
      bell.position.set(sx * 1.85, 0.49, sz * 1.85);
      headGrp.add(bell);
    }
  } else if (isByakuya) {
    // Long flowing midnight hair + twin royal white Kenseikan head ornaments!
    const longHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.56, 10, 16), hairMat);
    longHair.scale.set(1.06, 1.0, 0.54);
    longHair.position.set(0, -0.18, 0.16);
    headGrp.add(longHair);
    for (const bx of [-0.14, 0.14]) {
      addSpike(bx, 0.15, -0.2, Math.PI + 0.3, 0, -bx * 1.2, 0.045, 0.17, false, -0.14);
    }
    const kensei1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 12), boneHelmMat);
    kensei1.position.set(0.04, 0.26, -0.12);
    kensei1.rotation.z = 0.25;
    const kensei2 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.12, 12), boneHelmMat);
    kensei2.position.set(-0.14, 0.22, -0.05);
    kensei2.rotation.z = -0.32;
    headGrp.add(kensei1, kensei2);
  } else if (isYhwach || isJugram || isNnoitra) {
    // Long flowing noble/emperor locks framing shoulders & back
    const longCurtain = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.62, 10, 16), hairMat);
    longCurtain.scale.set(1.08, 1.0, 0.56);
    longCurtain.position.set(0, -0.22, 0.16);
    headGrp.add(longCurtain);
    for (const bx of [-0.13, 0.0, 0.13]) {
      addSpike(bx, 0.16, -0.2, Math.PI + 0.32, 0, -bx * 1.1, 0.048, 0.18, false, -0.15);
    }
  } else if (isGin) {
    // Sleek silver-white bowl cut framing Gin's face
    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.252, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    bowl.position.set(0, 0.05, 0.01);
    headGrp.add(bowl);
    for (let i = -3; i <= 3; i++) {
      addSpike(i * 0.048, 0.16, -0.21, Math.PI + 0.22, 0, i * -0.08, 0.042, 0.12, false, -0.12);
    }
  } else if (isTosen) {
    // Braided dreadlocks cascading down back & sides
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * 0.15 + (i / 11) * Math.PI * 1.7;
      if (Math.sin(a) < -0.55) continue;
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.44, 6, 8), hairMat);
      braid.position.set(Math.cos(a) * 0.22, -0.08, Math.sin(a) * 0.21);
      braid.rotation.x = 0.2;
      headGrp.add(braid);
    }
  } else if (isBarragan) {
    // Floating golden-bone crown over skeletal Emperor skull!
    const crownBase = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.03, 8, 24), goldMat);
    crownBase.rotation.x = Math.PI / 2;
    crownBase.position.y = 0.26;
    headGrp.add(crownBase);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 5), goldMat);
      sp.position.set(Math.cos(a) * 0.23, 0.34, Math.sin(a) * 0.23);
      headGrp.add(sp);
    }
  } else if (isWhiteZangetsu) {
    // Wild snow-white Ichigo 20-lock hair!
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      addSpike(
        Math.cos(a) * 0.21,
        0.16 + Math.sin(a) * 0.05,
        Math.sin(a) * 0.21,
        Math.sin(a) * 0.6,
        0,
        -Math.cos(a) * 0.65,
        0.092,
        0.34,
        i % 2 === 1,
        0.24,
      );
    }
    for (const bx of [-0.11, 0, 0.11]) {
      addSpike(bx, 0.155, -0.2, Math.PI + 0.36, 0, -bx * 1.4, 0.056, 0.16, false, -0.15);
    }
  } else if (isBazzB) {
    // Fiery crimson punk mohawk!
    for (let i = 0; i < 6; i++) {
      addSpike(0, 0.24 - i * 0.02, -0.1 + i * 0.068, i * 0.22, 0, 0, 0.088, 0.34, false, 0.22);
    }
  } else if (isGoku) {
    const gokuSpikes: [number, number, number, number, number, number, number, number][] = [
      [-0.28, 0.14, 0.06, 0.25, 0, 1.18, 0.105, 0.44],
      [-0.24, 0.27, 0.09, 0.35, 0, 0.85, 0.1, 0.42],
      [-0.18, -0.02, 0.15, 0.72, 0, 1.12, 0.095, 0.34],
      [0.28, 0.15, 0.06, 0.22, 0, -1.16, 0.105, 0.46],
      [0.24, 0.28, 0.08, 0.32, 0, -0.82, 0.1, 0.44],
      [0.18, -0.02, 0.15, 0.72, 0, -1.1, 0.095, 0.36],
      [0.0, 0.32, 0.09, 0.56, 0, 0.0, 0.12, 0.42],
      [-0.12, 0.31, 0.14, 0.82, 0, 0.42, 0.1, 0.36],
      [0.12, 0.31, 0.14, 0.82, 0, -0.42, 0.1, 0.36],
      [0.0, 0.12, 0.26, 1.38, 0, 0.0, 0.115, 0.36],
      [-0.12, 0.02, 0.24, 1.55, 0, 0.35, 0.095, 0.3],
      [0.12, 0.02, 0.24, 1.55, 0, -0.35, 0.095, 0.3],
      [-0.11, 0.145, -0.205, Math.PI + 0.38, 0, 0.24, 0.056, 0.18],
      [0.0, 0.16, -0.215, Math.PI + 0.34, 0, 0.0, 0.05, 0.16],
      [0.11, 0.145, -0.205, Math.PI + 0.38, 0, -0.24, 0.056, 0.18],
    ];
    gokuSpikes.forEach((p, idx) =>
      addSpike(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], idx % 3 === 1, 0.24),
    );
  } else if (isGojo) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addSpike(
        Math.cos(a) * 0.16,
        0.24,
        Math.sin(a) * 0.16,
        Math.sin(a) * 0.55,
        0,
        -Math.cos(a) * 0.55,
        0.088,
        0.34,
        i % 2 === 1,
        0.22,
      );
    }
    addSpike(0, 0.34, 0, 0.1, 0, 0, 0.11, 0.36, false, 0.18);
  } else {
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 14), hairMat);
    backCap.scale.set(1.02, 0.96, 0.64);
    backCap.position.set(0, 0.02, 0.12);
    headGrp.add(backCap);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const isBack = Math.sin(a) > 0.15;
      addSpike(
        Math.cos(a) * 0.2,
        isBack ? 0.11 : 0.2,
        Math.sin(a) * 0.2,
        Math.sin(a) * (isBack ? 0.92 : 0.45),
        0,
        -Math.cos(a) * (isBack ? 0.72 : 0.56),
        0.09,
        isBack ? 0.32 : 0.28,
        i % 2 === 1,
        0.2,
      );
    }
    for (const bx of [-0.11, 0, 0.11]) {
      addSpike(bx, 0.155, -0.2, Math.PI + 0.36, 0, -bx * 1.4, 0.056, 0.16, false, -0.15);
    }
    addSpike(-0.08, 0.28, 0.04, 0.35, 0, 0.28, 0.095, 0.28, false, 0.2);
    addSpike(0.08, 0.28, 0.04, 0.35, 0, -0.28, 0.095, 0.28, true, 0.2);
  }

  if (isBambietta) {
    // Sternritter Officer peaked military cap
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.12, 20), makeClothMat('#f8fafc'));
    capCrown.position.y = 0.24;
    const capVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7), makeClothMat('#1e293b'));
    capVisor.position.set(0, 0.19, -0.06);
    headGrp.add(capCrown, capVisor);
  }

  // ── 6. Authentic Connected Signature Weapons, Wings & Accessories ──
  let cape: THREE.Mesh | null = null;
  if (spec.accessory === 'cape' || spec.accessory === 'scarf' || (isVillainCmd && !isGrimmjow && !isUlquiorra)) {
    const isScarf = spec.accessory === 'scarf' && !isVillainCmd;
    const cMat = makeClothMat(
      isNatsu
        ? '#f8fafc'
        : isLevi
          ? '#365314'
          : isAizen || isByakuya || isKenpachi || isGin
            ? '#f8fafc'
            : isYhwach
              ? '#09090b'
              : spec.secondaryColor,
      {
        roughness: 0.74,
        side: THREE.DoubleSide,
      },
    );
    if (isScarf) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.062, 10, 22), cMat);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = 0.85;
      body.add(wrap);
    }
    cape = new THREE.Mesh(new THREE.PlaneGeometry(isScarf ? 0.26 : 0.86, isScarf ? 1.15 : 1.52), cMat);
    cape.position.set(0, isScarf ? 0.34 : 0.12, isScarf ? 0.28 : 0.27);
    cape.rotation.x = 0.2;
    cape.castShadow = true;
    body.add(cape);
  }

  if (spec.accessory === 'sword' || isRukia || isTanjiro || isLevi || isVillainCmd) {
    const makeVillainWeapon = () => {
      const sw = new THREE.Group();
      sw.position.set(0, -0.65, 0);
      sw.rotation.x = Math.PI * 0.42;

      if (isUlquiorra) {
        // Lanza del Relampago — glowing emerald-green javelin lance!
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.3, 12), energyMat);
        shaft.position.y = -0.65;
        const headTip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.62, 6), energyMat);
        headTip.rotation.x = Math.PI;
        headTip.position.y = -1.95;
        const crossL = new THREE.Mesh(createCurvedKatanaGeo(0.45, 0.05), energyMat);
        crossL.position.y = -1.45;
        crossL.rotation.z = 0.6;
        const crossR = new THREE.Mesh(createCurvedKatanaGeo(0.45, 0.05), energyMat);
        crossR.position.y = -1.45;
        crossR.rotation.z = -0.6;
        sw.add(shaft, headTip, crossL, crossR);
        return sw;
      }

      if (isStarrk) {
        // Ornate Cero Spirit Pistol
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.68, 12), silverMat);
        barrel.position.y = -0.24;
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.09), makeClothMat('#1e293b'));
        grip.position.set(0, 0.04, 0.06);
        grip.rotation.x = -0.5;
        const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 14), energyMat);
        muzzle.rotation.x = Math.PI / 2;
        muzzle.position.y = -0.59;
        sw.add(barrel, grip, muzzle);
        return sw;
      }

      if (isBarragan) {
        // Arrogante — colossal double-headed obsidian & gold Battleaxe!
        const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 2.35, 10), makeClothMat('#09090b'));
        haft.position.y = -0.78;
        const axeMat = new THREE.MeshPhysicalMaterial({ color: '#18181b', emissive: '#a855f7', emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.22 });
        for (const sx of [-1, 1]) {
          const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.32, 0.05, 12, 1, false, 0, Math.PI * 0.85), axeMat);
          edge.rotation.x = Math.PI / 2;
          edge.rotation.z = sx * 1.1;
          edge.position.set(sx * 0.22, -1.62, 0);
          sw.add(edge);
        }
        sw.add(haft);
        return sw;
      }

      if (isNnoitra) {
        // Santa Teresa — twin-crescent giant scythe
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.3, 10), silverMat);
        pole.position.y = -0.82;
        const cres1 = new THREE.Mesh(createCurvedKatanaGeo(0.95, 0.14), silverMat);
        cres1.position.y = -1.68;
        cres1.rotation.z = 0.72;
        const cres2 = new THREE.Mesh(createCurvedKatanaGeo(0.95, 0.14), silverMat);
        cres2.position.y = -1.28;
        cres2.rotation.z = -0.72;
        sw.add(pole, cres1, cres2);
        return sw;
      }

      const hilt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.03, 0.44, 12),
        isRukia || isWhiteZangetsu
          ? makeClothMat('#f8fafc')
          : makeClothMat('#1e293b', { map: getBandageWrapTexture() }),
      );
      hilt.position.y = -0.02;
      sw.add(hilt);

      const tsuba = new THREE.Mesh(
        new THREE.CylinderGeometry(isKenpachi ? 0.14 : 0.105, isKenpachi ? 0.14 : 0.105, 0.028, 18),
        isRukia ? silverMat : goldMat,
      );
      tsuba.position.y = -0.22;
      sw.add(tsuba);

      const bladeLen = isKenpachi ? 2.45 : isYhwach || isJugram || isGinjo ? 2.25 : isRukia ? 1.85 : 1.98;
      const bladeWidth = isKenpachi ? 0.145 : isYhwach || isJugram || isGinjo ? 0.115 : 0.062;
      const bladeMatLocal = isRukia
        ? new THREE.MeshPhysicalMaterial({
            color: '#f0f9ff',
            emissive: '#7dd3fc',
            emissiveIntensity: 0.38,
            roughness: 0.14,
            metalness: 0.72,
            clearcoat: 0.9,
          })
        : new THREE.MeshPhysicalMaterial({
            color: isTanjiro || isWhiteZangetsu ? '#1e293b' : '#e2e8f0',
            emissive: spec.energyColor,
            emissiveIntensity: isYhwach || isWhiteZangetsu ? 0.45 : 0.18,
            roughness: 0.16,
            metalness: 0.9,
            anisotropy: 0.8,
            clearcoat: 0.85,
          });
      const blade = new THREE.Mesh(createCurvedKatanaGeo(bladeLen, bladeWidth), bladeMatLocal);
      blade.position.y = -0.22;
      blade.castShadow = true;
      sw.add(blade);

      if (isKenpachi) {
        // Jagged notches along Nozarashi's colossal blade edge
        for (let n = 0; n < 4; n++) {
          const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.028), bladeMatLocal);
          tooth.position.set(0.085, -0.55 - n * 0.42, 0);
          sw.add(tooth);
        }
      }
      if (isGinjo) {
        const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.05), silverMat);
        crossArm.position.y = -0.45;
        sw.add(crossArm);
      }
      if (isRukia) {
        const silkRibbon = new THREE.Mesh(
          new THREE.PlaneGeometry(0.068, 0.96),
          makeClothMat('#f0f9ff', { side: THREE.DoubleSide }),
        );
        silkRibbon.position.set(0, 0.56, 0.04);
        silkRibbon.rotation.x = 0.28;
        sw.add(silkRibbon);
      }
      return sw;
    };
    rightArm.add(makeVillainWeapon());
    if (isLevi || isStarrk) {
      leftArm.add(makeVillainWeapon());
    }
  }

  // Byakuya Senbonzakura orbiting sakura blossom petals!
  if (isByakuya) {
    const petalMat = new THREE.MeshBasicMaterial({ color: '#f9a8d4', side: THREE.DoubleSide });
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.CircleGeometry(0.055, 5), petalMat);
      petal.position.set(Math.cos(a) * 0.85, 0.35 + Math.sin(p * 2.1) * 0.45, Math.sin(a) * 0.85);
      petal.rotation.set(a, p * 0.8, a * 0.5);
      body.add(petal);
    }
  }

  if (spec.accessory === 'halo') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.036, 10, 32),
      new THREE.MeshBasicMaterial({ color: isBarragan ? '#c084fc' : '#fde047' }),
    );
    halo.position.set(0, 1.74, 0.08);
    halo.rotation.x = Math.PI * 0.5;
    body.add(halo);
  }
  if (spec.accessory === 'horns' && !isGrimmjow && !isNnoitra) {
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(createCurvedHairLockGeo(0.068, 0.46, 0.24), energyMat);
      h.position.set(sx * 0.19, 0.28, -0.02);
      h.rotation.z = sx * -0.42;
      headGrp.add(h);
    }
  }
  if (spec.accessory === 'hat') {
    const brimMat = isLuffy ? strawMat : makeClothMat(spec.secondaryColor);
    const crownMat = isLuffy ? strawMat : makeClothMat(spec.robeColor);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.048, 28), brimMat);
    brim.position.y = 0.18;
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      crownMat,
    );
    crown.position.y = 0.175;
    crown.scale.set(1, 0.92, 1);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.258, 0.262, 0.065, 24),
      makeClothMat(isLuffy ? '#dc2626' : spec.accentColor),
    );
    band.position.y = 0.205;
    headGrp.add(brim, crown, band);
  }
  if (spec.accessory === 'headband') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.078, 22), beltMat);
    band.position.y = 0.11;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.068, 0.03), silverMat);
    plate.position.set(0, 0.11, -0.236);
    const crestLine = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.005, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4 }),
    );
    crestLine.position.set(0, 0.11, -0.252);
    headGrp.add(band, plate, crestLine);
    for (const side of [-1, 1]) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.34, 0.014), beltMat);
      tie.position.set(side * 0.065, -0.02, 0.265);
      tie.rotation.z = side * 0.26;
      tie.rotation.x = 0.34;
      headGrp.add(tie);
    }
  }
  if (spec.accessory === 'visor' && !isStarrk) {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.095, 0.14),
      new THREE.MeshStandardMaterial({
        color: isGojo ? '#0f172a' : spec.energyColor,
        emissive: isGojo ? '#0f172a' : spec.energyColor,
        emissiveIntensity: isGojo ? 0.08 : 0.7,
        roughness: 0.4,
      }),
    );
    visor.position.set(0, 0.025, -0.195);
    headGrp.add(visor);
  }
  if (spec.accessory === 'wings') {
    const wMat = isUlquiorra
      ? new THREE.MeshPhysicalMaterial({
          color: '#09090b',
          emissive: '#052e16',
          emissiveIntensity: 0.35,
          roughness: 0.45,
          clearcoat: 0.35,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshBasicMaterial({
          color: spec.energyColor,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
    const wingGeo = createBatWingGeo(isUlquiorra ? 1.55 : 1.35, isUlquiorra ? 1.2 : 0.95);
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(wingGeo, wMat);
      w.position.set(sx * 0.22, 0.72, 0.22);
      w.scale.x = sx;
      w.rotation.y = sx * -0.45;
      w.rotation.z = sx * 0.16;
      w.castShadow = true;
      body.add(w);
    }
  }

  const roleColor = spec.role === 'ally' ? '#22c55e' : '#ef4444';
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.06, 8, 28),
    new THREE.MeshBasicMaterial({
      color: roleColor,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.14;
  root.add(auraRing);

  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = 3.18;
  const barW = 2.0;
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(barW, 0.18),
    new THREE.MeshBasicMaterial({ color: '#09090b', side: THREE.DoubleSide }),
  );
  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(barW - 0.08, 0.12),
    new THREE.MeshBasicMaterial({ color: roleColor, side: THREE.DoubleSide }),
  );
  hpBarFill.position.z = 0.01;
  hpBarGroup.add(bg, hpBarFill);
  hpBarGroup.visible = spec.role === 'rival';
  root.add(hpBarGroup);

  root.scale.setScalar(spec.role === 'rival' ? 1.2 : 1.08);
  return { root, body, leftArm, rightArm, leftLeg, rightLeg, cape, auraRing, energyMat, hpBarGroup, hpBarFill };
}

export function buildFriendCharacter(spec: FriendSpec): THREE.Group {
  const g = new THREE.Group();

  const skinColor =
    spec.id === 'chad' ? '#b9835b' : spec.id === 'orihime' ? '#f7d5bd' : '#f3ccb0';
  const skinMat = makeSkinMat(skinColor);
  const robeCol =
    spec.id === 'rukia' || spec.id === 'renji' ? '#141924' : spec.robeColor;
  const robeMat = makeClothMat(robeCol, { roughness: 0.82 });
  const pleatMat = makeClothMat(
    spec.id === 'rukia' || spec.id === 'renji' ? '#1b2232' : spec.robeColor,
    { roughness: 0.8, side: THREE.DoubleSide },
  );
  const whiteCloth = makeClothMat('#f6f8fb', { roughness: 0.74 });
  const redCloth = makeClothMat('#c81e1e', { roughness: 0.62 });
  const strawMat = makeClothMat('#d6b672', { roughness: 0.9, map: getStrawWeaveTexture() });
  const hairMat = makeHairMat(spec.hairColor, 1.0);
  const hairDeepMat = makeHairMat(
    spec.id === 'renji' ? '#991b1b' : spec.id === 'orihime' ? '#c2410c' : spec.hairColor,
    0.82,
  );
  const silverMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.94 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.32, metalness: 0.68 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.28,
    metalness: 0.3,
    emissive: spec.accentColor,
    emissiveIntensity: 0.45,
  });
  const eyeIrisColor =
    spec.id === 'rukia'
      ? '#60a5fa'
      : spec.id === 'orihime'
        ? '#b45309'
        : spec.id === 'uryu'
          ? '#2563eb'
          : spec.id === 'renji'
            ? '#d97706'
            : '#451a03';

  const isTall = spec.id === 'chad';
  const isPetite = spec.id === 'rukia';
  const isFemale = spec.id === 'rukia' || spec.id === 'orihime';
  const torsoW = isTall ? 1.32 : isPetite ? 0.88 : 1.0;
  const heightSc = isTall ? 1.24 : isPetite ? 0.94 : 1.02;

  const hipY = 0.88 * heightSc;
  const body = new THREE.Group();
  g.add(body);

  // Legs, smooth tabi socks & waraji sandals / smooth boots
  const makeLeg = (sx: number, pantMat: THREE.Material, isSandals: boolean) => {
    const leg = new THREE.Group();
    leg.position.set(sx * torsoW, hipY, 0);
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(isSandals ? 0.14 : 0.115, isSandals ? 0.165 : 0.1, hipY * 0.88, 14),
      pantMat,
    );
    thigh.position.y = -hipY * 0.44;
    thigh.castShadow = true;
    leg.add(thigh);
    if (isSandals) {
      const tabiAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.06, 0.17, 10), whiteCloth);
      tabiAnkle.position.y = -hipY + 0.1;
      const tabiFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.12, 6, 10), whiteCloth);
      tabiFoot.rotation.x = Math.PI / 2;
      tabiFoot.scale.set(1.02, 1, 0.72);
      tabiFoot.position.set(0, -hipY + 0.045, -0.04);
      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.13, 6, 10), strawMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.12, 1, 0.4);
      sole.position.set(0, -hipY + 0.015, -0.045);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.06), redCloth);
      strap.position.set(0, -hipY + 0.06, -0.08);
      leg.add(tabiAnkle, tabiFoot, sole, strap);
    } else {
      const bootMat =
        spec.id === 'uryu'
          ? whiteCloth
          : new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.56, metalness: 0.14 });
      const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.18, 12), bootMat);
      bootCuff.position.y = -hipY + 0.13;
      const smoothBoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 6, 10), bootMat);
      smoothBoot.rotation.x = Math.PI / 2;
      smoothBoot.scale.set(1.05, 1, 0.8);
      smoothBoot.position.set(0, -hipY + 0.045, -0.055);
      smoothBoot.castShadow = true;
      leg.add(bootCuff, smoothBoot);
    }
    return leg;
  };

  const isShinigami = spec.id === 'rukia' || spec.id === 'renji';
  body.add(makeLeg(-0.14, pleatMat, isShinigami), makeLeg(0.14, pleatMat, isShinigami));

  if (isShinigami) {
    const hakama = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * torsoW, 0.34 * torsoW, hipY * 0.85, 16),
      pleatMat,
    );
    hakama.position.y = hipY * 0.56;
    hakama.castShadow = true;
    body.add(hakama);
    const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.245 * torsoW, 0.26 * torsoW, 0.14, 16), whiteCloth);
    obi.position.y = hipY + 0.04;
    body.add(obi);
    if (spec.id === 'renji') {
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.255 * torsoW, 0.022, 6, 18), redCloth);
      cord.rotation.x = Math.PI / 2;
      cord.position.y = hipY + 0.04;
      body.add(cord);
    }
  } else if (spec.id === 'orihime') {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.36, 0.52, 16),
      makeClothMat('#64748b', { roughness: 0.8 }),
    );
    skirt.position.y = hipY - 0.18;
    skirt.castShadow = true;
    body.add(skirt);
    const waistTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.07, 16), whiteCloth);
    waistTrim.position.y = hipY + 0.05;
    body.add(waistTrim);
  } else if (spec.id === 'uryu') {
    const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.6, 16), whiteCloth);
    tunicSkirt.position.y = hipY - 0.22;
    tunicSkirt.castShadow = true;
    body.add(tunicSkirt);
    const quincyBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 16), accentMat);
    quincyBelt.position.y = hipY + 0.06;
    body.add(quincyBelt);
  } else {
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245 * torsoW, 0.245 * torsoW, 0.1, 16),
      makeClothMat('#1e1b18'),
    );
    belt.position.y = hipY + 0.04;
    body.add(belt);
  }

  // Sculpted Torso
  const torsoTopY = hipY + 0.66 * heightSc;
  const torsoMesh = new THREE.Mesh(
    createSculptedTorsoGeo(0.29 * torsoW, 0.205 * torsoW, 0.235 * torsoW, 0.63 * heightSc, isFemale ? 0.76 : 0.82),
    robeMat,
  );
  torsoMesh.position.y = hipY + 0.35 * heightSc;
  torsoMesh.castShadow = true;
  body.add(torsoMesh);

  const shoulderCap = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.115 * torsoW, 0.42 * torsoW, 8, 14),
    robeMat,
  );
  shoulderCap.rotation.z = Math.PI / 2;
  shoulderCap.position.y = torsoTopY - 0.04;
  shoulderCap.scale.set(0.95, 1, 0.84);
  body.add(shoulderCap);

  if (isShinigami) {
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.34, 0.024), whiteCloth);
      col.position.set(s * 0.064, torsoTopY - 0.16, -0.214 * torsoW);
      col.rotation.set(0.14, 0, s * 0.34);
      body.add(col);
    }
    const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.048, 0.18, 12), skinMat);
    throat.scale.set(1.1, 1, 0.42);
    throat.position.set(0, torsoTopY - 0.1, -0.198 * torsoW);
    throat.rotation.x = 0.12;
    body.add(throat);
    if (spec.id === 'rukia') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.246, 0.064, 18), silverMat);
      band.scale.set(1.04, 1, 0.8);
      band.position.y = hipY + 0.42 * heightSc;
      body.add(band);
    }
  } else if (spec.id === 'orihime') {
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.04), redCloth);
    bow.position.set(0, torsoTopY - 0.14, -0.215);
    body.add(bow);
    for (const s of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.22, 0.025), redCloth);
      rib.position.set(s * 0.04, torsoTopY - 0.24, -0.22);
      rib.rotation.z = s * -0.18;
      body.add(rib);
    }
  } else if (spec.id === 'uryu') {
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 1.15),
      makeClothMat('#f8fafc', { side: THREE.DoubleSide }),
    );
    cape.position.set(0, torsoTopY - 0.56, 0.23);
    cape.rotation.x = 0.2;
    cape.castShadow = true;
    body.add(cape);
    const blueCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.55, 0.028), accentMat);
    blueCrossV.position.set(0, torsoTopY - 0.3, -0.225);
    body.add(blueCrossV);
    const blueCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.028), accentMat);
    blueCrossH.position.set(0, torsoTopY - 0.2, -0.225);
    body.add(blueCrossH);
  } else if (spec.id === 'chad') {
    const vChest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.03), skinMat);
    vChest.position.set(0, torsoTopY - 0.14, -0.25);
    body.add(vChest);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), silverMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, torsoTopY - 0.18, -0.275);
    body.add(coin);
  }

  // Sculpted Anime Head with 1024×512 Painted Semi-Realistic Face Texture!
  const head = new THREE.Group();
  head.position.set(0, torsoTopY + 0.07, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.18, 14), skinMat);
  head.add(neck);

  const friendFaceTex = createAnimeFaceTexture(skinColor, eyeIrisColor, spec.hairColor, {
    isFemale,
    isRukia: spec.id === 'rukia',
    serious: spec.id === 'renji' || spec.id === 'uryu' || spec.id === 'chad',
    renjiTattoo: spec.id === 'renji',
  });
  const cranium = new THREE.Mesh(
    createAnimeHeadGeo(0.205, isFemale),
    makeSkinMat(skinColor, friendFaceTex),
  );
  cranium.position.y = 0.13;
  cranium.castShadow = true;
  head.add(cranium);

  for (const s of [-1, 1]) {
    const ear = buildDetailedEar(skinMat, 0.94, s);
    ear.position.set(s * 0.188, 0.118, 0.015);
    head.add(ear);
  }

  // Distinct Open-Front Character Hair & Signature Headgear
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.222, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 0.175, 0.028);
  hairCap.rotation.x = 0.25;
  hairCap.scale.set(1.06, 0.95, 1.08);
  hairCap.castShadow = true;
  head.add(hairCap);

  if (spec.id === 'rukia') {
    const backShell = new THREE.Mesh(new THREE.SphereGeometry(0.232, 18, 14), hairMat);
    backShell.scale.set(1.04, 1.18, 0.68);
    backShell.position.set(0, 0.09, 0.12);
    head.add(backShell);
    for (const s of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.3, 8, 12), hairMat);
      sideLock.position.set(s * 0.205, 0.07, -0.03);
      sideLock.rotation.z = s * 0.15;
      sideLock.rotation.x = -0.12;
      head.add(sideLock);
    }
    const centerStrand = new THREE.Mesh(createCurvedHairLockGeo(0.024, 0.2, -0.2), hairDeepMat);
    centerStrand.position.set(-0.012, 0.25, -0.205);
    centerStrand.rotation.set(Math.PI + 0.24, 0, 0.22);
    head.add(centerStrand);
  } else if (spec.id === 'orihime') {
    const longBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.52, 8, 14), hairMat);
    longBack.position.set(0, -0.08, 0.15);
    longBack.scale.set(1.12, 1, 0.65);
    longBack.castShadow = true;
    head.add(longBack);
    for (const s of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.36, 8, 10), hairMat);
      sideLock.position.set(s * 0.185, 0.02, -0.055);
      head.add(sideLock);
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, 0.024, 6),
        new THREE.MeshBasicMaterial({ color: '#7dd3fc' }),
      );
      pin.rotation.z = Math.PI / 2;
      pin.position.set(s * 0.215, 0.16, -0.07);
      head.add(pin);
    }
    const fairyMat = new THREE.MeshBasicMaterial({ color: '#fb7185' });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), fairyMat);
      orb.position.set(Math.cos(a) * 0.56, -0.05 + Math.sin(a * 2) * 0.14, Math.sin(a) * 0.35);
      head.add(orb);
    }
  } else if (spec.id === 'chad') {
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.222, 16, 12), hairMat);
    backHair.scale.set(1.02, 0.96, 0.66);
    backHair.position.set(0, 0.14, 0.1);
    head.add(backHair);
    for (const sx of [-0.11, 0, 0.11]) {
      const wave = new THREE.Mesh(createCurvedHairLockGeo(0.055, 0.2, -0.18), hairMat);
      wave.position.set(sx, 0.26, -0.175);
      wave.rotation.x = Math.PI + 0.34;
      head.add(wave);
    }
  } else if (spec.id === 'uryu') {
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.218, 16, 12), hairMat);
    backHair.scale.set(1.02, 0.96, 0.65);
    backHair.position.set(0, 0.14, 0.1);
    head.add(backHair);
    for (const s of [-1, 1]) {
      const bang = new THREE.Mesh(createCurvedHairLockGeo(0.052, 0.19, -0.16), hairMat);
      bang.position.set(s * 0.11, 0.26, -0.175);
      bang.rotation.set(Math.PI + 0.34, 0, s * -0.25);
      head.add(bang);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.048, 0.014), silverMat);
      rim.position.set(s * 0.064, 0.128, -0.204);
      head.add(rim);
      const lens = new THREE.Mesh(
        new THREE.BoxGeometry(0.078, 0.034, 0.018),
        new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.44 }),
      );
      lens.position.set(s * 0.064, 0.128, -0.206);
      head.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.012, 0.016), silverMat);
    bridge.position.set(0, 0.13, -0.206);
    head.add(bridge);
  } else if (spec.id === 'renji') {
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.026, 8, 22), whiteCloth);
    headband.rotation.x = Math.PI / 2;
    headband.position.set(0, 0.23, -0.01);
    head.add(headband);
    const ponyTie = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.024, 6, 14), whiteCloth);
    ponyTie.position.set(0, 0.34, 0.18);
    ponyTie.rotation.x = 0.6;
    head.add(ponyTie);
    for (let k = 0; k < 5; k++) {
      const ang = (k - 2) * 0.32;
      const sp = new THREE.Mesh(
        createCurvedHairLockGeo(0.082, 0.48, 0.24),
        k % 2 === 0 ? hairMat : hairDeepMat,
      );
      sp.position.set(Math.sin(ang) * 0.14, 0.44 - Math.abs(k - 2) * 0.04, 0.26 + Math.abs(k - 2) * 0.04);
      sp.rotation.set(0.75 + Math.abs(k - 2) * 0.15, 0, -ang);
      sp.castShadow = true;
      head.add(sp);
    }
  }

  body.add(head);

  // Arms + Sculpted Hands + Connected Weapons
  const makeArm = (s: -1 | 1, armMat: THREE.Material, radiusScale = 1) => {
    const arm = new THREE.Group();
    arm.position.set(s * (0.33 * torsoW), torsoTopY - 0.1, 0);
    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.098 * radiusScale, 12, 10), armMat);
    delt.castShadow = true;
    arm.add(delt);
    const upper = new THREE.Mesh(
      createSculptedLimbGeo(0.088 * radiusScale, 0.096 * radiusScale, 0.102 * radiusScale, 0.56 * heightSc, 0.08),
      armMat,
    );
    upper.position.y = -0.26 * heightSc;
    upper.castShadow = true;
    arm.add(upper);
    const hand = buildSculptedHand(skinMat, radiusScale, s);
    hand.position.y = -0.56 * heightSc;
    arm.add(hand);
    return arm;
  };

  if (spec.id === 'chad') {
    const leftArm = makeArm(-1, skinMat, 1.15);
    const rightArm = new THREE.Group();
    rightArm.position.set(0.38 * torsoW, torsoTopY - 0.08, 0);
    const armorBlack = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.22, metalness: 0.78 });
    const armorRed = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#ef4444',
      emissiveIntensity: 0.55,
      roughness: 0.26,
      metalness: 0.52,
    });
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), armorBlack);
    pauldron.castShadow = true;
    rightArm.add(pauldron);
    const armCore = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.85, 14), armorBlack);
    armCore.position.y = -0.38;
    armCore.castShadow = true;
    rightArm.add(armCore);
    for (const ry of [-0.15, -0.38, -0.6]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 16), armorRed);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = ry;
      rightArm.add(stripe);
    }
    const giantFist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), armorBlack);
    giantFist.position.set(0, -0.85, -0.05);
    rightArm.add(giantFist);
    body.add(leftArm, rightArm);
  } else {
    const leftArm = makeArm(-1, robeMat);
    const rightArm = makeArm(1, robeMat);
    body.add(leftArm, rightArm);

    if (spec.id === 'rukia') {
      const sw = new THREE.Group();
      sw.position.set(0, -0.56 * heightSc, 0);
      sw.rotation.x = Math.PI * 0.42;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 10), whiteCloth);
      hilt.position.y = -0.02;
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 16), silverMat);
      tsuba.position.y = -0.19;
      const blade = new THREE.Mesh(
        createCurvedKatanaGeo(1.55, 0.052),
        new THREE.MeshPhysicalMaterial({
          color: '#f8fafc',
          emissive: '#bae6fd',
          emissiveIntensity: 0.32,
          roughness: 0.14,
          metalness: 0.72,
          clearcoat: 0.88,
        }),
      );
      blade.position.y = -0.19;
      const ribbon = new THREE.Mesh(
        new THREE.PlaneGeometry(0.06, 0.9),
        makeClothMat('#f0f9ff', { side: THREE.DoubleSide }),
      );
      ribbon.position.set(0, 0.62, 0.05);
      ribbon.rotation.x = 0.25;
      sw.add(hilt, tsuba, blade, ribbon);
      rightArm.add(sw);
    } else if (spec.id === 'uryu') {
      const bowMat = new THREE.MeshBasicMaterial({
        color: '#60a5fa',
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 24, Math.PI * 1.15), bowMat);
      bow.position.set(-0.08, -0.5, -0.25);
      bow.rotation.set(0, Math.PI / 2, -Math.PI * 0.58);
      leftArm.add(bow);
      const arrow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 1.15, 6),
        new THREE.MeshBasicMaterial({ color: '#e0f2fe' }),
      );
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(-0.08, -0.5, -0.55);
      leftArm.add(arrow);
    } else if (spec.id === 'renji') {
      const armband = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.1, 12), whiteCloth);
      armband.position.y = -0.18;
      leftArm.add(armband);
      const zab = new THREE.Group();
      zab.position.set(0, -0.56 * heightSc, 0);
      zab.rotation.x = Math.PI * 0.42;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.4, 10), redCloth);
      zab.add(hilt);
      for (let seg = 0; seg < 5; seg++) {
        const tooth = new THREE.Mesh(
          new THREE.BoxGeometry(0.065, 0.3, 0.16),
          seg % 2 === 0 ? silverMat : new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.3, metalness: 0.85 }),
        );
        tooth.position.set(0, -0.34 - seg * 0.3, 0);
        zab.add(tooth);
      }
      rightArm.add(zab);
    }
  }

  return g;
}

export function buildSpiritualCage(color: string): {
  group: THREE.Group;
  shield: THREE.Mesh;
  beacon: THREE.Mesh;
  rings: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const shieldMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.28,
    roughness: 0.15,
    metalness: 0.3,
    depthWrite: false,
  });
  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(2.55, 1), shieldMat);
  shield.position.y = 2.15;
  group.add(shield);

  const wireMat = new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.48 });
  const cageFrame = new THREE.Mesh(new THREE.OctahedronGeometry(2.75, 0), wireMat);
  cageFrame.position.y = 2.15;
  group.add(cageFrame);

  // Towering sky light pillar visible from across the colossal 10× expanded continent!
  const beaconMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.2, 620, 12, 1, true), beaconMat);
  beacon.position.y = 310;
  group.add(beacon);

  const rings: THREE.Mesh[] = [];
  const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(2.9 + i * 0.5, 0.08, 8, 32), ringMat);
    r.position.y = 1.65 + i * 1.15;
    r.rotation.x = Math.PI / 2 + (i === 0 ? 0.35 : -0.35);
    group.add(r);
    rings.push(r);
  }

  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.1, 0.55, 12),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 }),
  );
  ped.position.y = 0.25;
  ped.receiveShadow = true;
  group.add(ped);

  return { group, shield, beacon, rings };
}

export function buildHollowEnemy(
  kind: HollowKind,
  theme?: WorldVillainTheme,
): {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  auraRing?: THREE.Mesh;
  maskMat: THREE.MeshStandardMaterial;
  hpBarFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
} {
  const s = kind === 'boss' ? 2.55 : kind === 'brute' ? 1.54 : kind === 'cero' ? 1.18 : 1.1;
  const isCero = kind === 'cero';
  const isBrute = kind === 'brute';
  const isBoss = kind === 'boss';

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = isCero ? 1.52 * s : 1.04 * s;
  root.add(body);

  const voidColor = theme?.bodyColor ?? (isCero ? '#0f0e1f' : isBrute ? '#141214' : '#0b0e14');
  const maskColor = theme?.maskColor ?? (isBrute ? '#ede9df' : '#f8fafc');
  const eyeColor =
    theme?.eyeColor ??
    (isBoss ? '#ef4444' : isCero ? '#e11d48' : isBrute ? '#f97316' : '#facc15');
  const accentColor = theme?.accentColor ?? eyeColor;

  const voidMat = new THREE.MeshStandardMaterial({
    color: voidColor,
    roughness: 0.78,
    metalness: 0.18,
  });
  const maskTex = createHollowMaskTexture(maskColor, accentColor, eyeColor, isCero);
  const paintedSkullMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: maskTex,
    roughness: 0.28,
    metalness: 0.12,
  });
  const maskMat = new THREE.MeshStandardMaterial({
    color: maskColor,
    roughness: 0.3,
    metalness: 0.14,
  });
  const pitchBlackMat = new THREE.MeshBasicMaterial({ color: '#020617' });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.45,
  });

  // ── 1. Sculpted Anime Hollow / Menos Torso + Signature Hollow Chest Hole ──
  if (isCero) {
    // Towering Gillian Menos Grande tattered dark shroud cloak
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.72 * s, -1.35 * s),
      new THREE.Vector2(0.56 * s, -0.55 * s),
      new THREE.Vector2(0.46 * s, 0.25 * s),
      new THREE.Vector2(0.42 * s, 0.92 * s),
      new THREE.Vector2(0.16 * s, 1.08 * s),
    ];
    const shroud = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), voidMat);
    shroud.castShadow = true;
    body.add(shroud);

    // Skeletal white bone collar framing Menos mask neck
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36 * s, 0.055 * s, 8, 18), maskMat);
    collar.rotation.x = Math.PI * 0.45;
    collar.position.set(0, 0.96 * s, -0.04 * s);
    body.add(collar);
  } else {
    const chestW = (isBoss ? 0.68 : isBrute ? 0.66 : 0.46) * s;
    const waistW = (isBoss ? 0.38 : isBrute ? 0.42 : 0.26) * s;
    const hipW = (isBoss ? 0.46 : isBrute ? 0.48 : 0.32) * s;
    const torso = new THREE.Mesh(createHollowTorsoGeo(chestW, waistW, hipW, 1.48 * s, 0.8), voidMat);
    torso.position.y = 0.28 * s;
    torso.castShadow = true;
    body.add(torso);

    // Exposed dorsal spine vertebrae blades curving down the back!
    for (let v = 0; v < 5; v++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.058 * s, 0.24 * s, 5), maskMat);
      spike.position.set(0, (0.76 - v * 0.22) * s, (0.34 - v * 0.02) * s);
      spike.rotation.x = Math.PI * 0.38;
      body.add(spike);
    }

    // Agile beast tail on Adjuchas & Vasto Lorde Bosses
    if (kind === 'adjuchas' || isBoss) {
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.22 * s, 0.22 * s),
        new THREE.Vector3(0.24 * s, -0.32 * s, 0.68 * s),
        new THREE.Vector3(-0.12 * s, -0.1 * s, 1.15 * s),
        new THREE.Vector3(0.06 * s, 0.28 * s, 1.48 * s),
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.058 * s, 7, false), voidMat);
      tail.castShadow = true;
      const tailBarb = new THREE.Mesh(new THREE.ConeGeometry(0.095 * s, 0.28 * s, 5), maskMat);
      tailBarb.position.set(0.06 * s, 0.34 * s, 1.54 * s);
      tailBarb.rotation.x = 0.6;
      body.add(tail, tailBarb);
    }
  }

  // Iconic Bleach HOLLOW CHEST HOLE (Deep void cavity ringed with white bone collar & eerie energy!)
  const holeY = isCero ? 0.45 * s : 0.48 * s;
  const holeZ = isCero ? -0.36 * s : -0.32 * s;
  const holeR = (isBoss ? 0.16 : isBrute ? 0.15 : 0.125) * s;
  const holeVoid = new THREE.Mesh(new THREE.CylinderGeometry(holeR, holeR, 0.16 * s, 16), pitchBlackMat);
  holeVoid.rotation.x = Math.PI / 2;
  holeVoid.position.set(0, holeY, holeZ);
  const holeBoneRim = new THREE.Mesh(new THREE.TorusGeometry(holeR * 1.12, 0.026 * s, 8, 18), maskMat);
  holeBoneRim.position.set(0, holeY, holeZ - 0.07 * s);
  const holeGlow = new THREE.Mesh(new THREE.TorusGeometry(holeR * 1.24, 0.015 * s, 6, 18), accentMat);
  holeGlow.position.set(0, holeY, holeZ - 0.08 * s);
  body.add(holeVoid, holeBoneRim, holeGlow);

  // Curved Skeletal Bone Ribcage + Brute/Boss Spiked Pauldrons
  for (let i = 0; i < 3; i++) {
    const ribR = (isCero ? 0.36 : isBrute ? 0.46 : 0.34) - i * 0.04;
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(ribR * s, 0.042 * s, 6, 14, Math.PI * 1.15),
      maskMat,
    );
    rib.position.set(0, (0.28 - i * 0.18) * s, -0.06 * s);
    rib.rotation.x = Math.PI * 0.5;
    rib.rotation.z = -Math.PI * 0.08;
    body.add(rib);
  }

  if (isBrute || isBoss) {
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 12, 10), maskMat);
      pad.scale.set(1.15, 0.72, 1.05);
      pad.position.set(side * 0.68 * s, 0.78 * s, -0.05 * s);
      pad.rotation.z = side * -0.25;
      pad.castShadow = true;
      const padHorn = new THREE.Mesh(createCurvedHairLockGeo(0.085 * s, 0.48 * s, 0.25), maskMat);
      padHorn.position.set(side * 0.82 * s, 0.94 * s, -0.02 * s);
      padHorn.rotation.z = side * -0.68;
      body.add(pad, padHorn);
    }
  }

  // ── 2. Sculpted Articulated Beast Legs (Grounded Adjuchas, Brutes & Vasto Lorde Bosses) ──
  let leftLeg: THREE.Group | undefined;
  let rightLeg: THREE.Group | undefined;
  if (!isCero) {
    const makeBeastLeg = (sx: number) => {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.28 * s, -0.22 * s, 0);
      const thigh = new THREE.Mesh(
        createSculptedLimbGeo(0.18 * s, 0.17 * s, 0.13 * s, 0.44 * s, 0.14),
        voidMat,
      );
      thigh.position.y = -0.22 * s;
      thigh.castShadow = true;
      const shinArmor = new THREE.Mesh(
        createSculptedLimbGeo(0.13 * s, 0.115 * s, 0.085 * s, 0.42 * s, 0.1),
        isBrute || isBoss ? maskMat : voidMat,
      );
      shinArmor.position.y = -0.58 * s;
      shinArmor.castShadow = true;
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * s, 0.16 * s, 6, 10), maskMat);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(0, -0.8 * s, -0.08 * s);
      leg.add(thigh, shinArmor, foot);
      return leg;
    };
    leftLeg = makeBeastLeg(-1);
    rightLeg = makeBeastLeg(1);
    body.add(leftLeg, rightLeg);
  }

  // ── 3. Sculpted Demon/Bat Wings, Cero Rings & Emperor Cape ──
  let auraRing: THREE.Mesh | undefined;
  if ((isBoss || isBrute) && theme?.hasWings) {
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: isBoss ? '#09090b' : accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.32,
      roughness: 0.42,
      side: THREE.DoubleSide,
    });
    const wGeo = createBatWingGeo(1.75 * s, 1.32 * s);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(wGeo, wingMat);
      wing.position.set(sx * 0.28 * s, 0.72 * s, 0.26 * s);
      wing.scale.x = sx;
      wing.rotation.y = sx * -0.42;
      wing.rotation.z = sx * 0.18;
      wing.castShadow = true;
      body.add(wing);
    }
  }
  if ((isBoss || isCero) && (theme?.hasHalo || isCero)) {
    auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.72 * s, 0.055 * s, 8, 28), accentMat);
    auraRing.position.set(0, 1.38 * s, 0.22 * s);
    body.add(auraRing);
  }
  if (isBoss && theme?.hasCape) {
    const cMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.74,
      side: THREE.DoubleSide,
    });
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.55 * s, 2.25 * s), cMat);
    cape.position.set(0, 0.02 * s, 0.46 * s);
    cape.rotation.x = 0.24;
    body.add(cape);
  }

  // ── 4. Sculpted Painted Anime Hollow Bone Mask + Sweeping Demon Horns ──
  const maskRadius = (isCero ? 0.36 : isBoss ? 0.41 : 0.37) * s;
  const mask = new THREE.Mesh(createHollowMaskGeo(maskRadius, isCero), paintedSkullMat);
  mask.position.set(0, (isCero ? 1.24 : 1.12) * s, -0.14 * s);
  mask.castShadow = true;
  body.add(mask);

  // Vasto Lorde / Adjuchas hair mane behind mask on Boss & Brutes
  if (isBoss || isBrute) {
    const maneMat = new THREE.MeshStandardMaterial({ color: voidColor, roughness: 0.65 });
    for (let m = 0; m < 7; m++) {
      const a = -0.9 + m * 0.3;
      const tuft = new THREE.Mesh(createCurvedHairLockGeo(0.08 * s, 0.54 * s, 0.28), maneMat);
      tuft.position.set(Math.sin(a) * 0.26 * s, 1.22 * s, 0.16 * s);
      tuft.rotation.set(0.75, 0, Math.sin(a) * -0.45);
      body.add(tuft);
    }
  }

  if (!isCero) {
    for (const side of [-1, 1]) {
      // Sweeping curved Vasto Lorde bull/demon horns!
      const horn = new THREE.Mesh(
        createCurvedHairLockGeo(
          (isBoss ? 0.115 : 0.082) * s,
          (isBoss ? 1.12 : isBrute ? 0.64 : 0.52) * s,
          isBoss ? 0.42 : 0.28,
        ),
        maskMat,
      );
      horn.position.set(side * 0.24 * s, 1.38 * s, -0.05 * s);
      horn.rotation.z = side * (isBoss ? -0.82 : -0.52);
      horn.rotation.x = -0.26;
      horn.castShadow = true;
      body.add(horn);
    }
  }

  // ── 5. Sculpted Armored Forearm Claw Blades / Tendril Arms ──
  const makeClawArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * (isCero ? 0.48 : 0.64) * s, 0.72 * s, 0);

    const upper = new THREE.Mesh(
      createSculptedLimbGeo(0.115 * s, 0.105 * s, 0.092 * s, 0.52 * s, 0.1),
      voidMat,
    );
    upper.position.y = -0.24 * s;
    upper.castShadow = true;
    g.add(upper);

    const fore = new THREE.Mesh(
      createSculptedLimbGeo(0.105 * s, 0.125 * s, 0.088 * s, 0.56 * s, 0.08),
      isBrute || isBoss ? maskMat : voidMat,
    );
    fore.position.y = -0.68 * s;
    fore.castShadow = true;
    g.add(fore);

    for (let c = -1; c <= 1; c++) {
      const talon = new THREE.Mesh(
        createCurvedHairLockGeo(0.036 * s, (isBoss ? 0.58 : 0.36) * s, -0.25),
        maskMat,
      );
      talon.position.set(c * 0.058 * s, -1.06 * s, -0.08 * s);
      talon.rotation.x = Math.PI - 0.35;
      g.add(talon);
    }
    return g;
  };
  const leftArm = makeClawArm(-1);
  const rightArm = makeClawArm(1);
  body.add(leftArm, rightArm);

  // World-space floating HP bar
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = (isBoss ? 3.85 : isCero ? 3.35 : 3.0) * s;
  const barW = isBoss ? 3.8 : 1.55;
  const bgBar = new THREE.Mesh(
    new THREE.PlaneGeometry(barW, 0.2),
    new THREE.MeshBasicMaterial({ color: '#09090b', side: THREE.DoubleSide }),
  );
  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(barW - 0.08, 0.14),
    new THREE.MeshBasicMaterial({ color: eyeColor, side: THREE.DoubleSide }),
  );
  hpBarFill.position.z = 0.01;
  hpBarGroup.add(bgBar, hpBarFill);
  hpBarGroup.visible = false;
  root.add(hpBarGroup);

  return { root, body, leftArm, rightArm, leftLeg, rightLeg, auraRing, maskMat, hpBarFill, hpBarGroup };
}

export function buildSenkaimonPortal(): { group: THREE.Group; ring: THREE.Mesh; core: THREE.Mesh } {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.45 });
  const gold = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.24, metalness: 0.9 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 0.85, 16), stone);
  base.position.y = 0.42;
  base.receiveShadow = true;
  group.add(base);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.42, 12, 36), gold);
  ring.position.y = 5.2;
  ring.castShadow = true;
  group.add(ring);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(4.1, 32),
    new THREE.MeshBasicMaterial({
      color: '#a855f7',
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  core.position.y = 5.2;
  group.add(core);

  // Towering beacon so the World Gate shines across the 10× expanded continent
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 3.4, 460, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#c084fc',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  beacon.position.y = 230;
  group.add(beacon);

  return { group, ring, core };
}

export function buildRunePillar(color: string): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85, metalness: 0.15 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 0.7, 6), stone);
  base.position.y = 0.35;
  base.receiveShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.74, 2.6, 6), stone);
  shaft.position.y = 1.9;
  shaft.castShadow = true;
  group.add(shaft);

  const crystalMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.42,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), crystalMat);
  crystal.position.y = 4.0;
  crystal.castShadow = true;
  group.add(crystal);

  return { group, crystal, crystalMat };
}

export function buildSoulOrb(): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#fef08a' }),
  );
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.068, 6, 20),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.76 }),
  );
  halo.rotation.x = Math.PI / 2;
  g.add(core, halo);
  return g;
}

export function buildWoodenBridge(woodTex?: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({
    color: woodTex ? '#d4a373' : '#7c2d12',
    map: woodTex ?? null,
    roughness: 0.86,
    bumpMap: woodTex ?? null,
    bumpScale: woodTex ? 0.18 : 0,
  });
  const rail = new THREE.MeshStandardMaterial({
    color: '#991b1b',
    map: woodTex ?? null,
    roughness: 0.62,
  });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.28 });
  for (let i = -10; i <= 10; i++) {
    const py = Math.cos((i / 10) * (Math.PI / 2)) * 3.8;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.68, 8.4), wood);
    plank.position.set(i * 2.5, py - 0.14, 0);
    plank.receiveShadow = true;
    plank.castShadow = true;
    g.add(plank);
    if (i % 4 === 0) {
      for (const pz of [-3.4, 3.4]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, py + 12, 8), wood);
        piling.position.set(i * 2.5, (py - 12) * 0.5, pz);
        piling.castShadow = true;
        g.add(piling);
      }
    }
  }
  for (const rz of [-3.9, 3.9]) {
    for (let i = -8; i <= 8; i += 4) {
      const py = Math.cos((i / 10) * (Math.PI / 2)) * 3.8;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.7, 8), rail);
      post.position.set(i * 2.5, py + 1.35, rz);
      post.castShadow = true;
      g.add(post);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), brass);
      cap.position.set(i * 2.5, py + 2.75, rz);
      g.add(cap);
    }
    const curvePts: THREE.Vector3[] = [];
    for (let i = -10; i <= 10; i += 2) {
      const py = Math.cos((i / 10) * (Math.PI / 2)) * 3.8;
      curvePts.push(new THREE.Vector3(i * 2.5, py + 2.2, rz));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const railTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.24, 8, false), rail);
    railTube.castShadow = true;
    g.add(railTube);
  }
  return g;
}

export function buildSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(72000, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#1d4ed8') },
      midColor: { value: new THREE.Color('#6db8f7') },
      horizonColor: { value: new THREE.Color('#fde2b8') },
      sunDir: { value: new THREE.Vector3(210, 175, -240).normalize() },
      sunGlowColor: { value: new THREE.Color('#fff5d6') },
      uTime: { value: 0 },
      uBankai: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      uniform vec3 sunGlowColor;
      uniform float uTime;
      uniform float uBankai;
      varying vec3 vWorldPos;

      const float PI = 3.14159265;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * vnoise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      // Henyey-Greenstein Mie forward-scattering phase function
      float hgPhase(float mu, float g) {
        float g2 = g * g;
        return (1.0 - g2) / (4.0 * PI * pow(max(1.0 + g2 - 2.0 * g * mu, 0.001), 1.5));
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        vec3 sDir = normalize(sunDir);
        float cosTheta = max(d.y, 0.002);
        float mu = dot(d, sDir);

        // Optical airmass approximation for physically grounded Rayleigh scattering
        float zenithFactor = clamp(d.y, 0.0, 1.0);
        float airmass = exp(-cosTheta * 3.1);

        // Wavelength-dependent Rayleigh scattering weights (blue scatters strongly, red persists near horizon)
        vec3 betaR = vec3(0.24, 0.56, 1.0);
        float rayleighPhase = 0.75 * (1.0 + mu * mu);
        vec3 baseSky = mix(horizonColor, midColor, smoothstep(0.0, 0.28, zenithFactor));
        baseSky = mix(baseSky, topColor, smoothstep(0.22, 0.90, zenithFactor));

        vec3 scattered = baseSky * (0.82 + 0.28 * rayleighPhase) + betaR * topColor * (0.20 * (1.0 - airmass) * rayleighPhase);
        // Warm golden-amber horizon optical extinction from Rayleigh scattering + subtle anti-solar twilight band
        vec3 antiSolarTint = mix(horizonColor, vec3(0.84, 0.62, 0.72), 0.22);
        vec3 horizonTint = mix(antiSolarTint, mix(horizonColor, sunGlowColor, 0.52), 0.3 + 0.7 * max(mu, 0.0));
        scattered = mix(scattered, horizonTint, airmass * 0.58);

        // Authentic Henyey-Greenstein Mie forward scattering aureole & crisp limb-darkened solar corona
        float mieWide = hgPhase(mu, 0.62) * 0.38;
        float mieTight = hgPhase(mu, 0.88) * 0.56;
        float sunCore = smoothstep(0.9986, 0.9995, mu) * 2.1 + pow(max(mu, 0.0), 320.0) * 1.15;
        vec3 col = scattered + sunGlowColor * (mieWide + mieTight + sunCore) * (1.0 - airmass * 0.18);

        // Multi-layer sunlit FBM clouds with silver-lining Mie forward scattering!
        if (d.y > 0.03) {
          vec2 uv1 = (d.xz / (d.y + 0.14)) * 1.25 + vec2(uTime * 0.011, uTime * 0.004);
          float c1 = fbm(uv1);
          float c2 = fbm(uv1 * 2.15 - vec2(uTime * 0.007, -uTime * 0.003));
          float cloudDensity = smoothstep(0.46, 0.82, c1 * 0.7 + c2 * 0.36);
          cloudDensity *= smoothstep(0.03, 0.22, d.y) * smoothstep(0.98, 0.5, d.y);

          float sunSample = fbm(uv1 + sDir.xz * 0.09);
          float litEdge = clamp(1.0 - (sunSample - c1) * 3.8, 0.25, 1.0);
          float silverLining = pow(max(mu, 0.0), 8.0) * (1.0 - cloudDensity * 0.45) * 0.55;

          vec3 cloudShadow = mix(topColor * 0.72, midColor * 0.88, 0.55);
          vec3 cloudLit = mix(vec3(0.99, 0.98, 0.96), sunGlowColor * 1.18, 0.42) + sunGlowColor * silverLining;
          vec3 cloudCol = mix(cloudShadow, cloudLit, litEdge);
          col = mix(col, cloudCol, cloudDensity * 0.68);
        }

        // Dramatic Bankai crimson eclipse atmosphere shift
        if (uBankai > 0.01) {
          vec3 eclipse = mix(vec3(0.18, 0.02, 0.04), vec3(0.75, 0.09, 0.12), airmass);
          col = mix(col, eclipse, uBankai * 0.55);
        }

        // Seamless horizon haze matching exponential fog
        float haze = exp(-abs(d.y) * 11.0);
        col = mix(col, horizonTint, haze * 0.44);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Volumetric additive Crepuscular Rays (Sun God Rays) fanning across the horizon sky!
 */
export function buildCrepuscularRays(): { group: THREE.Group; mat: THREE.ShaderMaterial } {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#fff2c6') },
      uTime: { value: 0 },
      uOpacity: { value: 0.28 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        // vUv.y = 1 near sun apex, 0 near ground horizon
        float spread = abs(vUv.x - 0.5) * 2.0;
        float rays =
          (0.5 + 0.5 * sin(vUv.x * 46.0 + uTime * 0.18)) *
          (0.5 + 0.5 * sin(vUv.x * 23.0 - uTime * 0.11 + 1.4));
        rays = pow(clamp(rays, 0.0, 1.0), 1.65);

        // Soft volumetric fade toward sides, top apex, and lower ground mist
        float radialFade = pow(max(1.0 - spread, 0.0), 1.85);
        float verticalFade = smoothstep(0.0, 0.36, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        float alpha = radialFade * verticalFade * (0.28 + 0.72 * rays) * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  // Layered intersecting wide light-shaft planes angled softly from the sun across the scene
  const shaftCount = 5;
  for (let i = 0; i < shaftCount; i++) {
    const geo = new THREE.PlaneGeometry(520 + i * 115, 760);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.y = ((i - 2) / shaftCount) * 0.48;
    mesh.rotation.x = 0.22;
    mesh.position.set((i - 2) * 44, -60, i * -24);
    group.add(mesh);
  }
  return { group, mat };
}

export function buildCloudCluster(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: '#e2e8f0',
    emissiveIntensity: 0.28,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.82,
    fog: false,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 11.4],
    [-11.8, -2.0, 2.2, 8.4],
    [12.4, -1.6, -1.5, 9.2],
    [4.6, 3.9, 0.9, 7.8],
    [-4.8, 2.4, -2.8, 6.8],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    m.scale.set(1.45, 0.56, 1.0);
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}

export function buildToriiGate(scale = 1, color = '#b91c1c'): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.1 });
  const dark = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.58, metalness: 0.24 });
  for (const sx of [-3.6, 3.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.45, 8.6, 10), red);
    col.position.set(sx, 4.3, 0);
    col.castShadow = true;
    g.add(col);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.85, 10), dark);
    base.position.set(sx, 0.42, 0);
    g.add(base);
  }
  const lower = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.62, 0.52), red);
  lower.position.y = 7.0;
  lower.castShadow = true;
  g.add(lower);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.7, 0.8), red);
  upper.position.y = 8.6;
  upper.castShadow = true;
  g.add(upper);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.3, 1.0), dark);
  cap.position.y = 9.05;
  g.add(cap);
  g.scale.setScalar(scale);
  return g;
}

export function buildPagodaTower(accent = '#eab308'): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.74 });
  const wall = new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.86 });
  const roof = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.54, metalness: 0.28 });
  const gold = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.24, metalness: 0.88 });
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(20, 2.8, 20),
    new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.9 }),
  );
  base.position.y = 1.4;
  base.receiveShadow = true;
  g.add(base);
  for (let i = 0; i < 4; i++) {
    const w = 15.2 - i * 2.9;
    const y = 2.8 + i * 6.4;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 5.4, w), i % 2 === 0 ? wall : wood);
    body.position.y = y + 2.7;
    body.castShadow = true;
    g.add(body);
    const eave = new THREE.Mesh(new THREE.ConeGeometry(w * 0.92, 2.5, 4), roof);
    eave.rotation.y = Math.PI / 4;
    eave.position.y = y + 5.6;
    eave.castShadow = true;
    g.add(eave);
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 9.5, 8), gold);
  spire.position.y = 32.5;
  g.add(spire);
  return g;
}

export function buildPyramid(scale = 1, color = '#d6b47c'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.08 });
  const cap = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.22, metalness: 0.9 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(22, 28, 4), mat);
  body.rotation.y = Math.PI / 4;
  body.position.y = 14;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5.5, 4), cap);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 26.2;
  g.add(tip);
  g.scale.setScalar(scale);
  return g;
}

export function buildCrystalSpire(scale = 1, color = '#38bdf8'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 1.0,
  });
  const main = new THREE.Mesh(new THREE.OctahedronGeometry(7, 0), mat);
  main.scale.set(0.75, 2.8, 0.75);
  main.position.y = 14;
  main.castShadow = true;
  g.add(main);
  for (const [ox, oz, s, rz] of [
    [-5.5, 2, 0.55, 0.28],
    [5.5, -1.5, 0.48, -0.32],
  ] as [number, number, number, number][]) {
    const sub = new THREE.Mesh(new THREE.OctahedronGeometry(5 * s, 0), mat);
    sub.scale.set(0.7, 2.4, 0.7);
    sub.position.set(ox, 8 * s, oz);
    sub.rotation.z = rz;
    g.add(sub);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildSkyscraper(
  height = 46,
  color = '#1e293b',
  glow = '#38bdf8',
  interiorMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.65 });
  const winMat = interiorMat ?? new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.78 });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(14, height, 14), mat);
  tower.position.y = height / 2;
  tower.castShadow = true;
  g.add(tower);
  // Real Interior-Mapped Glass Facades on all four sides (parallax 3D lit rooms behind windows!)
  const facadeH = height - 6;
  const sideGeo = new THREE.PlaneGeometry(13.2, facadeH);
  const dirs: [number, number, number][] = [
    [0, 7.02, 0],
    [0, -7.02, Math.PI],
    [7.02, 0, Math.PI / 2],
    [-7.02, 0, -Math.PI / 2],
  ];
  for (const [fx, fz, ry] of dirs) {
    const facade = new THREE.Mesh(sideGeo, winMat);
    facade.position.set(fx, height * 0.5, fz);
    facade.rotation.y = ry;
    g.add(facade);
  }
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 14, 8), mat);
  antenna.position.y = height + 7;
  g.add(antenna);
  return g;
}

export function buildColosseumArch(scale = 1, color = '#d6c6a1'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.84 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(20, 3.2, 10, 28, Math.PI * 1.4), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 6.5;
  ring.castShadow = true;
  g.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 5) * Math.PI * 1.3;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 14, 8), mat);
    col.position.set(Math.cos(a) * 20, 7, Math.sin(a) * 20);
    col.castShadow = true;
    g.add(col);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildDojoHall(color = '#b91c1c'): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 });
  const roof = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.56 });
  const wall = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.85 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 16), wood);
  base.position.y = 1.1;
  g.add(base);
  const body = new THREE.Mesh(new THREE.BoxGeometry(18, 9, 12), wall);
  body.position.y = 6.5;
  body.castShadow = true;
  g.add(body);
  const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(16, 6.2, 4), roof);
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.position.y = 13.8;
  roofMesh.castShadow = true;
  g.add(roofMesh);
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 6, 0.4),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6 }),
  );
  banner.position.set(0, 6.2, 6.2);
  g.add(banner);
  return g;
}

export function buildBoneArch(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const bone = new THREE.MeshStandardMaterial({ color: '#e5dfd1', roughness: 0.65 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.35, 8, 22, Math.PI), bone);
  arch.position.y = -1.0;
  arch.castShadow = true;
  g.add(arch);
  g.scale.setScalar(scale);
  return g;
}

export function buildStoneLantern(
  rockTex?: THREE.CanvasTexture,
  rockBumpTex?: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    color: '#9ca3af',
    map: rockTex ?? null,
    bumpMap: rockBumpTex ?? null,
    bumpScale: rockBumpTex ? 0.22 : 0,
    roughness: 0.9,
  });
  const glow = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 0.52, 6), stone);
  base.position.y = 0.26;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.24, 6), stone);
  plinth.position.y = 0.62;
  g.add(plinth);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 1.72, 8), stone);
  post.position.y = 1.54;
  post.castShadow = true;
  g.add(post);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.42, 0.28, 6), stone);
  deck.position.y = 2.42;
  g.add(deck);
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.56), glow);
  fire.position.y = 2.82;
  g.add(fire);
  // Carved lattice corner pillars around glowing paper firebox
  for (const sx of [-0.26, 0.26]) {
    for (const sz of [-0.26, 0.26]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.62, 0.11), stone);
      bar.position.set(sx, 2.82, sz);
      g.add(bar);
    }
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.62, 6), stone);
  roof.position.y = 3.38;
  roof.castShadow = true;
  g.add(roof);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), stone);
  finial.position.y = 3.74;
  g.add(finial);
  return g;
}

export function buildWatchtower(glowColor = '#38bdf8'): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.86 });
  const glow = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 0.85,
  });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.6, 24, 8), stone);
  tower.position.y = 12;
  tower.castShadow = true;
  g.add(tower);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 4.4, 3.0, 8), stone);
  crown.position.y = 25;
  g.add(crown);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(2.0, 0), glow);
  orb.position.y = 29.5;
  g.add(orb);
  return g;
}

export function buildObsidianObelisk(glowColor = '#f97316'): THREE.Group {
  const g = new THREE.Group();
  const ob = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.24, metalness: 0.72 });
  const glow = new THREE.MeshBasicMaterial({ color: glowColor });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.8, 22, 4), ob);
  shaft.position.y = 11;
  shaft.castShadow = true;
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.2, 4), glow);
  tip.position.y = 24.1;
  g.add(tip);
  return g;
}

// ============================================================
// VILLAGE HOUSES, ARCHITECTURE & PROPS (Smooth PBR Composite!)
// ============================================================

export function buildJapaneseHouse(
  roofColor = '#1e293b',
  wallColor = '#f1eadc',
  woodTex?: THREE.CanvasTexture,
  rockTex?: THREE.CanvasTexture,
  interiorMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#78716c',
    map: rockTex ?? null,
    roughness: 0.9,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#7c4a2a',
    map: woodTex ?? null,
    roughness: 0.82,
  });
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofColor,
    roughness: 0.56,
    metalness: 0.16,
  });
  const shojiMat = interiorMat ?? new THREE.MeshBasicMaterial({ color: '#fef3c7' });

  // Raised stone plinth & timber veranda
  const base = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.1, 8.8), stoneMat);
  base.position.y = 0.55;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.36, 9.6), woodMat);
  deck.position.y = 1.24;
  deck.receiveShadow = true;
  g.add(deck);

  // Main plaster house body + wooden corner pillars
  const body = new THREE.Mesh(new THREE.BoxGeometry(10.0, 5.2, 7.2), wallMat);
  body.position.y = 4.0;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  for (const sx of [-4.95, 4.95]) {
    for (const sz of [-3.55, 3.55]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.3, 12), woodMat);
      col.position.set(sx, 4.0, sz);
      col.castShadow = true;
      g.add(col);
    }
  }

  // Warm glowing shoji doors & lattice windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 0.16), shojiMat);
  door.position.set(0, 2.95, 3.64);
  g.add(door);
  for (const wx of [-3.2, 3.2]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 0.14), shojiMat);
    win.position.set(wx, 4.05, 3.64);
    g.add(win);
    const backWin = win.clone();
    backWin.position.z = -3.64;
    g.add(backWin);
  }
  const frameH = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 0.24), woodMat);
  frameH.position.set(0, 4.5, 3.66);
  g.add(frameH);

  // Curved smooth sweeping tiled roof + ridge beam
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 3.4, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.18, 1.0, 0.9);
  roof.position.y = 8.15;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 7.6, 12), roofMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = 9.7;
  g.add(ridge);

  // Warm entry steps
  const step = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.52, 1.4), stoneMat);
  step.position.set(0, 0.26, 4.95);
  step.receiveShadow = true;
  g.add(step);

  return g;
}

export function buildTeahouse(
  accentColor = '#b91c1c',
  woodTex?: THREE.CanvasTexture,
  rockTex?: THREE.CanvasTexture,
  interiorMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#57534e', map: rockTex ?? null, roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3317', map: woodTex ?? null, roughness: 0.8 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.86 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.52, metalness: 0.2 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.56 });
  const glowMat = interiorMat ?? new THREE.MeshBasicMaterial({ color: '#fde68a' });

  const base = new THREE.Mesh(new THREE.BoxGeometry(14.0, 1.2, 11.0), stoneMat);
  base.position.y = 0.6;
  base.receiveShadow = true;
  g.add(base);

  const f1 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 5.2, 9.2), wallMat);
  f1.position.y = 3.8;
  f1.castShadow = true;
  f1.receiveShadow = true;
  g.add(f1);

  const eave1 = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.75, 11.6), roofMat);
  eave1.position.y = 6.6;
  eave1.castShadow = true;
  g.add(eave1);

  const f2 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.4, 7.2), wallMat);
  f2.position.y = 9.0;
  f2.castShadow = true;
  g.add(f2);

  // Balcony railing on second story
  const rail = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.9, 0.22), woodMat);
  rail.position.set(0, 7.45, 4.4);
  g.add(rail);

  // Glowing ground & upper windows
  for (const wx of [-3.4, 0, 3.4]) {
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.3, 0.16), glowMat);
    w1.position.set(wx, 3.2, 4.65);
    g.add(w1);
  }
  for (const wx of [-2.4, 2.4]) {
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 0.16), glowMat);
    w2.position.set(wx, 9.0, 3.65);
    g.add(w2);
  }

  // Twin hanging glowing red paper lanterns under eave
  for (const lx of [-5.2, 5.2]) {
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), accentMat);
    lan.scale.set(0.88, 1.25, 0.88);
    lan.position.set(lx, 5.5, 5.3);
    g.add(lan);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glowMat);
    core.position.set(lx, 5.5, 5.3);
    g.add(core);
  }

  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.8, 4), roofMat);
  roof2.rotation.y = Math.PI / 4;
  roof2.scale.set(1.16, 1.0, 0.92);
  roof2.position.y = 12.9;
  roof2.castShadow = true;
  g.add(roof2);

  // Noren cloth curtain over front entrance
  const noren = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 0.14), accentMat);
  noren.position.set(0, 4.75, 4.82);
  g.add(noren);

  return g;
}

export function buildStoneCottage(
  roofColor = '#7c2d12',
  rockTex?: THREE.CanvasTexture,
  rockBumpTex?: THREE.CanvasTexture,
  interiorMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#9ca3af',
    map: rockTex ?? null,
    bumpMap: rockBumpTex ?? null,
    bumpScale: rockBumpTex ? 0.25 : 0,
    roughness: 0.92,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.86 });
  const glowMat = interiorMat ?? new THREE.MeshBasicMaterial({ color: '#fde68a' });

  const body = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.2, 7.6), stoneMat);
  body.position.y = 2.6;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Curved smooth dome-like pitched cottage roof
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 6.8, 3.6, 16), roofMat);
  roof.scale.set(1.06, 1.0, 0.92);
  roof.position.y = 6.8;
  roof.castShadow = true;
  g.add(roof);

  // Cozy stone chimney stack
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 3.4, 12), stoneMat);
  chim.position.set(2.6, 7.4, -1.6);
  chim.castShadow = true;
  g.add(chim);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.8, 0.2), woodMat);
  door.position.set(0, 1.4, 3.84);
  g.add(door);
  for (const sx of [-2.4, 2.4]) {
    const win = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), glowMat);
    win.scale.set(1.0, 1.0, 0.24);
    win.position.set(sx, 3.1, 3.82);
    g.add(win);
  }
  return g;
}

export function buildVillageWell(
  woodTex?: THREE.CanvasTexture,
  rockTex?: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', map: rockTex ?? null, roughness: 0.88 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', map: woodTex ?? null, roughness: 0.8 });
  const waterMat = new THREE.MeshPhysicalMaterial({ color: '#0284c7', roughness: 0.08, clearcoat: 1.0 });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 1.35, 20), stoneMat);
  rim.position.y = 0.68;
  rim.castShadow = true;
  rim.receiveShadow = true;
  g.add(rim);

  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.3, 18), waterMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 1.28;
  g.add(pool);

  for (const sx of [-1.45, 1.45]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 10), woodMat);
    post.position.set(sx, 2.4, 0);
    post.castShadow = true;
    g.add(post);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.3, 16), woodMat);
  roof.position.y = 4.4;
  roof.castShadow = true;
  g.add(roof);
  return g;
}

// ============================================================
// INTERACTIVE TRAPS & DISCOVERABLE SECRETS!
// ============================================================

export function buildSpikeTrapRig(): {
  group: THREE.Group;
  spikes: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45, metalness: 0.65 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.55, 0.28, 20), plateMat);
  plate.position.y = 0.14;
  plate.receiveShadow = true;
  group.add(plate);

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#ef4444',
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const warnRing = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.12, 8, 28), ringMat);
  warnRing.rotation.x = Math.PI / 2;
  warnRing.position.y = 0.32;
  group.add(warnRing);

  const spikes = new THREE.Group();
  const spikeMat = new THREE.MeshStandardMaterial({
    color: '#f43f5e',
    emissive: '#be123c',
    emissiveIntensity: 0.7,
    roughness: 0.2,
    metalness: 0.85,
  });
  const offsets: [number, number][] = [
    [0, 0],
    [-1.4, -1.2],
    [1.4, -1.2],
    [-1.4, 1.2],
    [1.4, 1.2],
  ];
  for (const [ox, oz] of offsets) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.6, 12), spikeMat);
    sp.position.set(ox, 1.6, oz);
    spikes.add(sp);
  }
  spikes.position.y = -3.4;
  group.add(spikes);
  return { group, spikes, ringMat };
}

export function buildBladeTrapRig(): {
  group: THREE.Group;
  spinner: THREE.Group;
} {
  const group = new THREE.Group();
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.35, 1.8, 16),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6, metalness: 0.5 }),
  );
  ped.position.y = 0.9;
  ped.castShadow = true;
  group.add(ped);

  const spinner = new THREE.Group();
  spinner.position.y = 1.55;
  const armMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.85, roughness: 0.25 });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#fb7185',
    emissive: '#e11d48',
    emissiveIntensity: 0.95,
    metalness: 0.6,
    roughness: 0.18,
  });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 9.2, 10), armMat);
  bar.rotation.z = Math.PI / 2;
  spinner.add(bar);

  for (const sx of [-4.4, 4.4]) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 16), bladeMat);
    disc.position.x = sx;
    spinner.add(disc);
  }
  group.add(spinner);
  return { group, spinner };
}

export function buildGeyserTrapRig(): {
  group: THREE.Group;
  pillar: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const vent = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 2.7, 0.6, 18),
    new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.92 }),
  );
  vent.position.y = 0.28;
  group.add(vent);

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#f97316',
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 8, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.55;
  group.add(ring);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2.0, 14.0, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pillar.position.y = 7.0;
  group.add(pillar);
  return { group, pillar, ringMat };
}

export function buildMineTrapRig(): { group: THREE.Group; orbMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const orbMat = new THREE.MeshStandardMaterial({
    color: '#991b1b',
    emissive: '#ef4444',
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.65,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), orbMat);
  core.position.y = 1.65;
  group.add(core);
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), orbMat);
    const a = (i / 6) * Math.PI * 2;
    spike.position.set(Math.cos(a) * 1.05, 1.65, Math.sin(a) * 1.05);
    spike.rotation.z = -Math.PI / 2;
    spike.rotation.y = -a;
    group.add(spike);
  }
  return { group, orbMat };
}

export function buildSecretChestRig(glowColor = '#facc15'): {
  group: THREE.Group;
  lid: THREE.Group;
  glowBeam: THREE.Mesh;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.56, metalness: 0.14 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.22, metalness: 0.92 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.4), woodMat);
  base.position.y = 0.58;
  base.castShadow = true;
  group.add(base);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.18, 1.52), goldMat);
  trim.position.y = 1.08;
  group.add(trim);

  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.18), goldMat);
  lock.position.set(0, 0.95, 0.74);
  group.add(lock);

  const lid = new THREE.Group();
  lid.position.set(0, 1.15, -0.7);
  const lidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.1, 14, 1, false, 0, Math.PI), woodMat);
  lidMesh.rotation.z = Math.PI / 2;
  lidMesh.position.set(0, 0, 0.7);
  lidMesh.castShadow = true;
  lid.add(lidMesh);
  group.add(lid);

  const glowBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.95, 18, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  glowBeam.position.y = 9.2;
  group.add(glowBeam);

  return { group, lid, glowBeam };
}

export function buildSecretShrineRig(color = '#22d3ee'): {
  group: THREE.Group;
  ring: THREE.Mesh;
  orb: THREE.Mesh;
  beam: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 });
  const glowMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.75,
    roughness: 0.15,
    metalness: 0.5,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.3, 0.8, 18), stoneMat);
  plinth.position.y = 0.4;
  plinth.receiveShadow = true;
  group.add(plinth);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.82, 3.2, 14), stoneMat);
  pillar.position.y = 2.2;
  pillar.castShadow = true;
  group.add(pillar);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 14), glowMat);
  orb.position.y = 4.6;
  group.add(orb);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.08, 10, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.82 }),
  );
  ring.position.y = 4.6;
  group.add(ring);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 1.35, 34, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 17;
  group.add(beam);

  return { group, ring, orb, beam };
}

/**
 * GPU Parallax Interior Mapping ShaderMaterial!
 * Ray-intersects a virtual 3D room (ceiling, floor, side walls, back wall, glowing lamps,
 * and subtle room-to-room warm/cool occupancy) behind every flat window pane with zero extra geometry!
 */
export function createInteriorMappingMaterial(
  accentHex = '#fbbf24',
  roomsX = 4.0,
  roomsY = 8.0,
  warmBias = 0.72,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAccent: { value: new THREE.Color(accentHex) },
      uRooms: { value: new THREE.Vector2(roomsX, roomsY) },
      uWarmBias: { value: warmBias },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vObjPos;
      varying vec3 vObjCam;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vObjPos = position;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 invCam = inverse(modelMatrix) * vec4(cameraPosition, 1.0);
        vObjCam = invCam.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uAccent;
      uniform vec2 uRooms;
      uniform float uWarmBias;
      varying vec2 vUv;
      varying vec3 vObjPos;
      varying vec3 vObjCam;
      varying vec3 vWorldNormal;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 gridUv = vUv * uRooms;
        vec2 roomId = floor(gridUv);
        vec2 f = fract(gridUv); // [0..1] within each window room cell

        // Crisp architectural window frame & vertical/horizontal mullions
        float frameX = smoothstep(0.08, 0.13, f.x) * smoothstep(0.92, 0.87, f.x);
        float frameY = smoothstep(0.11, 0.16, f.y) * smoothstep(0.91, 0.86, f.y);
        float inPane = frameX * frameY;

        vec3 frameCol = vec3(0.10, 0.11, 0.14);
        if (inPane < 0.02) {
          gl_FragColor = vec4(frameCol, 1.0);
          return;
        }

        // Local ray entering the virtual room box [-1..1] x [-1..1] x [0..-1.3]
        vec3 p = vec3(f * 2.0 - 1.0, 0.0);
        vec3 rd = normalize(vObjPos - vObjCam);
        rd.z = -max(abs(rd.z), 0.18);

        float roomDepth = 1.25;
        vec3 invD = 1.0 / rd;
        // Intersect side walls (x = +-1), floor/ceiling (y = +-1), and back wall (z = -roomDepth)
        float tx = ((rd.x > 0.0 ? 1.0 : -1.0) - p.x) * invD.x;
        float ty = ((rd.y > 0.0 ? 1.0 : -1.0) - p.y) * invD.y;
        float tz = (-roomDepth - p.z) * invD.z;
        float tHit = min(min(tx, ty), tz);
        vec3 hit = p + rd * tHit;

        float rnd = hash21(roomId);
        float litMask = step(1.0 - uWarmBias, hash21(roomId + vec2(17.3, 9.1)));

        // Subtle room color palette: warm tatami/amber vs cool dusk blue/lavender
        vec3 warmWall = mix(vec3(0.96, 0.80, 0.56), uAccent, 0.25);
        vec3 coolWall = vec3(0.32, 0.40, 0.54);
        vec3 baseRoom = mix(coolWall, warmWall, litMask);

        vec3 interiorCol = baseRoom * 0.46;
        if (tHit == tz) {
          // Back wall with glowing ceiling wash & subtle bookshelf/shoji bands
          float grad = smoothstep(-1.0, 0.9, hit.y);
          float shelf = smoothstep(0.06, 0.0, abs(hit.y + 0.35)) * 0.22;
          float door = smoothstep(0.35, 0.30, abs(hit.x - (rnd - 0.5) * 0.8)) * smoothstep(0.55, 0.48, hit.y);
          interiorCol = baseRoom * (0.42 + 0.62 * grad) * (1.0 - door * 0.35) - shelf * vec3(0.18);
          if (litMask > 0.5) {
            interiorCol += vec3(1.0, 0.88, 0.62) * (0.35 * grad + 0.2);
          }
        } else if (tHit == ty) {
          if (rd.y > 0.0) {
            // Ceiling with centered glowing lamp fixture!
            float lamp = smoothstep(0.42, 0.08, length(hit.xz - vec2(0.0, -0.62)));
            interiorCol = mix(baseRoom * 0.38, vec3(1.0, 0.96, 0.84) * 1.45, lamp * litMask);
          } else {
            // Darker hardwood / tatami floor receding with depth
            interiorCol = baseRoom * (0.28 + 0.14 * (1.0 + hit.z / roomDepth));
          }
        } else {
          // Left/right side walls with soft depth vignette
          float wallDepth = clamp(1.0 + hit.z / roomDepth, 0.0, 1.0);
          interiorCol = baseRoom * (0.34 + 0.34 * wallDepth);
        }

        // Glass Fresnel sheen reflecting sky subtly at grazing angles
        vec3 viewDir = normalize(cameraPosition - vObjPos);
        float fresnel = pow(1.0 - max(dot(normalize(vWorldNormal), viewDir), 0.0), 3.0);
        vec3 col = mix(interiorCol, vec3(0.68, 0.84, 1.0), fresnel * 0.38);

        // Delicate lattice pane crossbars inside each window
        float mullion = smoothstep(0.028, 0.0, abs(f.x - 0.5)) * 0.45;
        col = mix(col, frameCol, mullion);
        col = mix(frameCol, col, inPane);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Spinning Wind/Reiatsu Spirit Boost Ring along world avenues for blazing Shunpo traversal!
 */
export function buildSpiritBoostRing(color = '#38bdf8'): {
  group: THREE.Group;
  outer: THREE.Mesh;
  inner: THREE.Mesh;
} {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(4.6, 0.3, 12, 32),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.15,
      metalness: 0.72,
      roughness: 0.16,
    }),
  );
  outer.position.y = 5.4;
  group.add(outer);

  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.12, 8, 28),
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    }),
  );
  inner.position.y = 5.4;
  group.add(inner);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3.3, 24),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  disc.position.y = 5.4;
  group.add(disc);
  return { group, outer, inner };
}

/**
 * Tearing Crimson Garganta Rift Portal for dynamic Hollow Ambush Surge events!
 */
export function buildHollowRiftRig(): {
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 20, 16),
    new THREE.MeshBasicMaterial({
      color: '#030006',
      transparent: true,
      opacity: 0.96,
    }),
  );
  core.scale.set(0.45, 2.35, 1.35);
  core.position.y = 6.2;
  group.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.36, 12, 32),
    new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.scale.set(0.72, 1.48, 1.0);
  ring.position.y = 6.2;
  group.add(ring);

  // Iconic Bleach Garganta black dimensional tooth-shards tearing open space!
  const fangMat = new THREE.MeshStandardMaterial({
    color: '#09090b',
    emissive: '#7f1d1d',
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.65,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.65, 4), fangMat);
    fang.position.set(Math.cos(a) * 2.9, 6.2 + Math.sin(a) * 5.6, (i % 2 === 0 ? 0.12 : -0.12));
    fang.rotation.z = a + Math.PI / 2;
    group.add(fang);
  }

  return { group, core, ring };
}

/**
 * Sleek soaring bird rig for ambient wildlife flocks circling mountains & villages!
 */
export function buildBirdRig(): {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#1e293b', side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 6), mat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const wingGeo = new THREE.PlaneGeometry(1.4, 0.55);
  const leftWing = new THREE.Mesh(wingGeo, mat);
  leftWing.rotation.x = -Math.PI / 2;
  leftWing.position.set(-0.7, 0.04, 0);
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, mat);
  rightWing.rotation.x = -Math.PI / 2;
  rightWing.position.set(0.7, 0.04, 0);
  group.add(rightWing);

  return { group, leftWing, rightWing };
}

/**
 * Scenic Wooden Lakeside Pier with pilings, warm lantern post & moored wooden rowboat.
 */
export function buildLakesideDockAndBoat(woodTex?: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#9c6644',
    map: woodTex ?? null,
    roughness: 0.82,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: '#5c3a21',
    roughness: 0.88,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // Main wooden pier extending along +Z
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 1.35), woodMat);
    plank.position.set(0, 0.9, i * 1.5);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }
  for (const sx of [-1.45, 1.45]) {
    for (const pz of [0.2, 3.8, 7.4]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.8, 8), darkWoodMat);
      piling.position.set(sx, 0.1, pz);
      group.add(piling);
    }
  }
  // Lantern post at pier head
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 8), darkWoodMat);
  post.position.set(-1.35, 2.1, 7.4);
  group.add(post);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.42, 8), lanternMat);
  lantern.position.set(-1.35, 3.3, 7.4);
  group.add(lantern);

  // Moored wooden boat resting gently beside the dock
  const boat = new THREE.Group();
  boat.position.set(3.2, 0.18, 5.4);
  boat.rotation.y = 0.28;
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.58, 4.4, 10, 1, false, 0, Math.PI), darkWoodMat);
  hull.rotation.z = Math.PI / 2;
  hull.rotation.y = Math.PI / 2;
  hull.scale.set(1.0, 0.72, 1.15);
  boat.add(hull);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.42), woodMat);
  bench.position.y = 0.34;
  boat.add(bench);
  group.add(boat);

  return group;
}

/**
 * RDR-style Wandering Frontier Informant / Boatman / Scout 3D character rig with floating beacon.
 */
export function buildTravelerNpcRig(
  coatColor: string,
  hatColor: string,
  accentColor: string,
): {
  root: THREE.Group;
  beacon: THREE.Mesh;
  ring: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  const coatMat = makeClothMat(coatColor, { roughness: 0.78, side: THREE.DoubleSide });
  const sashMat = makeClothMat(accentColor, { roughness: 0.55 });
  const hatMat = makeClothMat(hatColor, { roughness: 0.85, side: THREE.DoubleSide });
  const skinMat = makeSkinMat('#edc2a2');
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.85 });

  // Grounded boots & legs
  for (const sx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.85, 10), bootMat);
    leg.position.set(sx, 0.44, 0);
    leg.castShadow = true;
    root.add(leg);
  }

  // Long Frontier Traveler Coat / Duster
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.15, 14, 1, false), coatMat);
  coat.position.y = 1.12;
  coat.castShadow = true;
  root.add(coat);

  // Sash & Scroll Pack
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.15, 14), sashMat);
  sash.position.y = 1.05;
  root.add(sash);
  const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 10), sashMat);
  pack.rotation.z = 0.55;
  pack.position.set(0, 1.38, 0.26);
  root.add(pack);

  // Arms
  for (const sx of [-0.31, 0.31]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 10), coatMat);
    arm.position.set(sx, 1.32, 0);
    arm.rotation.z = sx * 0.28;
    root.add(arm);
  }

  // Sculpted Anime Face + Wide Frontier/Kasa Hat
  const faceTex = createAnimeFaceTexture('#edc2a2', accentColor, '#334155', { serious: true });
  const headMat = makeSkinMat('#edc2a2', faceTex);
  const head = new THREE.Mesh(createAnimeHeadGeo(0.2, false), headMat);
  head.position.y = 1.88;
  root.add(head);

  const hatBrim = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.18, 18), hatMat);
  hatBrim.position.y = 2.08;
  hatBrim.castShadow = true;
  root.add(hatBrim);

  // Floating Golden Informant Beacon Diamond & Ring
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.65,
  });
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), beaconMat);
  beacon.position.y = 2.85;
  root.add(beacon);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.05, 8, 28),
    new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.72 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  return { root, beacon, ring, beaconMat };
}

export interface WarhorseRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  neckPivot: THREE.Group;
  headGroup: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  tailPivot: THREE.Group;
  legFL: THREE.Group;
  legFR: THREE.Group;
  legBL: THREE.Group;
  legBR: THREE.Group;
  lowerFL: THREE.Group;
  lowerFR: THREE.Group;
  lowerBL: THREE.Group;
  lowerBR: THREE.Group;
  gallopRing: THREE.Mesh;
}

function createHorseCoatTexture(baseHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const base = new THREE.Color(baseHex);
  const dark = base.clone().multiplyScalar(0.58);
  const mid = base.clone().multiplyScalar(0.95);
  const sheen = base.clone().lerp(new THREE.Color('#c98f5a'), 0.28);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, `#${sheen.getHexString()}`);
  grad.addColorStop(0.32, `#${mid.getHexString()}`);
  grad.addColorStop(0.76, `#${base.getHexString()}`);
  grad.addColorStop(1, `#${dark.getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic dappled coat markings (bay/warmblood realism)
  for (let i = 0; i < 64; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 14 + Math.random() * 34;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 185, 0.045)' : 'rgba(22, 10, 4, 0.06)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r * 0.85, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine directional short horsehair strokes
  ctx.lineWidth = 1;
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 7 + Math.random() * 14;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 232, 200, 0.06)' : 'rgba(18, 9, 4, 0.11)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.25, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSaddleLeatherTexture(baseHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,210,165,0.05)' : 'rgba(16,8,4,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(218, 178, 96, 0.34)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(10, 10, 236, 236);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBlanketTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7c1a1a';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle quilted diamond weave
  ctx.strokeStyle = 'rgba(40, 6, 6, 0.38)';
  ctx.lineWidth = 2;
  for (let i = -256; i < 512; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  // Antique gold embroidered border frame
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 216, 216);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface LoftSlice {
  x?: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  tiltX?: number; // pitch of cross-section around X axis
  topBias?: number; // optional slight narrowing of top ridge
}

/** Smooth organic closed loft mesh with elliptical cross-sections (zero sphere seams, auto-outward winding!). */
function buildLoftedMesh(
  slices: LoftSlice[],
  radialSegs: number,
  mat: THREE.Material,
  axis: 'z' | 'y' = 'z',
): THREE.Mesh {
  const rings = slices.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < rings; i++) {
    const s = slices[i];
    const cx = s.x ?? 0;
    const tilt = s.tiltX ?? 0;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const vCoord = i / (rings - 1);
    const topBias = s.topBias ?? 0;

    for (let j = 0; j <= radialSegs; j++) {
      const uCoord = j / radialSegs;
      const theta = uCoord * Math.PI * 2;
      const sinA = Math.sin(theta);
      const cosA = Math.cos(theta);
      if (axis === 'y') {
        // Horizontal XZ cross-section (ideal for necks & vertical/slanted legs!)
        // cosA -> X width (rx), sinA -> Z depth (ry)
        const rearNarrow = sinA < 0 ? 1 - topBias * (-sinA) : 1; // taper front crest slightly if desired
        const lx = cosA * s.rx * rearNarrow;
        const lz = sinA * s.ry;
        // Tilt slightly around X axis if specified
        const wy = s.y - lz * sinT;
        const wz = s.z + lz * cosT;
        positions.push(cx + lx, wy, wz);
      } else {
        // Vertical XY cross-section (ideal for horizontal torso & head!)
        // cosA -> X width (rx), sinA -> Y height (ry)
        const ridgeNarrow = sinA > 0 ? 1 - topBias * sinA : 1;
        const lx = cosA * s.rx * ridgeNarrow;
        const ly = sinA * s.ry;
        const wy = s.y + ly * cosT;
        const wz = s.z + ly * sinT;
        positions.push(cx + lx, wy, wz);
      }
      uvs.push(uCoord, vCoord);
    }
  }

  const stride = radialSegs + 1;
  // Auto-detect winding sign from the middle ring so normals are ALWAYS guaranteed outward!
  const midI = Math.floor((rings - 1) / 2);
  const sMid = slices[midI];
  const a0 = midI * stride;
  const b0 = a0 + 1;
  const c0 = a0 + stride;
  const pA = new THREE.Vector3(positions[a0 * 3], positions[a0 * 3 + 1], positions[a0 * 3 + 2]);
  const pB = new THREE.Vector3(positions[b0 * 3], positions[b0 * 3 + 1], positions[b0 * 3 + 2]);
  const pC = new THREE.Vector3(positions[c0 * 3], positions[c0 * 3 + 1], positions[c0 * 3 + 2]);
  const testN = pB.clone().sub(pA).cross(pC.clone().sub(pA));
  const outV = pA.clone().sub(new THREE.Vector3(sMid.x ?? 0, sMid.y, sMid.z));
  const flip = testN.dot(outV) < 0;

  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      if (flip) {
        indices.push(a, c, b);
        indices.push(b, c, d);
      } else {
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Smooth organic hair-lock tube that tapers gracefully from thick root to wispy pointed tip (auto-outward winding). */
function buildTaperedLock(
  pts: THREE.Vector3[],
  rStart: number,
  rMid: number,
  rEnd: number,
  tubularSegs: number,
  radialSegs: number,
  mat: THREE.Material,
  flatX = 1.0,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const centers: THREE.Vector3[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const p = curve.getPointAt(t);
    centers.push(p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r =
      t < 0.35
        ? THREE.MathUtils.lerp(rStart, rMid, t / 0.35)
        : THREE.MathUtils.lerp(rMid, rEnd, Math.pow((t - 0.35) / 0.65, 1.2));

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a) * r * flatX;
      const sa = Math.sin(a) * r;
      positions.push(
        p.x + ca * N.x + sa * B.x,
        p.y + ca * N.y + sa * B.y,
        p.z + ca * N.z + sa * B.z,
      );
      uvs.push(j / radialSegs, t);
    }
  }

  const stride = radialSegs + 1;
  const midI = Math.floor(tubularSegs / 2);
  const a0 = midI * stride;
  const b0 = a0 + 1;
  const c0 = a0 + stride;
  const pA = new THREE.Vector3(positions[a0 * 3], positions[a0 * 3 + 1], positions[a0 * 3 + 2]);
  const pB = new THREE.Vector3(positions[b0 * 3], positions[b0 * 3 + 1], positions[b0 * 3 + 2]);
  const pC = new THREE.Vector3(positions[c0 * 3], positions[c0 * 3 + 1], positions[c0 * 3 + 2]);
  const testN = pB.clone().sub(pA).cross(pC.clone().sub(pA));
  const flip = testN.dot(pA.clone().sub(centers[midI])) < 0;

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      if (flip) {
        indices.push(a, c, b);
        indices.push(b, c, d);
      } else {
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Anatomically realistic Thoroughbred / Lusitano 3D Warhorse rig.
 * Built with seamless lofted cross-sections (torso, arched neck, sculpted head),
 * natural horse back dip & flank tuck (no camel hump, no bolted-on sphere lumps),
 * tall athletic dual-jointed legs with real hind hock S-angle,
 * tapered curved mane & lush multi-strand flowing tail, form-fitting crimson blanket,
 * stitched espresso leather tack, antique forged brass hardware, and connected reins.
 * Forward direction is -Z to match player yaw convention.
 */
export function buildWarhorseRig(
  coatColor = '#663a1f',
  maneColor = '#170f0a',
  tackColor = '#401e10',
  _accentColor = '#c89b3c',
): WarhorseRig {
  void _accentColor;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 1.54;
  root.add(bodyGroup);

  const coatTex = createHorseCoatTexture(coatColor);
  const leatherTex = createSaddleLeatherTexture(tackColor);
  const blanketTex = createBlanketTexture();

  const coatMat = new THREE.MeshPhysicalMaterial({
    map: coatTex,
    color: '#ffffff',
    roughness: 0.56,
    metalness: 0.02,
    sheen: 0.72,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color('#d29963'),
  });
  const darkCoatMat = new THREE.MeshPhysicalMaterial({
    color: maneColor,
    roughness: 0.74,
    metalness: 0.02,
    sheen: 0.45,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#5a3e2c'),
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: maneColor,
    roughness: 0.62,
    metalness: 0.04,
    sheen: 0.55,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color('#6b4730'),
  });
  const sockMat = new THREE.MeshPhysicalMaterial({
    color: '#ece6dc',
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.3,
  });
  const leatherMat = new THREE.MeshPhysicalMaterial({
    map: leatherTex,
    color: '#ffffff',
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.5,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: '#2c140a',
    roughness: 0.52,
    metalness: 0.06,
  });
  const blanketMat = new THREE.MeshStandardMaterial({
    map: blanketTex,
    color: '#ffffff',
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const bedrollMat = new THREE.MeshStandardMaterial({
    color: '#b4a58d',
    roughness: 0.92,
    metalness: 0.0,
  });
  // Always true forged antique brass so tack never turns cyan from hero accent colors!
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#c99a3a',
    roughness: 0.26,
    metalness: 0.88,
  });
  const hoofMat = new THREE.MeshPhysicalMaterial({
    color: '#18130f',
    roughness: 0.32,
    metalness: 0.06,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.35,
    metalness: 0.85,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: '#0b0604',
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const nostrilInnerMat = new THREE.MeshStandardMaterial({ color: '#190b08', roughness: 0.9 });

  // ── 1. SLEEK UNIFIED ANATOMICAL TORSO (withers -> back dip -> croup -> flank tuck) ──
  const torsoSlices: LoftSlice[] = [
    { y: 0.04, z: -1.03, rx: 0.02, ry: 0.02 },          // chest front closure
    { y: 0.02, z: -0.97, rx: 0.21, ry: 0.22 },          // sternum / point of chest
    { y: 0.00, z: -0.82, rx: 0.31, ry: 0.35 },          // deep muscular brisket
    { y: 0.03, z: -0.60, rx: 0.33, ry: 0.38, topBias: 0.14 }, // strong shoulders
    { y: 0.06, z: -0.38, rx: 0.32, ry: 0.38, topBias: 0.18 }, // raised withers peak (+0.44)
    { y: 0.01, z: -0.06, rx: 0.33, ry: 0.34, topBias: 0.06 }, // smooth back dip for saddle (+0.35)
    { y: 0.04, z: 0.28,  rx: 0.31, ry: 0.31, topBias: 0.04 }, // athletic flank tuck (belly rises!)
    { y: 0.06, z: 0.56,  rx: 0.35, ry: 0.34, topBias: 0.08 }, // broad loin / hip muscles
    { y: 0.05, z: 0.80,  rx: 0.34, ry: 0.33 },          // rounded powerful croup (+0.38)
    { y: 0.07, z: 0.98,  rx: 0.22, ry: 0.22 },          // rear buttock taper
    { y: 0.12, z: 1.06,  rx: 0.02, ry: 0.02 },          // rear closure at tail dock
  ];
  bodyGroup.add(buildLoftedMesh(torsoSlices, 28, coatMat));

  // ── 2. FORM-FITTING QUILTED CRIMSON & GOLD SADDLE BLANKET ──
  // Built as a snug curved shell wrapping strictly around the mid-back torso contour
  {
    const segU = 18;
    const segV = 8;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const zStart = -0.36;
    const zEnd = 0.34;
    for (let i = 0; i <= segV; i++) {
      const vt = i / segV;
      const z = THREE.MathUtils.lerp(zStart, zEnd, vt);
      // Match torso back dip & width along z
      const archY = 0.01 + Math.pow(vt - 0.45, 2) * 0.18;
      const rx = 0.342 + (1 - Math.abs(vt - 0.45) * 1.4) * 0.012;
      const ry = 0.362 - (vt < 0.2 ? 0 : 0.015);
      for (let j = 0; j <= segU; j++) {
        const ut = j / segU;
        // Wrap over the upper back from -112° to +112° around +Y top
        const a = THREE.MathUtils.lerp(-1.95, 1.95, ut);
        pos.push(Math.sin(a) * rx, archY + Math.cos(a) * ry, z);
        uv.push(ut, vt);
      }
    }
    const st = segU + 1;
    for (let i = 0; i < segV; i++) {
      for (let j = 0; j < segU; j++) {
        const a = i * st + j;
        const b = a + 1;
        const c = a + st;
        const d = c + 1;
        idx.push(a, c, b);
        idx.push(b, c, d);
      }
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    bGeo.setIndex(idx);
    bGeo.computeVertexNormals();
    const blanket = new THREE.Mesh(bGeo, blanketMat);
    blanket.castShadow = true;
    blanket.receiveShadow = true;
    bodyGroup.add(blanket);
  }

  // ── 3. CONTOURED WESTERN-SAMURAI SADDLE (nested snugly in the back dip) ──
  const saddleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.56, 16), leatherMat);
  saddleBase.rotation.x = Math.PI / 2;
  saddleBase.scale.set(1.12, 0.42, 1.0);
  saddleBase.position.set(0, 0.38, -0.02);
  saddleBase.castShadow = true;
  bodyGroup.add(saddleBase);

  // Sculpted front pommel & antique brass saddle horn
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.16, 14), leatherMat);
  pommel.position.set(0, 0.48, -0.26);
  pommel.scale.set(1.15, 1.0, 0.65);
  pommel.rotation.x = -0.18;
  pommel.castShadow = true;
  bodyGroup.add(pommel);

  const hornStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.09, 10), strapMat);
  hornStem.position.set(0, 0.57, -0.28);
  bodyGroup.add(hornStem);

  const hornCap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.036, 0.04, 12), brassMat);
  hornCap.position.set(0, 0.62, -0.28);
  bodyGroup.add(hornCap);

  // Curved rear cantle backing the rider
  const cantle = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.055, 10, 18, Math.PI),
    leatherMat,
  );
  cantle.position.set(0, 0.44, 0.24);
  cantle.rotation.x = 0.28;
  cantle.scale.set(1.12, 0.85, 0.65);
  cantle.castShadow = true;
  bodyGroup.add(cantle);

  // Rolled canvas bedroll strapped cleanly right behind the cantle
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.56, 14), bedrollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.46, 0.37);
  bedroll.castShadow = true;
  bodyGroup.add(bedroll);
  for (const sx of [-0.18, 0.18]) {
    const rollStrap = new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.012, 6, 16), strapMat);
    rollStrap.rotation.y = Math.PI / 2;
    rollStrap.position.set(sx, 0.46, 0.37);
    bodyGroup.add(rollStrap);
  }

  // Twin leather saddlebags hugging rear flank with brass buckles
  for (const sx of [-0.33, 0.33]) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.22), leatherMat);
    bag.position.set(sx, 0.23, 0.38);
    bag.rotation.z = sx > 0 ? 0.32 : -0.32;
    bag.castShadow = true;
    bodyGroup.add(bag);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.048, 0.048), brassMat);
    buckle.position.set(sx * 1.18, 0.26, 0.38);
    bodyGroup.add(buckle);
  }

  // Dark espresso leather girth cinch snugly around ribcage behind front elbows
  const girth = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.028, 8, 28), strapMat);
  girth.scale.set(0.95, 1.04, 1.0);
  girth.position.set(0, 0.01, -0.22);
  bodyGroup.add(girth);

  // Leather fenders + stirrup straps + forged antique brass stirrups
  for (const sx of [-0.345, 0.345]) {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.42, 0.16), leatherMat);
    fender.position.set(sx, 0.12, -0.04);
    fender.rotation.z = sx > 0 ? 0.08 : -0.08;
    fender.castShadow = true;
    bodyGroup.add(fender);

    const stirrupIron = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 16, Math.PI), brassMat);
    stirrupIron.position.set(sx * 1.03, -0.14, -0.04);
    stirrupIron.rotation.y = Math.PI / 2;
    bodyGroup.add(stirrupIron);

    const stirrupPad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.06), strapMat);
    stirrupPad.position.set(sx * 1.03, -0.14, -0.04);
    bodyGroup.add(stirrupPad);
  }

  // Leather chest breastplate collar & brass medallion
  const breastCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.28, 0.22, -0.68),
    new THREE.Vector3(-0.24, 0.04, -0.92),
    new THREE.Vector3(0, -0.03, -1.01),
    new THREE.Vector3(0.24, 0.04, -0.92),
    new THREE.Vector3(0.28, 0.22, -0.68),
  ]);
  bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(breastCurve, 18, 0.022, 8, false), strapMat));
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.024, 16), brassMat);
  medallion.rotation.x = Math.PI / 2;
  medallion.position.set(0, -0.03, -1.02);
  bodyGroup.add(medallion);

  // ── 4. SEAMLESS LOFTED ARCHED NECK & NOBLE SCULPTED HEAD (FORWARD -Z!) ──
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.1, -0.64);
  bodyGroup.add(neckPivot);

  // Lofted proud arched equine neck curving seamlessly UP & FORWARD (-Z) from chest/withers
  const neckSlices: LoftSlice[] = [
    { y: -0.06, z: 0.14,  rx: 0.27, ry: 0.35, tiltX: -0.35, topBias: 0.18 }, // deep inside shoulder/chest
    { y: 0.12,  z: 0.00,  rx: 0.23, ry: 0.30, tiltX: -0.45, topBias: 0.22 },
    { y: 0.32,  z: -0.14, rx: 0.19, ry: 0.25, tiltX: -0.52, topBias: 0.24 },
    { y: 0.52,  z: -0.28, rx: 0.155, ry: 0.20, tiltX: -0.58, topBias: 0.25 },
    { y: 0.70,  z: -0.40, rx: 0.132, ry: 0.165, tiltX: -0.62, topBias: 0.22 },
    { y: 0.85,  z: -0.50, rx: 0.118, ry: 0.14, tiltX: -0.65, topBias: 0.16 }, // clean throatlatch / poll
  ];
  neckPivot.add(buildLoftedMesh(neckSlices, 24, coatMat, 'y'));

  // Lush flowing multi-strand dark mane draping naturally off the crest on BOTH sides (rich silhouette from every angle!)
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const baseY = THREE.MathUtils.lerp(0.24, 0.90, t);
    const baseZ = THREE.MathUtils.lerp(0.14, -0.49, t);
    const side = i % 3 === 0 ? 1 : -1; // natural windswept parting favoring left side like a real stallion
    const lockLen = 0.24 + (1 - Math.abs(t - 0.45)) * 0.2 + (i % 3) * 0.035;
    const lock = buildTaperedLock(
      [
        new THREE.Vector3(0, baseY + 0.05, baseZ),
        new THREE.Vector3(side * (0.09 + (i % 2) * 0.025), baseY - lockLen * 0.35, baseZ + 0.05),
        new THREE.Vector3(side * (0.14 + (i % 3) * 0.02), baseY - lockLen, baseZ + 0.13 + t * 0.04),
      ],
      0.034,
      0.044,
      0.008,
      8,
      6,
      hairMat,
      0.65,
    );
    neckPivot.add(lock);
  }

  // Sculpted Thoroughbred Head Group anchored right on the poll at top of neck
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, -0.52);
  // Negative X rotation pitches local -Z (muzzle) smoothly DOWNWARD (~42° proud carriage)!
  headGroup.rotation.x = -0.74;
  neckPivot.add(headGroup);

  const headSlices: LoftSlice[] = [
    { y: 0.03,  z: 0.12,  rx: 0.03, ry: 0.03 },          // poll rear cap
    { y: 0.02,  z: 0.05,  rx: 0.125, ry: 0.155 },        // broad cheek / jowl
    { y: 0.02,  z: -0.05, rx: 0.132, ry: 0.15 },         // forehead & eye plane
    { y: -0.005, z: -0.18, rx: 0.105, ry: 0.125 },       // upper nasal bridge
    { y: -0.025, z: -0.32, rx: 0.088, ry: 0.105 },       // sleek dished bridge
    { y: -0.03, z: -0.45, rx: 0.082, ry: 0.095 },        // flared nostril plane
    { y: -0.035, z: -0.54, rx: 0.068, ry: 0.075 },       // soft velvet muzzle
    { y: -0.04, z: -0.59, rx: 0.02, ry: 0.02 },          // muzzle tip cap
  ];
  headGroup.add(buildLoftedMesh(headSlices, 20, coatMat));

  // Tapered white forehead blaze & soft pinkish-cream muzzle snip
  const blaze = buildTaperedLock(
    [
      new THREE.Vector3(0, 0.165, -0.07),
      new THREE.Vector3(0, 0.12, -0.22),
      new THREE.Vector3(0, 0.08, -0.38),
      new THREE.Vector3(0, 0.052, -0.50),
    ],
    0.032,
    0.024,
    0.018,
    8,
    6,
    sockMat,
    1.15,
  );
  headGroup.add(blaze);

  const snip = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#e2c0b2', roughness: 0.7 }),
  );
  snip.scale.set(0.85, 0.58, 0.65);
  snip.position.set(0, -0.02, -0.56);
  headGroup.add(snip);

  // Sculpted flared nostrils with dark inner cavities
  for (const sx of [-0.056, 0.056]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), nostrilInnerMat);
    nostril.scale.set(0.65, 1.0, 1.2);
    nostril.position.set(sx, -0.01, -0.505);
    headGroup.add(nostril);
  }

  // Glossy liquid dark eyes nestled cleanly under brow arches
  for (const sx of [-0.112, 0.112]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.031, 12, 10), eyeMat);
    eye.position.set(sx, 0.082, -0.085);
    headGroup.add(eye);
  }

  // Alert curved ears perched neatly atop the poll (pivoted at base for lifelike idle ear flicks!)
  const makeEar = (sx: number) => {
    const earPivot = new THREE.Group();
    earPivot.position.set(sx, 0.13, 0.04);
    earPivot.rotation.z = sx > 0 ? -0.18 : 0.18;
    headGroup.add(earPivot);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.21, 10), coatMat);
    ear.position.set(0, 0.085, 0);
    ear.rotation.x = -0.12;
    ear.castShadow = true;
    earPivot.add(ear);

    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.135, 6), darkCoatMat);
    earIn.position.set(sx > 0 ? 0.004 : -0.004, 0.08, -0.026);
    earIn.rotation.x = -0.12;
    earPivot.add(earIn);
    return earPivot;
  };
  const earL = makeEar(-0.078);
  const earR = makeEar(0.078);

  // Forelock locks gently spilling between ears onto the forehead
  for (let i = 0; i < 3; i++) {
    const fLock = buildTaperedLock(
      [
        new THREE.Vector3((i - 1) * 0.025, 0.17, 0.02),
        new THREE.Vector3((i - 1) * 0.03, 0.165, -0.07),
        new THREE.Vector3((i - 1) * 0.022, 0.11, -0.16),
      ],
      0.026,
      0.028,
      0.006,
      6,
      5,
      hairMat,
      0.8,
    );
    headGroup.add(fLock);
  }

  // Full espresso leather headstall bridle + antique forged brass bit rings
  const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 22), strapMat);
  noseband.scale.set(0.95, 1.08, 1.0);
  noseband.position.set(0, -0.025, -0.36);
  headGroup.add(noseband);

  const browband = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.013, 6, 18, Math.PI), strapMat);
  browband.position.set(0, 0.11, -0.02);
  browband.rotation.x = -0.22;
  headGroup.add(browband);

  const bitLocalPos: THREE.Vector3[] = [];
  for (const sx of [-0.096, 0.096]) {
    const cheekCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.13, 0.02),
      new THREE.Vector3(sx * 1.08, 0.04, -0.18),
      new THREE.Vector3(sx * 0.96, -0.055, -0.44),
    ]);
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cheekCurve, 10, 0.01, 6, false), strapMat));

    const bitRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 16), brassMat);
    bitRing.position.set(sx * 0.98, -0.06, -0.445);
    bitRing.rotation.y = Math.PI / 2;
    headGroup.add(bitRing);

    // Exact bit ring position transformed into neckPivot local space so reins NEVER detach!
    const bp = new THREE.Vector3(sx * 0.98, -0.06, -0.445);
    bp.applyAxisAngle(new THREE.Vector3(1, 0, 0), headGroup.rotation.x);
    bp.add(headGroup.position);
    bitLocalPos.push(bp);
  }

  // Curved leather reins connecting EXACT bit ring positions smoothly to the saddle pommel
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    const bitInBody = bitLocalPos[i].clone().add(neckPivot.position);
    const reinCurve = new THREE.CatmullRomCurve3([
      bitInBody,
      new THREE.Vector3(sx * 0.24, bitInBody.y - 0.18, bitInBody.z + 0.34),
      new THREE.Vector3(sx * 0.22, 0.48, -0.34),
      new THREE.Vector3(sx * 0.10, 0.56, -0.26),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 14, 0.01, 6, false), strapMat));
  }

  // ── 5. LUSH MULTI-STRAND FLOWING TAIL (smooth tapered curves — zero upside-down cone!) ──
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.24, 0.97);
  bodyGroup.add(tailPivot);

  const tailStrands = [
    { ox: 0.00, oz: 0.00, spread: 0.00, drop: 1.06, r0: 0.072, r1: 0.112, r2: 0.016 },
    { ox: -0.03, oz: 0.02, spread: -0.07, drop: 0.98, r0: 0.056, r1: 0.085, r2: 0.012 },
    { ox: 0.03, oz: 0.02, spread: 0.07, drop: 0.98, r0: 0.056, r1: 0.085, r2: 0.012 },
    { ox: -0.05, oz: 0.04, spread: -0.12, drop: 0.86, r0: 0.044, r1: 0.068, r2: 0.010 },
    { ox: 0.05, oz: 0.04, spread: 0.12, drop: 0.86, r0: 0.044, r1: 0.068, r2: 0.010 },
    { ox: 0.00, oz: -0.02, spread: 0.00, drop: 0.92, r0: 0.048, r1: 0.072, r2: 0.012 },
    { ox: -0.02, oz: 0.06, spread: -0.04, drop: 1.12, r0: 0.040, r1: 0.058, r2: 0.008 },
    { ox: 0.02, oz: 0.06, spread: 0.04, drop: 1.12, r0: 0.040, r1: 0.058, r2: 0.008 },
  ];
  for (const ts of tailStrands) {
    const lock = buildTaperedLock(
      [
        new THREE.Vector3(ts.ox * 0.4, 0.0, ts.oz * 0.3),
        new THREE.Vector3(ts.spread * 0.45, -0.08, 0.19 + ts.oz),
        new THREE.Vector3(ts.spread * 0.85, -ts.drop * 0.42, 0.28 + ts.oz),
        new THREE.Vector3(ts.spread, -ts.drop, 0.24 + ts.oz * 1.4),
      ],
      ts.r0,
      ts.r1,
      ts.r2,
      12,
      7,
      hairMat,
      0.85,
    );
    tailPivot.add(lock);
  }

  // ── 6. TALL GRACEFUL DUAL-JOINTED LEGS (exact ground contact at root y=0!) ──
  // bodyGroup.y = 1.54, hip.y = -0.08 -> world y = 1.46 -> hooves touch y = 0.00!
  const makeFrontLeg = (sx: number, hasWhiteSock: boolean) => {
    const hip = new THREE.Group();
    hip.position.set(sx, -0.06, -0.64);
    bodyGroup.add(hip);

    // Sleek sculpted forearm tapering smoothly to knee
    const upperSlices: LoftSlice[] = [
      { y: 0.18,  z: 0.03, rx: 0.135, ry: 0.16 }, // blends seamlessly into torso shoulder!
      { y: -0.04, z: 0.01, rx: 0.115, ry: 0.135 },
      { y: -0.34, z: 0.00, rx: 0.082, ry: 0.095 },
      { y: -0.66, z: 0.00, rx: 0.062, ry: 0.068 },
    ];
    hip.add(buildLoftedMesh(upperSlices, 16, coatMat, 'y'));

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.66, 0);
    hip.add(lowerPivot);

    // Subtle knee cap
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), coatMat);
    knee.scale.set(0.92, 1.0, 1.05);
    lowerPivot.add(knee);

    const lowMat = hasWhiteSock ? sockMat : darkCoatMat;
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.56, 10), lowMat);
    cannon.position.y = -0.28;
    cannon.castShadow = true;
    lowerPivot.add(cannon);

    const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), lowMat);
    fetlock.position.set(0, -0.55, 0.005);
    lowerPivot.add(fetlock);

    const pastern = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 0.16, 10), lowMat);
    pastern.position.set(0, -0.625, -0.03);
    pastern.rotation.x = 0.42;
    lowerPivot.add(pastern);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.094, 0.12, 14), hoofMat);
    hoof.position.set(0, -0.74, -0.06);
    hoof.castShadow = true;
    lowerPivot.add(hoof);

    const shoe = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 6, 14, Math.PI * 1.45), ironMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.rotation.z = -Math.PI * 0.22;
    shoe.position.set(0, -0.80, -0.06);
    lowerPivot.add(shoe);

    return { hip, lowerPivot };
  };

  const makeHindLeg = (sx: number, hasWhiteSock: boolean) => {
    const hip = new THREE.Group();
    hip.position.set(sx, 0.02, 0.66);
    bodyGroup.add(hip);

    // Signature sculpted equine S-curved thigh -> gaskin -> prominent angled hock!
    const thighSlices: LoftSlice[] = [
      { y: 0.20,  z: -0.02, rx: 0.155, ry: 0.22 }, // blends smoothly into croup!
      { y: -0.04, z: -0.06, rx: 0.135, ry: 0.19 }, // muscular stifle bulge forward
      { y: -0.32, z: 0.02,  rx: 0.105, ry: 0.135 }, // tapering gaskin sweeping backward
      { y: -0.62, z: 0.15,  rx: 0.072, ry: 0.095 }, // angled hock point backward!
    ];
    hip.add(buildLoftedMesh(thighSlices, 16, coatMat, 'y'));

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.62, 0.15);
    hip.add(lowerPivot);

    // Distinct hind hock joint
    const hock = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), coatMat);
    hock.scale.set(0.85, 1.15, 1.25);
    lowerPivot.add(hock);

    const lowMat = hasWhiteSock ? sockMat : darkCoatMat;
    // Vertical slim cannon dropping from angled hock straight down
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.66, 10), lowMat);
    cannon.position.set(0, -0.33, -0.02);
    cannon.castShadow = true;
    lowerPivot.add(cannon);

    const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), lowMat);
    fetlock.position.set(0, -0.65, -0.02);
    lowerPivot.add(fetlock);

    const pastern = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 0.16, 10), lowMat);
    pastern.position.set(0, -0.725, -0.05);
    pastern.rotation.x = 0.42;
    lowerPivot.add(pastern);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.094, 0.12, 14), hoofMat);
    hoof.position.set(0, -0.84, -0.08);
    hoof.castShadow = true;
    lowerPivot.add(hoof);

    const shoe = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 6, 14, Math.PI * 1.45), ironMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.rotation.z = -Math.PI * 0.22;
    shoe.position.set(0, -0.90, -0.08);
    lowerPivot.add(shoe);

    return { hip, lowerPivot };
  };

  const fl = makeFrontLeg(-0.22, true);
  const fr = makeFrontLeg(0.22, false);
  const bl = makeHindLeg(-0.24, true);
  const br = makeHindLeg(0.24, true);

  // Soft ground wind-ring shown only at high-speed Gallop
  const gallopRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.56, 30),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  gallopRing.rotation.x = -Math.PI / 2;
  gallopRing.position.y = 0.09;
  root.add(gallopRing);

  return {
    root,
    bodyGroup,
    neckPivot,
    headGroup,
    earL,
    earR,
    tailPivot,
    legFL: fl.hip,
    legFR: fr.hip,
    legBL: bl.hip,
    legBR: br.hip,
    lowerFL: fl.lowerPivot,
    lowerFR: fr.lowerPivot,
    lowerBL: bl.lowerPivot,
    lowerBR: br.lowerPivot,
    gallopRing,
  };
}
