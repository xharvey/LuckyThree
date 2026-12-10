// Pure-Code Procedural Canvas 2D Renderer
window.Game = window.Game || {};

window.Game.Renderer = (function () {
  function drawBackground(ctx, level, camX, time) {
    const W = 1120;
    const H = 640;

    // Sky / backdrop gradient by theme
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (level.theme === 'gate') {
      grad.addColorStop(0, '#1e3a5f');
      grad.addColorStop(0.65, '#3b6e8c');
      grad.addColorStop(1, '#1e293b');
    } else if (level.theme === 'garage') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#1e293b');
    } else if (level.theme === 'rooftop') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.6, '#334155');
      grad.addColorStop(1, '#1e293b');
    } else if (level.theme === 'penthouse') {
      grad.addColorStop(0, '#2e1065');
      grad.addColorStop(0.7, '#4c1d95');
      grad.addColorStop(1, '#1e1b4b');
    } else {
      grad.addColorStop(0, '#450a0a');
      grad.addColorStop(0.6, '#7f1d1d');
      grad.addColorStop(1, '#1c1917');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Parallax buildings / pillars
    ctx.save();
    if (level.theme === 'garage') {
      // Concrete pillars & ceiling pipes
      ctx.fillStyle = '#0b1220';
      for (let i = 0; i < 14; i++) {
        const px = ((i * 260 - camX * 0.5) % (W + 300)) - 100;
        ctx.fillRect(px, 0, 44, H);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(px + 6, 360, 32, 10);
        ctx.fillStyle = '#0b1220';
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 36, W, 14);
    } else if (level.theme === 'penthouse') {
      // Chandeliers & luxury wallpaper stripes
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 70 - camX * 0.3) % (W + 100));
        ctx.fillRect(sx, 0, 26, H);
      }
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 340 - camX * 0.6) % (W + 360)) - 60;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, 48);
        ctx.stroke();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, 62, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx, 56, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Residential buildings & clouds
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 280 - camX * 0.2 + time * 12) % (W + 320)) - 120;
        const cy = 70 + (i % 3) * 42;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.arc(cx + 24, cy - 8, 32, 0, Math.PI * 2);
        ctx.arc(cx + 52, cy, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // Apartment blocks
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 220 - camX * 0.35) % (W + 280)) - 120;
        const bh = 180 + (i % 4) * 55;
        const by = H - 80 - bh;
        ctx.fillStyle = level.theme === 'boss' ? '#292524' : '#162238';
        ctx.fillRect(bx, by, 140, bh);
        // Lit windows
        ctx.fillStyle = level.theme === 'boss' ? 'rgba(239,68,68,0.35)' : 'rgba(253, 224, 71, 0.38)';
        for (let wy = by + 20; wy < H - 110; wy += 32) {
          for (let wx = bx + 18; wx < bx + 115; wx += 30) {
            if ((wx + wy + i) % 3 !== 0) {
              ctx.fillRect(wx, wy, 14, 18);
            }
          }
        }
      }
    }

    // Rain / wind streaks for Rooftop
    if (level.theme === 'rooftop') {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 65; i++) {
        const rx = ((i * 37 - time * 320) % W + W) % W;
        const ry = ((i * 53 + time * 580) % H);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 14, ry + 26);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawPlatforms(ctx, level) {
    for (const p of level.platforms) {
      if (p.type === 'oneway') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(p.x, p.y, p.w, 6);
        // Dashed underside
        ctx.fillStyle = '#cbd5e1';
        for (let sx = p.x + 8; sx < p.x + p.w - 12; sx += 22) {
          ctx.fillRect(sx, p.y + 10, 12, 4);
        }
      } else {
        ctx.fillStyle = level.theme === 'penthouse' ? '#312e81' : '#334155';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        // Top grass/tile trim
        ctx.fillStyle =
          level.theme === 'gate'
            ? '#22c55e'
            : level.theme === 'penthouse'
              ? '#fbbf24'
              : level.theme === 'boss'
                ? '#ef4444'
                : '#64748b';
        ctx.fillRect(p.x, p.y, p.w, 8);
        // Subtle brick lines
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let bx = p.x + 20; bx < p.x + p.w; bx += 48) {
          ctx.fillRect(bx, p.y + 14, 2, Math.min(20, p.h - 14));
        }
      }
    }
  }

  function drawObjects(ctx, state, time) {
    const level = state.level;

    // Hints
    ctx.save();
    ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    for (const h of level.hints) {
      const tw = ctx.measureText(h.text).width + 20;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      roundRect(ctx, h.x - tw / 2, h.y - 16, tw, 26, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillText(h.text, h.x, h.y + 2);
    }
    ctx.restore();

    // Spills (oil, sludge, banana)
    for (const sp of state.spills) {
      if (sp.cleaned) continue;
      if (sp.kind === 'banana') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.fillRect(sp.x, sp.y, sp.w, 10);
        for (let bx = sp.x + 15; bx < sp.x + sp.w - 10; bx += 36) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(bx, sp.y + 2, 8, Math.PI, 0);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = sp.kind === 'oil' ? '#0f172a' : '#84cc16';
        roundRect(ctx, sp.x, sp.y, sp.w, 11, 5);
        ctx.fill();
        ctx.fillStyle = sp.kind === 'oil' ? 'rgba(56,189,248,0.28)' : 'rgba(217,249,157,0.45)';
        ctx.beginPath();
        ctx.ellipse(sp.x + sp.w * 0.35, sp.y + 4, 16, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Pressure Plates
    for (const pl of state.plates) {
      ctx.fillStyle = pl.pressed ? '#22c55e' : '#f59e0b';
      const ph = pl.pressed ? 5 : 10;
      ctx.fillRect(pl.x, pl.y + (10 - ph), pl.w, ph);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pl.heavyOnly ? '重压' : '机关', pl.x + pl.w / 2, pl.y - 4);
    }

    // Security Terminals
    for (const tm of state.terminals) {
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, tm.x - 16, tm.y, 32, 48, 5);
      ctx.fill();
      ctx.fillStyle = tm.activated ? '#22c55e' : '#38bdf8';
      ctx.fillRect(tm.x - 10, tm.y + 8, 20, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tm.activated ? '已解锁' : tm.label, tm.x, tm.y - 6);
    }

    // Gates
    for (const g of state.gates) {
      if (g.open) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(g.x, g.y, g.w, 12);
        continue;
      }
      ctx.fillStyle = g.color;
      roundRect(ctx, g.x, g.y, g.w, g.h, 4);
      ctx.fill();
      if (g.cracked) {
        // Wooden crack lines
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(g.x + 4, g.y + 20);
        ctx.lineTo(g.x + g.w - 6, g.y + 55);
        ctx.lineTo(g.x + 8, g.y + 95);
        ctx.lineTo(g.x + g.w - 4, g.y + 130);
        ctx.stroke();
      } else {
        // Laser bars
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let ly = g.y + 12; ly < g.y + g.h - 10; ly += 22) {
          ctx.fillRect(g.x + 4, ly, g.w - 8, 4);
        }
      }
    }

    // Exit Elevator
    const ex = level.exit;
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, ex.x, ex.y, ex.w, ex.h, 8);
    ctx.fill();
    const allReady = state.players.every(
      (p) => !p.ko && p.x + p.w > ex.x - 10 && p.x < ex.x + ex.w + 10 && p.y + p.h > ex.y
    );
    ctx.fillStyle = allReady ? '#22c55e' : '#0ea5e9';
    roundRect(ctx, ex.x + 8, ex.y + 14, ex.w - 16, ex.h - 14, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('安全出口', ex.x + ex.w / 2, ex.y - 8);
    const insideCount = state.players.filter(
      (p) => !p.ko && p.x + p.w > ex.x - 10 && p.x < ex.x + ex.w + 10 && p.y + p.h > ex.y
    ).length;
    ctx.fillText(`${insideCount}/3`, ex.x + ex.w / 2, ex.y + 48);

    // Stars
    for (const st of state.stars) {
      if (st.collected) continue;
      const bob = Math.sin(time * 4 + st.x) * 5;
      drawStar(ctx, st.x, st.y + bob, 5, 14, 6, '#fde047', '#f59e0b');
    }

    // NPCs (Dog, Cat, Baby)
    for (const n of state.npcs) {
      const bob = n.calmed ? 0 : Math.abs(Math.sin(time * 9)) * 4;
      ctx.save();
      ctx.translate(n.x, n.y - bob);
      // Body
      ctx.fillStyle = n.kind === 'dog' ? '#d97706' : n.kind === 'cat' ? '#fb923c' : '#fbcfe8';
      roundRect(ctx, -14, 10, 28, 24, 8);
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(0, 6, 12, 0, Math.PI * 2);
      ctx.fill();
      // Status icon
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = n.calmed ? '#22c55e' : '#ef4444';
      ctx.fillText(n.calmed ? '💚' : '💢', 0, -14);
      ctx.restore();
    }

    // Bouncy Cushions (Baomu)
    for (const c of state.cushions) {
      const squash = c.bounceAnim > 0 ? 0.65 : 1;
      ctx.save();
      ctx.translate(c.x + c.w / 2, c.y + c.h);
      ctx.scale(1 + (1 - squash) * 0.3, squash);
      ctx.fillStyle = '#fb7185';
      roundRect(ctx, -c.w / 2, -c.h, c.w, c.h, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe4e6';
      ctx.fillRect(-c.w / 2 + 6, -c.h + 4, c.w - 12, 4);
      ctx.restore();
    }

    // Soap Bubbles (Baojie)
    for (const b of state.bubbles) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.28)';
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Shine
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-b.r * 0.35, -b.r * 0.35, b.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEnemies(ctx, state, time) {
    for (const e of state.enemies) {
      if (e.dead) continue;
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2);

      if (e.hitFlash > 0) {
        ctx.filter = 'brightness(2)';
      }

      if (e.kind === 'boss') {
        // Evil Property Manager Trash-Mecha
        ctx.fillStyle = '#44403c';
        roundRect(ctx, -42, -46, 84, 86, 12);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Cockpit glass
        ctx.fillStyle = '#fca5a5';
        roundRect(ctx, -24, -34, 48, 26, 6);
        ctx.fill();
        // Evil eyes
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(-14, -24, 10, 6);
        ctx.fillRect(4, -24, 10, 6);
        // Trash label
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('黑心物业', 0, 12);
      } else if (e.kind === 'drone') {
        const hover = Math.sin(time * 6 + e.x) * 4;
        ctx.translate(0, hover);
        ctx.fillStyle = '#334155';
        roundRect(ctx, -18, -12, 36, 22, 8);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -1, 6, 0, Math.PI * 2);
        ctx.fill();
        // Rotor
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-22, -17, 44, 3);
      } else if (e.kind === 'slime') {
        ctx.fillStyle = '#84cc16';
        ctx.beginPath();
        ctx.arc(0, 4, 18, Math.PI, 0);
        ctx.lineTo(18, 20);
        ctx.lineTo(-18, 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-8, 2, 5, 5);
        ctx.fillRect(4, 2, 5, 5);
      } else {
        // Thief
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, -15, -20, 30, 40, 8);
        ctx.fill();
        // Stripe shirt
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-12, -2, 24, 5);
        ctx.fillRect(-12, 8, 24, 5);
        // Mask
        ctx.fillStyle = '#020617';
        ctx.fillRect(-13, -15, 26, 9);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-8, -12, 5, 4);
        ctx.fillRect(3, -12, 5, 4);
      }

      // Bubbled wrap
      if (e.bubbledTimer > 0) {
        ctx.strokeStyle = '#67e8f9';
        ctx.fillStyle = 'rgba(45, 212, 191, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(e.w, e.h) * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Stun stars
      if (e.stunTimer > 0) {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💫眩晕', 0, -e.h / 2 - 10);
      }

      ctx.restore();
    }
  }

  function drawPlayers(ctx, state, time) {
    state.players.forEach((p, idx) => {
      const isActive = idx === state.activeIdx;
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h);

      if (p.invuln > 0 && Math.floor(time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Active glow ring
      if (isActive && !p.ko) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.scale(p.facing * p.squashX, p.squashY);

      if (p.ko) {
        ctx.rotate(Math.PI / 2);
        ctx.translate(-16, -12);
      }

      const walkBob = Math.abs(p.vx) > 20 && p.onGround ? Math.sin(p.animTime * 16) * 3 : 0;
      ctx.translate(0, walkBob);

      // Legs
      const legSwing = Math.abs(p.vx) > 20 ? Math.sin(p.animTime * 16) * 6 : 0;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-9 + legSwing, -14, 7, 14);
      ctx.fillRect(2 - legSwing, -14, 7, 14);

      // Torso
      ctx.fillStyle = p.color;
      roundRect(ctx, -13, -34, 26, 22, 6);
      ctx.fill();

      // Head
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -40, 11, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(3, -43, 3, 4);

      // Character-specific hats & props
      if (p.key === 'baoan') {
        // Security peaked cap
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-12, -52, 24, 8);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(2, -46, 13, 3);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-2, -50, 5, 4);

        // Shield
        const shieldX = p.actionTimer > 0 ? 18 : 11;
        ctx.fillStyle = '#0ea5e9';
        roundRect(ctx, shieldX, -34, 9, 24, 3);
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.key === 'baojie') {
        // Headscarf
        ctx.fillStyle = '#14b8a6';
        ctx.beginPath();
        ctx.arc(0, -44, 11, Math.PI, 0);
        ctx.fill();
        // Mop
        ctx.save();
        if (p.actionTimer > 0) {
          ctx.rotate(Math.sin(p.actionTimer * 30) * 1.1);
        }
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(8, -32);
        ctx.lineTo(20, -4);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        roundRect(ctx, 14, -6, 14, 7, 3);
        ctx.fill();
        ctx.restore();
      } else {
        // Baomu bun & apron
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.arc(-10, -44, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe4e6';
        roundRect(ctx, -9, -30, 18, 16, 4);
        ctx.fill();
        // Glide umbrella
        if (p.gliding) {
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(0, -56, 26, Math.PI, 0);
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -56);
          ctx.lineTo(0, -34);
          ctx.stroke();
        }
      }

      ctx.restore();

      // Active pointer & speech bubble
      if (isActive && !p.ko) {
        const py = p.y - 16 + Math.sin(time * 6) * 3;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(p.x + p.w / 2, py + 8);
        ctx.lineTo(p.x + p.w / 2 - 6, py);
        ctx.lineTo(p.x + p.w / 2 + 6, py);
        ctx.closePath();
        ctx.fill();
      }

      if (p.speechTimer > 0 && p.speech) {
        ctx.save();
        ctx.font = 'bold 12px "PingFang SC", sans-serif';
        const sw = ctx.measureText(p.speech).width + 14;
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, p.x + p.w / 2 - sw / 2, p.y - 42, sw, 22, 8);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText(p.speech, p.x + p.w / 2, p.y - 27);
        ctx.restore();
      }
    });
  }

  function drawProjectilesAndFX(ctx, state) {
    // Projectiles
    for (const pr of state.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      if (pr.kind === 'dumpling') {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(0, 0, 9, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('❤️', 0, -10);
      } else {
        ctx.fillStyle = pr.fromPlayer ? '#38bdf8' : '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, pr.r || 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating texts
    ctx.save();
    ctx.font = 'bold 14px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of state.floatTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  function drawDarknessMask(ctx, state, camX) {
    if (!state.level.dark) return;
    const baoan = state.players[0];
    ctx.save();
    // Use offscreen-style composite via radial gradients over screen
    const maskCanvas = drawDarknessMask._buf || (drawDarknessMask._buf = document.createElement('canvas'));
    maskCanvas.width = 1120;
    maskCanvas.height = 640;
    const mctx = maskCanvas.getContext('2d');
    mctx.clearRect(0, 0, 1120, 640);
    mctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    mctx.fillRect(0, 0, 1120, 640);

    mctx.globalCompositeOperation = 'destination-out';

    // Small ambient glow around each player
    for (const p of state.players) {
      const sx = p.x + p.w / 2 - camX;
      const sy = p.y + p.h / 2;
      const r = p === baoan && baoan.flashlightOn ? 140 : 65;
      const g = mctx.createRadialGradient(sx, sy, 10, sx, sy, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(sx, sy, r, 0, Math.PI * 2);
      mctx.fill();
    }

    // Bao'an flashlight cone
    if (!baoan.ko && baoan.flashlightOn) {
      const fx = baoan.x + baoan.w / 2 - camX;
      const fy = baoan.y + 20;
      const len = 340;
      const g = mctx.createRadialGradient(fx, fy, 10, fx + baoan.facing * 160, fy, len);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(fx, fy);
      mctx.arc(fx, fy, len, baoan.facing > 0 ? -0.45 : Math.PI - 0.45, baoan.facing > 0 ? 0.45 : Math.PI + 0.45);
      mctx.closePath();
      mctx.fill();
    }

    // Exit glow
    const ex = state.level.exit;
    const eg = mctx.createRadialGradient(ex.x + ex.w / 2 - camX, ex.y + 45, 10, ex.x + ex.w / 2 - camX, ex.y + 45, 120);
    eg.addColorStop(0, 'rgba(0,0,0,0.95)');
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = eg;
    mctx.beginPath();
    mctx.arc(ex.x + ex.w / 2 - camX, ex.y + 45, 120, 0, Math.PI * 2);
    mctx.fill();

    mctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(maskCanvas, 0, 0);
    ctx.restore();
  }

  function drawBossBar(ctx, state) {
    const boss = state.enemies.find((e) => e.kind === 'boss' && !e.dead);
    if (!boss) return;
    const bw = 420;
    const bx = (1120 - bw) / 2;
    const by = 18;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, bx - 6, by - 6, bw + 12, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#334155';
    roundRect(ctx, bx, by + 10, bw, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    roundRect(ctx, bx, by + 10, bw * Math.max(0, boss.hp / boss.maxHp), 12, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`黑心物业机甲 HP: ${boss.hp} / ${boss.maxHp}`, 560, by + 6);
  }

  function render(ctx, state) {
    const time = state.time;
    const camX = state.camX;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    drawBackground(ctx, state.level, camX, time);

    ctx.save();
    ctx.translate(-camX, 0);
    drawPlatforms(ctx, state.level);
    drawObjects(ctx, state, time);
    drawEnemies(ctx, state, time);
    drawPlayers(ctx, state, time);
    drawProjectilesAndFX(ctx, state);
    ctx.restore();

    drawDarknessMask(ctx, state, camX);
    drawBossBar(ctx, state);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, spikes, outerR, innerR, fill, stroke) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  return { render };
})();
