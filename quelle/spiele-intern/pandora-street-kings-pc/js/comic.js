// Comic-Ansicht (Querformat, PC): Panel-Bild 4:5 links so hoch wie möglich, Sprechblasen/Erzählkasten als HTML-Overlay im Bild,
// Entscheidungen in einer eigenen Spalte rechts daneben (Nummern 1–9 = Tasten). Passt der Text nicht ins Bild, wandern die Blasen
// über die Entscheidungen (Streifen). Bilder laut Asset-Vertrag, sonst stilvoller Platzhalter.
import { el, esc } from '../kern/util.js';
import { fuelle } from '../kern/assets.js';
import { fokusReset } from './input.js';
import * as sim from '../kern/sim.js';
import { sfx } from '../kern/audio.js';

const $ = s => document.querySelector(s);
let ro = null;
export const offen = () => !$('#comic').hidden;

export function oeffne({ titel, untertitel }) {
  const c = $('#comic');
  c._bildW = 0; letzterBildKey = null; // neue Sitzung: Bild immer neu setzen (sonst schwarz, Abnahmetest 94 B2)
  c.innerHTML = '';
  c.append(
    el('div', { class: 'c-kopf' }, el('div', { class: 'c-titel' }, el('b', {}, titel || ''), el('small', { id: 'c-unter' }, untertitel || '')),
      el('div', { class: 'c-tasten', 'aria-hidden': 'true' }, el('span', {}, el('kbd', {}, '1–9'), ' wählen'), el('span', {}, el('kbd', {}, 'Leertaste'), ' weiter'))),
    el('div', { class: 'c-buehne', id: 'c-buehne' }, el('div', { class: 'c-bild', id: 'c-bild' }, el('div', { class: 'c-bildinhalt', id: 'c-bildinhalt' }), el('div', { class: 'c-leisten', id: 'c-leisten' }), el('div', { class: 'c-blasen', id: 'c-blasen' }))),
    el('div', { class: 'c-steuer', id: 'c-steuer' }));
  c.hidden = false; c.classList.remove('klein', 'streifen');
  document.body.classList.add('comic-an'); sperre();
  if (!ro) { ro = new ResizeObserver(() => passe()); }
  ro.observe($('#c-buehne'));
}
export function schliesse() {
  const c = $('#comic'); if (c.hidden) return;
  c.hidden = true; c.innerHTML = ''; document.body.classList.remove('comic-an'); sperre();
  requestAnimationFrame(() => { const p = document.getElementById('panel'); if (p) p.scrollTop = 0; });
  ro?.disconnect(); fokusReset();
}
let letzterBildKey = null;
// seite: { untertitel, bild: { key, pfade, platzhalter }, blasen: [{ typ: 'erz'|'rede'|'handy'|'ergebnis', wer, t, npcPfad }], chips, stempel, leisten, optionen: [...], tippWeiter }
export function zeige(seite) {
  const c = $('#comic'); if (c.hidden) return;
  if (seite.untertitel != null) $('#c-unter').textContent = seite.untertitel;
  const bi = $('#c-bildinhalt');
  if (seite.bild && (seite.bild.key !== letzterBildKey || !bi.firstChild)) { letzterBildKey = seite.bild.key; bi.dataset.tz = seite.bild.tz || ''; fuelle(bi, seite.bild.pfade, seite.bild.platzhalter, 'Comic-Panel', 'panel'); }
  // Leisten (z. B. Lebenspunkte im Kampf)
  const le = $('#c-leisten'); le.innerHTML = '';
  for (const l of seite.leisten || []) le.append(el('div', { class: 'c-leiste' }, el('small', {}, l.label), el('span', { class: 'sbbar' }, el('i', { style: { width: Math.max(0, Math.min(100, l.wert / l.max * 100)) + '%', background: l.farbe } }))));
  // Bildeffekt für Action-Szenen ohne Panel (Jagd: Blaulicht + Tempolinien, Tempo, Kampf)
  ['jagd', 'tempo', 'kampf'].forEach(k => $('#c-bild').classList.toggle('stil-' + k, seite.bild?.stil === k));
  // Sprecher-Porträt über dem Ortsbild, wenn die Szene kein eigenes Panel hat (Abnahmetest 94 H1)
  $('#c-bild').querySelector('.c-portraet')?.remove();
  if (seite.portraet) {
    const pr = el('div', { class: 'c-portraet' }); const rahmen = el('div', { class: 'c-portraet-bild' });
    const ini = esc(String(seite.portraet.name || '?').replace(/^(Opa|Oma|Kommissar(in)?|Käpt’?'?n|Sugar|Türsteher|Coach|Pizza-)\s*/i, '').charAt(0).toUpperCase());
    fuelle(rahmen, seite.portraet.pfad ? [seite.portraet.pfad] : [], `<div class="c-portraet-mono">${ini}</div>`, seite.portraet.name || '');
    pr.append(rahmen, el('div', { class: 'c-portraet-name' }, seite.portraet.name || ''));
    $('#c-bild').append(pr);
  }
  // Blasen
  c.classList.remove('klein', 'streifen');
  const bl = $('#c-blasen'); bl.innerHTML = ''; ['unten', 'links', 'rechts'].forEach(k => bl.classList.toggle(k, seite.blasenPos === k));
  if ($('#c-steuer').firstChild?.classList?.contains('c-blasen')) $('#c-bild').append(bl);
  (seite.blasen || []).forEach((b, i) => bl.append(blase(b, i)));
  if (seite.stempel) bl.prepend(el('div', { class: 'c-stempel ' + (seite.stempelOk ? 'ok' : 'nein') }, seite.stempel));
  if (seite.chips?.length) bl.append(el('div', { class: 'c-chips' }, ...seite.chips.map(c => { const t = typeof c === 'string' ? c : c.t; const minus = typeof c === 'string' ? (/^Schulden \+/.test(t) || (/[−]|-\s?\d|^Weg|weg\b|💔|Fahndung ★|abgegeben/.test(t) && !/\+\d/.test(t))) : c.minus; return el('span', { class: 'c-chip' + (minus ? ' minus' : '') }, t); })));
  // Steuerung
  const st = $('#c-steuer'); st.innerHTML = '';
  const ob = el('div', { class: 'c-optionen' });
  (seite.optionen || []).forEach((o, i) => {
    const b = el('button', { class: 'opt' + (o.haupt ? ' haupt' : '') + (o.disabled ? ' aus' : ''), 'data-nav': '', 'data-nr': i < 9 ? String(i + 1) : null, 'data-sfx': o.sfx || null, disabled: o.disabled ? true : null, onclick: () => { if (o.disabled) return; o.onWahl(); } },
      el('span', { class: 'opt-t' }, el('b', {}, o.t), (o.sub || (o.disabled && o.grund)) ? el('small', {}, o.disabled && o.grund ? '🔒 ' + o.grund : o.sub) : null),
      o.chance != null ? el('span', { class: 'chance ' + sim.chanceFarbe(o.chance) }, Math.round(o.chance) + ' %') : null);
    ob.append(b);
  });
  st.append(ob);
  $('#c-bild').onclick = seite.tippWeiter ? () => seite.tippWeiter() : null;
  $('#c-bild').classList.toggle('tippbar', !!seite.tippWeiter);
  passe(); requestAnimationFrame(passe);
  st.scrollTop = 0;
  fokusReset();
}
function blase(b, i) {
  const typ = b.typ || 'erz';
  const inhalt = el('p', { html: formatiere(b.t) });
  if (typ === 'erz') return el('div', { class: 'c-erz' }, inhalt);
  if (typ === 'ergebnis') return el('div', { class: 'c-erz erg' }, inhalt);
  if (typ === 'handy') return el('div', { class: 'c-handy' }, el('b', {}, '📱 ' + (b.wer || 'Pssst!')), inhalt);
  const kopf = el('div', { class: 'c-wer' });
  if (b.npcPfad) { const pb = el('span', { class: 'c-npc' }); fuelle(pb, b.npcPfad, `<span class="c-npc-ph">${esc((b.wer || '?').replace(/^(Opa|Oma|Käpt'n|Kommissarin|Kommissar|Dr\.|Coach|Schrauber-|Pizza-)\s*/, '')[0] || '?')}</span>`); kopf.append(pb); }
  kopf.append(el('b', {}, b.wer || '')); // Bangers zeigt ß wie B
  const laut = /!!|[A-ZÄÖÜ]{5,}/.test(b.t);
  return el('div', { class: 'c-rede ' + (i % 2 ? 'rechts' : 'links') + (laut ? ' laut' : '') }, kopf, inhalt);
}
const formatiere = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

// Hauptbildschirm sperren, solange der Comic (oder ein Dialog) davor liegt
function sperre() { const g = document.getElementById('screen-game'); if (g) g.inert = !$('#comic').hidden || !$('#szene').hidden; }
// Bildgröße: 4:5 so hoch wie die Bühne (Querformat); Blasen passen sonst kleiner bzw. als Streifen über die Entscheidungen
function passe() {
  const c = $('#comic'); if (c.hidden) return;
  const bu = $('#c-buehne'), bild = $('#c-bild'); if (!bu || !bild) return;
  const r = bu.getBoundingClientRect();
  const pad = 2 * parseFloat(getComputedStyle(bu).paddingTop || 0) + 8;
  let w = Math.min(r.width - pad, (r.height - pad) * 0.8); w = Math.max(120, w);
  // Bildgröße innerhalb einer Comic-Sitzung nicht springen lassen (Abnahme 96): kleinste bisherige Größe halten, außer der Platz wurde größer gemessen durch Drehen/Resize
  if (c._bildW && Math.abs(c._bildBreite - r.width) < 2) w = Math.min(w, c._bildW); c._bildW = w; c._bildBreite = r.width;
  bild.style.width = Math.floor(w) + 'px'; bild.style.height = Math.floor(w / 0.8) + 'px';
  const bl = $('#c-blasen');
  const ueber = () => bl.scrollHeight > bild.clientHeight - 8;
  if (ueber()) { c.classList.add('klein'); }
  if (ueber()) {
    // Streifen-Modus: Blasen wandern in die Steuerleiste, das Bild bleibt frei
    c.classList.add('streifen'); $('#c-steuer').prepend(bl);
  }
}
// Stilvoller Platzhalter fürs Panel (Halbton, Viertelfarbe, Ort-Silhouette, Comic-Lautmalerei)
export function platzhalter({ farbe = '#36c0ff', ortSvg = '', sfxWort = '', nacht = false }) {
  const wort = esc(sfxWort || '').slice(0, 18);
  return `<div class="c-ph" style="--pf:${farbe}">
    <div class="c-ph-ort">${ortSvg}</div>
    <svg class="c-ph-deko" viewBox="0 0 400 500" preserveAspectRatio="none"><defs><pattern id="ht" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="5" cy="5" r="2.2" fill="#000" opacity=".22"/></pattern>
    <radialGradient id="glow" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#fff" stop-opacity="${nacht ? 0.05 : 0.25}"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
    <rect width="400" height="500" fill="url(#ht)"/><rect width="400" height="500" fill="url(#glow)"/>
    ${Array.from({ length: 14 }, (_, i) => `<line x1="200" y1="250" x2="${200 + Math.cos(i / 14 * 6.283) * 520}" y2="${250 + Math.sin(i / 14 * 6.283) * 520}" stroke="#fff" stroke-opacity=".06" stroke-width="22"/>`).join('')}</svg>
    ${wort ? `<div class="c-ph-sfx">${wort}</div>` : ''}</div>`;
}
