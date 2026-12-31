<div align="center">

  <img src="public/logo.svg" alt="BlendForge Studio Logo" width="112" height="112" />

  <h1>BlendForge Studio</h1>

  <p>
    <strong>Browser-based 3D Creation Suite, Multi-Genre Game Production Studio &amp; Steam Packaging Workbench</strong>
  </p>

  <p>
    <em>developed by slimani salim</em>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Three.js-0.188-000000?logo=three.js&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Express-4-111827?logo=express&logoColor=white" alt="Express" />
  </p>

</div>

---

## Overview

**BlendForge Studio** is an all-in-one, browser-based creative production suite inspired by professional 3D pipelines. It combines a real-time **Three.js 3D creation environment** (modeling, sculpting, character rigging, node-based shading, keyframe animation, cinema rendering, and visual asset pipelines) with **six playable 2D, 2.5D, and 3D game studios**, optional **server-side Gemini AI creation routes**, and a dedicated **Steam Release &amp; Packaging Exporter**.

Whether you want to sculpt a 3D character, compose a multi-shot cinematic video, jump straight into a 40-world open-world crossover action RPG, or package a playable game into a Steam-ready ZIP with Electron wrappers and Valve VDF scripts, everything runs seamlessly inside one unified dark-mode studio interface.

---

## Workspaces (14 Total)

BlendForge Studio organizes its tools and playable studios into 14 top-bar workspaces:

### 3D Creation & Cinema Suite
| Workspace | Description |
| :--- | :--- |
| **Layout** | Scene assembly, transforms, outliner hierarchy, world lighting, camera framing, and object management. |
| **Modeling** | Procedural geometry primitives, composite meshes, edit operations (`meshOps`), and scene import/export (`GLB`, `OBJ`, `JSON`, Blender `.py`). |
| **Sculpting** | Interactive vertex sculpting and organic form shaping directly inside the WebGL viewport. |
| **Shading** | Node-based material and shader editor (`ShaderNodeEditor`) with procedural textures and PBR surface controls. |
| **Animation** | Timeline editor and keyframe evaluator (`animationEvaluator`) for rigged characters, transforms, and camera motion. |
| **Cinema** | Multi-shot storyboard composer (`CinemaStoryboardPanel`), lighting moods, still image capture, and video encoding (`videoRenderer`). |
| **Pipeline** | Visual node pipeline editor (`VisualPipelineEditor`) with curated workflow presets (`pipelinePresets`). |

### Playable Game Production Studios
| Workspace | Description |
| :--- | :--- |
| **2D/2.5D Games** | Playable 2D platformer, 2.5D parallax side-scroller, and 2.5D isometric level studio with procedural audio and ZIP export. |
| **Elden 2.2D** | Dark-fantasy oblique action-RPG realm featuring stamina combat, procedural audio, presets, AI realm generation, and export tooling. |
| **Spider-Man 2.5D** | High-mobility web-swinging 2.5D action studio with custom physics, procedural sound effects, and stage presets. |
| **Heroes Fighter** | Full-ring 2D arena fighting game with detailed fighters, unobstructed full-body ring framing, dynamic audio, and playable matchups. |
| **Soul Quest 3D** | Massive **10× open-world 3D action-adventure** spanning **40 iconic anime crossover worlds** (**21 Ally Worlds** &amp; **19 Rival Worlds**). Features a Zelda-style orbiting camera, dynamic biome terrain and weather, follow-player shadows, AI Allies, Rival duels, **Shunpo Perfect Counters**, **Bankai**, **Soul Fever**, Rune Seal puzzles, Boss Phase 2 enrage states, Senkaimon portals, an interactive **40-World Crossover Atlas (`M`)**, and full Keyboard + Gamepad support. |
| **Soul Quest 2.5D** | Vast **60× scale (`32,600 × 26,400`) 2.5D open-world** adventure across **20 themed worlds** with stylized 2D-in-2.5D rendering, auto-facing toward threats/objectives, environmental weather (`sakura`, `snow`, `embers`, `sand`, `rain`, `fireflies`, `lightning`, `leaves`, `stardust`, `mist`, `ash`), puzzles, portals, and full Keyboard + Gamepad support. |

### Release & Distribution
| Workspace | Description |
| :--- | :--- |
| **Steam Export** | Packages any individual game (`Bleach3D`, `Bleach25D`, `Fighter2D`, `Spider25D`, `Elden22D`, `Game2D`) or the full bundle into a downloadable **Steam-ready ZIP** via `jszip`. Generates `package.json`, Electron `main.js`/`preload.js` wrappers, `app_build.vdf`, OS-specific `depot_*.vdf` files (Windows, Linux, macOS), capsule artwork canvases, achievement definitions, Steam Deck / Controller metadata, and deployment instructions. |

