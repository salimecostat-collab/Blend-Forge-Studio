import { CrossoverHeroSpec } from '../types/bleach';

import gojoImg from '../assets/images/hero_gojo_1798726785144.jpg';
import gokuImg from '../assets/images/hero_goku_1798726785766.jpg';
import ichigoImg from '../assets/images/hero_ichigo_1798726787642.jpg';
import killuaImg from '../assets/images/hero_killua_1798726845612.jpg';
import leviImg from '../assets/images/hero_levi_1798726846060.jpg';
import narutoImg from '../assets/images/hero_naruto_1798726785508.jpg';
import natsuImg from '../assets/images/hero_natsu_1798726846862.jpg';
import rukiaImg from '../assets/images/hero_rukia_1798726784721.jpg';
import tanjiroImg from '../assets/images/hero_tanjiro_1798726786481.jpg';
import aizenImg from '../assets/images/villain_aizen_1798726847118.jpg';
import grimmjowImg from '../assets/images/villain_grimmjow_1798726849123.jpg';
import ulquiorraImg from '../assets/images/villain_ulquiorra_1798726846808.jpg';

const REAL_PORTRAITS: Record<string, string> = {
  'Ichigo Kurosaki': ichigoImg,
  'Rukia Kuchiki': rukiaImg,
  'Naruto Uzumaki': narutoImg,
  Goku: gokuImg,
  'Monkey D. Luffy': '/assets/aistudio/image_4e4707f6.png',
  'Satoru Gojo': gojoImg,
  'Tanjiro Kamado': tanjiroImg,
  'Killua Zoldyck': killuaImg,
  'Captain Levi': leviImg,
  'Natsu Dragneel': natsuImg,
  'Sosuke Aizen': aizenImg,
  'Ulquiorra Cifer': ulquiorraImg,
  'Grimmjow Jaegerjaquez': grimmjowImg,
};

interface HeroPortraitProps {
  hero: CrossoverHeroSpec;
  series?: string;
  size?: number;
  className?: string;
}

/**
 * Displays high-detail anime portrait artwork when available (including the attached Luffy art
 * and curated generated hero/villain portraits), falling back to a cel-shaded SVG anime bust
 * styled accurately to every remaining world's 3D character colors, hair, eyes, and gear.
 */
