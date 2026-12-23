# LuckyThree (吉祥三宝：社区大作战) — BACKLOG

> 架构基线：严格解耦的 TypeScript 工程（`src/logic/` 纯无头逻辑、禁止引用 DOM/Canvas；`src/render/` 纯代码程序化 Canvas 2D 渲染；`src/audio/` Web Audio API 合成器；`src/data/` 数据驱动注册表配置）。与 `LuckyThree/` Cocos Creator 3.8.3 工程目录共存，核心逻辑可无痛复用至 Cocos。

## 前 5 轮迭代路线图（全部完成 ✅）

### [P0] Iter 1 — 最小可玩闭环（MVP）✅
- [x] 初始化 `package.json`、`tsconfig.json`、esbuild 构建脚本与 `node:test` 测试脚本
- [x] 搭建 `src/logic/` 纯逻辑层：固定时间步长（1/60s + delta clamp）、状态机（`TITLE` → `PLAYING` → `PAUSED` → `GAME_OVER` → `PLAYING`）、Registry 注册表模式
- [x] 实现 `src/data/` 基础配置：颜色主题、三位主角基础属性、基础敌人、基础波次
- [x] 实现玩家操控（移动、跳跃、普攻、切换角色 `1/2/3/Tab`）、波次刷怪、碰撞、得分、血量与失败重开
- [x] 实现 `src/render/` 程序化 Canvas 2D 渲染器与 `src/audio/` 基础音效合成器
- [x] 暴露 `window.__GAME_DEBUG__`（`getState()`、`step(frames)`）
- [x] 完成单元测试（7/7）与 Playwright 冒烟测试（含标题/战斗/结算截图）

### [P1] Iter 2 — 三宝差异化技能与核心手感（Game Feel）✅
- [x] 修复浮动文字垂直堆叠冲突（避免切人提示与技能提示重叠）
- [x] 优化「高压泡泡炮」发射角度与高度，避免底层泡泡提前撞地
- [x] 增强社区大门牌坊（`幸福里 · 吉祥社区`）层次与位置，避开主角头顶文字区
- [x] 新增冲锋残影视觉与对应单元测试（9/9）

### [P1] Iter 3 — 道具掉落、经验成长与肉鸽升级✅
- [x] 新增掉落物 `145px` 磁吸拾取与脉动发光光环
- [x] 新增 HUD 冰美式加速倒计时与已获取升级徽章行
- [x] 补充磁吸拾取与回血单元测试（10/10）

### [P2] Iter 4 — 多样敌人、关卡阶段与 Boss 战✅
- [x] 在黄昏/夜晚离屏背景缓存中新增温暖社区路灯与光锥
- [x] 暴露 `window.__GAME_DEBUG__.setWave(wave)` 验证第 5 波夜巡 Boss 战
- [x] 新增 Boss 生成与二阶段单元测试（11/11）及 `screenshots/boss.png` 视觉验证

### [P2] Iter 5 — 体验打磨、按键速查、架构隔离自查与最终 QA✅
- [x] 在暂停菜单补充完整按键速查表
- [x] 静态检查确认 `src/logic/` 与 `src/data/` 零 `window` / `document` / `CanvasRenderingContext2D` 引用
- [x] 全量回归测试通过（构建 0 报错、11/11 单测、Playwright 冒烟测试通过）
