// Master-Set der Serie „Gemütliche Zimmer“: Stadthaus als Puppenhaus-Querschnitt (offene Vorderseite)
// 3 Etagen + Dachboden unter zwei Giebeln, Treppenhaus, Familie, Katze, Hund, Maus.
// Raster: x/z = Noppen, y = Platten. Vorderseite (offen) = kleines z.
import { V, tree, fig } from '../kit.js';

/* ================= Hilfen ================= */
const HS = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Bodenplatte mit Farbmuster je Zelle */
function ground(v, w, d, fn, x0 = 0, z0 = 0, y = 0) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const c = fn(i, j); if (c) v.set(x0 + i, y, z0 + j, c); } return v; }
/** Abschluss: oberste, getragene Flächen glatt (Fliesen) – außer dort, wo etwas daraufsteht */
function fin(v, pred) {
  const occ = (x, y, z) => v.parts.some((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return y >= Math.floor(p.y) && y < p.y + Math.max(1, p.h) && x + 1 > p.x + 0.01 && x < p.x + fw - 0.01 && z + 1 > p.z + 0.01 && z < p.z + fd - 0.01; });
  const tops = new Set();
  for (const p of v.parts) { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; for (let x = Math.floor(p.x + 0.05); x < Math.ceil(p.x + fw - 0.05); x++) for (let z = Math.floor(p.z + 0.05); z < Math.ceil(p.z + fd - 0.05); z++) tops.add(v.k(x, Math.round(p.y) - 1, z)); }
  const dec = (k) => { const z = (k % 2048) - 1024, r = (k - (k % 2048)) / 2048, y = (r % 2048) - 1024, x = (r - (r % 2048)) / 2048 - 1024; return [x, y, z]; };
  for (const [k, c] of v.cells) {
    const [x, y, z] = dec(k);
    if (v.get(x, y + 1, z) || occ(x, y + 1, z) || tops.has(k)) continue;
    if (y > 0 && !v.get(x, y - 1, z)) continue;
    if (y > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => v.get(x + a, y, z + b) && !v.get(x + a, y - 1, z + b))) continue;
    if (pred && !pred(x, y, z, c)) continue;
    v.tile.add(k);
  }
  return v;
}
const P = (v, t, x, z, y, c, o = {}) => v.part(t, x, z, y, c, { w: 1, d: 1, h: 3, free: true, ...o });
/** liegende Katze, schaut nach vorn (-z) */
function cat(v, x, z, y, col = 'orange', o = {}) {
  const bib = o.bib || 'white';
  v.box(x, z, 2, 3, y, 3, col); v.set(x, y, z, bib); v.set(x + 1, y, z, bib);
  v.box(x, z, 2, 1, y + 3, 3, col); v.set(x, y + 4, z, 'black'); v.set(x + 1, y + 4, z, 'black'); v.set(x, y + 3, z, bib); v.set(x + 1, y + 3, z, bib);
  P(v, 'cone', x, z, y + 6, col, { h: 2 }); P(v, 'cone', x + 1, z, y + 6, col, { h: 2 });
  P(v, 'round', x + 1, z + 3, y, col); P(v, 'round', x + 1, z + 3, y + 3, o.tip || col, { h: 2 });
}
/** Hund (sitzt, schaut nach vorn) */
function dog(v, x, z, y, c = 'nougat', c2 = 'brown') {
  v.box(x, z + 1, 2, 2, y, 3, c); v.box(x, z, 2, 1, y, 6, c); v.box(x, z + 1, 2, 1, y + 3, 3, c);
  v.set(x, y + 3, z, 'white'); v.set(x + 1, y + 3, z, 'white');
  v.box(x, z, 2, 2, y + 6, 3, c); v.box(x, z - 1, 2, 1, y + 6, 2, c); v.set(x, y + 7, z - 1, 'black'); v.set(x + 1, y + 7, z - 1, 'black');
  v.set(x, y + 8, z, 'black'); v.set(x + 1, y + 8, z, 'black');
  v.set(x, y + 8, z + 1, c2); v.set(x + 1, y + 8, z + 1, c2); v.set(x, y + 7, z + 1, c2); v.set(x + 1, y + 7, z + 1, c2); // Schlappohren
  v.set(x, y + 3, z, 'red'); // Halsband
  P(v, 'round', x, z + 3, y, c2, { h: 2 });
}
/** Gartenzwerg */
function gnome(v, x, z, y, c = 'blue') {
  P(v, 'round', x, z, y, c, { h: 2 }); P(v, 'round', x, z, y + 2, 'white', { h: 1 }); P(v, 'round', x, z, y + 3, 'peach', { h: 1 }); P(v, 'cone', x, z, y + 4, 'red', { h: 2 });
}
/** Topfpflanze */
function pot(v, x, z, y, c = 'nougat', leaf = 'green') { P(v, 'round', x, z, y, c, { h: 2 }); P(v, 'plant', x, z, y + 2, leaf, { h: 2 }); }
/** Bild an einer Wand (Ebene x = const, Blick +x/-x) */
function pictureX(v, x, z, y, w, h, frame, fn) { for (let j = 0; j < w; j++) for (let k = 0; k < h; k++) v.set(x, y + k, z + j, j === 0 || k === 0 || j === w - 1 || k === h - 1 ? frame : fn(j, k)); }
/** Bild an der Rückwand (Ebene z = const) */
function pictureZ(v, x, z, y, w, h, frame, fn) { for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) v.set(x + i, y + k, z, i === 0 || k === 0 || i === w - 1 || k === h - 1 ? frame : fn(i, k)); }

/* ================= Maße ================= */
const X0 = 3, X1 = 36, Z0 = 4, Z1 = 17; // Außenmauern x=3/36, Rückwand z=17 (innen z=16), vorne offen
const AX0 = 5, AX1 = 16, WA = 17, SX0 = 18, SX1 = 22, WB = 23, BX0 = 24, BX1 = 34; // Raum A | Treppenhaus | Raum B
const LA = 18, LB = 21; // Treppenläufe (je 2 breit), Mitte x = 20
const FY = (f) => 1 + f * 14; // Tragplatte (Decke, weiß) der Etage f, darauf FY+1 Bodenbelag, Raum FY+2 … FY+13
const KNEE = FY(3) + 8, ROOF = KNEE; // Drempel bis y = KNEE-1, Dach ab KNEE

/** Backstein außen */
const brick = () => 'dred';

