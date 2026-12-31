import { SpiderLandmarkKind } from '../types/spider';

export type SpiderSfxKind =
  | 'thwip'
  | 'swing'
  | 'zip'
  | 'webShot'
  | 'hit'
  | 'land'
  | 'dodge'
  | 'sense'
  | 'ring'
  | 'explosion'
  | 'puzzleHit'
  | 'puzzleSolved'
  | 'gateOpen'
  | 'zap'
  | 'victory'
  | 'gameOver';

interface WorldMusicProfile {
  name: string;
  stepMs: number;
  bassNotes: number[];
  melodyNotes: number[];
  padChord: number[];
  melodyWave: OscillatorType;
  bassWave: OscillatorType;
  filterHz: number;
  drumStyle: 'standard' | 'taiko' | 'samba' | 'march' | 'techno' | 'tribal' | 'minimal';
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const WORLD_MUSIC_PROFILES: Record<SpiderLandmarkKind, WorldMusicProfile> = {
  // 01. New York — Heroic Spider-Synth Drive (C minor)
  empire_state: {
    name: 'Manhattan Pulse',
    stepMs: 215,
    bassNotes: [36, 36, 43, 39, 34, 34, 41, 39],
    melodyNotes: [60, 0, 67, 63, 62, 63, 67, 72, 70, 0, 67, 63, 65, 63, 62, 60],
    padChord: [48, 55, 63],
    melodyWave: 'triangle',
    bassWave: 'sawtooth',
    filterHz: 680,
    drumStyle: 'standard',
  },
  // 02. Tokyo — Japanese Hirajoshi Pentatonic + Taiko Neon
  mt_fuji_torii: {
    name: 'Shinjuku Shamisen',
    stepMs: 198,
    bassNotes: [38, 38, 45, 38, 41, 41, 45, 43],
    melodyNotes: [62, 64, 65, 70, 69, 0, 65, 64, 62, 0, 70, 69, 65, 64, 62, 0],
    padChord: [50, 57, 62],
    melodyWave: 'square',
    bassWave: 'sawtooth',
    filterHz: 920,
    drumStyle: 'taiko',
  },
  // 03. Paris — Chic Harmonic Minor Accordion-Synth
  eiffel_tower: {
    name: 'Midnight Seine',
    stepMs: 245,
    bassNotes: [45, 45, 48, 52, 41, 41, 44, 52],
    melodyNotes: [69, 72, 71, 68, 69, 0, 76, 72, 71, 68, 69, 64, 65, 68, 69, 0],
    padChord: [57, 60, 64],
    melodyWave: 'triangle',
    bassWave: 'triangle',
    filterHz: 780,
    drumStyle: 'minimal',
  },
  // 04. Cairo — Egyptian Hijaz / Phrygian Dominant Oud Groove
  giza_pyramids: {
    name: 'Sands of Giza',
    stepMs: 235,
    bassNotes: [40, 40, 41, 40, 44, 44, 41, 40],
    melodyNotes: [64, 65, 68, 69, 68, 65, 64, 0, 68, 69, 71, 72, 69, 68, 65, 64],
    padChord: [52, 56, 59],
    melodyWave: 'sawtooth',
    bassWave: 'triangle',
    filterHz: 850,
    drumStyle: 'tribal',
  },
  // 05. London — Gothic Dorian Big Ben Chimes
  big_ben: {
    name: 'Westminster Bells',
    stepMs: 228,
    bassNotes: [43, 43, 46, 48, 41, 41, 43, 46],
    melodyNotes: [71, 67, 69, 62, 0, 62, 69, 71, 67, 0, 74, 72, 71, 69, 67, 0],
    padChord: [55, 58, 62],
    melodyWave: 'sine',
    bassWave: 'sawtooth',
    filterHz: 620,
    drumStyle: 'standard',
  },
  // 06. Rio — Bright Syncopated Carnival Samba-Synth
  sugarloaf_peak: {
    name: 'Copacabana Pulse',
    stepMs: 192,
    bassNotes: [41, 0, 45, 48, 43, 0, 47, 50],
    melodyNotes: [65, 69, 72, 0, 74, 72, 69, 67, 65, 0, 69, 72, 77, 74, 72, 69],
    padChord: [53, 57, 60],
    melodyWave: 'triangle',
    bassWave: 'triangle',
    filterHz: 1100,
    drumStyle: 'samba',
  },
  // 07. Dubai — Sleek Arabian-Futurist Sky Arpeggio
  burj_spire: {
    name: 'Marina Mirage',
    stepMs: 205,
    bassNotes: [38, 38, 42, 45, 39, 39, 42, 45],
    melodyNotes: [62, 66, 69, 74, 75, 74, 69, 66, 62, 69, 66, 63, 62, 66, 69, 0],
    padChord: [50, 54, 57],
    melodyWave: 'sine',
    bassWave: 'sawtooth',
    filterHz: 960,
    drumStyle: 'techno',
  },
  // 08. Rome — Imperial Brass March & Timpani
  colosseum: {
    name: 'Legion of Rome',
    stepMs: 248,
    bassNotes: [38, 38, 38, 45, 41, 41, 43, 45],
    melodyNotes: [62, 0, 65, 69, 74, 0, 72, 69, 67, 65, 64, 65, 69, 0, 62, 0],
    padChord: [50, 53, 57],
    melodyWave: 'sawtooth',
    bassWave: 'sawtooth',
    filterHz: 600,
    drumStyle: 'march',
  },
  // 09. Berlin — Driving Industrial Techno Grid
  tv_tower: {
    name: 'Alexanderplatz Drive',
    stepMs: 185,
    bassNotes: [41, 41, 41, 44, 39, 39, 41, 48],
    melodyNotes: [65, 0, 65, 68, 72, 0, 70, 68, 63, 0, 65, 68, 72, 75, 72, 0],
    padChord: [53, 56, 60],
    melodyWave: 'square',
    bassWave: 'sawtooth',
    filterHz: 740,
    drumStyle: 'techno',
  },
  // 10. Moscow — Dramatic Russian Harmonic Minor
  kremlin_domes: {
    name: 'Red Square Frost',
    stepMs: 218,
    bassNotes: [45, 40, 45, 48, 41, 44, 45, 40],
    melodyNotes: [69, 72, 71, 69, 76, 0, 72, 71, 68, 71, 72, 76, 77, 76, 72, 71],
    padChord: [57, 60, 64],
    melodyWave: 'triangle',
    bassWave: 'sawtooth',
    filterHz: 720,
    drumStyle: 'march',
  },
  // 11. Shanghai — Chinese Guzheng Pentatonic Shimmer
  oriental_pearl: {
    name: 'Pudong Lanterns',
    stepMs: 202,
    bassNotes: [43, 43, 45, 47, 40, 40, 43, 45],
    melodyNotes: [67, 69, 71, 74, 79, 74, 71, 69, 67, 71, 74, 76, 74, 71, 69, 0],
    padChord: [55, 59, 62],
    melodyWave: 'triangle',
    bassWave: 'triangle',
    filterHz: 1120,
    drumStyle: 'taiko',
  },
  // 12. Mumbai — Indian Raga Bhairav Drone & Pulse
  taj_mahal: {
    name: 'Lotus Raga',
    stepMs: 212,
    bassNotes: [36, 36, 43, 36, 37, 37, 43, 36],
    melodyNotes: [60, 61, 64, 65, 67, 68, 71, 72, 71, 68, 67, 65, 64, 61, 60, 0],
    padChord: [48, 55, 60],
    melodyWave: 'sawtooth',
    bassWave: 'triangle',
    filterHz: 940,
    drumStyle: 'tribal',
  },
  // 13. Mexico — Sun Temple Festive Brass-Synth
  chichen_pyramid: {
    name: 'Sun Temple Fiesta',
    stepMs: 206,
    bassNotes: [40, 43, 47, 40, 38, 43, 45, 47],
    melodyNotes: [64, 67, 71, 0, 74, 71, 69, 67, 64, 67, 71, 76, 74, 71, 69, 67],
    padChord: [52, 55, 59],
    melodyWave: 'square',
    bassWave: 'triangle',
    filterHz: 880,
    drumStyle: 'samba',
  },
  // 14. Sydney — Breezy Coastal Mixolydian
  opera_sails: {
    name: 'Harbor Breeze',
    stepMs: 204,
    bassNotes: [45, 45, 43, 40, 42, 42, 43, 45],
    melodyNotes: [69, 73, 76, 74, 71, 69, 0, 73, 76, 79, 76, 74, 73, 71, 69, 0],
    padChord: [57, 61, 64],
    melodyWave: 'triangle',
    bassWave: 'triangle',
    filterHz: 1050,
    drumStyle: 'standard',
  },
  // 15. Seoul — Neon K-Synth Hook
  namsan_tower: {
    name: 'Gangnam Hyperpop',
    stepMs: 188,
    bassNotes: [47, 47, 43, 45, 42, 42, 43, 45],
    melodyNotes: [71, 74, 78, 76, 71, 0, 74, 78, 79, 78, 74, 73, 71, 69, 71, 0],
    padChord: [59, 62, 66],
    melodyWave: 'square',
    bassWave: 'sawtooth',
    filterHz: 980,
    drumStyle: 'techno',
  },
  // 16. Toronto — Crystalline Aurora Chimes
  cn_tower: {
    name: 'Northern Aurora',
    stepMs: 230,
    bassNotes: [40, 40, 43, 47, 36, 36, 38, 43],
    melodyNotes: [76, 74, 71, 67, 71, 74, 76, 0, 72, 71, 67, 64, 67, 71, 74, 0],
    padChord: [52, 55, 59],
    melodyWave: 'sine',
    bassWave: 'triangle',
    filterHz: 860,
    drumStyle: 'minimal',
  },
  // 17. Athens — Mythic Olympian Lyre
  parthenon: {
    name: 'Olympus Rising',
    stepMs: 236,
    bassNotes: [38, 38, 43, 45, 40, 40, 45, 43],
    melodyNotes: [62, 66, 69, 74, 73, 69, 66, 62, 64, 67, 71, 74, 73, 71, 69, 0],
    padChord: [50, 57, 62],
    melodyWave: 'triangle',
    bassWave: 'sawtooth',
    filterHz: 780,
    drumStyle: 'march',
  },
  // 18. Istanbul — Ottoman Hijaz-Kar Kanun
  minarets_bridge: {
    name: 'Bosphorus Dusk',
    stepMs: 222,
    bassNotes: [38, 39, 42, 45, 38, 39, 43, 45],
    melodyNotes: [62, 63, 66, 67, 69, 70, 73, 74, 70, 69, 67, 66, 63, 62, 0, 62],
    padChord: [50, 54, 57],
    melodyWave: 'sawtooth',
    bassWave: 'triangle',
    filterHz: 880,
    drumStyle: 'tribal',
  },
  // 19. Oslo — Nordic Viking War-Drums & Ice
  aurora_fjords: {
    name: 'Valhalla Storm',
    stepMs: 238,
    bassNotes: [36, 36, 43, 36, 39, 39, 41, 43],
    melodyNotes: [60, 0, 67, 65, 63, 62, 60, 0, 67, 70, 68, 67, 65, 63, 62, 60],
    padChord: [48, 55, 60],
    melodyWave: 'triangle',
    bassWave: 'sawtooth',
    filterHz: 560,
    drumStyle: 'taiko',
  },
  // 20. Antarctica Apex — Final Boss Cinematic Synth Orchestra
  orbital_ring: {
    name: 'Kronos Convergence',
    stepMs: 175,
    bassNotes: [36, 36, 39, 43, 34, 34, 38, 41],
    melodyNotes: [72, 75, 79, 75, 74, 72, 70, 72, 67, 72, 75, 79, 80, 79, 75, 74],
    padChord: [48, 51, 55],
    melodyWave: 'sawtooth',
    bassWave: 'sawtooth',
    filterHz: 1180,
    drumStyle: 'techno',
  },
};

class SpiderAudioSynth {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicPlaying = false;
  private currentLandmark: SpiderLandmarkKind = 'empire_state';
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playNoise(
    ctx: AudioContext,
    now: number,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    volume: number,
  ) {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) this.stopMusic();
  }

