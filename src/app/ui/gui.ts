import GUI from "lil-gui";
import { t, getLocale, setLocale, subscribe, type Lang } from "@/i18n";
import { getControlsLabelMap } from "@/config/controls";

interface ControlsSwitchOptions {
  target: { controlsType: string };
  onChange: () => void;
}

interface BloomFolderOptions {
  params: { strength: number; radius: number; threshold: number };
  onChange: () => void;
}

// 单例 GUI:多次创建会出现多个面板叠加,这里复用同一实例
let sharedGui: GUI | undefined;
const getGui = (): GUI => {
  if (!sharedGui) sharedGui = new GUI({ width: 200, title: t("gui.title") });
  return sharedGui;
};

// 切语言时 lil-gui 不支持动态改 .name(),只能整体 destroy + recreate;
// 这里把构建步骤缓存为 builders,语言切换后顺序回放即可重建出完全等价的 GUI。
// 代价:用户当时展开的 folder 会被重置,影响很小。
type Builder = (gui: GUI) => void;
const builders: Builder[] = [];

const registerBuilder = (builder: Builder): void => {
  builders.push(builder);
  builder(getGui());
};

// 语言切换订阅一次即可,后续每次切换都跑同一段重建逻辑
let i18nSubscribed = false;
const ensureI18nSubscribed = (): void => {
  if (i18nSubscribed) return;
  i18nSubscribed = true;
  subscribe(() => {
    sharedGui?.destroy();
    sharedGui = undefined;
    const gui = getGui();
    builders.forEach((b) => b(gui));
  });
};

// 创建太阳系右上角 GUI 面板,提供切换控制器的下拉
export const createControlsSwitchPanel = (options: ControlsSwitchOptions): GUI => {
  const { target, onChange } = options;
  ensureI18nSubscribed();
  registerBuilder((gui) => {
    // 传入 { 译文: key } 映射:下拉显示译文,选中后赋值 key
    gui
      .add(target, "controlsType", getControlsLabelMap())
      .name(t("gui.controlsType"))
      .onChange(onChange);
  });
  // 语言切换器单独注册(与 controls 同 panel)
  registerBuilder((gui) => {
    const wrapper: { lang: Lang } = { lang: getLocale() };
    gui
      .add(wrapper, "lang", ["zh", "en"])
      .name(t("gui.language"))
      .onChange((value: Lang) => setLocale(value));
  });
  return getGui();
};

// 在共享 GUI 内追加 Bloom 调参 folder
export const createBloomFolder = (options: BloomFolderOptions): void => {
  const { params, onChange } = options;
  ensureI18nSubscribed();
  registerBuilder((gui) => {
    const folder = gui.addFolder(t("gui.bloom.folder"));
    folder.add(params, "strength", 0, 3, 0.01).name(t("gui.bloom.strength")).onChange(onChange);
    folder.add(params, "radius", 0, 1, 0.01).name(t("gui.bloom.radius")).onChange(onChange);
    folder.add(params, "threshold", 0, 1, 0.01).name(t("gui.bloom.threshold")).onChange(onChange);
  });
};
