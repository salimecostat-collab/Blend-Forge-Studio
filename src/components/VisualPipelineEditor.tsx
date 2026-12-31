import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  Copy,
  Download,
  Film,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Video,
  Zap,
} from 'lucide-react';
import { CHARACTER_POSE_PRESETS } from '../engine/characterBuilder';
import { nextId } from '../engine/defaultScene';
import {
  COLOR_GRADE_LABELS,
  createCustomPipelineProfile,
  createDefaultPipelineProfiles,
  createPixarCinemaStages,
} from '../engine/pipelinePresets';
import {
  AnimationSettings,
  CinemaAspectRatio,
  CinemaColorGrade,
  CinemaLightingPreset,
  CinemaSettings,
  InteractionMode,
  PipelinePhase,
  PipelineProfile,
  PipelineStageKind,
  PipelineStageNode,
  PostProcessSettings,
  PropertiesTab,
  SceneObjectData,
  SculptBrushType,
  SculptSettings,
  ShadingMode,
  VideoRenderProgress,
  ViewportSettings,
  WorldSettings,
} from '../types/studio';

export function createDefaultPipelineNodes(): PipelineStageNode[] {
  return createPixarCinemaStages();
}

const PHASE_LABELS: Record<PipelinePhase, { label: string; tone: string }> = {
  produce: { label: '01 Produce Scene', tone: 'text-[#60a5fa]' },
  process: { label: '02 Process & FX', tone: 'text-[#f59e0b]' },
  master: { label: '03 Final Movie', tone: 'text-[#4ade80]' },
};

interface VisualPipelineEditorProps {
  profiles: PipelineProfile[];
  activeProfileId: string;
  nodes: PipelineStageNode[];
  selectedNodeId: string | null;
  selectedObject: SceneObjectData | null;
  viewportSettings: ViewportSettings;
  worldSettings: WorldSettings;
  sculptSettings: SculptSettings;
  animation: AnimationSettings;
  cinemaSettings: CinemaSettings;
  postProcess: PostProcessSettings;
  videoProgress: VideoRenderProgress;
  isRunningPipeline: boolean;
  onSelectProfile: (profileId: string) => void;
  onUpdateProfiles: (profiles: PipelineProfile[]) => void;
  onSelectNode: (id: string) => void;
  onUpdateNodes: (nodes: PipelineStageNode[]) => void;
  onJumpToState: (mode: InteractionMode, propTab?: PropertiesTab, switchWorkspaceToLayout?: boolean) => void;
  onUpdateViewport: (patch: Partial<ViewportSettings>) => void;
  onUpdateWorld: (patch: Partial<WorldSettings>) => void;
  onUpdateSculpt: (patch: Partial<SculptSettings>) => void;
  onUpdateAnimation: (patch: Partial<AnimationSettings>) => void;
  onUpdateCinema: (patch: Partial<CinemaSettings>) => void;
  onUpdatePostProcess: (patch: Partial<PostProcessSettings>) => void;
  onApplyLightingPreset: (preset: CinemaLightingPreset) => void;
  onApplyPosePreset: (preset: string) => void;
  onRunAINode: (node: PipelineStageNode) => Promise<void>;
  onRunPhase: (phase: PipelinePhase, filmScript: string) => Promise<void>;
  onRunFullPipeline: () => Promise<void>;
  onProduceFullFilm: (filmScript: string) => Promise<void>;
  onRenderCinemaVideo: () => Promise<void>;
  onCancelVideoRender: () => void;
  onTriggerRender: () => void;
  onExportBlenderPy: () => void;
  onExportGLB: () => void;
}

