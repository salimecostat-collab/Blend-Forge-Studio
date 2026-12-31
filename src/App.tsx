import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { AICommandBar } from './components/AICommandBar';
import { CinemaStoryboardPanel } from './components/CinemaStoryboardPanel';
import { Elden22DStudio } from './components/Elden22DStudio';
import { Game2DStudio } from './components/Game2DStudio';
import { OutlinerPanel } from './components/OutlinerPanel';
import { PropertiesPanel } from './components/PropertiesPanel';
import { RenderModal } from './components/RenderModal';
import { ShaderNodeEditor } from './components/ShaderNodeEditor';
import { Spider25DStudio } from './components/Spider25DStudio';
import { Fighter2DStudio } from './components/Fighter2DStudio';
import { Bleach3DStudio } from './components/Bleach3DStudio';
import { Bleach25DStudio } from './components/Bleach25DStudio';
import { SteamExportStudio } from './components/SteamExportStudio';
import { TimelinePanel } from './components/TimelinePanel';
import { TopMenuBar } from './components/TopMenuBar';
import { VideoRenderModal } from './components/VideoRenderModal';
import { CameraViewPreset, Viewport3D, ViewportHandle } from './components/Viewport3D';
import { ViewportOverlay } from './components/ViewportOverlay';
import { VisualPipelineEditor } from './components/VisualPipelineEditor';
import { AIStudioCommandResponse, applyAICommandResponse } from './engine/aiApplier';
import { CHARACTER_POSE_PRESETS } from './engine/characterBuilder';
import {
  applyCinemaLightingPreset,
  createDefaultCinemaShots,
  DEFAULT_CINEMA_SETTINGS,
  getCinemaResolution,
  makeShotId,
} from './engine/cinemaPresets';
import {
  createDefaultPipelineProfiles,
  DEFAULT_POST_PROCESS,
} from './engine/pipelinePresets';
import { renderCinemaSequenceVideo } from './engine/videoRenderer';
import {
  createCameraObject,
  createCharacterRigObject,
  createEmptyObject,
  createLightObject,
  createMeshObject,
  createScenePreset,
  createStarterScene,
  DEFAULT_WORLD_SETTINGS,
  nextId,
} from './engine/defaultScene';
import {
  BlendForgeProjectFile,
  exportBlenderPythonScript,
  exportProjectJSON,
  exportSceneGLB,
  exportSceneOBJ,
  importModelFile,
} from './engine/ioManager';
import {
  AnimationSettings,
  CinemaColorGrade,
  CinemaLightingPreset,
  CinemaSettings,
  CinemaShot,
  CinemaVideoOutput,
  InteractionMode,
  LightKind,
  MeshPrimitiveType,
  PipelinePhase,
  PipelineProfile,
  PipelineStageNode,
  PostProcessSettings,
  PrincipledMaterial,
  PropertiesTab,
  RigPresetType,
  SceneObjectData,
  SceneStats,
  SculptBrushType,
  SculptSettings,
  ShadingMode,
  TransformSpace,
  TransformTool,
  VideoRenderProgress,
  ViewportSettings,
  WorkspaceTab,
  WorldSettings,
} from './types/studio';

const STORAGE_KEY = 'blendforge_studio_autosave_v1';
const PIPELINES_STORAGE_KEY = 'blendforge_studio_pipelines_v1';

interface HistorySnapshot {
  objects: SceneObjectData[];
  world: WorldSettings;
}

