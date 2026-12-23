export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'LEVEL_UP' | 'GAME_OVER';

export type CharId = 'baoan' | 'baojie' | 'baomu';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CharConfig {
  id: CharId;
  idx: number;
  name: string;
  role: string;
  color: string;
  accentColor: string;
  maxHp: number;
  speed: number;
  jumpVel: number;
  attackDamage: number;
  attackRange: number;
  attackCooldown: number;
  skillName: string;
  skillCooldown: number;
  w: number;
  h: number;
}

export interface EnemyConfig {
  id: string;
  name: string;
  color: string;
  accentColor: string;
  maxHp: number;
  speed: number;
  damage: number;
  score: number;
  xp: number;
  w: number;
  h: number;
  behavior: 'chase' | 'hop' | 'ranged' | 'boss';
  attackCooldown: number;
  isBoss?: boolean;
  shape: 'scooter' | 'sludge' | 'speaker' | 'box' | 'mecha';
}

export interface ItemConfig {
  id: string;
  name: string;
  color: string;
  accentColor: string;
  kind: 'heal' | 'speed' | 'shield' | 'score' | 'xp';
  value: number;
  duration?: number;
  dropWeight: number;
}

export interface UpgradeConfig {
  id: string;
  name: string;
  desc: string;
  icon: string;
  color: string;
  stat: 'damage' | 'attackSpeed' | 'maxHp' | 'speed' | 'shieldMax' | 'critChance' | 'multiBubble' | 'healBonus';
  value: number;
  maxLevel: number;
}

export interface StageWaveConfig {
  wave: number;
  title: string;
  duration: number;
  spawnInterval: number;
  maxEnemies: number;
  enemies: Array<{ id: string; weight: number }>;
  bossId?: string;
  timeOfDay: 'day' | 'dusk' | 'night';
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  attack: boolean;
  skill: boolean;
  skillJustPressed: boolean;
  switchIdx: number | null;
  switchCycle: boolean;
  pauseJustPressed: boolean;
  upgradePick: number | null;
}

export interface PlayerEntity {
  charId: CharId;
  charIdx: number;
  name: string;
  role: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  attackCd: number;
  attackAnim: number;
  skillCd: number;
  skillMaxCd: number;
  invulnTimer: number;
  hitFlash: number;
  speedBoostTimer: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  squashX: number;
  squashY: number;
  dashTimer: number;
  animTime: number;
  level: number;
  xp: number;
  xpToNext: number;
  stats: {
    damageMult: number;
    attackSpeedMult: number;
    moveSpeedMult: number;
    critChance: number;
    multiBubble: number;
    healBonus: number;
  };
  upgradeLevels: Record<string, number>;
}

export interface EnemyEntity {
  uid: number;
  configId: string;
  name: string;
  shape: EnemyConfig['shape'];
  color: string;
  accentColor: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  score: number;
  xp: number;
  behavior: EnemyConfig['behavior'];
  attackCd: number;
  telegraphTimer: number;
  hitFlash: number;
  squashX: number;
  squashY: number;
  animTime: number;
  isBoss: boolean;
  phase: number;
  hopTimer: number;
  dead: boolean;
}

export interface ProjectileEntity {
  uid: number;
  owner: 'player' | 'enemy';
  kind: 'bubble' | 'wave' | 'note' | 'box' | 'laser' | 'slash';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  pierce: number;
  hitIds: number[];
  dead: boolean;
}

export interface ItemEntity {
  uid: number;
  configId: string;
  kind: ItemConfig['kind'];
  name: string;
  color: string;
  accentColor: string;
  value: number;
  duration: number;
  x: number;
  y: number;
  vy: number;
  r: number;
  life: number;
  bobPhase: number;
  dead: boolean;
}

export interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'rect' | 'ring' | 'spark';
}

export interface FloatingTextEntity {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export type AudioEventType =
  | 'attack'
  | 'skill'
  | 'hit'
  | 'crit'
  | 'enemy_die'
  | 'player_hurt'
  | 'jump'
  | 'switch_char'
  | 'pickup'
  | 'level_up'
  | 'wave_clear'
  | 'boss_spawn'
  | 'ui_click'
  | 'game_over';

export interface GameSnapshot {
  phase: GamePhase;
  score: number;
  highScore: number;
  hp: number;
  maxHp: number;
  shield: number;
  level: number;
  xp: number;
  xpToNext: number;
  wave: number;
  waveTitle: string;
  kills: number;
  combo: number;
  entityCount: number;
  enemyCount: number;
  projectileCount: number;
  itemCount: number;
  player: {
    x: number;
    y: number;
    charId: CharId;
    name: string;
    onGround: boolean;
  };
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  elapsedTime: number;
  fps: number;
  tickCount: number;
}
