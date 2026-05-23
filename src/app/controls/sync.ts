import type * as THREE from "three";
import type Earth from "@/planets/Earth";

// 地球同步卫星视角:把相机贴到 earth 的同步卫星位置,持续看向 earth
export const updateSynchronousMoonOfEarth = (
  camera: THREE.PerspectiveCamera,
  earth: Earth,
  syncMoonVector: THREE.Vector3,
  earthRadius: number,
): void => {
  const earthPosition = earth.getPosition();
  const synchronousMoonPosition = earth.getSynchronousMoonPosition(
    syncMoonVector.clone(),
    earthRadius * 3,
  );
  camera.position.copy(synchronousMoonPosition);
  camera.lookAt(earthPosition);
  camera.updateProjectionMatrix();
};
