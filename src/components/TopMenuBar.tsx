import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Copy,
  Download,
  FilePlus2,
  Film,
  FolderOpen,
  Layers,
  Plus,
  Redo2,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  LightKind,
  MeshPrimitiveType,
  RigPresetType,
  WorkspaceTab,
} from '../types/studio';
import { CameraViewPreset } from './Viewport3D';

interface TopMenuBarProps {
  workspace: WorkspaceTab;
  onChangeWorkspace: (tab: WorkspaceTab) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNewScene: (preset: 'studio' | 'character' | 'automotive' | 'outdoor') => void;
  onSaveProject: () => void;
  onLoadProjectFile: (file: File) => void;
  onImportModelFile: (file: File) => void;
  onExportGLB: () => void;
  onExportOBJ: () => void;
  onExportBlenderPy: () => void;
  onRenderImage: () => void;
  onRenderVideo: () => void;
  isEncodingVideo: boolean;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onAddMesh: (primitive: MeshPrimitiveType) => void;
  onAddRig: (preset: RigPresetType) => void;
  onAddLight: (kind: LightKind) => void;
  onAddCamera: () => void;
  onAddEmpty: () => void;
  onCameraPreset: (preset: CameraViewPreset) => void;
  onToggleOrtho: () => void;
  aiBarOpen: boolean;
  onToggleAiBar: () => void;
}

const WORKSPACES: { id: WorkspaceTab; label: string }[] = [
  { id: 'Layout', label: 'Layout' },
  { id: 'Modeling', label: 'Modeling' },
  { id: 'Sculpting', label: 'Sculpting' },
  { id: 'Shading', label: 'Shading' },
  { id: 'Animation', label: 'Animation' },
  { id: 'Cinema', label: 'Cinema' },
  { id: 'Pipeline', label: 'Pipeline' },
  { id: 'Game2D', label: '2D/2.5D Games' },
  { id: 'Elden22D', label: 'Elden 2.2D' },
  { id: 'Spider25D', label: 'Spider-Man 2.5D' },
  { id: 'Fighter2D', label: 'Heroes Fighter' },
  { id: 'Bleach3D', label: 'Soul Quest 3D' },
  { id: 'Bleach25D', label: 'Soul Quest 2.5D' },
  { id: 'SteamExport', label: 'Steam Export' },
];

