# Solar3D 后续优化方案

> 本文件是 `REFACTOR_PLAN.md` §11「后续可选优化」的落地方案。重构已于 2026-05 完成（见 `7132e9d` 之前的若干提交），本方案在重构后的目录结构上展开。
>
> 共 6 项优化（原 §11 的 5 项 + 新增"图片资源压缩"），按 **收益 / 风险 / 复用度** 分组排出 P1–P3 三档优先级。每项独立可执行、可回滚。
>
## 落地状态总览

| 项 | 状态 | 说明 |
| --- | --- | --- |
| **P1-A** 图片资源压缩 | ✅ 已落地，⚠️ 部分验收未达成 | webp 已全量替换 import，主入口首屏 -55%；但**原 jpg/png 与 5 个孤儿文件均未删除**，`src/assets/` 反而涨到 17 MB，§1.6 的体积验收未通过。详见 §1.8 |
| **P1-B** postprocessing 辉光 | ✅ 已落地 | 采用 §2.7 **方案 A**（切 SRGB 色彩空间）；bloom strength 定为 **0.3**（初版 0.6 过曝） |
| **P1 末** FBX → glb | ⬜ 未做 | 且**原立项理由已被推翻**，见 §5.0 |
| **P2-A** PWA 离线支持 | ✅ 已落地 | `vite-plugin-pwa` generateSW，precache 42 项 / 约 4.19 MB |
| **P2-B** descriptions i18n | ✅ 已落地 | zh/en，Panel + Notify + GUI label 三处出口全部接入 |
| **P3-B** Web Worker | ⬜ 未做 | 决策门 §6.5 P3B-0 未执行，按预案默认不做 |

> ⚠️ **`docs/baseline/` 已不存在**。该目录（4 张截图 + webpack 产物体积报告）因体积过大，
> 已在提交 `a5256c3` 中移出版本库并写入 `.gitignore`。本文下列所有"与 `docs/baseline/` 比对"
> 的步骤均为**重构期的历史记录，现已不可复现**。后续视觉变更请手工截取上一个 commit 的画面作临时对照。

---

> 评估基线（2026-05-23 实测）：
> - 总资源体积：`src/assets/` ~15 MB（textures ~10 MB + models ~4.3 MB）
> - **被实际 import 的体积大头**：`solarpanel_colour.png` 3.88 MB（嵌入 FBX）、`sun/2k_sun.jpg` 822 KB、`panels.png` 436 KB（嵌入 FBX）、`earth/earth_atmos_2048.jpg` 512 KB、`earth_normal_2048.jpg` 337 KB、`saturn/2k_saturn.jpg` 199 KB
> - **未被 import 的孤儿文件**：`earth_clouds_2048.png` 4.43 MB、`earth_lights_2048.png` 735 KB、`earth_atmos_4096.jpg` 713 KB、`jupiter2_1k.jpg` 143 KB、`phobosbump.jpg` 197 KB（合计 ~6.2 MB，详见 §1.3，建议顺手删除）
> - 卫星模型：`satellite_sketchfab.fbx` 42 KB（**注意：是 FBX，不是 GLTF**）
> - 视觉与体积基线：`docs/baseline/` 曾建立（含 4 张截图 + 历史 webpack 产物体积报告），**现已移出版本库**，见上方提示
> - 当前 Vite 构建产物体积可由 `BUILD_REPORT=1 pnpm build` 出具，作为各项落地前的基线

---

## 0. 优先级总览

| 档次 | 项 | 名称 | 主要收益 | 改动量 | 风险 |
| --- | --- | --- | --- | --- | --- |
| **P1** | 6 | 图片资源压缩（不含 satellite 嵌入贴图） | **主入口首屏 -50% 以上** | 中（构建 + 资源） | 低（视觉可回归） |
| **P1** | 1 | postprocessing 辉光 | 视觉提升明显 | 小（仅渲染层） | 低-中（颜色空间与 OutputPass 交互需校准） |
| **P1 末** | 2 | FBX → glb + 内部贴图换 webp | ~~satellite 入口 -80%（含 ~4 MB 贴图收益）~~ **前提已被推翻，实为修复生产贴图缺失，见 §5.0** | 中（含 FBX→glb 转换） | 中（依赖外部工具） |
| **P2** | 5 | PWA 离线支持 | 二次访问秒开 | 小（一插件） | 低-中（缓存策略） |
| **P2** | 4 | descriptions i18n | 国际化 | 中（数据 + UI） | 低 |
| **P3** | 3 | Web Worker 公转/自转 | 主线程更顺（实际收益存疑） | 大（架构调整） | 高 |

**首屏降幅口径**：上表"主入口首屏 -50% 以上"指**主页 `index.html`**(加载 11 颗星球贴图)的 transferred bytes,基于当前主入口资源约 9 MB（jpg/png 转 webp 后预估剩余 ~3 MB）估算。**实测落地为 -55%，达成。** ~~satellite 入口由于嵌入 PNG 贴图无法在 P1-A 内压缩，单独纳入"P1 末"考核（含 ~4 MB satellite 贴图收益）~~ —— 该口径不成立：这两张贴图从未进入生产产物，详见 §5.0。

**建议执行顺序**：P1 → P1 末 → P2 → P3。每一项独立 commit、独立可回滚。~~原 P3-A（FBX→glb）从 P3 上调到 P1 末尾的依据见 §5.1 末段~~ —— **该上调依据已被实测推翻（§5.0）**：这项现在的价值是修复 satellite 在生产环境的贴图 404，而非减体积。P3 仅保留"Web Worker"一项，且默认不做（仅在 profiling 证明必要后才执行，见 §6.5）。

**实际执行情况**：P1-A → P1-B → P2-A → P2-B 已依次落地（顺序与建议一致，P1 末插队未做）；P1 末与 P3-B 未做。

**视觉基线**：`docs/baseline/`（`home.png` / `earth.png` / `planet.png` / `satellite.png` 与 `dist-webpack-2026-05-22/` 体积基线）在 P1-A、P1-B 落地时可用，之后已移出版本库。后续视觉变更项**没有长期基线可依赖**，需自行截取对照。

---

## 1. P1-A：图片资源压缩（新增项）

### 1.1 背景与必要性

逐文件审视后，**强烈建议做这一项**。理由：

1. `earth_clouds_2048.png` (4.43 MB) 与 `solarpanel_colour.png` (3.88 MB) 单文件就分别接近整站资源的 1/3，对首屏与首次加载体验影响巨大
2. 这两个文件本质都不需要 PNG：`earth_clouds` 是云层灰度图（可转 JPG 或带 alpha 的 webp/avif），`solarpanel_colour` 是太阳能板颜色贴图（无 alpha，可直接 JPG/webp）
3. PNG 转 webp 平均省 70%、转 avif 平均省 80%，且 three.js r184 默认渲染器对 webp/avif 完全支持（通过浏览器原生 `<img>` 解码路径，TextureLoader 透传）
4. 当前所有星球贴图分辨率（1024 / 2048 / 4096）保留，不动空间数据，只做**编码层压缩**——视觉差异在肉眼极限以下

