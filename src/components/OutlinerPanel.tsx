import { useState } from 'react';
import {
  Bone,
  Box,
  Camera,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  FolderOpen,
  Search,
  Sun,
  Trash2,
  Video,
} from 'lucide-react';
import { SceneObjectData } from '../types/studio';

interface OutlinerPanelProps {
  objects: SceneObjectData[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onToggleRenderVisible: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function OutlinerPanel(props: OutlinerPanelProps) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const filtered = props.objects.filter((o) =>
    o.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const renderIcon = (kind: SceneObjectData['kind']) => {
    if (kind === 'rig') return <Bone className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />;
    if (kind === 'light') return <Sun className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />;
    if (kind === 'camera') return <Video className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />;
    if (kind === 'empty') return <Crosshair className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />;
    return <Box className="w-3.5 h-3.5 text-[#f97316] shrink-0" />;
  };

  return (
    <section className="flex flex-col h-[38%] min-h-[180px] border-b border-[#111111] bg-[#232323]">
      {/* Header */}
      <div className="h-7 px-2.5 bg-[#2a2a2a] border-b border-[#161616] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#e2e2e2]">
          <FolderOpen className="w-3.5 h-3.5 text-[#9ca3af]" />
          Outliner
        </div>
        <span className="text-[10px] text-[#8c8c8c] font-mono-tabular">
          {props.objects.length} items
        </span>
      </div>

      {/* Search */}
      <div className="px-2 py-1.5 border-b border-[#1a1a1a] bg-[#202020] shrink-0">
        <div className="flex items-center gap-1.5 bg-[#181818] border border-[#343434] rounded px-2 py-0.5">
          <Search className="w-3 h-3 text-[#777777]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter scene objects..."
            className="w-full bg-transparent text-[11px] text-[#e5e5e5] placeholder-[#6b7280] outline-none"
          />
        </div>
      </div>

      {/* Collection Tree */}
      <div className="flex-1 overflow-y-auto py-1">
        <div className="px-2 py-1 text-[11px] font-medium text-[#9ca3af] flex items-center gap-1.5">
          <FolderOpen className="w-3.5 h-3.5 text-[#d1d5db]" />
          Scene Collection
        </div>

        <div className="space-y-0.5 px-1">
          {filtered.map((obj) => {
            const selected = obj.id === props.selectedId;
            return (
              <div
                key={obj.id}
                onClick={() => props.onSelect(obj.id)}
                onDoubleClick={() => {
                  setEditingId(obj.id);
                  setDraftName(obj.name);
                }}
                className={`group flex items-center justify-between gap-1 pl-4 pr-1.5 py-1 rounded cursor-pointer text-[11px] transition-colors ${
                  selected
                    ? 'bg-[#4772b3]/85 text-white'
                    : 'text-[#d1d5db] hover:bg-[#2d2d2d]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {renderIcon(obj.kind)}
                  {editingId === obj.id ? (
                    <input
                      autoFocus
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onBlur={() => {
                        if (draftName.trim()) props.onRename(obj.id, draftName.trim());
                        setEditingId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (draftName.trim()) props.onRename(obj.id, draftName.trim());
                          setEditingId(null);
                        } else if (e.key === 'Escape') {
                          setEditingId(null);
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-[#181818] text-white px-1 rounded outline-none w-full text-[11px]"
                    />
                  ) : (
                    <span className="truncate">{obj.name}</span>
                  )}
                </div>

                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => props.onToggleVisible(obj.id)}
                    title="Toggle Viewport Visibility"
                    className={`p-0.5 rounded hover:bg-black/25 ${
                      obj.visible ? 'opacity-75 hover:opacity-100' : 'opacity-40 text-[#f87171]'
                    }`}
                  >
                    {obj.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={() => props.onToggleRenderVisible(obj.id)}
                    title="Toggle Render Visibility"
                    className={`p-0.5 rounded hover:bg-black/25 ${
                      obj.renderVisible ? 'opacity-75 hover:opacity-100' : 'opacity-30'
                    }`}
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => props.onDuplicate(obj.id)}
                    title="Duplicate"
                    className="p-0.5 rounded opacity-0 group-hover:opacity-80 hover:opacity-100 hover:bg-black/25"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => props.onDelete(obj.id)}
                    title="Delete"
                    className="p-0.5 rounded opacity-0 group-hover:opacity-80 hover:opacity-100 hover:text-[#fca5a5]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
