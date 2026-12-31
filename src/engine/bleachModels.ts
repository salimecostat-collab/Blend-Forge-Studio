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

export function buildIchigoHero(steelTex: THREE.CanvasTexture): HeroRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 1.02;
  root.add(hips);

  const blackCloth = new THREE.MeshStandardMaterial({
    color: '#11151d',
    roughness: 0.86,
    metalness: 0.05,
  });
  const blackTrim = new THREE.MeshStandardMaterial({
    color: '#202636',
    roughness: 0.74,
    metalness: 0.1,
  });
  const whiteCloth = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.78,
    metalness: 0.03,
  });
  const redSash = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    roughness: 0.62,
    metalness: 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#f1c7a6',
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#ea580c',
    roughness: 0.44,
    metalness: 0.12,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.28,
    metalness: 0.9,
  });
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: '#e5e7eb',
    map: steelTex,
    roughness: 0.14,
    metalness: 0.96,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
  });

  // White Obi waist sash
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.275, 0.16, 12), whiteCloth);
  obi.position.y = 0.06;
  obi.castShadow = true;
  hips.add(obi);

  // Flowing rear Hakama tail panel + twin front panels
  const hakamaBack = new THREE.Group();
  hakamaBack.position.set(0, 0.02, 0.19);
  const backFlap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.76, 0.06), blackCloth);
  backFlap.position.set(0, -0.36, 0.05);
  backFlap.rotation.x = 0.15;
  backFlap.castShadow = true;
  hakamaBack.add(backFlap);
  hips.add(hakamaBack);

  const hakamaFrontL = new THREE.Group();
  hakamaFrontL.position.set(-0.14, 0.0, -0.17);
  const flMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.045), blackTrim);
  flMesh.position.set(0, -0.28, -0.02);
  flMesh.castShadow = true;
  hakamaFrontL.add(flMesh);
  hips.add(hakamaFrontL);

  const hakamaFrontR = new THREE.Group();
  hakamaFrontR.position.set(0.14, 0.0, -0.17);
  const frMesh = flMesh.clone();
  hakamaFrontR.add(frMesh);
  hips.add(hakamaFrontR);

  // Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.225, 0.64, 12), blackCloth);
  chest.position.y = 0.32;
  chest.castShadow = true;
  torso.add(chest);

  // White inner Shitagi V-collar
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.35, 0.065), whiteCloth);
  collarL.position.set(-0.085, 0.49, -0.22);
  collarL.rotation.z = -0.33;
  torso.add(collarL);
  const collarR = collarL.clone();
  collarR.position.x = 0.085;
  collarR.rotation.z = 0.33;
  torso.add(collarR);

  // Crimson diagonal Substitute Soul Reaper strap
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.82, 0.06), redSash);
  strap.position.set(0.02, 0.33, -0.265);
  strap.rotation.z = -0.58;
  torso.add(strap);
  const strapBack = strap.clone();
  strapBack.position.z = 0.265;
  strapBack.rotation.z = 0.58;
  torso.add(strapBack);

  const bead = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.058, 0),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.94, roughness: 0.16 }),
  );
  bead.position.set(0.08, 0.39, -0.295);
  torso.add(bead);

  // Sculpted Head & Spiky Orange Hair
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 8), skinMat);
  neck.position.y = -0.02;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
  cranium.position.y = 0.12;
  cranium.scale.set(0.92, 1.05, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#111827' });
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const browMat = new THREE.MeshBasicMaterial({ color: '#9a3412' });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.026, 0.02), eyeMat);
    eye.position.set(side * 0.068, 0.13, -0.188);
    eye.rotation.z = side * 0.14;
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.024), eyeGlintMat);
    glint.position.set(side * 0.058, 0.135, -0.194);
    head.add(glint);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.017, 0.02), browMat);
    brow.position.set(side * 0.068, 0.168, -0.19);
    brow.rotation.z = side * 0.22;
    head.add(brow);
  }

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), hairMat);
  hairCap.position.set(0, 0.18, 0.02);
  hairCap.scale.set(1.04, 0.9, 1.06);
  hairCap.castShadow = true;
  head.add(hairCap);

  const spikeDefs: [number, number, number, number, number, number, number][] = [
    [0, 0.41, 0.0, 0.085, 0.29, -0.25, 0],
    [-0.12, 0.36, 0.05, 0.076, 0.26, -0.35, 0.55],
    [0.12, 0.36, 0.05, 0.076, 0.26, -0.35, -0.55],
    [-0.2, 0.25, -0.04, 0.064, 0.24, -0.2, 1.08],
    [0.2, 0.25, -0.04, 0.064, 0.24, -0.2, -1.08],
    [0, 0.26, 0.23, 0.095, 0.27, 1.15, 0],
    [-0.13, 0.22, 0.21, 0.074, 0.22, 1.1, 0.4],
    [0.13, 0.22, 0.21, 0.074, 0.22, 1.1, -0.4],
    [0, 0.33, -0.18, 0.056, 0.21, -1.38, 0],
    [-0.08, 0.27, -0.2, 0.046, 0.18, -1.52, 0.22],
    [0.08, 0.27, -0.2, 0.046, 0.18, -1.52, -0.22],
  ];
  for (const [sx, sy, sz, rad, len, rx, rz] of spikeDefs) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 6), hairMat);
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    spike.castShadow = true;
    head.add(spike);
  }
  torso.add(head);

  // Articulated Arms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.36, 0.54, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.32, 8), blackCloth);
    upper.position.y = -0.15;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.31, 0);
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.28, 8), blackCloth);
    fore.position.y = -0.14;
    fore.castShadow = true;
    elbow.add(fore);

    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.1, 8), whiteCloth);
    wrap.position.y = -0.29;
    elbow.add(wrap);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skinMat);
    hand.position.y = -0.36;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const left = makeArm(-1);
  const right = makeArm(1);
  torso.add(left.shoulder, right.shoulder);

  // GIANT ZANGETSU ZANPAKUTO HELD IN RIGHT HAND
  const handSwordMount = new THREE.Group();
  handSwordMount.position.set(0, -0.36, -0.02);
  right.elbow.add(handSwordMount);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.06, 0.84, 8), whiteCloth);
  hilt.position.y = 0.06;
  handSwordMount.add(hilt);
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.09, 8), gunmetalMat);
  pommel.position.y = -0.36;
  handSwordMount.add(pommel);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.08, 0.0);
  bladeShape.lineTo(0.28, 0.0);
  bladeShape.quadraticCurveTo(0.39, 1.45, 0.31, 2.58);
  bladeShape.lineTo(0.0, 3.12);
  bladeShape.quadraticCurveTo(-0.14, 2.05, -0.1, 0.0);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0.45, -0.022);
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.castShadow = true;
  handSwordMount.add(bladeMesh);

  const spineShape = new THREE.Shape();
  spineShape.moveTo(-0.11, 0.0);
  spineShape.lineTo(0.025, 0.0);
  spineShape.lineTo(0.025, 3.0);
  spineShape.lineTo(-0.06, 3.0);
  spineShape.quadraticCurveTo(-0.16, 1.9, -0.11, 0.0);
  const spineGeo = new THREE.ExtrudeGeometry(spineShape, { depth: 0.058, bevelEnabled: false });
  spineGeo.translate(0, 0.45, -0.029);
  const spineMesh = new THREE.Mesh(spineGeo, gunmetalMat);
  handSwordMount.add(spineMesh);

  const auraMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bladeAura = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.14, 0.16), auraMat);
  bladeAura.position.set(0.1, 1.98, 0);
  handSwordMount.add(bladeAura);

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const swordRibbon = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.45, 1, 6), ribbonMat);
  swordRibbon.position.set(0.0, -1.06, 0.04);
  handSwordMount.add(swordRibbon);

  // Articulated Legs
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.02, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.48, 9), blackCloth);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.46, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.135, 0.36, 9), blackTrim);
    shin.position.y = -0.18;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.066, 0.18, 8), whiteCloth);
    ankle.position.y = -0.41;
    knee.add(ankle);

    const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.075, 0.29), blackCloth);
    sandal.position.set(0, -0.51, -0.055);
    sandal.castShadow = true;
    knee.add(sandal);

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
  };
}

