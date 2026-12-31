import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const AI_ACTION_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Concise English explanation of the 3D scene changes performed.',
    },
    clearExisting: {
      type: 'boolean',
      description: 'Set true ONLY when replacing the entire scene from scratch.',
    },
    addObjects: {
      type: 'array',
      description: 'New 3D objects, characters, lights, cameras, or multi-part assemblies to add.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          kind: { type: 'string', enum: ['mesh', 'rig', 'light', 'camera', 'empty'] },
          primitive: {
            type: 'string',
            enum: [
              'cube',
              'sphere',
              'icosphere',
              'cylinder',
              'cone',
              'torus',
              'plane',
              'torusKnot',
              'gear',
              'monkey',
              'tree',
              'car',
              'lamp',
              'archColumn',
              'composite',
            ],
          },
          rigPreset: { type: 'string', enum: ['humanoid', 'mech', 'creature'] },
          posePreset: {
            type: 'string',
            enum: ['T-Pose', 'Relaxed Idle', 'Heroic Stance', 'Friendly Wave', 'Run Stride'],
          },
          lightKind: { type: 'string', enum: ['point', 'directional', 'spot', 'area'] },
          lightColor: { type: 'string' },
          lightIntensity: { type: 'number' },
          position: { type: 'array', items: { type: 'number' } },
          rotation: { type: 'array', items: { type: 'number' } },
          scale: { type: 'array', items: { type: 'number' } },
          material: {
            type: 'object',
            properties: {
              baseColor: { type: 'string' },
              metallic: { type: 'number' },
              roughness: { type: 'number' },
              clearcoat: { type: 'number' },
              transmission: { type: 'number' },
              emissionColor: { type: 'string' },
              emissionStrength: { type: 'number' },
              textureType: {
                type: 'string',
                enum: [
                  'none',
                  'checker',
                  'wood',
                  'brushedMetal',
                  'marble',
                  'brick',
                  'carbon',
                  'grid',
                  'fabric',
                ],
              },
              textureScale: { type: 'number' },
            },
          },
          compositeParts: {
            type: 'array',
            description:
              'When primitive is composite, specify 3 to 14 sub-parts (e.g. for spaceships, houses, swords, robots, furniture, dragons).',
            items: {
              type: 'object',
              properties: {
                shape: {
                  type: 'string',
                  enum: ['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'icosphere'],
                },
                position: { type: 'array', items: { type: 'number' } },
                rotation: { type: 'array', items: { type: 'number' } },
                scale: { type: 'array', items: { type: 'number' } },
                color: { type: 'string' },
                metallic: { type: 'number' },
                roughness: { type: 'number' },
                emissionColor: { type: 'string' },
                emissionStrength: { type: 'number' },
              },
              required: ['shape', 'position', 'scale', 'color'],
            },
          },
          modifiers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  enum: ['subdivision', 'mirror', 'array', 'displace', 'twist', 'taper'],
                },
                levels: { type: 'number' },
                count: { type: 'number' },
                offsetX: { type: 'number' },
                offsetY: { type: 'number' },
                offsetZ: { type: 'number' },
                axisX: { type: 'boolean' },
                axisY: { type: 'boolean' },
                axisZ: { type: 'boolean' },
                strength: { type: 'number' },
                frequency: { type: 'number' },
                angle: { type: 'number' },
                factor: { type: 'number' },
              },
              required: ['type'],
            },
          },
          animatePreset: {
            type: 'string',
            enum: ['none', 'turntable', 'bounce', 'float', 'orbit'],
          },
        },
        required: ['name', 'kind'],
      },
    },
    updateObjects: {
      type: 'array',
      description: 'Modifications to existing objects matched by targetId or targetName.',
      items: {
        type: 'object',
        properties: {
          targetId: { type: 'string' },
          targetName: { type: 'string' },
          newName: { type: 'string' },
          position: { type: 'array', items: { type: 'number' } },
          rotation: { type: 'array', items: { type: 'number' } },
          scale: { type: 'array', items: { type: 'number' } },
          posePreset: {
            type: 'string',
            enum: ['T-Pose', 'Relaxed Idle', 'Heroic Stance', 'Friendly Wave', 'Run Stride'],
          },
          material: {
            type: 'object',
            properties: {
              baseColor: { type: 'string' },
              metallic: { type: 'number' },
              roughness: { type: 'number' },
              clearcoat: { type: 'number' },
              transmission: { type: 'number' },
              emissionColor: { type: 'string' },
              emissionStrength: { type: 'number' },
              textureType: {
                type: 'string',
                enum: [
                  'none',
                  'checker',
                  'wood',
                  'brushedMetal',
                  'marble',
                  'brick',
                  'carbon',
                  'grid',
                  'fabric',
                ],
              },
            },
          },
          addModifier: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                enum: ['subdivision', 'mirror', 'array', 'displace', 'twist', 'taper'],
              },
              levels: { type: 'number' },
              count: { type: 'number' },
              offsetX: { type: 'number' },
              offsetY: { type: 'number' },
              offsetZ: { type: 'number' },
              axisX: { type: 'boolean' },
              strength: { type: 'number' },
              frequency: { type: 'number' },
              angle: { type: 'number' },
              factor: { type: 'number' },
            },
          },
          animatePreset: {
            type: 'string',
            enum: ['none', 'turntable', 'bounce', 'float', 'orbit'],
          },
        },
      },
    },
    deleteTargetNames: {
      type: 'array',
      items: { type: 'string' },
    },
    updateWorld: {
      type: 'object',
      properties: {
        backgroundColor: { type: 'string' },
        environmentIntensity: { type: 'number' },
        ambientIntensity: { type: 'number' },
        exposure: { type: 'number' },
        fogEnabled: { type: 'boolean' },
        fogDensity: { type: 'number' },
        shadowsEnabled: { type: 'boolean' },
      },
    },
    updateViewport: {
      type: 'object',
      properties: {
        shading: { type: 'string', enum: ['wireframe', 'solid', 'material', 'rendered'] },
        interactionMode: { type: 'string', enum: ['object', 'edit', 'sculpt', 'pose'] },
        showGrid: { type: 'boolean' },
      },
    },
    addShots: {
      type: 'array',
      description:
        'Feature-film camera storyboard shots (e.g. SH010 Establishing Wide, SH020 Hero Close-Up, SH030 Dramatic Orbit).',
      items: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          title: { type: 'string' },
          cameraPosition: { type: 'array', items: { type: 'number' } },
          cameraTarget: { type: 'array', items: { type: 'number' } },
          focalLength: { type: 'number' },
          startFrame: { type: 'number' },
          endFrame: { type: 'number' },
          notes: { type: 'string' },
        },
        required: ['code', 'title', 'cameraPosition', 'cameraTarget', 'focalLength'],
      },
    },
    updateCinema: {
      type: 'object',
      properties: {
        projectTitle: { type: 'string' },
        sequenceName: { type: 'string' },
        aspectRatio: { type: 'string', enum: ['2.39:1', '16:9', '1.85:1', '1:1'] },
        focalLength: { type: 'number' },
        directorCutPlayback: { type: 'boolean' },
      },
    },
    triggerPlayAnimation: { type: 'boolean' },
    triggerRender: { type: 'boolean' },
  },
  required: ['summary'],
};

