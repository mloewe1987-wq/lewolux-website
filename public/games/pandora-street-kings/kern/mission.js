// Missions-System (Kapitel 1): Szenen mit Ort-Trigger, Zeitfenster, Entscheidungen mit %-Chance, Skill-/Werte-Checks,
// Nahkampf, Erfolg/Misserfolg, Belohnungen, Flags/Story-Variablen, Freischaltungen, Gameplay-Ziele, Comic-Panels.
// Daten: data/missionen.json (gebaut aus tools/missionen/*.psk). Zustand: S.missionen[id] = { status, szene, vars, t0, seit }.
import { D } from './data.js';
import { S, roll, rand, save } from './state.js';
import { clamp, fill, rpick } from './util.js';
import * as sim from './sim.js';
import { V as ui } from './ansicht.js';
const comic = ui.comic; // Comic-Darstellung der Variante (setzeAnsicht füllt dieses Objekt)
import { PFAD, ortPfade, bild as ladeBild } from './assets.js';
import { ortSVG } from './art.js';
import { sfx, spieleMusik } from './audio.js';

let G = null; // wird beim Start gesetzt (Zyklen vermeiden)
export function verbinde(g) { G = g; }
const T = (t, extra = {}) => fill(t, { name: S.spieler.name, geschlecht: S.spieler.geschlecht, schuld: sim.geldText(schuld()), waehrung: sim.waehrung(), ...extra });
export const mission = id => D.mission.get(id);
export const zustand = id => S.missionen[id];
export const akt = () => S.akt ?? 0;
export const schuld = () => S.flags.schuld ?? 3000;
export const FRAKTION = { F01: 'Famiglia Calzone', F02: 'Roter Lotus', F03: 'Matrjoschkas', F04: 'Calaveras', F05: 'Hafenratten', F06: 'Rauchzeichen', F07: 'Rostige Ritter', F08: 'Konsortium', F09: 'Neonhaie', F10: 'Kleeblatt 44', F11: 'Polizei', polizei: 'Polizei' };
const NPC = { Pandolino: 'N30', Uwe: 'N32', 'Bahnhofs-Bernd': 'N33', 'Lack-Ludmila': 'N16', 'Coach Brutus': 'N17',
  "Käpt'n Hinnerk": 'hinnerk', 'Käpt’n Hinnerk': 'hinnerk', Hinnerk: 'hinnerk', 'Sugar Sascha': 'sascha', Sascha: 'sascha', 'Grizzly Gerd': 'gerd', Gerd: 'gerd', 'Scooter-Svenja': 'svenja', Svenja: 'svenja',
  'Enzo „Die Gabel“': 'enzo', Enzo: 'enzo', 'Lil Pfand': 'lilpfand', 'Don Vittorio': 'vittorio', Gesine: 'gesine', 'Babuschka Ljuba': 'ljuba', Babuschka: 'ljuba', 'Dima Dobrow': 'dima', Dima: 'dima',
  'Oleg „Kühlschrank“': 'oleg', Oleg: 'oleg', 'Türsteher Bolle': 'bolle', Bolle: 'bolle', 'Frau Formular': 'formular', Jörn: 'joern', 'Auch Jörn': 'auchjoern', Wassili: 'wassili',
  'Gong-Günther': 'guenther', '„Gong“ Günther': 'guenther', Günther: 'guenther', 'Hausmeister Hammer': 'hammer', 'Dona Fátima': 'fatima', 'Zöllner Zaster': 'zaster', Zaster: 'zaster',
  'Späti-Sahin': 'sahin', Sahin: 'sahin', 'Baran „Bizeps“': 'baran', Baran: 'baran', 'Nonna Pina': 'pina', 'Lady Kette': 'kette', 'Spanner-Sven': 'sven', Sven: 'sven', Bärbel: 'baerbel',
  'Zé Furtado': 'ze', 'Zé': 'ze', 'Herbergsmutter Grete': 'grete', Kostas: 'kostas',
  'Nonna Lucia': 'N43', Benny: 'N27', Earl: 'N28', Fiete: 'N04', Jojo: 'N03', Kalle: 'N01', 'Opa Kalle': 'N01', Möwenmann: 'N20', 'Der Möwenmann': 'N20', Paolo: 'N10', 'Pizza-Paolo': 'N10', Harry: 'N07', Adler: 'N06', 'Kommissarin Adler': 'N06', Raffke: 'N05', 'Kommissar Raffke': 'N05', Biggi: 'N21', Hildegard: 'N23', 'Oma Hildegard': 'N23', Brutus: 'N17', Ludmila: 'N16', Figaro: 'N19', 'Mama Ifeoma': 'N08', Tarik: 'N09', 'Siggi': 'N26', 'Smooth Siggi': 'N26', Knüller: 'N25', Chantal: 'N13' };

