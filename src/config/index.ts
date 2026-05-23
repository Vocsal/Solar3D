// 聚合各配置切片为单一 Config 对象,业务侧通过 `import Config from "@/config"` 访问。
// 切片可独立 import:`import { planets } from "@/config/planets"`。

import { descriptions } from "@/data/descriptions";

import {
  perspectiveCameraParams,
  cameraPosition,
  lookAtPosition,
  ChinaSynchronousMoonVector,
} from "./camera";
import { planets, EarthToSunDistance } from "./planets";
import {
  controlsList,
  defaultControls,
  periodScale,
  periodScaleGenerator,
} from "./controls";

export {
  perspectiveCameraParams,
  cameraPosition,
  lookAtPosition,
  ChinaSynchronousMoonVector,
  planets,
  EarthToSunDistance,
  controlsList,
  defaultControls,
  periodScale,
  periodScaleGenerator,
};

export default {
  perspectiveCameraParams,
  cameraPosition,
  lookAtPosition,

  earthToSunDistance: EarthToSunDistance,

  planets,

  controlsList,
  defaultControls,
  periodScaleGenerator,
  periodScale,

  ChinaSynchronousMoonVector,

  descriptions,
};
