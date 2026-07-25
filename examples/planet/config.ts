import * as THREE from "three";
import { descriptions as PlanetDescriptions } from "@/data/descriptions";
import Sun from "@/planets/Sun";
import Mercury from "@/planets/Mercury";
import Venus from "@/planets/Venus";
import Earth from "@/planets/Earth";
import Moon from "@/planets/Moon";
import Mars from "@/planets/Mars";
import Jupiter from "@/planets/Jupiter";
import Saturn from "@/planets/Saturn";
import Uranus from "@/planets/Uranus";
import Neptune from "@/planets/Neptune";
import Pluto from "@/planets/Pluto";
const Planets = {
  // Sun: () => import("src/js/planets/Sun"),
  Sun,
  Mercury,
  Venus,
  Earth,
  Moon,
  Mars,
  Jupiter,
  Saturn,
  Uranus,
  Neptune,
  Pluto,
};

import { calculatePerspectiveCameraFov } from "@/utils/math";
const radius = 1;
const scale = 2;
const CameraToCenterDistance = 3;
const CameraFov = calculatePerspectiveCameraFov(radius, CameraToCenterDistance, scale);
const RatioOfRotationPeriod = 60 * 60;
const baseOrbit = { orbitalPeriod: 0, inclination: 0 };
const options = {
  Sun: {
    radius,
    rotationPeriod: 0,
    obliquity: 0,
    ...baseOrbit,
  },
  Mercury: {
    radius,
    rotationPeriod: 1407.6 * RatioOfRotationPeriod,
    obliquity: 0.034,
    ...baseOrbit,
  },
  Venus: {
    radius,
    rotationPeriod: -5832.5 * RatioOfRotationPeriod,
    obliquity: 177.4,
    ...baseOrbit,
  },
  Earth: {
    radius,
    rotationPeriod: 23.9 * RatioOfRotationPeriod,
    obliquity: 23.4,
    ...baseOrbit,
  },
  Moon: {
    radius,
    rotationPeriod: 655.7 * RatioOfRotationPeriod,
    obliquity: 6.7,
    ...baseOrbit,
  },
  Mars: {
    radius,
    rotationPeriod: 24.6 * RatioOfRotationPeriod,
    obliquity: 25.2,
    ...baseOrbit,
  },
  Jupiter: {
    radius,
    rotationPeriod: 9.9 * RatioOfRotationPeriod,
    obliquity: 3.1,
    ...baseOrbit,
  },
  Saturn: {
    radius,
    rotationPeriod: 10.7 * RatioOfRotationPeriod,
    obliquity: 26.7,
    ...baseOrbit,
  },
  Uranus: {
    radius,
    rotationPeriod: -17.2 * RatioOfRotationPeriod,
    obliquity: 97.8,
    ...baseOrbit,
  },
  Neptune: {
    radius,
    rotationPeriod: 16.1 * RatioOfRotationPeriod,
    obliquity: 28.3,
    ...baseOrbit,
  },
  Pluto: {
    radius,
    rotationPeriod: -153.3 * RatioOfRotationPeriod,
    obliquity: 122.5,
    ...baseOrbit,
  },
};

const ChinaSynchronousMoonVector = new THREE.Vector3(
  0.2931436949654428,
  1.6525710207101858,
  -2.4865791351997784,
).normalize();
export default {
  perspectiveCameraParams: {
    fov: CameraFov,
    near: 1,
    far: 10,
  },
  cameraPosition: new THREE.Vector3(0, 0, CameraToCenterDistance),
  lookAtPosition: new THREE.Vector3(0, 0, 0),

  Planets,
  options,

  ChinaSynchronousMoonVector,

  descriptions: PlanetDescriptions,
};
