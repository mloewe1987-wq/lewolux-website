// Aktivitäten & wiederholbare Aufträge (docs/50-nebenquests.md Kap. 3 + 4): Darts, Poker, Wodka-Duell, Boccia, Kampfliga,
// Brutus-Training, Kiosk-Überfall, Friseur, Straßenrennen, Lieferungen (N-R-LIEF), Export (N-R-EXP), Pizza-Sonderfahrten (N-R-SONDER),
// Radio-Ticker und Polizeifunk (60-events Kap. 3.5/3.6).
import { D } from './data.js';
import { S, roll, rand, save } from './state.js';
import { clamp, rint, rpick, fill } from './util.js';
import * as sim from './sim.js';
import * as G from './game.js';
import { V as ui } from './ansicht.js';
import * as M from './mission.js';
import { sfx, senderName } from './audio.js';

const T = t => fill(t, G.platzhalterCtx());
const geld = n => sim.geldText(n);
function einsatzOk(n) { if (sim.geldGesamt() < n) { ui.toast(`Einsatz ${geld(n)} – zu wenig Geld.`, 'schlecht'); return false; } return true; }
function gewinn(n) { if (n > 0) { sim.erhalte(n); sfx('kasse'); } else if (n < 0) { sim.bezahle(Math.min(-n, sim.geldGesamt())); sfx('muenzen'); } ui.geldFlug(n); }
const fertig = (titel, text, ok, sm = 20) => ui.ergebnis(titel, text, ok, () => G.nachAktion(sm));

// ---------- N-AK-01 Darts ----------
export function darts() {
  const ort = sim.aktOrt()?.id;
  const gegner = ort === 'KAI-03' ? { name: 'Käpt\'n Hinnerk', d: 8, satz: 'wirft mit Pfeife im Mund' } : ort === 'ROS-11' ? { name: 'Lady Kette', d: 11, satz: 'poliert zwischen den Würfen ihre Kette' } : { name: 'Pommes-Fritz', d: 5, satz: 'isst nebenbei Pommes' };
  const einsatz = 20; if (!einsatzOk(einsatz)) return;
  let wurf = 0, du = 0, er = 0;
  const basis = () => clamp(10, 90, 50 + 3 * (sim.skillLvl('kaempfen') - 3) + Math.min(10, (S.statistik.darts || 0)) - Math.round(S.spieler.rausch * 5) + sim.zustandMalus());
  const runde = (text) => {
    if (wurf >= 3) {
      const sieg = du > er; S.statistik.darts = (S.statistik.darts || 0) + 1;
      gewinn(sieg ? einsatz : -einsatz); if (sieg && ort === 'KAI-03') S.ruf.F05 = (S.ruf.F05 || 0) + 1; sim.addXP('kaempfen', 15);
      return fertig('Darts', `${text}\nEndstand ${du} : ${er}. ${sieg ? `${gegner.name} zahlt ${geld(einsatz)}. „Revanche. Irgendwann.“` : `${gegner.name} kassiert. „Übung, Frischling.“`}`, sieg);
    }
    const b = basis();
    ui.szene({ titel: `Darts gegen ${gegner.name}`, text: `${text || `${gegner.name} ${gegner.satz}. Einsatz ${geld(einsatz)}, drei Aufnahmen.`}\nStand: Du ${du} · ${gegner.name} ${er} · Wurf ${wurf + 1}/3`, optionen: [
      { text: 'Triple 20', sub: '60 Punkte', chance: clamp(5, 95, b - 25), onWahl: () => wirf(60, b - 25) },
      { text: 'Bull', sub: '50 Punkte', chance: clamp(5, 95, b - 10), onWahl: () => wirf(50, b - 10) },
      { text: 'Sicher in die 19', sub: '19 Punkte', chance: clamp(5, 95, b + 25), onWahl: () => wirf(19, b + 25) }] });
  };
  const wirf = (pkt, ch) => {
    const w = roll(); sfx('wuerfel'); wurf++;
    let t; if (w <= clamp(5, 95, ch)) { du += pkt; t = pkt === 60 ? 'Triple 20. Die Kneipe schweigt.' : pkt === 50 ? 'Bull! Mitten rein.' : 'Sauber in die 19.'; } else { du += rint(rand, 1, 12); t = rpick(rand, ['Der Pfeil trifft die Wand, dann das Bild vom Kapitän, dann deinen Stolz.', 'Knapp daneben. Der Pfeil zittert beleidigt.']); }
    er += clamp(5, 60, Math.round(18 + gegner.d * 3 + (rand() - 0.5) * 30));
    runde(t);
  };
  runde('');
}

