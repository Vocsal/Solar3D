# Solar3D 重构方案

> **状态：已完成（2026-05）**。本文是重构期的方案与决策记录，**不是现状文档**——
> 项目当前的目录组织、渲染流程与色彩方案请看 [`architecture.md`](./architecture.md)，
> 重构之后的优化项看 [`OPTIMIZATIONS_PLAN.md`](./OPTIMIZATIONS_PLAN.md)。
> 落地结果见 §10 验收清单；配置文件示例（§6）与实际代码的已知差异，各小节内已就地标注。

> 目标：在保留现有功能与视觉效果的前提下，将构建工具、TypeScript、Three.js 及周边依赖全面升级到现代版本，并把目录结构调整为更清晰、可扩展、对新人友好的形式。
>
> 技术取向（已与作者确认）：
> - 构建工具：**Vite 8 + TypeScript 6**（截至 2026-05 的 latest）
> - 应用层：**保持纯 TS**，不引入 React/Vue 等 UI 框架
> - 渲染库：**Three.js 升级到 r184（latest）**
> - 运行环境：**Node 22 LTS + pnpm 11.2**

---

## 1. 现状盘点

### 1.1 技术栈现状
| 维度 | 现状 | 问题 |
| --- | --- | --- |
| 构建 | Webpack 5 + babel-loader + ts-loader + cache-loader + thread-loader + 一堆 file/url/csv/xml loader | 配置臃肿；`webpack-dev-server` 还在用 v3 字段（`host`/`hot`），与现行 v4/v5 不兼容 |
| 语言 | TypeScript 4.3，`target: es5`，`module: es2020` | 版本过旧；`target es5` 对现代浏览器毫无必要，徒增产物体积 |
| 3D | three @ 0.128（2021 年），`@types/three` @ 0.130 | 大量 API 已弃用：`outputEncoding`、`WebGL1Renderer`、`THREE.TextGeometry`/`THREE.FontLoader` 顶层、`Geometry` 残留命名等 |
| UI | dat.gui、`@ppzp/noty`、手写 `Pannel` DOM 类 | dat.gui 已停止维护，社区推荐 **lil-gui**；`@ppzp/noty` 是个人小包，替换为通用方案更可靠 |
| 工具库 | lodash 全量 | 只用到 `debounce`，引入整包浪费 |
| 类型 | 全局 `src/js/types/*.d.ts` 声明 `PlanetName` 等 | 全局污染，IDE 跳转不友好；图片资源用 `// @ts-ignore` 导入 |
| 路径别名 | `src` / `#` | 与 TS `paths` 不完全对齐，IDE 跳转偶发失败 |
| 入口 | 4 个 HTML：主页 + earth/planet/satellite 三个 example | 入口配置散落在 webpack.config.js，可读性差 |
| 代码质量 | 无 ESLint、无 Prettier、无 .editorconfig | 风格不统一（混用单双引号、tab/空格、`require` vs `import`） |
| 测试 | 无 | — |
| CI | GitHub Actions：Node 16 + yarn → SSH 部署 dist/ | Node 16 已 EOL（2023-09），需要升级到 22 LTS（与 §3 选型一致） |

### 1.2 业务结构现状
```
src/
├── index.ts              # 主入口
├── config.ts             # 所有星球参数 + 相机/控制器配置（一个 300 行的大文件）
├── css/                  # SCSS 样式
├── data/descriptions.json
├── file/                 # 资源：icon / mesh 贴图 / models
└── js/
    ├── solar.ts          # 主场景类（360 行）
    ├── controller.ts     # 全局时间静态类
    ├── util.ts           # 数学工具
    ├── three/base.ts     # Three.js 基类（500 行，大量未用方法）
    ├── planets/          # 11 个星球类 + planet 基类 + demo
    ├── other/            # pannel / notify / init
    └── types/            # 全局 .d.ts
examples/
├── earth/                # 单星球预览
├── planet/               # 单星球通用模板
└── satellite/            # 卫星模型预览
build/                    # webpack 三件套
```

**可以改进的点**：
- `config.ts` 把"真实数据 / 缩放策略 / 相机参数 / 描述文案"全杂糅在一起
- `js/` 这层命名是历史遗留（早期 `js/css/data` 平铺），实际全是 TS
- `three/base.ts` 是从 alphardex 模板抄来的，自带很多本项目用不到的方法（音频、字体、FBX、shader 等）
- `Pannel` 拼写错误（应为 `Panel`）
- example 与主项目共享 `src/config.ts`，但又各自维护一份 config，存在重复

---

## 2. 重构目标

1. **现代化构建**：Vite 8 替换 Webpack，dev 启动秒级，HMR 体验稳定（Vite 8 底层已切换到 Rolldown，构建更快）
2. **现代化语言**：TS 6、`target: ES2023`、`module: ESNext`、`moduleResolution: Bundler`、严格模式打开
3. **现代化 Three.js**：升级到 r184（latest），按需引入 `three/addons/*`，迁移所有弃用 API
4. **清晰的目录**：按"职责"分层，而不是按"文件类型"分层
5. **类型友好**：取消全局 `.d.ts`、消灭 `@ts-ignore`、为资源声明类型；开启 `verbatimModuleSyntax`
6. **代码风格统一**：引入 ESLint 10（flat config）+ `typescript-eslint` 单包 + Prettier 3.8 + EditorConfig
7. **包管理升级**：迁移 pnpm 11.2，通过 `packageManager` + corepack 锁版本
8. **运行环境对齐**：Node 22 LTS（Jod），通过 `.nvmrc` / `engines` / `packageManager` / CI 四处统一
9. **CI 与部署可平滑切换**：保留现有的 SSH 部署流程，只升级 Node 版本与构建命令

---

## 3. 目标技术栈

