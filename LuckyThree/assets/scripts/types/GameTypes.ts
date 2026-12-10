export type CharKey = 'baoan' | 'baojie' | 'baomu';
export type WeatherType = 'sunny' | 'cloudy' | 'rain' | 'snow';
export type ItemKind = 'coffee' | 'bento' | 'shield' | 'keycard';

export interface ItemDef {
  x: number;
  y: number;
  kind: ItemKind;
  collected?: boolean;
}

export interface CharDef {
  idx: number;
  key: CharKey;
  name: string;
  maxHp: number;
  speed: number;
  jumpVel: number;
  maxJumps: number;
  canGlide: boolean;
  heavy: boolean;
  w: number;
  h: number;
}

export interface PlayerState extends CharDef {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  ko: boolean;
  onGround: boolean;
  jumpsLeft: number;
  gliding: boolean;
  flashlightOn: boolean;
  invuln: number;
  speedBoost: number;
  slipTimer: number;
  actionTimer: number;
  actionCd: number;
  specialCd: number;
  coyoteTimer: number;
  jumpBuffer: number;
  animTime: number;
  speech: string;
  speechTimer: number;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'solid' | 'oneway';
}

export interface GateDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cracked?: boolean;
  requiresPlate?: string;
  requiresTerminal?: string;
  open: boolean;
}

export interface PlateDef {
  id: string;
  x: number;
  y: number;
  w: number;
  targetGate: string;
  heavyOnly?: boolean;
  pressed?: boolean;
}

export interface TerminalDef {
  id: string;
  x: number;
  y: number;
  targetGate: string;
  label: string;
  activated?: boolean;
}

export interface SpillDef {
  x: number;
  y: number;
  w: number;
  kind: 'oil' | 'sludge' | 'banana';
  cleaned?: boolean;
}

export interface NpcDef {
  x: number;
  y: number;
  kind: 'dog' | 'cat' | 'baby';
  calmed: boolean;
  msg: string;
}

export interface EnemyDef {
  x: number;
  y: number;
  kind: 'thief' | 'drone' | 'slime' | 'boss';
  patrolW: number;
  hp: number;
}

export interface EnemyState extends EnemyDef {
  spawnX: number;
  spawnY: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: number;
  maxHp: number;
  stunTimer: number;
  bubbledTimer: number;
  attackCd: number;
  slamCd: number;
  summonCd: number;
  hitFlash: number;
  dead: boolean;
}

export interface SpringDef {
  x: number;
  y: number;
  w: number;
  bounceAnim?: number;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  theme: 'gate' | 'garage' | 'rooftop' | 'penthouse' | 'boss';
  weather?: WeatherType;
  dark: boolean;
  wind: number;
  worldWidth: number;
  worldHeight: number;
  parTime: number;
  soloChar?: number;
  isBossLevel?: boolean;
  spawns: { x: number; y: number }[];
  platforms: PlatformDef[];
  gates: GateDef[];
  plates: PlateDef[];
  terminals: TerminalDef[];
  springs?: SpringDef[];
  items?: ItemDef[];
  spills: SpillDef[];
  npcs: NpcDef[];
  enemies: EnemyDef[];
  stars: { x: number; y: number; collected?: boolean }[];
  hints: { x: number; y: number; text: string }[];
  exit: { x: number; y: number; w: number; h: number };
}

export interface BubbleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

export interface CushionState {
  x: number;
  y: number;
  w: number;
  h: number;
  bounceAnim: number;
}

export interface ProjectileState {
  kind: 'dumpling' | 'laser';
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

export interface FloatTextState {
  x: number;
  y: number;
  text: string;
  colorHex: string;
  life: number;
}
