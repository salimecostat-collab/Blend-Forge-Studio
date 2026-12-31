import {
  SpiderArchitectureStyle,
  SpiderBuilding,
  SpiderCollectible,
  SpiderDistrictThemeId,
  SpiderEnemy,
  SpiderGameMode,
  SpiderHudSnapshot,
  SpiderLandmarkKind,
  SpiderLaserGate,
  SpiderLevelConfig,
  SpiderProjectile,
  SpiderPuzzleNode,
  SpiderRooftopTrap,
  SpiderSuitId,
  SpiderTrapKind,
  SpiderWeaponStyle,
} from '../types/spider';
import { SpiderSfxKind } from './spiderAudio';
import { SPIDER_CAMPAIGN_LEVELS, SPIDER_SUITS, SPIDER_THEMES } from './spiderPresets';

export interface SpiderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  glow?: boolean;
}

export interface SpiderPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SpiderTrailNode {
  x: number;
  y: number;
  life: number;
}

export interface SpiderRuntimeState {
  levelConfig: SpiderLevelConfig | null;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: number;
    hp: number;
    maxHp: number;
    grounded: boolean;
    onBuildingId: string | null;
    climbing: boolean;
    climbBuildingId: string | null;
    climbSide: 'left' | 'right';
    climbCycle: number;
    wallDetachCooldown: number;
    webClimbAnchorX: number;
    webClimbAnchorY: number;
    swinging: boolean;
    anchorX: number;
    anchorY: number;
    ropeLen: number;
    zipTimer: number;
    dodgeTimer: number;
    dodgeCooldown: number;
    invulnTimer: number;
    shootCooldown: number;
    strikeCooldown: number;
    diving: boolean;
    spinAngle: number;
    runCycle: number;
    hitFlash: number;
    coyoteTimer: number;
    landingTimer: number;
    hardLanding: boolean;
    wallRunTimer: number;
    vaultTimer: number;
    releaseBoostTimer: number;
    flipStyle: number;
    zipActive: boolean;
    zipTargetX: number;
    zipTargetY: number;
    shockwaveTimer: number;
    shockwaveX: number;
    shockwaveY: number;
    wasGrounded: boolean;
  };
  buildings: SpiderBuilding[];
  traps: SpiderRooftopTrap[];
  nextBuildingX: number;
  approachLimitX: number;
  enemies: SpiderEnemy[];
  collectibles: SpiderCollectible[];
  puzzleNodes: SpiderPuzzleNode[];
  laserGate: SpiderLaserGate | null;
  puzzleSolved: boolean;
  nextPuzzleOrder: number;
  projectiles: SpiderProjectile[];
  particles: SpiderParticle[];
  popups: SpiderPopup[];
  trail: SpiderTrailNode[];
  wallWebs: Array<{ x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number }>;
  bossSpawned: boolean;
  bossDefeated: boolean;
  score: number;
  combo: number;
  comboTimer: number;
  tokensCollected: number;
  timeRemaining: number;
  camX: number;
  camY: number;
  shake: number;
  slowMoTimer: number;
  lightningFlash: number;
  spiderSenseTimer: number;
  callout: string | null;
  calloutTimer: number;
  elapsed: number;
  weatherSeeds: Array<{ x: number; y: number; speed: number; size: number }>;
}

export interface SpiderInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  swingHeld: boolean;
  swingJustPressed: boolean;
  zipPressed: boolean;
  shootPressed: boolean;
  strikePressed: boolean;
  dodgePressed: boolean;
}

const WORLD_STREET_Y = 740;
const GRAVITY = 1380;
const ENEMY_COUNT_MULTIPLIER = 2;
const ENEMY_POWER_MULTIPLIER = 2;

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function generateWeatherSeeds(count = 90) {
  const out: Array<{ x: number; y: number; speed: number; size: number }> = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: ((i * 197 + 31) % 1600) / 1600,
      y: ((i * 131 + 19) % 900) / 900,
      speed: 0.8 + (i % 5) * 0.22,
      size: 1.5 + (i % 3) * 0.9,
    });
  }
  return out;
}

function appendCityBlock(
  rt: SpiderRuntimeState,
  themeId: SpiderDistrictThemeId,
  mode: SpiderGameMode,
  levelCfg: SpiderLevelConfig | null,
  isStarter = false,
) {
  const theme = SPIDER_THEMES[themeId];
  const diff = levelCfg ? levelCfg.difficultyMultiplier : 1;
  const gap = isStarter ? 0 : 125 + Math.random() * 145;
  const x = rt.nextBuildingX + gap;
  const w = isStarter ? 360 : 215 + Math.random() * 215;
  const topY = isStarter ? 430 : 335 + Math.random() * 185;
  const archStyle: SpiderArchitectureStyle = levelCfg ? levelCfg.architectureStyle : 'art_deco';
  const trapKind: SpiderTrapKind = levelCfg ? levelCfg.trapKind : 'laser_tripwire';
  const weaponStyle: SpiderWeaponStyle = levelCfg ? levelCfg.weaponStyle : 'seismic_wave';
  const factionColor = levelCfg ? levelCfg.factionColor : '#ef4444';

  const building: SpiderBuilding = {
    id: makeId('bld'),
    x,
    w,
    topY,
    frontColor: theme.rooftopFront,
    sideColor: theme.rooftopSide,
    architectureStyle: archStyle,
    hasWaterTower: !isStarter && (archStyle === 'art_deco' || archStyle === 'bauhaus_steel') && Math.random() < 0.45,
    hasSpire: !isStarter && Math.random() < 0.35,
    hasBillboard: !isStarter && w > 240 && Math.random() < 0.48,
    billboardText: levelCfg ? `${levelCfg.city.toUpperCase()} · ${levelCfg.factionName.toUpperCase()}` : 'MANHATTAN SKYLINE',
    billboardColor: levelCfg ? levelCfg.factionColor : '#ef4444',
    hasHelipad: !isStarter && w > 310 && Math.random() < 0.35,
    anchorX: x + w * 0.55,
    anchorY: Math.max(38, topY - (250 + Math.random() * 125)),
    windowSeed: Math.floor(Math.random() * 1000),
  };
  rt.buildings.push(building);

  if (!isStarter) {
    // High golden swing rings or sky tokens
    if (Math.random() < 0.82) {
      rt.collectibles.push({
        id: makeId('ring'),
        kind: mode === 'timetrial' || Math.random() < 0.65 ? 'ring' : 'token',
        x: x - gap * 0.45,
        y: Math.max(120, topY - (140 + Math.random() * 105)),
        collected: false,
        pulse: Math.random() * Math.PI * 2,
      });
    }
    if (Math.random() < 0.55) {
      rt.collectibles.push({
        id: makeId('tok'),
        kind: Math.random() < 0.2 ? 'medkit' : 'token',
        x: x + w * 0.5,
        y: topY - 34,
        collected: false,
        pulse: Math.random() * Math.PI * 2,
      });
    }

    // World-specific rooftop trap (fair cyclic timing!)
    if (mode !== 'timetrial' && w > 220 && Math.random() < 0.62) {
      rt.traps.push({
        id: makeId('trp'),
        kind: trapKind,
        x: x + w * (0.35 + Math.random() * 0.3),
        y: topY,
        phase: Math.random() * Math.PI * 2,
        damage: Math.round(11 * diff),
      });
    }

    // Spawn doubled wave of world-specific villains with 2x power scaled by difficultyMultiplier (1.012^(N-1))
    const density = levelCfg ? levelCfg.enemyDensity : 0.65;
    const mix = levelCfg ? levelCfg.enemyMix : (['drone', 'thug'] as const);
    const maxStageX = levelCfg ? 150 + levelCfg.lengthMeters * 14 : Infinity;

    if (mode !== 'timetrial' && x < maxStageX - 350) {
      const expectedSpawns = density * ENEMY_COUNT_MULTIPLIER;
      const baseSpawns = Math.floor(expectedSpawns);
      const totalSpawns = baseSpawns + (Math.random() < expectedSpawns - baseSpawns ? 1 : 0);

      for (let slot = 0; slot < totalSpawns; slot++) {
        const kind = mix[Math.floor(Math.random() * mix.length)];
        const baseHp = kind === 'drone' ? 45 : kind === 'sniper' ? 52 : kind === 'turret' ? 72 : kind === 'symbiote_spawn' ? 76 : 64;
        const baseDmg = kind === 'sniper' ? 18 : kind === 'symbiote_spawn' ? 17 : 13;
        const slotFrac = totalSpawns === 1
          ? 0.28 + Math.random() * 0.44
          : 0.16 + (slot / (totalSpawns - 1)) * 0.68 + (Math.random() - 0.5) * 0.08;
        const ex = x + w * Math.max(0.12, Math.min(0.88, slotFrac));
        const ey = kind === 'drone' ? topY - 125 - (slot % 2) * 34 - Math.random() * 55 : topY;
        const scaledHp = Math.round(baseHp * diff * ENEMY_POWER_MULTIPLIER);
        const scaledDmg = Math.round(baseDmg * diff * ENEMY_POWER_MULTIPLIER);

        rt.enemies.push({
          id: makeId(kind),
          kind,
          weaponStyle,
          factionColor,
          x: ex,
          y: ey,
          vx: 0,
          vy: 0,
          hp: scaledHp,
          maxHp: scaledHp,
          damage: scaledDmg,
          webbedTimer: 0,
          attackTimer: (1.6 + Math.random() * 0.8) / Math.sqrt(diff),
          telegraphTimer: 0,
          originX: ex,
          originY: ey,
          hitFlash: 0,
          alive: true,
          color: factionColor,
        });
      }
    }
  }

  rt.nextBuildingX = x + w;
}

function buildCampaignPuzzleAndGate(rt: SpiderRuntimeState, levelCfg: SpiderLevelConfig) {
  const targetPx = 150 + levelCfg.lengthMeters * 14;
  const gateX = targetPx - 280;
  const steps = levelCfg.puzzleStepCount;
  const spacing = 220;
  const startNodeX = gateX - steps * spacing - 90;
  const approachStartX = startNodeX - 110;

  // Keep dynamic forward streaming strictly before the puzzle approach corridor
  rt.approachLimitX = approachStartX - 140;

  // Pre-place the sturdy approach runway beneath all puzzle nodes so there's never a broken gap
  const approachDeck: SpiderBuilding = {
    id: makeId('approach'),
    x: approachStartX,
    w: Math.max(300, gateX - 80 - approachStartX),
    topY: 410,
    frontColor: SPIDER_THEMES[levelCfg.themeId].rooftopFront,
    sideColor: SPIDER_THEMES[levelCfg.themeId].rooftopSide,
    architectureStyle: levelCfg.architectureStyle,
    hasWaterTower: false,
    hasSpire: false,
    hasBillboard: true,
    billboardText: `${levelCfg.city.toUpperCase()} · FINAL GATE`,
    billboardColor: levelCfg.factionColor,
    hasHelipad: false,
    anchorX: approachStartX + (gateX - 80 - approachStartX) * 0.5,
    anchorY: 135,
    windowSeed: 404,
  };

  const arenaBuilding: SpiderBuilding = {
    id: makeId('arena'),
    x: gateX - 60,
    w: 980,
    topY: 420,
    frontColor: SPIDER_THEMES[levelCfg.themeId].rooftopFront,
    sideColor: SPIDER_THEMES[levelCfg.themeId].rooftopSide,
    architectureStyle: levelCfg.architectureStyle,
    hasWaterTower: false,
    hasSpire: true,
    hasBillboard: true,
    billboardText: `${levelCfg.country.toUpperCase()} · ${levelCfg.bossName.toUpperCase()}`,
    billboardColor: levelCfg.bossColor,
    hasHelipad: true,
    anchorX: gateX + 430,
    anchorY: 115,
    windowSeed: 777,
  };
  rt.buildings.push(approachDeck, arenaBuilding);

  rt.laserGate = {
    id: makeId('gate'),
    x: gateX,
    topY: 420,
    unlocked: false,
    puzzleLabel: levelCfg.puzzleHint,
  };

  for (let i = 1; i <= steps; i++) {
    const nx = startNodeX + (i - 1) * spacing;
    const bUnder = rt.buildings.find((b) => nx >= b.x && nx <= b.x + b.w);
    const ny = (bUnder ? bUnder.topY : 360) - 95 - (i % 2) * 55;

    rt.puzzleNodes.push({
      id: makeId('puz'),
      kind: levelCfg.puzzleKind,
      propName: levelCfg.puzzlePropName,
      x: nx,
      y: ny,
      orderIndex: i,
      label:
        levelCfg.puzzleKind === 'illusion_reveal'
          ? 'TRUTH'
          : levelCfg.puzzleKind === 'shield_pylons'
            ? 'PYLON'
            : `${i}`,
      color:
        levelCfg.puzzleKind === 'illusion_reveal'
          ? '#2dd4bf'
          : levelCfg.puzzleKind === 'shield_pylons'
            ? '#38bdf8'
            : '#facc15',
      activated: false,
      isDecoy: false,
      gateX,
    });

    if (levelCfg.puzzleKind === 'illusion_reveal') {
      rt.puzzleNodes.push({
        id: makeId('decoy'),
        kind: 'illusion_reveal',
        propName: 'Mirage Decoy',
        x: nx + 85,
        y: ny - 65,
        orderIndex: i,
        label: 'MIRAGE',
        color: '#a855f7',
        activated: false,
        isDecoy: true,
        gateX,
      });
    }
  }
}

export function createSpiderRuntime(
  suitId: SpiderSuitId,
  themeId: SpiderDistrictThemeId,
  mode: SpiderGameMode,
  levelNumber = 1,
): SpiderRuntimeState {
  const suit = SPIDER_SUITS[suitId];
  const levelCfg =
    mode === 'campaign'
      ? SPIDER_CAMPAIGN_LEVELS[Math.max(0, Math.min(19, levelNumber - 1))]
      : null;
  const activeThemeId = levelCfg ? levelCfg.themeId : themeId;

  const rt: SpiderRuntimeState = {
    levelConfig: levelCfg,
    player: {
      x: 150,
      y: 430,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: suit.maxHp,
      maxHp: suit.maxHp,
      grounded: true,
      onBuildingId: null,
      climbing: false,
      climbBuildingId: null,
      climbSide: 'left',
      climbCycle: 0,
      wallDetachCooldown: 0,
      webClimbAnchorX: 0,
      webClimbAnchorY: 0,
      swinging: false,
      anchorX: 300,
      anchorY: 110,
      ropeLen: 260,
      zipTimer: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      invulnTimer: 0,
      shootCooldown: 0,
      strikeCooldown: 0,
      diving: false,
      spinAngle: 0,
      runCycle: 0,
      hitFlash: 0,
      coyoteTimer: 0,
      landingTimer: 0,
      hardLanding: false,
      wallRunTimer: 0,
      vaultTimer: 0,
      releaseBoostTimer: 0,
      flipStyle: 0,
      zipActive: false,
      zipTargetX: 0,
      zipTargetY: 0,
      shockwaveTimer: 0,
      shockwaveX: 0,
      shockwaveY: 0,
      wasGrounded: true,
    },
    buildings: [],
    traps: [],
    nextBuildingX: 0,
    approachLimitX: Infinity,
    enemies: [],
    collectibles: [],
    puzzleNodes: [],
    laserGate: null,
    puzzleSolved: !levelCfg,
    nextPuzzleOrder: 1,
    projectiles: [],
    particles: [],
    popups: [],
    trail: [],
    wallWebs: [],
    bossSpawned: false,
    bossDefeated: false,
    score: 0,
    combo: 0,
    comboTimer: 0,
    tokensCollected: 0,
    timeRemaining: mode === 'timetrial' ? 60 : 0,
    camX: 0,
    camY: 120,
    shake: 0,
    slowMoTimer: 0,
    lightningFlash: 0,
    spiderSenseTimer: 0,
    callout: levelCfg
      ? `${levelCfg.country.toUpperCase()} (${levelCfg.city.toUpperCase()}) · ×${levelCfg.difficultyMultiplier.toFixed(3)}`
      : null,
    calloutTimer: levelCfg ? 3.2 : 0,
    elapsed: 0,
    weatherSeeds: generateWeatherSeeds(90),
  };

  appendCityBlock(rt, activeThemeId, mode, levelCfg, true);
  for (let i = 0; i < 10; i++) {
    appendCityBlock(rt, activeThemeId, mode, levelCfg, false);
  }

  if (levelCfg) {
    buildCampaignPuzzleAndGate(rt, levelCfg);
  }

  return rt;
}

export function getSpiderHud(
  rt: SpiderRuntimeState,
  bestScore: number,
): SpiderHudSnapshot {
  const boss = rt.enemies.find((e) => e.kind === 'boss' && e.alive) ?? null;
  const speedPx = Math.hypot(rt.player.vx, rt.player.vy);
  const realNodes = rt.puzzleNodes.filter((n) => !n.isDecoy);
  const activatedNodes = realNodes.filter((n) => n.activated).length;

  return {
    hp: Math.max(0, Math.round(rt.player.hp)),
    maxHp: rt.player.maxHp,
    score: Math.round(rt.score),
    bestScore: Math.max(bestScore, Math.round(rt.score)),
    combo: rt.combo,
    comboTimer: rt.comboTimer,
    speedMph: Math.round(speedPx * 0.085),
    distanceM: Math.max(0, Math.round((rt.player.x - 150) / 14)),
    targetDistanceM: rt.levelConfig ? rt.levelConfig.lengthMeters : 0,
    timeRemaining: Math.max(0, rt.timeRemaining),
    tokensCollected: rt.tokensCollected,
    puzzleProgress: realNodes.length > 0 ? `${activatedNodes}/${realNodes.length}` : 'Clear',
    puzzleHint: rt.levelConfig ? rt.levelConfig.puzzleHint : '',
    countryLabel: rt.levelConfig ? `${rt.levelConfig.country} · ${rt.levelConfig.city}` : 'New York',
    bossName: boss ? boss.name || 'Level Boss' : null,
    bossTitle: rt.levelConfig && boss ? rt.levelConfig.bossTitle : null,
    bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
    bossMaxHp: boss ? boss.maxHp : 1,
    bossActive: !!boss,
    spiderSenseActive: rt.spiderSenseTimer > 0,
    callout: rt.calloutTimer > 0 ? rt.callout : null,
  };
}

export interface SpiderStepOutcome {
  sfx: SpiderSfxKind[];
  outcome?: 'victory' | 'game_over';
}

function findBestAnchor(rt: SpiderRuntimeState): { ax: number; ay: number } {
  const px = rt.player.x;
  const py = rt.player.y;
  const f = rt.player.facing || 1;
  let best: { ax: number; ay: number; score: number } | null = null;

  for (const b of rt.buildings) {
    // Prefer an anchor positioned between player and the next rooftop for a clean arc
    const ax = b.x + Math.min(b.w * 0.48, 160);
    const ay = Math.min(b.anchorY, Math.min(py, b.topY) - 185);
    const dirDx = (ax - px) * f;
    if (dirDx < 20 || dirDx > 560) continue;
    const dist = Math.hypot(ax - px, ay - py);
    if (dist < 105 || dist > 620) continue;
    // Reward anchors ahead at ideal pendulum sweet-spot distance (~240-320px) and height
    const sweetSpot = Math.abs(dirDx - 255) * 0.72;
    const clearanceBonus = ay < b.topY - 170 ? 40 : 0;
    const score = clearanceBonus - sweetSpot - Math.abs(dist - 295) * 0.35;
    if (!best || score > best.score) {
      best = { ax, ay, score };
    }
  }
  if (best) return { ax: best.ax, ay: best.ay };
  // Smart fallback aimed high & forward so Spider-Man never drops blindly
  return { ax: px + 240 * f, ay: Math.max(36, py - 290) };
}

