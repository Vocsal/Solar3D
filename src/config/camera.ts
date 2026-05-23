import * as THREE from "three";
import { calculatePerspectiveCameraFov } from "@/utils/math";
import { scale } from "./scale";

const {
  SunRadius,
  EarthRadius,
  SunScale,
  EarthScale,
  EarthToSunDistance,
  perspectiveCameraParamsFar,
} = scale;

// 需要保持 EarthScale / SunScale < SunRadius / EarthRadius
// 这样 CameraToCenterDistance 和 CameraFov 才能为正值,才能正常看得见
const CameraToCenterDistance =
  (SunRadius * SunScale * EarthToSunDistance) / (SunRadius * SunScale - EarthRadius * EarthScale);
const CameraFov = calculatePerspectiveCameraFov(SunRadius, CameraToCenterDistance, SunScale);

const CameraNormalizeVector = new THREE.Vector3(0, 920, 5439).normalize();

export const perspectiveCameraParams = {
  fov: CameraFov,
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
