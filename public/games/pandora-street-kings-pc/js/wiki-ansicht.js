// Spiel-Wiki – Darstellung der Desktop-Variante (Vollbild über allem außer Szenen/Comic): links Suche + Kategorien-Spalte
// (aktive Kategorie aufgeklappt), rechts Seite (Start, Kategorie, Artikel, Suche). Kopie der Handy-Ansicht, eigenes Layout.
// Logik und Inhalt kommen aus ../kern/wiki.js (Schnittstelle: docs/80-technik.md, Kap. V.9).
// Seiten: Start (Suche + Kategorie-Kacheln), Kategorie (Artikelliste), Artikel, Suche. Zurück-Verlauf mit Scroll-Position.
import * as W from '../kern/wiki.js';
import { el } from '../kern/util.js';
import { fokusReset } from './input.js';

const $ = s => document.querySelector(s);
let verlauf = [];          // [{ art: 'start'|'kat'|'artikel'|'suche', id?, q?, scroll? }]
let haken = { karte: null, imSpiel: () => false };
let vorherFokus = null, suchTimer = null;
const FARBEN = ['#ffd23f', '#ff3d6e', '#36c0ff', '#3ddc84', '#ff7a1e', '#c79bea', '#ff9b3d', '#6fe3d6', '#f2a6ff', '#a8e05f', '#ffb2c6'];

// Haken der Variante: karte(ortId) öffnet die große Karte mit Ziel, imSpiel() = Spielbildschirm aktiv
export function initWiki(h) { haken = { ...haken, ...h }; }
export const wikiOffen = () => { const w = $('#wiki'); return !!w && !w.hidden; };

// Öffnen (optional direkt mit Artikel-ID)
export async function oeffneWiki(artikelId) {
  const w = $('#wiki');
  vorherFokus = document.activeElement;
  w.hidden = false; w.innerHTML = '';
  w.append(el('div', { class: 'wiki-laden' }, 'Wiki wird geladen …'));
  try { await W.ladeWiki(); } catch (e) { w.innerHTML = ''; w.append(kopf('Wiki'), el('p', { class: 'wiki-fehler' }, 'Das Wiki konnte nicht geladen werden (' + e.message + ').')); return; }
  verlauf = [{ art: 'start' }];
  if (artikelId && W.artikelRoh(artikelId)) verlauf.push({ art: 'artikel', id: artikelId });
  render();
}
export function schliesseWiki() {
  const w = $('#wiki'); if (!w || w.hidden) return;
  w.hidden = true; w.innerHTML = ''; verlauf = [];
  if (vorherFokus?.isConnected) vorherFokus.focus({ preventScroll: true }); else fokusReset();
}
// Zurück (B / Esc / ‹): eine Seite im Verlauf zurück, auf der Startseite schließen
export function wikiZurueck() {
  const inp = $('#wiki .wiki-suche input');
  if (document.activeElement === inp && inp.value) { inp.value = ''; sucheAendern(''); return; }
  if (verlauf.length > 1) { verlauf.pop(); render(true); } else schliesseWiki();
}
function gehe(seite) {
  const sc = $('#wiki .wiki-inhalt'); if (sc && verlauf.length) verlauf[verlauf.length - 1].scroll = sc.scrollTop;
  verlauf.push(seite); render();
}
const aktuelle = () => verlauf[verlauf.length - 1] || { art: 'start' };

