// Spiellogik: Hier & jetzt, Aktionen, Autos, Fahndung/Verfolgung, Reisen, Jobs, Quests
import { D, edgePoint, other, streetLabel } from './data.js';
import { S, roll, rand, save } from './state.js';
import { clamp, fill, rngFrom, rint, rpick, rweighted, fmtDist, fmtDauer } from './util.js';
import * as sim from './sim.js';
import { route, busFahrt, luft, erlaubt, naechstePos } from './graph.js';
import { carSVG } from './art.js';
// Darstellung kommt über die Schnittstelle (ansicht.js); Alias „ui“, weil „V“ hier lokal belegt ist (Verfolgung, Vorstrafen)
import { V as ui, LAYOUT } from './ansicht.js';
import * as H from './handlung.js';
import * as M from './mission.js';
import * as AK from './aktivitaeten.js';
import { sfx } from './audio.js';
import * as O from './outfit.js';

const B = () => D.B;
const T = txt => fill(txt, platzhalterCtx());
export function platzhalterCtx() {
  const d = S && D.district.get(sim.aktOrt()?.stadtteil || sim.aktEdge()?.stadtteil);
  const auto = S?.autos.find(a => a.ort?.edge === S.pos.edge && !a.ort?.garage);
  const bandeNamen = { F01: 'der Famiglia', F02: 'des Roten Lotus', F03: 'der Matrjoschkas', F04: 'der Calaveras', F05: 'der Hafenratten', F06: 'der Rauchzeichen', F07: 'der Rostigen Ritter', F08: 'des Konsortiums', F09: 'der Neonhaie', F10: 'von Kleeblatt 44' };
  return { name: S?.spieler.name, geschlecht: S?.spieler.geschlecht, viertel: d?.name || 'San Moro', strasse: sim.aktEdge()?.strasse || '', ort: sim.aktOrt()?.name || sim.aktEdge()?.strasse || '', bande: bandeNamen[d?.bande] || 'der Gang', auto: auto ? autoName(auto) : 'Auto', auto_tipp: 'Ladanov 2107', npc: 'Opa Kalle', farbe: 'Silber', werkzeug: D.B.autos.werkzeuge[werkzeugStufe()]?.name || 'Ellenbogen', geld: (D.B.waehrungen.find(x => x.id === S?.settings?.waehrung) || D.B.waehrungen[0]).name, waehrung: D.B.waehrungen.find(x => x.id === S?.settings?.waehrung) || D.B.waehrungen[0], bande_feind: 'Die Konkurrenz', ziel: sim.aktOrt()?.name || 'Ein Laden', look_detail: 'Wackeldackel', innen_detail: 'Duftbaum' };
}
export const txt = T;

// ======================= Standort =======================
export function standort() {
  const ort = sim.aktOrt(), edge = sim.aktEdge(), d = sim.aktStadtteil();
  return { ort, edge, d, offen: ort ? sim.istOffen(ort) : true, key: ort ? ort.id : edge.id };
}
export function zeugenWert(ort) {
  const d = sim.aktStadtteil(); let z = d.werte.zeugen;
  if (d.id === 'SPI' && sim.istNacht()) z = 4; if (d.id === 'NEO' && sim.istNacht()) z = 10;
  return clamp(0, 10, z * sim.phase().zeugen * sim.wetterFx().zeugen * (ort?.lebendigkeit || 1));
}
export const zeugenText = z => z < 1.5 ? 'kaum' : z < 3.5 ? 'wenige' : z < 6 ? 'einige' : 'viele';

// ======================= Anwesende =======================
const KLASSEN = ['schrott', 'alltag', 'familie', 'nutz', 'sport'];
export function parkendeAutos(edgeId) {
  const e = D.edge.get(edgeId); if (!e.parkplaetze) return [];
  const ph = sim.phase(), tg = sim.tag();
  const rng = rngFrom(S.seed, 'park', edgeId, tg, ph.id);
  const bel = ph.park[e.parkart] ?? 0.5, st = B().anwesende.parkStreuung;
  const n = Math.round(e.parkplaetze * bel * (st[0] + (st[1] - st[0]) * rng()));
  const vert = B().autos.klassenVerteilung[e.stadtteil] || B().autos.klassenVerteilung.sonst;
  const out = [];
  for (let i = 0; i < n; i++) {
    const kl = rweighted(rng, KLASSEN.map(k => ({ k, gewicht: (vert[k] || 0) * (k === 'sport' && sim.istNacht() ? 1.5 : 1) }))).k;
    let pool = D.cars.typen.filter(t => t.klasse === kl && t.vorkommen.includes(e.stadtteil));
    if (!pool.length) pool = D.cars.typen.filter(t => t.klasse === kl);
    out.push(makeSpawn(rng, rpick(rng, pool), `p:${edgeId}:${tg}:${ph.id}:${i}`, e));
  }
  for (const tp of S.tipps.filter(x => x.edge === edgeId && S.t < x.bisT)) out.push(makeSpawn(rngFrom(S.seed, tp.uid), D.carType.get(tp.typ), tp.uid, e));
  return out.filter(c => { const g = S.geklaut[c.uid]; return !g || (g.sperreBis && S.t >= g.sperreBis); });
}
function makeSpawn(rng, typ, uid, e) {
  const z = B().autos.zustand[typ.klasse];
  const sk = B().autos.schluesselChance[e.stadtteil] ?? B().autos.schluesselChance.sonst;
  return { uid, typ: typ.id, farbe: rpick(rng, typ.farben), zustand: rint(rng, z[0], z[1]), schluessel: rng() < sk && ['schrott', 'alltag'].includes(typ.klasse), edge: e.id, t: +(0.15 + 0.7 * rng()).toFixed(2) };
}
export function personenHier() {
  const { ort, d } = standort(); const list = D.texts.personen[d.id]; if (!list) return [];
  const rng = rngFrom(S.seed, 'pers', standort().key, sim.tag(), sim.phaseId());
  const n = Math.min(B().anwesende.personenMax, Math.floor(rng() * 3 * (ort?.lebendigkeit || 1) * sim.phase().zeugen));
  const pool = list.filter(p => p.phasen.includes(sim.phaseId())); const out = [];
  for (let i = 0; i < n && pool.length; i++) { const p = rweighted(rng, pool); if (!out.includes(p)) out.push(p); }
  return out;
}
export function streifeHier() {
  const d = sim.aktStadtteil(); const p = d.werte.polizei * B().anwesende.polizeiProPunkt * sim.phase().polizei + (S.fahndung.steinBis > S.t ? 0.1 : 0);
  if (sim.aktOrt()?.typ === 'polizei') return true;
  return rngFrom(S.seed, 'streife', standort().key, sim.tag(), sim.phaseId())() < p;
}

// ======================= Werkzeug =======================
export function werkzeugStufe() { let w = 0; for (const [id, n] of Object.entries(S.inventar)) if (n > 0 && D.item[id]?.typ === 'werkzeug') w = Math.max(w, D.item[id].stufe); return w; }
export const hatItem = id => (S.inventar[id] || 0) > 0;
export function gibItem(id, n = 1) { S.inventar[id] = Math.max(0, (S.inventar[id] || 0) + n); if (!S.inventar[id]) { delete S.inventar[id]; O.aufraeumen(); } }

// ======================= Hier & jetzt =======================
export function aktionsliste() {
  const st = standort(), K = [], prio = B().aktionsliste.prio;
  const add = (a) => { a.score = prio[a.kat] + (a.gewicht || 0) + kontextBonus(a); K.push(a); };
  // Fahndung
  if (sim.sterne() > 0) fahndungsAktionen(st).forEach(add);
  // Quest
  M.questAktionen(st).forEach(add);
  // Zufall
  const ev = zufallsEreignis(st); if (ev) add(ev);
  // Situation: Autos, Personen, Streife
  const autos = parkendeAutos(st.edge.id);
  if (autos.length) add({ id: 'autos', kat: 'SI', text: `Parkende Autos (${autos.length})`, sub: 'Zeugen: ' + zeugenText(zeugenWert(st.ort)) + (st.edge.kamera ? ' · Kamera!' : ''), gewicht: 20, pfeil: true, run: () => ui.zeigeAutos() });
  const eigene = S.autos.filter(a => a.ort?.edge === st.edge.id && !a.ort.garage);
  for (const a of eigene) add({ id: 'eigen_' + a.uid, kat: 'SI', text: artikel(a, 'dein') + ' ' + autoName(a), sub: 'Hitze ' + Math.round(a.hitze) + ' · ' + a.zustand + ' %', gewicht: 25, pfeil: true, run: () => H.eigenesAuto(a) });
  for (const p of personenHier()) add({ id: 'p_' + p.id, kat: 'SI', text: p.name, sub: 'quatschen · Reden', gewicht: 8, run: () => quatschen(p) });
  if (streifeHier() && sim.sterne() === 0 && st.ort?.typ !== 'polizei') add({ id: 'streife', kat: 'SI', text: 'Streife an der Ecke', sub: 'Vorsicht · Autoklau riskanter', gewicht: 4, run: () => { ui.toast('Zwei Beamte essen Currywurst und gucken gelangweilt. Noch.'); nachAktion(2); } });
  // Gesperrter Hehler: Hinweis statt stiller Lücke (Testbericht 92 Nr. 8)
  if (st.ort?.id === 'BET-09' && !S.frei.hehler_bet) add({ id: 'hehler_gesperrt', kat: 'FE', text: 'Auto verkaufen', sub: 'noch gesperrt', gewicht: -20, gesperrt: 'Dima kauft erst nach Babuschkas Empfehlung. Bis dahin: Pfandhaus in Rostfeld.' });
  // Feste Aktionen
  let gesperrtGezeigt = false;
  for (const a of D.actions.aktionen) {
    if (!passtAktion(a, st)) continue;
    if (a.gesperrt) { if (!gesperrtGezeigt) { gesperrtGezeigt = true; add({ id: a.id, kat: 'FE', text: a.text, sub: a.sub, gewicht: -30, gesperrt: a.gesperrt }); } continue; }
    const bed = a.bed || {};
    if (bed.geldMin && sim.geldGesamt() < bed.geldMin) { add({ id: a.id, kat: 'FE', text: a.text, sub: a.sub, gewicht: -35, gesperrt: 'Zu wenig Geld' }); continue; }
    const jobId = a.handler?.startsWith('job:') ? a.handler.slice(4) : null; const jl = jobId && D.B.jobs.liste[jobId];
    const item = { id: a.id, kat: 'FE', text: a.text, sub: jl ? `Schicht · ${sim.geldText(jl.stundenlohn)}/Std aufs Konto` : mitWaehrung(a.sub), gewicht: a.gewicht, risiko: !!a.risiko, essen: !!a.kaufEssen, run: () => fuehreAus(a) };
    if (a.check) item.chance = sim.checkChance(a.check.skill, a.check.d);
    add(item);
  }
  // Nähe
  const nah = naechsteOrte(B().aktionsliste.naeheRadius).filter(x => x.ort.id !== st.ort?.id && sim.istOffen(x.ort))[0];
  if (nah) add({ id: 'nah', kat: 'NA', text: nah.ort.name, sub: fmtDist(nah.dist) + ' · zu Fuß ' + fmtDauer(Math.max(1, nah.dist / 83)), gewicht: 0, pfeil: true, run: () => reiseZu({ edge: nah.ort.abschnitt, t: nah.ort.t, ort: nah.ort.id }, 'fuss') });
  // Ort verlassen / betreten
  if (st.ort) add({ id: 'raus', kat: 'FE', text: 'Raus auf die Straße', sub: streetLabel(st.edge), gewicht: -25, run: () => { S.pos.ort = null; nachAktion(1, { kein: true }); } });
  else for (const oid of st.edge.orte) { const o = D.place.get(oid); add({ id: 'rein_' + oid, kat: 'FE', text: 'Rein: ' + o.name, sub: sim.oeffnungText(o), gewicht: 22, run: () => { S.pos.t = o.t; S.pos.ort = o.id; betreten(); } }); }
  return auswaehlen(K);
}
function auswaehlen(K) {
  const L = B().aktionsliste, lim = { ...L.limits }; if (sim.istNacht()) lim.ZU = L.limits.ZUnacht;
  const ord = { FA: 0, QU: 1, ZU: 2, SI: 3, FE: 4, NA: 5 };
  const rng = rngFrom(S.seed, 'liste', standort().key, sim.tag(), sim.phaseId());
  K.forEach(k => k.score += rng() * 5);
  const sorted = [...K].sort((a, b) => b.score - a.score);
  const max = LAYOUT.maxAktionen ? LAYOUT.maxAktionen() : (window.innerWidth >= L.pcAbBreite ? L.maxPC : L.maxHandy);
  const used = {}, sichtbar = [], mehr = [];
  for (const k of sorted) {
    const l = lim[k.kat] ?? 4; used[k.kat] = used[k.kat] || 0;
    if (sichtbar.length < max && (used[k.kat] < l || k.kat === 'SI' && k.id.startsWith('eigen_'))) { sichtbar.push(k); used[k.kat]++; } else mehr.push(k);
  }
  const s = (a, b) => ord[a.kat] - ord[b.kat] || b.score - a.score;
  return { sichtbar: sichtbar.sort(s), mehr: mehr.sort(s) };
}
function kontextBonus(a) {
  const w = S.spieler.werte; let b = 0;
  if (a.essen && w.hunger < 25) b += B().aktionsliste.kritischBonus;
  if ((a.id.includes('schlafen') || a.id === 'cafe_pastel') && w.schlaf < 25) b += B().aktionsliste.kritischBonus;
  if (a.id === 'krankenhaus_beh' && w.gesundheit < 30) b += B().aktionsliste.kritischBonus;
  const last = S.letzteAktionen[a.id]; if (last != null && S.t - last < 30) b += B().aktionsliste.wiederholMalus;
  return b;
}
// Preis am Anfang eines Untertitels mit Währung zeigen („4 · Satt +28“ → „4 ₭ · Satt +28“)
export const mitWaehrung = t => t ? String(t).replace(/(^|· |Einsatz )(\d+)(?= ·|$)/g, (m, v, n) => v + sim.geldText(+n)) : t;
function passtAktion(a, st) {
  const bed = a.bed || {};
  if (a.geschlossen) { if (!st.ort || st.offen) return false; }
  else if (a.ueberall) { if (!Object.keys(S.inventar).some(id => D.item[id]?.typ === 'essen')) return false; }
  else if (a.strasse) { if (st.ort) return false; if (a.segTags && !a.segTags.every(t => st.edge.tags.includes(t))) return false; if (a.segTagsNicht && a.segTagsNicht.some(t => st.edge.tags.includes(t))) return false; }
  else if (a.orte) { if (!st.ort || !a.orte.includes(st.ort.id)) return false; }
  else if (a.ortTypen) { if (!st.ort || !a.ortTypen.includes(st.ort.typ)) return false; }
  else return false;
  if (a.frei && !S.frei[a.frei]) return false;
  if (a.orteNicht && st.ort && a.orteNicht.includes(st.ort.id)) return false;
  if (bed.freiNicht && S.frei[bed.freiNicht]) return false;
  if (bed.erledigt && !bed.erledigt.every(id => S.missionen[id]?.status === 'fertig')) return false;
  if (st.ort && S.ortZustand?.[st.ort.id] === 'baufeld') return false;
  if (bed.offen && !st.offen) return false;
  if (bed.phase && !bed.phase.includes(sim.phaseId())) return false;
  if (bed.fahndungMax != null && sim.sterne() > bed.fahndungMax) return false;
  if (a.handler === 'hinterhof_parken' && !S.autos.some(x => x.ort?.edge === st.edge.id && !x.ort.garage)) return false;
  return true;
}
export function naechsteOrte(radius) {
  const me = sim.posXY();
  return D.city.orte.map(o => ({ ort: o, dist: Math.hypot(o.x - me.x, o.y - me.y) })).filter(x => x.dist <= radius).sort((a, b) => a.dist - b.dist);
}

