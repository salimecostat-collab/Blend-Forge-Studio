import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  KeyRound,
  Pause,
  Play,
  Trash2,
} from 'lucide-react';
import { AnimationSettings, SceneObjectData } from '../types/studio';

interface TimelinePanelProps {
  animation: AnimationSettings;
  objects: SceneObjectData[];
  selectedObject: SceneObjectData | null;
  onUpdateAnimation: (patch: Partial<AnimationSettings>) => void;
  onInsertKeyframe: (interpolation?: 'linear' | 'smooth' | 'step') => void;
  onDeleteKeyframeAtCurrent: () => void;
  onGenerateTurntableAnimation: () => void;
}

export function TimelinePanel(props: TimelinePanelProps) {
  const { animation, selectedObject } = props;
  const totalFrames = Math.max(10, animation.endFrame - animation.startFrame);

  const hasKeyframeHere = selectedObject?.keyframes.some(
    (k) => k.frame === animation.currentFrame,
  );

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const frame = Math.round(animation.startFrame + ratio * totalFrames);
    props.onUpdateAnimation({ currentFrame: frame, isPlaying: false });
  };

  const playheadPct =
    ((animation.currentFrame - animation.startFrame) / totalFrames) * 100;

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] border-t border-[#111111]">
      {/* Timeline Controls Header */}
      <div className="h-8 px-2.5 bg-[#262626] border-b border-[#141414] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#d4d4d4] mr-1">Timeline</span>

          <button
            onClick={() => props.onUpdateAnimation({ autoKeyframe: !animation.autoKeyframe })}
            title="Auto Keying"
            className={`px-2 py-0.5 rounded text-[10px] flex items-center gap-1 transition-colors ${
              animation.autoKeyframe
                ? 'bg-[#b91c1c] text-white'
                : 'bg-[#303030] text-[#b5b5b5] hover:text-white'
            }`}
          >
            <CircleDot className="w-3 h-3" /> Auto Key
          </button>

          <button
            onClick={() => props.onInsertKeyframe('smooth')}
            disabled={!selectedObject}
            title="Insert Keyframe at Current Frame (I)"
            className="px-2 py-0.5 rounded bg-[#4772b3] hover:bg-[#5784c7] disabled:opacity-40 text-white text-[10px] font-medium flex items-center gap-1"
          >
            <KeyRound className="w-3 h-3" /> {hasKeyframeHere ? 'Update Key' : 'Insert Key (I)'}
          </button>

          {hasKeyframeHere && (
            <button
              onClick={props.onDeleteKeyframeAtCurrent}
              title="Delete Keyframe at Current Frame"
              className="p-1 rounded bg-[#323232] hover:bg-[#b91c1c] text-[#d4d4d4] hover:text-white"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}

          {selectedObject && (
            <button
              onClick={props.onGenerateTurntableAnimation}
              title="Create 360° Turntable Keyframe Loop on Selected"
              className="px-2 py-0.5 rounded bg-[#303030] hover:bg-[#3c3c3c] text-[#d4d4d4] text-[10px]"
            >
              360° Turntable
            </button>
          )}
        </div>

        {/* Playback Transport */}
        <div className="flex items-center gap-1">
          <button
            onClick={() =>
              props.onUpdateAnimation({ currentFrame: animation.startFrame, isPlaying: false })
            }
            title="Jump to Start"
            className="p-1 rounded bg-[#303030] hover:bg-[#3d3d3d] text-[#d4d4d4]"
          >
            <ChevronFirst className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() =>
              props.onUpdateAnimation({
                currentFrame: Math.max(animation.startFrame, animation.currentFrame - 1),
                isPlaying: false,
              })
            }
            title="Previous Frame"
            className="p-1 rounded bg-[#303030] hover:bg-[#3d3d3d] text-[#d4d4d4]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => props.onUpdateAnimation({ isPlaying: !animation.isPlaying })}
            title="Play / Pause Animation (Space)"
            className={`px-2.5 py-1 rounded flex items-center gap-1 text-[11px] font-semibold ${
              animation.isPlaying
                ? 'bg-[#e57324] text-[#141414]'
                : 'bg-[#363636] hover:bg-[#444444] text-white'
            }`}
          >
            {animation.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() =>
              props.onUpdateAnimation({
                currentFrame: Math.min(animation.endFrame, animation.currentFrame + 1),
                isPlaying: false,
              })
            }
            title="Next Frame"
            className="p-1 rounded bg-[#303030] hover:bg-[#3d3d3d] text-[#d4d4d4]"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() =>
              props.onUpdateAnimation({ currentFrame: animation.endFrame, isPlaying: false })
            }
            title="Jump to End"
            className="p-1 rounded bg-[#303030] hover:bg-[#3d3d3d] text-[#d4d4d4]"
          >
            <ChevronLast className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Frame Range & FPS */}
        <div className="flex items-center gap-2 text-[10px]">
          <div className="flex items-center gap-1 bg-[#181818] border border-[#343434] rounded px-1.5 py-0.5">
            <span className="text-[#8c8c8c]">Frame</span>
            <input
              type="number"
              value={animation.currentFrame}
              min={animation.startFrame}
              max={animation.endFrame}
              onChange={(e) =>
                props.onUpdateAnimation({
                  currentFrame: Math.min(
                    animation.endFrame,
                    Math.max(animation.startFrame, Number(e.target.value) || 1),
                  ),
                })
              }
              className="w-10 bg-transparent text-right font-mono-tabular text-[#60a5fa] outline-none"
            />
          </div>
          <div className="hidden sm:flex items-center gap-1 bg-[#181818] border border-[#343434] rounded px-1.5 py-0.5">
            <span className="text-[#8c8c8c]">End</span>
            <input
              type="number"
              value={animation.endFrame}
              min={20}
              max={600}
              onChange={(e) =>
                props.onUpdateAnimation({ endFrame: Math.max(20, Number(e.target.value) || 120) })
              }
              className="w-10 bg-transparent text-right font-mono-tabular text-[#d4d4d4] outline-none"
            />
          </div>
          <select
            value={animation.fps}
            onChange={(e) => props.onUpdateAnimation({ fps: Number(e.target.value) })}
            className="bg-[#181818] border border-[#343434] rounded px-1.5 py-0.5 text-[10px] font-mono-tabular text-[#d4d4d4] outline-none"
          >
            <option value={24}>24 fps</option>
            <option value={30}>30 fps</option>
            <option value={60}>60 fps</option>
          </select>
        </div>
      </div>

      {/* Scrubbing Ruler & Dope Sheet Keyframes */}
      <div className="flex-1 flex flex-col px-3 py-1.5 overflow-hidden">
        <div
          onClick={handleTrackClick}
          className="relative h-6 bg-[#171717] border border-[#2f2f2f] rounded cursor-pointer overflow-hidden shrink-0"
        >
          {/* Frame ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const f = Math.round(animation.startFrame + t * totalFrames);
            return (
              <div
                key={t}
                style={{ left: `${t * 100}%` }}
                className="absolute top-0 bottom-0 border-l border-[#333333] pl-1 text-[9px] font-mono-tabular text-[#7d7d7d] pointer-events-none"
              >
                {f}
              </div>
            );
          })}

          {/* Selected object's keyframes */}
          {selectedObject?.keyframes.map((kf) => {
            const pct = ((kf.frame - animation.startFrame) / totalFrames) * 100;
            return (
              <div
                key={kf.frame}
                style={{ left: `${pct}%` }}
                title={`Frame ${kf.frame} (${kf.interpolation})`}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#f59e0b] border border-[#fef3c7] pointer-events-none"
              />
            );
          })}

          {/* Blue Playhead */}
          <div
            style={{ left: `${Math.min(100, Math.max(0, playheadPct))}%` }}
            className="absolute top-0 bottom-0 w-0.5 bg-[#4772b3] pointer-events-none"
          >
            <div className="w-2.5 h-2.5 -translate-x-1 bg-[#4772b3] rounded-b-sm" />
          </div>
        </div>

        {/* Summary Dope Sheet Rows for Animated Objects */}
        <div className="flex-1 overflow-y-auto mt-1 space-y-0.5">
          {props.objects
            .filter((o) => o.keyframes.length > 0)
            .map((o) => (
              <div key={o.id} className="flex items-center gap-2 text-[10px] text-[#9ca3af]">
                <span className="w-32 truncate">{o.name}</span>
                <div className="relative flex-1 h-3 bg-[#1a1a1a] rounded">
                  {o.keyframes.map((kf) => {
                    const pct = ((kf.frame - animation.startFrame) / totalFrames) * 100;
                    return (
                      <span
                        key={kf.frame}
                        style={{ left: `${pct}%` }}
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#e57324]"
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          {props.objects.every((o) => o.keyframes.length === 0) && (
            <div className="text-[10px] text-[#737373] pt-1">
              Select an object and click <span className="text-[#f59e0b]">Insert Key (I)</span> or{' '}
              <span className="text-[#d4d4d4]">360° Turntable</span> to animate transforms or character bone poses.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
