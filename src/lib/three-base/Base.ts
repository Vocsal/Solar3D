/**
 * Three.js 场景基类。
 * 提供:场景/相机/渲染器/loop/resize/基础 mesh 与 light/OrbitControls。
 * 非必需能力(loaders/audio/text/shadow/geometry-utils/interactions)拆到同目录其他模块,
 * 业务侧按需 import,本项目通过 `@/lib/three-base` 聚合入口使用。
 */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import Stats from "three/addons/libs/stats.module.js";
import { rad2deg } from "@/utils/math";
import type { MeshObject } from "@/types/mesh";

// r152+ 默认开启 ColorManagement,会把材质 color/无 colorSpace 标注的贴图
// 自动按 SRGB→Linear 转换,导致与 r128 基线相比画面整体偏暗。本项目所有贴图
// 在 r128 时代按"线性数据"使用,这里关闭以完整还原原视觉。
THREE.ColorManagement.enabled = false;

// 计算 dom 元素的宽高比例
const calcAspect = (el: HTMLElement) => el.clientWidth / el.clientHeight;

export interface RendererParams {
  outputColorSpace: THREE.ColorSpace;
  config: THREE.WebGLRendererParameters;
}

export interface PerspectiveCameraParams {
  fov: number;
  near: number;
  far: number;
}

// 正交相机参数:zoom/near/far 在 update 阶段总会存在,
// left/right/top/bottom 由 updateOrthographicCameraParams 计算后填入
export interface OrthographicCameraParams {
  zoom: number;
  near: number;
  far: number;
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
}

export default class Base {
  debug: boolean;
  container: HTMLElement | null;
  scene!: THREE.Scene;
  camera!: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  perspectiveCameraParams!: PerspectiveCameraParams;
  orthographicCameraParams!: OrthographicCameraParams;
  cameraPosition!: THREE.Vector3;
  lookAtPosition!: THREE.Vector3;
  rendererParams!: RendererParams;
  renderer!: THREE.WebGLRenderer;
  controls: OrbitControls | undefined;
  stats!: Stats;
  // 可选的后处理 composer。子类在 init() 末尾按需赋值后,setLoop 会优先走 composer。
  composer?: { render: () => void; setSize: (w: number, h: number) => void };

  constructor(sel: string, debug = false) {
    this.debug = debug;
    this.container = document.querySelector(sel);
    this.perspectiveCameraParams = {
      fov: 75,
      near: 0.1,
      far: 100,
    };
    this.orthographicCameraParams = {
      zoom: 2,
      near: -100,
      far: 1000,
    };
    this.cameraPosition = new THREE.Vector3(0, 3, 10);
    this.lookAtPosition = new THREE.Vector3(0, 0, 0);
    this.rendererParams = {
      // r152+ 默认 SRGBColorSpace。本项目自 P1-B 起切到 SRGB 以与 UnrealBloom
      // 的 OutputPass 协同(OutputPass 内部强制输出 SRGB)。视觉基线随之刷新。
      outputColorSpace: THREE.SRGBColorSpace,
      config: {
        alpha: true,
        antialias: true,
      },
    };
  }

  init() {
    this.createScene();
    this.createPerspectiveCamera();
    this.createRenderer();
    this.createMesh({});
    this.createLight();
    this.createOrbitControls();
    this.addListeners();
    this.setLoop();
  }

  createScene() {
    const scene = new THREE.Scene();
    if (this.debug) {
      scene.add(new THREE.AxesHelper());
      const stats = new Stats();
      this.container!.appendChild(stats.dom);
      this.stats = stats;
    }
    this.scene = scene;
  }

  createPerspectiveCamera() {
    const { perspectiveCameraParams, cameraPosition, lookAtPosition } = this;
    const { fov, near, far } = perspectiveCameraParams;
    const aspect = calcAspect(this.container!);
    const camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
    camera.position.copy(cameraPosition);
    camera.lookAt(lookAtPosition);
    this.camera = camera;
  }

  createOrthographicCamera() {
    const { orthographicCameraParams, cameraPosition, lookAtPosition } = this;
    const { left, right, top, bottom, near, far } = orthographicCameraParams;
    const camera = new THREE.OrthographicCamera(left, right, top, bottom, near, far);
    camera.position.copy(cameraPosition);
    camera.lookAt(lookAtPosition);
    this.camera = camera;
  }

