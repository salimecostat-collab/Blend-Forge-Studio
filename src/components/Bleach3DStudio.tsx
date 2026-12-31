import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Gamepad2,
  Globe,
  Heart,
  Keyboard,
  Music,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Sword,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ANIME_WORLDS_3D } from '../engine/bleach3dWorlds';
import { bleachAudio } from '../engine/bleachAudio';
import { BleachWorldController } from '../engine/bleachEngine';
import { WORLD_RADIUS } from '../engine/bleachWorld';
import { BleachHudSnapshot } from '../types/bleach';

function Minimap({ hud }: { hud: BleachHudSnapshot }) {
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

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, w, h);

    // Scaled radar for the massive 10× open world
    const scale = r / (WORLD_RADIUS * 0.56);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    for (const rr of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    const ox = cx - hud.playerX * scale;
    const oz = cy - hud.playerZ * scale;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.beginPath();
    ctx.arc(ox, oz, 32 * scale, 0, Math.PI * 2);
    ctx.stroke();

    for (const ent of hud.minimapEntities) {
      const ex = cx + (ent.x - hud.playerX) * scale;
      const ez = cy + (ent.z - hud.playerZ) * scale;
      const d = Math.hypot(ex - cx, ez - cy);
      const px = d > r - 8 ? cx + ((ex - cx) / d) * (r - 8) : ex;
      const pz = d > r - 8 ? cy + ((ez - cy) / d) * (r - 8) : ez;

      ctx.fillStyle = ent.color;
      ctx.beginPath();
      if (ent.kind === 'friend_trapped' || ent.kind === 'hero_ally' || ent.kind === 'hero_rival' || ent.kind === 'portal') {
        ctx.arc(px, pz, ent.kind === 'portal' ? 5.6 : 5.2, 0, Math.PI * 2);
      } else if (ent.kind === 'friend_freed') {
        ctx.arc(px, pz, 3.8, 0, Math.PI * 2);
      } else if (ent.kind === 'boss') {
        ctx.arc(px, pz, 4.8, 0, Math.PI * 2);
      } else if (ent.kind === 'puzzle') {
        ctx.moveTo(px, pz - 3.8);
        ctx.lineTo(px + 3.4, pz);
        ctx.lineTo(px, pz + 3.8);
        ctx.lineTo(px - 3.4, pz);
        ctx.closePath();
      } else if (ent.kind === 'orb') {
        ctx.arc(px, pz, 1.9, 0, Math.PI * 2);
      } else {
        ctx.arc(px, pz, 2.5, 0, Math.PI * 2);
      }
      ctx.fill();

      if (ent.label && (ent.kind === 'friend_trapped' || ent.kind === 'hero_ally' || ent.kind === 'hero_rival' || ent.kind === 'portal')) {
        ctx.fillStyle = '#09090b';
        ctx.font = '800 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.label, px, pz + 0.5);
      }
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-hud.playerYaw);
    ctx.fillStyle = hud.bankaiActive ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -7.5);
    ctx.lineTo(5, 5.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    ctx.strokeStyle = hud.bankaiActive ? 'rgba(239, 68, 68, 0.75)' : 'rgba(226, 232, 240, 0.38)';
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
      width={156}
      height={156}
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
    onMove(dx / maxR, -dy / maxR);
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
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}

const INITIAL_HUD: BleachHudSnapshot = {
  phase: 'TITLE',
  worldIndex: 0,
  totalWorlds: ANIME_WORLDS_3D.length,
  worldName: ANIME_WORLDS_3D[0].name,
  worldSeries: ANIME_WORLDS_3D[0].series,
  worldCleared: false,
  clearedWorldIndices: [],
  heroName: ANIME_WORLDS_3D[0].hero.name,
  heroTitle: ANIME_WORLDS_3D[0].hero.title,
  heroRole: ANIME_WORLDS_3D[0].hero.role,
  heroHpPct: 1,
  heroAlive: true,
  heroAccent: ANIME_WORLDS_3D[0].hero.accentColor,
  hp: 140,
  maxHp: 140,
  reiatsu: 100,
  maxReiatsu: 100,
  stamina: 100,
  maxStamina: 100,
  bankaiCharge: 0,
  bankaiActive: false,
  bankaiTimeLeft: 0,
  counterBuff: false,
  soulFever: false,
  perfectDodges: 0,
  rescuedCount: 0,
  totalFriends: 5,
  puzzlesSolved: 0,
  totalPuzzles: 3,
  soulOrbs: 0,
  hollowsDefeated: 0,
  score: 0,
  regionName: 'Seireitei Shrine',
  playerX: 0,
  playerZ: 18,
  playerYaw: 0,
  cameraYaw: 0,
  comboCount: 0,
  lockTargetName: null,
  lockTargetHpPct: 0,
  bossName: null,
  bossHpPct: 0,
  bossEnraged: false,
  inCombat: false,
  damageFlash: 0,
  speedFlash: 0,
  slowMoActive: false,
  slowMoIntensity: 0,
  slowMoLabel: null,
  storyCard: null,
  gamepadConnected: false,
  gamepadName: null,
  showIdleHint: false,
  promptText: null,
  toastText: null,
  toastSub: null,
  isGliding: false,
  isLocked: false,
  timeOfDay: 0.24,
  friends: [],
  minimapEntities: [],
  elapsedSec: 0,
};

