import { EldenEnemy, EldenProject, EldenTile } from '../types/elden';
import { EldenSfxKind } from './eldenAudio';
import { ELDEN_BUILD_CLASSES } from './eldenPresets';

export interface EldenParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  glow: boolean;
}

export interface EldenPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface EldenSlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  heavy: boolean;
}

export interface EldenProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  fromPlayer: boolean;
  life: number;
}

export interface EldenRuntimeEnemy extends EldenEnemy {
  originX: number;
  originY: number;
  alive: boolean;
  facing: number;
  attackCooldown: number;
  windupTimer: number; // telegraph windup before striking
  windupDuration: number;
  attackKind: 'cleave' | 'slam' | 'barrage';
  staggerTimer: number;
  hitFlash: number;
}

export interface EldenRuntimePlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  fp: number;
  maxFp: number;
  stamina: number;
  maxStamina: number;
  flasks: number;
  maxFlasks: number;
  runes: number;
  rollTimer: number;
  rollCooldown: number;
  rollDirX: number;
  rollDirY: number;
  attackTimer: number;
  comboStep: number;
  comboWindow: number;
  guarding: boolean;
  parryWindow: number;
  invulnTimer: number;
  hitFlash: number;
  walkPhase: number;
}

export interface EldenAshMote {
  nx: number;
  ny: number;
  phase: number;
  speed: number;
  size: number;
}

export interface EldenRuntimeState {
  player: EldenRuntimePlayer;
  enemies: EldenRuntimeEnemy[];
  collectedRuneIds: Set<string>;
  litGraceIds: Set<string>;
  activeSpawn: { x: number; y: number };
  bloodstain: { x: number; y: number; runes: number } | null;
  particles: EldenParticle[];
  popups: EldenPopup[];
  slashes: EldenSlashArc[];
  projectiles: EldenProjectile[];
  ashMotes: EldenAshMote[];
  bossEngagedId: string | null;
  shakeTrauma: number;
  graceBannerTimer: number;
  graceBannerText: string;
  elapsed: number;
  camX: number;
  camY: number;
}

function makeAshMotes(count = 46): EldenAshMote[] {
  const arr: EldenAshMote[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({
      nx: ((i * 89 + 17) % 1000) / 1000,
      ny: ((i * 151 + 29) % 1000) / 1000,
      phase: i * 0.65,
      speed: 0.03 + ((i * 19) % 10) * 0.01,
      size: 1.4 + (i % 3) * 0.9,
    });
  }
  return arr;
}

export function createEldenRuntime(project: EldenProject, preserveRunes = 0): EldenRuntimeState {
  const cls = ELDEN_BUILD_CLASSES[project.buildClass] ?? ELDEN_BUILD_CLASSES.vagabond;
  return {
    player: {
      x: project.spawn.x + 0.5,
      y: project.spawn.y + 0.5,
      vx: 0,
      vy: 0,
      facingX: 1,
      facingY: 0,
      hp: cls.maxHp,
      maxHp: cls.maxHp,
      fp: cls.maxFp,
      maxFp: cls.maxFp,
      stamina: cls.maxStamina,
      maxStamina: cls.maxStamina,
      flasks: 4,
      maxFlasks: 4,
      runes: preserveRunes,
      rollTimer: 0,
      rollCooldown: 0,
      rollDirX: 1,
      rollDirY: 0,
      attackTimer: 0,
      comboStep: 0,
      comboWindow: 0,
      guarding: false,
      parryWindow: 0,
      invulnTimer: 0,
      hitFlash: 0,
      walkPhase: 0,
    },
    enemies: project.enemies.map((e) => ({
      ...e,
      originX: e.x,
      originY: e.y,
      alive: true,
      facing: -1,
      attackCooldown: 1.0,
      windupTimer: 0,
      windupDuration: 0.65,
      attackKind: 'cleave',
      staggerTimer: 0,
      hitFlash: 0,
    })),
    collectedRuneIds: new Set(),
    litGraceIds: new Set(project.graces.length > 0 ? [project.graces[0].id] : []),
    activeSpawn: { x: project.spawn.x, y: project.spawn.y },
    bloodstain: null,
    particles: [],
    popups: [],
    slashes: [],
    projectiles: [],
    ashMotes: makeAshMotes(48),
    bossEngagedId: null,
    shakeTrauma: 0,
    graceBannerTimer: 0,
    graceBannerText: '',
    elapsed: 0,
    camX: 0,
    camY: 0,
  };
}

export interface EldenCanvasMetrics {
  width: number;
  height: number;
  tileW: number;
  tileH: number;
  camX: number;
  camY: number;
}

export function computeEldenMetrics(
  project: EldenProject,
  width: number,
  height: number,
  camX: number,
  camY: number,
): EldenCanvasMetrics {
  const tileW = Math.max(36, Math.min(54, Math.floor(height / (project.rows + 1.2))));
  const tilt = 1 - Math.max(0.14, Math.min(0.36, project.depthTilt || 0.22));
  const tileH = Math.round(tileW * tilt);
  return { width, height, tileW, tileH, camX, camY };
}

