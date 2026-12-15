// Klickwerk – Sets Teil A: Küste, New York, Bauernhof, Burg, Fahrzeuge, Eisenbahn, Zimmer
import { V, base, discX, discZ, tree, fir, fig, house, crenel, crenelRing, car, bogie, rails, flowers, bushes, fence, water, rock, lineYZ } from './kit.js';

/* ================= Hilfen ================= */
function lighthouse(v, o) {
  // Turm aus großen Rundsteinen (wie im Bausatz), Galerie mit Geländer, Laternenhaus, Kuppel
  const c = o.cx ?? 7, cz = o.cz ?? c, r = o.r || 2.6, hb = o.hb || 9, y0 = o.y0 ?? 1, taper = o.taper ?? 0.8;
  const bands = o.bands || ['white'], bh = o.bh || 2;
  // optional: Konsole (breite Rundplatte) zwischen zwei Turmsteinen, z. B. für Erker
  const cons = o.console, yAt = (lv) => y0 + lv * 3 + (cons && lv >= cons.lv ? 1 : 0);
  let D = 0;
  for (let lv = 0; lv < hb; lv++) {
    D = Math.max(2, Math.round(2 * (r - taper * lv / hb)));
    const col = o.spiral ? bands[lv % 2] : bands[Math.floor(lv / bh) % bands.length];
    if (cons && lv === cons.lv) v.part('round', c - cons.D / 2, cz - cons.D / 2, yAt(lv) - 1, cons.c || 'black', { w: cons.D, d: cons.D, h: 1, free: true });
    v.part('round', c - D / 2, cz - D / 2, yAt(lv), col, { w: D, d: D, h: 3, free: true });
  }
  // Tür und Fensterchen (Fliesen außen am Turm)
  const D0 = Math.max(2, Math.round(2 * r));
  if (o.door !== false) v.part('door', c - 1, cz - D0 / 2 - 0.35, y0, o.doorC || 'dgreen', { w: 2, d: 1, h: 6, free: true });
  for (let lv = 2; lv < hb - 1; lv += 3) { const Dl = Math.max(2, Math.round(2 * (r - taper * lv / hb))); v.part('window', c - 0.5, cz - Dl / 2 - 0.4, yAt(lv), 'white', { w: 1, d: 1, h: 3, free: true, c2: 'tblue' }); }
  const yt = yAt(hb), G = D + 2;
  return v.sub('Laternenhaus', () => lhTop(v, o, c, cz, yt, G, D));
}
function lhTop(v, o, c, cz, yt, G, D) {
  v.part('round', c - G / 2, cz - G / 2, yt, o.gallery || 'black', { w: G, d: G, h: 1, free: true });
  const n = Math.max(8, G * 3);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.part('bar', c - 0.5 + Math.cos(a) * (G / 2 - 0.35), cz - 0.5 + Math.sin(a) * (G / 2 - 0.35), yt + 1, o.gallery || 'black', { h: 2, free: true }); }
  const L = Math.max(2, D - (D > 3 ? 1 : 0));
  v.part('lantern', c - L / 2, cz - L / 2, yt + 1, o.gallery || 'black', { w: L, d: L, h: 6, free: true });
  v.part('round', c - (L + 1) / 2, cz - (L + 1) / 2, yt + 7, o.roof || 'red', { w: L + 1, d: L + 1, h: 1, free: true });
  v.part('dome', c - L / 2, cz - L / 2, yt + 8, o.roof || 'red', { w: L, d: L, h: 4, free: true });
  v.part('bar', c - 0.5, cz - 0.5, yt + 12, 'black', { h: 3, free: true });
  return yt + 15;
}
function sea(v, w, d) { water(v, 0, 0, w, d, 0); return v; }
function boat(v, x, z, y, L, hull = 'red', top = 'white', o = {}) {
  // Rumpf-Element (Bug nach vorne), Deck, Steuerhaus mit Fenstern, Mast
  v.part('hull', x, z, y, hull, { w: 5, d: L, h: 3, free: true });
  v.part('hull', x, z, y + 3, o.stripe || top, { w: 5, d: L, h: 1, free: true });
  if (o.cabin !== false) v.sub('Steuerhaus', () => {
    const cz0 = z + L - 6;
    v.walls(x + 1, cz0, 3, 3, y + 4, 6, o.cabC || 'white');
    v.part('window', x + 1, cz0, y + 6, 'white', { w: 2, d: 1, h: 3, c2: 'tblue' }); v.part('window', x + 1, cz0 + 2, y + 6, 'white', { w: 2, d: 1, h: 3, c2: 'tblue' });
    v.box(x + 1, cz0, 3, 3, y + 10, 1, o.cabRoof || 'blue'); v.part('bar', x + 2, cz0 + 1, y + 11, 'black', { h: 6, free: true }); v.part('dome', x + 1.5, cz0 + 1.5 - 1, y + 11, 'white', { w: 1, d: 1, h: 1, free: true });
  });
  if (o.mast) { v.part('bar', x + 2, z + 3, y + 4, 'brown', { h: 14, free: true }); v.part('bar', x + 2, z + 8, y + 4, 'brown', { h: 8, free: true }); }
  // Fender: hängen außen am Rumpf
  for (const zz of [z + 2, z + Math.floor(L / 2)]) v.part('barrel', x - 0.75, zz, y + 1, 'white', { w: 1, d: 1, h: 2, free: true });
  return v;
}
/* ================= Serie: Küste & Leuchttürme ================= */
const R = (v, x, z, y, w, d, h, c = 'lgray') => v.part('rock', x, z, y, c, { w, d, h, free: true });
function rocks(v, list, y = 1) { list.forEach(([x, z, w, d, h, c], i) => R(v, x, z, y, w, d || w, h || Math.max(2, w + 1), c || (i % 3 ? 'lgray' : 'dgray'))); }
function sheep(v, list, y = 1) { list.forEach(([x, z, r]) => v.part('sheep', x, z, y, 'white', { w: 1, d: 2, h: 3, r: r || 0, free: true })); }
function grass(v, list, y = 1, c = 'sgreen') { list.forEach(([x, z]) => v.part('plant', x, z, y, c, { w: 1, d: 1, h: 2, free: true })); }
function chain(v, x, w, z0, dz, y0, dy, n, h, c) { for (let s = 0; s < n; s++) v.box(x, Math.round(z0 + s * dz), w, 1, Math.max(1, Math.round(y0 + s * dy)), Math.max(h, Math.abs(Math.round(dy)) + 2), c); }
function sheepList(v) { v.part('sheep', 2, 5, 1, 'white', { w: 1, d: 2, h: 3, free: true }); v.part('sheep', 15, 6, 1, 'white', { w: 1, d: 2, h: 3, r: 1, free: true }); }
function chimney(v, x, z, y, c = 'dred') { v.box(x, z, 1, 1, y, 6, c); v.box(x, z, 1, 1, y + 6, 1, 'dgray'); }