// ---------- N-AK-02 Poker (Hafen-Runde) ----------
export function poker() {
  const einsatz = 30; if (!einsatzOk(einsatz)) return;
  const D_ = rint(rand, 4, 7); let pott = einsatz * 2, phase = 0, staerke = rand(), bluffBonus = 0;
  const hand = () => staerke > 0.66 ? 'stark' : staerke > 0.33 ? 'mittel' : 'Müll';
  const tell = sim.skillLvl('reden') >= 6 ? rpick(rand, [' Hinnerk zieht an der Pfeife – er hat was.', ' Jörn kratzt sich am Ohr. Er blufft.', ' Auch Jörn grinst. Das ist neu.']) : '';
  const phasen = ['Startkarten', 'Flop', 'Turn & River'];
  const zug = (text) => {
    if (phase >= 3) {
      const gegner = rand() * 0.9 + 0.05, sieg = staerke + bluffBonus > gegner;
      gewinn(sieg ? pott - einsatz : -einsatz); sim.addXP('reden', 20);
      return fertig('Poker', `${text}\nShowdown: deine Hand ist ${hand()}. ${sieg ? `Der Pott gehört dir: +${geld(pott - einsatz)}.` : 'Jörn zeigt zwei Asse. Oder drei. Wer zählt das schon.'}`, sieg);
    }
    ui.szene({ titel: 'Poker · ' + phasen[phase], text: `${text || 'Pokertisch voller Kronkorken. Einsatz ' + geld(einsatz) + '.'}\nDeine Hand: ${hand()} · Pott ${geld(pott)}.${tell}`, optionen: [
      { text: 'Mitgehen', onWahl: () => { pott += 10; staerke = clamp(0, 1, staerke + (rand() - 0.45) * 0.3); phase++; zug('Du gehst mit.'); } },
      { text: 'Erhöhen (+20)', disabled: sim.geldGesamt() < einsatz + 20, onWahl: () => { pott += 40; bluffBonus += 0.05; staerke = clamp(0, 1, staerke + (rand() - 0.4) * 0.3); phase++; zug('Du erhöhst. Jörn schwitzt.'); } },
      { text: 'Bluffen', chance: sim.checkChance('reden', D_), sub: 'Reden', onWahl: () => { const r = sim.check('reden', D_); if (r.ok) { gewinn(pott - einsatz); return fertig('Poker', 'Alle steigen aus. Du zeigst deine Karten nicht. Niemals. +' + geld(pott - einsatz), true); } bluffBonus -= 0.15; phase++; zug('Hinnerk lacht. „Netter Versuch.“'); } },
      { text: 'Aussteigen', onWahl: () => { gewinn(-einsatz); fertig('Poker', 'Du legst ab. Vernünftig. Langweilig. −' + geld(einsatz), false); } }] });
  };
  zug('');
}