---

## Key Features

- **Full-Featured 3D Viewport**: Real-time Three.js `^0.188.0` rendering with procedural PBR textures, dynamic shadows, character builder, modifiers, and viewport overlays.
- **Broad Import / Export Pipeline**:
  - **Import**: `.glb` / `.gltf`, `.obj`, and `.blendforge.json` project files.
  - **Export**: Binary `.glb`, Wavefront `.obj`, `.blendforge.json` scene snapshots, **Blender Python (`.py`)** reconstruction scripts, rendered stills, rendered videos, and **Steam-ready game ZIP packages**.
- **Multi-Input Game Controls**: Full **Keyboard**, **Hardware Gamepad (XInput / DualSense)**, and **Touch / On-Screen Joystick** support with clear start-screen control guides.
- **Procedural Web Audio Engines**: Dedicated synthesized audio modules for each game studio (`bleachAudio`, `eldenAudio`, `fighterAudio`, `gameAudio`, `spiderAudio`) — zero external audio dependencies required.
- **Optional Server-Side AI Integration**: Express proxy routes powered by `@google/genai` let users generate or modify 3D cinema scenes, 2D/2.5D games, and Elden 2.2D realms from natural-language prompts while keeping API keys strictly server-side.
- **Software-Safe Graphics & Smooth Scaling**: Dynamic follow-player shadow frustums and clean dark-mode Tailwind CSS v4 interface designed for responsiveness.

---

## Soul Quest 3D & 2.5D Controls

### Keyboard & Mouse (`Soul Quest 3D`)
| Action | Key / Input |
| :--- | :--- |
| Move | `WASD` or `Arrow Keys` |
| Camera Orbit | Mouse Drag or `Q` / `E` |
| 3-Hit Sword Combo | `J` |
| Getsuga Tenshou | `K` |
| Bankai Transformation | `V` |
| Dash / Sprint / Shunpo Counter | `Shift` |
| Jump / Glide | `Space` |
| Open 40-World Crossover Atlas | `M` |
| Close Atlas / Overlay | `Esc` |

### Gamepad / Controller (`Soul Quest 3D`)
| Action | Button |
| :--- | :--- |
| Move | `Left Stick` or `D-Pad` |
| Camera | `Right Stick` |
| Sword Slash | `X` |
| Getsuga Tenshou | `Y` or `RT` |
| Bankai | `LT` |
| Dash / Shunpo Counter | `B` / Shoulder |
| Jump / Glide | `A` |

*(Soul Quest 2.5D also supports full Keyboard, D-Pad/Stick Gamepad, and on-screen joystick controls displayed on the title screen.)*

---

## Project Architecture

```text
.
├── public/
│   ├── logo.svg                    # Custom BlendForge Studio vector emblem
│   └── assets/                     # Static public media assets
├── src/
│   ├── components/                 # 19 modular React workspace & studio UI components
│   │   ├── TopMenuBar.tsx          # Brand logo, developer credit, File/Edit menus & 14 workspace tabs
│   │   ├── Viewport3D.tsx          # Three.js interactive 3D viewport
│   │   ├── OutlinerPanel.tsx       # Scene hierarchy tree
│   │   ├── PropertiesPanel.tsx     # Inspector for objects, materials & transforms
│   │   ├── ShaderNodeEditor.tsx    # Node-based material/shader graph
│   │   ├── TimelinePanel.tsx       # Keyframe animation timeline
│   │   ├── CinemaStoryboardPanel.tsx # Multi-shot cinema sequencing
│   │   ├── VisualPipelineEditor.tsx  # Node-based visual asset pipeline
│   │   ├── AICommandBar.tsx        # Natural-language AI prompt bar
│   │   ├── Game2DStudio.tsx        # 2D & 2.5D game production studio
│   │   ├── Elden22DStudio.tsx      # Elden 2.2D dark-fantasy RPG studio
│   │   ├── Spider25DStudio.tsx     # Spider-Man 2.5D web-swinging studio
│   │   ├── Fighter2DStudio.tsx     # Heroes Fighter arena studio
│   │   ├── Bleach3DStudio.tsx      # Soul Quest 3D (40 anime crossover worlds)
│   │   ├── Bleach25DStudio.tsx     # Soul Quest 2.5D (20 worlds, 60× scale)
│   │   ├── SteamExportStudio.tsx   # Steamworks VDF, Electron & capsule packager
│   │   ├── RenderModal.tsx         # Still image render output modal
│   │   ├── VideoRenderModal.tsx    # Video render output modal
│   │   └── ViewportOverlay.tsx     # Viewport HUD helpers & gizmos
│   ├── engine/                     # 33 core simulation, rendering, audio & export engines
│   │   ├── bleach3dWorlds.ts       # 40 crossover world specs (21 Ally / 19 Rival)
│   │   ├── bleach25dWorlds.ts      # 20 themed 2.5D worlds (60× open world)
│   │   ├── bleachEngine.ts         # Soul Quest 3D gameplay, AI & combat engine
│   │   ├── bleach25dEngine.ts      # Soul Quest 2.5D gameplay & rendering engine
│   │   ├── bleachModels.ts         # Procedural heroes, villains, portals & landmarks
│   │   ├── bleachWorld.ts          # 10× terrain heightfield & biome vertex coloring
│   │   ├── bleachAudio.ts          # Procedural Web Audio for Soul Quest
│   │   ├── steamExporter.ts        # JSZip Steam build, Electron & VDF generator
│   │   ├── ioManager.ts            # GLB, OBJ, JSON & Blender .py import/export
│   │   ├── videoRenderer.ts        # Frame-by-frame video export pipeline
│   │   ├── animationEvaluator.ts   # Keyframe interpolation engine
│   │   ├── characterBuilder.ts     # Procedural 3D character assembly
│   │   ├── proceduralTextures.ts   # Offscreen canvas PBR textures
│   │   └── ...                     # Elden, Spider, Fighter, Game2D & AI engines
│   └── types/                      # Shared TypeScript interfaces (including bleach.ts, studio.ts)
├── index.html                      # Entry point with favicon, OpenGraph & author metadata
├── server.ts                       # Express backend hosting Vite middleware & /api/ai/* routes
├── metadata.json                   # Studio metadata manifest
├── package.json                    # Dependencies and npm scripts
└── .env.example                    # Environment variable template (no secrets)
```

