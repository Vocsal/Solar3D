import "@/styles/notify.scss";
import { t } from "@/i18n";

// 自封装的极简 Toast,替换 @ppzp/noty。API 与原 Notify 静态方法保持一致,
// 不需要调用方改动。同时容器结构(.solar-notify > .solar-notify-item)与
// 原 .ppz-noty-item1 类名职责对齐,样式在 @/styles/notify.scss 一并迁移。

const ROOT_CLASS = "solar-notify";
const ITEM_CLASS = "solar-notify-item";
const DEFAULT_DURATION = 5000;

export interface NotifyHandle {
  root: HTMLElement;
  close: () => void;
}

function ensureRoot(): HTMLElement {
  let root = document.querySelector<HTMLElement>(`.${ROOT_CLASS}`);
  if (!root) {
    root = document.createElement("div");
    root.className = ROOT_CLASS;
    document.body.appendChild(root);
  }
  return root;
}

const handles = new Set<NotifyHandle>();

function info(text: string, duration = DEFAULT_DURATION): NotifyHandle {
  const root = ensureRoot();
  const item = document.createElement("div");
  item.className = ITEM_CLASS;
  item.textContent = text;
  root.appendChild(item);

  const handle: NotifyHandle = {
    root: item,
    close: () => {
      if (!item.parentNode) return;
      item.parentNode.removeChild(item);
      handles.delete(handle);
    },
  };
  handles.add(handle);

  if (duration > 0) {
    window.setTimeout(handle.close, duration);
  }
  return handle;
}

export default class Notify {
  static introController(): NotifyHandle {
    return info(t("notify.introController"));
  }

  static initoOritController(): NotifyHandle {
    return info(t("notify.initoOritController"));
  }

  static introFlyController(): NotifyHandle {
    return info(t("notify.introFlyController"));
  }

  static introSyncController(): NotifyHandle {
    return info(t("notify.introSyncController"));
  }

  static introPlanetClick(): NotifyHandle {
    return info(t("notify.introPlanetClick"));
  }

  static close(handle: NotifyHandle): void {
    handle.close();
  }

  static closeAll(): void {
    // 先快照,避免迭代中 h.close() 再调用 handles.delete(h) 的隐式依赖
    [...handles].forEach((h) => h.close());
    handles.clear();
  }
}
