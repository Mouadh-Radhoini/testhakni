// Genere les images de la demo (photos de profil et realisations) en PNG, dans demo/assets.
// Ce sont des illustrations plates aux couleurs de l'app : aucune image telechargee.
import { chromium } from 'playwright';
import { CHROME } from './lib.mjs';

const avatar = (bg, skin, hair, shirt, hairShape) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <rect width="400" height="400" fill="${bg}"/>
  <circle cx="320" cy="80" r="120" fill="#ffffff" opacity=".12"/>
  <path d="M70 400c10-80 60-120 130-120s120 40 130 120Z" fill="${shirt}"/>
  <path d="M170 255h60v45c0 18-60 18-60 0Z" fill="${skin}"/>
  <ellipse cx="200" cy="185" rx="72" ry="84" fill="${skin}"/>
  ${hairShape(hair)}
  <circle cx="174" cy="190" r="7" fill="#2b2b2b"/><circle cx="226" cy="190" r="7" fill="#2b2b2b"/>
  <path d="M178 228q22 16 44 0" fill="none" stroke="#7a3e2b" stroke-width="6" stroke-linecap="round"/>
</svg>`;
const shortHair = (c) => `<path d="M128 180c-6-70 40-100 76-100 44 0 80 30 70 100-10-30-30-50-72-52-40 0-62 20-74 52Z" fill="${c}"/>
  <path d="M150 248q50 40 100 0q-8 34-50 36q-42-2-50-36Z" fill="${c}" opacity=".9"/>`;
const longHair = (c) => `<path d="M124 200c-14-90 30-124 78-124 52 0 90 36 74 124 4 50-2 90-20 110l-8-120c-20-30-60-44-96-40-12 30-18 70-16 160-20-20-22-70-12-110Z" fill="${c}"/>`;
const scarf = (c) => `<path d="M118 210c-10-96 30-132 82-132s92 36 82 132c-6 40-14 70-14 70l-8-96c-10-40-34-62-60-62s-50 22-60 62l-8 96s-8-30-14-70Z" fill="${c}"/>`;

const work = (title, body) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3f1ed"/><stop offset="1" stop-color="#fdf1dd"/></linearGradient></defs>
  <rect width="800" height="600" fill="url(#g)"/>${body}
  <text x="40" y="560" font-family="Segoe UI, sans-serif" font-size="30" font-weight="700" fill="#0f5e4f">${title}</text>
</svg>`;
const pipes = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M120 120h260v160h220" stroke="#9aa5a1" stroke-width="44"/><path d="M120 120h260v160h220" stroke="#c9d1ce" stroke-width="30"/>
  <circle cx="380" cy="120" r="34" fill="#0f5e4f"/><circle cx="380" cy="280" r="34" fill="#0f5e4f"/>
  <path d="M600 280v170" stroke="#9aa5a1" stroke-width="44"/><path d="M600 280v170" stroke="#c9d1ce" stroke-width="30"/>
  <rect x="560" y="440" width="80" height="40" rx="10" fill="#f2a33a" stroke="none"/></g>`;
const heater = `<rect x="300" y="80" width="200" height="380" rx="40" fill="#ffffff" stroke="#0f5e4f" stroke-width="10"/>
  <circle cx="400" cy="200" r="46" fill="#e3f1ed" stroke="#0f5e4f" stroke-width="8"/><path d="M400 200l22-26" stroke="#f2a33a" stroke-width="8" stroke-linecap="round"/>
  <rect x="350" y="300" width="100" height="16" rx="8" fill="#0f5e4f"/><path d="M360 460v60M440 460v60" stroke="#9aa5a1" stroke-width="18" stroke-linecap="round"/>`;
const sink = `<rect x="160" y="300" width="480" height="180" rx="20" fill="#ffffff" stroke="#0f5e4f" stroke-width="10"/>
  <path d="M220 300q180 120 360 0" fill="#e3f1ed" stroke="#0f5e4f" stroke-width="8"/>
  <path d="M400 300V170q0-40 60-40h40" fill="none" stroke="#9aa5a1" stroke-width="22" stroke-linecap="round"/>
  <circle cx="520" cy="130" r="18" fill="#f2a33a"/><path d="M430 200q20 40 0 70" fill="none" stroke="#3fa9e0" stroke-width="10" stroke-linecap="round"/>`;

const images = {
  'nizar.png': avatar('#0f5e4f', '#d9a27c', '#2b1d16', '#f2a33a', shortHair),
  'yasmine.png': avatar('#f2a33a', '#e8b896', '#3a2418', '#0f5e4f', longHair),
  'salma.png': avatar('#3fbf9b', '#c98f6b', '#7b2d4b', '#0a4539', scarf),
  'travaux-canalisation.png': work('Remplacement de canalisations', pipes),
  'travaux-chauffe-eau.png': work("Pose d'un chauffe-eau", heater),
  'travaux-evier.png': work("Réparation d'évier", sink),
};

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();
for (const [name, svg] of Object.entries(images)) {
  const [w, h] = name.startsWith('travaux') ? [800, 600] : [400, 400];
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<body style="margin:0">${svg}</body>`);
  await page.screenshot({ path: new URL('./assets/' + name, import.meta.url).pathname.replace(/^\/(\w:)/, '$1') });
  console.log('assets/' + name);
}
await browser.close();
