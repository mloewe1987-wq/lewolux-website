// Simulation: Uhr, Phasen, Wetter, Körper, Skills, Checks, Geld, Fahndungs-Grundlagen
import { D, edgePoint } from './data.js';
import { S, roll, rand } from './state.js';
import { clamp, pad2, rngFrom } from './util.js';

// ---------- Zeit ----------
export const tag = (t = S.t) => Math.floor(t / 1440) + 1;
export const minOfDay = (t = S.t) => ((t % 1440) + 1440) % 1440;
export const stunde = (t = S.t) => Math.floor(minOfDay(t) / 60);
export const wochentag = (t = S.t) => (tag(t) - 1) % 7; // 0 = Mo
export const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const uhrText = (t = S.t) => pad2(stunde(t)) + ':' + pad2(minOfDay(t) % 60);
export function phaseId(t = S.t) { const h = stunde(t); if (h >= 6 && h < 10) return 'morgen'; if (h >= 10 && h < 17) return 'tag'; if (h >= 17 && h < 22) return 'abend'; if (h >= 22 || h < 2) return 'nacht'; return 'tiefnacht'; }
export const phase = (t = S.t) => D.B.phasen.find(p => p.id === phaseId(t));
export const istNacht = (t = S.t) => ['nacht', 'tiefnacht'].includes(phaseId(t));
export const wetterFx = () => D.B.wetter.wirkung[S.wetter];

export function istOffen(ort, t = S.t) {
  const o = ort.oeffnung; if (!o || o.immer) return true;
  const h = stunde(t), wd = wochentag(t), prev = (wd + 6) % 7;
  if (o.bis > o.von) return o.tage.includes(wd) && h >= o.von && h < o.bis;
  // über Mitternacht
  return (o.tage.includes(wd) && h >= o.von) || (o.tage.includes(prev) && h < o.bis);
}
export function oeffnungText(ort) {
  const o = ort.oeffnung; if (!o || o.immer) return 'immer offen';
  if (istOffen(ort)) return 'offen bis ' + (o.bis % 24) + ' Uhr';
  return 'zu · ' + o.text;
}

// ---------- Ort / Position ----------
export const posXY = (p = S.pos) => edgePoint(p.edge, p.t);
export const aktEdge = () => D.edge.get(S.pos.edge);
export const aktOrt = () => S.pos.ort ? D.place.get(S.pos.ort) : null;
export const aktStadtteil = () => D.district.get(aktOrt()?.stadtteil || aktEdge().stadtteil);

// ---------- Körper ----------
const W = () => S.spieler.werte;
export function koerperMods(st = S.spieler.koerperstufe) { return D.B.werte.koerperMods[st]; }
export const ausdauerMax = () => Math.round(D.B.werte.ausdauerMax.basis + D.B.werte.ausdauerMax.proFitness * W().fitness + koerperMods().ausdauerMax);
export const gewicht = () => +(S.spieler.basisGewicht + W().fett + 0.15 * (W().muskel - 15)).toFixed(1);
function stufeRoh(F, M) {
  if (F > 14) return 5;
  if ((M >= 45 && F <= 8) || (M >= 55 && F <= 14)) return 4;
  if (F <= -5 && M < 40) return 1;
  if (F <= 4) return 2;
  return 3;
}
export function stufeBerechnen() {
  const F = W().fett, M = W().muskel, h = D.B.werte.hysterese, cur = S.spieler.koerperstufe;
  const c = stufeRoh(F, M); if (c === cur) return cur;
  const stabil = [stufeRoh(F + h.kg, M), stufeRoh(F - h.kg, M), stufeRoh(F, M + h.punkte), stufeRoh(F, M - h.punkte)].every(x => x === c);
  return stabil ? c : cur;
}
export const stufeName = (st = S.spieler.koerperstufe) => D.B.werte.koerperstufen[st - 1].name;
export function zustaende() {
  const w = W(), out = [];
  if (w.hunger <= 0) out.push(['Am Verhungern', 'rot']); else if (w.hunger < 20) out.push(['Hungrig', 'gelb']); else if (w.hunger > 80) out.push(['Satt', 'gruen']);
  if (w.schlaf < 10) out.push(['Erschöpft', 'rot']); else if (w.schlaf < 25) out.push(['Müde', 'gelb']);
  if (w.gesundheit < 30) out.push(['Angeschlagen', 'rot']);
  if (w.ausdauer < 10) out.push(['Platt', 'gelb']);
  if (S.spieler.rausch >= 0.5) out.push(['Betrunken ' + Math.ceil(S.spieler.rausch), 'gelb']);
  return out;
}
export function zustandMalus() {
  const w = W(), m = D.B.werte.mali; let x = 0;
  if (w.hunger <= 0) x += m.hunger0; else if (w.hunger < 20) x += m.hunger20;
  if (w.schlaf < 10) x += m.schlaf10; else if (w.schlaf < 25) x += m.schlaf25;
  if (w.gesundheit < 30) x += m.gesundheit30;
  return x;
}
export function setWert(feld, v) {
  const w = W();
  const max = feld === 'ausdauer' ? ausdauerMax() : 100;
  const min = feld === 'fett' ? D.B.werte.kalorien.fettMin : 0;
  w[feld] = clamp(min, feld === 'fett' ? D.B.werte.kalorien.fettMax : max, v);
}
export const addWert = (feld, d) => setWert(feld, W()[feld] + d);

