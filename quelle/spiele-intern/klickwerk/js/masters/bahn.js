// Master-Set der Serie 'bahn': Hauptbahnhof mit gewölbter Glashalle, Bahnsteigen, Zügen, Uhrturm und Stellwerk
import { V, wheel, fig, discX } from '../kit.js';

/* ================= Hilfen ================= */
const HS = (i, j, s = 0) => { const x = Math.sin(i * 12.9898 + j * 78.233 + s * 37.719) * 43758.5453; return x - Math.floor(x); };
function vn(x, z, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const a = HS(xi, zi, s), b = HS(xi + 1, zi, s), c = HS(xi, zi + 1, s), d = HS(xi + 1, zi + 1, s);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function patch(v, x, z, w, d, y, c1, c2, c3, s = 1, sc = 3.2) {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const n = vn((x + i) / sc, (z + j) / sc, s); v.set(x + i, y, z + j, n < 0.28 ? c2 : n > 0.74 ? c3 : c1); }
  return v;
}
/** Abschluss: oberste, getragene Flächen glatt (Fliesen) – außer dort, wo etwas daraufsteht (dann Noppen) */
function fin(v, pred) {
  const occ = (x, y, z) => v.parts.some((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return y >= Math.floor(p.y) && y < p.y + Math.max(1, p.h) && x + 1 > p.x + 0.01 && x < p.x + fw - 0.01 && z + 1 > p.z + 0.01 && z < p.z + fd - 0.01; });
  const tops = new Set();
  for (const p of v.parts) { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; for (let x = Math.floor(p.x + 0.05); x < Math.ceil(p.x + fw - 0.05); x++) for (let z = Math.floor(p.z + 0.05); z < Math.ceil(p.z + fd - 0.05); z++) tops.add(v.k(x, Math.round(p.y) - 1, z)); }
  const dec = (k) => { const z = (k % 2048) - 1024, r = (k - (k % 2048)) / 2048, y = (r % 2048) - 1024, x = (r - (r % 2048)) / 2048 - 1024; return [x, y, z]; };
  for (const [k, c] of v.cells) {
    const [x, y, z] = dec(k);
    if (v.get(x, y + 1, z) || tops.has(k) || occ(x, y + 1, z)) continue;
    if (y > 0 && !v.get(x, y - 1, z)) continue;
    if (y > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => v.get(x + a, y, z + b) && !v.get(x + a, y - 1, z + b))) continue;
    if (pred && !pred(x, y, z, c)) continue;
    v.tile.add(k);
  }
  return v;
}
const topY = (v, x, z) => { for (let y = 140; y >= 0; y--) if (v.cells.has(v.k(x, y, z))) return y + 1; return 0; };
/** Figur (klassisch). o: seat, hat, outfit, acc, mouth, r */
function F(v, x, z, y, shirt, legs, hair, o = {}) { return fig(v, x, z, y, shirt, legs, hair || 'none', { ...o, r: o.r ?? 2 }); }
/** Gleis entlang x: Schotter (y0), Schwellen (y1), Schienen (y2) bei z0+2 und z0+5. Räder stehen auf y3. */
function trackX(v, z0, x0, x1) {
  for (let x = x0; x <= x1; x++) for (let j = 0; j < 8; j++) v.set(x, 0, z0 + j, 'dgray');
  for (let x = x0; x <= x1; x += 2) v.box(x, z0, 1, 8, 1, 1, 'dbrown');
  v.box(x0, z0 + 2, x1 - x0 + 1, 1, 2, 1, 'silver'); v.box(x0, z0 + 5, x1 - x0 + 1, 1, 2, 1, 'silver');
}
/** Radsatz quer zum Gleis (Gleis entlang x, z0 = Gleiskante): Räder auf den Schienen, Achsträger, Drehgestell-Block; Rückgabe Bodenhöhe */
function wset(v, X, z0, s = 0, hub = 'dgray', spoke = false, y = 3) {
  const d = [2, 2, 3, 3, 4][s], xx = X - (d - 2) / 2;
  wheel(v, X, z0 + 2.05, y, hub, { s, spoke, r: 1 }); wheel(v, X, z0 + 4.95, y, hub, { s, spoke, r: 1 });
  for (const yy of [y + 1, y + 2]) v.part('plate', xx, z0 + 3, yy, 'black', { w: Math.floor(d), d: 2, h: 1, free: true });
  return y + 5;
}
/** Wagenkasten-Grundgerüst: Drehgestelle an beiden Enden, Boden auf y8 */
function bogies(v, x0, L, z0, hub = 'dgray') {
  for (const X of [x0 + 1, x0 + 4, x0 + L - 6, x0 + L - 3]) wset(v, X, z0, 0, hub);
  for (const X of [x0 + 1, x0 + L - 6]) v.box(X, z0 + 3, 5, 2, 6, 2, 'black');
  v.box(x0, z0 + 1, L, 6, 8, 1, 'dgray');
}
/** Hochgeschwindigkeitszug (Triebkopf mit Nase nach links + Mittelwagen) */
function iceTrain(v, x0, z0) {
  const L = 18;
  // Triebkopf
  bogies(v, x0, L, z0, 'silver');
  for (let u = 0; u < L; u++) for (let j = 1; j <= 6; j++) {
    const top = u === 0 ? 11 : u === 1 ? 13 : u === 2 ? 15 : u === 3 ? 18 : 20;
    if (u === 0 && (j === 1 || j === 6)) continue;
    for (let y = 9; y <= top; y++) {
      const side = j === 1 || j === 6, x = x0 + u;
      let c = 'white';
      if (y === 11 && u >= 1) c = 'red';
      if (u >= 1 && u <= 3 && y >= top - 1) c = 'tclear';
      if (u === 0 && y === 10 && (j === 2 || j === 5)) c = 'tyellow';
      if (side && u >= 7 && y >= 14 && y <= 16 && u % 4 !== 2) c = 'black';
      if (side && u >= 4 && u <= 5 && y >= 14 && y <= 17) c = 'tclear';
      if (!side && u >= 4 && u <= 6 && y >= 9 && y <= 19 && j >= 2 && j <= 5) continue; // Führerstand hohl
      v.set(x, y, z0 + j, c);
    }
  }
  v.box(x0 + 5, z0 + 3, 1, 2, 9, 2, 'dgray');
  F(v, x0 + 5, z0 + 3, 11, 'white', 'dblue', 'dbrown', { seat: true, outfit: 1, acc: 'red', hat: 1, mouth: 0, r: 1 });
  v.box(x0 + 4, z0 + 1, L - 4, 6, 21, 1, 'white');
  v.box(x0 + 9, z0 + 3, 6, 2, 22, 1, 'lgray'); // Stromabnehmer-Sockel
  v.part('bar', x0 + 11, z0 + 3, 23, 'dgray', { h: 6, free: true });
  // Mittelwagen
  const x1 = x0 + L + 1;
  bogies(v, x1, L, z0, 'silver');
  for (let u = 0; u < L; u++) for (let j = 1; j <= 6; j++) for (let y = 9; y <= 20; y++) {
    const side = j === 1 || j === 6, end = u === 0 || u === L - 1;
    if (!side && !end) continue;
    let c = 'white';
    if (y === 11) c = 'red';
    if (side && y >= 13 && y <= 17 && u >= 2 && u <= L - 3) c = u % 4 === 1 ? 'white' : 'tclear';
    if (side && (u === 1 || u === L - 2) && y >= 9 && y <= 18) c = y === 11 ? 'red' : 'lgray';
    v.set(x1 + u, y, z0 + j, c);
  }
  v.box(x1 + 1, z0 + 2, L - 2, 4, 9, 1, 'dblue');
  v.box(x1, z0 + 1, L, 6, 21, 1, 'white');
  for (const [u, c, h] of [[4, 'red', 'dbrown'], [9, 'blue', 'yellow'], [13, 'green', 'black']]) { v.box(x1 + u, z0 + 3, 2, 1, 10, 2, 'dblue'); F(v, x1 + u, z0 + 4, 10, c, 'dblue', h, { seat: true, mouth: u % 2 ? 2 : 0, r: 0 }); }
}
/** Dampflok (Rauchkammer links) mit Tender und grünem Personenwagen */
function steamTrain(v, x0, z0) {
  // Lok: Vorlaufrad, 3 große rote Treibräder, Nachlaufrad
  wset(v, x0 + 1, z0, 0, 'dgray'); for (const X of [x0 + 4.5, x0 + 7.5, x0 + 10.5]) wset(v, X, z0, 2, 'red', true); wset(v, x0 + 13.5, z0, 0, 'dgray');
  v.box(x0, z0 + 3, 16, 2, 6, 4, 'black');
  v.box(x0, z0 + 1, 16, 6, 10, 1, 'black'); v.box(x0, z0 + 3, 1, 2, 7, 3, 'red');
  // Kessel (liegender Zylinder) mit roten Bändern, Rauchkammer vorn
  const cz = z0 + 4, cy = 11 * 0.4 + 2.3;
  for (let x = x0 + 1; x <= x0 + 11; x++) discX(v, x, 1, cy, cz, 2.5, 'black', () => (x <= x0 + 2 ? 'dgray' : (x - x0) % 4 === 0 ? 'red' : 'black'));
  v.set(x0 + 1, 19, z0 + 3, 'tyellow'); v.set(x0 + 1, 19, z0 + 4, 'tyellow');
  const top = (x) => { for (let y = 30; y > 0; y--) if (v.get(x, y, z0 + 3)) return y + 1; return 0; };
  v.part('round', x0 + 3, z0 + 3, top(x0 + 3), 'black', { w: 2, d: 2, h: 3, free: true }); v.part('round', x0 + 3, z0 + 3, top(x0 + 3) + 3, 'dred', { w: 2, d: 2, h: 1, free: true });
  v.part('round', x0 + 7, z0 + 3, top(x0 + 7), 'black', { w: 2, d: 2, h: 2, free: true }); v.part('dome', x0 + 7, z0 + 3, top(x0 + 7) + 2, 'gold', { w: 2, d: 2, h: 1, free: true });
  // Führerhaus mit Lokführer und Heizer, Feuerbüchse glüht
  for (let x = x0 + 12; x <= x0 + 15; x++) for (let j = 1; j <= 6; j++) for (let y = 11; y <= 20; y++) {
    const wall = j === 1 || j === 6 || x === x0 + 12;
    if (!wall) continue;
    let c = 'black';
    if ((j === 1 || j === 6) && y >= 15 && y <= 18 && x >= x0 + 13) c = 'tclear';
    if (x === x0 + 12 && y >= 12 && y <= 13 && j >= 3 && j <= 4) c = j === 3 ? 'torange' : 'tyellow';
    if (y === 14 && (j === 1 || j === 6)) c = 'red';
    v.set(x, y, z0 + j, c);
  }
  v.box(x0 + 12, z0 + 1, 4, 6, 21, 1, 'black'); v.box(x0 + 12, z0 + 2, 4, 4, 22, 1, 'dred');
  F(v, x0 + 13, z0 + 2, 11, 'dblue', 'dblue', 'dblue', { hat: 1, outfit: 1, acc: 'black', mouth: 1, r: 1 });
  F(v, x0 + 14, z0 + 4, 11, 'white', 'dgray', 'black', { outfit: 5, acc: 'dgray', mouth: 2, r: 1 });
  // Tender mit Kohle
  const t0 = x0 + 17;
  for (const X of [t0 + 1, t0 + 4]) wset(v, X, z0, 0, 'dgray');
  v.box(t0, z0 + 3, 7, 2, 6, 2, 'black'); v.box(t0, z0 + 1, 7, 6, 8, 1, 'black');
  v.walls(t0, z0 + 1, 7, 6, 9, 7, 'black', (i, j, k) => (k === 3 ? 'red' : 'black'));
  for (let i = 1; i < 6; i++) for (let j = 1; j < 5; j++) v.box(t0 + i, z0 + 1 + j, 1, 1, 9, 6 + ((i * 3 + j) % 3), (i + j) % 3 ? 'black' : 'dgray');
  // grüner Personenwagen mit Fahrgästen
  const p0 = t0 + 8, L = 18;
  bogies(v, p0, L, z0);
  for (let u = 0; u < L; u++) for (let j = 1; j <= 6; j++) for (let y = 9; y <= 19; y++) {
    const side = j === 1 || j === 6, end = u === 0 || u === L - 1;
    if (!side && !end) continue;
    let c = 'dgreen';
    if (side && y >= 13 && y <= 17 && u >= 2 && u <= L - 3) c = u % 3 === 1 ? 'dgreen' : 'tclear';
    if (y === 9 || y === 19) c = 'black';
    if (y === 12 && side) c = 'yellow';
    v.set(p0 + u, y, z0 + j, c);
  }
  v.box(p0, z0 + 1, L, 6, 20, 1, 'dgray'); v.box(p0 + 2, z0 + 2, L - 4, 4, 21, 1, 'lgray');
  for (const u of [3, 8, 13]) { v.box(p0 + u, z0 + 2, 1, 4, 9, 2, 'brown'); v.box(p0 + u + 3, z0 + 2, 1, 4, 9, 2, 'brown'); }
  F(v, p0 + 3, z0 + 2, 11, 'red', 'dblue', 'yellow', { seat: true, mouth: 2, r: 3 }); F(v, p0 + 6, z0 + 4, 11, 'purple', 'black', 'white', { seat: true, mouth: 0, r: 1, bottom: 1 });
  F(v, p0 + 8, z0 + 4, 11, 'orange', 'dblue', 'dbrown', { seat: true, mouth: 1, r: 3 }); F(v, p0 + 16, z0 + 2, 11, 'lime', 'dgray', 'black', { seat: true, mouth: 2, r: 1 });
}

