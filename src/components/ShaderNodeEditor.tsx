import { PrincipledMaterial, ProceduralTextureType, SceneObjectData } from '../types/studio';

interface ShaderNodeEditorProps {
  selectedObject: SceneObjectData | null;
  onUpdateMaterial: (id: string, patch: Partial<PrincipledMaterial>) => void;
}

export function ShaderNodeEditor({ selectedObject, onUpdateMaterial }: ShaderNodeEditorProps) {
  if (!selectedObject) {
    return (
      <div className="h-full bg-[#1a1a1a] border-t border-[#111111] flex items-center justify-center text-[11px] text-[#8c8c8c]">
        Select a mesh or character in the 3D Viewport to edit its Shader Node Graph.
      </div>
    );
  }

  const m = selectedObject.material;

  return (
    <div className="h-full bg-[#18191c] border-t border-[#111111] flex flex-col overflow-hidden">
      <div className="h-7 px-3 bg-[#262626] border-b border-[#141414] flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold text-[#e5e5e5]">
          Shader Editor — {selectedObject.name}
        </span>
        <span className="text-[10px] text-[#9ca3af]">Principled BSDF Node Pipeline</span>
      </div>

      {/* Visual Node Graph Canvas */}
      <div
        className="flex-1 overflow-x-auto overflow-y-hidden p-3 flex items-center gap-4"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        {/* Node 1: Texture Coordinate & Procedural Map */}
        <div className="w-52 bg-[#26282e] border border-[#3e424c] rounded shadow-lg shrink-0 overflow-hidden">
          <div className="px-2.5 py-1 bg-[#7c3f1c] text-[11px] font-semibold text-white">
            Procedural Texture Node
          </div>
          <div className="p-2.5 space-y-2 text-[10px]">
            <div>
              <label className="block text-[#9ca3af] mb-0.5">Pattern Generator</label>
              <select
                value={m.textureType}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, {
                    textureType: e.target.value as ProceduralTextureType,
                  })
                }
                className="w-full bg-[#18191c] border border-[#3a3e47] rounded px-1.5 py-1 text-white outline-none"
              >
                <option value="none">Solid Uniform</option>
                <option value="checker">Checker Texture</option>
                <option value="wood">Wood Grain</option>
                <option value="brushedMetal">Brushed Metal</option>
                <option value="marble">Marble Noise</option>
                <option value="brick">Brick Wall</option>
                <option value="carbon">Carbon Weave</option>
                <option value="grid">Grid UV</option>
                <option value="fabric">Woven Fabric</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#9ca3af]">UV Scale</span>
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={m.textureScale}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, { textureScale: Number(e.target.value) })
                }
                className="w-24 studio-slider"
              />
            </div>
          </div>
        </div>

        {/* Connector Line */}
        <div className="w-8 h-0.5 bg-[#eab308] shrink-0 relative">
          <span className="absolute -top-3 left-1 text-[9px] text-[#eab308]">Color</span>
        </div>

        {/* Node 2: Principled BSDF */}
        <div className="w-72 bg-[#26282e] border border-[#4772b3] rounded shadow-lg shrink-0 overflow-hidden">
          <div className="px-2.5 py-1 bg-[#2e6939] text-[11px] font-semibold text-white">
            Principled BSDF
          </div>
          <div className="p-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
            <div className="flex items-center justify-between">
              <span className="text-[#b8bec8]">Base Color</span>
              <input
                type="color"
                value={m.baseColor}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, { baseColor: e.target.value })
                }
                className="w-6 h-4 bg-transparent border-0 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#b8bec8]">Emission</span>
              <input
                type="color"
                value={m.emissionColor}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, { emissionColor: e.target.value })
                }
                className="w-6 h-4 bg-transparent border-0 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[#9ca3af]">
                <span>Metallic</span>
                <span className="font-mono-tabular">{m.metallic.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={m.metallic}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, { metallic: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>
            <div>
              <div className="flex justify-between text-[#9ca3af]">
                <span>Roughness</span>
                <span className="font-mono-tabular">{m.roughness.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={m.roughness}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, { roughness: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>
            <div>
              <div className="flex justify-between text-[#9ca3af]">
                <span>Clearcoat</span>
                <span className="font-mono-tabular">{m.clearcoat.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={m.clearcoat}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, { clearcoat: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>
            <div>
              <div className="flex justify-between text-[#9ca3af]">
                <span>Transmission</span>
                <span className="font-mono-tabular">{m.transmission.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={m.transmission}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, { transmission: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>
          </div>
        </div>

        {/* Connector Line */}
        <div className="w-8 h-0.5 bg-[#22c55e] shrink-0 relative">
          <span className="absolute -top-3 left-1 text-[9px] text-[#4ade80]">BSDF</span>
        </div>

        {/* Node 3: Material Output */}
        <div className="w-40 bg-[#26282e] border border-[#3e424c] rounded shadow-lg shrink-0 overflow-hidden">
          <div className="px-2.5 py-1 bg-[#7a2828] text-[11px] font-semibold text-white">
            Material Output
          </div>
          <div className="p-2.5 space-y-1.5 text-[10px] text-[#b8bec8]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#22c55e]" />
              Surface: Active
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#60a5fa]" />
              Bump: {m.textureType === 'none' ? 'Flat' : `${m.bumpScale.toFixed(2)}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
