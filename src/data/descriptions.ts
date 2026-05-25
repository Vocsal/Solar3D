import type { PlanetName } from "@/types/planet";
import { getLocale } from "@/i18n";
import { descriptions as zh, type DescriptionItem } from "./descriptions.zh";
import { descriptions as en } from "./descriptions.en";

export type { DescriptionItem };

// 按当前 locale 返回对应语言的 descriptions。每次调用都读 getLocale,
// 保证语言切换后下一次取值即新值;调用方再触发 panel.update 即可刷新 UI。
export const getDescriptions = (): Record<PlanetName, DescriptionItem[]> =>
  getLocale() === "zh" ? zh : en;

// 向后兼容:仍可 `import { descriptions } from "@/data/descriptions"` 拿到当前语言的字典。
// 注:这是 getter 形式,读取时计算,不是模块加载期快照。
export const descriptions = new Proxy({} as Record<PlanetName, DescriptionItem[]>, {
  get: (_t, prop: string) => getDescriptions()[prop as PlanetName],
  ownKeys: () => Reflect.ownKeys(getDescriptions()),
  getOwnPropertyDescriptor: (_t, prop: string) => ({
    enumerable: true,
    configurable: true,
    value: getDescriptions()[prop as PlanetName],
  }),
});
