// Orders from the manager, the APPROVED stamp, the magnet and the incident report.
import * as T from './three.module.min.js';
import { G, scene, COL, VIEW, mesh, sign, B, Y, O, clamp, lerp, rnd, boxes, solid, region, props, HOLE, LIFT, FLOORS, byId, floorOf, below, CHUTE, devices, spots, copyProp, CEIL, SX, SZ } from './world.js';
import { people, ev, giveCrown } from './people.js';
import { S, E, INC, inc, press, machine, near, vol, holeAt } from './events.js';
import { say, hit } from './audio.js';
import { BOSS } from './floors.js';
Object.assign(E, { marks: [], doors: [], staffers: [], auto: [], cctv: null, mag: null });
INC.push(...[['mgmt', 'Went to see the manager', 'Floor 3. Please wait'], ['boss', 'Became the manager', 'The chair is free'], ['orders', 'Gave every order', 'Eight ways to manage'], ['stamp', 'Approved something', 'A stamp lies around in HR'], ['mug', 'Promoted an object', 'It has potential'], ['door', 'Approved a wall', 'Stand close and stamp'], ['hole', 'Made the hole official', 'It could be bigger'], ['promo', 'Reached CHIEF', 'Approve someone three times'], ['magnet', 'Everything was magnetic', 'Facilities has a switch'], ['magall', 'Attracted the elevator', 'Stay magnetic until the end'], ['share', 'Filed a report', 'Open this log and share']].map(([id, name, hint]) => ({ id, name, hint })));
const add = (o, id) => { G.groups?.[id]?.add(o); return o; }, up = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), staff = id => people.filter(p => p !== S.you && !p.fixed && floorOf(p.p.z) && p.state !== 'loop' && p.state !== 'soup' && (!id || region(p.p.z) === id));
const look = (id, x, z, t) => { E.cctv = { x, z: byId(id).z + z, t }; };
const later = []; const after = (t, f) => later.push({ t, f });
const free = p => { p.route = null; p.busy = null; p.trip = null; p.bal = 0; p.gate = 0; };

