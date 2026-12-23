import type { StageWaveConfig } from './types';

export const STAGES: StageWaveConfig[] = [
  {
    wave: 1,
    title: '早高峰大门口',
    duration: 24,
    spawnInterval: 2.0,
    maxEnemies: 5,
    enemies: [{ id: 'scooter', weight: 100 }],
    timeOfDay: 'day',
  },
  {
    wave: 2,
    title: '午后垃圾分类站',
    duration: 28,
    spawnInterval: 1.75,
    maxEnemies: 7,
    enemies: [
      { id: 'scooter', weight: 55 },
      { id: 'sludge', weight: 45 },
    ],
    timeOfDay: 'day',
  },
  {
    wave: 3,
    title: '黄昏广场舞战线',
    duration: 32,
    spawnInterval: 1.55,
    maxEnemies: 8,
    enemies: [
      { id: 'scooter', weight: 35 },
      { id: 'sludge', weight: 35 },
      { id: 'speaker', weight: 30 },
    ],
    timeOfDay: 'dusk',
  },
  {
    wave: 4,
    title: '晚间快递堆积区',
    duration: 34,
    spawnInterval: 1.35,
    maxEnemies: 9,
    enemies: [
      { id: 'sludge', weight: 30 },
      { id: 'speaker', weight: 30 },
      { id: 'box', weight: 40 },
    ],
    timeOfDay: 'dusk',
  },
  {
    wave: 5,
    title: '夜巡终战：违建机甲',
    duration: 60,
    spawnInterval: 2.4,
    maxEnemies: 6,
    enemies: [
      { id: 'scooter', weight: 40 },
      { id: 'sludge', weight: 30 },
      { id: 'speaker', weight: 30 },
    ],
    bossId: 'mecha',
    timeOfDay: 'night',
  },
];
