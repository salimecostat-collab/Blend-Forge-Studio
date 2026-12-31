import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Box,
  Coins,
  Download,
  Eraser,
  Flag,
  FolderOpen,
  Gamepad2,
  Milestone,
  MousePointer,
  Music,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Save,
  Shield,
  Skull,
  Sparkles,
  Square,
  Trees,
  Triangle,
  Undo2,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { gameAudio } from '../engine/gameAudio';
import { exportGameProjectJSON, exportStandaloneHTMLGame } from '../engine/gameExporter';
import { createGamePresets, GAME_THEME_PRESETS, makeGameId } from '../engine/gamePresets';
import {
  CanvasMetrics,
  createRuntimeState,
  GameRuntimeState,
  renderGameCanvas,
  screenToGrid,
  stepGamePhysics,
} from '../engine/gameRenderer';
import {
  GameBlock,
  GameDecorKind,
  GameDimensionMode,
  GameEditorTool,
  GamePlayState,
  GamePowerupKind,
  GameProject,
  GameTileStyle,
  GameWeatherEffect,
} from '../types/game';

const GAME_STORAGE_KEY = 'blendforge_game_studio_v2';

export function Game2DStudio() {
  const presets = useRef<GameProject[]>(createGamePresets());

  const [project, setProject] = useState<GameProject>(() => {
    try {
      const raw = localStorage.getItem(GAME_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GameProject;
        if (parsed && Array.isArray(parsed.blocks)) return parsed;
      }
    } catch {
      // ignore corrupted saved game
    }
    return structuredClone(presets.current[0]);
  });

  const [past, setPast] = useState<GameProject[]>([]);
  const [future, setFuture] = useState<GameProject[]>([]);

  const [playState, setPlayState] = useState<GamePlayState>('TITLE_MENU');
  const [isEditorMode, setIsEditorMode] = useState(true);
  const [activeTool, setActiveTool] = useState<GameEditorTool>('block');
  const [brushElevation, setBrushElevation] = useState(1);
  const [powerupKind, setPowerupKind] = useState<GamePowerupKind>('shield');
  const [decorKind, setDecorKind] = useState<GameDecorKind>('crystal');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | null>(null);
  const [hoverGrid, setHoverGrid] = useState<{ gx: number; gy: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [touchPad, setTouchPad] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [hudStats, setHudStats] = useState({
    hp: 3,
    score: 0,
    coins: 0,
    combo: 0,
    shield: false,
    speedTimer: 0,
    magnetTimer: 0,
    dashReady: true,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const runtimeRef = useRef<GameRuntimeState>(createRuntimeState(project));
  const metricsRef = useRef<CanvasMetrics | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const jumpQueuedRef = useRef(false);
  const dashQueuedRef = useRef(false);
  const isPaintingRef = useRef<false | 'paint' | 'erase'>(false);
  const lastPaintedCellRef = useRef<string | null>(null);

  const commitProject = useCallback(
    (updater: GameProject | ((prev: GameProject) => GameProject)) => {
      setProject((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next === prev) return prev;
        setPast((h) => [...h.slice(-24), structuredClone(prev)]);
        setFuture([]);
        return next;
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setFuture((f) => [...f, structuredClone(project)]);
      setProject(last);
      return prev.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setPast((p) => [...p, structuredClone(project)]);
      setProject(next);
      return prev.slice(0, -1);
    });
  }, [project]);

  // Cleanup BGM on unmount
  useEffect(() => {
    return () => {
      gameAudio.stopBgm();
    };
  }, []);

  // Sync runtime whenever project layout edits happen in editor mode
  useEffect(() => {
    if (isEditorMode) {
      runtimeRef.current = createRuntimeState(project);
      setHudStats({
        hp: 3,
        score: 0,
        coins: 0,
        combo: 0,
        shield: false,
        speedTimer: 0,
        magnetTimer: 0,
        dashReady: true,
      });
    }
  }, [project, isEditorMode]);

  // Autosave game project
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(project));
      } catch {
        // ignore quota errors
      }
    }, 500);
    return () => window.clearTimeout(t);
  }, [project]);

  const startPlaytest = useCallback(() => {
    runtimeRef.current = createRuntimeState(project);
    setHudStats({
      hp: 3,
      score: 0,
      coins: 0,
      combo: 0,
      shield: false,
      speedTimer: 0,
      magnetTimer: 0,
      dashReady: true,
    });
    setIsEditorMode(false);
    setPlayState('PLAYING');
    canvasRef.current?.focus();
  }, [project]);

  const stopToEditor = useCallback(() => {
    setIsEditorMode(true);
    setPlayState('TITLE_MENU');
    runtimeRef.current = createRuntimeState(project);
  }, [project]);

  // Keyboard Listeners (Playtest + Editor Undo/Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (isEditorMode) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          handleRedo();
        }
        return;
      }

      if (playState !== 'PLAYING') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!keysRef.current[e.code]) {
        if (
          e.code === 'Space' ||
          ((e.code === 'KeyW' || e.code === 'ArrowUp') && project.mode !== '25d_isometric')
        ) {
          jumpQueuedRef.current = true;
        }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
          dashQueuedRef.current = true;
        }
      }
      keysRef.current[e.code] = true;
      if (e.code === 'KeyR') {
        startPlaytest();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onGlobalPointerUp = () => {
      isPaintingRef.current = false;
      lastPaintedCellRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onGlobalPointerUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onGlobalPointerUp);
    };
  }, [isEditorMode, playState, project.mode, startPlaytest, handleUndo, handleRedo]);

  // Main Animation & Physics Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const cw = canvas.clientWidth || 800;
        const ch = canvas.clientHeight || 500;
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }

        const rt = runtimeRef.current;
        if (!isEditorMode && playState === 'PLAYING') {
          const stepRes = stepGamePhysics(
            project,
            rt,
            {
              left: Boolean(keysRef.current.ArrowLeft || keysRef.current.KeyA),
              right: Boolean(keysRef.current.ArrowRight || keysRef.current.KeyD),
              up: Boolean(keysRef.current.ArrowUp || keysRef.current.KeyW),
              down: Boolean(keysRef.current.ArrowDown || keysRef.current.KeyS),
              jumpPressed: jumpQueuedRef.current,
              dashPressed: dashQueuedRef.current,
            },
            dt,
          );
          jumpQueuedRef.current = false;
          dashQueuedRef.current = false;

          stepRes.sfx.forEach((s) => gameAudio.play(s));
          setHudStats({
            hp: Math.max(0, rt.player.hp),
            score: rt.score,
            coins: rt.collectedCoinIds.size,
            combo: rt.combo,
            shield: rt.player.shield,
            speedTimer: rt.player.speedTimer,
            magnetTimer: rt.player.magnetTimer,
            dashReady: rt.player.dashCooldown <= 0,
          });

          if (stepRes.outcome === 'victory') setPlayState('VICTORY');
          else if (stepRes.outcome === 'game_over') setPlayState('GAME_OVER');
        } else {
          rt.elapsed += Math.min(0.04, dt);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          metricsRef.current = renderGameCanvas(
            ctx,
            project,
            rt,
            cw,
            ch,
            isEditorMode,
            hoverGrid,
            selectedBlockId,
          );
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [project, isEditorMode, playState, hoverGrid, selectedBlockId]);

  const applyToolAtGrid = (gx: number, gy: number, forceErase = false) => {
    if (!isEditorMode) return;
    const cellKey = `${gx},${gy}`;
    if (lastPaintedCellRef.current === cellKey) return;
    lastPaintedCellRef.current = cellKey;
    gameAudio.play('place');

    if (forceErase || activeTool === 'erase') {
      commitProject((p) => ({
        ...p,
        blocks: p.blocks.filter(
          (b) => !(gx >= b.x && gx < b.x + b.w && gy >= b.y && gy < b.y + b.h),
        ),
        coins: p.coins.filter((c) => !(c.x === gx && c.y === gy)),
        powerups: (p.powerups ?? []).filter((pw) => !(pw.x === gx && pw.y === gy)),
        decors: (p.decors ?? []).filter((d) => !(d.x === gx && d.y === gy)),
        enemies: p.enemies.filter((e) => !(Math.floor(e.x) === gx && Math.floor(e.y) === gy)),
      }));
      return;
    }

    if (activeTool === 'select') {
      const hitEnemy = project.enemies.find(
        (en) => Math.floor(en.x) === gx && Math.floor(en.y) === gy,
      );
      if (hitEnemy) {
        setSelectedEnemyId(hitEnemy.id);
        setSelectedBlockId(null);
        return;
      }
      const hit = project.blocks.find(
        (b) => gx >= b.x && gx < b.x + b.w && gy >= b.y && gy < b.y + b.h,
      );
      setSelectedBlockId(hit?.id ?? null);
      setSelectedEnemyId(null);
      return;
    }

    if (activeTool === 'spawn') {
      commitProject((p) => ({ ...p, spawn: { x: gx, y: gy, elevation: brushElevation } }));
      return;
    }

    if (activeTool === 'goal') {
      commitProject((p) => ({ ...p, goal: { x: gx, y: gy, elevation: brushElevation } }));
      return;
    }

    if (activeTool === 'coin') {
      commitProject((p) => {
        if (p.coins.some((c) => c.x === gx && c.y === gy)) return p;
        return {
          ...p,
          coins: [
            ...p.coins,
            { id: makeGameId('coin'), x: gx, y: gy, elevation: brushElevation, value: 25 },
          ],
        };
      });
      return;
    }

    if (activeTool === 'powerup') {
      commitProject((p) => ({
        ...p,
        powerups: [
          ...(p.powerups ?? []).filter((pw) => !(pw.x === gx && pw.y === gy)),
          { id: makeGameId('pw'), x: gx, y: gy, elevation: brushElevation, kind: powerupKind },
        ],
      }));
      return;
    }

    if (activeTool === 'decor') {
      commitProject((p) => ({
        ...p,
        decors: [
          ...(p.decors ?? []).filter((d) => !(d.x === gx && d.y === gy)),
          {
            id: makeGameId('dec'),
            x: gx,
            y: gy,
            elevation: brushElevation,
            kind: decorKind,
            color: decorKind === 'crystal' ? '#38bdf8' : decorKind === 'lantern' ? '#fbbf24' : '#22c55e',
          },
        ],
      }));
      return;
    }

    if (activeTool === 'enemy') {
      const id = makeGameId('enemy');
      commitProject((p) => ({
        ...p,
        enemies: [
          ...p.enemies,
          {
            id,
            name: `Guard ${p.enemies.length + 1}`,
            x: gx,
            y: gy,
            elevation: brushElevation,
            patrolRange: 2.0,
            speed: 2.0,
            axis: 'x',
            color: '#ef4444',
          },
        ],
      }));
      setSelectedEnemyId(id);
      setSelectedBlockId(null);
      return;
    }

    const kind =
      activeTool === 'pillar'
        ? 'pillar'
        : activeTool === 'moving'
          ? 'moving'
          : activeTool === 'bounce'
            ? 'bounce'
            : activeTool === 'hazard'
              ? 'hazard'
              : activeTool === 'checkpoint'
                ? 'checkpoint'
                : 'solid';

    commitProject((p) => {
      const filtered = p.blocks.filter(
        (b) => !(b.w === 1 && b.h === 1 && b.x === gx && b.y === gy),
      );
      const created: GameBlock = {
        id: makeGameId('blk'),
        x: gx,
        y: gy,
        w: kind === 'moving' ? 2 : 1,
        h: 1,
        elevation: kind === 'pillar' ? Math.max(2, brushElevation) : brushElevation,
        kind,
        ...(kind === 'moving' ? { moveAxis: 'x', moveRange: 2.2, moveSpeed: 1.6 } : {}),
      };
      setSelectedBlockId(created.id);
      setSelectedEnemyId(null);
      return { ...p, blocks: [...filtered, created] };
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isEditorMode || !canvasRef.current || !metricsRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const grid = screenToGrid(project, metricsRef.current, e.clientX - rect.left, e.clientY - rect.top);
    setHoverGrid(grid);
    if (grid && isPaintingRef.current && activeTool !== 'select' && activeTool !== 'enemy') {
      applyToolAtGrid(grid.gx, grid.gy, isPaintingRef.current === 'erase');
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isEditorMode || !canvasRef.current || !metricsRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const grid = screenToGrid(project, metricsRef.current, e.clientX - rect.left, e.clientY - rect.top);
    const isRight = e.button === 2;
    isPaintingRef.current = isRight ? 'erase' : 'paint';
    lastPaintedCellRef.current = null;
    if (grid) applyToolAtGrid(grid.gx, grid.gy, isRight);
  };

  const handleSwitchMode = (nextMode: GameDimensionMode) => {
    commitProject((p) => ({
      ...p,
      mode: nextMode,
      physics: {
        ...p.physics,
        depthScale25D: nextMode === '2d_platformer' ? 0 : nextMode === '25d_isometric' ? 22 : 18,
      },
    }));
  };

  const handleAIGenerateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          preferredMode: project.mode,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'AI game generation failed.');
      }

      const nextGame: GameProject = {
        id: makeGameId('ai_game'),
        title: data.title || 'AI Game World',
        subtitle: data.subtitle || 'Generated 2D/2.5D Adventure',
        mode: data.mode || project.mode,
        cols: Math.max(10, Math.min(36, data.cols || 28)),
        rows: Math.max(10, Math.min(20, data.rows || 14)),
        spawn: data.spawn || { x: 1, y: 10, elevation: 1 },
        goal: data.goal || { x: 10, y: 2, elevation: 1 },
        theme: data.theme || project.theme,
        physics: {
          ...project.physics,
          dashEnabled: true,
          depthScale25D: data.mode === '2d_platformer' ? 0 : data.mode === '25d_isometric' ? 22 : 18,
        },
        blocks: (data.blocks || []).map((b: Omit<GameBlock, 'id'>) => ({
          ...b,
          id: makeGameId('blk'),
        })),
        coins: (data.coins || []).map((c: { x: number; y: number; elevation: number; value: number }) => ({
          ...c,
          id: makeGameId('coin'),
        })),
        powerups: (data.powerups || []).map((pw: { x: number; y: number; elevation: number; kind: GamePowerupKind }) => ({
          ...pw,
          id: makeGameId('pw'),
        })),
        decors: (data.decors || []).map((d: { x: number; y: number; elevation: number; kind: GameDecorKind; color?: string }) => ({
          ...d,
          id: makeGameId('dec'),
        })),
        enemies: (data.enemies || []).map((en: Record<string, unknown>) => ({
          ...en,
          id: makeGameId('enemy'),
        })),
      };

      commitProject(nextGame);
      setIsEditorMode(true);
      setPlayState('TITLE_MENU');
      setSelectedBlockId(null);
      setSelectedEnemyId(null);
      setAiPrompt('');
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate game.');
    } finally {
      setAiLoading(false);
    }
  };

  const selectedBlock = project.blocks.find((b) => b.id === selectedBlockId) ?? null;
  const selectedEnemy = project.enemies.find((e) => e.id === selectedEnemyId) ?? null;

  const tools: Array<{ id: GameEditorTool; label: string; icon: React.ReactNode }> = [
    { id: 'select', label: 'Select / Inspect', icon: <MousePointer className="w-3.5 h-3.5" /> },
    { id: 'block', label: 'Platform Block', icon: <Square className="w-3.5 h-3.5" /> },
    { id: 'pillar', label: '2.5D Pillar', icon: <Box className="w-3.5 h-3.5" /> },
    { id: 'moving', label: 'Moving Platform', icon: <ArrowLeftRight className="w-3.5 h-3.5 text-[#38bdf8]" /> },
    { id: 'bounce', label: 'Jump Pad', icon: <Zap className="w-3.5 h-3.5 text-[#f59e0b]" /> },
    { id: 'hazard', label: 'Spike Hazard', icon: <Triangle className="w-3.5 h-3.5 text-[#ef4444]" /> },
    { id: 'checkpoint', label: 'Checkpoint Flag', icon: <Milestone className="w-3.5 h-3.5 text-[#4ade80]" /> },
    { id: 'coin', label: 'Gem / Coin', icon: <Coins className="w-3.5 h-3.5 text-[#fbbf24]" /> },
    { id: 'powerup', label: 'Power-Up Orb', icon: <Shield className="w-3.5 h-3.5 text-[#c084fc]" /> },
    { id: 'decor', label: 'Glow Prop / Tree', icon: <Trees className="w-3.5 h-3.5 text-[#34d399]" /> },
    { id: 'enemy', label: 'Enemy Patrol', icon: <Skull className="w-3.5 h-3.5 text-[#f87171]" /> },
    { id: 'spawn', label: 'Hero Spawn', icon: <User className="w-3.5 h-3.5 text-[#38bdf8]" /> },
    { id: 'goal', label: 'Goal Portal', icon: <Flag className="w-3.5 h-3.5 text-[#4ade80]" /> },
    { id: 'erase', label: 'Erase Brush', icon: <Eraser className="w-3.5 h-3.5 text-[#9ca3af]" /> },
  ];

  return (
    <div className="flex-1 flex flex-col bg-[#16171a] text-[#e5e7eb] min-h-0 overflow-hidden">
      {/* Top Game Studio Bar */}
      <div className="px-3 py-1.5 bg-[#1e2026] border-b border-[#111111] flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Left: Templates & Dimension Mode */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 pr-2 border-r border-[#333640]">
            <Gamepad2 className="w-4 h-4 text-[#e57324]" />
            <span className="text-[12px] font-semibold text-white whitespace-nowrap">
              2D &amp; 2.5D Game Studio
            </span>
          </div>

          <select
            value=""
            onChange={(e) => {
              const found = presets.current.find((p) => p.id === e.target.value);
              if (found) {
                commitProject(structuredClone(found));
                setIsEditorMode(true);
                setPlayState('TITLE_MENU');
              }
            }}
            className="bg-[#131418] border border-[#343740] rounded px-2 py-1 text-[11px] text-[#e5e7eb] outline-none"
          >
            <option value="" disabled>
              Load Starter Template...
            </option>
            {presets.current.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} (
                {p.mode === '25d_isometric'
                  ? '2.5D Iso'
                  : p.mode === '25d_parallax'
                    ? '2.5D Depth'
                    : '2D'}
                )
              </option>
            ))}
          </select>

          <div className="flex items-center bg-[#131418] border border-[#343740] rounded p-0.5">
            {(
              [
                ['2d_platformer', '2D Arcade'],
                ['25d_parallax', '2.5D Parallax'],
                ['25d_isometric', '2.5D Isometric'],
              ] as [GameDimensionMode, string][]
            ).map(([mId, label]) => (
              <button
                key={mId}
                onClick={() => handleSwitchMode(mId)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors whitespace-nowrap ${
                  project.mode === mId
                    ? 'bg-[#4772b3] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Center: AI Game Level Generator */}
        <form
          onSubmit={handleAIGenerateGame}
          className="flex items-center gap-1.5 flex-1 min-w-[220px] max-w-md"
        >
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="AI Game Generator: describe a 2D/2.5D level, theme & mechanics..."
            className="flex-1 bg-[#121317] border border-[#343740] focus:border-[#4772b3] rounded px-2.5 py-1 text-[11px] text-white outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiPrompt.trim()}
            className="px-2.5 py-1 rounded bg-[#4772b3] hover:bg-[#5784c7] disabled:opacity-50 text-white text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3 text-[#f59e0b]" />
            {aiLoading ? 'Building...' : 'AI Build'}
          </button>
        </form>

        {/* Right: Undo/Redo, Audio, Playtest & Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isEditorMode && (
            <>
              <button
                onClick={handleUndo}
                disabled={past.length === 0}
                title="Undo Level Edit (Ctrl+Z)"
                className="p-1.5 rounded bg-[#262830] hover:bg-[#323540] disabled:opacity-35 text-[#cbd5e1]"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleRedo}
                disabled={future.length === 0}
                title="Redo Level Edit (Ctrl+Y)"
                className="p-1.5 rounded bg-[#262830] hover:bg-[#323540] disabled:opacity-35 text-[#cbd5e1]"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {isEditorMode ? (
            <button
              onClick={startPlaytest}
              className="px-3 py-1 rounded bg-[#22c55e] hover:bg-[#16a34a] text-[#0b130e] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" /> Playtest Game
            </button>
          ) : (
            <>
              <button
                onClick={() => setPlayState((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
                className="px-2.5 py-1 rounded bg-[#f59e0b] text-[#141414] text-[11px] font-semibold flex items-center gap-1"
              >
                {playState === 'PLAYING' ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
                {playState === 'PLAYING' ? 'Pause' : 'Resume'}
              </button>
              <button
                onClick={startPlaytest}
                className="px-2 py-1 rounded bg-[#2d3139] hover:bg-[#3a3f4a] text-[11px] text-white flex items-center gap-1"
                title="Restart Playtest (R)"
              >
                <RotateCcw className="w-3 h-3" /> Restart
              </button>
              <button
                onClick={() => setTouchPad((v) => !v)}
                className={`px-2 py-1 rounded text-[10px] font-medium ${
                  touchPad ? 'bg-[#4772b3] text-white' : 'bg-[#262830] text-[#cbd5e1]'
                }`}
                title="Toggle On-Screen Arcade Controls"
              >
                Arcade Pad
              </button>
              <button
                onClick={stopToEditor}
                className="px-2.5 py-1 rounded bg-[#4772b3] hover:bg-[#5784c7] text-[11px] text-white font-medium"
              >
                Back to Editor
              </button>
            </>
          )}

          <button
            onClick={() => {
              if (bgmOn) {
                gameAudio.stopBgm();
                setBgmOn(false);
              } else {
                if (muted) {
                  gameAudio.setMuted(false);
                  setMuted(false);
                }
                gameAudio.startBgm();
                setBgmOn(true);
              }
            }}
            className={`p-1.5 rounded transition-colors ${
              bgmOn ? 'bg-[#4772b3] text-white' : 'bg-[#262830] hover:bg-[#323540] text-[#cbd5e1]'
            }`}
            title={bgmOn ? 'Stop Synth Soundtrack' : 'Play Procedural Synth Soundtrack'}
          >
            <Music className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              const next = !muted;
              gameAudio.setMuted(next);
              if (next) setBgmOn(false);
              setMuted(next);
            }}
            className="p-1.5 rounded bg-[#262830] hover:bg-[#323540] text-[#cbd5e1]"
            title={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => exportStandaloneHTMLGame(project)}
            className="px-2.5 py-1 rounded bg-[#e57324] hover:bg-[#f08338] text-[#141414] text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
            title="Export Self-Contained Playable HTML5 Game"
          >
            <Download className="w-3.5 h-3.5" /> Export (.html)
          </button>
          <button
            onClick={() => exportGameProjectJSON(project)}
            className="p-1.5 rounded bg-[#262830] hover:bg-[#323540] text-[#cbd5e1]"
            title="Save Game Project (.json)"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 rounded bg-[#262830] hover:bg-[#323540] text-[#cbd5e1]"
            title="Open Game Project (.json)"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {aiError && (
        <div className="px-3 py-1 bg-[#451a1a] border-b border-[#7f1d1d] text-[11px] text-[#fecaca] flex justify-between items-center">
          <span>{aiError}</span>
          <button onClick={() => setAiError(null)} className="underline text-[10px]">
            Dismiss
          </button>
        </div>
      )}

      {/* Main 3-Column Game Production Area */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left: Level Painting & Entity Palette */}
        <aside className="w-52 bg-[#1c1e23] border-r border-[#111111] p-2.5 flex flex-col gap-3 shrink-0 overflow-y-auto">
          <div>
            <div className="text-[11px] font-semibold text-[#f3f4f6] mb-1.5">
              Level Brush &amp; Entities
            </div>
            <div className="space-y-1">
              {tools.map((t) => {
                const active = activeTool === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setActiveTool(t.id);
                      if (!isEditorMode) stopToEditor();
                    }}
                    className={`w-full px-2.5 py-1.5 rounded text-left text-[11px] flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-[#4772b3] text-white font-medium'
                        : 'bg-[#25272e] text-[#cbd5e1] hover:bg-[#30333d]'
                    }`}
                  >
                    {t.icon}
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeTool === 'powerup' && (
            <div className="pt-2 border-t border-[#2d3038] space-y-1">
              <div className="text-[10px] text-[#9ca3af]">Power-Up Type</div>
              <div className="grid grid-cols-3 gap-1">
                {(['shield', 'speed', 'magnet'] as GamePowerupKind[]).map((pk) => (
                  <button
                    key={pk}
                    onClick={() => setPowerupKind(pk)}
                    className={`py-1 rounded text-[10px] capitalize ${
                      powerupKind === pk ? 'bg-[#4772b3] text-white' : 'bg-[#25272e] text-[#cbd5e1]'
                    }`}
                  >
                    {pk}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'decor' && (
            <div className="pt-2 border-t border-[#2d3038] space-y-1">
              <div className="text-[10px] text-[#9ca3af]">Prop Type</div>
              <div className="grid grid-cols-2 gap-1">
                {(['crystal', 'lantern', 'tree', 'column'] as GameDecorKind[]).map((dk) => (
                  <button
                    key={dk}
                    onClick={() => setDecorKind(dk)}
                    className={`py-1 rounded text-[10px] capitalize ${
                      decorKind === dk ? 'bg-[#4772b3] text-white' : 'bg-[#25272e] text-[#cbd5e1]'
                    }`}
                  >
                    {dk}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2.5D Elevation Brush */}
          <div className="pt-2 border-t border-[#2d3038] space-y-1.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#9ca3af]">2.5D Elevation</span>
              <span className="font-mono-tabular text-[#f59e0b]">Level {brushElevation}</span>
            </div>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              value={brushElevation}
              onChange={(e) => setBrushElevation(Number(e.target.value))}
              className="w-full studio-slider"
            />
          </div>

          <div className="pt-2 border-t border-[#2d3038] space-y-1.5">
            <button
              onClick={() => {
                commitProject((p) => ({
                  ...p,
                  blocks: [],
                  coins: [],
                  powerups: [],
                  decors: [],
                  enemies: [],
                }));
                setSelectedBlockId(null);
                setSelectedEnemyId(null);
              }}
              className="w-full py-1.5 rounded bg-[#2d2326] hover:bg-[#4a262c] text-[#fca5a5] text-[11px]"
            >
              Clear Level Canvas
            </button>
          </div>
        </aside>

        {/* Center: Live 2D / 2.5D Interactive Canvas & Playtest HUD */}
        <div className="relative flex-1 min-w-0 min-h-0 bg-[#0d0f14] flex flex-col">
          {/* Unobtrusive Top HUD Bar */}
          <div className="h-8 px-3 bg-[#15171d] border-b border-[#252832] flex items-center justify-between text-[11px] shrink-0">
            <div className="flex items-center gap-2.5 truncate">
              <span className="font-semibold text-white">{project.title}</span>
              <span className="text-[#6b7280]">·</span>
              <span className="text-[#60a5fa]">
                {project.mode === '25d_isometric'
                  ? '2.5D Isometric'
                  : project.mode === '25d_parallax'
                    ? '2.5D Parallax'
                    : '2D Platformer'}
              </span>
              {hudStats.shield && <span className="text-[#38bdf8] font-medium">· Shield</span>}
              {hudStats.speedTimer > 0 && (
                <span className="text-[#f59e0b] font-medium">
                  · Speed {hudStats.speedTimer.toFixed(0)}s
                </span>
              )}
              {hudStats.magnetTimer > 0 && (
                <span className="text-[#c084fc] font-medium">
                  · Magnet {hudStats.magnetTimer.toFixed(0)}s
                </span>
              )}
            </div>
            <div className="flex items-center gap-3.5 font-mono-tabular text-[#cbd5e1] shrink-0">
              <span>HP: {hudStats.hp}/3</span>
              <span>Score: {hudStats.score}</span>
              {hudStats.combo > 1 && <span className="text-[#fde047]">x{hudStats.combo}</span>}
              <span>
                Gems: {hudStats.coins}/{project.coins.length}
              </span>
              {!isEditorMode && (
                <span className={hudStats.dashReady ? 'text-[#4ade80]' : 'text-[#9ca3af]'}>
                  Dash: {hudStats.dashReady ? 'Ready' : 'Charging'}
                </span>
              )}
              <span className="hidden lg:inline text-[#9ca3af]">
                {isEditorMode
                  ? 'Drag to paint · Right-click to erase'
                  : 'WASD / Arrows · Space: Jump · Shift: Dash'}
              </span>
            </div>
          </div>

          {/* Game Canvas */}
          <div className="relative flex-1 min-h-0">
            <canvas
              ref={canvasRef}
              tabIndex={0}
              onContextMenu={(e) => e.preventDefault()}
              onPointerMove={handleCanvasPointerMove}
              onPointerLeave={() => setHoverGrid(null)}
              onPointerDown={handleCanvasPointerDown}
              className="w-full h-full block outline-none cursor-crosshair"
            />

            {/* Optional On-Screen Touch / Mouse Arcade Pad */}
            {!isEditorMode && playState === 'PLAYING' && touchPad && (
              <div className="absolute bottom-4 inset-x-4 flex items-end justify-between pointer-events-none select-none">
                <div className="grid grid-cols-3 gap-1 pointer-events-auto">
                  <div />
                  <button
                    onPointerDown={() => (keysRef.current.ArrowUp = true)}
                    onPointerUp={() => (keysRef.current.ArrowUp = false)}
                    onPointerLeave={() => (keysRef.current.ArrowUp = false)}
                    className="w-10 h-10 rounded bg-black/60 border border-white/20 text-white font-bold"
                  >
                    ▲
                  </button>
                  <div />
                  <button
                    onPointerDown={() => (keysRef.current.ArrowLeft = true)}
                    onPointerUp={() => (keysRef.current.ArrowLeft = false)}
                    onPointerLeave={() => (keysRef.current.ArrowLeft = false)}
                    className="w-10 h-10 rounded bg-black/60 border border-white/20 text-white font-bold"
                  >
                    ◀
                  </button>
                  <button
                    onPointerDown={() => (keysRef.current.ArrowDown = true)}
                    onPointerUp={() => (keysRef.current.ArrowDown = false)}
                    onPointerLeave={() => (keysRef.current.ArrowDown = false)}
                    className="w-10 h-10 rounded bg-black/60 border border-white/20 text-white font-bold"
                  >
                    ▼
                  </button>
                  <button
                    onPointerDown={() => (keysRef.current.ArrowRight = true)}
                    onPointerUp={() => (keysRef.current.ArrowRight = false)}
                    onPointerLeave={() => (keysRef.current.ArrowRight = false)}
                    className="w-10 h-10 rounded bg-black/60 border border-white/20 text-white font-bold"
                  >
                    ▶
                  </button>
                </div>
                <div className="flex items-center gap-2 pointer-events-auto">
                  <button
                    onPointerDown={() => {
                      dashQueuedRef.current = true;
                    }}
                    className="px-4 h-11 rounded bg-[#4772b3]/85 border border-white/20 text-white text-xs font-bold"
                  >
                    DASH
                  </button>
                  <button
                    onPointerDown={() => {
                      jumpQueuedRef.current = true;
                    }}
                    className="px-5 h-11 rounded bg-[#e57324]/90 border border-white/20 text-[#141414] text-xs font-bold"
                  >
                    JUMP
                  </button>
                </div>
              </div>
            )}

            {/* Playtest State Overlays */}
            {!isEditorMode && playState !== 'PLAYING' && (
              <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <h2 className="text-2xl font-bold text-white">
                  {playState === 'VICTORY'
                    ? 'Level Complete!'
                    : playState === 'GAME_OVER'
                      ? 'Game Over'
                      : playState === 'PAUSED'
                        ? 'Game Paused'
                        : project.title}
                </h2>
                <p className="text-[13px] text-[#cbd5e1] font-mono-tabular">
                  Score: {hudStats.score} · Gems Collected: {hudStats.coins}/{project.coins.length}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    onClick={
                      playState === 'PAUSED' ? () => setPlayState('PLAYING') : startPlaytest
                    }
                    className="px-4 py-2 rounded bg-[#e57324] hover:bg-[#f08338] text-[#141414] font-semibold text-[12px]"
                  >
                    {playState === 'PAUSED'
                      ? 'Resume Game'
                      : playState === 'TITLE_MENU'
                        ? 'Start Game'
                        : 'Play Again'}
                  </button>
                  <button
                    onClick={stopToEditor}
                    className="px-4 py-2 rounded bg-[#2d3139] hover:bg-[#3a3f4a] text-white text-[12px]"
                  >
                    Back to Editor
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Graphics Theme Gallery, Physics & Inspector */}
        <aside className="w-72 bg-[#1c1e23] border-l border-[#111111] p-3 flex flex-col gap-3 shrink-0 overflow-y-auto text-[11px]">
          <div className="space-y-2 pb-3 border-b border-[#2d3038]">
            <div className="text-[11px] font-semibold text-white">Game Project Details</div>
            <input
              type="text"
              value={project.title}
              onChange={(e) => setProject((p) => ({ ...p, title: e.target.value }))}
              placeholder="Game Title"
              className="w-full bg-[#131418] border border-[#343740] rounded px-2 py-1 text-[11px] text-white outline-none"
            />
            <input
              type="text"
              value={project.subtitle}
              onChange={(e) => setProject((p) => ({ ...p, subtitle: e.target.value }))}
              placeholder="Subtitle / Genre"
              className="w-full bg-[#131418] border border-[#343740] rounded px-2 py-1 text-[11px] text-[#cbd5e1] outline-none"
            />
          </div>

          {/* 1-Click Art Theme Gallery + Atmosphere */}
          <div className="space-y-2 pb-3 border-b border-[#2d3038]">
            <div className="text-[11px] font-semibold text-white">Art Direction &amp; Weather</div>
            <div className="flex flex-wrap gap-1">
              {GAME_THEME_PRESETS.map((tp) => (
                <button
                  key={tp.id}
                  onClick={() => commitProject((p) => ({ ...p, theme: { ...tp.theme } }))}
                  className="px-2 py-1 rounded bg-[#25272e] hover:bg-[#323642] text-[10px] text-[#e5e7eb] flex items-center gap-1.5"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ background: tp.theme.blockTop }}
                  />
                  {tp.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <label className="text-[10px] text-[#9ca3af]">
                Tile Style
                <select
                  value={project.theme.tileStyle ?? 'temple'}
                  onChange={(e) =>
                    commitProject((p) => ({
                      ...p,
                      theme: { ...p.theme, tileStyle: e.target.value as GameTileStyle },
                    }))
                  }
                  className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-1.5 py-1 text-[10px] text-white"
                >
                  <option value="temple">Temple Masonry</option>
                  <option value="cyber">Cyber Circuits</option>
                  <option value="nature">Nature Moss</option>
                  <option value="volcanic">Volcanic Magma</option>
                </select>
              </label>
              <label className="text-[10px] text-[#9ca3af]">
                Weather FX
                <select
                  value={project.theme.weather ?? 'fireflies'}
                  onChange={(e) =>
                    commitProject((p) => ({
                      ...p,
                      theme: { ...p.theme, weather: e.target.value as GameWeatherEffect },
                    }))
                  }
                  className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-1.5 py-1 text-[10px] text-white"
                >
                  <option value="fireflies">Fireflies</option>
                  <option value="embers">Rising Embers</option>
                  <option value="snow">Snowfall</option>
                  <option value="rain">Neon Rain</option>
                  <option value="none">Clear Sky</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px] text-[#9ca3af]">
              <label className="flex items-center justify-between bg-[#131418] px-2 py-1 rounded">
                <span>Sky Top</span>
                <input
                  type="color"
                  value={project.theme.skyTop}
                  onChange={(e) =>
                    setProject((p) => ({ ...p, theme: { ...p.theme, skyTop: e.target.value } }))
                  }
                  className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between bg-[#131418] px-2 py-1 rounded">
                <span>Sky Low</span>
                <input
                  type="color"
                  value={project.theme.skyBottom}
                  onChange={(e) =>
                    setProject((p) => ({ ...p, theme: { ...p.theme, skyBottom: e.target.value } }))
                  }
                  className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between bg-[#131418] px-2 py-1 rounded">
                <span>Blocks</span>
                <input
                  type="color"
                  value={project.theme.blockTop}
                  onChange={(e) =>
                    setProject((p) => ({ ...p, theme: { ...p.theme, blockTop: e.target.value } }))
                  }
                  className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between bg-[#131418] px-2 py-1 rounded">
                <span>Hero</span>
                <input
                  type="color"
                  value={project.theme.heroColor}
                  onChange={(e) =>
                    setProject((p) => ({ ...p, theme: { ...p.theme, heroColor: e.target.value } }))
                  }
                  className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Physics & Hero Mechanics */}
          <div className="space-y-2 pb-3 border-b border-[#2d3038]">
            <div className="text-[11px] font-semibold text-white">Physics &amp; Hero Mechanics</div>
            <label className="block text-[10px] text-[#9ca3af]">
              Gravity ({project.physics.gravity})
              <input
                type="range"
                min={10}
                max={45}
                step={1}
                value={project.physics.gravity}
                onChange={(e) =>
                  setProject((p) => ({
                    ...p,
                    physics: { ...p.physics, gravity: Number(e.target.value) },
                  }))
                }
                className="w-full studio-slider"
              />
            </label>
            <label className="block text-[10px] text-[#9ca3af]">
              Player Speed ({project.physics.moveSpeed})
              <input
                type="range"
                min={2}
                max={12}
                step={0.2}
                value={project.physics.moveSpeed}
                onChange={(e) =>
                  setProject((p) => ({
                    ...p,
                    physics: { ...p.physics, moveSpeed: Number(e.target.value) },
                  }))
                }
                className="w-full studio-slider"
              />
            </label>
            <label className="block text-[10px] text-[#9ca3af]">
              Jump Power ({project.physics.jumpForce})
              <input
                type="range"
                min={5}
                max={18}
                step={0.2}
                value={project.physics.jumpForce}
                onChange={(e) =>
                  setProject((p) => ({
                    ...p,
                    physics: { ...p.physics, jumpForce: Number(e.target.value) },
                  }))
                }
                className="w-full studio-slider"
              />
            </label>
            {project.mode !== '2d_platformer' && (
              <label className="block text-[10px] text-[#9ca3af]">
                2.5D Extrusion Depth ({project.physics.depthScale25D}px)
                <input
                  type="range"
                  min={6}
                  max={36}
                  step={1}
                  value={project.physics.depthScale25D}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      physics: { ...p.physics, depthScale25D: Number(e.target.value) },
                    }))
                  }
                  className="w-full studio-slider"
                />
              </label>
            )}
            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-1.5 text-[10px] text-[#cbd5e1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.physics.doubleJump}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      physics: { ...p.physics, doubleJump: e.target.checked },
                    }))
                  }
                  className="accent-[#e57324]"
                />
                Double Jump
              </label>
              <label className="flex items-center gap-1.5 text-[10px] text-[#cbd5e1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.physics.dashEnabled !== false}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      physics: { ...p.physics, dashEnabled: e.target.checked },
                    }))
                  }
                  className="accent-[#e57324]"
                />
                Air/Ground Dash
              </label>
            </div>
          </div>

          {/* Selected Block Inspector */}
          {selectedBlock && (
            <div className="space-y-2 pb-2 border-b border-[#2d3038]">
              <div className="text-[11px] font-semibold text-[#f59e0b]">
                Selected Tile ({selectedBlock.kind})
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <label className="text-[#9ca3af]">
                  Width (Tiles)
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={selectedBlock.w}
                    onChange={(e) =>
                      commitProject((p) => ({
                        ...p,
                        blocks: p.blocks.map((b) =>
                          b.id === selectedBlock.id ? { ...b, w: Math.max(1, Number(e.target.value)) } : b,
                        ),
                      }))
                    }
                    className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-2 py-1 text-white"
                  />
                </label>
                <label className="text-[#9ca3af]">
                  Height / Depth
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={selectedBlock.h}
                    onChange={(e) =>
                      commitProject((p) => ({
                        ...p,
                        blocks: p.blocks.map((b) =>
                          b.id === selectedBlock.id ? { ...b, h: Math.max(1, Number(e.target.value)) } : b,
                        ),
                      }))
                    }
                    className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-2 py-1 text-white"
                  />
                </label>
                <label className="text-[#9ca3af] col-span-2">
                  2.5D Elevation ({selectedBlock.elevation})
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={selectedBlock.elevation}
                    onChange={(e) =>
                      commitProject((p) => ({
                        ...p,
                        blocks: p.blocks.map((b) =>
                          b.id === selectedBlock.id
                            ? { ...b, elevation: Number(e.target.value) }
                            : b,
                        ),
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </label>
                {selectedBlock.kind === 'moving' && (
                  <>
                    <label className="text-[#9ca3af]">
                      Move Axis
                      <select
                        value={selectedBlock.moveAxis ?? 'x'}
                        onChange={(e) =>
                          commitProject((p) => ({
                            ...p,
                            blocks: p.blocks.map((b) =>
                              b.id === selectedBlock.id
                                ? { ...b, moveAxis: e.target.value as 'x' | 'y' }
                                : b,
                            ),
                          }))
                        }
                        className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-1.5 py-1 text-white"
                      >
                        <option value="x">Horizontal (X)</option>
                        <option value="y">Vertical (Y/Z)</option>
                      </select>
                    </label>
                    <label className="text-[#9ca3af]">
                      Range ({selectedBlock.moveRange ?? 2.2})
                      <input
                        type="number"
                        min={0.5}
                        max={8}
                        step={0.5}
                        value={selectedBlock.moveRange ?? 2.2}
                        onChange={(e) =>
                          commitProject((p) => ({
                            ...p,
                            blocks: p.blocks.map((b) =>
                              b.id === selectedBlock.id
                                ? { ...b, moveRange: Number(e.target.value) }
                                : b,
                            ),
                          }))
                        }
                        className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-2 py-1 text-white"
                      />
                    </label>
                  </>
                )}
              </div>
              <button
                onClick={() => {
                  commitProject((p) => ({
                    ...p,
                    blocks: p.blocks.filter((b) => b.id !== selectedBlock.id),
                  }));
                  setSelectedBlockId(null);
                }}
                className="w-full py-1 rounded bg-[#7f1d1d] hover:bg-[#991b1b] text-white text-[10px]"
              >
                Delete Selected Tile
              </button>
            </div>
          )}

          {/* Selected Enemy Inspector */}
          {selectedEnemy && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#f87171]">
                Enemy: {selectedEnemy.name}
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <label className="text-[#9ca3af]">
                  Patrol Axis
                  <select
                    value={selectedEnemy.axis}
                    onChange={(e) =>
                      commitProject((p) => ({
                        ...p,
                        enemies: p.enemies.map((en) =>
                          en.id === selectedEnemy.id
                            ? { ...en, axis: e.target.value as 'x' | 'y' }
                            : en,
                        ),
                      }))
                    }
                    className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-1.5 py-1 text-white"
                  >
                    <option value="x">X Axis</option>
                    <option value="y">Y Axis</option>
                  </select>
                </label>
                <label className="text-[#9ca3af]">
                  Speed ({selectedEnemy.speed})
                  <input
                    type="number"
                    min={0.5}
                    max={6}
                    step={0.2}
                    value={selectedEnemy.speed}
                    onChange={(e) =>
                      commitProject((p) => ({
                        ...p,
                        enemies: p.enemies.map((en) =>
                          en.id === selectedEnemy.id
                            ? { ...en, speed: Number(e.target.value) }
                            : en,
                        ),
                      }))
                    }
                    className="w-full mt-0.5 bg-[#131418] border border-[#343740] rounded px-2 py-1 text-white"
                  />
                </label>
                <label className="text-[#9ca3af] col-span-2">
                  Patrol Range ({selectedEnemy.patrolRange})
                  <input
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.5}
                    value={selectedEnemy.patrolRange}
                    onChange={(e) =>
                      commitProject((p) => ({
                        ...p,
                        enemies: p.enemies.map((en) =>
                          en.id === selectedEnemy.id
                            ? { ...en, patrolRange: Number(e.target.value) }
                            : en,
                        ),
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </label>
              </div>
              <button
                onClick={() => {
                  commitProject((p) => ({
                    ...p,
                    enemies: p.enemies.filter((en) => en.id !== selectedEnemy.id),
                  }));
                  setSelectedEnemyId(null);
                }}
                className="w-full py-1 rounded bg-[#7f1d1d] hover:bg-[#991b1b] text-white text-[10px]"
              >
                Delete Enemy
              </button>
            </div>
          )}
        </aside>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) {
            try {
              const parsed = JSON.parse(await f.text()) as GameProject;
              if (Array.isArray(parsed.blocks)) {
                commitProject(parsed);
                setIsEditorMode(true);
              }
            } catch {
              setAiError('Invalid game JSON file.');
            }
          }
          e.target.value = '';
        }}
      />
    </div>
  );
}
