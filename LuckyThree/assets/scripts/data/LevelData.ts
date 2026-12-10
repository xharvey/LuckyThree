import { CharDef, LevelDef } from '../types/GameTypes';

export const CHAR_DEFS: CharDef[] = [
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
    h: 48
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
    h: 44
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
    h: 46
  }
];

export const LEVELS: LevelDef[] = [
  // =========================================================================
  // LEVEL 1: 保安·大壮引导关 (盾击破门、强光震慑、重压/门禁)
  // =========================================================================
  {
    id: 1,
    name: '第1关：保安·大壮特训',
    subtitle: '【引导关】学习移动跳跃、主技盾击破门/盾反、特技强光震慑与刷门禁！',
    theme: 'gate',
    weather: 'sunny',
    dark: false,
    wind: 0,
    worldWidth: 1650,
    worldHeight: 640,
    parTime: 60,
    soloChar: 0,
    spawns: [{ x: 80, y: 490 }],
    platforms: [
      { x: 0, y: 560, w: 1650, h: 80, type: 'solid' },
      { x: 640, y: 470, w: 180, h: 24, type: 'oneway' },
      { x: 880, y: 400, w: 220, h: 26, type: 'solid' }
    ],
    gates: [
      { id: 'g1', x: 410, y: 420, w: 34, h: 140, cracked: true, open: false },
      { id: 'g2', x: 1180, y: 400, w: 28, h: 160, requiresTerminal: 't1', open: false }
    ],
    terminals: [{ id: 't1', x: 990, y: 352, targetGate: 'g2', label: '门禁终端' }],
    plates: [],
    springs: [{ x: 560, y: 544, w: 54 }],
    items: [{ x: 800, y: 510, kind: 'coffee' }],
    spills: [],
    npcs: [],
    enemies: [
      { x: 620, y: 510, kind: 'thief', patrolW: 120, hp: 1 },
      { x: 1320, y: 510, kind: 'drone', patrolW: 100, hp: 2 }
    ],
    stars: [
      { x: 520, y: 500 },
      { x: 730, y: 420 },
      { x: 1050, y: 350 }
    ],
    hints: [
      { x: 240, y: 460, text: '按【主技/盾击】砸碎前方木障！' },
      { x: 620, y: 410, text: '按【特技/强光】震慑眩晕敌人，跳上高台刷门禁！' },
      { x: 1320, y: 440, text: '无人机发激光时按【盾击】可反弹！' }
    ],
    exit: { x: 1490, y: 470, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 2: 保洁·秀兰引导关 (二段跳、旋风拖把清污、泡泡踩跳)
  // =========================================================================
  {
    id: 2,
    name: '第2关：保洁·秀兰特训',
    subtitle: '【引导关】学习灵活二段跳、主技旋风拖把清污，以及特技泡泡困敌/踩跳！',
    theme: 'gate',
    weather: 'cloudy',
    dark: false,
    wind: 0,
    worldWidth: 1650,
    worldHeight: 640,
    parTime: 60,
    soloChar: 1,
    spawns: [{ x: 80, y: 490 }],
    platforms: [
      { x: 0, y: 560, w: 1650, h: 80, type: 'solid' },
      { x: 660, y: 430, w: 200, h: 24, type: 'oneway' },
      { x: 1080, y: 360, w: 240, h: 26, type: 'solid' },
      { x: 1380, y: 460, w: 270, h: 100, type: 'solid' }
    ],
    gates: [],
    terminals: [],
    plates: [],
    springs: [{ x: 1000, y: 544, w: 54 }],
    items: [{ x: 760, y: 380, kind: 'coffee' }],
    spills: [
      { x: 320, y: 552, w: 140, kind: 'banana' },
      { x: 520, y: 552, w: 140, kind: 'oil' },
      { x: 890, y: 552, w: 140, kind: 'sludge' }
    ],
    npcs: [],
    enemies: [
      { x: 760, y: 510, kind: 'slime', patrolW: 110, hp: 2 },
      { x: 1180, y: 310, kind: 'thief', patrolW: 120, hp: 2 }
    ],
    stars: [
      { x: 400, y: 490 },
      { x: 760, y: 375 },
      { x: 1200, y: 295 }
    ],
    hints: [
      { x: 380, y: 460, text: '按【主技/拖把】清扫地面香蕉皮与油污！' },
      { x: 680, y: 370, text: '连按两次【跳跃】使用二段跳上高台！' },
      { x: 960, y: 440, text: '按【特技/泡泡】困住敌人，还能踩泡泡跳得更高！' }
    ],
    exit: { x: 1500, y: 370, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 3: 保姆·桂花引导关 (撑伞滑翔、热包子投喂/打怪、弹簧垫上高台)
  // =========================================================================
  {
    id: 3,
    name: '第3关：保姆·桂花特训',
    subtitle: '【引导关】学习长按跳跃滑翔、主技投喂安抚与打怪、特技放置弹簧垫！',
    theme: 'rooftop',
    weather: 'snow',
    dark: false,
    wind: 0,
    worldWidth: 1700,
    worldHeight: 640,
    parTime: 65,
    soloChar: 2,
    spawns: [{ x: 80, y: 440 }],
    platforms: [
      { x: 0, y: 500, w: 460, h: 140, type: 'solid' },
      { x: 640, y: 500, w: 460, h: 140, type: 'solid' },
      { x: 1180, y: 360, w: 520, h: 280, type: 'solid' }
    ],
    gates: [],
    terminals: [],
    plates: [],
    items: [{ x: 710, y: 455, kind: 'bento' }],
    spills: [],
    npcs: [
      { x: 780, y: 456, kind: 'dog', calmed: false, msg: '旺财被安抚啦！' },
      { x: 1320, y: 316, kind: 'cat', calmed: false, msg: '小猫开心啦！' }
    ],
    enemies: [
      { x: 940, y: 450, kind: 'thief', patrolW: 100, hp: 2 }
    ],
    stars: [
      { x: 550, y: 410 },
      { x: 850, y: 430 },
      { x: 1260, y: 290 }
    ],
    hints: [
      { x: 340, y: 415, text: '跳过缺口时【长按跳跃】可撑伞空中滑翔！' },
      { x: 820, y: 390, text: '按【主技/投喂】安抚旺财并扔包子打退小偷！' },
      { x: 1060, y: 430, text: '按【特技/弹簧垫】放置垫子，踩上去弹上高台！' }
    ],
    exit: { x: 1520, y: 270, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 4: 地下车库迷踪 (三人配合：强光照明 + 重压机关 + 清污)
  // =========================================================================
  {
    id: 4,
    name: '第4关：地下车库迷踪',
    subtitle: '三人集结！大壮照路与踩重压机关，秀兰清油污，桂花安抚宠物！',
    theme: 'garage',
    weather: 'cloudy',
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
      { x: 820, y: 590, w: 280, h: 50, type: 'solid' },
      { x: 1100, y: 560, w: 1300, h: 80, type: 'solid' },
      { x: 420, y: 430, w: 220, h: 24, type: 'solid' },
      { x: 840, y: 440, w: 210, h: 24, type: 'oneway' },
      { x: 1320, y: 420, w: 240, h: 24, type: 'solid' },
      { x: 1620, y: 330, w: 260, h: 24, type: 'solid' }
    ],
    gates: [
      { id: 'g1', x: 740, y: 400, w: 28, h: 160, requiresPlate: 'p1', open: false },
      { id: 'g2', x: 1920, y: 400, w: 30, h: 160, cracked: true, open: false },
      { id: 'g3', x: 2020, y: 400, w: 28, h: 160, requiresTerminal: 't1', open: false }
    ],
    plates: [{ id: 'p1', x: 500, y: 422, w: 70, targetGate: 'g1', heavyOnly: true }],
    terminals: [{ id: 't1', x: 1740, y: 282, targetGate: 'g3', label: '车库闸机' }],
    springs: [{ x: 340, y: 544, w: 54 }, { x: 1240, y: 544, w: 54 }],
    items: [
      { x: 590, y: 380, kind: 'shield' },
      { x: 1180, y: 510, kind: 'coffee' },
      { x: 1660, y: 280, kind: 'bento' }
    ],
    spills: [
      { x: 840, y: 582, w: 240, kind: 'oil' },
      { x: 1160, y: 552, w: 150, kind: 'sludge' },
      { x: 1420, y: 552, w: 160, kind: 'oil' },
      { x: 1800, y: 552, w: 100, kind: 'sludge' }
    ],
    npcs: [{ x: 1380, y: 376, kind: 'cat', calmed: false, msg: '受惊的橘猫被安抚了！' }],
    enemies: [
      { x: 640, y: 510, kind: 'thief', patrolW: 140, hp: 3 },
      { x: 960, y: 380, kind: 'drone', patrolW: 160, hp: 2 },
      { x: 1280, y: 510, kind: 'slime', patrolW: 200, hp: 3 },
      { x: 1760, y: 510, kind: 'thief', patrolW: 180, hp: 3 },
      { x: 2120, y: 510, kind: 'drone', patrolW: 140, hp: 3 }
    ],
    stars: [
      { x: 460, y: 380 },
      { x: 940, y: 390 },
      { x: 1690, y: 280 },
      { x: 1860, y: 510 }
    ],
    hints: [
      { x: 240, y: 470, text: '停电了！大壮自带手电，按特技震慑敌人！' },
      { x: 510, y: 365, text: '重压机关需要大壮踩住！点顶部【跟随】可留守队友！' }
    ],
    exit: { x: 2220, y: 470, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 5: VIP 豪宅大扫除 (多层机关联动与团队配合)
  // =========================================================================
  {
    id: 5,
    name: '第5关：VIP 豪宅大扫除',
    subtitle: '多层豪宅大作战！清理粘液怪，破解双层激光门！',
    theme: 'penthouse',
    weather: 'snow',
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
      { x: 350, y: 410, w: 500, h: 26, type: 'solid' },
      { x: 1050, y: 410, w: 520, h: 26, type: 'solid' },
      { x: 620, y: 260, w: 420, h: 26, type: 'solid' },
      { x: 1380, y: 260, w: 460, h: 26, type: 'solid' }
    ],
    gates: [
      { id: 'g1', x: 960, y: 400, w: 30, h: 160, cracked: true, open: false },
      { id: 'g2', x: 1880, y: 400, w: 28, h: 160, requiresPlate: 'p1', open: false },
      { id: 'g3', x: 2040, y: 400, w: 28, h: 160, requiresTerminal: 't1', open: false }
    ],
    plates: [{ id: 'p1', x: 1560, y: 252, w: 72, targetGate: 'g2', heavyOnly: true }],
    terminals: [{ id: 't1', x: 800, y: 212, targetGate: 'g3', label: 'VIP主控台' }],
    springs: [{ x: 270, y: 544, w: 54 }, { x: 1300, y: 394, w: 54 }],
    items: [
      { x: 500, y: 360, kind: 'coffee' },
      { x: 980, y: 210, kind: 'bento' },
      { x: 1480, y: 210, kind: 'shield' },
      { x: 1820, y: 510, kind: 'keycard' }
    ],
    spills: [
      { x: 420, y: 402, w: 180, kind: 'sludge' },
      { x: 700, y: 552, w: 200, kind: 'oil' },
      { x: 1180, y: 402, w: 210, kind: 'sludge' },
      { x: 1460, y: 552, w: 240, kind: 'banana' }
    ],
    npcs: [
      { x: 680, y: 216, kind: 'baby', calmed: false, msg: 'VIP小少爷睡着啦！' },
      { x: 1440, y: 216, kind: 'dog', calmed: false, msg: '豪宅看门犬乖巧了！' }
    ],
    enemies: [
      { x: 540, y: 510, kind: 'slime', patrolW: 160, hp: 3 },
      { x: 760, y: 360, kind: 'thief', patrolW: 140, hp: 3 },
      { x: 1300, y: 510, kind: 'slime', patrolW: 200, hp: 3 },
      { x: 1220, y: 360, kind: 'drone', patrolW: 200, hp: 3 },
      { x: 1660, y: 210, kind: 'thief', patrolW: 150, hp: 4 },
      { x: 2140, y: 510, kind: 'drone', patrolW: 140, hp: 3 }
    ],
    stars: [
      { x: 460, y: 360 },
      { x: 900, y: 210 },
      { x: 1440, y: 360 },
      { x: 1740, y: 210 }
    ],
    hints: [{ x: 260, y: 470, text: '先上二楼拿主控权限，再让大壮上三楼压住重型机关！' }],
    exit: { x: 2260, y: 470, w: 80, h: 90 }
  },

  // =========================================================================
  // LEVEL 6: 黑心物业总决战 (Final Boss)
  // =========================================================================
  {
    id: 6,
    name: '第6关：黑心物业总决战',
    subtitle: '击败驾驶“垃圾分类机甲”的黑心物业经理，守护社区和平！',
    theme: 'boss',
    weather: 'rain',
    dark: false,
    wind: 0,
    worldWidth: 1400,
    worldHeight: 640,
    parTime: 130,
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
    springs: [{ x: 110, y: 544, w: 54 }, { x: 1230, y: 544, w: 54 }],
    items: [
      { x: 240, y: 370, kind: 'bento' },
      { x: 640, y: 300, kind: 'shield' },
      { x: 1060, y: 370, kind: 'coffee' }
    ],
    spills: [{ x: 520, y: 552, w: 160, kind: 'sludge' }],
    npcs: [],
    enemies: [{ x: 1020, y: 430, kind: 'boss', patrolW: 480, hp: 28 }],
    stars: [
      { x: 290, y: 370 },
      { x: 700, y: 290 },
      { x: 1110, y: 370 }
    ],
    hints: [{ x: 340, y: 480, text: 'Boss发导弹时大壮盾反！秀兰清毒液，桂花投喂回血！' }],
    exit: { x: 1260, y: 470, w: 80, h: 90 }
  }
];
