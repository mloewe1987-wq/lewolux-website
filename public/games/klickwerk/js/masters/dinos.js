// Master-Set der Serie „Dino-Welt“: eigene Dino-Forschungsstation am Vulkan (keine Marke)
// Besucherzentrum mit Innenausbau (Museum mit Skelett, Café, Labor mit Brutkasten, Kontrollraum), Gehege mit T-Rex und Brachiosaurus,
// Aussichtsturm, Jeep, rauchender Vulkan
import { V, fig, tree, wheel } from '../kit.js';

export const MASTER = { id: 'dinos-meister', n: 'Dino-Forschungsstation am Vulkan', o: 'Master-Set · Besucherzentrum und Gehege', f: 'Aus Dino-Eiern schlüpfen in Wirklichkeit keine Dinos mehr – aber Forscher haben versteinerte Eier gefunden, in denen man sogar die winzigen Knochen der Babys sehen kann!', master: true, b() {
  const v = V(), W = 64, D = 46;
  /* ---------- Hilfen ---------- */
  const HS = (a, b, s = 0) => { const t = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return t - Math.floor(t); };
  const P = (t, x, z, y, c, o = {}) => v.part(t, x, z, y, c, { w: 1, d: 1, h: 3, ...o });
  const F = (x, z, y, o = {}) => fig(v, x, z, y, o.c || 'red', o.l || 'dblue', o.h || 'dbrown', { hat: o.hat || 0, outfit: o.outfit || 0, mouth: o.mouth || 0, acc: o.acc, seat: o.seat, bottom: o.bottom, r: o.r ?? 2 });
  const ranger = (x, z, y, o = {}) => F(x, z, y, { c: 'tan', l: 'dtan', h: 'dgreen', hat: 1, acc: 'dgreen', mouth: 2, ...o });
  const sci = (x, z, y, o = {}) => F(x, z, y, { c: 'white', l: 'dblue', h: 'brown', outfit: 8, acc: 'azure', ...o });
  const chair = (x, z, y, c = 'dgray') => { v.box(x, z, 2, 1, y, 2, c); v.box(x, z + 1, 2, 1, y, 6, c); return y + 2; };
  const chairB = (x, z, y, c = 'dgray') => { v.box(x, z, 2, 1, y, 2, c); v.box(x, z - 1, 2, 1, y, 6, c); return y + 2; };
  const table = (x, z, w, d, y, c = 'white', top = c) => { for (const [a, b] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) v.box(x + a, z + b, 1, 1, y, 3, c); v.box(x, z, w, d, y + 3, 1, top); return y + 4; };

  /* ---------- Boden: Dschungel, Wege, Lavafeld ---------- */
  const VCX = 52, VCZ = 35; // Vulkan
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    let c = HS(i >> 3, j >> 3, 1) < 0.35 ? 'dgreen' : 'green';
    const dv = Math.hypot(i + 0.5 - VCX, j + 0.5 - VCZ);
    if (dv < 13.5) c = 'dgray';
    if ((j >= 0 && j <= 2) || (i >= 43 && i <= 49 && j <= 18) || (j >= 17 && j <= 18 && i >= 14 && i <= 49)) c = 'tan';
    if (j > 19 && i < 37 && Math.hypot((i + 0.5 - 7) / 4.5, (j + 0.5 - 41) / 3) < 1) c = 'blue';
    v.set(i, 0, j, c);
  }

  /* ---------- Vulkan aus Gesteinsringen, Lava, Rauch ---------- */
  { const lava = (a, lv) => Math.abs(a - 2.1 + Math.sin(lv * 0.9) * 0.12) < 0.2 || (lv > 3 && Math.abs(a - 2.9) < 0.12);
    let r = 12.5, y = 1, lv = 0;
    while (r > 3.2) {
      v.cyl(VCX, VCZ, r, y, 3, 'dgray', 1.6, (i, k, j, c, a) => { if (j >= D || i >= W || i < 0) return null; if (lava(a, lv)) return k === 2 ? 'torange' : 'orange'; if (k === 0) return 'dgray'; return lv % 4 === 3 ? 'black' : (HS(i >> 1, j >> 1, lv) < 0.25 ? 'dbrown' : c); });
      r -= 0.75; y += 3; lv++;
    }
    // Krater mit Lavasee
    v.cyl(VCX, VCZ, r + 0.4, y - 1, 1, 'torange'); v.cyl(VCX, VCZ, r + 1.2, y, 2, 'black', 1);
    { let yy = y; for (const c of ['lgray', 'lgray', 'white', 'white', 'tclear']) { P('round', VCX - 1, VCZ - 1, yy, c, { w: 2, d: 2, h: 3, free: true }); yy += 3; } P('round', VCX - 0.5, VCZ - 0.5, yy, 'tclear', { h: 3, free: true }); }
    // Lavafluss am Boden
    for (let k = 0; k < 7; k++) v.set(Math.round(VCX - 8 - k * 0.6), 1, Math.round(VCZ - 9 - k * 0.8), 'torange');
  }

  /* ---------- Besucherzentrum (Glasfront vorne, offene Rückseite) ---------- */
  const X0 = 3, X1 = 31, Z0 = 4, Z1 = 16, XM = 16, XL = 23;
  const FE = 1, F1 = 14, TOP = 27;
  for (let y = FE; y < TOP; y++) {
    for (let x = X0; x <= X1; x++) { // Front: Glas mit weißen Pfosten
      const post = x === X0 || x === X1 || x === XM || (x - X0) % 4 === 0;
      const band = y === F1 - 1 || y === F1 || y >= TOP - 3;
      v.set(x, y, Z0, post || band ? (band && y >= TOP - 3 ? 'lime' : 'white') : (y < F1 - 1 ? 'tclear' : 'tblue'));
    }
    for (let z = Z0; z <= Z1; z++) for (const x of [X0, X1]) v.set(x, y, z, z === Z1 || y === F1 - 1 || y === F1 || y >= TOP - 3 ? 'white' : (z % 3 === 0 ? 'white' : 'tclear'));
    for (let z = Z0; z <= Z1; z++) { const door = (z === 9 || z === 10) && (y < FE + 9 || (y > F1 && y < F1 + 9)); if (!door) v.set(XM, y, z, 'white'); }
    if (y > F1) for (let z = Z0 + 1; z <= Z1; z++) { const door = (z === 12 || z === 13) && y < F1 + 9; if (!door) v.set(XL, y, z, y % 4 === 0 ? 'white' : 'tclear'); }
    for (const x of [9]) v.set(x, y, Z1, 'white'); // Stütze hinten im Museum
  }
  // Dino-Kopf-Zeichen im Schriftband
  for (const [a, b] of [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [4, 1], [1, 1], [0, 1], [0, 2]]) v.set(8 + a, TOP - 3 + Math.min(b, 2), Z0, 'dgreen');
  v.set(11, TOP - 2, Z0, 'black');
  // Böden und Dach
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    const inner = x > X0 && x < X1 && z > Z0;
    if (inner && x !== XM) v.set(x, FE, z, x < XM ? ((x + z) % 2 ? 'lgray' : 'white') : (z % 2 ? 'nougat' : 'tan'));
    if (x >= XM) { v.set(x, F1 - 1, z, 'white'); if (inner && x !== XM && x !== XL) v.set(x, F1, z, x < XL ? 'white' : 'dgray'); }
    v.set(x, TOP, z, 'white'); v.set(x, TOP + 1, z, inner ? 'lgray' : 'white');
  }
  for (let z = Z0; z <= Z1; z++) v.set(XL, F1, z, 'white');
  // Treppe Café → oben (hinten rechts), Öffnung in der Decke
  for (let s = 0; s < 6; s++) v.box(29, 6 + s, 2, 1, FE + 1, 2 * (s + 1), 'lgray');
  for (let z = 8; z <= 11; z++) for (const x of [29, 30]) { v.set(x, F1 - 1, z, null); v.set(x, F1, z, null); }
  // Eingang mit Glastüren und Vordach
  v.part('door', 19, Z0, FE + 1, 'tclear', { w: 2, d: 1, h: 8, c2: 'white' }); v.part('door', 21, Z0, FE + 1, 'tclear', { w: 2, d: 1, h: 8, c2: 'white' });
  v.box(17, Z0 - 3, 8, 3, F1 - 1, 1, 'white'); for (const x of [17, 24]) v.box(x, Z0 - 3, 1, 1, FE, F1 - 2, 'white');
  // Dach: Hubschrauber-Landeplatz, Satellitenschüssel, Antenne
  for (let x = 6; x <= 14; x++) for (let z = 6; z <= 14; z++) v.set(x, TOP + 1, z, Math.hypot(x - 9.5, z - 9.5) < 4.6 ? ((x === 8 || x === 11) && z >= 8 && z <= 11 || (z === 10 && x > 8 && x < 11) ? 'yellow' : 'dgray') : 'lgray');
  P('dish', 26, 8, TOP + 2, 'white', { w: 3, d: 3, h: 3 }); P('bar', 29, 13, TOP + 2, 'lgray', { h: 9 });
  P('round', 22, 13, TOP + 2, 'red', { h: 1 });

  /* ----- Museum (zwei Etagen hoch): T-Rex-Skelett auf Sockel mit Museumsstützen ----- */
  { const by = FE + 1, B = 'lyellow';
    v.box(3 + 1, 8, 11, 6, by, 2, 'dgray'); v.box(4, 8, 11, 6, by + 2, 1, 'black');
    const S = by + 3, Z = 11;
    for (const x of [9, 11]) { v.box(x, Z, 1, 1, S, 9, B); v.set(x - 1, S, Z, B); } // Beine mit Zehen
    v.box(9, Z, 4, 1, S + 9, 2, B); // Becken
    v.box(7, Z, 1, 1, S, 7, 'dgray'); v.box(6, Z, 3, 1, S + 7, 1, B); for (const x of [6, 8]) v.box(x, Z, 1, 1, S + 8, 3, B); v.box(7, Z, 1, 1, S + 8, 1, B); // Stütze + Rippen
    v.box(5, Z, 11, 1, S + 11, 1, B); // Wirbelsäule und Schwanz
    for (const x of [6, 8, 10, 12]) v.set(x, S + 12, Z, B); // Wirbel-Dornen
    v.box(4, Z, 2, 1, S + 12, 1, B); v.box(5, Z, 1, 1, S, 12, 'dgray'); // Hals + Stütze
    v.box(2, Z, 3, 1, S + 13, 3, B); v.set(3, S + 15, Z, 'black'); v.box(2, Z, 2, 1, S + 16, 1, B); // Schädel
    // Info-Tafel, Ei auf Säule, Besucher, Pterosaurier-Bild an der Wand
    v.box(5, 15, 3, 1, by, 7, 'dgreen'); v.box(5, 15, 3, 1, by + 4, 2, 'lime');
    v.box(12, 6, 2, 2, by, 4, 'white'); P('round', 12.5, 6.5, by + 4, 'tan', { h: 2 });
    F(10, 6, by, { c: 'orange', l: 'dblue', h: 'yellow', mouth: 3, r: 0 }); F(6, 6, by, { c: 'lime', l: 'tan', h: 'brown', hat: 1, acc: 'red', mouth: 2, r: 0 });
    P('roomlamp', 14, 15, by, 'dgray', { h: 6, c2: 'tyellow' });
    for (let z = 7; z <= 13; z++) for (let y = F1 + 4; y <= F1 + 6; y++) v.set(X0, y, z, (y === F1 + 5 || Math.abs(z - 10) < 1) ? 'orange' : 'white');
  }
  /* ----- Café im Erdgeschoss ----- */
  { const y = FE + 1;
    v.box(25, 13, 5, 2, y, 4, 'white'); v.box(25, 13, 5, 2, y + 4, 1, 'lime'); // Theke
    P('round', 25, 13, y + 5, 'white', { h: 2 }); P('dome', 27, 13, y + 5, 'pink', { h: 1 }); P('round', 28, 14, y + 5, 'brown', { h: 2 });
    v.box(26, 15, 2, 1, y, 9, 'dgray'); v.set(26, y + 6, 15, 'tred'); v.set(27, y + 6, 15, 'tgreen');
    for (const [tx, tz] of [[18, 7], [18, 12]]) { table(tx, tz, 3, 2, y, 'white', 'lime'); P('round', tx, tz, y + 4, 'white', { h: 2 }); P('round', tx + 2, tz + 1, y + 4, 'orange', { h: 1 }); }
    chairB(18, 10, y, 'dgreen'); chair(21, 13, y, 'dgreen'); chairB(21, 8, y, 'dgreen');
    F(18, 10, y + 2, { c: 'red', l: 'dblue', h: 'black', seat: true, mouth: 2, r: 0 });
    F(21, 8, y + 2, { c: 'pink', l: 'white', h: 'orange', bottom: 1, seat: true, mouth: 2, r: 0 });
    F(26, 11, y, { c: 'white', l: 'black', h: 'brown', outfit: 3, acc: 'lime', mouth: 2, r: 0 });
    // Plüsch-Stegosaurus im Regal (Cameo)
    v.box(24, 6, 1, 4, y, 6, 'white'); v.box(24, 7, 1, 2, y + 6, 1, 'green'); v.set(24, y + 7, 7, 'orange'); v.set(24, y + 7, 8, 'orange');
  }
  /* ----- Labor oben: Brutkasten mit Eiern, Mikroskope, Forscherin ----- */
  { const y = F1 + 1;
    v.box(17, 6, 5, 4, y, 3, 'white'); v.box(17, 6, 5, 4, y + 3, 1, 'lgray'); v.box(18, 7, 3, 2, y + 4, 1, 'tan');
    for (const [x, z, c] of [[18, 7, 'white'], [19, 8, 'lime'], [20, 7, 'tan']]) P('round', x, z, y + 5, c, { h: 2 });
    v.walls(17, 6, 5, 4, y + 4, 4, 'tclear'); v.box(17, 6, 5, 4, y + 8, 1, 'tclear'); P('round', 19, 7, y + 9, 'torange', { h: 1 });
    table(17, 13, 5, 2, y, 'white', 'white'); P('round', 17, 13, y + 4, 'dgray', { h: 3 }); P('round', 19, 14, y + 4, 'tgreen', { h: 2 }); P('round', 21, 13, y + 4, 'tblue', { h: 2 });
    sci(19, 11, y, { r: 0, mouth: 2, bottom: 1, h: 'orange' });
    // geschlüpftes Dino-Baby
    v.box(22, 7, 1, 1, y, 2, 'lime'); v.box(21, 7, 1, 1, y + 2, 1, 'lime');
  }
  /* ----- Kontrollraum oben: Pulte mit Bildschirmen, große Karte an der Wand ----- */
  { const y = F1 + 1;
    for (let z = 5; z <= 15; z++) for (let k = 3; k < 10; k++) v.set(X1, y + k, z, k === 3 || k === 9 ? 'dgray' : (z === 8 && k === 6) || (z === 12 && k === 5) ? 'tred' : (HS(z >> 1, k >> 1, 4) < 0.5 ? 'tgreen' : 'tblue'));
    v.box(26, 6, 2, 8, y, 3, 'dgray'); v.box(26, 6, 2, 8, y + 3, 1, 'black');
    for (const z of [6, 8, 10, 12]) { v.box(27, z, 1, 1, y + 4, 2, 'black'); v.set(27, y + 5, z, z % 4 === 2 ? 'tblue' : 'tgreen'); }
    for (const z of [7, 11]) v.box(24, z, 1, 2, y, 2, 'black');
    F(24, 7, y + 2, { c: 'dgreen', l: 'black', h: 'black', seat: true, r: 1 });
    sci(24, 11, y + 2, { seat: true, r: 1, h: 'yellow' });
    P('roomlamp', 30, 15, y, 'dgray', { h: 5, c2: 'red' });
  }
  /* ---------- Gehege mit Elektrozaun ---------- */
  const GZ = 20, GX = 37;
  const post = (x, z) => { for (let k = 0; k < 4; k++) P('round', x, z, 1 + k * 3, k % 2 ? 'yellow' : 'black'); P('round', x, z, 13, 'tred', { h: 1 }); };
  const GT = 17; // Tor zwischen x=GT und GT+4
  for (let x = 1; x <= GX; x += 4) {
    if (x === GT || x === GT + 4) { for (let k = 0; k < 8; k++) P('round', x, GZ, 1 + k * 3, 'dbrown'); P('lamp', x, GZ - 1, 1, 'black', { h: 9 }); }
    else post(x, GZ);
    if (x + 4 <= GX && x !== GT) P('lattice', x + 1, GZ, 1, 'dgray', { w: 3, d: 1, h: 12 });
  }
  for (let z = GZ + 4; z <= D - 2; z += 4) { post(GX, z); P('lattice', GX, z - 3, 1, 'dgray', { w: 3, d: 1, h: 12, r: 1 }); }
  v.box(GT - 1, GZ, 7, 1, 25, 2, 'dbrown'); v.box(GT, GZ, 5, 1, 27, 3, 'lime'); v.set(GT + 2, 28, GZ, 'dgreen'); v.set(GT + 1, 28, GZ, 'dgreen'); v.set(GT + 3, 29, GZ, 'dgreen');
  v.part('door', GT + 1, GZ, 1, 'dbrown', { w: 3, d: 1, h: 14, c2: 'brown' });
  // Gehege: Teich, Bäume, Felsen
  for (const [x, z, h, r] of [[31, 23, 19, 2.4], [3, 25, 3, 2], [31, 42, 4, 2.2]]) tree(v, x, z, 1, { trunk: h, r, leaf: 'green', leaf2: 'dgreen' });
  for (const [x, z] of [[14, 43], [22, 24], [2, 34]]) P('plant', x, z, 1, 'lime', { h: 2 });

  /* ---------- T-Rex (blickt nach vorn) ---------- */
  { const cx = 11.5, cz = 28;
    const col = (y) => (y < 22 ? 'tan' : y > 32 ? 'dbrown' : 'brown');
    for (const x of [8, 14]) { v.box(x - 1, cz - 1, 4, 5, 1, 1, 'dbrown'); for (const dx of [-1, 1, 2]) v.set(x + dx, 1, cz - 2, 'white'); v.box(x, cz, 2, 3, 2, 12, 'brown'); v.ell(x + 1, 6.4, cz + 1.5, 1.8, 2.6, 2.4, 'brown'); }
    v.ell(cx, 10.4, cz + 3, 4.6, 3.6, 7.2, 'brown', (i, y) => col(y));
    v.ell(cx, 12.8, cz - 2, 3.4, 2.8, 3.4, 'brown', (i, y) => col(y));
    for (let z = cz + 9; z < D; z++) { const t = (z - cz - 9) / (D - cz - 10), w = Math.max(1, Math.round(5 - t * 4)), th = Math.max(2, Math.round(7 - t * 4)), y0 = 22 + Math.floor((z - cz - 9) / 3), x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + th; y++) for (let x = x0; x < x0 + w; x++) v.set(x, y, z, col(y)); }
    for (let z = cz - 6; z <= cz - 3; z++) for (let x = 9; x <= 14; x++) for (let y = 34; y <= 37; y++) v.set(x, y, z, 'brown');
    v.box(9, cz - 12, 6, 8, 37, 1, 'tan'); // Unterkiefer
    for (let z = cz - 12; z < cz - 5; z += 2) { v.set(9, 38, z, 'white'); v.set(14, 38, z, 'white'); }
    v.box(9, cz - 12, 6, 9, 40, 1, 'white'); v.box(9, cz - 11, 6, 8, 40, 1, 'brown'); v.box(9, cz - 12, 6, 9, 41, 3, 'brown'); v.box(10, cz - 12, 4, 1, 41, 2, 'brown');
    v.box(9, cz - 9, 6, 7, 38, 2, 'brown');
    v.set(9, 43, cz - 7, 'tyellow'); v.set(14, 43, cz - 7, 'tyellow'); v.set(9, 43, cz - 6, 'black'); v.set(14, 43, cz - 6, 'black');
    v.box(9, cz - 10, 6, 8, 44, 2, 'brown'); v.box(10, cz - 12, 4, 2, 44, 1, 'dbrown'); v.box(9, cz - 6, 6, 3, 46, 1, 'dbrown');
    for (const s2 of [7, 15]) { for (let z = cz - 3; z <= cz - 1; z++) v.set(s2, 29, z, 'brown'); v.set(s2, 30, cz - 3, 'white'); }
    for (let z = cz - 2; z < cz + 12; z += 2) { let y = 50; while (y > 0 && !v.get(11, y, z)) y--; if (y > 0) { v.set(11, y + 1, z, 'dbrown'); v.set(12, y + 1, z, 'dbrown'); } }
  }
  /* ---------- Brachiosaurus (frisst am hohen Baum) ---------- */
  { const cx = 25.5, cz = 35;
    const col = (y) => (y < 30 ? 'lgray' : y > 38 ? 'dblue' : 'sblue');
    for (const [x, z, h] of [[22, cz - 5, 27], [28, cz - 5, 27], [22, cz + 4, 22], [28, cz + 4, 22]]) { v.box(x - 1, z - 1, 4, 4, 1, 1, 'dgray'); v.box(x, z, 2, 2, 2, h, 'sblue'); }
    v.ell(cx, 14, cz, 4.8, 3.8, 9, 'sblue', (i, y) => col(y));
    for (let k = 0; k < 14; k++) { const z = cz - 7 - Math.floor(k * 0.55), y0 = 38 + k * 2, w = k < 5 ? 3 : 2, x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + 4; y++) for (let x = x0; x < x0 + w; x++) for (let dz = 0; dz < 2; dz++) v.set(x, y, z + dz, col(Math.min(y, 38))); }
    const H = 38 + 13 * 2 + 2, hz = cz - 7 - Math.floor(13 * 0.55);
    v.box(24, hz - 3, 3, 5, H, 3, 'sblue'); v.box(24, hz - 4, 3, 2, H, 2, 'sblue'); v.box(25, hz - 2, 1, 2, H + 3, 2, 'sblue');
    v.set(24, H + 2, hz - 1, 'black'); v.set(26, H + 2, hz - 1, 'black'); v.box(24, hz - 4, 3, 1, H, 1, 'dgray');
    for (let z = cz + 9; z <= D - 1; z++) { const y0 = Math.max(1, Math.round(1 + (D - 1 - z) * 2.2)), th = 3 + Math.floor((D - 1 - z) / 3), w = z < cz + 11 ? 3 : 2, x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + th; y++) for (let x = x0; x < x0 + w; x++) v.set(x, y, z, col(Math.min(y, 38))); }
  }
  v.hollow();
  /* ---------- Baby-Triceratops (Cameo) am Teich ---------- */
  { const tx = 4, tz = 30;
    for (const [a, b] of [[0, 0], [3, 0], [0, 2], [3, 2]]) v.box(tx + a, tz + b, 1, 1, 1, 3, 'orange');
    v.box(tx, tz, 4, 3, 4, 3, 'orange'); v.box(tx + 1, tz, 2, 3, 7, 1, 'dred'); v.box(tx - 2, tz, 2, 3, 5, 3, 'orange'); v.box(tx - 1, tz, 1, 3, 8, 2, 'nougat'); v.set(tx - 2, 8, tz, 'lyellow'); v.set(tx - 2, 8, tz + 2, 'lyellow'); v.set(tx - 3, 6, tz + 1, 'lyellow'); v.set(tx - 2, 7, tz + 1, 'black'); }
  /* ---------- Flugsaurier (Cameo) auf Glas-Ständer über dem Gehege ---------- */
  { const px = 33, pz = 38; let y = 1; for (let k = 0; k < 13; k++) { P('round', px, pz, y, 'tclear'); y += 3; }
    v.box(px - 1, pz - 1, 3, 3, y, 1, 'dtan'); v.box(px - 5, pz, 11, 1, y + 1, 1, 'orange'); v.box(px - 3, pz - 1, 7, 3, y + 1, 1, 'orange'); v.box(px - 5, pz, 1, 1, y + 2, 1, 'dtan'); v.box(px + 5, pz, 1, 1, y + 2, 1, 'dtan');
    v.box(px, pz - 6, 1, 6, y + 2, 1, 'lyellow'); v.box(px, pz - 2, 1, 4, y + 3, 1, 'dred'); v.set(px, y + 3, pz - 3, 'black'); }

  /* ---------- Aussichtsturm ---------- */
  { const ax = 39, az = 17, AH = 30;
    for (const [a, b] of [[0, 0], [4, 0], [0, 4], [4, 4]]) v.box(ax + a, az + b, 1, 1, 1, AH, 'brown');
    for (const [a, b, r] of [[1, 0, 0], [1, 4, 0], [0, 1, 1], [4, 1, 1]]) for (const y of [4, 16]) P('lattice', ax + a, az + b, y, 'dbrown', { w: 3, d: 1, h: 10, r });
    v.box(ax - 1, az - 1, 7, 7, AH + 1, 1, 'dbrown'); v.box(ax - 1, az - 1, 7, 7, AH + 2, 1, 'tan');
    for (let i = 0; i < 6; i += 2) { P('fence', ax - 1 + i, az - 1, AH + 3, 'brown', { w: 2, d: 1, h: 3 }); P('fence', ax - 1 + i, az + 5, AH + 3, 'brown', { w: 2, d: 1, h: 3 }); }
    for (const [a, b] of [[-1, -1], [5, -1], [-1, 5], [5, 5]]) v.box(ax + a, az + b, 1, 1, AH + 3, 9, 'brown');
    v.box(ax - 1, az - 1, 7, 7, AH + 12, 1, 'dbrown'); v.hip(ax - 1, az - 1, 7, 7, AH + 13, 'dgreen', 'lime');
    v.part('ladder', ax + 2, az + 4.44, 1, 'dbrown', { h: AH + 1, free: true });
    ranger(ax + 1, az, AH + 3, { r: 0, mouth: 3 }); F(ax + 3, az + 1, AH + 3, { c: 'azure', l: 'dblue', h: 'yellow', hat: 1, acc: 'azure', mouth: 2, r: 0 });
  }
  /* ---------- Safari-Jeep mit Ranger und Forscher ---------- */
  { const jx = 44, jz = 3, L = 9;
    v.box(jx + 1, jz + 1, 3, L - 2, 1, 3, 'dgray');
    v.box(jx, jz, 5, L, 4, 3, 'dgreen'); for (let z = jz; z < jz + L; z++) for (const x of [jx, jx + 4]) v.set(x, 5, z, 'tan');
    v.box(jx + 1, jz, 3, 1, 4, 3, 'dgray'); v.set(jx, 5, jz, 'tyellow'); v.set(jx + 4, 5, jz, 'tyellow');
    v.box(jx, jz, 5, 2, 7, 1, 'dgreen'); v.smooth(jx, jz, 5, 2, 7);
    v.box(jx, jz + 2, 5, 1, 7, 3, 'tclear'); v.box(jx, jz + 2, 5, 1, 10, 1, 'dgray');
    for (const x of [jx, jx + 3]) { v.box(x, jz + 4, 2, 1, 7, 1, 'black'); v.box(x, jz + 5, 2, 1, 7, 5, 'black'); }
    for (const x of [jx, jx + 4]) v.box(x, jz + 7, 1, 1, 7, 6, 'dgray'); v.box(jx, jz + 7, 5, 1, 13, 1, 'dgray');
    v.box(jx + 1, jz + 7, 3, 2, 7, 2, 'tan');
    for (const z of [jz + 1, jz + 6]) { wheel(v, jx - 1, z, 1, 'dgray', { s: 1 }); wheel(v, jx + 5, z, 1, 'dgray', { s: 1 }); }
    ranger(jx, jz + 4, 8, { seat: true, r: 2 }); sci(jx + 3, jz + 4, 8, { seat: true, r: 2, h: 'black', mouth: 2 }); }
  ranger(41, 5, 1, { r: 3, mouth: 2 });

  /* ---------- Davor: Weg, Laternen, Palmfarne, Hinweisschild ---------- */
  for (const [x, z] of [[2, 1], [32, 1], [52, 17], [36, 17]]) P('lamp', x, z, 1, 'black', { h: 11 });
  for (const [x, z] of [[1, 18], [33, 4], [60, 3], [62, 14], [38, 2], [59, 20]]) { for (let k = 0; k < 2; k++) P('round', x, z, 1 + k * 3, 'brown'); P('leaf', x - 2, z - 2, 7, 'green', { w: 5, d: 5, h: 1, free: true }); P('leaf', x - 1.5, z - 1.5, 8, 'lime', { w: 4, d: 4, h: 1, r: 1, free: true }); }
  for (const [x, z] of [[34, 10], [56, 9], [61, 26], [35, 24]]) P('plant', x, z, 1, 'dgreen', { h: 2 });
  // Schild mit Fußspur
  v.box(50, 12, 1, 1, 1, 6, 'dbrown'); v.box(49, 12, 4, 1, 7, 4, 'lime'); v.set(50, 9, 12, 'dgreen'); v.set(51, 9, 12, 'dgreen'); v.set(50, 8, 12, 'dgreen');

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
    const floor = (y === FE || y === F1) && x > X0 && x < X1 && z > Z0;
    if (y === 0 || floor || y === TOP + 1) v.tile.add(k);
  }
  return v;
} };