/* ---------- the manager ---------- */
export function sitDown() { const y = S.you; ev.put?.(); y.sit = 1; y.route = null; y.v.set(0, 0, 0); y.teleport(BOSS.x, .22, BOSS.z + .1); y.f = 1; inc('boss'); say('boss', { force: true, every: 30 }); hit('click', .6); deal(); }
export function standUp() { const y = S.you; if (!y.sit) return; y.sit = 0; E.cctv = null; y.teleport(BOSS.x - 1.1, 0, BOSS.z + .1); }
const ALL = [
  ['harder', 'Work harder.', () => { G.hustle = 9; for (const p of staff('office')) { p.wait = 0; } look('office', 9, 17, 6); after(9, () => { G.hustle = 0; for (const p of staff('office')) p.knock(0, 1, 0, .2); }); }],
  ['box', 'Think outside the box.', () => { look('office', 25, 19, 7); const o = props.find(o => o.type === 'box'); for (let i = 0; i < 28; i++) after(.5 + i * .13, () => { const c = copyProp(o); if (c) { c.p.set(rnd(14, 36), 9, rnd(11, 27)); c.v.set(0, -3, 0); c.w.set(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)); } }); }],
  ['circle', 'Let’s circle back.', () => { const l = staff().slice(0, 10); l.forEach((p, i) => { free(p); p.teleport(HOLE.x + Math.cos(i * .63) * 3, 0, HOLE.z + Math.sin(i * .63) * 3); p.state = 'stand'; }); E.circle = { l, t: 14 }; look('office', HOLE.x, HOLE.z, 8); }],
  ['costs', 'Cut costs.', () => { look('office', 9, 17, 3.6); let i = 0; for (const o of props) if (['chair', 'stool', 'sofa'].includes(o.type) && !o.held && region(o.p.z) === 'office' && i < 34) { const t = .8 + i++ * .06; after(t, () => { if (!o.held) o.push(0, 15, 0, 8); }); after(t + .5, () => { if (o.held) return; o.p.set(CHUTE.x + rnd(-1.2, 1.2), 3.6, CHUTE.z + rnd(-1.2, 1.2)); o.v.set(0, -3, 0); }); } after(3.7, () => { if (S.you.sit) look('base', CHUTE.x, 9, 3.4); }); }],
  ['hands', 'All hands meeting. Now.', () => { staff().forEach((p, i) => after(.6 + i * .22, () => { if (p.state === 'loop') return; free(p); p.teleport(rnd(28, 36), 6, byId('mgmt').z + rnd(10, 15)); p.state = 'rag'; p.t = 0; p.vel.forEach(q => q.set(rnd(-1, 1), -4, rnd(-1, 1))); hit('thud', rnd(.9, 1.2), .4); })); }],
  ['paper', 'We are going paperless.', () => { look('office', 25, 14, 7); E.papers = 6; }],
  ['next', 'Take it to the next level.', () => { look('office', 9, 17, 2.4); const l = staff().filter(p => region(p.p.z) !== 'roof'); l.forEach((p, i) => { const t = 1 + (i % 6) * .12; after(t, () => p.knock(0, 15, 0)); after(t + .5, () => { const F = FLOORS[FLOORS.indexOf(floorOf(p.p.z)) - 1]; if (!F || p.state === 'loop') return; const f0 = floorOf(p.p.z); p.teleport(clamp(p.p.x, F.x0 + 2, F.x1 - 2), .4, F.z + clamp(p.p.z - f0.z, 2, F.d - 2)); p.knock(0, 5, 0); }); }); after(2.5, () => { if (S.you.sit) E.cctv = null; }); }],
  ['base', 'Let’s touch base.', () => { look('base', CHUTE.x, 9, 7); staff().forEach((p, i) => after(.8 + i * .25, () => { if (p.state === 'loop') return; free(p); p.teleport(CHUTE.x + rnd(-1, 1), 3.6, CHUTE.z + rnd(-1, 1)); p.state = 'rag'; p.t = 0; p.vel.forEach(q => q.set(rnd(-1, 1), -5, rnd(-1, 1))); hit('thud', rnd(.9, 1.2), .4); })); }]
].map(([id, t, go]) => ({ id, t, go }));
const given = new Set(), bag = [];
function deal() { while (bag.length < 4) bag.push(...ALL.filter(o => !bag.includes(o)).sort(() => Math.random() - .5)); ORDERS.menu = bag.splice(0, 4); }
export const ORDERS = { menu: [], all: ALL, give(o) { if (E.ordering || G.frozen) return; E.ordering = 9; given.add(o.id); hit('approved', .8); say('o_' + o.id, { force: true, every: 1 }); o.go(); if (given.size === ALL.length) inc('orders'); deal(); } };

