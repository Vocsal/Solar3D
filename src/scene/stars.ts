import * as THREE from "three";

// 在场景中生成围绕原点的多层星空粒子(用 BufferGeometry + Points 实现)
export const createStars = (scene: THREE.Scene, distance: number): void => {
  const count1 = 250;
  const count2 = 1500;
  const count3 = 30;

  const starsGeometry = [new THREE.BufferGeometry(), new THREE.BufferGeometry()];
  const vertices1: number[] = [];
  const vertices2: number[] = [];
  const vertex = new THREE.Vector3();

  const randomNum = () => Math.random() * 2 - 1;

  for (let i = 0; i < count1; i++) {
    vertex.set(randomNum(), randomNum(), randomNum()).multiplyScalar(distance);
    vertices1.push(vertex.x, vertex.y, vertex.z);
  }
  for (let i = 0; i < count2; i++) {
    vertex.set(randomNum(), randomNum(), randomNum()).multiplyScalar(distance);
    vertices2.push(vertex.x, vertex.y, vertex.z);
  }

  starsGeometry[0].setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices1, 3),
  );
  starsGeometry[1].setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices2, 3),
  );

  const starsMaterials = [
    new THREE.PointsMaterial({ color: 0x555555, size: 2, sizeAttenuation: false }),
    new THREE.PointsMaterial({ color: 0x555555, size: 1, sizeAttenuation: false }),
    new THREE.PointsMaterial({ color: 0x333333, size: 2, sizeAttenuation: false }),
    new THREE.PointsMaterial({ color: 0x3a3a3a, size: 1, sizeAttenuation: false }),
    new THREE.PointsMaterial({ color: 0x1a1a1a, size: 2, sizeAttenuation: false }),
    new THREE.PointsMaterial({ color: 0x1a1a1a, size: 1, sizeAttenuation: false }),
  ];

  for (let i = 0; i < count3; i++) {
    const stars = new THREE.Points(starsGeometry[i % 2], starsMaterials[i % 6]);
    stars.rotation.x = Math.random() * Math.PI * 2;
    stars.rotation.y = Math.random() * Math.PI * 2;
    stars.rotation.z = Math.random() * Math.PI * 2;
    stars.scale.setScalar(i % 10);
    stars.matrixAutoUpdate = false;
    stars.updateMatrix();
    scene.add(stars);
  }
};