// ---------- Skills ----------
export const skillName = id => ({ fitness: 'Fitness', staerke: 'Stärke', muskel: 'Stärke', ausdauer: 'Ausdauer', gesundheit: 'Gesundheit', glueck: 'Glück' }[id] || D.B.skills.liste.find(s => s.id === id)?.name || id);
export const xpFuer = L => Math.round(D.B.skills.xpFaktor * Math.pow(L, D.B.skills.xpExponent));
export function skillLvl(id) {
  if (id === 'fitness') return Math.max(1, Math.round(W().fitness / 10));
  if (id === 'staerke') return Math.max(1, Math.round(W().muskel / 10));
  return S.spieler.skills[id]?.lvl || 1;
}
export function addXP(id, amount) {
  const sk = S.spieler.skills[id]; if (!sk || amount <= 0) return null;
  sk.xp += Math.round(amount); let up = false;
  while (sk.lvl < D.B.skills.maxLevel && sk.xp >= xpFuer(sk.lvl)) { sk.xp -= xpFuer(sk.lvl); sk.lvl++; up = true; }
  return up ? sk.lvl : null;
}
// Universal-Check (GDD 6.3)
export function checkChance(skill, d, extra = 0) {
  const C = D.B.skills.check;
  let mods = zustandMalus() + extra;
  const km = koerperMods();
  if (skill === 'kaempfen') mods += km.kaempfen + (W().hunger > 80 ? D.B.werte.mali.sattBonus : 0);
  if (skill === 'schleichen') mods += km.schleichen + wetterFx().schleichen;
  if (skill === 'reden') mods += km.reden;
  if (skill === 'fitness') mods += km.flucht;
  const r = S.spieler.rausch, st = r <= 0 ? 0 : Math.ceil(r);
  if (st) {
    if (skill === 'reden') mods += [5, 0, -10][st - 1] ?? -10;
    if (skill === 'fahren') mods += [-10, -20, -35][st - 1] ?? -35;
    if (skill === 'schleichen') mods += [-5, -15, -30][st - 1] ?? -30;
  }
  return clamp(C.min, C.max, Math.round(C.basis + C.proPunkt * (skillLvl(skill) - d) + mods));
}
export function wuerfle(chance, skill, d) {
  const C = D.B.skills.check, w = roll();
  const ok = w <= chance, krit = w <= C.kritErfolg && chance >= 5, kritFehl = w >= C.kritFehlschlag;
  let lvUp = null;
  if (skill && S.spieler.skills[skill]) {
    const E = krit ? D.B.skills.xpE.krit : ok ? D.B.skills.xpE.erfolg : D.B.skills.xpE.fehlschlag;
    let xp = D.B.skills.xpProD * Math.max(1, d) * E;
    if (d < skillLvl(skill) - D.B.skills.abschwaechungAb) xp *= D.B.skills.abschwaechung;
    lvUp = addXP(skill, xp);
  }
  return { wurf: w, ok: ok && !kritFehl, krit: ok && krit, kritFehl, lvUp, chance };
}
export const check = (skill, d, extra = 0) => wuerfle(checkChance(skill, d, extra), skill, d);
export const chanceFarbe = c => c >= 70 ? 'gruen' : c >= 40 ? 'gelb' : 'rot';

