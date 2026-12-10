# 吉祥三宝：社区大作战 (Cocos Creator 3.8.x 跨平台小游戏版)

本项目已从纯代码 Canvas 渲染重构为 **Cocos Creator 3.8.x TypeScript + Sprite/UI 资源架构**，支持一键构建发布到各大跨平台小游戏与移动端：

## 目录结构
- `assets/resources/textures/ui/`：9宫格面板、按钮、角色卡、横屏虚拟摇杆/技能按键 PNG 资源
- `assets/resources/textures/sprites/`：三位主角（保安·大壮、保洁·秀兰、保姆·桂花）、敌人、Boss 机甲、NPC 精灵图
- `assets/resources/textures/world/`：平台、木障/激光门、机关、污渍、星星、气泡、弹簧垫、包子等场景资源
- `assets/scripts/types/GameTypes.ts`：完整 TypeScript 数据类型定义
- `assets/scripts/data/LevelData.ts`：5 个完整关卡数据
- `assets/scripts/core/AudioSynth.ts`：跨平台安全音频合成（兼容无 WebAudio 的小游戏环境）
- `assets/scripts/core/SpriteWorldView.ts`：基于 `Sprite`、`Label`、`UITransform` 的场景节点渲染器
- `assets/scripts/core/GameMain.ts`：核心玩法引擎、横屏多点触控手柄、`sys.localStorage` 存档
- `assets/scenes/Main.scene`：主场景（已挂载 `Canvas` 与 `GameMain`）

## 如何运行与发布小游戏
1. 使用 **Cocos Creator 3.8.3**（已安装于 `D:\develop\CocosCreator\3.8.3\CocosCreator.exe`）打开工程目录 `f:\sgs\xGame\LuckyThree`。
2. 打开场景 `assets/scenes/Main.scene`，点击顶部 **预览（浏览器/模拟器）** 即可直接游玩。
3. **跨平台发布小游戏**：
   - 点击菜单栏 **项目 -> 构建发布**。
   - **设备方向**选择 **Landscape（横屏）**。
   - 选择目标平台：**微信小游戏**、**抖音小游戏**、**支付宝小游戏** 或 **Web Mobile**，点击 **构建** 即可生成对应小游戏包。