// ---------- N-AK-06 Wodka-Duell (BET-06) ----------
export function wodka() {
  let runde = 1, gurke = true; const ziele = [25, 40, 55, 70];
  const zug = (t) => {
    if (runde > 4) { gewinn(40); S.ruf.F03 = (S.ruf.F03 || 0) + 2; S.spieler.rausch = Math.min(3, S.spieler.rausch + 1.5); return fertig('Wodka-Duell', t + '\nIgor kippt vom Hocker. Du nicht. +40, Ruf Matrjoschkas +2. Fahren ist heute keine gute Idee.', true, 60); }
    const ch = M.chanceFuer({ wert: 'ausdauer', ziel: ziele[runde - 1] });
    ui.szene({ titel: `Wodka-Duell · Runde ${runde}`, text: (t || 'Barkeeper Igor stellt zwei Gläser hin. „Für Freundschaft.“') + `\nGlas ${runde} von 4.`, optionen: [
      { text: 'Trinken', chance: ch, sub: 'Ausdauer', onWahl: () => { const ok = roll() <= ch; S.spieler.rausch = Math.min(3, S.spieler.rausch + 0.6); sim.addWert('ausdauer', -6); if (!ok) { sim.addWert('schlaf', -40); return fertig('Wodka-Duell', 'Du wachst auf. Irgendwo. Mit Gurke.', false, 120); } runde++; zug('Runter damit. Die Bar klatscht.'); } },
      { text: 'Gurke essen (Pause)', disabled: !gurke, onWahl: () => { gurke = false; zug('Du isst eine Gurke. Igor nickt respektvoll.'); } },
      { text: 'Heimlich in den Blumenkübel', chance: sim.checkChance('schleichen', 8), sub: 'Schleichen', onWahl: () => { const r = sim.check('schleichen', 8); if (r.ok) { runde++; return zug('Der Gummibaum nimmt das Glas. Er wird es nicht überleben.'); } S.ruf.F03 = (S.ruf.F03 || 0) - 3; fertig('Wodka-Duell', 'Igor sieht es. „Das ist Beleidigung. Für den Baum.“ Ruf Matrjoschkas −3.', false); } },
      { text: 'Aufgeben', onWahl: () => fertig('Wodka-Duell', 'Du schiebst das Glas weg. Igor: „Vernünftig. Das ist selten.“', true, 10) }] });
  };
  zug('');
}

// ---------- N-AK-07 Boccia (BEL-12) ----------
export function boccia() {
  const einsatz = 10; if (!einsatzOk(einsatz)) return;
  let wurf = 0, du = 0, opas = 0;
  const zug = t => {
    if (wurf >= 3) { const sieg = du >= opas; gewinn(sieg ? einsatz : -einsatz); if (sieg) S.ruf.F01 = (S.ruf.F01 || 0) + 1; return fertig('Boccia', `${t}\n${du} : ${opas}. ${sieg ? 'Opa Franco: „Glück. Pures Glück.“ Opa Gino zahlt.' : 'Opa Gino: „Wieder kommen, Kind. Mit Gefühl.“'}`, sieg); }
    const b = 45 + Math.round(sim.skillLvl('fahren') * 1.5);
    ui.szene({ titel: `Boccia · Wurf ${wurf + 1}/3`, text: (t || 'Zwei Opas, ein Sandplatz, ein Neptun ohne Nase.') + `\nStand ${du} : ${opas}`, optionen: [
      { text: 'Legen', chance: clamp(5, 95, b + 15), onWahl: () => w(1, b + 15, 'Die Kugel rollt brav an die Kleine.') },
      { text: 'Schießen', chance: clamp(5, 95, b - 15), onWahl: () => w(2, b - 15, 'KLACK! Opa Ginos Kugel fliegt ins Beet.') },
      { text: 'Abprallen lassen', chance: clamp(5, 95, b - 25), onWahl: () => w(3, b - 25, 'Über die Bande. Die Opas verstummen.') }] });
  };
  const w = (p, ch, txt) => { wurf++; sfx('wuerfel'); if (roll() <= clamp(5, 95, ch)) du += p; else txt = 'Die Kugel hat eigene Pläne.'; opas += rint(rand, 0, 2); zug(txt); };
  zug('');
}

