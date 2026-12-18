// Master-Set der Serie 'newyork': Manhattan-Straßenecke – Diner, Brownstone und Backstein-Mietshaus mit Feuertreppe,
// U-Bahn-Eingang, Taxi, Hot-Dog-Wagen, Hydrant, Wasserturm und Dachterrasse. Innenausbau: Diner (Theke, Hocker, Sitznischen,
// Küche) und 7 Wohnungen/Läden auf 4 Etagen – Rückseite offen wie ein Puppenhaus.
import { V, wheel, fig, tree } from '../kit.js';

/* ================= Hilfen ================= */
const HS = (i, j, s = 0) => { const x = Math.sin(i * 12.9898 + j * 78.233 + s * 37.719) * 43758.5453; return x - Math.floor(x); };
function fin(v, pred) {
  const tops = new Set();
  for (const p of v.parts) { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; for (let x = Math.floor(p.x + 0.05); x < Math.ceil(p.x + fw - 0.05); x++) for (let z = Math.floor(p.z + 0.05); z < Math.ceil(p.z + fd - 0.05); z++) tops.add(v.k(x, Math.round(p.y) - 1, z)); }
  const dec = (k) => { const z = (k % 2048) - 1024, r = (k - (k % 2048)) / 2048, y = (r % 2048) - 1024, x = (r - (r % 2048)) / 2048 - 1024; return [x, y, z]; };
  if (pred) for (const [k, c] of v.cells) {
    const [x, y, z] = dec(k); if (v.get(x, y + 1, z) || tops.has(k) || !pred(x, y, z, c)) continue;
    if (y > 0 && (!v.get(x, y - 1, z) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => v.get(x + a, y, z + b) && !v.get(x + a, y - 1, z + b)))) continue;
    v.tile.add(k);
  }
  for (const k of [...v.tile]) { const [x, y, z] = dec(k); if (!v.cells.has(k) || v.get(x, y + 1, z) || tops.has(k)) v.tile.delete(k); }
  return v;
}
/** Figur. r: 2 = Blick nach vorn (-z), 0 = nach hinten (+z), 3 = nach +x, 1 = nach -x */
function fg(v, x, z, y, shirt, legs, hair, o = {}) { return fig(v, x, z, y, shirt, legs, hair || 'none', { r: 2, ...o }); }
/** Sitz mit Blick nach +z (Lehne bei z-1) */
function seatB(v, x, z, y, c, h = 2, back = 5) { v.box(x, z, 2, 1, y, h, c); if (back) v.box(x, z - 1, 2, 1, y, h + back, c); v.seatArea(x, z, 2, 1, y + h); return y + h; }
/** Sitz mit Blick nach +x (dir 1, Lehne bei x-1) oder -x (dir -1, Lehne bei x+1); 1×2 */
function seatX(v, x, z, y, c, dir = 1, h = 2, back = 5) { v.box(x, z, 1, 2, y, h, c); if (back) v.box(x - dir, z, 1, 2, y, h + back, c); v.seatArea(x, z, 1, 2, y + h); return y + h; }
function table(v, x, z, y, w, d, c = 'brown', leg = 'dbrown', lh = 3) { for (const [a, b] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) v.box(x + a, z + b, 1, 1, y, lh, leg); v.box(x, z, w, d, y + lh, 1, c); return y + lh + 1; }
/** Bild an einer Wand bei x (Wand entlang z): Zellen der Wand selbst einfärben */
function picX(v, x, z, y, w, h, frame, fill) { for (let j = 0; j < w; j++) for (let k = 0; k < h; k++) v.set(x, y + k, z + j, j === 0 || k === 0 || j === w - 1 || k === h - 1 ? frame : typeof fill === 'function' ? fill(j, k) : fill); }
function pigeon(v, x, z, y) { v.box(x, z, 1, 1, y, 1, 'lgray'); v.box(x, z, 1, 1, y + 1, 1, 'dgray'); return v; }
/** NYC-Hydrant (Cameo) */
function hydrant(v, x, z, y) {
  v.part('round', x, z, y, 'red', { w: 2, d: 2, h: 1, free: true });
  v.part('round', x + 0.5, z + 0.5, y + 1, 'red', { w: 1, d: 1, h: 3, free: true });
  v.part('round', x, z, y + 4, 'red', { w: 2, d: 2, h: 1, free: true });
  v.part('round', x + 0.5, z + 0.5, y + 5, 'red', { w: 1, d: 1, h: 1, free: true });
  v.part('dome', x + 0.5, z + 0.5, y + 6, 'red', { w: 1, d: 1, h: 1, free: true });
}
/** Achse mit zwei Rädern quer (wie in den Serien-Sets) */
function axle(v, x, z, y, w, hub = 'lgray', c = 'dgray', s = 0) {
  wheel(v, x - 0.9, z, y, hub, { s }); wheel(v, x + w - 0.1, z, y, hub, { s });
  for (const yy of [y + 1, y + 2]) { let i = 0; while (i < w) { const L = [8, 6, 4, 3, 2, 1].find((n) => n <= w - i); v.part('plate', x + i, z, yy, c, { w: L, d: 2, h: 1, free: true }); i += L; } }
  return y + 3;
}
/** Taxi (Cameo der Serie) bzw. Limousine entlang z, Front = kleines z: Achsen, Fahrgestell, Karosserie, Scheiben, Dach */
function taxi(v, x, z, y, W, L, body, cab = true) {
  v.sub('Fahrgestell', () => { axle(v, x, z + 2, y, W, 'silver', 'dgray', 1); axle(v, x, z + L - 4, y, W, 'silver', 'dgray', 1); });
  v.box(x, z, W, L, y + 3, 1, 'black'); v.box(x, z, W, 1, y + 4, 1, 'silver'); v.box(x, z + L - 1, W, 1, y + 4, 1, 'silver');
  for (let j = 1; j < L - 1; j++) for (let i = 0; i < W; i++) {
    const arch = (i === 0 || i === W - 1) && (j >= 1 && j <= 4 || j >= L - 5 && j <= L - 2);
    if (arch) { v.set(x + i, y + 4, z + j, 'black'); v.box(x + i, z + j, 1, 1, y + 5, 2, body); continue; }
    v.box(x + i, z + j, 1, 1, y + 4, 3, body);
  }
  if (cab) for (let j = 5; j < L - 5; j++) for (const i of [0, W - 1]) v.set(x + i, y + 5, z + j, (j % 2) ? 'black' : 'white');
  v.box(x + 1, z, W - 2, 1, y + 5, 1, 'black'); v.set(x, y + 5, z, 'tyellow'); v.set(x + W - 1, y + 5, z, 'tyellow');
  v.box(x, z + L - 1, W, 1, y + 5, 2, body); v.set(x, y + 5, z + L - 1, 'tred'); v.set(x + W - 1, y + 5, z + L - 1, 'tred');
  v.box(x, z, W, 4, y + 7, 1, body); v.smooth(x, z, W, 4, y + 7);
  v.box(x, z + L - 3, W, 3, y + 7, 1, body); v.smooth(x, z + L - 3, W, 3, y + 7);
  for (let i = 0; i < W; i++) v.part('slope', x + i, z + 4, y + 7, 'tclear', { w: 1, d: 2, r: 0 });
  for (let j = 6; j < L - 3; j++) for (const i of [0, W - 1]) v.box(x + i, z + j, 1, 1, y + 7, 3, j === 8 ? body : 'tclear');
  v.box(x + 1, z + 6, W - 2, L - 9, y + 7, 2, 'black');
  v.box(x, z + L - 4, W, 1, y + 7, 3, 'tclear');
  v.box(x, z + 6, W, L - 9, y + 10, 1, body); if (!cab) v.smooth(x, z + 6, W, L - 9, y + 10);
  v.box(x, z + 5, W, 1, y + 10, 1, body);
  if (cab) { v.box(x + 1, z + 7, 3, 1, y + 11, 1, 'white'); v.box(x + 1, z + 7, 3, 1, y + 12, 1, 'tyellow'); }
}
/** Buchstaben 3×5 für Leuchtschrift */
const FONT = { E: ['###', '#..', '##.', '#..', '###'], A: ['.#.', '#.#', '###', '#.#', '#.#'], T: ['###', '.#.', '.#.', '.#.', '.#.'], P: ['##.', '#.#', '##.', '#..', '#..'], I: ['###', '.#.', '.#.', '.#.', '###'], Z: ['###', '..#', '.#.', '#..', '###'] };
/** Schrift, die von vorn (-z) lesbar ist: läuft in -x-Richtung (x = rechter Rand von vorn gesehen links) */
function word(v, txt, x, z, y, c, ph = 2) { const L = txt.length * 4 - 2; [...txt].forEach((ch, n) => FONT[ch].forEach((row, r) => [...row].forEach((q, i) => { if (q === '#') for (let k = 0; k < ph; k++) v.set(x + L - (n * 4 + i), y + (4 - r) * ph + k, z, c); }))); }

