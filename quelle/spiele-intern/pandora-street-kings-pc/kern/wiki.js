// Spiel-Wiki (Logik ohne DOM): Laden, Kategorien, Artikel als Blöcke, Links, Suche, Live-Teile aus dem Spielstand.
// Inhalt: data/wiki.json (Variante-unabhängig). Zahlen/Tabellen kommen über Platzhalter direkt aus den Spieldaten,
// damit das Wiki nie veraltet: {{b:pfad}} Zahl aus balance.json, {{g:pfad|zahl}} Geldbetrag in der gewählten Währung,
// Block-Platzhalter in eigener Zeile wie {{autos}}, {{tempo}}, {{missionen:haupt}}, {{orte:KAI}} (Liste: BAUSTEINE unten).
// Markdown-Teilmenge: ## Überschrift, - Liste, | Tabelle |, > Tipp, **fett**, [[artikel-id]] / [[artikel-id|Text]], [[karte:ORT-ID|Text]].
// Ausgabe für die Variante: Blöcke { typ: h|p|liste|tabelle|tipp, … } mit Spans { t: text|fett|link|karte|status, text, ziel?, ort?, art? }.
// Schnittstelle: docs/80-technik.md, Kapitel „V.9 Wiki“.
import { D } from './data.js';
import { S } from './state.js';
import * as sim from './sim.js';
import * as M from './mission.js';

let W = null, ladePromise = null, index = null;

// ---------- Laden ----------
export function ladeWiki(daten) {
  if (daten) { W = daten; index = null; return Promise.resolve(W); }
  if (W) return Promise.resolve(W);
  return ladePromise || (ladePromise = fetch('data/wiki.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('wiki.json: ' + r.status); return r.json(); }).then(j => { W = j; index = null; return W; }).catch(e => { ladePromise = null; throw e; }));
}
export const geladen = () => !!W;
export const info = () => W ? { titel: W.titel, stand: W.stand, start: W.start, anzahl: W.artikel.length } : null;
export const alleArtikel = () => W ? W.artikel : [];
export const artikelRoh = id => W?.artikel.find(a => a.id === id) || null;

// Kategorien mit ihren Artikeln (Reihenfolge wie in wiki.json)
export function kategorien() {
  if (!W) return [];
  return W.kategorien.map(k => ({ ...k, artikel: W.artikel.filter(a => a.kategorie === k.id).map(a => ({ id: a.id, titel: a.titel, kurz: a.kurz })) }));
}

// ---------- Hilfen ----------
const zahl = n => typeof n === 'number' ? (Number.isInteger(n) ? n.toLocaleString('de-DE') : String(+n.toFixed(2)).replace('.', ',')) : String(n);
const geld = n => sim.geldText(n);
function pfad(p) { let o = D.B; for (const k of String(p).split('.')) { if (o == null) return undefined; o = o[k]; } return o; }
const zweistellig = h => String(((h % 24) + 24) % 24).padStart(2, '0');
const zeitText = z => z ? `${zweistellig(z[0])}–${zweistellig(z[1])} Uhr` : 'jederzeit';
const ohnePlatzhalter = t => String(t || '').replace(/\{g:([^|}]*)\|([^}]*)\}/g, '$1/$2').replace(/\{[^{}]*\}/g, '').replace(/\s+/g, ' ').trim();
const stadtteilName = id => D.district.get(id)?.name || id;
const ortName = id => D.place.get(id)?.name || id;
let ohneStandAktiv = false;
const imSpiel = () => !ohneStandAktiv && !!(S && S.spieler);
const sterneText = n => n ? '★'.repeat(n) : '–';

// Inline-Platzhalter {{b:…}} und {{g:…}} → Text
function inlineWerte(text, fehler) {
  return text.replace(/\{\{([bg]):([^}]+)\}\}/g, (m, art, arg) => {
    const roh = /^-?\d+([.,]\d+)?$/.test(arg) ? +arg.replace(',', '.') : pfad(arg);
    if (roh == null || typeof roh === 'object') { fehler?.push('Wert fehlt: ' + m); return '?'; }
    return art === 'g' ? geld(roh) : zahl(roh);
  });
}

