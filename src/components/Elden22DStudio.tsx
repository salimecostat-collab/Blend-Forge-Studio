import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Download,
  Eraser,
  Flame,
  Gamepad2,
  MousePointer2,
  Music,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Square,
  Sword,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { eldenAudio } from '../engine/eldenAudio';
import {
  EldenCanvasMetrics,
  EldenInput,
  EldenRuntimeState,
  createEldenRuntime,
  eldenScreenToGrid,
  renderEldenCanvas,
  stepEldenEngine,
} from '../engine/eldenEngine';
import { exportEldenProjectJSON, exportStandaloneEldenHTML } from '../engine/eldenExporter';
import {
  ELDEN_BUILD_CLASSES,
  ELDEN_REALM_THEMES,
  createEldenPresets,
  makeEldenId,
} from '../engine/eldenPresets';
import {
  EldenBuildClass,
  EldenEditorTool,
  EldenEnemy,
  EldenPlayState,
  EldenProject,
  EldenTile,
} from '../types/elden';

const ELDEN_STORAGE_KEY = 'blendforge_elden22d_v1';

interface HudSnapshot {
  hp: number;
  maxHp: number;
  fp: number;
  maxFp: number;
  stamina: number;
  maxStamina: number;
  flasks: number;
  maxFlasks: number;
  runes: number;
  bossName: string | null;
  bossTitle?: string;
  bossHp: number;
  bossMaxHp: number;
  graceBanner: string | null;
}

function buildHudSnapshot(rt: EldenRuntimeState): HudSnapshot {
  const boss = rt.bossEngagedId
    ? rt.enemies.find((e) => e.id === rt.bossEngagedId && e.alive) ?? null
    : null;
  return {
    hp: Math.round(rt.player.hp),
    maxHp: rt.player.maxHp,
    fp: Math.round(rt.player.fp),
    maxFp: rt.player.maxFp,
    stamina: Math.round(rt.player.stamina),
    maxStamina: rt.player.maxStamina,
    flasks: rt.player.flasks,
    maxFlasks: rt.player.maxFlasks,
    runes: rt.player.runes,
    bossName: boss ? boss.name : null,
    bossTitle: boss?.title,
    bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
    bossMaxHp: boss ? boss.maxHp : 1,
    graceBanner: rt.graceBannerTimer > 0 ? rt.graceBannerText : null,
  };
}

