# Solar3D

> 一个基于 Three.js 的 3D 太阳系演示项目。

线上预览:<https://solar.code01.cc/>

## 技术栈

- **Vite 8** + **TypeScript 6**(严格模式)
- **Three.js r184**(`three/addons/*` 路径)+ `@types/three`
- **lil-gui** 控件面板(替代已停维护的 dat.gui)
- **lodash-es**(按需引入 debounce)
- **sass** modern compiler
- **ESLint 10**(flat config)+ **Prettier 3.8**
- **vite-plugin-pwa**(generateSW)提供离线访问
- 后处理辉光直接用 `three/addons/postprocessing/*`,不引第三方 postprocessing 包
- i18n 为自封装的约 30 行实现(zh/en),不引 i18next
- 运行环境 **Node 22 LTS** + **pnpm 11.2.2**(corepack 锁版本)

构建期工具(devDependencies):`rollup-plugin-visualizer`(体积报告)、
`sharp` + `glob`(一次性贴图压缩脚本,见 `scripts/compress-assets.mjs`)。

## 环境要求

- Node ≥ 22.12(`.nvmrc` 已声明,推荐用 nvm/fnm 切换)
- pnpm 11(通过 `packageManager` 字段固化为 11.2.2,corepack 自动接管)

## 首次准备

```bash
corepack enable           # Node 22 自带,启用一次即可
pnpm install              # 自动按 packageManager 锁定 pnpm 版本
```

## 常用脚本

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | Vite 开发服务,访问 <http://localhost:6378/> |
| `pnpm build` | 串联 `tsc --noEmit` + `vite build`,产物在 `dist/` |
| `pnpm preview` | 本地预览生产产物,访问 <http://localhost:4173/> |
| `pnpm typecheck` | 仅类型检查 |
| `pnpm lint` / `pnpm lint:fix` | ESLint 检查 / 自动修复 |
| `pnpm format` | Prettier 格式化全仓 |
| `BUILD_REPORT=1 pnpm build` | 额外输出 `dist/stats.html` 产物体积报告 |

## 入口与页面

项目有 4 个独立的 HTML 入口,均平铺在项目根目录:

| HTML | 入口脚本 | 内容 |
| --- | --- | --- |
| `index.html` | `src/main.ts` | 太阳系全景(主页) |
| `earth.html` | `examples/earth/main.ts` | 地球 + 月球单独预览 |
| `planet.html` | `examples/planet/main.ts` | 通用单星球模板 |
| `satellite.html` | `examples/satellite/main.ts` | 卫星 3D 模型预览 |

dev / build / preview 产物路径与 HTML 文件名一致。

## 目录结构

```
src/
├── main.ts                 # 主入口
├── env.d.ts                # Vite 资源类型增强
├── app/                    # 应用层:场景门面 / 控制器策略 / 交互 / UI
│   ├── Solar.ts            # 主场景类
│   ├── Controller.ts       # 全局时间静态类
│   ├── controls/           # orbit / fly / sync 三种相机控制器
│   ├── interactions/       # 点选 raycast
│   └── ui/                 # GUI 控制面板
├── lib/three-base/         # 准库代码:Base 类 + loaders / interactions /
│                           #   postprocessing / audio / text / shadow / geometry-utils
├── scene/                  # 本项目专用场景构件(stars / lights)
├── planets/                # Planet 基类 + 11 个天体(含太阳与月球)+ Demo(PascalCase)
├── config/                 # 配置切片:astronomy / scale / planets / camera / controls
├── data/                   # descriptions:语言无关出口 + zh / en 两份数据
├── i18n/                   # 自封装 i18n 核心 + zh / en 词典
├── ui/                     # DOM UI 组件(Panel / Notify / init)
├── utils/                  # math 工具
├── assets/                 # 参与打包的资源(textures / models)
├── styles/                 # SCSS 样式
└── types/                  # 模块化类型(planet / ui / mesh)

examples/{earth,planet,satellite}/   # 各 example 入口 + 配置

scripts/                    # 一次性维护脚本(贴图压缩)
public/                     # 不参与打包的静态资源(favicon / PWA 图标)
```

详见 [docs/architecture.md](docs/architecture.md)。

## 部署路径说明

项目部署在 Cloudflare Pages,绑定 <https://solar.code01.cc> 根域名,
因此 `vite.config.ts` 中 `base` 固定为 `/`,dev 与 prod 一致。

Cloudflare Pages 构建配置:构建命令 `pnpm build`,输出目录 `dist`,Node 22。

若改为子路径部署(如 `example.com/solar3d/`),需把 `vite.config.ts` 的 `base`
改成对应前缀 —— PWA 的 `start_url` / `scope` 引用同一变量,会自动跟随。

## Lock 文件

`pnpm-lock.yaml` 必须提交,**禁止**使用 npm / yarn 装依赖,
否则会绕开 `packageManager` 锁定的 pnpm 版本。

## 重构历史

本项目于 2026-05 完成一次工具链与 Three.js 大版本迁移:

- Webpack 5 → Vite 8
- TypeScript 4.3 → 6(strict)
- Three.js r128 → r184
- yarn → pnpm,Node 16 → 22
- dat.gui → lil-gui,@ppzp/noty → 自封装,lodash → lodash-es

迁移完成后陆续落地的优化:

- 星球贴图 jpg/png → webp,主入口首屏体积下降约 55%
- 太阳 UnrealBloom 辉光,并借此把色彩空间切到 r184 推荐的 SRGB 路径
- 接入 vite-plugin-pwa,支持离线访问
- descriptions / Notify / GUI 文案 i18n(zh / en)
- `src/config/` 拆出 `astronomy.ts` 事实层,相机构图与太阳半径解耦

## 文档

| 文档 | 内容 |
| --- | --- |
| [docs/architecture.md](docs/architecture.md) | **当前**目录组织、渲染流程、色彩与光照现状 |
| [docs/REFACTOR_PLAN.md](docs/REFACTOR_PLAN.md) | 2026-05 工具链迁移方案与分阶段决策(历史记录) |
| [docs/OPTIMIZATIONS_PLAN.md](docs/OPTIMIZATIONS_PLAN.md) | 迁移后各优化项的方案与落地状态 |
| [docs/config-redesign.md](docs/config-redesign.md) | `src/config/` 三层分层的推导过程与实测数据 |