// ---------- Aufbau ----------
function kopf(titel) {
  const s = aktuelle();
  return el('div', { class: 'wiki-kopf' },
    verlauf.length > 1 ? el('button', { class: 'wiki-zurueck', 'data-nav': '', 'aria-label': 'Zurück', onclick: () => wikiZurueck() }, '‹') : el('span', { class: 'wiki-logo', 'aria-hidden': 'true' }, '📖'),
    el('h2', {}, titel),
    s.art !== 'start' ? el('button', { class: 'wiki-home', 'data-nav': '', 'aria-label': 'Wiki-Startseite', onclick: () => { verlauf = [{ art: 'start' }]; render(); } }, '⌂') : null,
    el('button', { class: 'zu', 'data-nav': '', 'aria-label': 'Wiki schließen', onclick: () => schliesseWiki() }, '×'));
}
function suchfeld() {
  const s = aktuelle();
  const inp = el('input', { type: 'text', inputmode: 'search', enterkeyhint: 'search', autocomplete: 'off', spellcheck: 'false', 'data-nav': '', placeholder: 'Suchen … z. B. „Auto knacken“', 'aria-label': 'Wiki durchsuchen', value: s.art === 'suche' ? s.q : '',
    oninput: e => { clearTimeout(suchTimer); const v = e.target.value; suchTimer = setTimeout(() => sucheAendern(v), 140); },
    onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(suchTimer); sucheAendern(e.target.value); const erst = $('#wiki .wiki-inhalt [data-nav]'); if (erst) erst.focus(); } } });
  return el('div', { class: 'wiki-suche' }, el('span', { class: 'wiki-lupe', 'aria-hidden': 'true' }, '🔍'), inp);
}
function sucheAendern(q) {
  q = q.trim(); const s = aktuelle();
  if (!q) { if (s.art === 'suche') { verlauf.pop(); render(true, true); } return; }
  if (s.art === 'suche') { s.q = q; s.scroll = 0; } else { const sc = $('#wiki .wiki-inhalt'); if (sc) s.scroll = sc.scrollTop; verlauf.push({ art: 'suche', q }); }
  render(false, true);
}

// zurueck: Scroll-Position wiederherstellen · suchfeldBleibt: Eingabefeld nicht neu bauen (Fokus/Tastatur bleibt)
function render(zurueck = false, suchfeldBleibt = false) {
  const w = $('#wiki'); const s = aktuelle();
  const info = W.info();
  const titel = s.art === 'artikel' ? (W.artikelRoh(s.id)?.titel || 'Wiki') : s.art === 'kat' ? (W.kategorien().find(k => k.id === s.id)?.titel || 'Wiki') : s.art === 'suche' ? 'Suche' : (info?.titel || 'Wiki');
  const inhalt = el('div', { class: 'wiki-inhalt', tabindex: '-1' });
  if (suchfeldBleibt && w.querySelector('.wiki-suche')) {
    // Tippen in der Suche: Kopf, Kategorien-Liste und Inhalt tauschen, das Eingabefeld (mit Fokus) bleibt stehen
    w.querySelector('.wiki-kopf').replaceWith(kopf(titel)); w.querySelector('.wiki-navliste').replaceWith(navListe(s)); w.querySelector('.wiki-inhalt').replaceWith(inhalt);
  } else { w.innerHTML = ''; w.append(kopf(titel), el('div', { class: 'wiki-koerper' }, el('nav', { class: 'wiki-nav', 'aria-label': 'Kategorien' }, suchfeld(), navListe(s)), inhalt)); }
  w.className = 'wiki seite-' + s.art;
  if (s.art === 'start') startSeite(inhalt, info);
  else if (s.art === 'kat') katSeite(inhalt, s.id);
  else if (s.art === 'artikel') artikelSeite(inhalt, s.id);
  else if (s.art === 'suche') suchSeite(inhalt, s.q);
  inhalt.scrollTop = zurueck ? (s.scroll || 0) : 0;
  w.querySelector('.wiki-navart.an, .wiki-navkat.an')?.scrollIntoView({ block: 'nearest' });
  if (suchfeldBleibt) return;
  // Fokus für Controller/Tastatur: Artikel = Lesemodus (Inhalt selbst), sonst erstes Element
  if (document.body.classList.contains('gamepad') || document.body.classList.contains('tastatur')) requestAnimationFrame(() => {
    if (s.art === 'artikel') inhalt.focus({ preventScroll: true });
    else (inhalt.querySelector('.wiki-kachel, .wiki-eintrag, [data-nav]') || w.querySelector('[data-nav]'))?.focus({ preventScroll: true });
  });
}

