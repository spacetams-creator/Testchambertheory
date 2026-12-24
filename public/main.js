// Camera, controls, the player and what is written on the screen.
import * as T from './three.module.min.js';
import { G, scene, VIEW, build, clamp, lerp, rnd, region, props, inst, drawProps, devices, HOLE, LIFT, MOON, spots, FLOORS, floorOf, rungs } from './world.js';
import { floors } from './floors.js';
import { people, ev, Person, drawPeople, POSE } from './people.js';
import { S, E, INC, inc, setup, update, press, give, ride, foam, leaveSoup, aboard, undos } from './events.js';
import { A, audio, say, hush, narrator, hit, mute } from './audio.js';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 160), h2 = $('h'), X = h2.getContext('2d'); let level = 0, w = 1, h = 1, D = 1, size = 9, zoom = 1;
function resize() { w = innerWidth; h = innerHeight; D = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(Math.min(D, [1.75, 1.25, 1, 1][level] ?? 1.75)); gl.setSize(w, h, false); h2.width = w * D; h2.height = h * D; }
addEventListener('resize', resize); resize();
build(floors);
/* ---------- the staff ---------- */
const you = new Person('YOU', 23, 23.2, 'you'), kevin = new Person('KEVIN', 19, 13, 'kevin'), pam = new Person('PAM', 14.8, 19.02, 'pam'), gary = new Person('GARY', HOLE.x, HOLE.z, 'gary');
pam.spot = pam.p.clone(); pam.doing = 'type'; pam.f = -1; pam.home = { x: 14.8, z: 19 }; gary.state = 'loop'; gary.p.y = 3; kevin.home = { x: 17.5, z: 14.5 }; gary.home = { x: 26, z: 18.5 }; you.home = {};
const work = spots.filter(q => q.work); ['HR', 'LEGAL', 'INTERN', 'SALES', 'PAYROLL', 'IT', 'AUDIT', 'FACILITIES', 'SAFETY'].forEach((n, i) => { const q = work[[9, 10, 0, 1, 2, 4, 5, 6, 8][i]], p = new Person(n, q.x, q.z); p.home = q; p.goal = q; p.doing = 'type'; p.wait = rnd(4, 26); p.f = -1; });
const mark = new T.Mesh(new T.RingGeometry(.4, .47, 32), new T.MeshBasicMaterial({ color: '#ecd247', transparent: true, opacity: .9 })); mark.rotation.x = -Math.PI / 2; scene.add(mark);
for (const [n, x, z] of [['CHEF', 15.6, 62], ['INVENTORY', 20.4, 128], ['WEATHER', 17, 185]]) { const p = new Person(n, x, z); p.home = { x, z }; p.wait = rnd(5, 20); }
setup(you, kevin, gary, pam);
const groups = {}; { // each floor in its own group, so only the one you are on is drawn
  const skip = new Set([mark, G.sun, G.sun.target, ...people.flatMap(p => p.gear.map(g => g[1]))]); for (const n in inst) { skip.add(inst[n]); skip.add(inst[n].ol); }
  const box = new T.Box3(), c = new T.Vector3(); for (const o of [...scene.children]) { if (skip.has(o) || o.isLight || o.userData.all || o.isInstancedMesh && o !== G.city && !o.userData.office) continue; const r = o === G.city ? 'roof' : o.userData.office ? 'office' : rungs.includes(o) ? 'shaft' : region(box.setFromObject(o).getCenter(c).z); (groups[r] ||= new T.Group()).add(o); } for (const r in groups) scene.add(groups[r]); }

/* ---------- controls ---------- */
const keys = {}, joy = { on: false, x: 0, y: 0, sx: 0, sy: 0 }; let started = false, touch = matchMedia('(pointer:coarse)').matches, face = new T.Vector3(.5, 0, .8), still = 0;
const cv = $('c'); cv.addEventListener('pointerdown', e => { e.preventDefault(); if (!started || joy.on) return; audio(); Object.assign(joy, { on: true, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: 0, y: 0, touch: e.pointerType !== 'mouse' }); if (joy.touch) touch = true; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointermove', e => { if (!joy.on || e.pointerId !== joy.id) return; const dx = e.clientX - joy.sx, dy = e.clientY - joy.sy, m = Math.hypot(dx, dy), k = 52; if (m > k * 1.6) { joy.sx = e.clientX - dx / m * k * 1.6; joy.sy = e.clientY - dy / m * k * 1.6; } joy.x = m > 7 ? dx / Math.max(m, k) : 0; joy.y = m > 7 ? dy / Math.max(m, k) : 0; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === joy.id) { joy.on = false; joy.x = joy.y = 0; } }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { zoom = clamp(zoom * (1 + Math.sign(e.deltaY) * .08), .6, 1.7); }, { passive: true });
addEventListener('keydown', e => { if (!$('lift').hidden) { if (e.code === 'Escape') { panel(null); return; } if (/^(Enter|Space|Tab)/.test(e.code)) return; } if (!started || !$('panel').hidden) { if (e.code === 'Escape' && started) log(false); return; } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; if (e.code === 'KeyE' || e.code === 'Enter') act(); if (e.code === 'Space') jump(); if (e.code === 'KeyU') undos()[0]?.[1](); if (e.code === 'KeyL' || e.code === 'Escape') log(true); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; joy.on = false; joy.x = joy.y = 0; });
const tap = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); f(); }); tap('act', act); tap('jump', jump);