export function Elden22DStudio() {
  const presets = useMemo(() => createEldenPresets(), []);

  const [project, setProject] = useState<EldenProject>(() => {
    try {
      const saved = localStorage.getItem(ELDEN_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as EldenProject;
        if (parsed && Array.isArray(parsed.tiles) && Array.isArray(parsed.enemies)) {
          return parsed;
        }
      }
    } catch {
      // ignore invalid storage
    }
    return presets[0];
  });

  const [undoStack, setUndoStack] = useState<EldenProject[]>([]);
  const [redoStack, setRedoStack] = useState<EldenProject[]>([]);
  const [playState, setPlayState] = useState<EldenPlayState>('TITLE_MENU');
  const [tool, setTool] = useState<EldenEditorTool>('select');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverGrid, setHoverGrid] = useState<{ gx: number; gy: number } | null>(null);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [touchPadOpen, setTouchPadOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const metricsRef = useRef<EldenCanvasMetrics | null>(null);
  const runtimeRef = useRef<EldenRuntimeState>(createEldenRuntime(project));

  const keysRef = useRef<Record<string, boolean>>({});
  const queuedRef = useRef({
    roll: false,
    light: false,
    heavy: false,
    guardJust: false,
    flask: false,
    rest: false,
  });
  const touchHeldRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    guard: false,
  });

  const isPaintingRef = useRef<false | 'paint' | 'erase'>(false);
  const lastPaintCellRef = useRef<string | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(runtimeRef.current));

  const projectRef = useRef(project);
  projectRef.current = project;
  const playStateRef = useRef(playState);
  playStateRef.current = playState;
  const hoverRef = useRef(hoverGrid);
  hoverRef.current = hoverGrid;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  useEffect(() => {
    try {
      localStorage.setItem(ELDEN_STORAGE_KEY, JSON.stringify(project));
    } catch {
      // ignore quota errors
    }
  }, [project]);

  useEffect(() => {
    return () => {
      eldenAudio.stopBgm();
    };
  }, []);

  const commitProject = useCallback((updater: (prev: EldenProject) => EldenProject) => {
    setProject((prev) => {
      const next = updater(prev);
      setUndoStack((st) => [...st.slice(-29), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((st) => {
      if (st.length === 0) return st;
      const previous = st[st.length - 1];
      setProject((curr) => {
        setRedoStack((r) => [curr, ...r.slice(0, 29)]);
        return previous;
      });
      return st.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((st) => {
      if (st.length === 0) return st;
      const next = st[0];
      setProject((curr) => {
        setUndoStack((u) => [...u.slice(-29), curr]);
        return next;
      });
      return st.slice(1);
    });
  }, []);

  const resetRuntime = useCallback(
    (preserveRunes = false, keepDeadBosses = false) => {
      const prevRt = runtimeRef.current;
      const fresh = createEldenRuntime(
        projectRef.current,
        preserveRunes ? prevRt.player.runes : 0,
      );
      if (keepDeadBosses && prevRt) {
        const slainBossIds = new Set(
          prevRt.enemies.filter((e) => e.tier === 'boss' && !e.alive).map((e) => e.id),
        );
        fresh.enemies = fresh.enemies.map((e) =>
          slainBossIds.has(e.id) ? { ...e, alive: false } : e,
        );
        fresh.activeSpawn = { ...prevRt.activeSpawn };
        fresh.player.x = prevRt.activeSpawn.x + 0.5;
        fresh.player.y = prevRt.activeSpawn.y + 0.5;
        fresh.litGraceIds = new Set(prevRt.litGraceIds);
        fresh.collectedRuneIds = new Set(prevRt.collectedRuneIds);
        if (prevRt.player.runes > 0) {
          fresh.bloodstain = {
            x: prevRt.player.x,
            y: prevRt.player.y,
            runes: prevRt.player.runes,
          };
          fresh.player.runes = 0;
        }
      }
      runtimeRef.current = fresh;
      setHud(buildHudSnapshot(fresh));
    },
    [],
  );

  // When project edits happen outside active play, keep runtime synced cleanly
  useEffect(() => {
    if (playState !== 'PLAYING') {
      resetRuntime(false, false);
    }
  }, [project, playState, resetRuntime]);

  const startJourney = useCallback(
    (respawnAtGrace = false) => {
      resetRuntime(false, respawnAtGrace);
      setPlayState('PLAYING');
      canvasRef.current?.focus();
    },
    [resetRuntime],
  );

  // Resize canvas crisply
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

  // Keyboard listener for combat & editor Undo/Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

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
          if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
            queuedRef.current.roll = true;
          }
          if (e.code === 'KeyJ') queuedRef.current.light = true;
          if (e.code === 'KeyK') queuedRef.current.heavy = true;
          if (e.code === 'KeyL' || e.code === 'KeyF') queuedRef.current.guardJust = true;
          if (e.code === 'KeyQ') queuedRef.current.flask = true;
          if (e.code === 'KeyE') queuedRef.current.rest = true;
          if (e.code === 'KeyR') {
            resetRuntime(false, false);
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
  }, [handleUndo, handleRedo, resetRuntime]);

  // Main 60 FPS Render & Physics Loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const rt = runtimeRef.current;
      const proj = projectRef.current;
      const ps = playStateRef.current;

      if (ps === 'PLAYING') {
        const k = keysRef.current;
        const th = touchHeldRef.current;
        const input: EldenInput = {
          left: !!(k.ArrowLeft || k.KeyA || th.left),
          right: !!(k.ArrowRight || k.KeyD || th.right),
          up: !!(k.ArrowUp || k.KeyW || th.up),
          down: !!(k.ArrowDown || k.KeyS || th.down),
          rollPressed: queuedRef.current.roll,
          lightAttackPressed: queuedRef.current.light,
          heavyAttackPressed: queuedRef.current.heavy,
          guardHeld: !!(k.KeyL || k.KeyF || th.guard),
          guardJustPressed: queuedRef.current.guardJust,
          flaskPressed: queuedRef.current.flask,
          restPressed: queuedRef.current.rest,
        };
        queuedRef.current = {
          roll: false,
          light: false,
          heavy: false,
          guardJust: false,
          flask: false,
          rest: false,
        };

        const res = stepEldenEngine(proj, rt, input, dt);
        for (const s of res.sfx) eldenAudio.play(s);
        if (res.outcome === 'victory') {
          setPlayState('VICTORY');
          setHud(buildHudSnapshot(rt));
        } else if (res.outcome === 'you_died') {
          setPlayState('YOU_DIED');
          setHud(buildHudSnapshot(rt));
        } else {
          hudTimer += dt;
          if (hudTimer >= 0.08) {
            hudTimer = 0;
            setHud(buildHudSnapshot(rt));
          }
        }
      } else {
        rt.elapsed += dt * 0.65;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          metricsRef.current = renderEldenCanvas(
            ctx,
            proj,
            rt,
            canvas.width,
            canvas.height,
            ps !== 'PLAYING',
            hoverRef.current,
            selectedIdRef.current,
          );
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const eraseAtGrid = useCallback(
    (gx: number, gy: number) => {
      commitProject((prev) => ({
        ...prev,
        tiles: prev.tiles.filter(
          (t) => !(gx >= t.x && gx < t.x + t.w && gy >= t.y && gy < t.y + t.h),
        ),
        graces: prev.graces.filter((g) => g.x !== gx || g.y !== gy),
        torches: prev.torches.filter((tc) => tc.x !== gx || tc.y !== gy),
        runes: prev.runes.filter((r) => r.x !== gx || r.y !== gy),
        enemies: prev.enemies.filter(
          (en) => Math.floor(en.x) !== gx || Math.floor(en.y) !== gy,
        ),
      }));
      eldenAudio.play('place');
    },
    [commitProject],
  );

  const applyToolAtGrid = useCallback(
    (gx: number, gy: number, activeTool: EldenEditorTool) => {
      if (activeTool === 'erase') {
        eraseAtGrid(gx, gy);
        return;
      }

      if (activeTool === 'select') {
        const en = projectRef.current.enemies.find(
          (e) => Math.hypot(e.x - (gx + 0.5), e.y - (gy + 0.5)) < 1.2,
        );
        if (en) {
          setSelectedId(en.id);
          return;
        }
        const tile = [...projectRef.current.tiles]
          .reverse()
          .find((t) => gx >= t.x && gx < t.x + t.w && gy >= t.y && gy < t.y + t.h);
        setSelectedId(tile ? tile.id : null);
        return;
      }

      if (activeTool === 'spawn') {
        commitProject((prev) => ({ ...prev, spawn: { x: gx, y: gy } }));
        eldenAudio.play('place');
        return;
      }

      if (activeTool === 'grace') {
        commitProject((prev) => ({
          ...prev,
          graces: [
            ...prev.graces.filter((g) => g.x !== gx || g.y !== gy),
            { id: makeEldenId('gr'), name: `Site of Grace (${gx},${gy})`, x: gx, y: gy },
          ],
        }));
        eldenAudio.play('grace');
        return;
      }

      if (activeTool === 'torch') {
        commitProject((prev) => ({
          ...prev,
          torches: [
            ...prev.torches.filter((tc) => tc.x !== gx || tc.y !== gy),
            { id: makeEldenId('tc'), x: gx, y: gy, color: '#f59e0b' },
          ],
        }));
        eldenAudio.play('place');
        return;
      }

      if (activeTool === 'rune') {
        commitProject((prev) => ({
          ...prev,
          runes: [
            ...prev.runes.filter((r) => r.x !== gx || r.y !== gy),
            { id: makeEldenId('rn'), x: gx, y: gy, amount: 500 },
          ],
        }));
        eldenAudio.play('place');
        return;
      }

      if (activeTool === 'soldier' || activeTool === 'knight' || activeTool === 'boss') {
        const spec: Record<'soldier' | 'knight' | 'boss', Omit<EldenEnemy, 'id' | 'x' | 'y'>> = {
          soldier: {
            name: 'Godrick Footman',
            tier: 'soldier',
            hp: 85,
            maxHp: 85,
            damage: 18,
            speed: 2.4,
            patrolRange: 2.6,
            color: '#9ca3af',
          },
          knight: {
            name: 'Crucible Sentinel',
            tier: 'knight',
            hp: 175,
            maxHp: 175,
            damage: 28,
            speed: 2.8,
            patrolRange: 3.0,
            color: '#b45309',
          },
          boss: {
            name: 'Maliketh Shadow',
            title: 'Blade of Golden Ash',
            tier: 'boss',
            hp: 480,
            maxHp: 480,
            damage: 36,
            speed: 3.0,
            patrolRange: 4.5,
            color: '#dc2626',
          },
        };
        const chosen = spec[activeTool];
        const newEnemy: EldenEnemy = {
          id: makeEldenId('en'),
          x: gx + 0.5,
          y: gy + 0.5,
          ...chosen,
        };
        commitProject((prev) => ({
          ...prev,
          enemies: [...prev.enemies, newEnemy],
        }));
        setSelectedId(newEnemy.id);
        eldenAudio.play(activeTool === 'boss' ? 'bossRoar' : 'place');
        return;
      }

      // Tile painting (stone, wall, pillar, trap)
      const kind = activeTool;
      const elev = kind === 'wall' ? 3 : kind === 'pillar' ? 2 : 1;
      const newTile: EldenTile = {
        id: makeEldenId('tl'),
        x: gx,
        y: gy,
        w: 1,
        h: 1,
        elevation: elev,
        kind,
      };
      commitProject((prev) => ({
        ...prev,
        tiles: [
          ...prev.tiles.filter((t) => !(t.x === gx && t.y === gy && t.w === 1 && t.h === 1)),
          newTile,
        ],
      }));
      setSelectedId(newTile.id);
      eldenAudio.play('place');
    },
    [commitProject, eraseAtGrid],
  );

  const getGridFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const m = metricsRef.current;
    if (!canvas || !m) return null;
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) * canvas.width) / rect.width;
    const py = ((clientY - rect.top) * canvas.height) / rect.height;
    return eldenScreenToGrid(projectRef.current, m, px, py);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (playState === 'PLAYING') {
      canvasRef.current?.focus();
      if (e.button === 2) {
        queuedRef.current.guardJust = true;
        touchHeldRef.current.guard = true;
      } else {
        queuedRef.current.light = true;
      }
      return;
    }

    const g = getGridFromPointer(e.clientX, e.clientY);
    if (!g) return;
    if (e.button === 2) {
      isPaintingRef.current = 'erase';
      lastPaintCellRef.current = `${g.gx},${g.gy}`;
      eraseAtGrid(g.gx, g.gy);
      return;
    }
    isPaintingRef.current = tool === 'select' ? false : 'paint';
    lastPaintCellRef.current = `${g.gx},${g.gy}`;
    applyToolAtGrid(g.gx, g.gy, tool);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (playState === 'PLAYING') return;
    const g = getGridFromPointer(e.clientX, e.clientY);
    setHoverGrid(g);
    if (!g || !isPaintingRef.current) return;
    const key = `${g.gx},${g.gy}`;
    if (key === lastPaintCellRef.current) return;
    lastPaintCellRef.current = key;
    if (isPaintingRef.current === 'erase') eraseAtGrid(g.gx, g.gy);
    else if (
      tool === 'stone' ||
      tool === 'wall' ||
      tool === 'pillar' ||
      tool === 'trap' ||
      tool === 'erase'
    ) {
      applyToolAtGrid(g.gx, g.gy, tool);
    }
  };

  const handleCanvasPointerUp = () => {
    isPaintingRef.current = false;
    lastPaintCellRef.current = null;
    touchHeldRef.current.guard = false;
  };

  const handleGenerateAIRealm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiStatus(null);
    try {
      const resp = await fetch('/api/ai/elden', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          preferredClass: project.buildClass,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiStatus(data.error || 'Failed to forge realm.');
        return;
      }

      const generated: EldenProject = {
        id: makeEldenId('realm'),
        title: data.title || 'Ashen Stronghold',
        subtitle: data.subtitle || 'Forged by Tarnished Vision',
        cols: 28,
        rows: 14,
        depthTilt:
          typeof data.depthTilt === 'number'
            ? Math.max(0.16, Math.min(0.32, data.depthTilt))
            : 0.22,
        buildClass: data.buildClass || project.buildClass,
        spawn: data.spawn || { x: 2, y: 8 },
        theme: data.theme || project.theme,
        tiles: (data.tiles || []).map((t: Omit<EldenTile, 'id'>) => ({
          ...t,
          id: makeEldenId('tl'),
        })),
        graces: (data.graces || []).map((g: { name: string; x: number; y: number }) => ({
          ...g,
          id: makeEldenId('gr'),
        })),
        torches: (data.torches || []).map((tc: { x: number; y: number; color: string }) => ({
          ...tc,
          id: makeEldenId('tc'),
        })),
        runes: (data.runes || []).map((r: { x: number; y: number; amount: number }) => ({
          ...r,
          id: makeEldenId('rn'),
        })),
        enemies: (data.enemies || []).map((en: Omit<EldenEnemy, 'id' | 'maxHp'>) => ({
          ...en,
          id: makeEldenId('en'),
          maxHp: en.hp,
        })),
      };

      commitProject(() => generated);
      setPlayState('TITLE_MENU');
      setSelectedId(null);
      setAiStatus(`Forged "${generated.title}" with ${generated.enemies.length} foes.`);
      setAiPrompt('');
    } catch {
      setAiStatus('Network error contacting AI Realm Forge.');
    } finally {
      setAiLoading(false);
    }
  };

  const selectedEnemy = project.enemies.find((e) => e.id === selectedId) ?? null;
  const selectedTile = project.tiles.find((t) => t.id === selectedId) ?? null;

  const toolButtons: Array<{
    id: EldenEditorTool;
    label: string;
    icon: React.ReactNode;
    accent?: string;
  }> = [
    { id: 'select', label: 'Select', icon: <MousePointer2 className="w-3.5 h-3.5" /> },
    { id: 'stone', label: 'Stone Slab', icon: <Square className="w-3.5 h-3.5 text-stone-400" /> },
    { id: 'wall', label: 'Gothic Wall', icon: <Square className="w-3.5 h-3.5 text-amber-700" /> },
    { id: 'pillar', label: 'Pillar', icon: <Shield className="w-3.5 h-3.5 text-slate-300" /> },
    { id: 'trap', label: 'Spike Trap', icon: <Skull className="w-3.5 h-3.5 text-red-500" /> },
    { id: 'grace', label: 'Site of Grace', icon: <Sparkles className="w-3.5 h-3.5 text-amber-400" /> },
    { id: 'torch', label: 'Torch Brazier', icon: <Flame className="w-3.5 h-3.5 text-orange-400" /> },
    { id: 'rune', label: 'Golden Rune', icon: <Crown className="w-3.5 h-3.5 text-yellow-300" /> },
    { id: 'soldier', label: 'Footman', icon: <Sword className="w-3.5 h-3.5 text-slate-300" /> },
    { id: 'knight', label: 'Crucible Knight', icon: <Shield className="w-3.5 h-3.5 text-amber-500" /> },
    { id: 'boss', label: 'Demigod Boss', icon: <Crown className="w-3.5 h-3.5 text-red-400" /> },
    { id: 'spawn', label: 'Tarnished Spawn', icon: <Gamepad2 className="w-3.5 h-3.5 text-sky-400" /> },
    { id: 'erase', label: 'Erase', icon: <Eraser className="w-3.5 h-3.5 text-rose-400" /> },
  ];

  const activeClassSpec = ELDEN_BUILD_CLASSES[project.buildClass] ?? ELDEN_BUILD_CLASSES.vagabond;

  return (
    <div className="flex-1 flex flex-col bg-[#121318] text-[#e7e2d4] min-h-0 overflow-hidden select-none">
      {/* Studio Top Bar */}
      <div className="h-11 bg-[#181920] border-b border-[#2b2518] px-3 flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
        {/* Realm Presets & Tarnished Class */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 mr-1">
            Elden 2.2D
          </span>
          {presets.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                commitProject(() => p);
                setPlayState('TITLE_MENU');
                setSelectedId(null);
              }}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                project.title === p.title
                  ? 'bg-amber-600/30 text-amber-200 border border-amber-500/50'
                  : 'bg-[#22242e] text-[#c7c2b6] hover:bg-[#2c2f3c]'
              }`}
            >
              {p.title}
            </button>
          ))}

          <div className="h-4 w-px bg-[#2f3240] mx-1" />

          <select
            value={project.buildClass}
            onChange={(e) => {
              const buildClass = e.target.value as EldenBuildClass;
              commitProject((prev) => ({ ...prev, buildClass }));
            }}
            className="bg-[#20222b] border border-[#3a3527] rounded px-2 py-1 text-[11px] text-amber-100 focus:outline-none"
            title="Tarnished Build Class"
          >
            {Object.values(ELDEN_BUILD_CLASSES).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.weaponName})
              </option>
            ))}
          </select>
        </div>

        {/* AI Realm Generator */}
        <form onSubmit={handleGenerateAIRealm} className="flex items-center gap-1.5 flex-1 max-w-md min-w-[210px]">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="AI Realm Forge (e.g., Cursed ice cathedral with Dragonlord boss)..."
            className="flex-1 bg-[#111217] border border-[#3b3424] rounded px-2.5 py-1 text-[11px] text-[#f4efe4] placeholder:text-[#78716c] focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiPrompt.trim()}
            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-[#14110b] font-semibold text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            {aiLoading ? 'Forging...' : 'AI Forge'}
          </button>
        </form>

        {/* Playback, Audio & Exports */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded bg-[#22242e] hover:bg-[#2e313e] disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded bg-[#22242e] hover:bg-[#2e313e] disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[#2f3240] mx-0.5" />

          {playState === 'PLAYING' ? (
            <button
              onClick={() => setPlayState('PAUSED')}
              className="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-600 text-white font-semibold text-[11px] flex items-center gap-1"
            >
              <Pause className="w-3.5 h-3.5" /> Pause
            </button>
          ) : (
            <button
              onClick={() => startJourney(false)}
              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1"
            >
              <Play className="w-3.5 h-3.5" /> Playtest
            </button>
          )}
          <button
            onClick={() => {
              resetRuntime(false, false);
              setPlayState('PLAYING');
            }}
            title="Restart Encounter (R)"
            className="p-1.5 rounded bg-[#22242e] hover:bg-[#2e313e]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setTouchPadOpen((v) => !v)}
            title="Toggle On-Screen Souls Combat Pad"
            className={`p-1.5 rounded transition-colors ${
              touchPadOpen ? 'bg-amber-600/35 text-amber-200' : 'bg-[#22242e] hover:bg-[#2e313e]'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              if (bgmOn) {
                eldenAudio.stopBgm();
                setBgmOn(false);
              } else {
                eldenAudio.startBgm();
                setBgmOn(true);
              }
            }}
            title="Toggle Dark-Fantasy Synth Drone"
            className={`p-1.5 rounded transition-colors ${
              bgmOn ? 'bg-amber-600/35 text-amber-200' : 'bg-[#22242e] hover:bg-[#2e313e]'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              const next = !muted;
              setMuted(next);
              eldenAudio.setMuted(next);
            }}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="p-1.5 rounded bg-[#22242e] hover:bg-[#2e313e]"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <div className="h-4 w-px bg-[#2f3240] mx-0.5" />

          <button
            onClick={() => exportStandaloneEldenHTML(project)}
            className="px-2.5 py-1 rounded bg-[#b45309] hover:bg-[#d97706] text-white font-semibold text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> HTML5
          </button>
          <button
            onClick={() => exportEldenProjectJSON(project)}
            className="px-2 py-1 rounded bg-[#252834] hover:bg-[#313545] text-[#e5e0d4] text-[11px] whitespace-nowrap"
          >
            JSON
          </button>
        </div>
      </div>

      {aiStatus && (
        <div className="bg-[#1b1914] border-b border-amber-800/40 px-3 py-1 text-[11px] text-amber-200 flex items-center justify-between">
          <span>{aiStatus}</span>
          <button onClick={() => setAiStatus(null)} className="text-amber-400 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main 3-Column Studio Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Palette: 2.2D Level & Encounter Brushes */}
        <aside className="w-48 bg-[#16171d] border-r border-[#2b2518] p-2.5 flex flex-col gap-1.5 overflow-y-auto shrink-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/90 px-1 mb-0.5">
            Realm Brushes
          </div>
          {toolButtons.map((b) => (
            <button
              key={b.id}
              onClick={() => setTool(b.id)}
              className={`w-full px-2.5 py-1.5 rounded text-left text-[11px] flex items-center gap-2 transition-colors ${
                tool === b.id
                  ? 'bg-amber-600/25 text-amber-200 border border-amber-500/50 font-medium'
                  : 'text-[#cac4b6] hover:bg-[#22242e] border border-transparent'
              }`}
            >
              {b.icon}
              <span>{b.label}</span>
            </button>
          ))}

          <div className="mt-auto pt-2 border-t border-[#262834] text-[10px] text-[#8e887a] space-y-1 px-1">
            <div>Left Click / Drag: Paint</div>
            <div>Right Click: Erase Tile</div>
            <div>WASD / Arrows: Move</div>
            <div>Space / Shift: Dodge Roll</div>
            <div>J / K / L: Slash / Ash / Parry</div>
            <div>Q / E: Crimson Flask / Grace</div>
          </div>
        </aside>

        {/* Center: 2.2D Dark Fantasy Canvas + Authentic Souls HUD */}
        <div ref={wrapRef} className="relative flex-1 bg-[#08090d] overflow-hidden">
          <canvas
            ref={canvasRef}
            tabIndex={0}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={() => {
              setHoverGrid(null);
              handleCanvasPointerUp();
            }}
            className="w-full h-full block focus:outline-none cursor-crosshair"
          />

          {/* Top-Left Souls Bars HUD */}
          <div className="absolute top-3 left-3.5 w-60 pointer-events-none flex flex-col gap-1.5">
            {/* Crimson HP */}
            <div className="space-y-0.5">
              <div className="flex justify-between text-[10px] text-[#f4e9cf]/90 font-mono-tabular">
                <span>VIGOR (HP)</span>
                <span>
                  {hud.hp} / {hud.maxHp}
                </span>
              </div>
              <div className="h-2.5 bg-black/80 border border-[#5a4829] rounded-xs overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7f1d1d] to-[#dc2626] transition-all duration-75"
                  style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
                />
              </div>
            </div>

            {/* Cerulean FP */}
            <div className="h-2 bg-black/80 border border-[#2c4364] rounded-xs overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#1e3a8a] to-[#38bdf8] transition-all duration-75"
                style={{ width: `${Math.max(0, (hud.fp / hud.maxFp) * 100)}%` }}
              />
            </div>

            {/* Viridian Stamina */}
            <div className="h-2 bg-black/80 border border-[#234d34] rounded-xs overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#14532d] to-[#22c55e] transition-all duration-75"
                style={{ width: `${Math.max(0, (hud.stamina / hud.maxStamina) * 100)}%` }}
              />
            </div>

            <div className="flex items-center justify-between pt-1 text-[11px] font-medium text-[#ebd8ad]">
              <span>Crimson Flasks: {hud.flasks}/{hud.maxFlasks} (Q)</span>
              <span className="font-mono-tabular text-amber-300">Runes: {hud.runes}</span>
            </div>
          </div>

          {/* Site of Grace Banner */}
          {hud.graceBanner && playState === 'PLAYING' && (
            <div className="absolute top-14 left-1/2 -translate-x-1/2 px-10 py-2.5 bg-black/75 border-y border-amber-500/60 text-amber-300 font-serif tracking-[0.22em] text-lg uppercase pointer-events-none">
              {hud.graceBanner}
            </div>
          )}

          {/* Active Boss Bottom Health Bar */}
          {hud.bossName && playState === 'PLAYING' && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[min(560px,84%)] pointer-events-none">
              <div className="text-[13px] font-serif tracking-wider text-[#f3e6c8] drop-shadow mb-1">
                {hud.bossName}
                {hud.bossTitle ? `, ${hud.bossTitle}` : ''}
              </div>
              <div className="h-3 bg-black/85 border border-[#785e32] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7f1d1d] via-[#dc2626] to-[#ef4444] transition-all duration-75"
                  style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Optional On-Screen Souls Combat Pad */}
          {touchPadOpen && playState === 'PLAYING' && (
            <div className="absolute bottom-4 inset-x-4 flex items-end justify-between pointer-events-none">
              <div className="grid grid-cols-3 gap-1 pointer-events-auto">
                <div />
                <button
                  onPointerDown={() => (touchHeldRef.current.up = true)}
                  onPointerUp={() => (touchHeldRef.current.up = false)}
                  onPointerLeave={() => (touchHeldRef.current.up = false)}
                  className="w-10 h-10 rounded bg-black/70 border border-amber-600/40 text-xs font-bold"
                >
                  W
                </button>
                <div />
                <button
                  onPointerDown={() => (touchHeldRef.current.left = true)}
                  onPointerUp={() => (touchHeldRef.current.left = false)}
                  onPointerLeave={() => (touchHeldRef.current.left = false)}
                  className="w-10 h-10 rounded bg-black/70 border border-amber-600/40 text-xs font-bold"
                >
                  A
                </button>
                <button
                  onPointerDown={() => (touchHeldRef.current.down = true)}
                  onPointerUp={() => (touchHeldRef.current.down = false)}
                  onPointerLeave={() => (touchHeldRef.current.down = false)}
                  className="w-10 h-10 rounded bg-black/70 border border-amber-600/40 text-xs font-bold"
                >
                  S
                </button>
                <button
                  onPointerDown={() => (touchHeldRef.current.right = true)}
                  onPointerUp={() => (touchHeldRef.current.right = false)}
                  onPointerLeave={() => (touchHeldRef.current.right = false)}
                  className="w-10 h-10 rounded bg-black/70 border border-amber-600/40 text-xs font-bold"
                >
                  D
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
                <button
                  onPointerDown={() => (queuedRef.current.light = true)}
                  className="px-3 py-2 rounded bg-black/75 border border-amber-500/50 text-[11px] font-semibold"
                >
                  Slash (J)
                </button>
                <button
                  onPointerDown={() => (queuedRef.current.heavy = true)}
                  className="px-3 py-2 rounded bg-black/75 border border-sky-500/50 text-[11px] font-semibold"
                >
                  Ash (K)
                </button>
                <button
                  onPointerDown={() => (queuedRef.current.roll = true)}
                  className="px-3 py-2 rounded bg-black/75 border border-emerald-500/50 text-[11px] font-semibold"
                >
                  Roll
                </button>
                <button
                  onPointerDown={() => {
                    queuedRef.current.guardJust = true;
                    touchHeldRef.current.guard = true;
                  }}
                  onPointerUp={() => (touchHeldRef.current.guard = false)}
                  onPointerLeave={() => (touchHeldRef.current.guard = false)}
                  className="px-3 py-2 rounded bg-black/75 border border-stone-400/50 text-[11px] font-semibold"
                >
                  Parry (L)
                </button>
                <button
                  onPointerDown={() => (queuedRef.current.flask = true)}
                  className="px-3 py-2 rounded bg-black/75 border border-red-500/50 text-[11px] font-semibold"
                >
                  Flask (Q)
                </button>
                <button
                  onPointerDown={() => (queuedRef.current.rest = true)}
                  className="px-3 py-2 rounded bg-black/75 border border-amber-400/50 text-[11px] font-semibold"
                >
                  Grace (E)
                </button>
              </div>
            </div>
          )}

          {/* Title / Pause / YOU DIED / GREAT ENEMY FELLED Overlays */}
          {playState !== 'PLAYING' && (
            <div className="absolute inset-0 bg-black/68 backdrop-blur-[1px] flex flex-col items-center justify-center p-6 text-center pointer-events-none">
              <div className="max-w-lg bg-[#111218]/92 border border-[#5f4b28] px-8 py-6 rounded shadow-2xl pointer-events-auto">
                {playState === 'YOU_DIED' ? (
                  <>
                    <h2 className="text-4xl font-serif tracking-[0.22em] text-red-500 uppercase mb-2">
                      YOU DIED
                    </h2>
                    <p className="text-xs text-stone-300 mb-5">
                      Your fallen runes remain in a golden bloodstain. Rise again at the last Site of Grace.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => startJourney(true)}
                        className="px-5 py-2 rounded bg-red-900 hover:bg-red-800 border border-red-500/60 text-red-100 text-xs font-semibold uppercase tracking-wider"
                      >
                        Respawn at Grace
                      </button>
                      <button
                        onClick={() => setPlayState('TITLE_MENU')}
                        className="px-4 py-2 rounded bg-[#22242d] hover:bg-[#2d303c] text-xs text-stone-200"
                      >
                        Edit Realm
                      </button>
                    </div>
                  </>
                ) : playState === 'VICTORY' ? (
                  <>
                    <h2 className="text-3xl font-serif tracking-[0.18em] text-amber-300 uppercase mb-2">
                      GREAT ENEMY FELLED
                    </h2>
                    <p className="text-xs text-stone-300 mb-5">
                      Realm conquered · Total Runes held: {hud.runes.toLocaleString()}
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => startJourney(false)}
                        className="px-5 py-2 rounded bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold uppercase tracking-wider"
                      >
                        New Journey
                      </button>
                      <button
                        onClick={() => setPlayState('TITLE_MENU')}
                        className="px-4 py-2 rounded bg-[#22242d] hover:bg-[#2d303c] text-xs text-stone-200"
                      >
                        Return to Editor
                      </button>
                    </div>
                  </>
                ) : playState === 'PAUSED' ? (
                  <>
                    <h2 className="text-2xl font-serif tracking-[0.16em] text-amber-200 uppercase mb-2">
                      JOURNEY PAUSED
                    </h2>
                    <p className="text-xs text-stone-400 mb-5">
                      Edit tiles directly in the realm behind this screen, or resume combat.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => {
                          setPlayState('PLAYING');
                          canvasRef.current?.focus();
                        }}
                        className="px-5 py-2 rounded bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold uppercase tracking-wider"
                      >
                        Resume Combat
                      </button>
                      <button
                        onClick={() => setPlayState('TITLE_MENU')}
                        className="px-4 py-2 rounded bg-[#22242d] hover:bg-[#2d303c] text-xs text-stone-200"
                      >
                        Editor Mode
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-[10px] uppercase tracking-[0.26em] text-amber-400 mb-1">
                      2.2D Dark-Fantasy Action Studio
                    </div>
                    <h2 className="text-3xl font-serif tracking-[0.12em] text-[#f6e7c1] mb-2">
                      {project.title}
                    </h2>
                    <p className="text-xs text-stone-300 mb-4">{project.subtitle}</p>
                    <div className="text-[11px] text-amber-200/80 mb-5">
                      Active Class: {activeClassSpec.name} · Ash of War: {activeClassSpec.ashLabel}
                    </div>
                    <button
                      onClick={() => startJourney(false)}
                      className="px-6 py-2.5 rounded bg-amber-600 hover:bg-amber-500 text-[#120e07] text-xs font-bold uppercase tracking-[0.14em]"
                    >
                      Enter the Lands Between
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Inspector: Realm Settings, Themes, 2.2D Tilt & Entity Inspector */}
        <aside className="w-72 bg-[#16171d] border-l border-[#2b2518] p-3 flex flex-col gap-3 overflow-y-auto shrink-0">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/90 mb-2">
              Realm Configuration
            </div>
            <div className="space-y-2">
              <label className="block">
                <span className="text-[10px] text-[#9e9788]">Realm Title</span>
                <input
                  type="text"
                  value={project.title}
                  onChange={(e) =>
                    commitProject((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="mt-0.5 w-full bg-[#101116] border border-[#2f3240] rounded px-2 py-1 text-[11px]"
                />
              </label>

              <label className="block">
                <span className="text-[10px] text-[#9e9788]">Subtitle / Lore Note</span>
                <input
                  type="text"
                  value={project.subtitle}
                  onChange={(e) =>
                    commitProject((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  className="mt-0.5 w-full bg-[#101116] border border-[#2f3240] rounded px-2 py-1 text-[11px]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-[10px] text-[#9e9788]">
                  <span>2.2D Oblique Camera Tilt</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round(project.depthTilt * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.14}
                  max={0.34}
                  step={0.01}
                  value={project.depthTilt}
                  onChange={(e) =>
                    commitProject((prev) => ({
                      ...prev,
                      depthTilt: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-500 mt-1"
                />
              </label>
            </div>
          </div>

          <div className="border-t border-[#262834] pt-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/90 mb-2">
              Atmosphere &amp; Erdtree Lighting
            </div>
            <div className="grid grid-cols-2 gap-1.5 mb-2">
              {ELDEN_REALM_THEMES.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() =>
                    commitProject((prev) => ({ ...prev, theme: { ...preset.theme } }))
                  }
                  className="px-2 py-1.5 rounded bg-[#1e2029] hover:bg-[#2a2d3a] border border-[#303344] text-[10px] text-left truncate"
                >
                  {preset.name}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="text-[10px] text-[#9e9788]">Particle Ash Weather</span>
              <select
                value={project.theme.ashWeather}
                onChange={(e) =>
                  commitProject((prev) => ({
                    ...prev,
                    theme: {
                      ...prev.theme,
                      ashWeather: e.target.value as EldenProject['theme']['ashWeather'],
                    },
                  }))
                }
                className="mt-0.5 w-full bg-[#101116] border border-[#2f3240] rounded px-2 py-1 text-[11px]"
              >
                <option value="gold_ash">Erdtree Golden Ash</option>
                <option value="scarlet_embers">Caelid Scarlet Embers</option>
                <option value="moon_mist">Liurnia Moonlit Mist</option>
                <option value="none">Clear Twilight</option>
              </select>
            </label>
          </div>

          {/* Selected Enemy / Boss or Tile Inspector */}
          <div className="border-t border-[#262834] pt-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/90 mb-2">
              Encounter Inspector
            </div>
            {selectedEnemy ? (
              <div className="space-y-2 bg-[#111217] border border-[#2d303d] rounded p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                    {selectedEnemy.tier}
                  </span>
                  <button
                    onClick={() => {
                      commitProject((prev) => ({
                        ...prev,
                        enemies: prev.enemies.filter((e) => e.id !== selectedEnemy.id),
                      }));
                      setSelectedId(null);
                    }}
                    className="text-[10px] text-rose-400 hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <label className="block">
                  <span className="text-[10px] text-[#9e9788]">Name</span>
                  <input
                    type="text"
                    value={selectedEnemy.name}
                    onChange={(e) =>
                      commitProject((prev) => ({
                        ...prev,
                        enemies: prev.enemies.map((en) =>
                          en.id === selectedEnemy.id ? { ...en, name: e.target.value } : en,
                        ),
                      }))
                    }
                    className="mt-0.5 w-full bg-[#1a1c24] border border-[#303344] rounded px-2 py-1 text-[11px]"
                  />
                </label>
                {selectedEnemy.tier === 'boss' && (
                  <label className="block">
                    <span className="text-[10px] text-[#9e9788]">Boss Epithet</span>
                    <input
                      type="text"
                      value={selectedEnemy.title || ''}
                      onChange={(e) =>
                        commitProject((prev) => ({
                          ...prev,
                          enemies: prev.enemies.map((en) =>
                            en.id === selectedEnemy.id ? { ...en, title: e.target.value } : en,
                          ),
                        }))
                      }
                      className="mt-0.5 w-full bg-[#1a1c24] border border-[#303344] rounded px-2 py-1 text-[11px]"
                    />
                  </label>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[10px] text-[#9e9788]">Max HP</span>
                    <input
                      type="number"
                      min={20}
                      max={3000}
                      value={selectedEnemy.maxHp}
                      onChange={(e) => {
                        const hp = Math.max(20, Number(e.target.value) || 100);
                        commitProject((prev) => ({
                          ...prev,
                          enemies: prev.enemies.map((en) =>
                            en.id === selectedEnemy.id ? { ...en, hp, maxHp: hp } : en,
                          ),
                        }));
                      }}
                      className="mt-0.5 w-full bg-[#1a1c24] border border-[#303344] rounded px-2 py-1 text-[11px]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-[#9e9788]">Damage</span>
                    <input
                      type="number"
                      min={5}
                      max={150}
                      value={selectedEnemy.damage}
                      onChange={(e) => {
                        const damage = Math.max(5, Number(e.target.value) || 20);
                        commitProject((prev) => ({
                          ...prev,
                          enemies: prev.enemies.map((en) =>
                            en.id === selectedEnemy.id ? { ...en, damage } : en,
                          ),
                        }));
                      }}
                      className="mt-0.5 w-full bg-[#1a1c24] border border-[#303344] rounded px-2 py-1 text-[11px]"
                    />
                  </label>
                </div>
              </div>
            ) : selectedTile ? (
              <div className="space-y-2 bg-[#111217] border border-[#2d303d] rounded p-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="uppercase text-amber-300 font-semibold">{selectedTile.kind}</span>
                  <button
                    onClick={() => {
                      commitProject((prev) => ({
                        ...prev,
                        tiles: prev.tiles.filter((t) => t.id !== selectedTile.id),
                      }));
                      setSelectedId(null);
                    }}
                    className="text-rose-400 hover:underline text-[10px]"
                  >
                    Delete Tile
                  </button>
                </div>
                <label className="block">
                  <div className="flex justify-between text-[10px] text-[#9e9788]">
                    <span>2.2D Wall Elevation</span>
                    <span>{selectedTile.elevation}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={1}
                    value={selectedTile.elevation}
                    onChange={(e) => {
                      const elevation = parseInt(e.target.value, 10);
                      commitProject((prev) => ({
                        ...prev,
                        tiles: prev.tiles.map((t) =>
                          t.id === selectedTile.id ? { ...t, elevation } : t,
                        ),
                      }));
                    }}
                    className="w-full accent-amber-500 mt-1"
                  />
                </label>
              </div>
            ) : (
              <div className="text-[11px] text-[#7c7669]">
                Use the Select tool to click a Boss, Knight, Footman, or Gothic structure to edit stats and elevation.
              </div>
            )}
          </div>

          {/* Combat Roster Summary */}
          <div className="border-t border-[#262834] pt-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/90 mb-1.5">
              Realm Summary
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#c7c0b2]">
              <div className="bg-[#111217] border border-[#262834] rounded px-2 py-1">
                Graces: {project.graces.length}
              </div>
              <div className="bg-[#111217] border border-[#262834] rounded px-2 py-1">
                Foes: {project.enemies.length}
              </div>
              <div className="bg-[#111217] border border-[#262834] rounded px-2 py-1">
                Torches: {project.torches.length}
              </div>
              <div className="bg-[#111217] border border-[#262834] rounded px-2 py-1">
                Runes: {project.runes.length}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
