import { GameProject } from '../types/game';
import { downloadBlob } from './ioManager';

export function exportGameProjectJSON(project: GameProject) {
  const safeName = project.title.toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'game';
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `${safeName}.blendforge-game.json`);
}

/**
 * Generates a self-contained single-file HTML5 playable 2D / 2.5D game
 * featuring starfield & parallax backdrops, radial glow, dash + coyote physics,
 * moving platforms, checkpoints, powerups, articulated hero scarf & Web Audio SFX.
 */
export function exportStandaloneHTMLGame(project: GameProject) {
  const safeName = project.title.toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'blendforge_game';
  const serialized = JSON.stringify(project);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${project.title.replace(/</g, '&lt;')} — Playable 2D/2.5D Game</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0b0d13; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
  header { height: 46px; padding: 0 18px; background: #131620; border-bottom: 1px solid #242938; display: flex; align-items: center; justify-content: space-between; font-size: 13px; }
  .hud { display: flex; gap: 18px; font-variant-numeric: tabular-nums; color: #cbd5e1; align-items: center; }
  .wrap { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; }
  canvas { width: 100%; height: 100%; display: block; }
  .overlay { position: absolute; inset: 0; background: rgba(8, 10, 16, 0.8); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; text-align: center; padding: 24px; }
  .overlay h1 { font-size: 32px; font-weight: 700; }
  .overlay p { font-size: 14px; color: #94a3b8; max-width: 460px; }
  button { padding: 10px 24px; border: 0; border-radius: 6px; background: #e57324; color: #111; font-weight: 700; font-size: 14px; cursor: pointer; }
  button:hover { background: #f08338; }
</style>
</head>
<body>
<header>
  <strong>${project.title.replace(/</g, '&lt;')}</strong>
  <div class="hud">
    <span id="hud-hp">HP: 3/3</span>
    <span id="hud-score">Score: 0</span>
    <span id="hud-coins">Gems: 0/${project.coins.length}</span>
    <span id="hud-buff">Dash: Shift</span>
    <span>Move: WASD / Arrows · Jump: Space</span>
  </div>
</header>
<div class="wrap">
  <canvas id="game"></canvas>
  <div id="overlay" class="overlay">
    <h1>${project.title.replace(/</g, '&lt;')}</h1>
    <p>${project.subtitle.replace(/</g, '&lt;')} — Collect gems, activate checkpoints, dash with Shift, stomp enemies, and enter the green portal!</p>
    <button id="start-btn">Start Game</button>
  </div>
</div>
<script>
const PROJECT = ${serialized};
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const hudHp = document.getElementById('hud-hp');
const hudScore = document.getElementById('hud-score');
const hudCoins = document.getElementById('hud-coins');
const hudBuff = document.getElementById('hud-buff');

let gameState = 'TITLE_MENU';
let keys = {};
let jumpQueued = false;
let dashQueued = false;
let rt = null;

function resize() { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; }
window.addEventListener('resize', resize);
resize();

function beep(freq, endFreq, dur, type='triangle') {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!window._ac) window._ac = new Ctx();
    const ac = window._ac;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(endFreq, ac.currentTime + dur);
    g.gain.setValueAtTime(0.11, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch {}
}

function getRect(b) {
  const mb = rt && rt.moving[b.id];
  return { x: mb ? mb.x : b.x, y: mb ? mb.y : b.y, w: b.w, h: b.h, dx: mb ? mb.dx : 0, dy: mb ? mb.dy : 0 };
}

function surfaceElev(gx, gy) {
  let m = 0;
  for (const b of PROJECT.blocks) {
    const r = getRect(b);
    if (gx >= r.x && gx < r.x + r.w && gy >= r.y && gy < r.y + r.h) m = Math.max(m, b.elevation);
  }
  return m;
}

function resetRun() {
  const iso = PROJECT.mode === '25d_isometric';
  const moving = {};
  for (const b of PROJECT.blocks) if (b.kind === 'moving') moving[b.id] = { x: b.x, y: b.y, dx: 0, dy: 0 };
  rt = {
    p: {
      x: PROJECT.spawn.x + 0.5, y: iso ? PROJECT.spawn.y + 0.5 : PROJECT.spawn.y,
      z: iso ? Math.max(PROJECT.spawn.elevation, surfaceElev(PROJECT.spawn.x, PROJECT.spawn.y)) : 0,
      vx: 0, vy: 0, vz: 0, facing: 1, hp: 3, jumps: 2, coyote: 0, invuln: 0,
      dashT: 0, dashCd: 0, dashDx: 1, dashDy: 0, shield: false, speedT: 0, magnetT: 0, walk: 0
    },
    moving, coins: new Set(), powerups: new Set(), cp: null, particles: [], popups: [], ghosts: [],
    enemies: PROJECT.enemies.map(e => ({ ...e, ox: e.x, oy: e.y, dir: 1, alive: true })),
    score: 0, elapsed: 0, camX: 0, camY: 0, shake: 0
  };
}

function startGame() { resetRun(); gameState = 'PLAYING'; overlay.style.display = 'none'; }
startBtn.addEventListener('click', startGame);

window.addEventListener('keydown', (e) => {
  if (!keys[e.code]) {
    if (e.code === 'Space' || ((e.code === 'KeyW' || e.code === 'ArrowUp') && PROJECT.mode !== '25d_isometric')) jumpQueued = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') dashQueued = true;
  }
  keys[e.code] = true;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function shade(hex, f) {
  const c = (hex||'').replace('#','');
  const n = parseInt(c, 16);
  if (isNaN(n)) return hex;
  return 'rgb('+Math.max(0,Math.min(255,Math.round(((n>>16)&255)*f)))+','+Math.max(0,Math.min(255,Math.round(((n>>8)&255)*f)))+','+Math.max(0,Math.min(255,Math.round((n&255)*f)))+')';
}

function endScreen(title, msg) {
  gameState = 'END';
  overlay.innerHTML = '<h1>'+title+'</h1><p>'+msg+' · Final Score: '+rt.score+'</p><button id="retry">Play Again</button>';
  overlay.style.display = 'flex';
  document.getElementById('retry').addEventListener('click', startGame);
}

function burst(x, y, z, color, count=10) {
  for (let i=0;i<count;i++) {
    const a = (Math.PI*2*i)/count + Math.random()*0.4, s = 1.6+Math.random()*3.2;
    rt.particles.push({x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:0.45,max:0.45,color,size:3+Math.random()*2});
  }
}

function hurt(x, y, z) {
  const p = rt.p;
  if (p.invuln > 0 || p.dashT > 0) return;
  if (p.shield) { p.shield = false; p.invuln = 1; rt.shake = 0.4; beep(440, 880, 0.2); burst(x,y,z,'#38bdf8',14); return; }
  p.hp--; p.invuln = 1.1; rt.shake = 0.65; beep(180,65,0.22,'sawtooth'); burst(x,y,z,'#ef4444',12);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.04, (now - last) / 1000);
  last = now;
  if (gameState === 'PLAYING' && rt) {
    rt.elapsed += dt;
    const p = rt.p;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.speedT > 0) p.speedT -= dt;
    if (p.magnetT > 0) p.magnetT -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.dashT > 0) p.dashT -= dt;
    if (rt.shake > 0) rt.shake = Math.max(0, rt.shake - dt*2.6);

    for (const b of PROJECT.blocks) {
      if (b.kind !== 'moving') continue;
      const prev = rt.moving[b.id] || { x: b.x, y: b.y, dx: 0, dy: 0 };
      const rng = b.moveRange || 2.5, spd = b.moveSpeed || 1.5;
      const off = Math.sin(rt.elapsed * spd) * rng;
      const nx = b.moveAxis === 'y' ? b.x : Math.max(0, Math.min(PROJECT.cols - b.w, b.x + off));
      const ny = b.moveAxis === 'y' ? Math.max(0, Math.min(PROJECT.rows - b.h, b.y + off)) : b.y;
      rt.moving[b.id] = { x: nx, y: ny, dx: nx - prev.x, dy: ny - prev.y };
    }
    for (let i=rt.particles.length-1;i>=0;i--) { const pt=rt.particles[i]; pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.life-=dt; if(pt.life<=0) rt.particles.splice(i,1); }
    for (let i=rt.ghosts.length-1;i>=0;i--) { rt.ghosts[i].life-=dt; if(rt.ghosts[i].life<=0) rt.ghosts.splice(i,1); }
    for (const en of rt.enemies) {
      if (!en.alive) continue;
      if (en.axis === 'x') { en.x += en.dir*en.speed*dt; if (en.x > en.ox+en.patrolRange) en.dir=-1; if (en.x < en.ox-en.patrolRange) en.dir=1; }
      else { en.y += en.dir*en.speed*dt; if (en.y > en.oy+en.patrolRange) en.dir=-1; if (en.y < en.oy-en.patrolRange) en.dir=1; }
    }

    const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
    const up = keys.ArrowUp || keys.KeyW, down = keys.ArrowDown || keys.KeyS;
    const spdMult = p.speedT > 0 ? 1.35 : 1;

    if (PROJECT.mode === '25d_isometric') {
      let mx = (right?1:0)-(left?1:0), my = (down?1:0)-(up?1:0);
      if (mx && my) { mx*=0.707; my*=0.707; }
      if (mx) p.facing = mx > 0 ? 1 : -1;
      if (dashQueued && p.dashCd <= 0) { p.dashT=0.16; p.dashCd=0.85; p.dashDx=mx||p.facing; p.dashDy=my; beep(460,180,0.12,'sawtooth'); }
      if (p.dashT > 0) rt.ghosts.push({x:p.x,y:p.y,z:p.z,life:0.2,max:0.2});
      const sp = p.dashT > 0 ? PROJECT.physics.moveSpeed*2.5 : PROJECT.physics.moveSpeed*spdMult;
      const nx = Math.max(0.25, Math.min(PROJECT.cols-0.25, p.x+(p.dashT>0?p.dashDx:mx)*sp*dt));
      const ny = Math.max(0.25, Math.min(PROJECT.rows-0.25, p.y+(p.dashT>0?p.dashDy:my)*sp*dt));
      if (surfaceElev(nx, p.y) <= p.z+0.55) p.x = nx;
      if (surfaceElev(p.x, ny) <= p.z+0.55) p.y = ny;
      if (jumpQueued && p.jumps > 0) { p.vz = PROJECT.physics.jumpForce; p.jumps--; beep(240,540,0.12); }
      p.vz -= PROJECT.physics.gravity*dt; p.z += p.vz*dt;
      const gz = surfaceElev(p.x, p.y);
      if (p.z <= gz) {
        p.z = gz; p.vz = 0; p.jumps = PROJECT.physics.doubleJump ? 2 : 1;
        for (const b of PROJECT.blocks) {
          const r = getRect(b);
          if (p.x >= r.x && p.x < r.x+r.w && p.y >= r.y && p.y < r.y+r.h) {
            if (b.kind==='moving') { p.x += r.dx; p.y += r.dy; }
            else if (b.kind==='bounce') { p.vz = PROJECT.physics.jumpForce*1.48; beep(200,740,0.18); }
            else if (b.kind==='hazard') { hurt(p.x,p.y,p.z); p.vz = PROJECT.physics.jumpForce*0.7; }
            else if (b.kind==='checkpoint') { rt.cp = {x:b.x,y:b.y,elevation:b.elevation}; }
          }
        }
      }
      for (const c of PROJECT.coins) if (!rt.coins.has(c.id) && Math.hypot(p.x-(c.x+0.5), p.y-(c.y+0.5)) < (p.magnetT>0?3.2:0.8)) { rt.coins.add(c.id); rt.score+=c.value; beep(740,1108,0.14); burst(c.x+0.5,c.y+0.5,c.elevation+0.4,'#fbbf24',10); }
      for (const pw of (PROJECT.powerups||[])) if (!rt.powerups.has(pw.id) && Math.hypot(p.x-(pw.x+0.5),p.y-(pw.y+0.5))<0.85) { rt.powerups.add(pw.id); if(pw.kind==='shield')p.shield=true; else if(pw.kind==='speed')p.speedT=8; else p.magnetT=10; beep(520,880,0.18); }
      for (const en of rt.enemies) if (en.alive && Math.hypot(p.x-(en.x+0.5),p.y-(en.y+0.5))<0.76) {
        if ((p.vz<-1.2 && p.z>en.elevation+0.3) || p.dashT>0) { en.alive=false; if(p.dashT<=0) p.vz=PROJECT.physics.jumpForce*0.82; rt.score+=50; beep(280,110,0.12,'square'); burst(en.x+0.5,en.y+0.5,en.elevation,'#fca5a5',12); }
        else hurt(p.x,p.y,p.z);
      }
      if (Math.hypot(p.x-(PROJECT.goal.x+0.5),p.y-(PROJECT.goal.y+0.5))<0.9) { rt.score+=100; beep(523,1046,0.25); endScreen('Victory!','You reached the portal!'); }
    } else {
      const md = (right?1:0)-(left?1:0);
      if (md) { p.facing=md; p.walk+=dt*13; }
      if (dashQueued && p.dashCd <= 0) { p.dashT=0.15; p.dashCd=0.85; p.dashDx=p.facing; beep(460,180,0.12,'sawtooth'); }
      if (p.dashT > 0) { p.vx = p.dashDx*PROJECT.physics.moveSpeed*2.6; p.vy = 0; rt.ghosts.push({x:p.x,y:p.y,z:0,life:0.2,max:0.2}); }
      else { p.vx = md*PROJECT.physics.moveSpeed*spdMult; p.vy += PROJECT.physics.gravity*dt; }
      if (jumpQueued && p.jumps > 0) { p.vy = -PROJECT.physics.jumpForce; p.jumps--; beep(240,540,0.12); }
      p.x = Math.max(0.4, Math.min(PROJECT.cols-0.4, p.x+p.vx*dt));
      for (const b of PROJECT.blocks) {
        if (b.kind==='hazard'||b.kind==='checkpoint') continue;
        const r = getRect(b);
        if (p.x+0.34>r.x && p.x-0.34<r.x+r.w && p.y>r.y+0.08 && p.y-0.88<r.y+r.h-0.08) {
          if (p.vx>0) p.x=r.x-0.34; else if (p.vx<0) p.x=r.x+r.w+0.34;
        }
      }
      p.y += p.vy*dt;
      for (const b of PROJECT.blocks) {
        const r = getRect(b);
        if (p.x+0.34<=r.x || p.x-0.34>=r.x+r.w) continue;
        if (b.kind==='hazard' && p.y>r.y+0.2 && p.y-0.88<r.y+r.h) { hurt(p.x,p.y-0.4,0); p.vy=-PROJECT.physics.jumpForce*0.75; continue; }
        if (b.kind==='checkpoint' && p.y>r.y-0.3 && p.y-0.88<r.y+r.h) { rt.cp={x:b.x,y:b.y-0.2,elevation:b.elevation}; continue; }
        if (p.y>r.y && p.y-0.88<r.y+r.h) {
          if (p.vy>=0) { p.y=r.y; if(b.kind==='moving') p.x+=r.dx; p.vy=b.kind==='bounce'?-PROJECT.physics.jumpForce*1.44:0; p.jumps=PROJECT.physics.doubleJump?2:1; if(b.kind==='bounce')beep(200,740,0.18); }
          else { p.y=r.y+r.h+0.88; p.vy=0; }
        }
      }
      if (p.y > PROJECT.rows+2) { hurt(p.x,PROJECT.rows-1,0); const cp=rt.cp||PROJECT.spawn; p.x=cp.x+0.5; p.y=cp.y; p.vy=0; }
      for (const c of PROJECT.coins) if (!rt.coins.has(c.id) && Math.hypot(p.x-(c.x+0.5),p.y-0.45-(c.y+0.5))<(p.magnetT>0?3.4:0.88)) { rt.coins.add(c.id); rt.score+=c.value; beep(740,1108,0.14); burst(c.x+0.5,c.y+0.5,0,'#fbbf24',10); }
      for (const pw of (PROJECT.powerups||[])) if (!rt.powerups.has(pw.id) && Math.hypot(p.x-(pw.x+0.5),p.y-0.45-(pw.y+0.5))<0.92) { rt.powerups.add(pw.id); if(pw.kind==='shield')p.shield=true; else if(pw.kind==='speed')p.speedT=8; else p.magnetT=10; beep(520,880,0.18); }
      for (const en of rt.enemies) if (en.alive && Math.hypot(p.x-(en.x+0.5),p.y-0.45-(en.y+0.5))<0.85) {
        if ((p.vy>1.2 && p.y-0.25<en.y+0.4) || p.dashT>0) { en.alive=false; if(p.dashT<=0) p.vy=-PROJECT.physics.jumpForce*0.82; rt.score+=50; beep(280,110,0.12,'square'); burst(en.x+0.5,en.y+0.5,0,'#fca5a5',12); }
        else hurt(p.x,p.y-0.4,0);
      }
      if (Math.hypot(p.x-(PROJECT.goal.x+0.5),p.y-0.45-(PROJECT.goal.y+0.5))<0.98) { rt.score+=100; beep(523,1046,0.25); endScreen('Victory!','You reached the portal!'); }
    }
    if (p.hp <= 0 && gameState === 'PLAYING') endScreen('Game Over', 'Out of health.');
    hudHp.textContent = 'HP: ' + Math.max(0,p.hp) + '/3' + (p.shield?' + Shield':'');
    hudScore.textContent = 'Score: ' + rt.score;
    hudCoins.textContent = 'Gems: ' + rt.coins.size + '/' + PROJECT.coins.length;
    hudBuff.textContent = p.dashCd <= 0 ? 'Dash: READY (Shift)' : 'Dash: ' + p.dashCd.toFixed(1) + 's';
  }
  jumpQueued = false; dashQueued = false;

  const W = canvas.width, H = canvas.height;
  const sx = rt && rt.shake > 0 ? (Math.random()-0.5)*12*rt.shake : 0;
  const sy = rt && rt.shake > 0 ? (Math.random()-0.5)*12*rt.shake : 0;
  ctx.save(); ctx.translate(sx, sy);

  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0, PROJECT.theme.skyTop); grad.addColorStop(1, PROJECT.theme.skyBottom);
  ctx.fillStyle = grad; ctx.fillRect(-20,-20,W+40,H+40);
  for (let i=0;i<36;i++) {
    ctx.fillStyle = 'rgba(255,255,255,'+(0.25+0.5*Math.abs(Math.sin((rt?rt.elapsed:0)*1.5+i)))+')';
    ctx.fillRect(((i*193+37)%1000)/1000*W, ((i*97+13)%620)/1000*H, 2, 2);
  }

  if (rt) {
    if (PROJECT.mode === '25d_isometric') {
      const tw = Math.max(38, Math.min(76, (W*0.9)/((PROJECT.cols+PROJECT.rows)*0.52)));
      const th = tw*0.5, es = Math.max(12, PROJECT.physics.depthScale25D||22);
      const ox = W/2, oy = Math.max(88, H*0.19);
      const pr = (gx,gy,gz)=>({sx:ox+(gx-gy)*(tw/2), sy:oy+(gx+gy)*(th/2)-gz*es});
      const prism = (gx,gy,gw,gh,zb,zt,tc,lc,rc)=>{
        const p0=pr(gx,gy,zt),p1=pr(gx+gw,gy,zt),p2=pr(gx+gw,gy+gh,zt),p3=pr(gx,gy+gh,zt);
        const b1=pr(gx+gw,gy,zb),b2=pr(gx+gw,gy+gh,zb),b3=pr(gx,gy+gh,zb);
        ctx.fillStyle=lc; ctx.beginPath(); ctx.moveTo(p3.sx,p3.sy); ctx.lineTo(p2.sx,p2.sy); ctx.lineTo(b2.sx,b2.sy); ctx.lineTo(b3.sx,b3.sy); ctx.fill();
        ctx.fillStyle=rc; ctx.beginPath(); ctx.moveTo(p2.sx,p2.sy); ctx.lineTo(p1.sx,p1.sy); ctx.lineTo(b1.sx,b1.sy); ctx.lineTo(b2.sx,b2.sy); ctx.fill();
        ctx.fillStyle=tc; ctx.beginPath(); ctx.moveTo(p0.sx,p0.sy); ctx.lineTo(p1.sx,p1.sy); ctx.lineTo(p2.sx,p2.sy); ctx.lineTo(p3.sx,p3.sy); ctx.closePath(); ctx.fill();
      };
      const items = [];
      for (const b of PROJECT.blocks) {
        const r = getRect(b);
        const tc = b.kind==='bounce'?PROJECT.theme.blockAccent:b.kind==='hazard'?'#dc2626':b.kind==='moving'?'#0ea5e9':b.kind==='checkpoint'?'#10b981':PROJECT.theme.blockTop;
        for (let dx=0;dx<r.w;dx++) for (let dy=0;dy<r.h;dy++) {
          const cx=r.x+dx, cy=r.y+dy;
          items.push({d:cx+cy+0.01*b.elevation, fn:()=>prism(cx,cy,1,1,0,b.elevation,tc,shade(tc,0.68),shade(tc,0.5))});
        }
      }
      items.push({d:PROJECT.goal.x+PROJECT.goal.y+0.4, fn:()=>{ const gp=pr(PROJECT.goal.x+0.5,PROJECT.goal.y+0.5,PROJECT.goal.elevation); ctx.strokeStyle='#4ade80'; ctx.lineWidth=3; ctx.beginPath(); ctx.ellipse(gp.sx,gp.sy-18,13,20,0,0,Math.PI*2); ctx.stroke(); }});
      for (const c of PROJECT.coins) if (!rt.coins.has(c.id)) items.push({d:c.x+c.y+0.5, fn:()=>{ const cp=pr(c.x+0.5,c.y+0.5,c.elevation+0.4); ctx.fillStyle='#fbbf24'; ctx.beginPath(); ctx.arc(cp.sx,cp.sy,7,0,Math.PI*2); ctx.fill(); }});
      for (const pw of (PROJECT.powerups||[])) if (!rt.powerups.has(pw.id)) items.push({d:pw.x+pw.y+0.52, fn:()=>{ const pp=pr(pw.x+0.5,pw.y+0.5,pw.elevation+0.5); ctx.fillStyle=pw.kind==='shield'?'#38bdf8':pw.kind==='speed'?'#f59e0b':'#c084fc'; ctx.beginPath(); ctx.arc(pp.sx,pp.sy,7,0,Math.PI*2); ctx.fill(); }});
      for (const en of rt.enemies) if (en.alive) items.push({d:en.x+en.y+0.6, fn:()=>prism(en.x+0.18,en.y+0.18,0.64,0.64,en.elevation+0.1,en.elevation+0.88,en.color,shade(en.color,0.7),shade(en.color,0.52))});
      items.push({d:rt.p.x+rt.p.y+0.2, fn:()=>prism(rt.p.x-0.28,rt.p.y-0.28,0.56,0.56,rt.p.z,rt.p.z+1.05,PROJECT.theme.heroAccent,PROJECT.theme.heroColor,shade(PROJECT.theme.heroColor,0.7))});
      items.sort((a,b)=>a.d-b.d);
      for (const it of items) it.fn();
    } else {
      const ts = Math.max(26, Math.min(48, Math.floor(H/(PROJECT.rows+1))));
      const cx = Math.max(0, Math.min(Math.max(0, PROJECT.cols*ts-W), rt.p.x*ts-W*0.45));
      const cy = Math.max(0, Math.min(Math.max(0, PROJECT.rows*ts-H), rt.p.y*ts-H*0.55));
      ctx.fillStyle='rgba(255,255,255,0.06)';
      for(let i=-1;i<10;i++){ const mx=((i*260-cx*0.15)%(W+520))-160; ctx.beginPath(); ctx.moveTo(mx,H); ctx.lineTo(mx+130,H-150); ctx.lineTo(mx+260,H); ctx.fill(); }
      ctx.save(); ctx.translate(-cx, -cy);
      const d = PROJECT.mode==='25d_parallax' ? 12 : 0;
      for (const b of PROJECT.blocks) {
        const r = getRect(b);
        if (b.kind==='hazard') { ctx.fillStyle='#ef4444'; ctx.fillRect(r.x*ts,r.y*ts+ts*0.35,r.w*ts,r.h*ts*0.65); continue; }
        if (b.kind==='checkpoint') { ctx.fillStyle='#4ade80'; ctx.fillRect(r.x*ts+ts*0.4,r.y*ts-ts*0.3,4,ts*1.3); continue; }
        const tc = b.kind==='bounce'?PROJECT.theme.blockAccent:b.kind==='moving'?'#0ea5e9':PROJECT.theme.blockTop;
        if (d > 0) { ctx.fillStyle=shade(tc,1.2); ctx.fillRect(r.x*ts+d*0.5,r.y*ts-d*0.5,r.w*ts,r.h*ts); }
        ctx.fillStyle=b.kind==='moving'?'#0369a1':PROJECT.theme.blockSide; ctx.fillRect(r.x*ts,r.y*ts,r.w*ts,r.h*ts);
        ctx.fillStyle=tc; ctx.fillRect(r.x*ts,r.y*ts,r.w*ts,Math.min(9,r.h*ts*0.35));
      }
      ctx.strokeStyle='#4ade80'; ctx.lineWidth=3; ctx.beginPath(); ctx.ellipse((PROJECT.goal.x+0.5)*ts,(PROJECT.goal.y+0.5)*ts,ts*0.36,ts*0.48,0,0,Math.PI*2); ctx.stroke();
      for (const c of PROJECT.coins) if (!rt.coins.has(c.id)) { ctx.fillStyle='#fbbf24'; ctx.beginPath(); ctx.arc((c.x+0.5)*ts,(c.y+0.5)*ts,ts*0.24,0,Math.PI*2); ctx.fill(); }
      for (const pw of (PROJECT.powerups||[])) if (!rt.powerups.has(pw.id)) { ctx.fillStyle=pw.kind==='shield'?'#38bdf8':pw.kind==='speed'?'#f59e0b':'#c084fc'; ctx.beginPath(); ctx.arc((pw.x+0.5)*ts,(pw.y+0.5)*ts,ts*0.24,0,Math.PI*2); ctx.fill(); }
      for (const en of rt.enemies) if (en.alive) { ctx.fillStyle=en.color; ctx.fillRect((en.x+0.16)*ts,(en.y+0.16)*ts,ts*0.68,ts*0.68); }
      for (const gh of rt.ghosts) { ctx.globalAlpha=(gh.life/gh.max)*0.4; ctx.fillStyle=PROJECT.theme.heroAccent; ctx.fillRect(gh.x*ts-ts*0.3,gh.y*ts-ts*0.85,ts*0.6,ts*0.85); ctx.globalAlpha=1; }
      ctx.fillStyle=PROJECT.theme.heroColor; ctx.fillRect(rt.p.x*ts-ts*0.31,rt.p.y*ts-ts*0.84,ts*0.62,ts*0.84);
      ctx.fillStyle=PROJECT.theme.heroAccent; ctx.fillRect(rt.p.x*ts-ts*0.31,rt.p.y*ts-ts*0.84,ts*0.62,ts*0.2);
      ctx.restore();
    }
  }
  ctx.restore();
  requestAnimationFrame(loop);
}
resetRun();
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  downloadBlob(new Blob([html], { type: 'text/html' }), `${safeName}.html`);
}
