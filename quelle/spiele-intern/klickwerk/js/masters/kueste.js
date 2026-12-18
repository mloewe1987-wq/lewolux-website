// Master-Set der Serie 'kueste': Leuchtturm Möwenfels mit Wärterhaus, Hafen und Strand (Innenausbau: Turm mit Wendeltreppe,
// Wachraum, Laternenraum mit Leuchtoptik; Wärterhaus mit Stube, Küche, Schlafzimmer und Kinderzimmer – Rückseite offen)
import { V, fig, fence, wheel } from '../kit.js';

/* ================= Hilfen ================= */
const HS = (i, j, s = 0) => { const x = Math.sin(i * 12.9898 + j * 78.233 + s * 37.719) * 43758.5453; return x - Math.floor(x); };
function vn(x, z, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const a = HS(xi, zi, s), b = HS(xi + 1, zi, s), c = HS(xi, zi + 1, s), d = HS(xi + 1, zi + 1, s);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
/** Abschluss: glatte Oberflächen nach pred, aber nie dort, wo etwas aufsteht (dann Noppen) */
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
/** Figur (klassisch). r: 2 = schaut nach vorn, 0 = nach hinten (zur offenen Puppenhaus-Seite) */
function fg(v, x, z, y, shirt, legs, hair, o = {}) { return fig(v, x, z, y, shirt, legs, hair || 'none', { r: 2, ...o }); }
/** Sitz mit Lehne vorn (Blick nach hinten, +z): Fläche 2×1 bei z, Lehne bei z-1. Rückgabe: Sitzhöhe */
function seatB(v, x, z, y, c, h = 2, back = 5) { v.box(x, z, 2, 1, y, h, c); if (back) v.box(x, z - 1, 2, 1, y, h + back, c); v.seatArea(x, z, 2, 1, y + h); return y + h; }
/** Tisch: 4 Beine + Platte */
function table(v, x, z, y, w, d, c = 'brown', leg = 'dbrown', lh = 3) { for (const [a, b] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) v.box(x + a, z + b, 1, 1, y, lh, leg); v.box(x, z, w, d, y + lh, 1, c); return y + lh + 1; }
/** runder Tisch: Fuß + Rundplatte 2×2 */
function rtable(v, x, z, y, c = 'brown') { v.part('round', x + 0.5, z + 0.5, y, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, z, y + 3, c, { w: 2, d: 2, h: 1, free: true }); return y + 4; }
function gull(v, x, z, y) { v.box(x, z, 1, 1, y, 2, 'white'); v.box(x - 1, z, 3, 1, y + 2, 1, 'lgray'); v.box(x, z, 1, 1, y + 3, 1, 'white'); return v; }
function topY(v, x, z, w = 1, d = 1) { let m = 0; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let y = 140; y >= 0; y--) if (v.cells.has(v.k(x + i, y, z + j))) { m = Math.max(m, y + 1); break; } return m; }
/** Strandkorb (Cameo der Serie): Blick nach vorn (-z), 6×4 */
function strandkorb(v, x0, z0, y, c = 'blue') {
  v.box(x0, z0, 6, 4, y, 1, 'dbrown');
  v.walls(x0, z0, 6, 4, y + 1, 3, 'white', (i, j) => ((i + j) % 2 ? c : 'white'));
  v.box(x0 + 1, z0 + 1, 4, 2, y + 1, 3, 'white');
  v.box(x0 + 1, z0, 4, 3, y + 4, 1, 'yellow'); v.box(x0 + 1, z0 + 2, 4, 1, y + 5, 5, 'yellow');
  for (let i = 0; i < 6; i++) v.box(x0 + i, z0 + 3, 1, 1, y + 4, 11, i % 2 ? c : 'white');
  for (const x of [x0, x0 + 5]) { v.box(x, z0, 1, 3, y + 4, 3, (x % 2) ? c : 'white'); v.box(x, z0 + 1, 1, 2, y + 7, 8, (x % 2) ? 'white' : c); v.box(x, z0, 1, 1, y + 7, 1, 'brown'); }
  v.box(x0, z0, 6, 4, y + 15, 1, 'white');
  for (let i = 0; i < 6; i++) v.part('slope', x0 + i, z0, y + 16, i % 2 ? c : 'white', { w: 1, d: 2, r: 0 });
  v.box(x0, z0 + 2, 6, 2, y + 16, 3, c); v.box(x0, z0 + 2, 6, 2, y + 19, 1, 'white');
  return y + 5;
}
/** kleiner Leuchtturm (Molenfeuer) aus Rundsteinen mit Galerie */
function miniLight(v, x, z, y, n = 5, a = 'red', b = 'white') {
  for (let k = 0; k < n; k++) v.part('round', x, z, y + k * 3, k % 2 ? b : a, { w: 2, d: 2, h: 3, free: true });
  let yy = y + n * 3;
  v.part('round', x - 1, z - 1, yy, 'black', { w: 4, d: 4, h: 1, free: true });
  for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; v.part('bar', x + 0.5 + Math.cos(an) * 1.6, z + 0.5 + Math.sin(an) * 1.6, yy + 1, 'black', { h: 2, free: true }); }
  v.part('round', x, z, yy + 1, 'tyellow', { w: 2, d: 2, h: 3, free: true });
  v.part('round', x, z, yy + 4, a, { w: 2, d: 2, h: 1, free: true });
  v.part('cone', x, z, yy + 5, a, { w: 2, d: 2, h: 2, free: true });
  return yy + 7;
}

