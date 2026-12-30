// Plays a few steps and takes a picture, at phone and computer size, into .shots/NAME-phone.png and .shots/NAME-computer.png.
//   node tools/look.mjs magnet "at(36.6, 6.2); press('magnet'); run(3)"
// at(x, z, y) puts the player somewhere, press(id) presses a machine, run(seconds) lets the game go on. T is window.TCT: the player, the staff, the state.
import { mkdirSync } from 'node:fs'; import { join } from 'node:path';
import { SIZES, shots, start } from './browser.mjs';
const [name, steps = ''] = process.argv.slice(2); if (!/^[\w-]+$/.test(name || '')) { console.log('usage: node tools/look.mjs NAME "STEPS"'); process.exit(2); }
const game = await start(); let bad = 0; mkdirSync(shots, { recursive: true });
for (const size in SIZES) {
  const page = await game.page(size), oops = m => { bad = 1; console.log(`${size}: ${m}`); }; page.on('pageerror', e => oops(e.stack || e)); await page.goto(game.url);
  try {
    await page.waitForFunction(() => window.TCT, null, { timeout: 60000 }); await page.evaluate(() => window.CLOCK.slow()); await page.click('#start');
    const out = await page.evaluate(async s => {
      const T = window.TCT, run = sec => { for (let i = 0; i < sec * 25; i++) { window.CLOCK.pass(.04); T.tick(.04); } }, at = (x, z, y = 0) => { T.you.teleport(x, y, z); T.you.v.set(0, 0, 0); run(1); }; await window.CLOCK.stop(); T.S.t = 9; run(.2);
      const press = id => { const d = T.devices.find(d => d.id === id); if (!d) throw Error(`no machine '${id}'. There are: ${T.devices.map(d => d.id).join(' ')}`); T.press(d, T.you); };
      const r = new Function('T', 'run', 'at', 'press', s)(T, run, at, press); T.tick(.04); return r === undefined ? '' : JSON.stringify(r);
    }, steps); if (out) console.log(`${size}: ${out}`);
  } catch (e) { oops(String(e.message).split('\n')[0]); }
  await page.screenshot({ path: join(shots, `${name}-${size}.png`) }); console.log(`.shots/${name}-${size}.png`);
}
await game.close(); process.exit(bad);
