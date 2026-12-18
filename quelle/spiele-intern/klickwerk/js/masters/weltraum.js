// Master-Set der Serie „Weltraum“: Mondbasis mit Rakete auf der Startrampe
// Vorne eine Reihe aufgeschnittener Habitat-Module (Kantine, Kommandozentrale, Labor, Schlafkabinen, Luftschleuse),
// hinten Startrampe mit Rakete, Gewächshaus-Modul, Mondfähre, Satellitenschüssel, Rover, Krater – und ein UFO.
import { V, fig, wheel } from '../kit.js';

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
/** Astronaut im Raumanzug (weiß, Helm) oder Crew im Overall */
const astro = (v, x, z, y, acc = 'red', o = {}) => fig(v, x, z, y, 'white', 'white', 'white', { outfit: 6, hat: 2, acc, ...o });
const crew = (v, x, z, y, c = 'orange', hair = 'dbrown', o = {}) => fig(v, x, z, y, c, c, hair, { outfit: 1, acc: 'white', ...o });
/** Krater: dunkler Boden, erhöhter Rand */
function crater(v, cx, cz, r) {
  for (let i = Math.floor(cx - r - 2); i <= cx + r + 2; i++) for (let j = Math.floor(cz - r - 2); j <= cz + r + 2; j++) {
    const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz);
    if (d < r - 0.6) v.set(i, 0, j, d < r * 0.45 ? 'black' : 'dgray');
    else if (d < r + 0.7) v.set(i, 1, j, HS(i, j, 3) < 0.4 ? 'white' : 'lgray');
  }
}
/** aufgeschnittenes Röhren-Modul entlang x (hintere Hälfte steht, vorne offen – orangefarbene Schnittkante).
 *  caps: { [x]: 'door' | 'window' | 'wall' } */
function tube(v, x0, x1, z0, z1, yb, caps = {}, o = {}) {
  const cz = (z0 + z1 + 1) / 2, r = (z1 - z0 + 1) / 2, ytop = yb + Math.ceil(r / 0.4) + 1;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = yb; y <= ytop; y++) {
    const dz = z + 0.5 - cz, dy = (y + 0.5 - yb) * 0.4, d = Math.hypot(dz, dy);
    const a = Math.atan2(dy, dz), CUT = 2.15;
    if (d > r || a > CUT) continue;
    const cap = caps[x];
    const shell = d > r - (a > CUT - 3 / r ? 2.2 : 1.1);
    if (!shell && !cap) continue;
    let c;
    if (shell) {
      c = cap ? 'lgray' : (x - x0) % 4 === 0 && a < CUT - 3 / r ? (x - x0 === 4 && o.code ? o.code : 'lgray') : o.win && Math.abs(a - 1.0) < 0.12 && (x - x0) % 4 === 2 ? 'tblue' : 'white';
    } else {
      if (cap === 'door' && z >= cz + 0.5 && z <= cz + 2.5 && y < yb + 9) continue;
      c = cap === 'window' && Math.hypot(dz - 3, dy - 3.2) < 1.6 ? (Math.hypot(dz - 3, dy - 3.2) < 1.0 ? 'tblue' : 'white') : cap === 'door' && z >= cz - 0.5 && z <= cz + 3.5 && y < yb + 10 ? ((y + z) % 2 ? 'yellow' : 'black') : 'lgray';
    }
    v.set(x, y, z, c);
  }
  // Schnittkante: in jeder Lage die vordersten zwei Schalenzellen orange (so trägt die Lage darunter)
  for (let x = x0; x <= x1; x++) { if (caps[x]) continue; for (let y = yb + 3; y <= ytop; y++) { let zf = null; for (let z = z0; z <= z1; z++) if (v.get(x, y, z)) { zf = z; break; } if (zf == null) continue; for (const z of [zf, zf + 1]) if (v.get(x, y, z) && z + 0.5 < cz + 1 && (x - x0) % 4 !== 0) v.set(x, y, z, 'white'); } }
  // Stützen vorne an der Schnittkante (vom Boden bis unter die unterste Schalenzelle)
  for (const x of o.pillars || []) {
    let best = null;
    for (let z = z0; z + 0.5 < cz; z++) for (let y = yb; y <= ytop; y++) if (v.get(x, y, z)) { if (!best || y < best[1]) best = [z, y]; break; }
    if (best) for (let y = yb; y < best[1]; y++) v.set(x, y, best[0], 'lgray');
  }
  return { cz, r, ytop };
}
/** Glaswand aus Fenster-Elementen (weiße Pfosten alle 3) */
function windowWall(v, x0, z0, x1, z1, y, h, open = () => false) {
  [[x0, z0, 1, 0, x1 - x0 + 1, 0], [x0, z1, 1, 0, x1 - x0 + 1, 2], [x0, z0, 0, 1, z1 - z0 + 1, 1], [x1, z0, 0, 1, z1 - z0 + 1, 3]].forEach(([sx, sz, dx, dz, L, r], si) => {
    const col = (x, z) => { for (let k = 0; k < h; k++) v.set(x, y + k, z, 'white'); };
    for (let u = 0; u < L; u++) {
      const x = sx + dx * u, z = sz + dz * u;
      if (u % 3 === 0 || u === L - 1) { col(x, z); continue; }
      if (u % 3 !== 1) continue;
      if (u + 1 >= L - 1 || open(u, si)) { col(x, z); col(x + dx, z + dz); continue; }
      v.part('window', x, z, y, 'white', { w: 2, d: 1, h, r, c2: 'tblue' });
    }
  });
}
function glassRoof(v, x0, x1, z0, z1, y) {
  let a = z0, b = z1, lv = 0;
  while (b - a + 1 >= 4) {
    const yy = y + lv * 3;
    for (let x = x0; x <= x1; x++) { const c = (x - x0) % 3 === 0 || x === x1 ? 'white' : 'tblue'; v.part('slope', x, a, yy, c, { w: 1, d: 2, h: 3, r: 0 }); v.part('slope', x, b - 1, yy, c, { w: 1, d: 2, h: 3, r: 2 }); }
    for (const x of [x0, x1]) for (let z = a + 2; z <= b - 2; z++) for (let k = 0; k < 3; k++) v.set(x, yy + k, z, (z + k) % 3 === 0 ? 'white' : 'tblue');
    a++; b--; lv++;
  }
  const rw = b - a + 1; if (rw > 0) v.box(x0, a, x1 - x0 + 1, rw, y + lv * 3, 1, 'white');
  return y + lv * 3 + 1;
}