// ======================= Zufallsereignisse (docs/60-events.md, importiert) =======================
const ORTTYP_MAP = { laden: ['supermarkt', 'kiosk', 'kleidung', 'hehler', 'autohaendler', 'friseur'], imbiss: ['imbiss', 'restaurant', 'cafe', 'pizzeria'], bar: ['bar', 'spielhalle'], club: ['bar'], park: ['park', 'sehenswuerdigkeit', 'markt'], hafen: [], strand: [], haltestelle: [], taxistand: [], parkplatz: [], strasse: [], gasse: [], hinterhof: [], auto: [] };
function ortTypPasst(t, st) {
  const e = st.edge, o = st.ort;
  switch (t) {
    case 'strasse': return !o && e.typ !== 'gasse';
    case 'gasse': return !o && e.typ === 'gasse';
    case 'hinterhof': return !o && e.tags.includes('hinterhof');
    case 'hafen': return e.tags.includes('hafen') || o?.stadtteil === 'KAI' && ['arbeit', 'faehre'].includes(o.typ);
    case 'strand': return e.tags.includes('strand') || e.stadtteil === 'NOV';
    case 'haltestelle': return !o && e.tags.some(x => x.startsWith('bushalt'));
    case 'taxistand': return !o && e.typ === 'hauptstrasse';
    case 'parkplatz': return !o && e.parkplaetze > 0;
    case 'auto': return S.autos.some(a => a.ort?.edge === e.id && !a.ort.garage);
    default: return !!o && (ORTTYP_MAP[t] || [t]).includes(o.typ);
  }
}
export function evPasst(ev, st, ignoriereCD = false) {
  const b = ev.bed || {};
  if (b.aktMin != null && M.akt() < b.aktMin) return false;
  if (b.aktMax != null && M.akt() > b.aktMax) return false;
  if (b.stadtteil && !b.stadtteil.includes(st.d.id)) return false;
  if (b.phase && b.phase.length && !b.phase.includes(sim.phaseId())) return false;
  if (b.wetter && !b.wetter.includes(S.wetter)) return false;
  if (b.wetterNicht && b.wetterNicht.includes(S.wetter)) return false;
  if (b.fahndung && (sim.sterne() < b.fahndung[0] || sim.sterne() > b.fahndung[1])) return false;
  if (b.orte || b.ortTypen) { const okOrt = (b.orte && st.ort && b.orte.includes(st.ort.id)) || (b.ortTypen && b.ortTypen.some(t => ortTypPasst(t, st))); if (!okOrt) return false; }
  if (b.tags && !b.tags.every(t => st.edge.tags.includes(t))) return false;
  if (b.ruf) for (const [f, op, w] of b.ruf) { const v = f === 'sr' ? (S.strassenruf || 0) : (S.ruf[f] || 0); if (!({ '<': v < w, '<=': v <= w, '>': v > w, '>=': v >= w })[op]) return false; }
  if (b.erledigt && !b.erledigt.every(id => S.missionen[id]?.status === 'fertig')) return false;
  if (b.items && !b.items.every(id => hatItem(id))) return false;
  if (b.flags && !b.flags.every(f => S.flags[f])) return false;
  if (b.flagsNicht && b.flagsNicht.some(f => S.flags[f])) return false;
  if (ev.max && (S.ereignisse.anzahl[ev.id] || 0) >= ev.max) return false;
  if (!ignoriereCD) { const cd = S.ereignisse.cooldown[ev.id]; if (cd != null && sim.tag() < cd) return false; }
  // Running Gags (Regie 8.4): höchstens 1 Ereignis je Gag pro Spieltag (z. B. Möwen)
  const gag = runningGag(ev); if (gag && S.ereignisse.gagTag?.[gag] === sim.tag()) return false;
  return true;
}
const GAGS = { moewe: /Möwe/ };
export function runningGag(ev) { const t = (ev.titel || '') + ' ' + (ev.bloecke?.[0] || ''); for (const [k, re] of Object.entries(GAGS)) if (re.test(t)) return k; return null; }
// Start-Klang je Ereignis: eigener sfx aus den Daten, sonst Sirene nur bei Polizei, Möwe bei Möwen, sonst neutral
function startKlang(ev) {
  if (ev.sfx) return ev.sfx;
  const t = (ev.titel || '') + ' ' + (ev.bloecke || []).join(' ');
  if (/Möwe/.test(ev.titel || '')) return 'moewe';
  if (ev.typ !== 'gefahr') return 'ping';
  if (/Polizei|Streife|Blaulicht|Sirene|Kontrolle|Revier|Zoll/.test(t)) return 'sireneKurz';
  if (/Möwe/.test(t)) return 'moewe';
  return 'fehler';
}
function zufallsEreignis(st) {
  const key = st.key + '|' + sim.tag() + '|' + sim.phaseId();
  if (S.ereignisse.erledigt[key]) return null;
  const rng = rngFrom(S.seed, 'ev', key);
  const p = B().ereignis.pBetreten * (st.ort?.lebendigkeit || 1) * (sim.istNacht() ? B().ereignis.nachtFaktor : 1) * sim.wetterFx().fuss;
  if (rng() > p * 1.6) return null; // 1,6 = Betreten + Verweilen zusammengefasst
  const pool = D.events.ereignisse.filter(e => evPasst(e, st)).map(e => ({ ...e, gewicht: (e.legendaer ? 0.6 : e.gewicht) * (e.bed?.nebelDoppelt && S.wetter === 'nebel' ? 2 : 1) * [1, 0.35, 0.15, 0.08][Math.min(3, S.ereignisse.anzahl[e.id] || 0)] }));
  const ev = rweighted(rng, pool); if (!ev) return null;
  return { id: 'ev_' + ev.id, kat: 'ZU', text: T(ev.titel), sub: T(ev.bloecke[0]).slice(0, 60) + '…', gewicht: ev.gewicht, run: () => ereignisSzene(D.event.get(ev.id), key) };
}
export function checkChanceEv(c) {
  if (c.skill) return sim.checkChance(c.skill, c.d + Math.max(0, M.akt() - 1));
  if (c.wert) return M.chanceFuer({ wert: c.wert, ziel: c.ziel });
  if (c.glueck) return c.glueck;
  return 50;
}
// Gegnername aus dem Ereignis (Abnahme 97): „Matrose“, „Kassenwart“ … statt „Gegner“
function kampfName(ev) { const t = (ev.titel || '') + ' ' + (ev.bloecke || []).join(' '); for (const [re, n] of [[/Matrose/, 'Der Matrose'], [/Kassenwart|großen Bruder/, 'Der große Bruder'], [/Taschenlampe|Schatten/, 'Der Schatten'], [/Bügeleisen/, 'Wäscherei-Mann'], [/Koffer/, 'Der Kofferträger'], [/Biker|Ritter/, 'Ein Rostiger Ritter']]) if (re.test(t)) return n; return 'Raufbold'; }
export function ereignisSzene(ev, key, weiter) {
  sfx(startKlang(ev));
  { const gag = runningGag(ev); if (gag) { S.ereignisse.gagTag = { ...(S.ereignisse.gagTag || {}), [gag]: sim.tag() }; } }
  const bl = ev.bloecke.map(T);
  const opts = ev.optionen.filter(o => (!o.fahndungMin || sim.sterne() >= o.fahndungMin) && (!o.autoHier || S.autos.some(a => a.ort?.edge === S.pos.edge)));
  ui.szene({
    titel: T(ev.titel), text: bl[0], blase: bl[1], kat: ev.legendaer ? 'gut' : 'ZU',
    optionen: (opts.length ? opts : [{ text: 'Weiter', effekte: [] }]).map(o => {
      const ch = o.check ? checkChanceEv(o.check) : null;
      const kosten = (o.effekte || []).concat(o.check?.erfolg?.effekte || []).find(e => e.typ === 'geld' && e.wert < 0 && !o.check);
      const zuArm = kosten && sim.geldGesamt() < -kosten.wert;
      const itemFehlt = o.itemHinweis && !Object.keys(S.inventar).some(id => D.item[id]?.name?.includes(o.itemHinweis));
      return { text: T(o.text), chance: ch, sub: o.sub ? T(o.sub) : o.check ? (o.check.skill ? sim.skillName(o.check.skill) : o.check.wert ? sim.skillName(o.check.wert === 'muskel' ? 'staerke' : o.check.wert) : 'Glück') : null,
        disabled: zuArm || itemFehlt, grund: zuArm ? 'Zu wenig Geld' : itemFehlt ? 'Braucht: ' + o.itemHinweis : null, onWahl: () => {
        if (key) S.ereignisse.erledigt[key] = true;
        S.ereignisse.cooldown[ev.id] = sim.tag() + (ev.cooldownTage || 1);
        S.ereignisse.anzahl[ev.id] = (S.ereignisse.anzahl[ev.id] || 0) + 1;
        if (o.handler === 'armdruecken') return armdruecken(weiter);
        if (o.handler === 'schluesselAuto') return schluesselAuto(weiter);
        let text = o.ergebnis ? T(o.ergebnis) : '', ok = true, liste = o.effekte || [];
        if (ev.vorab) liste = [...ev.vorab, ...liste];
        if (o.check) {
          const ch2 = checkChanceEv(o.check); const r = sim.wuerfle(ch2, o.check.skill, o.check.d); ok = r.ok;
          const z = ok ? o.check.erfolg : o.check.fehl; text = T(z.text || ''); liste = [...liste, ...(z.effekte || [])];
          if (r.lvUp) text += ` ${sim.skillName(o.check.skill)} steigt auf Level ${r.lvUp}!`;
          sfx(ok ? 'erfolg' : 'fehler');
        }
        const { zeilen, folge } = effekteEv(liste);
        if (!text) text = ok ? (o.check ? 'Klappt.' : 'Erledigt.') : 'Ging daneben.';
        const fertig = () => { nachAktion(o.sm || 3); weiter && weiter(folge?.reiseEndet ? false : true); };
        if (folge?.kampf) return ui.ergebnis(T(ev.titel), text + zeilen, ok, () => M.kampf({ name: kampfName(ev), d: folge.kampf, lp: 20 + folge.kampf * 6, mut: 40 + folge.kampf * 5 }, erg => { let t2 = erg === 'sieg' ? 'Du gewinnst die Rangelei.' : erg === 'flucht' ? 'Du rennst. Schnell.' : 'Du gehst zu Boden. Brieftasche leichter.'; if (erg === 'niederlage') { const v = Math.round(S.spieler.bargeld * 0.2); S.spieler.bargeld -= v; if (v) t2 += ` ⟦💰 −${sim.geldText(v)}⟧`; } ui.ergebnis('Kampf', t2, erg !== 'niederlage', fertig); }, true));
        if (folge?.verfolgung) { const car = autoHier(); return ui.ergebnis(T(ev.titel), text + zeilen, ok, () => verfolgung(car && !folge.fuss ? 'auto' : 'fuss', B().verfolgung.startGesehen, car, () => { weiter && weiter(false); })); }
        ui.ergebnis(T(ev.titel), text + zeilen, ok, fertig);
      } };
    }),
  });
}
// Effekte im Format von 60-events (Importer) → Zusammenfassung als Zeile
function effekteEv(liste) {
  const folge = {}; const sicht = [];
  const n = liste.filter(e => { if (e.typ === 'kampf') { folge.kampf = e.d; return false; } if (e.typ === 'verfolgung') { folge.verfolgung = e.d; folge.fuss = e.fuss; return false; } if (e.typ === 'reiseEndet') { folge.reiseEndet = true; return false; } return true; });
  const vorher = { bar: S.spieler.bargeld };
  const t = effekte(n);
  return { zeilen: t ? '\n' + t.trim() : '', folge };
}
// ======================= Effekte =======================
export function effekte(list = []) {
  let out = '';
  for (const e of list) {
    switch (e.typ) {
      case 'geld': { const v = Math.round((e.wert ?? rint(rand, Math.min(e.von, e.bis), Math.max(e.von, e.bis))) * (e.wert != null && e.wert > 0 ? 1 + 0.5 * Math.max(0, M.akt() - 1) : 1)); if (!v) break; if (v >= 0) sim.erhalte(v, e.topf || 'bar'); else sim.bezahle(Math.min(-v, sim.geldGesamt())); out += ` ⟦💰 ${v >= 0 ? '+' : '−'}${sim.geldText(Math.abs(v))}⟧`; ui.geldFlug(v); break; }
      case 'geldProzent': { let v = Math.round(S.spieler.bargeld * e.wert); if (e.max) v = Math.max(v, -e.max); S.spieler.bargeld += v; out += ` ⟦💰 ${v >= 0 ? '+' : '−'}${sim.geldText(Math.abs(v))}⟧`; break; }
      case 'wert': sim.addWert(e.feld, e.wert); if (e.wert) out += ` ⟦${({ gesundheit: '❤ Gesundheit', hunger: '🍔 Satt', schlaf: '😴 Schlaf', ausdauer: '⚡ Ausdauer', muskel: '💪 Stärke', fitness: '🏃 Fitness' })[e.feld] || e.feld} ${e.wert > 0 ? '+' : ''}${e.wert}⟧`; break;
      case 'kcal': S.spieler.tag.kcal += e.wert; break;
      case 'xp': { const up = sim.addXP(e.skill, e.wert); if (up) out += ` ⟦⬆ ${sim.skillName(e.skill)} Level ${up}⟧`; break; }
      case 'ruf': S.ruf[e.fraktion] = clamp(-100, 100, (S.ruf[e.fraktion] || 0) + e.wert); if (e.wert) out += ` ⟦🤝 ${M.FRAKTION[e.fraktion] || e.fraktion} ${e.wert > 0 ? '+' : ''}${e.wert}⟧`; break;
      case 'fp': { if (e.wert < 0) { const v0 = sim.sterne(); S.fahndung.fp = Math.max(0, S.fahndung.fp + e.wert); if (sim.sterne() < v0) out += ` ⟦🚨 Fahndung ${'★'.repeat(sim.sterne()) || 'weg'}⟧`; break; } const r = sim.addFP(e.wert); if (r.nach > r.vorher) out += ` ⟦🚨 Fahndung ${'★'.repeat(r.nach)}⟧`; post('Wachsam-App', 'Verdächtige Person in ' + sim.aktStadtteil().name + ' gemeldet. Bürger, bleibt wachsam!'); break; }
      case 'item': if (e.anzahl && D.item[e.id]) { gibItem(e.id, e.anzahl); out += ` ⟦🎒 ${e.anzahl > 0 ? '+' : ''}${e.anzahl} ${D.item[e.id].name}⟧`; } break;
      case 'flag': S.flags[e.id] = e.wert; break;
      case 'rausch': S.spieler.rausch = Math.min(3, S.spieler.rausch + e.wert); break;
      case 'tipp': geruechtSpawn(); break;
      case 'post': post(S.spieler.name, e.text); break;
      case 'postId': { const k = D.atmo?.klatschr.find(x => x.id === e.id); if (k) { post(k.von, k.text.replace('{auto}', platzhalterCtx().auto).replace('{viertel}', platzhalterCtx().viertel).replace('{strasse}', platzhalterCtx().strasse)); if (k.effekte?.length) effekte(k.effekte.filter(x => x.typ !== 'postId')); } break; }
      case 'sr': S.strassenruf = Math.max(0, (S.strassenruf || 0) + e.wert); out += ` ⟦🗣 Straßenruf ${e.wert > 0 ? '+' : ''}${e.wert}⟧`; break;
      case 'hitze': { const a = autoHier(); if (a) a.hitze = Math.min(100, a.hitze + e.wert); break; }
      case 'zustand': { const a = autoHier(); if (a) { a.zustand = clamp(1, 100, a.zustand + e.wert); out += ` ⟦🔧 Zustand ${e.wert > 0 ? '+' : ''}${e.wert} %⟧`; } break; }
      case 'zeit': behandleEvents(sim.zeitVergeht(e.wert)); break;
      case 'tarnung': S.fahndung.tarnung = Math.min(B().fahndung.tarnungMax, S.fahndung.tarnung + e.wert); break;
      case 'auto': { const a = gibAuto(e.id, null, true); out += ` ⟦🚗 ${autoName(a)} gehört dir⟧`; break; }
      case 'item': break;
    }
  }
  return out;
}
export function post(von, text) { S.feed.unshift({ von, text: T(text), t: S.t }); S.feed = S.feed.slice(0, 40); }

