// Klickwerk – Klänge: weiche ASMR-Klicks, Tüten-Rascheln, Chill-Musik (alles synthetisch)
let ctx = null, master, sfxBus, musBus, noiseBuf;
export const AUDIO = { sfx: true, music: true, vol: 0.9 };

function init() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = AUDIO.vol; master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
  musBus = ctx.createGain(); musBus.gain.value = 0; musBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
export function unlock() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); if (AUDIO.music) startMusic(); }

function noise(t, dur, f, q, g, type = 'bandpass') {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const bf = ctx.createBiquadFilter(); bf.type = type; bf.frequency.value = f; bf.Q.value = q;
  const gn = ctx.createGain(); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + 0.002); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(bf); bf.connect(gn); gn.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  return bf;
}
function tone(t, f, dur, g, type = 'sine', bus = sfxBus, f2) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const gn = ctx.createGain(); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(g, t + 0.006); gn.gain.exponentialRampToValueAtTime(0.0006, t + dur);
  o.connect(gn); gn.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
let lastSnap = 0;
export const SFX = {
  snap(size = 1) {
    if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime;
    if (t - lastSnap < 0.03) return; lastSnap = t;
    const p = 1 / Math.sqrt(Math.max(0.5, size));
    noise(t, 0.025, 3800 * p, 2.5, 0.55); noise(t + 0.018, 0.035, 2400 * p, 3, 0.45);
    tone(t + 0.012, 180 * p + 60, 0.07, 0.22, 'sine', sfxBus, 90);
    noise(t + 0.02, 0.06, 900, 1, 0.12, 'lowpass');
  },
  pick() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; noise(t, 0.03, 5200, 4, 0.18); tone(t, 900, 0.04, 0.04, 'triangle'); },
  drop() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; noise(t, 0.05, 1400, 2, 0.2); tone(t, 260, 0.08, 0.06, 'sine', sfxBus, 160); },
  step() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; [784, 1175].forEach((f, i) => tone(t + i * 0.07, f, 0.35, 0.07, 'sine')); },
  bag() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; for (let i = 0; i < 7; i++) noise(t + i * 0.045 + Math.random() * 0.02, 0.07, 2500 + Math.random() * 3000, 0.8, 0.22, 'highpass'); },
  rip() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; const f = noise(t, 0.35, 1200, 1.2, 0.4); f.frequency.exponentialRampToValueAtTime(5200, t + 0.3); },
  box() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; noise(t, 0.18, 300, 0.8, 0.5, 'lowpass'); tone(t, 110, 0.2, 0.25, 'sine', sfxBus, 70); noise(t + 0.05, 0.25, 1800, 1, 0.12); },
  pour() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; for (let i = 0; i < 16; i++) { const tt = t + i * 0.035 + Math.random() * 0.03; noise(tt, 0.03, 3000 + Math.random() * 2500, 3, 0.16); } },
  done() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * 0.09, f, 0.6, 0.09, 'triangle'); tone(t + i * 0.09, f * 2, 0.3, 0.03, 'sine'); }); },
  coin() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; tone(t, 1568, 0.12, 0.07, 'square'); tone(t + 0.07, 2093, 0.25, 0.06, 'square'); },
  tick() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; noise(t, 0.015, 6000, 5, 0.12); },
  tap() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; tone(t, 660, 0.06, 0.05, 'sine', sfxBus, 520); },
  wrong() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; tone(t, 220, 0.14, 0.08, 'triangle', sfxBus, 170); },
  /** Folie reißt: kurzes Knistern (Perforation) – k = Reißgeschwindigkeit 0..1 */
  tear(k = 0.5) {
    if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime;
    noise(t, 0.035 + k * 0.03, 2600 + Math.random() * 2600 + k * 1500, 1.6, 0.14 + k * 0.16, 'bandpass');
    if (Math.random() < 0.5) noise(t + 0.01, 0.02, 6500, 4, 0.08);
  },
  /** Tüte ganz auf: kräftiger Ratsch + Plopp */
  ripEnd() {
    if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime;
    const f = noise(t, 0.22, 1800, 1, 0.42); f.frequency.exponentialRampToValueAtTime(7000, t + 0.18);
    noise(t + 0.03, 0.12, 900, 0.7, 0.18, 'lowpass'); tone(t + 0.02, 320, 0.09, 0.05, 'sine', sfxBus, 180);
  },
  /** Stein landet im Keramik-Schälchen */
  plink(i = 0) {
    if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime;
    if (t - lastSnap < 0.025) return; lastSnap = t;
    const f = 1500 + ((i * 7) % 9) * 120 + Math.random() * 80;
    tone(t, f, 0.16, 0.035, 'sine'); tone(t, f * 2.7, 0.07, 0.012, 'sine'); noise(t, 0.02, 4800, 3, 0.1);
  },
  level() { if (!AUDIO.sfx || !init()) return; const t = ctx.currentTime; [392, 523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.11, f, 0.5, 0.1, 'triangle')); },
};

/* ---------- Chill-Musik: weiche E-Piano-Akkorde + Bass, zufällig variiert ---------- */
let musOn = false, musTimer = 0;
const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [50, 53, 57, 60], [55, 58, 62, 65]];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function ep(t, m, dur, g) {
  const f = mtof(m);
  [[1, 1], [2, 0.18], [3.01, 0.06]].forEach(([h, a]) => tone(t, f * h, dur, g * a, 'sine', musBus));
}
function scheduleBar() {
  if (!musOn || !ctx) return;
  const t = ctx.currentTime + 0.1, beat = 60 / 72;
  const ch = CHORDS[Math.floor(Math.random() * CHORDS.length)];
  ch.forEach((m, i) => ep(t + i * 0.03, m, beat * 3.6, 0.05));
  tone(t, mtof(ch[0] - 24), beat * 2, 0.06, 'sine', musBus); tone(t + beat * 2, mtof(ch[0] - 12 - 12), beat * 1.5, 0.05, 'sine', musBus);
  for (let i = 0; i < 4; i++) if (Math.random() < 0.55) ep(t + beat * (1 + i * 0.75) + Math.random() * 0.1, ch[Math.floor(Math.random() * 4)] + 12, beat * 1.2, 0.025);
  musTimer = setTimeout(scheduleBar, beat * 4 * 1000);
}
export function startMusic() {
  if (!init() || musOn) return; musOn = true;
  musBus.gain.cancelScheduledValues(ctx.currentTime); musBus.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 2);
  scheduleBar();
}
export function stopMusic() { if (!ctx) return; musOn = false; clearTimeout(musTimer); musBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6); }
export function setMusic(on) { AUDIO.music = on; on ? startMusic() : stopMusic(); }
export function haptic(ms = 8) { try { if (AUDIO.sfx && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* */ } }
