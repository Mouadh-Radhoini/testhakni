// 07 Signalement : 3e signalement filme -> alerte admin -> suspension avec motif -> le prestataire recoit la decision.
// Les deux premiers signalements sont deposes avant le tournage, par deux autres clientes.
import { role, finish, goto, click, type, pause, scroll, login, api, assertNoError } from '../lib.mjs';
import { DEMO } from '../data.mjs';

const SEQ = '07-signalement-moderation';
const SERVICE = "Réparation de fuite d'eau";
const AHMED = 'ahmed.prestataire@testehkni.tn';
const ADMIN = 'admin@testehkni.tn';
const MOTIF = "Le service affiche des tarifs et des photos qui ne correspondent pas aux prestations réalisées. Il est suspendu le temps d'une vérification.";

export async function prepare() {
  const ahmed = await login(AHMED);
  const mine = await api('GET', '/services/mine', null, ahmed.accessToken).catch(() => null);
  const list = Array.isArray(mine) ? mine : mine?.content ?? [];
  const service = list.find((s) => s.title === SERVICE);
  if (!service) throw new Error(`service « ${SERVICE} » introuvable`);
  const earlier = [
    ['client.demo@testhakni.tn', 'Le prix annoncé a doublé sur place, sans devis préalable.'],
    ['salma.cliente@testehkni.tn', 'Les photos du service ne correspondent pas au travail réalisé chez moi.'],
  ];
  for (const [email, reason] of earlier) {
    const u = await login(email);
    await api('POST', '/reports', { targetType: 'SERVICE', targetId: service.id, reason }, u.accessToken);
  }
  return service.id;
}

export async function run() {
  await prepare();
  const client = await role('cliente', { auth: await login(DEMO.customer.email) });

  // 1. La cliente signale le service (3e signalement)
  await goto(client, '/services');
  await click(client, client.page.locator('app-service-card a', { hasText: SERVICE }), 2500);
  await scroll(client, 300);
  await click(client, client.page.locator('button', { hasText: 'Signaler le service' }), 1500);
  await type(client, client.page.locator('textarea[formControlName=reason]'),
    "Le prestataire ne s'est pas présenté au rendez-vous et ne répond plus aux messages.");
  await click(client, client.page.locator('button', { hasText: 'Envoyer le signalement' }), 2500);
  await assertNoError(client, 'signalement');
  const c = await finish(client, SEQ);

  // 2. L'admin recoit l'alerte et traite le signalement
  const admin = await role('admin', { auth: await login(ADMIN) });
  await goto(admin, '/admin/dashboard');
  await pause(1500);
  await click(admin, admin.page.locator('a.bell'), 2500);
  await click(admin, admin.page.locator('article', { hasText: '3 signalements' }).first().locator('a', { hasText: 'Voir les signalements' }), 2500);
  const report = admin.page.locator('article', { hasText: "ne s'est pas présenté" }).first();
  await click(admin, report.locator('button', { hasText: 'Résoudre' }), 1500);
  await type(admin, report.locator('textarea'), MOTIF);
  await click(admin, report.locator('button', { hasText: 'Suspendre le service' }), 3000);
  await assertNoError(admin, 'suspension');
  await click(admin, admin.page.locator('a', { hasText: 'Voir tous les signalements' }).or(admin.page.locator('a[href="/admin/reports"]')), 2500);
  await pause(1500);
  const a = await finish(admin, SEQ);

  // 3. Le prestataire recoit la decision
  const pro = await role('prestataire', { auth: await login(AHMED) });
  await goto(pro, '/provider/services');
  await pause(1500);
  await click(pro, pro.page.locator('a.bell'), 2500);
  await click(pro, pro.page.locator('article', { hasText: 'Décision de modération' }).first().locator('a', { hasText: 'Ouvrir' }), 3000);
  await pause(1500);
  const p = await finish(pro, SEQ);
  return [c, a, p];
}