// ======================= Nach jeder Aktion =======================
// sm: Spielminuten; opts: schlaf, koerperlich, versteck, kein (keine Sichtung)
export function nachAktion(sm, opts = {}) {
  if (sm) S.letzteAktionen._ = S.t;
  const ev = sim.zeitVergeht(sm, opts);
  const st = sim.sterne(), vorher = S._sterne ?? 0;
  if (st !== vorher) { if (st > vorher) sfx('sternPlus', { duck: true }); else sfx('sternWeg'); AK.funk(st, vorher); S._sterne = st; }
  behandleEvents(ev);
  M.tick();
  save();
  if (!opts.kein && sim.sterne() > 0 && !ui.szeneOffen()) sichtungsWurf(opts);
  ui.refresh();
}
export function behandleEvents(ev) {
  for (const e of ev) {
    if (e.typ === 'fahndungWeg') { ui.toast(rpick(rand, D.texts.fahndung.eingestellt), 'gut'); questEvent('fahndungLos'); }
    if (e.typ === 'sterneRunter') ui.toast('Fahndung sinkt: ' + '★'.repeat(e.sterne), 'gut');
    if (e.typ === 'crash') ui.toast('Energy-Crash! Schlaf −25. Stierblut verleiht Hörner – und nimmt sie wieder.', 'schlecht');
    if (e.typ === 'bilanz') { let t = `Tagesbilanz: ${e.kcal} kcal gegessen, Bedarf ${e.bedarf}. Gewicht ${e.fettDelta >= 0 ? '+' : ''}${String(e.fettDelta).replace(".", ",")} kg.`; if (e.stufeNeu !== e.stufeAlt) t += ` Körper: ${sim.stufeName(e.stufeNeu)}!`; ui.toast(t); }
    if (e.typ === 'autoWeg') ui.toast(e.text, 'schlecht');
    if (e.typ === 'gpsGemeldet') { const a = S.autos.find(x => x.uid === e.uid); if (a) ui.toast('Der Besitzer hat ' + artikel(a, 'den') + ' ' + autoName(a) + ' gemeldet. GPS sendet!', 'schlecht'); }
  }
  if (ev.some(e => e.typ === 'ko')) return ko();
  if (ev.some(e => e.typ === 'ohnmacht')) return ohnmacht();
}
function ko() {
  const K = B().werte.ko, kosten = Math.max(K.kostenMin, Math.round(S.spieler.bargeld * K.kostenAnteil));
  const st = sim.sterne();
  if (st >= 2) return festnahme('Du wachst auf. Handschellen am Krankenbett.');
  const kh = D.place.get(K.krankenhaus); S.pos = { edge: kh.abschnitt, t: kh.t, ort: kh.id };
  sim.zeitVergeht(K.stunden * 60, { schlaf: true }); sim.setWert('gesundheit', K.gesundheit);
  sim.bezahle(Math.min(kosten, sim.geldGesamt()));
  ui.szene({ titel: 'Schwarzbild', text: `Alles wird schwarz. Du wachst im Klinikum St. Pflaster auf. Rechnung: ${sim.geldText(kosten)}.`, optionen: [{ text: 'Aua. Weiter.', onWahl: () => { ui.schliesseSzene(); ui.refresh(); } }] });
}
function ohnmacht() {
  let t = 'Dir fallen die Augen zu. Mitten auf der Straße. Sechs Stunden später wachst du auf.';
  sim.zeitVergeht(360, { schlaf: true });
  if (rand() < 0.3) { const v = Math.round(S.spieler.bargeld * 0.2); S.spieler.bargeld -= v; t += ` Jemand hat dir ${sim.geldText(v)} geklaut.`; }
  ui.szene({ titel: 'Umgekippt', text: t, optionen: [{ text: 'Aufstehen', onWahl: () => { ui.schliesseSzene(); ui.refresh(); } }] });
}

