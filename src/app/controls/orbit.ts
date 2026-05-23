import type * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// 创建 OrbitControls 并把 target 对准 lookAtPosition
export const createOrbitControls = (
  camera: THREE.Camera,
  domElement: HTMLElement,
  lookAtPosition: THREE.Vector3,
): OrbitControls => {
  const controls = new OrbitControls(camera, domElement);
  controls.target.copy(lookAtPosition);
  controls.update();
  return controls;
};
