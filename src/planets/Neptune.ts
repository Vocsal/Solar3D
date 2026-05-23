import * as THREE from 'three';
import Planet from "./Planet";
import type { PlanetName, PlanetParams } from "@/types/planet";

import NeptuneMap from "@/assets/textures/neptune/neptunemap.jpg";

const Name = "Neptune";
export default class Neptune extends Planet {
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
            map: textureLoader.load(NeptuneMap),
        })
        this.mesh = new THREE.Mesh(sphere, meterial);
        this.mesh.name = Name;
    }
}