import {
  CinemaAspectRatio,
  CinemaLightingPreset,
  CinemaSettings,
  CinemaShot,
  SceneObjectData,
  WorldSettings,
} from '../types/studio';
import { createLightObject, nextId } from './defaultScene';

export const DEFAULT_CINEMA_SETTINGS: CinemaSettings = {
  projectTitle: 'Starlight Feature',
  sequenceName: 'SQ010_PROLOGUE',
  aspectRatio: '2.39:1',
  showLetterbox: true,
  showSafeGuides: true,
  showRuleOfThirds: true,
  focalLength: 35,
  directorCutPlayback: true,
  activeShotId: 'shot_010',
};

export function createDefaultCinemaShots(): CinemaShot[] {
  return [
    {
      id: 'shot_010',
      code: 'SH010',
      title: 'Establishing Wide',
      cameraPosition: [6.2, 3.2, 6.8],
      cameraTarget: [0, 1.0, 0],
      focalLength: 35,
      startFrame: 1,
      endFrame: 40,
      notes: 'Master wide framing showing hero character, props, and rim lighting.',
    },
    {
      id: 'shot_020',
      code: 'SH020',
      title: 'Hero Medium 50mm',
      cameraPosition: [1.6, 1.75, 3.3],
      cameraTarget: [0, 1.25, 0],
      focalLength: 50,
      startFrame: 41,
      endFrame: 80,
      notes: 'Intimate Pixar-style portrait framing on hero silhouette.',
    },
    {
      id: 'shot_030',
      code: 'SH030',
      title: 'Dramatic Low Angle',
      cameraPosition: [-3.4, 0.95, 3.8],
      cameraTarget: [0, 1.35, 0],
      focalLength: 24,
      startFrame: 81,
      endFrame: 120,
      notes: 'Dynamic wide-angle heroic perspective with cool rim separation.',
    },
  ];
}

export function focalLengthToFov(focalLengthMm: number): number {
  const clamped = Math.max(14, Math.min(180, focalLengthMm));
  // Standard 35mm full-frame vertical sensor height = 24mm
  const rad = 2 * Math.atan(24 / (2 * clamped));
  return Number(((rad * 180) / Math.PI).toFixed(2));
}

