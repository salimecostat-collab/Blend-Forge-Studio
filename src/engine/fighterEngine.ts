import {
  FighterAction,
  FighterDifficulty,
  FighterEntity,
  FighterHudSnapshot,
  FighterId,
  FighterInputState,
  FighterMode,
  FighterProjectile,
  FighterRuntimeState,
  FighterStageId,
} from '../types/fighter';
import { SpiderSuitId } from '../types/spider';
import {
  ARCADE_LADDER,
  DIFFICULTY_PARAMS,
  FIGHTER_MAP,
  STAGE_MAP,
} from './fighterPresets';
import { drawSpiderManExactPose } from './spiderEngine';

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const GROUND_Y = 556;
const GRAVITY = 2100;
const STAGE_LEFT = 86;
const STAGE_RIGHT = ARENA_WIDTH - 86;
const ROUND_TIME = 99;
const ROUNDS_TO_WIN = 2;

export function emptyFighterInput(): FighterInputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    light: false,
    heavy: false,
    kick: false,
    special: false,
    super: false,
    dash: false,
  };
}

function createFighter(slot: 0 | 1, id: FighterId, roundsWon = 0): FighterEntity {
  const spec = FIGHTER_MAP[id];
  return {
    slot,
    id,
    x: slot === 0 ? ARENA_WIDTH * 0.34 : ARENA_WIDTH * 0.66,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: slot === 0 ? 1 : -1,
    hp: spec.maxHp,
    displayHp: spec.maxHp,
    maxHp: spec.maxHp,
    superMeter: 40,
    roundsWon,
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    attackHitDone: false,
    hitStun: 0,
    blockStun: 0,
    hitFlash: 0,
    invulnTimer: 0,
    grounded: true,
    crouching: false,
    dashCooldown: 0,
    specialCooldown: 0,
    comboCount: 0,
    comboTimer: 0,
    animTime: slot * 1.4,
    aiThinkTimer: 0.2,
    aiPlan: 'approach',
    afterimages: [],
    prevLight: false,
    prevHeavy: false,
    prevKick: false,
    prevSpecial: false,
    prevSuper: false,
    prevDash: false,
    prevUp: false,
  };
}

function createAmbientDrops() {
  return Array.from({ length: 85 }, () => ({
    x: Math.random() * ARENA_WIDTH,
    y: Math.random() * ARENA_HEIGHT,
    len: 12 + Math.random() * 18,
    speed: 580 + Math.random() * 340,
  }));
}

export function createFighterRuntime(
  p1Id: FighterId = 'spiderman',
  p2Id: FighterId = 'batman',
  stageId: FighterStageId = 'gotham_rooftop',
  mode: FighterMode = 'vs_ai',
  difficulty: FighterDifficulty = 'normal',
): FighterRuntimeState {
  const arcadeOrder = ARCADE_LADDER.filter((id) => id !== p1Id);
  if (!arcadeOrder.includes('thanos') && p1Id !== 'thanos') arcadeOrder.push('thanos');
  const resolvedP2 = mode === 'arcade' ? arcadeOrder[0] ?? 'batman' : p2Id;

  return {
    phase: 'SELECT',
    mode,
    difficulty,
    stageId,
    round: 1,
    roundTimer: ROUND_TIME,
    phaseTimer: 0,
    bannerText: '',
    bannerSub: '',
    winnerSlot: null,
    hitStop: 0,
    screenShake: 0,
    superFlashTimer: 0,
    superFlashColor: '#facc15',
    superFlashOwner: null,
    superFlashName: '',
    elapsed: 0,
    nextProjectileId: 1,
    camX: ARENA_WIDTH / 2,
    camZoom: 1,
    arcadeIndex: 0,
    arcadeOrder,
    score: 0,
    fighters: [createFighter(0, p1Id), createFighter(1, resolvedP2)],
    projectiles: [],
    particles: [],
    floatingTexts: [],
    rainDrops: createAmbientDrops(),
    sfxQueue: [],
    koSlowMo: 0,
  };
}

export function startFighterMatch(rt: FighterRuntimeState): void {
  const p1Id = rt.fighters[0].id;
  const p2Id =
    rt.mode === 'arcade' ? rt.arcadeOrder[rt.arcadeIndex] ?? 'batman' : rt.fighters[1].id;
  rt.fighters = [createFighter(0, p1Id, 0), createFighter(1, p2Id, 0)];
  rt.round = 1;
  rt.roundTimer = ROUND_TIME;
  rt.phase = 'INTRO';
  rt.phaseTimer = 1.6;
  rt.bannerText = `Round ${rt.round}`;
  rt.bannerSub = `${FIGHTER_MAP[p1Id].name} vs ${FIGHTER_MAP[p2Id].name}`;
  rt.winnerSlot = null;
  rt.projectiles = [];
  rt.particles = [];
  rt.floatingTexts = [];
  rt.hitStop = 0;
  rt.screenShake = 0;
  rt.superFlashTimer = 0;
  rt.koSlowMo = 0;
  rt.sfxQueue.push('roundBell');
}

export function nextArcadeStage(rt: FighterRuntimeState): void {
  rt.arcadeIndex = Math.min(rt.arcadeOrder.length - 1, rt.arcadeIndex + 1);
  const stageIds: FighterStageId[] = [
    'gotham_rooftop',
    'suzaku_castle',
    'brooklyn_bridge',
    'shadaloo_base',
    'metropolis_skyline',
    'asgard_bifrost',
    'titan_ruins',
  ];
  rt.stageId = stageIds[rt.arcadeIndex % stageIds.length];
  startFighterMatch(rt);
}

function startNextRound(rt: FighterRuntimeState): void {
  const [p1, p2] = rt.fighters;
  rt.round += 1;
  rt.fighters = [
    createFighter(0, p1.id, p1.roundsWon),
    createFighter(1, p2.id, p2.roundsWon),
  ];
  rt.fighters[0].superMeter = Math.min(100, Math.max(35, p1.superMeter * 0.72));
  rt.fighters[1].superMeter = Math.min(100, Math.max(35, p2.superMeter * 0.72));
  rt.roundTimer = ROUND_TIME;
  rt.phase = 'INTRO';
  rt.phaseTimer = 1.4;
  rt.bannerText = `Round ${rt.round}`;
  rt.bannerSub = 'Fight!';
  rt.winnerSlot = null;
  rt.projectiles = [];
  rt.particles = [];
  rt.floatingTexts = [];
  rt.koSlowMo = 0;
  rt.sfxQueue.push('roundBell');
}

export function getFighterHudSnapshot(rt: FighterRuntimeState): FighterHudSnapshot {
  const [p1, p2] = rt.fighters;
  const s1 = FIGHTER_MAP[p1.id];
  const s2 = FIGHTER_MAP[p2.id];
  return {
    phase: rt.phase,
    mode: rt.mode,
    stageId: rt.stageId,
    round: rt.round,
    roundTimer: Math.max(0, Math.ceil(rt.roundTimer)),
    bannerText: rt.bannerText,
    bannerSub: rt.bannerSub,
    winnerSlot: rt.winnerSlot,
    arcadeIndex: rt.arcadeIndex,
    arcadeTotal: rt.arcadeOrder.length,
    score: rt.score,
    p1: {
      id: p1.id,
      name: s1.name,
      universe: s1.universe,
      hp: Math.max(0, Math.round(p1.hp)),
      displayHp: Math.max(0, p1.displayHp),
      maxHp: p1.maxHp,
      superMeter: Math.round(p1.superMeter),
      roundsWon: p1.roundsWon,
      comboCount: p1.comboCount,
    },
    p2: {
      id: p2.id,
      name: s2.name,
      universe: s2.universe,
      hp: Math.max(0, Math.round(p2.hp)),
      displayHp: Math.max(0, p2.displayHp),
      maxHp: p2.maxHp,
      superMeter: Math.round(p2.superMeter),
      roundsWon: p2.roundsWon,
      comboCount: p2.comboCount,
    },
  };
}

function spawnBurst(
  rt: FighterRuntimeState,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 280,
  ring = false,
  sparks = false,
) {
  if (ring) {
    rt.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 18,
      color,
      alpha: 0.96,
      life: 0.25,
      maxLife: 0.25,
      gravity: 0,
      ring: true,
    });
  }
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.9);
    rt.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 45,
      size: sparks ? 10 + Math.random() * 14 : 3 + Math.random() * 5,
      color,
      alpha: 1,
      life: 0.2 + Math.random() * 0.22,
      maxLife: 0.42,
      gravity: sparks ? 140 : 520,
      spark: sparks && i % 2 === 0,
    });
  }
}

function spawnText(
  rt: FighterRuntimeState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
) {
  rt.floatingTexts.push({
    x,
    y,
    vy: -82,
    text,
    color,
    life: 0.85,
    maxLife: 0.85,
    scale,
  });
}

function isAttackAction(action: FighterAction): boolean {
  return (
    action === 'light' ||
    action === 'heavy' ||
    action === 'kick' ||
    action === 'special' ||
    action === 'super'
  );
}

function computeAiInput(
  rt: FighterRuntimeState,
  ai: FighterEntity,
  opp: FighterEntity,
): FighterInputState {
  const inp = emptyFighterInput();
  const params = DIFFICULTY_PARAMS[rt.difficulty];
  const dist = Math.abs(opp.x - ai.x);
  const towardLeft = opp.x < ai.x;

  ai.aiThinkTimer -= 0.016;
  if (ai.aiThinkTimer <= 0) {
    ai.aiThinkTimer = (params.reactionMs / 1000) * (0.7 + Math.random() * 0.6);
    const r = Math.random();
    if (isAttackAction(opp.action) && dist < 195 && r < params.blockChance) {
      ai.aiPlan = 'guard';
    } else if (dist > 340) {
      ai.aiPlan = r < 0.48 ? 'zone' : r < 0.74 ? 'approach' : 'jump_in';
    } else if (dist < 145) {
      ai.aiPlan = r < params.aggression ? 'pressure' : 'retreat';
    } else {
      ai.aiPlan = r < 0.54 ? 'approach' : r < 0.78 ? 'zone' : 'jump_in';
    }
  }

  const incomingProj = rt.projectiles.find(
    (p) => p.owner !== ai.slot && Math.abs(p.x - ai.x) < 175 && Math.abs(p.y - (ai.y - 70)) < 110,
  );
  if (incomingProj && Math.random() < params.blockChance) {
    if (Math.random() < 0.5) inp.up = true;
    else inp.block = true;
  }

  if (ai.superMeter >= 100 && dist < 460 && Math.random() < params.superChance * 0.08) {
    inp.super = true;
    return inp;
  }

  switch (ai.aiPlan) {
    case 'guard':
      inp.block = true;
      break;
    case 'approach':
      if (towardLeft) inp.left = true;
      else inp.right = true;
      if (dist < 165 && Math.random() < params.aggression * 0.14) inp.light = true;
      break;
    case 'retreat':
      if (towardLeft) inp.right = true;
      else inp.left = true;
      if (dist > 175 && Math.random() < 0.12) inp.special = true;
      break;
    case 'jump_in':
      if (towardLeft) inp.left = true;
      else inp.right = true;
      if (ai.grounded) inp.up = true;
      else if (dist < 155) inp.kick = true;
      break;
    case 'zone':
      if (ai.specialCooldown <= 0 && Math.random() < 0.19) inp.special = true;
      else if (dist > 520) {
        if (towardLeft) inp.left = true;
        else inp.right = true;
      }
      break;
    case 'pressure': {
      const r = Math.random();
      if (r < 0.09) inp.light = true;
      else if (r < 0.16) inp.heavy = true;
      else if (r < 0.22) inp.kick = true;
      else if (r < 0.25 && ai.specialCooldown <= 0) inp.special = true;
      else if (dist > 110) {
        if (towardLeft) inp.left = true;
        else inp.right = true;
      }
      break;
    }
  }
  return inp;
}

