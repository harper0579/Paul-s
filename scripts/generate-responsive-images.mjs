import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const WIDTHS = [480, 768, 1024, 1200, 1600];
const IMAGE_RE = /\/(?:images|assets\/aistudio)\/[^"'` )}]+\.(?:png|jpe?g|webp|gif|avif)/gi;

const sourceFiles = new Set();
for (const root of [path.join(ROOT, "src"), path.join(ROOT, "index.html")]) {
  const files = fs.statSync(root).isFile()
    ? [root]
    : fs.readdirSync(root, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name));
  for (const file of files) {
    if (!/\.(?:tsx?|html)$/.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const match of text.matchAll(IMAGE_RE)) {
      const relative = match[0].replace(/^\//, "");
      const source = path.join(PUBLIC_DIR, relative);
      if (fs.existsSync(source)) sourceFiles.add(source);
    }
  }
}

async function generate(source) {
  const relative = path.relative(PUBLIC_DIR, source);
  const parsed = path.parse(relative);
  const outputDir = path.join(PUBLIC_DIR, parsed.dir, "optimized");
  fs.mkdirSync(outputDir, { recursive: true });
  const metadata = await sharp(source).metadata();
  const originalWidth = metadata.width ?? 1600;
  const widths = WIDTHS;
  for (const width of widths) {
    const stem = `${parsed.name}-${width}`;
    await sharp(source)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 76, effort: 5 })
      .toFile(path.join(outputDir, `${stem}.webp`));
    await sharp(source)
      .resize({ width, withoutEnlargement: true })
      .avif({ quality: 48, effort: 5 })
      .toFile(path.join(outputDir, `${stem}.avif`));
  }
  console.log(`${relative}: ${widths.join(",")}px`);
}

await Promise.all([...sourceFiles].map(generate));
console.log(`Generated responsive variants for ${sourceFiles.size} referenced images.`);
