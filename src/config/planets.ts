import * as THREE from "three";
import type { PlanetName, PlanetParams } from "@/types/planet";
import { astronomy, type AstroBodyName } from "./astronomy";
import { scale } from "./scale";

// 周期：小时 → 真实毫秒。时间压缩由下游 controls.ts 的 periodScale 单独负责，
// 本文件不做任何时间缩放，保证"真实数据层"语义纯净。
const HOUR_MS = 60 * 60 * 1000;
const period = (name: AstroBodyName, key: "orbitalPeriodHours" | "rotationPeriodHours") =>
  astronomy[name][key] * HOUR_MS;

const SunPosition = new THREE.Vector3(0, 0, 0);
const EarthPosition = new THREE.Vector3(0, 0, scale.EarthToSunDistance);

export const EarthToSunDistance = scale.EarthToSunDistance;

function build(
  name: AstroBodyName,
  radius: number,
  distance: number,
  center: THREE.Vector3,
): PlanetParams {
  return {
    radius,
    center,
    initPosition: new THREE.Vector3(center.x, center.y, center.z + distance),
    orbitalPeriod: period(name, "orbitalPeriodHours"),
    rotationPeriod: period(name, "rotationPeriodHours"),
    inclination: astronomy[name].orbitalInclinationDeg,
    obliquity: astronomy[name].axialObliquityDeg,
    trackWidth: scale.trackWidth,
  };
}

export const planets: Record<PlanetName, PlanetParams> = {
  // Sun 全部显式取 0：0 表示"不公转 / 不自转 / 不倾斜"，与 Planet.orbitalRun() /
  // rotationRun() 中的 `=== 0` 短路一致，行为与重构前保持完全等价。
  // astronomy.Sun 已备好真实自转周期(609.12 h)与转轴倾角(7.25°)，若要让太阳转起来，
  // 把下面两个 0 换成 period("Sun", "rotationPeriodHours") / astronomy.Sun.axialObliquityDeg 即可。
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
  Venus: build("Venus", scale.VenusRadius, scale.VenusToSunDistance, SunPosition),
  Earth: build("Earth", scale.EarthRadius, scale.EarthToSunDistance, SunPosition),
  Moon: {
    // 这里的 center 是【地球初始位置】的静态兜底值，只用于在构造时算出公转半径
    // （initPosition 与 center 的距离）。运行时 Solar.createPlanets() 会用
    // `earth.getPosition.bind(earth)` 覆盖为 CenterFn，Planet.orbitalRun() 每帧调用它，
    // 因此月球轨道圆心与轨道环都会跟随地球公转。config 层拿不到 Earth 实例，故只能留兜底值。
    ...build("Moon", scale.MoonRadius, scale.MoonToEarthDistance, EarthPosition),
    center: EarthPosition,
  },
  Mars: build("Mars", scale.MarsRadius, scale.MarsToSunDistance, SunPosition),
  Jupiter: build("Jupiter", scale.JupiterRadius, scale.JupiterToSunDistance, SunPosition),
  Saturn: build("Saturn", scale.SaturnRadius, scale.SaturnToSunDistance, SunPosition),
  Uranus: build("Uranus", scale.UranusRadius, scale.UranusToSunDistance, SunPosition),
  Neptune: build("Neptune", scale.NeptuneRadius, scale.NeptuneToSunDistance, SunPosition),
  Pluto: build("Pluto", scale.PlutoRadius, scale.PlutoToSunDistance, SunPosition),
};