// ======================= Bedingungen =======================
const CMP = { '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '<': (a, b) => a < b, '=': (a, b) => String(a) === String(b) };
export function bed(b, mid) {
  const m = b.match(/^(!?)([a-zA-Z]+)(?::([\w\-.]+))?(?:(>=|<=|=|>|<)(.+))?$/);
  if (!m) { console.warn('Bedingung?', b); return true; }
  const [, nicht, art, arg, op, wertRoh] = m;
  const st = mid ? S.missionen[mid] : null;
  let v;
  switch (art) {
    case 'flag': v = S.flags[arg]; break;
    case 'var': v = st?.vars?.[arg] ?? 0; break;
    case 'item': v = S.inventar[arg] || 0; break;
    case 'geld': v = sim.geldGesamt(); break;
    case 'bar': v = S.spieler.bargeld; break;
    case 'timer': v = st?.t0 != null ? S.t - st.t0 : 0; break;
    case 'erledigt': v = S.missionen[arg]?.status === 'fertig' ? 1 : 0; break;
    case 'aktiv': v = S.missionen[arg]?.status === 'aktiv' ? 1 : 0; break;
    case 'ruf': v = S.ruf[arg] || 0; break;
    case 'wert': v = S.spieler.werte[arg] || 0; break;
    case 'skill': v = sim.skillLvl(arg); break;
    case 'sterne': v = sim.sterne(); break;
    case 'autoHier': v = S.autos.some(a => a.ort?.edge === S.pos.edge && !a.ort.garage) ? 1 : 0; break;
    case 'auto': v = S.autos.length; break;
    case 'frist': v = S.flags.frist_tag && sim.tag() > S.flags.frist_tag ? 1 : 0; break;
    case 'zahlbar': v = sim.geldGesamt() >= schuld() ? 1 : 0; break;
    case 'akt': v = akt(); break;
    case 'nacht': v = sim.istNacht() ? 1 : 0; break;
    case 'stunde': v = sim.stunde(); break;
    case 'tag': v = sim.tag(); break;
    case 'wochentag': v = sim.wochentag(); break;
    case 'weiblich': v = S.spieler.geschlecht === 'w' ? 1 : 0; break;
    case 'benny': v = S.flags.benny_loyal ?? 60; break;
    case 'kontakt': v = S.kontakte?.includes(arg) ? 1 : 0; break;
    default: console.warn('Bedingung unbekannt', b); v = 1;
  }
  let ok;
  if (op) { const w = isNaN(+wertRoh) ? wertRoh : +wertRoh; ok = CMP[op](typeof w === 'number' ? +(v ?? 0) : v, w); }
  else ok = !!v && v !== '0' && v !== 'nein';
  return nicht ? !ok : ok;
}
export const bedAlle = (liste, mid) => !liste || liste.every(b => bed(b, mid));
const bedText = b => {
  const m = b.match(/^(!?)(\w+)(?::([\w\-.]+))?(?:(>=|<=|=|>|<)(.+))?$/); if (!m) return b;
  const [, n, art, arg, op, w] = m;
  if (art === 'item') return (n ? 'Ohne ' : 'Braucht: ') + (D.item[arg]?.name || arg);
  if (art === 'geld' || art === 'bar') return 'Braucht ' + sim.geldText(+w);
  if (art === 'zahlbar') return 'Braucht ' + sim.geldText(schuld());
  if (art === 'ruf') return `Ruf ${FRAKTION[arg] || arg} ${op} ${w}`;
  if (art === 'autoHier') return 'Nur mit eigenem Auto hier';
  if (art === 'wert') return `${sim.skillName(arg === 'muskel' ? 'staerke' : arg)} ${op} ${w}`;
  if (art === 'erledigt') return 'Erst ' + (mission(arg)?.titel || arg);
  if (art === 'sterne') return n ? 'Nicht mit Fahndung' : 'Nur mit Fahndung';
  if (art === 'timer') return 'Zu spät';
  return 'Geht gerade nicht';
};

// ======================= Effekte =======================
// Liefert sichtbare Änderungen als Chips („+20 ₭“, „Ruf Hafenratten +5“ …)
export function wende(liste = [], mid = null) {
  const chips = [];
  for (const roh of liste) {
    const e = roh.trim(); let m;
    const st = mid ? S.missionen[mid] : null;
    if ((m = e.match(/^(geld|konto)([+-])(\d+)$/))) {
      const v = +m[3] * (m[2] === '+' ? 1 : -1);
      if (v >= 0) { sim.erhalte(v, m[1] === 'konto' ? 'konto' : 'bar'); sfx('kasse'); } else { const bez = Math.min(-v, sim.geldGesamt()); sim.bezahle(bez); sfx('muenzen'); }
      ui?.geldFlug(v); chips.push((v >= 0 ? '+' : '−') + sim.geldText(Math.abs(v)) + (m[1] === 'konto' ? ' Konto' : ''));
    } else if ((m = e.match(/^geldRest (\d+)$/))) {
      const rest = +m[1]; const weg = Math.max(0, sim.geldGesamt() - rest); sim.bezahle(weg); ui?.geldFlug(-weg); chips.push('−' + sim.geldText(weg));
    } else if ((m = e.match(/^ruf (\w+)([+-]\d+)$/))) {
      S.ruf[m[1]] = clamp(-100, 100, (S.ruf[m[1]] || 0) + +m[2]); chips.push(`Ruf ${FRAKTION[m[1]] || m[1]} ${+m[2] > 0 ? '+' : '−'}${Math.abs(+m[2])}`);
    } else if ((m = e.match(/^sr([+-]\d+)$/))) { S.strassenruf = Math.max(0, (S.strassenruf || 0) + +m[1]); chips.push('Straßenruf ' + m[1]); }
    else if ((m = e.match(/^fp([+-])(\d+)$/))) {
      if (m[1] === '+') { const r = sim.addFP(+m[2], { roh: true }); if (r.nach > r.vorher) { chips.push('Fahndung ' + '★'.repeat(r.nach)); sfx('sternPlus', { duck: true }); } }
      else { const vorher = sim.sterne(); S.fahndung.fp = Math.max(0, S.fahndung.fp - +m[2]); if (!sim.sterne()) S.fahndung.kreis = null; if (sim.sterne() < vorher) { chips.push('Fahndung ' + (sim.sterne() ? '★'.repeat(sim.sterne()) : 'weg')); sfx('sternWeg'); } }
    } else if ((m = e.match(/^sterne (\d)$/))) { const ziel = D.B.fahndung.sterne.find(x => x.s === +m[1]); if (ziel && S.fahndung.fp < ziel.fp) { sim.addFP(ziel.fp - S.fahndung.fp + 5, { roh: true }); chips.push('Fahndung ' + '★'.repeat(+m[1])); sfx('sternPlus', { duck: true }); } }
    else if ((m = e.match(/^xp (\w+)\+(\d+)$/))) { const up = sim.addXP(m[1], +m[2]); if (up) { chips.push(`${sim.skillName(m[1])} Level ${up}!`); sfx('levelUp'); } }
    else if ((m = e.match(/^wert (\w+)([+-]\d+)$/))) { sim.addWert(m[1], +m[2]); chips.push(`${({ hunger: 'Satt', schlaf: 'Schlaf', gesundheit: 'Gesundheit', ausdauer: 'Ausdauer', muskel: 'Stärke', fitness: 'Fitness' })[m[1]] || m[1]} ${+m[2] > 0 ? '+' : '−'}${Math.abs(+m[2])}`); }
    else if ((m = e.match(/^item (-?)([a-z0-9_]+)(?: x(\d+))?$/))) {
      const n = (m[3] ? +m[3] : 1) * (m[1] ? -1 : 1); const vorher = S.inventar[m[2]] || 0; G.gibItem(m[2], n);
      if (n > 0) chips.push('Neu: ' + (D.item[m[2]]?.name || m[2]) + (n > 1 ? ' ×' + n : '')); else if (vorher) chips.push('Weg: ' + (D.item[m[2]]?.name || m[2]));
    } else if ((m = e.match(/^flag (\w+)([+-])(\d+)$/))) { S.flags[m[1]] = (+S.flags[m[1]] || (m[1] === 'benny_loyal' ? 60 : 0)) + (m[2] === '+' ? 1 : -1) * +m[3]; if (m[1] === 'benny_loyal') chips.push(`Benny ${m[2] === '+' ? '♥' : '💔'}`); if (m[1] === 'adler_vertrauen') chips.push('Adler: ' + adlerText()); }
    else if ((m = e.match(/^flag (\w+)=(.*)$/))) { S.flags[m[1]] = isNaN(+m[2]) ? m[2] : +m[2]; }
    else if ((m = e.match(/^var (\w+)([+-]|=)(\d+)$/))) { if (st) { st.vars[m[1]] = m[2] === '=' ? +m[3] : (st.vars[m[1]] || 0) + (m[2] === '+' ? 1 : -1) * +m[3]; } }
    else if ((m = e.match(/^schlafen (\d+)$/))) { G.behandleEvents(sim.zeitVergeht(+m[1], { schlaf: true, versteck: 'klein' })); chips.push('Geschlafen: ' + Math.round(+m[1] / 60) + ' Std'); }
    else if ((m = e.match(/^zeit (\d+)$/))) { G.behandleEvents(sim.zeitVergeht(+m[1])); }
    else if (e === 'timer') { if (st) st.t0 = S.t; }
    else if ((m = e.match(/^frei (\w+)$/))) { S.frei[m[1]] = true; chips.push('Freigeschaltet: ' + (FREI_NAMEN[m[1]] || m[1])); }
    else if ((m = e.match(/^post (@[^:]+):\s*(.*)$/))) { G.post(m[1], m[2]); sfx('nachricht'); }
    else if ((m = e.match(/^pssst ([^:]+):\s*(.*)$/))) { pssst(m[1], m[2]); }
    else if ((m = e.match(/^toast (.*)$/))) { ui?.toast(T(m[1])); }
    else if ((m = e.match(/^sfx (\w+)$/))) { sfx(m[1]); }
    else if ((m = e.match(/^auto (A\d\d)(?: (\S+))?(?: (geklaut|eigen))?$/))) { const a = G.gibAuto(m[1], m[2], m[3] !== 'eigen'); chips.push('Auto: ' + G.autoName(a)); sfx('motor'); }
    else if ((m = e.match(/^leihauto (A\d\d)(?: (\S+))?$/))) { const a = G.gibAuto(m[1], m[2], false); a.leih = mid; a.hitze = 0; S.aktAuto = a.uid; chips.push('Leihwagen: ' + G.autoName(a)); sfx('motor'); }
    else if (e === 'leihautoZurueck') { const i = S.autos.findIndex(x => x.leih === mid); if (i >= 0) { S.autos.splice(i, 1); chips.push('Leihwagen zurückgegeben'); } }
    else if (e === 'autoWeg') { const a = S.autos.find(x => x.ort?.edge === S.pos.edge && !x.ort.garage) || S.autos[S.autos.length - 1]; if (a) { S.autos.splice(S.autos.indexOf(a), 1); chips.push('Auto abgegeben'); } }
    else if ((m = e.match(/^ort (\S+) (\w+)$/))) { S.ortZustand[m[1]] = m[2]; }
    else if ((m = e.match(/^teleport (\S+)$/))) { const o = D.place.get(m[1]); if (o) { const mit = S.autos.find(a => a.uid === S.aktAuto && a.ort?.edge === S.pos.edge && !a.ort.garage); S.pos = { edge: o.abschnitt, t: o.t, ort: o.id }; if (mit) mit.ort = { edge: o.abschnitt, t: o.t }; } } // Fahrzeug fährt mit (Abnahme 96)
    else if ((m = e.match(/^schuld([+-])(\d+)$/))) { S.flags.schuld = schuld() + (m[1] === '+' ? 1 : -1) * +m[2]; chips.push(`Schulden ${m[1] === '+' ? '+' : '−'}${sim.geldText(+m[2])}`); }
    else if (e === 'schuldZahlen') { const s = Math.min(schuld(), sim.geldGesamt()); if (s > 0) { sim.bezahle(s); sfx('kasse'); ui?.geldFlug(-s); chips.push('Schulden bezahlt: −' + sim.geldText(s)); } S.flags.schuld = schuld() - s; }
    else if ((m = e.match(/^akt (\d)$/))) { S.akt = +m[1]; }
    else if ((m = e.match(/^wetter (\w+)$/))) { S.wetter = m[1]; }
    else if ((m = e.match(/^kontakt (.+)$/))) { S.kontakte = S.kontakte || []; if (!S.kontakte.includes(m[1])) { S.kontakte.push(m[1]); chips.push('Kontakt: ' + m[1]); } }
    else if ((m = e.match(/^garage (\S+) (\d+)$/))) { S.garagen[m[1]] = { bisTag: sim.tag() + +m[2], plaetze: 1 }; chips.push('Garage: ' + (D.place.get(m[1])?.name || m[1])); }
    else if ((m = e.match(/^frist (\d+)$/))) { S.flags.frist_tag = sim.tag() + +m[1]; }
    else if ((m = e.match(/^schlagzeile (.*)$/))) { G.post('@PandoraKurier', m[1]); }
    else if ((m = e.match(/^vorstrafe$/))) { S.spieler.vorstrafen++; }
    else if ((m = e.match(/^rausch (\d)$/))) { S.spieler.rausch = Math.min(3, S.spieler.rausch + +m[1]); }
    else console.warn('Effekt unbekannt', e);
  }
  return chips;
}
const FREI_NAMEN = { hehler_ros: 'Pfandhaus Hosentasche kauft', hehler_bet: 'Export-Ankauf Wolkow kauft Autos', hafenjob: 'Schichtjob Hafenarbeiter', stellplatz: 'Garage 23 im Sowjetstern', ueberfall: 'Kiosk-Überfälle', kaempfe: 'Untergrundkämpfe', werkstatt: 'Jojo kauft Autos', friseur: 'Friseur als Tarnung', export: 'Export-Aufträge', ausschlachten: 'Ausschlachten', kasino: 'Kasino-Bar', bootsschuppen: 'Bootsschuppen 13', pizzajob: 'Schichtjob Pizza', flitzr: 'Flitzr-Scooter', banja: 'Banja Dampfhammer', trattoria: 'Nonna Pinas Trattoria', schrottplatz: 'Schrottplatz-Teile', rennen: 'Straßenrennen' };
export const adlerText = () => { const v = S.flags.adler_vertrauen || 0; return v <= -3 ? 'misstrauisch' : v >= 8 ? 'respektvoll' : 'neugierig'; };
export function pssst(wer, text) {
  S.chats.unshift({ von: wer, text: T(text), t: S.t }); S.chats = S.chats.slice(0, 60);
  { const k = T(text); ui?.toast('📱 ' + wer + ': ' + (k.length > 90 ? k.slice(0, 88).replace(/\s+\S*$/, '') + ' … (Handy)' : k), 'quest'); } sfx('ping');
}

// ======================= Verfügbarkeit =======================
export function verfuegbar(m) {
  if (S.missionen[m.id]) return false;
  const vorOk = !m.vor || m.vor.every(id => S.missionen[id]?.status === 'fertig');
  if (!vorOk && !(m.oder && bedAlle(m.oder, m.id))) return false;
  if (m.aktMin != null && akt() < m.aktMin) return false;
  if (m.bed && !bedAlle(m.bed)) return false;
  return true;
}
export function tick() {
  if (!S || !D.missionen) return;
  let neu = false;
  for (const m of D.missionen.missionen) if (m.start !== 'ort' && verfuegbar(m)) { aktiviere(m); neu = true; }
  // Martin 10.12.: neue Nebenmissionen sichtbar machen (Nachricht + Quest-Liste), sonst findet man sie nie
  S.angebotGemeldet = S.angebotGemeldet || {};
  const frisch = angebote().filter(m => !S.angebotGemeldet[m.id]);
  if (frisch.length) {
    for (const m of frisch) S.angebotGemeldet[m.id] = S.t;
    const zeilen = frisch.map(m => { const a = angebotInfo(m); return `${a.titel} – ${a.ortName} (${a.zeitText})`; });
    pssst('San-Moro-Flüstern', (frisch.length === 1 ? 'Neue Nebenmission: ' : 'Neue Nebenmissionen:\n') + zeilen.join('\n') + '\nSteht auch unter Quests. Einfach hingehen.');
  }
  // Ziele, die sich durch Zustand erfüllen (Geld, Fahndung)
  for (const [id, st] of Object.entries(S.missionen)) {
    if (st.status !== 'aktiv') continue;
    const sz = mission(id)?.szenen[st.szene]; if (sz?.typ !== 'ziel') continue;
    const z = sz.ziel;
    if ((z.typ === 'fahndungLos' && sim.sterne() === 0) || (z.typ === 'geld' && sim.geldGesamt() >= z.min) || (z.typ === 'ort' && S.pos.ort === z.ort && (z.ab == null || zeitOk({ zeit: [z.ab, z.bis ?? 4] })))) zielErreicht(id, sz);
  }
  return neu;
}
function aktiviere(m, still = false) {
  S.missionen[m.id] = { status: 'aktiv', szene: m.erste, vars: {}, t0: null, seit: S.t };
  aufloesen(m.id);
  if (still) return;
  if (m.pssst) pssst(m.pssst.wer, m.pssst.t);
  else if (m.art !== 'haupt' || akt() > 0) ui?.toast(`Neue ${m.art === 'haupt' ? 'Mission' : 'Nebenmission'}: ${m.titel}`, 'quest');
}
// Springt über unsichtbare „wenn“-Szenen
function aufloesen(mid) {
  const st = S.missionen[mid], m = mission(mid);
  for (let i = 0; i < 20; i++) {
    if (st.szene === 'ende') return abschluss(mid);
    const sz = m.szenen[st.szene]; if (!sz) { console.warn('Szene fehlt', mid, st.szene); st.szene = 'ende'; continue; }
    if (sz.typ !== 'wenn') { if (sz.typ === 'ziel') { st.zielStart = { t: S.t, verkauft: S.statistik.autosVerkauft, geklaut: S.statistik.autosGeklaut }; st.vars._z = 0; } return; }
    const w = sz.wenn.find(([b]) => bedAlle(b, mid)); st.szene = w ? w[1] : sz.weiter;
  }
}
function abschluss(mid) {
  const m = mission(mid), st = S.missionen[mid];
  if (st.status === 'fertig') return;
  st.status = 'fertig'; st.fertigT = S.t; st.szene = 'ende';
  const chips = wende(m.ende || [], mid);
  if (m.schlagzeile) G.post('@PandoraKurier', m.schlagzeile);
  sfx('levelUp', { duck: true });
  S.statistik.missionen = (S.statistik.missionen || 0) + 1;
  if (m.wiederholbar) { delete S.missionen[mid]; if (S.dyn?.[mid]) delete S.dyn[mid]; S.wiederholt = S.wiederholt || {}; S.wiederholt[mid] = (S.wiederholt[mid] || 0) + 1; }
  letzteBelohnung = { titel: m.titel, chips, art: m.art, id: m.id };
  tick();
}
let letzteBelohnung = null;

// Dynamische Aufträge (Vorlagen aus 50 Kap. 3): werden im Spielstand gespeichert und wie normale Missionen gespielt
export function registriereDyn() { for (const def of Object.values(S.dyn || {})) D.mission.set(def.id, def); }
export function starteDyn(def) {
  S.dyn = S.dyn || {}; def.wiederholbar = 1; S.dyn[def.id] = def; D.mission.set(def.id, def);
  S.missionen[def.id] = { status: 'aktiv', szene: def.erste, vars: {}, t0: null, seit: S.t };
  aufloesen(def.id); sfx('ping'); ui?.toast('Neuer Auftrag: ' + def.titel, 'quest'); ui?.refresh(); save();
}
// ======================= Hier & jetzt: Quest-Aktionen =======================
export function aktiveMissionen() { return Object.entries(S.missionen).filter(([, s]) => s.status === 'aktiv').map(([id, st]) => ({ m: mission(id), st })).filter(x => x.m); }
function zeitOk(sz) { if (!sz.zeit) return true; const [a, b] = sz.zeit, h = sim.stunde(); return a <= b ? h >= a && h < b : h >= a || h < b; }
export const angebote = () => D.missionen.missionen.filter(m => m.start === 'ort' && verfuegbar(m));
const zweistellig = h => String(h % 24).padStart(2, '0');
export function angebotInfo(m) {
  const sz = m.szenen[m.erste] || {}, o = D.place.get(sz.ort);
  const zeitText = sz.zeit ? `${zweistellig(sz.zeit[0])}–${zweistellig(sz.zeit[1])} Uhr` : 'jederzeit';
  return { id: m.id, titel: m.titel, geber: T(m.geber || ''), kurz: m.kurz ? T(m.kurz) : '', ort: sz.ort || null, ortName: o?.name || '?', zeitText, jetztOffen: zeitOk(sz) };
}
export const angeboteListe = () => angebote().map(angebotInfo);
export function questAktionen(st) {
  const out = [];
  for (const m of angebote()) {
    const sz = m.szenen[m.erste]; if (st.ort?.id !== sz.ort || !zeitOk(sz) || (sz.bed && !bedAlle(sz.bed)) || S.ortZustand?.[sz.ort] === 'baufeld') continue;
    out.push({ id: 'qu_' + m.id + '_start', kat: 'QU', text: '?! ' + (sz.aktion || m.titel), sub: m.titel + ' · ' + m.geber, gewicht: 35, run: () => { aktiviere(m, true); spiele(m.id); } });
  }
  for (const { m, st: ms } of aktiveMissionen()) {
    const sz = m.szenen[ms.szene]; if (!sz) continue;
    if (sz.typ === 'ziel' && sz.ziel.typ === 'ort' && sz.ziel.ab != null && st.ort?.id === sz.ziel.ort && !zeitOk({ zeit: [sz.ziel.ab, sz.ziel.bis ?? 4] })) {
      const warte = ((sz.ziel.ab * 60 - sim.minOfDay()) + 1440) % 1440;
      out.push({ id: 'qu_' + m.id + '_warten', kat: 'QU', text: `Warten bis ${String(sz.ziel.ab).padStart(2, '0')}:00`, sub: m.titel, gewicht: 40, run: () => { warten(warte); } });
    }
    const kandidaten = sz.typ === 'ziel' ? (sz.extras || []).filter(x => !ms.vars['extra_' + x]).map(x => m.szenen[x]).filter(Boolean) : [sz];
    for (const k of kandidaten) {
      const hier = !k.ort || st.ort?.id === k.ort;
      if (!hier) continue;
      const titel = k.aktion || k.titel || m.titel;
      const id = 'qu_' + m.id + '_' + k.id;
      if (k.bed && !bedAlle(k.bed, m.id)) continue;
      if (!zeitOk(k)) {
        const ziel = k.zeit[0]; const warte = ((ziel * 60 - sim.minOfDay()) + 1440) % 1440;
        out.push({ id, kat: 'QU', text: `Warten bis ${String(ziel).padStart(2, '0')}:00`, sub: `${m.titel}: ${titel}`, gewicht: 40, run: () => { warten(warte); } });
        continue;
      }
      if (k.mitAuto && !bed('autoHier')) { out.push({ id, kat: 'QU', text: titel, sub: m.titel, gesperrt: 'Komm mit deinem Auto her', gewicht: 40 }); continue; }
      out.push({ id, kat: 'QU', text: titel, sub: (m.art === 'haupt' ? '★ ' : '') + m.titel, gewicht: 50, run: () => spiele(m.id, k.id) });
    }
  }
  return out;
}
// Warten bis zum Zeitfenster: längere Wartezeit = dösen (kein Umkippen vor Müdigkeit)
function warten(min, bestaetigt = false) {
  // Warnung bei kritischen Werten (Abnahmetest 94): nicht blind hungrig/erschöpft stundenlang warten
  const w = S.spieler.werte, krit = [w.hunger < 25 && 'du bist hungrig', w.schlaf < 20 && 'du bist todmüde', w.gesundheit < 30 && 'du bist angeschlagen'].filter(Boolean);
  if (!bestaetigt && min >= 60 && krit.length) return ui?.szene({ titel: 'Wirklich warten?', kat: 'schlecht', text: `Das sind ${Math.floor(min / 60)} Std ${min % 60} Min. Achtung: ${krit.join(', ')}. Beim Warten wird das schlimmer. Die Frist bei Sascha läuft weiter.`, optionen: [{ text: 'Erst versorgen', onWahl: () => ui.schliesseSzene() }, { text: 'Trotzdem warten', onWahl: () => { ui.schliesseSzene(); warten(min, true); } }] });
  const doesen = min >= 120;
  G.behandleEvents(sim.zeitVergeht(min, { schlaf: doesen, versteck: doesen ? 'klein' : undefined }));
  ui?.toast(doesen ? `Du döst irgendwo in der Ecke bis ${sim.uhrText()}.` : `Du wartest bis ${sim.uhrText()}.`);
  G.nachAktion(0, { kein: true });
}
// Ziele für Karte/Quest-Reiter
export function zielOrt(mid) {
  const m = mission(mid), st = S.missionen[mid]; const sz = m?.szenen[st?.szene]; if (!sz) return null;
  if (sz.typ === 'ziel') {
    const z = sz.ziel;
    if (z.ort) return z.ort;
    if (z.typ === 'jobSchicht') return D.B.jobs.liste[z.job]?.ort;
    if (z.typ === 'umlackiert') return 'BET-04';
    if (z.typ === 'autoVerkaufen') return S.frei.hehler_bet ? 'BET-09' : 'ROS-03';
    if (z.typ === 'training') return 'BET-11';
    return null;
  }
  return sz.ort || null;
}
export function kartenZiele() { if (!S) return []; return [...aktiveMissionen().map(({ m }) => ({ ort: zielOrt(m.id), haupt: m.art === 'haupt' })), ...angebote().map(m => ({ ort: m.szenen[m.erste].ort, angebot: true }))].filter(x => x.ort); }
export function schrittText(mid) {
  const m = mission(mid), st = S.missionen[mid]; const sz = m?.szenen[st?.szene]; if (!sz) return '';
  if (sz.typ === 'ziel') { const z = sz.ziel; const n = z.anzahl > 1 ? ` (${st.vars._z || 0}/${z.anzahl})` : ''; return T(sz.hinweis || sz.titel || 'Ziel') + n; }
  const o = sz.ort ? D.place.get(sz.ort) : null;
  return (sz.aktion || sz.titel || 'Weiter') + (o ? ' · ' + o.name : '') + (sz.zeit ? ` · ${String(sz.zeit[0]).padStart(2, '0')}–${String(sz.zeit[1]).padStart(2, '0')} Uhr` : '');
}

// ======================= Gameplay-Ziele =======================
export function zielEvent(typ, data = {}) {
  if (!S) return;
  for (const { m, st } of aktiveMissionen()) {
    const sz = m.szenen[st.szene]; if (sz?.typ !== 'ziel') continue;
    const z = sz.ziel; let zaehlt = false;
    if (z.typ === typ) {
      if (typ === 'autoKlauen') zaehlt = (data.schloss ?? 1) <= (z.schlossMax ?? 5) && (!z.klasse || z.klasse === data.klasse) && (!z.typen || z.typen.split(',').includes(data.typ));
      else if (typ === 'autoVerkaufen') zaehlt = (!z.ort || z.ort === data.ort) && (!z.klasse || z.klasse === data.klasse);
      else if (typ === 'jobSchicht') zaehlt = !z.job || z.job === data.job;
      else zaehlt = true;
    }
    if (typ === 'autoVerkaufen' && z.typ === 'autoAbgabe' && (!z.ort || z.ort === data.ort) && (data.schloss ?? 1) <= (z.schlossMax ?? 5) && (!z.klasse || z.klasse === data.klasse) && (!z.typen || z.typen.split(',').includes(data.typ))) zaehlt = true;
    if (!zaehlt) continue;
    st.vars._z = (st.vars._z || 0) + 1;
    if (st.vars._z >= (z.anzahl || 1)) zielErreicht(m.id, sz);
    else { ui?.toast(`${m.titel}: ${st.vars._z}/${z.anzahl}`, 'quest'); if (z.pssst) pssst(z.pssst.split(':')[0], z.pssst.split(':').slice(1).join(':').replace('{n}', st.vars._z)); }
  }
}
function zielErreicht(mid, sz) {
  const st = S.missionen[mid]; if (st.szene !== sz.id) return;
  st.szene = sz.weiter; aufloesen(mid);
  const m = mission(mid);
  if (st.status === 'fertig') { belohnungZeigen(); return; }
  const neu = m.szenen[st.szene];
  sfx('erfolg');
  ui?.toast(`${m.titel}: ${schrittText(mid)}`, 'quest');
  // Folgeszene ohne Ort oder am aktuellen Ort: direkt weiterspielen
  if (neu && neu.typ === 'szene' && (!neu.ort || neu.ort === S.pos.ort) && zeitOk(neu) && !comic.offen()) setTimeout(() => { if (!ui.szeneOffen() && !comic.offen() && !G.istUnterwegs()) spiele(mid, neu.id); }, 300);
}

// ======================= Comic-Szene spielen =======================
let lauf = null; // { mid, sid, seiten, i }
export const laeuft = () => !!lauf;
function bildFuer(m, sz) {
  const ort = D.place.get(sz.ort || zielOrt(m.id) || S.pos.ort) || null;
  const d = D.district.get(ort?.stadtteil || sim.aktStadtteil().id);
  const pfade = [];
  if (sz.panel) pfade.push(PFAD.panel(m.id, sz.panel.n));
  if (ort) { const innen = sz.bild ? sz.bild === 'innen' : ort.tags?.includes('innen'); const n = { nacht: sim.istNacht() }; pfade.push(...(innen ? [...ortPfade(ort.id, 'innen'), ...ortPfade(ort.id, 'aussen', n)] : [...ortPfade(ort.id, 'aussen', n), ...ortPfade(ort.id, 'innen')])); }
  const key = (sz.panel ? m.id + '_P' + sz.panel.n : 'ort_' + (ort?.id || d.id));
  const tz = sim.istNacht() ? 'nacht' : sim.phaseId() === 'abend' ? 'abend' : '';
  return { key: key + '|' + tz, tz, stil: sz.panel ? '' : (sz.stil || ''), pfade, platzhalter: comic.platzhalter({ farbe: d.farbe, nacht: sim.istNacht(), sfxWort: sz.panel?.sfx || '', ortSvg: ortSVG(ort, { nacht: sim.istNacht(), abend: sim.phaseId() === 'abend', innen: ort?.tags?.includes('innen') && ort.bild?.innen, wetter: S.wetter, distrikt: d.id }) }) };
}
function blasenAus(zeilen) {
  return zeilen.map(z => ({ typ: z.typ, wer: z.wer && T(z.wer), t: T(z.t), npcPfad: z.wer && npcFuer(z.wer) ? PFAD.npc(npcFuer(z.wer)) : null }));
}
function seitenAus(text) {
  const seiten = []; let cur = [], len = 0;
  for (const z of text) { const l = z.t.length; if (cur.length && (cur.length >= 2 || len + l > 230)) { seiten.push(cur); cur = []; len = 0; } cur.push(z); len += l; }
  if (cur.length) seiten.push(cur);
  return seiten.length ? seiten : [[]];
}
// Alle Panels einer Mission beim Öffnen vorladen → kein Platzhalter-Aufblitzen zwischen den Seiten
const vorgeladen = new Set();
function vorladen(m) { if (vorgeladen.has(m.id)) return; vorgeladen.add(m.id); for (const sz of Object.values(m.szenen)) if (sz.panel) ladeBild(PFAD.panel(m.id, sz.panel.n)); }
// Abschluss Kapitel 1 (Abnahme 95): Zusammenfassung, Statistik, „Fortsetzung folgt“, freies Spiel geht weiter
function kapitelEnde() {
  const F = S.flags, st = S.statistik || {};
  const weg = { bezahlt: 'Sascha ist ausgezahlt', abgearbeitet: 'Die Schulden sind gegen einen Gefallen getauscht', betrogen: 'Bennys Seite ist aus dem Schuldbuch gerissen' }[F.schulden_weg] || 'Die Schulden sind weg'; 
  const kaese = { famiglia: 'an die Famiglia', lotus: 'an den Roten Lotus', behalten: 'selbst vertickt' }[F.parmesan] || '–';
  const benny = (+F.benny_loyal || 60) >= 70 ? 'steht zu dir' : (+F.benny_loyal || 60) >= 50 ? 'ist dabei' : 'ist gekränkt';
  ui?.szene({ titel: 'Kapitel 1 geschafft', kat: 'gut', text: [
    `**${sim.tag()} ${sim.tag() === 1 ? "Tag" : "Tage"} San Moro.** ${weg}. Dein Zuhause ist jetzt ein Bootsschuppen.`,
    `Parmesan: ${kaese} · Raffke: ${F.raffke_gekauft === 'ja' ? 'geschmiert' : 'abgewiesen'} · Benny ${benny}.`,
    `Autos geklaut: ${st.autosGeklaut || 0} · verkauft: ${st.autosVerkauft || 0} · Festnahmen: ${st.festnahmen || 0} · Geld: ${sim.geldText(sim.geldGesamt())}.`,
    '**Fortsetzung folgt.** Akt 2 ist in Arbeit. Bis dahin ist San Moro offen: Nebenaufträge, Jobs, Autos, Ereignisse.'].join('\n'),
    optionen: [{ text: 'Weiter in San Moro', onWahl: () => ui.schliesseSzene() }] });
}
export function spiele(mid, sid) {
  const m = mission(mid), st = S.missionen[mid]; if (!m || !st || st.status !== 'aktiv') return;
  sid = sid || st.szene;
  const sz = m.szenen[sid]; if (!sz) return;
  if (!comic.offen()) { comic.oeffne({ titel: m.titel, untertitel: sz.titel || '' }); if (m.art === 'haupt') spieleMusik('mission_spannung'); vorladen(m); }
  if (sz.sfx) sfx(sz.sfx);
  const effChips = sz.e ? (wende(sz.e, mid) || []).filter(Boolean) : [];
  lauf = { mid, sid, seiten: seitenAus(sz.text), i: 0, extra: sid !== st.szene, chips: effChips };
  zeigeSeite();
}
function zeigeSeite() {
  const { mid, sid, seiten, i } = lauf; const m = mission(mid), sz = m.szenen[sid];
  const letzte = i >= seiten.length - 1;
  const seite = { untertitel: sz.titel || '', chips: i === 0 ? lauf.chips : [], bild: bildFuer(m, sz), blasen: blasenAus(seiten[i]), blasenPos: sz.blasen || (sz.panel ? 'oben' : 'oben') };
  if (!sz.panel || sz.portraet) { const r = seite.blasen.find(b => b.typ === 'rede' && b.wer); if (r) seite.portraet = { name: r.wer, pfad: r.npcPfad }; }
  // Handy-Nachrichten aus dem Comic landen auch in der Pssst!-App (sonst ist die App nach dem Prolog leer)
  for (const b of seite.blasen) if (b.typ === 'handy' && !S.chats.some(c => c.text === b.t)) { S.chats.unshift({ von: b.wer || 'Unbekannt', text: b.t, t: S.t }); S.chats = S.chats.slice(0, 60); }
  if (!letzte) { seite.optionen = [{ t: 'Weiter ▸', haupt: true, onWahl: () => { lauf.i++; zeigeSeite(); } }]; seite.tippWeiter = () => { lauf.i++; zeigeSeite(); }; return comic.zeige(seite); }
  const opts = [];
  for (const o of sz.wahl) {
    const ok = bedAlle(o.bed, mid);
    if (!ok && !o.grau) continue;
    const ch = chanceFuer(o);
    const mitGeld = (o.bed || []).some(b => /^geld/.test(b)) || (o.e || []).some(e => /^geld[+-]/.test(e));
    opts.push({ t: mitGeld ? T(o.t).replace(/\((\d+)(?=[),/])/g, (m, n) => '(' + sim.geldText(+n)) : T(o.t), sub: o.sub ? T(o.sub) : (o.skill ? sim.skillName(o.skill) : o.wert ? sim.skillName({ muskel: 'staerke' }[o.wert] || o.wert) : o.glueck ? 'Glück' : o.kampf ? 'Nahkampf' : null), chance: ok ? ch : null, disabled: !ok, grund: !ok ? (o.bed || []).filter(b => !bed(b, mid)).map(bedText)[0] : null, onWahl: () => waehle(o) });
  }
  if (!opts.length) opts.push({ t: sz.weiter === 'ende' ? 'Abschließen ▸' : 'Weiter ▸', haupt: true, onWahl: () => weiter(sz.weiter) });
  seite.optionen = opts;
  comic.zeige(seite);
}
export function chanceFuer(o) {
  if (o.skill) return sim.checkChance(o.skill, o.d);
  if (o.wert) { const v = o.wert === 'muskel' ? S.spieler.werte.muskel : S.spieler.werte[o.wert] ?? 0; const km = sim.koerperMods(); const bonus = o.wert === 'fitness' ? km.flucht || 0 : o.wert === 'muskel' ? km.kaempfen || 0 : 0; return clamp(5, 95, Math.round(50 + (v - o.ziel) + bonus + sim.zustandMalus())); }
  if (o.glueck) return clamp(5, 95, o.glueck);
  if (o.kampf) return null;
  return null;
}
function wurf(o) {
  if (o.skill) return sim.check(o.skill, o.d);
  const ch = chanceFuer(o); const w = roll(); return { ok: w <= ch, krit: w <= 5, wurf: w, chance: ch };
}
function waehle(o) {
  const { mid } = lauf;
  const chips = wende(o.e || [], mid);
  if (o.kampf) return kampf(o.kampf, erg => ergebnisZeigen(erg === 'sieg', erg === 'sieg' ? o.ok : o.fehl, chips, o, erg === 'flucht' ? 'GEFLÜCHTET' : null));
  if (o.skill || o.wert || o.glueck) {
    const r = wurf(o); const z = r.ok ? o.ok : o.fehl;
    sfx(r.ok ? 'erfolg' : 'fehler', { duck: true });
    if (r.lvUp) chips.push(`${sim.skillName(o.skill)} Level ${r.lvUp}!`);
    return ergebnisZeigen(r.ok, z, chips, o, null, r);
  }
  if (o.r || chips.length) return ergebnisZeigen(null, { t: o.r, e: [] }, chips, o);
  weiter(o.weiter);
}
function ergebnisZeigen(ok, zweig, chips, o, stempel, r) {
  const { mid, sid } = lauf; const m = mission(mid), sz = m.szenen[sid];
  if (zweig?.e) chips.push(...wende(zweig.e, mid));
  const ziel = zweig?.weiter || o.weiter;
  const text = zweig?.t || (ok === true ? 'Geschafft.' : ok === false ? 'Das ging daneben.' : '');
  const seite = { bild: bildFuer(m, sz), blasenPos: sz.blasen || 'oben', blasen: text ? zeilenAus(text) : [], chips: chips.filter(Boolean), stempel: stempel || (ok === true ? (r?.krit ? 'VOLLTREFFER!' : 'GESCHAFFT!') : ok === false ? 'DANEBEN!' : null), stempelOk: ok !== false };
  if (r?.chance != null) seite.chips.unshift({ t: `Würfel ${r.wurf} von 100 · geschafft bis ${r.chance}`, minus: !r.ok });
  seite.optionen = [{ t: ziel === 'ende' ? 'Abschließen ▸' : 'Weiter ▸', haupt: true, onWahl: () => weiter(ziel) }];
  comic.zeige(seite);
}
// „Name: Text“ im Ergebnis als Sprechblase, sonst Erzähltext
// Sprecher erkennen: „Name: „Rede““ oder „Erzählsatz. Name: „Rede““ (dann zwei Blasen). Kein Satzende im Namen (Abnahme 95).
const npcFuer = wer => { if (NPC[wer]) return NPC[wer]; const k = Object.keys(NPC).sort((a, b) => b.length - a.length).find(n => wer.startsWith(n + ' ')); return k ? NPC[k] : null; };
function zeilenAus(t) {
  const r = t.match(/^(?:(.*?[.!?…])\s+)?([A-ZÄÖÜ][^:.!?„“]{1,40}?):\s+(„.*)$/);
  if (!r) return [{ typ: 'ergebnis', t: T(t) }];
  let wer = r[2].trim(); const n = npcFuer(wer);
  // „Earl ruft von der Rezeption“ → Name = bekannter Anfang, Rest als Erzählung
  const k = n && !NPC[wer] ? Object.keys(NPC).sort((a, b) => b.length - a.length).find(x => wer.startsWith(x + ' ')) : null;
  const vor = [r[1], k ? wer + ':' : null].filter(Boolean).join(' ');
  if (k) wer = k;
  return [...(vor ? [{ typ: 'erz', t: T(vor) }] : []), { typ: 'rede', wer: T(wer), t: T(r[3]), npcPfad: n ? PFAD.npc(n) : null }];
}
function weiter(ziel) {
  const { mid, sid, extra } = lauf; const st = S.missionen[mid]; const m = mission(mid);
  if (extra) {
    // Extra-Szene während eines Ziels (z. B. besonderes Auto): Ziel bleibt aktiv
    st.vars['extra_' + sid] = 1;
    if (ziel && ziel !== st.szene && ziel !== 'ende' && m.szenen[ziel]?.typ === 'szene' && !m.szenen[ziel].ort) { lauf = null; return spiele(mid, ziel); }
    lauf = null; return ende();
  }
  st.szene = ziel || 'ende'; aufloesen(mid);
  G.nachAktion(2, { kein: true });
  if (st.status === 'fertig') { lauf = null; return belohnungZeigen(); }
  const neu = m.szenen[st.szene];
  if (neu?.typ === 'szene' && (!neu.ort || neu.ort === S.pos.ort) && zeitOk(neu) && !(neu.mitAuto && !bed('autoHier'))) return spiele(mid, neu.id);
  lauf = null; ende();
  ui?.toast(`${m.titel}: ${schrittText(mid)}`, 'quest');
}
function ende() { comic.schliesse(); lauf = null; ui?.refresh(); save(); }
function belohnungZeigen() {
  const b = letzteBelohnung; letzteBelohnung = null;
  if (!b) return ende();
  if (b.id === 'H1-12' && !S.flags.kapitel1_abschluss) { S.flags.kapitel1_abschluss = 1; const weiter = () => { ende(); setTimeout(kapitelEnde, 250); }; if (!comic.offen()) comic.oeffne({ titel: b.titel, untertitel: '' }); return comic.zeige({ untertitel: 'Mission erfüllt', blasen: [{ typ: 'ergebnis', t: 'Mission erfüllt.' }], chips: b.chips, stempel: 'ERFÜLLT!', stempelOk: true, optionen: [{ t: 'Weiter ▸', haupt: true, onWahl: weiter }] }); }
  if (!comic.offen()) comic.oeffne({ titel: b.titel, untertitel: '' });
  comic.zeige({ untertitel: 'Mission erfüllt', blasen: [{ typ: 'ergebnis', t: b.art === 'haupt' ? 'Mission erfüllt.' : 'Auftrag erledigt.' }], chips: b.chips, stempel: 'ERFÜLLT!', stempelOk: true, optionen: [{ t: 'Weiter ▸', haupt: true, onWahl: () => ende() }] });
}

// ======================= Nahkampf (Runden, GDD 9.2 vereinfacht) =======================
// cfg: { name, d, lp, mut }. Ergebnis: 'sieg' | 'niederlage' | 'flucht'
export function kampf(cfg, fertigCb, eigen = false) {
  if (eigen && !comic.offen()) comic.oeffne({ titel: 'Nahkampf', untertitel: '' });
  spieleMusik('verfolgung');
  const fertig = erg => { if (eigen) comic.schliesse(); sfx(erg === 'sieg' ? 'erfolg' : 'fehler'); fertigCb(erg); };
  const g = { name: T(cfg.name), d: cfg.d, lp: cfg.lp, max: cfg.lp, mut: cfg.mut, mutMax: cfg.mut };
  const startGes = S.spieler.werte.gesundheit; const minGes = Math.max(8, startGes - 40);
  let runde = 1, log = `${g.name} hebt die Fäuste. Runde 1.`, ausweichen = false;
  const schaden = () => Math.round(8 + S.spieler.werte.muskel / 6 + sim.skillLvl('kaempfen') * 1.5);
  const zeigen = () => {
    const leisten = [{ label: 'Du · Gesundheit', wert: S.spieler.werte.gesundheit - minGes, max: startGes - minGes, farbe: '#3ddc84' }, { label: g.name, wert: g.lp, max: g.max, farbe: '#ff4b5c' }];
    const cSchlag = sim.checkChance('kaempfen', g.d), cAus = clamp(5, 95, Math.round(50 + (S.spieler.werte.fitness - 20 - g.d * 3) + (sim.koerperMods().flucht || 0))), cEin = sim.checkChance('reden', g.d + 1, Math.round(-(g.mut - 50) / 3));
    const bild = { key: 'kampf_' + (lauf?.mid || ''), pfade: lauf ? bildFuer(mission(lauf.mid), mission(lauf.mid).szenen[lauf.sid]).pfade : [], platzhalter: comic.platzhalter({ farbe: '#ff3d6e', sfxWort: ['WUMMS!', 'KLATSCH!', 'BÄMM!', 'POW!'][runde % 4] }) };
    comic.zeige({ untertitel: `Nahkampf · Runde ${runde}`, bild, leisten, blasen: [{ typ: 'erz', t: log }], optionen: [
      { t: 'Zuschlagen', chance: cSchlag, sub: 'Kämpfen', sfx: 'faust', onWahl: () => aktion('schlag', cSchlag) },
      { t: 'Ausweichen & kontern', chance: cAus, sub: 'Fitness', onWahl: () => aktion('aus', cAus) },
      { t: 'Einschüchtern', chance: cEin, sub: 'Reden', onWahl: () => aktion('ein', cEin) },
      { t: 'Wegrennen', chance: clamp(5, 95, cAus + 10), sub: 'Fitness', onWahl: () => aktion('weg', clamp(5, 95, cAus + 10)) }] });
  };
  const aktion = (art, ch) => {
    const w = roll(), ok = w <= ch; let t = '';
    if (art === 'schlag') { if (ok) { const s = schaden() * (w <= 5 ? 2 : 1); g.lp -= s; g.mut -= 10; t = w <= 5 ? `Volltreffer! ${g.name} sieht kurz Sterne.` : rpick(rand, ['Dein Schlag sitzt.', 'Treffer. Es klatscht wie ein nasses Handtuch.', 'Du triffst. Das Publikum sagt „Uuuh“.']); sim.addXP('kaempfen', 6 * g.d); sfx('faust'); } else t = rpick(rand, ['Daneben. Du triffst nur Luft.', 'Dein Schwinger geht ins Leere.']); }
    if (art === 'aus') { if (ok) { ausweichen = true; const s = Math.round(schaden() * 0.6); g.lp -= s; t = 'Du tauchst weg und konterst. Elegant. Fast.'; sfx('faust'); } else t = 'Du weichst aus. In die falsche Richtung.'; }
    if (art === 'ein') { if (ok) { g.mut -= 30; t = rpick(rand, [`${g.name} wird unsicher.`, `Dein Blick wirkt. ${g.name} schluckt.`]); sim.addXP('reden', 4 * g.d); } else { g.mut += 5; t = `${g.name} lacht dich aus.`; } }
    if (art === 'weg') { if (ok) { sim.addWert('ausdauer', -10); return fertig('flucht'); } t = 'Du willst weg. Der Weg will nicht.'; }
    if (g.lp <= 0 || g.mut <= 0) { sim.addWert('ausdauer', -10); return fertig('sieg'); }
    // Gegner schlägt zurück
    if (!(art === 'aus' && ok)) {
      const trefferCh = clamp(10, 90, 45 + 3 * (g.d - sim.skillLvl('kaempfen')));
      if (roll() <= trefferCh) { const s = Math.round(6 + g.d * 1.6); sim.addWert('gesundheit', -s); t += ` ${g.name} trifft dich. Gesundheit −${s}.`; sfx('faust', { pitch: 0.8 }); }
      else t += ` ${g.name} verfehlt dich knapp.`;
    }
    sim.addWert('ausdauer', -4);
    if (S.spieler.werte.gesundheit <= minGes) { return fertig('niederlage'); }
    runde++;
    if (runde > 6) return fertig(g.lp / g.max < 0.5 ? 'sieg' : 'niederlage');
    log = t + ` Runde ${runde}.`; zeigen();
  };
  zeigen();
}

// ======================= Quest-Reiter =======================
// Laufende Zeitlimits (Pizza 29 Min., Lieferfristen): Grenze aus den Bedingungen „timer<=N“ der Mission
export function laufendeTimer() {
  return aktiveMissionen().filter(({ st }) => st.t0 != null).map(({ m, st }) => {
    const n = [...JSON.stringify(m.szenen).matchAll(/timer<=(\d+)/g)].map(x => +x[1]);
    return n.length ? { id: m.id, titel: m.titel, vergangen: Math.round(S.t - st.t0), limit: Math.max(...n) } : null;
  }).filter(Boolean);
}
export function questListe() {
  const list = aktiveMissionen().sort((a, b) => (a.m.art === 'haupt' ? 0 : 1) - (b.m.art === 'haupt' ? 0 : 1) || a.st.seit - b.st.seit);
  return list.map(({ m, st }) => ({ id: m.id, titel: m.titel, art: m.art, geber: m.geber, kurz: m.kurz ? T(m.kurz) : '', schritt: schrittText(m.id), ort: zielOrt(m.id), timer: laufendeTimer().find(t => t.id === m.id) || null }));
}
export const erledigt = () => Object.entries(S.missionen).filter(([, s]) => s.status === 'fertig').map(([id]) => mission(id)).filter(Boolean);

// Testzugriff (tools/test/dialoge.mjs)
export const wartenTest = min => warten(min);
export const kapitelEndeTest = () => kapitelEnde();
export const textTest = t => T(t);