// ---------- Geld ----------
export const waehrung = () => D.B.waehrungen.find(x => x.id === S?.settings?.waehrung) || D.B.waehrungen[0];
export function geldText(n) {
  const w = D.B.waehrungen.find(x => x.id === S?.settings?.waehrung) || D.B.waehrungen[0];
  const s = Math.round(n).toLocaleString('de-DE');
  return w.position === 'vor' ? w.symbol + ' ' + s : s + ' ' + w.symbol;
}
export const geldGesamt = () => S.spieler.bargeld + S.spieler.konto;
export function bezahle(n, topf = 'egal') {
  const p = S.spieler;
  if (topf === 'bar') { if (p.bargeld < n) return false; p.bargeld -= n; return true; }
  if (p.bargeld + p.konto < n) return false;
  const vonBar = Math.min(p.bargeld, n); p.bargeld -= vonBar; p.konto -= (n - vonBar); return true;
}
export function erhalte(n, topf = 'bar') { if (topf === 'konto') S.spieler.konto += Math.round(n); else S.spieler.bargeld += Math.round(n); }

// ---------- Fahndung (Grundlagen) ----------
export const FB = () => D.B.fahndung;
export function sterne(fp = S.fahndung.fp) { let s = 0; for (const st of FB().sterne) if (fp >= st.fp) s = st.s; return s; }
export const sternInfo = (s = sterne()) => FB().sterne.find(x => x.s === s);
export function addFP(basis, opt = {}) {
  const vorher = sterne();
  const pol = aktStadtteil().werte.polizei;
  const f = opt.roh ? 1 : Math.max(FB().stadtteilMin, pol / FB().stadtteilTeiler);
  S.fahndung.fp = clamp(0, FB().fpMax, S.fahndung.fp + Math.round(basis * f));
  const nach = sterne();
  if (nach > 0) { const p = posXY(); S.fahndung.kreis = { x: p.x, y: p.y }; }
  if (nach > vorher) { S.fahndung.tarnung = 0; S.fahndung.tarnArten = []; }
  return { vorher, nach };
}
export function imKreis(x, y) { const k = S.fahndung.kreis; const s = sterne(); if (!k || !s) return false; return Math.hypot(x - k.x, y - k.y) <= sternInfo(s).radius; }
export function sichtChance(ctx = {}) {
  const s = sterne(); if (!s) return 0;
  const info = sternInfo(s), d = aktStadtteil();
  const vf = Math.min(FB().vorstrafeMax, 1 + FB().vorstrafeSicht * S.spieler.vorstrafen);
  let p = info.sicht * (d.werte.polizei / 5) * phase().polizei * wetterFx().sicht * (1 - S.fahndung.tarnung) * vf;
  p -= skillLvl('schleichen') / 100;
  if (ctx.innen) p *= FB().innenFaktor;
  if (ctx.versteck === 'gross') p *= FB().versteckFaktor;
  if (ctx.versteck === 'klein') p *= FB().versteckKleinFaktor;
  if (S.fahndung.mengeBis && S.t < S.fahndung.mengeBis) p *= FB().mengeFaktor;
  return clamp(0, 0.95, p);
}

