import {
  Bone,
  Box,
  Globe,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Wrench,
} from 'lucide-react';
import { CHARACTER_POSE_PRESETS, RIG_BONE_NAMES } from '../engine/characterBuilder';
import { nextId } from '../engine/defaultScene';
import {
  LightKind,
  ModifierItem,
  ModifierType,
  PrincipledMaterial,
  ProceduralTextureType,
  PropertiesTab,
  SceneObjectData,
  WorldSettings,
} from '../types/studio';

interface PropertiesPanelProps {
  activeTab: PropertiesTab;
  onChangeTab: (tab: PropertiesTab) => void;
  selectedObject: SceneObjectData | null;
  selectedBone: string | null;
  worldSettings: WorldSettings;
  onSelectBone: (boneName: string | null) => void;
  onUpdateObject: (id: string, patch: Partial<SceneObjectData>) => void;
  onUpdateMaterial: (id: string, patch: Partial<PrincipledMaterial>) => void;
  onUpdateWorld: (patch: Partial<WorldSettings>) => void;
  onApplyPosePreset: (presetName: string) => void;
  onInsertKeyframe: () => void;
}

const MATERIAL_PRESETS: { label: string; patch: Partial<PrincipledMaterial> }[] = [
  {
    label: 'Pixar Subsurface Skin',
    patch: { baseColor: '#f2b89b', metallic: 0.0, roughness: 0.48, sheen: 0.55, sheenColor: '#ffd6c2', clearcoat: 0.08, transmission: 0, textureType: 'none' },
  },
  {
    label: 'Animated Toy Gloss',
    patch: { baseColor: '#e04f3e', metallic: 0.05, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.06, sheen: 0, transmission: 0, textureType: 'none' },
  },
  {
    label: 'Velvet Groom',
    patch: { baseColor: '#4c3a7a', metallic: 0.0, roughness: 0.88, sheen: 0.9, sheenColor: '#c4b5fd', clearcoat: 0, transmission: 0, textureType: 'fabric' },
  },
  {
    label: 'Hero Brushed Alloy',
    patch: { baseColor: '#c2c8d1', metallic: 0.94, roughness: 0.22, clearcoat: 0.15, transmission: 0, textureType: 'brushedMetal' },
  },
  {
    label: '24K Royal Gold',
    patch: { baseColor: '#e6b84d', metallic: 0.96, roughness: 0.18, clearcoat: 0.25, transmission: 0, textureType: 'none' },
  },
  {
    label: 'Enchanted Crystal',
    patch: { baseColor: '#c4f1ff', metallic: 0.0, roughness: 0.04, ior: 1.56, transmission: 0.95, clearcoat: 1.0, emissionColor: '#38bdf8', emissionStrength: 0.35, textureType: 'none' },
  },
  {
    label: 'Car Lacquer',
    patch: { baseColor: '#c92a2a', metallic: 0.72, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05, transmission: 0, textureType: 'none' },
  },
  {
    label: 'Walnut Set Wood',
    patch: { baseColor: '#b88356', metallic: 0.0, roughness: 0.58, clearcoat: 0.15, textureType: 'wood', textureScale: 2 },
  },
];

