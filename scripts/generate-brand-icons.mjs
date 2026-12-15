// Run with node scripts/generate-brand-icons.mjs. Outlines keep the tab mark
// independent of the fonts available on the machine that builds it.
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="960" height="960">
  <path fill="#14243b" d="M0 0h96v96H0z"/>
  <g fill="none" stroke="#f8f5eb" stroke-width="7.5">
    <path d="M12 59C20 66 32 62 32 44V36C32 14 10 15 10 34S31 48 32 37"/>
    <path d="M40 32l10-9h1v43"/>
    <path d="M79 66V39M76 20L62 49v1h28"/>
  </g>
  <path fill="#c73820" d="M7 74h82v7H7z"/>
</svg>`);

const raster = size => sharp(svg).resize(size).png().toBuffer();
const sizes = [96, 48, 32, 16];
const images = await Promise.all(sizes.map(raster));
const directory = Buffer.alloc(6 + 16 * images.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(images.length, 4);
let offset = directory.length;
images.forEach((image, index) => {
  const entry = 6 + 16 * index;
  directory[entry] = directory[entry + 1] = sizes[index];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(image.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += image.length;
});
await writeFile("src/app/favicon.ico", Buffer.concat([directory, ...images]));
await writeFile("src/app/apple-icon.png", await raster(180));