const kueste = [
  { id: 'portland', n: 'Portland Head Light', o: 'Kap Elizabeth, USA', f: 'Einer der ältesten Leuchttürme der USA – 1791 in Betrieb genommen, auf Wunsch von George Washington gebaut.', b() {
    const v = V(); water(v, 0, 0, 22, 18, 0);
    // Klippe und Wiese
    v.box(5, 5, 17, 13, 0, 3, 'dgray'); v.box(6, 6, 16, 12, 3, 1, 'green'); v.smooth(6, 6, 16, 12, 3);
    rocks(v, [[1, 6, 4, 3, 5], [2, 11, 3, 4, 4], [5, 2, 4, 3, 3], [10, 1, 3, 3, 3], [1, 15, 4, 3, 4], [15, 2, 3, 3, 3]], 1);
    // Weg
    for (let i = 7; i < 20; i++) v.set(i, 4, 14 + ((i >> 2) & 1), 'tan');
    lighthouse(v, { cx: 9, cz: 10, r: 2.6, hb: 10, bands: ['white'], roof: 'black', gallery: 'black', taper: 0.9, y0: 4 });
    // Verbindungsgang + Wärterhaus
    v.box(12, 9, 2, 3, 4, 6, 'white'); v.box(12, 9, 2, 3, 10, 1, 'red');
    house(v, 14, 7, 7, 6, 4, { wall: 'white', roofC: 'red', axis: 'x', frame: 'dgreen', doorC: 'dgreen' });
    fence(v, 7, 17, 14, 4, 'white');
    flowers(v, [[13, 14], [21, 14], [7, 7]], 4);
    v.part('flag', 7, 15, 4, 'blue', { w: 1, d: 1, h: 14, free: true });
    return v;
  } },
  { id: 'westerhever', n: 'Westerheversand', o: 'Nordfriesland, Deutschland', f: 'Der rot-weiße Turm steht seit 1906 auf einer Warft in den Salzwiesen – eines der bekanntesten Fotomotive Deutschlands.', b() {
    const v = V(); base(v, 24, 18, 'lime');
    for (let i = 0; i < 24; i++) for (let j = 0; j < 18; j++) if ((i * 7 + j * 5) % 9 === 0) v.set(i, 0, j, 'sgreen');
    water(v, 0, 0, 24, 2, 0, 'sblue', 'sky');
    v.cyl(12, 9, 7.5, 1, 2, 'green'); v.cyl(12, 9, 6, 3, 1, 'green'); v.smooth(5, 2, 15, 15, 3);
    lighthouse(v, { cx: 12, cz: 9, r: 2.6, hb: 12, bands: ['red', 'white'], bh: 2, roof: 'red', taper: 0.9, y0: 4, gallery: 'black' });
    house(v, 4, 6, 5, 7, 4, { wall: 'white', roofC: 'red', axis: 'z', frame: 'white', doorC: 'blue' });
    house(v, 15, 6, 5, 7, 4, { wall: 'white', roofC: 'red', axis: 'z', frame: 'white', doorC: 'blue' });
    chimney(v, 6, 9, 14); chimney(v, 17, 9, 14);
    sheep(v, [[2, 14], [20, 13, 1], [21, 4], [3, 3, 3]]);
    grass(v, [[1, 10], [22, 9], [9, 16], [15, 16], [1, 16]], 1, 'purple');
    fence(v, 0, 17, 24, 1, 'brown');
    return v;
  } },
  { id: 'rotersand', n: 'Leuchtturm Roter Sand', o: 'Wesermündung, Deutschland', f: 'Er steht seit 1885 mitten im Meer auf einem Senkkasten – damals ein technisches Meisterstück.', b() {
    const v = V(); water(v, 0, 0, 16, 16, 0, 'blue', 'azure');
    v.part('round', 3, 3, 1, 'black', { w: 10, d: 10, h: 3, free: true }); v.part('round', 3, 3, 4, 'black', { w: 10, d: 10, h: 3, free: true });
    v.part('round', 2, 2, 7, 'dgray', { w: 12, d: 12, h: 1, free: true });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; v.part('bar', 7.5 + Math.cos(a) * 5.4, 7.5 + Math.sin(a) * 5.4, 8, 'white', { h: 2, free: true }); }
    // Konsole oben am Turm: darauf stehen die drei Erker (wie beim echten Roter Sand), seitlich am Turm anliegend
    lighthouse(v, { cx: 8, cz: 8, r: 2.6, hb: 10, bands: ['red', 'red', 'white', 'white', 'black'], bh: 1, roof: 'black', y0: 8, taper: 0.5, console: { lv: 7, D: 8, c: 'black' } });
    // Erker (Ecktürmchen) mit Spitzdach: vorne links, vorne rechts, hinten – nicht vor den Fenstern
    for (const a of [Math.PI * 1.25, Math.PI * 1.75, Math.PI * 0.5]) {
      const x = 8 + Math.cos(a) * 3.5, z = 8 + Math.sin(a) * 3.5;
      v.part('round', x - 1, z - 1, 30, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('cone', x - 1, z - 1, 33, 'black', { w: 2, d: 2, h: 3, free: true });
    }
    v.part('ladder', 7.5, 2, 1, 'dgray', { h: 7, free: true });
    return v;
  } },
  { id: 'kampen', n: 'Leuchtturm Kampen', o: 'Sylt, Deutschland', f: 'Der älteste Leuchtturm Sylts (1856). Sein schwarzes Band macht ihn bei Tag gut erkennbar.', b() {
    const v = V(); base(v, 18, 18, 'tan');
    for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) { const dd = Math.hypot(i - 9, j - 9); if (dd > 6 && (i * 5 + j * 3) % 4 === 0) v.set(i, 1, j, 'lyellow'); }
    v.cyl(9, 9, 5, 1, 2, 'tan'); v.cyl(9, 9, 3.6, 3, 1, 'lgray');
    v.box(7, 9, 4, 1, 0, 0, 'tan');
    lighthouse(v, { cx: 9, cz: 9, r: 3, hb: 13, bands: ['white', 'white', 'white', 'black', 'black', 'white', 'white', 'white', 'white', 'white', 'white', 'white', 'white'], bh: 1, roof: 'dgray', gallery: 'dgray', taper: 0.7, y0: 4 });
    grass(v, [[1, 1], [2, 3], [15, 2], [16, 4], [2, 15], [4, 16], [15, 15], [13, 16], [16, 12], [1, 9]], 1, 'sgreen');
    house(v, 13, 3, 4, 4, 1, { wall: 'white', roofC: 'dgray', door: false, frame: 'dgray' });
    for (let j = 10; j < 18; j++) v.set(9, 1, j, j % 2 ? 'dtan' : 'tan');
    return v;
  } },
  { id: 'hatteras', n: 'Cape Hatteras', o: 'North Carolina, USA', f: 'Mit 63 Metern der höchste Ziegel-Leuchtturm der USA. 1999 wurde er komplett 870 m landeinwärts versetzt!', b() {
    const v = V(); base(v, 20, 20, 'tan'); water(v, 0, 0, 20, 3, 0, 'azure', 'white');
    v.cyl(10, 11, 4.3, 1, 6, 'dred'); v.cyl(10, 11, 4.6, 7, 1, 'tan');
    // Spiralmuster: abwechselnd schwarze/weiße Rundsteine, gegeneinander versetzte Streifen-Fliesen
    lighthouse(v, { cx: 10, cz: 11, r: 3, hb: 17, bands: ['white', 'black'], spiral: true, roof: 'black', taper: 1, y0: 8 });
    house(v, 1, 13, 6, 5, 1, { wall: 'white', roofC: 'dgray', axis: 'x', frame: 'black', doorC: 'black' });
    grass(v, [[14, 15], [16, 17], [17, 8], [3, 6], [13, 4]], 1);
    fence(v, 12, 18, 8, 1, 'white');
    return v;
  } },
  { id: 'peggys', n: "Peggy's Cove", o: 'Nova Scotia, Kanada', f: 'Der Leuchtturm sitzt auf riesigen, vom Gletscher glattgeschliffenen Granitfelsen.', b() {
    const v = V(); water(v, 0, 0, 18, 16, 0, 'blue', 'azure');
    // Granitfelsen rund um den Sockel: liegen auf dem Wasser und berühren sich nur
    rocks(v, [[1, 3, 5, 6, 6], [6, 1, 6, 4, 6], [12, 5, 5, 6, 5], [1, 9, 5, 5, 5], [6, 11, 6, 4, 4], [12, 1, 4, 4, 3]], 1);
    v.box(6, 5, 6, 6, 0, 9, 'dgray'); v.box(6, 5, 6, 6, 9, 1, 'lgray');
    // achteckiger weißer Turm (Rundsteine) mit rotem Laternenhaus
    lighthouse(v, { cx: 9, cz: 8, r: 2.6, hb: 8, bands: ['white'], roof: 'red', gallery: 'red', taper: 0.7, y0: 10 });
    fig(v, 13, 7, 6, 'yellow', 'dblue', 'dbrown');
    return v;
  } },
  { id: 'kutter', n: 'Krabbenkutter Anni', o: 'Husum, Deutschland', f: 'Krabbenkutter fangen in der Nordsee Nordseekrabben – gekocht wird gleich an Bord.', b() {
    const v = V(); water(v, 0, 0, 14, 22, 0, 'blue', 'azure');
    boat(v, 4, 2, 1, 17, 'dgreen', 'white', { stripe: 'white', cabC: 'white', cabRoof: 'red' });
    // Ausleger mit Netzen
    v.part('bar', 6, 8, 5, 'black', { h: 16, free: true });
    v.part('hbar', 0, 8, 11, 'black', { w: 13, d: 1, h: 1, free: true });
    for (const x of [0, 11]) { v.part('sail', x, 8, 6, 'lgray', { w: 2, d: 1, h: 7, free: true }); } // Netze hängen am Ausleger
    v.part('flag', 6, 3, 5, 'red', { w: 1, d: 1, h: 6, free: true });
    for (const z of [6, 7]) v.part('crate', 5, z, 5, 'orange', { w: 1, d: 1, h: 2, free: true });
    fig(v, 6, 4, 5, 'yellow', 'yellow', 'black');
    return v;
  } },
  { id: 'strandkorb', n: 'Strandkorb', o: 'Ostseeküste', f: 'Der Strandkorb wurde 1882 in Rostock erfunden – für eine Dame, die trotz Rheuma an den Strand wollte.', b() {
    const v = V(); base(v, 12, 12, 'tan');
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if ((i * 5 + j * 3) % 7 === 0) v.set(i, 0, j, 'lyellow');
    water(v, 0, 0, 12, 2, 0, 'azure', 'white');
    // Sockel mit Fußstützen, Korbwände (Streifen), Sitzpolster, Dach mit Markise
    v.box(3, 5, 6, 4, 1, 3, 'white'); v.box(3, 4, 6, 1, 1, 2, 'white');
    for (let i = 0; i < 6; i++) { const c = i % 2 ? 'blue' : 'white'; v.box(3 + i, 8, 1, 1, 4, 12, c); }
    for (const x of [3, 8]) for (let j = 5; j < 8; j++) v.box(x, j, 1, 1, 4, 12 - (8 - j) * 2, (j % 2) ? 'blue' : 'white');
    v.box(4, 5, 4, 3, 4, 1, 'yellow'); v.box(4, 7, 4, 1, 5, 4, 'yellow');
    v.box(3, 5, 6, 4, 16, 1, 'blue'); v.smooth(3, 5, 6, 4, 16);
    // Markise vorne auf dem Dach (liegt mit der hinteren Noppenreihe auf)
    for (let i = 0; i < 6; i++) v.part('slope', 3 + i, 4, 17, i % 2 ? 'blue' : 'white', { w: 1, d: 2, r: 0, free: true });
    // Strandleben
    v.part('rtile', 9, 2, 1, 'red', { w: 2, d: 2, h: 1, free: true }); v.part('dome', 10, 9, 1, 'white', { w: 1, d: 1, h: 1, free: true });
    v.part('bar', 1, 9, 1, 'white', { h: 10, free: true }); v.part('cone', 0, 8, 11, 'red', { w: 3, d: 3, h: 2, free: true });
    v.part('crate', 9, 6, 1, 'blue', { w: 2, d: 1, h: 2, free: true });
    fig(v, 4, 2, 1, 'red', 'blue', 'yellow', {});
    return v;
  } },
  { id: 'hafen', n: 'Kleiner Hafen', o: 'Ostfriesland', f: 'In kleinen Häfen liegen Fischkutter, Segelboote und Fähren dicht beieinander – mit Leuchtfeuer an der Mole.', b() {
    const v = V(); water(v, 0, 0, 30, 24, 0, 'blue', 'azure');
    v.box(0, 14, 30, 10, 0, 3, 'dgray'); v.box(0, 14, 30, 10, 3, 1, 'lgray'); v.smooth(0, 14, 30, 10, 3);
    for (let i = 0; i < 30; i += 2) v.set(i, 3, 14, 'tan');
    v.box(21, 0, 5, 14, 0, 3, 'dgray'); v.box(21, 0, 5, 14, 3, 1, 'lgray'); v.smooth(21, 0, 5, 14, 3);
    lighthouse(v, { cx: 23.5, cz: 3, r: 2, hb: 7, bands: ['red', 'white'], bh: 1, y0: 4, taper: 0.3 });
    house(v, 1, 17, 7, 5, 4, { wall: 'white', roofC: 'red', frame: 'dgreen', doorC: 'dgreen' });
    house(v, 9, 17, 5, 5, 4, { wall: 'yellow', roofC: 'dgray', frame: 'white', doorC: 'blue' });
    house(v, 15, 17, 6, 5, 4, { wall: 'sky', roofC: 'dred', frame: 'white', doorC: 'red' });
    chimney(v, 3, 19, 18); chimney(v, 17, 19, 18);
    boat(v, 4, 1, 1, 11, 'blue', 'white', { mast: true });
    boat(v, 13, 2, 1, 10, 'red', 'white', { cabC: 'lyellow' });
    for (const [x, z] of [[22, 16], [23, 16], [22, 17]]) v.part('barrel', x, z, 4, 'brown', { w: 1, d: 1, h: 3, free: true });
    v.part('crate', 25, 16, 4, 'tan', { w: 2, d: 2, h: 3, free: true }); v.part('crate', 25, 16, 7, 'tan', { w: 1, d: 1, h: 2, free: true });
    for (const x of [2, 12, 19]) v.part('round', x, 14, 4, 'black', { w: 1, d: 1, h: 2, free: true });
    v.part('lamp', 8, 15, 4, 'black', { h: 12 }); v.part('lamp', 20, 15, 4, 'black', { h: 12 });
    fig(v, 10, 15, 4, 'yellow', 'yellow', 'black'); fig(v, 27, 19, 4, 'red', 'dblue', 'orange');
    return v;
  } },
];

