// Master-Set der Serie 'hof': Großer Bauernhof Sonnenwiese – rote Scheune mit Stall und Heuboden, Fachwerk-Bauernhaus mit
// Bauernküche, Stube, Schlaf- und Kinderzimmer, Silo, Traktor mit Heuwagen, Weide, Schweinekoben, Hühnerstall, Gemüsegarten.
// Rückseiten offen wie ein Puppenhaus.
import { V, wheel, fig, discX, fence } from '../kit.js';

/* ================= Hilfen ================= */
const HS = (i, j, s = 0) => { const x = Math.sin(i * 12.9898 + j * 78.233 + s * 37.719) * 43758.5453; return x - Math.floor(x); };
function vn(x, z, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const a = HS(xi, zi, s), b = HS(xi + 1, zi, s), c = HS(xi, zi + 1, s), d = HS(xi + 1, zi + 1, s);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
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
function seatB(v, x, z, y, c, h = 2, back = 5) { v.box(x, z, 2, 1, y, h, c); if (back) v.box(x, z - 1, 2, 1, y, h + back, c); v.seatArea(x, z, 2, 1, y + h); return y + h; }
function seatX(v, x, z, y, c, dir = 1, h = 2, back = 5) { v.box(x, z, 1, 2, y, h, c); if (back) v.box(x - dir, z, 1, 2, y, h + back, c); v.seatArea(x, z, 1, 2, y + h); return y + h; }
function table(v, x, z, y, w, d, c = 'brown', leg = 'dbrown', lh = 3) { for (const [a, b] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) v.box(x + a, z + b, 1, 1, y, lh, leg); v.box(x, z, w, d, y + lh, 1, c); return y + lh + 1; }
function topY(v, x, z) { for (let y = 140; y >= 0; y--) if (v.cells.has(v.k(x, y, z))) return y + 1; return 0; }
function axle(v, x, z, y, w, hub = 'lgray', c = 'dgray', s = 0) {
  wheel(v, x - 0.9, z, y, hub, { s }); wheel(v, x + w - 0.1, z, y, hub, { s });
  for (const yy of [y + 1, y + 2]) { let i = 0; while (i < w) { const L = [8, 6, 4, 3, 2, 1].find((n) => n <= w - i); v.part('plate', x + i, z, yy, c, { w: L, d: 2, h: 1, free: true }); i += L; } }
  return y + 3;
}
function hay(v, x, z, y, w = 2, d = 2) { v.box(x, z, w, d, y, 3, 'yellow'); v.box(x, z, w, d, y + 3, 1, 'lyellow'); v.smooth(x, z, w, d, y + 3); return v; }
/** Tier in lokalen Koordinaten zeichnen: u = Länge (0 = Kopf), w = Breite; dir: 'fz' Kopf nach -z, 'px' Kopf nach +x, 'nx' Kopf nach -x */
function animal(x0, z0, L, dir) { return (u, w) => (dir === 'fz' ? [x0 + w, z0 + u] : dir === 'px' ? [x0 + (L - 1 - u), z0 + w] : [x0 + u, z0 + w]); }
/** Kuh (3 breit; groß: 8 lang mit Kopf 2 lang, klein (o.small): 6 lang für den Stall), o.bell = Glocke (Berta) */
function cow(v, x0, z0, y0, dir = 'fz', o = {}) {
  const sm = !!o.small, L = sm ? 6 : 8, hl = sm ? 1 : 2, P = animal(x0, z0, L, dir), S = (u, w, y, c) => { const [x, z] = P(u, w); v.set(x, y, z, c); };
  const b0 = hl, b1 = L - 2;
  for (const u of [b0, b1]) for (const w of [0, 2]) { S(u, w, y0, 'black'); for (let y = y0 + 1; y <= y0 + 4; y++) S(u, w, y, 'white'); }
  for (let u = b0; u <= b1; u++) for (let w = 0; w < 3; w++) for (let y = y0 + 5; y <= y0 + 10; y++) { if (y === y0 + 10 && w !== 1 && (u === b0 || u === b1)) continue; S(u, w, y, u === b0 || u === b1 ? 'white' : vn((u + x0) / 1.6, (w + z0) / 1.6 + y / 4, o.s || 3) > 0.62 ? (o.spot || 'black') : 'white'); }
  for (let u = 0; u < hl; u++) for (let w = 0; w < 3; w++) for (let y = y0 + 7; y <= y0 + 11; y++) S(u, w, y, u === 0 && y <= y0 + 8 ? 'pink' : 'white');
  S(0, 0, y0 + 10, 'black'); S(0, 2, y0 + 10, 'black');
  if (o.bell) S(hl - 1, 1, y0 + 7, 'gold');
  for (let y = y0 + 6; y <= y0 + 9; y++) S(L - 1, 1, y, y === y0 + 6 ? 'black' : 'white');
  for (const w of [0, 2]) { const [x, z] = P(hl - 1, w); v.part('cone', x, z, y0 + 12, 'lyellow', { w: 1, d: 1, h: 2, free: true }); }
}
/** Schwein (2 breit, 4 lang) */
function pig(v, x0, z0, y0, dir = 'fz', mud = false) {
  const P = animal(x0, z0, 5, dir), S = (u, w, y, c) => { const [x, z] = P(u, w); v.set(x, y, z, c); };
  for (const u of [1, 4]) for (const w of [0, 1]) S(u, w, y0, 'pink');
  for (let u = 1; u <= 4; u++) for (let w = 0; w < 2; w++) for (let y = y0 + 1; y <= y0 + 4; y++) S(u, w, y, mud && HS(u, w * 5 + y, 4) > 0.6 ? 'dbrown' : 'pink');
  // Rüssel (pink, deutlich abgesetzt), Augen, Ohren, Ringelschwanz – Mini-Schwein, sofort erkennbar
  for (let w = 0; w < 2; w++) for (let y = y0 + 2; y <= y0 + 3; y++) S(0, w, y, 'dpink');
  S(1, 0, y0 + 4, 'black'); S(1, 1, y0 + 4, 'black');
  for (const w of [0, 1]) { const [x, z] = P(1, w); v.part('cone', x, z, y0 + 5, 'dpink', { w: 1, d: 1, h: 1, free: true }); }
  { const [x, z] = P(4, 0); v.part('round', x, z, y0 + 5, 'dpink', { w: 1, d: 1, h: 1, free: true }); }
}
function chicken(v, x, z, y, c = 'white') { v.box(x, z, 1, 2, y, 3, c); v.box(x, z, 1, 1, y + 3, 3, c); v.box(x, z, 1, 1, y + 6, 1, 'red'); v.box(x, z + 1, 1, 1, y + 3, 1, c); return v; }
function cat(v, x, z, y, c = 'orange') { v.box(x, z, 1, 2, y, 2, c); v.box(x, z, 1, 1, y + 2, 2, c); v.part('cone', x, z, y + 4, c, { w: 1, d: 1, h: 1, free: true }); }
/** Fachwerk-Wandfarbe: u = Position entlang der Wand, u0 = Start (Ständer alle 3), k = Höhe im Geschoss, n Panel-Index, brace = Strebe in diesem Panel */
function fw(u, u0, k, kTop, brace) {
  const d = u - u0; if (d % 3 === 0) return 'dbrown';
  if (k === 0 || k === kTop) return 'dbrown';
  if (brace) { const t = (d % 3) - 1, s = Math.floor(d / 3) % 2 ? 1 - t : t; if (k >= 1 + s * 3 && k <= 3 + s * 3) return 'dbrown'; if (k >= kTop - 3 - (1 - s) * 3 && k <= kTop - 1 - (1 - s) * 3) return 'dbrown'; }
  return 'white';
}

/* ================= Master-Set ================= */
export const MASTER = { id: 'hof-meister', n: 'Großer Bauernhof Sonnenwiese', o: 'Master-Set · Scheune, Fachwerkhaus und Silo', f: 'Auf dem Heuboden über dem Stall lagerte man früher das Heu für den ganzen Winter. Das hatte einen schlauen Nebeneffekt: Das Heu hielt den Stall darunter warm – wie eine dicke Decke über den Kühen.', master: true, b() {
  const v = V(), W = 50, D = 42;
  /* ---------- Gelände: Wiese, Hofplatz (Kies), Weg ---------- */
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    const yard = i >= 13 && i <= 40 && j <= 21, path = (i >= 19 && i <= 23 && j >= 21 && j <= 40);
    const n = vn(i / 4, j / 4, 2);
    v.set(i, 0, j, yard || path ? (vn(i / 2.5, j / 2.5, 3) > 0.74 ? 'tan' : 'dtan') : n > 0.74 ? 'lime' : n < 0.18 ? 'dgreen' : 'green');
  }
  // Teich auf der Weide
  for (let i = 0; i <= 6; i++) for (let j = 11; j <= 17; j++) { const d = Math.hypot((i - 3) / 3.2, (j - 14) / 3.2); if (d < 1) v.set(i, 0, j, d < 0.55 ? 'blue' : 'azure'); }
  /* ---------- Fachwerk-Bauernhaus (x 1–19, z 27–37), Rückseite offen ---------- */
  const H0 = 1, H1 = 19, HZ0 = 27, HZ1 = 37, PX = 10;
  for (let i = H0; i <= H1; i++) for (let j = HZ0; j <= HZ1; j++) v.set(i, 1, j, i < PX ? ((i + j) % 2 ? 'lgray' : 'white') : i === PX ? 'dbrown' : ((i + Math.floor(j / 3)) % 2 ? 'nougat' : 'brown'));
  const winG = { 0: 1, 1: 1, 3: 1, 4: 1, 5: 1 }, winO = { 0: 1, 2: 1, 3: 1, 5: 1 };
  for (let y = 2; y <= 25; y++) {
    if (y === 14) { for (let i = H0; i <= H1; i++) for (let j = HZ0; j <= HZ1; j++) v.set(i, y, j, 'dbrown'); continue; }
    const up = y > 14, k = up ? y - 15 : y - 2, kTop = up ? 10 : 11;
    for (let i = H0; i <= H1; i++) { const n = Math.floor((i - H0) / 3); v.set(i, y, HZ0, fw(i, H0, k, kTop, up ? !winO[n] : false)); }
    for (let j = HZ0; j <= HZ1; j++) { const n = Math.floor((j - HZ0) / 3), br = n !== 1; v.set(H0, y, j, j === HZ1 ? 'dbrown' : fw(j, HZ0, k, kTop, br)); v.set(H1, y, j, j === HZ1 ? 'dbrown' : fw(j, HZ0, k, kTop, br)); }
    for (let j = HZ0 + 1; j <= HZ1; j++) if (!((j === 34 || j === 35) && k < 8)) v.set(PX, y, j, j === HZ1 ? 'dbrown' : 'white');
  }
  for (const n of Object.keys(winG).map(Number)) v.part('window', H0 + 1 + n * 3, HZ0, 5, 'white', { w: 2, d: 1, h: 5, c2: 'tclear' });
  for (const n of Object.keys(winO).map(Number)) v.part('window', H0 + 1 + n * 3, HZ0, 17, 'white', { w: 2, d: 1, h: 5, c2: 'tclear' });
  for (const x of [H0, H1]) for (const y of [5, 17]) v.part('window', x, 31, y, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
  v.part('door', 8, HZ0, 2, 'dgreen', { w: 2, d: 1, h: 9, c2: 'dbrown' });
  v.box(8, HZ0 - 1, 2, 1, 1, 1, 'lgray');
  for (let i = H0 - 1; i <= H1 + 1; i++) for (let j = HZ0 - 1; j <= HZ1 + 1; j++) v.set(i, 26, j, 'white');
  v.sub('Dach Bauernhaus', () => v.gable(H0 - 1, HZ0 - 1, H1 - H0 + 3, HZ1 - HZ0 + 3, 27, 'red', 'x', 'white', 'dred'));
  // Schornstein mit Rauch, Storchennest mit Storch auf dem First
  v.box(4, 32, 1, 2, 43, 6, 'dred'); v.box(4, 32, 1, 2, 49, 1, 'dgray'); v.part('round', 4, 32, 50, 'tclear', { w: 1, d: 1, h: 2, free: true }); v.part('round', 4, 32, 52, 'white', { w: 1, d: 1, h: 1, free: true });
  v.part('round', 15, 32, 43, 'dbrown', { w: 2, d: 2, h: 1, free: true }); v.part('round', 15, 32, 44, 'brown', { w: 2, d: 2, h: 1, free: true });
  v.box(15, 32, 1, 1, 45, 2, 'red'); v.box(15, 32, 1, 2, 47, 3, 'white'); v.box(15, 32, 1, 1, 50, 3, 'white'); v.set(15, 52, 32, 'black'); v.box(15, 31, 1, 1, 51, 1, 'orange');
  /* Bauernküche: Holzherd mit Ofenrohr, Küchenbuffet mit Tellern, Eckbank, großer Tisch, Bäuerin, Kind, Brot und Milch */
  { const F = 2;
    v.box(2, 34, 2, 2, F, 5, 'black'); v.box(2, 34, 2, 2, F + 5, 1, 'silver'); v.set(3, F + 2, 35, 'torange'); v.set(3, F + 2, 34, 'torange');
    for (let k = 0; k < 2; k++) v.part('round', 2, 35, F + 6 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.part('round', 3, 34, F + 6, 'dgray', { w: 1, d: 1, h: 2, free: true });
    v.box(9, 28, 1, 3, F, 5, 'brown'); v.box(9, 28, 1, 3, F + 5, 1, 'tan'); v.box(9, 28, 1, 3, F + 9, 1, 'brown');
    for (let y = F + 6; y <= F + 8; y++) for (const z of [28, 29, 30]) v.set(9, y, z, z === 29 && y !== F + 7 ? 'brown' : y === F + 7 ? (z % 2 ? 'sblue' : 'white') : 'brown');
    for (const z of [28, 30]) v.part('round', 9, z, F + 10, z === 28 ? 'red' : 'white', { w: 1, d: 1, h: 1, free: true });
    table(v, 4, 31, F, 3, 2, 'brown', 'dbrown');
    { const sy = seatX(v, 2, 30, F, 'dbrown', 1, 3, 0); v.box(2, 32, 1, 1, F, 3, 'dbrown'); fg(v, 2, 30, sy, 'red', 'blue', 'yellow', { seat: true, r: 3, mouth: 2 }); }
    v.part('round', 4, 31, F + 4, 'nougat', { w: 2, d: 1, h: 1, free: true }); v.part('round', 6, 32, F + 4, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('round', 5, 32, F + 4, 'white', { w: 1, d: 1, h: 1, free: true });
    fg(v, 4, 35, F, 'white', 'dred', 'brown', { r: 1, outfit: 3, acc: 'white', bottom: 1 });
    v.part('round', 7, 35, F, 'brown', { w: 1, d: 1, h: 2, free: true }); v.part('round', 8, 33, F, 'silver', { w: 1, d: 1, h: 3, free: true });
    cat(v, 6, 36, F, 'black');
  }
  /* Stube: Treppe, grüner Kachelofen mit Ofenbank und Opa, Schaukelstuhl mit Oma, Kaffeetisch mit Kuchen, Kuckucksuhr, Sofa */
  { const F = 2;
    for (let s = 0; s < 6; s++) for (const x of [11, 12]) for (let y = F; y < 5 + 2 * s; y++) v.set(x, y, 28 + s, y === 4 + 2 * s ? 'tan' : 'brown');
    for (const x of [11, 12]) for (let j = 28; j <= 32; j++) v.set(x, 14, j, null);
    for (let y = F; y <= F + 9; y++) for (const [x, z] of [[17, 34], [18, 34], [17, 35], [18, 35], [17, 36], [18, 36]]) v.set(x, y, z, y === F + 9 ? 'dgreen' : (x + y + z) % 2 ? 'green' : 'sgreen');
    v.box(15, 34, 2, 3, F, 3, 'brown');
    fg(v, 15, 35, F + 3, 'dgreen', 'dbrown', 'white', { seat: true, r: 1, hat: 1, acc: 'dgreen' });
    { const sy = seatB(v, 13, 35, F, 'brown', 3, 4); fg(v, 13, 35, sy, 'purple', 'dblue', 'white', { seat: true, r: 0, bottom: 1, mouth: 0 }); v.part('round', 13, 36.2, F, 'dbrown', { w: 2, d: 1, h: 1, free: true }); }
    v.part('round', 14.5, 30.5, F, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.part('round', 14, 30, F + 3, 'brown', { w: 2, d: 2, h: 1, free: true });
    v.part('round', 14, 30, F + 4, 'nougat', { w: 1, d: 1, h: 2, free: true }); v.part('round', 15, 31, F + 4, 'white', { w: 1, d: 1, h: 1, free: true });
    for (let y = F + 6; y <= F + 9; y++) for (const z of [31, 32]) v.set(PX, y, z, y === F + 9 ? 'dbrown' : y === F + 8 ? 'white' : 'brown');
    { const sy = seatX(v, 18, 28, F, 'dred', -1, 2, 0); v.box(18, 28, 1, 3, F, 2, 'dred'); fg(v, 18, 28, sy, 'yellow', 'dblue', 'dbrown', { seat: true, r: 1 }); }
  }
  /* OG links: Schlafzimmer mit Bauernbett (karierte Federbetten), bemaltem Bauernschrank, Nachttisch mit Kerze */
  { const F = 15;
    v.box(4, 28, 4, 5, F, 2, 'dbrown'); v.box(4, 28, 4, 1, F, 5, 'dbrown'); v.box(4, 29, 4, 4, F + 2, 1, 'white');
    for (let i = 4; i <= 7; i++) for (let j = 30; j <= 32; j++) v.set(i, F + 3, j, (i + j) % 2 ? 'red' : 'white');
    v.part('tile', 4, 29, F + 3, 'white', { w: 2, d: 1, h: 1, free: true }); v.part('tile', 6, 29, F + 3, 'white', { w: 2, d: 1, h: 1, free: true });
    v.box(9, 33, 1, 3, F, 9, 'dblue'); for (const [z, y, c] of [[33, F + 3, 'red'], [35, F + 5, 'yellow'], [34, F + 7, 'pink']]) v.set(9, y, z, c);
    v.box(2, 28, 1, 1, F, 3, 'brown'); v.part('round', 2, 28, F + 3, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('cone', 2, 28, F + 4, 'tyellow', { w: 1, d: 1, h: 1, free: true });
    v.part('crate', 5, 34, F, 'brown', { w: 2, d: 1, h: 3 });
    fg(v, 3, 35, F, 'white', 'blue', 'brown', { r: 0, mouth: 2, outfit: 0 });
  }
  /* OG rechts: Kinderzimmer mit Schaukelpferd, Bett, Spielzeugkiste, Kind */
  { const F = 15;
    v.part('fence', 13, 28, F, 'dbrown', { w: 2, d: 1, h: 3, r: 1 }); v.part('fence', 13, 30, F, 'dbrown', { w: 2, d: 1, h: 3, r: 1 });
    v.box(16, 34, 3, 3, F, 2, 'brown'); v.box(16, 34, 3, 3, F + 2, 1, 'white'); v.box(16, 34, 2, 3, F + 3, 1, 'azure'); v.box(18, 34, 1, 3, F + 3, 3, 'brown');
    v.box(15, 29, 1, 3, F, 1, 'dbrown'); v.box(15, 30, 1, 1, F + 1, 2, 'white'); v.box(15, 29, 1, 3, F + 3, 2, 'white'); v.box(15, 28, 1, 2, F + 5, 2, 'white'); v.set(15, F + 5, 28, 'black'); v.box(15, 31, 1, 1, F + 5, 1, 'dbrown');
    v.part('crate', 17, 28, F, 'red', { w: 2, d: 2, h: 3 });
    fg(v, 13, 34, F, 'lime', 'dblue', 'orange', { r: 0, mouth: 2 });
  }
  /* ---------- Rote Scheune (x 24–42, z 22–39): Stall mit Boxen und Kühen, Heuboden – Rückseite offen ---------- */
  const B0 = 24, B1 = 42, BZ0 = 22, BZ1 = 39;
  for (let i = B0; i <= B1; i++) for (let j = BZ0; j <= BZ1; j++) v.set(i, 1, j, i >= 32 && i <= 34 ? 'lgray' : vn(i / 2, j / 2, 6) > 0.7 ? 'yellow' : 'dtan');
  for (let y = 2; y <= 25; y++) {
    const band = y === 16 ? 'dbrown' : y === 15 || y === 25 ? 'white' : null;
    for (let i = B0; i <= B1; i++) v.set(i, y, BZ0, band || (i === B0 || i === B1 ? 'white' : 'red'));
    for (let j = BZ0; j <= BZ1; j++) for (const x of [B0, B1]) v.set(x, y, j, band || (j === BZ0 || j === BZ1 ? 'white' : (j % 4 === 1 ? 'dred' : 'red')));
  }
  for (let i = B0 + 1; i < B1; i++) for (let j = BZ0 + 1; j <= BZ1; j++) v.set(i, 16, j, i === 33 && (j === 36 || j === 37) ? null : 'dbrown');
  for (const x of [32, 34]) { for (const z of [26, 30, 34, 39]) { for (let y = 2; y <= 15; y++) v.set(x, y, z, 'dbrown'); for (let y = 17; y <= 24; y++) v.set(x, y, z, 'dbrown'); } for (let j = BZ0 + 1; j <= BZ1; j++) v.set(x, 25, j, 'dbrown'); }
  for (let i = B0 + 1; i < B1; i++) v.set(i, 25, BZ1, 'dbrown');
  // Tor (offen) mit verschobenen Torflügeln, Laufschiene, Heuluke mit Balken
  for (let i = 30; i <= 36; i++) for (let y = 2; y <= 12; y++) v.set(i, y, BZ0, null);
  for (let i = 29; i <= 37; i++) v.set(i, 13, BZ0, 'white');
  for (const [a, b] of [[25, 29], [37, 41]]) for (let i = a; i <= b; i++) for (let y = 1; y <= 12; y++) { const u = i - a, k = y - 1; const xx = Math.abs(u * 11 / 4 - k) < 1.2 || Math.abs((4 - u) * 11 / 4 - k) < 1.2; v.set(i, y, BZ0 - 1, u === 0 || u === 4 || y === 1 || y === 12 || xx ? 'white' : 'red'); }
  for (let i = 25; i <= 41; i++) v.set(i, 13, BZ0 - 1, 'dgray');
  for (let i = 32; i <= 34; i++) for (let y = 18; y <= 23; y++) v.set(i, y, BZ0, null);
  for (let i = 31; i <= 35; i++) { v.set(i, 17, BZ0, 'white'); v.set(i, 24, BZ0, 'white'); } for (let y = 17; y <= 24; y++) { v.set(31, y, BZ0, 'white'); v.set(35, y, BZ0, 'white'); }
  v.part('window', B0, 28, 6, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' }); v.part('window', B1, 31, 6, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
  for (const x of [B0, B1]) v.part('window', x, 30, 18, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
  for (let i = B0 - 1; i <= B1 + 1; i++) for (let j = BZ0 - 1; j <= BZ1 + 1; j++) if (i <= B0 || i >= B1 || j <= BZ0 || j >= BZ1) v.set(i, 26, j, 'white');
  v.sub('Scheunendach', () => v.gable(B0 - 1, BZ0 - 1, B1 - B0 + 3, BZ1 - BZ0 + 3, 27, 'dgray', 'z', 'red', 'black'));
  for (let j = BZ0 - 3; j <= BZ0 - 1; j++) v.set(33, 40, j, 'dbrown'); v.set(33, 40, BZ0 - 1, 'dbrown');
  v.part('round', 33, BZ0 - 3, 41, 'dgray', { w: 1, d: 1, h: 1, free: true });
  { // Wetterhahn auf dem First
    v.part('bar', 32.5, 30, 54, 'black', { h: 4, free: true });
  }
  /* Stall: Trennwände, Futtertröge, Kühe, Kälbchen, Junge füttert das Kalb, Heuballen, Mistgabel, Katze, Leiter zum Heuboden */
  for (const z of [26, 30, 34]) { for (const x of [25, 27, 29]) v.part('fence', x, z, 2, 'brown', { w: 2, d: 1, h: 5 }); for (const x of [36, 38, 40]) v.part('fence', x, z, 2, 'brown', { w: 2, d: 1, h: 5 }); }
  for (let j = 23; j <= 38; j++) for (const x of [31, 35]) if (j !== 26 && j !== 30 && j !== 34) { v.set(x, 2, j, 'dbrown'); v.set(x, 3, j, 'dbrown'); v.set(x, 4, j, 'yellow'); }
  cow(v, 25, 23, 2, 'px', { s: 1, small: true }); cow(v, 25, 27, 2, 'px', { s: 2, spot: 'brown', small: true }); cow(v, 25, 35, 2, 'px', { s: 5, small: true });
  cow(v, 36, 27, 2, 'nx', { s: 7, small: true }); cow(v, 36, 31, 2, 'nx', { s: 9, spot: 'brown', small: true }); cow(v, 36, 35, 2, 'nx', { s: 11, small: true });
  { // Kälbchen
    for (const [dx, dz] of [[1, 0], [3, 0], [1, 1], [3, 1]]) v.box(36 + dx, 23 + dz, 1, 1, 2, 3, 'white');
    v.box(37, 23, 3, 2, 5, 3, 'brown'); v.box(36, 23, 1, 2, 6, 4, 'brown'); v.set(36, 6, 23, 'pink'); v.set(36, 6, 24, 'pink'); v.set(36, 8, 23, 'black');
  }
  hay(v, 32, 31, 2, 2, 2);
  fg(v, 33, 31, 6, 'blue', 'dblue', 'yellow', { seat: true, r: 3, hat: 1, acc: 'red', mouth: 2 });
  v.part('bar', 33, 28, 2, 'brown', { h: 9, free: true });
  cat(v, 33, 24, 2, 'orange');
  v.part('ladder', 33, 37.45, 2, 'brown', { w: 1, d: 1, h: 14, free: true });
  v.part('roomlamp', 33, 33, 2, 'black', { w: 1, d: 1, h: 9, c2: 'tyellow' });
  /* Heuboden: Heuballen-Stapel, loses Heu, Kinder spielen im Heu, Katze mit Kätzchen, Eule */
  { const F = 17;
    hay(v, 25, 23, F, 2, 2); hay(v, 27, 23, F, 2, 2); hay(v, 29, 23, F, 2, 2); hay(v, 25, 25, F, 2, 2); hay(v, 26, 24, F + 4, 2, 2); hay(v, 25, 28, F, 3, 2); hay(v, 25, 32, F, 2, 3); hay(v, 27, 33, F, 2, 2); hay(v, 25, 32, F + 4, 2, 2);
    hay(v, 37, 23, F, 2, 2); hay(v, 39, 23, F, 3, 2); hay(v, 39, 25, F, 3, 2); hay(v, 40, 24, F + 4, 2, 2); hay(v, 38, 28, F, 3, 3); hay(v, 39, 32, F, 3, 3); hay(v, 40, 33, F + 4, 2, 2);
    for (let i = 25; i <= 41; i++) for (let j = 35; j <= 38; j++) if (!(i >= 32 && i <= 34) && HS(i, j, 9) > 0.35) v.set(i, F, j, HS(i, j, 8) > 0.5 ? 'yellow' : 'lyellow');
    fg(v, 28, 30, F, 'pink', 'dblue', 'yellow', { r: 0, mouth: 2, bottom: 1 });
    fg(v, 38, 29, F + 4, 'orange', 'blue', 'brown', { r: 0, mouth: 2 });
    cat(v, 29, 36, F + 1, 'orange'); v.box(30, 37, 1, 1, F + 1, 1, 'white'); v.box(28, 37, 1, 1, F + 1, 1, 'black');
    v.box(40, 24, 1, 1, F + 8, 2, 'brown'); v.set(40, F + 9, 24, 'yellow'); v.box(40, 24, 1, 1, F + 10, 1, 'brown');
    v.part('roomlamp', 33, 30, F, 'black', { w: 1, d: 1, h: 5, c2: 'tyellow' });
  }
  /* ---------- Silo mit Leiter und Kuppel ---------- */
  { const cx = 47, cz = 29;
    v.cyl(cx, cz, 3, 1, 61, 'lgray', 1.1, (i, k) => ((k + 1) % 10 === 0 ? 'dgray' : k < 3 ? 'dgray' : 'lgray'));
    v.cyl(cx, cz, 3, 62, 1, 'red'); v.cyl(cx, cz, 2.3, 63, 1, 'red'); v.cyl(cx, cz, 1.6, 64, 1, 'red');
    v.part('dome', cx - 1, cz - 1, 65, 'red', { w: 2, d: 2, h: 2, free: true });
    v.part('ladder', 46.5, 25.45, 1, 'dgray', { w: 1, d: 1, h: 60, free: true });
    v.box(43, 29, 1, 1, 1, 22, 'dgray'); v.box(43, 28, 1, 1, 22, 1, 'dgray');
  }
  /* ---------- Weide: Zaun, Kuh Berta (Cameo) mit Glocke, Kuh, Schafe, Teich mit Enten, Windrad (Mühlen-Cameo) ---------- */
  for (let j = 0; j < 20; j += 2) v.part('fence', 13, j, 1, 'brown', { w: 2, d: 1, h: 4, r: 1 });
  for (let i = 0; i < 13; i += 2) v.part('fence', i, 20, 1, 'brown', { w: 2, d: 1, h: 4 });
  cow(v, 6, 2, 1, 'fz', { bell: true, s: 4 });
  cow(v, 4, 8, 1, 'nx', { s: 6, spot: 'brown' });
  for (const [x, z, r] of [[1, 3, 0], [2, 7, 1], [10, 17, 0], [8, 15, 1]]) v.part('sheep', x, z, 1, 'white', { w: 1, d: 2, h: 3, r, free: true });
  for (const [x, z, c] of [[2, 13, 'white'], [4, 15, 'yellow'], [5, 13, 'yellow']]) { v.box(x, z, 1, 2, 1, 2, c); v.box(x, z, 1, 1, 3, 2, c); }
  { // Windrad-Pumpe (Mühlen-Cameo)
    for (const [x, z] of [[9, 1], [11, 1], [9, 3], [11, 3]]) v.box(x, z, 1, 1, 1, 3, 'lgray');
    v.box(9, 1, 3, 3, 4, 1, 'lgray'); v.box(10, 2, 1, 1, 5, 21, 'lgray'); v.box(9, 2, 3, 1, 26, 1, 'dgray');
    v.part('rotor', 7.5, 1, 20, 'red', { w: 6, d: 1, h: 3, c2: 'white', free: true });
  }
  /* ---------- Gemüsegarten mit Vogelscheuche ---------- */
  for (let i = 1; i <= 11; i++) for (let j = 22; j <= 25; j++) v.set(i, 0, j, (j === 23 || j === 25) ? 'dbrown' : 'brown');
  for (let i = 1; i < 11; i += 2) v.part('fence', i, 21, 1, 'white', { w: 2, d: 1, h: 3 });
  for (const [x, z] of [[1, 22], [5, 22], [8, 22]]) { v.part('round', x, z, 1, 'orange', { w: 2, d: 2, h: 2, free: true }); v.part('plant', x + 0.5, z + 0.5, 3, 'green', { w: 1, d: 1, h: 1, free: true }); }
  for (let i = 1; i <= 10; i += 2) v.part('round', i, 25, 1, 'lime', { w: 1, d: 1, h: 2, free: true });
  for (let i = 2; i <= 10; i += 2) v.part('plant', i, 25, 1, 'green', { w: 1, d: 1, h: 2, free: true });
  v.box(7, 24, 2, 1, 1, 9, 'brown'); v.box(5, 24, 6, 1, 7, 1, 'brown');
  fg(v, 7, 24, 10, 'red', 'blue', 'yellow', { hat: 1, acc: 'tan', mouth: 2 });
  // Apfelbaum
  { const x = 12, z = 24; for (let k = 0; k < 4; k++) v.part('round', x, z, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3, free: true });
    v.ell(x + 0.5, 6.4, z + 0.5, 2.6, 2.2, 2.6, 'green', (i, y, j) => (y < 13 ? null : HS(i, j + y, 4) > 0.86 ? 'red' : HS(i, j, y) < 0.25 ? 'dgreen' : 'green')); }
  /* ---------- Hofplatz: Traktor mit Heuwagen (Cameo), Schwengelpumpe, Hühner mit Stall, Hundehütte mit Reetdach, Bäuerin ---------- */
  { const x = 16, dz = -1; // wie Traktor Fridolin
    for (const wx of [x - 2, x + 8]) discX(v, wx, 2, 2.5, 13 + dz, 2.5, 'black', (r) => (r < 0.25 ? 'dgray' : r < 0.42 ? 'yellow' : r < 0.52 ? 'dgray' : 'black'));
    v.box(x, 12 + dz, 8, 2, 5, 2, 'dgray');
    v.sub('Vorderachse', () => axle(v, x + 1, 3 + dz, 1, 6, 'yellow', 'dgray', 2));
    v.box(x + 2, 2 + dz, 4, 12, 4, 1, 'dgray'); v.box(x + 1, 11 + dz, 6, 3, 5, 2, 'dgray');
    v.box(x + 2, 2 + dz, 4, 8, 5, 2, 'green'); v.box(x + 1, 2 + dz, 6, 8, 7, 4, 'green'); v.box(x + 2, 1 + dz, 4, 1, 5, 5, 'black'); v.box(x + 2, 1 + dz, 4, 1, 6, 1, 'dgray'); v.box(x + 2, 1 + dz, 4, 1, 8, 1, 'dgray');
    v.box(x + 1, 2 + dz, 6, 8, 11, 1, 'green'); v.smooth(x + 2, 2 + dz, 4, 8, 11);
    v.set(x + 1, 9, 2 + dz, 'tyellow'); v.set(x + 6, 9, 2 + dz, 'tyellow'); v.set(x + 1, 11, 2 + dz, 'yellow'); v.set(x + 6, 11, 2 + dz, 'yellow');
    for (let j = 3; j < 9; j += 2) { v.set(x + 1, 7, j + dz, 'black'); v.set(x + 6, 7, j + dz, 'black'); }
    v.box(x + 6, 6 + dz, 1, 1, 12, 9, 'dgray'); v.box(x + 6, 6 + dz, 1, 1, 21, 1, 'black');
    v.box(x - 2, 10 + dz, 2, 7, 14, 1, 'green'); v.box(x + 8, 10 + dz, 2, 7, 14, 1, 'green');
    v.box(x, 10 + dz, 8, 7, 7, 7, 'green');
    v.walls(x, 10 + dz, 8, 7, 14, 9, 'green', (i, j, k) => ((i === 0 || i === 7) && (j === 0 || j === 6) ? 'green' : k >= 1 && k <= 7 ? 'tclear' : 'green'));
    v.box(x + 3, 15 + dz, 2, 1, 14, 6, 'black'); v.box(x + 3, 12 + dz, 1, 1, 14, 5, 'dgray');
    v.box(x - 1, 9 + dz, 10, 9, 23, 1, 'green'); v.box(x, 10 + dz, 8, 7, 24, 1, 'white'); v.smooth(x, 10 + dz, 8, 7, 24);
    v.part('round', x + 3, 15 + dz, 25, 'orange', { w: 1, d: 1, h: 1, free: true }); v.part('dome', x + 3, 15 + dz, 26, 'torange', { w: 1, d: 1, h: 1, free: true });
    v.box(x + 3, 14 + dz, 2, 1, 14, 2, 'black'); v.part('round', x + 2.5, 12 + dz, 19, 'black', { w: 2, d: 2, h: 1, free: true });
    fg(v, x + 3, 14 + dz, 16, 'blue', 'dblue', 'brown', { outfit: 5, acc: 'blue', hat: 1, seat: true });
    v.sub('Anhänger', () => {
      axle(v, x + 1, 22 + dz - 2, 1, 6, 'yellow', 'dgray', 0); v.box(x + 1, 20 + dz, 6, 2, 4, 1, 'dgray');
      v.box(x, 17 + dz, 8, 6, 5, 1, 'red'); v.box(x + 3, 16 + dz, 2, 1, 5, 1, 'red');
      v.walls(x, 17 + dz, 8, 6, 6, 3, 'red', (i, j, k) => (k === 2 ? 'dred' : 'red'));
      hay(v, x + 1, 18 + dz, 6, 3, 2); hay(v, x + 4, 18 + dz, 6, 3, 2); hay(v, x + 1, 20 + dz, 6, 3, 2); hay(v, x + 4, 20 + dz, 6, 3, 2); hay(v, x + 2, 19 + dz, 10, 3, 2);
    });
  }
  { // Schwengelpumpe mit Trog
    v.part('round', 29, 6, 1, 'dgray', { w: 2, d: 2, h: 1, free: true }); v.box(29, 6, 1, 1, 2, 9, 'dgreen'); v.box(30, 6, 1, 1, 9, 1, 'dgreen'); v.part('bar', 29, 6, 11, 'dgreen', { h: 3, free: true });
    v.box(29, 8, 4, 2, 1, 2, 'lgray'); v.box(29, 8, 1, 2, 3, 1, 'lgray'); v.box(32, 8, 1, 2, 3, 1, 'lgray'); v.part('tile', 30, 8, 3, 'azure', { w: 2, d: 2, h: 1, free: true });
  }
  { // Hühnerstall auf Stelzen (Cameo) mit Rampe, Hühner und Hahn
    const X = 34, Z = 11;
    for (const [x, z] of [[X, Z], [X + 3, Z], [X, Z + 3], [X + 3, Z + 3]]) v.box(x, z, 1, 1, 1, 5, 'dbrown');
    v.box(X, Z, 4, 4, 6, 1, 'dbrown'); v.walls(X, Z, 4, 4, 7, 6, 'brown', (i, j, k) => (j === 0 && i === 1 && k < 3 ? null : k === 5 ? 'dbrown' : 'brown'));
    v.box(X - 1, Z - 1, 6, 6, 13, 1, 'brown'); v.gable(X - 1, Z - 1, 6, 6, 14, 'dred', 'x', 'brown', 'dred');
    v.box(X + 1, Z - 2, 1, 2, 1, 2, 'dbrown'); v.box(X + 1, Z - 1, 1, 1, 3, 2, 'dbrown');
    for (const [x, z, c] of [[31, 11, 'white'], [33, 5, 'brown'], [38, 9, 'white'], [26, 12, 'white'], [28, 13, 'brown']]) chicken(v, x, z, 1, c);
    v.box(30, 13, 1, 2, 1, 3, 'dred'); v.box(30, 13, 1, 1, 4, 4, 'dred'); v.box(30, 13, 1, 1, 8, 1, 'red'); v.box(30, 14, 1, 1, 4, 2, 'dgreen'); // Hahn
    fg(v, 27, 10, 1, 'yellow', 'dblue', 'dbrown', { r: 3, outfit: 3, acc: 'red', bottom: 1, mouth: 2 }); v.part('round', 29, 10, 1, 'brown', { w: 1, d: 1, h: 1, free: true });
  }
  { // Hundehütte mit Reetdach (Reetdachhaus-Cameo) und Hund
    const X = 45, Z = 19;
    v.walls(X, Z, 4, 4, 1, 6, 'nougat', (i, j, k) => (j === 0 && (i === 1 || i === 2) && k < 4 ? null : 'nougat'));
    v.box(X - 1, Z - 1, 6, 6, 7, 1, 'nougat'); v.gable(X - 1, Z - 1, 6, 6, 8, 'tan', 'x', 'nougat', 'dtan');
    v.box(X + 1, Z - 4, 2, 2, 1, 2, 'brown'); v.box(X + 1, Z - 4, 2, 1, 3, 3, 'brown'); v.set(X + 1, 4, Z - 5, 'black'); v.set(X + 2, 5, Z - 4, 'dbrown'); v.set(X + 1, 5, Z - 4, 'dbrown');
    v.part('round', X + 3, Z - 4, 1, 'red', { w: 1, d: 1, h: 1, free: true });
  }
  /* ---------- Schweinekoben mit Suhle (Cameo), Trog ---------- */
  for (let i = 41; i <= 49; i++) for (let j = 1; j <= 12; j++) { const m = Math.hypot((i - 45) / 3.5, (j - 6) / 3) < 1; v.set(i, 0, j, m ? (HS(i, j, 7) > 0.7 ? 'brown' : 'dbrown') : 'dtan'); }
  for (let i = 41; i < 49; i += 2) { v.part('fence', i, 0, 1, 'dbrown', { w: 2, d: 1, h: 4 }); v.part('fence', i, 13, 1, 'dbrown', { w: 2, d: 1, h: 4 }); }
  for (let j = 1; j < 13; j += 2) v.part('fence', 40, j, 1, 'dbrown', { w: 2, d: 1, h: 4, r: 1 });
  pig(v, 43, 4, 1, 'px', true); pig(v, 46, 8, 1, 'nx'); pig(v, 44, 9, 1, 'fz');
  v.box(48, 2, 1, 4, 1, 2, 'dbrown'); v.box(48, 3, 1, 2, 2, 1, 'orange');
  /* ---------- Figuren, Milchkannen, Heu, Schubkarre, Blumen ---------- */
  fg(v, 36, 8, 1, 'red', 'dblue', 'brown', { r: 1, outfit: 5, acc: 'red', hat: 1 });
  v.part('bar', 35, 9, 1, 'brown', { h: 10, free: true });
  for (const [x, z] of [[24, 19], [25, 20]]) { v.part('round', x, z, 1, 'silver', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, z, 4, 'silver', { w: 1, d: 1, h: 1, free: true }); }
  hay(v, 37, 2, 1, 2, 2); hay(v, 38, 4, 1, 2, 2);
  for (const [x, z, c] of [[21, 26, 'red'], [20, 28, 'yellow'], [21, 31, 'pink'], [20, 34, 'white'], [0, 39, 'purple'], [46, 36, 'yellow'], [44, 38, 'red']]) v.part('flower', x, z, 1, c, { w: 1, d: 1, h: 1, free: true });
  for (const [x, z] of [[47, 39], [43, 18], [14, 39]]) v.part('bush', x, z, 1, 'green', { w: 2, d: 2, h: 2 });
  return fin(v, (x, y, z, c) => y === 0 && !(x >= 13 && x <= 26 && z <= 22) && (c === 'dtan' || c === 'tan' || c === 'azure' || c === 'blue') || (y === 1 && x >= H0 && x <= H1 && z >= HZ0 && z <= HZ1) || y === 14 && x > H0 && x < H1 || y === 16 && x > B0 && x < B1);
} };
