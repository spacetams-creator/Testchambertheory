// The staff: flat black cut-outs facing the camera, their ragdolls, and what they do all day.
import * as T from './three.module.min.js';
import { G, scene, COL, VIEW, merge, mesh, vmat, outline, B, Y, O, clamp, lerp, rnd, boxes, groundAt, pushOut, force, region, throughHatch, path, spots, props, HOLE, MOON, LIFT, HATCH, CEIL, floorOf, below, upside, VOID, seen, inDrop } from './world.js';
export const people = [], ev = {}; export const newGear = n => [n, item(n)]; // ev: called when something happens to someone
const R = VIEW.right, K = VIEW.back, U = new T.Vector3(0, 1.1, 0), v = () => new T.Vector3(), a1 = v(), a2 = v(), a3 = v(), side = v(), m4 = new T.Matrix4();
const HIP = .44, NECK = 1.1, HEAD = 1.43, ARM = [.37, .36], LEG = .46;

const BLACK = new T.MeshLambertMaterial({ color: '#ffffff' }), INKC = new T.Color('#0b0c0e'), COPY = new T.Color('#78828a'), MAX = 64;
const torso = new T.LatheGeometry([[0, .8], [.1, .8], [.17, .77], [.24, .7], [.275, .6], [.3, .3], [.335, 0], [0, 0]].map(p => new T.Vector2(...p)), 24).scale(1, 1, .5).translate(0, -.1, 0); torso.computeVertexNormals();
const down = (r0, r1, l) => new T.CylinderGeometry(r0, r1, l, 12).translate(0, -l / 2, 0);
const parts = { head: [new T.SphereGeometry(.33, 28, 20).scale(1.06, 1, .8), 1], torso: [torso, 1], arm: [down(.068, .055, ARM[0]), 2], fore: [down(.055, .045, ARM[1]), 2], joint: [new T.SphereGeometry(.055, 10, 8), 4], leg: [down(.1, .105, LEG), 2] };
for (const n in parts) { const [g, c] = parts[n], geo = merge([[g, '#fff']]); if (g.type === 'CylinderGeometry') geo.attributes.puff.array.forEach((_, i, a) => { if (i % 3 === 1) { const y = geo.attributes.position.getY((i / 3) | 0); a[i] = y > -.01 ? 1 : -1; } }); const im = new T.InstancedMesh(geo, BLACK, MAX * c), ol = new T.InstancedMesh(geo, outline(.4), MAX * c); ol.instanceMatrix = im.instanceMatrix; im.frustumCulled = ol.frustumCulled = false; im.castShadow = true; scene.add(im, ol); parts[n] = { im, n: 0 }; }
const add = (n, m) => { const p = parts[n]; p.im.setColorAt(p.n, tone); p.im.setMatrixAt(p.n++, m); }; let tone = INKC;
const frame = (o, up, s) => { a2.copy(up).normalize(); a1.crossVectors(a2, K).normalize(); a3.crossVectors(a1, a2); return m4.makeBasis(a1.multiplyScalar(s), a2.multiplyScalar(s), a3.multiplyScalar(s)).setPosition(o); };
const gear = {
  hat: [[new T.SphereGeometry(.31, 22, 10, 0, 7, 0, 1.5).scale(1.02, .95, .9), COL.yel, 0, .1, 0], [new T.CylinderGeometry(.42, .44, .045, 28), '#d1b11a', 0, .11, .03], [B(.09, .1, .5), '#d1b11a', 0, .37, 0]],
  bow: [[O(.13, 12, 8).scale(1.1, .95, .5), '#a34a78', -.13, .3, .2], [O(.13, 12, 8).scale(1.1, .95, .5), '#a34a78', .13, .33, .2], [O(.06), '#7d335a', 0, .31, .26], [B(.07, .16, .04), '#8d3d64', -.07, .18, .27, [0, 0, -.4]], [B(.07, .16, .04), '#8d3d64', .08, .2, .27, [0, 0, .4]]],
  tail: [[O(.17, 12, 10).scale(1, 1.2, .8), '#0b0c0e', .36, .2, -.05], [O(.13, 12, 10).scale(.9, 1.7, .8), '#0b0c0e', .47, -.02, -.05], [O(.07, 10, 8).scale(.8, 2, .8), '#0b0c0e', .5, -.24, -.05]],
  beard: [[new T.ConeGeometry(.21, .62, 14).rotateX(Math.PI).scale(1, 1, .5), '#d9dcdc', 0, -.4, .2], [O(.2, 14, 10).scale(1.1, .55, .5), '#e8eaea', 0, -.14, .23]],
  tie: [[B(.1, .09, .03), '#8c2f36', 0, .63, 0], [new T.CylinderGeometry(.045, .085, .34, 4, 1).scale(1, 1, .25), COL.red, 0, .42, 0], [new T.CylinderGeometry(.085, .005, .1, 4, 1).scale(1, 1, .25), COL.red, 0, .2, 0]],
  badge: [[B(.1, .14, .02), COL.white, 0, 0, 0], [B(.07, .05, .02), '#2f86a8', 0, .02, .008], [B(.03, .06, .02), '#2f86a8', 0, .1, 0]],
  crown: [[new T.CylinderGeometry(.24, .22, .14, 16, 1), COL.yel, 0, .34, 0], ...[0, 1, 2, 3, 4].map(i => [new T.ConeGeometry(.07, .16, 6), COL.yel, Math.cos(i * 1.26) * .19, .47, Math.sin(i * 1.26) * .19])],
  yellow: [[B(.12, .17, .02), COL.yel, 0, 0, 0], [B(.08, .05, .02), COL.ink, 0, .02, .008], [B(.03, .07, .02), COL.yel, 0, .12, 0]]
};
const item = (n, line = .3) => { const m = mesh(gear[n], 0, 0, 0, false, line); m.matrixAutoUpdate = false; m.receiveShadow = false; return m; };

