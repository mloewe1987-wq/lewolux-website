// Master-Set der Serie „Garten & Park“: Botanischer Garten mit viktorianischem Palmenhaus aus Glas
// Innen: Palmen, Riesenseerosen-Becken, Wendeltreppe zur Galerie, Café, Tropen-Flügel mit Wasserfall.
// Außen: Teich mit Brücke, Musikpavillon, Springbrunnen, Blumenbeete, Bänke, Gärtnerschuppen, Apfelbaum.
import { V, tree, fig, wheel } from '../kit.js';

/* ================= Hilfen ================= */
const HS = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
function ground(v, w, d, fn, x0 = 0, z0 = 0, y = 0) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const c = fn(i, j); if (c) v.set(x0 + i, y, z0 + j, c); } return v; }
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
function pot(v, x, z, y, c = 'nougat', leaf = 'green') { P(v, 'round', x, z, y, c, { h: 2 }); P(v, 'plant', x, z, y + 2, leaf, { h: 2 }); }
/** Palme: Stamm aus Rundsteinen (s = 1 oder 2 breit), Krone aus Blättern; Rückgabe Kronenhöhe */
function palm(v, x, z, y, n, s = 1, o = {}) {
  for (let k = 0; k < n; k++) v.part('round', x, z, y + k * 3, k % 2 ? 'brown' : 'dbrown', { w: s, d: s, h: 3, free: true });
  let yy = y + n * 3; const cx = x + s / 2, cz = z + s / 2;
  const sz = o.big || (s > 1 ? 6 : 4);
  v.part('leaf', cx - sz / 2, cz - sz / 2, yy, o.c || 'green', { w: sz, d: sz, h: 1, free: true });
  v.part('leaf', cx - (sz - 1) / 2 + 0.3, cz - (sz - 1) / 2 - 0.3, yy + 1, o.c2 || 'dgreen', { w: sz - 1, d: sz - 1, h: 1, r: 1, free: true });
  v.part('leaf', cx - 1, cz - 1, yy + 2, o.c3 || 'lime', { w: 2, d: 2, h: 1, free: true });
  return yy + 3;
}
/** Bank (Blick nach -z): Sitz bei x..x+3, z, Lehne z+1 */
function bench(v, x, z, y = 1, c = 'brown') {
  for (const i of [0, 3]) { v.box(x + i, z, 1, 1, y, 2, 'black'); v.box(x + i, z + 1, 1, 1, y, 5, 'black'); }
  v.box(x, z, 4, 1, y + 2, 1, c); v.box(x + 1, z + 1, 2, 1, y, 2, 'black'); v.box(x + 1, z + 1, 2, 1, y + 2, 1, c); v.box(x, z + 1, 4, 1, y + 3, 1, c); v.box(x, z + 1, 4, 1, y + 4, 1, 'black'); v.box(x, z + 1, 4, 1, y + 5, 1, c);
  v.seatArea(x, z, 4, 1, y + 3);
  return y + 3;
}
/** Glaswand aus Fenster-Elementen: weiße Pfosten alle 3 Noppen, dazwischen Fenster (w 2), Sockel unten.
 *  open(u, side) → true: an dieser Stelle (Fensterpaar beginnend bei u) kein Fenster, sondern Öffnung */
function windowWall(v, x0, z0, x1, z1, y, h, open = () => false, solid = () => false) {
  const sides = [ // [Startpunkt, Richtung, Länge, r]
    [x0, z0, 1, 0, x1 - x0 + 1, 0], [x0, z1, 1, 0, x1 - x0 + 1, 2], [x0, z0, 0, 1, z1 - z0 + 1, 1], [x1, z0, 0, 1, z1 - z0 + 1, 3],
  ];
  sides.forEach(([sx, sz, dx, dz, L, r], si) => {
    const col = (x, z) => { for (let k = 0; k < h; k++) v.set(x, y + k, z, 'white'); };
    for (let u = 0; u < L; u++) {
      const x = sx + dx * u, z = sz + dz * u;
      if (u % 3 === 0 || u === L - 1) { col(x, z); continue; }
      if (u % 3 !== 1) continue;
      if (u + 1 >= L - 1) { col(x, z); continue; }
      if (open(u, si) || solid(u, si)) { col(x, z); col(x + dx, z + dz); continue; }
      v.part('window', x, z, y, 'white', { w: 2, d: 1, h, r, c2: 'tblue' });
    }
  });
}
/** Glasdach mit First entlang x: Dachsteine aus Glas, jede 3. Reihe weiß (Sprossen), Giebeldreiecke mit Glas und Strahlen */
function glassRoof(v, x0, x1, z0, z1, y, capL, capR) {
  let a = z0, b = z1, lv = 0;
  while (b - a + 1 >= 4) {
    const yy = y + lv * 3;
    for (let x = x0; x <= x1; x++) {
      const c = (x - x0) % 3 === 0 || x === x1 ? 'white' : 'tblue';
      v.part('slope', x, a, yy, c, { w: 1, d: 2, h: 3, r: 0 });
      v.part('slope', x, b - 1, yy, c, { w: 1, d: 2, h: 3, r: 2 });
    }
    for (const [x, cap] of [[x0, capL], [x1, capR]]) if (cap) for (let z = a + 2; z <= b - 2; z++) for (let k = 0; k < 3; k++) {
      const cz = (z0 + z1 + 1) / 2, dz = z + 0.5 - cz, dy = (yy + k + 0.5 - y) * 0.4 + 0.3, ang = Math.atan2(dy, dz), s = ang / (Math.PI / 4), ray = Math.abs(s - Math.round(s)) * (Math.PI / 4) * Math.hypot(dz, dy) < 0.45;
      v.set(x, yy + k, z, ray || Math.abs(dz) < 0.6 ? 'white' : 'tblue');
    }
    a++; b--; lv++;
  }
  const rw = b - a + 1; if (rw > 0) v.box(x0, a, x1 - x0 + 1, rw, y + lv * 3, 1, 'white');
  return { top: y + lv * 3 + 1, a, rw };
}
/* ================= Maße ================= */
const CX0 = 18, CX1 = 31, CZ0 = 19, CZ1 = 36; // Mittelhaus
const LX0 = 5, RX1 = 44, WZ0 = 23, WZ1 = 32; // Flügel
const GY = 12; // Galerie (Tragplatte GY, Boden GY+1)

