// Ring Legends Idle – entspannte Musik (Lo-Fi, live erzeugt) und weiche Soundeffekte
let AC = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null, musicOn = true, sfxOn = true, started = false;
const TEMPO = 76;

function ctx() {
  if (AC) return AC;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  AC = new C();
  master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(master);
  musicBus = AC.createGain(); musicBus.gain.value = musicOn ? 0.55 : 0; musicBus.connect(comp);
  sfxBus = AC.createGain(); sfxBus.gain.value = sfxOn ? 0.75 : 0; sfxBus.connect(comp);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return AC;
}
export function unlock() {
  const c = ctx(); if (!c) return;
  if (c.state === 'suspended') c.resume();
  if (!started) { started = true; startMusic(); }
}
export function setMusic(on) { musicOn = on; if (musicBus) musicBus.gain.setTargetAtTime(on ? 0.55 : 0, AC.currentTime, 0.4); }
export function setSfx(on) { sfxOn = on; if (sfxBus) sfxBus.gain.setTargetAtTime(on ? 0.75 : 0, AC.currentTime, 0.05); }
export function duck(v) { if (musicBus && musicOn) musicBus.gain.setTargetAtTime(v ? 0.25 : 0.55, AC.currentTime, 0.3); }

/* ---------- Bausteine ---------- */
function env(g, t, a, peak, dec, end = 0.0001) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + dec); }
function tone(freq, t, dur, { type = 'sine', vol = 0.2, bus = sfxBus, a = 0.005, f2 = null, lp = null } = {}) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  let last = o;
  if (lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); last = f; }
  last.connect(g); g.connect(bus); env(g, t, a, vol, dur); o.start(t); o.stop(t + a + dur + 0.05);
}
function noise(t, dur, { vol = 0.2, type = 'bandpass', f = 1000, q = 1, bus = sfxBus, a = 0.003, f2 = null } = {}) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = AC.createGain(); s.connect(fl); fl.connect(g); g.connect(bus); env(g, t, a, vol, dur);
  s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
}
const ok = () => ctx() && sfxOn && AC.state === 'running';

/* ---------- Effekte ---------- */
export const sfx = {
  click() { if (!ok()) return; const t = AC.currentTime; tone(900, t, 0.04, { type: 'triangle', vol: 0.05 }); },
  bell() { if (!ok()) return; const t = AC.currentTime; for (const [m, v] of [[1, 0.12], [2.76, 0.06], [5.4, 0.03]]) tone(820 * m, t, 1.4, { vol: v }); tone(820, t + 0.32, 1.2, { vol: 0.09 }); },
  hit(crit) { if (!ok()) return; const t = AC.currentTime; noise(t, 0.08, { vol: crit ? 0.32 : 0.2, f: 900, q: 0.8 }); tone(crit ? 110 : 140, t, 0.12, { vol: 0.25, f2: 60 }); },
  slam() { if (!ok()) return; const t = AC.currentTime; tone(90, t, 0.35, { vol: 0.45, f2: 38 }); noise(t, 0.3, { vol: 0.3, f: 400, q: 0.6, type: 'lowpass' }); crowd(0.9); },
  whoosh() { if (!ok()) return; const t = AC.currentTime; noise(t, 0.22, { vol: 0.12, f: 600, f2: 2500, q: 2 }); },
  pet() { if (!ok()) return; const t = AC.currentTime; tone(660, t, 0.08, { type: 'square', vol: 0.04, lp: 2000 }); tone(990, t + 0.07, 0.1, { type: 'square', vol: 0.04, lp: 2000 }); },
  count(n) { if (!ok()) return; const t = AC.currentTime; noise(t, 0.09, { vol: 0.3, f: 300, type: 'lowpass' }); tone(70, t, 0.12, { vol: 0.3 }); if (n === 3) crowd(1.2); },
  coin() { if (!ok()) return; const t = AC.currentTime; tone(1318, t, 0.08, { type: 'triangle', vol: 0.07 }); tone(1760, t + 0.06, 0.15, { type: 'triangle', vol: 0.06 }); },
  roll(r = 0) {
    if (!ok()) return; const t = AC.currentTime;
    noise(t, 0.12, { vol: 0.06, f: 1800, q: 1 });
    const notes = [523, 659, 784, 1047, 1319, 1568, 2093, 2637];
    for (let i = 0; i <= r; i++) tone(notes[i], t + 0.05 + i * 0.07, 0.25 + (i === r ? 0.4 : 0), { type: 'triangle', vol: 0.05 + r * 0.008 });
    if (r >= 3) { for (let i = 0; i < 6; i++) tone(2000 + Math.random() * 2000, t + 0.4 + i * 0.05, 0.2, { vol: 0.02 }); }
  },
  sell() { if (!ok()) return; const t = AC.currentTime; tone(700, t, 0.06, { type: 'triangle', vol: 0.05 }); tone(520, t + 0.05, 0.08, { type: 'triangle', vol: 0.04 }); },
  upgrade() { if (!ok()) return; const t = AC.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.3, { type: 'triangle', vol: 0.07 })); },
  win() { if (!ok()) return; crowd(1.4); const t = AC.currentTime; [392, 523, 659, 784].forEach((f, i) => tone(f, t + 0.2 + i * 0.1, 0.4, { type: 'triangle', vol: 0.05 })); },
  lose() { if (!ok()) return; const t = AC.currentTime; [392, 330, 262].forEach((f, i) => tone(f, t + i * 0.14, 0.35, { type: 'triangle', vol: 0.05 })); },
  open() { if (!ok()) return; const t = AC.currentTime; noise(t, 0.4, { vol: 0.1, f: 800, f2: 4000, q: 1.5 }); },
};
export function crowd(intensity = 1) {
  if (!ok()) return; const t = AC.currentTime;
  noise(t, 1.2 * intensity, { vol: 0.07 * intensity, f: 1100, q: 0.4, a: 0.25 });
  noise(t, 1.0 * intensity, { vol: 0.04 * intensity, f: 2600, q: 0.6, a: 0.2 });
}