// ======================= Aktionen ausführen =======================
export function fuehreAus(a) {
  S.letzteAktionen[a.id] = S.t;
  if (a.handler) return handler(a);
  if (a.kaufEssen) return kaufeEssen(a);
  if (a.check) {
    const r = sim.check(a.check.skill, a.check.d); const z = r.ok ? a.check.erfolg : a.check.fehl;
    let t = T(z.text) + effekte(z.effekte); if (r.lvUp) t += ` ${sim.skillName(a.check.skill)} → Level ${r.lvUp}!`;
    if (a.risiko) { ui.ergebnis(a.text, t, r.ok, () => nachAktion(a.sm || 5)); return; }
    ui.toast(t, r.ok ? 'gut' : 'schlecht'); return nachAktion(a.sm || 5);
  }
  const t = (a.texte ? T(rpick(rand, a.texte)) : a.text) + effekte(a.effekte);
  ui.toast(t); nachAktion(a.sm || 2);
}
function kaufeEssen(a) {
  const it = D.item[a.kaufEssen];
  if (!sim.bezahle(it.preis)) return ui.toast('Zu wenig Geld.', 'schlecht');
  ui.geldFlug(-it.preis);
  const extra = sim.essen(a.kaufEssen) || '';
  if (it.wirkung.kcal >= 400) taeglich('T-essen');
  ui.toast((a.texte ? T(rpick(rand, a.texte)) : it.name + ' gegessen.') + ' ' + extra);
  nachAktion(a.sm || 15);
}
function handler(a) {
  const [h, arg] = a.handler.split(':');
  switch (h) {
    case 'shop': return ui.laden(sim.aktOrt().id);
    case 'geruecht': return geruecht(a);
    case 'job': return H.jobStart(arg);
    case 'schlafen': return H.schlafDialog(arg);
    case 'training': return training(arg);
    case 'garage': return ui.garage(sim.aktOrt().id);
    case 'hehler': return ui.hehler(sim.aktOrt().id);
    case 'lackieren': return ui.lackiererei();
    case 'fiete': return fiete();
    default: if (AK[h]) return AK[h](arg, a);
    case 'aussicht': { ui.toast(T(rpick(rand, a.texte || ['Schöne Aussicht.']))); S.aufgedeckt.push(sim.aktOrt().id); return nachAktion(a.sm || 20); }
    case 'umsehen': return umsehen();
    case 'muell': return muell();
    case 'rubbellos': return rubbellos();
    case 'armdruecken': return armdruecken();
    case 'automat': return automat();
    case 'waage': { ui.toast(`Waage: ${String(sim.gewicht()).replace(".", ",")} kg · Körper: ${sim.stufeName()} · Stärke ${Math.round(S.spieler.werte.muskel)} · Fitness ${Math.round(S.spieler.werte.fitness)}.`); return nachAktion(2); }
    case 'behandlung': { const p = B().preise.behandlung; if (!sim.bezahle(p)) return ui.toast('Zu wenig Geld.', 'schlecht'); sim.addWert('gesundheit', 50); ui.toast('Dr. Notfall flickt dich zusammen. „Nächstes Mal ohne Gesicht bremsen.“'); return nachAktion(B().zeitkosten.behandlung); }
    case 'zeiten': { const o = sim.aktOrt(); ui.toast(o.name + ': ' + o.oeffnung.text); return nachAktion(1, { kein: true }); }
    case 'rucksack_essen': return ui.inventar('essen');
    case 'hinterhof_parken': { const c = autoHier(); if (c) { c.ort.hinterhof = true; ui.toast(artikel(c, 'der') + ' ' + autoName(c) + ' steht jetzt zwischen Mülltonnen. Unsichtbarer wird er nicht.'); } return nachAktion(5); }
  }
}
function quatschen(p) {
  S.letzteAktionen['p_' + p.id] = S.t;
  const r = sim.check('reden', 3);
  let t = p.name + ': ' + T(rpick(rand, p.saetze));
  if (r.ok && p.fraktion) { S.ruf[p.fraktion] = (S.ruf[p.fraktion] || 0) + 1; }
  if (r.lvUp) t += ` Reden → Level ${r.lvUp}!`;
  ui.toast(t); nachAktion(B().zeitkosten.quatschen);
}
function geruecht(a) {
  const tp = geruechtSpawn();
  let t = T((a.texte ? rpick(rand, a.texte) : '„Hab gehört, {tipp}.“').replace('{tipp}', tp.text));
  sim.addXP('reden', 10); taeglich('T-gerucht');
  ui.toast(t); nachAktion(a.sm || 10);
}
function geruechtSpawn() {
  // Gerücht setzt einen festen Spawn eines Autos an einen Abschnitt für 1 Phase (GDD 7.1)
  const kands = D.city.abschnitte.filter(e => ['KAI', 'BET'].includes(e.stadtteil) && e.parkplaetze > 0 && e.id !== S.pos.edge);
  const e = kands[Math.floor(rand() * kands.length)];
  const typ = rand() < 0.3 ? 'A06' : rpick(rand, ['A01', 'A02', 'A12', 'A18']);
  const uid = 'tipp:' + S.t + ':' + e.id;
  S.tipps = S.tipps.filter(x => S.t < x.bisT); S.tipps.push({ uid, edge: e.id, typ, bisT: S.t + 240 });
  const ct = D.carType.get(typ);
  return { text: `in der ${e.strasse} steht ${ct.marke === 'Volkskutsche' ? 'eine' : 'ein'} ${ct.marke} ${ct.name}${ct.alarm ? '' : ' ohne Alarm'}`, edge: e.id };
}
function umsehen() {
  const st = standort(); const z = zeugenWert(st.ort);
  const atmo = rpick(rand, (D.texts.atmo[st.d.id] || D.texts.atmo.sonst)[sim.phaseId()]);
  ui.toast(`${atmo} Zeugen: ${zeugenText(z)}${st.edge.kamera ? ', Kamera' : ''}.`); nachAktion(2);
}
function muell() {
  const r = rand(); let t;
  if (r < 0.35) { gibItem('pfandflaschen', rint(rand, 2, 6)); t = 'Ein paar Pfandflaschen. Die Ratte guckt beleidigt.'; }
  else if (r < 0.55) { gibItem('pfandbroetchen', 1); t = 'Ein halbes Brötchen. Fast unbenutzt.'; }
  else if (r < 0.62) { const v = rint(rand, 2, 15); sim.erhalte(v); ui.geldFlug(v); t = `Ein zerknitterter Schein! +${sim.geldText(v)}.`; }
  else t = rpick(rand, ['Nur Müll. Und ein Brief von 2009: „Die U4 kommt bald!“', 'Eine Katze faucht dich aus der Tonne an. Respekt.']);
  ui.toast(t); nachAktion(10);
}
export function rubbellos(ausRucksack = false) {
  if (ausRucksack) gibItem('rubbellos', -1); else sim.bezahle(2); const r = rand(); let t = 'Niete. Auf der Rückseite: „Fast!“';
  if (r < 0.08) { sim.erhalte(20); t = `GEWONNEN! ${sim.geldText(20)}! Babuschka nickt: „Glück ist auch Arbeit.“`; } else if (r < 0.25) { sim.erhalte(4); t = sim.geldText(4) + ' zurück. Gerade so kein Verlust. Fast.'; }
  ui.toast(t); nachAktion(3);
}
function automat() {
  sim.bezahle(5); const r = rand(); let t = 'Der Automat blinkt, dudelt und frisst deine Münzen. Danke für nichts.';
  if (r < 0.05) { sim.erhalte(60); t = 'JACKPOT! ' + sim.geldText(60) + ' klimpern raus. Stanislaw guckt misstrauisch.'; } else if (r < 0.3) { sim.erhalte(8); t = sim.geldText(8) + ' zurück. Der Automat lacht dich trotzdem aus.'; }
  ui.toast(t); nachAktion(15);
}
function armdruecken(weiter) {
  if (sim.geldGesamt() < 20) return ui.toast('Ohne ' + sim.geldText(20) + ' Einsatz kein Armdrücken.', 'schlecht');
  const extra = Math.round((S.spieler.werte.muskel - 25) * 0.8) + sim.koerperMods().kaempfen;
  const ch = sim.checkChance('kaempfen', 3, extra);
  ui.szene({ titel: 'Armdrücken', text: 'Ellbogen auf den Tisch. Er riecht nach Knoblauch und Selbstbewusstsein.', optionen: [
    { text: `Drücken! (${sim.geldText(20)} Einsatz)`, chance: ch, sub: 'Stärke ' + Math.round(S.spieler.werte.muskel), onWahl: () => {
      const r = sim.wuerfle(ch, 'kaempfen', 3);
      if (r.ok) { sim.erhalte(20); ui.geldFlug(20); } else { sim.bezahle(20); ui.geldFlug(-20); }
      ui.ergebnis('Armdrücken', r.ok ? `Sein Arm knallt auf den Tisch. Die Bar johlt. ⟦💰 +${sim.geldText(20)}⟧` : `Dein Arm macht ein Geräusch wie ein nasser Ast. ⟦💰 −${sim.geldText(20)}⟧`, r.ok, () => { sim.addWert('ausdauer', -5); nachAktion(10); weiter && weiter(); });
    } },
    { text: 'Doch lieber nicht', onWahl: () => { ui.schliesseSzene(); weiter && weiter(); } }] });
}
function fiete() {
  const t = hatItem('w1_buegel') ? rpick(rand, ['Fiete: „Na, Kind? Der Bügel von Jojo hält ewig. Im Gegensatz zu mir.“', 'Fiete: „1979 hab ich in einer Nacht sieben Autos besucht. Und alle wieder abgeschlossen.“', 'Fiete: „Nie gierig werden. Gier hinterlässt Fingerabdrücke.“'])
    : rpick(rand, ['Fiete: „Ohne Werkzeug bleibt dir nur das Handschuhfach, Kind.“', 'Fiete füttert den Wellensittich mit Pizzarand. „Der hat mehr Ahnung von Schlössern als die Polizei.“']);
  ui.toast(t); return nachAktion(5);
}
function training(art) {
  const w = S.spieler.werte, p = S.spieler, M = B().werte.muskel, F = B().werte.fitness;
  if (w.ausdauer < 10) return ui.toast('Zu platt zum Trainieren. Ausdauer unter 10.', 'schlecht');
  if (art !== 'joggen') {
    if (p.passTag !== sim.tag()) { if (!sim.bezahle(B().preise.tagespass)) return ui.toast('Tagespass kostet ' + sim.geldText(B().preise.tagespass) + '.', 'schlecht'); p.passTag = sim.tag(); ui.geldFlug(-B().preise.tagespass); }
  }
  const Tm = w.schlaf < 25 ? M.muedeT : 1;
  let t = '';
  if (art === 'kraft') {
    if (p.tag.kraft >= M.maxProTag) t = 'Brutus: „GENUG für heute! Muskeln wachsen beim Schlafen, du Lauch!“';
    else { const Q = p.tag.protein && w.hunger >= 40 ? M.proteinQ : M.ohneProteinQ; const dM = M.faktor * (1 - w.muskel / 100) * Q * Tm; w.muskel = Math.min(100, w.muskel + dM); p.tag.kraft++; p.letztKraft = sim.tag(); t = `Hanteln, Schweiß, Gebrüll. Stärke +${dM.toFixed(2).replace(".", ",")}.` + (Q < 1 ? ' Ohne Protein nur halber Effekt.' : ''); }
    sim.addWert('ausdauer', -B().werte.ausdauerKosten.training); taeglich('T-training'); questEvent('training');
    ui.toast(t); return nachAktion(60, { koerperlich: true });
  }
  if (art === 'cardio') { const dF = F.cardio * (1 - w.fitness / 100) * Tm; w.fitness = Math.min(100, w.fitness + dF); sim.setWert('fett', w.fett - F.cardioFett); p.letztCardio = sim.tag(); sim.addWert('ausdauer', -B().werte.ausdauerKosten.training); taeglich('T-training'); questEvent('training'); ui.toast(`Laufband bis zum Würgereiz. Fitness +${dF.toFixed(2).replace(".", ",")}.`); return nachAktion(60, { koerperlich: true }); }
  if (art === 'box') { const dF = F.boxsack * (1 - w.fitness / 100); w.fitness = Math.min(100, w.fitness + dF); p.letztCardio = sim.tag(); const up = sim.addXP('kaempfen', 40); sim.addWert('ausdauer', -B().werte.ausdauerKosten.training); taeglich('T-training'); questEvent('training'); ui.toast(`Du verprügelst einen Sack. Er wehrt sich nicht. Kämpfen +40 XP.${up ? ' Level ' + up + '!' : ''}`); return nachAktion(60, { koerperlich: true }); }
  if (art === 'joggen') { const dF = F.joggen * (1 - w.fitness / 100); w.fitness = Math.min(100, w.fitness + dF); p.letztCardio = sim.tag(); p.tag.kmFuss += 3; sim.addWert('ausdauer', -15); ui.toast(`Du joggst eine Runde um den Block. Ein Rentner überholt dich. Fitness +${dF.toFixed(2).replace(".", ",")}.`); return nachAktion(30, { koerperlich: true }); }
}

