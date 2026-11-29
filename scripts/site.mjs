import { mkdir, cp, writeFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const site = join(root, "_site");

await mkdir(join(site, "out"), { recursive: true });
await mkdir(join(site, "demo"), { recursive: true });
await mkdir(join(site, "docs"), { recursive: true });

await cp(join(root, "out/talmo.min.js"), join(site, "out/talmo.min.js"));
await cp(join(root, "out/talmo.min.css"), join(site, "out/talmo.min.css"));
await cp(join(root, "out/size.json"), join(site, "out/size.json"));
await cp(join(root, "demo/index.html"), join(site, "demo/index.html"));
await cp(join(root, "demo/demo.css"), join(site, "demo/demo.css"));
await cp(join(root, "demo/favicon.svg"), join(site, "demo/favicon.svg"));
await cp(join(root, "demo/favicon.svg"), join(site, "favicon.svg"));

const ogPng = join(root, "docs/demo.png");
try {
  await cp(ogPng, join(site, "docs/demo.png"));
  await cp(ogPng, join(site, "og.png"));
} catch {
  /* screenshot may be added after the first build */
}

await writeFile(
  join(site, "index.html"),
  `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Talmo UI</title>
  <link rel="icon" href="./favicon.svg" type="image/svg+xml" />
  <link rel="canonical" href="./demo/" />
  <meta http-equiv="refresh" content="0;url=./demo/" />
  <script>location.replace("./demo/" + location.search + location.hash);</script>
</head>
<body>
  <p><a href="./demo/">Open the Talmo UI demo</a></p>
</body>
</html>
`,
);

await writeFile(join(site, ".nojekyll"), "");
console.log("wrote _site/");