/* ---------- what the action button does ---------- */
let target = null, held = null;
function look() {
  const p = you.p, s = you.s, fl = G.flip && you.flip ? -1 : 1; if (you.state === 'soup') return { k: 'soup', label: 'Get out', at: null }; if (you.state !== 'stand') return null; if (you.ride) return { k: 'off', label: 'Get off', at: null }; let best = null, bd = 1e9;
  for (const d of devices) { const m = Math.hypot(d.x - p.x, d.z - p.z); if (m < (d.id === 'lift' ? 2.6 : 1.75) && p.y < 2 && m < bd && (d.id !== 'lift' || aboard(you))) { bd = m; best = { k: 'press', d, label: d.label(), at: [d.x, d.y ?? 1.05, d.z] }; } }
  if (held) return best && bd < (best.d.id === 'copy' ? 1.75 : 1.1) ? best : { k: 'throw', label: 'Throw', at: null }; if (best) return best;
  for (const q of people) if (q !== you && q.state !== 'loop' && !q.gone) { const m = Math.hypot(q.p.x - p.x, q.p.z - p.z) + Math.abs(q.p.y - p.y) * .5; if (m < 1.35 && m < bd) { bd = m; best = { k: 'person', q, label: you.bal > 0 ? 'Give balloons' : 'Shove', at: [q.p.x, q.p.y + (fl > 0 ? 1.95 * q.s : .2), q.p.z] }; } } if (best) return best;
  for (const o of props) if (!o.big && !o.held && (s > .5 || o.light > 1)) { const m = Math.hypot(o.p.x - p.x, o.p.z - p.z) - (o.type.endsWith('mug') ? .25 : 0); if (m < 1.25 && Math.abs((o.p.y - p.y) * fl - .6) < 1.1 && m < bd) { bd = m; best = o.type === 'rocket' && fl > 0 && s > .5 && !G.frozen ? { k: 'ride', o, label: 'Ride', at: [o.p.x, o.p.y + .75, o.p.z] } : { k: 'pick', o, label: 'Pick up', at: [o.p.x, o.p.y + o.e[1] + .15, o.p.z] }; } } return best;
}
function act() {
  if (!started || !$('panel').hidden) return; still = 0; const t = look(); if (!t) return;
  if (t.k === 'press') { press(t.d, you); you.poke = .35; }
  else if (t.k === 'throw') { drop(true); }
  else if (t.k === 'soup') leaveSoup(); else if (t.k === 'off') getOff(); else if (t.k === 'ride') getOn(t.o);
  else if (t.k === 'pick') { held = t.o; t.o.wake(); t.o.held = you; t.o.looped = false; you.carrying = true; S.held = held; hit('click'); }
  else { const q = t.q; if (you.bal > 0 && give(q)) return; const dx = q.p.x - you.p.x, dz = q.p.z - you.p.z, m = Math.hypot(dx, dz) || 1, f = you.s < .5 ? 10 : 6.5; you.poke = .3; hit('whoosh', 1.3); if (q.fixed) { inc('pam'); say('pam', { force: true, every: 4 }); return; } const busy = q === kevin && q.busy; q.knock(dx / m * f, G.flip ? -2 : 3.4, dz / m * f); q.fresh = .16; if (busy) { inc('kevin'); say('kev_stop', { force: true, every: 5 }); } else { E.shoves++; if (E.shoves === 1) say('shove1'); if (E.shoves === 4) say('shove2'); if (E.shoves === 9) say('shove3'); } }
}
function drop(thrown) { if (!held) return; const o = held; held = S.held = null; o.held = null; you.carrying = false; o.awake = true; o.still = 0; o.v.set(face.x * (thrown ? 8 : 1) + you.v.x * .5, (thrown ? 4.2 : 1) * (G.flip ? -.6 : 1), face.z * (thrown ? 8 : 1) + you.v.z * .5); o.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)); o.fresh = .14; if (thrown) { hit('whoosh', 1.5); if (G.frozen) inc('throw'); } }
you.drop = () => drop(false);
/* the rocket chair */
let chair = null; const yawQ = new T.Quaternion(), Yax = new T.Vector3(0, 1, 0);
function getOn(o) { drop(false); chair = o; o.wake(); o.held = you; o.fuel = 14; o.looped = false; you.ride = o; you.v.set(0, 0, 0); you.p.set(o.p.x, Math.max(0, o.p.y - .5), o.p.z); inc('rocket'); say('rocket', { force: true, every: 30 }); hit('whoosh', .6); }
function getOff() { you.ride = null; }
function chairStep() { const o = chair; if (!o) return; if (you.ride !== o || you.state !== 'stand') { you.ride = null; chair = null; o.held = null; o.awake = true; o.still = 0; o.v.copy(you.v).multiplyScalar(.7); o.w.set(0, rnd(-3, 3), 0); return; } o.p.set(you.p.x, you.p.y + .5, you.p.z).addScaledVector(VIEW.back, -.12); o.q.copy(yawQ.setFromAxisAngle(Yax, Math.atan2(-you.v.x || -face.x, -you.v.z || -face.z))); o.dirty = true; }
function drive(dt, wx, wz, m) {
  const o = you.ride; o.fuel -= dt; const on = o.fuel > 0, v0 = Math.hypot(you.v.x, you.v.z), x0 = you.p.x, z0 = you.p.z; if (m < .2) { wx = face.x; wz = face.z; } else { wx = face.x; wz = face.z; } const wall = you.move(dt, wx, wz, on ? 11.5 : 0, on ? 1.9 : 1.1);
  if (you.p.y > -.3 && wall) { const v1 = Math.hypot(you.p.x - x0, you.p.z - z0) / dt; if (v0 > 6.5 && v1 < v0 * .86) { inc('crash'); say('crash', { force: true, every: 8 }); hit('thud', .7, 1.3); G.shake = .6; you.knock(-you.v.x * 1.5, 5, -you.v.z * 1.5); return; } you.v.x = (you.p.x - x0) / dt; you.v.z = (you.p.z - z0) / dt; }
  if (on && (o.puff = (o.puff || 0) - dt) <= 0) { o.puff = .035; const n = Math.max(1, v0); foam(you.p.x - (v0 > 1 ? you.v.x / n : face.x) * .6, you.p.y + .55, you.p.z - (v0 > 1 ? you.v.z / n : face.z) * .6); if (Math.random() < .12) hit('whoosh', .5, .5); }
  if (v0 > 4) for (const q of people) if (q !== you && !q.fixed && q.state === 'stand' && Math.hypot(q.p.x - you.p.x, q.p.z - you.p.z) < .85 && Math.abs(q.p.y - you.p.y) < 1) { q.knock(you.v.x * .9, 4.5, you.v.z * .9); say('rocket_hit', { every: 25 }); }
  if (!on && v0 < 1) getOff();
}
ev.shift = () => { shifted = true; }; let shifted = false;
/* the elevator panel */
function panel(F) { const l = $('lift'); l.hidden = !F; if (!F) return; const go = (to, fall) => { audio(); panel(null); ride(to, fall); }; l.replaceChildren(...[...FLOORS.map(f => [f.name[0] + f.name.slice(1).toLowerCase(), f.sub, () => go(f), f === F]), ...(F.id === 'base' ? [] : [['Express', 'Falls', () => go(FLOORS[3], true), false]])].map(([a, b, f, here]) => { const e = document.createElement('button'), s = document.createElement('span'); e.textContent = a; s.textContent = here ? 'You are here' : b; e.append(s); e.disabled = here; e.onclick = f; return e; })); if (!touch) l.querySelector('button:not(:disabled)').focus({ preventScroll: true }); }
ev.panel = panel;
function jump() { if (!started) return; still = 0; if (you.state === 'soup') { leaveSoup(); return; } if (you.state === 'loop') { you.out(.9); hit('whoosh'); return; } if (you.state !== 'stand') return; if (you.ground || you.bal > 0 && you.p.y < 3.6) { you.v.y = region(you.p.z) === 'shaft' ? 2.6 : region(you.p.z) === 'moon' ? 4 : you.bal > 0 ? 3.6 : 6.2 * Math.sqrt(you.s); if (you.flip) you.v.y = -5.6; you.ground = false; you.p.y += you.flip ? -.03 : .03; hit('whoosh', 1.6, .5); } }
function player(dt) {
  you.clock += dt; you.t += dt; if (you.bubT > 0) you.bubT -= dt; you.poke = Math.max(0, (you.poke || 0) - dt); if (you.common(dt)) return; if (you.state === 'soup') return; if (you.bal > 0) you.bal = Math.max(0, you.bal - dt);
  if (you.state === 'rag') { you.ragdoll(dt); return; } if (you.state === 'up') { you.t += dt * .6; const k = clamp(you.t / .5, 0, 1), e = k * k * (3 - 2 * k); you.pose(POSE.stand(you.clock), you.pts); you.pts.forEach((q, i) => q.lerpVectors(you.from[i], q, e)); if (k >= 1) you.state = 'stand'; return; }
  let ix = joy.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), iy = joy.y + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
  const wx = VIEW.right.x * ix - VIEW.ground.x * iy, wz = VIEW.right.z * ix - VIEW.ground.z * iy; if (m > .2) { const n = Math.hypot(wx, wz); face.set(wx / n, 0, wz / n); still = 0; } else still += dt; if (still > 45) { still = 0; say('idle', { every: 200 }); }
  if (you.ride) { drive(dt, wx, wz, m); if (you.state === 'stand') you.shape(); return; }
  const sp = region(you.p.z) === 'shaft' ? 1.5 : 4.7 * Math.pow(you.s, .45); you.move(dt, wx, wz, sp); if (region(you.p.z) === 'shaft' && you.p.y > .75) { you.p.y = .75; if (you.v.y > 0) { you.v.y = -1; hit('thud', 1.4); G.shake = .2; } }
  if (G.wind > 0 && region(you.p.z) === 'office') { const d = Math.hypot(you.p.x - 37.5, you.p.z); if (G.wind * 420 / (d * d + 9) > 24) you.knock((37.5 - you.p.x) * .5, 2.5, -3); }
  if (you.fell > 11) you.knock(0, 2, 0); else { you.shape(); if (you.poke > 0) you.pose(POSE.press(), you.pts); }
}

