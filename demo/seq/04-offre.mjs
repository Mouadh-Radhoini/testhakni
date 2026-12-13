// 04 Le prestataire voit la demande (cloche + « Demandes des clients ») et envoie une offre.
import { role, finish, goto, click, type, pause, login, assertNoError } from '../lib.mjs';
import { DEMO } from '../data.mjs';
import { inDays } from './03-demande.mjs';

export async function run() {
  const o = DEMO.offer;
  const r = await role('prestataire', { auth: await login(DEMO.provider.email) });
  await goto(r, '/provider/services');
  await pause(1000);
  await click(r, r.page.locator('a.bell'), 2000);
  await click(r, r.page.locator('article, li, .card', { hasText: DEMO.request.title }).locator('a', { hasText: 'Ouvrir' }), 2000);
  const card = r.page.locator('article', { hasText: DEMO.request.title });
  await click(r, card.locator('button', { hasText: 'Faire une offre' }), 1200);
  await type(r, card.locator('input[formControlName=price]'), o.price);
  await type(r, card.locator('input[formControlName=proposedDate]'), inDays(2).typed, { clear: false });
  await type(r, card.locator('textarea[formControlName=description]'), o.description);
  await click(r, card.locator('button', { hasText: 'Envoyer l’offre' }), 2200);
  await assertNoError(r, "envoi de l'offre");
  await click(r, r.page.locator('a[href="/provider/offers"]'), 2000);
  await pause(1500);
  return finish(r, '04-offre-prestataire');
}
