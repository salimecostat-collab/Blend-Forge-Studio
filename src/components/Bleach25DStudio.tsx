import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Flame,
  Gamepad2,
  Gem,
  Globe2,
  Keyboard,
  Map as MapIcon,
  MessageSquare,
  Music,
  Navigation,
  Play,
  RotateCcw,
  Shield,
  Sword,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { bleachAudio } from '../engine/bleachAudio';
import {
  B25HudSnapshot,
  Bleach25DEngine,
  WORLD_H,
  WORLD_W,
} from '../engine/bleach25dEngine';
import { B25_WORLDS } from '../engine/bleach25dWorlds';

type RadarZoomMode = 'close' | 'mid' | 'wide';

function drawHeroMarker25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  headingRad: number,
  opts: {
    bankaiActive: boolean;
    isMounted: boolean;
    large?: boolean;
    label?: string;
  },
) {
  const s = opts.large ? 1.32 : 1.0;
  const accent = opts.bankaiActive ? '#fb7185' : '#22d3ee';
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0045);

  ctx.save();
  ctx.translate(x, y);

  // Soft forward heading cone
  ctx.save();
  ctx.rotate(headingRad + Math.PI * 0.5);
  const coneGrad = ctx.createRadialGradient(0, 0, 2 * s, 0, -22 * s, 34 * s);
  coneGrad.addColorStop(0, opts.bankaiActive ? 'rgba(251, 113, 133, 0.34)' : 'rgba(56, 189, 248, 0.32)');
  coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 33 * s, -Math.PI * 0.5 - 0.44, -Math.PI * 0.5 + 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Pulsing cyan/crimson locator ring + reticle ticks
  ctx.strokeStyle = opts.bankaiActive
    ? `rgba(251, 113, 133, ${0.44 + pulse * 0.34})`
    : `rgba(34, 211, 238, ${0.46 + pulse * 0.36})`;
  ctx.lineWidth = opts.large ? 1.9 : 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, (11.2 + pulse * 3.6) * s, 0, Math.PI * 2);
  ctx.stroke();

  if (opts.large) {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 13 * s, Math.sin(a) * 13 * s);
      ctx.lineTo(Math.cos(a) * 19 * s, Math.sin(a) * 19 * s);
      ctx.stroke();
    }
  }

  // Warm gold dashed saddle ring when riding the Warhorse
  if (opts.isMounted) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.arc(0, 0, 9.2 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Directional Hero Chevron with heavy dark outline & white-cyan core
  ctx.save();
  ctx.rotate(headingRad + Math.PI * 0.5);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.2 * s;
  ctx.strokeStyle = '#020617';
  ctx.beginPath();
  ctx.moveTo(0, -10.5 * s);
  ctx.lineTo(7.4 * s, 6.8 * s);
  ctx.lineTo(0, 3.0 * s);
  ctx.lineTo(-7.4 * s, 6.8 * s);
  ctx.closePath();
  ctx.stroke();

  const arrowGrad = ctx.createLinearGradient(0, -10.5 * s, 0, 6.8 * s);
  arrowGrad.addColorStop(0, '#ffffff');
  arrowGrad.addColorStop(0.55, accent);
  arrowGrad.addColorStop(1, opts.bankaiActive ? '#e11d48' : '#0284c7');
  ctx.fillStyle = arrowGrad;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -1.2 * s, 2.0 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (opts.label) {
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const tw = ctx.measureText(opts.label).width + 8;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-tw * 0.5, -24 * s, tw, 13, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(opts.label, 0, -12.5 * s);
  }

  ctx.restore();
}

