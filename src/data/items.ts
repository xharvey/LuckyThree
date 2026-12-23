import type { ItemConfig } from './types';

export const ITEMS: ItemConfig[] = [
  {
    id: 'bento',
    name: '热包子',
    color: '#fef3c7',
    accentColor: '#f59e0b',
    kind: 'heal',
    value: 28,
    dropWeight: 30,
  },
  {
    id: 'coffee',
    name: '冰美式',
    color: '#78350f',
    accentColor: '#38bdf8',
    kind: 'speed',
    value: 1.38,
    duration: 5.5,
    dropWeight: 22,
  },
  {
    id: 'shield',
    name: '防爆盾',
    color: '#3b82f6',
    accentColor: '#bae6fd',
    kind: 'shield',
    value: 35,
    dropWeight: 20,
  },
  {
    id: 'hongbao',
    name: '社区红包',
    color: '#dc2626',
    accentColor: '#fbbf24',
    kind: 'score',
    value: 250,
    dropWeight: 28,
  },
];