export function TopMenuBar(props: TopMenuBarProps) {
  const [openMenu, setOpenMenu] = useState<'file' | 'edit' | 'add' | 'view' | 'render' | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);
  const modelInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDocClick);
    return () => window.removeEventListener('mousedown', onDocClick);
  }, []);

  const closeAnd = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  return (
    <header
      ref={menuRef}
      className="h-9 bg-[#1d1d1d] border-b border-[#111111] flex items-center justify-between px-2.5 gap-4 shrink-0 z-30"
    >
      {/* Left: Brand + Blender Menus */}
      <div className="flex items-center gap-1 min-w-0">
        <div className="flex items-center gap-1.5 pr-2.5 mr-1 border-r border-[#303030] shrink-0" title="BlendForge Studio — developed by slimani salim">
          <img
            src="./logo.svg"
            alt="BlendForge Studio Logo"
            className="w-5 h-5 rounded-sm shrink-0"
          />
          <span className="font-semibold text-[12px] tracking-tight text-[#f0f0f0] whitespace-nowrap">
            BlendForge Studio
          </span>
          <span className="hidden xl:inline text-[9px] font-medium tracking-wide text-[#9ca3af] border-l border-[#343434] pl-1.5 whitespace-nowrap">
            developed by slimani salim
          </span>
        </div>

        {props.workspace !== 'Game2D' && props.workspace !== 'Elden22D' && props.workspace !== 'Spider25D' && props.workspace !== 'Fighter2D' && props.workspace !== 'Bleach3D' && props.workspace !== 'Bleach25D' && props.workspace !== 'SteamExport' && (
          <>
            {/* File Menu */}
            <div className="relative">
              <button
                onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                  openMenu === 'file' ? 'bg-[#363636] text-white' : 'text-[#cccccc] hover:bg-[#2b2b2b]'
                }`}
              >
                File
              </button>
              {openMenu === 'file' && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-[#262626] border border-[#3c3c3c] rounded shadow-xl py-1 z-50">
                  <div className="px-2.5 py-1 text-[10px] font-semibold text-[#8c8c8c]">New Scene Template</div>
                  <button
                    onClick={() => closeAnd(() => props.onNewScene('studio'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" /> Studio Character & Sculpt
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onNewScene('character'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Layers className="w-3.5 h-3.5" /> Character Duo Stage
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onNewScene('automotive'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Layers className="w-3.5 h-3.5" /> Automotive Showroom
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onNewScene('outdoor'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Layers className="w-3.5 h-3.5" /> Outdoor Nature Grove
                  </button>
                  <div className="my-1 border-t border-[#383838]" />
                  <button
                    onClick={() => closeAnd(() => projectInputRef.current?.click())}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> Open Project (.json)
                  </button>
                  <button
                    onClick={() => closeAnd(props.onSaveProject)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Project (.json)
                  </button>
                  <div className="my-1 border-t border-[#383838]" />
                  <button
                    onClick={() => closeAnd(() => modelInputRef.current?.click())}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Upload className="w-3.5 h-3.5" /> Import 3D Model (.glb / .obj)
                  </button>
                  <button
                    onClick={() => closeAnd(props.onExportGLB)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Scene (.glb)
                  </button>
                  <button
                    onClick={() => closeAnd(props.onExportOBJ)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Mesh (.obj)
                  </button>
                  <button
                    onClick={() => closeAnd(props.onExportBlenderPy)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5 text-[#e57324]" /> Export Blender Script (.py)
                  </button>
                </div>
              )}
            </div>

            {/* Edit Menu */}
            <div className="relative">
              <button
                onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                  openMenu === 'edit' ? 'bg-[#363636] text-white' : 'text-[#cccccc] hover:bg-[#2b2b2b]'
                }`}
              >
                Edit
              </button>
              {openMenu === 'edit' && (
                <div className="absolute left-0 top-full mt-1 w-52 bg-[#262626] border border-[#3c3c3c] rounded shadow-xl py-1 z-50">
                  <button
                    disabled={!props.canUndo}
                    onClick={() => closeAnd(props.onUndo)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white disabled:opacity-40 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2"><Undo2 className="w-3.5 h-3.5" /> Undo</span>
                    <span className="text-[10px] text-[#999999] font-mono-tabular">Ctrl+Z</span>
                  </button>
                  <button
                    disabled={!props.canRedo}
                    onClick={() => closeAnd(props.onRedo)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white disabled:opacity-40 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2"><Redo2 className="w-3.5 h-3.5" /> Redo</span>
                    <span className="text-[10px] text-[#999999] font-mono-tabular">Ctrl+Y</span>
                  </button>
                  <div className="my-1 border-t border-[#383838]" />
                  <button
                    onClick={() => closeAnd(props.onDuplicateSelected)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5" /> Duplicate</span>
                    <span className="text-[10px] text-[#999999] font-mono-tabular">Shift+D</span>
                  </button>
                  <button
                    onClick={() => closeAnd(props.onDeleteSelected)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#b91c1c] hover:text-white flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2"><Trash2 className="w-3.5 h-3.5" /> Delete Object</span>
                    <span className="text-[10px] text-[#999999] font-mono-tabular">Del</span>
                  </button>
                </div>
              )}
            </div>

            {/* Add Menu */}
            <div className="relative">
              <button
                onClick={() => setOpenMenu(openMenu === 'add' ? null : 'add')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
                  openMenu === 'add' ? 'bg-[#363636] text-white' : 'text-[#cccccc] hover:bg-[#2b2b2b]'
                }`}
              >
                <Plus className="w-3 h-3" /> Add <ChevronDown className="w-3 h-3 opacity-70" />
              </button>
              {openMenu === 'add' && (
                <div className="absolute left-0 top-full mt-1 w-64 max-h-[75vh] overflow-y-auto bg-[#262626] border border-[#3c3c3c] rounded shadow-xl py-1.5 z-50">
                  <div className="px-3 py-1 text-[10px] font-semibold text-[#9ca3af]">Mesh Primitives</div>
                  <div className="grid grid-cols-2 gap-0.5 px-1.5">
                    {(
                      [
                        ['cube', 'Cube'],
                        ['sphere', 'UV Sphere'],
                        ['icosphere', 'Ico Sphere'],
                        ['cylinder', 'Cylinder'],
                        ['cone', 'Cone'],
                        ['torus', 'Torus'],
                        ['plane', 'Plane'],
                        ['torusKnot', 'Torus Knot'],
                        ['gear', 'Precision Gear'],
                        ['monkey', 'Suzanne Head'],
                      ] as [MeshPrimitiveType, string][]
                    ).map(([prim, label]) => (
                      <button
                        key={prim}
                        onClick={() => closeAnd(() => props.onAddMesh(prim))}
                        className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white truncate"
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="my-1.5 border-t border-[#383838]" />
                  <div className="px-3 py-1 text-[10px] font-semibold text-[#9ca3af]">Composite Props</div>
                  <div className="grid grid-cols-2 gap-0.5 px-1.5">
                    <button
                      onClick={() => closeAnd(() => props.onAddMesh('tree'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Stylized Tree
                    </button>
                    <button
                      onClick={() => closeAnd(() => props.onAddMesh('car'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Concept Car
                    </button>
                    <button
                      onClick={() => closeAnd(() => props.onAddMesh('lamp'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Studio Lamp
                    </button>
                    <button
                      onClick={() => closeAnd(() => props.onAddMesh('archColumn'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Arch Column
                    </button>
                  </div>

                  <div className="my-1.5 border-t border-[#383838]" />
                  <div className="px-3 py-1 text-[10px] font-semibold text-[#9ca3af]">Character Rigs (Armature)</div>
                  <button
                    onClick={() => closeAnd(() => props.onAddRig('humanoid'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white"
                  >
                    Humanoid Character Rig
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onAddRig('mech'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white"
                  >
                    Sci-Fi Mech Rig
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onAddRig('creature'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white"
                  >
                    Stylized Creature Rig
                  </button>

                  <div className="my-1.5 border-t border-[#383838]" />
                  <div className="px-3 py-1 text-[10px] font-semibold text-[#9ca3af]">Lights & Scene Nodes</div>
                  <div className="grid grid-cols-2 gap-0.5 px-1.5">
                    <button
                      onClick={() => closeAnd(() => props.onAddLight('point'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Point Light
                    </button>
                    <button
                      onClick={() => closeAnd(() => props.onAddLight('directional'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Sun Light
                    </button>
                    <button
                      onClick={() => closeAnd(() => props.onAddLight('spot'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Spot Light
                    </button>
                    <button
                      onClick={() => closeAnd(() => props.onAddLight('area'))}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Area Light
                    </button>
                    <button
                      onClick={() => closeAnd(props.onAddCamera)}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Camera
                    </button>
                    <button
                      onClick={() => closeAnd(props.onAddEmpty)}
                      className="px-2 py-1.5 text-left text-[11px] rounded hover:bg-[#4772b3] hover:text-white"
                    >
                      Empty Axis
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Viewport Menu */}
            <div className="relative">
              <button
                onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                  openMenu === 'view' ? 'bg-[#363636] text-white' : 'text-[#cccccc] hover:bg-[#2b2b2b]'
                }`}
              >
                Viewport
              </button>
              {openMenu === 'view' && (
                <div className="absolute left-0 top-full mt-1 w-48 bg-[#262626] border border-[#3c3c3c] rounded shadow-xl py-1 z-50">
                  <button
                    onClick={() => closeAnd(() => props.onCameraPreset('frame'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex justify-between"
                  >
                    <span>Frame Selected</span>
                    <span className="text-[10px] text-[#999] font-mono-tabular">F</span>
                  </button>
                  <button
                    onClick={() => closeAnd(props.onToggleOrtho)}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white flex justify-between"
                  >
                    <span>Persp / Orthographic</span>
                    <span className="text-[10px] text-[#999] font-mono-tabular">5</span>
                  </button>
                  <div className="my-1 border-t border-[#383838]" />
                  <button
                    onClick={() => closeAnd(() => props.onCameraPreset('front'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white"
                  >
                    Front View (Numpad 1)
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onCameraPreset('right'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white"
                  >
                    Right View (Numpad 3)
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onCameraPreset('top'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white"
                  >
                    Top View (Numpad 7)
                  </button>
                  <button
                    onClick={() => closeAnd(() => props.onCameraPreset('camera'))}
                    className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-[#4772b3] hover:text-white"
                  >
                    Active Camera (Numpad 0)
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Workspace Switcher Tabs (Blender-style top bar tabs) */}
        <div className="flex items-center gap-0.5 ml-2 pl-2 border-l border-[#303030] overflow-x-auto">
          {WORKSPACES.map((tab) => {
            const active = props.workspace === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => props.onChangeWorkspace(tab.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#4772b3] text-white'
                    : 'text-[#b5b5b5] hover:text-white hover:bg-[#2a2a2a]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: AI Director Toggle, Quick History & Render Action */}
      {props.workspace !== 'Game2D' && props.workspace !== 'Elden22D' && props.workspace !== 'Spider25D' && props.workspace !== 'Fighter2D' && props.workspace !== 'Bleach3D' && props.workspace !== 'Bleach25D' && props.workspace !== 'SteamExport' ? (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={props.onToggleAiBar}
            title="Toggle AI Director Command Bar"
            className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              props.aiBarOpen
                ? 'bg-[#4772b3] text-white'
                : 'bg-[#2a2a2a] text-[#cccccc] hover:bg-[#363636]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#f59e0b]" />
            AI Studio
          </button>
          <button
            onClick={props.onUndo}
            disabled={!props.canUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded text-[#cccccc] hover:bg-[#2e2e2e] disabled:opacity-35 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={props.onRedo}
            disabled={!props.canRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded text-[#cccccc] hover:bg-[#2e2e2e] disabled:opacity-35 transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={props.onRenderImage}
            className="ml-1 px-2.5 py-1 rounded bg-[#2d3139] hover:bg-[#3a3f4a] text-[#f3f4f6] font-medium text-[11px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            Render Still
          </button>
          <button
            onClick={props.onRenderVideo}
            disabled={props.isEncodingVideo}
            className="px-3 py-1 rounded bg-[#e57324] hover:bg-[#f08338] disabled:opacity-50 text-[#141414] font-semibold text-[11px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Film className="w-3.5 h-3.5" />
            {props.isEncodingVideo ? 'Rendering Video...' : 'Render Video'}
          </button>
        </div>
      ) : (
        <div className="text-[11px] font-medium text-[#9ca3af] shrink-0">
          {props.workspace === 'Elden22D'
            ? 'Elden 2.2D Dark-Fantasy Suite'
            : props.workspace === 'Spider25D'
              ? 'Spider-Man 2.5D Play Studio'
              : props.workspace === 'Fighter2D'
                ? 'Heroes Fighter Arena'
                : props.workspace === 'Bleach3D'
                  ? 'Soul Quest 3D Open World'
                  : props.workspace === 'Bleach25D'
                    ? 'Soul Quest 2.5D Open World'
                    : props.workspace === 'SteamExport'
                      ? 'Steam Release & Packaging'
                      : '2D & 2.5D Game Production Suite'}
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={projectInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) props.onLoadProjectFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={modelInputRef}
        type="file"
        accept=".glb,.gltf,.obj"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) props.onImportModelFile(f);
          e.target.value = '';
        }}
      />
    </header>
  );
}
