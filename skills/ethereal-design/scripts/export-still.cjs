#!/usr/bin/env node
/*
 * export-still.cjs: render one frame of a scene to an image file.
 * For native apps, social cards, email headers, posters and video first frames.
 *
 *   node export-still.cjs --scene trails --mood ember --size 1170x2532 --out splash.png
 *        [--focus "0.5 0.45"] [--time 40] [--scale 1] [--still 0]
 *        [--photo picture.jpg --angle 20 --radius 0.3 --tone 0.8 --ghost 0.5]   (scene photo)
 *        [--css my-tokens.css]                                                   (your own mood)
 *
 * .jpg/.jpeg gives a JPEG, anything else a PNG. Needs Playwright with Chromium.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const a = process.argv.slice(2), o = {};
for (let i = 0; i < a.length; i += 2) {
  if (!/^--\w+$/.test(a[i]) || a[i + 1] === undefined) { console.error('usage: export-still.cjs --scene trails --mood ember --size 1170x2532 --out splash.png'); process.exit(2); }
  o[a[i].slice(2)] = a[i + 1];
}
let pw;
for (const from of [process.cwd(), __dirname]) { try { pw = pw || require(require.resolve('playwright', { paths: [from] })); } catch { /* next */ } }
try { pw = pw || require('playwright'); } catch { console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium'); process.exit(2); }

const [width, height] = (o.size || '1600x1000').split('x').map(Number);
const out = path.resolve(o.out || 'still.png'), assets = path.join(__dirname, '..', 'assets');
const scene = o.photo ? 'photo' : o.scene || 'crowd';
const data = { focus: o.focus, time: o.time, scale: o.scale, angle: o.angle, radius: o.radius, tone: o.tone, ghost: o.ghost, pixels: width * height };
if (o.photo) data.src = `data:image/${/\.png$/i.test(o.photo) ? 'png' : /\.webp$/i.test(o.photo) ? 'webp' : 'jpeg'};base64,` + fs.readFileSync(o.photo).toString('base64');

(async () => {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  await p.setContent(`<!doctype html><html data-mood="${o.mood || 'stillness'}"><body style="margin:0"><div class="eth-scene" id="s"></div></body></html>`);
  await p.addStyleTag({ path: path.join(assets, 'ethereal.css') });
  if (o.css) await p.addStyleTag({ path: o.css });
  await p.addScriptTag({ path: path.join(assets, 'ethereal.js') });
  await p.evaluate(({ scene, data, still }) => { const s = Ethereal.mount(document.getElementById('s'), { scene, ...data }); s.still(still); }, { scene, data, still: +(o.still || 0) });
  await p.waitForSelector('#s[data-ethereal-ready]', { timeout: 45000 });
  await p.waitForTimeout(300);
  await p.screenshot(/\.jpe?g$/i.test(out) ? { path: out, type: 'jpeg', quality: 88 } : { path: out });
  await b.close();
  console.log(`${out}  ${width}x${height}`);
})().catch(e => { console.error(e.message); process.exit(1); });
