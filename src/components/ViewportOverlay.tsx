import {
  Axis3D,
  Bone,
  Box,
  Crosshair,
  Eye,
  Film,
  Focus,
  Grid3X3,
  Layers,
  Magnet,
  Maximize2,
  MousePointer,
  Move,
  Paintbrush,
  RotateCw,
  Scale,
  Sparkles,
  SquareDashedMousePointer,
  Sun,
  Video,
  Wand2,
} from 'lucide-react';
import { CHARACTER_POSE_PRESETS } from '../engine/characterBuilder';
import { getAspectNumeric } from '../engine/cinemaPresets';
import {
  CinemaAspectRatio,
  CinemaLightingPreset,
  CinemaSettings,
  CinemaShot,
  InteractionMode,
  SceneObjectData,
  SculptBrushType,
  SculptSettings,
  ShadingMode,
  TransformSpace,
  TransformTool,
  ViewportSettings,
} from '../types/studio';
import { CameraViewPreset, EditCommand } from './Viewport3D';

interface ViewportOverlayProps {
  selectedObject: SceneObjectData | null;
  selectedBone: string | null;
  interactionMode: InteractionMode;
  transformTool: TransformTool;
  transformSpace: TransformSpace;
  viewportSettings: ViewportSettings;
  sculptSettings: SculptSettings;
  cinemaSettings: CinemaSettings;
  activeShot: CinemaShot | null;
  currentFrame: number;
  fps: number;
  editSelectionCount: number;
  onChangeMode: (mode: InteractionMode) => void;
  onChangeTool: (tool: TransformTool) => void;
  onChangeSpace: (space: TransformSpace) => void;
  onUpdateViewport: (patch: Partial<ViewportSettings>) => void;
  onUpdateSculpt: (patch: Partial<SculptSettings>) => void;
  onUpdateCinema: (patch: Partial<CinemaSettings>) => void;
  onApplyLightingPreset: (preset: CinemaLightingPreset) => void;
  onCameraPreset: (preset: CameraViewPreset) => void;
  onEditCommand: (cmd: EditCommand) => void;
  onApplyPosePreset: (presetName: string) => void;
}

const SCULPT_BRUSHES: { id: SculptBrushType; label: string }[] = [
  { id: 'draw', label: 'Draw' },
  { id: 'clay', label: 'Clay' },
  { id: 'inflate', label: 'Inflate' },
  { id: 'smooth', label: 'Smooth' },
  { id: 'flatten', label: 'Flatten' },
  { id: 'pinch', label: 'Pinch' },
  { id: 'grab', label: 'Grab' },
];

