import assert from 'node:assert/strict';
import test from 'node:test';
import { THEME } from '../src/data/theme';
import { createEmptyInput, LuckyThreeEngine, rectsOverlap } from '../src/logic/engine';

test('rectsOverlap detects collision and separation accurately', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 11, y: 0, w: 10, h: 10 }), false);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false);
});

test('state machine transitions TITLE -> PLAYING -> PAUSED -> PLAYING -> GAME_OVER -> PLAYING', () => {
  const engine = new LuckyThreeEngine({ seed: 42 });
  assert.equal(engine.phase, 'TITLE');

  engine.startGame();
  assert.equal(engine.phase, 'PLAYING');

  engine.togglePause();
  assert.equal(engine.phase, 'PAUSED');

  engine.togglePause();
  assert.equal(engine.phase, 'PLAYING');

  engine.player.hp = 0;
  engine.stepFixed(THEME.fixedDt, createEmptyInput());
  assert.equal(engine.phase, 'GAME_OVER');

  engine.score = 999;
  engine.restartGame();
  assert.equal(engine.phase, 'PLAYING');
  assert.equal(engine.score, 0);
  assert.equal(engine.kills, 0);
  assert.equal(engine.wave, 1);
  assert.equal(engine.player.hp, engine.player.maxHp);
});

test('player movement stays clamped inside world bounds and ignores huge delta clamp tunneling', () => {
  const engine = new LuckyThreeEngine({ seed: 99 });
  engine.startGame();
  const startX = engine.player.x;
  const input = createEmptyInput();
  input.right = true;

  for (let i = 0; i < 30; i++) {
    engine.stepFixed(THEME.fixedDt, input);
  }
  assert.ok(engine.player.x > startX, 'player should move right');

  // Huge delta spike should be clamped safely
  engine.advanceTime(5.0, input);
  assert.ok(engine.player.y + engine.player.h <= THEME.groundY + 0.01, 'player should not tunnel below ground');
  assert.ok(engine.player.x >= 16 && engine.player.x <= THEME.worldWidth - engine.player.w - 16);
});

test('character switching preserves ground alignment and switches kits', () => {
  const engine = new LuckyThreeEngine({ seed: 123 });
  engine.startGame();
  assert.equal(engine.player.charId, 'baoan');

  engine.switchCharacter(1);
  assert.equal(engine.player.charId, 'baojie');
  assert.equal(engine.player.y + engine.player.h, THEME.groundY);

  engine.switchCharacter(2);
  assert.equal(engine.player.charId, 'baomu');
  assert.equal(engine.player.y + engine.player.h, THEME.groundY);
});

test('melee combat hits enemy, awards score, and increments kills', () => {
  const engine = new LuckyThreeEngine({ seed: 7 });
  engine.startGame();
  engine.enemies = [];
  const enemy = engine.spawnEnemyById('scooter', engine.player.x + 52);
  assert.ok(enemy);
  enemy.hp = 10;

  const input = createEmptyInput();
  input.attack = true;
  engine.stepFixed(THEME.fixedDt, input);

  assert.equal(engine.kills, 1);
  assert.ok(engine.score >= 100);
  assert.equal(engine.combo, 1);
});

test('registry allows adding custom enemy without modifying engine core', () => {
  const engine = new LuckyThreeEngine({ seed: 55 });
  engine.registries.enemies.register({
    id: 'test_drone',
    name: '测试无人机',
    color: '#00ff00',
    accentColor: '#ffffff',
    maxHp: 30,
    speed: 100,
    damage: 5,
    score: 500,
    xp: 50,
    w: 36,
    h: 36,
    behavior: 'chase',
    attackCooldown: 1,
    shape: 'box',
  });
  engine.startGame();
  const drone = engine.spawnEnemyById('test_drone', 500);
  assert.ok(drone);
  assert.equal(drone.name, '测试无人机');
  assert.equal(drone.score, 500);
});

test('XP gain triggers LEVEL_UP and applying upgrade returns to PLAYING', () => {
  const engine = new LuckyThreeEngine({ seed: 88 });
  engine.startGame();
  engine.gainXp(100);
  assert.equal(engine.phase, 'LEVEL_UP');
  assert.equal(engine.pendingUpgrades.length, 3);

  const ok = engine.applyUpgradeChoice(0);
  assert.equal(ok, true);
  assert.equal(engine.phase, 'PLAYING');
  assert.equal(engine.player.level, 2);
});

test('floating text stacks vertically to avoid overlap at same coordinates', () => {
  const engine = new LuckyThreeEngine({ seed: 11 });
  engine.addFloatingText(400, 420, '保洁·秀兰 登场!', '#7dd3fc', 16);
  engine.addFloatingText(400, 420, '高压泡泡炮!', '#7dd3fc', 18);
  assert.equal(engine.floatingTexts.length, 2);
  const gap = Math.abs(engine.floatingTexts[0].y - engine.floatingTexts[1].y);
  assert.ok(gap >= 24, `expected vertical gap >= 24, got ${gap}`);
});

test('baojie high-pressure bubble barrage fires tight horizontal fan', () => {
  const engine = new LuckyThreeEngine({ seed: 12 });
  engine.startGame();
  engine.switchCharacter(1);
  const input = createEmptyInput();
  input.skillJustPressed = true;
  engine.stepFixed(THEME.fixedDt, input);
  const bubbles = engine.projectiles.filter((p) => p.kind === 'bubble');
  assert.ok(bubbles.length >= 5, `expected >= 5 bubbles, got ${bubbles.length}`);
  for (const b of bubbles) {
    assert.ok(Math.abs(b.vx) > Math.abs(b.vy) * 4, `expected mostly horizontal bubble: vx=${b.vx}, vy=${b.vy}`);
  }
});

test('dropped item magnet pulls toward player and applies heal bonus', () => {
  const engine = new LuckyThreeEngine({ seed: 21 });
  engine.startGame();
  engine.enemies = [];
  engine.player.hp = 60;
  engine.items.push({
    uid: 999,
    configId: 'bento',
    kind: 'heal',
    name: '热包子',
    color: '#fef3c7',
    accentColor: '#f59e0b',
    value: 28,
    duration: 0,
    x: engine.player.x + engine.player.w / 2 + 85,
    y: THEME.groundY - 16,
    vy: 0,
    r: 16,
    life: 10,
    bobPhase: 0,
    dead: false,
  });

  const input = createEmptyInput();
  for (let i = 0; i < 35; i++) {
    engine.stepFixed(THEME.fixedDt, input);
  }
  assert.equal(engine.items.length, 0, 'item should be magnetized and collected');
  assert.ok(engine.player.hp > 60, 'player should be healed after picking up bento');
});

test('wave 5 spawns mecha boss and enters phase 2 below 50 percent HP', () => {
  const engine = new LuckyThreeEngine({ seed: 33 });
  engine.startGame();
  engine.wave = 5;
  engine.waveTimer = 0;
  engine.bossSpawnedForWave = -1;
  engine.enemies = [];

  engine.stepFixed(THEME.fixedDt, createEmptyInput());
  const boss = engine.bossEntity;
  assert.ok(boss, 'wave 5 should spawn boss mecha');
  assert.equal(boss.phase, 1);

  boss.hp = Math.floor(boss.maxHp * 0.4);
  engine.stepFixed(THEME.fixedDt, createEmptyInput());
  assert.equal(boss.phase, 2, 'boss should enter phase 2 below 50% HP');
});
