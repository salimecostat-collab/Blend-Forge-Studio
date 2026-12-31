import * as THREE from 'three';
import { AnimeWorld3DSpec, BleachRegionId, FriendSpec } from '../types/bleach';

// 10× larger playable area compared to the original WORLD_RADIUS = 195:
// π * 620² / (π * 195²) ≈ 10.1× area!
export const WORLD_RADIUS = 620;
export const TERRAIN_SIZE = 1520;
export const WATER_LEVEL = -3.8;

// 5 Friend Shrines spread across the vast 10× open world
export const FRIEND_SPECS: FriendSpec[] = [
  {
    id: 'rukia',
    name: 'Rukia Kuchiki',
    role: 'Soul Reaper',
    regionId: 'seireitei_shrine',
    regionName: 'Northern Shrine',
    x: 0,
    z: -240,
    robeColor: '#181c28',
    hairColor: '#111827',
    accentColor: '#38bdf8',
    beaconColor: '#38bdf8',
    quote: 'You always charge in with that giant blade, Ichigo!',
    pleaQuote: 'Ichigo… these chains are freezing my soul! Hurry, I know you never break a promise!',
    rescuedReply: 'You really crossed every world just to save me… Thank you, Ichigo. I am never letting go of hope again.',
    bondTitle: 'Sworn Shield of Soul Society',
  },
  {
    id: 'orihime',
    name: 'Orihime Inoue',
    role: 'Healer',
    regionId: 'sakura_woods',
    regionName: 'Eastern Sanctuary',
    x: 245,
    z: -65,
    robeColor: '#f8fafc',
    hairColor: '#ea580c',
    accentColor: '#f472b6',
    beaconColor: '#fb7185',
    quote: 'Kurosaki-kun! Thank you for coming all this way!',
    pleaQuote: 'Kurosaki-kun… I am scared, please… I kept whispering your name so I would not lose heart!',
    rescuedReply: 'Hearing your footsteps felt like sunrise after the longest night. Let my healing light protect you now!',
    bondTitle: 'Warmth of Five Lives',
  },
  {
    id: 'chad',
    name: 'Chad (Yasutora)',
    role: 'Vanguard',
    regionId: 'hueco_sands',
    regionName: 'Western Wastes',
    x: -265,
    z: -42,
    robeColor: '#334155',
    hairColor: '#1e1b18',
    accentColor: '#f59e0b',
    beaconColor: '#fbbf24',
    quote: 'My right arm is yours whenever you need it.',
    pleaQuote: 'Ichigo… do not worry about me. Just defeat the wardens and stay safe… I believe in your strength.',
    rescuedReply: 'You broke through an entire army for a friend. As long as I breathe, nobody stands behind you unprotected.',
    bondTitle: 'Unbreakable Brother-in-Arms',
  },
  {
    id: 'uryu',
    name: 'Uryu Ishida',
    role: 'Quincy Archer',
    regionId: 'watchtower_cliffs',
    regionName: 'Southeast Cliffs',
    x: 215,
    z: 225,
    robeColor: '#f1f5f9',
    hairColor: '#1e293b',
    accentColor: '#60a5fa',
    beaconColor: '#60a5fa',
    quote: 'Even if you cut through everything, mind your blind spots.',
    pleaQuote: 'Kurosaki! Their spiritual cage is draining us fast… Keep your blade steady and strike true!',
    rescuedReply: 'I refused to admit it, yet you always arrive at the exact moment we need you most. You have my deepest gratitude.',
    bondTitle: 'Pride of the Last Quincy',
  },
  {
    id: 'renji',
    name: 'Renji Abarai',
    role: 'Lieutenant',
    regionId: 'obsidian_citadel',
    regionName: 'Boss Citadel',
    x: -230,
    z: 245,
    robeColor: '#111827',
    hairColor: '#dc2626',
    accentColor: '#ef4444',
    beaconColor: '#f97316',
    quote: 'Took you long enough! Now let us tear this place down!',
    pleaQuote: 'Hey, Ichigo! Break this cursed seal before they drag us into the abyss! Save the others first if you have to!',
    rescuedReply: 'Damn it, you almost made me shed a tear… We owe you our lives, pal. Let us bring everyone home together!',
    bondTitle: 'Roar of the Red Fang',
  },
];

let _activeTerrainAmp = 1.0;
let _activeWorldSeed = 0;

