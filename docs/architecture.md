# Architecture

> 本文档描述 Solar3D 的**当前**目录组织与渲染流程,是了解项目现状的入口。
>
> - 工具链与 Three.js 大版本迁移的方案与决策记录:[`REFACTOR_PLAN.md`](./REFACTOR_PLAN.md)
> - 重构之后的优化项(压图 / 辉光 / PWA / i18n 等)及其落地状态:[`OPTIMIZATIONS_PLAN.md`](./OPTIMIZATIONS_PLAN.md)
> - `src/config/` 三层分层的推导过程与实测数据:[`config-redesign.md`](./config-redesign.md)

## 分层

```
┌──────────────────────────────────────────────┐
│  HTML 入口(index/earth/planet/satellite.html) │
└──────────────┬───────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────┐
│  应用层 src/app                               │
│  ─ Solar / EarthSystem / PlanetSystem / Sat. │
│    场景门面,组合 lib/scene/ui 完成具体玩法     │
│  ─ controls/{orbit,fly,sync}                 │
│  ─ interactions/raycast                      │
│  ─ ui/gui(控制器切换 / 语言 / Bloom 面板)      │
└──────────────┬───────────────────────────────┘
               │
   ┌───────┬───┴────┬────────┬─────────┐
   ▼       ▼        ▼        ▼         ▼
┌──────┐┌───────┐┌──────┐┌────────┐┌────────┐
│scene ││planets││  ui  ││ config ││  i18n  │
│stars ││Planet+││Panel ││astronomy││ zh/en  │
│lights││11 天体││Notify││ scale / ││        │
└──┬───┘└───┬───┘└───┬──┘│planets/ │└───┬────┘
   │        │        │   │ camera/ │    │
   │        │        │   │controls │    │
   │        │        │   └────┬────┘    │
   ▼        ▼        ▼        ▼         ▼
┌──────────────────────────────────────────────┐
│  准库 src/lib/three-base                      │
│  Base 类(场景/相机/渲染器/loop/resize)+       │
│  loaders / interactions / postprocessing /    │
│  audio / text / shadow / geometry-utils       │
└──────────────────────────────────────────────┘
               │
               ▼
       three / three/addons
```

## 渲染流程(主页 Solar)

1. **构造**:`new Solar("body", debug?)` → Base 构造器读 perspectiveCameraParams / cameraPosition 等。
2. **初始化**:`init()` 顺序(见 `src/app/Solar.ts:69`):
   - createControlPanel(lil-gui:控制器下拉 + Language 下拉)
   - createScene(`THREE.Scene` + 可选 AxesHelper/Stats)
   - createPerspectiveCamera
   - createRenderer(WebGLRenderer,`outputColorSpace = SRGBColorSpace`)
   - createSun → createPlanets(11 个天体;Moon 的公转中心在此绑定为 `earth.getPosition`)
   - createStars(scene/lights 作为纯函数被调用)
   - createLight(AmbientLight + 以 Sun mesh 为光源的 PointLight,intensity 乘 π,见下文色彩章节)
   - createControls(按当前 controlsType 选 orbit/fly/sync)
   - addListeners + setLoop(`renderer.setAnimationLoop`)
   - `new Panel(...)` + 注册 raycast(`setupPlanetRaycast`)
   - setupBloom(建 `EffectComposer`,并给 GUI 挂 Bloom folder)
   - subscribeI18n(语言切换时刷新 Panel 标题与已展示的行星字段)
3. **每帧 update**:
   - Controller.update() 推进全局时间
   - 各 Planet.run() 公转 + 自转
   - sync 模式:相机贴到地球同步卫星位置;fly 模式:flyControls.update(dt)
   - Base 的 loop 优先走 `composer.render()`,未设置 composer 时回落到 `renderer.render()`
4. **点击行星**:raycast 命中 → 按当前语言取 descriptions → 写入 Panel → DOM 显示介绍
5. **切换语言**:GUI 的 Language 下拉 → `setLocale()` → 订阅者(Panel / GUI label)各自重渲染,不刷新页面

