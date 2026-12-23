# LuckyThree (吉祥三宝：社区大作战) — ITERATION_LOG

记录每一轮迭代的变更内容、自动化验收结果与玩家视角反思。

---

## Iter 1 — 初始化解耦 TS 架构与 MVP 可玩闭环
- **状态**：✅ 验收通过
- **核心变更**：
  - 初始化 `package.json`、`tsconfig.json`，配置 `esbuild` 打包与 `node:test` 无头测试。
  - 建立纯逻辑层 `src/logic/engine.ts`、`src/logic/registries.ts`（零 DOM/Canvas 依赖），实现固定时间步长 `1/60s` + `delta clamp (0.05s)`、完整状态机与可扩展注册表。
  - 建立数据驱动配置层 `src/data/`（`types.ts`、`theme.ts`、`characters.ts`、`enemies.ts`、`items.ts`、`upgrades.ts`、`stages.ts`）。
  - 建立程序化渲染层 `src/render/renderer.ts`（离屏 Canvas 缓存白天/黄昏/夜晚社区背景、几何+贝塞尔角色与敌人、粒子、浮动文字、HUD）。
  - 建立程序化音频层 `src/audio/synth.ts`（Web Audio API 合成攻击/受击/技能/升级/UI/背景氛围）。
  - 暴露 `window.__GAME_DEBUG__` 探针，提供 `getState()`、`step(frames)` 与 `forceGameOver()`。
- **验收结果**：
  - `npm run build`：0 报错（`dist/bundle.js` 70.8kb）。
  - `npm test`：7/7 通过（碰撞、状态机、边界与 delta clamp、切人、近战得分、注册表扩展、XP 升级）。
  - `python3 tests/smoke.py`：0 `console.error` / 0 `pageerror`，Canvas 非空，状态流转与重开重置均通过，已截取 `title.png`、`battle.png`、`gameover.png`。
- **视觉自查与玩家视角反思**：
  1. 快速切人并放技能时，浮动文字发生重叠，需要加入垂直防重叠偏移逻辑。
  2. 「高压泡泡炮」弹道扩散过陡，视觉上接近垂直一排，应收窄角度并略微抬高发射点。
  3. 社区牌坊 `幸福里 · 吉祥社区` 高度偏低，容易与主角头顶战斗文字冲突且受树木遮挡，应抬高并补全立柱层次。

---

## Iter 2 — 三宝差异化技能与核心手感（Game Feel）
- **状态**：✅ 验收通过
- **核心变更**：
  - 修复 `src/logic/engine.ts` 中 `addFloatingText()` 的垂直防重叠偏移逻辑，避免切人与技能提示叠字。
  - 优化保洁·秀兰「高压泡泡炮」发射角度与前向错位，形成清晰横向扇形弹幕。
  - 抬高并丰富 `src/render/renderer.ts` 中的「幸福里 · 吉祥社区」牌坊（新增立柱、横梁与红灯笼），彻底避开战斗文字区。
  - 新增冲锋技能残影反馈（`dashTimer > 0`），并补充对应单元测试（共 9/9 通过）。
- **验收结果**：
  - `npm run build`：0 报错（`dist/bundle.js` 72.0kb）。
  - `npm test`：9/9 通过。
  - `python3 tests/smoke.py`：全部通过，已人工复核 `battle.png` 视觉效果大幅提升。
- **玩家视角反思**：
  1. 掉落物目前需要玩家完全撞上去才能拾取，战斗激烈时略显费力，应加入近距离磁吸拾取（Magnet Pickup）手感。
  2. 升级界面 (`LEVEL_UP`) 虽已实现，但缺少已获取升级的 HUD 状态指示，玩家不容易记住自己叠加了哪些流派加成。

---

## Iter 3 — 道具掉落磁吸、经验成长与升级 HUD 反馈
- **状态**：✅ 验收通过
- **核心变更**：
  - 在 `src/logic/engine.ts` 中新增 `145px` 范围的掉落物磁吸拾取（Magnet Pickup），激烈战斗时无需精准贴身也能顺畅拾取热包子/冰美式/防爆盾/社区红包。
  - 在 `src/render/renderer.ts` 中为掉落物添加脉动发光光环，并在左上角 HUD 下方新增「冰美式加速倒计时」与「已获取升级徽章行」。
  - 新增磁吸拾取与回血效果单元测试（共 10/10 通过）。
- **验收结果**：
  - `npm run build`：0 报错（`dist/bundle.js` 73.6kb）。
  - `npm test`：10/10 通过。
  - `python3 tests/smoke.py`：0 错误通过。
- **玩家视角反思**：
  1. 敌人种类在前期切换还不够突出，缺少让玩家一眼辨识的波次/Boss 阶段视觉氛围（如夜晚模式下的路灯与 Boss 警戒光效）。
  2. 调试探针目前未提供直接跳转波次或生成 Boss 的辅助方法，不利于自动化测试验证第 5 波 Boss 战与夜晚背景切换。

---

## Iter 4 — 多样敌人、昼夜氛围与 Boss 战
- **状态**：✅ 验收通过
- **核心变更**：
  - 在 `src/render/renderer.ts` 黄昏/夜晚离屏背景缓存中新增温暖社区路灯与光锥，显著提升夜间战斗层次与辨识度。
  - 在 `window.__GAME_DEBUG__` 暴露 `setWave(wave)` 探针方法，支持自动化验证第 5 波夜巡 Boss 战。
  - 新增 Boss 生成与二阶段狂暴（<50% HP）单元测试（11/11 通过），并扩展 `tests/smoke.py` 自动校验 `bossActive` 并截取 `screenshots/boss.png`。
- **验收结果**：
  - `npm run build`：0 报错（`dist/bundle.js` 74.7kb）。
  - `npm test`：11/11 通过。
  - `python3 tests/smoke.py`：全部通过，已人工复核 `boss.png`（受击闪白、暴击浮字、Boss 血条、连击数与路灯夜景均表现清晰）。
- **玩家视角反思**：
  1. 暂停菜单目前只有「继续战斗」和「重新开始」，补充简明按键速查表会更友好。
  2. 最后一轮应更新 `BACKLOG.md` 状态并做一次全量文档与回归检查，确保仓库整洁、可维护、随时可交付。

---

## Iter 5 — 体验打磨、架构隔离自查与最终 QA
- **状态**：✅ 验收通过
- **核心变更**：
  - 在 `index.html` 暂停菜单中新增完整按键速查表。
  - 执行静态架构隔离自查：确认 `src/logic/` 与 `src/data/` 下 **0 处**引用 `window`、`document` 或 `CanvasRenderingContext2D`。
  - 标记 `BACKLOG.md` 前 5 轮全部完成。
- **验收结果**：
  - `npm run build`：0 报错（`dist/bundle.js` 74.7kb）。
  - `npm test`：11/11 通过。
  - `python3 tests/smoke.py`：0 `console.error` / 0 `pageerror`，`title.png`、`battle.png`、`boss.png`、`gameover.png` 全部验证通过。
