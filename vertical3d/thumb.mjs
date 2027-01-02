// node thumb.mjs <story> <scale> <out.jpg|png> [layer]     scale 2 = 2160x3840 (what YouTube asks for a Shorts thumbnail)
import fs from 'fs'; import { open } from './browser.mjs';
const [, , story, scale, out, layer = 'all'] = process.argv; const { page, close } = await open(story, 'thumb.js', fs.readdirSync(new URL('./fonts', import.meta.url)).filter((f) => f.endsWith('.ttf')).map((f) => `fonts/${f}`));
const d = await page.evaluate(([s, l, png]) => thumb(s, l, png), [+scale, layer, out.endsWith('.png')]); fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await close();
