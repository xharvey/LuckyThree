// 5 Handcrafted Levels for 吉祥三宝：社区大作战
window.Game = window.Game || {};

window.Game.LEVELS = [
  // =========================================================================
  // LEVEL 1: 小区大门危机 (Gatehouse Crisis) - Core Teamwork Tutorial
  // =========================================================================
  {
    id: 1,
    name: '第1关：小区大门危机',
    subtitle: '破门、清污、架弹簧垫，配合通过小区入口！',
    theme: 'gate',
    dark: false,
    wind: 0,
    worldWidth: 2200,
    worldHeight: 640,
    parTime: 75,
    spawns: [
      { x: 70, y: 490 },
      { x: 115, y: 490 },
      { x: 160, y: 490 }
    ],
    platforms: [
      { x: 0, y: 560, w: 2200, h: 80, type: 'solid' },
      // Mid step & high balcony
      { x: 580, y: 470, w: 150, h: 24, type: 'oneway' },
      { x: 760, y: 380, w: 260, h: 26, type: 'solid' },
      // Second area raised deck
      { x: 1220, y: 430, w: 220, h: 24, type: 'solid' },
      { x: 1500, y: 350, w: 260, h: 26, type: 'solid' },
      // Exit platform
      { x: 1850, y: 460, w: 350, h: 100, type: 'solid' }
    ],
    gates: [
      // Cracked wooden barricade - Bao'an smashes with J
      { id: 'g1', x: 430, y: 420, w: 34, h: 140, color: '#d97706', cracked: true, open: false },
      // Security laser gate - opened by terminal on high balcony
      { id: 'g2', x: 1110, y: 400, w: 28, h: 160, color: '#38bdf8', requiresTerminal: 't1', open: false }
    ],
    terminals: [
      { id: 't1', x: 890, y: 332, targetGate: 'g2', label: '门禁终端' }
    ],
    plates: [],
    spills: [
      { x: 520, y: 552, w: 130, kind: 'banana' },
      { x: 1250, y: 422, w: 150, kind: 'oil' },
      { x: 1600, y: 552, w: 170, kind: 'sludge' }
    ],
    npcs: [
      { x: 1540, y: 306, kind: 'dog', calmed: false, msg: '旺财冷静下来了！' }
    ],
    enemies: [
      { x: 930, y: 510, kind: 'thief', patrolW: 160, hp: 2 },
      { x: 1720, y: 510, kind: 'thief', patrolW: 120, hp: 2 }
    ],
    stars: [
      { x: 650, y: 420 },
      { x: 830, y: 330 },
      { x: 1330, y: 380 },
      { x: 1630, y: 300 }
    ],
    hints: [
      { x: 250, y: 460, text: '按 1 切保安大壮，J 砸碎木障！' },
      { x: 540, y: 495, text: '按 2 切保洁秀兰，J 扫除香蕉皮！' },
      { x: 720, y: 500, text: '按 3 切保姆桂花，K 放弹簧垫上高台！' },
      { x: 1450, y: 290, text: '桂花按 J 投喂热包子安抚暴躁旺财！' }
    ],
    exit: { x: 2040, y: 370, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 2: 地下车库迷踪 (Dark Basement Garage) - Flashlight & Pressure Plates
  // =========================================================================
  {
    id: 2,
    name: '第2关：地下车库迷踪',
    subtitle: '停电车库！大壮开强光手电照路，双人配合踩机关开门！',
    theme: 'garage',
    dark: true,
    wind: 0,
    worldWidth: 2400,
    worldHeight: 640,
    parTime: 90,
    spawns: [
      { x: 60, y: 490 },
      { x: 105, y: 490 },
      { x: 150, y: 490 }
    ],
    platforms: [
      { x: 0, y: 560, w: 820, h: 80, type: 'solid' },
      // Gap over toxic oil pit
      { x: 820, y: 590, w: 280, h: 50, type: 'solid' },
      { x: 1100, y: 560, w: 1300, h: 80, type: 'solid' },
      // Garage upper decks
      { x: 420, y: 430, w: 220, h: 24, type: 'solid' },
      { x: 840, y: 440, w: 210, h: 24, type: 'oneway' },
      { x: 1320, y: 420, w: 240, h: 24, type: 'solid' },
      { x: 1620, y: 330, w: 260, h: 24, type: 'solid' }
    ],
    gates: [
      { id: 'g1', x: 740, y: 400, w: 28, h: 160, color: '#fbbf24', requiresPlate: 'p1', open: false },
      { id: 'g2', x: 1920, y: 400, w: 30, h: 160, color: '#ef4444', cracked: true, open: false },
      { id: 'g3', x: 2020, y: 400, w: 28, h: 160, color: '#38bdf8', requiresTerminal: 't1', open: false }
    ],
    plates: [
      { id: 'p1', x: 500, y: 422, w: 70, targetGate: 'g1', heavyOnly: true }
    ],
    terminals: [
      { id: 't1', x: 1740, y: 282, targetGate: 'g3', label: '车库闸机' }
    ],
    spills: [
      { x: 840, y: 582, w: 240, kind: 'oil' },
      { x: 1160, y: 552, w: 150, kind: 'sludge' },
      { x: 1420, y: 552, w: 160, kind: 'oil' }
    ],
    npcs: [
      { x: 1380, y: 376, kind: 'cat', calmed: false, msg: '受惊的橘猫被安抚了！' }
    ],
    enemies: [
      { x: 640, y: 510, kind: 'thief', patrolW: 140, hp: 2 },
      { x: 1280, y: 510, kind: 'drone', patrolW: 200, hp: 2 },
      { x: 1760, y: 510, kind: 'thief', patrolW: 180, hp: 3 }
    ],
    stars: [
      { x: 460, y: 380 },
      { x: 940, y: 390 },
      { x: 1690, y: 280 },
      { x: 1860, y: 510 }
    ],
    hints: [
      { x: 240, y: 470, text: '停电了！大壮按 K 开启强光手电筒照亮并震慑敌人！' },
      { x: 510, y: 365, text: '重型压力板需要大壮踩住！按 F 取消跟随让大壮留守！' }
    ],
    exit: { x: 2220, y: 470, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 3: 暴雨天台大抢险 (Stormy Rooftop Rescue) - Wind, Gliding & Bubbles
  // =========================================================================
  {
    id: 3,
    name: '第3关：暴雨天台大抢险',
    subtitle: '强风来袭！桂花撑伞滑翔、秀兰泡泡垫脚、大壮盾反无人机！',
    theme: 'rooftop',
    dark: false,
    wind: -45,
    worldWidth: 2500,
    worldHeight: 640,
    parTime: 95,
    spawns: [
      { x: 60, y: 440 },
      { x: 105, y: 440 },
      { x: 150, y: 440 }
    ],
    platforms: [
      { x: 0, y: 500, w: 460, h: 140, type: 'solid' },
      // Rooftop gaps!
      { x: 620, y: 460, w: 320, h: 180, type: 'solid' },
      { x: 1120, y: 410, w: 340, h: 230, type: 'solid' },
      { x: 1320, y: 290, w: 180, h: 24, type: 'oneway' },
      { x: 1640, y: 460, w: 340, h: 180, type: 'solid' },
      { x: 2140, y: 420, w: 360, h: 220, type: 'solid' }
    ],
    gates: [
      { id: 'g1', x: 1400, y: 250, w: 28, h: 160, color: '#38bdf8', requiresTerminal: 't1', open: false }
    ],
    terminals: [
      { id: 't1', x: 1360, y: 242, targetGate: 'g1', label: '天台门禁' }
    ],
    plates: [],
    spills: [
      { x: 660, y: 452, w: 130, kind: 'oil' },
      { x: 1690, y: 452, w: 140, kind: 'sludge' }
    ],
    npcs: [
      { x: 860, y: 416, kind: 'cat', calmed: false, msg: '小猫被安全抱下天台！' },
      { x: 1900, y: 416, kind: 'baby', calmed: false, msg: '吓哭的宝宝破涕为笑了！' }
    ],
    enemies: [
      { x: 780, y: 380, kind: 'drone', patrolW: 160, hp: 2 },
      { x: 1240, y: 340, kind: 'drone', patrolW: 180, hp: 2 },
      { x: 1780, y: 380, kind: 'drone', patrolW: 200, hp: 3 }
    ],
    stars: [
      { x: 540, y: 380 },
      { x: 1030, y: 340 },
      { x: 1420, y: 230 },
      { x: 2060, y: 350 }
    ],
    hints: [
      { x: 310, y: 410, text: '大风吹！桂花长按 Space 滑翔，秀兰 K 放泡泡可踩跳！' },
      { x: 1180, y: 340, text: '无人机发射激光，大壮按 J 举盾可直接反弹！' }
    ],
    exit: { x: 2340, y: 330, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 4: VIP 豪宅大扫除 (VIP Penthouse Chaos) - Multi-Floor & Sludge
  // =========================================================================
  {
    id: 4,
    name: '第4关：VIP 豪宅大扫除',
    subtitle: '暴走扫地机弄脏了豪宅！清理粘液怪，破解双层激光门！',
    theme: 'penthouse',
    dark: false,
    wind: 0,
    worldWidth: 2450,
    worldHeight: 640,
    parTime: 100,
    spawns: [
      { x: 60, y: 490 },
      { x: 105, y: 490 },
      { x: 150, y: 490 }
    ],
    platforms: [
      { x: 0, y: 560, w: 2450, h: 80, type: 'solid' },
      // Floor 2
      { x: 350, y: 410, w: 500, h: 26, type: 'solid' },
      { x: 1050, y: 410, w: 520, h: 26, type: 'solid' },
      // Floor 3
      { x: 620, y: 260, w: 420, h: 26, type: 'solid' },
      { x: 1380, y: 260, w: 460, h: 26, type: 'solid' }
    ],
    gates: [
      { id: 'g1', x: 960, y: 400, w: 30, h: 160, color: '#fbbf24', cracked: true, open: false },
      { id: 'g2', x: 1880, y: 400, w: 28, h: 160, color: '#a855f7', requiresPlate: 'p1', open: false },
      { id: 'g3', x: 2040, y: 400, w: 28, h: 160, color: '#38bdf8', requiresTerminal: 't1', open: false }
    ],
    plates: [
      { id: 'p1', x: 1560, y: 252, w: 72, targetGate: 'g2', heavyOnly: true }
    ],
    terminals: [
      { id: 't1', x: 800, y: 212, targetGate: 'g3', label: 'VIP主控台' }
    ],
    spills: [
      { x: 420, y: 402, w: 180, kind: 'sludge' },
      { x: 700, y: 552, w: 200, kind: 'oil' },
      { x: 1180, y: 402, w: 210, kind: 'sludge' },
      { x: 1460, y: 552, w: 240, kind: 'banana' }
    ],
    npcs: [
      { x: 680, y: 216, kind: 'baby', calmed: false, msg: 'VIP小少爷睡着啦！' }
    ],
    enemies: [
      { x: 540, y: 510, kind: 'slime', patrolW: 160, hp: 2 },
      { x: 1300, y: 510, kind: 'slime', patrolW: 200, hp: 3 },
      { x: 1220, y: 360, kind: 'drone', patrolW: 200, hp: 2 },
      { x: 1660, y: 210, kind: 'thief', patrolW: 150, hp: 3 }
    ],
    stars: [
      { x: 460, y: 360 },
      { x: 900, y: 210 },
      { x: 1440, y: 360 },
      { x: 1740, y: 210 }
    ],
    hints: [
      { x: 260, y: 470, text: '先上二楼拿主控权限，再让大壮上三楼压住重型机关！' }
    ],
    exit: { x: 2260, y: 470, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 5: 社区总决战·黑心物业 Boss (Final Boss Arena)
  // =========================================================================
  {
    id: 5,
    name: '第5关：黑心物业总决战',
    subtitle: '击败驾驶“垃圾分类机甲”的黑心物业经理，守护社区和平！',
    theme: 'boss',
    dark: false,
    wind: 0,
    worldWidth: 1400,
    worldHeight: 640,
    parTime: 110,
    isBossLevel: true,
    spawns: [
      { x: 100, y: 490 },
      { x: 150, y: 490 },
      { x: 200, y: 490 }
    ],
    platforms: [
      { x: 0, y: 560, w: 1400, h: 80, type: 'solid' },
      { x: 180, y: 420, w: 220, h: 24, type: 'oneway' },
      { x: 580, y: 350, w: 240, h: 24, type: 'oneway' },
      { x: 1000, y: 420, w: 220, h: 24, type: 'oneway' }
    ],
    gates: [],
    plates: [],
    terminals: [],
    spills: [
      { x: 520, y: 552, w: 160, kind: 'sludge' }
    ],
    npcs: [],
    enemies: [
      { x: 1060, y: 420, kind: 'boss', patrolW: 400, hp: 18 }
    ],
    stars: [
      { x: 290, y: 370 },
      { x: 700, y: 290 },
      { x: 1110, y: 370 }
    ],
    hints: [
      { x: 340, y: 480, text: 'Boss发导弹时大壮用 J 盾反！秀兰清地面毒液，桂花投喂回血！' }
    ],
    exit: { x: 1260, y: 470, w: 80, h: 90 }
  }
];
