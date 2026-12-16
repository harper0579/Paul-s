import fs from "node:fs";
import path from "node:path";

const assetsDir = path.resolve("dist/assets");
const mainChunks = fs
  .readdirSync(assetsDir)
  .filter((file) => /^index-[^/]+\.js$/.test(file));

if (mainChunks.length !== 1) {
  throw new Error(`Expected exactly one main index chunk, found ${mainChunks.length}.`);
}

const mainChunk = mainChunks[0];
const size = fs.statSync(path.join(assetsDir, mainChunk)).size;
const maxSize = 500 * 1024;

console.log(`Main JavaScript chunk: ${mainChunk} (${size.toLocaleString()} bytes)`);
if (size > maxSize) {
  throw new Error(`Main JavaScript chunk exceeds ${maxSize.toLocaleString()} bytes.`);
}