// ---------- N-AK-04 Kampfliga (NEO-13) ----------
const LIGA = [['„Bügeleisen“ Bert', 3, 'Er ist jetzt glatter als vorher.'], ['Zack & Zick', 5, 'Welcher war\'s? Egal, beide liegen.'], ['„Schlagsahne“ Siegrid', 7, 'Sie ist geschlagen. Sahne-Witz Ende.'], ['Abrissbirne', 9, 'Die Birne ist abgerissen.'], ['Glatzen-Mats', 11, 'Er glänzt. Aber er steht nicht mehr.'], ['„Kühlschrank Junior“ Wanja', 13, 'Der Kühlschrank ist abgetaut.'], ['Lady Kette', 15, 'Respekt. Sie gibt dir die Hand. Und ein Bier.'], ['Der Leuchtturm', 18, 'Der Leuchtturm ist gefallen. San Moro hat einen neuen Champ.']];
export function kampfliga() {
  const i = S.flags.liga || 0; if (i >= LIGA.length) return ui.toast('Du bist Champion. Gong-Günther poliert schon deinen Gürtel.', 'gut');
  const [name, d, spruch] = LIGA[i];
  ui.szene({ titel: '„Ring frei!“-Liga', text: `Gegner ${i + 1}/8: ${name} (D ${d}). Gong-Günther: „Einsatz ${geld(30)}. Sieg zahlt ${geld(40 * d)}.“`, optionen: [
    { text: 'In den Käfig', disabled: sim.geldGesamt() < 30, grund: 'Zu wenig Geld', onWahl: () => { ui.schliesseSzene(); gewinn(-30); M.kampf({ name, d, lp: 20 + d * 6, mut: 40 + d * 4 }, erg => {
      if (erg === 'sieg') { S.flags.liga = i + 1; gewinn(40 * d); S.ruf.F09 = (S.ruf.F09 || 0) + 2; S.strassenruf = (S.strassenruf || 0) + 5; fertig('Sieg!', spruch + (i + 1 === LIGA.length ? ' Gürtel „Neonfaust“!' : ''), true, 30); }
      else fertig('Niederlage', erg === 'flucht' ? 'Du kletterst über den Bauzaun. Buhrufe. Pommes fliegen.' : 'Du siehst die Glühbirnen doppelt. Bolle hilft dir hoch.', false, 30);
    }, true); } },
    { text: 'Lieber zuschauen', onWahl: () => ui.schliesseSzene() }] });
}

// ---------- N-AK-05 Brutus (BET-11) ----------
const BRUTUS = ['„NOCH EINE! Meine Oma drückt mehr, und die ist TOT! … War nett gemeint.“', '„DU HEBST WIE EIN PRAKTIKANT!“', '„Schwitzen ist nur Fett, das weint!“', '„Wer jammert, putzt die Hanteln!“', '„Ich bin nicht böse. Ich bin MOTIVIERT!“', '„Protein ist ein Gefühl!“', '„Atmen ist für Leute, die aufgeben!“ Leiser: „Doch, atme bitte.“', '„Guter Satz. GUTER SATZ! Ich hab Tränen. Das ist Schweiß.“'];
export function brutus() {
  ui.szene({ titel: 'Eisenkeller', text: 'Coach Brutus Bankdrück: ' + rpick(rand, BRUTUS) + '\nWas trainierst du? (Tagespass ' + geld(D.B.preise.tagespass) + ')', optionen: [
    { text: 'Bankdrücken', sub: 'Stärke', onWahl: () => { ui.schliesseSzene(); G.fuehreAus({ id: 'fitness_kraft', handler: 'training:kraft' }); } },
    { text: 'Laufband & Seilspringen', sub: 'Fitness', onWahl: () => { ui.schliesseSzene(); G.fuehreAus({ id: 'fitness_cardio', handler: 'training:cardio' }); } },
    { text: 'Sandsack', sub: 'Kämpfen', onWahl: () => { ui.schliesseSzene(); G.fuehreAus({ id: 'fitness_box', handler: 'training:box' }); } },
    { text: 'Doch nicht', onWahl: () => ui.schliesseSzene() }] });
}

// ---------- Kiosk-Überfall (nach H1-06) ----------
export function ueberfall() {
  const ort = sim.aktOrt(); const z = G.zeugenWert(ort);
  ui.szene({ titel: 'Überfall', kat: 'FA', text: `${ort.name}. Kasse, Kamera${z > 4 ? ', viele Leute' : ''}. Willst du das wirklich?`, optionen: [
    { text: '„Kasse auf, sofort!“', chance: sim.checkChance('reden', 4 + Math.round(z / 2)), sub: 'Einschüchtern', onWahl: () => tat(sim.check('reden', 4 + Math.round(z / 2))) },
    { text: 'Leise die Kasse leeren', chance: sim.checkChance('schleichen', 5 + Math.round(z / 2)), sub: 'Schleichen', onWahl: () => tat(sim.check('schleichen', 5 + Math.round(z / 2)), true) },
    { text: 'Doch nicht', onWahl: () => ui.schliesseSzene() }] });
  function tat(r, leise) {
    sfx(r.ok ? 'kasse' : 'alarm', { duck: true });
    const beute = r.ok ? rint(rand, 60, 160) : rint(rand, 0, 30);
    if (beute) gewinn(beute);
    const fp = r.ok ? (leise ? 70 : 110) : 140; const x = sim.addFP(fp);
    const kl = D.atmo.klatschr.find(k => k.id === 'KL-13'); if (kl && !leise) G.post(kl.von, T(kl.text));
    S.statistik.ueberfaelle = (S.statistik.ueberfaelle || 0) + 1;
    ui.ergebnis('Überfall', (r.ok ? `Die Kasse spuckt ${geld(beute)} aus. Raus hier!` : `Panikknopf. Du greifst ${geld(beute)} und rennst.`) + (x.nach > x.vorher ? ` Fahndung ${'★'.repeat(x.nach)}!` : ''), r.ok, () => G.nachAktion(5));
  }
}

