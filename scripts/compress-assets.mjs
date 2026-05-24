// 一次性把 src/assets/textures 下的 jpg/png 压缩为 webp。
// 原文件保留(便于回滚与对照),新文件同名 .webp。已存在 .webp 默认跳过,
// 设置环境变量 FORCE=1 可强制重压。
// satellite 内嵌贴图(panels.png / solarpanel_colour.png)与小 icon(sandeb_logo.png)跳过,
// 详见 docs/OPTIMIZATIONS_PLAN.md §1.3。
import sharp from "sharp";
import { glob } from "glob";
import { dirname, basename, extname, join } from "node:path";
import { access } from "node:fs/promises";

const DEFAULT_QUALITY = 82; // webp 质量,82 ≈ 视觉无损
// 法线/凹凸/specular 等通道数据对量化敏感,用更高质量
const HIGH_QUALITY_PATTERNS = [/normal/i, /bump/i, /specular/i, /topo/i];
const FORCE = process.env.FORCE === "1";

const targets = await glob(["src/assets/textures/**/*.{jpg,jpeg,png}"], {
  ignore: [
    "**/sandeb_logo.png",
    "src/assets/models/satellite/panels.png",
    "src/assets/models/satellite/solarpanel_colour.png",
  ],
});

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

for (const src of targets) {
  const ext = extname(src).toLowerCase();
  const dst = join(dirname(src), `${basename(src, ext)}.webp`);

  if (!FORCE && (await exists(dst))) {
    console.log(`- skip (exists): ${dst}`);
    continue;
  }

  const meta = await sharp(src).metadata();
  const hasAlpha = !!meta.hasAlpha;
  const quality = HIGH_QUALITY_PATTERNS.some((re) => re.test(src))
    ? 95
    : DEFAULT_QUALITY;

  await sharp(src)
    .webp({
      quality,
      alphaQuality: hasAlpha ? 90 : undefined,
    })
    .toFile(dst);

  console.log(`✓ ${src} -> ${dst}  (quality=${quality}, alpha=${hasAlpha})`);
}
