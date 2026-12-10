import { AudioClip, AudioSource, Node, resources } from 'cc';

// Cross-platform audio manager:
// 1. Automatically loads optional `resources/audio/bgm_<theme>.mp3` via Cocos AudioSource if present.
// 2. Falls back to 4 distinct procedural theme BGMs + crisp SFX via WebAudio when no external MP3s exist.
export class AudioSynth {
  private static ctx: AudioContext | null = null;
  private static muted = false;
  private static bgmTimer: ReturnType<typeof setInterval> | null = null;
  private static bgmStep = 0;
  private static currentTheme = '';
  private static bgmSource: AudioSource | null = null;
  private static usingClip = false;

  public static initBgmNode(host: Node): void {
    if (!this.bgmSource) {
      const n = new Node('BgmAudioSource');
      host.addChild(n);
      this.bgmSource = n.addComponent(AudioSource);
      this.bgmSource.loop = true;
      this.bgmSource.volume = 0.45;
    }
  }

  private static ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof globalThis !== 'undefined') {
      const g = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      const AC = g.AudioContext || g.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public static setMuted(m: boolean): void {
    this.muted = m;
    if (this.bgmSource) {
      this.bgmSource.volume = m ? 0 : 0.45;
      if (m) this.bgmSource.pause();
      else if (this.usingClip) this.bgmSource.play();
    }
  }

  public static isMuted(): boolean {
    return this.muted;
  }

  public static playBgm(theme: string): void {
    if (this.currentTheme === theme && (this.bgmTimer || this.usingClip)) return;
    this.currentTheme = theme;
    this.bgmStep = 0;
    this.usingClip = false;
    if (this.bgmSource) this.bgmSource.stop();

    // Try loading optional custom MP3/OGG from assets/resources/audio/bgm_<theme>
    resources.load(`audio/bgm_${theme}`, AudioClip, (err, clip) => {
      if (!err && clip && this.bgmSource && this.currentTheme === theme) {
        this.stopProceduralBgm();
        this.usingClip = true;
        this.bgmSource.clip = clip;
        if (!this.muted) this.bgmSource.play();
      } else {
        this.startProceduralBgm(theme);
      }
    });
  }

  private static stopProceduralBgm(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private static startProceduralBgm(theme: string): void {
    this.stopProceduralBgm();
    // 4 distinct musical themes matching the 6 levels
    const tracks: Record<string, { tempoMs: number; bass: number[]; lead: number[]; wave: OscillatorType }> = {
      // Cheerful community groove (Levels 1, 2, 3)
      gate: {
        tempoMs: 210,
        wave: 'triangle',
        bass: [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 174.6, 196.0],
        lead: [523, 0, 659, 587, 523, 0, 784, 659, 587, 0, 698, 659, 587, 523, 494, 392]
      },
      rooftop: {
        tempoMs: 200,
        wave: 'sine',
        bass: [146.8, 146.8, 174.6, 220.0, 164.8, 164.8, 196.0, 220.0],
        lead: [587, 659, 698, 0, 880, 784, 698, 659, 587, 0, 523, 587, 659, 0, 440, 0]
      },
      // Stealthy dark garage groove (Level 4)
      garage: {
        tempoMs: 230,
        wave: 'sawtooth',
        bass: [110.0, 0, 110.0, 130.8, 116.5, 0, 110.0, 98.0],
        lead: [330, 0, 392, 349, 330, 0, 294, 0, 330, 392, 440, 0, 392, 349, 330, 0]
      },
      // Classy penthouse arpeggio (Level 5)
      penthouse: {
        tempoMs: 220,
        wave: 'sine',
        bass: [130.8, 196.0, 261.6, 196.0, 146.8, 220.0, 293.7, 220.0],
        lead: [659, 784, 1046, 784, 698, 880, 987, 880, 784, 659, 587, 659, 523, 0, 392, 0]
      },
      // High-energy Boss battle theme (Level 6)
      boss: {
        tempoMs: 155,
        wave: 'square',
        bass: [110, 110, 146.8, 110, 130.8, 130.8, 164.8, 146.8],
        lead: [440, 523, 587, 659, 587, 523, 494, 440, 659, 698, 784, 880, 784, 698, 659, 587]
      }
    };

    const t = tracks[theme] || tracks.gate;
    this.bgmTimer = setInterval(() => {
      if (this.muted || this.usingClip) return;
      const c = this.ensureCtx();
      if (!c || c.state !== 'running') return;
      const b = t.bass[this.bgmStep % t.bass.length];
      const l = t.lead[this.bgmStep % t.lead.length];
      if (b) this.playTone(b, 0.14, 'triangle', 0.028);
      if (l) this.playTone(l, 0.1, t.wave, 0.02);
      this.bgmStep++;
    }, t.tempoMs);
  }

  private static playTone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, slideTo?: number): void {
    const c = this.ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  public static jump(): void { this.playTone(260, 0.12, 'square', 0.08, 520); }
  public static doubleJump(): void { this.playTone(380, 0.14, 'triangle', 0.1, 740); }
  public static bounce(): void { this.playTone(180, 0.2, 'sine', 0.15, 600); }
  public static switchChar(): void { this.playTone(520, 0.08, 'triangle', 0.09, 780); }
  public static shield(): void { this.playTone(680, 0.12, 'square', 0.11, 240); }
  public static whistle(): void { this.playTone(2100, 0.14, 'sine', 0.08, 2500); }
  public static mop(): void { this.playTone(320, 0.12, 'triangle', 0.08, 480); }
  public static bubble(): void { this.playTone(440, 0.1, 'sine', 0.09, 880); }
  public static heal(): void { this.playTone(659, 0.14, 'sine', 0.11, 880); }
  public static star(): void { this.playTone(880, 0.14, 'triangle', 0.12, 1174); }
  public static hurt(): void { this.playTone(180, 0.16, 'sawtooth', 0.12, 70); }
  public static breakWall(): void { this.playTone(140, 0.2, 'sawtooth', 0.13, 55); }
  public static unlock(): void { this.playTone(520, 0.12, 'square', 0.08, 780); }
  public static win(): void { this.playTone(523, 0.28, 'triangle', 0.13, 1046); }
}