// Zeile → Spans (fett, Links, Karten-Links)
function spans(text, fehler) {
  const out = []; const re = /\*\*(.+?)\*\*|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g; let last = 0, m;
  text = inlineWerte(text, fehler);
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: 'text', text: text.slice(last, m.index) });
    if (m[1] != null) out.push({ t: 'fett', text: m[1] });
    else if (m[2].startsWith('karte:')) { const ort = m[2].slice(6); const ok = D.place.has(ort); if (!ok) fehler?.push('Ort unbekannt: ' + ort); out.push({ t: 'karte', ort, text: m[3] || ortName(ort), ok }); }
    else { const ziel = m[2].trim(); const a = artikelRoh(ziel); if (!a) fehler?.push('Link ins Leere: [[' + ziel + ']]'); out.push({ t: 'link', ziel, text: m[3] || a?.titel || ziel, ok: !!a }); }
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: 'text', text: text.slice(last) });
  return out;
}
const T = text => [{ t: 'text', text }];
const F = text => ({ t: 'fett', text });
const X = text => ({ t: 'text', text });
const L = (ziel, text) => ({ t: 'link', ziel, text: text || artikelRoh(ziel)?.titel || ziel, ok: !!artikelRoh(ziel) });
const K = (ort, text, gross = false) => ({ t: 'karte', ort, text: text || ortName(ort), ok: D.place.has(ort), gross });

// ---------- Missions-Status (live) ----------
// 'fertig' | 'aktiv' | 'offen' (verfügbar/Angebot) | 'gesperrt' | null (kein Spielstand)
export function missionsStatus(id) {
  if (!imSpiel()) return null;
  const st = S.missionen?.[id]?.status;
  if (st === 'fertig') return 'fertig';
  if (st === 'aktiv') return 'aktiv';
  const m = D.mission.get(id); if (!m) return null;
  try { return M.verfuegbar(m) ? 'offen' : 'gesperrt'; } catch { return 'gesperrt'; }
}
const STATUS_TEXT = { fertig: '✔ erledigt', aktiv: '▶ läuft gerade', offen: '● offen – hingehen', gesperrt: '🔒 noch gesperrt' };
function missionEintrag(m) {
  const sz = m.szenen?.[m.erste] || {};
  const z = [F(m.titel)];
  const st = missionsStatus(m.id);
  if (st) z.push(X(' '), { t: 'status', art: st, text: STATUS_TEXT[st] });
  z.push(X(`\nvon ${ohnePlatzhalter(m.geber)}`));
  if (sz.ort) z.push(X(' · '), K(sz.ort), X(` (${stadtteilName(D.place.get(sz.ort)?.stadtteil)})`));
  else z.push(X(' · startet per Nachricht'));
  z.push(X(' · 🕒 ' + zeitText(sz.zeit)));
  if (m.start === 'ort') z.push(X(' · ansprechen vor Ort'));
  if (m.vor?.length && st !== 'fertig' && st !== 'aktiv') z.push(X('\nnach: ' + m.vor.map(v => D.mission.get(v)?.titel || v).join(', ')));
  return z;
}

// ---------- Block-Bausteine (aus echten Daten) ----------
const tabelle = (kopf, zeilen) => ({ typ: 'tabelle', kopf: kopf.map(T), zeilen: zeilen.map(r => r.map(c => Array.isArray(c) ? c : T(String(c)))) });
const liste = punkte => ({ typ: 'liste', punkte });
function autoKmh(typ, fahrenLvl) { const a = D.B.bewegung.modi.auto; return Math.min(a.max, a.basis + a.proTempo * typ.tempo + a.proFahren * fahrenLvl); }
const echtSek = sm => { const A = D.B.bewegung.animation; return Math.max(A.min, Math.min(A.max, sm * A.proSM)); };
const sek = s => (s < 10 ? String(+s.toFixed(1)).replace('.', ',') : String(Math.round(s))) + ' s';

