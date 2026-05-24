import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export interface BloomOptions {
  strength?: number;
  radius?: number;
  threshold?: number;
}

// 通用 Bloom Composer 工厂。OutputPass 会把渲染结果转为 SRGBColorSpace,
// 调用方需保证 renderer.outputColorSpace 同为 SRGBColorSpace,否则色彩会偏。
export function createBloomComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  options: BloomOptions = {},
): EffectComposer {
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    size,
    options.strength ?? 0.3,
    options.radius ?? 0.4,
    options.threshold ?? 0.85,
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  return composer;
}

export { EffectComposer, UnrealBloomPass };
