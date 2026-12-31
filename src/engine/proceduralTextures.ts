import * as THREE from 'three';
import { ProceduralTextureType } from '../types/studio';

interface TexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const textureCache = new Map<string, TexturePair>();

export function getProceduralTexturePair(
  type: ProceduralTextureType,
  scale = 1,
  maxAnisotropy = 8,
): TexturePair | null {
  if (type === 'none') return null;

  const key = `${type}_${scale.toFixed(2)}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  if (type === 'checker') {
    const cells = 8;
    const cellSize = size / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const dark = (x + y) % 2 === 0;
        ctx.fillStyle = dark ? '#343840' : '#d8dce2';
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        bCtx.fillStyle = dark ? '#666666' : '#cccccc';
        bCtx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }
  } else if (type === 'wood') {
    ctx.fillStyle = '#7c4e2d';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.08) * 14 + Math.sin(y * 0.021) * 28;
      const shade = Math.floor(110 + Math.sin((y + wave) * 0.14) * 32);
      ctx.fillStyle = `rgb(${shade + 22}, ${Math.floor(shade * 0.65)}, ${Math.floor(shade * 0.38)})`;
      ctx.fillRect(0, y, size, 2);
      const bVal = Math.floor(128 + Math.sin((y + wave) * 0.14) * 45);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(0, y, size, 2);
    }
  } else if (type === 'brushedMetal') {
    ctx.fillStyle = '#b4b9c2';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1800; i++) {
      const y = Math.random() * size;
      const x = Math.random() * size;
      const len = 30 + Math.random() * 140;
      const v = Math.floor(155 + Math.random() * 65);
      ctx.fillStyle = `rgba(${v},${v},${v + 5},0.35)`;
      ctx.fillRect(x, y, len, 1);
      bCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
      bCtx.fillRect(x, y, len, 1);
    }
  } else if (type === 'marble') {
    ctx.fillStyle = '#e5e3de';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 3) {
      for (let x = 0; x < size; x += 3) {
        const n =
          Math.sin(x * 0.025 + Math.sin(y * 0.03) * 2.2) * 0.5 +
          Math.cos(y * 0.018 + x * 0.012) * 0.5;
        const vein = Math.pow(Math.abs(n), 0.35);
        const c = Math.floor(150 + vein * 95);
        ctx.fillStyle = `rgb(${c},${c - 2},${c - 6})`;
        ctx.fillRect(x, y, 3, 3);
        bCtx.fillStyle = `rgb(${c},${c},${c})`;
        bCtx.fillRect(x, y, 3, 3);
      }
    }
  } else if (type === 'brick') {
    ctx.fillStyle = '#9b968e';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, size, size);
    const rows = 8;
    const cols = 4;
    const bh = size / rows;
    const bw = size / cols;
    const mortar = 6;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const tone = 138 + ((r * 17 + c * 31) % 32);
        ctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.45)}, ${Math.floor(tone * 0.36)})`;
        ctx.fillRect(c * bw + offset + mortar / 2, r * bh + mortar / 2, bw - mortar, bh - mortar);
        bCtx.fillStyle = '#dcdcdc';
        bCtx.fillRect(c * bw + offset + mortar / 2, r * bh + mortar / 2, bw - mortar, bh - mortar);
      }
    }
  } else if (type === 'carbon') {
    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        const grad = ctx.createLinearGradient(x, y, x + step, y + step);
        grad.addColorStop(0, alt ? '#1b1d21' : '#353942');
        grad.addColorStop(1, alt ? '#2b2f37' : '#191b1f');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, step, step);
        bCtx.fillStyle = alt ? '#777777' : '#cccccc';
        bCtx.fillRect(x, y, step, step);
      }
    }
  } else if (type === 'grid') {
    ctx.fillStyle = '#252930';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#607898';
    ctx.lineWidth = 2;
    bCtx.strokeStyle = '#d0d0d0';
    bCtx.lineWidth = 2;
    const step = size / 8;
    for (let i = 0; i <= 8; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(p, 0);
      bCtx.lineTo(p, size);
      bCtx.moveTo(0, p);
      bCtx.lineTo(size, p);
      bCtx.stroke();
    }
  } else if (type === 'fabric') {
    ctx.fillStyle = '#4f5a6b';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, size, 3);
      bCtx.fillStyle = y % 12 === 0 ? '#a8a8a8' : '#585858';
      bCtx.fillRect(0, y, size, 3);
    }
    for (let x = 0; x < size; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, 0, 3, size);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(scale, scale);
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(scale, scale);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  const pair = { map, bumpMap };
  textureCache.set(key, pair);
  return pair;
}
