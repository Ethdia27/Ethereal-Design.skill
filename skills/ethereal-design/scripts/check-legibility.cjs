#!/usr/bin/env node
/*
 * check-legibility.cjs: is the text readable on the picture that is really behind it?
 *
 * Contrast tools compare two colours. Here the background is a moving photograph, so this
 * renders the page, hides the text, screenshots what is left, and compares every line of
 * text with the actual pixels under it, scrolling through the page and over several frames.
 *
 *   node check-legibility.cjs <file.html | url> [--sizes 1440x900,390x844] [--frames 2]
 *                             [--click "#open"] [--shots dir] [--json]
 *
 * Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
 * Exit code: 0 clean, 1 problems found, 2 could not run.
 */
'use strict';
const path = require('path');
const fs = require('fs');

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const target = args.find((a, i) => !a.startsWith('--') && !['--sizes', '--frames', '--click', '--shots'].includes(args[i - 1]));
if (!target) { console.error('usage: check-legibility.cjs <file.html | url> [--sizes 1440x900,390x844] [--frames 2] [--click selector] [--shots dir] [--json]'); process.exit(2); }

function playwright() {
  for (const name of ['playwright', 'playwright-core', '@playwright/test']) {
    for (const from of [process.cwd(), __dirname]) {
      try { return require(require.resolve(name, { paths: [from] })); } catch { /* next */ }
    }
    try { return require(name); } catch { /* next */ }
  }
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const url = /^(https?|file):/.test(target) ? target : 'file://' + path.resolve(target);
const sizes = flag('sizes', '1440x900,390x844').split(',').map(s => s.split('x').map(Number));
const frames = Math.max(1, +flag('frames', 2));
const HIDE = '*,*::before,*::after,*::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important;transition:none!important}';

// In the page: every visible line of text in the viewport, with its colour and size.
function collect() {
  const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  px.canvas.width = px.canvas.height = 1;
  const rgba = c => { px.clearRect(0, 0, 1, 1); px.fillStyle = c; px.fillRect(0, 0, 1, 1); return [...px.getImageData(0, 0, 1, 1).data]; };
  const out = [], W = innerWidth, H = innerHeight;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const text = n.data.replace(/\s+/g, ' ').trim(), el = n.parentElement;
    if (!text || !el || el.closest('script,style,noscript,template,svg,option')) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (el.closest(':disabled')) continue; // WCAG exempts inactive controls
    const cs = getComputedStyle(el), size = parseFloat(cs.fontSize);
    let alpha = 1; for (let e = el; e; e = e.parentElement) alpha *= +getComputedStyle(e).opacity;
    const c = rgba(cs.color);
    const hidden = el.closest('[aria-hidden="true"]');
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      const x = Math.max(0, r.left), y = Math.max(0, r.top), w = Math.min(W, r.right) - x, h = Math.min(H, r.bottom) - y;
      if (w < 3 || h < 3 || h < r.height * .6) continue;
      const top = document.elementFromPoint(x + w / 2, y + h / 2);
      if (top && !top.contains(el) && !el.contains(top) && !(top.closest('label') && top.closest('label') === el.closest('label'))) continue; // covered
      const cut = Math.round(Math.max(r.right - W, -r.left));
      out.push({ cut: cut > 2 ? cut : 0, text: text.slice(0, 48), x, y, w, h, size, color: c.slice(0, 3), alpha: alpha * c[3] / 255,
        large: size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700),
        decor: !!hidden && !hidden.parentElement.closest('[aria-label]') });
    }
  }
  return out;
}
function layout() {
  const small = [];
  for (const el of document.querySelectorAll('button,select,textarea,input:not([type=hidden]),[role=button],a[href]')) {
    if (!el.checkVisibility({ opacityProperty: false, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect();
    if (getComputedStyle(el).display === 'inline') continue; // links inside sentences are exempt
    if (r.height < 43.5 || r.width < 24) small.push(`${el.tagName.toLowerCase()} "${(el.innerText || el.getAttribute('aria-label') || el.labels?.[0]?.innerText || el.name || '').trim().slice(0, 30)}" is ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return { small, wide: document.documentElement.scrollWidth - innerWidth, height: document.documentElement.scrollHeight };
}
// In a blank page: contrast of each line against its pixels, worst 5% first.
async function measure({ png, lines }) {
  const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
  const cx = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0);
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const L = (r, g, b) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
  return lines.map(t => {
    const d = cx.getImageData(Math.round(t.x), Math.round(t.y), Math.max(1, Math.round(t.w)), Math.max(1, Math.round(t.h))).data, rs = [];
    const step = 4 * Math.max(1, Math.floor(d.length / 4 / 4000));
    for (let i = 0; i < d.length; i += step) {
      const mix = k => t.color[k] * t.alpha + d[i + k] * (1 - t.alpha);
      const a = L(mix(0), mix(1), mix(2)), b = L(d[i], d[i + 1], d[i + 2]);
      rs.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05));
    }
    rs.sort((a, b) => a - b);
    return rs[Math.floor(rs.length * .05)];
  });
}

(async () => {
  const { chromium } = playwright();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
    .catch(e => { console.error('Could not start Chromium: ' + e.message.split('\n')[0]); process.exit(2); });

  const runs = await Promise.all(sizes.map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height } });
    const lab = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2600); // let entrances finish
    if (flag('click')) { await page.click(flag('click')); await page.waitForTimeout(1200); }
    const info = await page.evaluate(layout);
    const worst = new Map();
    const stops = flag('click') ? 1 : Math.min(14, Math.ceil(info.height / (height * .85)));
    for (let s = 0; s < stops; s++) {
      if (stops > 1) { await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), Math.round(s * height * .85)); await page.waitForTimeout(350); }
      const lines = await page.evaluate(collect);
      const style = await page.addStyleTag({ content: HIDE });
      for (let f = 0; f < frames; f++) {
        if (f) await page.waitForTimeout(500);
        const png = (await page.screenshot()).toString('base64');
        (await lab.evaluate(measure, { png, lines })).forEach((c, i) => {
          const t = lines[i], k = t.text + '|' + Math.round(t.size), was = worst.get(k);
          if (!was || c < was.contrast) worst.set(k, { ...t, contrast: c });
        });
      }
      await style.evaluate(n => n.remove());
      if (flag('shots')) {
        fs.mkdirSync(flag('shots'), { recursive: true });
        await page.screenshot({ path: path.join(flag('shots'), `${path.basename(target).replace(/\W+/g, '-')}-${width}-${s}.png`) });
      }
    }
    const all = [...worst.values()].sort((a, b) => a.contrast - b.contrast), need = t => t.large ? 3 : 4.5;
    return {
      size: `${width}x${height}`, lines: all.length, errors,
      fails: all.filter(t => !t.decor && t.contrast < need(t)).map(t => ({ text: t.text, contrast: +t.contrast.toFixed(2), need: need(t), px: t.size })),
      clipped: all.filter(t => t.cut && !t.decor).map(t => `"${t.text}" runs ${t.cut}px past the screen edge`),
      decorative: all.filter(t => t.decor && t.contrast < 3).map(t => ({ text: t.text, contrast: +t.contrast.toFixed(2) })),
      tiny: all.filter(t => !t.decor && t.size < 13).map(t => `"${t.text}" is ${t.size}px`),
      small: info.small, overflow: Math.max(0, info.wide)
    };
  }));
  await browser.close();

  let bad = 0;
  if (args.includes('--json')) console.log(JSON.stringify(runs, null, 2));
  for (const r of runs) {
    const n = r.fails.length + r.tiny.length + r.small.length + r.clipped.length + r.errors.length + (r.overflow ? 1 : 0);
    bad += n;
    if (args.includes('--json')) continue;
    console.log(`\n${r.size}  ${n ? n + ' problem(s)' : 'clean'}, ${r.lines} text runs measured`);
    r.errors.forEach(e => console.log(`  script error   ${e}`));
    if (r.overflow) console.log(`  overflow       page is ${r.overflow}px wider than the screen`);
    r.fails.forEach(f => console.log(`  contrast ${f.contrast.toFixed(2).padStart(5)}  needs ${f.need}  ${Math.round(f.px)}px  "${f.text}"`));
    r.clipped.forEach(t => console.log(`  clipped        ${t}`));
    r.tiny.forEach(t => console.log(`  too small      ${t}`));
    r.small.forEach(t => console.log(`  tap target     ${t}`));
    r.decorative.forEach(t => console.log(`  (decorative, ${t.contrast.toFixed(2)}, not counted)  "${t.text}"`));
  }
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
