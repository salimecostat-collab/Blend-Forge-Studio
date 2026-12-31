import { GameBlock, GameDecor, GameEnemy, GameProject, GameTileStyle } from '../types/game';

export interface Particle2D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz?: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  glow?: boolean;
}

export interface FloatingPopup {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface DashGhost {
  x: number;
  y: number;
  z: number;
  facing: number;
  life: number;
  maxLife: number;
}

export interface MovingBlockRuntime {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export interface AmbientMote {
  nx: number; // normalized 0..1
  ny: number;
  speed: number;
  phase: number;
  size: number;
}

export interface RuntimeEnemy extends GameEnemy {
  originX: number;
  originY: number;
  dir: number;
  alive: boolean;
}

export interface RuntimePlayer {
  x: number;
  y: number; // 2D: vertical grid units (top=0); Iso: grid Z
  z: number; // Iso vertical height (0..6); unused in 2D
  vx: number;
  vy: number;
  vz: number;
  onGround: boolean;
  wasOnGround: boolean;
  jumpsLeft: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  squashX: number;
  squashY: number;
  walkPhase: number;
  facing: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  shield: boolean;
  speedTimer: number;
  magnetTimer: number;
}

export interface GameRuntimeState {
  player: RuntimePlayer;
  collectedCoinIds: Set<string>;
  collectedPowerupIds: Set<string>;
  activeCheckpoint: { x: number; y: number; elevation: number } | null;
  enemies: RuntimeEnemy[];
  movingBlocks: Record<string, MovingBlockRuntime>;
  particles: Particle2D[];
  popups: FloatingPopup[];
  ghosts: DashGhost[];
  ambientMotes: AmbientMote[];
  combo: number;
  comboTimer: number;
  shakeTrauma: number;
  score: number;
  elapsed: number;
  camX: number;
  camY: number;
}

function createAmbientMotes(count = 42): AmbientMote[] {
  const motes: AmbientMote[] = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      nx: ((i * 73 + 19) % 1000) / 1000,
      ny: ((i * 137 + 41) % 1000) / 1000,
      speed: 0.04 + ((i * 29) % 10) * 0.012,
      phase: i * 0.7,
      size: 1.5 + (i % 3) * 1.1,
    });
  }
  return motes;
}

export function createRuntimeState(project: GameProject): GameRuntimeState {
  const isIso = project.mode === '25d_isometric';
  const spawnElev = isIso ? findSurfaceElevation(project, project.spawn.x, project.spawn.y) : 0;
  const movingBlocks: Record<string, MovingBlockRuntime> = {};
  for (const b of project.blocks) {
    if (b.kind === 'moving') {
      movingBlocks[b.id] = { x: b.x, y: b.y, dx: 0, dy: 0 };
    }
  }
  return {
    player: {
      x: project.spawn.x + 0.5,
      y: isIso ? project.spawn.y + 0.5 : project.spawn.y,
      z: isIso ? Math.max(project.spawn.elevation, spawnElev) : 0,
      vx: 0,
      vy: 0,
      vz: 0,
      onGround: false,
      wasOnGround: false,
      jumpsLeft: project.physics.doubleJump ? 2 : 1,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      squashX: 1,
      squashY: 1,
      walkPhase: 0,
      facing: 1,
      hp: 3,
      maxHp: 3,
      invulnTimer: 0,
      shield: false,
      speedTimer: 0,
      magnetTimer: 0,
    },
    collectedCoinIds: new Set<string>(),
    collectedPowerupIds: new Set<string>(),
    activeCheckpoint: null,
    enemies: project.enemies.map((e) => ({
      ...e,
      originX: e.x,
      originY: e.y,
      dir: 1,
      alive: true,
    })),
    movingBlocks,
    particles: [],
    popups: [],
    ghosts: [],
    ambientMotes: createAmbientMotes(44),
    combo: 0,
    comboTimer: 0,
    shakeTrauma: 0,
    score: 0,
    elapsed: 0,
    camX: 0,
    camY: 0,
  };
}

function getBlockRect(b: GameBlock, runtime?: GameRuntimeState) {
  const mb = runtime?.movingBlocks[b.id];
  return {
    x: mb ? mb.x : b.x,
    y: mb ? mb.y : b.y,
    w: b.w,
    h: b.h,
    dx: mb ? mb.dx : 0,
    dy: mb ? mb.dy : 0,
  };
}

export function findSurfaceElevation(
  project: GameProject,
  gx: number,
  gy: number,
  runtime?: GameRuntimeState,
): number {
  let maxEl = 0;
  for (const b of project.blocks) {
    const r = getBlockRect(b, runtime);
    if (gx >= r.x && gx < r.x + r.w && gy >= r.y && gy < r.y + r.h) {
      maxEl = Math.max(maxEl, b.elevation);
    }
  }
  return maxEl;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255,255,255,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ---------- SCREEN <-> GRID PROJECTION ----------

export interface CanvasMetrics {
  width: number;
  height: number;
  tileSize: number;
  isoTileW: number;
  isoTileH: number;
  isoOriginX: number;
  isoOriginY: number;
  camX: number;
  camY: number;
}

export function computeCanvasMetrics(
  project: GameProject,
  width: number,
  height: number,
  camX: number,
  camY: number,
): CanvasMetrics {
  if (project.mode === '25d_isometric') {
    const span = Math.max(project.cols + project.rows, 16);
    const isoTileW = Math.max(38, Math.min(76, (width * 0.9) / (span * 0.52)));
    const isoTileH = isoTileW * 0.5;
    return {
      width,
      height,
      tileSize: 38,
      isoTileW,
      isoTileH,
      isoOriginX: width / 2,
      isoOriginY: Math.max(88, height * 0.19),
      camX,
      camY,
    };
  }
  const tileSize = Math.max(26, Math.min(48, Math.floor(height / (project.rows + 1))));
  return {
    width,
    height,
    tileSize,
    isoTileW: 54,
    isoTileH: 27,
    isoOriginX: width / 2,
    isoOriginY: 120,
    camX,
    camY,
  };
}

export function screenToGrid(
  project: GameProject,
  metrics: CanvasMetrics,
  px: number,
  py: number,
): { gx: number; gy: number } | null {
  if (project.mode === '25d_isometric') {
    const dx = px - metrics.isoOriginX;
    const dy = py - metrics.isoOriginY;
    const halfW = metrics.isoTileW / 2;
    const halfH = metrics.isoTileH / 2;
    const gx = Math.floor((dx / halfW + dy / halfH) / 2);
    const gy = Math.floor((dy / halfH - dx / halfW) / 2);
    if (gx < 0 || gy < 0 || gx >= project.cols || gy >= project.rows) return null;
    return { gx, gy };
  }
  const gx = Math.floor((px + metrics.camX) / metrics.tileSize);
  const gy = Math.floor((py + metrics.camY) / metrics.tileSize);
  if (gx < 0 || gy < 0 || gx >= project.cols || gy >= project.rows) return null;
  return { gx, gy };
}

// ---------- PHYSICS STEP ----------

export interface StepInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  dashPressed?: boolean;
}

export type GameSfxEvent =
  | 'jump'
  | 'coin'
  | 'bounce'
  | 'stomp'
  | 'hurt'
  | 'win'
  | 'dash'
  | 'powerup'
  | 'checkpoint'
  | 'land';

export interface StepEvents {
  sfx: GameSfxEvent[];
  outcome?: 'victory' | 'game_over';
}

