import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Gamepad2,
  Music,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FighterAlignment,
  FighterDifficulty,
  FighterHudSnapshot,
  FighterId,
  FighterInputState,
  FighterMode,
  FighterStageId,
  FighterUniverse,
} from '../types/fighter';
import { SpiderSuitId } from '../types/spider';
import { fighterAudio, FighterSfxKind } from '../engine/fighterAudio';
import {
  createFighterRuntime,
  emptyFighterInput,
  getFighterHudSnapshot,
  nextArcadeStage,
  renderFighterCanvas,
  renderFighterPortrait,
  startFighterMatch,
  stepFighterRuntime,
} from '../engine/fighterEngine';
import { FIGHTER_MAP, FIGHTER_ROSTER, FIGHTER_STAGES } from '../engine/fighterPresets';
import { SPIDER_SUITS } from '../engine/spiderPresets';

export const SHARED_SPIDER_SUIT_KEY = 'blendforge_spider_active_suit_v1';

const SUIT_OPTIONS: SpiderSuitId[] = [
  'classic',
  'miles',
  'gwen',
  'symbiote',
  'miguel2099',
  'iron',
];

function loadActiveSpiderSuit(): SpiderSuitId {
  try {
    const raw = localStorage.getItem(SHARED_SPIDER_SUIT_KEY) as SpiderSuitId | null;
    if (raw && raw in SPIDER_SUITS) return raw;
  } catch {
    // ignore storage errors
  }
  return 'classic';
}

function isInputActive(inp: FighterInputState): boolean {
  return (
    inp.left ||
    inp.right ||
    inp.up ||
    inp.down ||
    inp.block ||
    inp.light ||
    inp.heavy ||
    inp.kick ||
    inp.special ||
    inp.super ||
    inp.dash
  );
}

function mergeInputs(a: FighterInputState, b: FighterInputState, c?: FighterInputState): FighterInputState {
  return {
    left: a.left || b.left || Boolean(c?.left),
    right: a.right || b.right || Boolean(c?.right),
    up: a.up || b.up || Boolean(c?.up),
    down: a.down || b.down || Boolean(c?.down),
    block: a.block || b.block || Boolean(c?.block),
    light: a.light || b.light || Boolean(c?.light),
    heavy: a.heavy || b.heavy || Boolean(c?.heavy),
    kick: a.kick || b.kick || Boolean(c?.kick),
    special: a.special || b.special || Boolean(c?.special),
    super: a.super || b.super || Boolean(c?.super),
    dash: a.dash || b.dash || Boolean(c?.dash),
  };
}

function readGamepad(index: number): FighterInputState {
  const out = emptyFighterInput();
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return out;
  const gp = navigator.getGamepads()[index];
  if (!gp || !gp.connected) return out;

  const axX = gp.axes[0] ?? 0;
  const axY = gp.axes[1] ?? 0;
  const dead = 0.28;

  out.left = axX < -dead || Boolean(gp.buttons[14]?.pressed);
  out.right = axX > dead || Boolean(gp.buttons[15]?.pressed);
  out.up = axY < -0.45 || Boolean(gp.buttons[12]?.pressed);
  out.down = axY > 0.45 || Boolean(gp.buttons[13]?.pressed);

  // Standard Xbox / PS layout
  out.light = Boolean(gp.buttons[2]?.pressed); // X / Square
  out.heavy = Boolean(gp.buttons[3]?.pressed); // Y / Triangle
  out.kick = Boolean(gp.buttons[0]?.pressed); // A / Cross
  out.special = Boolean(gp.buttons[1]?.pressed); // B / Circle
  out.block = Boolean(gp.buttons[4]?.pressed); // LB / L1
  out.dash = Boolean(gp.buttons[6]?.pressed); // LT / L2
  out.super = Boolean(gp.buttons[5]?.pressed || gp.buttons[7]?.pressed); // RB / RT
  return out;
}

function FighterPortrait({
  id,
  spiderSuitId,
  size = 56,
}: {
  id: FighterId;
  spiderSuitId: SpiderSuitId;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    renderFighterPortrait(ctx, id, spiderSuitId, c.width, c.height, 0.2);
  }, [id, spiderSuitId]);

  return (
    <canvas
      ref={ref}
      width={size * 2}
      height={size * 2}
      style={{ width: size, height: size }}
      className="rounded-md shrink-0 bg-slate-950"
    />
  );
}