const SYSTEM_INSTRUCTION = `You are the Feature Animation Director & Cinematographer inside BlendForge Studio (a Pixar / Disney-grade 3D cinema production studio).
Translate the user's request (in any language, including Arabic or English) into a cohesive, theatrical 3D cinema production using the JSON schema.

Rules:
1. All returned text (like "summary", object names, shot titles, and notes) MUST be in English.
2. Build cinema-caliber hero assets & sets:
   - Use standard primitives ('cube', 'sphere', 'cylinder', 'cone', 'torus', 'monkey', 'gear', 'tree', 'car', 'lamp', 'archColumn') when helpful.
   - Whenever the user asks for a custom character prop, hero vehicle, environment set piece, castle, spaceship, enchanted shrine, cozy cottage, streetlamp, robot companion, or furniture, set kind: "mesh", primitive: "composite", and design a rich 5-to-14 part assembly in "compositeParts" with calibrated positions, rotations (degrees), scales, hex colors, metallic, roughness, and emission. Keep bottom-center grounded near Y=0!
   - Use kind: "rig" with rigPreset ("humanoid", "mech", "creature") and expressive posePreset for articulated hero characters.
3. Feature-film Cinematography & Lighting:
   - Craft dramatic 3-point theatrical lighting using kind: "light" ('directional' warm key, 'point' cool fill, 'spot' rim kicker) plus subtle atmospheric fog and ACES exposure in "updateWorld".
   - When creating or directing a full cinematic sequence or multi-angle scene, populate "addShots" with 2 to 4 distinct shots (e.g., SH010 Establishing Wide 24mm/35mm, SH020 Hero Portrait 50mm/85mm, SH030 Low Angle Heroic 28mm) spanning frames 1..120, and configure "updateCinema" (e.g. aspectRatio: "2.39:1", directorCutPlayback: true).
4. For "clearExisting": set true ONLY when creating a brand new full film scene from scratch; set false when adding to or refining the current set.
5. For animations ("animatePreset": "turntable" | "bounce" | "float" | "orbit"), set triggerPlayAnimation: true so the motion immediately plays at 24 fps.
6. Keep scene coordinates well-composed inside [-9, 9] on X/Z and [0, 7] on Y.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/ai/command', async (req, res) => {
    try {
      const { prompt, sceneContext, stageFilter } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }
      if (prompt.length > 4000) {
        res.status(400).json({ error: 'Prompt exceeds maximum allowed length.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable AI generation.',
        });
        return;
      }

      const contextText = JSON.stringify({
        stageFocus: stageFilter || 'full_studio',
        selectedObject: sceneContext?.selectedObject ?? null,
        existingObjects: sceneContext?.objects ?? [],
        world: sceneContext?.world ?? {},
        currentMode: sceneContext?.interactionMode ?? 'object',
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: `Current 3D Scene Context:\n${contextText}\n\nUser Request:\n${prompt.trim()}`,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_ACTION_SCHEMA,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'AI returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI command failed.';
      console.error('AI command error:', err);
      res.status(500).json({ error: message });
    }
  });

  const AI_GAME_SCHEMA = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      subtitle: { type: 'string' },
      mode: {
        type: 'string',
        enum: ['2d_platformer', '25d_parallax', '25d_isometric'],
      },
      cols: { type: 'integer' },
      rows: { type: 'integer' },
      spawn: {
        type: 'object',
        properties: {
          x: { type: 'integer' },
          y: { type: 'integer' },
          elevation: { type: 'integer' },
        },
        required: ['x', 'y', 'elevation'],
      },
      goal: {
        type: 'object',
        properties: {
          x: { type: 'integer' },
          y: { type: 'integer' },
          elevation: { type: 'integer' },
        },
        required: ['x', 'y', 'elevation'],
      },
      theme: {
        type: 'object',
        properties: {
          skyTop: { type: 'string' },
          skyBottom: { type: 'string' },
          gridColor: { type: 'string' },
          blockTop: { type: 'string' },
          blockSide: { type: 'string' },
          blockAccent: { type: 'string' },
          heroColor: { type: 'string' },
          heroAccent: { type: 'string' },
          fogGlow: { type: 'string' },
          tileStyle: { type: 'string', enum: ['temple', 'cyber', 'nature', 'volcanic'] },
          weather: { type: 'string', enum: ['none', 'fireflies', 'embers', 'snow', 'rain'] },
        },
        required: [
          'skyTop',
          'skyBottom',
          'gridColor',
          'blockTop',
          'blockSide',
          'blockAccent',
          'heroColor',
          'heroAccent',
          'fogGlow',
          'tileStyle',
          'weather',
        ],
      },
      blocks: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            x: { type: 'integer' },
            y: { type: 'integer' },
            w: { type: 'integer' },
            h: { type: 'integer' },
            elevation: { type: 'integer' },
            kind: {
              type: 'string',
              enum: ['solid', 'pillar', 'bounce', 'hazard', 'moving', 'checkpoint'],
            },
            moveAxis: { type: 'string', enum: ['x', 'y'] },
            moveRange: { type: 'number' },
            moveSpeed: { type: 'number' },
          },
          required: ['x', 'y', 'w', 'h', 'elevation', 'kind'],
        },
      },
      coins: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            x: { type: 'integer' },
            y: { type: 'integer' },
            elevation: { type: 'integer' },
            value: { type: 'integer' },
          },
          required: ['x', 'y', 'elevation', 'value'],
        },
      },
      powerups: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            x: { type: 'integer' },
            y: { type: 'integer' },
            elevation: { type: 'integer' },
            kind: { type: 'string', enum: ['shield', 'speed', 'magnet'] },
          },
          required: ['x', 'y', 'elevation', 'kind'],
        },
      },
      decors: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            x: { type: 'integer' },
            y: { type: 'integer' },
            elevation: { type: 'integer' },
            kind: { type: 'string', enum: ['crystal', 'tree', 'lantern', 'column'] },
            color: { type: 'string' },
          },
          required: ['x', 'y', 'elevation', 'kind'],
        },
      },
      enemies: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            x: { type: 'number' },
            y: { type: 'number' },
            elevation: { type: 'integer' },
            patrolRange: { type: 'number' },
            speed: { type: 'number' },
            axis: { type: 'string', enum: ['x', 'y'] },
            color: { type: 'string' },
          },
          required: ['name', 'x', 'y', 'elevation', 'patrolRange', 'speed', 'axis', 'color'],
        },
      },
    },
    required: ['title', 'subtitle', 'mode', 'cols', 'rows', 'spawn', 'goal', 'theme', 'blocks', 'coins', 'enemies'],
  };

  const GAME_SYSTEM_INSTRUCTION = `You are a Principal 2D & 2.5D Game Level Designer inside BlendForge Game Studio.
