import * as THREE from "three";
import GUI from "lil-gui";
import Base from "@/lib/three-base";
import Controller from "@/app/Controller";
import { updateSynchronousMoon } from "@/app/controls";
import Earth from "@/planets/Earth";
import Moon from "@/planets/Moon";

import Config from "./config";

const ControlsList = {
  orbit: "轨道",
  sync: "地球同步卫星",
};
export default class EarthSystem extends Base {
  earth!: Earth;
  moon!: Moon;
  controlsType: string = ControlsList.orbit;
  constructor(sel: string, debug?: boolean) {
    super(sel, debug);
    this.perspectiveCameraParams = Config.perspectiveCameraParams;
    this.cameraPosition = Config.cameraPosition;
    this.lookAtPosition = Config.lookAtPosition;
  }

  override init(): void {
    this.createScene();
    this.createPerspectiveCamera();
    this.createRenderer();
    this.createEarth();
    this.createMoon();
    this.createLight();
    this.createControls();
    this.addListeners();
    this.setLoop();
    this.createControlPanel();
  }

  override createRenderer(): void {
    super.createRenderer();
    this.renderer.setClearColor(0x000000);
  }

  override createLight(): void {
    // r155+ 物理正确光照不再隐式除以 π;乘 π 还原 r128 视觉
    const light = new THREE.AmbientLight(0xffffff, Math.PI);
    this.scene.add(light);
  }

  createEarth(): void {
    const earth = new Earth(Config.options.Earth);
    this.scene.add(earth.mesh);
    this.earth = earth;
  }

  createMoon(): void {
    const moon = new Moon(Config.options.Moon);
    this.scene.add(moon.mesh);
    this.scene.add(moon.track!);
    this.moon = moon;
  }

  createControls(): void {
    this.controls && this.controls.dispose();
    this.controls = undefined!;
    if (this.controlsType === ControlsList.orbit) {
      this.createOrbitControls();
    }
  }

  override update(): void {
    Controller.update();
    this.earth.run();
    this.moon.run();
    if (this.controlsType === ControlsList.sync) {
      updateSynchronousMoon(
        this.camera as THREE.PerspectiveCamera,
        this.earth,
        Config.ChinaSynchronousMoonVector,
        Config.options.Earth.radius,
      );
    }
  }

  createControlPanel(): void {
    const gui = new GUI({
      width: 150,
      title: "控制",
    });
    gui
      .add(this, "controlsType", Object.values(ControlsList))
      .name("控制器")
      .onChange(() => {
        this.createControls();
      });
  }
}
