// Darstellung: Hauptbildschirm (Querformat, 3 Spalten), Reiter, Szenen-Karten, Overlays (Karte, Handy, Läden, Garage …)
// Desktop-Variante: nur Darstellung. Links Status/Rucksack, Mitte Reiter + „Hier & jetzt“ (Comic/Blätter liegen über Mitte+Rechts),
// rechts Minimap, aktueller Auftrag, Tastenhilfe. Logik/Inhalte kommen aus ../kern/ (Schnittstelle: docs/80-technik.md, Varianten-Architektur).
import { D, streetLabel, edgePoint } from '../kern/data.js';
import { S, save, exportSave, deleteSave } from '../kern/state.js';
import { el, esc, fmtDist, fmtDauer, fmtEcht, clamp } from '../kern/util.js';
import * as sim from '../kern/sim.js';
import * as G from '../kern/game.js';
import * as H from '../kern/handlung.js';
import { importieren } from '../kern/spiel.js';
import { MapView, ZOOMSTUFEN } from './map.js';
import { carSVG, avatarSVG, ortSVG, ICON, WETTER_ICON, ORT_KUERZEL, ortFarbe, ortSymbol } from '../kern/art.js';
import { naechstePos } from '../kern/graph.js';
import { fokusReset } from './input.js';
import { fuelle, fuelleAvatar, PFAD, ortPfade } from '../kern/assets.js';
import * as M from '../kern/mission.js';
import { sfx, einst, speichereEinst, SENDER } from '../kern/audio.js';
import { oeffneWiki, schliesseWiki, wikiOffen } from './wiki-ansicht.js';

const $ = s => document.querySelector(s);
let mini = null, tab = 'hier', mehrOffen = false, subView = null;
// Voller Platzhalter-Kontext (Name, Geschlecht, Viertel, Straße, Ort, Auto …), Reste {…} werden nie angezeigt
const T = H.text;
// Comic-Schrift (Bangers) hat kein ß → in Versalien korrekt als SS
const caps = t => String(t); // ß bleibt ß (eigene Glyphe über @font-face)

// ======================= Aufbau =======================
export function startSpielUI() {
  $('#screen-title').hidden = true; $('#screen-game').hidden = false;
  $('#tabs').innerHTML = '';
  $('#tabs').append(el('span', { class: 'tab-taste', title: 'Vorheriger Reiter (Q / LB)', 'aria-hidden': 'true' }, el('kbd', {}, 'Q')));
  for (const [id, name] of [['hier', 'Hier & jetzt'], ['quests', 'Quests'], ['fahndung', 'Fahndung'], ['inventar', 'Inventar'], ['naehe', 'Nähe'], ['status', 'Status']])
    $('#tabs').append(el('button', { class: 'tab', 'data-tab': id, role: 'tab', onclick: () => setTab(id) }, name));
  $('#tabs').append(el('span', { class: 'tab-taste', title: 'Nächster Reiter (E / RB)', 'aria-hidden': 'true' }, el('kbd', {}, 'E')));
  $('#quickbar').innerHTML = '';
  const qb = [['wiki', 'Wiki', 'F1', () => wiki()], ['karte', 'Karte', 'M', () => oeffneKarte()], ['handy', 'Handy', 'H', () => handy()], ['garage', 'Garage', 'G', () => garagenUebersicht()], ['rucksack', 'Rucksack', 'I', () => inventar()], ['menue', 'Menü', 'Esc', () => menue()]];
  for (const [ic, name, taste, fn] of qb) $('#quickbar').append(el('button', { class: 'qb', onclick: fn, 'aria-label': name, title: `${name} (${taste})`, 'data-qb': ic, html: (ICON[ic] || BUCH) + `<span>${name}</span><kbd>${taste}</kbd>` }));
  tastenHilfe();
  $('#mm-btns').innerHTML = '';
  $('#mm-btns').append(el('button', { class: 'mmb', 'aria-label': 'Hineinzoomen', html: ICON.plus, onclick: () => mini.zoomBy(1.6) }), el('button', { class: 'mmb', 'aria-label': 'Herauszoomen', html: ICON.minus, onclick: () => mini.zoomBy(1 / 1.6) }), el('button', { class: 'mmb', 'aria-label': 'Große Karte', html: ICON.voll, onclick: () => oeffneKarte() }));
  if (mini) mini.destroy();
  mini = new MapView($('#minimap'), { onTap: (hit) => oeffneKarte(hit?.ort ? { ziel: hit.ort } : {}) });
  mini.zoomStufe(1); mini.scale = 1 / 5;
  refresh();
}
export function zoomMinimap(f) { mini?.zoomBy(f); }
export function zoomStufe(i) { mini?.zoomStufe(i); }
export function setTab(id) { tab = id; subView = null; mehrOffen = false; refresh(); fokusReset(); requestAnimationFrame(() => { const p = $('#panel'); if (p) p.scrollTop = 0; }); }
// Esc/B auf dem Hauptbildschirm: Unteransicht → Liste, anderer Reiter → „Hier“, sonst Menü
export function zurueckHaupt() { if (subView || tab !== 'hier') return setTab('hier'); if (S && $('#comic').hidden && $('#szene').hidden) menue(); }
export function ueberspringeReise() { if (mini?.anim) mini.anim.skip = true; }
// Tastenhilfe rechts unten (Tastatur oder Controller, je nach letzter Eingabe)
export function tastenHilfe() {
  const box = $('#tasten'); if (!box) return;
  const pad = document.body.classList.contains('gamepad');
  const zeilen = pad
    ? [['Steuerkreuz', 'Auswahl'], ['A', 'OK'], ['B', 'Zurück'], ['LB / RB', 'Reiter'], ['X', 'Karte'], ['Y', 'Handy'], ['View', 'Rucksack'], ['R3', 'Wiki']]
    : [['1–9', 'Aktion'], ['Q / E', 'Reiter'], ['M', 'Karte'], ['H', 'Handy'], ['G', 'Garage'], ['I', 'Rucksack'], ['F1', 'Wiki'], ['Esc', 'Zurück / Menü']];
  box.innerHTML = '';
  box.append(el('div', { class: 'tasten-kopf' }, pad ? '🎮 Controller' : '⌨ Tastatur & Maus'), el('div', { class: 'tasten-liste' }, ...zeilen.map(([k, t]) => el('div', { class: 'taste' }, el('kbd', {}, k), el('span', {}, t)))));
  box.dataset.modus = pad ? 'pad' : 'tasten';
}
export function naechsterTab(d) { setTimeout(() => { document.activeElement?.blur?.(); fokusReset(); }, 30); // Fokus in den neuen Reiter (Abnahme 97)
 const ids = ['hier', 'quests', 'fahndung', 'inventar', 'naehe', 'status']; setTab(ids[(ids.indexOf(tab) + d + ids.length) % ids.length]); }