export const MASTER = {
  id: 'zimmer-meister', n: 'Stadthaus Lindenweg 7', o: 'Master-Set · Puppenhaus zum Hineinschauen',
  f: 'Puppenhäuser gibt es seit über 450 Jahren. Die ersten wurden um 1550 in Süddeutschland gebaut – nicht zum Spielen, sondern damit reiche Familien zeigen konnten, wie schön sie wohnen.',
  master: true,
  b() {
    const v = V(), W = 40, D = 24;
    /* ---------- Grundstück: Vorgarten (vorne), Gehweg und Straße (hinten), Seitenstreifen ---------- */
    ground(v, W, D, (i, j) => {
      if (j >= 18) { // hinten: Gehweg, Bordstein, Straße
        if (j === 22) return 'white';
        if (j === 23) return i % 4 < 2 ? 'dgray' : 'dgray';
        return (i % 3 === 0 || j === 20) ? 'lgray' : (HS(i, j) < 0.15 ? 'dgray' : 'lgray');
      }
      if (j < 4 && i >= 18 && i <= 22) return (i + j) % 2 ? 'tan' : 'dtan'; // Gartenweg
      if (j < 4 || i < 3 || i > 36) return HS(i, j, 3) < 0.25 ? 'lime' : 'green';
      return 'dgray'; // unter dem Haus
    });

    /* ---------- Etagen: Deckenplatten, Außenwände, Innenwände ---------- */
    const roomOf = (x) => (x <= WA - 1 ? 'A' : x <= WB ? 'S' : 'B');
    const FLOOR = [ // Bodenmuster je Etage und Raum
      { A: (x, z) => (Math.floor((x + (z % 2) * 2) / 4) % 2 ? 'brown' : 'dbrown'), S: (x, z) => (z % 2 ? 'dbrown' : 'brown'), B: (x, z) => (((x >> 1) + (z >> 1)) % 2 ? 'white' : 'black') },
      { A: (x, z) => (z % 2 ? 'tan' : 'nougat'), S: (x, z) => (z % 2 ? 'dbrown' : 'brown'), B: (x, z) => (((x >> 1) + (z >> 1)) % 2 ? 'white' : 'dblue') },
      { A: (x, z) => (Math.floor((x + (z % 2) * 2) / 3) % 2 ? 'nougat' : 'tan'), S: (x, z) => (z % 2 ? 'dbrown' : 'brown'), B: (x, z) => (Math.floor((x + (z % 2) * 2) / 4) % 2 ? 'dbrown' : 'brown') },
      { A: (x, z) => (z % 3 ? 'dtan' : 'tan'), S: (x, z) => (z % 3 ? 'dtan' : 'tan'), B: (x, z) => (z % 3 ? 'dtan' : 'tan') },
    ];
    // Innenwand-Farben (Tapete) je Etage/Raum: fn(u, k) – u Position entlang der Wand, k Höhe im Raum (0 … 11)
    const WALL = [
      { A: (u, k) => (k < 3 ? 'white' : 'sgreen'), S: (u, k) => (k < 3 ? 'dbrown' : 'tan'), B: (u, k) => (k >= 7 && k <= 8 ? ((u >> 1) % 2 ? 'white' : 'sky') : 'lyellow') },
      { A: (u, k) => (k === 10 && u % 4 === 0 ? 'yellow' : 'sky'), S: (u, k) => (k < 3 ? 'dbrown' : 'tan'), B: (u, k) => (k < 6 ? 'teal' : k === 6 ? 'white' : 'sky') },
      { A: (u, k) => (k < 3 ? 'white' : 'lav'), S: (u, k) => (k < 3 ? 'dbrown' : 'tan'), B: (u, k) => (k === 11 ? 'gold' : k < 3 ? 'dbrown' : 'dgreen') },
    ];
    const holes = [null, LB, LA, LB]; // Treppenloch in Deckenplatte f (Lauf darunter)
    for (let f = 0; f < 4; f++) {
      const y = FY(f);
      for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
        if (holes[f] != null && x >= holes[f] && x <= holes[f] + 1 && z >= 8 && z <= 14) continue;
        const out = x === X0 || x === X1 || z === Z1;
        // Tragplatte: Unterseite = weiße Zimmerdecke, außen Gesims
        v.set(x, y, z, f === 0 ? 'dgray' : out ? 'tan' : 'white');
        // Bodenbelag
        let c;
        if (out) c = f === 0 ? 'dgray' : brick(x, y + 1, z);
        else if (z === Z0) c = f === 3 ? 'dtan' : 'white'; // Stirnkante vorne
        else c = FLOOR[f][x === WA ? 'S' : x === WB ? 'S' : roomOf(x)](x, z);
        v.set(x, y + 1, z, c);
      }
    }
    // Außenwände (Backstein) mit Innenschicht (Tapete) – Etagen 0–2 und Drempel des Dachbodens
    for (let f = 0; f < 4; f++) {
      const y0 = FY(f) + 2, hh = f < 3 ? 12 : KNEE - y0;
      for (let k = 0; k < hh; k++) {
        const y = y0 + k;
        for (let z = Z0; z <= Z1; z++) {
          const q = z === Z0 && k % 6 < 3 ? 'tan' : null; // Eckquader vorne
          v.set(X0, y, z, q || brick(X0, y, z));
          v.set(X1, y, z, q || brick(X1, y, z));
          if (z < Z1) { v.set(X0 + 1, y, z, f < 3 ? WALL[f].A(z, k) : 'dtan'); v.set(X1 - 1, y, z, f < 3 ? WALL[f].B(z, k) : 'dtan'); }
        }
        for (let x = X0 + 1; x < X1; x++) {
          v.set(x, y, Z1, brick(x, y, Z1));
          const r = roomOf(x);
          if (x > X0 + 1 && x < X1 - 1) v.set(x, y, Z1 - 1, f < 3 ? WALL[f][x === WA ? 'A' : x === WB ? 'S' : r](x, k) : 'dtan');
        }
        if (f < 3) for (let z = Z0; z < Z1 - 1; z++) { // Trennwände mit Durchgang hinten
          const door = z >= 12 && z <= 13 && k < 8;
          if (!door) { const c = k < 3 ? 'dbrown' : k === 11 ? 'white' : 'tan'; v.set(WA, y, z, c); v.set(WB, y, z, c); }
        }
      }
    }
    // Fenster: Rückwand (Straßenseite) und Seiten – Innenschicht bekommt eine Laibung
    const winBack = (x, y, c2 = 'tblue', sh = 'dgreen') => { for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) v.set(x + i, y + k, Z1 - 1, null); v.part('window', x, Z1, y, 'white', { w: 2, d: 1, h: 6, c2 }); for (let i = 0; i < 2; i++) { v.set(x + i, y + 6, Z1, 'white'); v.set(x + i, y + 7, Z1, c2); } for (let i = -1; i < 3; i++) { v.set(x + i, y - 1, Z1, 'tan'); v.set(x + i, y + 8, Z1, 'tan'); } if (sh) for (let k = 0; k < 8; k++) { v.set(x - 1, y + k, Z1, k === 7 ? 'tan' : sh); v.set(x + 2, y + k, Z1, k === 7 ? 'tan' : sh); } };
    const winSide = (xo, xi, z, y, c2 = 'tblue') => { for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) v.set(xi, y + k, z + j, null); v.part('window', xo, z, y, 'white', { w: 2, d: 1, h: 6, r: 1, c2 }); };
    for (let f = 0; f < 3; f++) {
      const y = FY(f) + 5;
      for (const x of [6, 14, 26, 31]) winBack(x, y);
      if (f === 2) winBack(20, y); // Treppenhausfenster
      winSide(X0, X0 + 1, 6, y); winSide(X0, X0 + 1, 14, y); winSide(X1, X1 - 1, 7, y, f === 1 ? 'tclear' : 'tblue'); winSide(X1, X1 - 1, 12, y, f === 1 ? 'tclear' : 'tblue');
    }
    // Haustür mit Oberlicht, Stufe, Hausnummer
    { const e = FY(0) + 2;
      for (let i = 0; i < 2; i++) for (let k = 0; k < 9; k++) { v.set(19 + i, e + k, Z1 - 1, null); v.set(19 + i, e + k, Z1, null); }
      v.part('door', 19, Z1, e, 'dgreen', { w: 2, d: 1, h: 7, c2: 'white' });
      v.box(19, Z1, 2, 1, e + 7, 2, 'tyellow'); }
    v.box(17, Z1 + 1, 6, 2, 1, 2, 'lgray');
    v.box(22, Z1 + 1, 1, 1, 3, 4, 'dred'); v.set(22, 7, Z1 + 1, 'blue'); v.set(22, 8, Z1 + 1, 'blue'); // Hausnummer-Schild auf Mauerpfeiler
    v.box(16, Z1 + 1, 1, 1, 1, 5, 'dred'); v.box(16, Z1 + 1, 1, 1, 6, 2, 'yellow'); // Briefkasten
    // Vordach auf Säulen = Balkon im 1. OG (Tür statt Fenster), Geländer, Blumen
    for (const x of [17, 22]) for (let k = 0; k < 4; k++) P(v, 'round', x, Z1 + 2, 3 + k * 3, 'white');
    v.box(16, Z1 + 1, 8, 3, FY(1), 1, 'white'); v.box(16, Z1 + 1, 8, 3, FY(1) + 1, 1, 'dtan');
    for (let x = 16; x < 24; x++) v.set(x, FY(1), Z1 + 3, 'white');
    v.part('fence', 16, Z1 + 3, FY(1) + 2, 'white', { w: 2, d: 1, h: 3 }); v.part('fence', 18, Z1 + 3, FY(1) + 2, 'white', { w: 2, d: 1, h: 3 }); v.part('fence', 20, Z1 + 3, FY(1) + 2, 'white', { w: 2, d: 1, h: 3 }); v.part('fence', 22, Z1 + 3, FY(1) + 2, 'white', { w: 2, d: 1, h: 3 });
    v.part('fence', 16, Z1 + 1, FY(1) + 2, 'white', { w: 2, d: 1, h: 3, r: 1 }); v.part('fence', 23, Z1 + 1, FY(1) + 2, 'white', { w: 2, d: 1, h: 3, r: 1 });
    { const e = FY(1) + 2; for (let i = 0; i < 2; i++) for (let k = 0; k < 7; k++) { v.set(20 + i, e + k, Z1 - 1, null); v.set(20 + i, e + k, Z1, null); }
      v.part('door', 20, Z1, e, 'white', { w: 2, d: 1, h: 7, c2: 'white' }); for (let i = -1; i < 3; i++) v.set(20 + i, e + 7, Z1, 'tan'); }
    pot(v, 17, Z1 + 2, FY(1) + 2, 'nougat', 'green'); v.part('flower', 18, Z1 + 1, FY(1) + 2, 'red', { w: 1, d: 1, h: 1 }); v.part('flower', 22, Z1 + 2, FY(1) + 2, 'yellow', { w: 1, d: 1, h: 1 }); P(v, 'round', 22, Z1 + 1, FY(1) + 2, 'dred', { h: 2 }); P(v, 'flower', 22, Z1 + 1, FY(1) + 4, 'pink', { h: 1 });
    // Eckquader hinten, Traufgesims
    for (let y = FY(0) + 2; y < KNEE; y++) { const q = Math.floor((y - 3) / 3) % 2 === 0; for (const [x, z] of q ? [[X0, Z1], [X0 + 1, Z1], [X1, Z1], [X1 - 1, Z1]] : [[X0, Z1], [X1, Z1], [X0, Z1 - 1], [X1, Z1 - 1]]) if (v.get(x, y, z) === 'dred') v.set(x, y, z, 'tan'); }
    for (let x = X0; x <= X1; x++) { v.set(x, KNEE - 1, Z1, 'white'); v.set(x, KNEE - 2, Z1, 'tan'); }
    for (let z = Z0; z <= Z1; z++) for (const x of [X0, X1]) { v.set(x, KNEE - 1, z, 'white'); v.set(x, KNEE - 2, z, 'tan'); }

    /* ---------- Treppen (massiv, je 6 Stufen à 2 Platten) ---------- */
    const stairs = (f, lx, back) => { const y = FY(f) + 2; for (let s = 0; s < 7; s++) { const z = back ? 8 + s : 14 - s; for (let k = 0; k < 2 * (s + 1); k++) v.box(lx, z, 2, 1, y + k, 1, k === 2 * s + 1 ? 'brown' : 'dbrown'); } };
    stairs(0, LB, true); stairs(1, LA, false); stairs(2, LB, true);
    // Geländer an den Treppenlöchern (Mitte x = 20)
    for (const f of [1, 2]) for (const z of [8, 10, 12]) v.part('fence', 20, z, FY(f) + 2, 'white', { w: 2, d: 1, h: 3, r: 1 });

    /* ================= ERDGESCHOSS ================= */
    const E = FY(0) + 2; // Bodenhöhe EG = 2
    // --- Wohnzimmer: Kamin, Sofa, Couchtisch, Teppich, Stehlampe, Aquarium, Katze ---
    ground(v, 6, 5, (i, j) => (i === 0 || j === 0 || i === 5 || j === 4 ? 'dred' : (i + j) % 2 ? 'gold' : 'tan'), 9, 8, E); // Teppich
    v.box(5, 8, 4, 7, E, 1, 'dgray'); // Kaminplatte
    for (let x = 5; x <= 7; x++) for (let z = 9; z <= 13; z++) for (let y = E + 1; y <= E + 6; y++) {
      if (x >= 6 && z >= 10 && z <= 12 && y <= E + 4) continue; // Feuerraum
      v.set(x, y, z, (Math.floor(y / 1) + (x === 7 ? z : 0)) % 3 === 0 ? 'dred' : 'red');
    }
    for (let z = 10; z <= 12; z++) { v.set(5, E + 1, z, 'black'); v.set(5, E + 2, z, 'black'); v.set(5, E + 3, z, 'black'); v.set(5, E + 4, z, 'black'); v.set(6, E + 1, z, 'dbrown'); }
    P(v, 'cone', 6, 10, E + 2, 'torange', { h: 2 }); P(v, 'cone', 6, 11, E + 2, 'tyellow', { h: 3 }); P(v, 'cone', 6, 12, E + 2, 'tred', { h: 2 });
    for (let z = 9; z <= 13; z++) { v.set(6, E + 5, z, 'dred'); v.set(7, E + 5, z, 'dred'); v.set(6, E + 6, z, 'red'); v.set(7, E + 6, z, 'red'); }
    v.box(5, 8, 4, 7, E + 7, 1, 'white'); // Kaminsims
    v.box(5, 9, 2, 5, E + 8, 4, 'red'); for (let z = 9; z <= 13; z++) v.set(6, E + 9, z, 'dred');
    pictureX(v, 6, 10, E + 8, 3, 4, 'gold', (j, k) => (k > 1 ? 'sky' : 'green'));
    P(v, 'round', 8, 9, E + 8, 'gold', { h: 2 }); P(v, 'round', 8, 13, E + 8, 'white', { h: 2 }); P(v, 'cone', 8, 13, E + 10, 'tyellow', { h: 1 }); P(v, 'round', 7, 13, E + 8, 'white', { h: 1 });
    // Sofa an der Rückwand mit Mutter und Kind
    v.box(9, 13, 6, 3, E, 3, 'dred'); v.box(10, 13, 4, 2, E + 3, 1, 'tan'); v.box(9, 15, 6, 1, E + 3, 5, 'dred'); v.box(9, 13, 1, 2, E + 3, 2, 'dred'); v.box(14, 13, 1, 2, E + 3, 2, 'dred');
    v.set(10, E + 4, 15, 'orange'); v.set(13, E + 4, 15, 'teal');
    fig(v, 10, 14, E + 4, 'teal', 'dblue', 'brown', { seat: true, mouth: 0, bottom: 0 });
    fig(v, 12, 14, E + 4, 'yellow', 'blue', 'orange', { seat: true, mouth: 2 });
    // Couchtisch mit Tee und Buch
    for (const [x, z] of [[10, 9], [13, 9], [10, 10], [13, 10]]) v.box(x, z, 1, 1, E + 1, 2, 'dbrown');
    v.box(10, 9, 4, 2, E + 3, 1, 'brown');
    P(v, 'round', 11, 9, E + 4, 'white', { h: 1 }); P(v, 'tile', 12, 10, E + 4, 'red', { h: 1 }); P(v, 'rtile', 13, 9, E + 4, 'tan', { h: 1 });
    v.part('roomlamp', 15, 14, E, 'black', { w: 1, d: 1, h: 10, c2: 'lyellow', free: true });
    // Aquarium auf Schrank (Anspielung auf das Aquarium-Set)
    v.box(15, 5, 2, 3, E, 4, 'black');
    for (let x = 15; x <= 16; x++) for (let z = 5; z <= 7; z++) { v.set(x, E + 4, z, 'tan'); for (let k = 5; k <= 8; k++) v.set(x, E + k, z, 'tblue'); }
    v.set(15, E + 6, 5, 'orange'); v.set(16, E + 7, 6, 'yellow'); v.set(15, E + 5, 7, 'green'); v.set(16, E + 5, 5, 'green');
    v.box(15, 5, 2, 3, E + 9, 1, 'black');
    cat(v, 11, 4, E, 'black', { tip: 'black' }); // Katze schläft vorm Kamin
    P(v, 'round', 8, 4, E, 'lgray', { h: 1 }); P(v, 'round', 8, 5, E, 'red', { h: 1 }); // Wollknäuel, Napf
    pictureZ(v, 9, Z1 - 1, E + 9, 6, 2, 'gold', (i) => (i % 2 ? 'white' : 'pink'));

    // --- Küche: Zeile mit Spüle und Herd, Oberschränke, Kühlschrank, Esstisch, Vater kocht ---
    const KX = BX0;
    v.box(KX, 14, 8, 2, E, 1, 'dgray'); v.box(KX, 14, 8, 2, E + 1, 5, 'white');
    for (let x = KX; x < KX + 8; x++) { v.set(x, E + 4, 14, x % 2 ? 'silver' : 'white'); }
    for (let k = 1; k <= 4; k++) { v.set(29, E + k, 14, k === 1 ? 'black' : 'black'); v.set(30, E + k, 14, 'black'); }
    v.set(29, E + 3, 14, 'tclear'); v.set(30, E + 3, 14, 'tclear'); v.set(29, E + 2, 14, 'torange'); v.set(30, E + 2, 14, 'torange'); // Backofen mit Glut
    v.box(KX, 14, 8, 2, E + 6, 1, 'dgray'); v.box(29, 14, 2, 2, E + 6, 1, 'black'); // Arbeitsplatte, Kochfeld
    P(v, 'tile', 27, 14, E + 7, 'tblue', { h: 1 }); P(v, 'bar', 26, 14, E + 7, 'silver', { h: 3 });
    P(v, 'round', 29, 14, E + 7, 'dgray', { h: 2 }); P(v, 'tile', 30, 14, E + 7, 'tred', { h: 1 }); P(v, 'round', 24, 14, E + 7, 'red', { h: 2 }); P(v, 'cone', 24, 14, E + 9, 'red', { h: 1 });
    P(v, 'round', 31, 14, E + 7, 'nougat', { h: 1 }); P(v, 'round', 25, 14, E + 7, 'tclear', { h: 2 });
    for (let x = KX; x < KX + 8; x++) { v.set(x, E + 7, 15, (x + 1) % 2 ? 'white' : 'sky'); v.set(x, E + 8, 15, x % 2 ? 'white' : 'sky'); }
    v.box(KX, 15, 5, 1, E + 9, 3, 'white'); for (let x = KX; x < KX + 5; x++) v.set(x, E + 9, 15, x % 2 ? 'silver' : 'white');
    v.box(29, 15, 2, 1, E + 9, 3, 'silver'); v.box(31, 15, 1, 1, E + 9, 3, 'white');
    v.box(33, 13, 2, 3, E, 11, 'white'); v.box(33, 13, 2, 1, E + 6, 1, 'lgray'); v.set(33, E + 4, 13, 'silver'); v.set(33, E + 8, 13, 'silver'); v.set(34, E + 9, 13, 'red'); v.set(34, E + 3, 13, 'yellow'); // Kühlschrank mit Magneten
    v.box(32, 14, 1, 2, E, 3, 'dgray'); // Mülleimer
    // Esstisch mit Obstschale, Tellern; Stühle; Kind isst
    for (const [x, z] of [[26, 7], [29, 7], [26, 9], [29, 9]]) v.box(x, z, 1, 1, E, 4, 'dbrown');
    v.box(26, 7, 4, 3, E + 4, 1, 'brown');
    P(v, 'round', 27, 8, E + 5, 'white', { h: 1 }); P(v, 'round', 27, 8, E + 6, 'red', { h: 1 }); P(v, 'round', 28, 8, E + 5, 'orange', { h: 1 }); P(v, 'round', 28, 7, E + 5, 'lime', { h: 1 });
    P(v, 'rtile', 26, 9, E + 5, 'white', { h: 1 }); P(v, 'rtile', 29, 7, E + 5, 'white', { h: 1 }); P(v, 'round', 29, 9, E + 5, 'tclear', { h: 2 });
    v.box(27, 10, 2, 1, E, 3, 'brown'); v.box(27, 11, 2, 1, E, 8, 'brown'); // Stuhl (Blick nach vorn)
    fig(v, 27, 10, E + 3, 'pink', 'dpink', 'yellow', { seat: true, mouth: 2, bottom: 1 });
    v.box(27, 5, 2, 1, E, 3, 'brown'); v.box(27, 4, 2, 1, E, 8, 'brown'); // leerer Stuhl vorne
    fig(v, 30, 12, E, 'white', 'dgray', 'dbrown', { outfit: 3, acc: 'red', hat: 3, mouth: 2 });
    v.set(35, E + 8, 10, 'white'); v.set(35, E + 9, 10, 'black'); v.set(35, E + 10, 10, 'white'); v.set(35, E + 9, 11, 'white'); v.set(35, E + 9, 9, 'white'); // Wanduhr
    pot(v, 34, 6, E, 'red');

    // --- Flur im EG: Hund, Schirmständer, Fußmatte, Garderobe ---
    v.box(19, 15, 2, 1, E, 1, 'dtan');
    dog(v, LA, 5, E, 'nougat', 'brown');
    P(v, 'round', 18, 14, E, 'dgray', { h: 3 }); P(v, 'bar', 18, 14, E + 3, 'red', { h: 3 });
    v.box(20, 8, 1, 1, E, 9, 'dbrown'); P(v, 'round', 20, 8, E + 9, 'dbrown', { h: 1 }); P(v, 'tile', 20, 8, E + 10, 'dblue', { h: 1 }); // Garderobe mit Mütze
    pictureX(v, WA, 6, E + 5, 3, 3, 'dbrown', (j, k) => (k ? 'azure' : 'lime'));

    /* ================= 1. OBERGESCHOSS ================= */
    const O = FY(1) + 2;
    // --- Kinderzimmer mit Hochbett und Gaming-Ecke ---
    ground(v, 5, 4, (i, j) => ((i + j) % 2 ? 'teal' : 'white'), 8, 5, O); // Teppich
    for (const [x, z] of [[5, 9], [7, 9], [5, 14], [7, 14]]) v.box(x, z, 1, 1, O, 6, 'white');
    v.box(5, 9, 3, 6, O, 2, 'white'); v.box(5, 9, 3, 6, O + 2, 1, 'white'); v.box(5, 9, 3, 4, O + 3, 1, 'azure'); v.box(5, 13, 3, 2, O + 3, 1, 'white');
    v.box(5, 9, 3, 6, O + 6, 1, 'white'); v.box(5, 9, 3, 4, O + 7, 1, 'red'); v.box(5, 13, 3, 2, O + 7, 1, 'white');
    v.box(7, 9, 1, 3, O + 8, 1, 'white'); for (const z of [9, 14]) v.set(5, O + 8, z, 'white');
    v.part('ladder', 8, 12, O, 'white', { w: 1, d: 1, h: 8, r: 1, free: true });
    P(v, 'round', 6, 13, O + 8, 'nougat', { h: 2 }); P(v, 'round', 6, 13, O + 4, 'yellow', { h: 1 }); // Teddy oben, Buch unten
    // Schreibtisch an der Trennwand: zwei Monitore, PC mit Glasfront, RGB
    for (const z of [8, 12]) v.box(15, z, 2, 1, O, 5, 'black');
    v.box(15, 8, 2, 5, O + 5, 1, 'black'); for (const z of [8, 9, 11, 12]) P(v, 'tile', 15, z, O + 6, ['tred', 'torange', 'tgreen', 'tblue'][[8, 9, 11, 12].indexOf(z)], { h: 1 });
    for (const [z0, sc] of [[8, 'tblue'], [11, 'tgreen']]) { v.box(16, z0, 1, 2, O + 6, 1, 'dgray'); for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) v.set(16, O + 7 + k, z0 + j, k > 0 && k < 3 ? sc : 'black'); }
    P(v, 'tile', 15, 10, O + 6, 'dgray', { h: 1 });
    v.box(15, 13, 2, 2, O, 8, 'black'); for (let k = 1; k < 7; k++) v.set(15, O + k, 13, k % 2 ? 'tclear' : 'tblue'); v.set(16, O + 7, 13, 'tred');
    // Gaming-Stuhl mit Kind (Blick zum Bildschirm, +x)
    v.part('round', 12, 9, O, 'black', { w: 3, d: 3, h: 1, free: true }); P(v, 'round', 13, 10, O + 1, 'dgray', { h: 3 });
    v.box(12, 10, 2, 2, O + 4, 1, 'black'); v.box(12, 10, 1, 2, O + 5, 6, 'red'); v.set(12, O + 8, 10, 'black'); v.set(12, O + 8, 11, 'black');
    fig(v, 13, 10, O + 5, 'black', 'dblue', 'orange', { seat: true, mouth: 2, r: 3 });
    // Sitzsack mit Geschwisterkind, Spielzeugkiste, Ball, Rennauto
    v.box(9, 12, 3, 3, O, 3, 'purple'); v.box(9, 14, 3, 1, O + 3, 3, 'purple'); v.set(10, O + 2, 12, 'dpink');
    fig(v, 9, 13, O + 3, 'lime', 'dblue', 'black', { seat: true, mouth: 3 });
    v.part('crate', 5, 4, O, 'blue', { w: 2, d: 2, h: 3, free: true }); P(v, 'round', 13, 5, O, 'red', { h: 2 });
    v.box(8, 4, 2, 1, O, 1, 'yellow'); P(v, 'tile', 8, 4, O + 1, 'black', { h: 1, w: 1 });
    // Poster und LED-Leiste an der Rückwand
    for (let x = AX0; x <= AX1; x++) v.set(x, O + 11, Z1 - 1, ['tred', 'tyellow', 'tgreen', 'tblue'][Math.floor((x - AX0) / 3) % 4]);
    pictureZ(v, 9, Z1 - 1, O + 4, 4, 5, 'black', (i, k) => (k > 2 ? 'purple' : k > 1 ? 'dpink' : 'orange'));

    // --- Bad: Wanne mit Ente, Dusche, Toilette, Waschbecken mit Spiegel, Waschmaschine ---
    for (const x of [26, 31]) for (const z of [12, 15]) v.box(x, z, 1, 1, O, 1, 'gold'); // Löwenfüße
    v.box(26, 12, 6, 4, O + 1, 1, 'white');
    for (let x = 26; x <= 31; x++) for (let z = 12; z <= 15; z++) for (let k = 2; k <= 4; k++) { const rim = x === 26 || x === 31 || z === 12 || z === 15; v.set(x, O + k, z, rim ? 'white' : k < 4 ? 'tblue' : null); }
    P(v, 'round', 28, 13, O + 4, 'yellow', { h: 2 }); P(v, 'cone', 28, 13, O + 6, 'orange', { h: 1 }); P(v, 'tile', 29, 14, O + 4, 'white', { h: 1 }); P(v, 'tile', 27, 14, O + 4, 'white', { h: 1 }); // Ente, Schaum
    P(v, 'round', 30, 15, O + 5, 'silver', { h: 3 }); P(v, 'round', 30, 15, O + 8, 'silver', { h: 2 }); P(v, 'round', 30, 15, O + 10, 'silver', { h: 1 }); // Duscharmatur
    v.box(33, 11, 2, 2, O, 3, 'white'); v.box(33, 13, 2, 1, O, 7, 'white'); v.box(33, 11, 2, 2, O + 3, 1, 'lgray'); v.set(33, O + 6, 13, 'silver'); // Toilette
    P(v, 'round', 34, 9, O, 'white', { h: 1 }); P(v, 'round', 34, 9, O + 1, 'white', { h: 1 }); // Klopapier
    v.box(24, 14, 2, 2, O, 5, 'white'); v.box(24, 14, 2, 2, O + 5, 1, 'white'); P(v, 'tile', 24, 14, O + 6, 'tblue', { h: 1 }); P(v, 'bar', 25, 15, O + 6, 'silver', { h: 2 });
    for (let x = 24; x <= 25; x++) for (let k = 7; k <= 10; k++) v.set(x, O + k, Z1 - 1, k === 7 || k === 10 ? 'white' : 'silver'); // Spiegel
    v.box(33, 5, 2, 2, O, 6, 'white'); v.set(33, O + 3, 5, 'tblue'); v.set(34, O + 3, 5, 'tblue'); v.set(33, O + 5, 5, 'lgray');
    ground(v, 3, 1, () => 'pink', 27, 10, O); // Badematte
    v.part('crate', 31, 5, O, 'white', { w: 1, d: 1, h: 3, free: true }); pot(v, 24, 5, O, 'white', 'dgreen');

    // --- Treppenhaus OG1: Bild, Pflanze ---
    pot(v, 22, 5, O, 'dblue'); pictureX(v, WB, 6, O + 5, 3, 3, 'gold', (j, k) => (k ? 'orange' : 'dred'));

    /* ================= 2. OBERGESCHOSS ================= */
    const T = FY(2) + 2;
    // --- Schlafzimmer: Doppelbett, Nachttische, Schrank, Oma strickt im Sessel, Schreibtisch-Ecke ---
    ground(v, 5, 4, (i, j) => (i === 0 || j === 0 || i === 4 || j === 3 ? 'dpink' : 'pink'), 9, 5, T);
    v.box(8, 15, 6, 1, T, 7, 'dbrown'); for (let x = 9; x <= 12; x++) v.set(x, T + 5, 15, 'brown');
    v.box(8, 9, 6, 6, T, 2, 'brown'); v.box(8, 9, 6, 6, T + 2, 1, 'white'); v.box(8, 9, 6, 4, T + 3, 1, 'blue');
    for (let x = 8; x <= 13; x++) for (let z = 9; z <= 12; z++) if ((x + z) % 3 === 0) v.set(x, T + 3, z, 'azure');
    v.box(8, 13, 3, 2, T + 3, 1, 'white'); v.box(11, 13, 3, 2, T + 3, 1, 'white');
    cat(v, 9, 9, T + 4, 'orange', { tip: 'white' }); // Kater schläft auf dem Bett
    for (const x of [6, 14]) { v.box(x, 14, 2, 2, T, 4, 'dbrown'); v.box(x, 14, 2, 2, T + 4, 1, 'brown'); }
    v.part('roomlamp', 6, 15, T + 5, 'gold', { w: 1, d: 1, h: 4, c2: 'white', free: true }); P(v, 'round', 15, 14, T + 5, 'red', { h: 2 }); P(v, 'tile', 14, 15, T + 5, 'green', { h: 1 });
    v.box(5, 9, 2, 4, T, 11, 'white'); v.set(6, T + 5, 10, 'gold'); v.set(6, T + 5, 11, 'gold'); for (let z = 9; z <= 12; z++) v.set(6, T + 9, z, 'lgray'); for (let k = 0; k < 9; k++) { v.set(6, T + k, 10, k % 4 === 3 ? 'white' : 'white'); }
    P(v, 'crate', 5, 9, T + 11, 'nougat', { h: 1 });
    // Sessel mit Oma, Wollknäuel
    v.box(11, 5, 4, 2, T, 3, 'dgreen'); v.box(11, 7, 4, 1, T, 8, 'dgreen'); v.box(11, 5, 1, 2, T + 3, 2, 'dgreen'); v.box(14, 5, 1, 2, T + 3, 2, 'dgreen');
    fig(v, 12, 6, T + 3, 'lav', 'purple', 'white', { seat: true, mouth: 0 });
    P(v, 'round', 10, 5, T + 1, 'red', { h: 1 }); P(v, 'round', 9, 6, T + 1, 'azure', { h: 1 });
    // Schreibtisch-Ecke (Anspielung auf das Set): Tisch, Lampe, Pflanze, Hocker
    v.box(15, 5, 2, 1, T, 5, 'white'); v.box(15, 8, 2, 1, T, 5, 'white'); v.box(15, 5, 2, 4, T + 5, 1, 'white');
    v.part('roomlamp', 16, 5, T + 6, 'black', { w: 1, d: 1, h: 3, c2: 'yellow', free: true }); pot(v, 16, 8, T + 6, 'white');
    P(v, 'tile', 15, 6, T + 6, 'lyellow', { h: 1 }); P(v, 'tile', 15, 7, T + 6, 'azure', { h: 1 });
    pictureZ(v, 9, Z1 - 1, T + 8, 4, 3, 'gold', (i, k) => (k > 1 ? 'sky' : 'lime'));

    // --- Bibliothek: Regale voller Bücher, Klavier mit Opa, Lesesessel, Globus, Leiter ---
    ground(v, 6, 3, (i, j) => (i === 0 || i === 5 ? 'gold' : (i + j) % 2 ? 'dred' : 'red'), 26, 10, T);
    const BOOK = ['red', 'blue', 'dgreen', 'yellow', 'dred', 'tan', 'dblue', 'orange', 'white', 'purple'];
    for (let x = 24; x <= 29; x++) for (let k = 0; k < 12; k++) {
      const c = k % 3 === 0 ? 'dbrown' : x === 24 || x === 29 ? 'dbrown' : HS(x, k, 7) < 0.12 ? null : BOOK[Math.floor(HS(x, k, 2) * BOOK.length)];
      if (c) v.set(x, T + k, 15, c);
    }
    for (let z = 9; z <= 12; z++) for (let k = 0; k < 9; k++) { const c = k % 3 === 0 || z === 9 || z === 12 ? 'dbrown' : HS(z, k, 5) < 0.15 ? null : BOOK[Math.floor(HS(z, k, 9) * BOOK.length)]; if (c) v.set(34, T + k, z, c); }
    pot(v, 34, 10, T + 9, 'dbrown'); P(v, 'round', 34, 12, T + 9, 'gold', { h: 2 });
    v.part('ladder', 27, 14, T, 'brown', { w: 1, d: 1, h: 11, free: true });
    // Klavier (Anspielung aufs Klavier-Set)
    v.box(30, 14, 4, 2, T, 9, 'black'); for (const x of [30, 33]) v.box(x, 13, 1, 1, T, 4, 'black');
    v.box(30, 13, 4, 1, T + 4, 1, 'white'); for (const x of [31, 32]) v.set(x, T + 4, 13, x === 31 ? 'black' : 'white');
    v.set(31, T + 6, 14, 'white'); v.set(32, T + 6, 14, 'white'); v.set(31, T + 7, 14, 'white'); v.set(32, T + 7, 14, 'white');
    v.box(30, 14, 4, 2, T + 9, 1, 'black'); P(v, 'round', 30, 15, T + 10, 'gold', { h: 2 }); P(v, 'cone', 33, 15, T + 10, 'dbrown', { h: 2 });
    v.box(31, 11, 2, 1, T, 3, 'black'); v.box(31, 11, 2, 1, T + 3, 1, 'dred');
    fig(v, 31, 11, T + 4, 'dgreen', 'tan', 'lgray', { seat: true, r: 0 });
    // Lesesessel mit Mädchen und Buch, Globus, Stehlampe, Teetisch
    v.box(25, 6, 4, 2, T, 3, 'dred'); v.box(25, 8, 4, 1, T, 8, 'dred'); v.box(25, 6, 1, 2, T + 3, 2, 'dred'); v.box(28, 6, 1, 2, T + 3, 2, 'dred');
    fig(v, 26, 7, T + 3, 'purple', 'dblue', 'dbrown', { seat: true, mouth: 0, bottom: 1 });
    v.part('roomlamp', 24, 9, T, 'gold', { w: 1, d: 1, h: 10, c2: 'dgreen', free: true });
    P(v, 'round', 30, 6, T, 'dbrown', { h: 3 }); v.part('round', 29.5, 5.5, T + 3, 'blue', { w: 2, d: 2, h: 2, free: true }); v.part('dome', 29.5, 5.5, T + 5, 'green', { w: 2, d: 2, h: 2, free: true });
    v.box(28, 9, 1, 1, T, 3, 'dbrown'); v.box(28, 9, 1, 1, T + 3, 1, 'brown'); P(v, 'round', 28, 9, T + 4, 'white', { h: 1 });

    // --- Treppenhaus OG2 ---
    pot(v, 22, 5, T, 'nougat', 'dgreen'); pictureX(v, WA, 5, T + 5, 3, 4, 'dbrown', (j, k) => (k > 1 ? 'white' : 'blue'));

    /* ================= DACHBODEN ================= */
    const A = FY(3) + 2;
    // Mittelwand unter der Kehle (trägt die Giebel) mit Mauseloch
    for (let z = Z0; z < Z1 - 1; z++) for (let y = A; y < ROOF; y++) { if (z === 6 && y === A) continue; v.set(19, y, z, 'dtan'); v.set(20, y, z, 'dtan'); }
    P(v, 'round', 21, 6, A, 'lgray', { h: 1 }); P(v, 'tile', 22, 6, A, 'yellow', { h: 1 }); // Maus mit Käse
    // linker Dachboden: Kisten, Truhe mit Gold, Schaukelpferd, Teleskop am Rundfenster, alte Lampe
    v.part('crate', 5, 12, A, 'nougat', { w: 2, d: 2, h: 3, free: true }); v.box(5, 9, 2, 2, A, 6, 'tan'); v.box(5, 9, 2, 1, A + 3, 1, 'brown');
    v.part('crate', 7, 13, A, 'dtan', { w: 2, d: 2, h: 3, free: true });
    v.box(9, 13, 3, 2, A, 3, 'dbrown'); v.box(9, 13, 3, 2, A + 3, 1, 'brown'); v.set(10, A + 1, 13, 'gold'); P(v, 'round', 10, 13, A + 4, 'gold', { h: 1 }); P(v, 'round', 11, 14, A + 4, 'gold', { h: 1 });
    // Schaukelpferd
    v.box(12, 7, 1, 4, A, 1, 'dred'); v.box(12, 8, 1, 1, A + 1, 2, 'white'); v.box(12, 10, 1, 1, A + 1, 2, 'white'); v.box(12, 8, 1, 3, A + 3, 2, 'white'); v.box(12, 7, 1, 2, A + 5, 3, 'white'); v.set(12, A + 6, 7, 'black'); v.set(12, A + 5, 9, 'red');
    // Teleskop vor dem Rundfenster
    P(v, 'round', 11, 9, A, 'dgray', { h: 1 }); P(v, 'round', 11, 9, A + 1, 'dgray', { h: 3 }); v.box(10, 9, 3, 1, A + 4, 1, 'dgray'); v.box(10, 9, 2, 1, A + 5, 1, 'gold'); v.set(12, A + 5, 9, 'tblue');
    v.part('roomlamp', 15, 10, A, 'dgray', { w: 1, d: 1, h: 4, c2: 'white', free: true });
    v.part('crate', 15, 12, A, 'dbrown', { w: 2, d: 2, h: 3, free: true });
    // Sessel unter einem Tuch, altes Radio, Bücherstapel, Teppichrolle
    v.box(13, 5, 4, 3, A, 4, 'white'); v.box(13, 7, 4, 1, A + 4, 4, 'white'); v.box(13, 5, 1, 2, A + 4, 2, 'white'); v.box(16, 5, 1, 2, A + 4, 2, 'white'); v.set(14, A, 5, 'lgray'); v.set(15, A, 5, 'lgray');
    v.box(7, 5, 3, 2, A, 3, 'dbrown'); v.set(8, A + 1, 5, 'tan'); v.set(9, A + 2, 5, 'gold'); P(v, 'bar', 7, 6, A + 3, 'silver', { h: 3 });
    for (let k = 0; k < 4; k++) v.box(5, 6, 1, 1, A + k, 1, ['red', 'blue', 'dgreen', 'yellow'][k]);
    for (let k = 0; k < 2; k++) P(v, 'round', 17, 9 + k, A, k ? 'dred' : 'gold', { h: 2 });
    // rechter Dachboden: Kisten, Schneiderpuppe, Bilderrahmen, Koffer, Eisenbahn-Waggon
    v.part('crate', 31, 12, A, 'nougat', { w: 2, d: 2, h: 3, free: true }); v.box(33, 12, 2, 2, A, 6, 'tan'); v.box(33, 12, 2, 2, A + 6, 3, 'nougat'); v.set(33, A + 2, 12, 'brown'); v.set(34, A + 2, 12, 'brown');
    P(v, 'round', 28, 13, A, 'black', { h: 1 }); P(v, 'round', 28, 13, A + 1, 'black', { h: 3 }); P(v, 'round', 28, 13, A + 4, 'dpink', { h: 3 }); P(v, 'round', 28, 13, A + 7, 'black', { h: 1 }); // Schneiderpuppe
    v.box(24, 6, 3, 2, A, 2, 'dred'); v.set(25, A + 2, 6, 'gold'); v.box(24, 6, 3, 2, A + 2, 1, 'dred'); // Koffer
    pictureX(v, X1 - 1, 7, A + 1, 3, 4, 'gold', (j, k) => (k > 1 ? 'sky' : 'dgreen'));
    v.box(29, 7, 4, 2, A, 1, 'black'); v.box(29, 7, 4, 2, A + 1, 3, 'blue'); v.box(29, 7, 1, 2, A + 4, 1, 'black'); v.box(32, 7, 1, 2, A + 4, 1, 'black'); // Spielzeug-Waggon
    fig(v, 24, 10, A, 'red', 'dblue', 'yellow', { mouth: 3, r: 1 }); // Kind entdeckt den Dachboden
    // Weihnachtskiste mit Kugeln, alte Stehlampe, Teppich
    v.box(24, 13, 3, 2, A, 3, 'dred'); for (const [x, z, c] of [[24, 13, 'gold'], [25, 14, 'red'], [26, 13, 'gold'], [26, 14, 'green']]) P(v, 'round', x, z, A + 3, c, { h: 1 });
    v.part('roomlamp', 34, 5, A, 'gold', { w: 1, d: 1, h: 5, c2: 'dred', free: true });
    ground(v, 5, 3, (i, j) => (j === 1 ? 'tan' : 'dred'), 28, 4, A);

    /* ---------- Dach: zwei Giebel (First längs z), Rückgiebel geschlossen mit Rundfenster, vorne offen ---------- */
    const gableZ = (x, w, y) => {
      let x0 = x, x1 = x + w - 1, lv = 0;
      while (x1 - x0 + 1 >= 4) {
        const yy = y + lv * 3;
        for (let z = Z0; z <= Z1; z++) {
          if (!(lv === 0 && x0 === 2 && z >= 10 && z <= 12)) v.part('slope', x0, z, yy, 'dgray', { w: 1, d: 2, h: 3, r: 3 });
          v.part('slope', x1 - 1, z, yy, 'dgray', { w: 1, d: 2, h: 3, r: 1 });
        }
        for (let i = x0 + 2; i <= x1 - 2; i++) for (let k = 0; k < 3; k++) {
          const cx = x + w / 2 - 0.5, ry = (yy + k - (y + 9)) / 5.6, dx = (i - cx) / 2.3, dd = dx * dx + ry * ry, inWin = dd <= 1, ring = dd <= 1.6;
          v.set(i, yy + k, Z1, inWin ? (Math.abs(i - cx) < 0.6 || yy + k === y + 9 ? 'white' : 'tclear') : ring ? 'tan' : brick(i, yy + k, Z1));
          v.set(i, yy + k, Z1 - 1, inWin ? null : 'dtan');
        }
        x0++; x1--; lv++;
      }
      const rw = x1 - x0 + 1; if (rw > 0) v.box(x0, Z0, rw, Z1 - Z0 + 1, y + lv * 3, 1, 'dgray');
      return y + lv * 3 + 1;
    };
    // Kehle: Mittelwand reicht bis unters Dach, die Giebel starten auf Drempel und Mittelwand
    const top = gableZ(2, 18, ROOF); gableZ(20, 18, ROOF);
    // Schornstein außen links mit Storchennest
    for (let y = 1; y < top + 6; y++) for (let z = 10; z <= 12; z++) { v.set(1, y, z, brick(1, y, z)); v.set(2, y, z, brick(2, y, z)); }
    for (let z = 10; z <= 12; z++) for (let k = 0; k < 3; k++) v.set(3, ROOF + k, z, 'dgray');
    v.box(0, 9, 3, 5, top + 6, 1, 'dgray');
    v.box(0, 9, 3, 5, top + 7, 1, 'dtan'); for (let z = 9; z <= 13; z++) { v.set(0, top + 8, z, 'brown'); v.set(2, top + 8, z, 'brown'); } v.set(1, top + 8, 9, 'brown'); v.set(1, top + 8, 13, 'brown');
    // Storch im Nest
    v.box(1, 10, 1, 3, top + 8, 3, 'white'); v.box(1, 10, 1, 1, top + 11, 4, 'white'); v.set(1, top + 13, 10, 'black'); v.set(1, top + 12, 10, 'orange'); v.set(1, top + 9, 12, 'black'); v.set(1, top + 10, 12, 'black');
    // Regenrinne-Fallrohr rechts hinten
    for (let k = 0; k < 15; k++) P(v, 'round', 37, Z1, 1 + k * 3, 'lgray', { h: 3 });

    /* ---------- Außen: Straße, Laterne, Mülltonnen, Vorgarten mit Zaun, Zwerg, Baum, Blumen ---------- */
    v.part('lamp', 30, 20, 1, 'black', { w: 1, d: 1, h: 12, free: true });
    v.part('round', 9, 19, 1, 'dgreen', { w: 2, d: 2, h: 3, free: true }); v.part('round', 9, 19, 4, 'dgreen', { w: 2, d: 2, h: 3, free: true }); P(v, 'tile', 9, 19, 7, 'dgreen', { w: 2, d: 2, h: 1 });
    v.part('round', 11, 19, 1, 'blue', { w: 2, d: 2, h: 3, free: true }); v.part('round', 11, 19, 4, 'blue', { w: 2, d: 2, h: 3, free: true }); P(v, 'tile', 11, 19, 7, 'blue', { w: 2, d: 2, h: 1 });
    for (let x = 0; x < W; x += 2) if (x < 16 || x > 24) v.part('fence', x, 0, 1, 'white', { w: 2, d: 1, h: 3 });
    gnome(v, 24, 2, 1, 'blue'); gnome(v, 14, 1, 1, 'green');
    tree(v, 37, 1, 1, { trunk: 3, r: 1.5, leaf: 'green', leaf2: 'lime', fruit: 'red' });
    const fl = []; for (let x = 3; x <= 36; x++) if ((x < 17 || x > 23) && x % 2 === 1) fl.push([x, 3]);
    fl.forEach(([x, z], i) => v.part('flower', x, z, 1, ['red', 'yellow', 'pink', 'white', 'purple', 'orange'][i % 6], { w: 1, d: 1, h: 1 }));
    v.part('bush', 0, 4, 1, 'dgreen', { w: 2, d: 2, h: 2 }); v.part('bush', 0, 15, 1, 'green', { w: 2, d: 2, h: 2 });
    cat(v, 38, 5, 1, 'lgray', { tip: 'dgray', bib: 'white' }); // Nachbarkatze im Garten
    return fin(v, (x, y, z, c) => (y === 0 && z >= 18) || y === 0 && z < 4 && x >= 18 && x <= 22 || c === 'dgray' && y > 60 || c === 'white' && y === FY(0) + 7 && x < 10);
  },
};
