// Plays the game in a real browser, at computer and phone size, and fails on anything broken.
//   npm ci --prefix tools        (once)
//   node tools/check.mjs         (about a minute; pictures of every floor go to .shots/)
//   node tools/check.mjs --lines (only the narrator lines, takes a second)
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '../..'), pub = join(root, 'public'), shots = join(root, '.shots');
const problems = [], fail = m => { problems.push(m); console.log('  ✗ ' + m); }, ok = m => console.log('  ✓ ' + m);

/* ---------- narrator lines: every one used exists, and every one is recorded ---------- */
console.log('Narrator lines');
const load = (file, name) => new Function(readFileSync(join(pub, file), 'utf8') + `;return ${name}`)();
const LINES = load('lines.js', 'LINES'), TIMES = load('voice-times.js', 'VOICE_TIMES');
const code = readdirSync(pub).filter(f => f.endsWith('.js') && !f.startsWith('three.')).map(f => [f, readFileSync(join(pub, f), 'utf8')]);
const before = problems.length;
for (const [f, s] of code) for (const id of new Set([...s.matchAll(/\bsay\('([a-z]\w*)'\s*[,)]/g)].map(m => m[1]))) if (!LINES[id]) fail(`${f} says '${id}', which is not in lines.js`);
const silent = Object.keys(LINES).filter(id => !existsSync(join(pub, 'voice', id + '.mp3')) || !TIMES[id]);
if (silent.length) fail(`not recorded yet: ${silent.join(' ')}\n    record with: bash tools/record-voice.sh ${silent.join(' ')}`);
const orphans = readdirSync(join(pub, 'voice')).filter(f => f.endsWith('.mp3') && !LINES[f.slice(0, -4)]);
if (orphans.length) fail(`recordings with no line in lines.js: ${orphans.join(' ')}`);
if (problems.length === before) ok(`${Object.keys(LINES).length} lines, all recorded`);
if (process.argv.includes('--lines')) finish();

/* ---------- a browser and a small web server ---------- */
const { chromium } = await import('playwright-core').catch(() => { console.log('\nRun this first: npm ci --prefix tools'); process.exit(2); });
const executablePath = [process.env.CHROME, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && existsSync(p) && statSync(p).isFile());
if (!executablePath) { console.log('\nNo Chrome found. Set CHROME to the path of a Chrome or Chromium program.'); process.exit(2); }
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
const server = createServer((q, r) => {
  const p = normalize(join(pub, decodeURIComponent(new URL(q.url, 'http://x').pathname))), file = p.endsWith('/') || p === pub ? join(pub, 'index.html') : p;
  if (!file.startsWith(pub) || !existsSync(file)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
mkdirSync(shots, { recursive: true });

for (const [name, opt] of [['computer', { viewport: { width: 1280, height: 720 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  console.log(`\nPlaying at ${name} size`);
  const page = await (await browser.newContext(opt)).newPage(), seen = new Set(); let where = 'while loading';
  const err = m => { m = `${where}: ${m}`; if (!seen.has(m)) { seen.add(m); fail(m); } };
  page.on('pageerror', e => err(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) err(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) err(`${r.status()} for ${r.url().replace(url, '')}`); });
  // Runs f in the page. What it throws is a problem to report, not the end of the check.
  const run = async (what, f, arg) => { where = what; try { return await page.evaluate(f, arg); } catch (e) { err(String(e.message).split('\n').slice(0, 3).join(' | ')); } };
  await page.goto(url);
  if (!await page.waitForFunction(() => window.TCT, null, { timeout: 60000 }).catch(() => null)) { err('the game never started (window.TCT is missing)'); continue; }
  await page.click('#start');
  // From here the check moves the clock itself, so a slow machine plays the same game as a fast one.
  const stops = await run('starting', async () => {
    const W = await import('./world.js'), EV = await import('./events.js'), T = window.TCT; T.auto = false;
    window.CHECK = {
      go(sec) { T.draw = false; for (let i = 0; i < sec * 25; i++) T.tick(.04); T.draw = true; const p = T.you.p; if (![p.x, p.y, p.z, T.G.temp].every(Number.isFinite)) throw Error('the player is nowhere: ' + [p.x, p.y, p.z]); },
      calm() { for (let i = 0; i < 12 && EV.undos().length; i++) { EV.undos()[0][1](); this.go(.4); } const y = T.you; y.ride = null; y.sit = null; this.go(1); },
      to(F) { const y = T.you; for (let i = 0; i < 80 && T.G.ride; i++) this.go(.5); y.teleport(W.LIFT.x, 0, F.z + 5.2); y.v.set(0, 0, 0); y.state = 'stand'; this.go(1); return W.floorOf(y.p.z)?.id; },
    };
    return W.STOPS.map(F => ({ id: F.id, z: F.z, name: F.name, buttons: T.devices.filter(d => d.id !== 'lift' && W.floorOf(d.z)?.id === F.id).map(d => d.id) }));
  });
  if (!stops) continue;
  for (const F of stops) {
    const at = await run(`${F.name}, arriving`, F => { CHECK.calm(); const id = CHECK.to(F); TCT.tick(.04); return id; }, F);
    if (at && at !== F.id) err(`ended up on ${at}`);
    await page.screenshot({ path: join(shots, `${name}-${F.id}.png`) });
    for (const id of F.buttons) await run(`${F.name}, button '${id}'`, ([F, id]) => { CHECK.to(F); const d = TCT.devices.find(d => d.id === id); if (!d.label()) throw Error('it has no label'); TCT.press(d, TCT.you); CHECK.go(5); TCT.tick(.04); CHECK.calm(); }, [F, id]);
    await run(`${F.name}, walking about`, F => { CHECK.to(F); const K = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], T = TCT; for (let i = 0; i < 24; i++) { for (const k of K) T.keys[k] = 0; T.keys[K[i * 7 % 4]] = 1; T.keys[K[i * 5 % 4]] = 1; CHECK.go(.8); if (i % 3 === 0) T.act(); if (i % 5 === 0) T.jump(); } for (const k of K) T.keys[k] = 0; T.tick(.04); CHECK.calm(); }, F);
  }
  // The elevator, the way a player uses it: walk in, press a floor, arrive.
  const got = await run('the elevator', F => { CHECK.to(F); const y = TCT.you; y.teleport(TCT.you.p.x, 0, F.z + 1.9); CHECK.go(.6); const b = [...document.querySelectorAll('#lift button')].find(b => /Testing Wing/.test(b.textContent)); if (!b) return 'no elevator buttons'; b.click(); CHECK.go(12); return TCT.you.p.z > 560 ? 'ok' : 'never reached the Testing Wing'; }, stops.find(F => F.id === 'office'));
  if (got && got !== 'ok') err(got);
  // The incident log opens and closes. On a phone it once could not be closed.
  where = 'the incident log'; await page.evaluate(() => { TCT.auto = true; }); await page.click('#log', { timeout: 8000 }).then(() => page.click('#close', { timeout: 8000 })).catch(() => err('it cannot be opened and closed'));
  const n = stops.reduce((a, F) => a + F.buttons.length, 0); if (!seen.size) ok(`${stops.length} places, ${n} buttons, the elevator and the incident log`);
  await page.context().close();
}
await browser.close(); server.close(); console.log(`\nPictures of every floor: .shots/`); finish();

function finish() { console.log(problems.length ? `\n${problems.length} problem${problems.length > 1 ? 's' : ''} found.` : '\nAll good.'); process.exit(problems.length ? 1 : 0); }
