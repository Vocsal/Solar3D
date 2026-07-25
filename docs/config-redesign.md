# `src/config/` 配置重构方案（已落地）

> 目标：在保留现有视觉效果的前提下，把"真实天文数据"与"视觉缩放策略"彻底解耦，形成一份结构清晰、数据真实、可调参的配置。

> **文档性质**：本文是评审稿 + 落地记录的合稿。§1–§7 保留当初的方案推导（含已被推翻的中间结论），
> §8–§10 是落地后的实测与更正。**读取当前生效值请以下表和代码为准，不要直接引用 §3–§7 的代码块**——
> 那些代码块是方案示意，与最终实现存在下列已知差异。

### 当前生效值速查（与代码一致，2026-05 落地后）

| 项 | 当前值 | 位置 |
|---|---|---|
| `activeScaleType` | `"compare"` | `src/config/scale.ts` |
| `compareKnobs.earthRadiusUnit` | 100 | 同上 |
| `compareKnobs.auUnit` | 4000 | 同上 |
| `compareKnobs.sunRadiusVisualScale` | **1 / 20** | 同上 |
| `compareKnobs.moonDistanceVisualScale` | 30 | 同上 |
| `SunScale` / `EarthScale` | **已删除**（旧相机公式的遗留，随 §9 解耦一并移除） | — |
| `cameraKnobs.fovDeg` | 60 | `src/config/camera.ts` |
| `cameraKnobs.framedRadiusInAu` | 0.82 | 同上 |
| `PERIOD_SCALE_SYNC` | 1 / 6000 | `src/config/controls.ts` |
| `PERIOD_SCALE_FREE` | 1 / 60000 | 同上 |
| `Sun` 的自转 / 倾斜 | 显式取 `0`（方案 A，完全静止） | `src/config/planets.ts` |

### 本稿初版被实测推翻的结论（正文对应处已标注）

1. §4.3 建议的 `sunRadiusVisualScale = 1/30` 在当时**不可用**——会让相机 FOV 从 61.4° 塌到 5.5°，画面完全失真。根因是 `camera.ts` 与 `SunRadius` 强耦合，已在 §9 解耦；解耦后该系数可安全调节，**最终选定 1/20**（§9.3），而非 §7 一度写下的"保持 1/10"。
2. §5 步骤 3 "动画速度应肉眼无差" **错误**——单位换算差 60 倍。已由 `periodScale` 补偿（§3.4）。
3. §3.2 / §5 / §6 一度写的"半径口径切换偏移 < 0.1%（或 < 0.5%）" **错误**——旧值是赤道半径、新值是体积平均半径，气态巨行星扁率大，实测土星 3.27%、木星 2.10%（§8.1）。
4. §3.3 / §6 的 `Moon.center` FIXME **不成立**——`CenterFn` 重构前即已接通，月球轨道圆心一直跟随地球，实测见 §10。代码中的 FIXME 已删除并改写为说明性注释。
5. §3.2 代码块中的 `SunScale` / `EarthScale` 字段**已不存在**——它们只服务于解耦前的相机公式，随 §9 一并从 `ScaleConfig` 与三套策略中移除。

> 落地过程与验证数据见 §8 落地校验、§9 相机解耦、§10 `Moon.center` 复核。

---

## 1. 现状梳理

> 本节及 §2–§7 描述的"现状"均指**重构前**（`src/config.ts` 单文件时代 / `sunRadiusVisualScale = 1/10` 时代）的状态，作为方案推导的起点保留。当前生效值见文首速查表。

### 1.1 文件职责

| 文件 | 职责 | 现状问题 |
|---|---|---|
| `scale.ts` | 定义 `real / compare / test` 三套缩放，输出最终消费的半径/距离常量 | 真实数据（如 `RealSunRadius`）以局部常量散落在文件内；compare 策略中把"真实比例换算"和"视觉系数"混在同一个表达式里，难以分别调参 |
| `planets.ts` | 输出 `planets: Record<PlanetName, PlanetParams>`，包含半径、初始位置、公转/自转周期、倾角等 | 周期数值 `* 24 * 60 * 1000` 等魔法表达式直接写在对象里；半径和距离从 `scale.ts` 解构，但其他真实参数（周期、倾角）以"真实值"硬编码，且没有任何缩放钩子 |
| `camera.ts` | 透视相机参数、初始视点、同步卫星方向向量 | 与 `scale` 强耦合，无独立问题；保持不变 |
| `controls.ts` | 控制器枚举、周期缩放系数 `periodScale` | 含 `1/100`、`1/1000` 魔法常量，是"时间缩放"的真正旋钮，但未与 `scale.ts` 放在一起呈现 |
| `index.ts` | 聚合导出 | 同时导出具名与默认对象，重复较多，但属于消费侧 API 兼容，本次不动 |

### 1.2 当前 `compare` 策略实际系数

| 维度 | 真实参考 | 当前实现 | 等效"放大/压缩倍数" |
|---|---|---|---|
| 行星半径 | 以地球半径 6378 km 为单位 | `(R / RealEarthRadius) * 100` | 单位化后再放大 100，等价于"地球半径 = 100 单位" |
| 太阳半径 | 109 × 地球 | `(RSun / REarth) * 100 * (1/10)` | 太阳被额外**缩小 10 倍**到约 10.9 × 地球，避免视觉过大 |
| 行星距离 | 以 1 AU = 149.6e6 km 为单位 | `(D / RealEarthToSunDistance) * 4000` | "1 AU = 4000 单位"，地球轨道半径 = 4000 |
| 月地距离 | 真实约 384,403 km ≈ 0.00257 AU | 上式 × 30 | 月地距离被额外**放大 30 倍**，避免月亮贴脸 |
| 时间（`sync` 控制器） | — | `periodScale = 1/100` | 周期压缩 100 倍 |
| 时间（其他控制器） | — | `periodScale = 1/1000` | 周期压缩 1000 倍 |