export function stepGamePhysics(
  project: GameProject,
  runtime: GameRuntimeState,
  input: StepInput,
  dtRaw: number,
): StepEvents {
  const dt = Math.min(0.04, Math.max(0.004, dtRaw));
  const events: StepEvents = { sfx: [] };
  runtime.elapsed += dt;

  const p = runtime.player;
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.speedTimer > 0) p.speedTimer = Math.max(0, p.speedTimer - dt);
  if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
  if (runtime.comboTimer > 0) {
    runtime.comboTimer = Math.max(0, runtime.comboTimer - dt);
    if (runtime.comboTimer === 0) runtime.combo = 0;
  }
  if (runtime.shakeTrauma > 0) {
    runtime.shakeTrauma = Math.max(0, runtime.shakeTrauma - dt * 2.6);
  }

  // Smooth squash & stretch recovery
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // Jump buffer
  if (input.jumpPressed) {
    p.jumpBufferTimer = 0.12;
  } else if (p.jumpBufferTimer > 0) {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  // Update moving platforms
  for (const b of project.blocks) {
    if (b.kind !== 'moving') continue;
    const prev = runtime.movingBlocks[b.id] ?? { x: b.x, y: b.y, dx: 0, dy: 0 };
    const range = b.moveRange ?? 2.5;
    const spd = b.moveSpeed ?? 1.5;
    const offset = Math.sin(runtime.elapsed * spd) * range;
    const nextX = b.moveAxis === 'y' ? b.x : Math.max(0, Math.min(project.cols - b.w, b.x + offset));
    const nextY = b.moveAxis === 'y' ? Math.max(0, Math.min(project.rows - b.h, b.y + offset)) : b.y;
    runtime.movingBlocks[b.id] = {
      x: nextX,
      y: nextY,
      dx: nextX - prev.x,
      dy: nextY - prev.y,
    };
  }

  // Update particles, popups, dash ghosts
  for (let i = runtime.particles.length - 1; i >= 0; i--) {
    const pt = runtime.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.vz !== undefined) {
      pt.z += pt.vz * dt;
      pt.vz -= 6 * dt;
    }
    pt.life -= dt;
    if (pt.life <= 0) runtime.particles.splice(i, 1);
  }
  for (let i = runtime.popups.length - 1; i >= 0; i--) {
    const pop = runtime.popups[i];
    pop.y -= 0.9 * dt;
    pop.life -= dt;
    if (pop.life <= 0) runtime.popups.splice(i, 1);
  }
  for (let i = runtime.ghosts.length - 1; i >= 0; i--) {
    const gh = runtime.ghosts[i];
    gh.life -= dt;
    if (gh.life <= 0) runtime.ghosts.splice(i, 1);
  }

  const spawnBurst = (
    x: number,
    y: number,
    z: number,
    color: string,
    count = 12,
    glow = true,
  ) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 3.8;
      runtime.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: project.mode === '25d_isometric' ? 1.8 + Math.random() * 2.2 : undefined,
        life: 0.48,
        maxLife: 0.48,
        color,
        size: 3 + Math.random() * 3.2,
        glow,
      });
    }
  };

  const addPopup = (x: number, y: number, z: number, text: string, color: string) => {
    runtime.popups.push({ x, y, z, text, color, life: 0.85, maxLife: 0.85 });
  };

  const hurtPlayer = (x: number, y: number, z: number) => {
    if (p.invulnTimer > 0 || p.dashTimer > 0) return;
    if (p.shield) {
      p.shield = false;
      p.invulnTimer = 1.1;
      runtime.shakeTrauma = Math.min(1, runtime.shakeTrauma + 0.45);
      events.sfx.push('powerup');
      spawnBurst(x, y, z, '#38bdf8', 16);
      addPopup(x, y - 0.6, z + 0.8, 'SHIELD SAVED!', '#38bdf8');
      return;
    }
    p.hp -= 1;
    p.invulnTimer = 1.15;
    runtime.combo = 0;
    runtime.shakeTrauma = Math.min(1, runtime.shakeTrauma + 0.7);
    events.sfx.push('hurt');
    spawnBurst(x, y, z, '#ef4444', 14);
    addPopup(x, y - 0.6, z + 0.8, '-1 HP', '#f87171');
  };

  // Update patrolling enemies
  for (const en of runtime.enemies) {
    if (!en.alive) continue;
    if (en.axis === 'x') {
      en.x += en.dir * en.speed * dt;
      if (en.x > en.originX + en.patrolRange) {
        en.x = en.originX + en.patrolRange;
        en.dir = -1;
      } else if (en.x < en.originX - en.patrolRange) {
        en.x = en.originX - en.patrolRange;
        en.dir = 1;
      }
    } else {
      en.y += en.dir * en.speed * dt;
      if (en.y > en.originY + en.patrolRange) {
        en.y = en.originY + en.patrolRange;
        en.dir = -1;
      } else if (en.y < en.originY - en.patrolRange) {
        en.y = en.originY - en.patrolRange;
        en.dir = 1;
      }
    }
  }

  const speedMult = p.speedTimer > 0 ? 1.35 : 1;
  const dashAllowed = project.physics.dashEnabled !== false;

  if (project.mode === '25d_isometric') {
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (mx !== 0 && my !== 0) {
      mx *= 0.7071;
      my *= 0.7071;
    }
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
    if (mx !== 0 || my !== 0) p.walkPhase += dt * 11 * speedMult;

    if (dashAllowed && input.dashPressed && p.dashCooldown <= 0) {
      p.dashTimer = 0.16;
      p.dashCooldown = 0.85;
      p.dashDirX = mx !== 0 || my !== 0 ? mx : p.facing;
      p.dashDirY = my;
      p.squashX = 1.32;
      p.squashY = 0.75;
      events.sfx.push('dash');
      spawnBurst(p.x, p.y, p.z + 0.3, project.theme.heroAccent, 8);
    }

    if (p.dashTimer > 0) {
      runtime.ghosts.push({
        x: p.x,
        y: p.y,
        z: p.z,
        facing: p.facing,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    const moveSpd =
      p.dashTimer > 0
        ? project.physics.moveSpeed * 2.55
        : project.physics.moveSpeed * speedMult;
    const stepX = (p.dashTimer > 0 ? p.dashDirX : mx) * moveSpd * dt;
    const stepY = (p.dashTimer > 0 ? p.dashDirY : my) * moveSpd * dt;

    const nextX = Math.max(0.25, Math.min(project.cols - 0.25, p.x + stepX));
    const nextY = Math.max(0.25, Math.min(project.rows - 0.25, p.y + stepY));

    const targetSupportX = findSurfaceElevation(project, nextX, p.y, runtime);
    if (targetSupportX <= p.z + 0.55) p.x = nextX;
    const targetSupportY = findSurfaceElevation(project, p.x, nextY, runtime);
    if (targetSupportY <= p.z + 0.55) p.y = nextY;

    if (p.onGround) {
      p.coyoteTimer = 0.12;
      p.jumpsLeft = project.physics.doubleJump ? 2 : 1;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBufferTimer > 0 && (p.coyoteTimer > 0 || p.jumpsLeft > 0)) {
      p.vz = project.physics.jumpForce * (p.speedTimer > 0 ? 1.1 : 1);
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
      p.squashX = 0.78;
      p.squashY = 1.28;
      events.sfx.push('jump');
      spawnBurst(p.x, p.y, p.z, project.theme.heroAccent, 8);
    }

    p.vz -= project.physics.gravity * dt;
    p.z += p.vz * dt;

    const groundZ = Math.max(0, findSurfaceElevation(project, p.x, p.y, runtime));
    p.wasOnGround = p.onGround;
    if (p.z <= groundZ) {
      if (!p.wasOnGround && p.vz < -5) {
        p.squashX = 1.26;
        p.squashY = 0.74;
        events.sfx.push('land');
        spawnBurst(p.x, p.y, groundZ, '#cbd5e1', 5, false);
      }
      p.z = groundZ;
      p.vz = 0;
      p.onGround = true;
      p.jumpsLeft = project.physics.doubleJump ? 2 : 1;

      for (const b of project.blocks) {
        const r = getBlockRect(b, runtime);
        if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) {
          if (b.kind === 'moving') {
            p.x += r.dx;
            p.y += r.dy;
          } else if (b.kind === 'bounce') {
            p.vz = project.physics.jumpForce * 1.48;
            p.onGround = false;
            p.squashX = 0.72;
            p.squashY = 1.35;
            runtime.shakeTrauma = Math.min(1, runtime.shakeTrauma + 0.25);
            events.sfx.push('bounce');
            spawnBurst(p.x, p.y, p.z, project.theme.blockAccent, 12);
          } else if (b.kind === 'hazard') {
            hurtPlayer(p.x, p.y, p.z);
            p.vz = project.physics.jumpForce * 0.7;
          } else if (b.kind === 'checkpoint') {
            const isSame =
              runtime.activeCheckpoint &&
              runtime.activeCheckpoint.x === b.x &&
              runtime.activeCheckpoint.y === b.y;
            if (!isSame) {
              runtime.activeCheckpoint = { x: b.x, y: b.y, elevation: b.elevation };
              events.sfx.push('checkpoint');
              spawnBurst(p.x, p.y, p.z + 0.3, '#4ade80', 14);
              addPopup(p.x, p.y, p.z + 1.0, 'CHECKPOINT!', '#4ade80');
            }
          }
        }
      }
    } else {
      p.onGround = false;
    }

    const standingTile = project.blocks.some((b) => {
      const r = getBlockRect(b, runtime);
      return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
    });
    if (!standingTile && p.z <= 0.01 && project.blocks.length > 0) {
      hurtPlayer(p.x, p.y, p.z);
      const cp = runtime.activeCheckpoint ?? project.spawn;
      p.x = cp.x + 0.5;
      p.y = cp.y + 0.5;
      p.z = Math.max(cp.elevation, findSurfaceElevation(project, cp.x, cp.y, runtime)) + 0.5;
      p.vz = 0;
    }

    for (const c of project.coins) {
      if (runtime.collectedCoinIds.has(c.id)) continue;
      const dist = Math.hypot(p.x - (c.x + 0.5), p.y - (c.y + 0.5));
      const grabDist = p.magnetTimer > 0 ? 3.2 : 0.8;
      if (dist < grabDist && Math.abs(p.z - c.elevation) < 1.5) {
        runtime.collectedCoinIds.add(c.id);
        runtime.combo += 1;
        runtime.comboTimer = 2.4;
        const pts = c.value * Math.min(3, Math.max(1, Math.floor((runtime.combo + 1) / 2)));
        runtime.score += pts;
        events.sfx.push('coin');
        spawnBurst(c.x + 0.5, c.y + 0.5, c.elevation + 0.5, '#fbbf24', 12);
        addPopup(
          c.x + 0.5,
          c.y + 0.5,
          c.elevation + 0.9,
          runtime.combo > 2 ? `+${pts} x${runtime.combo}` : `+${pts}`,
          '#fde047',
        );
      }
    }

    for (const pw of project.powerups ?? []) {
      if (runtime.collectedPowerupIds.has(pw.id)) continue;
      const dist = Math.hypot(p.x - (pw.x + 0.5), p.y - (pw.y + 0.5));
      if (dist < 0.85 && Math.abs(p.z - pw.elevation) < 1.4) {
        runtime.collectedPowerupIds.add(pw.id);
        events.sfx.push('powerup');
        if (pw.kind === 'shield') {
          p.shield = true;
          addPopup(pw.x + 0.5, pw.y + 0.5, pw.elevation + 1, 'SHIELD!', '#38bdf8');
          spawnBurst(pw.x + 0.5, pw.y + 0.5, pw.elevation + 0.5, '#38bdf8', 14);
        } else if (pw.kind === 'speed') {
          p.speedTimer = 8;
          addPopup(pw.x + 0.5, pw.y + 0.5, pw.elevation + 1, 'TURBO SPEED!', '#f59e0b');
          spawnBurst(pw.x + 0.5, pw.y + 0.5, pw.elevation + 0.5, '#f59e0b', 14);
        } else {
          p.magnetTimer = 10;
          addPopup(pw.x + 0.5, pw.y + 0.5, pw.elevation + 1, 'GEM MAGNET!', '#c084fc');
          spawnBurst(pw.x + 0.5, pw.y + 0.5, pw.elevation + 0.5, '#c084fc', 14);
        }
      }
    }

    for (const en of runtime.enemies) {
      if (!en.alive) continue;
      const dist = Math.hypot(p.x - (en.x + 0.5), p.y - (en.y + 0.5));
      if (dist < 0.76 && Math.abs(p.z - en.elevation) < 1.15) {
        if ((p.vz < -1.2 && p.z > en.elevation + 0.3) || p.dashTimer > 0) {
          en.alive = false;
          if (p.dashTimer <= 0) p.vz = project.physics.jumpForce * 0.85;
          runtime.combo += 1;
          runtime.comboTimer = 2.6;
          runtime.shakeTrauma = Math.min(1, runtime.shakeTrauma + 0.4);
          runtime.score += 50;
          events.sfx.push('stomp');
          spawnBurst(en.x + 0.5, en.y + 0.5, en.elevation + 0.4, en.color, 16);
          addPopup(en.x + 0.5, en.y + 0.5, en.elevation + 1.0, '+50 STOMP!', '#fca5a5');
        } else {
          hurtPlayer(p.x, p.y, p.z);
        }
      }
    }

    const goalDist = Math.hypot(p.x - (project.goal.x + 0.5), p.y - (project.goal.y + 0.5));
    if (goalDist < 0.9 && Math.abs(p.z - project.goal.elevation) < 1.7) {
      runtime.score += 100;
      events.sfx.push('win');
      events.outcome = 'victory';
      return events;
    }

    if (p.hp <= 0) events.outcome = 'game_over';
    return events;
  }

  // ---------- 2D & 2.5D SIDE-SCROLLING PLATFORMER PHYSICS ----------
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    p.facing = moveDir;
    if (p.onGround) p.walkPhase += dt * 13 * speedMult;
  }

  if (dashAllowed && input.dashPressed && p.dashCooldown <= 0) {
    p.dashTimer = 0.15;
    p.dashCooldown = 0.85;
    p.dashDirX = p.facing;
    p.vy = Math.min(0, p.vy * 0.25);
    p.squashX = 1.35;
    p.squashY = 0.72;
    events.sfx.push('dash');
    spawnBurst(p.x, p.y - 0.45, 0, project.theme.heroAccent, 8);
  }

  if (p.dashTimer > 0) {
    p.vx = p.dashDirX * project.physics.moveSpeed * 2.6;
    p.vy = 0;
    runtime.ghosts.push({
      x: p.x,
      y: p.y,
      z: 0,
      facing: p.facing,
      life: 0.2,
      maxLife: 0.2,
    });
  } else {
    p.vx = moveDir * project.physics.moveSpeed * speedMult;
    p.vy += project.physics.gravity * dt;
  }

  if (p.onGround) {
    p.coyoteTimer = 0.12;
  } else if (p.coyoteTimer > 0) {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (p.jumpBufferTimer > 0 && (p.coyoteTimer > 0 || p.jumpsLeft > 0)) {
    p.vy = -project.physics.jumpForce * (p.speedTimer > 0 ? 1.08 : 1);
    p.onGround = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
    p.squashX = 0.76;
    p.squashY = 1.3;
    events.sfx.push('jump');
    spawnBurst(p.x, p.y, 0, project.theme.heroAccent, 8);
  }

  const pw = 0.68;
  const ph = 0.88;

  // Horizontal move & collide
  p.x += p.vx * dt;
  p.x = Math.max(0.4, Math.min(project.cols - 0.4, p.x));
  for (const b of project.blocks) {
    if (b.kind === 'hazard' || b.kind === 'checkpoint') continue;
    const r = getBlockRect(b, runtime);
    if (
      p.x + pw / 2 > r.x &&
      p.x - pw / 2 < r.x + r.w &&
      p.y > r.y + 0.08 &&
      p.y - ph < r.y + r.h - 0.08
    ) {
      if (p.vx > 0) p.x = r.x - pw / 2;
      else if (p.vx < 0) p.x = r.x + r.w + pw / 2;
    }
  }

  // Vertical move & collide
  p.y += p.vy * dt;
  p.wasOnGround = p.onGround;
  p.onGround = false;
  for (const b of project.blocks) {
    const r = getBlockRect(b, runtime);
    if (p.x + pw / 2 <= r.x || p.x - pw / 2 >= r.x + r.w) continue;
    if (b.kind === 'hazard') {
      if (p.y > r.y + 0.2 && p.y - ph < r.y + r.h) {
        hurtPlayer(p.x, p.y - 0.4, 0);
        p.vy = -project.physics.jumpForce * 0.75;
      }
      continue;
    }
    if (b.kind === 'checkpoint') {
      if (p.y > r.y - 0.3 && p.y - ph < r.y + r.h) {
        const isSame =
          runtime.activeCheckpoint &&
          runtime.activeCheckpoint.x === b.x &&
          runtime.activeCheckpoint.y === b.y;
        if (!isSame) {
          runtime.activeCheckpoint = { x: b.x, y: b.y - 0.2, elevation: b.elevation };
          events.sfx.push('checkpoint');
          spawnBurst(b.x + 0.5, b.y, 0, '#4ade80', 14);
          addPopup(b.x + 0.5, b.y - 0.8, 0, 'CHECKPOINT!', '#4ade80');
        }
      }
      continue;
    }
    if (p.y > r.y && p.y - ph < r.y + r.h) {
      if (p.vy >= 0) {
        if (!p.wasOnGround && p.vy > 5.5) {
          p.squashX = 1.28;
          p.squashY = 0.74;
          events.sfx.push('land');
          spawnBurst(p.x, r.y, 0, '#cbd5e1', 5, false);
        }
        p.y = r.y;
        if (b.kind === 'moving') {
          p.x += r.dx;
        }
        if (b.kind === 'bounce') {
          p.vy = -project.physics.jumpForce * 1.44;
          p.jumpsLeft = project.physics.doubleJump ? 1 : 0;
          p.squashX = 0.7;
          p.squashY = 1.38;
          runtime.shakeTrauma = Math.min(1, runtime.shakeTrauma + 0.25);
          events.sfx.push('bounce');
          spawnBurst(p.x, p.y, 0, project.theme.blockAccent, 12);
        } else {
          p.vy = 0;
          p.onGround = true;
          p.jumpsLeft = project.physics.doubleJump ? 2 : 1;
        }
      } else if (p.vy < 0) {
        p.y = r.y + r.h + ph;
        p.vy = 0;
      }
    }
  }

  // Pit fall check
  if (p.y > project.rows + 2) {
    hurtPlayer(p.x, project.rows - 1, 0);
    const cp = runtime.activeCheckpoint ?? project.spawn;
    p.x = cp.x + 0.5;
    p.y = cp.y;
    p.vx = 0;
    p.vy = 0;
  }

  // Collect coins (with optional magnet pull)
  for (const c of project.coins) {
    if (runtime.collectedCoinIds.has(c.id)) continue;
    const dist = Math.hypot(p.x - (c.x + 0.5), p.y - 0.45 - (c.y + 0.5));
    const grabDist = p.magnetTimer > 0 ? 3.4 : 0.88;
    if (dist < grabDist) {
      runtime.collectedCoinIds.add(c.id);
      runtime.combo += 1;
      runtime.comboTimer = 2.4;
      const pts = c.value * Math.min(3, Math.max(1, Math.floor((runtime.combo + 1) / 2)));
      runtime.score += pts;
      events.sfx.push('coin');
      spawnBurst(c.x + 0.5, c.y + 0.5, 0, '#fbbf24', 12);
      addPopup(
        c.x + 0.5,
        c.y,
        0,
        runtime.combo > 2 ? `+${pts} x${runtime.combo}` : `+${pts}`,
        '#fde047',
      );
    }
  }

  // Powerups
  for (const pwItem of project.powerups ?? []) {
    if (runtime.collectedPowerupIds.has(pwItem.id)) continue;
    const dist = Math.hypot(p.x - (pwItem.x + 0.5), p.y - 0.45 - (pwItem.y + 0.5));
    if (dist < 0.92) {
      runtime.collectedPowerupIds.add(pwItem.id);
      events.sfx.push('powerup');
      if (pwItem.kind === 'shield') {
        p.shield = true;
        addPopup(pwItem.x + 0.5, pwItem.y, 0, 'SHIELD ON!', '#38bdf8');
        spawnBurst(pwItem.x + 0.5, pwItem.y + 0.5, 0, '#38bdf8', 14);
      } else if (pwItem.kind === 'speed') {
        p.speedTimer = 8;
        addPopup(pwItem.x + 0.5, pwItem.y, 0, 'TURBO SPEED!', '#f59e0b');
        spawnBurst(pwItem.x + 0.5, pwItem.y + 0.5, 0, '#f59e0b', 14);
      } else {
        p.magnetTimer = 10;
        addPopup(pwItem.x + 0.5, pwItem.y, 0, 'GEM MAGNET!', '#c084fc');
        spawnBurst(pwItem.x + 0.5, pwItem.y + 0.5, 0, '#c084fc', 14);
      }
    }
  }

  // Enemies
  for (const en of runtime.enemies) {
    if (!en.alive) continue;
    const dist = Math.hypot(p.x - (en.x + 0.5), p.y - 0.45 - (en.y + 0.5));
    if (dist < 0.85) {
      if ((p.vy > 1.2 && p.y - 0.25 < en.y + 0.4) || p.dashTimer > 0) {
        en.alive = false;
        if (p.dashTimer <= 0) p.vy = -project.physics.jumpForce * 0.82;
        runtime.combo += 1;
        runtime.comboTimer = 2.6;
        runtime.shakeTrauma = Math.min(1, runtime.shakeTrauma + 0.4);
        runtime.score += 50;
        events.sfx.push('stomp');
        spawnBurst(en.x + 0.5, en.y + 0.5, 0, en.color, 14);
        addPopup(en.x + 0.5, en.y, 0, '+50 STOMP!', '#fca5a5');
      } else {
        hurtPlayer(p.x, p.y - 0.4, 0);
        p.vy = -project.physics.jumpForce * 0.65;
      }
    }
  }

  // Goal
  const gDist = Math.hypot(p.x - (project.goal.x + 0.5), p.y - 0.45 - (project.goal.y + 0.5));
  if (gDist < 0.98) {
    runtime.score += 100;
    events.sfx.push('win');
    events.outcome = 'victory';
    return events;
  }

  if (p.hp <= 0) events.outcome = 'game_over';
  return events;
}

// ---------- 2D & 2.5D AAA CANVAS RENDERING ----------

export function renderGameCanvas(
  ctx: CanvasRenderingContext2D,
  project: GameProject,
  runtime: GameRuntimeState,
  width: number,
  height: number,
  isEditing: boolean,
  hoverGrid: { gx: number; gy: number } | null,
  selectedBlockId: string | null,
): CanvasMetrics {
  const metrics = computeCanvasMetrics(project, width, height, runtime.camX, runtime.camY);

  if (project.mode !== '25d_isometric') {
    const worldW = project.cols * metrics.tileSize;
    const worldH = project.rows * metrics.tileSize;
    const targetCamX = Math.max(
      0,
      Math.min(Math.max(0, worldW - width), runtime.player.x * metrics.tileSize - width * 0.45),
    );
    const targetCamY = Math.max(
      0,
      Math.min(Math.max(0, worldH - height), runtime.player.y * metrics.tileSize - height * 0.55),
    );
    runtime.camX += (targetCamX - runtime.camX) * 0.14;
    runtime.camY += (targetCamY - runtime.camY) * 0.14;
    metrics.camX = runtime.camX;
    metrics.camY = runtime.camY;
  }

  const shakeX =
    runtime.shakeTrauma > 0 ? (Math.random() - 0.5) * 14 * runtime.shakeTrauma : 0;
  const shakeY =
    runtime.shakeTrauma > 0 ? (Math.random() - 0.5) * 14 * runtime.shakeTrauma : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Rich Atmospheric Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, project.theme.skyTop);
  skyGrad.addColorStop(0.65, project.theme.skyBottom);
  skyGrad.addColorStop(1, shadeHex(project.theme.skyBottom, 0.72));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // Starfield & Celestial Moon/Sun Halo
  drawCelestialBackdrop(ctx, project, runtime, width, height, metrics.camX);

  if (project.mode === '25d_isometric') {
    renderIsometricScene(ctx, project, runtime, metrics, isEditing, hoverGrid, selectedBlockId);
  } else {
    renderSideScene(ctx, project, runtime, metrics, isEditing, hoverGrid, selectedBlockId);
  }

  // Atmospheric Weather Particles (Fireflies / Embers / Snow / Rain)
  drawWeatherParticles(ctx, project, runtime, width, height);

  // Subtle Edge Vignette for Cinematic Depth
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.35,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.75,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
  return metrics;
}

