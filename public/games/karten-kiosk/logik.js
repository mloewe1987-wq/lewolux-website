// Karten-Kiosk – reine Spiel-Logik, ohne DOM (läuft auch in Node).
export const VERSION = 1;
export const ARTEN = ['team', 'fach', 'vitrine', 'deko', 'tisch', 'helfer'];

const ganz = (x, min, max, sonst = min) => {
  const n = typeof x === 'number' ? x : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : sonst;
};
const komma = (x, min, max, sonst) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : sonst);
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const liste = x => (Array.isArray(x) ? x : []);

export function neuerStand(D) {
  return {
    v: VERSION, muenzen: D.startMuenzen, sterne: 0,
    ausbau: { team: 0, fach: 0, vitrine: 0, deko: 0, tisch: 0, helfer: 0 },
    regal: [], karten: {}, vitrine: [], schlange: [],
    frei: 0, packs: 0, packsTeam: [], pechNeu: [], pechSuper: 0, pechRegen: 0, glitzer: 0, pechEpisch: 0,
    belohnt: [], fremd: {}, zug: null, geschenk: '', hilfe: {}, verkauft: 0, zeit: 0,
  };
}

/** Macht aus beliebigem Müll immer einen gültigen Spielstand. */
export function repariere(roh, { teams, karten, daten: D }) {
  const n = neuerStand(D), r = obj(roh), nT = teams.length;
  const ids = new Set(karten.map(k => k.id)), teamIds = new Set(teams.map(t => t.id));
  n.muenzen = ganz(r.muenzen, 0, D.maxMuenzen, D.startMuenzen);
  n.sterne = ganz(r.sterne, 0, 1e6, 0);
  for (const a of ARTEN) n.ausbau[a] = ganz(obj(r.ausbau)[a], 0, D.ausbau[a].length, 0);
  n.ausbau.team = Math.min(n.ausbau.team, nT - 1);
  const offen = n.ausbau.team + 1, platz = D.fachPlatz[n.ausbau.fach];
  for (let i = 0; i < nT; i++) {
    n.regal[i] = i < offen ? ganz(liste(r.regal)[i], 0, platz, 0) : 0;
    n.packsTeam[i] = ganz(liste(r.packsTeam)[i], 0, 1e6, 0);
    n.pechNeu[i] = ganz(liste(r.pechNeu)[i], 0, D.pechNeu, 0);
  }
  // Unbekannte Karten-IDs nie wegwerfen (andere Spielversion), sondern in 'fremd' aufheben
  const rk = { ...obj(r.fremd), ...obj(r.karten) }; let fremd = 0;
  for (const id of Object.keys(rk)) { const a = ganz(rk[id], 0, 999, 0); if (a > 0) { if (ids.has(id)) n.karten[id] = a; else if (/^[a-z]{2,12}-\d{1,3}$/.test(id) && fremd++ < 400) n.fremd[id] = a; } }
  for (let i = 0; i < D.vitrinePlatz[n.ausbau.vitrine]; i++) {
    const p = obj(liste(r.vitrine)[i]);
    if (typeof p.id === 'string' && ids.has(p.id)) {
      const s = karten.find(k => k.id === p.id).s;
      n.vitrine[i] = { id: p.id, rest: komma(p.rest, 0, D.vitrineZeit[s], D.vitrineZeit[s]) };
      if (!n.karten[p.id]) n.karten[p.id] = 1;
    } else n.vitrine[i] = null;
  }
  for (const k of liste(r.schlange).slice(0, D.schlangeMax)) {
    const o = obj(k);
    if (Number.isInteger(o.wunsch) && o.wunsch >= 0 && o.wunsch < offen) n.schlange.push({ nr: n.schlange.length + 1, typ: ganz(o.typ, 1, D.kundenArten, 1), wunsch: o.wunsch });
  }
  n.frei = ganz(r.frei, 0, 99, 0);
  n.packs = ganz(r.packs, 0, 1e7, 0);
  n.glitzer = ganz(r.glitzer, 0, 1e6, 0);
  n.pechEpisch = ganz(r.pechEpisch, 0, D.glitzer.garantie - 1, 0);
  n.pechSuper = ganz(r.pechSuper, 0, D.garantieSuper - 1, 0);
  n.pechRegen = ganz(r.pechRegen, 0, D.garantieRegenbogen - 1, 0);
  n.belohnt = [...new Set(liste(r.belohnt).filter(t => teamIds.has(t)))];
  n.geschenk = /^\d{4}-\d\d-\d\d$/.test(r.geschenk) ? r.geschenk : '';
  // aufgerissenes Päckchen, dessen Karten noch nicht gezeigt wurden
  const z = obj(r.zug), zk = liste(z.k).filter(x => Array.isArray(x) && ids.has(x[0]) && n.karten[x[0]]);
  if (Number.isInteger(z.t) && z.t >= -1 && z.t < offen && zk.length === D.kartenProPack && liste(z.k).length === zk.length) n.zug = { t: z.t, k: zk.map(x => [x[0], x[1] ? 1 : 0]) };
  for (const [k, w] of Object.entries(obj(r.hilfe)).slice(0, 40)) if (w === 1) n.hilfe[k] = 1;
  n.verkauft = ganz(r.verkauft, 0, 1e7, 0);
  n.zeit = komma(r.zeit, 0, 1e9, 0);
  return n;
}

