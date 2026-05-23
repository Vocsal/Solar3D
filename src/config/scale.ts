// 三套缩放策略(real / compare / test)与最终选用的具体数值。
//
// - real:接近现实比例(太阳系太空旷,绝大多数行星看不到细节)
// - compare:以地球为单位放大行星比例 + 压缩星际距离,便于直观对比
// - test:写死的小数测试值
//
// 切换 `type` 即可换缩放策略;下游(planets.ts / camera.ts)只关心导出的常量。

export type ScaleType = "real" | "compare" | "test";

const RealSunRadius = 1392000 / 2;
const RealMercuryRadius = 4879 / 2;
const RealVenusRadius = 12104 / 2;
const RealEarthRadius = 12756 / 2;
const RealMoonRadius = 3475 / 2;
const RealMarsRadius = 6792 / 2;
const RealJupiterRadius = 142984 / 2;
const RealSaturnRadius = 120536 / 2;
const RealUranusRadius = 51118 / 2;
const RealNeptuneRadius = 49528 / 2;
const RealPlutoRadius = 2370 / 2;
const RealMercuryToSunDistance = 57.9e6;
const RealVenusToSunDistance = 108.2e6;
const RealEarthToSunDistance = 149.6e6;
const RealMoonToEarthDistance = 384403;
const RealMarsToSunDistance = 227.9e6;
const RealJupiterToSunDistance = 778.6e6;
const RealSaturnToSunDistance = 1433.5e6;
const RealUranusToSunDistance = 2872.5e6;
const RealNeptuneToSunDistance = 4495.1e6;
const RealPlutoToSunDistance = 5906.4e6;

const zoom = (n: number): number => n / 1e2;

const compareRadiusScale = 100;
const compareDistanceScale = 4000;
const compareSunRadiusScale = 1 / 10;
const compareMoonToEarthDistanceScale = 30;

export interface ScaleConfig {
  trackWidth: number;
  SunScale: number;
  EarthScale: number;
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

const scales: Record<ScaleType, ScaleConfig> = {
  real: {
    trackWidth: 10,
    SunScale: 12,
    EarthScale: 36,
    perspectiveCameraParamsFar: zoom(1e11),
    SunRadius: zoom(RealSunRadius),
    MercuryRadius: zoom(RealMercuryRadius),
    VenusRadius: zoom(RealVenusRadius),
    EarthRadius: zoom(RealEarthRadius),
    MoonRadius: zoom(RealMoonRadius),
    MarsRadius: zoom(RealMarsRadius),
    JupiterRadius: zoom(RealJupiterRadius),
    SaturnRadius: zoom(RealSaturnRadius),
    UranusRadius: zoom(RealUranusRadius),
    NeptuneRadius: zoom(RealNeptuneRadius),
    PlutoRadius: zoom(RealPlutoRadius),
    MercuryToSunDistance: zoom(RealMercuryToSunDistance),
    VenusToSunDistance: zoom(RealVenusToSunDistance),
    EarthToSunDistance: zoom(RealEarthToSunDistance),
    MoonToEarthDistance: zoom(RealMoonToEarthDistance),
    MarsToSunDistance: zoom(RealMarsToSunDistance),
    JupiterToSunDistance: zoom(RealJupiterToSunDistance),
    SaturnToSunDistance: zoom(RealSaturnToSunDistance),
    UranusToSunDistance: zoom(RealUranusToSunDistance),
    NeptuneToSunDistance: zoom(RealNeptuneToSunDistance),
    PlutoToSunDistance: zoom(RealPlutoToSunDistance),
  },
  compare: {
    trackWidth: 1,
    SunScale: 3,
    EarthScale: 9,
    perspectiveCameraParamsFar: 3e8,
    SunRadius: (RealSunRadius / RealEarthRadius) * compareRadiusScale * compareSunRadiusScale,
    MercuryRadius: (RealMercuryRadius / RealEarthRadius) * compareRadiusScale,
    VenusRadius: (RealVenusRadius / RealEarthRadius) * compareRadiusScale,
    EarthRadius: (RealEarthRadius / RealEarthRadius) * compareRadiusScale,
    MoonRadius: (RealMoonRadius / RealEarthRadius) * compareRadiusScale,
    MarsRadius: (RealMarsRadius / RealEarthRadius) * compareRadiusScale,
    JupiterRadius: (RealJupiterRadius / RealEarthRadius) * compareRadiusScale,
    SaturnRadius: (RealSaturnRadius / RealEarthRadius) * compareRadiusScale,
    UranusRadius: (RealUranusRadius / RealEarthRadius) * compareRadiusScale,
    NeptuneRadius: (RealNeptuneRadius / RealEarthRadius) * compareRadiusScale,
    PlutoRadius: (RealPlutoRadius / RealEarthRadius) * compareRadiusScale,
    MercuryToSunDistance:
      (RealMercuryToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    VenusToSunDistance:
      (RealVenusToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    EarthToSunDistance:
      (RealEarthToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    MoonToEarthDistance:
      (RealMoonToEarthDistance / RealEarthToSunDistance) *
      compareDistanceScale *
      compareMoonToEarthDistanceScale,
    MarsToSunDistance:
      (RealMarsToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    JupiterToSunDistance:
      (RealJupiterToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    SaturnToSunDistance:
      (RealSaturnToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    UranusToSunDistance:
      (RealUranusToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    NeptuneToSunDistance:
      (RealNeptuneToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
    PlutoToSunDistance:
      (RealPlutoToSunDistance / RealEarthToSunDistance) * compareDistanceScale,
  },
  test: {
    trackWidth: 100,
    SunScale: 3,
    EarthScale: 6,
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
  },
};

// 当前选用的缩放策略,改这里即切换星球比例方案
export const activeScaleType: ScaleType = "compare";
export const scale: ScaleConfig = scales[activeScaleType];