function fireProjectile(rt: FighterRuntimeState, f: FighterEntity, isSuper: boolean) {
  const spec = FIGHTER_MAP[f.id];
  const speed = isSuper
    ? 1020
    : spec.projectileKind === 'speed_bolt' || spec.projectileKind === 'omega_beam'
      ? 980
      : spec.projectileKind === 'batarang' || spec.projectileKind === 'shield' || spec.projectileKind === 'card'
        ? 860
        : 780;
  const dir = f.facing;
  const spawnX = f.x + dir * 56;
  const spawnY = f.y - (f.crouching ? 56 : 86);
  const damage = isSuper ? 195 * spec.power : 86 * spec.power;

  const p: FighterProjectile = {
    id: rt.nextProjectileId++,
    owner: f.slot,
    kind: spec.projectileKind,
    x: spawnX,
    y: spawnY,
    vx: dir * speed,
    vy: (spec.projectileKind === 'pumpkin' || spec.projectileKind === 'mallet_boom') && !isSuper ? -280 : 0,
    radius: isSuper ? 40 : spec.projectileKind === 'hadouken' || spec.projectileKind === 'power_wave' || spec.projectileKind === 'shock_boulder' || spec.projectileKind === 'psycho_orb' ? 24 : 18,
    damage,
    color: spec.accentColor,
    accent: spec.primaryColor,
    life: isSuper ? 1.85 : 1.65,
    rot: 0,
    isSuper,
    gravity: (spec.projectileKind === 'pumpkin' || spec.projectileKind === 'mallet_boom') && !isSuper ? 720 : 0,
  };
  rt.projectiles.push(p);

  if (spec.projectileKind === 'web') rt.sfxQueue.push('web');
  else if (
    spec.projectileKind === 'batarang' ||
    spec.projectileKind === 'card' ||
    spec.projectileKind === 'shield'
  )
    rt.sfxQueue.push('batarang');
  else if (
    spec.projectileKind === 'mjolnir' ||
    spec.projectileKind === 'speed_bolt' ||
    spec.projectileKind === 'lightning_orb'
  )
    rt.sfxQueue.push('lightning');
  else if (spec.projectileKind === 'pumpkin' || spec.projectileKind === 'mallet_boom')
    rt.sfxQueue.push('explosion');
  else rt.sfxQueue.push('energy');

  if (
    isSuper &&
    (f.id === 'spiderman' ||
      f.id === 'joker' ||
      f.id === 'batman' ||
      f.id === 'ryu' ||
      f.id === 'ken' ||
      f.id === 'akuma' ||
      f.id === 'darkseid' ||
      f.id === 'thanos')
  ) {
    for (const dy of [-30, 30]) {
      rt.projectiles.push({
        ...p,
        id: rt.nextProjectileId++,
        y: spawnY + dy,
        vy: dy * 3.1,
        damage: damage * 0.45,
        radius: 22,
      });
    }
  }
}

function applyHit(
  rt: FighterRuntimeState,
  attacker: FighterEntity,
  defender: FighterEntity,
  baseDamage: number,
  knockX: number,
  knockY: number,
  isHeavy: boolean,
  isSuper: boolean,
) {
  if (defender.invulnTimer > 0) return;

  const atkSpec = FIGHTER_MAP[attacker.id];
  const defSpec = FIGHTER_MAP[defender.id];
  const hitX = (attacker.x + defender.x) / 2;
  const hitY = Math.min(attacker.y, defender.y) - 82;

  const isBlocking = defender.action === 'block' && !isSuper;
  const rawDmg = (baseDamage * atkSpec.power) / defSpec.defense;

  if (isBlocking) {
    const chip = Math.max(4, rawDmg * 0.16);
    defender.hp = Math.max(1, defender.hp - chip);
    defender.vx = attacker.facing * Math.abs(knockX) * 0.48;
    defender.blockStun = isHeavy ? 0.2 : 0.12;
    defender.superMeter = Math.min(100, defender.superMeter + 6);
    attacker.superMeter = Math.min(100, attacker.superMeter + 5);
    rt.hitStop = 0.04;
    rt.screenShake = Math.max(rt.screenShake, 4.5);
    spawnBurst(rt, hitX, hitY, '#38bdf8', 11, 230, true, true);
    spawnText(rt, defender.x, defender.y - 148, 'BLOCK', '#7dd3fc', 0.95);
    rt.sfxQueue.push('block');
    return;
  }

  const comboScale = Math.max(0.55, 1 - attacker.comboCount * 0.06);
  const dmg = Math.max(8, Math.round(rawDmg * comboScale));
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.hitFlash = 0.14;
  defender.hitStun = isSuper ? 0.48 : isHeavy ? 0.34 : 0.2;
  defender.action = isSuper || (isHeavy && !defender.grounded) ? 'knockdown' : 'hit';
  defender.actionTimer = 0;
  defender.actionDuration = defender.hitStun;
  defender.vx = attacker.facing * Math.abs(knockX);
  if (knockY < 0 || !defender.grounded) {
    defender.vy = knockY;
    defender.grounded = false;
  }

  attacker.comboCount += 1;
  attacker.comboTimer = 1.5;
  attacker.superMeter = Math.min(100, attacker.superMeter + (isHeavy ? 13 : 9));
  defender.superMeter = Math.min(100, defender.superMeter + (isHeavy ? 10 : 7));
  if (attacker.slot === 0) rt.score += dmg * (1 + Math.min(4, Math.floor(attacker.comboCount / 2)));

  rt.hitStop = isSuper ? 0.12 : isHeavy ? 0.075 : 0.036;
  rt.screenShake = Math.max(rt.screenShake, isSuper ? 24 : isHeavy ? 13 : 5.5);

  const fxColor = isSuper ? atkSpec.accentColor : isHeavy ? '#fbbf24' : '#f8fafc';
  spawnBurst(
    rt,
    hitX,
    hitY,
    fxColor,
    isSuper ? 30 : isHeavy ? 18 : 11,
    isSuper ? 460 : 300,
    true,
    isHeavy || isSuper,
  );
  spawnText(
    rt,
    defender.x + (Math.random() - 0.5) * 20,
    defender.y - 155,
    isSuper ? `${dmg}!` : `${dmg}`,
    isSuper ? '#fde047' : isHeavy ? '#fb923c' : '#f8fafc',
    isSuper ? 1.5 : isHeavy ? 1.18 : 0.94,
  );
  if (attacker.comboCount >= 2) {
    spawnText(
      rt,
      attacker.x,
      attacker.y - 178,
      `${attacker.comboCount} HIT`,
      '#fde047',
      1.0 + Math.min(0.5, attacker.comboCount * 0.07),
    );
  }

  rt.sfxQueue.push(isSuper ? 'superHit' : isHeavy ? 'heavyHit' : 'lightHit');
}

