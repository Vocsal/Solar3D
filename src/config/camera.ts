import * as THREE from "three";
import { deg2rad } from "@/utils/math";
import { scale } from "./scale";

const { EarthToSunDistance, perspectiveCameraParamsFar } = scale;

// ───── 初始构图旋钮 ────────────────────────────────────────────
// 构图与 SunRadius 完全解耦：调 scale.ts 的 sunRadiusVisualScale 只改太阳本身的大小,
// 不再牵动机位与视角。
//
// 解耦前的公式是
//   d   = SunRadius·SunScale·EarthToSunDistance / (SunRadius·SunScale − EarthRadius·EarthScale)
//   fov = 2·atan(SunRadius·SunScale / d)
// 其构图意图是"让放大后的太阳与放大后的地球在画面上张角相等",但代价是 d 与 fov 都被
// 太阳半径锁死,且分母为差值形式:sunRadiusVisualScale 取到 1/36.4 时分母归零、机位发散,
// 取 1/30 时 fov 已塌到 5.5°。现改为由"要装下多大范围"正向推导。

const cameraKnobs = {
  /** 垂直视场角(度)。three.js PerspectiveCamera 的 fov 即垂直张角。 */
  fovDeg: 60,

  /** 初始画面在过原点的焦平面上,垂直方向需要装下的半径,以地球轨道半径(1 AU)为单位。
   *  0.82 ≈ 解耦前的取景范围(地球轨道上下略微出画)。调大 = 看得更广、星体更小。 */
  framedRadiusInAu: 0.82,
} as const;

/** 焦平面(过太阳、垂直于视线)上垂直方向的可见半径,three.js 单位 */
const framedRadius = EarthToSunDistance * cameraKnobs.framedRadiusInAu;

// 由「装下多大范围」+「多大视角」反推机位距离,不再由太阳半径反推
const CameraToCenterDistance = framedRadius / Math.tan(deg2rad(cameraKnobs.fovDeg) / 2);

const CameraNormalizeVector = new THREE.Vector3(0, 920, 5439).normalize();

export const perspectiveCameraParams = {
  fov: cameraKnobs.fovDeg,
  near: 1,
  far: perspectiveCameraParamsFar,
};

export const cameraPosition = new THREE.Vector3(
  CameraToCenterDistance * CameraNormalizeVector.x,
  CameraToCenterDistance * CameraNormalizeVector.y,
  CameraToCenterDistance * CameraNormalizeVector.z,
);

export const lookAtPosition = new THREE.Vector3(0, 0, 0);

// 中国上空地球同步卫星方向(归一化向量)
export const ChinaSynchronousMoonVector = new THREE.Vector3(
  0.2931436949654428,
  1.6525710207101858,
  -2.4865791351997784,
).normalize();
