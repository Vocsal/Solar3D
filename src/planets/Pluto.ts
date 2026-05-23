import * as THREE from 'three';
import Planet from "./Planet";
import type { PlanetName, PlanetParams } from "@/types/planet";

import PlutoMap from "@/assets/textures/pluto/plutomap1k.jpg";
import PlutoBumpMap from "@/assets/textures/pluto/plutobump1k.jpg";

const Name = "Pluto";
export default class Pluto extends Planet {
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
            map: textureLoader.load(PlutoMap),
            bumpMap: textureLoader.load(PlutoBumpMap),
        })
        this.mesh = new THREE.Mesh(sphere, meterial);
        this.mesh.name = Name;
    }
}