function updateFighter(
  rt: FighterRuntimeState,
  f: FighterEntity,
  opp: FighterEntity,
  inp: FighterInputState,
  dt: number,
) {
  const spec = FIGHTER_MAP[f.id];
  f.animTime += dt;
  f.hitFlash = Math.max(0, f.hitFlash - dt);
  f.invulnTimer = Math.max(0, f.invulnTimer - dt);
  f.dashCooldown = Math.max(0, f.dashCooldown - dt);
  f.specialCooldown = Math.max(0, f.specialCooldown - dt);

  if (f.comboTimer > 0) {
    f.comboTimer -= dt;
    if (f.comboTimer <= 0) f.comboCount = 0;
  }

  if (f.displayHp > f.hp) f.displayHp = Math.max(f.hp, f.displayHp - 360 * dt);
  else f.displayHp = f.hp;

  for (let i = f.afterimages.length - 1; i >= 0; i--) {
    f.afterimages[i].alpha -= dt * 3.8;
    if (f.afterimages[i].alpha <= 0) f.afterimages.splice(i, 1);
  }

  if (rt.phase !== 'FIGHT') {
    if (f.action !== 'victory' && f.action !== 'knockdown') f.action = 'idle';
    f.vx *= 0.85;
    if (!f.grounded) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.grounded = true;
      }
    }
    return;
  }

  if (f.grounded && !isAttackAction(f.action) && f.hitStun <= 0) {
    f.facing = opp.x >= f.x ? 1 : -1;
  }

  const lightTrig = inp.light && !f.prevLight;
  const heavyTrig = inp.heavy && !f.prevHeavy;
  const kickTrig = inp.kick && !f.prevKick;
  const specialTrig = inp.special && !f.prevSpecial;
  const superTrig = inp.super && !f.prevSuper;
  const dashTrig = inp.dash && !f.prevDash;
  const upTrig = inp.up && !f.prevUp;

  f.prevLight = inp.light;
  f.prevHeavy = inp.heavy;
  f.prevKick = inp.kick;
  f.prevSpecial = inp.special;
  f.prevSuper = inp.super;
  f.prevDash = inp.dash;
  f.prevUp = inp.up;

  if (f.hitStun > 0) {
    f.hitStun -= dt;
    f.vx *= 0.88;
    if (f.hitStun <= 0) f.action = f.grounded ? 'idle' : 'jump';
  } else if (f.blockStun > 0) {
    f.blockStun -= dt;
    f.vx *= 0.84;
    f.action = 'block';
    if (f.blockStun <= 0) f.action = 'idle';
  } else {
    const busy = isAttackAction(f.action) || f.action === 'dash';
    const canCancel =
      (f.action === 'light' && f.actionTimer > f.actionDuration * 0.4) ||
      ((f.action === 'heavy' || f.action === 'kick') && f.actionTimer > f.actionDuration * 0.54);

    if (superTrig && f.superMeter >= 100 && (!busy || canCancel)) {
      f.superMeter = 0;
      f.action = 'super';
      f.actionTimer = 0;
      f.actionDuration = 0.74;
      f.attackHitDone = false;
      f.invulnTimer = 0.36;
      f.vx = f.facing * 540;
      rt.superFlashTimer = 0.54;
      rt.superFlashColor = spec.accentColor;
      rt.superFlashOwner = f.slot;
      rt.superFlashName = spec.superName;
      rt.sfxQueue.push('superCharge');
      spawnBurst(rt, f.x, f.y - 84, spec.accentColor, 32, 390, true, true);
    } else if (specialTrig && f.specialCooldown <= 0 && (!busy || canCancel)) {
      f.action = 'special';
      f.actionTimer = 0;
      f.actionDuration = 0.42;
      f.attackHitDone = false;
      f.specialCooldown = 0.52;
      f.vx = f.facing * 95;
    } else if (kickTrig && (!busy || (f.action === 'light' && canCancel))) {
      f.action = 'kick';
      f.actionTimer = 0;
      f.actionDuration = 0.34;
      f.attackHitDone = false;
      f.vx = f.facing * (f.grounded ? 205 : 130);
      rt.sfxQueue.push('whoosh');
    } else if (heavyTrig && (!busy || (f.action === 'light' && canCancel))) {
      f.action = 'heavy';
      f.actionTimer = 0;
      f.actionDuration = 0.36;
      f.attackHitDone = false;
      f.vx = f.facing * (f.grounded ? 175 : 85);
      rt.sfxQueue.push('whoosh');
    } else if (lightTrig && !busy) {
      f.action = 'light';
      f.actionTimer = 0;
      f.actionDuration = 0.2;
      f.attackHitDone = false;
      f.vx = f.facing * 80;
      rt.sfxQueue.push('whoosh');
    } else if (dashTrig && f.dashCooldown <= 0 && !busy) {
      f.action = 'dash';
      f.actionTimer = 0;
      f.actionDuration = 0.2;
      f.dashCooldown = 0.44;
      const moveDir = inp.right ? 1 : inp.left ? -1 : f.facing;
      f.vx = moveDir * 810;
      f.invulnTimer = 0.1;
      spawnBurst(rt, f.x, GROUND_Y - 6, '#e2e8f0', 7, 150);
      rt.sfxQueue.push('dash');
    } else if (!busy) {
      const holdingBack = (f.facing === 1 && inp.left) || (f.facing === -1 && inp.right);
      const oppThreat =
        isAttackAction(opp.action) ||
        rt.projectiles.some((p) => p.owner !== f.slot && Math.abs(p.x - f.x) < 260);
      f.crouching = inp.down && f.grounded;

      if ((inp.block || (holdingBack && oppThreat)) && f.grounded) {
        f.action = 'block';
        f.vx *= 0.72;
      } else if (upTrig && f.grounded) {
        f.vy = -spec.jumpForce;
        f.grounded = false;
        f.crouching = false;
        f.action = 'jump';
        f.vx = (inp.right ? 1 : inp.left ? -1 : 0) * spec.walkSpeed * 1.12;
        spawnBurst(rt, f.x, GROUND_Y - 4, '#cbd5e1', 6, 130);
        rt.sfxQueue.push('jump');
      } else if (f.crouching) {
        f.action = 'crouch';
        f.vx *= 0.65;
      } else if (!f.grounded) {
        f.action = 'jump';
        if (inp.right) f.vx += 490 * dt;
        if (inp.left) f.vx -= 490 * dt;
        f.vx = Math.max(-spec.walkSpeed * 1.25, Math.min(spec.walkSpeed * 1.25, f.vx));
      } else if (inp.right) {
        f.vx = spec.walkSpeed * (f.facing === 1 ? 1 : 0.78);
        f.action = f.facing === 1 ? 'walk_f' : 'walk_b';
      } else if (inp.left) {
        f.vx = -spec.walkSpeed * (f.facing === -1 ? 1 : 0.78);
        f.action = f.facing === -1 ? 'walk_f' : 'walk_b';
      } else {
        f.vx *= 0.72;
        f.action = 'idle';
      }
    }
  }

  if (isAttackAction(f.action) || f.action === 'dash') {
    f.actionTimer += dt;
    if ((f.action === 'dash' || f.action === 'super' || f.id === 'flash') && Math.random() < 0.65) {
      f.afterimages.push({
        x: f.x,
        y: f.y,
        facing: f.facing,
        alpha: 0.48,
        color: spec.accentColor,
        action: f.action,
      });
    }

    const prog = f.actionTimer / Math.max(0.01, f.actionDuration);
    if (!f.attackHitDone && isAttackAction(f.action)) {
      if (f.action === 'special' && prog >= 0.34) {
        f.attackHitDone = true;
        fireProjectile(rt, f, false);
      } else if (f.action === 'super' && prog >= 0.32) {
        f.attackHitDone = true;
        if (Math.abs(opp.x - f.x) <= spec.reach + 150 && Math.abs(opp.y - f.y) < 180) {
          applyHit(rt, f, opp, 220, 440, -450, true, true);
        }
        fireProjectile(rt, f, true);
      } else if ((f.action === 'light' || f.action === 'heavy' || f.action === 'kick') && prog >= 0.3) {
        const reachBonus = f.action === 'kick' ? 34 : f.action === 'heavy' ? 20 : 8;
        const distX = (opp.x - f.x) * f.facing;
        const distY = Math.abs(opp.y - f.y);
        if (distX >= -26 && distX <= spec.reach + reachBonus && distY < 138) {
          f.attackHitDone = true;
          if (f.action === 'light') applyHit(rt, f, opp, 48, 155, 0, false, false);
          else if (f.action === 'heavy') applyHit(rt, f, opp, 92, 300, -190, true, false);
          else applyHit(rt, f, opp, 98, 360, -330, true, false);
        }
      }
    }

    if (f.actionTimer >= f.actionDuration) {
      f.action = f.grounded ? 'idle' : 'jump';
      f.actionTimer = 0;
    }
  }

  f.x += f.vx * dt;
  if (!f.grounded) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.grounded = true;
      if (f.hitStun <= 0 && !isAttackAction(f.action)) f.action = 'idle';
      spawnBurst(rt, f.x, GROUND_Y, '#cbd5e1', 7, 130);
    }
  }

  if (isAttackAction(f.action) && f.action !== 'super') f.vx *= 0.88;
  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
}

export function stepFighterRuntime(
  rt: FighterRuntimeState,
  p1Input: FighterInputState,
  p2Input: FighterInputState,
  rawDt: number,
): void {
  const dt = Math.min(0.033, Math.max(0.001, rawDt));
  rt.elapsed += dt;

  const stage = STAGE_MAP[rt.stageId];
  if (stage.weather === 'rain') {
    for (const d of rt.rainDrops) {
      d.x -= d.speed * 0.22 * dt;
      d.y += d.speed * dt;
      if (d.y > ARENA_HEIGHT) {
        d.y = -20;
        d.x = Math.random() * (ARENA_WIDTH + 180);
      }
    }
  } else if (stage.weather === 'embers') {
    for (const d of rt.rainDrops) {
      d.x += Math.sin(rt.elapsed * 2 + d.len) * 32 * dt;
      d.y -= d.speed * 0.14 * dt;
      if (d.y < -10) {
        d.y = ARENA_HEIGHT + 10;
        d.x = Math.random() * ARENA_WIDTH;
      }
    }
  } else if (stage.weather === 'sakura') {
    for (const d of rt.rainDrops) {
      d.x -= (48 + Math.sin(rt.elapsed * 1.8 + d.len) * 28) * dt;
      d.y += (55 + (d.speed % 60)) * dt;
      if (d.y > ARENA_HEIGHT || d.x < -20) {
        d.y = -12;
        d.x = Math.random() * (ARENA_WIDTH + 120);
      }
    }
  }

  rt.screenShake = Math.max(0, rt.screenShake - dt * 52);
  for (let i = rt.particles.length - 1; i >= 0; i--) {
    const pt = rt.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      rt.particles.splice(i, 1);
      continue;
    }
    if (pt.ring) {
      pt.size += 360 * dt;
      pt.alpha = pt.life / pt.maxLife;
    } else {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.alpha = pt.life / pt.maxLife;
    }
  }

  for (let i = rt.floatingTexts.length - 1; i >= 0; i--) {
    const ft = rt.floatingTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    ft.vy *= 0.94;
    if (ft.life <= 0) rt.floatingTexts.splice(i, 1);
  }

  if (rt.superFlashTimer > 0) {
    rt.superFlashTimer = Math.max(0, rt.superFlashTimer - dt);
    return;
  }

  if (rt.hitStop > 0) {
    rt.hitStop = Math.max(0, rt.hitStop - dt);
    return;
  }

  const simDt = rt.koSlowMo > 0 ? dt * 0.34 : dt;
  if (rt.koSlowMo > 0) rt.koSlowMo = Math.max(0, rt.koSlowMo - dt);

  if (rt.phase === 'INTRO') {
    rt.phaseTimer -= dt;
    if (rt.phaseTimer < 0.65) {
      rt.bannerText = 'FIGHT!';
      rt.bannerSub = '';
    }
    if (rt.phaseTimer <= 0) {
      rt.phase = 'FIGHT';
      rt.bannerText = '';
      rt.bannerSub = '';
    }
  } else if (rt.phase === 'ROUND_END') {
    rt.phaseTimer -= dt;
    if (rt.phaseTimer <= 0) {
      const [p1, p2] = rt.fighters;
      if (p1.roundsWon >= ROUNDS_TO_WIN || p2.roundsWon >= ROUNDS_TO_WIN) {
        rt.phase = 'MATCH_END';
        rt.winnerSlot = p1.roundsWon >= ROUNDS_TO_WIN ? 0 : 1;
        const winFighter = rt.fighters[rt.winnerSlot];
        rt.bannerText = `${FIGHTER_MAP[winFighter.id].name} Wins!`;
        rt.bannerSub = FIGHTER_MAP[winFighter.id].winQuote;
        rt.sfxQueue.push('victory');
      } else {
        startNextRound(rt);
      }
    }
  }

  const [p1, p2] = rt.fighters;
  const effP2Input = rt.mode === 'vs_p2' ? p2Input : computeAiInput(rt, p2, p1);
  updateFighter(rt, p1, p2, p1Input, simDt);
  updateFighter(rt, p2, p1, effP2Input, simDt);

  const minSep = 68;
  const dx = p2.x - p1.x;
  if (Math.abs(dx) < minSep && Math.abs(p1.y - p2.y) < 95) {
    const push = (minSep - Math.abs(dx)) * 0.5;
    const sign = dx >= 0 ? 1 : -1;
    p1.x = Math.max(STAGE_LEFT, p1.x - sign * push);
    p2.x = Math.min(STAGE_RIGHT, p2.x + sign * push);
  }

  for (let i = rt.projectiles.length - 1; i >= 0; i--) {
    const pr = rt.projectiles[i];
    pr.life -= simDt;
    pr.x += pr.vx * simDt;
    pr.y += pr.vy * simDt;
    if (pr.gravity) pr.vy += pr.gravity * simDt;
    pr.rot += simDt * 19;

    if (pr.y >= GROUND_Y - 10) {
      spawnBurst(rt, pr.x, GROUND_Y - 12, pr.color, 12, 240, true, true);
      rt.projectiles.splice(i, 1);
      continue;
    }

    if (pr.life <= 0 || pr.x < -90 || pr.x > ARENA_WIDTH + 90) {
      rt.projectiles.splice(i, 1);
      continue;
    }

    const target = pr.owner === 0 ? p2 : p1;
    const attacker = rt.fighters[pr.owner];
    if (
      Math.abs(pr.x - target.x) < pr.radius + 32 &&
      Math.abs(pr.y - (target.y - 78)) < pr.radius + 64
    ) {
      applyHit(
        rt,
        attacker,
        target,
        pr.damage,
        pr.isSuper ? 400 : 220,
        pr.isSuper ? -300 : -95,
        Boolean(pr.isSuper),
        Boolean(pr.isSuper),
      );
      if (!pr.isSuper) rt.projectiles.splice(i, 1);
      else pr.life = Math.min(pr.life, 0.08);
    }
  }

  if (rt.phase === 'FIGHT') {
    rt.roundTimer -= dt;
    if (p1.hp <= 0 || p2.hp <= 0 || rt.roundTimer <= 0) {
      rt.phase = 'ROUND_END';
      rt.phaseTimer = 2.4;
      rt.koSlowMo = 0.85;

      if (p1.hp > p2.hp) {
        p1.roundsWon += 1;
        p1.action = 'victory';
        p2.action = 'knockdown';
        rt.bannerText = p2.hp <= 0 ? (p1.hp >= p1.maxHp ? 'PERFECT!' : 'K.O.!') : 'TIME OVER';
        rt.bannerSub = `${FIGHTER_MAP[p1.id].name} takes Round ${rt.round}`;
      } else if (p2.hp > p1.hp) {
        p2.roundsWon += 1;
        p2.action = 'victory';
        p1.action = 'knockdown';
        rt.bannerText = p1.hp <= 0 ? (p2.hp >= p2.maxHp ? 'PERFECT!' : 'K.O.!') : 'TIME OVER';
        rt.bannerSub = `${FIGHTER_MAP[p2.id].name} takes Round ${rt.round}`;
      } else {
        rt.bannerText = 'DRAW';
        rt.bannerSub = 'Double Knockout';
      }
      rt.sfxQueue.push('ko');
    }
  }

  const midX = (p1.x + p2.x) * 0.5;
  const dist = Math.abs(p1.x - p2.x);
  const targetZoom = Math.max(0.96, Math.min(1.1, 1.16 - dist / 2100));
  rt.camX += (midX - rt.camX) * Math.min(1, dt * 6);
  rt.camZoom += (targetZoom - rt.camZoom) * Math.min(1, dt * 4);
}

