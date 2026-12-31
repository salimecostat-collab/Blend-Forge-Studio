export type EldenSfxKind =
  | 'slash'
  | 'heavy'
  | 'roll'
  | 'hit'
  | 'parry'
  | 'flask'
  | 'grace'
  | 'hurt'
  | 'bossRoar'
  | 'victory'
  | 'youDied'
  | 'place';

class EldenAudioSynth {
  private ctx: AudioContext | null = null;
  private droneTimer: number | null = null;
  private droneStep = 0;
  public muted = false;
  public bgmPlaying = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) this.stopBgm();
  }

  public startBgm() {
    if (this.bgmPlaying || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.bgmPlaying = true;
    // Dark fantasy Dorian choir/strings progression
    const roots = [146.83, 130.81, 116.54, 130.81];
    const fifths = [220.0, 196.0, 174.61, 220.0];

    this.droneTimer = window.setInterval(() => {
      if (this.muted || !this.bgmPlaying) return;
      const ac = this.ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const idx = this.droneStep % roots.length;

      [roots[idx], fifths[idx]].forEach((f, voiceIdx) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = voiceIdx === 0 ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(f, now);

        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, now);

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(voiceIdx === 0 ? 0.025 : 0.02, now + 0.35);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

        o.connect(filter);
        filter.connect(g);
        g.connect(ac.destination);
        o.start(now);
        o.stop(now + 1.4);
      });

      this.droneStep++;
    }, 1150);
  }

  public stopBgm() {
    this.bgmPlaying = false;
    if (this.droneTimer !== null) {
      window.clearInterval(this.droneTimer);
      this.droneTimer = null;
    }
  }

  public play(kind: EldenSfxKind) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'slash') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(420, now);
      o.frequency.exponentialRampToValueAtTime(95, now + 0.12);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.13);
    } else if (kind === 'heavy') {
      [280, 560].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = idx === 0 ? 'sawtooth' : 'sine';
        o.frequency.setValueAtTime(f, now);
        o.frequency.exponentialRampToValueAtTime(f * 0.45, now + 0.25);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.28);
      });
    } else if (kind === 'roll') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(160, now);
      o.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.15);
    } else if (kind === 'hit') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(170, now);
      o.frequency.exponentialRampToValueAtTime(55, now + 0.11);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.12);
    } else if (kind === 'parry') {
      [880, 1318.5].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + idx * 0.03);
        g.gain.setValueAtTime(0.14, now + idx * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + idx * 0.03);
        o.stop(now + 0.36);
      });
    } else if (kind === 'flask' || kind === 'grace') {
      const notes = kind === 'grace' ? [440, 554.37, 659.25, 880] : [523.25, 659.25, 783.99];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.08);
        g.gain.setValueAtTime(0.11, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.32);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.08);
        o.stop(now + i * 0.08 + 0.34);
      });
    } else if (kind === 'hurt' || kind === 'youDied') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(kind === 'youDied' ? 140 : 185, now);
      o.frequency.exponentialRampToValueAtTime(42, now + (kind === 'youDied' ? 0.85 : 0.22));
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'youDied' ? 0.9 : 0.24));
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + (kind === 'youDied' ? 0.92 : 0.25));
    } else if (kind === 'bossRoar') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(95, now);
      o.frequency.exponentialRampToValueAtTime(52, now + 0.55);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.6);
    } else if (kind === 'victory') {
      [293.66, 369.99, 440, 587.33].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.12);
        g.gain.setValueAtTime(0.13, now + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.45);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.12);
        o.stop(now + i * 0.12 + 0.48);
      });
    } else if (kind === 'place') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(340, now);
      g.gain.setValueAtTime(0.04, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.05);
    }
  }
}

export const eldenAudio = new EldenAudioSynth();
