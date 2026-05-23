# Solar3D 重构审查报告

> 审查对象:`refactor` 分支当前状态(commit `a5256c3`)
> 审查依据:`docs/REFACTOR_PLAN.md`
> 审查日期:2026-05-23

整体质量很高,基本完整落实了 `REFACTOR_PLAN.md`。`pnpm typecheck` 与 `pnpm lint` 均通过,产物 `dist/` 含 4 个 HTML 入口与 assets,目录与 §4 完全对齐。

---

## 一、按计划完成度(对照 §3 / §4 / §6)

| 项 | 状态 | 备注 |
| --- | --- | --- |
| Vite 8 + TS 6 + Three r184 | ✅ | `package.json` 版本与计划一致 |
| HTML 平铺到根 | ✅ | `index/earth/planet/satellite.html` 均在根 |
| 目录按职责分层 | ✅ | `app/lib/scene/planets/config/ui/utils/types/assets` 全部就位 |
| `three-base` 按 §5.9 拆分 | ✅ | `Base.ts + loaders/interactions/audio/text/shadow/geometry-utils + index.ts` 一一对应 |
| `solar.ts` 按 §5.2 拆分 | ✅ | `controls/{orbit,fly,sync}`、`interactions/raycast`、`ui/gui`、`scene/{stars,lights}` 都拆出来了 |
| `config.ts` 按主题拆分 | ✅ | `scale/planets/camera/controls/index` |
| `descriptions.json → .ts` | ✅ | `src/data/descriptions.ts` |
| 路径别名只保留 `@` | ⚠️ | `tsconfig.json:24-27` 还保留了一个冗余 `src/*`,Vite 侧只声明了 `@`,可清理 |
| dat.gui → lil-gui / @ppzp/noty → 自封装 / lodash → lodash-es | ✅ | 三处都已替换 |
| ESLint 10 flat config + Prettier | ✅ | `eslint.config.js` 与 §6.5 基本一致 |
| `verbatimModuleSyntax` + strict | ✅ | tsconfig 全开 |
| Node 22 + pnpm 11.2.2 + corepack CI | ✅ | `.nvmrc / engines / packageManager / release.yml` 四处对齐 |
| `BUILD_REPORT=1` 体积报告 | ✅ | `vite.config.ts:8,31-39` 通过环境变量按需启用 |
| `architecture.md` + README | ✅ | 已写,内容到位 |

---

## 二、值得肯定的细节

1. **r128 视觉还原处理得很扎实**:`Base.ts:18` 显式关闭 `ColorManagement`、`Base.ts:84` 用 `LinearSRGBColorSpace`、example 中光强乘 π,`docs/architecture.md` 还把口味差异列了表 —— 这是计划没要求、但工程上很负责任的补充。
2. **`useDefineForClassFields` 陷阱**:`Earth.ts:18` 用 `declare clouds: THREE.Mesh` 加注释解释为什么不能用普通字段声明,避免基类构造中赋的值被子类字段初始化覆盖。这是 TS 严格化常踩的坑,处理得很专业。
3. **ESLint 配置的实战调整**:`eslint.config.js:20-23` 把 `recommendedTypeChecked` 限定到 `.ts/.tsx`,避免误伤 JS 配置文件;`eslint.config.js:50-53` 显式打开 `allowShortCircuit/allowTernary`,这跟项目里 `mesh && this.scene.add(mesh)` 风格匹配。这些都是计划没写、但实操必须的微调。
4. **`vite.config.ts:20`** 移除了计划里的 `api: "modern-compiler"` 并注明 Vite 8 已强制 modern compiler —— 比照搬计划更准确。
5. **raycast 与控制器解耦**:`app/interactions/raycast.ts` 通过 `isClickEnabled` / `resolveDescription` 两个回调把 Solar 内部状态注入,而不是直接依赖 Solar 类,可独立测试。

---

## 三、问题与改进建议

### 1. examples 与计划/主项目存在重复(中等)

- `examples/planet/util.ts` 是计划目录树里没有的临时工具,可考虑直接复用 `src/planets/` 工厂逻辑。
- `examples/earth/earth.ts:70-80` 与 `examples/planet/planet.ts:93-103` 的 `updateSynchronousMoonOfEarth` 几乎与 `src/app/controls/sync.ts` 是同一段代码,**完全可以复用** `updateSynchronousMoonOfEarth`,目前重复实现了三遍。

### 2. `Solar.createControls` 中 `undefined!` 赋值反模式(轻)

`src/app/Solar.ts:159-162`:

```ts
this.controls && this.controls.dispose();
this.controls = undefined!;
```

strict 模式下用 `!` 把 `undefined` 强转回声明类型,是绕开 strictNullChecks 的"作弊"。更干净的做法是把 `controls` 类型声明改为 `OrbitControls | undefined`,运行时分支自然分支。examples 里同样有 `this.controls = undefined!`。