export const MASTER = {
  id: 'garten-meister', n: 'Botanischer Garten mit Palmenhaus', o: 'Master-Set · Viktorianisches Glashaus',
  f: 'Im Palmenhaus wachsen Riesenseerosen, deren Blätter über 2 Meter groß werden. Ein Blatt kann ein kleines Kind tragen, ohne unterzugehen!',
  master: true,
  b() {
    const v = V(), W = 50, D = 40;
    /* ---------- Gelände ---------- */
    const pond = (i, j) => { const dx = (i + 0.5 - 8.5) / 7.2, dz = (j + 0.5 - 7.5) / 5.6; return dx * dx + dz * dz < 1 + Math.sin(i * 1.3 + j) * 0.06; };
    const plaza = (i, j) => Math.hypot(i + 0.5 - 25, j + 0.5 - 10) < 6.3;
    ground(v, W, D, (i, j) => {
      if (pond(i, j)) return Math.hypot(i - 8.5, j - 7.5) < 2.6 ? 'blue' : (i * 3 + j * 5) % 7 === 0 ? 'sky' : 'azure';
      if (plaza(i, j)) { const r = Math.hypot(i + 0.5 - 25, j + 0.5 - 10); return Math.floor(r) % 2 ? 'tan' : 'white'; }
      if (i >= 23 && i <= 26 && j < 19) return (i + j) % 2 ? 'tan' : 'dtan'; // Hauptweg
      if (j >= 21 && j <= 22) return (i + j) % 2 ? 'tan' : 'dtan'; // Weg vor dem Glashaus
      if (i >= CX0 && i <= CX1 && j >= CZ0 && j <= CZ1) return 'white';
      if (j >= WZ0 && j <= WZ1 && i >= LX0 && i <= RX1) return 'white';
      return HS(i >> 1, j >> 1, 2) < 0.07 ? 'lime' : HS(i >> 1, j >> 1, 4) < 0.05 ? 'dgreen' : 'green';
    });

    /* ---------- Palmenhaus: Böden ---------- */
    ground(v, CX1 - CX0 + 1, CZ1 - CZ0 + 1, (i, j) => (((i >> 1) + (j >> 1)) % 2 ? 'white' : 'lgray'), CX0, CZ0, 1);
    ground(v, CX0 - LX0, WZ1 - WZ0 + 1, (i, j) => (((i >> 1) + (j >> 1)) % 2 ? 'nougat' : 'tan'), LX0, WZ0, 1); // Café
    ground(v, RX1 - CX1, WZ1 - WZ0 + 1, (i, j) => ((i + 2 * j) % 5 ? 'dtan' : 'tan'), CX1 + 1, WZ0, 1); // Tropenhaus
    /* ---------- Sockel und Glaswände ---------- */
    v.walls(CX0, CZ0, CX1 - CX0 + 1, CZ1 - CZ0 + 1, 2, 3, 'white', (i, j) => (j === 0 && i >= 5 && i <= 8 ? null : (i === 0 || i === CX1 - CX0) && j >= 6 && j <= 11 ? null : 'white'));
    v.walls(LX0, WZ0, CX0 - LX0, WZ1 - WZ0 + 1, 2, 3, 'white', (i, j) => (i === CX0 - LX0 - 1 && j > 0 && j < WZ1 - WZ0 ? null : 'white'));
    v.walls(CX1 + 1, WZ0, RX1 - CX1, WZ1 - WZ0 + 1, 2, 3, 'white', (i, j) => (i === 0 && j > 0 && j < WZ1 - WZ0 ? null : 'white'));
    // Mittelhaus: zwei Fensterreihen übereinander (Eingang vorne, Durchgänge zu den Flügeln, oben neben den Flügeldächern geschlossen)
    const cOpen = (u, si) => (si === 0 && (u === 4 || u === 7)) || ((si === 2 || si === 3) && (u === 7 || u === 10));
    windowWall(v, CX0, CZ0, CX1, CZ1, 5, 9, cOpen);
    for (let x = 23; x <= 26; x++) for (let k = 0; k < 9; k++) v.set(x, 5 + k, CZ0, k >= 7 ? 'white' : null); // Portal (oben Bogen)
    for (const x of [CX0, CX1]) for (let z = 25; z <= 30; z++) for (let k = 0; k < 9; k++) v.set(x, 5 + k, z, k >= 7 ? 'white' : null);
    v.box(CX0, CZ0, CX1 - CX0 + 1, 1, 14, 1, 'white'); v.box(CX0, CZ1, CX1 - CX0 + 1, 1, 14, 1, 'white'); v.box(CX0, CZ0, 1, CZ1 - CZ0 + 1, 14, 1, 'white'); v.box(CX1, CZ0, 1, CZ1 - CZ0 + 1, 14, 1, 'white');
    windowWall(v, CX0, CZ0, CX1, CZ1, 15, 8, () => false, (u, si) => (si === 2 || si === 3) && u >= 4 && u <= 13);
    v.walls(CX0, CZ0, CX1 - CX0 + 1, CZ1 - CZ0 + 1, 23, 1, 'white');
    // Flügel: eine Fensterreihe, Tür vorne
    windowWall(v, LX0, WZ0, CX0 - 1, WZ1, 5, 9, (u, si) => si === 3 || (si === 0 && u === 4));
    windowWall(v, CX1 + 1, WZ0, RX1, WZ1, 5, 9, (u, si) => si === 2 || (si === 0 && u === 7));
    for (let z = WZ0 + 1; z < WZ1; z++) for (let k = 0; k < 9; k++) { v.set(CX0 - 1, 5 + k, z, null); v.set(CX1 + 1, 5 + k, z, null); }
    v.walls(LX0, WZ0, CX0 - LX0, WZ1 - WZ0 + 1, 14, 1, 'white', (i, j) => (i === CX0 - LX0 - 1 && j > 0 && j < WZ1 - WZ0 ? null : 'white'));
    v.walls(CX1 + 1, WZ0, RX1 - CX1, WZ1 - WZ0 + 1, 14, 1, 'white', (i, j) => (i === 0 && j > 0 && j < WZ1 - WZ0 ? null : 'white'));
    for (const x of [9, 39]) { v.part('door', x, WZ0, 2, 'white', { w: 2, d: 1, h: 7, c2: 'tclear' }); for (let k = 7; k < 12; k++) { v.set(x, 2 + k, WZ0, 'white'); v.set(x + 1, 2 + k, WZ0, 'white'); } }
    /* ---------- Glasdächer mit Firstkamm und Zierspitzen ---------- */
    const rl = glassRoof(v, LX0, CX0 - 1, WZ0, WZ1, 15, true, false);
    const rr = glassRoof(v, CX1 + 1, RX1, WZ0, WZ1, 15, false, true);
    const rc = glassRoof(v, CX0, CX1, CZ0, CZ1, 24, true, true);
    for (const R of [[rl, LX0, CX0 - 1], [rr, CX1 + 1, RX1], [rc, CX0, CX1]]) {
      const [g, xa, xb] = R;
      for (let x = xa + 1; x + 1 < xb; x += 2) v.part('fence', x, g.a, g.top, 'white', { w: 2, d: 1, h: 2 });
      for (const x of [xa, xb]) { P(v, 'round', x, g.a, g.top, 'white', { h: 1 }); P(v, 'cone', x, g.a, g.top + 1, 'gold', { h: 2 }); }
    }
    P(v, 'round', 24, rc.a, rc.top, 'white', { h: 3 }); P(v, 'cone', 24, rc.a, rc.top + 3, 'gold', { h: 3 }); P(v, 'bar', 24, rc.a, rc.top + 6, 'gold', { h: 3 });
    // Vordach über dem Haupteingang
    for (const x of [22, 27]) for (let k = 0; k < 3; k++) P(v, 'round', x, 16, 2 + k * 3, 'white');
    v.box(21, 16, 8, 3, 11, 1, 'white'); v.box(21, 16, 8, 1, 12, 1, 'white'); for (let x = 21; x <= 28; x++) for (const z of [17, 18]) v.set(x, 12, z, 'tclear');
    v.box(22, 16, 6, 3, 1, 1, 'lgray');

    /* ================= Innen: Mittelhaus ================= */
    // Galerie auf gusseisernen Säulen, Geländer
    const gal = (x, z) => (x <= CX0 + 2 || x >= CX1 - 2 || z <= CZ0 + 2 || z >= CZ1 - 2) && x > CX0 && x < CX1 && z > CZ0 && z < CZ1;
    for (let x = CX0 + 1; x < CX1; x++) for (let z = CZ0 + 1; z < CZ1; z++) if (gal(x, z)) { v.set(x, GY, z, 'white'); v.set(x, GY + 1, z, (x + z) % 2 ? 'dtan' : 'tan'); }
    const cols = [[20, 23], [20, 27], [20, 31], [29, 23], [29, 27], [29, 31], [23, 21], [26, 21], [24, 34], [27, 34]];
    for (const [x, z] of cols) { for (let k = 0; k < 3; k++) P(v, 'round', x, z, 2 + k * 3, 'dgreen'); P(v, 'round', x, z, 11, 'gold', { h: 1 }); }
    for (let z = 21; z <= 33; z += 2) { v.part('fence', 20, z, GY + 2, 'dgreen', { w: 2, d: 1, h: 3, r: 1 }); v.part('fence', 29, z, GY + 2, 'dgreen', { w: 2, d: 1, h: 3, r: 1 }); }
    for (let x = 21; x <= 27; x += 2) v.part('fence', x, 21, GY + 2, 'dgreen', { w: 2, d: 1, h: 3 });
    for (let x = 23; x <= 27; x += 2) v.part('fence', x, 34, GY + 2, 'dgreen', { w: 2, d: 1, h: 3 });
    // Wendeltreppe (quadratische Spirale um eine Säule) zur Galerie
    { const ring = [[21, 31], [22, 31], [23, 31], [23, 32], [23, 33], [22, 33], [21, 33], [21, 32]];
      for (let k = 0; k < 6; k++) for (const q of [ring[k % 8], ring[(k + 1) % 8]]) v.box(q[0], q[1], 1, 1, 2 + 2 * k, 2, k % 2 ? 'white' : 'lgray');
      for (let k = 0; k < 5; k++) P(v, 'round', 22, 32, 2 + k * 3, 'dgreen'); P(v, 'cone', 22, 32, 17, 'gold', { h: 2 }); }
    // Riesenseerosen-Becken mit Kind auf dem Blatt
    for (let x = 22; x <= 28; x++) for (let z = 22; z <= 28; z++) { const rim = x === 22 || x === 28 || z === 22 || z === 28; if (rim) { v.set(x, 2, z, 'lgray'); v.set(x, 3, z, 'white'); } else v.set(x, 2, z, (x + z) % 4 ? 'tblue' : 'blue'); }
    v.part('round', 23, 23, 3, 'green', { w: 3, d: 3, h: 1, free: true }); P(v, 'round', 24, 24, 4, 'lime', { h: 1 });
    v.part('round', 26, 26, 3, 'lime', { w: 2, d: 2, h: 1, free: true }); P(v, 'flower', 27, 24, 3, 'pink', { h: 1 }); P(v, 'flower', 26, 23, 3, 'white', { h: 1 });
    fig(v, 23, 23, 4, 'yellow', 'blue', 'orange', { mouth: 2 });
    // Große Palme hinten, Bananenstauden und Farne in Beeten
    for (let x = 24; x <= 27; x++) for (let z = 30; z <= 33; z++) { const rim = x === 24 || x === 27 || z === 30 || z === 33; v.set(x, 2, z, rim ? 'lgray' : 'dbrown'); v.set(x, 3, z, rim ? 'white' : 'dbrown'); }
    palm(v, 25, 31, 4, 7, 2, { big: 6 });
    P(v, 'round', 28, 31, 2, 'nougat', { h: 2 }); palm(v, 28, 31, 4, 5, 1, { big: 4, c: 'dgreen', c2: 'green' });
    for (const [x, z, c] of [[22, 28, 'red'], [24, 28, 'yellow'], [28, 26, 'pink'], [28, 24, 'red'], [26, 22, 'yellow']]) P(v, 'flower', x, z, 4, c, { h: 1 });
    for (const [x, z] of [[21, 23], [21, 26]]) { P(v, 'round', x, z, 2, 'nougat', { h: 3 }); P(v, 'round', x, z, 5, 'lime', { h: 3 }); v.part('leaf', x - 0.5, z - 0.5, 8, 'green', { w: 2, d: 2, h: 1, free: true }); }
    for (const [x, z] of [[19, 22], [30, 22], [19, 35], [30, 35], [28, 32]]) pot(v, x, z, 2, 'nougat', 'dgreen');
    bench(v, 19, 28, 2, 'brown'); fig(v, 19.5, 28, 5, 'dred', 'black', 'white', { seat: true });
    // Galerie: Fotografin, Pflanzenkübel, Hängepflanzen
    fig(v, 29, 26, GY + 2, 'teal', 'dblue', 'black', { r: 1, mouth: 2 }); P(v, 'tile', 29, 25, GY + 2, 'black', { h: 1 });
    for (const [x, z] of [[19, 21], [30, 33], [19, 34]]) pot(v, x, z, GY + 2, 'white', 'green');
    for (const x of [21, 25]) { P(v, 'round', x, 35, GY + 2, 'nougat', { h: 2 }); P(v, 'flower', x, 35, GY + 4, 'red', { h: 1 }); }
    // Schild am Eingang
    v.box(28, 20, 1, 1, 2, 4, 'dgreen'); v.box(27, 20, 2, 1, 6, 2, 'white');

    /* ================= Innen: Café (linker Flügel) ================= */
    // Theke mit Kuchen, Kaffeemaschine, Kasse, Bonsai (Anspielung auf das Bonsai-Set)
    v.box(7, 29, 6, 2, 2, 5, 'dbrown'); for (let x = 7; x <= 12; x++) v.set(x, 4, 29, x % 2 ? 'brown' : 'dbrown'); v.box(7, 29, 6, 2, 7, 1, 'white');
    P(v, 'round', 7, 29, 8, 'pink', { h: 2 }); P(v, 'round', 8, 29, 8, 'brown', { h: 2 }); P(v, 'rtile', 7, 30, 8, 'yellow', { h: 1 });
    v.box(11, 30, 2, 1, 8, 4, 'silver'); v.box(11, 29, 2, 1, 8, 1, 'black'); P(v, 'round', 11, 29, 9, 'white', { h: 1 });
    v.box(9, 30, 1, 1, 8, 2, 'black'); v.set(9, 10, 30, 'tgreen');
    v.box(12, 29, 1, 1, 8, 1, 'blue'); P(v, 'round', 12, 29, 9, 'dbrown', { h: 2 }); v.part('leaf', 11.5, 28.5, 11, 'dgreen', { w: 2, d: 2, h: 1, free: true });
    fig(v, 9, 31, 2, 'white', 'black', 'dbrown', { outfit: 3, acc: 'dgreen', mouth: 2 });
    // Tische mit Gästen
    for (const [x, sh, hair] of [[7, 'red', 'black'], [13, 'azure', 'yellow']]) {
      for (let k = 0; k < 4; k++) v.set(x + 1, 2 + k, 25, 'white'); v.part('round', x + 0.5, 24.5, 6, 'white', { w: 2, d: 2, h: 1, free: true });
      P(v, 'round', x + 1, 25, 7, 'white', { h: 1 }); P(v, 'rtile', x + 1.5 > x + 1 ? x + 1 : x, 24, 7, 'pink', { h: 1 });
      v.box(x, 27, 2, 1, 2, 3, 'dgreen'); v.box(x, 28, 2, 1, 2, 8, 'dgreen');
      fig(v, x, 27, 5, sh, 'dblue', hair, { seat: true, mouth: 2 });
    }
    for (const [x, z] of [[6, 24], [16, 31], [16, 24]]) pot(v, x, z, 2, 'nougat', 'green');
    v.box(6, 31, 1, 1, 2, 3, 'dbrown'); P(v, 'flower', 6, 31, 5, 'yellow', { h: 1 });
    // Kronleuchter-Ersatz: Lampen auf der Theke
    v.part('roomlamp', 10, 30, 8, 'gold', { w: 1, d: 1, h: 3, c2: 'white', free: true });

    /* ================= Innen: Tropenhaus (rechter Flügel) ================= */
    // Wasserfall über Felsen in ein kleines Becken
    for (let x = 40; x <= 43; x++) for (let z = 29; z <= 31; z++) { const h = Math.min(11, 3 + Math.round(HS(x, z, 1) * 3) + (x - 40) * 2 + (z - 29) * 2); for (let y = 2; y < 2 + h; y++) v.set(x, y, z, HS(x, y, z) < 0.3 ? 'dgray' : 'lgray'); }
    for (let y = 2; y < 14; y++) if (v.get(40, y, 30)) v.set(40, y, 30, y % 2 ? 'tblue' : 'tclear');
    for (let x = 36; x <= 39; x++) for (let z = 28; z <= 31; z++) { const rim = x === 36 || z === 28 || z === 31; v.set(x, 2, z, rim ? 'dgray' : 'tblue'); }
    v.box(37, 29, 1, 2, 3, 1, 'lgray'); P(v, 'round', 38, 29, 3, 'orange', { h: 1 });
    // Bananenstauden, Farne, Orchideen auf Ästen
    palm(v, 34, 30, 2, 3, 1, { big: 4, c: 'lime', c2: 'green', c3: 'yellow' });
    palm(v, 42, 24, 2, 3, 1, { big: 4 });
    for (const [x, z] of [[33, 24], [35, 26], [33, 27], [43, 27], [36, 24]]) { P(v, 'round', x, z, 2, 'dbrown', { h: 2 }); P(v, 'plant', x, z, 4, (x + z) % 2 ? 'green' : 'dgreen', { h: 2 }); }
    v.box(38, 24, 3, 1, 2, 2, 'dbrown'); v.box(39, 24, 1, 1, 4, 3, 'dbrown');
    for (const [x, c] of [[38, 'purple'], [40, 'pink']]) P(v, 'flower', x, 24, 4, c, { h: 1 }); P(v, 'flower', 39, 24, 7, 'white', { h: 1 });
    // Papagei auf der Stange
    for (let k = 0; k < 3; k++) P(v, 'round', 36, 26, 2 + k * 3, 'dbrown'); v.box(35, 26, 3, 1, 11, 1, 'dbrown');
    v.box(35, 26, 1, 1, 12, 3, 'red'); v.set(35, 15, 26, 'red'); v.set(35, 14, 26, 'yellow'); v.box(37, 26, 1, 1, 12, 2, 'blue'); v.set(37, 14, 26, 'blue');
    // Gärtnerin gießt
    fig(v, 38, 27, 2, 'green', 'dbrown', 'orange', { outfit: 5, acc: 'green', hat: 4 }); P(v, 'round', 40, 27, 2, 'teal', { h: 3 }); P(v, 'cone', 40, 27, 5, 'teal', { h: 1 });
    // Schmetterlinge
    for (const [x, z, y, c] of [[34, 27, 9, 'orange'], [41, 26, 12, 'tblue']]) { P(v, 'round', x, z, 2, 'dgreen', { h: 3 }); P(v, 'round', x, z, 5, 'dgreen', { h: 3 }); P(v, 'flower', x, z, 8, c, { h: 1 }); }

    /* ================= Außen ================= */
    // Teich mit Ufersteinen, roter Bogenbrücke, Seerosen, Enten, Koi
    for (let i = 0; i < 18; i++) for (let j = 0; j < 15; j++) if (!pond(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => pond(i + a, j + b)) && (i * 3 + j) % 3 && !(i >= 7 && i <= 9)) v.set(i, 1, j, (i + j) % 2 ? 'lgray' : 'dgray');
    const hb = (z) => Math.max(1, Math.round(6.4 - Math.pow((z - 7.5) / 6.5, 2) * 5));
    for (let z = 1; z <= 14; z++) { const h = hb(z); if (z <= 3 || z >= 12) v.box(7, z, 3, 1, 1, h - 1, 'dred'); v.box(7, z, 3, 1, h, 2, 'dred'); v.box(7, z, 1, 1, h + 2, 2, 'red'); v.box(9, z, 1, 1, h + 2, 2, 'red'); }
    for (const z of [3, 7, 12]) for (const x of [7, 9]) if (hb(z) > 1) v.box(x, z, 1, 1, 1, hb(z) - 1, 'red');
    for (const z of [1, 14]) for (const x of [7, 9]) P(v, 'round', x, z, hb(z) + 4, 'gold', { h: 1 });
    for (const [x, z, c] of [[3, 5, 'pink'], [12, 10, 'white'], [4, 10, 'pink'], [13, 4, 'white']]) { v.part('round', x, z, 1, 'green', { w: 2, d: 2, h: 1, free: true }); P(v, 'flower', x + 0.5, z + 0.5, 2, c, { h: 1 }); }
    for (const [x, z, c] of [[11, 7, 'white'], [5, 8, 'yellow']]) { v.box(x, z, 1, 2, 1, 1, c); v.box(x, z, 1, 1, 2, 2, c); v.set(x, 3, z, c === 'white' ? 'orange' : 'orange'); }
    for (const [x, z] of [[4, 3], [12, 12]]) { v.box(x, z, 2, 1, 0, 1, 'orange'); v.set(x + 1, 0, z, 'white'); }
    fig(v, 7.5, 6, hb(6) + 2, 'purple', 'dblue', 'yellow', { mouth: 2 }); fig(v, 8, 9, hb(9) + 2, 'orange', 'blue', 'dbrown', { mouth: 2 });
    // Springbrunnen auf dem Platz
    { const c0 = 25, c1 = 10;
      v.cyl(c0, c1, 3.8, 1, 2, 'lgray', 1.1); v.cyl(c0, c1, 3.9, 3, 1, 'white', 1.2); v.cyl(c0, c1, 2.75, 1, 1, 'azure', 0, (i, k, j) => ((i * 3 + j) % 5 ? 'azure' : 'sky'));
      for (let k = 0; k < 3; k++) P(v, 'round', c0 - 0.5, c1 - 0.5, 2 + k * 3, 'white');
      v.part('round', c0 - 2, c1 - 2, 11, 'white', { w: 4, d: 4, h: 1, free: true }); v.part('round', c0 - 1.5, c1 - 1.5, 12, 'tblue', { w: 3, d: 3, h: 1, free: true });
      P(v, 'round', c0 - 0.5, c1 - 0.5, 13, 'white'); v.part('round', c0 - 1, c1 - 1, 16, 'white', { w: 2, d: 2, h: 1, free: true });
      for (let k = 0; k < 2; k++) P(v, 'round', c0 - 0.5, c1 - 0.5, 17 + k * 3, 'tblue'); v.part('dome', c0 - 0.5, c1 - 0.5, 23, 'tclear', { w: 1, d: 1, h: 1, free: true });
      for (let a = 0; a < 4; a++) { const x = Math.round(c0 - 0.5 + Math.cos(a * Math.PI / 2 + 0.78) * 1.9), z = Math.round(c1 - 0.5 + Math.sin(a * Math.PI / 2 + 0.78) * 1.9); P(v, 'round', x, z, 2, 'tblue', { h: 2 }); } }
    // Musikpavillon (rechts vorn) mit Kupferdach und Kapelle
    { const px = 40, pz = 8;
      v.cyl(px, pz, 5.4, 1, 2, 'white', 0, (i, k, j) => (k === 1 && Math.hypot(i + 0.5 - px, j + 0.5 - pz) > 4.4 ? 'lgray' : 'white'));
      v.box(38, 2, 4, 1, 1, 1, 'lgray');
      for (let a = 0; a < 6; a++) { const x = Math.floor(px - 0.5 + Math.cos(a * Math.PI / 3 + 0.52) * 4.1), z = Math.floor(pz - 0.5 + Math.sin(a * Math.PI / 3 + 0.52) * 4.1); for (let k = 0; k < 4; k++) P(v, 'round', x, z, 3 + k * 3, k === 3 ? 'gold' : 'white'); }
      v.cyl(px, pz, 5.4, 15, 1, 'white', 2.3); v.cyl(px, pz, 5.4, 16, 1, 'teal');
      let y = 17; for (const r of [5.0, 4.3, 3.6, 2.9, 2.2, 1.5]) { v.cyl(px, pz, r, y, 2, y % 4 === 1 ? 'teal' : 'sgreen'); y += 2; }
      P(v, 'cone', px - 0.5, pz - 0.5, y, 'gold', { h: 3 }); P(v, 'bar', px - 0.5, pz - 0.5, y + 3, 'gold', { h: 3 });
      fig(v, 39, 7, 3, 'black', 'black', 'lgray', { outfit: 1, acc: 'red', mouth: 0 }); P(v, 'round', 39, 5, 3, 'black', { h: 3 }); v.box(39, 5, 1, 1, 6, 1, 'white');
      fig(v, 36.5, 9, 3, 'red', 'black', 'black', { outfit: 1, acc: 'gold', hat: 1, r: 3 }); P(v, 'round', 37, 11, 3, 'gold', { h: 3 }); P(v, 'cone', 37, 11, 6, 'gold', { h: 2 });
      fig(v, 42, 9, 3, 'red', 'black', 'brown', { outfit: 1, acc: 'gold', hat: 1, r: 1 }); v.part('round', 42, 11, 3, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('round', 42, 11, 6, 'red', { w: 2, d: 2, h: 1, free: true }); }
    // Blumenbeete vor dem Glashaus (Rand, Erde, Blumenreihen, Kugelbüsche)
    const COLS = ['red', 'yellow', 'pink', 'white', 'purple', 'orange'];
    for (const [x0, x1] of [[1, 17], [32, 48]]) {
      for (let x = x0; x <= x1; x++) for (let z = 15; z <= 19; z++) { const rim = x === x0 || x === x1 || z === 15 || z === 19; v.set(x, 1, z, rim ? 'lgray' : 'dbrown'); }
      for (let x = x0 + 1; x < x1; x++) for (let z = 16; z <= 18; z++) { if ((x - x0) % 5 === 3 && z === 17) v.part('bush', x - 0.5, z - 0.5, 2, 'dgreen', { w: 2, d: 2, h: 2 }); else if (!((x - x0) % 5 >= 2 && (x - x0) % 5 <= 4 && z >= 16 && z <= 18 && (x - x0) % 5 !== 3 && z === 17)) v.part('flower', x, z, 2, COLS[(z - 16 + Math.floor((x - x0) / 5)) % 6], { w: 1, d: 1, h: 1 }); }
    }
    // Bänke mit Besuchern, Laternen
    bench(v, 18, 16); fig(v, 18.5, 16, 4, 'dgray', 'black', 'white', { seat: true, mouth: 0 }); for (const [x, z] of [[18, 14], [20, 13]]) { v.box(x, z, 1, 1, 1, 1, 'lgray'); v.set(x, 2, z, 'dgray'); }
    bench(v, 28, 16); fig(v, 28.5, 16, 4, 'dpink', 'dblue', 'orange', { seat: true, mouth: 2 }); fig(v, 30, 16, 4, 'blue', 'dblue', 'dbrown', { seat: true, mouth: 0 });
    for (const [x, z] of [[22, 3], [27, 3], [20, 14], [29, 14], [2, 22], [47, 22]]) v.part('lamp', x, z, 1, 'black', { w: 1, d: 1, h: 12, free: true });
    // Zierzaun vorne mit Torpfeilern, Bäume zwischen den Anlagen
    for (let x = 1; x < W - 1; x += 2) if (x + 1 < 21 || x > 28) v.part('fence', x, 0, 1, 'black', { w: 2, d: 1, h: 3 });
    for (const x of [21, 28]) { v.box(x, 0, 1, 1, 1, 6, 'white'); P(v, 'round', x, 0, 7, 'white', { h: 1 }); P(v, 'cone', x, 0, 8, 'gold', { h: 2 }); }
    tree(v, 17, 3, 1, { trunk: 3, r: 1.8, leaf: 'green', leaf2: 'dgreen' }); tree(v, 32, 2, 1, { trunk: 3, r: 1.6, leaf: 'pink', leaf2: 'dpink', wood: 'dbrown' });
    tree(v, 47, 13, 1, { trunk: 2, r: 1.5, leaf: 'lime', leaf2: 'green' });
    // Hecken an den Seiten
    for (let z = 23; z <= 33; z++) for (const x of [0, 1, 48, 49]) { v.box(x, z, 1, 1, 1, 5, 'dgreen'); if ((z + x) % 3 === 0) v.set(x, 6, z, 'green'); }
    // Gärtnerschuppen (hinten links) mit offener Tür, Werkzeug, Schubkarre, Kompost
    { const sx = 2, sz = 33, sw = 8, sd = 6;
      for (let y = 1; y <= 11; y++) for (let x = sx; x < sx + sw; x++) for (let z = sz; z < sz + sd; z++) {
        if (x > sx && x < sx + sw - 1 && z > sz && z < sz + sd - 1) continue;
        if (x === sx + sw - 1 && z >= sz + 2 && z <= sz + 3 && y <= 7) continue; // Tür offen (rechts)
        if (z === sz + sd - 1 && (x === sx + 2 || x === sx + 3) && y >= 4 && y <= 6) { v.set(x, y, z, 'tclear'); continue; }
        v.set(x, y, z, (x + z) % 2 ? 'brown' : 'dbrown');
      }
      v.box(sx, sz, sw, sd, 12, 1, 'dbrown');
      v.gable(sx, sz, sw, sd, 13, 'dred', 'x', 'brown', 'red');
      ground(v, sw - 2, sd - 2, () => 'dtan', sx + 1, sz + 1, 1);
      v.box(sx + 1, sz + 1, 1, 4, 2, 5, 'dbrown'); for (const z of [sz + 1, sz + 3]) { P(v, 'round', sx + 1, z, 7, 'nougat', { h: 2 }); P(v, 'plant', sx + 1, z, 9, 'green', { h: 1 }); }
      P(v, 'round', sx + 4, sz + 2, 2, 'nougat', { h: 2 }); P(v, 'round', sx + 4, sz + 2, 4, 'nougat', { h: 2 }); P(v, 'round', sx + 4, sz + 2, 6, 'nougat', { h: 1 });
      v.part('ladder', sx + 5, sz + 4, 2, 'brown', { w: 1, d: 1, h: 7, free: true });
      fig(v, sx + 3, sz + 3, 2, 'green', 'dbrown', 'lgray', { outfit: 5, acc: 'dgreen', hat: 1, r: 3 });
      // Schubkarre vor der Tür
      v.box(13, 35, 1, 2, 1, 2, 'black'); v.box(11, 35, 5, 2, 3, 1, 'red'); v.box(11, 35, 3, 2, 4, 1, 'red'); v.box(11, 35, 3, 2, 5, 1, 'dbrown');
      wheel(v, 9, 35, 1, 'lgray', { r: 1 });
      // Kompost und Gießkanne
      for (let x = 2; x <= 4; x++) for (let z = 39; z <= 39; z++) v.set(x, 1, z, 'dbrown');
      P(v, 'round', 12, 38, 1, 'teal', { h: 3 }); P(v, 'cone', 12, 38, 4, 'teal', { h: 1 }); }
    // Apfelbaum, Bienenstöcke, Gemüsebeet mit Kürbissen (hinten rechts)
    tree(v, 45, 36, 1, { trunk: 3, r: 2.1, fruit: 'red' });
    for (const x of [40, 42]) { v.box(x, 37, 2, 2, 1, 1, 'dbrown'); for (let k = 0; k < 3; k++) v.box(x, 37, 2, 2, 2 + k * 2, 2, k % 2 ? 'orange' : 'yellow'); v.box(x, 37, 2, 2, 8, 1, 'white'); }
    for (let x = 33; x <= 38; x++) for (let z = 34; z <= 38; z++) { const rim = x === 33 || x === 38 || z === 34 || z === 38; v.set(x, 1, z, rim ? 'brown' : 'dbrown'); }
    for (const [x, z] of [[34, 35], [36, 37], [37, 35]]) { v.part('round', x, z, 2, 'orange', { w: 1, d: 1, h: 2, free: true }); P(v, 'round', x, z, 4, 'dgreen', { h: 1 }); }
    for (const [x, z] of [[35, 36], [34, 37], [36, 35]]) P(v, 'plant', x, z, 2, 'lime', { h: 2 });
    fig(v, 42, 34, 1, 'yellow', 'dblue', 'black', { hat: 6, outfit: 0, mouth: 2 }); // Imker
    return fin(v, (x, y, z, c) => (y === 0 && !((x >= 23 && x <= 26 && z < 19))) || (y === 0) || (y === 3 && c === 'white') || (y === GY + 1) || (c === 'tblue' && y === 2) || (y === 1 && c === 'lgray') || c === 'teal' || c === 'sgreen');
  },
};