/* ================= Serie: New York ================= */
function sidewalk(v, x, z, w, d, c = 'lgray') { v.box(x, z, w, d, 0, 1, 'lgray'); v.box(x, z, w, d, 1, 1, c); v.smooth(x, z, w, d, 1); for (let i = 0; i < w; i += 4) for (let j = 0; j < d; j++) v.set(x + i, 1, z + j, 'white'); }
function street(v, x, z, w, d) { v.box(x, z, w, d, 0, 1, 'dgray'); for (let j = z + 1; j < z + d; j += 3) v.set(x + Math.floor(w / 2), 0, j, 'yellow'); }
const newyork = [
  { id: 'taxi', n: 'Gelbes Taxi', o: 'New York City, USA', f: 'Über 13.000 gelbe Taxis fahren durch New York – die Farbe wurde gewählt, weil man sie von Weitem am besten sieht.', b() {
    const v = V(); street(v, 0, 0, 12, 16); sidewalk(v, 9, 0, 3, 16);
    car(v, 2, 2, 1, 12, 5, 'yellow', { cab0: 4, cab1: 8, roof: 'yellow', grill: 'black', hub: 'silver' });
    for (let j = 2; j < 14; j++) v.set(2, 4, j, j % 2 ? 'black' : 'white'), v.set(6, 4, j, j % 2 ? 'white' : 'black');
    v.box(3, 9, 3, 1, 11, 2, 'white'); v.smooth(3, 9, 3, 1, 12); v.set(4, 11, 9, 'tyellow');
    v.part('lamp', 10, 3, 2, 'dgreen', { h: 13 }); v.part('round', 10, 12, 2, 'red', { w: 1, d: 1, h: 3 }); v.part('dome', 10, 12, 5, 'red', { w: 1, d: 1, h: 1, free: true });
    fig(v, 9, 7, 2, 'black', 'dblue', 'dbrown');
    return v;
  } },
  { id: 'hotdog', n: 'Hot-Dog-Wagen', o: 'Central Park, New York', f: 'In New York gibt es über 4.000 Straßenimbisse – Hot Dogs sind der Klassiker seit den 1870er-Jahren.', b() {
    const v = V(); base(v, 14, 12, 'lgray'); v.box(0, 8, 14, 4, 0, 1, 'green'); tree(v, 2, 9, 1, { trunk: 3, r: 2 }); tree(v, 12, 10, 1, { trunk: 2, r: 1.6 });
    v.box(4, 3, 6, 4, 4, 1, 'dgray'); v.walls(4, 3, 6, 4, 5, 5, 'silver'); v.box(5, 4, 4, 2, 5, 4, 'silver');
    v.box(4, 3, 6, 1, 6, 2, 'blue'); v.smooth(4, 3, 6, 4, 10); v.box(4, 3, 6, 4, 10, 1, 'silver');
    for (const [x, c] of [[5, 'yellow'], [6, 'red'], [8, 'tclear']]) v.part('round', x, 5, 11, c, { w: 1, d: 1, h: 2, free: true });
    v.part('wheel', 3, 4, 1, 'silver', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 10, 4, 1, 'silver', { w: 1, d: 2, h: 4, free: true });
    v.box(5, 2, 1, 1, 2, 3, 'black'); v.box(8, 2, 1, 1, 2, 3, 'black');
    v.part('bar', 6.5, 4.5, 11, 'silver', { h: 13, free: true });
    v.part('umbrella', 3, 1, 24, 'yellow', { w: 8, d: 8, h: 4, c2: 'red', free: true });
    fig(v, 6, 1, 1, 'white', 'dblue', 'red'); fig(v, 11, 2, 1, 'green', 'tan', 'dbrown');
    return v;
  } },
  { id: 'hydrant', n: 'Hydrant & Zeitungsbox', o: 'Brooklyn, New York', f: 'Im Sommer öffnen Kinder in New York manchmal Hydranten, um sich abzukühlen – mit Sprühdeckel ist das sogar erlaubt.', b() {
    const v = V(); street(v, 0, 0, 12, 4); sidewalk(v, 0, 4, 12, 6);
    v.box(0, 4, 12, 1, 1, 1, 'white');
    // Hydrant: Rundstein-Körper, Seitenanschlüsse, Kuppel
    v.part('round', 2, 6, 2, 'red', { w: 2, d: 2, h: 1, free: true }); v.part('round', 2.5, 6.5, 3, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('round', 2, 6, 6, 'red', { w: 2, d: 2, h: 1, free: true });
    v.part('dome', 2.5, 6.5, 7, 'red', { w: 1, d: 1, h: 1, free: true }); v.part('rtile', 1.6, 6.5, 3, 'silver', { w: 1, d: 1, h: 1, free: true }); v.part('rtile', 3.4, 6.5, 3, 'silver', { w: 1, d: 1, h: 1, free: true });
    // Zeitungsbox
    v.box(6, 7, 2, 2, 2, 6, 'blue'); v.box(6, 7, 2, 1, 5, 2, 'tclear'); v.smooth(6, 7, 2, 2, 8); v.box(6, 7, 2, 2, 8, 1, 'blue');
    // Bank
    v.box(9, 7, 1, 2, 2, 2, 'black'); v.box(11, 7, 1, 2, 2, 2, 'black'); v.box(9, 7, 3, 2, 4, 1, 'dgreen'); v.box(9, 8, 3, 1, 5, 3, 'dgreen'); v.smooth(9, 7, 3, 2, 4);
    v.part('plant', 4, 9, 2, 'green', { h: 2, free: true });
    return v;
  } },
  { id: 'brownstone', n: 'Brownstone-Haus', o: 'Brooklyn Heights, New York', f: 'Die typischen Stadthäuser aus braunem Sandstein haben eine hohe Außentreppe – die „Stoop“.', b() {
    const v = V(); street(v, 0, 0, 12, 3); sidewalk(v, 0, 3, 12, 4);
    const y = 2;
    v.box(0, 7, 12, 9, 0, 2, 'lgray');
    v.box(1, 7, 10, 9, y, 3, 'dtan');
    v.walls(1, 7, 10, 9, y + 3, 27, 'brown', (i, j, k) => (k % 9 === 0 ? 'dtan' : 'brown'));
    for (let f = 0; f < 3; f++) for (const i of [2, 5, 8]) if (!(f === 0 && i === 5)) v.part('window', 1 + i - 1, 7, y + 5 + f * 9, 'dtan', { w: 2, d: 1, h: 6, c2: 'tclear' });
    v.part('door', 5, 7, y + 3, 'dgreen', { w: 2, d: 1, h: 7, c2: 'dtan' });
    v.box(0, 6, 12, 11, y + 30, 1, 'dbrown'); v.walls(0, 6, 12, 11, y + 31, 2, 'dtan'); v.walls(0, 6, 12, 1, y + 31, 2, 'tan');
    for (let i = 0; i < 12; i += 2) v.part('round', i, 6, y + 33, 'dtan', { w: 1, d: 1, h: 1, free: true });
    // Stoop: Treppe mit Geländer
    for (let st = 0; st < 4; st++) v.box(5, 6 - st, 2, 1, y, 3 - st * 0.75 | 0 || 1, 'dtan');
    for (let st = 0; st < 4; st++) v.box(5, 3 + st, 2, 1, y, st * 1 + 1, 'dtan');
    // Geländer steht auf den Stufenkanten
    for (const x of [5, 6]) for (let st = 0; st < 4; st++) v.part('bar', x, 3 + st, y + st + 1, 'black', { h: 3, free: true });
    v.part('lamp', 1, 4, 2, 'black', { h: 12 }); tree(v, 10, 4, 2, { trunk: 3, r: 1.8 });
    fence(v, 1, 6, 4, 2, 'black'); fence(v, 7, 6, 4, 2, 'black');
    return v;
  } },
  { id: 'flatiron', n: 'Flatiron Building', o: 'Manhattan, New York', f: 'Das „Bügeleisen“ von 1902 ist an der Spitze nur 2 Meter breit – es war eines der ersten Hochhäuser der Stadt.', b() {
    const v = V(); base(v, 16, 16, 'dgray'); sidewalk(v, 0, 0, 16, 2); v.box(0, 2, 16, 14, 1, 1, 'lgray');
    for (let k = 0; k < 51; k++) {
      for (let j = 0; j < 13; j++) {
        const wdt = Math.max(1, Math.round(1 + j * 0.85));
        for (let i = 0; i < wdt; i++) {
          const edge = i === 0 || i === wdt - 1 || j === 12 || j === 0;
          if (!edge) continue;
          const kb = Math.floor(k / 3);
          const base2 = kb < 3, top = kb > 14;
          const win = !top && kb % 2 === 1 && (i + j) % 2 === 0;
          v.set(1 + i, 2 + k, 2 + j, top ? (kb % 2 ? 'white' : 'tan') : win ? (base2 ? 'tclear' : 'sblue') : (kb % 4 === 0 && !base2 ? 'white' : 'tan'));
        }
      }
    }
    for (let j = 0; j < 13; j++) { const wdt = Math.max(1, Math.round(1 + j * 0.85)); v.box(1, 2 + j, wdt, 1, 53, 1, 'white'); v.smooth(1, 2 + j, wdt, 1, 53); }
    v.part('lamp', 14, 1, 2, 'dgreen', { h: 13 }); v.part('flag', 2, 3, 54, 'red', { w: 1, d: 1, h: 8, free: true });
    return v;
  } },
  { id: 'liberty', n: 'Freiheitsstatue', o: 'Liberty Island, New York', f: 'Ein Geschenk Frankreichs von 1886. Die grüne Farbe ist Patina – ursprünglich war die Kupferhaut braun-glänzend.', b() {
    const v = V(); water(v, 0, 0, 20, 20, 0, 'blue', 'azure');
    // sternförmiges Fort
    v.box(4, 4, 12, 12, 0, 3, 'tan'); for (const [x, z] of [[2, 8], [16, 8], [8, 2], [8, 16]]) v.box(x, z, 2, 4, 0, 3, 'tan'), v.box(z, x, 4, 2, 0, 3, 'tan');
    v.box(5, 5, 10, 10, 3, 1, 'green'); v.smooth(5, 5, 10, 10, 3);
    // Sockel mit Säulen-Fenstern
    v.box(7, 7, 6, 6, 4, 6, 'lgray'); v.box(7, 7, 6, 6, 10, 15, 'tan');
    for (const [x, z, r] of [[8, 7, 0], [8, 12, 0], [7, 8, 1], [12, 8, 1]]) v.part('window', x, z, 15, 'tan', { w: 2, d: 1, h: 6, r, c2: 'dtan' });
    v.box(6, 6, 8, 8, 25, 1, 'tan'); v.box(7, 7, 6, 6, 26, 2, 'lgray');
    const g = 'teal';
    v.ell(10, 13.4, 10, 2.2, 3.2, 2, g); v.ell(10, 17.6, 10, 1.8, 2.6, 1.7, g);
    v.ell(10, 21.4, 10, 1.15, 1.4, 1.15, g);
    // Krone: Rundplatte auf dem Kopf, darauf die Strahlen
    let ht = 0; for (let y = 70; y > 40 && !ht; y--) if (v.get(9, y, 9) || v.get(10, y, 10)) ht = y + 1;
    v.part('round', 9, 9, ht, g, { w: 2, d: 2, h: 1, free: true });
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; v.part('bar', 9.5 + Math.cos(a) * 0.75, 9.5 + Math.sin(a) * 0.75, ht + 1, g, { h: 2, free: true }); }
    v.box(11, 10, 1, 1, 43, 18, g); v.part('round', 10.5, 9.5, 61, 'gold', { w: 2, d: 2, h: 1, free: true }); v.part('cone', 11, 10, 62, 'torange', { w: 1, d: 1, h: 2, free: true });
    v.box(8, 10, 1, 2, 35, 5, 'tan');
    return v;
  } },
  { id: 'empire', n: 'Empire State Building', o: 'Manhattan, New York', f: 'Gebaut in nur 410 Tagen (1931). Mit 443 m inklusive Antenne war es fast 40 Jahre das höchste Gebäude der Welt.', b() {
    const v = V(); base(v, 20, 20, 'dgray'); sidewalk(v, 0, 0, 20, 2);
    const tiers = [[2, 16, 15], [4, 12, 48], [6, 8, 12], [7, 6, 9], [8, 4, 6]];
    let y = 1;
    tiers.forEach(([o, w, h]) => {
      v.walls(o, o, w, w, y, h, 'tan', (i, j, k) => {
        const face = (i === 0 || i === w - 1) ? j : i, kb = Math.floor(k / 3);
        if (face % 4 === 0 || face === w - 1) return 'lgray';
        if (kb % 2 === 1 && face % 2 === 1) return 'sblue';
        return 'tan';
      });
      v.box(o, o, w, w, y + h, 1, 'lgray');
      y += h + 1;
    });
    v.part('round', 8, 8, y, 'silver', { w: 4, d: 4, h: 3, free: true }); v.part('lantern', 8.5, 8.5, y + 3, 'silver', { w: 3, d: 3, h: 3, free: true });
    v.part('round', 9, 9, y + 6, 'silver', { w: 2, d: 2, h: 3, free: true }); v.part('cone', 9, 9, y + 9, 'silver', { w: 2, d: 2, h: 3, free: true });
    v.part('bar', 9.5, 9.5, y + 12, 'silver', { h: 14, free: true });
    v.part('flag', 2, 2, 16, 'red', { w: 1, d: 1, h: 5, free: true });
    v.hollow();
    return v;
  } },
  { id: 'brooklyn', n: 'Brooklyn Bridge', o: 'East River, New York', f: 'Bei ihrer Eröffnung 1883 war sie die längste Hängebrücke der Welt. Zum Beweis der Stabilität führte man 21 Elefanten darüber.', b() {
    const v = V(); water(v, 0, 0, 44, 14, 0, 'blue', 'azure');
    const deckY = 12;
    v.box(0, 4, 44, 6, deckY, 1, 'dgray'); v.box(0, 5, 44, 4, deckY + 1, 1, 'dgray'); v.box(0, 4, 44, 1, deckY + 1, 1, 'tan'); v.box(0, 9, 44, 1, deckY + 1, 1, 'tan');
    for (const tx of [10, 30]) {
      v.box(tx - 1, 2, 6, 10, 0, 6, 'lgray');
      v.walls(tx, 3, 4, 8, 6, 38, 'tan', (i, j, k) => ((j === 2 || j === 5) || (j > 2 && j < 5) ? (k > 24 && k < 32 ? 'tan' : (k >= 8 && k <= 24 && i > 0 && i < 3 ? null : 'tan')) : 'tan'));
      v.box(tx, 3, 4, 8, 44, 1, 'dtan'); v.box(tx, 3, 4, 8, 45, 2, 'tan');
    }
    for (let x = 0; x < 44; x++) {
      const m = x < 12 ? (12 - x) / 12 : x > 32 ? (x - 32) / 12 : Math.abs(x - 22) / 10;
      const hh = Math.round(2 + m * m * 30);
      if (x % 2 === 0 && (x < 10 || x > 14) && (x < 30 || x > 34)) { v.part('bar', x, 4, deckY + 2, 'lgray', { h: hh, free: true }); v.part('bar', x, 9, deckY + 2, 'lgray', { h: hh, free: true }); }
    }
    v.box(0, 2, 4, 10, 0, 12, 'lgray'); v.box(40, 2, 4, 10, 0, 12, 'lgray');
    // Fußgänger auf der Promenade
    fig(v, 17, 6, deckY + 2, 'red', 'dblue', 'brown'); fig(v, 25, 7, deckY + 2, 'yellow', 'black', 'black');
    return v;
  } },
];

