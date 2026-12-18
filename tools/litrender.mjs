// Render a frame range of the story with Blender's light: node tools/litrender.mjs <litDir> <out.mp4> <a-b>
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
const [litDir, out, range] = process.argv.slice(2);
const [a, b] = range.split("-").map(Number);
const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const f = path.join(litDir, path.basename(decodeURIComponent(req.url.split("?")[0])));
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const inputProps = { lit: `http://127.0.0.1:${server.address().port}`, litGain: Number(process.env.LIT_GAIN || 1) };
const serveUrl = await bundle({ entryPoint: path.resolve("src/story/index.ts") });
const chromiumOptions = { gl: "swangle" }, browserExecutable = process.env.CHROME || "/usr/bin/google-chrome";
const composition = await selectComposition({ serveUrl, id: "StoryShort", chromiumOptions, browserExecutable, inputProps });
await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out, frameRange: [a, b], muted: true, crf: 18, inputProps, chromiumOptions, browserExecutable,
  concurrency: Number(process.env.CONC || 2), timeoutInMilliseconds: 180000, onProgress: ({ renderedFrames }) => { if (renderedFrames % 20 === 0) console.log("frames", renderedFrames); } });
console.log("done", out);
server.close();
