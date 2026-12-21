// Hand frames of the story to Blender: node tools/handoff.mjs <outDir> <frame...|a-b>
// Each frame's set is saved as NNNN.glb + NNNN.json for tools/blender_light.py.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
const [outDir, ...spec] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const frames = spec.flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); return m ? Array.from({ length: +m[2] - +m[1] + 1 }, (_, i) => +m[1] + i) : [+x]; });
const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*"); res.setHeader("Access-Control-Allow-Methods", "PUT, OPTIONS"); res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  const m = req.url.match(/^\/save\/(\d{4}\.(glb|json))$/);
  if (req.method !== "PUT" || !m) { res.writeHead(404); return res.end(); }
  const parts = []; req.on("data", (c) => parts.push(c)); req.on("end", () => { fs.writeFileSync(path.join(outDir, m[1]), Buffer.concat(parts)); res.writeHead(200); res.end(); });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const handoff = `http://127.0.0.1:${server.address().port}`;
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/story/index.ts") });
const chromiumOptions = { gl: "swangle" }, browserExecutable = process.env.CHROME || "/usr/bin/google-chrome";
const inputProps = { handoff };
const composition = await selectComposition({ serveUrl, id: "StoryShort", chromiumOptions, browserExecutable, inputProps });
for (const f of frames) {
  await renderStill({ composition, serveUrl, output: path.join(outDir, `three-${String(f).padStart(4, "0")}.png`), frame: f, scale: Number(process.env.HANDOFF_SCALE || 0.25), chromiumOptions, browserExecutable, inputProps, timeoutInMilliseconds: 180000 });
  console.log("handed", f);
}
server.close();