### 1.2 技术选型

| 维度 | 选型 | 备注 |
| --- | --- | --- |
| 压缩管线 | **离线 sharp 脚本 + 入仓** | 不用 `vite-plugin-imagemin` 等构建期插件：太阳系贴图只需压一次，不该每次 build 都跑；入仓后 git diff 直接可见 |
| 主格式 | **webp**（基线方案） | three.js 支持，浏览器覆盖率 97%+；同质量下比 jpg 小 25–35%，比 png 小 70%+ |
| 备选格式 | **avif**（进阶方案） | 比 webp 再小 20–30%，但 sharp 编码慢（单图 5–15 秒）；可选 |
| 不动的资源 | satellite FBX、icon 类小 PNG（< 10 KB） | 收益太小，避免过度工程 |
| 工具 | `sharp@^0.34`（Node 22 兼容）+ 一次性 `scripts/compress-assets.mjs` | 不入 dependencies，仅 devDependencies |

### 1.3 改造范围（文件清单）

**修改/替换**（旧 jpg/png 删除，替换为同名 webp）：
```
src/assets/textures/earth/earth_clouds_1024.png   →   .webp（带 alpha，云层 transparent: true）
src/assets/textures/earth/earth_atmos_2048.jpg    →   .webp
src/assets/textures/earth/earth_normal_2048.jpg   →   .webp（quality: 95，法线贴图敏感）
src/assets/textures/earth/earth_specular_2048.jpg →   .webp
src/assets/textures/sun/2k_sun.jpg                →   .webp
src/assets/textures/mercury/mercury_1024.jpg      →   .webp
src/assets/textures/venus/venusmap.jpg            →   .webp
src/assets/textures/venus/venusbump.jpg           →   .webp（quality: 95，凹凸贴图）
src/assets/textures/mars/mars_1k_color.jpg        →   .webp
src/assets/textures/mars/mars_1k_topo.jpg         →   .webp（quality: 95，凹凸贴图）
src/assets/textures/jupiter/jupitermap.jpg        →   .webp
src/assets/textures/saturn/2k_saturn.jpg          →   .webp
src/assets/textures/uranus/2k_uranus.jpg          →   .webp
src/assets/textures/neptune/neptunemap.jpg        →   .webp
src/assets/textures/pluto/plutomap1k.jpg          →   .webp
src/assets/textures/pluto/plutobump1k.jpg         →   .webp（quality: 95，凹凸贴图）
src/assets/textures/moon/moon_map_1024.jpg        →   .webp
src/assets/textures/moon/moon-normal.jpg          →   .webp（quality: 95，法线贴图敏感）
```

**孤儿文件**（仓内存在但实际无任何 import 引用，建议在本阶段顺便删除以瘦身仓库）：
```
src/assets/textures/earth/earth_atmos_4096.jpg     # 713 KB
src/assets/textures/earth/earth_clouds_2048.png    # 4.43 MB（最大孤儿，删除即省 4 MB 仓库体积）
src/assets/textures/earth/earth_lights_2048.png    # 735 KB
src/assets/textures/jupiter/jupiter2_1k.jpg        # 143 KB（实际引用的是 jupitermap.jpg）
src/assets/textures/pluto/phobosbump.jpg           # 197 KB（实际只引用了 plutobump1k.jpg）
```
> 用 `grep -rn "import.*\.\(jpg\|jpeg\|png\)" src/ examples/` 核对当前 18 处实际引用后得出。如不放心删除，可单独建一个 commit 删除，便于回滚。

**不在本阶段处理**（与 P1 末 "FBX→glb" 项绑定，详见 §5）：
```
src/assets/models/satellite/panels.png             # 436 KB —— 引用写在 FBX 二进制内部，
src/assets/models/satellite/solarpanel_colour.png  # 3.88 MB    无法通过仅改后缀替换
```
> 直接把 PNG 转 webp 后，FBXLoader 加载模型时会找不到原始文件名而贴图缺失。这两张 ~4 MB 的贴图的安全压缩路径是 FBX→glb 转换后改 glTF JSON 内的引用，详见 §5。

**保留不动**：
```
src/assets/models/satellite/sandeb_logo.png        # 8.7 KB，绝对收益太小
src/assets/models/satellite/satellite_sketchfab.fbx # 模型本身，由 §5 处理
```

**新增**：
```
scripts/compress-assets.mjs       # 一次性压缩脚本
```

**逐处更新 import**：所有 `.jpg` / `.png` 的 `import xxx from "@/assets/textures/...jpg"` 改为 `.webp`。用 `pnpm lint:fix` 无法处理，需 grep 后逐个替换。

**实际受影响的文件**（核查 `grep -rn "import.*\.\(jpg\|jpeg\|png\)" src/ examples/` 后确认）：仅 `src/planets/*.ts` 共 11 个文件，合计 18 处 import。**`src/config/planets.ts` 不涉及贴图引用**，`examples/satellite/satellite.ts` 仅 import `.fbx` 也不在本阶段替换范围。

### 1.4 脚本示例

> **落地差异**：实际 `scripts/compress-assets.mjs` 在两点上偏离了本示例，以实际脚本为准：
> 1. **不删除原文件**。示例里的 `await unlink(src)` 未采用，jpg/png 与 webp 并存于仓库。
> 2. **幂等**：目标 `.webp` 已存在时跳过，`FORCE=1` 才强制重压。
>
> 这个取舍的代价见 §1.8。

```js
// scripts/compress-assets.mjs（本节为初版示例，与实际脚本有出入）
import sharp from "sharp";
import { glob } from "glob";
import { dirname, basename, extname, join } from "node:path";
import { unlink } from "node:fs/promises";

const DEFAULT_QUALITY = 82; // webp 质量，82 ≈ 视觉无损
// 法线/凹凸/specular 等通道数据对量化敏感,用更高质量
const HIGH_QUALITY_PATTERNS = [/normal/i, /bump/i, /specular/i, /topo/i];

const targets = await glob([
  "src/assets/textures/**/*.{jpg,jpeg,png}",
], {
  // satellite 内嵌贴图、太小的图标在 §1.3 已说明跳过
  ignore: [
    "**/sandeb_logo.png",
    "src/assets/models/satellite/panels.png",
    "src/assets/models/satellite/solarpanel_colour.png",
  ],
});

for (const src of targets) {
  const ext = extname(src).toLowerCase();
  const dst = join(dirname(src), `${basename(src, ext)}.webp`);

  // 自动探测原图是否有 alpha,据此决定是否走 alpha 通路
  const meta = await sharp(src).metadata();
  const hasAlpha = !!meta.hasAlpha;
  const quality = HIGH_QUALITY_PATTERNS.some((re) => re.test(src)) ? 95 : DEFAULT_QUALITY;

  await sharp(src)
    .webp({
      quality,
      alphaQuality: hasAlpha ? 90 : undefined,
    })
    .toFile(dst);

  await unlink(src);
  console.log(`✓ ${src} -> ${dst}  (quality=${quality}, alpha=${hasAlpha})`);
}
```