| 维度 | 选型（版本均为 2026-05 latest，仅列主.次；patch 见 §6.3 lock） | 备注 |
| --- | --- | --- |
| 构建 | **Vite ^8.0** | 多入口走 `rollupOptions.input`；底层已切到 Rolldown |
| 语言 | **TypeScript ^6.0** | `strict: true`；`noUncheckedIndexedAccess` 暂不开启（详见 §6.2 注） |
| 3D | **three ^0.184** + `three/addons/*` | exports map 已包含 `./addons/*`，取代 `three/examples/jsm/*` |
| 3D 类型 | **@types/three ^0.184** | minor 必须与 three 主包对齐，patch 不严格同步（详见 §3.1） |
| UI 面板 | **lil-gui ^0.21** | dat.gui 官方继任者，API 兼容 |
| 通知 | 自封装一个极简 Toast 类（< 80 行） | 移除 `@ppzp/noty` 外部依赖 |
| 工具 | `import debounce from "lodash-es/debounce"`（^4.18） | 全仓只用到一个 `debounce`，不引入整库 |
| 样式 | **sass ^1.100**（Dart Sass modern API） | Vite 内置 SCSS 支持，无需 loader |
| Lint | **eslint ^10.4** flat config | `.eslintrc.*` 已废弃，唯一形态是 `eslint.config.js` |
| TS Lint | **typescript-eslint ^8.59** 单包 | 合并 `parser` + `eslint-plugin`，配置写法见 §6.5 |
| 代码格式 | **prettier ^3.8** | 无 API 变更 |
| 包管理 | **pnpm ^11.2**（精确 `11.2.2` 锁在 `packageManager`） | corepack 自动读取 `packageManager` 字段 |
| 运行环境 | **Node 22 LTS（Jod）** | sass 1.100 / Vite 8 / ESLint 10 均要求 `^20.19 \|\| ^22.12 \|\| >=24` |
| 部署 | 沿用 GitHub Actions + SSH | 只改 Node 版本与构建命令 |

> **本次不引入**：Git Hook（simple-git-hooks / husky）、单元测试框架（Vitest）。单人小项目的工具链升级，git hooks 容易"装了就嫌烦最后 `--no-verify`"；测试框架装而不用会持续增加 devDependencies 升级负担。等真正需要时再引入。

### 3.1 兼容性矩阵（避免半年后再升级时一脸懵）

| 包 | 所需 Node | 所需 peer | 关键备注 |
| --- | --- | --- | --- |
| `vite@8` | `^20.19 \|\| >=22.12` | — | engines 强校验，旧 Node 装不上 |
| `eslint@10` | `^20.19 \|\| ^22.13 \|\| >=24` | — | 同上 |
| `sass@1.100` | `>=20.19.0` | — | 同上 |
| `typescript-eslint@8.59` | — | `eslint ^8.57 \|\| ^9 \|\| ^10` + `typescript >=4.8.4 <6.1.0` | 当前两侧 peer 都在窗口内；**TS 6.1 或 ESLint 11 出后需重新评估** |
| `three@0.184` | — | — | exports map 提供 `./addons/*` 作为官方推荐路径 |
| `@types/three@0.184.1` | — | — | **minor 必须与 three 主包对齐**（`three@0.184.x` 配 `@types/three@0.184.x`），patch 不严格同步：升 three 前先 `npm view @types/three versions --json \| tail -10` 确认最新 patch |
| `lil-gui@0.21` | — | — | API 与 0.19 兼容 |

⚠️ **TS 6 ↔ typescript-eslint 8 是一个需要持续关注的窗口期**：当前 typescript-eslint 8.59 把 peer 写成 `typescript >=4.8.4 <6.1.0`，意思是 TS 6.0 已经被官方测试过，但 TS 6.1 出来后这套 lint 规则可能解析失败，需要等 typescript-eslint 9.x 或 8 的新补丁。

---

## 4. 目标目录结构

> 原则：**按职责分层、按业务聚合**。`src/` 内不再出现 `js/`、`css/` 这种按文件类型分组的目录。

```
Solar3D/
├── .github/workflows/release.yml
├── .editorconfig
├── eslint.config.js               # ESLint 10 flat config（唯一形态）
├── .prettierrc
├── .nvmrc                         # 22
├── .gitignore
├── index.html                     # 主入口 HTML，与下面三个一起平铺在根目录
├── planet.html                    # examples/planet 入口
├── earth.html                     # examples/earth 入口
├── satellite.html                 # examples/satellite 入口
├── public/                        # 不参与打包的静态资源（favicon、robots 等）
│   └── favicon.jpg
├── src/
│   ├── main.ts                    # 原 src/index.ts
│   ├── app/                       # 应用层：场景组合、生命周期
│   │   ├── Solar.ts               # 原 src/js/solar.ts，拆分见 §5.2
│   │   ├── Controller.ts          # 原 src/js/controller.ts
│   │   └── controls/              # 各种相机控制器策略
│   │       ├── index.ts
│   │       ├── orbit.ts
│   │       ├── fly.ts
│   │       └── sync.ts
│   ├── lib/
│   │   └── three-base/            # 准库代码（原 src/js/three/base.ts）
│   │       ├── index.ts           # 聚合导出，业务侧通过此处 import
│   │       ├── Base.ts            # 精简核心：场景/相机/渲染器/resize/loop（~150 行）
│   │       ├── loaders.ts         # loadModel / loadFBXModel / loadFont / loadAudio
│   │       ├── interactions.ts    # raycaster / trackMousePos / 鼠标位置工具
│   │       ├── audio.ts           # createAudioSource
│   │       ├── text.ts            # createText（依赖 three/addons TextGeometry）
│   │       ├── shadow.ts          # enableShadow / usePCFSoftShadowMap / useVSMShadowMap
│   │       └── geometry-utils.ts  # getBaryCoord 等几何辅助
│   ├── scene/                     # 本项目专用的场景构件
│   │   ├── stars.ts               # createStars 抽出来
│   │   └── lights.ts              # createLight 抽出来
│   ├── planets/                   # 11 个星球 + planet 基类
│   │   ├── Planet.ts              # 基类，PascalCase
│   │   ├── Sun.ts
│   │   ├── Mercury.ts
│   │   ├── Venus.ts
│   │   ├── Earth.ts
│   │   ├── Moon.ts
│   │   ├── Mars.ts
│   │   ├── Jupiter.ts
│   │   ├── Saturn.ts
│   │   ├── Uranus.ts
│   │   ├── Neptune.ts
│   │   └── Pluto.ts
│   ├── config/                    # 配置切片，按主题拆开
│   │   ├── index.ts               # 聚合导出
│   │   ├── scale.ts               # real / compare / test 三套缩放策略
│   │   ├── planets.ts             # 11 个星球的物理参数
│   │   ├── camera.ts              # 相机参数
│   │   └── controls.ts            # 控制器枚举与默认值
│   ├── data/
│   │   └── descriptions.ts        # 由 JSON 改为 TS 模块，自带类型
│   ├── ui/                        # DOM UI 组件
│   │   ├── Panel.ts               # 修正拼写
│   │   └── Notify.ts              # 替换 @ppzp/noty
│   ├── utils/
│   │   ├── math.ts                # rad2deg / deg2rad / orbit 等
│   │   └── camera.ts              # calculatePerspectiveCameraFov 等
│   ├── assets/                    # 参与打包的资源（贴图、模型）
│   │   ├── textures/
│   │   │   ├── earth/
│   │   │   ├── mars/
│   │   │   └── ...
│   │   └── models/
│   │       └── satellite/
│   ├── styles/
│   │   ├── index.scss
│   │   ├── panel.scss
│   │   └── notify.scss
│   ├── types/                     # 模块化类型（非全局），通过 import 使用
│   │   ├── planet.ts              # 原 planet.d.ts，改为 export type
│   │   └── ui.ts                  # Panel 选项等
│   └── env.d.ts                   # Vite 资源类型增强（图片、模型）
├── examples/                      # 保留 examples 用法，但只放页面入口脚本
│   ├── earth/main.ts
│   ├── planet/main.ts
│   └── satellite/main.ts
├── tsconfig.json                  # 单一 tsconfig，include 含 vite.config.ts
├── vite.config.ts
├── package.json                   # 含 "packageManager": "pnpm@11.2.2" + engines
├── pnpm-lock.yaml
└── README.md
```

