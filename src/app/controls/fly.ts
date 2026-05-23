import type * as THREE from "three";
import { FlyControls } from "three/addons/controls/FlyControls.js";
import Controller from "@/app/Controller";

// 创建 FlyControls;参数与原 Solar.createFlyControls 一致
export const createFlyControls = (
  camera: THREE.Camera,
  domElement: HTMLElement,
): FlyControls => {
  const controls = new FlyControls(camera, domElement);
  controls.rollSpeed = 0.0002;
  controls.movementSpeed = 10;
  controls.update(Controller.timeInterval);
  return controls;
};
