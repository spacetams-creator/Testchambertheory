// The game on a small web server, in a real browser. Used by check.mjs and look.mjs.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(fileURLToPath(import.meta.url), '../..'), pub = join(root, 'public'), shots = join(root, '.shots');
export const SIZES = { computer: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
const stop = m => { console.log(m); process.exit(2); }, types = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };

export async function start() {
  const { chromium } = await import('playwright-core').catch(() => stop('\nRun this first: npm ci --prefix tools'));
  const executablePath = [process.env.CHROME, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && existsSync(p) && statSync(p).isFile()) || stop('\nNo Chrome found. Set CHROME to the path of a Chrome or Chromium program.');
  const server = createServer((q, r) => {
    const p = normalize(join(pub, decodeURIComponent(new URL(q.url, 'http://x').pathname))), file = existsSync(p) && statSync(p).isDirectory() ? join(p, 'index.html') : p;
    if (!file.startsWith(pub) || !existsSync(file)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  return {
    url: `http://127.0.0.1:${server.address().port}/`, close: async () => { await browser.close(); server.close(); },
    async page(size) {
      const page = await (await browser.newContext(SIZES[size])).newPage();
      await page.addInitScript(() => {
        // CLOCK.stop() hands the clock to the script and CLOCK.go() gives it back. The game's own loop has to stop too: on a slow
        // machine it lowers the resolution, which wipes the canvas, and the picture comes out plain green.
        const raf = window.requestAnimationFrame.bind(window), clock = performance.now.bind(performance), later = window.setTimeout.bind(window); let next = null;
        window.CLOCK = { async stop() { window.TCT.auto = false; window.requestAnimationFrame = f => { next = f; return 0; }; await new Promise(r => raf(() => raf(r))); }, 
          // The narrator and the pauses between lines run on real time. slow() ties them to the steps instead, so a picture shows the line of that moment.
          slow() { let now = clock(); const due = []; performance.now = () => now; window.setTimeout = (f, ms = 0) => { due.push({ f, at: now + ms }); return 0; }; this.pass = sec => { now += sec * 1000; for (const d of due.filter(d => d.at <= now)) { due.splice(due.indexOf(d), 1); d.f(); } }; }, pass() {},
          go() { performance.now = clock; window.setTimeout = later; window.TCT.auto = true; window.requestAnimationFrame = raf; if (next) raf(next); next = null; } };
        const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return get.call(this, k, /webgl/.test(k) ? { ...o, preserveDrawingBuffer: true } : o); };
      });
      return page;
    },
  };
}
