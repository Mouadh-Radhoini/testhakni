// 03 Le client trouve le service et fait une demande.
import { role, finish, goto, click, type, pause, scroll, login, assertNoError } from '../lib.mjs';
import { DEMO } from '../data.mjs';

export function inDays(n) {
  const d = new Date(Date.now() + n * 86400000);
  return { iso: d.toISOString().slice(0, 10), typed: String(d.getDate()).padStart(2, '0') + String(d.getMonth() + 1).padStart(2, '0') + d.getFullYear() };
}

export async function run() {
  const q = DEMO.request;
  const r = await role('client', { auth: await login(DEMO.customer.email) });
  await goto(r, '/');
  await type(r, r.page.locator('input[name=q]'), 'Débouchage');
  await type(r, r.page.locator('input[name=city]'), 'Tunis');
  await click(r, r.page.locator('form.search button[type=submit]'), 2000);
  await click(r, r.page.locator('app-service-card a', { hasText: DEMO.service.title }), 2000);
  await scroll(r, 300);
  await click(r, r.page.locator('a[href^="/requests/new"]'), 1800);
  await type(r, r.page.locator('#title'), q.title);
  await type(r, r.page.locator('#description'), q.description);
  await type(r, r.page.locator('#address'), q.address);
  await type(r, r.page.locator('#preferredDate'), inDays(2).typed, { clear: false });
  await type(r, r.page.locator('#budget'), q.budget);
  await click(r, r.page.locator('form button[type=submit]'), 2200);
  await assertNoError(r, 'envoi de la demande');
  await pause(1500);
  return finish(r, '03-demande-client');
}
