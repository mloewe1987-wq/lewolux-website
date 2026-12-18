// Master-Set der Serie „Wahrzeichen der Welt“: Schloss Neuschwanstein auf dem Felsen – mit Innenausbau
// (Küche, Gesindehalle, Arbeitszimmer, Königsgemach, Thronsaal mit Kronleuchter, Sängersaal, Dachboden, Grotte im Fels)
import { V, fig, tree, wheel } from '../kit.js';

export const MASTER = { id: 'welt-meister', n: 'Schloss Neuschwanstein', o: 'Master-Set · Märchenschloss im Allgäu', f: 'Im Thronsaal von Neuschwanstein steht bis heute kein Thron – König Ludwig II. starb 1886, bevor er fertig war. Der Kronleuchter darüber wiegt fast eine Tonne!', master: true, b() {
  const v = V(), W = 64, D = 36;
  /* ---------- Hilfen ---------- */
  const HS = (a, b, s = 0) => { const t = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return t - Math.floor(t); };
  /** Sonderteil; ersetzt Steine an seinem Platz (free: true = Steine bleiben) */
  const P = (t, x, z, y, c, o = {}) => v.part(t, x, z, y, c, { w: 1, d: 1, h: 3, ...o });
  /** klassische Figur: o = { c Oberteil, l Hose, h Haare, hat, outfit, mouth, acc, seat, bottom, r } */
  const F = (x, z, y, o = {}) => fig(v, x, z, y, o.c || 'red', o.l || 'dblue', o.h || 'dbrown', { hat: o.hat || 0, outfit: o.outfit || 0, mouth: o.mouth || 0, acc: o.acc, seat: o.seat, bottom: o.bottom, r: o.r ?? 2 });
  /** Stuhl (Blick nach -z): Sitz + Lehne; Rückgabe Sitzhöhe */
  const chair = (x, z, y, c = 'brown', w = 2) => { v.box(x, z, w, 1, y, 2, c); v.box(x, z + 1, w, 1, y, 6, c); return y + 2; };
  /** Tisch mit vier Beinen */
  const table = (x, z, w, d, y, c = 'brown', top = c) => { for (const [a, b] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) v.box(x + a, z + b, 1, 1, y, 3, c); v.box(x, z, w, d, y + 3, 1, top); return y + 4; };
  /** Rundturm aus Rundsteinen (Dm Noppen) von y0 bis y1; Fenster nach vorn (-z) */
  const rtower = (x, z, Dm, y0, y1, c, wins = []) => {
    let y = y0; for (; y + 3 <= y1; y += 3) P('round', x, z, y, (y - y0) % 12 === 9 && Dm > 3 ? 'lgray' : c, { w: Dm, d: Dm });
    for (const wy of wins) P('window', x + Dm / 2 - 0.5, z - 0.35, wy, 'white', { w: 1, d: 1, h: 3, c2: 'tblue', free: true });
    return y;
  };
  /** spitzer Turmhelm aus Kegeln (Schiefer) mit goldener Spitze */
  const spire = (x, z, Dm, y, c = 'dblue') => {
    const seq = Dm >= 6 ? [[6, 6], [3, 6], [2, 4], [1, 4]] : Dm === 5 ? [[5, 6], [3, 6], [2, 4], [1, 4]] : Dm >= 4 ? [[4, 6], [2, 6], [1, 4]] : Dm >= 3 ? [[3, 5], [2, 4], [1, 4]] : [[2, 5], [1, 4]];
    const cx = x + Dm / 2, cz = z + Dm / 2;
    for (const [w, h] of seq) { P('cone', cx - w / 2, cz - w / 2, y, c, { w, d: w, h, free: true }); y += h; }
    P('bar', cx - 0.5, cz - 0.5, y, 'gold', { h: 3, free: true });
    return y + 3;
  };
  const win = (x, z, y, o = {}) => v.part('window', x, z, y, o.c || 'white', { w: o.w || 2, d: 1, h: o.h || 6, r: o.r || 0, c2: o.c2 || 'tblue' });
  /** Tanne aus Kegeln (stufig) */
  const cfir = (x, z, y, n = 4) => { P('round', x, z, y, 'brown'); y += 3; for (let i = n; i >= 1; i--) { P('cone', x + 0.5 - i / 2, z + 0.5 - i / 2, y, i % 2 ? 'dgreen' : 'green', { w: i, d: i, h: 3, free: true }); y += 3; } };

  /* ---------- Fels-Plateau (hohl: Felswand, Stützen, Deckschicht) ---------- */
  const zf = (x) => (x <= 22 ? 6 : 8) + Math.round(Math.sin(x * 0.7) * 0.8 + HS(x, 0, 5) * 0.9);
  const inRock = (x, z) => x >= 4 && x <= 61 && z >= zf(x) && z <= 33;
  const edge = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !inRock(x + a, z + b));
  /* ---------- Boden: Wiese, Straße, Teich ---------- */
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    let c = HS(i >> 3, j >> 3, 1) < 0.3 ? 'dgreen' : 'green';
    if (j >= 2 && j <= 4) c = 'tan';
    if (i >= 54 && j <= 5 && Math.hypot(i - 58, j - 1.5) < 4.5) c = 'azure';
    if (!inRock(i, j)) v.set(i, 0, j, c);
  }
  const RT = 14; // oberste Fels-Lage
  const rockC = (x, y, z) => {
    if (y === RT - 1 || y === 0 && !edge(x, z)) return 'dgray';
    if (y === RT) return HS(x >> 2, z >> 2, 9) < 0.35 ? 'dgreen' : 'green';
    const st = Math.floor(y / 3), h = HS(Math.floor((x + st * 2) / 4), Math.floor((z + st) / 4), st);
    return h < 0.15 ? 'dtan' : h < 0.55 ? 'dgray' : 'lgray';
  };
  const GX0 = 38, GX1 = 55, GZ0 = 26; // Grotte (hinten offen)
  const inG = (x, z) => x >= GX0 && x <= GX1 && z >= GZ0;
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    if (!inRock(x, z)) continue;
    const e = edge(x, z), g = inG(x, z);
    for (let y = 0; y <= RT; y++) {
      let on = y >= RT - 1 || e || (!g && x % 6 < 2 && z % 6 < 2);
      if (g && (x === GX0 || x === GX1 || z === GZ0 || Math.hypot(x - 43, z - 29.5) < 1.2)) on = true;
      if (g && z >= 32 && x > GX0 && x < GX1) { const dx = Math.abs(x + 0.5 - 46.5) / 8.5; if (y > 0 && y < RT - 1 - Math.round(dx * dx * 5)) on = false; }
      if (on) v.set(x, y, z, rockC(x, y, z));
    }
  }
  // vorgelagerte Felsstufen mit Moos (Klippe wirkt höher und zerklüfteter)
  for (let x = 23; x <= 61; x++) { if (x >= 54 && x <= 59) continue; const hh = [3, 6, 6, 3, 9, 6][Math.floor(x / 4) % 6]; for (let z = zf(x) - 2; z < zf(x); z++) { const h2 = z === zf(x) - 2 ? hh - 3 : hh; for (let y = 0; y < h2; y++) v.set(x, y, z, y === h2 - 1 ? (HS(x >> 1, z, 4) < 0.5 ? 'dgreen' : 'green') : rockC(x, y, z)); } }
  // Rampe zum Torbau
  for (let z = 1; z <= 6; z++) { const h = Math.min(RT, z * 3); for (let x = 10; x <= 14; x++) for (let y = 1; y <= h; y++) v.set(x, y, z, (x === 10 || x === 14) ? 'dgray' : (y === h ? 'tan' : 'dgray')); }
  /* ---------- Plateau-Oberfläche: Hof-Pflaster ---------- */
  for (let x = 3; x <= 60; x++) for (let z = 10; z <= 32; z++) if (inRock(x, z) && !edge(x, z) && v.get(x, RT, z)) v.set(x, RT, z, (x >= 11 && x <= 13 && z <= 25) || (z >= 24 && z <= 25 && x <= 34) ? 'tan' : 'lgray');

  /* ---------- Palas (Hauptbau): Vorderseite z=Z0, Rückseite offen (Puppenhaus) ---------- */
  const X0 = 34, X1 = 57, Z0 = 12, Z1 = 24, XM = 45;
  const FE = RT + 1, F1 = FE + 15, F2 = F1 + 14, F3 = F2 + 14, TOP = F3 + 10; // Fußböden (2 Platten: Tragschicht y-1 + Belag y)
  const floorC = (fy, x, z) => {
    const i = x - X0, j = z - Z0;
    if (fy === FE) return x > XM ? (((i >> 1) + (j >> 1)) % 2 ? 'white' : 'lgray') : (j % 3 === 0 ? 'dtan' : 'tan');
    if (fy === F1) return x > XM ? (z >= 15 && z <= 21 && x >= 48 && x <= 54 ? (z === 15 || z === 21 || x === 48 || x === 54 ? 'gold' : 'blue') : 'dbrown') : (j % 2 ? 'brown' : 'dbrown');
    if (fy === F2) return x > XM ? (Math.max(Math.abs(x - 51), Math.abs(z - 18.5) * 1.2) < 2.5 ? 'gold' : Math.max(Math.abs(x - 51), Math.abs(z - 18.5) * 1.2) < 4 ? 'dred' : 'tan') : (j % 2 ? 'brown' : 'nougat');
    return 'dbrown';
  };
  for (let y = FE; y < TOP; y++) {
    const wc = (y === F1 - 2 || y === F2 - 2 || y === F3 - 2 || y === TOP - 1) ? 'lgray' : 'white';
    for (let x = X0; x <= X1; x++) v.set(x, y, Z0, wc);
    for (let z = Z0; z <= Z1; z++) { v.set(X0, y, z, wc); v.set(X1, y, z, wc); }
    for (let z = Z0; z <= Z1; z++) { const door = (z === 17 || z === 18) && ((y > FE && y < FE + 9) || (y > F1 && y < F1 + 9) || (y > F3 && y < F3 + 8)); if (!door) v.set(XM, y, z, 'white'); }
  }
  for (const fy of [F1, F2, F3, TOP]) for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    if (fy === F3 && x > XM) continue;
    if (fy === TOP) { v.set(x, fy, z, 'white'); v.set(x, fy + 1, z, 'white'); continue; }
    const inner = x !== X0 && x !== X1 && z !== Z0 && x !== XM;
    v.set(x, fy - 1, z, inner ? 'white' : (fy === F3 ? 'white' : v.get(x, fy - 1, z) || 'white'));
    if (inner) v.set(x, fy, z, floorC(fy, x, z));
  }
  for (let x = X0 + 1; x < X1; x++) for (let z = Z0 + 1; z <= Z1; z++) if (x !== XM) v.set(x, FE, z, floorC(FE, x, z));
  // Fenster vorne (Thronsaal mit hohen Bogenfenstern über zwei Etagen)
  for (const x of [36, 39, 42, 47, 50, 53]) { win(x, Z0, FE + 3, { h: 8 }); win(x, Z0, F1 + 3, { h: 8, c2: 'tyellow' }); }
  for (const x of [36, 39, 42]) { win(x, Z0, F2 + 3, { c2: 'tyellow' }); win(x, Z0, F3 + 3, { h: 4 }); }
  for (const x of [47, 50, 53]) { win(x, Z0, F2 + 3, { h: 9, c2: 'tyellow' }); win(x, Z0, F2 + 15, { h: 6, c2: 'tyellow' }); }
  for (const z of [15, 19]) { win(X1, z, FE + 3, { r: 1 }); win(X1, z, F1 + 3, { r: 1, c2: 'tyellow' }); win(X1, z, F2 + 3, { r: 1, h: 9, c2: 'tyellow' }); win(X1, z, F2 + 15, { r: 1 }); }
  for (const z of [16, 20]) win(X0, z, F1 + 3, { r: 1 });
  // Balkon vor dem Thronsaal (vorne)
  v.box(46, Z0 - 2, 10, 2, F2 - 2, 1, 'lgray'); for (let x = 46; x < 56; x += 2) P('fence', x, Z0 - 2, F2 - 1, 'white', { w: 2, d: 1, h: 3 });
  // Thronsaal-Balkon am Westgiebel
  v.box(X1 + 1, 14, 2, 8, F2 - 2, 1, 'white'); v.box(X1 + 1, 14, 2, 8, F2 - 1, 1, 'lgray');
  for (let z = 14; z <= 20; z += 2) P('fence', X1 + 2, z, F2, 'white', { w: 2, d: 1, h: 3, r: 1 });
  // Satteldach (Schiefer) mit Firstspitzen
  const ry = v.gable(X0, Z0, X1 - X0 + 1, Z1 - Z0 + 1, TOP + 2, 'dblue', 'x', 'white', 'sblue');
  for (const dx of [38, 51]) {
    v.parts = v.parts.filter((p) => !(p.t === 'slope' && p.x >= dx && p.x <= dx + 1 && p.z <= Z0 + 1 && p.y <= TOP + 5));
    v.box(dx, Z0, 2, 3, TOP + 2, 6, 'white'); win(dx, Z0, TOP + 3, { h: 4, c2: 'tyellow' });
    spire(dx, Z0, 2, TOP + 8);
  }
  for (const x of [X0, X1]) { v.tile.delete(v.k(x, ry - 1, 18)); P('bar', x, 18, ry, 'gold', { h: 4, free: true }); }

  /* ----- Erdgeschoss rechts: Gesindehalle (Tafel, Bänke, Diener) ----- */
  table(37, 16, 6, 3, FE + 1, 'dbrown', 'brown');
  v.box(37, 20, 6, 1, FE + 1, 2, 'dbrown'); v.box(37, 21, 6, 1, FE + 1, 6, 'dbrown');
  F(37, 20, FE + 3, { c: 'dgreen', l: 'black', h: 'brown', seat: true, mouth: 2, r: 0 });
  F(41, 20, FE + 3, { c: 'white', l: 'black', h: 'black', outfit: 3, acc: 'dred', seat: true, r: 0 });
  F(39, 14, FE + 1, { c: 'dblue', l: 'black', h: 'yellow', outfit: 1, acc: 'gold', mouth: 2, r: 0 });
  for (const [x, c] of [[38, 'white'], [40, 'gold'], [42, 'white']]) P('round', x, 17, FE + 5, c, { h: 1 });
  P('round', 39, 18, FE + 5, 'dred', { h: 2 }); P('round', 41, 17, FE + 5, 'tan', { h: 1 });
  for (let s = 0; s < 6; s++) v.box(35, 18 + s, 2, 1, FE + 1, 2 * (s + 1), 'lgray');
  for (let z = 20; z <= 24; z++) for (const x of [35, 36]) { v.set(x, F1 - 1, z, null); v.set(x, F1, z, null); }
  for (let z = 19; z <= 24; z++) P('fence', 37, z, F1 + 1, 'dbrown', { w: 1, d: 1, h: 3, r: 1 });
  v.box(43, 13, 1, 3, FE + 1, 7, 'dbrown'); for (const z of [13, 14, 15]) P('round', 43, z, FE + 8, z % 2 ? 'brown' : 'white', { h: 2 });
  P('roomlamp', 44, 23, FE + 1, 'dbrown', { h: 5, c2: 'tyellow' });
  /* ----- Erdgeschoss links: Schlossküche ----- */
  v.box(53, 13, 4, 3, FE + 1, 3, 'dgray'); v.box(53, 13, 4, 1, FE + 4, 9, 'dgray'); v.box(53, 13, 4, 3, FE + 13, 1, 'dgray');
  for (const x of [54, 55]) P('round', x, 14, FE + 4, 'torange', { h: 1 });
  P('round', 54, 15, FE + 4, 'gold', { h: 2 }); P('round', 56, 15, FE + 4, 'black', { h: 2 });
  table(48, 18, 5, 3, FE + 1, 'brown', 'tan');
  P('round', 48, 18, FE + 5, 'nougat', { h: 1 }); P('dome', 49, 19, FE + 5, 'nougat', { h: 1 }); P('round', 51, 18, FE + 5, 'white', { h: 1 }); P('round', 51, 18, FE + 6, 'pink', { h: 1 });
  P('round', 52, 20, FE + 5, 'gold', { h: 2 }); P('round', 50, 20, FE + 5, 'red', { h: 1 });
  v.box(46, 21, 3, 2, FE + 1, 3, 'lgray'); v.box(47, 21, 1, 1, FE + 4, 1, 'azure'); v.box(46, 22, 1, 1, FE + 4, 4, 'dgray');
  for (const [x, z] of [[55, 21], [56, 22], [55, 23]]) P('barrel', x, z, FE + 1, 'brown');
  v.box(46, 13, 1, 3, FE + 1, 8, 'dbrown'); for (const z of [13, 14, 15]) P('round', 46, z, FE + 9, z % 2 ? 'gold' : 'nougat', { h: 2 });
  F(50, 15, FE + 1, { c: 'white', l: 'dgray', h: 'black', hat: 3, outfit: 3, acc: 'red', mouth: 2 });
  F(49, 22, FE + 1, { c: 'lyellow', l: 'brown', h: 'orange', outfit: 3, acc: 'white', bottom: 1, r: 0 });
  P('roomlamp', 56, 18, FE + 1, 'dbrown', { h: 5, c2: 'torange' });

  /* ----- 1. Stock rechts: Arbeitszimmer des Königs ----- */
  v.box(37, 14, 5, 2, F1 + 1, 3, 'dbrown'); v.box(37, 14, 5, 2, F1 + 4, 1, 'brown');
  P('round', 37, 14, F1 + 5, 'white', { h: 1 }); P('bar', 38, 14, F1 + 5, 'black', { h: 2 }); P('round', 40, 15, F1 + 5, 'gold', { h: 2 });
  chair(38, 16, F1 + 1, 'dred'); F(38, 16, F1 + 3, { c: 'dblue', l: 'dblue', h: 'dbrown', outfit: 1, acc: 'gold', seat: true, r: 0 });
  v.box(44, 19, 1, 4, F1 + 1, 10, 'dbrown'); for (const k of [3, 6, 9]) for (let z = 19; z < 23; z++) v.set(44, F1 + k, z, ['red', 'blue', 'dgreen', 'gold'][(z + k) % 4]);
  v.box(37, 22, 1, 1, F1 + 1, 3, 'dbrown'); P('round', 37, 22, F1 + 4, 'blue', { h: 3 }); P('round', 37, 22, F1 + 7, 'dbrown', { h: 1 });
  P('round', 36, 13, F1 + 1, 'blue', { h: 3 }); P('flower', 36, 13, F1 + 4, 'white', { h: 1 });
  for (let x = 38; x < 43; x++) for (let z = 19; z < 22; z++) v.set(x, F1, z, 'dred');
  /* ----- 1. Stock links: Königsgemach mit Himmelbett ----- */
  { const BX = 50, BZ = 17;
    v.box(BX, BZ, 5, 6, F1 + 1, 3, 'dbrown'); v.box(BX, BZ, 5, 6, F1 + 4, 1, 'blue'); v.box(BX + 1, BZ + 4, 3, 2, F1 + 5, 1, 'white');
    for (const [a, b] of [[0, 0], [4, 0], [0, 5], [4, 5]]) for (let k = 0; k < 3; k++) P('round', BX + a, BZ + b, F1 + 4 + k * 3, 'dbrown');
    v.box(BX, BZ, 5, 6, F1 + 13, 1, 'dbrown'); v.box(BX + 1, BZ, 3, 1, F1 + 11, 2, 'gold'); v.box(BX + 1, BZ + 5, 3, 1, F1 + 5, 8, 'dblue');
    P('round', BX + 2, BZ + 2, F1 + 14, 'gold', { h: 2 }); }
  v.box(47, 13, 3, 2, F1 + 1, 3, 'white'); v.box(47, 13, 3, 2, F1 + 4, 1, 'lgray'); P('round', 48, 13, F1 + 5, 'white', { h: 3 }); P('cone', 48, 14, F1 + 5, 'white', { h: 2 });
  chair(47, 21, F1 + 1, 'blue');
  F(51, 14, F1 + 1, { c: 'dgreen', l: 'black', h: 'lgray', outfit: 1, acc: 'gold' });
  P('roomlamp', 56, 14, F1 + 1, 'gold', { h: 5, c2: 'white' });

  /* ----- 2./3. Stock links: Thronsaal (zwei Etagen) mit Kronleuchter ----- */
  for (let s = 0; s < 3; s++) v.box(48 + s, 20 + s, 7 - 2 * s, 5 - s, F2 + 1 + s, 1, s === 2 ? 'gold' : 'white');
  for (const [x, z] of [[47, 14], [55, 14], [47, 22], [55, 22]]) { for (let k = 0; k < 4; k++) P('round', x, z, F2 + 1 + k * 3, 'dred'); P('round', x, z, F2 + 13, 'gold', { h: z > 20 ? 2 : 1 }); }
  for (let x = 46; x <= 56; x++) for (const z of [13, 14]) v.set(x, F2 + 14, z, 'gold');
  for (const [x, z] of [[47, 14], [55, 14], [47, 22], [55, 22]]) for (let k = 0; k < 2; k++) P('round', x, z, F2 + 15 + k * 3, 'blue');
  for (let x = 48; x <= 53; x += 2) P('fence', x, 13, F2 + 15, 'gold', { w: 2, d: 1, h: 3 });
  { const cx = 51, cz = 18; let y = F2 + 1; for (let k = 0; k < 4; k++) { P('round', cx, cz, y, 'tclear'); y += 3; }
    P('round', cx - 2, cz - 2, y, 'gold', { w: 5, d: 5, h: 1 }); y += 1;
    for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [1, -1], [-1, 1]]) P('round', cx + a, cz + b, y, 'tyellow', { h: 2 });
    P('round', cx, cz, y, 'gold', { h: 3 }); P('round', cx - 1, cz - 1, y + 3, 'gold', { w: 3, d: 3, h: 1 });
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P('round', cx + a, cz + b, y + 4, 'tyellow', { h: 2 });
    P('round', cx, cz, y + 4, 'gold', { h: 2 }); P('cone', cx, cz, y + 6, 'gold', { h: 2 }); }
  F(53, 14, F2 + 1, { c: 'orange', l: 'dblue', h: 'yellow', mouth: 3, r: 0 });
  F(49, 13, F2 + 1, { c: 'lime', l: 'dgray', h: 'black', hat: 1, acc: 'lime', r: 0 });
  F(55, 18, F2 + 1, { c: 'red', l: 'black', h: 'brown', outfit: 1, acc: 'white', bottom: 1, mouth: 2, r: 3 });
  P('flag', 55, 17, F2 + 1, 'yellow', { h: 12 });
  /* ----- 2. Stock rechts: Sängersaal mit Bühne und Waldbild ----- */
  for (let z = 13; z <= 24; z++) for (let y = F2 + 1; y < F2 + 12; y++) v.set(35, y, z, y > F2 + 9 ? 'gold' : HS(z >> 1, (y - F2) >> 1, 3) < 0.3 ? 'green' : 'dgreen');
  v.box(36, 14, 3, 9, F2 + 1, 2, 'brown'); v.box(36, 14, 3, 9, F2 + 3, 1, 'dbrown');
  F(36, 15, F2 + 4, { c: 'lgray', l: 'dgray', h: 'yellow', hat: 2, mouth: 3, r: 1 });
  F(36, 19, F2 + 4, { c: 'dpink', l: 'dpink', h: 'yellow', bottom: 1, mouth: 3, r: 1 });
  for (const z of [14, 22]) P('bar', 37, z, F2 + 4, 'gold', { h: 6 });
  for (const z of [15, 20]) chair(41, z, F2 + 1, 'dred');
  F(41, 15, F2 + 3, { c: 'purple', l: 'black', h: 'black', seat: true, r: 0 });
  F(41, 20, F2 + 3, { c: 'teal', l: 'tan', h: 'orange', seat: true, bottom: 1, r: 0 });
  for (const z of [13, 23]) { P('round', 44, z, F2 + 1, 'gold', { h: 6 }); P('round', 44, z, F2 + 7, 'tyellow', { h: 2 }); }
  /* ----- Dachboden über dem Sängersaal: der Thron liegt noch im Karton ----- */
  P('crate', 41, 16, F3 + 1, 'tan', { w: 3, d: 3, h: 6 }); v.box(40, 20, 1, 1, F3 + 1, TOP - F3 - 1, 'dbrown');
  v.box(36, 14, 2, 2, F3 + 1, 3, 'gold'); v.box(36, 15, 2, 1, F3 + 4, 4, 'gold'); P('round', 36, 14, F3 + 4, 'dred', { h: 1 });
  P('barrel', 42, 21, F3 + 1, 'brown'); P('crate', 42, 13, F3 + 1, 'brown', { w: 2, d: 2, h: 3 });
  v.box(40, 14, 1, 2, F3 + 1, 2, 'orange'); v.box(40, 13, 1, 1, F3 + 1, 4, 'orange'); v.set(40, F3 + 5, 13, 'orange');

  /* ---------- Ecktürmchen am Palas, großer Treppenturm ---------- */
  for (const tx of [31, 58]) { const t = rtower(tx, 10, 3, FE, TOP + 6, 'white', [FE + 6, F1 + 6, F2 + 6, F3 + 4]); spire(tx, 10, 3, t); }
  { const tx = 29, tz = 15, Dm = 5; const t = rtower(tx, tz, Dm, FE, TOP + 37, 'white', [FE + 6, F1 + 5, F2 + 5, F3 + 5, F3 + 21, F3 + 33]);
    P('round', tx - 1, tz - 1, t, 'lgray', { w: 7, d: 7, h: 1, free: true });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P('round', tx + 2.5 + Math.cos(a) * 2.9 - 0.5, tz + 2.5 + Math.sin(a) * 2.9 - 0.5, t + 1, 'white', { free: true }); }
    P('round', tx, tz, t + 1, 'white', { w: Dm, d: Dm, h: 3, free: true }); spire(tx, tz, Dm, t + 4); }

  /* ---------- Torbau (rötlich) mit Tordurchfahrt und zwei Ecktürmen ---------- */
  { const tx0 = 5, tx1 = 19, tz0 = 10, tz1 = 16, ty = FE, H = 24, gx0 = 11, gx1 = 13;
    for (let y = ty; y < ty + H; y++) for (let x = tx0; x <= tx1; x++) for (let z = tz0; z <= tz1; z++) {
      const sh = x === tx0 || x === tx1 || z === tz0 || z === tz1, ceil = y === ty + 11;
      if (!sh && !ceil) continue;
      if (x >= gx0 && x <= gx1 && y < ty + 10) continue;
      const corner = (x === tx0 || x === tx1) && (z === tz0 || z === tz1);
      v.set(x, y, z, corner || ceil || y === ty + H - 1 ? 'white' : 'nougat');
    }
    v.box(tx0, tz0, tx1 - tx0 + 1, tz1 - tz0 + 1, ty + H, 1, 'lgray');
    for (let x = gx0 - 1; x <= gx1 + 1; x++) for (const z of [tz0, tz1]) v.set(x, ty + 10, z, 'white');
    for (const x of [8, 15]) { win(x, tz0, ty + 2, { c2: 'tyellow' }); win(x, tz0, ty + 14, { c2: 'tyellow' }); }
    win(11, tz0, ty + 14, { w: 3, c2: 'tyellow' });
    v.gable(tx0, tz0, tx1 - tx0 + 1, tz1 - tz0 + 1, ty + H + 1, 'dblue', 'x', 'nougat', 'sblue');
    const TW = [tx0 - 1, tx1 - 2], tw0 = tz0 - 3;
    // Dachsteine, die in den Türmen stecken würden, weglassen (dahinter Füllsteine)
    v.parts = v.parts.filter((p) => !(p.t === 'slope' && p.y === ty + H + 1 && p.z === tz0 && TW.some((x) => p.x >= x && p.x < x + 4)));
    for (const x of TW) for (let a = 0; a < 4; a++) if (x + a >= tx0 && x + a <= tx1) v.box(x + a, tz0 + 1, 1, 1, ty + H + 1, 3, 'nougat');
    for (const x of TW) {
      for (let y = ty; y < ty + H + 12; y++) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const sh = a === 0 || a === 3 || b === 0 || b === 3; if (sh || y === ty + H + 11) v.set(x + a, y, tw0 + b, (y - ty) % 12 === 11 ? 'white' : 'nougat'); }
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a === 0 || a === 3 || b === 0 || b === 3) && (a + b) % 2 === 0) v.box(x + a, tw0 + b, 1, 1, ty + H + 12, 3, 'white');
      win(x + 1, tw0, ty + H + 2, { c2: 'tyellow' });
    }
    v.set(12, ty + 12, tz0, 'blue'); v.set(12, ty + 13, tz0, 'white'); v.set(11, ty + 12, tz0, 'gold'); v.set(13, ty + 12, tz0, 'gold');
    F(9, tz0 - 2, ty, { c: 'dblue', l: 'dblue', h: 'black', hat: 6, outfit: 9 }); // Wache am Tor
  }
  /* ---------- Viereckturm im Hof ---------- */
  { const qx = 20, qz = 26, qy = FE, H = 45;
    for (let y = qy; y < qy + H; y++) for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (a === 0 || a === 4 || b === 0 || b === 4) v.set(qx + a, y, qz + b, y % 15 === 14 ? 'lgray' : 'white');
    for (const y of [qy + 4, qy + 19, qy + 34]) win(qx + 1, qz, y, { w: 2, h: 5, c2: y > qy + 30 ? 'tyellow' : 'tblue' });
    v.box(qx, qz, 5, 5, qy + H, 1, 'lgray'); v.box(qx - 1, qz - 1, 7, 7, qy + H + 1, 1, 'lgray');
    const t = v.hip(qx - 1, qz - 1, 7, 7, qy + H + 2, 'dblue', 'sblue');
    for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) v.tile.delete(v.k(qx + a, t - 1, qz + b)); P('bar', qx + 2, qz + 2, t, 'gold', { h: 4, free: true }); }
  /* ---------- Ringmauer mit Zinnen ---------- */
  const wallSeg = (x0, z0, x1, z1) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { for (let y = FE; y < FE + 9; y++) v.set(x, y, z, y === FE + 8 ? 'lgray' : 'white'); if ((x + z) % 2 === 0) v.box(x, z, 1, 1, FE + 9, 3, 'white'); } };
  wallSeg(5, 17, 5, 31); wallSeg(5, 32, 37, 32); wallSeg(20, 15, 27, 15); wallSeg(60, 25, 60, 31); wallSeg(56, 32, 60, 32);
  // Hof: Brunnen mit Schwan, Laternen, Linde, Besucher
  { v.cyl(12.5, 24.5, 2.6, FE, 2, 'lgray'); v.cyl(12.5, 24.5, 1.6, FE + 1, 1, 'azure');
    v.box(12, 24, 1, 1, FE + 2, 3, 'white'); v.box(12, 23, 1, 2, FE + 5, 1, 'white'); v.box(12, 23, 1, 1, FE + 6, 2, 'white'); v.set(12, FE + 7, 22, 'orange'); }
  for (const [x, z] of [[6, 19], [18, 19], [6, 30], [30, 30]]) P('lamp', x, z, FE, 'black', { h: 11 });
  tree(v, 9, 27, FE, { trunk: 2, r: 2, leaf: 'green', leaf2: 'dgreen' });
  F(15, 21, FE, { c: 'blue', l: 'tan', h: 'black', hat: 1, acc: 'blue', mouth: 2 });
  F(17, 23, FE, { c: 'pink', l: 'dblue', h: 'orange', bottom: 1, mouth: 2, r: 1 });

  /* ---------- Grotte im Fels: Tropfsteine, See, Wasserfall, Schwanenboot ---------- */
  { const gy = 0;
    for (let x = GX0 + 1; x < GX1; x++) for (let z = GZ0 + 1; z <= 33; z++) { if (v.get(x, 1, z)) continue; const lake = Math.hypot((x - 48) / 5.5, (z - 29.5) / 3) < 1; v.set(x, gy, z, lake ? 'tblue' : 'dgray'); }
    for (const [x, z, c, n] of [[40, 27, 'tgreen', 4], [41, 29, 'tblue', 2], [54, 27, 'tblue', 4], [53, 29, 'tgreen', 2], [40, 31, 'torange', 2], [54, 31, 'tblue', 3], [45, 27, 'tgreen', 2], [51, 27, 'torange', 3]]) { for (let k = 0; k < n - 1; k++) P('round', x, z, gy + 1 + k * 3, c); P('cone', x, z, gy + 1 + (n - 1) * 3, c); }
    for (let y = gy + 1; y < RT - 1; y++) for (const x of [47, 48]) v.set(x, y, GZ0, y % 2 ? 'tblue' : 'tclear');
    // Schwanenboot (goldene Muschel, weißer Schwan) mit Ritter
    v.box(46, 29, 4, 3, gy + 1, 1, 'gold'); v.box(46, 29, 1, 3, gy + 2, 2, 'gold'); v.box(49, 29, 1, 3, gy + 2, 2, 'gold'); v.box(47, 31, 2, 1, gy + 2, 4, 'gold');
    v.box(47, 28, 2, 1, gy + 1, 8, 'white'); v.box(47, 27, 2, 1, gy + 7, 2, 'white'); v.set(47, gy + 9, 27, 'black'); v.set(48, gy + 9, 27, 'black'); v.box(47, 27, 2, 1, gy + 6, 1, 'orange');
    F(47, 29, gy + 2, { c: 'silver', l: 'lgray', h: 'yellow', hat: 2, seat: true });
    P('roomlamp', 52, 31, gy + 1, 'dgray', { h: 4, c2: 'tgreen' });
  }
  /* ---------- Davor: Straße, Kutsche, Andenkenstand, Wald, Wasserfall ---------- */
  { const kx = 27, kz = 2; // Pferdekutsche
    v.box(kx - 3, kz + 1, 10, 1, 1, 2, 'black'); v.box(kx - 3, kz, 10, 3, 3, 1, 'dbrown'); v.box(kx, kz, 7, 3, 4, 3, 'dblue'); v.box(kx + 1, kz, 5, 3, 7, 4, 'dblue'); for (const x of [kx + 2, kx + 4]) v.set(x, 8, kz, 'tyellow');
    v.box(kx + 1, kz, 5, 3, 11, 1, 'black'); v.box(kx, kz, 7, 3, 7, 1, 'gold');
    for (const x of [kx, kx + 5]) { wheel(v, x, kz - 1, 1, 'gold', { r: 1, s: 1, spoke: true }); wheel(v, x, kz + 3, 1, 'gold', { r: 1, s: 1, spoke: true }); }
    v.box(kx - 2, kz, 2, 3, 4, 3, 'dbrown');
    F(kx - 2, kz + 1, 7, { c: 'black', l: 'black', h: 'black', hat: 1, acc: 'black', seat: true, r: 3 });
    for (const [hz, hc] of [[kz, 'white'], [kz + 2, 'brown']]) { for (const x of [kx - 9, kx - 6]) v.box(x, hz, 1, 1, 1, 6, hc); v.box(kx - 9, hz, 4, 1, 7, 4, hc); v.box(kx - 11, hz, 2, 1, 9, 5, hc); v.box(kx - 12, hz, 2, 1, 12, 2, hc); v.set(kx - 12, 13, hz, 'black'); v.box(kx - 5, hz, 1, 1, 9, 3, hc === 'white' ? 'lgray' : 'dbrown'); }
  }
  { const sx = 40, sz = 1; // Andenkenstand mit Mini-Wahrzeichen der Serie
    v.box(sx, sz, 8, 3, 1, 3, 'brown'); v.box(sx, sz, 8, 3, 4, 1, 'tan');
    for (const x of [sx, sx + 7]) v.box(x, sz + 2, 1, 1, 5, 9, 'dbrown');
    v.box(sx - 1, sz, 10, 4, 14, 1, 'white'); v.box(sx - 1, sz, 10, 4, 15, 1, 'red'); for (let x = sx - 1; x < sx + 9; x += 2) v.box(x, sz, 1, 4, 15, 1, 'white');
    P('cone', sx, sz, 5, 'dgray', { h: 3 }); P('cone', sx, sz, 8, 'dgray', { h: 2 }); P('bar', sx, sz, 10, 'dgray', { h: 2 });           // Eiffelturm
    v.box(sx + 1, sz, 1, 1, 5, 6, 'tan'); v.set(sx + 1, 9, sz, 'white'); P('cone', sx + 1, sz, 11, 'dgreen', { h: 2 });                    // Big Ben
    v.box(sx + 2, sz, 2, 1, 5, 3, 'tan'); v.box(sx + 2, sz, 2, 1, 8, 1, 'tan'); P('round', sx + 2, sz, 9, 'dgreen', { h: 1 });          // Brandenburger Tor
    v.box(sx + 4, sz, 2, 1, 5, 3, 'red'); P('cone', sx + 4, sz, 8, 'dgray', { h: 3 }); P('cone', sx + 5, sz, 8, 'dgray', { h: 3 });      // Holstentor
    for (let k = 0; k < 3; k++) P('round', sx + 6, sz, 5 + k * 3, 'white');                                                              // Schiefer Turm
    F(sx + 3, sz + 3, 1, { c: 'dgreen', l: 'brown', h: 'lgray', hat: 4, acc: 'red', mouth: 2, r: 0 });
  }
  F(19, 6, 1, { c: 'yellow', l: 'dblue', h: 'dbrown', hat: 1, acc: 'red', mouth: 2, r: 0 }); P('round', 21, 5, 1, 'lgray'); P('round', 21, 5, 4, 'black', { h: 2 });
  F(22, 7, 1, { c: 'azure', l: 'tan', h: 'yellow', bottom: 1, mouth: 3, r: 0 });
  // Wasserfall der Pöllat aus dem Fels (links vorn) mit Teich und Schwan
  for (let y = 1; y <= RT; y++) for (const x of [56, 57]) v.set(x, y, zf(x) - 1, y % 3 ? 'tblue' : 'tclear');
  P('round', 54, 2, 1, 'white', { w: 2, d: 2, h: 2 }); v.box(54, 2, 1, 1, 3, 3, 'white'); v.set(54, 5, 1, 'orange');
  // Tannenwald
  for (const [x, z, l] of [[1, 1, 4], [1, 8, 4], [1, 15, 4], [1, 22, 4], [1, 30, 4], [6, 0, 3], [17, 0, 3], [36, 4, 3], [50, 0, 3], [63, 10, 3], [63, 18, 3], [63, 26, 3], [63, 34, 3]]) cfir(x, z, 1, l);
  for (const [x, z] of [[2, 4], [8, 1], [47, 5]]) P('bush', x, z, 1, 'dgreen', { w: 2, d: 2, h: 2 });
  for (const [x, z] of [[21, 1], [26, 6], [44, 6], [9, 0]]) P('flower', x, z, 1, ['red', 'yellow', 'white', 'purple'][(x + z) % 4], { h: 1 });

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
    const floor = (y === FE || y === F1 || y === F2 || y === F3) && x > X0 && x < X1 && z > Z0;
    if (y === 0 || y === RT || y === 1 || floor || y === TOP + 1 || c === 'tan' && y <= RT || c === 'gold' && y === F2 + 14) v.tile.add(k);
  }
  return v;
} };