/* ================= Master-Set ================= */
export const MASTER = { id: 'bahn-meister', n: 'Hauptbahnhof Klickstadt', o: 'Master-Set · Bahnhof mit Glashalle',
  f: 'Die großen Bahnhofshallen aus Glas und Eisen wurden vor über 100 Jahren gebaut – so konnte der Dampf der Lokomotiven nach oben abziehen und trotzdem viel Tageslicht hereinfallen.',
  master: true, b() {
    const v = V(), W = 64, D = 60;
    /* ---------- Boden: Vorplatz, Bahnsteige, Gleise, Abstellgleis ---------- */
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) v.set(x, 0, z, z <= 11 ? (z % 4 === 1 && x % 8 < 6 ? 'white' : 'lgray') : z <= 23 ? 'lgray' : z >= 59 ? 'green' : 'dgray');
    for (const [x, z] of [[2, 2], [3, 2], [2, 3], [60, 2], [61, 3], [60, 3]]) v.set(x, 0, z, 'green');
    trackX(v, 29, 0, W - 1); trackX(v, 42, 0, W - 1); trackX(v, 51, 26, W - 1);
    // Bahnsteige (1 Stein hoch): Hausbahnsteig z 24–28, Mittelbahnsteig z 37–41; weiße Kante, gelbe Sicherheitslinie
    for (const [z0, z1] of [[24, 28], [37, 41]]) { for (let x = 0; x < W; x++) for (let z = z0; z <= z1; z++) for (let y = 1; y <= 3; y++) v.set(x, y, z, 'lgray');
      for (const z of z0 === 37 ? [z0, z1] : [z1]) for (let x = 0; x < W; x += 8) v.part('tile', x, z, 4, 'white', { w: 8, d: 1, h: 1, free: true }); }
    for (let x = 0; x < W; x++) v.set(x, 1, 50, 'lgray');

    /* ---------- Empfangsgebäude (x 12–51): Café, Empfangshalle, Wartesaal; Rückseite zum Bahnsteig offen ---------- */
    const G = 4; // Fußbodenhöhe innen = Bahnsteighöhe
    for (let x = 12; x <= 51; x++) for (let z = 12; z <= 23; z++) for (let y = 1; y < G; y++) v.set(x, y, z, 'lgray');
    for (let x = 13; x <= 50; x++) for (let z = 13; z <= 23; z++) v.set(x, G - 1, z, x <= 22 ? 'tan' : x <= 39 ? (x === 24 || x === 39 || z === 13 ? 'lgray' : 'white') : 'brown');
    // Treppe zum Eingang
    for (let x = 24; x <= 39; x++) { v.box(x, 11, 1, 1, 1, 2, 'lgray'); v.box(x, 10, 1, 1, 1, 1, 'lgray'); }
    const BR = (x, y) => (y <= 3 ? 'dgray' : (y === 12 || y === 18) ? 'tan' : 'dred');
    // Flügel (Höhe bis y 20) und Mittelbau (bis y 27)
    for (let x = 12; x <= 51; x++) {
      const mid = x >= 23 && x <= 40, H = mid ? 27 : 20;
      for (let y = 1; y <= H; y++) v.set(x, y, 12, y === H ? 'tan' : BR(x, y));
    }
    for (let y = 1; y <= 27; y++) for (let z = 13; z <= 23; z++) {
      if (y <= 20) { v.set(12, y, z, y === 20 ? 'tan' : BR(12, y)); v.set(51, y, z, y === 20 ? 'tan' : BR(51, y)); }
      for (const x of [23, 40]) if (!(z >= 17 && z <= 19 && y >= G && y <= G + 8)) v.set(x, y, z, y === 27 ? 'tan' : y > 20 ? BR(x, y) : 'white');
    }
    // Rückseite: Säulen und Sturz
    for (const x of [12, 17, 23, 28, 35, 40, 46, 51]) for (let y = G; y <= 20; y++) v.set(x, y, 23, 'tan');
    for (let x = 12; x <= 51; x++) v.set(x, 20, 23, 'tan');
    for (const x of [23, 28, 35, 40]) for (let y = 21; y <= 27; y++) v.set(x, y, 23, 'tan');
    // Fenster mit Rundbögen in den Flügeln
    for (const x of [13, 17, 21, 41, 45, 49]) { v.part('window', x, 12, G + 1, 'white', { w: 2, d: 1, h: 7, c2: 'tclear' }); v.part('arch', x - 1, 12, G + 8, 'tan', { w: 4, d: 1, h: 3 }); }
    // Mittelbau: drei Portale, großes Rundbogenfenster, Schild
    for (const x of [26, 30, 35]) v.part('door', x, 12, G, 'dgreen', { w: 2, d: 1, h: 8, c2: 'tan' });
    for (let x = 25; x <= 38; x++) for (let y = 14; y <= 25; y++) {
      const dx = (x + 0.5 - 32) / 7, dy = Math.max(0, (y - 19) / 6.5);
      if (dx * dx + dy * dy <= 1) v.set(x, y, 12, x === 25 || x === 38 || (x === 31 || x === 32) || y === 19 || (dx * dx + dy * dy > 0.78) ? 'dgray' : 'tclear');
    }
    for (let x = 26; x <= 37; x++) { v.set(x, G + 9, 12, 'dblue'); v.set(x, G + 10, 12, x % 2 ? 'white' : 'dblue'); }
    // Dächer: Flügel flach mit Balustrade, Mittelbau mit Glasdach
    for (const [x0, x1] of [[12, 22], [41, 51]]) { v.box(x0, 12, x1 - x0 + 1, 12, 21, 1, 'dgray'); for (let x = x0; x <= x1; x++) for (let z = 12; z <= 23; z++) if ((z === 12 || x === x0 || x === x1) && (x + z) % 2 === 0) v.box(x, z, 1, 1, 22, 2, 'white'); }
    v.box(23, 12, 18, 12, 28, 1, 'tan');
    v.sub('Glasdach', () => v.gable(24, 12, 16, 12, 29, 'tclear', 'x', 'tan', 'dgray'));
    // Uhrturm (vorn links)
    {
      const TX = 12, TZ = 6, TH = 60;
      for (let y = 1; y <= TH; y++) for (let x = TX; x <= TX + 5; x++) for (let z = TZ; z <= TZ + 5; z++) {
        if (!(x === TX || x === TX + 5 || z === TZ || z === TZ + 5)) continue;
        const corner = (x === TX || x === TX + 5) && (z === TZ || z === TZ + 5);
        let c = y <= 2 ? 'dgray' : corner || y % 12 === 0 ? 'tan' : 'dred';
        if (y >= 20 && y <= 40 && (y % 12) >= 3 && (y % 12) <= 8 && !corner && ((z === TZ && x >= TX + 2 && x <= TX + 3) || (x === TX && z >= TZ + 2 && z <= TZ + 3))) c = 'black';
        v.set(x, y, z, c);
      }
      for (let y = 2; y <= 8; y++) for (const x of [TX + 2, TX + 3]) v.set(x, y, TZ, null);
      v.part('door', TX + 2, TZ, 1, 'dgreen', { w: 2, d: 1, h: 7, c2: 'tan' }); v.set(TX + 2, 8, TZ, 'tan'); v.set(TX + 3, 8, TZ, 'tan');
      const clock = (set) => { for (let i = 0; i < 6; i++) for (let k = 46; k <= 53; k++) { const dx = i - 2.5, dy = (k - 49.5) * 0.62; const d2 = dx * dx + dy * dy; if (d2 <= 6.8) set(i, k, d2 > 4.2 ? 'gold' : (i === 2 && k >= 49 && k <= 52) || (k === 49 && i === 3) ? 'black' : 'white'); } };
      clock((i, k, c) => v.set(TX + i, k, TZ, c)); clock((i, k, c) => v.set(TX, k, TZ + i, c)); clock((i, k, c) => v.set(TX + 5, k, TZ + i, c));
      v.box(TX - 1, TZ - 1, 8, 8, TH + 1, 1, 'tan');
      const yc = v.sub('Turmhelm', () => v.hip(TX - 1, TZ - 1, 8, 8, TH + 2, 'dgreen'));
      for (let x = TX + 2; x <= TX + 3; x++) for (let z = TZ + 2; z <= TZ + 3; z++) v.tile.delete(v.k(x, yc - 1, z));
      v.part('round', TX + 2.5, TZ + 2.5, yc, 'gold', { w: 1, d: 1, h: 2, free: true }); v.part('bar', TX + 2.5, TZ + 2.5, yc + 2, 'gold', { h: 8, free: true });
    }
    // --- Empfangshalle: Fahrkartenschalter, Anzeigetafel, Automat, Bänke, Kiosk ---
    v.box(25, 14, 2, 7, G, 4, 'dbrown'); v.box(25, 14, 2, 7, G + 4, 1, 'tan');
    for (let z = 14; z <= 20; z++) for (let y = G + 5; y <= G + 9; y++) v.set(25, y, z, z % 3 === 2 ? 'dbrown' : 'tclear');
    for (let z = 14; z <= 20; z++) v.set(25, G + 10, z, 'dbrown'); for (let z = 14; z <= 20; z++) v.set(26, G + 10, z, 'red');
    F(v, 24, 15, G, 'dblue', 'dblue', 'dbrown', { outfit: 1, acc: 'red', mouth: 0, r: 3 }); F(v, 24, 18, G, 'dblue', 'dblue', 'yellow', { outfit: 1, acc: 'red', bottom: 1, mouth: 2, r: 3 });
    F(v, 27, 15, G, 'green', 'dgray', 'black', { mouth: 1, r: 1 });
    v.part('crate', 28, 17, G, 'brown', { w: 1, d: 1, h: 2, free: true });
    for (const x of [29, 34]) v.box(x, 21, 1, 1, G, 12, 'dgray');
    for (let x = 28; x <= 35; x++) for (let y = G + 12; y <= G + 18; y++) v.set(x, y, 21, y === G + 12 || y === G + 18 || x === 28 || x === 35 ? 'dgray' : (y % 2 === 1 && (x * 5 + y) % 4) ? (x <= 30 ? 'tyellow' : 'white') : 'black');
    for (let x = 31; x <= 32; x++) for (let y = G + 19; y <= G + 21; y++) v.set(x, y, 21, y === G + 20 && x === 31 ? 'black' : 'white');
    v.box(38, 14, 2, 1, G, 8, 'red'); v.set(38, G + 5, 14, 'tblue'); v.set(39, G + 5, 14, 'tblue'); v.set(38, G + 3, 14, 'black');
    for (const z of [17, 19]) { v.box(31, z, 4, 1, G, 2, 'dbrown'); }
    F(v, 31, 17, G + 2, 'orange', 'dblue', 'dbrown', { seat: true, mouth: 0, r: 0 }); F(v, 33, 19, G + 2, 'white', 'blue', 'black', { seat: true, mouth: 2, r: 0, bottom: 1 });
    v.part('crate', 35, 19, G, 'tan', { w: 1, d: 1, h: 2, free: true });
    v.box(36, 18, 3, 2, G, 5, 'dgreen'); v.box(36, 18, 3, 2, G + 5, 1, 'white'); for (let x = 36; x <= 38; x++) v.set(x, G + 3, 18, ['red', 'yellow', 'blue'][x - 36]);
    v.part('lamp', 37, 22, G, 'black', { h: 14, free: true });
    // Taube auf der Anzeigetafel
    v.box(33, 21, 1, 1, G + 19, 1, 'lgray'); v.set(33, G + 20, 21, 'white');
    // --- Café: Theke mit Kuchenvitrine, Kaffeemaschine, Tische mit Gästen ---
    v.box(19, 14, 2, 6, G, 4, 'dbrown'); v.box(19, 14, 2, 6, G + 4, 1, 'white');
    for (let z = 15; z <= 17; z++) for (let y = G + 5; y <= G + 7; y++) v.set(19, y, z, y === G + 5 ? ['pink', 'nougat', 'yellow'][z - 15] : 'tclear');
    v.box(20, 18, 1, 1, G + 5, 3, 'silver'); v.set(20, G + 6, 18, 'black');
    F(v, 21, 15, G, 'white', 'black', 'dbrown', { outfit: 3, acc: 'brown', mouth: 1, r: 1 });
    for (const [tx, tz] of [[15, 15], [15, 20]]) { v.part('round', tx, tz, G, 'dgray', { w: 1, d: 1, h: 3, free: true }); v.part('round', tx - 0.5, tz - 0.5, G + 3, 'white', { w: 2, d: 2, h: 1, free: true }); v.part('round', tx, tz, G + 4, 'brown', { w: 1, d: 1, h: 1, free: true }); }
    v.box(13, 15, 1, 2, G, 2, 'red'); F(v, 13, 15, G + 2, 'pink', 'dblue', 'orange', { seat: true, mouth: 2, r: 3 });
    v.box(17, 20, 1, 2, G, 2, 'red'); F(v, 17, 20, G + 2, 'blue', 'dgray', 'white', { seat: true, mouth: 0, r: 1 });
    v.part('round', 22, 22, G, 'nougat', { w: 1, d: 1, h: 3, free: true }); v.part('plant', 22, 22, G + 3, 'green', { w: 1, d: 1, h: 2, free: true });
    v.part('roomlamp', 13, 22, G, 'dbrown', { w: 1, d: 1, h: 8, c2: 'lyellow' });
    // --- Wartesaal: Bänke mit Reisenden, Ofen, Uhr, Bahnhofsmodell (Cameo), Koffer ---
    for (const z of [16, 20]) { v.box(42, z, 6, 1, G, 2, 'brown'); v.box(42, z - 1, 6, 1, G, 5, 'dbrown'); }
    F(v, 42, 16, G + 2, 'yellow', 'dblue', 'black', { seat: true, mouth: 0, r: 0 }); F(v, 45, 16, G + 2, 'dred', 'dgray', 'white', { seat: true, mouth: 3, hat: 1, r: 0 });
    F(v, 43, 20, G + 2, 'lav', 'purple', 'yellow', { seat: true, bottom: 1, mouth: 2, r: 0 });
    v.part('crate', 46, 21, G, 'tan', { w: 2, d: 1, h: 2, free: true }); v.part('crate', 47, 17, G, 'red', { w: 1, d: 1, h: 2, free: true });
    v.part('round', 49, 13, G, 'black', { w: 2, d: 2, h: 6, free: true }); v.part('bar', 49.5, 13.5, G + 6, 'dgray', { h: 8, free: true });
    for (let z = 17; z <= 18; z++) for (let y = 14; y <= 15; y++) v.set(51, y, z, 'white');
    v.box(48, 20, 2, 2, G, 4, 'dbrown'); v.box(48, 20, 2, 1, G + 4, 2, 'red'); v.part('slope', 48, 20, G + 6, 'dred', { w: 2, d: 1, h: 1, r: 0 }); v.set(49, G + 4, 21, 'lgray');
    F(v, 44, 22, G, 'blue', 'dblue', 'brown', { mouth: 2, r: 0 });

    /* ---------- Glashalle über den Gleisen: Eisenbögen mit Glasfeldern auf Säulen ---------- */
    {
      const X0 = 13, X1 = 49, RIBS = [13, 22, 31, 40, 49], Z0 = 24, Z1 = 50, B = 18, H = 22;
      for (const x of RIBS) { for (let y = G; y < B; y++) v.set(x, y, Z0, 'dgray'); for (let y = 2; y < B; y++) v.set(x, y, Z1, 'dgray'); v.set(x, 1, Z1, 'dgray'); }
      for (let x = X0; x <= X1; x++) for (const z of [Z0, Z1]) v.set(x, B, z, 'dgray');
      const c = (Z0 + Z1 + 1) / 2, R = (Z1 - Z0 + 1) / 2;
      const h = (z) => B + Math.round(H * Math.sqrt(Math.max(0, 1 - ((z + 0.5 - c) / R) ** 2)));
      for (let z = Z0; z <= Z1; z++) {
        const lo = z === Z0 || z === Z1 ? B + 1 : z + 0.5 < c ? h(z - 1) : z + 0.5 > c ? h(z + 1) : Math.min(h(z - 1), h(z + 1));
        for (let y = Math.min(lo, h(z)); y <= h(z); y++) for (let x = X0; x <= X1; x++) v.set(x, y, z, RIBS.includes(x) ? 'dgray' : 'tclear');
      }
      const ap = Math.floor(c); for (let x = X0; x <= X1; x++) v.set(x, h(ap) + 1, ap, 'dgray');
    }
    // Bahnsteig-Ausstattung: Bänke, Uhr, Schilder, Gepäckwagen, Reisende, Schaffner
    for (const x of [8, 26, 44]) { v.box(x, 39, 3, 1, G, 2, 'brown'); }
    F(v, 8, 39, G + 2, 'red', 'dblue', 'black', { seat: true, mouth: 0, r: 0 }); F(v, 44, 39, G + 2, 'yellow', 'dgray', 'orange', { seat: true, mouth: 2, r: 2 });
    for (let k = 0; k < 3; k++) v.part('round', 35, 39, G + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.box(34, 39, 3, 1, G + 9, 3, 'white'); v.set(35, G + 10, 39, 'black'); v.set(35, G + 11, 39, 'black');
    for (const [x, z] of [[18, 39], [52, 26]]) { for (let k = 0; k < 4; k++) v.part('round', x, z, G + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true }); v.box(x - 1, z, 3, 1, G + 12, 2, 'dblue'); v.set(x, G + 12, z, 'white'); }
    F(v, 30, 25, G, 'red', 'dblue', 'dbrown', { outfit: 1, hat: 1, acc: 'white', mouth: 3, r: 2 }); // Schaffner pfeift
    F(v, 15, 26, G, 'purple', 'black', 'yellow', { mouth: 2, bottom: 1, r: 0 }); v.part('crate', 17, 26, G, 'dpink', { w: 1, d: 1, h: 2, free: true });
    F(v, 47, 26, G, 'blue', 'dgray', 'black', { mouth: 1, r: 1 }); v.part('crate', 49, 25, G, 'dblue', { w: 1, d: 1, h: 3, free: true });
    F(v, 22, 39, G, 'lime', 'dblue', 'dbrown', { mouth: 2, r: 2 }); F(v, 54, 39, G, 'white', 'dblue', 'red', { mouth: 0, r: 2 });
    { // Gepäckwagen
      v.sub('Gepäckwagen', () => { wheel(v, 37.05 - 1, 26, G, 'dgray', { s: 0 }); wheel(v, 40.95 - 1 + 1, 26, G, 'dgray', { s: 0 }); v.part('plate', 37, 26, G + 1, 'dgray', { w: 3, d: 2, h: 1, free: true }); v.part('plate', 37, 26, G + 2, 'dgray', { w: 3, d: 2, h: 1, free: true }); });
      v.box(37, 26, 3, 2, G + 3, 1, 'brown'); v.part('crate', 37, 26, G + 4, 'tan', { w: 2, d: 2, h: 2, free: true }); v.part('crate', 39, 26, G + 4, 'red', { w: 1, d: 1, h: 3, free: true });
    }
    // Signal am Gleisende (Cameo „Signal & Schranke“)
    for (let k = 0; k < 7; k++) v.part('round', 1, 39, G + k * 3, 'white', { w: 1, d: 1, h: 3, free: true });
    v.box(1, 39, 1, 1, G + 21, 6, 'black'); v.set(1, G + 25, 39, 'tred'); v.set(1, G + 22, 39, 'tgreen');

    /* ---------- Züge ---------- */
    iceTrain(v, 5, 29);
    steamTrain(v, 6, 42);
    // Abstellgleis hinten: Kesselwagen und Holzwagen (Cameos)
    { const z0 = 51, k0 = 30;
      bogies(v, k0, 12, z0);
      for (let x = k0 + 1; x <= k0 + 10; x++) discX(v, x, 1, 9 * 0.4 + 2.0, z0 + 4, 2.1, 'white', () => (x === k0 + 1 || x === k0 + 10 ? 'lgray' : 'white'));
      { let ty = 30; while (ty > 0 && !v.get(k0 + 5, ty, z0 + 3)) ty--; v.part('round', k0 + 5, z0 + 3, ty + 1, 'lgray', { w: 2, d: 2, h: 2, free: true }); }
      const h0 = 44; bogies(v, h0, 16, z0);
      for (const x of [h0, h0 + 15]) v.box(x, z0 + 1, 1, 6, 9, 9, 'brown');
      for (const [zc, yc] of [[z0 + 2.5, 5.0], [z0 + 5.5, 5.0], [z0 + 4, 6.3]]) for (let x = h0 + 1; x <= h0 + 14; x++) discX(v, x, 1, yc, zc, 1.4, 'brown', (d) => (x === h0 + 1 || x === h0 + 14 ? 'tan' : d > 0.6 ? 'dbrown' : 'brown'));
      v.box(62, z0 + 1, 2, 6, 1, 6, 'red'); v.box(62, z0 + 1, 2, 6, 7, 1, 'white');
    }

    /* ---------- Stellwerk (rechts vorn): Relaisraum unten, verglaster Hebelraum oben ---------- */
    {
      const X0 = 56, X1 = 62, Z0 = 13, Z1 = 21;
      for (let y = 1; y <= 15; y++) for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) if (x === X0 || x === X1 || z === Z0 || z === Z1) v.set(x, y, z, y <= 2 ? 'dgray' : y % 6 === 0 ? 'tan' : 'dred');
      for (let y = 2; y <= 8; y++) for (const z of [16, 17]) v.set(X0, y, z, null);
      v.part('door', X0, 16, 1, 'dgreen', { w: 2, d: 1, h: 7, r: 1, c2: 'tan' }); v.set(X0, 8, 16, 'tan'); v.set(X0, 8, 17, 'tan');
      v.box(X0, Z0, 7, 9, 16, 1, 'tan');
      for (let y = 17; y <= 25; y++) for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
        if (!(x === X0 || x === X1 || z === Z0 || z === Z1)) continue;
        const corner = (x === X0 || x === X1) && (z === Z0 || z === Z1);
        v.set(x, y, z, y <= 18 || y === 25 || corner ? 'white' : 'tclear');
      }
      v.box(X0 - 1, Z0 - 1, 9, 11, 26, 1, 'dgray');
      v.sub('Stellwerksdach', () => v.hip(X0 - 1, Z0 - 1, 9, 11, 27, 'dgray'));
      // Hebelbank, Gleisbild, Fahrdienstleiter
      v.box(57, 19, 5, 1, 17, 2, 'dgray');
      for (let x = 57; x <= 61; x++) v.part('bar', x, 19, 19, ['red', 'blue', 'red', 'white', 'yellow'][x - 57], { h: 4, free: true });
      for (let z = 15; z <= 19; z++) for (let y = 19; y <= 23; y++) v.set(X1 - 1, y, z, (z + y) % 3 === 0 ? 'tgreen' : (z * y) % 7 === 0 ? 'tred' : 'black');
      F(v, 58, 17, 17, 'dblue', 'dblue', 'dbrown', { outfit: 1, acc: 'red', hat: 1, mouth: 0, r: 0 });
      v.box(57, 14, 2, 1, 17, 4, 'dbrown'); v.part('round', 57, 14, 21, 'black', { w: 1, d: 1, h: 1, free: true });
      for (let i = 0; i < 8; i++) v.box(55, 21 - i, 1, 1, 1, (i + 1) * 2, i % 2 ? 'dgray' : 'lgray');
    }

    /* ---------- Vorplatz: Laternen, Brunnen, Blumenbeete, Fahrradständer, Reisende ---------- */
    {
      for (const x of [6, 22, 42, 52]) v.part('lamp', x, 8, 1, 'black', { h: 14, free: true });
      v.part('round', 45, 3, 1, 'lgray', { w: 6, d: 6, h: 1, free: true }); v.part('round', 45, 3, 2, 'lgray', { w: 6, d: 6, h: 2, free: true });
      v.part('round', 46, 4, 4, 'azure', { w: 4, d: 4, h: 1, free: true }); v.part('round', 47.5, 5.5, 5, 'lgray', { w: 1, d: 1, h: 3, free: true }); v.part('round', 47.5, 5.5, 8, 'tblue', { w: 1, d: 1, h: 2, free: true });
      for (const [x0, cols] of [[26, ['red', 'yellow', 'white']], [34, ['pink', 'purple', 'yellow']]]) { v.box(x0, 2, 4, 2, 1, 1, 'dbrown'); for (let i = 0; i < 4; i++) v.part('flower', x0 + i, 2 + (i % 2), 2, cols[i % 3], { w: 1, d: 1, h: 1, free: true }); }
      for (let i = 0; i < 4; i++) { v.box(55 + i * 2, 4, 1, 3, 1, 1, 'dgray'); }
      F(v, 30, 7, 1, 'red', 'dblue', 'black', { mouth: 2, r: 2 }); v.part('crate', 32, 7, 1, 'brown', { w: 1, d: 1, h: 3, free: true });
      F(v, 36, 5, 1, 'dgreen', 'dgray', 'white', { mouth: 0, hat: 1, r: 3 });
      F(v, 9, 3, 1, 'yellow', 'blue', 'orange', { mouth: 2, r: 1 });
      // Kinder-Bahn-Fan mit Mini-Dampflok-Modell
      F(v, 20, 4, 1, 'blue', 'red', 'yellow', { mouth: 2, r: 2 }); v.box(18, 4, 2, 1, 1, 1, 'black'); v.box(18, 4, 1, 1, 2, 1, 'black'); v.set(19, 2, 4, 'red');
      for (const [x, z] of [[1, 6], [62, 6], [1, 20], [5, 18]]) { for (let k = 0; k < 3; k++) v.part('round', x, z, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3, free: true }); for (const [dy, d, cc] of [[10, 3, 'green'], [11, 4, 'dgreen'], [12, 3, 'green'], [13, 2, 'lime']]) v.part('leaf', x + 0.5 - d / 2, z + 0.5 - d / 2, dy, cc, { w: d, d, h: 1, free: true }); }
    }
    return fin(v, (x, y, z, c) => c !== 'silver' && !(y === 1 && c === 'dbrown') && !(y === 0 && c === 'green'));
  } };