export function eldenScreenToGrid(
  project: EldenProject,
  m: EldenCanvasMetrics,
  px: number,
  py: number,
): { gx: number; gy: number } | null {
  const gx = Math.floor((px + m.camX) / m.tileW);
  const gy = Math.floor((py + m.camY) / m.tileH);
  if (gx < 0 || gy < 0 || gx >= project.cols || gy >= project.rows) return null;
  return { gx, gy };
}

export interface EldenInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  rollPressed: boolean;
  lightAttackPressed: boolean;
  heavyAttackPressed: boolean;
  guardHeld: boolean;
  guardJustPressed: boolean;
  flaskPressed: boolean;
  restPressed: boolean;
}

export interface EldenStepResult {
  sfx: EldenSfxKind[];
  outcome?: 'victory' | 'you_died';
}

function isBlockingTile(t: EldenTile): boolean {
  return t.kind === 'wall' || t.kind === 'pillar';
}

function collidesWorld(project: EldenProject, x: number, y: number, radius = 0.34): boolean {
  if (x - radius < 0 || x + radius > project.cols || y - radius < 2.2 || y + radius > project.rows) {
    return true;
  }
  for (const t of project.tiles) {
    if (!isBlockingTile(t)) continue;
    if (x + radius > t.x && x - radius < t.x + t.w && y + radius > t.y && y - radius < t.y + t.h) {
      return true;
    }
  }
  return false;
}