function findSmartZipTarget(
  rt: SpiderRuntimeState,
): { x: number; y: number; kind: 'ledge' | 'ring' } | null {
  const p = rt.player;
  const f = p.facing || 1;
  let best: { x: number; y: number; kind: 'ledge' | 'ring'; score: number } | null = null;

  // Scan upcoming sky rings along the trajectory first
  for (const c of rt.collectibles) {
    if (c.collected || c.kind !== 'ring') continue;
    const dirDx = (c.x - p.x) * f;
    if (dirDx < 90 || dirDx > 520) continue;
    const dy = c.y - (p.y - 40);
    if (dy < -240 || dy > 160) continue;
    const score = 260 - Math.abs(dirDx - 270) * 0.55 - Math.abs(dy) * 0.45;
    if (!best || score > best.score) {
      best = { x: c.x, y: c.y, kind: 'ring', score };
    }
  }

  // Scan upcoming building rooftop corners for iconic Point-Launch transitions
  for (const b of rt.buildings) {
    if (b.id === p.onBuildingId) continue;
    const ledgeX = f >= 0 ? b.x + 28 : b.x + b.w - 28;
    const ledgeY = b.topY;
    const dirDx = (ledgeX - p.x) * f;
    if (dirDx < 75 || dirDx > 560) continue;
    const dy = ledgeY - p.y;
    if (dy < -280 || dy > 220) continue;
    const score = 280 - Math.abs(dirDx - 290) * 0.48 - Math.abs(dy + 40) * 0.35;
    if (!best || score > best.score) {
      best = { x: ledgeX, y: ledgeY, kind: 'ledge', score };
    }
  }

  return best ? { x: best.x, y: best.y, kind: best.kind } : null;
}

function weaponColor(style: SpiderWeaponStyle): string {
  switch (style) {
    case 'cyber_shuriken': return '#ec4899';
    case 'tesla_arc': return '#38bdf8';
    case 'pumpkin_bomb': return '#f97316';
    case 'venom_acid': return '#4ade80';
    case 'magma_shell': return '#fb923c';
    case 'mirage_orb': return '#2dd4bf';
    case 'cryo_lance': return '#7dd3fc';
    case 'symbiote_blade': return '#c084fc';
    case 'plasma_beam': return '#22d3ee';
    case 'thunderbolt': return '#fde047';
    case 'boomerang_disc': return '#fb923c';
    case 'chakra_ring': return '#f59e0b';
    case 'scimitar_arc': return '#fbbf24';
    case 'solar_ankh': return '#facc15';
    default: return '#facc15';
  }
}