> **与实际落地的差异**（以 `architecture.md` 与代码为准）：
>
> | 计划 | 实际 |
> | --- | --- |
> | `utils/camera.ts` | 未落地。相机推导逻辑直接写在 `config/camera.ts` 内，`utils/` 只有 `math.ts` |
> | `styles/panel.scss` | 未落地。实际是 `styles/{index,solar,notify}.scss` |
> | `config/` 4 个切片 | 实际 5 个：配置重构时新增 `astronomy.ts` 事实层（见 `config-redesign.md`） |
> | — | 新增 `types/mesh.ts`（计划只列了 `planet.ts` / `ui.ts`） |
> | — | 新增 `src/i18n/`、`data/descriptions.{zh,en}.ts`（P2-B） |
> | — | 新增 `lib/three-base/postprocessing.ts`（P1-B） |
> | — | 新增 `scripts/compress-assets.mjs`（P1-A） |

### 关键调整说明
- **HTML 全部平铺到项目根**：`index.html` / `planet.html` / `earth.html` / `satellite.html` 都在根目录，Vite 构建产物自然是 `dist/*.html`，与原 Webpack 行为完全一致；不放 `pages/` 子目录，避免 `dist/pages/planet.html` 这种路径
- **`src/file/` → `src/assets/` + `public/`**：贴图/模型这种参与打包的放 `assets/`，favicon 放 `public/`
- **`src/js/` 目录消失**：内容拆到 `app/` `scene/` `planets/` `ui/` `utils/` `lib/`，按职责而不是按文件类型分组
- **`src/js/three/base.ts` → `src/lib/three-base/`**：作为"准库代码"独立存放，按能力拆为 Base / loaders / interactions / audio / text / shadow / geometry-utils 多个小模块，未来可直接抽成独立 npm 包；本项目只 import 用得到的部分（详见 §5.9）
- **`src/config.ts` 拆分**：300 行单文件 → 5 个聚焦文件，可读性大幅提升
- **`src/data/descriptions.json` → `.ts`**：直接给类型，不需要 JSON loader 与 `require()`
- **类型不再全局**：所有 `interface` / `type` 改成 `export`，通过 `import type` 使用

---

## 5. 关键代码改造点

### 5.1 Three.js 升级要点（r128 → r184）
| 旧 API | 新写法 |
| --- | --- |
| `renderer.outputEncoding = THREE.sRGBEncoding` | `renderer.outputColorSpace = THREE.SRGBColorSpace` |
| `new THREE.WebGL1Renderer()` | 已移除，统一用 `WebGLRenderer` |
| `import { ... } from "three/examples/jsm/..."` | `import { ... } from "three/addons/..."`（官方推荐别名） |
| `new THREE.TextGeometry(...)` / `THREE.FontLoader` | 从 `three/addons/geometries/TextGeometry.js` / `three/addons/loaders/FontLoader.js` 导入 |
| `THREE.PlaneBufferGeometry` | `THREE.PlaneGeometry`（Buffer 系列已合并） |
| `renderer.setAnimationLoop(cb)` | 不变，继续使用 |
| `THREE.LinearEncoding` | `THREE.LinearSRGBColorSpace` 或直接去掉 |

> `src/js/three/base.ts` 中的 `loadFont` / `createText` / `loadFBXModel` / shader 模板等当前项目未使用，但作为"准库代码"在未来其他项目中可能用到，**不删除**，而是按 §5.9 拆分到 `src/lib/three-base/` 内的多个小模块，业务侧只 import 真正用到的部分，未使用的模块享受 tree-shaking。

### 5.2 `solar.ts` 拆分
当前 `Solar` 类承担过多职责（场景、相机、控制器、面板、星空、点选交互）。建议按以下方式拆：

| 原职责 | 新位置 |
| --- | --- |
| 场景/相机/渲染器基础 | `lib/three-base/Base.ts`（与 §4 / §5.9 一致） |
| 星空生成 | `scene/stars.ts`（导出 `createStars(scene, far)` 纯函数） |
| 光源 | `scene/lights.ts` |
| 星球创建/更新 | `app/Solar.ts`（保留为门面） |
| 三种控制器逻辑 | `app/controls/{orbit,fly,sync}.ts`，统一接口 `{ enter(), update(), dispose() }` |
| 点选与面板更新 | `app/interactions/raycast.ts` |
| GUI 控制 | `app/ui/gui.ts`，使用 lil-gui |

### 5.3 资源导入
- 删除所有 `// @ts-ignore` 导入图片，改为：
  ```ts
  import earthMap from "@/assets/textures/earth/earth_atmos_2048.jpg";
  ```
- 在 `src/env.d.ts` 内增强：
  ```ts
  /// <reference types="vite/client" />
  declare module "*.jpg" { const src: string; export default src; }
  declare module "*.png" { const src: string; export default src; }
  // ...
  ```