// ---------- Friseur (Tarnung) ----------
export function friseur() {
  const preis = 25, st = sim.sterne();
  ui.szene({ titel: sim.aktOrt().name, text: st ? 'Neue Frisur, neues Gesicht. Fahndung −1 Stern.' : 'Nur nachschneiden? Klatsch gibt es gratis dazu.', optionen: [
    { text: `Haare schneiden (${geld(preis)})`, disabled: sim.geldGesamt() < preis, grund: 'Zu wenig Geld', onWahl: () => {
      gewinn(-preis); const info = D.B.fahndung.sterne.find(x => x.s === st - 1); if (st && info) { S.fahndung.fp = Math.max(0, info.fp + 1); if (st - 1 === 0) { S.fahndung.fp = 0; S.fahndung.kreis = null; } sfx('sternWeg'); }
      const klatsch = rpick(rand, ['„Hab gehört, eine Immobilienfirma fragt im ganzen Hafen nach Grundstücken. ‚Pandora Prime‘. Klingt wie ein Möbelhaus.“', '„Die Polizistin mit dem Wasser? Hat einen eigenen Kollegen angezeigt. Wer macht so was?“', '„Der Don hat Geburtstag bald. Achtundsechzig. Pizza will er. Bei Paolo!“']);
      ui.ergebnis('Neue Frisur', (st ? 'Du erkennst dich selbst kaum. Die Polizei hoffentlich auch nicht. ' : '') + klatsch, true, () => G.nachAktion(30, { versteck: 'klein' }));
    } }, { text: 'Doch nicht', onWahl: () => ui.schliesseSzene() }] });
}

// ---------- Harry (Pfandhaus, ROS-03): Beute & Autos ----------
export function harry() {
  const beute = Object.keys(S.inventar).filter(id => D.item[id]?.typ === 'beute' && S.inventar[id] > 0);
  const autoHier = S.autos.find(a => a.ort?.edge === sim.aktEdge().id && !a.ort.garage);
  const opts = beute.map(id => { const it = D.item[id], n = S.inventar[id], p = Math.max(1, Math.round((it.preis || 5) * 0.6)); return { text: `${it.name}${n > 1 ? ' ×' + n : ''}`, sub: `je ${geld(p)}`, onWahl: () => { G.gibItem(id, -n); gewinn(p * n); ui.ergebnis('Pfandhaus', `Harry: „${it.name}? ${rpick(rand, ['Getragen.', 'Kratzer.', 'Riecht komisch.'])} ${geld(p * n)}. Wo ist der Kratzer? Den mach ich gleich.“`, true, () => G.nachAktion(5)); } }; });
  if (autoHier) opts.push({ text: 'Auto verkaufen: ' + G.autoName(autoHier), sub: '~' + geld(G.hehlerPreis(autoHier, 'ROS-03').preis), onWahl: () => { const err = G.verkaufen(autoHier, 'ROS-03'); if (err) return ui.toast(err, 'schlecht'); ui.ergebnis('Pfandhaus', 'Harry: „Ein Auto? Ich bin Pfandleiher, kein … ach, gib her.“', true, () => G.nachAktion(15)); } });
  opts.push({ text: 'Nichts', onWahl: () => { ui.schliesseSzene(); ui.toast('Harry: „Komm wieder, wenn du was hast. Oder wenn du einsam bist. Ich hab Bowlingkugeln.“'); } });
  ui.szene({ titel: 'Pfandhaus Hosentasche', text: 'Gitarren, Uhren, ein Gebiss, Bowlingkugeln. Harry hebt die Lupe. „Wir kaufen ALLES.“', optionen: opts });
}