/* ---------- the stamp ---------- */
const RANK = ['', 'SENIOR ', 'VICE ', 'CHIEF '], NAME = { redmug: 'MUG', can: 'CYLINDER', cooler: 'WATER COOLER', rocket: 'ROCKET CHAIR' };
export function approvable(y, face) { // the nearest thing worth approving
  let best = { k: 'stamp', kind: 'you', label: 'Approve yourself', at: null }, bd = 1.55; const p = y.p, F = floorOf(p.z); if (!F) return best; const at = (x, h, z) => [x, h, z];
  for (const q of people) if (q !== y && q.state !== 'loop' && q.state !== 'soup') { const d = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (d < bd && Math.abs(q.p.y - p.y) < 1.5) { bd = d; best = { k: 'stamp', kind: 'person', q, label: 'Approve', at: at(q.p.x, q.p.y + 1.95 * q.s, q.p.z) }; } }
  for (const o of props) if (!o.held) { const d = Math.hypot(o.p.x - p.x, o.p.z - p.z) - (o.big ? o.r * .7 : 0) + .15; if (d < bd && Math.abs(o.p.y - p.y) < 1.9) { bd = d; best = { k: 'stamp', kind: 'prop', o, label: 'Approve', at: at(o.p.x, o.p.y + o.e[1] + .15, o.p.z) }; } }
  for (const d of devices) if (d.id !== 'boss') { const m = Math.hypot(d.x - p.x, d.z - p.z) - .1; if (m < bd) { bd = m; best = { k: 'stamp', kind: 'device', d, label: 'Approve', at: at(d.x, d.y ?? 1.05, d.z) }; } }
  const h = Math.hypot(p.x - HOLE.x, p.z - F.z - HOLE.z) - HOLE.r; if (G.hole && h < Math.min(1.1, bd)) { bd = h; best = { k: 'stamp', kind: 'hole', label: 'Approve the hole', at: at(HOLE.x, .3, HOLE.z + F.z) }; }
  if (best.kind !== 'you') return best; const x = p.x + face.x * .8, z = p.z + face.z * .8;
  for (const b of boxes) if (b.wall && x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35 && floorOf(b.z0) === F) return { k: 'stamp', kind: 'wall', b, label: 'Approve the wall', at: at(clamp(p.x, b.x0, b.x1), 1.2, clamp(p.z, b.z0, b.z1)) };
  if (F.id !== 'roof') for (const s of ['x', 'z']) if (s === 'x' ? p.z - F.z < 1.1 : p.x - F.x0 < 1.1) return { k: 'stamp', kind: 'outer', s, label: 'Approve the wall', at: s === 'x' ? at(p.x, 1.6, F.z) : at(F.x0, 1.6, p.z) };
  return best;
}
export function approve(t, by) {
  const at = t.at || [by.p.x, by.p.y + 1.6, by.p.z]; E.marks.push({ x: at[0], y: at[1], z: at[2], t: 0 }); E.stat.stamps++; hit('thud', 1.5); hit('approved', 1.1, .7); inc('stamp');
  if (t.kind === 'you' || t.kind === 'person') promote(t.kind === 'you' ? by : t.q);
  else if (t.kind === 'prop') { const o = t.o; if (o.staff) { say('st_again', { every: 30 }); return; } o.staff = 'SENIOR ' + (NAME[o.type] || o.type.toUpperCase()); o.hop = .4; E.staffers.push(o); if (E.staffers.length > 10) E.staffers.shift().staff = null; inc('mug'); say('st_prop', { force: true, every: 14 }); }
  else if (t.kind === 'device') { E.auto.push({ d: t.d, n: 3, t: 1.5 }); say('st_button', { force: true, every: 14 }); }
  else if (t.kind === 'hole') { E.bigHole = 30; inc('hole'); say('st_hole', { force: true, every: 10 }); hit('rumble'); }
  else { inc('door'); doorway(t, by); say(t.kind === 'wall' ? 'st_wall' : 'st_outer', { force: true, every: 14 }); }
}
function promote(q) { if (q.fixed) { say('st_pam', { force: true, every: 5 }); return; } q.base ||= q.name; q.rank = Math.min(3, (q.rank || 0) + 1); q.name = RANK[q.rank] + q.base; q.want = 1 + q.rank * .17; if (q.rank === 3) { inc('promo'); giveCrown(q); say('st_chief', { force: true, every: 6 }); } else if (q === S.you) say('st_you', { force: true, every: 10 }); else if (q === S.kevin) { E.kevFast = 45; E.kevT = Math.min(E.kevT, 2); say('st_kevin', { force: true, every: 10 }); } else say('st_man', { every: 12 }); if (q !== S.you) q.say('thank you.', 2); }
const frameParts = [[B(1.7, 2.6, .22), '#2b3236', 0, 1.3, 0], [B(1.24, 2.25, .3), '#07090c', 0, 1.13, 0], [B(1.7, .3, .32), '#2aa876', 0, 2.5, 0], [B(.12, 2.4, .32), '#2aa876', -.78, 1.2, 0], [B(.12, 2.4, .32), '#2aa876', .78, 1.2, 0]];
function doorway(t, by) {
  const F = floorOf(by.p.z), s = t.kind === 'wall' ? t.b.wall : t.s; let x, z;
  if (t.kind === 'wall') { const b = t.b, k = s === 'x' ? ['x0', 'x1'] : ['z0', 'z1'], len = b[k[1]] - b[k[0]], c = len < 1.9 ? (b[k[0]] + b[k[1]]) / 2 : clamp(s === 'x' ? by.p.x : by.p.z, b[k[0]] + .85, b[k[1]] - .85); x = s === 'x' ? c : (b.x0 + b.x1) / 2; z = s === 'z' ? c : (b.z0 + b.z1) / 2; boxes.splice(boxes.indexOf(b), 1); for (const [a, e] of [[b[k[0]], c - .72], [c + .72, b[k[1]]]]) if (e - a > .1) boxes.push({ ...b, [k[0]]: a, [k[1]]: e }); }
  else { x = s === 'x' ? clamp(by.p.x, F.x0 + 1, F.x1 - 1) : F.x0; z = s === 'z' ? clamp(by.p.z, F.z + 1, F.z + F.d - 1) : F.z; E.doors.push({ x, z, s, F, t: 1.5 }); }
  const m = mesh(frameParts, x, 0, z), l = sign('APPROVED', 1.3, .2, { col: '#fff', plain: true, size: .95 }); l.position.set(0, 2.5, .17); m.add(l); if (s === 'z') m.rotation.y = Math.PI / 2; add(m, F.id); }