/**
 * Composite 3D anime crossover hero (Ally fighting with Ichigo or Rival dueling Ichigo!)
 */
export function buildCrossoverHero(spec: CrossoverHeroSpec): CrossoverHeroRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.02;
  root.add(body);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: spec.robeColor,
    roughness: 0.72,
    metalness: 0.14,
  });
  const secMat = new THREE.MeshStandardMaterial({
    color: spec.secondaryColor,
    roughness: 0.56,
    metalness: 0.22,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairColor,
    roughness: 0.45,
    metalness: 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: spec.skinColor,
    roughness: 0.65,
  });
  const energyMat = new THREE.MeshStandardMaterial({
    color: spec.energyColor,
    emissive: spec.energyColor,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.5,
  });

  // Legs
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx, 0, 0);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.96, 8), secMat);
    mesh.position.y = -0.48;
    mesh.castShadow = true;
    leg.add(mesh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.3), primaryMat);
    boot.position.set(0, -0.95, -0.05);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  body.add(leftLeg, rightLeg);

  // Torso + Belt sash
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.72, 10), primaryMat);
  chest.position.y = 0.4;
  chest.castShadow = true;
  body.add(chest);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 12), secMat);
  belt.position.y = 0.08;
  body.add(belt);

  // Shoulders & Arms
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.4, 0.66, 0);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), secMat);
    arm.add(pad);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.64, 8), primaryMat);
    limb.position.y = -0.32;
    limb.castShadow = true;
    arm.add(limb);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), spec.accessory === 'gauntlets' ? energyMat : skinMat);
    hand.position.y = -0.66;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Head & expressive hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), skinMat);
  head.position.y = 1.0;
  head.castShadow = true;
  body.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), hairMat);
  hair.position.set(0, 1.07, 0.02);
  hair.scale.set(1.06, 0.92, 1.08);
  hair.castShadow = true;
  body.add(hair);
  for (const sx of [-0.14, 0, 0.14]) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), hairMat);
    sp.position.set(sx, 1.24, 0.04);
    sp.rotation.z = -sx * 2.2;
    sp.rotation.x = 0.22;
    body.add(sp);
  }

  // Eyes glowing with determination
  const eyeMat = new THREE.MeshBasicMaterial({ color: spec.role === 'rival' ? '#ef4444' : spec.accentColor });
  for (const sx of [-0.075, 0.075]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.026, 0.02), eyeMat);
    e.position.set(sx, 1.01, -0.21);
    body.add(e);
  }

  // Signature Series Accessory
  let cape: THREE.Mesh | null = null;
  if (spec.accessory === 'cape' || spec.accessory === 'scarf') {
    const isScarf = spec.accessory === 'scarf';
    const cMat = new THREE.MeshStandardMaterial({
      color: spec.secondaryColor,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    cape = new THREE.Mesh(new THREE.PlaneGeometry(isScarf ? 0.3 : 0.76, isScarf ? 1.25 : 1.38), cMat);
    cape.position.set(0, isScarf ? 0.32 : 0.12, 0.32);
    cape.rotation.x = 0.22;
    cape.castShadow = true;
    body.add(cape);
  }
  if (spec.accessory === 'sword') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.15, 0.03), energyMat);
    blade.position.set(0, -0.75, -0.68);
    blade.rotation.x = -Math.PI * 0.42;
    rightArm.add(blade);
  }
  if (spec.accessory === 'halo') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 24), energyMat);
    halo.position.set(0, 1.38, 0.1);
    halo.rotation.x = Math.PI * 0.5;
    body.add(halo);
  }
  if (spec.accessory === 'horns') {
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 6), energyMat);
      h.position.set(sx * 0.2, 1.32, -0.02);
      h.rotation.z = sx * -0.45;
      body.add(h);
    }
  }
  if (spec.accessory === 'hat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.06, 16), secMat);
    brim.position.y = 1.18;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.22, 16), primaryMat);
    crown.position.y = 1.29;
    body.add(brim, crown);
  }
  if (spec.accessory === 'headband') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), energyMat);
    band.position.y = 1.12;
    body.add(band);
  }
  if (spec.accessory === 'visor') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.14), energyMat);
    visor.position.set(0, 1.02, -0.18);
    body.add(visor);
  }
  if (spec.accessory === 'wings') {
    const wMat = new THREE.MeshBasicMaterial({
      color: spec.energyColor,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85), wMat);
      w.position.set(sx * 0.85, 0.62, 0.24);
      w.rotation.y = sx * 0.4;
      w.rotation.z = sx * -0.22;
      body.add(w);
    }
  }

  // Distinct ground ring: Emerald for Ally, Crimson for Rival!
  const roleColor = spec.role === 'ally' ? '#22c55e' : '#ef4444';
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.065, 8, 28),
    new THREE.MeshBasicMaterial({
      color: roleColor,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.14;
  root.add(auraRing);

  // Floating HP bar (visible when rival or fighting)
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = 3.05;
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
  const robeMat = new THREE.MeshStandardMaterial({ color: spec.robeColor, roughness: 0.86 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f3ccb0', roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.6 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.35,
    metalness: 0.25,
    emissive: spec.accentColor,
    emissiveIntensity: 0.32,
  });

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.95, 10), robeMat);
  skirt.position.y = 0.48;
  skirt.castShadow = true;
  g.add(skirt);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.56, 10), robeMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  g.add(torso);
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.13, 12), accentMat);
  sash.position.y = 0.94;
  g.add(sash);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), hairMat);
  hair.position.set(0, 1.72, 0.03);
  hair.scale.set(1.04, 0.95, 1.06);
  g.add(hair);

  if (spec.id === 'renji') {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 6), hairMat);
    spike.position.set(0, 1.98, 0.12);
    spike.rotation.x = 0.65;
    g.add(spike);
  } else if (spec.id === 'orihime') {
    const longHair = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.65, 8), hairMat);
    longHair.position.set(0, 1.4, 0.1);
    g.add(longHair);
  }
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.5, 8), robeMat);
    arm.position.set(side * 0.32, 1.24, 0);
    arm.rotation.z = side * 0.28;
    g.add(arm);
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

  // Towering sky light pillar visible from across the huge 10× world!
  const beaconMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.8, 220, 12, 1, true), beaconMat);
  beacon.position.y = 110;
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
  maskMat: THREE.MeshStandardMaterial;
  hpBarFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
} {
  const s = kind === 'boss' ? 2.55 : kind === 'brute' ? 1.52 : kind === 'cero' ? 1.02 : 1.08;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.15 * s;
  root.add(body);

  const voidColor = theme?.bodyColor ?? (kind === 'cero' ? '#1e1b4b' : kind === 'brute' ? '#1c1917' : '#0b0e14');
  const maskColor = theme?.maskColor ?? (kind === 'brute' ? '#e7e5e4' : '#f8fafc');
  const eyeColor =
    theme?.eyeColor ??
    (kind === 'boss' ? '#ef4444' : kind === 'cero' ? '#e11d48' : kind === 'brute' ? '#f97316' : '#facc15');
  const accentColor = theme?.accentColor ?? eyeColor;

  const voidMat = new THREE.MeshStandardMaterial({
    color: voidColor,
    roughness: 0.72,
    metalness: 0.24,
  });
  const maskMat = new THREE.MeshStandardMaterial({
    color: maskColor,
    roughness: 0.34,
    metalness: 0.16,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.4,
  });

  const torso = new THREE.Mesh(
    kind === 'brute' || kind === 'boss'
      ? new THREE.CylinderGeometry(0.72 * s, 0.46 * s, 1.95 * s, 8)
      : new THREE.ConeGeometry(0.64 * s, 2.1 * s, 8),
    voidMat,
  );
  torso.position.y = 0.1 * s;
  torso.castShadow = true;
  body.add(torso);

  // Brute / Boss armor pauldrons
  if (kind === 'brute' || kind === 'boss') {
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38 * s, 0), maskMat);
      pad.position.set(side * 0.68 * s, 0.82 * s, 0);
      pad.castShadow = true;
      body.add(pad);
    }
  }

  // Chest bone ribcage accents
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry((0.38 - i * 0.04) * s, 0.038 * s, 6, 12, Math.PI),
      maskMat,
    );
    rib.position.set(0, (0.45 - i * 0.22) * s, -0.22 * s);
    rib.rotation.x = Math.PI * 0.5;
    body.add(rib);
  }

  // Optional themed Wings, Halo, or Cape on Boss & Elites!
  if ((kind === 'boss' || kind === 'brute') && theme?.hasWings) {
    const wMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.7 * s, 0.92 * s), wMat);
      wing.position.set(sx * 1.15 * s, 0.75 * s, 0.45 * s);
      wing.rotation.y = sx * 0.35;
      wing.rotation.z = sx * -0.25;
      body.add(wing);
    }
  }
  if ((kind === 'boss' || kind === 'cero') && theme?.hasHalo) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75 * s, 0.06 * s, 8, 24), accentMat);
    halo.position.set(0, 1.38 * s, 0.25 * s);
    body.add(halo);
  } else if (kind === 'cero') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62 * s, 0.055 * s, 8, 24), eyeMat);
    halo.position.set(0, 1.2 * s, 0.18 * s);
    body.add(halo);
  }
  if (kind === 'boss' && theme?.hasCape) {
    const cMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * s, 2.2 * s), cMat);
    cape.position.set(0, 0.05 * s, 0.55 * s);
    cape.rotation.x = 0.24;
    body.add(cape);
  }

  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.36 * s, 12, 10), maskMat);
  mask.position.set(0, 1.12 * s, -0.1 * s);
  mask.scale.set(0.86, 1.18, 0.96);
  mask.castShadow = true;
  body.add(mask);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072 * s, 8, 8), eyeMat);
    eye.position.set(side * 0.13 * s, 1.14 * s, -0.4 * s);
    body.add(eye);
    const horn = new THREE.Mesh(
      new THREE.ConeGeometry(0.1 * s, (kind === 'boss' ? 1.12 : 0.56) * s, 6),
      maskMat,
    );
    horn.position.set(side * 0.28 * s, 1.56 * s, -0.02 * s);
    horn.rotation.z = side * -0.52;
    horn.rotation.x = -0.28;
    horn.castShadow = true;
    body.add(horn);
  }

  const makeClawArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.55 * s, 0.72 * s, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.115 * s, 0.08 * s, 1.2 * s, 7), voidMat);
    arm.position.y = -0.5 * s;
    arm.castShadow = true;
    g.add(arm);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.038 * s, 0.38 * s, 5), maskMat);
      claw.position.set(c * 0.06 * s, -1.16 * s, -0.08 * s);
      claw.rotation.x = -0.45;
      g.add(claw);
    }
    return g;
  };
  const leftArm = makeClawArm(-1);
  const rightArm = makeClawArm(1);
  body.add(leftArm, rightArm);

  // World-space floating HP bar
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = (kind === 'boss' ? 3.85 : 3.0) * s;
  const barW = kind === 'boss' ? 3.8 : 1.55;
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

  return { root, body, leftArm, rightArm, maskMat, hpBarFill, hpBarGroup };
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

  // Tall beacon so the World Gate shines across the 10× landscape
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 2.2, 180, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#c084fc',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  beacon.position.y = 90;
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