> 结论：**当前确实已经在"真实比例"上做了多次特殊处理**。用户感知到的"地球离太阳几个直径"就是 `compareSunRadiusScale = 1/10` + `compareDistanceScale = 4000`（而非真实的 11740）共同作用的结果。重构不是要纠正它，而是要把它"显式化、参数化"。

### 1.3 下游消费

- `src/planets/Planet.ts` 通过 `inclination` 计算 `orbitalAxisVector3`（轨道旋转轴）、通过 `obliquity` 计算 `rotationAxisVector3`（自转轴）。
- `src/app/Solar.ts` 通过 `Config.planets[name]` 取整个参数包传给 `Planet` 子类。
- `camera.ts` 依赖 `SunRadius / EarthRadius / SunScale / EarthScale / EarthToSunDistance` 推导初始相机距离与 FOV。**（此为重构前状态；已在 §9 解耦，现仅依赖 `EarthToSunDistance` 与自身的 `cameraKnobs`。）**

→ **下游不直接读取真实天文常量**，全部走 `scale` 出口。这意味着我们可以自由重组 `scale.ts` 内部结构，对外接口保持稳定。

---

## 2. 设计目标

1. **数据真实**：所有真实天文数据（半径、轨道半长轴、轨道周期、自转周期、轨道倾角、转轴倾角）以"原始单位 + 来源"的方式集中存储，作为"事实层"。
2. **结构清晰**：分层为「真实数据层 → 缩放策略层 → 渲染参数层」三层，每层职责单一。
3. **可调参**：每一类视觉处理（太阳缩小、距离压缩、月地放大、时间压缩）都对应一个有名字的旋钮常量，可独立调节，并在注释中解释"为什么不是 1"。
4. **类型兜底**：把目前散落的 `inclination?: number / obliquity?: number` 等可选字段在"真实数据层"做成必填，避免运行时 `undefined!` 断言。

---

## 3. 目标结构

```
src/config/
├── astronomy.ts        新增。真实天文数据 + 单位定义，纯数据，不依赖 three.js
├── scale.ts            重写。基于 astronomy.ts 做视觉缩放，导出渲染单位的常量
├── planets.ts          简化。仅装配 PlanetParams，从 scale 取数
├── camera.ts           保持。仅微调引用
├── controls.ts         微调。把 periodScale 的两个数也命名化
└── index.ts            保持对外 API 不变
```

### 3.1 `astronomy.ts`（新增）— 真实数据层

> 单位约定：长度 **km**、时间 **小时**、角度 **°**。一律取 NASA Planetary Fact Sheet 数据。

```ts
// 真实天文数据（NASA Planetary Fact Sheet, 2023）
// 长度 km，时间 小时，角度 度（°）
// rotationPeriodHours 负值表示逆行自转（金星、天王星、冥王星）

export interface AstronomicalBody {
  radiusKm: number;                  // 平均半径
  semiMajorAxisKm: number;           // 公转半长轴；中心天体为 0
  orbitalPeriodHours: number;        // 公转周期；中心天体为 0
  rotationPeriodHours: number;       // 自转周期（恒星日），负值=逆行
  orbitalInclinationDeg: number;     // 轨道相对黄道倾角
  axialObliquityDeg: number;         // 自转轴相对轨道面倾角
}

export const AU_KM = 149_597_870.7;

// orbitalInclinationDeg：轨道平面相对【黄道】（地球公转平面）的倾角；地球定义为 0。
// axialObliquityDeg：自转轴相对【自身轨道平面】的倾角；> 90° 表示逆行自转。
// rotationPeriodHours：恒星日；负值 = 逆行（金星、天王星、冥王星）。
// 太阳 rotationPeriodHours 采用 Carrington 周期（≈ 25.38 d，赤道附近）。

export const astronomy = {
  Sun:     { radiusKm: 696_000,  semiMajorAxisKm: 0,             orbitalPeriodHours: 0,           rotationPeriodHours: 609.12,    orbitalInclinationDeg: 0,    axialObliquityDeg: 7.25  },
  Mercury: { radiusKm: 2_439.7,  semiMajorAxisKm: 57.9e6,        orbitalPeriodHours: 88.0  *24,   rotationPeriodHours: 1407.6,    orbitalInclinationDeg: 7.0,  axialObliquityDeg: 0.034 },
  Venus:   { radiusKm: 6_051.8,  semiMajorAxisKm: 108.2e6,       orbitalPeriodHours: 224.7 *24,   rotationPeriodHours: -5832.5,   orbitalInclinationDeg: 3.4,  axialObliquityDeg: 177.4 },
  Earth:   { radiusKm: 6_371.0,  semiMajorAxisKm: 149.6e6,       orbitalPeriodHours: 365.25*24,   rotationPeriodHours: 23.9,      orbitalInclinationDeg: 0.0,  axialObliquityDeg: 23.4  },
  Moon:    { radiusKm: 1_737.4,  semiMajorAxisKm: 384_400,       orbitalPeriodHours: 27.32 *24,   rotationPeriodHours: 655.7,     orbitalInclinationDeg: 5.1,  axialObliquityDeg: 6.7   },
  Mars:    { radiusKm: 3_389.5,  semiMajorAxisKm: 227.9e6,       orbitalPeriodHours: 687.0 *24,   rotationPeriodHours: 24.6,      orbitalInclinationDeg: 1.85, axialObliquityDeg: 25.2  },
  Jupiter: { radiusKm: 69_911,   semiMajorAxisKm: 778.6e6,       orbitalPeriodHours: 4331  *24,   rotationPeriodHours: 9.9,       orbitalInclinationDeg: 1.3,  axialObliquityDeg: 3.1   },
  Saturn:  { radiusKm: 58_232,   semiMajorAxisKm: 1433.5e6,      orbitalPeriodHours: 10747 *24,   rotationPeriodHours: 10.7,      orbitalInclinationDeg: 2.5,  axialObliquityDeg: 26.7  },
  Uranus:  { radiusKm: 25_362,   semiMajorAxisKm: 2872.5e6,      orbitalPeriodHours: 30589 *24,   rotationPeriodHours: -17.2,     orbitalInclinationDeg: 0.77, axialObliquityDeg: 97.8  },
  Neptune: { radiusKm: 24_622,   semiMajorAxisKm: 4495.1e6,      orbitalPeriodHours: 59800 *24,   rotationPeriodHours: 16.1,      orbitalInclinationDeg: 1.77, axialObliquityDeg: 28.3  },
  Pluto:   { radiusKm: 1_188.3,  semiMajorAxisKm: 5906.4e6,      orbitalPeriodHours: 90560 *24,   rotationPeriodHours: -153.3,    orbitalInclinationDeg: 17.16,axialObliquityDeg: 122.5 },
} as const satisfies Record<string, AstronomicalBody>;

export type AstroBodyName = keyof typeof astronomy;
```

