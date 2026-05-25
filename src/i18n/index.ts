// 极简 i18n 核心(约 30 行)。无嵌套插值,无 lazy load,适配当前项目语种(zh/en)。
// 未来若文案条数超过 ~300 条,迁移到 i18next 时数据格式兼容,只需替换 t/setLocale 实现。
import zh from "./zh";
import en from "./en";

const DICTS = { zh, en } as const;
export type Lang = keyof typeof DICTS;

const STORAGE_KEY = "solar3d_lang";

const detectInitial = (): Lang => {
  const saved = localStorage.getItem(STORAGE_KEY) as Lang | null;
  if (saved && saved in DICTS) return saved;
  return navigator.language.startsWith("zh") ? "zh" : "en";
};

let current: Lang = detectInitial();

const listeners = new Set<() => void>();

export const getLocale = (): Lang => current;

export const setLocale = (lang: Lang): void => {
  if (lang === current || !(lang in DICTS)) return;
  current = lang;
  localStorage.setItem(STORAGE_KEY, lang);
  listeners.forEach((fn) => fn());
};

export const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

// 点号路径解析;命中字符串返回,否则返回 key 自身便于调试缺译
export const t = (key: string): string => {
  const value = key
    .split(".")
    .reduce<unknown>(
      (o, k) => (o != null && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined),
      DICTS[current],
    );
  return typeof value === "string" ? value : key;
};
