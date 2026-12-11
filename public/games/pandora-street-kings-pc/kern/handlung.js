// Spieler-Handlungen und Szenen-Bausteine, die früher in ui.js steckten (Logik ohne Layout).
// Alles hier ändert den Spielstand oder wählt Inhalte aus; angezeigt wird über die Schnittstelle V (ansicht.js).
// Szenen werden als Beschreibung an V.szene({ titel, text, optionen, … }) übergeben – die Variante zeichnet sie.
import { D } from './data.js';
import { S, save } from './state.js';
import { fill, clamp, fmtDauer, fmtEcht } from './util.js';
import * as sim from './sim.js';
import * as G from './game.js';
import * as M from './mission.js';
import * as AK from './aktivitaeten.js';
import { V } from './ansicht.js';
import { carSVG } from './art.js';
import * as O from './outfit.js';
import { sfx, spieleMusik, senderDatei } from './audio.js';

// Text mit vollem Platzhalter-Kontext (Name, Geschlecht, Viertel, Straße, Ort, Auto …); Reste {…} werden nie angezeigt
export const text = t => fill(t, G.platzhalterCtx()).replace(/\{[^{}]*\}/g, '…');
const T = text;

// ---------- Ort / Atmosphäre ----------
// Name des aktuellen Orts (Baufeld nach H1-12) und Kurzbeschreibung für den Ortskopf
export const ortName = ort => ort ? (S.ortZustand?.[ort.id] === 'baufeld' ? 'Baufeld Pandora Prime 1' : ort.name) : '';
export const istBaufeld = ort => !!ort && S.ortZustand?.[ort.id] === 'baufeld';
export function ortBeschreibung(st) {
  const ort = st.ort;
  if (istBaufeld(ort)) return 'Bauzaun, Bagger, Flutlicht. Ein Schild verspricht „Luxus mit Hafenblick“. Earls Rezeption ist ein Haufen Schutt.';
  return ort ? (st.offen ? (ort.bild.innen ? 'Drinnen: ' + ort.bild.innen + '.' : ort.bild.aussen + '.') : ort.bild.aussen + '.') : '';
}
// Stimmungssatz (60-events Kap. 3): 70 % Viertel × Tageszeit, 30 % Wetter (bei sonnig/bewölkt 10 %), auf der Straße 25 % Passanten-Spruch.
// Wiederholungsschutz (Review 93): Ein Satz, der an einem der letzten Standorte schon kam, wird übersprungen.
// Pro Standort/Tag/Phase bleibt die Wahl fest (kein Wechsel bei jedem Neuzeichnen).
const atmoWahl = new Map();
export function atmoSatz(st) {
  const A = D.atmo; const ph = sim.phaseId() === 'tiefnacht' ? 'nacht' : sim.phaseId();
  const ckey = st.key + '|' + sim.tag() + '|' + ph + '|' + S.wetter;
  if (atmoWahl.has(ckey)) return T(atmoWahl.get(ckey));
  const r = (k) => { let h = 0; for (const c of st.key + sim.tag() + ph + k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const zuletzt = S.atmoZuletzt || (S.atmoZuletzt = []);
  // aus Liste l ab Startindex den ersten Satz nehmen, der nicht kürzlich kam (Gedächtnis: halbe Listenlänge, max. 8)
  const frisch = (l, start) => { const n = Math.min(8, Math.floor(l.length / 2)); const rec = zuletzt.slice(-n); for (let i = 0; i < l.length; i++) { const x = l[(start + i) % l.length]; if (!rec.includes(x)) return x; } return l[start % l.length]; };
  const vl0 = A.viertel[st.d.id]?.[ph] || [''];
  // Kein Sonnenschein-Satz bei Regen, Nebel, Gewitter (Testbericht 92 Nr. 15)
  const nass = /nass|Pfütze|Regen|Nebel|neblig/i, sonne = /Sonne|sonnig|Morgennebel/i;
  const vlW = vl0.filter(x => ['sonnig', 'hitze'].includes(S.wetter) ? !nass.test(x) : ['regen', 'gewitter', 'nebel'].includes(S.wetter) ? !sonne.test(x) || (S.wetter === 'nebel' && /nebel/i.test(x)) : true);
  const vl = vlW.length ? vlW : vl0;
  const wl = A.wetter[S.wetter] || [];
  const pW = ['sonnig', 'bewoelkt'].includes(S.wetter) ? 10 : 30;
  let satz = (r('w') % 100 < pW && wl.length) ? frisch(wl, r('x')) : frisch(vl, r('v'));
  const merk = [satz];
  if (!st.ort) {
    const ps = A.passanten.filter(x => (!x.viertel.length || x.viertel.includes(st.d.id)) && (!x.phase || x.phase.includes(sim.phaseId())) && (!x.fahndung || sim.sterne() > 0)).map(x => x.text);
    if (ps.length && r('p') % 100 < 25) { const p = frisch(ps, r('q')); merk.push(p); satz += ' Passant: ' + p; }
  }
  zuletzt.push(...merk); if (zuletzt.length > 24) zuletzt.splice(0, zuletzt.length - 24);
  if (atmoWahl.size > 200) atmoWahl.clear();
  atmoWahl.set(ckey, satz);
  return T(satz);
}

// ---------- Musik ----------
// Passende Musik zur Lage: ab 2 Sternen Verfolgung, sonst gewählter Radiosender (Comic spielt eigene Musik)
export function musikUpdate() {
  if (V.comic.offen?.()) return;
  spieleMusik(sim.sterne() >= 2 ? 'verfolgung' : senderDatei(sim.istNacht()));
}

// ---------- Erste Schritte (einmalig nach P-01) ----------
// Die Variante ruft das nach jedem refresh(); der Hinweistext ist Inhalt und für alle Varianten gleich.
export function pruefeErsteSchritte(hilfeText) {
  if (!S.flags.erste_schritte && S.missionen['P-01']?.status === 'fertig' && !V.comic.offen() && !V.szeneOffen() && !G.istUnterwegs()) {
    S.flags.erste_schritte = 1;
    setTimeout(() => {
      if (V.comic.offen() || V.szeneOffen()) { S.flags.erste_schritte = 0; return; }
      V.szene({ titel: 'Erste Schritte', text: [
        '**Hier** zeigt, was du an diesem Ort tun kannst: ⭐ Story · 👀 Situation · 📍 Ort · 🎲 Zufall · 🧭 Nähe · 🚨 Fahndung.',
        '**Quests** sagt dir den nächsten Schritt. „Hinfahren“ öffnet die Karte mit Ziel.',
        'Unten die Werte: ❤ Gesundheit · 💪 Stärke · 🏃 Fitness · ⚡ Ausdauer · 😴 Schlaf · 🍔 Satt. Unter 25 blinkt es: essen oder schlafen.',
        hilfeText || 'Karte = Reisen (Controller X), Handy = Nachrichten, Hehler, Speichern (Controller Y).'].join('\n'),
        optionen: [{ text: 'Alles klar', onWahl: () => V.schliesseSzene() }] });
    }, 350);
  }
}

// ---------- Autos ----------
// Eigene Autos an einer Stelle (nicht in der Garage)
export const autosAm = edge => S.autos.filter(a => a.ort?.edge === edge && !a.ort.garage);
export const eigeneFahrbereitHier = () => S.autos.filter(a => a.ort?.edge === S.pos.edge && !a.ort.garage && a.zustand > 0);
// Nächstes eigenes Auto hier als aktives Auto wählen (Karte „Auto wechseln“)
export function naechstesAutoWaehlen() {
  const l = eigeneFahrbereitHier(); if (l.length < 2) return;
  const i = l.findIndex(a => a.uid === G.autoHier(true)?.uid); S.aktAuto = l[(i + 1) % l.length].uid;
}
// Auto-Karte (GDD 13.3): parkendes Auto ansehen, Modus/Ablenkung wählen, knacken
export function autoKarte(c, modus = 'normal', abl = 0, versuch = 1) {
  const t = D.carType.get(c.typ), A = D.B.autos;
  const k = G.knackWerte(c, modus, abl, versuch);
  const aufd = sim.skillLvl('autoknacken') >= 3;
  if (!c._gesehen) { c._gesehen = true; sim.zeitVergeht(D.B.zeitkosten.autoAnsehen); }
  const optionen = [];
  optionen.push({ text: 'Modus: ' + A.modi[modus].name + ' (wechseln)', sub: 'Leise = länger, aber weniger gesehen · Schnell = kurz, auffällig', onWahl: () => autoKarte(c, { leise: 'normal', normal: 'schnell', schnell: 'leise' }[modus], abl, versuch) });
  if (!abl) optionen.push({ text: 'Ablenken: Stein auf anderes Auto', sub: 'Gesehen −15 %, Streife wahrscheinlicher', onWahl: () => { S.fahndung.steinBis = S.t + 30; autoKarte(c, modus, A.ablenkung.stein.bemerkt, versuch); } });
  if (!abl) optionen.push({ text: 'Auf eine Lücke warten (+10 Min)', sub: 'Gesehen −10 %', onWahl: () => { sim.zeitVergeht(A.ablenkung.warten.sm); autoKarte(c, modus, A.ablenkung.warten.bemerkt, versuch); } });
  if (k.moeglich) optionen.push({ text: c.schluessel ? 'Einsteigen (Schlüssel!)' : `AUFBRECHEN · ${k.dauer} Min`, chance: k.pOpen, haupt: true, sub: `Alarm ${k.pAlarm} % · Gesehen ${k.pSeen} %`, onWahl: () => G.knacken(c, modus, abl, versuch, (v) => autoKarte(c, modus, abl, v)) });
  else optionen.push({ text: 'Aufbrechen', disabled: true, grund: k.grund });
  optionen.push({ text: 'Scheibe einschlagen (Handschuhfach)', sub: 'Laut · nicht wegfahrbar', onWahl: () => G.scheibeEinschlagen(c) });
  optionen.push({ text: 'Zurück', onWahl: () => V.schliesseSzene() });
  V.szene({ titel: `${t.marke} ${t.name}`, bild: carSVG(c.typ, c.farbe), autoTyp: c.typ,
    text: `${D.cars.klassenNamen[t.klasse]} · Schloss ${'★'.repeat(t.schloss)} · Alarm ${aufd ? ['–', 'ja', 'laut', 'Sirene'][t.alarm] : '?'} · GPS ${t.gps ? 'ja' : '–'}\nStraßenwert ~${sim.geldText(G.autoWertSchaetzung(c))} · Hehler zahlt ca. ${sim.geldText(G.hehlerPreis({ ...c, hitze: 30 }, S.frei.hehler_bet ? 'BET-09' : 'ROS-03').preis)} · Zustand ${c.zustand} % · Zeugen: ${G.zeugenText(k.Z)}\n${t.look}.`,
    optionen });
}
export function eigenesAuto(a) {
  const t = D.carType.get(a.typ);
  V.szene({ titel: G.artikel(a, 'dein') + ' ' + G.autoName(a), bild: carSVG(a.typ, a.farbe), autoTyp: a.typ, text: `Kennzeichen ${a.kennzeichen} · Zustand ${a.zustand} % · Hitze ${Math.round(a.hitze)}${a.gps_aktiv ? ' · GPS aktiv' + (a.gemeldet ? ' (gemeldet!)' : '') : ''}\nTempo ${t.tempo}/10 · Handling ${t.handling}/10 · Wert ~${sim.geldText(G.autoWertSchaetzung(a))}`,
    optionen: [{ text: 'Losfahren (Karte)', onWahl: () => { S.aktAuto = a.uid; V.schliesseSzene(); V.oeffneKarte({ modus: 'auto' }); } }, { text: 'Schließen', onWahl: () => V.schliesseSzene() }] });
}

// ---------- Items ----------
export function itemKarte(id) {
  const it = D.item[id]; const opts = [];
  const danach = () => V.nachItem?.();
  if (it.typ === 'essen') opts.push({ text: 'Essen / Trinken', onWahl: () => { G.gibItem(id, -1); const x = sim.essen(id) || ''; V.schliesseSzene(); V.toast(it.name + ' weg. ' + x); G.nachAktion(5); danach(); } });
  if (id === 'rubbellos') opts.push({ text: 'Rubbeln', onWahl: () => { V.schliesseSzene(); G.rubbellos(true); danach(); } });
  if (O.tragbar(id)) opts.push({ text: O.anziehText(id), sub: O.SLOT_NAME[it.slot] + (S.spieler.outfit?.[it.slot] && !O.getragen(id) ? ' · statt ' + D.item[S.spieler.outfit[it.slot]].name : ''), onWahl: () => { O.umschalten(id); V.schliesseSzene(); G.nachAktion(it.typ === 'kleidung' ? 3 : 1, { kein: true }); danach(); } });
  opts.push({ text: 'Schließen', onWahl: () => V.schliesseSzene() });
  V.szene({ titel: it.name, text: T(it.text || '') + (it.preis ? `\nWert ~${sim.geldText(it.preis)}` : '') + (it.illegal && !it.story && it.typ !== 'werkzeug' ? '\nIllegal – bei Festnahme weg.' : ''), optionen: opts });
}
// Items im Rucksack (optional nach Typ gefiltert): [{ id, item, anzahl }]
export const rucksack = filter => Object.keys(S.inventar).filter(id => S.inventar[id] > 0 && D.item[id] && (!filter || D.item[id].typ === filter)).map(id => ({ id, item: D.item[id], anzahl: S.inventar[id] }));
export const angezogen = () => O.angezogenNamen();
export { ebenenPfade as avatarEbenen, getragen, SLOTS, SLOT_NAME } from './outfit.js';

// ---------- Läden ----------
// Läden ohne eigenes Sortiment bekommen das Standard-Sortiment ihres Typs (Supermarkt, Kiosk, Kleidung)
export const ladenSortiment = ortId => (D.items.shops[ortId] || D.items.typShops?.[D.place.get(ortId)?.typ] || []).map(id => ({ id, item: D.item[id], leistbar: sim.geldGesamt() >= D.item[id].preis }));
export function ladenBetreten() { G.nachAktion(D.B.zeitkosten.einkaufen, { kein: true }); }
// Kauf: true bei Erfolg (Geld weg, Item da, 2 Min vergehen)
export function kaufen(id) {
  const it = D.item[id];
  if (!sim.bezahle(it.preis)) return false;
  V.geldFlug(-it.preis); G.gibItem(id, 1); V.toast(it.name + ' gekauft.'); sim.zeitVergeht(2); V.refresh();
  return true;
}

// ---------- Garage ----------
export function garageMieten(ortId) {
  const g = D.B.garagen[ortId]; if (sim.geldGesamt() < g.mieteWoche) return false;
  sim.bezahle(g.mieteWoche); V.geldFlug(-g.mieteWoche); S.garagen[ortId] = { bisTag: sim.tag() + 7 }; V.toast('Schlüssel gehört dir. Für eine Woche.'); return true;
}
export function rausholen(a, ortId) { const ort = D.place.get(ortId); a.ort = { edge: ort.abschnitt, t: ort.t }; V.toast('Rausgefahren. Steht vor der Tür.'); }
export function einparken(a, ortId) { a.ort = { garage: ortId }; V.toast('Tor zu. Hier sucht keiner. Hitze sinkt schneller.'); G.nachAktion(5, { kein: true }); }

// ---------- Hehler ----------
export function hehlerTag() { if (S.hehlerHeute.tag !== sim.tag()) S.hehlerHeute = { tag: sim.tag(), n: 0 }; }
// Verkaufen: { err } oder { titel, text } fürs Ergebnis (danach G.nachAktion(15) als „weiter“ aufrufen)
export function autoVerkaufen(a, ortId) {
  const { preis } = G.hehlerPreis(a, ortId);
  const err = G.verkaufen(a, ortId); if (err) return { err };
  const n = S.statistik.autosVerkauft % 3;
  const text = (ortId === 'BET-09' ? `Dima zählt ${sim.geldText(preis)} auf den Tisch. ` + ['„Schön. Wann kommt der nächste?“', '„Mein Cousin wäre langsamer gewesen.“', '„Export Ost dankt.“'][n]
    : ortId === 'ROS-03' ? `Harry zählt ${sim.geldText(preis)} ab. ` + ['„Freut mich. Mich freut selten was.“', '„Wo ist der Kratzer? Ach, da.“', '„Komm wieder. Oder wenn du einsam bist.“'][n]
    : `${sim.geldText(preis)} bar auf die Hand. „Komm wieder.“`) + ` ⟦💰 +${sim.geldText(preis)}⟧`;
  return { titel: 'Verkauft!', text, weiter: () => G.nachAktion(15) };
}

// ---------- Lackiererei ----------
export const lackPreis = a => { const L = D.B.autos.umlackieren; return Math.round(L.basis + L.anteil * D.carType.get(a.typ).wert); };
export const lackHitzeNachher = a => Math.max(0, Math.round(a.hitze + D.B.autos.umlackieren.hitze));
export const lackFarben = a => D.B.autos.farben.filter(([id]) => id !== a.farbe && id !== 'silber');
// Umlackieren: { err } oder { titel, text }
export function lackieren(a, farbe) {
  const err = G.umlackieren(a, farbe); if (err) return { err };
  return { titel: 'Frisch lackiert', text: `Ludmila tauft die Farbe „${farbe === 'mitternachtspflaume' ? 'Mitternachtspflaume' : 'Abendrot über Betonia'}“. Neues Kennzeichen inklusive. Hitze runter.` };
}

// ---------- Schlafen ----------
export function schlafDialog(art) {
  const P = D.B.preise, ort = sim.aktOrt();
  // Zimmer 7 im Motel Seemannsruh: Probenacht (P-01 „Kalle schickt mich“ oder bar bezahlt) – die erste Nacht kostet nichts
  const freinacht = art === 'motel' && ort?.id === 'KAI-04' && (S.flags.motel_gratis || S.flags.motel_bezahlt) && !S.flags.motel_freinacht_genutzt;
  const preis = freinacht ? 0 : art === 'motel' ? P.motel : art === 'herberge' ? P.herberge : 0;
  if (art === 'wohnung' && !(S.wohnung[ort.id] >= sim.tag())) {
    return V.szene({ titel: 'Block 17, Whg. 1312', text: `1 Zimmer, Klappsofa, Balkon mit Garagenblick. ${sim.geldText(P.wohnungWoche)} pro Woche. Sicher schlafen, Versteck bei Fahndung.`, optionen: [
      { text: `Mieten (${sim.geldText(P.wohnungWoche)})`, disabled: sim.geldGesamt() < P.wohnungWoche, grund: 'Zu wenig Geld', onWahl: () => { sim.bezahle(P.wohnungWoche); V.geldFlug(-P.wohnungWoche); S.wohnung[ort.id] = sim.tag() + 7; V.schliesseSzene(); schlafDialog('wohnung'); } },
      { text: 'Später', onWahl: () => V.schliesseSzene() }] });
  }
  const w = S.spieler.werte;
  const bisAus = clamp(60, 600, Math.round((100 - w.schlaf) / 12.5 * 60 / 30) * 30);
  const opt = d => ({ text: d === bisAus ? `Bis ausgeschlafen (${fmtDauer(d)})` : fmtDauer(d), sub: preis ? sim.geldText(preis) : freinacht ? 'Probenacht · gratis' : 'gratis', disabled: sim.geldGesamt() < preis, grund: 'Zu wenig Geld', onWahl: () => {
    if (preis) { sim.bezahle(preis); V.geldFlug(-preis); }
    if (freinacht) S.flags.motel_freinacht_genutzt = 1;
    V.schliesseSzene();
    const ev = sim.zeitVergeht(d, { schlaf: true, versteck: art === 'herberge' ? 'klein' : 'bude' });
    let t = `Du schläfst ${fmtDauer(d)}. ` + (art === 'motel' ? 'Der Panda-Fleck an der Decke wacht über dich.' : art === 'herberge' ? 'Zwölf Leute schnarchen im Kanon.' : 'Das Klappsofa klappt nur einmal zu.');
    if (art === 'herberge' && Math.random() < P.herbergeDiebstahl) { const v = Math.round(S.spieler.bargeld * 0.2); S.spieler.bargeld -= v; t += ` Morgens fehlen ${sim.geldText(v)}.`; }
    G.behandleEvents(ev); V.ergebnis(({ morgen: 'Guten Morgen, San Moro', tag: 'Ausgeschlafen', abend: 'Guten Abend, San Moro', nacht: 'Wach. Mitten in der Nacht', tiefnacht: 'Wach. Mitten in der Nacht' })[sim.phaseId()] || 'Ausgeschlafen', t, true, () => G.nachAktion(0, { kein: true }));
  } });
  V.szene({ titel: art === 'motel' ? 'Motel Seemannsruh' : art === 'herberge' ? 'Seemannsheim Kompass' : 'Whg. 1312', text: `Schlaf ${Math.round(w.schlaf)} / 100. Wie lange?`, optionen: [opt(bisAus), ...[120, 240, 480].filter(d => d !== bisAus).map(opt), { text: 'Doch nicht', onWahl: () => V.schliesseSzene() }] });
}

// ---------- Jobs ----------
export function jobStart(id) {
  const job = D.B.jobs.liste[id], J = D.B.jobs;
  let energy = false, turbo = false;
  // Erst prüfen, ob die Schicht überhaupt geht – sonst klare Meldung statt wirkungsloser Auswahl (Abnahme 97)
  const sperre = G.jobSperre(id); if (sperre) return V.ergebnis(job.name, sperre, false);
  const render = () => {
    const optionen = J.schichten.map(s => ({ text: `${fmtDauer(s.min)} Schicht`, sub: `echt ${fmtEcht(G.jobDauer(id, s.min, { energy, turbo }))} · ca. ${sim.geldText(job.stundenlohn * s.min / 60 * s.faktor * (1 + J.rangBonus * (G.jobRang(id) - 1)))}`, onWahl: () => {
      const los = () => { const err = G.jobStarten(id, s.min, { energy, turbo }); if (err) return V.toast(err, 'schlecht');
        V.schliesseSzene(); sfx(id === 'pizza' ? 'pizza' : 'tuer'); V.toast('Schicht läuft! Du kannst das Spiel auch schließen.', 'gut'); };
      // Lange Schicht mit leerem Magen/müde: erst fragen (Abnahme 95 Mittel 11)
      const w = S.spieler.werte, krit = [w.hunger < 30 && 'hungrig', w.schlaf < 30 && 'müde', w.ausdauer < 25 && 'erschöpft'].filter(Boolean);
      if (s.min >= 240 && krit.length) return V.szene({ titel: 'Lange Schicht?', kat: 'schlecht', text: `${fmtDauer(s.min)} am Stück, und du bist ${krit.join(' und ')}. Danach geht es dir richtig schlecht. Vorher essen oder schlafen?`, optionen: [{ text: 'Trotzdem los', onWahl: los }, { text: 'Erst versorgen', onWahl: () => V.schliesseSzene() }] });
      los();
    } }));
    if (id === 'pizza' && M.zustand('P-03')?.status === 'aktiv' && !S.flags.probeschicht) optionen.unshift({ text: 'Probeschicht (Tutorial)', haupt: true, sub: `15 Min Spielzeit · echt ${fmtEcht(D.B.jobs.tutorialMs)}`, onWahl: () => { const err = G.jobStarten(id, 15, { tutorial: true, turbo }); if (err) return V.toast(err, 'schlecht'); S.flags.probeschicht = 1; V.schliesseSzene(); sfx('pizza'); V.toast('Probeschicht läuft! Paolo hat die Stoppuhr schon in der Hand.', 'gut'); } });
    optionen.push({ text: `Stierblut Energy ${energy ? '✔' : ''} (×0,8)`, sub: G.hatItem('energy') ? 'Crash nach 3 Std.' : 'keins im Rucksack', disabled: !G.hatItem('energy'), onWahl: () => { energy = !energy; render(); } });
    optionen.push({ text: `Turbo-Ticket ${turbo ? '✔' : ''} (×0,5)`, sub: `${S.inventar.turbo_ticket || 0} übrig`, disabled: !G.hatItem('turbo_ticket'), onWahl: () => { turbo = !turbo; render(); } });
    optionen.push({ text: 'Doch nicht', onWahl: () => V.schliesseSzene() });
    V.szene({ titel: job.name, text: `${sim.geldText(job.stundenlohn)}/Std aufs Konto · Rang ${G.jobRang(id)} · ${Math.round(S.jobs.stunden[id] || 0)} Std Erfahrung.${id === 'pizza' ? '\nPizza-Paolo: „29 Minuten! Sonst ist die Pizza gratis und DU bist arbeitslos!“' : '\nGesine: „Hier wird geschleppt, nicht geschwätzt.“'}`, optionen });
  };
  render();
}
export function jobAbbrechenFragen() {
  V.szene({ titel: 'Schicht abbrechen?', text: 'Du bekommst nur die Hälfte vom bisherigen Lohn.', optionen: [{ text: 'Ja, abbrechen', onWahl: () => { const r = G.jobAbschliessen(true); V.schliesseSzene(); jobErgebnis(r); } }, { text: 'Weiterarbeiten', onWahl: () => V.schliesseSzene() }] });
}
// Sekundentakt (spiel.js): fertige Schicht abschließen, sonst der Variante den Fortschritt melden
export function jobTick() {
  if (!S?.jobs?.aktiv) return;
  const s = G.jobStatus();
  if (s.fertig) { const r = G.jobAbschliessen(false); jobErgebnis(r); return; }
  V.jobFortschritt?.(s);
}
export function jobErgebnis(r, titel = 'Schicht vorbei!', ohneSonder = false) {
  if (!r) return;
  if (!ohneSonder && !r.offline && r.job === 'pizza' && !r.tutorial && Math.random() < 0.2) return AK.sonderfahrt(() => jobErgebnis(r, titel, true));
  G.behandleEvents(r.ev); sfx(r.job === 'pizza' ? 'pizza' : 'kasse');
  V.szene({ titel: r.offline ? 'Während du weg warst …' : titel, kat: 'gut', text: r.zeilen.join('\n'), optionen: [{ text: 'Weiter', onWahl: () => { V.schliesseSzene(); V.refresh(); } }] });
  V.refresh();
}
export const jobText = id => id === 'pizza' ? 'Du kurvst mit der Vespetta und warmen Kartons durch San Moro. Paolo brüllt Adressen ins Handy.' : 'Container, Kräne, Kommandos. Gesine fährt den Stapler wie einen Sportwagen.';
export const jobBeschleuniger = s => [s.id === 'pizza' && G.hatItem('fahrrad_z01') ? 'Fahrrad ×0,85' : null, s.energy ? 'Energy ×0,8' : null, s.turbo ? 'Turbo ×0,5' : null, G.jobRang(s.id) > 1 ? 'Rang ' + G.jobRang(s.id) : null].filter(Boolean).join(' · ') || 'keine';

// ---------- Quests ----------
// Tagesaufträge des aktuellen Tages (neuer Tag: Häkchen weg, Abnahme 96)
export function taeglich() {
  if (S.taeglich.tag !== sim.tag()) S.taeglich = { tag: sim.tag(), erledigt: {} };
  return D.quests.taeglich.map(t => ({ ...t, erledigt: !!S.taeglich.erledigt[t.id] }));
}
// Schulden-Anzeige (H1-Frist): null oder { betrag, rest (Tage, null = keine Frist) }
export function schuldInfo() {
  if (!S.flags.frist_tag || S.missionen['H1-12']?.status === 'fertig' || S.flags.schulden_weg) return null;
  return { betrag: M.schuld(), rest: S.flags.frist_tag - sim.tag() };
}

// ---------- Handy ----------
export function ungelesen(app) { const g = S.gelesen || {}; const liste = app === 'chats' ? S.chats : app === 'klatschr' ? S.feed : null; return liste ? liste.filter(c => (c.t ?? 0) > (g[app] ?? -1)).length : 0; }
export function markiereGelesen(app) { S.gelesen = { ...(S.gelesen || {}), [app]: S.t }; }
export const vorText = t => { const d = Math.max(0, Math.round(S.t - (t ?? S.t))); return d < 1 ? 'gerade' : d < 60 ? `vor ${d} Min` : d < 1440 ? `vor ${Math.round(d / 60)} Std` : `vor ${Math.round(d / 1440)} Tg`; };

// ---------- Einstellungen (im Spielstand) ----------
export function setzeWaehrung(id) { S.settings.waehrung = id; save(); }
export function setzeTextgroesse(v) { S.settings.textgroesse = v; save(); }
export const TEXTGROESSEN = [[1, 'Normal'], [1.12, 'Groß'], [1.25, 'Sehr groß']];