function doorStep(dt) { for (const d of E.doors) { d.t -= dt; if (d.t > 0) continue; for (const p of people) if (!p.fixed && (p.state === 'stand' || p.state === 'rag') && !p.sit && Math.hypot(p.p.x - d.x, p.p.z - d.z) < .62 && p.p.y < 1.5) { const o = E.doors.filter(q => q !== d), to = o.length ? o[Math.random() * o.length | 0] : null, l = FLOORS.filter(f => f !== d.F && f.id !== 'roof'), F = to ? to.F : l[Math.random() * l.length | 0]; free(p); p.teleport(to ? to.x + (to.s === 'z' ? 1.2 : 0) : F.x0 + 1.4, .05, to ? to.z + (to.s === 'x' ? 1.2 : 0) : F.z + 9); if (to) to.t = .8; hit('whoosh', 1.2, vol(p.p)); if (p === S.you) say('st_through', { every: 45 }); } } }

/* ---------- everything is magnetic ---------- */
const METAL = [['stapler', 'can', 'tray', 'mug', 'redmug', 'stamp'], ['chair', 'stool', 'computer', 'bin', 'cooler', 'rocket'], ['desk', 'cabinet', 'fridge', 'server', 'shelf', 'table']];
function magnet(by) { if (E.mag) { E.mag.t = 0; return; } const p = by || (Math.random() < .5 ? S.kevin : S.you); if (!floorOf(p.p.z) || p.state === 'loop') return; E.mag = { p, t: 34, a: 0, l: [], r: .5 }; p.sit = 0; hit('rumble'); inc('magnet'); say(p === S.you ? 'mag_you' : 'mag_man', { force: true, every: 6 }); }
E.bigs.push(() => magnet());
function dropAll(k) { const M = E.mag; E.mag = null; if (!M) return; M.p.slow = 1; for (const q of M.l) { const o = q.o; o.held = null; o.awake = true; o.still = 0; const a = rnd(0, 6.3); o.v.set(Math.cos(a) * rnd(1, 4) * k, rnd(1, 4) * k, Math.sin(a) * rnd(1, 4) * k); o.w.set(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)); } hit('thud', .7); }
function magStep(dt) {
  const M = E.mag; if (!M || !dt) return; const p = M.p, F = floorOf(p.p.z); M.a += dt; M.t -= dt; const c = p.pts[2]; S.cards.push(['MAGNETIC: ' + (p === S.you ? 'YOU' : p.name), M.a < 6 ? 'attracting: staplers' : M.a < 14 ? 'attracting: chairs' : M.a < 25 ? 'attracting: furniture' : 'attracting: the elevator', 0]);
  if (!F || p.state === 'loop' || p.state === 'soup' || M.t <= 0) { dropAll(1); say('mag_off', { every: 5 }); return; }
  const lvl = M.a < 6 ? 0 : M.a < 14 ? 1 : 2, reach = 5 + M.a * .45; if (M.l.length < 46) for (const o of props) if (!o.held && !o.staff && floorOf(o.p.z) === F && METAL.findIndex(l => l.includes(o.type)) <= lvl && METAL.some(l => l.includes(o.type))) { const d = Math.hypot(o.p.x - c.x, o.p.z - c.z); if (d > reach) continue; if (d < M.r + o.r + .25) { o.wake(); o.held = M; const n = M.l.length; v1.copy(o.p).sub(c).normalize(); const y = 1 - 2 * ((n * .618) % 1), a = n * 2.4; M.l.push({ o, d: new T.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y * .8, Math.sin(a) * Math.sqrt(1 - y * y)).lerp(v1, .5).normalize(), r: M.r + o.r * .55 }); hit('click', rnd(.7, 1.3), .6); if (M.l.length >= 46) break; } else { const a = (o.big ? 34 : 26) * dt / d; if (!o.awake) o.wake(); o.still = 0; o.v.x += (c.x - o.p.x) * a; o.v.z += (c.z - o.p.z) * a; o.v.y += (o.p.y < 1.2 ? 17 : 12) * dt; o.v.multiplyScalar(1 - dt * 1.2); } }
  M.r = lerp(M.r, .42 + .17 * Math.cbrt(M.l.reduce((s, q) => s + (q.o.big ? 7 : q.o.r > .25 ? 2 : .5), 0)), dt * 3); p.slow = 1 / (1 + M.l.length * .018);
  const flip = G.flip ? -1 : 1; for (const q of M.l) { const o = q.o; v1.copy(q.d).multiplyScalar(q.r).add(c); v1.y = G.flip ? Math.min(CEIL - .3, v1.y) : Math.max(o.e[1] * .8, v1.y + .2); o.p.lerp(v1, Math.min(1, dt * 14)); o.dirty = true; }
  if (M.r > .85 && Math.hypot(p.v.x, p.v.z) > .8) for (const q of people) if (q !== p && !q.fixed && q.state === 'stand' && Math.hypot(q.p.x - p.p.x, q.p.z - p.p.z) < M.r + .45 && Math.abs(q.p.y - p.p.y) < 1) q.knock(p.v.x * 1.6, 3.5, p.v.z * 1.6);
  if (M.t < 3 && !M.lift && F.id !== 'roof' && G.cabs[F.id] && !G.ride) { M.lift = 1; const m = G.cabs[F.id]; E.cabOut = { m, x: m.position.x, z: m.position.z, y: m.position.y, t: 0, p, F }; hit('rumble'); say('mag_lift', { force: true, every: 6 }); }
}
function cabStep(dt) { const C = E.cabOut; if (!C || !dt) return; C.t += dt; const m = C.m; if (C.t < 1.7) { const k = (C.t / 1.7) ** 2, y = Math.sin(k * Math.PI) * 1.2; m.position.set(lerp(C.x, C.p.p.x, k), C.y + y + k * .4, lerp(C.z, C.p.p.z, k)); m.rotation.y = k * 1.2; if (floorOf(C.p.p.z) !== C.F) C.t = 1.7; } else if (!C.hit) { C.hit = 1; C.at = m.position.clone(); if (E.mag) { inc('magall'); dropAll(2.2); } G.shake = 1.2; hit('thud', .5, 1.4); if (floorOf(C.p.p.z) === C.F) C.p.knock(rnd(-5, 5), 7, 7); } else { const k = clamp((C.t - 4.5) / 3, 0, 1), e = k * k * (3 - 2 * k); m.position.set(lerp(C.at.x, C.x, e), Math.max(0, lerp(C.at.y, C.y, clamp((C.t - 1.7) * 3, 0, 1))), lerp(C.at.z, C.z, e)); m.rotation.y = 1.2 * (1 - e); if (k >= 1) { m.position.set(C.x, C.y, C.z); m.rotation.y = 0; E.cabOut = null; } } }

