import { THEME } from '../data/theme';
import type {
  AudioEventType,
  CharConfig,
  EnemyConfig,
  EnemyEntity,
  FloatingTextEntity,
  GamePhase,
  GameSnapshot,
  InputState,
  ItemEntity,
  ParticleEntity,
  PlayerEntity,
  ProjectileEntity,
  Rect,
  StageWaveConfig,
  UpgradeConfig,
} from '../data/types';
import { createDefaultRegistries, type GameRegistries } from './registries';

export interface EngineOptions {
  registries?: GameRegistries;
  seed?: number;
}

export function createEmptyInput(): InputState {
  return {
    left: false,
    right: false,
    jump: false,
    jumpJustPressed: false,
    attack: false,
    skill: false,
    skillJustPressed: false,
    switchIdx: null,
    switchCycle: false,
    pauseJustPressed: false,
    upgradePick: null,
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export class LuckyThreeEngine {
  readonly registries: GameRegistries;
  phase: GamePhase = 'TITLE';
  score = 0;
  highScore = 0;
  kills = 0;
  combo = 0;
  comboTimer = 0;
  wave = 1;
  waveTimer = 0;
  spawnTimer = 0;
  elapsedTime = 0;
  tickCount = 0;
  hitstopTimer = 0;
  screenShake = 0;
  bannerText = '';
  bannerTimer = 0;
  bossSpawnedForWave = -1;
  pendingFps = 60;

  player!: PlayerEntity;
  enemies: EnemyEntity[] = [];
  projectiles: ProjectileEntity[] = [];
  items: ItemEntity[] = [];
  particles: ParticleEntity[] = [];
  floatingTexts: FloatingTextEntity[] = [];
  pendingUpgrades: UpgradeConfig[] = [];
  audioEvents: AudioEventType[] = [];

  private nextUid = 1;
  private rngState = 1337;
  private accumulator = 0;
  private charConfigs: CharConfig[] = [];

  constructor(options: EngineOptions = {}) {
    this.registries = options.registries ?? createDefaultRegistries();
    this.rngState = options.seed ?? 20261223;
    this.charConfigs = this.registries.characters.all().sort((a, b) => a.idx - b.idx);
    this.resetWorld(false);
  }

  private rand(): number {
    // Deterministic LCG
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 0xffffffff;
  }

  get currentStage(): StageWaveConfig {
    return this.registries.stages.getForWave(this.wave);
  }

  get bossEntity(): EnemyEntity | undefined {
    return this.enemies.find((e) => e.isBoss && !e.dead);
  }

  startGame(): void {
    this.resetWorld(true);
    this.phase = 'PLAYING';
    this.bannerText = `第 1 波 · ${this.currentStage.title}`;
    this.bannerTimer = 2.4;
    this.emitAudio('ui_click');
  }

  restartGame(): void {
    this.startGame();
  }

  togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.emitAudio('ui_click');
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.emitAudio('ui_click');
    }
  }

  resetWorld(spawnInitialWave: boolean): void {
    this.score = 0;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.wave = 1;
    this.waveTimer = 0;
    this.spawnTimer = 0.6;
    this.elapsedTime = 0;
    this.hitstopTimer = 0;
    this.screenShake = 0;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.bossSpawnedForWave = -1;
    this.enemies = [];
    this.projectiles = [];
    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.pendingUpgrades = [];
    this.audioEvents = [];
    this.accumulator = 0;

    const first = this.charConfigs[0];
    this.player = {
      charId: first.id,
      charIdx: first.idx,
      name: first.name,
      role: first.role,
      x: THEME.worldWidth * 0.35 - first.w / 2,
      y: THEME.groundY - first.h,
      vx: 0,
      vy: 0,
      w: first.w,
      h: first.h,
      facing: 1,
      onGround: true,
      hp: first.maxHp,
      maxHp: first.maxHp,
      shield: 20,
      maxShield: 40,
      attackCd: 0,
      attackAnim: 0,
      skillCd: 0,
      skillMaxCd: first.skillCooldown,
      invulnTimer: 0,
      hitFlash: 0,
      speedBoostTimer: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      squashX: 1,
      squashY: 1,
      dashTimer: 0,
      animTime: 0,
      level: 1,
      xp: 0,
      xpToNext: 60,
      stats: {
        damageMult: 1,
        attackSpeedMult: 1,
        moveSpeedMult: 1,
        critChance: 0.08,
        multiBubble: 0,
        healBonus: 0,
      },
      upgradeLevels: {},
    };

    if (spawnInitialWave) {
      this.spawnEnemyById('scooter', THEME.worldWidth - 110);
    }
  }

  emitAudio(type: AudioEventType): void {
    this.audioEvents.push(type);
  }

  consumeAudioEvents(): AudioEventType[] {
    if (this.audioEvents.length === 0) return [];
    const copy = [...this.audioEvents];
    this.audioEvents.length = 0;
    return copy;
  }

  advanceTime(rawDt: number, input: InputState): void {
    const clampedDt = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, THEME.maxDelta);
    this.accumulator += clampedDt;
    while (this.accumulator >= THEME.fixedDt) {
      this.stepFixed(THEME.fixedDt, input);
      this.accumulator -= THEME.fixedDt;
      // Consume one-shot flags after first tick
      input.jumpJustPressed = false;
      input.skillJustPressed = false;
      input.pauseJustPressed = false;
      input.switchIdx = null;
      input.switchCycle = false;
      input.upgradePick = null;
    }
  }

  stepFixed(dt: number, input: InputState): void {
    this.tickCount += 1;

    if (input.pauseJustPressed && (this.phase === 'PLAYING' || this.phase === 'PAUSED')) {
      this.togglePause();
      return;
    }

    if (this.phase === 'TITLE') {
      this.updateAmbientEffects(dt);
      return;
    }

    if (this.phase === 'PAUSED' || this.phase === 'GAME_OVER') {
      this.updateAmbientEffects(dt);
      return;
    }

    if (this.phase === 'LEVEL_UP') {
      if (input.upgradePick !== null) {
        this.applyUpgradeChoice(input.upgradePick);
      }
      this.updateAmbientEffects(dt);
      return;
    }

    // Hitstop freeze frame for juicy impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.screenShake = Math.max(0, this.screenShake - dt * 20);
      this.updateParticles(dt * 0.35);
      return;
    }

    this.elapsedTime += dt;
    this.waveTimer += dt;
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.screenShake = Math.max(0, this.screenShake - dt * 36);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Handle character switch
    if (input.switchIdx !== null) {
      this.switchCharacter(input.switchIdx);
    } else if (input.switchCycle) {
      this.switchCharacter((this.player.charIdx + 1) % this.charConfigs.length);
    }

    this.updatePlayer(dt, input);
    this.updateSpawning(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateItems(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Cleanup dead entities
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    this.items = this.items.filter((i) => !i.dead);

    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.phase = 'GAME_OVER';
      if (this.score > this.highScore) this.highScore = this.score;
      this.emitAudio('game_over');
    }
  }

  switchCharacter(idx: number): void {
    const next = this.charConfigs[idx];
    if (!next || next.idx === this.player.charIdx) return;

    const hpRatio = this.player.hp / Math.max(1, this.player.maxHp);
    const oldBottom = this.player.y + this.player.h;
    const oldCenterX = this.player.x + this.player.w / 2;

    this.player.charId = next.id;
    this.player.charIdx = next.idx;
    this.player.name = next.name;
    this.player.role = next.role;
    this.player.w = next.w;
    this.player.h = next.h;
    this.player.x = clamp(oldCenterX - next.w / 2, 16, THEME.worldWidth - next.w - 16);
    this.player.y = oldBottom - next.h;
    this.player.maxHp = next.maxHp + (this.player.upgradeLevels['iron_bowl'] ?? 0) * 30;
    this.player.hp = clamp(Math.round(this.player.maxHp * hpRatio), 1, this.player.maxHp);
    this.player.skillMaxCd = next.skillCooldown;
    this.player.skillCd = Math.min(this.player.skillCd, next.skillCooldown);
    this.player.squashX = 1.25;
    this.player.squashY = 0.78;

    this.spawnBurst(oldCenterX, oldBottom - next.h / 2, next.accentColor, 10);
    this.addFloatingText(oldCenterX, this.player.y - 14, `${next.name} 登场!`, next.accentColor, 16);
    this.emitAudio('switch_char');
  }

  private getActiveCharConfig(): CharConfig {
    return this.charConfigs[this.player.charIdx] ?? this.charConfigs[0];
  }

  private updatePlayer(dt: number, input: InputState): void {
    const p = this.player;
    const cfg = this.getActiveCharConfig();

    p.animTime += dt;
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt);
    p.skillCd = Math.max(0, p.skillCd - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);

    // Spring squash/stretch back to (1,1)
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    // Horizontal movement
    const boost = p.speedBoostTimer > 0 ? 1.35 : 1.0;
    const maxSpeed = cfg.speed * p.stats.moveSpeedMult * boost;

    if (p.dashTimer > 0) {
      p.vx = p.facing * 720;
    } else {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir !== 0) {
        p.facing = dir as 1 | -1;
        p.vx = dir * maxSpeed;
      } else {
        p.vx *= Math.pow(0.001, dt);
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }
    }

    // Coyote time & jump buffer
    if (p.onGround) {
      p.coyoteTimer = 0.11;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpJustPressed) {
      p.jumpBufferTimer = 0.12;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = -cfg.jumpVel;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squashX = 0.8;
      p.squashY = 1.24;
      this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#e2e8f0', 6);
      this.emitAudio('jump');
    }

    // Physics integration
    p.vy += THEME.gravity * dt;
    p.x = clamp(p.x + p.vx * dt, 16, THEME.worldWidth - p.w - 16);
    p.y += p.vy * dt;

    if (p.y + p.h >= THEME.groundY) {
      if (!p.onGround && p.vy > 220) {
        p.squashX = 1.22;
        p.squashY = 0.82;
      }
      p.y = THEME.groundY - p.h;
      p.vy = 0;
      p.onGround = true;
    } else {
      p.onGround = false;
    }

    // Attack
    if (input.attack && p.attackCd <= 0) {
      this.performAttack(cfg);
    }

    // Special Skill
    if (input.skillJustPressed && p.skillCd <= 0) {
      this.performSkill(cfg);
    }
  }

  private performAttack(cfg: CharConfig): void {
    const p = this.player;
    p.attackCd = cfg.attackCooldown / p.stats.attackSpeedMult;
    p.attackAnim = 0.2;
    p.squashX = 1.15;
    p.squashY = 0.9;
    this.emitAudio('attack');

    const baseDmg = cfg.attackDamage * p.stats.damageMult;
    const isCrit = this.rand() < p.stats.critChance;
    const dmg = Math.round(isCrit ? baseDmg * 1.75 : baseDmg);

    if (cfg.id === 'baojie') {
      // Ranged soap bubbles
      const count = 1 + p.stats.multiBubble;
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.14;
        const speed = 560;
        this.projectiles.push({
          uid: this.nextUid++,
          owner: 'player',
          kind: 'bubble',
          x: p.x + p.w / 2 + p.facing * 20,
          y: p.y + p.h * 0.42,
          vx: Math.cos(spread) * speed * p.facing,
          vy: Math.sin(spread) * speed - 20,
          r: 12,
          damage: dmg,
          color: '#7dd3fc',
          life: 1.0,
          maxLife: 1.0,
          pierce: 1,
          hitIds: [],
          dead: false,
        });
      }
      return;
    }

    // Melee arc hitbox for baoan & baomu
    const range = cfg.attackRange;
    const hitbox: Rect = {
      x: p.facing === 1 ? p.x + p.w * 0.5 : p.x + p.w * 0.5 - range,
      y: p.y - 10,
      w: range,
      h: p.h + 20,
    };

    // Visual slash projectile
    this.projectiles.push({
      uid: this.nextUid++,
      owner: 'player',
      kind: 'slash',
      x: p.facing === 1 ? p.x + p.w + 26 : p.x - 26,
      y: p.y + p.h * 0.46,
      vx: p.facing * 60,
      vy: 0,
      r: cfg.id === 'baoan' ? 32 : 28,
      damage: 0,
      color: cfg.accentColor,
      life: 0.14,
      maxLife: 0.14,
      pierce: 0,
      hitIds: [],
      dead: false,
    });

    let hitAny = false;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      if (rectsOverlap(hitbox, enemy)) {
        this.damageEnemy(enemy, dmg, isCrit, p.facing * 220);
        hitAny = true;
      }
    }

    if (hitAny) {
      this.hitstopTimer = Math.max(this.hitstopTimer, isCrit ? 0.055 : 0.03);
      this.screenShake = Math.max(this.screenShake, isCrit ? 8 : 4.5);
    }
  }

  private performSkill(cfg: CharConfig): void {
    const p = this.player;
    p.skillCd = cfg.skillCooldown;
    this.emitAudio('skill');

    if (cfg.id === 'baoan') {
      // Shield dash
      p.dashTimer = 0.24;
      p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      p.shield = Math.min(p.maxShield, p.shield + 15);
      this.screenShake = Math.max(this.screenShake, 6);
      this.addFloatingText(p.x + p.w / 2, p.y - 18, '防爆冲锋!', '#fbbf24', 18);
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const dist = Math.abs(enemy.x + enemy.w / 2 - (p.x + p.w / 2));
        if (dist < 180) {
          this.damageEnemy(enemy, Math.round(42 * p.stats.damageMult), true, p.facing * 360);
        }
      }
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#fbbf24', 14);
    } else if (cfg.id === 'baojie') {
      // High-pressure bubble barrage: tight horizontal fan with forward stagger
      const count = 5 + p.stats.multiBubble;
      for (let i = 0; i < count; i++) {
        const offset = i - (count - 1) / 2;
        const angle = offset * 0.065;
        const speed = 520 + i * 26;
        this.projectiles.push({
          uid: this.nextUid++,
          owner: 'player',
          kind: 'bubble',
          x: p.x + p.w / 2 + p.facing * (24 + i * 16),
          y: p.y + p.h * 0.36 + offset * 6,
          vx: Math.cos(angle) * speed * p.facing,
          vy: Math.sin(angle) * speed * 0.45,
          r: 15,
          damage: Math.round(28 * p.stats.damageMult),
          color: '#38bdf8',
          life: 1.4,
          maxLife: 1.4,
          pierce: 2,
          hitIds: [],
          dead: false,
        });
      }
      this.addFloatingText(p.x + p.w / 2, p.y - 18, '高压泡泡炮!', '#7dd3fc', 18);
      this.spawnBurst(p.x + p.w / 2 + p.facing * 24, p.y + p.h * 0.36, '#bae6fd', 12);
    } else {
      // Steamed bun heal + shockwave
      const healAmt = Math.round(26 * (1 + p.stats.healBonus));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      this.addFloatingText(p.x + p.w / 2, p.y - 24, `热包子 +${healAmt}`, '#4ade80', 18);
      this.projectiles.push({
        uid: this.nextUid++,
        owner: 'player',
        kind: 'wave',
        x: p.x + p.w / 2,
        y: THEME.groundY - 22,
        vx: 420,
        vy: 0,
        r: 26,
        damage: Math.round(34 * p.stats.damageMult),
        color: '#fde68a',
        life: 0.75,
        maxLife: 0.75,
        pierce: 99,
        hitIds: [],
        dead: false,
      });
      this.projectiles.push({
        uid: this.nextUid++,
        owner: 'player',
        kind: 'wave',
        x: p.x + p.w / 2,
        y: THEME.groundY - 22,
        vx: -420,
        vy: 0,
        r: 26,
        damage: Math.round(34 * p.stats.damageMult),
        color: '#fde68a',
        life: 0.75,
        maxLife: 0.75,
        pierce: 99,
        hitIds: [],
        dead: false,
      });
      this.spawnBurst(p.x + p.w / 2, p.y + p.h * 0.6, '#fde68a', 16);
    }
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number, isCrit: boolean, knockX: number): void {
    enemy.hp -= dmg;
    enemy.hitFlash = 0.14;
    enemy.squashX = 0.76;
    enemy.squashY = 1.25;
    enemy.vx += enemy.isBoss ? knockX * 0.18 : knockX;

    this.addFloatingText(
      enemy.x + enemy.w / 2,
      enemy.y - 8,
      isCrit ? `暴击 ${dmg}!` : `${dmg}`,
      isCrit ? '#fbbf24' : '#ffffff',
      isCrit ? 20 : 15
    );
    this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, enemy.accentColor, isCrit ? 10 : 6);
    this.emitAudio(isCrit ? 'crit' : 'hit');

    if (enemy.hp <= 0 && !enemy.dead) {
      enemy.dead = true;
      this.onEnemyKilled(enemy);
    }
  }

  private onEnemyKilled(enemy: EnemyEntity): void {
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = 3.2;
    const comboBonus = 1 + Math.min(2.0, (this.combo - 1) * 0.1);
    const gainedScore = Math.round(enemy.score * comboBonus);
    this.score += gainedScore;
    if (this.score > this.highScore) this.highScore = this.score;

    this.addFloatingText(
      enemy.x + enemy.w / 2,
      enemy.y - 26,
      `+${gainedScore}`,
      '#fde047',
      enemy.isBoss ? 26 : 16
    );
    this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, enemy.color, enemy.isBoss ? 34 : 14);
    this.screenShake = Math.max(this.screenShake, enemy.isBoss ? 18 : 6);
    this.emitAudio('enemy_die');

    // Grant XP
    this.gainXp(enemy.xp);

    // Drop item chance
    if (enemy.isBoss || this.rand() < 0.34) {
      this.spawnRandomItem(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2);
    }

    // If boss defeated, advance wave after bonus
    if (enemy.isBoss) {
      this.bannerText = '违建机甲已击退！进入下一阶段';
      this.bannerTimer = 2.8;
    }
  }

  gainXp(amount: number): void {
    this.player.xp += amount;
    if (this.player.xp >= this.player.xpToNext) {
      this.player.xp -= this.player.xpToNext;
      this.player.level += 1;
      this.player.xpToNext = Math.round(this.player.xpToNext * 1.32 + 20);
      this.prepareLevelUpChoices();
      if (this.pendingUpgrades.length > 0) {
        this.phase = 'LEVEL_UP';
        this.emitAudio('level_up');
      }
    }
  }

  private prepareLevelUpChoices(): void {
    const available = this.registries.upgrades
      .all()
      .filter((u) => (this.player.upgradeLevels[u.id] ?? 0) < u.maxLevel);
    // Deterministic shuffle
    const pool = [...available];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.pendingUpgrades = pool.slice(0, 3);
  }

  applyUpgradeChoice(index: number): boolean {
    const chosen = this.pendingUpgrades[index];
    if (!chosen) return false;
    const p = this.player;
    p.upgradeLevels[chosen.id] = (p.upgradeLevels[chosen.id] ?? 0) + 1;

    switch (chosen.stat) {
      case 'damage':
        p.stats.damageMult += chosen.value;
        break;
      case 'attackSpeed':
        p.stats.attackSpeedMult += chosen.value;
        break;
      case 'maxHp':
        p.maxHp += chosen.value;
        p.hp = Math.min(p.maxHp, p.hp + chosen.value);
        break;
      case 'speed':
        p.stats.moveSpeedMult += chosen.value;
        break;
      case 'shieldMax':
        p.maxShield += chosen.value;
        p.shield = Math.min(p.maxShield, p.shield + chosen.value);
        break;
      case 'critChance':
        p.stats.critChance = Math.min(0.75, p.stats.critChance + chosen.value);
        break;
      case 'multiBubble':
        p.stats.multiBubble += chosen.value;
        break;
      case 'healBonus':
        p.stats.healBonus += chosen.value;
        break;
    }

    this.addFloatingText(p.x + p.w / 2, p.y - 24, `升级: ${chosen.name}!`, chosen.color, 20);
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, chosen.color, 18);
    this.pendingUpgrades = [];
    this.phase = 'PLAYING';
    this.emitAudio('ui_click');
    return true;
  }

  private updateSpawning(dt: number): void {
    const stage = this.currentStage;

    // Advance wave when duration reached and boss defeated
    if (this.waveTimer >= stage.duration && !this.bossEntity) {
      this.wave += 1;
      this.waveTimer = 0;
      const nextStage = this.currentStage;
      this.bannerText = `第 ${this.wave} 波 · ${nextStage.title}`;
      this.bannerTimer = 2.8;
      this.emitAudio('wave_clear');
      return;
    }

    // Spawn boss if stage has one and hasn't spawned yet
    if (stage.bossId && this.bossSpawnedForWave !== stage.wave) {
      this.bossSpawnedForWave = stage.wave;
      this.spawnEnemyById(stage.bossId, THEME.worldWidth - 140);
      this.bannerText = '⚠️ 警告：违建巡逻机甲来袭!';
      this.bannerTimer = 3.2;
      this.screenShake = 12;
      this.emitAudio('boss_spawn');
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < stage.maxEnemies) {
      this.spawnTimer = stage.spawnInterval;
      const id = this.pickWeightedEnemy(stage.enemies);
      const fromRight = this.rand() > 0.3;
      const x = fromRight ? THEME.worldWidth + 20 : -50;
      this.spawnEnemyById(id, x);
    }
  }

  private pickWeightedEnemy(entries: Array<{ id: string; weight: number }>): string {
    const total = entries.reduce((acc, e) => acc + e.weight, 0);
    let r = this.rand() * total;
    for (const e of entries) {
      r -= e.weight;
      if (r <= 0) return e.id;
    }
    return entries[0]?.id ?? 'scooter';
  }

  spawnEnemyById(id: string, x: number): EnemyEntity | null {
    const cfg = this.registries.enemies.get(id);
    if (!cfg) return null;
    const waveScale = 1 + (this.wave - 1) * 0.14;
    const maxHp = Math.round(cfg.maxHp * (cfg.isBoss ? 1 + (this.wave - 5) * 0.12 : waveScale));
    const enemy: EnemyEntity = {
      uid: this.nextUid++,
      configId: cfg.id,
      name: cfg.name,
      shape: cfg.shape,
      color: cfg.color,
      accentColor: cfg.accentColor,
      x,
      y: THEME.groundY - cfg.h,
      vx: 0,
      vy: 0,
      w: cfg.w,
      h: cfg.h,
      facing: x > this.player.x ? -1 : 1,
      hp: maxHp,
      maxHp,
      speed: cfg.speed,
      damage: cfg.damage,
      score: cfg.score,
      xp: cfg.xp,
      behavior: cfg.behavior,
      attackCd: cfg.attackCooldown * 0.65,
      telegraphTimer: 0,
      hitFlash: 0,
      squashX: 1,
      squashY: 1,
      animTime: 0,
      isBoss: Boolean(cfg.isBoss),
      phase: 1,
      hopTimer: 0.6 + this.rand() * 0.8,
      dead: false,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  private spawnRandomItem(x: number, y: number): void {
    const all = this.registries.items.all();
    const total = all.reduce((acc, i) => acc + i.dropWeight, 0);
    let r = this.rand() * total;
    let chosen = all[0];
    for (const item of all) {
      r -= item.dropWeight;
      if (r <= 0) {
        chosen = item;
        break;
      }
    }
    this.items.push({
      uid: this.nextUid++,
      configId: chosen.id,
      kind: chosen.kind,
      name: chosen.name,
      color: chosen.color,
      accentColor: chosen.accentColor,
      value: chosen.value,
      duration: chosen.duration ?? 0,
      x,
      y: Math.min(y, THEME.groundY - 24),
      vy: -240,
      r: 16,
      life: 14,
      bobPhase: this.rand() * Math.PI * 2,
      dead: false,
    });
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const pCenterX = p.x + p.w / 2;

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.animTime += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackCd = Math.max(0, e.attackCd - dt);
      e.telegraphTimer = Math.max(0, e.telegraphTimer - dt);
      e.squashX += (1 - e.squashX) * Math.min(1, dt * 10);
      e.squashY += (1 - e.squashY) * Math.min(1, dt * 10);

      const eCenterX = e.x + e.w / 2;
      const dx = pCenterX - eCenterX;
      e.facing = dx >= 0 ? 1 : -1;

      if (e.behavior === 'chase') {
        const desiredVx = e.facing * e.speed;
        e.vx += (desiredVx - e.vx) * Math.min(1, dt * 5);
      } else if (e.behavior === 'hop') {
        e.hopTimer -= dt;
        if (e.y + e.h >= THEME.groundY - 1 && e.hopTimer <= 0) {
          e.vy = -460;
          e.vx = e.facing * e.speed * 1.45;
          e.hopTimer = 1.25;
          e.squashX = 0.8;
          e.squashY = 1.22;
        }
        e.vx *= Math.pow(0.25, dt);
      } else if (e.behavior === 'ranged') {
        const dist = Math.abs(dx);
        if (dist > 340) {
          e.vx += (e.facing * e.speed - e.vx) * Math.min(1, dt * 4);
        } else if (dist < 180) {
          e.vx += (-e.facing * e.speed - e.vx) * Math.min(1, dt * 4);
        } else {
          e.vx *= Math.pow(0.05, dt);
        }
        if (e.attackCd <= 0) {
          e.attackCd = 2.4;
          e.telegraphTimer = 0.3;
          this.projectiles.push({
            uid: this.nextUid++,
            owner: 'enemy',
            kind: 'note',
            x: eCenterX + e.facing * 20,
            y: e.y + e.h * 0.42,
            vx: e.facing * 310,
            vy: 0,
            r: 11,
            damage: e.damage,
            color: '#f472b6',
            life: 2.8,
            maxLife: 2.8,
            pierce: 0,
            hitIds: [],
            dead: false,
          });
        }
      } else if (e.behavior === 'boss') {
        e.phase = e.hp < e.maxHp * 0.5 ? 2 : 1;
        const speedMult = e.phase === 2 ? 1.35 : 1.0;
        e.vx += (e.facing * e.speed * speedMult - e.vx) * Math.min(1, dt * 3);
        if (e.attackCd <= 0) {
          e.attackCd = e.phase === 2 ? 1.65 : 2.3;
          e.telegraphTimer = 0.45;
          const shots = e.phase === 2 ? 3 : 2;
          for (let i = 0; i < shots; i++) {
            this.projectiles.push({
              uid: this.nextUid++,
              owner: 'enemy',
              kind: 'laser',
              x: eCenterX + e.facing * 42,
              y: e.y + 32 + i * 24,
              vx: e.facing * (340 + i * 40),
              vy: 0,
              r: 13,
              damage: Math.round(e.damage * 0.85),
              color: '#fb923c',
              life: 3.0,
              maxLife: 3.0,
              pierce: 0,
              hitIds: [],
              dead: false,
            });
          }
        }
      }

      e.vy += THEME.gravity * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (e.y + e.h >= THEME.groundY) {
        e.y = THEME.groundY - e.h;
        e.vy = 0;
      }

      // Clamp to arena after entering
      if (e.x > -40 && e.x < THEME.worldWidth + 40) {
        e.x = clamp(e.x, 8, THEME.worldWidth - e.w - 8);
      }

      // Contact damage with player
      if (rectsOverlap(e, p) && p.invulnTimer <= 0 && p.dashTimer <= 0) {
        this.hurtPlayer(e.damage, e.facing * 260);
      }
    }
  }

  private hurtPlayer(rawDmg: number, knockX: number): void {
    const p = this.player;
    let remaining = rawDmg;
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, remaining);
      p.shield -= absorbed;
      remaining -= absorbed;
    }
    p.hp = Math.max(0, p.hp - remaining);
    p.invulnTimer = 0.85;
    p.hitFlash = 0.25;
    p.vx = knockX;
    p.vy = -240;
    this.combo = 0;
    this.screenShake = Math.max(this.screenShake, 10);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);

    this.addFloatingText(p.x + p.w / 2, p.y - 16, `-${rawDmg}`, '#f87171', 20);
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 10);
    this.emitAudio('player_hurt');
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (const proj of this.projectiles) {
      if (proj.dead) continue;
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (proj.life <= 0 || proj.x < -80 || proj.x > THEME.worldWidth + 80) {
        proj.dead = true;
        continue;
      }

      if (proj.kind === 'slash') continue;

      const box: Rect = {
        x: proj.x - proj.r,
        y: proj.y - proj.r,
        w: proj.r * 2,
        h: proj.r * 2,
      };

      if (proj.owner === 'player') {
        for (const enemy of this.enemies) {
          if (enemy.dead || proj.hitIds.includes(enemy.uid)) continue;
          if (rectsOverlap(box, enemy)) {
            proj.hitIds.push(enemy.uid);
            const isCrit = this.rand() < p.stats.critChance;
            const dmg = isCrit ? Math.round(proj.damage * 1.6) : proj.damage;
            this.damageEnemy(enemy, dmg, isCrit, proj.vx >= 0 ? 140 : -140);
            if (proj.pierce <= 0) {
              proj.dead = true;
              break;
            }
            proj.pierce -= 1;
          }
        }
      } else {
        if (rectsOverlap(box, p) && p.invulnTimer <= 0 && p.dashTimer <= 0) {
          this.hurtPlayer(proj.damage, proj.vx >= 0 ? 220 : -220);
          proj.dead = true;
        }
      }
    }
  }

  private updateItems(dt: number): void {
    const p = this.player;
    for (const item of this.items) {
      if (item.dead) continue;
      item.life -= dt;
      item.bobPhase += dt * 4.5;
      item.vy += THEME.gravity * 0.65 * dt;
      item.y += item.vy * dt;
      if (item.y + item.r >= THEME.groundY) {
        item.y = THEME.groundY - item.r;
        item.vy *= -0.35;
        if (Math.abs(item.vy) < 40) item.vy = 0;
      }
      if (item.life <= 0) {
        item.dead = true;
        continue;
      }

      // Magnet pickup pull when player is nearby
      const pCenterX = p.x + p.w / 2;
      const pCenterY = p.y + p.h / 2;
      const mdx = pCenterX - item.x;
      const mdy = pCenterY - item.y;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist > 1 && mdist < 145) {
        const pull = (1 - mdist / 145) * 460 * dt;
        item.x += (mdx / mdist) * pull;
        item.y += (mdy / mdist) * pull;
      }

      const box: Rect = {
        x: item.x - item.r - 6,
        y: item.y - item.r - 6,
        w: (item.r + 6) * 2,
        h: (item.r + 6) * 2,
      };
      if (rectsOverlap(box, p)) {
        this.applyItem(item);
        item.dead = true;
      }
    }
  }

  private applyItem(item: ItemEntity): void {
    const p = this.player;
    this.emitAudio('pickup');
    this.spawnBurst(item.x, item.y, item.accentColor, 10);

    switch (item.kind) {
      case 'heal': {
        const amt = Math.round(item.value * (1 + p.stats.healBonus));
        p.hp = Math.min(p.maxHp, p.hp + amt);
        this.addFloatingText(item.x, item.y - 16, `${item.name} +${amt}`, '#4ade80', 17);
        break;
      }
      case 'speed':
        p.speedBoostTimer = Math.max(p.speedBoostTimer, item.duration || 5);
        this.addFloatingText(item.x, item.y - 16, `${item.name} 加速!`, '#38bdf8', 17);
        break;
      case 'shield':
        p.shield = Math.min(p.maxShield, p.shield + item.value);
        this.addFloatingText(item.x, item.y - 16, `${item.name} +${item.value}`, '#60a5fa', 17);
        break;
      case 'score':
        this.score += item.value;
        if (this.score > this.highScore) this.highScore = this.score;
        this.addFloatingText(item.x, item.y - 16, `${item.name} +${item.value}`, '#fbbf24', 18);
        break;
      case 'xp':
        this.gainXp(item.value);
        this.addFloatingText(item.x, item.y - 16, `XP +${item.value}`, '#c084fc', 17);
        break;
    }
  }

  spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = this.rand() * Math.PI * 2;
      const speed = 70 + this.rand() * 240;
      const maxLife = 0.25 + this.rand() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        size: 3 + this.rand() * 5,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity: 480,
        shape: i % 3 === 0 ? 'rect' : 'circle',
      });
    }
  }

  addFloatingText(x: number, y: number, text: string, color: string, size = 16): void {
    let adjustedY = y;
    for (let attempt = 0; attempt < 6; attempt++) {
      const collides = this.floatingTexts.some(
        (ft) => Math.abs(ft.x - x) < 120 && Math.abs(ft.y - adjustedY) < 26
      );
      if (!collides) break;
      adjustedY -= 26;
    }
    this.floatingTexts.push({
      x,
      y: adjustedY,
      vy: -68,
      text,
      color,
      size,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.2, dt);
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private updateAmbientEffects(dt: number): void {
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
  }

  getSnapshot(): GameSnapshot {
    const boss = this.bossEntity;
    return {
      phase: this.phase,
      score: this.score,
      highScore: this.highScore,
      hp: Math.round(this.player.hp),
      maxHp: Math.round(this.player.maxHp),
      shield: Math.round(this.player.shield),
      level: this.player.level,
      xp: Math.round(this.player.xp),
      xpToNext: Math.round(this.player.xpToNext),
      wave: this.wave,
      waveTitle: this.currentStage.title,
      kills: this.kills,
      combo: this.combo,
      entityCount: 1 + this.enemies.length + this.projectiles.length + this.items.length,
      enemyCount: this.enemies.length,
      projectileCount: this.projectiles.length,
      itemCount: this.items.length,
      player: {
        x: Math.round(this.player.x * 10) / 10,
        y: Math.round(this.player.y * 10) / 10,
        charId: this.player.charId,
        name: this.player.name,
        onGround: this.player.onGround,
      },
      bossActive: Boolean(boss),
      bossHp: boss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
      elapsedTime: Math.round(this.elapsedTime * 100) / 100,
      fps: Math.round(this.pendingFps),
      tickCount: this.tickCount,
    };
  }
}
