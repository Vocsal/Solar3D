import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";
import { visualizer } from "rollup-plugin-visualizer";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// 设 BUILD_REPORT=1 时输出体积报告到 dist/stats.html
const enableBuildReport = process.env.BUILD_REPORT === "1";

export default defineConfig(({ mode }) => ({
  // 与原 Webpack publicPath: "/solar3d/" 严格对应
  base: mode === "production" ? "/solar3d/" : "/",

  resolve: {
    alias: {
      "@": r("./src"),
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
      plugins: enableBuildReport
        ? [
            visualizer({
              filename: "dist/stats.html",
              gzipSize: true,
              brotliSize: true,
            }),
          ]
        : [],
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