export function stepSpiderEngine(
  rt: SpiderRuntimeState,
  suitId: SpiderSuitId,
  themeId: SpiderDistrictThemeId,
  mode: SpiderGameMode,
  input: SpiderInputState,
  dtRaw: number,
): SpiderStepOutcome {
  const sfx: SpiderSfxKind[] = [];
  const rawDt = Math.min(0.04, Math.max(0.004, dtRaw));
  if (rt.slowMoTimer > 0) rt.slowMoTimer = Math.max(0, rt.slowMoTimer - rawDt);
  const dt = rt.slowMoTimer > 0 ? rawDt * 0.45 : rawDt;

  rt.elapsed += dt;
  const p = rt.player;
  const suit = SPIDER_SUITS[suitId];
  const levelCfg = rt.levelConfig;
  const activeThemeId = levelCfg ? levelCfg.themeId : themeId;
  const theme = SPIDER_THEMES[activeThemeId];
  const diff = levelCfg ? levelCfg.difficultyMultiplier : 1;

  if (theme.lightning && Math.random() < dt * 0.14) {
    rt.lightningFlash = 0.28;
  }
  if (rt.lightningFlash > 0) {
    rt.lightningFlash = Math.max(0, rt.lightningFlash - dt);
  }

  if (mode === 'timetrial') {
    rt.timeRemaining -= rawDt;
    if (rt.timeRemaining <= 0) {
      rt.timeRemaining = 0;
      sfx.push('victory');
      return { sfx, outcome: 'victory' };
    }
  }

  // Dynamic forward city streaming + behind-camera pruning (keeps 20x worlds silky smooth at 60 FPS)
  const streamCapX = levelCfg ? rt.approachLimitX : Infinity;
  while (rt.nextBuildingX < p.x + 2600 && rt.nextBuildingX < streamCapX) {
    appendCityBlock(rt, activeThemeId, mode, levelCfg, false);
  }
  if (rt.buildings.length > 34) {
    const minKeepX = p.x - 1600;
    rt.buildings = rt.buildings.filter(
      (b) => b.x + b.w > minKeepX || (levelCfg && b.x >= rt.approachLimitX - 50),
    );
    rt.traps = rt.traps.filter((t) => t.x > minKeepX);
    rt.collectibles = rt.collectibles.filter((c) => !c.collected && c.x > minKeepX);
    rt.enemies = rt.enemies.filter((e) => e.alive && (e.kind === 'boss' || e.x > minKeepX - 300));
  }

  // Spawn Campaign Level Boss
  if (levelCfg && !rt.bossSpawned && rt.laserGate && (rt.laserGate.unlocked || p.x > rt.laserGate.x - 120)) {
    rt.bossSpawned = true;
    const scaledHp = Math.round(levelCfg.bossBaseHp * diff * ENEMY_POWER_MULTIPLIER);
    rt.enemies.push({
      id: makeId('boss'),
      kind: 'boss',
      bossArchetype: levelCfg.bossArchetype,
      weaponStyle: levelCfg.weaponStyle,
      factionColor: levelCfg.bossColor,
      name: levelCfg.bossName,
      x: rt.laserGate.x + 420,
      y: 280,
      vx: 0,
      vy: 0,
      hp: scaledHp,
      maxHp: scaledHp,
      damage: Math.round(20 * diff * ENEMY_POWER_MULTIPLIER),
      webbedTimer: 0,
      attackTimer: 1.5 / Math.sqrt(diff),
      telegraphTimer: 0,
      originX: rt.laserGate.x + 420,
      originY: 270,
      hitFlash: 0,
      alive: true,
      color: levelCfg.bossColor,
    });
    rt.callout = `${levelCfg.bossName.toUpperCase()} — ${levelCfg.bossTitle.toUpperCase()}`;
    rt.calloutTimer = 3.0;
    sfx.push('sense');
  }

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.dodgeTimer > 0) p.dodgeTimer = Math.max(0, p.dodgeTimer - dt);
  if (p.dodgeCooldown > 0) p.dodgeCooldown = Math.max(0, p.dodgeCooldown - dt);
  if (p.shootCooldown > 0) p.shootCooldown = Math.max(0, p.shootCooldown - dt);
  if (p.strikeCooldown > 0) p.strikeCooldown = Math.max(0, p.strikeCooldown - dt);
  if (p.zipTimer > 0) p.zipTimer = Math.max(0, p.zipTimer - dt);
  if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
  if (rt.shake > 0) rt.shake = Math.max(0, rt.shake - dt * 2.8);
  if (rt.calloutTimer > 0) rt.calloutTimer = Math.max(0, rt.calloutTimer - dt);
  if (rt.spiderSenseTimer > 0) rt.spiderSenseTimer = Math.max(0, rt.spiderSenseTimer - dt);

  if (rt.comboTimer > 0) {
    rt.comboTimer = Math.max(0, rt.comboTimer - dt);
    if (rt.comboTimer === 0) rt.combo = 0;
  }

  const spawnBurst = (x: number, y: number, color: string, count = 10, glow = true) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 95 + Math.random() * 225;
      rt.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.44,
        maxLife: 0.44,
        color,
        size: 3 + Math.random() * 2.8,
        glow,
      });
    }
  };

  const addComboScore = (basePts: number, label?: string, color = '#fbbf24') => {
    rt.combo = Math.min(99, rt.combo + 1);
    rt.comboTimer = 3.6;
    const pts = Math.round(basePts * (1 + rt.combo * 0.12));
    rt.score += pts;
    if (label) {
      rt.popups.push({
        x: p.x,
        y: p.y - 92,
        text: `${label} +${pts}`,
        color,
        life: 0.95,
        maxLife: 0.95,
      });
    }
  };

  const triggerPuzzleNode = (node: SpiderPuzzleNode) => {
    if (node.activated) return;
    if (node.isDecoy) {
      sfx.push('zap');
      p.hp = Math.max(1, p.hp - 8);
      rt.shake = 0.4;
      rt.popups.push({ x: node.x, y: node.y - 24, text: 'ILLUSION TRAP!', color: '#a855f7', life: 0.8, maxLife: 0.8 });
      spawnBurst(node.x, node.y, '#a855f7', 12);
      return;
    }

    const orderedKind = node.kind === 'circuit_sequence' || node.kind === 'bomb_cipher';
    if (orderedKind && node.orderIndex !== rt.nextPuzzleOrder) {
      sfx.push('zap');
      rt.nextPuzzleOrder = 1;
      for (const n of rt.puzzleNodes) {
        if (!n.isDecoy) n.activated = false;
      }
      rt.popups.push({ x: node.x, y: node.y - 24, text: `RESET! HIT #1 FIRST`, color: '#f97316', life: 1.0, maxLife: 1.0 });
      return;
    }

    node.activated = true;
    if (orderedKind) rt.nextPuzzleOrder += 1;
    sfx.push('puzzleHit');
    spawnBurst(node.x, node.y, node.color, 14);
    addComboScore(120, `${node.propName.toUpperCase()}`, node.color);

    const remaining = rt.puzzleNodes.filter((n) => !n.isDecoy && !n.activated).length;
    if (remaining === 0 && rt.laserGate && !rt.laserGate.unlocked) {
      rt.laserGate.unlocked = true;
      rt.puzzleSolved = true;
      sfx.push('gateOpen');
      rt.callout = 'BARRIER DISSOLVED — CONFRONT THE BOSS!';
      rt.calloutTimer = 2.6;
      spawnBurst(rt.laserGate.x, rt.laserGate.topY - 80, '#22d3ee', 24);
    }
  };

  const dirX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dirX !== 0) p.facing = dirX;

  if (input.dodgePressed && p.dodgeCooldown <= 0) {
    p.dodgeTimer = 0.28;
    p.dodgeCooldown = 0.52;
    p.invulnTimer = 0.36;
    p.swinging = false;
    p.vy = Math.min(p.vy, -240);
    p.vx += p.facing * 230;
    if (rt.spiderSenseTimer > 0) {
      rt.slowMoTimer = 0.9;
      addComboScore(130, 'PERFECT DODGE!', '#38bdf8');
      sfx.push('dodge');
    } else {
      sfx.push('swing');
    }
  }

  if (p.wallDetachCooldown > 0) p.wallDetachCooldown = Math.max(0, p.wallDetachCooldown - dt);
  if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  if (p.landingTimer > 0) p.landingTimer = Math.max(0, p.landingTimer - dt);
  if (p.wallRunTimer > 0) p.wallRunTimer = Math.max(0, p.wallRunTimer - dt);
  if (p.vaultTimer > 0) p.vaultTimer = Math.max(0, p.vaultTimer - dt);
  if (p.releaseBoostTimer > 0) p.releaseBoostTimer = Math.max(0, p.releaseBoostTimer - dt);
  if (p.shockwaveTimer > 0) p.shockwaveTimer = Math.max(0, p.shockwaveTimer - dt);
  if (p.zipActive && p.zipTimer <= 0) p.zipActive = false;

  for (let i = rt.wallWebs.length - 1; i >= 0; i--) {
    rt.wallWebs[i].life -= dt;
    if (rt.wallWebs[i].life <= 0) rt.wallWebs.splice(i, 1);
  }

  // Smart Point-Launch / Web-Zip onto upcoming rooftop corner or ring (Shift)
  if (input.zipPressed && p.zipTimer <= 0) {
    if (p.climbing) {
      // High-speed vertical web-zip straight up the building facade
      const cb = rt.buildings.find((b) => b.id === p.climbBuildingId);
      const ledgeY = cb ? cb.topY : p.y - 220;
      const wallX = cb ? (p.climbSide === 'left' ? cb.x : cb.x + cb.w) : p.x;
      rt.wallWebs.push({
        x1: p.x,
        y1: p.y - 54,
        x2: wallX,
        y2: ledgeY,
        life: 0.45,
        maxLife: 0.45,
      });
      p.y = Math.max(ledgeY, p.y - 195);
      p.zipTimer = 0.22;
      p.wallRunTimer = 0.25;
      p.climbCycle += 4;
      sfx.push('zip');
      spawnBurst(wallX, p.y - 44, suit.webColor, 10);
      rt.popups.push({ x: p.x, y: p.y - 84, text: 'WEB-ZIP UP!', color: suit.accentGlow, life: 0.55, maxLife: 0.55 });
    } else {
      const smartTarget = findSmartZipTarget(rt);
      p.swinging = false;
      p.grounded = false;
      p.diving = false;
      p.landingTimer = 0;
      if (smartTarget) {
        const dx = smartTarget.x - p.x;
        const dy = (smartTarget.y - 8) - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const flightTime = Math.max(0.24, Math.min(0.46, dist / (suit.zipImpulse * 1.15)));
        p.vx = Math.max(-960, Math.min(960, dx / flightTime));
        // Add smart parabolic lift so Spider-Man vaults gracefully over the roof lip
        p.vy = Math.max(-860, Math.min(480, (dy - 0.5 * GRAVITY * 0.42 * flightTime * flightTime) / flightTime));
        p.zipTimer = flightTime * 0.85;
        p.zipActive = true;
        p.zipTargetX = smartTarget.x;
        p.zipTargetY = smartTarget.y;
        p.vaultTimer = 0.22;
        sfx.push('zip');
        spawnBurst(smartTarget.x, smartTarget.y, suit.webColor, 8);
        addComboScore(smartTarget.kind === 'ledge' ? 40 : 55, smartTarget.kind === 'ledge' ? 'POINT LAUNCH!' : 'RING ZIP!', suit.accentGlow);
      } else {
        p.zipTimer = 0.26;
        p.zipActive = false;
        p.vx = p.facing * suit.zipImpulse;
        p.vy = -320;
        sfx.push('zip');
        rt.popups.push({ x: p.x, y: p.y - 84, text: 'THWIP-ZIP!', color: suit.accentGlow, life: 0.55, maxLife: 0.55 });
      }
      spawnBurst(p.x, p.y - 40, suit.webColor, 10);
    }
  }

  // Smart Pendulum Web-Swing (Space)
  if (input.swingJustPressed) {
    p.zipActive = false;
    p.landingTimer = 0;
    p.releaseBoostTimer = 0;
    if (p.climbing) {
      // Kick off the wall directly into a sweeping pendulum web-swing toward the next building!
      const away = p.climbSide === 'left' ? -1 : 1;
      p.climbing = false;
      p.climbBuildingId = null;
      p.wallDetachCooldown = 0.22;
      p.facing = away;
      const anchor = findBestAnchor(rt);
      p.anchorX = anchor.ax;
      p.anchorY = anchor.ay;
      p.ropeLen = Math.max(135, Math.min(390, Math.hypot(p.x - anchor.ax, p.y - anchor.ay)));
      p.swinging = true;
      p.vx = away * 370;
      p.vy = -320;
      sfx.push('thwip');
      spawnBurst(p.x, p.y - 54, suit.webColor, 7);
    } else {
      const anchor = findBestAnchor(rt);
      p.anchorX = anchor.ax;
      p.anchorY = anchor.ay;
      p.ropeLen = Math.max(135, Math.min(390, Math.hypot(p.x - anchor.ax, p.y - anchor.ay)));
      p.swinging = true;
      p.grounded = false;
      if (p.diving) {
        p.vx += p.facing * 380;
        p.vy = Math.min(p.vy, 180);
        p.diving = false;
        addComboScore(85, 'DIVE SLING!', '#f59e0b');
      } else {
        p.vx += p.facing * 145;
      }
      sfx.push('thwip');
      spawnBurst(anchor.ax, anchor.ay, suit.webColor, 6);
    }
  } else if (!input.swingHeld && p.swinging) {
    p.swinging = false;
    p.flipStyle = (p.flipStyle + 1) % 3;
    p.releaseBoostTimer = 0.34;
    const isHighRelease = p.vy < -85 || Math.abs(p.vx) > 480;
    p.vy = isHighRelease ? Math.min(p.vy - 95, -455) : Math.min(p.vy, -370);
    p.vx *= suit.swingBoost * (isHighRelease ? 1.07 : 1.0);
    sfx.push('swing');
    if (isHighRelease) {
      addComboScore(35, 'HIGH ARC!', suit.accentGlow);
    }
  }

  p.wasGrounded = p.grounded;

  if (p.climbing) {
    const cb = rt.buildings.find((b) => b.id === p.climbBuildingId);
    if (!cb) {
      p.climbing = false;
      p.climbBuildingId = null;
    } else {
      const wallX = p.climbSide === 'left' ? cb.x : cb.x + cb.w;
      const intoWall = p.climbSide === 'left' ? 1 : -1;
      const awayFromWall = -intoWall;
      p.facing = intoWall;
      p.x = p.climbSide === 'left' ? cb.x - 13 : cb.x + cb.w + 13;
      p.webClimbAnchorX = wallX;
      p.webClimbAnchorY = cb.topY;
      p.vx = 0;
      p.diving = false;
      p.swinging = false;
      p.zipActive = false;

      if (dirX === awayFromWall && !input.up) {
        // Athletic wall-jump launch away from the facade
        p.climbing = false;
        p.climbBuildingId = null;
        p.wallDetachCooldown = 0.22;
        p.facing = awayFromWall;
        p.vx = awayFromWall * 485;
        p.vy = -565;
        p.vaultTimer = 0.25;
        sfx.push('swing');
        spawnBurst(wallX, p.y - 42, suit.webColor, 7);
      } else if (p.wallRunTimer > 0) {
        // High-momentum vertical wall-sprint burst!
        p.vy = -560;
        p.climbCycle += dt * 26;
        if (Math.random() < dt * 18) {
          spawnBurst(wallX, p.y - 12, 'rgba(248, 250, 252, 0.7)', 2, false);
        }
      } else if (input.up) {
        // Pull up rapidly using taut spider-web line!
        const climbSpeed = 435 * suit.swingBoost;
        p.vy = -climbSpeed;
        p.climbCycle += dt * 16;
        if (Math.random() < dt * 14) {
          rt.wallWebs.push({
            x1: p.x,
            y1: p.y - 54,
            x2: wallX,
            y2: Math.max(cb.topY, p.y - 96 - Math.random() * 28),
            life: 0.42,
            maxLife: 0.42,
          });
        }
      } else if (input.down) {
        // Rappel smoothly down the building wall
        p.vy = 340;
        p.climbCycle -= dt * 12;
      } else {
        // Hold position firmly glued to the facade
        p.vy = 0;
      }
    }
  } else if (p.grounded) {
    const targetVx = dirX * 480;
    const accel = dirX !== 0 ? 14 : 11;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
    if (Math.abs(p.vx) > 20) {
      p.runCycle += dt * (11 + Math.abs(p.vx) * 0.015);
      p.landingTimer = Math.min(p.landingTimer, 0.08);
    }
    if (input.up) {
      p.vy = -595;
      p.vx += p.facing * 65;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.landingTimer = 0;
      p.vaultTimer = 0.22;
      sfx.push('swing');
      spawnBurst(p.x, p.y, 'rgba(248, 250, 252, 0.65)', 5, false);
    }
  } else if (p.swinging) {
    p.vy += GRAVITY * dt;
    p.vx += dirX * 560 * dt;
    const dx = p.x - p.anchorX;
    const dy = p.y - p.anchorY;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > p.ropeLen) {
      const nx = dx / dist;
      const ny = dy / dist;
      p.x = p.anchorX + nx * p.ropeLen;
      p.y = p.anchorY + ny * p.ropeLen;
      const radialVel = p.vx * nx + p.vy * ny;
      if (radialVel > 0) {
        p.vx -= radialVel * nx;
        p.vy -= radialVel * ny;
      }
      // Smart Pendulum Pump: smooth superhero forward surge at the bottom of the arc
      const tx = -ny * p.facing;
      const ty = nx * p.facing;
      if (ny > 0.35 && Math.abs(p.vx) < 760) {
        p.vx += tx * 290 * dt;
        p.vy += ty * 190 * dt;
      }
    }
    // Gentle reel-in when holding up or clearing low rooftops
    if (input.up && p.ropeLen > 120) p.ropeLen -= 155 * dt;
    else if (p.y > WORLD_STREET_Y - 175 && p.ropeLen > 155) p.ropeLen -= 190 * dt;
  } else if (p.zipActive) {
    // Crisp low-gravity Point-Launch pull arc to rooftop edge
    p.vy += GRAVITY * 0.42 * dt;
    if (Math.hypot(p.zipTargetX - p.x, p.zipTargetY - p.y) < 38) {
      p.zipActive = false;
      p.zipTimer = 0;
      p.vaultTimer = 0.28;
      p.vy = Math.min(p.vy, -240);
      spawnBurst(p.zipTargetX, p.zipTargetY, suit.webColor, 9);
    }
  } else {
    // Coyote jump right after leaving a rooftop edge
    if (input.up && p.coyoteTimer > 0) {
      p.vy = -590;
      p.vx += p.facing * 75;
      p.coyoteTimer = 0;
      p.vaultTimer = 0.22;
      sfx.push('swing');
    }
    p.diving = input.down && p.vy > -120;
    const grav = p.diving ? GRAVITY * 1.9 : GRAVITY;
    p.vy += grav * dt;
    p.vx += dirX * 670 * dt;
    p.vx = Math.max(-940, Math.min(940, p.vx));
    // Smooth human athletic body tilt (NO continuous ragdoll spinning in mid-air)
    const vxTilt = Math.max(-0.16, Math.min(0.16, p.vx * 0.00025));
    const vyTilt = p.vy < -130 ? p.facing * 0.14 : p.vy > 150 ? p.facing * 0.05 : p.facing * 0.09;
    const targetAirTilt = p.diving ? p.facing * 0.62 : Math.max(-0.34, Math.min(0.34, vxTilt + vyTilt));
    p.spinAngle += (targetAirTilt - p.spinAngle) * Math.min(1, dt * 11);
  }

  p.vx = Math.max(-980, Math.min(980, p.vx));
  p.vy = Math.max(-960, Math.min(1080, p.vy));

  const prevX = p.x;
  const prevY = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Handle superhero two-hand Roof Vault when reaching the top edge while climbing or wall-running
  if (p.climbing) {
    const cb = rt.buildings.find((b) => b.id === p.climbBuildingId);
    if (cb) {
      if (p.y <= cb.topY + 6) {
        const intoWall = p.climbSide === 'left' ? 1 : -1;
        p.climbing = false;
        p.climbBuildingId = null;
        p.wallRunTimer = 0;
        p.y = cb.topY;
        p.x = p.climbSide === 'left' ? cb.x + 22 : cb.x + cb.w - 22;
        p.vy = -310;
        p.vx = intoWall * 365;
        p.grounded = false;
        p.vaultTimer = 0.30;
        p.wallDetachCooldown = 0.2;
        sfx.push('swing');
        spawnBurst(p.x, cb.topY, suit.webColor, 10);
        addComboScore(50, 'ROOF VAULT!', suit.accentGlow);
      } else if (p.y > WORLD_STREET_Y - 24) {
        p.y = WORLD_STREET_Y - 24;
        p.vy = 0;
      }
    }
  }

  if (rt.laserGate && !rt.laserGate.unlocked) {
    if (prevX <= rt.laserGate.x && p.x > rt.laserGate.x - 16) {
      p.x = rt.laserGate.x - 16;
      p.vx = -220;
      p.swinging = false;
      p.climbing = false;
      p.zipActive = false;
      sfx.push('zap');
      rt.callout = `LOCKED! ${rt.laserGate.puzzleLabel}`;
      rt.calloutTimer = 2.2;
    }
  }

  if (Math.hypot(p.vx, p.vy) > 370) {
    rt.trail.push({ x: p.x, y: p.y - 38, life: 0.25 });
  }
  for (let i = rt.trail.length - 1; i >= 0; i--) {
    rt.trail[i].life -= dt;
    if (rt.trail[i].life <= 0) rt.trail.splice(i, 1);
  }

  p.grounded = false;
  p.onBuildingId = null;
  if (!p.climbing) {
    for (const b of rt.buildings) {
      // Rooftop Landing (with Three-Point Superhero Landing or Parkour Crouch)
      if (p.x + 16 > b.x && p.x - 16 < b.x + b.w) {
        if (p.vy >= 0 && prevY <= b.topY + 20 && p.y >= b.topY) {
          const impactVy = p.vy;
          p.y = b.topY;
          p.vy = 0;
          p.grounded = true;
          p.onBuildingId = b.id;
          p.diving = false;
          p.swinging = false;
          p.zipActive = false;
          p.releaseBoostTimer = 0;
          p.spinAngle = 0;
          if (!p.wasGrounded && impactVy > 260) {
            if (impactVy > 600) {
              p.hardLanding = true;
              p.landingTimer = 0.36;
              p.shockwaveTimer = 0.42;
              p.shockwaveX = p.x;
              p.shockwaveY = b.topY;
              rt.shake = Math.max(rt.shake, 0.28);
              sfx.push('land');
              spawnBurst(p.x, b.topY - 2, 'rgba(226, 232, 240, 0.85)', 12, false);
            } else {
              p.hardLanding = false;
              p.landingTimer = 0.19;
              spawnBurst(p.x, b.topY - 2, 'rgba(226, 232, 240, 0.55)', 5, false);
            }
          }
          break;
        }
      }
      // Building Wall Contact -> High-Momentum Wall-Run Sprint or Web-Climb Latch
      if (p.wallDetachCooldown <= 0 && p.y > b.topY + 14 && p.y < WORLD_STREET_Y - 12) {
        const hitLeftWall = prevX <= b.x + 14 && p.x + 14 >= b.x && p.x <= b.x + 34;
        const hitRightWall = prevX >= b.x + b.w - 14 && p.x - 14 <= b.x + b.w && p.x >= b.x + b.w - 34;
        if (hitLeftWall && (input.right || input.up || p.vx > 90 || p.vy > 120)) {
          const fastHit = p.vx > 210 || p.vy < -90;
          p.climbing = true;
          p.climbBuildingId = b.id;
          p.climbSide = 'left';
          p.wallRunTimer = fastHit ? 0.36 : 0;
          p.x = b.x - 13;
          p.vx = 0;
          p.vy = Math.min(p.vy, 0);
          p.swinging = false;
          p.diving = false;
          p.zipActive = false;
          p.facing = 1;
          p.webClimbAnchorX = b.x;
          p.webClimbAnchorY = b.topY;
          sfx.push('thwip');
          spawnBurst(b.x, p.y - 46, suit.webColor, 8);
          rt.wallWebs.push({ x1: p.x, y1: p.y - 54, x2: b.x, y2: b.topY, life: 0.45, maxLife: 0.45 });
          rt.popups.push({
            x: p.x - 12,
            y: p.y - 88,
            text: fastHit ? 'WALL RUN!' : 'WEB CLIMB!',
            color: fastHit ? suit.accentGlow : suit.webColor,
            life: 0.55,
            maxLife: 0.55,
          });
          break;
        }
        if (hitRightWall && (input.left || input.up || p.vx < -90 || p.vy > 120)) {
          const fastHit = p.vx < -210 || p.vy < -90;
          p.climbing = true;
          p.climbBuildingId = b.id;
          p.climbSide = 'right';
          p.wallRunTimer = fastHit ? 0.36 : 0;
          p.x = b.x + b.w + 13;
          p.vx = 0;
          p.vy = Math.min(p.vy, 0);
          p.swinging = false;
          p.diving = false;
          p.zipActive = false;
          p.facing = -1;
          p.webClimbAnchorX = b.x + b.w;
          p.webClimbAnchorY = b.topY;
          sfx.push('thwip');
          spawnBurst(b.x + b.w, p.y - 46, suit.webColor, 8);
          rt.wallWebs.push({ x1: p.x, y1: p.y - 54, x2: b.x + b.w, y2: b.topY, life: 0.45, maxLife: 0.45 });
          rt.popups.push({
            x: p.x + 12,
            y: p.y - 88,
            text: fastHit ? 'WALL RUN!' : 'WEB CLIMB!',
            color: fastHit ? suit.accentGlow : suit.webColor,
            life: 0.55,
            maxLife: 0.55,
          });
          break;
        }
      }
    }

    // Smart Auto-Edge Sprint Leap + Coyote Time right when leaving a rooftop edge
    if (p.wasGrounded && !p.grounded && p.vy >= 0 && !p.swinging && !p.climbing && !p.zipActive && !p.diving) {
      p.coyoteTimer = 0.14;
      if (Math.abs(p.vx) > 315) {
        p.vy = -345;
        p.vx += p.facing * 95;
        p.vaultTimer = 0.24;
        sfx.push('swing');
        spawnBurst(p.x, p.y, 'rgba(248, 250, 252, 0.55)', 6, false);
      }
    }
  }

  const hurtPlayer = (dmg: number) => {
    if (p.invulnTimer > 0) return;
    p.hp = Math.max(0, p.hp - dmg);
    p.invulnTimer = 0.65;
    p.hitFlash = 0.25;
    rt.shake = 0.65;
    rt.combo = 0;
    rt.comboTimer = 0;
    sfx.push('hit');
    spawnBurst(p.x, p.y - 40, '#ef4444', 12);
  };

  // World-Specific Rooftop Trap Collisions
  for (const tr of rt.traps) {
    const dist = Math.hypot(p.x - tr.x, p.y - tr.y);
    const activePulse = Math.sin(rt.elapsed * 2.6 + tr.phase) > 0.15;
    if (tr.kind === 'saw_blade' && dist < 32) {
      hurtPlayer(tr.damage);
      p.vy = -380;
    } else if (tr.kind === 'symbiote_thorn' && dist < 30) {
      hurtPlayer(tr.damage);
      p.vy = -320;
    } else if (
      (tr.kind === 'electric_coil' || tr.kind === 'fire_vent' || tr.kind === 'cryo_vent' || tr.kind === 'laser_tripwire') &&
      activePulse &&
      Math.abs(p.x - tr.x) < 22 &&
      p.y <= tr.y + 8 &&
      p.y >= tr.y - 90
    ) {
      hurtPlayer(tr.damage);
      p.vy = -340;
    }
  }

  if (p.y > WORLD_STREET_Y - 26) {
    p.y = WORLD_STREET_Y - 28;
    p.vy = -770;
    p.vx = Math.max(260, Math.abs(p.vx)) * p.facing;
    p.hp = Math.max(0, p.hp - Math.round(10 * diff));
    p.invulnTimer = 0.8;
    rt.shake = 0.45;
    sfx.push('thwip');
    rt.popups.push({ x: p.x, y: p.y - 84, text: 'CANYON SAVE!', color: '#ef4444', life: 0.8, maxLife: 0.8 });
  }

  for (const pn of rt.puzzleNodes) {
    if (!pn.activated && !pn.isDecoy && Math.hypot(p.x - pn.x, p.y - 38 - pn.y) < 56) {
      triggerPuzzleNode(pn);
    }
  }

  // Web-Shooter Bolts (J)
  if (input.shootPressed && p.shootCooldown <= 0) {
    p.shootCooldown = 0.17;
    sfx.push(suit.bioElectric ? 'zap' : 'webShot');
    let aimVx = p.facing * 1020;
    let aimVy = -35;
    const nodeTarget = rt.puzzleNodes.find(
      (n) => !n.activated && !n.isDecoy && Math.hypot(n.x - p.x, n.y - p.y) < 460,
    );
    const enemyTarget = rt.enemies.find(
      (e) => e.alive && Math.hypot(e.x - p.x, e.y - p.y) < 540,
    );
    const target =
      nodeTarget && (!enemyTarget || Math.hypot(nodeTarget.x - p.x, nodeTarget.y - p.y) < Math.hypot(enemyTarget.x - p.x, enemyTarget.y - p.y))
        ? { tx: nodeTarget.x, ty: nodeTarget.y }
        : enemyTarget
          ? { tx: enemyTarget.x, ty: enemyTarget.y - 18 }
          : null;

    if (target) {
      const dx = target.tx - p.x;
      const dy = target.ty - (p.y - 50);
      const d = Math.hypot(dx, dy) || 1;
      aimVx = (dx / d) * 1080;
      aimVy = (dy / d) * 1080;
    }

    rt.projectiles.push({
      x: p.x + p.facing * 24,
      y: p.y - 50,
      vx: aimVx,
      vy: aimVy,
      fromPlayer: true,
      kind: suit.bioElectric ? 'bio_bolt' : 'web_bolt',
      radius: 8,
      damage: suit.attackPower * 0.72,
      life: 0.9,
      color: suit.webColor,
      spin: 0,
    });
  }

  // Web-Strike Kick (K)
  if (input.strikePressed && p.strikeCooldown <= 0) {
    let bestEnemy: SpiderEnemy | null = null;
    let bestED = 440;
    for (const en of rt.enemies) {
      if (!en.alive) continue;
      const d = Math.hypot(en.x - p.x, en.y - p.y);
      if (d < bestED) {
        bestED = d;
        bestEnemy = en;
      }
    }

    const nearNode = rt.puzzleNodes.find(
      (n) => !n.activated && !n.isDecoy && Math.hypot(n.x - p.x, n.y - p.y) < 340,
    );

    if (nearNode && (!bestEnemy || Math.hypot(nearNode.x - p.x, nearNode.y - p.y) < bestED)) {
      p.strikeCooldown = 0.34;
      p.swinging = false;
      p.x = nearNode.x;
      p.y = nearNode.y;
      p.vy = -320;
      p.vx = p.facing * 240;
      triggerPuzzleNode(nearNode);
    } else if (bestEnemy) {
      p.strikeCooldown = 0.4;
      p.swinging = false;
      p.x = bestEnemy.x - p.facing * 26;
      p.y = bestEnemy.y - 10;
      p.vx = p.facing * 270;
      p.vy = -340;
      p.invulnTimer = 0.25;
      bestEnemy.hp -= suit.attackPower * 1.45;
      bestEnemy.hitFlash = 0.18;
      rt.shake = 0.38;
      sfx.push('hit');
      spawnBurst(bestEnemy.x, bestEnemy.y - 16, suit.accentGlow, 14);
      addComboScore(160, suit.bioElectric ? 'VENOM STRIKE!' : 'WEB-STRIKE!', suit.accentGlow);
      if (bestEnemy.hp <= 0) {
        bestEnemy.alive = false;
        spawnBurst(bestEnemy.x, bestEnemy.y - 18, '#f97316', 20);
        addComboScore(bestEnemy.kind === 'boss' ? 2500 : 250, 'KO!', '#f97316');
        if (bestEnemy.kind === 'boss') {
          rt.bossDefeated = true;
          sfx.push('victory');
          return { sfx, outcome: 'victory' };
        }
      }
    } else {
      p.strikeCooldown = 0.34;
      p.vx = p.facing * 590;
      sfx.push('swing');
    }
  }

  for (const c of rt.collectibles) {
    if (c.collected) continue;
    c.pulse += dt * 4;
    if (Math.hypot(p.x - c.x, p.y - 38 - c.y) < (c.kind === 'ring' ? 68 : 48)) {
      c.collected = true;
      if (c.kind === 'ring') {
        sfx.push('ring');
        if (mode === 'timetrial') rt.timeRemaining = Math.min(99, rt.timeRemaining + 3.5);
        addComboScore(140, mode === 'timetrial' ? '+3.5s RING' : 'SKY RING', '#facc15');
        spawnBurst(c.x, c.y, '#facc15', 12);
      } else if (c.kind === 'medkit') {
        p.hp = Math.min(p.maxHp, p.hp + 34);
        sfx.push('dodge');
        rt.popups.push({ x: c.x, y: c.y - 20, text: '+34 HP', color: '#4ade80', life: 0.8, maxLife: 0.8 });
      } else {
        rt.tokensCollected += 1;
        sfx.push('ring');
        addComboScore(110, 'SPIDER TOKEN', '#38bdf8');
      }
    }
  }

  for (let i = rt.projectiles.length - 1; i >= 0; i--) {
    const pr = rt.projectiles[i];
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.spin += dt * 14;
    if (pr.kind === 'pumpkin_bomb') pr.vy += 420 * dt;
    pr.life -= dt;
    let remove = pr.life <= 0;

    if (pr.fromPlayer) {
      for (const pn of rt.puzzleNodes) {
        if (!pn.activated && Math.hypot(pn.x - pr.x, pn.y - pr.y) < 30) {
          triggerPuzzleNode(pn);
          remove = true;
          break;
        }
      }
      if (!remove) {
        for (const en of rt.enemies) {
          if (!en.alive) continue;
          if (Math.hypot(en.x - pr.x, en.y - 18 - pr.y) < (en.kind === 'boss' ? 46 : 30)) {
            en.hp -= pr.damage;
            en.hitFlash = 0.14;
            en.webbedTimer = Math.max(en.webbedTimer, en.kind === 'boss' ? 0.45 : 1.3);
            remove = true;
            sfx.push('hit');
            spawnBurst(pr.x, pr.y, pr.color, 8);
            addComboScore(50);
            if (en.hp <= 0) {
              en.alive = false;
              spawnBurst(en.x, en.y - 18, '#f97316', 18);
              addComboScore(en.kind === 'boss' ? 2500 : 220, 'WEBBED KO!', '#fbbf24');
              if (en.kind === 'boss') {
                rt.bossDefeated = true;
                sfx.push('victory');
                return { sfx, outcome: 'victory' };
              }
            }
            break;
          }
        }
      }
    } else {
      const dist = Math.hypot(p.x - pr.x, p.y - 40 - pr.y);
      if (dist < 125 && p.invulnTimer <= 0) {
        rt.spiderSenseTimer = Math.max(rt.spiderSenseTimer, 0.25);
      }
      if (dist < pr.radius + 24) {
        hurtPlayer(pr.damage);
        if (pr.kind === 'pumpkin_bomb' || pr.kind === 'magma_shell') {
          sfx.push('explosion');
          spawnBurst(pr.x, pr.y, '#f97316', 18);
        }
        remove = true;
      }
    }
    if (remove) rt.projectiles.splice(i, 1);
  }

  for (const en of rt.enemies) {
    if (!en.alive) continue;
    if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
    if (en.webbedTimer > 0) {
      en.webbedTimer = Math.max(0, en.webbedTimer - dt);
      continue;
    }

    const dx = p.x - en.x;
    const dy = (p.y - 40) - en.y;
    const d = Math.hypot(dx, dy);
    const wColor = weaponColor(en.weaponStyle);

    if (en.kind === 'drone' || en.kind === 'turret') {
      if (en.kind === 'drone') {
        en.y = en.originY + Math.sin(rt.elapsed * 2.5 + en.originX * 0.01) * 28;
      }
      if (d < 580) {
        en.attackTimer -= dt;
        if (en.attackTimer <= 0.45 && en.telegraphTimer <= 0) {
          en.telegraphTimer = 0.45;
          rt.spiderSenseTimer = 0.45;
          sfx.push('sense');
        }
        if (en.attackTimer <= 0) {
          en.attackTimer = (en.kind === 'turret' ? 2.0 : 2.3) / Math.sqrt(diff);
          en.telegraphTimer = 0;
          const len = d || 1;
          const spd = 510 * Math.sqrt(diff);
          rt.projectiles.push({
            x: en.x,
            y: en.kind === 'turret' ? en.y - 24 : en.y,
            vx: (dx / len) * spd,
            vy: (dy / len) * spd,
            fromPlayer: false,
            kind: en.weaponStyle,
            radius: 8,
            damage: en.damage,
            life: 1.5,
            color: wColor,
            spin: 0,
          });
        }
      }
    } else if (en.kind === 'thug' || en.kind === 'sniper' || en.kind === 'symbiote_spawn') {
      const patrolAmp = en.kind === 'symbiote_spawn' ? 85 : 52;
      en.x = en.originX + Math.sin(rt.elapsed * (en.kind === 'symbiote_spawn' ? 2.2 : 1.4)) * patrolAmp;
      if (d < (en.kind === 'sniper' ? 680 : 440)) {
        en.attackTimer -= dt;
        if (en.attackTimer <= 0.4 && en.telegraphTimer <= 0) {
          en.telegraphTimer = 0.4;
          rt.spiderSenseTimer = 0.4;
        }
        if (en.attackTimer <= 0) {
          en.attackTimer = (en.kind === 'sniper' ? 2.5 : 2.0) / Math.sqrt(diff);
          en.telegraphTimer = 0;
          const len = d || 1;
          const spd = (en.kind === 'sniper' ? 700 : 450) * Math.sqrt(diff);
          rt.projectiles.push({
            x: en.x,
            y: en.y - 24,
            vx: (dx / len) * spd,
            vy: (dy / len) * spd,
            fromPlayer: false,
            kind: en.weaponStyle,
            radius: en.kind === 'symbiote_spawn' ? 9 : 7,
            damage: en.damage,
            life: 1.4,
            color: wColor,
            spin: 0,
          });
        }
      }
    } else if (en.kind === 'boss') {
      const arch = en.bossArchetype || 'liberty_titan';
      const isGround =
        arch === 'carnival_jaguar' ||
        arch === 'emperor_caesar' ||
        arch === 'kaiser_barbarossa' ||
        arch === 'mountie_titan';
      const targetX = isGround
        ? p.x + Math.cos(rt.elapsed * 1.45) * 255
        : p.x + 245 + Math.sin(rt.elapsed * 1.25) * 145;
      const targetY = isGround
        ? 420
        : Math.max(165, Math.min(395, p.y - 82 + Math.cos(rt.elapsed * 1.8) * 70));
      en.x += (targetX - en.x) * Math.min(1, dt * (isGround ? 3.2 : 2.6));
      en.y += (targetY - en.y) * Math.min(1, dt * (isGround ? 4.5 : 2.6));

      en.attackTimer -= dt;
      if (en.attackTimer <= 0.5 && en.telegraphTimer <= 0) {
        en.telegraphTimer = 0.5;
        rt.spiderSenseTimer = 0.5;
        sfx.push('sense');
      }
      if (en.attackTimer <= 0) {
        en.attackTimer = 1.65 / Math.sqrt(diff);
        en.telegraphTimer = 0;

        if (en.weaponStyle === 'pumpkin_bomb') {
          const len = Math.max(80, Math.abs(dx));
          rt.projectiles.push({
            x: en.x,
            y: en.y + 8,
            vx: (dx / len) * 350 * Math.sqrt(diff),
            vy: -220,
            fromPlayer: false,
            kind: 'pumpkin_bomb',
            radius: 13,
            damage: en.damage,
            life: 2.2,
            color: '#f97316',
            spin: 0,
          });
        } else {
          const baseAng = Math.atan2(dy, dx);
          const fan =
            en.weaponStyle === 'tesla_arc' ||
            en.weaponStyle === 'mirage_orb' ||
            en.weaponStyle === 'cyber_shuriken' ||
            en.weaponStyle === 'thunderbolt' ||
            en.weaponStyle === 'chakra_ring' ||
            en.weaponStyle === 'scimitar_arc'
              ? [-0.22, 0, 0.22]
              : [-0.14, 0.14];
          for (const spread of fan) {
            const spd = 515 * Math.sqrt(diff);
            rt.projectiles.push({
              x: en.x,
              y: en.y - 24,
              vx: Math.cos(baseAng + spread) * spd,
              vy: Math.sin(baseAng + spread) * spd,
              fromPlayer: false,
              kind: en.weaponStyle,
              radius: 10,
              damage: Math.round(en.damage * (fan.length === 3 ? 0.85 : 1)),
              life: 1.6,
              color: wColor,
              spin: 0,
            });
          }
        }
      }
    }

    if (en.telegraphTimer > 0) en.telegraphTimer = Math.max(0, en.telegraphTimer - dt);
  }

  if (p.vx > 180) rt.score += p.vx * dt * 0.04;

  for (let i = rt.particles.length - 1; i >= 0; i--) {
    const pt = rt.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) rt.particles.splice(i, 1);
  }
  for (let i = rt.popups.length - 1; i >= 0; i--) {
    const pop = rt.popups[i];
    pop.y -= 38 * dt;
    pop.life -= dt;
    if (pop.life <= 0) rt.popups.splice(i, 1);
  }

  if (p.hp <= 0) {
    sfx.push('gameOver');
    return { sfx, outcome: 'game_over' };
  }

  return { sfx };
}