要点：
- **半径采用体积平均半径**而非当前的赤道半径 `赤道直径/2`（更符合 NASA 标准定义，也更适合球体网格）。~~差异 < 0.1%~~ 实测更正：类地天体 < 0.2%，但气态巨行星扁率大，土星 −3.3%、木星 −2.1%，详见 §6 与 §8.1。
- 周期统一为"小时"，比当前混用"天/分钟"更直观。下游再统一乘 `60 × 60 × 1000` 转毫秒。
- 修正了几个真实值：地球周期 365.25（当前 365.2）、火星轨道倾角 1.85（当前 1.9）、天王星 0.77（当前 0.8）、海王星 1.77（当前 1.8）、冥王星 17.16（当前 17.2）。差异都很小，可视为精度修正。
- 太阳新增 `rotationPeriodHours = 609.12`、`axialObliquityDeg = 7.25` —— 当前 `planets.Sun` 没有这两个字段，现在补齐为真实值。**这是行为变化**，见 §6 风险表。

### 3.2 `scale.ts`（重写）— 缩放策略层

把"视觉旋钮"显式命名，并按"半径/距离/时间/特例"分组。

```ts
import { astronomy, AU_KM, type AstroBodyName } from "./astronomy";

export type ScaleType = "real" | "compare" | "test";

// ───── compare 策略的视觉旋钮 ─────────────────────────────────
// 改这里就能整体调视觉效果，每个常量只负责一件事

const compareKnobs = {
  /** 地球半径渲染为多少 three.js 单位。所有行星半径以此为基准等比换算 */
  earthRadiusUnit: 100,

  /** 1 AU 渲染为多少 three.js 单位。所有距离以此为基准等比换算 */
  auUnit: 4000,

  /** 太阳半径的额外视觉系数。真实太阳半径 ≈ 109 × 地球半径，
   *  若直接按 1.0 渲染：太阳半径 = 10925 单位，而日地距离仅 4000 单位 —— 太阳会塞满整个轨道。
   *  本系数把太阳半径再乘一个 < 1 的值，让画面里能同时容下太阳与地球轨道。
   *  警告：不可独立调节，会连带改变相机 FOV，详见 §4.2。 */
  // ⚠️ 落地更正：警告已失效（§9 解耦后本系数可独立调节），最终取值为 1 / 20（§9.3）。
  sunRadiusVisualScale: 1 / 20,

  /** 月地距离的额外视觉系数。真实月地距离 ≈ 0.00257 AU，按 1.0 渲染月亮会贴在地球上。
   *  当前取 30，即把月地距离放大 30 倍呈现。 */
  moonDistanceVisualScale: 30,
} as const;

// ───── 派生：渲染单位下的几何量 ─────────────────────────────────

const earthRadius = astronomy.Earth.radiusKm;

const radiusOf = (name: AstroBodyName) =>
  (astronomy[name].radiusKm / earthRadius) * compareKnobs.earthRadiusUnit;

const distanceOf = (name: AstroBodyName) =>
  (astronomy[name].semiMajorAxisKm / AU_KM) * compareKnobs.auUnit;

const compareConfig = {
  trackWidth: 1,
  // ⚠️ 落地更正：SunScale / EarthScale 已随 §9 相机解耦一并删除，实际代码中不存在这两个字段。
  perspectiveCameraParamsFar: 3e8,

  // 半径
  SunRadius:     radiusOf("Sun")     * compareKnobs.sunRadiusVisualScale,
  MercuryRadius: radiusOf("Mercury"),
  VenusRadius:   radiusOf("Venus"),
  EarthRadius:   radiusOf("Earth"),
  MoonRadius:    radiusOf("Moon"),
  MarsRadius:    radiusOf("Mars"),
  JupiterRadius: radiusOf("Jupiter"),
  SaturnRadius:  radiusOf("Saturn"),
  UranusRadius:  radiusOf("Uranus"),
  NeptuneRadius: radiusOf("Neptune"),
  PlutoRadius:   radiusOf("Pluto"),

  // 距离
  MercuryToSunDistance: distanceOf("Mercury"),
  VenusToSunDistance:   distanceOf("Venus"),
  EarthToSunDistance:   distanceOf("Earth"),
  MoonToEarthDistance:
    (astronomy.Moon.semiMajorAxisKm / AU_KM) * compareKnobs.auUnit * compareKnobs.moonDistanceVisualScale,
  MarsToSunDistance:    distanceOf("Mars"),
  JupiterToSunDistance: distanceOf("Jupiter"),
  SaturnToSunDistance:  distanceOf("Saturn"),
  UranusToSunDistance:  distanceOf("Uranus"),
  NeptuneToSunDistance: distanceOf("Neptune"),
  PlutoToSunDistance:   distanceOf("Pluto"),
};
```

