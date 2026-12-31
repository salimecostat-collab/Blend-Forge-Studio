import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Gamepad2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { spiderAudio } from '../engine/spiderAudio';
import {
  SpiderInputState,
  SpiderRuntimeState,
  createSpiderRuntime,
  getSpiderHud,
  renderSpiderCanvas,
  stepSpiderEngine,
} from '../engine/spiderEngine';
import {
  SPIDER_CAMPAIGN_LEVELS,
  SPIDER_SUITS,
  SPIDER_THEMES,
} from '../engine/spiderPresets';
import {
  SpiderDistrictThemeId,
  SpiderGameMode,
  SpiderHudSnapshot,
  SpiderPlayState,
  SpiderSuitId,
} from '../types/spider';

const PROGRESS_STORAGE_KEY = 'blendforge_spider25d_campaign_v2';

interface SavedProgress {
  completedLevels: number[];
  bestScores: Record<string, number>;
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { completedLevels: [], bestScores: {} };
}

export function Spider25DStudio() {
  const [mode, setMode] = useState<SpiderGameMode>('campaign');
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [suitId, setSuitId] = useState<SpiderSuitId>(() => {
    try {
      const saved = localStorage.getItem('blendforge_spider_active_suit_v1') as SpiderSuitId | null;
      if (saved && saved in SPIDER_SUITS) return saved;
    } catch {
      // ignore storage errors
    }
    return 'classic';
  });
  useEffect(() => {
    try {
      localStorage.setItem('blendforge_spider_active_suit_v1', suitId);
    } catch {
      // ignore storage errors
    }
  }, [suitId]);
  const [themeId, setThemeId] = useState<SpiderDistrictThemeId>('sunset');
  const [playState, setPlayState] = useState<SpiderPlayState>('TITLE_MENU');

  const [progress, setProgress] = useState<SavedProgress>(loadSavedProgress);
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [touchPadOpen, setTouchPadOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<SpiderRuntimeState>(
    createSpiderRuntime(suitId, themeId, mode, selectedLevel),
  );

  const keysRef = useRef<Record<string, boolean>>({});
  const queuedRef = useRef({
    swingJust: false,
    zip: false,
    shoot: false,
    strike: false,
    dodge: false,
  });
  const touchHeldRef = useRef({
    left: false,
    right: false,
    up: false,
    swing: false,
    down: false,
  });

  const activeScoreKey = mode === 'campaign' ? `lvl_${selectedLevel}` : mode;
  const [hud, setHud] = useState<HudState>(() =>
    getSpiderHud(runtimeRef.current, progress.bestScores[activeScoreKey] ?? 0),
  );

  const suitRef = useRef(suitId);
  suitRef.current = suitId;
  const themeRef = useRef(themeId);
  themeRef.current = themeId;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const levelRef = useRef(selectedLevel);
  levelRef.current = selectedLevel;
  const playStateRef = useRef(playState);
  playStateRef.current = playState;
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const activeLandmark =
    mode === 'campaign'
      ? (SPIDER_CAMPAIGN_LEVELS[Math.max(0, Math.min(19, selectedLevel - 1))]?.landmarkKind ?? 'empire_state')
      : 'empire_state';

  useEffect(() => {
    spiderAudio.setWorld(activeLandmark);
  }, [activeLandmark]);

  useEffect(() => {
    if (playState === 'PLAYING' && musicOn && !muted) {
      spiderAudio.startMusic(activeLandmark);
    } else if (playState !== 'PLAYING' && playState !== 'PAUSED') {
      spiderAudio.stopMusic();
    }
  }, [playState, musicOn, muted, activeLandmark]);

  useEffect(() => {
    return () => {
      spiderAudio.stopMusic();
    };
  }, []);

  const recordRunResult = useCallback(
    (finalScore: number, gameMode: SpiderGameMode, lvl: number, won: boolean) => {
      const key = gameMode === 'campaign' ? `lvl_${lvl}` : gameMode;
      setProgress((prev) => {
        const nextBest = Math.max(prev.bestScores[key] ?? 0, finalScore);
        const nextCompleted =
          won && gameMode === 'campaign' && !prev.completedLevels.includes(lvl)
            ? [...prev.completedLevels, lvl].sort((a, b) => a - b)
            : prev.completedLevels;
        const updated: SavedProgress = {
          completedLevels: nextCompleted,
          bestScores: { ...prev.bestScores, [key]: nextBest },
        };
        try {
          localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore quota errors
        }
        return updated;
      });
    },
    [],
  );

  const resetAndStart = useCallback(
    (
      nextSuit = suitRef.current,
      nextTheme = themeRef.current,
      nextMode = modeRef.current,
      nextLevel = levelRef.current,
    ) => {
      const fresh = createSpiderRuntime(nextSuit, nextTheme, nextMode, nextLevel);
      runtimeRef.current = fresh;
      const key = nextMode === 'campaign' ? `lvl_${nextLevel}` : nextMode;
      setHud(getSpiderHud(fresh, progressRef.current.bestScores[key] ?? 0));
      setPlayState('PLAYING');
      canvasRef.current?.focus();
    },
    [],
  );

  // Keep menu preview synchronized when switching suit/level/theme
  useEffect(() => {
    if (playState === 'TITLE_MENU') {
      const fresh = createSpiderRuntime(suitId, themeId, mode, selectedLevel);
      runtimeRef.current = fresh;
      const key = mode === 'campaign' ? `lvl_${selectedLevel}` : mode;
      setHud(getSpiderHud(fresh, progress.bestScores[key] ?? 0));
    }
  }, [suitId, themeId, mode, selectedLevel, playState, progress.bestScores]);

  useEffect(() => {
    const syncSize = () => {
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!canvas || !wrap) return;
      const w = Math.max(320, wrap.clientWidth);
      const h = Math.max(240, wrap.clientHeight);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (playStateRef.current === 'PLAYING') {
        if (
          e.code === 'Space' ||
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight'
        ) {
          e.preventDefault();
        }
        if (!keysRef.current[e.code]) {
          if (e.code === 'Space') queuedRef.current.swingJust = true;
          if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') queuedRef.current.zip = true;
          if (e.code === 'KeyJ') queuedRef.current.shoot = true;
          if (e.code === 'KeyK') queuedRef.current.strike = true;
          if (e.code === 'KeyQ') queuedRef.current.dodge = true;
          if (e.code === 'KeyR') {
            resetAndStart();
            return;
          }
          if (e.code === 'Escape') {
            setPlayState('PAUSED');
            return;
          }
        }
      }
      keysRef.current[e.code] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [resetAndStart]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const rt = runtimeRef.current;
      const ps = playStateRef.current;
      const activeMode = modeRef.current;
      const activeSuit = suitRef.current;
      const activeTheme = themeRef.current;
      const activeLvl = levelRef.current;
      const scoreKey = activeMode === 'campaign' ? `lvl_${activeLvl}` : activeMode;

      if (ps === 'PLAYING') {
        const k = keysRef.current;
        const th = touchHeldRef.current;
        const input: SpiderInputState = {
          left: !!(k.ArrowLeft || k.KeyA || th.left),
          right: !!(k.ArrowRight || k.KeyD || th.right),
          up: !!(k.ArrowUp || k.KeyW || th.up),
          down: !!(k.ArrowDown || k.KeyS || th.down),
          swingHeld: !!(k.Space || th.swing),
          swingJustPressed: queuedRef.current.swingJust,
          zipPressed: queuedRef.current.zip,
          shootPressed: queuedRef.current.shoot,
          strikePressed: queuedRef.current.strike,
          dodgePressed: queuedRef.current.dodge,
        };
        queuedRef.current = {
          swingJust: false,
          zip: false,
          shoot: false,
          strike: false,
          dodge: false,
        };

        const res = stepSpiderEngine(rt, activeSuit, activeTheme, activeMode, input, dt);
        for (const s of res.sfx) spiderAudio.play(s);

        if (res.outcome === 'victory') {
          const finalScore = Math.round(rt.score);
          recordRunResult(finalScore, activeMode, activeLvl, true);
          setHud(
            getSpiderHud(rt, Math.max(progressRef.current.bestScores[scoreKey] ?? 0, finalScore)),
          );
          setPlayState('VICTORY');
        } else if (res.outcome === 'game_over') {
          const finalScore = Math.round(rt.score);
          recordRunResult(finalScore, activeMode, activeLvl, false);
          setHud(
            getSpiderHud(rt, Math.max(progressRef.current.bestScores[scoreKey] ?? 0, finalScore)),
          );
          setPlayState('GAME_OVER');
        } else {
          hudTimer += dt;
          if (hudTimer >= 0.06) {
            hudTimer = 0;
            setHud(getSpiderHud(rt, progressRef.current.bestScores[scoreKey] ?? 0));
          }
        }
      } else {
        rt.elapsed += dt * 0.6;
        if (ps === 'TITLE_MENU') {
          rt.camX += dt * 26;
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderSpiderCanvas(ctx, rt, activeSuit, activeTheme, canvas.width, canvas.height);
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [recordRunResult]);

  const currentLevelCfg =
    SPIDER_CAMPAIGN_LEVELS[Math.max(0, Math.min(19, selectedLevel - 1))];
  const activeSuitSpec = SPIDER_SUITS[suitId];

  const handleSelectCampaignLevel = (lvlNum: number, autoStart = false) => {
    const cfg = SPIDER_CAMPAIGN_LEVELS[lvlNum - 1];
    setMode('campaign');
    setSelectedLevel(lvlNum);
    setSuitId(cfg.recommendedSuit);
    setThemeId(cfg.themeId);
    if (autoStart) {
      resetAndStart(cfg.recommendedSuit, cfg.themeId, 'campaign', lvlNum);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#090d16] text-slate-100 min-h-0 overflow-hidden select-none">
      {/* Compact Play-Only Top Control Bar */}
      <div className="h-11 bg-[#111624] border-b border-slate-800 px-3 flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-red-400 whitespace-nowrap">
            Spider-Man 2.5D
          </span>

          {/* Mode Segmented Filter */}
          <div className="flex items-center bg-[#0b0f1a] p-0.5 rounded border border-slate-800">
            {(
              [
                ['campaign', '20-Level Story'],
                ['patrol', 'Free Patrol'],
                ['timetrial', '60s Time Trial'],
              ] as const
            ).map(([mId, label]) => (
              <button
                key={mId}
                onClick={() => {
                  setMode(mId);
                  setPlayState('TITLE_MENU');
                }}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === mId
                    ? 'bg-red-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'campaign' ? (
            <select
              value={selectedLevel}
              onChange={(e) => handleSelectCampaignLevel(Number(e.target.value), playState === 'PLAYING')}
              aria-label="Select Level"
              className="bg-[#1b2236] border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none max-w-[240px]"
            >
              {SPIDER_CAMPAIGN_LEVELS.map((l) => (
                <option key={l.level} value={l.level}>
                  {l.title} (×{l.difficultyMultiplier.toFixed(3)})
                </option>
              ))}
            </select>
          ) : (
            <select
              value={themeId}
              onChange={(e) => setThemeId(e.target.value as SpiderDistrictThemeId)}
              aria-label="Select Biome"
              className="bg-[#1b2236] border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none"
            >
              {Object.values(SPIDER_THEMES).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={suitId}
            onChange={(e) => setSuitId(e.target.value as SpiderSuitId)}
            aria-label="Select Hero Suit"
            className="bg-[#1b2236] border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none"
          >
            {Object.values(SPIDER_SUITS).map((s) => (
              <option key={s.id} value={s.id}>
                {s.characterName} · {s.suitName}
              </option>
            ))}
          </select>
        </div>

        {/* Play Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {playState === 'PLAYING' ? (
            <button
              onClick={() => setPlayState('PAUSED')}
              className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Pause className="w-3.5 h-3.5" /> Pause
            </button>
          ) : (
            <button
              onClick={() => resetAndStart()}
              className="px-3 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" /> {mode === 'campaign' ? `Play Level ${selectedLevel}` : 'Start Game'}
            </button>
          )}

          <button
            onClick={() => resetAndStart()}
            title="Restart (R)"
            className="p-1.5 rounded bg-[#1b2236] hover:bg-[#26304d] text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setTouchPadOpen((v) => !v)}
            title="Toggle On-Screen Arcade Controls"
            className={`p-1.5 rounded transition-colors ${
              touchPadOpen ? 'bg-red-600/35 text-red-200' : 'bg-[#1b2236] hover:bg-[#26304d]'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              if (musicOn) {
                spiderAudio.stopMusic();
                setMusicOn(false);
              } else {
                spiderAudio.startMusic(activeLandmark);
                setMusicOn(true);
              }
            }}
            title="Toggle Synth Soundtrack"
            className={`p-1.5 rounded transition-colors ${
              musicOn ? 'bg-red-600/35 text-red-200' : 'bg-[#1b2236] hover:bg-[#26304d]'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              const next = !muted;
              setMuted(next);
              spiderAudio.setMuted(next);
            }}
            title={muted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-1.5 rounded bg-[#1b2236] hover:bg-[#26304d]"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Full-Viewport 2.5D Play Canvas */}
      <div ref={wrapRef} className="relative flex-1 bg-[#05070e] overflow-hidden">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (playState !== 'PLAYING') return;
            canvasRef.current?.focus();
            if (e.button === 2) {
              queuedRef.current.zip = true;
            } else {
              queuedRef.current.swingJust = true;
              touchHeldRef.current.swing = true;
            }
          }}
          onPointerUp={() => {
            touchHeldRef.current.swing = false;
          }}
          onPointerLeave={() => {
            touchHeldRef.current.swing = false;
          }}
          className="w-full h-full block focus:outline-none cursor-crosshair"
        />

        {/* Active Gameplay HUD */}
        <div className="absolute top-3 inset-x-4 flex items-start justify-between pointer-events-none gap-3">
          {/* Left: Health, Speed & Mission Distance */}
          <div className="w-64 space-y-1.5 bg-slate-950/70 backdrop-blur-xs border border-slate-800/90 rounded px-3 py-2">
            <div className="flex justify-between text-[11px] font-medium tabular-nums">
              <span className="text-red-300">{activeSuitSpec.characterName}</span>
              <span className="text-slate-100">
                HP {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="h-2 bg-slate-900 rounded-xs overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-red-700 to-red-500 transition-all duration-75"
                style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-300 tabular-nums pt-0.5">
              <span>{hud.speedMph} MPH</span>
              <span>
                {hud.targetDistanceM > 0
                  ? `${Math.min(hud.distanceM, hud.targetDistanceM)}/${hud.targetDistanceM} m`
                  : `${hud.distanceM} m`}
              </span>
              {mode === 'campaign' ? (
                <span className="text-amber-300">Puzzle: {hud.puzzleProgress}</span>
              ) : (
                <span>Tokens: {hud.tokensCollected}</span>
              )}
            </div>
          </div>

          {/* Center: Mission Objective / Puzzle Guide / Time Trial Clock */}
          <div className="flex flex-col items-center gap-1.5 max-w-md text-center">
            {mode === 'campaign' && playState === 'PLAYING' && hud.puzzleHint && !hud.bossActive && (
              <div className="px-3.5 py-1 rounded bg-slate-950/75 border border-slate-700/80 text-[11px] text-slate-200">
                {hud.puzzleHint}
              </div>
            )}
            {mode === 'timetrial' && playState === 'PLAYING' && (
              <div className="px-4 py-1.5 rounded bg-slate-950/80 border border-amber-500/50 text-amber-300 text-sm font-bold tabular-nums">
                {hud.timeRemaining.toFixed(1)}s
              </div>
            )}
            {hud.callout && playState === 'PLAYING' && (
              <div className="px-5 py-1.5 rounded bg-red-950/90 border border-red-500/60 text-amber-200 text-xs font-bold tracking-wider">
                {hud.callout}
              </div>
            )}
          </div>

          {/* Right: Score, Level Scaling & Best */}
          <div className="bg-slate-950/70 backdrop-blur-xs border border-slate-800/90 rounded px-3 py-2 text-right tabular-nums min-w-[195px]">
            <div className="text-sm font-bold text-white">{hud.score.toLocaleString()}</div>
            <div className="text-[10px] text-slate-400">
              {mode === 'campaign'
                ? `${hud.countryLabel} · Lv ${selectedLevel} · ×${currentLevelCfg.difficultyMultiplier.toFixed(3)}`
                : `Best: ${hud.bestScore.toLocaleString()}`}
              {hud.combo > 1 ? ` · ${hud.combo}x Combo` : ''}
            </div>
          </div>
        </div>

        {/* Boss Health Bar */}
        {hud.bossActive && playState === 'PLAYING' && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[min(560px,86%)] pointer-events-none bg-slate-950/85 border border-red-500/50 rounded px-4 py-2">
            <div className="flex justify-between text-xs font-semibold text-amber-200 mb-1">
              <span>
                {hud.bossName}
                {hud.bossTitle ? ` · ${hud.bossTitle}` : ''}
              </span>
              <span className="tabular-nums">
                {hud.bossHp} / {hud.bossMaxHp}
              </span>
            </div>
            <div className="h-2.5 bg-slate-900 rounded-xs overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-700 via-orange-500 to-amber-400 transition-all duration-75"
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Controls Footer while Playing */}
        {playState === 'PLAYING' && !touchPadOpen && !hud.bossActive && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded bg-slate-950/65 text-[11px] text-slate-300 whitespace-nowrap pointer-events-none">
            Space / Click: Swing · W: Jump / Web-Climb Wall · Shift: Zip / Zip-Up · S: Dive / Rappel · J: Web Bolt · K: Web Strike · Q: Dodge
          </div>
        )}

        {/* Touch Arcade Controls */}
        {touchPadOpen && playState === 'PLAYING' && (
          <div className="absolute bottom-4 inset-x-4 flex items-end justify-between pointer-events-none">
            <div className="flex gap-1.5 pointer-events-auto">
              <button
                onPointerDown={() => (touchHeldRef.current.left = true)}
                onPointerUp={() => (touchHeldRef.current.left = false)}
                onPointerLeave={() => (touchHeldRef.current.left = false)}
                className="w-12 h-12 rounded bg-slate-950/80 border border-slate-700 text-xs font-bold"
              >
                Left
              </button>
              <button
                onPointerDown={() => (touchHeldRef.current.up = true)}
                onPointerUp={() => (touchHeldRef.current.up = false)}
                onPointerLeave={() => (touchHeldRef.current.up = false)}
                className="w-12 h-12 rounded bg-slate-950/80 border border-emerald-500/60 text-xs font-bold text-emerald-200"
              >
                Climb
              </button>
              <button
                onPointerDown={() => (touchHeldRef.current.down = true)}
                onPointerUp={() => (touchHeldRef.current.down = false)}
                onPointerLeave={() => (touchHeldRef.current.down = false)}
                className="w-12 h-12 rounded bg-slate-950/80 border border-slate-700 text-xs font-bold"
              >
                Dive
              </button>
              <button
                onPointerDown={() => (touchHeldRef.current.right = true)}
                onPointerUp={() => (touchHeldRef.current.right = false)}
                onPointerLeave={() => (touchHeldRef.current.right = false)}
                className="w-12 h-12 rounded bg-slate-950/80 border border-slate-700 text-xs font-bold"
              >
                Right
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
              <button
                onPointerDown={() => {
                  queuedRef.current.swingJust = true;
                  touchHeldRef.current.swing = true;
                }}
                onPointerUp={() => (touchHeldRef.current.swing = false)}
                onPointerLeave={() => (touchHeldRef.current.swing = false)}
                className="px-3 py-2.5 rounded bg-red-600/85 border border-red-400 text-xs font-bold"
              >
                Swing
              </button>
              <button
                onPointerDown={() => (queuedRef.current.zip = true)}
                className="px-3 py-2.5 rounded bg-slate-900/85 border border-sky-500/60 text-xs font-semibold"
              >
                Web-Zip
              </button>
              <button
                onPointerDown={() => (queuedRef.current.dodge = true)}
                className="px-3 py-2.5 rounded bg-slate-900/85 border border-amber-500/60 text-xs font-semibold"
              >
                Dodge
              </button>
              <button
                onPointerDown={() => (queuedRef.current.shoot = true)}
                className="px-3 py-2.5 rounded bg-slate-900/85 border border-slate-600 text-xs font-semibold"
              >
                Bolt (J)
              </button>
              <button
                onPointerDown={() => (queuedRef.current.strike = true)}
                className="px-3 py-2.5 rounded bg-slate-900/85 border border-red-500/60 text-xs font-semibold col-span-2"
              >
                Web-Strike (K)
              </button>
            </div>
          </div>
        )}

        {/* Title / Campaign Selector / Victory / Game Over Overlays */}
        {playState !== 'PLAYING' && (
          <div className="absolute inset-0 bg-slate-950/76 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
            {playState === 'TITLE_MENU' && mode === 'campaign' ? (
              <div className="max-w-5xl w-full bg-[#101523]/95 border border-slate-800 rounded-lg p-6 shadow-2xl my-auto">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
                  <div>
                    <div className="text-xs font-medium text-red-400">
                      Spider-Man 2.5D · 20-Country World Tour (+1.2% Difficulty / Stage)
                    </div>
                    <h1 className="text-2xl font-bold text-white">
                      {currentLevelCfg.title}
                    </h1>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {currentLevelCfg.country} ({currentLevelCfg.city}) · Boss: {currentLevelCfg.bossName} ({currentLevelCfg.bossTitle}) · Scale ×{currentLevelCfg.difficultyMultiplier.toFixed(4)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs tabular-nums">
                      <div className="text-slate-400">Cleared</div>
                      <div className="font-semibold text-white">
                        {progress.completedLevels.length} / 20 Countries
                      </div>
                    </div>
                    <button
                      onClick={() => resetAndStart()}
                      className="px-6 py-2.5 rounded bg-red-600 hover:bg-red-500 text-white text-sm font-semibold whitespace-nowrap shrink-0"
                    >
                      Play Level {selectedLevel}
                    </button>
                  </div>
                </div>

                {/* Selected Mission Brief */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 text-xs bg-slate-900/75 border border-slate-800 rounded p-3">
                  <div>
                    <div className="text-slate-400">Country, Mission &amp; Puzzle</div>
                    <div className="font-medium text-slate-100 mt-0.5">
                      {currentLevelCfg.country} · {currentLevelCfg.missionLabel}
                    </div>
                    <div className="text-amber-300 text-[11px] mt-0.5">
                      {currentLevelCfg.puzzlePropName} — {currentLevelCfg.puzzleHint}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Iconic Boss, Traps &amp; Weapons</div>
                    <div className="font-medium text-slate-100 mt-0.5">
                      {currentLevelCfg.bossName} · {currentLevelCfg.bossTitle}
                    </div>
                    <div className="text-rose-300 text-[11px] mt-0.5">
                      {currentLevelCfg.trapLabel} · {currentLevelCfg.weaponLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Hero, Biome &amp; Distance</div>
                    <div className="font-medium text-slate-100 mt-0.5 tabular-nums">
                      {SPIDER_SUITS[currentLevelCfg.recommendedSuit].characterName} · {currentLevelCfg.lengthMeters.toLocaleString()} m · ×{currentLevelCfg.difficultyMultiplier.toFixed(4)}
                    </div>
                    <div className="text-slate-400 text-[11px] mt-0.5">
                      {SPIDER_THEMES[currentLevelCfg.themeId].name} · {currentLevelCfg.storyBrief}
                    </div>
                  </div>
                </div>

                {/* 20 Distinct Country Level Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[300px] overflow-y-auto pr-1">
                  {SPIDER_CAMPAIGN_LEVELS.map((lvl) => {
                    const isSelected = lvl.level === selectedLevel;
                    const isCleared = progress.completedLevels.includes(lvl.level);
                    const lvlBest = progress.bestScores[`lvl_${lvl.level}`] ?? 0;
                    return (
                      <button
                        key={lvl.level}
                        onClick={() => handleSelectCampaignLevel(lvl.level, false)}
                        onDoubleClick={() => handleSelectCampaignLevel(lvl.level, true)}
                        className={`p-2.5 rounded border text-left transition-colors flex flex-col justify-between gap-1 ${
                          isSelected
                            ? 'bg-red-600/20 border-red-500 text-white'
                            : 'bg-slate-900/75 border-slate-800 hover:border-slate-600 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span className="truncate">{lvl.level}. {lvl.country}</span>
                          {isCleared && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {lvl.city} · {lvl.bossName}
                        </div>
                        <div className="text-[10px] text-rose-300/85 truncate">
                          {lvl.trapLabel}
                        </div>
                        <div className="flex items-center justify-between text-[10px] tabular-nums text-amber-300/90 pt-0.5">
                          <span>{(lvl.lengthMeters / 1000).toFixed(1)} km</span>
                          <span className="text-slate-400">
                            {lvlBest > 0 ? `${lvlBest.toLocaleString()}` : `×${lvl.difficultyMultiplier.toFixed(3)}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="max-w-lg w-full bg-[#111625]/95 border border-slate-700 rounded-lg px-8 py-7 shadow-2xl text-center">
                {playState === 'VICTORY' ? (
                  <>
                    <h2 className="text-3xl font-bold text-amber-400 mb-2">
                      {mode === 'campaign'
                        ? `Level ${selectedLevel} Complete`
                        : 'Run Complete'}
                    </h2>
                    <p className="text-sm text-slate-300 mb-5 tabular-nums">
                      {mode === 'campaign'
                        ? `${currentLevelCfg.bossName} defeated · Score ${hud.score.toLocaleString()}`
                        : `Final distance ${hud.distanceM} m · Score ${hud.score.toLocaleString()}`}
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      {mode === 'campaign' && selectedLevel < 20 && (
                        <button
                          onClick={() => handleSelectCampaignLevel(selectedLevel + 1, true)}
                          className="px-6 py-2.5 rounded bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
                        >
                          Next Level ({selectedLevel + 1})
                        </button>
                      )}
                      <button
                        onClick={() => resetAndStart()}
                        className="px-5 py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold"
                      >
                        Play Again
                      </button>
                      <button
                        onClick={() => setPlayState('TITLE_MENU')}
                        className="px-4 py-2.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-sm"
                      >
                        Levels
                      </button>
                    </div>
                  </>
                ) : playState === 'GAME_OVER' ? (
                  <>
                    <h2 className="text-3xl font-bold text-red-500 mb-2">Suit Critical</h2>
                    <p className="text-sm text-slate-300 mb-5 tabular-nums">
                      Score: {hud.score.toLocaleString()} · Best: {hud.bestScore.toLocaleString()} · Distance: {hud.distanceM} m
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => resetAndStart()}
                        className="px-6 py-2.5 rounded bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
                      >
                        Retry Level
                      </button>
                      <button
                        onClick={() => setPlayState('TITLE_MENU')}
                        className="px-4 py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm"
                      >
                        Mission Select
                      </button>
                    </div>
                  </>
                ) : playState === 'PAUSED' ? (
                  <>
                    <h2 className="text-2xl font-bold text-white mb-2">Game Paused</h2>
                    <p className="text-xs text-slate-400 mb-5">
                      Press Resume to swing back into action.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => {
                          setPlayState('PLAYING');
                          canvasRef.current?.focus();
                        }}
                        className="px-6 py-2.5 rounded bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
                      >
                        Resume
                      </button>
                      <button
                        onClick={() => setPlayState('TITLE_MENU')}
                        className="px-4 py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm"
                      >
                        All 20 Levels
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xs font-medium text-red-400 mb-1">
                      2.5D Web-Swinging Action
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">
                      {mode === 'timetrial' ? 'Skyline Time Trial' : 'Endless City Patrol'}
                    </h1>
                    <p className="text-xs text-slate-300 mb-5 leading-relaxed">
                      {mode === 'timetrial'
                        ? 'Fly through golden rings to extend the clock and beat your personal speed record.'
                        : 'Chain swings across rooftops, dodge sniper beams, and clear sky rings indefinitely.'}
                    </p>
                    <button
                      onClick={() => resetAndStart()}
                      className="px-8 py-2.5 rounded bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
                    >
                      Start Game
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type HudState = SpiderHudSnapshot;