export const BAUSTEINE = {
  // Fortbewegung: Tempo und echte Dauer für 3 km
  tempo() {
    const m = D.B.bewegung.modi, lvl = imSpiel() ? sim.skillLvl('fahren') : 1, km = 3;
    const fit = imSpiel() && S.spieler.werte.fitness >= m.fuss.fitAb;
    const zeile = (name, kmh) => { const sm = km / kmh * 60; return [name, Math.round(kmh) + '\u00a0km/h', Math.round(sm) + '\u00a0Min', sek(echtSek(sm)).replace(' ', '\u00a0')]; };
    const autos = [...D.carType.values()];
    const lahm = autos.reduce((a, b) => b.tempo < a.tempo ? b : a), flott = autos.reduce((a, b) => b.tempo > a.tempo ? b : a);
    return [tabelle(['Wie', 'Tempo', '3 km Spielzeit', '3 km echt'], [
      zeile('Zu Fuß', fit ? m.fuss.kmhFit : m.fuss.kmh), zeile('Fahrrad / Flitzr', m.rad.kmh), zeile('Bus (ohne Warten)', m.bus.kmh),
      zeile(`Auto, Tempo ${lahm.tempo} (${lahm.name})`, autoKmh(lahm, lvl)), zeile(`Auto, Tempo 6`, autoKmh({ tempo: 6 }, lvl)), zeile(`Sportwagen, Tempo ${flott.tempo}`, autoKmh(flott, lvl))]),
    { typ: 'tipp', spans: T(`Gerechnet mit Fahren-Level ${lvl}${imSpiel() ? ' (dein aktueller Stand)' : ''}. Echte Dauer = ${zahl(D.B.bewegung.animation.proSM)} Sekunden pro Spielminute, mindestens ${zahl(D.B.bewegung.animation.min)} s, höchstens ${zahl(D.B.bewegung.animation.max)} s pro Reise.`) }];
  },
  // Alle Autotypen
  autos() {
    const kl = D.cars.klassenNamen, lvl = imSpiel() ? sim.skillLvl('fahren') : 1;
    const ALARM = ['–', 'ja', 'laut', 'Sirene'], GPS = ['–', 'ja', 'Tracker'];
    return [liste([...D.carType.values()].map(t => [F(`${t.marke} ${t.name}`), X(` · ${kl[t.klasse] || t.klasse} · Wert ${geld(t.wert)}\nTempo ${t.tempo}/10 (≈${Math.round(autoKmh(t, lvl))} km/h) · Handling ${t.handling}/10 · Kofferraum ${t.kofferraum}/5\nSchloss ${sterneText(t.schloss)} · Alarm ${ALARM[t.alarm] ?? t.alarm} · GPS ${GPS[t.gps] ?? t.gps}\nGesehen in: ${t.vorkommen.map(stadtteilName).join(', ')}${['luxus', 'super', 'spezial', 'oldtimer'].includes(t.klasse) ? ' (nur bei Ereignissen/Missionen)' : ''}`)]))];
  },
  werkzeuge() {
    return [liste(Object.entries(D.B.autos.werkzeuge).map(([st, w]) => { const it = w.item && D.item[w.item]; return [F(w.name), X(` · Werkzeug-Stufe ${st} · ${st === '0' ? 'nur Scheibe einschlagen (Handschuhfach)' : `öffnet Schloss bis ${'★'.repeat(+st)}`} · Grunddauer ${w.dauer} Min${it?.text ? ' · ' + it.text.replace(/\s*Öffnet.*$/, '') : ''}`)]; }))];
  },
  sterne() {
    return [tabelle(['Sterne', 'ab Punkten', 'Suchkreis', 'Abbau / 10 Min'], D.B.fahndung.sterne.map(s => ['★'.repeat(s.s), zahl(s.fp), zahl(s.radius) + ' m', zahl(s.abbau)]))];
  },
  wetter() {
    const Wt = D.B.wetter; const pm = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '±0';
    return [tabelle(['Wetter', 'Zeugen', 'Schleichen', 'Fahren'], Wt.zustaende.map(z => { const w = Wt.wirkung[z]; return [Wt.namen[z], '×' + zahl(w.zeugen), pm(w.schleichen), pm(w.fahren)]; }))];
  },
  phasen() {
    return [tabelle(['Tageszeit', 'Uhrzeit', 'Zeugen', 'Polizei'], D.B.phasen.map(p => [p.name, `${zweistellig(p.von)}–${zweistellig(p.bis)} Uhr`, '×' + zahl(p.zeugen), '×' + zahl(p.polizei)]))];
  },
  stadtteile() {
    const st = n => '●'.repeat(Math.max(1, Math.round(n / 2))) + '○'.repeat(5 - Math.max(1, Math.round(n / 2)));
    return [liste(D.city.stadtteile.map(d => [L('ort-' + d.id.toLowerCase(), d.name), X(` · Bande: ${M.FRAKTION[d.bande] || '–'}\nReichtum ${st(d.werte.reichtum)} · Polizei ${st(d.werte.polizei)} · Zeugen ${st(d.werte.zeugen)} · Banden ${st(d.werte.gang)}`)]))];
  },
  orte(id) {
    const orte = D.city.orte.filter(o => o.stadtteil === id);
    return [liste(orte.map(o => [F(o.name), X(` · ${o.typText} · 🕒 ${o.oeffnung?.immer ? 'immer offen' : (o.oeffnung?.text || '–')}\n${ohnePlatzhalter(o.tun)}\n`), K(o.id, '📍 Auf Karte zeigen', true)]))];
  },
  missionen(art) {
    const alle = D.missionen.missionen.filter(m => m.art === art);
    if (art === 'neben') return [liste(alle.map(missionEintrag))];
    const out = [];
    for (const akt of [...new Set(alle.map(m => m.akt ?? 0))].sort()) {
      out.push({ typ: 'h', spans: T(akt === 0 ? 'Prolog' : `Akt ${akt}`) });
      out.push(liste(alle.filter(m => (m.akt ?? 0) === akt).map(missionEintrag)));
    }
    return out;
  },
  // Fortschritt (live): x von y erledigt
  fortschritt(art) {
    if (!imSpiel()) return [];
    const alle = D.missionen.missionen.filter(m => !art || m.art === art), f = alle.filter(m => S.missionen?.[m.id]?.status === 'fertig').length;
    return [{ typ: 'tipp', spans: [X('Dein Stand: '), F(`${f} von ${alle.length}`), X(' erledigt.')] }];
  },
  jobs() {
    const J = D.B.jobs;
    return [liste(Object.values(J.liste).map(j => [F(j.name), X(' · '), K(j.ort), X(` · ${geld(j.stundenlohn)}/Std aufs Konto${j.trinkgeld?.[1] ? ` + Trinkgeld ${geld(j.trinkgeld[0])}–${geld(j.trinkgeld[1])} bar` : ''}${j.voraussetzung?.muskel ? ` · ab Stärke ${j.voraussetzung.muskel}` : ''}${j.koerperlich ? ' · körperlich (Hunger, Schlaf)' : ''}`)])),
      tabelle(['Schicht (Spielzeit)', 'echt'], J.schichten.map(s => [s.min >= 60 ? s.min / 60 + ' Std' : s.min + ' Min', echtDauer(s.min * J.echtFaktor)]))];
  },
  taeglich() {
    return [liste(D.quests.taeglich.map(t => { const ok = imSpiel() && S.taeglich?.tag === sim.tag() && S.taeglich.erledigt?.[t.id]; return [X(t.text + ' · '), F(geld(t.belohnung) + ' aufs Konto'), ...(imSpiel() ? [X(' '), { t: 'status', art: ok ? 'fertig' : 'offen', text: ok ? '✔ heute erledigt' : '○ heute offen' }] : [])]; }))];
  },
  essen() {
    const it = Object.entries(D.item).filter(([, i]) => i.typ === 'essen' && i.preis > 0).sort((a, b) => a[1].preis - b[1].preis);
    return [tabelle(['Essen/Trinken', 'Preis', 'Satt', 'Extra'], it.map(([, i]) => { const w = i.wirkung || {}; return [i.name, geld(i.preis), '+' + (w.hunger || 0), [w.schlaf ? `Schlaf +${w.schlaf}` : '', w.protein ? 'Protein' : '', w.rausch ? `Rausch +${zahl(w.rausch)}` : '', w.gesundheit ? `Gesundheit +${w.gesundheit}` : '', w.crash ? 'Crash!' : ''].filter(Boolean).join(', ') || '–']; }))];
  },
  laeden() {
    const out = Object.entries(D.items.shops).map(([ort, ids]) => [K(ort, ortName(ort)), X(` (${stadtteilName(D.place.get(ort)?.stadtteil)}): ` + ids.map(id => `${D.item[id].name} ${geld(D.item[id].preis)}`).join(', '))]);
    const TYPN = { supermarkt: 'Alle anderen Supermärkte', kiosk: 'Alle anderen Kioske', kleidung: 'Alle anderen Kleiderläden' };
    for (const [typ, ids] of Object.entries(D.items.typShops || {})) out.push([F(TYPN[typ] || typ), X(': ' + ids.map(id => `${D.item[id].name} ${geld(D.item[id].preis)}`).join(', '))]);
    return [liste(out)];
  },
  kleidung() {
    return [liste(Object.values(D.item).filter(i => i.typ === 'kleidung' && i.preis > 0 && !i.name.startsWith('Gesines')).map(i => [F(i.name), X(` · ${geld(i.preis)}${i.wirkung?.tarnung ? ' · Tarnung' : ''} · ${i.text}`)]))];
  },
  ausruestung() {
    // Alles mit „slot“ in items.json ist tragbar und auf dem Avatar sichtbar (outfit.js). Reihenfolge = Zeichenreihenfolge.
    const SL = [['oberkoerper', 'Oberkörper'], ['jacke', 'Weste/Aufnäher'], ['hals', 'Hals'], ['kopf', 'Kopf'], ['augen', 'Augen'], ['tasche', 'Tasche'], ['hand', 'Hand']];
    return [liste(SL.map(([s, n]) => [F(n + ': '), X([...new Set(Object.values(D.item).filter(i => i.slot === s).map(i => i.name))].join(', ') || '–')]))];
  },
  hehler() {
    const H = D.B.hehler;
    return [liste(Object.entries(H).filter(([k, v]) => /^[A-Z]{3}-\d\d$/.test(k) && v.name).map(([ort, h]) => [F(h.name), X(' · '), K(ort), X(` · nimmt Schloss bis ${'★'.repeat(h.maxSchloss)}${h.ueberSchlossFaktor ? ' (darüber: „Export Ost“ mit Abschlag)' : ''} · höchstens ${h.tageslimit} Autos pro Tag`)]))];
  },
  bus() {
    const ph = { tag: 'tagsüber', abend: 'abends', nacht: 'nachts' };
    return [liste(D.city.buslinien.map(b => [F(b.name), X(`: ${b.verlauf}\n` + Object.entries(b.takt).map(([k, v]) => v ? `${ph[k] || k} alle ${v} Min` : `${ph[k] || k} kein Bus`).join(' · ') + ` · Betrieb ${b.betrieb[0]} bis ${b.betrieb[1]} Uhr · ${b.stops.length} Haltestellen`)]))];
  },
  garagen() {
    return [liste(Object.entries(D.B.garagen).map(([ort, g]) => [F(g.name), X(' · '), K(ort), X(` · ${g.plaetze} Platz · ${geld(g.mieteWoche)} pro Woche`)]))];
  },
  skills() {
    return [liste(D.B.skills.liste.map(s => { const lv = imSpiel() ? S.spieler.skills?.[s.id]?.lvl : null; return [F(s.name), X((s.abAkt ? ` (ab Akt ${s.abAkt})` : '') + (lv ? ` · dein Level: ${lv}` : ''))]; }))];
  },
  herkunft() {
    return [liste(D.B.skills.herkunft.map(h => [F(ohnePlatzhalter(h.name.replace('{/in}', ''))), X(` · +${D.B.skills.herkunftBonus} Level auf ${h.skills.map(sim.skillName).join(' und ')} · ${ohnePlatzhalter(h.text)}`)]))];
  },
  koerper() {
    const km = D.B.werte.koerperMods, pm = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
    return [tabelle(['Körper', 'Kämpfen', 'Schleichen', 'Flucht'], D.B.werte.koerperstufen.map(k => [k.name, pm(km[k.stufe].kaempfen), pm(km[k.stufe].schleichen), pm(km[k.stufe].flucht)]))];
  },
  // Live: Geld & Schulden
  live_geld() {
    if (!imSpiel()) return [];
    const z = [X('Gerade: Bargeld '), F(geld(S.spieler.bargeld)), X(' · Konto '), F(geld(S.spieler.konto))];
    if (S.flags?.frist_tag && S.missionen?.['H1-12']?.status !== 'fertig' && !S.flags.schulden_weg) { const rest = S.flags.frist_tag - sim.tag(); z.push(X(' · Schulden bei Sugar Sascha '), F(geld(M.schuld())), X(rest > 0 ? ` (noch ${rest} Tag${rest === 1 ? '' : 'e'})` : rest === 0 ? ' (heute fällig!)' : ' (überfällig!)')); }
    return [{ typ: 'tipp', spans: z }];
  },
  live_fahndung() {
    if (!imSpiel()) return [];
    const st = sim.sterne();
    return [{ typ: 'tipp', spans: st ? [X('Gerade: '), F('★'.repeat(st)), X(` · ${Math.round(S.fahndung.fp)} Fahndungspunkte. Abtauchen!`)] : T('Gerade sucht dich niemand. Genieß es.') }];
  },
};
function echtDauer(min) { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} Std${m ? ' ' + m + ' Min' : ''}` : `${m} Min`; }

// ---------- Artikel bauen ----------
// text darf ein String oder ein Array von Zeilen sein (wiki.json nutzt Zeilen-Arrays, damit es lesbar bleibt)
const textVon = a => Array.isArray(a.text) ? a.text.join('\n') : String(a.text || '');
// opt.ohneLive: Spielstand ignorieren (Suche, Prüfung). Ergebnis: { id, titel, kategorie, kurz, stichworte, bloecke, fehler[] }
export function artikel(id, opt = {}) {
  const a = artikelRoh(id); if (!a) return null;
  const fehler = [];
  const bloecke = [];
  const zeilen = textVon(a).replace(/\r/g, '').split('\n');
  let absatz = [], punkte = null, tab = null;
  const flush = () => {
    if (absatz.length) { bloecke.push({ typ: 'p', spans: spans(absatz.join(' '), fehler) }); absatz = []; }
    if (punkte) { bloecke.push(liste(punkte)); punkte = null; }
    if (tab) { bloecke.push({ typ: 'tabelle', kopf: tab[0], zeilen: tab.slice(1) }); tab = null; }
  };
  const lebend = !opt.ohneLive;
  for (const roh of zeilen) {
    const z = roh.trim();
    if (!z) { flush(); continue; }
    const bs = z.match(/^\{\{([a-z_]+)(?::([^}]+))?\}\}$/);
    if (bs) {
      flush();
      const f = BAUSTEINE[bs[1]];
      if (!f) { fehler.push('Baustein unbekannt: ' + z); continue; }
      if (!lebend && (bs[1].startsWith('live_') || bs[1] === 'fortschritt')) continue;
      try { bloecke.push(...(lebend ? f(bs[2]) : ohneStand(() => f(bs[2])))); } catch (e) { fehler.push('Baustein ' + z + ': ' + e.message); }
      continue;
    }
    if (z.startsWith('## ')) { flush(); bloecke.push({ typ: 'h', spans: spans(z.slice(3), fehler) }); continue; }
    if (z.startsWith('> ')) { flush(); bloecke.push({ typ: 'tipp', spans: spans(z.slice(2), fehler) }); continue; }
    if (/^[-*] /.test(z)) { if (absatz.length || tab) { const p = punkte; punkte = null; flush(); punkte = p; } (punkte ||= []).push(spans(z.slice(2), fehler)); continue; }
    if (z.startsWith('|')) {
      if (absatz.length || punkte) flush();
      const zellen = zellenVon(z);
      if (zellen.every(c => /^:?-{2,}:?$/.test(c))) continue; // Trennzeile
      (tab ||= []).push(zellen.map(c => spans(c, fehler))); continue;
    }
    if (punkte || tab) flush();
    absatz.push(z);
  }
  flush();
  return { id: a.id, titel: a.titel, kategorie: a.kategorie, kurz: a.kurz, stichworte: a.stichworte || [], bloecke, fehler };
}
// Tabellenzeile in Zellen teilen – „|“ in [[Link|Text]] trennt nicht
function zellenVon(z) {
  const out = []; let akt = '', tiefe = 0;
  const s = z.replace(/^\|/, '').replace(/\|$/, '');
  for (let i = 0; i < s.length; i++) {
    if (s.startsWith('[[', i)) { tiefe++; akt += '[['; i++; continue; }
    if (s.startsWith(']]', i) && tiefe) { tiefe--; akt += ']]'; i++; continue; }
    if (s[i] === '|' && !tiefe) { out.push(akt.trim()); akt = ''; continue; }
    akt += s[i];
  }
  out.push(akt.trim());
  return out;
}
// Baustein ohne Spielstand rendern (für Suche/Prüfung, damit Live-Werte den Index nicht verändern)
function ohneStand(fn) { ohneStandAktiv = true; try { return fn(); } finally { ohneStandAktiv = false; } }

// Spans/Blöcke → reiner Text (Suche, Prüfungen, Desktop-Tooltips)
export const spansText = sp => (sp || []).map(s => s.text).join('');
export function blockText(b) {
  if (b.typ === 'liste') return b.punkte.map(spansText).join('\n');
  if (b.typ === 'tabelle') return [b.kopf, ...b.zeilen].map(r => r.map(spansText).join(' | ')).join('\n');
  return spansText(b.spans);
}
export const artikelText = art => art ? [art.titel, art.kurz, ...art.bloecke.map(blockText)].join('\n') : '';

// Alle Links eines Artikels (für „Siehe auch“ und Prüfungen)
export function links(art) {
  const out = new Set(); const geh = sp => sp.forEach(s => s.t === 'link' && out.add(s.ziel));
  for (const b of art.bloecke) { if (b.spans) geh(b.spans); if (b.punkte) b.punkte.forEach(geh); if (b.zeilen) [b.kopf, ...b.zeilen].forEach(r => r.forEach(geh)); }
  return [...out];
}

// ---------- Suche ----------
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9★]+/g, ' ').trim();
function baueIndex() {
  index = W.artikel.map(a => { const art = artikel(a.id, { ohneLive: true }); const voll = artikelText(art); return { id: a.id, titel: norm(a.titel), stich: norm((a.stichworte || []).join(' ')), kurz: norm(a.kurz), text: norm(voll), roh: voll }; });
}
// Ergebnis: [{ id, titel, kurz, kategorie, auszug }] (beste zuerst)
export function suche(q, max = 30) {
  if (!W) return [];
  const toks = norm(q).split(' ').filter(t => t.length >= 2 || /\d/.test(t));
  if (!toks.length) return [];
  if (!index) baueIndex();
  const res = [];
  for (const e of index) {
    let score = 0, alle = true;
    for (const t of toks) {
      let s = 0;
      if (e.titel.split(' ').some(w => w.startsWith(t))) s += 20; else if (e.titel.includes(t)) s += 12;
      if (e.stich.includes(t)) s += 8;
      if (e.kurz.includes(t)) s += 4;
      const n = e.text.split(t).length - 1; if (n) s += Math.min(6, n);
      if (!s) { alle = false; break; }
      score += s;
    }
    if (!alle) continue;
    const a = artikelRoh(e.id);
    res.push({ id: e.id, titel: a.titel, kurz: a.kurz, kategorie: a.kategorie, auszug: auszug(e.roh, toks), score });
  }
  return res.sort((a, b) => b.score - a.score || a.titel.localeCompare(b.titel, 'de')).slice(0, max).map(({ score, ...r }) => r);
}
function auszug(roh, toks) {
  const zeilen = roh.split('\n').slice(2);
  const z = zeilen.find(l => toks.every(t => norm(l).includes(t))) || zeilen.find(l => toks.some(t => norm(l).includes(t)));
  if (!z) return '';
  return z.length > 110 ? z.slice(0, 108).replace(/\s+\S*$/, '') + ' …' : z;
}

// ---------- Prüfung (tools/wiki-check.mjs, auch im Spiel nutzbar) ----------
export function pruefe() {
  const fehler = [];
  const ids = new Set();
  for (const a of W.artikel) {
    if (ids.has(a.id)) fehler.push('Doppelte Artikel-ID: ' + a.id); ids.add(a.id);
    if (!W.kategorien.some(k => k.id === a.kategorie)) fehler.push(`${a.id}: Kategorie unbekannt (${a.kategorie})`);
    for (const f of ['titel', 'kurz', 'text']) if (!a[f] || !(f === 'text' ? textVon(a) : String(a[f])).trim()) fehler.push(`${a.id}: Feld „${f}“ fehlt`);
    if (!Array.isArray(a.stichworte) || !a.stichworte.length) fehler.push(`${a.id}: keine Stichworte`);
    const art = artikel(a.id, { ohneLive: true });
    for (const f of art.fehler) fehler.push(`${a.id}: ${f}`);
    const txt = artikelText(art) + ' ' + textVon(a).replace(/\{\{[a-z_]+(:[^}]+)?\}\}|\{\{[bg]:[^}]+\}\}|\[\[[^\]]+\]\]/g, '');
    const ph = txt.match(/\b(TODO|TBD|FIXME|XXX|Lorem|ipsum|Platzhalter)\b|\?\?\?|\{\{|\}\}|\[\[|\]\]|\bundefined\b|\bNaN\b|\[object/);
    if (ph) fehler.push(`${a.id}: Platzhalter/Rest gefunden („${ph[0]}“)`);
  }
  if (W.start?.artikel) for (const id of W.start.artikel) if (!ids.has(id)) fehler.push('Startseite verlinkt unbekannten Artikel: ' + id);
  for (const k of W.kategorien) if (!W.artikel.some(a => a.kategorie === k.id)) fehler.push('Kategorie ohne Artikel: ' + k.id);
  // Abdeckung: jede Mission, jedes Auto, jeder Stadtteil kommt irgendwo vor
  const gesamt = W.artikel.map(a => artikelText(artikel(a.id, { ohneLive: true }))).join('\n');
  for (const m of D.missionen.missionen) if (!gesamt.includes(m.titel)) fehler.push(`Mission fehlt im Wiki: ${m.id} „${m.titel}“`);
  for (const t of D.carType.values()) if (!gesamt.includes(`${t.marke} ${t.name}`)) fehler.push(`Auto fehlt im Wiki: ${t.id} ${t.marke} ${t.name}`);
  for (const d of D.city.stadtteile) { if (!ids.has('ort-' + d.id.toLowerCase())) fehler.push(`Stadtteil ohne Artikel: ${d.id} ${d.name}`); if (!gesamt.includes(d.name)) fehler.push('Stadtteil fehlt: ' + d.name); }
  for (const o of D.city.orte) if (!gesamt.includes(o.name)) fehler.push(`Ort fehlt im Wiki: ${o.id} ${o.name}`);
  for (const j of Object.values(D.B.jobs.liste)) if (!gesamt.includes(j.name)) fehler.push('Job fehlt: ' + j.name);
  for (const t of D.quests.taeglich) if (!gesamt.includes(t.text)) fehler.push('Tagesauftrag fehlt: ' + t.text);
  // Erreichbarkeit: jeder Artikel ist über Kategorie erreichbar; verwaiste Links schon oben
  return { fehler, artikel: W.artikel.length, kategorien: W.kategorien.length };
}