export function renderSpiderCanvas(
  ctx: CanvasRenderingContext2D,
  rt: SpiderRuntimeState,
  suitId: SpiderSuitId,
  themeId: SpiderDistrictThemeId,
  width: number,
  height: number,
) {
  const activeThemeId = rt.levelConfig ? rt.levelConfig.themeId : themeId;
  const theme = SPIDER_THEMES[activeThemeId];
  const suit = SPIDER_SUITS[suitId];
  const landmark: SpiderLandmarkKind = rt.levelConfig ? rt.levelConfig.landmarkKind : 'empire_state';

  const targetCamX = rt.player.x - width * 0.3 + rt.player.vx * 0.14;
  const targetCamY = Math.max(0, Math.min(260, rt.player.y - 38 - height * 0.54));
  rt.camX += (targetCamX - rt.camX) * 0.14;
  rt.camY += (targetCamY - rt.camY) * 0.12;

  const sx = rt.shake > 0 ? (Math.random() - 0.5) * 14 * rt.shake : 0;
  const sy = rt.shake > 0 ? (Math.random() - 0.5) * 14 * rt.shake : 0;

  ctx.save();
  ctx.translate(sx, sy);

  // Layer 1: Atmospheric Sky, Stars, Clouds & Volumetric Celestial Bloom
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(0.55, theme.skyMid);
  sky.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // Subtle high-altitude starfield
  ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
  for (let s = 0; s < 36; s++) {
    const starX = ((s * 239 + 41) % width);
    const starY = ((s * 113 + 17) % (height * 0.46));
    const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(rt.elapsed * 1.4 + s));
    ctx.globalAlpha = twinkle * 0.55;
    ctx.fillRect(starX, starY, (s % 2) + 1, (s % 2) + 1);
  }
  ctx.globalAlpha = 1;

  if (rt.lightningFlash > 0) {
    ctx.fillStyle = `rgba(224, 242, 254, ${rt.lightningFlash * 0.6})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Aurora Borealis Ribbons for Nordic / Arctic Countries
  if (theme.aurora) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aur = ctx.createLinearGradient(0, height * 0.08, width, height * 0.38);
    aur.addColorStop(0, 'rgba(52, 211, 153, 0.28)');
    aur.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
    aur.addColorStop(1, 'rgba(168, 85, 247, 0.24)');
    ctx.fillStyle = aur;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.25);
    for (let x = 0; x <= width; x += 60) {
      ctx.lineTo(x, height * 0.22 + Math.sin(x * 0.008 + rt.elapsed * 0.9) * 32);
    }
    ctx.lineTo(width, height * 0.38);
    ctx.lineTo(0, height * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const celX = width * 0.78 - rt.camX * 0.015;
  const celY = height * 0.22;
  const celGrad = ctx.createRadialGradient(celX, celY, 12, celX, celY, 210);
  celGrad.addColorStop(0, theme.sunOrMoonColor);
  celGrad.addColorStop(0.24, theme.fogTint);
  celGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = celGrad;
  ctx.beginPath();
  ctx.arc(celX, celY, 210, 0, Math.PI * 2);
  ctx.fill();

  // Crisp celestial core disc
  ctx.fillStyle = theme.sunOrMoonColor;
  ctx.beginPath();
  ctx.arc(celX, celY, 28, 0, Math.PI * 2);
  ctx.fill();

  // Drifting volumetric clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let c = 0; c < 6; c++) {
    const clX = ((c * 310 - rt.camX * 0.04 - rt.elapsed * 8) % (width + 360) + width + 360) % (width + 360) - 180;
    const clY = height * (0.14 + (c % 3) * 0.09);
    ctx.beginPath();
    ctx.ellipse(clX, clY, 110, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(clX + 45, clY - 8, 70, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diagonal God-Ray Shafts
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = theme.fogTint;
  for (let r = -1; r <= 1; r++) {
    ctx.beginPath();
    ctx.moveTo(celX + r * 35, celY);
    ctx.lineTo(celX + r * 140 - 160, height);
    ctx.lineTo(celX + r * 140 - 40, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Layer 2: World-Specific National Landmark Silhouette!
  drawCountryLandmark(ctx, landmark, theme.farBuildingColor, theme.neonAccent, width, height, rt.camX, rt.elapsed);

  // Midground 2.5D Extruded Skyline Layer
  const depthX = 34;
  const depthY = 18;
  for (let i = -1; i < 14; i++) {
    const mx = ((i * 185 - rt.camX * 0.42) % (width + 380) + width + 380) % (width + 380) - 180;
    const mw = 118;
    const mh = 185 + ((i * 89) % 215);
    const my = height - mh;

    ctx.fillStyle = theme.midBuildingSide;
    ctx.beginPath();
    ctx.moveTo(mx + mw, my);
    ctx.lineTo(mx + mw + depthX, my + depthY);
    ctx.lineTo(mx + mw + depthX, height + 20);
    ctx.lineTo(mx + mw, height + 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.midBuildingFront;
    ctx.fillRect(mx, my, mw, mh + 20);

    // Subtle rooftop neon rim on midground towers
    ctx.fillStyle = theme.neonAccent;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(mx, my, mw, 2);

    ctx.fillStyle = theme.windowGlow;
    ctx.globalAlpha = 0.28;
    for (let wy = my + 16; wy < height - 20; wy += 20) {
      for (let wx = mx + 12; wx < mx + mw - 14; wx += 18) {
        if ((wx + wy + i) % 3 !== 0) {
          ctx.fillRect(wx, wy, 8, 10);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  const fog = ctx.createLinearGradient(0, height * 0.62, 0, height);
  fog.addColorStop(0, 'transparent');
  fog.addColorStop(1, theme.fogTint);
  ctx.fillStyle = fog;
  ctx.fillRect(0, height * 0.62, width, height * 0.38);

  // World Space Camera
  ctx.save();
  ctx.translate(-rt.camX, -rt.camY);

  const viewMinX = rt.camX - 240;
  const viewMaxX = rt.camX + width + 240;

  // Country-Specific Foreground 2.5D Buildings (viewport culled)
  for (const b of rt.buildings) {
    if (b.x + b.w < viewMinX || b.x > viewMaxX) continue;
    const extX = 42;
    const bh = WORLD_STREET_Y + 260 - b.topY;

    ctx.fillStyle = b.sideColor;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w, b.topY);
    ctx.lineTo(b.x + b.w + extX, b.topY + 22);
    ctx.lineTo(b.x + b.w + extX, b.topY + bh);
    ctx.lineTo(b.x + b.w, b.topY + bh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.rooftopTop;
    ctx.beginPath();
    ctx.moveTo(b.x, b.topY);
    ctx.lineTo(b.x + extX, b.topY - 12);
    ctx.lineTo(b.x + b.w + extX, b.topY - 12);
    ctx.lineTo(b.x + b.w, b.topY);
    ctx.closePath();
    ctx.fill();

    const wallGrad = ctx.createLinearGradient(b.x, b.topY, b.x + b.w, b.topY + 260);
    wallGrad.addColorStop(0, b.frontColor);
    wallGrad.addColorStop(1, b.sideColor);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(b.x, b.topY, b.w, bh);

    // Architectural Rooftop Trim Specific to the Country
    drawBuildingRoofTrim(ctx, b, theme.rooftopTop, theme.neonAccent);

    // Rooftop HVAC & Antenna Details
    if (b.w > 220) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(b.x + b.w - 64, b.topY - 12, 34, 12);
      ctx.fillStyle = '#475569';
      ctx.fillRect(b.x + b.w - 60, b.topY - 15, 26, 3);
      if (b.hasSpire) {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + b.w - 22, b.topY);
        ctx.lineTo(b.x + b.w - 22, b.topY - 54);
        ctx.stroke();
        if (Math.sin(rt.elapsed * 5 + b.windowSeed) > 0) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(b.x + b.w - 22, b.topY - 56, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Illuminated Windows with Specular Glass Framing
    for (let wy = b.topY + 24; wy < b.topY + 260; wy += 28) {
      for (let wx = b.x + 18; wx < b.x + b.w - 22; wx += 26) {
        if (((wx + wy + b.windowSeed) % 5) !== 0) {
          ctx.fillStyle = theme.windowGlow;
          ctx.globalAlpha = 0.56;
          ctx.fillRect(wx, wy, 13, 15);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(wx + 1, wy + 1, 4, 13);
        } else {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.globalAlpha = 0.7;
          ctx.fillRect(wx, wy, 13, 15);
        }
      }
    }
    ctx.globalAlpha = 1;

    if (b.hasBillboard) {
      const bx = b.x + b.w * 0.25;
      const by = b.topY - 52;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, by, 156, 30);
      ctx.strokeStyle = b.billboardColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 156, 30);
      ctx.fillStyle = b.billboardColor;
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.billboardText.slice(0, 23), bx + 78, by + 19);
    }

    if (b.hasWaterTower) {
      const tx = b.x + 38;
      const ty = b.topY;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx - 10, ty);
      ctx.lineTo(tx - 6, ty - 22);
      ctx.moveTo(tx + 10, ty);
      ctx.lineTo(tx + 6, ty - 22);
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx - 13, ty - 46, 26, 24);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(tx - 15, ty - 46);
      ctx.lineTo(tx, ty - 58);
      ctx.lineTo(tx + 15, ty - 46);
      ctx.closePath();
      ctx.fill();
    }

    if (!rt.player.grounded && Math.abs(b.anchorX - rt.player.x) < 440) {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.anchorX, b.anchorY, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Smart Point-Launch Reticle on the next rooftop ledge / ring ahead
  const zipPreview = !rt.player.zipActive ? findSmartZipTarget(rt) : null;
  if (zipPreview) {
    ctx.save();
    ctx.translate(zipPreview.x, zipPreview.y);
    const pulse = 1 + Math.sin(rt.elapsed * 9) * 0.1;
    const r = 13 * pulse;
    ctx.strokeStyle = suit.accentGlow;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.78;
    // Sleek corner brackets (Marvel's Spider-Man style ledge target)
    const c = 5;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * r, sy * (r - c));
        ctx.lineTo(sx * r, sy * r);
        ctx.lineTo(sx * (r - c), sy * r);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Country-Specific Rooftop Traps (viewport culled)
  for (const tr of rt.traps) {
    if (tr.x < viewMinX || tr.x > viewMaxX) continue;
    drawRooftopTrap(ctx, tr, rt.elapsed);
  }

  // Puzzle Nodes (Distinct Visual Glyphs / Circuits / Obelisks)
  for (const pn of rt.puzzleNodes) {
    if (pn.x < viewMinX || pn.x > viewMaxX) continue;
    ctx.save();
    ctx.translate(pn.x, pn.y + Math.sin(rt.elapsed * 3.5 + pn.orderIndex) * 5);
    if (!pn.activated) {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      glow.addColorStop(0, pn.color);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pn.activated ? '#10b981' : '#0f172a';
    ctx.strokeStyle = pn.activated ? '#34d399' : pn.color;
    ctx.lineWidth = 2.6;
    if (pn.kind === 'shield_pylons') {
      // Diamond relay pylon
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 20);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pn.kind === 'illusion_reveal') {
      // Hexagonal mirage prism
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        if (i === 0) ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        else ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pn.activated ? 'OK' : pn.label, 0, 4);
    ctx.restore();
  }

  // Laser Gate
  if (rt.laserGate && !rt.laserGate.unlocked) {
    const gx = rt.laserGate.x;
    const gy = rt.laserGate.topY;
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    for (let lx = -6; lx <= 6; lx += 6) {
      ctx.beginPath();
      ctx.moveTo(gx + lx, gy);
      ctx.lineTo(gx + lx, gy - 260);
      ctx.stroke();
    }
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(gx - 14, gy - 10, 28, 12);
    ctx.restore();
  }

  // Collectibles (viewport culled)
  for (const c of rt.collectibles) {
    if (c.collected || c.x < viewMinX || c.x > viewMaxX) continue;
    const sc = 1 + Math.sin(c.pulse) * 0.08;
    if (c.kind === 'ring') {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 16 * sc, 28 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 12 * sc, 22 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (c.kind === 'medkit') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(c.x - 10, c.y - 10, 20, 20);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(c.x - 3, c.y - 7, 6, 14);
      ctx.fillRect(c.x - 7, c.y - 3, 14, 6);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 9 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fading wall-climb spider-web strands
  for (const ww of rt.wallWebs) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ww.life / ww.maxLife) * 0.78;
    ctx.strokeStyle = suit.webColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ww.x1, ww.y1);
    ctx.lineTo(ww.x2, ww.y2);
    ctx.stroke();
    ctx.fillStyle = suit.webColor;
    ctx.beginPath();
    ctx.arc(ww.x2, ww.y2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Expanding kinetic shockwave ring on Three-Point Superhero Landing
  if (rt.player.shockwaveTimer > 0) {
    const t = 1 - rt.player.shockwaveTimer / 0.42;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.65;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3 * (1 - t * 0.6);
    ctx.beginPath();
    ctx.ellipse(rt.player.shockwaveX, rt.player.shockwaveY, 18 + t * 88, 5 + t * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Active Twin Point-Launch Web Lines locked to upcoming rooftop corner / ring
  if (rt.player.zipActive) {
    ctx.save();
    ctx.strokeStyle = suit.webColor;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = suit.accentGlow;
    ctx.shadowBlur = 9;
    const fz = rt.player.facing;
    ctx.beginPath();
    ctx.moveTo(rt.player.x + fz * 14, rt.player.y - 54);
    ctx.lineTo(rt.player.zipTargetX, rt.player.zipTargetY);
    ctx.moveTo(rt.player.x - fz * 6, rt.player.y - 50);
    ctx.lineTo(rt.player.zipTargetX, rt.player.zipTargetY);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rt.player.zipTargetX, rt.player.zipTargetY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Active Taut Web-Climb Line anchored to Rooftop Edge
  if (rt.player.climbing) {
    ctx.save();
    const leanC = rt.player.climbSide === 'left' ? 0.08 : -0.08;
    const wx = rt.player.x + (rt.player.facing * 13 * Math.cos(leanC) - (-38) * Math.sin(leanC));
    const wy = (rt.player.y - 40) + (rt.player.facing * 13 * Math.sin(leanC) + (-38) * Math.cos(leanC));
    ctx.strokeStyle = suit.webColor;
    ctx.lineWidth = 3;
    ctx.shadowColor = suit.accentGlow;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(rt.player.webClimbAnchorX, rt.player.webClimbAnchorY);
    ctx.stroke();

    // Secondary short stabilizing anchor strand glued to the wall
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(rt.player.x + rt.player.facing * 11, rt.player.y - 44);
    ctx.lineTo(rt.player.webClimbAnchorX, rt.player.y - 60);
    ctx.stroke();

    // Glowing web splash at rooftop ledge
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rt.player.webClimbAnchorX, rt.player.webClimbAnchorY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hand-Locked Web Swing Line (mathematically tracks Spider-Man's reaching wrist!)
  if (rt.player.swinging) {
    ctx.save();
    const lean = Math.max(-0.55, Math.min(0.55, rt.player.vx * 0.00075));
    const localHandX = rt.player.facing * 17;
    const localHandY = -36;
    const handWorldX = rt.player.x + (localHandX * Math.cos(lean) - localHandY * Math.sin(lean));
    const handWorldY = (rt.player.y - 40) + (localHandX * Math.sin(lean) + localHandY * Math.cos(lean));
    ctx.strokeStyle = suit.webColor;
    ctx.lineWidth = 3;
    ctx.shadowColor = suit.accentGlow;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(handWorldX, handWorldY);
    ctx.lineTo(rt.player.anchorX, rt.player.anchorY);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rt.player.anchorX, rt.player.anchorY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const t of rt.trail) {
    ctx.globalAlpha = (t.life / 0.25) * 0.42;
    ctx.fillStyle = suit.accentGlow;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Upgraded Multi-Part Villain & Boss Graphics (viewport culled)
  for (const en of rt.enemies) {
    if (!en.alive || en.x < viewMinX || en.x > viewMaxX) continue;
    drawUpgradedVillain(ctx, en, rt.elapsed);
  }

  // World-Specific Weapon Projectiles
  for (const pr of rt.projectiles) {
    drawWorldProjectile(ctx, pr);
  }

  drawSpiderHero(ctx, rt, suitId);

  for (const pt of rt.particles) {
    ctx.save();
    if (pt.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const pop of rt.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // end camera

  // Weather Overlays
  if (theme.rain) {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const r of rt.weatherSeeds) {
      const rx = ((r.x * width - rt.elapsed * 240 * r.speed) % width + width) % width;
      const ry = ((r.y * height + rt.elapsed * 820 * r.speed) % height + height) % height;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 18);
    }
    ctx.stroke();
  } else if (theme.snow) {
    ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
    for (const r of rt.weatherSeeds) {
      const rx = ((r.x * width - rt.elapsed * 75 * r.speed) % width + width) % width;
      const ry = ((r.y * height + rt.elapsed * 110 * r.speed) % height + height) % height;
      ctx.beginPath();
      ctx.arc(rx, ry, r.size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme.embers) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = theme.neonAccent;
    for (const r of rt.weatherSeeds) {
      const rx = ((r.x * width + Math.sin(rt.elapsed + r.x * 10) * 32) % width + width) % width;
      const ry = ((r.y * height - rt.elapsed * 95 * r.speed) % height + height) % height;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(rx, ry, r.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // World-Specific Atmospheric Ambient VFX (cherry blossoms, golden lanterns, sunlit dust)
  if (!theme.rain && !theme.snow && !theme.embers) {
    if (landmark === 'mt_fuji_torii') {
      // Drifting Tokyo cherry-blossom sakura petals
      ctx.fillStyle = 'rgba(251, 207, 232, 0.68)';
      for (let i = 0; i < 28; i++) {
        const r = rt.weatherSeeds[i];
        const px = ((r.x * width + rt.elapsed * 55 * r.speed + Math.sin(rt.elapsed * 2 + i) * 28) % width + width) % width;
        const py = ((r.y * height + rt.elapsed * 42 * r.speed) % height + height) % height;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rt.elapsed * 1.8 + i);
        ctx.beginPath();
        ctx.ellipse(0, 0, r.size * 1.8, r.size * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (landmark === 'oriental_pearl' || landmark === 'minarets_bridge' || landmark === 'taj_mahal') {
      // Floating warm golden sky lanterns
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const r = rt.weatherSeeds[i];
        const lx = ((r.x * width + Math.sin(rt.elapsed * 0.7 + i) * 24) % width + width) % width;
        const ly = ((r.y * height - rt.elapsed * 18 * r.speed) % height + height) % height;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.beginPath();
        ctx.arc(lx, ly, r.size * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.beginPath();
        ctx.arc(lx, ly, r.size * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Warm sunlit golden motes
      ctx.fillStyle = 'rgba(254, 243, 199, 0.24)';
      for (let i = 0; i < 24; i++) {
        const r = rt.weatherSeeds[i];
        const mx = ((r.x * width + rt.elapsed * 16 * r.speed) % width + width) % width;
        const my = ((r.y * height + Math.sin(rt.elapsed * 0.9 + i) * 18) % height + height) % height;
        ctx.beginPath();
        ctx.arc(mx, my, r.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // High-Speed Superhero Swing/Zip Wind Streaks along viewport edges
  const speed = Math.hypot(rt.player.vx, rt.player.vy);
  if (speed > 520) {
    const intensity = Math.min(0.45, (speed - 520) / 560);
    const dir = rt.player.vx >= 0 ? -1 : 1;
    ctx.save();
    ctx.strokeStyle = `rgba(248, 250, 252, ${intensity})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const sy = ((i * 97 + rt.elapsed * 120) % height);
      const sx = ((i * 211 + rt.elapsed * 980 * dir) % width + width) % width;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dir * (48 + (i % 3) * 28), sy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Subtle Cinematic Edge Vignette for strong depth & contrast
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    Math.min(width, height) * 0.34,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72,
  );
  vig.addColorStop(0, 'rgba(2, 6, 23, 0)');
  vig.addColorStop(1, 'rgba(2, 6, 23, 0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawCountryLandmark(
  ctx: CanvasRenderingContext2D,
  landmark: SpiderLandmarkKind,
  silhouetteColor: string,
  accentColor: string,
  width: number,
  height: number,
  camX: number,
  elapsed: number,
) {
  ctx.save();
  const wrapW = width + 520;
  const cx = (((width * 0.58 - camX * 0.08) % wrapW) + wrapW) % wrapW - 180;
  const base = height;

  // Helper: sweeping atmospheric skyline searchlight
  const drawSearchlight = (lx: number, ly: number, phase: number, col: string) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ang = -Math.PI / 2 + Math.sin(elapsed * 0.7 + phase) * 0.38;
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 380, 0);
    beam.addColorStop(0, col);
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(380, -34);
    ctx.lineTo(380, 34);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Subtle panoramic distant ridge behind landmarks
  ctx.fillStyle = silhouetteColor;
  ctx.globalAlpha = 0.65;
  ctx.fillRect(0, base - 46, width, 46);
  ctx.globalAlpha = 1;

  if (landmark === 'empire_state') {
    // USA: New York — Empire State Building, Chrysler Spire, Brooklyn Bridge & Sculpted Statue of Liberty!
    drawSearchlight(cx, base - 385, 0, 'rgba(96, 165, 250, 0.16)');
    // Brooklyn Bridge subtle cables on far right
    ctx.strokeStyle = silhouetteColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 95, base - 160);
    ctx.quadraticCurveTo(cx + 195, base - 75, cx + 295, base - 160);
    ctx.stroke();
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx + 88, base - 175, 16, 175);
    ctx.fillRect(cx + 288, base - 175, 16, 175);

    // Empire State Building (multi-tier Art Deco)
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx - 52, base - 210, 104, 210);
    ctx.fillRect(cx - 34, base - 290, 68, 80);
    ctx.fillRect(cx - 18, base - 340, 36, 50);
    ctx.fillRect(cx - 4, base - 395, 8, 55);
    // Warm lit observation tiers
    ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.fillRect(cx - 30, base - 275, 60, 6);
    ctx.fillRect(cx - 14, base - 332, 28, 5);
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, base - 398, 5, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted Statue of Liberty (Copper-Teal Robe, 7-Ray Crown & Blazing Torch!)
    const lx = cx - 185;
    // Starfort Pedestal
    ctx.fillStyle = '#334155';
    ctx.fillRect(lx - 34, base - 75, 68, 75);
    ctx.fillRect(lx - 24, base - 115, 48, 40);
    // Draped Copper-Teal Figure
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.moveTo(lx - 18, base - 115);
    ctx.lineTo(lx - 12, base - 205);
    ctx.lineTo(lx + 12, base - 205);
    ctx.lineTo(lx + 20, base - 115);
    ctx.closePath();
    ctx.fill();
    // Tablet arm
    ctx.fillRect(lx - 22, base - 188, 12, 30);
    // Head + 7-Spike Crown
    ctx.beginPath();
    ctx.arc(lx, base - 216, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5eead4';
    for (let s = -3; s <= 3; s++) {
      const a = -Math.PI / 2 + s * 0.34;
      ctx.beginPath();
      ctx.moveTo(lx + Math.cos(a) * 9, base - 218 + Math.sin(a) * 9);
      ctx.lineTo(lx + Math.cos(a) * 21, base - 218 + Math.sin(a) * 21);
      ctx.lineTo(lx + Math.cos(a + 0.16) * 10, base - 218 + Math.sin(a + 0.16) * 10);
      ctx.fill();
    }
    // Raised Torch Arm + Glowing Flame
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.moveTo(lx + 8, base - 202);
    ctx.lineTo(lx + 28, base - 252);
    ctx.lineTo(lx + 20, base - 255);
    ctx.lineTo(lx + 2, base - 202);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
    ctx.beginPath();
    ctx.arc(lx + 25, base - 262, 20 + Math.sin(elapsed * 8) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(lx + 25, base - 262, 7.5 + Math.sin(elapsed * 11) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (landmark === 'giza_pyramids' || landmark === 'chichen_pyramid') {
    if (landmark === 'giza_pyramids') {
      // Egypt: Three Great Pyramids (lit sunlit face + shaded side!) + Great Sphinx + Obelisk
      const drawPyramid = (px: number, sz: number) => {
        ctx.fillStyle = '#b45309';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(px - sz, base);
        ctx.lineTo(px, base - sz * 0.86);
        ctx.lineTo(px + sz * 0.18, base);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.moveTo(px, base - sz * 0.86);
        ctx.lineTo(px + sz * 0.18, base);
        ctx.lineTo(px + sz, base);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      drawPyramid(cx - 40, 230);
      drawPyramid(cx + 195, 175);
      drawPyramid(cx + 320, 118);
      // Great Sphinx
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 210, base - 56, 98, 56);
      ctx.beginPath();
      ctx.arc(cx - 125, base - 72, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 138, base - 82, 26, 26);
      // Glowing Obelisk
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(cx - 255, base);
      ctx.lineTo(cx - 250, base - 155);
      ctx.lineTo(cx - 242, base - 175);
      ctx.lineTo(cx - 234, base - 155);
      ctx.lineTo(cx - 229, base);
      ctx.closePath();
      ctx.fill();
    } else {
      // Mexico: El Castillo / Chichen Itza stepped temple pyramid
      ctx.fillStyle = silhouetteColor;
      for (let step = 0; step < 6; step++) {
        const sw = 320 - step * 42;
        const sh = 30;
        ctx.fillRect(cx - sw / 2, base - (step + 1) * sh, sw, sh);
      }
      ctx.fillRect(cx - 38, base - 215, 76, 35);
      // Central staircase highlight
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.moveTo(cx - 26, base);
      ctx.lineTo(cx - 10, base - 180);
      ctx.lineTo(cx + 10, base - 180);
      ctx.lineTo(cx + 26, base);
      ctx.closePath();
      ctx.fill();
    }
  } else if (landmark === 'eiffel_tower') {
    // France: Paris — Latticework Eiffel Tower with golden glow + sweeping beacon + Arc de Triomphe!
    drawSearchlight(cx, base - 348, 0.8, 'rgba(254, 240, 138, 0.22)');
    // Warm golden floodlight halo
    const efGlow = ctx.createRadialGradient(cx, base - 170, 20, cx, base - 170, 195);
    efGlow.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
    efGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = efGlow;
    ctx.beginPath();
    ctx.arc(cx, base - 170, 195, 0, Math.PI * 2);
    ctx.fill();

    // Iron Tower silhouette with curved flare legs
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(cx - 88, base);
    ctx.quadraticCurveTo(cx - 32, base - 150, cx - 12, base - 290);
    ctx.lineTo(cx + 12, base - 290);
    ctx.quadraticCurveTo(cx + 32, base - 150, cx + 88, base);
    ctx.closePath();
    ctx.fill();
    // Base arch cutout
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.beginPath();
    ctx.arc(cx, base, 38, Math.PI, 0);
    ctx.fill();
    // Latticework golden cross-bracing
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let y = base - 45; y > base - 275; y -= 26) {
      const t = (base - y) / 290;
      const hw = 82 * (1 - t * 0.84);
      ctx.moveTo(cx - hw, y);
      ctx.lineTo(cx + hw, y);
      ctx.moveTo(cx - hw, y);
      ctx.lineTo(cx + hw * 0.78, y - 26);
      ctx.moveTo(cx + hw, y);
      ctx.lineTo(cx - hw * 0.78, y - 26);
    }
    ctx.stroke();
    // 3 Observation Decks & Spire
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - 56, base - 95, 112, 8);
    ctx.fillRect(cx - 34, base - 180, 68, 7);
    ctx.fillRect(cx - 16, base - 285, 32, 6);
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 4, base - 348, 8, 63);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, base - 352, 5 + Math.sin(elapsed * 5) * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Arc de Triomphe silhouette on the left
    const ax = cx - 205;
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(ax - 44, base - 110, 88, 110);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.arc(ax, base - 46, 20, Math.PI, 0);
    ctx.fillRect(ax - 20, base - 46, 40, 46);
    ctx.fill();
  } else if (landmark === 'mt_fuji_torii') {
    // Japan: Tokyo — Mt. Fuji snow cone + Vermilion Torii Gate + Tokyo Tower!
    drawSearchlight(cx + 195, base - 275, 1.5, 'rgba(236, 72, 153, 0.16)');
    ctx.fillStyle = silhouetteColor;
    ctx.beginPath();
    ctx.moveTo(cx - 265, base);
    ctx.quadraticCurveTo(cx - 125, base - 115, cx - 58, base - 235);
    ctx.lineTo(cx + 58, base - 235);
    ctx.quadraticCurveTo(cx + 125, base - 115, cx + 265, base);
    ctx.closePath();
    ctx.fill();
    // Snow cap
    ctx.fillStyle = 'rgba(248, 250, 252, 0.52)';
    ctx.beginPath();
    ctx.moveTo(cx - 88, base - 185);
    ctx.lineTo(cx - 58, base - 235);
    ctx.lineTo(cx + 58, base - 235);
    ctx.lineTo(cx + 88, base - 185);
    ctx.lineTo(cx + 42, base - 198);
    ctx.lineTo(cx, base - 182);
    ctx.lineTo(cx - 42, base - 198);
    ctx.closePath();
    ctx.fill();
    // Glowing Vermilion Torii Gate
    ctx.fillStyle = '#e11d48';
    ctx.globalAlpha = 0.78;
    ctx.fillRect(cx - 190, base - 125, 12, 125);
    ctx.fillRect(cx - 122, base - 125, 12, 125);
    ctx.fillRect(cx - 212, base - 134, 122, 11);
    ctx.fillRect(cx - 200, base - 108, 98, 8);
    ctx.globalAlpha = 1;
    // Tokyo Tower red-white lattice spire on the right
    const tx = cx + 195;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(tx - 46, base);
    ctx.lineTo(tx - 7, base - 265);
    ctx.lineTo(tx + 7, base - 265);
    ctx.lineTo(tx + 46, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(tx - 16, base - 120, 32, 12);
    ctx.fillRect(tx - 10, base - 205, 20, 10);
    ctx.fillRect(tx - 3, base - 305, 6, 40);
  } else if (landmark === 'big_ben') {
    // UK: London — Big Ben + Tower Bridge + Slowly Rotating London Eye!
    drawSearchlight(cx, base - 355, 2.1, 'rgba(56, 189, 248, 0.16)');
    // Big Ben / Elizabeth Tower
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx - 34, base - 275, 68, 275);
    ctx.beginPath();
    ctx.moveTo(cx - 36, base - 275);
    ctx.lineTo(cx, base - 358);
    ctx.lineTo(cx + 36, base - 275);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, base - 228, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, base - 228);
    ctx.lineTo(cx + Math.cos(elapsed * 0.25) * 14, base - 228 + Math.sin(elapsed * 0.25) * 14);
    ctx.moveTo(cx, base - 228);
    ctx.lineTo(cx, base - 242);
    ctx.stroke();
    // Tower Bridge twin Gothic towers
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx + 120, base - 175, 26, 175);
    ctx.fillRect(cx + 220, base - 175, 26, 175);
    ctx.fillRect(cx + 120, base - 125, 126, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(cx + 120, base - 125, 126, 3);
    ctx.globalAlpha = 1;
    // Slowly rotating London Eye Ferris Wheel on left
    const ex = cx - 185;
    const ey = base - 125;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ex, ey, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6 + elapsed * 0.14;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex + Math.cos(a) * 88, ey + Math.sin(a) * 88);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(ex - 42, base);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex + 42, base);
    ctx.stroke();
  } else if (landmark === 'sugarloaf_peak') {
    // Brazil: Rio — Sugarloaf Mountain + Corcovado Peak with Christ the Redeemer!
    ctx.fillStyle = '#064e3b';
    ctx.beginPath();
    ctx.moveTo(cx - 210, base);
    ctx.quadraticCurveTo(cx - 120, base - 255, cx - 20, base);
    ctx.closePath();
    ctx.fill();
    // Corcovado mountain + Christ the Redeemer statue on crest
    const rx = cx + 145;
    ctx.fillStyle = silhouetteColor;
    ctx.beginPath();
    ctx.moveTo(rx - 140, base);
    ctx.lineTo(rx - 22, base - 235);
    ctx.lineTo(rx + 22, base - 235);
    ctx.lineTo(rx + 150, base);
    ctx.closePath();
    ctx.fill();
    // Radiant Christ the Redeemer silhouette
    ctx.fillStyle = '#f8fafc';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(rx - 5, base - 295, 10, 60);
    ctx.fillRect(rx - 30, base - 282, 60, 7);
    ctx.beginPath();
    ctx.arc(rx, base - 300, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (landmark === 'colosseum') {
    // Italy: Rome Colosseum (3 tiers of glowing arches!) + ICONIC LEANING TOWER OF PISA!
    // Colosseum (left/center)
    const rx = cx - 45;
    ctx.fillStyle = '#78350f';
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(rx - 175, base);
    ctx.lineTo(rx - 175, base - 165);
    ctx.lineTo(rx + 15, base - 165);
    ctx.lineTo(rx + 85, base - 135);
    ctx.lineTo(rx + 170, base - 115);
    ctx.lineTo(rx + 170, base);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // Warm golden lit Roman colonnade arches (3 authentic tiers)
    for (let row = 0; row < 3; row++) {
      for (let ax = rx - 152; ax <= rx + 132; ax += 36) {
        if (row === 0 && ax > rx + 25) continue; // Authentic weathered top wall
        const ay = base - 138 + row * 46;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.34)';
        ctx.beginPath();
        ctx.arc(ax + 10, ay, 9.5, Math.PI, 0);
        ctx.fillRect(ax + 0.5, ay, 19, 24);
        ctx.fill();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.beginPath();
        ctx.arc(ax + 10, ay + 2, 6.5, Math.PI, 0);
        ctx.fillRect(ax + 3.5, ay + 2, 13, 22);
        ctx.fill();
      }
    }

    // Iconic Leaning Tower of Pisa (right side, tilted at unmistakable ~8 degrees!)
    ctx.save();
    ctx.translate(cx + 215, base);
    ctx.rotate(0.14); // Signature lean!
    ctx.fillStyle = '#e2e8f0';
    ctx.globalAlpha = 0.78;
    ctx.fillRect(-34, -270, 68, 270);
    // 6 marble colonnade tiers with dark arched galleries
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    for (let tier = 0; tier < 6; tier++) {
      const ty = -238 + tier * 36;
      for (let a = -26; a <= 18; a += 14) {
        ctx.beginPath();
        ctx.arc(a + 4, ty, 4, Math.PI, 0);
        ctx.fillRect(a, ty, 8, 16);
        ctx.fill();
      }
    }
    // Narrower Top Bell Chamber
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-24, -308, 48, 38);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    ctx.fillRect(-14, -296, 10, 18);
    ctx.fillRect(4, -296, 10, 18);
    ctx.restore();
  } else if (landmark === 'tv_tower') {
    // Germany: Berlin — Fernsehturm TV Tower + Brandenburg Gate!
    const bx = cx - 175;
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(bx - 75, base - 110, 150, 18);
    for (let col = -64; col <= 64; col += 25) {
      ctx.fillRect(bx + col - 5, base - 92, 10, 92);
    }
    ctx.fillStyle = '#eab308';
    ctx.fillRect(bx - 16, base - 132, 32, 22);
    // Berlin TV Tower
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx - 10, base - 345, 20, 345);
    ctx.fillRect(cx - 3, base - 405, 6, 65);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(cx, base - 255, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, base - 408, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (landmark === 'taj_mahal') {
    // India: Taj Mahal marble dome, chhatris, 4 slender minarets & central arch
    ctx.fillStyle = 'rgba(241, 245, 249, 0.62)';
    ctx.fillRect(cx - 125, base - 145, 250, 145);
    ctx.beginPath();
    ctx.arc(cx, base - 145, 66, Math.PI, 0);
    ctx.fill();
    // Side chhatri domes
    ctx.beginPath();
    ctx.arc(cx - 72, base - 145, 24, Math.PI, 0);
    ctx.arc(cx + 72, base - 145, 24, Math.PI, 0);
    ctx.fill();
    // Grand central iwan arch
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, base - 82, 32, Math.PI, 0);
    ctx.fillRect(cx - 32, base - 82, 64, 82);
    ctx.fill();
    // Four slender white minarets
    ctx.fillStyle = 'rgba(241, 245, 249, 0.62)';
    for (const mx of [cx - 175, cx - 140, cx + 140, cx + 175]) {
      ctx.fillRect(mx - 6, base - 220, 12, 220);
    }
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - 2, base - 242, 4, 34);
  } else if (landmark === 'kremlin_domes') {
    // Russia: Moscow — St. Basil's multicolored striped onion domes + Kremlin Red Star tower!
    const domeColors = ['#dc2626', '#2563eb', '#facc15', '#16a34a', '#a855f7'];
    domeColors.forEach((col, i) => {
      const dx = cx - 120 + i * 54;
      const dh = 140 + (i === 2 ? 75 : i % 2 === 1 ? 35 : 0);
      ctx.fillStyle = silhouetteColor;
      ctx.fillRect(dx - 20, base - dh + 28, 40, dh);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(dx, base - dh + 18, i === 2 ? 28 : 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(dx - 8, base - dh + 4);
      ctx.lineTo(dx, base - dh - 34);
      ctx.lineTo(dx + 8, base - dh + 4);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
    // Spasskaya Kremlin Tower with Glowing Red Star
    const kx = cx + 205;
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(kx - 28, base - 235, 56, 235);
    ctx.beginPath();
    ctx.moveTo(kx - 24, base - 235);
    ctx.lineTo(kx, base - 315);
    ctx.lineTo(kx + 24, base - 235);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(kx, base - 322, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (landmark === 'minarets_bridge') {
    // Turkey: Istanbul — Hagia Sophia / Blue Mosque cascading domes + 4 illuminated minarets + Bosphorus Bridge!
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx - 140, base - 130, 220, 130);
    ctx.beginPath();
    ctx.arc(cx - 30, base - 130, 62, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 95, base - 110, 32, Math.PI, 0);
    ctx.arc(cx + 35, base - 110, 32, Math.PI, 0);
    ctx.fill();
    // Four slender minarets with golden rings
    for (const mx of [cx - 165, cx - 125, cx + 65, cx + 105]) {
      ctx.fillStyle = silhouetteColor;
      ctx.fillRect(mx - 6, base - 245, 12, 245);
      ctx.beginPath();
      ctx.moveTo(mx - 7, base - 245);
      ctx.lineTo(mx, base - 282);
      ctx.lineTo(mx + 7, base - 245);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(mx - 9, base - 190, 18, 4);
    }
    // Sweeping Bosphorus Bridge cables
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.52)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 125, base - 150);
    ctx.quadraticCurveTo(cx + 225, base - 65, cx + 325, base - 150);
    ctx.stroke();
  } else if (landmark === 'parthenon') {
    // Greece: Athens — Parthenon atop the Acropolis cliff with fluted marble columns & golden pediment
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 195, base - 82, 390, 82);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.fillRect(cx - 145, base - 198, 290, 15);
    ctx.beginPath();
    ctx.moveTo(cx - 156, base - 198);
    ctx.lineTo(cx, base - 252);
    ctx.lineTo(cx + 156, base - 198);
    ctx.closePath();
    ctx.fill();
    for (let px = cx - 130; px <= cx + 116; px += 28) {
      ctx.fillRect(px, base - 183, 14, 101);
    }
  } else if (landmark === 'opera_sails') {
    // Australia: Sydney Opera House glowing shells + Harbour Bridge steel arch!
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx + 175, base - 10, 175, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
    for (let s = 0; s < 5; s++) {
      const sOff = cx - 165 + s * 56;
      ctx.beginPath();
      ctx.moveTo(sOff, base);
      ctx.quadraticCurveTo(sOff + 18, base - 188 + s * 16, sOff + 96, base);
      ctx.closePath();
      ctx.fill();
    }
  } else if (landmark === 'burj_spire') {
    // UAE: Dubai — Burj Khalifa + Burj Al Arab sail + Museum of the Future torus!
    drawSearchlight(cx, base - 410, 0.4, 'rgba(45, 212, 191, 0.18)');
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx - 42, base - 130, 84, 130);
    ctx.fillRect(cx - 26, base - 245, 52, 115);
    ctx.fillRect(cx - 14, base - 335, 28, 90);
    ctx.fillRect(cx - 5, base - 410, 10, 75);
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(cx, base - 414, 5, 0, Math.PI * 2);
    ctx.fill();
    // Burj Al Arab sail
    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.beginPath();
    ctx.moveTo(cx - 165, base);
    ctx.quadraticCurveTo(cx - 120, base - 175, cx - 165, base - 210);
    ctx.closePath();
    ctx.fill();
    // Museum of the Future glowing ring
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(cx + 150, base - 68, 46, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (landmark === 'oriental_pearl' || landmark === 'cn_tower' || landmark === 'namsan_tower') {
    drawSearchlight(cx, base - 365, 1.2, 'rgba(56, 189, 248, 0.16)');
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx - 18, base - 245, 36, 245);
    ctx.fillRect(cx - 5, base - 368, 10, 125);
    if (landmark === 'oriental_pearl') {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, base - 165, 30, 0, Math.PI * 2);
      ctx.arc(cx, base - 275, 21, 0, Math.PI * 2);
      ctx.fill();
    } else if (landmark === 'cn_tower') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(cx, base - 258, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = accentColor;
      ctx.fillRect(cx - 28, base - 255, 56, 22);
    }
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, base - 372, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (landmark === 'aurora_fjords') {
    // Norway: Jagged Snow-Capped Fjord Peaks + Viking Longship!
    ctx.fillStyle = silhouetteColor;
    ctx.beginPath();
    ctx.moveTo(0, base);
    ctx.lineTo(cx - 180, base - 210);
    ctx.lineTo(cx - 80, base - 125);
    ctx.lineTo(cx + 25, base - 255);
    ctx.lineTo(cx + 150, base - 140);
    ctx.lineTo(cx + 280, base - 220);
    ctx.lineTo(width + 180, base);
    ctx.closePath();
    ctx.fill();
    // Viking dragon prow silhouette
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(cx - 75, base - 42);
    ctx.quadraticCurveTo(cx, base - 16, cx + 75, base - 42);
    ctx.lineTo(cx + 62, base - 64);
    ctx.lineTo(cx - 62, base - 64);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 3, base - 118, 6, 56);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
    ctx.fillRect(cx - 28, base - 112, 56, 36);
  } else if (landmark === 'orbital_ring') {
    drawSearchlight(cx, base - 180, 0, 'rgba(250, 204, 21, 0.2)');
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(cx, height * 0.4, 225, 54, -0.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, height * 0.4, 260, 66, -0.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(cx - 34, height * 0.22, 68, height * 0.78);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(cx - 3, 0, 6, height * 0.24);
  }
  ctx.restore();
}

