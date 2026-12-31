import { EldenProject } from '../types/elden';
import { ELDEN_BUILD_CLASSES } from './eldenPresets';
import { downloadBlob } from './ioManager';

export function exportEldenProjectJSON(project: EldenProject) {
  const safeName = project.title.toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'elden_22d_realm';
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `${safeName}.blendforge-elden22d.json`);
}

/**
 * Generates a self-contained single-file HTML5 playable Elden 2.2D dark-fantasy Souls-like RPG
 * with HP/FP/Stamina bars, dodge-roll i-frames, 3-hit slash combo, Ash of War waves,
 * guard/parry stance break, Sites of Grace, Bloodstain recovery, and multi-phase Boss battles.
 */
export function exportStandaloneEldenHTML(project: EldenProject) {
  const safeName = project.title.toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'elden_22d';
  const serializedProject = JSON.stringify(project);
  const serializedClasses = JSON.stringify(ELDEN_BUILD_CLASSES);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${project.title.replace(/</g, '&lt;')} — Elden 2.2D Playable Build</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #07080d; color: #f5f0e1; font-family: Georgia, 'Times New Roman', serif; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
  header { height: 42px; padding: 0 18px; background: #101118; border-bottom: 1px solid #2b2518; display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-family: system-ui, sans-serif; }
  .controls { color: #a89f8d; font-size: 11px; }
  .stage { position: relative; flex: 1; display: flex; overflow: hidden; }
  canvas { width: 100%; height: 100%; display: block; }
  .hud-tl { position: absolute; top: 14px; left: 16px; display: flex; flex-direction: column; gap: 6px; pointer-events: none; width: 250px; }
  .bar-wrap { height: 10px; background: rgba(8,8,12,0.85); border: 1px solid #3e3422; border-radius: 2px; overflow: hidden; }
  .bar-fill { height: 100%; transition: width 0.08s linear; }
  .hp { background: linear-gradient(90deg, #7f1d1d, #dc2626); }
  .fp { background: linear-gradient(90deg, #1e3a8a, #38bdf8); }
  .st { background: linear-gradient(90deg, #14532d, #22c55e); }
  .hud-stats { display: flex; justify-content: space-between; font-family: system-ui, sans-serif; font-size: 11px; color: #e5d8b8; margin-top: 2px; }
  .boss-bar { position: absolute; bottom: 26px; left: 50%; transform: translateX(-50%); width: min(560px, 86%); pointer-events: none; display: none; }
  .boss-name { font-size: 14px; color: #f4e8c1; letter-spacing: 0.08em; text-shadow: 0 2px 6px #000; margin-bottom: 4px; }
  .boss-track { height: 11px; background: rgba(8,8,12,0.9); border: 1px solid #6b532b; }
  .boss-fill { height: 100%; background: linear-gradient(90deg, #991b1b, #ef4444); transition: width 0.08s linear; }
  .overlay { position: absolute; inset: 0; background: rgba(5, 6, 10, 0.84); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; text-align: center; padding: 24px; }
  .overlay h1 { font-size: 38px; letter-spacing: 0.14em; font-weight: 500; text-transform: uppercase; color: #eab308; }
  .overlay p { font-size: 14px; color: #cbd5e1; max-width: 520px; font-family: system-ui, sans-serif; line-height: 1.5; }
  button { padding: 10px 26px; border: 1px solid #b48a3e; border-radius: 3px; background: #1e1912; color: #f4e2b8; font-weight: 700; font-size: 13px; letter-spacing: 0.08em; cursor: pointer; text-transform: uppercase; }
  button:hover { background: #362a19; }
</style>
</head>
<body>
<header>
  <strong style="color:#eab308;letter-spacing:0.06em;">${project.title.replace(/</g, '&lt;')}</strong>
  <div class="controls">WASD: Move · Space/Shift: Roll · J: Slash · K: Ash Wave · L: Guard/Parry · Q: Flask · E: Site of Grace</div>
</header>
<div class="stage">
  <canvas id="game"></canvas>
  <div class="hud-tl">
    <div class="bar-wrap"><div id="hp-fill" class="bar-fill hp" style="width:100%"></div></div>
    <div class="bar-wrap" style="height:8px;"><div id="fp-fill" class="bar-fill fp" style="width:100%"></div></div>
    <div class="bar-wrap" style="height:8px;"><div id="st-fill" class="bar-fill st" style="width:100%"></div></div>
    <div class="hud-stats">
      <span id="hud-flasks">Flasks: 4</span>
      <span id="hud-runes">Runes: 0</span>
    </div>
  </div>
  <div id="boss-bar" class="boss-bar">
    <div id="boss-name" class="boss-name">Boss</div>
    <div class="boss-track"><div id="boss-fill" class="boss-fill" style="width:100%"></div></div>
  </div>
  <div id="overlay" class="overlay">
    <h1>${project.title.replace(/</g, '&lt;')}</h1>
    <p>${project.subtitle.replace(/</g, '&lt;')}</p>
    <button id="start-btn">Enter the Lands Between</button>
  </div>
</div>
<script>
const PROJECT = ${serializedProject};
const CLASSES = ${serializedClasses};
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const hpFill = document.getElementById('hp-fill');
const fpFill = document.getElementById('fp-fill');
const stFill = document.getElementById('st-fill');
const hudFlasks = document.getElementById('hud-flasks');
const hudRunes = document.getElementById('hud-runes');
const bossBar = document.getElementById('boss-bar');
const bossName = document.getElementById('boss-name');
const bossFill = document.getElementById('boss-fill');

let state = 'TITLE';
let keys = {};
let qRoll = false, qLight = false, qHeavy = false, qFlask = false, qRest = false, qGuard = false;
let rt = null;

function resize() { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; }
window.addEventListener('resize', resize);
resize();

function beep(f1, f2, dur, type='triangle', vol=0.1) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!window._ac) window._ac = new Ctx();
    const ac = window._ac;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), ac.currentTime + dur);
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch {}
}

function resetRun(preserveBossKills = false) {
  const cls = CLASSES[PROJECT.buildClass] || CLASSES.vagabond;
  const oldRunes = rt ? rt.p.runes : 0;
  const prevSpawn = rt ? rt.activeSpawn : { x: PROJECT.spawn.x, y: PROJECT.spawn.y };
  const bloodstain = preserveBossKills && rt && oldRunes > 0 ? { x: rt.p.x, y: rt.p.y, runes: oldRunes } : null;
  const deadBossIds = preserveBossKills && rt ? new Set(rt.enemies.filter(e => e.tier === 'boss' && !e.alive).map(e => e.id)) : new Set();

  rt = {
    p: {
      x: (preserveBossKills ? prevSpawn.x : PROJECT.spawn.x) + 0.5,
      y: (preserveBossKills ? prevSpawn.y : PROJECT.spawn.y) + 0.5,
      fx: 1, fy: 0, hp: cls.maxHp, maxHp: cls.maxHp, fp: cls.maxFp, maxFp: cls.maxFp,
      st: cls.maxStamina, maxSt: cls.maxStamina, flasks: 4, maxFlasks: 4,
      runes: preserveBossKills ? 0 : 0, rollT: 0, rollCd: 0, rdx: 1, rdy: 0,
      atkT: 0, invT: 0, parryT: 0, guarding: false, flash: 0, walk: 0
    },
    activeSpawn: preserveBossKills ? prevSpawn : { x: PROJECT.spawn.x, y: PROJECT.spawn.y },
    bloodstain,
    enemies: PROJECT.enemies.map(e => ({ ...e, ox: e.x, oy: e.y, alive: !deadBossIds.has(e.id), cd: 1, wind: 0, windDur: 0.65, kind: 'cleave', stag: 0, flash: 0 })),
    collectedRunes: preserveBossKills && rt ? rt.collectedRunes : new Set(),
    slashes: [], projectiles: [], particles: [], elapsed: 0, camX: 0, camY: 0, shake: 0, bossId: null
  };
}

function startRun(preserve = false) {
  resetRun(preserve);
  state = 'PLAYING';
  overlay.style.display = 'none';
}

startBtn.addEventListener('click', () => startRun(false));

window.addEventListener('keydown', e => {
  if (!keys[e.code]) {
    if (e.code === 'Space' || e.code === 'ShiftLeft') qRoll = true;
    if (e.code === 'KeyJ') qLight = true;
    if (e.code === 'KeyK') qHeavy = true;
    if (e.code === 'KeyQ') qFlask = true;
    if (e.code === 'KeyE') qRest = true;
    if (e.code === 'KeyL' || e.code === 'KeyF') qGuard = true;
  }
  keys[e.code] = true;
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function blocksAt(x, y) {
  if (x < 0.35 || x > PROJECT.cols - 0.35 || y < 2.2 || y > PROJECT.rows - 0.35) return true;
  for (const t of PROJECT.tiles) {
    if (t.kind !== 'wall' && t.kind !== 'pillar') continue;
    if (x + 0.32 > t.x && x - 0.32 < t.x + t.w && y + 0.32 > t.y && y - 0.32 < t.y + t.h) return true;
  }
  return false;
}

function showOverlay(title, desc, btnLabel, color, preserve) {
  overlay.innerHTML = '<h1 style="color:'+color+'">'+title+'</h1><p>'+desc+'</p><button id="retry-btn">'+btnLabel+'</button>';
  overlay.style.display = 'flex';
  document.getElementById('retry-btn').addEventListener('click', () => startRun(preserve));
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.04, (now - last) / 1000);
  last = now;
  const W = canvas.width, H = canvas.height;
  const tw = Math.max(36, Math.min(54, Math.floor(H / (PROJECT.rows + 1.2))));
  const th = Math.round(tw * (1 - Math.max(0.14, Math.min(0.36, PROJECT.depthTilt || 0.22))));

  if (state === 'PLAYING' && rt) {
    rt.elapsed += dt;
    const p = rt.p;
    const cls = CLASSES[PROJECT.buildClass] || CLASSES.vagabond;
    if (p.invT > 0) p.invT = Math.max(0, p.invT - dt);
    if (p.rollT > 0) p.rollT = Math.max(0, p.rollT - dt);
    if (p.rollCd > 0) p.rollCd = Math.max(0, p.rollCd - dt);
    if (p.atkT > 0) p.atkT = Math.max(0, p.atkT - dt);
    if (p.parryT > 0) p.parryT = Math.max(0, p.parryT - dt);
    if (p.flash > 0) p.flash = Math.max(0, p.flash - dt);
    if (rt.shake > 0) rt.shake = Math.max(0, rt.shake - dt * 2.5);

    p.guarding = !!(keys.KeyL || keys.KeyF) && p.rollT <= 0 && p.atkT <= 0;
    if (qGuard) p.parryT = 0.24;
    if (p.rollT <= 0 && p.atkT <= 0) p.st = Math.min(p.maxSt, p.st + (p.guarding ? 12 : 34) * dt);
    p.fp = Math.min(p.maxFp, p.fp + 2.5 * dt);

    let mx = ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
    let my = ((keys.ArrowDown || keys.KeyS) ? 1 : 0) - ((keys.ArrowUp || keys.KeyW) ? 1 : 0);
    if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; if (p.rollT <= 0) { p.fx = mx; p.fy = my; p.walk += dt * 11; } }

    if (qRoll && p.rollCd <= 0 && p.st >= 18) {
      p.st -= 18; p.rollT = 0.3; p.rollCd = 0.48; p.invT = 0.32;
      p.rdx = mx || p.fx; p.rdy = my || p.fy; beep(180, 70, 0.14);
    }

    const spd = p.rollT > 0 ? cls.moveSpeed * 2.15 : p.guarding ? cls.moveSpeed * 0.5 : cls.moveSpeed;
    const vx = (p.rollT > 0 ? p.rdx : mx) * spd;
    const vy = (p.rollT > 0 ? p.rdy : my) * spd;
    if (!blocksAt(p.x + vx * dt, p.y)) p.x += vx * dt;
    if (!blocksAt(p.x, p.y + vy * dt)) p.y += vy * dt;

    if (qLight && p.atkT <= 0 && p.st >= 14) {
      p.st -= 14; p.atkT = 0.25; beep(520, 140, 0.14, 'sawtooth');
      const ang = Math.atan2(p.fy, p.fx);
      rt.slashes.push({ x: p.x + p.fx * 0.65, y: p.y + p.fy * 0.5, a: ang, r: 1.55, c: '#f8fafc', l: 0.2, ml: 0.2 });
      for (const en of rt.enemies) if (en.alive && Math.hypot(en.x - p.x, en.y - p.y) < (en.tier === 'boss' ? 2.4 : 1.9)) {
        en.hp -= cls.lightDamage; en.flash = 0.14; beep(160, 70, 0.12, 'square');
        if (en.hp <= 0) { en.alive = false; p.runes += en.tier === 'boss' ? 4000 : 350; }
      }
    }
    if (qHeavy && p.atkT <= 0 && p.st >= 24 && p.fp >= 18) {
      p.st -= 24; p.fp -= 18; p.atkT = 0.38; beep(340, 90, 0.24, 'sawtooth');
      rt.projectiles.push({ x: p.x + p.fx * 0.7, y: p.y + p.fy * 0.7, vx: p.fx * 11, vy: p.fy * 11, r: 0.55, dmg: cls.heavyDamage, c: cls.ashColor, fromP: true, l: 1.1 });
    }
    if (qFlask && p.flasks > 0 && p.hp < p.maxHp) { p.flasks--; p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.55)); beep(440, 880, 0.25); }
    if (qRest) {
      for (const gr of PROJECT.graces) if (Math.hypot(p.x - (gr.x + 0.5), p.y - (gr.y + 0.5)) < 1.8) {
        p.hp = p.maxHp; p.fp = p.maxFp; p.st = p.maxSt; p.flasks = p.maxFlasks;
        rt.activeSpawn = { x: gr.x, y: gr.y }; beep(523, 784, 0.35);
      }
    }

    for (const rn of PROJECT.runes) if (!rt.collectedRunes.has(rn.id) && Math.hypot(p.x - (rn.x + 0.5), p.y - (rn.y + 0.5)) < 0.9) {
      rt.collectedRunes.add(rn.id); p.runes += rn.amount; beep(660, 990, 0.16);
    }
    if (rt.bloodstain && Math.hypot(p.x - rt.bloodstain.x, p.y - rt.bloodstain.y) < 1.0) {
      p.runes += rt.bloodstain.runes; rt.bloodstain = null; beep(523, 1046, 0.28);
    }

    const damageP = (dmg, ax, ay) => {
      if (p.invT > 0) return;
      if (p.parryT > 0) {
        p.invT = 0.35; rt.shake = 0.5; beep(880, 1480, 0.18);
        for (const en of rt.enemies) if (en.alive && Math.hypot(en.x - ax, en.y - ay) < 2.2) { en.stag = 1.8; en.wind = 0; }
        return;
      }
      if (p.guarding && p.st >= 12) { p.st -= 14; p.hp -= Math.round(dmg * 0.2); rt.shake = 0.3; beep(220, 140, 0.12); return; }
      p.hp -= dmg; p.flash = 0.25; p.invT = 0.4; rt.shake = 0.65; beep(140, 50, 0.2, 'sawtooth');
    };

    for (let i = rt.projectiles.length - 1; i >= 0; i--) {
      const pr = rt.projectiles[i]; pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.l -= dt;
      let rm = pr.l <= 0 || blocksAt(pr.x, pr.y);
      if (pr.fromP) {
        for (const en of rt.enemies) if (en.alive && Math.hypot(en.x - pr.x, en.y - pr.y) < (en.tier === 'boss' ? 1.15 : 0.78)) {
          en.hp -= pr.dmg; en.flash = 0.15; rm = true; if (en.hp <= 0) { en.alive = false; p.runes += en.tier === 'boss' ? 4000 : 350; } break;
        }
      } else if (Math.hypot(p.x - pr.x, p.y - pr.y) < pr.r + 0.36) { damageP(pr.dmg, pr.x, pr.y); rm = true; }
      if (rm) rt.projectiles.splice(i, 1);
    }

    let activeBoss = null;
    for (const en of rt.enemies) {
      if (!en.alive) continue;
      if (en.flash > 0) en.flash = Math.max(0, en.flash - dt);
      if (en.stag > 0) { en.stag = Math.max(0, en.stag - dt); continue; }
      const d = Math.hypot(p.x - en.x, p.y - en.y);
      if (en.tier === 'boss' && d < 12) activeBoss = en;
      if (en.wind > 0) {
        en.wind -= dt;
        if (en.wind <= 0) {
          if (en.kind === 'barrage') {
            const ba = Math.atan2(p.y - en.y, p.x - en.x);
            for (const o of [-0.26, 0, 0.26]) rt.projectiles.push({ x: en.x, y: en.y, vx: Math.cos(ba + o) * 7.5, vy: Math.sin(ba + o) * 7.5, r: 0.35, dmg: Math.round(en.damage * 0.8), c: '#f97316', fromP: false, l: 1.6 });
          } else if (d < (en.tier === 'boss' ? 2.6 : 1.75)) {
            damageP(en.damage, en.x, en.y);
          }
          en.cd = en.tier === 'boss' ? 1.1 : 1.3;
        }
        continue;
      }
      if (en.cd > 0) en.cd -= dt;
      if (d < (en.tier === 'boss' ? 10 : 6.5)) {
        if (d > (en.tier === 'boss' ? 1.9 : 1.25)) {
          const sx = ((p.x - en.x) / d) * en.speed * dt, sy = ((p.y - en.y) / d) * en.speed * dt;
          if (!blocksAt(en.x + sx, en.y)) en.x += sx;
          if (!blocksAt(en.x, en.y + sy)) en.y += sy;
        }
        if (en.cd <= 0 && (d < (en.tier === 'boss' ? 2.2 : 1.5) || (en.tier === 'boss' && en.hp < en.maxHp * 0.6 && d < 8))) {
          en.kind = (en.tier === 'boss' && d > 3.2) ? 'barrage' : 'cleave';
          en.wind = en.tier === 'boss' ? 0.68 : 0.56;
          en.windDur = en.wind;
        }
      }
    }

    for (let i = rt.slashes.length - 1; i >= 0; i--) { rt.slashes[i].l -= dt; if (rt.slashes[i].l <= 0) rt.slashes.splice(i, 1); }

    hpFill.style.width = Math.max(0, (p.hp / p.maxHp) * 100) + '%';
    fpFill.style.width = Math.max(0, (p.fp / p.maxFp) * 100) + '%';
    stFill.style.width = Math.max(0, (p.st / p.maxSt) * 100) + '%';
    hudFlasks.textContent = 'Flasks: ' + p.flasks + '/' + p.maxFlasks;
    hudRunes.textContent = 'Runes: ' + p.runes;
    if (activeBoss) {
      bossBar.style.display = 'block';
      bossName.textContent = activeBoss.name + (activeBoss.title ? ', ' + activeBoss.title : '');
      bossFill.style.width = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100) + '%';
    } else {
      bossBar.style.display = 'none';
    }

    const bossesAlive = rt.enemies.filter(e => e.tier === 'boss' && e.alive).length;
    if (PROJECT.enemies.some(e => e.tier === 'boss') && bossesAlive === 0) {
      state = 'VICTORY'; beep(392, 784, 0.5);
      showOverlay('GREAT ENEMY FELLED', 'Demigod vanquished · Runes held: ' + p.runes, 'New Journey', '#facc15', false);
    } else if (p.hp <= 0) {
      state = 'YOU_DIED'; beep(110, 45, 0.7, 'sawtooth');
      showOverlay('YOU DIED', 'Your runes remain as a golden bloodstain where you fell.', 'Respawn at Grace', '#ef4444', true);
    }
  }
  qRoll = qLight = qHeavy = qFlask = qRest = qGuard = false;

  if (rt) {
    const worldW = PROJECT.cols * tw, worldH = PROJECT.rows * th;
    rt.camX += (Math.max(0, Math.min(Math.max(0, worldW - W), rt.p.x * tw - W * 0.45)) - rt.camX) * 0.14;
    rt.camY += (Math.max(0, Math.min(Math.max(0, worldH - H), rt.p.y * th - H * 0.55)) - rt.camY) * 0.14;

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, PROJECT.theme.skyTop); sky.addColorStop(0.65, PROJECT.theme.skyBottom); sky.addColorStop(1, '#09090b');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    const treeX = W * 0.72 - rt.camX * 0.08, horY = H * 0.56;
    const halo = ctx.createRadialGradient(treeX, horY - 110, 20, treeX, horY - 80, W * 0.45);
    halo.addColorStop(0, PROJECT.theme.treeGlow + '44'); halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PROJECT.theme.treeGlow + '33';
    ctx.beginPath(); ctx.ellipse(treeX, horY - 165, 105, 68, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save(); ctx.translate(-rt.camX, -rt.camY);
    for (const t of PROJECT.tiles) {
      const bx = t.x * tw, by = t.y * th, bw = t.w * tw, bh = t.h * th;
      const topY = (t.kind === 'wall' || t.kind === 'pillar') ? by - t.elevation * 9 : by;
      ctx.fillStyle = t.kind === 'trap' ? '#7f1d1d' : PROJECT.theme.stoneSide;
      ctx.fillRect(bx, topY + bh, bw, (t.kind === 'wall' || t.kind === 'pillar') ? t.elevation * 9 + 8 : 10);
      ctx.fillStyle = t.kind === 'trap' ? '#dc2626' : PROJECT.theme.stoneTop;
      ctx.fillRect(bx, topY, bw, bh);
    }
    for (const gr of PROJECT.graces) {
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc((gr.x + 0.5) * tw, (gr.y + 0.5) * th - 8, 8, 0, Math.PI * 2); ctx.fill();
    }
    for (const rn of PROJECT.runes) if (!rt.collectedRunes.has(rn.id)) {
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc((rn.x + 0.5) * tw, (rn.y + 0.5) * th - 6, 5, 0, Math.PI * 2); ctx.fill();
    }
    if (rt.bloodstain) {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(rt.bloodstain.x * tw, rt.bloodstain.y * th, 10, 0, Math.PI * 2); ctx.stroke();
    }
    for (const en of rt.enemies) if (en.alive) {
      const ex = en.x * tw, ey = en.y * th, sz = en.tier === 'boss' ? 30 : 18;
      if (en.wind > 0) {
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey, sz * 1.4, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = en.flash > 0 ? '#ffffff' : en.color;
      ctx.fillRect(ex - sz * 0.5, ey - sz * 1.4, sz, sz * 1.4);
    }
    const px = rt.p.x * tw, py = rt.p.y * th;
    ctx.fillStyle = rt.p.flash > 0 ? '#ef4444' : '#94a3b8';
    ctx.fillRect(px - 10, py - 24, 20, 22);
    for (const sl of rt.slashes) {
      ctx.strokeStyle = sl.c; ctx.lineWidth = 5; ctx.beginPath();
      ctx.arc(sl.x * tw, sl.y * th, sl.r * tw * 0.65, sl.a - 0.9, sl.a + 0.9); ctx.stroke();
    }
    for (const pr of rt.projectiles) {
      ctx.fillStyle = pr.c; ctx.beginPath(); ctx.arc(pr.x * tw, pr.y * th, pr.r * tw * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  requestAnimationFrame(loop);
}
resetRun();
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  downloadBlob(new Blob([html], { type: 'text/html' }), `${safeName}.elden22d.html`);
}