设计取舍：
- ~~不再提供 `KEEP_ORIGINAL` 开关 —— git 本身就是回滚机制~~ **实际未采用**：脚本保留原文件，改用"目标已存在则跳过 + `FORCE=1` 强制重压"的幂等策略。代价是原图长期留在仓库里（§1.8）
- `hasAlpha` 自动从 sharp metadata 探测，不依赖文件后缀（避免 PNG 实际是 RGB 时被误判）
- `HIGH_QUALITY_PATTERNS` 命中文件名含 `normal/bump/specular/topo` 时 quality 拉到 95，避免法线/凹凸贴图量化导致光照异常

`src/env.d.ts` 需追加：
```ts
declare module "*.webp" { const src: string; export default src; }
```

### 1.5 分阶段执行

| 阶段 | 内容 | 校验 |
| --- | --- | --- |
| P1A-1 | `pnpm add -D sharp glob`；**Windows 必做**：`node -e "require('sharp')"` 确认 sharp 能成功 load（pnpm 偶发 `optionalDependencies` 平台过滤把 libvips 装漏） | 命令无输出即为成功 |
| P1A-2 | 写 `scripts/compress-assets.mjs`；先备份当前提交 (`git stash` 或新分支)；运行脚本一次 | 终端打印 18 个 ✓ |
| P1A-3 | 肉眼比对 `src/assets/` 内新旧文件（git diff 此时旧文件被删、新文件 untracked），不满意直接 `git restore src/assets`（不入 stage 的 webp 一并清掉）后调参重跑 | 视觉一致 |
| P1A-4 | 批量替换 import：`grep -rn "import.*\.\(jpg\|png\)" src/`，将 18 处引用改为 `.webp`；`src/env.d.ts` 加 `*.webp` 声明 | `pnpm typecheck` & `pnpm dev` 全通 |
| P1A-5 | **⬜ 未执行**。删除 §1.3 列出的 5 个孤儿文件（earth_atmos_4096.jpg / earth_clouds_2048.png / earth_lights_2048.png / jupiter2_1k.jpg / phobosbump.jpg）；可与压缩同 commit 或单独 commit | `pnpm build` 通过 |
| P1A-6 | `BUILD_REPORT=1 pnpm build`，对比 `dist/stats.html` 与 `docs/baseline/dist-webpack-2026-05-22/` 中的基线；逐张比对 `docs/baseline/*.png` 中的主页 + 3 example 截图 | dist 总体积下降达成 §1.6 目标；视觉无差异 |

### 1.6 验收（双档）

由于 satellite 嵌入贴图（~4 MB）必须在 P1 末"FBX→glb"项才能安全压缩，本项验收分两档：

**本项独立验收（不含 satellite 嵌入贴图）**：
- [ ] **❌ 未达成**：`du -sh src/assets` 从 ~15 MB 降到 ≤ 10 MB → 实测 **17 MB**（不降反升，原因见 §1.8）
- [x] **主入口（`/index.html`）首屏 Network transferred 下降 ≥ 50%** → 实测约 -55%
- [x] earth/sun 等 5 张原本 > 200 KB 的星球贴图视觉无可感劣化
- [x] 法线/凹凸贴图（normal/bump/specular/topo）光照效果与基线一致（quality=95 + alpha 探测保证）

**与 P1 末（FBX→glb）合并后总验收**：
- [ ] ~~`du -sh src/assets` ≤ 6 MB~~ —— P1 末未做，且该目标建立在错误前提上，见 §5.0
- [ ] ~~satellite 入口首屏 transferred 下降 ≥ 80%~~ —— 同上

### 1.8 落地复盘：为什么仓库体积不降反升

压图本身是成功的（首屏 -55%），但**仓库体积目标失败**，实测 `src/assets` = 17 MB。三个原因：

1. **原图未删**（§1.4 落地差异）：26 个 jpg/png 与 18 个 webp 并存
2. **5 个孤儿文件未删**（P1A-5 未执行）：合计约 6 MB，其中 `earth_clouds_2048.png` 单个就有 4.2 MB
3. satellite 的两张嵌入贴图（约 4.1 MB）本就不在本项范围内

需要说明的是**运行时不受影响**：未被 import 的资源不会进入产物，实测 `dist/` 中没有任何冗余 jpg/png，
所以"首屏 -55%"的结论成立。这纯粹是仓库体积与克隆成本的问题。

**待决策**（二选一，尚未执行）：

- **A. 补做清理**：删除原 jpg/png 与 5 个孤儿文件，并把 §1.4 脚本改回 `unlink` 语义。回滚依赖 git 历史。
- **B. 承认取舍**：明确"保留原图作长期对照"是有意为之，把 §1.6 的体积验收项直接删掉，不留悬空目标。

在做出选择前，§1.6 的第一条会一直是未达成状态。

### 1.7 风险与回滚

- **风险**：通道数据型贴图（法线 / 凹凸 / specular / topo）转 webp 后**精度下降可能引起渲染异常**。这类贴图本质是把矢量/高度/反射数据塞进 RGB 通道，对量化敏感。**对策**：脚本中对命中 `HIGH_QUALITY_PATTERNS = [/normal/i, /bump/i, /specular/i, /topo/i]` 的文件单独使用 `quality: 95`；若验收时仍出现伪影，可在 `HIGH_QUALITY_PATTERNS` 中追加新规则，或对特定文件加入 `glob.ignore` 跳过、保留原格式
- **回滚**：旧文件可从 git 历史恢复（`git checkout HEAD~1 -- src/assets`）；本阶段所有改动在一个 commit 内，`git revert` 即可

---

## 2. P1-B：postprocessing 辉光（原 §11.1）

> **状态：✅ 已落地**。两处与本方案不同：
> - §2.7 的色彩空间二选一，**取方案 A**（`Base.ts` 切 `SRGBColorSpace`，与 `OutputPass` 协同）
> - bloom `strength` 默认值从示例的 `0.6` 下调为 **`0.3`**（0.6 实测过曝）
>
> 连带改动：ColorManagement 不再显式关闭；颜色贴图必须显式标注 SRGB，否则星体泛白
> （统一走 `loaders.loadColorTexture()`），轨道环 segments 128 → 512 以还原实线观感。

### 2.1 目标

为太阳添加 UnrealBloom 辉光，可选为云层添加轻微 bloom。所有星球公转/自转/控制器交互保持不变。

### 2.2 技术选型

| 维度 | 选型 | 备注 |
| --- | --- | --- |
| 库 | three.js 自带 `three/addons/postprocessing/*` | 无需引入第三方 `postprocessing` 包，r184 内置实现足够 |
| 主链路 | `EffectComposer` + `RenderPass` + `UnrealBloomPass` + `OutputPass` | OutputPass 自动处理 tone mapping & color space，r184 推荐写法 |
| 性能 | bloom strength=0.6, radius=0.4, threshold=0.85 | 仅高亮区域（太阳）触发，开销可控。**落地值 strength=0.3**，0.6 实测过曝 |

### 2.3 改造范围

**新增**：
```
src/lib/three-base/postprocessing.ts   # 通用 createBloomComposer 工厂
```

