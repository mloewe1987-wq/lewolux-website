// Master-Set der Serie „Piraten & Meer“: Piratenbucht mit großer Galeone (Schnitt im Rumpf), Felsen-Festung und Schatzhöhle
// Innenausbau: Kapitänskajüte, Kanonendeck, Laderaum, Kombüse, Schatzhöhle
import { V, fig, wheel } from '../kit.js';

export const MASTER = { id: 'meer-meister', n: 'Piratenbucht mit Galeone', o: 'Master-Set · Schatzinsel und Felsenfestung', f: 'Auf großen Segelschiffen schliefen die Matrosen in Hängematten – die hatten sich Seefahrer von den Ureinwohnern der Karibik abgeschaut. Eine Galeone hatte oft über 60 Kanonen an Bord!', master: true, b() {
  const v = V(), W = 64, D = 44;
  /* ---------- Hilfen ---------- */
  const HS = (a, b, s = 0) => { const t = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return t - Math.floor(t); };
  const P = (t, x, z, y, c, o = {}) => v.part(t, x, z, y, c, { w: 1, d: 1, h: 3, ...o });
  const F = (x, z, y, o = {}) => fig(v, x, z, y, o.c || 'red', o.l || 'dblue', o.h || 'dbrown', { hat: o.hat || 0, outfit: o.outfit || 0, mouth: o.mouth || 0, acc: o.acc, seat: o.seat, bottom: o.bottom, r: o.r ?? 2 });
  const pirate = (x, z, y, k = 0, o = {}) => F(x, z, y, { c: ['white', 'red', 'black', 'tan', 'blue'][k % 5], l: ['black', 'dblue', 'brown', 'dred', 'black'][k % 5], h: ['red', 'dbrown', 'black', 'blue', 'orange'][k % 5], hat: k % 3 === 0 ? 4 : 0, acc: 'white', mouth: 2, ...o });
  const win = (x, z, y, o = {}) => v.part('window', x, z, y, o.c || 'gold', { w: o.w || 2, d: 1, h: o.h || 4, r: o.r || 0, c2: o.c2 || 'tyellow' });

  /* ---------- Meer, Strand ---------- */
  const isl = (x, z) => x >= 0 && z >= 0 && z < D && Math.hypot((x + 0.5 - 13) / 14.5, (z + 0.5 - 35) / 12) < 1 + HS(x >> 2, z >> 2, 3) * 0.12;
  const beach = (x, z) => !isl(x, z) && Math.hypot((x + 0.5 - 9) / 13, (z + 0.5 - 18) / 13) < 1;
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    if (isl(i, j)) continue;
    let c = beach(i, j) ? 'tan' : HS(i >> 2, j >> 1, 5) < 0.18 ? 'azure' : 'blue';
    if (!beach(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => beach(i + a, j + b) || isl(i + a, j + b))) c = 'sky';
    v.set(i, 0, j, c);
  }
  /* ---------- Felseninsel (hohl gebaut) mit Schatzhöhle ---------- */
  const RT = 14;
  const edge = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !isl(x + a, z + b));
  const rockC = (x, y, z) => { if (y >= RT - 1) return y === RT ? 'dgreen' : 'dgray'; const st = Math.floor(y / 3), h = HS(Math.floor((x + st * 2) / 4), Math.floor((z + st) / 4), st); return h < 0.2 ? 'dtan' : h < 0.6 ? 'dgray' : 'lgray'; };
  const CX0 = 2, CX1 = 17, CZ0 = 26, CZ1 = 36; // Höhle (vorne offen)
  const inCave = (x, z) => x > CX0 && x < CX1 && z > CZ0 - 5 && z < CZ1;
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    if (!isl(x, z)) continue;
    const e = edge(x, z), c = inCave(x, z);
    for (let y = 0; y <= RT; y++) {
      let on = y >= RT - 1 || (e && !c) || (!c && x % 6 < 2 && z % 6 < 2) || y === 0 && c;
      if (c && (x === CX0 + 1 || x === CX1 - 1 || z === CZ1 - 1) && y > 0) on = true;
      if (c && y > 0 && y < RT - 1 && z < CZ0) { const dx = Math.abs(x + 0.5 - 9.5) / 6.5; if (y >= RT - 2 - Math.round(dx * dx * 6)) on = true; }
      if (on) v.set(x, y, z, y === 0 && c ? (HS(x, z, 7) < 0.3 ? 'tan' : 'dtan') : rockC(x, y, z));
    }
  }
  // Höhle: Schatztruhe (offen, voller Gold), Münzen, Edelsteine, Fackeln, Krabbe, Pirat mit Laterne
  { const y0 = 1;
    v.box(9, 31, 4, 3, y0, 3, 'brown'); v.box(9, 31, 4, 3, y0 + 1, 1, 'gold'); v.box(9, 31, 4, 1, y0 + 3, 1, 'gold'); for (let x = 10; x < 12; x++) v.box(x, 32, 1, 1, y0 + 3, 1, 'gold');
    v.box(9, 34, 4, 1, y0 + 3, 4, 'brown'); v.box(9, 34, 4, 1, y0 + 4, 1, 'gold');
    for (const [x, z] of [[8, 29], [13, 30], [7, 32], [13, 33], [12, 28], [6, 30], [10, 29], [14, 31], [9, 25], [11, 24]]) P('round', x, z, y0, 'gold', { h: 1 });
    for (const [x, z, c] of [[11, 31, 'tred'], [10, 32, 'tgreen'], [12, 31, 'tblue']]) P('round', x, z, y0 + 4, c, { h: 1 });
    P('round', 8, 33, y0, 'gold', { w: 2, d: 2, h: 1 }); P('round', 8.5, 33.5, y0 + 1, 'gold', { h: 2 });
    for (const [x, z] of [[4, 26], [15, 26], [4, 33], [15, 33]]) { P('round', x, z, y0, 'dbrown', { h: 3 }); P('round', x, z, y0 + 3, 'dbrown', { h: 2 }); P('cone', x, z, y0 + 5, 'torange', { h: 2 }); }
    v.box(14, 25, 2, 1, y0, 1, 'red'); v.set(13, y0 + 1, 25, 'red'); v.set(16, y0 + 1, 25, 'red'); v.box(14, 25, 2, 1, y0 + 1, 1, 'dred'); v.set(14, y0 + 2, 25, 'black'); v.set(15, y0 + 2, 25, 'black');
    pirate(6, 27, y0, 1, { r: 0, mouth: 3 }); P('roomlamp', 8, 27, y0, 'black', { h: 4, c2: 'tyellow' });
    for (const [x, z, c] of [[14, 34, 'tblue'], [6, 34, 'tgreen'], [15, 29, 'tblue']]) { P('round', x, z, y0, c); P('cone', x, z, y0 + 3, c); }
  }
  /* ---------- Felsen-Festung oben auf der Insel ---------- */
  const FY = RT + 1;
  { const fx0 = 4, fx1 = 24, fz0 = 27, fz1 = 41;
    for (let y = FY; y < FY + 9; y++) for (let x = fx0; x <= fx1; x++) for (let z = fz0; z <= fz1; z++) {
      if (!(x === fx0 || x === fx1 || z === fz0 || z === fz1)) continue; if (!isl(x, z)) continue;
      if (z === fz0 && x >= 17 && x <= 19 && y < FY + 7) continue;
      v.set(x, y, z, y === FY + 8 ? 'lgray' : HS(x >> 1, (y - FY) >> 1, z) < 0.25 ? 'tan' : 'lyellow');
    }
    for (let x = fx0; x <= fx1; x++) for (let z = fz0; z <= fz1; z++) if ((x === fx0 || x === fx1 || z === fz0 || z === fz1) && isl(x, z) && (x + z) % 2 === 0 && !(z === fz0 && x >= 17 && x <= 19)) v.box(x, z, 1, 1, FY + 9, 3, 'lyellow');
    for (let x = 16; x <= 20; x++) v.set(x, FY + 7, fz0, 'tan');
    v.part('arch', 16, fz0, FY, 'tan', { w: 5, d: 1, h: 7 });
    // Kommandantenhaus mit Ziegeldach
    for (let y = FY; y < FY + 11; y++) for (let x = 6; x <= 13; x++) for (let z = 34; z <= 39; z++) if (x === 6 || x === 13 || z === 34 || z === 39) v.set(x, y, z, 'white');
    for (const x of [7, 10]) win(x, 34, FY + 3, { c: 'white', h: 5 }); v.part('door', 12, 34, FY, 'brown', { w: 1, d: 1, h: 7, c2: 'white' });
    v.box(6, 34, 8, 6, FY + 11, 1, 'white'); v.gable(6, 34, 8, 6, FY + 12, 'orange', 'x', 'white', 'dred');
    // Wachturm (rund) mit spitzem Dach, Fahne
    for (let y = FY; y < FY + 24; y += 3) P('round', 19, 35, y, y % 6 ? 'lyellow' : 'tan', { w: 4, d: 4 });
    P('round', 18, 34, FY + 24, 'lgray', { w: 6, d: 6, h: 1 }); for (let k = 0; k < 10; k += 2) { const a = k / 10 * Math.PI * 2; P('round', 21 + Math.cos(a) * 2.5 - 0.5, 37 + Math.sin(a) * 2.5 - 0.5, FY + 25, 'lyellow'); }
    P('cone', 19, 35, FY + 25, 'dred', { w: 4, d: 4, h: 5 }); P('cone', 20, 36, FY + 30, 'dred', { w: 2, d: 2, h: 4 }); P('flag', 20.9, 36.5, FY + 34, 'blue', { h: 8, free: true });
    // Kanonen-Bastei: zwei Kanonen zielen auf die Galeone
    for (const x of [7, 11]) { v.box(x, 29, 2, 2, FY, 2, 'brown'); v.box(x, 28, 2, 3, FY + 2, 2, 'black'); v.box(x, 27, 2, 1, FY + 2, 2, 'black'); v.set(x, FY + 4, 29, 'black'); }
    for (const [x, z] of [[14, 31], [14, 32], [15, 31]]) P('round', x, z, FY, 'black', { h: 1 });
    F(15, 29, FY, { c: 'blue', l: 'white', h: 'black', hat: 1, outfit: 1, acc: 'white', mouth: 3, r: 2 });
    F(22, 31, FY, { c: 'blue', l: 'white', h: 'lgray', hat: 1, outfit: 1, acc: 'white', r: 2 });
    // Treppe vom Strand zum Tor
    for (let s = 0; s < 5; s++) for (let x = 17; x <= 20; x++) for (let y = 0; y <= Math.min(RT, 2 + s * 3); y++) v.set(x, y, 22 + s, y === Math.min(RT, 2 + s * 3) ? 'tan' : 'dgray');
  }
  /* ---------- Galeone: Bug nach rechts (-x), offene Schnittseite vorne (-z) ---------- */
  const GX0 = 22, GX1 = 58, ZC = 11.5;
  const KD = 10, DK = 21, CT = 32; // Kanonendeck, Hauptdeck, Kastell-Decks
  const FC = 28, SC = 46; // Vorderkastell x < FC, Achterkastell x >= SC
  const hw = (x) => { const i = x - GX0; return i < 9 ? 1.2 + i * 0.48 : x > GX1 - 3 ? 5.2 - (x - (GX1 - 3)) * 0.4 : 5.5; };
  const zr = (x, y) => { const w = Math.max(0.8, hw(x) - (y < 4 ? (4 - y) * 0.6 : 0)); return [Math.round(ZC - w), Math.round(ZC + w) - 1]; };
  const openF = (x, y) => y > 1 && y !== KD && y !== DK && y !== KD - 1 && y !== DK - 1 && y !== CT - 1 && ((x >= 30 && x <= 44 && y < DK) || (x > GX0 + 1 && x < FC - 1 && y > DK && y < CT) || (x > SC && x < GX1 - 1 && y > DK && y < CT)) && x % 4 !== 1;
  for (let x = GX0; x <= GX1; x++) {
    const H = x < FC || x >= SC ? CT : DK;
    for (let y = 1; y <= H; y++) {
      const [z0, z1] = zr(x, y), [p0, p1] = y > 1 ? zr(x, y - 1) : [z0, z1];
      const b0 = Math.max(z0, p0), b1 = Math.min(z1, p1); // Bordwand (an Aufweitungen doppelt, damit sie trägt)
      for (let z = z0; z <= z1; z++) {
        const side = z <= b0 || z >= b1, bottom = y === 1, deck = y === KD || y === DK || y === H || y === DK - 1 || (y === CT - 1 && H === CT);
        const endWall = x === GX0 || x === GX1 || (x === FC - 1 && y > KD) || (x === SC && y > KD);
        if (!(side || bottom || deck || endWall)) continue;
        if (side && z < ZC && !deck && openF(x, y)) continue; // Schnitt: vorne offen
        let c = side ? (y === DK - 1 || y === CT - 1 ? 'gold' : y === KD - 1 ? 'black' : y % 3 === 0 ? 'dbrown' : 'brown') : 'tan';
        if (side && z < ZC && x % 4 === 1 && (openF(x + 1, y) || openF(x - 1, y))) c = 'dbrown';
        if (deck && (!side || y !== H || x < FC || x >= SC) && !(side && (y === DK - 1 || y === CT - 1))) c = y === KD || y === DK - 1 || y === CT - 1 ? 'dbrown' : 'tan';
        if (bottom) c = 'dbrown';
        if (endWall && !side && !deck) c = x === GX1 && y > DK + 2 && y < CT - 2 && z % 2 === 0 ? 'tyellow' : 'brown';
        v.set(x, y, z, c);
      }
    }
    // Reling
    const [z0, z1] = zr(x, H);
    for (const z of [z0, z1]) { v.set(x, H + 1, z, 'dbrown'); v.set(x, H + 2, z, x % 2 ? 'gold' : 'dbrown'); }
    if (x === GX1 || x === GX0) for (let z = z0; z <= z1; z++) { v.set(x, H + 1, z, 'dbrown'); v.set(x, H + 2, z, 'gold'); }
  }
  // Kanonenpforten auf der Rückseite (zur Festung hin)
  for (const x of [31, 35, 39, 43, 50, 54]) { const z1 = zr(x, 10)[1], yy = x < SC ? KD + 3 : DK + 4; v.set(x, yy, z1, 'black'); v.set(x, yy + 1, z1, 'black'); }
  // Galionsfigur, Bugspriet (Plattentreppe), Anker
  v.box(GX0 - 1, 11, 1, 1, DK - 6, 6, 'gold'); v.box(GX0 - 1, 11, 1, 1, DK, 2, 'gold');
  for (let k = 0; k < 7; k++) v.box(GX0 - 1 - k, 11, 2, 1, CT - 2 + k, 1, 'dbrown');

  /* ----- Laderaum (unten): Fässer, Kisten, Säcke, Schatz, Maus ----- */
  { const y = 2;
    for (const [x, z] of [[31, 12], [31, 13], [32, 13], [44, 10], [44, 11], [43, 13]]) P('barrel', x, z, y, 'brown');
    P('crate', 34, 12, y, 'tan', { w: 2, d: 2, h: 3 }); P('crate', 36, 12, y, 'brown', { w: 2, d: 2, h: 3 });
    for (const [x, z] of [[39, 12], [40, 13], [39, 13]]) v.box(x, z, 1, 1, y, 2, 'tan');
    v.box(41, 9, 2, 2, y, 2, 'gold'); v.box(41, 10, 2, 1, y + 2, 2, 'brown');
    v.box(34, 9, 1, 1, y, 1, 'lgray'); v.set(34, y + 1, 9, 'lgray');
  }
  /* ----- Kanonendeck: Kanonen auf Lafetten, Kugeln, Kanoniere ----- */
  { const y = KD + 1;
    for (const x of [31, 35, 39, 43]) { const z1 = zr(x, 10)[1] - 1; v.box(x - 1, z1 - 2, 3, 3, y, 1, 'brown'); v.box(x, z1 - 2, 1, 3, y + 1, 1, 'black'); v.box(x, z1 - 1, 1, 2, y + 2, 1, 'black'); P('round', x - 1, z1 - 2, y + 1, 'brown', { h: 1 }); P('round', x + 1, z1 - 2, y + 1, 'brown', { h: 1 }); }
    for (const [x, z] of [[33, 9], [33, 10], [34, 9]]) P('round', x, z, y, 'black', { h: 1 });
    pirate(36, 9, y, 2, { r: 0 }); pirate(41, 8, y, 3, { r: 0, mouth: 2 });
    v.box(44, 8, 1, 1, y, 3, 'brown'); v.box(44, 8, 1, 1, y + 3, 1, 'white');
  }
  /* ----- Kombüse im Vorderkastell ----- */
  { const y = DK + 1;
    v.box(23, 10, 3, 3, y, 3, 'dgray'); v.box(23, 10, 3, 3, y + 3, 1, 'black'); P('round', 23, 10, y + 2, 'torange', { h: 1 });
    P('round', 24, 11, y + 4, 'dgray', { h: 3 }); P('round', 24, 10, y + 4, 'gold', { h: 1 }); P('round', 24, 12, y + 4, 'gold', { h: 1 });
    pirate(25, 8, y, 0, { hat: 3, outfit: 3, c: 'white', acc: 'red', r: 2 });
    P('barrel', 26, 13, y, 'brown');
  }
  /* ----- Kapitänskajüte im Achterkastell ----- */
  { const y = DK + 1;
    v.box(49, 10, 4, 3, y, 3, 'dbrown'); v.box(49, 10, 4, 3, y + 3, 1, 'tan'); v.set(50, y + 3, 11, 'blue'); v.set(51, y + 3, 11, 'green'); v.set(50, y + 3, 10, 'azure'); v.set(51, y + 3, 12, 'red');
    P('round', 49, 12, y + 4, 'gold', { h: 1 }); P('bar', 52, 10, y + 4, 'black', { h: 2 });
    v.box(53, 9, 2, 1, y, 2, 'dred'); v.box(53, 10, 2, 1, y, 6, 'dred');
    F(53, 9, y + 2, { c: 'dred', l: 'black', h: 'black', hat: 1, acc: 'gold', outfit: 1, seat: true, mouth: 2, r: 2 });
    v.box(55, 13, 2, 3, y, 2, 'red'); v.box(55, 15, 2, 1, y + 2, 1, 'white');
    v.box(47, 14, 3, 2, y, 3, 'brown'); v.box(47, 14, 3, 2, y + 3, 1, 'gold'); P('round', 48, 14, y + 4, 'tred', { h: 1 });
    v.box(47, 9, 1, 1, y, 5, 'dbrown'); v.box(47, 9, 1, 1, y + 5, 2, 'green'); v.set(47, y + 7, 9, 'red'); v.set(47, y + 8, 9, 'yellow');
    P('roomlamp', 56, 10, y, 'gold', { h: 5, c2: 'tyellow' });
  }
  /* ----- Masten mit Segeln, Mastkorb, Flaggen, Piraten an Deck ----- */
  const mast = (mx, y0, top, sails) => {
    for (let y = y0; y < top; y += 3) P('round', mx, 11, y, 'dbrown', { h: Math.min(3, top - y) });
    for (const [yy, ww, c] of sails) P('sail', mx - ww / 2 + 0.5, 11, yy, c || 'white', { w: ww, d: 1, h: 10, free: true });
  };
  const NY = DK + 45;
  mast(25, CT + 1, 72, [[CT + 4, 8], [CT + 17, 6]]);
  mast(37, DK + 1, NY, [[DK + 6, 12], [DK + 19, 10], [DK + 32, 8, 'black']]);
  P('round', 36, 10, NY, 'brown', { w: 3, d: 3, h: 1 }); mast(37, NY + 1, 79, []); pirate(35.5, 10, NY + 1, 4, { r: 2, mouth: 3 });
  mast(51, CT + 1, 68, [[CT + 4, 8], [CT + 17, 6]]);
  for (const [x, top, c, h] of [[37, 79, 'black', 9], [25, 72, 'red', 6], [51, 68, 'red', 6]]) P('flag', x + 0.4, 11, top, c, { h, free: true });
  pirate(33, 9, DK + 1, 1, { r: 2 }); pirate(41, 13, DK + 1, 3, { r: 3, mouth: 2 }); pirate(54, 10, CT + 1, 2, { r: 1 });
  v.box(30, 4, 2, 3, DK, 1, 'tan'); // Planke
  // Hecklaternen
  for (const z of [8, 15]) { P('round', GX1, z, CT + 3, 'black', { h: 1 }); P('round', GX1, z, CT + 4, 'tyellow', { h: 3 }); P('cone', GX1, z, CT + 7, 'black', { h: 2 }); }
  // Beiboot mit zwei Piraten, die zur Schatzhöhle rudern
  P('hull', 26, 19, 1, 'brown', { w: 3, d: 6, h: 2 });
  pirate(26.5, 20, 3, 4, { seat: true, r: 2, mouth: 2 }); pirate(26.5, 22.5, 3, 0, { seat: true, r: 2 });
  /* ---------- Steg, Strandleben, Cameos der Serie ---------- */
  // Holzsteg vom Strand
  for (let x = 13; x <= 21; x++) for (let z = 9; z <= 11; z++) v.set(x, 3, z, 'brown');
  for (const x of [13, 17, 21]) for (const z of [9, 11]) v.box(x, z, 1, 1, 0, 3, 'dbrown');
  // Palmen mit Kokosnüssen
  for (const [x, z, h] of [[2, 14, 6], [6, 6, 5], [22, 23, 5]]) { for (let k = 0; k < h; k++) P('round', x, z, 1 + k * 3, k % 2 ? 'dtan' : 'brown'); const t = 1 + h * 3; P('leaf', x - 2, z - 2, t, 'green', { w: 5, d: 5, h: 1, free: true }); P('leaf', x - 1.5, z - 1.5, t + 1, 'dgreen', { w: 4, d: 4, h: 1, r: 1, free: true }); P('round', x, z, t + 2, 'brown', { h: 1, free: true }); }
  // Strandhütte (Cameo) mit Strohdach
  { const hx = 1, hz = 18; for (const [a, b] of [[0, 0], [3, 0], [0, 3], [3, 3]]) v.box(hx + a, hz + b, 1, 1, 1, 9, 'brown'); v.box(hx, hz, 4, 4, 10, 1, 'brown'); v.gable(hx, hz, 4, 4, 11, 'yellow', 'x', 'tan', 'yellow'); v.box(hx, hz + 1, 1, 2, 1, 4, 'tan'); }
  // Meeresschildkröte (Cameo) am Strand
  P('dome', 9, 3, 1, 'dgreen', { w: 3, d: 3, h: 2 }); v.box(8, 4, 1, 1, 1, 1, 'green'); v.box(12, 3, 1, 1, 1, 1, 'green'); v.box(12, 5, 1, 1, 1, 1, 'green');
  // Ruderboot am Strand
  P('hull', 3, 1, 1, 'brown', { w: 3, d: 6, h: 2, r: 1 });
  // Schatzkarte-Kreuz im Sand und Schaufel, Pirat gräbt
  v.set(15, 0, 15, 'red'); v.set(16, 0, 16, 'red'); v.set(16, 0, 15, 'red'); v.set(15, 0, 16, 'red'); pirate(13, 16, 1, 3, { r: 1, mouth: 2 }); P('bar', 17, 17, 1, 'dgray', { h: 3 });
  // Buckelwal (Cameo): Schwanzflosse und Fontäne
  { const wx = 54, wz = 33; v.box(wx - 1, wz - 1, 4, 3, 1, 1, 'dblue'); v.box(wx, wz, 2, 1, 2, 6, 'dblue');
    v.box(wx - 1, wz, 4, 1, 8, 1, 'dblue'); v.box(wx - 2, wz, 6, 1, 9, 1, 'dblue'); v.box(wx - 3, wz, 3, 1, 10, 1, 'dblue'); v.box(wx + 2, wz, 3, 1, 10, 1, 'dblue');
    v.box(wx - 4, wz, 2, 1, 11, 1, 'dblue'); v.box(wx + 4, wz, 2, 1, 11, 1, 'dblue'); v.set(wx - 4, 12, wz, 'sblue'); v.set(wx + 5, 12, wz, 'sblue');
    for (let x = wx - 2; x <= wx + 3; x++) v.set(x, 1, wz + 1, 'white');
    v.box(48, 38, 4, 3, 1, 1, 'dblue'); for (let k = 0; k < 3; k++) P('round', 49, 39, 2 + k * 3, k === 2 ? 'tclear' : 'tblue'); P('round', 48.5, 38.5, 11, 'tclear', { w: 2, d: 2, h: 1, free: true }); }
  // Forschungs-U-Boot (Cameo): gelber Turm mit Periskop
  P('round', 40, 30, 1, 'yellow', { w: 3, d: 3, h: 2 }); P('round', 40.5, 30.5, 3, 'yellow', { w: 2, d: 2, h: 3 }); P('bar', 41, 31, 6, 'dgray', { h: 3 });
  // Korallenriff (Cameo) vor der Insel
  for (const [x, z, c, n] of [[27, 27, 'coral', 2], [29, 29, 'pink', 1], [30, 26, 'orange', 2], [27, 31, 'dpink', 1], [32, 29, 'purple', 1]]) { for (let k = 0; k < n; k++) P('round', x, z, 1 + k * 3, c); P('cone', x, z, 1 + n * 3, c, { h: 2 }); }
  // Möwen auf Pfählen
  for (const [x, z] of [[60, 6], [46, 24]]) { P('round', x, z, 1, 'dbrown'); P('round', x, z, 4, 'dbrown'); v.box(x, z, 1, 1, 7, 1, 'white'); v.set(x, 8, z, 'white'); }

  /* ---------- Abschluss: obere Flächen glatt ---------- */
  const occ = (x, y, z) => v.parts.some((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return y >= Math.floor(p.y) && y < p.y + Math.max(1, p.h) && x + 1 > p.x + 0.01 && x < p.x + fw - 0.01 && z + 1 > p.z + 0.01 && z < p.z + fd - 0.01; });
  const tops = new Set();
  for (const p of v.parts) { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; for (let x = Math.floor(p.x + 0.05); x < Math.ceil(p.x + fw - 0.05); x++) for (let z = Math.floor(p.z + 0.05); z < Math.ceil(p.z + fd - 0.05); z++) tops.add(v.k(x, Math.round(p.y) - 1, z)); }
  const dec = (k) => { const z = (k % 2048) - 1024, r = (k - (k % 2048)) / 2048, y = (r % 2048) - 1024, x = (r - (r % 2048)) / 2048 - 1024; return [x, y, z]; };
  for (const [k, c] of v.cells) {
    const [x, y, z] = dec(k);
    if (v.get(x, y + 1, z) || occ(x, y + 1, z) || tops.has(k)) continue;
    if (y > 0 && !v.get(x, y - 1, z)) continue;
    if (y > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => v.get(x + a, y, z + b) && !v.get(x + a, y - 1, z + b))) continue;
    if (y === 0 && x >= GX0 - 1 && x <= GX1 + 1 && z >= 5 && z <= 18) continue; // unter dem Rumpf: Noppen für Stützen
    if (y === 0 || y === RT || (c === 'tan' || c === 'dtan') && x >= GX0 - 1 && x <= GX1) v.tile.add(k);
  }
  return v;
} };
