import * as THREE from "three";
import Planet from "./Planet";
import { loadColorTexture } from "@/lib/three-base";
import type { PlanetName, PlanetParams } from "@/types/planet";

import SunMap from "@/assets/textures/sun/2k_sun.webp";

const Name = "Sun";
export default class Sun extends Planet {
  override name: PlanetName = Name;
  constructor(options?: PlanetParams) {
    super(options);
  }

  override createMesh() {
    const sphere = new THREE.SphereGeometry(this.radius, 100, 100);
    const textureLoader = new THREE.TextureLoader();
    const meterial = new THREE.MeshPhongMaterial({
      map: loadColorTexture(textureLoader, SunMap),
      emissive: 0xffffff,
      emissiveMap: loadColorTexture(textureLoader, SunMap),
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(sphere, meterial);
    this.mesh.name = Name;
  }
}
