import { ViewportHandle } from '../components/Viewport3D';
import {
  AnimationSettings,
  CinemaColorGrade,
  CinemaSettings,
  CinemaShot,
  CinemaVideoOutput,
  PostProcessSettings,
  VideoRenderProgress,
} from '../types/studio';
import { DEFAULT_POST_PROCESS } from './pipelinePresets';

function pickBestVideoMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', extension: 'webm' };
  }
  const candidates: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
    { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mime)) {
      return { mimeType: c.mime, extension: c.ext };
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' };
}

function buildGradeCssFilter(grade: CinemaColorGrade, contrast: number, saturation: number): string {
  const c = contrast.toFixed(2);
  const s = saturation.toFixed(2);
  switch (grade) {
    case 'pixar_warm':
      return `contrast(${c}) saturate(${(saturation * 1.08).toFixed(2)}) sepia(0.08) brightness(1.03)`;
    case 'disney_enchanted':
      return `contrast(${(contrast * 0.98).toFixed(2)}) saturate(${(saturation * 1.16).toFixed(2)}) brightness(1.05) hue-rotate(-4deg)`;
    case 'golden_hour':
      return `contrast(${(contrast * 1.05).toFixed(2)}) saturate(${(saturation * 1.15).toFixed(2)}) sepia(0.18) brightness(1.02)`;
    case 'cyber_neon':
      return `contrast(${(contrast * 1.14).toFixed(2)}) saturate(${(saturation * 1.24).toFixed(2)}) hue-rotate(6deg)`;
    case 'noir_contrast':
      return `contrast(${(contrast * 1.28).toFixed(2)}) saturate(0.14) brightness(0.96)`;
    case 'aces_filmic':
    default:
      return `contrast(${c}) saturate(${s})`;
  }
}

function createGrainPatternCanvas(): HTMLCanvasElement {
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const gctx = grainCanvas.getContext('2d');
  if (gctx) {
    const img = gctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gctx.putImageData(img, 0, 0);
  }
  return grainCanvas;
}

export interface RenderCinemaVideoParams {
  viewport: ViewportHandle;
  animation: AnimationSettings;
  shots: CinemaShot[];
  cinemaSettings: CinemaSettings;
  postProcess?: PostProcessSettings;
  pipelineName?: string;
  width: number;
  height: number;
  onProgress: (progress: VideoRenderProgress) => void;
  abortSignal?: AbortSignal;
}