/* ---------- poses: angles from straight down, on the screen plane ---------- */
export const POSE = {
  stand: t => ({ l: Math.sin(t * 1.7) * .02, A: [-.28, -.12], B: [.28, .12], L: 0, R: 0 }),
  walk: t => { const s = Math.sin(t * 9); return { l: .05, A: [-.35 + s * .35, -.2 + s * .5], B: [.35 + s * .35, .3 + s * .5], L: -s * .42, R: s * .42, y: Math.abs(Math.cos(t * 9)) * .04 }; },
  type: t => ({ l: .05, A: [.7, 1.5 + Math.sin(t * 16) * .12], B: [.9, 1.6 + Math.cos(t * 19) * .12], L: 0, R: 0 }),
  drink: t => ({ l: 0, A: [-.3, -.1], B: [.9, 2.5 + Math.sin(t) * .2], L: 0, R: 0 }),
  press: () => ({ l: .16, A: [-.5, -.7], B: [1.35, 1.45], L: -.15, R: .2 }),
  fall: t => ({ l: Math.sin(t * 5) * .14, A: [-2.3 + Math.sin(t * 13) * .4, -2.7 + Math.sin(t * 11) * .5], B: [2.3 + Math.sin(t * 12) * .4, 2.7 + Math.sin(t * 14) * .5], L: -.35 + Math.sin(t * 9) * .35, R: .35 + Math.sin(t * 8) * .35 }),
  hang: t => ({ l: Math.sin(t * 1.3) * .1, A: [-.5 + Math.sin(t) * .1, -.3], B: [2.9, 3.05], L: -.12 + Math.sin(t * 2) * .2, R: .12 + Math.sin(t * 2.3) * .2 }),
  cold: t => ({ l: Math.sin(t * 50) * .02, A: [.5, 1.6], B: [-.5, -1.6], L: 0, R: 0 }),
  carry: t => { const s = Math.sin(t * 9); return { l: 0, A: [.5, 1.5], B: [.7, 1.4], L: -s * .4, R: s * .4 }; },
  sit: t => ({ l: -.12, A: [.5, 1.2], B: [.9, 1.5], L: 1.2, R: 1.45, y: .2 }),
  talk: t => ({ l: 0, A: [-.3, -.1], B: [.8, 1.5 + Math.sin(t * 6) * .5], L: 0, R: 0 })
};
const LINKS = [[0, 1, HEAD - NECK], [1, 2, NECK - HIP], [1, 3, 0], [3, 4, ARM[1]], [1, 5, 0], [5, 6, ARM[1]], [2, 7, 0], [2, 8, 0], [0, 2, HEAD - HIP], [7, 8, 0]];
export class Person {
  constructor(name, x, z, who = '') {
    Object.assign(this, { name, who, p: new T.Vector3(x, 0, z), v: v(), s: 1, f: 1, state: 'stand', t: rnd(0, 9), clock: rnd(0, 9), wait: rnd(0, 6), pts: [...Array(9)].map(v), vel: [...Array(9)].map(v), from: null, bal: 0, route: null, bubble: '', bubT: 0, ground: true, gone: 0, busy: null, home: null });
    this.gear = (who === 'kevin' ? ['hat', 'badge'] : who === 'pam' ? ['bow', 'tail', 'badge'] : who === 'gary' ? ['tie', 'badge'] : who === 'you' ? ['yellow'] : ['badge']).map(n => [n, item(n, n === 'tail' ? .45 : .3)]); this.balls = null; people.push(this); this.shape(); }
  get fixed() { return this.who === 'pam' && !this.copy || !!this.ctrl; } // nothing moves Pam or the control group
  get flip() { return !this.fixed && upside(this.p.z); }
  say(s, t = 1.6) { this.bubble = s; this.bubT = t; }
  pose(P, out) { const ud = this.flip ? -1 : 1, s = this.s, f = this.f, at = (o, x, y) => o.copy(this.p).addScaledVector(R, x * f * s).addScaledVector(U, y * s * ud), sn = Math.sin, cs = Math.cos, y = P.y || 0, l = P.l; const nx = sn(l) * (NECK - HIP), ny = HIP + y + cs(l) * (NECK - HIP);
    at(out[2], 0, HIP + y); at(out[1], nx, ny); at(out[0], nx + sn(l * 1.4) * (HEAD - NECK), ny + cs(l * 1.4) * (HEAD - NECK));
    for (const [i, A, d] of [[3, P.A, -1], [5, P.B, 1]]) { const sx = nx + d * .22, sy = ny - .1, ex = sx + sn(A[0]) * ARM[0], ey = sy - cs(A[0]) * ARM[0]; at(out[i], ex, ey); at(out[i + 1], ex + sn(A[1]) * ARM[1], ey - cs(A[1]) * ARM[1]); }
    at(out[7], -.15 + sn(P.L) * LEG, HIP + y - cs(P.L) * LEG); at(out[8], .15 + sn(P.R) * LEG, HIP + y - cs(P.R) * LEG); }
  shape() { const t = this.clock, S = this.state, mv = Math.hypot(this.v.x, this.v.z); let P;
    if (S === 'loop' || S === 'soup') P = POSE.fall(t); else if (this.ride || this.sit) P = POSE.sit(t); else if (this.bal > 0 && !this.ground) P = POSE.hang(t); else if (!this.ground) P = POSE.fall(t * .6); else if (this.carrying) P = POSE.carry(mv > .3 ? t : 0); else if (mv > .3) P = POSE.walk(t); else if (S === 'press') P = POSE.press(t); else if (G.temp < 9 && !this.fixed && S !== 'you') P = POSE.cold(t); else P = (POSE[this.doing] || POSE.stand)(t); this.pose(P, this.pts); }
  knock(x, y, z, spin = 1) { // into a ragdoll
    if (this.fixed || this.state === 'loop' || this.state === 'soup' || this.gone) return; this.ride = null; this.sit = 0; this.on = null; const was = this.state; if (was !== 'rag') this.vel.forEach(q => q.copy(this.v)); this.state = 'rag'; this.t = 0; this.route = null; if (this.busy) { this.busy = null; } this.drop?.(); this.vel.forEach((q, i) => { const k = i < 2 ? 1 + .35 * spin : i > 6 ? 1 - .35 * spin : 1; q.x += x * k + rnd(-.5, .5); q.y += y + rnd(-.5, .5); q.z += z * k + rnd(-.5, .5); }); if (was !== 'rag') ev.knock?.(this); }
  ragdoll(dt) {
    const P = this.pts, Vv = this.vel, s = this.s, n = Math.min(4, Math.ceil(dt / .009)), d = dt / n; let fast = 0, low = false; const fl = this.flip; const light = this.bal > 0 ? 1.6 : .62;
    for (let q = 0; q < n; q++) { const old = P.map(p => [p.x, p.y, p.z]); for (let i = 0; i < 9; i++) { force(P[i], Vv[i], d, light); P[i].addScaledVector(Vv[i], d); }
      for (let k = 0; k < 6; k++) { for (const [a, b, l0] of LINKS) { let l = l0 * s; if (!l0) l = (a === 7 ? .3 : a === 2 ? .48 : .42) * s; a1.subVectors(P[b], P[a]); const m = a1.length() || .01, c = (m - l) / m / 2 * (a === 7 || a === 0 && b === 2 ? .5 : 1); P[a].addScaledVector(a1, c); P[b].addScaledVector(a1, -c); }
        for (let i = 0; i < 9; i++) { const r = (i === 0 ? .2 : i < 3 ? .14 : .06) * s, g = groundAt(P[i].x, P[i].z, P[i].y); if (g > VOID && P[i].y < g + r) P[i].y = g + r; if (fl && P[i].y > CEIL - r) P[i].y = CEIL - r; } }
      for (let i = 0; i < 9; i++) { a2.set(P[i].x, P[i].y - .05, P[i].z); if (pushOut(a2, .12 * s, .1)) { P[i].x = a2.x; P[i].z = a2.z; } }
      for (let i = 0; i < 9; i++) { const o = old[i]; Vv[i].set((P[i].x - o[0]) / d, (P[i].y - o[1]) / d, (P[i].z - o[2]) / d); const g = groundAt(P[i].x, P[i].z, P[i].y); if (g > VOID && P[i].y < g + .24 * s || fl && P[i].y > CEIL - .24 * s) { Vv[i].x *= Math.exp(-d * 7); Vv[i].z *= Math.exp(-d * 7); if (i === 2) low = true; } const sp = Vv[i].length(); if (sp > 24) Vv[i].multiplyScalar(24 / sp); } }
    fast = Vv[2].length(); this.p.set(P[2].x, P[2].y - .15 * s, P[2].z); this.v.copy(Vv[2]); this.ground = low;
    if (this.t > 1.5 && low && fast < .7 && !(G.wind > .1 && this.p.z < 12)) { this.state = 'up'; this.t = 0; this.from = P.map(p => p.clone()); this.p.y = fl ? CEIL : groundAt(this.p.x, this.p.z, this.p.y + .2); this.v.set(0, 0, 0); pushOut(this.p, .3 * s, 1); }
    if (region(this.p.z) === 'wing') { if (this.t > 1.1 && !low && this.v.y < -9 && this.p.y < -4 || this.t > 7) { this.state = 'stand'; this.ground = low; if (low) this.p.y = groundAt(this.p.x, this.p.z, this.p.y + .3); } } // long falls are done standing up, so you can steer
    else if (this.t > 9 && !fl && floorOf(this.p.z) && this.p.y > -.5 && G.wind < .1 && !G.frozen) { this.state = 'stand'; this.p.y = Math.max(0, groundAt(this.p.x, this.p.z, this.p.y + .3)); }
  }
  teleport(x, y, z) { const dx = x - this.p.x, dy = y - this.p.y, dz = z - this.p.z; this.p.set(x, y, z); this.pts.forEach(q => { q.x += dx; q.y += dy; q.z += dz; }); }
  common(dt) { // holes, the Moon hatch and falling off things. True if it took over
    const R0 = region(this.p.z); if (G.flip && this.p.y < 2.4 && (this.state === 'stand' || this.state === 'press') && this.flip) this.knock(0, 1, 0);
    const F = floorOf(this.p.z); if (F && G.hole && !F.nohole && this.state !== 'loop' && this.state !== 'soup' && Math.hypot(this.p.x - HOLE.x, this.p.z - F.z - HOLE.z) < HOLE.r + .1 && this.p.y < -.25 && this.p.y > -3) { this.ride = null; this.floor0 = F; this.state = 'loop'; this.t = 0; this.v.set(0, Math.min(this.v.y, -3), 0); this.bal = 0; ev.loop?.(this); }
    if (this.state === 'loop') { this.t += dt; this.v.y = Math.max(this.who === 'you' && !this.copy ? -7.5 : -13.5, this.v.y - 16 * dt); this.p.y += this.v.y * dt; this.p.x = lerp(this.p.x, HOLE.x + Math.sin(this.clock * 1.1) * .3, dt * 4); this.p.z = lerp(this.p.z, F.z + HOLE.z + Math.cos(this.clock * .9) * .3, dt * 4); if (this.p.y < -2.2) { this.p.y += HOLE.len; this.p.z += below(F).z - F.z; ev.pass?.(this); } this.shape(); if (!G.hole) this.out(); return true; }
    if (throughHatch(this.p)) { const kv = 5; this.teleport(MOON.x + rnd(-3, 3), 1.5, MOON.z - 4); this.state = 'rag'; this.t = 0; this.vel.forEach(q => q.set(rnd(-1, 1), 3, kv)); ev.moon?.(this); return true; }
    if (G.ph && F === G.ph.F && !this.sit && !this.fixed && (G.ph.wall ? this.p.y < 1.6 && Math.hypot(this.p.x - G.ph.x, this.p.z - G.ph.z) < .75 && (this.state === 'rag' || Math.hypot(this.v.x, this.v.z) > .8) : (this.state === 'rag' ? this.p.y < .55 : this.p.y < -.7) && this.p.y > -3 && Math.hypot(this.p.x - G.ph.x, this.p.z - G.ph.z) < G.ph.r + (this.state === 'rag' ? .05 : .25))) { ev.drop?.(this); return true; }
    if (F && !F.wing && this.p.y < -9) { ev.off?.(this); return true; }
    if (R0 === 'moon' && this.p.y < -7) { this.teleport(MOON.x, 4, MOON.z); this.vel.forEach(q => q.set(0, 0, 0)); this.v.set(0, 0, 0); }
    return false; }
  out(a = rnd(0, 6.3)) { this.state = 'rag'; this.t = 0; const r0 = HOLE.r + .35; this.p.set(HOLE.x + Math.cos(a) * r0, .5, HOLE.z + (floorOf(this.p.z)?.z || 0) + Math.sin(a) * r0); this.shape(); this.vel.forEach(q => q.set(Math.cos(a) * 4 + rnd(-1, 1), 6, Math.sin(a) * 4)); }
  move(dt, wx, wz, speed, grip = 14) { // walking body
    const wing = region(this.p.z) === 'wing', k = this.ground ? grip * (G.wet ? .16 : 1) * (wing && G.lean ? 1 - .92 * G.lean : 1) : Math.min(grip, 3); this.v.x += (wx * speed - this.v.x) * Math.min(1, k * dt); this.v.z += (wz * speed - this.v.z) * Math.min(1, k * dt);
    const y0 = this.v.y; force(this.p, this.v, dt, this.bal > 0 ? 1.5 : .5); if (this.bal > 0 && region(this.p.z) !== 'shaft') { this.v.y = y0 + (this.v.y - y0) * .16; if (this.who !== 'you') this.v.y += (1.1 - this.v.y) * dt * 2.5; this.v.y = Math.max(this.v.y, -1.1); if (this.p.y > 4.2) { this.p.y = 4.2; this.v.y = Math.min(0, this.v.y); } }
    const top = this.p.y; this.p.addScaledVector(this.v, dt); const fl = this.flip, bh = 1.6 * this.s; if (fl) this.p.y -= bh; const h = pushOut(this.p, .3 * this.s, bh); if (fl) this.p.y += bh; const g = fl ? -99 : groundAt(this.p.x, this.p.z, Math.max(top, this.p.y) + .02); this.fell = 0; if (fl) { this.ground = this.p.y >= CEIL - .02 && this.v.y >= 0; if (this.ground) { this.p.y = CEIL; this.v.y = 0; } }
    if (g > VOID && this.p.y <= g + .02) { if (this.v.y <= 0) { this.fell = -this.v.y; this.p.y = g; this.v.y = 0; this.ground = true; } } else if (!fl && this.p.y > g + .06) this.ground = false;
    const across = this.v.x * R.x + this.v.z * R.z; if (Math.abs(across) > .5) this.f = Math.sign(across);
    if (Math.hypot(this.v.x, this.v.z) > 1 && this.s > .5 && region(this.p.z) === G.view) for (const o of props) if (!o.awake && !o.big && !o.held && Math.abs(o.p.y - this.p.y - (fl ? -.3 : .3)) < .5 && Math.hypot(o.p.x - this.p.x, o.p.z - this.p.z) < .42 + o.r * .5) o.push(this.v.x * .7 + rnd(-.4, .4), .8, this.v.z * .7 + rnd(-.4, .4), 2);
    return h; }
  step(dt) { // everyone but the player
    if (this.gone > 0) return; this.clock += dt * (G.hustle ? 2.4 : 1); if (this.on) { if (this.bubT > 0) this.bubT -= dt; this.on(this, dt); this.shape(); return; } if (this.state === 'soup') { this.shape(); return; } this.t += dt; if (this.bubT > 0) this.bubT -= dt; if (this.common(dt)) return;
    if (this.bal > 0) { this.bal -= dt; if (this.bal <= 0) { this.knock(0, 0, 0); return; } }
    if (this.state === 'rag') { if (this.bal > 0 && this.t > .5) { this.state = 'stand'; this.p.y = this.pts[2].y; } else return this.ragdoll(dt); }
    if (this.state === 'up') { const k = clamp(this.t / .55, 0, 1), e = k * k * (3 - 2 * k); this.pose(POSE.stand(this.clock), this.pts); this.pts.forEach((q, i) => q.lerpVectors(this.from[i], q, e)); if (k >= 1) { this.state = 'stand'; this.wait = rnd(.5, 2); } return; }
    let wx = 0, wz = 0; const moon = region(this.p.z) === 'moon';
    if (this.agree) { this.route = null; wx = G.lead.x; wz = G.lead.z; if (G.lead.jump && this.ground) { this.v.y = 6.2; this.p.y += .03; this.ground = false; } }
    else if (this.bal > 0) { wx = Math.sin(this.clock * .4 + (this.home?.x || 0)) * .6; wz = Math.cos(this.clock * .31) * .6; }
    else if (this.route) { const q = this.route[0]; if (!q) { this.route = null; this.arrive(); } else { const dx = q[0] - this.p.x, dz = q[1] - this.p.z, m = Math.hypot(dx, dz); if (m < .22) this.route.shift(); else { wx = dx / m; wz = dz / m; } this.stuck = Math.hypot(this.v.x, this.v.z) < .25 ? (this.stuck || 0) + dt : 0; if (this.stuck > 1.2) { this.stuck = 0; this.route = null; this.wait = .5; this.busy = null; } } }
    else if (this.ground && !this.fixed && !this.gate) { this.wait -= dt; if (this.wait <= 0) this.think(moon); }
    this.move(dt, wx, wz, (this.agree ? 4.5 : this.busy ? 2.9 : moon ? 1 : 2.1) * (this.pace || (G.hustle ? 2.2 : 1))); if (this.fixed) { this.p.copy(this.spot); this.v.set(0, 0, 0); this.ground = true; }
    if (this.fell > 9) this.knock(0, 2, 0); else this.shape(); }
  think(moon) { this.trip = null; if (this.stay) { this.wait = 9; this.doing = 'type'; return; } this.wait = rnd(5, 14); this.state = 'stand'; this.doing = Math.random() < .4 ? 'drink' : 'talk'; if (moon) { const a = rnd(0, 6.3), r = rnd(0, 8); this.route = [[MOON.x + Math.cos(a) * r, MOON.z + Math.sin(a) * r]]; return; }
    const F = floorOf(this.p.z); if (F?.wing && this.p.y < -100) { this.route = [[rnd(8, 32), rnd(633, 652)]]; return; } if (F?.wing && this.p.y > .35 && !this.ledge) { this.climb(); return; } if (!F || this.p.y < -.3) return; if (!this.copy && !this.local && this.who !== 'gary' && Math.random() < .1) { ev.commute?.(this); return; } const all = spots.filter(q => !q.work && floorOf(q.z) === F), hm = this.home?.x && floorOf(this.home.z) === F; const s = hm && Math.random() < .5 ? this.home : all[Math.random() * all.length | 0]; if (!s) return; this.goal = s; this.go(s.x, s.z); }
  climb() { const z = this.p.z < 629 ? 629.5 : this.p.z < 642 ? 630.5 : this.p.z < 656 ? 654.5 : 657; this.route = [[this.p.x, z]]; this.wait = rnd(1, 3); } // off a fallen shelf, by the side
  go(x, z) { this.route = path(this.p.x, this.p.z, x, z); if (!this.route) this.wait = 3; return !!this.route; }
  arrive() { this.v.set(0, 0, 0); if (this.trip) { const F = this.trip; this.trip = null; if (!this.busy) { ev.trip?.(this, F); return; } } if (this.busy) { const d = this.busy; this.busy = null; this.state = 'press'; this.wait = 1.6; this.f = (d.x - this.p.x) * R.x + (d.z - this.p.z) * R.z < 0 ? -1 : 1; if (Math.hypot(d.x - this.p.x, d.z - this.p.z) < 2) ev.press?.(d, this); return; } if (this.goal?.work) { this.doing = 'type'; this.wait = rnd(14, 30); this.f = -1; } }
}
/* ---------- drawing ---------- */
const ballGeo = merge([['#c8362c', -.22, 0], ['#e3c21f', .22, .12], ['#2f86a8', 0, .36], ['#a34a78', .05, -.05]].map(([c, x, y], i) => [O(.24, 14, 10).scale(1, 1.18, 1), c, x, 2.75 + y, i * .08 - .1]).concat([[Y(.008, 1.1, 4), '#dfe4e6', 0, 2, 0]]));
export function drawPeople() {
  for (const n in parts) parts[n].n = 0; const o = a => a.clone();
  for (const q of people) {
    tone = q.copy ? COPY : INKC; const P = q.pts, s = q.s, hide = q.gone > 0 || region(q.p.z) !== G.view || !seen(q.p, 3.4); if (hide) { q.gear.forEach(g => g[1].visible = g[1].children[0].visible = false); if (q.balls) q.balls.visible = false; continue; }
    const up = o(P[1]).sub(P[2]); if (up.lengthSq() < 1e-6) up.set(0, 1, 0); up.normalize(); side.crossVectors(up, K).normalize(); const S = o(side), hu = o(P[0]).sub(P[1]); if (hu.lengthSq() < 1e-6) hu.copy(up);
    add('head', frame(P[0], hu, s)); add('torso', frame(P[2], up, s)); const inv = q.f;
    for (const [e, h, d] of [[3, 4, -1], [5, 6, 1]]) { const sh = o(P[1]).addScaledVector(S, d * inv * .2 * s).addScaledVector(up, -.1 * s).addScaledVector(K, .02), k = o(sh).sub(P[e]), k2 = o(P[e]).sub(P[h]); add('joint', frame(P[e], up, s)); add('joint', frame(P[h], up, s * .82)); m4.copy(frame(sh, k.lengthSq() ? k : up, s)); add('arm', m4); add('fore', frame(P[e], k2.lengthSq() ? k2 : up, s)); }
    for (const [i, d] of [[7, -1], [8, 1]]) { const r = o(P[2]).addScaledVector(S, d * inv * .15 * s), k = o(r).sub(P[i]); add('leg', frame(r, k.lengthSq() ? k : up, s)); }
    for (const [n, g] of q.gear) { g.visible = g.children[0].visible = true; if (n === 'hat') { hu.addScaledVector(S, -.12 * hu.length()); g.matrix.copy(frame(o(P[0]).addScaledVector(K, .02), hu, s)); } else if (n === 'bow' || n === 'tail' || n === 'crown' || n === 'beard') g.matrix.copy(frame(P[0], hu, s)); else if (n === 'tie') g.matrix.copy(frame(o(P[2]).addScaledVector(K, .24 * s), up, s)); else g.matrix.copy(frame(o(P[2]).addScaledVector(up, .4 * s).addScaledVector(S, -.15 * s).addScaledVector(K, .24 * s), up, s)); }
    if (q.bal > 0) { if (!q.balls) { q.balls = new T.Mesh(ballGeo, vmat); q.balls.add(new T.Mesh(ballGeo, outline(.5))); q.balls.castShadow = true; scene.add(q.balls); } q.balls.visible = true; q.balls.position.copy(q.p).addScaledVector(R, .25 * q.f * s); q.balls.scale.setScalar(s * Math.min(1, q.bal / 1.5 + .3)); q.balls.rotation.z = Math.sin(q.clock * 1.3) * .08; } else if (q.balls) q.balls.visible = false; }
  for (const n in parts) { parts[n].im.count = parts[n].n; parts[n].im.instanceMatrix.needsUpdate = parts[n].im.instanceColor.needsUpdate = true; } 
  for (const c of scene.children) if (c.isInstancedMesh && c.material !== BLACK) for (const n in parts) if (c.instanceMatrix === parts[n].im.instanceMatrix) c.count = parts[n].n;
}
export function removePerson(q) { people.splice(people.indexOf(q), 1); for (const [, g] of q.gear) scene.remove(g); if (q.balls) scene.remove(q.balls); }
export const giveCrown = q => { if (!q.gear.some(g => g[0] === 'crown')) q.gear.push(['crown', item('crown')]); };