export function ViewportOverlay(props: ViewportOverlayProps) {
  const {
    selectedObject,
    interactionMode,
    transformTool,
    transformSpace,
    viewportSettings,
    sculptSettings,
    cinemaSettings,
    activeShot,
    currentFrame,
    fps,
  } = props;

  const canEditOrSculpt =
    selectedObject?.kind === 'mesh' &&
    selectedObject.primitive !== 'tree' &&
    selectedObject.primitive !== 'car' &&
    selectedObject.primitive !== 'lamp' &&
    selectedObject.primitive !== 'composite';
  const canPose = selectedObject?.kind === 'rig';

  const formatTimecode = (frame: number, frameRate: number) => {
    const totalSec = Math.max(0, Math.floor((frame - 1) / Math.max(1, frameRate)));
    const ff = (frame - 1) % Math.max(1, frameRate);
    const ss = totalSec % 60;
    const mm = Math.floor(totalSec / 60) % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `00:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
  };

  const gateAspect = getAspectNumeric(cinemaSettings.aspectRatio);

  return (
    <>
      {/* Cinema Camera Gate & Letterbox Guides (pointer-events-none) */}
      {cinemaSettings.showLetterbox && (
        <div className="absolute inset-0 top-8 pointer-events-none z-10 flex items-center justify-center p-4 overflow-hidden">
          <div
            className="relative w-full h-full max-w-full max-h-full border border-white/25"
            style={{
              aspectRatio: String(gateAspect),
              boxShadow: '0 0 0 9999px rgba(8, 9, 12, 0.56)',
            }}
          >
            {/* Action / Title Safe Frame */}
            {cinemaSettings.showSafeGuides && (
              <div className="absolute inset-[5%] border border-dashed border-white/15" />
            )}

            {/* Rule of Thirds Grid */}
            {cinemaSettings.showRuleOfThirds && (
              <>
                <div className="absolute top-0 bottom-0 left-1/3 border-l border-white/10" />
                <div className="absolute top-0 bottom-0 left-2/3 border-l border-white/10" />
                <div className="absolute left-0 right-0 top-1/3 border-t border-white/10" />
                <div className="absolute left-0 right-0 top-2/3 border-t border-white/10" />
              </>
            )}

            {/* Clean Static Cinema Slate Readout */}
            <div className="absolute top-2 left-2.5 flex items-center gap-2 text-[10px] font-mono-tabular text-[#e5e7eb]/85">
              <span className="font-semibold text-[#f59e0b]">{cinemaSettings.sequenceName}</span>
              <span aria-hidden="true">·</span>
              <span>{activeShot ? `${activeShot.code} ${activeShot.title}` : 'Free Cam'}</span>
              <span aria-hidden="true">·</span>
              <span>{cinemaSettings.focalLength}mm</span>
              <span aria-hidden="true">·</span>
              <span>{cinemaSettings.aspectRatio}</span>
              <span aria-hidden="true">·</span>
              <span>{formatTimecode(currentFrame, fps)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Top Viewport Header Bar */}
      <div className="absolute top-0 left-0 right-0 h-8 bg-[#232323]/95 border-b border-[#141414] px-2 flex items-center justify-between gap-2 z-20 pointer-events-auto">
        {/* Left: Interaction Mode + Transform Orientation & Snap */}
        <div className="flex items-center gap-1.5 min-w-0">
          <select
            value={interactionMode}
            onChange={(e) => props.onChangeMode(e.target.value as InteractionMode)}
            className="bg-[#323232] hover:bg-[#3b3b3b] text-[#f0f0f0] border border-[#444444] rounded px-2 py-0.5 text-[11px] font-medium outline-none cursor-pointer"
          >
            <option value="object">Object Mode</option>
            <option value="edit" disabled={!canEditOrSculpt}>
              Edit Mode {!canEditOrSculpt ? '(Mesh Only)' : ''}
            </option>
            <option value="sculpt" disabled={!canEditOrSculpt}>
              Sculpt Mode {!canEditOrSculpt ? '(Mesh Only)' : ''}
            </option>
            <option value="pose" disabled={!canPose}>
              Pose Mode {!canPose ? '(Rig Only)' : ''}
            </option>
          </select>

          <div className="h-4 w-px bg-[#3a3a3a]" />

          {/* Transform Orientation */}
          <button
            onClick={() => props.onChangeSpace(transformSpace === 'global' ? 'local' : 'global')}
            title="Transform Orientation (Global / Local)"
            className="px-2 py-0.5 rounded bg-[#2d2d2d] hover:bg-[#383838] border border-[#3e3e3e] text-[11px] text-[#dcdcdc] flex items-center gap-1 whitespace-nowrap"
          >
            <Axis3D className="w-3 h-3 text-[#60a5fa]" />
            {transformSpace === 'global' ? 'Global' : 'Local'}
          </button>

          {/* Grid Snapping */}
          <button
            onClick={() => props.onUpdateViewport({ snapToGrid: !viewportSettings.snapToGrid })}
            title="Snap to Grid Increment"
            className={`px-2 py-0.5 rounded border text-[11px] flex items-center gap-1 transition-colors whitespace-nowrap ${
              viewportSettings.snapToGrid
                ? 'bg-[#4772b3] border-[#618dd1] text-white'
                : 'bg-[#2d2d2d] border-[#3e3e3e] text-[#b5b5b5] hover:bg-[#383838]'
            }`}
          >
            <Magnet className="w-3 h-3" />
            Snap
          </button>

          {interactionMode === 'edit' && (
            <span className="ml-1 text-[11px] text-[#f59e0b] font-mono-tabular whitespace-nowrap">
              Selected Verts: {props.editSelectionCount}
            </span>
          )}
          {interactionMode === 'pose' && (
            <span className="ml-1 text-[11px] text-[#38bdf8] whitespace-nowrap">
              {props.selectedBone ? `Bone: ${props.selectedBone}` : 'Click a bone to rotate'}
            </span>
          )}
        </div>

        {/* Right: Cinema Optics, Lighting, Overlays & Shading Modes */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Cinema Optics: Aspect Ratio & Focal Length */}
          <div className="hidden xl:flex items-center gap-1 bg-[#2b2b2b] border border-[#3c3c3c] rounded p-0.5">
            <button
              onClick={() => props.onUpdateCinema({ showLetterbox: !cinemaSettings.showLetterbox })}
              title="Toggle Cinema Camera Gate"
              className={`px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1 ${
                cinemaSettings.showLetterbox ? 'bg-[#e57324] text-[#141414] font-semibold' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              <Film className="w-3 h-3" />
              Gate
            </button>
            <select
              value={cinemaSettings.aspectRatio}
              onChange={(e) => props.onUpdateCinema({ aspectRatio: e.target.value as CinemaAspectRatio })}
              title="Cinema Aspect Ratio"
              className="bg-[#232323] text-[#e5e7eb] text-[10px] font-mono-tabular rounded px-1.5 py-0.5 outline-none cursor-pointer"
            >
              <option value="2.39:1">2.39:1 Scope</option>
              <option value="16:9">16:9 Widescreen</option>
              <option value="1.85:1">1.85:1 Theatrical</option>
              <option value="1:1">1:1 Square</option>
            </select>
            <select
              value={cinemaSettings.focalLength}
              onChange={(e) => props.onUpdateCinema({ focalLength: Number(e.target.value) })}
              title="Cinema Prime Lens Focal Length"
              className="bg-[#232323] text-[#60a5fa] text-[10px] font-mono-tabular rounded px-1.5 py-0.5 outline-none cursor-pointer"
            >
              <option value={24}>24mm Wide</option>
              <option value={35}>35mm Story</option>
              <option value={50}>50mm Hero</option>
              <option value={85}>85mm Portrait</option>
              <option value={135}>135mm Tele</option>
            </select>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  props.onApplyLightingPreset(e.target.value as CinemaLightingPreset);
                  e.target.value = '';
                }
              }}
              title="Apply Feature-Film Lighting Look"
              className="bg-[#232323] text-[#f59e0b] text-[10px] rounded px-1.5 py-0.5 outline-none cursor-pointer"
            >
              <option value="">Lighting Rig...</option>
              <option value="pixar_studio">Pixar Warm/Cool 3-Pt</option>
              <option value="golden_hour">Disney Golden Hour</option>
              <option value="noir_silhouette">Noir Rim Silhouette</option>
              <option value="scifi_neon">Sci-Fi Neon Stage</option>
            </select>
          </div>

          <div className="flex items-center bg-[#2b2b2b] border border-[#3c3c3c] rounded p-0.5 gap-0.5">
            <button
              onClick={() => props.onUpdateViewport({ showGrid: !viewportSettings.showGrid })}
              title="Toggle Floor Grid"
              className={`p-1 rounded ${viewportSettings.showGrid ? 'bg-[#444444] text-white' : 'text-[#8c8c8c] hover:text-white'}`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => props.onUpdateViewport({ showWireframeOverlay: !viewportSettings.showWireframeOverlay })}
              title="Toggle Wireframe Overlay"
              className={`p-1 rounded ${viewportSettings.showWireframeOverlay ? 'bg-[#444444] text-white' : 'text-[#8c8c8c] hover:text-white'}`}
            >
              <Box className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => props.onUpdateViewport({ showBones: !viewportSettings.showBones })}
              title="Toggle Rig Bone Overlays"
              className={`p-1 rounded ${viewportSettings.showBones ? 'bg-[#444444] text-white' : 'text-[#8c8c8c] hover:text-white'}`}
            >
              <Bone className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => props.onUpdateViewport({ showGizmos: !viewportSettings.showGizmos })}
              title="Toggle Viewport Gizmos & Overlays"
              className={`p-1 rounded ${viewportSettings.showGizmos ? 'bg-[#444444] text-white' : 'text-[#8c8c8c] hover:text-white'}`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Viewport Shading Mode Switcher */}
          <div className="flex items-center bg-[#2b2b2b] border border-[#3c3c3c] rounded p-0.5 gap-0.5">
            {(
              [
                ['wireframe', 'Wire', SquareDashedMousePointer],
                ['solid', 'Solid', Layers],
                ['material', 'Material', Sparkles],
                ['rendered', 'Rendered', Sun],
              ] as [ShadingMode, string, typeof Sun][]
            ).map(([mode, label, Icon]) => {
              const active = viewportSettings.shading === mode;
              return (
                <button
                  key={mode}
                  onClick={() => props.onUpdateViewport({ shading: mode })}
                  title={`${label} Shading`}
                  className={`px-2 py-0.5 rounded text-[11px] flex items-center gap-1 transition-colors whitespace-nowrap ${
                    active ? 'bg-[#4772b3] text-white' : 'text-[#b5b5b5] hover:text-white hover:bg-[#383838]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span className="hidden lg:inline">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Left Vertical Tool Shelf (T-Panel) */}
      <div className="absolute top-10 left-2 flex flex-col gap-1.5 z-20 pointer-events-auto">
        {interactionMode === 'object' && (
          <div className="bg-[#252525]/95 border border-[#3a3a3a] rounded p-1 flex flex-col gap-1 shadow-lg">
            {(
              [
                ['select', 'Select Box', MousePointer],
                ['cursor', '3D Cursor', Crosshair],
                ['move', 'Move (G)', Move],
                ['rotate', 'Rotate (R)', RotateCw],
                ['scale', 'Scale (S)', Scale],
              ] as [TransformTool, string, typeof Move][]
            ).map(([tool, title, Icon]) => {
              const active = transformTool === tool;
              return (
                <button
                  key={tool}
                  onClick={() => props.onChangeTool(tool)}
                  title={title}
                  className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-[#4772b3] text-white'
                      : 'text-[#bdbdbd] hover:bg-[#363636] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        )}

        {interactionMode === 'edit' && (
          <div className="bg-[#252525]/95 border border-[#3a3a3a] rounded p-1.5 flex flex-col gap-1 shadow-lg w-32">
            <div className="text-[10px] font-semibold text-[#9ca3af] px-1 pb-0.5 border-b border-[#343434]">
              Mesh Edit Tools
            </div>
            <button
              onClick={() => props.onEditCommand('selectAll')}
              className="px-2 py-1 text-left text-[11px] rounded bg-[#2f2f2f] hover:bg-[#4772b3] text-[#e5e5e5]"
            >
              Select All (A)
            </button>
            <button
              onClick={() => props.onEditCommand('deselect')}
              className="px-2 py-1 text-left text-[11px] rounded bg-[#2f2f2f] hover:bg-[#4772b3] text-[#e5e5e5]"
            >
              Deselect All
            </button>
            <button
              onClick={() => props.onEditCommand('extrude')}
              className="px-2 py-1 text-left text-[11px] rounded bg-[#e57324] hover:bg-[#f08338] text-[#141414] font-semibold"
            >
              Extrude Normal
            </button>
            <div className="grid grid-cols-2 gap-1">
              <button
                onClick={() => props.onEditCommand('scaleUp')}
                className="px-1.5 py-1 text-center text-[11px] rounded bg-[#2f2f2f] hover:bg-[#3d3d3d]"
              >
                Scale +
              </button>
              <button
                onClick={() => props.onEditCommand('scaleDown')}
                className="px-1.5 py-1 text-center text-[11px] rounded bg-[#2f2f2f] hover:bg-[#3d3d3d]"
              >
                Scale -
              </button>
            </div>
            <button
              onClick={() => props.onEditCommand('subdivide')}
              className="px-2 py-1 text-left text-[11px] rounded bg-[#2f2f2f] hover:bg-[#4772b3] text-[#e5e5e5]"
            >
              Subdivide Mesh
            </button>
            <button
              onClick={() => props.onEditCommand('smooth')}
              className="px-2 py-1 text-left text-[11px] rounded bg-[#2f2f2f] hover:bg-[#4772b3] text-[#e5e5e5]"
            >
              Smooth Vertices
            </button>
            <button
              onClick={() => props.onEditCommand('resetMesh')}
              className="px-2 py-1 text-left text-[11px] rounded bg-[#2f2f2f] hover:bg-[#b91c1c] text-[#d1d5db]"
            >
              Reset Base
            </button>
          </div>
        )}

        {interactionMode === 'sculpt' && (
          <div className="bg-[#252525]/95 border border-[#3a3a3a] rounded p-2 flex flex-col gap-2 shadow-lg w-40">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#f59e0b] pb-1 border-b border-[#343434]">
              <Paintbrush className="w-3.5 h-3.5" /> Sculpt Brushes
            </div>
            <div className="grid grid-cols-2 gap-1">
              {SCULPT_BRUSHES.map((b) => (
                <button
                  key={b.id}
                  onClick={() => props.onUpdateSculpt({ brush: b.id })}
                  className={`px-2 py-1 rounded text-[11px] text-left transition-colors ${
                    sculptSettings.brush === b.id
                      ? 'bg-[#e57324] text-[#141414] font-semibold'
                      : 'bg-[#2f2f2f] text-[#d4d4d4] hover:bg-[#3a3a3a]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 pt-1 border-t border-[#343434]">
              <div className="flex justify-between text-[10px] text-[#b0b0b0]">
                <span>Radius</span>
                <span className="font-mono-tabular">{sculptSettings.radius.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.4}
                step={0.05}
                value={sculptSettings.radius}
                onChange={(e) => props.onUpdateSculpt({ radius: Number(e.target.value) })}
                className="w-full studio-slider"
              />

              <div className="flex justify-between text-[10px] text-[#b0b0b0]">
                <span>Strength</span>
                <span className="font-mono-tabular">{sculptSettings.strength.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1.5}
                step={0.05}
                value={sculptSettings.strength}
                onChange={(e) => props.onUpdateSculpt({ strength: Number(e.target.value) })}
                className="w-full studio-slider"
              />

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-[11px] text-[#d4d4d4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sculptSettings.symmetryX}
                    onChange={(e) => props.onUpdateSculpt({ symmetryX: e.target.checked })}
                    className="accent-[#e57324]"
                  />
                  Mirror X
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-[#d4d4d4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sculptSettings.invert}
                    onChange={(e) => props.onUpdateSculpt({ invert: e.target.checked })}
                    className="accent-[#e57324]"
                  />
                  Invert
                </label>
              </div>
            </div>
          </div>
        )}

        {interactionMode === 'pose' && (
          <div className="bg-[#252525]/95 border border-[#3a3a3a] rounded p-2 flex flex-col gap-1.5 shadow-lg w-36">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#38bdf8] pb-1 border-b border-[#343434]">
              <Wand2 className="w-3.5 h-3.5" /> Pose Library
            </div>
            {Object.keys(CHARACTER_POSE_PRESETS).map((preset) => (
              <button
                key={preset}
                onClick={() => props.onApplyPosePreset(preset)}
                className="px-2 py-1 text-left text-[11px] rounded bg-[#2f2f2f] hover:bg-[#4772b3] text-[#e5e5e5]"
              >
                {preset}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Top-Right Axis Navigation Gizmo & Quick View Buttons */}
      <div className="absolute top-10 right-2.5 flex flex-col items-end gap-1.5 z-20 pointer-events-auto">
        <div className="bg-[#252525]/95 border border-[#3a3a3a] rounded p-1.5 grid grid-cols-3 gap-1 shadow-lg">
          <button
            onClick={() => props.onCameraPreset('right')}
            className="w-6 h-6 rounded bg-[#332222] hover:bg-[#ef4444] text-[#fca5a5] hover:text-white text-[10px] font-bold"
            title="Right View (+X)"
          >
            +X
          </button>
          <button
            onClick={() => props.onCameraPreset('top')}
            className="w-6 h-6 rounded bg-[#223322] hover:bg-[#22c55e] text-[#86efac] hover:text-white text-[10px] font-bold"
            title="Top View (+Y)"
          >
            +Y
          </button>
          <button
            onClick={() => props.onCameraPreset('front')}
            className="w-6 h-6 rounded bg-[#22283a] hover:bg-[#3b82f6] text-[#93c5fd] hover:text-white text-[10px] font-bold"
            title="Front View (+Z)"
          >
            +Z
          </button>
          <button
            onClick={() => props.onCameraPreset('left')}
            className="w-6 h-6 rounded bg-[#2c2c2c] hover:bg-[#444] text-[#b0b0b0] text-[10px] font-mono-tabular"
            title="Left View (-X)"
          >
            -X
          </button>
          <button
            onClick={() => props.onCameraPreset('bottom')}
            className="w-6 h-6 rounded bg-[#2c2c2c] hover:bg-[#444] text-[#b0b0b0] text-[10px] font-mono-tabular"
            title="Bottom View (-Y)"
          >
            -Y
          </button>
          <button
            onClick={() => props.onCameraPreset('back')}
            className="w-6 h-6 rounded bg-[#2c2c2c] hover:bg-[#444] text-[#b0b0b0] text-[10px] font-mono-tabular"
            title="Back View (-Z)"
          >
            -Z
          </button>
        </div>

        <div className="bg-[#252525]/95 border border-[#3a3a3a] rounded p-1 flex flex-col gap-1 shadow-lg">
          <button
            onClick={() => props.onCameraPreset('camera')}
            title="Snap to Scene Camera (Numpad 0)"
            className="w-7 h-7 rounded flex items-center justify-center text-[#cccccc] hover:bg-[#363636] hover:text-white"
          >
            <Video className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => props.onUpdateViewport({ isOrthographic: !viewportSettings.isOrthographic })}
            title="Toggle Perspective / Orthographic"
            className={`w-7 h-7 rounded flex items-center justify-center ${
              viewportSettings.isOrthographic ? 'bg-[#4772b3] text-white' : 'text-[#cccccc] hover:bg-[#363636]'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => props.onCameraPreset('frame')}
            title="Frame Selected Object (F)"
            className="w-7 h-7 rounded flex items-center justify-center text-[#cccccc] hover:bg-[#363636] hover:text-white"
          >
            <Focus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </>
  );
}
