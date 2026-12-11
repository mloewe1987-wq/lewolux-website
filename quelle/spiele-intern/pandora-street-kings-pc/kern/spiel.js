// Spielablauf ohne Darstellung: Laden, neues Spiel, Fortsetzen (inkl. Offline-Fortschritt), Import, Takt, Autosave.
// Die Variante ruft diese Funktionen aus ihrem Titel-/Erstellungsbildschirm auf (varianten/<x>/js/main.js).
import { D, loadData } from './data.js';
import { S, setState, newState, loadSaved, save, importSave, deleteSave } from './state.js';
import { V } from './ansicht.js';
import * as G from './game.js';
import * as M from './mission.js';
import * as AK from './aktivitaeten.js';
import * as H from './handlung.js';
import { initAudio } from './audio.js';

// Lädt alle Daten, startet Audio-Entsperrung, Takt (1 s) und Autosave bei Tab-Wechsel. Wirft bei Ladefehler.
export async function ladeSpiel() {
  await loadData();
  initAudio();
  M.verbinde(G);
  setInterval(() => { if (S) H.jobTick(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && S) save(true); });
  window.addEventListener('pagehide', () => S && save(true));
  // Debug/Test-Zugriff (vor Release entfernen). PSK.ui setzt die Variante auf ihr Darstellungsmodul, PSK.V ist die Schnittstelle.
  window.PSK = { get S() { return S; }, D, G, M, AK, H, V, save, ui: V };
  return D;
}

// Gespeicherter Stand dieser Variante (oder null) – für „Weiterspielen“ im Titel
export const gespeicherterStand = () => loadSaved();
export const standInfo = s => s ? { name: s.spieler.name, tag: Math.floor(s.t / 1440) + 1 } : null;

// Spielstand übernehmen und weiterspielen. Offline-Fortschritt (GDD 10.4): nur Jobs, die Weltuhr steht.
export function fortsetzen(s) {
  setState(s); M.registriereDyn();
  const jetzt = Date.now(); s.echtzeitGespeichert = Math.max(s.echtzeitGespeichert || 0, Math.min(jetzt, s.echtzeitGespeichert || jetzt));
  V.startSpielUI(); M.tick();
  const st = G.jobStatus();
  if (st?.fertig) { const r = G.jobAbschliessen(false, true); H.jobErgebnis(r); }
  save(true);
}

// Neues Spiel aus der Charakter-Erstellung: opt = { name, geschlecht 'm'|'w', koerper 1–3, herkunft, waehrung }
export function neuesSpiel(opt) {
  opt.name = String(opt.name || '').replace(/[{}<>]/g, '').replace(/\s+/g, ' ').trim() || 'Jacky';
  const s = newState(opt); s.settings.waehrung = opt.waehrung; setState(s); save(true);
  // Prolog P-01 startet direkt als Comic am Fähranleger
  V.startSpielUI(); M.tick(); save(true);
  M.spiele('P-01');
}

// Spielstand-Code (.ppsave-Inhalt) einlesen und sofort spielen. Wirft bei ungültigem Code.
export async function importieren(text) {
  const s = await importSave(text);
  setState(s); save(true);
  return s;
}
export function loeschen() { deleteSave(); }