  public isMuted() {
    return this.muted;
  }

  public setWorld(landmark: SpiderLandmarkKind) {
    if (this.currentLandmark === landmark) return;
    this.currentLandmark = landmark;
    this.step = 0;
    if (this.musicPlaying) {
      this.stopMusic();
      this.startMusic(landmark);
    }
  }

  public play(kind: SpiderSfxKind) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'thwip') {
      // Iconic pressurized web-shooter snap: filtered hiss + tight harmonic click
      this.playNoise(ctx, now, 0.09, 'bandpass', 2600, 950, 0.16);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1280, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.075);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
      return;
    }

    if (kind === 'swing') {
      // Sweeping aerodynamic wind whoosh
      this.playNoise(ctx, now, 0.22, 'bandpass', 420, 1180, 0.09);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.14);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
      return;
    }

    if (kind === 'zip') {
      // Twin-web supersonic Point-Launch pull
      this.playNoise(ctx, now, 0.14, 'highpass', 1400, 3200, 0.1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(1420, now + 0.15);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    if (kind === 'webShot') {
      this.playNoise(ctx, now, 0.06, 'bandpass', 3000, 1200, 0.11);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(250, now + 0.065);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
      return;
    }

    if (kind === 'hit') {
      // Layered superhero punch thud + transient snap
      this.playNoise(ctx, now, 0.08, 'lowpass', 1600, 320, 0.16);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.15);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
      return;
    }

    if (kind === 'land') {
      // Heavy three-point superhero landing boom
      this.playNoise(ctx, now, 0.14, 'lowpass', 720, 120, 0.18);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
      return;
    }

    if (kind === 'dodge') {
      this.playNoise(ctx, now, 0.12, 'highpass', 1200, 3400, 0.09);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(1220, now + 0.12);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (kind === 'sense') {
      // Iconic crystalline dual-tone Spider-Sense shimmer
      [1046.5, 1396.9].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        gain.gain.setValueAtTime(0.085, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.24);
      });
      return;
    }

    if (kind === 'ring') {
      [659.25, 880, 1174.66].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.04);
        gain.gain.setValueAtTime(0.085, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.19);
      });
      return;
    }

    if (kind === 'explosion') {
      this.playNoise(ctx, now, 0.36, 'lowpass', 1200, 90, 0.22);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.36);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
      return;
    }

    if (kind === 'puzzleHit') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.09);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    }

    if (kind === 'puzzleSolved' || kind === 'gateOpen') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.055);
        gain.gain.setValueAtTime(0.1, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.25);
      });
      return;
    }

    if (kind === 'zap') {
      this.playNoise(ctx, now, 0.09, 'highpass', 2000, 900, 0.09);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1020, now);
      osc.frequency.linearRampToValueAtTime(300, now + 0.095);
      gain.gain.setValueAtTime(0.095, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      return;
    }

    if (kind === 'victory') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        gain.gain.setValueAtTime(0.11, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.45);
      });
      return;
    }

    if (kind === 'gameOver') {
      [330, 293.66, 246.94, 196].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now + i * 0.14);
        osc.frequency.setValueAtTime(f, now + i * 0.14);
        gain.gain.setValueAtTime(0.09, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.34);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.36);
      });
    }
  }

  public startMusic(landmark?: SpiderLandmarkKind) {
    if (landmark) this.currentLandmark = landmark;
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    this.step = 0;

    const tick = () => {
      if (!this.musicPlaying) return;
      const profile = WORLD_MUSIC_PROFILES[this.currentLandmark] ?? WORLD_MUSIC_PROFILES.empire_state;
      const ctx = this.ensureContext();
      if (ctx) {
        const now = ctx.currentTime;
        const s = this.step;
        const sec = profile.stepMs / 1000;

        // Voice 1: Filtered World Bass Groove (every 2 steps)
        if (s % 2 === 0) {
          const bassMidi = profile.bassNotes[(s / 2) % profile.bassNotes.length];
          if (bassMidi > 0) {
            const osc = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();
            osc.type = profile.bassWave;
            osc.frequency.setValueAtTime(midiToHz(bassMidi), now);
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(profile.filterHz, now);
            gain.gain.setValueAtTime(0.044, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + sec * 1.85);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + sec * 1.9);
          }
        }

        // Voice 2: Cultural Scale Melody / Pluck
        const melMidi = profile.melodyNotes[s % profile.melodyNotes.length];
        if (melMidi > 0) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = profile.melodyWave;
          osc.frequency.setValueAtTime(midiToHz(melMidi), now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(profile.filterHz * 2.1, now);
          gain.gain.setValueAtTime(profile.melodyWave === 'sine' ? 0.036 : 0.024, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + sec * 1.35);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + sec * 1.4);
        }

        // Voice 3: Soft Atmospheric World Chord Pad (every 8 steps)
        if (s % 8 === 0) {
          for (const chordMidi of profile.padChord) {
            const osc = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(midiToHz(chordMidi), now);
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(900, now);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.014, now + sec * 1.2);
            gain.gain.exponentialRampToValueAtTime(0.001, now + sec * 7.6);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + sec * 7.8);
          }
        }

        // Voice 4: World-Specific Percussion Pattern
        const beat = s % 8;
        const playKick =
          profile.drumStyle === 'techno' ? beat % 2 === 0
            : profile.drumStyle === 'taiko' ? beat === 0 || beat === 3 || beat === 6
            : profile.drumStyle === 'march' ? beat === 0 || beat === 4 || beat === 7
            : profile.drumStyle === 'samba' ? beat === 0 || beat === 3 || beat === 5
            : profile.drumStyle === 'tribal' ? beat === 0 || beat === 2 || beat === 5
            : profile.drumStyle === 'minimal' ? beat === 0 || beat === 6
            : beat === 0 || beat === 4;

        if (playKick) {
          const kick = ctx.createOscillator();
          const kGain = ctx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(profile.drumStyle === 'taiko' ? 112 : 140, now);
          kick.frequency.exponentialRampToValueAtTime(42, now + 0.11);
          kGain.gain.setValueAtTime(0.055, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          kick.connect(kGain);
          kGain.connect(ctx.destination);
          kick.start(now);
          kick.stop(now + 0.14);
        }

        const playHat =
          profile.drumStyle === 'samba' ? beat % 2 === 1 || beat === 2
            : profile.drumStyle === 'techno' ? beat % 2 === 1
            : profile.drumStyle === 'minimal' ? beat === 4
            : beat === 2 || beat === 6;

        if (playHat) {
          this.playNoise(
            ctx,
            now,
            profile.drumStyle === 'samba' ? 0.045 : 0.032,
            'highpass',
            5200,
            6800,
            0.022,
          );
        }
      }
      this.step += 1;
      this.musicTimer = window.setTimeout(tick, profile.stepMs);
    };

    tick();
  }

  public stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const spiderAudio = new SpiderAudioSynth();