/* ---------- a frame ---------- */
const P = new T.Vector3(), camAt = new T.Vector3(HOLE.x, 1, HOLE.z), hold = new T.Vector3();
function step(real) {
  const dt = G.frozen || E.rew ? 0 : real; G.t += dt; update(dt, real); player(real);
  for (const q of people) if (q !== you) { if (dt) q.step(dt); else if (q.fresh > 0) { q.fresh -= real; q.step(real); } else if (q.s < 1) q.shape(); }
  for (const o of props) if (o.awake && !o.held) { if (dt) o.step(dt); else if (o.fresh > 0) { o.fresh -= real; o.step(real); } }
  if (dt) for (const o of props) if (o.awake && !o.held && o.light < 1.5) { const v = o.v.length(); if (v > 5.5) for (const q of people) if (q !== o.by && q.state === 'stand' && Math.hypot(q.p.x - o.p.x, q.p.z - o.p.z) < .35 + o.r * .7 && o.p.y > q.p.y && o.p.y < q.p.y + 1.7 && !(q === you && o.fresh != null && o.still === 0 && o.fresh > 0)) { q.knock(o.v.x * .55, 2, o.v.z * .55); o.v.multiplyScalar(.5); } }
  chairStep(); const inn = started && aboard(you); if (inn && !wasIn && you.state === 'stand' && !G.ride && region(you.p.z) !== 'shaft') panel(floorOf(you.p.z)); wasIn = inn || !!G.ride; if (!$('lift').hidden && (you.state !== 'stand' || G.ride || !inn)) panel(null);
  if (held) { hold.copy(you.pts[4]).add(you.pts[6]).multiplyScalar(.5).addScaledVector(VIEW.back, .35); held.p.lerp(hold, Math.min(1, real * 20)); held.dirty = true; if (you.state !== 'stand') drop(false); }
}
let chips = '';
function undoBar() { const u = G.ride ? [] : undos(), k = u.map(a => a[0]).join(); if (k === chips) return; chips = k; $('undo').replaceChildren(...u.map(([n], i) => { const b = document.createElement('button'); b.textContent = n + (!touch && !i ? ' (U)' : ''); b.onclick = () => { audio(); hit('button'); undos().find(a => a[0] === n)?.[1](); b.blur(); }; return b; })); }
let intro = 0, wasIn = false;
function wayOut() { // points to the elevator whenever it is out of sight
  const F = floorOf(you.p.z); if (!F || G.flip || G.ride || you.state === 'loop' || you.state === 'soup' || !$('lift').hidden || aboard(you)) return; const [x, y] = scr(LIFT.x, 1.6, F.z + LIFT.z), wide = w / h > 1.2, x0 = 92, x1 = w - 92, y0 = 158 + (chips ? chips.split(',').length * 52 : 0), y1 = h * (wide ? .72 : .56); const bob = Math.sin(performance.now() / 200) * 3;
  if (x > 20 && x < w - 20 && y > 40 && y < h - 40) { if (!E.rode) { const [a, b] = scr(LIFT.x - .9, 4.1, F.z + LIFT.z - .8); if (b > 40) { X.beginPath(); X.moveTo(a - 13, b - 14 + bob); X.lineTo(a + 13, b - 14 + bob); X.lineTo(a, b + 4 + bob); X.closePath(); X.fillStyle = '#ecd247'; X.strokeStyle = '#0a0d12'; X.lineWidth = 3.5; X.stroke(); X.fill(); } } return; }
  const px = clamp(x, x0, x1), py = clamp(y, y0, y1), a = Math.atan2(y - py, x - px); X.fillStyle = '#1b2d31ee'; X.fillRect(px - 52, py - 13, 104, 26); X.fillStyle = '#32afd9'; X.fillRect(px - 52, py - 13, 3.5, 26); font(14); X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillStyle = '#fff'; X.fillText('ELEVATOR', px + 1, py + 1);
  X.save(); X.translate(px + Math.cos(a) * (68 + bob), py + Math.sin(a) * (30 + bob)); X.rotate(a); X.beginPath(); X.moveTo(-9, -11); X.lineTo(17, 0); X.lineTo(-9, 11); X.lineTo(-3, 0); X.closePath(); X.fillStyle = '#ecd247'; X.strokeStyle = '#0a0d12'; X.lineWidth = 3.5; X.stroke(); X.fill(); X.restore();
}
function view(real) {
  let want = w / h > 1 ? 9.6 : Math.max(8.6 * h / w, 13); want *= zoom; if (!started) want *= 1.25; if (you.s < .95) want *= lerp(.3, 1, clamp((you.s - .14) / .86, 0, 1)); if (you.state === 'loop') want *= 1.1; if (you.ride) want *= 1.2; if (started && region(you.p.z) === 'roof') want *= 1.18; size = lerp(size, want, Math.min(1, real * 2.6)); const a = w / h; cam.left = -size * a / 2; cam.right = size * a / 2; cam.top = size / 2; cam.bottom = -size / 2;
  if (started) { P.copy(you.p); P.y = you.state === 'loop' ? 2.2 : P.y * .7 + .8 * you.s; P.addScaledVector(VIEW.ground, w / h > 1 ? 0 : -.6 * size / 14); } else { intro += real; P.set(HOLE.x, w / h > 1.2 ? 3 : 2.4, HOLE.z).addScaledVector(VIEW.right, Math.sin(intro * .12) - (w / h > 1.2 ? 3.6 : 0)); }
  if (shifted) { shifted = false; camAt.z = P.z; }
  if (camAt.distanceTo(P) > 22) camAt.copy(P); else camAt.lerp(P, 1 - Math.exp(-real * 6)); G.shake *= Math.exp(-real * 5); const sh = calm ? 0 : Math.min(G.shake, 1.5) * .22; const t = P.copy(camAt).addScaledVector(VIEW.right, rnd(-sh, sh)); t.y += rnd(-sh, sh);
  cam.position.copy(t).addScaledVector(VIEW.back, 70); cam.lookAt(t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); G.sun.target.position.copy(camAt); G.sun.position.copy(camAt).addScaledVector(VIEW.right, -11).addScaledVector(VIEW.ground, -4); G.sun.position.y += 17;
  const vr = started ? region(you.p.z) : 'office', vf = started ? floorOf(you.p.z) : FLOORS[1]; if (G.view !== vr) { G.view = vr; for (const r in groups) groups[r].visible = r === vr; }
  const lamp = G.lamps[vr], lx = you.p.x - HOLE.x, lz = you.p.z - HOLE.z - (vf?.z || 0), u = lx * VIEW.right.x + lz * VIEW.right.z, k = lx * VIEW.ground.x + lz * VIEW.ground.z, lm = lamp?.material, hid = G.flip || started && you.state !== 'loop' && Math.abs(u) < 4.6 && k > 3.5 && k < 17; if (lm) { lm.opacity += ((hid ? .1 : 1) - lm.opacity) * Math.min(1, real * 6); lm.depthWrite = lm.opacity > .95; lamp.children[0].visible = lm.opacity > .6; } mark.visible = started && you.state === 'stand' && you.ground; mark.position.set(you.p.x, you.p.y + (you.flip ? -.03 : .03), you.p.z); mark.scale.setScalar(you.s);
  const R = region(you.p.z); scene.background.set(R === 'moon' && started ? '#07090c' : G.frozen ? '#22363c' : R === 'roof' && started ? ['#a9bcc6', '#6d7f89', '#a7b4cf', '#46525c'][E.weather] : '#314645');
}
const V = new T.Vector3(), scr = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) * w / 2, (1 - V.y) * h / 2]; };
const font = (s, it = true) => X.font = `${it ? 'italic ' : ''}bold ${s}px Arial,Helvetica,sans-serif`;
function card(x, y, a, b, ok) { font(15); const wa = X.measureText(a).width; X.font = 'italic 13px Arial,Helvetica,sans-serif'; const W = Math.max(wa, X.measureText(b).width) + 46; X.fillStyle = '#1b2d31ee'; X.fillRect(x, y, W, 42); X.fillStyle = '#32afd9'; X.fillRect(x, y, 3.5, 42); X.beginPath(); X.arc(x + 19, y + 21, 8.5, 0, 7); X.fillStyle = ok ? '#2aa876' : '#c8362c'; X.fill(); X.strokeStyle = '#fff'; X.lineWidth = 2.2; X.lineCap = 'round'; X.beginPath(); if (ok) { X.moveTo(x + 15, y + 21); X.lineTo(x + 18, y + 24.5); X.lineTo(x + 23.5, y + 17.5); } else { X.moveTo(x + 16, y + 18); X.lineTo(x + 22, y + 24); X.moveTo(x + 22, y + 18); X.lineTo(x + 16, y + 24); } X.stroke(); X.textAlign = 'left'; X.textBaseline = 'middle'; font(15); X.fillStyle = '#fff'; X.fillText(a, x + 35, y + 14.5); X.font = 'italic 13px Arial,Helvetica,sans-serif'; X.fillStyle = '#ecd247'; X.fillText(b, x + 35, y + 31); }
function bubble(x, y, s) { font(19); const W = X.measureText(s).width + 26; x = clamp(x + 14, 6, w - W - 6); X.fillStyle = '#fff'; X.strokeStyle = '#0a0d12'; X.lineWidth = 3; X.lineJoin = 'round'; X.beginPath(); X.roundRect(x, y - 40, W, 34, 8); X.stroke(); X.fill(); X.beginPath(); X.moveTo(x + 12, y - 7); X.lineTo(x + 6, y + 9); X.lineTo(x + 28, y - 7); X.stroke(); X.fill(); X.fillStyle = '#0a0d12'; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(s, x + 13, y - 22); }
const outlined = (s, x, y, z, c = '#fff', it = false) => { font(z, it); const q = X.measureText(s).width / 2 + 8; if (x > -40 && x < w + 40) x = clamp(x, q, Math.max(q, w - q)); X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.strokeStyle = '#0a0d12'; X.lineWidth = z * .28; X.strokeText(s, x, y); X.fillStyle = c; X.fillText(s, x, y); };
const flakes = [...Array(50)].map(() => [Math.random(), Math.random(), Math.random()]);
function screen(real) {
  X.setTransform(D, 0, 0, D, 0, 0); X.clearRect(0, 0, w, h); const vf = started ? floorOf(you.p.z) : FLOORS[1], inside = vf && vf.id !== 'roof', hz = HOLE.z + (vf?.z || 0); if (vf?.id === 'base') { X.fillStyle = 'rgba(8,16,22,.3)'; X.fillRect(0, 0, w, h); }
  if (vf && started && G.wet) { if (E.weather === 3) { X.fillStyle = 'rgba(16,24,34,.3)'; X.fillRect(0, 0, w, h); } X.strokeStyle = 'rgba(214,232,242,.5)'; X.lineWidth = 1.5; X.lineCap = 'butt'; X.beginPath(); for (let i = 0; i < 90; i++) { const f = flakes[i % 50], v = 1.5 + f[2] * .8, y = ((f[1] + i * .137 + G.t * v) % 1.1 - .05) * h, x = ((f[0] + i * .311) % 1.05) * w; X.moveTo(x, y); X.lineTo(x - 3, y + 17 + f[2] * 14); } X.stroke(); } if (E.flash > 0 && !calm && vf) { X.fillStyle = `rgba(235,244,255,${E.flash * .9})`; X.fillRect(0, 0, w, h); }
  if (G.frozen) { X.fillStyle = 'rgba(38,92,110,.3)'; X.fillRect(0, 0, w, h); } if (inside && G.temp < 16) { const k = clamp((16 - G.temp) / 12, 0, 1); X.fillStyle = `rgba(150,200,240,${k * .22})`; X.fillRect(0, 0, w, h); X.fillStyle = '#fff'; for (const f of flakes) { X.globalAlpha = k * .8; X.beginPath(); X.arc(((f[0] + Math.sin(G.t * .5 + f[2] * 9) * .03) % 1) * w, ((f[1] + G.t * (.05 + f[2] * .06)) % 1) * h, 1.5 + f[2] * 2, 0, 7); X.fill(); } X.globalAlpha = 1; } if (inside && G.temp > 25) { X.fillStyle = `rgba(255,110,20,${clamp((G.temp - 25) / 20, 0, 1) * .24})`; X.fillRect(0, 0, w, h); }
  if (G.hole && vf) { X.strokeStyle = '#ffffffc0'; X.lineWidth = 2; X.lineCap = 'butt'; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .25 + (i % 4) * .28, y = (inside ? 5 : 1.5) - ((G.t * 9 + i * 1.7) % (inside ? 5.2 : 1.8)), [x0, y0] = scr(HOLE.x + Math.cos(a) * r, y, hz + Math.sin(a) * r), [, y1] = scr(HOLE.x, y + .8, hz), [, y2] = scr(HOLE.x, y, hz); X.beginPath(); X.moveTo(x0, y0); X.lineTo(x0, y0 + (y1 - y2)); X.stroke(); } }
  if (started) {
    for (const q of people) if (q !== you && !q.gone && region(q.p.z) === G.view && Math.hypot(q.p.x - you.p.x, q.p.z - you.p.z) < (q.busy ? 40 : 3.4) && q.state !== 'soup') { const [x, y] = scr(q.pts[0].x, q.pts[0].y + .5 * q.s, q.pts[0].z); if (q.bubT <= 0 && q.state !== 'loop') outlined(q.busy ? '! ' + q.name : q.name, x, y - 6, 13, q.busy ? '#ecd247' : '#fff', true); }
    for (const q of people) if (q.bubT > 0 && region(q.p.z) === G.view) { const [x, y] = scr(q.pts[0].x, q.pts[0].y + .35 * q.s, q.pts[0].z); if (x > -20 && x < w + 20 && y > 0 && y < h) bubble(x, y, q.bubble); } if (E.sorry > 0 && G.view === 'office') { const [x, y] = scr(29.7, 1.5, 19.4); bubble(x, y, 'sorry.'); }
    undoBar(); wayOut(); target = look(); const b = $('act'); b.textContent = target ? target.label : 'Act'; b.disabled = !target; if (target?.at) { const [x, y] = scr(...target.at), bob = Math.sin(performance.now() / 160) * 3; X.beginPath(); X.moveTo(x - 9, y - 22 + bob); X.lineTo(x + 9, y - 22 + bob); X.lineTo(x, y - 9 + bob); X.closePath(); X.fillStyle = '#ecd247'; X.strokeStyle = '#0a0d12'; X.lineWidth = 3; X.stroke(); X.fill(); outlined((touch ? '' : 'E: ') + target.label, x, y - 35 + bob, 16, '#fff', true); }
    if (you.state === 'loop' || you.state === 'soup') outlined((touch ? 'Jump' : 'Space') + (you.state === 'soup' ? ' to get out' : ' to get out ' + (vf.id === 'base' ? 'in the basement' : vf.id === 'roof' ? 'on the roof' : 'on ' + vf.name.toLowerCase())), w / 2, h * .6, 20, '#ecd247');
    S.cards.slice(0, 4).forEach((c, i) => card(12, 12 + i * 49, ...c)); if (region(you.p.z) === 'shaft') { X.fillStyle = '#0a0d12'; X.fillRect(w / 2 - 50, h * .17, 100, 58); outlined(G.floor === 0 ? 'G' : G.floor, w / 2, h * .17 + 31, 42, G.floor < 14 ? '#ff5040' : '#ecd247'); }
    if (joy.on && joy.touch) { X.strokeStyle = '#ffffffa0'; X.lineWidth = 3; X.beginPath(); X.arc(joy.sx, joy.sy, 52, 0, 7); X.stroke(); X.fillStyle = '#ffffffa0'; X.beginPath(); X.arc(joy.sx + joy.x * 52, joy.sy + joy.y * 52, 22, 0, 7); X.fill(); }
    if (S.t < 9) { S.t += real; X.globalAlpha = clamp(9 - S.t, 0, 1); outlined(touch ? 'Drag to walk' : 'WASD or arrows to walk, E to act, Space to jump', w / 2, h * .62, touch ? 20 : 18); X.globalAlpha = 1; }
  }
  const n = S.news; if (n) { n.t += real; const k = clamp(Math.min(n.t / .2, (3.6 - n.t) / .2), 0, 1), H = 66 * k, y = h * .27 - H / 2; if (n.t > 3.6) S.news = null; X.fillStyle = '#1b2d31f2'; X.fillRect(0, y, w, H); X.save(); X.strokeStyle = '#ecd247'; X.lineWidth = 4; X.setLineDash([18, 10]); X.beginPath(); X.moveTo(0, y); X.lineTo(w, y); X.moveTo(0, y + H); X.lineTo(w, y + H); X.stroke(); X.restore(); if (k > .9) { const a = 'INCIDENT ' + n.n + '  ', c = n.name.toUpperCase(); let z = 26; font(z); while (X.measureText(a + c).width > w - 30) font(--z); const W = X.measureText(a + c).width, x = (w - W) / 2; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillStyle = '#fff'; X.fillText(a, x, y + H / 2 + 1); X.fillStyle = '#ecd247'; X.fillText(c, x + X.measureText(a).width, y + H / 2 + 1); } }
}
const TCT = window.TCT = { gl, auto: true, draw: true, S, E, G, people, props, you, kevin, gary, pam, keys, devices, act, jump, tick, press, look, begin, say };
function tick(real) { let n = Math.max(1, Math.ceil(real / .02)); for (let i = 0; i < n; i++) if ($('panel').hidden) step(real / n); narrator(); if (!TCT.draw) return; view(real); drawPeople(); drawProps(); gl.render(scene, cam); screen(real); }
let lt = 0, avg = 16, calmT = 0; // slow phones get fewer pixels, then no shadows
function loop(t) { const raw = t - lt, d = clamp(raw / 1000, 0, .06); lt = t; if (raw < 200) avg = lerp(avg, raw, .03); if (started && t - calmT > 4000) { calmT = t; if (avg > 27 && level < 3) { level++; if (level < 3) gl.setPixelRatio(level === 1 ? 1.25 : 1); else { gl.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } gl.setSize(w, h, false); } } if (TCT.auto) tick(d); requestAnimationFrame(loop); } requestAnimationFrame(loop);

