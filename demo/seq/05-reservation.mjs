// 05 Reservation, suivi, paiement Stripe, avis, puis profil du prestataire mis a jour.
// Deux roles, chacun dans son propre fichier video.
import { role, finish, goto, click, type, select, pause, scroll, scrollTop, login, assertNoError } from '../lib.mjs';
import { DEMO } from '../data.mjs';

const SEQ = '05-reservation-paiement-avis';
const CARD = { number: '4242424242424242', expiry: '1230', cvc: '123' };

async function reloadBooking(r) {
  await r.page.reload();
  await r.page.waitForLoadState('networkidle');
  await pause(1200);
}

export async function run() {
  const client = await role('client', { auth: await login(DEMO.customer.email) });
  const pro = await role('prestataire', { auth: await login(DEMO.provider.email) });
  const btn = (r, text) => r.page.locator('button', { hasText: text });

  // 1. Le client compare les offres et accepte
  await goto(client, '/requests');
  await click(client, client.page.locator('article', { hasText: DEMO.request.title }).locator('a', { hasText: 'Voir les offres' }), 2000);
  await click(client, btn(client, 'Accepter cette offre'), 2500);
  await assertNoError(client, "acceptation de l'offre");
  await client.page.waitForURL(/\/bookings\/[a-f0-9]+/);
  const bookingUrl = new URL(client.page.url()).pathname;
  await pause(1500);

  // 2. Le prestataire voit la reservation et demarre le travail
  await goto(pro, '/provider/services');
  await click(pro, pro.page.locator('header a[href="/bookings"]'), 1800);
  await click(pro, pro.page.locator('article', { hasText: DEMO.request.title }).locator('a', { hasText: 'Voir la réservation' }), 2000);
  await click(pro, btn(pro, 'Démarrer le travail'), 2500);
  await assertNoError(pro, 'demarrage');

  // 3. Le client voit que le travail a commence
  await reloadBooking(client);

  // 4. Le prestataire declare le travail termine
  await click(pro, btn(pro, 'Déclarer le travail terminé'), 2500);
  await assertNoError(pro, 'fin declaree');

  // 5. Le client confirme puis paie avec Stripe
  await reloadBooking(client);
  await click(client, btn(client, 'Confirmer la fin des travaux'), 2500);
  await assertNoError(client, 'confirmation');
  // L'appel a Stripe peut echouer une fois (reseau) : on reessaie
  for (let attempt = 1; ; attempt++) {
    await click(client, btn(client, 'Payer avec Stripe'), 500);
    const ok = await client.page.waitForURL(/checkout\.stripe\.com/, { timeout: 30000, waitUntil: 'commit' }).then(() => true, () => false);
    if (ok) break;
    if (attempt === 3) throw new Error('Stripe Checkout ne s’ouvre pas');
    console.log('nouvel essai de paiement', attempt);
    await pause(3000);
  }
  // Le formulaire Stripe est dans une iframe ; il peut mettre du temps a charger
  const sp = client.page.frameLocator('iframe[src*="elements-inner-habanero"]').first();
  const email = sp.locator('#linkAuthentication-emailInput');
  await email.waitFor({ timeout: 120000 });
  await pause(4000);
  await click(client, sp.getByText('Carte bancaire', { exact: true }).first(), 1500);
  await type(client, sp.locator('#payment-numberInput'), CARD.number);
  await type(client, sp.locator('#payment-expiryInput'), CARD.expiry);
  await type(client, sp.locator('#payment-cvcInput'), CARD.cvc);
  await type(client, sp.locator('#payment-nameInput'), `${DEMO.customer.firstName} ${DEMO.customer.lastName}`);
  await select(client, sp.locator('#payment-countryInput'), 'TN');
  const optIn = sp.locator('#payment-linkOptInInput');
  if (await optIn.isChecked().catch(() => false)) await click(client, optIn, 600);
  // L'e-mail en dernier : saisi trop tot, Stripe le reinitialise pendant son chargement
  for (let i = 0; i < 3 && (await email.inputValue()) !== DEMO.customer.email; i++) {
    await type(client, email, DEMO.customer.email);
    await pause(1500);
  }
  await pause(800);
  await click(client, sp.locator('button[type=submit]'), 500);
  await client.page.waitForURL(/localhost:4200\/payments\/success/, { timeout: 60000, waitUntil: 'commit' });
  await client.page.locator('text=Votre paiement a été confirmé').waitFor({ timeout: 45000 });
  await pause(2500);

  // 6. Avis
  await click(client, client.page.locator('a', { hasText: 'Voir la réservation' }), 2000);
  await scroll(client, 400);
  await select(client, client.page.locator('select[formControlName=rating]'), '5');
  await type(client, client.page.locator('textarea[formControlName=comment]'), DEMO.review.comment);
  await click(client, btn(client, 'Publier l’avis'), 2500);
  await assertNoError(client, 'avis');

  // 7. Profil public du prestataire : avis, note et prestations realisees
  await scrollTop(client);
  await goto(client, '/services');
  await click(client, client.page.locator('app-service-card a', { hasText: DEMO.service.title }), 2000);
  await click(client, client.page.locator('a', { hasText: 'Voir le profil du prestataire' }), 2500);
  await scroll(client, 500, 50, 60);
  await pause(2000);
  await scroll(client, 500, 50, 60);
  await pause(2500);

  // Le prestataire voit sa reservation terminee et payee
  await reloadBooking(pro);
  await pause(1500);
  const files = [await finish(client, SEQ), await finish(pro, SEQ)];
  console.log('reservation', bookingUrl);
  return files;
}
