import * as THREE from 'three';
import Planet from "./Planet";
import type { PlanetName, PlanetParams } from "@/types/planet";

import MoonMap from "@/assets/textures/moon/moon_map_1024.jpg";
import MoonNormalMap from "@/assets/textures/moon/moon-normal.jpg"

const Name = "Moon";
export default class Moon extends Planet {
    override name: PlanetName = Name;
    constructor(options?: PlanetParams) {
        super(options);
    }
    
    override createMesh() {
        const sphere = new THREE.SphereGeometry(this.radius, 100, 100);
        const textureLoader = new THREE.TextureLoader();
        const material = new THREE.MeshPhongMaterial({
            specular: 0x333333,
            shininess: 15,
            map: textureLoader.load(MoonMap),
            normalMap: textureLoader.load(MoonNormalMap),
            normalScale: new THREE.Vector2(0.85, -0.85),
        })
        this.mesh = new THREE.Mesh(sphere, material);
        this.mesh.name = Name;
    }
}