**修改**：
```
src/lib/three-base/Base.ts             # 在 setLoop 中支持 composer 替代 renderer.render
src/lib/three-base/index.ts            # 导出新模块
src/app/Solar.ts                       # 启用 composer
```

### 2.4 关键代码

`src/lib/three-base/postprocessing.ts`：
```ts
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export interface BloomOptions {
  strength?: number;   // 默认 0.6
  radius?: number;     // 默认 0.4
  threshold?: number;  // 默认 0.85
}

export function createBloomComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  options: BloomOptions = {},
): EffectComposer {
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new UnrealBloomPass(
      size,
      options.strength ?? 0.6,
      options.radius ?? 0.4,
      options.threshold ?? 0.85,
    ),
  );
  composer.addPass(new OutputPass());
  return composer;
}
```

`Base.ts` 在循环中支持 composer（最小侵入）：
```ts
// Base.ts 增加可选成员
composer?: { render: () => void; setSize: (w: number, h: number) => void };

// 在 setLoop 内 —— 注意必须每帧通过 this.composer 属性读取,
// 而非闭包局部变量,以保证子类在 init() 末尾后赋值 composer 也能生效
this.renderer.setAnimationLoop(() => {
  this.resizeRendererToDisplaySize();
  this.update();
  this.controls?.update();
  this.stats?.update();
  if (this.composer) {
    this.composer.render();
  } else {
    this.renderer.render(this.scene, this.camera);
  }
});

// 在 onResize 内同步 composer 大小
this.composer?.setSize(this.container.clientWidth, this.container.clientHeight);
```

`Solar.ts` 启用：
```ts
import { createBloomComposer } from "@/lib/three-base";

override init() {
  // ...原代码不变...
  this.composer = createBloomComposer(this.renderer, this.scene, this.camera, {
    strength: 0.6,
    radius: 0.4,
    threshold: 0.85,
  });
}
```

### 2.5 分阶段执行

| 阶段 | 内容 |
| --- | --- |
| P1B-1 | 新增 `postprocessing.ts`，本地跑 `pnpm dev` 验证太阳辉光效果，调参到接近"真实太阳光晕"质感 |
| P1B-2 | 给 lil-gui 控制面板加一个 "Bloom" folder（strength/radius/threshold 三个 slider），便于后续调试 |
| P1B-3 | 检查 `examples/earth` 与 `examples/planet` 是否也想要 bloom；如不需要则不动这两个入口 |
| P1B-4 | `pnpm build` 验证产物增量（EffectComposer 等 addons 约增加 30 KB gzip） |

### 2.6 验收

- [ ] 太阳呈现明显但不过曝的辉光
- [ ] 切换三种相机控制器（orbit/fly/sync）下辉光均正常
- [ ] 窗口 resize 后辉光区域随之更新（不出现 stretching）
- [ ] 帧率与未开启 bloom 相比下降 ≤ 10%（普通显卡）

### 2.7 风险与回滚

> **决策结果：已采纳方案 A**。`Base.ts` 现为 `outputColorSpace: THREE.SRGBColorSpace`，
> ColorManagement 沿用 r184 默认（开启）。当前色彩状态见 `architecture.md` 的"色彩与光照"章节。
> 以下为决策时的分析，保留备查。

**关键事实（执行前务必核对）**：执行本项**之前** `src/lib/three-base/Base.ts` 显式设置了 `outputColorSpace: THREE.LinearSRGBColorSpace`，并附注释"与 r128 时代 LinearEncoding + outputEncoding 的渲染结果对齐，避免基线视觉漂移"。这与 §2.4 示例代码中的 `OutputPass` 存在**直接冲突** —— `OutputPass` 内部会强制把渲染结果转为 `SRGBColorSpace` 输出，叠加原有 LinearSRGB 设置后整体会发生明显色偏，破坏 P0 视觉基线。

**两条可选路径**（执行 P1-B 前必须二选一）：

| 方案 | 含义 | 代价 |
| --- | --- | --- |
| **A. 接受色彩升级** | 把 `Base.ts` 的 `outputColorSpace` 改回 `SRGBColorSpace`，与 `OutputPass` 协同；更新 `docs/baseline/*.png` 截图基线 | 全部入口的色彩会变化，需重新视觉验收 |
| **B. 仅 RenderPass + UnrealBloomPass，不上 OutputPass** | 保留 `LinearSRGBColorSpace`，由 RenderPass 直接渲染 | bloom 高光区可能略偏暗，但不破坏基线 |

**推荐 A** —— LinearSRGB 是重构期为对齐 r128 基线的临时取舍，本项目早晚要切到 SRGB（r184 推荐路径）。本次借加 bloom 一并升级最干净。**（最终采纳）**

**其他风险**：
- bloom strength > 1.0 时易过曝，从 0.6 起调 —— **实测 0.6 就已偏曝，最终定为 0.3**
- 若选 A，记得让 §1 P1-A 完成后再做本项，避免视觉基线两次大变动 —— **已按此顺序执行**
- 方案 A 的连带成本（落地时才发现）：ColorManagement 开启后，颜色贴图不显式标注 `SRGBColorSpace`
  会被当作 linear 数据，叠加 `OutputPass` 编码后整体泛白。已统一由 `loaders.loadColorTexture()` 处理，
  数据贴图（normal/bump/specular）保持 Linear 不动

**回滚**：删除 `this.composer = ...` 一行即恢复无 bloom；若要退回方案 B，需同时把 `Base.ts` 改回 `LinearSRGBColorSpace`，并撤销颜色贴图的 SRGB 标注。

---

## 3. P2-A：PWA 离线支持（原 §11.5）

> **状态：✅ 已落地**，与方案基本一致。两点补充：
> - `src/main.ts` **未写任何 SW 注册代码**——`registerType: "autoUpdate"` 下插件已包办（§3.3 已预留此选择）
> - `start_url` / `scope` 实际写成跟随 `base` 变量（生产 `/solar3d/`，dev `/`），而非硬编码
> - 实测构建产物：precache 42 项 / 约 4190 KiB，`public/` 下 3 个 PWA 图标齐备

### 3.1 目标

二次访问秒开，弱网/离线下仍可打开主页与 3 个 example。

### 3.2 技术选型

| 维度 | 选型 | 备注 |
| --- | --- | --- |
| 插件 | `vite-plugin-pwa@^1.0` | Vite 官方推荐，封装 Workbox |
| Service Worker 策略 | `injectManifest` 用不到，`generateSW` 足够 | 业务无定制 SW 需求 |
| 多入口处理 | **依赖 `globPatterns` 自动扫 dist 内全部 HTML**，不用 `additionalManifestEntries` | workbox 默认扫 rollup 多入口产物即可识别 4 个 HTML；用 `additionalManifestEntries: [{ url, revision: null }]` 反而会让这些 HTML 脱离 precache 失效检测，与"HTML NetworkFirst"策略矛盾 |
| 缓存策略 | 资源 CacheFirst、HTML NetworkFirst | 资源 hash 化，HTML 不带 hash 必须以网络优先 |
| manifest icons | 用现有 `public/favicon.jpg` 转出 192/512 两版 png | 不引 PWA Builder 等外部工具 |