// ======================= Autos =======================
// Motorklang je Fahrzeugklasse: Sport/Super röhren, Schrott/Spezial (Gelato-Mobil) knattern, Rest (auch Luxus) normal
export function motorSfx(a) { const k = a && D.carType.get(a.typ)?.klasse; return ['sport', 'super'].includes(k) ? 'motorSport' : ['schrott', 'spezial'].includes(k) ? 'motorKlein' : 'motor'; }
export const autoName = a => { const t = D.carType.get(a.typ); return t.marke + ' ' + t.name; };
// Artikel passend zum Auto (Volkskutsche = die, alle anderen Marken = der). kasus: dein|der|den|dem
const WEIBLICH = new Set(['Volkskutsche']);
export function artikel(a, kasus) { const w = WEIBLICH.has(D.carType.get(a.typ)?.marke); return ({ dein: w ? 'Deine' : 'Dein', der: w ? 'Die' : 'Der', den: w ? 'die' : 'den', dem: w ? 'der' : 'dem' })[kasus]; }
// Das Auto, um das es gerade geht: zuletzt geknacktes/benutztes Auto am Standort, sonst das zuletzt abgestellte (Testbericht 92 Nr. 3)
export function autoHier(nurFahrbereit = false) {
  const hier = S.autos.filter(a => a.ort?.edge === S.pos.edge && !a.ort.garage && (!nurFahrbereit || a.zustand > 0));
  return hier.find(a => a.uid === S.aktAuto) || hier[hier.length - 1] || null;
}
export function autoWertSchaetzung(c) { const t = D.carType.get(c.typ); return Math.round(t.wert * (0.5 + c.zustand / 200)); }
export function knackWerte(c, modus = 'normal', ablenkung = 0, versuch = 1) {
  const A = B().autos, t = D.carType.get(c.typ), W = werkzeugStufe(), Sch = t.schloss, AK = sim.skillLvl('autoknacken');
  const mo = A.modi[modus];
  let moeglich = W >= 1 && (Sch <= W || (Sch === W + 1 && AK >= A.probierenAbAK));
  let grund = W === 0 ? (S.frei?.werkstatt ? 'Kein Werkzeug – Jojo verkauft dir einen neuen Drahtbügel (Schraubertempel, Rostfeld)' : 'Kein Werkzeug – den Drahtbügel gibt’s bei Schrauber-Jojo (H1-02)') : !moeglich ? `Werkzeug zu schwach (★${Sch} Schloss)` : null;
  if (c.schluessel) { moeglich = true; grund = null; }
  const probier = Sch === W + 1 ? A.probierenMalus : 0;
  const pOpen = c.schluessel ? 98 : clamp(A.oeffnen.min, A.oeffnen.max, A.oeffnen.basis + A.oeffnen.proStufe * (W - Sch) + A.oeffnen.proAK * AK + mo.open + sim.zustandMalus() + (S.spieler.koerperstufe === 1 ? A.oeffnen.spargel : 0) + probier);
  const wz = A.werkzeuge[W] || A.werkzeuge[0];
  const pAlarm = t.alarm >= 1 && !c.schluessel ? clamp(A.alarm.min, A.alarm.max, A.alarm.proA * t.alarm - A.alarm.proStufe * (W - Sch) - AK + mo.alarm - (wz.alarm || 0)) : 0;
  const dauer = c.schluessel ? 1 : Math.max(1, Math.round(wz.dauer * mo.dauer * (1 - A.aufbrechenDauerProAK * AK) * (1 + A.proStufeDarueber * Math.max(0, Sch - W))));
  const edge = D.edge.get(c.edge), Z = zeugenWert(sim.aktOrt());
  const streife = streifeHier() ? A.bemerkt.streife : 0;
  const pSeen = clamp(A.bemerkt.min, A.bemerkt.max, Math.round(A.bemerkt.proZ * Z * (dauer / A.bemerkt.dauerBasis) * (mo.sicht ?? 1) + // Leise: länger, aber unauffälliger (Abnahme 95 H3)
     A.bemerkt.kamera * (edge.kamera || 0) - A.bemerkt.proSchleichen * sim.skillLvl('schleichen') - ablenkung + A.bemerkt.versuch * (versuch - 1) + streife));
  return { moeglich, grund, pOpen, pAlarm, pSeen, dauer, W, Sch, Z };
}
export function knacken(c, modus, ablenkung, versuch, weiterSzene) {
  const A = B().autos, t = D.carType.get(c.typ), k = knackWerte(c, modus, ablenkung, versuch);
  sim.addWert('ausdauer', -(modus === 'schnell' ? B().werte.ausdauerKosten.autoknackenSchnell : B().werte.ausdauerKosten.autoknacken));
  const w = roll(), krit = w <= 5, kritFehl = w >= 96 && !c.schluessel, offen = w <= k.pOpen && !kritFehl;
  const xpD = 2 + 2 * t.schloss; const E = krit ? 1.5 : offen ? 1 : 0.4; const up = sim.addXP('autoknacken', 8 * xpD * E);
  let alarm = false, gesehen = false;
  if (!kritFehl && k.pAlarm > 0) alarm = roll() <= k.pAlarm * (S.wetter === 'gewitter' ? 1 : 1);
  const pSeen = clamp(0, 90, k.pSeen + (alarm ? A.bemerkt.alarm : 0));
  gesehen = roll() <= pSeen;
  if (krit && offen) { alarm = false; gesehen = false; }
  // Profi-Move: halbe angezeigte Zeit (vorher 0 Min → Anzeige „7 Min“ passte nicht zur Uhr, Testbericht 92 Nr. 15)
  const dauer = krit && offen ? Math.max(1, Math.ceil(k.dauer / 2)) : k.dauer;
  let titel, text, fp = 0, hitze = 0, gut = false, gestohlen = false;
  if (kritFehl) { titel = 'Abgerutscht!'; text = 'Der Bügel rutscht ab und zerkratzt die Tür. Der Lack weint. Das Auto ist für eine Stunde tabu.'; S.geklaut[c.uid] = { sperreBis: S.t + A.ergebnis.abgerutscht.sperreMin }; }
  else if (!offen) {
    if (alarm) { titel = 'Alarm ohne Auto'; text = 'Das Schloss hält, aber die Hupe nicht. TUUUT! Lauf!'; fp = A.ergebnis.alarmOhneAuto.fp; }
    else { titel = 'Klemmt'; text = versuch >= A.maxVersuche ? 'Das Ding will nicht. Drei Versuche, null Erfolg. Weiter.' : 'Klemmt. Nochmal probieren? Jeder Versuch fällt mehr auf.'; if (gesehen) { fp = 25; text += ' Und jemand hat dich gesehen.'; } }
  } else {
    gestohlen = true; gut = true;
    const E = A.ergebnis;
    if (krit) { titel = 'Profi-Move!'; text = `Klick. Zack. Drin. In der halben Zeit (${dauer} Min). Nicht mal du hast es kommen sehen.`; hitze = E.profi.hitze; }
    else if (!alarm && !gesehen) { titel = 'Sauber!'; text = 'Ein leises Klicken. Die Tür schwingt auf. Niemand hat was gesehen. Hoffentlich.'; hitze = E.sauber.hitze; }
    else if (alarm && !gesehen) { titel = 'Laut, aber weg!'; text = 'Die Alarmanlage brüllt los. Du drin, Kabel ab, Ruhe. Die Nachbarn haben trotzdem Ohren.'; hitze = E.laut.hitze; fp = E.laut.fp; }
    else if (!alarm && gesehen) { titel = 'Gesehen!'; text = 'Drin! Aber hinter einer Gardine zückt jemand das Handy. Die Polizei ist unterwegs.'; hitze = E.gesehen.hitze; fp = E.gesehen.fp; }
    else { titel = 'Volles Rohr!'; text = 'Alarm, Zeugen, Geschrei. Du sitzt drin und das ganze Viertel weiß es.'; hitze = E.vollesRohr.hitze; fp = E.vollesRohr.fp; }
    if (c.schluessel) text = 'Der Schlüssel liegt auf dem Reifen. Manche Leute wollen beklaut werden. ' + text;
  }
  if (up) text += ` Autoknacken → Level ${up}!`;
  sim.zeitVergeht(dauer);
  let fahndungText = '';
  if (fp) { const r = sim.addFP(fp); if (r.nach > r.vorher) fahndungText = ' Fahndung ' + '★'.repeat(r.nach) + '!'; post('Wachsam-App', `Autoaufbruch in der ${D.edge.get(c.edge).strasse}! Täter flüchtig. #Wachsam`); }
  let neu = null;
  if (gestohlen) {
    S.geklaut[c.uid] = { tag: sim.tag() }; S.autoZaehler++;
    neu = { uid: 'car_' + String(S.autoZaehler).padStart(5, '0'), typ: c.typ, farbe: c.farbe, zustand: c.zustand, hitze, gps_aktiv: t.gps > 0, gestohlen: true, geklautT: S.t, gemeldet: gesehen, kennzeichen: kennz(), ort: { edge: S.pos.edge, t: S.pos.t } };
    S.autos.push(neu); S.aktAuto = neu.uid; S.statistik.autosGeklaut++;
    questEvent('autoKlauen', { schloss: t.schloss, klasse: t.klasse, typ: t.id }); sfx(motorSfx(neu));
    if (gesehen) { const kl = D.atmo.klatschr.find(k => k.id === 'KL-03'); if (kl) post(kl.von, kl.text.replace('{auto}', autoName(neu)).replace('{strasse}', D.edge.get(c.edge).strasse)); }
  }
  const opts = [];
  if (gestohlen) {
    opts.push({ text: 'Losfahren (Karte)', onWahl: () => { ui.schliesseSzene(); ui.refresh(); ui.oeffneKarte({ modus: 'auto' }); } });
    opts.push({ text: 'Erst mal hier stehen lassen', onWahl: () => { ui.schliesseSzene(); nachAktion(0); } });
  } else if (!kritFehl && !alarm && versuch < A.maxVersuche) {
    opts.push({ text: `Nochmal versuchen (Versuch ${versuch + 1})`, onWahl: () => knacken(c, modus, ablenkung, versuch + 1, weiterSzene) });
    opts.push({ text: 'Anders ansetzen', onWahl: () => weiterSzene(versuch + 1) });
    opts.push({ text: 'Lassen', onWahl: () => { ui.schliesseSzene(); nachAktion(0); } });
  } else opts.push({ text: 'Weg hier', onWahl: () => { ui.schliesseSzene(); nachAktion(0); } });
  ui.szene({ titel, text: text + fahndungText, kat: gut ? 'gut' : 'schlecht', bild: carSVG(c.typ, c.farbe), autoTyp: c.typ, optionen: opts });
  save();
}
function kennz() { return rpick(rand, D.cars.kennzeichen) + '-' + String.fromCharCode(65 + rint(rand, 0, 25), 65 + rint(rand, 0, 25)) + ' ' + rint(rand, 10, 999); }
export function scheibeEinschlagen(c) {
  const t = D.carType.get(c.typ), Z = zeugenWert(sim.aktOrt());
  const pSeen = clamp(0, 90, Math.round(4 * Z + 25 - 2 * sim.skillLvl('schleichen')));
  S.geklaut[c.uid] = { tag: sim.tag() };
  const geld = rint(rand, 2, 20 + t.wert / 400); sim.erhalte(geld); ui.geldFlug(geld);
  let text = `Klirr! Handschuhfach: ${sim.geldText(geld)}`;
  if (rand() < 0.3) { gibItem('sonnenbrille', 1); text += ' und eine Sonnenbrille'; }
  text += '. Wegfahren geht so nicht.';
  if (roll() <= pSeen) { const r = sim.addFP(25); text += ' Jemand hat das Klirren gehört.' + (r.nach > r.vorher ? ' Fahndung ' + '★'.repeat(r.nach) + '!' : ''); }
  sim.addXP('autoknacken', 8);
  ui.ergebnis('Scheibe eingeschlagen', text, true, () => nachAktion(4));
}
function schluesselAuto(weiter) {
  const e = sim.aktEdge(); const typ = rpick(rand, ['A07', 'A10', 'A02']);
  const c = { uid: 'key:' + S.t, typ, farbe: rpick(rand, D.carType.get(typ).farben), zustand: rint(rand, 60, 90), schluessel: true, edge: e.id, t: S.pos.t };
  ui.schliesseSzene(); knacken(c, 'schnell', 0, 1, () => { });
}
export function hehlerPreis(a, hehlerId = 'BET-09') {
  const H = B().hehler, h = H[hehlerId], t = D.carType.get(a.typ);
  const wk = Math.floor(sim.tag() / 7);
  const nf = H.nachfrage[0] + (H.nachfrage[1] - H.nachfrage[0]) * rngFrom(S.seed, 'nachfrage', wk, t.klasse)();
  // Über dem Schloss-Limit nimmt nur ein Hof mit ueberSchlossFaktor (Dima: „Export Ost“) – mit Abschlag
  const ueber = t.schloss > h.maxSchloss ? (h.ueberSchlossFaktor || 0) : 1;
  const kf = H.klassenFaktor?.[t.klasse] ?? 1; // z. B. Oldtimer: kaum Abnehmer
  let preis = t.wert * h.q * ueber * kf * Math.pow(a.zustand / 100, H.zustandExp) * (1 - a.hitze / H.hitzeTeiler) * nf * (1 + H.redenBonus * sim.skillLvl('reden'));
  const exportOst = ueber > 0 && ueber < 1;
  // Export Ost hat je Akt einen Deckel (Dima hat in Akt 1 nicht mehr Bargeld im Container) – Luxus-Geschenke tilgen keine Schulden
  const deckel = exportOst ? H.exportOstMaxProAkt?.[String(M.akt())] : null;
  const gedeckelt = deckel != null && preis > deckel; if (gedeckelt) preis = deckel;
  return { preis: Math.round(preis), nachfrage: +nf.toFixed(2), exportOst, gedeckelt };
}
// Wie viele Autos nimmt dieser Hof heute noch? (Story-Auftrag am Hof: +3)
export function hehlerRest(hehlerId) {
  const h = B().hehler[hehlerId]; if (S.hehlerHeute.tag !== sim.tag()) S.hehlerHeute = { tag: sim.tag(), n: 0 };
  const bonus = M.aktiveMissionen().some(({ m, st }) => m.szenen[st.szene]?.ziel?.typ === 'autoAbgabe' && m.szenen[st.szene].ziel.ort === hehlerId) ? 3 : 0;
  return h.tageslimit + bonus - S.hehlerHeute.n;
}
export function verkaufen(a, hehlerId) {
  if (a.leih) return 'Das ist ein Leihwagen. Den bringst du zurück, nicht zum Hehler.';
  const h = B().hehler[hehlerId], t = D.carType.get(a.typ);
  if (S.hehlerHeute.tag !== sim.tag()) S.hehlerHeute = { tag: sim.tag(), n: 0 };
  if (hehlerRest(hehlerId) <= 0) return h.voll || 'Dima: „Heute nix mehr. Platz ist voll. Komm morgen.“';
  if (t.schloss > h.maxSchloss && !h.ueberSchlossFaktor) return 'Zu heiße Ware für diesen Hof. Dima (Export-Ankauf Wolkow, Betonia) nimmt so was – für den Export Ost.';
  const { preis } = hehlerPreis(a, hehlerId);
  S.autos.splice(S.autos.indexOf(a), 1); S.hehlerHeute.n++; S.statistik.autosVerkauft++;
  sim.erhalte(preis, 'bar'); ui.geldFlug(preis); sim.addXP('reden', 15);
  if (hehlerId === 'BET-09') S.ruf.F03 = (S.ruf.F03 || 0) + 1;
  sfx('kasse');
  questEvent('autoVerkaufen', { preis, ort: hehlerId, schloss: t.schloss, klasse: t.klasse, typ: t.id });
  return null;
}
export function umlackieren(a, farbe) {
  const L = B().autos.umlackieren, t = D.carType.get(a.typ); const preis = Math.round(L.basis + L.anteil * t.wert);
  if (!sim.bezahle(preis)) return 'Zu wenig Geld (' + sim.geldText(preis) + ').';
  ui.geldFlug(-preis);
  a.farbe = farbe; a.hitze = Math.max(0, a.hitze + L.hitze); a.gemeldet = false; a.kennzeichen = kennz();
  if (sim.sterne() && !S.fahndung.tarnArten.includes('umlackieren')) { S.fahndung.tarnArten.push('umlackieren'); S.fahndung.tarnung = Math.min(B().fahndung.tarnungMax, S.fahndung.tarnung + B().fahndung.tarnung.umlackieren); }
  questEvent('umlackiert');
  nachAktion(L.sm);
  return null;
}
export function garageMiete(id) { const g = S.garagen[id]; return g && g.bisTag >= sim.tag(); }
export function autosInGarage(id) { return S.autos.filter(a => a.ort?.garage === id); }

