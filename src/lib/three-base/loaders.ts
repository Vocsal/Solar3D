import type * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { FontLoader, type Font } from "three/addons/loaders/FontLoader.js";

export const loadGLTFModel = (url: string): Promise<THREE.Object3D> => {
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(String(err))),
    );
  });
};

export const loadFBXModel = (url: string): Promise<THREE.Object3D> => {
  const loader = new FBXLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (obj) => resolve(obj),
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(String(err))),
    );
  });
};

export const loadFont = (url: string): Promise<Font> => {
  const loader = new FontLoader();
  return new Promise((resolve) => {
    loader.load(url, (font) => resolve(font));
  });
};