export async function renderCinemaSequenceVideo({
  viewport,
  animation,
  shots,
  cinemaSettings,
  postProcess = DEFAULT_POST_PROCESS,
  pipelineName,
  width,
  height,
  onProgress,
  abortSignal,
}: RenderCinemaVideoParams): Promise<CinemaVideoOutput> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser environment.');
  }

  const targetW = Math.min(1920, Math.max(320, Math.round(width)));
  const targetH = Math.min(1080, Math.max(240, Math.round(height)));
  const fps = Math.max(12, Math.min(60, animation.fps || 24));
  const startFrame = Math.max(1, animation.startFrame);
  const endFrame = Math.max(startFrame + 1, animation.endFrame);
  const totalFrames = endFrame - startFrame + 1;

  const offCanvas = document.createElement('canvas');
  offCanvas.width = targetW;
  offCanvas.height = targetH;
  const ctx = offCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize 2D compositing canvas for video export.');
  }

  // Secondary bloom buffer canvas (half-resolution for fast halation pass)
  const bloomCanvas = document.createElement('canvas');
  bloomCanvas.width = Math.max(160, Math.round(targetW / 2));
  bloomCanvas.height = Math.max(120, Math.round(targetH / 2));
  const bloomCtx = bloomCanvas.getContext('2d');
  const grainCanvas = createGrainPatternCanvas();

  const { mimeType, extension } = pickBestVideoMimeType();
  const stream = offCanvas.captureStream(fps);
  const videoTrack = stream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 8_500_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const stoppedPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error('MediaRecorder encountered an error while encoding cinema video.'));
    };
  });

  const started = viewport.beginVideoRender(targetW, targetH);
  if (!started) {
    throw new Error('3D Viewport is not ready for video rendering.');
  }

  const frameDelayMs = Math.max(16, Math.round(1000 / fps));
  const gradeFilter = buildGradeCssFilter(
    postProcess.colorGrade,
    postProcess.contrast,
    postProcess.saturation,
  );
  const letterboxBarH =
    postProcess.burnInLetterbox && cinemaSettings.aspectRatio === '2.39:1'
      ? Math.round(targetH * 0.04)
      : 0;

  try {
    recorder.start(100);

    for (let i = 0; i < totalFrames; i++) {
      if (abortSignal?.aborted) {
        throw new Error('Video render cancelled by user.');
      }
      const frame = startFrame + i;
      const matchingShot =
        cinemaSettings.directorCutPlayback && shots.length > 0
          ? shots.find((s) => frame >= s.startFrame && frame <= s.endFrame) ?? shots[0]
          : shots.find((s) => s.id === cinemaSettings.activeShotId) ?? null;

      const glCanvas = viewport.renderVideoFrame(frame, matchingShot);
      if (glCanvas) {
        // 1. Color Grade LUT Base Pass
        ctx.save();
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.filter = gradeFilter;
        ctx.drawImage(glCanvas, 0, 0, targetW, targetH);
        ctx.restore();

        // 2. Cinema Halation / Soft Bloom Glow Pass
        if (postProcess.bloomGlow > 0.02 && bloomCtx) {
          bloomCtx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
          bloomCtx.filter = 'brightness(1.15) blur(7px)';
          bloomCtx.drawImage(glCanvas, 0, 0, bloomCanvas.width, bloomCanvas.height);
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = Math.min(0.65, postProcess.bloomGlow);
          ctx.drawImage(bloomCanvas, 0, 0, targetW, targetH);
          ctx.restore();
        }

        // 3. Radial Optical Vignette
        if (postProcess.vignette > 0.02) {
          ctx.save();
          const grad = ctx.createRadialGradient(
            targetW / 2,
            targetH / 2,
            targetW * 0.25,
            targetW / 2,
            targetH / 2,
            targetW * 0.72,
          );
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, postProcess.vignette).toFixed(2)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.restore();
        }

        // 4. Procedural 35mm Film Grain
        if (postProcess.filmGrain > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'overlay';
          ctx.globalAlpha = Math.min(0.28, postProcess.filmGrain);
          const ox = -Math.floor(Math.random() * 64);
          const oy = -Math.floor(Math.random() * 64);
          const pattern = ctx.createPattern(grainCanvas, 'repeat');
          if (pattern) {
            ctx.translate(ox, oy);
            ctx.fillStyle = pattern;
            ctx.fillRect(-ox, -oy, targetW + 64, targetH + 64);
          }
          ctx.restore();
        }

        // 5. Opening Title Slate Fade-In
        if (postProcess.titleCardFrames > 0 && i < postProcess.titleCardFrames) {
          const fadeOut =
            i > postProcess.titleCardFrames * 0.65
              ? Math.max(
                  0,
                  1 - (i - postProcess.titleCardFrames * 0.65) / (postProcess.titleCardFrames * 0.35),
                )
              : 1;
          ctx.save();
          ctx.fillStyle = `rgba(10, 11, 14, ${(0.88 * fadeOut).toFixed(2)})`;
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.globalAlpha = fadeOut;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f8fafc';
          ctx.font = `600 ${Math.round(targetH * 0.068)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(cinemaSettings.projectTitle || 'BlendForge Cinema', targetW / 2, targetH * 0.47);
          ctx.fillStyle = '#f59e0b';
          ctx.font = `500 ${Math.round(targetH * 0.028)}px "JetBrains Mono", monospace`;
          ctx.fillText(
            `${cinemaSettings.sequenceName}  ·  ${cinemaSettings.aspectRatio}`,
            targetW / 2,
            targetH * 0.56,
          );
          ctx.restore();
        }

        // 6. Optional Anamorphic Matte Burn-In
        if (letterboxBarH > 0) {
          ctx.fillStyle = '#050507';
          ctx.fillRect(0, 0, targetW, letterboxBarH);
          ctx.fillRect(0, targetH - letterboxBarH, targetW, letterboxBarH);
        }
      }

      if (videoTrack && typeof videoTrack.requestFrame === 'function') {
        videoTrack.requestFrame();
      }

      onProgress({
        active: true,
        currentFrame: frame,
        totalFrames,
        shotCode: matchingShot?.code ?? 'CAM01',
        percent: Math.round(((i + 1) / totalFrames) * 100),
      });

      await new Promise((r) => window.setTimeout(r, frameDelayMs));
    }

    recorder.stop();
    const blob = await stoppedPromise;
    const url = URL.createObjectURL(blob);

    return {
      url,
      mimeType,
      extension,
      width: targetW,
      height: targetH,
      fps,
      frameCount: totalFrames,
      durationSec: Number((totalFrames / fps).toFixed(2)),
      colorGrade: postProcess.colorGrade,
      pipelineName,
    };
  } finally {
    viewport.endVideoRender();
    stream.getTracks().forEach((t) => t.stop());
  }
}
