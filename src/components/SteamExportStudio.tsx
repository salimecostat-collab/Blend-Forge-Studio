import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileCode2,
  Gamepad2,
  Image as ImageIcon,
  Package,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  createDefaultSteamConfig,
  downloadSingleCapsule,
  exportSteamPackageZip,
  generateAppBuildVdf,
  generateElectronMain,
  generateElectronPackageJson,
  generateSteamReadme,
  renderSteamCapsuleCanvas,
  STEAM_GAME_PRESETS,
  SteamExportConfig,
  SteamGameTarget,
} from '../engine/steamExporter';

function CapsulePreview({
  config,
  width,
  height,
  variant,
  label,
  filename,
  className,
}: {
  config: SteamExportConfig;
  width: number;
  height: number;
  variant: 'header' | 'main' | 'library' | 'hero' | 'icon';
  label: string;
  filename: string;
  className?: string;
}) {
  const holderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    holder.innerHTML = '';
    const c = renderSteamCapsuleCanvas(config, width, height, variant);
    c.style.width = '100%';
    c.style.height = 'auto';
    c.style.display = 'block';
    c.style.borderRadius = '6px';
    holder.appendChild(c);
  }, [config, width, height, variant]);

  return (
    <div className={`bg-[#1a1d24] border border-[#2f3542] rounded-lg p-2.5 flex flex-col gap-2 ${className ?? ''}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-200">{label}</span>
        <span className="text-[10px] font-mono-tabular text-slate-400">
          {width}×{height}
        </span>
      </div>
      <div ref={holderRef} className="overflow-hidden rounded border border-slate-800 bg-slate-950" />
      <button
        onClick={() => downloadSingleCapsule(config, width, height, variant, filename)}
        className="w-full py-1 px-2 rounded bg-[#282e3b] hover:bg-[#353d4f] text-[10px] font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
      >
        <Download className="w-3 h-3" /> Save PNG
      </button>
    </div>
  );
}

type InspectorTab = 'vdf' | 'electron' | 'pkg' | 'achievements' | 'guide';

export function SteamExportStudio() {
  const [config, setConfig] = useState<SteamExportConfig>(() => createDefaultSteamConfig('Bleach3D'));
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('vdf');
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectTarget = (target: SteamGameTarget) => {
    const preset = STEAM_GAME_PRESETS.find((p) => p.target === target);
    if (!preset) return;
    setConfig((prev) => ({
      ...prev,
      target,
      gameTitle: preset.title,
      genre: preset.genre,
      description: preset.description,
      achievements: preset.achievements.map((a) => ({ ...a })),
    }));
    setExportNotice(null);
  };

  const previewText = useMemo(() => {
    if (inspectorTab === 'vdf') return generateAppBuildVdf(config);
    if (inspectorTab === 'electron') return generateElectronMain(config);
    if (inspectorTab === 'pkg') return generateElectronPackageJson(config);
    if (inspectorTab === 'achievements') {
      return JSON.stringify(
        {
          appId: config.appId,
          gameTitle: config.gameTitle,
          cloudSaves: config.features.cloudSaves,
          achievements: config.achievements,
        },
        null,
        2,
      );
    }
    return generateSteamReadme(config);
  }, [config, inspectorTab]);

  const checklist = useMemo(
    () => [
      { label: 'Executable Desktop Wrapper (Electron + WebGL2)', ok: true },
      { label: 'Steam App ID Configured', ok: /^\d{2,}$/.test(config.appId.trim()) },
      { label: 'At Least One OS Target Selected', ok: config.platforms.win || config.platforms.linux || config.platforms.mac },
      { label: 'Valve Store Capsule PNGs (5 official sizes)', ok: true },
      { label: 'SteamPipe VDF Build Scripts Ready', ok: true },
      { label: 'Achievements Schema Defined', ok: config.achievements.length > 0 },
      { label: 'Full Controller / Steam Deck Input', ok: config.features.controller },
    ],
    [config],
  );

  const readyCount = checklist.filter((c) => c.ok).length;

  const handleExport = async () => {
    setExporting(true);
    setExportNotice(null);
    try {
      const res = await exportSteamPackageZip(config);
      setExportNotice(`Exported ${res.fileName} (${res.fileCount} files ready for Steamworks).`);
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(previewText).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex-1 flex min-w-0 min-h-0 bg-[#14161b] text-slate-100 overflow-hidden">
      {/* Left Configuration Sidebar */}
      <aside className="w-80 lg:w-96 shrink-0 border-r border-[#262b36] bg-[#191c24] flex flex-col min-h-0">
        <div className="px-4 py-3.5 border-b border-[#262b36]">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#1b9ee0] flex items-center justify-center text-white">
              <Package className="w-3.5 h-3.5" />
            </div>
            <div>
              <h1 className="text-[14px] font-bold tracking-tight text-white">Steam Export Studio</h1>
              <p className="text-[10.5px] text-slate-400">Desktop Release & SteamPipe Builder</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3.5 flex flex-col gap-4">
          {/* Game Target Selector */}
          <div>
            <label className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Select Game to Produce
            </label>
            <div className="flex flex-col gap-1">
              {STEAM_GAME_PRESETS.map((p) => {
                const active = config.target === p.target;
                return (
                  <button
                    key={p.target}
                    onClick={() => selectTarget(p.target)}
                    className={`w-full text-left px-3 py-2 rounded-md border transition-colors ${
                      active
                        ? 'bg-[#1b9ee0]/18 border-[#1b9ee0] text-white'
                        : 'bg-[#20242e] border-[#2c3240] text-slate-300 hover:bg-[#272c38]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold">{p.title}</span>
                      <span className="text-[10px] text-slate-400">{p.genre}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">{p.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steamworks Metadata */}
          <div className="flex flex-col gap-2">
            <label className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">
              Steamworks App Info
            </label>
            <input
              type="text"
              value={config.gameTitle}
              onChange={(e) => setConfig((c) => ({ ...c, gameTitle: e.target.value }))}
              placeholder="Game Title"
              className="w-full px-2.5 py-1.5 rounded bg-[#111318] border border-[#2f3542] text-[12px] text-white focus:border-[#1b9ee0] outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-slate-400 block mb-0.5">Steam App ID</span>
                <input
                  type="text"
                  value={config.appId}
                  onChange={(e) => setConfig((c) => ({ ...c, appId: e.target.value.replace(/[^0-9]/g, '') }))}
                  placeholder="480"
                  className="w-full px-2.5 py-1.5 rounded bg-[#111318] border border-[#2f3542] text-[12px] font-mono-tabular text-sky-300 focus:border-[#1b9ee0] outline-none"
                />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block mb-0.5">Version</span>
                <input
                  type="text"
                  value={config.version}
                  onChange={(e) => setConfig((c) => ({ ...c, version: e.target.value }))}
                  placeholder="1.0.0"
                  className="w-full px-2.5 py-1.5 rounded bg-[#111318] border border-[#2f3542] text-[12px] font-mono-tabular text-white focus:border-[#1b9ee0] outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-slate-400 block mb-0.5">Developer</span>
                <input
                  type="text"
                  value={config.developer}
                  onChange={(e) => setConfig((c) => ({ ...c, developer: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded bg-[#111318] border border-[#2f3542] text-[11px] text-white focus:border-[#1b9ee0] outline-none"
                />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block mb-0.5">Branch</span>
                <input
                  type="text"
                  value={config.branchName}
                  onChange={(e) => setConfig((c) => ({ ...c, branchName: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded bg-[#111318] border border-[#2f3542] text-[11px] font-mono-tabular text-white focus:border-[#1b9ee0] outline-none"
                />
              </div>
            </div>
            <div className="text-[10px] text-slate-500">
              Tip: App ID <span className="font-mono-tabular text-slate-300">480</span> works for local Steam testing before publishing.
            </div>
          </div>

          {/* Target Operating Systems */}
          <div>
            <label className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Target Platforms
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['win', 'Windows'],
                  ['linux', 'Linux'],
                  ['mac', 'macOS'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex items-center justify-center gap-1.5 py-1.5 rounded border text-[11px] cursor-pointer transition-colors ${
                    config.platforms[key]
                      ? 'bg-[#1b9ee0]/20 border-[#1b9ee0] text-white'
                      : 'bg-[#111318] border-[#2c3240] text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={config.platforms[key]}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        platforms: { ...c.platforms, [key]: e.target.checked },
                      }))
                    }
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Steam Features */}
          <div>
            <label className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Steam Features
            </label>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {(
                [
                  ['steamworks', 'Steamworks SDK'],
                  ['overlay', 'Steam Overlay'],
                  ['achievements', 'Achievements'],
                  ['cloudSaves', 'Cloud Saves'],
                  ['controller', 'Gamepad Support'],
                  ['fullscreen', 'Start Fullscreen'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 px-2 py-1.5 rounded bg-[#20242e] border border-[#2c3240] cursor-pointer hover:border-slate-600"
                >
                  <input
                    type="checkbox"
                    checked={config.features[key]}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        features: { ...c.features, [key]: e.target.checked },
                      }))
                    }
                    className="accent-[#1b9ee0]"
                  />
                  <span className="truncate">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Primary Export Button */}
        <div className="p-4 border-t border-[#262b36] bg-[#161920]">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1b9ee0] hover:bg-[#22aef5] disabled:opacity-60 text-white font-bold text-[12.5px] flex items-center justify-center gap-2 shadow-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Packaging Steam Kit...' : 'Export Steam Package (.zip)'}
          </button>
          {exportNotice && (
            <div className="mt-2 text-[10.5px] text-emerald-400 leading-snug text-center">
              {exportNotice}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area: Capsules + Code Inspector + Readiness */}
      <main className="flex-1 min-w-0 overflow-y-auto p-5 flex flex-col gap-5">
        {/* Top Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252a35] pb-3.5">
          <div>
            <div className="text-[20px] font-extrabold tracking-tight text-white">
              {config.gameTitle}
            </div>
            <div className="text-[12px] text-slate-400 mt-0.5 font-mono-tabular">
              AppID {config.appId || '—'} · v{config.version} · {config.achievements.length} Achievements ·{' '}
              {readyCount}/{checklist.length} Ready
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-sky-300">
            <Gamepad2 className="w-4 h-4" />
            <span>Steam Deck & Full Controller Compatible</span>
          </div>
        </div>

        {/* Official Valve Store Capsule Artwork Previews */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <ImageIcon className="w-4 h-4 text-[#1b9ee0]" />
            <h2 className="text-[13px] font-bold text-white">Official Steam Store Capsule Artwork</h2>
            <span className="text-[11px] text-slate-400">Included in exported ZIP inside store_assets/</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <div className="md:col-span-5 flex flex-col gap-3">
              <CapsulePreview
                config={config}
                width={460}
                height={215}
                variant="header"
                label="Header Capsule"
                filename="header_capsule_460x215.png"
              />
              <CapsulePreview
                config={config}
                width={616}
                height={353}
                variant="main"
                label="Main Store Capsule"
                filename="main_capsule_616x353.png"
              />
            </div>
            <div className="md:col-span-4">
              <CapsulePreview
                config={config}
                width={600}
                height={900}
                variant="library"
                label="Library Vertical Capsule"
                filename="library_capsule_600x900.png"
              />
            </div>
            <div className="md:col-span-3 flex flex-col gap-3">
              <CapsulePreview
                config={config}
                width={512}
                height={512}
                variant="icon"
                label="Desktop & Store Icon"
                filename="app_icon_512x512.png"
              />
              {/* Readiness Checklist */}
              <div className="bg-[#1a1d24] border border-[#2f3542] rounded-lg p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-white mb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Release Checklist
                </div>
                <div className="flex flex-col gap-1.5">
                  {checklist.map((item) => (
                    <div key={item.label} className="flex items-start gap-1.5 text-[10.5px]">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          item.ok ? 'text-emerald-400' : 'text-slate-600'
                        }`}
                      />
                      <span className={item.ok ? 'text-slate-200' : 'text-slate-500'}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Generated Steamworks & Electron Package File Inspector */}
        <section className="flex flex-col min-h-[260px]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-amber-400" />
              <h2 className="text-[13px] font-bold text-white">Generated Release Files</h2>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  ['vdf', 'app_build.vdf'],
                  ['electron', 'electron/main.cjs'],
                  ['pkg', 'electron-package.json'],
                  ['achievements', 'achievements.json'],
                  ['guide', 'README_STEAM.md'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setInspectorTab(id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    inspectorTab === id
                      ? 'bg-[#1b9ee0] text-white'
                      : 'bg-[#20242e] text-slate-300 hover:bg-[#2a303d]'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                onClick={handleCopy}
                className="ml-1 px-2.5 py-1 rounded bg-[#282e3b] hover:bg-[#353d4f] text-[11px] text-slate-200 flex items-center gap-1"
              >
                <ClipboardCopy className="w-3 h-3" />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <pre className="bg-[#0e1015] border border-[#2a303d] rounded-lg p-3.5 text-[11px] font-mono-tabular text-sky-100 overflow-x-auto max-h-72 leading-relaxed">
            {previewText}
          </pre>

          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              After exporting the ZIP, extract it into your project root and run{' '}
              <code className="text-slate-200 font-mono-tabular">build_windows.bat</code> or{' '}
              <code className="text-slate-200 font-mono-tabular">npm run steam:build:win</code> to compile your executable for SteamPipe upload.
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