`real` 与 `test` 策略保留，仅改成从 `astronomy` 派生。补充说明：

```ts
// real 策略：真实公里 / 100，所有半径与距离同比例缩小
const REAL_ZOOM = 1 / 100;
const realRadiusOf = (name: AstroBodyName) => astronomy[name].radiusKm * REAL_ZOOM;
const realDistanceOf = (name: AstroBodyName) => astronomy[name].semiMajorAxisKm * REAL_ZOOM;

const realConfig = {
  trackWidth: 10,
  // ⚠️ 同上，SunScale / EarthScale 已删除
  perspectiveCameraParamsFar: 1e9,
  SunRadius:     realRadiusOf("Sun"),
  // ... 行星半径同上
  MercuryToSunDistance: realDistanceOf("Mercury"),
  // ... 行星距离同上
  MoonToEarthDistance:  astronomy.Moon.semiMajorAxisKm * REAL_ZOOM,
} satisfies ScaleConfig;

// test 策略：维持当前写死值（用于单元测试与极端边界），不从 astronomy 派生

const scales: Record<ScaleType, ScaleConfig> = {
  real: realConfig,
  compare: compareConfig,
  test: testConfig,
};

export const activeScaleType: ScaleType = "compare";
export const scale: ScaleConfig = scales[activeScaleType];
```

要点：
- 用 `satisfies ScaleConfig` 而非 `: ScaleConfig`，保留具体常量类型推导的同时强制字段完整。
- `real` 策略与 `compare` 共用 `astronomy` 数据源，但走独立派生函数（缩放系数语义不同）。
- 对外仍只导出 `scale`、`ScaleType`、`activeScaleType`，与现状一致。
- ~~`real` 策略下 11 颗星体半径会因 NASA 平均半径 vs 直径/2 口径切换有 < 0.1% 偏移~~ **实测更正**：类地天体 ≤ 0.12%，气态巨行星土星 3.27%、木星 2.10%，详见 §8.1。

### 3.3 `planets.ts`（简化）

```ts
import * as THREE from "three";
import type { PlanetName, PlanetParams } from "@/types/planet";
import { astronomy } from "./astronomy";
import { scale } from "./scale";

// 周期：小时 → 毫秒（下游再用 periodScale 进一步压缩）
const HOUR_MS = 60 * 60 * 1000;
const period = (name: keyof typeof astronomy, key: "orbitalPeriodHours" | "rotationPeriodHours") =>
  astronomy[name][key] * HOUR_MS;

const SunPosition = new THREE.Vector3(0, 0, 0);
const EarthPosition = new THREE.Vector3(0, 0, scale.EarthToSunDistance);

export const EarthToSunDistance = scale.EarthToSunDistance;

export const planets: Record<PlanetName, PlanetParams> = {
  // Sun 四项全部显式取 0（语义=不公转/不自转/不倾斜），既消灭 Solar.ts:239 的
  // `orbitalPeriod! * scale = NaN`，又与重构前行为完全等价（方案 A，见 §7.3）。
  Sun: {
    radius: scale.SunRadius,
    center: SunPosition,
    initPosition: SunPosition,
    orbitalPeriod: 0,
    rotationPeriod: 0,
    inclination: 0,
    obliquity: 0,
  },
  Mercury: build("Mercury", scale.MercuryRadius, scale.MercuryToSunDistance, SunPosition),
  Venus:   build("Venus",   scale.VenusRadius,   scale.VenusToSunDistance,   SunPosition),
  Earth:   build("Earth",   scale.EarthRadius,   scale.EarthToSunDistance,   SunPosition),
  Moon: {
    ...build("Moon", scale.MoonRadius, scale.MoonToEarthDistance, EarthPosition),
    // ⚠️ 落地更正：初版此处写的 FIXME（"地球公转后月亮轨道圆心不跟随"）经实测不成立，已删除。
    //    这里的 center 只是静态兜底值，用于在构造时算出公转半径；运行时
    //    Solar.createPlanets() 会覆盖为 `earth.getPosition.bind(earth)`。详见 §10。
    center: EarthPosition,
  },
  Mars:    build("Mars",    scale.MarsRadius,    scale.MarsToSunDistance,    SunPosition),
  Jupiter: build("Jupiter", scale.JupiterRadius, scale.JupiterToSunDistance, SunPosition),
  Saturn:  build("Saturn",  scale.SaturnRadius,  scale.SaturnToSunDistance,  SunPosition),
  Uranus:  build("Uranus",  scale.UranusRadius,  scale.UranusToSunDistance,  SunPosition),
  Neptune: build("Neptune", scale.NeptuneRadius, scale.NeptuneToSunDistance, SunPosition),
  Pluto:   build("Pluto",   scale.PlutoRadius,   scale.PlutoToSunDistance,   SunPosition),
};

function build(name: keyof typeof astronomy, radius: number, distance: number, center: THREE.Vector3): PlanetParams {
  return {
    radius,
    center,
    initPosition: new THREE.Vector3(center.x, center.y, center.z + distance),
    orbitalPeriod: period(name, "orbitalPeriodHours"),
    rotationPeriod: period(name, "rotationPeriodHours"),
    inclination: astronomy[name].orbitalInclinationDeg,
    obliquity:   astronomy[name].axialObliquityDeg,
    trackWidth:  scale.trackWidth,
  };
}
```

