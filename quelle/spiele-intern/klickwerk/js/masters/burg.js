// Master-Set der Serie 'burg': Große Ritterburg mit Bergfried, Palas (Innenausbau), Torhaus, Wehrgängen, Burggraben und Turnierplatz
import { V, wheel, fig } from '../kit.js';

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
/** Mauerwerk: hellgrau mit dunklen Steinen (Steinverband) */
const STONE = (x, y, z, s = 0) => { const by = Math.floor((y - 1) / 3), bx = Math.floor((x + z + (by % 2) * 2) / 4); const n = HS(bx, by * 7, s); return n < 0.08 ? 'dgray' : 'lgray'; };
function wallS(v, x, z, w, d, y, h, s = 0, skip) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) { if (skip && skip(x + i, y + k, z + j)) continue; v.set(x + i, y + k, z + j, STONE(x + i, y + k, z + j, s)); } return v; }
/** Figur (klassisch). o: seat, hat, outfit, acc, mouth, r */
function F(v, x, z, y, shirt, legs, hair, o = {}) { return fig(v, x, z, y, shirt, legs, hair || 'none', { ...o, r: o.r ?? 2 }); }
/** Ritter: Rüstung (Silber), Helm, Wappenfarbe als Akzent */
function knight(v, x, z, y, col, o = {}) { return F(v, x, z, y, 'silver', 'dgray', 'silver', { hat: 2, outfit: 1, acc: col, ...o }); }
/** Krone (Gold-Kegel auf dem Kopf) */
function crown(v, x, z, y) { v.part('cone', x, z, y, 'gold', { w: 1, d: 1, h: 1, free: true }); }
/** Rundturm mit Steinverband, Schießscharten, Zinnenkranz; Rückgabe: Höhe über den Zinnen */
function roundTower(v, cx, cz, r, y, h, s = 2) {
  for (let k = 0; k < h; k++) v.cyl(cx, cz, r, y + k, 1, 'lgray', 1.6, (i, kk, j, c, a) => {
    if (k % 12 >= 5 && k % 12 <= 8 && k > 8 && Math.abs(Math.sin(a * 2)) < 0.14 && Math.hypot(i + 0.5 - cx, j + 0.5 - cz) > r - 1) return 'black';
    return STONE(i, y + k, j, s);
  });
  const yt = y + h;
  v.cyl(cx, cz, r, yt, 1, 'dgray', 1.6);
  v.cyl(cx, cz, r, yt + 1, 3, 'lgray', 1, (i, k, j, c, a) => (Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? STONE(i, yt + 1, j, 4) : null));
  return yt + 4;
}
/** Kegeldach aus Rund-/Kegelteilen, oben Wimpel */
function coneRoof(v, cx, cz, D, y, c, c2, flag) {
  v.part('round', cx - D / 2, cz - D / 2, y, c2, { w: D, d: D, h: 1, free: true });
  let yy = y + 1, d = D;
  while (d >= 2) { v.part('cone', cx - d / 2, cz - d / 2, yy, (D - d) % 4 ? c2 : c, { w: d, d, h: 3, free: true }); yy += 3; d -= 2; }
  if (flag) v.part('flag', cx - 0.1, cz - 0.5, yy, flag, { w: 1, d: 1, h: 8, free: true });
  return yy;
}
/** Pferd entlang z. dir = -1: Kopf vorn (kleines z), +1: Kopf hinten. x = linke Kante (2 breit), z = Mitte-Anker (Körper z..z+4) */
function horse(v, x, z, y, dir, c, mane, cloth, o = {}) {
  const Z = (u) => (dir > 0 ? z + u : z + 4 - u);
  for (const u of [0, 4]) for (const dx of [0, 1]) { v.set(x + dx, y, Z(u), 'black'); v.box(x + dx, Z(u), 1, 1, y + 1, 5, c); }
  for (let u = 0; u <= 4; u++) v.box(x, Z(u), 2, 1, y + 6, 4, c);
  if (cloth) for (let u = 0; u <= 4; u++) for (const dx of [0, 1]) { v.set(x + dx, y + 6, Z(u), (u + dx) % 2 ? (o.cloth2 || cloth) : cloth); v.set(x + dx, y + 7, Z(u), cloth); }
  v.box(x, Z(0), 2, 1, y + 8, 2, mane); v.box(x, Z(0), 2, 1, y + 6, 2, mane); // Schweif
  for (const u of [2, 3]) v.box(x, Z(u), 2, 1, y + 10, 1, o.saddle || 'dbrown');
  // Hals steigt schräg nach vorn, Kopf mit Maul ragt vor
  v.box(x, Z(4), 2, 1, y + 10, 3, c); v.set(x, y + 12, Z(4), mane); v.set(x + 1, y + 12, Z(4), mane);
  for (let k = 10; k <= 16; k++) v.box(x, Z(5), 2, 1, y + k, 1, k >= 15 ? mane : c);
  for (let k = 13; k <= 16; k++) v.box(x, Z(6), 2, 1, y + k, 1, c);
  v.box(x, Z(7), 2, 1, y + 13, 2, c);
  v.set(x, y + 15, Z(6), 'black'); v.set(x + 1, y + 15, Z(6), 'black');
  v.box(x, Z(5), 2, 1, y + 17, 1, c);
  return y + 11; // Sattelhöhe
}
/** gestreiftes Rundzelt mit Kegeldach und Wimpel */
function tent(v, cx, cz, r, h, c1, c2, flag) {
  for (let k = 0; k < h; k++) v.cyl(cx, cz, r, 1 + k, 1, c1, 1, (i, kk, j, cc, a) => (Math.sin(a) < -0.88 && kk < 5 ? null : Math.floor((a + Math.PI) / (Math.PI / 5)) % 2 ? c1 : c2));
  v.cyl(cx, cz, r, h + 1, 1, c2);
  const D = Math.round(2 * r + 1) - (Math.round(2 * r + 1) % 2);
  let yy = h + 2, d = D, n = 0;
  while (d >= 2) { v.part('cone', cx - d / 2, cz - d / 2, yy, n++ % 2 ? c2 : c1, { w: d, d, h: 3, free: true }); yy += 3; d -= 2; }
  v.part('flag', cx - 0.1, cz - 0.5, yy, flag, { w: 1, d: 1, h: 7, free: true });
}
/** Fackel auf Ständer */
function torch(v, x, z, y, n = 2) { for (let i = 0; i < n; i++) v.part('round', x, z, y + i * 3, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.part('cone', x, z, y + n * 3, 'torange', { w: 1, d: 1, h: 2, free: true }); }
/** Fass */
const barrel = (v, x, z, y, c = 'brown') => v.part('barrel', x, z, y, c, { w: 1, d: 1, h: 3, free: true });
/** Strohballen */
function hay(v, x, z, y, w = 2, d = 2) { v.box(x, z, w, d, y, 3, 'yellow'); v.box(x, z, w, d, y + 3, 1, 'lyellow'); }
/** Huhn */
function chicken(v, x, z, y, c = 'white') { v.box(x, z, 1, 2, y, 2, c); v.box(x, z, 1, 1, y + 2, 2, c); v.set(x, y + 4, z, 'red'); }
/** Wappen-Schild (in der Wandebene x/y bei z): Feld + Löwe/Balken */
function shieldZ(v, x, y, z, c, c2) { for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) v.set(x + i, y + k, z, k === 0 && i === 1 ? c2 : k === 2 ? c2 : c); }
function shieldX(v, x, y, z, c, c2) { for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) v.set(x, y + k, z + j, k === 2 ? c2 : (k === 0 && j === 0 ? c2 : c)); }

