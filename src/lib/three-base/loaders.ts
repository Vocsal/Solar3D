import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { FontLoader, type Font } from "three/addons/loaders/FontLoader.js";

// 颜色贴图(map / emissiveMap / clouds 的 RGB 部分)在 r155+ ColorManagement
// 开启后必须显式标注 colorSpace=SRGB,否则会被当作 linear 数据,叠加 OutputPass
// 的 linear→sRGB 编码后整体偏亮泛白。
// 数据贴图(normal / bump / specular / displacement / roughness / metalness)
// 不属于颜色,保持默认 LinearSRGB,继续用裸 textureLoader.load(...)。
export const loadColorTexture = (
  loader: THREE.TextureLoader,
  url: string,
): THREE.Texture => {
  const texture = loader.load(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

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