// ---------- N-R-RACE Straßenrennen (eigenes Auto) ----------
const ANSAGEN = ['„Bremspunkt bei der Möwe, Drift an der Mülltonne, Nitro auf der Geraden. Easy Mode.“', '„Heute ein Sprint bis zum Leuchtturm. Wer reinfällt, ist raus. Und nass.“', '„Heute nur Ladanovs. Fairness. Keiner kann schnell. Alle sind gleich langsam.“', '„Regen-Rennen. Die Straße ist Seife. Die Möwen haben Wetten auf Crash.“', '„Rundkurs durch Rostfeld. Die Biker haben die Schlaglöcher heute extra tief gemacht.“'];
export function rennen() {
  const auto = S.autos.find(a => a.ort?.edge === sim.aktEdge().id && !a.ort.garage);
  if (!auto) return ui.toast('Jacky Joystick: „Ohne Auto? Willst du rennen? Zu Fuß?“', 'schlecht');
  const einsatz = 50; if (!einsatzOk(einsatz)) return;
  const typ = D.carType.get(auto.typ); let runde = 1, punkte = 0, fehler = 0; const gD = rint(rand, 3, 6) + M.akt();
  const zug = t => {
    if (runde > 3) { const sieg = punkte >= 2; gewinn(sieg ? einsatz * 2 : -einsatz); sim.addXP('fahren', 40); if (sieg) S.strassenruf = (S.strassenruf || 0) + 3; return fertig('Straßenrennen', `${t}\n${sieg ? 'Erster! Jacky schwenkt die Flagge. +' + geld(einsatz * 2) : 'Zweiter. Also Letzter. −' + geld(einsatz)}`, sieg, 30); }
    const c = mod => clamp(5, 95, sim.checkChance('fahren', gD) + mod);
    ui.szene({ titel: `Rennen · Runde ${runde}/3`, autoTyp: auto.typ, text: (t || 'Jacky „Joystick“: ' + rpick(rand, ANSAGEN)) + `\n${G.autoName(auto)} · Tempo ${typ.tempo}/10 · Handling ${typ.handling}/10`, optionen: [
      { text: 'Vollgas', chance: c((typ.tempo - 5) * 4), sub: 'Tempo zählt', onWahl: () => r(c((typ.tempo - 5) * 4), 'Du drückst das Pedal durchs Bodenblech.') },
      { text: 'Linie halten', chance: c((typ.handling - 5) * 4 + 10), sub: 'Handling zählt', onWahl: () => r(c((typ.handling - 5) * 4 + 10), 'Ideallinie. Jacky nickt.') },
      { text: 'Abkürzung durch die Gasse', chance: c(-12), sub: 'riskant', onWahl: () => r(c(-12), 'Mülltonnen fliegen. Die Abkürzung zahlt sich aus.', 2) }] });
  };
  const r = (ch, txt, wert = 1) => { const ok = roll() <= ch; sfx(ok ? 'motorSport' : 'glas'); if (ok) { punkte += wert; fehler = 0; } else { fehler++; txt = 'Du verbremst dich.'; if (fehler >= 2) { auto.zustand = Math.max(1, auto.zustand - 20); txt = 'CRASH in die Reifenstapel. Zustand −20 %.'; } } runde++; zug(txt); };
  zug('');
}

