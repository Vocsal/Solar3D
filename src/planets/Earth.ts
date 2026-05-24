import * as THREE from "three";
import Planet from "./Planet";
import { loadColorTexture } from "@/lib/three-base";
import type { PlanetName, PlanetParams } from "@/types/planet";

import EarthMap from "@/assets/textures/earth/earth_atmos_2048.webp";
import EarthSpecularMap from "@/assets/textures/earth/earth_specular_2048.webp";
import EarthNormalMap from "@/assets/textures/earth/earth_normal_2048.webp";
import EarthCloundsMap from "@/assets/textures/earth/earth_clouds_1024.webp";

const Name = "Earth";

export default class Earth extends Planet {
  override name: PlanetName = Name;
  // useDefineForClassFields: true 下,无 initializer 的字段会被编译为
  // Object.defineProperty(this, x, { value: undefined }),而 Planet 基类构造里
  // 已经通过 this.createMesh() → this.createClouds() 给 this.clouds 赋了值。
  // 用 declare 关键字让字段仅作类型注解,不在 super 后被覆盖回 undefined。
  declare clouds: THREE.Mesh;
  declare equator: THREE.Mesh | undefined;
  constructor(options?: PlanetParams) {
    super(options);
  }

  override createMesh() {
    const sphere = new THREE.SphereGeometry(this.radius, 100, 100);
    const textureLoader = new THREE.TextureLoader();
    const meterial = new THREE.MeshPhongMaterial({
      specular: 0x333333,
      shininess: 15,
      map: loadColorTexture(textureLoader, EarthMap),
      specularMap: textureLoader.load(EarthSpecularMap),
      normalMap: textureLoader.load(EarthNormalMap),
      normalScale: new THREE.Vector2(0.85, -0.85),
    });
    this.mesh = new THREE.Mesh(sphere, meterial);
    this.mesh.name = Name;

    this.createClouds();

    // this.createEquator();
  }

  createClouds(): void {
    if (!this.mesh) return;
    // 云层
    const sphere = new THREE.SphereGeometry(this.radius, 100, 100);
    const textureLoader = new THREE.TextureLoader();
    const materialClouds = new THREE.MeshLambertMaterial({
      map: loadColorTexture(textureLoader, EarthCloundsMap),
      transparent: true,
    });
    const meshClouds = new THREE.Mesh(sphere, materialClouds);
    const cloudsScale = 1.0005;
    meshClouds.scale.set(cloudsScale, cloudsScale, cloudsScale);
    meshClouds.name = Name + "-Clouds";
    this.mesh.add(meshClouds);
    this.clouds = meshClouds;
  }

  createEquator(): void {
    if (!this.mesh) return;
    // 赤道
    const equator = new THREE.Mesh(
      new THREE.RingGeometry(this.radius * 0.99, this.radius * 1.01, 100, 1),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
      }),
    );
    equator.rotation.x = Math.PI / 2;
    equator.name = "Equator";
    this.mesh.add(equator);
  }

  override run(): void {
    super.run();
    // 云层相对地球做微小的快转,产生"云比地球快一点"的视觉差。
    // 原写法 Math.PI/3600 是基于 60fps 的固定每帧增量(每秒约 3°);
    // 这里保持同样的视觉速率,避免与基线偏差过大。
    if (this.clouds) {
      this.clouds.rotation.y += Math.PI / 3600;
    }
  }
}
