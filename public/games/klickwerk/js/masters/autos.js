// Master-Set der Serie 'autos': Feuerwache mit Fahrzeughalle, Werkstatt und Tankstelle, mehrere Fahrzeuge mit Fahrern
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
/** Figur (klassisch). o: seat, hat, outfit, acc, mouth, r */
function F(v, x, z, y, shirt, legs, hair, o = {}) { return fig(v, x, z, y, shirt, legs, hair || 'none', { ...o, r: o.r ?? 2 }); }
/** Achse mit zwei Rädern quer (Räder außen, Achsträger-Platten dazwischen); x = linke Kante innen, w = Breite */
function axle(v, x, z, y, w, hub = 'silver', c = 'dgray', s = 2, spoke = false) {
  wheel(v, x - 0.95, z, y, hub, { s, spoke }); wheel(v, x + w - 0.05, z, y, hub, { s, spoke });
  for (const yy of [y + 1, y + 2]) { let i = 0; while (i < w) { const L = [8, 6, 4, 3, 2, 1].find((n) => n <= w - i); v.part('plate', x + i, z, yy, c, { w: L, d: 2, h: 1, free: true }); i += L; } }
}
/** Fahrerhaus (z..z+4, Front = kleines z): Stoßstange, Grill, Scheinwerfer, Armaturenbrett, Sitze mit Fahrern, Fenster, Dach */
function cab(v, x, z, y, W, body, o = {}) {
  const L = 5;
  for (let i = 0; i < W; i++) { v.set(x + i, y + 4, z, 'silver'); for (const k of [5, 6]) v.set(x + i, y + k, z, i === 0 || i === W - 1 ? 'tyellow' : 'dgray'); v.set(x + i, y + 7, z, body); }
  for (let j = 1; j < L; j++) for (const i of [0, W - 1]) for (let k = 4; k <= 7; k++) v.set(x + i, y + k, z + j, body);
  for (let i = 0; i < W; i++) for (let k = 4; k <= 13; k++) v.set(x + i, y + k, z + L - 1, body);
  v.box(x + 1, z + 1, W - 2, 1, y + 4, 2, 'black');
  for (const [sx, d] of (o.seats || [])) {
    v.box(sx, z + 2, 2, 1, y + 4, 2, o.seatC || 'black'); v.box(sx, z + 3, 2, 1, y + 4, 7, o.seatC || 'black');
    if (d) F(v, sx, z + 2, y + 6, d.c, d.l || 'dblue', d.h, { seat: true, ...d.o, r: 2 });
  }
  for (let k = 8; k <= 12; k++) { for (let i = 0; i < W; i++) v.set(x + i, y + k, z, i === 0 || i === W - 1 ? body : 'tclear'); for (let j = 1; j < L - 1; j++) for (const i of [0, W - 1]) v.set(x + i, y + k, z + j, j === L - 2 && k >= 11 ? body : 'tclear'); }
  for (let i = 0; i < W; i++) for (let j = 0; j < L - 1; j++) if (i === 0 || i === W - 1 || j === 0) v.set(x + i, y + 13, z + j, body);
  v.box(x, z, W, L, y + 14, 1, o.roof || body);
  return y + 15;
}
/** Polizeiwagen (Kombi) mit Fahrerin, Blaulichtbalken */
function policeCar(v, x, z, y) {
  const W = 6, L = 12;
  v.sub('Polizeiwagen', () => { axle(v, x, z + 2, y, W, 'silver', 'dgray', 2); axle(v, x, z + 8, y, W, 'silver', 'dgray', 2); });
  v.box(x, z, W, L, y + 3, 1, 'black');
  for (let j = 0; j < L; j++) for (let i = 0; i < W; i++) for (let k = 4; k <= 7; k++) {
    const edge = i === 0 || i === W - 1 || j === 0 || j === L - 1;
    if (!edge && j >= 4 && j <= 9 && k >= 5) continue;
    v.set(x + i, y + k, z + j, j === 0 && k === 4 ? 'silver' : j === 0 && k <= 6 ? (i === 0 || i === W - 1 ? 'tyellow' : 'black') : j === L - 1 && k === 5 && (i === 0 || i === W - 1) ? 'tred' : (k === 6 && (i === 0 || i === W - 1)) ? 'blue' : 'white');
  }
  v.box(x + 1, z + 4, W - 2, 1, y + 5, 1, 'black');
  v.box(x + 1, z + 6, 2, 1, y + 4, 2, 'black'); v.box(x + 1, z + 7, 2, 1, y + 4, 7, 'black');
  F(v, x + 1, z + 6, y + 6, 'blue', 'dblue', 'dblue', { seat: true, outfit: 9, hat: 1, acc: 'dblue', r: 2 });
  for (let k = 8; k <= 13; k++) for (let j = 3; j <= 10; j++) for (const i of [0, W - 1]) v.set(x + i, y + k, z + j, j === 3 || j === 10 || k === 13 ? 'white' : j === 7 ? 'blue' : 'tclear');
  for (let k = 8; k <= 13; k++) for (let i = 1; i < W - 1; i++) { v.set(x + i, y + k, z + 3, k === 13 ? 'white' : 'tclear'); v.set(x + i, y + k, z + 10, k === 13 ? 'white' : 'tclear'); }
  v.box(x, z + 3, W, 8, y + 14, 1, 'white');
  v.box(x + 1, z + 5, 4, 2, y + 15, 1, 'black'); v.set(x + 1, y + 16, z + 5, 'tblue'); v.set(x + 4, y + 16, z + 5, 'tblue'); v.set(x + 1, y + 16, z + 6, 'tblue'); v.set(x + 4, y + 16, z + 6, 'tblue');
  v.box(x + 2, z + 5, 2, 2, y + 16, 1, 'white');
  for (let j = 1; j < 3; j++) for (let i = 0; i < W; i++) v.set(x + i, y + 8, z + j, 'white');
}
/** Drehleiterwagen (Front = kleines z) */
function ladderTruck(v, x, z, y) {
  const W = 8, L = 17;
  v.sub('Drehleiter Fahrgestell', () => { axle(v, x, z + 2, y, W, 'silver', 'dgray', 3); axle(v, x, z + 11, y, W, 'silver', 'dgray', 3); axle(v, x, z + 14, y, W, 'silver', 'dgray', 3); });
  v.box(x, z, W, L, y + 3, 1, 'black');
  cab(v, x, z, y, W, 'red', { roof: 'white', seats: [[x + 1, { c: 'dblue', h: 'white', o: { outfit: 6, hat: 2, acc: 'yellow' } }], [x + 5, { c: 'dblue', h: 'red', o: { outfit: 6, hat: 2, acc: 'yellow', mouth: 2 } }]] });
  v.set(x + 1, y + 15, z + 1, 'tblue'); v.set(x + 6, y + 15, z + 1, 'tblue'); v.box(x + 2, z + 1, 4, 1, y + 15, 1, 'white');
  // Aufbau mit Geräteräumen (Rollläden), Warnstreifen
  for (let j = 5; j < L; j++) for (let i = 0; i < W; i++) for (let k = 4; k <= 12; k++) {
    const side = i === 0 || i === W - 1, back = j === L - 1;
    let c = 'red';
    if (side && k >= 5 && k <= 10 && j % 4 !== 1 && j < L - 1) c = k % 2 ? 'lgray' : 'silver';
    if (side && k === 11) c = j % 2 ? 'yellow' : 'white';
    if (back && k === 5 && (i === 0 || i === W - 1)) c = 'tred';
    if (back && k >= 7 && k <= 10 && i >= 2 && i <= 5) c = 'silver';
    v.set(x + i, y + k, z + j, c);
  }
  v.box(x, z + 5, W, L - 5, y + 13, 1, 'red');
  // Drehteller und Leiter (liegt über dem Fahrerhaus auf)
  v.part('round', x + 2, z + 11, y + 14, 'dgray', { w: 4, d: 4, h: 2, free: true });
  v.box(x + 3, z + 12, 2, 2, y + 16, 1, 'silver');
  v.box(x + 3, z + 1, 2, 1, y + 15, 2, 'silver'); v.box(x + 3, z + 6, 2, 1, y + 14, 3, 'silver');
  v.box(x + 2, z, 4, L, y + 17, 1, 'lgray');
  for (let j = 0; j < L; j++) { v.set(x + 2, y + 18, z + j, 'white'); v.set(x + 5, y + 18, z + j, 'white'); if (j % 2 === 0) { v.set(x + 3, y + 18, z + j, 'white'); v.set(x + 4, y + 18, z + j, 'white'); } }
}
/** Löschfahrzeug (in der Halle) */
function fireEngine(v, x, z, y) {
  const W = 6, L = 13;
  v.sub('Löschfahrzeug Fahrgestell', () => { axle(v, x, z + 2, y, W, 'silver', 'dgray', 2); axle(v, x, z + 9, y, W, 'silver', 'dgray', 2); });
  v.box(x, z, W, L, y + 3, 1, 'black');
  cab(v, x, z, y, W, 'red', { roof: 'white', seats: [[x + 1, null], [x + 3, null]] });
  v.set(x + 1, y + 15, z + 1, 'tblue'); v.set(x + 4, y + 15, z + 1, 'tblue');
  for (let j = 5; j < L; j++) for (let i = 0; i < W; i++) for (let k = 4; k <= 12; k++) {
    const side = i === 0 || i === W - 1; let c = 'red';
    if (side && k >= 5 && k <= 10 && j % 4 !== 1 && j < L - 1) c = k % 2 ? 'lgray' : 'silver';
    if (side && k === 11) c = j % 2 ? 'yellow' : 'white';
    if (j === L - 1 && k === 5 && side) c = 'tred';
    v.set(x + i, y + k, z + j, c);
  }
  v.box(x, z + 5, W, L - 5, y + 13, 1, 'red');
  v.box(x + 1, z + 6, 4, 6, y + 14, 1, 'silver');
  v.part('round', x + 1, z + 7, y + 15, 'dgray', { w: 2, d: 2, h: 2, free: true }); v.part('round', x + 3, z + 9, y + 15, 'white', { w: 2, d: 2, h: 2, free: true });
}
/** Abschleppwagen mit Plateau, darauf ein kleines Pannenauto */
function towTruck(v, x, z, y) {
  const W = 8, L = 17;
  v.sub('Abschleppwagen Fahrgestell', () => { axle(v, x, z + 2, y, W, 'silver', 'dgray', 3); axle(v, x, z + 11, y, W, 'silver', 'dgray', 3); axle(v, x, z + 14, y, W, 'silver', 'dgray', 3); });
  v.box(x, z, W, L, y + 3, 1, 'black');
  cab(v, x, z, y, W, 'orange', { roof: 'orange', seats: [[x + 1, { c: 'orange', l: 'dgray', h: 'black', o: { outfit: 5, hat: 1, acc: 'dgray', mouth: 1 } }]] });
  v.box(x + 1, z + 1, 6, 1, y + 15, 1, 'dgray'); v.set(x + 1, y + 16, z + 1, 'torange'); v.set(x + 6, y + 16, z + 1, 'torange'); v.box(x + 3, z + 1, 2, 1, y + 16, 1, 'torange');
  v.box(x + 1, z + 5, W - 2, L - 5, y + 4, 2, 'dgray');
  v.box(x, z + 5, W, L - 5, y + 6, 1, 'lgray');
  for (let j = 5; j < L; j++) { v.set(x, y + 6, z + j, j % 2 ? 'yellow' : 'black'); v.set(x + W - 1, y + 6, z + j, j % 2 ? 'yellow' : 'black'); }
  v.set(x, y + 5, z + L - 1, 'tred'); v.set(x + W - 1, y + 5, z + L - 1, 'tred');
  // Kran-Säule hinter dem Fahrerhaus mit Haken
  v.box(x + 3, z + 5, 2, 1, y + 7, 9, 'yellow'); v.box(x + 3, z + 5, 2, 1, y + 16, 1, 'dgray');
  // kleines grünes Pannenauto (Motorhaube offen)
  const cx = x + 2, cz = z + 8, cy = y + 7;
  axle(v, cx, cz + 1, cy, 4, 'white', 'dgray', 0); axle(v, cx, cz + 5, cy, 4, 'white', 'dgray', 0);
  v.box(cx, cz, 4, 8, cy + 3, 1, 'black');
  v.box(cx, cz, 4, 8, cy + 4, 2, 'lime'); v.set(cx, cy + 5, cz, 'tyellow'); v.set(cx + 3, cy + 5, cz, 'tyellow');
  v.box(cx, cz + 3, 4, 4, cy + 6, 3, 'tclear'); v.box(cx, cz + 3, 4, 4, cy + 9, 1, 'lime');
  v.part('round', cx + 1, cz + 1, cy + 6, 'lgray', { w: 1, d: 1, h: 1, free: true }); v.part('round', cx + 1, cz + 1, cy + 7, 'tclear', { w: 1, d: 1, h: 1, free: true });
}
/** Oldtimer (Cameo) */
function oldtimer(v, x, z, y) {
  const W = 6, L = 11;
  axle(v, x, z + 1, y, W, 'white', 'black', 1, true); axle(v, x, z + 7, y, W, 'white', 'black', 1, true);
  v.box(x, z, W, L, y + 3, 1, 'black');
  v.box(x + 1, z, W - 2, 4, y + 4, 3, 'dred'); v.box(x + 2, z, 2, 1, y + 4, 2, 'silver'); v.set(x + 1, y + 5, z, 'tyellow'); v.set(x + 4, y + 5, z, 'tyellow');
  v.walls(x, z + 4, W, 7, y + 4, 3, 'dred', (i, j, k) => (k === 2 ? 'silver' : 'dred'));
  v.box(x + 1, z + 5, W - 2, 5, y + 4, 1, 'dred');
  v.box(x + 1, z + 7, W - 2, 1, y + 5, 3, 'tan'); v.box(x + 1, z + 4, W - 2, 1, y + 7, 2, 'tclear');
}
/** Mini-Bagger (Cameo), Schaufel vorn (kleines z) */
function bagger(v, x, z, y) {
  for (const xx of [x, x + 4]) { v.box(xx, z, 2, 6, y, 2, 'black'); v.box(xx, z + 1, 2, 4, y + 2, 1, 'dgray'); }
  v.box(x, z + 1, 6, 4, y + 3, 1, 'dgray'); v.box(x, z + 1, 6, 4, y + 4, 3, 'yellow');
  v.box(x + 3, z + 1, 3, 3, y + 7, 1, 'yellow');
  v.box(x + 3, z + 2, 2, 1, y + 8, 1, 'black'); v.box(x + 3, z + 3, 3, 1, y + 8, 8, 'yellow');
  v.box(x + 3, z + 1, 3, 1, y + 8, 8, 'tclear'); v.box(x + 5, z + 2, 1, 1, y + 8, 8, 'tclear');
  v.box(x + 3, z + 1, 3, 3, y + 16, 1, 'yellow');
  F(v, x + 3, z + 2, y + 9, 'orange', 'dblue', 'yellow', { seat: true, hat: 2, r: 2 });
  for (let s = 0; s < 3; s++) v.box(x + 1, z + 1 - s, 1, 1, y + 7 + s * 2, 3, 'yellow');
  v.box(x, z - 3, 3, 2, y, 3, 'dgray'); v.box(x + 1, z - 2, 1, 1, y + 3, 12, 'yellow');
}

