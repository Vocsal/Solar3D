import * as THREE from "three";
import GUI from "lil-gui";
import { FlyControls } from "three/addons/controls/FlyControls.js";
import debounce from "lodash-es/debounce";

import Base from "@/lib/three-base";
import Controller from "@/app/Controller";
import Config from "@/config";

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

import type { PlanetName, PlanetParams } from "@/types/planet";

export default class Solar extends Base {
  sun!: Sun;
  earth!: Earth;
  planets: Array<Planet> = [];
  controlsType: string = Config.defaultControls;
  flyControls!: FlyControls;

  updating: boolean = true;

  panel!: Panel;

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
    this.createStars();
    this.createLight();
    this.createControls();
    this.addListeners();
    this.setLoop();
    this.onClickAndTouchIntersect();
    this.panel = new Panel({
      name: "planet description",
      title: "介绍",
      background: "transparent",
      color: "rgba(255, 255, 255, 1)",
    });
  }

  override createRenderer(): void {
    super.createRenderer();
    this.renderer.setClearColor(0x000000);
  }

  override createLight(): void {
    // r155+ 物理正确光照修正了一个长期 bug:Ambient/Point intensity 不再隐式除以 π。
    // 等价 r128 旧值需要乘 π 才能还原原视觉,decay=0 进一步抵消距离衰减。
    const light1 = new THREE.AmbientLight(0xffffff, 0.15 * Math.PI);
    this.scene.add(light1);
    const light2 = new THREE.PointLight(0xffffff, 1 * Math.PI, 0, 0);
    this.sun && this.sun.mesh && light2.add(this.sun.mesh);
    this.scene.add(light2);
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
      })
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

  createStars(): void {
    const count1 = 250,
      count2 = 1500,
      count3 = 30;
    const distance = Config.perspectiveCameraParams.far;
    const starsGeometry = [
      new THREE.BufferGeometry(),
      new THREE.BufferGeometry(),
    ];
    const vertices1 = [];
    const vertices2 = [];
    const vertex = new THREE.Vector3();

    const randomNum = () => Math.random() * 2 - 1;
    for (let i = 0; i < count1; i++) {
      vertex.x = randomNum();
      vertex.y = randomNum();
      vertex.z = randomNum();
      vertex.multiplyScalar(distance);

      vertices1.push(vertex.x, vertex.y, vertex.z);
    }
    for (let i = 0; i < count2; i++) {
      vertex.x = randomNum();
      vertex.y = randomNum();
      vertex.z = randomNum();
      vertex.multiplyScalar(distance);

      vertices2.push(vertex.x, vertex.y, vertex.z);
    }

    starsGeometry[0].setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices1, 3)
    );
    starsGeometry[1].setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices2, 3)
    );

    const starsMaterials = [
      new THREE.PointsMaterial({
        color: 0x555555,
        size: 2,
        sizeAttenuation: false,
      }),
      new THREE.PointsMaterial({
        color: 0x555555,
        size: 1,
        sizeAttenuation: false,
      }),
      new THREE.PointsMaterial({
        color: 0x333333,
        size: 2,
        sizeAttenuation: false,
      }),
      new THREE.PointsMaterial({
        color: 0x3a3a3a,
        size: 1,
        sizeAttenuation: false,
      }),
      new THREE.PointsMaterial({
        color: 0x1a1a1a,
        size: 2,
        sizeAttenuation: false,
      }),
      new THREE.PointsMaterial({
        color: 0x1a1a1a,
        size: 1,
        sizeAttenuation: false,
      }),
    ];

    for (let i = 0; i < count3; i++) {
      const stars = new THREE.Points(
        starsGeometry[i % 2],
        starsMaterials[i % 6]
      );
      stars.rotation.x = Math.random() * Math.PI * 2;
      stars.rotation.y = Math.random() * Math.PI * 2;
      stars.rotation.z = Math.random() * Math.PI * 2;
      stars.scale.setScalar(i % 10);

      stars.matrixAutoUpdate = false;
      stars.updateMatrix();

      this.scene.add(stars);
    }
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
    this.controls && this.controls.dispose();
    this.controls = undefined!;
    this.flyControls && this.flyControls.dispose();
    this.flyControls = undefined!;
    if (this.controlsType === Config.controlsList.fly) {
      this.createFlyControls();
      this.resetCamera();
      // 切换控件来自 lil-gui 的 <select>,选完后焦点仍在 select 上,
      // 浏览器会消化掉 wasd 的 keydown(用作 select 选项首字母跳转),
      // 直到用户操作鼠标使 select 失焦。这里主动 blur 一下,使 keydown 立即生效。
      (document.activeElement as HTMLElement | null)?.blur();
      Notify.introFlyController();
      Notify.introPlanetClick();
    } else if (this.controlsType === Config.controlsList.orbit) {
      this.createOrbitControls();
      this.resetCamera();
      Notify.initoOritController();
      Notify.introPlanetClick();
    } else if (this.controlsType === Config.controlsList.sync) {
      Notify.introSyncController();
    }
    this.setPeriod(Config.periodScaleGenerator(this.controlsType));
  }

  override createOrbitControls(): void {
    super.createOrbitControls();
    // this.controls.autoRotate = true; // 自旋
    // this.controls.enableDamping = true; // 阻尼
    // this.controls.listenToKeyEvents(window as any); // 按键
  }

  createFlyControls(): void {
    const controls = new FlyControls(this.camera, this.renderer.domElement);
    controls.rollSpeed = 0.0002;
    controls.movementSpeed = 10;
    // controls.dragToLook = true;
    // controls.autoForward = false;
    controls.update(Controller.timeInterval);
    this.flyControls = controls;
  }

  setPeriod(scale: number = 1): void {
    this.planets.forEach((planet) => {
      const { orbitalPeriod, rotationPeriod } = Config.planets[
        planet.name
      ] as PlanetParams;
      planet.setPeriod({
        orbitalPeriod: orbitalPeriod! * scale,
        rotationPeriod: rotationPeriod! * scale,
      });
    });
  }

  updateSynchronousMoonOfEarth(): void {
    const earthPosition = this.earth.getPosition();
    const synchronousMoonPosition = this.earth.getSynchronousMoonPosition(
      Config.ChinaSynchronousMoonVector.clone(),
      Config.planets.Earth.radius * 3
    );
    const camera = this.camera as THREE.PerspectiveCamera;
    camera.position.copy(synchronousMoonPosition);
    camera.lookAt(earthPosition);
    camera.updateProjectionMatrix(); // 相机属性改变后，调用此方法对属性的更改生效
  }

  updateControls(): void {
    this.controlsType === Config.controlsList.fly &&
      this.flyControls &&
      this.flyControls.update(Controller.timeInterval);
    this.controlsType === Config.controlsList.sync &&
      this.updateSynchronousMoonOfEarth();
  }

  override update(): void {
    if (!this.updating) return;
    Controller.update();
    this.planets?.forEach((planet) => {
      planet.run();
    });
    this.updateControls();
  }

  createControlPanel(): void {
    const gui = new GUI({
      width: 150,
      title: "控制",
    });
    gui
      .add(this, "controlsType", Object.values(Config.controlsList))
      .name("控制器")
      .onChange(() => {
        this.updating = false;
        this.reset();
        Notify.closeAll();
        this.createControls();
        this.updating = true;
      });
    Notify.introController();
  }

  override createRaycaster(): void {
    this.raycaster = new THREE.Raycaster();
  }

  onClickAndTouchIntersect(): void {
    this.createRaycaster();
    const callback = debounce((e: MouseEvent | TouchEvent): void => {
      const dom = e.target;
      if (this.panel.dom.contains(dom as HTMLElement)) return; // 点击面板跳过
      if (
        this.controlsType !== Config.controlsList.orbit &&
        this.controlsType !== Config.controlsList.fly
      )
        return; // 非轨道或飞行控制器跳过
      this.setMousePos(e instanceof TouchEvent ? e.touches[0] : e);
      const intersects = this.getInterSects();
      const planetIntersection: THREE.Intersection | undefined = intersects.find(
        ({ object }) => Object.keys(Config.planets).includes(object.name)
      );
      if (!planetIntersection) {
        this.panel.setList();
      } else {
        const planetName: PlanetName = planetIntersection.object
          .name as PlanetName;
        this.panel.setList(Config.descriptions[planetName]);
      }
      this.panel.update();
    }, 100);
    window.addEventListener("click", callback);
    window.addEventListener("touchstart", callback);
  }
}
