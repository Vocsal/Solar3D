import * as THREE from "three";
import debounce from "lodash-es/debounce";

import { createRaycaster, setMousePos, getInterSects } from "@/lib/three-base";
import type Panel from "@/ui/Panel";
import type { PanelListValue } from "@/types/ui";

interface SetupOptions {
  camera: THREE.Camera;
  scene: THREE.Scene;
  panel: Panel;
  isClickEnabled: () => boolean;
  // 接收点中的物体名,返回该名对应的描述列表(命中行星时)。返回 null/undefined 视为未命中。
  resolveDescription: (name: string) => PanelListValue[] | undefined;
}

// 注册全局 click/touchstart 监听,命中行星时填充 panel
export const setupPlanetRaycast = ({
  camera,
  scene,
  panel,
  isClickEnabled,
  resolveDescription,
}: SetupOptions): { raycaster: THREE.Raycaster; mousePos: THREE.Vector2 } => {
  const raycaster = createRaycaster();
  const mousePos = new THREE.Vector2();

  const callback = debounce((e: MouseEvent | TouchEvent): void => {
    if (panel.dom.contains(e.target as HTMLElement)) return;
    if (!isClickEnabled()) return;

    setMousePos(mousePos, e instanceof TouchEvent ? e.touches[0] : e);
    const intersects = getInterSects(raycaster, mousePos, camera, scene);
    const hit = intersects.find(({ object }) => resolveDescription(object.name));

    if (!hit) {
      panel.setList();
    } else {
      panel.setList(resolveDescription(hit.object.name));
    }
    panel.update();
  }, 100);

  window.addEventListener("click", callback);
  window.addEventListener("touchstart", callback);

  return { raycaster, mousePos };
};
