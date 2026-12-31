import JSZip from 'jszip';

export type SteamGameTarget =
  | 'Bleach3D'
  | 'Bleach25D'
  | 'Fighter2D'
  | 'Spider25D'
  | 'Elden22D'
  | 'Game2D'
  | 'All';

export interface SteamAchievementDef {
  id: string;
  name: string;
  description: string;
  hidden: boolean;
}

export interface SteamExportConfig {
  target: SteamGameTarget;
  gameTitle: string;
  appId: string; // e.g. '480' (Spacewar test ID) or real Valve App ID
  developer: string;
  publisher: string;
  version: string;
  description: string;
  genre: string;
  platforms: {
    win: boolean;
    linux: boolean;
    mac: boolean;
  };
  features: {
    steamworks: boolean;
    cloudSaves: boolean;
    achievements: boolean;
    overlay: boolean;
    controller: boolean;
    steamDeck: boolean;
    fullscreen: boolean;
  };
  depotWinId: string;
  depotLinuxId: string;
  depotMacId: string;
  branchName: string;
  achievements: SteamAchievementDef[];
}

export interface SteamGamePreset {
  target: SteamGameTarget;
  title: string;
  subtitle: string;
  genre: string;
  description: string;
  accentA: string;
  accentB: string;
  bgDark: string;
  achievements: SteamAchievementDef[];
}