## 配置分层

`src/config/` 拆为 5 个聚焦文件,通过 `index.ts` 聚合。核心是**真实数据 / 视觉策略 / 渲染参数三层分离**:

```
astronomy.ts ──> scale.ts ──┬──> planets.ts ──┐
                            └──> camera.ts ───┤
controls.ts ────────────────────────────────┼──> config/index.ts ──> Config(default)
data/descriptions.ts ───────────────────────┘
```

| 文件 | 职责 |
| --- | --- |
| `astronomy.ts` | **事实层**。NASA 口径的真实天文数据(半径 km / 半长轴 km / 周期 h / 倾角 °),纯数据,不依赖 three.js |
| `scale.ts` | **策略层**。real / compare / test 三套缩放;compare 的视觉旋钮集中在 `compareKnobs` |
| `planets.ts` | **装配层**。把 astronomy + scale 组装成 `PlanetParams`,周期统一换算为真实毫秒 |
| `camera.ts` | 初始机位与 FOV,由"要装下多大取景范围"正向推导,与 `SunRadius` 完全解耦 |
| `controls.ts` | 控制器枚举与时间压缩系数 `periodScale` |

常用调整入口:

- 改 `scale.ts` 顶部的 `activeScaleType` 切换 real / compare / test 三套缩放策略
- 改 `compareKnobs.sunRadiusVisualScale`(当前 `1/20`)只影响太阳自身大小,不牵动构图
- 改 `camera.ts` 的 `cameraKnobs.framedRadiusInAu`(当前 `0.82`)调整初始取景范围
- 改 `controls.ts` 的 `defaultControls` 换默认控制器,改 `PERIOD_SCALE_*` 调模拟时间流速
- 业务侧统一通过 `import Config from "@/config"` 访问,与单文件时代 API 完全兼容

> `astronomy.ts` 是配置重构时新增的一层。它与 `scale.ts` 的分工、各视觉旋钮的取值理由与实测数据,详见 [`config-redesign.md`](./config-redesign.md)。

## three-base 的角色

`src/lib/three-base/` 是被刻意保留的"准库代码",**不仅服务于本项目**:

- `Base.ts` 包含场景/相机/渲染器/loop 等可继承的通用能力,本项目 Solar / 各 example 都 extend 它
- 其他模块(loaders / interactions / postprocessing / audio / text / shadow / geometry-utils)作为**独立函数**导出
- 本项目未用到的模块,Vite 8 + Rolldown 会通过 tree-shaking 自动摇出产物
- 未来若抽成独立 npm 包,只需把 `src/lib/three-base/` 整体搬出去

当前本项目实际用到的:`Base`、`interactions`(raycast)、`loaders.loadColorTexture` / `loadFBXModel`、`postprocessing.createBloomComposer`。`audio` / `text` / `shadow` / `geometry-utils` 未被引用。

## 色彩与光照:r128 → r184 的取舍

r128 → r184 跨度 56 个 minor 版本,渲染默认值多次变迁。重构期(P2b)为对齐原项目视觉,曾整体关闭 ColorManagement 并把 `outputColorSpace` 固定为 Linear;**P1-B 加入 Bloom 时已切换到 r184 推荐路径**(见 `OPTIMIZATIONS_PLAN.md` §2.7 方案 A)。当前实际状态:

| 项 | r128 默认 | r184 默认 | 本项目当前 |
| --- | --- | --- | --- |
| ColorManagement | 关 | 开 | **开**(沿用 r184 默认,`Base.ts:14` 起不再显式关闭) |
| outputColorSpace | LinearEncoding | SRGBColorSpace | **SRGBColorSpace**(`Base.ts:78`,与 `OutputPass` 协同) |
| 颜色贴图 colorSpace | 无此概念 | 需显式标注 SRGB | 经 `loadColorTexture()` 统一标注;数据贴图(normal/bump/specular)保持 Linear |
| AmbientLight intensity | 无 1/π 修正 | 物理正确(乘 1/π) | 创建时手动乘 π(`scene/lights.ts:11`) |
| PointLight intensity / decay | 同上 + decay=1 | 物理正确 + decay=2 | 乘 π + 显式 decay=0(`scene/lights.ts:14`) |

