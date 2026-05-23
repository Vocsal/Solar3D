import * as THREE from 'three';
import Planet from "./Planet";
import type { PlanetName, PlanetParams } from "@/types/planet";

import MarsMap from "@/assets/textures/mars/mars_1k_color.jpg";
import MarsNormalMap from "@/assets/textures/mars/mars_1k_topo.jpg";

const Name = "Mars";
export default class Mars extends Planet {
    override name: PlanetName = "Mars";
    constructor(options?: PlanetParams) {
        super(options);
    }

    override createMesh() {
        const sphere = new THREE.SphereGeometry(this.radius, 100, 100);
        const textureLoader = new THREE.TextureLoader();
        const meterial = new THREE.MeshPhongMaterial({
            specular: 0x333333, 
            shininess: 15,
            map: textureLoader.load(MarsMap),
            normalMap: textureLoader.load(MarsNormalMap),
            normalScale: new THREE.Vector2(0.85, -0.85),
        })
        this.mesh = new THREE.Mesh(sphere, meterial);
        this.mesh.name = Name;
    }
}