export const STEAM_GAME_PRESETS: SteamGamePreset[] = [
  {
    target: 'Bleach3D',
    title: 'Soul Quest 3D',
    subtitle: 'Open-World Action Adventure',
    genre: 'Action RPG',
    description:
      'Wield the giant Zangetsu sword across a vast 3D open world. Unlock Rune Seals, defeat Hollows and the Menos Grande, unleash Bankai, and rescue all 5 friends.',
    accentA: '#38bdf8',
    accentB: '#f59e0b',
    bgDark: '#0c1629',
    achievements: [
      { id: 'FIRST_RESCUE', name: 'First Ally Freed', description: 'Rescue your first friend from a spiritual cage.', hidden: false },
      { id: 'SEAL_BREAKER', name: 'Seal Breaker', description: 'Unlock all 3 ancient Rune Pillar puzzles.', hidden: false },
      { id: 'BANKAI_AWAKENED', name: 'Tensa Zangetsu', description: 'Unleash Bankai during combat.', hidden: false },
      { id: 'MENOS_SLAYER', name: 'Menos Slayer', description: 'Defeat the Menos Grande Boss in Obsidian Citadel.', hidden: false },
      { id: 'SOUL_SAVIOR', name: 'Soul Savior', description: 'Rescue all 5 friends and restore peace.', hidden: false },
    ],
  },
  {
    target: 'Bleach25D',
    title: 'Soul Quest 2.5D',
    subtitle: 'Hand-Illustrated 2.5D Open World',
    genre: 'Action Adventure',
    description:
      'Carry the giant Zangetsu across five painted 2.5D realms with Zelda-style camera exploration. Shatter Rune Seals, defeat Hollows and the Menos Grande, unleash Bankai, and rescue all 5 friends.',
    accentA: '#f472b6',
    accentB: '#38bdf8',
    bgDark: '#122026',
    achievements: [
      { id: 'B25_FIRST_RESCUE', name: 'Shrine Liberator', description: 'Free your first friend in the painted Soul World.', hidden: false },
      { id: 'B25_SEALS', name: 'Rune Master', description: 'Complete all 3 ancient Rune Pillar puzzles.', hidden: false },
      { id: 'B25_BANKAI', name: 'Crimson Surge', description: 'Trigger Bankai in 2.5D battle.', hidden: false },
      { id: 'B25_BOSS', name: 'Citadel Victor', description: 'Defeat the Menos Grande in the Obsidian Citadel.', hidden: false },
      { id: 'B25_ALL_FRIENDS', name: 'Guardian of Five', description: 'Rescue all 5 friends across the open world.', hidden: false },
    ],
  },
  {
    target: 'Fighter2D',
    title: 'Heroes Fighter Arena',
    subtitle: '40-Fighter Crossover Brawler',
    genre: 'Fighting',
    description:
      'Command 40 iconic heroes and villains across 7 handcrafted arenas with full keyboard, gamepad, and combo special moves.',
    accentA: '#f43f5e',
    accentB: '#facc15',
    bgDark: '#1b0e16',
    achievements: [
      { id: 'FIRST_KO', name: 'First Knockout', description: 'Win your first arena match.', hidden: false },
      { id: 'PERFECT_ROUND', name: 'Flawless Victory', description: 'Win a round without taking damage.', hidden: false },
      { id: 'ROSTER_MASTER', name: 'Multiverse Champion', description: 'Win matches with fighters from 3 universes.', hidden: false },
      { id: 'COMBO_KING', name: 'Combo Master', description: 'Land a 10-hit combo in battle.', hidden: false },
    ],
  },
  {
    target: 'Spider25D',
    title: 'Web Runner 2.5D',
    subtitle: 'High-Speed City Swinging',
    genre: 'Action Platformer',
    description:
      'Swing between iconic world landmarks, dodge rooftop hazards, and battle waves of enemies across massive city stages.',
    accentA: '#ef4444',
    accentB: '#3b82f6',
    bgDark: '#121526',
    achievements: [
      { id: 'SKY_SWINGER', name: 'Sky Swinger', description: 'Travel 1,000 meters across city rooftops.', hidden: false },
      { id: 'LANDMARK_TOUR', name: 'World Traveler', description: 'Reach every iconic global landmark.', hidden: false },
      { id: 'MONSTER_HUNTER', name: 'Street Defender', description: 'Defeat 25 rooftop monsters.', hidden: false },
    ],
  },
  {
    target: 'Elden22D',
    title: 'Elden 2.2D',
    subtitle: 'Dark Fantasy Action RPG',
    genre: 'Souls-like',
    description:
      'Traverse ruined cathedrals, dodge lethal boss swings, and conquer an atmospheric dark-fantasy world in 2.2D.',
    accentA: '#d97706',
    accentB: '#94a3b8',
    bgDark: '#12100d',
    achievements: [
      { id: 'ASHEN_RISE', name: 'Rise, Tarnished', description: 'Defeat your first guardian foe.', hidden: false },
      { id: 'BOSS_FELLED', name: 'Legend Felled', description: 'Conquer the arena boss.', hidden: false },
    ],
  },
  {
    target: 'All',
    title: 'BlendForge Arcade Suite',
    subtitle: 'Complete Multi-Game Collection',
    genre: 'Action Anthology',
    description:
      'All games in one Steam desktop release: Soul Quest 3D, Heroes Fighter Arena, Web Runner 2.5D, Elden 2.2D, and 2D Classics.',
    accentA: '#e57324',
    accentB: '#38bdf8',
    bgDark: '#14171f',
    achievements: [
      { id: 'PLAY_ALL', name: 'Studio Explorer', description: 'Play every game in the collection.', hidden: false },
      { id: 'GRAND_CHAMP', name: 'BlendForge Legend', description: 'Complete challenges across 3 titles.', hidden: false },
    ],
  },
];

export function createDefaultSteamConfig(target: SteamGameTarget = 'Bleach3D'): SteamExportConfig {
  const preset = STEAM_GAME_PRESETS.find((p) => p.target === target) ?? STEAM_GAME_PRESETS[0];
  return {
    target,
    gameTitle: preset.title,
    appId: '480',
    developer: 'BlendForge Studios',
    publisher: 'BlendForge Publishing',
    version: '1.0.0',
    description: preset.description,
    genre: preset.genre,
    platforms: { win: true, linux: true, mac: false },
    features: {
      steamworks: true,
      cloudSaves: true,
      achievements: true,
      overlay: true,
      controller: true,
      steamDeck: true,
      fullscreen: true,
    },
    depotWinId: '481',
    depotLinuxId: '482',
    depotMacId: '483',
    branchName: 'public',
    achievements: preset.achievements.map((a) => ({ ...a })),
  };
}

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'blendforge-game'
  );
}

