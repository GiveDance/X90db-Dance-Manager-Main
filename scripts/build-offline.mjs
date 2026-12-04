import { createHash } from "node:crypto";
import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, "out");
const template = await readFile(join(root, "public/sw.js"), "utf8");
const files = [];
const bundledExampleVideos = new Set([
  "examples/pink-venom.mp4",
  "examples/jennie-mantra.mp4",
  "examples/zhang-yixing-mian-sha.mp4",
]);

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path);
    else if (entry.isFile() && !entry.name.startsWith("sw.js")) {
      const outputPath = relative(output, path).split("\\").join("/");
      if (!/\.(?:map|mov|mp4|webm)$/i.test(entry.name) || bundledExampleVideos.has(outputPath)) {
        files.push(path);
      }
    }
  }
}

await collect(output);
files.sort();
if (!files.includes(join(output, "index.html")) || !files.some((path) => path.includes(join("_next", "static")) && path.endsWith(".js"))) {
  throw new Error("The exported application and its runtime bundles must exist before offline packaging.");
}

const hash = createHash("sha256").update(template);
const urls = ["./"];
let bytes = 0;
for (const path of files) {
  const contents = await readFile(path);
  const name = relative(output, path).split("\\").join("/");
  hash.update(name).update("\0").update(contents).update("\0");
  urls.push(`./${name}`);
  bytes += contents.length;
}
const buildId = hash.digest("hex").slice(0, 20);
const worker = template.replace('"__DANCE_BUILD_ID__"', JSON.stringify(buildId)).replace("const PRECACHE = [];", `const PRECACHE = ${JSON.stringify(urls)};`);
if (worker === template || worker.includes("__DANCE_BUILD_ID__") || worker.includes("const PRECACHE = [];")) throw new Error("Offline worker template markers are missing.");
const temporary = join(output, "sw.js.tmp");
await writeFile(temporary, worker);
await rename(temporary, join(output, "sw.js"));
console.log(`Offline build ${buildId}: ${urls.length} resources, ${(bytes / 1024 / 1024).toFixed(1)} MB. Previous working cache is retained during activation.`);