export function configureTerrainForWorld(world: AnimeWorld3DSpec) {
  _activeTerrainAmp = world.terrainAmp;
  _activeWorldSeed = world.index * 1.37;
}

/**
 * Vast continuous rolling terrain heightfield scaled for the 10× open world.
 * Gently flattened around crossroads spawn and each shrine/citadel landmark.
 */
export function terrainHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const s = _activeWorldSeed;
  const amp = _activeTerrainAmp;

  // Macro valleys + mesas + rolling ridges
  let h =
    (Math.sin(x * 0.0082 + s) * Math.cos(z * 0.0084 - s * 0.6) * 14.5 +
      Math.sin(x * 0.019 + 1.1 + s * 0.4) * Math.sin(z * 0.018 - 0.7) * 5.8 +
      Math.cos((x + z) * 0.0056 - s * 0.3) * 7.2) *
    amp;

  // Scenic crystal lagoon depression around (190, 32)
  const pondDist = Math.hypot(x - 190, z - 32);
  if (pondDist < 95) {
    const t = 1 - pondDist / 95;
    h -= t * t * 14.5;
  }

  // Secondary western oasis basin
  const oasisDist = Math.hypot(x + 150, z + 170);
  if (oasisDist < 72) {
    const t = 1 - oasisDist / 72;
    h -= t * t * 9.5;
  }

  // Smooth central arena plateau for spawn, hero NPC, and Senkaimon gate
  const spawnFlat = Math.min(1, Math.max(0, (dist - 36) / 68));
  h *= 0.14 + 0.86 * spawnFlat;

  // Flatten landmark plateaus
  const plateaus: [number, number, number, number][] = [
    [0, -240, 82, 8.5],     // Northern Shrine
    [245, -65, 68, 4.5],    // Eastern Sanctuary
    [-265, -42, 76, 3.2],   // Western Wastes
    [215, 225, 72, 13.5],   // Southeast Cliffs
    [-230, 245, 86, 11.0],  // Boss Citadel
    [0, -88, 42, 2.0],      // Rival Duel Ring / Ally Plaza
    [0, 62, 34, 1.5],       // Senkaimon World Gate Plaza
  ];
  for (const [px, pz, rad, targetH] of plateaus) {
    const d = Math.hypot(x - px, z - pz);
    if (d < rad) {
      const t = 1 - d / rad;
      h = THREE.MathUtils.lerp(h, targetH, t * t);
    }
  }

  // Soaring natural mountain perimeter cliffs beyond playable radius
  if (dist > WORLD_RADIUS - 85) {
    const ring = (dist - (WORLD_RADIUS - 85)) / 92;
    const ridgeNoise =
      0.75 +
      0.45 * Math.sin(Math.atan2(z, x) * 13.0 + dist * 0.025 + s) +
      0.22 * Math.cos(Math.atan2(z, x) * 23.0 - s);
    h += ring * ring * 74.0 * ridgeNoise;
  }

  return h;
}

export function getRegionAt(
  x: number,
  z: number,
  world?: AnimeWorld3DSpec,
): { id: BleachRegionId; name: string } {
  const prefix = world ? `${world.name} · ` : '';
  if (Math.hypot(x, z) < 95) return { id: 'crossroads', name: `${prefix}Central Plaza` };
  if (z < -130 && Math.abs(x) < 150) return { id: 'seireitei_shrine', name: `${prefix}North Shrine` };
  if (x > 125 && z < 110) return { id: 'sakura_woods', name: `${prefix}East Grove` };
  if (x < -125 && z < 115) return { id: 'hueco_sands', name: `${prefix}West Frontier` };
  if (x > 95 && z >= 115) return { id: 'watchtower_cliffs', name: `${prefix}Cliffs` };
  if (x < -95 && z >= 120) return { id: 'obsidian_citadel', name: `${prefix}Boss Citadel` };
  return { id: 'world_frontier', name: `${prefix}Outer Wilds` };
}

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _cPath = new THREE.Color();
const _cHigh = new THREE.Color();
const _cShore = new THREE.Color('#cbb690');
const _cSnow = new THREE.Color('#e2e8f0');

/**
 * Rich biome vertex coloring driven by the active AnimeWorld3DSpec.
 */
