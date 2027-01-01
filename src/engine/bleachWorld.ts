import * as THREE from 'three';
import { AnimeWorld3DSpec, BleachRegionId, FriendSpec } from '../types/bleach';

// Colossal 100× expanded open world (88 km across: WORLD_RADIUS = 44,000m, ~10× area of 14km!)
// Outer snow-capped mountain ranges sweep dramatically all the way to r = 56,000m+.
export const WORLD_RADIUS = 44000;
export const TERRAIN_SIZE = 104000;
export const WATER_LEVEL = -3.8;

// 5 Friend Shrines spread across distant provinces of the colossal 10× open world
export const FRIEND_SPECS: FriendSpec[] = [
  {
    id: 'rukia',
    name: 'Rukia Kuchiki',
    role: 'Soul Reaper',
    regionId: 'seireitei_shrine',
    regionName: 'Northern Shrine',
    x: 0,
    z: -980,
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
    x: 1020,
    z: -275,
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
    x: -1120,
    z: -180,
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
    x: 920,
    z: 960,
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
    x: -1020,
    z: 1080,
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

export type WorldTerrainArchetype =
  | 'terraces'
  | 'dunes'
  | 'canyons'
  | 'archipelago'
  | 'urban_grid'
  | 'caldera'
  | 'peaks'
  | 'plains';

export interface WorldWaterBasin {
  x: number;
  z: number;
  radius: number;
  depth: number;
  hasBridge: boolean;
  bridgeRot: number;
  name: string;
}

export interface WorldGrandRiver {
  name: string;
  centerZ: number;
  ampZ: number;
  freq: number;
  phase: number;
  ampZ2: number;
  freq2: number;
  halfWidth: number;
  depth: number;
}

export interface WorldLayout3D {
  archetype: WorldTerrainArchetype;
  roadStyle: 'winding' | 'boulevard' | 'ring';
  formation: 'avenue_city' | 'sacred_avenue' | 'ring_fortress' | 'twin_gates' | 'cluster_spires' | 'ruined_arc';
  floraStyle: 'pine' | 'lush' | 'palm' | 'crystal' | 'cyber' | 'dead' | 'bamboo';
  rockStyle: 'boulder' | 'mesa' | 'shard' | 'basalt';
  friendPositions: FriendSpec[];
  waterBasins: WorldWaterBasin[];
  grandRiver: WorldGrandRiver;
  mainMonumentPos: [number, number];
  landmarkSpots: [number, number, number][];
}

export function grandRiverCenterZAt(x: number, river: WorldGrandRiver): number {
  return (
    river.centerZ +
    Math.sin(x * river.freq + river.phase) * river.ampZ +
    Math.cos(x * river.freq2 - river.phase * 0.65) * river.ampZ2
  );
}

export function grandRiverSlopeAt(x: number, river: WorldGrandRiver): number {
  return (
    river.freq * river.ampZ * Math.cos(x * river.freq + river.phase) -
    river.freq2 * river.ampZ2 * Math.sin(x * river.freq2 - river.phase * 0.65)
  );
}

export function isInGrandRiverBand(x: number, z: number, river: WorldGrandRiver, margin = 0): boolean {
  const cz = grandRiverCenterZAt(x, river);
  const invNorm = Math.hypot(1, grandRiverSlopeAt(x, river));
  return Math.abs(z - cz) / invNorm < river.halfWidth + margin;
}

function seededRand(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickTerrainArchetype(world: AnimeWorld3DSpec): WorldTerrainArchetype {
  const id = world.id;
  if (id === 'cairo_dunes' || id === 'hueco_mundo' || id === 'sunagakure' || id === 'arabasta' || world.weather === 'sand') {
    return 'dunes';
  }
  if (world.landmark === 'skyscraper' || id === 'digital_core' || id === 'shibuya_night' || id === 'ua_academy' || id === 'z_city_ruins' || id === 'morioka_ward') {
    return 'urban_grid';
  }
  if (world.landmark === 'pyramid' || world.landmark === 'colosseum' || id === 'west_canyon' || id === 'wall_rose' || id === 'amestris') {
    return 'canyons';
  }
  if (world.hasWater && (id === 'grand_line' || id === 'whale_island' || id === 'water_seven' || id === 'hidden_mist' || world.index % 7 === 3)) {
    return 'archipelago';
  }
  if (world.weather === 'embers' || world.weather === 'ash' || world.landmark === 'bone_arch' || world.landmark === 'obelisk') {
    return world.index % 2 === 0 ? 'caldera' : 'canyons';
  }
  if (world.landmark === 'crystal' || world.weather === 'snow' || world.index % 5 === 4) {
    return 'peaks';
  }
  if (world.landmark === 'pagoda' || world.landmark === 'torii' || world.landmark === 'dojo') {
    return world.index % 3 === 0 ? 'terraces' : 'plains';
  }
  const list: WorldTerrainArchetype[] = ['plains', 'terraces', 'peaks', 'canyons', 'archipelago', 'caldera', 'dunes'];
  return list[world.index % list.length];
}

function pickFloraStyle(world: AnimeWorld3DSpec, arch: WorldTerrainArchetype): WorldLayout3D['floraStyle'] {
  if (arch === 'dunes') return 'palm';
  if (world.landmark === 'crystal' || world.id === 'digital_core') return 'crystal';
  if (arch === 'urban_grid') return 'cyber';
  if (arch === 'caldera' || world.weather === 'ash' || world.landmark === 'bone_arch') return 'dead';
  if (world.landmark === 'torii' || world.id === 'wisteria_woods' || world.id === 'seireitei' || world.id === 'hidden_leaf') {
    return world.index % 2 === 0 ? 'lush' : 'bamboo';
  }
  if (world.weather === 'snow' || arch === 'peaks') return 'pine';
  return world.index % 3 === 0 ? 'lush' : world.index % 3 === 1 ? 'pine' : 'bamboo';
}

function pickRockStyle(world: AnimeWorld3DSpec, arch: WorldTerrainArchetype): WorldLayout3D['rockStyle'] {
  if (world.landmark === 'crystal' || arch === 'peaks') return 'shard';
  if (arch === 'dunes' || arch === 'canyons') return 'mesa';
  if (arch === 'caldera' || arch === 'urban_grid') return 'basalt';
  return 'boulder';
}

export function buildWorldLayout3D(world: AnimeWorld3DSpec): WorldLayout3D {
  const rand = seededRand(world.index * 9176 + 1337);
  const archetype = pickTerrainArchetype(world);
  const floraStyle = pickFloraStyle(world, archetype);
  const rockStyle = pickRockStyle(world, archetype);

  const formations: WorldLayout3D['formation'][] = [
    'sacred_avenue',
    'ring_fortress',
    'twin_gates',
    'cluster_spires',
    'ruined_arc',
    'avenue_city',
  ];
  const formation: WorldLayout3D['formation'] =
    archetype === 'urban_grid'
      ? 'avenue_city'
      : world.landmark === 'crystal'
        ? 'cluster_spires'
        : world.landmark === 'colosseum'
          ? 'ring_fortress'
          : archetype === 'canyons'
            ? 'twin_gates'
            : world.landmark === 'pagoda' || world.landmark === 'torii'
              ? 'sacred_avenue'
              : formations[world.index % formations.length];

  const roadStyle: WorldLayout3D['roadStyle'] =
    archetype === 'urban_grid' || formation === 'sacred_avenue'
      ? 'boulevard'
      : formation === 'ring_fortress' || archetype === 'caldera'
        ? 'ring'
        : 'winding';

  // Grand Sweeping River running East–West between Crossroads and the Northern realms (bridge-free: swim or ride horse across!)
  const riverNames = [
    'Grand Karakura River',
    'Sanzu Spirit River',
    'Seireitei Rapid',
    'Hueco Canyon River',
    'Wisteria Current',
    'Celestial Divide River',
    'Dragonvein Torrent',
    'Silverhorizon River',
  ];
  const grandRiver: WorldGrandRiver = {
    name: riverNames[world.index % riverNames.length],
    centerZ: -435,
    ampZ: 82 + (world.index % 3) * 14,
    freq: 0.0019,
    phase: world.index === 0 ? 0.55 : world.index * 0.91,
    ampZ2: 34,
    freq2: 0.0044,
    halfWidth: 52 + (world.index % 3) * 6,
    depth: 17.5,
  };

  // Unique friend shrine constellation scaled for the colossal 10× expanded open world!
  const rotBase = world.index === 0 ? 0 : (world.index * 1.18 + rand() * 0.45) % (Math.PI * 2);
  const baseAngles = [-Math.PI / 2, -0.22, Math.PI - 0.16, 0.78, Math.PI - 0.8];
  const pattern = world.index % 4;
  const friendPositions: FriendSpec[] = FRIEND_SPECS.map((base, idx) => {
    if (world.index === 0) {
      return { ...base };
    }
    let ang = baseAngles[idx] + rotBase;
    let rad = 980 + (idx === 4 ? 380 : 0);
    if (pattern === 1) {
      ang = rotBase - 1.1 + idx * 0.56;
      rad = 940 + (idx % 2) * 340 + rand() * 190;
    } else if (pattern === 2) {
      ang = rotBase + (idx / 5) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      rad = 1040 + (idx === 4 ? 420 : rand() * 380);
    } else if (pattern === 3) {
      const flankAngles = [-0.55, 0.55, Math.PI - 0.55, Math.PI + 0.55, 0];
      ang = rotBase + flankAngles[idx];
      rad = idx === 4 ? 1560 : 940 + rand() * 280;
    } else {
      rad = 950 + rand() * 410 + (idx === 4 ? 260 : 0);
    }
    const fx = Math.round(Math.cos(ang) * rad);
    let fz = Math.round(Math.sin(ang) * rad);
    const rcz = grandRiverCenterZAt(fx, grandRiver);
    if (Math.abs(fz - rcz) < grandRiver.halfWidth + 145) {
      fz = Math.round(rcz + (fz >= rcz ? 1 : -1) * (grandRiver.halfWidth + 160));
    }
    return {
      ...base,
      x: fx,
      z: fz,
    };
  });

  // Dynamic sprawling named lakes & oases across ALL 40 worlds (always includes a scenic lake near Crossroads!)
  const lakeNames = [
    'Mirror Soul Lake',
    'Shattered Pier Basin',
    'Moonveil Waters',
    'Crescent Reed Lagoon',
    'Lantern Mist Cove',
    'Azure Horizon Lake',
    'Lotus Crossing Waters',
    'Whispering Springs',
    'Emerald Mirror Bay',
    'Sunlit Shrine Tarn',
    'Obsidian Echo Lake',
    'Jade Valley Basin',
    'Dragon Scale Lagoon',
    'Silver Mist Waters',
  ];
  const pickLakeName = (i: number) => lakeNames[(i + world.index * 3) % lakeNames.length];
  const waterBasins: WorldWaterBasin[] = [];
  if (world.index === 0) {
    waterBasins.push({ x: 255, z: 120, radius: 135, depth: 15.5, hasBridge: true, bridgeRot: -0.35, name: 'Mirror Soul Lake' });
    waterBasins.push({ x: 680, z: 160, radius: 245, depth: 18.0, hasBridge: true, bridgeRot: -0.35, name: 'Lantern Mist Cove' });
    waterBasins.push({ x: -880, z: -860, radius: 195, depth: 16.5, hasBridge: true, bridgeRot: 0.72, name: 'Shattered Pier Basin' });
    waterBasins.push({ x: 1380, z: -980, radius: 260, depth: 17.5, hasBridge: true, bridgeRot: 0.25, name: 'Moonveil Waters' });
    waterBasins.push({ x: -1460, z: 1120, radius: 235, depth: 16.0, hasBridge: true, bridgeRot: -0.64, name: 'Crescent Reed Lagoon' });
    waterBasins.push({ x: 460, z: 1640, radius: 225, depth: 15.5, hasBridge: true, bridgeRot: 1.1, name: 'Lotus Crossing Waters' });
    waterBasins.push({ x: -390, z: 740, radius: 185, depth: 15.0, hasBridge: true, bridgeRot: 0.48, name: 'Whispering Springs' });
    waterBasins.push({ x: 3400, z: 2200, radius: 340, depth: 19.0, hasBridge: true, bridgeRot: -0.25, name: 'Emerald Mirror Bay' });
    waterBasins.push({ x: -3800, z: -2600, radius: 310, depth: 18.5, hasBridge: true, bridgeRot: 0.85, name: 'Sunlit Shrine Tarn' });
    waterBasins.push({ x: 5800, z: -3600, radius: 380, depth: 20.0, hasBridge: true, bridgeRot: 0.12, name: 'Obsidian Echo Lake' });
    waterBasins.push({ x: -6200, z: 4200, radius: 360, depth: 19.5, hasBridge: true, bridgeRot: -0.55, name: 'Jade Valley Basin' });
    waterBasins.push({ x: 1200, z: -6400, radius: 350, depth: 19.0, hasBridge: true, bridgeRot: 1.25, name: 'Dragon Scale Lagoon' });
    waterBasins.push({ x: -1800, z: 7200, radius: 330, depth: 18.5, hasBridge: true, bridgeRot: -0.9, name: 'Silver Mist Waters' });
  } else {
    // Immediate Crossroads scenic lake so travelers always encounter water early!
    const nearAng = rotBase + 0.65;
    const nearDist = 265 + (world.index % 3) * 28;
    const nRad = 130 + (world.index % 4) * 14;
    const nx = Math.round(Math.cos(nearAng) * nearDist);
    let nz = Math.round(Math.sin(nearAng) * nearDist);
    if (isInGrandRiverBand(nx, nz, grandRiver, nRad + 45)) {
      nz = Math.round(grandRiverCenterZAt(nx, grandRiver) + grandRiver.halfWidth + nRad + 70);
    }
    waterBasins.push({
      x: nx,
      z: nz,
      radius: nRad,
      depth: 15.2,
      hasBridge: true,
      bridgeRot: nearAng + Math.PI * 0.5,
      name: pickLakeName(0),
    });

    const basinCount = archetype === 'archipelago' ? 13 : !world.hasWater ? 8 : archetype === 'caldera' ? 10 : 10 + (world.index % 4);
    for (let i = 1; i <= basinCount; i++) {
      let bx = 0;
      let bz = 0;
      const br =
        archetype === 'archipelago'
          ? 260 + rand() * 160
          : i <= 2
            ? 220 + rand() * 110
            : 190 + rand() * 145;
      for (let tries = 0; tries < 42; tries++) {
        const ba = rand() * Math.PI * 2;
        const bDist = i <= 4 ? 540 + rand() * 1950 : 2100 + rand() * 7200;
        bx = Math.round(Math.cos(ba) * bDist);
        bz = Math.round(Math.sin(ba) * bDist);
        const nearSpawn = Math.hypot(bx, bz - 18) < br + 190;
        const nearFriend = friendPositions.some((f) => Math.hypot(bx - f.x, bz - f.z) < br + 130);
        const nearBasin = waterBasins.some((wb) => Math.hypot(bx - wb.x, bz - wb.z) < br + wb.radius + 140);
        const nearRiver = isInGrandRiverBand(bx, bz, grandRiver, br + 80);
        if (!nearSpawn && !nearFriend && !nearBasin && !nearRiver) break;
      }
      waterBasins.push({
        x: bx,
        z: bz,
        radius: br,
        depth: 15 + rand() * 7.5,
        hasBridge: true,
        bridgeRot: rand() * Math.PI,
        name: pickLakeName(i),
      });
    }
  }

  // Main monument rises heroically beyond the Northern/first friend shrine
  const lead = friendPositions[0];
  const leadAng = Math.atan2(lead.z, lead.x);
  const mainMonumentPos: [number, number] = [
    Math.round(Math.cos(leadAng) * (Math.hypot(lead.x, lead.z) + 165)),
    Math.round(Math.sin(leadAng) * (Math.hypot(lead.x, lead.z) + 165)),
  ];

  // Expansive landmark formations spanning inner avenues and distant 10× horizons
  const landmarkSpots: [number, number, number][] = [];
  if (formation === 'avenue_city') {
    const dirX = Math.cos(leadAng);
    const dirZ = Math.sin(leadAng);
    const perpX = -dirZ;
    const perpZ = dirX;
    for (let row = 0; row < 6; row++) {
      const dist = 240 + row * 210;
      for (const side of [-1, 1]) {
        const lat = 140 + (row % 2) * 55 + rand() * 85;
        landmarkSpots.push([
          Math.round(dirX * dist + perpX * side * lat),
          Math.round(dirZ * dist + perpZ * side * lat),
          1.15 + rand() * 0.75,
        ]);
      }
    }
  } else if (formation === 'ring_fortress') {
    for (let i = 0; i < 12; i++) {
      const a = rotBase + (i / 12) * Math.PI * 2;
      const r = 680 + (i % 2) * 260;
      landmarkSpots.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 1.2 + rand() * 0.45]);
    }
  } else if (formation === 'twin_gates') {
    for (let i = 0; i < 4; i++) {
      const a = rotBase + (i < 2 ? 0.35 : Math.PI - 0.35) + (i % 2 ? 0.25 : -0.25);
      landmarkSpots.push([Math.round(Math.cos(a) * 440), Math.round(Math.sin(a) * 440), 1.2 + rand() * 0.35]);
      landmarkSpots.push([Math.round(Math.cos(a) * 920), Math.round(Math.sin(a) * 920), 1.45 + rand() * 0.45]);
      landmarkSpots.push([Math.round(Math.cos(a) * 1480), Math.round(Math.sin(a) * 1480), 1.6 + rand() * 0.5]);
    }
  } else if (formation === 'ruined_arc') {
    for (let i = 0; i < 12; i++) {
      const a = rotBase - 1.4 + (i / 11) * 2.8;
      const r = 640 + Math.sin(i * 1.4) * 280;
      landmarkSpots.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 1.15 + rand() * 0.55]);
    }
  } else if (formation === 'cluster_spires') {
    const centers: [number, number][] = [
      [Math.cos(rotBase + 0.9) * 680, Math.sin(rotBase + 0.9) * 680],
      [Math.cos(rotBase - 1.8) * 860, Math.sin(rotBase - 1.8) * 860],
      [Math.cos(rotBase + 2.4) * 1240, Math.sin(rotBase + 2.4) * 1240],
    ];
    for (const [cx, cz] of centers) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + rand() * 0.8;
        const cr = 65 + rand() * 115;
        landmarkSpots.push([Math.round(cx + Math.cos(a) * cr), Math.round(cz + Math.sin(a) * cr), 1.1 + rand() * 0.7]);
      }
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = rotBase + (i / 12) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const r = 460 + rand() * 980;
      landmarkSpots.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 1.15 + rand() * 0.5]);
    }
  }

  return {
    archetype,
    roadStyle,
    formation,
    floraStyle,
    rockStyle,
    friendPositions,
    waterBasins,
    grandRiver,
    mainMonumentPos,
    landmarkSpots,
  };
}