### 5.4 类型
- 把 `src/js/types/planet.d.ts` 改为 `src/types/planet.ts`，导出 `PlanetName`、`PlanetParams`
- 在每个使用处 `import type { PlanetName } from "@/types/planet"`，告别全局污染
- 删除 `noty.d.ts`（依赖被移除）

### 5.5 路径别名
统一只保留一个 `@` 指向 `src/`，在 `vite.config.ts` 与 `tsconfig.json` 同步：
```ts
// vite.config.ts
resolve: { alias: { "@": path.resolve(__dirname, "src") } }
// tsconfig.json
"paths": { "@/*": ["src/*"] }
```

### 5.6 lodash 替换

全仓只用到 `debounce` 一处（`src/js/solar.ts`）。直接换为按需导入即可，不引入 es-toolkit 整库：
```ts
// before
import debounce from "lodash/debounce";
// after
import debounce from "lodash-es/debounce";
```
`lodash-es@^4.18` 是 ESM 版本，仅会 bundle 用到的函数，配合 `package.json` 的 `"type": "module"` 与 Vite 8 的 tree-shaking 体积接近零成本。`@types/lodash-es` 需作为 devDependency 单独安装。

### 5.7 GUI 替换
```ts
// before: dat.gui
import * as Dat from "dat.gui";
const gui = new Dat.GUI();
// after: lil-gui
import GUI from "lil-gui";
const gui = new GUI();
```

API 完全兼容，无需改业务逻辑。

### 5.8 Notify 替换
`@ppzp/noty` 只用到 `introController` 之类的提示，自封装一个 60 行的 Toast 类即可（也可以选 `mosha-vue-toastify` 的纯 JS 版 `notyf`）。

### 5.9 `three-base` 拆分细则

原 `src/js/three/base.ts` 是一个 ~500 行的全能基类，按"未来可作为独立 npm 包"的目标拆分到 `src/lib/three-base/`。各文件职责：

| 文件 | 包含的方法/能力 | 本项目是否使用 |
| --- | --- | --- |
| `Base.ts` | 类本身：构造器 / `createScene` / `createPerspectiveCamera` / `createOrthographicCamera` / `updateOrthographicCameraParams` / `createRenderer` / `enableShadow` / `resizeRendererToDisplaySize` / `createMesh` / `createLight` / `createOrbitControls` / `addListeners` / `onResize` / `update` / `setLoop` / `getScreenFov` / `setCameraUpZ` | ✅ 业务直接继承 |
| `loaders.ts` | `loadModel`(GLTF) / `loadFBXModel` / `loadFont` / `loadAudio` | ❌ 当前未使用 |
| `interactions.ts` | `createRaycaster` / `trackMousePos` / `setMousePos` / `getInterSects` / `onChooseIntersect` / `trackMouseSpeed` | ✅ 部分使用（raycaster + setMousePos + getInterSects） |
| `audio.ts` | `createAudioSource` | ❌ 当前未使用 |
| `text.ts` | `createText`（已适配 r160+ 的 `TextGeometry` from `three/addons`） | ❌ 当前未使用 |
| `shadow.ts` | `usePCFSoftShadowMap` / `useVSMShadowMap` | ❌ 当前未使用 |
| `geometry-utils.ts` | `getBaryCoord` 等纯函数 | ❌ 当前未使用 |
| `index.ts` | 聚合导出 `Base` 类与各能力模块，便于业务侧一次性 import | — |

**实现方式建议**：
- `Base` 保持为 class，**核心能力**（场景/相机/渲染器/循环）直接作为方法
- **可选能力**（loaders/audio/text/shadow/interactions/geometry-utils）实现为**独立的纯函数模块**，签名形如 `loadGLTFModel(url: string): Promise<THREE.Object3D>`，不挂到 Base 上
- 这样 Base 类瘦身明显，未使用的能力天然不会进入产物（tree-shaking），同时未来其他项目想用某个能力时直接 `import { loadGLTFModel } from "@/lib/three-base"`

**对外接口示例**（`src/lib/three-base/index.ts`）：
```ts
export { Base } from "./Base";
export type { BaseOptions } from "./Base";
export { loadGLTFModel, loadFBXModel, loadFont, loadAudio } from "./loaders";
export { createRaycaster, getNormalizedMousePos, getInterSects } from "./interactions";
export { createAudioSource } from "./audio";
export { createText } from "./text";
export { usePCFSoftShadowMap, useVSMShadowMap } from "./shadow";
export { getBaryCoord } from "./geometry-utils";
```

本项目业务侧只需：
```ts
import { Base } from "@/lib/three-base";
// 用到 raycaster 时再额外引入
import { getInterSects } from "@/lib/three-base";
```

### 5.10 `descriptions.json` → `descriptions.ts` 示例

```ts
// src/data/descriptions.ts
import type { PlanetName } from "@/types/planet";

export interface DescriptionItem {
  label: string;
  value: string;
}

export const descriptions: Record<PlanetName, DescriptionItem[]> = {
  Sun: [/* ... */],
  Mercury: [/* ... */],
  // ...
};
```
迁移要点：
- 数据本身从原 `src/data/descriptions.json` 直接复制即可，结构不变
- 由 JSON 改为 TS 后，类型由 `PlanetName` 与 `DescriptionItem` 共同保证，IDE 自动补全 + 编译期检查
- `config.ts` 里改为 `import { descriptions } from "@/data/descriptions"`，告别 `require()`

### 5.11 多 HTML 入口的脚本引用关系

HTML 平铺到根目录后，与 `examples/` 下入口脚本的对应关系如下：

| HTML（根目录） | 入口脚本 |
| --- | --- |
| `index.html` | `src/main.ts` |
| `planet.html` | `examples/planet/main.ts` |
| `earth.html` | `examples/earth/main.ts` |
| `satellite.html` | `examples/satellite/main.ts` |

HTML 内引用形如：
```html
<!-- earth.html -->
<!DOCTYPE html>
<html lang="zh">
  <head><meta charset="UTF-8"><title>Solar 3D Earth</title></head>
  <body>
    <script type="module" src="/examples/earth/main.ts"></script>
  </body>
</html>
```
Vite 会自动识别相对路径并把 TS 入口编译为同名 chunk。

---

## 6. 配置文件示例

### 6.1 `vite.config.ts`（Vite 8）