即:**色彩管线已经现代化,光照 intensity 仍保留 r128 兼容写法**。后两行的 ×π 是为了避免再动一次全局亮度而保留的;若要彻底物理正确化,需连同 AmbientLight / PointLight 的 intensity 基数与 decay 一并重新配平,属于独立的视觉调参任务。

> 颜色贴图不标注 SRGB 会在 ColorManagement 开启后被当作 linear 数据,叠加 `OutputPass` 的 linear→sRGB 编码后整体泛白 —— 这是 P1-B 期间实际踩过的坑,处理方式记录在 `lib/three-base/loaders.ts` 顶部注释。

## 后处理(Bloom)

- `lib/three-base/postprocessing.ts` 导出 `createBloomComposer(renderer, scene, camera, options)`,pass 顺序为 `RenderPass → UnrealBloomPass → OutputPass`
- 默认参数 `strength 0.3 / radius 0.4 / threshold 0.85`。0.3 是 P1-B 调参后的定值(初版 0.6 过曝)
- `Base` 的 loop 与 `onResize` 都通过 `this.composer` 属性读取,子类在 `init()` 末尾赋值也能生效
- GUI 的 Bloom folder 可实时调这三个参数,仅用于调试,不持久化
- 只有主页 `Solar` 启用;earth / planet / satellite 三个 example 未接入

## i18n

- `src/i18n/` 约 30 行自封装,不引 i18next:`getLocale / setLocale / t / subscribe`
- 词典 `zh.ts` / `en.ts`;星球介绍数据独立在 `src/data/descriptions.{zh,en}.ts`
- `data/descriptions.ts` 是语言无关的出口:`getDescriptions()` 按当前 locale 取值,同时用 Proxy 保留了旧的 `descriptions` 具名导入写法
- 初始语言:`localStorage.solar3d_lang` → 回落到 `navigator.language`
- 切换即生效:Panel 与 GUI label 各自订阅,不刷新页面
- `controls.ts` 只暴露稳定 key(`orbit`/`fly`/`sync`),label 在渲染时翻译,避免运行时比较随语言失效

## PWA

- 由 `vite-plugin-pwa`(generateSW)在 `vite.config.ts` 中配置,`registerType: "autoUpdate"`
- 仅在 `vite build` 时注入 SW,dev 模式不注册,不干扰调试
- `start_url` / `scope` 跟随 `base`(根域名部署,dev / prod 均为 `/`)
- 资源 precache 由 `globPatterns` 自动覆盖 4 个 HTML 入口;图片额外走 CacheFirst 运行时缓存

## 资源加载

- 贴图 / 模型放 `src/assets/{textures,models}/`,通过 ES import 由 Vite 加内容 hash
- 星球贴图统一使用 `.webp`(P1-A 压缩产物);对应的 jpg/png 原图仍保留在仓库中作对照,未被 import,不进产物
- favicon 与 PWA 图标等不参与打包的放 `public/`
- 资源类型由 `src/env.d.ts` 声明,无需 `// @ts-ignore`
- FBX 等需要传 URL 字符串给 loader 的资源,用 `import url from "...?url"` 显式拿

> 已知问题:`satellite_sketchfab.fbx` 内部以相对文件名引用 `panels.png` / `solarpanel_colour.png` / `sandeb_logo.png`,这三张贴图没有任何 import,不会被 Vite emit 到 `dist/`。dev 下 FBXLoader 能从源码目录取到,生产构建下会 404。处理方案见 `OPTIMIZATIONS_PLAN.md` §5。