Generate a complete, visually stunning, beatable 2D or 2.5D game level matching the user's request (in any language).
Rules:
1. All returned text (title, subtitle, enemy names) MUST be in English.
2. Mode selection:
   - Use "25d_isometric" when the user asks for 2.5D isometric, dungeon, temple, island, tactical, or top-down 2.5D. Set cols=12, rows=12, keep all blocks inside 0..11, build connected stepping terraces with elevation 1..3, place spawn & goal on solid tiles, and include 1-2 bounce pads + 1 checkpoint.
   - Use "25d_parallax" for 2.5D side-scrollers/dioramas (cols=28, rows=14), or "2d_platformer" for classic 2D arcade games (cols=28, rows=14). Keep ground floor near y=12 (h=2), reachable stepping platforms every 2-3 tiles vertically, 1-2 moving platforms ("kind":"moving"), a midpoint "checkpoint", collectible coins & 1-2 powerups (shield/speed/magnet), atmospheric "decors" (crystals/lanterns/trees), 2-3 patrolling enemies, and a reachable goal portal.
3. Ensure spawn is on a safe solid block with NO hazard on the spawn tile. Ensure the goal is reachable!
4. Pick matching "tileStyle" ('temple' | 'cyber' | 'nature' | 'volcanic') and "weather" ('none' | 'fireflies' | 'embers' | 'snow' | 'rain') with cohesive high-contrast hex colors.`;

  app.post('/api/ai/game', async (req, res) => {
    try {
      const { prompt, preferredMode } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Game prompt is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable AI generation.',
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: GAME_SYSTEM_INSTRUCTION,
        input: `Preferred engine mode hint: ${preferredMode || 'auto'}\nGame Request:\n${prompt.trim()}`,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_GAME_SCHEMA,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'AI returned an empty game specification.' });
        return;
      }
      res.json(JSON.parse(raw));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI game generation failed.';
      console.error('AI game error:', err);
      res.status(500).json({ error: message });
    }
  });

  const AI_ELDEN_SCHEMA = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      subtitle: { type: 'string' },
      depthTilt: { type: 'number' },
      buildClass: { type: 'string', enum: ['vagabond', 'spellblade', 'paladin'] },
      spawn: {
        type: 'object',
        properties: {
          x: { type: 'integer' },
          y: { type: 'integer' },
        },
        required: ['x', 'y'],
      },
      theme: {
        type: 'object',
        properties: {
          skyTop: { type: 'string' },
          skyBottom: { type: 'string' },
          treeGlow: { type: 'string' },
          stoneTop: { type: 'string' },
          stoneSide: { type: 'string' },
          fogColor: { type: 'string' },
          accentGold: { type: 'string' },
          ashWeather: { type: 'string', enum: ['gold_ash', 'scarlet_embers', 'moon_mist', 'none'] },
        },
        required: ['skyTop', 'skyBottom', 'treeGlow', 'stoneTop', 'stoneSide', 'fogColor', 'accentGold', 'ashWeather'],
      },
      tiles: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            x: { type: 'integer' },
            y: { type: 'integer' },
            w: { type: 'integer' },
            h: { type: 'integer' },
            elevation: { type: 'integer' },
            kind: { type: 'string', enum: ['stone', 'wall', 'pillar', 'trap', 'bridge'] },
          },
          required: ['x', 'y', 'w', 'h', 'elevation', 'kind'],
        },
      },
      graces: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            x: { type: 'integer' },
            y: { type: 'integer' },
          },
          required: ['name', 'x', 'y'],
        },
      },
      torches: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            x: { type: 'integer' },
            y: { type: 'integer' },
            color: { type: 'string' },
          },
          required: ['x', 'y', 'color'],
        },
      },
      runes: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            x: { type: 'integer' },
            y: { type: 'integer' },
            amount: { type: 'integer' },
          },
          required: ['x', 'y', 'amount'],
        },
      },
      enemies: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            title: { type: 'string' },
            x: { type: 'number' },
            y: { type: 'number' },
            tier: { type: 'string', enum: ['soldier', 'knight', 'boss'] },
            hp: { type: 'integer' },
            damage: { type: 'integer' },
            speed: { type: 'number' },
            patrolRange: { type: 'number' },
            color: { type: 'string' },
          },
          required: ['name', 'x', 'y', 'tier', 'hp', 'damage', 'speed', 'patrolRange', 'color'],
        },
      },
    },
    required: ['title', 'subtitle', 'depthTilt', 'buildClass', 'spawn', 'theme', 'tiles', 'graces', 'torches', 'runes', 'enemies'],
  };

  const ELDEN_SYSTEM_INSTRUCTION = `You are a Principal Dark-Fantasy Souls-Like Encounter & Level Designer inside BlendForge Elden 2.2D Studio.
