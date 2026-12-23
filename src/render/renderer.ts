import { CHARACTERS } from '../data/characters';
import { THEME } from '../data/theme';
import type { EnemyEntity, ItemEntity, PlayerEntity, ProjectileEntity } from '../data/types';
import type { LuckyThreeEngine } from '../logic/engine';

type TimeOfDay = 'day' | 'dusk' | 'night';

export class ProceduralRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly bgCache = new Map<TimeOfDay, HTMLCanvasElement>();
  private readonly width = THEME.worldWidth;
  private readonly height = THEME.worldHeight;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.prebuildBackground('day');
    this.prebuildBackground('dusk');
    this.prebuildBackground('night');
  }

  private prebuildBackground(timeOfDay: TimeOfDay): void {
    const off = document.createElement('canvas');
    off.width = this.width;
    off.height = this.height;
    const c = off.getContext('2d');
    if (!c) return;
    const pal = THEME.palettes[timeOfDay];

    // Sky gradient
    const sky = c.createLinearGradient(0, 0, 0, THEME.groundY);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(1, pal.skyBottom);
    c.fillStyle = sky;
    c.fillRect(0, 0, this.width, THEME.groundY);

    // Sun / Moon glow
    const sunX = timeOfDay === 'dusk' ? 860 : 210;
    const sunY = timeOfDay === 'dusk' ? 185 : 118;
    const glow = c.createRadialGradient(sunX, sunY, 18, sunX, sunY, 118);
    glow.addColorStop(0, pal.sunGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(sunX, sunY, 118, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = pal.sun;
    c.beginPath();
    c.arc(sunX, sunY, timeOfDay === 'night' ? 30 : 38, 0, Math.PI * 2);
    c.fill();

    // Soft clouds using Bézier curves
    c.fillStyle = pal.cloud;
    const cloudCoords = [
      [140, 120, 1.0],
      [480, 92, 1.2],
      [840, 130, 0.9],
      [1010, 84, 0.75],
    ];
    for (const [cx, cy, s] of cloudCoords) {
      c.save();
      c.translate(cx, cy);
      c.scale(s, s);
      c.beginPath();
      c.moveTo(-48, 12);
      c.bezierCurveTo(-55, -18, -22, -28, -4, -14);
      c.bezierCurveTo(10, -34, 42, -24, 44, -2);
      c.bezierCurveTo(64, -2, 66, 18, 46, 18);
      c.lineTo(-42, 18);
      c.closePath();
      c.fill();
      c.restore();
    }

    // Far residential skyline
    c.fillStyle = pal.farBuilding;
    const farBlocks = [
      [0, 290, 120],
      [130, 250, 110],
      [260, 310, 95],
      [380, 230, 140],
      [540, 270, 125],
      [690, 220, 150],
      [860, 265, 115],
      [990, 240, 130],
    ];
    for (const [bx, by, bw] of farBlocks) {
      c.fillRect(bx, by, bw, THEME.groundY - by);
    }

    // Mid residential buildings with lit windows
    const midBlocks = [
      [40, 330, 150],
      [240, 355, 175],
      [475, 315, 165],
      [710, 340, 160],
      [920, 325, 165],
    ];
    for (const [bx, by, bw] of midBlocks) {
      c.fillStyle = pal.midBuilding;
      c.fillRect(bx, by, bw, THEME.groundY - by);
      // Roof trim
      c.fillStyle = 'rgba(0,0,0,0.16)';
      c.fillRect(bx - 4, by, bw + 8, 8);
      // Windows
      const cols = Math.floor((bw - 24) / 28);
      const rows = Math.floor((THEME.groundY - by - 36) / 34);
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const lit = ((bx + r * 17 + col * 13) % 5) < 2;
          c.fillStyle = lit ? pal.windowLit : pal.windowDark;
          c.fillRect(bx + 16 + col * 28, by + 22 + r * 34, 16, 20);
        }
      }
    }

    // Courtyard trees
    const trees = [90, 310, 610, 860, 1055];
    for (const tx of trees) {
      c.fillStyle = pal.trunk;
      c.fillRect(tx - 8, THEME.groundY - 76, 16, 76);
      c.fillStyle = pal.treeDark;
      c.beginPath();
      c.arc(tx, THEME.groundY - 94, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = pal.treeFoliage;
      c.beginPath();
      c.arc(tx - 6, THEME.groundY - 102, 26, 0, Math.PI * 2);
      c.arc(tx + 12, THEME.groundY - 90, 22, 0, Math.PI * 2);
      c.fill();
    }

    // Ground lawn trim
    c.fillStyle = pal.groundTop;
    c.fillRect(0, THEME.groundY - 14, this.width, 18);
    c.fillStyle = pal.groundTrim;
    c.fillRect(0, THEME.groundY - 2, this.width, 6);

    // Community streetlights (warm light cones in dusk/night)
    if (timeOfDay !== 'day') {
      const lamps = [200, 440, 720, 960];
      for (const lx of lamps) {
        c.fillStyle = '#334155';
        c.fillRect(lx - 3, THEME.groundY - 118, 6, 118);
        c.fillRect(lx - 12, THEME.groundY - 122, 24, 6);
        const cone = c.createRadialGradient(lx, THEME.groundY - 116, 4, lx, THEME.groundY - 30, 110);
        cone.addColorStop(0, timeOfDay === 'night' ? 'rgba(254, 240, 138, 0.34)' : 'rgba(255, 200, 120, 0.22)');
        cone.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = cone;
        c.beginPath();
        c.arc(lx, THEME.groundY - 64, 110, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fef08a';
        c.beginPath();
        c.arc(lx, THEME.groundY - 115, 6, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Pavement
    c.fillStyle = pal.pavement;
    c.fillRect(0, THEME.groundY + 4, this.width, this.height - THEME.groundY - 4);
    c.strokeStyle = pal.pavementLine;
    c.lineWidth = 2;
    for (let x = 0; x < this.width; x += 64) {
      c.beginPath();
      c.moveTo(x, THEME.groundY + 4);
      c.lineTo(x - 18, this.height);
      c.stroke();
    }

    // Community entrance archway sign (elevated above combat text lane)
    c.save();
    const archX = this.width / 2;
    const archTopY = THEME.groundY - 228;
    c.fillStyle = timeOfDay === 'night' ? '#334155' : '#9a3412';
    c.fillRect(archX - 108, archTopY + 18, 12, THEME.groundY - archTopY - 30);
    c.fillRect(archX + 96, archTopY + 18, 12, THEME.groundY - archTopY - 30);
    c.fillStyle = '#b45309';
    c.beginPath();
    c.roundRect(archX - 122, archTopY - 6, 244, 14, 6);
    c.fill();
    c.fillStyle = '#fef3c7';
    c.strokeStyle = '#92400e';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(archX - 96, archTopY + 6, 192, 36, 9);
    c.fill();
    c.stroke();
    c.fillStyle = '#ef4444';
    c.beginPath();
    c.arc(archX - 110, archTopY + 16, 7, 0, Math.PI * 2);
    c.arc(archX + 110, archTopY + 16, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#78350f';
    c.font = 'bold 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('幸福里 · 吉祥社区', archX, archTopY + 24);
    c.restore();

    this.bgCache.set(timeOfDay, off);
  }

  render(engine: LuckyThreeEngine): void {
    const ctx = this.ctx;
    ctx.save();

    // Screen shake
    if (engine.screenShake > 0.2) {
      const mag = engine.screenShake;
      const sx = (Math.random() - 0.5) * mag * 2;
      const sy = (Math.random() - 0.5) * mag * 2;
      ctx.translate(sx, sy);
    }

    // Draw cached background
    const tod = engine.currentStage.timeOfDay;
    const bg = this.bgCache.get(tod) ?? this.bgCache.get('day');
    if (bg) ctx.drawImage(bg, 0, 0);

    // Subtle ground shadows & entities
    for (const item of engine.items) {
      this.drawItem(item);
    }

    for (const enemy of engine.enemies) {
      this.drawEnemy(enemy);
    }

    this.drawPlayer(engine.player);

    for (const proj of engine.projectiles) {
      this.drawProjectile(proj);
    }

    // Particles
    for (const pt of engine.particles) {
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'rect') {
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating combat numbers
    for (const ft of engine.floatingTexts) {
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${ft.size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // HUD & Phase banners (unshaken)
    this.drawHud(engine);
  }

  private drawPlayer(p: PlayerEntity): void {
    const ctx = this.ctx;
    const cfg = CHARACTERS[p.charIdx] ?? CHARACTERS[0];
    const cx = p.x + p.w / 2;
    const bottomY = p.y + p.h;

    // Ground shadow
    ctx.save();
    const shadowScale = Math.max(0.45, 1 - (THEME.groundY - bottomY) / 260);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, THEME.groundY + 2, p.w * 0.58 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dash afterimage trail for punchy skill feedback
    if (p.dashTimer > 0) {
      for (let g = 1; g <= 2; g++) {
        ctx.save();
        ctx.globalAlpha = 0.28 / g;
        ctx.fillStyle = cfg.accentColor;
        ctx.beginPath();
        ctx.roundRect(p.x - p.facing * g * 20, p.y + 8, p.w, p.h - 10, 12);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(cx, bottomY);
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }
    ctx.scale(p.squashX * p.facing, p.squashY);

    const bob = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(p.animTime * 16) * 3 : 0;

    // Shield aura
    if (p.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -p.h / 2 + bob, p.w * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : cfg.color;
    ctx.beginPath();
    ctx.roundRect(-p.w / 2, -p.h + 18 + bob, p.w, p.h - 22, 10);
    ctx.fill();

    // Accent vest / apron
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : cfg.accentColor;
    if (cfg.id === 'baoan') {
      ctx.fillRect(-p.w / 2 + 6, -p.h + 28 + bob, p.w - 12, 14);
    } else if (cfg.id === 'baojie') {
      ctx.fillRect(-p.w / 2 + 8, -p.h + 26 + bob, p.w - 16, 26);
    } else {
      ctx.beginPath();
      ctx.roundRect(-p.w / 2 + 7, -p.h + 24 + bob, p.w - 14, 28, 6);
      ctx.fill();
    }

    // Head
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -p.h + 10 + bob, 14, 0, Math.PI * 2);
    ctx.fill();

    // Hat / Hair silhouette
    if (cfg.id === 'baoan') {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-15, -p.h - 4 + bob, 30, 8);
      ctx.fillRect(-8, -p.h + 2 + bob, 24, 4);
    } else if (cfg.id === 'baojie') {
      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.arc(0, -p.h + 4 + bob, 14, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(-6, -p.h + 2 + bob, 9, 0, Math.PI * 2);
      ctx.arc(6, -p.h + 2 + bob, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(5, -p.h + 9 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Weapon prop
    const swing = p.attackAnim > 0 ? Math.sin((p.attackAnim / 0.2) * Math.PI) * 1.15 : 0;
    ctx.save();
    ctx.translate(12, -p.h * 0.45 + bob);
    ctx.rotate(-0.4 + swing);
    if (cfg.id === 'baoan') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, -4, 30, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(22, -4, 8, 8);
    } else if (cfg.id === 'baojie') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-2, -3, 30, 6);
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(29, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, -4, 28, 8);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(28, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  private drawEnemy(e: EnemyEntity): void {
    const ctx = this.ctx;
    const cx = e.x + e.w / 2;
    const bottomY = e.y + e.h;

    // Ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, THEME.groundY + 2, e.w * 0.55, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.scale(e.squashX * e.facing, e.squashY);

    const flash = e.hitFlash > 0;
    const fill = flash ? '#ffffff' : e.color;
    const accent = flash ? '#ffffff' : e.accentColor;

    // Telegraph ring before ranged/boss attack
    if (e.telegraphTimer > 0) {
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -e.h / 2, e.w * 0.72 + Math.sin(e.telegraphTimer * 30) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (e.shape === 'scooter') {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-24, -34, 48, 24, 8);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(10, -32, 12, 10);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-14, -7, 8, 0, Math.PI * 2);
      ctx.arc(14, -7, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.shape === 'sludge') {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, -18, 21, Math.PI, 0);
      ctx.lineTo(22, 0);
      ctx.lineTo(-22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-7, -22, 5, 0, Math.PI * 2);
      ctx.arc(9, -15, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.shape === 'speaker') {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-20, -54, 40, 54, 6);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -36, 11, 0, Math.PI * 2);
      ctx.arc(0, -15, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.shape === 'box') {
      ctx.fillStyle = fill;
      ctx.fillRect(-23, -46, 46, 46);
      ctx.fillStyle = accent;
      ctx.fillRect(-23, -28, 46, 8);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(5, -38, 6, 6);
      ctx.fillRect(-9, -38, 6, 6);
    } else {
      // Boss mecha
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-44, -104, 88, 92, 14);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-34, -84, 68, 16);
      ctx.fillStyle = e.phase === 2 ? '#ef4444' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(16, -76, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-34, -12, 24, 14);
      ctx.fillRect(10, -12, 24, 14);
    }

    ctx.restore();

    // Mini HP bar for non-boss damaged enemies
    if (!e.isBoss && e.hp < e.maxHp) {
      const bw = Math.max(36, e.w);
      const ratio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(cx - bw / 2, e.y - 12, bw, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - bw / 2 + 1, e.y - 11, (bw - 2) * ratio, 4);
    }
  }

  private drawProjectile(proj: ProjectileEntity): void {
    const ctx = this.ctx;
    ctx.save();
    if (proj.kind === 'bubble') {
      const g = ctx.createRadialGradient(proj.x - 4, proj.y - 4, 2, proj.x, proj.y, proj.r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.55, 'rgba(125,211,252,0.75)');
      g.addColorStop(1, 'rgba(14,165,233,0.4)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (proj.kind === 'slash') {
      ctx.globalAlpha = Math.max(0, proj.life / proj.maxLife);
      ctx.strokeStyle = proj.color;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const dir = proj.vx >= 0 ? 1 : -1;
      ctx.arc(proj.x, proj.y, proj.r, dir > 0 ? -1.0 : Math.PI - 1.0, dir > 0 ? 1.0 : Math.PI + 1.0);
      ctx.stroke();
    } else if (proj.kind === 'wave') {
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.r, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawItem(item: ItemEntity): void {
    const ctx = this.ctx;
    const by = item.y + Math.sin(item.bobPhase) * 4;
    ctx.save();
    // Pulsing pickup glow ring
    const glowR = item.r + 5 + Math.sin(item.bobPhase * 2) * 2.5;
    ctx.strokeStyle = item.accentColor;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(item.x, by, glowR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = item.color;
    ctx.strokeStyle = item.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(item.x, by, item.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label =
      item.kind === 'heal' ? '包' : item.kind === 'speed' ? '咖' : item.kind === 'shield' ? '盾' : '福';
    ctx.fillText(label, item.x, by + 1);
    ctx.restore();
  }

  private drawHud(engine: LuckyThreeEngine): void {
    if (engine.phase === 'TITLE') return;
    const ctx = this.ctx;
    const p = engine.player;

    // Top-left HP & XP panel
    ctx.save();
    ctx.fillStyle = THEME.ui.panelBg;
    ctx.strokeStyle = THEME.ui.panelBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(18, 16, 290, 92, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${p.name} · Lv.${p.level}`, 34, 40);

    // HP bar
    const hpRatio = Math.max(0, p.hp / Math.max(1, p.maxHp));
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(34, 50, 256, 16, 6);
    ctx.fill();
    ctx.fillStyle = hpRatio > 0.35 ? '#22c55e' : '#ef4444';
    ctx.beginPath();
    ctx.roundRect(34, 50, 256 * hpRatio, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${Math.round(p.hp)}/${Math.round(p.maxHp)}  盾 ${Math.round(p.shield)}`, 162, 62);

    // XP bar
    const xpRatio = Math.max(0, Math.min(1, p.xp / Math.max(1, p.xpToNext)));
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(34, 74, 256, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(34, 74, 256 * xpRatio, 10, 4);
    ctx.fill();

    // Skill cooldown badge
    ctx.textAlign = 'left';
    ctx.fillStyle = p.skillCd <= 0 ? '#fde047' : '#94a3b8';
    ctx.font = 'bold 12px "PingFang SC", "Microsoft YaHei", sans-serif';
    const cdText = p.skillCd <= 0 ? 'K / Shift 技能就绪!' : `技能冷却 ${p.skillCd.toFixed(1)}s`;
    ctx.fillText(cdText, 34, 98);
    if (p.speedBoostTimer > 0) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`冰美式 ${p.speedBoostTimer.toFixed(1)}s`, 290, 98);
    }
    ctx.restore();

    // Acquired upgrade badges row
    const upgradeEntries = Object.entries(p.upgradeLevels).filter(([, lv]) => lv > 0);
    if (upgradeEntries.length > 0) {
      ctx.save();
      let bx = 18;
      for (const [id, lv] of upgradeEntries) {
        const cfg = engine.registries.upgrades.get(id);
        if (!cfg) continue;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, 114, 46, 24, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${cfg.icon}${lv}`, bx + 23, 126);
        bx += 52;
      }
      ctx.restore();
    }

    // Top-right Wave & Score panel
    ctx.save();
    ctx.fillStyle = THEME.ui.panelBg;
    ctx.strokeStyle = THEME.ui.panelBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.width - 268, 16, 250, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 24px monospace';
    ctx.fillText(`${engine.score}`, this.width - 34, 46);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`第 ${engine.wave} 波 · ${engine.currentStage.title}`, this.width - 34, 72);
    ctx.restore();

    // Combo indicator
    if (engine.combo >= 2) {
      ctx.save();
      ctx.textAlign = 'right';
      ctx.font = '900 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      const comboText = `${engine.combo} 连击!`;
      ctx.strokeText(comboText, this.width - 34, 124);
      ctx.fillText(comboText, this.width - 34, 124);
      ctx.restore();
    }

    // Boss HP Bar
    const boss = engine.bossEntity;
    if (boss) {
      ctx.save();
      const bw = 460;
      const bx = (this.width - bw) / 2;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, 18, bw, 36, 10);
      ctx.fill();
      ctx.stroke();
      const ratio = Math.max(0, boss.hp / boss.maxHp);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(bx + 8, 28, (bw - 16) * ratio, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BOSS · ${boss.name} (${Math.round(boss.hp)}/${boss.maxHp})`, this.width / 2, 41);
      ctx.restore();
    }

    // Wave announcement banner
    if (engine.bannerTimer > 0 && engine.bannerText) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, engine.bannerTimer * 1.4);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(this.width / 2 - 210, 128, 420, 44, 12);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(engine.bannerText, this.width / 2, 150);
      ctx.restore();
    }
  }
}
