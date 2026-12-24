import { ProceduralAudioSynth } from './audio/synth';
import { CHARACTERS } from './data/characters';
import type { GamePhase, GameSnapshot } from './data/types';
import { createEmptyInput, LuckyThreeEngine } from './logic/engine';
import { ProceduralRenderer } from './render/renderer';

declare global {
  interface Window {
    __GAME_DEBUG__?: {
      getState: () => GameSnapshot;
      step: (frames?: number) => GameSnapshot;
      setWave: (wave: number) => GameSnapshot;
      forceGameOver: () => void;
    };
  }
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const overlayTitle = document.getElementById('overlay-title') as HTMLElement;
const overlayPause = document.getElementById('overlay-pause') as HTMLElement;
const overlayLevelUp = document.getElementById('overlay-levelup') as HTMLElement;
const overlayGameOver = document.getElementById('overlay-gameover') as HTMLElement;
const upgradeList = document.getElementById('upgrade-list') as HTMLElement;
const resultScore = document.getElementById('result-score') as HTMLElement;
const resultWave = document.getElementById('result-wave') as HTMLElement;
const resultKills = document.getElementById('result-kills') as HTMLElement;
const resultBest = document.getElementById('result-best') as HTMLElement;
const charBar = document.getElementById('char-bar') as HTMLElement;
const stageWrap = document.querySelector('.stage-wrap') as HTMLElement;
const rotateOverlay = document.getElementById('rotate-overlay') as HTMLElement | null;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
const btnFullscreen = document.getElementById('btn-fullscreen') as HTMLButtonElement | null;

const engine = new LuckyThreeEngine();
const renderer = new ProceduralRenderer(canvas);
const audio = new ProceduralAudioSynth();
const input = createEmptyInput();

let lastPhase: GamePhase | null = null;
let lastFrameTs = performance.now();
let smoothFps = 60;

// Render character switcher pills
function buildCharBar(): void {
  charBar.innerHTML = '';
  CHARACTERS.forEach((c) => {
    const btn = document.createElement('button');
    btn.className = 'char-pill';
    btn.dataset.idx = String(c.idx);
    btn.innerHTML = `<span class="key-badge">${c.idx + 1}</span><span>${c.name}</span>`;
    btn.addEventListener('click', () => {
      audio.unlock();
      if (engine.phase === 'PLAYING') {
        engine.switchCharacter(c.idx);
        audio.playEvents(engine.consumeAudioEvents());
      }
    });
    charBar.appendChild(btn);
  });
}

function syncOverlays(): void {
  const phase = engine.phase;
  overlayTitle.classList.toggle('hidden', phase !== 'TITLE');
  overlayPause.classList.toggle('hidden', phase !== 'PAUSED');
  overlayLevelUp.classList.toggle('hidden', phase !== 'LEVEL_UP');
  overlayGameOver.classList.toggle('hidden', phase !== 'GAME_OVER');

  const isPlayingHud = phase === 'PLAYING' || phase === 'PAUSED' || phase === 'LEVEL_UP';
  charBar.classList.toggle('hidden', !isPlayingHud);
  stageWrap.classList.toggle('is-playing', phase === 'PLAYING');

  if (phase === 'LEVEL_UP' && lastPhase !== 'LEVEL_UP') {
    upgradeList.innerHTML = '';
    engine.pendingUpgrades.forEach((u, idx) => {
      const card = document.createElement('button');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-key">按 ${idx + 1} 选择</div>
        <div class="upgrade-icon">${u.icon}</div>
        <div class="upgrade-name">${u.name}</div>
        <div class="upgrade-desc">${u.desc}</div>
      `;
      card.addEventListener('click', () => {
        engine.applyUpgradeChoice(idx);
        audio.playEvents(engine.consumeAudioEvents());
      });
      upgradeList.appendChild(card);
    });
  }

  if (phase === 'GAME_OVER' && lastPhase !== 'GAME_OVER') {
    resultScore.textContent = String(engine.score);
    resultWave.textContent = String(engine.wave);
    resultKills.textContent = String(engine.kills);
    resultBest.textContent = String(engine.highScore);
  }

  // Highlight active character pill
  const pills = charBar.querySelectorAll<HTMLButtonElement>('.char-pill');
  pills.forEach((pill) => {
    pill.classList.toggle('active', Number(pill.dataset.idx) === engine.player.charIdx);
  });

  lastPhase = phase;
}

// Keyboard bindings
const keyDown = (e: KeyboardEvent) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }
  audio.unlock();

  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
  if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
    if (!input.jump) input.jumpJustPressed = true;
    input.jump = true;
  }
  if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter') {
    if (engine.phase === 'TITLE' || engine.phase === 'GAME_OVER') {
      engine.startGame();
      audio.startAmbient();
      audio.playEvents(engine.consumeAudioEvents());
      return;
    }
    input.attack = true;
  }
  if (e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    input.skillJustPressed = true;
    input.skill = true;
  }
  if (e.code === 'Digit1') {
    if (engine.phase === 'LEVEL_UP') input.upgradePick = 0;
    else input.switchIdx = 0;
  }
  if (e.code === 'Digit2') {
    if (engine.phase === 'LEVEL_UP') input.upgradePick = 1;
    else input.switchIdx = 1;
  }
  if (e.code === 'Digit3') {
    if (engine.phase === 'LEVEL_UP') input.upgradePick = 2;
    else input.switchIdx = 2;
  }
  if (e.code === 'Tab') input.switchCycle = true;
  if (e.code === 'KeyP' || e.code === 'Escape') input.pauseJustPressed = true;
  if (e.code === 'KeyR' && (engine.phase === 'PLAYING' || engine.phase === 'PAUSED' || engine.phase === 'GAME_OVER')) {
    engine.restartGame();
    audio.playEvents(engine.consumeAudioEvents());
  }
};

const keyUp = (e: KeyboardEvent) => {
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
  if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') input.jump = false;
  if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter') input.attack = false;
  if (e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    input.skill = false;
  }
};

window.addEventListener('keydown', keyDown);
window.addEventListener('keyup', keyUp);

// UI buttons
document.getElementById('btn-start')?.addEventListener('click', () => {
  audio.unlock();
  engine.startGame();
  audio.startAmbient();
  audio.playEvents(engine.consumeAudioEvents());
});

document.getElementById('btn-resume')?.addEventListener('click', () => {
  audio.unlock();
  engine.togglePause();
  audio.playEvents(engine.consumeAudioEvents());
});

document.getElementById('btn-restart-pause')?.addEventListener('click', () => {
  audio.unlock();
  engine.restartGame();
  audio.playEvents(engine.consumeAudioEvents());
});

document.getElementById('btn-restart-over')?.addEventListener('click', () => {
  audio.unlock();
  engine.restartGame();
  audio.playEvents(engine.consumeAudioEvents());
});

btnPause.addEventListener('click', () => {
  audio.unlock();
  engine.togglePause();
  audio.playEvents(engine.consumeAudioEvents());
});

btnMute.addEventListener('click', () => {
  const muted = audio.toggleMute();
  btnMute.textContent = muted ? '🔇 静音' : '🔊 音效';
});

async function enterLandscapeFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Fullscreen may be blocked by some mobile webviews (e.g. iOS Safari)
  }
  try {
    const orient = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
    if (orient?.lock) {
      await orient.lock('landscape');
    }
  } catch {
    // Orientation lock is only supported in fullscreen on compatible browsers
  }
}

btnFullscreen?.addEventListener('click', () => {
  audio.unlock();
  void enterLandscapeFullscreen();
});

document.getElementById('btn-rotate-fullscreen')?.addEventListener('click', () => {
  audio.unlock();
  rotateOverlay?.classList.add('dismissed');
  void enterLandscapeFullscreen();
});

document.getElementById('btn-rotate-dismiss')?.addEventListener('click', () => {
  audio.unlock();
  rotateOverlay?.classList.add('dismissed');
});

// Touch controls
document.querySelectorAll<HTMLButtonElement>('[data-touch]').forEach((btn) => {
  const action = btn.dataset.touch;
  const setState = (down: boolean) => {
    audio.unlock();
    btn.classList.toggle('pressed', down);
    if (action === 'left') input.left = down;
    if (action === 'right') input.right = down;
    if (action === 'jump') {
      if (down && !input.jump) input.jumpJustPressed = true;
      input.jump = down;
    }
    if (action === 'attack') input.attack = down;
    if (action === 'skill') {
      if (down) input.skillJustPressed = true;
      input.skill = down;
    }
  };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setState(true);
  });
  btn.addEventListener('pointerup', () => setState(false));
  btn.addEventListener('pointerleave', () => setState(false));
  btn.addEventListener('pointercancel', () => setState(false));
});

// Debug probe for automated verification
window.__GAME_DEBUG__ = {
  getState: () => engine.getSnapshot(),
  step: (frames = 1) => {
    for (let i = 0; i < frames; i++) {
      engine.stepFixed(1 / 60, input);
    }
    renderer.render(engine);
    syncOverlays();
    return engine.getSnapshot();
  },
  setWave: (wave: number) => {
    engine.wave = Math.max(1, Math.floor(wave));
    engine.waveTimer = 0;
    engine.bossSpawnedForWave = -1;
    engine.enemies = [];
    engine.stepFixed(1 / 60, input);
    renderer.render(engine);
    syncOverlays();
    return engine.getSnapshot();
  },
  forceGameOver: () => {
    engine.player.hp = 0;
    engine.stepFixed(1 / 60, input);
    renderer.render(engine);
    syncOverlays();
  },
};

function frameLoop(ts: number): void {
  const rawDt = Math.max(0.001, (ts - lastFrameTs) / 1000);
  lastFrameTs = ts;
  const instantFps = Math.min(144, 1 / rawDt);
  smoothFps = smoothFps * 0.9 + instantFps * 0.1;
  engine.pendingFps = smoothFps;

  engine.advanceTime(rawDt, input);
  audio.playEvents(engine.consumeAudioEvents());
  renderer.render(engine);
  syncOverlays();

  requestAnimationFrame(frameLoop);
}

buildCharBar();
syncOverlays();
renderer.render(engine);
requestAnimationFrame(frameLoop);
