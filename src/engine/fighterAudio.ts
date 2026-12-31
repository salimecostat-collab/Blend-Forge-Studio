import { FighterStageId } from '../types/fighter';

export type FighterSfxKind =
  | 'lightHit'
  | 'heavyHit'
  | 'block'
  | 'whoosh'
  | 'web'
  | 'batarang'
  | 'energy'
  | 'lightning'
  | 'explosion'
  | 'jump'
  | 'dash'
  | 'superCharge'
  | 'superHit'
  | 'roundBell'
  | 'ko'
  | 'victory'
  | 'select';

interface ArenaTrack {
  stepMs: number;
  bass: number[];
  lead: number[];
  bassWave: OscillatorType;
  leadWave: OscillatorType;
  cutoff: number;
}

const ARENA_TRACKS: Record<FighterStageId, ArenaTrack> = {
  gotham_rooftop: {
    stepMs: 155,
    bass: [55, 55, 65.4, 55, 49, 49, 61.7, 52],
    lead: [220, 0, 261.6, 246.9, 220, 0, 196, 207.7],
    bassWave: 'sawtooth',
    leadWave: 'triangle',
    cutoff: 440,
  },
  metropolis_skyline: {
    stepMs: 138,
    bass: [73.4, 73.4, 87.3, 98, 73.4, 65.4, 82.4, 98],
    lead: [293.7, 349.2, 440, 0, 392, 349.2, 329.6, 293.7],
    bassWave: 'sawtooth',
    leadWave: 'sawtooth',
    cutoff: 680,
  },
  brooklyn_bridge: {
    stepMs: 145,
    bass: [65.4, 65.4, 77.8, 98, 65.4, 58.3, 73.4, 87.3],
    lead: [261.6, 311.1, 392, 0, 349.2, 311.1, 293.7, 0],
    bassWave: 'sawtooth',
    leadWave: 'square',
    cutoff: 520,
  },
  asgard_bifrost: {
    stepMs: 132,
    bass: [82.4, 82.4, 98, 110, 123.5, 110, 98, 82.4],
    lead: [329.6, 392, 493.9, 587.3, 493.9, 440, 392, 329.6],
    bassWave: 'sawtooth',
    leadWave: 'triangle',
    cutoff: 760,
  },
  titan_ruins: {
    stepMs: 150,
    bass: [49, 49, 58.3, 49, 46.2, 49, 61.7, 55],
    lead: [196, 0, 233.1, 220, 196, 174.6, 185, 0],
    bassWave: 'sawtooth',
    leadWave: 'sawtooth',
    cutoff: 390,
  },
  suzaku_castle: {
    stepMs: 132,
    bass: [73.4, 73.4, 87.3, 110, 73.4, 82.4, 98, 110],
    lead: [293.7, 329.6, 440, 523.3, 440, 392, 329.6, 293.7],
    bassWave: 'sawtooth',
    leadWave: 'triangle',
    cutoff: 720,
  },
  shadaloo_base: {
    stepMs: 128,
    bass: [61.7, 61.7, 73.4, 61.7, 55, 61.7, 82.4, 73.4],
    lead: [246.9, 293.7, 369.9, 0, 329.6, 293.7, 246.9, 220],
    bassWave: 'sawtooth',
    leadWave: 'square',
    cutoff: 620,
  },
};

class FighterAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private musicOn = true;
  private musicTimer: number | null = null;
  private step = 0;
  private activeStage: FighterStageId = 'gotham_rooftop';

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf) return this.noiseBuf;
    const len = ctx.sampleRate * 0.5;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    return buf;
  }

  private playNoise(
    ctx: AudioContext,
    dur: number,
    freq: number,
    q: number,
    vol: number,
    type: BiquadFilterType = 'bandpass',
  ) {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, now);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private tone(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    dur: number,
    vol: number,
    type: OscillatorType = 'triangle',
    delay = 0,
  ) {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (m) this.stopMusic();
  }

  setMusicEnabled(on: boolean) {
    this.musicOn = on;
    if (!on) this.stopMusic();
  }

  setStage(stageId: FighterStageId) {
    const changed = this.activeStage !== stageId;
    this.activeStage = stageId;
    if (changed && this.musicTimer !== null) {
      this.stopMusic();
      this.startMusic(stageId);
    }
  }

  play(kind: FighterSfxKind) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (kind) {
      case 'select':
        this.tone(ctx, 520, 740, 0.06, 0.08, 'triangle');
        break;
      case 'whoosh':
        this.playNoise(ctx, 0.09, 950, 1.4, 0.09);
        break;
      case 'lightHit':
        this.tone(ctx, 210, 75, 0.09, 0.2, 'triangle');
        this.playNoise(ctx, 0.05, 1600, 1.2, 0.14);
        break;
      case 'heavyHit':
        this.tone(ctx, 150, 38, 0.18, 0.28, 'sawtooth');
        this.playNoise(ctx, 0.12, 680, 0.9, 0.22, 'lowpass');
        this.tone(ctx, 420, 140, 0.07, 0.1, 'square');
        break;
      case 'block':
        this.tone(ctx, 620, 260, 0.08, 0.15, 'square');
        this.playNoise(ctx, 0.06, 2800, 2.5, 0.1, 'highpass');
        break;
      case 'web':
        this.playNoise(ctx, 0.12, 2400, 2.2, 0.14, 'highpass');
        this.tone(ctx, 880, 340, 0.09, 0.09, 'triangle');
        break;
      case 'batarang':
        this.playNoise(ctx, 0.1, 1800, 3.0, 0.1);
        this.tone(ctx, 720, 480, 0.08, 0.08, 'sawtooth');
        break;
      case 'energy':
        this.tone(ctx, 660, 220, 0.14, 0.14, 'sawtooth');
        this.tone(ctx, 990, 440, 0.1, 0.08, 'sine');
        break;
      case 'lightning':
        this.playNoise(ctx, 0.22, 1500, 0.8, 0.2);
        this.tone(ctx, 320, 75, 0.22, 0.16, 'sawtooth');
        break;
      case 'explosion':
        this.tone(ctx, 120, 28, 0.32, 0.28, 'sawtooth');
        this.playNoise(ctx, 0.3, 420, 0.6, 0.26, 'lowpass');
        break;
      case 'jump':
        this.tone(ctx, 190, 410, 0.12, 0.1, 'sine');
        break;
      case 'dash':
        this.playNoise(ctx, 0.14, 1200, 1.5, 0.12);
        break;
      case 'superCharge':
        this.tone(ctx, 220, 880, 0.38, 0.18, 'sawtooth');
        this.tone(ctx, 330, 1320, 0.35, 0.12, 'triangle', 0.05);
        this.playNoise(ctx, 0.3, 1800, 1.4, 0.12);
        break;
      case 'superHit':
        this.tone(ctx, 140, 28, 0.42, 0.34, 'sawtooth');
        this.tone(ctx, 520, 110, 0.28, 0.18, 'square');
        this.playNoise(ctx, 0.35, 580, 0.6, 0.28, 'lowpass');
        break;
      case 'roundBell':
        this.tone(ctx, 880, 875, 0.48, 0.18, 'sine');
        this.tone(ctx, 1320, 1310, 0.4, 0.12, 'triangle');
        break;
      case 'ko':
        this.tone(ctx, 260, 48, 0.6, 0.32, 'sawtooth');
        this.playNoise(ctx, 0.48, 420, 0.7, 0.25, 'lowpass');
        this.tone(ctx, 520, 110, 0.55, 0.16, 'triangle', 0.08);
        break;
      case 'victory':
        this.tone(ctx, 392, 392, 0.14, 0.15, 'triangle', 0);
        this.tone(ctx, 493.9, 493.9, 0.14, 0.15, 'triangle', 0.12);
        this.tone(ctx, 587.3, 587.3, 0.16, 0.16, 'triangle', 0.24);
        this.tone(ctx, 783.9, 783.9, 0.42, 0.18, 'triangle', 0.36);
        break;
    }
  }

  startMusic(stageId?: FighterStageId) {
    if (stageId) this.activeStage = stageId;
    if (this.muted || !this.musicOn || this.musicTimer !== null) return;
    const track = ARENA_TRACKS[this.activeStage];

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicOn) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.step % track.bass.length;
      const now = ctx.currentTime;

      // Driving arcade bass
      const bOsc = ctx.createOscillator();
      const bFilter = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      bOsc.type = track.bassWave;
      bOsc.frequency.value = track.bass[idx];
      bFilter.type = 'lowpass';
      bFilter.frequency.value = track.cutoff;
      bGain.gain.setValueAtTime(0.055, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + track.stepMs / 1000 - 0.02);
      bOsc.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + track.stepMs / 1000);

      // Lead riff
      const leadFreq = track.lead[idx];
      if (leadFreq > 0) {
        const lOsc = ctx.createOscillator();
        const lGain = ctx.createGain();
        lOsc.type = track.leadWave;
        lOsc.frequency.value = leadFreq;
        lGain.gain.setValueAtTime(0.024, now);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + track.stepMs / 1000);
        lOsc.connect(lGain);
        lGain.connect(ctx.destination);
        lOsc.start(now);
        lOsc.stop(now + track.stepMs / 1000 + 0.02);
      }

      // Kick on downbeats & crisp hat on offbeats
      if (idx % 4 === 0) {
        this.tone(ctx, 118, 36, 0.11, 0.09, 'sine');
      } else if (idx % 2 === 1) {
        this.playNoise(ctx, 0.035, 6500, 1.8, 0.022, 'highpass');
      }

      this.step++;
    }, track.stepMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const fighterAudio = new FighterAudioEngine();