### 3.3 改造范围

**新增**：
```
public/icon-192.png         # PWA 安装图标
public/icon-512.png
public/icon-maskable.png    # 可选，安卓 maskable
```

**修改**：
```
vite.config.ts              # 引入 VitePWA 插件 + 多入口配置
package.json                # devDeps: vite-plugin-pwa
src/main.ts                 # 注册 SW（registerType: "autoUpdate" 模式下其实可不写，
                              此项视项目偏好选择，autoUpdate 模式插件已包办）
```

### 3.4 关键代码

`vite.config.ts`（在现有配置上追加 plugins 数组）：
```ts
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  // ...原有 base/resolve/build/server...
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.jpg", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "Solar 3D",
        short_name: "Solar3D",
        description: "太阳系 3D 模型可视化",
        theme_color: "#000000",
        background_color: "#000000",
        display: "standalone",
        start_url: "/solar3d/",   // 与 vite base 对齐
        scope: "/solar3d/",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // 多入口：globPatterns 含 html,workbox 会自动把 dist 内所有 HTML 纳入
        // precache 并带上 hash revision,无需 additionalManifestEntries(后者
        // 用 revision: null 会让 HTML 脱离更新失效检测)
        globPatterns: ["**/*.{js,css,html,webp,jpg,png,svg,fbx,glb}"],
        // 单个文件上限 5MB（满足压缩后的所有 webp）；
        // 若执行"P1 末 FBX→glb"后 satellite 模型仍较大，按需调高
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === "image",
            handler: "CacheFirst",
            options: {
              cacheName: "solar3d-textures",
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
  // ...原 build/server/preview...
}));
```

**dev / prod 行为说明**：`vite-plugin-pwa` 默认仅在 `vite build` 时注入 SW，`vite dev` 模式不注册 SW，因此 `vite.config.ts` 中 `base` 在 dev (`/`) 与 prod (`/solar3d/`) 间的差异不会影响 PWA 行为 —— manifest 的 `start_url` / `scope` 只在生产构建生效，对开发体验透明。

### 3.5 分阶段执行

| 阶段 | 内容 |
| --- | --- |
| P2A-1 | `pnpm add -D vite-plugin-pwa`；用 sharp 把 `favicon.jpg` 缩放出 192/512 两份 png 放入 `public/` |
| P2A-2 | 加 VitePWA 配置（**P1-A 完成后做此项**：globPatterns 需含 `webp`） |
| P2A-3 | `pnpm build && pnpm preview`，DevTools → Application → Service Worker，确认 SW 注册成功；Network 面板勾 Offline，刷新主页应仍能加载 |
| P2A-4 | 在线后断网测试 3 个 example 路径（`/planet.html` / `/earth.html` / `/satellite.html`）均可访问；首次访问后再访问，资源全部命中 SW Cache |

### 3.6 验收

- [ ] Chrome DevTools → Lighthouse → PWA 评分 ≥ 90
- [ ] 离线刷新主页与 3 个 example 均可加载
- [ ] manifest.json 在 DevTools → Application 中识别为可安装 PWA
- [ ] 二次访问 Network 面板大多数资源来源为 "ServiceWorker"

### 3.7 风险与回滚

- **风险 1**：`base: "/solar3d/"` 子路径部署下，`start_url` 与 `scope` 必须严格对齐，否则 manifest 解析失败、PWA 不可安装。**对策**：本方案已在配置中明确两者均为 `/solar3d/`
- **风险 2**：SW 缓存过期策略不当可能导致用户长期看不到新版本。**对策**：`registerType: "autoUpdate"` 模式下插件已自动在新 SW ready 后 skipWaiting + clientsClaim，无需额外代码
- **风险 3**：开发态 SW 干扰调试。**对策**：默认 PWA 仅在生产构建启用，dev 模式 SW 不注册
- **回滚**：从 `vite.config.ts` 移除 `VitePWA(...)` 即可。已下发的 SW 在用户侧会在下次访问时被新版自动清理（前提是配置过 autoUpdate）

---

## 4. P2-B：descriptions i18n 多语言（原 §11.4）

> **状态：✅ 已落地**，文件划分与方案一致（`src/i18n/{index,zh,en}.ts` + `data/descriptions.{zh,en}.ts`）。
> 实现上的两点差异：
> - `data/descriptions.ts` 除 `getDescriptions()` 外，还用 Proxy 保留了旧的 `descriptions` 具名导入写法，
>   让 `config/index.ts` 等既有调用点无需改动
> - `Panel` 未新增 `rerender()`，改为由 `Solar.init()` 里的订阅回调直接重设 `title` / `setList()` 后调 `update()`；
>   GUI label 的刷新在 `app/ui/gui.ts` 内独立订阅，两者不互相依赖

### 4.1 目标

支持中文/英文切换。星球面板（Panel）、控制器提示（Notify）、lil-gui label 三处文案均可切换。

### 4.2 技术选型

| 维度 | 选型 | 备注 |
| --- | --- | --- |
| 库 | **不引 i18next 等大型库**，自封装 `src/i18n/` 30 行 | 项目语种有限（中/英），无嵌套插值需求 |
| 切换 | lil-gui 加一个 "Language" select | 与现有控制器切换共用一个 GUI |
| 持久化 | `localStorage.solar3d_lang` | 简单可靠 |
| 切换体验 | 切换即生效，不刷新页面 | 通过订阅模式重渲染 Panel & GUI label |

### 4.3 改造范围

**新增**：
```
src/i18n/index.ts            # 简易 i18n 核心（getLocale / setLocale / t / subscribe）
src/i18n/zh.ts               # 中文文案
src/i18n/en.ts               # 英文文案
src/data/descriptions.zh.ts  # 原 descriptions.ts 改名
src/data/descriptions.en.ts  # 英文版数据
```

**修改**：
```
src/data/descriptions.ts     # 改为 re-export，按当前语言返回对应数据
src/ui/Notify.ts             # 内部硬编码的 5 处中文文案改 t("notify.xxx") 调用
                             # （Notify.ts:53-65 的 5 个静态方法当前直接 hard-code 中文字符串）
src/ui/Panel.ts              # 暴露一个 rerender 方法，供 i18n 订阅触发
src/app/Solar.ts             # 切语言时调 panel.rerender()
src/app/ui/gui.ts            # 加 Language select；label 用 t() 包裹
```

### 4.4 关键代码

`src/i18n/index.ts`：
```ts
import zh from "./zh";
import en from "./en";

const DICTS = { zh, en } as const;
export type Lang = keyof typeof DICTS;
type DotKey = string;

let current: Lang =
  (localStorage.getItem("solar3d_lang") as Lang | null) ??
  (navigator.language.startsWith("zh") ? "zh" : "en");

const listeners = new Set<() => void>();

export function getLocale(): Lang {
  return current;
}
export function setLocale(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  localStorage.setItem("solar3d_lang", lang);
  listeners.forEach((fn) => fn());
}
export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function t(key: DotKey): string {
  // 简单点号路径解析；找不到则返回 key 本身便于调试
  return key.split(".").reduce<any>((o, k) => (o == null ? o : o[k]), DICTS[current]) ?? key;
}
```