/* ================= Master-Set ================= */
export const MASTER = { id: 'newyork-meister', n: 'Manhattan-Straßenecke', o: 'Master-Set · Diner, Brownstone und Feuertreppe', f: 'Auf vielen Dächern in New York stehen hölzerne Wassertürme. Weil der Wasserdruck der Stadt nur für etwa sechs Stockwerke reicht, pumpt man das Wasser nach oben – von dort fließt es von allein in die Wohnungen.', master: true, b() {
  const v = V(), W = 48, D = 40;
  /* ---------- Straßen, Gehwege, Höfe ---------- */
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    const street = j < 8 || i < 8, walk = !street && (j < 13 || i < 12);
    for (let y = 0; y <= (street ? 2 : 3); y++) v.set(i, y, j, 'dgray');
    if (street) {
      let c = 'dgray';
      if (j < 8 && i >= 8 && i <= 11) c = j % 2 ? 'dgray' : 'white'; // Zebrastreifen über die Avenue
      else if (i < 8 && j >= 8 && j <= 11) c = i % 2 ? 'dgray' : 'white'; // über die Querstraße
      else if (j === 4 && i > 11) c = 'yellow';
      else if (i === 4 && j > 12) c = 'yellow';
      else if (HS(i, j, 3) > 0.94) c = 'black';
      v.set(i, 2, j, c);
    } else if (walk) {
      const curb = (j === 8 && i >= 8) || (i === 8 && j >= 8);
      v.set(i, 3, j, curb ? 'lgray' : (Math.floor(i / 2) + Math.floor(j / 2)) % 2 ? 'lgray' : 'white');
    } else v.set(i, 3, j, j >= 30 ? (HS(i, j, 5) > 0.8 ? 'dgreen' : 'green') : 'lgray');
  }
  // Gully mit Dampf auf der Avenue
  v.part('round', 30, 1, 3, 'black', { w: 2, d: 2, h: 1, free: true }); v.part('round', 30.5, 1.5, 4, 'tclear', { w: 1, d: 1, h: 3, free: true }); v.part('round', 30.5, 1.5, 7, 'white', { w: 1, d: 1, h: 2, free: true });
  /* ---------- U-Bahn-Eingang (Treppe nach unten, grünes Geländer, Kugellampen) ---------- */
  for (let j = 27; j <= 33; j++) for (const x of [9, 10]) { for (let y = 1; y <= 3; y++) v.set(x, y, j, null); const t = j === 27 ? 2 : j === 28 ? 1 : 0; for (let y = 1; y <= t; y++) v.set(x, y, j, 'lgray'); v.set(x, 0, j, t ? 'dgray' : 'black'); }
  for (let j = 27; j <= 33; j++) for (const x of [8, 11]) for (let y = 1; y <= 3; y++) v.set(x, y, j, y === 3 ? 'dgreen' : 'dgray');
  for (const x of [9, 10]) for (let y = 1; y <= 3; y++) v.set(x, y, 34, y === 3 ? 'dgreen' : 'black');
  for (let j = 27; j < 33; j += 2) for (const x of [8, 11]) v.part('fence', x, j, 4, 'dgreen', { w: 2, d: 1, h: 3, r: 1 });
  v.part('fence', 9, 34, 4, 'dgreen', { w: 2, d: 1, h: 3 });
  for (const x of [8, 11]) { for (let k = 0; k < 3; k++) v.part('round', x, 26, 4 + k * 3, 'dgreen', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, 26, 13, 'tgreen', { w: 1, d: 1, h: 2, free: true }); v.part('round', x, 26, 15, 'dgreen', { w: 1, d: 1, h: 1, free: true }); }
  v.box(8, 26, 4, 1, 16, 2, 'dgreen'); v.set(9, 17, 26, 'white'); v.set(10, 17, 26, 'white');
  // ein Fahrgast steigt die Treppe hinab
  fg(v, 9, 29, 1, 'tan', 'dblue', 'dbrown', { r: 0 });

  /* ---------- Diner an der Ecke ---------- */
  const DX0 = 12, DX1 = 26, DZ0 = 14, DZ1 = 25;
  for (let i = DX0; i <= DX1; i++) for (let j = DZ0; j <= DZ1; j++) v.set(i, 4, j, (i + j) % 2 ? 'black' : 'white');
  for (let y = 5; y <= 17; y++) {
    const band = y <= 9 ? (y === 7 ? 'silver' : 'red') : y <= 15 ? 'win' : y === 16 ? 'red' : 'silver';
    for (let i = DX0; i <= DX1; i++) { v.set(i, y, DZ0, band === 'win' ? ((i - DX0) % 3 === 0 ? 'silver' : 'tclear') : band); v.set(i, y, DZ1, y <= 15 ? (y % 3 === 0 ? 'lgray' : 'white') : band); }
    for (let j = DZ0; j <= DZ1; j++) { v.set(DX0, y, j, band === 'win' ? ((j - DZ0) % 3 === 0 ? 'silver' : 'tclear') : band); v.set(DX1, y, j, y <= 15 ? 'white' : band); }
  }
  // Graffiti-Kunst (Sonne + Welle) auf der Rückwand zum Hof
  for (let i = DX0 + 1; i < DX1; i++) for (let y = 6; y <= 14; y++) { const d = Math.hypot(i - 17, (y - 11) * 0.8); if (d < 2.2) v.set(i, y, DZ1, 'yellow'); else if (y <= 8 + Math.round(Math.sin(i * 0.9))) v.set(i, y, DZ1, i % 2 ? 'azure' : 'blue'); else if (d < 3.2 && (i + y) % 2) v.set(i, y, DZ1, 'orange'); }
  v.part('door', 18, DZ0, 5, 'silver', { w: 2, d: 1, h: 9, c2: 'red' });
  v.box(18, DZ0 - 1, 2, 1, 4, 1, 'silver');
  v.part('door', 23, DZ1, 5, 'dgray', { w: 2, d: 1, h: 8, c2: 'white' });
  // Sitznischen am Fenster: Tische hängen an der Wand, Bänke mit Lehne, Gäste
  for (const [bx, tx] of [[13, 14], [21, 22]]) {
    seatX(v, bx, 15, 5, 'dred', 1, 3, bx === 13 ? 0 : 5);
    seatX(v, tx + 2, 15, 5, 'dred', -1, 3, 5);
    for (const x of [tx, tx + 1]) for (const z of [15, 16]) v.set(x, 9, z, 'red');
    for (const x of [tx, tx + 1]) v.set(x, 9, DZ0, 'red');
  }
  fg(v, 13, 15, 8, 'azure', 'dblue', 'dbrown', { seat: true, r: 3, mouth: 2 });
  fg(v, 16, 15, 8, 'pink', 'dblue', 'yellow', { seat: true, r: 1 });
  fg(v, 24, 15, 8, 'lime', 'blue', 'orange', { seat: true, r: 1, mouth: 2 });
  v.part('round', 14, 15, 10, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 14, 15, 11, 'nougat', { w: 1, d: 1, h: 1, free: true }); v.part('round', 15, 16, 10, 'red', { w: 1, d: 1, h: 2, free: true });
  v.part('round', 22, 16, 10, 'pink', { w: 1, d: 1, h: 3, free: true }); v.part('bar', 22, 16, 13, 'red', { h: 2, free: true }); v.part('round', 23, 15, 10, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 23, 15, 11, 'yellow', { w: 1, d: 1, h: 1, free: true });
  // Theke mit überstehender Platte, Hocker, Gäste, Kuchen, Kasse
  v.box(14, 21, 11, 1, 5, 5, 'red'); for (let i = 14; i <= 24; i++) v.set(i, 7, 21, 'silver');
  v.box(14, 20, 11, 2, 10, 1, 'white');
  for (const x of [14.5, 17.5, 20.5, 23.5]) { v.part('round', x, 19, 5, 'silver', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, 19, 8, 'red', { w: 1, d: 1, h: 1, free: true }); }
  fg(v, 14, 19, 9, 'blue', 'dblue', 'black', { seat: true, r: 0, hat: 1, acc: 'red' });
  fg(v, 20, 19, 9, 'yellow', 'dgray', 'brown', { seat: true, r: 0 });
  v.part('round', 17, 20, 11, 'nougat', { w: 2, d: 2, h: 1, free: true }); v.part('rtile', 17.5, 20.5, 12, 'dred', { w: 1, d: 1, h: 1, free: true });
  v.box(23, 21, 2, 1, 11, 2, 'dgray'); v.set(23, 12, 21, 'tgreen');
  v.part('round', 15, 21, 11, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 21, 20, 11, 'white', { w: 1, d: 1, h: 2, free: true });
  // Küche: Grill mit Burgern, Kaffeemaschine, Koch, Kellnerin mit Tablett, Musikbox
  v.box(14, 23, 3, 2, 5, 5, 'black'); v.box(14, 23, 3, 2, 10, 1, 'dgray');
  for (const x of [14, 16]) v.part('round', x, 23, 11, 'dbrown', { w: 1, d: 1, h: 1, free: true });
  v.box(21, 23, 2, 2, 5, 9, 'silver'); v.set(21, 10, 23, 'tred'); v.set(22, 10, 23, 'black'); v.part('round', 21, 23, 14, 'dgray', { w: 1, d: 1, h: 2, free: true });
  fg(v, 18, 22, 5, 'white', 'dgray', 'black', { hat: 3, outfit: 3, acc: 'white', r: 2, mouth: 2 });
  fg(v, 17, 17, 5, 'dpink', 'dpink', 'red', { outfit: 3, acc: 'white', r: 3, bottom: 1 });
  v.box(13, 22, 1, 2, 5, 7, 'red'); v.set(13, 9, 22, 'torange'); v.set(13, 9, 23, 'torange'); v.box(13, 22, 1, 2, 12, 1, 'tyellow');
  // Dach (gewölbt) mit Leuchtschild EAT
  v.box(DX0, DZ0, DX1 - DX0 + 1, DZ1 - DZ0 + 1, 18, 1, 'silver');
  v.sub('Diner-Dach', () => {
    for (let i = DX0; i <= DX1; i++) { v.part('slope', i, DZ0, 19, 'lgray', { w: 1, d: 2, r: 0 }); v.part('slope', i, DZ1 - 1, 19, 'lgray', { w: 1, d: 2, r: 2 }); v.part('slope', i, DZ0 + 2, 22, 'lgray', { w: 1, d: 2, r: 0 }); v.part('slope', i, DZ1 - 3, 22, 'lgray', { w: 1, d: 2, r: 2 }); }
    v.box(DX0, DZ0 + 2, DX1 - DX0 + 1, DZ1 - DZ0 - 3, 19, 3, 'lgray'); v.box(DX0, DZ0 + 4, DX1 - DX0 + 1, DZ1 - DZ0 - 7, 22, 3, 'lgray'); v.box(DX0, DZ0 + 4, DX1 - DX0 + 1, DZ1 - DZ0 - 7, 25, 1, 'white');
    for (const x of [14, 24]) v.box(x, 19, 1, 1, 26, 5, 'silver');
    for (let i = 13; i <= 25; i++) for (let y = 31; y <= 44; y++) v.set(i, y, 19, i === 13 || i === 25 || y === 31 || y === 44 ? 'red' : 'white');
    word(v, 'EAT', 14, 19, 33, 'tred', 2);
  });
  v.part('roomlamp', 25, 17, 5, 'silver', { w: 1, d: 1, h: 7, c2: 'red' });
  v.box(26, 13, 1, 1, 4, 1, 'dgray');
  // Gäste vor dem Diner
  fg(v, 14, 12, 4, 'dgray', 'black', 'black', { outfit: 6, acc: 'red', r: 2 }); v.part('round', 16, 12, 4, 'white', { w: 1, d: 1, h: 2, free: true });

  /* ---------- Brownstone (A) und Backstein-Mietshaus mit Feuertreppe (B) ---------- */
  const FZ = 16, BZ = 29, SL = [16, 28, 40], ROOF = 52;
  const bld = (x0, x1, wall, band, wfn) => {
    for (let y = 4; y <= ROOF; y++) {
      const isSlab = SL.includes(y) || y === ROOF || y === 4;
      for (let i = x0; i <= x1; i++) for (let j = FZ; j <= BZ; j++) {
        const edge = i === x0 || i === x1 || j === FZ;
        if (isSlab) { v.set(i, y, j, y === 4 && !edge ? 'nougat' : band); continue; }
        if (edge) v.set(i, y, j, wfn ? wfn(i, y, j) : wall);
      }
    }
  };
  bld(27, 37, 'brown', 'dbrown', (i, y, j) => (y === 5 ? 'dbrown' : j === FZ && HS(i, y, 2) > 0.93 ? 'nougat' : 'brown'));
  bld(38, 47, 'dred', 'black', (i, y, j) => (y === 5 ? 'dgray' : j === FZ && y >= 6 && y <= 13 ? 'black' : (HS(i, y, 4) > 0.9 ? 'red' : 'dred')));
  // A: Fenster mit Sturz, Stoop (Außentreppe) mit Brüstung, Haustür; Souterrain-Fenster mit Gitter
  for (const y of [6]) for (const x of [28, 35]) { v.part('window', x, FZ, y, 'black', { w: 2, d: 1, h: 6, c2: 'tclear' }); }
  for (const [y, xs] of [[18, [28, 35]], [30, [28, 32, 35]], [42, [28, 32, 35]]]) for (const x of xs) { v.part('window', x, FZ, y, 'white', { w: 2, d: 1, h: 7, c2: 'tclear' }); v.set(x, y + 7, FZ, 'nougat'); v.set(x + 1, y + 7, FZ, 'nougat'); }
  v.part('door', 32, FZ, 17, 'dred', { w: 2, d: 1, h: 9, c2: 'white' }); v.set(32, 26, FZ, 'tyellow'); v.set(33, 26, FZ, 'tyellow');
  for (let s = 0; s < 6; s++) { const z = 10 + s, top = 7 + 2 * s; for (const x of [32, 33]) for (let y = 4; y < top; y++) v.set(x, y, z, y === top - 1 ? 'nougat' : 'brown'); for (const x of [31, 34]) for (let y = 4; y < top + 3; y++) v.set(x, y, z, 'dbrown'); }
  for (const x of [32, 33]) v.set(x, 16, FZ - 1, 'nougat');
  for (const x of [31, 34]) { for (let y = 4; y < 20; y++) v.set(x, y, FZ - 1, 'dbrown'); v.part('round', x, 9, 4, 'dbrown', { w: 1, d: 1, h: 3, free: true }); }
  for (const x of [31, 34]) v.part('round', x, 10, 10, 'dbrown', { w: 1, d: 1, h: 1, free: true });
  // Gesims (Kranzgesims) vorn
  for (let i = 27; i <= 37; i++) { v.set(i, ROOF, FZ - 1, 'dbrown'); v.set(i, ROOF + 1, FZ - 1, i % 2 ? 'dbrown' : 'nougat'); v.set(i, ROOF + 1, FZ - 2, 'dbrown'); v.set(i, ROOF + 1, FZ, 'dbrown'); }
  for (let i = 38; i <= 47; i++) { v.set(i, ROOF, FZ - 1, 'black'); v.set(i, ROOF + 1, FZ - 1, 'black'); v.set(i, ROOF + 1, FZ - 2, 'black'); v.set(i, ROOF + 1, FZ, 'black'); }
  // Wandbild auf der Seitenwand über dem Diner (Kaffeetasse)
  for (let j = 18; j <= 27; j++) for (let y = 41; y <= 51; y++) { const cup = j >= 20 && j <= 24 && y >= 43 && y <= 47, handle = j === 25 && y >= 44 && y <= 46, steam = (j === 21 || j === 23) && y >= 49 && y <= 50; v.set(27, y, j, j === 18 || j === 27 || y === 41 || y === 51 ? 'white' : cup ? (y === 47 ? 'dbrown' : 'white') : handle ? 'white' : steam ? 'lgray' : 'yellow'); }
  // B: Laden im Erdgeschoss (Schaufenster, Tür, Markise, Schild PIZZA), Fenster, Feuertreppe
  for (let i = 42; i <= 46; i++) for (let y = 6; y <= 13; y++) v.set(i, y, FZ, i === 42 || i === 46 || y === 6 || y === 13 ? 'black' : 'tclear');
  v.part('door', 39, FZ, 5, 'dgreen', { w: 2, d: 1, h: 9, c2: 'black' });
  for (let i = 38; i <= 47; i++) { v.set(i, 14, FZ, i % 2 ? 'red' : 'white'); for (const z of [14, 15]) v.set(i, 14, z, i % 2 ? 'red' : 'white'); v.part('slope', i, 14, 15, i % 2 ? 'red' : 'white', { w: 1, d: 2, r: 0 }); }
  for (let i = 38; i <= 47; i++) for (let y = 15; y <= 17; y++) v.set(i, y, FZ, y === 16 ? 'black' : 'dred');
  for (const y of [19, 31, 43]) for (const x of [39, 42, 45]) { v.part('window', x, FZ, y, 'white', { w: 2, d: 1, h: 6, c2: 'tclear' }); v.set(x, y + 6, FZ, 'lgray'); v.set(x + 1, y + 6, FZ, 'lgray'); }
  for (const P of [28, 40]) {
    for (let i = 39; i <= 46; i++) for (const z of [14, 15]) v.set(i, P, z, 'black');
    for (let i = 39; i <= 45; i += 2) v.part('fence', i, 14, P + 1, 'black', { w: 2, d: 1, h: 4 });
    for (const x of [39, 46]) v.part('fence', x, 14, P + 1, 'black', { w: 2, d: 1, h: 4, r: 1 });
  }
  v.part('ladder', 45, 15.45, 29, 'black', { w: 1, d: 1, h: 11, free: true });
  v.part('ladder', 41, 15.45, 41, 'black', { w: 1, d: 1, h: 12, free: true });
  for (let i = 42; i <= 43; i++) for (let y = 53; y <= 54; y++) v.set(i, y, FZ, 'black');
  // Schild über dem Laden
  for (let i = 39; i <= 46; i++) for (let y = 15; y <= 17; y++) if (y !== 16) v.set(i, y, FZ, 'yellow');
  /* --- Innenausbau A (Brownstone): Souterrain Wohnküche, Hochparterre Salon, 2. OG Schlafzimmer, 3. OG Atelier.
         Möbel stehen zur offenen Rückseite hin (z 22–29), damit man sie gut sieht --- */
  { const G = 5; // Wohnküche: Kühlschrank, Küchenzeile mit Spüle und Herd, runder Tisch, Familie, Katze
    v.box(28, 20, 1, 2, G, 11, 'white'); v.set(28, G + 6, 20, 'lgray');
    v.box(28, 22, 1, 6, G, 5, 'white'); v.box(28, 22, 1, 6, G + 5, 1, 'dgray'); v.box(28, 24, 1, 2, G + 1, 3, 'black'); v.set(28, G + 2, 24, 'torange');
    v.part('tile', 28, 26, G + 6, 'tblue', { w: 1, d: 1, h: 1, free: true }); v.part('round', 28, 22, G + 6, 'red', { w: 1, d: 1, h: 2, free: true }); v.part('round', 28, 24, G + 6, 'silver', { w: 1, d: 1, h: 2, free: true });
    v.part('round', 32.5, 25.5, G, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.part('round', 32, 25, G + 3, 'white', { w: 2, d: 2, h: 1, free: true });
    v.part('round', 32, 25, G + 4, 'orange', { w: 1, d: 1, h: 2, free: true }); v.part('round', 33, 26, G + 4, 'white', { w: 1, d: 1, h: 1, free: true });
    fg(v, 29, 24, G, 'white', 'blue', 'brown', { r: 1, outfit: 3, acc: 'red', bottom: 1 });
    fg(v, 34, 26, G, 'orange', 'dblue', 'black', { r: 1, mouth: 2 });
    v.box(30, 28, 1, 1, G, 1, 'dgray'); v.part('round', 31, 28, G, 'white', { w: 1, d: 1, h: 1, free: true });
    v.part('round', 35, 28, G, 'nougat', { w: 1, d: 1, h: 3, free: true }); v.part('plant', 35, 28, G + 3, 'green', { w: 1, d: 1, h: 2, free: true });
    v.box(36, 18, 1, 3, G, 8, 'brown'); for (let y = G + 1; y < G + 8; y += 2) for (const z of [18, 19, 20]) v.set(36, y, z, ['white', 'sblue', 'white'][(z + y) % 3]);
  }
  { const F = 17; // Salon mit Kamin, Sofa, Teppich, Stehlampe, Bücherregal, Bild der Brooklyn Bridge
    for (let i = 29; i <= 34; i++) for (let j = 22; j <= 27; j++) v.set(i, F, j, i === 29 || i === 34 || j === 22 || j === 27 ? 'dred' : 'red');
    v.box(36, 22, 1, 5, F, 8, 'white'); v.box(36, 23, 1, 3, F, 3, 'black'); v.set(36, F, 24, 'torange'); v.set(36, F + 1, 24, 'tyellow'); v.box(35, 22, 2, 5, F + 8, 1, 'white');
    v.part('round', 35, 23, F + 9, 'gold', { w: 1, d: 1, h: 2, free: true }); v.part('round', 35, 25, F + 9, 'tclear', { w: 1, d: 1, h: 1, free: true });
    picX(v, 37, 22, F + 5, 5, 4, 'dbrown', (j, k) => (k === 1 ? 'lgray' : (j === 1 || j === 3) && k >= 1 ? 'dgray' : 'sky'));
    { const sy = seatX(v, 28, 23, F, 'dgreen', 1, 2, 0); v.box(28, 22, 1, 1, F, 4, 'dgreen'); v.box(28, 27, 1, 1, F, 4, 'dgreen'); v.box(28, 25, 1, 2, F, 2, 'dgreen'); fg(v, 28, 23, sy, 'purple', 'dblue', 'black', { seat: true, r: 3, bottom: 1 }); fg(v, 28, 25, sy, 'white', 'dgray', 'dgray', { seat: true, r: 3 }); }
    v.part('round', 31, 24, F + 1, 'dbrown', { w: 2, d: 2, h: 2, free: true }); v.part('round', 31.5, 24.5, F + 3, 'white', { w: 1, d: 1, h: 1, free: true });
    v.part('roomlamp', 29, 28, F, 'black', { w: 1, d: 1, h: 7, c2: 'lyellow' });
    v.box(35, 17, 1, 2, F, 10, 'dbrown'); for (let y = F + 1; y < F + 10; y += 2) { v.set(35, y, 17, ['red', 'blue', 'yellow', 'green', 'white'][(y >> 1) % 5]); v.set(35, y, 18, ['blue', 'yellow', 'white', 'red', 'green'][(y >> 1) % 5]); }
    fg(v, 33, 28, F, 'yellow', 'dblue', 'yellow', { r: 2, mouth: 2 }); // Kind wärmt sich am Kamin
  }
  { const F = 29; // Schlafzimmer mit Doppelbett, Nachttischen, Schrank, Schreibtisch mit Laptop
    v.box(32, 24, 5, 4, F, 2, 'dbrown'); v.box(32, 24, 4, 4, F + 2, 1, 'white'); for (let i = 32; i <= 34; i++) for (let j = 24; j <= 27; j++) v.set(i, F + 3, j, (i + j) % 2 ? 'azure' : 'white');
    v.box(36, 24, 1, 4, F + 2, 5, 'dbrown'); v.box(35, 24, 1, 1, F + 3, 1, 'white'); v.box(35, 26, 1, 1, F + 3, 1, 'white');
    for (const z of [22, 28]) { v.box(36, z, 1, 1, F, 3, 'brown'); v.part('roomlamp', 36, z, F + 3, 'gold', { w: 1, d: 1, h: 3, c2: 'white' }); }
    v.box(28, 17, 1, 4, F, 10, 'brown'); for (let y = F; y < F + 10; y++) v.set(28, y, 19, 'dbrown');
    table(v, 28, 24, F, 1, 3, 'white', 'dgray'); v.part('tile', 28, 25, F + 4, 'dgray', { w: 1, d: 1, h: 1, free: true }); v.box(28, 26, 1, 1, F + 4, 2, 'black');
    { const sy = seatX(v, 30, 24, F, 'black', -1, 3, 4); fg(v, 30, 24, sy, 'teal', 'dblue', 'orange', { seat: true, r: 1 }); }
    v.part('crate', 31, 28, F, 'nougat', { w: 2, d: 1, h: 2 });
    v.part('round', 33, 29, F, 'orange', { w: 1, d: 1, h: 1, free: true }); // Katzenkörbchen
  }
  { const F = 41; // Atelier mit Staffelei, Leinwänden, Malerin, Modell des Empire State Building
    v.box(33, 25, 1, 1, F, 3, 'dbrown'); v.box(34, 25, 1, 1, F, 3, 'dbrown');
    v.box(33, 25, 2, 1, F + 3, 6, 'white'); v.set(33, F + 5, 25, 'azure'); v.set(34, F + 6, 25, 'yellow'); v.set(33, F + 7, 25, 'red'); v.set(34, F + 4, 25, 'green');
    fg(v, 31, 25, F, 'white', 'dblue', 'red', { r: 3, outfit: 3, acc: 'azure', hat: 4 });
    for (const [j, c] of [[18, 'orange'], [19, 'purple'], [21, 'azure']]) v.box(28, j, 1, 1, F, 6, c);
    table(v, 35, 27, F, 2, 2, 'dbrown', 'dbrown'); for (const [x, z, c] of [[35, 27, 'red'], [36, 27, 'blue'], [35, 28, 'yellow']]) v.part('round', x, z, F + 4, c, { w: 1, d: 1, h: 1, free: true });
    v.box(36, 22, 1, 2, F, 4, 'dbrown');
    [['lgray', 3], ['lgray', 2], ['white', 1]].reduce((y, [c, h], n) => { v.part(n < 1 ? 'brick' : 'round', 36, 22, y, c, { w: 1, d: 1, h, free: true }); return y + h; }, F + 4);
    v.part('round', 29, 27, F, 'nougat', { w: 2, d: 2, h: 3, free: true }); v.part('bush', 29, 27, F + 3, 'green', { w: 2, d: 2, h: 2 });
  }
  /* --- Innenausbau B: Pizzeria, Kinderzimmer mit Etagenbett, Küche, Musikzimmer --- */
  for (const P of SL) for (let i = 39; i <= 46; i++) for (let j = 17; j <= BZ; j++) v.set(i, P + 1, j, (i + Math.floor(j / 4)) % 2 ? 'nougat' : 'brown');
  { const G = 5; // Pizzeria: Ofen, Theke mit Pizza und Kasse, Pizzabäcker, Gäste am Tisch
    for (let i = 39; i <= 46; i++) for (let j = 17; j <= BZ; j++) v.set(i, 4, j, (i + j) % 2 ? 'white' : 'red');
    for (let j = 17; j <= 20; j++) for (let y = G; y <= G + 8; y++) for (const x of [45, 46]) v.set(x, y, j, x === 45 && y >= G + 2 && y <= G + 4 && (j === 18 || j === 19) ? 'torange' : y === G + 8 ? 'dgray' : 'dred');
    v.box(40, 21, 5, 1, G, 4, 'dred'); v.box(40, 21, 5, 2, G + 4, 1, 'white');
    v.part('round', 40, 21, G + 5, 'nougat', { w: 2, d: 2, h: 1, free: true }); v.part('rtile', 40.5, 21.5, G + 6, 'red', { w: 1, d: 1, h: 1, free: true });
    v.box(44, 21, 1, 1, G + 5, 2, 'black'); v.set(44, G + 6, 21, 'tgreen'); v.part('round', 43, 22, G + 5, 'silver', { w: 1, d: 1, h: 1, free: true });
    fg(v, 41, 19, G, 'white', 'dgray', 'black', { hat: 3, outfit: 3, acc: 'red', r: 0, mouth: 2 });
    v.part('round', 42.5, 26.5, G, 'black', { w: 1, d: 1, h: 3, free: true }); v.part('round', 42.5, 26.5, G + 3, 'black', { w: 1, d: 1, h: 1, free: true }); v.part('round', 42, 26, G + 4, 'white', { w: 2, d: 2, h: 1, free: true });
    v.part('round', 42, 26, G + 5, 'nougat', { w: 1, d: 1, h: 1, free: true }); v.part('round', 43, 27, G + 5, 'red', { w: 1, d: 1, h: 2, free: true });
    for (const [x, r, c] of [[40, 3, 'azure'], [44, 1, 'pink']]) { v.part('round', x, 26.5, G, 'red', { w: 1, d: 1, h: 3, free: true }); fg(v, x, 26, G + 3, c, 'dblue', r === 3 ? 'brown' : 'yellow', { seat: true, r, mouth: 2 }); }
    v.box(46, 25, 1, 4, G, 6, 'white'); for (let y = G + 1; y < G + 6; y += 2) for (let j = 25; j <= 28; j++) v.set(46, y, j, j % 2 ? 'green' : 'tgreen');
  }
  { const F = 18; // Kinderzimmer mit Etagenbett, Spielzeug, Kind
    for (const [x, z] of [[43, 24], [46, 24], [43, 27], [46, 27]]) v.box(x, z, 1, 1, F, 9, 'white');
    v.box(43, 24, 4, 4, F + 2, 1, 'white'); v.box(44, 25, 3, 2, F + 3, 1, 'azure'); v.box(43, 24, 4, 4, F + 6, 1, 'white'); v.box(44, 25, 3, 2, F + 7, 1, 'lime');
    v.part('ladder', 42.55, 25, F, 'white', { w: 1, d: 1, h: 7, r: 1, free: true });
    v.part('crate', 39, 18, F, 'yellow', { w: 2, d: 2, h: 3 }); v.part('round', 40, 26, F, 'red', { w: 2, d: 2, h: 1, free: true });
    fg(v, 40, 24, F, 'orange', 'blue', 'dbrown', { r: 0, mouth: 2 });
    v.part('round', 39, 28, F, 'blue', { w: 1, d: 1, h: 2, free: true }); v.part('cone', 39, 28, F + 2, 'red', { w: 1, d: 1, h: 2, free: true });
    v.part('round', 45, 25, F + 8, 'brown', { w: 1, d: 1, h: 1, free: true }); v.part('round', 45, 25, F + 9, 'nougat', { w: 1, d: 1, h: 1, free: true }); // Teddy oben im Bett
  }
  { const F = 30; // Küche mit Kühlschrank, Herd, Tisch, Familie beim Essen
    v.box(46, 17, 1, 2, F, 12, 'white'); v.set(46, F + 7, 17, 'lgray');
    v.box(46, 22, 1, 6, F, 5, 'white'); v.box(46, 22, 1, 6, F + 5, 1, 'lgray'); v.box(46, 24, 1, 2, F, 4, 'black'); v.part('round', 46, 24, F + 6, 'silver', { w: 1, d: 1, h: 2, free: true }); v.part('tile', 46, 27, F + 6, 'tblue', { w: 1, d: 1, h: 1, free: true });
    table(v, 41, 24, F, 2, 3, 'white', 'dbrown');
    { const sy = seatX(v, 39, 24, F, 'dbrown', 1, 3, 4); fg(v, 39, 24, sy, 'blue', 'dgray', 'black', { seat: true, r: 3 }); }
    { const sy = seatX(v, 44, 25, F, 'dbrown', -1, 3, 0); fg(v, 44, 25, sy, 'yellow', 'dblue', 'brown', { seat: true, r: 1, bottom: 1, mouth: 2 }); }
    v.part('round', 41, 25, F + 4, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 42, 26, F + 4, 'tan', { w: 1, d: 1, h: 1, free: true }); v.part('round', 41, 24, F + 4, 'red', { w: 1, d: 1, h: 2, free: true });
    fg(v, 45, 28, F, 'white', 'black', 'black', { r: 3, outfit: 3, acc: 'yellow' });
  }
  { const F = 42; // Musikzimmer: Schlagzeug, Gitarre, Verstärker, Sofa, Musiker
    v.part('round', 43, 26, F, 'red', { w: 2, d: 2, h: 3, free: true }); v.part('round', 42, 25, F, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('round', 45, 25, F, 'white', { w: 1, d: 1, h: 2, free: true });
    v.part('round', 41, 27, F, 'silver', { w: 1, d: 1, h: 3, free: true }); v.part('round', 41, 27, F + 3, 'silver', { w: 1, d: 1, h: 3, free: true }); v.part('rtile', 40.5, 26.5, F + 6, 'gold', { w: 2, d: 2, h: 1, free: true });
    fg(v, 43, 24, F, 'black', 'black', 'black', { r: 0, mouth: 2 });
    v.box(39, 18, 2, 1, F, 5, 'black'); v.set(39, F + 2, 18, 'dgray'); v.set(40, F + 2, 18, 'dgray');
    { const sy = seatX(v, 46, 21, F, 'purple', -1, 2, 0); v.box(46, 20, 1, 1, F, 4, 'purple'); fg(v, 46, 21, sy, 'red', 'dblue', 'yellow', { seat: true, r: 1, mouth: 1 }); }
    v.part('bar', 39, 28, F, 'orange', { h: 6, free: true });
  }
  /* ---------- Dächer: Dachterrasse (A) und Wasserturm (B) ---------- */
  for (let i = 27; i <= 37; i++) for (let j = FZ; j <= BZ; j++) { const edge = i === 27 || i === 37 || j === FZ || j === BZ; if (edge) { for (let y = ROOF + 1; y <= ROOF + 3; y++) v.set(i, y, j, y === ROOF + 3 ? 'nougat' : 'brown'); } else v.set(i, ROOF + 1, j, i % 2 ? 'dtan' : 'tan'); }
  for (let j = 20; j <= 22; j++) for (let y = ROOF + 1; y <= ROOF + 3; y++) v.set(27, y, j, null);
  { const R = ROOF + 2;
    { const sy = seatB(v, 29, 22, R, 'white', 1, 3); fg(v, 29, 22, sy, 'yellow', 'tan', 'dbrown', { seat: true, r: 0, hat: 1, acc: 'red' }); }
    { const sy = seatB(v, 32, 22, R, 'white', 1, 3); fg(v, 32, 22, sy, 'coral', 'dblue', 'yellow', { seat: true, r: 0, bottom: 1 }); }
    for (let k = 0; k < 4; k++) v.part('round', 31, 26, R + k * 3, 'white', { w: 1, d: 1, h: 3, free: true });
    v.part('umbrella', 28.5, 23.5, R + 12, 'azure', { w: 6, d: 6, h: 3, c2: 'white', free: true });
    v.part('round', 35, 18, R, 'black', { w: 2, d: 2, h: 3, free: true }); v.part('round', 35, 18, R + 3, 'dgray', { w: 2, d: 2, h: 1, free: true }); v.part('round', 35.5, 18.5, R + 4, 'red', { w: 1, d: 1, h: 1, free: true });
    fg(v, 35, 20, R, 'white', 'dblue', 'black', { r: 2, hat: 3, outfit: 3, acc: 'red', mouth: 2 });
    for (const [x, z] of [[28, 17], [36, 27], [28, 27]]) { v.part('round', x, z, R, 'nougat', { w: 1, d: 1, h: 3, free: true }); v.part('plant', x, z, R + 3, 'green', { w: 1, d: 1, h: 2, free: true }); }
    // Wimpelkette zwischen zwei Masten
    for (const x of [28, 36]) for (let k = 0; k < 5; k++) v.part('round', x, 28, R + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.part('hbar', 28, 28, R + 12, 'black', { w: 9, d: 1, h: 2, free: true });
    for (let n = 0; n < 7; n++) v.part('sail', 29 + n, 28, R + 10, ['red', 'yellow', 'azure', 'lime', 'dpink', 'orange', 'white'][n], { w: 1, d: 1, h: 3, free: true });
    // Mini-Freiheitsstatue (Souvenir-Cameo) auf der Brüstung
    v.box(36, 16, 1, 1, ROOF + 4, 1, 'lgray'); v.part('round', 36, 16, ROOF + 5, 'teal', { w: 1, d: 1, h: 3, free: true }); v.part('round', 36, 16, ROOF + 8, 'teal', { w: 1, d: 1, h: 1, free: true }); v.part('cone', 36, 16, ROOF + 9, 'torange', { w: 1, d: 1, h: 1, free: true });
    // Schornsteine
    for (const x of [30, 34]) { v.box(x, BZ, 2, 1, ROOF + 4, 4, 'dred'); v.box(x, BZ, 2, 1, ROOF + 8, 1, 'dgray'); }
  }
  for (let i = 38; i <= 47; i++) for (let j = FZ; j <= BZ; j++) { const edge = i === 38 || i === 47 || j === FZ || j === BZ; if (edge) { for (let y = ROOF + 1; y <= ROOF + 2; y++) v.set(i, y, j, y === ROOF + 2 ? 'lgray' : 'dred'); } else v.set(i, ROOF + 1, j, (i + j) % 5 ? 'dgray' : 'lgray'); }
  { // Wasserturm auf Stelzen mit Holzfass, Eisenreifen, Kegeldach, Leiter
    const cx = 43, cz = 23, Y = ROOF + 2;
    for (const [x, z] of [[40, 20], [45, 20], [40, 25], [45, 25]]) v.box(x, z, 1, 1, Y, 12, 'dbrown');
    v.box(39, 19, 8, 8, Y + 12, 1, 'dbrown');
    v.cyl(cx, cz, 3.5, Y + 13, 16, 'brown', 1.1, (i, k, j, c, a) => (k === 3 || k === 9 || k === 15 ? 'dgray' : Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 ? 'brown' : 'nougat'));
    v.cyl(cx, cz, 3.5, Y + 29, 1, 'dbrown');
    v.part('cone', cx - 3, cz - 3, Y + 30, 'dbrown', { w: 6, d: 6, h: 5, free: true });
    v.part('bar', cx - 0.5, cz - 0.5, Y + 35, 'dgray', { h: 3, free: true });
    v.part('ladder', 43, 19.45, Y + 13, 'dgray', { w: 1, d: 1, h: 16, free: true });
    pigeon(v, 39, 19, Y + 13); pigeon(v, 46, 25, Y + 13);
  }
  /* ---------- Hinterhöfe ---------- */
  for (let x = 12; x < 48; x += 2) v.part('fence', x, 39, 4, 'dbrown', { w: 2, d: 1, h: 6 });
  for (let z = 30; z < 39; z += 2) { v.part('fence', 37, z, 4, 'dbrown', { w: 2, d: 1, h: 6, r: 1 }); v.part('fence', 26, z, 4, 'dbrown', { w: 2, d: 1, h: 6, r: 1 }); }
  tree(v, 31, 35, 4, { trunk: 4, r: 2.2, leaf: 'green', leaf2: 'dgreen', wood: 'brown' });
  v.box(13, 33, 4, 3, 4, 6, 'dgreen'); v.box(13, 33, 4, 3, 10, 1, 'black');
  { for (let k = 0; k < 6; k++) v.part('round', 22, 36, 4 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true }); v.box(21, 36, 3, 1, 22, 5, 'white'); v.set(22, 24, 36, 'red'); v.set(22, 22, 35, 'white'); v.part('rtile', 21.5, 34, 23, 'orange', { w: 2, d: 2, h: 1, free: true }); }
  v.part('round', 20, 32, 4, 'orange', { w: 1, d: 1, h: 1, free: true });
  fg(v, 18, 31, 4, 'red', 'black', 'black', { r: 0, mouth: 2 });
  for (const [x, z] of [[44, 33], [45, 33], [39, 37]]) { v.part('round', x, z, 4, 'dgray', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, z, 7, 'black', { w: 1, d: 1, h: 1, free: true }); }
  { for (const x of [40, 46]) v.box(x, 36, 1, 1, 4, 14, 'dgray'); v.part('hbar', 40, 36, 13, 'white', { w: 7, d: 1, h: 2, free: true });
    [['white', 2], ['azure', 1], ['red', 2]].reduce((x, [c, w]) => { v.part('sail', x, 36, 11, c, { w, d: 1, h: 5, free: true }); return x + w + 0.2; }, 41.2); }
  fg(v, 33, 37, 4, 'lime', 'blue', 'yellow', { r: 0, mouth: 2 });
  v.box(29, 32, 2, 2, 4, 2, 'black'); v.box(29, 32, 2, 2, 6, 1, 'red'); // Katzenkiste
  /* ---------- Straße: Taxi (Cameo), parkendes Auto, Hot-Dog-Wagen (Cameo), Hydrant (Cameo), Ampel, Laternen, Menschen ---------- */
  taxi(v, 1, 13, 3, 5, 12, 'yellow', true);
  taxi(v, 1, 27, 3, 5, 12, 'dblue', false);
  fg(v, 1, 1, 3, 'blue', 'dblue', 'dblue', { outfit: 9, hat: 1, acc: 'gold', r: 0 }); // Polizist regelt den Verkehr
  { // Hot-Dog-Wagen mit Schirm
    const hx = 36, hz = 9; axle(v, hx, hz, 4, 3, 'silver', 'dgray', 0);
    v.box(hx, hz - 1, 3, 4, 7, 1, 'silver'); v.box(hx, hz - 1, 3, 4, 8, 4, 'silver'); for (let i = 0; i < 3; i++) v.set(hx + i, 10, hz - 1, i % 2 ? 'yellow' : 'red'); v.box(hx, hz - 1, 3, 4, 12, 1, 'dgray');
    v.part('round', hx, hz - 1, 13, 'tan', { w: 1, d: 1, h: 1, free: true }); v.part('round', hx + 2, hz, 13, 'red', { w: 1, d: 1, h: 2, free: true }); v.part('round', hx + 2, hz + 1, 13, 'yellow', { w: 1, d: 1, h: 2, free: true });
    for (let k = 0; k < 4; k++) v.part('round', hx + 1, hz + 2, 13 + k * 3, 'white', { w: 1, d: 1, h: 3, free: true });
    v.part('umbrella', hx - 1.5, hz - 0.5, 25, 'yellow', { w: 6, d: 6, h: 3, c2: 'blue', free: true });
    fg(v, hx + 3, hz + 1, 4, 'white', 'dblue', 'dbrown', { r: 1, hat: 1, acc: 'red', mouth: 2 });
    fg(v, hx - 3, hz, 4, 'green', 'tan', 'black', { r: 3 });
  }
  hydrant(v, 24, 9, 4);
  v.box(20, 10, 1, 1, 4, 1, 'dgray'); v.box(20, 10, 1, 1, 5, 5, 'blue'); v.set(20, 7, 10, 'tclear'); v.box(20, 10, 1, 1, 10, 1, 'blue');
  v.box(9, 18, 2, 1, 4, 2, 'dgray'); v.box(9, 18, 2, 1, 6, 5, 'blue'); v.box(9, 18, 2, 1, 11, 1, 'blue'); // Briefkasten
  { // Ampel an der Ecke mit Ausleger
    for (let k = 0; k < 7; k++) v.part('round', 9, 9, 4 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.box(9, 9, 1, 1, 25, 1, 'dgray'); v.box(6, 9, 4, 1, 26, 1, 'dgray');
    v.box(6, 9, 1, 1, 27, 7, 'black'); v.set(6, 32, 9, 'tred'); v.set(6, 30, 9, 'tyellow'); v.set(6, 28, 9, 'tgreen');
    v.box(9, 9, 1, 1, 27, 3, 'black'); v.set(9, 28, 9, 'torange');
  }
  for (const [x, z] of [[11, 24], [26, 9], [46, 9]]) v.part('lamp', x, z, 4, 'dgreen', { h: 12 });
  fg(v, 27, 9, 4, 'dgray', 'black', 'black', { outfit: 6, acc: 'blue', r: 1 }); v.part('round', 27, 11, 4, 'white', { w: 1, d: 1, h: 2, free: true });
  fg(v, 15, 10, 4, 'orange', 'black', 'yellow', { r: 3, mouth: 2 }); v.box(17, 10, 1, 2, 4, 2, 'brown'); v.box(17, 10, 1, 1, 6, 2, 'brown'); v.set(17, 7, 9, 'black'); // Hundespaziergang
  fg(v, 41, 10, 4, 'lime', 'tan', 'dbrown', { r: 2, mouth: 2 });
  for (const [x, z] of [[22, 11], [44, 12]]) pigeon(v, x, z, 4);
  pigeon(v, 17, 21, 26); pigeon(v, 30, 15, ROOF + 2);
  return fin(v, (x, y, z, c) => y <= 3 || (y === 4 && x >= 12 && z >= 14) || y === ROOF + 1 || SL.includes(y - 1) && x >= 39 && x <= 46 || (SL.includes(y) && x > 27 && x < 37 && z > FZ));
} };
