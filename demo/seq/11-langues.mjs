// 11 Langues : francais, anglais, arabe (de droite a gauche) sur plusieurs pages.
import { role, finish, goto, click, pause, scroll, scrollTop, login } from '../lib.mjs';
import { DEMO } from '../data.mjs';

const lang = (r, short) => r.page.locator('.lang button', { hasText: short });

async function tour(r) {
  await scroll(r, 700, 60, 70);
  await scrollTop(r);
  await click(r, r.page.locator('header a[href="/services"]'), 2500);
  await click(r, r.page.locator('app-service-card a', { hasText: DEMO.service.title }), 2500);
  await click(r, r.page.locator('header a[href="/bookings"]'), 2500);
  await click(r, r.page.locator('header a.brand'), 2000);
}

export async function run() {
  const r = await role('cliente', { auth: await login(DEMO.customer.email) });
  await goto(r, '/');
  await pause(2000);
  await tour(r);                              // francais
  await click(r, lang(r, 'EN'), 2500);
  await tour(r);                              // anglais
  await click(r, lang(r, 'ع'), 2500);
  await tour(r);                              // arabe
  await click(r, lang(r, 'FR'), 2500);
  return finish(r, '11-langues');
}
