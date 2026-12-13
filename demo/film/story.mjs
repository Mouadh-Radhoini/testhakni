// Rend les scenes de film/story.html image par image (30 i/s, 1920x1080).
// node film/story.mjs <scene> <duree> [apercu: t1,t2,...]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { CHROME, ROOT } from '../lib.mjs';

const [scene, dur, preview] = process.argv.slice(2);
const OUT = path.join(ROOT, 'videos', 'final', 'story');
const FF = spawnSync('python', ['-c', 'import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())']).stdout.toString().trim();
const b = await chromium.launch({ executablePath: CHROME, args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(ROOT, 'demo', 'film', 'story.html')).href + '?scene=' + scene);
await p.evaluate(() => window.ready);
if (preview) {
  for (const t of preview.split(',')) {
    await p.evaluate((t) => window.setTime(t), Number(t));
    await p.screenshot({ path: path.join(OUT, `prev-${scene}-${t}.png`) });
  }
} else {
  const dir = path.join(OUT, 'frames-' + scene);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(Number(dur) * 30);
  for (let i = 0; i < n; i++) {
    await p.evaluate((t) => window.setTime(t), i / 30);
    await p.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
  }
  const r = spawnSync(FF, ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', path.join(OUT, `scene-${scene}.mp4`)]);
  if (r.status) throw new Error(r.stderr.toString());
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('scene', scene, n, 'frames');
}
await b.close();
