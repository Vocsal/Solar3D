import * as THREE from "three";

// 太阳系光照:环境光 + 以 sunMesh 为光源的 PointLight。
//
// r155+ 物理正确光照修正了一个长期 bug:Ambient/Point intensity 不再隐式除以 π。
// 要还原 r128 视觉,intensity 乘 π;PointLight 的 decay=0 抵消距离衰减。
export const createSolarLights = (
  scene: THREE.Scene,
  sunMesh: THREE.Object3D | undefined,
): void => {
  const ambient = new THREE.AmbientLight(0xffffff, 0.15 * Math.PI);
  scene.add(ambient);

  const point = new THREE.PointLight(0xffffff, 1 * Math.PI, 0, 0);
  if (sunMesh) {
    point.add(sunMesh);
  }
  scene.add(point);
};
