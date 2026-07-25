// 三套缩放策略(real / compare / test)与最终选用的具体数值。
//
// - real:接近现实比例(太阳系太空旷,绝大多数行星看不到细节)
// - compare:以地球为单位放大行星比例 + 压缩星际距离,便于直观对比
// - test:写死的小数测试值
//
// 真实天文数据从 astronomy.ts 派生；本文件只负责"视觉缩放策略"。
// 切换 `activeScaleType` 即可换缩放策略;下游(planets.ts / camera.ts)只关心导出的常量。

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
   *
   *  自 camera.ts 与 SunRadius 解耦后，本系数只影响太阳自身大小，可安全独立调节，
   *  数值越小太阳越小、轨道越显空旷。参考档位（日地距离 / 太阳直径）：
   *  1/10 → 1.83（太阳塞在地球轨道里）、1/15 → 2.75、1/20 → 3.66（当前）、1/30 → 5.49。
   *  初始取景由 camera.ts 的 framedRadiusInAu 单独控制，改本系数不会影响构图。 */
  sunRadiusVisualScale: 1 / 20,

  /** 月地距离的额外视觉系数。真实月地距离 ≈ 0.00257 AU，按 1.0 渲染月亮会贴在地球上。
   *  当前取 30，即把月地距离放大 30 倍呈现。 */
  moonDistanceVisualScale: 30,
} as const;

// ───── real 策略的视觉旋钮 ─────────────────────────────────
// real：真实公里 / 100，所有半径与距离同比例缩小
const REAL_ZOOM = 1 / 100;

// ───── 派生工具 ────────────────────────────────────────────

const earthRadiusKm = astronomy.Earth.radiusKm;

const compareRadiusOf = (name: AstroBodyName) =>
  (astronomy[name].radiusKm / earthRadiusKm) * compareKnobs.earthRadiusUnit;

const compareDistanceOf = (name: AstroBodyName) =>
  (astronomy[name].semiMajorAxisKm / AU_KM) * compareKnobs.auUnit;

const realRadiusOf = (name: AstroBodyName) => astronomy[name].radiusKm * REAL_ZOOM;

const realDistanceOf = (name: AstroBodyName) => astronomy[name].semiMajorAxisKm * REAL_ZOOM;

export interface ScaleConfig {
  trackWidth: number;
  perspectiveCameraParamsFar: number;
  SunRadius: number;
  MercuryRadius: number;
  VenusRadius: number;
  EarthRadius: number;
  MoonRadius: number;
  MarsRadius: number;
  JupiterRadius: number;
  SaturnRadius: number;
  UranusRadius: number;
  NeptuneRadius: number;
  PlutoRadius: number;
  MercuryToSunDistance: number;
  VenusToSunDistance: number;
  EarthToSunDistance: number;
  MoonToEarthDistance: number;
  MarsToSunDistance: number;
  JupiterToSunDistance: number;
  SaturnToSunDistance: number;
  UranusToSunDistance: number;
  NeptuneToSunDistance: number;
  PlutoToSunDistance: number;
}

const realConfig = {
  trackWidth: 10,
  perspectiveCameraParamsFar: 1e9,
  SunRadius: realRadiusOf("Sun"),
  MercuryRadius: realRadiusOf("Mercury"),
  VenusRadius: realRadiusOf("Venus"),
  EarthRadius: realRadiusOf("Earth"),
  MoonRadius: realRadiusOf("Moon"),
  MarsRadius: realRadiusOf("Mars"),
  JupiterRadius: realRadiusOf("Jupiter"),
  SaturnRadius: realRadiusOf("Saturn"),
  UranusRadius: realRadiusOf("Uranus"),
  NeptuneRadius: realRadiusOf("Neptune"),
  PlutoRadius: realRadiusOf("Pluto"),
  MercuryToSunDistance: realDistanceOf("Mercury"),
  VenusToSunDistance: realDistanceOf("Venus"),
  EarthToSunDistance: realDistanceOf("Earth"),
  MoonToEarthDistance: astronomy.Moon.semiMajorAxisKm * REAL_ZOOM,
  MarsToSunDistance: realDistanceOf("Mars"),
  JupiterToSunDistance: realDistanceOf("Jupiter"),
  SaturnToSunDistance: realDistanceOf("Saturn"),
  UranusToSunDistance: realDistanceOf("Uranus"),
  NeptuneToSunDistance: realDistanceOf("Neptune"),
  PlutoToSunDistance: realDistanceOf("Pluto"),
} satisfies ScaleConfig;

const compareConfig = {
  trackWidth: 1,
  perspectiveCameraParamsFar: 3e8,

  SunRadius: compareRadiusOf("Sun") * compareKnobs.sunRadiusVisualScale,
  MercuryRadius: compareRadiusOf("Mercury"),
  VenusRadius: compareRadiusOf("Venus"),
  EarthRadius: compareRadiusOf("Earth"),
  MoonRadius: compareRadiusOf("Moon"),
  MarsRadius: compareRadiusOf("Mars"),
  JupiterRadius: compareRadiusOf("Jupiter"),
  SaturnRadius: compareRadiusOf("Saturn"),
  UranusRadius: compareRadiusOf("Uranus"),
  NeptuneRadius: compareRadiusOf("Neptune"),
  PlutoRadius: compareRadiusOf("Pluto"),

  MercuryToSunDistance: compareDistanceOf("Mercury"),
  VenusToSunDistance: compareDistanceOf("Venus"),
  EarthToSunDistance: compareDistanceOf("Earth"),
  MoonToEarthDistance:
    (astronomy.Moon.semiMajorAxisKm / AU_KM) *
    compareKnobs.auUnit *
    compareKnobs.moonDistanceVisualScale,
  MarsToSunDistance: compareDistanceOf("Mars"),
  JupiterToSunDistance: compareDistanceOf("Jupiter"),
  SaturnToSunDistance: compareDistanceOf("Saturn"),
  UranusToSunDistance: compareDistanceOf("Uranus"),
  NeptuneToSunDistance: compareDistanceOf("Neptune"),
  PlutoToSunDistance: compareDistanceOf("Pluto"),
} satisfies ScaleConfig;

const testConfig = {
  trackWidth: 100,
  perspectiveCameraParamsFar: 3e8,
  SunRadius: 15000,
  MercuryRadius: 380,
  VenusRadius: 950,
  EarthRadius: 1000,
  MoonRadius: 200,
  MarsRadius: 500,
  JupiterRadius: 11210,
  SaturnRadius: 9450,
  UranusRadius: 4007,
  NeptuneRadius: 3883,
  PlutoRadius: 186,
  MercuryToSunDistance: 19333.33,
  VenusToSunDistance: 36163.1,
  EarthToSunDistance: 50000,
  MoonToEarthDistance: 3000,
  MarsToSunDistance: 76000,
  JupiterToSunDistance: 260227.3,
  SaturnToSunDistance: 482453.2,
  UranusToSunDistance: 960060.2,
  NeptuneToSunDistance: 1502373.0,
  PlutoToSunDistance: 1974064.2,
} satisfies ScaleConfig;

const scales: Record<ScaleType, ScaleConfig> = {
  real: realConfig,
  compare: compareConfig,
  test: testConfig,
};

// 当前选用的缩放策略,改这里即切换星球比例方案
export const activeScaleType: ScaleType = "compare";
export const scale: ScaleConfig = scales[activeScaleType];