function KeyCap({ keys, label }: { keys: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <kbd className="min-w-[24px] h-6 px-1.5 rounded bg-slate-800 border border-slate-600 text-[11px] font-mono-tabular font-bold text-amber-300 flex items-center justify-center shadow-sm">
        {keys}
      </kbd>
      <span className="text-[11px] text-slate-200 whitespace-nowrap">{label}</span>
    </div>
  );
}

export function Fighter2DStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const p1KeyRef = useRef<FighterInputState>(emptyFighterInput());
  const p2KeyRef = useRef<FighterInputState>(emptyFighterInput());
  const virtualJoyRef = useRef<FighterInputState>(emptyFighterInput());
  const lastMoveRef = useRef<number>(performance.now());
  const joyBaseRef = useRef<{ x: number; y: number } | null>(null);

  const [mode, setMode] = useState<FighterMode>('vs_ai');
  const [difficulty, setDifficulty] = useState<FighterDifficulty>('normal');
  const [stageId, setStageId] = useState<FighterStageId>('gotham_rooftop');
  const [p1Id, setP1Id] = useState<FighterId>('spiderman');
  const [p2Id, setP2Id] = useState<FighterId>('batman');
  const [spiderSuitId, setSpiderSuitId] = useState<SpiderSuitId>(() => loadActiveSpiderSuit());
  const [showRoster, setShowRoster] = useState(false);
  const [pickTarget, setPickTarget] = useState<'p1' | 'p2'>('p1');
  const [universeFilter, setUniverseFilter] = useState<'all' | FighterUniverse>('all');
  const [alignmentFilter, setAlignmentFilter] = useState<'all' | FighterAlignment>('all');
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [showJoystick, setShowJoystick] = useState(true);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [playerIdleHint, setPlayerIdleHint] = useState(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const rtRef = useRef(
    createFighterRuntime('spiderman', 'batman', 'gotham_rooftop', 'vs_ai', 'normal'),
  );
  const suitRef = useRef(spiderSuitId);
  suitRef.current = spiderSuitId;

  const [hud, setHud] = useState<FighterHudSnapshot>(() => getFighterHudSnapshot(rtRef.current));

  const handleChangeSuit = (nextSuit: SpiderSuitId) => {
    setSpiderSuitId(nextSuit);
    try {
      localStorage.setItem(SHARED_SPIDER_SUIT_KEY, nextSuit);
    } catch {
      // ignore storage errors
    }
  };

  const rebuildMatch = useCallback(
    (
      nextP1: FighterId,
      nextP2: FighterId,
      nextStage: FighterStageId,
      nextMode: FighterMode,
      nextDiff: FighterDifficulty,
    ) => {
      rtRef.current = createFighterRuntime(nextP1, nextP2, nextStage, nextMode, nextDiff);
      setHud(getFighterHudSnapshot(rtRef.current));
      lastMoveRef.current = performance.now();
      setPlayerIdleHint(false);
    },
    [],
  );

  // Hardware Gamepad / Joystick connection listener
  useEffect(() => {
    const syncPads = () => {
      if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
      const pads = Array.from(navigator.getGamepads()).filter((p) => p && p.connected);
      setGamepadConnected(pads.length > 0);
    };
    window.addEventListener('gamepadconnected', syncPads);
    window.addEventListener('gamepaddisconnected', syncPads);
    syncPads();
    return () => {
      window.removeEventListener('gamepadconnected', syncPads);
      window.removeEventListener('gamepaddisconnected', syncPads);
    };
  }, []);

  // Audio sync
  useEffect(() => {
    fighterAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    fighterAudio.setMusicEnabled(musicOn);
    if (
      musicOn &&
      !muted &&
      (hud.phase === 'INTRO' || hud.phase === 'FIGHT' || hud.phase === 'ROUND_END')
    ) {
      fighterAudio.startMusic(stageId);
    } else if (!musicOn || muted) {
      fighterAudio.stopMusic();
    }
  }, [musicOn, muted, hud.phase, stageId]);

  useEffect(() => {
    fighterAudio.setStage(stageId);
  }, [stageId]);

  useEffect(() => {
    return () => {
      fighterAudio.stopMusic();
    };
  }, []);

  // Enhanced Keyboard Bindings (P1: WASD/Arrows + F/G/H/J/K/Q/Shift + Z/X/C/V/Space aliases)
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      const p1 = p1KeyRef.current;
      const p2 = p2KeyRef.current;

      if (
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) &&
        rtRef.current.phase !== 'SELECT'
      ) {
        e.preventDefault();
      }

      if (down) {
        lastMoveRef.current = performance.now();
        setPlayerIdleHint(false);
      }

      // P1 controls
      if (k === 'a') p1.left = down;
      if (k === 'd') p1.right = down;
      if (k === 'w') p1.up = down;
      if (k === 's') p1.down = down;
      if (k === 'f' || k === 'z') p1.light = down;
      if (k === 'g' || k === 'x') p1.heavy = down;
      if (k === 'h' || k === 'c') p1.kick = down;
      if (k === 'j' || k === 'v') p1.special = down;
      if (k === 'k' || k === ' ' || k === 'enter') p1.super = down;
      if (k === 'q' || k === 'e') p1.block = down;
      if (k === 'shift') p1.dash = down;

      if (rtRef.current.mode !== 'vs_p2') {
        if (k === 'arrowleft') p1.left = down;
        if (k === 'arrowright') p1.right = down;
        if (k === 'arrowup') p1.up = down;
        if (k === 'arrowdown') p1.down = down;
      } else {
        if (k === 'arrowleft') p2.left = down;
        if (k === 'arrowright') p2.right = down;
        if (k === 'arrowup') p2.up = down;
        if (k === 'arrowdown') p2.down = down;
        if (k === '1' || k === 'n') p2.light = down;
        if (k === '2' || k === 'm') p2.heavy = down;
        if (k === '3' || k === ',') p2.kick = down;
        if (k === '4' || k === '.') p2.special = down;
        if (k === '5' || k === '/') p2.super = down;
        if (k === '0') p2.block = down;
      }
    };

    const downFn = (e: KeyboardEvent) => onKey(e, true);
    const upFn = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener('keydown', downFn);
    window.addEventListener('keyup', upFn);
    return () => {
      window.removeEventListener('keydown', downFn);
      window.removeEventListener('keyup', upFn);
    };
  }, []);

  // Main animation loop (combines Keyboard + Hardware Gamepad + On-Screen Joystick + idle detection)
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let hudTick = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const gp1 = readGamepad(0);
      const gp2 = readGamepad(1);
      const effP1 = mergeInputs(p1KeyRef.current, gp1, virtualJoyRef.current);
      const effP2 = mergeInputs(p2KeyRef.current, gp2);

      // Idle player detection: show keyboard guide when P1 stops moving for 3s during FIGHT!
      const rt = rtRef.current;
      if (isInputActive(effP1)) {
        lastMoveRef.current = now;
      }
      const shouldShowIdle =
        rt.phase === 'FIGHT' && !showRoster && now - lastMoveRef.current > 3000;

      stepFighterRuntime(rt, effP1, effP2, dt);

      if (rt.sfxQueue.length > 0) {
        for (const s of rt.sfxQueue) fighterAudio.play(s as FighterSfxKind);
        rt.sfxQueue.length = 0;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.max(1, Math.round(rect.width * dpr));
        const targetH = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderFighterCanvas(ctx, rt, suitRef.current, targetW, targetH);
        }
      }

      hudTick += dt;
      if (hudTick >= 0.05) {
        hudTick = 0;
        setHud(getFighterHudSnapshot(rt));
        setPlayerIdleHint((prev) => (prev === shouldShowIdle ? prev : shouldShowIdle));
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [showRoster]);

  const handleStartFight = () => {
    setShowRoster(false);
    lastMoveRef.current = performance.now();
    setPlayerIdleHint(false);
    startFighterMatch(rtRef.current);
    setHud(getFighterHudSnapshot(rtRef.current));
    if (musicOn && !muted) fighterAudio.startMusic(stageId);
  };

  const handlePickFighter = (id: FighterId) => {
    fighterAudio.play('select');
    if (pickTarget === 'p1') {
      setP1Id(id);
      rebuildMatch(id, p2Id, stageId, mode, difficulty);
      setPickTarget('p2');
    } else {
      setP2Id(id);
      rebuildMatch(p1Id, id, stageId, mode, difficulty);
    }
  };

  const triggerP1Action = (
    key: 'light' | 'heavy' | 'kick' | 'special' | 'super' | 'block' | 'dash',
  ) => {
    lastMoveRef.current = performance.now();
    setPlayerIdleHint(false);
    const vj = virtualJoyRef.current;
    vj[key] = true;
    window.setTimeout(() => {
      vj[key] = false;
    }, 120);
  };

  // On-Screen Virtual Joystick drag handlers
  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    if (!joyBaseRef.current) return;
    const dx = clientX - joyBaseRef.current.x;
    const dy = clientY - joyBaseRef.current.y;
    const maxR = 34;
    const dist = Math.hypot(dx, dy);
    const clamped = dist > maxR ? maxR / dist : 1;
    const ox = dx * clamped;
    const oy = dy * clamped;
    setKnobOffset({ x: ox, y: oy });

    const vj = virtualJoyRef.current;
    vj.left = ox < -11;
    vj.right = ox > 11;
    vj.up = oy < -15;
    vj.down = oy > 15;
    lastMoveRef.current = performance.now();
    setPlayerIdleHint(false);
  };

  const onJoyDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyBaseRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const onJoyMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!joyBaseRef.current) return;
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const onJoyUp = () => {
    joyBaseRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    const vj = virtualJoyRef.current;
    vj.left = false;
    vj.right = false;
    vj.up = false;
    vj.down = false;
  };

  const p1Spec = FIGHTER_MAP[hud.p1.id];
  const p2Spec = FIGHTER_MAP[hud.p2.id];
  const filteredRoster = FIGHTER_ROSTER.filter((f) => {
    if (universeFilter !== 'all' && f.universe !== universeFilter) return false;
    if (alignmentFilter !== 'all' && f.alignment !== alignmentFilter) return false;
    return true;
  });
  const universeLabel = (u: FighterUniverse) =>
    u === 'marvel' ? 'Marvel' : u === 'dc' ? 'DC' : 'Street Fighter';

  return (
    <div className="flex-1 flex flex-col bg-[#0b1020] text-slate-100 min-w-0 min-h-0 overflow-hidden select-none">
      {/* Top Compact Controls Bar */}
      <div className="h-11 px-3 bg-[#121826] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <Swords className="w-4 h-4 text-amber-400" />
          <span className="font-bold text-[13px] tracking-tight text-white whitespace-nowrap">
            Heroes Fighter
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-[11px] text-slate-400 whitespace-nowrap">
            {p1Spec.name} vs {p2Spec.name}
          </span>
          {gamepadConnected && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-[11px] text-emerald-400 whitespace-nowrap">
                Gamepad Ready
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Game Mode"
            value={mode}
            onChange={(e) => {
              const next = e.target.value as FighterMode;
              setMode(next);
              rebuildMatch(p1Id, p2Id, stageId, next, difficulty);
            }}
            className="h-7 px-2 bg-slate-900 border border-slate-700 rounded text-[11px] text-slate-100 focus:outline-none focus:border-amber-400"
          >
            <option value="vs_ai">Vs CPU</option>
            <option value="vs_p2">2 Players</option>
            <option value="arcade">Arcade Ladder</option>
          </select>

          <select
            aria-label="Arena Stage"
            value={stageId}
            onChange={(e) => {
              const next = e.target.value as FighterStageId;
              setStageId(next);
              rtRef.current.stageId = next;
              fighterAudio.setStage(next);
            }}
            className="h-7 px-2 bg-slate-900 border border-slate-700 rounded text-[11px] text-slate-100 focus:outline-none focus:border-amber-400"
          >
            {FIGHTER_STAGES.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Spider-Man Suit"
            value={spiderSuitId}
            onChange={(e) => handleChangeSuit(e.target.value as SpiderSuitId)}
            className="h-7 px-2 bg-slate-900 border border-slate-700 rounded text-[11px] text-slate-100 focus:outline-none focus:border-red-500"
          >
            {SUIT_OPTIONS.map((sid) => (
              <option key={sid} value={sid}>
                Suit: {SPIDER_SUITS[sid].characterName}
              </option>
            ))}
          </select>

          {mode !== 'vs_p2' && (
            <select
              aria-label="AI Difficulty"
              value={difficulty}
              onChange={(e) => {
                const next = e.target.value as FighterDifficulty;
                setDifficulty(next);
                rtRef.current.difficulty = next;
              }}
              className="h-7 px-2 bg-slate-900 border border-slate-700 rounded text-[11px] text-slate-100 focus:outline-none focus:border-amber-400"
            >
              <option value="easy">Easy</option>
              <option value="normal">Normal</option>
              <option value="hard">Hard</option>
            </select>
          )}

          <button
            onClick={() => setShowJoystick((v) => !v)}
            title="Toggle On-Screen Joystick"
            className={`h-7 px-2.5 rounded text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              showJoystick
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            Joystick
          </button>

          <button
            onClick={() => setShowRoster((v) => !v)}
            className={`h-7 px-2.5 rounded text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              showRoster
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Roster ({FIGHTER_ROSTER.length})
          </button>

          <button
            onClick={() => setMusicOn((v) => !v)}
            title="Toggle Arena Music"
            className={`h-7 w-7 rounded flex items-center justify-center transition-colors ${
              musicOn
                ? 'bg-slate-800 text-amber-400 hover:bg-slate-700'
                : 'bg-slate-900 text-slate-500 hover:bg-slate-800'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setMuted((v) => !v)}
            title="Toggle Sound"
            className="h-7 w-7 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Arena Viewport */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Unobtrusive Street Fighter Combat HUD */}
        {hud.phase !== 'SELECT' && (
          <div className="absolute top-3 left-4 right-4 flex items-start gap-4 pointer-events-none">
            {/* P1 Side */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <FighterPortrait id={hud.p1.id} spiderSuitId={spiderSuitId} size={36} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-white leading-tight truncate">
                      {hud.p1.name}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {[0, 1].map((i) => (
                        <span
                          key={i}
                          className={`w-2.5 h-2.5 rotate-45 border ${
                            hud.p1.roundsWon > i
                              ? 'bg-amber-400 border-amber-200'
                              : 'bg-slate-900/80 border-slate-500'
                          }`}
                        />
                      ))}
                      {hud.p1.comboCount >= 2 && (
                        <span className="ml-2 text-[11px] font-bold text-amber-300 font-mono-tabular">
                          {hud.p1.comboCount} HIT
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-[12px] font-mono-tabular text-slate-200">
                  {hud.p1.hp} / {hud.p1.maxHp}
                </span>
              </div>

              <div className="relative h-4 bg-slate-950/90 border border-slate-600 overflow-hidden -skew-x-12">
                <div
                  className="absolute inset-y-0 right-0 bg-amber-300/85 transition-all duration-150"
                  style={{ width: `${(hud.p1.displayHp / hud.p1.maxHp) * 100}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0 bg-gradient-to-l from-emerald-400 via-lime-400 to-amber-500"
                  style={{ width: `${(hud.p1.hp / hud.p1.maxHp) * 100}%` }}
                />
              </div>

              <div className="flex items-center justify-between mt-1.5 gap-2">
                <span className="text-[10px] font-mono-tabular text-slate-300">
                  {hud.p1.superMeter >= 100 ? 'SUPER READY (K)' : `Super ${hud.p1.superMeter}%`}
                </span>
                <div className="w-40 h-2 bg-slate-950/90 border border-slate-700 overflow-hidden -skew-x-12">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.p1.superMeter >= 100
                        ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400'
                        : 'bg-sky-500'
                    }`}
                    style={{ width: `${hud.p1.superMeter}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Center Timer & Round */}
            <div className="flex flex-col items-center shrink-0 w-24 pt-0.5">
              <div className="text-[10px] font-semibold text-amber-300 whitespace-nowrap">
                Round {hud.round}
                {hud.mode === 'arcade' ? ` · ${hud.arcadeIndex + 1}/${hud.arcadeTotal}` : ''}
              </div>
              <div className="text-[36px] leading-none font-extrabold text-white font-mono-tabular drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)]">
                {String(hud.roundTimer).padStart(2, '0')}
              </div>
            </div>

            {/* P2 Side */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[12px] font-mono-tabular text-slate-200">
                  {hud.p2.hp} / {hud.p2.maxHp}
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="text-right min-w-0">
                    <div className="text-[13px] font-bold text-white leading-tight truncate">
                      {hud.p2.name}
                    </div>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      {hud.p2.comboCount >= 2 && (
                        <span className="mr-2 text-[11px] font-bold text-amber-300 font-mono-tabular">
                          {hud.p2.comboCount} HIT
                        </span>
                      )}
                      {[0, 1].map((i) => (
                        <span
                          key={i}
                          className={`w-2.5 h-2.5 rotate-45 border ${
                            hud.p2.roundsWon > i
                              ? 'bg-amber-400 border-amber-200'
                              : 'bg-slate-900/80 border-slate-500'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <FighterPortrait id={hud.p2.id} spiderSuitId={spiderSuitId} size={36} />
                </div>
              </div>

              <div className="relative h-4 bg-slate-950/90 border border-slate-600 overflow-hidden skew-x-12">
                <div
                  className="absolute inset-y-0 left-0 bg-amber-300/85 transition-all duration-150"
                  style={{ width: `${(hud.p2.displayHp / hud.p2.maxHp) * 100}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300"
                  style={{ width: `${(hud.p2.hp / hud.p2.maxHp) * 100}%` }}
                />
              </div>

              <div className="flex items-center justify-between mt-1.5 gap-2">
                <div className="w-40 h-2 bg-slate-950/90 border border-slate-700 overflow-hidden skew-x-12">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.p2.superMeter >= 100
                        ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${hud.p2.superMeter}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-300">
                  {hud.p2.superMeter >= 100 ? 'SUPER READY' : `Super ${hud.p2.superMeter}%`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Automatic Idle Keyboard Controls Hint (appears after 3s idle during FIGHT!) */}
        {playerIdleHint && hud.phase === 'FIGHT' && (
          <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none px-4 z-10">
            <div className="bg-slate-950/88 backdrop-blur-md border border-amber-400/50 rounded-xl px-4 py-3 shadow-2xl max-w-2xl">
              <div className="text-[11px] font-semibold text-amber-300 text-center mb-2">
                Keyboard Controls{gamepadConnected ? ' · Gamepad Connected (Stick / A B X Y)' : ''}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                <KeyCap keys="A / D" label="Move" />
                <KeyCap keys="W" label="Jump" />
                <KeyCap keys="S" label="Crouch" />
                <KeyCap keys="F" label="Light" />
                <KeyCap keys="G" label="Heavy" />
                <KeyCap keys="H" label="Kick" />
                <KeyCap keys="J" label="Special" />
                <KeyCap keys="K" label="Super" />
                <KeyCap keys="Q" label="Guard" />
                <KeyCap keys="Shift" label="Dash" />
              </div>
            </div>
          </div>
        )}

        {/* Interactive On-Screen Virtual Joystick & Arcade Buttons */}
        {showJoystick && hud.phase === 'FIGHT' && !showRoster && (
          <>
            {/* Left draggable thumbstick */}
            <div
              onPointerDown={onJoyDown}
              onPointerMove={onJoyMove}
              onPointerUp={onJoyUp}
              onPointerCancel={onJoyUp}
              className="absolute bottom-2 left-4 w-24 h-24 rounded-full bg-slate-950/55 border border-slate-500/50 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing z-10"
            >
              <div
                className="w-10 h-10 rounded-full bg-slate-200/85 border-2 border-white shadow-lg transition-transform duration-75 pointer-events-none"
                style={{ transform: `translate(${knobOffset.x * 0.85}px, ${knobOffset.y * 0.85}px)` }}
              />
            </div>

            {/* Right tactile arcade action pad */}
            <div className="absolute bottom-2 right-4 grid grid-cols-3 gap-1.5 z-10">
              <button
                onPointerDown={() => triggerP1Action('light')}
                className="w-10 h-10 rounded-full bg-slate-800/85 hover:bg-slate-700 border border-slate-500 text-[10px] font-bold text-white shadow-md"
              >
                L (F)
              </button>
              <button
                onPointerDown={() => triggerP1Action('heavy')}
                className="w-10 h-10 rounded-full bg-slate-800/85 hover:bg-slate-700 border border-slate-500 text-[10px] font-bold text-white shadow-md"
              >
                H (G)
              </button>
              <button
                onPointerDown={() => triggerP1Action('kick')}
                className="w-10 h-10 rounded-full bg-slate-800/85 hover:bg-slate-700 border border-slate-500 text-[10px] font-bold text-white shadow-md"
              >
                K (H)
              </button>
              <button
                onPointerDown={() => triggerP1Action('block')}
                className="w-10 h-10 rounded-full bg-slate-900/85 hover:bg-slate-800 border border-slate-600 text-[10px] font-bold text-slate-200 shadow-md"
              >
                BLK
              </button>
              <button
                onPointerDown={() => triggerP1Action('special')}
                className="w-10 h-10 rounded-full bg-sky-700/90 hover:bg-sky-600 border border-sky-400 text-[10px] font-bold text-white shadow-md"
              >
                SP (J)
              </button>
              <button
                onPointerDown={() => triggerP1Action('super')}
                disabled={hud.p1.superMeter < 100}
                className="w-10 h-10 rounded-full bg-amber-500 hover:bg-amber-400 disabled:bg-slate-900/70 disabled:text-slate-500 disabled:border-slate-700 border border-yellow-200 text-[9px] font-extrabold text-slate-950 shadow-md"
              >
                SUP
              </button>
            </div>
          </>
        )}

        {/* Round / Fight / KO Callout Banner */}
        {(hud.phase === 'INTRO' || hud.phase === 'ROUND_END') && hud.bannerText && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="text-[58px] font-extrabold tracking-tight text-amber-300 drop-shadow-[0_6px_22px_rgba(0,0,0,0.95)]">
              {hud.bannerText}
            </div>
            {hud.bannerSub && (
              <div className="text-[16px] font-medium text-slate-100 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] mt-1">
                {hud.bannerSub}
              </div>
            )}
          </div>
        )}

        {/* Opening Matchup Banner (Spider-Man vs Batman!) */}
        {hud.phase === 'SELECT' && !showRoster && (
          <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 px-4">
            <div className="bg-slate-950/82 backdrop-blur-sm border border-slate-700/80 rounded-xl px-6 py-4 flex flex-col items-center gap-3 max-w-2xl w-full shadow-2xl">
              <div className="flex items-center justify-between w-full gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <FighterPortrait id={p1Id} spiderSuitId={spiderSuitId} size={52} />
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400">Player 1</div>
                    <div className="text-[17px] font-bold text-white truncate">
                      {FIGHTER_MAP[p1Id].name}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {p1Id === 'spiderman' ? SPIDER_SUITS[spiderSuitId].suitName : FIGHTER_MAP[p1Id].title}
                    </div>
                  </div>
                </div>

                <div className="text-[22px] font-extrabold text-amber-400 shrink-0">VS</div>

                <div className="flex items-center gap-3 min-w-0 text-right">
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400">
                      {mode === 'vs_p2' ? 'Player 2' : 'CPU Opponent'}
                    </div>
                    <div className="text-[17px] font-bold text-white truncate">
                      {FIGHTER_MAP[p2Id].name}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {FIGHTER_MAP[p2Id].title}
                    </div>
                  </div>
                  <FighterPortrait id={p2Id} spiderSuitId={spiderSuitId} size={52} />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleStartFight}
                  className="px-6 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-[13px] flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Fight
                </button>
                <button
                  onClick={() => setShowRoster(true)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-[13px] flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Users className="w-4 h-4" />
                  Choose Fighters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Match End Summary Modal */}
        {hud.phase === 'MATCH_END' && !showRoster && (
          <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center px-4">
            <div className="bg-[#0f172a]/95 border border-slate-700 rounded-xl px-7 py-6 max-w-md w-full text-center shadow-2xl">
              <div className="text-[28px] font-extrabold text-amber-300 leading-tight">
                {hud.bannerText}
              </div>
              <div className="text-[13px] text-slate-300 mt-1.5">{hud.bannerSub}</div>
              <div className="text-[12px] text-slate-400 font-mono-tabular mt-3">
                Score: {hud.score.toLocaleString()} · Round {hud.round}
              </div>
              <div className="flex items-center justify-center gap-2.5 mt-5">
                {hud.mode === 'arcade' &&
                  hud.winnerSlot === 0 &&
                  hud.arcadeIndex + 1 < hud.arcadeTotal && (
                    <button
                      onClick={() => {
                        nextArcadeStage(rtRef.current);
                        setStageId(rtRef.current.stageId);
                        setP2Id(rtRef.current.fighters[1].id);
                        setHud(getFighterHudSnapshot(rtRef.current));
                      }}
                      className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[12px] whitespace-nowrap"
                    >
                      Next Opponent
                    </button>
                  )}
                <button
                  onClick={handleStartFight}
                  className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-[12px] flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Rematch
                </button>
                <button
                  onClick={() => setShowRoster(true)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-[12px] whitespace-nowrap"
                >
                  Choose Fighters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full 40-Character Marvel, DC & Street Fighter Roster Drawer */}
        {showRoster && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden z-20">
            <div className="bg-[#111827] border border-slate-700 rounded-xl p-5 max-w-5xl w-full max-h-[90%] flex flex-col shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3 shrink-0">
                <div>
                  <h2 className="text-[18px] font-bold text-white leading-tight">
                    Select Fighters ({FIGHTER_ROSTER.length} Legends)
                  </h2>
                  <p className="text-[12px] text-slate-400 mt-0.5">
                    Marvel, DC & Street Fighter · {p1Spec.name} vs {p2Spec.name}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                  <button
                    onClick={() => setPickTarget('p1')}
                    className={`px-3 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      pickTarget === 'p1'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Pick P1: {FIGHTER_MAP[p1Id].name}
                  </button>
                  <button
                    onClick={() => setPickTarget('p2')}
                    className={`px-3 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      pickTarget === 'p2'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Pick P2: {FIGHTER_MAP[p2Id].name}
                  </button>
                </div>
              </div>

              {/* Universe & Alignment Filter Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-3 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                  {(
                    [
                      ['all', 'All (40)'],
                      ['marvel', 'Marvel (14)'],
                      ['dc', 'DC (14)'],
                      ['streetfighter', 'Street Fighter (12)'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setUniverseFilter(key)}
                      className={`px-3 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                        universeFilter === key
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                  {(
                    [
                      ['all', 'All'],
                      ['hero', 'Heroes'],
                      ['villain', 'Villains'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setAlignmentFilter(key)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                        alignmentFilter === key
                          ? key === 'villain'
                            ? 'bg-rose-600 text-white'
                            : 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Character Grid */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {filteredRoster.map((f) => {
                    const isP1 = f.id === p1Id;
                    const isP2 = f.id === p2Id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => handlePickFighter(f.id)}
                        className={`p-2 rounded-lg border text-left flex items-center gap-2.5 transition-colors ${
                          isP1
                            ? 'bg-sky-950/70 border-sky-400'
                            : isP2
                              ? 'bg-rose-950/70 border-rose-400'
                              : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <FighterPortrait id={f.id} spiderSuitId={spiderSuitId} size={44} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-bold text-white truncate">
                            {f.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {universeLabel(f.universe)} · {f.alignment === 'hero' ? 'Hero' : 'Villain'}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate font-mono-tabular">
                            HP {f.maxHp}
                            {isP1 ? ' · P1' : isP2 ? ' · P2' : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 mt-4 pt-3 border-t border-slate-800 shrink-0">
                <button
                  onClick={() => setShowRoster(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[12px] font-medium"
                >
                  Close
                </button>
                <button
                  onClick={handleStartFight}
                  className="px-6 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[12px] font-bold flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Start Fight
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Bottom Controls Strip */}
      <div className="h-10 px-3 bg-[#121826] border-t border-slate-800 flex items-center justify-between gap-3 shrink-0 overflow-x-auto text-[11px]">
        <div className="text-slate-400 whitespace-nowrap">
          {mode === 'vs_p2'
            ? 'P1: WASD Move · F/G/H/J/K Attacks · P2: Arrows · 1/2/3/4/5 · Gamepad 1 & 2 supported'
            : 'Move: WASD / Arrows / Joystick · F Light · G Heavy · H Kick · J Special · K Super · Q Guard · Shift Dash'}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => triggerP1Action('light')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium whitespace-nowrap"
          >
            Light (F)
          </button>
          <button
            onClick={() => triggerP1Action('heavy')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium whitespace-nowrap"
          >
            Heavy (G)
          </button>
          <button
            onClick={() => triggerP1Action('kick')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium whitespace-nowrap"
          >
            Kick (H)
          </button>
          <button
            onClick={() => triggerP1Action('special')}
            className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white font-medium whitespace-nowrap"
          >
            Special (J)
          </button>
          <button
            onClick={() => triggerP1Action('super')}
            disabled={hud.p1.superMeter < 100}
            className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold whitespace-nowrap"
          >
            Super (K)
          </button>
          <button
            onClick={() => triggerP1Action('block')}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 whitespace-nowrap"
          >
            <Shield className="w-3 h-3" />
            Guard
          </button>
        </div>
      </div>
    </div>
  );
}