要点：
- 公转/自转周期不再写魔法表达式，而是从 `astronomy.ts` 通过 `period()` 派生。
- `Moon` 沿用现状以 `EarthPosition` 为 `center`（与目前一致）。~~代码注释中加 `FIXME` 标记~~ **更正**：该 FIXME 的前提不成立，最终改为说明性注释，见 §10。
- `Sun` 显式 `orbitalPeriod: 0`，`orbitalRun()` 中 `this.orbitalPeriod === 0` 短路，与之前 `undefined` 走 `!this.orbitalPeriod` 短路语义等价；**好处是不再依赖 `Solar.ts:239` 中 `undefined! * scale` 的 NaN → `||` 兜底链路**。

### 3.4 `controls.ts`（微调）

把两个魔法系数挂上名字：

```ts
// 周期被乘以该系数；系数越小 → 周期越短 → 模拟运动越快。
// planets.ts 传下来的周期是【真实毫秒】(小时 × 3.6e6)，因此本系数的倒数就是模拟时间流速。
const PERIOD_SCALE_SYNC = 1 / 6000;    // 同步卫星视角：模拟时间流速 6000×（适合细看）
const PERIOD_SCALE_FREE = 1 / 60000;   // 自由视角：模拟时间流速 60000×（适合俯瞰）

export const periodScaleGenerator = (type: string): number =>
  type === controlsList.sync ? PERIOD_SCALE_SYNC : PERIOD_SCALE_FREE;
```

### 3.5 `index.ts` / `camera.ts`

不动。所有对外导出符号（`planets`、`EarthToSunDistance`、`perspectiveCameraParams` 等）保持原签名。

---

## 4. 建议的目标缩放数值（带"调参旋钮"标注）

> 下表所有"旋钮"都在 `scale.ts` 顶部的 `compareKnobs` 对象里集中维护。

### 4.1 真实比值 vs 当前渲染比值

用户引用的 11,740 = 日地距离 / **地球直径**。先列清所有口径：

| 真实比值 | 数值 | 含义 |
|---|---|---|
| 日地距离 / 地球直径 | **11,740** | 地球视角"太阳有多远" |
| 日地距离 / 太阳直径 | **107.5** | 太阳视角"我离地球多远" |
| 日地距离 / 太阳半径 | 215 | 同上，半径口径 |
| 太阳半径 / 地球半径 | 109 | 大小对比 |

评审时（`sunRadiusVisualScale = 1/10`）`compare` 策略下的渲染比值：

| 渲染量 | 公式 | 数值 |
|---|---|---|
| 渲染日地距离 | `auUnit` | 4,000 单位 |
| 渲染地球半径 | `earthRadiusUnit` | 100 单位 |
| 渲染地球直径 | 2 × 100 | 200 单位 |
| 渲染太阳半径 | `(696000/6371) × 100 × (1/10)` | **≈ 1092.5** 单位 |
| 渲染太阳直径 | 2 × 1092.5 | **≈ 2185** 单位 |
| **渲染日地距离 / 渲染地球直径** | 4000 / 200 | **20**（真实 11,740 → 压了 **587×**） |
| **渲染日地距离 / 渲染太阳直径** | 4000 / 2185 | **≈ 1.83**（真实 107.5 → 压了 **59×**） |
| **渲染太阳半径 / 渲染日地距离** | 1092.5 / 4000 | **≈ 0.27**（真实 1/215 ≈ 0.0047） |

> **落地后（`sunRadiusVisualScale = 1/20`，当前值）**：渲染太阳半径 **546.2**、直径 **1092.4**；
> 渲染日地距离 / 渲染太阳直径 = **3.66**；渲染太阳半径 / 渲染日地距离 = **0.137**。
> 其余各行（地球半径、日地距离、地球直径口径的 20 倍压缩）不受影响。

### 4.2 重新评估 `sunRadiusVisualScale`

**关键发现**：太阳确实被异常放大——渲染下"日地距离 / 太阳直径 = 1.83"，意味着**太阳直径相当于地球轨道半径的一半还多**。地球轨道直接"擦着太阳表面"，与用户的视觉感受完全一致。

**但这个旋钮当前无法独立调节。** `camera.ts:16` 的初始机位由 `SunRadius` 反推，且分母是差值形式：

```
CameraToCenterDistance = SunRadius·SunScale·auUnit / (SunRadius·SunScale − EarthRadius·EarthScale)
FOV                    = 2·atan(SunRadius·SunScale / CameraToCenterDistance) = 2·atan(分母 / auUnit)
```

分母在 `sunRadiusVisualScale ≈ 1/36.4` 处归零，机位发散。实测取值矩阵：

| `sunRadiusVisualScale` | 渲染太阳半径 | 相机分母 | 机位距离 | **FOV** | 视觉评价 |
|---|---|---|---|---|---|
| **1/10（当时值）** | 1092.5 | 2377.4 | 5514 | **61.45°** | 太阳"塞"在地球轨道里，但构图正常 |
| 1/15 | 728.3 | 1284.9 | 6802 | 35.62° | 已明显长焦化 |
| 1/20 | 546.2 | 738.7 | 8874 | 20.93° | 长焦，行星被压扁到画面中心 |
| ~~1/30（初版推荐）~~ | 364.2 | 192.5 | 22706 | **5.51°** | **不可用**：极端长焦，画面完全失真 |
| 1/36.4 | 300.1 | ≈0 | 发散 | ≈0° | 数学奇点，渲染崩溃 |

> **上表描述的是解耦前的行为。** `camera.ts` 已在 §9 中重写为由取景范围正向推导机位，`sunRadiusVisualScale` 现在只影响太阳自身大小，可安全线性调节，取值建议见 §9.3。
>
> 真实比值 107.5 在视觉上太过空旷（太阳会变成一个小点），全屏看不见任何行星，因此**不可能完全对齐真实**——这是把所有行星塞进同一画面必须付出的代价。

