// Renders compose.html frame by frame into build/video.mp4 and writes build/cues.json for audio.py.
// Usage: node render.mjs [from=0] [to=DURATION] [--preview]   (--preview: half-size, every 2nd frame)
import { createRequire } from 'module';
import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const require = createRequire('/home/rudraksh/.npm/_npx/dea9475797100b20/node_modules/');
const { chromium } = require('playwright-core');

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const preview = args.includes('--preview');
const nums = args.filter((a) => !a.startsWith('--')).map(Number);
const stills = args.includes('--stills'); // write PNGs of the given times instead of a video

const TYPES = { '.html': 'text/html', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({
  executablePath: '/home/rudraksh/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',
  args: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', (m) => m.type() === 'error' && console.error('page:', m.text()));
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(`http://localhost:${port}/compose.html`);
await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
const { fps, DURATION } = await page.evaluate(() => CFG);
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'build/cues.json'), JSON.stringify(await page.evaluate(() => window.CUES), null, 1));
const cdp = await page.context().newCDPSession(page);
const shot = async (fmt = 'jpeg') =>
  Buffer.from((await cdp.send('Page.captureScreenshot', { format: fmt, quality: fmt === 'jpeg' ? 94 : undefined, optimizeForSpeed: true })).data, 'base64');

if (stills) {
  for (const t of nums) {
    await page.evaluate((t) => window.render(t), t);
    fs.writeFileSync(path.join(ROOT, `build/still_${t.toFixed(2)}.png`), await shot('png'));
  }
  console.log('stills written');
} else {
  const from = nums[0] ?? 0, to = nums[1] ?? DURATION;
  const step = preview ? 2 : 1;
  const out = path.join(ROOT, preview ? 'build/preview.mp4' : 'build/video.mp4');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps / step), '-c:v', 'mjpeg', '-i', '-',
    ...(preview ? ['-vf', 'scale=960:540'] : []),
    '-c:v', 'libx264', '-preset', preview ? 'veryfast' : 'slow', '-crf', preview ? '23' : '15', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps);
  const t0 = Date.now();
  for (let n = n0; n < n1; n += step) {
    await page.evaluate((t) => window.render(t), n / fps);
    const buf = await shot();
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((n - n0) % (fps * 2) === 0) process.stdout.write(`\r${(n / fps).toFixed(1)}s / ${to}s  (${((Date.now() - t0) / 1000).toFixed(0)}s elapsed)`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`\nwrote ${out}`);
}
await browser.close();
server.close();
