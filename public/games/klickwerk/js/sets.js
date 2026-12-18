// Klickwerk – alle Serien und Sets
import { SERIES_A } from './sets-a.js';
import { SERIES_B } from './sets-b.js';
import { SERIES_ANIME } from './sets-anime.js';
import { MASTERS } from './masters/index.js';
import { SRCHASH } from './srchash.js';
import { planSteps, bounds } from './voxel.js';

// Quelldatei je Set merken (für den Teile-Cache: Fingerabdruck der Datei, siehe srchash.js)
for (const [list, f] of [[SERIES_A, 'sets-a.js'], [SERIES_B, 'sets-b.js'], [SERIES_ANIME, 'sets-anime.js']]) for (const sr of list) { for (const st of sr.sets) st.src = st.src || f; if (sr.masterSet) sr.masterSet.src = sr.masterSet.src || f; }
const BASE = [...SERIES_A, ...SERIES_B, ...SERIES_ANIME];
// Master-Sets aus masters/ an ihre Serie hängen (nur wenn schon gebaut)
for (const sr of BASE) { const m = MASTERS[sr.id]; if (m && !sr.masterSet) { sr.master = m.id; sr.masterSet = m; } }
const find = (id) => { for (const sr of BASE) for (const st of sr.sets) if (st.id === id) return st; return null; };
const DARK = ['black', 'dgray', 'dbrown', 'dblue', 'dred', 'dgreen', 'brown'];
const TR = (c) => c.startsWith('t') && c.length > 1 && ['tclear', 'tblue', 'tyellow', 'tred', 'tgreen', 'torange'].includes(c);
const MAPS = {
  gold: (c) => (TR(c) ? c : DARK.includes(c) ? 'black' : c === 'white' ? 'white' : 'gold'),
  silber: (c) => (TR(c) ? 'tblue' : DARK.includes(c) ? 'dblue' : c === 'white' ? 'white' : 'silver'),
  schnee: (c) => (['green', 'lime', 'dgreen', 'sgreen', 'tan', 'dtan'].includes(c) ? 'white' : ['red', 'dred'].includes(c) ? 'dred' : c),
  neon: (c) => (TR(c) ? 'tgreen' : DARK.includes(c) ? 'black' : ['white', 'lgray', 'silver'].includes(c) ? 'dpink' : ['green', 'lime', 'tgreen'].includes(c) ? 'azure' : 'purple'),
};
function edition(id, base, map, n, f) {
  const b = find(base);
  return { id, n, o: 'Sonder-Edition', f: f || b.f, edition: map, base, b() { const v = b.b(); const m = MAPS[map]; for (const [k, c] of v.cells) v.cells.set(k, m(c)); v.parts.forEach((p) => { p.c = m(p.c); }); return v; } };
}
const EDITIONS = [
  edition('gold-portland', 'portland', 'gold', 'Portland Head Light · Gold'),
  edition('silber-rakete', 'rakete', 'silber', 'Rakete Polaris · Silber'),
  edition('gold-eiffel', 'eiffel', 'gold', 'Eiffelturm · Gold'),
  edition('winter-muehle', 'muehle', 'schnee', 'Windmühle im Schnee'),
  edition('gold-holstentor', 'holstentor', 'gold', 'Holstentor · Gold'),
  edition('schnee-burgturm', 'burgturm', 'schnee', 'Burgturm im Schnee'),
  edition('neon-ufo', 'ufo', 'neon', 'UFO Blinki · Neon'),
];
export const SERIES = [...BASE, { id: 'editionen', n: 'Sonder-Editionen', c: '#d9a72e', ic: '🏆', sets: EDITIONS, special: true }];
export const SETS = [];
export const SET = {};
SERIES.forEach((s, si) => {
  s.sets.forEach((st, i) => { st.s = s.id; st.si = si; st.idx = i; SETS.push(st); SET[st.id] = st; });
  // Master-Set: gehört zur Serie, zählt aber nicht zum Serien-Fortschritt; gibt es nur als Geschenk
  if (s.masterSet) { const st = s.masterSet; st.s = s.id; st.si = si; st.idx = s.sets.length; st.master = true; SETS.push(st); SET[st.id] = st; }
});

const cache = new Map();
/* Teile-Zwischenspeicher im Browser: die Statik-Zerlegung großer Sets dauert etwas,
   darum wird das Ergebnis pro Gerät gemerkt. PARTS_V erhöhen, wenn sich voxel.js oder kit.js ändern. */
export const PARTS_V = 's5';
/** Version der Bauschritt-Planung: alte Spielstände (Schrittnummer) werden beim Weiterbauen umgerechnet */
export const PLAN_V = 5;
const PKEY = 'klickwerk-parts-';
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
let cleaned = false;
function rawParts(id) {
  const st = SET[id];
  let key = null;
  // Schlüssel: Version + Funktionstext + Fingerabdruck der ganzen Quelldatei (Hilfsfunktionen außerhalb von b()!) + Zerlegung (voxel/kit)
  try { const src = st.base ? SET[st.base] : st, fh = (SRCHASH.files || {})[src.src] || ''; key = PKEY + PARTS_V + '-' + id + '-' + hashStr(st.b.toString() + (st.base ? src.b.toString() + st.edition : '') + fh + (st.v || '') + SRCHASH.engine); } catch (e) { /* */ }
  try {
    if (!cleaned) { cleaned = true; for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith(PKEY) && !k.startsWith(PKEY + PARTS_V + '-')) localStorage.removeItem(k); } }
    const c = key && localStorage.getItem(key); if (c) return JSON.parse(c);
  } catch (e) { /* */ }
  const t0 = Date.now(), parts = st.b().toParts();
  if (key && Date.now() - t0 > 30) { try { localStorage.setItem(key, JSON.stringify(parts)); } catch (e) { /* voll: egal */ } }
  return parts;
}
/** Teile + Schritte eines Sets (zwischengespeichert). Schritte/Tüten werden erst bei Bedarf geplant. */
export function model(id) {
  if (cache.has(id)) return cache.get(id);
  let parts = rawParts(id);
  // auf Ursprung schieben, Mitte bei 0
  // 180° drehen: Vorderseite (kleines z) zeigt zur Kamera
  parts = parts.map((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return { ...p, x: -(p.x + fw), z: -(p.z + fd), r: ((p.r || 0) + 2) % 4 }; });
  const bb = bounds(parts);
  const ox = Math.round(bb.cx), oz = Math.round(bb.cz);
  parts = parts.map((p) => ({ ...p, x: p.x - ox, z: p.z - oz }));
  let plan = null;
  const m = { parts, total: parts.length, bb: bounds(parts) };
  Object.defineProperty(m, 'steps', { get: () => (plan || (plan = planSteps(parts))).steps, enumerable: true });
  Object.defineProperty(m, 'bags', { get: () => (plan || (plan = planSteps(parts))).bags, enumerable: true });
  cache.set(id, m);
  if (cache.size > 12) cache.delete(cache.keys().next().value);
  return m;
}
export function rarityOf(n) { return n >= 900 ? 'UR' : n >= 450 ? 'SSR' : n >= 180 ? 'SR' : 'R'; }