let _activeTerrainAmp = 1.0;
let _activeWorldSeed = 0;
let _activeLayout: WorldLayout3D | null = null;

export function getActiveWorldLayout3D(): WorldLayout3D {
  if (!_activeLayout) {
    _activeLayout = {
      archetype: 'plains',
      roadStyle: 'winding',
      formation: 'sacred_avenue',
      floraStyle: 'pine',
      rockStyle: 'boulder',
      friendPositions: FRIEND_SPECS,
      waterBasins: [{ x: 255, z: 120, radius: 135, depth: 15.5, hasBridge: true, bridgeRot: -0.35, name: 'Mirror Soul Lake' }],
      grandRiver: {
        name: 'Grand Karakura River',
        centerZ: -435,
        ampZ: 82,
        freq: 0.0019,
        phase: 0.55,
        ampZ2: 34,
        freq2: 0.0044,
        halfWidth: 52,
        depth: 17.5,
      },
      mainMonumentPos: [0, -1145],
      landmarkSpots: [
        [-485, -340, 1.2],
        [485, -420, 1.25],
        [785, 390, 1.35],
        [-840, 265, 1.3],
        [345, 860, 1.35],
        [-280, -960, 1.45],
        [980, -640, 1.4],
        [-1020, -760, 1.5],
      ],
    };
  }
  return _activeLayout;
}

