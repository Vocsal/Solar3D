import * as THREE from "three";
import Planet from "./Planet";
import { loadColorTexture } from "@/lib/three-base";
import type { PlanetName, PlanetParams } from "@/types/planet";

import VenusMap from "@/assets/textures/venus/venusmap.webp";
import VenusBumpMap from "@/assets/textures/venus/venusbump.webp";

const Name = "Venus";
export default class Venus extends Planet {
  override name: PlanetName = Name;
  constructor(options?: PlanetParams) {
    super(options);
  }

  override createMesh() {
    const sphere = new THREE.SphereGeometry(this.radius, 100, 100);
    const textureLoader = new THREE.TextureLoader();
    const meterial = new THREE.MeshPhongMaterial({
      specular: 0x333333,
      shininess: 15,
      map: loadColorTexture(textureLoader, VenusMap),
      bumpMap: textureLoader.load(VenusBumpMap),
    });
    this.mesh = new THREE.Mesh(sphere, meterial);
    this.mesh.name = Name;
  }
}
