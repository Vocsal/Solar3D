# Architecture

> 本文档简述 Solar3D 的目录组织与渲染流程。完整的重构方案见 `REFACTOR_PLAN.md`。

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
│  ─ ui/gui                                    │
└──────────────┬───────────────────────────────┘
               │
   ┌───────────┼────────────┬───────────┐
   ▼           ▼            ▼           ▼
┌──────┐  ┌─────────┐  ┌────────┐  ┌──────────┐
│scene │  │ planets │  │  ui    │  │  config  │
│stars │  │ Planet+ │  │ Panel  │  │ scale /  │
│lights│  │ 11 个   │  │ Notify │  │ planets/ │
└──┬───┘  └────┬────┘  └────┬───┘  │ camera/  │
   │           │             │     │ controls │
   ▼           ▼             ▼     └──────────┘
┌──────────────────────────────────────────────┐
│  准库 src/lib/three-base                      │
│  Base 类(场景/相机/渲染器/loop/resize)+       │
│  loaders / interactions / audio / text /      │
│  shadow / geometry-utils                      │
└──────────────────────────────────────────────┘
               │
               ▼
       three / three/addons
```

## 渲染流程(主页 Solar)

1. **构造**:`new Solar("body", debug?)` → Base 构造器读 perspectiveCameraParams / cameraPosition 等。
2. **初始化**:`init()` 顺序:
   - createControlPanel(lil-gui 切控制器下拉)
   - createScene(`THREE.Scene` + 可选 AxesHelper/Stats)
   - createPerspectiveCamera
   - createRenderer(WebGLRenderer,outputColorSpace=Linear 还原 r128 视觉)
   - createSun → createPlanets(11 个行星 + Earth.Moon 公转中心动态绑定)
   - createStars(scene/lights 作为纯函数被调用)
   - createLight(AmbientLight + 以 Sun mesh 为光源的 PointLight,intensity 乘 π 还原 r155+ 修正)
   - createControls(按当前 controlsType 选 orbit/fly/sync)
   - addListeners + setLoop(`renderer.setAnimationLoop`)
   - 注册 raycast(`setupPlanetRaycast`)
3. **每帧 update**:
   - Controller.update() 推进全局时间
   - 各 Planet.run() 公转 + 自转
   - sync 模式:相机贴到地球同步卫星位置;fly 模式:flyControls.update(dt)
4. **点击行星**:raycast 命中 → 写入 Panel → DOM 显示介绍

## 配置切片如何工作

`src/config/` 拆为 4 个聚焦文件,通过 `index.ts` 聚合:

```
scale.ts ──┬──> planets.ts ──┐
           └──> camera.ts ───┤
                             ├──> config/index.ts ──> Config(default)
controls.ts ─────────────────┤
data/descriptions.ts ────────┘
```

- 改 `scale.ts` 顶部的 `activeScaleType` 即可切换 real / compare / test 三套缩放策略
- 改 `controls.ts` 的 `defaultControls` 即可换默认控制器
- 业务侧统一通过 `import Config from "@/config"` 访问,与单文件时代 API 完全兼容

## three-base 的角色

`src/lib/three-base/` 是被刻意保留的"准库代码",**不仅服务于本项目**:

- `Base.ts` 包含场景/相机/渲染器/loop 等可继承的通用能力,本项目 Solar / 各 example 都 extend 它
- 其他模块(loaders / audio / text / shadow / geometry-utils)作为**独立函数**导出
- 本项目未用到的模块,Vite 8 + Rolldown 会通过 tree-shaking 自动摇出产物
- 未来若抽成独立 npm 包,只需把 `src/lib/three-base/` 整体搬出去

## 视觉口味:r128 vs r184

r128 → r184 跨度 56 个 minor 版本,渲染默认值多次变迁。为保持视觉与原项目一致,
本项目在 Base 构造前显式还原以下行为:

| 项 | r128 默认 | r184 默认 | 本项目处理 |
| --- | --- | --- | --- |
| ColorManagement | 关 | 开 | `THREE.ColorManagement.enabled = false`(Base.ts 顶部) |
| outputColorSpace | LinearEncoding | SRGBColorSpace | 显式 `LinearSRGBColorSpace` |
| AmbientLight intensity | 无 1/π 修正 | 物理正确(乘 1/π) | 创建时手动乘 π |
| PointLight intensity / decay | 同上 + decay=1 | 物理正确 + decay=2 | 乘 π + 显式 decay=0 |

若希望切换到 r155+ 物理正确光照,把 `ColorManagement` 与 intensity 乘 π 还原即可,
材质本身已经能承接现代渲染。

## 资源加载

- 贴图 / 模型放 `src/assets/{textures,models}/`,通过 ES import 由 Vite 加内容 hash
- favicon 等不参与打包的放 `public/`
- 资源类型由 `src/env.d.ts` 声明,无需 `// @ts-ignore`
- FBX 等需要传 URL 字符串给 loader 的资源,用 `import url from "...?url"` 显式拿