`src/data/descriptions.ts`：
```ts
import { getLocale, subscribe } from "@/i18n";
import { descriptions as zh } from "./descriptions.zh";
import { descriptions as en } from "./descriptions.en";

export function getDescriptions() {
  return getLocale() === "zh" ? zh : en;
}
export { subscribe };
```

`Solar.ts` 中 resolveDescription 改为：
```ts
resolveDescription: (name) =>
  Object.keys(Config.planets).includes(name)
    ? getDescriptions()[name as PlanetName]
    : undefined,
```

并在 init 末尾订阅语言切换：
```ts
this.unsubscribeI18n = subscribe(() => {
  // 当前面板可能正显示某星球，重渲染即可
  this.panel.update();
});
```

### 4.5 分阶段执行

| 阶段 | 内容 |
| --- | --- |
| P2B-1 | 新增 `i18n/` 三件套与英文 descriptions；保持现有中文为默认 |
| P2B-2 | 把 `Notify.ts` 内部硬编码字符串改成 `t("notify.xxx")` 调用 |
| P2B-3 | lil-gui 加 Language select，订阅 i18n |
| P2B-4 | 翻译校对：星球名（Sun/Mercury…）、单位（km/days/hours/deg）、控制器名（轨道/飞行/同步） |

### 4.6 验收

- [ ] lil-gui 顶部出现 Language 切换，可在 zh/en 间切换
- [ ] 切换后 Panel、Notify、GUI label 同步刷新
- [ ] 刷新页面后语言偏好被记住
- [ ] 首次访问按浏览器语言（`navigator.language`）自动选择默认语言

### 4.7 风险与回滚

- **风险**：英文翻译质量是真正的成本所在，11 个星球 × 7 个字段约 80 条 + 控制器提示约 10 条；建议先用机器翻译草稿，再逐条人工校对
- **回滚**：保持中文文案为兜底；若不上线英文，可只保留 `zh` 一种语言，整套机制不引入复杂度
- **未来切换时机**：当总文案条数超过约 300 条（如加入帮助页/教程后），自封装 `t()` 的维护成本会反超 i18next 的 lazy load + 命名空间机制带来的复杂度。届时建议切换到 `i18next` —— 数据格式（嵌套对象 + 点号 key）兼容，迁移成本主要在切换 setup 而非改 call sites。

---

## 5. P1 末：FBX → glb + 嵌入贴图换 webp（原 §11.2 升级版）

> **状态：⬜ 未做。且原立项理由已被推翻，本节需要重新定性——见 §5.0。**

> **优先级调整说明（原文，已失效）**：本节原为 P3-A "draco/meshopt 模型压缩"。审查阶段发现，FBX→glb 转换的**真正价值不在压缩 42 KB 的模型本身，而在于打开了 satellite 嵌入贴图（panels.png + solarpanel_colour.png，共 ~4 MB）的安全压缩路径** —— 这部分体积是 P1-A 漏掉的最大一块。因此从 P3 上调到 P1 末尾，与 P1-A、P1-B 协同后 §1.6 的"src/assets ≤ 6 MB"才有可达性。

### 5.0 立项前提已被推翻：这 4 MB 从未进入生产产物

上面的优先级论证有一个未经验证的假设：**satellite 入口在生产环境会下载那两张约 4 MB 的 PNG**。
实测结论是**不会**，因此"satellite 入口首屏 -80%（含 ~4 MB 贴图收益）"这份收益并不存在。

实测证据：

1. `panels.png` / `solarpanel_colour.png` / `sandeb_logo.png` 在 `src/` 与 `examples/` 中**没有任何 import**
   —— 它们只被 FBX 二进制内部以 `RelativeFilename` 记录
2. Vite 只 emit 被引用到的资源，实测 `pnpm build` 后 `dist/assets/` 里**只有 `satellite_sketchfab-<hash>.fbx`，
   一张贴图都没有**（`dist/` 下仅有的 png 是 `public/` 来的 3 个 PWA 图标）

**这暴露出一个真实缺陷，而不是一个优化机会**：

| 环境 | FBX 位置 | 贴图解析到 | 结果 |
| --- | --- | --- | --- |
| dev | `/src/assets/models/satellite/*.fbx` | `/src/assets/models/satellite/panels.png` | 磁盘上有，**正常显示** |
| 生产 | `/solar3d/assets/satellite_sketchfab-<hash>.fbx` | `/solar3d/assets/panels.png` | 文件不存在，**404，模型无贴图** |

即 `satellite.html` 在生产环境是**无贴图**的，且 dev 与生产行为不一致。PWA 的 precache 也只收了 FBX、
收不到它依赖的贴图，离线场景同样缺贴图。

**重新定性**：本项应从"体积优化"改为"**修复 satellite 生产贴图缺失**"。两条路径：

| 方案 | 做法 | 评价 |
| --- | --- | --- |
| **快** | 把三张 PNG 移到 `public/models/satellite/` 或显式 import，保证被 emit 且路径与 FBX 同级 | 改动最小，先把生产缺陷补上；但 4 MB 会真正进入产物，此时压图才有意义 |
| **正** | 按下文转成 glb，贴图内嵌并转 webp | 一次性解决贴图缺失 + 体积 + 路径 hash 三个问题，但依赖外部工具链 |

先修复缺陷、再谈压缩。下文 §5.1 起的技术方案仍然可用，但请以"修复"而非"减 4 MB"来衡量其收益。

### 5.1 现状分析

当前 satellite 模型是 **FBX 格式**（`satellite_sketchfab.fbx`），仅 42 KB。draco / meshopt 是 **glTF 扩展**，无法直接应用于 FBX：
1. FBX 没有 draco/meshopt 扩展规范
2. FBX 模型本身只有 42 KB，模型几何数据的压缩绝对收益仅 10–30 KB
3. **真正的价值在贴图**：FBX 二进制内部记录了对外部 `panels.png` / `solarpanel_colour.png` 的文件名引用（共 ~4 MB），仅改后缀会让 FBXLoader 找不到贴图。转换为 glTF/glb 后，贴图引用是 glTF JSON 中的字符串，可以**安全**地改为 webp 并配套压缩内嵌贴图

**结论（原文）**：本项的核心动机不是"draco/meshopt 压几何"，而是"用 glTF 格式打开 satellite 嵌入贴图的压缩通道"。模型几何顺手用 meshopt 压一下即可（CLI 一行命令，无额外成本）。

> **修正**：上面第 3 点对 FBX 引用机制的描述是准确的，但由此推出的"压缩这 4 MB 能带来首屏收益"不成立
> —— 这两张 PNG 因为没有 import，根本不会被 Vite emit 到 `dist/`，生产环境从来没有下载过它们
> （代价是模型在生产环境无贴图）。本项的正确动机是**修复这个缺陷**，压缩只是顺带收益。详见 §5.0。

### 5.2 若仍要做：技术选型