export function generateElectronPackageJson(cfg: SteamExportConfig): string {
  const pkgName = slugify(cfg.gameTitle);
  const pkg = {
    name: pkgName,
    productName: cfg.gameTitle,
    version: cfg.version,
    description: cfg.description,
    author: cfg.developer,
    main: 'electron/main.cjs',
    scripts: {
      'steam:dev': 'electron .',
      'steam:build:win': 'electron-builder --win --x64',
      'steam:build:linux': 'electron-builder --linux AppImage --x64',
      'steam:build:mac': 'electron-builder --mac dmg --universal',
      'steam:build:all': 'electron-builder -mwl',
    },
    dependencies: cfg.features.steamworks ? { 'steamworks.js': '^0.3.1' } : {},
    devDependencies: {
      electron: '^33.2.0',
      'electron-builder': '^25.1.8',
    },
    build: {
      appId: `com.${slugify(cfg.developer)}.${pkgName}`,
      productName: cfg.gameTitle,
      directories: {
        output: 'steam_release',
        buildResources: 'store_assets',
      },
      files: ['dist/**/*', 'electron/**/*', 'steam_appid.txt', 'package.json'],
      extraResources: [{ from: 'steam_appid.txt', to: 'steam_appid.txt' }],
      win: {
        target: ['dir', 'nsis'],
        artifactName: '${productName}-Win-${version}.${ext}',
      },
      linux: {
        target: ['dir', 'AppImage'],
        category: 'Game',
      },
      mac: {
        target: ['dir', 'dmg'],
        category: 'public.app-category.games',
      },
    },
  };
  return JSON.stringify(pkg, null, 2);
}

export function generateElectronMain(cfg: SteamExportConfig): string {
  const launchQuery = cfg.target === 'All' ? '' : `?game=${cfg.target}`;
  return `const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let steamClient = null;
${
  cfg.features.steamworks
    ? `try {
  const steamworks = require('steamworks.js');
  steamClient = steamworks.init(${Number(cfg.appId) || 480});
  ${cfg.features.overlay ? 'steamworks.electronEnableSteamOverlay();' : ''}
  console.log('[Steam] Connected as:', steamClient.localplayer.getName());
} catch (err) {
  console.warn('[Steam] Steam client not running, continuing offline:', err.message);
}`
    : '// Steamworks SDK integration disabled in export settings.'
}

// Required for crisp WebGL2 & smooth 60 FPS Steam Overlay rendering
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-webgl');
${cfg.features.overlay ? "app.commandLine.appendSwitch('in-process-gpu');" : ''}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    title: ${JSON.stringify(cfg.gameTitle)},
    backgroundColor: '#111827',
    autoHideMenuBar: true,
    fullscreen: ${cfg.features.fullscreen},
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  const entryUrl = path.join(__dirname, '..', 'dist', 'index.html');
  win.loadFile(entryUrl, { search: ${JSON.stringify(launchQuery)} });

  win.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F11' && input.type === 'keyDown') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });

  ipcMain.handle('steam:toggleFullscreen', () => {
    win.setFullScreen(!win.isFullScreen());
    return win.isFullScreen();
  });
  ipcMain.handle('steam:quit', () => app.quit());
  ipcMain.handle('steam:isRunning', () => Boolean(steamClient));
  ipcMain.handle('steam:getPlayerName', () => {
    try {
      return steamClient ? steamClient.localplayer.getName() : 'Player';
    } catch {
      return 'Player';
    }
  });
  ipcMain.handle('steam:unlockAchievement', (_evt, id) => {
    try {
      if (steamClient) {
        steamClient.achievement.activate(String(id));
        return true;
      }
    } catch (e) {
      console.warn('[Steam] Achievement error:', e.message);
    }
    return false;
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
`;
}

