// 09 Tableau de bord admin : chiffres, utilisateurs (filtres, recherche), services, avis, signalements, reservations et paiements.
import { role, finish, goto, click, type, select, pause, scroll, scrollTop, login } from '../lib.mjs';

const nav = (r, key) => r.page.locator(`a[href="/admin/${key}"]`).first();

export async function run() {
  const r = await role('admin', { auth: await login('admin@testehkni.tn') });
  await goto(r, '/admin/dashboard');
  await pause(2500);
  await scroll(r, 700, 40, 90);
  await pause(1500);
  await scrollTop(r);

  // Utilisateurs : prestataires, clients, recherche
  await click(r, nav(r, 'users'), 2500);
  await select(r, r.page.locator('select').nth(0), 'PROVIDER');
  await pause(1500);
  await select(r, r.page.locator('select').nth(0), 'CUSTOMER');
  await pause(1500);
  await select(r, r.page.locator('select').nth(0), '');
  await type(r, r.page.locator('input[type=search]'), 'Haddad');
  await pause(2000);
  await type(r, r.page.locator('input[type=search]'), '', { clear: true });
  await scroll(r, 500, 40, 90);
  await scrollTop(r);

  // Services, avis, signalements, reservations et paiements
  for (const key of ['services', 'reviews', 'reports', 'bookings']) {
    await click(r, nav(r, key), 2500);
    await scroll(r, 500, 40, 90);
    await pause(1000);
    await scrollTop(r);
  }
  await select(r, r.page.locator('select').nth(0), 'PAID');
  await pause(2500);
  await select(r, r.page.locator('select').nth(0), '');
  await pause(1500);
  return finish(r, '09-tableau-de-bord-admin');
}