export function stepEldenEngine(
  project: EldenProject,
  rt: EldenRuntimeState,
  input: EldenInput,
  dtRaw: number,
): EldenStepResult {
  const dt = Math.min(0.04, Math.max(0.004, dtRaw));
  const sfx: EldenSfxKind[] = [];
  rt.elapsed += dt;

  const p = rt.player;
  const cls = ELDEN_BUILD_CLASSES[project.buildClass] ?? ELDEN_BUILD_CLASSES.vagabond;

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
  if (p.rollTimer > 0) p.rollTimer = Math.max(0, p.rollTimer - dt);
  if (p.rollCooldown > 0) p.rollCooldown = Math.max(0, p.rollCooldown - dt);
  if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
  if (p.comboWindow > 0) {
    p.comboWindow = Math.max(0, p.comboWindow - dt);
    if (p.comboWindow === 0) p.comboStep = 0;
  }
  if (p.parryWindow > 0) p.parryWindow = Math.max(0, p.parryWindow - dt);
  if (rt.shakeTrauma > 0) rt.shakeTrauma = Math.max(0, rt.shakeTrauma - dt * 2.5);
  if (rt.graceBannerTimer > 0) rt.graceBannerTimer = Math.max(0, rt.graceBannerTimer - dt);

  p.guarding = input.guardHeld && p.rollTimer <= 0 && p.attackTimer <= 0;
  if (input.guardJustPressed && p.stamina >= 10) {
    p.parryWindow = 0.24;
  }

  // Regenerate Stamina smoothly (slower while guarding)
  if (p.rollTimer <= 0 && p.attackTimer <= 0) {
    const regen = p.guarding ? 12 : 34;
    p.stamina = Math.min(p.maxStamina, p.stamina + regen * dt);
  }
  p.fp = Math.min(p.maxFp, p.fp + 2.5 * dt);

  const spawnBurst = (x: number, y: number, color: string, count = 12, glow = true) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.8 + Math.random() * 4.2;
      rt.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.46,
        maxLife: 0.46,
        color,
        size: 2.8 + Math.random() * 3,
        glow,
      });
    }
  };

  const addPopup = (x: number, y: number, text: string, color: string) => {
    rt.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  };

  // Movement
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (mx !== 0 && my !== 0) {
    mx *= 0.7071;
    my *= 0.7071;
  }
  if ((mx !== 0 || my !== 0) && p.rollTimer <= 0) {
    p.facingX = mx;
    p.facingY = my;
    p.walkPhase += dt * 11;
  }

  // Dodge Roll (with i-frames)
  if (input.rollPressed && p.rollCooldown <= 0 && p.stamina >= 22) {
    p.stamina -= 22;
    p.rollTimer = 0.24;
    p.rollCooldown = 0.42;
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    p.rollDirX = mx !== 0 || my !== 0 ? mx : p.facingX;
    p.rollDirY = mx !== 0 || my !== 0 ? my : p.facingY;
    sfx.push('roll');
    spawnBurst(p.x, p.y, '#cbd5e1', 7, false);
  }

  const moveSpd =
    p.rollTimer > 0
      ? cls.moveSpeed * 2.25
      : p.attackTimer > 0
        ? cls.moveSpeed * 0.42
        : p.guarding
          ? cls.moveSpeed * 0.55
          : cls.moveSpeed;
  const stepX = (p.rollTimer > 0 ? p.rollDirX : mx) * moveSpd * dt;
  const stepY = (p.rollTimer > 0 ? p.rollDirY : my) * moveSpd * dt;

  if (!collidesWorld(project, p.x + stepX, p.y)) p.x += stepX;
  if (!collidesWorld(project, p.x, p.y + stepY)) p.y += stepY;

  // Crimson Flask Healing
  if (input.flaskPressed && p.flasks > 0 && p.hp < p.maxHp) {
    p.flasks -= 1;
    const healAmt = Math.round(p.maxHp * 0.55);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    sfx.push('flask');
    spawnBurst(p.x, p.y, '#fbbf24', 18);
    addPopup(p.x, p.y - 0.6, `+${healAmt} HP`, '#fbbf24');
  }

  // Site of Grace Activation & Resting
  for (const gr of project.graces) {
    const dist = Math.hypot(p.x - (gr.x + 0.5), p.y - (gr.y + 0.5));
    if (dist < 1.35) {
      if (!rt.litGraceIds.has(gr.id)) {
        rt.litGraceIds.add(gr.id);
        rt.activeSpawn = { x: gr.x, y: gr.y };
        rt.graceBannerTimer = 2.4;
        rt.graceBannerText = `LOST GRACE DISCOVERED · ${gr.name.toUpperCase()}`;
        sfx.push('grace');
        spawnBurst(gr.x + 0.5, gr.y + 0.5, '#fde047', 22);
      } else if (input.restPressed) {
        p.hp = p.maxHp;
        p.fp = p.maxFp;
        p.stamina = p.maxStamina;
        p.flasks = p.maxFlasks;
        rt.activeSpawn = { x: gr.x, y: gr.y };
        rt.graceBannerTimer = 2.0;
        rt.graceBannerText = `RESTED AT ${gr.name.toUpperCase()}`;
        sfx.push('grace');
        spawnBurst(gr.x + 0.5, gr.y + 0.5, '#fde047', 16);
      }
    }
  }

  // Trap Hazard Tiles
  for (const t of project.tiles) {
    if (t.kind !== 'trap') continue;
    if (p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h) {
      if (p.invulnTimer <= 0) {
        p.hp -= 16;
        p.invulnTimer = 0.85;
        p.hitFlash = 0.2;
        rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.45);
        sfx.push('hurt');
        spawnBurst(p.x, p.y, '#ef4444', 10);
        addPopup(p.x, p.y - 0.5, '-16', '#f87171');
      }
    }
  }

  // Collect Runes & Bloodstain Recovery
  for (const rn of project.runes) {
    if (rt.collectedRuneIds.has(rn.id)) continue;
    if (Math.hypot(p.x - (rn.x + 0.5), p.y - (rn.y + 0.5)) < 0.95) {
      rt.collectedRuneIds.add(rn.id);
      p.runes += rn.amount;
      sfx.push('grace');
      spawnBurst(rn.x + 0.5, rn.y + 0.5, '#fde047', 12);
      addPopup(rn.x + 0.5, rn.y - 0.5, `+${rn.amount} RUNES`, '#fde047');
    }
  }
  if (rt.bloodstain && Math.hypot(p.x - rt.bloodstain.x, p.y - rt.bloodstain.y) < 1.0) {
    p.runes += rt.bloodstain.runes;
    addPopup(p.x, p.y - 0.6, `RECOVERED ${rt.bloodstain.runes}`, '#fde047');
    rt.bloodstain = null;
    sfx.push('grace');
  }

  // Player Light Combo Slash
  const strikeAngle = Math.atan2(p.facingY, p.facingX);
  if (input.lightAttackPressed && p.attackTimer <= 0 && p.rollTimer <= 0 && p.stamina >= 14) {
    p.stamina -= 14;
    p.attackTimer = 0.22;
    p.comboStep = (p.comboStep % 3) + 1;
    p.comboWindow = 0.75;
    const dmg = Math.round(cls.lightDamage * (p.comboStep === 3 ? 1.35 : 1));
    const reach = p.comboStep === 3 ? 2.1 : 1.75;
    sfx.push('slash');

    rt.slashes.push({
      x: p.x + Math.cos(strikeAngle) * 0.55,
      y: p.y + Math.sin(strikeAngle) * 0.55,
      angle: strikeAngle,
      radius: reach,
      color: cls.ashColor,
      life: 0.16,
      maxLife: 0.16,
      heavy: false,
    });

    for (const en of rt.enemies) {
      if (!en.alive) continue;
      const dx = en.x + 0.5 - p.x;
      const dy = en.y + 0.5 - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reach + (en.tier === 'boss' ? 0.55 : 0.25)) {
        const finalDmg = en.staggerTimer > 0 ? Math.round(dmg * 1.5) : dmg;
        en.hp -= finalDmg;
        en.hitFlash = 0.14;
        rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.28);
        sfx.push('hit');
        spawnBurst(en.x + 0.5, en.y + 0.5, cls.ashColor, 10);
        addPopup(
          en.x + 0.5,
          en.y - 0.5,
          en.staggerTimer > 0 ? `${finalDmg} CRIT!` : `${finalDmg}`,
          en.staggerTimer > 0 ? '#fde047' : '#ffffff',
        );
        if (en.hp <= 0) {
          en.alive = false;
          const reward = en.tier === 'boss' ? 5000 : en.tier === 'knight' ? 650 : 250;
          p.runes += reward;
          spawnBurst(en.x + 0.5, en.y + 0.5, project.theme.accentGold, 24);
          if (en.tier === 'boss') {
            rt.graceBannerTimer = 3.2;
            rt.graceBannerText = 'GREAT ENEMY FELLED';
            sfx.push('victory');
          }
        }
      }
    }
  }

  // Heavy / Ash of War Crescent Wave
  if (
    input.heavyAttackPressed &&
    p.attackTimer <= 0 &&
    p.rollTimer <= 0 &&
    p.stamina >= 24 &&
    p.fp >= 18
  ) {
    p.stamina -= 24;
    p.fp -= 18;
    p.attackTimer = 0.34;
    sfx.push('heavy');
    rt.slashes.push({
      x: p.x + Math.cos(strikeAngle) * 0.7,
      y: p.y + Math.sin(strikeAngle) * 0.7,
      angle: strikeAngle,
      radius: 2.35,
      color: cls.ashColor,
      life: 0.24,
      maxLife: 0.24,
      heavy: true,
    });
    rt.projectiles.push({
      x: p.x + Math.cos(strikeAngle) * 0.6,
      y: p.y + Math.sin(strikeAngle) * 0.6,
      vx: Math.cos(strikeAngle) * 12.5,
      vy: Math.sin(strikeAngle) * 12.5,
      radius: 0.65,
      damage: cls.heavyDamage,
      color: cls.ashColor,
      fromPlayer: true,
      life: 0.85,
    });
  }

  // Projectiles Update
  for (let i = rt.projectiles.length - 1; i >= 0; i--) {
    const pr = rt.projectiles[i];
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;

    if (pr.fromPlayer) {
      let hitAny = false;
      for (const en of rt.enemies) {
        if (!en.alive) continue;
        if (Math.hypot(pr.x - (en.x + 0.5), pr.y - (en.y + 0.5)) < pr.radius + 0.55) {
          en.hp -= pr.damage;
          en.hitFlash = 0.16;
          en.staggerTimer = Math.max(en.staggerTimer, 0.9);
          rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.35);
          sfx.push('hit');
          spawnBurst(en.x + 0.5, en.y + 0.5, pr.color, 14);
          addPopup(en.x + 0.5, en.y - 0.6, `${pr.damage} ASH!`, pr.color);
          hitAny = true;
          if (en.hp <= 0) {
            en.alive = false;
            const reward = en.tier === 'boss' ? 5000 : en.tier === 'knight' ? 650 : 250;
            p.runes += reward;
            if (en.tier === 'boss') {
              rt.graceBannerTimer = 3.2;
              rt.graceBannerText = 'GREAT ENEMY FELLED';
              sfx.push('victory');
            }
          }
          break;
        }
      }
      if (hitAny || pr.life <= 0) rt.projectiles.splice(i, 1);
    } else {
      if (Math.hypot(pr.x - p.x, pr.y - p.y) < pr.radius + 0.4 && p.invulnTimer <= 0) {
        const dmg = p.guarding ? Math.round(pr.damage * 0.25) : pr.damage;
        p.hp -= dmg;
        p.invulnTimer = 0.7;
        p.hitFlash = 0.18;
        rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.45);
        sfx.push(p.guarding ? 'parry' : 'hurt');
        spawnBurst(p.x, p.y, '#ef4444', 10);
        addPopup(p.x, p.y - 0.5, `-${dmg}`, '#f87171');
        rt.projectiles.splice(i, 1);
      } else if (pr.life <= 0) {
        rt.projectiles.splice(i, 1);
      }
    }
  }

  // Enemy AI + Telegraphed Attacks + Parry/Damage Resolution
  for (const en of rt.enemies) {
    if (!en.alive) continue;
    if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
    if (en.staggerTimer > 0) {
      en.staggerTimer = Math.max(0, en.staggerTimer - dt);
      continue;
    }
    if (en.attackCooldown > 0) en.attackCooldown = Math.max(0, en.attackCooldown - dt);

    const ex = en.x + 0.5;
    const ey = en.y + 0.5;
    const dx = p.x - ex;
    const dy = p.y - ey;
    const dist = Math.hypot(dx, dy);
    en.facing = dx >= 0 ? 1 : -1;

    const aggroRange = en.tier === 'boss' ? 9.0 : 5.8;
    if (en.tier === 'boss' && dist < aggroRange && rt.bossEngagedId !== en.id) {
      rt.bossEngagedId = en.id;
      sfx.push('bossRoar');
    }

    if (en.windupTimer > 0) {
      en.windupTimer -= dt;
      if (en.windupTimer <= 0) {
        // Execute Telegraphed Attack
        const strikeRange = en.attackKind === 'slam' ? 2.6 : en.tier === 'boss' ? 2.2 : 1.5;
        if (en.attackKind === 'barrage') {
          const ang = Math.atan2(dy, dx);
          [-0.22, 0, 0.22].forEach((offset) => {
            rt.projectiles.push({
              x: ex,
              y: ey,
              vx: Math.cos(ang + offset) * 8.5,
              vy: Math.sin(ang + offset) * 8.5,
              radius: 0.45,
              damage: Math.round(en.damage * 0.75),
              color: '#f59e0b',
              fromPlayer: false,
              life: 1.5,
            });
          });
          sfx.push('bossRoar');
        } else {
          rt.slashes.push({
            x: ex,
            y: ey,
            angle: Math.atan2(dy, dx),
            radius: strikeRange,
            color: '#ef4444',
            life: 0.2,
            maxLife: 0.2,
            heavy: en.attackKind === 'slam',
          });
          if (en.attackKind === 'slam') {
            rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.45);
            spawnBurst(ex, ey, '#f59e0b', 18);
          }
          if (dist <= strikeRange && p.invulnTimer <= 0) {
            if (p.parryWindow > 0) {
              // Perfect Parry -> Stagger Enemy!
              en.staggerTimer = 2.1;
              en.hp -= 20;
              sfx.push('parry');
              spawnBurst(p.x, p.y, '#fde047', 18);
              addPopup(en.x + 0.5, en.y - 0.7, 'PARRY STANCE BREAK!', '#fde047');
            } else if (p.guarding && p.stamina >= 15) {
              p.stamina -= 15;
              const chip = Math.round(en.damage * 0.22);
              p.hp -= chip;
              p.invulnTimer = 0.45;
              sfx.push('hit');
              addPopup(p.x, p.y - 0.5, `BLOCKED -${chip}`, '#93c5fd');
            } else {
              p.hp -= en.damage;
              p.invulnTimer = 0.75;
              p.hitFlash = 0.22;
              rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.65);
              sfx.push('hurt');
              spawnBurst(p.x, p.y, '#ef4444', 14);
              addPopup(p.x, p.y - 0.5, `-${en.damage}`, '#f87171');
            }
          }
        }
        en.attackCooldown = en.tier === 'boss' ? 1.15 : 1.35;
      }
      continue;
    }

    if (dist <= aggroRange) {
      if (dist <= (en.tier === 'boss' ? 1.9 : 1.35) && en.attackCooldown <= 0) {
        en.windupDuration = en.tier === 'boss' ? 0.68 : 0.55;
        en.windupTimer = en.windupDuration;
        en.attackKind =
          en.tier === 'boss' && en.hp < en.maxHp * 0.6 && Math.random() < 0.45
            ? 'slam'
            : 'cleave';
      } else if (en.tier === 'boss' && dist > 4.2 && en.attackCooldown <= 0) {
        en.windupDuration = 0.75;
        en.windupTimer = en.windupDuration;
        en.attackKind = 'barrage';
      } else if (dist > 1.1) {
        const vx = (dx / dist) * en.speed * dt;
        const vy = (dy / dist) * en.speed * dt;
        if (!collidesWorld(project, ex + vx, ey, 0.35)) en.x += vx;
        if (!collidesWorld(project, ex, ey + vy, 0.35)) en.y += vy;
      }
    }
  }

  // Update particles, popups, slash arcs
  for (let i = rt.particles.length - 1; i >= 0; i--) {
    const pt = rt.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) rt.particles.splice(i, 1);
  }
  for (let i = rt.popups.length - 1; i >= 0; i--) {
    rt.popups[i].y -= 0.75 * dt;
    rt.popups[i].life -= dt;
    if (rt.popups[i].life <= 0) rt.popups.splice(i, 1);
  }
  for (let i = rt.slashes.length - 1; i >= 0; i--) {
    rt.slashes[i].life -= dt;
    if (rt.slashes[i].life <= 0) rt.slashes.splice(i, 1);
  }

  // Check Victory (All Bosses defeated, or all enemies if no boss)
  const bosses = rt.enemies.filter((e) => e.tier === 'boss');
  const winCondition =
    bosses.length > 0
      ? bosses.every((b) => !b.alive)
      : rt.enemies.length > 0 && rt.enemies.every((e) => !e.alive);

  if (winCondition && rt.graceBannerTimer < 1.2) {
    return { sfx, outcome: 'victory' };
  }

  if (p.hp <= 0) {
    sfx.push('youDied');
    return { sfx, outcome: 'you_died' };
  }

  return { sfx };
}

