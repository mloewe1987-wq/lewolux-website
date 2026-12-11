// Bilder laut Asset-Vertrag (docs/85-asset-vertrag.md). Fehlt eine Datei, bleibt der SVG-/CSS-Platzhalter stehen
// (kein Fehler, kein kaputtes Bild-Icon). Ergebnisse werden pro Pfad gemerkt.
import { url as packUrl } from './packs.js';
import { LAYOUT } from './ansicht.js';
const fertig = new Map(); // pfad → geladene URL (assets/… oder blob:)
const status = new Map(); // pfad → 'ok' | 'fehlt' | Promise

export const PFAD = {
  ortAussen: id => `img/orte/${id}_aussen.webp`,
  ortInnen: id => `img/orte/${id}_innen.webp`,
  auto: id => `img/autos/${id}.webp`,
  avatar: (g, stufe) => `img/avatar/${g === 'w' ? 'w' : 'm'}_${stufe}.webp`,
  item: id => `img/items/${id}.webp`,
  panel: (mid, n) => `img/panels/${mid}_P${n}.webp`,
  npc: id => `img/npc/${id}.webp`,
  titel: () => 'img/ui/titel.webp',
};
// Schmale Bildschirme (Handy hochkant, < 700 CSS-px; Variante kann das über LAYOUT.kleineBilder festlegen) laden zuerst die 640-px-Fassung der Ortsbilder (~40–60 KB statt ~160 KB).
export const schmal = () => LAYOUT.kleineBilder ? LAYOUT.kleineBilder() : window.innerWidth < 700;
// Ortsbild-Kandidaten in Reihenfolge (erstes vorhandenes gewinnt): art = 'aussen' | 'innen'; nachts außen zuerst die Nacht-Fassung.
// Handy: {ID}_{art}_640 → {ID}_{art}; PC umgekehrt nur die große. Fehlende Fassungen fallen still auf die nächste zurück.
export function ortPfade(id, art, opt = {}) {
  const varianten = art === 'aussen' && opt.nacht ? [`${id}_aussen_nacht`, `${id}_aussen`] : [`${id}_${art}`];
  const out = [];
  for (const v of varianten) { if (schmal()) out.push(`img/orte/${v}_640.webp`); out.push(`img/orte/${v}.webp`); }
  return out;
}

// Manifest der vorhandenen Dateien (data/assets.json); ohne Manifest wird wie bisher probiert
let manifest = null;
export function setzeManifest(set) { manifest = set; }
export const vorhanden = pfad => !manifest || manifest.has(pfad);
// Prüft, ob ein Bild existiert (lädt es dabei vor). Liefert die URL oder null.
export function bild(pfad) {
  if (manifest && !manifest.has(pfad)) { status.set(pfad, 'fehlt'); return Promise.resolve(null); }
  const s = status.get(pfad);
  if (s === 'ok') return Promise.resolve(fertig.get(pfad));
  if (s === 'fehlt') return Promise.resolve(null);
  if (s) return s;
  const p = packUrl(pfad).then(u => new Promise(res => {
    if (!u) { status.set(pfad, 'fehlt'); return res(null); }
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { status.set(pfad, 'ok'); fertig.set(pfad, u); res(u); };
    img.onerror = () => { status.set(pfad, 'fehlt'); res(null); };
    img.src = u;
  })).catch(() => { status.set(pfad, 'fehlt'); return null; });
  status.set(pfad, p);
  return p;
}
export const bekannt = pfad => status.get(pfad) === 'ok';

// Füllt ein Element: sofort mit Bild (falls schon bekannt) oder mit Platzhalter, der beim Laden ersetzt wird.
// pfade: ein Pfad oder Liste (erstes vorhandenes gewinnt)
export function fuelle(elem, pfade, platzhalterHtml, alt = '', klasse = '') {
  const liste = [].concat(pfade).filter(Boolean);
  // Reihenfolge zählt: Das erste VORHANDENE Bild gewinnt. Ein schon geladenes späteres Bild (z. B. Ortsbild im Cache)
  // darf ein früheres, noch unbekanntes (z. B. Comic-Panel) nicht überholen (Testbericht 92, Blocker 1).
  let gut = null;
  for (const p of liste) { if (!vorhanden(p)) continue; const st = status.get(p); if (st === 'fehlt') continue; if (st === 'ok') gut = p; break; }
  const token = Symbol(); elem._assetToken = token;
  // Tageszeit-Färbung (Abnahmetest 94 H2): Tagesfassung eines Ortsbilds nachts blau abdunkeln, abends warm färben.
  // Der Aufrufer setzt elem.dataset.tz = 'nacht' | 'abend' | ''; Nachtfassungen (_nacht) bleiben unverändert.
  const setze = (url, pfad = url) => { elem.innerHTML = ''; const img = document.createElement('img'); img.src = url; img.alt = alt; img.className = 'asset ' + klasse; img.draggable = false; elem.append(img); elem.classList.add('hat-bild');
    const tz = elem.dataset.tz; const tagbild = /\/orte\/[^/]+_(aussen|innen)(_640)?\.webp$/.test(pfad);
    elem.classList.toggle('tz-nacht', tz === 'nacht' && tagbild && /_aussen/.test(pfad)); elem.classList.toggle('tz-nacht-innen', tz === 'nacht' && tagbild && /_innen/.test(pfad)); elem.classList.toggle('tz-abend', tz === 'abend' && tagbild && /_aussen/.test(pfad)); };
  if (gut) { setze(fertig.get(gut), gut); return; }
  elem.innerHTML = platzhalterHtml || ''; elem.classList.remove('hat-bild');
  (async () => { for (const p of liste) { const url = await bild(p); if (url) { if (elem._assetToken === token && elem.isConnected) setze(url, p); return; } } })();
}
// Erzeugt ein Element mit Bild/Platzhalter
export function bildEl(tag, attrs, pfade, platzhalterHtml, alt) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  fuelle(e, pfade, platzhalterHtml, alt);
  return e;
}