/* ---------- Musik: ruhiger Lo-Fi-Loop mit Rhodes, Bass, weichem Beat ---------- */
// Fmaj7 – Em7 – Dm7 – Cmaj7 und als B-Teil Bbmaj7 – Am7 – Gm7 – C7 (sanft, nicht aufdringlich)
const PROG = [
  [[53, 57, 60, 64], 41], [[52, 55, 59, 62], 40], [[50, 53, 57, 60], 38], [[48, 52, 55, 59], 36],
  [[53, 57, 60, 64], 41], [[52, 55, 59, 62], 40], [[50, 53, 57, 62], 38], [[48, 52, 55, 58], 36],
  [[58, 62, 65, 69], 46], [[57, 60, 64, 67], 45], [[55, 58, 62, 65], 43], [[48, 52, 55, 58], 36],
];
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
let nextBar = 0, bar = 0, timer = null;
function rhodes(m, t, dur, vol) {
  const f = mf(m);
  const o = AC.createOscillator(), o2 = AC.createOscillator(), mod = AC.createOscillator(), mg = AC.createGain(), g = AC.createGain(), lp = AC.createBiquadFilter();
  o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.001; mod.frequency.value = f * 7; mg.gain.value = f * 0.6;
  mod.connect(mg); mg.connect(o.frequency);
  lp.type = 'lowpass'; lp.frequency.value = 1600;
  const g2 = AC.createGain(); g2.gain.value = 0.18;
  o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(musicBus);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  mg.gain.setValueAtTime(f * 0.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.4);
  [o, o2, mod].forEach((x) => { x.start(t); x.stop(t + dur + 0.1); });
}
function scheduleBar(t) {
  const beat = 60 / TEMPO, [ch, bass] = PROG[bar % PROG.length];
  // Akkord, leicht versetzt angeschlagen
  ch.forEach((m, i) => rhodes(m, t + i * 0.018 + Math.random() * 0.01, beat * 3.6, 0.035));
  if (bar % 2) ch.slice(1).forEach((m, i) => rhodes(m + 12, t + beat * 2.5 + i * 0.02, beat * 1.4, 0.014));
  // Bass
  tone(mf(bass), t, beat * 1.7, { vol: 0.12, bus: musicBus, a: 0.02, lp: 400 });
  tone(mf(bass + 7), t + beat * 2.5, beat * 1.2, { vol: 0.08, bus: musicBus, a: 0.02, lp: 400 });
  // Beat: Kick 1 & 3+, Snare 2 & 4, Hats in Achteln (mit Swing)
  const kick = (tt) => tone(110, tt, 0.25, { vol: 0.16, bus: musicBus, f2: 42 });
  const snare = (tt) => noise(tt, 0.16, { vol: 0.05, f: 1900, q: 0.7, bus: musicBus });
  kick(t); kick(t + beat * 2.5);
  snare(t + beat); snare(t + beat * 3);
  for (let i = 0; i < 8; i++) noise(t + i * beat / 2 + (i % 2 ? beat * 0.08 : 0), 0.04, { vol: i % 2 ? 0.012 : 0.018, f: 8000, q: 1, type: 'highpass', bus: musicBus });
  // Plattenknistern
  for (let i = 0; i < 6; i++) noise(t + Math.random() * beat * 4, 0.01, { vol: 0.012, f: 3000, q: 4, bus: musicBus });
  bar++;
}
function startMusic() {
  if (!AC) return;
  nextBar = AC.currentTime + 0.2;
  const loop = () => {
    while (nextBar < AC.currentTime + 1.2) { scheduleBar(nextBar); nextBar += (60 / TEMPO) * 4; }
  };
  loop(); timer = setInterval(loop, 300);
  document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else { AC.resume(); nextBar = Math.max(nextBar, AC.currentTime + 0.1); } });
}