// ---------- 2.2D DARK FANTASY RENDERER ----------

function hexToRgba(hex: string, alpha: number): string {
  const c = (hex || '').replace('#', '').trim();
  const full = c.length === 3 ? c.split('').map((ch) => ch + ch).join('') : c;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export function renderEldenCanvas(
  ctx: CanvasRenderingContext2D,
  project: EldenProject,
  rt: EldenRuntimeState,
  width: number,
  height: number,
  isEditing: boolean,
  hoverGrid: { gx: number; gy: number } | null,
  selectedId: string | null,
): EldenCanvasMetrics {
  const m = computeEldenMetrics(project, width, height, rt.camX, rt.camY);

  const worldW = project.cols * m.tileW;
  const worldH = project.rows * m.tileH;
  const targetX = Math.max(0, Math.min(Math.max(0, worldW - width), rt.player.x * m.tileW - width * 0.45));
  const targetY = Math.max(0, Math.min(Math.max(0, worldH - height), rt.player.y * m.tileH - height * 0.55));
  rt.camX += (targetX - rt.camX) * 0.14;
  rt.camY += (targetY - rt.camY) * 0.14;
  m.camX = rt.camX;
  m.camY = rt.camY;

  const sx = rt.shakeTrauma > 0 ? (Math.random() - 0.5) * 14 * rt.shakeTrauma : 0;
  const sy = rt.shakeTrauma > 0 ? (Math.random() - 0.5) * 14 * rt.shakeTrauma : 0;

  ctx.save();
  ctx.translate(sx, sy);

  // Dark Fantasy Sky Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, project.theme.skyTop);
  sky.addColorStop(0.65, project.theme.skyBottom);
  sky.addColorStop(1, '#09090b');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // Distant Luminous World Tree (Golden Erdtree Silhouette + Branches + Canopy Glow)
  drawWorldTreeHorizon(ctx, project, rt, width, height, m.camX);

  ctx.save();
  ctx.translate(-m.camX, -m.camY);

  // 2.2D Oblique Tilted Slabs & Gothic Structures
  for (const t of project.tiles) {
    const bx = t.x * m.tileW;
    const by = t.y * m.tileH;
    const bw = t.w * m.tileW;
    const bh = t.h * m.tileH;
    const elevPx = t.elevation * 9;

    if (t.kind === 'trap') {
      ctx.fillStyle = '#3f1515';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#dc2626';
      for (let sxPos = bx + 6; sxPos < bx + bw - 4; sxPos += 14) {
        ctx.beginPath();
        ctx.moveTo(sxPos, by + bh - 4);
        ctx.lineTo(sxPos + 5, by + 4);
        ctx.lineTo(sxPos + 10, by + bh - 4);
        ctx.closePath();
        ctx.fill();
      }
      continue;
    }

    const isBlocking = t.kind === 'wall' || t.kind === 'pillar';
    const topY = isBlocking ? by - elevPx : by;

    // 2.2D Front Face Thickness
    ctx.fillStyle = project.theme.stoneSide;
    ctx.fillRect(bx, topY + bh, bw, isBlocking ? elevPx + 8 : 12);

    // 2.2D Top Surface
    const tGrad = ctx.createLinearGradient(bx, topY, bx, topY + bh);
    tGrad.addColorStop(0, project.theme.stoneTop);
    tGrad.addColorStop(1, project.theme.stoneSide);
    ctx.fillStyle = t.kind === 'bridge' ? '#4a453c' : tGrad;
    ctx.fillRect(bx, topY, bw, bh);

    // Gothic Stone Flagstone Seams & Golden Edge Trim
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1;
    for (let gx = bx + m.tileW; gx < bx + bw; gx += m.tileW) {
      ctx.beginPath();
      ctx.moveTo(gx, topY);
      ctx.lineTo(gx, topY + bh);
      ctx.stroke();
    }
    ctx.fillStyle = hexToRgba(project.theme.accentGold, 0.22);
    ctx.fillRect(bx, topY, bw, 2);

    if (t.id === selectedId) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, topY, bw, bh);
    }
  }

  // Editor Grid Overlay
  if (isEditing) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= project.cols; x++) {
      ctx.beginPath();
      ctx.moveTo(x * m.tileW, 0);
      ctx.lineTo(x * m.tileW, project.rows * m.tileH);
      ctx.stroke();
    }
    for (let y = 0; y <= project.rows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * m.tileH);
      ctx.lineTo(project.cols * m.tileW, y * m.tileH);
      ctx.stroke();
    }
    if (hoverGrid) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.fillRect(hoverGrid.gx * m.tileW, hoverGrid.gy * m.tileH, m.tileW, m.tileH);
      ctx.strokeStyle = '#fbbf24';
      ctx.strokeRect(hoverGrid.gx * m.tileW, hoverGrid.gy * m.tileH, m.tileW, m.tileH);
    }
  }

  // Torch Braziers with Warm Flickering Additive Light Pools
  for (const tc of project.torches) {
    const tx = (tc.x + 0.5) * m.tileW;
    const ty = (tc.y + 0.5) * m.tileH;
    const flick = 1 + Math.sin(rt.elapsed * 12 + tc.x) * 0.1;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(tx, ty - 6, 3, tx, ty - 6, m.tileW * 2.1 * flick);
    g.addColorStop(0, hexToRgba(tc.color, 0.42));
    g.addColorStop(0.5, hexToRgba(tc.color, 0.12));
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tx, ty - 6, m.tileW * 2.1 * flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#334155';
    ctx.fillRect(tx - 4, ty - 8, 8, 12);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(tx, ty - 11, 4.5 * flick, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sites of Grace (Golden Floating Runic Flame)
  for (const gr of project.graces) {
    const gx = (gr.x + 0.5) * m.tileW;
    const gy = (gr.y + 0.5) * m.tileH;
    const lit = rt.litGraceIds.has(gr.id);
    const col = lit ? '#fde047' : '#94a3b8';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(gx, gy - 8, 2, gx, gy - 8, m.tileW * (lit ? 1.8 : 0.9));
    g.addColorStop(0, hexToRgba(col, lit ? 0.65 : 0.25));
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy - 8, m.tileW * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 4, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 18 - Math.sin(rt.elapsed * 6) * 2);
    ctx.lineTo(gx + 6, gy - 4);
    ctx.lineTo(gx, gy + 2);
    ctx.lineTo(gx - 6, gy - 4);
    ctx.closePath();
    ctx.fill();
  }

  // Golden Runes Pickups & Fallen Bloodstain
  for (const rn of project.runes) {
    if (rt.collectedRuneIds.has(rn.id)) continue;
    const rx = (rn.x + 0.5) * m.tileW;
    const ry = (rn.y + 0.5) * m.tileH + Math.sin(rt.elapsed * 4 + rn.x) * 3;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(rx, ry, 2, rx, ry, 18);
    gl.addColorStop(0, 'rgba(253, 224, 71, 0.7)');
    gl.addColorStop(1, 'transparent');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(rx, ry, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (rt.bloodstain) {
    const bx = rt.bloodstain.x * m.tileW;
    const by = rt.bloodstain.y * m.tileH;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, 10 + Math.sin(rt.elapsed * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sortable 2.2D Actors (Enemies + Player by Y depth!)
  const actors: Array<{ y: number; draw: () => void }> = [];

  for (const en of rt.enemies) {
    if (!en.alive) continue;
    actors.push({
      y: en.y,
      draw: () => {
        const ex = (en.x + 0.5) * m.tileW;
        const ey = (en.y + 0.5) * m.tileH;
        const scale = en.tier === 'boss' ? 1.65 : en.tier === 'knight' ? 1.2 : 0.95;

        // Ground Contact Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(ex, ey + 10 * scale, 14 * scale, 6 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Telegraph Windup Danger Ring!
        if (en.windupTimer > 0) {
          const pct = 1 - en.windupTimer / en.windupDuration;
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(ex, ey + 4, (24 + pct * 22) * scale, (14 + pct * 12) * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Stagger Golden Sigil
        if (en.staggerTimer > 0) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(ex, ey - 28 * scale, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Armored Body + Cloak + Weapon
        ctx.fillStyle = en.hitFlash > 0 ? '#ffffff' : en.color;
        ctx.fillRect(ex - 10 * scale, ey - 22 * scale, 20 * scale, 28 * scale);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(ex - 7 * scale, ey - 28 * scale, 14 * scale, 10 * scale);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ex + (en.facing > 0 ? 1 : -5), ey - 24 * scale, 4, 3);

        // Enemy Sword / Halberd
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3 * scale;
        ctx.beginPath();
        ctx.moveTo(ex + en.facing * 8 * scale, ey - 6 * scale);
        ctx.lineTo(
          ex + en.facing * (en.windupTimer > 0 ? 6 : 20) * scale,
          ey - (en.windupTimer > 0 ? 28 : 14) * scale,
        );
        ctx.stroke();

        // Compact Overhead HP bar for regular enemies
        if (en.tier !== 'boss' && en.hp < en.maxHp) {
          ctx.fillStyle = '#09090b';
          ctx.fillRect(ex - 18, ey - 36 * scale, 36, 4);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(ex - 18, ey - 36 * scale, 36 * Math.max(0, en.hp / en.maxHp), 4);
        }
      },
    });
  }

  // Player Knight
  const p = rt.player;
  const cls = ELDEN_BUILD_CLASSES[project.buildClass] ?? ELDEN_BUILD_CLASSES.vagabond;
  actors.push({
    y: p.y - 0.5,
    draw: () => {
      const px = p.x * m.tileW;
      const py = p.y * m.tileH;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(px, py + 10, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (p.rollTimer > 0) ctx.globalAlpha = 0.55;

      // Flowing Cloak
      ctx.fillStyle = cls.cloakColor;
      ctx.beginPath();
      ctx.moveTo(px - p.facingX * 4, py - 16);
      ctx.lineTo(px - p.facingX * 17, py + 8 + Math.sin(rt.elapsed * 9) * 2);
      ctx.lineTo(px, py + 6);
      ctx.closePath();
      ctx.fill();

      // Armor Torso & Helm
      ctx.fillStyle = p.hitFlash > 0 ? '#ef4444' : cls.armorColor;
      ctx.fillRect(px - 8, py - 18, 16, 22);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px - 6, py - 26, 12, 9);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(px + (p.facingX >= 0 ? 1 : -5), py - 22, 4, 2);

      // Guarding Runic Shield
      if (p.guarding) {
        ctx.strokeStyle = p.parryWindow > 0 ? '#fde047' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px + p.facingX * 11, py - 8, 11, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      } else {
        // Longsword / Katana
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px + p.facingX * 6, py - 7);
        ctx.lineTo(px + p.facingX * 20, py - 17);
        ctx.stroke();
      }
      ctx.restore();
    },
  });

  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();

  // Sword Slash Arcs
  for (const sl of rt.slashes) {
    const sxp = sl.x * m.tileW;
    const syp = sl.y * m.tileH;
    const alpha = Math.max(0, sl.life / sl.maxLife);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexToRgba(sl.color, alpha);
    ctx.lineWidth = sl.heavy ? 9 : 6;
    ctx.beginPath();
    ctx.arc(sxp, syp, sl.radius * m.tileW * 0.65, sl.angle - 0.9, sl.angle + 0.9);
    ctx.stroke();
    ctx.restore();
  }

  // Projectiles (Ash of War waves / Boss orbs)
  for (const pr of rt.projectiles) {
    const pxp = pr.x * m.tileW;
    const pyp = pr.y * m.tileH;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(pxp, pyp, 2, pxp, pyp, pr.radius * m.tileW * 0.9);
    g.addColorStop(0, hexToRgba(pr.color, 0.9));
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pxp, pyp, pr.radius * m.tileW * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Particles & Damage Numbers
  for (const pt of rt.particles) {
    ctx.save();
    if (pt.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x * m.tileW, pt.y * m.tileH, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const pop of rt.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(pop.text, pop.x * m.tileW + 1, pop.y * m.tileH + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x * m.tileW, pop.y * m.tileH);
    ctx.restore();
  }

  ctx.restore(); // end camera transform

  // Golden Ash / Scarlet Embers Atmospheric Motes
  if (project.theme.ashWeather !== 'none') {
    const col =
      project.theme.ashWeather === 'scarlet_embers'
        ? '#f97316'
        : project.theme.ashWeather === 'moon_mist'
          ? '#7dd3fc'
          : project.theme.accentGold;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const am of rt.ashMotes) {
      const t = rt.elapsed;
      const x = ((am.nx * width + Math.sin(t * 0.9 + am.phase) * 26) % width + width) % width;
      const y = ((am.ny * height - t * 32 * am.speed) % height + height) % height;
      ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(t * 1.8 + am.phase));
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, am.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return m;
}

function drawWorldTreeHorizon(
  ctx: CanvasRenderingContext2D,
  project: EldenProject,
  rt: EldenRuntimeState,
  width: number,
  height: number,
  camX: number,
) {
  const treeX = width * 0.72 - camX * 0.08;
  const horizonY = height * 0.56;

  // Radiant Tree Halo
  const halo = ctx.createRadialGradient(treeX, horizonY - 120, 20, treeX, horizonY - 90, width * 0.48);
  halo.addColorStop(0, hexToRgba(project.theme.treeGlow, 0.34));
  halo.addColorStop(0.5, hexToRgba(project.theme.fogColor, 0.12));
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Towering Golden World Tree Trunk & Crown
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = hexToRgba(project.theme.treeGlow, 0.24);
  ctx.beginPath();
  ctx.moveTo(treeX - 24, horizonY + 40);
  ctx.lineTo(treeX - 10, horizonY - 170);
  ctx.lineTo(treeX + 10, horizonY - 170);
  ctx.lineTo(treeX + 24, horizonY + 40);
  ctx.closePath();
  ctx.fill();

  const pulse = 1 + Math.sin(rt.elapsed * 1.4) * 0.04;
  ctx.beginPath();
  ctx.ellipse(treeX, horizonY - 175, 110 * pulse, 72 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Distant Gothic Ruin Spires
  ctx.fillStyle = 'rgba(10, 12, 18, 0.65)';
  for (let i = -1; i < 12; i++) {
    const sx = ((i * 180 - camX * 0.15) % (width + 360)) - 90;
    const sh = 95 + ((i * 53) % 85);
    ctx.fillRect(sx, horizonY - sh + 50, 34, sh + 40);
    ctx.beginPath();
    ctx.moveTo(sx, horizonY - sh + 50);
    ctx.lineTo(sx + 17, horizonY - sh + 18);
    ctx.lineTo(sx + 34, horizonY - sh + 50);
    ctx.closePath();
    ctx.fill();
  }
}
