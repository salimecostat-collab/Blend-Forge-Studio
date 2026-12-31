import { Camera, Clapperboard, Play, Plus, RefreshCw, Trash2, Video } from 'lucide-react';
import { CinemaSettings, CinemaShot } from '../types/studio';

interface CinemaStoryboardPanelProps {
  shots: CinemaShot[];
  cinemaSettings: CinemaSettings;
  isPlaying: boolean;
  isEncodingVideo: boolean;
  onSelectShot: (shot: CinemaShot) => void;
  onCaptureNewShot: () => void;
  onUpdateShotFromView: (shotId: string) => void;
  onUpdateShot: (shotId: string, patch: Partial<CinemaShot>) => void;
  onDeleteShot: (shotId: string) => void;
  onUpdateCinema: (patch: Partial<CinemaSettings>) => void;
  onToggleDirectorCutPlay: () => void;
  onRenderCinemaVideo: () => void;
}

export function CinemaStoryboardPanel(props: CinemaStoryboardPanelProps) {
  const { shots, cinemaSettings } = props;

  return (
    <div className="h-full flex flex-col bg-[#1b1c20] border-t border-[#111111]">
      {/* Storyboard Sequencer Header */}
      <div className="h-8 px-2.5 bg-[#24262c] border-b border-[#141414] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Clapperboard className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
          <span className="text-[11px] font-semibold text-[#f3f4f6] whitespace-nowrap">
            Shot Sequencer
          </span>
          <input
            type="text"
            value={cinemaSettings.sequenceName}
            onChange={(e) => props.onUpdateCinema({ sequenceName: e.target.value })}
            className="w-32 bg-[#16171a] border border-[#343740] rounded px-1.5 py-0.5 text-[10px] font-mono-tabular text-[#f59e0b] outline-none"
            title="Sequence Code"
          />
          <label className="hidden sm:flex items-center gap-1.5 text-[10px] text-[#cbd5e1] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={cinemaSettings.directorCutPlayback}
              onChange={(e) =>
                props.onUpdateCinema({ directorCutPlayback: e.target.checked })
              }
              className="accent-[#e57324]"
            />
            Director Cut Auto-Cam
          </label>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={props.onCaptureNewShot}
            className="px-2 py-0.5 rounded bg-[#4772b3] hover:bg-[#5784c7] text-white text-[10px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3 h-3" /> Capture Shot from View
          </button>
          <button
            onClick={props.onToggleDirectorCutPlay}
            className={`px-2.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap ${
              props.isPlaying
                ? 'bg-[#e57324] text-[#141414]'
                : 'bg-[#2f323b] hover:bg-[#3c404b] text-white'
            }`}
          >
            <Play className="w-3 h-3" />
            {props.isPlaying ? 'Stop Reel' : 'Play Director Cut'}
          </button>
          <button
            onClick={props.onRenderCinemaVideo}
            disabled={props.isEncodingVideo}
            className="px-2.5 py-0.5 rounded bg-[#e57324] hover:bg-[#f08338] disabled:opacity-50 text-[#141414] text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            <Video className="w-3 h-3" />
            {props.isEncodingVideo ? 'Encoding...' : 'Export Film Video'}
          </button>
        </div>
      </div>

      {/* Horizontal Storyboard Shot Cards */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-2 flex items-stretch gap-2">
        {shots.map((shot) => {
          const active = cinemaSettings.activeShotId === shot.id;
          return (
            <div
              key={shot.id}
              onClick={() => props.onSelectShot(shot)}
              className={`w-60 shrink-0 rounded border p-2 flex flex-col justify-between cursor-pointer transition-colors ${
                active
                  ? 'bg-[#232b38] border-[#4772b3]'
                  : 'bg-[#22242a] border-[#333640] hover:border-[#4b505e]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Video className="w-3 h-3 text-[#60a5fa] shrink-0" />
                  <span className="text-[10px] font-mono-tabular font-semibold text-[#f59e0b]">
                    {shot.code}
                  </span>
                  <input
                    type="text"
                    value={shot.title}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => props.onUpdateShot(shot.id, { title: e.target.value })}
                    className="bg-transparent text-[11px] font-medium text-white outline-none w-28 truncate focus:bg-[#16171a] focus:px-1 rounded"
                  />
                </div>
                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => props.onUpdateShotFromView(shot.id)}
                    title="Update Shot Camera from Current Viewport"
                    className="p-1 rounded hover:bg-[#343844] text-[#9ca3af] hover:text-white"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => props.onDeleteShot(shot.id)}
                    title="Delete Shot"
                    className="p-1 rounded hover:bg-[#b91c1c] text-[#9ca3af] hover:text-white"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-1.5 text-[10px] text-[#9ca3af] mt-1"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1">
                  <Camera className="w-3 h-3 text-[#6b7280]" />
                  <select
                    value={shot.focalLength}
                    onChange={(e) =>
                      props.onUpdateShot(shot.id, { focalLength: Number(e.target.value) })
                    }
                    className="bg-[#16171a] border border-[#343740] rounded px-1 py-0.5 text-[10px] font-mono-tabular text-[#60a5fa] outline-none"
                  >
                    <option value={24}>24mm</option>
                    <option value={35}>35mm</option>
                    <option value={50}>50mm</option>
                    <option value={85}>85mm</option>
                    <option value={135}>135mm</option>
                  </select>
                </div>

                <div className="flex items-center gap-1 font-mono-tabular">
                  <span>f</span>
                  <input
                    type="number"
                    value={shot.startFrame}
                    min={1}
                    onChange={(e) =>
                      props.onUpdateShot(shot.id, { startFrame: Number(e.target.value) || 1 })
                    }
                    className="w-9 bg-[#16171a] border border-[#343740] rounded px-1 py-0.5 text-center text-[#e5e7eb] outline-none"
                  />
                  <span>-</span>
                  <input
                    type="number"
                    value={shot.endFrame}
                    min={2}
                    onChange={(e) =>
                      props.onUpdateShot(shot.id, { endFrame: Number(e.target.value) || 40 })
                    }
                    className="w-9 bg-[#16171a] border border-[#343740] rounded px-1 py-0.5 text-center text-[#e5e7eb] outline-none"
                  />
                </div>
              </div>
            </div>
          );
        })}

        {shots.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-[11px] text-[#737885]">
            Click Capture Shot from View or ask AI Director to create cinema storyboard shots.
          </div>
        )}
      </div>
    </div>
  );
}