/* ---------- menus ---------- */
function begin() { if (started) return; started = S.started = true; S.t = 0; $('title').hidden = true; for (const i of ['act', 'jump', 'log']) $(i).hidden = false; say('title', { force: true }); setTimeout(() => say('start'), 1200); setTimeout(() => { if (gary.state === 'loop') say('gary_see', { every: 999 }); }, 14000); }
$('start').onclick = () => { audio(); hit('button'); begin(); };
function log(open) { const p = $('panel'); p.hidden = !open; if (!open) return; const n = Object.keys(S.found).length, l = $('list'); $('count').textContent = `${n} of ${INC.length} incidents`; l.replaceChildren(...INC.map(i => { const d = document.createElement('div'); d.className = S.found[i.id] ? 'ok' : ''; const a = document.createElement('strong'), b = document.createElement('span'); a.textContent = S.found[i.id] ? i.name : 'Not yet'; b.textContent = S.found[i.id] ? 'status: filed' : i.hint; d.append(a, b); return d; })); $('close').focus({ preventScroll: true }); }
$('log').onclick = () => { audio(); hit('button'); log(true); }; $('close').onclick = () => { hit('button'); log(false); };
const lab = () => { $('snd').textContent = A.muted ? 'Sound off' : 'Sound on'; $('snd').setAttribute('aria-pressed', !A.muted); }; lab(); $('snd').onclick = () => { audio(); mute(!A.muted); lab(); };
document.addEventListener('visibilitychange', () => { if (A.ac) document.hidden ? A.ac.suspend() : A.ac.resume(); });
