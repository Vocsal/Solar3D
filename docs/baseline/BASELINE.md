# 视觉与体积回归基线

> 重构前(Webpack 5 + three r128 + lodash 全量)产物的快照,用于 P2a / P2b / P9 阶段对比。

- 构建时间:2026-05-22
- Node 版本:v22.22.3(用 `NODE_OPTIONS=--openssl-legacy-provider` 兼容旧 Webpack)
- 包管理器:yarn 1.22.22
- 命令:`NODE_OPTIONS=--openssl-legacy-provider yarn build`
- Git 提交:见 `git log` 当前 HEAD

## 产物体积(`dist/` 总大小:5.4 MB)

| 类型 | 文件 | 体积 |
| --- | --- | --- |
| JS | js/commons.{hash}.js | 706 KiB(含 three + lodash 全量) |
| JS | js/index.{hash}.js | 21 KiB |
| JS | js/planets.{hash}.js | 4 KiB |
| JS | js/earth.{hash}.js | 3 KiB |
| JS | js/satellite.{hash}.js | 2 KiB |
| JS | js/runtime.{hash}.js | 1 KiB |
| CSS | css/index.{hash}.css | 7.5 KiB |
| CSS | css/commons.{hash}.css | 57 B |
| HTML | index.html / earth.html / planets.html / satellite.html | 各约 600 B |

## 入口体积(gzip 前)

| 入口 | 总和 |
| --- | --- |
| index | 735 KiB |
| planets | 711 KiB |
| earth | 710 KiB |
| satellite | 709 KiB |

## 产物 HTML 名

注意:原 Webpack 产出的是 `planets.html`(**复数**),重构后按方案统一为 `planet.html`(单数,与目录 `examples/planet/` 对齐)。
若服务端 nginx / 外部链接硬编码了 `planets.html`,P8 上线前需同步修改。

## 视觉基线截图

视觉基线源:**线上生产环境** `https://www.code01.cc/solar3d/`(对应当前 master,即重构前状态)。

需截取的 4 张图(存到 `docs/baseline/` 下):

| URL | 截图文件名 |
| --- | --- |
| https://www.code01.cc/solar3d/ | `home.png` |
| https://www.code01.cc/solar3d/earth.html | `earth.png` |
| https://www.code01.cc/solar3d/planets.html | `planet.png`(URL 是复数 planets,保存为单数 planet,与重构后产物名对齐) |
| https://www.code01.cc/solar3d/satellite.html | `satellite.png` |

截图要求:
- 不开 dat.GUI 面板,保持默认相机视角
- 等画面稳定后再截
- 与后续 P2a / P2b 截图取相同分辨率,便于像素级对比
