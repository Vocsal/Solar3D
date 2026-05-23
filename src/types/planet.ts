import type * as THREE from "three";

export type CenterFn = () => THREE.Vector3;
export type TrackWidthFn = (radius: number) => number;

export interface PlanetParams {
  radius?: number;
  initPosition?: THREE.Vector3;
  center?: THREE.Vector3 | CenterFn;
  orbitalPeriod?: number;
  inclination?: number;
  rotationPeriod?: number;
  obliquity?: number;

  mesh?: THREE.Mesh;
  trackWidth?: number | TrackWidthFn;
}

export type PlanetName =
  | "Sun"
  | "Mercury"
  | "Venus"
  | "Earth"
  | "Moon"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto";