// ---------- Zeit voranschreiten lassen ----------
// opts: schlaf, koerperlich, kmFuss, versteck ('gross'|'klein'|'bude'), ctx
export function zeitVergeht(sm, opts = {}) {
  const ev = [];
  if (sm <= 0) return ev;
  const B = D.B.werte;
  let rest = sm;
  while (rest > 0) {
    const dt = Math.min(rest, 10 - (S.t % 10) || 10);
    const h = dt / 60, w = W();
    const r = opts.schlaf ? B.proStunde.schlaf : B.proStunde.wach;
    const vf = wetterFx().verbrauch || 1;
    let dh = r.hunger, ds = r.schlaf;
    if (opts.koerperlich) { dh = B.proStunde.koerperlich.hunger; ds = B.proStunde.koerperlich.schlaf; S.spieler.tag.stdKoerperlich += h; }
    w.hunger = clamp(0, 100, w.hunger + dh * h * vf);
    w.schlaf = clamp(0, 100, w.schlaf + ds * h * (ds < 0 ? vf : 1));
    if (w.hunger > B.proStunde.regenBedingung.hunger && w.schlaf > B.proStunde.regenBedingung.schlaf && !opts.koerperlich) setWert('ausdauer', w.ausdauer + r.ausdauer * h);
    if (w.hunger > B.proStunde.gesundBedingung.hunger && w.schlaf > B.proStunde.gesundBedingung.schlaf) setWert('gesundheit', w.gesundheit + r.gesundheit * h);
    if (w.hunger <= 0) setWert('gesundheit', w.gesundheit + B.proStunde.hungerNull * h);
    if (w.schlaf <= 0 && !opts.schlaf) setWert('gesundheit', w.gesundheit + B.proStunde.schlafNull * h);
    if (S.spieler.rausch > 0) S.spieler.rausch = Math.max(0, S.spieler.rausch - 0.5 * h);
    const vorher = S.t; S.t += dt; rest -= dt;
    if (S.spieler.crashAt && S.t >= S.spieler.crashAt) { S.spieler.crashAt = null; addWert('schlaf', -D.item.energy.wirkung.crash); ev.push({ typ: 'crash' }); }
    // Wetter alle 3 Spielstunden
    while (S.t - S.wetterAb >= D.B.wetter.wechselAlleMin) { S.wetterAb += D.B.wetter.wechselAlleMin; wetterWechsel(); ev.push({ typ: 'wetter' }); }
    // Fahndungs-Abbau pro 10 SM
    if (Math.floor(S.t / 10) !== Math.floor(vorher / 10)) fahndungAbbau(opts, ev);
    autoTick(dt, ev);
    // Abrechnung um 04:00
    const abr = B.abrechnungStunde * 60;
    if (Math.floor((S.t - abr) / 1440) !== Math.floor((vorher - abr) / 1440)) ev.push(...tagesAbrechnung());
  }
  if (W().gesundheit <= 0) ev.push({ typ: 'ko' });
  else if (W().schlaf <= 0 && !opts.schlaf) ev.push({ typ: 'ohnmacht' });
  return ev;
}
function wetterWechsel() {
  const Wt = D.B.wetter, row = Wt.markow[S.wetter]; let r = rand() * 100, i = 0;
  for (; i < row.length; i++) { r -= row[i]; if (r <= 0) break; }
  let n = Wt.zustaende[Math.min(i, row.length - 1)];
  const h = stunde(); if (n === 'nebel' && !(h >= Wt.nebelNurStunden[0] || h < Wt.nebelNurStunden[1])) n = 'bewoelkt';
  S.wetter = n;
}
function fahndungAbbau(opts, ev) {
  const s = sterne(); if (!s) return;
  const p = posXY(); const info = sternInfo(s);
  let abbau = info.abbau;
  if (imKreis(p.x, p.y)) abbau *= FB().imKreisAbbau;
  if (opts.versteck === 'gross' || opts.versteck === 'klein') abbau *= FB().versteckAbbau;
  if (opts.versteck === 'bude') abbau *= FB().eigeneBudeAbbau;
  S.fahndung.fp = Math.max(0, S.fahndung.fp - abbau);
  const n = sterne();
  if (n < s) ev.push({ typ: n === 0 ? 'fahndungWeg' : 'sterneRunter', sterne: n });
  if (n === 0) { S.fahndung.kreis = null; S.fahndung.tarnung = 0; S.fahndung.tarnArten = []; }
}
function autoTick(dt, ev) {
  const A = D.B.autos;
  for (const a of S.autos) {
    const inGarage = !!a.ort?.garage;
    a.hitze = Math.max(0, a.hitze - (inGarage ? A.hitzeAbbau.garage : A.hitzeAbbau.strasse) * dt / 60);
    if (a.gps_aktiv && a.gestohlen && a.geklautT != null && !a.gemeldet && S.t - a.geklautT >= A.gps.meldungNachMin) { a.gemeldet = true; ev.push({ typ: 'gpsGemeldet', uid: a.uid }); }
  }
}
// Kalorienbilanz, Muskel/Fitness-Abbau, Körperstufe (GDD 5.5/5.6)
export function tagesAbrechnung() {
  const p = S.spieler, w = p.werte, K = D.B.werte.kalorien, ev = [];
  const bedarf = K.grund + K.proStdKoerperlich * p.tag.stdKoerperlich + K.proKmFuss * p.tag.kmFuss;
  const bilanz = p.tag.kcal - bedarf;
  setWert('fett', w.fett + bilanz / K.kcalProKg);
  const heute = tag();
  if (heute - p.letztKraft > D.B.werte.muskel.abbauNachTagen) w.muskel = Math.max(0, w.muskel - D.B.werte.muskel.abbau);
  if (heute - p.letztCardio > D.B.werte.fitness.abbauNachTagen) w.fitness = Math.max(0, w.fitness - D.B.werte.fitness.abbau);
  const alt = p.koerperstufe; p.koerperstufe = stufeBerechnen();
  ev.push({ typ: 'bilanz', kcal: Math.round(p.tag.kcal), bedarf: Math.round(bedarf), fettDelta: +(bilanz / K.kcalProKg).toFixed(2), stufeAlt: alt, stufeNeu: p.koerperstufe });
  p.tag = { kcal: 0, kmFuss: 0, stdKoerperlich: 0, protein: false, kraft: 0 };
  p.letzteAbrechnung = heute;
  // Straßen-Risiko für geparkte eigene Autos
  for (const a of [...S.autos]) {
    if (a.ort?.garage || a.ort?.hinterhof) continue;
    const r = rngFrom(S.seed, 'strasse', a.uid, heute)();
    const d = D.edge.get(a.ort.edge)?.stadtteil;
    const kl = ['KAI', 'BET'].includes(d) ? D.B.autos.strasseRisikoProTag.zurueckgeklautKAIBET : D.B.autos.strasseRisikoProTag.zurueckgeklaut;
    if (r < kl) { S.autos.splice(S.autos.indexOf(a), 1); ev.push({ typ: 'autoWeg', text: 'Dein ' + D.carType.get(a.typ).name + ' wurde zurückgeklaut. San Moro gibt, San Moro nimmt.' }); }
  }
  // tägliche Aufträge zurücksetzen
  S.taeglich = { tag: heute, erledigt: {} };
  return ev;
}

export function essen(itemId) {
  const it = D.item[itemId]; const wi = it.wirkung || {}; const p = S.spieler;
  addWert('hunger', wi.hunger || 0);
  p.tag.kcal += wi.kcal || 0;
  if (wi.protein && W().hunger >= 40) p.tag.protein = true;
  if (wi.protein) p.tag.protein = true;
  if (wi.gesundheit) addWert('gesundheit', wi.gesundheit);
  if (wi.schlaf) {
    if (itemId === 'pastel') { if (p.kaffee.tag !== tag()) p.kaffee = { tag: tag(), n: 0 }; if (p.kaffee.n++ < 3) addWert('schlaf', wi.schlaf); }
    else addWert('schlaf', wi.schlaf);
  }
  if (wi.crash) p.crashAt = S.t + 180;
  if (wi.rausch) p.rausch = Math.min(3, p.rausch + wi.rausch);
  if (wi.risiko && rand() < wi.risiko) { addWert('gesundheit', -5); return 'Bauchgrummeln! Gesundheit −5.'; }
  return null;
}
