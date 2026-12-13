// 01 Inscription et connexion : un client et un prestataire, profils complets, deconnexion puis connexion.
import path from 'node:path';
import { ASSETS, PASSWORD, role, finish, goto, click, type, upload, pause, scroll, scrollTop, assertNoError } from '../lib.mjs';
import { DEMO } from '../data.mjs';

const SEQ = '01-inscription-connexion';

async function logout(r) {
  await click(r, r.page.locator('.user-btn'));
  await click(r, r.page.getByRole('menuitem', { name: 'Déconnexion' }), 1500);
}

async function signIn(r, email) {
  await click(r, r.page.locator('a[href="/login"]'));
  await type(r, r.page.locator('#email'), email);
  await type(r, r.page.locator('#password'), PASSWORD);
  await click(r, r.page.locator('form button[type=submit]'), 2200);
  await assertNoError(r, 'connexion');
}

async function avatar(r, file) {
  await click(r, r.page.locator('.user-btn'));
  await click(r, r.page.getByRole('menuitem', { name: 'Mon compte' }), 1500);
  const label = r.page.locator('app-avatar-uploader label');
  await upload(r, label, r.page.locator('app-avatar-uploader input[type=file]'), path.join(ASSETS, file));
  await pause(1500);
}

export async function customer() {
  const c = DEMO.customer;
  const r = await role('client');
  await goto(r, '/');
  await pause(800);
  await click(r, r.page.locator('a[href="/register"]'));
  await click(r, r.page.locator('a[href="/register/customer"]'));
  await type(r, r.page.locator('#firstName'), c.firstName);
  await type(r, r.page.locator('#lastName'), c.lastName);
  await type(r, r.page.locator('#email'), c.email);
  await type(r, r.page.locator('#password'), PASSWORD);
  await type(r, r.page.locator('#phone'), c.phone);
  await type(r, r.page.locator('#city'), c.city);
  await click(r, r.page.locator('form button[type=submit]'), 2500);
  await assertNoError(r, 'inscription client');
  await avatar(r, c.photo);
  await logout(r);
  await signIn(r, c.email);
  await pause(1500);
  return finish(r, SEQ);
}

export async function provider() {
  const p = DEMO.provider;
  const r = await role('prestataire');
  await goto(r, '/');
  await click(r, r.page.locator('a[href="/register"]'));
  await click(r, r.page.locator('a[href="/register/provider"]'));
  await type(r, r.page.locator('#firstName'), p.firstName);
  await type(r, r.page.locator('#lastName'), p.lastName);
  await type(r, r.page.locator('#businessName'), p.businessName);
  await type(r, r.page.locator('#email'), p.email);
  await type(r, r.page.locator('#password'), PASSWORD);
  await type(r, r.page.locator('#phone'), p.phone);
  await type(r, r.page.locator('#city'), p.city);
  for (const cat of p.categoryLabels) {
    await click(r, r.page.locator('.checks label', { hasText: cat }), 600);
  }
  await click(r, r.page.locator('form button[type=submit]'), 2500);
  await assertNoError(r, 'inscription prestataire');

  // Profil professionnel complet
  await type(r, r.page.locator('#bio'), p.bio);
  await type(r, r.page.locator('#skills'), p.skills);
  await type(r, r.page.locator('#serviceArea'), p.serviceArea);
  await type(r, r.page.locator('#years'), p.years);
  await click(r, r.page.locator('form button[type=submit]'), 2000);
  await assertNoError(r, 'profil prestataire');
  for (const file of p.works) {
    const label = r.page.locator('app-portfolio-manager label');
    await upload(r, label, r.page.locator('app-portfolio-manager input[type=file]'), path.join(ASSETS, file));
  }
  await scroll(r, 500);
  await pause(1200);
  await scrollTop(r);
  await avatar(r, p.photo);
  await logout(r);
  await signIn(r, p.email);
  await pause(1500);
  return finish(r, SEQ);
}