/* ---------- machines and the clock ---------- */
E.setups.push(() => { machine('boss', BOSS.x, BOSS.z, () => 'Sit down', by => { if (by === S.you) sitDown(); }, { bare: 1, y: 2.3, kev: 0 }); machine('magnet', 36.6, 4.6, () => E.mag ? 'Magnet off' : 'Magnet', magnet);
  mesh([[new T.TorusGeometry(.42, .15, 10, 20, Math.PI), COL.red, 0, .55, 0], [B(.3, .5, .3), COL.red, -.42, .32, 0], [B(.3, .5, .3), COL.red, .42, .32, 0], [B(.32, .2, .32), COL.white, -.42, .1, 0], [B(.32, .2, .32), COL.white, .42, .1, 0]], 37.7, 0, 4.4); solid(37.7, 4.4, 1.2, .4, 1.1); });
E.undoPlug.push(u => { if (['stamp', 'ext'].includes(S.held?.type)) u.push([S.held.type === 'stamp' ? 'Put stamp down' : 'Put down', () => ev.put()]); if (E.mag) u.push(['Magnet off', () => { E.mag.t = 0; }]); });
E.plug.push((dt, real) => {
  for (const m of E.marks) m.t += real; E.marks = E.marks.filter(m => m.t < 1.7);
  if (E.cctv && ((E.cctv.t -= real) <= 0 || !S.you.sit)) E.cctv = null; if (!dt) return;
  if (E.ordering > 0 && (E.ordering -= dt) <= 0) E.ordering = 0;
  for (let i = 0; i < later.length; i++) { const l = later[i]; if ((l.t -= dt) <= 0) { later.splice(i--, 1); l.f(); } }
  if (E.circle) { const C = E.circle; C.t -= dt; C.l.forEach((p, i) => { if (p.state === 'stand' && region(p.p.z) === 'office') { const a = i * .63 + (14 - C.t) * .62; p.route = [[HOLE.x + Math.cos(a + .25) * 3, HOLE.z + Math.sin(a + .25) * 3]]; } }); if (C.t <= 0) { E.circle = null; for (const p of C.l) p.route = null; } }
  if (E.papers > 0) { E.papers -= dt; for (const o of props) if (o.type === 'paper' && !o.held && region(o.p.z) === 'office') { o.wake(); o.still = 0; const x = 25 - o.p.x, z = 14 - o.p.z, d = Math.hypot(x, z) || 1; o.v.x += (x / d * 9 - z / d * 14) * dt; o.v.z += (z / d * 9 + x / d * 14) * dt; o.v.y += (o.p.y < 2.5 ? 28 : 12) * dt; o.v.multiplyScalar(1 - dt * .8); o.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)); } }
  for (const o of E.staffers) { if (o.held || !o.staff) continue; const F = floorOf(o.p.z); if (!F) continue; if ((o.hop -= dt) <= 0 && Math.abs(o.v.y) < .4) { o.hop = rnd(.7, 1.5); if (!o.aim || Math.random() < .12 || floorOf(o.aim.z) !== F) { const l = spots.filter(s => floorOf(s.z) === F); o.aim = l[Math.random() * l.length | 0]; } if (!o.aim) continue; const x = o.aim.x - o.p.x, z = o.aim.z - o.p.z, d = Math.hypot(x, z) || 1; o.wake(); o.still = 0; o.v.set(x / d * 2.4, o.big ? 3.2 : 4.2, z / d * 2.4); o.w.set(0, rnd(-3, 3), 0); hit('click', .6, .4 * vol(o.p)); } }
  E.auto = E.auto.filter(a => { a.t -= dt; if (a.t > 0) return true; a.t = 2.6; const by = a.d.id === 'lift' ? null : S.kevin; if (by && !['boss', 'weather'].includes(a.d.id) || a.d.id === 'weather') press(a.d, S.kevin); return --a.n > 0; });
  if (E.bigHole > 0) { E.bigHole -= dt; HOLE.r = lerp(HOLE.r, E.bigHole > 0 ? 2.5 : 1.35, dt * 3); } else if (HOLE.r !== 1.35) { HOLE.r = lerp(HOLE.r, 1.35, dt * 3); if (HOLE.r < 1.36) HOLE.r = 1.35; }
  for (const p of people) if (p.want && !E.small.has(p) && Math.abs(p.s - p.want) > .005 && p.s >= .99) p.s = lerp(p.s, p.want, Math.min(1, dt * 4));
  if (E.kevFast > 0) { E.kevFast -= dt; E.kevT = Math.min(E.kevT, 5); }
  doorStep(dt); magStep(dt); cabStep(dt); if (S.you.slow && !E.mag) S.you.slow = 1;
});

