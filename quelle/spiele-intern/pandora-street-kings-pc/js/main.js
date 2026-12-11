// Desktop-Variante (PC, Querformat, Maus/Tastatur/Controller): Start, Titel, Charakter-Erstellung. Spiellogik kommt aus ../kern/ (spiel.js, handlung.js …).
// Debug-/Test-Zugang window.PSK: für Release DEBUG_ZUGANG = false setzen (dann wird window.PSK nach dem Laden entfernt).
const DEBUG_ZUGANG = false;
import { D } from '../kern/data.js';
import { S } from '../kern/state.js';
import { el, esc, fill } from '../kern/util.js';
import { setzeAnsicht } from '../kern/ansicht.js';
import { ladeSpiel, gespeicherterStand, fortsetzen, neuesSpiel, importieren } from '../kern/spiel.js';
import * as ui from './ui.js';
import * as comic from './comic.js';
import { initInput, fokusReset } from './input.js';
import { initWiki, oeffneWiki, schliesseWiki, wikiZurueck, wikiOffen } from './wiki-ansicht.js';
import { avatarSVG, ICON } from '../kern/art.js';
import { spieleMusik, sfx } from '../kern/audio.js';
import { fuelle, PFAD } from '../kern/assets.js';

const $ = s => document.querySelector(s);

// Darstellung beim Kern anmelden (Schnittstelle kern → Variante, docs/80-technik.md „Varianten-Architektur“)
setzeAnsicht({
  refresh: ui.refresh, toast: ui.toast, szene: ui.szene, schliesseSzene: ui.schliesseSzene, szeneOffen: ui.szeneOffen, ergebnis: ui.ergebnis,
  geldFlug: ui.geldFlug, ticker: ui.ticker, reiseStart: ui.reiseStart, reiseEnde: ui.reiseEnde, animiere: ui.animiere,
  oeffneKarte: ui.oeffneKarte, zeigeAutos: ui.zeigeAutos, laden: ui.laden, garage: ui.garage, hehler: ui.hehler, lackiererei: ui.lackiererei,
  inventar: ui.inventar, startSpielUI: ui.startSpielUI,
  jobFortschritt: ui.jobFortschritt,
  nachItem: () => { if (!$('#blatt').hidden && $('#blatt .filter')) ui.inventar(); },
  comic: { oeffne: comic.oeffne, zeige: comic.zeige, schliesse: comic.schliesse, offen: comic.offen, platzhalter: comic.platzhalter },
}, { maxAktionen: () => 10, kleineBilder: () => false }); // PC: 10 Aktionen sichtbar, große Ortsbilder

// Klick-Geräusche je Button-Art (kennt die CSS-Klassen dieser Variante)
function klickKlaenge() {
  document.addEventListener('click', e => {
    const b = e.target.closest('button, label.btn'); if (!b || b.disabled) return;
    if (b.dataset.sfx) return sfx(b.dataset.sfx);
    if (b.matches('.tab')) return sfx('tab');
    if (b.matches('.zu, .zurueck')) return sfx('zurueck');
    if (b.matches('.kat-QU, .qb, .app')) return sfx('oeffnen');
    if (b.matches('.tab-taste')) return;
    if (b.matches('.kat-FA')) return sfx('sireneKurz');
    if (b.matches('.modus')) return; // Reise-Start spielt eigenes Geräusch
    sfx('tap');
  }, true);
}