// ======================= Fahndung: Sichtung, Verfolgung, Festnahme =======================
export function fahndungsAktionen(st) {
  const out = [], o = st.ort, tags = [...(o?.tags || []), ...st.edge.tags];
  const eigen = (o && (garageMiete(o.id) || (S.wohnung[o.id] >= sim.tag()))) || o?.id === 'KAI-04';
  const versteck = eigen ? 'bude' : tags.includes('versteck') ? 'gross' : tags.includes('versteck_klein') || tags.includes('versteck_auto') ? 'klein' : null;
  if (versteck) out.push({ id: 'fa_verstecken', kat: 'FA', text: 'Verstecken (30 Min)', sub: versteck === 'bude' ? 'Eigene Bude · Abbau ×4' : versteck === 'gross' ? 'Sicheres Versteck · Abbau ×3' : 'Kleines Versteck', gewicht: 20, run: () => { ui.toast('Du hältst die Luft an und zählst Fliesen.'); nachAktion(B().zeitkosten.verstecken, { versteck }); } });
  const kleid = Object.keys(S.inventar).find(id => D.item[id]?.typ === 'kleidung' && O.tragbar(id) && !O.getragen(id));
  if (kleid && !S.fahndung.tarnArten.includes('kleidung')) out.push({ id: 'fa_kleidung', kat: 'FA', text: 'Kleidung wechseln', sub: D.item[kleid].name + ' · Tarnung +30 %', gewicht: 15, run: () => { O.anziehen(kleid); S.fahndung.tarnArten.push('kleidung'); S.fahndung.tarnung = Math.min(B().fahndung.tarnungMax, S.fahndung.tarnung + B().fahndung.tarnung.kleidung); ui.toast('Neue Klamotten, neuer Mensch. Fast.'); nachAktion(5, { kein: true }); } });
  if (tags.includes('hinterausgang')) out.push({ id: 'fa_hinten', kat: 'FA', text: 'Hinterausgang nehmen', sub: '100 m ohne Sichtung', gewicht: 10, run: () => { const n = nachbarPos(120); S.pos = n; ui.toast('Durch die Küche, vorbei an einem verdutzten Koch, raus in den Hof.'); nachAktion(3, { kein: true }); } });
  if (zeugenWert(o) >= B().fahndung.mengeZeugenMin * 0.6 && ['tag', 'abend'].includes(sim.phaseId())) out.push({ id: 'fa_menge', kat: 'FA', text: 'In der Menge abtauchen', sub: 'Sichtung −50 % für 30 Min', gewicht: 5, run: () => { S.fahndung.mengeBis = S.t + 30; ui.toast('Du wirst eins mit Kapuzen, Einkaufstüten und Touristen.'); nachAktion(5, { kein: true }); } });
  return out;
}
function nachbarPos(meter) {
  // ein Stück weiter in eine zufällige Richtung laufen
  let nid = rand() < 0.5 ? sim.aktEdge().von : sim.aktEdge().nach, weg = 0, last = sim.aktEdge();
  for (let i = 0; i < 12 && weg < meter; i++) { const opts = D.adj.get(nid).filter(e => e !== last && erlaubt(e, 'fuss')); if (!opts.length) break; last = opts[Math.floor(rand() * opts.length)]; weg += last.laenge_m; nid = other(last, nid); }
  return { edge: last.id, t: 0.5, ort: null };
}
export function sichtungsWurf(opts = {}) {
  const p = sim.posXY(); if (!sim.imKreis(p.x, p.y)) return false;
  const tags = sim.aktOrt()?.tags || [];
  const ch = sim.sichtChance({ innen: tags.includes('innen'), versteck: opts.versteck === 'bude' ? 'gross' : opts.versteck });
  if (rand() >= ch) return false;
  gesichtet(); return true;
}
export function gesichtet(start = B().verfolgung.startFern, onEnde) {
  sfx('sirene', { duck: true });
  sim.addFP(B().fahndung.sichtungFP, { roh: true });
  const auto = autoHier(true);
  const st = sim.sterne();
  const bmax = sim.skillLvl('reden') >= 5 ? B().bestechung.maxSterneReden5 : B().bestechung.maxSterne;
  const opts = [];
  if (auto) opts.push({ text: 'Ins Auto und Vollgas!', sub: 'Verfolgung mit ' + artikel(auto, 'dem') + ' ' + autoName(auto), onWahl: () => verfolgung('auto', start, auto, onEnde) });
  opts.push({ text: 'Wegrennen', sub: 'Fußflucht', onWahl: () => verfolgung('fuss', start, null, onEnde) });
  if (st <= bmax) opts.push(bestechOption(onEnde));
  opts.push({ text: 'Ergeben', onWahl: () => festnahme('Du hebst die Hände. „War nur spazieren.“ Klick, Handschellen.', onEnde) });
  ui.szene({ titel: 'Gesichtet!', kat: 'FA', text: T(rpick(rand, D.texts.fahndung.sichtung)), leisten: [{ label: 'Fahndung', text: '★'.repeat(st) }], optionen: opts });
}
function bestechOption(onEnde) {
  const st = Math.max(1, sim.sterne()), Bs = B().bestechung, V = S.spieler.vorstrafen;
  const preis = Math.round(Bs.preisBasis * st * st * (1 + Bs.preisVorstrafe * V) * (1 - Bs.redenRabatt * sim.skillLvl('reden')));
  const ch = clamp(Bs.min, Bs.max, Bs.chanceBasis + Bs.proReden * sim.skillLvl('reden') - Bs.proStern * (st - 1) + (S.ruf.polizei || 0));
  return { text: `Bestechen (${sim.geldText(preis)})`, chance: ch, disabled: sim.geldGesamt() < preis, grund: 'Zu wenig Geld', onWahl: () => {
    const ok = roll() <= ch;
    if (ok) { sim.bezahle(preis); ui.geldFlug(-preis); S.fahndung.fp = 0; S.fahndung.kreis = null; S.ruf.polizei = (S.ruf.polizei || 0) + 2; sim.addXP('reden', 30); ui.ergebnis('Bestechung', '„Ich hab nix gesehen. Und für den Preis seh ich auch morgen nix.“ Fahndung weg.', true, () => { nachAktion(5, { kein: true }); onEnde && onEnde('frei'); }); }
    else { sim.bezahle(Math.round(preis / 2)); S.fahndung.fp = (sim.sternInfo(Math.min(5, st + 1))?.fp || S.fahndung.fp); const p = sim.posXY(); S.fahndung.kreis = { x: p.x, y: p.y }; ui.ergebnis('Bestechung gescheitert', '„Versuchte Beamtenbestechung? Ganz schlechte Idee.“ Das halbe Geld ist trotzdem weg. +1 Stern.', false, () => verfolgung('fuss', 3, null, onEnde)); }
  } };
}
export function verfolgung(typ, D0, auto, onEnde) {
  const V = B().verfolgung, st0 = sim.sterne();
  const zust = { D: D0, runde: 0, log: [], modus: typ };
  const umgebung = () => { const e = sim.aktEdge(); const nb = [...D.adj.get(e.von), ...D.adj.get(e.nach)]; return { gasse: nb.some(x => x.typ === 'gasse'), hof: nb.some(x => x.tags.includes('hinterhof')), haupt: nb.some(x => x.typ === 'hauptstrasse' || x.typ === 'schnellstrasse'), zeugen: zeugenWert(sim.aktOrt()) }; };
  const runde = () => {
    const st = Math.max(1, sim.sterne()), info = sim.sternInfo(st), U = umgebung(), opts = [];
    const fahren = sim.skillLvl('fahren'), wfx = sim.wetterFx().fahren;
    const zm = auto && auto.zustand < V.zustandMalusUnter ? V.zustandMalus : 0;
    if (typ === 'auto') {
      const ct = D.carType.get(auto.typ);
      opts.push({ text: 'Vollgas!', chance: clamp(5, 95, V.vollgas.basis + V.vollgas.proFahren * (fahren - info.pd) + V.vollgas.proTempo * (ct.tempo - info.tempo) + wfx + zm + (U.haupt ? 0 : -10)), wirkung: [V.vollgas.erfolg, V.vollgas.fehl, 0], skill: 'fahren' });
      if (U.gasse && fahren >= V.gasse.fahrenMin) opts.push({ text: 'Durch die Gasse', chance: clamp(5, 95, V.gasse.basis + V.gasse.proFahren * (fahren - info.pd) + V.gasse.proHandling * (ct.handling - 5) + wfx + zm), wirkung: [V.gasse.erfolg, V.gasse.fehl, V.gasse.zustand], skill: 'fahren' });
      opts.push({ text: 'Durch den Gegenverkehr', chance: clamp(5, 95, V.gegenverkehr.basis + V.gegenverkehr.proFahren * (fahren - info.pd) + V.gegenverkehr.proHandling * (ct.handling - 5) + wfx + zm), wirkung: [V.gegenverkehr.erfolg, V.gegenverkehr.fehl, 0], crashZ: V.gegenverkehr.zustand, skill: 'fahren' });
      if (zust.D >= V.verstecken.dMin && U.hof) opts.push({ text: 'Im Hinterhof verstecken', chance: clamp(5, 95, V.verstecken.basis + V.verstecken.proD * zust.D + V.verstecken.proSchleichen * sim.skillLvl('schleichen')), versteck: true, skill: 'schleichen' });
    } else {
      const aus = S.spieler.werte.ausdauer, km = sim.koerperMods();
      if (aus >= 10) {
        opts.push({ text: 'Rennen!', chance: clamp(5, 95, Math.round(V.rennen.basis + V.rennen.fitnessFaktor * (S.spieler.werte.fitness - V.rennen.proStern * st) + km.flucht + sim.zustandMalus())), wirkung: [V.rennen.erfolg, V.rennen.fehl, 0], kosten: V.rennen.ausdauer, skill: 'fitness' });
        opts.push({ text: 'Über den Zaun', chance: clamp(5, 95, Math.round(V.zaun.basis + V.zaun.proStaerke * (S.spieler.werte.muskel - 20) + (S.spieler.koerperstufe === 1 ? 10 : 0) + km.flucht)), wirkung: [V.zaun.erfolg, V.zaun.fehl, 0], kosten: V.zaun.ausdauer, skill: 'fitness' });
      }
      opts.push({ text: 'Durch Hinterhof & Läden', chance: clamp(5, 95, V.hinterhof.basis + V.hinterhof.proSchleichen * (sim.skillLvl('schleichen') - st) + sim.wetterFx().schleichen), wirkung: [V.hinterhof.erfolg, V.hinterhof.fehl, 0], kosten: V.hinterhof.ausdauer, skill: 'schleichen' });
      if (U.zeugen >= 4) opts.push({ text: 'In der Menge untertauchen', chance: clamp(5, 95, V.menge.basis + V.menge.proSchleichen * sim.skillLvl('schleichen')), wirkung: [V.menge.erfolg, V.menge.fehl, 0], skill: 'schleichen' });
      if (zust.D >= V.verstecken.dMin) opts.push({ text: 'Verstecken', chance: clamp(5, 95, V.verstecken.basis + V.verstecken.proD * zust.D + V.verstecken.proSchleichen * sim.skillLvl('schleichen')), versteck: true, skill: 'schleichen' });
    }
    const optionen = opts.map(o => ({ text: o.text, chance: o.chance, onWahl: () => zug(o) }));
    optionen.push({ text: 'Aufgeben', onWahl: () => festnahme('Du bleibst stehen. Ein Beamter japst: „Na endlich.“', onEnde, V.aufgebenStrafe) });
    ui.szene({ titel: typ === 'auto' ? 'Verfolgungsjagd!' : 'Fußflucht!', kat: 'FA', bild: auto ? carSVG(auto.typ, auto.farbe) : null, autoTyp: auto?.typ,
      text: (zust.log[zust.log.length - 1] || T(rpick(rand, typ === 'auto' ? D.texts.fahndung.verfolgungAuto : D.texts.fahndung.verfolgungFuss))),
      leisten: [{ label: 'Abstand', wert: zust.D, max: V.ziel, farbe: zust.D >= 6 ? '#3ddc84' : zust.D >= 3 ? '#ffd23f' : '#ff4b5c' }, { label: 'Runde', text: (zust.runde + 1) + '/' + V.maxRunden }, { label: 'Fahndung', text: '★'.repeat(st) }].concat(auto ? [{ label: 'Zustand', text: auto.zustand + ' %' }] : [{ label: 'Ausdauer', text: Math.round(S.spieler.werte.ausdauer) + '' }]),
      optionen });
  };
  const zug = (o) => {
    zust.runde++; sim.zeitVergeht(V.smProRunde); sim.addFP(V.fpProRunde, { roh: true });
    if (o.kosten) sim.addWert('ausdauer', -o.kosten);
    const r = sim.wuerfle(o.chance, o.skill === 'fitness' ? null : o.skill, 4);
    if (o.versteck) {
      if (r.ok) return entkommen('Du tauchst ab. Die Sirenen fahren vorbei. Einmal. Zweimal. Dann Stille.');
      zust.D += V.verstecken.fehl; zust.log.push('Sie haben dich fast. Ein Hund bellt dein Versteck an.');
    } else if (r.ok) { zust.D += o.wirkung[0]; zust.log.push(rpick(rand, [(zust.modus === 'fuss' ? 'Du ziehst davon. Hinter dir wird das Blaulicht kleiner.' : 'Du ziehst davon. Im Rückspiegel wird das Blaulicht kleiner.'), 'Knapp! Aber der Abstand wächst.', (zust.modus === 'fuss' ? 'Du tauchst kurz unter. Sie suchen die falsche Kapuze.' : 'Ein Stunt wie im Film. Nur ohne Versicherung.')])); }
    else {
      zust.D += o.wirkung[1];
      if (auto && o.wirkung[2]) auto.zustand = Math.max(0, auto.zustand + o.wirkung[2]);
      if (auto && o.crashZ) auto.zustand = Math.max(0, auto.zustand + o.crashZ);
      zust.log.push(rpick(rand, ['Mist! Sie kommen näher.', 'Eine Mülltonne fliegt. Leider in deine Richtung.', 'Du verlierst Zeit. Die Polizei nicht.']));
      if (auto && (r.kritFehl || auto.zustand <= 0)) { auto.zustand = Math.max(0, auto.zustand); zust.log.push('CRASH! Das Auto ist hin. Raus und rennen!'); typ = 'fuss'; zust.D = 2; auto.ort = { edge: S.pos.edge, t: S.pos.t }; auto = null; }
    }
    if (zust.D >= V.ziel) return entkommen('Abgehängt! Die Sirenen verlieren sich in der Stadt.');
    if (zust.D <= 0) return festnahme('Sie haben dich. Ein Beamter drückt dich auf die Motorhaube.', onEnde);
    if (zust.runde >= V.maxRunden) { if (zust.D >= 5) return entkommen('Die Polizei bricht ab. Zu viel Papierkram.'); return festnahme('Am Ende fehlt dir die Puste. Gestellt.', onEnde); }
    runde();
  };
  const entkommen = (text) => {
    const neu = nachbarPos(typ === 'auto' ? 900 : 350); S.pos = neu;
    if (auto) auto.ort = { edge: neu.edge, t: neu.t };
    S.fahndung.mengeBis = S.t + 30; sim.addXP(typ === 'auto' ? 'fahren' : 'schleichen', 40);
    ui.ergebnis('Entkommen!', text + ' Tauch jetzt ab: raus aus dem roten Kreis oder ins Versteck.', true, () => { nachAktion(0, { kein: true }); onEnde && onEnde('entkommen'); });
  };
  runde();
}
export function festnahme(text, onEnde, strafeExtra = 0) {
  sfx('verhaftet', { duck: true });
  const st = Math.max(1, sim.sterne()), F = B().festnahme, p = S.spieler;
  const bargeldVerlust = Math.round(p.bargeld * Math.min(F.bargeldMax, F.bargeldBasis + F.bargeldProStern * st + strafeExtra));
  p.bargeld -= bargeldVerlust;
  const weg = [];
  // Werkzeuge und Story-Gegenstände bleiben (sonst Sackgasse, Abnahmetest 94 B1)
  for (const id of Object.keys(S.inventar)) if (D.item[id]?.illegal && !D.item[id].story && D.item[id].typ !== 'werkzeug') { weg.push(D.item[id].name); delete S.inventar[id]; }
  O.aufraeumen();
  const heiss = S.autos.filter(a => a.gestohlen && a.ort?.edge === S.pos.edge && !a.ort.garage);
  heiss.forEach(a => { S.autos.splice(S.autos.indexOf(a), 1); weg.push(autoName(a)); });
  p.vorstrafen++; p.strafregister += st * F.registerProStern + Math.round(S.fahndung.fp / F.registerFPTeiler);
  // Knast-Deckel je Akt (Akt 1: höchstens 1 Tag – die 7-Tage-Frist soll nicht an einer Festnahme hängen)
  const tageMax = F.knastMaxTageProAkt?.[String(M.akt())];
  const tage = Math.min(tageMax ?? 99, Math.ceil(st * (1 + p.vorstrafen / 5) * (1 + p.strafregister / 200)));
  const kaution = Math.round(F.kautionBasis * st * st * (1 + F.kautionVorstrafe * p.vorstrafen));
  S.fahndung = { fp: 0, kreis: null, tarnung: 0, tarnArten: [], letzteSicht: null }; S.statistik.festnahmen++;
  const raus = (zeitText) => { const o = D.place.get(F.freilassungOrt); S.pos = { edge: o.abschnitt, t: o.t, ort: o.id }; ui.ergebnis('Frei', zeitText + ' Die Fähre spuckt dich am Kai aus. Die Möwen lachen.', true, () => { nachAktion(0, { kein: true }); onEnde && onEnde('knast'); }); };
  const info = `${text} Weg: ${sim.geldText(bargeldVerlust)} Bargeld${weg.length ? ', ' + weg.join(', ') : ''}. Vorstrafen: ${p.vorstrafen}.`;
  // Hintergrund sofort aktualisieren: Geld, Sterne, beschlagnahmtes Auto, Reiseleiste (Abnahme 96)
  S._sterne = 0; ui.reiseEnde?.(); ui.refresh();
  ui.szene({ titel: 'Festgenommen', kat: 'FA', text: info, optionen: [
    { text: `Kaution zahlen (${sim.geldText(kaution)}, nur Konto)`, disabled: p.konto < kaution, grund: 'Konto reicht nicht', onWahl: () => { p.konto -= kaution; sim.zeitVergeht(180); raus('Drei Stunden Papierkram. Dann bist du draußen.'); } },
    { text: `Absitzen (${tage} ${tage === 1 ? 'Tag' : 'Tage'} Möweninsel)`, onWahl: () => knast(tage, raus) },
  ] });
  save();
}
function knast(tage, raus) {
  let i = 0; const texte = D.texts.knast;
  const weiter = () => {
    if (i < texte.length) { const t = texte[i++]; ui.szene({ titel: 'JVA Möweninsel', kat: 'FA', text: t, optionen: [{ text: i < texte.length ? 'Weiter' : 'Zeit absitzen', onWahl: weiter }] }); return; }
    S.t += tage * 1440; S.spieler.werte.muskel = Math.min(100, S.spieler.werte.muskel + B().festnahme.knastMuskelProTag * tage);
    S.spieler.werte.hunger = Math.max(S.spieler.werte.hunger, 50); S.spieler.werte.schlaf = Math.max(S.spieler.werte.schlaf, 70);
    raus(`${tage} ${tage === 1 ? 'Tag' : 'Tage'} später.`);
  };
  weiter();
}