function drawBuildingRoofTrim(
  ctx: CanvasRenderingContext2D,
  b: SpiderBuilding,
  topColor: string,
  neonColor: string,
) {
  const st = b.architectureStyle;
  ctx.fillStyle = topColor;
  if (st === 'pagoda_cyber' || st === 'hanok_neon' || st === 'imperial_spire') {
    ctx.beginPath();
    ctx.moveTo(b.x - 16, b.topY - 8);
    ctx.quadraticCurveTo(b.x + b.w * 0.5, b.topY - 2, b.x + b.w + 16, b.topY - 8);
    ctx.lineTo(b.x + b.w, b.topY + 4);
    ctx.lineTo(b.x, b.topY + 4);
    ctx.closePath();
    ctx.fill();
  } else if (st === 'marble_dome' || st === 'bosphorus_dome' || st === 'onion_citadel') {
    ctx.beginPath();
    ctx.arc(b.x + b.w * 0.5, b.topY, Math.min(48, b.w * 0.22), Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = neonColor;
    ctx.fillRect(b.x + b.w * 0.5 - 2, b.topY - Math.min(64, b.w * 0.28), 4, 20);
  } else if (st === 'roman_colonnade' || st === 'acropolis_marble') {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.38)';
    for (let cx = b.x + 14; cx < b.x + b.w - 14; cx += 34) {
      ctx.fillRect(cx, b.topY + 6, 10, 48);
    }
  } else if (st === 'aztec_stepped' || st === 'sandstone_pyramid') {
    ctx.fillRect(b.x + 26, b.topY - 12, b.w - 52, 12);
    ctx.fillRect(b.x + 58, b.topY - 24, b.w - 116, 12);
  } else if (st === 'nordic_timber') {
    ctx.beginPath();
    ctx.moveTo(b.x, b.topY);
    ctx.lineTo(b.x + b.w * 0.5, b.topY - 28);
    ctx.lineTo(b.x + b.w, b.topY);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.fillRect(b.x, b.topY, b.w, 3);
  }
}