/* ================= Maße ================= */
const YB = 4; // Innenboden der Module (Fundament y 1–2, Boden y 3)
const Z0 = 7, Z1 = 20, MZ0 = 5, MZ1 = 22; // Module r 7 (z 7–20), Kommandozentrale r 9 (z 5–22); Mitte z = 14

export const MASTER = {
  id: 'weltraum-meister', n: 'Mondbasis Selene', o: 'Master-Set · Raumhafen auf dem Mond',
  f: 'Auf dem Mond wiegt alles nur ein Sechstel so viel wie auf der Erde. 1971 hat der Astronaut Alan Shepard dort sogar zwei Golfbälle geschlagen!',
  master: true,
  b() {
    const v = V(), W = 60, D = 46;
    /* ---------- Mondoberfläche ---------- */
    ground(v, W, D, (i, j) => { const h = HS(i >> 1, j >> 1, 1); return h < 0.12 ? 'dgray' : h > 0.93 ? 'white' : 'lgray'; });
    for (const [x, z, r] of [[8, 2.5, 1.8], [44, 2, 1.4], [30.5, 41.5, 2.6], [47.5, 33.5, 1.3], [19.5, 26, 1.4], [3, 24.5, 1.5], [57, 43, 1.8]]) crater(v, x, z, r);
    // Fußspuren
    for (let x = 12; x < 27; x += 2) v.set(x, 0, 2 + (x % 4 === 0 ? 0 : 1), 'dgray');

    /* ---------- Fundament und Böden der Modulreihe ---------- */
    v.box(1, MZ0, 58, MZ1 - MZ0 + 1, 1, 2, 'dgray');
    for (let x = 1; x <= 58; x++) for (let z = MZ0; z <= MZ1; z++) { if ((x <= 12 || x >= 31) && (z < Z0 || z > Z1)) continue; v.set(x, 3, z, x <= 12 ? ((x + z) % 2 ? 'white' : 'lgray') : x <= 30 ? (((x >> 1) + (z >> 1)) % 2 ? 'dgray' : 'black') : x <= 42 ? 'white' : x <= 52 ? ((x + (z >> 1)) % 3 ? 'sblue' : 'white') : ((x + z) % 2 ? 'yellow' : 'black')); }
    for (const x of [1, 12, 13, 30, 31, 42, 43, 52, 53, 58]) { v.set(x, 1, MZ0, 'yellow'); }

    /* ---------- Module ---------- */
    tube(v, 1, 12, Z0, Z1, YB, { 1: 'window', 12: 'door' }, { win: true, pillars: [2, 7, 11], code: 'orange' });
    tube(v, 13, 30, MZ0, MZ1, YB, { 13: 'door', 30: 'door' }, { win: false, pillars: [14, 19, 24, 29], code: 'red' });
    tube(v, 31, 42, Z0, Z1, YB, { 31: 'door', 42: 'door' }, { win: true, pillars: [32, 38, 41], code: 'lime' });
    tube(v, 43, 52, Z0, Z1, YB, { 43: 'door', 52: 'door' }, { win: true, pillars: [44, 48, 51], code: 'azure' });
    tube(v, 53, 58, Z0, Z1, YB, { 53: 'door', 58: 'door' }, { pillars: [54, 57], code: 'yellow' });
    // Antennen und Warnleuchte auf dem Dach
    { let t = 0; for (let y = 40; y > 3; y--) if (v.get(27, y, 16)) { t = y; break; }
      P(v, 'round', 27, 16, t + 1, 'lgray', { h: 2 }); P(v, 'round', 27, 16, t + 3, 'tred', { h: 2 }); }
    // Solarpaneele auf den Modulen
    for (const [a, b] of [[2, 11], [32, 41], [44, 51]]) for (let x = a; x <= b; x++) { if (x === 5 || x === 47) continue; for (const z of [14, 15]) { let t = 0; for (let y = 40; y > 3; y--) if (v.get(x, y, z)) { t = y; break; } if (t) v.set(x, t + 1, z, x % 3 === 0 ? 'lgray' : 'dblue'); } }
    for (const x of [5, 47]) { let t = 0; for (let y = 40; y > 3; y--) if (v.get(x, y, 16)) { t = y; break; } P(v, 'round', x, 16, t + 1, 'lgray', { h: 1 }); P(v, 'bar', x, 16, t + 2, 'silver', { h: 6 }); }

    /* ================= Kantine (x 2–11) ================= */
    v.box(2, 17, 8, 2, YB, 5, 'white'); for (let x = 2; x <= 9; x++) v.set(x, YB + 3, 17, x % 2 ? 'lgray' : 'white'); v.box(2, 17, 8, 2, YB + 5, 1, 'lgray');
    v.box(2, 18, 2, 1, YB + 6, 2, 'black'); v.set(2, YB + 6, 18, 'tclear'); v.box(5, 18, 2, 1, YB + 6, 4, 'white'); v.set(5, YB + 7, 18, 'tgreen'); v.set(6, YB + 7, 18, 'tred'); v.set(5, YB + 9, 18, 'tblue');
    v.box(8, 18, 1, 1, YB + 6, 3, 'dgray'); P(v, 'round', 8, 17, YB + 6, 'white', { h: 1 });
    v.part('round', 10, 17, YB, 'tblue', { w: 2, d: 2, h: 3, free: true }); v.part('round', 10, 17, YB + 3, 'tblue', { w: 2, d: 2, h: 3, free: true }); v.part('round', 10, 17, YB + 6, 'white', { w: 2, d: 2, h: 1, free: true });
    for (const x of [3, 9]) v.box(x, 8, 1, 2, YB, 3, 'lgray'); v.box(3, 8, 7, 2, YB + 3, 1, 'white');
    for (const [x, z, c] of [[4, 8, 'red'], [5, 9, 'yellow'], [8, 8, 'lime'], [7, 8, 'orange']]) P(v, 'round', x, z, YB + 4, c, { h: 1 });
    P(v, 'rtile', 5, 8, YB + 4, 'white', { h: 1 }); P(v, 'rtile', 8, 9, YB + 4, 'white', { h: 1 });
    v.box(3, 10, 7, 1, YB, 2, 'dgray'); v.box(3, 7, 7, 1, YB, 2, 'dgray');
    crew(v, 3, 10, YB + 2, 'orange', 'black', { seat: true, mouth: 2 }); crew(v, 8, 10, YB + 2, 'blue', 'yellow', { seat: true, mouth: 2 });
    crew(v, 5, 7, YB + 2, 'red', 'dbrown', { seat: true, r: 0 });
    fig(v, 5, 16, YB, 'white', 'dgray', 'dbrown', { outfit: 3, hat: 3, acc: 'orange', mouth: 2 });
    P(v, 'round', 11, 8, YB, 'white', { h: 2 }); P(v, 'plant', 11, 8, YB + 2, 'green', { h: 2 });

    /* ================= Kommandozentrale (x 14–29) ================= */
    // Bildschirmwand auf der Innenseite der Kuppel: Radar, Erde, Raketen-Status
    for (let x = 15; x <= 28; x++) for (let y = YB + 6; y <= YB + 15; y++) for (let z = 18; z <= MZ1; z++) {
      const c0 = v.get(x, y, z); if (!c0 || c0 === 'orange') continue;
      const dz = z + 0.5 - 14, dy = (y + 0.5 - YB) * 0.4; if (Math.hypot(dz, dy) < 9 - 1.15) continue;
      const scr = x <= 18 ? 0 : x <= 24 ? 1 : 2, lx = x - [15, 19, 25][scr], ly = y - YB - 6;
      const edge = ly === 0 || ly === 9 || x === 15 || x === 18 || x === 19 || x === 24 || x === 25 || x === 28;
      let c = 'black';
      if (!edge) c = scr === 0 ? (Math.abs(Math.hypot(lx - 1.5, ly - 4.5) - 2) < 0.6 ? 'tgreen' : 'dgreen') : scr === 1 ? (Math.hypot(lx - 2.5, (ly - 4.5) * 0.6) < 2.4 ? (HS(lx, ly, 4) < 0.4 ? 'green' : 'tblue') : 'dblue') : (ly % 2 ? (lx < 1 + (ly % 3) ? 'tyellow' : 'black') : 'tred');
      v.set(x, y, z, c); break;
    }
    // Konsolen-Bogen mit Knöpfen
    for (let a = 0.45; a <= Math.PI - 0.45; a += 0.08) { const x = Math.floor(22 + Math.cos(a) * 5.6), z = Math.floor(14 + Math.sin(a) * 5.6); v.box(x, z, 1, 1, YB, 3, 'lgray'); v.set(x, YB + 3, z, 'dgray'); }
    for (let a = 0.6; a <= Math.PI - 0.6; a += 0.4) { const x = Math.floor(22 + Math.cos(a) * 5.6), z = Math.floor(14 + Math.sin(a) * 5.6); P(v, 'tile', x, z, YB + 4, ['tred', 'tgreen', 'tyellow', 'tblue'][Math.round(a * 10) % 4], { h: 1 }); }
    // Crew an den Konsolen (Blick zu den Bildschirmen)
    for (const [x, z, c, hair] of [[17, 15, 'blue', 'black'], [21, 16, 'red', 'orange'], [25, 15, 'blue', 'yellow']]) { v.box(x, z, 2, 1, YB, 2, 'black'); v.box(x, z - 1, 2, 1, YB, 5, 'dgray'); crew(v, x, z, YB + 2, c, hair, { seat: true, r: 0 }); }
    // Holo-Tisch mit Mondmodell und Raumstation (Anspielung auf das Set), Kommandantin
    v.part('round', 20, 7, YB, 'dgray', { w: 4, d: 4, h: 1, free: true }); v.part('round', 21, 8, YB + 1, 'dgray', { w: 2, d: 2, h: 3, free: true }); v.part('round', 20, 7, YB + 4, 'black', { w: 4, d: 4, h: 1, free: true });
    v.part('round', 20.5, 7.5, YB + 5, 'tblue', { w: 3, d: 3, h: 1, free: true }); v.part('round', 21, 8, YB + 6, 'lgray', { w: 2, d: 2, h: 2, free: true }); v.part('dome', 21, 8, YB + 8, 'lgray', { w: 2, d: 2, h: 1, free: true });
    v.box(25, 7, 1, 1, YB, 5, 'lgray'); v.box(24, 7, 3, 1, YB + 5, 1, 'dblue'); v.box(25, 7, 1, 1, YB + 6, 2, 'white');
    fig(v, 17, 8, YB, 'white', 'dblue', 'dbrown', { outfit: 1, acc: 'gold', mouth: 2, r: 3 });
    P(v, 'round', 28, 10, YB, 'nougat', { h: 2 }); P(v, 'plant', 28, 10, YB + 2, 'green', { h: 2 });

    /* ================= Labor (x 32–41) ================= */
    v.box(32, 17, 9, 2, YB, 5, 'white'); for (let x = 32; x <= 40; x++) v.set(x, YB + 2, 17, x % 3 ? 'lgray' : 'white'); v.box(32, 17, 9, 2, YB + 5, 1, 'lgray');
    for (const [x, c] of [[33, 'tgreen'], [34, 'tred'], [35, 'tblue']]) P(v, 'round', x, 17, YB + 6, c, { h: 2 });
    v.box(37, 18, 1, 1, YB + 6, 3, 'black'); v.box(37, 17, 1, 1, YB + 8, 1, 'black'); P(v, 'round', 37, 17, YB + 6, 'white', { h: 1 });
    v.box(39, 18, 2, 1, YB + 6, 4, 'black'); v.set(39, YB + 7, 18, 'tblue'); v.set(40, YB + 7, 18, 'tblue'); v.set(39, YB + 8, 18, 'tgreen');
    v.box(41, 15, 1, 3, YB, 4, 'dgray'); for (let z = 15; z <= 17; z++) for (let k = 4; k < 8; k++) v.set(41, YB + k, z, k === 5 && z === 16 ? 'lime' : k === 6 && z === 16 ? 'tgreen' : 'tclear'); v.box(41, 15, 1, 3, YB + 8, 1, 'dgray'); // Proben-Tank mit Pflanze
    // Gesteinsproben auf dem Arbeitstisch
    for (const [x, z] of [[34, 11], [37, 11], [34, 12], [37, 12]]) v.box(x, z, 1, 1, YB, 4, 'lgray'); v.box(34, 11, 4, 2, YB + 4, 1, 'white');
    v.part('rock', 34, 11, YB + 5, 'dgray', { w: 1, d: 1, h: 2, free: true }); v.part('rock', 36, 12, YB + 5, 'lgray', { w: 2, d: 1, h: 2, free: true }); P(v, 'round', 35, 12, YB + 5, 'tclear', { h: 2 });
    fig(v, 35, 14, YB, 'white', 'dblue', 'black', { outfit: 8, acc: 'blue', mouth: 3 });
    // Satelliten-Modell auf einem Ständer (Anspielung auf das Set)
    P(v, 'round', 40, 9, YB, 'lgray', { h: 3 }); P(v, 'round', 40, 9, YB + 3, 'lgray', { h: 3 }); v.box(40, 9, 1, 1, YB + 6, 3, 'gold'); v.box(39, 9, 3, 1, YB + 9, 1, 'dblue'); P(v, 'round', 40, 9, YB + 10, 'white', { h: 1 });
    // Roboterarm
    v.box(32, 13, 2, 2, YB, 2, 'orange'); P(v, 'round', 32, 13, YB + 2, 'lgray', { h: 3 }); P(v, 'round', 32, 13, YB + 5, 'orange', { h: 1 }); v.box(32, 13, 1, 2, YB + 6, 1, 'lgray'); P(v, 'round', 32, 14, YB + 7, 'dgray', { h: 1 });

    /* ================= Schlafkabinen (x 44–51) ================= */
    for (const [x, z] of [[44, 16], [48, 16], [44, 18], [48, 18]]) v.box(x, z, 1, 1, YB, 9, 'lgray');
    v.box(44, 16, 5, 3, YB, 2, 'white'); v.box(44, 16, 5, 3, YB + 2, 1, 'dblue'); v.box(44, 18, 5, 1, YB + 3, 1, 'white');
    v.box(44, 16, 5, 3, YB + 7, 1, 'white'); v.box(44, 16, 5, 3, YB + 8, 1, 'purple'); v.box(44, 18, 5, 1, YB + 9, 1, 'white');
    P(v, 'round', 46, 17, YB + 9, 'nougat', { h: 2 }); // Teddy oben
    v.box(46, 12, 2, 1, YB, 3, 'dgray'); crew(v, 46, 12, YB + 3, 'azure', 'brown', { seat: true, mouth: 0 }); P(v, 'tile', 48, 17, YB + 3, 'red', { h: 1 });
    v.box(50, 14, 2, 5, YB, 9, 'lgray'); for (let z = 14; z <= 18; z++) { v.set(50, YB + 5, z, 'silver'); if (z % 2) for (let k = 0; k < 9; k++) if (k !== 5) v.set(50, YB + k, z, 'blue'); }
    P(v, 'round', 46, 10, YB, 'white', { h: 1 }); P(v, 'round', 47, 10, YB, 'pink', { h: 2 }); // Hausschuhe
    for (let x = 45; x <= 49; x++) for (let y = YB + 10; y <= YB + 13; y++) { const c = v.get(x, y, 19); if (c === 'white' || c === 'lgray') v.set(x, y, 19, (x + y) % 3 ? 'dblue' : 'tblue'); }

    /* ================= Luftschleuse (x 54–57) ================= */
    for (const z of [17, 18]) { astro(v, 54, z === 17 ? 15 : 17, YB, z === 17 ? 'red' : 'blue', { r: 1 }); }
    v.box(57, 17, 1, 2, YB, 2, 'lgray'); P(v, 'round', 57, 17, YB + 2, 'orange', { h: 3 }); P(v, 'round', 57, 18, YB + 2, 'white', { h: 3 });
    for (let x = 54; x <= 57; x++) { const y = YB + 12; if (v.get(x, y, 18)) v.set(x, y, 18, x % 2 ? 'tred' : 'tyellow'); }
    v.box(59, 13, 1, 6, 1, 2, 'dgray'); // Rampe/Podest vor der Außentür

    /* ---------- Gang zum Gewächshaus ---------- */
    for (let x = 27; x <= 28; x++) for (let z = 20; z <= 22; z++) for (let y = YB; y < YB + 8; y++) v.set(x, y, z, null);
    v.box(26, 23, 4, 4, 1, 3, 'dgray');
    for (let z = 23; z <= 26; z++) for (let k = 0; k < 8; k++) for (const x of [26, 29]) v.set(x, YB + k, z, k > 2 && k < 6 && z % 2 ? 'tblue' : 'white');
    v.box(26, 23, 4, 4, YB + 8, 1, 'white'); v.box(27, 23, 2, 4, YB + 9, 1, 'lgray');

    /* ---------- Gewächshaus-Modul ---------- */
    { const gx0 = 21, gx1 = 34, gz0 = 27, gz1 = 36;
      v.box(gx0, gz0, gx1 - gx0 + 1, gz1 - gz0 + 1, 1, 3, 'dgray');
      ground(v, gx1 - gx0 - 1, gz1 - gz0 - 1, (i, j) => ((i + j) % 2 ? 'white' : 'lgray'), gx0 + 1, gz0 + 1, 3);
      v.walls(gx0, gz0, gx1 - gx0 + 1, gz1 - gz0 + 1, YB, 2, 'white', (i, j) => (j === 0 && i >= 6 && i <= 7 ? null : 'white'));
      windowWall(v, gx0, gz0, gx1, gz1, YB + 2, 6, (u, si) => si === 0 && u === 7);
      for (let x = 27; x <= 28; x++) for (let k = 0; k < 8; k++) v.set(x, YB + k, gz0, k >= 7 ? 'white' : null);
      v.walls(gx0, gz0, gx1 - gx0 + 1, gz1 - gz0 + 1, YB + 8, 1, 'white');
      glassRoof(v, gx0, gx1, gz0, gz1, YB + 9);
      // Beete mit Salat, Tomaten, Möhren; Pflanzenlampen; Wassertank; Botanikerin
      for (const z0 of [29, 33]) for (let x = 22; x <= 33; x++) { if (x === 27 || x === 28) continue; for (let z = z0; z <= z0 + 1; z++) { v.set(x, YB, z, 'brown'); v.set(x, YB + 1, z, 'dbrown'); } }
      for (let x = 22; x <= 33; x++) { if (x === 27 || x === 28) continue; for (const z of [29, 30, 33, 34]) { const k = (x + z) % 3; if (k === 0) P(v, 'plant', x, z, YB + 2, 'lime', { h: 2 }); else if (k === 1) { P(v, 'round', x, z, YB + 2, 'dgreen', { h: 2 }); P(v, 'round', x, z, YB + 4, z < 32 ? 'red' : 'orange', { h: 1 }); } else P(v, 'flower', x, z, YB + 2, 'yellow', { h: 1 }); } }
      v.part('round', 22, 31, YB, 'tblue', { w: 2, d: 2, h: 3, free: true }); v.part('round', 22, 31, YB + 3, 'white', { w: 2, d: 2, h: 1, free: true });
      astro(v, 30, 31, YB, 'green', { hat: 0, mouth: 2 }); P(v, 'round', 32, 31, YB, 'teal', { h: 3 }); }

    /* ---------- Startrampe mit Rakete „Polaris II“ und Versorgungsturm ---------- */
    { const cx = 9.5, cz = 35.5;
      v.box(3, 29, 14, 14, 1, 2, 'lgray'); v.box(7, 33, 6, 6, 1, 2, 'black'); v.box(8, 34, 4, 4, 1, 1, 'orange');
      v.walls(3, 29, 14, 14, 3, 1, 'yellow', (i, j) => ((i + j) % 2 ? 'yellow' : 'black'));
      v.part('round', cx - 4, cz - 4, 3, 'dgray', { w: 8, d: 8, h: 1, free: true });
      for (const [dx, dz] of [[-2, -2], [0, -2], [-2, 0], [0, 0]]) P(v, 'cone', cx + dx, cz + dz, 4, 'dgray', { w: 2, d: 2, h: 3 });
      v.part('round', cx - 4, cz - 4, 7, 'white', { w: 8, d: 8, h: 1, free: true });
      for (const [dx, dz, r] of [[0, -1, 0], [0, 1, 2], [-1, 0, 3], [1, 0, 1]]) {
        const x0 = dx ? (dx < 0 ? cx - 3 - 2 : cx + 3) : cx - 0.5, z0 = dz ? (dz < 0 ? cz - 3 - 2 : cz + 3) : cz - 0.5;
        v.part('slope', x0, z0, 8, 'red', { w: 1, d: 2, h: 3, r: (r + 2) % 4, free: true });
      }
      const S1 = ['white', 'white', 'black', 'white', 'white', 'red', 'white', 'white', 'black'];
      let y = 8; for (const c of S1) { v.part('round', cx - 3, cz - 3, y, c, { w: 6, d: 6, h: 3, free: true }); y += 3; }
      v.part('round', cx - 3, cz - 3, y, 'black', { w: 6, d: 6, h: 1, free: true }); y += 1;
      for (const c of ['white', 'white', 'dgray', 'white', 'white', 'white']) { v.part('round', cx - 2, cz - 2, y, c, { w: 4, d: 4, h: 3, free: true }); y += 3; }
      v.part('window', cx - 0.5, cz - 2.35, y - 6, 'white', { w: 1, d: 1, h: 3, c2: 'tblue', free: true });
      v.part('round', cx - 2, cz - 2, y, 'red', { w: 4, d: 4, h: 1, free: true }); y += 1;
      v.part('cone', cx - 2, cz - 2, y, 'white', { w: 4, d: 4, h: 4, free: true }); y += 4;
      P(v, 'round', cx - 0.5, cz - 0.5, y, 'red', { h: 3 }); P(v, 'bar', cx - 0.5, cz - 0.5, y + 3, 'red', { h: 5 });
      // Versorgungsturm
      for (let k = 3; k < 64; k++) { const c = Math.floor((k - 3) / 6) % 2 ? 'white' : 'red'; v.box(15, 34, 2, 2, k, 1, c); }
      v.box(15, 34, 2, 2, 64, 1, 'dgray'); P(v, 'round', 15, 34, 65, 'tred', { h: 2 }); P(v, 'bar', 16, 35, 65, 'lgray', { h: 9 });
      for (const ay of [30, 50]) { v.box(13, 34, 4, 2, ay, 1, 'dgray'); v.box(13, 34, 1, 2, ay + 1, 1, 'yellow'); }
      v.part('ladder', 16.45, 34, 1, 'lgray', { w: 1, d: 1, h: 29, r: 1, free: true });
      astro(v, 14, 34, 51, 'orange', { r: 1 }); // auf dem Weg zur Kapsel
      // Treibstofftanks
      for (const [x, z, c] of [[1, 41, 'white'], [1, 38, 'orange']]) { v.part('round', x, z, 1, c, { w: 2, d: 2, h: 3, free: true }); v.part('round', x, z, 4, c, { w: 2, d: 2, h: 3, free: true }); v.part('dome', x, z, 7, c, { w: 2, d: 2, h: 1, free: true }); }
      v.box(3, 39, 1, 1, 3, 1, 'dgray'); }

    /* ---------- Habitat-Kuppel mit Fenstern und Schleusentür ---------- */
    { const hx = 40, hz = 30;
      v.cyl(hx, hz, 4.6, 1, 3, 'lgray', 0, (i, k, j) => (k === 2 && Math.hypot(i + 0.5 - hx, j + 0.5 - hz) > 3.7 ? 'white' : 'lgray'));
      v.part('dome', hx - 4, hz - 4, 4, 'white', { w: 8, d: 8, h: 7, free: true });
      v.box(39, 25, 2, 1, 1, 3, 'dgray'); v.box(39, 24, 2, 1, 1, 1, 'dgray');
      P(v, 'round', 44, 29, 4, 'lgray', { h: 1 }); P(v, 'bar', 44, 29, 5, 'silver', { h: 8 });
      astro(v, 41, 25, 1, 'purple'); }
    /* ---------- Beobachtungskuppel auf der Kommandozentrale ---------- */
    { let t = 0; for (let y = 50; y > 3; y--) if (v.get(22, y, 16)) { t = y; break; }
      if (t) { v.box(20, 15, 4, 3, t + 1, 1, 'lgray'); v.part('dome', 20, 14.5, t + 2, 'tclear', { w: 4, d: 4, h: 3, free: true }); } }
    /* ---------- Mondfähre (Anspielung aufs Set) ---------- */
    { for (const [x, z] of [[39, 38], [44, 38], [39, 43], [44, 43]]) { P(v, 'round', x, z, 1, 'gold', { h: 1 }); P(v, 'round', x, z, 2, 'lgray', { h: 3 }); P(v, 'round', x, z, 5, 'lgray', { h: 2 }); }
      v.box(39, 38, 6, 6, 7, 6, 'gold'); for (let x = 39; x <= 44; x++) { v.set(x, 9, 38, 'black'); v.set(x, 9, 43, 'black'); }
      v.box(40, 39, 4, 4, 13, 6, 'lgray'); v.set(41, 16, 39, 'black'); v.set(42, 16, 39, 'black'); v.set(41, 15, 39, 'tblue'); v.set(42, 15, 39, 'tblue');
      v.part('dish', 41, 40, 19, 'white', { w: 2, d: 2, h: 2, free: true });
      v.part('ladder', 41, 37, 1, 'lgray', { w: 1, d: 1, h: 6, free: true });
      astro(v, 37, 40, 1, 'blue', { r: 3 }); v.part('flag', 36, 42, 1, 'blue', { w: 1, d: 1, h: 10, free: true }); }

    /* ---------- Satellitenschüssel ---------- */
    for (let k = 0; k < 4; k++) v.part('round', 49, 41, 1 + k * 3, k % 2 ? 'white' : 'lgray', { w: 2, d: 2, h: 3, free: true });
    v.part('dish', 47, 39, 13, 'white', { w: 6, d: 6, h: 4, free: true });
    v.box(51, 43, 3, 2, 1, 3, 'dgray'); v.set(52, 3, 43, 'tgreen'); v.set(53, 2, 43, 'tred');

    /* ---------- Mond-Rover (6 Räder an Schwingen) ---------- */
    { const X = 51, Z = 26;
      for (const z of [Z, Z + 4, Z + 8]) for (const x of [X - 1, X + 6]) wheel(v, x, z, 1, 'lgray');
      for (const x of [X, X + 5]) { v.box(x, Z, 1, 10, 3, 1, 'dgray'); v.box(x, Z + 2, 1, 1, 4, 3, 'dgray'); v.box(x, Z + 7, 1, 1, 4, 3, 'dgray'); }
      v.box(X, Z + 1, 6, 8, 7, 1, 'lgray');
      v.box(X, Z + 1, 6, 8, 8, 2, 'white'); for (let x = X; x < X + 6; x++) v.set(x, 9, Z + 1, x % 2 ? 'gold' : 'white');
      v.box(X + 1, Z + 4, 4, 1, 10, 4, 'dgray'); v.box(X + 1, Z + 5, 4, 1, 10, 1, 'dgray');
      astro(v, X + 1, Z + 3, 10, 'yellow', { seat: true }); astro(v, X + 3, Z + 3, 10, 'lime', { seat: true, hat: 2 });
      v.box(X, Z + 6, 6, 3, 10, 1, 'dgray'); v.box(X, Z + 6, 6, 3, 11, 1, 'dblue');
      P(v, 'round', X + 5, Z + 8, 12, 'lgray', { h: 3 }); v.part('dish', X + 4.5, Z + 7.5, 15, 'white', { w: 2, d: 2, h: 2, free: true });
      v.box(X, Z, 6, 1, 8, 1, 'dgray'); v.set(X, 9, Z, 'tyellow'); v.set(X + 5, 9, Z, 'tyellow'); }

    /* ---------- UFO hinter dem Krater (Anspielung aufs Set) ---------- */
    { v.box(22, 40, 4, 4, 1, 1, 'dgray'); v.part('round', 21, 39, 2, 'silver', { w: 6, d: 6, h: 1, free: true }); v.part('round', 22, 40, 3, 'lgray', { w: 4, d: 4, h: 1, free: true });
      for (const [x, z] of [[26.1, 41.5], [20.9, 41.5], [23.5, 44.1], [23.5, 38.9]]) P(v, 'round', x, z, 3, 'tgreen', { h: 1 });
      v.box(23, 41, 2, 2, 4, 3, 'lime'); v.set(23, 6, 41, 'black'); v.set(24, 6, 41, 'black'); P(v, 'cone', 23, 42, 7, 'lime', { h: 2 }); P(v, 'cone', 24, 42, 7, 'lime', { h: 2 });
      }

    /* ---------- Vorne: Astronaut Ole beim Mond-Golf, Steine ---------- */
    astro(v, 28, 1, 1, 'red', { r: 3 }); P(v, 'bar', 30, 1, 1, 'silver', { h: 3 }); P(v, 'round', 31, 2, 1, 'white', { h: 1 });
    v.part('flag', 38, 2, 1, 'red', { w: 1, d: 1, h: 7, free: true }); v.set(38, 0, 2, 'black');
    v.part('rock', 2, 0, 1, 'dgray', { w: 2, d: 2, h: 2, free: true }); v.part('rock', 52, 1, 1, 'lgray', { w: 2, d: 2, h: 3, free: true }); v.part('rock', 19, 3, 1, 'white', { w: 1, d: 1, h: 1, free: true });
    return fin(v, (x, y, z, c) => y === 0 || (y === 3 && z >= MZ0 && z <= MZ1) || (y === 1 && (c === 'lgray' || c === 'white') && (z < MZ0 || z > MZ1)) || (y > 8 && z >= MZ0 && z <= MZ1 && x >= 1 && x <= 58 && (c === 'white' || c === 'lgray')));
  },
};
