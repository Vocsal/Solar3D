// 中文字典。结构与 en.ts 对齐;新增 key 时两边同步,避免缺译回退到 key 字符串。
export default {
  panel: {
    title: "介绍",
  },
  notify: {
    introController: "切换使用不同控制器",
    initoOritController: "轨道控制器：通过鼠标拖拽查看不同角度",
    introFlyController: "飞行控制器：通过键盘W/S/A/D和鼠标进行飞行",
    introSyncController: "地球同步卫星：体验不一样的视角",
    introPlanetClick: "点击星体可展示相关信息",
  },
  gui: {
    title: "控制",
    controlsType: "控制器",
    language: "语言",
    bloom: {
      folder: "Bloom",
      strength: "强度",
      radius: "半径",
      threshold: "阈值",
    },
    planet: {
      title: "控制器",
      controlsType: "控制",
      planetName: "行星选择",
    },
  },
  controls: {
    orbit: "轨道",
    fly: "飞行",
    sync: "同步卫星",
  },
};