function drawRooftopTrap(
  ctx: CanvasRenderingContext2D,
  tr: SpiderRooftopTrap,
  elapsed: number,
) {
  const active = Math.sin(elapsed * 2.6 + tr.phase) > 0.15;
  ctx.save();
  ctx.translate(tr.x, tr.y);

  if (tr.kind === 'saw_blade') {
    ctx.rotate(elapsed * 9);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const r = i % 2 === 0 ? 23 : 14;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tr.kind === 'symbiote_thorn') {
    ctx.fillStyle = '#9333ea';
    for (let sx = -14; sx <= 14; sx += 7) {
      ctx.beginPath();
      ctx.moveTo(sx - 5, 0);
      ctx.lineTo(sx, -30 - Math.sin(elapsed * 5 + sx) * 6);
      ctx.lineTo(sx + 5, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-14, -8, 28, 8);
    if (active) {
      const col =
        tr.kind === 'electric_coil'
          ? '#38bdf8'
          : tr.kind === 'cryo_vent'
            ? '#bae6fd'
            : tr.kind === 'fire_vent'
              ? '#f97316'
              : '#ef4444';
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, -8, 0, -76);
      g.addColorStop(0, col);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(-11, -76, 22, 68);
    }
  }
  ctx.restore();
}

function drawWorldProjectile(ctx: CanvasRenderingContext2D, pr: SpiderProjectile) {
  ctx.save();
  ctx.translate(pr.x, pr.y);
  ctx.shadowColor = pr.color;
  ctx.shadowBlur = 12;

  if (pr.kind === 'cyber_shuriken') {
    ctx.rotate(pr.spin);
    ctx.fillStyle = pr.color;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pr.kind === 'thunderbolt') {
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-14, -3);
    ctx.lineTo(-2, 4);
    ctx.lineTo(4, -4);
    ctx.lineTo(16, 1);
    ctx.stroke();
  } else if (pr.kind === 'boomerang_disc') {
    ctx.rotate(pr.spin);
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 8);
    ctx.quadraticCurveTo(0, -10, 11, 8);
    ctx.stroke();
  } else if (pr.kind === 'chakra_ring') {
    ctx.rotate(pr.spin);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pr.kind === 'scimitar_arc') {
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(0, 0, 13, -1.1, 1.1);
    ctx.quadraticCurveTo(2, 0, 0, -10);
    ctx.fill();
  } else if (pr.kind === 'solar_ankh') {
    ctx.rotate(pr.spin * 0.4);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -5, 5, 0, Math.PI * 2);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 12);
    ctx.moveTo(-8, 4);
    ctx.lineTo(8, 4);
    ctx.stroke();
  } else if (pr.kind === 'symbiote_blade' || pr.kind === 'cryo_lance') {
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -6);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
  } else if (pr.kind === 'pumpkin_bomb') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-3, -3, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawUpgradedVillain(
  ctx: CanvasRenderingContext2D,
  en: SpiderEnemy,
  elapsed: number,
) {
  ctx.save();
  ctx.translate(en.x, en.y);
  const flash = en.hitFlash > 0;
  const facCol = flash ? '#ffffff' : en.factionColor || en.color;

  // Crisp health bar for damaged regular enemies
  if (en.kind !== 'boss' && en.hp < en.maxHp) {
    const bw = 34;
    const barY = en.kind === 'drone' ? -24 : -58;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.fillRect(-bw / 2, barY, bw, 4);
    ctx.fillStyle = facCol;
    ctx.fillRect(-bw / 2, barY, bw * Math.max(0, en.hp / en.maxHp), 4);
  }

  if (en.kind === 'drone') {
    // Sleek Twin-Turbine Combat Hover Drone
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-4, 24 + Math.sin(elapsed * 22) * 4);
    ctx.lineTo(4, 8);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.lineTo(-14, -12);
    ctx.lineTo(14, -12);
    ctx.lineTo(26, -2);
    ctx.lineTo(16, 9);
    ctx.lineTo(-16, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = facCol;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Twin rotor blur rings
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-20, -14, 12, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(20, -14, 12, 3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Scanning optic eye
    ctx.fillStyle = en.telegraphTimer > 0 ? '#facc15' : facCol;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-2, -1.5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (en.kind === 'turret') {
    // Armored Tripod Defense Cannon
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-6, -18);
    ctx.moveTo(16, 0);
    ctx.lineTo(6, -18);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -24, 16, Math.PI, 0);
    ctx.lineTo(16, -14);
    ctx.lineTo(-16, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = facCol;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Twin rail barrels
    ctx.fillStyle = facCol;
    ctx.fillRect(-26, -27, 16, 5);
    ctx.fillRect(-26, -20, 16, 4);
    ctx.fillStyle = en.telegraphTimer > 0 ? '#fef08a' : '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (en.kind === 'symbiote_spawn') {
    // Hulking Clawed Shadow Beast with Spiked Spine & Glowing Fangs
    const crouch = Math.sin(elapsed * 6 + en.originX) * 2.5;
    ctx.strokeStyle = facCol;
    ctx.lineWidth = 3.5;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * 10, -26);
      ctx.quadraticCurveTo(side * 24, -44 + crouch, side * 28, -22);
      ctx.stroke();
    }
    ctx.fillStyle = flash ? '#ffffff' : '#09090b';
    ctx.beginPath();
    ctx.ellipse(0, -22, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = facCol;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Glowing jagged beast eyes & claws
    ctx.fillStyle = en.telegraphTimer > 0 ? '#fef08a' : facCol;
    ctx.beginPath();
    ctx.moveTo(-9, -32);
    ctx.lineTo(-2, -29);
    ctx.lineTo(-7, -26);
    ctx.moveTo(9, -32);
    ctx.lineTo(2, -29);
    ctx.lineTo(7, -26);
    ctx.fill();
  } else if (en.kind === 'sniper' || en.kind === 'thug') {
    // Articulated Armored Soldier / Cloaked Sniper
    const stride = Math.sin(elapsed * 7 + en.originX) * 6;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-6 - stride, 0);
    ctx.moveTo(4, -14);
    ctx.lineTo(6 + stride, 0);
    ctx.stroke();

    // Sniper Cloak or Armored Torso
    if (en.kind === 'sniper') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-14, -36);
      ctx.lineTo(14, -36);
      ctx.lineTo(18, -4);
      ctx.lineTo(-10, -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-10, -37, 20, 23, 4);
    ctx.fill();
    ctx.fillStyle = facCol;
    ctx.fillRect(-13, -36, 26, 8);
    // Helmet & Glowing Visor
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -43, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = en.telegraphTimer > 0 ? '#fef08a' : facCol;
    ctx.fillRect(-7, -45, 11, 4);
    // Weapon Rifle / Blaster
    ctx.fillStyle = '#475569';
    ctx.fillRect(-24, -27, 20, 5);
    if (en.kind === 'sniper') {
      ctx.strokeStyle = en.telegraphTimer > 0 ? 'rgba(250, 204, 21, 0.85)' : 'rgba(239, 68, 68, 0.48)';
      ctx.lineWidth = en.telegraphTimer > 0 ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(-24, -25);
      ctx.lineTo(-130, -25);
      ctx.stroke();
    }
  } else if (en.kind === 'boss') {
    drawCountryBoss(ctx, en, elapsed, flash, facCol);
  }

  if (en.webbedTimer > 0) {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -36);
    ctx.lineTo(14, -10);
    ctx.moveTo(14, -36);
    ctx.lineTo(-14, -10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCountryBoss(
  ctx: CanvasRenderingContext2D,
  en: SpiderEnemy,
  elapsed: number,
  flash: boolean,
  facCol: string,
) {
  const arch = en.bossArchetype || 'liberty_titan';

  // Radiant Aura & Telegraph Charge Ring
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const aura = ctx.createRadialGradient(0, -32, 10, 0, -32, 68);
  aura.addColorStop(0, facCol + '66');
  aura.addColorStop(1, 'transparent');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -32, 68, 0, Math.PI * 2);
  ctx.fill();
  if (en.telegraphTimer > 0) {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -32, 46 + Math.sin(elapsed * 20) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Flowing Cape Helper for Royal / Mythic Figures
  const drawCape = (capeColor: string) => {
    const sway = Math.sin(elapsed * 5) * 6;
    ctx.fillStyle = capeColor;
    ctx.beginPath();
    ctx.moveTo(-14, -44);
    ctx.lineTo(14, -44);
    ctx.lineTo(28 + sway, 6);
    ctx.lineTo(-22 + sway, 6);
    ctx.closePath();
    ctx.fill();
  };

  // Articulated Torso & Legs Base
  const drawArmoredBody = (bodyCol: string, trimCol: string, scale = 1) => {
    ctx.fillStyle = flash ? '#ffffff' : bodyCol;
    ctx.beginPath();
    ctx.roundRect(-14 * scale, -46 * scale, 28 * scale, 36 * scale, 5);
    ctx.fill();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Legs
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-11 * scale, -12 * scale, 8 * scale, 14 * scale);
    ctx.fillRect(3 * scale, -12 * scale, 8 * scale, 14 * scale);
  };

  if (arch === 'liberty_titan') {
    // Statue of Liberty Sentinel: Copper-Teal Robe, 7-Spike Crown & Blazing Torch
    drawCape('#0d9488');
    drawArmoredBody('#14b8a6', '#99f6e4', 1.15);
    // Head
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(0, -58, 11, 0, Math.PI * 2);
    ctx.fill();
    // 7-Spike Radiant Crown
    ctx.fillStyle = '#5eead4';
    for (let s = -3; s <= 3; s++) {
      const a = -Math.PI / 2 + s * 0.34;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, -60 + Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 26, -60 + Math.sin(a) * 26);
      ctx.lineTo(Math.cos(a + 0.14) * 11, -60 + Math.sin(a + 0.14) * 11);
      ctx.fill();
    }
    // Raised Blazing Plasma Torch
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-26, -72, 6, 32);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-23, -78, 8 + Math.sin(elapsed * 12) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'shogun_samurai') {
    // Cyber Shogun: O-Yoroi Armor, Horned Kabuto Helmet & Twin Neon Katanas
    drawCape('#881337');
    drawArmoredBody('#1e293b', '#f43f5e', 1.1);
    // Kabuto Helmet + Golden Crescent Horns
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -56, 12, Math.PI, 0);
    ctx.lineTo(16, -48);
    ctx.lineTo(-16, -48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -74);
    ctx.quadraticCurveTo(0, -58, 14, -74);
    ctx.stroke();
    // Glowing Neon Katanas
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(-46, -52);
    ctx.moveTo(16, -24);
    ctx.lineTo(44, -46);
    ctx.stroke();
  } else if (arch === 'napoleon_emperor') {
    // Mecha Napoleon: Iconic Bicorne Hat, Blue/Crimson Imperial Coat & Brass Cannon
    drawCape('#991b1b');
    drawArmoredBody('#1e3a8a', '#facc15', 1.05);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -54, 10, 0, Math.PI * 2);
    ctx.fill();
    // Iconic Black Bicorne Hat with Gold Rim & Cockade
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.moveTo(-26, -56);
    ctx.quadraticCurveTo(0, -78, 26, -56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -64, 4, 0, Math.PI * 2);
    ctx.fill();
    // Imperial Brass Cannon
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-30, -32, 22, 9);
  } else if (arch === 'pharaoh_anubis') {
    // Pharaoh Anubis: Golden Nemes Crown + Tall Jackal Ears + Solar Was-Scepter
    drawCape('#92400e');
    drawArmoredBody('#0f172a', '#facc15', 1.1);
    // Anubis Jackal Ears & Nemes Hood
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-16, -44);
    ctx.lineTo(-10, -66);
    ctx.lineTo(10, -66);
    ctx.lineTo(16, -44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-9, -62);
    ctx.lineTo(-13, -84);
    ctx.lineTo(-3, -64);
    ctx.moveTo(9, -62);
    ctx.lineTo(13, -84);
    ctx.lineTo(3, -64);
    ctx.fill();
    // Glowing Solar Disk & Staff
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(-24, -68);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-24, -74, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'king_arthur') {
    // King Arthur Pendragon: Royal Crown, Lion Mantle & Blazing Excalibur
    drawCape('#1d4ed8');
    drawArmoredBody('#475569', '#facc15', 1.1);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -56, 10, 0, Math.PI * 2);
    ctx.fill();
    // Golden Crown
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-11, -62);
    ctx.lineTo(-11, -74);
    ctx.lineTo(-4, -67);
    ctx.lineTo(0, -76);
    ctx.lineTo(4, -67);
    ctx.lineTo(11, -74);
    ctx.lineTo(11, -62);
    ctx.closePath();
    ctx.fill();
    // Blazing Cyber Excalibur Sword
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, -28);
    ctx.lineTo(-46, -64);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (arch === 'carnival_jaguar') {
    // Rio Jaguar Carnival King: Vibrant Emerald-Gold Feathered Headdress
    drawArmoredBody('#166534', '#facc15', 1.15);
    // Feathered Fan Crown
    const colors = ['#22c55e', '#facc15', '#38bdf8', '#facc15', '#22c55e'];
    for (let f = -2; f <= 2; f++) {
      ctx.fillStyle = colors[f + 2];
      ctx.beginPath();
      ctx.ellipse(f * 10, -74 + Math.abs(f) * 4, 5, 18, f * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -56, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'falcon_sovereign') {
    // Dubai Al-Saqr Falcon Titan: White-Gold Bisht, Cyber Falcon Wings & Falcon Helm
    drawCape('#f8fafc');
    // Cyber Falcon Wings
    const flap = Math.sin(elapsed * 7) * 9;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-54, -36 + flap);
    ctx.lineTo(0, -24);
    ctx.lineTo(54, -36 + flap);
    ctx.lineTo(36, -12 + flap);
    ctx.lineTo(0, -14);
    ctx.lineTo(-36, -12 + flap);
    ctx.closePath();
    ctx.fill();
    drawArmoredBody('#f8fafc', '#fbbf24', 1.08);
    // Golden Falcon Crest Helmet
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -56, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -64, 20, 4);
  } else if (arch === 'emperor_caesar') {
    // Roman Emperor Julius Caesar: Laurel Wreath, Imperial Crimson Toga & Eagle Standard
    drawCape('#b91c1c');
    drawArmoredBody('#f8fafc', '#facc15', 1.1);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -56, 10, 0, Math.PI * 2);
    ctx.fill();
    // Golden Laurel Wreath
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -60, 12, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    // Roman Eagle Gladius
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, -22);
    ctx.lineTo(-42, -46);
    ctx.stroke();
  } else if (arch === 'kaiser_barbarossa') {
    // German Iron Kaiser: Steel Pickelhaube Spiked Helmet & Twin Railguns
    drawArmoredBody('#334155', '#eab308', 1.2);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -58, 12, Math.PI, 0);
    ctx.lineTo(14, -50);
    ctx.lineTo(-14, -50);
    ctx.closePath();
    ctx.fill();
    // Iconic Pickelhaube Top Spike
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(-4, -68);
    ctx.lineTo(0, -86);
    ctx.lineTo(4, -68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-32, -34, 22, 8);
  } else if (arch === 'tsar_frost') {
    // Russian Tsar Frost: Fur-Trimmed Golden Monomakh Crown & Cryo Halberd
    drawCape('#1e3a8a');
    drawArmoredBody('#7f1d1d', '#7dd3fc', 1.12);
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(0, -55, 10, 0, Math.PI * 2);
    ctx.fill();
    // Fur Rim + Domed Monomakh Crown
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-13, -64, 26, 6);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -64, 10, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(-24, -74);
    ctx.stroke();
  } else if (arch === 'sun_wukong') {
    // China's Monkey King (Sun Wukong): Golden Cloud + Pheasant Plumes + Ruyi Staff!
    // Golden Nimbus Cloud
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(-12, 8, 18, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(12, 8, 18, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 4, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCape('#dc2626');
    drawArmoredBody('#b91c1c', '#facc15', 1.05);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -56, 10, 0, Math.PI * 2);
    ctx.fill();
    // Golden Headband + Twin Long Pheasant Plumes
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -61);
    ctx.lineTo(10, -61);
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-4, -64);
    ctx.quadraticCurveTo(-24, -92, -38, -74 + Math.sin(elapsed * 8) * 5);
    ctx.moveTo(4, -64);
    ctx.quadraticCurveTo(24, -92, 38, -74 + Math.cos(elapsed * 8) * 5);
    ctx.stroke();
    // Ruyi Jingu Bang Staff
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-32, -8);
    ctx.lineTo(28, -56);
    ctx.stroke();
  } else if (arch === 'maharaja_chakra') {
    // India's Maharaja Chakravarti: Jeweled Royal Turban + Spinning Chakra
    drawCape('#0f766e');
    drawArmoredBody('#f59e0b', '#fef08a', 1.1);
    // Jeweled Royal Turban
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(0, -62, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(0, -66, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Orbiting Golden Chakra Disc
    ctx.save();
    ctx.translate(-28, -32);
    ctx.rotate(elapsed * 9);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (arch === 'quetzal_luchador') {
    // Mexico's El Sol Quetzalcoatl: Feathered Serpent Crown + Luchador Mask
    drawCape('#15803d');
    drawArmoredBody('#16a34a', '#facc15', 1.12);
    // Feathered Plume Fan
    for (let f = -3; f <= 3; f++) {
      ctx.fillStyle = f % 2 === 0 ? '#10b981' : '#facc15';
      ctx.beginPath();
      ctx.ellipse(f * 8, -74 + Math.abs(f) * 3, 4, 15, f * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -56, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (arch === 'outback_hunter') {
    // Australia's Outback Croc-Titan: Wide Slouch Hat + Twin Boomerangs
    drawArmoredBody('#9a3412', '#4ade80', 1.12);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -55, 10, 0, Math.PI * 2);
    ctx.fill();
    // Iconic Australian Bush Slouch Hat
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-24, -64, 48, 5);
    ctx.fillRect(-12, -76, 24, 12);
    // Glowing Boomerang
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-28, -26);
    ctx.quadraticCurveTo(-40, -44, -22, -52);
    ctx.stroke();
  } else if (arch === 'admiral_yi') {
    // Korea's Cyber Admiral Yi: Traditional Joseon War Helm + Dragon Cannon
    drawCape('#581c87');
    drawArmoredBody('#1e1b4b', '#c084fc', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-22, -62, 44, 5);
    ctx.fillRect(-11, -76, 22, 14);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(-2, -84, 4, 10);
  } else if (arch === 'mountie_titan') {
    // Canada's Crimson Mountie Titan: Wide-Brimmed Stetson + Scarlet Coat + Maple Core
    drawArmoredBody('#dc2626', '#f8fafc', 1.18);
    // White Maple Core
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -30, 6, 0, Math.PI * 2);
    ctx.fill();
    // Iconic Mountie Stetson Hat
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-26, -64, 52, 5);
    ctx.beginPath();
    ctx.moveTo(-12, -64);
    ctx.lineTo(-6, -80);
    ctx.lineTo(6, -80);
    ctx.lineTo(12, -64);
    ctx.closePath();
    ctx.fill();
  } else if (arch === 'zeus_olympus') {
    // Greece's Zeus of Olympus: White Beard, Thunder Crown, Chlamys Cape & Lightning Bolt!
    drawCape('#f8fafc');
    drawArmoredBody('#e2e8f0', '#facc15', 1.15);
    // Head + Glowing White Beard
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, -56, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-9, -54);
    ctx.lineTo(0, -36);
    ctx.lineTo(9, -54);
    ctx.closePath();
    ctx.fill();
    // Blazing Lightning Bolt in Hand
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, -22);
    ctx.lineTo(-34, -40);
    ctx.lineTo(-24, -42);
    ctx.lineTo(-44, -64);
    ctx.stroke();
  } else if (arch === 'sultan_ottoman') {
    // Turkey's Sultan Barbaros: Ornate White-Gold Turban + Emerald Jewel + Curved Kilij Scimitar
    drawCape('#9f1239');
    drawArmoredBody('#be123c', '#facc15', 1.12);
    // Grand Ottoman Turban
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, -64, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(0, -69, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Curved Gilded Kilij Scimitar
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.quadraticCurveTo(-42, -32, -40, -58);
    ctx.stroke();
  } else if (arch === 'thor_viking') {
    // Norway's Thor Odinson: Winged Norse Helm, Braided Beard & Mjolnir Hammer!
    drawCape('#b91c1c');
    drawArmoredBody('#1e293b', '#38bdf8', 1.18);
    // Winged Norse Helmet
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -58, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-11, -58);
    ctx.lineTo(-26, -74);
    ctx.lineTo(-10, -64);
    ctx.moveTo(11, -58);
    ctx.lineTo(26, -74);
    ctx.lineTo(10, -64);
    ctx.fill();
    // Mjolnir Storm Hammer
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-36, -54, 18, 12);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-29, -42, 4, 18);
  } else {
    // Final Boss: Emperor Kronos Apex (Orbital Halo & Dual Singularity Scythes)
    drawCape('#7f1d1d');
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -68, 28, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawArmoredBody('#dc2626', '#fbbf24', 1.25);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(0, -62, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(-5, -62, 4, 2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(5, -62, 4, 2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 4;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * 16, -34);
      ctx.quadraticCurveTo(side * 42, -56, side * 34, -14 + Math.sin(elapsed * 8) * 6);
      ctx.stroke();
    }
  }
}