/* ---------- the incident report ---------- */
const verdict = s => E.stat.falls >= 3 ? 'Left the building often. The building kept taking them back.' : E.shoves >= 12 ? 'Works closely with others. Others have asked for distance.' : E.stat.stamps >= 6 ? 'Approves of everything. This is the problem.' : E.stat.lost >= 12 ? 'Has lost more items than Lost and Found can find.' : E.stat.buttons >= 10 ? 'Was told not to press buttons. Pressed all of them.' : Object.keys(s).length >= 25 ? 'Meets expectations. We have lowered expectations.' : E.stat.buttons + E.shoves < 3 ? 'Did nothing wrong. We are looking into it.' : 'A promising start. Please stop.';
export const later_ = after;
export const REPORT = { ready: null, url: '', can: () => { try { return !!(navigator.canShare && REPORT.ready && navigator.canShare({ files: [REPORT.ready] })); } catch { return false; } },
  make(gl) { const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), F = 'Arial,Helvetica,sans-serif'; x.fillStyle = '#1b2d31'; x.fillRect(0, 0, 1080, 1350);
    const H = 560, a = gl.width / gl.height, A = 1080 / H, sw = a > A ? gl.height * A : gl.width, sh = a > A ? gl.height : gl.width / A; x.drawImage(gl, (gl.width - sw) / 2, (gl.height - sh) * .42, sw, sh, 0, 0, 1080, H);
    x.fillStyle = '#ecd247'; x.fillRect(0, H, 1080, 26); x.fillStyle = '#0a0d12'; for (let i = -1; i < 30; i++) { x.beginPath(); x.moveTo(i * 52, H + 26); x.lineTo(i * 52 + 26, H + 26); x.lineTo(i * 52 + 52, H); x.lineTo(i * 52 + 26, H); x.fill(); }
    x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `italic bold 92px ${F}`; x.fillText('INCIDENT', 56, 694); const w0 = x.measureText('INCIDENT ').width; x.fillStyle = '#ecd247'; x.fillText('REPORT', 56 + w0, 694);
    const n = Object.keys(S.found).length, E2 = E.stat, rows = [['Buttons pressed, after being told not to', E2.buttons], ['Coworkers shoved', E.shoves], ['Items now in Lost and Found', E2.lost], [E2.stamps ? 'Things approved without reading' : 'Times you left the building', E2.stamps || E2.falls], ['Incidents caused', n + ' of ' + INC.length]]; rows.forEach(([t, v], i) => { const y = 772 + i * 66; x.fillStyle = '#0f1d21'; x.fillRect(56, y - 44, 968, 58); x.fillStyle = '#32afd9'; x.fillRect(56, y - 44, 7, 58); x.fillStyle = '#e4ecee'; x.font = `italic 34px ${F}`; x.textAlign = 'left'; x.fillText(t, 86, y - 4); x.fillStyle = '#ecd247'; x.font = `italic bold 38px ${F}`; x.textAlign = 'right'; x.fillText(v, 1000, y - 3); });
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `italic bold 40px ${F}`; let l = '', y = 1136; for (const q of verdict(S.found).split(' ')) { if (x.measureText(l + q).width > 960) { x.fillText(l, 56, y); y += 50; l = ''; } l += q + ' '; } x.fillText(l, 56, y);
    x.fillStyle = '#ecd247'; x.font = `bold 38px ${F}`; x.fillText('@testchambertheory', 56, 1300); x.textAlign = 'right'; x.fillStyle = '#9fb2b7'; x.font = `30px ${F}`; x.fillText('Employee: you', 1024, 1300); REPORT.url = c.toDataURL('image/png'); const b = atob(REPORT.url.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); REPORT.ready = new File([u], 'incident-report.png', { type: 'image/png' }); inc('share'); } };
export function share() { if (REPORT.can()) { navigator.share({ files: [REPORT.ready], title: 'Incident report' }).catch(() => {}); return; } const a = document.createElement('a'); a.href = REPORT.url; a.download = 'incident-report.png'; document.body.append(a); a.click(); a.remove(); }