export function ladeText(text, welt) {
  try {
    const r = JSON.parse(text), o = x => x && typeof x === 'object' && !Array.isArray(x);
    // unbrauchbar -> null, damit die Sicherung benutzt wird
    if (!o(r) || typeof r.muenzen !== 'number' || !o(r.karten) || !o(r.ausbau)) return null;
    return repariere(r, welt);
  } catch { return null; }
}

export function erstelleSpiel({ teams, karten, daten: D, stand = null, zufall = Math.random }) {
  const welt = { teams, karten, daten: D };
  const nachId = new Map(karten.map(k => [k.id, k]));
  const normale = karten.filter(k => k.s <= 5), epische = karten.filter(k => k.s === 6);
  const proTeam = teams.map(t => normale.filter(k => k.team === t.id)); if (epische.length) proTeam.push(epische); // letzte Albumseite = epische Karten
  let S, uhr, sperre, naechster, vitPause, helferF, helferB, kundenNr, ereignisse, geaendert;

  function lade(roh) {
    S = repariere(roh, welt);
    uhr = 0; sperre = { bedienen: 0, kauf: 0, pack: 0, legen: 0, tausch: 0, fach: teams.map(() => 0) };
    naechster = 0.3; vitPause = 1; helferF = 0; helferB = 0; kundenNr = S.schlange.length;
    ereignisse = []; geaendert = true;
    pruefeNot();
  }
  const melde = (typ, d = {}) => ereignisse.push({ typ, ...d });
  const wechsel = () => { geaendert = true; };
  const gibMuenzen = n => { S.muenzen = Math.min(D.maxMuenzen, S.muenzen + n); wechsel(); };
  const offen = () => S.ausbau.team + 1;
  const platz = () => D.fachPlatz[S.ausbau.fach];

  // ---------- Stufe ----------
  function stufeVon(st) {
    let l = 1; while (l < D.stufen.length && st >= D.stufen[l]) l++;
    if (l === D.stufen.length) l += Math.floor((st - D.stufen[l - 1]) / D.stufeDanach);
    return l;
  }
  const grenze = l => (l <= D.stufen.length ? D.stufen[l - 1] : D.stufen.at(-1) + (l - D.stufen.length) * D.stufeDanach);
  const stufe = () => stufeVon(S.sterne);
  function fortschritt() { const l = stufe(), a = grenze(l), b = grenze(l + 1); return { stufe: l, hat: S.sterne - a, braucht: b - a }; }
  function gibStern() {
    const alt = stufe(); S.sterne++; wechsel();
    if (stufe() > alt) { S.frei = Math.min(99, S.frei + 1); melde('stufe', { stufe: stufe() }); }
  }

  // ---------- Kunden & Regal ----------
  function neuerKunde() {
    const n = offen(), gew = [];
    for (let i = 0; i < n; i++) {
      let g = i === n - 1 ? 2 : 1;
      if (S.schlange.filter(k => k.wunsch === i).length >= 2 && n > 1) g = 0;
      gew.push(g);
    }
    const typen = []; for (let t = 1; t <= D.kundenArten; t++) if (!S.schlange.some(k => k.typ === t)) typen.push(t);
    S.schlange.push({ nr: ++kundenNr, typ: typen[Math.floor(zufall() * typen.length)], wunsch: waehle(gew) });
    wechsel(); melde('kunde');
  }
  function waehle(gew) {
    let s = 0; for (const g of gew) s += g;
    let r = zufall() * s;
    for (let i = 0; i < gew.length; i++) { r -= gew[i]; if (r < 0 && gew[i] > 0) return i; }
    for (let i = gew.length - 1; i >= 0; i--) if (gew[i] > 0) return i;
    return -1;
  }
  const fuellKosten = i => Math.min(platz() - S.regal[i], Math.max(1, Math.floor(S.muenzen / D.einkauf))) * D.einkauf;

  function fuelle(i, wer = 'kind') {
    if (!Number.isInteger(i) || i < 0 || i >= offen()) return { ok: false, grund: 'zu' };
    if (S.regal[i] > 0) return { ok: false, grund: 'voll' };
    if (uhr < sperre.fach[i]) return { ok: false, grund: 'warte' };
    const anzahl = Math.min(platz(), Math.floor(S.muenzen / D.einkauf));
    if (anzahl < 1) { pruefeNot(); return { ok: false, grund: 'geld' }; }
    S.muenzen -= anzahl * D.einkauf; S.regal[i] = anzahl;
    sperre.fach[i] = uhr + D.fuellPause; wechsel();
    if (wer === 'helfer') melde('helferFuellt', { fach: i, anzahl });
    return { ok: true, art: 'gefuellt', anzahl, kosten: anzahl * D.einkauf };
  }
  function bediene(i, wer = 'kind') {
    if (!Number.isInteger(i) || i < 0 || i >= offen()) return { ok: false, grund: 'zu' };
    if (uhr < sperre.bedienen || uhr < sperre.fach[i]) return { ok: false, grund: 'warte' };
    const k = S.schlange[0];
    if (!k) return { ok: false, grund: 'niemand' };
    if (k.wunsch !== i) return { ok: false, grund: 'falsch' };
    if (S.regal[i] < 1) return { ok: false, grund: 'leer' };
    S.regal[i]--; S.schlange.shift(); S.verkauft++;
    const preis = D.verkauf[Math.min(i, D.verkauf.length - 1)];
    gibMuenzen(preis);
    sperre.bedienen = uhr + D.bedienPause; helferB = 0;
    naechster = Math.max(naechster, 0.4);
    const erg = { ok: true, art: 'verkauft', preis, kunde: k, fach: i };
    if (wer === 'helfer') melde('helferBedient', { preis, kunde: k, fach: i });
    gibStern();
    return erg;
  }
  /** Fach angetippt: leer = auffüllen, sonst vordersten Kunden bedienen. */
  const tippeFach = i => (S.regal[i] === 0 ? fuelle(i) : bediene(i));

  /** Nie eine Sackgasse: 0 Münzen und das Gewünschte fehlt -> Gratis-Lieferung. */
  function pruefeNot() {
    if (S.muenzen >= D.einkauf) return;
    const k = S.schlange[0];
    const ziel = k ? k.wunsch : 0;
    if (k ? S.regal[ziel] > 0 : S.regal.some(n => n > 0)) return;
    S.regal[ziel] = Math.min(platz(), D.gratisPacks);
    sperre.fach[ziel] = uhr + D.fuellPause;
    wechsel(); melde('gratis', { fach: ziel, anzahl: S.regal[ziel] });
  }

  // ---------- Päckchen aufreißen ----------
  function zieheSeltenheit(ab = 1) {
    const g = [1, 2, 3, 4, 5].map(s => (s >= ab ? D.chance[s] : 0));
    return waehle(g) + 1;
  }
  function zieheKarte(t, s, schon) {
    let topf = [];
    for (let d = 0; d < 5 && !topf.length; d++) {
      topf = proTeam[t].filter(k => (k.s === s - d || (d && k.s === s + d)) && !schon.includes(k.id));
    }
    if (!topf.length) topf = proTeam[t];
    if (S.packsTeam[t] < D.neuBevorzugt) { const neu = topf.filter(k => !S.karten[k.id]); if (neu.length) topf = neu; }
    return topf[Math.min(topf.length - 1, Math.floor(zufall() * topf.length))];
  }
  /** womit wird das nächste Päckchen bezahlt? */
  function packZahlung(t) { return S.frei > 0 ? 'frei' : S.regal[t] > 0 ? 'regal' : S.muenzen >= D.einkauf ? 'muenze' : null; }
  function nimm(gezogen, k) { const neu = !S.karten[k.id]; S.karten[k.id] = Math.min(999, (S.karten[k.id] || 0) + 1); gezogen.push({ karte: k, neu }); }
  /** tauscht die schwächste gezogene Karte gegen eine epische (fehlende zuerst) */
  function episch(gezogen) {
    const alt = gezogen.reduce((a, g) => (g.karte.s < a.karte.s ? g : a)); let topf = epische.filter(k => !S.karten[k.id]); if (!topf.length) topf = epische;
    S.karten[alt.karte.id]--; if (!S.karten[alt.karte.id]) delete S.karten[alt.karte.id];
    gezogen.splice(gezogen.indexOf(alt), 1); nimm(gezogen, topf[Math.min(topf.length - 1, Math.floor(zufall() * topf.length))]);
  }
  const glitzerDa = () => epische.length > 0 && stufe() >= D.glitzer.abStufe;
  /** Glitzer-Päckchen: Karten aus allen offenen Teams, 1x Super oder besser sicher, gute Chance auf Episch */
  function oeffneGlitzer() {
    if (!glitzerDa()) return { ok: false, grund: 'zu' };
    if (uhr < sperre.pack) return { ok: false, grund: 'warte' };
    if (S.muenzen < D.glitzer.preis) return { ok: false, grund: 'geld' };
    S.muenzen -= D.glitzer.preis; sperre.pack = uhr + D.packPause;
    const gezogen = [];
    for (const ab of [2, 2, 3].slice(-D.kartenProPack)) {
      const offene = Array.from({ length: offen() }, (_, i) => i), luecke = offene.filter(i => proTeam[i].some(k => !S.karten[k.id])), w = luecke.length ? luecke : offene;
      nimm(gezogen, zieheKarte(w[Math.min(w.length - 1, Math.floor(zufall() * w.length))], zieheSeltenheit(ab), gezogen.map(g => g.karte.id)));
    }
    if (S.glitzer === 0 || S.pechEpisch >= D.glitzer.garantie - 1 || zufall() < D.glitzer.chance) { episch(gezogen); S.pechEpisch = 0; } else S.pechEpisch++;
    S.glitzer++; S.packs++;
    gezogen.sort((a, b) => a.karte.s - b.karte.s);
    S.zug = { t: -1, k: gezogen.map(g => [g.karte.id, g.neu ? 1 : 0]) };
    wechsel(); pruefeNot();
    return { ok: true, karten: gezogen, mit: 'glitzer' };
  }
  function oeffne(t) {
    if (!Number.isInteger(t) || t < 0 || t >= offen()) return { ok: false, grund: 'zu' };
    if (uhr < sperre.pack) return { ok: false, grund: 'warte' };
    const mit = packZahlung(t);
    if (!mit) { pruefeNot(); return { ok: false, grund: 'geld' }; }
    if (mit === 'frei') S.frei--; else if (mit === 'regal') S.regal[t]--; else S.muenzen -= D.einkauf;
    sperre.pack = uhr + D.packPause;
    const seltenheiten = Array.from({ length: D.kartenProPack }, () => zieheSeltenheit());
    const letzte = seltenheiten.length - 1;
    if (S.pechRegen >= D.garantieRegenbogen - 1 && !seltenheiten.includes(5)) seltenheiten[letzte] = 5;
    if (S.pechSuper >= D.garantieSuper - 1 && !seltenheiten.some(s => s >= 3)) seltenheiten[letzte] = zieheSeltenheit(3);
    const gezogen = [];
    for (const s of seltenheiten) nimm(gezogen, zieheKarte(t, s, gezogen.map(g => g.karte.id)));
    // Schutz vor Pech: nach ein paar Päckchen ohne neue Karte kommt sicher eine neue (gleiche Seltenheit oder die nächstliegende)
    if (gezogen.some(g => g.neu)) S.pechNeu[t] = 0;
    else {
      const fehlt = proTeam[t].filter(k => !S.karten[k.id]);
      if (fehlt.length && S.pechNeu[t] >= D.pechNeu) {
        const alt = gezogen.reduce((a, g) => (g.karte.s < a.karte.s ? g : a)), k = fehlt[waehle(fehlt.map(x => D.chance[x.s]))];
        S.karten[alt.karte.id]--; gezogen.splice(gezogen.indexOf(alt), 1); nimm(gezogen, k); S.pechNeu[t] = 0;
      } else S.pechNeu[t] = Math.min(D.pechNeu, S.pechNeu[t] + 1);
    }
    if (epische.length && zufall() < D.epischProPack) episch(gezogen);
    const best = Math.max(...gezogen.map(g => g.karte.s));
    S.pechSuper = best >= 3 ? 0 : Math.min(D.garantieSuper - 1, S.pechSuper + 1);
    S.pechRegen = best >= 5 ? 0 : Math.min(D.garantieRegenbogen - 1, S.pechRegen + 1);
    S.packs++; S.packsTeam[t]++;
    gezogen.sort((a, b) => a.karte.s - b.karte.s);
    S.zug = { t, k: gezogen.map(g => [g.karte.id, g.neu ? 1 : 0]) };
    wechsel(); pruefeNot();
    return { ok: true, karten: gezogen, mit };
  }

  // ---------- Album ----------
  const anzahl = id => S.karten[id] || 0;
  const doppelte = () => karten.filter(k => anzahl(k.id) > 1).map(k => ({ karte: k, anzahl: anzahl(k.id) - 1 })).sort((a, b) => b.karte.s - a.karte.s);
  const teamStand = t => ({ hat: proTeam[t].filter(k => anzahl(k.id) > 0).length, von: proTeam[t].length });
  const gesamt = () => ({ hat: normale.filter(k => anzahl(k.id) > 0).length, von: normale.length });
  const belohnungBereit = t => { if (!teams[t]) return false; const s = teamStand(t); return s.von > 0 && s.hat === s.von && !S.belohnt.includes(teams[t].id); };
  function holeBelohnung(t) {
    if (!teams[t] || !belohnungBereit(t)) return { ok: false };
    S.belohnt.push(teams[t].id); S.frei = Math.min(99, S.frei + 1); gibMuenzen(D.albumBelohnung);
    return { ok: true, muenzen: D.albumBelohnung };
  }

  // ---------- Vitrine ----------
  function legeInVitrine(id) {
    if (uhr < sperre.legen) return { ok: false, grund: 'warte' };
    const k = nachId.get(id); if (!k || anzahl(id) < 2) return { ok: false, grund: 'keine' };
    const p = S.vitrine.indexOf(null); if (p < 0) return { ok: false, grund: 'voll' };
    S.karten[id]--; S.vitrine[p] = { id, rest: D.vitrineZeit[k.s] };
    sperre.legen = uhr + D.legePause; wechsel();
    return { ok: true, platz: p };
  }
  function nimmAusVitrine(p) {
    if (uhr < sperre.legen) return { ok: false, grund: 'warte' };
    const v = S.vitrine[p]; if (!v) return { ok: false, grund: 'leer' };
    S.vitrine[p] = null; S.karten[v.id] = Math.min(999, anzahl(v.id) + 1);
    sperre.legen = uhr + D.legePause; wechsel();
    return { ok: true, id: v.id };
  }

  // ---------- Tauschen ----------
  const fehlende = () => { const r = []; for (let t = 0; t < offen(); t++) for (const k of proTeam[t]) if (!anzahl(k.id)) r.push(k); return r; };
  /** Was kann der Tausch bringen? Höchstens eine Stufe besser als die beste hingelegte Karte. */
  function tauschTopf(ids) { const best = Math.max(0, ...ids.map(id => nachId.get(id)?.s || 0)); return fehlende().filter(k => k.s <= best + 1); }
  function tausche(ids) {
    if (S.ausbau.tisch < 1) return { ok: false, grund: 'zu' };
    if (uhr < sperre.tausch) return { ok: false, grund: 'warte' };
    if (!Array.isArray(ids) || ids.length !== 3) return { ok: false, grund: 'drei' };
    const brauch = {}; for (const id of ids) brauch[id] = (brauch[id] || 0) + 1;
    for (const id in brauch) if (!nachId.has(id) || anzahl(id) - 1 < brauch[id]) return { ok: false, grund: 'keine' };
    if (!fehlende().length) return { ok: false, grund: 'komplett' };
    const f = tauschTopf(ids); if (!f.length) return { ok: false, grund: 'besser' };
    const zahl = {}; for (const k of f) zahl[k.s] = (zahl[k.s] || 0) + 1;
    const k = f[waehle(f.map(x => D.chance[x.s] / zahl[x.s]))];
    for (const id of ids) S.karten[id]--;
    S.karten[k.id] = 1; sperre.tausch = uhr + D.kaufPause; wechsel();
    return { ok: true, karte: k };
  }

  // ---------- Ausbau ----------
  function angebot(art) {
    const st = S.ausbau[art], tab = D.ausbau[art];
    const max = art === 'team' ? Math.min(tab.length, teams.length - 1) : tab.length;
    if (st >= max) return { art, stand: st, max, fertig: true };
    const [preis, abStufe] = tab[st];
    return { art, stand: st, max, fertig: false, preis, abStufe, frei: stufe() >= abStufe, geht: stufe() >= abStufe && S.muenzen >= preis };
  }
  function kaufe(art) {
    if (!ARTEN.includes(art)) return { ok: false, grund: 'zu' };
    if (uhr < sperre.kauf) return { ok: false, grund: 'warte' };
    const a = angebot(art);
    if (a.fertig) return { ok: false, grund: 'fertig' };
    if (!a.frei) return { ok: false, grund: 'stufe' };
    if (S.muenzen < a.preis) return { ok: false, grund: 'geld' };
    S.muenzen -= a.preis; S.ausbau[art]++;
    while (S.vitrine.length < D.vitrinePlatz[S.ausbau.vitrine]) S.vitrine.push(null);
    sperre.kauf = uhr + D.kaufPause; wechsel(); pruefeNot();
    return { ok: true, art, stand: S.ausbau[art], preis: a.preis };
  }

  // ---------- Tagesgeschenk ----------
  const geschenkDa = heute => S.sterne >= D.geschenkAbSterne && S.geschenk < heute;
  /** Uhr war falsch gestellt: ein Datum aus der Zukunft sperrt höchstens bis morgen. */
  function pruefeTag(heute) { if (S.geschenk > heute) { S.geschenk = heute; wechsel(); } }
  function holeGeschenk(heute) {
    if (!geschenkDa(heute)) return { ok: false };
    S.geschenk = heute; S.frei = Math.min(99, S.frei + 1); gibMuenzen(D.tagesgeschenk);
    return { ok: true, muenzen: D.tagesgeschenk };
  }

  // ---------- Zeit ----------
  function tick(dt) {
    dt = komma(dt, 0, 0.05, 0); if (!dt) return;
    uhr += dt; S.zeit += dt;
    if (S.schlange.length < D.schlangeMax) {
      naechster -= dt;
      if (naechster <= 0) { neuerKunde(); naechster = D.kundePause - D.dekoTempo * S.ausbau.deko; }
    }
    vitPause -= dt;
    for (let p = 0; p < S.vitrine.length; p++) {
      const v = S.vitrine[p]; if (!v) continue;
      v.rest = Math.max(0, v.rest - dt);
      if (v.rest <= 0 && vitPause <= 0) {
        const k = nachId.get(v.id), wert = D.kartenwert[k.s];
        S.vitrine[p] = null; vitPause = D.vitrineAbstand;
        gibMuenzen(wert); melde('vitrineVerkauft', { karte: k, wert, platz: p }); gibStern();
      }
    }
    if (S.ausbau.helfer >= 1) {
      const vorn = S.schlange[0], leer = vorn && S.regal[vorn.wunsch] === 0 ? vorn.wunsch : S.regal.findIndex((n, i) => i < offen() && n === 0);
      if (leer >= 0 && S.muenzen >= D.einkauf) { helferF += dt; if (helferF >= D.helferFuellZeit) { helferF = 0; fuelle(leer, 'helfer'); } } else helferF = 0;
    }
    if (S.ausbau.helfer >= 2) {
      const v = S.schlange[0];
      if (v && S.regal[v.wunsch] > 0) { helferB += dt; if (helferB >= D.helferBedienZeit) { helferB = 0; bediene(v.wunsch, 'helfer'); } } else helferB = 0;
    }
    pruefeNot();
  }

  lade(stand);
  return {
    get S() { return S; }, teams, karten, D, proTeam, nachId,
    lade, tick, offen, platz, stufe, fortschritt, fuellKosten, tippeFach, fuelle, bediene,
    packZahlung, oeffne, oeffneGlitzer, glitzerDa, gesamt, tauschTopf, epische, anzahl, doppelte, teamStand, belohnungBereit, holeBelohnung,
    legeInVitrine, nimmAusVitrine, fehlende, tausche, angebot, kaufe, geschenkDa, holeGeschenk, pruefeTag,
    zug: () => S.zug && { team: S.zug.t, karten: S.zug.k.map(([id, neu]) => ({ karte: nachId.get(id), neu: !!neu })) },
    zugGesehen() { if (S.zug) { S.zug = null; wechsel(); } },
    merke(id) { if (!S.hilfe[id]) { S.hilfe[id] = 1; wechsel(); } },
    holeEreignisse() { const e = ereignisse; ereignisse = []; return e; },
    geaendert() { const g = geaendert; geaendert = false; return g; },
    text: () => JSON.stringify(S),
  };
}

/** Prüft die Kartendaten (karten.js) und liefert eine Liste der Fehler. */
export function pruefeDaten(teams, karten) {
  const f = [], ids = new Set();
  if (!Array.isArray(teams) || !Array.isArray(karten) || !teams.length || !karten.length) return ['leer'];
  const t = new Set(teams.map(x => x.id));
  if (t.size !== teams.length) f.push('Team-IDs doppelt');
  for (const k of karten) {
    if (typeof k.id !== 'string' || ids.has(k.id)) f.push('Karten-ID ' + k.id); ids.add(k.id);
    if (k.s !== 6 && !t.has(k.team)) f.push('Team von ' + k.id);
    if (![1, 2, 3, 4, 5, 6].includes(k.s)) f.push('Seltenheit ' + k.id);
    if (!Number.isInteger(k.kraft) || k.kraft < 1 || k.kraft > 10) f.push('Kraft ' + k.id);
    if (!k.name) f.push('Name ' + k.id);
  }
  for (const x of teams) for (const s of [1, 2, 3, 4, 5]) if (!karten.some(k => k.team === x.id && k.s === s)) f.push(`Team ${x.id} ohne Seltenheit ${s}`);
  return f;
}