// ======================= Reisen =======================
export function reiseModi() {
  const m = ['fuss']; if (hatItem('fahrrad_z01') || hatItem('flitzr_app')) m.push('rad'); m.push('bus');
  if (S.autos.some(a => a.ort?.edge === S.pos.edge && !a.ort.garage && a.zustand > 0)) m.push('auto');
  return m;
}
export function planeReise(ziel, mode, opt = {}) {
  if (mode === 'bus') return busFahrt(S.pos, ziel);
  const car = mode === 'auto' ? autoHier(true) : null;
  if (mode === 'auto' && !car) return null;
  if (car) S.aktAuto = car.uid;
  if (mode === 'rad' && !hatItem('fahrrad_z01') && hatItem('flitzr_app')) { const r = route(S.pos, ziel, 'rad', {}); if (r) r.flitzr = true; return r; }
  const r = route(S.pos, ziel, mode, { car, unauffaellig: opt.unauffaellig });
  if (r) r.car = car;
  return r;
}
// Echte Reisedauer (Martin 10.12.): hängt an der Spielzeit der Route → zu Fuß lang, Rad schneller, Auto/Sportwagen deutlich schneller
export function reiseEchtSek(r) { const A = B().bewegung.animation; return clamp(A.min, A.max, r.sm * A.proSM); }
let reiseLaeuft = false;
export const istUnterwegs = () => reiseLaeuft;
export async function reiseZu(ziel, mode, opt = {}) {
  if (reiseLaeuft || S.jobs.aktiv) return;
  const r = planeReise(ziel, mode, opt);
  if (!r) return ui.toast(mode === 'auto' ? 'Kein Auto hier.' : 'Kein Weg gefunden.', 'schlecht');
  if (mode === 'bus') { if (!sim.bezahle(B().bewegung.modi.bus.preis)) return ui.toast('Kein Geld fürs Busticket.', 'schlecht'); ui.geldFlug(-B().bewegung.modi.bus.preis); }
  reiseLaeuft = true; ui.reiseStart(r);
  sfx(mode === 'auto' ? motorSfx(r.car) : mode === 'bus' ? 'tuer' : mode === 'rad' ? 'tap' : 'schritte');
  if (mode === 'auto') AK.radioSnippet();
  // Wunsch 54: betrunken am Steuer fällt auf (Schlangenlinien → Fahndung), aber kein Game Over
  if (mode === 'auto' && (S.spieler.rausch || 0) >= 1) { const r2 = sim.addFP(15 * S.spieler.rausch); ui.toast('Du fährst Schlangenlinien. Ein Anwohner notiert dein Kennzeichen.' + (r2.nach > r2.vorher ? ' Fahndung ' + '★'.repeat(r2.nach) + '!' : ''), 'schlecht'); }
  try {
    // Unterwegs-Ereignis (GDD 4.5)
    const km = r.meter / 1000, U = B().bewegung.unterwegs, st = sim.sterne();
    const d = sim.aktStadtteil();
    const pkm = (U.basis[mode] || 0.03) * (U.stadtteil[d.id] || 1) * sim.phase().event * sim.wetterFx().fuss * (1 + U.proStern * st);
    const P = 1 - Math.pow(1 - pkm, km);
    // Kanten im Suchkreis zählen
    let imKreis = 0; for (const k of r.kanten) { const a = D.node.get(k.edge.von), b = D.node.get(k.edge.nach); if (sim.imKreis((a.x + b.x) / 2, (a.y + b.y) / 2)) imKreis++; }
    const pSicht = st ? 1 - Math.pow(1 - sim.sichtChance({}), Math.min(4, imKreis)) : 0;
    let ereignis = null;
    if (pSicht > 0 && rand() < pSicht) ereignis = { id: 'uw_sichtung' };
    else if (rand() < P) ereignis = waehleUnterwegs(mode, r);
    // GPS-Ortung beim Fahren eines gemeldeten Autos
    if (!ereignis && mode === 'auto' && r.car?.gps_aktiv && r.car.gemeldet && rand() < B().autos.gps.sichtungP) { sim.addFP(B().autos.gps.fp); ereignis = { id: 'uw_sichtung' }; }
    const stopAt = ereignis ? 0.35 + rand() * 0.4 : 1;
    const dauerMs = reiseEchtSek(r) * 1000;
    await ui.animiere(r.punkte, dauerMs, stopAt);
    // Position am Stopp
    const teilSM = Math.max(1, Math.round(r.sm * stopAt));
    const zwischen = stopAt < 1 ? posAufRoute(r, stopAt) : ziel;
    bewegt(r, stopAt, zwischen);
    behandleEvents(sim.zeitVergeht(teilSM, { koerperlich: false }));
    if (ereignis) {
      const fertigWeiter = await unterwegsEreignis(ereignis, r, mode);
      if (fertigWeiter) {
        const rest = planeReise(ziel, mode === 'bus' ? 'fuss' : mode, opt) || r;
        ui.reiseStart(rest);
        await ui.animiere(rest.punkte, dauerMs * (1 - stopAt), 1);
        bewegt(rest, 1, ziel);
        behandleEvents(sim.zeitVergeht(Math.max(1, r.sm - teilSM)));
      } else { reiseLaeuft = false; ui.reiseEnde(); ui.refresh(); save(); return; }
    }
    S.pos = { edge: ziel.edge, t: ziel.t, ort: ziel.ort || null };
    if (r.car) r.car.ort = { edge: ziel.edge, t: ziel.t };
    reiseLaeuft = false; ui.reiseEnde();
    betreten();
  } catch (e) { reiseLaeuft = false; ui.reiseEnde(); throw e; }
}
function bewegt(r, f, pos) {
  const km = r.meter / 1000 * f;
  if (r.mode === 'fuss') { S.spieler.tag.kmFuss += km; sim.addWert('ausdauer', -B().bewegung.modi.fuss.ausdauerProKm * km); sim.addWert('hunger', -0.3 * km * 4); }
  if (r.mode === 'rad') { S.spieler.tag.kmFuss += km * 0.5; S.spieler.werte.fitness = Math.min(100, S.spieler.werte.fitness + B().bewegung.modi.rad.fitnessProKm * km); }
  if (r.mode === 'auto' && r.car) { sim.addXP('fahren', Math.round(km * 6)); const sprit = Math.round(km * B().bewegung.modi.auto.spritProKm); if (sprit) sim.bezahle(Math.min(sprit, sim.geldGesamt())); }
  if (r.mode === 'bus') S.spieler.tag.kmFuss += (r.fussMeter || 0) / 1000 * f;
  S.pos = { edge: pos.edge, t: pos.t, ort: pos.ort || null };
  if (r.car) r.car.ort = { edge: pos.edge, t: pos.t };
}
function posAufRoute(r, f) {
  const ziel = r.meter * f; let acc = 0;
  for (const k of r.kanten) { if (acc + k.meter >= ziel) return { edge: k.edge.id, t: 0.5 }; acc += k.meter; }
  const k = r.kanten[r.kanten.length - 1]; return { edge: k.edge.id, t: 0.5 };
}
function waehleUnterwegs(mode, r) {
  const st = sim.sterne(), heiss = r.car && r.car.hitze >= 50;
  const sys = D.events.system.filter(e => e.modi.includes(mode) && (!e.nacht || sim.istNacht()) && (!e.nurFahndung || st > 0)).map(e => ({ ...e, gewicht: (e.gewicht + (e.proStern || 0) * st) * (e.id === 'uw_kontrolle' && heiss ? e.heissFaktor : 1) }));
  const ctx = standort();
  // Fahrzeug passend (Abnahmetest 94): Scooter-Ereignisse nur auf dem Flitzr, Ketten-/Rad-Ereignisse nur auf dem echten Rad;
  // während eines Zeitlimits (Pizza, Lieferung) keine Pannen, die die Mission sinnlos ausbremsen
  const scooter = !!r.flitzr, zeitdruck = M.laufendeTimer().length > 0;
  const fahrzeugOk = e => { if (mode !== 'rad') return true; const t = e.titel + ' ' + e.bloecke.join(' '); if (/Scooter|Akku/.test(t) && !scooter) return false; if (/Kette|Hollandrad|Fahrrad/.test(t) && scooter) return false; return true; };
  const pannenfrei = e => !zeitdruck || !/Akku leer|Kette ab|Panne/.test(e.titel);
  const imp = D.events.unterwegs.filter(e => e.modi.includes(mode) && !e.sonderBed && !e.nurSkate && fahrzeugOk(e) && pannenfrei(e) && evPasst(e, { ...ctx, ort: null }, false)).map(e => ({ ...e, typ: 'ev', gewicht: e.gewicht * 0.6 * [1, 0.35, 0.15, 0.08][Math.min(3, S.ereignisse.anzahl[e.id] || 0)] }));
  return rweighted(rand, [...sys, ...imp]);
}
// Rückgabe true = Reise fortsetzen
function unterwegsEreignis(ev, r, mode) {
  return new Promise(res => {
    if (ev.typ === 'ev') { const e = D.events.unterwegs.find(x => x.id === ev.id); return ereignisSzene({ ...e, typ: 'unterwegs' }, null, (weiter = true) => res(weiter !== false)); }
    const def = D.events.system.find(e => e.id === ev.id) || ev;
    const weiter = () => { ui.schliesseSzene(); res(true); };
    if (def.event) { const e = D.event.get(def.event); if (e) return ereignisSzene(e, null, () => res(true)); }
    switch (def.handler) {
      case 'sichtung': sfx('sirene', { duck: true }); return gesichtet(B().verfolgung.startFern, (erg) => res(false));
      case 'satire': return ui.szene({ titel: 'Unterwegs', text: rpick(rand, D.events.satireUnterwegs), optionen: [{ text: 'Weiter', onWahl: weiter }] });
      case 'fund': { const f = rpick(rand, D.events.fundUnterwegs); let t = f.text; if (f.geld) { const v = rint(rand, f.geld[0], f.geld[1]); sim.erhalte(v); t += ' +' + sim.geldText(v); } if (f.item) gibItem(f.item, 1); sfx('muenzen'); return ui.szene({ titel: 'Fund', text: t, kat: 'gut', optionen: [{ text: 'Einstecken & weiter', onWahl: weiter }] }); }
      case 'kontrolleur': return ui.szene({ titel: def.titel, text: def.text, optionen: [{ text: 'Ticket zeigen', onWahl: weiter }] });
      case 'blech': {
        const dz = rint(rand, 5, 20); r.car.zustand = Math.max(1, r.car.zustand - dz); sfx('glas');
        return ui.szene({ titel: def.titel, text: def.text + ` Zustand −${dz} %. Der andere Fahrer steigt aus.`, bild: carSVG(r.car.typ, r.car.farbe), autoTyp: r.car.typ, optionen: [
          { text: 'Zahlen (40)', disabled: sim.geldGesamt() < 40, onWahl: () => { sim.bezahle(40); weiter(); } },
          { text: 'Abhauen (Unfallflucht)', onWahl: () => { const x = sim.addFP(40); r.car.hitze = Math.min(100, r.car.hitze + 10); const kl = D.atmo.klatschr.find(k => k.id === 'KL-40'); if (kl) post(kl.von, kl.text.replace('{auto}', autoName(r.car)).replace('{strasse}', sim.aktEdge().strasse).replace('{viertel}', sim.aktStadtteil().name)); if (x.nach > x.vorher) { ui.schliesseSzene(); return gesichtet(B().verfolgung.startGesehen, () => res(false)); } weiter(); } }] });
      }
      case 'kontrolle': {
        const st = sim.sterne(), heiss = r.car?.gestohlen;
        const ch = sim.checkChance('reden', 4 + 2 * st + (heiss ? 2 : 0)); sfx('sireneKurz');
        return ui.szene({ titel: def.titel, kat: 'FA', text: def.text + (heiss ? ' Das Auto ist geklaut. Nur so als Info.' : ''), bild: r.car ? carSVG(r.car.typ, r.car.farbe) : null, autoTyp: r.car?.typ, optionen: [
          { text: 'Rauslabern', chance: ch, sub: 'Reden', onWahl: () => { const x = sim.wuerfle(ch, 'reden', 4); if (x.ok) { ui.ergebnis(def.titel, '„Schönen Tag noch.“ Der Beamte tippt an die Mütze. Puh.', true, () => res(true)); } else { sim.addFP(heiss ? 60 : 30); ui.schliesseSzene(); gesichtet(B().verfolgung.startGesehen, () => res(false)); } } },
          { text: 'Gas geben!', onWahl: () => { sim.addFP(50); ui.schliesseSzene(); verfolgung('auto', B().verfolgung.startGesehen, r.car, () => res(false)); } }] });
      }
    }
    weiter();
  });
}
export function betreten() {
  const st = standort();
  questEvent('ortErreichen', { ort: st.ort?.id });
  nachAktion(0, { kein: false });
}

