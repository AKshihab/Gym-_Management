// Downloads the curated photos listed in image-sources.json, crops and converts them,
// checks each file, copies it into public/images and writes docs/image-credits.md.
// Run: node scripts/fetch-images.mjs [--only <name>]
import { mkdtemp, readFile, writeFile, mkdir, copyFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const { images } = JSON.parse(await readFile(path.join(root, "scripts/image-sources.json"), "utf8"));
const work = await mkdtemp(path.join(tmpdir(), "nfg-images-"));
const MAX = 440 * 1024;
const dims = {};
const onlyAt = process.argv.indexOf("--only");
const only = onlyAt === -1 ? undefined : process.argv[onlyAt + 1];
const wanted = onlyAt === -1 ? images : images.filter((i) => i.name === only);
if (wanted.length === 0) throw new Error(`No image named ${only}`);

for (const img of wanted) {
  const url = img.imageUrl ?? `https://images.pexels.com/photos/${img.pexelsId}/pexels-photo-${img.pexelsId}.jpeg?auto=compress&cs=tinysrgb&w=${Math.max(img.width, 1600) * 1.5}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${img.name}: HTTP ${res.status}`);
  const input = Buffer.from(await res.arrayBuffer());

  const position = img.position === "attention" ? sharp.strategy.attention : img.position;
  let quality = img.format === "jpg" ? 78 : 72;
  let out;
  for (;;) {
    let pipe = sharp(input).rotate().resize({ width: img.width, height: img.height ?? undefined, fit: "cover", position });
    pipe = img.format === "jpg" ? pipe.jpeg({ quality, mozjpeg: true }) : pipe.webp({ quality, effort: 5 });
    out = await pipe.toBuffer({ resolveWithObject: true });
    if (out.data.length < 12 * 1024 && quality < 92) quality += 8; // fog and flat tones compress below the 10 KB floor
    else if (out.data.length > MAX && quality > 40) quality -= 6;
    else break;
  }
  const head = out.data.subarray(0, 12);
  const ok = img.format === "jpg" ? head[0] === 0xff && head[1] === 0xd8 : head.toString("latin1", 0, 4) === "RIFF" && head.toString("latin1", 8, 12) === "WEBP";
  if (!ok) throw new Error(`${img.name}: unexpected file header`);
  if (out.data.length < 10 * 1024 || out.data.length > 450 * 1024) throw new Error(`${img.name}: ${out.data.length} bytes is out of range`);

  const file = `${img.name}.${img.format}`;
  const tmp = path.join(work, `${img.group}-${file}`);
  await writeFile(tmp, out.data);
  const destDir = path.join(root, "public/images", img.group);
  await mkdir(destDir, { recursive: true });
  await copyFile(tmp, path.join(destDir, file));
  dims[`/images/${img.group}/${file}`] = [out.info.width, out.info.height];
  console.log(`${img.group}/${file}`.padEnd(34), `${out.info.width}x${out.info.height}`.padEnd(10), `${Math.round((await stat(tmp)).size / 1024)} KB q${quality}`);
}

const rows = images.map((i) => `| \`/images/${i.group}/${i.name}.${i.format}\` | ${i.alt} | ${i.photographer} | [${i.source ?? "Pexels"}](${i.url}) |`);
await writeFile(
  path.join(root, "docs/image-credits.md"),
  `# Image credits\n\nSite photos come from [Pexels](https://www.pexels.com/license/) and [Unsplash](https://unsplash.com/license), free to use. Photographers are credited below with thanks.\nRegenerate with \`node scripts/fetch-images.mjs\` after editing \`scripts/image-sources.json\`.\n\n| File | Shows | Photographer | Source |\n|---|---|---|---|\n${rows.join("\n")}\n`,
);
await writeFile(path.join(work, "dimensions.json"), JSON.stringify(dims, null, 1));
console.log("dimensions:", path.join(work, "dimensions.json"));