// ---------- Dynamische Aufträge: Lieferung (N-R-LIEF) & Export (N-R-EXP) ----------
const WAREN = ['gefälschten Parmesan', 'drei Kanister „Olivenöl“', 'eine Kiste Hehler-Handys', 'einen Koffer „Unterlagen“', 'eine Torte für Nonna Pina', 'einen lebenden Hummer namens Herbert', 'Kassetten mit Lil-Pfand-Demos', 'Wodka Wolkow ohne Steuermarke', 'Plüsch-Pandas „mit Füllung“', 'eine Kiste Prunkfoll-Taschen'];
const LIEF_TEXTE = ['{wer}: „Bring {ware} zu {ziel}. Nicht reinschauen. Und nicht schütteln.“', '{wer}: „Liefer {ware} zu {ziel}. Was drin ist? Wer fragt, kriegt keine Antwort.“', '{wer}: „{ziel} wartet auf {ware}. Schnell, bevor es warm wird.“', '{wer} schiebt dir {ware} rüber. „Nach {ziel}. Du warst nie hier.“'];
export function lieferung() {
  if (Object.values(S.dyn || {}).some(d => d.vorlage === 'LIEF')) return ui.toast('Erst den offenen Lieferauftrag erledigen.', 'schlecht');
  const hier = sim.aktOrt(); const wer = hier.figur && !/^–/.test(hier.figur) ? hier.figur.replace(/\s*\(.*?\)/g, '').replace(/\b[FN]\d\d\s*/g, '').split(',')[0].trim() : 'Der Wirt';
  const kandidaten = D.city.orte.filter(o => o.id !== hier.id && !o.neu && o.typ !== 'polizei' && Math.hypot(o.x - hier.x, o.y - hier.y) > 900 && Math.hypot(o.x - hier.x, o.y - hier.y) < 3800);
  const ziel = rpick(rand, kandidaten); const ware = rpick(rand, WAREN); const dist = Math.hypot(ziel.x - hier.x, ziel.y - hier.y);
  const L = D.B.auftraege?.lieferung || { proKm: 22, basis: 20, fristProMeter: 1 / 60, fristBasis: 25 };
  const frist = Math.round(dist * L.fristProMeter + L.fristBasis); const lohn = Math.round(dist / 1000 * L.proKm + L.basis);
  const id = 'LIEF-' + (S.autoZaehler + S.t);
  const text = rpick(rand, LIEF_TEXTE).replace('{wer}', wer).replace('{ware}', ware).replace('{ziel}', ziel.name.replace(/„/g, '‚').replace(/“/g, '‘'));
  ui.szene({ titel: 'Lieferauftrag', text: text + `\nFrist ${frist} Min · Lohn ${geld(lohn)} bar.`, optionen: [
    { text: 'Annehmen', onWahl: () => { ui.schliesseSzene(); M.starteDyn({ id, vorlage: 'LIEF', titel: 'Lieferung: ' + ziel.name, art: 'neben', geber: wer, kurz: `${ware} zu ${ziel.name}.`, erste: 'los',
      szenen: { los: { id: 'los', typ: 'szene', ort: hier.id, titel: 'Ware abholen', aktion: 'Ware einpacken', text: [{ typ: 'erz', t: `Du packst ${ware} ein. Die Uhr läuft.` }], wahl: [], e: ['item lieferpaket', 'timer'], weiter: 'ab' },
        ab: { id: 'ab', typ: 'szene', ort: ziel.id, titel: 'Abgeben', aktion: 'Lieferung abgeben', text: [{ typ: 'erz', t: `${ziel.name}. Jemand nimmt das Paket entgegen, ohne Hallo.` }], wahl: [
          { t: 'Übergeben', bed: [`timer<=${frist}`], r: '„Pünktlich. Selten.“ Volles Geld.', e: ['item -lieferpaket', `geld+${lohn}`, 'xp fahren+20'], weiter: 'ende' },
          { t: 'Übergeben (zu spät)', bed: [`timer>${frist}`], r: '„Zu spät. Halber Preis. Und sag deinem Chef, ich bin enttäuscht.“', e: ['item -lieferpaket', `geld+${Math.round(lohn / 2)}`], weiter: 'ende' }], weiter: 'ende' } } }); M.spiele(id); } },
    { text: 'Ablehnen', onWahl: () => ui.schliesseSzene() }] });
}
const EXPORT_KLASSEN = { schrott: 'eine alte Schrottkarre', alltag: 'einen Alltagswagen', familie: 'einen Familienkombi', nutz: 'einen Transporter oder Pick-up' };
export function export_() {
  if (Object.values(S.dyn || {}).some(d => d.vorlage === 'EXP')) return ui.toast('Dima: „Erst den alten Auftrag. Dann reden wir.“', 'schlecht');
  const kl = rpick(rand, Object.keys(EXPORT_KLASSEN)); const eb = D.B.auftraege?.export?.bonus || [60, 140]; const bonus = rint(rand, eb[0], eb[1]); const id = 'EXP-' + (S.autoZaehler + S.t);
  ui.szene({ titel: 'Export-Auftrag', text: `Dima: „Container-nach-Osten-braucht-${EXPORT_KLASSEN[kl]}-Schloss-maximal-zwei-Hitze-egal-ich-zahl-${bonus}-extra.“`, optionen: [
    { text: 'Annehmen', onWahl: () => { ui.schliesseSzene(); M.starteDyn({ id, vorlage: 'EXP', titel: 'Export: ' + EXPORT_KLASSEN[kl], art: 'neben', geber: 'Dima Dobrow', kurz: `Bring ${EXPORT_KLASSEN[kl]} zu Dima (Export-Ankauf Wolkow).`, erste: 'z',
      szenen: { z: { id: 'z', typ: 'ziel', ziel: { typ: 'autoAbgabe', ort: 'BET-09', klasse: kl, schlossMax: 2, anzahl: 1 }, hinweis: `Verkaufe ${EXPORT_KLASSEN[kl]} bei Dima`, text: [], wahl: [], weiter: 'ende' } }, ende: [`geld+${bonus}`, 'ruf F03+2'] }); } },
    { text: 'Später', onWahl: () => ui.schliesseSzene() }] });
}
export { export_ as export };