export function generateElectronPreload(): string {
  return `const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('steamAPI', {
  isSteamRunning: () => ipcRenderer.invoke('steam:isRunning'),
  getPlayerName: () => ipcRenderer.invoke('steam:getPlayerName'),
  unlockAchievement: (id) => ipcRenderer.invoke('steam:unlockAchievement', id),
  toggleFullscreen: () => ipcRenderer.invoke('steam:toggleFullscreen'),
  quit: () => ipcRenderer.invoke('steam:quit'),
});
`;
}

export function generateAppBuildVdf(cfg: SteamExportConfig): string {
  const depots: string[] = [];
  if (cfg.platforms.win) depots.push(`    "${cfg.depotWinId}" "depot_build_win.vdf"`);
  if (cfg.platforms.linux) depots.push(`    "${cfg.depotLinuxId}" "depot_build_linux.vdf"`);
  if (cfg.platforms.mac) depots.push(`    "${cfg.depotMacId}" "depot_build_mac.vdf"`);

  return `"AppBuild"
{
  "AppID" "${cfg.appId}"
  "Desc" "${cfg.gameTitle} v${cfg.version}"
  "BuildOutput" "../steam_build_output/"
  "ContentRoot" "../steam_release/"
  "SetLive" "${cfg.branchName}"
  "Preview" "0"
  "Local" ""
  "Depots"
  {
${depots.join('\n')}
  }
}
`;
}

export function generateDepotVdf(cfg: SteamExportConfig, os: 'win' | 'linux' | 'mac'): string {
  const depotId = os === 'win' ? cfg.depotWinId : os === 'linux' ? cfg.depotLinuxId : cfg.depotMacId;
  const folder = os === 'win' ? 'win-unpacked' : os === 'linux' ? 'linux-unpacked' : 'mac';
  return `"DepotBuildConfig"
{
  "DepotID" "${depotId}"
  "ContentRoot" "../steam_release/${folder}/"
  "FileMapping"
  {
    "LocalPath" "*"
    "DepotPath" "."
    "recursive" "1"
  }
  "FileExclusion" "*.pdb"
  "FileExclusion" "*.log"
}
`;
}

export function generateSteamReadme(cfg: SteamExportConfig): string {
  const execHint = cfg.target === 'All' ? 'All Games Launcher' : cfg.gameTitle;
  return `# ${cfg.gameTitle} — Steam Publishing Kit

Generated by BlendForge Studio · Target: **${execHint}** · Steam App ID: **${cfg.appId}**

## 1. Prerequisites
- Install Node.js 20+
- Install Valve Steamworks SDK (for SteamPipe / \`steamcmd\`)
- Keep Steam Desktop Client open while testing locally (\`steam_appid.txt\` is pre-configured to \`${cfg.appId}\`).

## 2. Build Your Game Executable
Place this kit inside your BlendForge Studio project root (where \`src/\` and \`vite.config.ts\` live), then run:

\`\`\`bash
npm install
npm run build
npm install -D electron electron-builder
${cfg.features.steamworks ? 'npm install steamworks.js\n' : ''}npx electron-builder --win --x64
\`\`\`

Or double-click \`build_windows.bat\` on Windows.

## 3. Test Locally with Steam
\`\`\`bash
npx electron .
\`\`\`
Press **F11** to toggle fullscreen. ${cfg.features.controller ? 'Connect any Xbox/PlayStation controller — full analog stick & button support is built in.' : ''}

## 4. Upload to Steamworks (SteamPipe)
Replace \`${cfg.appId}\` and Depot IDs inside \`steam_pipe/app_build.vdf\` with your official Valve Partner IDs, then run:

\`\`\`bash
./build_and_upload_steam.sh YOUR_STEAM_USERNAME
\`\`\`

## 5. Store Capsule Assets Included (\`store_assets/\`)
- \`header_capsule_460x215.png\`
- \`main_capsule_616x353.png\`
- \`library_capsule_600x900.png\`
- \`hero_banner_1920x620.png\`
- \`app_icon_512x512.png\`

## 6. Achievements (\`steam_achievements.json\`)
Import the ${cfg.achievements.length} defined achievement API names into **Steamworks > Stats & Achievements**.
`;
}

