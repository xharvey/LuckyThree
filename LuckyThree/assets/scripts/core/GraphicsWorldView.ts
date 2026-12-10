import { Color, Graphics, Label, Layers, Node, Sprite, SpriteFrame, Texture2D, UITransform, Vec3 } from 'cc';
import {
  BubbleState,
  CushionState,
  EnemyState,
  FloatTextState,
  LevelDef,
  PlayerState,
  ProjectileState,
  WeatherType,
} from '../types/GameTypes';

export interface ParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  colorHex: string;
  life: number;
  maxLife: number;
}

export class GraphicsWorldView {
  private worldRoot: Node;
  private skyNode: Node;
  private skySprite: Sprite;
  private skyTex: Texture2D | null = null;
  private lastSkyKey = '';
  private gfxNode: Node;
  private g: Graphics;
  private labelPool: { node: Node; label: Label }[] = [];
  private labelIdx = 0;

  constructor(worldRoot: Node) {
    this.worldRoot = worldRoot;

    this.skyNode = new Node('SkyGradient');
    this.skyNode.layer = Layers.Enum.UI_2D;
    this.skyNode.addComponent(UITransform).setContentSize(1800, 720);
    this.skySprite = this.skyNode.addComponent(Sprite);
    this.skySprite.sizeMode = Sprite.SizeMode.CUSTOM;
    this.worldRoot.addChild(this.skyNode);

    this.gfxNode = new Node('WorldGraphics');
    this.gfxNode.layer = Layers.Enum.UI_2D;
    this.gfxNode.addComponent(UITransform).setContentSize(1120, 640);
    this.g = this.gfxNode.addComponent(Graphics);
    this.worldRoot.addChild(this.gfxNode);
  }

  // Convert top-left game coords (x: 0..worldW, y: 0..640) to Cocos center coords
  private cx(x: number): number {
    return x - 560;
  }
  private cy(y: number): number {
    return 320 - y + 68;
  }

  private drawLabel(x: number, y: number, text: string, size: number, colorHex: string, width = 260): void {
    if (this.labelIdx >= this.labelPool.length) {
      const ln = new Node('WLabel');
      ln.layer = Layers.Enum.UI_2D;
      ln.addComponent(UITransform).setContentSize(width, 30);
      const lb = ln.addComponent(Label);
      lb.horizontalAlign = Label.HorizontalAlign.CENTER;
      lb.verticalAlign = Label.VerticalAlign.CENTER;
      this.worldRoot.addChild(ln);
      this.labelPool.push({ node: ln, label: lb });
    }
    const item = this.labelPool[this.labelIdx++];
    item.node.active = true;
    item.node.setPosition(new Vec3(this.cx(x), this.cy(y), 0));
    item.label.string = text;
    item.label.fontSize = size;
    item.label.lineHeight = size + 4;
    item.label.color = new Color().fromHEX(colorHex);
  }

  private fillRectTL(x: number, y: number, w: number, h: number, hex: string, alpha = 255): void {
    const c = new Color().fromHEX(hex);
    c.a = alpha;
    this.g.fillColor = c;
    this.g.rect(this.cx(x), this.cy(y + h), w, h);
    this.g.fill();
  }

  private fillRoundRectTL(x: number, y: number, w: number, h: number, r: number, hex: string, alpha = 255): void {
    const c = new Color().fromHEX(hex);
    c.a = alpha;
    this.g.fillColor = c;
    this.g.roundRect(this.cx(x), this.cy(y + h), w, h, r);
    this.g.fill();
  }

  private fillCircleTL(x: number, y: number, r: number, hex: string, alpha = 255): void {
    const c = new Color().fromHEX(hex);
    c.a = alpha;
    this.g.fillColor = c;
    this.g.circle(this.cx(x), this.cy(y), r);
    this.g.fill();
  }

  private strokeRoundRectTL(x: number, y: number, w: number, h: number, r: number, lineW: number, hex: string, alpha = 255): void {
    const c = new Color().fromHEX(hex);
    c.a = alpha;
    this.g.strokeColor = c;
    this.g.lineWidth = lineW;
    this.g.roundRect(this.cx(x), this.cy(y + h), w, h, r);
    this.g.stroke();
  }

  private drawStarTL(cx: number, cy: number, outerR: number, innerR: number, fillHex: string, strokeHex: string): void {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / 5;
    this.g.fillColor = new Color().fromHEX(fillHex);
    this.g.strokeColor = new Color().fromHEX(strokeHex);
    this.g.lineWidth = 2;
    this.g.moveTo(this.cx(cx), this.cy(cy - outerR));
    for (let i = 0; i < 5; i++) {
      this.g.lineTo(this.cx(cx + Math.cos(rot) * outerR), this.cy(cy + Math.sin(rot) * outerR));
      rot += step;
      this.g.lineTo(this.cx(cx + Math.cos(rot) * innerR), this.cy(cy + Math.sin(rot) * innerR));
      rot += step;
    }
    this.g.close();
    this.g.fill();
    this.g.stroke();
  }

