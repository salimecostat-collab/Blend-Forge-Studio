import { Clapperboard, Download, X } from 'lucide-react';
import { CinemaAspectRatio } from '../types/studio';

interface RenderModalProps {
  imageDataUrl: string | null;
  width: number;
  height: number;
  projectTitle?: string;
  sequenceName?: string;
  shotLabel?: string;
  focalLength?: number;
  aspectRatio?: CinemaAspectRatio;
  onClose: () => void;
}

export function RenderModal({
  imageDataUrl,
  width,
  height,
  projectTitle = 'Starlight Feature',
  sequenceName = 'SQ010_PROLOGUE',
  shotLabel = 'Master Frame',
  focalLength = 35,
  aspectRatio = '2.39:1',
  onClose,
}: RenderModalProps) {
  if (!imageDataUrl) return null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = imageDataUrl;
    a.download = `blendforge_${sequenceName}_${width}x${height}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50">
      <div className="bg-[#1e2024] border border-[#3e424d] rounded-md shadow-2xl max-w-5xl w-full overflow-hidden flex flex-col">
        <div className="h-10 px-3.5 bg-[#25282e] border-b border-[#141518] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[12px] font-semibold text-[#f3f4f6] min-w-0">
            <Clapperboard className="w-4 h-4 text-[#f59e0b] shrink-0" />
            <span className="truncate">{projectTitle}</span>
            <span className="text-[11px] font-normal text-[#9ca3af] font-mono-tabular truncate">
              {sequenceName} · {shotLabel} · {focalLength}mm · {aspectRatio} · {width}x{height} · ACES Filmic
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownload}
              className="px-3 py-1 rounded bg-[#4772b3] hover:bg-[#5784c7] text-white text-[11px] font-medium flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Save Production PNG
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-[#3a3e47] text-[#cccccc]"
              title="Close Render Slate"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-[#121316] flex items-center justify-center max-h-[78vh] overflow-auto">
          <img
            src={imageDataUrl}
            alt="Cinema Production Frame Output"
            className="max-w-full max-h-[70vh] rounded border border-[#2d3038] object-contain"
          />
        </div>
      </div>
    </div>
  );
}