async function boot() {
  try { await ladeSpiel(); } catch (e) { $('#screen-title').innerHTML = `<div class="fehler">Daten konnten nicht geladen werden (${esc(e.message)}). Starte das Spiel über einen Webserver, z. B. <code>python3 -m http.server</code>.</div>`; throw e; }
  if (DEBUG_ZUGANG) window.PSK.ui = ui; // Test-Zugriff auf die Desktop-Darstellung
  else delete window.PSK;
  await document.fonts?.ready;
  klickKlaenge();
  // Hotkeys wirken nur im Spiel und nie, solange ein Comic oder Dialog offen ist (sonst öffnet sich etwas „unter“ dem Comic)
  const frei = () => S && !$('#screen-game').hidden && $('#comic').hidden && $('#szene').hidden;
  // Wiki: „Auf Karte zeigen“ nur im laufenden Spiel (schließt offenes Blatt, öffnet die große Karte mit Ziel).
  // F1/R3/Schnellzugriff öffnen bzw. schließen es – auch auf dem Titel, nie über Comic/Dialog und nicht während einer Reise.
  initWiki({ imSpiel: () => !!S && !$('#screen-game').hidden, karte: ortId => { if (!$('#blatt').hidden) ui.schliesseBlatt(); ui.oeffneKarte({ ziel: D.place.get(ortId) }); } });
  const wikiFrei = () => $('#comic').hidden && $('#szene').hidden && !document.body.classList.contains('unterwegs');
  initInput({ karte: () => frei() && ui.oeffneKarte(), handy: () => frei() && ui.handy(), garage: () => frei() && ui.garagenUebersicht(), menue: () => frei() && ui.handy('optionen'),
    wiki: () => wikiOffen() ? schliesseWiki() : wikiFrei() && oeffneWiki(), wikiZurueck: () => wikiZurueck(), wikiSchliessen: () => schliesseWiki(),
    tab: d => frei() && $('#blatt').hidden && ui.naechsterTab(d), zoom: f => ui.zoomMinimap(f), schliesseBlatt: () => ui.schliesseBlatt(), inventar: () => frei() && ui.inventar(),
    zurueck: () => ui.zurueckHaupt(), unterwegs: () => document.body.classList.contains('unterwegs'), ueberspringe: () => ui.ueberspringeReise(), modusWechsel: () => S && ui.tastenHilfe() });
  titel();
}

function titel() {
  const t = $('#screen-title'); t.hidden = false; $('#screen-game').hidden = true;
  const gespeichert = gespeicherterStand();
  t.innerHTML = ''; spieleMusik('titel_thema');
  const hg = el('div', { class: 'titel-bild' }); t.append(hg); fuelle(hg, PFAD.titel(), '', 'Titelbild');
  t.append(el('div', { class: 'titel' },
    el('div', { class: 'logo' }, el('span', { class: 'l1' }, 'PANDORA'), el('span', { class: 'l2' }, 'STREET KINGS')),
    el('div', { class: 'claim' }, 'Kein Deckel drauf. · San Moro'),
    el('div', { class: 'titel-btns' },
      gespeichert ? el('button', { class: 'btn gross', 'data-nav': '', id: 'btn-weiter', onclick: () => fortsetzen(gespeichert) }, `Weiterspielen · ${esc(gespeichert.spieler.name)}, Tag ${Math.floor(gespeichert.t / 1440) + 1}`) : null,
      el('button', { class: 'btn gross gelb', 'data-nav': '', id: 'btn-neu', onclick: () => erstellung() }, 'Neues Spiel'),
      el('button', { class: 'btn', 'data-nav': '', id: 'btn-wiki', onclick: () => oeffneWiki() }, '📖 Wiki & Hilfe'),
      el('label', { class: 'btn', 'data-nav': '', tabindex: 0, role: 'button', id: 'btn-import', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.querySelector('input').click(); } } }, 'Spielstand importieren (.ppsave)', el('input', { type: 'file', accept: '.ppsave,.txt,.json', onchange: async e => { try { const s = await importieren(await e.target.files[0].text()); fortsetzen(s); } catch (err) { const f = t.querySelector('.import-fehler') || el('p', { class: 'import-fehler warnung', role: 'alert' }); f.textContent = 'Import fehlgeschlagen: ' + err.message; t.querySelector('.titel-btns').after(f); } } }))),
    el('p', { class: 'ab18' }, 'Ab 16. Satire. Alle Figuren, Firmen und Orte sind erfunden. Straftaten nur als Spiel-Abstraktion.'),
    el('p', { class: 'titel-steuerung' }, el('span', {}, '🖱 Maus'), el('span', {}, '⌨ Tastatur: Pfeile · Enter · Esc · 1–9 · F1 Wiki'), el('span', {}, '🎮 Xbox-Controller')),
    el('p', { class: 'version' }, 'Kapitel 1 · Version 0.2 · PC-Version · Lewolux Studio')));
  fokusReset();
}

