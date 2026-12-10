import {
  _decorator,
  Button,
  Color,
  Component,
  EventKeyboard,
  EventTouch,
  Graphics,
  Input,
  input,
  KeyCode,
  Label,
  Layers,
  Node,
  profiler,
  ResolutionPolicy,
  screen,
  sys,
  UITransform,
  view,
  Widget,
} from 'cc';
import { AudioSynth } from './AudioSynth';
import { GraphicsWorldView, ParticleState } from './GraphicsWorldView';
import { CHAR_DEFS, LEVELS } from '../data/LevelData';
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

const { ccclass } = _decorator;

const STORAGE_KEY = 'lucky_three_cocos_v1';
const GRAVITY = 1400;
const VIEW_W = 1120;
const VIEW_H = 640;

@ccclass('GameMain')
export class GameMain extends Component {
  private gameContainer!: Node;
  private worldRoot!: Node;
  private uiRoot!: Node;
  private worldView!: GraphicsWorldView;

  private splashOverlay!: Node;
  private splashBarGfx!: Graphics;
  private splashPctLabel!: Label;
  private splashIcons: Node[] = [];
  private titleOverlay!: Node;
  private levelOverlay!: Node;
  private resultOverlay!: Node;
  private helpOverlay!: Node;
  private hudLayer!: Node;
  private touchLayer!: Node;

  private frameGfx!: Graphics;
  private topBarGfx!: Graphics;
  private cardNodes: Node[] = [];
  private cardGraphics: Graphics[] = [];
  private cardBadgeLabels: Label[] = [];
  private cardNameLabels: Label[] = [];
  private cardHpLabels: Label[] = [];
  private statusBoxNode!: Node;
  private hudTopLabel!: Label;
  private hudObjLabel!: Label;
  private followBtnNode!: Node;
  private followBtnLabel!: Label;
  private muteBtnLabel!: Label;
  private weatherBtnNode!: Node;
  private weatherBtnLabel!: Label;
  private muteBtnNode!: Node;
  private restartBtnNode!: Node;
  private levelsBtnNode!: Node;
  private helpBtnNode!: Node;
  private homeBtnNode!: Node;
  private swBtnNode!: Node;
  private btnJIcon!: Label;
  private btnJLabel!: Label;
  private btnKIcon!: Label;
  private btnKLabel!: Label;
  private btnJumpLabel!: Label;
  private resultTitleLabel!: Label;
  private resultStarsLabel!: Label;
  private resultStatsLabel!: Label;
  private nextLevelBtn!: Node;

  private keys: Record<string, boolean> = {};
  private justPressed: Record<string, boolean> = {};

  private level!: LevelDef;
  private status: 'splash' | 'menu' | 'playing' | 'won' | 'lost' = 'splash';
  private splashTimer = 0;
  private time = 0;
  private score = 0;
  private activeIdx = 0;
  private followMode = true;
  private camX = 0;
  private currentLevelId = 1;
  private weather: WeatherType = 'sunny';
  private weatherTimer = 0;

  private players: PlayerState[] = [];
  private enemies: EnemyState[] = [];
  private cushions: CushionState[] = [];
  private bubbles: BubbleState[] = [];
  private projectiles: ProjectileState[] = [];
  private particles: ParticleState[] = [];
  private floatTexts: FloatTextState[] = [];

  private progress: { unlocked: number; stars: Record<number, number> } = { unlocked: 1, stars: {} };

  onLoad(): void {
    this.loadProgress();
    this.hideVConsole();
    if (profiler && profiler.hideStats) profiler.hideStats();
    AudioSynth.initBgmNode(this.node);

    this.gameContainer = new Node('GameContainer');
    this.gameContainer.layer = Layers.Enum.UI_2D;
    this.gameContainer.addComponent(UITransform).setContentSize(VIEW_W, VIEW_H);
    this.node.addChild(this.gameContainer);

    this.worldRoot = new Node('WorldRoot');
    this.worldRoot.layer = Layers.Enum.UI_2D;
    this.worldRoot.addComponent(UITransform).setContentSize(VIEW_W, VIEW_H);
    this.gameContainer.addChild(this.worldRoot);

    this.uiRoot = new Node('UIRoot');
    this.uiRoot.layer = Layers.Enum.UI_2D;
    this.uiRoot.addComponent(UITransform).setContentSize(VIEW_W, VIEW_H);
    this.addWidget(this.uiRoot, { top: 0, bottom: 0, left: 0, right: 0 });
    this.gameContainer.addChild(this.uiRoot);

    this.worldView = new GraphicsWorldView(this.worldRoot);

    this.buildHUD();
    this.buildTouchControls();
    this.buildSplashOverlay();
    this.buildTitleOverlay();
    this.buildLevelOverlay();
    this.buildResultOverlay();
    this.buildHelpOverlay();

    this.applyOrientationLayout();
    view.on('canvas-resize', this.applyOrientationLayout, this);

    this.bindKeyboard();
    this.showSplash();
  }

  private hideVConsole(): void {
    if (typeof document === 'undefined') return;
    const hideEl = () => {
      const vc = document.getElementById('__vconsole');
      if (vc) vc.style.display = 'none';
    };
    hideEl();
    setTimeout(hideEl, 500);
    setTimeout(hideEl, 1500);
  }

  private applyOrientationLayout(): void {
    const win = screen.windowSize;
    const isPortrait = win.height > win.width;
    if (isPortrait) {
      view.setDesignResolutionSize(VIEW_H, VIEW_W, ResolutionPolicy.FIXED_WIDTH);
      this.gameContainer.angle = -90;
    } else {
      view.setDesignResolutionSize(VIEW_W, VIEW_H, ResolutionPolicy.FIXED_HEIGHT);
      this.gameContainer.angle = 0;
    }

    const vis = view.getVisibleSize();
    const landW = isPortrait ? vis.height : vis.width;
    const landH = isPortrait ? vis.width : vis.height;

    this.gameContainer.getComponent(UITransform)?.setContentSize(landW, landH);
    this.uiRoot.getComponent(UITransform)?.setContentSize(landW, landH);
    this.uiRoot.getComponent(Widget)?.updateAlignment();
    this.hudLayer?.getComponent(Widget)?.updateAlignment();
    this.touchLayer?.getComponent(Widget)?.updateAlignment();

    if (this.topBarGfx) {
      this.topBarGfx.clear();
      const fc = new Color().fromHEX('#0B1120');
      fc.a = 240;
      this.topBarGfx.fillColor = fc;
      this.topBarGfx.rect(-landW / 2, -40, landW, 80);
      this.topBarGfx.fill();
      this.topBarGfx.strokeColor = new Color().fromHEX('#334155');
      this.topBarGfx.lineWidth = 2;
      this.topBarGfx.moveTo(-landW / 2, -40);
      this.topBarGfx.lineTo(landW / 2, -40);
      this.topBarGfx.stroke();
    }

    if (this.frameGfx) {
      this.frameGfx.clear();
      this.frameGfx.strokeColor = new Color().fromHEX('#334155');
      this.frameGfx.lineWidth = 4;
      this.frameGfx.rect(-landW / 2 + 2, -landH / 2 + 2, landW - 4, landH - 4);
      this.frameGfx.stroke();
      this.frameGfx.strokeColor = new Color().fromHEX('#FBBF24');
      this.frameGfx.lineWidth = 1.5;
      this.frameGfx.rect(-landW / 2 + 5, -landH / 2 + 5, landW - 10, landH - 10);
      this.frameGfx.stroke();
    }

    const modalScale = Math.min(1, (landW - 36) / 860, (landH - 28) / 520);
    [this.splashOverlay, this.titleOverlay, this.levelOverlay, this.resultOverlay, this.helpOverlay].forEach((m) => {
      if (m) m.setScale(modalScale, modalScale, 1);
    });
  }

  private loadProgress(): void {
    try {
      const raw = sys.localStorage.getItem(STORAGE_KEY);
      if (raw) this.progress = JSON.parse(raw);
    } catch {
      this.progress = { unlocked: 1, stars: {} };
    }
  }

  private saveProgress(): void {
    try {
      sys.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // ignore
    }
  }

