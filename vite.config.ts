import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";
import { visualizer } from "rollup-plugin-visualizer";
import { VitePWA } from "vite-plugin-pwa";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// 设 BUILD_REPORT=1 时输出体积报告到 dist/stats.html
const enableBuildReport = process.env.BUILD_REPORT === "1";

export default defineConfig(({ mode }) => {
  // 与原 Webpack publicPath: "/solar3d/" 严格对应
  const base = mode === "production" ? "/solar3d/" : "/";

  return {
    base,

    resolve: {
      alias: {
        "@": r("./src"),
      },
    },

    plugins: [
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["favicon.jpg", "icon-192.png", "icon-512.png", "icon-maskable.png"],
        manifest: {
          name: "Solar 3D",
          short_name: "Solar3D",
          description: "太阳系 3D 模型可视化",
          theme_color: "#000000",
          background_color: "#000000",
          display: "standalone",
          // 与 base 对齐:dev 用 "/",prod 用 "/solar3d/"
          start_url: base,
          scope: base,
          icons: [
            { src: "icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          // 多入口:globPatterns 含 html,workbox 自动把 dist 内所有 HTML 纳入 precache
          // 并带 hash revision,无需 additionalManifestEntries(后者用 revision: null
          // 会让 HTML 脱离更新失效检测)
          globPatterns: ["**/*.{js,css,html,webp,jpg,png,svg,fbx,glb}"],
          // 单文件 5 MB 上限:足够 cache 已压缩的 webp 与未压缩的 satellite FBX(~4 MB)
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.destination === "image",
              handler: "CacheFirst",
              options: {
                cacheName: "solar3d-textures",
                expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
          ],
        },
      }),
    ],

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
  };
});
