// 控制器类型枚举与运动周期缩放策略。
// 这里只暴露稳定的 key("orbit"/"fly"/"sync");label 由 i18n 在渲染时翻译,
// 避免 controlsType 的运行时比较随语言切换而失效。
import { t } from "@/i18n";

export const controlsList = {
  orbit: "orbit",
  fly: "fly",
  sync: "sync",
} as const;

export type ControlsType = (typeof controlsList)[keyof typeof controlsList];

export const defaultControls: ControlsType = controlsList.sync;

// 周期被乘以该系数；系数越小 → 周期越短 → 模拟运动越快。
// planets.ts 传下来的周期是【真实毫秒】(小时 × 3.6e6)，因此本系数的倒数就是模拟时间流速。
// 参考：地球自转 23.9 h，sync 下渲染耗时 = 23.9 × 3.6e6 / 6000 ≈ 14.3 s 一圈。
const PERIOD_SCALE_SYNC = 1 / 6000; // 同步卫星视角：模拟时间流速 6000×（适合细看）
const PERIOD_SCALE_FREE = 1 / 60000; // 自由视角：模拟时间流速 60000×（适合俯瞰）

// 同步卫星视角下时间走得慢一点,行星运动比例不同于其他控制器
export const periodScaleGenerator = (type: string): number =>
  type === controlsList.sync ? PERIOD_SCALE_SYNC : PERIOD_SCALE_FREE;

export const periodScale = periodScaleGenerator(defaultControls);

// 给 GUI 下拉用:返回 { 显示文案: key } 映射,语言切换后调用即可拿最新译文
export const getControlsLabelMap = (): Record<string, ControlsType> => ({
  [t("controls.orbit")]: controlsList.orbit,
  [t("controls.fly")]: controlsList.fly,
  [t("controls.sync")]: controlsList.sync,
});
