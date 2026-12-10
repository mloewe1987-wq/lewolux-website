import { vorhanden } from './assets.js';
import { puffer as packPuffer } from './packs.js';
// Audio: SFX (Namen laut Asset-Vertrag), Musik + Radiosender, Lautstärke/Stumm. Keine Sprachausgabe (Entscheidung Martin).
// WebAudio wird beim ersten Tippen/Taste entsperrt (iOS). Fehlt eine Datei, bleibt es still (kein Fehler).
const BASIS = 'assets/';
const MUSIK_BASIS = 'assets/';
let ctx = null, master = null, gMusik = null, gSfx = null, entsperrt = false;
const puffer = new Map(); // pfad → AudioBuffer | 'fehlt' | Promise
const EINST_KEY = 'psk_audio_v1';
export const einst = Object.assign({ musik: 0.6, sfx: 0.8, stumm: false, sender: 'auto' }, (() => { try { return JSON.parse(localStorage.getItem(EINST_KEY)) || {}; } catch { return {}; } })());
export function speichereEinst() { try { localStorage.setItem(EINST_KEY, JSON.stringify(einst)); } catch { } anwenden(); }

export const SENDER = [
  { id: 'auto', name: 'Automatisch (Tag/Nacht)' },
  { id: 'hafenwelle', name: 'Hafenwelle 104,7', datei: 'radio_lofi', text: 'Lo-Fi-Shanty & Oldie-Soul' },
  { id: 'bumms', name: 'BUMMS FM', datei: 'radio_boombap', text: 'Boom-Bap & Chill-Trap' },
  { id: 'bassbunker', name: 'Bassbunker Radio', datei: 'radio_trap_nacht', text: 'Nachts, tief, dunkel' },
  { id: 'aus', name: 'Radio aus' },
];
// Welche SFX-Datei für welchen Aktionstyp (Varianten = mehrere Namen, zufällig)
export const SFX_TYP = {
  tap: ['ui_tap'], tab: ['ui_tab'], zurueck: ['ui_back'], oeffnen: ['ui_open'], fehler: ['ui_error'], erfolg: ['ui_success'],
  kasse: ['kasse'], muenzen: ['muenzen'], ping: ['handy_ping'], nachricht: ['nachricht'], tuer: ['tuer'], autotuer: ['autotuer'],
  knacken: ['schloss_klick'], motor: ['motor_start'], motorKlein: ['motor_klein'], motorSport: ['motor_sport'], alarm: ['alarm_auto'],
  sirene: ['sirene'], sireneKurz: ['sirene_kurz'], schritte: ['schritte'], faust: ['faust'], glas: ['glas'], wuerfel: ['wuerfel'],
  kamera: ['kamera'], moewe: ['moewe'], tresor: ['tresor'], pizza: ['pizza_klingel'], levelUp: ['level_up'], sternPlus: ['stern_plus'],
  sternWeg: ['stern_weg'], verhaftet: ['verhaftet'], platsch: ['platsch'],
};
// Ersatzklang, solange eine Datei fehlt (platsch.mp3 ist beim Medien-Team bestellt, docs/86 „Nachlieferung“)
const SFX_ERSATZ = { platsch: 'moewe' };
// Lautheitsausgleich im Code (Review 93, Kap. 7): Jede SFX-Datei wird beim Laden auf einen Ziel-Pegel gebracht
// (RMS des lautesten 300-ms-Fensters). Sind die Dateien schon normalisiert, bleibt der Faktor nahe 1.
// Ziel: Ereignis-SFX ≈ −16 dBFS, UI-Klicks leiser (≈ −22 dBFS), Sirenen etwas zurück (≈ −18 dBFS).
const ZIEL_DB = { ui_: -22, sirene: -18, alarm: -18 };
const zielDb = name => { for (const [k, v] of Object.entries(ZIEL_DB)) if (name.startsWith(k)) return v; return -16; };
const pegelCache = new WeakMap();
function pegel(buf, name) {
  if (pegelCache.has(buf)) return pegelCache.get(buf);
  const d = buf.getChannelData(0), sr = buf.sampleRate, fen = Math.max(1, Math.round(sr * 0.3));
  let summe = 0, best = 0, pk = 0;
  for (let i = 0; i < d.length; i++) { const x = d[i]; summe += x * x; if (i >= fen) { const y = d[i - fen]; summe -= y * y; } if (summe > best) best = summe; const ax = Math.abs(x); if (ax > pk) pk = ax; }
  const rms = Math.sqrt(best / Math.min(fen, d.length)) || 1e-6;
  let g = Math.pow(10, zielDb(name) / 20) / rms;
  g = Math.min(g, 0.95 / (pk || 1)); // nie übersteuern
  g = Math.max(0.25, Math.min(4, g));
  pegelCache.set(buf, g); return g;
}

function initCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
  gMusik = ctx.createGain(); gMusik.connect(master); gSfx = ctx.createGain(); gSfx.connect(master);
  anwenden(); return ctx;
}
function anwenden() { if (!ctx) return; master.gain.value = einst.stumm ? 0 : 1; gMusik.gain.value = einst.musik; gSfx.gain.value = einst.sfx; }
// iOS/Safari: Kontext erst nach Nutzer-Geste starten + stillen Puffer abspielen
export function entsperren() {
  if (entsperrt) return; const c = initCtx(); if (!c) return;
  try { const b = c.createBuffer(1, 1, 22050); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch { }
  if (c.state === 'suspended') c.resume();
  entsperrt = true;
  if (wunschMusik) spieleMusik(wunschMusik, true);
}
export function initAudio() {
  const h = () => { entsperren(); };
  ['pointerdown', 'touchend', 'keydown'].forEach(ev => window.addEventListener(ev, h, { passive: true }));
  // Globale Klick-Geräusche: verschiedene Klänge je Aktionstyp
  document.addEventListener('click', e => {
    const b = e.target.closest('button, label.btn'); if (!b || b.disabled) return;
    if (b.dataset.sfx) return sfx(b.dataset.sfx);
    if (b.matches('.tab')) return sfx('tab');
    if (b.matches('.zu, .zurueck')) return sfx('zurueck');
    if (b.matches('.kat-QU, .qb, .app')) return sfx('oeffnen');
    if (b.matches('.kat-FA')) return sfx('sireneKurz');
    if (b.matches('.modus')) return; // Reise-Start spielt eigenes Geräusch
    sfx('tap');
  }, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { ctx.suspend(); laufend?.el?.pause(); } else if (entsperrt) { ctx.resume(); laufend?.el?.play().catch(() => { }); } });
}

