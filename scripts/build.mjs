import { build } from "esbuild";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";

await mkdir("out", { recursive: true });

await build({
  entryPoints: ["src/talmo.js"],
  outfile: "out/talmo.min.js",
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2020",
  legalComments: "none",
});

await build({
  entryPoints: ["src/talmo.css"],
  outfile: "out/talmo.min.css",
  minify: true,
  legalComments: "none",
});

function size(buf) {
  return { raw: buf.length, gzip: gzipSync(buf, { level: 9 }).length };
}
function kb(n) {
  return `${(n / 1024).toFixed(2)} KB`;
}

const js = await readFile("out/talmo.min.js");
const css = await readFile("out/talmo.min.css");
const jsS = size(js);
const cssS = size(css);
const report = {
  js: { min: jsS.raw, gzip: jsS.gzip, minKB: kb(jsS.raw), gzipKB: kb(jsS.gzip) },
  css: { min: cssS.raw, gzip: cssS.gzip, minKB: kb(cssS.raw), gzipKB: kb(cssS.gzip) },
  total: {
    min: jsS.raw + cssS.raw,
    gzip: jsS.gzip + cssS.gzip,
    minKB: kb(jsS.raw + cssS.raw),
    gzipKB: kb(jsS.gzip + cssS.gzip),
  },
};
await writeFile("out/size.json", JSON.stringify(report, null, 2) + "\n");
console.log("talmo.min.js  ", report.js.minKB, "min  ", report.js.gzipKB, "gzip");
console.log("talmo.min.css ", report.css.minKB, "min  ", report.css.gzipKB, "gzip");
console.log("total         ", report.total.minKB, "min  ", report.total.gzipKB, "gzip");