/**
 * Renders crisp official Valve Steam Store Capsule PNG artwork onto an offscreen canvas.
 */
export function renderSteamCapsuleCanvas(
  cfg: SteamExportConfig,
  width: number,
  height: number,
  variant: 'header' | 'main' | 'library' | 'hero' | 'icon',
): HTMLCanvasElement {
  const preset = STEAM_GAME_PRESETS.find((p) => p.target === cfg.target) ?? STEAM_GAME_PRESETS[0];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich atmospheric backdrop gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, preset.bgDark);
  bg.addColorStop(0.55, '#0b1220');
  bg.addColorStop(1, '#030712');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Diagonal luminous energy slash / beam artwork
  const glowA = ctx.createRadialGradient(
    width * 0.72,
    height * 0.34,
    width * 0.02,
    width * 0.72,
    height * 0.34,
    width * 0.62,
  );
  glowA.addColorStop(0, `${preset.accentA}99`);
  glowA.addColorStop(0.45, `${preset.accentA}22`);
  glowA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);

  const glowB = ctx.createRadialGradient(
    width * 0.24,
    height * 0.78,
    width * 0.02,
    width * 0.24,
    height * 0.78,
    width * 0.52,
  );
  glowB.addColorStop(0, `${preset.accentB}66`);
  glowB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  // Sweeping geometric blade/energy arcs
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.strokeStyle = preset.accentA;
  ctx.lineWidth = Math.max(3, Math.round(height * 0.022));
  ctx.beginPath();
  ctx.moveTo(width * -0.05, height * 0.88);
  ctx.quadraticCurveTo(width * 0.45, height * 0.12, width * 1.05, height * 0.35);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, Math.round(height * 0.008));
  ctx.beginPath();
  ctx.moveTo(width * -0.02, height * 0.86);
  ctx.quadraticCurveTo(width * 0.45, height * 0.14, width * 1.02, height * 0.36);
  ctx.stroke();
  ctx.restore();

  // Subtle rim border
  ctx.strokeStyle = `${preset.accentA}55`;
  ctx.lineWidth = Math.max(2, Math.round(width * 0.004));
  ctx.strokeRect(2, 2, width - 4, height - 4);

  if (variant === 'icon') {
    const initials = cfg.gameTitle
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(width * 0.42)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = preset.accentA;
    ctx.shadowBlur = 28;
    ctx.fillText(initials || 'BF', width / 2, height * 0.52);
    return canvas;
  }

  // Title typography
  ctx.save();
  ctx.textAlign = variant === 'library' ? 'center' : 'left';
  ctx.textBaseline = 'middle';
  const tx = variant === 'library' ? width / 2 : Math.round(width * 0.075);
  const ty = variant === 'library' ? height * 0.62 : height * 0.48;

  const fontSize =
    variant === 'hero'
      ? Math.round(height * 0.16)
      : variant === 'library'
        ? Math.round(width * 0.125)
        : Math.round(height * 0.21);

  ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = Math.round(fontSize * 0.4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(cfg.gameTitle, tx, ty, width * 0.86);

  // Subtitle
  const subSize = Math.max(12, Math.round(fontSize * 0.3));
  ctx.shadowBlur = 10;
  ctx.font = `600 ${subSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = preset.accentB;
  ctx.fillText(preset.subtitle.toUpperCase(), tx, ty + fontSize * 0.72, width * 0.82);

  // Developer mark
  ctx.font = `600 ${Math.max(10, Math.round(subSize * 0.78))}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  ctx.fillText(cfg.developer.toUpperCase(), tx, height - Math.max(18, Math.round(height * 0.08)));
  ctx.restore();

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob ?? new Blob()), 'image/png');
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadSingleCapsule(
  cfg: SteamExportConfig,
  width: number,
  height: number,
  variant: 'header' | 'main' | 'library' | 'hero' | 'icon',
  filename: string,
) {
  const c = renderSteamCapsuleCanvas(cfg, width, height, variant);
  const blob = await canvasToBlob(c);
  triggerDownload(blob, filename);
}

