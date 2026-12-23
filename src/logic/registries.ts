import { CHARACTERS } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import { STAGES } from '../data/stages';
import { UPGRADES } from '../data/upgrades';
import type {
  CharConfig,
  EnemyConfig,
  ItemConfig,
  StageWaveConfig,
  UpgradeConfig,
} from '../data/types';

export class Registry<T extends { id: string }> {
  private readonly items = new Map<string, T>();

  register(entry: T): void {
    this.items.set(entry.id, entry);
  }

  get(id: string): T | undefined {
    return this.items.get(id);
  }

  all(): T[] {
    return Array.from(this.items.values());
  }

  has(id: string): boolean {
    return this.items.has(id);
  }

  clear(): void {
    this.items.clear();
  }
}

export class StageRegistry {
  private readonly stages: StageWaveConfig[] = [];

  register(stage: StageWaveConfig): void {
    const idx = this.stages.findIndex((s) => s.wave === stage.wave);
    if (idx >= 0) {
      this.stages[idx] = stage;
    } else {
      this.stages.push(stage);
      this.stages.sort((a, b) => a.wave - b.wave);
    }
  }

  getForWave(wave: number): StageWaveConfig {
    const exact = this.stages.find((s) => s.wave === wave);
    if (exact) return exact;
    const base = this.stages[this.stages.length - 1];
    const extra = Math.max(0, wave - base.wave);
    return {
      ...base,
      wave,
      title: `无尽夜巡 第${wave}波`,
      spawnInterval: Math.max(0.75, base.spawnInterval - extra * 0.08),
      maxEnemies: Math.min(14, base.maxEnemies + extra),
      bossId: wave % 5 === 0 ? 'mecha' : undefined,
      timeOfDay: wave % 3 === 0 ? 'dusk' : wave % 3 === 1 ? 'day' : 'night',
    };
  }

  all(): StageWaveConfig[] {
    return [...this.stages];
  }
}

export function createDefaultRegistries() {
  const characters = new Registry<CharConfig>();
  const enemies = new Registry<EnemyConfig>();
  const items = new Registry<ItemConfig>();
  const upgrades = new Registry<UpgradeConfig>();
  const stages = new StageRegistry();

  for (const c of CHARACTERS) characters.register(c);
  for (const e of ENEMIES) enemies.register(e);
  for (const i of ITEMS) items.register(i);
  for (const u of UPGRADES) upgrades.register(u);
  for (const s of STAGES) stages.register(s);

  return { characters, enemies, items, upgrades, stages };
}

export type GameRegistries = ReturnType<typeof createDefaultRegistries>;