function drawCelestialBackdrop(
  ctx: CanvasRenderingContext2D,
  project: GameProject,
  runtime: GameRuntimeState,
  width: number,
  height: number,
  camX: number,
) {
  // Twinkling stars
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const sx = (((i * 193 + 37) % 1000) / 1000) * width;
    const sy = (((i * 97 + 13) % 620) / 1000) * height;
    const tw = 0.25 + 0.6 * Math.abs(Math.sin(runtime.elapsed * (1.2 + (i % 4) * 0.4) + i));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3 === 0 ? 1.6 : 1.0), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Celestial Sun/Moon Orb with Glow Halo
  const orbX = width * 0.76 - camX * 0.04;
  const orbY = height * 0.22;
  const halo = ctx.createRadialGradient(orbX, orbY, 12, orbX, orbY, Math.max(160, width * 0.36));
  halo.addColorStop(0, hexToRgba(project.theme.fogGlow, 0.48));
  halo.addColorStop(0.35, hexToRgba(project.theme.fogGlow, 0.16));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.fillStyle = hexToRgba('#ffffff', 0.85);
  ctx.beginPath();
  ctx.arc(orbX, orbY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeatherParticles(
  ctx: CanvasRenderingContext2D,
  project: GameProject,
  runtime: GameRuntimeState,
  width: number,
  height: number,
) {
  const weather = project.theme.weather ?? 'fireflies';
  if (weather === 'none') return;

  ctx.save();
  if (weather === 'fireflies' || weather === 'embers') {
    ctx.globalCompositeOperation = 'lighter';
  }
  for (const m of runtime.ambientMotes) {
    const t = runtime.elapsed;
    let x = ((m.nx * width + t * 24 * m.speed * (weather === 'rain' ? -2 : 1)) % (width + 40)) - 20;
    let y = m.ny * height;
    if (weather === 'embers') {
      y = ((m.ny * height - t * 48 * m.speed) % height + height) % height;
      x += Math.sin(t * 2 + m.phase) * 14;
      ctx.fillStyle = `rgba(251, 146, 60, ${0.4 + 0.4 * Math.sin(t * 4 + m.phase)})`;
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (weather === 'snow') {
      y = ((m.ny * height + t * 38 * m.speed) % height);
      x += Math.sin(t * 1.5 + m.phase) * 16;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.7)';
      ctx.beginPath();
      ctx.arc(x, y, m.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (weather === 'rain') {
      y = ((m.ny * height + t * 280 * m.speed) % height);
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
      ctx.stroke();
    } else {
      // fireflies
      x += Math.sin(t * 1.3 + m.phase) * 18;
      y += Math.cos(t * 1.1 + m.phase) * 14;
      const alpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.2 + m.phase));
      ctx.fillStyle = hexToRgba(project.theme.heroAccent, alpha);
      ctx.beginPath();
      ctx.arc(x, y, m.size * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function isoProject(
  gx: number,
  gy: number,
  gz: number,
  m: CanvasMetrics,
  elevScale: number,
): { sx: number; sy: number } {
  return {
    sx: m.isoOriginX + (gx - gy) * (m.isoTileW / 2),
    sy: m.isoOriginY + (gx + gy) * (m.isoTileH / 2) - gz * elevScale,
  };
}

function drawIsoPrism(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  zBottom: number,
  zTop: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  strokeColor: string | null,
  m: CanvasMetrics,
  elevScale: number,
  style?: GameTileStyle,
) {
  const p0 = isoProject(gx, gy, zTop, m, elevScale);
  const p1 = isoProject(gx + gw, gy, zTop, m, elevScale);
  const p2 = isoProject(gx + gw, gy + gh, zTop, m, elevScale);
  const p3 = isoProject(gx, gy + gh, zTop, m, elevScale);

  const b1 = isoProject(gx + gw, gy, zBottom, m, elevScale);
  const b2 = isoProject(gx + gw, gy + gh, zBottom, m, elevScale);
  const b3 = isoProject(gx, gy + gh, zBottom, m, elevScale);

  // Left face gradient
  const lGrad = ctx.createLinearGradient(p3.sx, p3.sy, b2.sx, b2.sy);
  lGrad.addColorStop(0, leftColor);
  lGrad.addColorStop(1, shadeHex(leftColor, 0.72));
  ctx.beginPath();
  ctx.moveTo(p3.sx, p3.sy);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.lineTo(b3.sx, b3.sy);
  ctx.closePath();
  ctx.fillStyle = lGrad;
  ctx.fill();

  // Right face gradient
  const rGrad = ctx.createLinearGradient(p2.sx, p2.sy, b1.sx, b1.sy);
  rGrad.addColorStop(0, rightColor);
  rGrad.addColorStop(1, shadeHex(rightColor, 0.68));
  ctx.beginPath();
  ctx.moveTo(p2.sx, p2.sy);
  ctx.lineTo(p1.sx, p1.sy);
  ctx.lineTo(b1.sx, b1.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.closePath();
  ctx.fillStyle = rGrad;
  ctx.fill();

  // Top face gradient
  const tGrad = ctx.createLinearGradient(p0.sx, p0.sy, p2.sx, p2.sy);
  tGrad.addColorStop(0, shadeHex(topColor, 1.15));
  tGrad.addColorStop(1, topColor);
  ctx.beginPath();
  ctx.moveTo(p0.sx, p0.sy);
  ctx.lineTo(p1.sx, p1.sy);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.lineTo(p3.sx, p3.sy);
  ctx.closePath();
  ctx.fillStyle = tGrad;
  ctx.fill();

  // Top inner bevel highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p3.sx, p3.sy);
  ctx.lineTo(p0.sx, p0.sy);
  ctx.lineTo(p1.sx, p1.sy);
  ctx.stroke();

  if (style === 'cyber') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.moveTo((p0.sx + p3.sx) / 2, (p0.sy + p3.sy) / 2);
    ctx.lineTo((p1.sx + p2.sx) / 2, (p1.sy + p2.sy) / 2);
    ctx.stroke();
  } else if (style === 'temple') {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.beginPath();
    ctx.moveTo((p0.sx + p1.sx) / 2, (p0.sy + p1.sy) / 2);
    ctx.lineTo((p2.sx + p3.sx) / 2, (p2.sy + p3.sy) / 2);
    ctx.stroke();
  }

  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.lineTo(p3.sx, p3.sy);
    ctx.closePath();
    ctx.stroke();
  }
}

function drawDecorIso(
  ctx: CanvasRenderingContext2D,
  d: GameDecor,
  m: CanvasMetrics,
  elevScale: number,
  elapsed: number,
) {
  const base = isoProject(d.x + 0.5, d.y + 0.5, d.elevation, m, elevScale);
  if (d.kind === 'crystal') {
    const col = d.color || '#38bdf8';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(base.sx, base.sy - 14, 2, base.sx, base.sy - 14, 28);
    g.addColorStop(0, hexToRgba(col, 0.45));
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(base.sx, base.sy - 14, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy - 26);
    ctx.lineTo(base.sx + 7, base.sy - 6);
    ctx.lineTo(base.sx, base.sy);
    ctx.lineTo(base.sx - 7, base.sy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy - 26);
    ctx.lineTo(base.sx - 7, base.sy - 6);
    ctx.lineTo(base.sx, base.sy - 4);
    ctx.closePath();
    ctx.fill();
  } else if (d.kind === 'lantern') {
    const col = d.color || '#fbbf24';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy);
    ctx.lineTo(base.sx, base.sy - 22);
    ctx.stroke();

    const pulse = 20 + Math.sin(elapsed * 4 + d.x) * 4;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(base.sx, base.sy - 24, 2, base.sx, base.sy - 24, pulse);
    g.addColorStop(0, hexToRgba(col, 0.7));
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(base.sx, base.sy - 24, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(base.sx, base.sy - 24, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'tree') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(base.sx - 3, base.sy - 14, 6, 14);
    ctx.fillStyle = d.color || '#22c55e';
    ctx.beginPath();
    ctx.arc(base.sx, base.sy - 22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeHex(d.color || '#22c55e', 1.25);
    ctx.beginPath();
    ctx.arc(base.sx - 3, base.sy - 26, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawIsoPrism(
      ctx,
      d.x + 0.3,
      d.y + 0.3,
      0.4,
      0.4,
      d.elevation,
      d.elevation + 1.4,
      '#94a3b8',
      '#64748b',
      '#475569',
      null,
      m,
      elevScale,
    );
  }
}

function renderIsometricScene(
  ctx: CanvasRenderingContext2D,
  project: GameProject,
  runtime: GameRuntimeState,
  m: CanvasMetrics,
  isEditing: boolean,
  hoverGrid: { gx: number; gy: number } | null,
  selectedBlockId: string | null,
) {
  const elevScale = Math.max(12, project.physics.depthScale25D || 22);
  const style = project.theme.tileStyle ?? 'temple';

  // Floating island shadow disc underneath grid
  const centerIso = isoProject(project.cols * 0.5, project.rows * 0.5, -0.4, m, elevScale);
  const islandGlow = ctx.createRadialGradient(
    centerIso.sx,
    centerIso.sy + 20,
    20,
    centerIso.sx,
    centerIso.sy + 20,
    project.cols * m.isoTileW * 0.45,
  );
  islandGlow.addColorStop(0, 'rgba(0,0,0,0.45)');
  islandGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = islandGlow;
  ctx.fillRect(0, 0, m.width, m.height);

  // Base isometric grid plane
  ctx.strokeStyle = `${project.theme.gridColor}${isEditing ? '99' : '44'}`;
  ctx.lineWidth = 1;
  for (let x = 0; x <= project.cols; x++) {
    const a = isoProject(x, 0, 0, m, elevScale);
    const b = isoProject(x, project.rows, 0, m, elevScale);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  for (let y = 0; y <= project.rows; y++) {
    const a = isoProject(0, y, 0, m, elevScale);
    const b = isoProject(project.cols, y, 0, m, elevScale);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }

  // Hover preview tile in editor mode
  if (isEditing && hoverGrid) {
    const h0 = isoProject(hoverGrid.gx, hoverGrid.gy, 0, m, elevScale);
    const h1 = isoProject(hoverGrid.gx + 1, hoverGrid.gy, 0, m, elevScale);
    const h2 = isoProject(hoverGrid.gx + 1, hoverGrid.gy + 1, 0, m, elevScale);
    const h3 = isoProject(hoverGrid.gx, hoverGrid.gy + 1, 0, m, elevScale);
    ctx.beginPath();
    ctx.moveTo(h0.sx, h0.sy);
    ctx.lineTo(h1.sx, h1.sy);
    ctx.lineTo(h2.sx, h2.sy);
    ctx.lineTo(h3.sx, h3.sy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  interface DrawItem {
    depth: number;
    draw: () => void;
  }
  const items: DrawItem[] = [];

  for (const b of project.blocks) {
    const r = getBlockRect(b, runtime);
    const baseTop =
      b.kind === 'bounce'
        ? project.theme.blockAccent
        : b.kind === 'hazard'
          ? '#dc2626'
          : b.kind === 'moving'
            ? '#0ea5e9'
            : b.kind === 'checkpoint'
              ? '#10b981'
              : b.kind === 'pillar'
                ? shadeHex(b.color || project.theme.blockTop, 1.15)
                : b.color || project.theme.blockTop;
    const leftC = shadeHex(baseTop, 0.68);
    const rightC = shadeHex(baseTop, 0.5);
    const isSel = b.id === selectedBlockId;

    for (let dx = 0; dx < r.w; dx++) {
      for (let dy = 0; dy < r.h; dy++) {
        const cx = r.x + dx;
        const cy = r.y + dy;
        items.push({
          depth: cx + cy + 0.01 * b.elevation,
          draw: () => {
            drawIsoPrism(
              ctx,
              cx,
              cy,
              1,
              1,
              b.kind === 'moving' ? Math.max(0, b.elevation - 0.5) : 0,
              b.elevation,
              baseTop,
              leftC,
              rightC,
              isSel ? '#f59e0b' : 'rgba(255,255,255,0.12)',
              m,
              elevScale,
              style,
            );
            if (b.kind === 'bounce') {
              const cPos = isoProject(cx + 0.5, cy + 0.5, b.elevation, m, elevScale);
              const p = 0.8 + Math.sin(runtime.elapsed * 6) * 0.15;
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.ellipse(cPos.sx, cPos.sy, m.isoTileW * 0.22 * p, m.isoTileH * 0.22 * p, 0, 0, Math.PI * 2);
              ctx.fill();
            } else if (b.kind === 'hazard') {
              const cPos = isoProject(cx + 0.5, cy + 0.5, b.elevation, m, elevScale);
              const glowH = 12 + Math.sin(runtime.elapsed * 7) * 2;
              ctx.fillStyle = '#fca5a5';
              ctx.beginPath();
              ctx.moveTo(cPos.sx, cPos.sy - glowH);
              ctx.lineTo(cPos.sx - 8, cPos.sy + 3);
              ctx.lineTo(cPos.sx + 8, cPos.sy + 3);
              ctx.closePath();
              ctx.fill();
            } else if (b.kind === 'checkpoint' && dx === 0 && dy === 0) {
              const cPos = isoProject(cx + 0.5, cy + 0.5, b.elevation, m, elevScale);
              const active =
                runtime.activeCheckpoint?.x === b.x && runtime.activeCheckpoint?.y === b.y;
              ctx.strokeStyle = '#e2e8f0';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(cPos.sx, cPos.sy);
              ctx.lineTo(cPos.sx, cPos.sy - 24);
              ctx.stroke();
              ctx.fillStyle = active ? '#4ade80' : '#f59e0b';
              ctx.beginPath();
              ctx.moveTo(cPos.sx, cPos.sy - 24);
              ctx.lineTo(cPos.sx + 13, cPos.sy - 19);
              ctx.lineTo(cPos.sx, cPos.sy - 14);
              ctx.closePath();
              ctx.fill();
            }
          },
        });
      }
    }
  }

  // Decorative Props
  for (const d of project.decors ?? []) {
    items.push({
      depth: d.x + d.y + 0.38,
      draw: () => drawDecorIso(ctx, d, m, elevScale, runtime.elapsed),
    });
  }

  // Goal Portal (Glowing Rotating Vortex)
  items.push({
    depth: project.goal.x + project.goal.y + 0.45,
    draw: () => {
      const gPos = isoProject(
        project.goal.x + 0.5,
        project.goal.y + 0.5,
        project.goal.elevation,
        m,
        elevScale,
      );
      const pulse = 1 + Math.sin(runtime.elapsed * 4.5) * 0.12;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(gPos.sx, gPos.sy - 18, 2, gPos.sx, gPos.sy - 18, 34);
      glow.addColorStop(0, 'rgba(74, 222, 128, 0.75)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gPos.sx, gPos.sy - 18, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.beginPath();
      ctx.ellipse(gPos.sx, gPos.sy - 18, 13 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
  });

  // Coins / Faceted Gems with Bloom
  for (const c of project.coins) {
    if (runtime.collectedCoinIds.has(c.id)) continue;
    items.push({
      depth: c.x + c.y + 0.5,
      draw: () => {
        const bob = Math.sin(runtime.elapsed * 4.5 + c.x) * 4;
        const pos = isoProject(c.x + 0.5, c.y + 0.5, c.elevation + 0.45, m, elevScale);
        const col = c.color || '#fbbf24';
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gl = ctx.createRadialGradient(pos.sx, pos.sy + bob, 1, pos.sx, pos.sy + bob, 16);
        gl.addColorStop(0, hexToRgba(col, 0.5));
        gl.addColorStop(1, 'transparent');
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy + bob, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = col;
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pos.sx, pos.sy - 9 + bob);
        ctx.lineTo(pos.sx + 7, pos.sy + bob);
        ctx.lineTo(pos.sx, pos.sy + 9 + bob);
        ctx.lineTo(pos.sx - 7, pos.sy + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      },
    });
  }

  // Powerups
  for (const pw of project.powerups ?? []) {
    if (runtime.collectedPowerupIds.has(pw.id)) continue;
    items.push({
      depth: pw.x + pw.y + 0.52,
      draw: () => {
        const bob = Math.cos(runtime.elapsed * 4 + pw.x) * 4;
        const pos = isoProject(pw.x + 0.5, pw.y + 0.5, pw.elevation + 0.5, m, elevScale);
        const col = pw.kind === 'shield' ? '#38bdf8' : pw.kind === 'speed' ? '#f59e0b' : '#c084fc';
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(pos.sx, pos.sy + bob, 2, pos.sx, pos.sy + bob, 18);
        g.addColorStop(0, hexToRgba(col, 0.65));
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy + bob, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy + bob, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      },
    });
  }

  // Enemies
  for (const en of runtime.enemies) {
    if (!en.alive) continue;
    items.push({
      depth: en.x + en.y + 0.6,
      draw: () => {
        const ground = isoProject(en.x + 0.5, en.y + 0.5, en.elevation, m, elevScale);
        const hop = Math.abs(Math.sin(runtime.elapsed * 5 + en.originX)) * 0.14;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(ground.sx, ground.sy, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        drawIsoPrism(
          ctx,
          en.x + 0.18,
          en.y + 0.18,
          0.64,
          0.64,
          en.elevation + 0.08 + hop,
          en.elevation + 0.88 + hop,
          en.color,
          shadeHex(en.color, 0.72),
          shadeHex(en.color, 0.52),
          '#ffffff44',
          m,
          elevScale,
        );
        const eye = isoProject(en.x + 0.5, en.y + 0.5, en.elevation + 0.68 + hop, m, elevScale);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(eye.sx - 5, eye.sy, 3, 3);
        ctx.fillRect(eye.sx + 2, eye.sy, 3, 3);
      },
    });
  }

  // Dash Ghosts in Iso
  for (const gh of runtime.ghosts) {
    items.push({
      depth: gh.x + gh.y + 0.18,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = (gh.life / gh.maxLife) * 0.35;
        drawIsoPrism(
          ctx,
          gh.x - 0.25,
          gh.y - 0.25,
          0.5,
          0.5,
          gh.z,
          gh.z + 1.0,
          project.theme.heroAccent,
          project.theme.heroColor,
          project.theme.heroColor,
          null,
          m,
          elevScale,
        );
        ctx.restore();
      },
    });
  }

  // Hero Player (Squash/Stretch + Visor + Shield Bubble)
  const p = runtime.player;
  items.push({
    depth: p.x + p.y + 0.2,
    draw: () => {
      const groundZ = findSurfaceElevation(project, p.x, p.y, runtime);
      const shadowPos = isoProject(p.x, p.y, Math.max(0, groundZ), m, elevScale);
      const airScale = Math.max(0.45, 1 - (p.z - groundZ) * 0.15);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(shadowPos.sx, shadowPos.sy, 12 * airScale, 6 * airScale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (p.invulnTimer > 0 && Math.floor(runtime.elapsed * 16) % 2 === 0) return;

      const halfW = 0.28 * p.squashX;
      const heightH = 1.08 * p.squashY;
      drawIsoPrism(
        ctx,
        p.x - halfW,
        p.y - halfW,
        halfW * 2,
        halfW * 2,
        p.z,
        p.z + heightH,
        project.theme.heroAccent,
        project.theme.heroColor,
        shadeHex(project.theme.heroColor, 0.72),
        '#ffffffbb',
        m,
        elevScale,
      );
      const head = isoProject(p.x, p.y, p.z + heightH * 0.8, m, elevScale);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(head.sx + (p.facing > 0 ? 0 : -7), head.sy - 2, 7, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(head.sx + (p.facing > 0 ? 2 : -5), head.sy - 1, 3, 2);

      if (p.shield) {
        const center = isoProject(p.x, p.y, p.z + heightH * 0.5, m, elevScale);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(center.sx, center.sy, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
  });

  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) it.draw();

  // Glowing Particles
  for (const pt of runtime.particles) {
    const pos = isoProject(pt.x, pt.y, pt.z, m, elevScale);
    ctx.save();
    if (pt.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pos.sx, pos.sy, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating Popups
  for (const pop of runtime.popups) {
    const pos = isoProject(pop.x, pop.y, pop.z, m, elevScale);
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(pop.text, pos.sx + 1, pos.sy + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pos.sx, pos.sy);
    ctx.restore();
  }
}

function renderSideScene(
  ctx: CanvasRenderingContext2D,
  project: GameProject,
  runtime: GameRuntimeState,
  m: CanvasMetrics,
  isEditing: boolean,
  hoverGrid: { gx: number; gy: number } | null,
  selectedBlockId: string | null,
) {
  const ts = m.tileSize;
  const is25D = project.mode === '25d_parallax';
  const depthOffset = is25D ? Math.max(8, Math.round(project.physics.depthScale25D * 0.7)) : 0;
  const style = project.theme.tileStyle ?? (is25D ? 'temple' : 'cyber');

  // 3-Layer Parallax Horizon (Mountains -> Skyline/Ruins -> Foreground Silhouettes)
  ctx.save();
  ctx.fillStyle = hexToRgba(project.theme.gridColor, 0.35);
  for (let i = -1; i < 10; i++) {
    const mx = ((i * 260 - m.camX * 0.12) % (m.width + 520)) - 160;
    const mh = 150 + ((i * 61) % 100);
    ctx.beginPath();
    ctx.moveTo(mx, m.height);
    ctx.lineTo(mx + 130, m.height - mh);
    ctx.lineTo(mx + 260, m.height);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = hexToRgba(project.theme.skyBottom, 0.55);
  for (let i = -1; i < 14; i++) {
    const rx = ((i * 150 - m.camX * 0.28) % (m.width + 300)) - 90;
    const rh = 75 + ((i * 37) % 85);
    ctx.fillRect(rx, m.height - rh, 58, rh);
    if (style === 'cyber') {
      ctx.fillStyle = hexToRgba(project.theme.fogGlow, 0.35);
      ctx.fillRect(rx + 10, m.height - rh + 12, 8, 12);
      ctx.fillRect(rx + 30, m.height - rh + 28, 8, 12);
      ctx.fillStyle = hexToRgba(project.theme.skyBottom, 0.55);
    }
  }
  ctx.restore();

  ctx.save();
  ctx.translate(-m.camX, -m.camY);

  // Grid overlay in editor mode
  if (isEditing) {
    ctx.strokeStyle = `${project.theme.gridColor}66`;
    ctx.lineWidth = 1;
    for (let x = 0; x <= project.cols; x++) {
      ctx.beginPath();
      ctx.moveTo(x * ts, 0);
      ctx.lineTo(x * ts, project.rows * ts);
      ctx.stroke();
    }
    for (let y = 0; y <= project.rows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * ts);
      ctx.lineTo(project.cols * ts, y * ts);
      ctx.stroke();
    }
    if (hoverGrid) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.26)';
      ctx.fillRect(hoverGrid.gx * ts, hoverGrid.gy * ts, ts, ts);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hoverGrid.gx * ts, hoverGrid.gy * ts, ts, ts);
    }
  }

  // Decorative Props (Behind player/platforms)
  for (const d of project.decors ?? []) {
    const dx = (d.x + 0.5) * ts;
    const dy = (d.y + 1) * ts;
    if (d.kind === 'crystal') {
      const col = d.color || '#38bdf8';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(dx, dy - ts * 0.4, 2, dx, dy - ts * 0.4, ts * 0.9);
      g.addColorStop(0, hexToRgba(col, 0.45));
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dx, dy - ts * 0.4, ts * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(dx, dy - ts * 0.85);
      ctx.lineTo(dx + ts * 0.24, dy);
      ctx.lineTo(dx - ts * 0.24, dy);
      ctx.closePath();
      ctx.fill();
    } else if (d.kind === 'lantern') {
      const col = d.color || '#fbbf24';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx, dy - ts * 0.85);
      ctx.stroke();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(dx, dy - ts * 0.88, 2, dx, dy - ts * 0.88, ts * 1.0);
      g.addColorStop(0, hexToRgba(col, 0.65));
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dx, dy - ts * 0.88, ts, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(dx, dy - ts * 0.88, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'tree') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(dx - 4, dy - ts * 0.6, 8, ts * 0.6);
      ctx.fillStyle = d.color || '#22c55e';
      ctx.beginPath();
      ctx.arc(dx, dy - ts * 0.85, ts * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.fillRect(dx - ts * 0.22, dy - ts * 1.6, ts * 0.44, ts * 1.6);
    }
  }

  // Blocks (Textured Gradients + 2.5D Bevels + Style Motifs)
  for (const b of project.blocks) {
    const r = getBlockRect(b, runtime);
    const bx = r.x * ts;
    const by = r.y * ts;
    const bw = r.w * ts;
    const bh = r.h * ts;

    if (b.kind === 'hazard') {
      const spikes = Math.max(2, b.w * 2);
      const sw = bw / spikes;
      ctx.save();
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 1;
      for (let i = 0; i < spikes; i++) {
        ctx.beginPath();
        ctx.moveTo(bx + i * sw, by + bh);
        ctx.lineTo(bx + i * sw + sw / 2, by + bh * 0.16);
        ctx.lineTo(bx + (i + 1) * sw, by + bh);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    if (b.kind === 'checkpoint') {
      const active =
        runtime.activeCheckpoint?.x === b.x && runtime.activeCheckpoint?.y === b.y;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + ts * 0.5, by + bh);
      ctx.lineTo(bx + ts * 0.5, by - ts * 0.4);
      ctx.stroke();
      ctx.fillStyle = active ? '#4ade80' : '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(bx + ts * 0.5, by - ts * 0.4);
      ctx.lineTo(bx + ts * 0.5 + 16, by - ts * 0.22);
      ctx.lineTo(bx + ts * 0.5, by - ts * 0.05);
      ctx.closePath();
      ctx.fill();
      continue;
    }

    const baseTop =
      b.kind === 'bounce'
        ? project.theme.blockAccent
        : b.kind === 'moving'
          ? '#0ea5e9'
          : b.color || project.theme.blockTop;
    const sideC =
      b.kind === 'bounce'
        ? shadeHex(baseTop, 0.7)
        : b.kind === 'moving'
          ? '#0369a1'
          : project.theme.blockSide;
    const d = is25D ? depthOffset * Math.max(1, b.elevation * 0.55) : 0;

    if (d > 0) {
      // 2.5D top extruded plane
      const topGrad = ctx.createLinearGradient(bx, by - d * 0.55, bx, by);
      topGrad.addColorStop(0, shadeHex(baseTop, 1.25));
      topGrad.addColorStop(1, baseTop);
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + d * 0.7, by - d * 0.55);
      ctx.lineTo(bx + bw + d * 0.7, by - d * 0.55);
      ctx.lineTo(bx + bw, by);
      ctx.closePath();
      ctx.fill();

      // 2.5D right extrusion face
      ctx.fillStyle = shadeHex(sideC, 0.65);
      ctx.beginPath();
      ctx.moveTo(bx + bw, by);
      ctx.lineTo(bx + bw + d * 0.7, by - d * 0.55);
      ctx.lineTo(bx + bw + d * 0.7, by + bh - d * 0.55);
      ctx.lineTo(bx + bw, by + bh);
      ctx.closePath();
      ctx.fill();
    }

    // Front body gradient
    const fGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    fGrad.addColorStop(0, sideC);
    fGrad.addColorStop(1, shadeHex(sideC, 0.65));
    ctx.fillStyle = fGrad;
    ctx.fillRect(bx, by, bw, bh);

    // Architectural top cap & rim specular
    ctx.fillStyle = baseTop;
    ctx.fillRect(bx, by, bw, Math.min(9, bh * 0.35));
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(bx, by, bw, 2);

    // Surface texture detail
    if (style === 'cyber') {
      ctx.strokeStyle = hexToRgba(baseTop, 0.4);
      ctx.lineWidth = 1;
      for (let gx = bx + ts * 0.5; gx < bx + bw; gx += ts) {
        ctx.beginPath();
        ctx.moveTo(gx, by + 10);
        ctx.lineTo(gx, by + bh - 4);
        ctx.stroke();
      }
    } else if (style === 'temple') {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      for (let gx = bx + ts; gx < bx + bw; gx += ts) {
        ctx.beginPath();
        ctx.moveTo(gx, by + 6);
        ctx.lineTo(gx, by + bh);
        ctx.stroke();
      }
    } else if (style === 'volcanic') {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx + 6, by + bh * 0.5);
      ctx.lineTo(bx + bw * 0.45, by + bh * 0.72);
      ctx.lineTo(bx + bw - 6, by + bh * 0.45);
      ctx.stroke();
    }

    if (b.kind === 'bounce') {
      const lift = Math.sin(runtime.elapsed * 8) * 2;
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx + 4, by - 3 + lift, bw - 8, 4);
    }

    if (b.id === selectedBlockId) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }

  // Spawn marker in editor
  if (isEditing) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(project.spawn.x * ts + 4, project.spawn.y * ts + 4, ts - 8, ts - 8);
  }

  // Goal Portal Vortex
  const gx = (project.goal.x + 0.5) * ts;
  const gy = (project.goal.y + 0.5) * ts;
  const pulse = 1 + Math.sin(runtime.elapsed * 4.5) * 0.1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gGlow = ctx.createRadialGradient(gx, gy, 2, gx, gy, ts * 1.1);
  gGlow.addColorStop(0, 'rgba(74, 222, 128, 0.75)');
  gGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = gGlow;
  ctx.beginPath();
  ctx.arc(gx, gy, ts * 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
  ctx.beginPath();
  ctx.ellipse(gx, gy, ts * 0.36 * pulse, ts * 0.48 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Faceted Coins with Bloom
  for (const c of project.coins) {
    if (runtime.collectedCoinIds.has(c.id)) continue;
    const cx = (c.x + 0.5) * ts;
    const cy = (c.y + 0.5) * ts + Math.sin(runtime.elapsed * 5 + c.x) * 3.5;
    const col = c.color || '#fbbf24';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(cx, cy, 1, cx, cy, ts * 0.55);
    gl.addColorStop(0, hexToRgba(col, 0.5));
    gl.addColorStop(1, 'transparent');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(cx, cy, ts * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = col;
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ts * 0.26);
    ctx.lineTo(cx + ts * 0.22, cy);
    ctx.lineTo(cx, cy + ts * 0.26);
    ctx.lineTo(cx - ts * 0.22, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Powerups
  for (const pw of project.powerups ?? []) {
    if (runtime.collectedPowerupIds.has(pw.id)) continue;
    const px = (pw.x + 0.5) * ts;
    const py = (pw.y + 0.5) * ts + Math.cos(runtime.elapsed * 4 + pw.x) * 3;
    const col = pw.kind === 'shield' ? '#38bdf8' : pw.kind === 'speed' ? '#f59e0b' : '#c084fc';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(px, py, 2, px, py, ts * 0.65);
    gl.addColorStop(0, hexToRgba(col, 0.65));
    gl.addColorStop(1, 'transparent');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(px, py, ts * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = col;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, ts * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Enemies (Expressive silhouettes + ground shadows + eyes)
  for (const en of runtime.enemies) {
    if (!en.alive) continue;
    const ex = (en.x + 0.5) * ts;
    const ey = (en.y + 0.5) * ts + Math.sin(runtime.elapsed * 6 + en.originX) * 1.5;
    if (is25D) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(ex, (en.y + 1) * ts - 2, ts * 0.36, ts * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = en.color;
    ctx.fillRect(ex - ts * 0.34, ey - ts * 0.34, ts * 0.68, ts * 0.66);
    ctx.fillStyle = shadeHex(en.color, 1.3);
    ctx.fillRect(ex - ts * 0.34, ey - ts * 0.34, ts * 0.68, ts * 0.14);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ex - ts * 0.22, ey - ts * 0.14, ts * 0.44, ts * 0.18);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ex - 5, ey - 4, 3, 4);
    ctx.fillRect(ex + 2, ey - 4, 3, 4);
  }

  // Dash Ghosts
  for (const gh of runtime.ghosts) {
    ctx.save();
    ctx.globalAlpha = (gh.life / gh.maxLife) * 0.4;
    ctx.fillStyle = project.theme.heroAccent;
    ctx.fillRect(gh.x * ts - ts * 0.3, gh.y * ts - ts * 0.85, ts * 0.6, ts * 0.85);
    ctx.restore();
  }

  // Articulated Hero (Scarf + Squash & Stretch + Animated Stride + Shield Aura)
  const p = runtime.player;
  const px = p.x * ts;
  const py = p.y * ts;
  if (!(p.invulnTimer > 0 && Math.floor(runtime.elapsed * 16) % 2 === 0)) {
    const hw = ts * 0.31 * p.squashX;
    const hh = ts * 0.84 * p.squashY;

    // Flowing Hero Scarf
    ctx.strokeStyle = project.theme.heroAccent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - p.facing * 4, py - hh * 0.68);
    ctx.quadraticCurveTo(
      px - p.facing * 15,
      py - hh * 0.62 + Math.sin(runtime.elapsed * 10) * 4,
      px - p.facing * 22,
      py - hh * 0.5 + Math.cos(runtime.elapsed * 9) * 5,
    );
    ctx.stroke();

    // Stride Feet
    const stride = p.onGround ? Math.sin(p.walkPhase) * 4 : 3;
    ctx.fillStyle = shadeHex(project.theme.heroColor, 0.55);
    ctx.fillRect(px - hw * 0.65 + stride, py - 5, 6, 5);
    ctx.fillRect(px + hw * 0.25 - stride, py - 5, 6, 5);

    // Body + Helmet Crown + Visor
    ctx.fillStyle = project.theme.heroColor;
    ctx.fillRect(px - hw, py - hh, hw * 2, hh - 4);
    ctx.fillStyle = project.theme.heroAccent;
    ctx.fillRect(px - hw, py - hh, hw * 2, hh * 0.22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + (p.facing > 0 ? 1 : -10), py - hh * 0.72, 9, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(px + (p.facing > 0 ? 5 : -8), py - hh * 0.7, 4, 3);

    if (p.shield) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py - hh * 0.5, ts * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Glowing Particles
  for (const pt of runtime.particles) {
    ctx.save();
    if (pt.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x * ts, pt.y * ts, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating Popups
  for (const pop of runtime.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(pop.text, pop.x * ts + 1, pop.y * ts + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x * ts, pop.y * ts);
    ctx.restore();
  }

  ctx.restore();
}