  private bindKeyboard(): void {
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => {
      const k = String(e.keyCode);
      if (!this.keys[k]) this.justPressed[k] = true;
      this.keys[k] = true;
      if (this.status !== 'playing') return;
      if (e.keyCode === KeyCode.DIGIT_1) this.switchChar(0);
      else if (e.keyCode === KeyCode.DIGIT_2) this.switchChar(1);
      else if (e.keyCode === KeyCode.DIGIT_3) this.switchChar(2);
      else if (e.keyCode === KeyCode.KEY_F) this.toggleFollow();
      else if (e.keyCode === KeyCode.KEY_R) this.startLevel(this.currentLevelId);
    });
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => {
      this.keys[String(e.keyCode)] = false;
    });
  }

  private drawRoundBox(
    g: Graphics,
    w: number,
    h: number,
    r: number,
    fillHex: string,
    fillAlpha: number,
    strokeHex: string,
    strokeAlpha: number,
    lineW = 2
  ): void {
    g.clear();
    const fc = new Color().fromHEX(fillHex);
    fc.a = fillAlpha;
    g.fillColor = fc;
    g.roundRect(-w / 2, -h / 2, w, h, r);
    g.fill();
    const sc = new Color().fromHEX(strokeHex);
    sc.a = strokeAlpha;
    g.strokeColor = sc;
    g.lineWidth = lineW;
    g.roundRect(-w / 2, -h / 2, w, h, r);
    g.stroke();
  }

  private createRoundBox(
    parent: Node,
    name: string,
    w: number,
    h: number,
    r: number,
    fillHex: string,
    fillAlpha: number,
    strokeHex: string,
    strokeAlpha = 200
  ): { node: Node; gfx: Graphics } {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    const gfx = n.addComponent(Graphics);
    this.drawRoundBox(gfx, w, h, r, fillHex, fillAlpha, strokeHex, strokeAlpha);
    parent.addChild(n);
    return { node: n, gfx };
  }

  private createUILabel(parent: Node, text: string, size: number, colorHex = '#F8FAFC', w = 260, h = 36): Label {
    const n = new Node('Label');
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(w, h);
    const lb = n.addComponent(Label);
    lb.string = text;
    lb.fontSize = size;
    lb.lineHeight = size + 6;
    lb.horizontalAlign = Label.HorizontalAlign.CENTER;
    lb.verticalAlign = Label.VerticalAlign.CENTER;
    lb.color = new Color().fromHEX(colorHex);
    parent.addChild(n);
    return lb;
  }

  private createUIButton(
    parent: Node,
    text: string,
    w: number,
    h: number,
    fillHex: string,
    strokeHex: string,
    onClick: () => void,
    fontSize = 18,
    textColor = '#0F172A'
  ): { node: Node; label: Label } {
    const { node } = this.createRoundBox(parent, `Btn_${text}`, w, h, 10, fillHex, 245, strokeHex, 220);
    const btn = node.addComponent(Button);
    btn.transition = Button.Transition.SCALE;
    node.on(Button.EventType.CLICK, onClick);
    const label = this.createUILabel(node, text, fontSize, textColor, w - 12, h - 6);
    return { node, label };
  }

  private addWidget(node: Node, opts: { top?: number; bottom?: number; left?: number; right?: number }): void {
    const wg = node.addComponent(Widget);
    if (opts.top !== undefined) { wg.isAlignTop = true; wg.top = opts.top; }
    if (opts.bottom !== undefined) { wg.isAlignBottom = true; wg.bottom = opts.bottom; }
    if (opts.left !== undefined) { wg.isAlignLeft = true; wg.left = opts.left; }
    if (opts.right !== undefined) { wg.isAlignRight = true; wg.right = opts.right; }
    wg.alignMode = Widget.AlignMode.ON_WINDOW_RESIZE;
  }

  private buildHUD(): void {
    // Outer sleek frame border around the entire game viewport
    const frameNode = new Node('ViewportFrame');
    frameNode.layer = Layers.Enum.UI_2D;
    frameNode.addComponent(UITransform).setContentSize(VIEW_W, VIEW_H);
    this.addWidget(frameNode, { top: 0, bottom: 0, left: 0, right: 0 });
    this.frameGfx = frameNode.addComponent(Graphics);
    this.uiRoot.addChild(frameNode);

    this.hudLayer = new Node('HUDLayer');
    this.hudLayer.layer = Layers.Enum.UI_2D;
    this.hudLayer.addComponent(UITransform).setContentSize(VIEW_W, VIEW_H);
    this.addWidget(this.hudLayer, { top: 0, bottom: 0, left: 0, right: 0 });
    this.uiRoot.addChild(this.hudLayer);

    // Dedicated Top HUD Bar Strip (80px tall for crisp mobile readability)
    const topBar = new Node('TopHudBar');
    topBar.layer = Layers.Enum.UI_2D;
    topBar.addComponent(UITransform).setContentSize(VIEW_W, 80);
    this.addWidget(topBar, { top: 0, left: 0, right: 0 });
    this.topBarGfx = topBar.addComponent(Graphics);
    this.hudLayer.addChild(topBar);

    this.cardNodes = [];
    this.cardGraphics = [];
    this.cardBadgeLabels = [];
    this.cardNameLabels = [];
    this.cardHpLabels = [];
    const badges = ['🛡️', '🧹', '🍳'];
    CHAR_DEFS.forEach((def, idx) => {
      const { node: card, gfx } = this.createRoundBox(this.hudLayer, `Card_${idx}`, 130, 60, 11, '#0F172A', 225, '#64748B', 160);
      this.addWidget(card, { top: 10, left: 12 + idx * 135 });
      const btn = card.addComponent(Button);
      btn.transition = Button.Transition.SCALE;
      card.on(Button.EventType.CLICK, () => this.switchChar(idx));

      const { node: keyBadge } = this.createRoundBox(card, 'KeyBadge', 20, 20, 5, '#FBBF24', 255, '#F59E0B', 255);
      keyBadge.setPosition(-54, 21, 0);
      this.createUILabel(keyBadge, `${idx + 1}`, 12, '#0F172A', 20, 20);

      const badgeLb = this.createUILabel(card, badges[idx], 22, '#FFFFFF', 34, 34);
      badgeLb.node.setPosition(-41, 0, 0);
      const nameLb = this.createUILabel(card, def.name, 14, '#F8FAFC', 84, 22);
      nameLb.node.setPosition(16, 12, 0);
      const hpLb = this.createUILabel(card, '❤️❤️❤️', 12, '#FDA4AF', 84, 20);
      hpLb.node.setPosition(16, -12, 0);

      this.cardNodes.push(card);
      this.cardGraphics.push(gfx);
      this.cardBadgeLabels.push(badgeLb);
      this.cardNameLabels.push(nameLb);
      this.cardHpLabels.push(hpLb);
    });

    // Unified Top Bar: Level & Objective StatusBox + Zero-Gap Utility Buttons
    const { node: statusBox } = this.createRoundBox(this.hudLayer, 'StatusBox', 286, 60, 11, '#1E293B', 225, '#475569', 165);
    this.addWidget(statusBox, { top: 10, right: 420 });
    this.statusBoxNode = statusBox;
    this.hudTopLabel = this.createUILabel(statusBox, '第1关：保安·大壮特训  ⏱️ 00:00', 14, '#F8FAFC', 274, 24);
    this.hudTopLabel.node.setPosition(0, 13, 0);
    this.hudObjLabel = this.createUILabel(statusBox, '🎯 练习技能并抵达出口 ⭐0/3 🏆0', 12, '#FDE047', 274, 22);
    this.hudObjLabel.node.setPosition(0, -13, 0);

    const weatherBtn = this.createUIButton(this.hudLayer, '☀️晴天', 56, 42, '#1E293B', '#FBBF24', () => this.cycleWeather(true), 12, '#FDE047');
    this.addWidget(weatherBtn.node, { top: 19, right: 356 });
    this.weatherBtnNode = weatherBtn.node;
    this.weatherBtnLabel = weatherBtn.label;

    const muteBtn = this.createUIButton(this.hudLayer, '🔊音效', 56, 42, '#1E293B', '#64748B', () => {
      AudioSynth.setMuted(!AudioSynth.isMuted());
      this.muteBtnLabel.string = AudioSynth.isMuted() ? '🔇静音' : '🔊音效';
    }, 12, '#F8FAFC');
    this.addWidget(muteBtn.node, { top: 19, right: 296 });
    this.muteBtnNode = muteBtn.node;
    this.muteBtnLabel = muteBtn.label;

    const followBtn = this.createUIButton(this.hudLayer, '🤝跟随', 56, 42, '#1E293B', '#2DD4BF', () => this.toggleFollow(), 12, '#2DD4BF');
    this.addWidget(followBtn.node, { top: 19, right: 236 });
    this.followBtnNode = followBtn.node;
    this.followBtnLabel = followBtn.label;

    const restartBtn = this.createUIButton(this.hudLayer, '🔄重开', 56, 42, '#1E293B', '#64748B', () => {
      this.startLevel(this.currentLevelId);
    }, 12, '#F8FAFC');
    this.addWidget(restartBtn.node, { top: 19, right: 176 });
    this.restartBtnNode = restartBtn.node;

    const levelsBtn = this.createUIButton(this.hudLayer, '🗺️选关', 56, 42, '#1E293B', '#64748B', () => {
      this.refreshLevelOverlay();
      this.levelOverlay.active = true;
    }, 12, '#F8FAFC');
    this.addWidget(levelsBtn.node, { top: 19, right: 116 });
    this.levelsBtnNode = levelsBtn.node;

    const helpBtn = this.createUIButton(this.hudLayer, '❓说明', 52, 42, '#1E293B', '#64748B', () => {
      this.helpOverlay.active = true;
    }, 12, '#F8FAFC');
    this.addWidget(helpBtn.node, { top: 19, right: 60 });
    this.helpBtnNode = helpBtn.node;

    const homeBtn = this.createUIButton(this.hudLayer, '🏠主页', 52, 42, '#1E293B', '#FB7185', () => {
      this.showTitle();
    }, 12, '#FDA4AF');
    this.addWidget(homeBtn.node, { top: 19, right: 6 });
    this.homeBtnNode = homeBtn.node;
  }

  private buildTouchControls(): void {
    this.touchLayer = new Node('TouchControls');
    this.touchLayer.layer = Layers.Enum.UI_2D;
    this.touchLayer.addComponent(UITransform).setContentSize(VIEW_W, VIEW_H);
    this.addWidget(this.touchLayer, { top: 0, bottom: 0, left: 0, right: 0 });
    this.uiRoot.addChild(this.touchLayer);

    // Ergonomic D-pad zone with smooth thumb-slide switching between Left and Right
    const dpadZone = new Node('DPadZone');
    dpadZone.layer = Layers.Enum.UI_2D;
    dpadZone.addComponent(UITransform).setContentSize(196, 100);
    this.addWidget(dpadZone, { bottom: 8, left: 16 });
    this.touchLayer.addChild(dpadZone);

    const leftBtn = this.createVisualCircle('BtnLeft', dpadZone, 76, '#0F172A', '#94A3B8', '◀', '');
    leftBtn.node.setPosition(-46, 0, 0);
    const rightBtn = this.createVisualCircle('BtnRight', dpadZone, 76, '#0F172A', '#94A3B8', '▶', '');
    rightBtn.node.setPosition(46, 0, 0);

    const setDir = (dir: -1 | 0 | 1) => {
      const leftKey = String(KeyCode.KEY_A);
      const rightKey = String(KeyCode.KEY_D);
      this.keys[leftKey] = dir === -1;
      this.keys[rightKey] = dir === 1;
      leftBtn.node.setScale(dir === -1 ? 0.92 : 1, dir === -1 ? 0.92 : 1, 1);
      rightBtn.node.setScale(dir === 1 ? 0.92 : 1, dir === 1 ? 0.92 : 1, 1);
    };
    const updateDpadFromTouch = (e: EventTouch) => {
      e.propagationStopped = true;
      const loc = e.getUILocation();
      const ui = dpadZone.getComponent(UITransform)!;
      const local = ui.convertToNodeSpaceAR({ x: loc.x, y: loc.y, z: 0 } as never);
      setDir(local.x < 0 ? -1 : 1);
    };
    dpadZone.on(Node.EventType.TOUCH_START, updateDpadFromTouch);
    dpadZone.on(Node.EventType.TOUCH_MOVE, updateDpadFromTouch);
    dpadZone.on(Node.EventType.TOUCH_END, () => setDir(0));
    dpadZone.on(Node.EventType.TOUCH_CANCEL, () => setDir(0));

    // Right-hand ergonomic thumb arc tucked neatly in the bottom control deck
    const jumpBtn = this.createTouchPadBtn('BtnJump', 82, '#F59E0B', '#FBBF24', '⬆️', '跳跃', String(KeyCode.SPACE));
    this.addWidget(jumpBtn.node, { bottom: 12, right: 18 });
    this.btnJumpLabel = jumpBtn.subLabel;

    const jBtn = this.createTouchPadBtn('BtnJ', 72, '#0EA5E9', '#38BDF8', '🛡️', '盾击', String(KeyCode.KEY_J));
    this.addWidget(jBtn.node, { bottom: 14, right: 112 });
    this.btnJIcon = jBtn.iconLabel;
    this.btnJLabel = jBtn.subLabel;

    const kBtn = this.createTouchPadBtn('BtnK', 68, '#14B8A6', '#2DD4BF', '🔦', '强光', String(KeyCode.KEY_K));
    this.addWidget(kBtn.node, { bottom: 14, right: 196 });
    this.btnKIcon = kBtn.iconLabel;
    this.btnKLabel = kBtn.subLabel;

    const swBtn = this.createUIButton(this.touchLayer, '🔄切人', 74, 38, '#1E293B', '#FBBF24', () => {
      if (this.players.length <= 1) return;
      let next = (this.activeIdx + 1) % this.players.length;
      if (this.players[next]?.ko) next = (next + 1) % this.players.length;
      this.switchChar(next);
    }, 13, '#FDE047');
    this.addWidget(swBtn.node, { bottom: 30, right: 278 });
    this.swBtnNode = swBtn.node;
  }

  private createVisualCircle(
    name: string,
    parent: Node,
    size: number,
    fillHex: string,
    strokeHex: string,
    iconText: string,
    subText: string
  ): { node: Node; iconLabel: Label; subLabel: Label } {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.addComponent(UITransform).setContentSize(size, size);
    const gfx = n.addComponent(Graphics);
    const fc = new Color().fromHEX(fillHex);
    fc.a = 165;
    gfx.fillColor = fc;
    gfx.circle(0, 0, size / 2);
    gfx.fill();
    const sc = new Color().fromHEX(strokeHex);
    sc.a = 225;
    gfx.strokeColor = sc;
    gfx.lineWidth = 2.5;
    gfx.circle(0, 0, size / 2);
    gfx.stroke();
    parent.addChild(n);

    const iconLb = this.createUILabel(n, iconText, 24, '#FFFFFF', size, 28);
    iconLb.node.setPosition(0, subText ? 8 : 0, 0);
    const subLb = this.createUILabel(n, subText, 12, '#F8FAFC', size, 18);
    subLb.node.setPosition(0, -18, 0);
    return { node: n, iconLabel: iconLb, subLabel: subLb };
  }

  private createTouchPadBtn(
    name: string,
    size: number,
    fillHex: string,
    strokeHex: string,
    iconText: string,
    subText: string,
    keyCodeStr: string
  ): { node: Node; iconLabel: Label; subLabel: Label } {
    const { node: n, iconLabel: iconLb, subLabel: subLb } = this.createVisualCircle(name, this.touchLayer, size, fillHex, strokeHex, iconText, subText);

    const press = (e: EventTouch) => {
      e.propagationStopped = true;
      n.setScale(0.92, 0.92, 1);
      if (!this.keys[keyCodeStr]) this.justPressed[keyCodeStr] = true;
      this.keys[keyCodeStr] = true;
    };
    const release = () => {
      n.setScale(1, 1, 1);
      this.keys[keyCodeStr] = false;
    };
    n.on(Node.EventType.TOUCH_START, press);
    n.on(Node.EventType.TOUCH_END, release);
    n.on(Node.EventType.TOUCH_CANCEL, release);
    return { node: n, iconLabel: iconLb, subLabel: subLb };
  }

  private buildSplashOverlay(): void {
    const { node } = this.createRoundBox(this.uiRoot, 'SplashOverlay', 780, 460, 24, '#0B1120', 252, '#334155', 220);
    this.splashOverlay = node;

    // Custom Vector Crest Logo (Shield + 3 Guardian Colors)
    const crest = new Node('CustomLogoCrest');
    crest.layer = Layers.Enum.UI_2D;
    crest.addComponent(UITransform).setContentSize(160, 140);
    crest.setPosition(0, 108, 0);
    const cg = crest.addComponent(Graphics);
    // Outer golden shield crest
    cg.fillColor = new Color().fromHEX('#1E293B');
    cg.strokeColor = new Color().fromHEX('#FBBF24');
    cg.lineWidth = 4;
    cg.moveTo(0, 62);
    cg.lineTo(54, 42);
    cg.lineTo(44, -22);
    cg.lineTo(0, -60);
    cg.lineTo(-44, -22);
    cg.lineTo(-54, 42);
    cg.close();
    cg.fill();
    cg.stroke();
    // Inner tri-color emblem arcs
    cg.fillColor = new Color().fromHEX('#38BDF8');
    cg.circle(-20, 8, 12);
    cg.fill();
    cg.fillColor = new Color().fromHEX('#2DD4BF');
    cg.circle(0, 22, 12);
    cg.fill();
    cg.fillColor = new Color().fromHEX('#FB7185');
    cg.circle(20, 8, 12);
    cg.fill();
    node.addChild(crest);

    const emblems = [
      { icon: '🛡️', col: '#38BDF8', x: -130 },
      { icon: '🧹', col: '#2DD4BF', x: 0 },
      { icon: '🍳', col: '#FB7185', x: 130 }
    ];
    this.splashIcons = [crest];
    emblems.forEach((em, i) => {
      const { node: ring } = this.createRoundBox(node, `SplashRing_${i}`, 58, 58, 29, '#1E293B', 240, em.col, 230);
      ring.setPosition(em.x, 96, 0);
      if (i === 1) ring.setPosition(0, 114, 0);
      this.createUILabel(ring, em.icon, 26, '#FFFFFF', 48, 36);
      this.splashIcons.push(ring);
    });

    this.createUILabel(node, '吉祥三宝：社区大作战', 38, '#FDE047', 680, 52).node.setPosition(0, 2, 0);
    this.createUILabel(node, 'LUCKY THREE STUDIO · 原创纯代码制作', 15, '#94A3B8', 540, 28).node.setPosition(0, -42, 0);

    // Loading progress bar track
    const barTrack = new Node('SplashBar');
    barTrack.layer = Layers.Enum.UI_2D;
    barTrack.addComponent(UITransform).setContentSize(420, 14);
    barTrack.setPosition(0, -106, 0);
    this.splashBarGfx = barTrack.addComponent(Graphics);
    node.addChild(barTrack);

    this.splashPctLabel = this.createUILabel(node, '正在集结社区守护小队... 0%', 14, '#CBD5E1', 420, 26);
    this.splashPctLabel.node.setPosition(0, -138, 0);

    this.createUIButton(node, '跳过 >>', 96, 34, '#1E293B', '#64748B', () => {
      if (this.status === 'splash') this.showTitle();
    }, 13, '#CBD5E1').node.setPosition(320, 188, 0);
  }

  private buildTitleOverlay(): void {
    const { node } = this.createRoundBox(this.uiRoot, 'TitleOverlay', 780, 460, 22, '#0F172A', 242, '#475569', 210);
    this.titleOverlay = node;

    const cards = [
      { icon: '🛡️', name: '保安·大壮', desc: '盾反 · 破门 · 强光', col: '#38BDF8' },
      { icon: '🧹', name: '保洁·秀兰', desc: '二段跳 · 清污 · 泡泡', col: '#2DD4BF' },
      { icon: '🍳', name: '保姆·桂花', desc: '滑翔 · 投喂 · 弹簧垫', col: '#FB7185' }
    ];
    cards.forEach((c, i) => {
      const { node: box } = this.createRoundBox(node, `Trio_${i}`, 220, 108, 14, '#1E293B', 225, c.col, 190);
      box.setPosition((i - 1) * 238, 138, 0);
      this.createUILabel(box, c.icon, 28, '#FFFFFF', 80, 34).node.setPosition(0, 26, 0);
      this.createUILabel(box, c.name, 16, '#F8FAFC', 200, 24).node.setPosition(0, -8, 0);
      this.createUILabel(box, c.desc, 13, '#94A3B8', 200, 20).node.setPosition(0, -32, 0);
    });

    this.createUILabel(node, '吉祥三宝：社区大作战', 34, '#FDE047', 680, 48).node.setPosition(0, 32, 0);
    this.createUILabel(
      node,
      '切换三位社区守护神，利用各自绝活配合闯关！\n破门、清污、架垫、安抚、弹反，击退捣乱分子与黑心物业机甲！',
      15,
      '#CBD5E1',
      680,
      46
    ).node.setPosition(0, -26, 0);

    this.createUIButton(node, '🚀 开始闯关', 190, 50, '#FBBF24', '#F59E0B', () => {
      this.startLevel(1);
    }, 18).node.setPosition(-205, -110, 0);

    this.createUIButton(node, '🗺️ 选择关卡', 190, 50, '#334155', '#64748B', () => {
      this.refreshLevelOverlay();
      this.levelOverlay.active = true;
    }, 18, '#F8FAFC').node.setPosition(0, -110, 0);

    this.createUIButton(node, '❓ 操作说明', 190, 50, '#334155', '#64748B', () => {
      this.helpOverlay.active = true;
    }, 18, '#F8FAFC').node.setPosition(205, -110, 0);

    this.createUILabel(
      node,
      '📱 手机横屏：左手滑动方向  |  右手 跳跃 / 主技 / 特技 / 切人',
      13,
      '#94A3B8',
      700,
      24
    ).node.setPosition(0, -178, 0);
  }

  private buildLevelOverlay(): void {
    const { node } = this.createRoundBox(this.uiRoot, 'LevelOverlay', 840, 500, 20, '#0F172A', 248, '#475569', 220);
    this.levelOverlay = node;
    this.createUILabel(node, '🗺️ 选择关卡', 26, '#F8FAFC', 400, 44).node.setPosition(0, 198, 0);
    this.createUIButton(node, '返回', 130, 42, '#334155', '#64748B', () => {
      this.levelOverlay.active = false;
    }, 16, '#F8FAFC').node.setPosition(0, -198, 0);
    this.levelOverlay.active = false;
  }

  private refreshLevelOverlay(): void {
    this.levelOverlay.children
      .filter((c) => c.name.startsWith('LevelCard_'))
      .forEach((c) => c.destroy());

    LEVELS.forEach((lv, i) => {
      const stars = this.progress.stars[lv.id] || 0;
      const starText = stars > 0 ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars) : '未通关';
      const col = i % 3;
      const row = Math.floor(i / 3);

      const { node: card } = this.createRoundBox(
        this.levelOverlay,
        `LevelCard_${lv.id}`,
        250,
        136,
        14,
        '#1E293B',
        235,
        stars > 0 ? '#FBBF24' : '#475569',
        180
      );
      card.setPosition((col - 1) * 266, 92 - row * 152, 0);
      const btn = card.addComponent(Button);
      btn.transition = Button.Transition.SCALE;
      card.on(Button.EventType.CLICK, () => this.startLevel(lv.id));

      const titleLb = this.createUILabel(card, lv.name, 15, '#F8FAFC', 224, 24);
      titleLb.horizontalAlign = Label.HorizontalAlign.LEFT;
      titleLb.node.setPosition(0, 44, 0);

      const subLb = this.createUILabel(card, lv.subtitle, 12, '#94A3B8', 224, 52);
      subLb.horizontalAlign = Label.HorizontalAlign.LEFT;
      subLb.verticalAlign = Label.VerticalAlign.TOP;
      subLb.overflow = Label.Overflow.RESIZE_HEIGHT;
      subLb.node.setPosition(0, 6, 0);

      const starLb = this.createUILabel(card, starText, 13, '#FBBF24', 120, 22);
      starLb.horizontalAlign = Label.HorizontalAlign.LEFT;
      starLb.node.setPosition(-52, -46, 0);

      const goLb = this.createUILabel(card, '进入 ➡️', 13, '#FBBF24', 90, 22);
      goLb.horizontalAlign = Label.HorizontalAlign.RIGHT;
      goLb.node.setPosition(66, -46, 0);
    });
  }

  private buildResultOverlay(): void {
    const { node } = this.createRoundBox(this.uiRoot, 'ResultOverlay', 560, 380, 20, '#0F172A', 245, '#475569', 200);
    this.resultOverlay = node;
    this.resultTitleLabel = this.createUILabel(node, '关卡完成！', 30, '#2DD4BF', 480, 44);
    this.resultTitleLabel.node.setPosition(0, 120, 0);
    this.resultStarsLabel = this.createUILabel(node, '⭐⭐⭐', 36, '#FDE047', 300, 50);
    this.resultStarsLabel.node.setPosition(0, 55, 0);
    this.resultStatsLabel = this.createUILabel(node, '', 18, '#E2E8F0', 460, 40);
    this.resultStatsLabel.node.setPosition(0, -10, 0);

    const next = this.createUIButton(node, '➡️ 下一关', 160, 48, '#FBBF24', '#F59E0B', () => {
      this.startLevel(this.currentLevelId + 1);
    }, 18);
    next.node.setPosition(-95, -110, 0);
    this.nextLevelBtn = next.node;

    this.createUIButton(node, '🔄 重玩', 140, 48, '#334155', '#64748B', () => {
      this.startLevel(this.currentLevelId);
    }, 18, '#F8FAFC').node.setPosition(95, -110, 0);

    this.resultOverlay.active = false;
  }

  private buildHelpOverlay(): void {
    const { node } = this.createRoundBox(this.uiRoot, 'HelpOverlay', 820, 460, 20, '#0F172A', 248, '#475569', 220);
    this.helpOverlay = node;
    this.createUILabel(node, '📖 吉祥三宝操作与配合指南', 26, '#FDE047', 600, 40).node.setPosition(0, 180, 0);

    const items = [
      { title: '🛡️ 保安·大壮', body: '主技: 盾击破门/反弹激光\n特技: 强光震慑敌人\n被动: 重压机关/刷门禁卡', col: '#38BDF8' },
      { title: '🧹 保洁·秀兰', body: '跳跃: 灵活二段跳\n主技: 旋风拖把清理污渍\n特技: 泡泡困敌/空中踩跳', col: '#2DD4BF' },
      { title: '🍳 保姆·桂花', body: '长按跳: 撑伞空中滑翔\n主技: 热包子回血/安抚/打怪\n特技: 放置高弹力弹簧垫', col: '#FB7185' }
    ];
    items.forEach((it, i) => {
      const { node: card } = this.createRoundBox(node, `HelpCard_${i}`, 240, 210, 14, '#1E293B', 230, it.col, 190);
      card.setPosition((i - 1) * 260, 20, 0);
      this.createUILabel(card, it.title, 18, it.col, 220, 28).node.setPosition(0, 72, 0);
      this.createUILabel(card, it.body, 14, '#E2E8F0', 220, 120).node.setPosition(0, -15, 0);
    });

    this.createUILabel(node, '💡 踩重型机关时点击顶部「🤝跟随」切换为原地待命即可留住队友！', 14, '#FBBF24', 760, 28).node.setPosition(0, -118, 0);
    this.createUIButton(node, '知道了！', 160, 44, '#FBBF24', '#F59E0B', () => {
      this.helpOverlay.active = false;
    }, 17).node.setPosition(0, -172, 0);
    this.helpOverlay.active = false;
  }

  private showSplash(): void {
    this.status = 'splash';
    this.splashTimer = 0;
    this.splashOverlay.active = true;
    this.titleOverlay.active = false;
    this.levelOverlay.active = false;
    this.resultOverlay.active = false;
    this.helpOverlay.active = false;
    this.hudLayer.active = false;
    this.touchLayer.active = false;
  }

  private showTitle(): void {
    this.status = 'menu';
    this.splashOverlay.active = false;
    this.titleOverlay.active = true;
    this.levelOverlay.active = false;
    this.resultOverlay.active = false;
    this.helpOverlay.active = false;
    this.hudLayer.active = false;
    this.touchLayer.active = false;
  }

  public startLevel(levelId: number): void {
    const def = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.currentLevelId = def.id;
    this.level = JSON.parse(JSON.stringify(def));
    this.status = 'playing';
    this.time = 0;
    this.score = 0;
    this.activeIdx = 0;
    this.followMode = true;
    this.camX = 0;
    this.weather = this.level.weather || 'sunny';
    this.weatherTimer = 32;
    this.cushions = [];
    this.bubbles = [];
    this.projectiles = [];
    this.particles = [];
    this.floatTexts = [];

    const activeDefs = this.level.soloChar !== undefined ? [CHAR_DEFS[this.level.soloChar]] : CHAR_DEFS;
    this.players = activeDefs.map((d, i) => {
      const sp = this.level.spawns[i] || this.level.spawns[0];
      return {
        ...d,
        x: sp.x,
        y: sp.y,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: d.maxHp,
        ko: false,
        onGround: false,
        jumpsLeft: d.maxJumps,
        gliding: false,
        flashlightOn: d.key === 'baoan',
        invuln: 0,
        speedBoost: 0,
        slipTimer: 0,
        actionTimer: 0,
        actionCd: 0,
        specialCd: 0,
        coyoteTimer: 0,
        jumpBuffer: 0,
        animTime: 0,
        speech: '',
        speechTimer: 0
      };
    });

    this.enemies = this.level.enemies.map((e) => ({
      ...e,
      spawnX: e.x,
      spawnY: e.y,
      w: e.kind === 'boss' ? 104 : e.kind === 'drone' ? 38 : 36,
      h: e.kind === 'boss' ? 120 : e.kind === 'drone' ? 32 : 44,
      vx: e.kind === 'boss' ? 75 : 65,
      vy: 0,
      facing: -1,
      maxHp: e.hp,
      stunTimer: 0,
      bubbledTimer: 0,
      attackCd: e.kind === 'boss' ? 1.8 : 2.2,
      slamCd: 5.0,
      summonCd: 7.0,
      hitFlash: 0,
      dead: false
    }));

    this.splashOverlay.active = false;
    this.titleOverlay.active = false;
    this.levelOverlay.active = false;
    this.resultOverlay.active = false;
    this.helpOverlay.active = false;
    this.hudLayer.active = true;
    this.touchLayer.active = true;
    this.followBtnNode.active = this.players.length > 1;
    this.swBtnNode.active = this.players.length > 1;
    this.layoutTopUtilityButtons();
    this.followBtnLabel.string = '🤝跟随';
    this.updateWeatherLabel();
    AudioSynth.playBgm(this.level.theme);
    this.syncHUD();
  }

  private layoutTopUtilityButtons(): void {
    const btns = [
      { node: this.homeBtnNode, w: 52 },
      { node: this.helpBtnNode, w: 52 },
      { node: this.levelsBtnNode, w: 56 },
      { node: this.restartBtnNode, w: 56 },
      ...(this.followBtnNode.active ? [{ node: this.followBtnNode, w: 56 }] : []),
      { node: this.muteBtnNode, w: 56 },
      { node: this.weatherBtnNode, w: 56 }
    ];
    let rightOffset = 8;
    for (const b of btns) {
      const wg = b.node.getComponent(Widget);
      if (wg) {
        wg.right = rightOffset;
        wg.updateAlignment();
      }
      rightOffset += b.w + 4;
    }
    const swg = this.statusBoxNode.getComponent(Widget);
    if (swg) {
      swg.right = rightOffset + 4;
      swg.updateAlignment();
    }
  }

  private switchChar(idx: number): void {
    if (this.status !== 'playing' || idx < 0 || idx >= this.players.length || this.players[idx].ko) return;
    if (this.activeIdx !== idx) {
      this.activeIdx = idx;
      AudioSynth.switchChar();
      this.syncHUD();
    }
  }

  private toggleFollow(): void {
    this.followMode = !this.followMode;
    this.followBtnLabel.string = this.followMode ? '🤝跟随' : '🛑待命';
  }

  private cycleWeather(manual = false): void {
    const order: WeatherType[] = ['sunny', 'cloudy', 'rain', 'snow'];
    const next = order[(order.indexOf(this.weather) + 1) % order.length];
    this.weather = next;
    this.weatherTimer = 32;
    this.updateWeatherLabel();
    const active = this.players[this.activeIdx];
    if (active) {
      const msgMap: Record<WeatherType, string> = {
        sunny: '☀️ 天气转晴！',
        cloudy: '☁️ 多云转阴...',
        rain: '⛈️ 暴雨来袭！',
        snow: '❄️ 下雪啦！(地面微滑)'
      };
      this.addFloatText(active.x + 20, active.y - 36, msgMap[next], '#FDE047');
    }
    if (manual) AudioSynth.switchChar();
  }

  private updateWeatherLabel(): void {
    const map: Record<WeatherType, string> = {
      sunny: '☀️晴天',
      cloudy: '☁️多云',
      rain: '⛈️暴雨',
      snow: '❄️雪天'
    };
    if (this.weatherBtnLabel) this.weatherBtnLabel.string = map[this.weather];
  }

  update(dt: number): void {
    const clampedDt = Math.min(0.033, dt);
    if (this.status === 'splash') {
      this.splashTimer += clampedDt;
      const dur = 2.2;
      const pct = Math.min(1, this.splashTimer / dur);
      if (this.splashBarGfx) {
        this.splashBarGfx.clear();
        this.splashBarGfx.fillColor = new Color().fromHEX('#1E293B');
        this.splashBarGfx.roundRect(-210, -7, 420, 14, 7);
        this.splashBarGfx.fill();
        this.splashBarGfx.fillColor = new Color().fromHEX('#FBBF24');
        this.splashBarGfx.roundRect(-210, -7, Math.max(14, 420 * pct), 14, 7);
        this.splashBarGfx.fill();
      }
      this.splashPctLabel.string = `正在集结社区守护小队... ${Math.round(pct * 100)}%`;
      this.splashIcons.forEach((ic, idx) => {
        const s = 1 + Math.sin(this.splashTimer * 5 + idx * 1.1) * 0.08;
        ic.setScale(s, s, 1);
      });
      if (this.splashTimer >= dur) {
        this.showTitle();
      }
      this.justPressed = {};
      return;
    }
    if (this.status === 'playing') {
      this.time += clampedDt;
      this.weatherTimer -= clampedDt;
      if (this.weatherTimer <= 0) {
        this.cycleWeather(false);
      }
      this.updatePlayers(clampedDt);
      this.updatePlatesAndGates();
      this.updateBubbles(clampedDt);
      this.updateCushions(clampedDt);
      this.updateSprings(clampedDt);
      this.updateProjectiles(clampedDt);
      this.updateEnemies(clampedDt);
      this.updateParticlesAndText(clampedDt);
      this.updateCamera(clampedDt);
      this.checkWinLose();
      this.worldView.render(
        this.level,
        this.players,
        this.enemies,
        this.cushions,
        this.bubbles,
        this.projectiles,
        this.particles,
        this.floatTexts,
        this.camX,
        this.time,
        this.activeIdx,
        this.weather
      );
      this.syncHUD();
    }
    this.justPressed = {};
  }

  private isDown(code: KeyCode): boolean { return !!this.keys[String(code)]; }
  private isJust(code: KeyCode): boolean { return !!this.justPressed[String(code)]; }

  private updatePlayers(dt: number): void {
    const active = this.players[this.activeIdx];
    this.players.forEach((p, idx) => {
      if (p.invuln > 0) p.invuln -= dt;
      if (p.speedBoost > 0) p.speedBoost -= dt;
      if (p.slipTimer > 0) p.slipTimer -= dt;
      if (p.actionTimer > 0) p.actionTimer -= dt;
      if (p.actionCd > 0) p.actionCd -= dt;
      if (p.specialCd > 0) p.specialCd -= dt;
      if (p.coyoteTimer > 0) p.coyoteTimer -= dt;
      if (p.jumpBuffer > 0) p.jumpBuffer -= dt;
      if (p.speechTimer > 0) p.speechTimer -= dt;

      if (p.ko) {
        p.vx *= 0.85;
        this.applyPhysics(p, dt);
        return;
      }

      let moveDir = 0;
      let wantJump = false;
      let holdJump = false;

      if (idx === this.activeIdx) {
        if (this.isDown(KeyCode.KEY_A) || this.isDown(KeyCode.ARROW_LEFT)) moveDir -= 1;
        if (this.isDown(KeyCode.KEY_D) || this.isDown(KeyCode.ARROW_RIGHT)) moveDir += 1;
        wantJump = this.isJust(KeyCode.KEY_W) || this.isJust(KeyCode.ARROW_UP) || this.isJust(KeyCode.SPACE);
        holdJump = this.isDown(KeyCode.KEY_W) || this.isDown(KeyCode.ARROW_UP) || this.isDown(KeyCode.SPACE);
        if (this.isJust(KeyCode.KEY_J) || this.isJust(KeyCode.KEY_Z)) this.triggerPrimary(p);
        if (this.isJust(KeyCode.KEY_K) || this.isJust(KeyCode.KEY_X)) this.triggerSpecial(p);
      } else if (this.followMode && !active.ko) {
        const targetX = Math.max(24, active.x - active.facing * (45 + idx * 24));
        const dx = targetX - p.x;
        if (Math.abs(dx) > 26) moveDir = dx > 0 ? 1 : -1;
        if (p.onGround && active.y < p.y - 52 && Math.abs(active.x - p.x) < 220) wantJump = true;
        holdJump = p.canGlide && p.vy > 40 && active.y < p.y + 30;

        // Active Partner Cooperative AI (not just passive following!)
        if (p.actionCd <= 0) {
          if (p.key === 'baoan') {
            const nearThreat =
              this.enemies.some((e) => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 95) ||
              this.projectiles.some((pr) => !pr.fromPlayer && Math.hypot(pr.x - (p.x + p.w / 2), pr.y - (p.y + p.h / 2)) < 90);
            if (nearThreat) this.triggerPrimary(p);
          } else if (p.key === 'baojie') {
            const nearSpill = this.level.spills.some(
              (sp) => !sp.cleaned && Math.abs(sp.x + sp.w / 2 - (p.x + p.w / 2)) < 90 && Math.abs(sp.y - (p.y + p.h)) < 40
            );
            if (nearSpill) this.triggerPrimary(p);
          } else if (p.key === 'baomu') {
            const hurtAlly = this.players.some((pl) => pl !== p && (pl.ko || pl.hp <= 2));
            const nearNpc = this.level.npcs.some((n) => !n.calmed && Math.hypot(n.x - p.x, n.y - p.y) < 105);
            if (hurtAlly || nearNpc) {
              this.triggerPrimary(p);
              p.actionCd = 2.2;
            }
          }
        }
      }

      if (moveDir !== 0) {
        p.facing = moveDir;
        const boost = p.speedBoost > 0 ? 1.35 : 1;
        p.vx = moveDir * p.speed * boost * (p.slipTimer > 0 ? 1.35 : 1);
        p.animTime += dt;
      } else {
        const friction = (p.slipTimer > 0 || this.weather === 'snow') ? 0.88 : 0.72;
        p.vx *= friction;
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }

      const windVal = this.level.wind || (this.weather === 'rain' ? -22 : 0);
      if (!p.onGround && windVal) p.vx += windVal * dt * 2.2;

      if (wantJump) p.jumpBuffer = 0.12;

      if (p.jumpBuffer > 0 && (p.onGround || p.coyoteTimer > 0 || p.jumpsLeft > 0)) {
        p.vy = p.jumpVel;
        const wasAir = !p.onGround && p.coyoteTimer <= 0;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
        if (wasAir && p.maxJumps > 1) {
          AudioSynth.doubleJump();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#2DD4BF', 8);
        } else {
          AudioSynth.jump();
        }
      }

      p.gliding = p.canGlide && !p.onGround && holdJump && p.vy > 0;
      this.applyPhysics(p, dt);
      if (p.onGround) p.coyoteTimer = 0.12;
      if (p.gliding && p.vy > 115) p.vy = 115;

      if (p.y > VIEW_H + 40) {
        this.damagePlayer(p, 1);
        p.x = Math.max(40, active.ko ? this.level.spawns[idx].x : active.x);
        p.y = Math.max(80, active.ko ? 300 : active.y - 60);
        p.vy = 0;
      }

      if (p.key === 'baoan') {
        for (const tm of this.level.terminals) {
          if (!tm.activated && Math.abs(p.x + p.w / 2 - tm.x) < 34 && Math.abs(p.y + p.h - (tm.y + 48)) < 48) {
            tm.activated = true;
            AudioSynth.unlock();
            this.say(p, '门禁已刷卡！');
            this.addFloatText(tm.x, tm.y - 14, '🔓 门禁解锁!', '#38BDF8');
            this.score += 100;
          }
        }
      }

      for (const sp of this.level.spills) {
        if (sp.cleaned) continue;
        if (p.x + p.w > sp.x + 6 && p.x < sp.x + sp.w - 6 && Math.abs(p.y + p.h - sp.y) < 16) {
          if (sp.kind === 'sludge' && p.invuln <= 0) {
            this.damagePlayer(p, 1);
            p.vy = -260;
          } else if (p.slipTimer <= 0) {
            p.slipTimer = 0.45;
          }
        }
      }

      for (const st of this.level.stars) {
        if (!st.collected && Math.hypot(p.x + p.w / 2 - st.x, p.y + p.h / 2 - st.y) < 32) {
          st.collected = true;
          this.score += 150;
          AudioSynth.star();
          this.spawnParticles(st.x, st.y, '#FDE047', 10);
          this.addFloatText(st.x, st.y - 12, '⭐ +150', '#FDE047');
        }
      }

      if (this.level.items) {
        for (const it of this.level.items) {
          if (!it.collected && Math.hypot(p.x + p.w / 2 - it.x, p.y + p.h / 2 - it.y) < 34) {
            it.collected = true;
            this.score += 80;
            if (it.kind === 'coffee') {
              p.speedBoost = 6.0;
              AudioSynth.star();
              this.spawnParticles(it.x, it.y, '#F59E0B', 12);
              this.addFloatText(it.x, it.y - 16, '☕ 提神加速 6秒!', '#FDE047');
            } else if (it.kind === 'bento') {
              for (const pl of this.players) {
                pl.ko = false;
                pl.hp = Math.min(pl.maxHp, pl.hp + 2);
              }
              AudioSynth.heal();
              this.spawnParticles(it.x, it.y, '#FB7185', 14);
              this.addFloatText(it.x, it.y - 16, '🍱 全队 +2 ❤️', '#22C55E');
            } else if (it.kind === 'shield') {
              p.invuln = 3.5;
              AudioSynth.unlock();
              this.spawnParticles(it.x, it.y, '#38BDF8', 14);
              this.addFloatText(it.x, it.y - 16, '🛡️ 护盾 3.5秒!', '#38BDF8');
            } else {
              this.score += 120;
              AudioSynth.whistle();
              this.spawnParticles(it.x, it.y, '#FDE047', 16);
              for (const e of this.enemies) {
                if (!e.dead && Math.hypot(e.x - it.x, e.y - it.y) < 320) e.stunTimer = 3.0;
              }
              this.addFloatText(it.x, it.y - 16, '⚡ 全场震慑 +200!', '#FEF08A');
            }
          }
        }
      }
    });
  }

  private applyPhysics(ent: PlayerState, dt: number): void {
    ent.vy = Math.min(860, ent.vy + GRAVITY * dt);
    ent.x = Math.max(0, Math.min(this.level.worldWidth - ent.w, ent.x + ent.vx * dt));

    const solids = [
      ...this.level.platforms.filter((p) => p.type !== 'oneway'),
      ...this.level.gates.filter((g) => !g.open)
    ];
    for (const s of solids) {
      if (this.overlaps(ent, s)) {
        if (ent.vx > 0) ent.x = s.x - ent.w;
        else if (ent.vx < 0) ent.x = s.x + s.w;
        ent.vx = 0;
      }
    }

    const prevBottom = ent.y + ent.h;
    ent.y += ent.vy * dt;
    ent.onGround = false;

    for (const p of this.level.platforms) {
      if (p.type === 'oneway') {
        if (ent.vy >= 0 && prevBottom <= p.y + 8 && this.overlaps(ent, p)) {
          ent.y = p.y - ent.h;
          ent.vy = 0;
          ent.onGround = true;
        }
      } else if (this.overlaps(ent, p)) {
        if (ent.vy >= 0) { ent.y = p.y - ent.h; ent.vy = 0; ent.onGround = true; }
        else { ent.y = p.y + p.h; ent.vy = 0; }
      }
    }
    if (ent.onGround) ent.jumpsLeft = ent.maxJumps;
  }

  private triggerPrimary(p: PlayerState): void {
    if (p.actionCd > 0) return;
    p.actionTimer = 0.28;
    p.actionCd = 0.36;

    if (p.key === 'baoan') {
      AudioSynth.shield();
      p.invuln = Math.max(p.invuln, 0.25);
      this.say(p, '吃我一盾！');
      const box = { x: p.facing > 0 ? p.x + p.w - 4 : p.x - 64, y: p.y - 6, w: 68, h: p.h + 12 };
      for (const g of this.level.gates) {
        if (!g.open && g.cracked && this.overlaps(box, g)) {
          g.open = true;
          this.score += 100;
          AudioSynth.breakWall();
          this.spawnParticles(g.x + g.w / 2, g.y + g.h / 2, '#D97706', 14);
          this.addFloatText(g.x, g.y, '💥 破门!', '#FBBF24');
        }
      }
      for (const e of this.enemies) {
        if (!e.dead && this.overlaps(box, e)) this.damageEnemy(e, 1, p.facing * 260);
      }
      for (const pr of this.projectiles) {
        if (!pr.fromPlayer && Math.hypot(pr.x - (box.x + box.w / 2), pr.y - (box.y + box.h / 2)) < 54) {
          pr.fromPlayer = true;
          pr.vx = -pr.vx * 1.5;
          this.score += 60;
          this.addFloatText(pr.x, pr.y - 12, '🛡️ 盾反!', '#38BDF8');
        }
      }
    } else if (p.key === 'baojie') {
      AudioSynth.mop();
      this.say(p, '清扫干净！');
      if (Math.abs(p.vx) > 20) p.vx += p.facing * 75;
      this.spawnParticles(p.x + p.w / 2 + p.facing * 20, p.y + p.h - 10, '#2DD4BF', 8);
      const box = { x: p.x - 36, y: p.y - 6, w: p.w + 72, h: p.h + 18 };
      for (const sp of this.level.spills) {
        if (!sp.cleaned && this.overlaps(box, { x: sp.x, y: sp.y - 10, w: sp.w, h: 24 })) {
          sp.cleaned = true;
          this.score += 80;
          this.spawnParticles(sp.x + sp.w / 2, sp.y, '#2DD4BF', 12);
          this.addFloatText(sp.x + sp.w / 2, sp.y - 14, '✨ 清理 +80', '#2DD4BF');
        }
      }
      for (const e of this.enemies) {
        if (!e.dead && this.overlaps(box, e)) this.damageEnemy(e, 1, p.facing * 220);
      }
      this.projectiles = this.projectiles.filter(
        (pr) => pr.fromPlayer || Math.hypot(pr.x - (p.x + p.w / 2), pr.y - (p.y + p.h / 2)) > 58
      );
    } else {
      AudioSynth.heal();
      this.say(p, '吃口热乎的！');
      const panBox = { x: p.facing > 0 ? p.x + p.w - 6 : p.x - 50, y: p.y - 4, w: 56, h: p.h + 8 };
      for (const e of this.enemies) {
        if (!e.dead && this.overlaps(panBox, e)) {
          this.damageEnemy(e, 1, p.facing * 180);
        }
      }
      this.projectiles.push({
        kind: 'dumpling',
        fromPlayer: true,
        x: p.x + p.w / 2 + p.facing * 18,
        y: p.y + 18,
        vx: p.facing * 350,
        vy: -120,
        r: 11,
        life: 1.6
      });
      for (const n of this.level.npcs) {
        if (!n.calmed && Math.hypot(p.x + p.w / 2 - n.x, p.y + p.h / 2 - n.y) < 110) {
          n.calmed = true;
          this.score += 150;
          if (p.hp < p.maxHp) {
            p.hp++;
            this.addFloatText(p.x + p.w / 2, p.y - 24, '+1 ❤️', '#22C55E');
          }
          this.spawnParticles(n.x, n.y, '#22C55E', 14);
          this.addFloatText(n.x, n.y - 24, n.msg, '#22C55E');
        }
      }
    }
  }

  private triggerSpecial(p: PlayerState): void {
    if (p.specialCd > 0) return;
    if (p.key === 'baoan') {
      p.specialCd = 1.6;
      AudioSynth.whistle();
      this.say(p, '站住别动！');
      this.spawnParticles(p.x + p.w / 2, p.y + 14, '#FDE047', 12);
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 230) {
          e.stunTimer = 2.4;
          this.addFloatText(e.x + e.w / 2, e.y - 10, '⚡ 震慑!', '#FDE047');
        }
      }
    } else if (p.key === 'baojie') {
      p.specialCd = 0.65;
      AudioSynth.bubble();
      this.say(p, '泡泡发射！');
      this.bubbles.push({ x: p.x + p.w / 2 + p.facing * 20, y: p.y + 20, vx: p.facing * 250, vy: -20, r: 22, life: 5.5 });
    } else {
      p.specialCd = 0.85;
      AudioSynth.bounce();
      this.say(p, '垫好弹簧垫！');
      if (this.cushions.length >= 2) this.cushions.shift();
      this.cushions.push({
        x: Math.max(10, Math.min(this.level.worldWidth - 64, p.x + p.facing * 38)),
        y: p.y + p.h - 16,
        w: 54,
        h: 16,
        bounceAnim: 0
      });
    }
  }

  private updatePlatesAndGates(): void {
    for (const pl of this.level.plates) {
      pl.pressed = this.players.some(
        (p) => !p.ko && (!pl.heavyOnly || p.heavy) && p.x + p.w > pl.x && p.x < pl.x + pl.w && Math.abs(p.y + p.h - pl.y) < 18
      );
    }
    for (const g of this.level.gates) {
      if (g.cracked || g.open) continue;
      if (g.requiresPlate) {
        const pl = this.level.plates.find((x) => x.id === g.requiresPlate);
        if (pl && pl.pressed) {
          g.open = true;
          AudioSynth.unlock();
          this.addFloatText(pl.x + pl.w / 2, pl.y - 22, '🔓 重压机关已开启!', '#22C55E');
        }
      } else if (g.requiresTerminal) {
        const tm = this.level.terminals.find((x) => x.id === g.requiresTerminal);
        if (tm && tm.activated) {
          g.open = true;
        }
      }
    }
  }

  private updateBubbles(dt: number): void {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.96;
      b.vy = Math.sin(this.time * 4 + i) * 14;
      for (const e of this.enemies) {
        if (!e.dead && e.kind !== 'boss' && e.bubbledTimer <= 0 && Math.hypot(b.x - (e.x + e.w / 2), b.y - (e.y + e.h / 2)) < b.r + 18) {
          e.bubbledTimer = 4.0;
          b.life = 0;
          break;
        }
      }
      for (const p of this.players) {
        if (!p.ko && p.vy > 0 && Math.hypot(p.x + p.w / 2 - b.x, p.y + p.h - (b.y - b.r * 0.4)) < b.r + 14) {
          p.vy = -590;
          p.jumpsLeft = p.maxJumps;
          AudioSynth.bounce();
          b.life = 0;
        }
      }
      if (b.life <= 0) this.bubbles.splice(i, 1);
    }
  }

  private updateCushions(dt: number): void {
    for (const c of this.cushions) {
      if (c.bounceAnim > 0) c.bounceAnim -= dt;
      for (const p of this.players) {
        if (!p.ko && p.vy >= 0 && this.overlaps(p, { x: c.x, y: c.y - 6, w: c.w, h: c.h + 10 })) {
          p.vy = -830;
          p.onGround = false;
          p.jumpsLeft = p.maxJumps;
          c.bounceAnim = 0.22;
          this.spawnParticles(c.x + c.w / 2, c.y, '#FB7185', 8);
          AudioSynth.bounce();
        }
      }
    }
  }

  private updateSprings(dt: number): void {
    if (!this.level.springs) return;
    for (const sp of this.level.springs) {
      if (sp.bounceAnim && sp.bounceAnim > 0) sp.bounceAnim -= dt;
      for (const p of this.players) {
        if (!p.ko && p.vy >= 0 && this.overlaps(p, { x: sp.x, y: sp.y - 6, w: sp.w, h: 22 })) {
          p.vy = -830;
          p.onGround = false;
          p.jumpsLeft = p.maxJumps;
          sp.bounceAnim = 0.22;
          this.spawnParticles(sp.x + sp.w / 2, sp.y, '#FDE047', 10);
          AudioSynth.bounce();
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.kind === 'dumpling') pr.vy += 450 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.kind === 'dumpling') {
        for (const p of this.players) {
          if (Math.hypot(pr.x - (p.x + p.w / 2), pr.y - (p.y + p.h / 2)) < 26 && (p.ko || p.hp < p.maxHp)) {
            p.ko = false;
            p.hp = Math.min(p.maxHp, p.hp + 1);
            AudioSynth.heal();
            this.addFloatText(p.x + p.w / 2, p.y - 12, '🥟 +1 HP', '#22C55E');
            pr.life = 0;
            break;
          }
        }
        if (pr.life > 0) {
          for (const n of this.level.npcs) {
            if (!n.calmed && Math.hypot(pr.x - n.x, pr.y - n.y) < 34) {
              n.calmed = true;
              this.score += 150;
              this.spawnParticles(n.x, n.y, '#22C55E', 14);
              this.addFloatText(n.x, n.y - 24, n.msg, '#22C55E');
              pr.life = 0;
              break;
            }
          }
        }
        if (pr.life > 0) {
          for (const e of this.enemies) {
            if (!e.dead && this.overlaps({ x: pr.x - 10, y: pr.y - 10, w: 20, h: 20 }, e)) {
              this.damageEnemy(e, 1, Math.sign(pr.vx) * 180);
              this.addFloatText(pr.x, pr.y - 14, '🥟 烫到啦!', '#FB7185');
              pr.life = 0;
              break;
            }
          }
        }
      } else if (pr.fromPlayer) {
        for (const e of this.enemies) {
          if (!e.dead && this.overlaps({ x: pr.x - 8, y: pr.y - 8, w: 16, h: 16 }, e)) {
            this.damageEnemy(e, 2, Math.sign(pr.vx) * 200);
            pr.life = 0;
            break;
          }
        }
      } else {
        for (const p of this.players) {
          if (!p.ko && p.invuln <= 0 && this.overlaps({ x: pr.x - 6, y: pr.y - 6, w: 12, h: 12 }, p)) {
            this.damagePlayer(p, 1);
            pr.life = 0;
            break;
          }
        }
      }
      if (pr.life <= 0) this.projectiles.splice(i, 1);
    }
  }

  private updateEnemies(dt: number): void {
    const active = this.players[this.activeIdx];
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.bubbledTimer > 0) { e.bubbledTimer -= dt; continue; }
      if (e.stunTimer > 0) { e.stunTimer -= dt; continue; }
      e.x += e.vx * dt;
      if (e.kind === 'boss') {
        const enraged = e.hp <= e.maxHp * 0.5;
        const speed = enraged ? 120 : 75;
        e.vx = Math.sign(e.vx || -1) * speed;
        if (e.x < 640) { e.x = 640; e.vx = speed; }
        else if (e.x > 1180) { e.x = 1180; e.vx = -speed; }

        // Boss vertical jump-slam physics
        if (e.y < 440 || e.vy !== 0) {
          e.vy += GRAVITY * dt;
          e.y += e.vy * dt;
          if (e.y >= 440) {
            e.y = 440;
            e.vy = 0;
            AudioSynth.breakWall();
            this.spawnParticles(e.x + e.w / 2, 556, '#EF4444', 14);
            if (this.level.spills.filter((s) => !s.cleaned).length < 4) {
              this.level.spills.push({ x: e.x - 10, y: 552, w: 110, kind: 'sludge', cleaned: false });
            }
          }
        }

        e.slamCd -= dt;
        if (e.slamCd <= 0 && e.y >= 440) {
          e.slamCd = enraged ? 3.8 : 5.5;
          e.vy = -460;
        }

        e.summonCd -= dt;
        if (e.summonCd <= 0) {
          e.summonCd = enraged ? 7.0 : 9.5;
          const dronesAlive = this.enemies.filter((x) => !x.dead && x.kind === 'drone').length;
          if (dronesAlive < 2) {
            this.enemies.push({
              kind: 'drone',
              x: e.x + 20,
              y: 340,
              spawnX: 850,
              spawnY: 340,
              w: 38,
              h: 32,
              vx: -85,
              vy: 0,
              facing: -1,
              patrolW: 480,
              hp: 2,
              maxHp: 2,
              stunTimer: 0,
              bubbledTimer: 0,
              attackCd: 2.0,
              slamCd: 0,
              summonCd: 0,
              hitFlash: 0,
              dead: false
            });
            this.addFloatText(e.x + e.w / 2, e.y - 16, '🤖 召唤无人机!', '#F97316');
          }
        }

        e.attackCd -= dt;
        if (e.attackCd <= 0) {
          e.attackCd = enraged ? 1.35 : 1.95;
          const dir = active.x < e.x ? -1 : 1;
          const vyList = enraged ? [-75, 0, 75] : [0];
          for (const svy of vyList) {
            this.projectiles.push({
              kind: 'laser',
              fromPlayer: false,
              x: e.x + (dir < 0 ? 0 : e.w),
              y: e.y + 42,
              vx: dir * (enraged ? 330 : 290),
              vy: svy,
              r: 9,
              life: 3.5
            });
          }
        }
      } else {
        if (e.x < e.spawnX - e.patrolW / 2) { e.x = e.spawnX - e.patrolW / 2; e.vx = Math.abs(e.vx); }
        else if (e.x > e.spawnX + e.patrolW / 2) { e.x = e.spawnX + e.patrolW / 2; e.vx = -Math.abs(e.vx); }
        if (e.kind === 'drone') {
          e.attackCd -= dt;
          if (e.attackCd <= 0 && Math.abs(active.x - e.x) < 420) {
            e.attackCd = 2.4;
            this.projectiles.push({
              kind: 'laser',
              fromPlayer: false,
              x: e.x + e.w / 2,
              y: e.y + e.h / 2,
              vx: (active.x < e.x ? -1 : 1) * 260,
              vy: 0,
              r: 6,
              life: 2.5
            });
          }
        }
      }
      for (const p of this.players) {
        if (!p.ko && p.invuln <= 0 && this.overlaps(p, e)) {
          this.damagePlayer(p, 1);
          p.vy = -280;
        }
      }
    }
  }

  private damageEnemy(e: EnemyState, dmg: number, knockX: number): void {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    if (e.kind !== 'boss') e.x += knockX * 0.08;
    this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#F97316', 8);
    if (e.hp <= 0) {
      e.dead = true;
      this.score += e.kind === 'boss' ? 1000 : 120;
      AudioSynth.breakWall();
      this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#EF4444', 18);
      this.addFloatText(e.x + e.w / 2, e.y, e.kind === 'boss' ? '🏆 Boss 击破!' : '💥 击退!', '#FBBF24');
    }
  }

  private damagePlayer(p: PlayerState, dmg: number): void {
    if (p.invuln > 0 || p.ko) return;
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = 1.1;
    AudioSynth.hurt();
    this.addFloatText(p.x + p.w / 2, p.y - 10, `-${dmg} ❤️`, '#EF4444');
    if (p.hp <= 0) {
      p.ko = true;
      if (this.players[this.activeIdx] === p) {
        const alive = this.players.findIndex((pl) => !pl.ko);
        if (alive !== -1) this.activeIdx = alive;
      }
    }
  }

  private checkWinLose(): void {
    if (this.players.every((p) => p.ko)) {
      this.finishLevel(false);
      return;
    }
    const bossAlive = this.level.isBossLevel && this.enemies.some((e) => e.kind === 'boss' && !e.dead);
    if (bossAlive) return;
    const ex = this.level.exit;
    const living = this.players.filter((p) => !p.ko);
    if (living.length > 0 && living.every((p) => p.x + p.w > ex.x - 14 && p.x < ex.x + ex.w + 14 && p.y + p.h > ex.y)) {
      this.finishLevel(true);
    }
  }

  private finishLevel(won: boolean): void {
    this.status = won ? 'won' : 'lost';
    const collected = this.level.stars.filter((s) => s.collected).length;
    const total = this.level.stars.length;
    const noKo = this.players.every((p) => !p.ko);
    let rating = 1;
    if (collected >= Math.ceil(total * 0.5) && noKo) rating = 2;
    if (collected === total && this.time <= this.level.parTime && noKo) rating = 3;

    if (won) {
      AudioSynth.win();
      this.progress.unlocked = Math.max(this.progress.unlocked, Math.min(LEVELS.length, this.level.id + 1));
      this.progress.stars[this.level.id] = Math.max(this.progress.stars[this.level.id] || 0, rating);
      this.saveProgress();
    }

    this.resultTitleLabel.string = won ? `${this.level.name} 通关！` : `${this.level.name} 失败`;
    this.resultStarsLabel.string = won ? '⭐'.repeat(rating) : '💔';
    this.resultStatsLabel.string = `用时 ${Math.floor(this.time)}秒  |  星星 ${collected}/${total}  |  得分 ${this.score}`;
    this.nextLevelBtn.active = won && this.level.id < LEVELS.length;
    this.resultOverlay.active = true;
  }

  private updateCamera(dt: number): void {
    const active = this.players[this.activeIdx];
    const target = Math.max(0, Math.min(this.level.worldWidth - VIEW_W, active.x - VIEW_W * 0.42));
    this.camX += (target - this.camX) * Math.min(1, dt * 7);
  }

  private updateParticlesAndText(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      this.floatTexts[i].life -= dt;
      this.floatTexts[i].y -= 28 * dt;
      if (this.floatTexts[i].life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  private syncHUD(): void {
    const badges = ['🛡️', '🧹', '🍳'];
    this.cardNodes.forEach((cn, i) => {
      const p = this.players[i];
      cn.active = !!p;
      if (!p) return;
      const active = i === this.activeIdx && !p.ko;
      this.drawRoundBox(
        this.cardGraphics[i],
        130,
        60,
        11,
        active ? '#1E293B' : '#0F172A',
        225,
        active ? '#FBBF24' : '#64748B',
        active ? 255 : 150,
        active ? 2.5 : 1.5
      );
      this.cardBadgeLabels[i].string = badges[p.idx];
      this.cardNameLabels[i].string = p.name;
      this.cardHpLabels[i].string = p.ko ? '💫倒地' : '❤️'.repeat(p.hp);
    });
    const m = Math.floor(this.time / 60);
    const s = Math.floor(this.time % 60);
    const stars = this.level.stars.filter((st) => st.collected).length;
    const boss = this.enemies.find((e) => e.kind === 'boss' && !e.dead);
    const objText = boss
      ? '击败黑心物业机甲并全员撤离'
      : this.level.soloChar !== undefined
        ? `练习技能并抵达安全出口`
        : '清理障碍并全员抵达安全出口';
    this.hudTopLabel.string = `${this.level.name}    ⏱️ ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    this.hudObjLabel.string = `🎯 ${objText}  ⭐${stars}/${this.level.stars.length}  🏆${this.score}`;

    const charIdx = this.players[this.activeIdx]?.idx ?? 0;
    const labels = [
      { jIcon: '🛡️', j: '盾击', kIcon: '🔦', k: '强光', jump: '跳跃' },
      { jIcon: '🧹', j: '拖把', kIcon: '🫧', k: '泡泡', jump: '二段跳' },
      { jIcon: '🥟', j: '投喂', kIcon: '🛋️', k: '弹簧垫', jump: '跳/滑翔' }
    ][charIdx];
    this.btnJIcon.string = labels.jIcon;
    this.btnJLabel.string = labels.j;
    this.btnKIcon.string = labels.kIcon;
    this.btnKLabel.string = labels.k;
    this.btnJumpLabel.string = labels.jump;
  }

  private spawnParticles(x: number, y: number, colorHex: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        size: 3 + Math.random() * 4,
        colorHex,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75
      });
    }
  }

  private addFloatText(x: number, y: number, text: string, colorHex: string): void {
    this.floatTexts.push({ x, y, text, colorHex, life: 1.1 });
  }

  private say(p: PlayerState, text: string): void {
    p.speech = text;
    p.speechTimer = 1.6;
  }

  private overlaps(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
}
