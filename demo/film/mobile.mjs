// Enregistre le site en vue telephone (390x844) pour les scenes de l'histoire.
// node film/mobile.mjs -> videos/final/story/phone-yasmine.webm et phone-nizar.webm
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { CHROME, BASE, ROOT, login, pause } from '../lib.mjs';

const OUT = path.join(ROOT, 'videos', 'final', 'story');
fs.mkdirSync(OUT, { recursive: true });
const SIZE = { width: 390, height: 844 };
const TAP = `(() => { const add = () => { if (document.getElementById('tap')) return;
  const s = document.createElement('style'); s.textContent = '#tap{position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(242,163,58,.45);border:2px solid #f2a33a;pointer-events:none;z-index:2147483647;opacity:0;transition:opacity .2s}';
  document.head.appendChild(s); const t = document.createElement('div'); t.id = 'tap'; document.body.appendChild(t); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
  document.addEventListener('mousemove', (e) => { const t = document.getElementById('tap'); if (t) { t.style.left = e.clientX + 'px'; t.style.top = e.clientY + 'px'; t.style.opacity = 1; } }, true);
})();`;

const browser = await chromium.launch({ executablePath: CHROME });
async function phone(name, email, run) {
  const auth = await login(email);
  const ctx = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: SIZE }, locale: 'fr-FR' });
  await ctx.addInitScript((a) => {
    if (localStorage.getItem('demo.seeded')) return;
    localStorage.setItem('demo.seeded', '1');
    localStorage.setItem('testehkni.lang', 'fr');
    localStorage.setItem('testehkni.theme', 'light');
    localStorage.setItem('lsm.auth', JSON.stringify({ accessToken: a.accessToken, refreshToken: a.refreshToken, user: a.user }));
  }, auth);
  await ctx.addInitScript(TAP);
  const page = await ctx.newPage();
  const t0 = Date.now();
  await run(page, auth);
  const video = page.video();
  await ctx.close();
  await video.saveAs(path.join(OUT, `phone-${name}.webm`));
  await video.delete();
  console.log(name, ((Date.now() - t0) / 1000).toFixed(1), 's');
}
const tap = async (page, loc) => {
  const b = await loc.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 15 });
  await pause(300);
  await loc.click();
};

await phone('yasmine', 'yasmine.bensalah@testehkni.tn', async (page) => {
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await pause(2500);
  const q = page.locator('input[type=search], input[placeholder*="besoin"]').first();
  await tap(page, q);
  await q.pressSequentially('Débouchage', { delay: 120 });
  await pause(600);
  await tap(page, page.getByRole('button', { name: 'Rechercher' }).first());
  await page.waitForLoadState('networkidle');
  await pause(1500);
  await page.mouse.wheel(0, 420);
  await pause(2500);
});

await phone('nizar', 'nizar.haddad@testehkni.tn', async (page, auth) => {
  await page.goto(BASE + '/providers/' + auth.user.id, { waitUntil: 'networkidle' });
  await pause(2500);
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 140); await pause(500); }
  await pause(2000);
});
await browser.close();