// ======================= Schichtjobs =======================
export function jobRang(id) { const h = S.jobs.stunden[id] || 0, g = B().jobs.rangGrenzenStd; let r = 1; for (const x of g) if (h >= x) r++; return r; }
export function jobDauer(id, min, opts = {}) {
  const J = B().jobs; let f = 1;
  if (opts.tutorial) return opts.turbo ? 1500 : J.tutorialMs;
  if (id === 'pizza' && hatItem('fahrrad_z01')) f *= J.beschleuniger.rad;
  f *= 1 - J.rangTempo * (jobRang(id) - 1);
  if (opts.energy) f *= J.beschleuniger.energy;
  if (opts.turbo) f *= J.beschleuniger.turbo;
  f = Math.max(J.minimumDauer, f);
  return Math.round(min * 60000 * f * (J.echtFaktor ?? 1)); // echtFaktor: Echtminuten je Spielminute (balance.json)
}
export function jobSperre(id) {
  const job = B().jobs.liste[id];
  if (job.voraussetzung.muskel && S.spieler.werte.muskel < job.voraussetzung.muskel) return `Gesine: „Mit den Ärmchen? Komm wieder mit Stärke ${job.voraussetzung.muskel}.“ (Du hast ${Math.floor(S.spieler.werte.muskel)}. Training im Eisenkeller hilft.)`;
  if (sim.sterne() > 0) return 'Mit Fahndung nimmt dich keiner. Erst abtauchen.';
  return null;
}
export function jobStarten(id, min, opts = {}) {
  const job = B().jobs.liste[id];
  const sp = jobSperre(id); if (sp) return sp;
  if (opts.energy) { if (!hatItem('energy')) return 'Kein Stierblut Energy im Rucksack.'; gibItem('energy', -1); sim.essen('energy'); }
  if (opts.turbo) { if (!hatItem('turbo_ticket')) return 'Kein Turbo-Ticket.'; gibItem('turbo_ticket', -1); }
  S.jobs.aktiv = { id, start: Date.now(), dauerEcht: jobDauer(id, min, opts), nennMin: min, energy: !!opts.energy, turbo: !!opts.turbo, tutorial: !!opts.tutorial };
  save(true); ui.refresh();
  return null;
}
export function jobStatus() { const a = S.jobs.aktiv; if (!a) return null; const el = Date.now() - a.start; return { ...a, rest: Math.max(0, a.dauerEcht - el), anteil: Math.min(1, el / a.dauerEcht), fertig: el >= a.dauerEcht }; }
export function jobAbschliessen(abbruch = false, offline = false) {
  const a = S.jobs.aktiv; if (!a) return null;
  const J = B().jobs, job = J.liste[a.id], st = jobStatus();
  const anteil = abbruch ? st.anteil : 1;
  const nennMin = Math.round(a.nennMin * anteil);
  const std = nennMin / 60;
  const lf = (J.schichten.find(s => s.min === a.nennMin) || { faktor: 1 }).faktor;
  const rang = jobRang(a.id);
  const tg = job.trinkgeld[0] + (job.trinkgeld[1] - job.trinkgeld[0]) * rand() * (0.6 + 0.04 * sim.skillLvl('reden'));
  let lohn = Math.round((job.stundenlohn * std * lf * (1 + J.rangBonus * (rang - 1)) + tg * std) * (abbruch ? J.abbruchFaktor : 1));
  S.jobs.aktiv = null;
  // Spieluhr springt um die Nenn-Schichtdauer, Verbrauch über Nenn-Länge
  const ev = sim.zeitVergeht(nennMin, { koerperlich: !!job.koerperlich });
  sim.addWert('ausdauer', (job.verbrauch.ausdauer || 0) * std); sim.addWert('hunger', (job.verbrauch.hunger || 0) * std);
  if (job.muskelProStd) S.spieler.werte.muskel = Math.min(100, S.spieler.werte.muskel + job.muskelProStd * std);
  sim.erhalte(lohn, 'konto');
  S.jobs.stunden[a.id] = (S.jobs.stunden[a.id] || 0) + std;
  if (job.xp) for (const [k, v] of Object.entries(job.xp)) sim.addXP(k, v * std);
  const neuRang = jobRang(a.id);
  const gags = a.id === 'pizza' ? ['Ein Kunde wollte Ananas. Du hast ihn ignoriert. Paolo wäre stolz.', 'Eine Möwe hat eine Margherita gekapert. Paolo zieht es dir nicht ab. Diesmal.', 'In Betonia war der Fahrstuhl kaputt. 16 Stockwerke. Trinkgeld: ein halber Kiosk-Riegel.', 'Ein Kunde hat mit Kerne-Tüte bezahlt. Paolo hat sie angenommen.'] : ['Gesine hat dich „brauchbar“ genannt. Höchstes Lob am Kai.', 'Ein Container roch nach Parmesan. Du hast nichts gesehen.'];
  questEvent('jobSchicht', { job: a.id });
  if (!abbruch && a.id === 'hafen') S.ruf.F05 = (S.ruf.F05 || 0) + 0.2 * std;
  const zeilen = [`${job.name}: ${fmtDauer(nennMin)} Schicht${abbruch ? ' (abgebrochen)' : ''}.`, `Lohn aufs Konto: +${sim.geldText(lohn)}.`, rpick(rand, gags)];
  if (neuRang > rang) zeilen.push(`Job-Rang ${neuRang}! Mehr Lohn, schnellere Schichten.`);
  save(true);
  return { zeilen: zeilen.slice(0, B().offline.willkommenMaxZeilen), lohn, ev, offline, job: a.id, tutorial: a.tutorial };
}

// ======================= Quests (→ mission.js) =======================
export function aktiveQuestZiele() { return M.kartenZiele().map(x => x.ort); }
export function kartenZieleDetail() { return M.kartenZiele(); }
export function questEvent(typ, data = {}) { M.zielEvent(typ, data); }
// Gibt dem Spieler ein Auto am aktuellen Standort (Story-Autos, z. B. Ladanov in H1-02)
export function gibAuto(typId, farbe, gestohlen = true) {
  const t = D.carType.get(typId) || D.carType.get('A01');
  S.autoZaehler++;
  const neu = { uid: 'car_' + String(S.autoZaehler).padStart(5, '0'), typ: t.id, farbe: farbe && D.farbe[farbe] ? farbe : t.farben[0], zustand: 60, hitze: gestohlen ? 15 : 0, gps_aktiv: false, gestohlen, geklautT: S.t, gemeldet: false, kennzeichen: kennz(), ort: { edge: S.pos.edge, t: S.pos.t } };
  S.autos.push(neu); S.aktAuto = neu.uid; if (gestohlen) S.statistik.autosGeklaut++;
  return neu;
}
export function taeglich(id) {
  if (S.taeglich.tag !== sim.tag()) S.taeglich = { tag: sim.tag(), erledigt: {} };
  if (S.taeglich.erledigt[id]) return;
  const t = D.quests.taeglich.find(x => x.id === id); if (!t) return;
  S.taeglich.erledigt[id] = true; sim.erhalte(t.belohnung, 'konto');
  ui.toast(`Tagesauftrag „${t.text}“ erledigt: +${sim.geldText(t.belohnung)} aufs Konto.`, 'gut');
}
