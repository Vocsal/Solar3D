// three-base 聚合导出。Base 作为核心场景基类供业务继承,其余能力作为独立函数模块,
// 业务侧按需 import,未引用的能力天然不会进入产物(tree-shaking)。
export { default as Base, type RendererParams } from "./Base";
export { default } from "./Base";

export {
  createRaycaster,
  getNormalizedMousePos,
  trackMousePos,
  setMousePos,
  getInterSects,
  onChooseIntersect,
  trackMouseSpeed,
} from "./interactions";

export { loadGLTFModel, loadFBXModel, loadFont, loadColorTexture } from "./loaders";
export { createAudioSource, loadAudio } from "./audio";
export { createText } from "./text";
export { enableShadow, usePCFSoftShadowMap, useVSMShadowMap } from "./shadow";
export { getBaryCoord } from "./geometry-utils";
export {
  createBloomComposer,
  type BloomOptions,
  EffectComposer,
  UnrealBloomPass,
} from "./postprocessing";
