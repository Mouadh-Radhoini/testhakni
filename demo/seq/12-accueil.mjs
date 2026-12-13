// 12 Page d'accueil : defilement lent de toute la page, de haut en bas (visiteur).
import { role, finish, goto, pause } from '../lib.mjs';

export async function run() {
  const r = await role('visiteur');
  await goto(r, '/');
  await r.page.addStyleTag({ content: '#demo-cursor{display:none!important}' });
  await pause(3000);
  const height = await r.page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  // environ 60 px par seconde
  for (let y = 0; y < height; y += 3) {
    await r.page.evaluate((v) => window.scrollTo(0, v), y);
    await pause(50);
  }
  await pause(3000);
  return finish(r, '12-page-accueil');
}
