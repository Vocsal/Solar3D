import * as THREE from 'three';
import Planet from "./Planet";
import type { PlanetParams } from "@/types/planet";

export default class Demo extends Planet {
    constructor(options?: PlanetParams) {
        super(options);
    }

    override createMesh() {
        const sphere = new THREE.SphereGeometry(this.radius, 100, 100);
        const meterial = new THREE.MeshPhongMaterial({
            specular: 0x333333,
            shininess: 15,
        })
        this.mesh = new THREE.Mesh(sphere, meterial);
    }
}