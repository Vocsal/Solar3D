import GUI from "lil-gui";

interface ControlsSwitchOptions {
  target: { controlsType: string };
  controlsList: Record<string, string>;
  onChange: () => void;
}

// 单例 GUI:多次创建会出现多个面板叠加,这里复用同一实例
let sharedGui: GUI | undefined;
const getGui = (): GUI => {
  if (!sharedGui) sharedGui = new GUI({ width: 200, title: "控制" });
  return sharedGui;
};

// 创建太阳系右上角 GUI 面板,提供切换控制器的下拉
export const createControlsSwitchPanel = (options: ControlsSwitchOptions): GUI => {
  const { target, controlsList, onChange } = options;
  const gui = getGui();
  gui.add(target, "controlsType", Object.values(controlsList)).name("控制器").onChange(onChange);
  return gui;
};

interface BloomFolderOptions {
  params: { strength: number; radius: number; threshold: number };
  onChange: () => void;
}

// 在共享 GUI 内追加 Bloom 调参 folder
export const createBloomFolder = (options: BloomFolderOptions) => {
  const { params, onChange } = options;
  const folder = getGui().addFolder("Bloom");
  folder.add(params, "strength", 0, 3, 0.01).name("强度").onChange(onChange);
  folder.add(params, "radius", 0, 1, 0.01).name("半径").onChange(onChange);
  folder.add(params, "threshold", 0, 1, 0.01).name("阈值").onChange(onChange);
  return folder;
};