// Linke Spalte: alle Kategorien, die aktuelle aufgeklappt mit ihren Artikeln
function navListe(s) {
  const aktKat = s.art === 'kat' ? s.id : s.art === 'artikel' ? W.artikelRoh(s.id)?.kategorie : null;
  const box = el('div', { class: 'wiki-navliste' });
  box.append(el('button', { class: 'wiki-navkat' + (s.art === 'start' ? ' an' : ''), 'data-nav': '', onclick: () => { verlauf = [{ art: 'start' }]; render(); } }, el('span', { class: 'wk-ic' }, '🏠'), el('span', {}, 'Startseite')));
  W.kategorien().forEach((k, i) => {
    box.append(el('button', { class: 'wiki-navkat' + (k.id === aktKat ? ' an' : ''), 'data-nav': '', style: '--kf: ' + FARBEN[i % FARBEN.length], onclick: () => gehe({ art: 'kat', id: k.id }) }, el('span', { class: 'wk-ic' }, k.icon), el('span', {}, k.titel), el('em', {}, String(k.artikel.length))));
    if (k.id === aktKat) box.append(el('div', { class: 'wiki-navartikel', style: '--kf: ' + FARBEN[i % FARBEN.length] }, ...k.artikel.map(a => el('button', { class: 'wiki-navart' + (s.art === 'artikel' && s.id === a.id ? ' an' : ''), 'data-nav': '', onclick: () => gehe({ art: 'artikel', id: a.id }) }, a.titel))));
  });
  return box;
}
function startSeite(p, info) {
  p.append(el('div', { class: 'wiki-intro' }, el('p', {}, info.start?.text || ''), el('small', {}, `Stand ${info.stand} · ${info.anzahl} Artikel`)));
  if (info.start?.artikel?.length) {
    p.append(el('div', { class: 'wiki-gruppe' }, 'Oft gebraucht'));
    p.append(el('div', { class: 'wiki-chips' }, ...info.start.artikel.map(id => el('button', { class: 'chipbtn wiki-chip', 'data-nav': '', onclick: () => gehe({ art: 'artikel', id }) }, W.artikelRoh(id)?.titel || id))));
  }
  p.append(el('div', { class: 'wiki-gruppe' }, 'Kategorien'));
  const raster = el('div', { class: 'wiki-kacheln' });
  W.kategorien().forEach((k, i) => raster.append(el('button', { class: 'wiki-kachel', 'data-nav': '', style: '--kf: ' + FARBEN[i % FARBEN.length], onclick: () => gehe({ art: 'kat', id: k.id }) },
    el('span', { class: 'wk-ic', 'aria-hidden': 'true' }, k.icon), el('b', {}, k.titel), el('small', {}, k.kurz), el('em', {}, k.artikel.length + ' Artikel'))));
  p.append(raster);
}
function eintrag(id, titel, unter, extra) {
  return el('button', { class: 'akt wiki-eintrag', 'data-nav': '', onclick: () => gehe({ art: 'artikel', id }) },
    el('span', { class: 'akt-txt' }, el('b', {}, titel), unter ? el('small', {}, unter) : null, extra ? el('small', { class: 'wiki-auszug' }, extra) : null), el('span', { class: 'pfeil' }, '›'));
}
function katSeite(p, id) {
  const k = W.kategorien().find(x => x.id === id); if (!k) return;
  const i = W.kategorien().indexOf(k);
  p.append(el('div', { class: 'wiki-katkopf', style: '--kf: ' + FARBEN[i % FARBEN.length] }, el('span', { class: 'wk-ic' }, k.icon), el('span', {}, k.kurz)));
  const l = el('div', { class: 'wiki-liste' }); k.artikel.forEach(a => l.append(eintrag(a.id, a.titel, a.kurz))); p.append(l);
}
function suchSeite(p, q) {
  const res = W.suche(q);
  p.append(el('div', { class: 'wiki-gruppe' }, res.length ? `${res.length} Treffer für „${q}“` : `Nichts gefunden zu „${q}“`));
  if (!res.length) { p.append(el('p', { class: 'wiki-leer' }, 'Probier ein anderes Wort – z. B. „Hehler“, „schlafen“, „Fahndung“ oder einen Ortsnamen.')); return; }
  const kat = Object.fromEntries(W.kategorien().map(k => [k.id, k]));
  const l = el('div', { class: 'wiki-liste' }); res.forEach(r => l.append(eintrag(r.id, r.titel, (kat[r.kategorie]?.icon || '') + ' ' + (kat[r.kategorie]?.titel || ''), r.auszug))); p.append(l);
}
function artikelSeite(p, id) {
  const a = W.artikel(id); if (!a) { p.append(el('p', { class: 'wiki-leer' }, 'Diesen Artikel gibt es nicht.')); return; }
  const kats = W.kategorien(); const k = kats.find(x => x.id === a.kategorie); const ki = kats.indexOf(k);
  const art = el('article', { class: 'wiki-artikel', style: '--kf: ' + FARBEN[ki % FARBEN.length] });
  if (k) art.append(el('button', { class: 'wiki-brot', 'data-nav': '', onclick: () => gehe({ art: 'kat', id: k.id }) }, `${k.icon} ${k.titel} ›`));
  art.append(el('h1', {}, a.titel), el('p', { class: 'wiki-kurz' }, a.kurz));
  for (const b of a.bloecke) art.append(block(b));
  p.append(art);
  // Mehr aus der Kategorie (auch für Controller praktisch)
  const andere = k ? k.artikel.filter(x => x.id !== id) : [];
  if (andere.length) {
    p.append(el('div', { class: 'wiki-gruppe' }, 'Mehr aus ' + k.titel));
    const l = el('div', { class: 'wiki-liste' }); andere.forEach(x => l.append(eintrag(x.id, x.titel, x.kurz))); p.append(l);
  }
}
function block(b) {
  if (b.typ === 'h') return el('h3', {}, ...spans(b.spans));
  if (b.typ === 'p') return el('p', {}, ...spans(b.spans));
  if (b.typ === 'tipp') return el('p', { class: 'wiki-tipp' }, ...spans(b.spans));
  if (b.typ === 'liste') return el('ul', {}, ...b.punkte.map(sp => el('li', {}, ...spans(sp))));
  if (b.typ === 'tabelle') return el('div', { class: 'wiki-tab' }, el('table', {}, el('thead', {}, el('tr', {}, ...b.kopf.map(c => el('th', {}, ...spans(c))))), el('tbody', {}, ...b.zeilen.map(r => el('tr', {}, ...r.map(c => el('td', {}, ...spans(c))))))));
  return el('p', {}, '');
}
function spans(sp) {
  return sp.map(s => {
    if (s.t === 'fett') return el('b', {}, s.text);
    if (s.t === 'link') return s.ok ? el('button', { class: 'wiki-link', 'data-nav': '', onclick: () => gehe({ art: 'artikel', id: s.ziel }) }, s.text) : el('span', {}, s.text);
    if (s.t === 'karte') return s.ok && haken.imSpiel() && haken.karte ? el('button', { class: 'wiki-karte' + (s.gross ? ' gross' : ''), 'data-nav': '', title: 'Auf der Karte zeigen', onclick: () => { const ort = s.ort; schliesseWiki(); haken.karte(ort); } }, s.text) : (s.gross ? null : el('span', { class: 'wiki-ort' }, s.text));
    if (s.t === 'status') return el('span', { class: 'wiki-status st-' + s.art }, s.text);
    return document.createTextNode(s.text);
  }).filter(Boolean);
}