/* ================= Serie: Bauernhof ================= */
const hof = [
  { id: 'scheune', n: 'Rote Scheune', o: 'Bauernhof Sonnenwiese', f: 'Rote Scheunen sind kein Zufall: Früher mischte man Eisenoxid (Rost) in die Farbe – billig und gut gegen Pilze.', b() {
    const v = V(); base(v, 16, 16, 'green');
    v.walls(2, 3, 12, 10, 1, 15, 'red', (i, j, k) => (k % 15 === 0 ? 'red' : ((j === 0 || j === 9) && (i === 0 || i === 11 || i === 6 || i === 5) ? 'white' : 'red')));
    v.box(4, 3, 8, 1, 1, 12, 'brown'); for (let k = 1; k < 12; k += 3) { v.set(4 + Math.floor(k / 2) % 8, k, 3, 'white'); v.set(11 - Math.floor(k / 2) % 8, k, 3, 'white'); }
    v.box(2, 3, 12, 10, 16, 1, 'red');
    v.gable(2, 2, 12, 12, 17, 'dgray', 'x', 'red', 'dgray');
    v.box(1, 14, 3, 2, 1, 3, 'yellow'); v.box(12, 14, 2, 2, 1, 3, 'yellow'); v.box(12, 14, 2, 2, 4, 3, 'lyellow');
    fence(v, 0, 0, 16, 1, 'white');
    return v;
  } },
  { id: 'traktor', n: 'Traktor Fridolin', o: 'Bauernhof Sonnenwiese', f: 'Traktoren haben hinten riesige Räder für Zugkraft und vorne kleine zum Lenken.', b() {
    const v = V(); base(v, 12, 16, 'tan'); for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) if ((i + j * 2) % 5 === 0) v.set(i, 0, j, 'dtan');
    // große Hinterräder, kleine Vorderräder (gelbe Felgen)
    for (const x of [1, 9]) { discX(v, x, 2, 2.0, 11, 2.0, 'black', (r) => (r < 0.5 ? 'yellow' : 'black')); discX(v, x, 1, 1.3, 3, 1.2, 'black', (r) => (r < 0.5 ? 'yellow' : 'black')); }
    // Rahmen, Motorhaube mit Grill, Auspuff
    v.box(3, 2, 6, 12, 2, 2, 'dgray');
    v.box(4, 1, 4, 8, 4, 6, 'green'); v.box(4, 1, 4, 1, 4, 5, 'black'); v.box(5, 1, 2, 1, 6, 2, 'dgray'); v.smooth(4, 1, 4, 8, 10); v.box(4, 1, 4, 8, 10, 1, 'green');
    v.box(4, 1, 1, 1, 9, 1, 'tyellow'); v.box(7, 1, 1, 1, 9, 1, 'tyellow');
    v.box(6, 4, 1, 1, 11, 6, 'dgray'); v.box(6, 4, 1, 1, 17, 1, 'black');
    // Kotflügel und Fahrerhaus mit Fenstern
    for (const x of [3, 8]) v.box(x, 8, 1, 6, 10, 1, 'green');
    v.box(3, 8, 6, 6, 4, 6, 'green');
    v.walls(3, 9, 6, 5, 10, 9, 'green', (i, j, k) => ((i === 0 || i === 5 || j === 0 || j === 4) && k > 2 && !(i === 0 && j === 0) && !(i === 5 && j === 0) && !(i === 0 && j === 4) && !(i === 5 && j === 4) ? 'tclear' : 'green'));
    v.box(5, 11, 2, 2, 10, 3, 'black');
    v.box(2, 8, 8, 6, 19, 1, 'green'); v.smooth(2, 8, 8, 6, 19); v.part('round', 7, 13, 20, 'orange', { w: 1, d: 1, h: 1, free: true });
    // Anhängerkupplung
    v.box(5, 14, 2, 2, 3, 1, 'dgray');
    fig(v, 9, 1, 1, 'blue', 'dblue', 'brown');
    return v;
  } },
  { id: 'muehle', n: 'Windmühle', o: 'Zaanse Schans, Niederlande', f: 'Windmühlen pumpten in Holland jahrhundertelang Wasser aus dem Land – ohne sie gäbe es viele Gebiete nicht.', b() {
    const v = V(); base(v, 18, 18, 'green'); water(v, 0, 14, 18, 4, 0, 'azure', 'sky');
    for (let i = 0; i < 18; i++) v.set(i, 0, 13, 'dgreen');
    const cx = 9, cz = 8;
    // gemauerter Sockel, Galerie (Umgang), achteckiger Holzkörper, Kappe
    v.part('round', cx - 4.5, cz - 4.5, 1, 'white', { w: 9, d: 9, h: 3, free: true }); v.part('round', cx - 4.5, cz - 4.5, 4, 'white', { w: 9, d: 9, h: 3, free: true });
    v.part('door', cx - 1, cz - 4.9, 1, 'dgreen', { w: 2, d: 1, h: 6, c2: 'white', free: true });
    v.part('round', cx - 6, cz - 6, 7, 'brown', { w: 12, d: 12, h: 1, free: true });
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; v.part('bar', cx - 0.5 + Math.cos(a) * 5.6, cz - 0.5 + Math.sin(a) * 5.6, 8, 'white', { h: 3, free: true }); }
    const Ds = [8, 8, 7, 7, 6, 6, 5, 5];
    Ds.forEach((D, i) => v.part('round', cx - D / 2, cz - D / 2, 8 + i * 3, i % 2 ? 'dgreen' : 'green', { w: D, d: D, h: 3, free: true }));
    for (const lv of [1, 4, 6]) v.part('window', cx - 0.5, cz - Ds[lv] / 2 - 0.4, 8 + lv * 3, 'white', { w: 1, d: 1, h: 3, c2: 'tclear', free: true });
    v.sub('Kappe & Flügel', () => {
      v.part('round', cx - 3, cz - 3, 32, 'dgray', { w: 6, d: 6, h: 1, free: true }); v.part('dome', cx - 2, cz - 2, 33, 'dgray', { w: 4, d: 4, h: 5, free: true });
      v.box(cx - 1, cz - 4, 2, 2, 33, 3, 'dbrown'); // Achslager vorne auf der Kappenplatte
      v.part('rotor', cx - 9, cz - 4.6, 0, 'brown', { w: 18, d: 1, h: 34.5, c2: 'white', free: true });
    });
    fence(v, 0, 13, 18, 1, 'white'); flowers(v, [[2, 2], [15, 3], [14, 10], [3, 10]], 1, ['red', 'yellow', 'pink', 'orange']);
    sheepList(v); 
    return v;
  } },
  { id: 'huehner', n: 'Hühnerstall', o: 'Bauernhof Sonnenwiese', f: 'Ein Huhn legt fast jeden Tag ein Ei – rund 300 im Jahr.', b() {
    const v = V(); base(v, 10, 10, 'lime');
    v.box(2, 2, 6, 5, 1, 3, 'brown');
    house(v, 2, 2, 6, 5, 4, { wall: 'tan', roofC: 'dred', door: false, axis: 'x' });
    for (let s = 0; s < 3; s++) v.box(4, 7 + s, 2, 1, 1 + Math.max(0, 2 - s) * 1, 1, 'brown');
    for (const [x, z] of [[1, 8], [7, 8], [8, 1]]) { v.box(x, z, 1, 1, 1, 3, 'white'); v.box(x, z, 1, 1, 4, 1, 'red'); v.set(x, 3, z + 1 > 9 ? z : z + 1, 'orange'); }
    fence(v, 0, 9, 10, 1, 'brown');
    return v;
  } },
  { id: 'kuh', n: 'Kuh Berta', o: 'Weide am Deich', f: 'Kühe haben vier Mägen-Abteilungen und kauen ihr Futter mehrmals wieder – das nennt man Wiederkäuen.', b() {
    const v = V(); base(v, 10, 14, 'green');
    for (const [x, z] of [[3, 4], [6, 4], [3, 9], [6, 9]]) v.box(x, z, 1, 1, 1, 9, 'white'), v.set(x, 1, z, 'black');
    v.ell(5, 4.2, 7, 2.6, 1.6, 4.2, 'white', (i, y, j) => (y >= 9 && (i * 3 + j * 5 + Math.floor(y / 2)) % 7 < 2 ? 'black' : 'white'));
    v.ell(5, 5.2, 12, 1.5, 1.4, 1.4, 'white', (i, y, j) => (j >= 13 ? 'pink' : 'white'));
    // Hörner stehen oben auf dem Kopf
    for (const x of [4, 5]) { let t = 0; for (let y = 30; y > 0 && !t; y--) if (v.get(x, y, 11)) t = y + 1; v.part('cone', x, 11, t, 'lyellow', { w: 1, d: 1, h: 2, free: true }); }
    v.set(4, 13, 13, 'black'); v.set(5, 13, 13, 'black');
    v.box(4, 7, 2, 1, 6, 1, 'pink');
    flowers(v, [[0, 1], [9, 12], [0, 12]], 1, ['yellow', 'white']);
    return v;
  } },
  { id: 'silo', n: 'Silo & Futterwagen', o: 'Bauernhof Sonnenwiese', f: 'In Silos wird Futter wie Mais luftdicht gelagert – so hält es den ganzen Winter.', b() {
    const v = V(); base(v, 14, 12, 'tan');
    v.cyl(4, 5, 3, 1, 36, 'silver', 0, (i, k, j) => (k % 6 === 5 ? 'lgray' : 'silver'));
    v.part('dome', 1, 2, 37, 'red', { w: 6, d: 6, h: 6 });
    v.box(8, 3, 5, 7, 3, 1, 'brown'); v.walls(8, 3, 5, 7, 4, 4, 'red'); v.box(9, 4, 3, 5, 4, 3, 'yellow');
    v.part('wheel', 7, 3, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 13, 3, 1, 'lgray', { w: 1, d: 2, h: 4, free: true });
    v.part('wheel', 7, 7, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 13, 7, 1, 'lgray', { w: 1, d: 2, h: 4, free: true });
    v.hollow();
    return v;
  } },
  { id: 'bauernhaus', n: 'Reetdachhaus', o: 'Schleswig-Holstein', f: 'Reetdächer aus Schilfrohr halten 40 Jahre und länger – im Sommer kühl, im Winter warm.', b() {
    const v = V(); base(v, 20, 16, 'green');
    house(v, 2, 3, 15, 9, 1, { wall: 'red', trim: 'white', roofC: 'tan', ridge: 'dtan', axis: 'x', doorC: 'dgreen' });
    for (let i = 1; i < 19; i += 2) v.box(i, 14, 1, 1, 1, 2, 'brown');
    v.box(0, 13, 20, 1, 1, 1, 'brown');
    tree(v, 19, 7, 1, { trunk: 3, r: 2.5, fruit: 'red' });
    flowers(v, [[3, 2], [5, 2], [11, 2], [14, 2]], 1);
    v.box(8, 0, 4, 3, 0, 1, 'lgray');
    return v;
  } },
  { id: 'schwein', n: 'Schweinchen Rosa', o: 'Bauernhof Sonnenwiese', f: 'Schweine sind sehr schlau – klüger als Hunde. Sie suhlen sich im Schlamm, weil sie nicht schwitzen können.', b() {
    const v = V(); base(v, 10, 10, 'brown');
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if ((i + j * 2) % 5 === 0) v.set(i, 1, j, 'dbrown');
    for (const [x, z] of [[3, 3], [6, 3], [3, 6], [6, 6]]) v.box(x, z, 1, 1, 1, 3, 'pink');
    v.ell(5, 2.6, 5, 2.4, 1.6, 3, 'pink');
    v.ell(5, 3.2, 8.4, 1.4, 1.3, 1.1, 'pink');
    v.box(4, 9, 2, 1, 7, 3, 'dpink'); v.set(4, 9, 9, 'dpink');
    v.set(4, 10, 9, 'black'); v.set(5, 10, 9, 'black');
    v.part('slope', 4, 7, 10, 'pink', { w: 1, d: 2, h: 3, r: 0 }); v.part('slope', 5, 7, 10, 'pink', { w: 1, d: 2, h: 3, r: 0 });
    return v;
  } },
];

