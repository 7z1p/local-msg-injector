// Builds src/index.js into plugin/index.js with the Vendetta/Bunny/Revenge
// plugin bundle shape: an IIFE whose completion value is the exports object,
// with @vendetta/* imports resolved to the loader-provided `vendetta` global.
//
// Output layout is what the client loaders expect for a folder URL:
//   plugin/manifest.json   (main + sha256 hash of the bundle)
//   plugin/index.js        (bundled script)

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "plugin");
const outFile = resolve(outDir, "index.js");

const vendettaPlugin = {
  name: "vendetta",
  setup(b) {
    b.onResolve({ filter: /^@vendetta\/?/ }, ({ path }) => ({
      path,
      namespace: "vendetta",
    }));
    b.onLoad({ filter: /.*/, namespace: "vendetta" }, ({ path }) => ({
      contents: `module.exports = ${path.slice(1).replace(/\//g, ".")}`,
      loader: "js",
    }));
  },
};

await mkdir(outDir, { recursive: true });

await build({
  entryPoints: [resolve(root, "src/index.js")],
  bundle: true,
  outfile: outFile,
  format: "iife",
  globalName: "$",
  banner: { js: "(()=>{" },
  footer: { js: "return $;})();" },
  target: "esnext",
  minify: false,
  legalComments: "none",
  logLevel: "info",
  plugins: [vendettaPlugin],
});

const code = await readFile(outFile, "utf8");
const hash = createHash("sha256").update(code, "utf8").digest("hex");

const sourceManifest = JSON.parse(await readFile(resolve(root, "manifest.json"), "utf8"));
const outManifest = {
  ...sourceManifest,
  main: "index.js",
  hash,
};
await writeFile(resolve(outDir, "manifest.json"), JSON.stringify(outManifest, null, 2) + "\n");

const size = (code.length / 1024).toFixed(1);
console.log(`built plugin/index.js (${size} KiB) sha256=${hash}`);