| 维度 | 选型 | 备注 |
| --- | --- | --- |
| 模型格式 | **FBX → glTF/glb** | draco/meshopt 是 glTF 扩展，必须先转格式 |
| 转换工具 | `fbx2gltf`（Facebook 出品，CLI）或 Blender 导出 | 一次性，不入仓依赖 |
| 压缩工具 | `gltf-transform`（gltf-transform CLI 是 glb 压缩业界标准） | `npx gltf-transform meshopt` 一行命令 |
| 推荐压缩 | **meshopt 优于 draco** | meshopt 解码速度快约 5–10×，体积接近；draco 在大模型上压缩率略高但解码慢 |
| 运行时 | three.js `GLTFLoader` + `MeshoptDecoder.setMeshoptDecoder(...)` | 解码器从 `three/addons/libs/meshopt_decoder.module.js` |

### 5.3 改造范围

**新增**：
```
src/assets/models/satellite/satellite.glb         # 由 fbx 转 + meshopt 压缩,内嵌贴图改 webp
src/lib/three-base/loaders.ts → 增强 loadGLTFModel 支持 meshopt
```

**修改**：
```
examples/satellite/satellite.ts                   # 改用 loadGLTFModel
```

**移除**（在 glb 验证视觉一致后）：
```
src/assets/models/satellite/satellite_sketchfab.fbx
src/assets/models/satellite/panels.png            # ~436 KB,已嵌入 glb 内
src/assets/models/satellite/solarpanel_colour.png # ~3.88 MB,已嵌入 glb 内
src/lib/three-base/loaders.ts → 可考虑删除 loadFBXModel(若仓内已无 FBX 引用)
```

### 5.4 关键代码

`loaders.ts` 增强：
```ts
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

let _meshoptReady = false;
export const loadGLTFModel = async (url: string): Promise<THREE.Object3D> => {
  const loader = new GLTFLoader();
  if (!_meshoptReady) {
    await MeshoptDecoder.ready;
    _meshoptReady = true;
  }
  loader.setMeshoptDecoder(MeshoptDecoder);
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
  });
};
```

转换命令（一次性，不进 CI）：
```bash
# 1) FBX → glb(保留原 fbx 一个 commit 周期作为回滚)
npx fbx2gltf -i satellite_sketchfab.fbx -o satellite.glb --pbr-metallic-roughness

# 2) 把 glb 内嵌的 PNG 贴图转 webp(gltf-transform 的 webp 命令会就地改 glTF JSON 内的 mime 与数据)
# 不带 --slots 即处理全部贴图槽。satellite 模型只有 panels + solarpanel 两张主贴图,
# 不存在"只想压部分槽"的需求;显式列 slots 反而增加版本兼容风险
# (不同 gltf-transform 版本对 baseColor / baseColorTexture 等缩写/全名的接受程度不同)
npx -y gltf-transform webp satellite.glb satellite.glb

# 3) meshopt 压缩几何
npx -y gltf-transform meshopt satellite.glb satellite.glb
```

### 5.5 分阶段执行

| 阶段 | 内容 |
| --- | --- |
| P1末-1 | 本地用 fbx2gltf 转出 satellite.glb；运行 `gltf-transform inspect satellite.glb` 确认贴图、UV 完整 |
| P1末-2 | 用 `gltf-transform webp` 把内嵌 PNG 全部转 webp；再用 `gltf-transform meshopt` 压几何；提交 glb（保留原 FBX + PNG 一个 commit 周期） |
| P1末-3 | 改造 `loaders.ts`（加 MeshoptDecoder）与 `examples/satellite/satellite.ts`（`loadFBXModel` → `loadGLTFModel`） |
| P1末-4 | 与 `docs/baseline/satellite.png` 比对；视觉一致后，下一 commit 删除 FBX + 两个 PNG 嵌入贴图 |

### 5.6 验收

> 验收口径需按 §5.0 重写：第 1 条与第 4 条建立在"这 4 MB 会进产物"的错误前提上。
> 建议改为下列口径。

- [ ] **`pnpm build && pnpm preview` 打开 `/solar3d/satellite.html`，模型贴图正常显示、Network 无 404**（本项的首要目标）
- [ ] 离线（SW 命中）状态下 satellite 入口贴图同样正常
- [ ] satellite example 视觉与 dev 环境一致（`docs/baseline/satellite.png` 已不可用，见文首提示）
- [ ] 主页/earth/planet 三个入口不受影响
- [ ] ~~satellite.glb 相比 FBX + 两个 PNG 总体积下降 ≥ 75%~~ / ~~合并后 `du -sh src/assets` ≤ 6 MB~~ —— 前提不成立，见 §5.0；如仍要跟踪仓库体积，请并入 §1.8 的待决策

### 5.7 风险与回滚

- **风险**：FBX 转 glb 时材质链有时不能 1:1 映射（多 UV、自定义 shader），需要在 Blender 手动微调
- **回滚**：保留旧 FBX 一个 commit 周期，并在 README 标注此次模型替换的来源链接，便于未来重做

---

## 6. P3-B：Web Worker 公转/自转计算（原 §11.3）

> **状态：⬜ 未做**。§6.5 的 P3B-0 决策门未执行，按预案默认关闭本项。
> 若未来要重启，仍须先过决策门再动代码。

### 6.1 现状分析与必要性评估

**这是 5 项中风险最高、收益最不确定的一项。审慎评估后判断：当前不必做，列为"可选优化"占位。** 理由：

1. **当前主线程的实际开销有多大？**
   - 每帧计算量：11 个星球 × `orbitalRun + rotationRun`。每次 `orbitalRun` 内部一次 `getOrbitalPosition`（含一次 `applyAxisAngle` + 一次向量加法），`rotationRun` 是一次 `rotateOnWorldAxis`。
   - 单帧总计 < 50 次三角运算和向量操作，在中等配置下 < 0.1 ms
   - 60 FPS 一帧预算 16 ms，CPU 部分实际几乎全在 three.js 渲染与 raycast 上，**业务计算几乎不占主线程**
2. **Worker 化带来的额外成本**：
   - 主线程 ↔ Worker 每帧 `postMessage` 序列化开销可能 > 计算本身
   - 用 `SharedArrayBuffer` 可避免序列化，但需要 COOP/COEP HTTP 头，部署侧改动较大
   - `THREE.Object3D` 不能跨 Worker 共享，结果必须以 Float32Array 传回主线程再 `mesh.position.set(...)`，主线程依然要做这一步

**如确实需要做**，仅在以下情况下值得：
- 未来星球数量扩展到数百颗（如柯伊伯带颗粒）
- 引入 N-body 引力数值积分（开销 O(n²)）
- 加入轨道扰动 / 长周期计算

### 6.2 若仍要做：技术选型

