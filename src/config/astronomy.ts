// 真实天文数据（NASA Planetary Fact Sheet, 2023）— 事实层，不参与缩放
// 长度 km，时间 小时，角度 度（°）
//
// radiusKm:              体积平均半径（NASA "Volumetric mean radius"）。
//   注意：重构前用的是【赤道半径】（赤道直径 / 2）。类地天体两者差异 < 0.2%，
//   但气态巨行星扁率大，渲染半径会比重构前小：木星 −2.1%、土星 −3.3%、天王星 −0.7%、海王星 −0.5%。
//   球体网格用平均半径更合理，故保留；若要严格复刻旧观感，改用赤道半径即可
//   （木星 71492、土星 60268、天王星 25559、海王星 24764）。
// orbitalInclinationDeg: 轨道平面相对【黄道】（地球公转平面）的倾角；地球定义为 0。
// axialObliquityDeg:     自转轴相对【自身轨道平面】的倾角；> 90° 表示逆行自转。
// rotationPeriodHours:   恒星日；负值 = 逆行（金星、天王星、冥王星）。
// 太阳 rotationPeriodHours 采用 Carrington 周期（≈ 25.38 d，赤道附近）。

export interface AstronomicalBody {
  radiusKm: number; // 平均半径
  semiMajorAxisKm: number; // 公转半长轴；中心天体为 0
  orbitalPeriodHours: number; // 公转周期；中心天体为 0
  rotationPeriodHours: number; // 自转周期（恒星日），负值=逆行
  orbitalInclinationDeg: number; // 轨道相对黄道倾角
  axialObliquityDeg: number; // 自转轴相对轨道面倾角
}

export const AU_KM = 149_597_870.7;

export const astronomy = {
  Sun: {
    radiusKm: 696_000,
    semiMajorAxisKm: 0,
    orbitalPeriodHours: 0,
    rotationPeriodHours: 609.12,
    orbitalInclinationDeg: 0,
    axialObliquityDeg: 7.25,
  },
  Mercury: {
    radiusKm: 2_439.7,
    semiMajorAxisKm: 57.9e6,
    orbitalPeriodHours: 88.0 * 24,
    rotationPeriodHours: 1407.6,
    orbitalInclinationDeg: 7.0,
    axialObliquityDeg: 0.034,
  },
  Venus: {
    radiusKm: 6_051.8,
    semiMajorAxisKm: 108.2e6,
    orbitalPeriodHours: 224.7 * 24,
    rotationPeriodHours: -5832.5,
    orbitalInclinationDeg: 3.4,
    axialObliquityDeg: 177.4,
  },
  Earth: {
    radiusKm: 6_371.0,
    semiMajorAxisKm: 149.6e6,
    orbitalPeriodHours: 365.25 * 24,
    rotationPeriodHours: 23.9,
    orbitalInclinationDeg: 0.0,
    axialObliquityDeg: 23.4,
  },
  Moon: {
    radiusKm: 1_737.4,
    semiMajorAxisKm: 384_400,
    orbitalPeriodHours: 27.32 * 24,
    rotationPeriodHours: 655.7,
    orbitalInclinationDeg: 5.1,
    axialObliquityDeg: 6.7,
  },
  Mars: {
    radiusKm: 3_389.5,
    semiMajorAxisKm: 227.9e6,
    orbitalPeriodHours: 687.0 * 24,
    rotationPeriodHours: 24.6,
    orbitalInclinationDeg: 1.85,
    axialObliquityDeg: 25.2,
  },
  Jupiter: {
    radiusKm: 69_911,
    semiMajorAxisKm: 778.6e6,
    orbitalPeriodHours: 4331 * 24,
    rotationPeriodHours: 9.9,
    orbitalInclinationDeg: 1.3,
    axialObliquityDeg: 3.1,
  },
  Saturn: {
    radiusKm: 58_232,
    semiMajorAxisKm: 1433.5e6,
    orbitalPeriodHours: 10747 * 24,
    rotationPeriodHours: 10.7,
    orbitalInclinationDeg: 2.5,
    axialObliquityDeg: 26.7,
  },
  Uranus: {
    radiusKm: 25_362,
    semiMajorAxisKm: 2872.5e6,
    orbitalPeriodHours: 30589 * 24,
    rotationPeriodHours: -17.2,
    orbitalInclinationDeg: 0.77,
    axialObliquityDeg: 97.8,
  },
  Neptune: {
    radiusKm: 24_622,
    semiMajorAxisKm: 4495.1e6,
    orbitalPeriodHours: 59800 * 24,
    rotationPeriodHours: 16.1,
    orbitalInclinationDeg: 1.77,
    axialObliquityDeg: 28.3,
  },
  Pluto: {
    radiusKm: 1_188.3,
    semiMajorAxisKm: 5906.4e6,
    orbitalPeriodHours: 90560 * 24,
    rotationPeriodHours: -153.3,
    orbitalInclinationDeg: 17.16,
    axialObliquityDeg: 122.5,
  },
} as const satisfies Record<string, AstronomicalBody>;

export type AstroBodyName = keyof typeof astronomy;