> **本节是重构期的初版示例，实际文件已在后续优化中演进**。与当前 `vite.config.ts` 的差异：
> - `server.host` 实际是 `"localhost"`（不再用 `dev.solar3d.com` 这个需要改 hosts 的域名）
> - 新增 `plugins: [VitePWA(...)]`（P2-A）
> - 新增 `BUILD_REPORT=1` 时挂载的 `rollup-plugin-visualizer`（P9 体积量化常态化）
> - 删除了 `css.preprocessorOptions.scss.api`：Vite 8 内部已强制使用 sass 现代 compiler API

```ts
import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

// Node 22 ESM 下推荐用 import.meta.url 解析路径，不再依赖 __dirname
const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig(({ mode }) => ({
  // 对应原 webpack.prod.config.js 中的 publicPath: "/solar3d/"
  // 生产环境部署到 https://xxx/solar3d/ 下，所有资源前缀必须保持一致；
  // dev 模式从根访问，base 用 "/"
  base: mode === "production" ? "/solar3d/" : "/",

  resolve: {
    alias: { "@": r("./src") },
  },

  css: {
    preprocessorOptions: {
      scss: {
        // Vite 8 + sass 1.100 推荐显式声明 modern compiler API，
        // 避免 "legacy JS API" 弃用警告
        api: "modern-compiler",
      },
    },
  },

  build: {
    // Node 22 / 现代浏览器，target 拉到 ES2022（默认 baseline-widely-available 也可）
    target: "es2022",
    sourcemap: false,
    rollupOptions: {
      // HTML 入口文件均位于项目根目录，构建产物自然为
      // dist/index.html、dist/planet.html、dist/earth.html、dist/satellite.html
      input: {
        index: r("./index.html"),
        planet: r("./planet.html"),
        earth: r("./earth.html"),
        satellite: r("./satellite.html"),
      },
    },
  },

  server: {
    host: "dev.solar3d.com",
    port: 6378,
  },

  preview: {
    // 与生产相同 base，访问 http://localhost:4173/solar3d/ 验证产物路径
    port: 4173,
  },
}));
```

> ⚠️ **`base` 必须与服务器部署路径完全一致**，否则上线后 JS / CSS / 贴图全部 404。如服务端目录从 `/solar3d/` 改名，需同步修改这里。

**本地验证生产 base 是否正确**：`vite preview` 会自动尊重构建时的 `base`，无需起 nginx：
```bash
pnpm build      # 产物带 /solar3d/ 前缀
pnpm preview    # 默认启动在 http://localhost:4173/
# 访问 http://localhost:4173/solar3d/ 即可模拟线上路径
```
若想自定义端口或主机，可在 `defineConfig` 中加：
```ts
preview: { port: 4173, host: true },
```

### 6.2 `tsconfig.json`（TS 6 + Vite 8）
```jsonc
{
  "compilerOptions": {
    // —— 输出目标 ——
    // 浏览器侧由 Vite 8 的 build.target 控制，tsc 仅做类型检查；
    // 此处 target 拉到 ES2023（TS 6 推荐基线，与 Node 22 / Chrome 110+ 对齐）
    "target": "ES2023",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],

    // —— 模块 ——
    // 本项目无 JSX，"Preserve" 相对 "ESNext" 无额外收益（Preserve 的核心价值在保留 JSX 形态给 bundler），
    // 用 ESNext + Bundler 这一在 Vite 项目中最主流、问题最少的组合
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,

    // —— 严格 & 安全 ——
    "strict": true,
    // noUncheckedIndexedAccess 暂不开启：Three.js 业务中顶点/UV/面索引大量 arr[i] 访问，
    // 全开会导致类型错误爆炸。待 strict 全量跑通后，再单独评估是否开启。
    // "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,

    // —— 与 Vite / Rolldown 协作 ——
    "isolatedModules": true,
    "verbatimModuleSyntax": true,    // 强制 import type 显式，避免 bundler 误判
    "useDefineForClassFields": true,
    "esModuleInterop": true,
    "skipLibCheck": true,

    // —— 不产物输出 ——
    "noEmit": true,

    // —— 路径别名 ——
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] },

    // —— 类型 ——
    "types": ["vite/client", "node"]
  },

  // 单一 tsconfig，覆盖 src / examples / vite.config.ts / eslint.config.js
  "include": ["src", "examples", "vite.config.ts", "eslint.config.js"]
}
```

说明：
- 不再拆 `tsconfig.node.json`。Vite 8 在 `moduleResolution: Bundler` 下能用同一份 tsconfig 解析 `vite.config.ts` 与业务代码，简化配置
- `verbatimModuleSyntax: true` 是本次升级的隐藏收益：强制类型导入写 `import type`，运行时导入与类型导入彻底分离，Rolldown 优化更准
- 移除 `allowSyntheticDefaultImports`：`esModuleInterop` 已隐含
- `types: ["vite/client", "node"]` 让 `import.meta.env` 等 Vite 类型自动生效

### 6.3 `package.json`（完整版）

> **与实际差异**：`name` 与 `version` 未按本示例改动，实际仍是 `"name": "solar"` / `"version": "2.0.0"`；
> devDependencies 实际还多了 `vite-plugin-pwa`（P2-A）、`rollup-plugin-visualizer`（体积报告）、
> `sharp` + `glob`（P1-A 压图脚本）。其余字段与本示例一致。

```jsonc
{
  "name": "solar3d",
  "version": "3.0.0",
  "type": "module",
  "private": true,
  "packageManager": "pnpm@11.2.2",
  "engines": {
    "node": ">=22.12.0",
    "pnpm": ">=11"
  },
  "scripts": {
    "dev": "vite",
    "typecheck": "tsc -p tsconfig.json",
    "build": "pnpm typecheck && vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write \"**/*.{ts,scss,md,json}\""
  },
  "dependencies": {
    "three": "^0.184.0",
    "lil-gui": "^0.21.0",
    "lodash-es": "^4.18.1"
  },
  "devDependencies": {
    "@types/three": "^0.184.1",
    "@types/lodash-es": "^4.17.12",
    "@types/node": "^22.19.19",
    "typescript": "^6.0.3",
    "typescript-eslint": "^8.59.4",
    "@eslint/js": "^10.0.1",
    "globals": "^17.6.0",
    "vite": "^8.0.14",
    "sass": "^1.100.0",
    "eslint": "^10.4.0",
    "prettier": "^3.8.3"
  }
}
```

