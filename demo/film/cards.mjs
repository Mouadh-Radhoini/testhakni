// Genere les images du film : titres de partie (PNG transparents) et carte de fin avec le logo.
// node film/cards.mjs <dossier de sortie>
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { CHROME } from '../lib.mjs';

const out = path.resolve(process.argv[2]);
fs.mkdirSync(out, { recursive: true });
const logo = fs.readFileSync(new URL('../../frontend/public/favicon.svg', import.meta.url), 'utf8');
const font = `<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&display=swap" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box} body{font-family:'Plus Jakarta Sans',sans-serif;width:1920px;height:1080px}</style>`;
const titles = { problem: 'The problem', solution: 'The solution', customer: 'Customer', provider: 'Provider', messaging: 'Messaging & notifications', admin: 'Admin', languages: 'Languages & themes' };

const b = await chromium.launch({ executablePath: CHROME });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
for (const [id, text] of Object.entries(titles)) {
  await p.setContent(`${font}<body style="background:transparent">
  <div style="position:absolute;left:96px;bottom:96px;display:flex;align-items:center;gap:18px;padding:18px 34px 18px 22px;border-radius:999px;background:#0f5e4f;color:#fff;box-shadow:0 12px 40px rgba(0,0,0,.25)">
    <div style="width:46px;height:46px;background:#fff;border-radius:50%;display:grid;place-items:center"><div style="width:30px;height:30px">${logo}</div></div>
    <span style="font-size:40px;font-weight:800;letter-spacing:-.5px">${text}</span></div></body>`, { waitUntil: 'networkidle' });
  await p.screenshot({ path: path.join(out, `title-${id}.png`), omitBackground: true });
}
await p.setContent(`${font}<body style="background:linear-gradient(135deg,#0a4539,#0f5e4f 60%,#13705e);display:grid;place-items:center;color:#fff">
  <div style="text-align:center">
    <div style="display:inline-flex;align-items:center;gap:28px">
      <div style="width:150px;height:150px;background:#fff;border-radius:40px;display:grid;place-items:center"><div style="width:110px;height:110px">${logo}</div></div>
      <span style="font-size:120px;font-weight:800;letter-spacing:-3px">teste<span style="color:#f2a33a">hkni</span></span></div>
    <p style="margin-top:40px;font-size:46px;font-weight:500;opacity:.92">The right professional, right around the corner.</p>
  </div></body>`, { waitUntil: 'networkidle' });
await p.screenshot({ path: path.join(out, 'end.png') });
await b.close();
console.log('ok', out);