export function PropertiesPanel(props: PropertiesPanelProps) {
  const { activeTab, selectedObject, selectedBone, worldSettings } = props;

  const tabs: { id: PropertiesTab; label: string; Icon: typeof Box }[] = [
    { id: 'object', label: 'Object', Icon: Box },
    { id: 'modifiers', label: 'Modifiers', Icon: Wrench },
    { id: 'material', label: 'Material', Icon: Palette },
    { id: 'data', label: 'Rig / Data', Icon: selectedObject?.kind === 'rig' ? Bone : Sliders },
    { id: 'world', label: 'World / Render', Icon: Globe },
  ];

  const addModifier = (type: ModifierType) => {
    if (!selectedObject) return;
    const labels: Record<ModifierType, string> = {
      subdivision: 'Subdivision Surface',
      mirror: 'Mirror',
      array: 'Array',
      displace: 'Displace Wave',
      twist: 'Simple Deform: Twist',
      taper: 'Simple Deform: Taper',
      wireframe: 'Wireframe',
    };
    const item: ModifierItem = {
      id: nextId('mod'),
      type,
      name: labels[type],
      enabled: true,
      levels: 1,
      axisX: true,
      axisY: false,
      axisZ: false,
      mirrorOffset: 0,
      count: 3,
      offsetX: 2.1,
      offsetY: 0,
      offsetZ: 0,
      strength: 0.18,
      frequency: 2.5,
      angle: 65,
      factor: 0.45,
    };
    props.onUpdateObject(selectedObject.id, {
      modifiers: [...selectedObject.modifiers, item],
    });
  };

  const updateModifier = (modId: string, patch: Partial<ModifierItem>) => {
    if (!selectedObject) return;
    props.onUpdateObject(selectedObject.id, {
      modifiers: selectedObject.modifiers.map((m) => (m.id === modId ? { ...m, ...patch } : m)),
    });
  };

  const removeModifier = (modId: string) => {
    if (!selectedObject) return;
    props.onUpdateObject(selectedObject.id, {
      modifiers: selectedObject.modifiers.filter((m) => m.id !== modId),
    });
  };

  return (
    <section className="flex flex-1 min-h-0 bg-[#232323]">
      {/* Left Vertical Blender Property Tab Strip */}
      <div className="w-9 bg-[#1b1b1b] border-r border-[#111111] flex flex-col items-center py-1.5 gap-1 shrink-0">
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => props.onChangeTab(id)}
              title={label}
              className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
                active
                  ? 'bg-[#4772b3] text-white'
                  : 'text-[#8e8e8e] hover:text-white hover:bg-[#2b2b2b]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          );
        })}
      </div>

      {/* Main Property Inspector Content */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        {activeTab !== 'world' && !selectedObject && (
          <div className="py-8 text-center text-[#8c8c8c] text-[11px]">
            Select an object in the 3D Viewport or Outliner to inspect its properties.
          </div>
        )}

        {/* 1. OBJECT PROPERTIES */}
        {activeTab === 'object' && selectedObject && (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#323232] pb-1.5">
              <span className="text-[11px] font-semibold text-[#e6e6e6]">Object Properties</span>
              <button
                onClick={() =>
                  props.onUpdateObject(selectedObject.id, {
                    position: [0, 0, 0],
                    rotation: [0, 0, 0],
                    scale: [1, 1, 1],
                  })
                }
                title="Reset All Transforms"
                className="text-[10px] px-1.5 py-0.5 rounded bg-[#2f2f2f] hover:bg-[#3d3d3d] text-[#cccccc] flex items-center gap-1"
              >
                <RotateCcw className="w-2.5 h-2.5" /> Reset
              </button>
            </div>

            <div>
              <label className="block text-[10px] text-[#9ca3af] mb-1">Object Name</label>
              <input
                type="text"
                value={selectedObject.name}
                onChange={(e) => props.onUpdateObject(selectedObject.id, { name: e.target.value })}
                className="w-full bg-[#181818] border border-[#363636] rounded px-2 py-1 text-[11px] text-white outline-none focus:border-[#4772b3]"
              />
            </div>

            {/* Transform Vectors */}
            {(
              [
                ['Location (m)', 'position', 0.1],
                ['Rotation (°)', 'rotation', 1],
                ['Scale', 'scale', 0.05],
              ] as [string, 'position' | 'rotation' | 'scale', number][]
            ).map(([label, key, step]) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-[#a3a3a3]">{label}</span>
                  <button
                    onClick={props.onInsertKeyframe}
                    title="Insert Keyframe (I)"
                    className="text-[10px] text-[#f59e0b] hover:underline"
                  >
                    + Keyframe
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                    <div
                      key={axis}
                      className="flex items-center bg-[#191919] border border-[#353535] rounded px-1.5 py-0.5"
                    >
                      <span
                        className={`text-[10px] font-bold mr-1 ${
                          idx === 0 ? 'text-[#f87171]' : idx === 1 ? 'text-[#4ade80]' : 'text-[#60a5fa]'
                        }`}
                      >
                        {axis}
                      </span>
                      <input
                        type="number"
                        step={step}
                        value={Number(selectedObject[key][idx].toFixed(3))}
                        onChange={(e) => {
                          const next = [...selectedObject[key]] as [number, number, number];
                          next[idx] = Number(e.target.value) || 0;
                          props.onUpdateObject(selectedObject.id, { [key]: next });
                        }}
                        className="w-full bg-transparent text-right text-[11px] font-mono-tabular text-[#ececec] outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-[#323232] grid grid-cols-2 gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedObject.visible}
                  onChange={(e) => props.onUpdateObject(selectedObject.id, { visible: e.target.checked })}
                  className="accent-[#4772b3]"
                />
                Viewport Visible
              </label>
              <label className="flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedObject.renderVisible}
                  onChange={(e) => props.onUpdateObject(selectedObject.id, { renderVisible: e.target.checked })}
                  className="accent-[#4772b3]"
                />
                Show in Render
              </label>
            </div>
          </div>
        )}

        {/* 2. MODIFIERS STACK */}
        {activeTab === 'modifiers' && selectedObject && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#323232] pb-1.5">
              <span className="text-[11px] font-semibold text-[#e6e6e6]">Modifier Stack</span>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) addModifier(e.target.value as ModifierType);
                }}
                disabled={selectedObject.kind !== 'mesh'}
                className="bg-[#4772b3] hover:bg-[#5784c7] disabled:opacity-40 text-white text-[11px] font-medium rounded px-2 py-0.5 outline-none cursor-pointer"
              >
                <option value="">+ Add Modifier</option>
                <option value="subdivision">Subdivision Surface</option>
                <option value="mirror">Mirror (X / Y / Z)</option>
                <option value="array">Array</option>
                <option value="displace">Displace Wave</option>
                <option value="twist">Simple Deform (Twist)</option>
                <option value="taper">Simple Deform (Taper)</option>
              </select>
            </div>

            {selectedObject.kind !== 'mesh' ? (
              <p className="text-[11px] text-[#9ca3af]">
                Modifiers apply to Mesh objects. Select any mesh to stack non-destructive modifiers.
              </p>
            ) : selectedObject.modifiers.length === 0 ? (
              <p className="text-[11px] text-[#8c8c8c] py-4 text-center">
                No modifiers stacked. Use + Add Modifier above.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedObject.modifiers.map((mod) => (
                  <div key={mod.id} className="bg-[#1b1b1b] border border-[#343434] rounded p-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#e5e5e5] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mod.enabled}
                          onChange={(e) => updateModifier(mod.id, { enabled: e.target.checked })}
                          className="accent-[#4772b3]"
                        />
                        {mod.name}
                      </label>
                      <button
                        onClick={() => removeModifier(mod.id)}
                        className="p-0.5 text-[#9ca3af] hover:text-[#f87171]"
                        title="Remove Modifier"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {mod.type === 'subdivision' && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                          <span>Subdivision Levels</span>
                          <span className="font-mono-tabular">{mod.levels ?? 1}</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={2}
                          step={1}
                          value={mod.levels ?? 1}
                          onChange={(e) => updateModifier(mod.id, { levels: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                    )}

                    {mod.type === 'mirror' && (
                      <div className="flex items-center gap-3 text-[11px]">
                        <label className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={!!mod.axisX}
                            onChange={(e) => updateModifier(mod.id, { axisX: e.target.checked })}
                            className="accent-[#4772b3]"
                          />
                          X
                        </label>
                        <label className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={!!mod.axisY}
                            onChange={(e) => updateModifier(mod.id, { axisY: e.target.checked })}
                            className="accent-[#4772b3]"
                          />
                          Y
                        </label>
                        <label className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={!!mod.axisZ}
                            onChange={(e) => updateModifier(mod.id, { axisZ: e.target.checked })}
                            className="accent-[#4772b3]"
                          />
                          Z
                        </label>
                      </div>
                    )}

                    {mod.type === 'array' && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                          <span>Count</span>
                          <span className="font-mono-tabular">{mod.count ?? 3}</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={12}
                          step={1}
                          value={mod.count ?? 3}
                          onChange={(e) => updateModifier(mod.id, { count: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                        <div className="grid grid-cols-3 gap-1">
                          {(['offsetX', 'offsetY', 'offsetZ'] as const).map((k, i) => (
                            <div key={k} className="bg-[#242424] rounded px-1.5 py-0.5 flex items-center">
                              <span className="text-[10px] text-[#888] mr-1">{['X', 'Y', 'Z'][i]}</span>
                              <input
                                type="number"
                                step={0.2}
                                value={mod[k] ?? 0}
                                onChange={(e) => updateModifier(mod.id, { [k]: Number(e.target.value) || 0 })}
                                className="w-full bg-transparent text-right text-[11px] font-mono-tabular outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {mod.type === 'displace' && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                          <span>Strength</span>
                          <span className="font-mono-tabular">{(mod.strength ?? 0.2).toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={-0.6}
                          max={0.8}
                          step={0.02}
                          value={mod.strength ?? 0.2}
                          onChange={(e) => updateModifier(mod.id, { strength: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                        <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                          <span>Frequency</span>
                          <span className="font-mono-tabular">{(mod.frequency ?? 2.5).toFixed(1)}</span>
                        </div>
                        <input
                          type="range"
                          min={0.5}
                          max={8}
                          step={0.2}
                          value={mod.frequency ?? 2.5}
                          onChange={(e) => updateModifier(mod.id, { frequency: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                    )}

                    {mod.type === 'twist' && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                          <span>Twist Angle (°)</span>
                          <span className="font-mono-tabular">{mod.angle ?? 65}°</span>
                        </div>
                        <input
                          type="range"
                          min={-360}
                          max={360}
                          step={5}
                          value={mod.angle ?? 65}
                          onChange={(e) => updateModifier(mod.id, { angle: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                    )}

                    {mod.type === 'taper' && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                          <span>Taper Factor</span>
                          <span className="font-mono-tabular">{(mod.factor ?? 0.45).toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={-1.2}
                          max={1.5}
                          step={0.05}
                          value={mod.factor ?? 0.45}
                          onChange={(e) => updateModifier(mod.id, { factor: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. MATERIAL PROPERTIES (PRINCIPLED BSDF) */}
        {activeTab === 'material' && selectedObject && (
          <div className="space-y-3">
            <div className="border-b border-[#323232] pb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#e6e6e6]">Principled BSDF Shader</span>
            </div>

            {/* Shader Presets */}
            <div>
              <div className="text-[10px] text-[#9ca3af] mb-1">Material Library Presets</div>
              <div className="grid grid-cols-2 gap-1">
                {MATERIAL_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => props.onUpdateMaterial(selectedObject.id, p.patch)}
                    className="px-2 py-1 rounded bg-[#1b1b1b] hover:bg-[#323232] border border-[#323232] text-left text-[10px] text-[#d4d4d4] flex items-center gap-1.5 truncate"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                      style={{ backgroundColor: p.patch.baseColor }}
                    />
                    <span className="truncate">{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Base Color & Emission */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#a3a3a3] mb-1">Base Color</label>
                <div className="flex items-center gap-1.5 bg-[#181818] border border-[#343434] rounded p-1">
                  <input
                    type="color"
                    value={selectedObject.material.baseColor}
                    onChange={(e) => props.onUpdateMaterial(selectedObject.id, { baseColor: e.target.value })}
                    className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono-tabular text-[#cccccc]">
                    {selectedObject.material.baseColor}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-[#a3a3a3] mb-1">Emission Color</label>
                <div className="flex items-center gap-1.5 bg-[#181818] border border-[#343434] rounded p-1">
                  <input
                    type="color"
                    value={selectedObject.material.emissionColor}
                    onChange={(e) => props.onUpdateMaterial(selectedObject.id, { emissionColor: e.target.value })}
                    className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono-tabular text-[#cccccc]">
                    {selectedObject.material.emissionColor}
                  </span>
                </div>
              </div>
            </div>

            {/* PBR Sliders */}
            {(
              [
                ['Metallic', 'metallic', 0, 1, 0.02],
                ['Roughness', 'roughness', 0, 1, 0.02],
                ['IOR', 'ior', 1.0, 2.4, 0.02],
                ['Transmission (Glass)', 'transmission', 0, 1, 0.02],
                ['Clearcoat', 'clearcoat', 0, 1, 0.02],
                ['Sheen', 'sheen', 0, 1, 0.02],
                ['Emission Strength', 'emissionStrength', 0, 5, 0.1],
                ['Alpha / Opacity', 'opacity', 0.1, 1, 0.02],
              ] as [string, keyof PrincipledMaterial, number, number, number][]
            ).map(([label, key, min, max, step]) => (
              <div key={key} className="space-y-0.5">
                <div className="flex justify-between text-[10px] text-[#b0b0b0]">
                  <span>{label}</span>
                  <span className="font-mono-tabular">
                    {Number(selectedObject.material[key]).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={Number(selectedObject.material[key])}
                  onChange={(e) =>
                    props.onUpdateMaterial(selectedObject.id, { [key]: Number(e.target.value) })
                  }
                  className="w-full studio-slider"
                />
              </div>
            ))}

            {/* Procedural Texture Node */}
            <div className="pt-2 border-t border-[#323232] space-y-2">
              <label className="block text-[10px] font-semibold text-[#a3a3a3]">
                Procedural Texture Map
              </label>
              <select
                value={selectedObject.material.textureType}
                onChange={(e) =>
                  props.onUpdateMaterial(selectedObject.id, {
                    textureType: e.target.value as ProceduralTextureType,
                  })
                }
                className="w-full bg-[#181818] border border-[#363636] rounded px-2 py-1 text-[11px] text-white outline-none"
              >
                <option value="none">None (Solid Color)</option>
                <option value="checker">UV Checkerboard</option>
                <option value="wood">Oak / Walnut Grain</option>
                <option value="brushedMetal">Anisotropic Brushed Metal</option>
                <option value="marble">Veined Marble</option>
                <option value="brick">Masonry Brick</option>
                <option value="carbon">Carbon Fiber Weave</option>
                <option value="grid">Technical Grid</option>
                <option value="fabric">Woven Fabric</option>
              </select>

              {selectedObject.material.textureType !== 'none' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                      <span>UV Scale</span>
                      <span className="font-mono-tabular">{selectedObject.material.textureScale}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={0.5}
                      value={selectedObject.material.textureScale}
                      onChange={(e) =>
                        props.onUpdateMaterial(selectedObject.id, { textureScale: Number(e.target.value) })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                      <span>Bump</span>
                      <span className="font-mono-tabular">{selectedObject.material.bumpScale.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.2}
                      step={0.01}
                      value={selectedObject.material.bumpScale}
                      onChange={(e) =>
                        props.onUpdateMaterial(selectedObject.id, { bumpScale: Number(e.target.value) })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedObject.material.flatShading}
                    onChange={(e) =>
                      props.onUpdateMaterial(selectedObject.id, { flatShading: e.target.checked })
                    }
                    className="accent-[#4772b3]"
                  />
                  Flat Shading
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedObject.material.wireframe}
                    onChange={(e) =>
                      props.onUpdateMaterial(selectedObject.id, { wireframe: e.target.checked })
                    }
                    className="accent-[#4772b3]"
                  />
                  Wireframe
                </label>
              </div>
            </div>
          </div>
        )}

        {/* 4. OBJECT DATA / ARMATURE RIG / LIGHT / CAMERA */}
        {activeTab === 'data' && selectedObject && (
          <div className="space-y-3">
            {selectedObject.kind === 'rig' && (
              <>
                <div className="flex items-center justify-between border-b border-[#323232] pb-1.5">
                  <span className="text-[11px] font-semibold text-[#e6e6e6]">Armature & Bone Pose</span>
                  <button
                    onClick={() => props.onApplyPosePreset('T-Pose')}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-[#2f2f2f] hover:bg-[#3d3d3d] text-[#d1d5db]"
                  >
                    Reset T-Pose
                  </button>
                </div>

                <div>
                  <div className="text-[10px] text-[#9ca3af] mb-1">Pose Presets</div>
                  <div className="flex flex-wrap gap-1">
                    {Object.keys(CHARACTER_POSE_PRESETS).map((preset) => (
                      <button
                        key={preset}
                        onClick={() => props.onApplyPosePreset(preset)}
                        className="px-2 py-1 rounded bg-[#1b1b1b] hover:bg-[#4772b3] border border-[#343434] text-[10px] text-[#e5e5e5]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-[#9ca3af] mb-1">Select Bone Joint</label>
                  <select
                    value={selectedBone ?? ''}
                    onChange={(e) => props.onSelectBone(e.target.value || null)}
                    className="w-full bg-[#181818] border border-[#363636] rounded px-2 py-1 text-[11px] text-white outline-none"
                  >
                    <option value="">-- Choose Bone --</option>
                    {RIG_BONE_NAMES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedBone && (
                  <div className="bg-[#1b1b1b] border border-[#343434] rounded p-2 space-y-2">
                    <div className="text-[11px] font-semibold text-[#38bdf8]">{selectedBone} Rotation (°)</div>
                    {(['rx', 'ry', 'rz'] as const).map((axis, idx) => {
                      const currentVal = selectedObject.bonePoses?.[selectedBone]?.[axis] ?? 0;
                      return (
                        <div key={axis} className="space-y-0.5">
                          <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                            <span>{['X Pitch', 'Y Yaw', 'Z Roll'][idx]}</span>
                            <span className="font-mono-tabular">{currentVal}°</span>
                          </div>
                          <input
                            type="range"
                            min={-150}
                            max={150}
                            step={1}
                            value={currentVal}
                            onChange={(e) => {
                              const prev = selectedObject.bonePoses ?? {};
                              const prevBone = prev[selectedBone] ?? { rx: 0, ry: 0, rz: 0 };
                              props.onUpdateObject(selectedObject.id, {
                                bonePoses: {
                                  ...prev,
                                  [selectedBone]: { ...prevBone, [axis]: Number(e.target.value) },
                                },
                              });
                            }}
                            className="w-full studio-slider"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {selectedObject.kind === 'light' && selectedObject.lightProps && (
              <div className="space-y-2.5">
                <div className="border-b border-[#323232] pb-1.5 text-[11px] font-semibold text-[#e6e6e6]">
                  Light Data Properties
                </div>
                <div>
                  <label className="block text-[10px] text-[#a3a3a3] mb-1">Light Type</label>
                  <select
                    value={selectedObject.lightProps.lightKind}
                    onChange={(e) =>
                      props.onUpdateObject(selectedObject.id, {
                        lightProps: {
                          ...selectedObject.lightProps!,
                          lightKind: e.target.value as LightKind,
                        },
                      })
                    }
                    className="w-full bg-[#181818] border border-[#363636] rounded px-2 py-1 text-[11px] text-white outline-none"
                  >
                    <option value="point">Point Light</option>
                    <option value="directional">Sun (Directional)</option>
                    <option value="spot">Spot Light</option>
                    <option value="area">Area Softbox</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-[#a3a3a3] mb-1">Light Color</label>
                  <input
                    type="color"
                    value={selectedObject.lightProps.color}
                    onChange={(e) =>
                      props.onUpdateObject(selectedObject.id, {
                        lightProps: { ...selectedObject.lightProps!, color: e.target.value },
                      })
                    }
                    className="w-full h-7 bg-[#181818] border border-[#343434] rounded cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                    <span>Power / Intensity</span>
                    <span className="font-mono-tabular">{selectedObject.lightProps.intensity.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={15}
                    step={0.2}
                    value={selectedObject.lightProps.intensity}
                    onChange={(e) =>
                      props.onUpdateObject(selectedObject.id, {
                        lightProps: { ...selectedObject.lightProps!, intensity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>

                {selectedObject.lightProps.lightKind === 'spot' && (
                  <div>
                    <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                      <span>Spot Cone Angle</span>
                      <span className="font-mono-tabular">{selectedObject.lightProps.angle}°</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={85}
                      step={1}
                      value={selectedObject.lightProps.angle}
                      onChange={(e) =>
                        props.onUpdateObject(selectedObject.id, {
                          lightProps: { ...selectedObject.lightProps!, angle: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                )}

                <label className="flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedObject.lightProps.castShadow}
                    onChange={(e) =>
                      props.onUpdateObject(selectedObject.id, {
                        lightProps: { ...selectedObject.lightProps!, castShadow: e.target.checked },
                      })
                    }
                    className="accent-[#4772b3]"
                  />
                  Cast Real-Time Shadows
                </label>
              </div>
            )}

            {selectedObject.kind === 'camera' && selectedObject.cameraProps && (
              <div className="space-y-2.5">
                <div className="border-b border-[#323232] pb-1.5 text-[11px] font-semibold text-[#e6e6e6]">
                  Camera Lens Properties
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                    <span>Field of View (°)</span>
                    <span className="font-mono-tabular">{selectedObject.cameraProps.fov}°</span>
                  </div>
                  <input
                    type="range"
                    min={18}
                    max={110}
                    step={1}
                    value={selectedObject.cameraProps.fov}
                    onChange={(e) =>
                      props.onUpdateObject(selectedObject.id, {
                        cameraProps: { ...selectedObject.cameraProps!, fov: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {selectedObject.kind === 'mesh' && (
              <div className="space-y-2">
                <div className="border-b border-[#323232] pb-1.5 text-[11px] font-semibold text-[#e6e6e6]">
                  Mesh Geometry Data
                </div>
                <div className="text-[11px] text-[#b0b0b0] space-y-1">
                  <div className="flex justify-between">
                    <span>Primitive Base</span>
                    <span className="text-white capitalize">{selectedObject.primitive ?? 'Custom'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Modifiers</span>
                    <span className="font-mono-tabular text-white">{selectedObject.modifiers.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Keyframes</span>
                    <span className="font-mono-tabular text-white">{selectedObject.keyframes.length}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. WORLD & RENDER PROPERTIES */}
        {activeTab === 'world' && (
          <div className="space-y-3">
            <div className="border-b border-[#323232] pb-1.5 text-[11px] font-semibold text-[#e6e6e6]">
              World & Render Settings
            </div>

            <div>
              <label className="block text-[10px] text-[#a3a3a3] mb-1">Viewport / Sky Background</label>
              <div className="flex items-center gap-2 bg-[#181818] border border-[#343434] rounded p-1">
                <input
                  type="color"
                  value={worldSettings.backgroundColor}
                  onChange={(e) => props.onUpdateWorld({ backgroundColor: e.target.value })}
                  className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-[10px] font-mono-tabular text-[#d1d5db]">
                  {worldSettings.backgroundColor}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                <span>Studio HDRI Reflection</span>
                <span className="font-mono-tabular">{worldSettings.environmentIntensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={worldSettings.environmentIntensity}
                onChange={(e) => props.onUpdateWorld({ environmentIntensity: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                <span>Ambient Fill</span>
                <span className="font-mono-tabular">{worldSettings.ambientIntensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={worldSettings.ambientIntensity}
                onChange={(e) => props.onUpdateWorld({ ambientIntensity: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                <span>ACES Exposure</span>
                <span className="font-mono-tabular">{worldSettings.exposure.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.05}
                value={worldSettings.exposure}
                onChange={(e) => props.onUpdateWorld({ exposure: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="pt-2 border-t border-[#323232] space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                <input
                  type="checkbox"
                  checked={worldSettings.shadowsEnabled}
                  onChange={(e) => props.onUpdateWorld({ shadowsEnabled: e.target.checked })}
                  className="accent-[#4772b3]"
                />
                Enable Soft Shadows (PCF)
              </label>

              <label className="flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                <input
                  type="checkbox"
                  checked={worldSettings.fogEnabled}
                  onChange={(e) => props.onUpdateWorld({ fogEnabled: e.target.checked })}
                  className="accent-[#4772b3]"
                />
                Atmospheric Exponential Fog
              </label>

              {worldSettings.fogEnabled && (
                <div>
                  <div className="flex justify-between text-[10px] text-[#a3a3a3]">
                    <span>Fog Density</span>
                    <span className="font-mono-tabular">{worldSettings.fogDensity.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.005}
                    max={0.08}
                    step={0.005}
                    value={worldSettings.fogDensity}
                    onChange={(e) => props.onUpdateWorld({ fogDensity: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#323232] space-y-1.5">
              <div className="text-[10px] font-semibold text-[#a3a3a3]">Render Output Resolution</div>
              <select
                value={`${worldSettings.renderWidth}x${worldSettings.renderHeight}`}
                onChange={(e) => {
                  const [w, h] = e.target.value.split('x').map(Number);
                  props.onUpdateWorld({ renderWidth: w, renderHeight: h });
                }}
                className="w-full bg-[#181818] border border-[#363636] rounded px-2 py-1 text-[11px] text-white outline-none"
              >
                <option value="1920x804">1920 x 804 (2.39:1 CinemaScope)</option>
                <option value="1920x1080">1920 x 1080 (16:9 Feature HD)</option>
                <option value="1920x1038">1920 x 1038 (1.85:1 Theatrical)</option>
                <option value="1280x720">1280 x 720 (HD 16:9)</option>
                <option value="1080x1080">1080 x 1080 (Square 1:1)</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