  updateOrthographicCameraParams() {
    const { container } = this;
    const { zoom, near, far } = this.orthographicCameraParams;
    const aspect = calcAspect(container!);
    this.orthographicCameraParams = {
      left: -zoom * aspect,
      right: zoom * aspect,
      top: zoom,
      bottom: -zoom,
      near,
      far,
      zoom,
    };
  }

  // r163+ 移除了 WebGL1Renderer,统一用 WebGLRenderer
  createRenderer() {
    const { rendererParams } = this;
    const { outputColorSpace, config } = rendererParams;
    const renderer = new THREE.WebGLRenderer(config);
    renderer.setSize(this.container!.clientWidth, this.container!.clientHeight);
    renderer.outputColorSpace = outputColorSpace;
    this.resizeRendererToDisplaySize();
    this.container?.appendChild(renderer.domElement);
    this.renderer = renderer;
    this.renderer.setClearColor(0x000000, 0);
  }

  enableShadow() {
    this.renderer.shadowMap.enabled = true;
  }

  resizeRendererToDisplaySize(): boolean {
    const { renderer } = this;
    if (!renderer) {
      return false;
    }
    const canvas = renderer.domElement;
    const pixelRatio = window.devicePixelRatio;
    const { clientWidth, clientHeight } = canvas;
    const width = (clientWidth * pixelRatio) | 0;
    const height = (clientHeight * pixelRatio) | 0;
    const isResizeNeeded = canvas.width !== width || canvas.height !== height;
    if (isResizeNeeded) {
      renderer.setSize(width, height, false);
    }
    return isResizeNeeded;
  }

  createMesh(meshObject: MeshObject, container: THREE.Scene | THREE.Mesh = this.scene): THREE.Mesh {
    const {
      geometry = new THREE.BoxGeometry(1, 1, 1),
      material = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#d9dfc8"),
      }),
      position = new THREE.Vector3(0, 0, 0),
    } = meshObject;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    container.add(mesh);
    return mesh;
  }

  createLight() {
    const dirLight = new THREE.DirectionalLight(new THREE.Color("#ffffff"), 0.5);
    dirLight.position.set(0, 50, 0);
    this.scene.add(dirLight);
    const ambiLight = new THREE.AmbientLight(new THREE.Color("#ffffff"), 0.4);
    this.scene.add(ambiLight);
  }

  createOrbitControls() {
    const controls = new OrbitControls(this.camera, this.renderer.domElement);
    const { lookAtPosition } = this;
    controls.target.copy(lookAtPosition);
    controls.update();
    this.controls = controls;
  }

  addListeners() {
    this.onResize();
  }

  onResize() {
    window.addEventListener("resize", () => {
      if (this.camera instanceof THREE.PerspectiveCamera) {
        const aspect = calcAspect(this.container!);
        const camera = this.camera;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      } else if (this.camera instanceof THREE.OrthographicCamera) {
        this.updateOrthographicCameraParams();
        const camera = this.camera;
        // updateOrthographicCameraParams() 上一行刚填好 left/right/top/bottom
        const { left, right, top, bottom, near, far } = this.orthographicCameraParams;
        camera.left = left!;
        camera.right = right!;
        camera.top = top!;
        camera.bottom = bottom!;
        camera.near = near;
        camera.far = far;
        camera.updateProjectionMatrix();
      }
      this.renderer.setSize(this.container!.clientWidth, this.container!.clientHeight);
      this.composer?.setSize(this.container!.clientWidth, this.container!.clientHeight);
    });
  }

  update() {
    // 子类复写
  }

  setLoop() {
    this.renderer.setAnimationLoop(() => {
      this.resizeRendererToDisplaySize();
      this.update();
      if (this.controls) {
        this.controls.update();
      }
      if (this.stats) {
        this.stats.update();
      }
      // 通过 this.composer 属性读取(而非闭包局部),保证子类在 init() 末尾后赋值也能生效
      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    });
  }

  // 获取跟屏幕同像素的 fov 角度
  getScreenFov() {
    return rad2deg(2 * Math.atan(window.innerHeight / 2 / this.cameraPosition.z));
  }

  // 将相机的方向设为 z 轴
  setCameraUpZ() {
    this.camera.up.set(0, 0, 1);
  }
}
