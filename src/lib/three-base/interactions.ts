import * as THREE from "three";

// 把 mouse/touch 坐标归一化到 NDC([-1,1])
export const getNormalizedMousePos = (
  e: MouseEvent | Touch,
): { x: number; y: number } => ({
  x: (e.clientX / window.innerWidth) * 2 - 1,
  y: -(e.clientY / window.innerHeight) * 2 + 1,
});

export const createRaycaster = (): THREE.Raycaster => new THREE.Raycaster();

// 监听鼠标/触摸,把归一化坐标写入传入的 vector
export const trackMousePos = (mousePos: THREE.Vector2): void => {
  const update = (e: MouseEvent | Touch) => {
    const { x, y } = getNormalizedMousePos(e);
    mousePos.set(x, y);
  };
  window.addEventListener("mousemove", (e) => update(e));
  window.addEventListener(
    "touchstart",
    (e: TouchEvent) => update(e.touches[0]),
    { passive: false },
  );
  window.addEventListener("touchmove", (e: TouchEvent) => update(e.touches[0]));
};

export const setMousePos = (mousePos: THREE.Vector2, e: MouseEvent | Touch): void => {
  const { x, y } = getNormalizedMousePos(e);
  mousePos.set(x, y);
};

// 用相机+鼠标位置投射出所有 intersect 的子物体
export const getInterSects = (
  raycaster: THREE.Raycaster,
  mousePos: THREE.Vector2,
  camera: THREE.Camera,
  container: THREE.Object3D,
): THREE.Intersection[] => {
  raycaster.setFromCamera(mousePos, camera);
  return raycaster.intersectObjects(container.children, true);
};

// 选中第一个 intersect 是否命中 target
export const onChooseIntersect = (
  raycaster: THREE.Raycaster,
  mousePos: THREE.Vector2,
  camera: THREE.Camera,
  target: THREE.Object3D,
  container: THREE.Object3D,
): THREE.Intersection | null => {
  const intersects = getInterSects(raycaster, mousePos, camera, container);
  const intersect = intersects[0];
  if (!intersect || !intersect.face) {
    return null;
  }
  return target === intersect.object ? intersect : null;
};

// 追踪鼠标在屏幕上的瞬时速度,写入传入的 ref 对象
export const trackMouseSpeed = (state: { value: number }): void => {
  let lastMouseX = -1;
  let lastMouseY = -1;
  window.addEventListener("mousemove", (e) => {
    const mousex = e.pageX;
    const mousey = e.pageY;
    if (lastMouseX > -1) {
      const speed = Math.max(
        Math.abs(mousex - lastMouseX),
        Math.abs(mousey - lastMouseY),
      );
      state.value = speed / 100;
    }
    lastMouseX = mousex;
    lastMouseY = mousey;
  });
  document.addEventListener("mouseleave", () => {
    state.value = 0;
  });
};