export function Bleach3DStudio() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<BleachWorldController | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [atlasFilter, setAtlasFilter] = useState<'all' | 'ally' | 'rival' | 'cleared'>('all');
  const [hud, setHud] = useState<BleachHudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new BleachWorldController(
      el,
      (snap) => setHud(snap),
      () => setAtlasOpen((v) => !v),
    );
    ctrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ctrlRef.current = null;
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
    const onH = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (e.code === 'KeyH' || k === 'h') setDockOpen((v) => !v);
      if (e.code === 'Escape' || k === 'escape') setAtlasOpen(false);
    };
    window.addEventListener('keydown', onH);
    return () => window.removeEventListener('keydown', onH);
  }, []);

  const filteredWorlds = useMemo(() => {
    return ANIME_WORLDS_3D.filter((w) => {
      if (atlasFilter === 'ally') return w.hero.role === 'ally';
      if (atlasFilter === 'rival') return w.hero.role === 'rival';
      if (atlasFilter === 'cleared') return hud.clearedWorldIndices.includes(w.index);
      return true;
    });
  }, [atlasFilter, hud.clearedWorldIndices]);

  const nearestFriend = hud.friends
    .filter((f) => !f.rescued)
    .sort((a, b) => a.distance - b.distance)[0];
  const lowHp = hud.phase === 'PLAYING' && hud.hp / hud.maxHp < 0.34;
  const vignetteRed = Math.min(0.62, hud.damageFlash * 0.55 + (lowHp ? 0.22 : 0));

  return (
    <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden bg-[#0f172a] text-slate-100 select-none">
      {/* Isolated WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Crisp Edge Feedback Overlays (zero backdrop-filter) */}
      {vignetteRed > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-75"
          style={{
            boxShadow: `inset 0 0 110px 28px rgba(220, 38, 38, ${vignetteRed.toFixed(2)})`,
          }}
        />
      )}
      {(hud.speedFlash > 0.02 || hud.bankaiActive || hud.soulFever) && hud.phase === 'PLAYING' && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            boxShadow: `inset 0 0 95px 18px ${
              hud.bankaiActive
                ? 'rgba(239, 68, 68, 0.26)'
                : hud.soulFever
                  ? 'rgba(250, 204, 21, 0.22)'
                  : `rgba(56, 189, 248, ${(hud.speedFlash * 0.35).toFixed(2)})`
            }`,
          }}
        />
      )}

      {/* Dramatic Sword Slow-Motion Cinema Overlay (Speedlines + Letterbox + Callout) */}
      {hud.slowMoActive && hud.phase === 'PLAYING' && (
        <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
          {/* Subtle high-contrast golden/crimson edge glow */}
          <div
            className="absolute inset-0"
            style={{
              opacity: hud.slowMoIntensity,
              boxShadow: `inset 0 0 130px 36px ${
                hud.bankaiActive ? 'rgba(220, 38, 38, 0.36)' : 'rgba(250, 204, 21, 0.28)'
              }`,
            }}
          />
          {/* Radial anime sword speedlines */}
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            className="w-full h-full opacity-45"
            style={{ opacity: hud.slowMoIntensity * 0.45 }}
          >
            <g stroke={hud.bankaiActive ? '#fca5a5' : '#fef08a'} strokeWidth="2.2" strokeLinecap="round">
              {Array.from({ length: 28 }).map((_, i) => {
                const ang = (i / 28) * Math.PI * 2;
                const x1 = 500 + Math.cos(ang) * 310;
                const y1 = 300 + Math.sin(ang) * 190;
                const x2 = 500 + Math.cos(ang) * 640;
                const y2 = 300 + Math.sin(ang) * 420;
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeOpacity={i % 2 === 0 ? 0.72 : 0.35} />;
              })}
            </g>
          </svg>
          {/* Slim top & bottom cinematic letterbox bars */}
          <div
            className="absolute top-0 inset-x-0 bg-black/85 transition-all duration-150"
            style={{ height: `${Math.round(hud.slowMoIntensity * 30)}px` }}
          />
          <div
            className="absolute bottom-0 inset-x-0 bg-black/85 transition-all duration-150"
            style={{ height: `${Math.round(hud.slowMoIntensity * 30)}px` }}
          />
          {hud.slowMoLabel && (
            <div className="absolute top-10 inset-x-0 flex justify-center">
              <div className="px-4 py-1 bg-slate-950/88 border border-amber-300/75 rounded text-[11px] font-black tracking-[0.24em] uppercase text-amber-200 shadow-2xl">
                {hud.slowMoLabel}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Emotional Hostage Story Dialogue Card (Plea & Rescue Reunion) */}
      {hud.storyCard && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-28 inset-x-0 flex justify-center pointer-events-none z-20 px-4">
          <div
            className="w-[min(560px,88vw)] bg-slate-950/94 rounded-xl px-4 py-3 shadow-2xl border"
            style={{
              borderColor: hud.storyCard.mood === 'rescue' ? hud.storyCard.color : '#fbbf24',
              boxShadow: `0 12px 36px rgba(0,0,0,0.65), 0 0 28px ${
                hud.storyCard.mood === 'rescue' ? `${hud.storyCard.color}33` : 'rgba(251,191,36,0.22)'
              }`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${hud.storyCard.color}28`,
                    border: `1.5px solid ${hud.storyCard.color}`,
                  }}
                >
                  <Heart
                    className="w-3.5 h-3.5"
                    style={{ color: hud.storyCard.mood === 'rescue' ? hud.storyCard.color : '#fbbf24' }}
                    fill={hud.storyCard.mood === 'rescue' ? hud.storyCard.color : 'none'}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-extrabold text-white truncate">
                    {hud.storyCard.name}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wide uppercase text-amber-300/90 truncate">
                    {hud.storyCard.role}
                  </div>
                </div>
              </div>
              <div className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-slate-900 border border-slate-700/80 text-slate-200 shrink-0">
                Bonds {hud.storyCard.rescuedCount}/{hud.storyCard.totalFriends}
              </div>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed italic text-slate-100">
              “{hud.storyCard.quote}”
            </p>
            {hud.storyCard.reply && (
              <div className="mt-1.5 text-[10.5px] font-medium text-sky-300/95">
                {hud.storyCard.reply}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top-Left HUD */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-2 max-w-[290px]">
        <div className="bg-slate-950/88 border border-slate-700/80 rounded-lg px-3.5 py-2.5 shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold tracking-tight text-white">Soul Quest 3D</span>
            <span className="text-[10.5px] text-amber-300 font-mono-tabular font-semibold">
              World {hud.worldIndex + 1}/{hud.totalWorlds}
            </span>
          </div>
          <div className="text-[11px] font-semibold text-sky-300 mt-0.5 truncate">
            {hud.worldName} · <span className="text-slate-300 font-normal">{hud.worldSeries}</span>
          </div>
          <div className="text-[10.5px] text-slate-300 mt-0.5 font-mono-tabular">
            Friends {hud.rescuedCount}/{hud.totalFriends} · Seals {hud.puzzlesSolved}/{hud.totalPuzzles} · Orbs {hud.soulOrbs}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono-tabular">
            Cleared {hud.clearedWorldIndices.length}/{hud.totalWorlds} · {hud.score.toLocaleString()} pts
            {hud.gamepadConnected ? ' · Pad' : ''}
          </div>

          {/* Series Hero Status Line */}
          <div className="mt-2 pt-1.5 border-t border-slate-800/90 flex items-center justify-between gap-2 text-[10.5px]">
            <span className="truncate font-semibold text-slate-200">{hud.heroName}</span>
            <span
              className={`px-1.5 py-0.5 rounded font-bold text-[9.5px] tracking-wide uppercase shrink-0 ${
                hud.heroRole === 'ally'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : hud.heroAlive
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {hud.heroRole === 'ally' ? 'Ally' : hud.heroAlive ? 'Rival Duel' : 'Defeated'}
            </span>
          </div>

          {hud.phase !== 'TITLE' && (
            <div className="mt-2 flex flex-col gap-1.5">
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

              {/* Reiatsu Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-sky-300 w-7">SP</span>
                <div className="flex-1 h-2 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-100"
                    style={{ width: `${(hud.reiatsu / hud.maxReiatsu) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-300 w-12 text-right">
                  {hud.reiatsu}%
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

              {/* Bankai Surge Bar */}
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
                      width: `${hud.bankaiActive ? Math.min(100, (hud.bankaiTimeLeft / 11.5) * 100) : hud.bankaiCharge}%`,
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-amber-300 w-12 text-right">
                  {hud.bankaiActive ? `${hud.bankaiTimeLeft}s` : hud.bankaiCharge >= 100 ? 'READY' : `${hud.bankaiCharge}%`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Counter Ready & Combo Badges */}
        {hud.counterBuff && hud.phase === 'PLAYING' && (
          <div className="bg-amber-500/95 text-slate-950 font-black text-[11px] rounded-md px-2.5 py-1 self-start flex items-center gap-1 shadow-lg">
            <Sparkles className="w-3.5 h-3.5" /> COUNTER CRIT READY (1.85×)
          </div>
        )}

        {hud.comboCount >= 3 && hud.phase === 'PLAYING' && (
          <div className="bg-slate-950/90 border border-amber-400/65 rounded-lg px-3 py-1 self-start">
            <span className="text-[16px] font-black text-amber-300 font-mono-tabular">
              {hud.comboCount} HIT
            </span>
            <span className="text-[10px] text-slate-200 ml-2 uppercase tracking-wider font-bold">
              {hud.soulFever ? 'Soul Fever!' : hud.comboCount >= 6 ? 'Fierce' : 'Combo'}
            </span>
          </div>
        )}

        {/* Locked-on Target Bar */}
        {hud.lockTargetName && hud.phase === 'PLAYING' && (
          <div className="bg-slate-950/88 border border-amber-400/50 rounded-lg px-3 py-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-amber-300 truncate">{hud.lockTargetName}</span>
              <span className="font-mono-tabular text-slate-300">
                {Math.round(hud.lockTargetHpPct * 100)}%
              </span>
            </div>
            <div className="h-1.5 bg-slate-900 rounded-sm overflow-hidden mt-1">
              <div
                className="h-full bg-rose-500 transition-all duration-100"
                style={{ width: `${hud.lockTargetHpPct * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top-Center Boss / Rival Health Bar */}
      {hud.bossName && hud.phase === 'PLAYING' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 w-[min(430px,62vw)] pointer-events-none">
          <div className="bg-slate-950/92 border border-rose-500/70 rounded-lg px-4 py-2 shadow-2xl">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-extrabold tracking-wide uppercase text-rose-300 truncate">
                {hud.bossName}
                {hud.bossEnraged ? <span className="text-red-400 ml-1.5">· ENRAGED</span> : null}
              </span>
              <span className="font-mono-tabular text-slate-200 ml-2">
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
          <Minimap hud={hud} />
          {nearestFriend && (
            <div className="bg-slate-950/88 border border-slate-700/75 rounded-md px-2.5 py-1 text-[10px] text-slate-200 flex items-center gap-1.5 font-mono-tabular">
              <Compass className="w-3 h-3 text-amber-300" />
              <span>
                {nearestFriend.name.split(' ')[0]} · {nearestFriend.distance}m
              </span>
            </div>
          )}
        </div>
      )}

      {/* Center Toast Callout */}
      {hud.toastText && hud.phase === 'PLAYING' && (
        <div className="absolute top-20 inset-x-0 flex flex-col items-center pointer-events-none z-10 px-4">
          <div
            className={`bg-slate-950/92 border rounded-lg px-5 py-2.5 text-center shadow-2xl ${
              hud.bankaiActive ? 'border-rose-500/80' : 'border-amber-400/65'
            }`}
          >
            <div
              className={`text-[15px] font-extrabold tracking-tight ${
                hud.bankaiActive ? 'text-rose-400' : 'text-amber-300'
              }`}
            >
              {hud.toastText}
            </div>
            {hud.toastSub && (
              <div className="text-[11.5px] text-slate-200 mt-0.5">{hud.toastSub}</div>
            )}
          </div>
        </div>
      )}

      {/* Idle Keyboard Control Reminder Banner */}
      {hud.showIdleHint && !hud.promptText && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none z-10 px-4">
          <div className="bg-slate-950/90 border border-amber-400/55 text-slate-100 text-[11px] font-mono-tabular px-4 py-1.5 rounded-md shadow-xl">
            <span className="text-amber-300 font-bold">Move:</span> WASD / Arrows ·{' '}
            <span className="text-amber-300 font-bold">Slash:</span> J ·{' '}
            <span className="text-amber-300 font-bold">Getsuga:</span> K ·{' '}
            <span className="text-amber-300 font-bold">Dash/Counter:</span> Shift ·{' '}
            <span className="text-amber-300 font-bold">40 Worlds:</span> M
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

      {/* On-Screen Virtual Analog Joystick (Bottom-Left) */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1">
          <VirtualJoystick onMove={(x, y) => ctrlRef.current?.setVirtualStick(x, y)} />
          <span className="text-[9px] text-slate-300 bg-slate-950/75 px-1.5 py-0.5 rounded">
            Move Stick
          </span>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[76vw]">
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
                onClick={() => ctrlRef.current?.triggerAction('attack')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Sword className="w-3 h-3" /> Slash (J)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('getsuga')}
                className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
              >
                <Zap className="w-3 h-3" /> Getsuga (K)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('bankai')}
                disabled={!hud.bankaiActive && hud.bankaiCharge < 100}
                className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
                  hud.bankaiActive
                    ? 'bg-red-600 text-white'
                    : hud.bankaiCharge >= 100
                      ? 'bg-gradient-to-r from-amber-500 to-red-600 text-white hover:brightness-110'
                      : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="w-3 h-3" /> Bankai (V)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('dash')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Wind className="w-3 h-3" /> Dash (Shift)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('jump')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium whitespace-nowrap"
              >
                {hud.isGliding ? 'Drop' : 'Jump (Space)'}
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('interact')}
                className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Shield className="w-3 h-3" /> Free/Gate (F)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('lockOn')}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                  hud.isLocked ? 'bg-amber-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                Lock (Z)
              </button>
              <button
                onClick={() => setAtlasOpen(true)}
                className="px-2.5 py-1 rounded bg-violet-700 hover:bg-violet-600 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Globe className="w-3 h-3" /> 40 Worlds (M)
              </button>
              <button
                onClick={() => ctrlRef.current?.nextWorld()}
                title="Jump to Next World (N)"
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <SkipForward className="w-3 h-3" /> Next (N)
              </button>
              <button
                onClick={() => setMusicOn((v) => !v)}
                title="Toggle Music"
                className={`p-1.5 rounded ${musicOn ? 'bg-slate-800 text-amber-400' : 'bg-slate-900 text-slate-500'}`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setMuted((v) => !v)}
                title="Toggle Sound"
                className="p-1.5 rounded bg-slate-800 text-slate-200"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => ctrlRef.current?.startGame()}
                title="Restart World"
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* 40-World Crossover Atlas Modal */}
      {atlasOpen && (
        <div className="absolute inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-700 rounded-xl w-full max-w-4xl max-h-[84vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <div className="text-[16px] font-extrabold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-violet-400" />
                  40 Anime Crossover Worlds Atlas
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {ANIME_WORLDS_3D.filter((w) => w.hero.role === 'ally').length} Ally Worlds (Hero fights beside Ichigo) ·{' '}
                  {ANIME_WORLDS_3D.filter((w) => w.hero.role === 'rival').length} Rival Worlds (Hero duels Ichigo) · 10× Open-World Scale
                </div>
              </div>
              <button
                onClick={() => setAtlasOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-2 text-[11px]">
              {(
                [
                  ['all', `All (${ANIME_WORLDS_3D.length})`],
                  ['ally', `Allies (${ANIME_WORLDS_3D.filter((w) => w.hero.role === 'ally').length})`],
                  ['rival', `Rivals (${ANIME_WORLDS_3D.filter((w) => w.hero.role === 'rival').length})`],
                  ['cleared', `Cleared (${hud.clearedWorldIndices.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setAtlasFilter(key)}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                    atlasFilter === key
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredWorlds.map((w) => {
                const isCurrent = w.index === hud.worldIndex;
                const isCleared = hud.clearedWorldIndices.includes(w.index);
                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      ctrlRef.current?.warpToWorld(w.index);
                      setAtlasOpen(false);
                    }}
                    className={`text-left rounded-lg p-3 border transition-colors ${
                      isCurrent
                        ? 'bg-slate-900 border-amber-400'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-600 hover:bg-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        #{w.index + 1} · {w.series}
                      </span>
                      <span
                        className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                          w.hero.role === 'ally'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {w.hero.role === 'ally' ? (
                          <Shield className="w-2.5 h-2.5" />
                        ) : (
                          <Swords className="w-2.5 h-2.5" />
                        )}
                        {w.hero.role}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0 border border-white/25"
                        style={{
                          background: `linear-gradient(135deg, ${w.groundPrimary}, ${w.skyMid})`,
                        }}
                      />
                      <span className="text-[12.5px] font-bold text-white truncate">{w.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-300 mt-1 truncate">
                      Hero: <span className="text-sky-300 font-medium">{w.hero.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Boss: <span className="text-rose-300">{w.villains.bossName}</span>
                      {isCleared ? <span className="text-emerald-400 ml-1.5 font-bold">· CLEARED</span> : null}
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
              Soul Quest 3D · 40 Worlds
            </div>
            <p className="text-[12px] text-slate-300 mt-1">
              Explore a 10× giant open world across 40 iconic animated-series realms. Battle series villains, fight beside heroic Allies, duel legendary Rivals, master Shunpo Counters, and rescue all friends.
            </p>

            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left text-[11px]">
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold mb-1.5">
                  <Keyboard className="w-3.5 h-3.5" /> Keyboard & Mouse
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div>WASD / Arrows — Move · Drag / Q E — Camera</div>
                  <div>J — 3-Hit Slash · K — Getsuga · V — Bankai</div>
                  <div>Shift — Dash / Sprint / Counter · Space — Jump / Glide</div>
                  <div>F — Seal / Free / Portal · M — 40 Worlds · N — Next</div>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-sky-300 font-bold mb-1.5">
                  <Gamepad2 className="w-3.5 h-3.5" /> Joystick / Controller
                  {hud.gamepadConnected && (
                    <span className="ml-auto text-[10px] text-emerald-400 font-normal">
                      {hud.gamepadName ?? 'Connected'}
                    </span>
                  )}
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div>L-Stick / D-Pad / Touch Stick — Move · R-Stick — Cam</div>
                  <div>X — Slash · Y / RT — Getsuga · LT — Bankai</div>
                  <div>B — Flash Step Counter · A — Jump / Glide</div>
                  <div>RB — Seal / Free / Portal · LB — Lock-On</div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => ctrlRef.current?.startGame()}
                className="px-8 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[13px] inline-flex items-center gap-2 transition-colors shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Adventure
              </button>
              <button
                onClick={() => setAtlasOpen(true)}
                className="px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-600 text-white font-bold text-[12.5px] inline-flex items-center gap-1.5 transition-colors shadow-lg"
              >
                <Globe className="w-4 h-4" />
                Choose World (40)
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
              {hud.phase === 'VICTORY' ? 'Multiverse Saved!' : 'Fallen in Battle'}
            </div>
            <p className="text-[13px] text-slate-300 mt-1.5">
              {hud.phase === 'VICTORY'
                ? 'You cleared every crossover realm across all 40 animated worlds!'
                : 'Gather your spiritual pressure and rise again.'}
            </p>
            <div className="text-[12px] text-slate-400 font-mono-tabular mt-3">
              Cleared: {hud.clearedWorldIndices.length}/{hud.totalWorlds} · Counters: {hud.perfectDodges} · Score:{' '}
              {hud.score.toLocaleString()}
            </div>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                onClick={() => ctrlRef.current?.startGame()}
                className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[13px] inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                onClick={() => setAtlasOpen(true)}
                className="px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-600 text-white font-bold text-[12.5px] inline-flex items-center gap-1.5"
              >
                <Globe className="w-4 h-4" />
                Atlas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