function Minimap25D({ hud, zoom }: { hud: B25HudSnapshot; zoom: RadarZoomMode }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    const r = w * 0.455;
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const activeWorld = B25_WORLDS[hud.worldId] ?? B25_WORLDS[0];
    ctx.fillStyle = 'rgba(9, 15, 28, 0.94)';
    ctx.fillRect(0, 0, w, h);

    // Zoomable radar scale: close-in tracking vs mid vs full 60x realm
    const span =
      zoom === 'close'
        ? Math.max(WORLD_W, WORLD_H) * 0.14
        : zoom === 'mid'
          ? Math.max(WORLD_W, WORLD_H) * 0.3
          : Math.max(WORLD_W, WORLD_H) * 0.56;
    const scale = r / span;

    // Crosshair axes & range rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();
    for (const rr of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // World bounds rectangle
    ctx.strokeStyle = `${activeWorld.accent}70`;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(
      cx + (-WORLD_W / 2 - hud.playerX) * scale,
      cy + (-WORLD_H / 2 - hud.playerY) * scale,
      WORLD_W * scale,
      WORLD_H * scale,
    );

    // Grand Winding River (swim or cross on horseback!)
    if (hud.mapRiverPoints.length >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.56)';
      ctx.lineWidth = Math.max(5, hud.mapRiverHalfWidth * 2 * scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      hud.mapRiverPoints.forEach((pt, idx) => {
        const rx = cx + (pt.x - hud.playerX) * scale;
        const ry = cy + (pt.y - hud.playerY) * scale;
        if (idx === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      });
      ctx.stroke();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Scenic lakes & solid wooden bridges
    for (const p of hud.mapPonds) {
      const px = cx + (p.x - hud.playerX) * scale;
      const py = cy + (p.y - hud.playerY) * scale;
      const prx = Math.max(4, p.rx * scale);
      const pry = Math.max(3, p.ry * scale);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.45)';
      ctx.beginPath();
      ctx.ellipse(px, py, prx, pry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (p.bridge) {
        ctx.fillStyle = '#d97706';
        if (p.bridgeDir === 'horizontal') {
          ctx.fillRect(px - prx * 1.08, py - 1.8, prx * 2.16, 3.6);
        } else {
          ctx.fillRect(px - 1.8, py - pry * 1.08, 3.6, pry * 2.16);
        }
      }
    }

    // Villages, teahouses & cottages
    ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
    for (const hs of hud.mapHouses) {
      const hx = cx + (hs.x - hud.playerX) * scale;
      const hy = cy + (hs.y - hud.playerY) * scale;
      if (Math.hypot(hx - cx, hy - cy) > r - 3) continue;
      ctx.fillRect(hx - 1.5, hy - 1.5, 3, 3);
    }

    // Live cyan breadcrumb tracking wake behind hero
    if (hud.playerTrail.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.54)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2.5, 3]);
      ctx.beginPath();
      hud.playerTrail.forEach((pt, idx) => {
        const tx = cx + (pt.x - hud.playerX) * scale;
        const ty = cy + (pt.y - hud.playerY) * scale;
        if (idx === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      });
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.restore();
    }

    // Dashed golden journey trail toward active story target
    if (hud.storyTargetX !== 0 || hud.storyTargetY !== 0) {
      const tx = cx + (hud.storyTargetX - hud.playerX) * scale;
      const ty = cy + (hud.storyTargetY - hud.playerY) * scale;
      const td = Math.hypot(tx - cx, ty - cy);
      if (td > 6) {
        const clampedX = td > r - 9 ? cx + ((tx - cx) / td) * (r - 9) : tx;
        const clampedY = td > r - 9 ? cy + ((ty - cy) / td) * (r - 9) : ty;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(clampedX, clampedY);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const ent of hud.minimapItems) {
      const ex = cx + (ent.x - hud.playerX) * scale;
      const ey = cy + (ent.y - hud.playerY) * scale;
      const d = Math.hypot(ex - cx, ey - cy);
      const px = d > r - 7 ? cx + ((ex - cx) / d) * (r - 7) : ex;
      const py = d > r - 7 ? cy + ((ey - cy) / d) * (r - 7) : ey;

      if (ent.kind === 'waypoint') {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 7.6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = ent.color;
      ctx.beginPath();
      if (ent.kind === 'friend') {
        ctx.arc(px, py, 5.4, 0, Math.PI * 2);
      } else if (ent.kind === 'informant') {
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      } else if (ent.kind === 'waypoint') {
        ctx.arc(px, py, 5.4, 0, Math.PI * 2);
      } else if (ent.kind === 'freed') {
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      } else if (ent.kind === 'portal') {
        ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      } else if (ent.kind === 'boss') {
        ctx.arc(px, py, 5.0, 0, Math.PI * 2);
      } else if (ent.kind === 'bell') {
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      } else if (ent.kind === 'puzzle' || ent.kind === 'crystal' || ent.kind === 'chest') {
        const s = ent.kind === 'chest' ? 4.0 : 3.6;
        ctx.moveTo(px, py - s);
        ctx.lineTo(px + s * 0.9, py);
        ctx.lineTo(px, py + s);
        ctx.lineTo(px - s * 0.9, py);
        ctx.closePath();
      } else if (ent.kind === 'orb') {
        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      }
      ctx.fill();

      if (ent.label && (ent.kind === 'friend' || ent.kind === 'informant' || ent.kind === 'waypoint')) {
        ctx.fillStyle = '#09090b';
        ctx.font = '800 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.label, px, py + 0.5);
      }
    }

    // Dismounted Warhorse tracker marker
    if (!hud.isMounted) {
      const hx = cx + (hud.horseX - hud.playerX) * scale;
      const hy = cy + (hud.horseY - hud.playerY) * scale;
      const hd = Math.hypot(hx - cx, hy - cy);
      const px = hd > r - 8 ? cx + ((hx - cx) / hd) * (r - 8) : hx;
      const py = hd > r - 8 ? cy + ((hy - cy) / hd) * (r - 8) : hy;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.font = '900 7.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', px, py + 0.5);
    }

    // Signature High-Contrast Hero Locator Marker drawn LAST so nothing overlaps it!
    drawHeroMarker25D(ctx, cx, cy, hud.playerHeading, {
      bankaiActive: hud.bankaiActive,
      isMounted: hud.isMounted,
    });

    ctx.restore();

    ctx.strokeStyle = hud.dangerAlert
      ? 'rgba(239, 68, 68, 0.92)'
      : hud.bankaiActive
        ? 'rgba(251, 113, 133, 0.85)'
        : 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '800 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.fillText('N', cx, cy - r + 6);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.fillText('S', cx, cy + r - 6);
    ctx.fillText('E', cx + r - 6, cy);
    ctx.fillText('W', cx - r + 6, cy);
  }, [hud, zoom]);

  return (
    <canvas
      ref={ref}
      width={168}
      height={168}
      style={{ width: 132, height: 132 }}
      className="rounded-full shadow-2xl"
    />
  );
}

const WEAPONS_25D_LIST = [
  { id: 0, label: 'Zangetsu', color: '#38bdf8' },
  { id: 1, label: 'Twin Tensa', color: '#f43f5e' },
  { id: 2, label: 'Senbonzakura', color: '#f472b6' },
  { id: 3, label: 'Hyorinmaru', color: '#22d3ee' },
] as const;

