// Outils communs pour enregistrer les videos de demo avec Playwright.
// Chaque role (client, prestataire, admin) a son propre contexte navigateur et sa propre video.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ASSETS = path.join(ROOT, 'demo', 'assets');
export const CHROME =
  process.env.DEMO_CHROME ||
  path.join(process.env.LOCALAPPDATA || '', 'ms-playwright', 'chromium-1255', 'chrome-win64', 'chrome.exe');
export const BASE = process.env.DEMO_BASE || 'http://localhost:4200';
export const API = process.env.DEMO_API || 'http://localhost:8081/api';
export const PASSWORD = 'Demo1234!';
const SIZE = { width: 1920, height: 1080 };

export const pause = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

/** Appel direct a l'API (preparation des donnees, hors camera). */
export async function api(method, url, body, token) {
  const res = await fetch(API + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${text.slice(0, 300)}`);
  return data;
}
export const login = (email, password = PASSWORD) => api('POST', '/auth/login', { email, password });

/** Curseur visible + surlignage de l'element clique, injectes dans chaque page. */
const CURSOR = `
(() => {
  if (window.__demoCursor) return; window.__demoCursor = true;
  const css = \`
    #demo-cursor{position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;
      background:rgba(242,163,58,.35);border:3px solid #f2a33a;box-shadow:0 0 0 2px rgba(255,255,255,.8);
      pointer-events:none;z-index:2147483647;transition:transform .12s ease}
    #demo-cursor.down{transform:scale(.7);background:rgba(242,163,58,.7)}
    .demo-hit{outline:3px solid #f2a33a !important;outline-offset:3px !important;border-radius:8px;transition:outline-color .6s}\`;
  const add = () => {
    if (document.getElementById('demo-cursor')) return;
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    const c = document.createElement('div'); c.id = 'demo-cursor';
    const p = JSON.parse(sessionStorage.getItem('demo.cursor') || '[960,540]');
    c.style.left = p[0] + 'px'; c.style.top = p[1] + 'px';
    document.body.appendChild(c);
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
  document.addEventListener('mousemove', (e) => {
    const c = document.getElementById('demo-cursor'); if (!c) return;
    c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px';
    sessionStorage.setItem('demo.cursor', JSON.stringify([e.clientX, e.clientY]));
  }, true);
  document.addEventListener('mousedown', (e) => {
    document.getElementById('demo-cursor')?.classList.add('down');
    const t = e.target.closest('button,a,input,select,textarea,label,[role=button],[role=menuitem]');
    if (t) { t.classList.add('demo-hit'); setTimeout(() => t.classList.remove('demo-hit'), 700); }
  }, true);
  document.addEventListener('mouseup', () => document.getElementById('demo-cursor')?.classList.remove('down'), true);
})();`;

let browser;
export const opened = new Set();
export async function startBrowser() {
  browser = await chromium.launch({ executablePath: CHROME });
  return browser;
}
export async function stopBrowser() { await browser?.close(); }

/**
 * Ouvre un role. auth = reponse de /auth/login (la personne est deja connectee) ou null.
 * Les options theme/lang fixent l'etat de depart.
 */
export async function role(name, { auth = null, theme = 'light', lang = 'fr' } = {}) {
  const tmp = path.join(ROOT, 'videos', '.tmp');
  fs.mkdirSync(tmp, { recursive: true });
  const context = await browser.newContext({
    viewport: SIZE,
    recordVideo: { dir: tmp, size: SIZE },
    locale: 'fr-FR',
    colorScheme: theme,
  });
  const seed = { auth: auth ? { accessToken: auth.accessToken, refreshToken: auth.refreshToken, user: auth.user } : null, lang, theme };
  await context.addInitScript((s) => {
    if (localStorage.getItem('demo.seeded')) return;
    localStorage.setItem('demo.seeded', '1');
    localStorage.setItem('testehkni.lang', s.lang);
    for (const k of ['theme', 'testehkni.theme', 'lsm.theme']) localStorage.setItem(k, s.theme);
    if (s.auth) localStorage.setItem('lsm.auth', JSON.stringify(s.auth));
  }, seed);
  await context.addInitScript(CURSOR);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const r = { name, context, page, mouse: { x: 960, y: 540 } };
  opened.add(r);
  return r;
}

/** Ferme le role et range sa video dans videos/<sequence>/<nom>.webm */
export async function finish(r, sequence) {
  const video = r.page.video();
  await pause(800);
  await r.context.close();
  opened.delete(r);
  const dir = path.join(ROOT, 'videos', sequence);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, r.name + '.webm');
  await video.saveAs(target);
  await video.delete();
  return target;
}

export async function goto(r, url) {
  await r.page.goto(BASE + url, { timeout: 60000 });
  await r.page.waitForLoadState('networkidle').catch(() => {});
  await pause(1200);
}

/** Deplace le curseur doucement jusqu'au centre de l'element. */
export async function moveTo(r, locator) {
  locator = locator.filter({ visible: true }).first();
  await locator.waitFor({ state: 'visible' });
  await locator.scrollIntoViewIfNeeded();
  await pause(250);
  const box = await locator.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const steps = Math.max(12, Math.round(Math.hypot(x - r.mouse.x, y - r.mouse.y) / 18));
  await r.page.mouse.move(x, y, { steps });
  r.mouse = { x, y };
  return locator;
}

export async function click(r, locator, wait = 1100) {
  await moveTo(r, locator);
  await pause(350);
  await r.page.mouse.down();
  await pause(90);
  await r.page.mouse.up();
  await r.page.waitForLoadState('networkidle').catch(() => {});
  await pause(wait);
}

/** Saisie lettre par lettre. */
export async function type(r, locator, text, { clear = true } = {}) {
  await click(r, locator, 300);
  if (clear) { await r.page.keyboard.press('Control+A'); await r.page.keyboard.press('Delete'); }
  await r.page.keyboard.type(String(text), { delay: 55 });
  await pause(500);
}

export async function select(r, locator, value) {
  locator = await moveTo(r, locator);
  await pause(400);
  await locator.selectOption(value);
  await pause(900);
}

export async function upload(r, trigger, input, file) {
  await moveTo(r, trigger);
  await pause(500);
  await input.setInputFiles(file);
  await r.page.waitForLoadState('networkidle').catch(() => {});
  await pause(1800);
}

/** Defilement lent (roulette), en plusieurs petits pas. */
export async function scroll(r, distance, step = 120, delay = 90) {
  const n = Math.max(1, Math.round(Math.abs(distance) / step));
  for (let i = 0; i < n; i++) {
    await r.page.mouse.wheel(0, Math.sign(distance) * step);
    await pause(delay);
  }
  await pause(800);
}

export async function scrollTop(r) {
  await r.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await pause(1200);
}

/** Leve une erreur lisible si un texte d'erreur apparait a l'ecran. */
export async function assertNoError(r, where) {
  const err = r.page.locator('.alert.error, [role=alert].error');
  if (await err.count()) {
    const txt = (await err.first().innerText()).trim();
    if (txt) throw new Error(`[${r.name}] ${where} : ${txt}`);
  }
}
