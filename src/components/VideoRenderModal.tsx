import { Clapperboard, Download, Film, X } from 'lucide-react';
import { COLOR_GRADE_LABELS } from '../engine/pipelinePresets';
import { CinemaAspectRatio, CinemaVideoOutput } from '../types/studio';

interface VideoRenderModalProps {
  video: CinemaVideoOutput | null;
  projectTitle: string;
  sequenceName: string;
  aspectRatio: CinemaAspectRatio;
  onClose: () => void;
}

export function VideoRenderModal({
  video,
  projectTitle,
  sequenceName,
  aspectRatio,
  onClose,
}: VideoRenderModalProps) {
  if (!video) return null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = video.url;
    a.download = `blendforge_${sequenceName}_${video.width}x${video.height}.${video.extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const gradeLabel = video.colorGrade ? COLOR_GRADE_LABELS[video.colorGrade] : 'ACES Filmic';

  return (
    <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-6 z-50">
      <div className="bg-[#1b1d22] border border-[#3e424d] rounded-md shadow-2xl max-w-5xl w-full overflow-hidden flex flex-col">
        {/* Screening Room Slate Header */}
        <div className="h-11 px-4 bg-[#23262d] border-b border-[#121316] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Clapperboard className="w-4 h-4 text-[#f59e0b] shrink-0" />
            <span className="text-[12px] font-semibold text-[#f3f4f6] truncate">
              {projectTitle} — Screening Room
            </span>
            <span className="text-[11px] text-[#9ca3af] font-mono-tabular truncate">
              {sequenceName} · {aspectRatio} · {video.width}x{video.height} · {video.fps} fps · {video.durationSec}s · {gradeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownload}
              className="px-3 py-1 rounded bg-[#e57324] hover:bg-[#f08338] text-[#141414] text-[11px] font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download Film (.{video.extension})
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-[#363a45] text-[#cccccc]"
              title="Close Screening Room"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Theater Video Player */}
        <div className="p-5 bg-[#0e0f12] flex flex-col items-center justify-center gap-3">
          <video
            src={video.url}
            controls
            autoPlay
            loop
            playsInline
            className="w-full max-h-[68vh] rounded border border-[#2c303a] bg-black"
          />
          <div className="w-full flex items-center justify-between text-[11px] text-[#9ca3af] font-mono-tabular">
            <span className="flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-[#60a5fa]" />
              {video.pipelineName ? `${video.pipelineName} · ` : ''}
              Encoded {video.frameCount} frames via Director Cut Shot Sequencer
            </span>
            <span>Format: {video.mimeType}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