// ======================= Refresh =======================
export function refresh() {
  if (!S || $('#screen-game').hidden) return;
  document.documentElement.style.setProperty('--textscale', S.settings.textgroesse || 1);
  topbar(); statusbar(); avatar(); panel(); linksInv(); auftrag();
  if (($('#tasten').dataset.modus === 'pad') !== document.body.classList.contains('gamepad')) tastenHilfe();
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('aktiv', b.dataset.tab === tab));
  const st = sim.sterne(); document.querySelector('.tab[data-tab="fahndung"]').classList.toggle('alarm', st > 0);
  const ao = sim.aktOrt(); $('#mm-info').textContent = (ao ? H.ortName(ao) + ' · ' : '') + streetLabel(sim.aktEdge());
  H.musikUpdate();
  // Controller/Tastatur: nach einer Aktion wieder ein Element fokussieren (Abnahmetest 94)
  if (document.activeElement === document.body || !document.activeElement?.isConnected) fokusReset();
  // Einmalige „Erste Schritte“ nach dem ersten Comic (Testbericht 92 Nr. 11/51)
  H.pruefeErsteSchritte();
}
// Text-Ticker über der Minimap (Radio, Polizeifunk) – Musik bleibt, keine Sprachausgabe
let tickerTimer = null;
export function ticker(text) {
  const t = $('#ticker'); if (!t) return;
  t.textContent = T(text); t.hidden = false; t.classList.remove('weg'); void t.offsetWidth; t.classList.add('an'); // liegt oben über der Minimap (rechte Spalte)
  clearTimeout(tickerTimer); tickerTimer = setTimeout(() => { t.classList.add('weg'); setTimeout(() => { t.hidden = true; }, 400); }, 6500);
}
const MOND = '<svg viewBox="0 0 24 24"><path d="M15 3 A9 9 0 1 0 21 15 A7 7 0 1 1 15 3 Z" fill="#fff3b0" stroke="#141018" stroke-width="1.6"/></svg>';
function topbar() {
  const st = sim.sterne();
  const tm = M.laufendeTimer()[0]; const rest = tm ? tm.limit - tm.vergangen : 0;
  $('#tb-zeit').innerHTML = `<b>${sim.WT[sim.wochentag()]} ${sim.uhrText()}</b>` + (tm ? `<span class="tb-timer ${rest < 0 ? 'drueber' : rest <= 5 ? 'knapp' : ''}" title="${esc(tm.titel)}">⏱ ${rest >= 0 ? 'noch ' + rest + ' Min' : (-rest) + ' Min drüber'}</span>` : `<span class="tb-tag">Tag ${sim.tag()}</span>`);
  // Nachts keine Sonne (Abnahme 95): klar/warm mit Mond-Symbol
  const nachtKlar = sim.istNacht() && ['sonnig', 'hitze'].includes(S.wetter);
  $('#tb-wetter').innerHTML = nachtKlar ? `${MOND}<span>${S.wetter === 'hitze' ? 'Warme Nacht' : 'Klar'}</span>` : WETTER_ICON[S.wetter] + `<span>${D.B.wetter.namen[S.wetter]}</span>`;
  document.body.classList.toggle('nacht', sim.istNacht());
  $('#tb-sterne').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="st ${i <= st ? 'an' : ''}">${ICON.stern}</i>`).join('');
  $('#tb-sterne').classList.toggle('blink', st > 0);
  $('#tb-geld').innerHTML = `<span class="bar" title="Bargeld">${sim.geldText(S.spieler.bargeld)}</span><span class="konto" title="Konto">Konto ${sim.geldText(S.spieler.konto)}</span>`;
}
function statusbar() {
  const w = S.spieler.werte, am = sim.ausdauerMax();
  const bars = [['❤', 'Gesundheit', w.gesundheit, 100, '#ff4b5c'], ['💪', 'Stärke', w.muskel, 100, '#ff9b3d'], ['🏃', 'Fitness', w.fitness, 100, '#3ddc84'], ['⚡', 'Ausdauer', w.ausdauer, am, '#ffd23f'], ['😴', 'Schlaf', w.schlaf, 100, '#4aa8ff'], ['🍔', 'Satt', w.hunger, 100, '#c58b4f']];
  $('#statusbar').innerHTML = bars.map(([ic, l, v, m, c]) => {
    const warn = (l === 'Schlaf' || l === 'Satt' || l === 'Gesundheit') && v < 25;
    return `<div class="sb ${warn ? 'warn' : ''}" title="${l}: ${Math.round(v)}" aria-label="${l}"><span class="sbl">${ic}<em>${l}</em></span><span class="sbbar"><i style="width:${clamp(0, 100, v / m * 100)}%;background:${c}"></i></span><span class="sbv">${Math.round(v)}</span></div>`;
  }).join('');
}
function avatar() {
  const sp = S.spieler;
  $('#avatar').innerHTML = `<div class="av-bild"></div><div class="av-name">${esc(caps(sp.name))}</div><div class="av-st">${sim.stufeName()} · ${String(sim.gewicht()).replace(".", ",")} kg</div>` +
    `<div class="av-z">${sim.zustaende().map(([t, c]) => `<span class="chip ${c}">${t}</span>`).join('')}</div>`;
  fuelleAvatar($('#avatar .av-bild'), PFAD.avatar(sp.geschlecht, sp.koerperstufe), H.avatarEbenen(sp), avatarSVG(sp, { label: sim.stufeName() }), 'Avatar');
}

// Figur mit Ausrüstung (Status, Inventar, Rucksack): Avatar mit allen getragenen Ebenen + Liste der Slots.
// Getragenes antippen öffnet die Item-Karte (dort Ausziehen/Abnehmen); leere Slots sind keine Knöpfe (Controller springt drüber).
function figurBlock() {
  const sp = S.spieler;
  const box = el('div', { class: 'figur' });
  const bild = el('div', { class: 'figur-bild' });
  fuelleAvatar(bild, PFAD.avatar(sp.geschlecht, sp.koerperstufe), H.avatarEbenen(sp), avatarSVG(sp), 'Deine Figur');
  const slots = el('div', { class: 'figur-slots' });
  for (const slot of H.SLOTS) {
    const id = sp.outfit?.[slot]; const it = id && S.inventar[id] > 0 ? D.item[id] : null;
    if (!it) { slots.append(el('div', { class: 'fslot frei' }, el('span', { class: 'inv-ic' }), el('span', { class: 'fslot-t' }, el('small', {}, H.SLOT_NAME[slot]), el('b', {}, '–')))); continue; }
    const ic = el('span', { class: 'inv-ic t-' + it.typ }); fuelle(ic, PFAD.item(id), esc(it.name.slice(0, 2).toUpperCase()), it.name);
    slots.append(el('button', { class: 'fslot an', 'data-nav': '', 'data-slot': slot, onclick: () => H.itemKarte(id) }, ic, el('span', { class: 'fslot-t' }, el('small', {}, H.SLOT_NAME[slot]), el('b', {}, it.name))));
  }
  box.append(bild, slots); return box;
}

// Linke Spalte: Rucksack-Vorschau (erste Gegenstände) + Kleidung
function linksInv() {
  const box = $('#links-inv'); if (!box) return; box.innerHTML = '';
  const ids = H.rucksack(null);
  box.append(el('div', { class: 'spalten-kopf' }, el('span', {}, 'Rucksack'), el('small', {}, `${ids.length} Sorten · W${G.werkzeugStufe()}`)));
  invListe(box, null, true, 12);
  box.append(el('button', { class: 'btn klein voll', 'data-nav': '', onclick: () => inventar() }, 'Alles anzeigen', el('kbd', {}, 'I')));
}
// Rechte Spalte: wichtigster offener Auftrag (Zeitlimit > Hauptstory > Neben), Schulden
function auftrag() {
  const box = $('#auftrag'); if (!box) return; box.innerHTML = '';
  box.append(el('div', { class: 'spalten-kopf' }, el('span', {}, 'Auftrag'), el('small', {}, `Tag ${sim.tag()}`)));
  const list = M.questListe();
  const q = list.find(x => x.timer) || list.find(x => x.art === 'haupt') || list[0];
  if (!q) box.append(el('p', { class: 'hinweis' }, 'Gerade keine offene Mission. Neue kommen per Pssst!'));
  else {
    const k = el('div', { class: 'quest auftrag-q' + (q.art === 'haupt' ? ' haupt' : '') }, el('b', {}, q.titel), el('small', {}, 'von ' + T(q.geber)), el('div', { class: 'qs jetzt' }, '▶ ' + q.schritt));
    if (q.timer) { const rr = q.timer.limit - q.timer.vergangen; k.append(el('div', { class: 'qs timer' + (rr < 0 ? ' drueber' : rr <= 5 ? ' knapp' : '') }, rr >= 0 ? `⏱ noch ${rr} von ${q.timer.limit} Min` : `⏱ ${-rr} Min zu spät`)); }
    if (q.ort && q.ort !== sim.aktOrt()?.id) k.append(el('button', { class: 'btn klein gelb', 'data-nav': '', onclick: () => oeffneKarte({ ziel: D.place.get(q.ort) }) }, 'Hinfahren'));
    else if (q.ort) k.append(el('small', { class: 'gut' }, 'Du bist da – siehe „Hier & jetzt“.'));
    box.append(k);
    if (list.length > 1) box.append(el('button', { class: 'linkbtn', 'data-nav': '', onclick: () => setTab('quests') }, `+ ${list.length - 1} weitere im Reiter „Quests“`));
  }
  const angN = M.angeboteListe ? M.angeboteListe().length : 0;
  if (angN) box.append(el('button', { class: 'linkbtn', 'data-nav': '', onclick: () => setTab('quests') }, `?! ${angN} neue Nebenmission${angN === 1 ? '' : 'en'} – siehe „Quests“`));
  const si = H.schuldInfo();
  if (si) box.append(el('div', { class: 'schulden klein' + (si.rest != null && si.rest <= 1 ? ' knapp' : '') }, el('b', {}, `Schulden: ${sim.geldText(si.betrag)}`), el('small', {}, si.rest == null ? '' : si.rest > 0 ? `noch ${si.rest} Tag${si.rest === 1 ? '' : 'e'}` : si.rest === 0 ? 'heute fällig!' : 'Frist abgelaufen!')));
}

// Auto-Thumbnail: Bild laut Asset-Vertrag, sonst SVG-Silhouette in Lackfarbe
function miniAuto(typ, farbe) { const e = el('span', { class: 'mini-car' }); fuelle(e, PFAD.auto(typ), carSVG(typ, farbe), D.carType.get(typ)?.name || 'Auto', 'mini'); return e; }

// ======================= Panel (Mitte) =======================
function panel() {
  const p = $('#panel'); p.innerHTML = '';
  if (S.jobs.aktiv) return jobPanel(p);
  if (subView) return subView(p);
  ({ hier: hierPanel, quests: questPanel, fahndung: fahndungPanel, inventar: invPanel, naehe: naehePanel, status: statusPanel })[tab](p);
}
function kopf(p) {
  const st = G.standort(), ort = st.ort, ph = sim.phaseId();
  const atmo = H.atmoSatz(st);
  const baufeld = H.istBaufeld(ort);
  const beschr = H.ortBeschreibung(st);
  const innen = ort && st.offen && ort.bild.innen && ort.tags.includes('innen');
  const banner = el('div', { class: 'kopf' }); const bild = el('div', { class: 'kopf-bild' }); banner.append(bild);
  bild.dataset.tz = sim.istNacht() ? 'nacht' : ph === 'abend' ? 'abend' : '';
  if (baufeld) fuelle(bild, [PFAD.panel('H1-12', 3)], ortSVG(ort, { nacht: sim.istNacht(), distrikt: st.d.id, schild: false }), 'Baufeld'); else fuelle(bild, ort ? (innen ? [...ortPfade(ort.id, 'innen'), ...ortPfade(ort.id, 'aussen', { nacht: sim.istNacht() })] : ortPfade(ort.id, 'aussen', { nacht: sim.istNacht() })) : [], ortSVG(ort, { nacht: sim.istNacht(), abend: ph === 'abend', innen, wetter: S.wetter, distrikt: st.d.id, schild: false }), ort?.name || '');
  banner.append(el('div', { class: 'kopf-text' },
    (() => { const n = caps(ort ? H.ortName(ort) : st.edge.strasse); return el('h2', { class: n.length > 22 ? 'lang' : null }, n); })(),
    el('div', { class: 'kopf-sub' }, baufeld ? `${st.d.name} · Baustelle · gesperrt` : ort ? `${st.d.name} · ${ort.typText.split('/')[0].trim()} · ${sim.oeffnungText(ort)}` : `${st.d.name} · ${streetLabel(st.edge).replace(st.edge.strasse, '').replace(' · ', '') || 'Gasse'}`)));
  p.append(banner, el('p', { class: 'atmo' }, beschr ? T(beschr) + ' ' + atmo : atmo));
}
// Aktions-Kategorien als Symbol statt Kürzel (Testbericht 92 Nr. 9); Name als Tooltip/Vorlesetext
const KAT_ICON = { QU: '⭐', SI: '👀', FE: '📍', ZU: '🎲', NA: '🧭', FA: '🚨', JO: '💼' };
const KAT_NAME = { QU: 'Story-Mission', SI: 'Situation hier', FE: 'Ort', ZU: 'Zufall', NA: 'In der Nähe', FA: 'Fahndung', JO: 'Job' };
function hierPanel(p) {
  kopf(p);
  const { sichtbar, mehr } = G.aktionsliste();
  const ul = el('div', { class: 'aktionen', role: 'list' });
  const zeile = (a, i) => {
    const b = el('button', { class: `akt kat-${a.kat}${a.gesperrt ? ' gesperrt' : ''}`, role: 'listitem', 'data-nav': '', 'data-akt': a.id, disabled: a.gesperrt ? true : null, onclick: () => { if (!a.gesperrt && !G.istUnterwegs()) a.run(); } },
      el('span', { class: 'akt-nr', 'aria-hidden': 'true' }, i < 9 ? String(i + 1) : ''), el('span', { class: 'akt-kat', title: KAT_NAME[a.kat] || '', 'aria-label': KAT_NAME[a.kat] || '' }, KAT_ICON[a.kat] || a.kat),
      el('span', { class: 'akt-txt' }, el('b', {}, a.text), el('small', {}, a.gesperrt ? '🔒 ' + a.gesperrt : (a.sub || ''))),
      a.chance != null ? el('span', { class: 'chance ' + sim.chanceFarbe(a.chance) }, a.chance + ' %') : null,
      a.pfeil ? el('span', { class: 'pfeil' }, '›') : null);
    return b;
  };
  sichtbar.forEach((a, i) => ul.append(zeile(a, i)));
  if (mehr.length) {
    if (mehrOffen) mehr.forEach((a, i) => ul.append(zeile(a, sichtbar.length + i)));
    ul.append(el('button', { class: 'akt mehr', 'data-nav': '', onclick: () => { mehrOffen = !mehrOffen; refresh(); } }, mehrOffen ? 'Weniger' : `Mehr … (${mehr.length})`));
  }
  p.append(ul);
}
export function zeigeAutos() {
  subView = (p) => {
    const autos = G.parkendeAutos(S.pos.edge);
    p.append(el('div', { class: 'subkopf' }, el('button', { class: 'zurueck', 'data-nav': '', onclick: () => { subView = null; refresh(); } }, '‹ Zurück'), el('h3', {}, `Parkende Autos (${autos.length})`)));
    p.append(el('p', { class: 'atmo' }, `Zeugen: ${G.zeugenText(G.zeugenWert(sim.aktOrt()))} · Werkzeug: ${D.B.autos.werkzeuge[G.werkzeugStufe()].name}${sim.aktEdge().kamera ? ' · Kamera' : ''}`));
    const ul = el('div', { class: 'aktionen autos' });
    for (const c of autos) {
      const t = D.carType.get(c.typ), k = G.knackWerte(c);
      ul.append(el('button', { class: 'akt autozeile', 'data-nav': '', onclick: () => H.autoKarte(c) },
        miniAuto(c.typ, c.farbe),
        el('span', { class: 'akt-txt' }, el('b', {}, `${t.marke} ${t.name}`), el('small', {}, `${D.cars.klassenNamen[t.klasse]} · Schloss ${'★'.repeat(t.schloss)}${c.schluessel ? ' · Schlüssel?!' : ''}`)),
        k.moeglich ? el('span', { class: 'chance ' + sim.chanceFarbe(k.pOpen) }, k.pOpen + ' %') : el('span', { class: 'chance grau' }, '🔒')));
    }
    if (!autos.length) ul.append(el('p', { class: 'leer' }, 'Hier parkt gerade nichts.'));
    p.append(ul);
  };
  refresh(); fokusReset();
}
function questPanel(p) {
  p.append(el('h3', { class: 'ph' }, 'Quests'));
  const si = H.schuldInfo();
  if (si) {
    const rest = si.rest;
    p.append(el('div', { class: 'schulden' + (rest != null && rest <= 1 ? ' knapp' : '') }, el('b', {}, `Schulden Sugar Sascha: ${sim.geldText(si.betrag)}`), el('small', {}, rest == null ? '' : rest > 0 ? `noch ${rest} Tag${rest === 1 ? '' : 'e'} · du hast ${sim.geldText(sim.geldGesamt())}` : rest === 0 ? `heute fällig! · du hast ${sim.geldText(sim.geldGesamt())}` : 'Frist abgelaufen! Bolle sucht dich.')));
  }
  const list = M.questListe();
  // Zeitkritisches immer zuerst (Abnahmetest 94)
  for (const art of ['dringend', 'haupt', 'neben']) {
    const qs = list.filter(x => art === 'dringend' ? x.timer : !x.timer && (x.art === 'haupt') === (art === 'haupt'));
    if (!qs.length) continue;
    p.append(el('div', { class: 'qgruppe' + (art === 'dringend' ? ' dringend' : '') }, art === 'dringend' ? '⏱ Läuft gerade – Zeitlimit' : art === 'haupt' ? 'Hauptstory' : 'Nebenmissionen & Aufträge'));
    for (const q of qs) {
      const box = el('div', { class: 'quest' + (q.art === 'haupt' ? ' haupt' : '') }, el('b', {}, q.titel), el('small', {}, 'von ' + T(q.geber) + (q.kurz ? ' · ' + q.kurz : '')));
      box.append(el('div', { class: 'qs jetzt' }, '▶ ' + q.schritt));
      if (q.timer) { const r = q.timer.limit - q.timer.vergangen; box.append(el('div', { class: 'qs timer' + (r < 0 ? ' drueber' : r <= 5 ? ' knapp' : '') }, r >= 0 ? `⏱ Zeit: noch ${r} von ${q.timer.limit} Min` : `⏱ ${-r} Min zu spät – es gibt trotzdem einen Ausgang`)); }
      if (q.ort && q.ort !== sim.aktOrt()?.id) box.append(el('button', { class: 'btn klein', 'data-nav': '', onclick: () => oeffneKarte({ ziel: D.place.get(q.ort) }) }, 'Hinfahren'));
      else if (q.ort) box.append(el('small', { class: 'gut' }, 'Du bist da – siehe „Hier & jetzt“.'));
      p.append(box);
    }
  }
  // Neue Nebenmissionen (Angebote vor Ort, Kern: M.angeboteListe)
  const ang = M.angeboteListe ? M.angeboteListe() : [];
  if (ang.length) {
    p.append(el('div', { class: 'qgruppe' }, 'Neue Nebenmissionen – hingehen und ansprechen'));
    for (const a of ang) {
      const box = el('div', { class: 'quest angebot' }, el('b', {}, '?! ' + a.titel), el('small', {}, (a.geber ? 'von ' + a.geber + ' · ' : '') + a.kurz));
      box.append(el('div', { class: 'qs' }, `📍 ${a.ortName} · 🕒 ${a.zeitText}` + (a.jetztOffen ? '' : ' · gerade nicht da')));
      if (a.ort && a.ort !== sim.aktOrt()?.id) box.append(el('button', { class: 'btn klein', 'data-nav': '', onclick: () => oeffneKarte({ ziel: D.place.get(a.ort) }) }, 'Hinfahren'));
      else if (a.ort) box.append(el('small', { class: 'gut' }, a.jetztOffen ? 'Du bist da – siehe „Hier & jetzt“.' : 'Du bist da – komm zur angegebenen Uhrzeit wieder.'));
      p.append(box);
    }
  }
  if (!list.length && !ang.length) p.append(el('p', { class: 'hinweis' }, 'Gerade keine offenen Missionen. Neue kommen per Pssst!'));
  p.append(el('div', { class: 'qgruppe' }, 'Täglich'));
  for (const t of H.taeglich()) p.append(el('div', { class: 'qs ' + (t.erledigt ? 'ok' : '') }, (t.erledigt ? '✔ ' : '○ ') + t.text + ' · ' + sim.geldText(t.belohnung)));
  const fertig = M.erledigt().filter(m => !m.wiederholbar);
  if (fertig.length) { p.append(el('div', { class: 'qgruppe' }, `Erledigt (${fertig.length})`)); fertig.slice(-8).forEach(m => p.append(el('div', { class: 'qs ok' }, '✔ ' + (m.art === 'haupt' ? m.id + ' · ' : '') + m.titel))); }
}
function fahndungPanel(p) {
  const st = sim.sterne(), info = sim.sternInfo(st), next = sim.sternInfo(Math.min(5, st + 1));
  p.append(el('h3', { class: 'ph' }, 'Fahndung'));
  p.append(el('div', { class: 'gross-sterne', html: [1, 2, 3, 4, 5].map(i => `<i class="st ${i <= st ? 'an' : ''}">${ICON.stern}</i>`).join('') }));
  if (!st) { p.append(el('p', {}, 'Niemand sucht dich. Noch nicht.')); return; }
  const pp = sim.posXY(), drin = sim.imKreis(pp.x, pp.y), k = S.fahndung.kreis;
  const dist = k ? Math.max(0, Math.round(info.radius - Math.hypot(pp.x - k.x, pp.y - k.y))) : 0;
  p.append(el('div', { class: 'fp' }, el('span', {}, `Fahndungspunkte ${Math.round(S.fahndung.fp)}`), el('span', { class: 'sbbar' }, el('i', { style: { width: (S.fahndung.fp / D.B.fahndung.fpMax * 100) + '%', background: '#ff4b5c' } }))));
  p.append(el('p', { class: drin ? 'warnung' : 'gut' }, drin ? `Du bist IM Suchkreis (noch ${fmtDist(dist)} bis zum Rand). Raus oder verstecken!` : 'Du bist außerhalb des Suchkreises. Die Fahndung kühlt ab.'));
  p.append(el('p', {}, `Suchkreis ${fmtDist(info.radius)} · Tarnung ${Math.round(S.fahndung.tarnung * 100)} % · Sichtung hier ca. ${Math.round(sim.sichtChance({ innen: sim.aktOrt()?.tags.includes('innen') }) * 100)} %`));
  p.append(el('div', { class: 'qgruppe' }, 'Abtauchen'));
  ['Raus aus dem roten Kreis (Karte)', 'Verstecken: Motel, Garage, Bar, Sauna, Hinterhof', 'Kleidung wechseln (Tarnung +30 %)', 'Auto umlackieren bei Lack & Laune'].forEach(t => p.append(el('div', { class: 'qs' }, '• ' + t)));
  p.append(el('button', { class: 'btn', 'data-nav': '', onclick: () => oeffneKarte() }, 'Karte öffnen'));
}
function invPanel(p) {
  p.append(el('h3', { class: 'ph' }, 'Inventar'));
  const w = G.werkzeugStufe();
  p.append(el('p', {}, `Werkzeug: ${D.B.autos.werkzeuge[w].name} (W${w})`));
  p.append(figurBlock());
  invListe(p, null, true);
  p.append(el('button', { class: 'btn', 'data-nav': '', onclick: () => inventar() }, 'Alles anzeigen'));
}
function invListe(p, filter, kurz, max) {
  const alle = H.rucksack(filter); const ids = max ? alle.slice(0, max) : alle;
  const grid = el('div', { class: 'invgrid' });
  for (const { id, item: it } of ids) {
    const ic = el('span', { class: 'inv-ic t-' + it.typ }); fuelle(ic, PFAD.item(id), esc(it.name.slice(0, 2).toUpperCase()), it.name);
    grid.append(el('button', { class: 'invslot' + (H.getragen(id) ? ' getragen' : ''), 'data-nav': '', onclick: () => H.itemKarte(id) }, ic, el('small', {}, it.name), S.inventar[id] > 1 ? el('em', {}, '×' + S.inventar[id]) : null, H.getragen(id) ? el('i', { class: 'trag', title: 'Getragen', 'aria-label': 'Getragen' }, '✓') : null));
  }
  if (!ids.length) grid.append(el('p', { class: 'leer' }, 'Leer. Wie dein Kühlschrank.'));
  p.append(grid);
}
function naehePanel(p) {
  p.append(el('h3', { class: 'ph' }, 'In der Nähe'));
  const list = G.naechsteOrte(D.B.aktionsliste.naeheTabRadius).filter(x => x.ort.id !== sim.aktOrt()?.id);
  const ul = el('div', { class: 'aktionen' });
  for (const { ort, dist } of list) ul.append(el('button', { class: 'akt', 'data-nav': '', onclick: () => G.reiseZu({ edge: ort.abschnitt, t: ort.t, ort: ort.id }, 'fuss') },
    el('span', { class: 'ort-ic', style: { background: ortFarbe(ort.typ) } }, ortSymbol(ort.typ)), el('span', { class: 'akt-txt' }, el('b', {}, ort.name), el('small', {}, `${fmtDist(dist)} · zu Fuß ~${fmtDauer(Math.max(1, dist / 75))} · ${sim.oeffnungText(ort)}`)), el('span', { class: 'pfeil' }, '›')));
  if (!list.length) ul.append(el('p', { class: 'leer' }, 'Nichts Besonderes in 600 m. Nur Möwen.'));
  p.append(ul);
}
function statusPanel(p) {
  const sp = S.spieler, w = sp.werte;
  p.append(el('h3', { class: 'ph' }, 'Status'));
  const her = D.B.skills.herkunft.find(h => h.id === sp.herkunft);
  p.append(el('p', {}, `${sp.name} · ${T(her?.name || '')} · ${sim.stufeName()} · ${String(sim.gewicht()).replace(".", ",")} kg`));
  p.append(figurBlock());
  const tbl = el('div', { class: 'werte' });
  [['Gesundheit', w.gesundheit, 100], ['Stärke', w.muskel, 100], ['Fitness', w.fitness, 100], ['Ausdauer', w.ausdauer, sim.ausdauerMax()], ['Schlaf', w.schlaf, 100], ['Sättigung', w.hunger, 100]].forEach(([n, v, m]) => tbl.append(el('div', { class: 'wz' }, el('span', {}, n), el('b', {}, Math.round(v) + ' / ' + Math.round(m)))));
  tbl.append(el('div', { class: 'wz' }, el('span', {}, 'Fett (± kg)'), el("b", {}, w.fett.toFixed(1).replace(".", ","))));
  tbl.append(el('div', { class: 'wz' }, el('span', {}, 'Heute gegessen'), el('b', {}, Math.round(sp.tag.kcal) + ' kcal')));
  p.append(tbl, el('div', { class: 'qgruppe' }, 'Fähigkeiten'));
  for (const sk of D.B.skills.liste) {
    const s = sp.skills[sk.id]; const need = sim.xpFuer(s.lvl);
    p.append(el('div', { class: 'skill' }, el('span', {}, sk.name + (sk.abAkt ? ' (ab Akt ' + sk.abAkt + ')' : '')), el('b', {}, 'L' + s.lvl), el('span', { class: 'sbbar' }, el('i', { style: { width: (s.xp / need * 100) + '%', background: '#ffd23f' } }))));
  }
  p.append(el('div', { class: 'qgruppe' }, 'Ruf & Akte'));
  p.append(el('p', {}, Object.entries(M.FRAKTION).filter(([k]) => k !== 'F11' && (S.ruf[k] || 0) !== 0).map(([k, n]) => `${n} ${Math.round(S.ruf[k])}`).join(' · ') || 'Noch kennt dich keine Bande.'));
  p.append(el('p', {}, `Straßenruf ${Math.round(S.strassenruf || 0)} · Vorstrafen ${sp.vorstrafen}${S.missionen['H1-05']?.status === 'fertig' ? ' · Kommissarin Adler: ' + M.adlerText() : ''} · Benny ${S.flags.benny_loyal >= 70 ? 'treu' : S.flags.benny_loyal >= 50 ? 'okay' : 'beleidigt'}`));
  p.append(el('p', {}, `Autos geklaut ${S.statistik.autosGeklaut} · verkauft ${S.statistik.autosVerkauft} · Festnahmen ${S.statistik.festnahmen}`));
}
// Job-Ansicht (Schicht läuft: Hier & jetzt gesperrt)
function jobPanel(p) {
  const s = G.jobStatus(), job = D.B.jobs.liste[s.id];
  p.append(el('div', { class: 'jobkarte' },
    el('h2', {}, job.name), el('p', {}, `Schicht: ${fmtDauer(s.nennMin)} Spielzeit · echt noch `, el('b', { id: 'job-rest' }, fmtEcht(s.rest))),
    el('div', { class: 'sbbar gross' }, el('i', { id: 'job-bar', style: { width: s.anteil * 100 + '%', background: '#ff7a1e' } })),
    el('p', { class: 'atmo' }, H.jobText(s.id)),
    el('p', {}, `Beschleuniger: ${H.jobBeschleuniger(s)}`),
    el('p', { class: 'hinweis' }, 'Die Schicht läuft auch weiter, wenn du das Spiel schließt. Das Handy kannst du nutzen.'),
    el('div', { class: 'btnreihe' }, el('button', { class: 'btn', 'data-nav': '', onclick: () => handy() }, 'Handy'), el('button', { class: 'btn rot', 'data-nav': '', onclick: () => H.jobAbbrechenFragen() }, 'Abbrechen'))));
}
// Job-Fortschritt (Haken jobFortschritt, vom Kern-Takt jede Sekunde aufgerufen)
export function jobFortschritt(s) {
  const rest = document.getElementById('job-rest'), bar = document.getElementById('job-bar');
  if (rest) rest.textContent = fmtEcht(s.rest); if (bar) bar.style.width = (s.anteil * 100) + '%';
}

// ======================= Szene / Ergebnis =======================
let szeneCb = null;
export const szeneOffen = () => !$('#szene').hidden;
export function szene({ titel, text, bild, optionen = [], kat, leisten, blase, autoTyp }) {
  const box = $('#szene-box'); box.innerHTML = ''; box.className = 'szene-box ' + (kat ? 'k-' + kat : '');
  if (bild) { const b = el('div', { class: 'szene-bild' }); if (autoTyp) fuelle(b, PFAD.auto(autoTyp), bild, 'Auto'); else b.innerHTML = bild; box.append(b); }
  box.append(el('h2', {}, caps(titel)));
  if (leisten) box.append(el('div', { class: 'leisten' }, ...leisten.map(l => el('div', { class: 'leiste' }, el('small', {}, l.label), l.text != null ? el('b', {}, l.text) : el('span', { class: 'sbbar' }, el('i', { style: { width: (l.wert / l.max * 100) + '%', background: l.farbe } }))))));
  const ca = chipsAus(text); text = ca.text;
  const tx = el('div', { class: 'szene-text' }); String(text || '').split('\n').filter((z, i, l) => z.trim() || l.length === 1).forEach(z => tx.append(el('p', { html: esc(z).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') }))); if (blase) tx.append(/^\s*[„"‚]/.test(blase) ? el('div', { class: 'sz-blase' }, blase) : el('p', {}, blase)); // nur echte Rede als Sprechblase
  box.append(tx);
  if (ca.chips.length) box.append(el('div', { class: 'erg-chips' }, ...ca.chips.map(c => el('span', { class: 'erg-chip' + (/[−-]\s*\d|−/.test(c) && !/\+/.test(c) ? ' minus' : '') }, c))));
  const ob = el('div', { class: 'optionen' });
  optionen.forEach((o, i) => {
    const b = el('button', { class: 'opt' + (o.haupt ? ' haupt' : '') + (o.disabled ? ' aus' : ''), 'data-nav': '', 'data-nr': i < 9 ? String(i + 1) : null, disabled: o.disabled ? true : null, onclick: () => { if (!o.disabled) o.onWahl(); } },
      el('span', { class: 'opt-t' }, el('b', {}, o.text), (o.sub || (o.disabled && o.grund)) ? el('small', {}, o.disabled && o.grund ? o.grund : o.sub) : null),
      o.chance != null ? el('span', { class: 'chance ' + sim.chanceFarbe(o.chance) }, Math.round(o.chance) + ' %') : null);
    ob.append(b);
  });
  box.append(ob);
  $('#szene').hidden = false; box.scrollTop = 0; sperre(); fokusReset();
}
export function schliesseSzene() { $('#szene').hidden = true; sperre(); fokusReset(); }
// Hauptbildschirm nicht bedienbar, solange Comic oder Dialog davor liegt (Maus-Klicks auf die sichtbare linke Spalte/Kopfleiste)
export function sperre() { const g = $('#screen-game'); if (g) g.inert = !$('#comic').hidden || !$('#szene').hidden; }
// Belohnungen aus Effekten kommen als ⟦…⟧ im Text (game.js effekte) → als Chips anzeigen (Testbericht 92 Nr. 46)
export function chipsAus(text) { const chips = []; const t = String(text || '').replace(/\s*⟦([^⟧]+)⟧/g, (m, c) => { chips.push(c); return ''; }).replace(/[ \t]+\n/g, '\n').trim(); return { text: t, chips }; }
export function ergebnis(titel, text, ok, weiter) {
  szene({ titel, text, kat: ok ? 'gut' : 'schlecht', optionen: [{ text: 'Weiter', onWahl: () => { schliesseSzene(); weiter && weiter(); } }] });
}

// ======================= Toasts, Geldflug =======================
export function toast(text, art = '') {
  // Gleicher Text direkt hintereinander nur einmal (Testbericht 92 Nr. 34)
  const box0 = $('#toasts'); if (box0?.lastChild && !box0.lastChild.classList.contains('weg') && box0.lastChild.dataset.text === T(text)) return;
  const ca = chipsAus(T(text));
  const t = el('div', { class: 'toast ' + art, role: 'status', 'data-text': T(text), onclick: () => t.remove() }, ca.text, ...ca.chips.map(c => el('span', { class: 'erg-chip klein' }, c)));
  const box = $('#toasts'); box.append(t);
  while (box.children.length > 2) box.firstChild.remove();
  setTimeout(() => t.classList.add('weg'), D.B.ui.toastMs); setTimeout(() => t.remove(), D.B.ui.toastMs + 400);
}
// Geld-Änderung: EIN Abzeichen genau über der sichtbaren Geld-Anzeige (Kopfleiste bzw. Geld-Chip im Blatt-Kopf).
// Mehrere Buchungen kurz nacheinander werden zu einer Summe zusammengefasst (kein Stapeln, überdeckt nie fremden Text).
// Im Comic zeigen die Effekt-Chips das Geld – dort kein Abzeichen.
let flugSumme = 0, flugTimer = null;
function geldAnker() {
  if (!$('#comic').hidden) return null;
  if (!$('#blatt').hidden) return $('#blatt .kopf-geld');
  return $('#screen-game').hidden ? null : $('#tb-geld');
}
export function geldFlug(v) {
  v = Math.round(v || 0); if (!v) return;
  flugSumme += v; clearTimeout(flugTimer);
  // erst nach dem aktuellen UI-Wechsel platzieren (z. B. Verkauf schließt das Blatt und öffnet das Ergebnis)
  requestAnimationFrame(zeigeFlug);
}
function zeigeFlug() {
  const anker = geldAnker(); const box = $('#flug');
  if (!flugSumme) return;
  if (!anker || !anker.getClientRects().length) { flugSumme = 0; box.innerHTML = ''; return; }
  clearTimeout(flugTimer);
  const app = $('#app').getBoundingClientRect(), r = anker.getBoundingClientRect();
  Object.assign(box.style, { top: (r.top - app.top) + 'px', right: (app.right - r.right) + 'px', minWidth: r.width + 'px', height: r.height + 'px' });
  box.innerHTML = '';
  box.append(el('div', { class: 'geldflug ' + (flugSumme > 0 ? 'plus' : 'minus') }, (flugSumme > 0 ? '+' : '−') + sim.geldText(Math.abs(flugSumme))));
  flugTimer = setTimeout(() => { box.innerHTML = ''; flugSumme = 0; kopfGeld(); }, 1600);
  kopfGeld();
}
function kopfGeld() { const k = $('#blatt .kopf-geld'); if (k && S.spieler) k.textContent = sim.geldText(S.spieler.bargeld); }

// ======================= Reisen (Animation) =======================
export function animiere(punkte, ms, stopAt) { return mini.animiere(punkte, ms, stopAt); }
export function reiseStart(r) { document.body.classList.add('unterwegs'); $('#mm-info').textContent = `${(r.flitzr ? 'Flitzr-Scooter' : ({ fuss: 'zu Fuß', rad: 'Fahrrad', bus: 'Bus', auto: 'Auto' })[r.mode])} · ${fmtDauer(r.sm)} · Klick/Leertaste ⏩`; }
export function reiseEnde() { document.body.classList.remove('unterwegs'); tab = 'hier'; subView = null; mehrOffen = false; nachOben(); }
// Hier-Liste nach Comic/Reise wieder von oben zeigen (Abnahme 95 Mittel 2)
export function nachOben() { requestAnimationFrame(() => { const p = $('#panel'); if (p) p.scrollTop = 0; }); }

// ======================= Overlay (Vollbild-Blatt) =======================
function blatt(titel, inhalt, opt = {}) {
  const o = $('#blatt'); if (o._map) { o._map.destroy(); o._map = null; } o.innerHTML = '';
  const kopf = el('div', { class: 'blatt-kopf' }, el('button', { class: 'zu', 'data-nav': '', 'aria-label': 'Schließen (Esc)', title: 'Schließen (Esc)', onclick: () => schliesseBlatt() }, '×'), el('h2', {}, caps(titel)), el('span', { class: 'blatt-esc', 'aria-hidden': 'true' }, el('kbd', {}, 'Esc'), ' schließen'), el('span', { class: 'kopf-geld', title: 'Bargeld' }, S.spieler ? sim.geldText(S.spieler.bargeld) : ''));
  o.append(kopf, inhalt); o.hidden = false; o.className = 'blatt ' + (opt.klasse || '');
  fokusReset();
}
export function schliesseBlatt() { const o = $('#blatt'); if (o._map) { o._map.destroy(); o._map = null; } o.hidden = true; refresh(); fokusReset(); }
export const blattOffen = () => !$('#blatt').hidden;

// ---------- Große Karte ----------
export function oeffneKarte(opt = {}) {
  if (G.istUnterwegs()) return;
  const wrap = el('div', { class: 'karte-wrap' });
  const filter = el('div', { class: 'filter' });
  const cv = el('canvas', { class: 'grosskarte' });
  const info = el('div', { class: 'karte-info' });
  wrap.append(filter, el('div', { class: 'karte-canvas' }, cv), info);
  blatt('Karte · San Moro', wrap, { klasse: 'karte' });
  let ziel = null, unauff = false;
  const m = new MapView(cv, { big: true, scale: 1 / 4, onTap: (hit, w) => {
    if (hit?.ort) waehle({ edge: hit.ort.abschnitt, t: hit.ort.t, ort: hit.ort.id, name: hit.ort.name, x: hit.ort.x, y: hit.ort.y, o: hit.ort });
    else { const np = naechstePos(w.x, w.y, () => true); if (np && np.dist < 400) { const p = edgePoint(np.edge, np.t); waehle({ edge: np.edge, t: np.t, name: D.edge.get(np.edge).strasse, x: p.x, y: p.y }); } }
  } });
  $('#blatt')._map = m; m.follow = false;
  const me = sim.posXY(); m.cx = me.x; m.cy = me.y;
  for (const [id, n] of [['alle', 'Alle'], ['quest', 'Quest'], ['laeden', 'Essen & Läden'], ['hehler', 'Hehler & Lack'], ['garagen', 'Schlafen & Garagen'], ['jobs', 'Jobs & Training']])
    filter.append(el('button', { class: 'chipbtn' + (id === 'alle' ? ' an' : ''), 'data-nav': '', onclick: (e) => { m.filter = id; filter.querySelectorAll('.chipbtn').forEach(b => b.classList.remove('an')); e.currentTarget.classList.add('an'); ziel = null; m.target = null; m.vorschau = null; zeigeInfo(); } }, n));
  filter.append(el('button', { class: 'chipbtn', 'data-nav': '', onclick: () => { const p = sim.posXY(); m.cx = p.x; m.cy = p.y; } }, 'Ich'));
  const zeigeInfo = () => {
    info.innerHTML = '';
    if (!ziel) {
      info.append(el('p', { class: 'hinweis' }, 'Klicke auf einen Ort oder eine Straße – oder wähle hier ein Ziel. Ziehen = verschieben, Mausrad = zoomen. Goldstern = Story · weißer Stern = Nebenmission · ! = Angebot.'));
      // Zielliste (auch für Controller/Tastatur): nächste Orte passend zum Filter, Missionsziele zuerst
      const me2 = sim.posXY(), quest = new Set(G.aktiveQuestZiele());
      const orte = D.city.orte.filter(o => m.zeigeOrt(o) && o.id !== sim.aktOrt()?.id)
        .map(o => ({ o, d: Math.hypot(o.x - me2.x, o.y - me2.y) - (quest.has(o.id) ? 1e7 : 0) })).sort((a, b) => a.d - b.d).slice(0, 12);
      const ul = el('div', { class: 'zielliste' });
      for (const { o } of orte) ul.append(el('button', { class: 'akt ziel', 'data-nav': '', onclick: () => { waehle({ edge: o.abschnitt, t: o.t, ort: o.id, name: o.name, x: o.x, y: o.y, o }); m.cx = o.x; m.cy = o.y; fokusReset(); } },
        el('span', { class: 'ort-ic', style: { background: ortFarbe(o.typ) } }, ortSymbol(o.typ)), el('span', { class: 'akt-txt' }, el('b', {}, (quest.has(o.id) ? '★ ' : '') + o.name), el('small', {}, `${D.district.get(o.stadtteil).name} · Luftlinie ${fmtDist(Math.hypot(o.x - me2.x, o.y - me2.y))} · ${sim.oeffnungText(o)}`)), el('span', { class: 'pfeil' }, '›')));
      if (!orte.length) ul.append(el('p', { class: 'leer' }, 'Keine passenden Orte.'));
      info.append(ul); return;
    }
    const o = ziel.o;
    info.append(el('div', { class: 'ki-kopf' }, el('b', {}, caps(ziel.name)), o ? el('small', {}, `${D.district.get(o.stadtteil).name} · ${o.typText} · ${sim.oeffnungText(o)}`) : el('small', {}, D.district.get(D.edge.get(ziel.edge).stadtteil)?.name || '')));
    if (o?.tun) info.append(el('p', { class: 'ki-tun' }, o.tun));
    const modi = G.reiseModi(); const btns = el('div', { class: 'modi' });
    const namen = { fuss: 'Zu Fuß', rad: G.hatItem('fahrrad_z01') ? 'Fahrrad' : 'Flitzr-Scooter', bus: 'Bus', auto: 'Auto' };
    let fussZeit = null;
    for (const mo of ['fuss', 'rad', 'bus', 'auto']) {
      if (!modi.includes(mo)) { if (mo === 'auto') btns.append(el('button', { class: 'modus aus', disabled: true }, el('b', {}, 'Auto'), el('small', {}, 'kein Auto hier'))); continue; }
      const r = G.planeReise(ziel, mo, { unauffaellig: unauff });
      if (mo === 'bus' && r && fussZeit != null && r.sm >= fussZeit) { btns.append(el('button', { class: 'modus aus', disabled: true }, el('b', {}, 'Bus'), el('small', {}, 'zu Fuß schneller'))); continue; }
      if (mo === 'fuss' && r) fussZeit = r.sm;
      if (!r) { btns.append(el('button', { class: 'modus aus', disabled: true }, el('b', {}, namen[mo]), el('small', {}, mo === 'bus' ? 'Haltestelle zu weit' : '–'))); continue; }
      btns.append(el('button', { class: 'modus', 'data-nav': '', 'data-modus': mo, onclick: () => { schliesseBlatt(); G.reiseZu(ziel, mo, { unauffaellig: unauff }); }, onmouseenter: () => { m.vorschau = r.punkte; } },
        el('b', {}, mo === 'auto' && r.car ? 'Auto · ' + G.autoName(r.car).split(' ')[0] : namen[mo]), el('small', {}, fmtDauer(r.sm) + (G.reiseEchtSek ? ' (≈' + Math.round(G.reiseEchtSek(r)) + ' s)' : '') + (mo === 'bus' ? ` · ${sim.geldText(D.B.bewegung.modi.bus.preis)} · ${r.linieName}, ${r.warten} Min warten` : ` · ${fmtDist(r.meter)}`))));
      if (mo === (opt.modus || 'fuss') || (!m.vorschau)) m.vorschau = r.punkte;
    }
    // Wunsch 52: mehrere eigene Autos hier → wählen, mit welchem es losgeht
    const eigeneHier = H.eigeneFahrbereitHier();
    if (eigeneHier.length > 1 && modi.includes('auto')) btns.append(el('button', { class: 'modus', 'data-nav': '', onclick: () => { H.naechstesAutoWaehlen(); zeigeInfo(); } }, el('b', {}, 'Auto wechseln'), el('small', {}, `${eigeneHier.length} Autos hier`)));
    info.append(btns);
    if (sim.sterne() > 0) info.append(el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: unauff ? true : null, onchange: e => { unauff = e.target.checked; zeigeInfo(); } }), ' Unauffällige Route'));
  };
  const waehle = z => { ziel = z; m.target = { x: z.x, y: z.y }; m.vorschau = null; zeigeInfo(); };
  if (opt.ziel) { const o = opt.ziel; waehle({ edge: o.abschnitt, t: o.t, ort: o.id, name: o.name, x: o.x, y: o.y, o }); m.cx = (me.x + o.x) / 2; m.cy = (me.y + o.y) / 2; const dx = Math.abs(me.x - o.x) + 300, dy = Math.abs(me.y - o.y) + 300; m.scale = Math.max(1 / 16, Math.min(1 / 2, Math.min(m.w / dx, m.h / dy) * 0.85)); }
  zeigeInfo();
}

// ---------- Laden ----------
export function laden(ortId) {
  const ort = D.place.get(ortId);
  const inh = el('div', { class: 'liste' });
  const render = () => {
    inh.innerHTML = '';
    inh.append(el('p', { class: 'hinweis' }, `Geld: ${sim.geldText(S.spieler.bargeld)} bar · ${sim.geldText(S.spieler.konto)} Konto (Karte geht auch)`));
    for (const { id, item: it, leistbar } of H.ladenSortiment(ortId)) {
      inh.append(el('button', { class: 'akt', 'data-nav': '', disabled: !leistbar ? true : null, onclick: () => { if (H.kaufen(id)) render(); } }, (() => { const ic = el('span', { class: 'inv-ic t-' + it.typ }); fuelle(ic, PFAD.item(id), esc(it.name.slice(0, 2).toUpperCase()), it.name); return ic; })(), el('span', { class: 'akt-txt' }, el('b', {}, it.name), el('small', {}, T(it.text))), el('span', { class: 'preis' }, sim.geldText(it.preis))));
    }
  };
  render();
  blatt(ort.name, inh);
  H.ladenBetreten();
}
// ---------- Garage ----------
export function garage(ortId) {
  const g = D.B.garagen[ortId], ort = D.place.get(ortId);
  const inh = el('div', { class: 'liste' });
  const render = () => {
    inh.innerHTML = '';
    const gemietet = G.garageMiete(ortId);
    inh.append(el('p', {}, `${g.name}: ${g.plaetze} Platz · Miete ${sim.geldText(g.mieteWoche)}/Woche. ${gemietet ? 'Gemietet bis Tag ' + S.garagen[ortId].bisTag + '.' : 'Nicht gemietet.'}`));
    if (!gemietet) { inh.append(el('button', { class: 'btn', 'data-nav': '', disabled: sim.geldGesamt() < g.mieteWoche ? true : null, onclick: () => { if (H.garageMieten(ortId)) render(); } }, 'Für 1 Woche mieten')); return; }
    const drin = G.autosInGarage(ortId), hier = H.autosAm(ort.abschnitt);
    for (const a of drin) inh.append(el('div', { class: 'garagenauto' }, miniAuto(a.typ, a.farbe), el('span', { class: 'akt-txt' }, el('b', {}, G.autoName(a)), el('small', {}, `Hitze ${Math.round(a.hitze)} · ${a.zustand} % · ${a.kennzeichen}`)),
      el('button', { class: 'btn klein', 'data-nav': '', onclick: () => { H.rausholen(a, ortId); render(); } }, 'Rausholen')));
    if (drin.length < g.plaetze) for (const a of hier) inh.append(el('button', { class: 'akt', 'data-nav': '', onclick: () => { H.einparken(a, ortId); render(); } }, miniAuto(a.typ, a.farbe), el('span', { class: 'akt-txt' }, el('b', {}, 'Einparken: ' + G.autoName(a)), el('small', {}, `Hitze ${Math.round(a.hitze)}`))));
    if (!drin.length && !hier.length) inh.append(el('p', { class: 'leer' }, 'Leer. Bring ein Auto vor die Tür.'));
  };
  render(); blatt(ort.name, inh);
}
export function garagenUebersicht() {
  const inh = el('div', { class: 'liste' });
  if (!S.autos.length) inh.append(el('p', { class: 'leer' }, 'Du hast kein Auto. Noch nicht.'));
  for (const a of S.autos) {
    const wo = a.ort.garage ? D.place.get(a.ort.garage).name : D.edge.get(a.ort.edge).strasse;
    inh.append(el('div', { class: 'garagenauto' }, miniAuto(a.typ, a.farbe), el('span', { class: 'akt-txt' }, el('b', {}, G.autoName(a)), el('small', {}, `${wo} · Hitze ${Math.round(a.hitze)} · ${a.zustand} %${a.gps_aktiv ? ' · GPS' : ''}`)),
      a.zustand <= 0 ? el('small', { class: 'schlecht' }, 'Schrott') : el('button', { class: 'btn klein', 'data-nav': '', onclick: () => { schliesseBlatt(); const p = a.ort.garage ? D.place.get(a.ort.garage) : null; oeffneKarte({ ziel: p || { abschnitt: a.ort.edge, t: a.ort.t, id: null, name: 'Dein Auto', ...edgePoint(a.ort.edge, a.ort.t), stadtteil: D.edge.get(a.ort.edge).stadtteil, typText: 'Auto', tun: '' } }); } }, 'Hin')));
  }
  inh.append(el('p', { class: 'hinweis' }, 'Garagen: Bootsschuppen 13 (Kai) · Garagenhof Sowjetstern (Betonia).'));
  for (const gid of ['BET-08', 'KAI-05']) { const g = D.place.get(gid); if (g) inh.append(el('button', { class: 'btn klein', 'data-nav': '', onclick: () => { schliesseBlatt(); oeffneKarte({ ziel: g }); } }, 'Hinfahren: ' + g.name)); }
  blatt('Garagen & Autos', inh);
}
// ---------- Hehler ----------
export function hehler(ortId) {
  const ort = D.place.get(ortId), h = D.B.hehler[ortId];
  const inh = el('div', { class: 'liste' });
  const render = () => {
    inh.innerHTML = '';
    H.hehlerTag();
    inh.append(el('p', {}, `${h.text || ''} Heute noch ${Math.max(0, G.hehlerRest(ortId))} Autos. ${h.ueberSchlossFaktor ? `Bis Schloss ★${h.maxSchloss} voller Preis, heißere Wagen nur für den Export Ost (−60 %).` : `Nur bis Schloss ★${h.maxSchloss}.`}`));
    const hier = H.autosAm(ort.abschnitt);
    for (const a of hier) {
      const { preis, nachfrage, exportOst, gedeckelt } = G.hehlerPreis(a, ortId);
      inh.append(el('div', { class: 'garagenauto' }, miniAuto(a.typ, a.farbe), el('span', { class: 'akt-txt' }, el('b', {}, G.autoName(a)), el('small', {}, `Zustand ${a.zustand} % · Hitze ${Math.round(a.hitze)} · Nachfrage ×${String(nachfrage).replace('.', ',')}${exportOst ? (gedeckelt ? ' · Export Ost: mehr hat Dima nicht' : ' · nur Export Ost (−60 %)') : ''}`)),
        el('button', { class: 'btn klein gruen', 'data-nav': '', 'data-verkauf': a.uid, disabled: G.hehlerRest(ortId) <= 0 ? true : null, title: G.hehlerRest(ortId) <= 0 ? 'Heute nimmt der Hof nichts mehr' : null, onclick: () => {
          // Wunsch 53: teure Autos erst nach kurzer Rückfrage verkaufen
          const jetzt = () => { const r = H.autoVerkaufen(a, ortId); if (r.err) return toast(r.err, 'schlecht');
          schliesseBlatt(); ergebnis(r.titel, r.text, true, r.weiter); };
          szene({ titel: 'Wirklich verkaufen?', text: `${G.artikel(a, 'der')} ${G.autoName(a)} geht für ${sim.geldText(preis)} weg. Zurück gibt es nicht.`, optionen: [{ text: `Ja, für ${sim.geldText(preis)}`, onWahl: () => { schliesseSzene(); jetzt(); } }, { text: 'Doch nicht', onWahl: () => schliesseSzene() }] });
        } }, sim.geldText(preis))));
    }
    if (!hier.length) inh.append(el('p', { class: 'leer' }, 'Kein eigenes Auto auf dem Hof. Fahr eins her!'));
    // Tageslimit voll: sagen, was sich stattdessen lohnt (statt nur warten)
    if (G.hehlerRest(ortId) <= 0) inh.append(el('p', { class: 'hinweis' }, 'Heute ist hier Schluss. Lohnt sich stattdessen: eine Schicht bei Pizza Paolo (Geld aufs Konto, läuft auch offline), Lieferaufträge (z. B. Rostiger Anker) oder Nebenaufträge im Quest-Reiter. Das Limit gilt pro Hof – andere Hehler kaufen vielleicht noch.'));
  };
  render(); blatt(ort.name, inh);
}
// ---------- Lackiererei ----------
export function lackiererei() {
  const ort = sim.aktOrt();
  const inh = el('div', { class: 'liste' });
  const hier = H.autosAm(ort.abschnitt);
  inh.append(el('p', {}, 'Lack-Ludmila: „Silber? Silber ist keine Farbe, Silber ist Aufgeben.“'));
  for (const a of hier) {
    const preis = H.lackPreis(a);
    inh.append(el('div', { class: 'garagenauto' }, miniAuto(a.typ, a.farbe), el('span', { class: 'akt-txt' }, el('b', {}, G.autoName(a)), el('small', {}, `Hitze ${Math.round(a.hitze)} → ${H.lackHitzeNachher(a)} · ${sim.geldText(preis)} · 60 Min`))));
    const farben = el('div', { class: 'farben' });
    for (const [id, hex] of H.lackFarben(a)) farben.append(el('button', { class: 'farbe', 'data-nav': '', 'aria-label': id, title: id, style: { background: hex }, onclick: () => {
      const r = H.lackieren(a, id); if (r.err) return toast(r.err, 'schlecht');
      schliesseBlatt(); ergebnis(r.titel, r.text, true);
    } }));
    inh.append(farben);
  }
  if (!hier.length) inh.append(el('p', { class: 'leer' }, 'Kein Auto vor der Tür. Ludmila lackiert keine Fahrräder.'));
  blatt('Lack & Laune', inh);
}
// ---------- Inventar ----------
export function inventar(filter) {
  const inh = el('div', { class: 'liste' });
  const f = el('div', { class: 'filter' });
  let akt = filter || null;
  const render = () => { inh.querySelectorAll('.invgrid,.leer').forEach(x => x.remove()); invListe(inh, akt); };
  for (const [id, n] of [[null, 'Alles'], ['werkzeug', 'Werkzeug'], ['essen', 'Essen'], ['kleidung', 'Kleidung'], ['beute', 'Beute'], ['fahrzeug', 'Fahrzeug']]) f.append(el('button', { class: 'chipbtn' + (akt === id ? ' an' : ''), 'data-nav': '', onclick: e => { akt = id; f.querySelectorAll('.chipbtn').forEach(b => b.classList.remove('an')); e.currentTarget.classList.add('an'); render(); } }, n));
  inh.append(figurBlock(), f); render();
  inh.append(el('p', { class: 'hinweis' }, 'Angezogen: ' + (H.angezogen().join(', ') || 'Alltagsklamotten')));
  blatt('Rucksack', inh);
}
// ---------- Handy ----------
// Handy im GTA-Comic-Look (Martin 10.12.): Gerät mit Notch, Sperrbildschirm-Uhr, Widgets, App-Raster, Dock, Home-Leiste
const APPS = { chats: 'Pssst!', klatschr: 'Klatschr', jobs: 'Jobs', hehler: 'Hehler', bank: 'Bank', speichern: 'Speichern', wiki: 'Wiki', optionen: 'Optionen' };
const appIcon = (id, name) => { const ic = el('span', { class: 'app-ic a-' + id }); if (id === 'karte') ic.innerHTML = '<span class="app-ic-emoji">🗺️</span>'; else if (id === 'wiki') ic.innerHTML = '<span class="app-ic-emoji wiki-ic">📖</span>'; else fuelle(ic, `img/ui/app_${id}.webp`, `<span class="app-ic-emoji">${esc(name.slice(0, 1))}</span>`, name); return ic; };
const ungelesen = H.ungelesen;
export function handy(app) {
  const geraet = el('div', { class: 'handy' });
  const bg = el('div', { class: 'handy-bg' }); fuelle(bg, ['img/ui/titel.webp'], '', '');
  const screen = el('div', { class: 'handy-screen' });
  const status = el('div', { class: 'handy-status' }, el('span', {}, sim.uhrText()), el('span', { class: 'handy-notch', 'aria-hidden': 'true' }, el('i', {})), el('span', {}, 'San Moro ▮▮▮ 87 %'));
  geraet.append(bg, status, screen, el('div', { class: 'handy-home', 'aria-hidden': 'true' }));
  const appBtn = (id, name, onclick) => { const n = ungelesen(id); return el('button', { class: 'app', 'data-nav': '', 'data-app': id, 'aria-label': name + (n ? `, ${n} neu` : ''), onclick }, appIcon(id, name), n ? el('span', { class: 'app-badge' }, n > 9 ? '9+' : String(n)) : null, el('small', {}, name)); };
  const widget = (klasse, ...inhalt) => el('div', { class: 'hw ' + klasse }, ...inhalt);
  const show = (a) => {
    screen.innerHTML = ''; screen.className = 'handy-screen' + (a ? ' app-seite' : ' home');
    if (!a) {
      const nacht = sim.istNacht() && ['sonnig', 'hitze'].includes(S.wetter);
      screen.append(el('div', { class: 'hs-uhr' }, sim.uhrText()),
        el('div', { class: 'hs-datum', html: `${({ Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag' })[sim.WT[sim.wochentag()]] || sim.WT[sim.wochentag()]} · Tag ${sim.tag()} · <span class="hs-wetter">${nacht ? MOND : WETTER_ICON[S.wetter]}</span> ${nacht ? 'Klar' : D.B.wetter.namen[S.wetter]}` }));
      const ws = el('div', { class: 'hs-widgets' });
      ws.append(widget('geld', el('small', {}, 'Geld'), el('b', {}, sim.geldText(S.spieler.bargeld)), el('span', {}, 'Konto ' + sim.geldText(S.spieler.konto))));
      const st = sim.sterne();
      const job = G.jobStatus();
      if (job) ws.append(widget('job', el('small', {}, 'Schicht läuft'), el('b', {}, D.B.jobs.liste[job.id].name), el('div', { class: 'sbbar' }, el('i', { style: { width: Math.round(job.anteil * 100) + '%', background: '#ff7a1e' } })), el('span', {}, 'noch ' + fmtEcht(job.rest))));
      else if (H.schuldInfo()) { const si = H.schuldInfo(), rest = si.rest; ws.append(widget('schuld' + (rest <= 1 ? ' knapp' : ''), el('small', {}, 'Sugar Sascha'), el('b', {}, sim.geldText(si.betrag)), el('span', {}, rest > 0 ? `noch ${rest} Tag${rest === 1 ? '' : 'e'}` : rest === 0 ? 'heute fällig!' : 'überfällig'))); }
      ws.append(widget('fahndung' + (st ? ' an' : ''), el('small', {}, 'Fahndung'), el('b', { class: 'hs-sterne' }, '★★★★★'.slice(0, st) + '☆☆☆☆☆'.slice(st)), el('span', {}, st ? 'Abtauchen!' : 'Alles ruhig')));
      screen.append(ws);
      const raster = el('div', { class: 'apps' });
      for (const id of ['klatschr', 'hehler', 'bank', 'speichern']) raster.append(appBtn(id, APPS[id], () => show(id)));
      raster.append(appBtn('wiki', APPS.wiki, () => oeffneWiki())); // Spiel-Wiki als eigenes Blatt über dem Handy
      screen.append(raster);
      screen.append(el('div', { class: 'handy-dock' }, appBtn('chats', APPS.chats, () => show('chats')), appBtn('karte', 'Karte', () => { schliesseBlatt(); oeffneKarte(); }), appBtn('jobs', APPS.jobs, () => show('jobs')), appBtn('optionen', APPS.optionen, () => show('optionen'))));
    } else {
      H.markiereGelesen(a);
      const kopf = el('div', { class: 'app-kopf' }, el('button', { class: 'zurueck app-zurueck', 'data-nav': '', 'aria-label': 'Zurück zum Home-Bildschirm', onclick: () => show(null) }, '‹'), appIcon(a, APPS[a]), el('b', {}, APPS[a]));
      const inhalt = el('div', { class: 'app-inhalt' });
      screen.append(kopf, inhalt);
      const vor = H.vorText;
      if (a === 'chats') { S.chats.slice(0, 20).forEach(c => inhalt.append(el('div', { class: 'chat' }, el('div', { class: 'chat-kopf' }, el('b', {}, T(c.von)), el('small', {}, vor(c.t))), el('p', {}, T(c.text))))); if (!S.chats.length) inhalt.append(el('p', { class: 'leer' }, 'Noch keine Nachrichten. Benny meldet sich bestimmt.')); }
      if (a === 'klatschr') { S.feed.slice(0, 20).forEach((c, i) => { const h = '@' + c.von.replace(/\s/g, '').replace(/^@+/, ''); const likes = (h.length * 37 + i * 11 + (c.text || '').length * 3) % 900 + 12; inhalt.append(el('div', { class: 'post' }, el('div', { class: 'post-kopf' }, el('span', { class: 'post-av' }, h.charAt(1).toUpperCase()), el('b', {}, h), el('small', {}, vor(c.t))), el('p', {}, T(c.text)), el('div', { class: 'post-fuss' }, `♥ ${likes}  ·  💬 ${Math.round(likes / 9)}  ·  ↻ ${Math.round(likes / 23)}`))); }); if (!S.feed.length) inhalt.append(el('p', { class: 'leer' }, 'Noch nichts los auf Klatschr.')); }
      if (a === 'jobs') {
        const s = G.jobStatus();
        if (s) inhalt.append(el('div', { class: 'karte-box' }, el('small', {}, 'Läuft gerade'), el('b', {}, D.B.jobs.liste[s.id].name), el('div', { class: 'sbbar gross' }, el('i', { style: { width: s.anteil * 100 + '%', background: '#ff7a1e' } })), el('span', {}, `noch ${fmtEcht(s.rest)} (echte Zeit)`)));
        else inhalt.append(el('p', { class: 'hinweis' }, 'Keine Schicht aktiv. Schichten startest du am Arbeitsort (Pizza Paolo in Bella Marina, Terminal Möwe 9 am Kai).'));
        Object.entries(D.B.jobs.liste).forEach(([id, j]) => inhalt.append(el('div', { class: 'zeile' }, el('b', {}, j.name), el('span', {}, `Rang ${G.jobRang(id)} · ${Math.round(S.jobs.stunden[id] || 0)} Std · ${sim.geldText(j.stundenlohn)}/Std`))));
      }
      if (a === 'hehler') { inhalt.append(el('p', { class: 'hinweis' }, S.frei.hehler_bet ? 'Export-Ankauf Wolkow (Betonia), 8–22 Uhr. Preise heute für deine Autos:' : S.frei.hehler_ros ? 'Pfandhaus Hosentasche (Rostfeld) nimmt deine Autos. Export-Ankauf Wolkow kauft erst nach Babuschkas Empfehlung. Richtwerte:' : 'Noch kein Hehler kennt dich. Fiete stellt dir bald einen vor. Richtwerte:')); S.autos.forEach(x => inhalt.append(el('div', { class: 'zeile' }, el('b', {}, G.autoName(x)), el('span', {}, '~' + sim.geldText(G.hehlerPreis(x).preis))))); if (!S.autos.length) inhalt.append(el('p', { class: 'leer' }, 'Keine Autos.')); }
      if (a === 'bank') inhalt.append(el('div', { class: 'bankkarte' }, el('small', {}, 'San Moro Sparkasse · Girokonto'), el('b', {}, sim.geldText(S.spieler.konto)), el('span', {}, '•••• •••• •••• ' + String(1000 + (S.seed % 9000)).slice(-4)), el('em', {}, S.spieler.name)),
        el('div', { class: 'zeile' }, el('b', {}, 'Bargeld (schwarz)'), el('span', {}, sim.geldText(S.spieler.bargeld))), el('p', { class: 'hinweis' }, 'Aufs Konto kommt nur ehrliches Geld (Jobs). Bargeld verlierst du bei Festnahme.'));
      if (a === 'speichern') speicherApp(inhalt);
      if (a === 'optionen') optionenApp(inhalt);
    }
    fokusReset();
    if (document.body.classList.contains('gamepad') || document.body.classList.contains('tastatur')) requestAnimationFrame(() => (screen.querySelector('.app-zurueck') ? screen.querySelector('.app-inhalt [data-nav]') || screen.querySelector('.app-zurueck') : screen.querySelector('.apps .app'))?.focus());
  };
  show(app); blatt(app === 'optionen' ? 'Menü' : 'Handy', geraet, { klasse: 'handyblatt' });
}
function speicherApp(screen) {
  const ta = el('textarea', { class: 'export', rows: 4, placeholder: 'Spielstand-Code hier einfügen …' });
  screen.append(el('p', {}, 'Automatisch gespeichert nach jeder Aktion.'),
    el('button', { class: 'btn', 'data-nav': '', onclick: async () => { const code = await exportSave(); ta.value = code; const a = el('a', { href: URL.createObjectURL(new Blob([code], { type: 'text/plain' })), download: `pandora-street-kings-tag${sim.tag()}.ppsave` }); document.body.append(a); a.click(); a.remove(); toast('Spielstand exportiert.', 'gut'); } }, 'Exportieren (.ppsave)'),
    ta,
    el('button', { class: 'btn', 'data-nav': '', onclick: () => importiere() }, 'Code importieren'),
    el('label', { class: 'btn datei', 'data-nav': '', tabindex: 0, role: 'button', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.querySelector('input').click(); } } }, 'Datei importieren', el('input', { type: 'file', accept: '.ppsave,.txt,.json', onchange: async e => { const f = e.target.files[0]; if (!f) return; ta.value = await f.text(); importiere(); } })),
    el('p', { class: 'hinweis', style: { flexBasis: '100%', width: '100%' } }, 'Code einfügen und „Code importieren“ klicken – oder eine .ppsave-Datei wählen, sie wird sofort geladen.'));
  // Deutsche Fehlermeldung statt Browser-Rohtext (Testbericht 92 Nr. 30)
  async function importiere() {
    if (!ta.value.trim()) return toast('Erst einen Spielstand-Code einfügen oder eine Datei wählen.', 'schlecht');
    try { await importieren(ta.value); schliesseBlatt(); startSpielUI(); toast('Spielstand geladen.', 'gut'); }
    catch (e) { console.warn(e); toast('Import fehlgeschlagen: Das ist kein gültiger Spielstand-Code. Bitte den ganzen Code kopieren.', 'schlecht'); }
  }
}
function optionenApp(screen) {
  const w = el('div', { class: 'opts' });
  w.append(el('b', {}, 'Währung'));
  for (const c of D.B.waehrungen) w.append(el('button', { class: 'chipbtn' + (S.settings.waehrung === c.id ? ' an' : ''), 'data-nav': '', onclick: () => { H.setzeWaehrung(c.id); handy('optionen'); refresh(); } }, `${c.symbol} ${c.name}`));
  w.append(el('b', {}, 'Textgröße'));
  for (const [v, n] of H.TEXTGROESSEN) w.append(el('button', { class: 'chipbtn' + (S.settings.textgroesse === v ? ' an' : ''), 'data-nav': '', onclick: () => { H.setzeTextgroesse(v); handy('optionen'); refresh(); } }, n));
  w.append(el('b', {}, 'Ton'));
  const regler = (label, key) => { const anz = el('span', {}, `${label} ${Math.round(einst[key] * 100)} %`); return el('label', { class: 'regler' }, anz, el('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(einst[key] * 100), 'data-nav': '', 'aria-label': label, oninput: e => { einst[key] = +e.target.value / 100; anz.textContent = `${label} ${e.target.value} %`; speichereEinst(); }, onchange: () => sfx('tap') })); };
  w.append(regler('Musik', 'musik'), regler('Geräusche', 'sfx'));
  w.append(el('button', { class: 'chipbtn' + (einst.stumm ? ' an' : ''), 'data-nav': '', id: 'btn-stumm', onclick: () => { einst.stumm = !einst.stumm; speichereEinst(); handy('optionen'); } }, einst.stumm ? '🔇 Ton ist aus – klicken zum Einschalten' : '🔊 Ton ist an – klicken zum Stummschalten'));
  w.append(el('b', {}, 'Radiosender'));
  for (const sd of SENDER) w.append(el('button', { class: 'chipbtn' + (einst.sender === sd.id ? ' an' : ''), 'data-nav': '', onclick: () => { einst.sender = sd.id; speichereEinst(); H.musikUpdate(); handy('optionen'); } }, sd.name));
  w.append(el('b', {}, 'Hilfe'), el('button', { class: 'btn', 'data-nav': '', id: 'btn-wiki-menue', onclick: () => oeffneWiki() }, '📖 Wiki: Wie geht was? (F1)'));
  w.append(el('b', {}, 'Steuerung'), el('p', { class: 'hinweis' }, 'Maus: alles anklicken, Mausrad zoomt die Karte. Tastatur: Pfeile/WASD = Auswahl · Enter = OK · Esc = Zurück/Menü · 1–9 = Aktion bzw. Antwort · Q/E = Reiter · M = Karte · H = Handy · G = Garage · I = Rucksack · F1 = Wiki · Leertaste = Reise überspringen. Controller: Steuerkreuz/Stick = Auswahl · A = OK · B = Zurück · LB/RB = Reiter · X = Karte · Y = Handy · LT/RT = Zoom · R3 = Wiki.'));
  w.append(el('button', { class: 'btn', 'data-nav': '', onclick: () => { save(true); location.reload(); } }, 'Speichern & zum Titel'));
  // Eigener Dialog statt confirm(): mit Controller bedienbar, im Comic-Look
  w.append(el('button', { class: 'btn rot', 'data-nav': '', onclick: () => szene({ titel: 'Neu anfangen?', kat: 'schlecht', text: 'Der aktuelle Spielstand wird gelöscht. Das kann man nicht rückgängig machen.', optionen: [{ text: 'Ja, Spielstand löschen', onWahl: () => { deleteSave(); location.reload(); } }, { text: 'Zurück', haupt: true, onWahl: () => schliesseSzene() }] }) }, 'Neues Spiel'));
  screen.append(w);
}
export function menue() { handy('optionen'); }
// ---------- Wiki (F1 / R3 / Schnellzugriff / Menü / Handy-App) ----------
// Logik + Inhalt: ../kern/wiki.js + data/wiki.json; Darstellung: ./wiki-ansicht.js (eigenes Vollbild-Blatt #wiki)
const BUCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>';
export function wiki(thema) {
  if (S && G.istUnterwegs()) return;
  if (wikiOffen()) return schliesseWiki();
  return oeffneWiki(thema);
}
