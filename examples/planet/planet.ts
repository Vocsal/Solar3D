import * as THREE from "three";
import GUI from "lil-gui";
import Base from "@/lib/three-base";
import Controller from "@/app/Controller";
import { updateSynchronousMoon } from "@/app/controls";
import type Planet from "@/planets/Planet";
import type { PlanetName } from "@/types/planet";
import Panel from "@/ui/Panel";
import { t, subscribe as subscribeI18n } from "@/i18n";
import { getDescriptions } from "@/data/descriptions";

import Config from "./config";
import { getPlanet } from "./util";

// 用 key 存 controlsType,比较 / 持久化都按 key;label 仅在渲染下拉时翻译
type ControlsKey = "orbit" | "sync";
const CONTROLS_KEYS: ControlsKey[] = ["orbit", "sync"];

export default class PlanetSystem extends Base {
  planetName!: PlanetName;
  planet!: Planet;
  updating: boolean = true;
  controlsType: ControlsKey = "orbit";
  panel!: Panel;
  gui?: GUI;
  constructor(sel: string, debug?: boolean) {
    super(sel, debug);
    this.perspectiveCameraParams = Config.perspectiveCameraParams;
    this.cameraPosition = Config.cameraPosition;
    this.lookAtPosition = Config.lookAtPosition;
  }

  override init(): void {
    this.panel = new Panel({
      name: "planet description",
      title: t("panel.title"),
      background: "transparent",
      color: "rgba(255, 255, 255, 1)",
      top: "50px",
    });
    this.planetName = "Earth";
    this.createScene();
    this.createPerspectiveCamera();
    this.createRenderer();
    this.createLight();
    this.createPlanet();
    this.createControls();
    this.addListeners();
    this.setLoop();
    this.createSelectPanel();
    subscribeI18n(() => {
      this.panel.title = t("panel.title");
      this.panel.setList(getDescriptions()[this.planetName]);
      this.panel.update();
      this.gui?.destroy();
      this.createSelectPanel();
    });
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

  createPlanet(): void {
    if (!this.planetName || !Object.keys(Config.Planets).includes(this.planetName)) return;
    const planet = getPlanet(this.planetName);
    this.scene.add(planet.mesh);
    this.planet = planet;
    this.panel.setList(getDescriptions()[this.planetName]);
    this.panel.update();
  }

  removePlanet(): void {
    this.planet && this.scene.remove(this.planet.mesh);
  }

  changePlanet(name: PlanetName): void {
    this.updating = false;
    this.removePlanet();
    this.resetControl();
    this.planetName = name;
    this.createPlanet();
    this.updating = true;
  }

  createControls(): void {
    this.controls?.dispose();
    this.controls = undefined;
    if (this.controlsType === "orbit") {
      this.createOrbitControls();
    }
  }

  resetControl(): void {
    this.controls && this.controls.reset();
  }

  createSelectPanel(): void {
    const gui = new GUI({
      width: 150,
      title: t("gui.planet.title"),
    });
    this.gui = gui;
    // lil-gui add(..., obj) 接收 Record<label, key>,显示时用 label,赋值时用 key
    const controlsLabelMap: Record<string, ControlsKey> = {};
    CONTROLS_KEYS.forEach((k) => {
      controlsLabelMap[t(`controls.${k}`)] = k;
    });
    gui
      .add(this, "controlsType", controlsLabelMap)
      .name(t("gui.planet.controlsType"))
      .onChange(() => {
        this.createControls();
      });
    gui
      .add(this, "planetName", Object.keys(Config.Planets))
      .name(t("gui.planet.planetName"))
      .onChange((value: PlanetName) => {
        this.changePlanet(value);
      });
  }

  override update(): void {
    if (!this.updating) return;
    Controller.update();
    this.planet.run();
    if (this.controlsType === "sync") {
      updateSynchronousMoon(
        this.camera as THREE.PerspectiveCamera,
        this.planet,
        Config.ChinaSynchronousMoonVector,
        Config.options.Earth.radius,
      );
    }
  }
}
