// Ausrüstung am Körper (Kleidung, Brille, Kette, Tasche, Werkzeug in der Hand) – reine Logik ohne DOM.
// S.spieler.outfit[slot] = itemId. Ein Item ist tragbar, wenn es in items.json einen „slot“ hat.
// Die Darstellung baut daraus Bild-Ebenen über der Basisfigur: img/avatar/outfit/{ebene}_{g}_{stufe}.webp
// (600×1200, deckungsgleich mit img/avatar/{g}_{stufe}.webp) plus optional {ebene}_{g}_{stufe}_x.webp
// (Radiermaske: diese Pixel der Basisfigur werden vorher ausgeschnitten, z. B. Haare unter der Mütze).
import { D } from './data.js';
import { S } from './state.js';

// Zeichenreihenfolge (unten → oben); Körper ist die Basisfigur
export const SLOTS = ['oberkoerper', 'jacke', 'hals', 'kopf', 'augen', 'tasche', 'hand'];
// Was ein Item verdeckt (items.json „verdeckt“: Slots), wird nicht gezeichnet – z. B. Panda-Maske über der Sonnenbrille
export const SLOT_NAME = { oberkoerper: 'Oberkörper', jacke: 'Weste/Aufnäher', hals: 'Hals', augen: 'Augen', kopf: 'Kopf', tasche: 'Tasche', hand: 'Hand' };

export const tragbar = id => !!D.item[id]?.slot && SLOTS.includes(D.item[id].slot);
export const getragen = id => tragbar(id) && S.spieler.outfit?.[D.item[id].slot] === id;
// Beschriftung der Aktion je Slot
export function anziehText(id) {
  const s = D.item[id]?.slot;
  if (getragen(id)) return s === 'hand' ? 'Weglegen' : s === 'tasche' ? 'Abnehmen' : s === 'augen' || s === 'hals' ? 'Abnehmen' : 'Ausziehen';
  return s === 'hand' ? 'In die Hand nehmen' : s === 'tasche' ? 'Umhängen' : s === 'augen' ? 'Aufsetzen' : s === 'hals' ? 'Umhängen' : 'Anziehen';
}
// An-/Ausziehen umschalten; liefert true, wenn das Item danach getragen wird
export function umschalten(id) {
  if (!tragbar(id) || !(S.inventar[id] > 0)) return false;
  const slot = D.item[id].slot;
  S.spieler.outfit = S.spieler.outfit || {};
  S.spieler.outfit[slot] = S.spieler.outfit[slot] === id ? null : id;
  return S.spieler.outfit[slot] === id;
}
export function anziehen(id) { if (!getragen(id)) umschalten(id); }
// Nicht mehr im Rucksack → auch nicht mehr am Körper (verkauft, verloren, abgenommen)
export function aufraeumen() {
  const o = S.spieler.outfit || {};
  for (const [slot, id] of Object.entries(o)) if (id && (!(S.inventar[id] > 0) || D.item[id]?.slot !== slot)) o[slot] = null;
}
// Getragene Items in Zeichenreihenfolge: [{ slot, id, ebene }]
export function ebenen(sp = S.spieler) {
  const o = sp.outfit || {};
  const inv = sp === S.spieler ? S.inventar : null;
  const liste = SLOTS.map(slot => ({ slot, id: o[slot] })).filter(e => e.id && D.item[e.id] && (!inv || inv[e.id] > 0));
  const weg = new Set(liste.flatMap(e => D.item[e.id].verdeckt || []));
  return liste.filter(e => !weg.has(e.slot)).map(e => ({ ...e, ebene: D.item[e.id].ebene || e.id }));
}
// Bildpfade für die Darstellung (ohne Prüfung, ob die Datei existiert – fehlende Ebenen werden still übersprungen)
export function ebenenPfade(sp = S.spieler) {
  const g = sp.geschlecht === 'w' ? 'w' : 'm', k = sp.koerperstufe || 3;
  return ebenen(sp).map(e => ({ ...e, bild: `img/avatar/outfit/${e.ebene}_${g}_${k}.webp`, radier: `img/avatar/outfit/${e.ebene}_${g}_${k}_x.webp` }));
}
export const angezogenNamen = () => SLOTS.map(s => S.spieler.outfit?.[s]).filter(id => id && S.inventar[id] > 0 && D.item[id]).map(id => D.item[id].name);
