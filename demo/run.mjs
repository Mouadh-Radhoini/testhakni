// Lance une ou plusieurs sequences : node run.mjs 01 02 ...
import { startBrowser, stopBrowser, opened, ROOT } from './lib.mjs';
import path from 'node:path';

const SEQS = {
  '01': async () => { const m = await import('./seq/01-inscription.mjs'); return [await m.customer(), await m.provider()]; },
  '02': async () => (await import('./seq/02-service.mjs')).run(),
  '03': async () => (await import('./seq/03-demande.mjs')).run(),
  '04': async () => (await import('./seq/04-offre.mjs')).run(),
  '05': async () => (await import('./seq/05-reservation.mjs')).run(),
  '06': async () => (await import('./seq/06-messagerie.mjs')).run(),
  '07': async () => (await import('./seq/07-signalement.mjs')).run(),
  '08': async () => (await import('./seq/08-notifications.mjs')).run(),
  '09': async () => (await import('./seq/09-admin.mjs')).run(),
  '10': async () => (await import('./seq/10-themes.mjs')).run(),
  '11': async () => (await import('./seq/11-langues.mjs')).run(),
  '12': async () => (await import('./seq/12-accueil.mjs')).run(),
};

const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SEQS);
await startBrowser();
let failed = false;
for (const id of wanted) {
  const t0 = Date.now();
  try {
    const files = await SEQS[id]();
    console.log(`OK ${id} (${Math.round((Date.now() - t0) / 1000)} s)`, [files].flat().join(' | '));
  } catch (e) {
    failed = true;
    console.error(`ECHEC ${id} :`, e.message.split('\n')[0]);
    console.error((e.stack || '').split('\n').filter((l) => l.includes('/seq/') || l.includes('lib.mjs')).slice(0, 4).join('\n'));
    for (const r of opened) {
      const f = path.join(ROOT, 'videos', '.tmp', `fail-${id}-${r.name}.png`);
      await r.page.screenshot({ path: f }).catch(() => {});
      console.error('capture :', f, r.page.url());
    }
    break;
  }
}
await stopBrowser();
process.exit(failed ? 1 : 0);
