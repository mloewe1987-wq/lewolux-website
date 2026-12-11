import { setzeManifest } from './assets.js';
import { setzePackModus } from './packs.js';
// Lädt alle statischen Spieldaten (JSON) und baut Indizes
export const D = {};

export async function loadData() {
  const files = ['balance', 'city', 'cars', 'items', 'actions', 'events', 'texts', 'quests', 'missionen', 'atmo'];
  const res = await Promise.all(files.map(f => fetch('data/' + f + '.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(f + '.json: ' + r.status); return r.json(); })));
  files.forEach((f, i) => D[f] = res[i]);
  D.B = D.balance;
  const c = D.city;
  D.node = new Map(c.knoten.map(n => [n.id, n]));
  D.edge = new Map(c.abschnitte.map(e => [e.id, e]));
  D.place = new Map(c.orte.map(o => [o.id, o]));
  D.district = new Map(c.stadtteile.map(d => [d.id, d]));
  D.carType = new Map(D.cars.typen.map(t => [t.id, t]));
  D.item = D.items.items;
  D.mission = new Map(D.missionen.missionen.map(m => [m.id, m]));
  D.event = new Map([...D.events.ereignisse, ...D.events.unterwegs].map(e => [e.id, e]));
  D.adj = new Map(c.knoten.map(n => [n.id, []]));
  for (const e of c.abschnitte) { D.adj.get(e.von).push(e); D.adj.get(e.nach).push(e); }
  D.farbe = Object.fromEntries(D.B.autos.farben);
  // Asset-Manifest (optional): welche Bild-/Klangdateien es gibt – verhindert 404-Anfragen
  try { const r = await fetch('data/assets.json', { cache: 'no-cache' }); if (r.ok) { const mf = await r.json(); D.assets = new Set(mf.dateien); setzeManifest(D.assets); } } catch { }
  // Pack-Modus: liegt packs/index.json neben index.html (Build mit Packs), kommen Bilder/SFX aus den Packs, sonst direkt aus assets/
  try { const r = await fetch('packs/index.json', { cache: 'no-cache' }); setzePackModus(r.ok, r.ok ? await r.json() : null); } catch { setzePackModus(false); }
  return D;
}
export const other = (e, nid) => e.von === nid ? e.nach : e.von;
export function edgePoint(edgeId, t) {
  const e = D.edge.get(edgeId); const a = D.node.get(e.von), b = D.node.get(e.nach);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
export function streetLabel(e) { return e.strasse + (e.typ === 'gasse' || e.strasse.startsWith('Hinterhof') ? '' : ' · Abschnitt ' + e.nr); }
