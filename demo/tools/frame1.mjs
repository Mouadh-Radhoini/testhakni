// Planche contact d'une video : node tools/frames.mjs <video.webm> [images=12] -> <video>.frame.png
// Affiche aussi la duree. Sert a verifier les videos sans les regarder en entier.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CHROME } from '../lib.mjs';

const file = path.resolve(process.argv[2]);
const n = 1; const at = Number(process.argv[3] || 2);
const b = await chromium.launch({ executablePath: CHROME });
const p = await b.newPage({ viewport: { width: 1920, height: 1200 } });
const html = path.join(path.dirname(file), '.sheet.html');
fs.writeFileSync(html, `<body style="margin:0;background:#222"><video id="v" src="${path.basename(file)}" muted preload="auto"></video>
<canvas id="c" width="1920" height="1080"></canvas></body>`);
await p.goto(pathToFileURL(html).href);
await p.evaluate((a) => (window.__at = a), at);
const info = await p.evaluate(async (n) => {
  const v = document.getElementById('v');
  await new Promise((r) => (v.readyState >= 1 ? r() : (v.onloadedmetadata = r)));
  // les webm de Playwright n'ont pas toujours de duree : on la force en allant a la fin
  if (!isFinite(v.duration)) { v.currentTime = 1e9; await new Promise((r) => (v.ondurationchange = r)); }
  const d = v.duration;
  const c = document.getElementById('c').getContext('2d');
  c.font = 'bold 22px sans-serif';
  for (let i = 0; i < n; i++) {
    const t = Math.min(d - 0.1, window.__at);
    v.currentTime = t;
    await new Promise((r) => (v.onseeked = r));
    const x = (i % 4) * 480, y = Math.floor(i / 4) * 280;
    c.drawImage(v, 0, 0, 1920, 1080);
    c.fillStyle = '#000a'; c.fillRect(x, y, 80, 30); c.fillStyle = '#fff'; c.fillText(t.toFixed(0) + 's', x + 6, y + 22);
  }
  return d;
}, n);
const out = file.replace(/\.webm$/, '.frame.png');
await p.locator('#c').screenshot({ path: out });
console.log(`${path.basename(file)} : ${Math.round(info)} s -> ${out}`);
await b.close();
fs.unlinkSync(html);