export function VisualPipelineEditor(props: VisualPipelineEditorProps) {
  const { profiles, activeProfileId, nodes, selectedNodeId, videoProgress, postProcess } = props;
  const [newNodeType, setNewNodeType] = useState<PipelineStageKind>('custom_ai');
  const [filmIdea, setFilmIdea] = useState(
    'Create a Pixar-style heartwarming scene of a companion robot beside an enchanted glowing lantern in a cobblestone courtyard with 3 dynamic cinema shots',
  );
  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0];
  const activeNode = nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null;

  const updateNode = (id: string, patch: Partial<PipelineStageNode>) => {
    props.onUpdateNodes(nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const updateNodeParam = (id: string, key: string, value: string | number | boolean) => {
    props.onUpdateNodes(
      nodes.map((n) =>
        n.id === id ? { ...n, params: { ...n.params, [key]: value } } : n,
      ),
    );
  };

  const moveNode = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= nodes.length) return;
    const copy = [...nodes];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    props.onUpdateNodes(copy);
  };

  const duplicateNode = (index: number) => {
    const src = nodes[index];
    const clone: PipelineStageNode = {
      ...structuredClone(src),
      id: nextId('pipe'),
      title: `${src.title} Copy`,
      status: 'idle',
    };
    const copy = [...nodes];
    copy.splice(index + 1, 0, clone);
    props.onUpdateNodes(copy);
    props.onSelectNode(clone.id);
  };

  const deleteNode = (id: string) => {
    if (nodes.length <= 1) return;
    const next = nodes.filter((n) => n.id !== id);
    props.onUpdateNodes(next);
    if (selectedNodeId === id) {
      props.onSelectNode(next[0].id);
    }
  };

  const addStageNode = () => {
    const labels: Record<
      PipelineStageKind,
      { title: string; subtitle: string; phase: PipelinePhase; prompt?: string }
    > = {
      ai_concept: { title: 'AI Scene Concept', subtitle: 'Generate or Restyle Scene', phase: 'produce', prompt: 'Add dramatic studio props' },
      blender_bridge: { title: 'Blender .py Bridge', subtitle: 'Export Runnable bpy Script', phase: 'produce' },
      scene_layout: { title: 'Layout Pass', subtitle: 'Snapping & Grid Alignment', phase: 'produce' },
      modeling: { title: 'Modeling Pass', subtitle: 'Mesh Topology Step', phase: 'produce' },
      modifiers: { title: 'Modifier Pass', subtitle: 'Non-Destructive Stack', phase: 'process' },
      sculpting: { title: 'Sculpting Pass', subtitle: 'Brush Deformation', phase: 'process' },
      rigging_pose: { title: 'Pose Pass', subtitle: 'Character Rig Pose', phase: 'process' },
      shading: { title: 'Shading Pass', subtitle: 'Viewport & Material Look', phase: 'process' },
      lighting_world: { title: 'Lighting Pass', subtitle: 'Exposure, Fog & Shadows', phase: 'process' },
      post_fx: { title: 'Color & Post-FX', subtitle: 'LUT, Bloom Glow & Grain', phase: 'process' },
      animation: { title: 'Animation Pass', subtitle: 'FPS & Timeline Playback', phase: 'master' },
      render_export: { title: 'Final Movie Master', subtitle: 'Composited Video Output', phase: 'master' },
      custom_ai: { title: 'Custom AI Stage', subtitle: 'Run Custom AI Directive', phase: 'process', prompt: 'Add glowing accents and rim lighting' },
    };
    const meta = labels[newNodeType];
    const created: PipelineStageNode = {
      id: nextId('pipe'),
      kind: newNodeType,
      phase: meta.phase,
      title: meta.title,
      subtitle: meta.subtitle,
      enabled: true,
      status: 'idle',
      aiPrompt: meta.prompt,
      params: {},
    };
    props.onUpdateNodes([...nodes, created]);
    props.onSelectNode(created.id);
  };

  const handleCreateNewProfile = () => {
    const custom = createCustomPipelineProfile(`Pipeline ${profiles.length + 1}`);
    props.onUpdateProfiles([...profiles, custom]);
    props.onSelectProfile(custom.id);
  };

  const handleDuplicateProfile = () => {
    if (!activeProfile) return;
    const copy: PipelineProfile = {
      ...structuredClone(activeProfile),
      id: nextId('prof'),
      name: `${activeProfile.name} Copy`,
      category: 'Custom',
    };
    props.onUpdateProfiles([...profiles, copy]);
    props.onSelectProfile(copy.id);
  };

  const handleDeleteProfile = () => {
    if (profiles.length <= 1 || !activeProfile) return;
    const remaining = profiles.filter((p) => p.id !== activeProfile.id);
    props.onUpdateProfiles(remaining);
    props.onSelectProfile(remaining[0].id);
  };

  const handleResetProfiles = () => {
    const defaults = createDefaultPipelineProfiles();
    props.onUpdateProfiles(defaults);
    props.onSelectProfile(defaults[0].id);
  };

  const statusColors: Record<PipelineStageNode['status'], string> = {
    idle: 'border-[#3a3d45] bg-[#24262b]',
    active: 'border-[#4772b3] bg-[#232b38]',
    running: 'border-[#f59e0b] bg-[#332a1d]',
    completed: 'border-[#22c55e] bg-[#1e2d24]',
    bypassed: 'border-[#2d2d2d] bg-[#1c1c1c] opacity-60',
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#16171a] overflow-hidden">
      {/* Row 1: Multi-Pipeline Switcher & Presets */}
      <div className="px-3 py-1.5 bg-[#1b1d22] border-b border-[#111111] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
          <span className="text-[11px] font-semibold text-[#9ca3af] whitespace-nowrap mr-1">
            Pipelines
          </span>
          {profiles.map((prof) => {
            const isActive = prof.id === activeProfileId;
            return (
              <button
                key={prof.id}
                onClick={() => props.onSelectProfile(prof.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#4772b3] text-white'
                    : 'bg-[#252830] text-[#cbd5e1] hover:bg-[#313540] hover:text-white'
                }`}
              >
                {prof.name}
              </button>
            );
          })}
          <button
            onClick={handleCreateNewProfile}
            className="px-2 py-1 rounded bg-[#252830] hover:bg-[#323642] border border-[#3a3e4a] text-[11px] text-[#e5e7eb] flex items-center gap-1 whitespace-nowrap shrink-0"
            title="Create New Custom Pipeline"
          >
            <Plus className="w-3 h-3" /> New Pipeline
          </button>
          <button
            onClick={handleDuplicateProfile}
            className="p-1.5 rounded bg-[#252830] hover:bg-[#323642] text-[#cbd5e1]"
            title="Duplicate Active Pipeline"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            onClick={handleDeleteProfile}
            disabled={profiles.length <= 1}
            className="p-1.5 rounded bg-[#252830] hover:bg-[#b91c1c] disabled:opacity-35 text-[#cbd5e1] hover:text-white"
            title="Delete Active Pipeline"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          <button
            onClick={handleResetProfiles}
            className="px-2 py-1 rounded bg-[#252830] hover:bg-[#323642] text-[10px] text-[#9ca3af] hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0"
            title="Reset Default Studio Pipelines"
          >
            <RotateCcw className="w-3 h-3" /> Reset All
          </button>
        </div>

        {/* Add Stage to Active Pipeline */}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            value={newNodeType}
            onChange={(e) => setNewNodeType(e.target.value as PipelineStageKind)}
            className="bg-[#131418] border border-[#343740] rounded px-2 py-1 text-[11px] text-[#e5e7eb] outline-none"
          >
            <option value="custom_ai">Custom AI Stage</option>
            <option value="blender_bridge">Blender .py/.glb Bridge</option>
            <option value="modifiers">Subsurf & Modifiers</option>
            <option value="sculpting">Sculpt Refine</option>
            <option value="rigging_pose">Character Rig Pose</option>
            <option value="shading">LookDev Shading</option>
            <option value="lighting_world">Lighting & Fog</option>
            <option value="post_fx">Color Grade & Post-FX</option>
            <option value="animation">24fps Sequencer</option>
            <option value="render_export">Final Movie Master</option>
          </select>
          <button
            onClick={addStageNode}
            className="px-2.5 py-1 rounded bg-[#2e3138] hover:bg-[#3a3e47] border border-[#444854] text-[11px] text-white flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Add Stage
          </button>
        </div>
      </div>

      {/* Row 2: 3-Phase Runner + End-to-End Blender-to-Movie Production Bar */}
      <div className="px-3 py-2 bg-[#22242a] border-b border-[#111111] flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Phase Runners */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => props.onRunPhase('produce', filmIdea)}
            disabled={props.isRunningPipeline || videoProgress.active}
            className="px-2.5 py-1 rounded bg-[#273142] hover:bg-[#324056] disabled:opacity-50 border border-[#3b4b66] text-[11px] font-medium text-[#93c5fd] whitespace-nowrap"
            title="Run Phase 1: Produce Blender 3D Scene"
          >
            01 Produce Scene
          </button>
          <ChevronRight className="w-3 h-3 text-[#4b5563]" />
          <button
            onClick={() => props.onRunPhase('process', filmIdea)}
            disabled={props.isRunningPipeline || videoProgress.active}
            className="px-2.5 py-1 rounded bg-[#362c20] hover:bg-[#473928] disabled:opacity-50 border border-[#5c482e] text-[11px] font-medium text-[#fbbf24] whitespace-nowrap"
            title="Run Phase 2: Process Modifiers, Rig, Shading, Lighting & Post-FX"
          >
            02 Process & FX
          </button>
          <ChevronRight className="w-3 h-3 text-[#4b5563]" />
          <button
            onClick={() => props.onRunPhase('master', filmIdea)}
            disabled={props.isRunningPipeline || videoProgress.active}
            className="px-2.5 py-1 rounded bg-[#1f3327] hover:bg-[#284434] disabled:opacity-50 border border-[#325741] text-[11px] font-medium text-[#4ade80] whitespace-nowrap"
            title="Run Phase 3: Sequence & Render Final Movie"
          >
            03 Final Movie
          </button>
          <button
            onClick={props.onExportBlenderPy}
            className="ml-1 px-2.5 py-1 rounded bg-[#2a2d36] hover:bg-[#363a45] border border-[#424754] text-[11px] text-[#e5e7eb] flex items-center gap-1 whitespace-nowrap"
            title="Export Current Scene as Runnable Blender 4.x Python (.py) Script"
          >
            <Download className="w-3 h-3 text-[#e57324]" /> Blender .py
          </button>
        </div>

        {/* Script + Settings + Primary Produce Full Film CTA */}
        <div className="flex items-center gap-1.5 flex-1 min-w-[320px] justify-end">
          <Clapperboard className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
          <input
            type="text"
            value={filmIdea}
            onChange={(e) => setFilmIdea(e.target.value)}
            disabled={props.isRunningPipeline || videoProgress.active}
            placeholder="Scene script to generate in Blender, process, and master into a final movie..."
            className="flex-1 min-w-[180px] max-w-md bg-[#121317] border border-[#343740] focus:border-[#4772b3] rounded px-2.5 py-1 text-[11px] text-[#f3f4f6] outline-none"
          />

          <select
            value={postProcess.colorGrade}
            onChange={(e) =>
              props.onUpdatePostProcess({ colorGrade: e.target.value as CinemaColorGrade })
            }
            disabled={props.isRunningPipeline || videoProgress.active}
            title="Final Movie Color Grade LUT"
            className="bg-[#121317] border border-[#343740] rounded px-2 py-1 text-[10px] text-[#f59e0b] outline-none"
          >
            {Object.entries(COLOR_GRADE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={props.animation.endFrame}
            onChange={(e) =>
              props.onUpdateAnimation({ endFrame: Number(e.target.value), startFrame: 1 })
            }
            disabled={props.isRunningPipeline || videoProgress.active}
            title="Film Duration at 24fps"
            className="bg-[#121317] border border-[#343740] rounded px-2 py-1 text-[10px] font-mono-tabular text-[#cbd5e1] outline-none"
          >
            <option value={72}>3s (72f)</option>
            <option value={120}>5s (120f)</option>
            <option value={192}>8s (192f)</option>
          </select>

          <select
            value={props.cinemaSettings.aspectRatio}
            onChange={(e) =>
              props.onUpdateCinema({ aspectRatio: e.target.value as CinemaAspectRatio })
            }
            disabled={props.isRunningPipeline || videoProgress.active}
            title="Cinema Aspect Ratio"
            className="bg-[#121317] border border-[#343740] rounded px-2 py-1 text-[10px] font-mono-tabular text-[#60a5fa] outline-none"
          >
            <option value="2.39:1">2.39:1</option>
            <option value="16:9">16:9</option>
            <option value="1.85:1">1.85:1</option>
            <option value="1:1">1:1</option>
          </select>

          {videoProgress.active ? (
            <div className="flex items-center gap-2 bg-[#252830] border border-[#f59e0b]/60 rounded px-2.5 py-1">
              <span className="text-[10px] font-mono-tabular text-[#f59e0b] whitespace-nowrap">
                Mastering {videoProgress.shotCode} · {videoProgress.currentFrame}/{videoProgress.totalFrames} ({videoProgress.percent}%)
              </span>
              <button
                onClick={props.onCancelVideoRender}
                className="px-1.5 py-0.5 rounded bg-[#b91c1c] hover:bg-[#dc2626] text-white text-[10px] flex items-center gap-1"
              >
                <Square className="w-2.5 h-2.5" /> Stop
              </button>
            </div>
          ) : (
            <button
              onClick={() => props.onProduceFullFilm(filmIdea)}
              disabled={props.isRunningPipeline}
              className="px-3 py-1 rounded bg-[#e57324] hover:bg-[#f08338] disabled:opacity-50 text-[#141414] font-semibold text-[11px] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Film className="w-3.5 h-3.5" />
              {props.isRunningPipeline ? 'Producing Movie...' : 'Produce Full Movie'}
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Visual Node Flow Canvas */}
      <div
        className="flex-1 overflow-x-auto overflow-y-auto px-5 py-4 flex items-center gap-2"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        {nodes.map((node, idx) => {
          const isSelected = activeNode?.id === node.id;
          const cardStyle = node.enabled ? statusColors[node.status] : statusColors.bypassed;
          const phaseMeta = PHASE_LABELS[node.phase ?? 'process'];

          return (
            <div key={node.id} className="flex items-center shrink-0">
              {/* Stage Node Card */}
              <div
                onClick={() => props.onSelectNode(node.id)}
                className={`w-60 rounded-md border transition-all cursor-pointer shadow-lg flex flex-col overflow-hidden ${cardStyle} ${
                  isSelected ? 'ring-2 ring-[#f59e0b]/80' : ''
                }`}
              >
                {/* Node Header */}
                <div className="px-2.5 py-1.5 bg-[#1b1c20] border-b border-[#2e3036] flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] font-mono-tabular text-[#9ca3af]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[11px] font-semibold text-white truncate">
                      {node.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() =>
                        updateNode(node.id, {
                          enabled: !node.enabled,
                          status: !node.enabled ? 'idle' : 'bypassed',
                        })
                      }
                      title={node.enabled ? 'Bypass Stage' : 'Enable Stage'}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                        node.enabled
                          ? 'bg-[#22c55e]/20 text-[#4ade80]'
                          : 'bg-[#374151] text-[#9ca3af]'
                      }`}
                    >
                      {node.enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                {/* Node Body */}
                <div className="p-2.5 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className={`font-medium ${phaseMeta.tone} truncate`}>
                      {phaseMeta.label}
                    </span>
                    {node.status === 'completed' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
                    ) : (
                      <span className="text-[#9ca3af] truncate max-w-[110px]">{node.subtitle}</span>
                    )}
                  </div>

                  {(node.kind === 'ai_concept' || node.kind === 'custom_ai') && (
                    <textarea
                      rows={2}
                      value={node.aiPrompt ?? ''}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateNode(node.id, { aiPrompt: e.target.value })}
                      placeholder="AI prompt for this stage..."
                      className="w-full bg-[#151619] border border-[#343740] rounded p-1.5 text-[10px] text-[#e5e7eb] outline-none resize-none"
                    />
                  )}

                  {node.kind === 'blender_bridge' && (
                    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                      <label className="flex items-center gap-1.5 text-[10px] text-[#cbd5e1] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(node.params.autoDownloadPy)}
                          onChange={(e) =>
                            updateNodeParam(node.id, 'autoDownloadPy', e.target.checked)
                          }
                          className="accent-[#e57324]"
                        />
                        Auto-Download .py on Run
                      </label>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          onClick={props.onExportBlenderPy}
                          className="py-1 rounded bg-[#e57324] hover:bg-[#f08338] text-[#141414] text-[10px] font-semibold"
                        >
                          Blender .py
                        </button>
                        <button
                          onClick={props.onExportGLB}
                          className="py-1 rounded bg-[#4772b3] hover:bg-[#5784c7] text-white text-[10px] font-medium"
                        >
                          Scene .glb
                        </button>
                      </div>
                    </div>
                  )}

                  {node.kind === 'shading' && (
                    <select
                      value={props.viewportSettings.shading}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const mode = e.target.value as ShadingMode;
                        updateNodeParam(node.id, 'shadingMode', mode);
                        props.onUpdateViewport({ shading: mode });
                      }}
                      className="w-full bg-[#151619] border border-[#343740] rounded px-2 py-1 text-[10px] text-white outline-none"
                    >
                      <option value="wireframe">Wireframe</option>
                      <option value="solid">Solid Clay</option>
                      <option value="material">Material Preview</option>
                      <option value="rendered">Rendered PBR</option>
                    </select>
                  )}

                  {node.kind === 'sculpting' && (
                    <select
                      value={props.sculptSettings.brush}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const brush = e.target.value as SculptBrushType;
                        updateNodeParam(node.id, 'brush', brush);
                        props.onUpdateSculpt({ brush });
                      }}
                      className="w-full bg-[#151619] border border-[#343740] rounded px-2 py-1 text-[10px] text-white outline-none"
                    >
                      <option value="draw">Draw Brush</option>
                      <option value="clay">Clay Brush</option>
                      <option value="inflate">Inflate Brush</option>
                      <option value="smooth">Smooth Brush</option>
                      <option value="flatten">Flatten Brush</option>
                      <option value="pinch">Pinch Brush</option>
                      <option value="grab">Grab Brush</option>
                    </select>
                  )}

                  {node.kind === 'rigging_pose' && (
                    <select
                      value={String(node.params.posePreset ?? 'Heroic Stance')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        updateNodeParam(node.id, 'posePreset', e.target.value);
                        props.onApplyPosePreset(e.target.value);
                      }}
                      className="w-full bg-[#151619] border border-[#343740] rounded px-2 py-1 text-[10px] text-white outline-none"
                    >
                      {Object.keys(CHARACTER_POSE_PRESETS).map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  )}

                  {node.kind === 'lighting_world' && (
                    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={String(node.params.lightingPreset ?? 'pixar_studio')}
                        onChange={(e) => {
                          const preset = e.target.value as CinemaLightingPreset;
                          updateNodeParam(node.id, 'lightingPreset', preset);
                          props.onApplyLightingPreset(preset);
                        }}
                        className="w-full bg-[#151619] border border-[#343740] rounded px-2 py-1 text-[10px] text-white outline-none"
                      >
                        <option value="pixar_studio">Pixar Studio 3-Point</option>
                        <option value="golden_hour">Golden Hour Cinema</option>
                        <option value="noir_silhouette">Noir Silhouette</option>
                        <option value="scifi_neon">Sci-Fi Neon Stage</option>
                      </select>
                      <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                        <span>Exposure</span>
                        <span className="font-mono-tabular">{props.worldSettings.exposure.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={2.4}
                        step={0.05}
                        value={props.worldSettings.exposure}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          updateNodeParam(node.id, 'exposure', v);
                          props.onUpdateWorld({ exposure: v });
                        }}
                        className="w-full studio-slider"
                      />
                    </div>
                  )}

                  {node.kind === 'post_fx' && (
                    <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={postProcess.colorGrade}
                        onChange={(e) => {
                          const grade = e.target.value as CinemaColorGrade;
                          updateNodeParam(node.id, 'colorGrade', grade);
                          props.onUpdatePostProcess({ colorGrade: grade });
                        }}
                        className="w-full bg-[#151619] border border-[#343740] rounded px-2 py-1 text-[10px] text-[#f59e0b] outline-none"
                      >
                        {Object.entries(COLOR_GRADE_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                        <span>Bloom</span>
                        <span className="font-mono-tabular">{Math.round(postProcess.bloomGlow * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={0.65}
                        step={0.02}
                        value={postProcess.bloomGlow}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          updateNodeParam(node.id, 'bloomGlow', v);
                          props.onUpdatePostProcess({ bloomGlow: v });
                        }}
                        className="w-full studio-slider"
                      />
                    </div>
                  )}

                  {node.kind === 'animation' && (
                    <div className="flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                      <span className="text-[10px] text-[#9ca3af] font-mono-tabular">
                        Frame {props.animation.currentFrame}/{props.animation.endFrame}
                      </span>
                      <button
                        onClick={() =>
                          props.onUpdateAnimation({ isPlaying: !props.animation.isPlaying })
                        }
                        className="px-2 py-0.5 rounded bg-[#4772b3] text-white text-[10px] flex items-center gap-1"
                      >
                        {props.animation.isPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                        {props.animation.isPlaying ? 'Pause' : 'Play'}
                      </button>
                    </div>
                  )}

                  {node.kind === 'render_export' && (
                    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                      <label className="flex items-center gap-1.5 text-[10px] text-[#cbd5e1] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={node.params.autoRenderVideoOnRun !== false}
                          onChange={(e) =>
                            updateNodeParam(node.id, 'autoRenderVideoOnRun', e.target.checked)
                          }
                          className="accent-[#e57324]"
                        />
                        Auto-Master Movie on Run
                      </label>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          onClick={() => props.onRenderCinemaVideo()}
                          className="py-1 rounded bg-[#e57324] hover:bg-[#f08338] text-[#141414] text-[10px] font-semibold flex items-center justify-center gap-1"
                        >
                          <Video className="w-3 h-3" /> Movie
                        </button>
                        <button
                          onClick={() => props.onTriggerRender()}
                          className="py-1 rounded bg-[#4772b3] hover:bg-[#5784c7] text-white text-[10px] font-medium"
                        >
                          Still PNG
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div
                    className="pt-1.5 border-t border-[#2d3038] flex items-center justify-between gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => moveNode(idx, -1)}
                        disabled={idx === 0}
                        title="Move Stage Earlier"
                        className="p-1 rounded hover:bg-[#32353e] disabled:opacity-30 text-[#b0b5bf]"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => moveNode(idx, 1)}
                        disabled={idx === nodes.length - 1}
                        title="Move Stage Later"
                        className="p-1 rounded hover:bg-[#32353e] disabled:opacity-30 text-[#b0b5bf]"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => duplicateNode(idx)}
                        title="Duplicate Stage"
                        className="p-1 rounded hover:bg-[#32353e] text-[#b0b5bf]"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => deleteNode(node.id)}
                        title="Delete Stage"
                        className="p-1 rounded hover:bg-[#b91c1c] text-[#b0b5bf] hover:text-white"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      onClick={() => props.onRunAINode(node)}
                      title="Run Stage"
                      className="px-2 py-0.5 rounded bg-[#4772b3]/90 hover:bg-[#5784c7] text-white text-[10px] flex items-center gap-1"
                    >
                      <Sparkles className="w-2.5 h-2.5" /> Run Stage
                    </button>
                  </div>
                </div>
              </div>

              {/* Flow Connector */}
              {idx < nodes.length - 1 && (
                <div className="flex items-center px-0.5 shrink-0">
                  <div
                    className={`w-5 h-0.5 ${
                      node.enabled ? 'bg-[#4772b3]' : 'border-t border-dashed border-[#4b5563]'
                    }`}
                  />
                  <ChevronRight
                    className={`w-3.5 h-3.5 -ml-1 ${
                      node.enabled ? 'text-[#60a5fa]' : 'text-[#4b5563]'
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Stage & Compositor Inspector */}
      {activeNode && (
        <div className="h-36 bg-[#1e2024] border-t border-[#111111] p-3 flex gap-4 shrink-0 overflow-y-auto">
          <div className="w-64 space-y-1.5 shrink-0 border-r border-[#2d3038] pr-4">
            <div className="text-[11px] font-semibold text-[#f3f4f6] flex items-center justify-between">
              <span>Stage Inspector</span>
              <select
                value={activeNode.phase ?? 'process'}
                onChange={(e) =>
                  updateNode(activeNode.id, { phase: e.target.value as PipelinePhase })
                }
                className="bg-[#151619] border border-[#343740] rounded px-1.5 py-0.5 text-[10px] text-[#60a5fa] outline-none"
              >
                <option value="produce">01 Produce Scene</option>
                <option value="process">02 Process & FX</option>
                <option value="master">03 Final Movie</option>
              </select>
            </div>
            <input
              type="text"
              value={activeNode.title}
              onChange={(e) => updateNode(activeNode.id, { title: e.target.value })}
              placeholder="Stage Title"
              className="w-full bg-[#151619] border border-[#343740] rounded px-2 py-1 text-[11px] text-white outline-none"
            />
            <input
              type="text"
              value={activeNode.subtitle}
              onChange={(e) => updateNode(activeNode.id, { subtitle: e.target.value })}
              placeholder="Subtitle"
              className="w-full bg-[#151619] border border-[#343740] rounded px-2 py-1 text-[11px] text-[#cbd5e1] outline-none"
            />
          </div>

          {/* Mastering FX Sliders */}
          <div className="w-64 space-y-1.5 shrink-0 border-r border-[#2d3038] pr-4 text-[10px]">
            <div className="text-[11px] font-semibold text-[#f3f4f6]">Movie Compositor FX</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
              <label className="text-[#9ca3af]">
                Vignette ({Math.round(postProcess.vignette * 100)}%)
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.02}
                  value={postProcess.vignette}
                  onChange={(e) =>
                    props.onUpdatePostProcess({ vignette: Number(e.target.value) })
                  }
                  className="w-full studio-slider"
                />
              </label>
              <label className="text-[#9ca3af]">
                Film Grain ({Math.round(postProcess.filmGrain * 100)}%)
                <input
                  type="range"
                  min={0}
                  max={0.25}
                  step={0.01}
                  value={postProcess.filmGrain}
                  onChange={(e) =>
                    props.onUpdatePostProcess({ filmGrain: Number(e.target.value) })
                  }
                  className="w-full studio-slider"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[#cbd5e1] cursor-pointer col-span-1">
                <input
                  type="checkbox"
                  checked={postProcess.titleCardFrames > 0}
                  onChange={(e) =>
                    props.onUpdatePostProcess({ titleCardFrames: e.target.checked ? 18 : 0 })
                  }
                  className="accent-[#e57324]"
                />
                Title Slate
              </label>
              <label className="flex items-center gap-1.5 text-[#cbd5e1] cursor-pointer col-span-1">
                <input
                  type="checkbox"
                  checked={postProcess.burnInLetterbox}
                  onChange={(e) =>
                    props.onUpdatePostProcess({ burnInLetterbox: e.target.checked })
                  }
                  className="accent-[#e57324]"
                />
                Scope Matte
              </label>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between gap-2 min-w-[240px]">
            <div>
              <label className="block text-[10px] text-[#9ca3af] mb-1">
                AI Stage Directive / Automation Prompt
              </label>
              <textarea
                rows={2}
                value={activeNode.aiPrompt ?? ''}
                onChange={(e) => updateNode(activeNode.id, { aiPrompt: e.target.value })}
                placeholder="Describe what AI should do when this stage executes..."
                className="w-full bg-[#151619] border border-[#343740] rounded p-1.5 text-[11px] text-white outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  if (activeNode.kind === 'modeling') props.onJumpToState('edit', 'modifiers', true);
                  else if (activeNode.kind === 'sculpting') props.onJumpToState('sculpt', 'material', true);
                  else if (activeNode.kind === 'rigging_pose') props.onJumpToState('pose', 'data', true);
                  else if (activeNode.kind === 'shading') props.onJumpToState('object', 'material', true);
                  else if (activeNode.kind === 'lighting_world') props.onJumpToState('object', 'world', true);
                  else props.onJumpToState('object', 'object', true);
                }}
                className="px-2.5 py-1 rounded bg-[#2d3139] hover:bg-[#3a3f4a] text-[11px] text-[#e5e7eb] flex items-center gap-1"
              >
                <Zap className="w-3 h-3 text-[#f59e0b]" /> Open Stage in 3D Viewport
              </button>

              <button
                onClick={props.onRunFullPipeline}
                disabled={props.isRunningPipeline}
                className="px-3 py-1 rounded bg-[#4772b3] hover:bg-[#5784c7] disabled:opacity-50 text-white text-[11px] font-medium flex items-center gap-1.5"
              >
                <Play className="w-3 h-3" /> Run All Active Stages
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