/* ================= Master-Set ================= */
export const MASTER = { id: 'kueste-meister', n: 'Leuchtturm Möwenfels', o: 'Master-Set · Leuchtturm mit Wärterhaus und Hafen', f: 'Früher wohnten Leuchtturmwärter mit ihrer Familie direkt neben dem Turm. Jede Nacht stiegen sie die Wendeltreppe hinauf, um die Lampe anzuzünden und die Linse zu putzen – bei Sturm blieben sie die ganze Nacht oben.', master: true, b() {
  const v = V(), W = 52, D = 38;
  const TX = 25, TZ = 28.5; // Turmmitte
  /* ---------- Gelände: Meer, Strand, Fels-Plateau, Dünen, Mole ---------- */
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { const n = vn(i / 3, j / 3, 4), h = HS(i, j, 4); v.set(i, 0, j, h > 0.993 ? 'white' : n < 0.38 ? 'blue' : n > 0.82 ? 'sky' : 'azure'); }
  const shore = (i) => 3 + Math.round(vn(i / 4, 0.5, 2) * 2);
  const beach = (i, j) => i >= 21 && j >= shore(i) && j < 22;
  // Höhen des Fels-Plateaus (in Platten) – Klippen vorn und links, oben Wiese
  const plat = (i, j) => {
    if (j < 17 || i < 13) return 0;
    const n = vn(i / 2.3, j / 2.3, 7);
    let h = 11;
    if (j <= 20) h = Math.min(h, Math.round((j - 16.6) * 3 + n * 2.4));
    if (i <= 17) h = Math.min(h, Math.round((i - 12.6) * 2.6 + n * 2.4));
    return Math.max(0, h);
  };
  const dune = (i, j) => (i < 21 && j >= 18 ? 2 + Math.round(vn(i / 3, j / 3, 9) * 3) : 0);
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    const b = beach(i, j), hp = plat(i, j), hd = dune(i, j);
    if (b || hp || hd) v.set(i, 0, j, 'dtan');
    if (b) { const wet = j === shore(i); v.set(i, 1, j, wet ? 'dtan' : vn(i / 3, j / 3, 6) > 0.72 ? 'lyellow' : HS(i, j, 7) > 0.97 ? 'white' : 'tan'); }
    const hh = Math.max(hd, hp);
    const HH = (a, b) => Math.max(dune(a, b), plat(a, b));
    for (let k = 1; k <= hh; k++) {
      const top = k === hh, nn = vn(i / 4, Math.floor((k - 1) / 3) * 0.7 + j / 4, 5);
      const exp = HH(i - 1, j) < k || HH(i + 1, j) < k || HH(i, j - 1) < k || HH(i, j + 1) < k || i === 0 || j === D - 1 || i === W - 1;
      let c = !exp ? 'dgray' : nn < 0.55 ? 'lgray' : 'dgray';
      if (hd >= hp) c = top ? (vn(i / 3, j / 3, 3) > 0.66 ? 'lime' : 'tan') : (k > hh - 2 && exp ? 'tan' : 'dtan');
      else if (top && hh >= 9) c = vn(i / 4, j / 4, 3) > 0.74 ? 'lime' : vn(i / 5, j / 5, 9) < 0.2 ? 'dgreen' : 'green';
      else if (top) c = vn(i / 2, j / 2, 2) > 0.55 ? 'dgray' : 'lgray';
      v.set(i, k, j, c);
    }
  }
  // Kiesweg auf dem Plateau (Treppe → Turmtür und Haustür)
  for (let i = 22; i <= 47; i++) for (let j = 21; j <= 23; j++) if (plat(i, j) === 11) v.set(i, 11, j, HS(i, j, 12) > 0.9 ? 'white' : 'lgray');
  // Holztreppe vom Strand hinauf (in die Klippe gesetzt)
  for (let s = 0; s < 5; s++) for (let x = 44; x <= 46; x++) { const z = 15 + s, top = 4 + 2 * s; for (let k = 1; k <= 12; k++) v.set(x, k, z, k < top ? (k === top - 1 ? ((x + s) % 2 ? 'dtan' : 'tan') : 'brown') : null); }
  for (let x = 44; x <= 46; x++) for (let z = 20; z <= 22; z++) for (let k = 1; k <= 11; k++) v.set(x, k, z, k === 11 ? 'lgray' : 'dgray');
  for (const x of [43, 47]) for (let s = 0; s < 5; s++) { const z = 15 + s, top = 4 + 2 * s; for (let k = 1; k < top; k++) v.set(x, k, z, 'dgray'); }
  // Mole (Stein) mit Molenfeuer und Holzsteg
  for (let i = 0; i <= 20; i++) for (let j = 13; j <= 15; j++) { v.set(i, 0, j, 'dgray'); for (let k = 1; k <= 4; k++) v.set(i, k, j, k === 4 ? ((i + j) % 2 ? 'lgray' : 'white') : (i + k + j) % 3 ? 'dgray' : 'lgray'); }
  for (let i = 0; i <= 20; i++) for (let j = 16; j <= 17; j++) { v.set(i, 0, j, 'dgray'); for (let k = 1; k <= 4; k++) v.set(i, k, j, k === 4 ? ((i + j) % 2 ? 'lgray' : 'white') : (i + k + j) % 3 ? 'dgray' : 'lgray'); }
  for (const [x, z] of [[10, 5], [11, 5], [10, 8], [11, 8], [10, 11], [11, 11]]) v.part('round', x, z, 1, 'dbrown', { w: 1, d: 1, h: 3, free: true });
  for (let j = 5; j <= 12; j++) for (const x of [10, 11]) v.set(x, 4, j, x === 10 ? 'dtan' : 'brown');
  for (const [x, z] of [[5, 13], [13, 13], [18, 13]]) { v.part('round', x, z, 5, 'black', { w: 1, d: 1, h: 2, free: true }); v.part('rtile', x, z, 7, 'black', { w: 1, d: 1, h: 1, free: true }); }
  miniLight(v, 1, 13.5, 5, 4, 'red', 'white');
  fg(v, 15, 16, 5, 'yellow', 'yellow', 'yellow', { outfit: 6, hat: 4, r: 2 }); // Angler auf der Mole
  v.part('bar', 17, 15, 5, 'brown', { h: 6, free: true });
  /* ---------- Krabbenkutter (Cameo) im Hafenbecken ---------- */
  { const cx = 5.5, z0 = 1, L = 11;
    const hw = (j) => { const t = (j - z0) / L; if (t < 0 || t > 1) return 0; return t < 0.35 ? 2.6 * Math.sqrt(t / 0.35) : 2.6; };
    for (let j = z0; j < z0 + L; j++) { const w = hw(j + 0.5); if (w < 0.6) continue; const bow = j - z0 < 3;
      for (let i = Math.floor(cx - w + 0.3); i < Math.ceil(cx + w - 0.3); i++) { const edge = Math.abs(i + 0.5 - cx) > w - 1.05, top = bow ? 6 : 5;
        for (let y = 1; y <= top; y++) { let c = y === 1 ? 'dred' : y === 2 ? 'white' : 'dgreen'; if (y === top) { if (!edge && !bow) continue; c = 'white'; } if (y === 4 && !edge && !bow) c = (i + j) % 2 ? 'dtan' : 'tan'; v.set(i, y, j, c); } } }
    v.walls(4, 7, 3, 4, 5, 8, 'white', (i, j, k) => (k >= 3 && k <= 5 && !((i === 0 || i === 2) && (j === 0 || j === 3)) ? 'tclear' : k === 7 ? 'dgreen' : 'white'));
    v.box(3, 6, 5, 6, 13, 1, 'white'); v.box(4, 7, 3, 4, 14, 1, 'lgray'); v.part('dish', 4, 9, 15, 'white', { w: 2, d: 2, h: 2, free: true });
    v.box(5, 4, 1, 1, 5, 20, 'black'); v.box(5, 4, 1, 1, 25, 1, 'yellow'); v.part('hbar', 1, 4, 16, 'black', { w: 9, d: 1, h: 2, free: true });
    for (const nx of [1, 9]) v.part('sail', nx, 4, 3, 'dgreen', { w: 1, d: 1, h: 16, r: 1, free: true });
    v.part('crate', 6, 5, 5, 'orange', { w: 1, d: 1, h: 2, free: true }); v.part('crate', 6, 6, 5, 'blue', { w: 1, d: 1, h: 2, free: true });
    fg(v, 4, 5, 5, 'yellow', 'yellow', 'yellow', { outfit: 6, hat: 4 });
    gull(v, 5, 7, 15);
  }
  // Boje mit Möwe, Buhne aus Holzpfählen, Schwimmer mit Ring
  v.part('round', 15, 4, 1, 'red', { w: 2, d: 2, h: 3, free: true }); v.part('cone', 15, 4, 4, 'red', { w: 2, d: 2, h: 3, free: true });
  for (let j = 0; j < 7; j++) for (const x of [49, 50]) v.part('round', x, j, beach(x, j) ? 2 : 1, 'dbrown', { w: 1, d: 1, h: (j + x) % 2 ? 4 : 5, free: true });
  gull(v, 50, 1, 6);
  /* ---------- Strand: Strandkörbe, Schirm, Sandburg, Familie ---------- */
  strandkorb(v, 24, 10, 2, 'blue'); strandkorb(v, 31, 11, 2, 'red');
  fg(v, 25, 11, 7, 'white', 'dblue', 'yellow', { seat: true, mouth: 2 });
  for (let k = 0; k < 4; k++) v.part('round', 40, 7, 2 + k * 3, 'white', { w: 1, d: 1, h: 3, free: true });
  v.part('umbrella', 37.5, 4.5, 14, 'red', { w: 6, d: 6, h: 3, c2: 'white', free: true });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) v.set(37 + i, 2, 8 + j, j % 2 ? 'white' : 'dpink');
  { const sx = 44, sz = 5; v.box(sx, sz, 4, 4, 2, 3, 'tan'); v.box(sx + 1, sz + 1, 2, 2, 5, 3, 'tan');
    for (const [x, z] of [[sx, sz], [sx + 3, sz], [sx, sz + 3], [sx + 3, sz + 3]]) { v.part('round', x, z, 5, 'tan', { w: 1, d: 1, h: 3, free: true }); v.part('cone', x, z, 8, 'tan', { w: 1, d: 1, h: 2, free: true }); }
    v.part('round', sx + 1, sz + 1, 8, 'tan', { w: 2, d: 2, h: 3, free: true }); v.part('flag', sx + 1.5, sz + 1.5, 11, 'red', { w: 1, d: 1, h: 6, free: true });
    for (let i = sx - 1; i <= sx + 4; i++) for (const j of [sz - 1, sz + 4]) v.set(i, 1, j, 'azure');
    fg(v, 44, 11, 2, 'orange', 'blue', 'dbrown', { mouth: 2 }); v.part('round', 47, 11, 2, 'yellow', { w: 1, d: 1, h: 2, free: true }); v.part('bar', 47, 12, 2, 'red', { h: 3, free: true }); }
  v.part('round', 29, 6, 2, 'red', { w: 1, d: 1, h: 1, free: true }); v.part('rtile', 30, 7, 2, 'coral', { w: 1, d: 1, h: 1, free: true }); // Krebs, Muschel
  for (const [x, z] of [[23, 16], [27, 18], [35, 17], [40, 18], [48, 14]]) v.part('plant', x, z, topY(v, x, z), (x + z) % 2 ? 'sgreen' : 'lime', { w: 1, d: 1, h: 2, free: true });
  /* ---------- Dünen links: Bootsschuppen, Wäscheleine, Bank ---------- */
  { const bx = 2, bz = 25, by = topY(v, 4, 28);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) for (let k = 1; k < by; k++) if (!v.get(bx + i, k, bz + j)) v.set(bx + i, k, bz + j, 'dtan');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) for (let k = by; k < 30; k++) v.set(bx + i, k, bz + j, null);
    v.walls(bx, bz, 9, 7, by, 9, 'dbrown', (i, j, k) => (j === 0 && i >= 2 && i <= 6 && k < 7 ? null : (i + k) % 3 === 0 ? 'brown' : 'dbrown'));
    v.box(bx, bz, 9, 7, by + 9, 1, 'dbrown');
    v.sub('Schuppendach', () => v.gable(bx - 1, bz - 1, 11, 9, by + 10, 'dgray', 'x', 'dbrown', 'black'));
    v.part('hull', bx + 3, bz + 1, by, 'white', { w: 3, d: 5, h: 2, free: true }); v.part('hull', bx + 3, bz + 1, by + 2, 'blue', { w: 3, d: 5, h: 1, free: true });
    v.part('bar', bx + 7, bz + 1, by, 'brown', { h: 7, free: true });
  }
  { const y1 = Math.max(topY(v, 3, 33), topY(v, 13, 33)); // Wäscheleine mit Unterhose des Wärters
    for (const x of [3, 13]) { for (let k = 1; k < y1; k++) if (!v.get(x, k, 33)) v.set(x, k, 33, 'dtan'); v.box(x, 33, 1, 1, y1, 15, 'dbrown'); }
    const yl = y1 + 13; v.part('hbar', 3, 33, yl - 2, 'white', { w: 11, d: 1, h: 2, free: true });
    [['red', 2], ['white', 2], ['azure', 2], ['yellow', 1]].reduce((x, [c, w]) => { v.part('sail', x, 33, yl - 4, c, { w, d: 1, h: 5, free: true }); return x + w + 0.25; }, 4.4);
  }
  { const y = 5; v.box(6, 16, 1, 2, y, 2, 'black'); v.box(9, 16, 1, 2, y, 2, 'black'); v.box(6, 16, 4, 2, y + 2, 1, 'brown'); v.box(6, 17, 4, 1, y + 3, 3, 'brown');
    fg(v, 7, 16, y + 3, 'dblue', 'dblue', 'white', { seat: true, hat: 1, acc: 'white' }); }
  for (const [x, z] of [[0, 19], [5, 22], [14, 20], [12, 27], [1, 37], [16, 31], [6, 36]]) v.part('plant', x, z, topY(v, x, z), (x + z) % 2 ? 'sgreen' : 'lime', { w: 1, d: 1, h: 2, free: true });
  for (const [x, z, c] of [[13, 23, 'dpink'], [15, 24, 'pink'], [12, 36, 'dpink']]) v.part('bush', x, z, topY(v, x, z, 2, 2), c === 'pink' ? 'green' : 'dgreen', { w: 2, d: 2, h: 2 });

  /* ---------- Leuchtturm ---------- */
  const Y0 = 12;
  const band = (y) => (y < 15 ? 'dgray' : y === 51 || y === 72 ? 'dgray' : y < 51 ? (Math.floor((y - 15) / 9) % 2 ? 'white' : 'red') : y < 72 ? (Math.floor((y - 52) / 10) % 2 ? 'white' : 'red') : 'red');
  const openBack = (dx, dz, y) => y >= 15 && y <= 70 && dz > 1.2 && Math.abs(dx) < dz * 1.05 * Math.min(1, (71 - y) / 7);
  for (let y = Y0; y <= 84; y++) {
    const r = y < 51 ? 4.6 : y === 51 ? 4.75 : 4.1, inner = y <= 51 ? 3.45 : 2.95;
    for (let i = 19; i <= 31; i++) for (let j = 22; j <= 35; j++) {
      const dx = i + 0.5 - TX, dz = j + 0.5 - TZ, dd = Math.hypot(dx, dz);
      if (dd > r) continue;
      if (dd < inner) { if (y === Y0) v.set(i, y, j, (i + j) % 2 ? 'white' : 'lgray'); continue; }
      if (openBack(dx, dz, y)) continue;
      v.set(i, y, j, band(y));
    }
  }
  // Fenster und Tür (vorn)
  v.part('door', 24, 24, Y0, 'dgreen', { w: 2, d: 1, h: 7, c2: 'white' });
  for (const y of [24, 42, 60, 76]) { if (y === 76) { for (let k = 0; k < 6; k++) for (const [x, z] of [[24, 31], [25, 31]]) v.set(x, y + k, z, null); v.part('window', 24, 32, y, 'white', { w: 2, d: 1, h: 6, c2: 'tclear' }); } if (y >= 52) for (let k = 0; k < 6; k++) { v.set(24, y + k, 25, null); v.set(25, y + k, 25, null); } v.part('window', 24, 24, y, 'white', { w: 2, d: 1, h: 6, c2: 'tclear' }); }
  v.part('lamp', 22, 22, Y0, 'black', { h: 9 });
  // Wendeltreppe um die Mittelsäule (30 Stufen, je 2 Platten), Ende auf dem Wachraum-Boden (y 72)
  const stepCells = [];
  for (let k = 0; k < 30; k++) {
    const a0 = k * Math.PI / 6, hk = 13 + 2 * k, cells = [];
    for (let i = 20; i <= 30; i++) for (let j = 24; j <= 33; j++) {
      const dx = i + 0.5 - TX, dz = j + 0.5 - TZ, dd = Math.hypot(dx, dz), inner = hk + 1 <= 50 ? 3.45 : 2.95;
      if (dd < 0.9 || dd > inner - 0.02) continue;
      let da = Math.atan2(dz, dx) - a0; da = ((da % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
      if (da < -0.8 || da > 0.2) continue;
      cells.push([i, j]);
    }
    stepCells.push(cells);
    for (const [i, j] of cells) { v.set(i, hk, j, 'brown'); v.set(i, hk + 1, j, (i + j + k) % 2 ? 'dtan' : 'tan'); }
  }
  for (let y = 13; y <= 71; y++) for (const i of [24, 25]) v.set(i, y, 28, y % 6 === 0 ? 'dgray' : 'lgray');
  // Wachraum-Boden (y 72) mit Treppenloch
  const hole = new Set(); for (let k = 25; k <= 28; k++) for (const [i, j] of stepCells[k]) hole.add(i * 100 + j); for (const [i, j] of stepCells[29]) hole.delete(i * 100 + j);
  for (let i = 20; i <= 30; i++) for (let j = 24; j <= 33; j++) { const dd = Math.hypot(i + 0.5 - TX, j + 0.5 - TZ); if (dd < 2.95 && !hole.has(i * 100 + j)) v.set(i, 72, j, 'dgray'); }
  // Erdgeschoss im Turm: Ölfässer, Taurolle, Rettungsring
  v.part('barrel', 22, 26, 13, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('barrel', 22, 30, 13, 'dgreen', { w: 1, d: 1, h: 3, free: true });
  // Wachraum: Pult mit Logbuch und Funkgerät, Wärter auf dem Hocker, Leiter zur Galerie
  { const F = 73;
    table(v, 23, 26, F, 3, 1, 'brown', 'dbrown', 3);
    v.part('tile', 23, 26, F + 4, 'white', { w: 1, d: 1, h: 1, free: true }); v.box(25, 26, 1, 1, F + 4, 2, 'black'); v.set(25, F + 5, 26, 'tgreen');
    v.part('round', 24, 26, F + 4, 'white', { w: 1, d: 1, h: 1, free: true });
    v.box(23, 27, 2, 1, F, 2, 'dbrown');
    fg(v, 23, 27, F + 2, 'dblue', 'dblue', 'white', { seat: true, hat: 1, acc: 'gold', r: 2 });
    v.part('ladder', 21.45, 28, F, 'dgray', { w: 1, d: 1, h: 12, r: 1, free: true });
    v.part('roomlamp', 22, 29, F, 'dgray', { w: 1, d: 1, h: 5, c2: 'tyellow' });
  }
  // Galerie (y 85) mit Geländer
  for (let i = 18; i <= 32; i++) for (let j = 21; j <= 36; j++) { const dd = Math.hypot(i + 0.5 - TX, j + 0.5 - TZ); if (dd <= 5.0) v.set(i, 85, j, 'black'); }
  for (let n = 0; n < 26; n++) { const an = n / 26 * Math.PI * 2; v.part('bar', TX - 0.5 + Math.cos(an) * 4.3, TZ - 0.5 + Math.sin(an) * 4.3, 86, 'black', { h: 4, free: true }); }
  // Laternenraum: Sockel, Glas mit Sprossen, Linse (Leuchtoptik), Wärter putzt die Scheibe
  for (let y = 86; y <= 96; y++) for (let i = 20; i <= 30; i++) for (let j = 23; j <= 34; j++) {
    const dx = i + 0.5 - TX, dz = j + 0.5 - TZ, dd = Math.hypot(dx, dz); if (dd > 3.9 || dd < 2.9) continue;
    const an = (Math.atan2(dz, dx) + Math.PI * 2 + Math.PI / 8) % (Math.PI / 4), mull = an < 0.18 || an > Math.PI / 4 - 0.18;
    v.set(i, y, j, y <= 87 ? 'red' : y === 96 ? 'black' : mull ? 'black' : 'tclear');
  }
  [['gold', 1], ['tclear', 1], ['tyellow', 3], ['tclear', 1], ['tyellow', 3], ['tclear', 1], ['gold', 1]].reduce((y, [c, h]) => { v.part('round', TX - 1, TZ - 1, y, c, { w: 2, d: 2, h, free: true }); return y + h; }, 86);
  fg(v, 24, 26, 86, 'dblue', 'dblue', 'white', { hat: 1, acc: 'gold', r: 2, mouth: 2 });
  // Dach der Laterne: gestufte Kuppel, Kegel, Blitzableiter
  [[97, 4.0, 'red'], [98, 3.4, 'red'], [99, 2.7, 'red'], [100, 2.0, 'dgray']].forEach(([y, r, c]) => v.cyl(TX, TZ, r, y, 1, c));
  v.part('cone', TX - 1, TZ - 1, 101, 'red', { w: 2, d: 2, h: 3, free: true });
  v.part('bar', TX - 0.5, TZ - 0.5, 104, 'black', { h: 6, free: true });
  gull(v, 29, 29, 86);

  /* ---------- Wärterhaus (Rückseite offen): EG Stube + Küche, OG Kinderzimmer + Schlafzimmer ---------- */
  const X0 = 31, X1 = 47, Z0 = 24, Z1 = 33, PX = 39; // Trennwand bei PX
  for (let i = X0; i <= X1; i++) for (let j = Z0; j <= Z1; j++) v.set(i, 12, j, i < PX ? ((i + Math.floor(j / 3)) % 2 ? 'nougat' : 'brown') : i === PX ? 'white' : ((i + j) % 2 ? 'white' : 'sblue'));
  const wallC = (i, j, k, y) => (y === 13 ? 'lgray' : 'white');
  for (let y = 13; y <= 34; y++) {
    if (y === 24) { // Geschossdecke + dunkles Gurtgesims
      for (let i = X0; i <= X1; i++) for (let j = Z0; j <= Z1; j++) v.set(i, 24, j, 'dbrown');
      continue;
    }
    const k = y < 24 ? y - 13 : y - 25;
    for (let i = X0; i <= X1; i++) v.set(i, y, Z0, wallC(i, Z0, k, y));
    for (let j = Z0; j <= Z1; j++) { v.set(X0, y, j, wallC(X0, j, k, y)); v.set(X1, y, j, wallC(X1, j, k, y)); }
    for (let j = Z0 + 1; j <= Z1; j++) if (!((j === 29 || j === 30) && k < 7)) v.set(PX, y, j, 'white');
  }
  // Fensterläden (bündig) und Fenster/Tür vorn, Fenster seitlich
  const shut = (x, y, n = 5) => { for (let kk = 0; kk < n; kk++) { v.set(x, y + kk, Z0, 'dgreen'); v.set(x + 3, y + kk, Z0, 'dgreen'); } };
  for (const x of [33, 41]) { shut(x - 1, 15); v.part('window', x, Z0, 15, 'white', { w: 2, d: 1, h: 5, c2: 'tclear' }); }
  v.part('door', 36, Z0, 13, 'dgreen', { w: 2, d: 1, h: 8, c2: 'white' }); v.set(36, 22, Z0, 'tyellow'); v.set(37, 22, Z0, 'tyellow');
  v.box(36, Z0 - 1, 2, 1, 12, 1, 'lgray');
  for (const x of [33, 36, 41, 44]) { shut(x - 1, 27); v.part('window', x, Z0, 27, 'white', { w: 2, d: 1, h: 5, c2: 'tclear' }); }
  for (const y of [15, 27]) v.part('window', X0, 31, y, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
  // Decke OG, Traufe, Satteldach (abnehmbar), Schornstein außen an der Küchenseite
  for (let i = X0 - 1; i <= X1 + 1; i++) for (let j = Z0 - 1; j <= Z1 + 1; j++) v.set(i, 35, j, i < X0 || i > X1 || j < Z0 ? 'white' : 'white');
  v.sub('Dach', () => v.gable(X0 - 1, Z0 - 1, X1 - X0 + 3, Z1 - Z0 + 3, 36, 'dred', 'x', 'white', 'dred'));
  for (let y = 12; y <= 55; y++) for (const j of [28, 29]) v.set(X1 + 2, y, j, y === 55 ? 'dgray' : (y + j) % 4 ? 'dred' : 'red');
  v.part('round', X1 + 2, 28, 56, 'tclear', { w: 1, d: 1, h: 2, free: true }); v.part('round', X1 + 2, 28, 58, 'white', { w: 1, d: 1, h: 1, free: true });
  /* Stube: Treppe, Kachelofen, Sofa, Sessel mit Wärter, Couchtisch, Standuhr, Bücherregal, Bild vom Leuchtturm */
  for (let s = 0; s < 6; s++) for (const x of [32, 33]) for (let y = 13; y <= 14 + 2 * s; y++) v.set(x, y, 25 + s, y === 14 + 2 * s ? 'dtan' : 'brown');
  for (const x of [32, 33]) for (let j = 25; j <= 29; j++) v.set(x, 24, j, null);
  v.part('fence', 34, 25, 25, 'dbrown', { w: 2, d: 1, h: 3, r: 1 }); v.part('fence', 34, 27, 25, 'dbrown', { w: 2, d: 1, h: 3, r: 1 });
  for (let y = 13; y <= 21; y++) for (const [x, z] of [[37, 31], [38, 31], [37, 32], [38, 32]]) v.set(x, y, z, y === 21 ? 'tan' : (y + x + z) % 2 ? 'teal' : 'sgreen');
  v.box(37, 31, 2, 2, 22, 1, 'white');
  v.box(34, 25, 2, 2, 13, 2, 'dred'); v.box(34, 25, 2, 1, 15, 3, 'dred');
  v.part('tile', 35, 26, 15, 'yellow', { w: 1, d: 1, h: 1, free: true });
  rtable(v, 35, 28, 13, 'brown'); v.part('round', 35, 28, 17, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('round', 36, 29, 17, 'tyellow', { w: 1, d: 1, h: 2, free: true });
  { const sy = seatB(v, 34, 31, 13, 'dgreen', 2, 4); fg(v, 34, 31, sy, 'dblue', 'dblue', 'white', { seat: true, hat: 1, acc: 'gold', r: 0 }); }
  v.part('round', 36, 32, 13, 'dgray', { w: 1, d: 1, h: 1, free: true }); // Katzennapf
  v.box(38, 25, 1, 1, 13, 10, 'dbrown'); v.set(38, 20, 25, 'lyellow'); v.set(38, 19, 25, 'white'); v.part('round', 38, 25, 23, 'dbrown', { w: 1, d: 1, h: 1, free: true });
  for (let y = 15; y <= 20; y++) v.set(PX, y, 27, ['white', 'black', 'white', 'black', 'white', 'black'][y - 15]); for (let y = 15; y <= 20; y++) { v.set(PX, y, 26, 'dbrown'); v.set(PX, y, 28, 'dbrown'); }
  /* Küche: Herd mit Topf, Spüle, Anrichte mit Tellern, Tisch mit Stühlen, Wärterin kocht, Kind isst, Katze */
  v.box(44, 25, 3, 2, 13, 8, 'black'); v.box(44, 25, 3, 2, 21, 1, 'dgray'); v.set(45, 16, 25, 'torange'); v.set(45, 17, 25, 'torange');
  v.part('round', 44, 25, 22, 'silver', { w: 1, d: 1, h: 2, free: true }); v.part('round', 46, 26, 22, 'red', { w: 1, d: 1, h: 2, free: true });
  v.box(46, 27, 1, 4, 13, 8, 'white'); v.box(46, 27, 1, 4, 21, 1, 'lgray'); v.part('tile', 46, 28, 22, 'tblue', { w: 1, d: 2, h: 1, free: true }); v.part('bar', 46, 30, 22, 'silver', { h: 1, free: true });
  v.box(40, 25, 1, 3, 13, 6, 'brown'); v.box(40, 25, 1, 3, 19, 1, 'tan'); for (const z of [25, 26, 27]) { v.part('round', 40, z, 20, z === 26 ? 'sblue' : 'white', { w: 1, d: 1, h: 1, free: true }); }
  for (let y = 21; y <= 22; y++) for (const z of [25, 27]) v.set(40, y, z, 'brown'); v.box(40, 25, 1, 3, 23, 1, 'brown');
  table(v, 41, 28, 13, 2, 3, 'brown', 'dbrown');
  v.part('round', 41, 28, 17, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('plate', 41, 28, 18, 'orange', { w: 1, d: 1, h: 1, free: true }); v.part('round', 42, 30, 17, 'tan', { w: 1, d: 1, h: 1, free: true });
  { const sy = seatB(v, 41, 32, 13, 'dbrown', 2, 0); fg(v, 41, 32, sy, 'red', 'blue', 'yellow', { seat: true, mouth: 2, r: 2 }); }
  fg(v, 44, 27, 13, 'white', 'dblue', 'brown', { outfit: 3, acc: 'red', r: 0 });
  v.part('round', 43, 29, 13, 'orange', { w: 1, d: 1, h: 2, free: true });
  /* OG links: Kinderzimmer mit Bett, Spielzeugkiste, Leuchtturm-Modell (Westerhever-Cameo) und Fernrohr am Fenster */
  { const F = 25;
    v.box(35, 30, 3, 3, F, 2, 'dbrown'); v.box(35, 30, 3, 3, F + 2, 1, 'white'); v.box(35, 30, 2, 3, F + 3, 1, 'azure'); v.box(37, 31, 1, 1, F + 3, 1, 'white'); v.box(38, 30, 1, 3, F, 6, 'dbrown');
    v.part('crate', 36, 26, F, 'red', { w: 2, d: 2, h: 3 });
    for (let k = 0; k < 4; k++) v.part('round', 38, 27, F + k * 1, k % 2 ? 'white' : 'red', { w: 1, d: 1, h: 1, free: true }); v.part('round', 38, 27, F + 4, 'tyellow', { w: 1, d: 1, h: 1, free: true }); v.part('cone', 38, 27, F + 5, 'red', { w: 1, d: 1, h: 1, free: true });
    fg(v, 36, 28, F, 'yellow', 'dblue', 'orange', { mouth: 2, r: 0 });
    v.part('rtile', 32, 31, F, 'blue', { w: 2, d: 2, h: 1, free: true });
  }
  /* OG rechts: Schlafzimmer mit Doppelbett, Nachttischen, Lampen, Kleiderschrank, Teppich, Buddelschiff */
  { const F = 25;
    v.box(43, 28, 4, 5, F, 2, 'dbrown'); v.box(43, 28, 4, 5, F + 2, 1, 'white');
    for (let i = 43; i <= 45; i++) for (let j = 28; j <= 32; j++) v.set(i, F + 3, j, (i + j) % 2 ? 'sblue' : 'white');
    v.box(46, 28, 1, 5, F, 7, 'dbrown'); v.box(45, 29, 1, 1, F + 3, 1, 'white'); v.box(45, 31, 1, 1, F + 3, 1, 'white');
    v.box(46, 27, 1, 1, F, 3, 'brown'); v.part('roomlamp', 46, 27, F + 3, 'gold', { w: 1, d: 1, h: 3, c2: 'lyellow' });
    v.box(40, 25, 1, 3, F, 9, 'brown'); for (let y = F; y < F + 9; y++) v.set(40, y, 26, 'dbrown');
    for (let i = 40; i <= 42; i++) for (let j = 29; j <= 32; j++) v.set(i, F, j, (i === 40 || i === 42 || j === 29 || j === 32) ? 'dred' : 'red');
    v.part('round', 46, 33, F, 'tclear', { w: 1, d: 1, h: 2, free: true }); v.part('crate', 43, 33, F, 'brown', { w: 2, d: 1, h: 3 });
  }
  for (let x = 18; x < 43; x += 2) if (plat(x, 20) < 11 && plat(x + 1, 20) < 11 && plat(x, 21) === 11 && plat(x + 1, 21) === 11) v.part('fence', x, 21, 12, 'white', { w: 2, d: 1, h: 3 });
  /* ---------- Plateau-Deko: Fahnenmast, Bank, Briefkasten, Regentonne, Blumen, Möwen, Nebelhorn ---------- */
  v.part('flag', 30, 22, 12, 'red', { w: 1, d: 1, h: 16, free: true });
  { const y = 12; v.box(40, 21, 1, 1, y, 2, 'black'); v.box(42, 21, 1, 1, y, 2, 'black'); v.box(40, 21, 3, 1, y + 2, 1, 'brown'); v.box(40, 22, 3, 1, y + 3, 3, 'brown'); }
  v.box(48, 23, 1, 1, 12, 5, 'dbrown'); v.box(48, 23, 1, 1, 17, 2, 'yellow');
  v.part('barrel', 48, 32, 12, 'dgreen', { w: 1, d: 1, h: 4, free: true });
  for (const [x, z, c] of [[32, 23, 'red'], [34, 23, 'yellow'], [39, 23, 'pink'], [42, 23, 'white'], [45, 23, 'red'], [29, 34, 'purple'], [19, 30, 'yellow'], [20, 35, 'red']]) v.part('flower', x, z, topY(v, x, z), c, { w: 1, d: 1, h: 1, free: true });
  for (const [x, z] of [[18, 22], [48, 36], [33, 36], [18, 34]]) v.part('bush', x, z, topY(v, x, z, 2, 2), 'green', { w: 2, d: 2, h: 2 });
  v.box(21, 35, 2, 2, 12, 3, 'dgray'); v.part('round', 21, 35, 15, 'lgray', { w: 2, d: 2, h: 2, free: true }); v.part('cone', 21, 35, 17, 'dgray', { w: 2, d: 2, h: 2, free: true }); // Nebelhorn
  gull(v, 49, 26, 12); gull(v, 40, 28, 52);
  fg(v, 46, 18, topY(v, 46, 18), 'red', 'dblue', 'dbrown', { r: 2, mouth: 2 }); // Besucherin auf der Treppe
  return fin(v, (x, y, z, c) => y === 0 || (c === 'dtan' && y === 4) || c === 'lgray' && y === 4 || (y === 12 && (x >= 31 && x <= 47 || Math.hypot(x + 0.5 - 25, z + 0.5 - 28.5) < 3.4)) || y === 72 || y === 24 && x > 31 && x < 47 || y === 1 && c === 'tan');
} };
