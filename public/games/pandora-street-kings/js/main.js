// Start: Daten laden, Titel, Charakter-Erstellung, Prolog, Offline-Fortschritt
import { D, loadData } from './data.js';
import { S, setState, newState, loadSaved, save, importSave } from './state.js';
import { el, esc, fill } from './util.js';
import * as ui from './ui.js';
import * as G from './game.js';
import { initInput, fokusReset } from './input.js';
import { avatarSVG, ICON } from './art.js';
import * as M from './mission.js';
import * as AK from './aktivitaeten.js';
import { initAudio, spieleMusik } from './audio.js';
import { fuelle, PFAD } from './assets.js';

const $ = s => document.querySelector(s);

async function boot() {
  try { await loadData(); } catch (e) { $('#screen-title').innerHTML = `<div class="fehler">Daten konnten nicht geladen werden (${esc(e.message)}). Starte das Spiel über einen Webserver, z. B. <code>python3 -m http.server</code>.</div>`; throw e; }
  await document.fonts?.ready;
  initAudio();
  M.verbinde(G, ui);
  initInput({ karte: () => S && !$('#screen-game').hidden && ui.oeffneKarte(), handy: () => S && !$('#screen-game').hidden && ui.handy(), tab: d => S && ui.naechsterTab(d), zoom: f => ui.zoomMinimap(f), schliesseBlatt: () => ui.schliesseBlatt(), inventar: () => S && ui.inventar(), zurueck: () => ui.setTab('hier') });
  titel();
  setInterval(() => { if (S) ui.jobTick(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && S) save(true); });
  window.addEventListener('pagehide', () => S && save(true));
  window.PSK = { get S() { return S; }, D, G, ui, M, AK, save }; // Debug/Test-Zugriff
}

function titel() {
  const t = $('#screen-title'); t.hidden = false; $('#screen-game').hidden = true;
  const gespeichert = loadSaved();
  t.innerHTML = ''; spieleMusik('titel_thema');
  const hg = el('div', { class: 'titel-bild' }); t.append(hg); fuelle(hg, PFAD.titel(), '', 'Titelbild');
  t.append(el('div', { class: 'titel' },
    el('div', { class: 'logo' }, el('span', { class: 'l1' }, 'PANDORA'), el('span', { class: 'l2' }, 'STREET KINGS')),
    el('div', { class: 'claim' }, 'Kein Deckel drauf. · San Moro'),
    el('div', { class: 'titel-btns' },
      gespeichert ? el('button', { class: 'btn gross', 'data-nav': '', id: 'btn-weiter', onclick: () => weiter(gespeichert) }, `Weiterspielen · ${esc(gespeichert.spieler.name)}, Tag ${Math.floor(gespeichert.t / 1440) + 1}`) : null,
      el('button', { class: 'btn gross gelb', 'data-nav': '', id: 'btn-neu', onclick: () => erstellung() }, 'Neues Spiel'),
      el('label', { class: 'btn', 'data-nav': '' }, 'Spielstand importieren', el('input', { type: 'file', accept: '.ppsave,.txt,.json', onchange: async e => { try { const s = await importSave(await e.target.files[0].text()); weiter(s); } catch (err) { const f = t.querySelector('.import-fehler') || el('p', { class: 'import-fehler warnung', role: 'alert' }); f.textContent = 'Import fehlgeschlagen: ' + err.message; t.querySelector('.titel-btns').after(f); } } }))),
    el('p', { class: 'ab18' }, 'Ab 16. Satire. Alle Figuren, Firmen und Orte sind erfunden. Straftaten nur als Spiel-Abstraktion.'),
    el('p', { class: 'version' }, 'Kapitel 1 · Version 0.2 · Lewolux Studio')));
  fokusReset();
}

function weiter(s) {
  setState(s); M.registriereDyn();
  // Offline-Fortschritt (GDD 10.4): nur Jobs, Weltuhr steht
  const jetzt = Date.now(); s.echtzeitGespeichert = Math.max(s.echtzeitGespeichert || 0, Math.min(jetzt, s.echtzeitGespeichert || jetzt));
  ui.startSpielUI(); M.tick();
  const st = G.jobStatus();
  if (st?.fertig) { const r = G.jobAbschliessen(false, true); ui.jobErgebnis(r); }
  save(true);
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
function start(opt) {
  // Name säubern: keine Platzhalter-/HTML-Zeichen, keine Doppel-Leerzeichen
  opt.name = String(opt.name || '').replace(/[{}<>]/g, '').replace(/\s+/g, ' ').trim() || 'Jacky';
  const s = newState(opt); s.settings.waehrung = opt.waehrung; setState(s); save(true);
  // Prolog P-01 startet direkt als Comic am Fähranleger (keine Extra-Panels mehr)
  ui.startSpielUI(); M.tick(); save(true);
  M.spiele('P-01');
}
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
