import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig(({ mode }) => ({
  // 与原 Webpack publicPath: "/solar3d/" 严格对应
  base: mode === "production" ? "/solar3d/" : "/",

  resolve: {
    alias: {
      "@": r("./src"),
      // P1 暂保留旧别名,与现有 55 处 `from "src/..."` 兼容;P4 目录重排时统一改为 @/
      src: r("./src"),
    },
  },

  // Vite 8 内部已强制使用 sass 现代 compiler API,无需再显式声明 api 字段
  build: {
    target: "es2022",
    sourcemap: false,
    rollupOptions: {
      input: {
        index: r("./index.html"),
        planet: r("./planet.html"),
        earth: r("./earth.html"),
        satellite: r("./satellite.html"),
      },
    },
  },

  server: {
    host: "localhost",
    port: 6378,
  },

  preview: {
    port: 4173,
  },
}));
