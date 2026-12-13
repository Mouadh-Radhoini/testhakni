// 02 Le prestataire cree un service.
import { role, finish, goto, click, type, select, pause, scroll, login, assertNoError } from '../lib.mjs';
import { DEMO } from '../data.mjs';

export async function run() {
  const s = DEMO.service;
  const r = await role('prestataire', { auth: await login(DEMO.provider.email) });
  await goto(r, '/provider/services');
  await click(r, r.page.locator('a[href="/provider/services/new"]'));
  await type(r, r.page.locator('#title'), s.title);
  await type(r, r.page.locator('#description'), s.description);
  await select(r, r.page.locator('#category'), s.category);
  await type(r, r.page.locator('#city'), s.city);
  await select(r, r.page.locator('#priceType'), s.priceType);
  await type(r, r.page.locator('#price'), s.price);
  await click(r, r.page.locator('form button[type=submit]'), 2200);
  await assertNoError(r, 'creation du service');
  // On ouvre la page publique du service fraichement publie
  await click(r, r.page.locator('a.title', { hasText: s.title }), 2000);
  await scroll(r, 400);
  await pause(1500);
  return finish(r, '02-creation-service');
}