/* ================= Master-Set ================= */
export const MASTER = { id: 'autos-meister', n: 'Feuerwache Stadtmitte', o: 'Master-Set · Feuerwache, Werkstatt & Tankstelle',
  f: 'Wenn der Alarm kommt, sind Feuerwehrleute in weniger als einer Minute aus dem Aufenthaltsraum unten in der Halle – über die Rutschstange geht es schneller als über jede Treppe!',
  master: true, b() {
    const v = V(), W = 60, D = 46;
    /* ---------- Boden: Straße, Gehweg, Vorplätze, Grünstreifen ---------- */
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      let c;
      if (z <= 7) c = z === 0 ? 'lgray' : (z === 4 && x % 4 < 2) ? 'white' : 'dgray';
      else if (z <= 10) c = z === 8 ? 'lgray' : (Math.floor(x / 2) + z) % 2 ? 'lgray' : 'white';
      else if (z <= 27) c = x <= 29 ? ((x === 1 || x === 10 || x === 19) && z >= 12 ? 'yellow' : 'lgray') : x <= 46 ? (x === 33 || x === 44 ? 'yellow' : 'dgray') : 'lgray';
      else c = x === 29 || x === 30 || x === 46 ? 'green' : 'dgray';
      v.set(x, 0, z, c);
    }
    // Zebrastreifen
    for (let x = 41; x <= 44; x++) for (let z = 1; z <= 7; z++) if (z % 2) v.set(x, 0, z, 'white');

    /* ---------- Feuerwache (x 0–28): Halle mit 2 Toren, Büro/Leitstelle, Obergeschoss, Schlauchturm; Rückseite offen ---------- */
    const FZ = 28, FX1 = 28;
    // Erdgeschoss-Mauern
    for (let y = 1; y <= 18; y++) {
      for (let x = 0; x <= FX1; x++) {
        const door = ((x >= 2 && x <= 9) || (x >= 11 && x <= 18)) && y <= 15;
        if (!door) v.set(x, y, FZ, y >= 16 && x >= 1 && x <= 19 ? 'dred' : 'red');
      }
      for (let z = FZ; z <= 45; z++) { v.set(0, y, z, 'red'); v.set(FX1, y, z, 'red'); if (z > FZ && !(z >= 40 && z <= 41 && y <= 8)) v.set(20, y, z, 'white'); }
      v.set(10, y, 45, 'red'); v.set(10, y, 37, 'red'); v.set(21, y, 35, 'white');
    }
    for (const [x0, n] of [[3, 1], [12, 2]]) { // Tornummern
      for (let k = 0; k < 2; k++) v.set(x0 + 2 + (n === 2 ? 1 : 0), 16 + k, FZ, 'white');
      if (n === 2) { v.set(x0 + 2, 17, FZ, 'white'); v.set(x0 + 4, 16, FZ, 'white'); }
    }
    // Hallenboden, Spinde, Schlauchrollen, Rutschstange, Dalmatiner
    for (let x = 1; x <= 19; x++) for (let z = FZ + 1; z <= 45; z++) v.set(x, 0, z, (x === 10) ? 'yellow' : 'lgray');
    for (let z = 31; z <= 43; z++) for (let y = 1; y <= 10; y++) v.set(1, y, z, z % 3 === 1 ? 'dred' : y >= 5 && y <= 8 ? 'yellow' : 'red');
    for (let z = 32; z <= 43; z += 3) v.part('round', 1, z, 11, 'white', { w: 1, d: 1, h: 1, free: true });
    for (let k = 0; k < 3; k++) v.part('round', 3, 43, 1 + k, k % 2 ? 'white' : 'dgray', { w: 2, d: 2, h: 1, free: true });
    v.part('round', 5, 43, 1, 'dgray', { w: 2, d: 2, h: 1, free: true });
    v.part('bar', 19, 44, 1, 'silver', { h: 33, free: true });
    v.box(18, 44, 2, 2, 0, 1, 'black');
    F(v, 16, 44, 1, 'dblue', 'dblue', 'white', { outfit: 6, hat: 2, acc: 'yellow', mouth: 2, r: 0 });
    { const dx = 5, dz = 35; v.box(dx, dz, 1, 4, 1, 3, 'white'); v.set(dx, 2, dz + 1, 'black'); v.set(dx, 3, dz + 3, 'black'); v.box(dx, dz, 1, 1, 4, 2, 'white'); v.set(dx, 5, dz, 'black'); v.box(dx, dz + 3, 1, 1, 4, 1, 'white'); }
    fireEngine(v, 12, 30, 1);
    // Büro / Leitstelle (x 21–27)
    for (let x = 21; x <= 27; x++) for (let z = FZ + 1; z <= 45; z++) v.set(x, 0, z, (x + z) % 2 ? 'tan' : 'nougat');
    v.box(25, 37, 2, 4, 1, 4, 'white'); v.box(25, 37, 2, 4, 5, 1, 'lgray');
    v.box(23, 38, 1, 2, 1, 3, 'black'); v.box(22, 38, 1, 2, 1, 8, 'black');
    F(v, 23, 38, 4, 'white', 'dblue', 'dbrown', { seat: true, outfit: 1, acc: 'red', mouth: 0, r: 3 });
    for (let z = 36; z <= 42; z++) for (let y = 1; y <= 12; y++) v.set(27, y, z, y >= 6 && y <= 10 && z >= 37 && z <= 41 ? (z === 39 ? 'black' : y === 8 ? 'tgreen' : 'tblue') : 'black');
    v.part('tile', 25, 38, 6, 'black', { w: 1, d: 2, h: 1, free: true });
    v.part('plate', 26, 39, 6, 'red', { w: 1, d: 2, h: 1, free: true }); v.part('round', 26, 39, 7, 'white', { w: 1, d: 1, h: 1, free: true }); // Mini-Rennwagen
    for (let z = 34; z <= 38; z++) for (let y = 6; y <= 11; y++) v.set(20, y, z, y === 6 || y === 11 || z === 34 || z === 38 ? 'dbrown' : (z * 3 + y) % 5 ? 'lime' : 'sky');
    v.part('round', 21, 44, 1, 'nougat', { w: 1, d: 1, h: 3, free: true }); v.part('plant', 21, 44, 4, 'green', { w: 1, d: 1, h: 2, free: true });
    v.part('round', 26, 44, 1, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('round', 26, 44, 4, 'tblue', { w: 1, d: 1, h: 3, free: true });
    F(v, 22, 34, 1, 'blue', 'dblue', 'black', { outfit: 1, acc: 'white', mouth: 1, r: 0 });
    // Decke / Obergeschoss-Boden (weiß, mit Loch für die Rutschstange)
    v.box(0, FZ, 29, 18, 19, 1, 'white'); v.set(19, 19, 44, null);
    for (let x = 23; x <= 26; x++) for (let z = 29; z <= 32; z++) { v.set(x, 19, z, null); v.set(x, 35, z, null); }
    // Obergeschoss-Mauern mit Fenstern
    for (let y = 20; y <= 34; y++) {
      for (let x = 0; x <= FX1; x++) v.set(x, y, FZ, 'red');
      for (let z = FZ; z <= 45; z++) { v.set(0, y, z, 'red'); v.set(FX1, y, z, 'red'); if (z > FZ && !(z >= 40 && z <= 41 && y <= 27)) { v.set(12, y, z, 'white'); v.set(21, y, z, 'white'); } }
    }
    for (const x of [2, 5, 8, 14, 17]) v.part('window', x, FZ, 24, 'white', { w: 2, d: 1, h: 6, c2: 'tclear' });
    for (const z of [36, 42]) v.part('window', FX1, z, 24, 'white', { w: 2, d: 1, h: 6, r: 1, c2: 'tclear' });
    for (const z of [30, 43]) v.part('window', 0, z, 24, 'white', { w: 2, d: 1, h: 6, r: 1, c2: 'tclear' });
    for (const z of [33, 37, 41]) v.part('window', 0, z, 11, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
    v.part('window', FX1, 34, 5, 'white', { w: 2, d: 1, h: 6, r: 1, c2: 'tclear' });
    // Wappen der Feuerwehr an der Seitenwand
    for (let z = 39; z <= 43; z++) for (let y = 6; y <= 12; y++) { const d = Math.abs(z - 41) + Math.abs(y - 9) * 0.7; if (d <= 2.6) v.set(FX1, y, z, d <= 1.2 ? 'yellow' : 'white'); }
    v.box(0, FZ, 29, 18, 35, 1, 'lgray'); for (let x = 23; x <= 26; x++) for (let z = 29; z <= 32; z++) v.set(x, 35, z, null);
    for (let x = 0; x <= FX1; x++) for (let z = FZ; z <= 45; z++) if (x === 0 || x === FX1 || z === FZ) v.set(x, 36, z, 'white');
    // Aufenthaltsraum: Sofa, Fernseher, Tisch, Feuerwehrleute
    const U = 20;
    v.box(1, 35, 1, 7, U, 4, 'brown'); v.box(1, 36, 1, 5, U + 4, 5, 'black'); for (let z = 37; z <= 39; z++) for (let y = U + 5; y <= U + 7; y++) v.set(1, y, z, 'tblue');
    v.box(7, 35, 1, 7, U, 2, 'red'); v.box(8, 35, 1, 7, U, 6, 'red'); v.box(7, 34, 2, 1, U, 4, 'dred'); v.box(7, 42, 2, 1, U, 4, 'dred');
    F(v, 7, 36, U + 2, 'dblue', 'dblue', 'dbrown', { seat: true, outfit: 6, acc: 'yellow', mouth: 2, r: 1 });
    F(v, 7, 39, U + 2, 'red', 'dblue', 'orange', { seat: true, bottom: 0, mouth: 1, r: 1 });
    v.box(4, 37, 2, 3, U, 2, 'brown'); v.part('round', 4, 37, U + 2, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 5, 39, U + 2, 'orange', { w: 1, d: 1, h: 1, free: true });
    for (let x = 3; x <= 6; x++) for (let z = 35; z <= 41; z++) if (!(x >= 4 && x <= 5 && z >= 37 && z <= 39)) v.set(x, U, z, (x + z) % 2 ? 'sblue' : 'white');
    v.part('roomlamp', 10, 35, U, 'black', { w: 1, d: 1, h: 7, c2: 'lyellow' });
    // Küche: Zeile mit Herd und Spüle, Kühlschrank, Esstisch, Kaffeemaschine
    v.box(13, 29, 7, 2, U, 3, 'white'); v.box(13, 29, 7, 2, U + 3, 1, 'lgray');
    v.box(15, 29, 2, 2, U + 3, 1, 'black'); v.set(18, U + 3, 30, 'silver');
    v.box(19, 32, 1, 2, U, 12, 'white'); for (let y = U + 3; y <= U + 9; y += 6) v.set(19, y, 32, 'silver');
    v.box(13, 29, 1, 1, U + 4, 3, 'black'); v.set(13, U + 5, 29, 'tred');
    for (const [x, z] of [[14, 37], [17, 37], [14, 39], [17, 39]]) v.box(x, z, 1, 1, U, 4, 'dbrown');
    v.box(14, 37, 4, 3, U + 4, 1, 'white');
    for (const z of [36, 40]) v.box(14, z, 4, 1, U, 2, 'brown');
    F(v, 14, 36, U + 2, 'dblue', 'dblue', 'black', { seat: true, outfit: 6, acc: 'yellow', mouth: 0, r: 0 });
    F(v, 16, 40, U + 2, 'white', 'dblue', 'yellow', { seat: true, mouth: 2, r: 2 });
    for (const [x, z, c, h] of [[15, 38, 'nougat', 1], [16, 37, 'red', 1], [17, 38, 'yellow', 1], [14, 39, 'white', 2]]) v.part('round', x, z, U + 5, c, { w: 1, d: 1, h, free: true });
    F(v, 16, 32, U, 'white', 'dgray', 'white', { hat: 3, outfit: 3, acc: 'red', mouth: 1, r: 2 });
    // Schlafraum (über dem Büro): Etagenbetten
    for (const z of [36, 41]) {
      v.box(22, z, 4, 3, U, 2, 'red'); v.box(22, z, 4, 3, U + 2, 1, 'white'); v.box(23, z, 3, 3, U + 3, 1, 'blue');
      for (const x of [22, 25]) for (const zz of [z, z + 2]) { v.set(x, U + 3, zz, 'red'); for (let k = 0; k < 2; k++) v.part('round', x, zz, U + 4 + k * 3, 'red', { w: 1, d: 1, h: 3, free: true }); }
      v.box(22, z, 4, 3, U + 10, 1, 'red'); v.box(22, z, 4, 3, U + 11, 1, 'white'); v.box(23, z, 3, 3, U + 12, 1, 'blue');
    }
    v.box(26, 44, 1, 1, U, 9, 'lgray');
    // Schlauchturm mit Uhr, Sirene und Fahne
    const TY = 64;
    for (let y = 1; y <= TY; y++) for (let x = 22; x <= 27; x++) for (let z = 28; z <= 33; z++) {
      if (!(x === 22 || x === 27 || z === 28 || z === 33)) continue;
      if (y >= 2 && y <= 8 && z === 28 && x >= 24 && x <= 25) continue;
      if (y <= 19 && z > 28 && z < 33 && (x === 22 || x === 27) && false) continue;
      let c = (y - 1) % 12 >= 10 ? 'white' : 'red';
      if (y > 36 && (y - 1) % 12 >= 4 && (y - 1) % 12 <= 7 && ((z === 28 || z === 33) ? x >= 24 && x <= 25 : z >= 30 && z <= 31)) c = 'black';
      v.set(x, y, z, c);
    }
    v.part('door', 24, 28, 1, 'red', { w: 2, d: 1, h: 7, c2: 'white' }); v.set(24, 8, 28, 'red'); v.set(25, 8, 28, 'red');
    for (let x = 22; x <= 27; x++) for (let y = 50; y <= 55; y++) { const dx = x - 24.5, dy = (y - 52.5) * 0.55; if (dx * dx + dy * dy <= 6.5) v.set(x, y, 28, (x === 24 && y >= 52 && y <= 54) || (y === 52 && x === 25) ? 'black' : 'white'); }
    v.box(22, 28, 6, 6, TY + 1, 1, 'white');
    for (let x = 22; x <= 27; x++) for (let z = 28; z <= 33; z++) if ((x === 22 || x === 27 || z === 28 || z === 33) && (x + z) % 2 === 0) v.box(x, z, 1, 1, TY + 2, 2, 'red');
    v.part('round', 24, 30, TY + 2, 'silver', { w: 2, d: 2, h: 3, free: true }); v.part('cone', 24, 30, TY + 5, 'red', { w: 2, d: 2, h: 2, free: true });
    v.part('flag', 26, 32, TY + 2, 'red', { w: 1, d: 1, h: 10, free: true });
    // Dach: Sirene, Antenne, Lüfter, Katze
    v.part('round', 4, 31, 36, 'silver', { w: 2, d: 2, h: 3, free: true }); v.part('cone', 4, 31, 39, 'dgray', { w: 2, d: 2, h: 2, free: true });
    for (let k = 0; k < 4; k++) v.part('round', 16, 43, 36 + k * 3, 'lgray', { w: 1, d: 1, h: 3, free: true }); v.part('round', 16, 43, 48, 'tred', { w: 1, d: 1, h: 1, free: true });
    v.box(10, 38, 4, 3, 36, 4, 'lgray'); v.box(11, 39, 2, 1, 40, 1, 'dgray');
    // Solaranlage auf dem Dach
    for (const z of [30, 33]) for (const x0 of [8, 14]) { v.box(x0, z, 5, 2, 36, 1, 'lgray'); v.box(x0, z, 5, 1, 37, 1, 'lgray'); v.box(x0, z, 5, 2, 38, 1, 'dblue'); }
    for (let x = 1; x <= 27; x++) for (const z of [44]) if (x % 2) v.box(x, z, 1, 1, 36, 2, 'white');
    F(v, 2, 43, 36, 'dblue', 'dblue', 'white', { outfit: 6, hat: 2, acc: 'yellow', mouth: 3, r: 0 });

    /* ---------- Werkstatt (x 31–45): Hebebühne mit Oldtimer, Werkzeugwand, Reifen, Werkbank ---------- */
    {
      const WZ = 28, X0 = 31, X1 = 45, H = 21;
      for (let y = 1; y <= H; y++) {
        for (let x = X0; x <= X1; x++) { const door = x >= 33 && x <= 43 && y <= 15; if (!door) v.set(x, y, WZ, y >= 16 && y <= 20 && x >= 33 && x <= 43 ? (y === 16 || y === 20 ? 'blue' : (x + y) % 4 === 0 ? 'red' : 'white') : y === H ? 'blue' : 'lgray'); }
        for (let z = WZ; z <= 45; z++) { v.set(X0, y, z, y === H ? 'blue' : 'lgray'); v.set(X1, y, z, y === H ? 'blue' : 'lgray'); }
      }
      for (const z of [34, 40]) v.part('window', X1, z, 6, 'white', { w: 2, d: 1, h: 6, r: 1, c2: 'tclear' });
      for (const x of [38]) v.box(x, 45, 1, 1, 1, H, 'lgray');
      v.box(X0, WZ, X1 - X0 + 1, 18, H + 1, 1, 'dgray');
      // Dachschild mit Schraubenschlüssel, Oberlichter
      for (const x of [34, 42]) v.box(x, 29, 1, 1, H + 2, 4, 'dgray');
      for (let x = 33; x <= 43; x++) for (let y = H + 6; y <= H + 11; y++) { const wr = (y === H + 8 || y === H + 9) && x >= 35 && x <= 41 || ((x === 35 || x === 41) && y >= H + 7 && y <= H + 10); v.set(x, y, 29, y === H + 6 || y === H + 11 ? 'blue' : wr ? 'dgray' : 'yellow'); }
      for (const [x0, z0] of [[34, 35], [39, 35], [34, 40], [39, 40]]) { v.box(x0, z0, 3, 3, H + 2, 1, 'lgray'); v.box(x0, z0, 3, 3, H + 3, 1, 'tblue'); }
      for (let x = X0; x <= X1; x++) for (let z = WZ; z <= 45; z++) if (x === X0 || x === X1 || z === WZ) v.set(x, H + 2, z, 'blue');
      for (let x = 32; x <= 44; x++) for (let z = 29; z <= 45; z++) v.set(x, 0, z, (x === 36 || x === 39) && z >= 31 && z <= 44 ? 'yellow' : 'dgray');
      // Hebebühne (4 Säulen, 2 Fahrschienen) mit Oldtimer
      for (const [x, z] of [[33, 31], [42, 31], [33, 44], [42, 44]]) v.box(x, z, 1, 1, 1, 12, 'dgray');
      for (const z of [31, 44]) v.box(33, z, 10, 1, 8, 1, 'dgray');
      for (const x of [34, 40]) v.box(x, 31, 2, 14, 9, 1, 'yellow');
      oldtimer(v, 35, 33, 10);
      F(v, 37, 38, 1, 'blue', 'blue', 'dbrown', { outfit: 5, hat: 1, acc: 'blue', mouth: 3, r: 0 });
      // Werkzeugwand
      for (let z = 30; z <= 42; z++) for (let y = 1; y <= 14; y++) { const t = (z * 7 + y * 3) % 11; v.set(32, y, z, y <= 4 ? 'red' : y === 14 ? 'dbrown' : t === 0 ? 'silver' : t === 3 ? 'red' : t === 6 ? 'black' : t === 8 ? 'blue' : 'tan'); }
      // Werkbank, Reifenstapel, Ölfässer, Mechanikerin
      v.box(43, 35, 2, 4, 1, 4, 'dbrown'); v.box(43, 35, 2, 4, 5, 1, 'lgray'); v.box(43, 36, 1, 1, 6, 2, 'dgray');
      for (let k = 0; k < 4; k++) v.part('round', 43, 41, 1 + k * 3, 'black', { w: 2, d: 2, h: 3, free: true });
      v.part('barrel', 43, 44, 1, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('barrel', 44, 44, 1, 'blue', { w: 1, d: 1, h: 3, free: true });
      F(v, 38, 29, 1, 'blue', 'blue', 'orange', { outfit: 5, acc: 'blue', mouth: 2, r: 2 });
      v.part('round', 34, 45, 1, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('round', 34, 45, 4, 'black', { w: 1, d: 1, h: 1, free: true });
    }

    /* ---------- Tankstelle (x 47–59): Dach mit Zapfsäulen, Shop mit Kasse und Regalen ---------- */
    {
      for (const x of [49, 56]) for (let k = 0; k < 5; k++) v.part('round', x, 18, 1 + k * 3, 'white', { w: 2, d: 2, h: 3, free: true });
      v.box(47, 13, 13, 12, 16, 1, 'white'); v.box(47, 13, 13, 12, 17, 1, 'lgray');
      for (let x = 47; x <= 59; x++) for (let z = 13; z <= 24; z++) if (x === 47 || x === 59 || z === 13 || z === 24) { v.set(x, 18, z, 'red'); v.set(x, 19, z, z === 13 && x % 3 === 0 ? 'yellow' : 'white'); }
      v.box(52, 14, 3, 10, 1, 1, 'lgray'); v.box(52, 14, 3, 10, 2, 1, 'yellow');
      for (const z of [15, 20]) {
        v.box(53, z, 1, 3, 3, 7, 'white'); v.box(53, z, 1, 3, 10, 2, 'red');
        v.set(53, 7, z + 1, 'tblue'); v.set(53, 6, z + 1, 'black');
        v.part('bar', 52, z + 1, 3, 'black', { h: 5, free: true }); v.part('bar', 54, z + 1, 3, 'black', { h: 5, free: true });
      }
      F(v, 50, 21, 1, 'yellow', 'dblue', 'dbrown', { mouth: 0, r: 3 });
      // Katze auf dem Tankstellendach (der Feuerwehrmann unten schaut besorgt)
      v.box(57, 13, 2, 1, 20, 2, 'orange'); v.box(57, 13, 1, 1, 22, 2, 'orange'); v.set(57, 23, 13, 'black');
      // Shop
      const SZ = 30;
      for (let y = 1; y <= 15; y++) {
        for (let x = 48; x <= 59; x++) { const door = x >= 52 && x <= 53 && y <= 7; if (!door) v.set(x, y, SZ, y <= 1 || y >= 12 ? (y === 13 ? 'red' : 'white') : x === 48 || x === 59 || x === 51 || x === 54 ? 'white' : 'tclear'); }
        for (let z = SZ; z <= 45; z++) { v.set(48, y, z, y >= 4 && y <= 10 && z >= 32 && z <= 43 ? 'tclear' : y === 13 ? 'red' : 'white'); v.set(59, y, z, y === 13 ? 'red' : 'white'); }
      }
      v.box(48, SZ, 12, 16, 16, 1, 'lgray');
      v.box(51, 38, 3, 3, 17, 3, 'lgray'); v.box(52, 39, 1, 1, 20, 1, 'dgray'); v.box(55, 41, 2, 2, 17, 2, 'white');
      for (let x = 48; x <= 59; x++) for (let y = 17; y <= 19; y++) v.set(x, y, SZ, y === 18 ? (x % 4 < 2 ? 'red' : 'yellow') : 'white');
      for (let x = 49; x <= 58; x++) for (let z = SZ + 1; z <= 45; z++) v.set(x, 0, z, (x + z) % 2 ? 'white' : 'lgray');
      v.box(55, 32, 3, 2, 1, 4, 'red'); v.box(55, 32, 3, 2, 5, 1, 'white'); v.box(57, 32, 1, 1, 6, 2, 'black'); v.set(57, 7, 32, 'tgreen');
      F(v, 56, 35, 1, 'red', 'dgray', 'black', { outfit: 3, acc: 'white', mouth: 1, r: 2 });
      for (const z of [37, 41]) for (let x = 50; x <= 54; x++) for (let y = 1; y <= 9; y++) v.set(x, y, z, y % 3 === 0 ? 'white' : ['red', 'yellow', 'lime', 'blue', 'orange', 'dpink'][(x + y + z) % 6]);
      for (let z = 37; z <= 44; z++) for (let y = 1; y <= 11; y++) v.set(58, y, z, y === 1 || y === 11 || z === 37 || z === 44 ? 'white' : y % 3 === 0 ? 'white' : 'tblue');
      F(v, 51, 39, 1, 'lime', 'blue', 'yellow', { mouth: 2, bottom: 1, r: 1 });
      v.part('round', 50, 33, 1, 'black', { w: 1, d: 1, h: 3, free: true }); v.part('round', 50, 33, 4, 'tred', { w: 1, d: 1, h: 1, free: true });
      // Preis-Mast
      for (let k = 0; k < 7; k++) v.part('round', 57, 27, 1 + k * 3, 'lgray', { w: 1, d: 1, h: 3, free: true });
      for (let x = 56; x <= 58; x++) for (let y = 22; y <= 30; y++) v.set(x, y, 27, y === 22 || y === 30 ? 'red' : y % 3 === 1 ? 'white' : (x === 57 ? 'yellow' : 'black'));
    }

    /* ---------- Fahrzeuge ---------- */
    ladderTruck(v, 3, 11, 1);
    policeCar(v, 22, 13, 1);
    towTruck(v, 35, 10, 1);

    /* ---------- Straße und Gehweg: Ampel, Bushaltestelle, Eiswagen, Baustelle mit Bagger, Laternen, Bäume ---------- */
    {
      for (const x of [12, 40]) v.part('lamp', x, 9, 1, 'black', { h: 13, free: true });
      // Ampel
      for (let k = 0; k < 4; k++) v.part('round', 45, 9, 1 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true });
      v.box(45, 9, 1, 1, 13, 5, 'black'); v.set(45, 17, 9, 'tred'); v.set(45, 15, 9, 'tyellow'); v.set(45, 14, 9, 'tgreen');
      // Bushaltestelle mit Mini-Bus-Schild
      v.box(14, 9, 6, 1, 1, 1, 'lgray');
      for (const x of [14, 19]) v.box(x, 10, 1, 1, 1, 11, 'dgray');
      for (let x = 15; x <= 18; x++) for (let y = 1; y <= 10; y++) v.set(x, y, 10, y <= 1 ? 'dgray' : 'tclear');
      v.box(14, 9, 6, 2, 12, 1, 'dgray');
      v.box(15, 9, 3, 1, 2, 2, 'brown');
      F(v, 15, 9, 4, 'purple', 'black', 'white', { seat: true, mouth: 0, r: 2 });
      for (let k = 0; k < 4; k++) v.part('round', 21, 10, 1 + k * 3, 'silver', { w: 1, d: 1, h: 3, free: true });
      v.box(20, 10, 3, 1, 13, 3, 'yellow'); v.set(21, 14, 10, 'dgreen');
      // Mini-Bus-Modell im Schaukasten
      v.box(16, 10, 2, 1, 13, 1, 'yellow');
      // Eiswagen (Cameo)
      v.sub('Eiswagen', () => { axle(v, 27, 9, 1, 3, 'white', 'dgray', 0); });
      v.box(27, 9, 3, 2, 4, 3, 'white'); v.box(27, 9, 3, 2, 7, 1, 'pink');
      for (const [x, c] of [[27, 'pink'], [28, 'lyellow'], [29, 'nougat']]) v.part('round', x, 9, 8, c, { w: 1, d: 1, h: 1, free: true });
      v.part('round', 29, 10, 8, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('umbrella', 27.5, 8.5, 11, 'pink', { w: 4, d: 4, h: 3, c2: 'white', free: true });
      F(v, 31, 9, 1, 'white', 'pink', 'brown', { hat: 3, outfit: 3, acc: 'pink', mouth: 2, r: 1 });
      F(v, 25, 8, 1, 'orange', 'blue', 'yellow', { mouth: 2, r: 3 });
      // Hydrant, Mülleimer, Bänke
      v.part('round', 21, 26, 1, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('dome', 21, 26, 4, 'red', { w: 1, d: 1, h: 1, free: true });
      v.part('round', 46, 26, 1, 'dgreen', { w: 1, d: 1, h: 3, free: true }); v.part('round', 46, 26, 4, 'black', { w: 1, d: 1, h: 1, free: true });
      // Baustelle mit Mini-Bagger (Cameo „Bagger Max“) und Leitkegeln
      bagger(v, 52, 3, 1);
      for (const [x, z] of [[49, 1], [49, 6], [59, 1], [59, 7], [50, 7]]) { v.part('round', x, z, 1, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('cone', x, z, 2, 'orange', { w: 1, d: 1, h: 3, free: true }); }
      for (let x = 50; x <= 51; x++) for (let z = 1; z <= 2; z++) v.set(x, 0, z, 'dtan');
      F(v, 49, 3, 1, 'orange', 'dblue', 'white', { hat: 2, outfit: 6, acc: 'white', mouth: 1, r: 3 });
      // Bäume auf dem Grünstreifen
      for (const [x, z] of [[29, 34], [29, 41], [46, 36]]) {
        for (let k = 0; k < 4; k++) v.part('round', x, z, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3, free: true });
        for (const [dy, d, c] of [[13, 3, 'green'], [14, 4, 'dgreen'], [15, 3, 'green'], [16, 2, 'lime']]) v.part('leaf', x + 0.5 - d / 2, z + 0.5 - d / 2, dy, c, { w: d, d, h: 1, free: true });
      }
      F(v, 29, 17, 1, 'blue', 'dblue', 'dblue', { outfit: 9, hat: 1, acc: 'dblue', mouth: 0, r: 3 });
      F(v, 55, 26, 1, 'dblue', 'dblue', 'red', { outfit: 6, hat: 2, acc: 'yellow', mouth: 3, r: 0 });
    }
    return fin(v, (x, y, z, c) => !(y === 0 && c === 'green') && !(y === 19 && x <= 11));
  } };
