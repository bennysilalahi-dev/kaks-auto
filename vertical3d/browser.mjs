// Bundles a story and opens it in a headless Chrome with software WebGL.
import { chromium } from 'playwright-core'; import * as esbuild from 'esbuild'; import fs from 'fs'; import http from 'http'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.dirname(fileURLToPath(import.meta.url));
export async function open(story, entry = 'main.js', files = []) { // files: extra files the page may fetch (fonts for the thumbnails)
  const dist = path.join(root, 'dist', `${process.pid}`); fs.mkdirSync(dist, { recursive: true });
  await esbuild.build({ entryPoints: [path.join(root, 'src', entry)], bundle: true, outfile: path.join(dist, 'bundle.js'), format: 'iife', loader: { '.json': 'json' }, alias: { story: path.join(root, 'stories', story) } });
  fs.copyFileSync(path.join(root, 'node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2'), path.join(dist, 'baloo.woff2'));
  for (const f of files) fs.copyFileSync(path.join(root, f), path.join(dist, path.basename(f)));
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><meta charset=utf8><style>@font-face{font-family:Baloo;src:url(baloo.woff2);font-weight:800}body{font:800 20px Baloo}</style>x<script src=bundle.js></script>');
  const type = { '.html': 'text/html', '.js': 'text/javascript' }; const srv = http.createServer((q, r) => { const f = path.join(dist, q.url === '/' ? 'index.html' : path.basename(q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.setDefaultTimeout(0);
  p.on('console', (m) => { if (!/GL Driver Message/.test(m.text())) console.log('[page]', m.text()); }); p.on('pageerror', (e) => { console.error('[page error]', e.stack); process.exitCode = 1; });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.evaluate(() => document.fonts.load('800 60px Baloo').then(() => document.fonts.ready));
  return { page: p, close: async () => { await b.close(); srv.close(); fs.rmSync(dist, { recursive: true, force: true }); } };
}
