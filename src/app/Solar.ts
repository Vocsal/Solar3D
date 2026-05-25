import type * as THREE from "three";
import type { FlyControls } from "three/addons/controls/FlyControls.js";

import Base, { createBloomComposer } from "@/lib/three-base";
import type { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import Controller from "@/app/Controller";
import Config from "@/config";

import {
  createOrbitControls,
  createFlyControls,
  updateSynchronousMoon,
} from "@/app/controls";
import {
  setupPlanetRaycast,
  type PlanetRaycastHandle,
} from "@/app/interactions/raycast";
import { createControlsSwitchPanel, createBloomFolder } from "@/app/ui/gui";

import { createStars } from "@/scene/stars";
import { createSolarLights } from "@/scene/lights";

import type Planet from "@/planets/Planet";
import Sun from "@/planets/Sun";
import Mercury from "@/planets/Mercury";
import Venus from "@/planets/Venus";
import Earth from "@/planets/Earth";
import Moon from "@/planets/Moon";
import Mars from "@/planets/Mars";
import Jupiter from "@/planets/Jupiter";
import Saturn from "@/planets/Saturn";
import Uranus from "@/planets/Uranus";
import Neptune from "@/planets/Neptune";
import Pluto from "@/planets/Pluto";

import Panel from "@/ui/Panel";
import Notify from "@/ui/Notify";

import { t, subscribe as subscribeI18n } from "@/i18n";
import { getDescriptions } from "@/data/descriptions";

import type { PlanetName } from "@/types/planet";

export default class Solar extends Base {
  sun!: Sun;
  earth!: Earth;
  planets: Array<Planet> = [];
  controlsType: string = Config.defaultControls;
  flyControls: FlyControls | undefined;

  updating: boolean = true;

  panel!: Panel;
  // 当前 panel 正在展示的行星名,用于 i18n 切换时重新取对应语言字典
  currentPanelPlanet: PlanetName | undefined;
  // 持有 raycast handle 以便未来扩展重新 init / 切场景时调用 dispose
  raycastHandle: PlanetRaycastHandle | undefined;
  // bloom 参数,与 lil-gui 双向绑定;onChange 中直接写回 bloomPass.* 实时生效
  bloomParams = { strength: 0.3, radius: 0.4, threshold: 0.85 };
  bloomPass: UnrealBloomPass | undefined;

  constructor(sel: string, debug?: boolean) {
    super(sel, debug);
    this.perspectiveCameraParams = Config.perspectiveCameraParams;
    this.cameraPosition = Config.cameraPosition;
    this.lookAtPosition = Config.lookAtPosition;
  }

  override init() {
    this.createControlPanel();
    this.createScene();
    this.createPerspectiveCamera();
    this.createRenderer();
    this.createSun();
    this.createPlanets();
    createStars(this.scene, Config.perspectiveCameraParams.far);
    this.createLight();
    this.createControls();
    this.addListeners();
    this.setLoop();
    this.panel = new Panel({
      name: "planet description",
      title: t("panel.title"),
      background: "transparent",
      color: "rgba(255, 255, 255, 1)",
    });
    this.raycastHandle = setupPlanetRaycast({
      camera: this.camera,
      scene: this.scene,
      panel: this.panel,
      isClickEnabled: () =>
        this.controlsType === Config.controlsList.orbit ||
        this.controlsType === Config.controlsList.fly,
      resolveDescription: (name) => {
        if (!Object.keys(Config.planets).includes(name)) {
          this.currentPanelPlanet = undefined;
          return undefined;
        }
        this.currentPanelPlanet = name as PlanetName;
        return getDescriptions()[name as PlanetName];
      },
    });
    this.setupBloom();
    // 切语言时刷新 panel(title + 已展示行星的字段标签)。
    // GUI label 由 src/app/ui/gui.ts 内的订阅独立处理,不在此重复。
    subscribeI18n(() => {
      this.panel.title = t("panel.title");
      // 未命中时 raycast 已调用 panel.setList() 清空,这里只在确有数据时重填
      if (this.currentPanelPlanet && this.panel.list.length > 0) {
        this.panel.setList(getDescriptions()[this.currentPanelPlanet]);
      }
      this.panel.update();
    });
  }

  setupBloom(): void {
    const composer = createBloomComposer(
      this.renderer,
      this.scene,
      this.camera,
      this.bloomParams,
    );
    this.composer = composer;
    // 第二个 pass 即 UnrealBloomPass(见 createBloomComposer 顺序:Render → Bloom → Output)
    this.bloomPass = composer.passes[1] as UnrealBloomPass;
    createBloomFolder({
      params: this.bloomParams,
      onChange: () => {
        if (!this.bloomPass) return;
        this.bloomPass.strength = this.bloomParams.strength;
        this.bloomPass.radius = this.bloomParams.radius;
        this.bloomPass.threshold = this.bloomParams.threshold;
      },
    });
  }

  override createRenderer(): void {
    super.createRenderer();
    this.renderer.setClearColor(0x000000);
  }

  override createLight(): void {
    createSolarLights(this.scene, this.sun?.mesh);
  }

  createSun(): void {
    const sun = new Sun(Config.planets.Sun);
    this.sun = sun;
    this.scene.add(sun.mesh);
  }

  createPlanets(): void {
    const mercury = new Mercury(Config.planets.Mercury);
    this.planets.push(mercury);

    const venus = new Venus(Config.planets.Venus);
    this.planets.push(venus);

    const earth = new Earth(Config.planets.Earth);
    this.planets.push(earth);
    this.earth = earth;

    const moon = new Moon(
      Object.assign({}, Config.planets.Moon, {
        center: earth.getPosition.bind(earth),
      }),
    );
    this.planets.push(moon);

    const mars = new Mars(Config.planets.Mars);
    this.planets.push(mars);

    const jupiter = new Jupiter(Config.planets.Jupiter);
    this.planets.push(jupiter);

    const saturn = new Saturn(Config.planets.Saturn);
    this.planets.push(saturn);

    const uranus = new Uranus(Config.planets.Uranus);
    this.planets.push(uranus);

    const neptune = new Neptune(Config.planets.Neptune);
    this.planets.push(neptune);

    const pluto = new Pluto(Config.planets.Pluto);
    this.planets.push(pluto);

    this.planets.forEach((planet) => {
      planet.mesh && this.scene.add(planet.mesh);
      planet.track && this.scene.add(planet.track);
    });

    this.setPeriod(Config.periodScaleGenerator(this.controlsType));
  }

  reset(): void {
    Controller.reset();
    this.planets.forEach((planet) => planet.reset());
  }

  resetCamera(): void {
    const camera = this.camera as THREE.PerspectiveCamera;
    camera.position.copy(this.cameraPosition);
    camera.lookAt(this.lookAtPosition);
    camera.updateProjectionMatrix();
  }

  createControls(): void {
    this.controls?.dispose();
    this.controls = undefined;
    this.flyControls?.dispose();
    this.flyControls = undefined;
    if (this.controlsType === Config.controlsList.fly) {
      this.flyControls = createFlyControls(this.camera, this.renderer.domElement);
      this.resetCamera();
      // 切换控件来自 lil-gui 的 <select>,选完后焦点仍在 select 上,
      // 浏览器会消化掉 wasd 的 keydown(用作 select 选项首字母跳转),
      // 直到用户操作鼠标使 select 失焦。这里主动 blur 一下,使 keydown 立即生效。
      (document.activeElement as HTMLElement | null)?.blur();
      Notify.introFlyController();
      Notify.introPlanetClick();
    } else if (this.controlsType === Config.controlsList.orbit) {
      this.controls = createOrbitControls(
        this.camera,
        this.renderer.domElement,
        this.lookAtPosition,
      );
      this.resetCamera();
      Notify.initoOritController();
      Notify.introPlanetClick();
    } else if (this.controlsType === Config.controlsList.sync) {
      Notify.introSyncController();
    }
    this.setPeriod(Config.periodScaleGenerator(this.controlsType));
  }

  setPeriod(scale: number = 1): void {
    this.planets.forEach((planet) => {
      const { orbitalPeriod, rotationPeriod } = Config.planets[planet.name];
      planet.setPeriod({
        orbitalPeriod: orbitalPeriod! * scale,
        rotationPeriod: rotationPeriod! * scale,
      });
    });
  }

  updateControls(): void {
    if (this.controlsType === Config.controlsList.fly && this.flyControls) {
      this.flyControls.update(Controller.timeInterval);
    } else if (this.controlsType === Config.controlsList.sync) {
      updateSynchronousMoon(
        this.camera as THREE.PerspectiveCamera,
        this.earth,
        Config.ChinaSynchronousMoonVector,
        Config.planets.Earth.radius!,
      );
    }
  }

  override update(): void {
    if (!this.updating) return;
    Controller.update();
    this.planets.forEach((planet) => planet.run());
    this.updateControls();
  }

  createControlPanel(): void {
    createControlsSwitchPanel({
      target: this,
      onChange: () => {
        this.updating = false;
        this.reset();
        Notify.closeAll();
        this.createControls();
        this.updating = true;
      },
    });
    Notify.introController();
  }
}