### 4.3 旋钮推荐值

| 旋钮 | 当前 | **建议** | 说明 |
|---|---|---|---|
| `compareKnobs.earthRadiusUnit` | 100 | **100**（保持） | 改它会等比影响所有行星半径 |
| `compareKnobs.auUnit` | 4000 | **4000**（保持） | 1 AU 渲染距离 = 4000 单位 |
| `compareKnobs.sunRadiusVisualScale` | 1/10 | **1/20（已落地）** | 解耦前 1/30 会把 FOV 压到 5.5°（§4.2）；§9 解耦后可安全调节，四档实拍对比与选型理由见 §9.3 |
| `compareKnobs.moonDistanceVisualScale` | 30 | **30**（保持） | 月地距离 ≈ 0.077 AU 渲染 |
| `SunScale` | 3 | **已删除** | 只服务于解耦前的相机公式，随 §9 一并移除 |
| `EarthScale` | 9 | **已删除** | 同上 |
| `PERIOD_SCALE_SYNC` | 1/100 | **1/6000（调整）** | 周期在 `planets.ts` 中改为真实毫秒（小时 × 3.6e6），比旧的"小时 × 6e4"大 60 倍，本系数需同步除以 60 才能保持速度不变。修正后倍速表述也变准确：真实流速就是 6000× |
| `PERIOD_SCALE_FREE` | 1/1000 | **1/60000（调整）** | 同上，真实流速 60000× |

### 4.4 后续仍需独立排查的"视觉放大"因素

即使 `sunRadiusVisualScale` 调小（最终落地为 1/20），下列因素仍可能让太阳显得偏大，建议作为**独立任务**核对：

- **Bloom 辉光外溢**：`P1-B` 提交把太阳 Bloom 强度从 0 调到 0.3，视觉直径会大于几何直径。**仍然成立**，未做进一步处理。
- ~~**相机 FOV / 初始机位**：`SunScale = 3` 推导出的 `CameraToCenterDistance` 让太阳占据初始画面中心~~ —— **已在 §9 解决**：机位与 FOV 改由 `cameraKnobs`（fovDeg 60 / framedRadiusInAu 0.82）正向推导，与太阳半径无关。
- **同步卫星视角**：相机贴地球时太阳作为远景被广角拉大。**仍然成立**，属于该视角的固有特性。

本方案只解决 `scale.ts` 维度；相机由 §9 处理，后处理（Bloom）留在 `OPTIMIZATIONS_PLAN.md` §2 范围内。

---

## 5. 迁移步骤

按"小步可回滚"顺序推进，每步都跑一次 `npm run build` + 启动 dev 视觉巡检：

1. **新增 `src/config/astronomy.ts`**，仅作为数据源，不被任何文件 import → 编译通过，零行为变化。
2. **改写 `scale.ts`**：内部从 `astronomy.ts` 派生；对外导出常量名/类型不变；保留 `activeScaleType = "compare"`。视觉巡检：太阳/行星/轨道半径与 master 分支截图比对。~~偏差应 < 0.5%~~ **实测更正**：偏差仅来自半径定义"直径/2 → NASA 平均半径"，类地天体 ≤ 0.12%，但气态巨行星土星 3.27%、木星 2.10%（§8.1），画面上不可察觉。
3. **改写 `planets.ts`**：将周期常量改用 `astronomy.ts` 派生。
   ⚠️ **单位陷阱（初版遗漏）**：旧代码 `88.0 * 24 * 60 * 1000` 里的 `60 * 1000` 是**分钟**，即"1 天文小时 → 1 模拟分钟"；
   新代码 `hours * HOUR_MS(3.6e6)` 是"1 天文小时 → 1 真实小时"，**周期整整大 60 倍，运动慢 60 倍**。
   本文件保持真实毫秒语义不变（分层更干净），由 §3.4 的 `periodScale` 除以 60 补偿。
4. **`controls.ts` 命名化**：纯重命名，无行为变化。
5. **`PlanetParams` 类型收紧（可选）**：把 `orbitalPeriod / rotationPeriod / inclination / obliquity` 改为必填，去掉 `Planet.ts` 中的 `!` 非空断言。`Sun` 一项需要补齐零值。该步独立成 PR，便于回滚。
   - **配套清理**：同时把 `Planet.setPeriod()` 内部 `orbitalPeriod || this.orbitalPeriod` 与 `rotationPeriod || this.rotationPeriod` 中的 `||` 改为 `??`，让显式 `0` 能写入（当前 `||` 会把 `0` 当 falsy 回退）。这条本身不引入 bug 修复——`Sun.orbitalPeriod` 经 `Solar.ts:239` `0 * scale = 0` 后被 `||` 拦下回退到旧 0，最终仍是 0；但 `??` 让"显式暂停公转"语义可用，避免将来踩坑。

---

## 6. 风险与未决项