/* ================= Master-Set ================= */
export const MASTER = { id: 'burg-meister', n: 'Ritterburg Falkenstein', o: 'Master-Set · Burg mit Turnierplatz',
  f: 'Eine Burg war wie ein kleines Dorf: Ritter, Mägde, Köche, Schmiede und viele Tiere lebten hinter den Mauern. Im Bergfried lag oft der Kerker – das „Angstloch“ war nur von oben über eine Leiter erreichbar.',
  master: true, b() {
    const v = V(), W = 62, D = 50;
    /* ---------- Boden: Wiese, Burggraben, Burghof, Turnierplatz, Wege ---------- */
    patch(v, 0, 0, W, D, 0, 'green', 'green', 'dgreen', 3, 6);
    patch(v, 8, 13, 30, 24, 0, 'tan', 'dtan', 'tan', 5, 4);
    patch(v, 45, 13, 11, 34, 0, 'tan', 'dtan', 'lyellow', 6, 4.5);
    const isMoat = (x, z) => (z >= 4 && z <= 8 && x <= 41) || (x <= 3 && z >= 4);
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) if (isMoat(x, z)) { const n = vn(x / 3, z / 3, 8); v.set(x, 0, z, HS(x, z, 3) > 0.97 ? 'white' : n < 0.4 ? 'blue' : n > 0.82 ? 'sky' : 'azure'); }
    for (let x = 4; x <= 41; x++) v.set(x, 0, 9, x % 3 ? 'dgray' : 'lgray');
    for (let z = 9; z < D; z++) v.set(4, 0, z, z % 3 ? 'dgray' : 'lgray');
    for (let z = 0; z < 4; z++) for (let x = 20; x <= 23; x++) v.set(x, 0, z, (x + z) % 3 ? 'tan' : 'dtan');
    // Pflasterweg Tor → Palas
    for (let z = 13; z <= 36; z++) for (let x = 20; x <= 23; x++) v.set(x, 0, z, (Math.floor(x / 2) + Math.floor(z / 2)) % 2 ? 'lgray' : 'dgray');
    // Seerosen, Enten im Graben
    for (const [x, z] of [[6, 5], [12, 7], [33, 6], [1, 20], [2, 31], [1, 42]]) v.set(x, 0, z, 'green');

    /* ---------- Ringmauer mit Wehrgang ---------- */
    const RW = 18; // Mauerhöhe (Platten)
    const ring = (x, z) => (x >= 6 && x <= 39 && z >= 11 && z <= 46) && (x <= 7 || x >= 38 || z <= 12 || z >= 45);
    for (let x = 6; x <= 39; x++) for (let z = 11; z <= 46; z++) {
      if (!ring(x, z)) continue;
      if (x >= 17 && x <= 26 && z <= 12) continue; // Torhaus
      if (x <= 15 && z >= 37) continue; // Bergfried
      if (z >= 45 && x <= 35) continue; // Palas (offene Rückseite)
      for (let k = 0; k < RW; k++) v.set(x, 1 + k, z, STONE(x, 1 + k, z, 7));
      v.set(x, RW, z, 'dgray');
      const outer = x === 6 || x === 39 || z === 11 || z === 46;
      if (outer && (x + z) % 2 === 0) v.box(x, z, 1, 1, RW + 1, 3, STONE(x, 30, z, 3));
    }
    // Treppe zum Wehrgang (innen an der Vordermauer)
    for (let i = 0; i < 6; i++) v.box(9 + i, 13, 1, 2, 1, (6 - i) * 3, i % 2 ? 'lgray' : 'dgray');
    // Wachen auf dem Wehrgang
    knight(v, 30, 12, RW + 1, 'blue', { mouth: 0 });
    F(v, 38, 26, RW + 1, 'blue', 'dgray', 'dbrown', { hat: 2, outfit: 1, acc: 'yellow', r: 3 });
    F(v, 7, 24, RW + 1, 'dred', 'dgray', 'black', { hat: 1, r: 1 });

    /* ---------- Ecktürme vorn + hinten rechts ---------- */
    for (const [cx, cz, fl] of [[7, 12, 'yellow'], [39, 12, 'red'], [39, 46, 'blue']]) {
      const yt = roundTower(v, cx, cz, 3.4, 1, 33, cx > 20 ? 3 : 2);
      v.sub('Turmdach', () => coneRoof(v, cx, cz, cz > 20 ? 6 : 8, yt, cz > 20 ? 'dblue' : 'blue', 'dblue', fl));
    }

    /* ---------- Torhaus mit Fallgitter und Zugbrücke ---------- */
    {
      const gate = (x, y) => x >= 20 && x <= 23 && y <= 12 - (x === 20 || x === 23 ? 2 : 0);
      wallS(v, 17, 9, 10, 7, 1, 27, 1, (x, y, z) => gate(x, y) || (y >= 14 && x >= 18 && x <= 25 && z >= 10 && z <= 15 && !(z === 15 && y <= 16)));
      // Wachstube oben: Boden, Rückseite offen mit Brüstung
      v.box(18, 10, 8, 6, 13, 1, 'brown');
      for (let x = 18; x <= 25; x++) v.set(x, 14, 15, 'dbrown');
      v.box(17, 9, 10, 7, 28, 1, 'dgray');
      for (let x = 17; x <= 26; x++) for (let z = 9; z <= 15; z++) if ((x === 17 || x === 26 || z === 9 || z === 15) && (x + z) % 2 === 0) v.box(x, z, 1, 1, 29, 3, STONE(x, 40, z, 5));
      // Wappen über dem Tor, Schießscharten, Balken der Zugbrücke
      for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) v.set(20 + i, 16 + k, 9, k === 4 ? 'gold' : (i === 1 || i === 2) && k >= 1 && k <= 3 ? 'yellow' : 'blue');
      v.set(21, 18, 9, 'red'); v.set(22, 18, 9, 'red');
      for (const x of [18, 25]) for (let k = 17; k <= 20; k++) v.set(x, k, 9, 'black');
      for (const x of [19, 24]) for (let z = 7; z <= 9; z++) v.set(x, 22, z, 'dbrown');
      v.part('lattice', 20, 10, 6, 'dgray', { w: 4, d: 1, h: 5, free: true });
      // Zugbrücke (heruntergelassen)
      for (let z = 4; z <= 10; z++) for (let x = 20; x <= 23; x++) v.set(x, 1, z, z % 2 ? 'brown' : 'dbrown');
      for (const x of [20, 23]) for (const z of [5, 8]) v.set(x, 2, z, 'dgray');
      // Wachstube: Würfelspiel am Tisch, Seilwinde fürs Fallgitter, Fackel
      v.box(21, 11, 2, 2, 14, 2, 'dbrown'); v.box(20, 11, 4, 2, 16, 1, 'brown');
      v.part('round', 21, 11, 17, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 22, 12, 17, 'white', { w: 1, d: 1, h: 1, free: true });
      v.box(18, 12, 2, 1, 14, 2, 'dbrown'); F(v, 18, 12, 16, 'blue', 'dgray', 'dbrown', { seat: true, hat: 1, r: 3 });
      v.box(24, 11, 2, 1, 14, 2, 'dbrown'); F(v, 24, 11, 16, 'red', 'dgray', 'orange', { seat: true, mouth: 2, r: 1 });
      v.box(18, 10, 2, 1, 14, 6, 'dbrown'); v.part('round', 18, 10, 20, 'brown', { w: 2, d: 2, h: 3, free: true });
      torch(v, 25, 14, 14, 2);
    }

    /* ---------- Bergfried (hinten links): Kerker, Waffenkammer, Schatzkammer, Turmplattform ---------- */
    const KX0 = 6, KX1 = 15, KZ0 = 37, KZ1 = 46, KT = 48;
    {
      const inner = (x, z) => x === 7 || x === 14 || z === 38;
      const outer = (x, z) => x === KX0 || x === KX1 || z === KZ0;
      for (let x = KX0; x <= KX1; x++) for (let z = KZ0; z <= KZ1; z++) {
        if (!outer(x, z) && !inner(x, z)) continue;
        for (let y = 1; y < KT; y++) {
          if (!outer(x, z) && (y === 16 || y === 32)) continue; // Böden liegen auf der inneren Mauerschale
          v.set(x, y, z, STONE(x, y, z, 9));
        }
      }
      // Böden (Holz), Dach-Plattform
      for (const fy of [16, 32]) for (let x = 7; x <= 14; x++) for (let z = 38; z <= 46; z++) if (!(x === KX0 || x === KX1 || z === KZ0)) v.set(x, fy, z, 'brown');
      v.box(KX0, KZ0, 10, 10, KT, 1, 'dgray');
      for (let x = KX0; x <= KX1; x++) for (let z = KZ0; z <= KZ1; z++) if ((x === KX0 || x === KX1 || z === KZ0 || z === KZ1) && (x + z) % 2 === 1) v.box(x, z, 1, 1, KT + 1, 3, STONE(x, 60, z, 9));
      // Leiterlöcher, Leitern
      for (const fy of [16, 32]) v.set(13, fy, 45, null);
      v.part('ladder', 13.45, 45, 2, 'dbrown', { h: 15, r: 1, free: true });
      v.part('ladder', 13.45, 45, 17, 'dbrown', { h: 16, r: 1, free: true });
      // Tür zum Hof, Fenster, Gitterfenster des Kerkers
      for (let y = 1; y <= 8; y++) for (const x of [10, 11]) v.set(x, y, 38, null);
      v.part('door', 10, 37, 1, 'dbrown', { w: 2, d: 1, h: 8, c2: 'dgray' });
      v.box(9, 36, 4, 1, 0, 1, 'dgray');
      for (const [fx, fy] of [[8, 20], [12, 20], [8, 36], [12, 36]]) { for (let y = fy; y < fy + 6; y++) for (const x of [fx, fx + 1]) v.set(x, y, 38, null); v.part('window', fx, 37, fy, 'dbrown', { w: 2, d: 1, h: 6, c2: 'tyellow' }); }
      for (const [fz, fy] of [[41, 20], [41, 36]]) { for (let y = fy; y < fy + 6; y++) for (const z of [fz, fz + 1]) v.set(7, y, z, null); v.part('window', 6, fz, fy, 'dbrown', { w: 2, d: 1, h: 6, r: 1, c2: 'tyellow' }); }
      for (let y = 6; y <= 9; y++) for (const z of [41, 42]) { v.set(6, y, z, null); v.set(7, y, z, null); }
      v.part('lattice', 6, 41, 6, 'black', { w: 2, d: 1, h: 4, r: 1, free: true });
      for (const x of [6, 7]) for (let z = 40; z <= 43; z++) v.set(x, 10, z, 'dgray');
      // --- Kerker (Erdgeschoss): Gitter, Gefangener spielt mit dem kleinen Drachen Karten, Wächter schläft ---
      for (let x = 8; x <= 13; x++) for (let z = 39; z <= 46; z++) v.set(x, 1, z, (x + z) % 2 ? 'dgray' : 'black');
      v.part('lattice', 8, 42, 2, 'dgray', { w: 6, d: 1, h: 13, free: true });
      v.box(8, 44, 3, 2, 2, 1, 'yellow'); // Stroh
      F(v, 8, 44, 3, 'white', 'dbrown', 'dbrown', { seat: true, mouth: 2, outfit: 0, acc: 'black', r: 0 });
      v.box(10, 45, 1, 1, 2, 2, 'dbrown'); v.part('plate', 10, 45, 4, 'brown', { w: 1, d: 1, h: 1, free: true }); // Kartentisch (Kiste)
      v.part('tile', 10, 45, 5, 'white', { w: 1, d: 1, h: 1, free: true });
      { // kleiner Drache (Glutzahn junior) schaut nach hinten zum Betrachter
        const dx = 11, dz = 44;
        v.box(dx, dz, 2, 2, 2, 3, 'green'); v.box(dx, dz + 1, 2, 1, 2, 2, 'lime');
        v.box(dx, dz, 2, 2, 5, 2, 'green'); v.set(dx, 6, dz + 1, 'tyellow'); v.set(dx + 1, 6, dz + 1, 'tyellow'); v.set(dx, 5, dz + 1, 'red'); v.set(dx + 1, 5, dz + 1, 'red');
        v.part('cone', dx, dz, 7, 'orange', { w: 1, d: 1, h: 2, free: true }); v.part('cone', dx + 1, dz, 7, 'orange', { w: 1, d: 1, h: 2, free: true });
        v.box(dx + 1, dz - 1, 1, 1, 2, 2, 'green'); v.part('cone', dx + 1, dz - 1, 4, 'red', { w: 1, d: 1, h: 2, free: true });
      }
      v.box(8, 39, 2, 1, 2, 2, 'dbrown'); F(v, 8, 39, 4, 'dgreen', 'dbrown', 'black', { seat: true, hat: 1, mouth: 3, r: 0 });
      v.part('round', 12, 39, 2, 'brown', { w: 1, d: 1, h: 3, free: true }); v.part('round', 12, 39, 5, 'gold', { w: 1, d: 1, h: 1, free: true });
      // --- Waffenkammer (1. Stock): Schwerter- und Speerständer, Schilde, Rüstung, Pfeilfässer ---
      const F1 = 17;
      for (let x = 8; x <= 12; x += 2) { v.box(x, 39, 2, 1, F1, 1, 'dbrown'); v.part('bar', x, 39, F1 + 1, 'silver', { h: 6, free: true }); v.part('bar', x + 1, 39, F1 + 1, 'silver', { h: 8, free: true }); }
      shieldX(v, 7, F1 + 6, 40, 'red', 'white'); shieldX(v, 7, F1 + 6, 43, 'blue', 'yellow');
      shieldX(v, 14, F1 + 6, 40, 'green', 'yellow'); shieldX(v, 14, F1 + 6, 43, 'yellow', 'black');
      v.box(12, 43, 1, 2, F1, 1, 'dgray'); knight(v, 12, 43, F1 + 1, 'red', { r: 3 });
      barrel(v, 8, 45, F1); barrel(v, 9, 45, F1, 'dbrown');
      for (const [x, z, y] of [[10, 42, F1], [11, 42, F1], [10, 43, F1], [11, 43, F1]]) v.part('round', x, z, y, 'dgray', { w: 1, d: 1, h: 1, free: true });
      F(v, 8, 42, F1, 'brown', 'dbrown', 'orange', { outfit: 3, acc: 'dbrown', mouth: 0, r: 0 });
      // --- Schatzkammer (2. Stock): Truhe, Goldmünzen, Kelche, Krone auf Kissen ---
      const F2 = 33;
      v.part('crate', 8, 39, F2, 'brown', { w: 2, d: 2, h: 3, free: true });
      for (const [x, z, h] of [[10, 39, 3], [11, 39, 2], [10, 40, 2], [12, 39, 1], [11, 40, 1]]) for (let k = 0; k < h; k++) v.part('round', x, z, F2 + k, 'gold', { w: 1, d: 1, h: 1, free: true });
      v.box(12, 40, 2, 2, F2, 2, 'dred'); v.box(12, 40, 2, 2, F2 + 2, 1, 'red'); v.part('cone', 12.5, 40.5, F2 + 3, 'gold', { w: 1, d: 1, h: 2, free: true });
      v.part('round', 8, 44, F2, 'gold', { w: 1, d: 1, h: 2, free: true }); v.part('round', 9, 45, F2, 'gold', { w: 1, d: 1, h: 2, free: true });
      v.box(10, 45, 2, 1, F2, 4, 'dbrown'); v.part('round', 10, 45, F2 + 4, 'tred', { w: 1, d: 1, h: 1, free: true }); v.part('round', 11, 45, F2 + 4, 'tgreen', { w: 1, d: 1, h: 1, free: true });
      F(v, 9, 42, F2, 'purple', 'black', 'white', { outfit: 8, acc: 'gold', mouth: 2, r: 0 });
      // --- Turmplattform: Mini-Katapult, Fahne, Wache mit Horn ---
      const T = KT + 1;
      v.sub('Mini-Katapult', () => {
        v.box(8, 41, 4, 4, T, 1, 'brown');
        for (const x of [8, 11]) { v.box(x, 42, 1, 2, T + 1, 6, 'brown'); }
        v.box(8, 42, 4, 1, T + 7, 1, 'dbrown');
        v.box(9, 43, 2, 1, T + 1, 3, 'dgray');
        for (let z = 42; z >= 40; z--) v.box(10, z, 1, 1, T + 8 + (42 - z) * 2, 3, 'dbrown');
        v.part('round', 10, 40, T + 15, 'lgray', { w: 1, d: 1, h: 1, free: true });
      });
      v.part('flag', 14, 46, T, 'red', { w: 1, d: 1, h: 18, free: true });
      F(v, 12, 38, T, 'red', 'dgray', 'dbrown', { hat: 2, outfit: 1, acc: 'yellow', mouth: 3, r: 2 });
    }

    /* ---------- Palas: Rittersaal, Küche (unten), Schlafgemach, Kapelle (oben); Rückseite offen ---------- */
    const PX0 = 15, PX1 = 35, PZ0 = 37, PZ1 = 46;
    {
      // Erdgeschoss-Mauern (Stein, 2 dick): vorn z 37/38, rechts x 34/35; Trennwand x 26
      for (let y = 1; y <= 15; y++) {
        for (let x = 16; x <= 35; x++) { v.set(x, y, 37, STONE(x, y, 37, 11)); if (x <= 33) v.set(x, y, 38, STONE(x, y, 38, 12)); }
        for (let z = 37; z <= 46; z++) { v.set(35, y, z, STONE(35, y, z, 11)); v.set(34, y, z, STONE(34, y, z, 12)); }
        for (let z = 39; z <= 46; z++) if (!(z >= 41 && z <= 42 && y <= 8)) v.set(26, y, z, 'tan');
      }
      // Böden
      for (let x = 16; x <= 33; x++) for (let z = 39; z <= 46; z++) v.set(x, 1, z, x <= 25 ? ((x + z) % 2 ? 'white' : 'lgray') : ((x + z) % 2 ? 'dtan' : 'tan'));
      for (let x = 18; x <= 24; x++) for (let z = 41; z <= 44; z++) if (x === 18 || x === 24 || z === 41 || z === 44) v.set(x, 1, z, 'dred');
      // Stützpfosten an der offenen Rückseite (Fachwerk-Ständer)
      for (const x of [21, 30]) for (let y = 2; y <= 15; y++) v.set(x, y, 46, 'dbrown');
      // Decke / Boden 1. Stock
      for (let x = 16; x <= 34; x++) for (let z = 38; z <= 46; z++) v.set(x, 16, z, 'brown');
      for (let z = 37; z <= 46; z++) v.set(35, 16, z, 'dbrown'); for (let x = 16; x <= 35; x++) v.set(x, 16, 37, 'dbrown');
      // Obergeschoss: Fachwerk (vorn z 37, rechts x 35), Trennwand x 26
      for (let y = 17; y <= 30; y++) {
        for (let x = 16; x <= 35; x++) { const beam = x % 3 === 1 || y === 17 || y === 30 || y === 23; v.set(x, y, 37, beam ? 'dbrown' : 'white'); }
        for (let z = 38; z <= 46; z++) { const beam = z % 3 === 1 || y === 17 || y === 30 || y === 23 || z === 46; v.set(35, y, z, beam ? 'dbrown' : 'white'); }
        for (let z = 38; z <= 46; z++) if (!(z >= 41 && z <= 42 && y <= 24)) v.set(26, y, z, z === 46 || y === 30 ? 'dbrown' : 'white');
      }
      for (const x of [21, 30]) for (let y = 17; y <= 30; y++) v.set(x, y, 46, 'dbrown');
      // Decke, Dach (Schiefer), Giebel
      for (let x = 16; x <= 35; x++) for (let z = 37; z <= 46; z++) v.set(x, 31, z, 'dbrown');
      v.gable(16, 37, 20, 10, 32, 'dblue', 'x', 'white', 'dgray');
      // Fassade zum Hof: Tor, Fenster (warmes Licht), Bleiglasfenster der Kapelle
      for (let y = 1; y <= 8; y++) for (const x of [20, 21]) v.set(x, y, 38, null);
      v.part('door', 20, 37, 1, 'dbrown', { w: 2, d: 1, h: 8, c2: 'dgray' });
      for (const x of [17, 23, 28, 31]) { for (let y = 5; y <= 10; y++) for (const xx of [x, x + 1]) v.set(xx, y, 38, null); v.part('window', x, 37, 5, 'dgray', { w: 2, d: 1, h: 6, c2: 'tyellow' }); }
      for (const x of [17, 20]) v.part('window', x, 37, 18, 'dbrown', { w: 2, d: 1, h: 5, c2: 'tyellow' });
      for (let x = 28; x <= 33; x++) for (let y = 18; y <= 22; y++) v.set(x, y, 37, x === 28 || x === 33 || y === 18 ? 'dbrown' : ['tred', 'tblue', 'tyellow', 'tgreen'][(x + y) % 4]);
      for (let y = 24; y <= 29; y++) for (let x = 29; x <= 32; x++) v.set(x, y, 37, y === 29 ? 'dbrown' : ['tblue', 'tred', 'tyellow'][(x * 2 + y) % 3]);
      // Kamin außen rechts (Küche)
      for (let y = 1; y <= 44; y++) for (const z of [38, 39]) v.set(36, y, z, y >= 43 ? 'dgray' : STONE(36, y, z, 13));
      // --- Rittersaal: Thron auf Podest, lange Tafel mit Festessen, Ritter, Narr, Kamin, Banner ---
      const G = 2;
      v.box(16, 41, 2, 4, G, 2, 'dred'); v.box(16, 41, 1, 4, G + 2, 1, 'dred');
      v.box(16, 42, 1, 2, G + 2, 9, 'gold'); v.box(17, 42, 1, 2, G + 2, 2, 'dred');
      F(v, 17, 42, G + 4, 'dred', 'black', 'dbrown', { seat: true, outfit: 1, acc: 'gold', mouth: 0, r: 3 }); crown(v, 17, 42.5, G + 11);
      for (let k = 0; k < 9; k++) for (const z of [41, 44]) v.set(15, G + 3 + k, z, k > 6 ? 'gold' : 'red');
      for (const [x, z] of [[19, 42], [24, 42], [19, 43], [24, 43]]) v.box(x, z, 1, 1, G, 4, 'dbrown');
      v.box(19, 42, 6, 2, G + 4, 1, 'brown');
      for (const z of [41, 44]) v.box(19, z, 6, 1, G, 2, 'dbrown');
      knight(v, 20, 41, G + 2, 'blue', { seat: true, r: 0 }); F(v, 22, 41, G + 2, 'dgreen', 'dbrown', 'orange', { seat: true, bottom: 1, mouth: 2, r: 0 });
      knight(v, 20, 44, G + 2, 'red', { seat: true, r: 2 }); F(v, 22, 44, G + 2, 'purple', 'black', 'yellow', { seat: true, mouth: 0, r: 2 });
      for (const [x, z, c, t, h] of [[20, 42, 'gold', 'round', 2], [21, 43, 'nougat', 'round', 1], [22, 42, 'red', 'round', 1], [23, 43, 'gold', 'round', 2], [19, 43, 'tan', 'round', 1], [24, 42, 'white', 'rtile', 1], [22, 43, 'lime', 'round', 1]]) v.part(t, x, z, G + 5, c, { w: 1, d: 1, h, free: true });
      v.part('round', 21, 42, G + 5, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 21, 42, G + 6, 'nougat', { w: 1, d: 1, h: 2, free: true });
      // Kamin in der Trennwand (Feuer leuchtet auch in die Küche)
      for (let z = 43; z <= 45; z++) for (let y = G; y <= G + 4; y++) v.set(26, y, z, y === G + 4 ? 'dgray' : z === 44 && y <= G + 1 ? (y === G ? 'tyellow' : 'torange') : z === 44 && y === G + 2 ? 'tred' : 'black');
      F(v, 24, 45, G, 'yellow', 'red', 'red', { hat: 5, outfit: 4, acc: 'green', mouth: 2, r: 0 });
      for (const x of [19, 22]) for (let k = 0; k < 7; k++) v.set(x, G + 5 + k, 38, k === 0 ? 'gold' : k === 3 ? 'yellow' : x === 19 ? 'blue' : 'red');
      torch(v, 25, 40, G, 3); torch(v, 16, 46, G, 3);
      v.box(17, 46, 2, 1, G, 2, 'nougat'); v.box(18, 46, 1, 1, G + 2, 2, 'nougat'); v.set(18, G + 3, 46, 'black'); // Hund
      // --- Küche: Herd mit Feuer und Kessel, Tisch mit Brot, Koch, Magd, Fässer, Regal, Katze mit Fisch ---
      v.box(32, 40, 2, 5, G, 3, 'dgray'); for (let z = 41; z <= 43; z++) { v.set(32, G + 1, z, 'torange'); v.set(33, G + 1, z, z === 42 ? 'tyellow' : 'tred'); }
      for (let z = 40; z <= 44; z++) for (const x of [32, 33]) v.set(x, G + 3, z, 'dgray');
      v.part('round', 32, 41, G + 4, 'black', { w: 2, d: 2, h: 3, free: true }); v.part('rtile', 32.5, 41.5, G + 7, 'tgreen', { w: 1, d: 1, h: 1, free: true });
      v.part('round', 33, 44, G + 4, 'dgray', { w: 1, d: 1, h: 2, free: true });
      for (const [x, z] of [[28, 42], [30, 42], [28, 44], [30, 44]]) v.box(x, z, 1, 1, G, 4, 'dbrown');
      v.box(28, 42, 3, 3, G + 4, 1, 'brown');
      for (const [x, z, c, h] of [[28, 42, 'tan', 2], [29, 43, 'nougat', 1], [30, 44, 'yellow', 1], [28, 44, 'red', 1], [30, 42, 'white', 1]]) v.part('round', x, z, G + 5, c, { w: 1, d: 1, h, free: true });
      F(v, 29, 40, G, 'white', 'dgray', 'white', { hat: 3, outfit: 3, acc: 'red', mouth: 1, r: 0 });
      F(v, 27, 45, G, 'dgreen', 'brown', 'orange', { outfit: 3, bottom: 1, acc: 'white', mouth: 2, r: 0 });
      barrel(v, 27, 39, G); barrel(v, 28, 39, G, 'dbrown'); v.part('round', 31, 40, G, 'tan', { w: 1, d: 1, h: 2, free: true });
      v.box(32, 46, 2, 1, G, 2, 'orange'); v.box(33, 46, 1, 1, G + 2, 2, 'orange'); v.set(33, G + 3, 46, 'black'); v.part('tile', 31, 46, G, 'sblue', { w: 1, d: 1, h: 1, free: true }); // Katze schielt nach dem Fisch
      // --- Schlafgemach (oben links): Himmelbett, Schrank, Truhe, Teppich, Schminktisch ---
      const U = 17;
      v.box(16, 40, 4, 5, U, 2, 'dbrown'); v.box(16, 40, 4, 5, U + 2, 1, 'white'); v.box(17, 40, 3, 5, U + 3, 1, 'dred'); v.box(16, 41, 1, 3, U + 3, 1, 'white');
      for (const [x, z] of [[16, 40], [19, 40], [16, 44], [19, 44]]) { v.set(x, U + 3, z, 'dbrown'); for (let k = 0; k < 3; k++) v.part('round', x, z, U + 4 + k * 3, 'dbrown', { w: 1, d: 1, h: 3, free: true }); }
      v.box(16, 40, 4, 5, U + 13, 1, 'dred');
      for (let x = 23; x <= 25; x++) for (let y = U; y < U + 11; y++) v.set(x, y, 38, y === U + 10 ? 'dbrown' : x === 24 ? 'dbrown' : 'brown');
      v.part('crate', 20, 45, U, 'brown', { w: 2, d: 1, h: 2, free: true });
      for (let x = 20; x <= 24; x++) for (let z = 41; z <= 44; z++) v.set(x, U, z, x === 20 || x === 24 || z === 41 || z === 44 ? 'dpink' : 'pink');
      v.box(24, 45, 1, 1, U, 4, 'brown'); v.box(24, 45, 1, 1, U + 4, 4, 'silver');
      F(v, 22, 45, U, 'purple', 'purple', 'yellow', { bottom: 1, outfit: 4, acc: 'pink', mouth: 0, r: 0 }); crown(v, 22.5, 45, U + 9);
      v.part('round', 23, 38, U + 11, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('cone', 23, 38, U + 13, 'tyellow', { w: 1, d: 1, h: 1, free: true });
      // --- Kapelle (oben rechts): Altar, Kerzen, Bänke, Mönch ---
      v.box(29, 39, 4, 2, U, 4, 'white'); v.box(29, 39, 4, 2, U + 4, 1, 'gold');
      v.box(30, 39, 2, 1, U + 5, 1, 'gold'); v.part('round', 30.5, 39, U + 6, 'gold', { w: 1, d: 1, h: 3, free: true });
      for (const x of [29, 32]) { v.part('round', x, 40, U + 5, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('cone', x, 40, U + 7, 'tyellow', { w: 1, d: 1, h: 1, free: true }); }
      for (const z of [43, 45]) { v.box(28, z, 2, 1, U, 2, 'brown'); v.box(31, z, 2, 1, U, 2, 'brown'); }
      F(v, 30, 41, U, 'brown', 'brown', 'none', { outfit: 8, acc: 'white', mouth: 0, r: 0 });
      F(v, 31, 43, U + 2, 'dgreen', 'dbrown', 'dbrown', { seat: true, mouth: 0, r: 2 });
      v.part('roomlamp', 34, 39, U, 'gold', { w: 1, d: 1, h: 6, c2: 'white' });
    }

    /* ---------- Burghof: Brunnen, Schmiede, Stall, Marktstand, Übungspuppe, Hühner ---------- */
    { // Brunnen mit Dach
      v.walls(27, 24, 4, 4, 1, 3, 'lgray', (i, j, k) => (k === 2 ? 'dgray' : STONE(27 + i, k, 24 + j, 14)));
      v.box(28, 25, 2, 2, 1, 1, 'blue'); v.box(28, 25, 2, 2, 2, 1, 'azure');
      for (const x of [27, 30]) v.box(x, 25, 1, 1, 4, 8, 'dbrown');
      v.box(27, 25, 4, 1, 12, 1, 'dbrown'); v.box(26, 24, 6, 4, 13, 1, 'dbrown');
      v.sub('Brunnendach', () => v.gable(26, 24, 6, 4, 14, 'dred', 'x', 'dbrown', 'dred'));
      v.part('round', 29, 26, 3, 'dbrown', { w: 1, d: 1, h: 2, free: true });
    }
    { // Schmiede (vorn rechts an der Mauer): Esse mit Glut, Amboss, Schmied, Wassertrog
      for (const [x, z] of [[28, 19], [34, 19]]) v.box(x, z, 1, 1, 1, 12, 'dbrown');
      v.box(28, 13, 7, 7, 13, 1, 'dbrown');
      v.sub('Schmiededach', () => {
        for (const [z0, y0, zb] of [[18, 14, 17], [16, 17, 15], [14, 20, 13]]) { for (let x = 28; x <= 34; x++) v.part('slope', x, z0, y0, 'dred', { w: 1, d: 2, h: 3, r: 2 }); v.box(28, 13, 7, zb - 12, y0, 3, 'dred'); }
      });
      v.box(32, 13, 3, 3, 1, 4, 'dgray'); v.set(32, 4, 15, 'torange'); v.set(33, 4, 15, 'tred'); v.set(34, 4, 15, 'torange'); v.set(33, 4, 14, 'tyellow');
      v.box(33, 13, 2, 2, 5, 8, 'dgray');
      v.box(30, 16, 1, 1, 1, 3, 'dbrown'); v.box(29, 16, 3, 1, 4, 1, 'dgray'); v.box(29, 16, 1, 1, 5, 1, 'dgray');
      F(v, 30, 17, 1, 'dred', 'dbrown', 'black', { outfit: 3, acc: 'dbrown', mouth: 1, r: 2 });
      v.box(28, 14, 2, 1, 1, 2, 'brown'); v.box(28, 14, 2, 1, 3, 1, 'blue');
      v.part('bar', 34, 17, 1, 'dgray', { h: 6, free: true }); v.part('bar', 34, 18, 1, 'brown', { h: 8, free: true });
    }
    { // Pferdestall (links an der Mauer)
      for (const z of [22, 27, 32]) v.box(13, z, 1, 1, 1, 18, 'dbrown');
      v.box(8, 22, 6, 11, 19, 1, 'dbrown');
      v.sub('Stalldach', () => {
        for (const [x0, y0, xb] of [[13, 20, 12], [11, 23, 10], [9, 26, 8]]) { for (let z = 22; z <= 32; z++) v.part('slope', x0, z, y0, 'dred', { w: 1, d: 2, h: 3, r: 1 }); v.box(8, 22, xb - 7, 11, y0, 3, 'dred'); }
      });
      for (let x = 9; x <= 12; x++) v.box(x, 27, 1, 1, 1, 4, 'brown');
      horse(v, 10, 22, 1, -1, 'brown', 'dbrown', null);
      horse(v, 9, 28, 1, -1, 'white', 'lgray', null, { muzzle: 'lgray' });
      hay(v, 12, 30, 1, 1, 2); hay(v, 8, 25, 1, 1, 1);
      F(v, 14, 23, 1, 'green', 'brown', 'yellow', { outfit: 5, acc: 'blue', mouth: 2, r: 3 });
    }
    { // Marktstand, Übungspuppe, Hühner, Fässer, Banner
      for (const [x, z] of [[15, 27], [18, 27]]) v.box(x, z, 1, 1, 1, 9, 'dbrown');
      v.box(15, 27, 4, 2, 4, 1, 'brown'); v.box(15, 28, 4, 1, 1, 3, 'brown');
      for (const [x, z, c] of [[16, 27, 'red'], [17, 27, 'orange'], [15, 28, 'lime'], [16, 28, 'yellow'], [17, 28, 'red'], [18, 28, 'tan']]) v.part('round', x, z, 5, c, { w: 1, d: 1, h: 1, free: true });
      v.box(14, 26, 6, 3, 10, 1, 'dbrown'); for (let x = 14; x <= 19; x++) v.box(x, 26, 1, 3, 11, 1, x % 2 ? 'white' : 'red');
      F(v, 16, 25, 1, 'tan', 'brown', 'white', { outfit: 3, bottom: 1, acc: 'green', mouth: 2, r: 0 });
      F(v, 16, 30, 1, 'blue', 'dblue', 'black', { mouth: 0, r: 2 });
      v.box(33, 29, 1, 1, 1, 9, 'brown'); v.box(32, 29, 3, 1, 7, 1, 'brown'); v.box(33, 29, 1, 1, 10, 3, 'yellow'); v.box(33, 29, 1, 1, 13, 1, 'tan');
      knight(v, 33, 31, 1, 'green', { r: 2, mouth: 1 });
      chicken(v, 25, 30, 1); chicken(v, 26, 32, 1, 'brown'); chicken(v, 24, 33, 1);
      barrel(v, 36, 33, 1); barrel(v, 36, 34, 1, 'dbrown');
      v.part('crate', 35, 35, 1, 'brown', { w: 1, d: 1, h: 3, free: true });
      knight(v, 21, 17, 1, 'yellow', { r: 2 });
      F(v, 24, 20, 1, 'dpink', 'dpink', 'orange', { bottom: 1, outfit: 4, acc: 'white', mouth: 2, r: 1 });
      torch(v, 19, 36, 1, 3); torch(v, 24, 36, 1, 3);
      v.part('flag', 7, 30, RW + 1, 'blue', { w: 1, d: 1, h: 12, free: true });
    }

    /* ---------- Turnierplatz (rechts): Schranken, zwei Ritter zu Pferd, Tribüne mit Baldachin ---------- */
    {
      for (let z = 12; z <= 46; z += 2) { v.part('fence', 44, z, 1, 'white', { w: 2, d: 1, h: 3, r: 1 }); }
      for (let x = 45; x <= 55; x += 2) { v.part('fence', x, 12, 1, 'white', { w: 2, d: 1, h: 3 }); v.part('fence', x, 47, 1, 'white', { w: 2, d: 1, h: 3 }); }
      // Turnierschranke (Tilt)
      for (let z = 15; z <= 44; z++) { const c = Math.floor(z / 2) % 2 ? 'red' : 'white'; v.box(50, z, 1, 1, 1, 4, c); v.set(50, 5, z, 'yellow'); }
      // Ritter Blau (reitet nach hinten), Ritter Rot (reitet nach vorn)
      { const sy = horse(v, 47, 17, 1, 1, 'white', 'lgray', 'blue', { cloth2: 'yellow', muzzle: 'lgray' });
        knight(v, 47, 19, sy, 'blue', { seat: true, r: 0 }); v.part('hbar', 48.95, 19, sy + 1, 'blue', { w: 8, d: 0.3, h: 2, r: 1, free: true }); }
      { const sy = horse(v, 52, 35, 1, -1, 'dbrown', 'black', 'red', { cloth2: 'white' });
        knight(v, 52, 37, sy, 'red', { seat: true, r: 2 }); v.part('hbar', 51.75, 30, sy + 1, 'red', { w: 8, d: 0.3, h: 2, r: 1, free: true }); }
      // Herold mit Fahne, Knappe
      F(v, 45, 9, 1, 'yellow', 'blue', 'dbrown', { outfit: 1, acc: 'blue', mouth: 2, r: 3 }); v.part('flag', 47, 9, 1, 'yellow', { w: 1, d: 1, h: 13, free: true });
      // Tribüne: drei Sitzreihen, Ehrenloge mit Prinzessin, Baldachin
      for (let z = 18; z <= 37; z++) { v.box(56, z, 2, 1, 1, 3, z % 4 < 2 ? 'dbrown' : 'brown'); v.box(58, z, 2, 1, 1, 6, z % 4 < 2 ? 'brown' : 'dbrown'); v.box(60, z, 2, 1, 1, 9, z % 4 < 2 ? 'dbrown' : 'brown'); }
      for (let z = 26; z <= 29; z++) for (const x of [56, 57]) v.set(x, 4, z, 'dred');
      const spect = [[56, 19, 4, 'red', 'blue', 'dbrown'], [56, 22, 4, 'green', 'dbrown', 'yellow'], [58, 20, 7, 'yellow', 'dblue', 'black'], [58, 24, 7, 'blue', 'dgray', 'orange'], [56, 33, 4, 'orange', 'dblue', 'dbrown'], [58, 32, 7, 'purple', 'black', 'yellow'], [60, 22, 10, 'lime', 'dbrown', 'dbrown'], [60, 34, 10, 'white', 'blue', 'black'], [58, 35, 7, 'dred', 'dbrown', 'orange']];
      spect.forEach(([x, z, y, c, l, h], i) => F(v, x, z, y, c, l, h, { seat: true, mouth: i % 3 === 0 ? 2 : 0, r: 1 }));
      F(v, 56, 27, 5, 'dpink', 'dpink', 'yellow', { seat: true, bottom: 1, outfit: 4, acc: 'gold', mouth: 2, r: 1 }); crown(v, 56, 27.5, 12);
      F(v, 58, 27, 7, 'blue', 'dblue', 'dbrown', { seat: true, outfit: 1, acc: 'gold', mouth: 0, r: 1 });
      for (const z of [18, 25, 30, 37]) { for (let k = 0; k < 6; k++) v.part('round', 61, z, 10 + k * 3, 'dbrown', { w: 1, d: 1, h: 3, free: true }); for (let k = 0; k < 9; k++) v.part('round', 55, z, 1 + k * 3, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.box(55, z, 7, 1, 28, 1, 'dbrown'); }
      for (let x = 55; x <= 61; x++) for (let z = 17; z <= 38; z++) v.set(x, 29, z, x === 55 ? 'yellow' : x % 2 ? 'red' : 'white');
      for (const z of [19, 28, 36]) v.part('flag', 59, z, 30, z === 28 ? 'yellow' : 'blue', { w: 1, d: 1, h: 7, free: true });
      // Zelte der Ritter (vorn rechts), Waffenständer, Holzwachturm (hinten rechts)
      v.sub('Zelt Blau', () => tent(v, 47.5, 4.5, 2.9, 6, 'blue', 'white', 'yellow'));
      v.sub('Zelt Rot', () => tent(v, 57.5, 5.5, 2.9, 6, 'red', 'white', 'white'));
      v.box(52, 2, 3, 1, 1, 1, 'brown'); for (const x of [52, 54]) v.box(x, 2, 1, 1, 2, 5, 'brown'); v.box(52, 2, 3, 1, 7, 1, 'brown');
      v.part('bar', 53, 2, 2, 'silver', { h: 7, free: true });
      knight(v, 52, 8, 1, 'red', { r: 2, mouth: 0 });
      { // kleiner Holz-Wachturm
        for (const [x, z] of [[57, 43], [60, 43], [57, 47], [60, 47]]) for (let k = 0; k < 6; k++) v.part('round', x, z, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3, free: true });
        v.box(56, 42, 6, 7, 19, 1, 'brown');
        v.walls(56, 42, 6, 7, 20, 3, 'dbrown', (i, j, k) => (k === 2 ? 'brown' : (i + j) % 2 ? 'dbrown' : null));
        for (const [x, z] of [[56, 42], [61, 42], [56, 48], [61, 48]]) v.box(x, z, 1, 1, 23, 6, 'dbrown');
        v.box(56, 42, 6, 7, 29, 1, 'dbrown');
        v.sub('Wachturmdach', () => v.hip(56, 42, 6, 7, 30, 'dred'));
        v.part('ladder', 58, 48.6, 1, 'dbrown', { h: 18, free: true });
        F(v, 58, 44, 20, 'dgreen', 'dbrown', 'dbrown', { hat: 1, mouth: 3, r: 1 });
      }
    }
    /* ---------- Vorfeld: Wege, Bäume, Ruderboot im Graben, Bauer mit Karren ---------- */
    {
      v.sub('Ruderboot', () => { v.part('hull', 0.5, 16, 1, 'brown', { w: 3, d: 6, h: 2, free: true }); });
      F(v, 1, 18, 3, 'blue', 'dblue', 'white', { seat: true, hat: 4, acc: 'red', mouth: 3, r: 1 });
      v.part('bar', 2, 19.5, 3, 'dbrown', { h: 8, free: true });
      // Bäume
      for (const [x, z] of [[2, 2], [12, 2], [34, 2], [40, 2]]) {
        for (let k = 0; k < 3; k++) v.part('round', x, z, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3, free: true });
        for (const [dy, d, c] of [[10, 4, 'green'], [11, 5, 'dgreen'], [12, 4, 'green'], [13, 3, 'lime'], [14, 2, 'green']]) v.part('leaf', x + 0.5 - d / 2, z + 0.5 - d / 2, dy, c, { w: d, d, h: 1, free: true });
      }
      // Bauer mit Karren
      v.sub('Karren', () => { wheel(v, 25.1, 1, 1, 'dbrown', { spoke: true, s: 1 }); wheel(v, 28.9, 1, 1, 'dbrown', { spoke: true, s: 1 });
        v.part('plate', 26, 1, 2, 'brown', { w: 3, d: 2, h: 1, free: true }); v.part('plate', 26, 1, 3, 'brown', { w: 3, d: 2, h: 1, free: true }); });
      v.box(26, 1, 3, 2, 4, 1, 'dbrown'); hay(v, 26, 1, 5, 3, 2);
      F(v, 30, 1, 1, 'tan', 'dbrown', 'none', { hat: 4, acc: 'dgreen', mouth: 2, r: 3 });
      for (const [x, z] of [[17, 2], [8, 2], [37, 1], [5, 0], [42, 46], [48, 0]]) v.part('flower', x, z, 1, ['red', 'yellow', 'white', 'purple', 'pink', 'orange'][(x + z) % 6], { w: 1, d: 1, h: 1, free: true });
      for (const [x, z] of [[15, 0], [31, 2], [43, 3], [42, 30], [42, 20]]) v.part('plant', x, z, 1, 'green', { w: 1, d: 1, h: 2, free: true });
    }
    const GR = new Set(['green', 'dgreen', 'lime']);
    return fin(v, (x, y, z, c) => !(y === 0 && (GR.has(c) || (x >= 45 && x <= 55 && z >= 13 && z <= 46) || (x >= 8 && x <= 37 && z >= 13 && z <= 36 && !(x >= 20 && x <= 23)))));
  } };
