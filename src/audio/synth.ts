import type { AudioEventType } from '../data/types';

export class ProceduralAudioSynth {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopAmbient();
    } else {
      this.unlock();
      this.startAmbient();
    }
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  startAmbient(): void {
    if (this.muted || this.bgmTimer !== null || typeof window === 'undefined') return;
    // Light cheerful pentatonic pulse
    const notes = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 392.0];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const freq = notes[this.bgmStep % notes.length];
      this.bgmStep += 1;
      this.playTone(freq, 'sine', 0.12, 0.018, freq * 1.005);
    }, 520);
  }

  stopAmbient(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playEvents(events: AudioEventType[]): void {
    if (this.muted || events.length === 0) return;
    for (const ev of events) {
      this.play(ev);
    }
  }

  play(event: AudioEventType): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    switch (event) {
      case 'attack':
        this.playTone(320, 'triangle', 0.08, 0.07, 140);
        break;
      case 'skill':
        this.playTone(260, 'sawtooth', 0.14, 0.06, 620);
        this.playTone(520, 'triangle', 0.18, 0.06, 780);
        break;
      case 'hit':
        this.playTone(180, 'square', 0.06, 0.055, 90);
        break;
      case 'crit':
        this.playTone(520, 'sawtooth', 0.09, 0.07, 880);
        this.playTone(220, 'square', 0.08, 0.05, 110);
        break;
      case 'enemy_die':
        this.playTone(300, 'triangle', 0.12, 0.065, 80);
        break;
      case 'player_hurt':
        this.playTone(150, 'sawtooth', 0.18, 0.09, 58);
        break;
      case 'jump':
        this.playTone(220, 'sine', 0.1, 0.05, 480);
        break;
      case 'switch_char':
        this.playTone(392, 'sine', 0.08, 0.06, 587);
        break;
      case 'pickup':
        this.playTone(523, 'sine', 0.08, 0.06, 784);
        break;
      case 'level_up':
        this.playTone(523.25, 'triangle', 0.12, 0.07, 659.25);
        setTimeout(() => this.playTone(659.25, 'triangle', 0.12, 0.07, 783.99), 80);
        setTimeout(() => this.playTone(783.99, 'triangle', 0.22, 0.08, 1046.5), 160);
        break;
      case 'wave_clear':
        this.playTone(440, 'triangle', 0.15, 0.06, 554);
        setTimeout(() => this.playTone(554, 'triangle', 0.2, 0.06, 659), 110);
        break;
      case 'boss_spawn':
        this.playTone(95, 'sawtooth', 0.35, 0.09, 60);
        break;
      case 'ui_click':
        this.playTone(640, 'sine', 0.05, 0.045, 760);
        break;
      case 'game_over':
        this.playTone(310, 'sawtooth', 0.2, 0.07, 220);
        setTimeout(() => this.playTone(210, 'sawtooth', 0.32, 0.08, 120), 170);
        break;
    }
  }

  private playTone(
    startFreq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    endFreq: number
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
