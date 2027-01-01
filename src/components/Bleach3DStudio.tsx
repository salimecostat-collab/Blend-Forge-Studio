import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Gamepad2,
  Gem,
  Globe,
  Heart,
  Keyboard,
  Map as MapIcon,
  MessageSquare,
  Music,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Sword,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ANIME_WORLDS_3D } from '../engine/bleach3dWorlds';
import { bleachAudio } from '../engine/bleachAudio';
import { BleachWorldController } from '../engine/bleachEngine';
import { getHeroAbilityProfile } from '../engine/heroAbilities';
import { getWorldVillainCommander, villainToPortraitSpec } from '../engine/bleachVillains';
import { WORLD_RADIUS } from '../engine/bleachWorld';
import { BleachHudSnapshot } from '../types/bleach';
import { HeroPortrait } from './HeroPortrait';

type RadarZoomMode = 'close' | 'mid' | 'wide';

function drawHeroRadarMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  headingAngle: number,
  cameraAngle: number | null,
  opts: {
    bankaiActive: boolean;
    playingAsHero: boolean;
    isMounted: boolean;
    pulsePhase: number;
    large?: boolean;
    label?: string;
  },
) {
  const s = opts.large ? 1.32 : 1.0;
  const accent = opts.bankaiActive ? '#fb7185' : opts.playingAsHero ? '#f472b6' : '#22d3ee';
  const pulse = 0.5 + 0.5 * Math.sin(opts.pulsePhase * 4.5);

  ctx.save();
  ctx.translate(x, y);

  // Soft translucent camera / sightline cone for instant facing awareness
  if (cameraAngle !== null) {
    ctx.save();
    ctx.rotate(cameraAngle);
    const coneGrad = ctx.createRadialGradient(0, 0, 2 * s, 0, -24 * s, 36 * s);
    coneGrad.addColorStop(0, opts.bankaiActive ? 'rgba(251, 113, 133, 0.34)' : 'rgba(56, 189, 248, 0.32)');
    coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 35 * s, -Math.PI * 0.5 - 0.42, -Math.PI * 0.5 + 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Pulsing outer locator halo + precision reticle ticks (prevents hero getting lost among icons!)
  const ringR = (11.5 + pulse * 3.8) * s;
  ctx.strokeStyle = opts.bankaiActive
    ? `rgba(251, 113, 133, ${0.42 + pulse * 0.34})`
    : `rgba(34, 211, 238, ${0.45 + pulse * 0.36})`;
  ctx.lineWidth = (opts.large ? 1.9 : 1.4) * 1;
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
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

  // Warm gold saddle ring when riding the Warhorse
  if (opts.isMounted) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.arc(0, 0, 9.2 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // High-contrast crisp directional Hero Arrow (dark obsidian rim + white-cyan core)
  ctx.save();
  ctx.rotate(headingAngle);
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

  // Bright central diamond jewel inside the hero arrow
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -1.2 * s, 2.0 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Compact HERO badge tag on Tactical World Map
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

function Minimap({ hud, zoom }: { hud: BleachHudSnapshot; zoom: RadarZoomMode }) {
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

    ctx.fillStyle = 'rgba(9, 15, 28, 0.94)';
    ctx.fillRect(0, 0, w, h);

    // Zoomable radar range so hero movement & landmarks can be tracked up-close or wide!
    const spanRadius =
      zoom === 'close'
        ? Math.min(920, WORLD_RADIUS * 0.085)
        : zoom === 'wide'
          ? Math.min(5400, WORLD_RADIUS * 0.48)
          : Math.min(2200, WORLD_RADIUS * 0.2);
    const scale = r / spanRadius;

    // Crosshair axes & subtle range rings centered on hero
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

    const ox = cx - hud.playerX * scale;
    const oz = cy - hud.playerZ * scale;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.beginPath();
    ctx.arc(ox, oz, 32 * scale, 0, Math.PI * 2);
    ctx.stroke();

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
        const rz = cy + (pt.z - hud.playerZ) * scale;
        if (idx === 0) ctx.moveTo(rx, rz);
        else ctx.lineTo(rx, rz);
      });
      ctx.stroke();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Scenic lakes & solid wooden bridges
    for (const lk of hud.mapLakes) {
      const lx = cx + (lk.x - hud.playerX) * scale;
      const lz = cy + (lk.z - hud.playerZ) * scale;
      const lr = Math.max(4, lk.radius * scale);
      if (Math.hypot(lx - cx, lz - cy) > r + lr) continue;
      ctx.fillStyle = 'rgba(14, 165, 233, 0.46)';
      ctx.beginPath();
      ctx.arc(lx, lz, lr, 0, Math.PI * 2);
      ctx.fill();
      if (lk.hasBridge) {
        ctx.save();
        ctx.translate(lx, lz);
        ctx.rotate(-lk.bridgeRot);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-2.2, -lr * 1.15, 4.4, lr * 2.3);
        ctx.restore();
      }
    }

    // Village houses & teahouses
    ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
    for (const hs of hud.mapHouses) {
      const hx = cx + (hs.x - hud.playerX) * scale;
      const hz = cy + (hs.z - hud.playerZ) * scale;
      if (Math.hypot(hx - cx, hz - cy) > r - 3) continue;
      ctx.fillRect(hx - 1.5, hz - 1.5, 3, 3);
    }

    // Live cyan breadcrumb tracking wake behind the hero
    if (hud.playerTrail.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2.5, 3]);
      ctx.beginPath();
      hud.playerTrail.forEach((pt, idx) => {
        const tx = cx + (pt.x - hud.playerX) * scale;
        const tz = cy + (pt.z - hud.playerZ) * scale;
        if (idx === 0) ctx.moveTo(tx, tz);
        else ctx.lineTo(tx, tz);
      });
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.restore();
    }

    // Dashed golden journey trail toward active story target
    if (hud.storyTargetX !== 0 || hud.storyTargetZ !== 0) {
      const tx = cx + (hud.storyTargetX - hud.playerX) * scale;
      const tz = cy + (hud.storyTargetZ - hud.playerZ) * scale;
      const td = Math.hypot(tx - cx, tz - cy);
      if (td > 6) {
        const clampedX = td > r - 10 ? cx + ((tx - cx) / td) * (r - 10) : tx;
        const clampedZ = td > r - 10 ? cy + ((tz - cy) / td) * (r - 10) : tz;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(clampedX, clampedZ);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const ent of hud.minimapEntities) {
      const ex = cx + (ent.x - hud.playerX) * scale;
      const ez = cy + (ent.z - hud.playerZ) * scale;
      const d = Math.hypot(ex - cx, ez - cy);
      const px = d > r - 8 ? cx + ((ex - cx) / d) * (r - 8) : ex;
      const pz = d > r - 8 ? cy + ((ez - cy) / d) * (r - 8) : ez;

      if (ent.kind === 'waypoint') {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, pz, 7.6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = ent.color;
      ctx.beginPath();
      if (ent.kind === 'friend_trapped' || ent.kind === 'hero_ally' || ent.kind === 'hero_rival' || ent.kind === 'portal') {
        ctx.arc(px, pz, ent.kind === 'portal' ? 5.6 : 5.2, 0, Math.PI * 2);
      } else if (ent.kind === 'informant') {
        ctx.arc(px, pz, 5.1, 0, Math.PI * 2);
      } else if (ent.kind === 'waypoint') {
        ctx.arc(px, pz, 5.4, 0, Math.PI * 2);
      } else if (ent.kind === 'friend_freed') {
        ctx.arc(px, pz, 3.8, 0, Math.PI * 2);
      } else if (ent.kind === 'boss') {
        ctx.arc(px, pz, 4.8, 0, Math.PI * 2);
      } else if (ent.kind === 'puzzle' || ent.kind === 'chest') {
        const s = ent.kind === 'chest' ? 4.1 : 3.6;
        ctx.moveTo(px, pz - s);
        ctx.lineTo(px + s * 0.9, pz);
        ctx.lineTo(px, pz + s);
        ctx.lineTo(px - s * 0.9, pz);
        ctx.closePath();
      } else if (ent.kind === 'orb') {
        ctx.arc(px, pz, 1.9, 0, Math.PI * 2);
      } else {
        ctx.arc(px, pz, 2.5, 0, Math.PI * 2);
      }
      ctx.fill();

      if (
        ent.label &&
        (ent.kind === 'friend_trapped' ||
          ent.kind === 'hero_ally' ||
          ent.kind === 'hero_rival' ||
          ent.kind === 'portal' ||
          ent.kind === 'boss' ||
          ent.kind === 'informant' ||
          ent.kind === 'waypoint')
      ) {
        ctx.fillStyle = ent.kind === 'boss' ? '#fef08a' : '#09090b';
        ctx.font = '900 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.label, px, pz + 0.5);
      }
    }

    // Dismounted Warhorse tracker marker so you never lose your steed
    if (!hud.isMounted) {
      const hx = cx + (hud.horseX - hud.playerX) * scale;
      const hz = cy + (hud.horseZ - hud.playerZ) * scale;
      const hd = Math.hypot(hx - cx, hz - cy);
      const px = hd > r - 8 ? cx + ((hx - cx) / hd) * (r - 8) : hx;
      const pz = hd > r - 8 ? cy + ((hz - cy) / hd) * (r - 8) : hz;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, pz, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.font = '900 7.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', px, pz + 0.5);
    }

    // Signature High-Contrast Hero Locator Marker drawn LAST so nothing overlaps it!
    drawHeroRadarMarker(ctx, cx, cy, -hud.playerYaw, -hud.cameraYaw, {
      bankaiActive: hud.bankaiActive,
      playingAsHero: hud.playingAsHero,
      isMounted: hud.isMounted,
      pulsePhase: hud.elapsedSec,
    });

    ctx.restore();

    ctx.strokeStyle = hud.bankaiActive ? 'rgba(251, 113, 133, 0.85)' : 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Cardinal compass ticks (N / E / S / W) around bezel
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

const WEAPONS_3D_LIST = [
  { id: 0, label: 'Zangetsu', color: '#38bdf8' },
  { id: 1, label: 'Twin Tensa', color: '#f43f5e' },
  { id: 2, label: 'Senbonzakura', color: '#f472b6' },
  { id: 3, label: 'Hyorinmaru', color: '#22d3ee' },
] as const;

function TacticalMap3D({
  hud,
  onWarp,
}: {
  hud: BleachHudSnapshot;
  onWarp: (wx: number, wz: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const mapExtent = WORLD_RADIUS * 0.96;

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const scale = (Math.min(w, h) * 0.45) / mapExtent;

    ctx.fillStyle = '#09121e';
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    const step = 1200 * scale;
    for (let g = -6; g <= 6; g++) {
      ctx.beginPath();
      ctx.moveTo(cx + g * step, 0);
      ctx.lineTo(cx + g * step, h);
      ctx.moveTo(0, cy + g * step);
      ctx.lineTo(w, cy + g * step);
      ctx.stroke();
    }

    // World boundary circle
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, mapExtent * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Central shrine plaza ring
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(8, 38 * scale), 0, Math.PI * 2);
    ctx.stroke();

    // Roads to shrines
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.16)';
    ctx.lineWidth = 3;
    for (const ent of hud.minimapEntities) {
      if (ent.kind === 'friend_trapped' || ent.kind === 'friend_freed') {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + ent.x * scale, cy + ent.z * scale);
        ctx.stroke();
      }
    }

    // Grand Winding River across the continent (cross by swimming or horseback)
    if (hud.mapRiverPoints.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(182, 146, 98, 0.36)';
      ctx.lineWidth = Math.max(10, hud.mapRiverHalfWidth * 2 * scale + 4);
      ctx.beginPath();
      hud.mapRiverPoints.forEach((pt, idx) => {
        const rx = cx + pt.x * scale;
        const rz = cy + pt.z * scale;
        if (idx === 0) ctx.moveTo(rx, rz);
        else ctx.lineTo(rx, rz);
      });
      ctx.stroke();

      ctx.strokeStyle = 'rgba(14, 165, 233, 0.56)';
      ctx.lineWidth = Math.max(7, hud.mapRiverHalfWidth * 2 * scale);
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
        ctx.fillText(hud.mapRiverName ?? 'Grand Karakura River', cx + midPt.x * scale, cy + midPt.z * scale - 7);
      }
      ctx.restore();
    }

    // Lakes & Solid Wooden Bridges
    for (const lk of hud.mapLakes) {
      const lx = cx + lk.x * scale;
      const lz = cy + lk.z * scale;
      const lr = Math.max(6, lk.radius * scale);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.42)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(lx, lz, lr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (lk.hasBridge) {
        ctx.save();
        ctx.translate(lx, lz);
        ctx.rotate(-lk.bridgeRot);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-3, -lr * 1.15, 6, lr * 2.3);
        ctx.restore();
      }
      if (lk.name) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
        ctx.font = '700 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(lk.name, lx, lz + lr + 3);
      }
    }

    // Villages, Houses & Teahouses
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (const hs of hud.mapHouses) {
      const hx = cx + hs.x * scale;
      const hz = cy + hs.z * scale;
      ctx.fillRect(hx - 2, hz - 2, 4, 4);
    }

    // Dashed Golden Journey Route connecting story chapters
    if (hud.storyRoutePoints.length >= 2) {
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      hud.storyRoutePoints.forEach((pt, idx) => {
        const rx = cx + pt.x * scale;
        const rz = cy + pt.z * scale;
        if (idx === 0) ctx.moveTo(rx, rz);
        else ctx.lineTo(rx, rz);
      });
      ctx.stroke();
      ctx.restore();

      for (const pt of hud.storyRoutePoints) {
        const rx = cx + pt.x * scale;
        const rz = cy + pt.z * scale;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
        ctx.beginPath();
        ctx.arc(rx, rz, 3, 0, Math.PI * 2);
        ctx.fill();
        if (pt.label) {
          ctx.fillStyle = '#fde68a';
          ctx.font = '700 8.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(pt.label, rx, rz - 6);
        }
      }
    }

    // Guide line from player to active story target
    if (hud.storyTargetX !== 0 || hud.storyTargetZ !== 0) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + hud.playerX * scale, cy + hud.playerZ * scale);
      ctx.lineTo(cx + hud.storyTargetX * scale, cy + hud.storyTargetZ * scale);
      ctx.stroke();
      ctx.restore();
    }

    // Entities: Treasures, Friends, Informants, Waypoint, Portal, Enemies, Boss
    for (const ent of hud.minimapEntities) {
      const px = cx + ent.x * scale;
      const pz = cy + ent.z * scale;
      if (ent.kind === 'waypoint') {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, pz, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = ent.color;
      ctx.beginPath();
      if (ent.kind === 'chest') {
        ctx.moveTo(px, pz - 5.5);
        ctx.lineTo(px + 5, pz);
        ctx.lineTo(px, pz + 5.5);
        ctx.lineTo(px - 5, pz);
        ctx.closePath();
        ctx.fill();
      } else if (
        ent.kind === 'friend_trapped' ||
        ent.kind === 'friend_freed' ||
        ent.kind === 'hero_ally' ||
        ent.kind === 'hero_rival' ||
        ent.kind === 'portal' ||
        ent.kind === 'boss' ||
        ent.kind === 'informant' ||
        ent.kind === 'waypoint'
      ) {
        if (ent.kind === 'hero_ally' || ent.kind === 'hero_rival') {
          ctx.strokeStyle = ent.kind === 'hero_ally' ? 'rgba(74, 222, 128, 0.85)' : 'rgba(248, 113, 113, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(px, pz, 9.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = ent.color;
        ctx.beginPath();
        ctx.arc(px, pz, ent.kind === 'boss' || ent.kind === 'waypoint' ? 7 : 6.2, 0, Math.PI * 2);
        ctx.fill();
        if (ent.label) {
          ctx.fillStyle = ent.kind === 'boss' ? '#fef08a' : '#09090b';
          ctx.font = '900 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ent.label, px, pz + 0.5);
        }
      } else if (ent.kind === 'hollow') {
        ctx.arc(px, pz, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'puzzle') {
        ctx.arc(px, pz, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hero's recent breadcrumb tracking wake on Tactical World Map
    if (hud.playerTrail.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      hud.playerTrail.forEach((pt, idx) => {
        const tx = cx + pt.x * scale;
        const tz = cy + pt.z * scale;
        if (idx === 0) ctx.moveTo(tx, tz);
        else ctx.lineTo(tx, tz);
      });
      ctx.lineTo(cx + hud.playerX * scale, cy + hud.playerZ * scale);
      ctx.stroke();
      ctx.restore();
    }

    // Dismounted Warhorse Marker
    if (!hud.isMounted) {
      const hx = cx + hud.horseX * scale;
      const hz = cy + hud.horseZ * scale;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(hx, hz, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.font = '900 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', hx, hz + 0.5);
    }

    // Signature High-Contrast Hero Locator Cursor (always unmistakable at a glance!)
    const plx = cx + hud.playerX * scale;
    const plz = cy + hud.playerZ * scale;
    drawHeroRadarMarker(ctx, plx, plz, -hud.playerYaw, -hud.cameraYaw, {
      bankaiActive: hud.bankaiActive,
      playingAsHero: hud.playingAsHero,
      isMounted: hud.isMounted,
      pulsePhase: hud.elapsedSec,
      large: true,
      label: hud.playingAsHero ? 'HERO' : 'YOU',
    });
  }, [hud, mapExtent]);

  return (
    <canvas
      ref={ref}
      width={540}
      height={540}
      onClick={(e) => {
        const c = ref.current;
        if (!c) return;
        const rect = c.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / rect.width) * c.width;
        const sy = ((e.clientY - rect.top) / rect.height) * c.height;
        const scale = (Math.min(c.width, c.height) * 0.45) / mapExtent;
        const wx = (sx - c.width * 0.5) / scale;
        const wz = (sy - c.height * 0.5) / scale;
        onWarp(wx, wz);
      }}
      className="w-full max-w-[520px] aspect-square rounded-xl border border-slate-700 cursor-crosshair shadow-inner mx-auto block"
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
    onMove(dx / maxR, -dy / maxR);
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
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}

const INITIAL_HUD: BleachHudSnapshot = {
  phase: 'TITLE',
  worldIndex: 0,
  totalWorlds: ANIME_WORLDS_3D.length,
  worldName: ANIME_WORLDS_3D[0].name,
  worldSeries: ANIME_WORLDS_3D[0].series,
  worldCleared: false,
  clearedWorldIndices: [],
  heroName: ANIME_WORLDS_3D[0].hero.name,
  heroTitle: ANIME_WORLDS_3D[0].hero.title,
  heroRole: ANIME_WORLDS_3D[0].hero.role,
  heroHpPct: 1,
  heroAlive: true,
  heroAccent: ANIME_WORLDS_3D[0].hero.accentColor,
  heroSpec: ANIME_WORLDS_3D[0].hero,
  heroBioLine: getHeroAbilityProfile(ANIME_WORLDS_3D[0]).bioLine,
  heroMeleeName: getHeroAbilityProfile(ANIME_WORLDS_3D[0]).meleeName,
  heroBlastName: getHeroAbilityProfile(ANIME_WORLDS_3D[0]).blastName,
  heroUltimateName: getHeroAbilityProfile(ANIME_WORLDS_3D[0]).ultimateName,
  playingAsHero: false,
  activePlayerName: 'Ichigo Kurosaki',
  activeMeleeName: 'Zangetsu Slash',
  activeBlastName: 'Getsuga Tensho',
  activeUltimateName: 'Bankai: Tensa Zangetsu',
  activeDashName: 'Shunpo Flash Step',
  activeAccentColor: '#f59e0b',
  weaponIndex: 0,
  weaponName: 'Zangetsu Cleaver',
  weaponLevel: 1,
  weaponColor: '#38bdf8',
  treasuresFound: 0,
  totalTreasures: 44,
  mapRevealed: false,
  mapLakes: [],
  mapRiverPoints: [],
  mapRiverHalfWidth: 52,
  mapRiverName: 'Grand Karakura River',
  mapHouses: [],
  worldIntroVisible: false,
  villainSpec: villainToPortraitSpec(getWorldVillainCommander(0)),
  villainName: getWorldVillainCommander(0).name,
  villainTitle: getWorldVillainCommander(0).title,
  villainArc: getWorldVillainCommander(0).arc,
  villainAttack: getWorldVillainCommander(0).signatureAttack,
  villainAlive: true,
  villainHpPct: 1,
  villainEnraged: false,
  villainLeadingCount: 28,
  hp: 140,
  maxHp: 140,
  reiatsu: 100,
  maxReiatsu: 100,
  stamina: 100,
  maxStamina: 100,
  bankaiCharge: 0,
  bankaiActive: false,
  bankaiTimeLeft: 0,
  counterBuff: false,
  soulFever: false,
  perfectDodges: 0,
  rescuedCount: 0,
  totalFriends: 5,
  puzzlesSolved: 0,
  totalPuzzles: 3,
  soulOrbs: 0,
  hollowsDefeated: 0,
  score: 0,
  regionName: 'Seireitei Shrine',
  playerX: 0,
  playerZ: 18,
  playerYaw: 0,
  cameraYaw: 0,
  playerTrail: [],
  horseX: -6.5,
  horseZ: 18,
  comboCount: 0,
  lockTargetName: null,
  lockTargetHpPct: 0,
  bossName: null,
  bossHpPct: 0,
  bossEnraged: false,
  inCombat: false,
  damageFlash: 0,
  speedFlash: 0,
  slowMoActive: false,
  slowMoIntensity: 0,
  slowMoLabel: null,
  storyCard: null,
  gamepadConnected: false,
  gamepadName: null,
  showIdleHint: false,
  promptText: null,
  toastText: null,
  toastSub: null,
  isGliding: false,
  isMounted: false,
  isGalloping: false,
  horseStamina: 100,
  isLocked: false,
  timeOfDay: 0.24,
  friends: [],
  minimapEntities: [],
  elapsedSec: 0,
  chapterNumber: 1,
  chapterTitle: 'Echoes at the Crossroads',
  storyObjective: 'Speak with Watchman Kenji (Press F) to learn the first lead',
  storyDirectionHint: 'NE · 18m',
  storyTargetX: 14,
  storyTargetZ: 6,
  storyRoutePoints: [],
  activeDialogue: null,
};

export function Bleach3DStudio() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<BleachWorldController | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [radarZoom, setRadarZoom] = useState<RadarZoomMode>('close');
  const [atlasFilter, setAtlasFilter] = useState<'all' | 'ally' | 'rival' | 'cleared'>('all');
  const [hud, setHud] = useState<BleachHudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new BleachWorldController(
      el,
      (snap) => setHud(snap),
      () => setAtlasOpen((v) => !v),
    );
    ctrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ctrlRef.current = null;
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
    const onH = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (e.code === 'KeyH' || k === 'h') setDockOpen((v) => !v);
      if (e.code === 'KeyU' || k === 'u') setMapOpen((v) => !v);
      if (e.code === 'Escape' || k === 'escape') {
        setAtlasOpen(false);
        setMapOpen(false);
      }
    };
    window.addEventListener('keydown', onH);
    return () => window.removeEventListener('keydown', onH);
  }, []);

  const filteredWorlds = useMemo(() => {
    return ANIME_WORLDS_3D.filter((w) => {
      if (atlasFilter === 'ally') return w.hero.role === 'ally';
      if (atlasFilter === 'rival') return w.hero.role === 'rival';
      if (atlasFilter === 'cleared') return hud.clearedWorldIndices.includes(w.index);
      return true;
    });
  }, [atlasFilter, hud.clearedWorldIndices]);

  const nearestFriend = hud.friends
    .filter((f) => !f.rescued)
    .sort((a, b) => a.distance - b.distance)[0];
  const lowHp = hud.phase === 'PLAYING' && hud.hp / hud.maxHp < 0.34;
  const vignetteRed = Math.min(0.62, hud.damageFlash * 0.55 + (lowHp ? 0.22 : 0));

  return (
    <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden bg-[#0f172a] text-slate-100 select-none">
      {/* Isolated WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Crisp Edge Feedback Overlays (zero backdrop-filter) */}
      {vignetteRed > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-75"
          style={{
            boxShadow: `inset 0 0 110px 28px rgba(220, 38, 38, ${vignetteRed.toFixed(2)})`,
          }}
        />
      )}
      {(hud.speedFlash > 0.02 || hud.bankaiActive || hud.soulFever) && hud.phase === 'PLAYING' && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            boxShadow: `inset 0 0 95px 18px ${
              hud.bankaiActive
                ? 'rgba(239, 68, 68, 0.26)'
                : hud.soulFever
                  ? 'rgba(250, 204, 21, 0.22)'
                  : `rgba(56, 189, 248, ${(hud.speedFlash * 0.35).toFixed(2)})`
            }`,
          }}
        />
      )}

      {/* Dramatic Sword Slow-Motion Cinema Overlay (Speedlines + Letterbox + Callout) */}
      {hud.slowMoActive && hud.phase === 'PLAYING' && (
        <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
          {/* Subtle high-contrast golden/crimson edge glow */}
          <div
            className="absolute inset-0"
            style={{
              opacity: hud.slowMoIntensity,
              boxShadow: `inset 0 0 130px 36px ${
                hud.bankaiActive ? 'rgba(220, 38, 38, 0.36)' : 'rgba(250, 204, 21, 0.28)'
              }`,
            }}
          />
          {/* Radial anime sword speedlines */}
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            className="w-full h-full opacity-45"
            style={{ opacity: hud.slowMoIntensity * 0.45 }}
          >
            <g stroke={hud.bankaiActive ? '#fca5a5' : '#fef08a'} strokeWidth="2.2" strokeLinecap="round">
              {Array.from({ length: 28 }).map((_, i) => {
                const ang = (i / 28) * Math.PI * 2;
                const x1 = 500 + Math.cos(ang) * 310;
                const y1 = 300 + Math.sin(ang) * 190;
                const x2 = 500 + Math.cos(ang) * 640;
                const y2 = 300 + Math.sin(ang) * 420;
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeOpacity={i % 2 === 0 ? 0.72 : 0.35} />;
              })}
            </g>
          </svg>
          {/* Slim top & bottom cinematic letterbox bars */}
          <div
            className="absolute top-0 inset-x-0 bg-black/85 transition-all duration-150"
            style={{ height: `${Math.round(hud.slowMoIntensity * 30)}px` }}
          />
          <div
            className="absolute bottom-0 inset-x-0 bg-black/85 transition-all duration-150"
            style={{ height: `${Math.round(hud.slowMoIntensity * 30)}px` }}
          />
          {hud.slowMoLabel && (
            <div className="absolute top-10 inset-x-0 flex justify-center">
              <div className="px-4 py-1 bg-slate-950/88 border border-amber-300/75 rounded text-[11px] font-black tracking-[0.24em] uppercase text-amber-200 shadow-2xl">
                {hud.slowMoLabel}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Emotional Hostage Story Dialogue Card (Plea & Rescue Reunion) */}
      {hud.storyCard && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-28 inset-x-0 flex justify-center pointer-events-none z-20 px-4">
          <div
            className="w-[min(560px,88vw)] bg-slate-950/94 rounded-xl px-4 py-3 shadow-2xl border"
            style={{
              borderColor: hud.storyCard.mood === 'rescue' ? hud.storyCard.color : '#fbbf24',
              boxShadow: `0 12px 36px rgba(0,0,0,0.65), 0 0 28px ${
                hud.storyCard.mood === 'rescue' ? `${hud.storyCard.color}33` : 'rgba(251,191,36,0.22)'
              }`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${hud.storyCard.color}28`,
                    border: `1.5px solid ${hud.storyCard.color}`,
                  }}
                >
                  <Heart
                    className="w-3.5 h-3.5"
                    style={{ color: hud.storyCard.mood === 'rescue' ? hud.storyCard.color : '#fbbf24' }}
                    fill={hud.storyCard.mood === 'rescue' ? hud.storyCard.color : 'none'}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-extrabold text-white truncate">
                    {hud.storyCard.name}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wide uppercase text-amber-300/90 truncate">
                    {hud.storyCard.role}
                  </div>
                </div>
              </div>
              <div className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-slate-900 border border-slate-700/80 text-slate-200 shrink-0">
                Bonds {hud.storyCard.rescuedCount}/{hud.storyCard.totalFriends}
              </div>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed italic text-slate-100">
              “{hud.storyCard.quote}”
            </p>
            {hud.storyCard.reply && (
              <div className="mt-1.5 text-[10.5px] font-medium text-sky-300/95">
                {hud.storyCard.reply}
              </div>
            )}
          </div>
        </div>
      )}

      {/* World Start Hero VS Bleach Villain Commander Spotlight Card */}
      {hud.worldIntroVisible && hud.phase === 'PLAYING' && !atlasOpen && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 px-4 pointer-events-auto">
          <div
            className="w-[min(650px,94vw)] bg-slate-950/95 rounded-2xl p-4 shadow-2xl border flex items-center gap-4"
            style={{
              borderColor: hud.heroAccent,
              boxShadow: `0 18px 46px rgba(0,0,0,0.75), 0 0 36px ${hud.heroAccent}38`,
            }}
          >
            <HeroPortrait hero={hud.heroSpec} size={90} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 truncate">
                  World {hud.worldIndex + 1} · {hud.worldSeries}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase shrink-0 ${
                    hud.heroRole === 'ally'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  {hud.heroRole}
                </span>
              </div>
              <div className="text-[18px] font-black text-white leading-tight mt-0.5 truncate">
                {hud.heroName}
              </div>
              <div className="text-[10.5px] font-semibold text-sky-300 truncate">{hud.heroTitle}</div>
              <p className="text-[10.5px] text-slate-300 leading-snug mt-1 line-clamp-2">
                {hud.heroBioLine}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1 text-[9px] font-semibold">
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                  J · {hud.heroMeleeName}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-sky-500/50 text-sky-300">
                  K · {hud.heroBlastName}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/50 text-amber-300">
                  V · {hud.heroUltimateName}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={() => {
                    ctrlRef.current?.togglePlayableHero(true);
                    ctrlRef.current?.dismissWorldIntro();
                  }}
                  className="px-3 py-1 rounded-md text-[10.5px] font-extrabold text-slate-950 transition-transform hover:scale-[1.03]"
                  style={{ backgroundColor: hud.heroAccent }}
                >
                  Play as {hud.heroName.split(' ')[0]} (C)
                </button>
                <button
                  onClick={() => ctrlRef.current?.dismissWorldIntro()}
                  className="px-3 py-1 rounded-md text-[10.5px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  Continue
                </button>
              </div>
            </div>
            {/* VS Bleach Villain Commander Panel */}
            <div className="hidden sm:flex flex-col items-center shrink-0 pl-3 border-l border-rose-500/35">
              <span className="text-[9px] font-black tracking-[0.2em] text-rose-400 uppercase mb-1">
                VS LEADER
              </span>
              <HeroPortrait hero={hud.villainSpec} size={74} className="!border-rose-500" />
              <div className="text-[11px] font-extrabold text-rose-200 mt-1 max-w-[110px] truncate text-center">
                {hud.villainName.split(' ')[0]}
              </div>
              <div className="text-[8.5px] text-rose-400/90 max-w-[112px] truncate text-center">
                {hud.villainArc}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top-Left HUD */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-2 max-w-[290px]">
        <div className="bg-slate-950/88 border border-slate-700/80 rounded-lg px-3.5 py-2.5 shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold tracking-tight text-white">Soul Quest 3D</span>
            <span className="text-[10.5px] text-amber-300 font-mono-tabular font-semibold">
              World {hud.worldIndex + 1}/{hud.totalWorlds}
            </span>
          </div>
          <div className="text-[11px] font-semibold text-sky-300 mt-0.5 truncate">
            {hud.worldName} · <span className="text-slate-300 font-normal">{hud.worldSeries}</span>
          </div>
          <div className="text-[10.5px] text-slate-300 mt-0.5 font-mono-tabular">
            Friends {hud.rescuedCount}/{hud.totalFriends} · Seals {hud.puzzlesSolved}/{hud.totalPuzzles} · Orbs {hud.soulOrbs}
          </div>
          <div className="text-[10px] text-amber-300/95 mt-0.5 font-mono-tabular flex items-center gap-1.5">
            <Gem className="w-3 h-3 shrink-0" />
            <span>Treasures {hud.treasuresFound}/{hud.totalTreasures} · Lakes {hud.mapLakes.length} · Houses {hud.mapHouses.length}</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 font-mono-tabular">
            Cleared {hud.clearedWorldIndices.length}/{hud.totalWorlds} · {hud.score.toLocaleString()} pts
            {hud.gamepadConnected ? ' · Pad' : ''}
          </div>

          {/* Active Hero & Companion Switch Line */}
          <div className="mt-2 pt-1.5 border-t border-slate-800/90 flex items-center justify-between gap-2 text-[10.5px]">
            <div className="flex items-center gap-2 min-w-0">
              <HeroPortrait
                hero={
                  hud.playingAsHero
                    ? hud.heroSpec
                    : {
                        ...hud.heroSpec,
                        name: 'Ichigo Kurosaki',
                        accentColor: '#f59e0b',
                        energyColor: '#38bdf8',
                        role: 'ally',
                      }
                }
                size={32}
                className="!rounded-md"
              />
              <div className="min-w-0">
                <div className="truncate font-bold text-white leading-tight">
                  {hud.playingAsHero ? hud.heroName : 'Ichigo Kurosaki'}
                </div>
                <div className="truncate text-[9px] text-amber-300">
                  Press C: {hud.playingAsHero ? 'Switch to Ichigo' : `Play ${hud.heroName.split(' ')[0]}`}
                </div>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded font-bold text-[9.5px] tracking-wide uppercase shrink-0 ${
                hud.playingAsHero
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : hud.heroRole === 'ally'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : hud.heroAlive
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {hud.playingAsHero ? 'Playing' : hud.heroRole === 'ally' ? 'Ally' : hud.heroAlive ? 'Rival Duel' : 'Defeated'}
            </span>
          </div>

          {hud.phase !== 'TITLE' && (
            <div className="mt-2 flex flex-col gap-1.5">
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

              {/* Reiatsu Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-sky-300 w-7">SP</span>
                <div className="flex-1 h-2 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-100"
                    style={{ width: `${(hud.reiatsu / hud.maxReiatsu) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-300 w-12 text-right">
                  {hud.reiatsu}%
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

              {/* Bankai Surge Bar */}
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
                      width: `${hud.bankaiActive ? Math.min(100, (hud.bankaiTimeLeft / 11.5) * 100) : hud.bankaiCharge}%`,
                    }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-amber-300 w-12 text-right">
                  {hud.bankaiActive ? `${hud.bankaiTimeLeft}s` : hud.bankaiCharge >= 100 ? 'READY' : `${hud.bankaiCharge}%`}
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

        {/* Counter Ready & Combo Badges */}
        {hud.counterBuff && hud.phase === 'PLAYING' && (
          <div className="bg-amber-500/95 text-slate-950 font-black text-[11px] rounded-md px-2.5 py-1 self-start flex items-center gap-1 shadow-lg">
            <Sparkles className="w-3.5 h-3.5" /> COUNTER CRIT READY (1.85×)
          </div>
        )}

        {hud.comboCount >= 3 && hud.phase === 'PLAYING' && (
          <div className="bg-slate-950/90 border border-amber-400/65 rounded-lg px-3 py-1 self-start">
            <span className="text-[16px] font-black text-amber-300 font-mono-tabular">
              {hud.comboCount} HIT
            </span>
            <span className="text-[10px] text-slate-200 ml-2 uppercase tracking-wider font-bold">
              {hud.soulFever ? 'Soul Fever!' : hud.comboCount >= 6 ? 'Fierce' : 'Combo'}
            </span>
          </div>
        )}

        {/* Locked-on Target Bar */}
        {hud.lockTargetName && hud.phase === 'PLAYING' && (
          <div className="bg-slate-950/88 border border-amber-400/50 rounded-lg px-3 py-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-amber-300 truncate">{hud.lockTargetName}</span>
              <span className="font-mono-tabular text-slate-300">
                {Math.round(hud.lockTargetHpPct * 100)}%
              </span>
            </div>
            <div className="h-1.5 bg-slate-900 rounded-sm overflow-hidden mt-1">
              <div
                className="h-full bg-rose-500 transition-all duration-100"
                style={{ width: `${hud.lockTargetHpPct * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* 4-Weapon Zanpakuto Switcher Bar */}
        {hud.phase === 'PLAYING' && (
          <div className="bg-slate-950/88 border border-slate-700/80 rounded-lg px-2.5 py-2 pointer-events-auto shadow-lg">
            <div className="flex items-center justify-between text-[9.5px] mb-1.5">
              <span className="font-bold text-slate-200 truncate">
                {hud.weaponName}
              </span>
              <span className="font-mono-tabular px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                Lv.{hud.weaponLevel}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {WEAPONS_3D_LIST.map((w) => {
                const active = hud.weaponIndex === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => ctrlRef.current?.selectWeapon(w.id)}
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
      {hud.phase === 'PLAYING' && !hud.bossName && !hud.worldIntroVisible && !hud.activeDialogue && (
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

      {/* Top-Center Boss / Bleach Villain Commander Health Bar */}
      {hud.bossName && hud.phase === 'PLAYING' && !hud.worldIntroVisible && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 w-[min(480px,68vw)] pointer-events-none">
          <div className="bg-slate-950/94 border border-rose-500/75 rounded-xl px-3.5 py-2 shadow-2xl flex items-center gap-3">
            {hud.bossName === hud.villainName && (
              <HeroPortrait hero={hud.villainSpec} size={42} className="!rounded-lg !border-rose-500" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-extrabold tracking-wide uppercase text-rose-300 truncate">
                  {hud.bossName}
                  {hud.bossEnraged ? <span className="text-red-400 ml-1.5">· ENRAGED</span> : null}
                </span>
                <span className="font-mono-tabular text-slate-200 ml-2">
                  {Math.round(hud.bossHpPct * 100)}%
                </span>
              </div>
              {hud.bossName === hud.villainName && (
                <div className="text-[9.5px] text-amber-300/95 truncate">
                  {hud.villainTitle} · Leading {hud.villainLeadingCount} enemies · {hud.villainAttack}
                </div>
              )}
              <div className="h-2.5 bg-slate-900 border border-rose-900/80 rounded-sm overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-rose-500 to-amber-400 transition-all duration-100"
                  style={{ width: `${hud.bossHpPct * 100}%` }}
                />
              </div>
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
            <Minimap hud={hud} zoom={radarZoom} />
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
          {nearestFriend && (
            <div className="bg-slate-950/88 border border-slate-700/75 rounded-md px-2.5 py-1 text-[10px] text-slate-200 flex items-center gap-1.5 font-mono-tabular pointer-events-none">
              <Compass className="w-3 h-3 text-amber-300" />
              <span>
                {nearestFriend.name.split(' ')[0]} · {nearestFriend.distance}m
              </span>
            </div>
          )}
        </div>
      )}

      {/* Center Toast Callout */}
      {hud.toastText && hud.phase === 'PLAYING' && !hud.worldIntroVisible && (
        <div className="absolute top-20 inset-x-0 flex flex-col items-center pointer-events-none z-10 px-4">
          <div
            className={`bg-slate-950/92 border rounded-lg px-5 py-2.5 text-center shadow-2xl ${
              hud.bankaiActive ? 'border-rose-500/80' : 'border-amber-400/65'
            }`}
          >
            <div
              className={`text-[15px] font-extrabold tracking-tight ${
                hud.bankaiActive ? 'text-rose-400' : 'text-amber-300'
              }`}
            >
              {hud.toastText}
            </div>
            {hud.toastSub && (
              <div className="text-[11.5px] text-slate-200 mt-0.5">{hud.toastSub}</div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Written NPC Dialogue Panel */}
      {hud.activeDialogue && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-20 inset-x-0 flex justify-center z-30 px-4 pointer-events-auto">
          <div className="w-[min(640px,94vw)] bg-slate-950/96 border-2 border-amber-400/80 rounded-2xl p-4 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <HeroPortrait hero={hud.activeDialogue.portraitSpec} size={68} className="!rounded-xl shrink-0" />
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
                      onClick={() => ctrlRef.current?.selectDialogueAction(choice.id)}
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

      {/* Idle Keyboard Control Reminder Banner */}
      {hud.showIdleHint && !hud.promptText && !hud.activeDialogue && hud.phase === 'PLAYING' && (
        <div className="absolute bottom-24 inset-x-0 flex justify-center pointer-events-none z-10 px-4">
          <div className="bg-slate-950/90 border border-amber-400/55 text-slate-100 text-[11px] font-mono-tabular px-4 py-1.5 rounded-md shadow-xl">
            <span className="text-amber-300 font-bold">Move:</span> WASD / Arrows ·{' '}
            <span className="text-amber-300 font-bold">Slash:</span> J ·{' '}
            <span className="text-amber-300 font-bold">Getsuga:</span> K ·{' '}
            <span className="text-amber-300 font-bold">Dash/Counter:</span> Shift ·{' '}
            <span className="text-amber-300 font-bold">Horse:</span> B ·{' '}
            <span className="text-amber-300 font-bold">40 Worlds:</span> M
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

      {/* On-Screen Virtual Analog Joystick (Bottom-Left) */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1">
          <VirtualJoystick onMove={(x, y) => ctrlRef.current?.setVirtualStick(x, y)} />
          <span className="text-[9px] text-slate-300 bg-slate-950/75 px-1.5 py-0.5 rounded">
            Move Stick
          </span>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      {hud.phase === 'PLAYING' && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[76vw]">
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
                onClick={() => ctrlRef.current?.triggerAction('attack')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Sword className="w-3 h-3" /> {hud.activeMeleeName} (J)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('getsuga')}
                className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
              >
                <Zap className="w-3 h-3" /> {hud.activeBlastName} (K)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('bankai')}
                disabled={!hud.bankaiActive && hud.bankaiCharge < 100}
                className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
                  hud.bankaiActive
                    ? 'bg-red-600 text-white'
                    : hud.bankaiCharge >= 100
                      ? 'bg-gradient-to-r from-amber-500 to-red-600 text-white hover:brightness-110'
                      : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="w-3 h-3" /> {hud.playingAsHero ? 'Awaken (V)' : 'Bankai (V)'}
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('switchHero')}
                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3" /> {hud.playingAsHero ? 'Ichigo (C)' : `${hud.heroName.split(' ')[0]} (C)`}
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('horse')}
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
                onClick={() => ctrlRef.current?.triggerAction('dash')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Wind className="w-3 h-3" /> {hud.isMounted ? 'Gallop (Shift)' : 'Dash (Shift)'}
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('jump')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-medium whitespace-nowrap"
              >
                {hud.isGliding ? 'Drop' : 'Jump (Space)'}
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('interact')}
                className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Shield className="w-3 h-3" /> Free/Gate (F)
              </button>
              <button
                onClick={() => ctrlRef.current?.triggerAction('lockOn')}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                  hud.isLocked ? 'bg-amber-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                Lock (Z)
              </button>
              <button
                onClick={() => setMapOpen(true)}
                className="px-2.5 py-1 rounded bg-sky-800 hover:bg-sky-700 text-sky-100 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                title="Open Useful Tactical Map & Shunpo Warp (U)"
              >
                <MapIcon className="w-3 h-3" /> Map (U)
              </button>
              <button
                onClick={() => setAtlasOpen(true)}
                className="px-2.5 py-1 rounded bg-violet-700 hover:bg-violet-600 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Globe className="w-3 h-3" /> 40 Worlds (M)
              </button>
              <button
                onClick={() => ctrlRef.current?.nextWorld()}
                title="Jump to Next World (N)"
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <SkipForward className="w-3 h-3" /> Next (N)
              </button>
              <button
                onClick={() => setMusicOn((v) => !v)}
                title="Toggle Music"
                className={`p-1.5 rounded ${musicOn ? 'bg-slate-800 text-amber-400' : 'bg-slate-900 text-slate-500'}`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setMuted((v) => !v)}
                title="Toggle Sound"
                className="p-1.5 rounded bg-slate-800 text-slate-200"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => ctrlRef.current?.startGame()}
                title="Restart World"
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* 40-World Crossover Atlas Modal */}
      {atlasOpen && (
        <div className="absolute inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-700 rounded-xl w-full max-w-4xl max-h-[84vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <div className="text-[16px] font-extrabold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-violet-400" />
                  40 Anime Crossover Worlds Atlas
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {ANIME_WORLDS_3D.filter((w) => w.hero.role === 'ally').length} Ally Worlds (Hero fights beside Ichigo) ·{' '}
                  {ANIME_WORLDS_3D.filter((w) => w.hero.role === 'rival').length} Rival Worlds (Hero duels Ichigo) · 10× Open-World Scale
                </div>
              </div>
              <button
                onClick={() => setAtlasOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-2 text-[11px]">
              {(
                [
                  ['all', `All (${ANIME_WORLDS_3D.length})`],
                  ['ally', `Allies (${ANIME_WORLDS_3D.filter((w) => w.hero.role === 'ally').length})`],
                  ['rival', `Rivals (${ANIME_WORLDS_3D.filter((w) => w.hero.role === 'rival').length})`],
                  ['cleared', `Cleared (${hud.clearedWorldIndices.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setAtlasFilter(key)}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                    atlasFilter === key
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredWorlds.map((w) => {
                const isCurrent = w.index === hud.worldIndex;
                const isCleared = hud.clearedWorldIndices.includes(w.index);
                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      ctrlRef.current?.warpToWorld(w.index);
                      setAtlasOpen(false);
                    }}
                    className={`text-left rounded-lg p-3 border transition-colors ${
                      isCurrent
                        ? 'bg-slate-900 border-amber-400'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-600 hover:bg-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        #{w.index + 1} · {w.series}
                      </span>
                      <span
                        className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                          w.hero.role === 'ally'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {w.hero.role === 'ally' ? (
                          <Shield className="w-2.5 h-2.5" />
                        ) : (
                          <Swords className="w-2.5 h-2.5" />
                        )}
                        {w.hero.role}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 mt-1.5">
                      <HeroPortrait hero={w.hero} size={46} className="!rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/25"
                            style={{
                              background: `linear-gradient(135deg, ${w.groundPrimary}, ${w.skyMid})`,
                            }}
                          />
                          <span className="text-[12.5px] font-bold text-white truncate">{w.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-300 mt-0.5 truncate">
                          Hero: <span className="text-sky-300 font-medium">{w.hero.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          Leader: <span className="text-rose-300 font-medium">{getWorldVillainCommander(w.index).name}</span>
                          {isCleared ? <span className="text-emerald-400 ml-1.5 font-bold">· CLEARED</span> : null}
                        </div>
                      </div>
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
        <div className="absolute inset-0 z-30 bg-slate-950/84 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-700 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <div className="text-[16px] font-extrabold text-white flex items-center gap-2">
                  <MapIcon className="w-4 h-4 text-sky-400" />
                  Tactical World Map — {hud.worldName}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Click anywhere on the map to Shunpo Warp there instantly · Treasures {hud.treasuresFound}/{hud.totalTreasures} · {hud.mapRevealed ? 'All Treasures Revealed!' : 'Open a Map Chest to reveal all treasures'}
                </div>
              </div>
              <button
                onClick={() => setMapOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4 items-start">
              <TacticalMap3D
                hud={hud}
                onWarp={(wx, wz) => {
                  ctrlRef.current?.warpToPoint(wx, wz);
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
                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Friend / Ally</div>
                    <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Boss / Rival</div>
                    <div className="flex items-center gap-2"><span className="w-4 h-0.5 border-t-2 border-dashed border-amber-400 inline-block" /> Journey Route</div>
                    <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-950 font-black text-[9px] inline-flex items-center justify-center">?</span> Informant</div>
                    <div className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-full bg-yellow-300 text-slate-950 font-black text-[9px] inline-flex items-center justify-center">★</span> Active Target</div>
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 flex flex-col gap-1.5">
                  <div className="font-bold text-sky-300 uppercase text-[10px]">Quick Shunpo Warp</div>
                  <button
                    onClick={() => {
                      ctrlRef.current?.warpToPoint(hud.storyTargetX + 6, hud.storyTargetZ + 6);
                      setMapOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 text-left text-amber-200 font-bold"
                  >
                    ★ Story Waypoint
                  </button>
                  <button
                    onClick={() => {
                      ctrlRef.current?.warpToPoint(0, 18);
                      setMapOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-left text-slate-100 font-semibold"
                  >
                    Center Shrine Plaza
                  </button>
                  {(() => {
                    const ch = hud.minimapEntities.find((e) => e.kind === 'chest');
                    return ch ? (
                      <button
                        onClick={() => {
                          ctrlRef.current?.warpToPoint(ch.x + 8, ch.z + 8);
                          setMapOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-left text-amber-200 font-semibold"
                      >
                        Nearest Treasure
                      </button>
                    ) : null;
                  })()}
                  {(() => {
                    const fr = hud.minimapEntities.find((e) => e.kind === 'friend_trapped');
                    return fr ? (
                      <button
                        onClick={() => {
                          ctrlRef.current?.warpToPoint(fr.x + 14, fr.z + 14);
                          setMapOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-left text-sky-200 font-semibold"
                      >
                        Next Trapped Friend
                      </button>
                    ) : null;
                  })()}
                  {hud.mapLakes[0] && (
                    <button
                      onClick={() => {
                        const lk = hud.mapLakes[0];
                        ctrlRef.current?.warpToPoint(lk.x, lk.z);
                        setMapOpen(false);
                      }}
                      className="px-2.5 py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-left text-cyan-200 font-semibold"
                    >
                      Bridged Lake Shore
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
              Soul Quest 3D · 40 Worlds
            </div>
            <p className="text-[12px] text-slate-300 mt-1">
              Explore a 10× giant open world across 40 iconic animated-series realms. Battle series villains, fight beside heroic Allies, duel legendary Rivals, master Shunpo Counters, and rescue all friends.
            </p>

            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left text-[11px]">
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold mb-1.5">
                  <Keyboard className="w-3.5 h-3.5" /> Keyboard & Mouse
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div>WASD / Arrows — Move · Drag / Q E — Camera</div>
                  <div>J — 3-Hit Slash · K — Getsuga · V — Bankai</div>
                  <div>Shift — Dash / Sprint / Counter · Space — Jump / Glide</div>
                  <div>F — Seal / Free / Portal · M — 40 Worlds · N — Next</div>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-sky-300 font-bold mb-1.5">
                  <Gamepad2 className="w-3.5 h-3.5" /> Joystick / Controller
                  {hud.gamepadConnected && (
                    <span className="ml-auto text-[10px] text-emerald-400 font-normal">
                      {hud.gamepadName ?? 'Connected'}
                    </span>
                  )}
                </div>
                <div className="text-slate-300 leading-relaxed font-mono-tabular text-[10.5px]">
                  <div>L-Stick / D-Pad / Touch Stick — Move · R-Stick — Cam</div>
                  <div>X — Slash · Y / RT — Getsuga · LT — Bankai</div>
                  <div>B — Flash Step Counter · A — Jump / Glide</div>
                  <div>RB — Seal / Free / Portal · LB — Lock-On</div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => ctrlRef.current?.startGame()}
                className="px-8 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[13px] inline-flex items-center gap-2 transition-colors shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Adventure
              </button>
              <button
                onClick={() => setAtlasOpen(true)}
                className="px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-600 text-white font-bold text-[12.5px] inline-flex items-center gap-1.5 transition-colors shadow-lg"
              >
                <Globe className="w-4 h-4" />
                Choose World (40)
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
              {hud.phase === 'VICTORY' ? 'Multiverse Saved!' : 'Fallen in Battle'}
            </div>
            <p className="text-[13px] text-slate-300 mt-1.5">
              {hud.phase === 'VICTORY'
                ? 'You cleared every crossover realm across all 40 animated worlds!'
                : 'Gather your spiritual pressure and rise again.'}
            </p>
            <div className="text-[12px] text-slate-400 font-mono-tabular mt-3">
              Cleared: {hud.clearedWorldIndices.length}/{hud.totalWorlds} · Counters: {hud.perfectDodges} · Score:{' '}
              {hud.score.toLocaleString()}
            </div>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                onClick={() => ctrlRef.current?.startGame()}
                className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[13px] inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                onClick={() => setAtlasOpen(true)}
                className="px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-600 text-white font-bold text-[12.5px] inline-flex items-center gap-1.5"
              >
                <Globe className="w-4 h-4" />
                Atlas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
