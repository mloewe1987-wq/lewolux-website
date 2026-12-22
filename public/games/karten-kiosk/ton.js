// Töne: sfx/*.mp3, sonst eigene WebAudio-Klänge. Musik: sfx/musik.mp3 (selbst erzeugt, musik/bau.py), nahtlose Schleife; bis sie geladen ist, leises Klimpern.
const DATEIEN = ['kasse', 'muenze1', 'muenze2', 'plopp1', 'plopp2', 'tada1', 'tada2', 'funkel1', 'funkel2', 'wusch', 'boing', 'tipp', 'knack'];
let AC = null, haupt = null, puffer = {}, an = true, musikAn = true, takt = 0, naechste = 0, timer = 0, mGain = null, mPuffer = null, mQuelle = null, mZiel = 0;
const MUSIK_LAUT = 0.34, MUSIK_DAUER = 32 * 4 * 60 / 112;   // Lautstärke und genaue Länge der Schleife in Sekunden
export function start() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); haupt = AC.createGain(); haupt.gain.value = 1.5; mGain = AC.createGain(); mGain.gain.value = 0; const b = AC.createDynamicsCompressor(); b.threshold.value = -8; b.ratio.value = 8; haupt.connect(b); b.connect(AC.destination); mGain.connect(AC.destination); } catch { AC = null; return; }
    DATEIEN.forEach(n => fetch(`sfx/${n}.mp3`).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => AC.decodeAudioData(b)).then(d => { puffer[n] = d; }).catch(() => {}));
  }
  if (!mPuffer) { mPuffer = 'lädt'; fetch('sfx/musik.mp3').then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => AC.decodeAudioData(b)).then(d => { mPuffer = d; }).catch(() => { mPuffer = 'fehlt'; }); }
  if (AC.state !== 'running' && !document.hidden) AC.resume().catch(() => {});
  if (!timer) timer = setInterval(musik, 120);
}
export function stelle(ton, mus) { an = ton; musikAn = mus; if (!an) stimme.pause(); }
/** Trommelwirbel über ms, endet kurz vor der Fanfare */
export function trommel(ms) { if (!an || !AC || AC.state !== 'running') return; const t0 = AC.currentTime; let t = 0, d = .12; const e = ms / 1000 - .12; while (t < e) { note(110, t0 + t, .09, .05 + .11 * t / e, 'triangle'); t += d; d = Math.max(.045, d * .94); } }
export function pause(ja) { if (!AC) return; if (ja) { AC.suspend().catch(() => {}); stimme.pause(); } else AC.resume().catch(() => {}); }
function note(f, wann, dauer, laut, art = 'sine') {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = art; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, wann); g.gain.exponentialRampToValueAtTime(laut, wann + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, wann + dauer);
  o.connect(g); g.connect(haupt); o.start(wann); o.stop(wann + dauer + 0.02);
}
export function spiele(n, laut = 0.8, tempo = 1) {
  if (!an || !AC || AC.state !== 'running') return;
  if (n === 'plopp' || n === 'muenze' || n === 'funkel' || n === 'tada') n += 1 + Math.floor(Math.random() * 2);
  const p = puffer[n];
  if (!p) { note(520 * tempo, AC.currentTime, 0.14, 0.12 * laut, 'triangle'); return; }
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = p; s.playbackRate.value = tempo; g.gain.value = laut; s.connect(g); g.connect(haupt); s.start();
}
/** Fanfare je Seltenheit 1–5 */
export function fanfare(s) {
  if (!an || !AC || AC.state !== 'running') return;
  const t = AC.currentTime, F = [[523, 659], [523, 659, 784], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568], [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 2093], [392, 523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093]][s - 1];
  F.forEach((f, i) => { note(f, t + i * 0.085, 0.4, s >= 4 ? 0.1 : 0.13, 'triangle'); if (s >= 4) note(f / 2, t + i * 0.085, 0.5, 0.07); });
  if (s >= 3) spiele('funkel', 0.6); if (s >= 4) spiele('tada', 0.7);
}
const LEITER = [262, 294, 330, 392, 440, 523, 587, 659], MELODIE = [0, 2, 4, 2, 5, 4, 2, -1, 1, 3, 5, 3, 4, 2, 1, -1, 0, 2, 4, 5, 7, 5, 4, -1, 3, 4, 3, 1, 2, 1, 0, -1], TEIL_B = [4, -1, 4, 5, 7, -1, 5, 4, 3, -1, 3, 4, 5, -1, 4, 3, 2, -1, 2, 3, 4, -1, 3, 2, 1, 2, 3, 1, 0, -1, 0, -1], TEIL_C = [0, 0, 2, 2, 4, 4, 2, -1, 5, 5, 4, 4, 2, 2, 1, -1, 3, 3, 5, 5, 7, 7, 5, -1, 4, 2, 3, 1, 0, 2, 0, -1], FOLGE = [MELODIE, MELODIE, TEIL_B, MELODIE, TEIL_C], BASS = [131, 165, 175, 196];
function musik() {
  if (mPuffer && mPuffer.duration) {
    const soll = an && musikAn;
    if (soll && !mQuelle) { mQuelle = AC.createBufferSource(); mQuelle.buffer = mPuffer; mQuelle.loop = true; mQuelle.loopStart = Math.max(0, Math.min(0.06, mPuffer.duration - MUSIK_DAUER)); mQuelle.loopEnd = mQuelle.loopStart + Math.min(MUSIK_DAUER, mPuffer.duration - mQuelle.loopStart); mQuelle.connect(mGain); mQuelle.start(0, mQuelle.loopStart); }
const z = soll ? (spricht ? MUSIK_LAUT * .35 : MUSIK_LAUT) : 0;
    if (z !== mZiel) { mZiel = z; const t = AC.currentTime; mGain.gain.cancelScheduledValues(t); mGain.gain.setValueAtTime(mGain.gain.value, t); mGain.gain.linearRampToValueAtTime(z, t + (z ? .7 : .15)); } return;
  }
  if (!an || !musikAn || !AC || AC.state !== 'running') { naechste = 0; return; }
  if (naechste < AC.currentTime) naechste = AC.currentTime + 0.05;
  const l = spricht ? 0.012 : 0.035;
  while (naechste < AC.currentTime + 0.3) {
    const m = FOLGE[(takt >> 5) % 5][takt % 32]; if (m >= 0) note(LEITER[m], naechste, 0.35, l, 'triangle');
    if (takt % 4 === 0) note(BASS[(takt >> 3) % 4], naechste, 0.6, l * 1.2);
    takt++; naechste += 0.27;
  }
}
// Stimmen-Haken: spielt voice/<id>.mp3, wenn vorhanden, sonst still.
const stimme = new Audio(); const stumm = new Set(); let letzte = '';
let spricht = false;   // nur wenn wirklich eine Stimme läuft (fehlt die Datei, bleibt die Musik laut)
stimme.onplaying = () => { spricht = true; }; stimme.onended = stimme.onpause = () => { spricht = false; };
stimme.onerror = () => { spricht = false; if (letzte) stumm.add(letzte); };
export function sag(id) {
  if (!an || !AC || stumm.has(id) || document.hidden) return;
  letzte = id; stimme.src = `voice/${id}.mp3`; stimme.volume = 1; stimme.play().catch(() => {});
}