// Charakter-Erstellung (GDD 13.9), 4 Schritte
function erstellung() {
  const opt = { name: '', geschlecht: 'm', koerper: 2, haut: 1, haar: 0, herkunft: 'pizzafahrer', waehrung: 'kohle' };
  let schritt = 1;
  const t = $('#screen-title');
  const render = () => {
    t.innerHTML = '';
    const vorschau = el('div', { class: 'cc-vorschau' }); fuelle(vorschau, PFAD.avatar(opt.geschlecht, opt.koerper), avatarSVG({ geschlecht: opt.geschlecht, koerperstufe: opt.koerper, aussehen: { haut: opt.haut, haar: opt.haar }, outfit: {} }), 'Vorschau');
    const body = el('div', { class: 'cc-body' });
    const wahl = (label, werte, key, cb) => {
      const r = el('div', { class: 'cc-reihe' }, el('span', { class: 'cc-l' }, label));
      werte.forEach(([v, n, farbe]) => r.append(el('button', { class: 'chipbtn' + (opt[key] === v ? ' an' : ''), 'data-nav': '', style: farbe ? { background: farbe, width: '40px' } : null, 'aria-label': n, onclick: () => { opt[key] = v; cb?.(); render(); } }, farbe ? '' : n)));
      return r;
    };
    if (schritt === 1) {
      const inp = el('input', { type: 'text', id: 'cc-name', maxlength: 18, value: opt.name, placeholder: 'z. B. Jacky „Die Möwe“', 'data-nav': '', oninput: e => { opt.name = e.target.value; } });
      // Wunsch 55: Namensvorschläge (auch mit Controller wählbar)
      const VORSCHLAG = ['Jacky', 'Kim', 'Toni', 'Sascha', 'Robin', 'Charlie', 'Luca', 'Mika'];
      const vorschlaege = el('div', { class: 'cc-vorschlaege' }, ...VORSCHLAG.map(n => el('button', { class: 'chipbtn', 'data-nav': '', onclick: () => { opt.name = n; inp.value = n; } }, n)));
      body.append(el('label', { class: 'cc-reihe' }, el('span', { class: 'cc-l' }, 'Name'), inp), vorschlaege, wahl('Geschlecht', [['m', 'Mann'], ['w', 'Frau']], 'geschlecht'));
      body.append(el('p', { class: 'hinweis' }, 'Bestimmt, ob dich die Texte mit „er“ oder „sie“ ansprechen, und dein Aussehen.'));
    }
    if (schritt === 2) {
      // Hautton/Haare: erst wieder anbieten, wenn es Avatar-Bilder in Varianten gibt (die Bilder kennen nur Geschlecht × Körperstufe)
      body.append(wahl('Körper', [[1, 'Spargel'], [2, 'Schlank'], [3, 'Normal']], 'koerper'));
      body.append(el('p', { class: 'hinweis' }, 'Training und Essen verändern den Körper später (5 Stufen).'));
    }
    if (schritt === 3) {
      for (const h of D.B.skills.herkunft) body.append(el('button', { class: 'akt' + (opt.herkunft === h.id ? ' an' : ''), 'data-nav': '', onclick: () => { opt.herkunft = h.id; render(); } },
        el('span', { class: 'akt-txt cc-her' }, el('b', {}, fill(h.name, opt)), el('small', {}, fill(h.text, opt) + ' · +2 ' + h.skills.map(s => D.B.skills.liste.find(x => x.id === s).name).join(', +2 ')))));
    }
    if (schritt === 4) {
      body.append(wahl('Währung', D.B.waehrungen.map(w => [w.id, w.symbol + ' ' + w.name]), 'waehrung'));
      const her = D.B.skills.herkunft.find(h => h.id === opt.herkunft);
      body.append(el('p', {}, `${opt.name || 'Jacky'} · ${opt.geschlecht === 'w' ? 'Frau' : 'Mann'} · ${['', 'Spargel', 'Schlank', 'Normal'][opt.koerper]} · ${fill(her.name, opt)}`), el('p', { class: 'hinweis' }, `Start: Montag, 05:40 Uhr, Fähranleger am Kai. ${(w => w.position === 'vor' ? w.symbol + ' 50' : '50 ' + w.symbol)(D.B.waehrungen.find(x => x.id === opt.waehrung) || D.B.waehrungen[0])}, ein Rucksack, ein Plan von Benny.`));
    }
    t.append(el('div', { class: 'cc' },
      el('div', { class: 'cc-kopf' }, el('h1', {}, ['Wer bist du?', 'Aussehen', 'Herkunft', 'Los geht’s'][schritt - 1]), el('span', {}, `Schritt ${schritt}/4`)),
      el('div', { class: 'cc-main' }, vorschau, body),
      el('div', { class: 'cc-nav' },
        el('button', { class: 'btn', 'data-nav': '', onclick: () => { if (schritt > 1) { schritt--; render(); } else titel(); } }, 'Zurück'),
        el('button', { class: 'btn gelb', 'data-nav': '', id: 'cc-weiter', onclick: () => { if (schritt === 1 && !opt.name.trim()) opt.name = opt.geschlecht === 'w' ? 'Jacky' : 'Jacky'; if (schritt < 4) { schritt++; render(); } else start(opt); } }, schritt < 4 ? 'Weiter ▶' : 'Spiel starten'))));
    fokusReset();
  };
  render();
}
const start = opt => neuesSpiel(opt);
function prologBild(i) {
  const bg = ['#1b2a4a', '#67c3ff', '#2a2440'][i];
  const moewe = `<g transform="translate(250 40)"><path d="M0 20 Q20 0 40 20 Q60 0 80 20" stroke="#141018" stroke-width="5" fill="#fff"/><circle cx="40" cy="22" r="6" fill="#ffd23f" stroke="#141018" stroke-width="2"/></g>`;
  return `<svg viewBox="0 0 400 220"><rect width="400" height="220" fill="${bg}"/><rect y="170" width="400" height="50" fill="#1e5d86"/><path d="M0 175 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#9fd7ff" stroke-width="4" fill="none"/>
  <path d="M40 170 L40 60 L120 60 L120 50 L160 50 L160 170 Z" fill="#555" stroke="#141018" stroke-width="5"/><path d="M220 170 L220 90 L330 90 L330 170 Z" fill="#b5693a" stroke="#141018" stroke-width="5"/>
  ${i === 1 ? moewe : ''}${i === 2 ? '<rect x="150" y="40" width="100" height="160" rx="12" fill="#222" stroke="#141018" stroke-width="5"/><rect x="160" y="55" width="80" height="120" fill="#36c0ff"/><text x="200" y="120" text-anchor="middle" font-family="Bangers,Impact" font-size="22" fill="#141018">Pssst!</text>' : ''}
  ${i === 0 ? '<rect x="160" y="110" width="140" height="60" rx="10" fill="#ffcc00" stroke="#141018" stroke-width="5"/><text x="230" y="148" text-anchor="middle" font-family="Bangers,Impact" font-size="26" fill="#141018">LINIE 13</text>' : ''}
  <rect width="400" height="220" fill="none" stroke="#141018" stroke-width="10"/></svg>`;
}

boot();