export function getActiveFriendSpecs(): FriendSpec[] {
  return getActiveWorldLayout3D().friendPositions;
}

export function configureTerrainForWorld(world: AnimeWorld3DSpec): WorldLayout3D {
  _activeTerrainAmp = world.terrainAmp;
  _activeWorldSeed = world.index * 1.37;
  _activeLayout = buildWorldLayout3D(world);
  return _activeLayout;
}

/**
 * Vast continuous terrain heightfield with 8 distinct geological archetypes per world.
 * Gently flattened around spawn, portal, and the active world's friend shrine plateaus.
 */
export function terrainHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const s = _activeWorldSeed;
  const amp = _activeTerrainAmp;
  const layout = getActiveWorldLayout3D();
  const arch = layout.archetype;

  let h = 0;
  if (arch === 'dunes') {
    const ca = Math.cos(s * 0.4);
    const sa = Math.sin(s * 0.4);
    const u = x * ca - z * sa;
    const v = x * sa + z * ca;
    const ridge = Math.abs(Math.sin(u * 0.0085 + Math.sin(v * 0.004) * 1.4));
    h = ((1 - ridge) * 24.0 - 4.0 + Math.sin(v * 0.007 + s) * 6.5) * amp;
  } else if (arch === 'canyons') {
    const raw =
      Math.sin(x * 0.0055 + s) * Math.cos(z * 0.0055 - s * 0.5) +
      Math.cos((x - z) * 0.0032 + s * 0.3) * 0.55;
    const terrace = Math.tanh(raw * 3.1) * 24.0;
    h = (terrace + Math.sin(x * 0.018 + z * 0.015) * 1.8) * amp;
  } else if (arch === 'terraces') {
    const base =
      Math.sin(x * 0.0048 + s) * Math.cos(z * 0.0048 - s) * 16.0 +
      Math.max(0, (dist - 280) / 960) * 28.0;
    h = (Math.round(base / 5.5) * 5.5 * 0.72 + base * 0.28) * amp;
  } else if (arch === 'archipelago') {
    const wave =
      Math.sin(x * 0.0055 + s) * Math.cos(z * 0.0055 - s * 0.7) * 22.0 +
      Math.sin((x + z) * 0.009 - s) * 8.0;
    h = (wave + 3.0) * amp;
  } else if (arch === 'urban_grid') {
    const blockX = Math.floor((x + 60) / 132);
    const blockZ = Math.floor((z + 60) / 132);
    const elev = Math.sin(blockX * 1.7 + blockZ * 2.3 + s) * 4.5;
    const inRoadX = Math.abs((((x + 60) % 132) + 132) % 132 - 66) > 46;
    const inRoadZ = Math.abs((((z + 60) % 132) + 132) % 132 - 66) > 46;
    h = inRoadX || inRoadZ ? 0.5 : Math.max(0.5, 2.5 + elev * 0.65);
  } else if (arch === 'caldera') {
    const rim = Math.exp(-Math.pow((dist - 880) / 260, 2)) * 46.0;
    const inner = Math.sin(x * 0.01 + s) * Math.cos(z * 0.01 - s) * 8.5;
    h = (rim + inner - 2.0) * amp;
  } else if (arch === 'peaks') {
    const n1 = 1 - Math.abs(Math.sin(x * 0.0068 + s));
    const n2 = 1 - Math.abs(Math.cos(z * 0.0068 - s * 0.6));
    const spike = Math.pow(n1 * n2, 1.35) * 46.0 - 4.0;
    h = (spike + Math.sin(x * 0.014 + z * 0.012) * 4.2) * amp;
  } else {
    h =
      (Math.sin(x * 0.0052 + s) * Math.cos(z * 0.0054 - s * 0.6) * 19.5 +
        Math.sin(x * 0.014 + 1.1 + s * 0.4) * Math.sin(z * 0.013 - 0.7) * 7.2 +
        Math.cos((x + z) * 0.0036 - s * 0.3) * 10.5) *
      amp;
  }

  // Carve dynamic per-world water basins (guaranteed submerged below WATER_LEVEL so lakes always allow full swimming)
  for (const basin of layout.waterBasins) {
    const bd = Math.hypot(x - basin.x, z - basin.z);
    if (bd < basin.radius + 16) {
      const t = 1 - bd / (basin.radius + 16);
      h = Math.min(h, WATER_LEVEL + 1.8) - t * t * basin.depth;
    }
  }

  // Smooth central arena plateau for spawn, hero NPC, and Senkaimon gate
  const spawnFlat = Math.min(1, Math.max(0, (dist - 48) / 86));
  h *= 0.14 + 0.86 * spawnFlat;

  // Flatten active world's friend shrine plateaus
  const shrineElev = arch === 'peaks' ? 14.5 : arch === 'terraces' ? 11.5 : arch === 'urban_grid' ? 2.2 : 6.5;
  const plateaus: [number, number, number, number][] = layout.friendPositions.map((fr, idx) => [
    fr.x,
    fr.z,
    idx === 4 ? 115 : 92,
    idx === 4 ? shrineElev + 6.5 : shrineElev + (idx % 3) * 3.5,
  ]);
  plateaus.push([0, -108, 52, 2.0], [0, 62, 38, 1.5]);

  for (const [px, pz, rad, targetH] of plateaus) {
    const d = Math.hypot(x - px, z - pz);
    if (d < rad) {
      const t = 1 - d / rad;
      h = THREE.MathUtils.lerp(h, targetH, t * t);
    }
  }

  // Authentic Ridged Multifractal Mountain Ranges encircling the colossal 10× valleys & outer horizon!
  const ridgedWave = (ux: number, uz: number, freq: number, phase: number) => {
    const r = Math.sin(ux * freq + phase) * Math.cos(uz * freq * 0.92 - phase * 0.7);
    const v = 1.0 - Math.abs(r);
    return v * v;
  };
  if (dist > 2600) {
    // Sweeping midground foothill massifs & rocky spurs across outer 10× valleys
    const footT = Math.min(1, (dist - 2600) / 3600);
    const footRidge =
      ridgedWave(x, z, 0.00072, s * 0.9) * 0.62 +
      ridgedWave(x + z * 0.6, z - x * 0.4, 0.00175, s * 1.4) * 0.38;
    h += footT * footT * Math.pow(footRidge, 1.32) * 290.0 * (0.65 + 0.35 * amp);
  }
  if (dist > WORLD_RADIUS - 1650) {
    const ringT = Math.max(0, (dist - (WORLD_RADIUS - 1650)) / 1750);
    const angle = Math.atan2(z, x);
    // Multi-octave ridged multifractal Himalayan alpine skyline soaring 650m–1,850m into the clouds!
    const r1 = ridgedWave(x, z, 0.00034, s * 0.5);
    const r2 = ridgedWave(x * 0.85 - z * 0.52, x * 0.52 + z * 0.85, 0.00078, s * 1.7 + 1.2);
    const r3 = ridgedWave(x * 0.7 + z * 0.7, -x * 0.7 + z * 0.7, 0.0018, s * 2.3 + 2.4);
    const jagged = 0.54 * r1 + 0.31 * r2 + 0.15 * r3;
    const peakEnvelope =
      0.74 +
      0.42 * Math.sin(angle * 9.0 + s * 1.1) +
      0.24 * Math.cos(angle * 19.0 - s * 0.8);
    const baseClimb = Math.min(ringT, 2.5);
    const colossalPeak = Math.min(ringT * ringT, 3.8) * (460.0 * jagged + 210.0) * peakEnvelope;
    // Secondary distant outer sierra range far beyond the inner wall for layered 28 km depth
    const outerBand =
      dist > WORLD_RADIUS + 4600
        ? Math.min(1, (dist - (WORLD_RADIUS + 4600)) / 3800) * (620.0 * (r1 * 0.65 + r2 * 0.35) + 290.0)
        : 0;
    h += baseClimb * 135.0 + colossalPeak + outerBand;
  }

  // Carve the continuous Grand River valley & deep channel after hills so it stays submerged at WATER_LEVEL across the entire continent!
  const river = layout.grandRiver;
  if (Math.abs(x) < WORLD_RADIUS - 200) {
    const rSlope = grandRiverSlopeAt(x, river);
    const rDist = Math.abs(z - grandRiverCenterZAt(x, river)) / Math.hypot(1, rSlope);
    const gorgeSpan = river.halfWidth + 125;
    if (rDist < gorgeSpan) {
      const bankMix = 1 - rDist / gorgeSpan;
      const smoothBank = bankMix * bankMix * (3 - 2 * bankMix);
      h = THREE.MathUtils.lerp(h, Math.min(h, 4.2), smoothBank);
    }
    if (rDist < river.halfWidth + 18) {
      const ct = 1 - rDist / (river.halfWidth + 18);
      h = Math.min(h, -0.4) - ct * ct * river.depth;
    }
  }

  return h;
}

