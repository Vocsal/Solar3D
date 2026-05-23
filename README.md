# Solar3D

> 一个基于 Three.js 的 3D 太阳系演示项目。

线上预览:<https://www.code01.cc/solar3d/>

![home](docs/baseline/home.png)

## 技术栈

- **Vite 8** + **TypeScript 6**(严格模式)
- **Three.js r184**(`three/addons/*` 路径)+ `@types/three`
- **lil-gui** 控件面板(替代已停维护的 dat.gui)
- **lodash-es**(按需引入 debounce)
- **sass** modern compiler
- **ESLint 10**(flat config)+ **Prettier 3.8**
- 运行环境 **Node 22 LTS** + **pnpm 11.2.2**(corepack 锁版本)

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
| `pnpm preview` | 模拟生产环境(带 `/solar3d/` 前缀),访问 <http://localhost:4173/solar3d/> |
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
│                           #   audio / text / shadow / geometry-utils
├── scene/                  # 本项目专用场景构件(stars / lights)
├── planets/                # Planet 基类 + 11 个行星 + Demo(PascalCase)
├── config/                 # 配置切片:scale / planets / camera / controls
├── data/                   # descriptions(由 JSON 改为 TS 模块,带类型)
├── ui/                     # DOM UI 组件(Panel / Notify / init)
├── utils/                  # math 工具
├── assets/                 # 参与打包的资源(textures / models)
├── styles/                 # SCSS 样式
└── types/                  # 模块化类型(planet / ui / mesh)

examples/{earth,planet,satellite}/   # 各 example 入口 + 配置

public/                     # 不参与打包的静态资源(favicon)
```

详见 [docs/architecture.md](docs/architecture.md)。

## 部署路径说明

生产 `base` 为 `/solar3d/`(对应原 Webpack `publicPath`),由 `vite.config.ts`
中 `base: mode === "production" ? "/solar3d/" : "/"` 控制。

若部署到非 `/solar3d/` 子路径(如根域名),需修改 `vite.config.ts` 中的 `base` 字段。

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

详细方案与分阶段决策见 [docs/REFACTOR_PLAN.md](docs/REFACTOR_PLAN.md)。
