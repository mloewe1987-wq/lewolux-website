// Klickwerk – alle Serien und Sets
import { SERIES_A } from './sets-a.js';
import { SERIES_B } from './sets-b.js';
import { planSteps, bounds } from './voxel.js';

const BASE = [...SERIES_A, ...SERIES_B];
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
SERIES.forEach((s, si) => s.sets.forEach((st, i) => { st.s = s.id; st.si = si; st.idx = i; SETS.push(st); SET[st.id] = st; }));

const cache = new Map();
/** Teile + Schritte eines Sets (zwischengespeichert) */
export function model(id) {
  if (cache.has(id)) return cache.get(id);
  const st = SET[id];
  let parts = st.b().toParts();
  // auf Ursprung schieben, Mitte bei 0
  // 180° drehen: Vorderseite (kleines z) zeigt zur Kamera
  parts = parts.map((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return { ...p, x: -(p.x + fw), z: -(p.z + fd), r: ((p.r || 0) + 2) % 4 }; });
  const bb = bounds(parts);
  const ox = Math.round(bb.cx), oz = Math.round(bb.cz);
  parts = parts.map((p) => ({ ...p, x: p.x - ox, z: p.z - oz }));
  const plan = planSteps(parts);
  const m = { parts, ...plan, bb: bounds(parts) };
  cache.set(id, m);
  if (cache.size > 12) cache.delete(cache.keys().next().value);
  return m;
}
export function rarityOf(n) { return n >= 900 ? 'UR' : n >= 450 ? 'SSR' : n >= 180 ? 'SR' : 'R'; }
