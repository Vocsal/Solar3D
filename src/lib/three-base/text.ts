import * as THREE from "three";
import {
  TextGeometry,
  type TextGeometryParameters,
} from "three/addons/geometries/TextGeometry.js";

export const createText = (
  text: string,
  config: TextGeometryParameters,
  material: THREE.Material = new THREE.MeshStandardMaterial({ color: "#ffffff" }),
): THREE.Mesh => {
  const geo = new TextGeometry(text, config);
  return new THREE.Mesh(geo, material);
};