function lade(pfad) {
  if (!vorhanden(pfad)) { puffer.set(pfad, 'fehlt'); return Promise.resolve(null); }
  const p = puffer.get(pfad);
  if (p) return p instanceof Promise ? p : Promise.resolve(p === 'fehlt' ? null : p);
  if (!initCtx()) return Promise.resolve(null);
  const pr = packPuffer(pfad).then(ab => ab ? new Promise((res) => ctx.decodeAudioData(ab, res, () => res(null))) : null).catch(() => null)
    .then(buf => { puffer.set(pfad, buf || 'fehlt'); return buf; });
  puffer.set(pfad, pr); return pr;
}
let letzteSfx = {};
export function sfx(typ, opt = {}) {
  if (einst.stumm || !entsperrt || !ctx) return;
  // Varianten laut Asset-Vertrag: name, name_2, name_3 (zufällig; fehlende Dateien bleiben still und fallen raus)
  const basis = SFX_TYP[typ] || [typ];
  const namen = basis.flatMap(n => [n, n + '_2', n + '_3']).filter(n => puffer.get(`sfx/${n}.mp3`) !== 'fehlt' && vorhanden(`sfx/${n}.mp3`));
  const name = namen[Math.floor(Math.random() * namen.length)] || basis[0];
  const jetzt = performance.now(); if (letzteSfx[name] && jetzt - letzteSfx[name] < 60) return; letzteSfx[name] = jetzt;
  if (!namen.length && SFX_ERSATZ[typ]) return sfx(SFX_ERSATZ[typ], opt);
  lade(`sfx/${name}.mp3`).then(buf => {
    if (!buf) { if (SFX_ERSATZ[typ]) sfx(SFX_ERSATZ[typ], opt); return; }
    const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = opt.pitch ?? (0.95 + Math.random() * 0.1);
    const g = ctx.createGain(); g.gain.value = (opt.lautst ?? 1) * pegel(buf, name); s.connect(g); g.connect(gSfx); s.start(0, vorlauf(buf));
    if (opt.duck) duck();
  });
}
// Stiller Vorlauf am Dateianfang (bis ~0,9 s bei einigen SFX) wird übersprungen → Klang kommt sofort beim Tippen
const vorlaufCache = new WeakMap();
function vorlauf(buf) {
  if (vorlaufCache.has(buf)) return vorlaufCache.get(buf);
  const d = buf.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i += 4) pk = Math.max(pk, Math.abs(d[i]));
  let i = 0; const schw = pk * 0.06; while (i < d.length && Math.abs(d[i]) < schw) i++;
  const sek = Math.max(0, i / buf.sampleRate - 0.012); vorlaufCache.set(buf, sek); return sek;
}
function duck() { if (!gMusik) return; const t = ctx.currentTime; gMusik.gain.cancelScheduledValues(t); gMusik.gain.setValueAtTime(einst.musik * 0.5, t); gMusik.gain.linearRampToValueAtTime(einst.musik, t + 1.2); }

// ---------- Musik ----------
let laufend = null, wunschMusik = null; // { name, src, gain }
// Musik wird gestreamt (HTMLAudioElement → WebAudio-Gain), NICHT als AudioBuffer dekodiert:
// ein dekodiertes 2-Minuten-Stück belegt ~45 MB – mehrere davon ließen Handy-Browser abstürzen und das Spiel neu laden.
export function spieleMusik(name, zwang = false) {
  wunschMusik = name;
  if (!entsperrt || !ctx) return;
  if (!zwang && laufend?.name === name) return;
  const alt = laufend; laufend = { name };
  const t = ctx.currentTime;
  if (alt?.gain) { alt.gain.gain.cancelScheduledValues(t); alt.gain.gain.setValueAtTime(alt.gain.gain.value, t); alt.gain.gain.linearRampToValueAtTime(0, t + 1.5);
    setTimeout(() => { try { alt.el.pause(); alt.el.removeAttribute('src'); alt.el.load(); alt.quelle?.disconnect(); } catch { } }, 1700); }
  if (!name || !vorhanden(`music/${name}.mp3`)) return;
  const meins = laufend;
  const el = new Audio(); el.loop = true; el.preload = 'auto'; el.src = MUSIK_BASIS + `music/${name}.mp3`;
  let quelle; try { quelle = ctx.createMediaElementSource(el); } catch { return; }
  const g = ctx.createGain(); g.gain.value = 0; quelle.connect(g); g.connect(gMusik);
  meins.el = el; meins.quelle = quelle; meins.gain = g;
  el.play().then(() => { if (laufend !== meins) return; const t2 = ctx.currentTime; g.gain.setValueAtTime(0, t2); g.gain.linearRampToValueAtTime(1, t2 + 1.5); }).catch(() => { });
}
export const aktuelleMusik = () => wunschMusik;
// Sender für Erkunden-Musik
export function senderDatei(nacht) {
  const s = SENDER.find(x => x.id === einst.sender) || SENDER[0];
  if (s.id === 'aus') return null;
  if (s.id === 'auto') return nacht ? 'radio_trap_nacht' : 'radio_lofi';
  return s.datei;
}
export const senderName = () => (SENDER.find(x => x.id === einst.sender) || SENDER[0]).name;