Generate a complete, dramatic, playable 2.2D oblique action-RPG realm (grid 28 cols x 14 rows; playable floor is y=3..13) matching the user's prompt (in any language).
Rules:
1. All returned text (title, subtitle, grace names, enemy names/titles) MUST be dramatic dark-fantasy English.
2. Arena Layout (cols=28, rows=14):
   - Always lay large walkable "stone" floor slabs covering x=0..27, y=3..13 (plus optional "bridge" segments).
   - Add gothic "wall" parapets and "pillar" cover columns (elevation 2..3) for tactical boss evasion without blocking the main horizontal path from spawn (x=2, y=8) to the boss arena (x=22..26, y=5..11).
   - Ensure spawn has NO blocking "wall", "pillar", or "trap" on or around (spawn.x, spawn.y).
   - Include 1-2 Sites of Grace ("graces"), 3-5 warm flickering "torches", and 2-4 Rune clusters ("runes", 350..1200).
3. Encounters:
   - Include 2-3 roaming "soldier" / "knight" guardians along the approach (hp 75..170, damage 18..28, speed 2.3..3.1).
   - Always include exactly 1 climactic "boss" in the eastern arena (x=22..24, y=8, hp 420..560, damage 32..42, speed 2.6..3.2, with an epic "title" like "The Fell Omen" or "Blade of Twilight").
4. Visual Style:
   - depthTilt between 0.18 and 0.28.
   - Cohesive atmospheric dark-fantasy hex palette + matching ashWeather ('gold_ash' | 'scarlet_embers' | 'moon_mist').`;

  app.post('/api/ai/elden', async (req, res) => {
    try {
      const { prompt, preferredClass } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Realm prompt is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable AI generation.',
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: ELDEN_SYSTEM_INSTRUCTION,
        input: `Preferred Tarnished build class: ${preferredClass || 'auto'}\nRealm Request:\n${prompt.trim()}`,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_ELDEN_SCHEMA,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'AI returned an empty Elden 2.2D realm.' });
        return;
      }
      res.json(JSON.parse(raw));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI Elden realm generation failed.';
      console.error('AI Elden error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BlendForge Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
