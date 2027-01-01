export type BleachSfxKind =
  | 'slash'
  | 'slashHeavy'
  | 'critSlash'
  | 'getsuga'
  | 'bankai'
  | 'ceroCharge'
  | 'dangerAlert'
  | 'shunpo'
  | 'hit'
  | 'hollowDefeat'
  | 'bossRoar'
  | 'cageCrack'
  | 'rescue'
  | 'crystalHit'
  | 'plateStep'
  | 'bellGong'
  | 'puzzleSolved'
  | 'portalWhoosh'
  | 'worldShift'
  | 'thunderCrack'
  | 'comboChime'
  | 'healChime'
  | 'orbPickup'
  | 'jump'
  | 'land'
  | 'hurt'
  | 'slowMoBlade'
  | 'slowMoRelease'
  | 'emotionalSwell'
  | 'horseWhistle'
  | 'hoofbeat'
  | 'waterSplash'
  | 'swimStroke'
  | 'victory';

// 20 realm musical tuning profiles (root Hz + pentatonic/modal semitone ratios + timbre)
const WORLD_MOODS: { root: number; intervals: number[]; wave: OscillatorType; tempo: number; bassHz: number }[] = [
  { root: 220.0, intervals: [0, 2, 5, 7, 10, 12, 14, 17], wave: 'triangle', tempo: 500, bassHz: 110 },     // 0 Seireitei Dawn
  { root: 246.94, intervals: [0, 2, 4, 7, 9, 12, 14, 16], wave: 'triangle', tempo: 520, bassHz: 123.47 }, // 1 Sakura Sanctum
  { root: 196.0, intervals: [0, 1, 5, 7, 8, 12, 13, 17], wave: 'sawtooth', tempo: 480, bassHz: 98 },      // 2 Hueco Dunes
  { root: 261.63, intervals: [0, 3, 5, 7, 10, 12, 15, 17], wave: 'sine', tempo: 560, bassHz: 130.81 },    // 3 Frost Peak
  { root: 185.0, intervals: [0, 1, 4, 7, 8, 11, 12, 16], wave: 'sawtooth', tempo: 430, bassHz: 92.5 },    // 4 Ember Caldera
  { root: 233.08, intervals: [0, 2, 3, 7, 9, 12, 14, 15], wave: 'triangle', tempo: 530, bassHz: 116.54 }, // 5 Jade Bamboo
  { root: 207.65, intervals: [0, 3, 5, 6, 10, 12, 15, 17], wave: 'triangle', tempo: 470, bassHz: 103.83 },// 6 Storm Plateau
  { root: 220.0, intervals: [0, 2, 3, 7, 8, 12, 14, 15], wave: 'sine', tempo: 590, bassHz: 110 },         // 7 Mist Marsh
  { root: 174.61, intervals: [0, 1, 5, 6, 8, 12, 13, 17], wave: 'sawtooth', tempo: 440, bassHz: 87.31 },  // 8 Obsidian Citadel
  { root: 293.66, intervals: [0, 2, 5, 7, 9, 12, 14, 17], wave: 'sine', tempo: 540, bassHz: 146.83 },     // 9 Astral Spire
  { root: 246.94, intervals: [0, 3, 5, 7, 11, 12, 15, 17], wave: 'triangle', tempo: 490, bassHz: 123.47 },// 10 Autumn Torii
  { root: 196.0, intervals: [0, 2, 6, 7, 9, 12, 14, 18], wave: 'triangle', tempo: 550, bassHz: 98 },      // 11 Crystal Cavern
  { root: 233.08, intervals: [0, 1, 4, 7, 10, 12, 13, 16], wave: 'sawtooth', tempo: 460, bassHz: 116.54 },// 12 Crimson Canyon
  { root: 277.18, intervals: [0, 2, 4, 7, 11, 12, 14, 16], wave: 'sine', tempo: 580, bassHz: 138.59 },    // 13 Azure Lagoon
  { root: 207.65, intervals: [0, 2, 3, 6, 10, 12, 14, 15], wave: 'sawtooth', tempo: 450, bassHz: 103.83 },// 14 Shadow Bamboo
  { root: 261.63, intervals: [0, 2, 5, 7, 10, 12, 14, 17], wave: 'triangle', tempo: 510, bassHz: 130.81 },// 15 Golden Pagoda
  { root: 185.0, intervals: [0, 3, 5, 6, 8, 12, 15, 17], wave: 'triangle', tempo: 525, bassHz: 92.5 },    // 16 Sunken Shrine
  { root: 311.13, intervals: [0, 2, 4, 6, 9, 12, 14, 16], wave: 'sine', tempo: 570, bassHz: 155.56 },     // 17 Cloud Citadel
  { root: 164.81, intervals: [0, 1, 4, 5, 8, 12, 13, 16], wave: 'sawtooth', tempo: 420, bassHz: 82.41 },  // 18 Abyssal Rift
  { root: 220.0, intervals: [0, 2, 4, 7, 9, 12, 16, 19], wave: 'triangle', tempo: 470, bassHz: 110 },     // 19 Celestial Gate
];

class BleachAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private step = 0;
  private combatMode = false;
  private worldIndex = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // ignore autoplay restrictions
      });
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) this.stopMusic();
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) this.stopMusic();
  }

  public setWorldMood(index: number) {
    const next = ((index % WORLD_MOODS.length) + WORLD_MOODS.length) % WORLD_MOODS.length;
    if (this.worldIndex === next) return;
    this.worldIndex = next;
    if (this.musicTimer !== null) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public setCombatMode(active: boolean) {
    if (this.combatMode === active) return;
    this.combatMode = active;
    if (this.musicTimer !== null) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public startMusic() {
    if (this.muted || !this.musicEnabled || this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const mood = WORLD_MOODS[this.worldIndex] ?? WORLD_MOODS[0];
    const scale = mood.intervals.map((semi) => mood.root * Math.pow(2, semi / 12));
    const battleScale = scale.map((f, i) => (i === 1 ? f * 0.944 : f));
    const pattern = [0, 3, 2, 4, 5, 3, 2, 1, 0, 4, 6, 5, 3, 2, 7, 4];
    const interval = this.combatMode ? Math.max(230, mood.tempo * 0.6) : mood.tempo;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      const c = this.ctx;
      if (!c || c.state !== 'running') return;
      const now = c.currentTime;
      const activeScale = this.combatMode ? battleScale : scale;
      const idx = pattern[this.step % pattern.length];
      const freq = activeScale[idx % activeScale.length];

      // Plucked koto / shamisen / bell tone themed per realm
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = this.combatMode ? 'sawtooth' : mood.wave;
      osc.frequency.setValueAtTime(freq, now);
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.combatMode ? 1550 : 2100, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.combatMode ? 0.022 : 0.029, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (this.combatMode ? 0.42 : 0.88));
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.92);

      // Gentle harmony shimmer every 4th beat
      if (this.step % 4 === 2 && !this.combatMode) {
        const h = c.createOscillator();
        const hg = c.createGain();
        h.type = 'sine';
        h.frequency.setValueAtTime(activeScale[(idx + 2) % activeScale.length] * 2, now);
        hg.gain.setValueAtTime(0.0001, now);
        hg.gain.linearRampToValueAtTime(0.011, now + 0.04);
        hg.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        h.connect(hg);
        hg.connect(c.destination);
        h.start(now);
        h.stop(now + 1.15);
      }

      // Driving taiko pulse during combat or warm drone while exploring
      if (this.combatMode && this.step % 2 === 0) {
        const kick = c.createOscillator();
        const kGain = c.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(this.step % 4 === 0 ? 118 : 90, now);
        kick.frequency.exponentialRampToValueAtTime(40, now + 0.16);
        kGain.gain.setValueAtTime(0.056, now);
        kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        kick.connect(kGain);
        kGain.connect(c.destination);
        kick.start(now);
        kick.stop(now + 0.24);
      } else if (!this.combatMode && this.step % 4 === 0) {
        const bass = c.createOscillator();
        const bGain = c.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(this.step % 8 === 0 ? mood.bassHz : mood.bassHz * 1.333, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.025, now + 0.25);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
        bass.connect(bGain);
        bGain.connect(c.destination);
        bass.start(now);
        bass.stop(now + 2.2);
      }
      this.step += 1;
    }, interval);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public play(kind: BleachSfxKind, pitchFactor = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (
      type: OscillatorType,
      f1: number,
      f2: number,
      dur: number,
      vol: number,
      delay = 0,
    ) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, f1 * pitchFactor), now + delay);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f2 * pitchFactor), now + delay + dur);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now + delay);
      o.stop(now + delay + dur + 0.04);
    };

    const noise = (dur: number, freq: number, vol: number, delay = 0) => {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now + delay);
      filter.Q.setValueAtTime(1.5, now + delay);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now + delay);
    };

    switch (kind) {
      case 'slash':
        noise(0.16, 1280, 0.14);
        tone('sawtooth', 430, 140, 0.14, 0.045);
        break;
      case 'slashHeavy':
        noise(0.25, 840, 0.21);
        tone('sawtooth', 260, 75, 0.23, 0.075);
        tone('triangle', 520, 110, 0.18, 0.045);
        break;
      case 'critSlash':
        noise(0.26, 2200, 0.22);
        tone('sawtooth', 680, 160, 0.22, 0.085);
        tone('triangle', 1200, 620, 0.24, 0.07, 0.02);
        break;
      case 'getsuga':
        noise(0.58, 650, 0.24);
        tone('sawtooth', 520, 95, 0.54, 0.1);
        tone('sine', 240, 680, 0.3, 0.085);
        tone('triangle', 110, 52, 0.45, 0.09);
        break;
      case 'bankai':
        noise(0.9, 360, 0.28);
        tone('sawtooth', 110, 460, 0.58, 0.12);
        tone('triangle', 220, 920, 0.78, 0.11, 0.1);
        tone('sine', 65, 36, 0.95, 0.16);
        break;
      case 'ceroCharge':
        tone('sine', 300, 1020, 0.44, 0.065);
        tone('sawtooth', 150, 520, 0.4, 0.025);
        break;
      case 'dangerAlert':
        tone('square', 740, 920, 0.09, 0.04, 0);
        tone('square', 980, 1180, 0.09, 0.04, 0.09);
        break;
      case 'shunpo':
        noise(0.14, 2800, 0.15);
        tone('sine', 920, 200, 0.13, 0.075);
        break;
      case 'hit':
        noise(0.11, 520, 0.18);
        tone('square', 175, 52, 0.11, 0.08);
        break;
      case 'hollowDefeat':
        noise(0.36, 420, 0.24);
        tone('sawtooth', 320, 44, 0.42, 0.095);
        tone('sine', 160, 38, 0.45, 0.09);
        break;
      case 'bossRoar':
        noise(0.75, 210, 0.26);
        tone('sawtooth', 98, 42, 0.72, 0.13);
        tone('sawtooth', 124, 51, 0.65, 0.09, 0.04);
        break;
      case 'cageCrack':
        tone('triangle', 1240, 420, 0.22, 0.09);
        noise(0.18, 2200, 0.12);
        break;
      case 'rescue':
        tone('triangle', 440, 440, 0.35, 0.09, 0);
        tone('triangle', 554.37, 554.37, 0.35, 0.09, 0.1);
        tone('triangle', 659.25, 659.25, 0.4, 0.1, 0.2);
        tone('triangle', 880, 880, 0.65, 0.11, 0.32);
        break;
      case 'crystalHit':
        tone('sine', 1046.5, 1396.9, 0.32, 0.085);
        tone('triangle', 1567.9, 1046.5, 0.28, 0.06, 0.03);
        break;
      case 'plateStep':
        tone('triangle', 392, 587.3, 0.22, 0.075);
        break;
      case 'bellGong':
        tone('sine', 293.66, 286, 1.35, 0.11);
        tone('sine', 587.33, 580, 0.9, 0.06);
        tone('triangle', 880, 872, 0.65, 0.04);
        break;
      case 'puzzleSolved':
        tone('triangle', 392, 392, 0.24, 0.085, 0);
        tone('triangle', 523.25, 523.25, 0.26, 0.09, 0.09);
        tone('triangle', 659.25, 659.25, 0.28, 0.095, 0.18);
        tone('sine', 783.99, 1046.5, 0.55, 0.1, 0.27);
        break;
      case 'portalWhoosh':
        noise(0.5, 900, 0.2);
        tone('sine', 180, 980, 0.42, 0.09);
        tone('triangle', 360, 1480, 0.45, 0.06, 0.05);
        break;
      case 'worldShift':
        noise(0.65, 1200, 0.22);
        tone('sine', 220, 660, 0.45, 0.09, 0);
        tone('triangle', 440, 880, 0.65, 0.09, 0.12);
        break;
      case 'thunderCrack':
        noise(0.85, 310, 0.24);
        tone('sawtooth', 90, 28, 0.6, 0.12);
        break;
      case 'comboChime':
        tone('triangle', 523.25, 659.25, 0.16, 0.055);
        break;
      case 'healChime':
        tone('sine', 523.25, 783.99, 0.35, 0.075, 0);
        tone('sine', 659.25, 1046.5, 0.45, 0.075, 0.08);
        break;
      case 'orbPickup':
        tone('sine', 698.46, 1046.5, 0.18, 0.055);
        break;
      case 'jump':
        tone('sine', 210, 440, 0.12, 0.06);
        break;
      case 'land':
        noise(0.08, 320, 0.08);
        tone('sine', 120, 50, 0.09, 0.055);
        break;
      case 'hurt':
        tone('sawtooth', 165, 62, 0.22, 0.11);
        noise(0.14, 420, 0.12);
        break;
      case 'slowMoBlade': {
        // Dramatic sub-bass time dilation drop + resonant katana ring
        tone('sine', 128, 34, 1.05, 0.2);
        tone('sawtooth', 96, 28, 0.85, 0.06);
        tone('triangle', 1320, 480, 0.95, 0.075, 0.03);
        tone('sine', 1980, 740, 0.85, 0.045, 0.05);
        noise(0.55, 680, 0.16, 0.01);
        break;
      }
      case 'slowMoRelease':
        noise(0.18, 2100, 0.1);
        tone('sine', 160, 520, 0.16, 0.05);
        break;
      case 'emotionalSwell': {
        // Warm ascending harp/strings reunion chord with gentle shimmer
        const chord = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99];
        chord.forEach((hz, idx) => {
          const delay = idx * 0.09;
          tone('triangle', hz, hz * 1.003, 1.35, idx < 3 ? 0.065 : 0.05, delay);
          tone('sine', hz * 2, hz * 2, 0.95, 0.022, delay + 0.04);
        });
        break;
      }
      case 'horseWhistle': {
        // Two-note frontier whistle followed by a lively horse whinny shimmer
        tone('sine', 1320, 1760, 0.14, 0.085, 0);
        tone('sine', 1760, 2120, 0.2, 0.08, 0.15);
        tone('triangle', 680, 940, 0.16, 0.045, 0.26);
        tone('triangle', 940, 520, 0.28, 0.04, 0.4);
        break;
      }
      case 'hoofbeat':
        tone('triangle', 155, 68, 0.045, 0.055, 0);
        noise(0.032, 480, 0.04, 0);
        tone('triangle', 140, 62, 0.04, 0.045, 0.065);
        break;
      case 'waterSplash':
        noise(0.32, 680, 0.2, 0);
        noise(0.42, 1380, 0.14, 0.03);
        tone('sine', 210, 82, 0.18, 0.065, 0);
        tone('sine', 340, 145, 0.14, 0.04, 0.04);
        break;
      case 'swimStroke':
        noise(0.18, 860, 0.08, 0);
        tone('sine', 260, 165, 0.12, 0.03, 0.015);
        break;
      case 'victory':
        tone('triangle', 523.25, 523.25, 0.32, 0.1, 0);
        tone('triangle', 659.25, 659.25, 0.32, 0.1, 0.14);
        tone('triangle', 783.99, 783.99, 0.36, 0.1, 0.28);
        tone('triangle', 1046.5, 1046.5, 0.9, 0.13, 0.44);
        break;
    }
  }
}

export const bleachAudio = new BleachAudioEngine();
