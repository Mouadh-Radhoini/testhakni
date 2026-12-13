// 08 Notifications : toutes les notifications de chaque role, et le bouton « Ouvrir ».
import { role, finish, goto, click, pause, scroll, scrollTop, login } from '../lib.mjs';
import { DEMO } from '../data.mjs';

const SEQ = '08-notifications';

async function show(name, email, openText) {
  const r = await role(name, { auth: await login(email) });
  await goto(r, '/');
  await pause(1200);
  await click(r, r.page.locator('a.bell'), 2500);
  await scroll(r, 600, 40, 90);
  await pause(1200);
  await scrollTop(r);
  if (openText) {
    const card = r.page.locator('article', { hasText: openText }).first();
    await click(r, card.locator('a', { hasText: /Ouvrir|Voir les signalements/ }), 3000);
  }
  await pause(1200);
  return finish(r, SEQ);
}

export async function run() {
  return [
    // prestataire : nouvelle demande, offre acceptee, paiement confirme, avis recu, invitation
    await show('prestataire', DEMO.provider.email, 'Vous avez reçu un avis'),
    // cliente : nouvelle offre, reservation mise a jour, paiement confirme
    await show('cliente', DEMO.customer.email, 'Nouvelle offre'),
    // admin : 3 signalements
    await show('admin', 'admin@testehkni.tn', '3 signalements'),
    // prestataire modere : decision de moderation
    await show('prestataire-modere', 'ahmed.prestataire@testehkni.tn', 'Décision de modération'),
  ];
}