/* ================= Serie: Ritterburg ================= */
const burg = [
  { id: 'burgturm', n: 'Burgturm', o: 'Burg Löwenstein', f: 'Der höchste Turm einer Burg heißt Bergfried – er war die letzte Zuflucht bei einer Belagerung.', b() {
    const v = V(); base(v, 12, 12, 'green');
    v.cyl(6, 6, 4, 1, 33, 'lgray', 0, (i, k, j, c, a) => ((i * 3 + k + j * 5) % 11 === 0 ? 'dgray' : (k % 9 === 5 && Math.abs(Math.sin(a * 2)) < 0.3 && k > 6 ? 'black' : c)));
    v.cyl(6, 6, 4.6, 34, 1, 'dgray');
    crenelRing(v, 6, 6, 4.6, 35, 'lgray');
    v.part('door', 5, 2, 1, 'brown', { w: 2, d: 1, h: 6 });
    // Fahnenmast mit großer Fahne (Tuch hängt am Mast)
    v.part('bar', 5.5, 5.5, 35, 'brown', { h: 12, free: true }); v.part('sail', 6, 5.5, 43, 'red', { w: 3, d: 1, h: 4, free: true });
    v.hollow();
    return v;
  } },
  { id: 'torhaus', n: 'Torhaus mit Fallgitter', o: 'Burg Löwenstein', f: 'Das Fallgitter aus Eisen konnte blitzschnell heruntergelassen werden – so war das Tor in Sekunden versperrt.', b() {
    const v = V(); base(v, 18, 10, 'green'); v.box(0, 0, 18, 3, 0, 1, 'azure');
    v.walls(0, 3, 4, 6, 1, 27, 'lgray'); v.walls(14, 3, 4, 6, 1, 27, 'lgray');
    v.box(4, 3, 10, 6, 1, 21, 'lgray');
    v.part('arch', 6, 3, 1, 'lgray', { w: 6, d: 6, h: 12 });
    // Fallgitter (heruntergelassen, steht auf dem Boden)
    for (let i = 7; i < 11; i++) v.part('bar', i + 0.5, 3, 1, 'dgray', { h: 11, free: true });
    crenel(v, 4, 3, 10, 6, 22, 'lgray'); crenel(v, 0, 3, 4, 6, 28, 'dgray'); crenel(v, 14, 3, 4, 6, 28, 'dgray');
    v.box(4, 2, 10, 1, 1, 1, 'brown');
    v.box(8, 3, 2, 1, 16, 3, 'gold');
    return v;
  } },
  { id: 'katapult', n: 'Katapult', o: 'Burg Löwenstein', f: 'Ein Trebuchet konnte 100 kg schwere Steine über 300 m weit schleudern.', b() {
    const v = V(); base(v, 10, 14, 'tan');
    v.box(2, 2, 6, 10, 3, 1, 'brown'); v.box(2, 2, 1, 10, 4, 3, 'brown'); v.box(7, 2, 1, 10, 4, 3, 'brown');
    for (const z of [3, 9]) { v.part('wheel', 1, z, 1, 'brown', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 8, z, 1, 'brown', { w: 1, d: 2, h: 4, free: true }); }
    v.box(2, 6, 1, 1, 7, 18, 'brown'); v.box(7, 6, 1, 1, 7, 18, 'brown'); v.box(2, 6, 6, 1, 25, 1, 'dbrown');
    // Wurfarm liegt auf der Achse (Querbalken), vorne Schale mit Stein, hinten Gegengewicht
    v.box(4, 2, 2, 8, 26, 3, 'brown');
    v.box(4, 2, 2, 2, 29, 2, 'dbrown'); v.ell(5, 12.4, 3, 0.9, 0.7, 0.9, 'dgray'); v.box(4, 8, 2, 2, 29, 3, 'dgray');
    for (const [x, z] of [[0, 12], [1, 12], [0, 13]]) v.part('round', x, z, 1, 'dgray', { w: 1, d: 1, h: 3 });
    return v;
  } },
  { id: 'wachturm', n: 'Holz-Wachturm', o: 'Grenzwald', f: 'Von Wachtürmen aus sahen die Wächter Feinde schon kilometerweit kommen.', b() {
    const v = V(); base(v, 10, 10, 'green');
    for (const [x, z] of [[2, 2], [7, 2], [2, 7], [7, 7]]) v.box(x, z, 1, 1, 1, 24, 'brown');
    // Querstreben: erst vorne/hinten, eine Platte höher links/rechts (liegen auf den Enden der unteren)
    for (let k = 6; k < 24; k += 9) { v.box(2, 2, 6, 1, k, 1, 'dbrown'); v.box(2, 7, 6, 1, k, 1, 'dbrown'); v.box(2, 2, 1, 6, k + 1, 1, 'dbrown'); v.box(7, 2, 1, 6, k + 1, 1, 'dbrown'); }
    v.box(1, 1, 8, 8, 25, 1, 'brown'); fence(v, 2, 1, 6, 26, 'brown'); fence(v, 2, 8, 6, 26, 'brown'); fence(v, 1, 2, 6, 26, 'brown', 'z'); fence(v, 8, 2, 6, 26, 'brown', 'z');
    for (const [x, z] of [[1, 1], [8, 1], [1, 8], [8, 8]]) v.box(x, z, 1, 1, 26, 6, 'brown');
    // Dachbalken vorne/hinten, darauf eine Dachplatte, darauf das Walmdach
    v.box(1, 1, 8, 1, 32, 1, 'dbrown'); v.box(1, 8, 8, 1, 32, 1, 'dbrown'); v.box(1, 1, 8, 8, 33, 1, 'dbrown');
    v.hip(1, 1, 8, 8, 34, 'dred');
    tree(v, 0, 0, 1, { trunk: 2, r: 1.6 });
    return v;
  } },
  { id: 'zelt', n: 'Ritterzelt', o: 'Turnierplatz', f: 'Bei Ritterturnieren wohnten die Ritter in bunten Zelten mit ihren Wappenfarben.', b() {
    const v = V(); base(v, 16, 16, 'lime'); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i * 7 + j * 3) % 11 === 0) v.set(i, 0, j, 'green');
    const c = 8;
    // runde Zeltwand in Wappenfarben, Spitzdach aus Kegeln, Wimpel
    v.part('round', c - 4, c - 4, 1, 'white', { w: 8, d: 8, h: 3, free: true }); v.part('round', c - 4, c - 4, 4, 'blue', { w: 8, d: 8, h: 3, free: true }); v.part('round', c - 4, c - 4, 7, 'white', { w: 8, d: 8, h: 3, free: true });
    v.part('round', c - 4.5, c - 4.5, 10, 'yellow', { w: 9, d: 9, h: 1, free: true });
    v.part('door', c - 1, c - 4.35, 1, 'dblue', { w: 2, d: 1, h: 8, c2: 'yellow', free: true });
    v.sub('Zeltdach', () => {
      v.part('cone', c - 4, c - 4, 11, 'blue', { w: 8, d: 8, h: 4, free: true }); v.part('cone', c - 3, c - 3, 15, 'white', { w: 6, d: 6, h: 4, free: true });
      v.part('cone', c - 2, c - 2, 19, 'blue', { w: 4, d: 4, h: 3, free: true }); v.part('cone', c - 1, c - 1, 22, 'yellow', { w: 2, d: 2, h: 3, free: true });
      v.part('flag', c - 0.1, c - 0.5, 25, 'red', { w: 1, d: 1, h: 10, free: true });
    });
    // Waffenständer, Schild, Ritter, Pferdetrog
    v.box(12, 2, 3, 1, 1, 1, 'brown'); for (const x of [12, 14]) v.box(x, 2, 1, 1, 2, 6, 'brown'); v.box(12, 2, 3, 1, 8, 1, 'brown');
    v.part('bar', 13, 2, 2, 'silver', { h: 8, free: true });
    v.box(1, 12, 4, 2, 1, 3, 'brown'); v.box(2, 12, 2, 2, 3, 1, 'azure');
    fig(v, 1, 2, 1, 'silver', 'dgray', 'dgray'); fig(v, 11, 13, 1, 'red', 'brown', 'orange');
    v.part('barrel', 14, 12, 1, 'brown', { w: 1, d: 1, h: 3, free: true });
    return v;
  } },
  { id: 'drache', n: 'Drache Glutzahn', o: 'Drachenhöhle', f: 'In Sagen bewachen Drachen meist einen Schatz – in Deutschland ist der Drache Fafnir aus der Nibelungensage berühmt.', b() {
    const v = V(); base(v, 20, 22, 'dgray'); for (let i = 0; i < 20; i++) for (let j = 0; j < 22; j++) if ((i * 3 + j * 7) % 9 === 0) v.set(i, 0, j, 'black');
    v.part('rock', 1, 15, 1, 'lgray', { w: 5, d: 5, h: 6, free: true }); v.part('rock', 15, 2, 1, 'dgray', { w: 4, d: 4, h: 5, free: true });
    // Schatz
    v.box(14, 15, 4, 3, 1, 2, 'gold'); for (const [x, z] of [[14, 15], [16, 16], [17, 17]]) v.part('round', x, z, 3, 'gold', { w: 1, d: 1, h: 1, free: true }); v.part('crate', 15, 18, 1, 'brown', { w: 2, d: 2, h: 3, free: true });
    // Beine, Körper, Hals, Kopf
    for (const [x, z] of [[7, 8], [11, 8], [7, 13], [11, 13]]) { v.box(x, z, 2, 2, 1, 7, 'green'); v.box(x, z - 1, 2, 1, 1, 1, 'white'); }
    v.ell(10, 4.2, 11.5, 3.4, 2.2, 5, 'green', (i, y, j) => (y < 9 ? 'lime' : 'green'));
    chain(v, 9, 2, 8, -1, 12, 2.4, 5, 4, 'green');
    v.box(8, 0, 4, 4, 23, 5, 'green'); v.box(8, -1, 4, 2, 23, 2, 'green'); v.box(8, -1, 4, 1, 25, 1, 'white');
    v.set(8, 26, 1, 'tyellow'); v.set(11, 26, 1, 'tyellow');
    v.part('cone', 8, 2, 28, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('cone', 11, 2, 28, 'white', { w: 1, d: 1, h: 3, free: true });
    // Schwanz
    chain(v, 9, 2, 16, 1, 8, -1.2, 6, 3, 'green');
    // Flügel aus Platten (rot), am Rücken befestigt
    // jede Flügel-Lage ist 2 breit und liegt mit der inneren Reihe auf der Lage darunter
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s < 0 ? 7 - i : 11 + i; const d = 6 - i; v.box(x, 8, 2, d, 13 + i, 1, i % 2 ? 'dred' : 'red'); }
    for (let j = 8; j < 16; j += 2) { let top = 0; for (let y = 30; y > 0; y--) if (v.get(10, y, j)) { top = y + 1; break; } if (top) v.part('cone', 9.5, j, top, 'orange', { w: 1, d: 1, h: 2, free: true }); }
    return v;
  } },
  { id: 'zugbruecke', n: 'Zugbrücke', o: 'Burg Löwenstein', f: 'Die Zugbrücke wurde mit Ketten hochgezogen und verschloss dann zusätzlich das Tor.', b() {
    const v = V(); base(v, 16, 14, 'green'); water(v, 0, 5, 16, 4, 0); for (let i = 0; i < 16; i++) v.set(i, 0, 5, 'brown');
    v.box(0, 9, 16, 5, 1, 21, 'lgray'); crenel(v, 0, 9, 16, 5, 22, 'lgray');
    v.part('arch', 5, 9, 1, 'lgray', { w: 6, d: 5, h: 12 });
    v.box(6, 3, 4, 6, 1, 1, 'brown'); for (let j = 3; j < 9; j += 2) v.box(6, j, 4, 1, 2, 1, 'dbrown');
    v.part('bar', 6, 7, 3, 'black', { h: 11, free: true }); v.part('bar', 9, 7, 3, 'black', { h: 11, free: true }); // Ketten stehen auf der Brücke
    v.box(6, 9, 4, 1, 17, 3, 'red'); v.box(7, 9, 2, 1, 18, 1, 'gold');
    return v;
  } },
  { id: 'grossburg', n: 'Burg Löwenstein', o: 'Meisterwerk', f: 'Mittelalterliche Burgen wurden oft über 100 Jahre lang immer weiter ausgebaut – Mauer für Mauer.', b() {
    const v = V(); base(v, 32, 32, 'green'); water(v, 0, 0, 32, 3, 0);
    const wall = 'lgray';
    v.walls(3, 5, 26, 24, 1, 18, wall, (i, j, k) => (j === 0 && i >= 11 && i <= 14 && k < 12 ? null : ((i * 7 + j * 3 + k) % 13 === 0 ? 'dgray' : wall)));
    v.walls(4, 6, 24, 22, 18, 1, 'dgray'); crenel(v, 3, 5, 26, 24, 19, wall);
    for (const [x, z] of [[4, 6], [27, 6], [4, 27], [27, 27]]) { v.cyl(x, z, 3, 1, 27, wall); v.cyl(x, z, 3.5, 28, 1, 'dgray'); for (let lv = 0; lv < 4; lv++) v.cyl(x, z, 3.2 - lv * 0.8, 29 + lv * 3, 3, 'blue'); v.part('bar', x - 0.5, z - 0.5, 41, 'brown', { h: 6, free: true }); v.box(x, z, 2, 1, 44, 3, 'red'); }
    v.box(14, 2, 4, 3, 1, 1, 'brown');
    // Palas
    house(v, 9, 16, 14, 9, 1, { floors: 3, wall: 'tan', roofC: 'dblue', axis: 'x', doorC: 'dbrown', trim: 'dtan' });
    // Bergfried
    v.cyl(16, 11, 3, 1, 45, wall); v.cyl(16, 11, 3.6, 46, 1, 'dgray'); crenelRing(v, 16, 11, 3.6, 47, wall);
    v.box(15, 10, 2, 2, 47, 3, 'lgray'); v.part('flag', 15.5, 10.5, 50, 'gold', { w: 1, d: 1, h: 10, free: true });
    tree(v, 6, 14, 1, { trunk: 2, r: 2 }); tree(v, 25, 13, 1, { trunk: 2, r: 2, fruit: 'red' });
    fig(v, 13, 7, 1, 'red', 'dgray', 'silver', { hat: 'cone' }); fig(v, 18, 7, 1, 'blue', 'dgray', 'silver', { hat: 'cone' });
    v.hollow();
    return v;
  } },
];