---

## Backend API Endpoints

The Express server (`server.ts`) exposes three optional Gemini-powered AI generation endpoints. All API calls happen server-side using `process.env.GEMINI_API_KEY`.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/ai/command` | Generates or edits 3D cinema scenes (composite parts, rigs, poses, modifiers, lighting, and storyboard shots). |
| `POST` | `/api/ai/game` | Generates playable 2D platformer, 2.5D parallax, or 2.5D isometric levels. |
| `POST` | `/api/ai/elden` | Generates Elden 2.2D dark-fantasy oblique action-RPG realms. |

> **Note:** All 3D creation tools, every playable game studio, procedural audio engines, and the Steam Exporter work fully client-side even if `GEMINI_API_KEY` is not set.

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (recommended 20+)
- **npm** (or Bun)

### Installation

```bash
npm install
```

### Environment Variables (Optional)

Copy `.env.example` to `.env` if you want to enable the AI prompt routes:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` (`tsx server.ts`). |
| `npm run build` | Builds the production bundle with Vite into `dist/`. |
| `npm run start` | Runs the production server (`NODE_ENV=production tsx server.ts`). |
| `npm run preview` | Previews the built Vite bundle locally. |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |
| `npm run clean` | Removes `dist/` and `server.js`. |

---

## Tech Stack

- **Frontend**: React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Lucide React
- **3D Graphics**: Three.js (`^0.188.0`) with `GLTFExporter`, `OBJExporter`, `GLTFLoader`, and `OBJLoader`
- **Packaging**: JSZip (`^3.10.2`) for client-side Steam build & capsule archives
- **Audio**: Native Web Audio API procedural synthesizers
- **Backend**: Express 4, `tsx`, `dotenv`, `@google/genai`

---

## GitHub Pages (`*.github.io`) Deployment

BlendForge Studio is pre-configured to deploy seamlessly to **GitHub Pages** (`https://<username>.github.io/<repo>/`):

- Relative Vite base path (`base: './'`) and relative `./logo.svg` references ensure all assets load cleanly on both root domains and repository subpaths.
- `.github/workflows/deploy-pages.yml` automatically installs dependencies, builds `dist/`, ensures `.nojekyll` is present, and deploys via `actions/deploy-pages@v4` on every push to `main` or `master`.
- `public/pages.html` provides a standalone GitHub Pages showcase & feature overview page linking directly to the live studio (`./index.html`).
- `public/404.html` smoothly redirects stray subpaths back to the main app.

**To go live on `*.github.io`:**
1. Push this repository to GitHub on the `main` branch.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.

---

## Credits

<div align="center">

  <img src="public/logo.svg" alt="BlendForge Studio" width="48" height="48" />

  <p><strong>BlendForge Studio</strong></p>
  <p><strong>developed by slimani salim</strong></p>

</div>