说明：
- `packageManager` 字段配合 Node 22 自带的 corepack，CI/本地都会自动使用 pnpm 11.2.2，杜绝包管理器漂移
- `engines` 在 `pnpm install` 时强校验 Node 版本（pnpm 默认 `engine-strict=true` for `engines.node`）
- `typecheck` 独立成命令，方便 IDE / pre-push 单独触发
- `build` 改为 `pnpm typecheck && vite build`，避免 tsc 已经报错还继续打包
- `lint` 是 ESLint 10 用法，**不再有 `--ext`**（ESLint 10 已移除，文件范围由 flat config 内部 `files` 字段控制）
- `typescript-eslint` 是官方推荐的单包写法，**不再装** `@typescript-eslint/parser` 与 `@typescript-eslint/eslint-plugin`
- `@eslint/js` 与 `globals` 是 §6.5 flat config 直接 import 的依赖，必须显式装
- `@types/node` 必须装（vite.config.ts 用了 `node:url` 模块）

### 6.4 CI（`.github/workflows/release.yml` 完整改动）

Node 22 自带 corepack，且 `packageManager` 字段已固化版本，**不再需要 `pnpm/action-setup`**，直接 corepack enable 即可：

```yaml
name: Release Solar3d Page

on:
  push:
    branches: ["master"]
  workflow_dispatch:

jobs:
  build-and-deploy:
    name: 构建部署
    runs-on: ubuntu-latest
    steps:
      - name: 切换分支
        uses: actions/checkout@v4

      - name: 启用 corepack（自动用 packageManager 字段中的 pnpm 版本）
        run: corepack enable

      - name: 安装 Node
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: "pnpm"

      - name: 安装依赖
        run: pnpm install --frozen-lockfile

      # 审查反馈后补入：让风格问题在 CI 拦截，而不是靠本地自觉
      - name: Lint 校验
        run: pnpm lint

      - name: 构建项目
        run: pnpm build

      - name: 部署到服务器
        uses: easingthemes/ssh-deploy@v5.0.0
        with:
          SSH_PRIVATE_KEY: ${{ secrets.SSH_PRIVATE_KEY }}
          REMOTE_HOST: ${{ secrets.SSH_SERVER_HOST }}
          REMOTE_PORT: ${{ secrets.SSH_REMOTE_PORT }}
          REMOTE_USER: ${{ secrets.SSH_SERVER_USER }}
          SOURCE: "dist/"
          TARGET: ${{ secrets.SERVER_TARGET }}
          SCRIPT_BEFORE: "bash ${{ secrets.SERVER_DIR_SCRIPT }} ${{ secrets.SERVER_TARGET }}"
```

**Lock 文件迁移**（切到 pnpm 必须在 P0 阶段完成，否则 CI 首次跑会因 lock 文件不匹配失败）：
- 删除 `yarn.lock`
- 本地 `corepack enable && pnpm install` 生成 `pnpm-lock.yaml` 并提交
- 确认 `.gitignore` 没有把 `pnpm-lock.yaml` 排除
- README 中安装命令同步改为 `pnpm install`

### 6.5 `eslint.config.js`（ESLint 10 flat config）

```js
// eslint.config.js
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";

export default tseslint.config(
  // —— 全局忽略 ——
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "docs/baseline/**",
      "src/assets/**",
    ],
  },

  // —— 基线：JS 推荐规则 ——
  js.configs.recommended,

  // —— TS：推荐 + 类型感知规则 ——
  ...tseslint.configs.recommendedTypeChecked,

  // —— 项目自定义 ——
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        // 启用 typescript-eslint 8 的"项目服务"，自动找 tsconfig，
        // 比手动 project: [...] 维护性更好
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "warn",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },

  // —— 构建/配置文件用较宽松规则 ——
  {
    files: ["vite.config.ts", "eslint.config.js"],
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
);
```

`@eslint/js`、`globals`、`typescript-eslint` 已在 §6.3 devDependencies 中列出，直接 `pnpm install` 即可，无需额外手装。

> **与实际差异**：
> - `ignores` 实际还含 `public/**`，以及历史遗留的 `src/file/**`（该目录已在 P4 删除，属可清理的死配置）
> - `recommendedTypeChecked` 实际用 `.map()` 补了 `files: ["**/*.{ts,tsx}"]`，避免类型感知规则误伤 `eslint.config.js` 自身
> - `docs/baseline/**` 这条 ignore 仍在，但该目录已不入库（见 §7 P0 注）

### 6.6 `.prettierrc`

```jsonc
{
  "semi": true,
  "singleQuote": false,
  "trailingComma": "all",
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "always",
  "endOfLine": "lf"
}
```

配套 `.prettierignore`：
```
dist
node_modules
docs
src/assets
pnpm-lock.yaml
```

> 注：忽略的是**整个 `docs/`** 而非只忽略 `docs/baseline`。这几份文档的表格与代码块
> 手工对齐程度高，交给 Prettier 反而会打乱排版，因此整体排除在格式化之外。
> `pnpm format` 脚本里的 `md` 通配符实际只作用于仓库根目录的 `README.md`。

### 6.7 `.nvmrc` 与 `.editorconfig`

`.nvmrc`：
```
22
```

`.editorconfig`：
```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
```

---

## 7. 分阶段迁移步骤

> 建议在当前 `refactor` 分支上按以下顺序提交，每一步都能独立跑通 `pnpm dev` 与 `pnpm build`，便于回滚。
>
> ⚠️ **关于 `docs/baseline/`**：P0 建立的 4 张基线截图与 webpack 产物体积报告，因体积过大已在
> 提交 `a5256c3` 中移出版本库并写入 `.gitignore`，**当前仓库与远端都不存在该目录**。
> 它在重构期完成了历史使命（P2a/P2b 的视觉对照），但下文以及 `OPTIMIZATIONS_PLAN.md` 中所有
> "与 `docs/baseline/` 比对"的步骤，现在都**不可复现**。后续视觉变更请改用：
> 先 `git stash` 或切回上一个 commit 手工截图，再作为临时对照，不要依赖这个目录。