export function terrainColorAt(
  x: number,
  z: number,
  h: number,
  out: THREE.Color,
  world: AnimeWorld3DSpec,
): THREE.Color {
  const dist = Math.hypot(x, z);
  _cA.set(world.groundPrimary);
  _cB.set(world.groundSecondary);
  _cPath.set(world.pathColor);
  _cHigh.set(world.groundHigh);

  out.copy(_cA);
  const n = Math.sin(x * 0.025 + world.index) * Math.cos(z * 0.023 - world.index * 0.5) * 0.5 + 0.5;
  out.lerp(_cB, n * 0.52);

  // Subtle geometric grid pulse on cyber/digital/urban worlds
  if (world.id === 'digital_core' || world.id === 'shibuya_night' || world.id === 'morioka_ward') {
    const gx = Math.abs(Math.sin(x * 0.16));
    const gz = Math.abs(Math.sin(z * 0.16));
    if (gx > 0.98 || gz > 0.98) out.lerp(_cPath, 0.45);
  }

  // Winding pilgrim roads from central crossroads to all 5 friend shrines
  const onPath = FRIEND_SPECS.some((fr) => {
    const len2 = fr.x * fr.x + fr.z * fr.z || 1;
    const t = THREE.MathUtils.clamp((x * fr.x + z * fr.z) / len2, 0, 1);
    const px = fr.x * t + Math.sin(t * Math.PI * 2) * 24;
    const pz = fr.z * t + Math.cos(t * Math.PI * 2) * 14;
    return Math.hypot(x - px, z - pz) < 12.5;
  });
  const onCentralRing = Math.abs(dist - 46) < 6.5 || (Math.abs(x) < 10 && z > -105 && z < 80);
  if ((onPath || onCentralRing) && h > WATER_LEVEL + 0.6) {
    out.lerp(_cPath, 0.72);
  }

  // Shoreline tint when world has water
  if (world.hasWater && h < WATER_LEVEL + 3.2) {
    out.lerp(_cShore, THREE.MathUtils.clamp((WATER_LEVEL + 3.2 - h) / 6.0, 0, 0.78));
  }

  // Mountain cliffs rock strata & snow caps
  if (h > 19 || dist > WORLD_RADIUS - 70) {
    const rockT = THREE.MathUtils.clamp((h - 16) / 26, 0, 1);
    out.lerp(_cHigh, rockT * 0.9);
    if (h > 54) {
      out.lerp(_cSnow, THREE.MathUtils.clamp((h - 54) / 30, 0, 0.68));
    }
  }

  return out;
}

export function createGrassGrainTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ececec';
  ctx.fillRect(0, 0, 512, 512);

  // Soft macro organic earth/moss patches
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 44;
    const v = 210 + Math.floor(Math.random() * 42);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.32)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine directional grass & soil micro-strokes
  for (let i = 0; i < 9500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 178 + Math.floor(Math.random() * 76);
    ctx.fillStyle = `rgba(${v},${v},${v},0.72)`;
    ctx.fillRect(x, y, 1.5, 3 + Math.random() * 5);
  }

  // Subtle dark pebble/root speckles for photographic micro-contrast
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 2.2;
    ctx.fillStyle = `rgba(110,110,110,${0.18 + Math.random() * 0.25})`;
    ctx.fillRect(x, y, s, s);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(96, 96);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createBumpGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  // Broad terrain ridges
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 28;
    const v = 70 + Math.floor(Math.random() * 115);
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, `rgba(${v},${v},${v},0.45)`);
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp soil & pebble height bumps
  for (let i = 0; i < 8200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 45 + Math.floor(Math.random() * 175);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2 + Math.random() * 2.5, 2 + Math.random() * 2.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(96, 96);
  return tex;
}

export function createBrushedSteelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d4d8de';
  ctx.fillRect(0, 0, 512, 512);

  // Forged brushed steel & subtle Damascus wave sheen
  for (let y = 0; y < 512; y++) {
    const shade = 178 + Math.floor(Math.sin(y * 0.42) * 18 + Math.cos(y * 0.14) * 12 + Math.random() * 26);
    ctx.fillStyle = `rgb(${shade},${shade},${Math.min(255, shade + 4)})`;
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    const yBase = (i / 24) * 512;
    for (let x = 0; x <= 512; x += 16) {
      const yy = yBase + Math.sin(x * 0.03 + i * 0.9) * 8;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterRippleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d4f1ff';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 10 + Math.random() * 34;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 + Math.random() * 0.26})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  grad.addColorStop(0.32, 'rgba(255, 244, 196, 0.58)');
  grad.addColorStop(1, 'rgba(255, 244, 196, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