export default function App() {
  const viewportRef = useRef<ViewportHandle | null>(null);

  // Initial state load (with localStorage autosave restore)
  const initialData = useMemo(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BlendForgeProjectFile>;
        if (Array.isArray(parsed.objects) && parsed.objects.length > 0 && parsed.world) {
          return { objects: parsed.objects, world: parsed.world };
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return { objects: createStarterScene(), world: DEFAULT_WORLD_SETTINGS };
  }, []);

  const [objects, setObjects] = useState<SceneObjectData[]>(initialData.objects);
  const [worldSettings, setWorldSettings] = useState<WorldSettings>(initialData.world);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialData.objects[1]?.id ?? initialData.objects[0]?.id ?? null,
  );
  const [selectedBone, setSelectedBone] = useState<string | null>('Head');

  const [workspace, setWorkspace] = useState<WorkspaceTab>(() => {
    try {
      const g = new URLSearchParams(window.location.search).get('game') as WorkspaceTab | null;
      if (g && ['Game2D', 'Elden22D', 'Spider25D', 'Fighter2D', 'Bleach3D', 'Bleach25D', 'SteamExport'].includes(g)) {
        return g;
      }
    } catch {
      // ignore invalid URL search
    }
    return 'Layout';
  });
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('object');
  const [transformTool, setTransformTool] = useState<TransformTool>('move');
  const [transformSpace, setTransformSpace] = useState<TransformSpace>('global');
  const [propertiesTab, setPropertiesTab] = useState<PropertiesTab>('object');
  const [bottomDockOpen, setBottomDockOpen] = useState(true);
  const [editSelectionCount, setEditSelectionCount] = useState(0);

  const [viewportSettings, setViewportSettings] = useState<ViewportSettings>({
    shading: 'material',
    showGrid: true,
    showAxes: true,
    showGizmos: true,
    showWireframeOverlay: false,
    showBones: true,
    showStats: true,
    isOrthographic: false,
    snapToGrid: false,
    snapIncrement: 0.25,
  });

  const [sculptSettings, setSculptSettings] = useState<SculptSettings>({
    brush: 'draw',
    radius: 0.45,
    strength: 0.65,
    symmetryX: true,
    invert: false,
  });

  const [animation, setAnimation] = useState<AnimationSettings>({
    currentFrame: 1,
    startFrame: 1,
    endFrame: 120,
    fps: 24,
    isPlaying: false,
    autoKeyframe: false,
  });

  const [stats, setStats] = useState<SceneStats>({
    objects: 0,
    meshes: 0,
    vertices: 0,
    triangles: 0,
  });

  const [renderedImage, setRenderedImage] = useState<string | null>(null);
  const [renderedVideo, setRenderedVideo] = useState<CinemaVideoOutput | null>(null);
  const [videoProgress, setVideoProgress] = useState<VideoRenderProgress>({
    active: false,
    currentFrame: 1,
    totalFrames: 120,
    shotCode: 'SH010',
    percent: 0,
  });
  const videoAbortRef = useRef<AbortController | null>(null);
  const [historyPast, setHistoryPast] = useState<HistorySnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<HistorySnapshot[]>([]);

  // Cinema Production State (Shots, Aspect Gate, Lenses, Storyboard)
  const [cinemaSettings, setCinemaSettings] = useState<CinemaSettings>(DEFAULT_CINEMA_SETTINGS);
  const [cinemaShots, setCinemaShots] = useState<CinemaShot[]>(() => createDefaultCinemaShots());
  const [bottomEditor, setBottomEditor] = useState<'timeline' | 'cinema' | 'shader'>('cinema');

  // AI & Multi-Pipeline Studio State
  const [aiBarOpen, setAiBarOpen] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [pipelineProfiles, setPipelineProfiles] = useState<PipelineProfile[]>(() => {
    try {
      const raw = localStorage.getItem(PIPELINES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PipelineProfile[];
        if (Array.isArray(parsed) && parsed.length > 0 && Array.isArray(parsed[0].nodes)) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted pipeline storage
    }
    return createDefaultPipelineProfiles();
  });
  const [activeProfileId, setActiveProfileId] = useState<string>('prof_pixar_feature');
  const [postProcess, setPostProcess] = useState<PostProcessSettings>(DEFAULT_POST_PROCESS);
  const [selectedPipelineNodeId, setSelectedPipelineNodeId] = useState<string | null>(
    'pipe_ai_concept',
  );
  const [isRunningPipeline, setIsRunningPipeline] = useState(false);

  const activeProfile = useMemo(
    () => pipelineProfiles.find((p) => p.id === activeProfileId) ?? pipelineProfiles[0],
    [pipelineProfiles, activeProfileId],
  );
  const pipelineNodes = activeProfile?.nodes ?? [];

  const setPipelineNodes = useCallback(
    (updater: PipelineStageNode[] | ((prev: PipelineStageNode[]) => PipelineStageNode[])) => {
      setPipelineProfiles((prevProfiles) =>
        prevProfiles.map((prof) => {
          if (prof.id !== (activeProfile?.id ?? activeProfileId)) return prof;
          const nextNodes = typeof updater === 'function' ? updater(prof.nodes) : updater;
          return { ...prof, nodes: nextNodes };
        }),
      );
    },
    [activeProfile?.id, activeProfileId],
  );

  useEffect(() => {
    try {
      localStorage.setItem(PIPELINES_STORAGE_KEY, JSON.stringify(pipelineProfiles));
    } catch {
      // ignore storage quota
    }
  }, [pipelineProfiles]);

  const latestCinemaRef = useRef({
    animation,
    cinemaShots,
    cinemaSettings,
    worldSettings,
    postProcess,
    activeProfileName: activeProfile?.name ?? 'Cinema Pipeline',
    objects,
  });
  latestCinemaRef.current = {
    animation,
    cinemaShots,
    cinemaSettings,
    worldSettings,
    postProcess,
    activeProfileName: activeProfile?.name ?? 'Cinema Pipeline',
    objects,
  };

  useEffect(() => {
    return () => {
      videoAbortRef.current?.abort();
    };
  }, []);

  const selectedObject = useMemo(
    () => objects.find((o) => o.id === selectedId) ?? null,
    [objects, selectedId],
  );

  const activeShot = useMemo(
    () => cinemaShots.find((s) => s.id === cinemaSettings.activeShotId) ?? null,
    [cinemaShots, cinemaSettings.activeShotId],
  );

  // Autosave gently to localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const payload: BlendForgeProjectFile = {
          version: 1,
          app: 'BlendForge Studio',
          savedAt: new Date().toISOString(),
          objects,
          world: worldSettings,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // quota exceeded on large custom sculpted meshes: ignore safely
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [objects, worldSettings]);

  // Animation Playback Loop
  useEffect(() => {
    if (!animation.isPlaying) return;
    const intervalMs = Math.max(16, Math.round(1000 / animation.fps));
    const timer = window.setInterval(() => {
      setAnimation((prev) => {
        const nextFrame =
          prev.currentFrame >= prev.endFrame ? prev.startFrame : prev.currentFrame + 1;
        return { ...prev, currentFrame: nextFrame };
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [animation.isPlaying, animation.fps]);

  // Director Cut Auto-Camera Sequencing during playback
  useEffect(() => {
    if (!animation.isPlaying || !cinemaSettings.directorCutPlayback || cinemaShots.length === 0) {
      return;
    }
    const matching = cinemaShots.find(
      (s) => animation.currentFrame >= s.startFrame && animation.currentFrame <= s.endFrame,
    );
    if (matching && matching.id !== cinemaSettings.activeShotId) {
      setCinemaSettings((c) => ({
        ...c,
        activeShotId: matching.id,
        focalLength: matching.focalLength,
      }));
      viewportRef.current?.setCinemaCamera(
        matching.cameraPosition,
        matching.cameraTarget,
        matching.focalLength,
        false,
      );
    }
  }, [
    animation.isPlaying,
    animation.currentFrame,
    cinemaSettings.directorCutPlayback,
    cinemaSettings.activeShotId,
    cinemaShots,
  ]);

  const pushHistory = useCallback(() => {
    setHistoryPast((prev) => [
      ...prev.slice(-30),
      { objects: structuredClone(objects), world: structuredClone(worldSettings) },
    ]);
    setHistoryFuture([]);
  }, [objects, worldSettings]);

  const handleUndo = useCallback(() => {
    setHistoryPast((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setHistoryFuture((f) => [
        ...f,
        { objects: structuredClone(objects), world: structuredClone(worldSettings) },
      ]);
      setObjects(last.objects);
      setWorldSettings(last.world);
      return prev.slice(0, -1);
    });
  }, [objects, worldSettings]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setHistoryPast((p) => [
        ...p,
        { objects: structuredClone(objects), world: structuredClone(worldSettings) },
      ]);
      setObjects(next.objects);
      setWorldSettings(next.world);
      return prev.slice(0, -1);
    });
  }, [objects, worldSettings]);

  const isEditableMesh = (obj: SceneObjectData | null | undefined): boolean =>
    Boolean(
      obj &&
        obj.kind === 'mesh' &&
        obj.primitive !== 'tree' &&
        obj.primitive !== 'car' &&
        obj.primitive !== 'lamp' &&
        obj.primitive !== 'composite',
    );

  // Workspace switching logic (syncs panel focus & mode like Blender)
  const handleWorkspaceChange = (tab: WorkspaceTab) => {
    setWorkspace(tab);
    if (tab === 'Modeling') {
      if (isEditableMesh(selectedObject)) setInteractionMode('edit');
      setPropertiesTab('modifiers');
      setBottomDockOpen(false);
    } else if (tab === 'Sculpting') {
      if (isEditableMesh(selectedObject)) setInteractionMode('sculpt');
      setPropertiesTab('material');
      setBottomDockOpen(false);
    } else if (tab === 'Shading') {
      setInteractionMode('object');
      setPropertiesTab('material');
      setViewportSettings((v) => ({ ...v, shading: 'material' }));
      setBottomEditor('shader');
      setBottomDockOpen(true);
    } else if (tab === 'Animation') {
      if (selectedObject?.kind === 'rig') setInteractionMode('pose');
      else setInteractionMode('object');
      setBottomEditor('timeline');
      setBottomDockOpen(true);
    } else if (tab === 'Cinema') {
      setInteractionMode('object');
      setPropertiesTab('world');
      setCinemaSettings((c) => ({ ...c, showLetterbox: true }));
      setBottomEditor('cinema');
      setBottomDockOpen(true);
    } else if (tab === 'Pipeline') {
      setInteractionMode('object');
    } else if (tab === 'Game2D' || tab === 'Elden22D' || tab === 'Spider25D' || tab === 'Fighter2D' || tab === 'Bleach3D' || tab === 'Bleach25D' || tab === 'SteamExport') {
      setInteractionMode('object');
      setAnimation((a) => ({ ...a, isPlaying: false }));
    } else {
      setInteractionMode('object');
      setBottomDockOpen(true);
    }
  };

  const handleSelectObject = (id: string | null) => {
    setSelectedId(id);
    const target = objects.find((o) => o.id === id);
    if (!target) {
      setInteractionMode('object');
      return;
    }
    if (interactionMode === 'pose' && target.kind !== 'rig') {
      setInteractionMode('object');
    }
    if ((interactionMode === 'edit' || interactionMode === 'sculpt') && !isEditableMesh(target)) {
      setInteractionMode('object');
    }
  };

  const handleUpdateObject = useCallback(
    (id: string, patch: Partial<SceneObjectData>) => {
      setObjects((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          const updated = { ...o, ...patch };
          if (animation.autoKeyframe && (patch.position || patch.rotation || patch.scale || patch.bonePoses)) {
            const existingIdx = updated.keyframes.findIndex((k) => k.frame === animation.currentFrame);
            const kf = {
              frame: animation.currentFrame,
              position: updated.position,
              rotation: updated.rotation,
              scale: updated.scale,
              bonePoses: updated.bonePoses ? structuredClone(updated.bonePoses) : undefined,
              interpolation: 'smooth' as const,
            };
            if (existingIdx >= 0) {
              const nextKfs = [...updated.keyframes];
              nextKfs[existingIdx] = kf;
              updated.keyframes = nextKfs;
            } else {
              updated.keyframes = [...updated.keyframes, kf];
            }
          }
          return updated;
        }),
      );
    },
    [animation.autoKeyframe, animation.currentFrame],
  );

  const handleUpdateMaterial = useCallback(
    (id: string, patch: Partial<PrincipledMaterial>) => {
      setObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, material: { ...o.material, ...patch } } : o)),
      );
    },
    [],
  );

  const handleCommitTransform = useCallback(
    (
      id: string,
      pos: [number, number, number],
      rot: [number, number, number],
      scale: [number, number, number],
    ) => {
      pushHistory();
      handleUpdateObject(id, { position: pos, rotation: rot, scale });
    },
    [pushHistory, handleUpdateObject],
  );

  const handleCommitBonePose = useCallback(
    (id: string, boneName: string, rx: number, ry: number, rz: number) => {
      pushHistory();
      setObjects((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          return {
            ...o,
            bonePoses: {
              ...(o.bonePoses ?? {}),
              [boneName]: { rx, ry, rz },
            },
          };
        }),
      );
    },
    [pushHistory],
  );

  const handleCommitMeshGeometry = useCallback(
    (id: string, positions: number[], normals: number[]) => {
      pushHistory();
      handleUpdateObject(id, { customPositions: positions, customNormals: normals });
    },
    [pushHistory, handleUpdateObject],
  );

  const handleAddMesh = (primitive: MeshPrimitiveType) => {
    pushHistory();
    const y = primitive === 'plane' ? 0 : primitive === 'tree' || primitive === 'car' || primitive === 'lamp' || primitive === 'archColumn' ? 0 : 0.9;
    const obj = createMeshObject(primitive, undefined, [0, y, 0]);
    setObjects((prev) => [...prev, obj]);
    setSelectedId(obj.id);
    setInteractionMode('object');
  };

  const handleAddRig = (preset: RigPresetType) => {
    pushHistory();
    const obj = createCharacterRigObject(preset, undefined, [0, 0, 0]);
    setObjects((prev) => [...prev, obj]);
    setSelectedId(obj.id);
    setInteractionMode('pose');
    setPropertiesTab('data');
  };

  const handleAddLight = (kind: LightKind) => {
    pushHistory();
    const obj = createLightObject(kind);
    setObjects((prev) => [...prev, obj]);
    setSelectedId(obj.id);
    setPropertiesTab('data');
  };

  const handleAddCamera = () => {
    pushHistory();
    const obj = createCameraObject();
    setObjects((prev) => [...prev, obj]);
    setSelectedId(obj.id);
    setPropertiesTab('data');
  };

  const handleAddEmpty = () => {
    pushHistory();
    const obj = createEmptyObject();
    setObjects((prev) => [...prev, obj]);
    setSelectedId(obj.id);
  };

  const handleDuplicate = useCallback(
    (id?: string) => {
      const targetId = id ?? selectedId;
      if (!targetId) return;
      const src = objects.find((o) => o.id === targetId);
      if (!src) return;
      pushHistory();
      const copy: SceneObjectData = {
        ...structuredClone(src),
        id: nextId(src.kind),
        name: `${src.name}.001`,
        position: [src.position[0] + 0.8, src.position[1], src.position[2]],
      };
      setObjects((prev) => [...prev, copy]);
      setSelectedId(copy.id);
    },
    [selectedId, objects, pushHistory],
  );

  const handleDelete = useCallback(
    (id?: string) => {
      const targetId = id ?? selectedId;
      if (!targetId) return;
      pushHistory();
      setObjects((prev) => prev.filter((o) => o.id !== targetId));
      if (selectedId === targetId) {
        setSelectedId(null);
        setInteractionMode('object');
      }
    },
    [selectedId, pushHistory],
  );

  const handleInsertKeyframe = useCallback(
    (interpolation: 'linear' | 'smooth' | 'step' = 'smooth') => {
      if (!selectedObject) return;
      pushHistory();
      const kf = {
        frame: animation.currentFrame,
        position: [...selectedObject.position] as [number, number, number],
        rotation: [...selectedObject.rotation] as [number, number, number],
        scale: [...selectedObject.scale] as [number, number, number],
        bonePoses: selectedObject.bonePoses
          ? structuredClone(selectedObject.bonePoses)
          : undefined,
        interpolation,
      };
      const existing = selectedObject.keyframes.filter((k) => k.frame !== animation.currentFrame);
      handleUpdateObject(selectedObject.id, {
        keyframes: [...existing, kf].sort((a, b) => a.frame - b.frame),
      });
    },
    [selectedObject, animation.currentFrame, pushHistory, handleUpdateObject],
  );

  const handleDeleteKeyframeAtCurrent = () => {
    if (!selectedObject) return;
    pushHistory();
    handleUpdateObject(selectedObject.id, {
      keyframes: selectedObject.keyframes.filter((k) => k.frame !== animation.currentFrame),
    });
  };

  const handleGenerateTurntableAnimation = () => {
    if (!selectedObject) return;
    pushHistory();
    const pos = selectedObject.position;
    const scl = selectedObject.scale;
    const baseRot = selectedObject.rotation;
    const kfs = [
      {
        frame: animation.startFrame,
        position: pos,
        rotation: [baseRot[0], baseRot[1], baseRot[2]] as [number, number, number],
        scale: scl,
        interpolation: 'linear' as const,
      },
      {
        frame: animation.endFrame,
        position: pos,
        rotation: [baseRot[0], baseRot[1] + 360, baseRot[2]] as [number, number, number],
        scale: scl,
        interpolation: 'linear' as const,
      },
    ];
    handleUpdateObject(selectedObject.id, { keyframes: kfs });
    setAnimation((a) => ({ ...a, isPlaying: true }));
  };

  const handleApplyPosePreset = (presetName: string) => {
    if (!selectedObject || selectedObject.kind !== 'rig') return;
    const preset = CHARACTER_POSE_PRESETS[presetName];
    if (!preset) return;
    pushHistory();
    handleUpdateObject(selectedObject.id, { bonePoses: structuredClone(preset) });
  };

  const handleNewScene = (preset: 'studio' | 'character' | 'automotive' | 'outdoor') => {
    pushHistory();
    const nextObjs = createScenePreset(preset);
    setObjects(nextObjs);
    setWorldSettings(DEFAULT_WORLD_SETTINGS);
    setSelectedId(nextObjs[1]?.id ?? nextObjs[0]?.id ?? null);
    setInteractionMode('object');
    setAnimation((a) => ({ ...a, currentFrame: 1, isPlaying: false }));
  };

  const handleLoadProjectFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BlendForgeProjectFile;
      if (Array.isArray(parsed.objects)) {
        pushHistory();
        setObjects(parsed.objects);
        if (parsed.world) setWorldSettings(parsed.world);
        setSelectedId(parsed.objects[0]?.id ?? null);
      }
    } catch (err) {
      console.error('Failed to open project file:', err);
    }
  };

  const handleImportModelFile = async (file: File) => {
    try {
      const imported = await importModelFile(file);
      if (imported.length > 0) {
        pushHistory();
        setObjects((prev) => [...prev, ...imported]);
        setSelectedId(imported[0].id);
      }
    } catch (err) {
      console.error('Failed to import 3D model:', err);
    }
  };

  const handleRenderImage = useCallback(() => {
    if (!viewportRef.current) return;
    const url = viewportRef.current.renderStill(
      worldSettings.renderWidth,
      worldSettings.renderHeight,
    );
    if (url) setRenderedImage(url);
  }, [worldSettings.renderWidth, worldSettings.renderHeight]);

  const handleCancelVideoRender = useCallback(() => {
    videoAbortRef.current?.abort();
    setVideoProgress((p) => ({ ...p, active: false }));
  }, []);

  const handleRenderCinemaVideo = useCallback(async () => {
    if (!viewportRef.current || videoAbortRef.current) return;

    setAnimation((a) => ({ ...a, isPlaying: false }));
    setAiError(null);

    // Wait briefly so any pending React state updates sync to the Three.js scene
    await new Promise((r) => window.setTimeout(r, 200));
    if (!viewportRef.current) return;

    const {
      animation: latestAnim,
      cinemaShots: latestShots,
      cinemaSettings: latestCinema,
      worldSettings: latestWorld,
      postProcess: latestPostFx,
      activeProfileName,
    } = latestCinemaRef.current;

    const rawW = latestWorld.renderWidth || 1280;
    const rawH = latestWorld.renderHeight || 536;
    const scale = rawW > 1280 ? 1280 / rawW : 1;
    const targetW = Math.round(rawW * scale);
    const targetH = Math.round(rawH * scale);

    const controller = new AbortController();
    videoAbortRef.current = controller;

    const totalFrames = Math.max(
      2,
      latestAnim.endFrame - Math.max(1, latestAnim.startFrame) + 1,
    );
    setVideoProgress({
      active: true,
      currentFrame: Math.max(1, latestAnim.startFrame),
      totalFrames,
      shotCode: latestShots[0]?.code ?? 'SH010',
      percent: 0,
    });

    try {
      const output = await renderCinemaSequenceVideo({
        viewport: viewportRef.current,
        animation: latestAnim,
        shots: latestShots,
        cinemaSettings: latestCinema,
        postProcess: latestPostFx,
        pipelineName: activeProfileName,
        width: targetW,
        height: targetH,
        abortSignal: controller.signal,
        onProgress: (prog) => setVideoProgress(prog),
      });

      setRenderedVideo((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return output;
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Cinema video render failed.';
      if (!msg.toLowerCase().includes('cancelled')) {
        setAiError(msg);
      }
    } finally {
      videoAbortRef.current = null;
      setVideoProgress((p) => ({ ...p, active: false }));
    }
  }, []);

  const handleUpdateCinema = useCallback((patch: Partial<CinemaSettings>) => {
    setCinemaSettings((prev) => ({ ...prev, ...patch }));
    if (patch.aspectRatio) {
      const res = getCinemaResolution(patch.aspectRatio);
      setWorldSettings((w) => ({ ...w, renderWidth: res.width, renderHeight: res.height }));
    }
  }, []);

  const handleUpdatePostProcess = useCallback(
    (patch: Partial<PostProcessSettings>) => {
      setPostProcess((prev) => {
        const next = { ...prev, ...patch };
        setPipelineProfiles((profs) =>
          profs.map((p) => (p.id === activeProfileId ? { ...p, postProcess: next } : p)),
        );
        return next;
      });
    },
    [activeProfileId],
  );

  const handleSelectProfile = useCallback(
    (profileId: string) => {
      const target = pipelineProfiles.find((p) => p.id === profileId);
      if (!target) return;
      setActiveProfileId(profileId);
      setSelectedPipelineNodeId(target.nodes[0]?.id ?? null);
      handleUpdateCinema({ aspectRatio: target.aspectRatio });
      setAnimation((a) => ({
        ...a,
        fps: target.defaultFps,
        endFrame: target.defaultEndFrame,
      }));
      setPostProcess(structuredClone(target.postProcess));
    },
    [pipelineProfiles, handleUpdateCinema],
  );

  const handleExportBlenderPy = useCallback(() => {
    const {
      objects: curObjs,
      worldSettings: curWorld,
      cinemaSettings: curCinema,
      cinemaShots: curShots,
      animation: curAnim,
    } = latestCinemaRef.current;
    exportBlenderPythonScript(
      curObjs,
      curWorld,
      curCinema,
      curShots,
      curAnim.fps,
      curAnim.endFrame,
    );
  }, []);

  const handleApplyLightingPreset = useCallback(
    (preset: CinemaLightingPreset) => {
      pushHistory();
      const { nextObjects, worldPatch } = applyCinemaLightingPreset(preset, objects);
      setObjects(nextObjects);
      setWorldSettings((w) => ({ ...w, ...worldPatch }));
    },
    [objects, pushHistory],
  );

  const handleSelectShot = useCallback((shot: CinemaShot) => {
    setCinemaSettings((c) => ({
      ...c,
      activeShotId: shot.id,
      focalLength: shot.focalLength,
    }));
    setAnimation((a) => ({ ...a, currentFrame: shot.startFrame }));
    viewportRef.current?.setCinemaCamera(
      shot.cameraPosition,
      shot.cameraTarget,
      shot.focalLength,
      false,
    );
  }, []);

  const handleCaptureNewShot = useCallback(() => {
    const cam = viewportRef.current?.getCurrentCameraState();
    const pos: [number, number, number] = cam?.position ?? [5.5, 3.0, 6.0];
    const target: [number, number, number] = cam?.target ?? [0, 1.0, 0];
    const num = (cinemaShots.length + 1) * 10;
    const newShot: CinemaShot = {
      id: makeShotId(),
      code: `SH${String(num).padStart(3, '0')}`,
      title: `Cinema Shot ${cinemaShots.length + 1}`,
      cameraPosition: pos,
      cameraTarget: target,
      focalLength: cinemaSettings.focalLength,
      startFrame: Math.min(animation.endFrame, animation.currentFrame),
      endFrame: animation.endFrame,
    };
    setCinemaShots((prev) => [...prev, newShot]);
    setCinemaSettings((c) => ({ ...c, activeShotId: newShot.id }));
  }, [cinemaShots.length, cinemaSettings.focalLength, animation.currentFrame, animation.endFrame]);

  const handleUpdateShotFromView = useCallback(
    (shotId: string) => {
      const cam = viewportRef.current?.getCurrentCameraState();
      if (!cam) return;
      setCinemaShots((prev) =>
        prev.map((s) =>
          s.id === shotId
            ? {
                ...s,
                cameraPosition: cam.position,
                cameraTarget: cam.target,
                focalLength: cinemaSettings.focalLength,
              }
            : s,
        ),
      );
    },
    [cinemaSettings.focalLength],
  );

  // AI Command Execution across all BlendForge Studio states
  const executeAICommand = useCallback(
    async (
      promptText: string,
      stageFilter?: string,
      currentObjsOverride?: SceneObjectData[],
    ): Promise<SceneObjectData[] | null> => {
      setAiLoading(true);
      setAiError(null);
      const baseObjs = currentObjsOverride ?? objects;
      try {
        const res = await fetch('/api/ai/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptText,
            stageFilter,
            sceneContext: {
              interactionMode,
              selectedObject: selectedObject
                ? {
                    id: selectedObject.id,
                    name: selectedObject.name,
                    kind: selectedObject.kind,
                    position: selectedObject.position,
                    rotation: selectedObject.rotation,
                    scale: selectedObject.scale,
                    material: selectedObject.material,
                  }
                : null,
              objects: baseObjs.map((o) => ({
                id: o.id,
                name: o.name,
                kind: o.kind,
                primitive: o.primitive,
                rigPreset: o.rigPreset,
                position: o.position,
              })),
              world: worldSettings,
              cinema: cinemaSettings,
            },
          }),
        });

        const data = (await res.json()) as AIStudioCommandResponse & { error?: string };
        if (!res.ok || data.error) {
          throw new Error(data.error || `AI request failed (${res.status})`);
        }

        pushHistory();
        const { nextObjects, lastAddedId, nextShots } = applyAICommandResponse(
          data,
          baseObjs,
          animation,
          cinemaShots,
        );
        setObjects(nextObjects);
        if (lastAddedId) setSelectedId(lastAddedId);
        if (data.addShots && data.addShots.length > 0) {
          setCinemaShots(nextShots);
          const firstNew = nextShots[nextShots.length - data.addShots.length];
          if (firstNew) {
            setCinemaSettings((c) => ({
              ...c,
              activeShotId: firstNew.id,
              focalLength: firstNew.focalLength,
              showLetterbox: true,
            }));
            viewportRef.current?.setCinemaCamera(
              firstNew.cameraPosition,
              firstNew.cameraTarget,
              firstNew.focalLength,
              false,
            );
          }
        }
        if (data.updateCinema) {
          handleUpdateCinema(data.updateCinema);
        }

        if (data.updateWorld) {
          setWorldSettings((w) => ({ ...w, ...data.updateWorld }));
        }
        if (data.updateViewport) {
          const vp = data.updateViewport;
          setViewportSettings((v) => ({
            ...v,
            ...(vp.shading ? { shading: vp.shading } : {}),
            ...(typeof vp.showGrid === 'boolean' ? { showGrid: vp.showGrid } : {}),
          }));
          if (vp.interactionMode) setInteractionMode(vp.interactionMode);
        }
        if (data.triggerPlayAnimation) {
          setAnimation((a) => ({ ...a, isPlaying: true }));
        }
        if (data.triggerRender) {
          window.setTimeout(() => handleRenderImage(), 200);
        }

        setAiSummary(data.summary || 'AI scene update applied.');
        return nextObjects;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'AI command failed.';
        setAiError(msg);
        return null;
      } finally {
        setAiLoading(false);
      }
    },
    [
      objects,
      selectedObject,
      interactionMode,
      worldSettings,
      cinemaSettings,
      cinemaShots,
      animation,
      pushHistory,
      handleUpdateCinema,
    ],
  );

  // Single Pipeline Stage Execution
  const runPipelineStage = useCallback(
    async (
      node: PipelineStageNode,
      currentObjs: SceneObjectData[],
      options?: { overrideAiPrompt?: string; preserveEndFrame?: boolean },
    ): Promise<SceneObjectData[]> => {
      if (!node.enabled) return currentObjs;

      setPipelineNodes((prev) =>
        prev.map((n) => (n.id === node.id ? { ...n, status: 'running' } : n)),
      );

      let nextObjs = currentObjs;
      const effectivePrompt = options?.overrideAiPrompt?.trim() || node.aiPrompt?.trim() || '';

      if ((node.kind === 'ai_concept' || node.kind === 'custom_ai') && effectivePrompt) {
        const aiResult = await executeAICommand(effectivePrompt, node.kind, nextObjs);
        if (aiResult) nextObjs = aiResult;
      } else if (node.kind === 'blender_bridge') {
        if (node.params.autoDownloadPy) {
          exportBlenderPythonScript(
            nextObjs,
            latestCinemaRef.current.worldSettings,
            latestCinemaRef.current.cinemaSettings,
            latestCinemaRef.current.cinemaShots,
            latestCinemaRef.current.animation.fps,
            latestCinemaRef.current.animation.endFrame,
          );
        }
        if (node.params.autoDownloadGlb && viewportRef.current) {
          exportSceneGLB(viewportRef.current.getExportGroup());
        }
      } else if (node.kind === 'scene_layout') {
        setViewportSettings((v) => ({
          ...v,
          snapToGrid: Boolean(node.params.snapToGrid),
          showGrid: node.params.showGrid !== false,
        }));
      } else if (node.kind === 'modeling') {
        if (isEditableMesh(selectedObject)) {
          setInteractionMode((node.params.interactionMode as InteractionMode) ?? 'edit');
        }
      } else if (node.kind === 'modifiers') {
        const allowMods = node.params.allowModifiers !== false;
        const targetSubdiv = Math.max(0, Math.min(3, Number(node.params.subdivisionLevel ?? 1)));
        nextObjs = nextObjs.map((o) => {
          if (o.kind !== 'mesh') return o;
          return {
            ...o,
            modifiers: o.modifiers.map((m) =>
              m.type === 'subdivision'
                ? { ...m, enabled: allowMods, levels: targetSubdiv || m.levels }
                : { ...m, enabled: allowMods },
            ),
          };
        });
        setObjects(nextObjs);
      } else if (node.kind === 'sculpting') {
        setSculptSettings((s) => ({
          ...s,
          brush: (node.params.brush as SculptBrushType) ?? s.brush,
          symmetryX: node.params.symmetryX !== false,
        }));
      } else if (node.kind === 'rigging_pose') {
        const presetName = String(node.params.posePreset ?? 'Heroic Stance');
        const preset = CHARACTER_POSE_PRESETS[presetName];
        if (preset) {
          nextObjs = nextObjs.map((o) =>
            o.kind === 'rig' ? { ...o, bonePoses: structuredClone(preset) } : o,
          );
          setObjects(nextObjs);
        }
      } else if (node.kind === 'shading') {
        const mode = (node.params.shadingMode as ShadingMode) ?? 'material';
        setViewportSettings((v) => ({ ...v, shading: mode }));
      } else if (node.kind === 'lighting_world') {
        if (node.params.lightingPreset) {
          const { nextObjects: litObjs, worldPatch } = applyCinemaLightingPreset(
            node.params.lightingPreset as CinemaLightingPreset,
            nextObjs,
          );
          nextObjs = litObjs;
          setObjects(nextObjs);
          setWorldSettings((w) => ({
            ...w,
            ...worldPatch,
            exposure: Number(node.params.exposure ?? worldPatch.exposure ?? w.exposure),
            environmentIntensity: Number(
              node.params.environmentIntensity ??
                worldPatch.environmentIntensity ??
                w.environmentIntensity,
            ),
            shadowsEnabled: node.params.shadowsEnabled !== false,
            fogEnabled: node.params.fogEnabled !== false,
          }));
        } else {
          setWorldSettings((w) => ({
            ...w,
            exposure: Number(node.params.exposure ?? w.exposure),
            environmentIntensity: Number(node.params.environmentIntensity ?? w.environmentIntensity),
            shadowsEnabled: node.params.shadowsEnabled !== false,
            fogEnabled: Boolean(node.params.fogEnabled),
          }));
        }
      } else if (node.kind === 'post_fx') {
        handleUpdatePostProcess({
          ...(node.params.colorGrade
            ? { colorGrade: node.params.colorGrade as CinemaColorGrade }
            : {}),
          ...(typeof node.params.bloomGlow === 'number'
            ? { bloomGlow: node.params.bloomGlow }
            : {}),
          ...(typeof node.params.vignette === 'number' ? { vignette: node.params.vignette } : {}),
          ...(typeof node.params.filmGrain === 'number'
            ? { filmGrain: node.params.filmGrain }
            : {}),
        });
      } else if (node.kind === 'animation') {
        setAnimation((a) => ({
          ...a,
          fps: Number(node.params.fps ?? a.fps),
          endFrame: options?.preserveEndFrame ? a.endFrame : Number(node.params.endFrame ?? a.endFrame),
        }));
      } else if (node.kind === 'render_export') {
        if (node.params.autoRenderOnRun) {
          handleRenderImage();
        }
        if (node.params.autoRenderVideoOnRun !== false) {
          await handleRenderCinemaVideo();
        }
      }

      if (effectivePrompt && node.kind !== 'ai_concept' && node.kind !== 'custom_ai') {
        const aiResult = await executeAICommand(effectivePrompt, node.kind, nextObjs);
        if (aiResult) nextObjs = aiResult;
      }

      setPipelineNodes((prev) =>
        prev.map((n) => (n.id === node.id ? { ...n, status: 'completed' } : n)),
      );
      return nextObjs;
    },
    [
      executeAICommand,
      selectedObject,
      handleRenderImage,
      handleRenderCinemaVideo,
      handleUpdatePostProcess,
      setPipelineNodes,
    ],
  );

  const handleRunFullPipeline = async () => {
    setIsRunningPipeline(true);
    setPipelineNodes((prev) =>
      prev.map((n) => ({ ...n, status: n.enabled ? 'idle' : 'bypassed' })),
    );
    let workingObjs = objects;
    try {
      for (const node of pipelineNodes) {
        if (!node.enabled) continue;
        workingObjs = await runPipelineStage(node, workingObjs);
        await new Promise((r) => window.setTimeout(r, 90));
      }
    } finally {
      setIsRunningPipeline(false);
    }
  };

  const handleRunPhase = async (phase: PipelinePhase, filmScript: string) => {
    setIsRunningPipeline(true);
    setAiError(null);
    let workingObjs = objects;
    const totalFrames = latestCinemaRef.current.animation.endFrame;
    const trimmed = filmScript.trim();

    try {
      for (const node of pipelineNodes) {
        if (!node.enabled) continue;
        if ((node.phase ?? 'process') !== phase) continue;
        let overridePrompt: string | undefined;
        if (node.kind === 'ai_concept' && trimmed) {
          overridePrompt = `${trimmed}. Build a complete Pixar/Disney feature-quality 3D set with hero assets and props, add keyframed motion across frames 1 to ${totalFrames}, enable atmospheric lighting, and add 3 sequential cinema shots covering frames 1-${totalFrames} with Director Cut enabled.`;
        }
        workingObjs = await runPipelineStage(node, workingObjs, {
          overrideAiPrompt: overridePrompt,
          preserveEndFrame: true,
        });
        await new Promise((r) => window.setTimeout(r, 90));
      }
    } finally {
      setIsRunningPipeline(false);
    }
  };

  const handleProduceFullFilm = async (filmScript: string) => {
    setIsRunningPipeline(true);
    setAiError(null);
    setPipelineNodes((prev) =>
      prev.map((n) => ({ ...n, status: n.enabled ? 'idle' : 'bypassed' })),
    );
    let workingObjs = objects;
    const totalFrames = latestCinemaRef.current.animation.endFrame;
    const trimmed = filmScript.trim();

    try {
      for (const node of pipelineNodes) {
        if (!node.enabled) continue;
        let overridePrompt: string | undefined;
        if (node.kind === 'ai_concept' && trimmed) {
          overridePrompt = `${trimmed}. Build a complete Pixar/Disney feature-quality 3D set with hero assets and props, add keyframed motion across frames 1 to ${totalFrames}, enable atmospheric lighting, and add 3 sequential cinema shots covering frames 1-${totalFrames} with Director Cut enabled.`;
        }
        workingObjs = await runPipelineStage(node, workingObjs, {
          overrideAiPrompt: overridePrompt,
          preserveEndFrame: true,
        });
        await new Promise((r) => window.setTimeout(r, 90));
      }
    } finally {
      setIsRunningPipeline(false);
    }
  };

  // Global Blender Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (workspace === 'Game2D' || workspace === 'Elden22D' || workspace === 'Spider25D' || workspace === 'Fighter2D' || workspace === 'Bleach3D' || workspace === 'Bleach25D' || workspace === 'SteamExport') return;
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
      if (e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicate();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'g') setTransformTool('move');
      else if (key === 'r') setTransformTool('rotate');
      else if (key === 's') setTransformTool('scale');
      else if (key === 'x' || key === 'delete') handleDelete();
      else if (key === 'i') handleInsertKeyframe('smooth');
      else if (key === 'f') viewportRef.current?.setCameraView('frame');
      else if (key === ' ') {
        e.preventDefault();
        setAnimation((a) => ({ ...a, isPlaying: !a.isPlaying }));
      } else if (key === 'tab') {
        e.preventDefault();
        if (isEditableMesh(selectedObject)) {
          setInteractionMode((m) => (m === 'edit' ? 'object' : 'edit'));
        } else if (selectedObject?.kind === 'rig') {
          setInteractionMode((m) => (m === 'pose' ? 'object' : 'pose'));
        }
      } else if (key === 'a' && interactionMode === 'edit') {
        viewportRef.current?.runEditCommand('selectAll');
      } else if (key === 'e' && interactionMode === 'edit') {
        viewportRef.current?.runEditCommand('extrude');
      } else if (key === '1') viewportRef.current?.setCameraView('front');
      else if (key === '3') viewportRef.current?.setCameraView('right');
      else if (key === '7') viewportRef.current?.setCameraView('top');
      else if (key === '0') viewportRef.current?.setCameraView('camera');
      else if (key === '5')
        setViewportSettings((v) => ({ ...v, isOrthographic: !v.isOrthographic }));
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    workspace,
    handleUndo,
    handleRedo,
    handleDuplicate,
    handleDelete,
    handleInsertKeyframe,
    selectedObject,
    interactionMode,
  ]);

  return (
    <div className="w-screen h-screen flex flex-col bg-[#181818] text-[#e6e6e6] overflow-hidden">
      {/* Top Menu & Workspaces */}
      <TopMenuBar
        workspace={workspace}
        onChangeWorkspace={handleWorkspaceChange}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNewScene={handleNewScene}
        onSaveProject={() => exportProjectJSON(objects, worldSettings)}
        onLoadProjectFile={handleLoadProjectFile}
        onImportModelFile={handleImportModelFile}
        onExportGLB={() => {
          if (viewportRef.current) exportSceneGLB(viewportRef.current.getExportGroup());
        }}
        onExportOBJ={() => {
          if (viewportRef.current) exportSceneOBJ(viewportRef.current.getExportGroup());
        }}
        onExportBlenderPy={handleExportBlenderPy}
        onRenderImage={handleRenderImage}
        onRenderVideo={handleRenderCinemaVideo}
        isEncodingVideo={videoProgress.active}
        onDuplicateSelected={() => handleDuplicate()}
        onDeleteSelected={() => handleDelete()}
        onAddMesh={handleAddMesh}
        onAddRig={handleAddRig}
        onAddLight={handleAddLight}
        onAddCamera={handleAddCamera}
        onAddEmpty={handleAddEmpty}
        onCameraPreset={(p: CameraViewPreset) => viewportRef.current?.setCameraView(p)}
        onToggleOrtho={() =>
          setViewportSettings((v) => ({ ...v, isOrthographic: !v.isOrthographic }))
        }
        aiBarOpen={aiBarOpen}
        onToggleAiBar={() => setAiBarOpen((v) => !v)}
      />

      {/* AI Director Prompt Bar */}
      {aiBarOpen && workspace !== 'Game2D' && workspace !== 'Elden22D' && workspace !== 'Spider25D' && workspace !== 'Fighter2D' && workspace !== 'Bleach3D' && workspace !== 'Bleach25D' && workspace !== 'SteamExport' && (
        <AICommandBar
          isLoading={aiLoading}
          lastSummary={aiSummary}
          lastError={aiError}
          onSubmitPrompt={async (p) => {
            await executeAICommand(p);
          }}
          onClearFeedback={() => {
            setAiSummary(null);
            setAiError(null);
          }}
        />
      )}

      {workspace === 'Game2D' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <Game2DStudio />
        </div>
      ) : workspace === 'Elden22D' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <Elden22DStudio />
        </div>
      ) : workspace === 'Spider25D' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <Spider25DStudio />
        </div>
      ) : workspace === 'Fighter2D' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <Fighter2DStudio />
        </div>
      ) : workspace === 'Bleach3D' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <Bleach3DStudio />
        </div>
      ) : workspace === 'Bleach25D' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <Bleach25DStudio />
        </div>
      ) : workspace === 'SteamExport' ? (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <SteamExportStudio />
        </div>
      ) : (
        <>
          {/* Main Split Workstation Area */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* Left/Center: 3D Viewport (always mounted, compact Stage Monitor in Pipeline mode) + Pipeline / Bottom Dock */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div
            className={
              workspace === 'Pipeline'
                ? 'relative h-44 shrink-0 border-b border-[#111111]'
                : 'relative flex-1 min-h-0'
            }
          >
            <Viewport3D
              ref={viewportRef}
              objects={objects}
              selectedId={selectedId}
              selectedBone={selectedBone}
              interactionMode={interactionMode}
              transformTool={transformTool}
              transformSpace={transformSpace}
              viewportSettings={viewportSettings}
              worldSettings={worldSettings}
              sculptSettings={sculptSettings}
              focalLength={cinemaSettings.focalLength}
              currentFrame={animation.currentFrame}
              isPlaying={animation.isPlaying}
              onSelectObject={handleSelectObject}
              onSelectBone={setSelectedBone}
              onCommitTransform={handleCommitTransform}
              onCommitBonePose={handleCommitBonePose}
              onCommitMeshGeometry={handleCommitMeshGeometry}
              onStatsUpdate={setStats}
              onEditSelectionCountChange={setEditSelectionCount}
            />

            {workspace !== 'Pipeline' && (
              <>
                <ViewportOverlay
                  selectedObject={selectedObject}
                  selectedBone={selectedBone}
                  interactionMode={interactionMode}
                  transformTool={transformTool}
                  transformSpace={transformSpace}
                  viewportSettings={viewportSettings}
                  sculptSettings={sculptSettings}
                  cinemaSettings={cinemaSettings}
                  activeShot={activeShot}
                  currentFrame={animation.currentFrame}
                  fps={animation.fps}
                  editSelectionCount={editSelectionCount}
                  onChangeMode={setInteractionMode}
                  onChangeTool={setTransformTool}
                  onChangeSpace={setTransformSpace}
                  onUpdateViewport={(patch) =>
                    setViewportSettings((prev) => ({ ...prev, ...patch }))
                  }
                  onUpdateSculpt={(patch) =>
                    setSculptSettings((prev) => ({ ...prev, ...patch }))
                  }
                  onUpdateCinema={handleUpdateCinema}
                  onApplyLightingPreset={handleApplyLightingPreset}
                  onCameraPreset={(preset) => viewportRef.current?.setCameraView(preset)}
                  onEditCommand={(cmd) => viewportRef.current?.runEditCommand(cmd)}
                  onApplyPosePreset={handleApplyPosePreset}
                />

                {/* Bottom Dock Editor Tabs & Collapse Toggle */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex items-center bg-[#252525] border border-b-0 border-[#3a3a3a] rounded-t overflow-hidden z-20">
                  {(
                    [
                      ['cinema', 'Shot Sequencer'],
                      ['timeline', 'Timeline'],
                      ['shader', 'Shader Nodes'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => {
                        setBottomEditor(id);
                        setBottomDockOpen(true);
                      }}
                      className={`px-2.5 py-0.5 text-[10px] transition-colors ${
                        bottomDockOpen && bottomEditor === id
                          ? 'bg-[#4772b3] text-white font-medium'
                          : 'text-[#b5b5b5] hover:text-white hover:bg-[#323232]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    onClick={() => setBottomDockOpen((o) => !o)}
                    title={bottomDockOpen ? 'Hide Bottom Editor' : 'Show Bottom Editor'}
                    className="px-2 py-0.5 border-l border-[#3a3a3a] text-[10px] text-[#cccccc] hover:bg-[#323232] flex items-center"
                  >
                    {bottomDockOpen ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronUp className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </>
            )}
          </div>

          {workspace === 'Pipeline' ? (
            <div className="flex-1 min-h-0">
              <VisualPipelineEditor
                profiles={pipelineProfiles}
                activeProfileId={activeProfile?.id ?? activeProfileId}
                nodes={pipelineNodes}
                selectedNodeId={selectedPipelineNodeId}
                selectedObject={selectedObject}
                viewportSettings={viewportSettings}
                worldSettings={worldSettings}
                sculptSettings={sculptSettings}
                animation={animation}
                cinemaSettings={cinemaSettings}
                postProcess={postProcess}
                videoProgress={videoProgress}
                isRunningPipeline={isRunningPipeline}
                onSelectProfile={handleSelectProfile}
                onUpdateProfiles={setPipelineProfiles}
                onSelectNode={setSelectedPipelineNodeId}
                onUpdateNodes={setPipelineNodes}
                onJumpToState={(mode, propTab, switchLayout) => {
                  if (switchLayout) setWorkspace('Layout');
                  setInteractionMode(mode);
                  if (propTab) setPropertiesTab(propTab);
                }}
                onUpdateViewport={(patch) =>
                  setViewportSettings((prev) => ({ ...prev, ...patch }))
                }
                onUpdateWorld={(patch) => setWorldSettings((w) => ({ ...w, ...patch }))}
                onUpdateSculpt={(patch) =>
                  setSculptSettings((prev) => ({ ...prev, ...patch }))
                }
                onUpdateAnimation={(patch) =>
                  setAnimation((prev) => ({ ...prev, ...patch }))
                }
                onUpdateCinema={handleUpdateCinema}
                onUpdatePostProcess={handleUpdatePostProcess}
                onApplyLightingPreset={handleApplyLightingPreset}
                onApplyPosePreset={handleApplyPosePreset}
                onRunAINode={async (node) => {
                  await runPipelineStage(node, objects);
                }}
                onRunPhase={handleRunPhase}
                onRunFullPipeline={handleRunFullPipeline}
                onProduceFullFilm={handleProduceFullFilm}
                onRenderCinemaVideo={handleRenderCinemaVideo}
                onCancelVideoRender={handleCancelVideoRender}
                onTriggerRender={handleRenderImage}
                onExportBlenderPy={handleExportBlenderPy}
                onExportGLB={() => {
                  if (viewportRef.current) exportSceneGLB(viewportRef.current.getExportGroup());
                }}
              />
            </div>
          ) : (
            bottomDockOpen && (
              <div className="h-36 shrink-0">
                {bottomEditor === 'shader' ? (
                  <ShaderNodeEditor
                    selectedObject={selectedObject}
                    onUpdateMaterial={handleUpdateMaterial}
                  />
                ) : bottomEditor === 'cinema' ? (
                  <CinemaStoryboardPanel
                    shots={cinemaShots}
                    cinemaSettings={cinemaSettings}
                    isPlaying={animation.isPlaying}
                    isEncodingVideo={videoProgress.active}
                    onSelectShot={handleSelectShot}
                    onCaptureNewShot={handleCaptureNewShot}
                    onUpdateShotFromView={handleUpdateShotFromView}
                    onUpdateShot={(shotId, patch) => {
                      setCinemaShots((prev) =>
                        prev.map((s) => (s.id === shotId ? { ...s, ...patch } : s)),
                      );
                      if (shotId === cinemaSettings.activeShotId && patch.focalLength) {
                        setCinemaSettings((c) => ({ ...c, focalLength: patch.focalLength! }));
                      }
                    }}
                    onDeleteShot={(shotId) => {
                      setCinemaShots((prev) => prev.filter((s) => s.id !== shotId));
                      if (cinemaSettings.activeShotId === shotId) {
                        setCinemaSettings((c) => ({ ...c, activeShotId: null }));
                      }
                    }}
                    onUpdateCinema={handleUpdateCinema}
                    onToggleDirectorCutPlay={() =>
                      setAnimation((a) => ({ ...a, isPlaying: !a.isPlaying }))
                    }
                    onRenderCinemaVideo={handleRenderCinemaVideo}
                  />
                ) : (
                  <TimelinePanel
                    animation={animation}
                    objects={objects}
                    selectedObject={selectedObject}
                    onUpdateAnimation={(patch) =>
                      setAnimation((prev) => ({ ...prev, ...patch }))
                    }
                    onInsertKeyframe={handleInsertKeyframe}
                    onDeleteKeyframeAtCurrent={handleDeleteKeyframeAtCurrent}
                    onGenerateTurntableAnimation={handleGenerateTurntableAnimation}
                  />
                )}
              </div>
            )
          )}
        </div>

        {/* Right Workstation Dock: Outliner + Properties Editor */}
        <aside className="w-72 lg:w-80 border-l border-[#111111] flex flex-col shrink-0 bg-[#232323] min-h-0">
          <OutlinerPanel
            objects={objects}
            selectedId={selectedId}
            onSelect={handleSelectObject}
            onToggleVisible={(id) => {
              const target = objects.find((o) => o.id === id);
              if (target) handleUpdateObject(id, { visible: !target.visible });
            }}
            onToggleRenderVisible={(id) => {
              const target = objects.find((o) => o.id === id);
              if (target) handleUpdateObject(id, { renderVisible: !target.renderVisible });
            }}
            onRename={(id, name) => handleUpdateObject(id, { name })}
            onDuplicate={(id) => handleDuplicate(id)}
            onDelete={(id) => handleDelete(id)}
          />

          <PropertiesPanel
            activeTab={propertiesTab}
            onChangeTab={setPropertiesTab}
            selectedObject={selectedObject}
            selectedBone={selectedBone}
            worldSettings={worldSettings}
            onSelectBone={setSelectedBone}
            onUpdateObject={handleUpdateObject}
            onUpdateMaterial={handleUpdateMaterial}
            onUpdateWorld={(patch) => setWorldSettings((w) => ({ ...w, ...patch }))}
            onApplyPosePreset={handleApplyPosePreset}
            onInsertKeyframe={() => handleInsertKeyframe('smooth')}
          />
        </aside>
      </div>

          {/* Bottom Status Bar */}
          <footer className="h-6 px-3 bg-[#1a1a1a] border-t border-[#101010] flex items-center justify-between text-[10px] text-[#9ca3af] shrink-0">
            <div className="flex items-center gap-3">
              <span>LMB: Select · MMB/Drag: Orbit · Scroll: Zoom · Shift+Drag: Pan</span>
              <span className="hidden md:inline text-[#6b7280]">|</span>
              <span className="hidden md:inline">
                G: Move · R: Rotate · S: Scale · Tab: Edit/Pose · Space: Play · I: Keyframe
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono-tabular">
              <span>Objects: {stats.objects}</span>
              <span>Verts: {stats.vertices.toLocaleString()}</span>
              <span>Tris: {stats.triangles.toLocaleString()}</span>
            </div>
          </footer>
        </>
      )}

      {/* Render Image Modal */}
      <RenderModal
        imageDataUrl={renderedImage}
        width={worldSettings.renderWidth}
        height={worldSettings.renderHeight}
        projectTitle={cinemaSettings.projectTitle}
        sequenceName={cinemaSettings.sequenceName}
        shotLabel={activeShot ? `${activeShot.code} ${activeShot.title}` : 'Master Frame'}
        focalLength={cinemaSettings.focalLength}
        aspectRatio={cinemaSettings.aspectRatio}
        onClose={() => setRenderedImage(null)}
      />

      {/* Cinema Video Screening Room Modal */}
      <VideoRenderModal
        video={renderedVideo}
        projectTitle={cinemaSettings.projectTitle}
        sequenceName={cinemaSettings.sequenceName}
        aspectRatio={cinemaSettings.aspectRatio}
        onClose={() => {
          setRenderedVideo((prev) => {
            if (prev?.url) URL.revokeObjectURL(prev.url);
            return null;
          });
        }}
      />
    </div>
  );
}