/* ================= Serie: Fahrzeuge ================= */

/** Fahrerhaus eines Nutzfahrzeugs (Front = kleines z): Stoßstange, Grill, Scheinwerfer, Frontscheibe, Türen mit Fenstern, Dach */
function cab(v, x, z, y, w, L, c, o = {}) {
  v.box(x, z, w, 1, y, 1, 'lgray');
  v.box(x, z, w, L, y + 1, 6, c);
  v.box(x + 1, z, w - 2, 1, y + 2, 3, o.grill || 'dgray'); v.box(x, z, 1, 1, y + 3, 1, 'tyellow'); v.box(x + w - 1, z, 1, 1, y + 3, 1, 'tyellow');
  v.box(x, z, w, 1, y + 7, 5, 'tclear'); v.box(x, z, 1, 1, y + 7, 5, c); v.box(x + w - 1, z, 1, 1, y + 7, 5, c);
  for (const xx of [x, x + w - 1]) { v.box(xx, z + 1, 1, L - 1, y + 7, 5, c); v.part('window', xx, z + 1, y + 8, c, { w: 2, d: 1, h: 3, r: 1, c2: 'tclear' }); }
  v.box(x + 1, z + 1, w - 2, L - 1, y + 7, 2, 'black');
  v.box(x, z, w, L, y + 12, 1, o.roof || c);
  return y + 13;
}
const autos = [
  { id: 'oldtimer', n: 'Oldtimer Cabrio', o: 'Klassik-Rallye', f: 'Ein Auto gilt in Deutschland ab 30 Jahren als Oldtimer und bekommt dann ein H-Kennzeichen.', b() {
    const v = V(); base(v, 8, 16, 'dgray');
    car(v, 1, 1, 1, 14, 6, 'dred', { cab0: 6, cab1: 9, cabH: 2, roof: 'dred', grill: 'silver', hub: 'silver' });
    v.box(1, 1, 6, 1, 3, 2, 'silver'); v.box(1, 14, 6, 1, 3, 2, 'silver');
    v.box(2, 9, 4, 2, 6, 2, 'tan');
    v.box(1, 12, 6, 2, 6, 1, 'dred'); v.smooth(1, 12, 6, 2, 6);
    return v;
  } },
  { id: 'feuerwehr', n: 'Feuerwehrauto', o: 'Feuerwache 1', f: 'Ein großes Löschfahrzeug hat bis zu 4.000 Liter Wasser an Bord – das reicht für die ersten Minuten.', b() {
    const v = V(); base(v, 11, 26, 'dgray'); for (let j = 1; j < 26; j += 4) v.box(5, j, 1, 2, 0, 1, 'white');
    // Fahrgestell + Räder
    v.box(2, 2, 7, 22, 3, 1, 'black');
    for (const z of [4, 15, 19]) { v.part('wheel', 1, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 9, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); }
    // Fahrerhaus mit Blaulicht
    cab(v, 2, 2, 3, 7, 6, 'red', { roof: 'white' });
    v.box(3, 4, 2, 1, 16, 1, 'tblue'); v.box(6, 4, 2, 1, 16, 1, 'tblue'); v.box(5, 4, 1, 1, 16, 1, 'white');
    // Aufbau mit Geräteräumen (Rollläden), weiße Streifen
    v.box(2, 8, 7, 16, 4, 12, 'red');
    for (let j = 9; j < 23; j += 4) for (const x of [2, 8]) v.box(x, j, 1, 3, 6, 7, 'silver');
    v.walls(2, 8, 7, 16, 5, 1, 'white');
    v.box(2, 8, 7, 16, 16, 1, 'lgray'); v.smooth(2, 8, 7, 16, 16);
    // Drehleiter auf Drehteller
    v.part('round', 4, 18, 17, 'dgray', { w: 3, d: 3, h: 1, free: true }); v.box(5, 19, 1, 1, 18, 2, 'silver');
    v.part('ladder', 4.5, 9, 18, 'silver', { w: 1, d: 1, h: 2, free: true }); v.box(4, 9, 3, 11, 18, 1, 'silver'); for (let j = 9; j < 20; j += 2) v.set(5, 19, j, 'lgray');
    v.part('barrel', 7, 21, 17, 'yellow', { w: 1, d: 1, h: 3, free: true });
    fig(v, 0, 10, 1, 'dblue', 'dblue', 'yellow');
    return v;
  } },
  { id: 'polizei', n: 'Polizeiauto', o: 'Revier Mitte', f: 'Deutsche Polizeiautos sind seit einigen Jahren blau-silber – davor waren sie grün-weiß.', b() {
    const v = V(); base(v, 8, 15, 'dgray');
    car(v, 1, 1, 1, 13, 6, 'white', { roof: 'white', grill: 'black' });
    v.box(1, 1, 6, 13, 4, 1, 'blue'); v.box(1, 1, 1, 13, 5, 1, 'silver'); v.box(6, 1, 1, 13, 5, 1, 'silver');
    v.box(2, 8, 2, 1, 11, 1, 'tblue'); v.box(4, 8, 2, 1, 11, 1, 'tred');
    return v;
  } },
  { id: 'bus', n: 'Stadtbus', o: 'Linie 7', f: 'Ein Gelenkbus kann bis zu 150 Fahrgäste befördern.', b() {
    const v = V(); base(v, 11, 30, 'dgray'); v.box(0, 0, 1, 30, 1, 1, 'lgray'); v.smooth(0, 0, 1, 30, 1);
    v.box(2, 2, 7, 26, 3, 1, 'black');
    for (const z of [5, 22]) { v.part('wheel', 1, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 9, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); }
    v.box(2, 2, 7, 26, 4, 3, 'yellow'); v.walls(2, 2, 7, 26, 4, 1, 'dgray');
    // große Fensterreihen
    v.walls(2, 2, 7, 26, 7, 7, 'yellow');
    for (let j = 4; j < 26; j += 3) v.part('window', 2, j, 8, 'dgray', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
    for (const j of [3, 9, 12, 15, 20, 23]) v.part('window', 8, j, 8, 'dgray', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
    v.box(3, 2, 5, 1, 7, 6, 'tclear'); v.box(3, 27, 5, 1, 8, 5, 'tclear');
    v.part('door', 8, 6, 4, 'tclear', { w: 2, d: 1, h: 10, r: 1, c2: 'dgray' }); v.part('door', 8, 17, 4, 'tclear', { w: 2, d: 1, h: 10, r: 1, c2: 'dgray' });
    v.box(2, 2, 7, 26, 14, 1, 'white'); v.smooth(2, 2, 7, 26, 15); v.box(2, 2, 7, 26, 15, 1, 'white');
    v.box(3, 2, 5, 1, 13, 1, 'black'); v.box(4, 2, 3, 1, 13, 1, 'torange');
    v.box(2, 2, 1, 1, 5, 1, 'tyellow'); v.box(8, 2, 1, 1, 5, 1, 'tyellow');
    v.box(3, 12, 4, 6, 16, 2, 'lgray');
    v.part('lamp', 0, 3, 2, 'dgray', { h: 12 }); v.box(0, 8, 1, 1, 2, 9, 'dgray'); v.box(0, 7, 1, 3, 11, 3, 'white'); v.set(0, 12, 8, 'yellow');
    fig(v, 0, 14, 2, 'purple', 'dblue', 'orange');
    return v;
  } },
  { id: 'eiswagen', n: 'Eiswagen', o: 'Strandpromenade', f: 'Die Deutschen essen im Schnitt etwa 8 Liter Eis pro Jahr – am liebsten Vanille.', b() {
    const v = V(); base(v, 12, 20, 'tan'); v.box(0, 0, 12, 4, 1, 1, 'lgray'); v.smooth(0, 0, 12, 4, 1);
    v.box(2, 3, 7, 15, 3, 1, 'black');
    for (const z of [5, 14]) { v.part('wheel', 1, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 9, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); }
    cab(v, 2, 3, 3, 7, 5, 'white', { roof: 'pink' });
    // Verkaufsaufbau mit Klappe und Theke
    v.box(2, 8, 7, 10, 4, 12, 'white'); v.walls(2, 8, 7, 10, 4, 1, 'pink'); v.walls(2, 8, 7, 10, 7, 1, 'pink');
    v.box(3, 10, 5, 6, 9, 5, null); v.box(2, 10, 1, 6, 9, 5, 'tclear'); v.box(2, 10, 1, 6, 9, 0, 'white');
    for (const [z, c] of [[11, 'pink'], [13, 'lyellow'], [15, 'nougat']]) v.part('round', 3, z, 9, c, { w: 1, d: 1, h: 2, free: true });
    v.box(1, 9, 1, 8, 15, 1, 'pink'); v.box(2, 8, 7, 10, 16, 1, 'pink'); v.smooth(2, 8, 7, 10, 16);
    // Riesen-Eistüte auf dem Dach
    v.part('cone', 4, 11, 17, 'tan', { w: 3, d: 3, h: 6, free: true }); v.part('round', 4, 11, 23, 'nougat', { w: 3, d: 3, h: 2, free: true }); v.part('dome', 4, 11, 25, 'pink', { w: 3, d: 3, h: 3, free: true }); v.part('round', 5, 12, 28, 'red', { w: 1, d: 1, h: 1, free: true });
    fig(v, 4, 1, 2, 'red', 'dblue', 'black');
    return v;
  } },
  { id: 'rennwagen', n: 'Rennwagen Blitz', o: 'Rennstrecke', f: 'Formel-Rennwagen erzeugen so viel Abtrieb, dass sie theoretisch an der Decke fahren könnten.', b() {
    const v = V(); base(v, 14, 22, 'dgray'); for (let j = 0; j < 22; j += 2) { v.box(0, j, 1, 1, 0, 1, j % 4 ? 'white' : 'red'); v.box(13, j, 1, 1, 0, 1, j % 4 ? 'red' : 'white'); }
    // Unterboden, Monocoque mit Nase, Frontflügel, Seitenkästen, Cockpit, Heckflügel
    v.box(4, 2, 6, 17, 2, 1, 'black');
    v.box(6, 2, 2, 6, 3, 2, 'red'); v.box(5, 8, 4, 10, 3, 3, 'red'); v.smooth(6, 2, 2, 6, 5);
    v.box(3, 1, 8, 2, 2, 1, 'red'); v.box(3, 1, 1, 2, 3, 2, 'black'); v.box(10, 1, 1, 2, 3, 2, 'black');
    v.box(3, 10, 2, 6, 3, 3, 'red'); v.box(9, 10, 2, 6, 3, 3, 'red'); v.box(3, 10, 2, 1, 4, 2, 'black'); v.box(9, 10, 2, 1, 4, 2, 'black');
    v.box(6, 10, 2, 1, 4, 2, null); v.box(6, 9, 2, 1, 6, 1, 'black'); v.box(6, 11, 2, 1, 6, 1, 'black'); fig(v, 6, 10, 4, 'red', 'red', 'none'); v.part('dome', 6.5, 10, 13, 'white', { w: 1, d: 1, h: 1, free: true });
    v.box(6, 13, 2, 5, 6, 3, 'red'); v.box(5, 18, 4, 2, 6, 3, 'black');
    v.box(3, 19, 8, 2, 9, 1, 'red'); v.box(3, 19, 1, 2, 7, 2, 'black'); v.box(10, 19, 1, 2, 7, 2, 'black'); v.box(4, 19, 6, 1, 10, 1, 'white');
    v.box(4, 8, 6, 1, 6, 1, 'white');
    for (const z of [3, 15]) { v.part('wheel', 2, z, 1, 'gold', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 11, z, 1, 'gold', { w: 1, d: 2, h: 4, free: true }); }
    v.box(3, 3, 1, 2, 3, 1, 'black'); v.box(10, 3, 1, 2, 3, 1, 'black'); v.box(3, 15, 2, 2, 3, 1, 'black'); v.box(9, 15, 2, 2, 3, 1, 'black');
    return v;
  } },
  { id: 'bagger', n: 'Bagger Max', o: 'Baustelle', f: 'Große Bagger können mit einer Schaufel über 20 Tonnen Erde bewegen.', b() {
    const v = V(); base(v, 12, 16, 'tan'); for (let i = 0; i < 12; i++) for (let j = 10; j < 16; j++) if ((i + j) % 3 === 0) v.set(i, 1, j, 'dtan');
    v.box(2, 2, 2, 8, 1, 3, 'black'); v.box(8, 2, 2, 8, 1, 3, 'black');
    v.box(2, 2, 8, 8, 4, 1, 'dgray'); v.box(3, 3, 6, 6, 5, 3, 'yellow');
    v.walls(3, 3, 4, 4, 8, 9, 'yellow', (i, j, k) => (k > 2 ? 'tclear' : 'yellow')); v.box(3, 3, 4, 4, 17, 1, 'yellow');
    v.box(7, 3, 2, 3, 8, 6, 'yellow');
    lineYZ(v, 7, 1, 5, 4.6, 12, 8.6, 'yellow', 4); lineYZ(v, 7, 1, 12, 8.6, 15.5, 2.4, 'yellow', 4);
    v.box(6, 15, 3, 2, 4, 4, 'dgray'); v.box(6, 16, 3, 1, 3, 1, 'dgray');
    return v;
  } },
  { id: 'lkw', n: 'Sattelzug', o: 'Autobahn A7', f: 'Ein Sattelzug darf in Deutschland 40 Tonnen wiegen und 16,5 Meter lang sein.', b() {
    const v = V(); base(v, 11, 36, 'dgray'); for (let j = 1; j < 36; j += 4) v.box(5, j, 1, 2, 0, 1, 'white');
    v.box(2, 2, 7, 32, 3, 1, 'black');
    for (const z of [4, 9, 25, 28]) { v.part('wheel', 1, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 9, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); }
    // Zugmaschine
    cab(v, 2, 2, 3, 7, 7, 'blue', { roof: 'blue' });
    v.box(2, 2, 7, 7, 16, 3, 'blue'); v.box(3, 2, 5, 1, 17, 1, 'tclear'); v.smooth(2, 2, 7, 7, 19);
    v.box(2, 7, 1, 2, 9, 6, 'silver'); v.box(8, 7, 1, 2, 9, 6, 'silver');
    // Auflieger mit Plane, Rücklichter
    v.box(2, 11, 7, 23, 4, 1, 'dgray');
    v.walls(2, 11, 7, 23, 5, 24, 'white', (i, j, k) => (k > 6 && k < 17 && (i === 0 || i === 6) && j > 2 && j < 20 ? (j % 5 < 2 ? 'red' : 'white') : 'white'));
    v.box(2, 11, 7, 23, 29, 1, 'white'); v.smooth(2, 11, 7, 23, 29);
    v.box(2, 33, 1, 1, 5, 1, 'tred'); v.box(8, 33, 1, 1, 5, 1, 'tred');
    v.box(3, 33, 5, 1, 6, 20, 'lgray'); for (let k = 8; k < 26; k += 3) v.box(3, 33, 5, 1, k, 1, 'dgray');
    fig(v, 0, 12, 1, 'orange', 'dblue', 'black');
    return v;
  } },
];

/* ================= Serie: Eisenbahn ================= */
const bahn = [
  { id: 'dampflok', n: 'Dampflok 01', o: 'Museumsbahn', f: 'Die Baureihe 01 fuhr ab 1926 Schnellzüge mit bis zu 130 km/h – angetrieben von Kohle und Wasserdampf.', b() {
    const v = V(); rails(v, 0, 0, 24);
    bogie(v, 1, 1, 1, 22);
    v.box(1, 1, 4, 22, 3, 1, 'black');
    discZ(v, 7, 13, 2.8, 3, 2, 'black', (r) => (r > 0.85 ? 'dgray' : 'black'));
    v.box(2, 20, 2, 1, 4, 4, 'red');
    v.walls(1, 2, 4, 6, 4, 15, 'black', (i, j, k) => (k > 7 && k < 12 && (i === 0 || i === 3) ? 'tclear' : 'black'));
    v.box(0, 1, 6, 8, 19, 1, 'black');
    v.cyl(3, 18, 0.9, 10, 7, 'black'); v.cyl(3, 18, 1.2, 17, 1, 'dgray');
    v.part('dome', 2, 13, 10, 'gold', { w: 2, d: 2, h: 2 });
    v.box(1, 20, 4, 1, 4, 3, 'red'); v.box(2, 21, 2, 1, 6, 1, 'tyellow');
    return v;
  } },
  { id: 'personenwagen', n: 'Personenwagen', o: 'Museumsbahn', f: 'Früher gab es in Zügen drei, manchmal sogar vier Wagenklassen.', b() {
    const v = V(); rails(v, 0, 0, 22);
    bogie(v, 1, 1, 1, 20);
    v.walls(1, 1, 4, 20, 4, 9, 'dgreen', (i, j, k) => (k >= 3 && k <= 6 && (i === 0 || i === 3) && j % 3 !== 0 ? 'tclear' : (k === 8 ? 'tan' : 'dgreen')));
    v.box(1, 1, 4, 20, 13, 1, 'dgray'); v.box(2, 1, 2, 20, 14, 1, 'lgray'); v.smooth(2, 1, 2, 20, 14);
    for (let j = 2; j < 20; j += 3) fig(v, 2, j, 4, ['red', 'blue', 'yellow', 'white', 'green', 'orange'][j % 6], 'dgray', ['dbrown', 'black', 'orange'][j % 3], { arms: false });
    return v;
  } },
  { id: 'gueterwagen', n: 'Holzwagen', o: 'Güterbahnhof', f: 'Holz wird oft mit dem Zug transportiert – ein Wagen trägt so viel wie drei Lastwagen.', b() {
    const v = V(); rails(v, 0, 0, 18);
    bogie(v, 1, 1, 1, 16);
    v.box(1, 0, 4, 17, 3, 1, 'brown');
    // Rungen stehen vorn und hinten auf der Ladefläche
    for (const z of [0, 16]) { v.box(1, z, 1, 1, 4, 9, 'dgray'); v.box(4, z, 1, 1, 4, 9, 'dgray'); }
    for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 4 - (lvl === 2 ? 1 : 0); i++) v.part('round', 1 + i + (lvl === 2 ? 0.5 : 0), 1, 4 + lvl * 3, 'tan', { w: 1, d: 1, h: 3, free: true });
    for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 4; i++) { const xx = 1 + i; v.box(xx, 2, 1, 14, 4 + lvl * 3, 3, (i + lvl) % 2 ? 'brown' : 'dtan'); }
    return v;
  } },
  { id: 'kesselwagen', n: 'Kesselwagen', o: 'Güterbahnhof', f: 'Kesselwagen transportieren Flüssigkeiten wie Milch, Öl oder Saft.', b() {
    const v = V(); rails(v, 0, 0, 16);
    bogie(v, 1, 1, 1, 14);
    discZ(v, 2, 12, 3.6, 3, 2.2, 'white', (r) => (r > 0.8 ? 'lgray' : 'white'));
    v.box(2, 7, 2, 2, 13, 2, 'dgray'); v.box(1, 5, 4, 6, 7, 1, 'red');
    return v;
  } },
  { id: 'bahnhof', n: 'Kleiner Bahnhof', o: 'Bahnhof Boostedt', f: 'Viele kleine Bahnhöfe auf dem Land haben noch ihr altes Empfangsgebäude aus Backstein.', b() {
    const v = V(); base(v, 24, 16, 'green'); rails(v, 0, 0, 24); for (let x = 0; x < 24; x++) for (let j = 0; j < 6; j++) v.set(x, 0, j, v.get(x, 0, j));
    v.box(0, 6, 24, 3, 1, 3, 'lgray'); v.box(0, 6, 24, 3, 4, 1, 'dgray'); v.smooth(0, 6, 24, 3, 4);
    house(v, 4, 9, 14, 6, 1, { wall: 'dred', trim: 'white', roofC: 'dgray', axis: 'x', doorC: 'dgreen', floors: 1 });
    v.box(4, 6, 14, 3, 13, 1, 'dgray'); for (const x of [5, 9, 13, 17]) v.box(x, 6, 1, 1, 5, 8, 'white');
    v.box(9, 9, 4, 1, 9, 2, 'white'); v.box(10, 8, 2, 1, 9, 2, 'white');
    v.part('lamp', 1, 7, 5, 'black', { h: 11 }); v.part('lamp', 22, 7, 5, 'black', { h: 11 });
    fig(v, 19, 7, 5, 'red', 'dblue', 'black', { hat: 'plate' });
    return v;
  } },
  { id: 'signal', n: 'Signal & Schranke', o: 'Bahnübergang', f: 'Andreaskreuze an Bahnübergängen bedeuten: Der Zug hat immer Vorfahrt!', b() {
    const v = V(); base(v, 16, 14, 'green'); rails(v, 5, 0, 14);
    v.box(0, 0, 5, 14, 0, 1, 'dgray'); v.box(11, 0, 5, 14, 0, 1, 'dgray'); for (let j = 1; j < 14; j += 3) v.set(2, 0, j, 'white');
    // Andreaskreuz mit Blinklicht
    v.box(3, 2, 1, 1, 1, 15, 'white'); v.box(3, 2, 1, 1, 4, 3, 'red'); v.box(3, 2, 1, 1, 10, 3, 'red');
    // Querträger auf dem Mast, darauf Blinklichter und das Kreuz (rot-weißes X auf einer Tafel)
    v.box(2, 2, 3, 1, 13, 1, 'black'); v.box(1, 2, 6, 1, 14, 1, 'black');
    v.part('round', 1, 2, 15, 'tred', { w: 1, d: 1, h: 3, free: true }); v.part('round', 6, 2, 15, 'tred', { w: 1, d: 1, h: 3, free: true });
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) v.box(2 + i, 2, 1, 1, 15 + k, 1, i === k || i === 3 - k ? 'red' : 'white');
    // Schranke (Schlagbaum) auf Sockel
    v.box(0, 5, 2, 2, 1, 6, 'lgray'); v.box(0, 5, 2, 2, 7, 1, 'dgray');
    // Schlagbaum liegt auf dem Sockel auf (weiß, mit roten Streifen-Fliesen)
    v.box(0, 6, 8, 1, 8, 1, 'white'); for (const x of [2, 4, 6]) { v.box(x, 6, 1, 1, 9, 1, 'red'); v.smooth(x, 6, 1, 1, 9); }
    // Lichtsignal (rot/gelb/grün) am Mast
    v.box(13, 10, 1, 1, 1, 24, 'dgray'); v.box(12, 9, 3, 2, 18, 9, 'black');
    v.set(13, 24, 9, 'tred'); v.set(13, 21, 9, 'tyellow'); v.set(13, 19, 9, 'tgreen');
    v.part('ladder', 14, 10, 1, 'lgray', { h: 16, free: true });
    // Schalthäuschen
    house(v, 11, 1, 4, 4, 1, { wall: 'lgray', roofC: 'dgray', frame: 'dgray', doorC: 'dgray' });
    return v;
  } },
  { id: 'ice', n: 'Hochgeschwindigkeitszug', o: 'Hamburg – München', f: 'Hochgeschwindigkeitszüge fahren in Deutschland bis zu 300 km/h schnell.', b() {
    const v = V(); rails(v, 0, 0, 34);
    bogie(v, 1, 1, 1, 32);
    for (let j = 0; j < 32; j++) {
      const nose = j > 25 ? (31 - j) : 99;
      const h = nose < 99 ? Math.max(3, Math.round(3 + nose * 1.4)) : 12;
      for (let k = 0; k < h; k++) for (let i = 0; i < 4; i++) {
        const win = k >= 6 && k <= 8 && (i === 0 || i === 3) && j % 3 !== 0 && nose > 3;
        v.set(1 + i, 4 + k, 1 + j, win ? 'black' : (k === 3 ? 'red' : 'white'));
      }
    }
    v.box(2, 30, 2, 1, 6, 2, 'black');
    v.hollow();
    return v;
  } },
];

