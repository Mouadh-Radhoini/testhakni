// 06 Messagerie : la cliente invite un prestataire (sans demande de travail), il accepte, ils echangent.
import { role, finish, goto, click, type, pause, login, assertNoError } from '../lib.mjs';
import { DEMO } from '../data.mjs';

const SEQ = '06-messagerie';
const SALMA = 'salma.cliente@testehkni.tn';
const CHAT = [
  ['client', "Bonjour Nizar, j'aimerais faire remplacer le chauffe-eau de mon appartement à l'Ariana. Seriez-vous disponible la semaine prochaine ?"],
  ['pro', 'Bonjour Salma, avec plaisir. Quelle est la capacité de votre chauffe-eau actuel, et est-il au gaz ou électrique ?'],
  ['client', "C'est un modèle électrique de 80 litres, installé dans la salle de bain."],
  ['pro', 'Parfait. Je peux passer mardi matin pour un devis gratuit, puis faire la pose dans la journée.'],
];

async function send(r, text) {
  await type(r, r.page.locator('#msg'), text);
  await click(r, r.page.locator('form.composer button[type=submit]'), 2200);
}

export async function run() {
  const client = await role('client', { auth: await login(SALMA) });
  const pro = await role('prestataire', { auth: await login(DEMO.provider.email) });

  // 1. La cliente trouve le prestataire et l'ajoute a ses contacts
  await goto(client, '/services');
  await click(client, client.page.locator('app-service-card a', { hasText: DEMO.service.title }), 2000);
  await click(client, client.page.locator('a', { hasText: 'Voir le profil du prestataire' }), 2500);
  await click(client, client.page.locator('app-contact-button button', { hasText: 'Ajouter aux contacts' }), 2500);
  await assertNoError(client, 'invitation');

  // 2. Le prestataire recoit l'invitation et l'accepte
  await goto(pro, '/provider/services');
  await click(pro, pro.page.locator('a.bell'), 2000);
  await click(pro, pro.page.locator('.user-btn'), 1000);
  await click(pro, pro.page.locator('a[role=menuitem][href="/contacts"]'), 2000);
  const card = pro.page.locator('article, li, .card', { hasText: 'Salma' }).last();
  await click(pro, card.locator('button', { hasText: 'Accepter' }), 2200);
  await assertNoError(pro, 'acceptation du contact');

  // 3. La cliente ecrit en premier
  await client.page.reload();
  await client.page.waitForLoadState('networkidle');
  await pause(1500);
  await click(client, client.page.locator('app-contact-button button', { hasText: 'Envoyer un message' }), 2500);
  await send(client, CHAT[0][1]);

  // 4. Le prestataire ouvre la conversation et repond, en alternance
  await click(pro, pro.page.locator('.tabs button', { hasText: 'Contacts (' }), 1500);
  await click(pro, pro.page.locator('button', { hasText: 'Envoyer un message' }).first(), 2500);
  for (const [who, text] of CHAT.slice(1)) {
    await send(who === 'pro' ? pro : client, text);
    await pause(1200);
  }
  await pause(2000);
  return [await finish(client, SEQ), await finish(pro, SEQ)];
}
