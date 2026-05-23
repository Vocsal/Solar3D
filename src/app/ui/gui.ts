import GUI from "lil-gui";

interface ControlsSwitchOptions {
  target: { controlsType: string };
  controlsList: Record<string, string>;
  onChange: () => void;
}

// 创建太阳系右上角 GUI 面板,提供切换控制器的下拉
export const createControlsSwitchPanel = (options: ControlsSwitchOptions): GUI => {
  const { target, controlsList, onChange } = options;
  const gui = new GUI({ width: 150, title: "控制" });
  gui
    .add(target, "controlsType", Object.values(controlsList))
    .name("控制器")
    .onChange(onChange);
  return gui;
};