// ---------- N-R-SONDER Pizza-Sonderfahrten (nach einer Pizza-Schicht, 20 %) ----------
const SONDER = [
  { t: 'Pizza für Don Vittorio. Mit Ananas. Von seinem Enkel. Als Scherz.', o: [['Ananas abkratzen', 'Der Don merkt nichts. Der Enkel ist enttäuscht.', ['ruf F01+2']], ['Liefern wie bestellt', 'Der Enkel lacht. Der Don nicht.', ['ruf F01-5', 'geld+15']]] },
  { t: 'Kunde bestellt jede Nacht um 3 Uhr eine Margherita. Er ist allein. Er will reden.', o: [['Zehn Minuten zuhören', 'Er erzählt von seiner Katze. Trinkgeld: großzügig.', ['geld+20', 'xp reden+15', 'zeit 10']], ['Schnell weiter', 'Er winkt dir nach. Lange.', []]] },
  { t: 'Eine Möwe hat die Pizza vom Roller geklaut. Sie sitzt auf dem Leuchtturm.', o: [['Hinterherklettern', 'Du holst die Pizza. Die Möwe holt sich den Rand.', ['wert ausdauer-10', 'geld+10']], ['Neue Pizza holen', 'Paolo zieht sie dir vom Lohn ab. Natürlich.', ['geld-8']]] },
  { t: 'Kindergeburtstag im Plattenpark. Die Eltern zahlen in Pfandbons.', o: [['Pfandbons annehmen', 'Du hast jetzt 43 Pfandbons. Gesamtwert: Liebe.', ['item pfandflaschen x5']], ['Auf Bargeld bestehen', 'Ein Vater zahlt murrend. In Münzen.', ['geld+12']]] },
];
export function sonderfahrt(weiter) {
  const s = rpick(rand, SONDER);
  ui.szene({ titel: 'Sonderfahrt', text: s.t, optionen: s.o.map(([t, r, e]) => ({ text: t, onWahl: () => { const chips = M.wende(e); ui.ergebnis('Sonderfahrt', r + (chips.length ? '\n' + chips.join(' · ') : ''), true, weiter); } })) });
}

// ---------- Radio (Text-Ticker statt Sprecherstimme, Regie 14.6) & Polizeifunk ----------
export function radioSnippet() {
  const st = sim.sterne();
  const pool = D.atmo.radio.filter(r => { const b = r.bed || ''; if (/^F(\d)/.test(b)) return +b[1] === st; if (/^F→0/.test(b)) return false; return b === '' || b === 'Zufall' || b === S.wetter || /Werbe/.test(r.sender || ''); });
  const r = rpick(rand, pool.length ? pool : D.atmo.radio); if (!r) return;
  ui.ticker('📻 ' + (r.sender?.split(/[–(]/)[0].trim() || senderName()) + ': ' + T(r.text));
}
export function funk(sterne, vorher) {
  if (!(S.flags.raffke_gekauft === 'ja' || G.hatItem('funkgeraet'))) return;
  const key = sterne === 0 && vorher > 0 ? 'F→0' : 'F' + sterne;
  const pool = D.atmo.funk.filter(f => f.bed.startsWith(key)); if (!pool.length) return;
  ui.ticker('🚨 Polizeifunk: ' + T(rpick(rand, pool).text));
}