export function HeroPortrait({ hero, size = 96, className = '' }: HeroPortraitProps) {
  const realSrc = REAL_PORTRAITS[hero.name];
  if (realSrc) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl border shadow-xl bg-slate-950 ${className}`}
        style={{
          width: size,
          height: size,
          borderColor: hero.accentColor,
          boxShadow: `0 8px 22px rgba(2,6,23,0.72), 0 0 18px ${hero.accentColor}44`,
        }}
      >
        <img
          src={realSrc}
          alt={`${hero.name} portrait`}
          className="w-full h-full object-cover object-top select-none"
          draggable={false}
        />
        <div
          className="pointer-events-none absolute inset-0 rounded-xl"
          style={{
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.22), inset 0 -16px 24px rgba(2,6,23,0.34)',
          }}
        />
      </div>
    );
  }

  const uid = hero.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) + Math.round(size);
  const bgId = `hp-bg-${uid}`;
  const auraId = `hp-aura-${uid}`;
  const rimId = `hp-rim-${uid}`;
  const eyeCol = hero.role === 'rival' ? '#f43f5e' : hero.accentColor;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={`shrink-0 rounded-xl shadow-xl border ${className}`}
      style={{
        borderColor: hero.accentColor,
        boxShadow: `0 8px 22px rgba(2,6,23,0.7), 0 0 16px ${hero.accentColor}38`,
      }}
      aria-label={`${hero.name} portrait`}
    >
      <defs>
        <radialGradient id={bgId} cx="50%" cy="34%" r="76%">
          <stop offset="0%" stopColor={hero.energyColor} stopOpacity="0.6" />
          <stop offset="48%" stopColor={hero.accentColor} stopOpacity="0.22" />
          <stop offset="78%" stopColor="#0f172a" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
        <radialGradient id={auraId} cx="50%" cy="48%" r="46%">
          <stop offset="0%" stopColor={hero.energyColor} stopOpacity="0.72" />
          <stop offset="65%" stopColor={hero.accentColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={hero.accentColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="50%" stopColor={hero.energyColor} stopOpacity="0.08" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* Rich anime speedline backdrop */}
      <rect width="120" height="120" fill={`url(#${bgId})`} />
      <g stroke={hero.energyColor} strokeOpacity="0.28" strokeWidth="2.2">
        {Array.from({ length: 16 }).map((_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={60 + Math.cos(a) * 16}
              y1={54 + Math.sin(a) * 16}
              x2={60 + Math.cos(a) * 82}
              y2={54 + Math.sin(a) * 82}
            />
          );
        })}
      </g>
      <circle cx="60" cy="52" r="46" fill={`url(#${auraId})`} />

      {/* Back accessories (wings, cape, halo, katana) */}
      {hero.accessory === 'wings' && (
        <g fill={hero.energyColor} fillOpacity="0.86" stroke="#020617" strokeOpacity="0.45" strokeWidth="1.2">
          <path d="M58 68 L6 34 L18 60 L10 78 L34 74 L56 82 Z" />
          <path d="M62 68 L114 34 L102 60 L110 78 L86 74 L64 82 Z" />
        </g>
      )}
      {hero.accessory === 'cape' && (
        <path d="M18 122 L30 72 L90 72 L102 122 Z" fill={hero.secondaryColor} stroke="#020617" strokeOpacity="0.5" strokeWidth="1.4" />
      )}
      {hero.accessory === 'halo' && (
        <ellipse
          cx="60"
          cy="17"
          rx="27"
          ry="6.5"
          fill="none"
          stroke={hero.energyColor}
          strokeWidth="3.6"
        />
      )}
      {hero.accessory === 'sword' && (
        <g>
          <rect x="83" y="10" width="6.8" height="76" rx="2" transform="rotate(24 85 50)" fill="#e2e8f0" stroke={hero.energyColor} strokeWidth="1.2" />
          <rect x="75" y="72" width="20" height="4.5" rx="1.2" transform="rotate(24 85 74)" fill="#facc15" />
        </g>
      )}

      {/* Shoulders, High Collar & Cel-Shaded Robe */}
      <path d="M12 122 Q20 82 60 79 Q100 82 108 122 Z" fill={hero.robeColor} stroke="#020617" strokeWidth="1.6" />
      <path d="M12 122 Q20 82 54 80 L48 122 Z" fill="#020617" fillOpacity="0.22" />
      <path d="M36 80 L46 69 L54 84 L60 112 L66 84 L74 69 L84 80 L76 118 L44 118 Z" fill={hero.secondaryColor} stroke="#020617" strokeOpacity="0.4" strokeWidth="1.1" />
      <path d="M40 82 L60 114 L80 82 L71 80 L60 99 L49 80 Z" fill="#020617" fillOpacity="0.24" />
      {/* Rim glow on shoulders */}
      <path d="M18 96 Q34 81 52 80" fill="none" stroke={hero.energyColor} strokeOpacity="0.65" strokeWidth="1.8" />
      <path d="M102 96 Q86 81 68 80" fill="none" stroke={hero.energyColor} strokeOpacity="0.55" strokeWidth="1.5" />

      {hero.accessory === 'scarf' && (
        <path
          d="M32 78 Q60 93 88 78 L96 104 Q70 96 60 108 L29 96 Z"
          fill={hero.secondaryColor}
          stroke="#020617"
          strokeWidth="1.3"
        />
      )}
      {hero.accessory === 'gauntlets' && (
        <g fill={hero.energyColor} stroke="#020617" strokeWidth="1.2">
          <circle cx="26" cy="107" r="11" />
          <circle cx="94" cy="107" r="11" />
        </g>
      )}

      {/* Neck with cast shadow */}
      <rect x="51" y="66" width="18" height="19" rx="4" fill={hero.skinColor} stroke="#020617" strokeWidth="1.1" />
      <path d="M51 67 Q60 76 69 67 L69 75 Q60 81 51 74 Z" fill="#020617" fillOpacity="0.24" />

      {/* Back hair volume */}
      <path
        d="M30 62 Q24 22 60 18 Q96 22 90 62 L85 74 L78 58 L42 58 L35 74 Z"
        fill={hero.hairColor}
        stroke="#020617"
        strokeWidth="1.4"
      />

      {/* Sharp Anime Face / Jawline + Ear */}
      <ellipse cx="37.5" cy="54" rx="4.2" ry="6.2" fill={hero.skinColor} stroke="#020617" strokeWidth="1.1" />
      <ellipse cx="82.5" cy="54" rx="4.2" ry="6.2" fill={hero.skinColor} stroke="#020617" strokeWidth="1.1" />
      <path
        d="M38 47 Q38 68 60 81 Q82 68 82 47 Q82 28 60 28 Q38 28 38 47 Z"
        fill={hero.skinColor}
        stroke="#020617"
        strokeWidth="1.4"
      />
      {/* Left-side cel shadow on cheek/jaw */}
      <path d="M39 48 Q40 67 60 80 L55 78 Q42 64 42 46 Z" fill="#7c2d12" fillOpacity="0.14" />

      {/* Layered Dynamic Spiky Anime Hair Bangs */}
      <path
        d="M33 52 Q30 22 60 19 Q90 22 87 52 L80 42 L74 52 L67 37 L60 51 L53 36 L46 50 L39 41 Z"
        fill={hero.hairColor}
        stroke="#020617"
        strokeWidth="1.3"
      />
      <polygon points="35,40 19,24 44,28" fill={hero.hairColor} stroke="#020617" strokeWidth="1.1" />
      <polygon points="85,40 101,24 76,28" fill={hero.hairColor} stroke="#020617" strokeWidth="1.1" />
      <polygon points="48,24 44,6 60,21" fill={hero.hairColor} stroke="#020617" strokeWidth="1.1" />
      <polygon points="62,21 72,5 77,25" fill={hero.hairColor} stroke="#020617" strokeWidth="1.1" />
      {/* Glossy hair highlight arc */}
      <path d="M44 30 Q60 22 76 30" fill="none" stroke="#ffffff" strokeOpacity="0.32" strokeWidth="2.4" strokeLinecap="round" />

      {/* Horns / Headband / Hat */}
      {hero.accessory === 'horns' && (
        <g fill={hero.energyColor} stroke="#020617" strokeWidth="1.2">
          <polygon points="39,34 25,8 48,25" />
          <polygon points="81,34 95,8 72,25" />
        </g>
      )}
      {hero.accessory === 'headband' && (
        <g>
          <rect x="36" y="33" width="48" height="8.5" rx="3" fill={hero.secondaryColor} stroke="#020617" strokeWidth="1.1" />
          <rect x="50" y="34.5" width="20" height="5.5" rx="1.2" fill={hero.energyColor} />
        </g>
      )}
      {hero.accessory === 'hat' && (
        <g>
          <ellipse cx="60" cy="30" rx="42" ry="7.5" fill={hero.secondaryColor} stroke="#020617" strokeWidth="1.3" />
          <path d="M35 29 Q37 9 60 9 Q83 9 85 29 Z" fill={hero.robeColor} stroke="#020617" strokeWidth="1.2" />
          <rect x="36" y="23.5" width="48" height="4.5" fill={hero.accentColor} />
        </g>
      )}

      {/* Expressive Glowing Shonen Eyes or Visor */}
      {(() => {
        const vnm = hero.name.toLowerCase();
        const isKen = vnm.includes('kenpachi');
        const isYhw = vnm.includes('yhwach');
        const isWhite = vnm.includes('white zangetsu');
        const isGin = vnm.includes('gin') && !vnm.includes('ginjo');
        const isBar = vnm.includes('barragan');
        const isUlq = vnm.includes('ulquiorra');
        return (
          <>
            {hero.accessory === 'visor' ? (
              <rect
                x="39"
                y="48"
                width="42"
                height="10.5"
                rx="4"
                fill={hero.energyColor}
                fillOpacity="0.95"
                stroke="#020617"
                strokeWidth="1.2"
              />
            ) : isGin ? (
              <g>
                <path d="M43 54 Q50 50 56 55" stroke="#020617" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M64 55 Q70 50 77 54" stroke="#020617" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M41.5 47 L56 50" stroke="#020617" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M78.5 47 L64 50" stroke="#020617" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                <polygon
                  points="43,50.5 55.5,53 54,59 44.5,57.5"
                  fill={isWhite || isBar ? '#020617' : '#ffffff'}
                  stroke="#020617"
                  strokeWidth="1.1"
                />
                <polygon
                  points="77,50.5 64.5,53 66,59 75.5,57.5"
                  fill={isWhite || isBar ? '#020617' : '#ffffff'}
                  stroke="#020617"
                  strokeWidth="1.1"
                />
                <circle cx="50.5" cy="55" r="3.1" fill={isWhite ? '#facc15' : eyeCol} />
                <circle cx="69.5" cy="55" r="3.1" fill={isWhite ? '#facc15' : eyeCol} />
                <circle cx="50.5" cy="55" r="1.4" fill="#020617" />
                <circle cx="69.5" cy="55" r="1.4" fill="#020617" />
                <circle cx="51.6" cy="53.6" r="1.1" fill="#ffffff" />
                <circle cx="70.6" cy="53.6" r="1.1" fill="#ffffff" />
                <path d="M41.5 46.5 L56 50.5" stroke="#020617" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M78.5 46.5 L64 50.5" stroke="#020617" strokeWidth="2.5" strokeLinecap="round" />
                {isUlq && (
                  <g fill="#10b981">
                    <rect x="48.5" y="59" width="4" height="14" rx="1.5" />
                    <rect x="67.5" y="59" width="4" height="14" rx="1.5" />
                  </g>
                )}
              </g>
            )}
            {isKen && (
              <g>
                <line x1="36" y1="45" x2="84" y2="57" stroke="#09090b" strokeWidth="2.8" />
                <ellipse cx="49.5" cy="54.5" rx="7.5" ry="6.2" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
                <line x1="65" y1="44" x2="77" y2="66" stroke="#7f1d1d" strokeWidth="2" strokeLinecap="round" />
              </g>
            )}
            {isYhw && (
              <path d="M48 66 Q60 62 72 66 Q66 71 60 67 Q54 71 48 66 Z" fill="#09090b" />
            )}
            {/* Subtle anime nose shadow + confident grin */}
            <path d="M60 58 L59 63 L62 63.5" fill="none" stroke="#7c2d12" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
            {isBar ? (
              <rect x="50" y="67" width="20" height="6" rx="1" fill="#020617" stroke="#f8fafc" strokeDasharray="3 2" strokeWidth="2" />
            ) : (
              <path d="M53.5 69 Q61 73 67.5 67.5" stroke="#7c2d12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            )}
          </>
        );
      })()}

      {/* Crisp energy sparkle particles */}
      <circle cx="22" cy="36" r="2" fill={hero.energyColor} fillOpacity="0.8" />
      <circle cx="99" cy="42" r="2.2" fill={hero.energyColor} fillOpacity="0.75" />
      <circle cx="18" cy="78" r="1.6" fill="#ffffff" fillOpacity="0.7" />
      <circle cx="103" cy="82" r="1.8" fill="#ffffff" fillOpacity="0.65" />

      {/* Subtle rim sheen overlay */}
      <rect width="120" height="120" rx="10" fill={`url(#${rimId})`} pointerEvents="none" />
      <rect x="2.5" y="2.5" width="115" height="115" rx="10" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.2" />
    </svg>
  );
}