| 维度 | 选型 | 备注 |
| --- | --- | --- |
| Worker 形态 | **Vite 原生 `new Worker(new URL("./physics.worker.ts", import.meta.url), { type: "module" })`** | 无需 worker-loader |
| 通信 | **Transferable Float32Array** | 每帧主线程发 timeStamp，Worker 回传所有星球位置/旋转 |
| 共享内存（可选） | SharedArrayBuffer | 仅在能配置 COOP/COEP 头时启用 |
| 数据模型 | Worker 内不持有 THREE 对象，仅保留参数 + 数学函数 | three.js 不应进入 Worker（部分 API 依赖 DOM） |

### 6.3 改造范围

**新增**：
```
src/workers/physics.worker.ts        # Worker 入口：接收时间，输出位置/旋转
src/workers/planet-state.ts          # Worker 与主线程共享的纯函数（不含 THREE）
```

**修改**：
```
src/app/Controller.ts                # 增加 Worker 实例管理；保留同步 fallback
src/app/Solar.ts                     # update() 改为读取 Worker 返回的 buffer
src/planets/Planet.ts                # 拆分"参数与公式"vs"THREE 对象更新"两层
```

### 6.4 关键代码（架构示意）

`src/workers/planet-state.ts`（纯数学，无 THREE 依赖）：
```ts
export interface PlanetState {
  // 11 个星球 × (3 个 position 浮点 + 4 个 quaternion 浮点) = 77 个 float
  buffer: Float32Array;
}
export function computeAll(timeStamp: number, params: PlanetParamsArray): Float32Array {
  // 把现有 utils/math.ts 的纯函数搬过来，对每个星球计算 position + quaternion
}
```

`src/workers/physics.worker.ts`：
```ts
import { computeAll } from "./planet-state";

let params: PlanetParamsArray | null = null;

self.onmessage = (ev: MessageEvent) => {
  if (ev.data.type === "init") {
    params = ev.data.params;
  } else if (ev.data.type === "tick" && params) {
    const result = computeAll(ev.data.timeStamp, params);
    (self as unknown as Worker).postMessage(result, [result.buffer]);
  }
};
```

主线程使用：
```ts
const worker = new Worker(
  new URL("./workers/physics.worker.ts", import.meta.url),
  { type: "module" },
);
worker.postMessage({ type: "init", params: this.buildParams() });
worker.onmessage = (ev) => this.applyState(ev.data); // 把 buffer 应用到 Object3D

override update(): void {
  Controller.update();
  worker.postMessage({ type: "tick", timeStamp: Controller.timeStamp });
  // 上一帧的结果在 onmessage 中已 apply,这里不再做计算
}
```

### 6.5 分阶段执行

#### P3B-0：决策门（硬性 gate，必须通过才能进入后续阶段）

用 Chrome DevTools Performance Tab 在主页录制 5 秒（含三种控制器各 1.5 秒）：

1. 展开 Main thread flame chart，定位 `Solar.update` 调用栈
2. 量化每帧 `update()` + 11 个 `planet.run()` 的总占用时间

**判定规则（任一不满足即放弃本项）**：
- 单帧 `update()` 占用 **≥ 0.5 ms**
- 主线程总 idle 比例 **≤ 70%**（即每帧有 > 30% 的时间真在干活）
- 帧率在三种控制器下持续低于 60 FPS

若不满足，**直接关闭本项**（不要"看看也好"地继续做），原因：异步消息天然带来的 raycast 一帧延迟、`SharedArrayBuffer` 需要 COOP/COEP 头等成本，在主线程根本不堵的情况下纯粹是负收益。

#### P3B-1 及之后（仅在 P3B-0 通过后执行）

| 阶段 | 内容 |
| --- | --- |
| P3B-1 | 抽取 `Planet.ts` 的纯数学到 `planet-state.ts`，先确保同步版本仍正常 |
| P3B-2 | 加 Worker 通信骨架（消息形态：init / tick / 回传 buffer） |
| P3B-3 | 主线程 apply 阶段确保仅做 `position.set` / `quaternion.set`，不再计算 |
| P3B-4 | A/B 测试：开/关 Worker 各跑 10 秒，对比帧率与主线程占用，若收益 < P3B-0 测得的瓶颈值，回退到同步版本 |

### 6.6 验收

- [ ] Worker 注册成功（DevTools → Sources → Workers 可见）
- [ ] 星球位置与同步版本完全一致（用 Performance Memory diff 不应出现位置漂移）
- [ ] 主线程 update() 时间下降 ≥ 50%（前提是基线本身有可观的开销）
- [ ] 不引入新的 race condition（如 Worker 回传慢一帧导致 raycast 命中错误位置）

### 6.7 风险与回滚

- **风险 1（最关键）**：异步消息天然带来"主线程 raycast 时位置可能是上一帧"的问题。**对策**：raycast 阶段强制用主线程的同步公式重新算一次位置 → 退化为"Worker 只服务于渲染流水线、不服务于交互"
- **风险 2**：Worker 启动时间在低端设备上可达数百 ms，首屏渲染有空窗。**对策**：Worker 未 ready 时 fallback 到同步计算
- **回滚**：保留 `Planet.ts` 同步路径作为永久 fallback；Worker 化失败时移除 worker.postMessage 调用即可

---

## 7. 跨项目通用建议

1. **每项独立 commit、独立分支**：避免一次 PR 把多项混在一起，回滚成本极高
2. **每项落地后 `BUILD_REPORT=1 pnpm build` 出体积对比报告**（与历史 webpack 产物的对比基线已随 `docs/baseline/` 移出版本库，现在只能做版本间的相对对比）
3. **不要在 `master` 直推**：用 `optimization/p1-images`、`optimization/p1-bloom`、`optimization/p1tail-glb` 等分支，每项独立合并
4. ~~**视觉基线已建立**~~ **视觉基线已失效**：`docs/baseline/` 已移出版本库（见文首提示）。P1-A、P1-B 落地时该目录尚可用并完成了比对；此后的视觉变更项没有长期基线，需在改动前手工截取当前画面作临时对照
5. **不引入 git hooks / 单测**：与 REFACTOR_PLAN.md §9 边界一致

---

## 8. 验收清单（全部完成时）

- [~] **P1-A**：主入口首屏 transferred **-55% ✅**；视觉无可感差异 ✅；但 `src/assets/` ≤ 10 MB **❌ 实测 17 MB**，待 §1.8 决策
- [x] **P1-B**：太阳辉光渲染正常；帧率无可感下降；颜色空间**已选方案 A**（切 SRGB）并落实，strength 定为 0.3
- [ ] **P1 末（FBX→glb）**：**未做**，且验收口径需按 §5.0 重写为"修复生产贴图 404"
- [x] **P2-A**：SW 注册成功，precache 42 项 / 约 4.19 MB；离线主页 + 3 example 可访问
- [x] **P2-B**：lil-gui 可切换 zh/en；Panel / Notify / GUI label 三个出口全部同步；`Notify.ts` 内 5 处硬编码中文已替换为 `t()`
- [ ] **P3-B**：**未做**（P3B-0 决策门未执行，按预案默认关闭）
- [x] README 完整更新；`architecture.md` 已同步色彩空间、Bloom、i18n、PWA 现状
- [ ] **遗留**：`src/assets` 体积决策（§1.8）与 satellite 生产贴图缺失（§5.0）两项尚未处理