| 风险 | 评估 | 缓解 |
|---|---|---|
| ~~半径口径切换偏移 < 0.1%~~ **实测更正**：旧值是【赤道半径】，新值是【体积平均半径】。类地天体 < 0.2%，但气态巨行星扁率大：**土星 −3.3%、木星 −2.1%**、天王星 −0.7%、海王星 −0.5% | 低（画面上不可察觉，但确实非零） | 已在 `astronomy.ts` 注释中记录赤道半径原值，需严格复刻旧观感时可切回 |
| ~~`Moon.center` 是"地球初始位置"硬编码向量，地球公转后月亮轨道圆心不跟随~~ **该论断经实测推翻** | 已消除 | `CenterFn` 管线重构前即已接通，`planets.ts` 中的 `FIXME` 已删除并改为说明性注释，实测数据见 §10 |
| ~~**`sunRadiusVisualScale` 从 1/10 调到 1/30**~~ **最终落地为 1/20**：太阳渲染半径从 1092.5 缩到 546.2，画面有明显感观变化 | 已落地（视觉行为变化） | 先在 §9 解耦 `camera.ts`，使该系数不再牵动构图；四档实拍对比与选型理由见 §9.3 |
| ~~`Sun.rotationPeriod` / `Sun.obliquity` 改为真实值~~ **已按方案 A 落地**：两者显式取 `0`（= 不自转 / 不倾斜），与重构前完全等价 | 已消除 | `astronomy.Sun` 仍保留真实值 609.12 h / 7.25°，`planets.ts` 注释写明改回方案 C 的一行改法 |
| `axialObliquityDeg` 金星 177.4° / 天王星 97.8° / 冥王星 122.5° 表示逆行自转 | 已验证 `getNormalizedVectorFromObliquity` 对 > 90° 正常 | — |
| `Solar.ts:239` `orbitalPeriod! * scale` 对 `Sun` 之前会得到 `NaN`，被 `setPeriod` 中 `||` 兜底掩盖 | 已发现 | §3.3 `Sun` 显式 `orbitalPeriod: 0`，让"显式 0 = 不公转"成为真值，不再依赖兜底 |

---

## 7. 评审关注点与最终决策

> 本节原为待评审清单，现补记每项的落地结论。

| # | 评审点 | 结论 |
|---|---|---|
| 1 | `astronomy.ts` 字段命名；是否加 `eccentricity` / `densityKgM3` | 命名保持不变；扩展字段**未加**，等真有轨道偏心率或密度展示需求时再补 |
| 2 | `sunRadiusVisualScale` 取值（初版议题是 1/10 → 1/30） | **最终取 1/20**。前提是先在 §9 解耦 `camera.ts`，否则 1/30 会把 FOV 压到 5.5°。四档实拍见 §9.3 |
| 3 | `Sun` 的自转 / 倾斜（A 静止 / B 转不倾斜 / C 天文真实） | **取方案 A（完全静止）**，`rotationPeriod` 与 `obliquity` 显式为 `0`，与重构前完全等价。`astronomy.Sun` 仍保留真实值 609.12 h / 7.25°，`planets.ts` 注释写明了改回 B/C 的一行改法 |
| 4 | 步骤 5（`PlanetParams` 类型收紧）是否一并做 | **已做**。`orbitalPeriod` / `rotationPeriod` / `inclination` / `obliquity` 四项在 `types/planet.ts` 中已是必填，代码中不再有 `!` 非空断言；`Planet.setPeriod()` 的 `\|\|` 也已改为 `??` |
| 5 | 是否把 `createStars`、轨道环宽度等非天体几何参数搬进 config | **未做**。星空参数仍在 `scene/stars.ts` 内，轨道环宽度走 `scale.trackWidth`，维持现状 |

三选一方案的原始描述（供回溯）：

- **A. 完全静止**：两个字段都取 0。与重构前行为一致，最保守。**（已采纳）**
- **B. 转但不倾斜**：`rotationPeriod: 609.12 × HOUR_MS`，`obliquity: 0`。太阳绕 Y 轴自转，配合当前 `PERIOD_SCALE_SYNC = 1/6000` 实际约 6 分钟一圈。
- **C. 天文真实**：两个都取真实值。太阳绕 ≈ 7.25° 倾斜的轴自转，太阳贴图各向异性时能看到旋转。

---

## 8. 落地校验

本节记录的是**第一步（纯结构重构）**的校验结果，其定位是**零视觉行为变化**：真实数据与视觉策略解耦，渲染结果与重构前保持一致。

后续两个独立提交才引入了视觉变化，各自的数据见对应章节：

1. §9 相机解耦——机位与 FOV 不再由 `SunRadius` 反推，两个可观测量偏差 < 0.5%。
2. `sunRadiusVisualScale` 1/10 → 1/20（§9.3）——这是**有意的视觉调整**，太阳渲染半径从 1092.5 降到 546.2。

### 8.1 与重构前的数值一致性

用运行时探针直接 import `scale.ts` / `planets.ts` / `controls.ts`，与重构前 `src/config.ts` 的原始公式逐项比对（`compare` 策略 + `sync` 控制器）：

| 维度 | 最大偏差 | 说明 |
|---|---|---|
| 轨道半径（9 项） | **0.0014%** | AU 常量精度提升（149.6e6 → 149597870.7）|
| 类地天体半径 | **≤ 0.12%** | 赤道半径 → 体积平均半径 |
| 气态巨行星半径 | **土星 3.27%、木星 2.10%** | 同上，扁率放大了差异；画面上不可察觉 |
| 有效周期（20 项） | **0%**（地球 0.0137%） | 地球公转 365.2 → 365.25 天，属精度修正 |
| `CameraToCenterDistance` | **0.040%** | — |
| `CameraFov` | **0.123%**（61.373° → 61.449°） | — |

### 8.2 页面验证

`pnpm dev` + Playwright（1440×900，Chrome）：

- **同步卫星视角（默认）**：地球贴图、云层、轨道环、GUI 面板均正常，控制台 0 error / 0 warning。
- **轨道视角**：太阳居中、水金地火木土沿轨道环分布，构图与重构前一致。
- **运动校验**：间隔 20 秒两帧对比，水星位移约 60°、金星与火星有明显位移、木星缓慢移动——确认 60 倍减速已消除。

### 8.3 已知遗留项

