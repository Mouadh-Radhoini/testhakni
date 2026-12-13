// 10 Mode sombre et mode clair sur plusieurs pages (cliente connectee).
import { role, finish, goto, click, pause, scroll, scrollTop, login } from '../lib.mjs';
import { DEMO } from '../data.mjs';

const toggle = (r) => r.page.locator('button.icon-btn[aria-label*="mode"]');

export async function run() {
  const r = await role('cliente', { auth: await login(DEMO.customer.email) });
  await goto(r, '/');
  await pause(1500);
  await click(r, toggle(r), 2500);           // sombre
  await scroll(r, 900, 60, 70);
  await scrollTop(r);
  await click(r, r.page.locator('header a[href="/services"]'), 2500);
  await scroll(r, 500, 60, 70);
  await click(r, r.page.locator('app-service-card a', { hasText: DEMO.service.title }), 2500);
  await click(r, r.page.locator('a', { hasText: 'Voir le profil du prestataire' }), 2500);
  await scroll(r, 600, 60, 70);
  await scrollTop(r);
  await click(r, r.page.locator('header a[href="/requests"]'), 2500);
  await click(r, r.page.locator('header a[href="/messages"]'), 2500);
  await click(r, toggle(r), 2500);           // retour au clair
  await click(r, r.page.locator('header a[href="/services"]'), 2000);
  await click(r, toggle(r), 2500);           // et de nouveau sombre
  await click(r, toggle(r), 2000);           // puis clair
  return finish(r, '10-mode-sombre-clair');
}
