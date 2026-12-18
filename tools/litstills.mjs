// Render story stills using Blender's light: node tools/litstills.mjs <litDir> <outDir> <scale> <frame...>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
const [litDir, outDir, scale, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const f = path.join(litDir, path.basename(decodeURIComponent(req.url.split("?")[0])));
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const inputProps = { lit: `http://127.0.0.1:${server.address().port}`, litGain: Number(process.env.LIT_GAIN || 1) };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/story/index.ts") });
const chromiumOptions = { gl: "swangle" }, browserExecutable = process.env.CHROME || "/usr/bin/google-chrome";
const composition = await selectComposition({ serveUrl, id: "StoryShort", chromiumOptions, browserExecutable, inputProps });
for (const f of frames) {
  await renderStill({ composition, serveUrl, output: path.join(outDir, `lit-${String(f).padStart(4, "0")}.png`), frame: Number(f), scale: Number(scale), chromiumOptions, browserExecutable, inputProps, timeoutInMilliseconds: 180000 });
  console.log("lit", f);
}
server.close();
