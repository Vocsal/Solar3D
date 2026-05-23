import type Planet from "@/planets/Planet";
import type { PlanetName } from "@/types/planet";
import Config from "./config";

export function getPlanet(name: PlanetName): Planet {
    return new Config.Planets[name](getPlanetOptions(name));
}

export function getPlanetOptions(name: PlanetName) {
    return Config.options[name];
}