/* ================= Serie: Gemütliche Zimmer ================= */
const zimmer = [
  { id: 'schreibtisch', n: 'Schreibtisch-Ecke', o: 'Mein Zimmer', f: 'Grünpflanzen am Schreibtisch sollen nachweislich die Konzentration verbessern.', b() {
    const v = V(); base(v, 12, 8, 'tan'); v.box(0, 7, 12, 1, 1, 21, 'sky');
    v.box(1, 3, 9, 4, 10, 1, 'brown'); for (const [x, z] of [[1, 3], [9, 3], [1, 6], [9, 6]]) v.box(x, z, 1, 1, 1, 9, 'dbrown');
    v.box(3, 5, 4, 1, 11, 1, 'dgray'); v.box(4, 5, 2, 1, 12, 2, 'dgray'); v.box(2, 5, 6, 1, 14, 8, 'black'); v.box(3, 4, 4, 1, 15, 6, 'tblue');
    v.box(3, 3, 3, 1, 11, 1, 'white'); v.part('roomlamp', 8, 4, 11, 'dgray', { w: 1, d: 1, h: 5, c2: 'yellow' });
    v.part('round', 1, 4, 11, 'orange', { w: 1, d: 1, h: 3 }); v.part('bush', 1, 4, 14, 'green', { w: 1, d: 1, h: 2 });
    v.box(4, 0, 3, 3, 1, 6, 'dgray'); v.box(4, 0, 3, 1, 7, 6, 'red'); v.box(4, 0, 3, 3, 7, 1, 'red');
    v.box(10, 7, 1, 1, 15, 3, 'lav'); v.box(1, 7, 3, 1, 18, 3, 'white'); v.box(2, 6, 1, 1, 18, 3, 'yellow');
    return v;
  } },
  { id: 'buecher', n: 'Bücherregal', o: 'Leseecke', f: 'Die größte Bibliothek der Welt ist die Library of Congress in Washington mit über 170 Millionen Medien.', b() {
    const v = V(); base(v, 12, 6, 'brown');
    v.walls(1, 1, 10, 4, 1, 36, 'dbrown', (i, j, k) => (j === 0 ? null : 'dbrown'));
    v.box(1, 1, 10, 4, 1, 1, 'dbrown');
    for (let sh = 0; sh < 4; sh++) {
      const y = 2 + sh * 9; v.box(1, 1, 10, 4, y + 8, 1, 'dbrown');
      for (let i = 2; i < 10; i++) { const hgt = 4 + ((i * 7 + sh * 3) % 4); const col = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'teal', 'dred', 'white', 'coral'][(i + sh * 3) % 10]; v.box(i, 2, 1, 2, y, hgt, col); }
    }
    v.box(1, 1, 10, 4, 37, 1, 'dbrown');
    v.part('flower', 9, 2, 38, 'pink', { h: 1 }); v.part('round', 3, 2, 38, 'white', { w: 1, d: 1, h: 3 });
    return v;
  } },
  { id: 'kueche', n: 'Gemütliche Küche', o: 'Wohnung Hafenblick', f: 'Der erste Kühlschrank für zu Hause kam um 1913 auf den Markt – davor kühlte man mit Eisblöcken.', b() {
    const v = V(); base(v, 16, 10, 'white'); for (let i = 0; i < 16; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) v.set(i, 0, j, 'black'); v.smooth(0, 0, 16, 10, 0);
    v.box(0, 8, 16, 2, 1, 27, 'lyellow'); v.box(0, 0, 1, 8, 1, 27, 'lyellow');
    v.box(1, 5, 12, 3, 1, 9, 'sgreen'); v.box(1, 5, 12, 3, 10, 1, 'tan'); v.smooth(1, 5, 12, 3, 10);
    for (let i = 1; i < 13; i += 3) { v.box(i, 4, 1, 1, 5, 1, 'silver'); }
    v.box(13, 5, 3, 3, 1, 24, 'white'); v.box(13, 4, 1, 1, 8, 6, 'silver');
    v.box(5, 6, 3, 2, 11, 1, 'black'); v.cyl(6.5, 6.5, 1, 12, 3, 'red');
    v.box(2, 7, 2, 1, 11, 2, 'silver'); v.box(1, 8, 12, 2, 18, 6, 'sgreen');
    v.box(3, 1, 6, 3, 7, 1, 'brown'); for (const [x, z] of [[3, 1], [8, 1], [3, 3], [8, 3]]) v.box(x, z, 1, 1, 1, 6, 'brown');
    v.part('round', 5, 2, 8, 'yellow', { w: 2, d: 2, h: 1 }); v.part('flower', 4, 2, 8, 'red', { h: 1 });
    return v;
  } },
  { id: 'sofa', n: 'Sofa mit Stehlampe', o: 'Wohnzimmer', f: 'Das Wort Sofa kommt aus dem Arabischen „suffa“ – eine gepolsterte Bank.', b() {
    const v = V(); base(v, 14, 8, 'dtan');
    v.box(2, 1, 9, 6, 1, 2, 'pink'); for (let i = 0; i < 9; i += 2) v.box(2 + i, 1, 1, 6, 1, 1, 'pink');
    v.box(3, 3, 8, 4, 1, 3, 'dgray'); v.box(3, 3, 8, 4, 4, 2, 'teal'); v.box(3, 6, 8, 1, 6, 6, 'teal'); v.box(2, 3, 1, 4, 1, 8, 'teal'); v.box(11, 3, 1, 4, 1, 8, 'teal');
    v.box(4, 4, 3, 1, 6, 3, 'yellow'); v.box(8, 4, 2, 1, 6, 3, 'coral');
    v.part('roomlamp', 12, 6, 1, 'gold', { w: 2, d: 2, h: 14, c2: 'lyellow' });
    v.box(5, 0, 4, 2, 3, 1, 'brown'); v.box(5, 0, 1, 1, 1, 2, 'dbrown'); v.box(8, 1, 1, 1, 1, 2, 'dbrown');
    v.part('round', 6, 0, 4, 'white', { w: 1, d: 1, h: 2 });
    return v;
  } },
  { id: 'aquarium', n: 'Aquarium', o: 'Wohnzimmer', f: 'Clownfische leben in Anemonen, deren Nesselgift ihnen nichts anhaben kann.', b() {
    const v = V(); base(v, 12, 6, 'dbrown');
    v.box(0, 0, 12, 6, 1, 9, 'black'); v.walls(0, 0, 12, 6, 10, 15, 'tblue'); v.box(0, 0, 12, 6, 25, 1, 'black');
    v.box(1, 1, 10, 4, 10, 1, 'tan'); v.smooth(1, 1, 10, 4, 10);
    for (const [x, z, c] of [[2, 3, 'green'], [4, 2, 'lime'], [8, 3, 'green'], [9, 1, 'dgreen']]) v.box(x, z, 1, 1, 11, 6 + (x % 3) * 2, c);
    v.part('round', 6, 3, 11, 'coral', { w: 1, d: 1, h: 3 }); v.part('round', 6, 2, 11, 'pink', { w: 1, d: 1, h: 2 });
    // Fische sitzen auf durchsichtigen Stangen (wie im echten Bausatz)
    for (const [x, z, y, c] of [[3, 2, 18, 'orange'], [7, 3, 16, 'yellow'], [5, 1, 21, 'azure'], [8, 2, 20, 'red']]) { v.part('bar', x, z, 11, 'tclear', { h: y - 11, free: true }); v.box(x, z, 2, 1, y, 1, c); v.set(x + 2, y, z, c === 'orange' ? 'white' : c); }
    // Sprudelstein mit Luftschlauch
    v.part('bar', 10, 3, 11, 'tclear', { h: 12, free: true }); v.part('round', 10, 3, 11, 'dgray', { w: 1, d: 1, h: 1, free: true });
    return v;
  } },
  { id: 'klavier', n: 'Klavier', o: 'Musikzimmer', f: 'Ein Klavier hat 88 Tasten – 52 weiße und 36 schwarze.', b() {
    const v = V(); base(v, 16, 10, 'brown'); for (let i = 0; i < 16; i += 2) v.box(i, 0, 1, 10, 0, 1, 'dbrown');
    v.box(3, 1, 10, 5, 1, 1, 'dred'); v.walls(3, 1, 10, 5, 1, 1, 'gold'); v.smooth(3, 1, 10, 5, 1);
    // Gehäuse: Sockel, Rückwand, Seitenwangen, Deckel
    v.box(2, 6, 12, 3, 1, 3, 'black'); v.box(2, 6, 12, 3, 4, 21, 'black'); v.box(2, 6, 12, 3, 25, 1, 'black'); v.smooth(2, 6, 12, 3, 25);
    for (const x of [2, 13]) { v.box(x, 4, 1, 2, 7, 6, 'black'); v.box(x, 4, 1, 1, 1, 6, 'black'); }
    // Tastatur: weiße Tasten (Fliesen) mit schwarzen Tasten in 2er/3er-Gruppen
    v.box(3, 4, 10, 2, 7, 2, 'black'); v.box(3, 4, 10, 2, 9, 1, 'white'); v.smooth(3, 4, 10, 2, 9);
    for (const x of [4, 5, 7, 8, 9, 11, 12]) v.part('tile', x, 5, 10, 'black', { w: 1, d: 1, h: 1, free: true });
    // Notenpult mit Notenblatt, Leuchter als Tischlampe
    v.box(4, 6, 8, 1, 12, 1, 'black'); v.box(5, 5, 6, 1, 13, 6, 'white'); for (let k = 14; k < 19; k += 2) v.box(6, 5, 4, 1, k, 1, 'lgray');
    v.part('roomlamp', 12, 7, 26, 'gold', { w: 1, d: 1, h: 6, c2: 'lyellow' });
    v.part('round', 4, 7, 26, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('flower', 4, 7, 29, 'red', { w: 1, d: 1, h: 1, free: true });
    // Klavierhocker
    v.part('round', 7, 1, 2, 'black', { w: 2, d: 2, h: 1, free: true }); v.box(7, 1, 2, 2, 3, 3, 'black'); v.part('round', 7, 1, 6, 'dred', { w: 2, d: 2, h: 1, free: true });
    v.part('plant', 15, 8, 1, 'green', { h: 2, free: true }); v.part('round', 14, 8, 1, 'tan', { w: 1, d: 1, h: 3, free: true }); v.part('bush', 14, 8, 4, 'green', { w: 1, d: 1, h: 2, free: true });
    return v;
  } },
  { id: 'kamin', n: 'Kaminzimmer', o: 'Winterabend', f: 'Ein gemauerter Kamin speichert die Wärme stundenlang, selbst wenn das Feuer längst aus ist.', b() {
    const v = V(); base(v, 14, 10, 'brown'); v.box(3, 1, 8, 4, 1, 1, 'dred');
    v.box(3, 7, 8, 3, 1, 30, 'dred'); v.box(3, 7, 8, 3, 1, 30, 'dred', null);
    for (let k = 1; k < 30; k += 3) for (let i = 3; i < 11; i++) if ((i + Math.floor(k / 3)) % 3 === 0) v.set(i, k, 7, 'red');
    v.box(5, 7, 4, 1, 1, 9, null); v.box(5, 8, 4, 2, 1, 1, 'black');
    v.part('round', 5, 8, 2, 'brown', { w: 1, d: 1, h: 2 }); v.part('round', 7, 8, 2, 'brown', { w: 1, d: 1, h: 2 });
    v.part('cone', 6, 8, 2, 'torange', { w: 1, d: 1, h: 4 }); v.part('cone', 7, 9, 2, 'tyellow', { w: 1, d: 1, h: 3 }); v.part('cone', 5, 9, 2, 'tred', { w: 1, d: 1, h: 3 });
    v.box(2, 6, 10, 4, 12, 1, 'white');
    v.box(3, 6, 2, 1, 13, 4, 'gold'); v.box(9, 6, 1, 1, 13, 6, 'red'); v.box(9, 6, 1, 1, 19, 1, 'tyellow');
    v.box(1, 1, 1, 3, 1, 2, 'teal'); v.box(0, 1, 2, 3, 3, 1, 'teal'); v.box(0, 3, 1, 1, 4, 6, 'teal');
    return v;
  } },
  { id: 'gaming', n: 'Gaming-Ecke', o: 'Mein Zimmer', f: 'Die erste Spielkonsole für zu Hause, die Magnavox Odyssey, erschien 1972 – noch ganz ohne Ton.', b() {
    const v = V(); base(v, 14, 10, 'dgray');
    v.box(0, 9, 14, 1, 1, 24, 'dblue'); for (const c of ['dpink', 'azure', 'purple']) { }
    v.box(1, 7, 12, 2, 1, 6, 'black'); v.box(2, 7, 3, 1, 7, 1, 'white'); v.box(9, 7, 2, 1, 7, 2, 'lgray');
    v.box(2, 8, 10, 1, 9, 13, 'black'); v.box(3, 7, 8, 1, 10, 10, 'tblue');
    for (let i = 0; i < 14; i++) v.set(i, 24, 9, ['dpink', 'purple', 'azure'][Math.floor(i / 5)]);
    v.box(3, 2, 6, 4, 1, 3, 'purple'); v.box(3, 2, 6, 4, 4, 2, 'dpink'); v.box(3, 1, 6, 1, 1, 9, 'purple');
    v.box(5, 0, 2, 1, 6, 1, 'black');
    v.part('round', 11, 3, 1, 'lav', { w: 2, d: 2, h: 3 }); v.part('round', 11, 3, 4, 'white', { w: 2, d: 2, h: 1 });
    return v;
  } },
];

export const SERIES_A = [
  { id: 'kueste', n: 'Küste & Leuchttürme', c: '#3aa6dd', ic: '🌊', sets: kueste },
  { id: 'newyork', n: 'Großstadt New York', c: '#f8c81c', ic: '🗽', sets: newyork },
  { id: 'hof', n: 'Bauernhof', c: '#d0281e', ic: '🚜', sets: hof },
  { id: 'burg', n: 'Ritterburg', c: '#5b6068', ic: '🏰', sets: burg },
  { id: 'autos', n: 'Fahrzeuge', c: '#f47b20', ic: '🚒', sets: autos },
  { id: 'bahn', n: 'Eisenbahn', c: '#2b8a3e', ic: '🚂', sets: bahn },
  { id: 'zimmer', n: 'Gemütliche Zimmer', c: '#d39a6a', ic: '🛋️', sets: zimmer },
];
