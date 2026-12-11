// Spielstand: anlegen, speichern (localStorage), Export/Import, deterministischer Würfel
import { D } from './data.js';
import { hashStr, mulberry32 } from './util.js';

import { VARIANTE } from './ansicht.js';
// Spielstand je Variante getrennt (psk_save_handy / psk_save_desktop …). Inhalt und Export-Format sind in allen Varianten gleich.
export const SAVE_KEY = 'psk_save_' + VARIANTE;
// Alt-Schlüssel vor der Varianten-Trennung (nur die Handy-Variante übernimmt ihn einmalig)
const ALT_KEY = VARIANTE === 'handy' ? 'psk_save_v2' : null;
export let S = null;
export function setState(s) { S = s; }

export function newState(opt) {
  const B = D.B, st = B.start;
  const skills = {};
  for (const sk of B.skills.liste) skills[sk.id] = { lvl: 1, xp: 0 };
  const her = B.skills.herkunft.find(h => h.id === opt.herkunft) || B.skills.herkunft[0];
  for (const id of her.skills) skills[id].lvl += B.skills.herkunftBonus;
  const fettStart = { 1: -6, 2: -1, 3: 7 }[opt.koerper || 2];
  const start = D.place.get(st.ort);
  const s = {
    version: 2, spielVersion: '0.2.0',
    seed: opt.seed ?? (Math.floor(Math.random() * 1e9)), rngN: 0,
    echtzeitGespeichert: Date.now(), erstellt: Date.now(),
    t: (st.tag - 1) * 1440 + st.minute,
    wetter: 'regen', wetterAb: (st.tag - 1) * 1440 + st.minute,
    spieler: {
      name: opt.name || 'Jacky', geschlecht: opt.geschlecht || 'm', herkunft: her.id,
      basisGewicht: D.B.werte.basisGewicht[opt.geschlecht || 'm'],
      aussehen: { haut: opt.haut ?? 2, haar: opt.haar ?? 1 },
      werte: { ...B.werte.start, fett: fettStart, ausdauer: 0 },
      skills, bargeld: st.bargeld, konto: st.konto, outfit: {}, vorstrafen: 0, strafregister: 0,
      rausch: 0, crashAt: null, kaffee: { tag: 0, n: 0 }, koerperstufe: opt.koerper || 2,
      tag: { kcal: 0, kmFuss: 0, stdKoerperlich: 0, protein: false, kraft: 0 },
      letztKraft: -99, letztCardio: -99, letzteAbrechnung: st.tag,
    },
    pos: { edge: start.abschnitt, t: start.t, ort: start.id },
    fahndung: { fp: 0, kreis: null, tarnung: 0, tarnArten: [], letzteSicht: null },
    inventar: Object.fromEntries(st.items), autos: [], autoZaehler: 0, geklaut: {},
    garagen: {}, wohnung: {}, ruf: { F01: 0, F02: 0, F03: 0, F05: 0, F06: 0, F07: 0, F09: 0, F10: 0, polizei: 0 },
    quests: {}, missionen: {}, frei: {}, akt: 0, ortZustand: {}, kontakte: [], dyn: {}, strassenruf: 0, flags: { benny_loyal: 60, schuld: 3000, adler_vertrauen: 0 }, jobs: { aktiv: null, stunden: { pizza: 0, hafen: 0 }, fertig: 0 },
    hehlerHeute: { tag: 0, n: 0 }, ereignisse: { erledigt: {}, cooldown: {}, anzahl: {} },
    letzteAktionen: {}, feed: [], chats: [], aufgedeckt: [], tipps: [],
    settings: { waehrung: 'kohle', textgroesse: 1 },
    taeglich: { tag: st.tag, erledigt: {} }, statistik: { autosGeklaut: 0, autosVerkauft: 0, festnahmen: 0 },
    turboTickets: st.turboTickets,
  };
  s.inventar.turbo_ticket = st.turboTickets;
  s.spieler.werte.ausdauer = 60 + 0.4 * s.spieler.werte.fitness;
  s.feed = D.texts.klatschr.slice(0, 4).map((p, i) => ({ ...p, t: s.t - 60 * (i + 1) }));
  return s;
}

// Deterministischer W100 (GDD 14.1: Seed + Zähler, kein Save-Scumming)
export function roll(n = 100) { const r = mulberry32(hashStr(S.seed + ':' + (S.rngN++)) >>> 0)(); return 1 + Math.floor(r * n); }
export function rand() { return mulberry32(hashStr(S.seed + ':' + (S.rngN++)) >>> 0)(); }

let saveTimer = null;
export function save(now = false) {
  if (!S) return;
  const doit = () => { S.echtzeitGespeichert = Math.max(S.echtzeitGespeichert || 0, Date.now()); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { console.warn('Speichern fehlgeschlagen', e); } };
  clearTimeout(saveTimer);
  if (now) doit(); else saveTimer = setTimeout(doit, D.B.ui.autosaveMs);
}
export function loadSaved() {
  try { let raw = localStorage.getItem(SAVE_KEY);
    if (!raw && ALT_KEY && (raw = localStorage.getItem(ALT_KEY))) { localStorage.setItem(SAVE_KEY, raw); localStorage.removeItem(ALT_KEY); }
    if (!raw) return null; const s = JSON.parse(raw); return migrate(s); } catch (e) { console.warn(e); return null; }
}
export function migrate(s) { if (!s || s.version !== 2) return null; s.missionen ||= {}; s.frei ||= {}; s.dyn ||= {}; s.kontakte ||= []; s.ortZustand ||= {}; return s; }
export function hasSave() { return !!localStorage.getItem(SAVE_KEY) || !!(ALT_KEY && localStorage.getItem(ALT_KEY)); }
export function deleteSave() { localStorage.removeItem(SAVE_KEY); }

// Export als .ppsave (JSON → Base64, gzip falls verfügbar)
export async function exportSave() {
  const json = JSON.stringify(S);
  let bytes = new TextEncoder().encode(json), prefix = 'PSK1:';
  if (typeof CompressionStream !== 'undefined') {
    const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(cs).arrayBuffer()); prefix = 'PSK1Z:';
  }
  let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b));
  return prefix + btoa(bin);
}
export async function importSave(text) {
  text = text.trim();
  let json;
  if (text.startsWith('PSK1Z:') || text.startsWith('PSK1:')) {
    const z = text.startsWith('PSK1Z:');
    const bin = atob(text.slice(z ? 6 : 5)); const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    if (z) { const ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')); json = await new Response(ds).text(); }
    else json = new TextDecoder().decode(bytes);
  } else json = text;
  const s = migrate(JSON.parse(json));
  if (!s) throw new Error('Unbekanntes Spielstand-Format');
  return s;
}