export function buildWoodenBridge(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.82 });
  const rail = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 });
  for (let i = -10; i <= 10; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 8.2), wood);
    plank.position.set(i * 2.5, Math.cos((i / 10) * (Math.PI / 2)) * 3.8, 0);
    plank.receiveShadow = true;
    g.add(plank);
  }
  for (const rz of [-3.8, 3.8]) {
    for (let i = -8; i <= 8; i += 4) {
      const py = Math.cos((i / 10) * (Math.PI / 2)) * 3.8;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.4, 6), rail);
      post.position.set(i * 2.5, py + 1.2, rz);
      g.add(post);
    }
  }
  return g;
}

export function buildSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1320, 40, 24);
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
      varying vec3 vWorldPos;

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
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p *= 2.07;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.88, h));

        // Realistic Mie & Rayleigh sun scattering
        float sunAmt = max(dot(d, sunDir), 0.0);
        col += sunGlowColor * pow(sunAmt, 4.0) * 0.20;
        col += sunGlowColor * pow(sunAmt, 14.0) * 0.42;
        col += sunGlowColor * pow(sunAmt, 140.0) * 0.92;

        // Soft drifting procedural high-altitude clouds
        if (d.y > 0.04) {
          vec2 skyUv = (d.xz / (d.y + 0.16)) * 1.45 + vec2(uTime * 0.012, uTime * 0.005);
          float c = fbm(skyUv);
          float c2 = fbm(skyUv * 2.1 - vec2(uTime * 0.008, 0.0));
          float cloudMask = smoothstep(0.50, 0.80, c * 0.72 + c2 * 0.34);
          cloudMask *= smoothstep(0.04, 0.24, d.y) * smoothstep(0.96, 0.55, d.y);
          vec3 cloudCol = mix(midColor * 1.12, vec3(0.99, 0.97, 0.95) + sunGlowColor * 0.22, 0.68 + pow(sunAmt, 6.0) * 0.3);
          col = mix(col, cloudCol, cloudMask * 0.58);
        }

        // Gentle atmospheric horizon haze band
        float haze = exp(-abs(d.y) * 9.0);
        col = mix(col, horizonColor, haze * 0.38);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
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

export function buildSkyscraper(height = 46, color = '#1e293b', glow = '#38bdf8'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.65 });
  const winMat = new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.68 });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(14, height, 14), mat);
  tower.position.y = height / 2;
  tower.castShadow = true;
  g.add(tower);
  for (let i = 0; i < 4; i++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(14.3, 1.1, 14.3), winMat);
    strip.position.y = 10 + i * (height / 5);
    g.add(strip);
  }
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, 12, 6), mat);
  antenna.position.y = height + 6;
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

export function buildStoneLantern(): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.88 });
  const glow = new THREE.MeshBasicMaterial({ color: '#fde047' });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.55, 6), stone);
  base.position.y = 0.28;
  g.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.0, 6), stone);
  post.position.y = 1.5;
  post.castShadow = true;
  g.add(post);
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), glow);
  fire.position.y = 2.75;
  g.add(fire);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.68, 6), stone);
  roof.position.y = 3.35;
  g.add(roof);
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
