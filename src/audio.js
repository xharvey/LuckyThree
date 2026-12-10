// Procedural Web Audio API sound effects & chiptune BGM
window.Game = window.Game || {};

window.Game.Audio = (function () {
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', vol = 0.14, slideTo = null) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playNoise(duration, vol = 0.12, highpass = 600) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const sampleRate = c.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = c.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  const sfx = {
    jump() {
      playTone(260, 0.14, 'square', 0.08, 540);
    },
    doubleJump() {
      playTone(380, 0.15, 'triangle', 0.12, 760);
    },
    bounce() {
      playTone(180, 0.22, 'sine', 0.18, 620);
    },
    switchChar() {
      playTone(520, 0.08, 'triangle', 0.1, 780);
    },
    shieldHit() {
      playTone(680, 0.12, 'square', 0.12, 240);
      playNoise(0.08, 0.08, 1200);
    },
    whistle() {
      playTone(2100, 0.12, 'sine', 0.09, 2500);
      setTimeout(() => playTone(2300, 0.18, 'sine', 0.09, 1900), 110);
    },
    mop() {
      playNoise(0.16, 0.11, 900);
      playTone(320, 0.12, 'triangle', 0.07, 460);
    },
    bubble() {
      playTone(440, 0.11, 'sine', 0.1, 880);
    },
    pop() {
      playTone(620, 0.07, 'sine', 0.12, 220);
    },
    heal() {
      playTone(523, 0.1, 'sine', 0.12);
      setTimeout(() => playTone(659, 0.1, 'sine', 0.12), 70);
      setTimeout(() => playTone(784, 0.18, 'sine', 0.12), 140);
    },
    star() {
      playTone(784, 0.09, 'triangle', 0.13);
      setTimeout(() => playTone(1046, 0.16, 'triangle', 0.13), 75);
    },
    hurt() {
      playTone(180, 0.18, 'sawtooth', 0.14, 70);
    },
    breakWall() {
      playNoise(0.24, 0.18, 200);
      playTone(140, 0.22, 'sawtooth', 0.14, 55);
    },
    unlock() {
      playTone(440, 0.09, 'square', 0.08);
      setTimeout(() => playTone(660, 0.14, 'square', 0.09), 80);
    },
    win() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => {
        setTimeout(() => playTone(n, 0.22, 'triangle', 0.14), idx * 100);
      });
    },
    lose() {
      const notes = [392, 349, 311, 261];
      notes.forEach((n, idx) => {
        setTimeout(() => playTone(n, 0.22, 'sawtooth', 0.1), idx * 120);
      });
    }
  };

  // Upbeat light background groove
  const bassLine = [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 174.6, 196.0];
  const leadLine = [523, 0, 659, 587, 523, 0, 784, 659, 587, 0, 698, 659, 587, 523, 494, 392];

  function startBgm() {
    if (bgmTimer) return;
    bgmTimer = setInterval(() => {
      if (muted || !ctx || ctx.state !== 'running') return;
      const b = bassLine[bgmStep % bassLine.length];
      const l = leadLine[bgmStep % leadLine.length];
      if (b) playTone(b, 0.16, 'triangle', 0.032);
      if (l) playTone(l, 0.11, 'sine', 0.024);
      bgmStep++;
    }, 220);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function setMuted(val) {
    muted = !!val;
  }

  function isMuted() {
    return muted;
  }

  return { sfx, startBgm, stopBgm, setMuted, isMuted, ensureCtx };
})();
