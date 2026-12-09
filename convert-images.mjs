import { mkdir, readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const inputFolders = ["src/assets", "src/assets/webp"];
const outputFolder = "src/assets/webp";

await mkdir(outputFolder, { recursive: true });

const kb = async (file) => Math.round((await stat(file)).size / 1024);
let converted = 0;

for (const folder of inputFolders) {
  for (const file of await readdir(folder)) {
    const ext = path.extname(file).toLowerCase();
    if (![".svg", ".png", ".jpg", ".jpeg"].includes(ext)) continue;

    const input = path.join(folder, file);
    const isSvg = ext === ".svg";

    // Only convert SVGs that contain an embedded photo or bitmap
    if (isSvg && !(await readFile(input, "utf8")).includes("data:image/")) {
      console.log(`Skipped (no embedded photo): ${input}`);
      continue;
    }

    const output = path.join(outputFolder, `${path.parse(file).name}.webp`);

    try {
      // density keeps converted SVGs sharp on high-resolution screens
      await sharp(input, isSvg ? { density: 216 } : {})
        .webp({ quality: 85 })
        .toFile(output);

      console.log(`${input}: ${await kb(input)} KB -> ${await kb(output)} KB`);
      converted++;
    } catch (error) {
      console.log(`Failed: ${input} (${error.message})`);
    }
  }
}

console.log(`Done: ${converted} image(s) saved to ${outputFolder}`);