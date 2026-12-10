// Entities, Character Abilities, Enemies & Projectiles
window.Game = window.Game || {};

window.Game.Entities = (function () {
  const CHAR_DEFS = [
    {
      idx: 0,
      key: 'baoan',
      name: '保安·大壮',
      maxHp: 5,
      speed: 245,
      jumpVel: -545,
      maxJumps: 1,
      canGlide: false,
      heavy: true,
      w: 36,
      h: 48,
      color: '#38bdf8'
    },
    {
      idx: 1,
      key: 'baojie',
      name: '保洁·秀兰',
      maxHp: 3,
      speed: 315,
      jumpVel: -575,
      maxJumps: 2,
      canGlide: false,
      heavy: false,
      w: 32,
      h: 44,
      color: '#2dd4bf'
    },
    {
      idx: 2,
      key: 'baomu',
      name: '保姆·桂花',
      maxHp: 4,
      speed: 265,
      jumpVel: -555,
      maxJumps: 1,
      canGlide: true,
      heavy: false,
      w: 34,
      h: 46,
      color: '#fb7185'
    }
  ];

  function createPlayer(def, spawn) {
    return {
      ...def,
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: def.maxHp,
      ko: false,
      onGround: false,
      jumpsLeft: def.maxJumps,
      gliding: false,
      flashlightOn: def.key === 'baoan',
      invuln: 0,
      slipTimer: 0,
      actionTimer: 0,
      actionCd: 0,
      specialTimer: 0,
      specialCd: 0,
      animTime: 0,
      squashX: 1,
      squashY: 1,
      speech: '',
      speechTimer: 0
    };
  }

  function createEnemy(e) {
    const isBoss = e.kind === 'boss';
    return {
      kind: e.kind,
      x: e.x,
      y: e.y,
      spawnX: e.x,
      spawnY: e.y,
      w: isBoss ? 86 : e.kind === 'drone' ? 38 : 36,
      h: isBoss ? 96 : e.kind === 'drone' ? 32 : 44,
      vx: isBoss ? 70 : 65,
      vy: 0,
      facing: -1,
      patrolW: e.patrolW || 160,
      hp: e.hp || 2,
      maxHp: e.hp || 2,
      stunTimer: 0,
      bubbledTimer: 0,
      attackCd: isBoss ? 1.8 : 2.2,
      phase: 1,
      hitFlash: 0,
      dead: false,
      animTime: Math.random() * 10
    };
  }

  return { CHAR_DEFS, createPlayer, createEnemy };
})();
