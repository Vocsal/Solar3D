import * as THREE from 'three';
import Planet from "./planet";

// @ts-ignore
import mercuryMap from "src/file/mesh/mercury/mercury_1024.jpg";

const Name = "Mercury";
export default class Mercury extends Planet {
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
            map: textureLoader.load(mercuryMap),
        })
        this.mesh = new THREE.Mesh(sphere, meterial);
        this.mesh.name = Name;
    }
}