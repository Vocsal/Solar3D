import * as THREE from "three";

export const enableShadow = (renderer: THREE.WebGLRenderer): void => {
  renderer.shadowMap.enabled = true;
};

export const usePCFSoftShadowMap = (renderer: THREE.WebGLRenderer): void => {
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
};

export const useVSMShadowMap = (renderer: THREE.WebGLRenderer): void => {
  renderer.shadowMap.type = THREE.VSMShadowMap;
};
