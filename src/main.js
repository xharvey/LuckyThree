// UI Controller & Progress Storage
window.Game = window.Game || {};

(function () {
  const STORAGE_KEY = 'lucky_three_progress_v1';
  let currentLevelId = 1;
  let progress = loadProgress();

  const canvas = document.getElementById('game-canvas');
  const hudBottom = document.getElementById('hud-bottom');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayLevels = document.getElementById('overlay-levels');
  const overlayResult = document.getElementById('overlay-result');
  const overlayHelp = document.getElementById('overlay-help');

  const btnTouchToggle = document.getElementById('btn-touch-toggle');
  const stageWrap = document.querySelector('.stage-wrap');
  const touchControls = document.getElementById('touch-controls');
  const rotateHint = document.getElementById('rotate-hint');
  let rotateDismissed = false;
  let touchEnabled = ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 960);

  const btnMute = document.getElementById('btn-mute');
  const btnFollow = document.getElementById('btn-follow');
  const btnRestart = document.getElementById('btn-restart');
  const btnLevels = document.getElementById('btn-levels');
  const btnHelp = document.getElementById('btn-help');

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { unlocked: 1, stars: {} };
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  function hideAllOverlays() {
    overlayTitle.classList.add('hidden');
    overlayLevels.classList.add('hidden');
    overlayResult.classList.add('hidden');
    overlayHelp.classList.add('hidden');
  }

  function launchLevel(id) {
    currentLevelId = id;
    hideAllOverlays();
    hudBottom.classList.remove('hidden');
    applyTouchMode();
    window.Game.Engine.startLevel(id);
  }

  function applyTouchMode() {
    const isPlaying = !hudBottom.classList.contains('hidden');
    touchControls.classList.toggle('hidden', !(touchEnabled && isPlaying));
    stageWrap.classList.toggle('touch-active', touchEnabled);
    btnTouchToggle.classList.toggle('active-on', touchEnabled);
    btnTouchToggle.textContent = touchEnabled ? '🎮 触控: 开' : '🎮 触控: 关';
  }

  function checkOrientation() {
    if (rotateDismissed) {
      rotateHint.classList.add('hidden');
      return;
    }
    const isPortraitMobile = window.innerHeight > window.innerWidth && window.innerWidth < 768;
    rotateHint.classList.toggle('hidden', !isPortraitMobile);
  }

  function renderLevelSelect() {
    const grid = document.getElementById('level-grid');
    grid.innerHTML = '';
    window.Game.LEVELS.forEach((lv) => {
      const card = document.createElement('div');
      card.className = 'level-card';
      const bestStars = progress.stars[lv.id] || 0;
      const starStr = bestStars > 0 ? '⭐'.repeat(bestStars) + '☆'.repeat(3 - bestStars) : '未通关';
      card.innerHTML = `
        <h3>${lv.name}</h3>
        <p>${lv.subtitle}</p>
        <div class="level-meta">
          <span>${starStr}</span>
          <span>进入 ➡️</span>
        </div>
      `;
      card.addEventListener('click', () => launchLevel(lv.id));
      grid.appendChild(card);
    });
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  window.Game.Engine.init(canvas, {
    onFollowChange(isFollowing) {
      btnFollow.textContent = isFollowing ? '🤝 跟随: 开' : '🛑 跟随: 关';
      btnFollow.classList.toggle('active-on', isFollowing);
    },
    onHudUpdate(state) {
      state.players.forEach((p, idx) => {
        const card = document.getElementById(`card-${idx}`);
        const hpEl = document.getElementById(`hp-${idx}`);
        card.classList.toggle('active', idx === state.activeIdx && !p.ko);
        card.classList.toggle('ko', p.ko);
        hpEl.textContent = p.ko ? '💫 倒地(需投喂)' : '❤️'.repeat(p.hp) + '🖤'.repeat(p.maxHp - p.hp);
      });

      document.getElementById('hud-level-name').textContent = state.level.name;
      document.getElementById('hud-timer').textContent = `⏱️ ${formatTime(state.time)}`;
      const collected = state.stars.filter((s) => s.collected).length;
      document.getElementById('hud-score').textContent = `⭐ ${collected}/${state.stars.length} | 🏆 ${state.score}`;

      const boss = state.enemies.find((e) => e.kind === 'boss' && !e.dead);
      document.getElementById('hud-objective').textContent = boss
        ? '🎯 目标: 击败黑心物业机甲并全员撤离'
        : '🎯 目标: 配合清理障碍并全员抵达安全出口';

      // Sync mobile skill button labels to active character
      const skillLabels = [
        { jIcon: '🛡️', jText: '盾击', kIcon: '🔦', kText: '强光', jump: '跳跃' },
        { jIcon: '🧹', jText: '拖把', kIcon: '🫧', kText: '泡泡', jump: '二段跳' },
        { jIcon: '🥟', jText: '投喂', kIcon: '🛋️', kText: '弹簧垫', jump: '跳/滑翔' }
      ][state.activeIdx];
      document.getElementById('tbtn-j-icon').textContent = skillLabels.jIcon;
      document.getElementById('tbtn-j-label').textContent = skillLabels.jText;
      document.getElementById('tbtn-k-icon').textContent = skillLabels.kIcon;
      document.getElementById('tbtn-k-label').textContent = skillLabels.kText;
      document.getElementById('tbtn-jump-label').textContent = skillLabels.jump;
    },
    onLevelEnd(won, summary) {
      if (won) {
        progress.unlocked = Math.max(progress.unlocked, Math.min(window.Game.LEVELS.length, summary.levelId + 1));
        progress.stars[summary.levelId] = Math.max(progress.stars[summary.levelId] || 0, summary.rating);
        saveProgress();
      }

      document.getElementById('result-badge').textContent = won ? '🎉 关卡完成！' : '💥 全员倒下';
      document.getElementById('result-title').textContent = won
        ? `${summary.levelName} 通关！`
        : `${summary.levelName} 挑战失败`;
      document.getElementById('result-stars').textContent = won
        ? '⭐'.repeat(summary.rating) + '☆'.repeat(3 - summary.rating)
        : '💔';
      document.getElementById('result-stats').innerHTML = `
        <div>⏱️ 用时<br><b>${formatTime(summary.time)}</b></div>
        <div>⭐ 收集<br><b>${summary.collectedStars}/${summary.totalStars}</b></div>
        <div>🏆 得分<br><b>${summary.score}</b></div>
      `;

      const nextBtn = document.getElementById('btn-next-level');
      const hasNext = won && summary.levelId < window.Game.LEVELS.length;
      nextBtn.style.display = hasNext ? 'inline-block' : 'none';
      overlayResult.classList.remove('hidden');
    }
  });

  // Character card clicks
  [0, 1, 2].forEach((idx) => {
    document.getElementById(`card-${idx}`).addEventListener('click', () => {
      window.Game.Engine.switchChar(idx);
    });
  });

  // Buttons
  document.getElementById('btn-start-game').addEventListener('click', () => launchLevel(1));
  document.getElementById('btn-open-levels').addEventListener('click', () => {
    renderLevelSelect();
    overlayLevels.classList.remove('hidden');
  });
  document.getElementById('btn-close-levels').addEventListener('click', () => {
    overlayLevels.classList.add('hidden');
  });
  btnLevels.addEventListener('click', () => {
    renderLevelSelect();
    overlayLevels.classList.remove('hidden');
  });
  btnRestart.addEventListener('click', () => launchLevel(currentLevelId));
  btnFollow.addEventListener('click', () => window.Game.Engine.toggleFollow());
  btnMute.addEventListener('click', () => {
    const next = !window.Game.Audio.isMuted();
    window.Game.Audio.setMuted(next);
    btnMute.textContent = next ? '🔇 音效: 关' : '🔊 音效: 开';
  });
  btnHelp.addEventListener('click', () => overlayHelp.classList.remove('hidden'));
  document.getElementById('btn-close-help').addEventListener('click', () => overlayHelp.classList.add('hidden'));
  document.getElementById('btn-next-level').addEventListener('click', () => launchLevel(currentLevelId + 1));
  document.getElementById('btn-retry-level').addEventListener('click', () => launchLevel(currentLevelId));
  document.getElementById('btn-result-levels').addEventListener('click', () => {
    renderLevelSelect();
    overlayResult.classList.add('hidden');
    overlayLevels.classList.remove('hidden');
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') btnMute.click();
    if (e.code === 'KeyH') overlayHelp.classList.toggle('hidden');
  });

  // Touch gamepad toggle & orientation listener
  btnTouchToggle.addEventListener('click', () => {
    touchEnabled = !touchEnabled;
    applyTouchMode();
  });
  document.getElementById('btn-dismiss-rotate').addEventListener('click', () => {
    rotateDismissed = true;
    rotateHint.classList.add('hidden');
  });
  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', checkOrientation);

  // Multi-touch virtual buttons (Pointer Events)
  const activePointers = new Map();
  document.querySelectorAll('.tbtn').forEach((btn) => {
    const key = btn.dataset.key;
    const press = (e) => {
      e.preventDefault();
      window.Game.Audio.ensureCtx();
      activePointers.set(e.pointerId, { btn, key });
      btn.classList.add('pressed');
      window.Game.Engine.setVirtualKey(key, true);
    };
    const release = (e) => {
      const entry = activePointers.get(e.pointerId);
      if (entry) {
        entry.btn.classList.remove('pressed');
        window.Game.Engine.setVirtualKey(entry.key, false);
        activePointers.delete(e.pointerId);
      } else {
        btn.classList.remove('pressed');
        window.Game.Engine.setVirtualKey(key, false);
      }
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  // Smooth thumb sliding between Left and Right on D-pad
  const dpad = document.getElementById('touch-dpad');
  const btnLeft = document.getElementById('tbtn-left');
  const btnRight = document.getElementById('tbtn-right');
  dpad.addEventListener('pointermove', (e) => {
    if (!activePointers.has(e.pointerId)) return;
    const rect = dpad.getBoundingClientRect();
    const mid = rect.left + rect.width / 2;
    const targetBtn = e.clientX < mid ? btnLeft : btnRight;
    const targetKey = targetBtn.dataset.key;
    const cur = activePointers.get(e.pointerId);
    if (cur.key !== targetKey) {
      cur.btn.classList.remove('pressed');
      window.Game.Engine.setVirtualKey(cur.key, false);
      targetBtn.classList.add('pressed');
      window.Game.Engine.setVirtualKey(targetKey, true);
      activePointers.set(e.pointerId, { btn: targetBtn, key: targetKey });
    }
  });

  applyTouchMode();
  checkOrientation();
})();
