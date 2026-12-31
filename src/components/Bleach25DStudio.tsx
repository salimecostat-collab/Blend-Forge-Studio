import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Flame,
  Gamepad2,
  Globe2,
  Keyboard,
  Music,
  Navigation,
  Play,
  RotateCcw,
  Shield,
  Sword,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { bleachAudio } from '../engine/bleachAudio';
import {
  B25HudSnapshot,
  Bleach25DEngine,
  WORLD_H,
  WORLD_W,
} from '../engine/bleach25dEngine';
import { B25_WORLDS } from '../engine/bleach25dWorlds';

function Minimap25D({ hud }: { hud: B25HudSnapshot }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    const r = w * 0.46;
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const activeWorld = B25_WORLDS[hud.worldId] ?? B25_WORLDS[0];
    ctx.fillStyle = 'rgba(12, 20, 30, 0.92)';
    ctx.fillRect(0, 0, w, h);

    // Full 60x world radar scale centered on player
    const scale = r / (Math.max(WORLD_W, WORLD_H) * 0.56);

    // Range rings
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
    ctx.lineWidth = 1;
    for (const rr of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // World bounds rectangle
    ctx.strokeStyle = `${activeWorld.accent}70`;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(
      cx + (-WORLD_W / 2 - hud.playerX) * scale,
      cy + (-WORLD_H / 2 - hud.playerY) * scale,
      WORLD_W * scale,
      WORLD_H * scale,
    );

    for (const ent of hud.minimapItems) {
      const ex = cx + (ent.x - hud.playerX) * scale;
      const ey = cy + (ent.y - hud.playerY) * scale;
      const d = Math.hypot(ex - cx, ey - cy);
      const px = d > r - 7 ? cx + ((ex - cx) / d) * (r - 7) : ex;
      const py = d > r - 7 ? cy + ((ey - cy) / d) * (r - 7) : ey;

      ctx.fillStyle = ent.color;
      ctx.beginPath();
      if (ent.kind === 'friend') {
        ctx.arc(px, py, 5.4, 0, Math.PI * 2);
      } else if (ent.kind === 'freed') {
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      } else if (ent.kind === 'portal') {
        ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      } else if (ent.kind === 'boss') {
        ctx.arc(px, py, 5.0, 0, Math.PI * 2);
      } else if (ent.kind === 'bell') {
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      } else if (ent.kind === 'puzzle' || ent.kind === 'crystal') {
        ctx.moveTo(px, py - 3.6);
        ctx.lineTo(px + 3.2, py);
        ctx.lineTo(px, py + 3.6);
        ctx.lineTo(px - 3.2, py);
        ctx.closePath();
      } else if (ent.kind === 'orb') {
        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      }
      ctx.fill();

      if (ent.kind === 'friend' && ent.label) {
        ctx.fillStyle = '#09090b';
        ctx.font = '700 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.label, px, py + 0.5);
      }
    }

    // Player marker
    ctx.fillStyle = hud.bankaiActive ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();

    ctx.strokeStyle = hud.dangerAlert
      ? 'rgba(239, 68, 68, 0.9)'
      : hud.bankaiActive
        ? 'rgba(239, 68, 68, 0.78)'
        : `${activeWorld.accent}88`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, 11);
  }, [hud]);

  return (
    <canvas
      ref={ref}
      width={154}
      height={154}
      style={{ width: 126, height: 126 }}
      className="rounded-full shadow-xl"
    />
  );
}

function VirtualJoystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePtrRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxR = 32;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  const reset = () => {
    activePtrRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        activePtrRef.current = e.pointerId;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePtrRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePtrRef.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={reset}
      className="relative w-24 h-24 rounded-full bg-slate-950/75 border border-slate-500/60 shadow-xl touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
      title="Virtual Joystick (Move)"
    >
      <div className="w-12 h-12 rounded-full border border-slate-600/40 pointer-events-none" />
      <div
        className="absolute w-10 h-10 rounded-full bg-amber-400/90 border-2 border-amber-100 shadow-lg pointer-events-none"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

const INITIAL_HUD: B25HudSnapshot = {
  phase: 'TITLE',
  worldId: 0,
  worldName: B25_WORLDS[0].name,
  worldSubtitle: B25_WORLDS[0].subtitle,
  totalWorlds: B25_WORLDS.length,
  worldScaleLabel: '60× World',
  worldsCleared: 0,
  difficulty: 1,
  weatherLabel: B25_WORLDS[0].weather,
  hp: 140,
  maxHp: 140,
  sp: 100,
  maxSp: 100,
  stamina: 100,
  maxStamina: 100,
  bankaiCharge: 25,
  bankaiActive: false,
  bankaiTimeLeft: 0,
  rescuedCount: 0,
  totalFriends: 5,
  puzzlesSolved: 0,
  totalPuzzles: 6,
  orbs: 0,
  hollowsDefeated: 0,
  score: 0,
  regionName: 'Soul Crossroads',
  comboCount: 0,
  bossName: null,
  bossHpPct: 0,
  lockTargetKind: 'none',
  lockTargetLabel: null,
  dangerAlert: false,
  promptText: null,
  toastText: null,
  toastSub: null,
  isGliding: false,
  gamepadConnected: false,
  gamepadName: null,
  showIdleHint: false,
  soulFever: false,
  bossEnraged: false,
  perfectDodges: 0,
  damageFlash: 0,
  speedFlash: 0,
  playerX: 0,
  playerY: 0,
  nearestFriend: null,
  portalReady: false,
  minimapItems: [],
};

export function Bleach25DStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Bleach25DEngine | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [worldsOpen, setWorldsOpen] = useState(false);
  const [hud, setHud] = useState<B25HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new Bleach25DEngine(canvas, (snap) => setHud(snap));
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    bleachAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    bleachAudio.setMusicEnabled(musicOn);
    if (musicOn && !muted && hud.phase === 'PLAYING') bleachAudio.startMusic();
    else bleachAudio.stopMusic();
  }, [musicOn, muted, hud.phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (e.code === 'KeyH' || k === 'h') setDockOpen((v) => !v);
      if (e.code === 'KeyM' || k === 'm' || k === 'ة') setWorldsOpen((v) => !v);
      if (e.code === 'Escape' || k === 'escape') setWorldsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const lowHp = hud.phase === 'PLAYING' && hud.hp / hud.maxHp < 0.34;
  const vignetteRed = Math.min(0.62, hud.damageFlash * 0.55 + (lowHp ? 0.2 : 0) + (hud.dangerAlert ? 0.14 : 0));

  return (
    <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden bg-[#101c1a] text-slate-100 select-none">
      {/* Dedicated Full-Bleed 2.5D Illustrated Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Edge Feedback Vignettes */}
      {vignetteRed > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-75"
          style={{
            boxShadow: `inset 0 0 115px 28px rgba(220, 38, 38, ${vignetteRed.toFixed(2)})`,
          }}
        />
      )}
      {(hud.speedFlash > 0.02 || hud.bankaiActive) && hud.phase === 'PLAYING' && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            boxShadow: `inset 0 0 100px 20px ${
              hud.bankaiActive
                ? 'rgba(239, 68, 68, 0.28)'
                : `rgba(56, 189, 248, ${(hud.speedFlash * 0.36).toFixed(2)})`
            }`,
          }}
        />
      )}

      {/* Top-Left HUD */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-2 max-w-[290px]">
        <div className="bg-slate-950/88 border border-slate-700/75 rounded-lg px-3.5 py-2.5 shadow-lg pointer-events-auto">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold tracking-tight text-white">
              Soul Quest 2.5D
            </span>
            <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/35">
              {hud.worldScaleLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className="text-[11px] font-semibold text-sky-300 truncate">
              W{hud.worldId + 1}/{hud.totalWorlds}: {hud.worldName}
            </span>
            <button
              onClick={() => setWorldsOpen(true)}
              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600/70 inline-flex items-center gap-1 shrink-0"
            >
              <Globe2 className="w-3 h-3" /> Worlds
            </button>
          </div>
          <div className="text-[10.5px] text-slate-300 mt-1 font-mono-tabular">
            {hud.rescuedCount}/{hud.totalFriends} Friends · Puzzles {hud.puzzlesSolved}/{hud.totalPuzzles} · Orbs {hud.orbs}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono-tabular">
            {hud.regionName} · {hud.hollowsDefeated} Hollows · {hud.score.toLocaleString()} pts
            {hud.gamepadConnected ? ' · Pad' : ''}
          </div>

          {hud.phase !== 'TITLE' && (
            <div className="mt-2.5 flex flex-col gap-1.5">
              {/* HP Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-rose-300 w-7">HP</span>
                <div className="flex-1 h-2.5 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      lowHp ? 'bg-rose-500' : 'bg-gradient-to-r from-rose-600 to-rose-400'
                    }`}
                    style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-200 w-12 text-right">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              {/* Reiatsu SP Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-sky-300 w-7">SP</span>
                <div className="flex-1 h-2 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-100"
                    style={{ width: `${(hud.sp / hud.maxSp) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-300 w-12 text-right">
                  {hud.sp}%
                </span>
              </div>

              {/* Stamina Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-emerald-300 w-7">ST</span>
                <div className="flex-1 h-1.5 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-100"
                    style={{ width: `${(hud.stamina / hud.maxStamina) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-400 w-12 text-right">
                  {hud.stamina}%
                </span>
              </div>

              {/* Bankai Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-amber-300 w-7">BK</span>
                <div className="flex-1 h-2 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.bankaiActive
                        ? 'bg-gradient-to-r from-red-600 to-amber-400'
                        : hud.bankaiCharge >= 100
                          ? 'bg-gradient-to-r from-amber-500 to-red-500'
                          : 'bg-amber-600/85'
                    }`}
                    style={{
                      width: `${hud.bankaiActive ? Math.min(100, (hud.bankaiTimeLeft / 12) * 100) : hud.bankaiCharge}%`,
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-amber-300 w-12 text-right">
                  {hud.bankaiActive
                    ? `${hud.bankaiTimeLeft}s`
                    : hud.bankaiCharge >= 100
                      ? 'READY'
                      : `${hud.bankaiCharge}%`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Auto-Facing Target / Danger Lock Badge */}
        {hud.phase === 'PLAYING' && hud.lockTargetLabel && (
          <div
            className={`rounded-md px-3 py-1.5 text-[11px] font-bold flex items-center gap-1.5 self-start shadow-lg border ${
              hud.dangerAlert
                ? 'bg-rose-950/92 border-rose-500 text-rose-200'
                : hud.lockTargetKind === 'enemy'
                  ? 'bg-orange-950/90 border-orange-400/70 text-orange-200'
                  : hud.lockTargetKind === 'puzzle'
                    ? 'bg-cyan-950/90 border-cyan-400/70 text-cyan-200'
                    : 'bg-slate-950/88 border-amber-400/60 text-amber-200'
            }`}
          >
            {hud.dangerAlert ? (
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {hud.dangerAlert
                ? hud.lockTargetLabel
                : hud.lockTargetKind === 'enemy'
                  ? `Facing: ${hud.lockTargetLabel}`
                  : hud.lockTargetKind === 'puzzle'
                    ? `Puzzle: ${hud.lockTargetLabel}`
                    : `Goal: ${hud.lockTargetLabel}`}
            </span>
          </div>
        )}

        {/* Hit Combo / Soul Fever Badge */}
        {hud.comboCount >= 3 && hud.phase === 'PLAYING' && (
          <div
            className={`rounded-lg px-3 py-1 self-start border ${
              hud.soulFever
                ? 'bg-amber-950/92 border-amber-400 shadow-lg'
                : 'bg-slate-950/88 border-amber-400/60'
            }`}
          >
            <span className="text-[16px] font-black text-amber-300 font-mono-tabular">
              {hud.comboCount} HIT
            </span>
            <span className="text-[10px] text-slate-200 ml-2 uppercase tracking-wider font-bold">
              {hud.soulFever ? 'SOUL FEVER!' : hud.comboCount >= 6 ? 'Fierce' : 'Combo'}
            </span>
          </div>
        )}
      </div>

      {/* Top-Center Boss Health Bar */}
      {hud.bossName && hud.phase === 'PLAYING' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 w-[min(420px,62vw)] pointer-events-none">
          <div className="bg-slate-950/90 border border-rose-500/65 rounded-lg px-4 py-2 shadow-2xl">
            <div className="flex items-center justify-between text-[11px]">
              <span className={`font-extrabold tracking-wide uppercase ${hud.bossEnraged ? 'text-red-400' : 'text-rose-300'}`}>
                {hud.bossName}{hud.bossEnraged ? ' · ENRAGED' : ''}
              </span>
              <span className="font-mono-tabular text-slate-200">
                {Math.round(hud.bossHpPct * 100)}%
              </span>
            </div>
            <div className="h-2.5 bg-slate-900 border border-rose-900/80 rounded-sm overflow-hidden mt-1">
              <div
                className="h-full bg-gradient-to-r from-red-700 via-rose-500 to-amber-400 transition-all duration-100"
                style={{ width: `${hud.bossHpPct * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Top-Right Minimap & Next Friend Compass */}
      {hud.phase !== 'TITLE' && (
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5 pointer-events-none">
          <Minimap25D hud={hud} />
          {hud.nearestFriend ? (
            <div className="bg-slate-950/86 border border-slate-700/75 rounded-md px-2.5 py-1 text-[10px] text-slate-200 flex items-center gap-1.5 font-mono-tabular">
              <Compass className="w-3 h-3 text-amber-300" />
              <span>
                {hud.nearestFriend.name.split(' ')[0]} · {hud.nearestFriend.distance}m
              </span>
            </div>
          ) : (
            <div className="bg-purple-950/90 border border-purple-400/70 rounded-md px-2.5 py-1 text-[10px] text-purple-200 font-bold">
              Senkaimon Open!
            </div>
          )}
        </div>
      )}

      {/* Center Toast Callout */}
      {hud.toastText && hud.phase === 'PLAYING' && (
        <div className="absolute top-20 inset-x-0 flex flex-col items-center pointer-events-none z-10 px-4">
          <div
            className={`bg-slate-950/92 border rounded-lg px-5 py-2.5 text-center shadow-2xl ${
              hud.bankaiActive ? 'border-rose-500/80' : 'border-amber-400/60'
            }`}
          >
            <div
              className={`text-[16px] font-extrabold tracking-tight ${
                hud.bankaiActive ? 'text-rose-400' : 'text-amber-300'
              }`}
            >
              {hud.toastText}
            </div>
            {hud.toastSub && (
              <div className="text-[12px] text-slate-200 mt-0.5">{hud.toastSub}</div>
            )}
          </div>
        </div>
      )}

      {/* Contextual Interact Prompt */}
      {hud.promptText && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none z-10">
          <div className="bg-amber-500 text-slate-950 font-bold text-[12px] px-4 py-1.5 rounded-md shadow-lg">
            {hud.promptText}
          </div>
        </div>
      )}

      {/* Idle Keyboard Control Tip Banner */}
      {hud.showIdleHint && hud.phase === 'PLAYING' && !hud.promptText && (
        <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none z-10 px-4">
          <div className="bg-slate-950/90 border border-sky-400/60 rounded-lg px-4 py-1.5 text-[11px] text-slate-200 flex items-center gap-2 shadow-xl">
            <Keyboard className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              Move with <strong className="text-amber-300">WASD / Arrows</strong> or Stick ·{' '}
              <strong className="text-sky-300">J</strong> Slash ·{' '}
              <strong className="text-sky-300">K</strong> Getsuga ·{' '}
              <strong className="text-emerald-300">Shift</strong> Dodge Counter ·{' '}
              <strong className="text-purple-300">T</strong> Warp
            </span>
          </div>
        </div>
      )}

      {/* On-Screen Virtual Joystick (Bottom-Left) */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1">
          <VirtualJoystick onMove={(x, y) => engineRef.current?.setVirtualStick(x, y)} />
          <span className="text-[9px] text-slate-300 bg-slate-950/75 px-1.5 py-0.5 rounded">
            Move Stick
          </span>
        </div>
      )}

      {/* On-Screen Console Action Pad (Bottom-Right) for Touch / Mouse / Arcade Play */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 right-3 z-20 grid grid-cols-3 gap-1.5 w-[124px]">
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('getsuga')}
            className="h-9 rounded-full bg-sky-600/90 hover:bg-sky-500 border border-sky-200/60 text-white text-[10px] font-black shadow-lg active:scale-95"
            title="Getsuga Wave (K / Y)"
          >
            Y
          </button>
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('attack')}
            className="h-9 rounded-full bg-amber-500/95 hover:bg-amber-400 border border-amber-100/70 text-slate-950 text-[10px] font-black shadow-lg active:scale-95"
            title="Slash (J / X)"
          >
            X
          </button>
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('dash')}
            className="h-9 rounded-full bg-rose-600/90 hover:bg-rose-500 border border-rose-200/60 text-white text-[10px] font-black shadow-lg active:scale-95"
            title="Shunpo Dodge / Counter (Shift / B)"
          >
            B
          </button>
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('jump')}
            className="h-9 rounded-full bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-200/60 text-white text-[10px] font-black shadow-lg active:scale-95"
            title="Jump / Glide (Space / A)"
          >
            A
          </button>
          <div />
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[78vw]">
          <button
            onClick={() => setDockOpen((v) => !v)}
            className="px-3 py-0.5 bg-slate-950/88 border border-b-0 border-slate-700/80 rounded-t-md text-[10px] text-slate-300 hover:text-white flex items-center gap-1"
          >
            {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            {dockOpen ? 'Hide Controls (H)' : 'Controls (H)'}
          </button>

          {dockOpen && (
            <div className="bg-slate-950/92 border border-slate-700/80 rounded-lg px-3 py-2 flex flex-wrap items-center justify-center gap-1.5 shadow-2xl">
              <button
                onClick={() => engineRef.current?.triggerAction('attack')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Sword className="w-3 h-3" /> Slash (J/X)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('getsuga')}
                className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
              >
                <Zap className="w-3 h-3" /> Getsuga (K/Y)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('bankai')}
                disabled={!hud.bankaiActive && hud.bankaiCharge < 100}
                className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
                  hud.bankaiActive
                    ? 'bg-red-600 text-white'
                    : hud.bankaiCharge >= 100
                      ? 'bg-gradient-to-r from-amber-500 to-red-600 text-white hover:brightness-110'
                      : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="w-3 h-3" /> Bankai (V/LT)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('dash')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Wind className="w-3 h-3" /> Step (Shift/B)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('jump')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium whitespace-nowrap"
              >
                {hud.isGliding ? 'Drop' : 'Jump (Space/A)'}
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('interact')}
                className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Shield className="w-3 h-3" /> Seal/Free (F/RB)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('warp')}
                className="px-2.5 py-1 rounded bg-purple-700 hover:bg-purple-600 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                title="Shunpo Warp near next objective (T / LB)"
              >
                <Navigation className="w-3 h-3" /> Warp (T/LB)
              </button>
              <button
                onClick={() => setWorldsOpen(true)}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                title="Choose any of the 20 Worlds (M)"
              >
                <Globe2 className="w-3 h-3" /> 20 Worlds (M)
              </button>

              <button
                onClick={() => setMusicOn((v) => !v)}
                title="Toggle Music"
                className={`p-1.5 rounded ${
                  musicOn ? 'bg-slate-800 text-amber-400' : 'bg-slate-900 text-slate-500'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setMuted((v) => !v)}
                title="Toggle Sound"
                className="p-1.5 rounded bg-slate-800 text-slate-200"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => engineRef.current?.startGame()}
                title="Restart Current World"
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* 20 Worlds Atlas Modal */}
      {worldsOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/76 px-4 py-6">
          <div className="bg-slate-950 border border-slate-700 rounded-xl max-w-4xl w-full max-h-[86vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
              <div>
                <h2 className="text-[16px] font-extrabold text-white flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-amber-400" /> 20 Soul Realms · 60× Scale Each
                </h2>
                <p className="text-[11px] text-slate-400">
                  Cleared {hud.worldsCleared}/{hud.totalWorlds} realms · Click any world to enter instantly
                </p>
              </div>
              <button
                onClick={() => setWorldsOpen(false)}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {B25_WORLDS.map((w) => {
                const active = hud.worldId === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      engineRef.current?.selectWorld(w.id);
                      setWorldsOpen(false);
                    }}
                    className={`text-left rounded-lg border p-3 transition-all ${
                      active
                        ? 'border-amber-400 bg-slate-800/95 ring-1 ring-amber-400/50'
                        : 'border-slate-800 bg-slate-900/90 hover:border-slate-500 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                        style={{ background: `linear-gradient(135deg, ${w.groundA}, ${w.accent})` }}
                      />
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        Lv.{w.difficulty}
                      </span>
                    </div>
                    <div className="text-[12px] font-bold text-white truncate">
                      {w.id + 1}. {w.name}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{w.subtitle}</div>
                    <div className="text-[9.5px] mt-1.5 font-mono-tabular uppercase tracking-wide" style={{ color: w.accent }}>
                      {w.weather} · {w.bossName}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Atmospheric Title Screen */}
      {hud.phase === 'TITLE' && (
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-7 px-4 pointer-events-none z-10">
          <div className="pointer-events-auto bg-slate-950/92 border border-slate-700/85 rounded-xl px-6 py-5 max-w-2xl w-full text-center shadow-2xl">
            <div className="text-[28px] font-extrabold tracking-tight text-white">
              Soul Quest 2.5D
            </div>
            <p className="text-[12px] text-slate-300 mt-1">
              20 vast illustrated worlds (60× scale each). Ichigo automatically locks gaze & Zangetsu toward enemies, incoming danger, puzzles, and friends. Solve Rune Pillars, Crystal Switches, Floor Plates & Spirit Bells!
            </p>

            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left text-[11px]">
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold mb-1.5">
                  <Keyboard className="w-3.5 h-3.5" /> Keyboard Controls
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div><strong className="text-white">WASD / Arrows</strong> — Move · Auto-Lock Aim</div>
                  <div><strong className="text-white">J</strong> — 3-Hit Slash · <strong className="text-white">K / R</strong> — Getsuga</div>
                  <div><strong className="text-white">Shift / L</strong> — Shunpo Dodge (Perfect Counter!)</div>
                  <div><strong className="text-white">V</strong> — Bankai · <strong className="text-white">Space</strong> — Jump · <strong className="text-white">F</strong> — Seal · <strong className="text-white">T</strong> — Warp · <strong className="text-white">M</strong> — Worlds</div>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-sky-300 font-bold mb-1.5">
                  <Gamepad2 className="w-3.5 h-3.5" /> Joystick / Controller
                  {hud.gamepadConnected && (
                    <span className="ml-auto text-[10px] text-emerald-400 font-normal truncate max-w-[120px]">
                      {hud.gamepadName ?? 'Connected'}
                    </span>
                  )}
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div><strong className="text-white">L-Stick / D-Pad / Touch Stick</strong> — Move</div>
                  <div><strong className="text-white">X</strong> — Slash · <strong className="text-white">Y / RT</strong> — Getsuga</div>
                  <div><strong className="text-white">B</strong> — Shunpo Dodge · <strong className="text-white">LT</strong> — Bankai</div>
                  <div><strong className="text-white">A</strong> — Jump · <strong className="text-white">RB</strong> — Seal · <strong className="text-white">LB</strong> — Warp</div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => engineRef.current?.startGame()}
                className="px-8 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[13px] inline-flex items-center gap-2 transition-colors shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Adventure
              </button>
              <button
                onClick={() => setWorldsOpen(true)}
                className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-[13px] inline-flex items-center gap-2 transition-colors"
              >
                <Globe2 className="w-4 h-4" />
                Browse 20 Worlds
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Overlay */}
      {(hud.phase === 'VICTORY' || hud.phase === 'DEFEATED') && (
        <div className="absolute inset-0 flex items-center justify-center px-4 z-20 bg-slate-950/65">
          <div className="bg-slate-950/94 border border-slate-700 rounded-xl px-7 py-6 max-w-md w-full text-center shadow-2xl">
            <div
              className={`text-[28px] font-extrabold ${
                hud.phase === 'VICTORY' ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {hud.phase === 'VICTORY' ? 'All 20 Worlds Saved!' : 'Fallen in Battle'}
            </div>
            <p className="text-[13px] text-slate-300 mt-1.5">
              {hud.phase === 'VICTORY'
                ? 'You conquered every massive realm with Zangetsu and rescued every friend.'
                : 'Gather your spiritual pressure and enter the realm again.'}
            </p>
            <div className="text-[12px] text-slate-400 font-mono-tabular mt-3">
              World {hud.worldId + 1}/20 · Cleared: {hud.worldsCleared} · Counters:{' '}
              {hud.perfectDodges} · Puzzles: {hud.puzzlesSolved}/{hud.totalPuzzles} · Score:{' '}
              {hud.score.toLocaleString()}
            </div>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                onClick={() => engineRef.current?.startGame()}
                className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[13px] inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                onClick={() => setWorldsOpen(true)}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[13px] inline-flex items-center gap-1.5"
              >
                <Globe2 className="w-4 h-4" /> 20 Worlds
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
