import type * as THREE from "three";
import type Planet from "@/planets/Planet";

// 同步卫星视角:把相机贴到 target 的同步卫星位置,持续看向 target。
// target 接受任意 Planet 子类(主页用 Earth,planet example 用任意行星)。
export const updateSynchronousMoon = (
  camera: THREE.PerspectiveCamera,
  target: Planet,
  syncMoonVector: THREE.Vector3,
  targetRadius: number,
): void => {
  const targetPosition = target.getPosition();
  const synchronousMoonPosition = target.getSynchronousMoonPosition(
    syncMoonVector.clone(),
    targetRadius * 3,
  );
  camera.position.copy(synchronousMoonPosition);
  camera.lookAt(targetPosition);
  camera.updateProjectionMatrix();
};