export async function exportSteamPackageZip(cfg: SteamExportConfig): Promise<{ fileName: string; fileCount: number }> {
  const zip = new JSZip();
  const slug = slugify(cfg.gameTitle);

  // Desktop Electron wrapper & Steamworks config
  zip.file('steam_appid.txt', `${cfg.appId}\n`);
  zip.file('electron-package.json', generateElectronPackageJson(cfg));
  zip.file('electron/main.cjs', generateElectronMain(cfg));
  zip.file('electron/preload.cjs', generateElectronPreload());

  // Official Valve SteamPipe VDF build scripts
  zip.file('steam_pipe/app_build.vdf', generateAppBuildVdf(cfg));
  if (cfg.platforms.win) zip.file('steam_pipe/depot_build_win.vdf', generateDepotVdf(cfg, 'win'));
  if (cfg.platforms.linux) zip.file('steam_pipe/depot_build_linux.vdf', generateDepotVdf(cfg, 'linux'));
  if (cfg.platforms.mac) zip.file('steam_pipe/depot_build_mac.vdf', generateDepotVdf(cfg, 'mac'));

  // Achievements schema & Cloud Save manifest
  zip.file(
    'steam_achievements.json',
    JSON.stringify(
      {
        appId: cfg.appId,
        gameTitle: cfg.gameTitle,
        cloudSaves: cfg.features.cloudSaves
          ? { enabled: true, root: 'WinAppDataRoaming', path: `${slug}/saves`, pattern: '*.json' }
          : { enabled: false },
        achievements: cfg.achievements,
      },
      null,
      2,
    ),
  );

  // One-click Windows build script & SteamCMD uploader script
  zip.file(
    'build_windows.bat',
    `@echo off
echo Building ${cfg.gameTitle} for Steam (Windows x64)...
call npm install
call npm run build
call npx electron-builder --win --x64
echo Done! Output saved in steam_release/win-unpacked
pause
`,
  );
  zip.file(
    'build_and_upload_steam.sh',
    `#!/usr/bin/env bash
set -euo pipefail
STEAM_USER="\${1:-}"
if [ -z "$STEAM_USER" ]; then
  echo "Usage: ./build_and_upload_steam.sh <steam_username>"
  exit 1
fi
echo "Running Vite production build..."
npm run build
echo "Building desktop release..."
npx electron-builder -mwl
echo "Uploading via SteamPipe..."
steamcmd +login "$STEAM_USER" +run_app_build "$(pwd)/steam_pipe/app_build.vdf" +quit
`,
  );
  zip.file('README_STEAM.md', generateSteamReadme(cfg));

  // Generate real Valve-sized PNG Store Capsules inside store_assets/
  const capsules: { w: number; h: number; v: 'header' | 'main' | 'library' | 'hero' | 'icon'; name: string }[] = [
    { w: 460, h: 215, v: 'header', name: 'store_assets/header_capsule_460x215.png' },
    { w: 616, h: 353, v: 'main', name: 'store_assets/main_capsule_616x353.png' },
    { w: 600, h: 900, v: 'library', name: 'store_assets/library_capsule_600x900.png' },
    { w: 1920, h: 620, v: 'hero', name: 'store_assets/hero_banner_1920x620.png' },
    { w: 512, h: 512, v: 'icon', name: 'store_assets/app_icon_512x512.png' },
  ];
  for (const cap of capsules) {
    const c = renderSteamCapsuleCanvas(cfg, cap.w, cap.h, cap.v);
    zip.file(cap.name, await canvasToBlob(c));
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const fileName = `${slug}-steam-kit-v${cfg.version}.zip`;
  triggerDownload(blob, fileName);
  return { fileName, fileCount: Object.keys(zip.files).length };
}
