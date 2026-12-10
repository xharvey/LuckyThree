// Core Game Engine: Physics, Collisions, Skills, AI & State Machine
window.Game = window.Game || {};

window.Game.Engine = (function () {
  const GRAVITY = 1400;
  const VIEW_W = 1120;
  const VIEW_H = 640;

  let canvas, ctx;
  let state = null;
  let keys = {};
  let justPressed = {};
  let rafId = null;
  let lastTs = 0;
  let callbacks = {};

  function init(canvasEl, cbs) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    callbacks = cbs || {};

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
        e.preventDefault();
      }
      if (!keys[code]) {
        justPressed[code] = true;
      }
      keys[code] = true;
      handleGlobalHotkeys(code);
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });
  }

  function handleGlobalHotkeys(code) {
    if (!state || state.status !== 'playing') return;
    if (code === 'Digit1') switchChar(0);
    else if (code === 'Digit2') switchChar(1);
    else if (code === 'Digit3') switchChar(2);
    else if (code === 'Tab') {
      let next = (state.activeIdx + 1) % 3;
      if (state.players[next].ko) next = (next + 1) % 3;
      switchChar(next);
    } else if (code === 'KeyF') {
      toggleFollow();
    } else if (code === 'KeyR') {
      startLevel(state.level.id);
    }
  }

  function toggleFollow() {
    if (!state) return;
    state.followMode = !state.followMode;
    if (callbacks.onFollowChange) callbacks.onFollowChange(state.followMode);
    addFloatText(
      state.players[state.activeIdx].x + 18,
      state.players[state.activeIdx].y - 14,
      state.followMode ? '队友: 跟随' : '队友: 原地待命',
      '#2dd4bf'
    );
  }

  function switchChar(idx) {
    if (!state || state.players[idx].ko) return;
    if (state.activeIdx !== idx) {
      state.activeIdx = idx;
      window.Game.Audio.sfx.switchChar();
      updateHud();
    }
  }

  function startLevel(levelId) {
    const levelDef = window.Game.LEVELS.find((l) => l.id === levelId) || window.Game.LEVELS[0];
    const { CHAR_DEFS, createPlayer, createEnemy } = window.Game.Entities;

    state = {
      level: levelDef,
      status: 'playing',
      time: 0,
      score: 0,
      activeIdx: 0,
      followMode: true,
      camX: 0,
      shake: 0,
      players: CHAR_DEFS.map((d, i) => createPlayer(d, levelDef.spawns[i])),
      gates: levelDef.gates.map((g) => ({ ...g })),
      plates: levelDef.plates.map((p) => ({ ...p, pressed: false })),
      terminals: levelDef.terminals.map((t) => ({ ...t, activated: false })),
      spills: levelDef.spills.map((s) => ({ ...s, cleaned: false })),
      npcs: levelDef.npcs.map((n) => ({ ...n })),
      stars: levelDef.stars.map((s) => ({ ...s, collected: false })),
      enemies: levelDef.enemies.map((e) => createEnemy(e)),
      cushions: [],
      bubbles: [],
      projectiles: [],
      particles: [],
      floatTexts: []
    };

    window.Game.Audio.ensureCtx();
    window.Game.Audio.startBgm();
    if (callbacks.onFollowChange) callbacks.onFollowChange(state.followMode);
    updateHud();

    if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function loop(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000);
    lastTs = ts;

    if (state && state.status === 'playing') {
      update(dt);
    }
    if (state) {
      window.Game.Renderer.render(ctx, state);
    }
    justPressed = {};
    rafId = requestAnimationFrame(loop);
  }

  function update(dt) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

    updatePlayers(dt);
    updatePlatesAndGates();
    updateBubbles(dt);
    updateCushions(dt);
    updateProjectiles(dt);
    updateEnemies(dt);
    updateParticlesAndText(dt);
    updateCamera(dt);
    checkWinLose();
    updateHud();
  }

  function updatePlayers(dt) {
    const active = state.players[state.activeIdx];

    state.players.forEach((p, idx) => {
      if (p.invuln > 0) p.invuln -= dt;
      if (p.slipTimer > 0) p.slipTimer -= dt;
      if (p.actionTimer > 0) p.actionTimer -= dt;
      if (p.actionCd > 0) p.actionCd -= dt;
      if (p.specialCd > 0) p.specialCd -= dt;
      if (p.speechTimer > 0) p.speechTimer -= dt;

      p.squashX += (1 - p.squashX) * Math.min(1, dt * 12);
      p.squashY += (1 - p.squashY) * Math.min(1, dt * 12);

      if (p.ko) {
        p.vx *= 0.85;
        applyPhysics(p, dt);
        return;
      }

      let moveDir = 0;
      let wantJump = false;
      let holdJump = false;

      if (idx === state.activeIdx) {
        if (keys['KeyA'] || keys['ArrowLeft']) moveDir -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveDir += 1;
        wantJump = justPressed['KeyW'] || justPressed['ArrowUp'] || justPressed['Space'];
        holdJump = keys['KeyW'] || keys['ArrowUp'] || keys['Space'];

        if (justPressed['KeyJ'] || justPressed['KeyZ']) triggerPrimary(p);
        if (justPressed['KeyK'] || justPressed['KeyX']) triggerSpecial(p);
      } else if (state.followMode && !active.ko) {
        // AI Follow active player
        const targetX = active.x - active.facing * (45 + idx * 24);
        const dx = targetX - p.x;
        if (Math.abs(dx) > 26) {
          moveDir = dx > 0 ? 1 : -1;
        }
        if (p.onGround && active.y < p.y - 52 && Math.abs(active.x - p.x) < 220) {
          wantJump = true;
        }
        holdJump = p.canGlide && p.vy > 40 && active.y < p.y + 30;
      }

      if (moveDir !== 0) {
        p.facing = moveDir;
        const speedMul = p.slipTimer > 0 ? 1.35 : 1;
        p.vx = moveDir * p.speed * speedMul;
        p.animTime += dt;
      } else {
        p.vx *= p.slipTimer > 0 ? 0.94 : 0.72;
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }

      // Wind effect (Level 3)
      if (!p.onGround && state.level.wind) {
        p.vx += state.level.wind * dt * 2.2;
      }

      // Jump & Double Jump
      if (wantJump && p.jumpsLeft > 0) {
        p.vy = p.jumpVel;
        p.onGround = false;
        p.jumpsLeft--;
        p.squashX = 0.82;
        p.squashY = 1.2;
        if (p.jumpsLeft === 0 && p.maxJumps > 1) {
          window.Game.Audio.sfx.doubleJump();
          spawnParticles(p.x + p.w / 2, p.y + p.h, '#2dd4bf', 8);
        } else {
          window.Game.Audio.sfx.jump();
        }
      }

      // Baomu Umbrella Glide
      p.gliding = p.canGlide && !p.onGround && holdJump && p.vy > 0;

      applyPhysics(p, dt);

      if (p.gliding && p.vy > 115) {
        p.vy = 115;
      }

      // Pit fallback
      if (p.y > VIEW_H + 40) {
        damagePlayer(p, 1);
        p.x = Math.max(40, active.ko ? state.level.spawns[idx].x : active.x);
        p.y = Math.max(80, active.ko ? 300 : active.y - 60);
        p.vy = 0;
      }

      // Terminals (Bao'an)
      if (p.key === 'baoan') {
        for (const tm of state.terminals) {
          if (!tm.activated && Math.abs(p.x + p.w / 2 - tm.x) < 34 && Math.abs(p.y + p.h - (tm.y + 48)) < 48) {
            tm.activated = true;
            window.Game.Audio.sfx.unlock();
            say(p, '门禁已刷卡！');
            addFloatText(tm.x, tm.y - 14, '🔓 门禁解锁!', '#38bdf8');
            state.score += 100;
          }
        }
      }

      // Spills hazard
      for (const sp of state.spills) {
        if (sp.cleaned) continue;
        if (p.x + p.w > sp.x + 6 && p.x < sp.x + sp.w - 6 && Math.abs(p.y + p.h - sp.y) < 16) {
          if (sp.kind === 'sludge' && p.invuln <= 0) {
            damagePlayer(p, 1);
            p.vy = -260;
          } else if (p.slipTimer <= 0) {
            p.slipTimer = 0.45;
            addFloatText(p.x + p.w / 2, p.y - 10, '好滑！', '#facc15');
          }
        }
      }

      // Collect Stars
      for (const st of state.stars) {
        if (!st.collected && Math.hypot(p.x + p.w / 2 - st.x, p.y + p.h / 2 - st.y) < 32) {
          st.collected = true;
          state.score += 150;
          window.Game.Audio.sfx.star();
          spawnParticles(st.x, st.y, '#fde047', 12);
          addFloatText(st.x, st.y - 12, '⭐ +150', '#fde047');
        }
      }
    });
  }

  function applyPhysics(ent, dt) {
    ent.vy += GRAVITY * dt;
    if (ent.vy > 860) ent.vy = 860;

    // Horizontal
    ent.x += ent.vx * dt;
    if (ent.x < 0) ent.x = 0;
    if (ent.x + ent.w > state.level.worldWidth) ent.x = state.level.worldWidth - ent.w;

    for (const sol of getSolidRects()) {
      if (rectsOverlap(ent, sol)) {
        if (ent.vx > 0) ent.x = sol.x - ent.w;
        else if (ent.vx < 0) ent.x = sol.x + sol.w;
        ent.vx = 0;
      }
    }

    // Vertical
    const prevBottom = ent.y + ent.h;
    ent.y += ent.vy * dt;
    const wasGround = ent.onGround;
    ent.onGround = false;

    for (const p of state.level.platforms) {
      if (p.type === 'oneway') {
        if (ent.vy >= 0 && prevBottom <= p.y + 8 && rectsOverlap(ent, p)) {
          ent.y = p.y - ent.h;
          ent.vy = 0;
          ent.onGround = true;
        }
      } else {
        if (rectsOverlap(ent, p)) {
          if (ent.vy >= 0) {
            ent.y = p.y - ent.h;
            ent.vy = 0;
            ent.onGround = true;
          } else if (ent.vy < 0) {
            ent.y = p.y + p.h;
            ent.vy = 0;
          }
        }
      }
    }

    for (const g of state.gates) {
      if (g.open) continue;
      if (rectsOverlap(ent, g)) {
        if (ent.vy >= 0) {
          ent.y = g.y - ent.h;
          ent.vy = 0;
          ent.onGround = true;
        } else {
          ent.y = g.y + g.h;
          ent.vy = 0;
        }
      }
    }

    if (ent.onGround) {
      if (!wasGround) {
        ent.squashX = 1.18;
        ent.squashY = 0.84;
      }
      ent.jumpsLeft = ent.maxJumps || 1;
    }
  }

  function getSolidRects() {
    const list = state.level.platforms.filter((p) => p.type !== 'oneway');
    for (const g of state.gates) {
      if (!g.open) list.push(g);
    }
    return list;
  }

  // =========================================================================
  // CHARACTER SKILLS
  // =========================================================================
  function triggerPrimary(p) {
    if (p.actionCd > 0) return;
    p.actionTimer = 0.28;
    p.actionCd = 0.36;

    if (p.key === 'baoan') {
      window.Game.Audio.sfx.shieldHit();
      say(p, '吃我一盾！');
      const hitBox = {
        x: p.facing > 0 ? p.x + p.w - 4 : p.x - 54,
        y: p.y - 4,
        w: 58,
        h: p.h + 8
      };
      // Break cracked gates
      for (const g of state.gates) {
        if (!g.open && g.cracked && rectsOverlap(hitBox, g)) {
          g.open = true;
          state.shake = 10;
          state.score += 100;
          window.Game.Audio.sfx.breakWall();
          spawnParticles(g.x + g.w / 2, g.y + g.h / 2, '#d97706', 18);
          addFloatText(g.x, g.y, '💥 破门！', '#fbbf24');
        }
      }
      // Hit enemies
      for (const e of state.enemies) {
        if (!e.dead && rectsOverlap(hitBox, e)) {
          damageEnemy(e, 1, p.facing * 260);
        }
      }
      // Reflect enemy projectiles!
      for (const pr of state.projectiles) {
        if (!pr.fromPlayer && Math.hypot(pr.x - (hitBox.x + hitBox.w / 2), pr.y - (hitBox.y + hitBox.h / 2)) < 46) {
          pr.fromPlayer = true;
          pr.vx = -pr.vx * 1.5;
          pr.vy = -40;
          state.score += 60;
          addFloatText(pr.x, pr.y - 12, '🛡️ 盾反！', '#38bdf8');
        }
      }
    } else if (p.key === 'baojie') {
      window.Game.Audio.sfx.mop();
      say(p, '清扫干净！');
      const mopBox = { x: p.x - 28, y: p.y, w: p.w + 56, h: p.h + 14 };
      // Clean spills
      for (const sp of state.spills) {
        if (!sp.cleaned && rectsOverlap(mopBox, { x: sp.x, y: sp.y - 10, w: sp.w, h: 24 })) {
          sp.cleaned = true;
          state.score += 80;
          spawnParticles(sp.x + sp.w / 2, sp.y, '#2dd4bf', 14);
          addFloatText(sp.x + sp.w / 2, sp.y - 14, '✨ 清理 +80', '#2dd4bf');
        }
      }
      // Sweep enemies & projectiles
      for (const e of state.enemies) {
        if (!e.dead && rectsOverlap(mopBox, e)) {
          damageEnemy(e, 1, p.facing * 220);
        }
      }
      state.projectiles = state.projectiles.filter(
        (pr) => pr.fromPlayer || Math.hypot(pr.x - (p.x + p.w / 2), pr.y - (p.y + p.h / 2)) > 52
      );
    } else if (p.key === 'baomu') {
      window.Game.Audio.sfx.heal();
      say(p, '吃口热乎的！');
      // Throw warm dumpling
      state.projectiles.push({
        kind: 'dumpling',
        fromPlayer: true,
        x: p.x + p.w / 2 + p.facing * 18,
        y: p.y + 18,
        vx: p.facing * 320,
        vy: -130,
        r: 10,
        life: 1.5
      });
      // Calm nearby NPCs
      for (const n of state.npcs) {
        if (!n.calmed && Math.hypot(p.x + p.w / 2 - n.x, p.y + p.h / 2 - n.y) < 95) {
          n.calmed = true;
          state.score += 120;
          spawnParticles(n.x, n.y, '#22c55e', 14);
          addFloatText(n.x, n.y - 22, n.msg, '#22c55e');
        }
      }
    }
  }

  function triggerSpecial(p) {
    if (p.specialCd > 0) return;

    if (p.key === 'baoan') {
      p.specialCd = 1.6;
      if (state.level.dark) p.flashlightOn = !p.flashlightOn || true;
      window.Game.Audio.sfx.whistle();
      say(p, '站住别动！');
      spawnParticles(p.x + p.w / 2, p.y + 14, '#fde047', 16);
      for (const e of state.enemies) {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 230) {
          e.stunTimer = 2.4;
          addFloatText(e.x + e.w / 2, e.y - 10, '⚡ 震慑！', '#fde047');
        }
      }
    } else if (p.key === 'baojie') {
      p.specialCd = 0.65;
      window.Game.Audio.sfx.bubble();
      say(p, '泡泡发射！');
      state.bubbles.push({
        x: p.x + p.w / 2 + p.facing * 20,
        y: p.y + 20,
        vx: p.facing * 250,
        vy: -20,
        r: 22,
        life: 5.5
      });
    } else if (p.key === 'baomu') {
      p.specialCd = 0.85;
      window.Game.Audio.sfx.bounce();
      say(p, '垫好弹簧垫！');
      if (state.cushions.length >= 2) state.cushions.shift();
      state.cushions.push({
        x: Math.max(10, Math.min(state.level.worldWidth - 64, p.x + p.facing * 38)),
        y: p.y + p.h - 16,
        w: 54,
        h: 16,
        bounceAnim: 0
      });
    }
  }

  function updatePlatesAndGates() {
    for (const pl of state.plates) {
      pl.pressed = state.players.some(
        (p) =>
          !p.ko &&
          (!pl.heavyOnly || p.heavy) &&
          p.x + p.w > pl.x &&
          p.x < pl.x + pl.w &&
          Math.abs(p.y + p.h - pl.y) < 18
      );
    }
    for (const g of state.gates) {
      if (g.cracked) continue;
      if (g.requiresPlate) {
        const pl = state.plates.find((x) => x.id === g.requiresPlate);
        g.open = !!(pl && pl.pressed);
      } else if (g.requiresTerminal) {
        const tm = state.terminals.find((x) => x.id === g.requiresTerminal);
        g.open = !!(tm && tm.activated);
      }
    }
  }

  function updateBubbles(dt) {
    for (let i = state.bubbles.length - 1; i >= 0; i--) {
      const b = state.bubbles[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.96;
      b.vy = Math.sin(state.time * 4 + i) * 14;

      // Trap enemy
      for (const e of state.enemies) {
        if (!e.dead && e.kind !== 'boss' && e.bubbledTimer <= 0) {
          if (Math.hypot(b.x - (e.x + e.w / 2), b.y - (e.y + e.h / 2)) < b.r + 18) {
            e.bubbledTimer = 4.0;
            window.Game.Audio.sfx.pop();
            addFloatText(e.x + e.w / 2, e.y - 10, '🫧 困住啦！', '#67e8f9');
            b.life = 0;
            break;
          }
        }
      }

      // Player bounce on bubble
      for (const p of state.players) {
        if (!p.ko && p.vy > 0 && Math.hypot(p.x + p.w / 2 - b.x, p.y + p.h - (b.y - b.r * 0.4)) < b.r + 14) {
          p.vy = -590;
          p.jumpsLeft = p.maxJumps;
          window.Game.Audio.sfx.bounce();
          b.life = 0;
        }
      }

      if (b.life <= 0) state.bubbles.splice(i, 1);
    }
  }

  function updateCushions(dt) {
    for (const c of state.cushions) {
      if (c.bounceAnim > 0) c.bounceAnim -= dt;
      for (const p of state.players) {
        if (!p.ko && p.vy >= 0 && rectsOverlap(p, { x: c.x, y: c.y - 6, w: c.w, h: c.h + 10 })) {
          p.vy = -830;
          p.onGround = false;
          p.squashX = 0.78;
          p.squashY = 1.26;
          c.bounceAnim = 0.2;
          window.Game.Audio.sfx.bounce();
        }
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.life -= dt;
      if (pr.kind === 'dumpling') {
        pr.vy += 450 * dt;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.kind === 'dumpling') {
        // Heal teammates
        for (const p of state.players) {
          if (Math.hypot(pr.x - (p.x + p.w / 2), pr.y - (p.y + p.h / 2)) < 26) {
            if (p.ko || p.hp < p.maxHp) {
              p.ko = false;
              p.hp = Math.min(p.maxHp, p.hp + 1);
              window.Game.Audio.sfx.heal();
              addFloatText(p.x + p.w / 2, p.y - 12, '🥟 +1 HP', '#22c55e');
              pr.life = 0;
              break;
            }
          }
        }
        // Calm NPCs
        for (const n of state.npcs) {
          if (!n.calmed && Math.hypot(pr.x - n.x, pr.y - n.y) < 30) {
            n.calmed = true;
            state.score += 120;
            addFloatText(n.x, n.y - 20, n.msg, '#22c55e');
            pr.life = 0;
          }
        }
      } else if (pr.fromPlayer) {
        // Reflected shot hits enemies!
        for (const e of state.enemies) {
          if (!e.dead && rectsOverlap({ x: pr.x - 8, y: pr.y - 8, w: 16, h: 16 }, e)) {
            damageEnemy(e, 2, Math.sign(pr.vx) * 200);
            pr.life = 0;
            break;
          }
        }
      } else {
        // Enemy shot hits players
        for (const p of state.players) {
          if (!p.ko && p.invuln <= 0 && rectsOverlap({ x: pr.x - 6, y: pr.y - 6, w: 12, h: 12 }, p)) {
            damagePlayer(p, 1);
            pr.life = 0;
            break;
          }
        }
      }

      if (pr.life <= 0) state.projectiles.splice(i, 1);
    }
  }

  function updateEnemies(dt) {
    const active = state.players[state.activeIdx];
    for (const e of state.enemies) {
      if (e.dead) continue;
      e.animTime += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      if (e.bubbledTimer > 0) {
        e.bubbledTimer -= dt;
        e.y += Math.sin(state.time * 4) * 16 * dt;
        // Player can bounce on bubbled enemy!
        for (const p of state.players) {
          if (!p.ko && p.vy > 0 && rectsOverlap(p, e)) {
            p.vy = -560;
            window.Game.Audio.sfx.bounce();
          }
        }
        continue;
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }

      if (e.kind === 'boss') {
        // Boss patrol & attacks
        e.x += e.vx * dt;
        if (e.x < 700) {
          e.x = 700;
          e.vx = Math.abs(e.vx);
        } else if (e.x > 1180) {
          e.x = 1180;
          e.vx = -Math.abs(e.vx);
        }
        e.attackCd -= dt;
        if (e.attackCd <= 0) {
          e.attackCd = e.hp < e.maxHp * 0.5 ? 1.25 : 1.9;
          const dir = active.x < e.x ? -1 : 1;
          state.projectiles.push({
            kind: 'laser',
            fromPlayer: false,
            x: e.x + e.w / 2,
            y: e.y + 38,
            vx: dir * 300,
            vy: 0,
            r: 9,
            life: 3.5
          });
          // Periodically drop sludge
          if (Math.random() < 0.38 && state.spills.filter((s) => !s.cleaned).length < 4) {
            state.spills.push({ x: e.x - 20, y: 552, w: 110, kind: 'sludge', cleaned: false });
          }
        }
      } else {
        e.x += e.vx * dt;
        if (e.x < e.spawnX - e.patrolW / 2) {
          e.x = e.spawnX - e.patrolW / 2;
          e.vx = Math.abs(e.vx);
        } else if (e.x > e.spawnX + e.patrolW / 2) {
          e.x = e.spawnX + e.patrolW / 2;
          e.vx = -Math.abs(e.vx);
        }

        if (e.kind === 'drone') {
          e.attackCd -= dt;
          if (e.attackCd <= 0 && Math.abs(active.x - e.x) < 420) {
            e.attackCd = 2.4;
            const dir = active.x < e.x ? -1 : 1;
            state.projectiles.push({
              kind: 'laser',
              fromPlayer: false,
              x: e.x + e.w / 2,
              y: e.y + e.h / 2,
              vx: dir * 260,
              vy: 0,
              r: 6,
              life: 2.5
            });
          }
        }
      }

      // Contact damage
      for (const p of state.players) {
        if (!p.ko && p.invuln <= 0 && rectsOverlap(p, e)) {
          damagePlayer(p, 1);
          p.vy = -280;
          p.vx = (p.x < e.x ? -1 : 1) * 220;
        }
      }
    }
  }

  function damageEnemy(e, dmg, knockX) {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    if (e.kind !== 'boss') e.x += (knockX || 0) * 0.08;
    state.shake = Math.max(state.shake, 6);
    spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#f97316', 10);

    if (e.hp <= 0) {
      e.dead = true;
      state.score += e.kind === 'boss' ? 1000 : 120;
      window.Game.Audio.sfx.breakWall();
      spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#ef4444', 24);
      addFloatText(e.x + e.w / 2, e.y, e.kind === 'boss' ? '🏆 Boss 击破!' : '💥 击退!', '#fbbf24');
    }
  }

  function damagePlayer(p, dmg) {
    if (p.invuln > 0 || p.ko) return;
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = 1.1;
    state.shake = 8;
    window.Game.Audio.sfx.hurt();
    addFloatText(p.x + p.w / 2, p.y - 10, `-${dmg} ❤️`, '#ef4444');
    if (p.hp <= 0) {
      p.ko = true;
      say(p, '哎呀倒下了...');
      // Switch to another living teammate if active
      if (state.players[state.activeIdx] === p) {
        const alive = state.players.findIndex((pl) => !pl.ko);
        if (alive !== -1) state.activeIdx = alive;
      }
    }
  }

  function checkWinLose() {
    if (state.players.every((p) => p.ko)) {
      state.status = 'lost';
      window.Game.Audio.sfx.lose();
      if (callbacks.onLevelEnd) callbacks.onLevelEnd(false, buildSummary());
      return;
    }

    const ex = state.level.exit;
    const bossAlive = state.level.isBossLevel && state.enemies.some((e) => e.kind === 'boss' && !e.dead);
    if (bossAlive) return;

    const living = state.players.filter((p) => !p.ko);
    const allAtExit =
      living.length > 0 &&
      living.every((p) => p.x + p.w > ex.x - 14 && p.x < ex.x + ex.w + 14 && p.y + p.h > ex.y);

    if (allAtExit) {
      state.status = 'won';
      window.Game.Audio.sfx.win();
      if (callbacks.onLevelEnd) callbacks.onLevelEnd(true, buildSummary());
    }
  }

  function buildSummary() {
    const collectedStars = state.stars.filter((s) => s.collected).length;
    const totalStars = state.stars.length;
    const noKo = state.players.every((p) => !p.ko);
    const underPar = state.time <= state.level.parTime;
    let rating = 1;
    if (collectedStars >= Math.ceil(totalStars * 0.5) && noKo) rating = 2;
    if (collectedStars === totalStars && underPar && noKo) rating = 3;
    return {
      levelId: state.level.id,
      levelName: state.level.name,
      time: state.time,
      score: state.score + (noKo ? 300 : 0),
      collectedStars,
      totalStars,
      rating
    };
  }

  function updateCamera(dt) {
    const active = state.players[state.activeIdx];
    const targetCam = Math.max(0, Math.min(state.level.worldWidth - VIEW_W, active.x - VIEW_W * 0.42));
    state.camX += (targetCam - state.camX) * Math.min(1, dt * 7);
  }

  function updateParticlesAndText(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) state.floatTexts.splice(i, 1);
    }
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        size: 3 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75
      });
    }
  }

  function addFloatText(x, y, text, color) {
    state.floatTexts.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function say(p, text) {
    p.speech = text;
    p.speechTimer = 1.6;
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function updateHud() {
    if (callbacks.onHudUpdate && state) {
      callbacks.onHudUpdate(state);
    }
  }

  function setVirtualKey(code, isDown) {
    if (isDown) {
      if (!keys[code]) justPressed[code] = true;
      keys[code] = true;
    } else {
      keys[code] = false;
    }
  }

  return { init, startLevel, switchChar, toggleFollow, setVirtualKey };
})();