export function getCinemaResolution(aspect: CinemaAspectRatio): { width: number; height: number } {
  switch (aspect) {
    case '2.39:1':
      return { width: 1920, height: 804 };
    case '1.85:1':
      return { width: 1920, height: 1038 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '16:9':
    default:
      return { width: 1920, height: 1080 };
  }
}

export function getAspectNumeric(aspect: CinemaAspectRatio): number {
  switch (aspect) {
    case '2.39:1':
      return 2.39;
    case '1.85:1':
      return 1.85;
    case '1:1':
      return 1;
    case '16:9':
    default:
      return 16 / 9;
  }
}

export function applyCinemaLightingPreset(
  preset: CinemaLightingPreset,
  objects: SceneObjectData[],
): {
  nextObjects: SceneObjectData[];
  worldPatch: Partial<WorldSettings>;
} {
  const nonLights = objects.filter((o) => o.kind !== 'light');

  if (preset === 'pixar_studio') {
    const key = createLightObject('directional', 'Pixar Warm Key', [6.0, 8.0, 5.2]);
    if (key.lightProps) {
      key.lightProps.color = '#ffe5c4';
      key.lightProps.intensity = 2.6;
    }
    const fill = createLightObject('point', 'Soft Sky Fill', [-5.5, 4.2, 4.0]);
    if (fill.lightProps) {
      fill.lightProps.color = '#9dc8ff';
      fill.lightProps.intensity = 2.4;
      fill.lightProps.castShadow = false;
    }
    const rim = createLightObject('spot', 'Cinema Rim Kicker', [-3.8, 4.6, -4.8]);
    if (rim.lightProps) {
      rim.lightProps.color = '#6cb4ff';
      rim.lightProps.intensity = 6.5;
      rim.lightProps.angle = 45;
      rim.lightProps.castShadow = false;
    }
    return {
      nextObjects: [...nonLights, key, fill, rim],
      worldPatch: {
        backgroundColor: '#1b202b',
        environmentIntensity: 0.9,
        ambientIntensity: 0.42,
        exposure: 1.15,
        fogEnabled: true,
        fogDensity: 0.014,
        shadowsEnabled: true,
      },
    };
  }

  if (preset === 'golden_hour') {
    const sun = createLightObject('directional', 'Golden Hour Sun', [8.5, 3.2, -3.5]);
    if (sun.lightProps) {
      sun.lightProps.color = '#ffb36b';
      sun.lightProps.intensity = 3.2;
    }
    const bounce = createLightObject('point', 'Warm Bounce Fill', [-4.5, 2.5, 4.8]);
    if (bounce.lightProps) {
      bounce.lightProps.color = '#ffd6a5';
      bounce.lightProps.intensity = 2.1;
      bounce.lightProps.castShadow = false;
    }
    const skyRim = createLightObject('point', 'Twilight Rim', [-3.0, 5.5, -5.0]);
    if (skyRim.lightProps) {
      skyRim.lightProps.color = '#8aa8ff';
      skyRim.lightProps.intensity = 3.0;
      skyRim.lightProps.castShadow = false;
    }
    return {
      nextObjects: [...nonLights, sun, bounce, skyRim],
      worldPatch: {
        backgroundColor: '#2a1f24',
        environmentIntensity: 0.78,
        ambientIntensity: 0.48,
        exposure: 1.18,
        fogEnabled: true,
        fogDensity: 0.022,
        shadowsEnabled: true,
      },
    };
  }

  if (preset === 'noir_silhouette') {
    const key = createLightObject('spot', 'Overhead Noir Spot', [2.5, 7.5, 2.0]);
    if (key.lightProps) {
      key.lightProps.color = '#f8fafc';
      key.lightProps.intensity = 7.5;
      key.lightProps.angle = 32;
    }
    const rim = createLightObject('point', 'Razor Back Rim', [0, 3.6, -4.6]);
    if (rim.lightProps) {
      rim.lightProps.color = '#93c5fd';
      rim.lightProps.intensity = 6.2;
      rim.lightProps.castShadow = false;
    }
    return {
      nextObjects: [...nonLights, key, rim],
      worldPatch: {
        backgroundColor: '#0e1015',
        environmentIntensity: 0.35,
        ambientIntensity: 0.16,
        exposure: 1.05,
        fogEnabled: true,
        fogDensity: 0.026,
        shadowsEnabled: true,
      },
    };
  }

  // scifi_neon
  const key = createLightObject('directional', 'Cool Stage Key', [5.0, 7.0, 4.5]);
  if (key.lightProps) {
    key.lightProps.color = '#d8e8ff';
    key.lightProps.intensity = 2.1;
  }
  const cyanRim = createLightObject('point', 'Cyan Rim Accent', [-4.5, 3.2, -3.5]);
  if (cyanRim.lightProps) {
    cyanRim.lightProps.color = '#38bdf8';
    cyanRim.lightProps.intensity = 6.0;
    cyanRim.lightProps.castShadow = false;
  }
  const amberKick = createLightObject('point', 'Amber Practical Kicker', [4.2, 2.4, -3.8]);
  if (amberKick.lightProps) {
    amberKick.lightProps.color = '#f59e0b';
    amberKick.lightProps.intensity = 5.0;
    amberKick.lightProps.castShadow = false;
  }
  return {
    nextObjects: [...nonLights, key, cyanRim, amberKick],
    worldPatch: {
      backgroundColor: '#101521',
      environmentIntensity: 0.8,
      ambientIntensity: 0.28,
      exposure: 1.15,
      fogEnabled: true,
      fogDensity: 0.018,
      shadowsEnabled: true,
    },
  };
}

export function makeShotId(): string {
  return nextId('shot');
}