function drawSpiderHero(
  ctx: CanvasRenderingContext2D,
  rt: SpiderRuntimeState,
  suitId: SpiderSuitId,
) {
  const p = rt.player;
  const suit = SPIDER_SUITS[suitId];
  const flash = p.hitFlash > 0;
  const primary = flash ? '#ffffff' : suit.primaryColor;
  const secondary = flash ? '#ffffff' : suit.secondaryColor;
  const f = p.facing;

  const isRunning = p.grounded && Math.abs(p.vx) > 25;
  const isPerching = p.grounded && !isRunning && p.landingTimer <= 0;
  const isThreePoint = p.grounded && p.landingTimer > 0 && p.hardLanding;
  const isParkourCrouch = p.grounded && p.landingTimer > 0 && !p.hardLanding;
  const isWallRun = p.climbing && p.wallRunTimer > 0;
  const isZipping = p.zipActive && !p.climbing;
  const isAirborne = !p.grounded && !p.climbing && !p.swinging && !isZipping && !p.diving;
  const isAirRise = isAirborne && p.vy < -130;
  const isAirApex = isAirborne && p.vy >= -130 && p.vy <= 150;
  const isAirFall = isAirborne && p.vy > 150;
  const isVaulting = isAirborne && p.vaultTimer > 0;
  const isReleaseHero = isAirborne && p.releaseBoostTimer > 0;

  // Dynamic body vertical crouch & subtle breathing offset (keeps feet planted on rooftop!)
  const breathe = isPerching ? Math.sin(rt.elapsed * 3.5) * 1.4 : 0;
  const runBob = isRunning ? Math.abs(Math.sin(p.runCycle)) * -3.8 : 0;
  const crouchDrop = isThreePoint ? 19 : isPerching ? 16 + breathe : isParkourCrouch ? 14 : runBob;

  // Human-sized heroic proportions (~82px tall standing: feet at local +40 -> world p.y, crown at local -42.5)
  ctx.save();
  ctx.translate(p.x, p.y - 40 + crouchDrop);

  // Grounded contact shadow on rooftop
  if (p.grounded) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    const shadowY = 40 - crouchDrop;
    ctx.ellipse(0, shadowY, isThreePoint ? 24 : isPerching ? 21 : 18, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spider-Sense lightning arcs radiating above head
  if (rt.spiderSenseTimer > 0) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * 12, -46);
      ctx.lineTo(side * 24, -55);
      ctx.lineTo(side * 18, -61);
      ctx.lineTo(side * 33, -72);
      ctx.stroke();
    }
  }

  // Whole-body superhero tilt / rotation per state (upright, natural & never spinning)
  if (p.climbing) {
    const leanC = isWallRun ? (p.climbSide === 'left' ? 0.34 : -0.34) : (p.climbSide === 'left' ? 0.08 : -0.08);
    ctx.rotate(leanC);
  } else if (isZipping) {
    ctx.rotate(f * 0.48);
  } else if (p.diving) {
    ctx.rotate(f * 0.62);
  } else if (isVaulting) {
    ctx.rotate(f * 0.28);
  } else if (isReleaseHero) {
    ctx.rotate(f * 0.2);
  } else if (isAirborne) {
    // Bounded smooth human jump arc tilt
    ctx.rotate(Math.max(-0.32, Math.min(0.32, p.spinAngle)));
  } else if (p.swinging) {
    const lean = Math.max(-0.48, Math.min(0.48, p.vx * 0.00068));
    ctx.rotate(lean);
  } else if (isRunning) {
    ctx.rotate(f * Math.min(0.24, Math.abs(p.vx) * 0.00045));
  } else if (isThreePoint || isPerching || isParkourCrouch) {
    ctx.rotate(f * 0.24);
  }

  const legSwing = p.climbing
    ? Math.sin(p.climbCycle) * (isWallRun ? 15 : 11)
    : isRunning
      ? Math.sin(p.runCycle) * 18
      : p.swinging
        ? -9
        : 6;

  // Flowing glider wings / cyber cape (Gwen, 2099, Iron Spider)
  if (suit.hasCapeOrWings && !p.grounded && !p.climbing) {
    ctx.fillStyle = suit.accentGlow;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.moveTo(-f * 8, -18);
    ctx.lineTo(-f * 48, -2 + Math.sin(rt.elapsed * 10) * 6);
    ctx.lineTo(-f * 20, 14);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Helper to draw an athletic bent limb with suit boot/glove color
  const drawLeg = (
    hipX: number,
    hipY: number,
    kneeX: number,
    kneeY: number,
    footX: number,
    footY: number,
    isFront: boolean,
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isFront ? secondary : '#0f172a';
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();

    ctx.strokeStyle = primary;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.ellipse(footX + f * 3.5, footY - 1, 5.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawArm = (
    shX: number,
    shY: number,
    elX: number,
    elY: number,
    handX: number,
    handY: number,
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 5.8;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(elX, elY);
    ctx.stroke();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(elX, elY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(elX + (handX - elX) * 0.72, elY + (handY - elY) * 0.72, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(handX, handY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  };

  const footFloor = 38 - crouchDrop;

  // Back Leg (pose-specific realistic human anatomy)
  if (p.climbing) {
    drawLeg(-f * 1, 6, f * 12, 16 + legSwing * 0.45, f * 13, 30 + legSwing * 0.45, false);
  } else if (isThreePoint) {
    drawLeg(-f * 4, 6, -f * 13, footFloor - 2, -f * 26, footFloor - 1, false);
  } else if (isPerching || isParkourCrouch) {
    drawLeg(-f * 4, 6, -f * 14, 14, -f * 10, footFloor, false);
  } else if (isZipping || p.diving) {
    drawLeg(-f * 4, 6, -f * 15, 17, -f * 26, 28, false);
  } else if (isReleaseHero || isAirRise) {
    // Explosive ascent leap: back leg extended gracefully back & down
    drawLeg(-f * 3, 6, -f * 10, 21, -f * 17, 36, false);
  } else if (isAirApex || isVaulting) {
    // Iconic weightless mid-air crouch: knees coiled ready to act
    drawLeg(-f * 4, 6, -f * 13, 14, -f * 7, 26, false);
  } else if (isAirFall) {
    // Controlled landing descent: back leg bent reaching down for shock absorption
    drawLeg(-f * 3, 6, -f * 9, 20, -f * 6, 36, false);
  } else if (p.swinging) {
    drawLeg(-f * 3, 6, -f * 14, 21, -f * 24, 34, false);
  } else {
    const kneeBack = isRunning ? -f * 6 - legSwing * 0.55 : -f * 5 - legSwing * 0.55;
    drawLeg(-f * 3, 6, kneeBack, 22, -f * 8 - legSwing, footFloor, false);
  }

  // Back Arm
  if (p.climbing) {
    drawArm(f * 3, -17, f * 12, -16 + legSwing * 0.35, f * 13, -6 + legSwing * 0.45);
  } else if (isZipping) {
    drawArm(-f * 5, -18, f * 6, -24, f * 18, -32);
  } else if (p.diving) {
    drawArm(-f * 6, -17, -f * 16, -9, -f * 23, 0);
  } else if (isThreePoint) {
    drawArm(f * 5, -17, f * 14, -2, f * 15, footFloor);
  } else if (isPerching) {
    drawArm(-f * 4, -17, f * 6, -2, f * 10, footFloor);
  } else if (p.swinging) {
    drawArm(-f * 7, -17, -f * 18, -9, -f * 25, 0);
  } else if (isReleaseHero || isAirRise) {
    drawArm(-f * 6, -17, -f * 16, -8, -f * 24, 2);
  } else if (isAirApex) {
    drawArm(-f * 6, -17, -f * 16, -11, -f * 20, -2);
  } else if (isAirFall) {
    // Arms wide for balance preparing to stick the landing
    drawArm(-f * 6, -17, -f * 18, -14, -f * 26, -8);
  } else {
    drawArm(-f * 6, -17, -f * 13 - legSwing * 0.28, -4, -f * 11 - legSwing * 0.48, 8);
  }

  // Athletic Human Pelvis & Waist
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(-7.5, 0);
  ctx.lineTo(7.5, 0);
  ctx.lineTo(6, 10);
  ctx.lineTo(-6, 10);
  ctx.closePath();
  ctx.fill();

  // Muscular V-Taper Human Torso (shoulders wider than waist)
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(-11.5, -21);
  ctx.lineTo(11.5, -21);
  ctx.lineTo(7.5, 3);
  ctx.lineTo(-7.5, 3);
  ctx.closePath();
  ctx.fill();

  // Primary Suit Chest Panel & Belt
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(-9, -22);
  ctx.lineTo(9, -22);
  ctx.lineTo(6.5, 1);
  ctx.lineTo(0, 6);
  ctx.lineTo(-6.5, 1);
  ctx.closePath();
  ctx.fill();

  // Subtle shoulder caps
  ctx.beginPath();
  ctx.ellipse(-9, -19, 4.5, 4, -0.3, 0, Math.PI * 2);
  ctx.ellipse(9, -19, 4.5, 4, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Crisp Suit Web-Grid Lines on Chest
  if (!flash) {
    ctx.strokeStyle = 'rgba(9, 9, 11, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 5);
    ctx.moveTo(-8, -14);
    ctx.lineTo(8, -14);
    ctx.moveTo(-7, -7);
    ctx.lineTo(7, -7);
    ctx.stroke();
  }

  // Chest Spider Emblem
  ctx.fillStyle = suitId === 'classic' || suitId === 'symbiote' ? (suitId === 'symbiote' ? '#f8fafc' : '#09090b') : suit.accentGlow;
  ctx.beginPath();
  ctx.ellipse(f * 1.5, -11, 2.3, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.moveTo(f * 1.5, -12);
    ctx.lineTo(f * 1.5 + side * 5.2, -15.5);
    ctx.moveTo(f * 1.5, -10.5);
    ctx.lineTo(f * 1.5 + side * 5.6, -9);
  }
  ctx.stroke();

  // Front Leg
  if (p.climbing) {
    drawLeg(f * 2, 6, f * 13, 14 - legSwing * 0.45, f * 13, 28 - legSwing * 0.55, true);
  } else if (isThreePoint || isPerching || isParkourCrouch) {
    drawLeg(f * 3, 6, f * 16, 10, f * 11, footFloor, true);
  } else if (isZipping || p.diving) {
    drawLeg(f * 3, 6, f * 11, 14, -f * 4, 24, true);
  } else if (isAirRise || isReleaseHero) {
    // Signature Spider-Man jump: front knee tucked high toward chest!
    drawLeg(f * 3, 6, f * 16, 8, f * 7, 23, true);
  } else if (isAirApex || isVaulting) {
    // Poised mid-air Spider-Man crouch silhouette
    drawLeg(f * 3, 6, f * 16, 10, f * 9, 24, true);
  } else if (isAirFall) {
    // Front foot reaching down slightly ahead to absorb impact cleanly
    drawLeg(f * 3, 6, f * 12, 19, f * 8, 37, true);
  } else if (p.swinging) {
    drawLeg(f * 3, 6, f * 15, 14, f * 6, 28, true);
  } else {
    drawLeg(f * 3, 6, f * 6 + legSwing * 0.55, 22, f * 6 + legSwing, footFloor, true);
  }

  // Bio-electric Venom Surge aura for Miles Morales
  if (suit.bioElectric && (p.zipTimer > 0 || p.strikeCooldown > 0.1)) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -10, 28, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Neck
  ctx.fillStyle = primary;
  ctx.fillRect(-3.2, -27, 6.4, 6);

  // Heroic Adult Mask Head (oval human cranium & jaw)
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.ellipse(f * 1.5, -34, 6.8, 8.4, f * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Subtle mask web lines
  if (!flash) {
    ctx.strokeStyle = 'rgba(9, 9, 11, 0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(f * 1.5, -42.4);
    ctx.lineTo(f * 1.5, -25.8);
    ctx.moveTo(f * 1.5 - 6.4, -34);
    ctx.lineTo(f * 1.5 + 6.4, -34);
    ctx.stroke();
  }

  // Crisp Rim Highlight on Mask
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(f * 1.5, -34.5, 6.8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Expressive Angular Spider Lenses with Bold Black Border
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(f * 1.6, -34.2);
  ctx.quadraticCurveTo(f * 5.8, -39.5, f * 8.2, -35.8);
  ctx.quadraticCurveTo(f * 5.4, -31.8, f * 1.6, -34.2);
  ctx.fill();

  ctx.fillStyle = suit.eyeColor;
  ctx.beginPath();
  ctx.moveTo(f * 2.5, -34.4);
  ctx.quadraticCurveTo(f * 5.4, -38.1, f * 7.2, -35.6);
  ctx.quadraticCurveTo(f * 5.2, -32.9, f * 2.5, -34.4);
  ctx.fill();

  // Front Arm (hand-locked exactly to active swing/climb/zip web lines!)
  if (p.climbing) {
    drawArm(f * 5, -18, f * 12, -26 - legSwing * 0.35, f * 13, -38 - legSwing * 0.45);
  } else if (isZipping) {
    drawArm(f * 6, -18, f * 15, -24, f * 24, -30);
  } else if (p.diving) {
    drawArm(f * 6, -17, f * 14, -10, f * 20, -2);
  } else if (p.swinging) {
    drawArm(f * 6, -18, f * 13, -27, f * 17, -36);
  } else if (isThreePoint || isPerching) {
    drawArm(f * 5, -16, f * 12, -4, f * 17, footFloor - 2);
  } else if (isAirRise || isReleaseHero) {
    // Reaching upward/forward through the jump arc
    drawArm(f * 6, -18, f * 15, -24, f * 22, -31);
  } else if (isAirApex) {
    // Hand poised forward ready to shoot a web
    drawArm(f * 6, -18, f * 14, -14, f * 23, -17);
  } else if (isAirFall) {
    // Front arm out wide balancing for the landing
    drawArm(f * 6, -17, f * 17, -14, f * 25, -10);
  } else {
    drawArm(f * 6, -17, f * 13 + legSwing * 0.25, -6, f * 18 + legSwing * 0.38, -1);
  }

  ctx.restore();
}

export type SharedSpiderFightPose =
  | 'idle'
  | 'walk_f'
  | 'walk_b'
  | 'crouch'
  | 'jump'
  | 'dash'
  | 'block'
  | 'light'
  | 'heavy'
  | 'kick'
  | 'special'
  | 'super'
  | 'hit'
  | 'knockdown'
  | 'victory';

export interface SharedSpiderDrawOptions {
  x: number;
  y: number;
  facing: 1 | -1;
  suitId: SpiderSuitId;
  pose: SharedSpiderFightPose;
  elapsed: number;
  hitFlash?: number;
  scale?: number;
  alpha?: number;
  progress?: number; // 0..1 within current attack animation
  superAura?: boolean;
  spiderSense?: boolean;
}

/**
 * Renders the exact Spider-Man hero anatomy from Spider-Man 2.5D for reuse
 * in Heroes Fighter (same mask, expressive lenses, web-grid, spider emblem,
 * athletic V-torso, wrist shooters, boots, cape/wings, and bio-electric aura).
 */
export function drawSpiderManExactPose(
  ctx: CanvasRenderingContext2D,
  opts: SharedSpiderDrawOptions,
): void {
  const {
    x,
    y,
    facing: f,
    suitId,
    pose,
    elapsed,
    hitFlash = 0,
    scale = 1,
    alpha = 1,
    progress = 0,
    superAura = false,
    spiderSense = false,
  } = opts;

  const suit = SPIDER_SUITS[suitId] ?? SPIDER_SUITS.classic;
  const flash = hitFlash > 0;
  const primary = flash ? '#ffffff' : suit.primaryColor;
  const secondary = flash ? '#ffffff' : suit.secondaryColor;

  const breathe = pose === 'idle' ? Math.sin(elapsed * 4.5) * 1.8 : 0;
  const walkCycle = elapsed * 12;
  const legSwing =
    pose === 'walk_f'
      ? Math.sin(walkCycle) * 17
      : pose === 'walk_b'
        ? -Math.sin(walkCycle) * 15
        : 0;
  const punchThrust = Math.sin(Math.min(1, progress) * Math.PI);
  const crouchDrop =
    pose === 'crouch'
      ? 18
      : pose === 'block'
        ? 8
        : pose === 'idle'
          ? 5 + breathe
          : pose === 'knockdown'
            ? 30
            : pose === 'walk_f' || pose === 'walk_b'
              ? Math.abs(Math.sin(walkCycle)) * -3.2
              : 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Move origin to torso center (~40px above ground feet)
  ctx.translate(0, -40 + crouchDrop);

  // Knockdown lies flat on the rooftop
  if (pose === 'knockdown') {
    ctx.rotate(-f * 1.48);
  } else if (pose === 'dash') {
    ctx.rotate(f * 0.42);
  } else if (pose === 'heavy') {
    ctx.rotate(f * (0.22 * punchThrust));
  } else if (pose === 'kick') {
    ctx.rotate(-f * (0.22 * punchThrust));
  } else if (pose === 'super') {
    ctx.rotate(f * 0.34);
  } else if (pose === 'hit') {
    ctx.rotate(-f * 0.28);
  } else if (pose === 'walk_f') {
    ctx.rotate(f * 0.12);
  } else if (pose === 'walk_b') {
    ctx.rotate(-f * 0.08);
  } else if (pose === 'idle') {
    ctx.rotate(f * 0.08);
  } else if (pose === 'crouch') {
    ctx.rotate(f * 0.2);
  }

  // Spider-Sense lightning arcs radiating above head
  if (spiderSense || pose === 'block' || superAura) {
    ctx.strokeStyle = superAura ? suit.accentGlow : '#facc15';
    ctx.lineWidth = superAura ? 3.2 : 2.6;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * 12, -46);
      ctx.lineTo(side * 24, -55);
      ctx.lineTo(side * 18, -61);
      ctx.lineTo(side * 33, -72);
      ctx.stroke();
    }
  }

  // Flowing glider wings / cyber cape (Gwen, 2099, Iron Spider)
  if (suit.hasCapeOrWings) {
    ctx.fillStyle = suit.accentGlow;
    ctx.globalAlpha = alpha * 0.54;
    ctx.beginPath();
    ctx.moveTo(-f * 8, -18);
    ctx.lineTo(-f * 48, -2 + Math.sin(elapsed * 10) * 6);
    ctx.lineTo(-f * 20, 14);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = alpha;
  }

  const drawLeg = (
    hipX: number,
    hipY: number,
    kneeX: number,
    kneeY: number,
    footX: number,
    footY: number,
    isFront: boolean,
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isFront ? secondary : '#0f172a';
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();

    ctx.strokeStyle = primary;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.ellipse(footX + f * 3.5, footY - 1, 5.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawArm = (
    shX: number,
    shY: number,
    elX: number,
    elY: number,
    handX: number,
    handY: number,
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 5.8;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(elX, elY);
    ctx.stroke();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(elX, elY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(elX + (handX - elX) * 0.72, elY + (handY - elY) * 0.72, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(handX, handY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  };

  const footFloor = 38 - crouchDrop;

  // Back Leg
  if (pose === 'crouch') {
    drawLeg(-f * 4, 6, -f * 15, 13, -f * 14, footFloor, false);
  } else if (pose === 'jump') {
    drawLeg(-f * 3, 6, -f * 11, 18, -f * 16, 32, false);
  } else if (pose === 'kick') {
    drawLeg(-f * 3, 6, -f * 5, 22, -f * 8, footFloor, false);
  } else if (pose === 'super' || pose === 'dash') {
    drawLeg(-f * 4, 6, -f * 15, 18, -f * 26, 28, false);
  } else if (pose === 'idle') {
    drawLeg(-f * 4, 6, -f * 11, 22, -f * 15, footFloor, false);
  } else if (pose === 'block') {
    drawLeg(-f * 4, 6, -f * 12, 20, -f * 16, footFloor, false);
  } else if (pose === 'hit') {
    drawLeg(-f * 3, 6, -f * 12, 21, -f * 18, footFloor, false);
  } else if (pose === 'victory') {
    drawLeg(-f * 3, 6, -f * 8, 22, -f * 10, footFloor, false);
  } else {
    drawLeg(-f * 3, 6, -f * 6 - legSwing * 0.55, 22, -f * 8 - legSwing, footFloor, false);
  }

  // Back Arm
  if (pose === 'block') {
    drawArm(-f * 4, -17, f * 8, -22, f * 10, -34);
  } else if (pose === 'light') {
    drawArm(-f * 5, -17, -f * 12, -10, -f * 4, -16);
  } else if (pose === 'heavy') {
    drawArm(-f * 5, -17, -f * 18, -14, -f * 22, -4);
  } else if (pose === 'special') {
    drawArm(-f * 5, -17, f * 8, -18, f * 22, -18);
  } else if (pose === 'super') {
    drawArm(-f * 5, -17, f * 16, -24, f * 32, -28);
  } else if (pose === 'victory') {
    drawArm(-f * 5, -17, -f * 12, -26, -f * 14, -42);
  } else {
    drawArm(-f * 6, -17, -f * 13 - legSwing * 0.28, -9, -f * 6 - legSwing * 0.4, -17);
  }

  // Athletic Human Pelvis & Waist
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(-7.5, 0);
  ctx.lineTo(7.5, 0);
  ctx.lineTo(6, 10);
  ctx.lineTo(-6, 10);
  ctx.closePath();
  ctx.fill();

  // Muscular V-Taper Human Torso
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(-11.5, -21);
  ctx.lineTo(11.5, -21);
  ctx.lineTo(7.5, 3);
  ctx.lineTo(-7.5, 3);
  ctx.closePath();
  ctx.fill();

  // Primary Suit Chest Panel & Belt
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(-9, -22);
  ctx.lineTo(9, -22);
  ctx.lineTo(6.5, 1);
  ctx.lineTo(0, 6);
  ctx.lineTo(-6.5, 1);
  ctx.closePath();
  ctx.fill();

  // Subtle shoulder caps
  ctx.beginPath();
  ctx.ellipse(-9, -19, 4.5, 4, -0.3, 0, Math.PI * 2);
  ctx.ellipse(9, -19, 4.5, 4, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Crisp Suit Web-Grid Lines on Chest
  if (!flash) {
    ctx.strokeStyle = 'rgba(9, 9, 11, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 5);
    ctx.moveTo(-8, -14);
    ctx.lineTo(8, -14);
    ctx.moveTo(-7, -7);
    ctx.lineTo(7, -7);
    ctx.stroke();
  }

  // Chest Spider Emblem
  ctx.fillStyle =
    suitId === 'classic' || suitId === 'symbiote'
      ? suitId === 'symbiote'
        ? '#f8fafc'
        : '#09090b'
      : suit.accentGlow;
  ctx.beginPath();
  ctx.ellipse(f * 1.5, -11, 2.3, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.moveTo(f * 1.5, -12);
    ctx.lineTo(f * 1.5 + side * 5.2, -15.5);
    ctx.moveTo(f * 1.5, -10.5);
    ctx.lineTo(f * 1.5 + side * 5.6, -9);
  }
  ctx.stroke();

  // Front Leg
  if (pose === 'crouch') {
    drawLeg(f * 3, 6, f * 16, 10, f * 12, footFloor, true);
  } else if (pose === 'jump') {
    drawLeg(f * 3, 6, f * 16, 9, f * 8, 24, true);
  } else if (pose === 'kick') {
    // Explosive high Spider-Man roundhouse kick!
    const ext = 0.35 + 0.65 * punchThrust;
    drawLeg(f * 3, 6, f * (14 * ext + 4), -2 * ext + 6, f * (34 * ext + 6), -8 * ext + 6, true);
  } else if (pose === 'super') {
    drawLeg(f * 3, 6, f * 15, 8, f * 26, 2, true);
  } else if (pose === 'dash') {
    drawLeg(f * 3, 6, f * 12, 14, -f * 4, 24, true);
  } else if (pose === 'idle') {
    drawLeg(f * 3, 6, f * 11, 22, f * 12, footFloor, true);
  } else if (pose === 'block') {
    drawLeg(f * 3, 6, f * 12, 20, f * 12, footFloor, true);
  } else if (pose === 'victory') {
    drawLeg(f * 3, 6, f * 10, 22, f * 11, footFloor, true);
  } else {
    drawLeg(f * 3, 6, f * 6 + legSwing * 0.55, 22, f * 6 + legSwing, footFloor, true);
  }

  // Bio-electric Venom Surge aura for Miles Morales or Super Surge
  if (suit.bioElectric || superAura) {
    ctx.strokeStyle = superAura ? suit.accentGlow : '#facc15';
    ctx.lineWidth = superAura ? 2.6 : 1.6;
    ctx.globalAlpha = alpha * (superAura ? 0.78 : 0.45);
    ctx.beginPath();
    ctx.arc(0, -10, 30 + Math.sin(elapsed * 22) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }

  // Neck
  ctx.fillStyle = primary;
  ctx.fillRect(-3.2, -27, 6.4, 6);

  // Heroic Adult Mask Head (oval human cranium & jaw)
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.ellipse(f * 1.5, -34, 6.8, 8.4, f * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Subtle mask web lines
  if (!flash) {
    ctx.strokeStyle = 'rgba(9, 9, 11, 0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(f * 1.5, -42.4);
    ctx.lineTo(f * 1.5, -25.8);
    ctx.moveTo(f * 1.5 - 6.4, -34);
    ctx.lineTo(f * 1.5 + 6.4, -34);
    ctx.stroke();
  }

  // Crisp Rim Highlight on Mask
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(f * 1.5, -34.5, 6.8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Expressive Angular Spider Lenses with Bold Black Border
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(f * 1.6, -34.2);
  ctx.quadraticCurveTo(f * 5.8, -39.5, f * 8.2, -35.8);
  ctx.quadraticCurveTo(f * 5.4, -31.8, f * 1.6, -34.2);
  ctx.fill();

  ctx.fillStyle = suit.eyeColor;
  ctx.beginPath();
  ctx.moveTo(f * 2.5, -34.4);
  ctx.quadraticCurveTo(f * 5.4, -38.1, f * 7.2, -35.6);
  ctx.quadraticCurveTo(f * 5.2, -32.9, f * 2.5, -34.4);
  ctx.fill();

  // Front Arm
  if (pose === 'light') {
    const ext = 0.3 + 0.7 * punchThrust;
    drawArm(f * 6, -18, f * (15 + 7 * ext), -17, f * (20 + 18 * ext), -17);
  } else if (pose === 'heavy') {
    const ext = 0.25 + 0.75 * punchThrust;
    drawArm(f * 6, -18, f * (15 + 8 * ext), -20, f * (19 + 21 * ext), -26 * ext - 10);
  } else if (pose === 'special') {
    drawArm(f * 6, -18, f * 18, -16, f * 32, -16);
  } else if (pose === 'super') {
    drawArm(f * 6, -18, f * 20, -14, f * 36, -18);
  } else if (pose === 'block') {
    drawArm(f * 5, -18, f * 12, -20, f * 13, -34);
  } else if (pose === 'crouch') {
    drawArm(f * 5, -16, f * 12, -4, f * 17, footFloor - 2);
  } else if (pose === 'kick') {
    drawArm(f * 5, -17, -f * 4, -10, -f * 14, -12);
  } else if (pose === 'hit') {
    drawArm(f * 5, -17, f * 12, -24, f * 6, -34);
  } else if (pose === 'victory') {
    drawArm(f * 5, -18, f * 12, -28, f * 15, -45);
  } else if (pose === 'idle') {
    drawArm(f * 6, -17, f * 14, -12, f * 19, -20);
  } else {
    drawArm(f * 6, -17, f * 13 + legSwing * 0.25, -11, f * 18 + legSwing * 0.3, -18);
  }

  ctx.restore();
}