function TacticalMap25D({
  hud,
  onWarp,
}: {
  hud: B25HudSnapshot;
  onWarp: (wx: number, wy: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const scaleX = (w * 0.92) / WORLD_W;
    const scaleY = (h * 0.92) / WORLD_H;

    ctx.fillStyle = '#09121e';
    ctx.fillRect(0, 0, w, h);

    // Coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    for (let g = -5; g <= 5; g++) {
      ctx.beginPath();
      ctx.moveTo(cx + (g * WORLD_W) / 10 * scaleX, 0);
      ctx.lineTo(cx + (g * WORLD_W) / 10 * scaleX, h);
      ctx.moveTo(0, cy + (g * WORLD_H) / 10 * scaleY);
      ctx.lineTo(w, cy + (g * WORLD_H) / 10 * scaleY);
      ctx.stroke();
    }

    // World bounds frame
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - WORLD_W * 0.5 * scaleX, cy - WORLD_H * 0.5 * scaleY, WORLD_W * scaleX, WORLD_H * scaleY);

    // Roads to Friend Sanctuaries
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.18)';
    ctx.lineWidth = 3;
    for (const ent of hud.minimapItems) {
      if (ent.kind === 'friend' || ent.kind === 'freed') {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + ent.x * scaleX, cy + ent.y * scaleY);
        ctx.stroke();
      }
    }

    // Grand Winding River across the realm (cross by swimming or horseback)
    if (hud.mapRiverPoints.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(182, 146, 98, 0.36)';
      ctx.lineWidth = Math.max(11, hud.mapRiverHalfWidth * 2 * scaleY + 4);
      ctx.beginPath();
      hud.mapRiverPoints.forEach((pt, idx) => {
        const rx = cx + pt.x * scaleX;
        const ry = cy + pt.y * scaleY;
        if (idx === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      });
      ctx.stroke();

      ctx.strokeStyle = 'rgba(14, 165, 233, 0.56)';
      ctx.lineWidth = Math.max(8, hud.mapRiverHalfWidth * 2 * scaleY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const midPt = hud.mapRiverPoints[Math.floor(hud.mapRiverPoints.length * 0.5)];
      if (midPt) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.94)';
        ctx.font = '700 9.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(hud.mapRiverName ?? 'Grand Karakura River', cx + midPt.x * scaleX, cy + midPt.y * scaleY - 7);
      }
      ctx.restore();
    }

    // Lakes & Solid Wooden Bridges
    for (const p of hud.mapPonds) {
      const px = cx + p.x * scaleX;
      const py = cy + p.y * scaleY;
      const prx = Math.max(7, p.rx * scaleX);
      const pry = Math.max(5, p.ry * scaleY);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.45)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(px, py, prx, pry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (p.bridge) {
        ctx.fillStyle = '#d97706';
        if (p.bridgeDir === 'horizontal') {
          ctx.fillRect(px - prx * 1.08, py - 2.5, prx * 2.16, 5);
        } else {
          ctx.fillRect(px - 2.5, py - pry * 1.08, 5, pry * 2.16);
        }
      }
      if (p.name) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
        ctx.font = '700 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(p.name, px, py + pry + 3);
      }
    }

    // Houses, Teahouses & Cottages
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (const hs of hud.mapHouses) {
      ctx.fillRect(cx + hs.x * scaleX - 2, cy + hs.y * scaleY - 2, 4, 4);
    }

    // Dashed Golden Journey Route connecting story chapters
    if (hud.storyRoutePoints.length >= 2) {
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      hud.storyRoutePoints.forEach((pt, idx) => {
        const rx = cx + pt.x * scaleX;
        const ry = cy + pt.y * scaleY;
        if (idx === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      });
      ctx.stroke();
      ctx.restore();

      for (const pt of hud.storyRoutePoints) {
        const rx = cx + pt.x * scaleX;
        const ry = cy + pt.y * scaleY;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fill();
        if (pt.label) {
          ctx.fillStyle = '#fde68a';
          ctx.font = '700 8.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(pt.label, rx, ry - 6);
        }
      }
    }

    // Guide line from player to active story target
    if (hud.storyTargetX !== 0 || hud.storyTargetY !== 0) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + hud.playerX * scaleX, cy + hud.playerY * scaleY);
      ctx.lineTo(cx + hud.storyTargetX * scaleX, cy + hud.storyTargetY * scaleY);
      ctx.stroke();
      ctx.restore();
    }

    // Map entities
    for (const ent of hud.minimapItems) {
      const px = cx + ent.x * scaleX;
      const py = cy + ent.y * scaleY;
      if (ent.kind === 'waypoint') {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = ent.color;
      ctx.beginPath();
      if (ent.kind === 'chest') {
        ctx.moveTo(px, py - 5.5);
        ctx.lineTo(px + 5, py);
        ctx.lineTo(px, py + 5.5);
        ctx.lineTo(px - 5, py);
        ctx.closePath();
        ctx.fill();
      } else if (
        ent.kind === 'friend' ||
        ent.kind === 'freed' ||
        ent.kind === 'portal' ||
        ent.kind === 'boss' ||
        ent.kind === 'informant' ||
        ent.kind === 'waypoint'
      ) {
        ctx.arc(px, py, ent.kind === 'boss' || ent.kind === 'waypoint' ? 7 : 6.2, 0, Math.PI * 2);
        ctx.fill();
        if (ent.label) {
          ctx.fillStyle = '#09090b';
          ctx.font = '800 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ent.label, px, py + 0.5);
        }
      } else if (ent.kind === 'hollow') {
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'puzzle' || ent.kind === 'crystal' || ent.kind === 'bell') {
        ctx.arc(px, py, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hero breadcrumb tracking path
    if (hud.playerTrail.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      hud.playerTrail.forEach((pt, idx) => {
        const tx = cx + pt.x * scaleX;
        const ty = cy + pt.y * scaleY;
        if (idx === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      });
      ctx.lineTo(cx + hud.playerX * scaleX, cy + hud.playerY * scaleY);
      ctx.stroke();
      ctx.restore();
    }

    // Dismounted Warhorse marker
    if (!hud.isMounted) {
      const hx = cx + hud.horseX * scaleX;
      const hy = cy + hud.horseY * scaleY;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.font = '900 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', hx, hy + 0.5);
    }

    // Signature High-Contrast Hero Locator Marker
    const plx = cx + hud.playerX * scaleX;
    const ply = cy + hud.playerY * scaleY;
    drawHeroMarker25D(ctx, plx, ply, hud.playerHeading, {
      bankaiActive: hud.bankaiActive,
      isMounted: hud.isMounted,
      large: true,
      label: 'HERO',
    });
  }, [hud]);

  return (
    <canvas
      ref={ref}
      width={580}
      height={470}
      onClick={(e) => {
        const c = ref.current;
        if (!c) return;
        const rect = c.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / rect.width) * c.width;
        const sy = ((e.clientY - rect.top) / rect.height) * c.height;
        const scaleX = (c.width * 0.92) / WORLD_W;
        const scaleY = (c.height * 0.92) / WORLD_H;
        const wx = (sx - c.width * 0.5) / scaleX;
        const wy = (sy - c.height * 0.5) / scaleY;
        onWarp(wx, wy);
      }}
      className="w-full max-w-[560px] rounded-xl border border-slate-700 cursor-crosshair shadow-inner mx-auto block"
      title="Click anywhere on map to Shunpo Warp!"
    />
  );
}

function VirtualJoystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePtrRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxR = 32;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  const reset = () => {
    activePtrRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        activePtrRef.current = e.pointerId;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePtrRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePtrRef.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={reset}
      className="relative w-24 h-24 rounded-full bg-slate-950/75 border border-slate-500/60 shadow-xl touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
      title="Virtual Joystick (Move)"
    >
      <div className="w-12 h-12 rounded-full border border-slate-600/40 pointer-events-none" />
      <div
        className="absolute w-10 h-10 rounded-full bg-amber-400/90 border-2 border-amber-100 shadow-lg pointer-events-none"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

const INITIAL_HUD: B25HudSnapshot = {
  phase: 'TITLE',
  worldId: 0,
  worldName: B25_WORLDS[0].name,
  worldSubtitle: B25_WORLDS[0].subtitle,
  totalWorlds: B25_WORLDS.length,
  worldScaleLabel: '60× World',
  worldsCleared: 0,
  difficulty: 1,
  weatherLabel: B25_WORLDS[0].weather,
  hp: 140,
  maxHp: 140,
  sp: 100,
  maxSp: 100,
  stamina: 100,
  maxStamina: 100,
  bankaiCharge: 25,
  bankaiActive: false,
  bankaiTimeLeft: 0,
  rescuedCount: 0,
  totalFriends: 5,
  puzzlesSolved: 0,
  totalPuzzles: 6,
  orbs: 0,
  hollowsDefeated: 0,
  score: 0,
  regionName: 'Soul Crossroads',
  comboCount: 0,
  bossName: null,
  bossHpPct: 0,
  lockTargetKind: 'none',
  lockTargetLabel: null,
  dangerAlert: false,
  promptText: null,
  toastText: null,
  toastSub: null,
  isGliding: false,
  isMounted: false,
  isGalloping: false,
  horseStamina: 100,
  gamepadConnected: false,
  gamepadName: null,
  showIdleHint: false,
  soulFever: false,
  bossEnraged: false,
  perfectDodges: 0,
  damageFlash: 0,
  speedFlash: 0,
  playerX: 0,
  playerY: 0,
  playerHeading: 0,
  playerTrail: [],
  horseX: -150,
  horseY: 230,
  nearestFriend: null,
  portalReady: false,
  weaponIndex: 0,
  weaponName: 'Zangetsu Cleaver',
  weaponLevel: 1,
  weaponColor: '#38bdf8',
  treasuresFound: 0,
  totalTreasures: 32,
  mapRevealed: false,
  mapPonds: [],
  mapRiverPoints: [],
  mapRiverHalfWidth: 245,
  mapRiverName: 'Grand Karakura River',
  mapHouses: [],
  minimapItems: [],
  chapterNumber: 1,
  chapterTitle: 'Echoes at the Crossroads',
  storyObjective: 'Speak with Watchman Kenji (Press F) to learn the first lead',
  storyDirectionHint: 'E · 28m',
  storyTargetX: 260,
  storyTargetY: 120,
  storyRoutePoints: [],
  activeDialogue: null,
};

export function Bleach25DStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Bleach25DEngine | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [worldsOpen, setWorldsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [radarZoom, setRadarZoom] = useState<RadarZoomMode>('close');
  const [hud, setHud] = useState<B25HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new Bleach25DEngine(canvas, (snap) => setHud(snap));
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    bleachAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    bleachAudio.setMusicEnabled(musicOn);
    if (musicOn && !muted && hud.phase === 'PLAYING') bleachAudio.startMusic();
    else bleachAudio.stopMusic();
  }, [musicOn, muted, hud.phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (e.code === 'KeyH' || k === 'h') setDockOpen((v) => !v);
      if (e.code === 'KeyM' || k === 'm' || k === 'ة') setWorldsOpen((v) => !v);
      if (e.code === 'KeyU' || k === 'u') setMapOpen((v) => !v);
      if (e.code === 'Escape' || k === 'escape') {
        setWorldsOpen(false);
        setMapOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const lowHp = hud.phase === 'PLAYING' && hud.hp / hud.maxHp < 0.34;
  const vignetteRed = Math.min(0.62, hud.damageFlash * 0.55 + (lowHp ? 0.2 : 0) + (hud.dangerAlert ? 0.14 : 0));

  return (
    <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden bg-[#101c1a] text-slate-100 select-none">
      {/* Dedicated Full-Bleed 2.5D Illustrated Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Edge Feedback Vignettes */}
      {vignetteRed > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-75"
          style={{
            boxShadow: `inset 0 0 115px 28px rgba(220, 38, 38, ${vignetteRed.toFixed(2)})`,
          }}
        />
      )}
      {(hud.speedFlash > 0.02 || hud.bankaiActive) && hud.phase === 'PLAYING' && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            boxShadow: `inset 0 0 100px 20px ${
              hud.bankaiActive
                ? 'rgba(239, 68, 68, 0.28)'
                : `rgba(56, 189, 248, ${(hud.speedFlash * 0.36).toFixed(2)})`
            }`,
          }}
        />
      )}

      {/* Top-Left HUD */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-2 max-w-[290px]">
        <div className="bg-slate-950/88 border border-slate-700/75 rounded-lg px-3.5 py-2.5 shadow-lg pointer-events-auto">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold tracking-tight text-white">
              Soul Quest 2.5D
            </span>
            <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/35">
              {hud.worldScaleLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className="text-[11px] font-semibold text-sky-300 truncate">
              W{hud.worldId + 1}/{hud.totalWorlds}: {hud.worldName}
            </span>
            <button
              onClick={() => setWorldsOpen(true)}
              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600/70 inline-flex items-center gap-1 shrink-0"
            >
              <Globe2 className="w-3 h-3" /> Worlds
            </button>
          </div>
          <div className="text-[10.5px] text-slate-300 mt-1 font-mono-tabular">
            {hud.rescuedCount}/{hud.totalFriends} Friends · Puzzles {hud.puzzlesSolved}/{hud.totalPuzzles} · Orbs {hud.orbs}
          </div>
          <div className="text-[10px] text-amber-300/95 mt-0.5 font-mono-tabular flex items-center gap-1.5">
            <Gem className="w-3 h-3 shrink-0" />
            <span>Treasures {hud.treasuresFound}/{hud.totalTreasures} · Lakes {hud.mapPonds.length} · Houses {hud.mapHouses.length}</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono-tabular">
            {hud.regionName} · {hud.hollowsDefeated} Hollows · {hud.score.toLocaleString()} pts
            {hud.gamepadConnected ? ' · Pad' : ''}
          </div>

          {hud.phase !== 'TITLE' && (
            <div className="mt-2.5 flex flex-col gap-1.5">
              {/* HP Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-rose-300 w-7">HP</span>
                <div className="flex-1 h-2.5 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      lowHp ? 'bg-rose-500' : 'bg-gradient-to-r from-rose-600 to-rose-400'
                    }`}
                    style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-200 w-12 text-right">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              {/* Reiatsu SP Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-sky-300 w-7">SP</span>
                <div className="flex-1 h-2 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-100"
                    style={{ width: `${(hud.sp / hud.maxSp) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-300 w-12 text-right">
                  {hud.sp}%
                </span>
              </div>

              {/* Stamina Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-emerald-300 w-7">ST</span>
                <div className="flex-1 h-1.5 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-100"
                    style={{ width: `${(hud.stamina / hud.maxStamina) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-400 w-12 text-right">
                  {hud.stamina}%
                </span>
              </div>

              {/* Bankai Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-amber-300 w-7">BK</span>
                <div className="flex-1 h-2 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.bankaiActive
                        ? 'bg-gradient-to-r from-red-600 to-amber-400'
                        : hud.bankaiCharge >= 100
                          ? 'bg-gradient-to-r from-amber-500 to-red-500'
                          : 'bg-amber-600/85'
                    }`}
                    style={{
                      width: `${hud.bankaiActive ? Math.min(100, (hud.bankaiTimeLeft / 12) * 100) : hud.bankaiCharge}%`,
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-amber-300 w-12 text-right">
                  {hud.bankaiActive
                    ? `${hud.bankaiTimeLeft}s`
                    : hud.bankaiCharge >= 100
                      ? 'READY'
                      : `${hud.bankaiCharge}%`}
                </span>
              </div>

              {/* Horse Stamina & Gallop Bar when Mounted */}
              {hud.isMounted && (
                <div className="flex items-center gap-2 pt-0.5 border-t border-slate-800/80">
                  <span className="text-[9.5px] font-extrabold text-yellow-300 w-7">HR</span>
                  <div className="flex-1 h-2 bg-slate-900 border border-yellow-600/70 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        hud.isGalloping
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                          : 'bg-amber-600/90'
                      }`}
                      style={{ width: `${hud.horseStamina}%` }}
                    />
                  </div>
                  <span className="text-[9.5px] font-mono-tabular text-yellow-200 w-12 text-right">
                    {hud.isGalloping ? 'GALLOP' : `${hud.horseStamina}%`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Auto-Facing Target / Danger Lock Badge */}
        {hud.phase === 'PLAYING' && hud.lockTargetLabel && (
          <div
            className={`rounded-md px-3 py-1.5 text-[11px] font-bold flex items-center gap-1.5 self-start shadow-lg border ${
              hud.dangerAlert
                ? 'bg-rose-950/92 border-rose-500 text-rose-200'
                : hud.lockTargetKind === 'enemy'
                  ? 'bg-orange-950/90 border-orange-400/70 text-orange-200'
                  : hud.lockTargetKind === 'puzzle'
                    ? 'bg-cyan-950/90 border-cyan-400/70 text-cyan-200'
                    : 'bg-slate-950/88 border-amber-400/60 text-amber-200'
            }`}
          >
            {hud.dangerAlert ? (
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {hud.dangerAlert
                ? hud.lockTargetLabel
                : hud.lockTargetKind === 'enemy'
                  ? `Facing: ${hud.lockTargetLabel}`
                  : hud.lockTargetKind === 'puzzle'
                    ? `Puzzle: ${hud.lockTargetLabel}`
                    : `Goal: ${hud.lockTargetLabel}`}
            </span>
          </div>
        )}

        {/* Hit Combo / Soul Fever Badge */}
        {hud.comboCount >= 3 && hud.phase === 'PLAYING' && (
          <div
            className={`rounded-lg px-3 py-1 self-start border ${
              hud.soulFever
                ? 'bg-amber-950/92 border-amber-400 shadow-lg'
                : 'bg-slate-950/88 border-amber-400/60'
            }`}
          >
            <span className="text-[16px] font-black text-amber-300 font-mono-tabular">
              {hud.comboCount} HIT
            </span>
            <span className="text-[10px] text-slate-200 ml-2 uppercase tracking-wider font-bold">
              {hud.soulFever ? 'SOUL FEVER!' : hud.comboCount >= 6 ? 'Fierce' : 'Combo'}
            </span>
          </div>
        )}

        {/* 4-Weapon Zanpakuto Switcher Bar */}
        {hud.phase === 'PLAYING' && (
          <div className="bg-slate-950/88 border border-slate-700/80 rounded-lg px-2.5 py-2 pointer-events-auto shadow-lg">
            <div className="flex items-center justify-between text-[9.5px] mb-1.5">
              <span className="font-bold text-slate-200 truncate">{hud.weaponName}</span>
              <span className="font-mono-tabular px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                Lv.{hud.weaponLevel}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {WEAPONS_25D_LIST.map((w) => {
                const active = hud.weaponIndex === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => engineRef.current?.selectWeapon(w.id)}
                    className={`px-1.5 py-1 rounded text-[9px] font-bold truncate border transition-colors ${
                      active
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-900/85 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                    style={active ? { borderColor: w.color, color: w.color } : undefined}
                    title={`${w.label} (${w.id + 1})`}
                  >
                    {w.id + 1}. {w.label.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Top-Center RDR-Style Chapter & Journey Compass Banner */}
      {hud.phase === 'PLAYING' && !hud.bossName && !hud.activeDialogue && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 w-[min(490px,64vw)] pointer-events-auto">
          <div className="bg-slate-950/90 border border-amber-400/55 rounded-xl px-3.5 py-2 shadow-xl flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                <BookOpen className="w-3 h-3 shrink-0" />
                <span className="truncate">Ch. {hud.chapterNumber}/4 · {hud.chapterTitle}</span>
              </div>
              <div className="text-[11px] font-medium text-slate-100 truncate mt-0.5">
                {hud.storyObjective}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-1 rounded bg-slate-900 border border-amber-500/45 text-[10px] font-mono-tabular font-bold text-amber-200 flex items-center gap-1">
                <Compass className="w-3 h-3 text-amber-300" />
                {hud.storyDirectionHint}
              </span>
              <button
                onClick={() => setMapOpen(true)}
                className="px-2 py-1 rounded bg-sky-700/90 hover:bg-sky-600 text-[10px] font-bold text-white"
              >
                Map (U)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top-Center Boss Health Bar */}
      {hud.bossName && hud.phase === 'PLAYING' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 w-[min(420px,62vw)] pointer-events-none">
          <div className="bg-slate-950/90 border border-rose-500/65 rounded-lg px-4 py-2 shadow-2xl">
            <div className="flex items-center justify-between text-[11px]">
              <span className={`font-extrabold tracking-wide uppercase ${hud.bossEnraged ? 'text-red-400' : 'text-rose-300'}`}>
                {hud.bossName}{hud.bossEnraged ? ' · ENRAGED' : ''}
              </span>
              <span className="font-mono-tabular text-slate-200">
                {Math.round(hud.bossHpPct * 100)}%
              </span>
            </div>
            <div className="h-2.5 bg-slate-900 border border-rose-900/80 rounded-sm overflow-hidden mt-1">
              <div
                className="h-full bg-gradient-to-r from-red-700 via-rose-500 to-amber-400 transition-all duration-100"
                style={{ width: `${hud.bossHpPct * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Top-Right Minimap, Radar Zoom, Tactical Map Button & Next Friend Compass */}
      {hud.phase !== 'TITLE' && (
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5">
          <div
            onClick={() => setMapOpen(true)}
            className="cursor-pointer hover:scale-[1.03] transition-transform"
            title="Click to open Interactive Tactical World Map (U)"
          >
            <Minimap25D hud={hud} zoom={radarZoom} />
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() =>
                setRadarZoom((z) => (z === 'close' ? 'mid' : z === 'mid' ? 'wide' : 'close'))
              }
              className="bg-slate-950/90 hover:bg-slate-800 border border-cyan-500/50 rounded-md px-2 py-1 text-[10px] text-cyan-300 font-bold whitespace-nowrap shrink-0 shadow-lg"
              title="Toggle Radar Zoom"
            >
              {radarZoom === 'close' ? 'Zoom 2×' : radarZoom === 'mid' ? 'Zoom 1×' : 'Wide'}
            </button>
            <button
              onClick={() => setMapOpen(true)}
              className="bg-slate-950/90 hover:bg-slate-800 border border-sky-500/55 rounded-md px-2.5 py-1 text-[10px] text-sky-300 font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-lg"
            >
              <MapIcon className="w-3 h-3" /> Map (U)
            </button>
          </div>
          {hud.nearestFriend ? (
            <div className="bg-slate-950/86 border border-slate-700/75 rounded-md px-2.5 py-1 text-[10px] text-slate-200 flex items-center gap-1.5 font-mono-tabular pointer-events-none">
              <Compass className="w-3 h-3 text-amber-300" />
              <span>
                {hud.nearestFriend.name.split(' ')[0]} · {hud.nearestFriend.distance}m
              </span>
            </div>
          ) : (
            <div className="bg-purple-950/90 border border-purple-400/70 rounded-md px-2.5 py-1 text-[10px] text-purple-200 font-bold pointer-events-none">
              Senkaimon Open!
            </div>
          )}
        </div>
      )}

      {/* Center Toast Callout */}
      {hud.toastText && hud.phase === 'PLAYING' && (
        <div className="absolute top-20 inset-x-0 flex flex-col items-center pointer-events-none z-10 px-4">
          <div
            className={`bg-slate-950/92 border rounded-lg px-5 py-2.5 text-center shadow-2xl ${
              hud.bankaiActive ? 'border-rose-500/80' : 'border-amber-400/60'
            }`}
          >
            <div
              className={`text-[16px] font-extrabold tracking-tight ${
                hud.bankaiActive ? 'text-rose-400' : 'text-amber-300'
              }`}
            >
              {hud.toastText}
            </div>
            {hud.toastSub && (
              <div className="text-[12px] text-slate-200 mt-0.5">{hud.toastSub}</div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Written NPC Dialogue Panel */}
      {hud.activeDialogue && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-20 inset-x-0 flex justify-center z-30 px-4 pointer-events-auto">
          <div className="w-[min(640px,94vw)] bg-slate-950/96 border-2 border-amber-400/80 rounded-2xl p-4 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <div
                className="w-16 h-16 rounded-full shrink-0 flex items-center justify-center border-2 text-2xl font-black text-white shadow-lg"
                style={{
                  backgroundColor: hud.activeDialogue.coatColor,
                  borderColor: hud.activeDialogue.accentColor,
                }}
              >
                {hud.activeDialogue.speakerName.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[9.5px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                        Chapter {hud.activeDialogue.chapterNumber}/4
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        Line {hud.activeDialogue.lineIndex + 1}/{hud.activeDialogue.lines.length}
                      </span>
                    </div>
                    <div className="text-[16px] font-black text-white leading-tight mt-1 truncate">
                      {hud.activeDialogue.speakerName}
                    </div>
                    <div className="text-[10.5px] font-semibold text-sky-300 truncate">
                      {hud.activeDialogue.speakerTitle}
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400/50 text-[10.5px] font-mono-tabular font-bold text-amber-200 flex items-center gap-1.5 shrink-0">
                    <Compass className="w-3.5 h-3.5 text-amber-300" />
                    <span>{hud.activeDialogue.directionHint} → {hud.activeDialogue.targetName}</span>
                  </div>
                </div>

                <div className="mt-2.5 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-100 flex items-start gap-2">
                  <MessageSquare className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <p>{hud.activeDialogue.lines[hud.activeDialogue.lineIndex]}</p>
                </div>

                {hud.activeDialogue.extraReply && (
                  <div className="mt-2 bg-sky-950/75 border border-sky-400/50 rounded-lg px-3 py-2 text-[11.5px] text-sky-100 leading-snug">
                    {hud.activeDialogue.extraReply}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {hud.activeDialogue.choices.map((choice) => (
                    <button
                      key={choice.id}
                      onClick={() => engineRef.current?.selectDialogueAction(choice.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
                        choice.id === 'next' || choice.id === 'mark_route'
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                          : choice.id === 'close'
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                            : 'bg-sky-900/85 hover:bg-sky-800 text-sky-100 border-sky-400/50'
                      }`}
                    >
                      {choice.label}
                    </button>
                  ))}
                  <span className="ml-auto text-[9.5px] text-slate-400 font-mono-tabular hidden sm:inline">
                    Enter/Space: Next · Esc: Close
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Interact Prompt */}
      {hud.promptText && !hud.activeDialogue && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none z-10">
          <div className="bg-amber-500 text-slate-950 font-bold text-[12px] px-4 py-1.5 rounded-md shadow-lg">
            {hud.promptText}
          </div>
        </div>
      )}

      {/* Subtle Discreet Cue for Essential Non-Skippable Objectives */}
      {hud.keyCueText && !hud.promptText && !hud.activeDialogue && hud.phase === 'PLAYING' && (
        <div
          className={`absolute ${hud.showIdleHint ? 'bottom-[134px]' : 'bottom-[98px]'} inset-x-0 flex justify-center pointer-events-none z-10 px-4 transition-all duration-300`}
          style={{ opacity: Math.min(0.88, Math.max(0.28, hud.keyCueIntensity ?? 0.5)) }}
        >
          <div className="flex items-center gap-2 bg-slate-950/55 border-b border-white/15 px-3 py-1 rounded-sm">
            <span
              className={`w-1.5 h-1.5 rotate-45 shrink-0 ${
                hud.keyCueKind === 'boss'
                  ? 'bg-rose-400'
                  : hud.keyCueKind === 'portal'
                    ? 'bg-purple-300'
                    : hud.keyCueKind === 'seal'
                      ? 'bg-sky-300'
                      : 'bg-amber-300'
              }`}
            />
            <span className="text-[10.5px] tracking-[0.12em] uppercase text-slate-200/90 font-medium">
              {hud.keyCueText}
            </span>
          </div>
        </div>
      )}

      {/* Idle Keyboard Control Tip Banner */}
      {hud.showIdleHint && hud.phase === 'PLAYING' && !hud.promptText && !hud.activeDialogue && (
        <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none z-10 px-4">
          <div className="bg-slate-950/90 border border-sky-400/60 rounded-lg px-4 py-1.5 text-[11px] text-slate-200 flex items-center gap-2 shadow-xl">
            <Keyboard className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              Move with <strong className="text-amber-300">WASD / Arrows</strong> or Stick ·{' '}
              <strong className="text-cyan-300">Mouse Drag/Wheel</strong> Camera (<strong className="text-cyan-300">C</strong> Center) ·{' '}
              <strong className="text-sky-300">J</strong> Slash ·{' '}
              <strong className="text-sky-300">K</strong> Getsuga ·{' '}
              <strong className="text-emerald-300">Shift</strong> Dodge / Gallop ·{' '}
              <strong className="text-yellow-300">B</strong> Horse ·{' '}
              <strong className="text-purple-300">T</strong> Warp
            </span>
          </div>
        </div>
      )}

      {/* On-Screen Virtual Joystick (Bottom-Left) */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1">
          <VirtualJoystick onMove={(x, y) => engineRef.current?.setVirtualStick(x, y)} />
          <span className="text-[9px] text-slate-300 bg-slate-950/75 px-1.5 py-0.5 rounded">
            Move Stick
          </span>
        </div>
      )}

      {/* On-Screen Console Action Pad (Bottom-Right) for Touch / Mouse / Arcade Play */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 right-3 z-20 grid grid-cols-3 gap-1.5 w-[124px]">
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('getsuga')}
            className="h-9 rounded-full bg-sky-600/90 hover:bg-sky-500 border border-sky-200/60 text-white text-[10px] font-black shadow-lg active:scale-95"
            title="Getsuga Wave (K / Y)"
          >
            Y
          </button>
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('attack')}
            className="h-9 rounded-full bg-amber-500/95 hover:bg-amber-400 border border-amber-100/70 text-slate-950 text-[10px] font-black shadow-lg active:scale-95"
            title="Slash (J / X)"
          >
            X
          </button>
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('dash')}
            className="h-9 rounded-full bg-rose-600/90 hover:bg-rose-500 border border-rose-200/60 text-white text-[10px] font-black shadow-lg active:scale-95"
            title="Shunpo Dodge / Counter (Shift / B)"
          >
            B
          </button>
          <div />
          <button
            onPointerDown={() => engineRef.current?.triggerAction('jump')}
            className="h-9 rounded-full bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-200/60 text-white text-[10px] font-black shadow-lg active:scale-95"
            title="Jump / Glide (Space / A)"
          >
            A
          </button>
          <div />
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[78vw]">
          <button
            onClick={() => setDockOpen((v) => !v)}
            className="px-3 py-0.5 bg-slate-950/88 border border-b-0 border-slate-700/80 rounded-t-md text-[10px] text-slate-300 hover:text-white flex items-center gap-1"
          >
            {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            {dockOpen ? 'Hide Controls (H)' : 'Controls (H)'}
          </button>

          {dockOpen && (
            <div className="bg-slate-950/92 border border-slate-700/80 rounded-lg px-3 py-2 flex flex-wrap items-center justify-center gap-1.5 shadow-2xl">
              <button
                onClick={() => engineRef.current?.triggerAction('attack')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Sword className="w-3 h-3" /> Slash (J/X)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('getsuga')}
                className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
              >
                <Zap className="w-3 h-3" /> Getsuga (K/Y)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('bankai')}
                disabled={!hud.bankaiActive && hud.bankaiCharge < 100}
                className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
                  hud.bankaiActive
                    ? 'bg-red-600 text-white'
                    : hud.bankaiCharge >= 100
                      ? 'bg-gradient-to-r from-amber-500 to-red-600 text-white hover:brightness-110'
                      : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="w-3 h-3" /> Bankai (V/LT)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('horse')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
                  hud.isMounted
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-amber-900/90 hover:bg-amber-800 text-amber-100 border border-amber-500/50'
                }`}
                title="Whistle, Mount or Dismount Warhorse (B) — Hold Shift to Gallop fast!"
              >
                <Compass className="w-3 h-3" /> {hud.isMounted ? 'Dismount (B)' : 'Horse (B)'}
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('dash')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Wind className="w-3 h-3" /> {hud.isMounted ? 'Gallop (Shift)' : 'Step (Shift)'}
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('jump')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium whitespace-nowrap"
              >
                {hud.isGliding ? 'Drop' : 'Jump (Space/A)'}
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('interact')}
                className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Shield className="w-3 h-3" /> Seal/Free (F/RB)
              </button>
              <button
                onClick={() => engineRef.current?.triggerAction('warp')}
                className="px-2.5 py-1 rounded bg-purple-700 hover:bg-purple-600 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                title="Shunpo Warp near next objective (T / LB)"
              >
                <Navigation className="w-3 h-3" /> Warp (T/LB)
              </button>
              <button
                onClick={() => setMapOpen(true)}
                className="px-2.5 py-1 rounded bg-sky-800 hover:bg-sky-700 text-sky-100 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                title="Open Useful Tactical Map & Shunpo Warp (U)"
              >
                <MapIcon className="w-3 h-3" /> Map (U)
              </button>
              <button
                onClick={() => setWorldsOpen(true)}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                title="Choose any of the 20 Worlds (M)"
              >
                <Globe2 className="w-3 h-3" /> 20 Worlds (M)
              </button>

              <button
                onClick={() => setMusicOn((v) => !v)}
                title="Toggle Music"
                className={`p-1.5 rounded ${
                  musicOn ? 'bg-slate-800 text-amber-400' : 'bg-slate-900 text-slate-500'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setMuted((v) => !v)}
                title="Toggle Sound"
                className="p-1.5 rounded bg-slate-800 text-slate-200"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => engineRef.current?.startGame()}
                title="Restart Current World"
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* 20 Worlds Atlas Modal */}
      {worldsOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/76 px-4 py-6">
          <div className="bg-slate-950 border border-slate-700 rounded-xl max-w-4xl w-full max-h-[86vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
              <div>
                <h2 className="text-[16px] font-extrabold text-white flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-amber-400" /> 20 Soul Realms · 60× Scale Each
                </h2>
                <p className="text-[11px] text-slate-400">
                  Cleared {hud.worldsCleared}/{hud.totalWorlds} realms · Click any world to enter instantly
                </p>
              </div>
              <button
                onClick={() => setWorldsOpen(false)}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {B25_WORLDS.map((w) => {
                const active = hud.worldId === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      engineRef.current?.selectWorld(w.id);
                      setWorldsOpen(false);
                    }}
                    className={`text-left rounded-lg border p-3 transition-all ${
                      active
                        ? 'border-amber-400 bg-slate-800/95 ring-1 ring-amber-400/50'
                        : 'border-slate-800 bg-slate-900/90 hover:border-slate-500 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                        style={{ background: `linear-gradient(135deg, ${w.groundA}, ${w.accent})` }}
                      />
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        Lv.{w.difficulty}
                      </span>
                    </div>
                    <div className="text-[12px] font-bold text-white truncate">
                      {w.id + 1}. {w.name}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{w.subtitle}</div>
                    <div className="text-[9.5px] mt-1.5 font-mono-tabular uppercase tracking-wide" style={{ color: w.accent }}>
                      {w.weather} · {w.bossName}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Useful Interactive Tactical World Map & Shunpo Warp Modal */}
      {mapOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/82 px-4 py-6">
          <div className="bg-slate-950 border border-slate-700 rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
              <div>
                <h2 className="text-[16px] font-extrabold text-white flex items-center gap-2">
                  <MapIcon className="w-4 h-4 text-sky-400" /> Tactical World Map — {hud.worldName}
                </h2>
                <p className="text-[11px] text-slate-400">
                  Click anywhere on the map to Shunpo Warp instantly · Treasures {hud.treasuresFound}/{hud.totalTreasures} · {hud.mapRevealed ? 'All Treasures Revealed!' : 'Find a Map Chest to reveal all chests'}
                </p>
              </div>
              <button
                onClick={() => setMapOpen(false)}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4 items-start">
              <TacticalMap25D
                hud={hud}
                onWarp={(wx, wy) => {
                  engineRef.current?.warpToPoint(wx, wy);
                  setMapOpen(false);
                }}
              />
              <div className="flex flex-col gap-2.5 text-[11px]">
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3">
                  <div className="font-bold text-amber-300 mb-1.5 uppercase text-[10px]">Map Legend</div>
                  <div className="space-y-1 text-slate-300">
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-cyan-400 ring-2 ring-cyan-200/70 inline-block" /> You (Hero Locator + Trail)</div>
                    <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-amber-500 text-slate-950 font-black text-[9px] inline-flex items-center justify-center">H</span> Warhorse</div>
                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rotate-45 bg-yellow-400 inline-block" /> Treasure / Relic</div>
                    <div className="flex items-center gap-2"><span className="w-3 h-2.5 rounded-full bg-sky-500 inline-block" /> Lake + <span className="w-3 h-1 bg-amber-600 inline-block" /> Bridge</div>
                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 bg-slate-200 inline-block" /> Houses & Villages</div>
                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Friend</div>
                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Realm Boss</div>
                    <div className="flex items-center gap-2"><span className="w-4 h-0.5 border-t-2 border-dashed border-amber-400 inline-block" /> Journey Route</div>
                    <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-950 font-black text-[9px] inline-flex items-center justify-center">?</span> Informant</div>
                    <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-yellow-300 text-slate-950 font-black text-[9px] inline-flex items-center justify-center">★</span> Active Target</div>
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 flex flex-col gap-1.5">
                  <div className="font-bold text-sky-300 uppercase text-[10px]">Quick Shunpo Warp</div>
                  <button
                    onClick={() => {
                      engineRef.current?.warpToPoint(hud.storyTargetX + 60, hud.storyTargetY + 60);
                      setMapOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 text-left text-amber-200 font-bold"
                  >
                    ★ Story Waypoint
                  </button>
                  <button
                    onClick={() => {
                      engineRef.current?.warpToPoint(0, 240);
                      setMapOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-left text-slate-100 font-semibold"
                  >
                    Soul Crossroads
                  </button>
                  {(() => {
                    const ch = hud.minimapItems.find((e) => e.kind === 'chest');
                    return ch ? (
                      <button
                        onClick={() => {
                          engineRef.current?.warpToPoint(ch.x + 85, ch.y + 85);
                          setMapOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-left text-amber-200 font-semibold"
                      >
                        Nearest Treasure
                      </button>
                    ) : null;
                  })()}
                  <button
                    onClick={() => {
                      engineRef.current?.warpToObjective();
                      setMapOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-left text-sky-200 font-semibold"
                  >
                    Next Objective
                  </button>
                  {hud.mapPonds[0] && (
                    <button
                      onClick={() => {
                        const po = hud.mapPonds[0];
                        engineRef.current?.warpToPoint(po.x, po.y);
                        setMapOpen(false);
                      }}
                      className="px-2.5 py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-left text-cyan-200 font-semibold"
                    >
                      Bridged Lake Center
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Atmospheric Title Screen */}
      {hud.phase === 'TITLE' && (
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-7 px-4 pointer-events-none z-10">
          <div className="pointer-events-auto bg-slate-950/92 border border-slate-700/85 rounded-xl px-6 py-5 max-w-2xl w-full text-center shadow-2xl">
            <div className="text-[28px] font-extrabold tracking-tight text-white">
              Soul Quest 2.5D
            </div>
            <p className="text-[12px] text-slate-300 mt-1">
              20 vast illustrated worlds (60× scale each). Ichigo automatically locks gaze & Zangetsu toward enemies, incoming danger, puzzles, and friends. Solve Rune Pillars, Crystal Switches, Floor Plates & Spirit Bells!
            </p>

            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left text-[11px]">
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold mb-1.5">
                  <Keyboard className="w-3.5 h-3.5" /> Keyboard Controls
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div><strong className="text-white">WASD / Arrows</strong> — Move · Auto-Lock Aim</div>
                  <div><strong className="text-white">J</strong> — 3-Hit Slash · <strong className="text-white">K / R</strong> — Getsuga</div>
                  <div><strong className="text-white">Shift / L</strong> — Shunpo Dodge (Perfect Counter!)</div>
                  <div><strong className="text-white">V</strong> — Bankai · <strong className="text-white">Space</strong> — Jump · <strong className="text-white">F</strong> — Seal · <strong className="text-white">T</strong> — Warp · <strong className="text-white">M</strong> — Worlds</div>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-sky-300 font-bold mb-1.5">
                  <Gamepad2 className="w-3.5 h-3.5" /> Joystick / Controller
                  {hud.gamepadConnected && (
                    <span className="ml-auto text-[10px] text-emerald-400 font-normal truncate max-w-[120px]">
                      {hud.gamepadName ?? 'Connected'}
                    </span>
                  )}
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div><strong className="text-white">L-Stick / D-Pad / Touch Stick</strong> — Move</div>
                  <div><strong className="text-white">X</strong> — Slash · <strong className="text-white">Y / RT</strong> — Getsuga</div>
                  <div><strong className="text-white">B</strong> — Shunpo Dodge · <strong className="text-white">LT</strong> — Bankai</div>
                  <div><strong className="text-white">A</strong> — Jump · <strong className="text-white">RB</strong> — Seal · <strong className="text-white">LB</strong> — Warp</div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => engineRef.current?.startGame()}
                className="px-8 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[13px] inline-flex items-center gap-2 transition-colors shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Adventure
              </button>
              <button
                onClick={() => setWorldsOpen(true)}
                className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-[13px] inline-flex items-center gap-2 transition-colors"
              >
                <Globe2 className="w-4 h-4" />
                Browse 20 Worlds
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Overlay */}
      {(hud.phase === 'VICTORY' || hud.phase === 'DEFEATED') && (
        <div className="absolute inset-0 flex items-center justify-center px-4 z-20 bg-slate-950/65">
          <div className="bg-slate-950/94 border border-slate-700 rounded-xl px-7 py-6 max-w-md w-full text-center shadow-2xl">
            <div
              className={`text-[28px] font-extrabold ${
                hud.phase === 'VICTORY' ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {hud.phase === 'VICTORY' ? 'All 20 Worlds Saved!' : 'Fallen in Battle'}
            </div>
            <p className="text-[13px] text-slate-300 mt-1.5">
              {hud.phase === 'VICTORY'
                ? 'You conquered every massive realm with Zangetsu and rescued every friend.'
                : 'Gather your spiritual pressure and enter the realm again.'}
            </p>
            <div className="text-[12px] text-slate-400 font-mono-tabular mt-3">
              World {hud.worldId + 1}/20 · Cleared: {hud.worldsCleared} · Counters:{' '}
              {hud.perfectDodges} · Puzzles: {hud.puzzlesSolved}/{hud.totalPuzzles} · Score:{' '}
              {hud.score.toLocaleString()}
            </div>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                onClick={() => engineRef.current?.startGame()}
                className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[13px] inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                onClick={() => setWorldsOpen(true)}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[13px] inline-flex items-center gap-1.5"
              >
                <Globe2 className="w-4 h-4" /> 20 Worlds
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