| 阶段 | 内容 | 风险 |
| --- | --- | --- |
| **P0：准备** | 升级本地 Node 到 22 LTS、写 `.nvmrc=22`；在 `package.json` 加 `packageManager: "pnpm@11.2.2"` + `engines`；**corepack dry-run 验证**（`corepack enable && corepack prepare pnpm@11.2.2 --activate && pnpm -v` 应输出 `11.2.2`）；`pnpm install --dry-run` 观察是否有阻塞性 peer error；删除 `yarn.lock`，`pnpm install` 生成 `pnpm-lock.yaml` 并提交；写 `.editorconfig` / `.prettierrc` / `eslint.config.js`；**在当前 master 跑 `yarn build` + 截图主页与 3 个 example，存入 `docs/baseline/`** 作为视觉回归基线 | 低 |
| **P1：构建工具切换** | 新增 `vite.config.ts`（含 `base: "/solar3d/"`）、把 4 个 HTML 平铺到项目根；删除 `build/`、Webpack 相关 devDeps；安装 `vite@^8 sass@^1.100`；用 Vite dev 跑起来（先不动业务代码，资源用 `@/` 别名导入） | 中：HTML 入口与 `base` 路径需要逐个验证 |
| **P2a：仅切 Vite，Three 不动** | 在 Three r128 不变的前提下让 Vite 跑通主页 + 3 个 example，与 P0 基线截图比对；视觉应**完全一致** | 低-中：作为干净的对照组，便于定位后续 Three 升级引发的视觉变化 |
| **P2b：升级 Three 与周边** | three → 0.184、@types/three → 0.184.1 同步；删除 `@ppzp/noty`、`dat.gui`、`lodash`；引入 `lil-gui@^0.21`、`lodash-es@^4.18`；按 §5.1 表迁移弃用 API；再次与 P0 基线截图比对，针对 `outputColorSpace` 等差异调整 | 中-高：r128 → r184 跨度 56 个版本，需密集排查渲染异常 |
| **P2c：ESLint 工具链先就位** | 安装 `eslint@^10 typescript-eslint@^8.59 @eslint/js globals prettier@^3.8`；落地 §6.5 `eslint.config.js` + §6.6 `.prettierrc`；先跑一次 `pnpm lint` 摸底（这一步仅装工具，不强制全量修） | 低：纯工具链落地，不改业务代码 |
| **P3：TS 升级** | 安装 `typescript@^6.0`；tsconfig 切到 ES2023 + `module: ESNext` + `strict` + `verbatimModuleSyntax`（暂不开 `noUncheckedIndexedAccess`）；**先 `pnpm lint:fix` 让 `consistent-type-imports` 规则自动改 90%+ 的 `import type`**；再手工修剩余类型错误（`noImplicitOverride` / `!` 滥用 / 可选链等不能自动 fix 的） | 中：P2c 工具链前置后，绝大部分 `import type` 问题由 `lint:fix` 自动处理；剩余手工修预计 10–20 处 |
| **P4：目录重排** | 按 §4 移动文件；同步更新所有 import；删除 `src/js/types/` 全局声明，改 `export type` | 高：批量重命名容易漏；建议每移动一个模块就跑一次 `pnpm build` |
| **P5：场景层拆分** | 按 §5.2 把 `Solar.ts` 拆为 controls / interactions / scene 子模块；按 §5.9 把 `base.ts` 拆到 `src/lib/three-base/`；修正 `Pannel` → `Panel` | 中：行为不应有变化，但要回归三种控制器与点选交互 |
| **P6：配置拆分** | `config.ts` → `config/{scale,planets,camera,controls}.ts`；`descriptions.json` → `.ts`（见 §5.10） | 低 |
| **P7：全量格式化** | 在 P2c 已落地工具链的前提下，对全仓跑一次 `pnpm lint:fix && pnpm format`，统一风格（**不引入 git hooks**） | 低 |
| **P8：CI 升级** | 按 §6.4 改 `release.yml`：Node 22 + corepack；本地 `pnpm build && pnpm preview` 访问 `http://localhost:4173/solar3d/` 复核所有资源；检查服务端 nginx / 外部链接是否硬编码了旧的 `planets.html` | 中：`base` 与服务端路径必须对齐 |
| **P9：体积量化 + 文档** | 临时装 `rollup-plugin-visualizer` 生成产物体积报告，与 P0 基线对比；更新 README；新增 `docs/architecture.md` 简述目录与渲染流程 | 低 |

---

## 8. 风险与回滚

1. **生产环境资源路径（高风险）**：原 Webpack `publicPath: "/solar3d/"` 必须在 Vite 用 `base: "/solar3d/"` 严格对应，否则上线后 JS / CSS / 贴图全部 404。**对策**：§6.1 已写入；P8 上线前在本地 `pnpm build && pnpm preview`，再手工把 `dist/` 放到 nginx 的 `/solar3d/` 路径下走一遍 smoke test，确认所有 chunk 都能正常加载后再触发 CI。
2. **Three.js 大版本升级的视觉回归**：r128（2021-05）→ r184（2026-04）跨度近 5 年、约 56 个 minor 版本，颜色空间默认值变了（`outputColorSpace` 默认 SRGB），光照、PBR 计算公式多轮迭代，整体可能偏亮/偏暗、阴影变化、贴图色彩位移。**对策**：P0 截基线图存到 `docs/baseline/`；P2a（仅切 Vite，Three 不动）应与基线**完全一致**；P2b 升 Three 后再做一次比对，任何差异都更容易定位到 Three 侧。
3. **多 HTML 入口的产物路径**：已通过"HTML 全部平铺到项目根"解决，产物即 `dist/*.html`，与原 Webpack 行为一致，**无需调整服务端 nginx**。注意原 Webpack 中 `planets.html` 是复数，本次重构统一为 `planet.html`（与目录名 `examples/planet/` 对齐），如服务端有硬编码 URL 需同步更新一处。
4. **strict 模式带来的类型债**：现有代码大量使用 `!` 与 `any`，启用严格模式会暴露很多隐患。**对策**：P3 阶段单独做一个 commit，集中修，必要时局部用 `// @ts-expect-error` 暂缓（比 `@ts-ignore` 安全，因为问题修好后会提示无用）。`noUncheckedIndexedAccess` 暂不开启，避免类型错误爆炸。
5. **`@ppzp/noty` / dat.gui API 差异**：自封装 Notify 与 lil-gui 都需要回归。**对策**：列一份"必须保留的提示词"清单，在 §5.7、§5.8 实现完后逐条验证。
6. **Lock 文件迁移**（如切 pnpm）：见 §6.4，必须在 P0 阶段完成，否则 CI 首次跑失败。
7. **Node 版本一致性（新增）**：本地 `.nvmrc`、`package.json#engines`、`packageManager`、CI `setup-node` 四处必须全部对齐到 Node 22。若任何一处错位，本地能跑 CI 跑不通，或反过来。**对策**：P0 阶段一次性配齐；CI 第一次跑用 dry-run 验证。
8. **typescript-eslint 与 TS 版本窗口**：typescript-eslint 8.59 的 peer 是 `typescript >=4.8.4 <6.1.0`，TS 6.0.x 在窗口内。**若未来 TS 升 6.1+ 前 typescript-eslint 9 未发布，会出现 peer 警告甚至运行错误**。日常 `pnpm up -L` 时留意提示。
9. **回滚策略**：每个阶段保持独立 commit；P2a 之前的所有提交完全可逆；P2b 起涉及依赖大版本，回滚需配合 `git revert` + 重装依赖；Node 22 是底线，无法回到 Node 16/18。
10. **工具链与代码修改的解耦（P2c → P3 → P7 三段式策略）**：P2c 仅安装 lint/format 工具但不强制修代码，确保工具链能跑通；P3 在做 TS 严格化时利用 `pnpm lint:fix` 批量处理 `import type` 等可自动修复的问题；P7 全量格式化收尾。这样把"工具落地"与"代码修改"解耦，避免 P3 中"既要排查类型错误又要排查工具配置"的双线作战。任何一段出问题都能独立回滚，不会污染另外两段。