  private lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): Color {
    return new Color(
      Math.round(c1[0] + (c2[0] - c1[0]) * t),
      Math.round(c1[1] + (c2[1] - c1[1]) * t),
      Math.round(c1[2] + (c2[2] - c1[2]) * t),
      255
    );
  }

  public render(
    level: LevelDef,
    players: PlayerState[],
    enemies: EnemyState[],
    cushions: CushionState[],
    bubbles: BubbleState[],
    projectiles: ProjectileState[],
    particles: ParticleState[],
    floatTexts: FloatTextState[],
    camX: number,
    time: number,
    activeIdx: number,
    weather: WeatherType = 'sunny'
  ): void {
    this.g.clear();
    this.labelIdx = 0;

    // Move worldRoot by -camX
    this.worldRoot.setPosition(-camX, 0, 0);

    this.drawBackground(level, camX, time, weather);
    this.drawPlatforms(level, weather);
    this.drawObjects(level, players, cushions, bubbles, time);
    this.drawEnemies(enemies, time);
    this.drawPlayers(players, activeIdx, time);
    this.drawProjectilesAndFX(projectiles, particles, floatTexts);
    this.drawWeatherFX(camX, time, weather, level.theme);
    this.drawDarknessMask(level, players, camX);
    this.drawBossBar(enemies, camX);

    // Bottom control deck backdrop so touch buttons sit on a dedicated dark strip below the ground
    this.fillRectTL(camX - 200, 588, 1600, 160, '#0B1120', 235);
    this.fillRectTL(camX - 200, 588, 1600, 2, '#334155', 220);

    // Hide unused labels
    for (let i = this.labelIdx; i < this.labelPool.length; i++) {
      this.labelPool[i].node.active = false;
    }
  }

  private strokeCircleTL(x: number, y: number, r: number, lineW: number, hex: string, alpha = 255): void {
    const c = new Color().fromHEX(hex);
    c.a = alpha;
    this.g.strokeColor = c;
    this.g.lineWidth = lineW;
    this.g.circle(this.cx(x), this.cy(y), r);
    this.g.stroke();
  }

  private drawBackground(level: LevelDef, camX: number, time: number, weather: WeatherType): void {
    const startX = camX - 200;
    const w = 1600;

    // Smooth 24-band sky gradient adjusted by theme & weather
    let stops: [[number, number, number], [number, number, number], [number, number, number]] =
      level.theme === 'gate' ? [[30, 58, 95], [59, 110, 140], [30, 41, 59]] :
      level.theme === 'garage' ? [[15, 23, 42], [22, 33, 52], [30, 41, 59]] :
      level.theme === 'rooftop' ? [[15, 23, 42], [51, 65, 85], [30, 41, 59]] :
      level.theme === 'penthouse' ? [[46, 16, 101], [76, 29, 149], [30, 27, 75]] :
      [[69, 10, 10], [127, 29, 29], [28, 25, 23]];

    if (level.theme !== 'garage' && level.theme !== 'penthouse') {
      if (weather === 'cloudy') {
        stops = [[30, 41, 59], [71, 85, 105], [30, 41, 59]];
      } else if (weather === 'rain') {
        stops = [[15, 23, 42], [38, 52, 72], [18, 26, 38]];
      } else if (weather === 'snow') {
        stops = [[24, 42, 74], [64, 92, 130], [35, 48, 72]];
      }
    }

    // Smooth GPU-interpolated 1x256 Texture2D sky gradient (zero horizontal banding)
    const skyKey = `${level.theme}_${weather}`;
    if (this.lastSkyKey !== skyKey) {
      this.lastSkyKey = skyKey;
      const H = 256;
      const data = new Uint8Array(H * 4);
      for (let i = 0; i < H; i++) {
        const t = i / (H - 1);
        const col = t < 0.65
          ? this.lerpColor(stops[0], stops[1], t / 0.65)
          : this.lerpColor(stops[1], stops[2], (t - 0.65) / 0.35);
        data[i * 4] = col.r;
        data[i * 4 + 1] = col.g;
        data[i * 4 + 2] = col.b;
        data[i * 4 + 3] = 255;
      }
      if (!this.skyTex) {
        this.skyTex = new Texture2D();
        this.skyTex.reset({ width: 1, height: H, format: Texture2D.PixelFormat.RGBA8888 });
        this.skyTex.setWrapMode(Texture2D.WrapMode.CLAMP_TO_EDGE, Texture2D.WrapMode.CLAMP_TO_EDGE);
        const sf = new SpriteFrame();
        sf.texture = this.skyTex;
        this.skySprite.spriteFrame = sf;
      }
      this.skyTex.uploadData(data);
    }
    this.skyNode.setPosition(this.cx(camX + 560), 20, 0);

    if (level.theme === 'garage') {
      for (let i = 0; i < 14; i++) {
        const px = camX + ((i * 260 - camX * 0.5) % 1400) - 100;
        this.fillRectTL(px, 136, 44, 504, '#0B1220');
        this.fillRectTL(px + 6, 360, 32, 10, '#FBBF24');
      }
      this.fillRectTL(startX, 136, w, 14, '#334155');
    } else if (level.theme === 'penthouse') {
      for (let i = 0; i < 6; i++) {
        const lx = camX + ((i * 340 - camX * 0.6) % 1400) - 60;
        this.fillRectTL(lx - 1, 136, 2, 42, '#FBBF24');
        this.fillCircleTL(lx, 188, 28, '#FDE047', 60);
        this.fillCircleTL(lx, 184, 11, '#FDE047', 255);
      }
    } else {
      // Glowing Sun on Sunny weather (safely below the 68px Top HUD Bar)
      if (weather === 'sunny') {
        const sx = camX + 560;
        const sy = 192;
        const pulse = Math.sin(time * 2.5) * 4;
        this.fillCircleTL(sx, sy, 52 + pulse, '#FDE047', 30);
        this.fillCircleTL(sx, sy, 34 + pulse * 0.5, '#FACC15', 70);
        this.fillCircleTL(sx, sy, 22, '#FEF08A', 240);
      }

      // Single continuous outer-contour cloud (positioned below Top HUD Bar)
      const cloudCount = weather === 'cloudy' ? 9 : weather === 'rain' ? 8 : 5;
      const cloudAlpha = weather === 'cloudy' ? 46 : weather === 'rain' ? 32 : 24;
      const cloudCol = new Color(255, 255, 255, cloudAlpha);
      const speed = weather === 'rain' ? 28 : 12;
      for (let i = 0; i < cloudCount; i++) {
        const cx = camX + (((i * 220 - camX * 0.2 + time * speed) % 1500) + 1500) % 1500 - 150;
        const cy = 172 + (i % 3) * 32;
        const x0 = this.cx(cx - 26);
        const y0 = this.cy(cy + 16);
        this.g.fillColor = cloudCol;
        this.g.moveTo(x0, y0);
        this.g.bezierCurveTo(x0 - 16, y0, x0 - 16, y0 + 28, x0 + 10, y0 + 26);
        this.g.bezierCurveTo(x0 + 16, y0 + 48, x0 + 54, y0 + 48, x0 + 62, y0 + 26);
        this.g.bezierCurveTo(x0 + 88, y0 + 28, x0 + 88, y0, x0 + 70, y0);
        this.g.close();
        this.g.fill();
      }
      // Far city skyline parallax layer (0.18x)
      const farCol = level.theme === 'boss' ? '#1C1917' : '#132038';
      for (let i = 0; i < 10; i++) {
        const fx = camX + (((i * 190 - camX * 0.18) % 1600) + 1600) % 1600 - 160;
        const fh = 220 + ((i * 73) % 140);
        const fw = 90 + ((i * 37) % 50);
        const fy = 560 - fh;
        this.fillRectTL(fx, fy, fw, fh, farCol, 200);
        if (i % 3 === 0) {
          // Rooftop spire / antenna
          this.fillRectTL(fx + fw / 2 - 2, fy - 28, 4, 28, farCol, 200);
          this.fillCircleTL(fx + fw / 2, fy - 30, 3, '#EF4444', 180);
        }
      }

      // Near community buildings & trees/streetlamps (0.35x)
      const bPalette = level.theme === 'boss'
        ? ['#292524', '#332927', '#262322']
        : ['#162238', '#1B2A47', '#1E293B'];
      const winWarm = level.theme === 'boss' ? '#EF4444' : '#FDE047';
      const winCool = level.theme === 'boss' ? '#F97316' : '#38BDF8';

      for (let i = 0; i < 8; i++) {
        const bx = camX + (((i * 230 - camX * 0.35) % 1650) + 1650) % 1650 - 150;
        const kind = i % 4;
        const bCol = bPalette[i % bPalette.length];

        if (kind === 0) {
          // Tall residential tower with rooftop tank & mixed warm/cool windows
          const bh = 285 + (i % 2) * 40;
          const by = 560 - bh;
          this.fillRectTL(bx, by, 134, bh, bCol);
          this.fillRectTL(bx - 4, by - 8, 142, 8, '#334155');
          // Rooftop water tank
          this.fillRoundRectTL(bx + 18, by - 28, 32, 20, 4, '#475569');
          this.fillRectTL(bx + 92, by - 18, 22, 10, '#334155');
          if (weather === 'snow') this.fillRectTL(bx - 4, by - 10, 142, 4, '#E2E8F0');
          for (let wy = by + 20; wy < 515; wy += 32) {
            for (let wx = bx + 16; wx < bx + 112; wx += 28) {
              const h = (wx + wy + i) % 5;
              if (h === 0) continue;
              this.fillRectTL(wx, wy, 14, 18, h === 2 ? winCool : winWarm, h === 2 ? 75 : 105);
            }
          }
        } else if (kind === 1) {
          // Community convenience store / shop with glowing storefront & awning
          const bh = 145;
          const by = 560 - bh;
          this.fillRectTL(bx, by, 152, bh, bCol);
          // Rooftop signboard
          this.fillRoundRectTL(bx + 24, by - 24, 104, 18, 4, '#F59E0B', 210);
          this.fillRectTL(bx + 36, by - 19, 80, 8, '#FEF08A', 200);
          // Striped awning
          this.fillRectTL(bx - 4, by + 44, 160, 12, '#FB7185');
          for (let sx = bx; sx < bx + 152; sx += 24) {
            this.fillRectTL(sx, by + 44, 12, 12, '#FFF1F2', 200);
          }
          // Glowing storefront window
          this.fillRoundRectTL(bx + 16, by + 68, 120, 56, 6, winWarm, 115);
          if (weather === 'snow') this.fillRectTL(bx, by - 4, 152, 5, '#E2E8F0');
        } else if (kind === 2) {
          // Stepped modern apartment with vertical stairwell & balcony rails
          const bh = 225;
          const by = 560 - bh;
          this.fillRectTL(bx, by, 144, bh, bCol);
          this.fillRectTL(bx + 22, by - 36, 100, 36, bCol);
          this.fillRectTL(bx + 18, by - 40, 108, 5, '#475569');
          // Vertical stairwell glass
          this.fillRectTL(bx + 66, by - 20, 12, bh - 20, winCool, 65);
          if (weather === 'snow') this.fillRectTL(bx + 18, by - 42, 108, 4, '#E2E8F0');
          for (let wy = by + 18; wy < 515; wy += 36) {
            this.fillRectTL(bx + 16, wy, 36, 16, winWarm, 100);
            this.fillRectTL(bx + 92, wy, 36, 16, winWarm, 100);
            this.fillRectTL(bx + 14, wy + 18, 40, 3, '#64748B');
            this.fillRectTL(bx + 90, wy + 18, 40, 3, '#64748B');
          }
        } else {
          // Mid-rise apartment + flanking community tree & streetlamp
          const bh = 185;
          const by = 560 - bh;
          this.fillRectTL(bx, by, 118, bh, bCol);
          this.fillRectTL(bx - 3, by - 6, 124, 7, '#475569');
          if (weather === 'snow') this.fillRectTL(bx - 3, by - 8, 124, 4, '#E2E8F0');
          for (let wy = by + 16; wy < 515; wy += 34) {
            for (let wx = bx + 16; wx < bx + 98; wx += 28) {
              if ((wx + wy + i) % 3 !== 0) {
                this.fillRectTL(wx, wy, 14, 18, winWarm, 95);
              }
            }
          }
          // Community tree & streetlamp beside the building
          const tx = bx + 150;
          this.fillRectTL(tx - 4, 495, 8, 65, '#78350F');
          const leafCol = weather === 'snow' ? '#CBD5E1' : '#15803D';
          const leafHi = weather === 'snow' ? '#F1F5F9' : '#22C55E';
          this.fillCircleTL(tx, 482, 24, leafCol);
          this.fillCircleTL(tx - 12, 492, 18, leafCol);
          this.fillCircleTL(tx + 12, 490, 18, leafHi, 200);
          // Streetlamp
          const lx = bx + 188;
          this.fillRectTL(lx - 2, 455, 4, 105, '#475569');
          this.fillRectTL(lx - 8, 455, 16, 4, '#64748B');
          this.fillCircleTL(lx + 4, 463, 18, '#FDE047', 42);
          this.fillCircleTL(lx + 4, 463, 5, '#FEF08A', 235);
        }
      }
    }
  }

  private drawWeatherFX(camX: number, time: number, weather: WeatherType, theme: string): void {
    if (theme === 'garage' || theme === 'penthouse') return;
    if (weather === 'rain') {
      this.g.strokeColor = new Color(186, 230, 253, 125);
      this.g.lineWidth = 1.6;
      for (let i = 0; i < 75; i++) {
        const rx = camX - 100 + (((i * 41 - time * 360) % 1400 + 1400) % 1400);
        const ry = 136 + ((i * 57 + time * 640) % 452);
        this.g.moveTo(this.cx(rx), this.cy(ry));
        this.g.lineTo(this.cx(rx - 14), this.cy(ry + 28));
      }
      this.g.stroke();
      // Occasional lightning flash
      const flashPhase = time % 7.5;
      if (flashPhase > 7.32) {
        this.fillRectTL(camX - 200, 136, 1600, 452, '#E0F2FE', 65);
      }
    } else if (weather === 'snow') {
      for (let i = 0; i < 65; i++) {
        const sway = Math.sin(time * 2.2 + i) * 18;
        const sx = camX - 100 + (((i * 47 + sway - time * 30) % 1400 + 1400) % 1400);
        const sy = 136 + ((i * 61 + time * 85) % 444);
        const r = 2 + (i % 3) * 1.2;
        this.fillCircleTL(sx, sy, r, '#FFFFFF', 195);
      }
    }
  }

  private drawPlatforms(level: LevelDef, weather: WeatherType): void {
    let trim =
      level.theme === 'gate' ? '#22C55E' :
      level.theme === 'penthouse' ? '#FBBF24' :
      level.theme === 'boss' ? '#EF4444' : '#64748B';
    if (weather === 'snow' && level.theme !== 'garage' && level.theme !== 'penthouse') {
      trim = '#E2E8F0';
    }

    for (const p of level.platforms) {
      if (p.type === 'oneway') {
        this.fillRectTL(p.x, p.y, p.w, p.h, '#475569');
        this.fillRectTL(p.x, p.y, p.w, 6, '#94A3B8');
        for (let sx = p.x + 8; sx < p.x + p.w - 12; sx += 22) {
          this.fillRectTL(sx, p.y + 10, 12, 4, '#CBD5E1');
        }
      } else {
        this.fillRectTL(p.x, p.y, p.w, p.h, level.theme === 'penthouse' ? '#312E81' : '#334155');
        this.fillRectTL(p.x, p.y, p.w, 8, trim);
        for (let bx = p.x + 20; bx < p.x + p.w; bx += 48) {
          this.fillRectTL(bx, p.y + 14, 2, Math.min(20, p.h - 14), '#000000', 46);
        }
      }
    }
  }

  private drawObjects(
    level: LevelDef,
    players: PlayerState[],
    cushions: CushionState[],
    bubbles: BubbleState[],
    time: number
  ): void {
    // Hints (larger, crisp mobile-readable tutorial pills)
    for (const h of level.hints) {
      const hw = Math.max(220, h.text.length * 16 + 30);
      this.fillRoundRectTL(h.x - hw / 2, h.y - 18, hw, 32, 9, '#0F172A', 215);
      this.strokeRoundRectTL(h.x - hw / 2, h.y - 18, hw, 32, 9, 1.5, '#FBBF24', 200);
      this.drawLabel(h.x, h.y - 2, h.text, 15, '#FDE047', hw - 10);
    }

    // Spills
    for (const sp of level.spills) {
      if (sp.cleaned) continue;
      if (sp.kind === 'banana') {
        this.fillRoundRectTL(sp.x, sp.y, sp.w, 10, 4, '#FACC15', 140);
        for (let bx = sp.x + 15; bx < sp.x + sp.w - 10; bx += 34) {
          this.fillCircleTL(bx, sp.y + 4, 6, '#FACC15');
        }
      } else {
        this.fillRoundRectTL(sp.x, sp.y, sp.w, 11, 5, sp.kind === 'oil' ? '#0F172A' : '#84CC16');
        this.fillRoundRectTL(sp.x + 12, sp.y + 3, 28, 4, 2, sp.kind === 'oil' ? '#38BDF8' : '#D9F99D', 110);
      }
    }

    // Plates
    for (const pl of level.plates) {
      const ph = pl.pressed ? 6 : 12;
      this.fillRectTL(pl.x, pl.y + (12 - ph), pl.w, ph, pl.pressed ? '#22C55E' : '#F59E0B');
      this.drawLabel(pl.x + pl.w / 2, pl.y - 12, pl.heavyOnly ? '重压机关' : '机关', 13, '#FDE047', 110);
    }

    // Terminals
    for (const tm of level.terminals) {
      this.fillRoundRectTL(tm.x - 18, tm.y - 6, 36, 54, 6, '#1E293B');
      this.fillRectTL(tm.x - 12, tm.y + 4, 24, 16, tm.activated ? '#22C55E' : '#38BDF8');
      this.drawLabel(tm.x, tm.y - 18, tm.activated ? '已解锁' : tm.label, 14, '#F8FAFC', 140);
    }

    // Gates
    for (const g of level.gates) {
      if (g.open) {
        this.fillRectTL(g.x, g.y, g.w, 12, '#FFFFFF', 40);
        continue;
      }
      this.fillRoundRectTL(g.x, g.y, g.w, g.h, 4, g.cracked ? '#D97706' : '#38BDF8');
      if (g.cracked) {
        this.g.strokeColor = new Color().fromHEX('#451A03');
        this.g.lineWidth = 3;
        this.g.moveTo(this.cx(g.x + 4), this.cy(g.y + 20));
        this.g.lineTo(this.cx(g.x + g.w - 6), this.cy(g.y + 55));
        this.g.lineTo(this.cx(g.x + 8), this.cy(g.y + 95));
        this.g.lineTo(this.cx(g.x + g.w - 4), this.cy(g.y + 130));
        this.g.stroke();
      } else {
        for (let ly = g.y + 12; ly < g.y + g.h - 10; ly += 22) {
          this.fillRectTL(g.x + 4, ly, g.w - 8, 4, '#FFFFFF', 140);
        }
      }
    }

    // Exit Door
    const ex = level.exit;
    const insideCount = players.filter(
      (p) => !p.ko && p.x + p.w > ex.x - 10 && p.x < ex.x + ex.w + 10 && p.y + p.h > ex.y
    ).length;
    const allReady = insideCount === players.filter((p) => !p.ko).length && insideCount > 0;
    this.fillRoundRectTL(ex.x, ex.y, ex.w, ex.h, 8, '#1E293B');
    this.fillRoundRectTL(ex.x + 8, ex.y + 14, ex.w - 16, ex.h - 14, 4, allReady ? '#22C55E' : '#0EA5E9');
    this.drawLabel(ex.x + ex.w / 2, ex.y - 12, '安全出口', 13, '#F8FAFC', 110);
    this.drawLabel(ex.x + ex.w / 2, ex.y + 46, `${insideCount}/${players.length}`, 15, '#FFFFFF', 80);

    // Stars (larger 5-pointed stars)
    for (const st of level.stars) {
      if (st.collected) continue;
      const bob = Math.sin(time * 4 + st.x) * 5;
      this.drawStarTL(st.x, st.y + bob, 18, 8, '#FDE047', '#F59E0B');
    }

    // Power-up Items (Coffee, Bento, Shield, Keycard)
    if (level.items) {
      for (const it of level.items) {
        if (it.collected) continue;
        const bob = Math.sin(time * 4.5 + it.x) * 4;
        const iy = it.y + bob;
        if (it.kind === 'coffee') {
          this.fillCircleTL(it.x, iy, 20, '#F59E0B', 45);
          this.fillRoundRectTL(it.x - 10, iy - 9, 20, 20, 5, '#78350F');
          this.fillRectTL(it.x - 11, iy - 11, 22, 5, '#FEF3C7');
          this.drawLabel(it.x, iy - 22, '☕加速', 11, '#FDE047', 64);
        } else if (it.kind === 'bento') {
          this.fillCircleTL(it.x, iy, 20, '#FB7185', 45);
          this.fillRoundRectTL(it.x - 13, iy - 9, 26, 18, 5, '#F43F5E');
          this.fillRectTL(it.x - 9, iy - 5, 18, 10, '#FFE4E6');
          this.drawLabel(it.x, iy - 22, '🍱回血', 11, '#FDA4AF', 64);
        } else if (it.kind === 'shield') {
          this.fillCircleTL(it.x, iy, 20, '#38BDF8', 55);
          this.strokeCircleTL(it.x, iy, 14, 3, '#38BDF8', 235);
          this.fillCircleTL(it.x, iy, 8, '#BAE6FD', 200);
          this.drawLabel(it.x, iy - 22, '🛡️护盾', 11, '#7DD3FC', 64);
        } else {
          this.fillCircleTL(it.x, iy, 20, '#FDE047', 50);
          this.fillRoundRectTL(it.x - 13, iy - 8, 26, 16, 4, '#FBBF24');
          this.fillRectTL(it.x - 9, iy - 3, 18, 4, '#0F172A');
          this.drawLabel(it.x, iy - 22, '⚡震慑卡', 11, '#FEF08A', 74);
        }
      }
    }

    // Scene Springboards (built-in jump pads)
    if (level.springs) {
      for (const sp of level.springs) {
        const comp = sp.bounceAnim && sp.bounceAnim > 0 ? 6 : 0;
        this.fillRectTL(sp.x + 4, sp.y + 12, sp.w - 8, 4, '#475569');
        this.g.strokeColor = new Color().fromHEX('#94A3B8');
        this.g.lineWidth = 2.5;
        this.g.moveTo(this.cx(sp.x + 12), this.cy(sp.y + 12));
        this.g.lineTo(this.cx(sp.x + sp.w / 2), this.cy(sp.y + 5 + comp * 0.5));
        this.g.lineTo(this.cx(sp.x + sp.w - 12), this.cy(sp.y + 12));
        this.g.stroke();
        this.fillRoundRectTL(sp.x, sp.y + comp, sp.w, 8, 4, '#F59E0B');
        this.fillRectTL(sp.x + 6, sp.y + 2 + comp, sp.w - 12, 3, '#FEF08A');
        const bob = Math.sin(time * 6 + sp.x) * 3;
        this.drawLabel(sp.x + sp.w / 2, sp.y - 10 + bob, '▲', 12, '#FDE047', 40);
      }
    }

    // NPCs (Expressive Dog, Cat, Baby — larger & clearer on mobile)
    for (const n of level.npcs) {
      const bob = n.calmed ? 0 : Math.abs(Math.sin(time * 9)) * 4;
      const ny = n.y - 4 - bob;
      if (n.kind === 'dog') {
        const wag = Math.sin(time * (n.calmed ? 16 : 6)) * 4;
        this.fillRectTL(n.x - 21, ny + 14 + wag * 0.4, 9, 5, '#B45309');
        this.fillRoundRectTL(n.x - 17, ny + 9, 34, 26, 9, '#D97706');
        this.fillCircleTL(n.x, ny + 4, 14, '#D97706');
        this.fillRoundRectTL(n.x - 16, ny - 1, 6, 13, 2, '#92400E');
        this.fillRoundRectTL(n.x + 10, ny - 1, 6, 13, 2, '#92400E');
        this.fillCircleTL(n.x + 5, ny + 6, 3.5, '#0F172A');
        this.fillRectTL(n.x - 12, ny + 15, 24, 5, '#EF4444');
      } else if (n.kind === 'cat') {
        this.fillRoundRectTL(n.x - 16, ny + 11, 32, 24, 9, '#FB923C');
        this.fillCircleTL(n.x, ny + 4, 13, '#FB923C');
        this.fillRoundRectTL(n.x - 12, ny - 10, 7, 10, 2, '#EA580C');
        this.fillRoundRectTL(n.x + 5, ny - 10, 7, 10, 2, '#EA580C');
        this.fillRectTL(n.x - 7, ny + 2, 3.5, 3.5, '#0F172A');
        this.fillRectTL(n.x + 3, ny + 2, 3.5, 3.5, '#0F172A');
      } else {
        this.fillRoundRectTL(n.x - 16, ny + 11, 32, 26, 11, '#FBCFE8');
        this.fillCircleTL(n.x, ny + 3, 13, '#FDE68A');
        this.fillCircleTL(n.x - 6, ny + 7, 3.5, '#FDA4AF', 180);
        this.fillCircleTL(n.x + 6, ny + 7, 3.5, '#FDA4AF', 180);
      }
      const badge = n.calmed
        ? (n.kind === 'dog' ? '💚 乖巧' : n.kind === 'cat' ? '💚 安心' : '💚 睡着了')
        : (n.kind === 'dog' ? '💢 汪! 需投喂' : n.kind === 'cat' ? '💢 喵! 受惊' : '💢 哇! 哭闹');
      this.fillRoundRectTL(n.x - 50, ny - 32, 100, 22, 7, '#0F172A', 205);
      this.drawLabel(n.x, ny - 21, badge, 13, n.calmed ? '#22C55E' : '#FCA5A5', 98);
    }

    // Cushions (Baomu's placed bouncy pads)
    for (const c of cushions) {
      const comp = c.bounceAnim > 0 ? 5 : 0;
      this.fillRoundRectTL(c.x, c.y + comp, c.w, c.h - comp, 7, '#FB7185');
      this.fillRectTL(c.x + 6, c.y + 3 + comp, c.w - 12, 4, '#FFE4E6');
      const bob = Math.sin(time * 7 + c.x) * 3;
      this.drawLabel(c.x + c.w / 2, c.y - 10 + bob, '▲', 12, '#FDA4AF', 40);
    }

    // Bubbles (with bounce-up indicator)
    for (const b of bubbles) {
      this.fillCircleTL(b.x, b.y, b.r, '#2DD4BF', 85);
      this.strokeCircleTL(b.x, b.y, b.r, 2.5, '#A5F3FC', 235);
      this.fillCircleTL(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.22, '#FFFFFF', 180);
      this.drawLabel(b.x, b.y, '⬆', 12, '#E0F2FE', 30);
    }
  }

  private drawEnemies(enemies: EnemyState[], time: number): void {
    for (const e of enemies) {
      if (e.dead) continue;
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;

      if (e.kind === 'boss') {
        const enraged = e.hp <= e.maxHp * 0.5;
        const flash = e.hitFlash > 0;
        const shake = enraged ? Math.sin(time * 35) * 2 : 0;
        const bx = e.x + shake;
        const by = e.y;
        const bw = e.w;
        const bh = e.h;

        // Phase 2 enraged crimson aura
        if (enraged) {
          this.fillCircleTL(cx, cy, 74 + Math.sin(time * 10) * 6, '#EF4444', 55);
        }

        // Twin exhaust pipes puffing smoke
        this.fillRectTL(bx + 14, by - 14, 10, 18, '#334155');
        this.fillRectTL(bx + bw - 24, by - 14, 10, 18, '#334155');
        this.fillCircleTL(bx + 19, by - 22 - ((time * 24) % 16), 6, '#94A3B8', 95);
        this.fillCircleTL(bx + bw - 19, by - 24 - ((time * 24 + 8) % 16), 6, '#94A3B8', 95);

        // Glass dome cockpit + evil mustachioed property manager
        this.fillRoundRectTL(cx - 26, by - 20, 52, 28, 12, '#BAE6FD', 175);
        this.fillCircleTL(cx, by - 7, 9, '#FDE68A');
        this.fillRectTL(cx - 6, by - 5, 12, 3, '#0F172A'); // mustache
        this.fillRectTL(cx - 8, by - 16, 16, 4, '#1E293B'); // boss cap

        // Main armored mecha torso
        this.fillRoundRectTL(bx, by, bw, bh - 16, 12, flash ? '#FFFFFF' : '#44403C');
        this.strokeRoundRectTL(bx, by, bw, bh - 16, 12, 3, enraged ? '#EF4444' : '#F59E0B', 235);

        // Yellow/black hazard stripes
        for (let sx = bx + 10; sx < bx + bw - 16; sx += 18) {
          this.fillRectTL(sx, by + bh - 32, 10, 10, '#FBBF24');
        }

        // Glowing reactor core
        const corePulse = 11 + Math.sin(time * (enraged ? 18 : 7)) * 3;
        this.fillCircleTL(cx, by + 34, corePulse + 5, enraged ? '#EF4444' : '#F97316', 90);
        this.fillCircleTL(cx, by + 34, corePulse, enraged ? '#FCA5A5' : '#FDE047', 240);

        // Weapon arms (Left cannon + Right claw)
        this.fillRoundRectTL(bx - 18, by + 22, 20, 18, 4, '#1E293B');
        this.fillRectTL(bx - 24, by + 26, 8, 10, '#EF4444');
        this.fillRoundRectTL(bx + bw - 2, by + 22, 20, 18, 4, '#1E293B');
        this.fillRectTL(bx + bw + 16, by + 20, 6, 8, '#94A3B8');
        this.fillRectTL(bx + bw + 16, by + 34, 6, 8, '#94A3B8');

        // Heavy tank treads
        this.fillRoundRectTL(bx - 4, by + bh - 18, bw + 8, 18, 8, '#1C1917');
        for (let wx = bx + 8; wx < bx + bw; wx += 22) {
          this.fillCircleTL(wx, by + bh - 9, 5, '#78716C');
        }

        this.drawLabel(cx, by + 62, enraged ? '💢 狂暴机甲' : '黑心物业机甲', 11, '#FDE047', 110);
      } else if (e.kind === 'drone') {
        const hover = Math.sin(time * 6 + e.x) * 4;
        this.fillRoundRectTL(cx - 18, cy - 12 + hover, 36, 22, 8, e.hitFlash > 0 ? '#FFFFFF' : '#334155');
        this.fillCircleTL(cx, cy - 1 + hover, 6, '#EF4444');
        this.fillRectTL(cx - 22, cy - 17 + hover, 44, 3, '#94A3B8');
      } else if (e.kind === 'slime') {
        this.fillCircleTL(cx, cy + 4, 18, e.hitFlash > 0 ? '#FFFFFF' : '#84CC16');
        this.fillRectTL(cx - 8, cy + 2, 5, 5, '#0F172A');
        this.fillRectTL(cx + 4, cy + 2, 5, 5, '#0F172A');
      } else {
        this.fillRoundRectTL(cx - 15, cy - 20, 30, 40, 8, e.hitFlash > 0 ? '#FFFFFF' : '#1E293B');
        this.fillRectTL(cx - 12, cy - 2, 24, 5, '#E2E8F0');
        this.fillRectTL(cx - 12, cy + 8, 24, 5, '#E2E8F0');
        this.fillRectTL(cx - 13, cy - 15, 26, 9, '#020617');
        this.fillRectTL(cx - 8, cy - 12, 5, 4, '#FEF08A');
        this.fillRectTL(cx + 3, cy - 12, 5, 4, '#FEF08A');
      }

      if (e.bubbledTimer > 0) {
        const br = Math.max(e.w, e.h) * 0.72;
        this.fillCircleTL(cx, cy, br, '#2DD4BF', 90);
        this.strokeCircleTL(cx, cy, br, 3, '#67E8F9', 240);
      }
      if (e.stunTimer > 0) {
        this.drawLabel(cx, e.y - 12, '💫眩晕', 13, '#FDE047', 80);
      }
    }
  }

  private drawPlayers(players: PlayerState[], activeIdx: number, time: number): void {
    players.forEach((p, idx) => {
      const cx = p.x + p.w / 2;
      const bottomY = p.y + p.h;
      const isActive = idx === activeIdx;

      if (isActive && !p.ko) {
        this.fillCircleTL(cx, bottomY, 22, '#FBBF24', 80);
        const py = p.y - 28 + Math.sin(time * 6) * 3;
        this.drawLabel(cx, py, '▼', 16, '#FBBF24', 44);
      }
      if (p.invuln > 1.2 && !p.ko) {
        this.strokeCircleTL(cx, bottomY - 26, 32, 3, '#38BDF8', 200);
      }
      if (p.speedBoost > 0 && !p.ko) {
        this.fillCircleTL(cx - p.facing * 18, bottomY - 14, 7, '#FBBF24', 120);
      }

      const f = p.facing;
      const walkBob = Math.abs(p.vx) > 20 && p.onGround ? Math.sin(p.animTime * 16) * 3 : 0;
      const legSwing = Math.abs(p.vx) > 20 ? Math.sin(p.animTime * 16) * 7 : 0;
      const by = bottomY + walkBob;

      // Legs (1.2x larger chunky proportions for mobile readability)
      this.fillRectTL(cx - 11 + legSwing, by - 17, 8, 17, '#1E293B');
      this.fillRectTL(cx + 3 - legSwing, by - 17, 8, 17, '#1E293B');

      // Torso
      const bodyCol = p.key === 'baoan' ? '#38BDF8' : p.key === 'baojie' ? '#2DD4BF' : '#FB7185';
      this.fillRoundRectTL(cx - 16, by - 41, 32, 26, 7, bodyCol);

      // Head
      this.fillCircleTL(cx, by - 48, 13, '#FDE68A');
      this.fillRectTL(cx + f * 4, by - 51, 3.5, 4.5, '#0F172A');

      if (p.key === 'baoan') {
        this.fillRectTL(cx - 14, by - 62, 28, 9, '#0284C7');
        this.fillRectTL(cx + (f > 0 ? 2 : -18), by - 55, 16, 3.5, '#0F172A');
        this.fillRectTL(cx - 3, by - 60, 6, 5, '#FDE047');
        const sx = p.actionTimer > 0 ? cx + f * 22 : cx + f * 14;
        this.fillRoundRectTL(sx - 5, by - 41, 11, 28, 3, '#0EA5E9');
        this.strokeRoundRectTL(sx - 5, by - 41, 11, 28, 3, 1.5, '#E0F2FE', 220);
        if (p.actionTimer > 0) {
          this.strokeCircleTL(cx + f * 24, by - 26, 28, 3, '#38BDF8', 210);
        }
      } else if (p.key === 'baojie') {
        this.fillRoundRectTL(cx - 13, by - 61, 26, 8, 4, '#14B8A6');
        const swing = p.actionTimer > 0 ? Math.sin(p.actionTimer * 34) * 18 : 0;
        this.fillRectTL(cx + f * 15 + swing, by - 43, 3.5, 38, '#A16207');
        this.fillRoundRectTL(cx + f * 15 - 7 + swing, by - 9, 16, 8, 3, '#F8FAFC');
        if (p.actionTimer > 0) {
          this.strokeCircleTL(cx + f * 16, by - 22, 34, 3, '#2DD4BF', 200);
        }
      } else {
        this.fillCircleTL(cx - f * 12, by - 53, 7, '#451A03');
        this.fillRoundRectTL(cx - 11, by - 36, 22, 19, 5, '#FFE4E6');
        if (p.actionTimer > 0) {
          this.strokeCircleTL(cx + f * 18, by - 26, 26, 3, '#FB7185', 210);
        }
        if (p.gliding) {
          this.g.fillColor = new Color().fromHEX('#FB7185');
          this.g.arc(this.cx(cx), this.cy(by - 60), 28, 0, Math.PI, false);
          this.g.close();
          this.g.fill();
          this.fillRectTL(cx - 1.5, by - 62, 3, 24, '#FDE047');
        }
      }

      if (p.speechTimer > 0 && p.speech) {
        this.fillRoundRectTL(cx - 64, p.y - 58, 128, 25, 8, '#FFFFFF', 240);
        this.drawLabel(cx, p.y - 45, p.speech, 13, '#0F172A', 124);
      }
    });
  }

  private drawProjectilesAndFX(
    projectiles: ProjectileState[],
    particles: ParticleState[],
    floatTexts: FloatTextState[]
  ): void {
    for (const pr of projectiles) {
      if (pr.kind === 'dumpling') {
        this.fillCircleTL(pr.x, pr.y, 9, '#FEF3C7');
      } else {
        this.fillCircleTL(pr.x, pr.y, pr.r || 7, pr.fromPlayer ? '#38BDF8' : '#EF4444');
        this.strokeCircleTL(pr.x, pr.y, pr.r || 7, 2, '#FFFFFF');
      }
    }
    for (const pt of particles) {
      const alpha = Math.max(0, Math.min(255, Math.floor((pt.life / pt.maxLife) * 255)));
      this.fillCircleTL(pt.x, pt.y, pt.size, pt.colorHex, alpha);
    }
    for (const ft of floatTexts) {
      this.drawLabel(ft.x, ft.y, ft.text, 14, ft.colorHex, 180);
    }
  }

  private drawBossBar(enemies: EnemyState[], camX: number): void {
    const boss = enemies.find((e) => e.kind === 'boss' && !e.dead);
    if (!boss) return;
    const bw = 340;
    const bx = camX + 560 - bw / 2;
    const by = 148;
    this.fillRoundRectTL(bx - 6, by - 4, bw + 12, 26, 8, '#0F172A', 220);
    this.fillRoundRectTL(bx, by + 10, bw, 8, 4, '#334155');
    this.fillRoundRectTL(bx, by + 10, bw * Math.max(0, boss.hp / boss.maxHp), 8, 4, '#EF4444');
    this.drawLabel(camX + 560, by + 2, `黑心物业机甲 HP: ${boss.hp} / ${boss.maxHp}`, 12, '#F8FAFC', 260);
  }

  private drawDarknessMask(level: LevelDef, players: PlayerState[], camX: number): void {
    if (!level.dark) return;
    const baoan = players[0];
    // Full-bleed darkness overlay across any wide mobile aspect ratio (covers from TopBar to BottomDeck)
    this.fillRectTL(camX - 300, 136, 1900, 454, '#020617', 165);

    if (!baoan.ko && baoan.flashlightOn) {
      const f = baoan.facing;
      const fx = baoan.x + baoan.w / 2 + f * 14;
      const fy = baoan.y + 22;

      // 3-layer volumetric conical flashlight beam (far soft cone -> mid beam -> bright inner core)
      const layers = [
        { len: 360, spread: 135, alpha: 26, hex: '#FEF08A' },
        { len: 280, spread: 92, alpha: 36, hex: '#FDE047' },
        { len: 185, spread: 48, alpha: 48, hex: '#FEF9C3' }
      ];
      for (const l of layers) {
        const c = new Color().fromHEX(l.hex);
        c.a = l.alpha;
        this.g.fillColor = c;
        this.g.moveTo(this.cx(fx), this.cy(fy));
        this.g.lineTo(this.cx(fx + f * l.len), this.cy(fy - l.spread));
        this.g.lineTo(this.cx(fx + f * l.len), this.cy(fy + l.spread));
        this.g.close();
        this.g.fill();
      }
      // Bright bulb flare at Bao'an's flashlight tip
      this.fillCircleTL(fx, fy, 10, '#FEF08A', 140);
    }
  }
}
