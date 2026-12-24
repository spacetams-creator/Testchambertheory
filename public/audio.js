// Sound, music and the narrator.
export const LOUD = .13, DUCK = .09;
export const A = { ac: null, muted: false }; let master, musicG, windG; const fx = {}, clips = {};
const FX = { button: .4, click: .5, whoosh: .5, rumble: .55, thud: .4, domino: .5, time_stop: .4, approved: .4, denied: .35, fall_wind_loop: 1, music_bed: 1 };
try { A.muted = localStorage.tct_mute === '1'; } catch {}
export function audio() {
  if (A.ac) { if (A.ac.state !== 'running') A.ac.resume(); return; }
  try { A.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const c = A.ac; master = c.createGain(); master.gain.value = A.muted ? 0 : 1; master.connect(c.destination);
  musicG = c.createGain(); musicG.gain.value = LOUD; musicG.connect(master); windG = c.createGain(); windG.gain.value = 0; windG.connect(master);
  for (const n in FX) get('sound/' + n).then(b => { if (!b) return; fx[n] = b; if (n === 'music_bed') loop(b, 32, musicG); if (n === 'fall_wind_loop') loop(b, 2.6, windG); });
}
const get = n => fetch(n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => A.ac.decodeAudioData(b)).catch(() => null);
function loop(b, len, out) { const s = A.ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = Math.min(len, b.duration); s.connect(out); s.start(); }
export function hit(n, rate = 1, v = 1) { if (!A.ac || !fx[n] || v < .03) return; const s = A.ac.createBufferSource(), g = A.ac.createGain(); s.buffer = fx[n]; s.playbackRate.value = rate; g.gain.value = FX[n] * v; s.connect(g).connect(master); s.start(); }
export function wind(v) { if (windG) windG.gain.setTargetAtTime(v, A.ac.currentTime, .15); }
export function mute(m) { A.muted = m; if (master) master.gain.value = m ? 0 : 1; try { localStorage.tct_mute = m ? '1' : '0'; } catch {} }
let speaking = null, until = 0, me = 0, waiting = null; const said = {};
// force: cut in. Otherwise the line waits a moment for the narrator, and is dropped if something newer comes.
export function say(id, { force = false, every = 25 } = {}) {
  const now = performance.now(); if (!LINES[id] || said[id] && now - said[id] < every * 1000) return false;
  if (!force && now < until) { waiting = { id, by: now + 5000 }; return true; } said[id] = now; waiting = null; speak(id); return true;
}
export function narrator() { const now = performance.now(); if (waiting && now > until) { const w = waiting; waiting = null; if (now < w.by) { said[w.id] = now; speak(w.id); } } }
export function hush() { try { speaking?.stop(); } catch {} speaking = null; waiting = null; until = 0; me++; document.getElementById('cap').textContent = ''; }
function speak(id) {
  const k = ++me, cap = document.getElementById('cap'); try { speaking?.stop(); } catch {} speaking = null; cap.textContent = '';
  LINES[id].t.split('*').forEach((s, i) => { const e = document.createElement(i & 1 ? 'b' : 'span'); e.textContent = s; cap.append(e); });
  const d = (VOICE_TIMES[id] || 3) * 1000 + 350; until = performance.now() + d; setTimeout(() => { if (k === me) cap.textContent = ''; }, d + 500);
  if (A.ac) (clips[id] ||= get('voice/' + id)).then(b => { if (!b) { delete clips[id]; return; } if (k !== me) return; const s = A.ac.createBufferSource(); s.buffer = b; s.connect(master); s.start(); speaking = s; const c = A.ac; musicG.gain.setTargetAtTime(DUCK, c.currentTime, .1); s.onended = () => musicG.gain.setTargetAtTime(LOUD, c.currentTime, .4); });
}