### 3. `Base.ts` 仍带未使用字段(轻)

`Base.ts:58-64` 声明了 `raycaster / sound / composer / shaderMaterial / mousePos / mouseSpeed` 等当前业务完全不使用的属性,部分还在构造器里初始化(`mousePos / mouseSpeed`)。`onResize` 还专门为 `shaderMaterial` 留了分支(L220-225)。

按 §5.9 的设想,这些能力应该完全外置为函数模块,**Base 类应只保留场景/相机/渲染器/loop 的核心字段**。当前实现保留了"未来可能用到"的字段在类上,违背了"瘦身"目标。建议:

- 删除 `raycaster / sound / composer / shaderMaterial / mousePos / mouseSpeed` 字段
- `onResize` 中关于 `shaderMaterial` 的分支移除(没有调用方)

### 4. `tsconfig.json` 路径别名冗余(轻)

`tsconfig.json:24-27`:

```json
"paths": {
  "@/*": ["./src/*"],
  "src/*": ["./src/*"]
}
```

计划 §5.5 明确"统一只保留一个 `@`",Vite 配置也只有 `@`。`src/*` 是历史遗留,应删除。

### 5. CI 仅校验 build,未校验 lint/typecheck(轻)

`release.yml` 只跑 `pnpm build`(其中已含 `tsc --noEmit`),但 `pnpm lint` 没进 CI。本地 lint:fix 让代码风格落地后,理论上 master 不应回退,但保险起见可以加一步 `pnpm lint`,避免别人 push 风格回退的代码也能上线。

### 6. `Notify.closeAll` 的潜在 race(极轻)

`Notify.ts:77` `closeAll()` 用 `handles.forEach(h => h.close())`,而 `h.close()` 内部又会 `handles.delete(handle)`(L41)。`Set.forEach` 在 ES 规范里允许迭代过程中删除当前元素,但读起来略微反直觉。可改为 `[...handles].forEach(...)` 一次性快照。

### 7. 三方控制器的 dispose 责任不清(轻)

`Solar.createControls` 切换控制器时手动 `dispose` + 置 `undefined!`,但 `setupPlanetRaycast` 注册的 `window.addEventListener("click" / "touchstart")` 没有解绑入口。Solar 当前是单例不会重复实例化,所以不会泄漏。但如果未来在同一页面切到 example 路由或重复 init,会重复注册。建议 `setupPlanetRaycast` 返回 dispose 函数。

### 8. README 主页线上地址可能已过时(轻)

README 仍指向 `code01.cc/solar3d/`,但 P8 验收里也没复核线上;若 nginx 旧路径有 `planets.html`(复数)硬编码,本次改名 `planet.html` 后会 404。这个是计划 §10 也明确提示的事项,建议确认。

---

## 四、未达成或暂缓的项(都是计划允许的)

- 单元测试:计划明确"不引入测试框架",符合。
- git hooks:计划明确"不装",符合。
- `noUncheckedIndexedAccess`:计划允许暂不开启,当前确实关着。

---

## 五、总评

**完成度 ~95%**,质量明显高于"按 plan 抄一遍"的水平 —— 视觉还原、TS 严格化坑点处理、ESLint flat config 实战调整都体现出工程经验。主要遗留是:

1. **examples 与 `app/controls/sync.ts` 的重复代码** —— 应该消除(第 1 条)。
2. **`Base.ts` 残留字段** —— 与 §5.9 "瘦身"目标不符(第 3 条)。
3. **tsconfig `src/*` 别名残留** —— 直接删掉(第 4 条)。

这三个改完就算彻底收尾。其他都是锦上添花。

---

## 六、调整优先级建议

| 优先级 | 条目 | 预计工作量 |
| --- | --- | --- |
| P0 | 第 1 条:`updateSynchronousMoonOfEarth` 三处重复 → 复用 `src/app/controls/sync.ts` | ~20 min |
| P0 | 第 3 条:`Base.ts` 删除未使用字段与 `shaderMaterial` 分支 | ~15 min |
| P0 | 第 4 条:`tsconfig.json` 删除冗余 `src/*` 别名 | ~2 min |
| P1 | 第 2 条:`controls` 类型改为 `OrbitControls \| undefined`,去掉 `undefined!` | ~15 min |
| P1 | 第 7 条:`setupPlanetRaycast` 返回 dispose 函数 | ~10 min |
| P2 | 第 5 条:CI 加 `pnpm lint` 步骤 | ~3 min |
| P2 | 第 6 条:`Notify.closeAll` 用 `[...handles]` 快照 | ~1 min |
| P2 | 第 8 条:线上 smoke test + nginx 路径复核 | 取决于服务端 |
