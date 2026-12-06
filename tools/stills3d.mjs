// Bundle once and render many stills: node tools/stills.mjs <CompId> <outDir> <scale> <frame...>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const [id, outDir, scale, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts") });
const chromiumOptions = { gl: "swangle" };
const browserExecutable = process.env.CHROME || "/usr/bin/google-chrome";
const composition = await selectComposition({ serveUrl, id, chromiumOptions, browserExecutable });
for (const f of frames) {
  const out = path.join(outDir, `f${String(f).padStart(4, "0")}.png`);
  await renderStill({ composition, serveUrl, output: out, frame: Number(f), scale: Number(scale), chromiumOptions, browserExecutable, timeoutInMilliseconds: 120000 });
  console.log("ok", out);
}