---

## 9. 不做的事（明确边界）

- **不引入 React / Vue / Svelte**：项目本质是 Three.js + 少量 DOM，框架反而增加复杂度
- **不引入 react-three-fiber / TresJS**：声明式 3D 在本项目场景下收益不明显
- **不重写业务逻辑**：所有星球运动、相机控制、缩放策略保持现有数学模型
- **不引入 monorepo / 子包**：保持单仓库单包
- **不引入单元测试框架**：不装 Vitest 等，业务覆盖率不在本次重构目标内，待真有用例需求时再装
- **不引入 git hooks**：不装 simple-git-hooks / husky / lint-staged，避免单人小项目"装了就嫌烦最后 `--no-verify`"
- **不动 GitHub Actions 的 SSH 部署流程**：只升级 Node 与构建命令

---

## 10. 验收清单

重构完成的标志（按顺序逐条验证）：

- [x] `node --version` ≥ `v22.12.0`
- [x] `pnpm -v` 输出与 `package.json#packageManager` 完全一致（`11.2.2`），证明 corepack 正确接管
- [x] `pnpm dev` 在本机访问 `http://localhost:6378/` 显示太阳系，三种控制器（轨道/飞行/同步）功能正常
      （实际未采用计划中的 `dev.solar3d.com` 自定义域名，避免要求每个开发者改 hosts）
- [x] 点击地球后右上角面板显示介绍文字
- [x] `/planet.html`、`/earth.html`、`/satellite.html` 三个 example 均能正常打开（HTML 平铺在 dist/ 根，URL 无 `/pages/` 前缀）
- [x] `pnpm build` 产物在 `dist/`，`BUILD_REPORT=1` 可出具 `dist/stats.html` 体积报告
- [x] `pnpm lint` 与 `pnpm typecheck` 全部通过
- [x] `pnpm install` 无阻塞性 peer error
- [x] 本地 `pnpm build && pnpm preview`，访问 `http://localhost:4173/solar3d/` 验证 `base` 配置正确
- [x] CI 在 master 分支推送后绿灯并完成部署
- [ ] **⚠️ 未留痕：服务端 nginx / 外部链接是否硬编码旧名 `planets.html`**（本次重构改为 `planet.html`）。
      这条依赖仓库外的服务器配置，无法从代码侧验证，**上线前必须人工确认一次并在此补记结论**。
- [x] README 已按 §10.5 清单全部更新
- [ ] ~~视觉与 `docs/baseline/` 截图一致~~ —— 重构期已逐张比对通过；但该目录随后移出版本库（见 §7 注），
      此条**后续不可复现**，不作为长期验收项保留。

### 10.5 README 更新清单

为避免散落在多节、提交时遗漏，重构完成时 README 需一次性覆盖以下要点：

- **环境要求**：Node 22 LTS（≥ 22.12）、自动通过 `packageManager` 字段使用 pnpm 11.2.2
- **首次准备**：
  ```bash
  corepack enable           # Node 22 自带，启用一次即可
  pnpm install              # 自动按 packageManager 锁定 pnpm 版本
  ```
- **常用脚本**：`pnpm dev` / `pnpm build` / `pnpm preview` / `pnpm lint` / `pnpm typecheck` / `pnpm format`
- **部署路径说明**：生产 `base` 为 `/solar3d/`，部署到子路径以外位置时需修改 `vite.config.ts`
- **Lock 文件**：`pnpm-lock.yaml` 必须提交，禁止使用 npm / yarn
- **已知问题**（如果 P0 dry-run 发现）：列出 typescript-eslint ↔ TS 6 的 peer 窗口说明

---

## 11. 后续可选优化（本次不做）

这 5 项的落地方案与状态已转入 [`OPTIMIZATIONS_PLAN.md`](./OPTIMIZATIONS_PLAN.md)，当前进度：

| 项 | 状态 |
| --- | --- |
| 加 **postprocessing** 实现辉光（让太阳更好看） | ✅ 已落地（P1-B），并借此把色彩空间切到 SRGB |
| 引入 **draco / meshopt** 压缩卫星模型 | ⬜ 未做（重新定性为"修复 satellite 生产贴图缺失"，见 OPTIMIZATIONS_PLAN §5） |
| 用 **Web Worker** 跑公转/自转计算，主线程更顺 | ⬜ 未做（决策门未通过，默认不做） |
| 把 `descriptions` 拆成多语言（i18n） | ✅ 已落地（P2-B，zh/en） |
| 加 **PWA** 离线支持 | ✅ 已落地（P2-A，vite-plugin-pwa） |

此外还新增了一项计划外的优化：**图片资源压缩**（P1-A，jpg/png → webp），以及一次
**配置分层重构**（`astronomy.ts` 事实层 + 相机解耦，见 [`config-redesign.md`](./config-redesign.md)）。