1. ~~`camera.ts` 与 `SunRadius` 强耦合~~ **已在 §9 解决**。
2. ~~`Moon.center` 硬编码地球初始位置，地球公转后月球轨道圆心不跟随~~ **该结论有误，已实测推翻，见 §10**。
3. **气态巨行星半径口径**（§8.1）。若要严格复刻旧观感，`astronomy.ts` 注释中已备好赤道半径原值。

---

## 9. 相机解耦（后续任务，已落地）

### 9.1 问题

原公式把机位与视角**双双锁死在太阳半径上**：

```
d   = SunRadius·SunScale·EarthToSunDistance / (SunRadius·SunScale − EarthRadius·EarthScale)
fov = 2·atan(SunRadius·SunScale / d)
```

反解可知其构图意图是「让放大 `SunScale` 倍的太阳与放大 `EarthScale` 倍的地球在画面上张角相等」。规则本身合理，但分母是差值形式，对 `SunRadius` 病态敏感（§4.2 表格），导致"调太阳大小"实际上是在调整个构图。

### 9.2 新公式

改为由「要装下多大范围」正向推导，与 `SunRadius` 完全无关：

```ts
const cameraKnobs = {
  fovDeg: 60,             // 垂直视场角
  framedRadiusInAu: 0.82, // 焦平面垂直可见半径,以地球轨道半径(1 AU)为单位
};

const framedRadius = EarthToSunDistance * cameraKnobs.framedRadiusInAu;
const CameraToCenterDistance = framedRadius / Math.tan(deg2rad(cameraKnobs.fovDeg) / 2);
```

`framedRadiusInAu = 0.82` 是解耦前实际取景范围的还原值。构图一致性实测：

| 量 | 解耦后 | 解耦前 | 偏差 |
|---|---|---|---|
| 焦平面可见半径（决定"看得见多大范围"） | 3280.0 | 3273.8 | **0.19%** |
| 太阳占半屏高比例（决定"太阳在屏幕上多大"） | 0.3628 | 0.3646 | **0.50%** |
| 机位距离 | 5681.2 | 5516.6 | 2.98% |
| 垂直 FOV | 60.000° | 61.373° | 2.24% |

机位与 FOV 各变约 2~3%，但两者互相抵消，落到画面上的两个可观测量偏差都 < 0.5%，肉眼无差。

**连带清理**：`SunScale` / `EarthScale` 仅服务于旧公式，随之从 `ScaleConfig` 与三套策略中移除。

### 9.3 解耦后的 `sunRadiusVisualScale` 取值

现在该系数只影响太阳自身，机位与取景恒定，四档实拍（1440×900，轨道视角）：

| 取值 | 渲染太阳半径 | 太阳占半屏高 | 日地距离 / 太阳直径 | 视觉评价 |
|---|---|---|---|---|
| 1/10（解耦前沿用值） | 1092.5 | 0.363 | 1.83 | 太阳塞在地球轨道里，行星几乎被淹没 |
| 1/15 | 728.3 | 0.244 | 2.75 | 太阳仍是绝对主角，地球开始能看见 |
| **1/20（已选定）** | 546.2 | 0.183 | 3.66 | 主角感与行星可见性较平衡 |
| 1/30 | 364.2 | 0.122 | 5.49 | 轨道空间充分，太阳略偏小 |

选定 **1/20**：太阳仍明显是恒星主角，同时水星至火星均可辨认。改这一个数字不再有任何连带效应——取景、机位、FOV 全部由 `camera.ts` 独立控制。

真实比值 107.5 远大于任何一档，这是把所有行星塞进一屏的必然代价（§4.1）。

---

## 10. `Moon.center` FIXME 复核（结论：不成立）

本稿 §3.3 与 §6 断言"`Moon.center` 是地球初始位置硬编码，地球公转后月球轨道圆心不跟随"，并据此在 `planets.ts` 留了 FIXME。**该断言错误**，`planets.ts` 中的 FIXME 已删除并改写为说明性注释。

### 10.1 实际链路

`CenterFn` 管线本就完整，且重构前即已接通：

1. `types/planet.ts` 早已定义 `CenterFn = () => THREE.Vector3`，`PlanetParams.center` 类型为 `THREE.Vector3 | CenterFn`。
2. `Solar.createPlanets()` 构造 Moon 时覆盖了 config 里的静态值：
   ```ts
   const moon = new Moon(
     Object.assign({}, Config.planets.Moon, {
       center: earth.getPosition.bind(earth),
     }),
   );
   ```
   这段在重构前的 `src/js/solar.ts:102` 就存在，非本次引入。
3. `Planet.orbitalRun()` 每帧解引用：`const center = this.center instanceof THREE.Vector3 ? this.center : this.center();`，随后 `this.track.position.copy(center)` 让轨道环一并跟随。

config 层的静态 `EarthPosition` 只承担两个作用：在 `Planet` 构造函数中与 `initPosition` 相减算出公转半径；以及作为永远会被覆盖的兜底值。config 是纯数据模块，拿不到 `Earth` 实例，只能如此。

### 10.2 运行时实测

在地球公转约 139° 后采样（dev 环境，自由视角）：

| 字段 | 实测值 | 判定 |
|---|---|---|
| `moon.center` 类型 | function | `CenterFn` 生效 |
| `earth.mesh.position` | (-2615.5, 0.0, 3026.5) | 已远离初始位置 (0, 0, 4000.06) |
| `moon.mesh.position` | (-2735.2, -10.7, 2742.5) | — |
| **月地实测距离** | **308.35** | 与 `moon.distance` 完全相等 → 绕当前地球位置公转 |
| 月球到旧硬编码圆心的距离 | 3010.46 | 远大于公转半径 → 未绕旧点公转 |
| `moon.track.position` | (-2615.5, 0.0, 3026.5) | 与地球位置一致 → 轨道环同步跟随 |

结论：无需修复。
