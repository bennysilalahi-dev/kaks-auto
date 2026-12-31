// node still.mjs <story> <scale> <out.jpg> "<expression>" ...   e.g. "sheet(0,24)", "strip(0,10,24,8)", "frame(90)"
import fs from 'fs'; import { open } from './browser.mjs';
const [, , story, scale, ...jobs] = process.argv; const { page, close } = await open(story, process.env.ENTRY || 'main.js'); await page.evaluate((s) => init(s), +scale);
for (let i = 0; i < jobs.length; i += 2) { const t = Date.now(), d = await page.evaluate(jobs[i + 1]); fs.writeFileSync(jobs[i], Buffer.from(d.split(',')[1], 'base64')); console.log(jobs[i], Date.now() - t, 'ms'); } await close();
