// 控制器类型枚举与运动周期缩放策略

export const controlsList = {
  orbit: "轨道",
  fly: "飞行",
  sync: "地球同步卫星",
} as const;

export type ControlsType = (typeof controlsList)[keyof typeof controlsList];

export const defaultControls: ControlsType = controlsList.sync;

// 同步卫星视角下时间走得慢一点,行星运动比例不同于其他控制器
export const periodScaleGenerator = (type: string): number => {
  if (type === controlsList.sync) return 1 / 100;
  return 1 / 1000;
};

export const periodScale = periodScaleGenerator(defaultControls);