/**
 * Generates a hollow square Geometry Clipmap ring mesh centered at origin.
 * When innerSize <= 0, generates a solid high-detail inner patch.
 */
export function buildClipmapRingGeometry(
  outerSize: number,
  innerSize: number,
  segs: number,
): THREE.BufferGeometry {
  const halfOuter = outerSize * 0.5;
  const halfInner = innerSize * 0.5;
  const step = outerSize / segs;
  const vertsPerSide = segs + 1;

  const positions = new Float32Array(vertsPerSide * vertsPerSide * 3);
  const uvs = new Float32Array(vertsPerSide * vertsPerSide * 2);
  const colors = new Float32Array(vertsPerSide * vertsPerSide * 3);

  for (let iz = 0; iz <= segs; iz++) {
    for (let ix = 0; ix <= segs; ix++) {
      const idx = iz * vertsPerSide + ix;
      const vx = -halfOuter + ix * step;
      const vz = -halfOuter + iz * step;
      positions[idx * 3] = vx;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = vz;
      uvs[idx * 2] = vx * 0.028;
      uvs[idx * 2 + 1] = vz * 0.028;
      colors[idx * 3] = 1;
      colors[idx * 3 + 1] = 1;
      colors[idx * 3 + 2] = 1;
    }
  }

  const indices: number[] = [];
  for (let iz = 0; iz < segs; iz++) {
    for (let ix = 0; ix < segs; ix++) {
      if (halfInner > 0) {
        const cx = -halfOuter + (ix + 0.5) * step;
        const cz = -halfOuter + (iz + 0.5) * step;
        if (Math.abs(cx) < halfInner - step * 0.35 && Math.abs(cz) < halfInner - step * 0.35) {
          continue;
        }
      }
      const a = iz * vertsPerSide + ix;
      const b = a + 1;
      const c = (iz + 1) * vertsPerSide + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

export function getRegionAt(
  x: number,
  z: number,
  world?: AnimeWorld3DSpec,
): { id: BleachRegionId; name: string } {
  const prefix = world ? `${world.name} · ` : '';
  if (Math.hypot(x, z) < 165) return { id: 'crossroads', name: `${prefix}Central Plaza` };
  const activeFriends = getActiveFriendSpecs();
  let nearest: FriendSpec | null = null;
  let bestD = 260;
  for (const fr of activeFriends) {
    const d = Math.hypot(x - fr.x, z - fr.z);
    if (d < bestD) {
      bestD = d;
      nearest = fr;
    }
  }
  if (nearest) return { id: nearest.regionId, name: `${prefix}${nearest.regionName}` };
  return { id: 'world_frontier', name: `${prefix}Outer Wilds` };
}

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _cPath = new THREE.Color();
const _cHigh = new THREE.Color();
const _cShore = new THREE.Color('#cbb690');
const _cSnow = new THREE.Color('#e2e8f0');

/**
 * Rich biome vertex coloring driven by the active AnimeWorld3DSpec & its unique layout.
 */
export function terrainColorAt(
  x: number,
  z: number,
  h: number,
  out: THREE.Color,
  world: AnimeWorld3DSpec,
): THREE.Color {
  const dist = Math.hypot(x, z);
  const layout = getActiveWorldLayout3D();
  _cA.set(world.groundPrimary);
  _cB.set(world.groundSecondary);
  _cPath.set(world.pathColor);
  _cHigh.set(world.groundHigh);

  out.copy(_cA);
  const n = Math.sin(x * 0.015 + world.index) * Math.cos(z * 0.014 - world.index * 0.5) * 0.5 + 0.5;
  out.lerp(_cB, n * 0.52);

  if (layout.archetype === 'urban_grid') {
    const gx = Math.abs(Math.sin(x * 0.045));
    const gz = Math.abs(Math.sin(z * 0.045));
    if (gx > 0.965 || gz > 0.965) out.lerp(_cPath, 0.72);
    if (world.id === 'digital_core' || world.id === 'shibuya_night') {
      const fineX = Math.abs(Math.sin(x * 0.16));
      const fineZ = Math.abs(Math.sin(z * 0.16));
      if (fineX > 0.985 || fineZ > 0.985) out.lerp(_cHigh, 0.45);
    }
  } else if (layout.archetype === 'dunes') {
    const ripple = Math.sin(x * 0.06 + z * 0.04 + world.index) * 0.5 + 0.5;
    out.lerp(_cPath, ripple * 0.26);
  } else if (layout.archetype === 'canyons') {
    const strata = Math.sin(h * 0.65) * 0.5 + 0.5;
    out.lerp(_cHigh, strata * 0.34);
  }

  // Broad highways connecting central plaza to the active world's distant friend shrines
  const onPath = layout.friendPositions.some((fr) => {
    const len2 = fr.x * fr.x + fr.z * fr.z || 1;
    const t = THREE.MathUtils.clamp((x * fr.x + z * fr.z) / len2, 0, 1);
    const sway = layout.roadStyle === 'boulevard' ? 0 : Math.sin(t * Math.PI * 3) * 48;
    const swayZ = layout.roadStyle === 'boulevard' ? 0 : Math.cos(t * Math.PI * 3) * 28;
    const px = fr.x * t + sway;
    const pz = fr.z * t + swayZ;
    return Math.hypot(x - px, z - pz) < (layout.roadStyle === 'boulevard' ? 18 : 15);
  });
  const onRingRoad = layout.roadStyle === 'ring' && Math.abs(dist - 620) < 16;
  const onCentralRing = Math.abs(dist - 54) < 7.5 || (Math.abs(x) < 11 && z > -135 && z < 85);
  if ((onPath || onRingRoad || onCentralRing) && h > WATER_LEVEL + 0.6) {
    out.lerp(_cPath, 0.72);
  }

  if ((layout.waterBasins.length > 0 || Boolean(layout.grandRiver)) && h < WATER_LEVEL + 4.2) {
    out.lerp(_cShore, THREE.MathUtils.clamp((WATER_LEVEL + 4.2 - h) / 6.8, 0, 0.82));
  }

  // Dramatic Alpine Mountain Rock Strata, Scree Foothills & Crisp Snowcaps across 10× mountains!
  if (h > 36 || dist > WORLD_RADIUS - 1200) {
    const rockT = THREE.MathUtils.clamp((h - 32) / 68, 0, 1);
    out.lerp(_cHigh, rockT * 0.92);
    if (h > 175) {
      out.lerp(_cSnow, THREE.MathUtils.clamp((h - 175) / 145, 0, 0.9));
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
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const TAU = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const py = (y / size) * TAU;
    for (let x = 0; x < size; x++) {
      const px = (x / size) * TAU;

      // R: Seamless sharp cellular underwater light caustics web (multiple prime integer harmonics)
      const cA = Math.sin(3 * px + 2 * py + Math.cos(2 * px - 3 * py) * 0.85);
      const cB = Math.cos(4 * px - 3 * py + Math.sin(3 * px + 4 * py) * 0.82);
      const cC = Math.sin(5 * px + 5 * py - Math.cos(4 * px + 2 * py) * 0.72);
      const ridge1 = Math.pow(Math.max(0, 1 - Math.abs(cA + cB * 0.72) * 1.15), 2.8);
      const ridge2 = Math.pow(Math.max(0, 1 - Math.abs(cB - cC * 0.68) * 1.2), 3.1);
      const caustic = Math.min(1, ridge1 * 0.72 + ridge2 * 0.64);

      // G: Multi-frequency capillary ripple height/slope for crisp specular normal perturbation
      const wave1 = Math.sin(2 * px + 5 * py) * 0.35 + Math.cos(5 * px - 2 * py) * 0.3;
      const wave2 = Math.sin(7 * px + 4 * py + 0.9) * 0.2 + Math.cos(-4 * px + 7 * py) * 0.15;
      const chop = Math.max(0, Math.min(1, 0.5 + (wave1 + wave2) * 0.48));

      // B: Fine lacy whitewater foam filaments for shoreline surf & rapids
      const fA = Math.sin(7 * px + 9 * py + Math.sin(5 * px - 6 * py) * 1.1);
      const fB = Math.cos(11 * px - 7 * py + Math.cos(8 * px + 5 * py) * 0.95);
      const foam = Math.min(1, Math.pow(Math.max(0, 0.58 + (fA + fB) * 0.34), 2.4));

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(caustic * 255);
      data[idx + 1] = Math.round(chop * 255);
      data[idx + 2] = Math.round(foam * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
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

export function createBarkTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8bab0';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 3107;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Seamless interlocking vertical bark plates with subtle ridge highlights & shaded flanks
  for (let i = 0; i < 380; i++) {
    const x = rnd() * 512;
    const w = 4 + rnd() * 14;
    const shade = 104 + Math.floor(rnd() * 116);
    const freq = (Math.floor(rnd() * 3) + 1) * ((Math.PI * 2) / 512);
    const ph = rnd() * Math.PI * 2;
    const amp = 3.5 + rnd() * 5.0;

    for (const off of [-512, 0, 512]) {
      const gx = x + off;
      if (gx < -40 || gx > 552) continue;
      ctx.fillStyle = `rgba(${shade},${Math.max(48, shade - 10)},${Math.max(38, shade - 22)},${0.42 + rnd() * 0.42})`;
      ctx.beginPath();
      for (let y = 0; y <= 512; y += 32) {
        const sway = Math.sin(y * freq + ph) * amp;
        if (y === 0) ctx.moveTo(gx + sway, y);
        else ctx.lineTo(gx + sway, y);
      }
      for (let y = 512; y >= 0; y -= 32) {
        const sway = Math.sin(y * freq + ph) * amp + w;
        ctx.lineTo(gx + sway, y);
      }
      ctx.closePath();
      ctx.fill();

      // Sunlit left crest of bark ridge for authentic raking light relief
      ctx.strokeStyle = `rgba(${Math.min(255, shade + 28)},${Math.min(255, shade + 20)},${Math.min(255, shade + 10)},0.26)`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let y = 0; y <= 512; y += 32) {
        const sway = Math.sin(y * freq + ph) * amp + 1.0;
        if (y === 0) ctx.moveTo(gx + sway, y);
        else ctx.lineTo(gx + sway, y);
      }
      ctx.stroke();
    }
  }

  // Deep fissured crevices wrapping seamlessly
  for (let i = 0; i < 230; i++) {
    const x = rnd() * 512;
    const y0 = rnd() * 440;
    const len = 42 + rnd() * 150;
    const dx1 = (rnd() - 0.5) * 14;
    const dx2 = (rnd() - 0.5) * 10;
    ctx.strokeStyle = `rgba(26,18,14,${0.36 + rnd() * 0.42})`;
    ctx.lineWidth = 1.2 + rnd() * 2.6;
    for (const off of [-512, 0, 512]) {
      const gx = x + off;
      if (gx < -30 || gx > 542) continue;
      ctx.beginPath();
      ctx.moveTo(gx, y0);
      ctx.quadraticCurveTo(gx + dx1, y0 + len * 0.5, gx + dx2, y0 + len);
      ctx.stroke();
    }
  }

  // Horizontal lenticels, organic knots & subtle pale lichen flecks
  for (let i = 0; i < 64; i++) {
    const kx = rnd() * 512;
    const ky = rnd() * 512;
    const rx = 5 + rnd() * 16;
    const ry = 1.5 + rnd() * 4.2;
    ctx.fillStyle = i % 4 === 0 ? `rgba(176,188,162,${0.22 + rnd() * 0.16})` : `rgba(46,34,26,${0.28 + rnd() * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(kx, ky, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createBarkBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 7319;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 460; i++) {
    const x = rnd() * 512;
    const w = 3 + rnd() * 12;
    const v = 50 + Math.floor(rnd() * 195);
    const freq = (Math.floor(rnd() * 3) + 1) * ((Math.PI * 2) / 512);
    const ph = rnd() * Math.PI * 2;
    const amp = 3.2 + rnd() * 4.5;
    for (const off of [-512, 0, 512]) {
      const gx = x + off;
      if (gx < -32 || gx > 544) continue;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      for (let y = 0; y <= 512; y += 32) {
        const sway = Math.sin(y * freq + ph) * amp;
        if (y === 0) ctx.moveTo(gx + sway, y);
        else ctx.lineTo(gx + sway, y);
      }
      for (let y = 512; y >= 0; y -= 32) {
        ctx.lineTo(gx + Math.sin(y * freq + ph) * amp + w, y);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  for (let i = 0; i < 240; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const dx = (rnd() - 0.5) * 10;
    const len = 32 + rnd() * 105;
    ctx.strokeStyle = 'rgba(10,10,10,0.78)';
    ctx.lineWidth = 1.6 + rnd() * 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createLeafCanopyTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  // Base darker leaf-pocket occlusion so sunlit outer leaves pop realistically!
  ctx.fillStyle = '#9aa39a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rX = 5 + Math.random() * 14;
    const rY = 2.8 + Math.random() * 7.5;
    const ang = Math.random() * Math.PI * 2;
    // Depth-layered bright/dark foliage tint (tinted by biome vertex/instance color!)
    const v = 135 + Math.floor(Math.random() * 120);
    const gBoost = Math.min(255, v + 6);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // Tiny shadow behind each leaf
    ctx.fillStyle = `rgba(38,44,38,0.28)`;
    ctx.beginPath();
    ctx.ellipse(2, 2.5, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();
    // Leaf blade
    ctx.fillStyle = `rgb(${v},${gBoost},${Math.max(90, v - 8)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rX, rY, 0, 0, Math.PI * 2);
    ctx.fill();
    // Center vein highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-rX * 0.75, 0);
    ctx.lineTo(rX * 0.75, 0);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createRockTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8c8c6';
  ctx.fillRect(0, 0, 512, 512);

  // Mineral mottling & stratified sedimentary bands
  for (let y = 0; y < 512; y += 6) {
    const band = Math.sin(y * 0.055) * 18 + Math.cos(y * 0.14) * 10;
    const v = Math.min(235, Math.max(120, Math.round(188 + band)));
    ctx.fillStyle = `rgba(${v},${v - 2},${v - 5},0.35)`;
    ctx.fillRect(0, y, 512, 8);
  }

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 8 + Math.random() * 34;
    const v = 120 + Math.floor(Math.random() * 115);
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.28)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Natural weather cracks & fractures
  for (let i = 0; i < 85; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.strokeStyle = `rgba(34,36,40,${0.25 + Math.random() * 0.4})`;
    ctx.lineWidth = 0.8 + Math.random() * 1.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 3 + Math.floor(Math.random() * 5);
    for (let s = 0; s < segs; s++) {
      x += (Math.random() - 0.5) * 46;
      y += (Math.random() - 0.5) * 32;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Quartz / granite crystal speckles
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const light = Math.random() > 0.48;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.22)' : 'rgba(25,28,32,0.2)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createRockBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 24;
    const v = 25 + Math.floor(Math.random() * 205);
    ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 95; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.strokeStyle = 'rgba(10,10,10,0.72)';
    ctx.lineWidth = 1.4 + Math.random() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.random() - 0.5) * 44;
      y += (Math.random() - 0.5) * 32;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9c6644';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const g = Math.sin(y * 0.12) * 14 + Math.cos(y * 0.35) * 6;
    const r = Math.min(255, Math.max(90, Math.round(145 + g)));
    const gr = Math.min(255, Math.max(55, Math.round(92 + g * 0.65)));
    const b = Math.min(255, Math.max(35, Math.round(58 + g * 0.45)));
    ctx.fillStyle = `rgb(${r},${gr},${b})`;
    ctx.fillRect(0, y, 512, 2);
  }
  // Plank seams
  ctx.fillStyle = 'rgba(28,16,10,0.55)';
  for (let y = 64; y < 512; y += 64) {
    ctx.fillRect(0, y, 512, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Lush painterly botanical broadleaf sprig texture (forked twig + layered shaded-to-sunlit leaf bouquet!).
 * Designed for crossed DoubleSide alpha-tested foliage cards with realistic gaps, veins & soft crown volume.
 */
export function createLeafSprigAlphaTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  let seed = 4219;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Delicate forked woody twigs receding naturally inside the dense leaf bouquet
  const drawBranch = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, w: number) => {
    ctx.strokeStyle = '#24140a';
    ctx.lineWidth = w + 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#5a3b22';
    ctx.lineWidth = w * 0.58;
    ctx.beginPath();
    ctx.moveTo(x1 - w * 0.12, y1);
    ctx.quadraticCurveTo(cx - w * 0.08, cy, x2, y2);
    ctx.stroke();
  };
  drawBranch(256, 502, 250, 344, 256, 86, 11);
  drawBranch(252, 412, 174, 346, 92, 268, 6.8);
  drawBranch(254, 390, 336, 326, 418, 248, 6.8);
  drawBranch(252, 294, 180, 224, 108, 146, 5.2);
  drawBranch(258, 278, 332, 210, 404, 142, 5.2);
  drawBranch(255, 206, 220, 134, 188, 72, 3.6);
  drawBranch(256, 198, 298, 132, 332, 72, 3.6);

  const drawFineLeaf = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    ang: number,
    shade: number,
    warmShift: number,
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    // Tight occlusion shadow for lush layered RDR2 depth
    ctx.fillStyle = 'rgba(10,16,10,0.3)';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.94, 2.8);
    ctx.quadraticCurveTo(0, -ry * 1.45 + 2.8, rx * 1.08, 2.8);
    ctx.quadraticCurveTo(0, ry * 1.45 + 2.8, -rx * 0.94, 2.8);
    ctx.fill();

    const r0 = Math.min(255, Math.round(shade * (0.91 + warmShift * 0.14)));
    const g0 = Math.min(255, Math.round(shade * (0.99 + warmShift * 0.03)));
    const b0 = Math.min(255, Math.round(shade * (0.87 - warmShift * 0.05)));
    const r1 = Math.min(255, Math.round(Math.min(255, shade + 48) * (0.99 + warmShift * 0.06)));
    const g1 = Math.min(255, Math.round(Math.min(255, shade + 52)));
    const b1 = Math.min(255, Math.round(Math.min(255, shade + 30) * 0.95));
    const grad = ctx.createLinearGradient(-rx, -ry * 0.25, rx, ry * 0.25);
    grad.addColorStop(0, `rgb(${Math.round(r0 * 0.58)},${Math.round(g0 * 0.62)},${Math.round(b0 * 0.58)})`);
    grad.addColorStop(0.54, `rgb(${r0},${g0},${b0})`);
    grad.addColorStop(1, `rgb(${r1},${g1},${b1})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(-rx * 0.44, -ry * 1.38, -rx * 0.05, -ry * 0.92);
    ctx.quadraticCurveTo(rx * 0.34, -ry * 1.36, rx * 1.12, 0);
    ctx.quadraticCurveTo(rx * 0.34, ry * 1.36, -rx * 0.05, ry * 0.92);
    ctx.quadraticCurveTo(-rx * 0.44, ry * 1.38, -rx, 0);
    ctx.fill();

    ctx.strokeStyle = `rgba(255,255,244,${0.22 + (shade > 192 ? 0.16 : 0)})`;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.86, 0);
    ctx.lineTo(rx * 0.94, 0);
    ctx.stroke();
    ctx.restore();
  };

  // 7 overlapping botanical twig bouquets with delicate negative-space sky gaps
  const bouquets: [number, number, number, number, number][] = [
    [256, 122, 98, 82, 1.0],
    [132, 174, 82, 74, 0.86],
    [382, 170, 82, 74, 0.88],
    [108, 294, 84, 68, 0.72],
    [404, 288, 84, 68, 0.74],
    [256, 256, 114, 96, 0.66],
    [256, 368, 92, 68, 0.52],
  ];

  // Pass 1: Deep cavity leaves (rich photographic fullness)
  for (const [bx, by, rxS, ryS, sunBias] of bouquets) {
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      const d = Math.pow(rnd(), 0.72) * 0.72;
      const lx = bx + Math.cos(a) * rxS * d;
      const ly = by + Math.sin(a) * ryS * d;
      const shade = 84 + sunBias * 44 + (rnd() - 0.5) * 18;
      drawFineLeaf(lx, ly, 21 + rnd() * 11, 10 + rnd() * 5.5, a + (rnd() - 0.5) * 0.8, shade, rnd() * 0.25);
    }
  }

  // Pass 2: Dense mid-canopy fine leaves
  for (const [bx, by, rxS, ryS, sunBias] of bouquets) {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2 + (rnd() - 0.5) * 0.38;
      const d = 0.22 + Math.pow(rnd(), 0.68) * 0.76;
      const lx = bx + Math.cos(a) * rxS * d;
      const ly = by + Math.sin(a) * ryS * d;
      if (lx < 18 || lx > 494 || ly < 14 || ly > 474) continue;
      const topLight = Math.max(0, 1 - ly / 425);
      const shade = 138 + topLight * 72 + sunBias * 18 + (rnd() - 0.5) * 24;
      drawFineLeaf(lx, ly, 16 + rnd() * 10, 8 + rnd() * 4.8, a + (rnd() - 0.5) * 0.6, shade, 0.28 + topLight * 0.52);
    }
  }

  // Pass 3: Sunlit outer feathering leaves for razor-crisp silhouettes close-up
  for (const [bx, by, rxS, ryS, sunBias] of bouquets) {
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI * 0.98 + (i / 15) * Math.PI * 1.96 + (rnd() - 0.5) * 0.32;
      const d = 0.76 + rnd() * 0.34;
      const lx = bx + Math.cos(a) * rxS * d;
      const ly = by + Math.sin(a) * ryS * d;
      if (lx < 16 || lx > 496 || ly < 14 || ly > 474) continue;
      const shade = 196 + sunBias * 30 + rnd() * 24;
      drawFineLeaf(lx, ly, 12 + rnd() * 7, 5.8 + rnd() * 3.6, a + (rnd() - 0.5) * 0.36, shade, 0.92);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Rich, lush, feathery Ponderosa/Douglas-Fir horizontal needle bough alpha-cutout texture.
 * Designed for gracefully drooping horizontal conifer whorls (ZERO vertical standing X-cards!).
 */
export function createPineFrondAlphaTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  let seed = 8821;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Warm reddish-brown woody cedar/ponderosa bough stem from base (bottom) to outer tip (top)
  const spineGrad = ctx.createLinearGradient(256, 504, 256, 20);
  spineGrad.addColorStop(0, '#2a160c');
  spineGrad.addColorStop(0.5, '#4c2c1a');
  spineGrad.addColorStop(1, '#6b4328');
  ctx.strokeStyle = spineGrad;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 504);
  ctx.quadraticCurveTo(250, 260, 256, 22);
  ctx.stroke();

  // Dense layered radiating evergreen needle sprays tapering cleanly to a feathered tip
  for (let row = 0; row < 58; row++) {
    const t = row / 57;
    const y = 492 - t * 458;
    const fanEnv = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.85) * 0.42 + Math.pow(1 - t, 0.72) * 0.72;
    const span = fanEnv * 212 + 22;
    for (const side of [-1, 1]) {
      const subLen = span * (0.74 + rnd() * 0.34);
      const ex = 256 + side * subLen;
      const ey = y - (18 + rnd() * 26) * (0.35 + t * 0.7) + (1 - t) * 20;

      ctx.strokeStyle = 'rgba(34,20,12,0.72)';
      ctx.lineWidth = Math.max(1.4, (1 - t) * 4.8);
      ctx.beginPath();
      ctx.moveTo(256, y);
      ctx.quadraticCurveTo(256 + side * subLen * 0.52, y - 5, ex, ey);
      ctx.stroke();

      const count = Math.max(11, Math.round(22 * (1 - t * 0.28)));
      for (let n = 0; n < count; n++) {
        const nt = n / Math.max(1, count - 1);
        const bx = 256 + (ex - 256) * nt;
        const by = y + (ey - y) * nt;
        const innerAO = 0.46 + nt * 0.54;
        const tipSun = Math.round((110 + t * 98 + nt * 58) * innerAO);
        const gCh = Math.min(255, Math.round(tipSun * 1.14));
        const bCh = Math.min(255, Math.round(tipSun * 0.82));
        const nLen = (27 + (1 - nt * 0.32) * 22) * (1 - t * 0.2);

        // Deep underside shadow bristles for volumetric thickness
        ctx.strokeStyle = `rgb(${Math.min(255, Math.round(tipSun * 0.68))},${Math.min(255, Math.round(gCh * 0.75))},${Math.min(255, Math.round(bCh * 0.65))})`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + side * nLen * 0.92, by - nLen * 0.14);
        ctx.stroke();

        // Main upward-swept conifer needle plume
        ctx.strokeStyle = `rgb(${Math.min(255, tipSun)},${gCh},${bCh})`;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + side * nLen * 0.28, by - nLen * 0.54, bx + side * nLen * 0.56, by - nLen * 1.04);
        ctx.stroke();

        if (nt > 0.25 && n % 2 === 0) {
          ctx.strokeStyle = `rgb(${Math.min(255, Math.round(tipSun * 1.14))},${Math.min(255, Math.round(gCh * 1.16))},${Math.min(255, Math.round(bCh * 0.94))})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + side * nLen * 0.72, by + nLen * 0.34);
          ctx.stroke();
        }
      }
    }
  }

  for (let i = -5; i <= 5; i++) {
    ctx.strokeStyle = 'rgb(224,244,200)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(256, 46);
    ctx.lineTo(256 + i * 9, 8 + Math.abs(i) * 4);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}