/* =========================== ARENA BACKGROUNDS (7) =========================== */

function drawArenaStage(
  ctx: CanvasRenderingContext2D,
  rt: FighterRuntimeState,
  minX = 0,
  maxX = ARENA_WIDTH,
) {
  const stage = STAGE_MAP[rt.stageId];
  const t = rt.elapsed;
  const fullW = maxX - minX;

  const sky = ctx.createLinearGradient(0, -140, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(0.52, stage.skyMid);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(minX, -140, fullW, GROUND_Y + 160);

  // Twinkling stars
  if (rt.stageId !== 'metropolis_skyline' && rt.stageId !== 'suzaku_castle') {
    for (let i = 0; i < 42; i++) {
      const sx = (i * 197 + 43) % ARENA_WIDTH;
      const sy = (i * 89 + 19) % (GROUND_Y * 0.56);
      const twinkle = 0.25 + 0.6 * Math.abs(Math.sin(t * (1.2 + (i % 5) * 0.35) + i));
      ctx.fillStyle = `rgba(248, 250, 252, ${twinkle.toFixed(2)})`;
      ctx.fillRect(sx, sy, i % 6 === 0 ? 2.6 : 1.7, i % 6 === 0 ? 2.6 : 1.7);
    }
  }

  // Moon / Sun halo
  const moonX =
    rt.stageId === 'gotham_rooftop'
      ? 980
      : rt.stageId === 'metropolis_skyline' || rt.stageId === 'suzaku_castle'
        ? 640
        : 300;
  const moonY = rt.stageId === 'metropolis_skyline' || rt.stageId === 'suzaku_castle' ? 275 : 148;
  const moonGrad = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 250);
  moonGrad.addColorStop(0, stage.moonColor);
  moonGrad.addColorStop(0.24, `${stage.moonColor}66`);
  moonGrad.addColorStop(0.58, `${stage.moonColor}18`);
  moonGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 250, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = stage.moonColor;
  ctx.beginPath();
  ctx.arc(
    moonX,
    moonY,
    rt.stageId === 'metropolis_skyline' || rt.stageId === 'suzaku_castle' ? 76 : 48,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Drifting clouds
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 290 + t * (10 + i * 2.2)) % (ARENA_WIDTH + 340)) - 170;
    const cy = 95 + (i % 3) * 58;
    ctx.fillStyle =
      rt.stageId === 'metropolis_skyline' || rt.stageId === 'suzaku_castle'
        ? 'rgba(254, 215, 170, 0.16)'
        : 'rgba(148, 163, 184, 0.1)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 195 + (i % 2) * 85, 26 + (i % 3) * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweeping searchlights
  if (
    rt.stageId === 'gotham_rooftop' ||
    rt.stageId === 'brooklyn_bridge' ||
    rt.stageId === 'shadaloo_base'
  ) {
    for (const sx of [210, 1080]) {
      ctx.save();
      ctx.translate(sx, GROUND_Y - 120);
      const ang = (sx < 640 ? 0.34 : -0.34) + Math.sin(t * 0.72 + sx) * 0.2;
      ctx.rotate(ang);
      const sl = ctx.createLinearGradient(0, 0, 0, -560);
      sl.addColorStop(0, `${stage.glowColor}2e`);
      sl.addColorStop(1, 'transparent');
      ctx.fillStyle = sl;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-96, -560);
      ctx.lineTo(96, -560);
      ctx.lineTo(10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Arena Signature Landmark
  if (rt.stageId === 'gotham_rooftop') {
    ctx.save();
    ctx.translate(640, GROUND_Y - 120);
    ctx.rotate(-0.3 + Math.sin(t * 0.42) * 0.08);
    const beam = ctx.createLinearGradient(0, 0, 0, -580);
    beam.addColorStop(0, 'rgba(250, 204, 21, 0.32)');
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-165, -580);
    ctx.lineTo(165, -580);
    ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.56)';
    ctx.beginPath();
    ctx.ellipse(0, -345, 58, 31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.beginPath();
    ctx.moveTo(0, -361);
    ctx.lineTo(8, -346);
    ctx.lineTo(40, -352);
    ctx.lineTo(24, -329);
    ctx.lineTo(0, -324);
    ctx.lineTo(-24, -329);
    ctx.lineTo(-40, -352);
    ctx.lineTo(-8, -346);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (rt.stageId === 'suzaku_castle') {
    // Multi-tiered Japanese Castle Pagoda & Torii Gate!
    const px = 640 + (rt.camX - ARENA_WIDTH / 2) * -0.14;
    ctx.fillStyle = '#1b0f14';
    for (let tier = 0; tier < 4; tier++) {
      const tw = 240 - tier * 42;
      const ty = GROUND_Y - 110 - tier * 70;
      ctx.fillRect(px - tw * 0.38, ty, tw * 0.76, 70);
      // Curved eaves roof
      ctx.beginPath();
      ctx.moveTo(px - tw * 0.58, ty + 14);
      ctx.quadraticCurveTo(px, ty - 26, px + tw * 0.58, ty + 14);
      ctx.lineTo(px + tw * 0.44, ty + 24);
      ctx.lineTo(px - tw * 0.44, ty + 24);
      ctx.closePath();
      ctx.fill();
    }
    // Glowing golden castle lanterns
    ctx.fillStyle = '#fde047';
    for (const lx of [px - 60, px, px + 60]) {
      ctx.fillRect(lx - 4, GROUND_Y - 140, 8, 12);
    }
    // Vermilion Torii gate accents on edges
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(150, GROUND_Y - 180, 14, 165);
    ctx.fillRect(1116, GROUND_Y - 180, 14, 165);
    ctx.fillRect(115, GROUND_Y - 186, 84, 14);
    ctx.fillRect(1081, GROUND_Y - 186, 84, 14);
  } else if (rt.stageId === 'shadaloo_base') {
    // Giant ominous Shadaloo skull-wing emblem in storm sky
    ctx.save();
    ctx.translate(640, 260);
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 2.5);
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(130, -76);
    ctx.lineTo(84, -18);
    ctx.lineTo(36, -6);
    ctx.lineTo(24, 42);
    ctx.lineTo(0, 62);
    ctx.lineTo(-24, 42);
    ctx.lineTo(-36, -6);
    ctx.lineTo(-84, -18);
    ctx.lineTo(-130, -76);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (rt.stageId === 'metropolis_skyline') {
    ctx.save();
    ctx.fillStyle = '#2d243b';
    ctx.fillRect(1020, GROUND_Y - 190, 26, 170);
    ctx.beginPath();
    ctx.moveTo(1018, GROUND_Y - 190);
    ctx.lineTo(1033, GROUND_Y - 260);
    ctx.lineTo(1048, GROUND_Y - 190);
    ctx.fill();
    ctx.strokeStyle = '#2d243b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(1036, GROUND_Y - 245);
    ctx.lineTo(1049, GROUND_Y - 282);
    ctx.stroke();
    ctx.fillStyle = `rgba(251, 191, 36, ${(0.65 + 0.35 * Math.sin(t * 7)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(1050, GROUND_Y - 286, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (rt.stageId === 'asgard_bifrost') {
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      const ag = ctx.createLinearGradient(0, 60, 0, 420);
      ag.addColorStop(0, i === 0 ? '#2dd4bf' : i === 1 ? '#a855f7' : i === 2 ? '#38bdf8' : '#f472b6');
      ag.addColorStop(1, 'transparent');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, 110 + i * 34);
      for (let x = 0; x <= ARENA_WIDTH; x += 48) {
        ctx.lineTo(x, 110 + i * 34 + Math.sin(x * 0.006 + t * (0.9 + i * 0.18)) * 46);
      }
      ctx.lineTo(ARENA_WIDTH, 430);
      ctx.lineTo(0, 430);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (rt.stageId === 'titan_ruins') {
    const bob = Math.sin(t * 1.1) * 5;
    ctx.fillStyle = '#5c332c';
    ctx.beginPath();
    ctx.ellipse(390, 185 + bob, 32, 13, -0.38, 0, Math.PI * 2);
    ctx.ellipse(455, 215 - bob * 0.8, 19, 8, 0.28, 0, Math.PI * 2);
    ctx.ellipse(215, 205 + bob * 0.6, 22, 10, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far Skyline (skip bulky towers on Suzaku Castle to keep Pagoda majestic)
  const farShift = (rt.camX - ARENA_WIDTH / 2) * -0.14;
  if (rt.stageId !== 'suzaku_castle') {
    const farTowers: [number, number, number][] = [
      [0, 290, 95], [88, 220, 74], [156, 310, 110], [260, 185, 86], [340, 260, 100],
      [435, 200, 92], [520, 145, 110], [625, 235, 98], [718, 175, 84], [798, 270, 105],
      [898, 195, 96], [988, 260, 110], [1092, 210, 88], [1174, 295, 120],
    ];
    for (let idx = 0; idx < farTowers.length; idx++) {
      const [bx, by, bw] = farTowers[idx];
      const tx = bx + farShift;
      ctx.fillStyle = stage.farCityColor;
      ctx.fillRect(tx, by, bw, GROUND_Y - by);
      if (idx % 3 === 1) {
        ctx.strokeStyle = stage.farCityColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx + bw * 0.5, by);
        ctx.lineTo(tx + bw * 0.5, by - 46);
        ctx.stroke();
        if (Math.sin(t * 3.8 + idx) > 0.25) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(tx + bw * 0.5, by - 47, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Mid City Buildings + Windows
  const midShift = (rt.camX - ARENA_WIDTH / 2) * -0.28;
  if (rt.stageId !== 'suzaku_castle') {
    const midTowers: [number, number, number][] = [
      [-40, 340, 130], [110, 275, 120], [290, 370, 145], [510, 250, 115],
      [710, 310, 150], [920, 270, 130], [1100, 330, 160],
    ];
    for (let idx = 0; idx < midTowers.length; idx++) {
      const [bx, by, bw] = midTowers[idx];
      const tx = bx + midShift;
      ctx.fillStyle = stage.midCityColor;
      ctx.fillRect(tx, by, bw, GROUND_Y - by);
      ctx.fillStyle = `${stage.glowColor}24`;
      ctx.fillRect(tx, by, 4, GROUND_Y - by);
      for (let wy = by + 22; wy < GROUND_Y - 72; wy += 24) {
        for (let wx = bx + 14; wx < bx + bw - 14; wx += 22) {
          const hash = (wx * 13 + wy * 7) % 11;
          if (hash > 3) {
            ctx.fillStyle = hash > 8 ? `${stage.glowColor}aa` : `${stage.glowColor}3a`;
            ctx.fillRect(wx + midShift, wy, 8, 11);
          }
        }
      }
      if (idx % 2 === 1 && rt.stageId !== 'asgard_bifrost' && rt.stageId !== 'titan_ruins') {
        ctx.fillStyle = idx === 1 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(244, 63, 94, 0.55)';
        ctx.fillRect(tx + 20, by - 12, bw - 40, 6);
      }
    }
  }

  // Brooklyn Bridge towers & traffic streaks
  if (rt.stageId === 'brooklyn_bridge') {
    for (const tx of [280, 1000]) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(tx - 26 + midShift, 180, 52, GROUND_Y - 180);
      ctx.fillStyle = '#0f2942';
      ctx.fillRect(tx - 15 + midShift, 220, 12, 95);
      ctx.fillRect(tx + 4 + midShift, 220, 12, 95);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(tx + midShift, 195);
      ctx.quadraticCurveTo(640 + midShift, 495, tx === 280 ? 1000 + midShift : 280 + midShift, 195);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const lx = ((i * 220 + t * (120 + (i % 3) * 35)) % (ARENA_WIDTH + 120)) - 60;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.55)' : 'rgba(248, 113, 113, 0.55)';
      ctx.fillRect(lx, GROUND_Y - 34, 24, 3);
    }
  }

  // Horizon atmospheric glow
  const haze = ctx.createLinearGradient(0, GROUND_Y - 220, 0, GROUND_Y);
  haze.addColorStop(0, 'transparent');
  haze.addColorStop(1, `${stage.glowColor}24`);
  ctx.fillStyle = haze;
  ctx.fillRect(minX, GROUND_Y - 220, fullW, 220);

  // Foreground Rooftop Props & Steam Vents
  const propShift = (rt.camX - ARENA_WIDTH / 2) * -0.45;
  for (const px of [120, 1160]) {
    const xPos = px + propShift;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(xPos - 26, GROUND_Y - 62, 52, 48);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(xPos - 30, GROUND_Y - 68, 60, 10);
    for (let s = 0; s < 3; s++) {
      const age = (t * 0.7 + s * 0.33) % 1;
      ctx.fillStyle = `rgba(226, 232, 240, ${(0.14 * (1 - age)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(xPos + Math.sin(t * 2 + s) * 14, GROUND_Y - 76 - age * 75, 14 + age * 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2.5D Perspective Arena Floor (full horizontal coverage, deep visible stage edge)
  const floorGrad = ctx.createLinearGradient(0, GROUND_Y - 18, 0, ARENA_HEIGHT + 140);
  floorGrad.addColorStop(0, stage.floorTop);
  floorGrad.addColorStop(0.28, stage.floorEdge);
  floorGrad.addColorStop(0.85, '#070b14');
  floorGrad.addColorStop(1, '#03060c');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(minX, GROUND_Y - 16, fullW, ARENA_HEIGHT + 160 - (GROUND_Y - 16));

  if (rt.stageId === 'asgard_bifrost') {
    const rainbow = ctx.createLinearGradient(minX, GROUND_Y - 12, maxX, GROUND_Y + 120);
    rainbow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    rainbow.addColorStop(0.35, 'rgba(45, 212, 191, 0.28)');
    rainbow.addColorStop(0.7, 'rgba(168, 85, 247, 0.26)');
    rainbow.addColorStop(1, 'rgba(244, 114, 182, 0.24)');
    ctx.fillStyle = rainbow;
    ctx.fillRect(minX, GROUND_Y - 14, fullW, 138);
  } else if (rt.stageId === 'titan_ruins') {
    ctx.strokeStyle = `rgba(249, 115, 22, ${(0.45 + 0.25 * Math.sin(t * 3.5)).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(220 + propShift, GROUND_Y + 12);
    ctx.lineTo(310 + propShift, GROUND_Y + 38);
    ctx.lineTo(270 + propShift, GROUND_Y + 72);
    ctx.moveTo(960 + propShift, GROUND_Y + 8);
    ctx.lineTo(890 + propShift, GROUND_Y + 42);
    ctx.lineTo(940 + propShift, GROUND_Y + 80);
    ctx.stroke();
  }

  ctx.strokeStyle = stage.floorAccent;
  ctx.lineWidth = 3.2;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(minX, GROUND_Y - 14);
  ctx.lineTo(maxX, GROUND_Y - 14);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Stage boundary corner beacons so players see full playable width
  for (const bx of [STAGE_LEFT - 14, STAGE_RIGHT + 14]) {
    ctx.fillStyle = `${stage.floorAccent}55`;
    ctx.fillRect(bx - 3, GROUND_Y - 14, 6, 48);
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 2;
  for (let i = -8; i <= 20; i++) {
    const topX = i * 95 + (rt.camX - ARENA_WIDTH / 2) * -0.1;
    const botX = 640 + (topX - 640) * 1.52;
    ctx.beginPath();
    ctx.moveTo(topX, GROUND_Y - 14);
    ctx.lineTo(botX, ARENA_HEIGHT + 120);
    ctx.stroke();
  }
  // Subtle horizontal depth tile lines on arena floor
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1.5;
  for (const dy of [18, 46, 82, 126]) {
    ctx.beginPath();
    ctx.moveTo(minX, GROUND_Y + dy);
    ctx.lineTo(maxX, GROUND_Y + dy);
    ctx.stroke();
  }

  if (stage.weather === 'rain') {
    const pool = ctx.createRadialGradient(640, GROUND_Y + 34, 20, 640, GROUND_Y + 34, 420);
    pool.addColorStop(0, `${stage.glowColor}1a`);
    pool.addColorStop(1, 'transparent');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(640, GROUND_Y + 34, 420, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of rt.rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.24, d.y + d.len * 1.15);
    }
    ctx.stroke();
  } else if (stage.weather === 'embers') {
    for (const d of rt.rainDrops) {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.65)';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage.weather === 'sakura') {
    for (const d of rt.rainDrops) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(t * 2.2 + d.len);
      ctx.fillStyle = 'rgba(251, 182, 206, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/* =========================== ALL 40 FIGHTERS RENDERER =========================== */

const CAPE_IDS = new Set<FighterId>([
  'batman',
  'superman',
  'thor',
  'loki',
  'joker',
  'doctorstrange',
  'magneto',
  'doctordoom',
  'shazam',
  'mbison',
]);

const BULKY_IDS = new Set<FighterId>([
  'venom',
  'thanos',
  'bane',
  'hulk',
  'darkseid',
  'zangief',
  'sagat',
]);

function shadeHex(hex: string, amt: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function drawSculptedSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  wStart: number,
  wEnd: number,
  baseColor: string,
  flash: boolean,
  rimHighlight = true,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  const bulge = Math.max(wStart, wEnd) * 0.58;

  ctx.beginPath();
  ctx.moveTo(x1 + nx * (wStart * 0.5), y1 + ny * (wStart * 0.5));
  ctx.quadraticCurveTo(midX + nx * bulge, midY + ny * bulge, x2 + nx * (wEnd * 0.5), y2 + ny * (wEnd * 0.5));
  ctx.arc(x2, y2, wEnd * 0.5, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
  ctx.quadraticCurveTo(midX - nx * bulge, midY - ny * bulge, x1 - nx * (wStart * 0.5), y1 - ny * (wStart * 0.5));
  ctx.arc(x1, y1, wStart * 0.5, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
  ctx.closePath();

  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return;
  }

  const grad = ctx.createLinearGradient(
    midX + nx * wStart * 0.65,
    midY + ny * wStart * 0.65,
    midX - nx * wStart * 0.65,
    midY - ny * wStart * 0.65,
  );
  grad.addColorStop(0, shadeHex(baseColor, 34));
  grad.addColorStop(0.5, baseColor);
  grad.addColorStop(1, shadeHex(baseColor, -42));
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(5, 8, 17, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  if (rimHighlight) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * (wStart * 0.32), y1 + ny * (wStart * 0.32));
    ctx.quadraticCurveTo(midX + nx * (bulge * 0.62), midY + ny * (bulge * 0.62), x2 + nx * (wEnd * 0.32), y2 + ny * (wEnd * 0.32));
    ctx.stroke();
  }
}

function drawStylizedFighter(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  x: number,
  y: number,
  f: 1 | -1,
  action: FighterAction,
  elapsed: number,
  hitFlash: number,
  scale: number,
  alpha: number,
  progress: number,
  superAura: boolean,
) {
  const spec = FIGHTER_MAP[id];
  const flash = hitFlash > 0;
  const primary = flash ? '#ffffff' : spec.primaryColor;
  const secondary = flash ? '#ffffff' : spec.secondaryColor;
  const accent = flash ? '#ffffff' : spec.accentColor;

  const breathe = action === 'idle' ? Math.sin(elapsed * 4.5) * 1.9 : 0;
  const walkCycle = elapsed * 12;
  const walkBob = action === 'walk_f' || action === 'walk_b' ? Math.abs(Math.sin(walkCycle)) * -3.8 : 0;
  const legSwing =
    action === 'walk_f'
      ? Math.sin(walkCycle) * 17
      : action === 'walk_b'
        ? -Math.sin(walkCycle) * 15
        : 0;
  const thrust = Math.sin(Math.min(1, progress) * Math.PI);
  const crouchDrop =
    action === 'crouch' ? 16 : action === 'block' ? 6 : action === 'knockdown' ? 28 : action === 'idle' ? 3 + breathe : walkBob;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(0, -40 + crouchDrop);

  if (action === 'knockdown') ctx.rotate(-f * 1.48);
  else if (action === 'dash') ctx.rotate(f * 0.42);
  else if (action === 'light') ctx.rotate(f * 0.1 * thrust);
  else if (action === 'heavy') ctx.rotate(f * 0.22 * thrust);
  else if (action === 'kick') ctx.rotate(-f * 0.22 * thrust);
  else if (action === 'hit') ctx.rotate(-f * 0.28);
  else if (action === 'super') ctx.rotate(f * 0.28);
  else if (action === 'walk_f') ctx.rotate(f * 0.12);
  else if (action === 'walk_b') ctx.rotate(-f * 0.08);
  else if (action === 'idle') ctx.rotate(f * 0.05);

  // Layered shading Capes & Cloaks with realistic folds
  if (CAPE_IDS.has(id)) {
    const capeBase = flash
      ? '#ffffff'
      : id === 'batman'
        ? '#0f131c'
        : id === 'doctordoom'
          ? '#166534'
          : id === 'loki'
            ? '#065f46'
            : id === 'joker'
              ? '#581c87'
              : '#991b1b';
    const flare = action === 'dash' || action === 'jump' || action === 'super' ? 16 : action === 'walk_f' ? 9 : 0;
    const wave = Math.sin(elapsed * (flare > 0 ? 13 : 7)) * (flare > 0 ? 8 : 4.5);
    const cGrad = ctx.createLinearGradient(0, -24, -f * (38 + flare), 28 + wave);
    cGrad.addColorStop(0, shadeHex(capeBase, 26));
    cGrad.addColorStop(0.45, capeBase);
    cGrad.addColorStop(1, shadeHex(capeBase, -44));
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.moveTo(-f * 9, -23);
    ctx.quadraticCurveTo(-f * (22 + flare * 0.4), -16, -f * ((id === 'batman' ? 42 : 34) + flare), -4 + wave);
    if (id === 'batman') {
      ctx.lineTo(-f * (37 + flare), 28 + wave);
      ctx.quadraticCurveTo(-f * (28 + flare * 0.5), 14 + wave * 0.6, -f * (22 + flare * 0.4), 21 + wave * 0.5);
      ctx.quadraticCurveTo(-f * 16, 17, -f * 12, 31);
      ctx.lineTo(-f * 6, 12);
    } else {
      ctx.lineTo(-f * (32 + flare), 30 + wave);
      ctx.quadraticCurveTo(-f * 19, 25 + wave * 0.4, -f * 6, 22);
    }
    ctx.closePath();
    ctx.fill();
    if (!flash) {
      // Interior cloth fold shadow lines
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-f * 11, -18);
      ctx.quadraticCurveTo(-f * (20 + flare * 0.3), 2, -f * (26 + flare * 0.5), 22 + wave * 0.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-f * 9, -23);
      ctx.quadraticCurveTo(-f * (22 + flare * 0.4), -16, -f * ((id === 'batman' ? 42 : 34) + flare), -4 + wave);
      ctx.stroke();
    }
  }

  // Flowing headbands & ponytails (Ryu, Ken, Akuma, Chun-Li, Cammy, Harley)
  if (id === 'ryu' || id === 'akuma' || id === 'sagat' || id === 'ken') {
    ctx.strokeStyle = id === 'ryu' ? '#dc2626' : id === 'akuma' ? '#991b1b' : id === 'sagat' ? '#eab308' : '#09090b';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    const sway = Math.sin(elapsed * 10) * 6;
    ctx.beginPath();
    ctx.moveTo(-f * 6, -38);
    ctx.quadraticCurveTo(-f * 20, -35 + sway, -f * 30, -25 + sway);
    ctx.stroke();
  }

  // Venom tendrils & Bane venom tube
  if (id === 'venom') {
    ctx.strokeStyle = flash ? '#fff' : '#0f172a';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(elapsed * 9 + i * 2.1) * 10;
      ctx.beginPath();
      ctx.moveTo(-f * 6, -16 + i * 6);
      ctx.quadraticCurveTo(-f * 24, -30 + sway, -f * 34, -8 + i * 10 + sway);
      ctx.stroke();
    }
  }
  if (id === 'bane') {
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-f * 7, -18);
    ctx.quadraticCurveTo(-f * 19, -26, -f * 5, -34);
    ctx.stroke();
  }

  const drawLimb = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    w: number,
    c1: string,
    c2: string,
    withBoot = false,
  ) => {
    drawSculptedSegment(ctx, x1, y1, x2, y2, w * 1.16, w * 0.9, c1, flash);
    drawSculptedSegment(ctx, x2, y2, x3, y3, w * 0.92, w * 0.72, c2, flash);
    if (withBoot && !flash) {
      // Sculpted combat boot / shoe grounded firmly at foot tip
      ctx.fillStyle = shadeHex(c2, -32);
      ctx.strokeStyle = 'rgba(5, 8, 17, 0.8)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(x3 - f * 3.5, y3 - 2);
      ctx.lineTo(x3 + f * 7.8, y3 - 1.5);
      ctx.quadraticCurveTo(x3 + f * 9.5, y3 + 2.5, x3 + f * 6.5, y3 + 3.2);
      ctx.lineTo(x3 - f * 4.5, y3 + 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x3 - f * 1.5, y3 - 1.2);
      ctx.lineTo(x3 + f * 6, y3 - 0.8);
      ctx.stroke();
    }
  };

  const footFloor = 38 - crouchDrop;
  const bulky = BULKY_IDS.has(id) ? 1.26 : 1;

  // Back Arm (adds depth & martial arts guard silhouette!)
  drawLimb(
    -f * 8 * bulky,
    -19,
    -f * 13 * bulky,
    -9,
    f * (action === 'block' ? 10 : action === 'light' || action === 'heavy' ? -4 : 6),
    action === 'block' ? -25 : -14,
    5.8 * bulky,
    shadeHex(secondary, -20),
    shadeHex(primary, -18),
    false,
  );

  // Back Leg (slightly darkened for crisp 2.5D depth separation)
  drawLimb(
    -f * 4.5,
    5,
    -f * 9 - legSwing * 0.5,
    action === 'crouch' ? 15 : 22,
    -f * 13 - legSwing,
    action === 'jump' ? 28 : footFloor,
    8.2 * bulky,
    shadeHex(secondary, -18),
    shadeHex(primary, -18),
    true,
  );

  // Pelvis / Shorts Anchor
  ctx.fillStyle = flash ? '#ffffff' : shadeHex(secondary, -14);
  ctx.beginPath();
  ctx.ellipse(0, 5.5, 9.2 * bulky, 5.2 * bulky, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted Athletic V-Taper Torso with 3-tone shading & pectoral lines
  const torsoGrad = ctx.createLinearGradient(-14 * bulky, -22, 14 * bulky, 8);
  torsoGrad.addColorStop(0, flash ? '#ffffff' : shadeHex(primary, -36));
  torsoGrad.addColorStop(0.45, primary);
  torsoGrad.addColorStop(0.85, flash ? '#ffffff' : shadeHex(primary, 36));
  torsoGrad.addColorStop(1, flash ? '#ffffff' : shadeHex(primary, 52));
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = 'rgba(5, 8, 17, 0.78)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-13.5 * bulky, -22);
  ctx.quadraticCurveTo(0, -25.5, 13.5 * bulky, -22);
  ctx.quadraticCurveTo(12 * bulky, -8, 8.2 * bulky, 6);
  ctx.lineTo(-8.2 * bulky, 6);
  ctx.quadraticCurveTo(-12 * bulky, -8, -13.5 * bulky, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted Deltoid Shoulder Caps for realistic heroic silhouette
  for (const side of [-1, 1]) {
    ctx.fillStyle = flash ? '#ffffff' : side === f ? shadeHex(primary, 28) : shadeHex(primary, -22);
    ctx.beginPath();
    ctx.ellipse(side * 11.8 * bulky, -19.5, 5.8 * bulky, 5.2 * bulky, side * 0.2, 0, Math.PI * 2);
    ctx.fill();
    if (!flash) {
      ctx.strokeStyle = 'rgba(5, 8, 17, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Subtle Chest / Ab Anatomy Contour Line Shading
  if (!flash) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-7.5 * bulky, -10.5);
    ctx.quadraticCurveTo(-2 * bulky, -9.2, f * 1.5, -10.2);
    ctx.quadraticCurveTo(5 * bulky, -9.2, 8.5 * bulky, -10.8);
    ctx.moveTo(f * 1.5, -10);
    ctx.lineTo(f * 1.2, 1.5);
    ctx.stroke();
    // Crisp specular edge highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(f * 11 * bulky, -19);
    ctx.quadraticCurveTo(f * 10 * bulky, -8, f * 7 * bulky, 3);
    ctx.stroke();
  }

  // Muscular Neck connecting torso to head
  ctx.fillStyle = flash ? '#ffffff' : shadeHex(primary, -12);
  ctx.fillRect(-3.6 * bulky, -27.5, 7.2 * bulky, 6.5);

  // Signature Chest Armor / Belts / Logos
  if (id === 'batman') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-9.2, 1, 18.4, 4.2);
    ctx.fillStyle = '#a16207';
    for (const px of [-7, -2.5, 2.5, 6.5]) ctx.fillRect(px, 1.2, 2.2, 3.8);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(f * 1.5, -13, 6.6, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(f * 1.5, -13, 4.4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ironman') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-6.5, -19.5, 13, 18);
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(f * 1.5, -12.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(f * 1.5, -12.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'captainamerica') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-8.5, -4, 17, 4.2);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(f * 1.5, -13, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'superman' || id === 'shazam') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(f * 1.5, -19);
    ctx.lineTo(f * 1.5 + 6, -12);
    ctx.lineTo(f * 1.5, -5);
    ctx.lineTo(f * 1.5 - 6, -12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (id === 'flash') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(f * 4, -18);
    ctx.lineTo(f * 0, -11);
    ctx.lineTo(f * 3, -10);
    ctx.lineTo(f * -1, -4);
    ctx.stroke();
  } else if (id === 'greenlantern') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(f * 1.5, -12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(f * 1.5, -12, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'wonderwoman') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10, -21, 20, 4);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-9, -2, 18, 9);
  } else if (id === 'doctorstrange') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(f * 1.5, -14, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(f * 1.5, -14, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'venom') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(f * 1.5, -10, 3.8, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'thanos' || id === 'darkseid' || id === 'mbison') {
    ctx.fillStyle = accent;
    ctx.fillRect(-12 * bulky, -22, 24 * bulky, 5);
    ctx.fillRect(-10 * bulky, 1, 20 * bulky, 4);
  } else if (id === 'ryu' || id === 'ken' || id === 'akuma' || id === 'sagat') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-10, 1, 20, 4.5); // black/red martial arts belt!
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(f * 2, 1);
    ctx.stroke();
  } else if (id === 'chunli') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, -21, 8, 26);
  } else if (id === 'wolverine') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-10, -15, 6, 3);
    ctx.fillRect(4, -15, 6, 3);
    ctx.fillRect(-8, -8, 5, 3);
    ctx.fillRect(3, -8, 5, 3);
  } else if (id === 'blackpanther') {
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(0, -12);
    ctx.lineTo(6, -18);
    ctx.stroke();
  } else if (id === 'dhalsim') {
    // Skull bead necklace
    ctx.fillStyle = '#f8fafc';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 4, -17, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'harleyquinn') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, -22, 11, 26);
  } else if (id === 'deathstroke') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, -22, 12, 27);
  } else if (id === 'joker') {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(4, -22);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fill();
  }

  // Front Leg with grounded sculpted boot
  const kickExt = action === 'kick' ? 0.35 + 0.65 * thrust : 0;
  drawLimb(
    f * 3.5,
    5,
    action === 'kick' ? f * (15 * kickExt + 4) : f * 9.5 + legSwing * 0.5,
    action === 'kick' ? -3 * kickExt + 6 : action === 'crouch' ? 12 : 22,
    action === 'kick' ? f * (34 * kickExt + 6) : f * 12.5 + legSwing,
    action === 'kick' ? -8 * kickExt + 6 : action === 'jump' ? 24 : footFloor,
    8.6 * bulky,
    secondary,
    primary,
    true,
  );

  // Super Aura Ring
  if (superAura) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.globalAlpha = alpha * 0.72;
    ctx.beginPath();
    ctx.arc(0, -10, 35 + Math.sin(elapsed * 20) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }

  // Head & Iconic Headgear
  const headY = -34;
  const skinIds = new Set<FighterId>([
    'superman',
    'thor',
    'wolverine',
    'joker',
    'captainamerica',
    'wonderwoman',
    'greenlantern',
    'aquaman',
    'shazam',
    'doctorstrange',
    'lexluthor',
    'harleyquinn',
    'ryu',
    'ken',
    'chunli',
    'guile',
    'cammy',
    'mbison',
    'zangief',
    'loki',
  ]);
  const headBaseColor = flash
    ? '#ffffff'
    : id === 'hulk' || id === 'blanka' || id === 'goblin'
      ? '#16a34a'
      : id === 'dhalsim'
        ? '#c2410c'
        : id === 'akuma' || id === 'sagat'
          ? '#d6a37a'
          : id === 'darkseid'
            ? '#475569'
            : id === 'thanos'
              ? '#7e22ce'
              : skinIds.has(id)
                ? '#f5d0b5'
                : id === 'bane'
                  ? '#18181b'
                  : primary;
  const hGrad = ctx.createRadialGradient(
    f * 3.8,
    headY - 2.5,
    1.5,
    f * 1,
    headY,
    10.5 * (bulky > 1 ? 1.1 : 1),
  );
  hGrad.addColorStop(0, flash ? '#ffffff' : shadeHex(headBaseColor, 34));
  hGrad.addColorStop(0.65, headBaseColor);
  hGrad.addColorStop(1, flash ? '#ffffff' : shadeHex(headBaseColor, -42));
  ctx.fillStyle = hGrad;
  ctx.strokeStyle = 'rgba(5, 8, 17, 0.78)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(f * 1.2, headY, 7.6 * (bulky > 1 ? 1.12 : 1), 9.0 * (bulky > 1 ? 1.1 : 1), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (id === 'batman' || id === 'blackpanther') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-4, headY - 6);
    ctx.lineTo(-5, headY - (id === 'batman' ? 19 : 14));
    ctx.lineTo(0, headY - 9);
    ctx.lineTo(3, headY - (id === 'batman' ? 19 : 14));
    ctx.lineTo(6, headY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(f * 2.5, headY - 2, f * 4.5, 2.2);
  } else if (id === 'ironman') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-3.5, headY - 4, 8.5, 9);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(f * 1.8, headY - 1.5, f * 4.8, 2);
  } else if (id === 'doctordoom') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-4, headY - 5, 10, 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(f * 2, headY - 1.5, f * 4.5, 2);
  } else if (id === 'magneto') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, headY - 4, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(f * 2, headY - 1.5, f * 4.5, 2);
  } else if (id === 'loki') {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(f * 1, headY - 7);
    ctx.quadraticCurveTo(f * 14, headY - 24, f * 2, headY - 28);
    ctx.moveTo(-f * 3, headY - 7);
    ctx.quadraticCurveTo(-f * 12, headY - 22, -f * 5, headY - 26);
    ctx.stroke();
  } else if (id === 'chunli') {
    // Iconic twin ox-horn hair buns!
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-5, headY - 8, 4.5, 0, Math.PI * 2);
    ctx.arc(5, headY - 8, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'harleyquinn') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(-8, headY - 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(8, headY - 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'guile') {
    // Iconic flat-top blonde hair!
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-7, headY - 15, 16, 8);
  } else if (id === 'mbison') {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-8, headY - 12, 18, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(f * 3, headY - 10, 4, 3);
  } else if (id === 'ken' || id === 'thor' || id === 'cammy') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, headY - 6, 8, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ryu' || id === 'superman' || id === 'akuma') {
    ctx.fillStyle = id === 'akuma' ? '#991b1b' : '#09090b';
    ctx.beginPath();
    ctx.arc(0, headY - 6, 7.6, Math.PI, Math.PI * 2);
    ctx.fill();
    if (id === 'akuma' || id === 'superman') {
      ctx.fillStyle = action === 'special' || action === 'super' || id === 'akuma' ? '#ef4444' : '#0f172a';
      ctx.fillRect(f * 2.5, headY - 2, f * 3.8, 2.2);
    }
  } else if (id === 'darkseid') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-7, headY - 9, 14, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(f * 2.5, headY - 2, f * 4.2, 2.4);
  } else if (id === 'joker') {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(0, headY - 6, 7.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(f * 2.5, headY + 2, 4.2, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else if (id === 'blanka') {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(0, headY - 6, 9, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
  } else if (id === 'venom') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(f * 2, headY - 2);
    ctx.lineTo(f * 8, headY - 6);
    ctx.lineTo(f * 7, headY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(f * 6.5, headY + 4, 4.5, 2.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'flash') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-f * 4, headY - 3);
    ctx.lineTo(-f * 13, headY - 9);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(f * 2.5, headY - 2, f * 4, 2.2);
  } else if (id === 'wonderwoman') {
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(0, headY - 6, 7.6, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-6, headY - 8, 12, 3);
  } else {
    ctx.fillStyle = spec.eyeColor;
    ctx.fillRect(f * 2.5, headY - 2, f * 4, 2.2);
  }

  // Front Arm
  let handX = f * 18;
  let handY = -16;
  if (action === 'light') {
    handX = f * (20 + 18 * thrust);
    handY = -17;
  } else if (action === 'heavy') {
    handX = f * (20 + 21 * thrust);
    handY = -22;
  } else if (action === 'special' || action === 'super') {
    handX = f * 30;
    handY = -17;
  } else if (action === 'block') {
    handX = f * 12;
    handY = -30;
  } else if (action === 'victory') {
    handX = f * 14;
    handY = -44;
  }
  drawLimb(
    f * 6.5,
    -18,
    f * 13.5,
    -11.5,
    handX,
    handY,
    6.8 * bulky,
    secondary,
    id === 'thanos' ? '#eab308' : primary,
    false,
  );
  // Sculpted clenched fist / gauntlet knuckle
  ctx.fillStyle = flash ? '#ffffff' : id === 'thanos' ? '#eab308' : shadeHex(secondary, 16);
  ctx.strokeStyle = 'rgba(5, 8, 17, 0.78)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(handX + f * 1.8, handY, 3.8 * bulky, 3.2 * bulky, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Iconic handheld props & weapons
  if (id === 'wolverine' || id === 'vega' || id === 'blackpanther') {
    ctx.strokeStyle = id === 'blackpanther' ? '#c084fc' : '#f8fafc';
    ctx.lineWidth = 2;
    for (const dy of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(handX, handY + dy);
      ctx.lineTo(handX + f * 15, handY + dy - 1);
      ctx.stroke();
    }
  } else if (id === 'captainamerica') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(handX + f * 2, handY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(handX + f * 2, handY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(handX + f * 2, handY, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'thor') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(handX + f * 2 - 4, handY - 12, 10, 7);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + f * 3, handY - 7);
    ctx.stroke();
  } else if (id === 'aquaman') {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(handX, handY + 14);
    ctx.lineTo(handX + f * 4, handY - 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(handX + f * 1, handY - 20);
    ctx.lineTo(handX + f * 4, handY - 28);
    ctx.lineTo(handX + f * 7, handY - 20);
    ctx.stroke();
  } else if (id === 'harleyquinn') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(handX - 1, handY - 16, 3, 20);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(handX - 7, handY - 20, 14, 9);
  } else if (id === 'thanos') {
    ['#a855f7', '#3b82f6', '#ef4444', '#facc15'].forEach((gc, idx) => {
      ctx.fillStyle = gc;
      ctx.beginPath();
      ctx.arc(handX + f * (idx * 2 - 2), handY - 1, 1.9, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'loki') {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(handX, handY + 12);
    ctx.lineTo(handX + f * 4, handY - 22);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(handX + f * 4, handY - 24, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'doctorstrange') {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(handX + f * 4, handY, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'greenlantern') {
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(handX, handY, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFighter(
  ctx: CanvasRenderingContext2D,
  rt: FighterRuntimeState,
  fighter: FighterEntity,
  spiderSuitId: SpiderSuitId,
) {
  const spec = FIGHTER_MAP[fighter.id];
  const stage = STAGE_MAP[rt.stageId];
  const progress = fighter.actionDuration > 0 ? fighter.actionTimer / fighter.actionDuration : 0;

  // Wet rooftop / Bifrost mirror reflection
  if (stage.weather === 'rain' || rt.stageId === 'asgard_bifrost') {
    const reflAlpha = Math.max(0.05, 0.2 - (GROUND_Y - fighter.y) / 480);
    ctx.save();
    ctx.translate(fighter.x, GROUND_Y + 6);
    ctx.scale(1, -0.45);
    if (fighter.id === 'spiderman') {
      drawSpiderManExactPose(ctx, {
        x: 0,
        y: 0,
        facing: fighter.facing,
        suitId: spiderSuitId,
        pose: fighter.action,
        elapsed: fighter.animTime,
        scale: spec.scale,
        alpha: reflAlpha,
        progress,
      });
    } else {
      drawStylizedFighter(ctx, fighter.id, 0, 0, fighter.facing, fighter.action, fighter.animTime, 0, spec.scale, reflAlpha, progress, false);
    }
    ctx.restore();
  }

  // Ground shadow
  const airScale = Math.max(0.42, 1 - (GROUND_Y - fighter.y) / 360);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.56)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, GROUND_Y + 4, 48 * spec.scale * 0.55 * airScale, 11 * airScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Super-ready ring on ground
  if (fighter.superMeter >= 100 && rt.phase === 'FIGHT') {
    ctx.save();
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.28 + 0.16 * Math.sin(rt.elapsed * 8);
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 4, 52 + Math.sin(rt.elapsed * 10) * 6, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Afterimage trail
  for (const img of fighter.afterimages) {
    if (fighter.id === 'spiderman') {
      drawSpiderManExactPose(ctx, {
        x: img.x,
        y: img.y,
        facing: img.facing,
        suitId: spiderSuitId,
        pose: img.action,
        elapsed: rt.elapsed,
        scale: spec.scale,
        alpha: img.alpha * 0.55,
      });
    } else {
      drawStylizedFighter(ctx, fighter.id, img.x, img.y, img.facing, img.action, rt.elapsed, 0, spec.scale, img.alpha * 0.55, 0.5, false);
    }
  }

  if (fighter.id === 'spiderman') {
    drawSpiderManExactPose(ctx, {
      x: fighter.x,
      y: fighter.y,
      facing: fighter.facing,
      suitId: spiderSuitId,
      pose: fighter.action,
      elapsed: fighter.animTime,
      hitFlash: fighter.hitFlash,
      scale: spec.scale,
      progress,
      superAura: fighter.action === 'super' || fighter.superMeter >= 100,
      spiderSense: rt.phase === 'FIGHT' && fighter.hitFlash <= 0 && fighter.action === 'block',
    });
  } else {
    drawStylizedFighter(
      ctx,
      fighter.id,
      fighter.x,
      fighter.y,
      fighter.facing,
      fighter.action,
      fighter.animTime,
      fighter.hitFlash,
      spec.scale,
      1,
      progress,
      fighter.action === 'super' || fighter.superMeter >= 100,
    );
  }

  // Sweeping dynamic attack smear arcs
  if (
    (fighter.action === 'light' ||
      fighter.action === 'heavy' ||
      fighter.action === 'kick' ||
      fighter.action === 'super') &&
    progress > 0.14 &&
    progress < 0.78
  ) {
    const f = fighter.facing;
    const arcAlpha = Math.sin(((progress - 0.14) / 0.64) * Math.PI);
    const radius =
      fighter.action === 'super' ? 114 : fighter.action === 'kick' ? 88 : fighter.action === 'heavy' ? 78 : 60;
    const centerY = fighter.y - (fighter.action === 'kick' ? 76 : 92);
    ctx.save();
    ctx.translate(fighter.x + f * 18, centerY);
    ctx.scale(f, 1);
    ctx.globalAlpha = arcAlpha * (fighter.action === 'super' ? 0.92 : 0.74);
    ctx.strokeStyle = fighter.action === 'light' ? '#f8fafc' : spec.accentColor;
    ctx.lineWidth = fighter.action === 'super' ? 14 : fighter.action === 'heavy' || fighter.action === 'kick' ? 9 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius, fighter.action === 'kick' ? -0.95 : fighter.action === 'heavy' ? -1.05 : -0.55, fighter.action === 'heavy' ? 0.65 : 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = fighter.action === 'super' ? 5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, fighter.action === 'kick' ? -0.82 : -0.55, 0.35);
    ctx.stroke();
    ctx.restore();
  }

  // Block energy shield
  if (fighter.action === 'block') {
    ctx.save();
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(fighter.x + fighter.facing * 24, fighter.y - 84, 54, -1.1, 1.1, fighter.facing === -1);
    ctx.stroke();
    ctx.fillStyle = `${spec.accentColor}22`;
    ctx.fill();
    ctx.restore();
  }
}

function drawProjectiles(ctx: CanvasRenderingContext2D, rt: FighterRuntimeState) {
  for (const pr of rt.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);

    // Glow halo
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.radius * 2.2);
    g.addColorStop(0, pr.color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Motion comet trail
    const dir = pr.vx >= 0 ? -1 : 1;
    const trail = ctx.createLinearGradient(0, 0, dir * pr.radius * 3.4, 0);
    trail.addColorStop(0, `${pr.color}cc`);
    trail.addColorStop(1, 'transparent');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(0, -pr.radius * 0.65);
    ctx.lineTo(dir * pr.radius * 3.4, 0);
    ctx.lineTo(0, pr.radius * 0.65);
    ctx.closePath();
    ctx.fill();

    if (pr.kind === 'shield') {
      ctx.rotate(pr.rot);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'batarang') {
      ctx.rotate(pr.rot);
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.lineTo(-4, -10);
      ctx.lineTo(0, -4);
      ctx.lineTo(4, -10);
      ctx.lineTo(18, -4);
      ctx.lineTo(8, 8);
      ctx.lineTo(0, 3);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pr.kind === 'sonic_boom' || pr.kind === 'tiger_shot') {
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(dir * 8, 0, pr.radius * 1.1, -1.1, 1.1, dir > 0);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (pr.kind === 'mystic_ring') {
      ctx.rotate(pr.rot * 0.5);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeRect(-pr.radius * 0.65, -pr.radius * 0.65, pr.radius * 1.3, pr.radius * 1.3);
    } else if (pr.kind === 'omega_beam' || pr.kind === 'heat_vision') {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-pr.radius * 2.1, -5, pr.radius * 4.2, 10);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-pr.radius * 1.8, -2, pr.radius * 3.6, 4);
    } else if (pr.kind === 'web') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -pr.radius * 0.7, Math.sin(a) * -pr.radius * 0.7);
        ctx.lineTo(Math.cos(a) * pr.radius * 0.7, Math.sin(a) * pr.radius * 0.7);
        ctx.stroke();
      }
    } else if (pr.kind === 'pumpkin') {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-5, -4, 4, 4);
      ctx.fillRect(2, -4, 4, 4);
    } else if (pr.kind === 'card') {
      ctx.rotate(pr.rot);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -14, 20, 28);
      ctx.strokeRect(-10, -14, 20, 28);
    } else {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius * 0.46, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function renderFighterCanvas(
  ctx: CanvasRenderingContext2D,
  rt: FighterRuntimeState,
  spiderSuitId: SpiderSuitId,
  canvasWidth: number,
  canvasHeight: number,
): void {
  ctx.save();
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  // Fit full vertical arena cleanly so fighters' heads, bodies, and legs/feet are ALWAYS visible!
  const scale = Math.min(canvasWidth / ARENA_WIDTH, canvasHeight / ARENA_HEIGHT);
  const offX = (canvasWidth - ARENA_WIDTH * scale) * 0.5;
  const offY = (canvasHeight - ARENA_HEIGHT * scale) * 0.5;
  const viewLeft = -offX / scale - 320;
  const viewRight = (canvasWidth - offX) / scale + 320;

  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  const shakeX = rt.screenShake > 0 ? (Math.random() - 0.5) * rt.screenShake : 0;
  const shakeY = rt.screenShake > 0 ? (Math.random() - 0.5) * rt.screenShake * 0.65 : 0;

  ctx.save();
  ctx.translate(ARENA_WIDTH * 0.5 + shakeX, GROUND_Y + shakeY);
  ctx.scale(rt.camZoom, rt.camZoom);
  ctx.translate(-rt.camX, -GROUND_Y);

  drawArenaStage(ctx, rt, viewLeft, viewRight);

  if (rt.superFlashTimer > 0) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.74)';
    ctx.fillRect(viewLeft, -140, viewRight - viewLeft, ARENA_HEIGHT + 280);
    const owner = rt.superFlashOwner !== null ? rt.fighters[rt.superFlashOwner] : rt.fighters[0];
    ctx.strokeStyle = rt.superFlashColor;
    ctx.lineWidth = 4.5;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rt.elapsed * 4.5;
      ctx.beginPath();
      ctx.moveTo(owner.x + Math.cos(a) * 40, owner.y - 84 + Math.sin(a) * 40);
      ctx.lineTo(owner.x + Math.cos(a) * 490, owner.y - 84 + Math.sin(a) * 490);
      ctx.stroke();
    }
  }

  const [p1, p2] = rt.fighters;
  if (isAttackAction(p1.action)) {
    drawFighter(ctx, rt, p2, spiderSuitId);
    drawFighter(ctx, rt, p1, spiderSuitId);
  } else {
    drawFighter(ctx, rt, p1, spiderSuitId);
    drawFighter(ctx, rt, p2, spiderSuitId);
  }

  drawProjectiles(ctx, rt);

  for (const pt of rt.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    if (pt.ring) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.spark) {
      const ang = Math.atan2(pt.vy, pt.vx);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + Math.cos(ang) * pt.size, pt.y + Math.sin(ang) * pt.size);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const ft of rt.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = `800 ${Math.round(28 * ft.scale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#09090b';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  if (rt.superFlashTimer > 0) {
    ctx.save();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 9;
    ctx.strokeText(rt.superFlashName, ARENA_WIDTH * 0.5, 290);
    ctx.fillText(rt.superFlashName, ARENA_WIDTH * 0.5, 290);
    ctx.restore();
  }

  const vig = ctx.createRadialGradient(
    ARENA_WIDTH * 0.5,
    ARENA_HEIGHT * 0.5,
    ARENA_WIDTH * 0.34,
    ARENA_WIDTH * 0.5,
    ARENA_HEIGHT * 0.5,
    ARENA_WIDTH * 0.72,
  );
  vig.addColorStop(0, 'transparent');
  vig.addColorStop(1, 'rgba(2, 6, 23, 0.36)');
  ctx.fillStyle = vig;
  ctx.fillRect(viewLeft, -140, viewRight - viewLeft, ARENA_HEIGHT + 280);

  ctx.restore();
}

export function renderFighterPortrait(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  spiderSuitId: SpiderSuitId,
  width: number,
  height: number,
  elapsed = 0,
): void {
  const spec = FIGHTER_MAP[id];
  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(
    0,
    spec.universe === 'streetfighter' ? '#27131a' : spec.alignment === 'hero' ? '#0f172a' : '#1f1024',
  );
  bg.addColorStop(1, spec.primaryColor);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (id === 'spiderman') {
    drawSpiderManExactPose(ctx, {
      x: width * 0.5,
      y: height * 1.48,
      facing: 1,
      suitId: spiderSuitId,
      pose: 'idle',
      elapsed,
      scale: Math.min(width, height) / 48,
    });
  } else {
    drawStylizedFighter(
      ctx,
      id,
      width * 0.5,
      height * 1.48,
      1,
      'idle',
      elapsed,
      0,
      Math.min(width, height) / 48,
      1,
      0,
      false,
    );
  }
}