// ---------- Avatar mit Ausrüstung ----------
// Basisfigur + getragene Ebenen (Liste aus outfit.js ebenenPfade: { ebene, bild, radier }) werden per Canvas zu EINEM Bild
// zusammengesetzt (zuerst Radiermasken aus der Basis ausschneiden, dann Ebenen in Slot-Reihenfolge darüber).
// Fehlt eine Ebene, wird sie still weggelassen. Ergebnis je Kombination gemerkt (blob-URL), damit Neuzeichnen nicht flackert.
const avFertig = new Map(), avLaeuft = new Map();
const ladeImg = u => new Promise(res => { if (!u) return res(null); const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = u; });
const avKey = (basis, ebenen) => basis + '|' + ebenen.filter(e => vorhanden(e.bild)).map(e => e.ebene).join('+');
export function avatarBild(basis, ebenen = []) {
  const liste = ebenen.filter(e => vorhanden(e.bild));
  if (!liste.length) return bild(basis);
  const key = avKey(basis, ebenen);
  if (avFertig.has(key)) return Promise.resolve(avFertig.get(key));
  if (avLaeuft.has(key)) return avLaeuft.get(key);
  const p = (async () => {
    const b = await bild(basis); if (!b) return null;
    const ib = await ladeImg(b); if (!ib) return null;
    const teile = await Promise.all(liste.map(async e => ({ o: await ladeImg(await bild(e.bild)), x: vorhanden(e.radier) ? await ladeImg(await bild(e.radier)) : null })));
    if (!teile.some(t => t.o)) { avFertig.set(key, b); return b; }
    const c = document.createElement('canvas'); c.width = ib.naturalWidth; c.height = ib.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(ib, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    for (const t of teile) if (t.o && t.x) ctx.drawImage(t.x, 0, 0, c.width, c.height);
    ctx.globalCompositeOperation = 'source-over';
    for (const t of teile) if (t.o) ctx.drawImage(t.o, 0, 0, c.width, c.height);
    const url = await new Promise(res => c.toBlob(bl => res(bl ? URL.createObjectURL(bl) : b), 'image/webp', 0.92));
    if (avFertig.size > 24) avFertig.delete(avFertig.keys().next().value); // älteste Kombination vergessen (URL bleibt gültig, falls noch angezeigt)
    avFertig.set(key, url); return url;
  })().catch(() => bild(basis)).finally(() => avLaeuft.delete(key));
  avLaeuft.set(key, p); return p;
}
// Füllt ein Element mit dem Avatar (Basis + Ebenen). Sofort: fertige Kombination, sonst Basisbild (falls geladen), sonst Platzhalter.
export function fuelleAvatar(elem, basis, ebenen, platzhalterHtml, alt = 'Avatar') {
  const key = avKey(basis, ebenen);
  const token = Symbol(); elem._assetToken = token;
  const setze = (url, komplett = true) => { elem.innerHTML = ''; const img = document.createElement('img'); img.src = url; img.alt = alt; img.className = 'asset'; img.draggable = false; elem.append(img); elem.classList.add('hat-bild'); elem.dataset.ebenen = komplett ? key.split('|')[1] || '' : ''; };
  if (avFertig.has(key)) return setze(avFertig.get(key));
  if (!ebenen.some(e => vorhanden(e.bild))) { elem.dataset.ebenen = ''; return fuelle(elem, basis, platzhalterHtml, alt); }
  if (bekannt(basis)) setze(fertig.get(basis), false); else { elem.innerHTML = platzhalterHtml || ''; elem.classList.remove('hat-bild'); }
  elem._assetToken = token;
  avatarBild(basis, ebenen).then(url => { if (url && elem._assetToken === token && elem.isConnected) setze(url); });
}
