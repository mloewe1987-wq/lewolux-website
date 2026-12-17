// Klickwerk – Sets Teil B: Garten, Weltraum, Wahrzeichen, Winter, Meer, Dinos
import { V, base, discX, discZ, tree, fir, fig, house, crenel, crenelRing, car, flowers, bushes, fence, water, rock } from './kit.js';


/* Hilfen für Tiere: Ketten aus überlappenden Steinen (Schwanz/Hals) und Farbe auf die Oberfläche malen */
function chain(v, x, w, z0, dz, y0, dy, n, h, c, shrink = 0) {
  for (let s = 0; s < n; s++) { const ww = Math.max(1, w - Math.floor(s * shrink)); v.box(x + Math.floor((w - ww) / 2), Math.round(z0 + s * dz), ww, 1, Math.max(1, Math.round(y0 + s * dy)), Math.max(h, Math.abs(Math.round(dy)) + 2), c); }
}
function paint(v, x, y, z0, dz, c, steps = 14) { for (let s = 0; s < steps; s++) { const z = z0 + s * dz; if (v.get(x, y, z)) { v.set(x, y, z, c); return true; } } return false; }
function paintX(v, x0, dx, y, z, c, steps = 14) { for (let s = 0; s < steps; s++) { const x = x0 + s * dx; if (v.get(x, y, z)) { v.set(x, y, z, c); return true; } } return false; }


/* ---------- Helfer für hochwertigere Sets ---------- */
/** Bodenplatte mit Farbmuster je Zelle: fn(i,j) → Farbe */
function ground(v, w, d, fn, x0 = 0, z0 = 0) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) v.set(x0 + i, 0, z0 + j, fn(i, j)); return v; }
/** Oberseiten glatt (Fliesen) – nur Zellen, über denen nichts mehr kommt (kein Stein, kein Sonderteil). pred(x,y,z,c) */
function tileTops(v, x0, z0, x1, z1, pred) {
  const occ = (x, y, z) => v.parts.some((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return y >= Math.floor(p.y) && y < p.y + Math.max(1, p.h) && x + 1 > p.x + 0.01 && x < p.x + fw - 0.01 && z + 1 > p.z + 0.01 && z < p.z + fd - 0.01; });
  for (const [k, c] of v.cells) {
    const z = k % 2048 - 1024, r = (k - (z + 1024)) / 2048, y = r % 2048 - 1024, x = (r - (y + 1024)) / 2048 - 1024;
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    if (v.get(x, y + 1, z) || occ(x, y + 1, z)) continue;
    // nur direkt getragene Zellen, an denen kein überhängender Nachbar hängt (sonst kann keine Platte überbrücken)
    if (y > 0 && !v.get(x, y - 1, z)) continue;
    if (y > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => v.get(x + a, y, z + b) && !v.get(x + a, y - 1, z + b))) continue;
    if (pred && !pred(x, y, z, c)) continue;
    v.tile.add(k);
  }
  return v;
}
/** x und z tauschen (Modell quer stellen, damit man die Seite sieht) – nur für symmetrische Sonderteile */
function swapXZ(v) {
  const un = (k) => { const z = k % 2048 - 1024, r = (k - (z + 1024)) / 2048, y = r % 2048 - 1024, x = (r - (y + 1024)) / 2048 - 1024; return [x, y, z]; };
  const cells = new Map(), tile = new Set(), subOf = new Map();
  for (const [k, c] of v.cells) { const [x, y, z] = un(k), nk = v.k(z, y, x); cells.set(nk, c); if (v.tile.has(k)) tile.add(nk); if (v.subOf.has(k)) subOf.set(nk, v.subOf.get(k)); }
  v.cells = cells; v.tile = tile; v.subOf = subOf;
  v.parts.forEach((p) => { [p.x, p.z] = [p.z, p.x]; if (p.t === 'wheel' || p.t === 'window' || p.t === 'door' || p.t === 'fence' || p.t === 'fig' || p.t === 'sail' || p.t === 'flag' || p.t === 'ladder' || p.t === 'lattice') p.r = (p.r + 1) % 4; else [p.w, p.d] = [p.d, p.w]; });
  return v;
}
/** Wasser (ohne Glätten – erst am Ende tileTops) */
function sea(v, cells, c1 = 'azure', c2 = 'sky', y = 0) { cells.forEach(([x, z]) => v.set(x, y, z, (x * 3 + z * 5) % 7 === 0 ? c2 : c1)); return v; }

/** Rakete aus Rundsteinen: Triebwerk, Rumpf mit Ringen, Fenster, Flossen, Spitze */
function rocket(v, cx, cz, y, D, n, cols, o = {}) {
  const R = D / 2;
  v.part('cone', cx - R + 0.5, cz - R + 0.5, y, 'dgray', { w: D - 1, d: D - 1, h: 3, free: true });
  // breiter Startring: darauf stehen die Finnen, die außen am Rumpf anliegen
  const Dr = o.fins === false ? D : D + 2;
  if (o.ring !== false) v.part('round', cx - Dr / 2, cz - Dr / 2, y + 3, 'dgray', { w: Dr, d: Dr, h: 1, free: true });
  let yy = y + 4;
  for (let i = 0; i < n; i++) { v.part('round', cx - R, cz - R, yy, cols[i % cols.length], { w: D, d: D, h: 3, free: true }); yy += 3; }
  if (o.win !== false) v.part('window', cx - 0.5, cz - R - 0.35, yy - 9, 'white', { w: 1, d: 1, h: 3, c2: 'tblue', free: true });
  if (o.fins !== false) for (const [dx, dz, r] of (o.fins === 'z' ? [[0, -1, 0], [0, 1, 2]] : [[0, -1, 0], [0, 1, 2], [-1, 0, 3], [1, 0, 1]])) {
    const x0 = dx ? (dx < 0 ? cx - R - 2 : cx + R) : cx - 0.5, z0 = dz ? (dz < 0 ? cz - R - 2 : cz + R) : cz - 0.5;
    v.part('slope', x0, z0, y + 4, o.fin || 'red', { w: 1, d: 2, h: 3, r: (r + 2) % 4, free: true });
  }
  v.part('cone', cx - R, cz - R, yy, o.nose || 'red', { w: D, d: D, h: Math.max(3, D), free: true }); yy += Math.max(3, D);
  if (D > 2) { v.part('cone', cx - 1, cz - 1, yy, o.nose || 'red', { w: 2, d: 2, h: 3, free: true }); yy += 3; }
  v.part('bar', cx - 0.5, cz - 0.5, yy, 'lgray', { h: 3, free: true });
  return yy + 3;
}
const garten = [
  { id: 'blumenbeet', n: 'Blumenbeet', o: 'Mein Garten', f: 'Bienen besuchen an einem Tag bis zu 3.000 Blüten.', b() {
    const v = V(), W = 18, D = 14;
    // Rasen mit Flecken, Mulch-Rand ums Hochbeet
    ground(v, W, D, (i, j) => ((i * 7 + j * 3) % 11 === 0 ? 'lime' : (i * 5 + j * 9) % 13 === 0 ? 'dgreen' : 'green'));
    for (let i = 2; i < 16; i++) for (let j = 4; j < 12; j++) if (i === 2 || i === 15 || j === 4 || j === 11) v.set(i, 1, j, (i + j) % 3 ? 'dtan' : 'dbrown');
    // Hochbeet: Bretter in zwei Brauntönen, Eckpfosten, helle Abdeckleiste
    const X = 3, Z = 5, BW = 12, BD = 6;
    v.walls(X, Z, BW, BD, 1, 6, 'brown', (i, j, k) => ((i === 0 || i === BW - 1) && (j === 0 || j === BD - 1) ? 'dbrown' : (k < 3 ? 'brown' : 'dbrown')));
    v.walls(X, Z, BW, BD, 7, 1, 'tan');
    for (const [x, z] of [[X, Z], [X + BW - 1, Z], [X, Z + BD - 1], [X + BW - 1, Z + BD - 1]]) v.set(x, 8, z, 'dbrown');
    // Erde in drei Stufen (vorne niedrig, hinten hoch), damit die Blumen gestaffelt stehen
    const rows = [[Z + 1, 6], [Z + 2, 7], [Z + 3, 8], [Z + 4, 9]];
    v.box(X + 1, Z + 1, BW - 2, BD - 2, 1, 5, 'dbrown');
    rows.forEach(([z, top]) => { for (let y = 6; y <= top; y++) v.box(X + 1, z, BW - 2, 1, y, 1, y === top ? ((z % 2) ? 'dbrown' : 'brown') : 'dbrown'); });
    // dicht bepflanzt: Blumen mit feinen Stängeln, nach Reihen sortiert, dazwischen Blattbüschel
    const pal = [['white', 'lav', 'pink', 'yellow', 'lav', 'white'], ['red', 'pink', 'red', 'dpink', 'red', 'pink'], ['purple', 'lav', 'purple', 'blue', 'purple', 'lav'], ['yellow', 'orange', 'yellow', 'yellow', 'orange', 'yellow']];
    rows.forEach(([z, top], r) => { for (let x = X + 1; x < X + BW - 1; x++) { if (r === 3 && (x === 5 || x === 9 || x === 12)) continue; if ((x * 3 + r) % 5 === 0) v.part('plant', x, z, top + 1, r % 2 ? 'green' : 'lime', { h: 2 }); else v.part('flower', x, z, top + 1, pal[r][(x + r) % 6], { h: 1 }); } });
    // Sonnenblumen hinten: Stängel mit Blättern, große Blüte
    for (const [x, n] of [[5, 2], [9, 3], [12, 2]]) { const z = Z + 4; let y = 10; for (let k = 0; k < n; k++) { v.part('round', x, z, y, 'dgreen', { w: 1, d: 1, h: 3 }); y += 3; if (k === 0) { v.part('leaf', x - 0.5, z - 0.5, y, 'green', { w: 2, d: 2, h: 1, r: x % 4, free: true }); y += 1; } } v.part('round', x - 0.5, z - 0.5, y, 'yellow', { w: 2, d: 2, h: 1, free: true }); v.part('round', x, z, y + 1, 'brown', { w: 1, d: 1, h: 1, free: true }); }
    // Schmetterlinge auf feinen Glasstäben über den Blüten
    for (const [x, z, y, c] of [[6, 7, 8, 'orange'], [11, 8, 9, 'azure']]) { v.part('round', x, z, y, 'tclear', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, z, y + 3, 'tclear', { w: 1, d: 1, h: 3, free: true }); v.part('plate', x - 1, z, y + 6, c, { w: 3, d: 1, h: 1, free: true }); v.part('tile', x, z, y + 7, 'black', { w: 1, d: 1, h: 1, free: true }); }
    // Weg aus Trittsteinen, Vogeltränke, Gießkanne, Gartenzwerg
    for (const [x, z] of [[8, 0], [10, 1], [8, 2]]) v.part('rtile', x, z, 1, (x + z) % 4 ? 'lgray' : 'dgray', { w: 2, d: 2, h: 1 });
    v.part('round', 15, 1, 1, 'lgray', { w: 1, d: 1, h: 3 }); v.part('round', 15, 1, 4, 'lgray', { w: 1, d: 1, h: 2 }); v.part('round', 14.5, 0.5, 6, 'lgray', { w: 2, d: 2, h: 1, free: true }); v.part('rtile', 15, 1, 7, 'azure', { w: 1, d: 1, h: 1, free: true });
    v.part('round', 0, 6, 1, 'teal', { w: 2, d: 2, h: 3 }); v.part('plate', 0, 6, 4, 'teal', { w: 3, d: 1, h: 1, free: true }); v.part('round', 2, 6, 5, 'teal', { w: 1, d: 1, h: 1, free: true }); v.part('round', 1, 7, 4, 'teal', { w: 1, d: 1, h: 1, free: true });
    v.part('round', 4, 1, 1, 'blue', { w: 1, d: 1, h: 2 }); v.part('round', 4, 1, 3, 'white', { w: 1, d: 1, h: 1 }); v.part('round', 4, 1, 4, 'nougat', { w: 1, d: 1, h: 1 }); v.part('cone', 4, 1, 5, 'red', { w: 1, d: 1, h: 3 });
    // Zaun hinten, Büsche und einzelne Blumen im Rasen
    fence(v, 0, 13, 18, 1, 'white');
    v.part('bush', 0, 10, 1, 'green', { w: 2, d: 2, h: 2 }); v.part('bush', 16, 10, 1, 'dgreen', { w: 2, d: 2, h: 2 });
    flowers(v, [[1, 3], [16, 6], [0, 12], [17, 3], [12, 2], [6, 12], [11, 12]], 1, ['yellow', 'pink', 'white', 'red', 'purple']);
    tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 7 || (y === 1 && (c === 'dtan' || c === 'dbrown')) || y === 8);
    return v;
  } },
  { id: 'gartenhaus', n: 'Gartenhaus', o: 'Schrebergarten', f: 'In Deutschland gibt es rund 900.000 Kleingärten – viele davon mit Gartenzwerg.', b() {
    const v = V(), W = 18, D = 15;
    ground(v, W, D, (i, j) => ((i * 7 + j * 3) % 11 === 0 ? 'lime' : (i * 5 + j * 9) % 13 === 0 ? 'dgreen' : 'green'));
    // Holzterrasse, Gartenhaus mit Fensterläden, Blumenkästen und Satteldach
    v.box(2, 3, 9, 3, 1, 1, 'brown'); for (let i = 2; i < 11; i++) v.set(i, 1, 4, 'dbrown');
    house(v, 2, 6, 9, 6, 1, { wall: 'sky', trim: 'white', roofC: 'dred', axis: 'x', doorC: 'white', frame: 'white' });
    for (const x of [2, 7]) { v.box(x + 1, 5, 2, 1, 2, 1, 'brown'); v.part('flower', x + 1, 5, 3, 'red', { h: 1 }); v.part('flower', x + 2, 5, 3, 'yellow', { h: 1 }); }
    // Regentonne, Gartenzwerg, Bank auf der Terrasse
    v.part('barrel', 11, 6, 1, 'brown', { w: 1, d: 1, h: 6 }); v.part('round', 11, 7, 1, 'dgreen', { w: 1, d: 1, h: 3 });
    fig(v, 0, 4, 1, 'blue', 'brown', 'white'); v.part('cone', 0.5, 4, 10, 'red', { w: 1, d: 1, h: 3, free: true });
    v.box(8, 3, 1, 1, 2, 2, 'dbrown'); v.box(10, 3, 1, 1, 2, 2, 'dbrown'); v.box(8, 3, 3, 1, 4, 1, 'brown');
    // Gemüsebeet: Kohl, Möhren, Salat in Reihen
    v.box(12, 1, 5, 7, 1, 1, 'dbrown');
    for (let i = 12; i < 17; i++) { v.part('round', i, 2, 2, 'green', { w: 1, d: 1, h: 2 }); v.part('plant', i, 4, 2, 'lime', { h: 2 }); v.part('round', i, 6, 2, (i % 2) ? 'lime' : 'sgreen', { w: 1, d: 1, h: 1 }); }
    // Weg aus Platten, Zaun mit Tor, Apfelbaum, Büsche, Blumen
    for (const [x, z] of [[5, 0], [6, 1], [5, 2]]) v.part('rtile', x, z, 1, 'lgray', { w: 1, d: 1, h: 1 });
    fence(v, 0, 0, 4, 1, 'white'); fence(v, 8, 0, 10, 1, 'white');
    tree(v, 14, 11, 1, { trunk: 3, r: 2, fruit: 'red' });
    v.part('bush', 0, 12, 1, 'green', { w: 2, d: 2, h: 2 }); v.part('bush', 11, 13, 1, 'dgreen', { w: 1, d: 1, h: 2 });
    flowers(v, [[0, 7], [1, 9], [17, 1], [12, 13], [0, 2]], 1);
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 1 && (c === 'brown' || c === 'dbrown') && z < 6);
  } },
  { id: 'teich', n: 'Teich mit Brücke', o: 'Japanischer Garten', f: 'In japanischen Gärten führen Zickzack-Brücken über Teiche – angeblich, weil böse Geister nur geradeaus gehen können.', b() {
    const v = V(), W = 20, D = 15;
    const pond = (i, j) => { const dx = (i + 0.5 - 10) / 5.6, dz = (j + 0.5 - 7.5) / 4.6; return dx * dx + dz * dz < 1 + Math.sin(i * 1.3 + j) * 0.08; };
    // Rasen, Teich, geharkter Kiesgarten vorne links
    ground(v, W, D, (i, j) => (pond(i, j) ? ((i * 3 + j * 5) % 7 === 0 ? 'sky' : (Math.hypot(i - 10, j - 7.5) < 2.5 ? 'blue' : 'azure')) : (i < 5 && j < 4 ? (j % 2 ? 'white' : 'lgray') : ((i * 7 + j * 3) % 11 === 0 ? 'lime' : 'green'))));
    // Ufersteine
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) if (!pond(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b2]) => pond(i + a, j + b2)) && (i * 3 + j) % 3 && !(j >= 6 && j <= 8)) v.set(i, 1, j, (i + j) % 2 ? 'lgray' : 'dgray');
    // rote Bogenbrücke: Bogen, Deck, Pfosten und Handlauf
    const hb = (x) => Math.round(7.4 - Math.pow((x - 9.5) / 6.5, 2) * 6);
    for (let x = 3; x <= 16; x++) { const h = hb(x); v.box(x, 6, 1, 3, h, 2, 'dred'); v.box(x, 6, 1, 1, h + 5, 2, 'red'); v.box(x, 8, 1, 1, h + 5, 2, 'red'); }
    for (const x of [4, 7, 12, 15]) for (const z of [6, 8]) v.box(x, z, 1, 1, 1, hb(x) - 1, 'red');
    for (const x of [3, 6, 9, 10, 13, 16]) for (const z of [6, 8]) v.part('round', x, z, hb(x) + 2, 'red', { w: 1, d: 1, h: 3 });
    for (const x of [3, 16]) for (const z of [6, 8]) v.part('round', x, z, hb(x) + 7, 'gold', { w: 1, d: 1, h: 1, free: true });
    // Seerosen mit Blüten, Koi-Karpfen
    for (const [x, z, c] of [[6, 4, 'pink'], [13, 10, 'white'], [8, 11, 'pink']]) { v.part('round', x, z, 1, 'green', { w: 2, d: 2, h: 1 }); v.part('flower', x + 0.5, z + 0.5, 2, c, { h: 1, free: true }); }
    v.part('round', 12, 3, 1, 'lime', { w: 2, d: 2, h: 1 });
    for (const [x, z, c] of [[9, 3, 'orange'], [11, 11, 'white'], [5, 9, 'orange']]) { v.box(x, z, 2, 1, 1, 1, c); v.set(x + (c === 'white' ? 0 : 1), 2, z, c === 'white' ? 'red' : 'white'); }
    // Steinlaterne (Tōrō)
    v.box(16, 11, 2, 2, 1, 1, 'dgray'); v.part('round', 16.5, 11.5, 2, 'lgray', { w: 1, d: 1, h: 3 }); v.part('round', 16.5, 11.5, 5, 'lgray', { w: 1, d: 1, h: 3 });
    v.box(16, 11, 2, 2, 8, 1, 'lgray'); v.box(16, 11, 2, 2, 9, 3, 'lgray'); v.set(16, 10, 11, 'tyellow'); v.set(17, 10, 11, 'tyellow');
    v.box(15, 10, 4, 4, 12, 1, 'dgray'); v.box(16, 11, 2, 2, 13, 1, 'dgray'); v.part('cone', 16.5, 11.5, 14, 'dgray', { w: 1, d: 1, h: 2, free: true });
    // Bambus-Hain hinten links
    for (const [x, z, n] of [[0, 12, 5], [1, 13, 6], [2, 14, 4], [0, 14, 3], [3, 13, 5]]) { for (let k = 0; k < n; k++) v.part('round', x, z, 1 + k * 3, k % 2 ? 'lime' : 'green', { w: 1, d: 1, h: 3 }); v.part('plant', x, z, 1 + n * 3, 'green', { h: 2, free: true }); }
    // Kirschbaum in Blüte, Kiefer-Busch, Felsen im Kiesgarten
    tree(v, 17, 1, 1, { trunk: 3, r: 2.2, leaf: 'pink', leaf2: 'dpink', wood: 'dbrown' });
    v.part('bush', 5, 12, 1, 'dgreen', { w: 2, d: 2, h: 2 }); v.part('bush', 13, 13, 1, 'green', { w: 2, d: 2, h: 2 });
    v.part('rock', 1, 0, 1, 'dgray', { w: 2, d: 2, h: 3 }); v.part('rock', 3, 2, 1, 'lgray', { w: 1, d: 1, h: 2 });
    fig(v, 9, 7, hb(9) + 2, 'dred', 'black', 'black');
    tileTops(v, 0, 0, W, D, (x, y, z, c) => (y === 0 && (pond(x, z) || (x < 5 && z < 4))) || c === 'red' || (y === 1 && (c === 'lgray' || c === 'dgray')));
    return v;
  } },
  { id: 'apfelbaum', n: 'Apfelbaum', o: 'Altes Land', f: 'Das Alte Land bei Hamburg ist das größte zusammenhängende Obstanbaugebiet Nordeuropas.', b() {
    const v = V(), W = 16, D = 16, tx = 7, tz = 7;
    ground(v, W, D, (i, j) => ((i * 7 + j * 3) % 11 === 0 ? 'lime' : (i * 5 + j * 9) % 13 === 0 ? 'dgreen' : 'green'));
    // Stamm mit Rinde, Wurzeln
    v.box(tx - 1, tz, 4, 2, 1, 1, 'dbrown'); v.box(tx, tz - 1, 2, 4, 1, 1, 'dbrown');
    for (let y = 1; y < 21; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) v.set(tx + dx, y, tz + dz, (dx * 2 + dz + y) % 5 === 0 ? 'dbrown' : 'brown');
    // Äste in alle Richtungen (zwei Lagen), darauf Blätterbüschel mit Äpfeln
    v.box(tx - 3, tz, 8, 2, 16, 1, 'brown'); v.box(tx, tz - 3, 2, 8, 17, 1, 'brown');
    const cl = [[tx - 3.5, tz - 0.5, 17, 5], [tx + 2.5, tz - 0.5, 17, 5], [tx - 0.5, tz - 3.5, 18, 5], [tx - 0.5, tz + 2.5, 18, 5], [tx - 2, tz - 2, 21, 7]];
    cl.forEach(([x, z, y, sz], n) => {
      let yy = y; const nk = n === 4 ? 5 : 3;
      for (let k = 0; k < nk; k++) { const s2 = Math.max(3, sz - (k > 1 ? k - 1 : 0) * 2 + (k === 1 ? 1 : 0)), o = (sz - s2) / 2; v.part('leaf', x + o, z + o, yy, k % 2 ? 'dgreen' : 'green', { w: s2, d: s2, h: 1, r: (k + n) % 4, free: true }); if (k % 2 === 0 && s2 > 3) { const cx = x + o + s2 / 2, cz = z + o + s2 / 2, r = s2 / 2 - 1.3; const ap = (ax, az, c) => { if (yy + 1 < 21 && ax > tx - 1 && ax < tx + 2 && az > tz - 1 && az < tz + 2) return; v.part('round', ax, az, yy + 1, c, { w: 1, d: 1, h: 1, free: true }); }; ap(cx - 0.5 + r, cz - 0.5, 'red'); ap(cx - 0.5 - r * 0.6, cz - 0.5 + r * 0.7, k ? 'red' : 'lime'); } if (k === nk - 1) { const s3 = Math.max(3, sz - (k > 1 ? k - 1 : 0) * 2 + (k === 1 ? 1 : 0)), o3 = (sz - s3) / 2, cx = x + o3 + s3 / 2, cz = z + o3 + s3 / 2; for (const [dx, dz] of [[-1, 0], [0.6, 0.6], [0, -1]]) v.part('round', cx - 0.5 + dx, cz - 0.5 + dz, yy + 1, 'red', { w: 1, d: 1, h: 1, free: true }); } yy++; }
    });
    // Leiter am Stamm, Pflückerin mit Korb
    v.part('ladder', tx - 1, tz + 1, 1, 'nougat', { w: 1, d: 1, h: 12, r: 1 });
    fig(v, tx - 4, tz + 3, 1, 'blue', 'dblue', 'yellow');
    // Erntekisten voller Äpfel, Korb, Fallobst
    for (const [x, z] of [[11, 11], [11, 7]]) { v.box(x, z, 3, 3, 1, 1, 'nougat'); v.walls(x, z, 3, 3, 2, 3, 'nougat', (i, j, k) => (k === 1 ? 'brown' : 'nougat')); v.part('round', x + 1, z + 1, 2, 'red', { w: 1, d: 1, h: 3 }); }
    v.part('round', 12, 12, 5, 'red', { w: 1, d: 1, h: 1 }); v.part('round', 12, 8, 5, 'lime', { w: 1, d: 1, h: 1 });
    v.part('round', 3, 11, 1, 'brown', { w: 2, d: 2, h: 2 }); v.part('round', 3, 11, 3, 'red', { w: 1, d: 1, h: 1 }); v.part('round', 4, 12, 3, 'red', { w: 1, d: 1, h: 1 }); v.part('round', 3, 12, 3, 'lime', { w: 1, d: 1, h: 1 });
    for (const [x, z] of [[10, 5], [5, 3], [2, 6], [13, 8]]) v.part('round', x, z, 1, 'red', { w: 1, d: 1, h: 1 });
    // Holzzaun hinten, Blumen
    fence(v, 0, 15, 16, 1, 'brown');
    flowers(v, [[0, 2], [15, 3], [1, 14], [14, 14]], 1, ['white', 'yellow', 'pink', 'white']);
    return v;
  } },
  { id: 'gewaechshaus', n: 'Gewächshaus', o: 'Gärtnerei', f: 'Glas lässt Sonnenlicht hinein, hält aber die Wärme drinnen – darum wachsen Tomaten im Gewächshaus besser.', b() {
    const v = V(), X = 1, Z = 3, W = 12, D = 8;
    // Rasen außen, Kies innen, Plattenweg zur Tür
    ground(v, 16, 14, (i, j) => (i >= X && i < X + W && j >= Z && j < Z + D ? ((i + j) % 3 ? 'dtan' : 'tan') : ((i * 7 + j * 3) % 11 === 0 ? 'lime' : 'green')));
    for (let j = 0; j < Z; j++) for (const i of [6, 7]) v.set(i, 1, j, (i + j) % 2 ? 'lgray' : 'white');
    // Sockelmauer, Eckpfosten, Glaswände aus Fenstern (weiße Rahmen), Tür
    v.walls(X, Z, W, D, 1, 3, 'dgray', (i, j) => (j === 0 && (i === 5 || i === 6) ? null : 'lgray'));
    for (const [x, z] of [[X, Z], [X + W - 1, Z], [X, Z + D - 1], [X + W - 1, Z + D - 1]]) v.box(x, z, 1, 1, 4, 6, 'dgreen');
    for (let i = 1; i < W - 1; i += 2) for (const [z, r] of [[Z, 0], [Z + D - 1, 2]]) { if (z === Z && i === 5) continue; v.part('window', X + i, z, 4, 'dgreen', { w: 2, d: 1, h: 6, r, c2: 'tclear' }); }
    for (let j = 1; j < D - 1; j += 2) for (const [x, r] of [[X, 1], [X + W - 1, 3]]) v.part('window', x, Z + j, 4, 'dgreen', { w: 2, d: 1, h: 6, r, c2: 'tclear' });
    v.part('door', X + 5, Z, 1, 'dgreen', { w: 2, d: 1, h: 9, c2: 'dgreen' });
    v.walls(X, Z, W, D, 10, 1, 'dgreen');
    // Glasdach mit weißem First und weißen Giebeln
    v.sub('Glasdach', () => v.gable(X, Z, W, D, 11, 'tclear', 'x', 'tclear', 'dgreen'));
    // innen: Pflanztisch hinten mit Töpfen, Tomatenpflanzen vorne links, Gurken rechts
    for (const x of [X + 2, X + 8]) { v.part('round', x, Z + 5, 1, 'brown', { w: 1, d: 1, h: 3 }); v.part('round', x, Z + 5, 4, 'brown', { w: 1, d: 1, h: 2 }); }
    v.part('plate', X + 1, Z + 5, 6, 'brown', { w: 10, d: 2, h: 1, free: true });
    [['flower', 'red'], ['plant', 'green'], ['flower', 'yellow'], ['plant', 'lime'], ['flower', 'pink'], ['plant', 'green'], ['flower', 'white'], ['flower', 'orange']].forEach(([t, c], i) => { if (t === 'plant') { v.part('round', X + 1 + i, Z + 6, 7, 'nougat', { w: 1, d: 1, h: 2, free: true }); v.part('plant', X + 1 + i, Z + 6, 9, c, { h: 2, free: true }); } else v.part('flower', X + 1 + i, Z + 6, 7, c, { h: 1, free: true }); });
    for (const x of [X + 1, X + 3]) { for (let k = 0; k < 2; k++) v.part('round', x, Z + 2, 1 + k * 3, 'green', { w: 1, d: 1, h: 3 }); v.part('leaf', x - 0.5, Z + 1.5, 7, 'green', { w: 2, d: 2, h: 1, free: true }); v.part('round', x, Z + 2, 8, 'red', { w: 1, d: 1, h: 1, free: true }); v.part('bar', x, Z + 1, 1, 'brown', { h: 8, free: true }); }
    for (const x of [X + 8, X + 10]) { v.part('round', x, Z + 2, 1, 'dgreen', { w: 1, d: 1, h: 3 }); v.part('leaf', x - 0.5, Z + 1.5, 4, 'dgreen', { w: 2, d: 2, h: 1, free: true }); v.part('round', x, Z + 2, 5, 'lime', { w: 1, d: 1, h: 1, free: true }); }
    fig(v, X + 6, Z + 3, 1, 'green', 'dblue', 'brown');
    // außen: Blumentöpfe aus Terrakotta, Gießkanne, Büsche, Sack Erde
    for (const [x, z, c] of [[2, 0, 'red'], [10, 1, 'yellow'], [13, 0, 'pink']]) { v.part('round', x, z, 1, 'nougat', { w: 2, d: 2, h: 2 }); v.part('round', x + 0.5, z + 0.5, 3, 'dbrown', { w: 1, d: 1, h: 1, free: true }); v.part('flower', x + 0.5, z + 0.5, 4, c, { h: 1, free: true }); }
    v.part('round', 4, 1, 1, 'teal', { w: 1, d: 1, h: 3 }); v.part('plate', 4, 1, 4, 'teal', { w: 2, d: 1, h: 1, free: true });
    v.part('bush', 14, 6, 1, 'green', { w: 2, d: 2, h: 2 }); v.part('bush', 14, 10, 1, 'dgreen', { w: 2, d: 2, h: 2 }); v.part('bush', 0, 12, 1, 'green', { w: 1, d: 1, h: 2 });
    v.box(14, 2, 2, 2, 1, 2, 'dbrown'); v.box(14, 2, 2, 1, 3, 1, 'yellow');
    tileTops(v, 0, 0, 16, 14, (x, y, z, c) => y === 1 && (c === 'lgray' || c === 'white') && z < Z || y === 10 || (y === 3 && c === 'dbrown'));
    return v;
  } },
  { id: 'brunnen', n: 'Springbrunnen', o: 'Schlosspark', f: 'Der höchste Springbrunnen der Welt (König-Fahd-Fontäne) schießt Wasser 312 m hoch.', b() {
    const v = V(), W = 18, D = 18, c = 9;
    // Pflaster im Muster, Rasenecken mit Hecken und Blumen
    ground(v, W, D, (i, j) => { const r = Math.hypot(i + 0.5 - c, j + 0.5 - c); if (r > 8.6) return (i + j) % 2 ? 'green' : 'dgreen'; return Math.floor(r) % 2 ? 'lgray' : 'white'; });
    // Brunnenbecken: Ring aus Steinen mit glatter Sandstein-Kante, Wasser innen
    v.cyl(c, c, 6.6, 1, 3, 'lgray', 1.2, (i, k, j, cc, a) => (Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 ? 'white' : 'lgray'));
    v.cyl(c, c, 6.8, 4, 1, 'tan', 1.6);
    v.cyl(c, c, 5.5, 1, 2, 'azure', 0, (i, k, j) => (k === 1 ? ((i * 3 + j) % 5 ? 'azure' : 'sky') : 'blue'));
    // Säule mit großer Schale, zweiter Schale und Fontäne
    v.cyl(c, c, 1.2, 3, 10, 'white', 0, (i, k) => (k % 4 === 3 ? 'tan' : 'white'));
    v.part('round', c - 3, c - 3, 13, 'white', { w: 6, d: 6, h: 1, free: true }); v.part('round', c - 3.5, c - 3.5, 14, 'tan', { w: 7, d: 7, h: 1, free: true });
    v.part('round', c - 2.5, c - 2.5, 15, 'tblue', { w: 5, d: 5, h: 1, free: true });
    v.part('round', c - 1, c - 1, 16, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('round', c - 1, c - 1, 19, 'white', { w: 2, d: 2, h: 3, free: true });
    v.part('round', c - 2, c - 2, 22, 'tan', { w: 4, d: 4, h: 1, free: true }); v.part('round', c - 1.5, c - 1.5, 23, 'tblue', { w: 3, d: 3, h: 1, free: true });
    for (let k = 0; k < 3; k++) v.part('round', c - 0.5, c - 0.5, 24 + k * 3, k === 2 ? 'tclear' : 'tblue', { w: 1, d: 1, h: 3, free: true });
    v.part('dome', c - 1, c - 1, 33, 'tclear', { w: 2, d: 2, h: 2, free: true });
    // Wasserstrahlen aus dem Becken
    for (let a = 0; a < 6; a++) { const x = Math.round(c - 0.5 + Math.cos(a * 1.047) * 4), z = Math.round(c - 0.5 + Math.sin(a * 1.047) * 4); v.part('round', x, z, 3, 'tblue', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, z, 6, 'tclear', { w: 1, d: 1, h: 2, free: true }); }
    // Enten, Hecken, Blumen, Bänke, Laternen
    v.box(5, 6, 1, 2, 3, 1, 'white'); v.set(5, 4, 6, 'white'); v.box(12, 11, 2, 1, 3, 1, 'yellow'); v.set(12, 4, 11, 'yellow');
    for (const [x, z] of [[0, 0], [16, 0], [0, 16], [16, 16]]) { v.part('bush', x, z, 1, 'dgreen', { w: 2, d: 2, h: 2 }); }
    flowers(v, [[2, 0], [0, 2], [15, 0], [17, 2], [0, 14], [2, 17], [17, 15], [15, 17]], 1, ['red', 'yellow', 'pink', 'white']);
    for (const [x, z] of [[1, 8], [16, 8]]) { v.box(x, z - 1, 1, 1, 1, 2, 'dgray'); v.box(x, z + 2, 1, 1, 1, 2, 'dgray'); v.box(x, z - 1, 1, 4, 3, 1, 'brown'); }
    v.part('lamp', 3, 15, 1, 'black', { h: 12 }); v.part('lamp', 14, 2, 1, 'black', { h: 12 });
    fig(v, 8, 0, 1, 'yellow', 'dblue', 'black');
    return tileTops(v, 0, 0, W, D, (x, y, z, cc) => (y === 0) || y === 4 || (y === 2 && (cc === 'azure' || cc === 'sky')) || (y === 3 && cc === 'brown'));
  } },
  { id: 'bank', n: 'Parkbank & Laterne', o: 'Stadtpark', f: 'Die erste Gaslaterne Deutschlands leuchtete 1826 in Berlin Unter den Linden.', b() {
    const v = V(), W = 18, D = 12;
    // Rasen, gepflasterter Weg mit Bordstein
    ground(v, W, D, (i, j) => ((i * 7 + j * 3) % 11 === 0 ? 'lime' : (i * 5 + j * 9) % 13 === 0 ? 'dgreen' : 'green'));
    for (let i = 0; i < W; i++) { for (let j = 0; j < 4; j++) v.set(i, 1, j, (i + j * 2) % 4 === 0 ? 'dtan' : (i + j) % 3 === 0 ? 'lgray' : 'tan'); v.set(i, 1, 4, 'lgray'); }
    // Parkbank: gusseiserne Seitenteile, Sitz- und Lehnenlatten mit Abstand
    for (const x of [4, 11]) { v.box(x, 5, 1, 1, 1, 6, 'black'); v.box(x, 7, 1, 1, 1, 12, 'black'); v.box(x, 5, 1, 3, 7, 1, 'black'); v.box(x, 5, 1, 1, 8, 1, 'black'); }
    for (const z of [5, 6]) v.box(4, z, 8, 1, 8, 1, 'brown'); v.box(4, 5, 8, 1, 9, 1, 'brown'); v.box(4, 6, 8, 1, 9, 1, 'brown');
    v.box(4, 7, 8, 1, 10, 1, 'brown'); v.box(4, 7, 8, 1, 11, 1, 'black'); v.box(4, 7, 8, 1, 12, 1, 'brown'); v.box(4, 7, 8, 1, 13, 1, 'black'); v.box(4, 7, 8, 1, 14, 1, 'brown');
    fig(v, 11, 1, 2, 'dpink', 'dblue', 'orange'); v.part('plate', 6, 5, 10, 'white', { w: 2, d: 2, h: 1, free: true }); v.part('round', 9, 6, 10, 'white', { w: 1, d: 1, h: 2, free: true });
    // Laterne, Mülleimer, Hinweisschild
    v.part('lamp', 14, 6, 1, 'black', { h: 12 });
    v.part('round', 2, 6, 1, 'dgreen', { w: 1, d: 1, h: 3 }); v.part('round', 2, 6, 4, 'dgreen', { w: 1, d: 1, h: 1 }); v.part('round', 2, 6, 5, 'black', { w: 1, d: 1, h: 1 });
    // Baum, Blumenbeet mit Rand, Büsche
    tree(v, 16, 9, 1, { trunk: 3, r: 2.2 });
    v.walls(5, 9, 6, 3, 1, 1, 'lgray'); for (let i = 6; i < 10; i++) v.part('flower', i, 10, 1, ['red', 'yellow', 'pink', 'white'][i % 4], { h: 1 });
    v.part('bush', 0, 9, 1, 'green', { w: 2, d: 2, h: 2 }); v.part('bush', 12, 10, 1, 'dgreen', { w: 1, d: 1, h: 2 });
    // Tauben auf dem Weg, Eichhörnchen
    for (const [x, z] of [[8, 2], [10, 1]]) { v.box(x, z, 1, 2, 2, 1, 'lgray'); v.set(x, 3, z, 'dgray'); }
    // Fahrradständer
    v.part('hbar', 15, 1, 2, 'silver', { w: 3, d: 1, h: 2 }); v.box(15, 1, 1, 1, 2, 3, 'silver'); v.box(17, 1, 1, 1, 2, 3, 'silver');
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => (y === 1 && z < 5) || c === 'brown' || (y === 1 && c === 'lgray'));
  } },
  { id: 'bonsai', n: 'Bonsai', o: 'Kyoto, Japan', f: 'Manche Bonsai-Bäume sind über 800 Jahre alt und werden über Generationen gepflegt.', b() {
    const v = V(), W = 14, D = 12;
    // Tatami-Matte, niedriger Holztisch
    ground(v, W, D, (i, j) => (i === 0 || j === 0 || i === W - 1 || j === D - 1 ? 'dgreen' : (j % 2 ? 'tan' : 'lyellow')));
    for (const [x, z] of [[2, 2], [10, 2], [2, 8], [10, 8]]) v.box(x, z, 2, 2, 1, 3, 'dbrown');
    v.box(1, 1, 12, 10, 4, 1, 'dbrown'); v.box(1, 1, 12, 10, 5, 1, 'brown');
    // Schale mit Füßchen, Erde, Moos, Kiesel
    for (const [x, z] of [[3, 3], [9, 3], [3, 7], [9, 7]]) v.box(x, z, 2, 2, 6, 1, 'dblue');
    v.box(3, 3, 8, 6, 7, 3, 'dblue'); v.box(2, 2, 10, 8, 10, 1, 'dblue'); v.box(4, 4, 6, 4, 10, 1, 'dbrown');
    for (const [x, z] of [[4, 4], [4, 7], [9, 4], [8, 7], [9, 6]]) v.set(x, 11, z, 'green'); v.set(5, 11, 7, 'lgray'); v.set(9, 11, 5, 'lgray');
    // knorriger Stamm aus versetzten Steinen, Äste, Blätterpolster
    const tr = [[6, 5], [6, 5], [7, 5], [7, 5], [6, 5], [5, 5]];
    tr.forEach(([x, z], k) => v.box(x, z, 2, 2, 11 + k * 3, 3, k % 2 ? 'brown' : 'dbrown'));
    v.box(7, 5, 4, 2, 20, 1, 'brown'); v.box(3, 5, 4, 2, 26, 1, 'brown'); v.box(5, 5, 2, 2, 29, 2, 'dbrown');
    v.part('leaf', 7.5, 3.5, 21, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 8, 4, 22, 'dgreen', { w: 4, d: 4, h: 1, free: true }); v.part('leaf', 8.5, 4.5, 23, 'lime', { w: 3, d: 3, h: 1, free: true });
    v.part('leaf', 0.5, 3.5, 27, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 1, 4, 28, 'dgreen', { w: 4, d: 4, h: 1, free: true }); v.part('leaf', 1.5, 4.5, 29, 'lime', { w: 3, d: 3, h: 1, free: true });
    v.part('leaf', 3, 3, 31, 'green', { w: 6, d: 6, h: 1, free: true }); v.part('leaf', 3.5, 3.5, 32, 'dgreen', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 4, 4, 33, 'green', { w: 4, d: 4, h: 1, free: true }); v.part('leaf', 4.5, 4.5, 34, 'lime', { w: 3, d: 3, h: 1, free: true });
    // Werkzeug und Gießkännchen auf dem Tisch
    v.box(11, 9, 1, 1, 6, 1, 'silver'); v.box(11, 8, 1, 1, 6, 1, 'red');
    v.part('round', 1, 1, 6, 'dred', { w: 1, d: 1, h: 2 }); v.part('plate', 1, 1, 8, 'dred', { w: 2, d: 1, h: 1, free: true });
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 5 || y === 10 || (y === 11 && c !== 'green'));
  } },
];

const weltraum = [
  { id: 'rakete', n: 'Rakete Polaris', o: 'Raumhafen', f: 'Eine Rakete braucht etwa 8 Minuten, um die Erdumlaufbahn zu erreichen – mit über 27.000 km/h.', b() {
    const v = V(), W = 18, D = 16;
    ground(v, W, D, (i, j) => (i === 0 || j === 0 || i === W - 1 || j === D - 1 ? ((i + j) % 2 ? 'yellow' : 'black') : ((i * 3 + j * 5) % 13 === 0 ? 'lgray' : 'dgray')));
    // Startplattform mit Flammenschacht
    v.box(3, 3, 9, 9, 1, 2, 'lgray'); v.box(5, 5, 5, 5, 1, 2, 'black'); v.walls(3, 3, 9, 9, 3, 1, 'yellow', (i, j) => ((i + j) % 2 ? 'yellow' : 'black'));
    v.part('round', 4.5, 4.5, 3, 'dgray', { w: 6, d: 6, h: 1, free: true });
    rocket(v, 7.5, 7.5, 4, 4, 10, ['white', 'white', 'red', 'white', 'white', 'black', 'white', 'white', 'red', 'white'], { fin: 'red', nose: 'red' });
    // Versorgungsturm mit Gitter, Zugangsarm und Leiter
    for (let k = 0; k < 4; k++) { for (const [x, z] of [[13, 6], [15, 6], [13, 9], [15, 9]]) v.box(x, z, 1, 1, 1 + k * 9, 8, 'red'); v.part('lattice', 14, 6, 1 + k * 9, 'red', { w: 1, d: 1, h: 8, free: true }); v.part('lattice', 15, 7, 1 + k * 9, 'red', { w: 2, d: 1, h: 8, r: 1, free: true }); v.part('plate', 13, 6, 9 + k * 9, 'dgray', { w: 3, d: 4, h: 1, free: true }); }
    v.part('plate', 10, 7, 28, 'lgray', { w: 4, d: 1, h: 1, free: true }); v.part('plate', 10, 8, 28, 'lgray', { w: 4, d: 1, h: 1, free: true });
    v.part('round', 14, 7, 37, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('bar', 14, 8, 37, 'silver', { h: 9, free: true });
    // Kontrollbunker mit Antenne, Treibstofftanks, Crew, Laternen
    v.box(1, 12, 5, 3, 1, 6, 'white'); v.box(1, 12, 5, 1, 4, 2, 'tblue'); v.box(1, 12, 5, 3, 7, 1, 'dgray'); v.part('dish', 2, 13, 8, 'white', { w: 2, d: 2, h: 2, free: true });
    for (const x of [13, 15]) { v.part('round', x, 12, 1, 'white', { w: 2, d: 2, h: 3 }); v.part('round', x, 12, 4, 'white', { w: 2, d: 2, h: 3 }); v.part('dome', x, 12, 7, 'white', { w: 2, d: 2, h: 2 }); }
    fig(v, 9, 1, 1, 'white', 'white', 'white'); fig(v, 12, 1, 1, 'orange', 'orange', 'brown');
    v.part('lamp', 1, 1, 1, 'dgray', { h: 12 }); v.part('lamp', 16, 1, 1, 'dgray', { h: 12 });
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 7 || (y === 0 && x > 0 && z > 0 && x < W - 1 && z < D - 1));
  } },
  { id: 'mondfaehre', n: 'Mondfähre', o: 'Meer der Ruhe, Mond', f: 'Am 20. Juli 1969 landete die erste bemannte Mondfähre – Neil Armstrong betrat als erster Mensch den Mond.', b() {
    const v = V(), W = 20, D = 18;
    ground(v, W, D, (i, j) => ((i * 5 + j * 3) % 9 === 0 ? 'dgray' : ((i + j * 2) % 7 === 0 ? 'white' : 'lgray')));
    for (const [x, z, r] of [[1.5, 16, 1.1], [18, 3, 1.4], [17.5, 15.5, 1.2]]) { v.cyl(x, z, r + 0.8, 1, 1, 'lgray', 0.8); v.cyl(x, z, r, 0, 1, 'dgray'); }
    const X = 5, Z = 4;
    // Landebeine schräg mit Tellerfüßen
    for (const [x, z, dx, dz] of [[X - 1, Z - 1, 1, 1], [X + 9, Z - 1, -1, 1], [X - 1, Z + 9, 1, -1], [X + 9, Z + 9, -1, -1]]) {
      v.part('round', x - 0.5, z - 0.5, 1, 'silver', { w: 2, d: 2, h: 1 });
      v.box(x, z, 1, 1, 2, 12, 'silver');
    }
    v.box(X + 3, Z + 3, 3, 3, 3, 5, 'dgray'); v.box(X + 2, Z + 2, 5, 5, 1, 2, 'dgray'); v.box(X + 3, Z + 3, 3, 3, 1, 2, 'black');
    // Abstiegsstufe: Goldfolie mit schwarzen Feldern, Leiter und Plattform vorne
    for (let k = 0; k < 6; k++) v.box(X, Z, 9, 9, 8 + k, 1, 'gold');
    for (const [x0, z0, w, d] of [[X + 1, Z, 2, 1], [X + 6, Z + 8, 2, 1], [X, Z + 6, 1, 2], [X + 8, Z + 1, 1, 2]]) v.box(x0, z0, w, d, 10, 2, 'black');
    v.box(X - 1, Z - 1, 11, 11, 14, 1, 'silver');
    v.box(X + 3, Z - 2, 3, 2, 14, 1, 'silver'); v.part('ladder', X + 4, Z - 2, 1, 'silver', { w: 1, d: 1, h: 12 });
    // Aufstiegsstufe: kantig, dreieckige Fenster, Luke, Antennen und Parabolantenne
    v.box(X + 1, Z + 1, 7, 7, 15, 9, 'lgray'); v.box(X + 2, Z + 2, 5, 5, 15, 9, 'dgray');
    v.box(X + 2, Z + 1, 2, 1, 19, 2, 'black'); v.box(X + 5, Z + 1, 2, 1, 19, 2, 'black'); v.box(X + 3, Z + 1, 3, 1, 16, 3, 'silver');
    v.box(X + 1, Z + 1, 7, 7, 24, 1, 'white'); v.box(X + 2, Z + 2, 5, 5, 25, 2, 'lgray'); v.box(X + 3, Z + 3, 3, 3, 27, 1, 'silver');
    v.box(X + 7, Z + 4, 1, 3, 25, 3, 'gold');
    v.part('dish', X + 5, Z + 5, 28, 'white', { w: 2, d: 2, h: 2, free: true }); v.part('bar', X + 3, Z + 3, 28, 'silver', { h: 6, free: true }); v.part('bar', X + 2, Z + 2, 25, 'silver', { h: 8, free: true });
    // Flagge, Astronaut, Fußspuren, Messgerät, Mondgestein
    v.part('flag', 15, 9, 1, 'blue', { w: 1, d: 1, h: 13 });
    fig(v, 14, 2, 1, 'white', 'white', 'white');
    for (const [x, z] of [[11, 1], [12, 2], [13, 0]]) v.set(x, 0, z, 'dgray');
    v.box(2, 6, 2, 2, 1, 1, 'silver'); v.part('round', 2, 6, 2, 'dgray', { w: 1, d: 1, h: 3 }); v.part('dish', 1.5, 5.5, 5, 'white', { w: 2, d: 2, h: 1, free: true });
    v.part('rock', 17, 12, 1, 'dgray', { w: 2, d: 2, h: 2 });
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 14 || y === 24 || y === 27 || y === 0 && c !== 'lgray');
  } },
  { id: 'rover', n: 'Mars-Rover', o: 'Jezero-Krater, Mars', f: 'Der Rover „Perseverance“ landete 2021 auf dem Mars und hatte sogar einen kleinen Hubschrauber dabei.', b() {
    const v = V(), W = 16, D = 18;
    // roter Marsboden mit Sand, Felsen und Kraterrand
    ground(v, W, D, (i, j) => ((i * 3 + j * 7) % 9 === 0 ? 'nougat' : (i * 5 + j * 3) % 13 === 0 ? 'orange' : ((i + j * 2) % 7 === 0 ? 'dbrown' : 'dred')));
    v.cyl(8.5, 15.8, 2.2, 1, 1, 'dred', 1, (i, k, j) => ((i + j) % 3 ? 'dred' : 'nougat')); v.cyl(8.5, 15.8, 1.2, 0, 1, 'dbrown');
    v.part('rock', 0, 15, 1, 'dbrown', { w: 2, d: 2, h: 2 }); v.part('rock', 14, 1, 1, 'dred', { w: 2, d: 3, h: 3 }); v.part('rock', 1, 0, 1, 'nougat', { w: 1, d: 1, h: 1 });
    const X0 = 3, Z0 = 2;
    // 6 Räder an Wippen-Fahrwerk (Rocker-Bogie): Räder stehen auf dem Boden, Achsen in den Schwingen
    for (const z of [Z0, Z0 + 5, Z0 + 10]) for (const x of [X0 - 1, X0 + 10]) v.part('wheel', x, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true });
    for (const x of [X0, X0 + 9]) {
      v.box(x, Z0, 1, 12, 3, 1, 'dgray');                       // Schwinge auf Achshöhe
      v.box(x, Z0 + 3, 1, 1, 4, 3, 'dgray'); v.box(x, Z0 + 8, 1, 1, 4, 3, 'dgray'); // Streben zum Körper
      v.box(x, Z0 + 3, 1, 6, 7, 1, 'lgray');                     // Wippenarm
    }
    // Rumpf: Fahrgestell, weißer Kasten mit goldener Folie, Deck
    v.box(X0, Z0 + 1, 10, 10, 8, 1, 'lgray');
    v.walls(X0 + 1, Z0 + 1, 8, 10, 9, 3, 'white', (i, j, k) => (k === 1 && (i === 0 || i === 7) ? 'gold' : (j === 0 && k > 0 && i > 1 && i < 6 ? 'black' : 'white')));
    v.box(X0 + 2, Z0 + 2, 6, 8, 9, 3, 'dgray');
    v.box(X0, Z0 + 1, 10, 10, 12, 1, 'white');
    // hinten: Energie-Generator (RTG) mit Kühlrippen, vorne: Mast mit Kamerakopf, Roboterarm mit Werkzeug
    v.part('round', X0 + 3, Z0 + 8, 13, 'dgray', { w: 4, d: 3, h: 1, free: true });
    v.part('round', X0 + 4, Z0 + 8, 14, 'black', { w: 2, d: 2, h: 3, free: true }); v.part('round', X0 + 4, Z0 + 8, 17, 'dgray', { w: 2, d: 2, h: 1, free: true });
    v.part('plate', X0 + 1, Z0 + 2, 13, 'gold', { w: 2, d: 3, h: 1, free: true }); v.part('dish', X0 + 7, Z0 + 5, 13, 'lgray', { w: 2, d: 2, h: 2, free: true });
    for (let k = 0; k < 4; k++) v.part('round', X0 + 7, Z0 + 1, 13 + k * 3, k === 3 ? 'white' : 'lgray', { w: 1, d: 1, h: 3, free: true });
    v.box(X0 + 6, Z0, 3, 2, 25, 3, 'white'); v.set(X0 + 6, 26, Z0, 'black'); v.set(X0 + 8, 26, Z0, 'tblue'); v.box(X0 + 6, Z0, 3, 2, 28, 1, 'lgray');
    v.part('plate', X0 + 1, Z0 - 2, 13, 'lgray', { w: 1, d: 4, h: 1, free: true }); v.part('round', X0 + 0.5, Z0 - 2.5, 14, 'dgray', { w: 2, d: 2, h: 3, free: true }); v.part('round', X0 + 1, Z0 - 2, 17, 'silver', { w: 1, d: 1, h: 1, free: true });
    // Mini-Hubschrauber „Ingenuity“ mit gekreuzten Rotoren
    v.part('round', 14, 8, 1, 'dgray', { w: 1, d: 1, h: 3 }); v.part('round', 14, 8, 4, 'lgray', { w: 1, d: 1, h: 2 }); v.part('plate', 13, 8, 6, 'black', { w: 3, d: 1, h: 1, free: true }); v.part('plate', 14, 7, 7, 'black', { w: 1, d: 3, h: 1, free: true });
    tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 12 || y === 8 || y === 7);
    return swapXZ(v);
  } },
  { id: 'satellit', n: 'Satellit', o: 'Erdumlaufbahn', f: 'Über 8.000 aktive Satelliten kreisen um die Erde – für Navi, Wetter, Fernsehen und Internet.', b() {
    const v = V(), W = 14, D = 14, cx = 6, cz = 6;
    // Weltall mit Sternen, die Erde wölbt sich in der Ecke
    ground(v, W, D, (i, j) => ((i * 7 + j * 11) % 17 === 0 ? 'yellow' : (i * 5 + j * 3) % 19 === 0 ? 'white' : 'black'));
    v.part('round', 10, 10, 1, 'blue', { w: 4, d: 4, h: 1 }); v.part('round', 10.5, 10.5, 2, 'green', { w: 3, d: 3, h: 1 }); v.part('dome', 10, 10, 3, 'blue', { w: 4, d: 4, h: 4 }); v.part('round', 1, 11, 1, 'lgray', { w: 2, d: 2, h: 1 }); v.part('dome', 1, 11, 2, 'lgray', { w: 2, d: 2, h: 2 });
    // Ständer aus Glas
    v.part('round', cx - 0.5, cz - 0.5, 1, 'dgray', { w: 2, d: 2, h: 1 });
    for (let k = 0; k < 6; k++) v.part('round', cx, cz, 2 + k * 3, 'tclear', { w: 1, d: 1, h: 3, free: true });
    const Y = 20;
    // Körper: Goldfolie mit Silberbändern, Triebwerksdüsen unten
    v.box(cx - 2, cz - 2, 5, 5, Y, 1, 'silver');
    v.box(cx - 2, cz - 2, 5, 5, Y + 1, 12, 'gold');
    for (const k of [3, 8]) v.walls(cx - 2, cz - 2, 5, 5, Y + 1 + k, 1, 'silver');
    v.set(cx, Y + 6, cz - 2, 'black'); v.set(cx - 1, Y + 6, cz - 2, 'tblue'); v.set(cx + 1, Y + 6, cz - 2, 'tred');
    v.box(cx - 2, cz - 2, 5, 5, Y + 13, 1, 'white');
    // Ausleger mit Solarflügeln (blaue Zellen, dunkle Felder, Silberrahmen)
    v.box(cx - 7, cz - 1, 15, 3, Y + 7, 1, 'silver');
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? cx - 15 : cx + 4;
      v.part('plate', x0, cz - 3, Y + 8, 'silver', { w: 12, d: 7, h: 1, free: true });
      for (let i = 0; i < 4; i++) v.part('tile', x0 + i * 3, cz - 3, Y + 9, i % 2 ? 'dblue' : 'blue', { w: 3, d: 7, h: 1, free: true });
    }
    // große Parabolantenne, kleine Antennen
    v.part('round', cx - 0.5, cz - 0.5, Y + 14, 'lgray', { w: 2, d: 2, h: 3, free: true });
    v.part('dish', cx - 2.5, cz - 2.5, Y + 17, 'white', { w: 6, d: 6, h: 4, free: true });
    v.part('bar', cx + 2, cz + 2, Y + 14, 'silver', { h: 8, free: true }); v.part('bar', cx - 2, cz + 2, Y + 14, 'silver', { h: 5, free: true });
    v.part('round', cx - 2, cz - 2, Y + 14, 'dgray', { w: 1, d: 1, h: 2, free: true });
    return tileTops(v, -20, -5, 30, 20, (x, y, z, c) => y > 1 && y < Y && c !== 'silver');
  } },
  { id: 'ufo', n: 'UFO Blinki', o: 'Irgendwo im All', f: 'UFO heißt „unbekanntes Flugobjekt“ – meist stellt sich heraus, dass es Wetterballons oder Satelliten waren.', b() {
    const v = V(), W = 18, D = 18, cx = 9, cz = 9;
    // Feld bei Nacht mit Kornkreis, grünem Lichtfleck unter dem UFO
    ground(v, W, D, (i, j) => { const r = Math.hypot(i + 0.5 - cx, j + 0.5 - cz); return r < 2.2 ? 'tgreen' : r < 3 ? 'lime' : (Math.abs(r - 5.5) < 0.5 || Math.abs(r - 7.5) < 0.4) ? 'lime' : ((i + j) % 2 ? 'green' : 'dgreen'); });
    // Traktorstrahl: leuchtende Glassäule
    v.part('round', cx - 1.5, cz - 1.5, 1, 'tgreen', { w: 3, d: 3, h: 1 });
    for (let k = 0; k < 5; k++) v.part('round', cx - 1, cz - 1, 2 + k * 3, 'tgreen', { w: 2, d: 2, h: 3, free: true });
    // Untertasse: Lagen von unten nach oben breiter, blinkender Lichterring, Glaskuppel mit Außerirdischem
    const Y = 17;
    v.cyl(cx, cz, 3, Y, 1, 'dgray'); v.cyl(cx, cz, 1.2, Y, 1, 'tgreen');
    v.cyl(cx, cz, 5, Y + 1, 1, 'lgray'); v.cyl(cx, cz, 6.6, Y + 2, 1, 'silver');
    v.cyl(cx, cz, 6.6, Y + 3, 1, 'silver', 0, (i, k, j, c, a) => (Math.hypot(i + 0.5 - cx, j + 0.5 - cz) > 5.6 ? (Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 ? 'tyellow' : 'tred') : c));
    v.cyl(cx, cz, 5.4, Y + 4, 1, 'lgray'); v.cyl(cx, cz, 4.2, Y + 5, 1, 'silver'); v.cyl(cx, cz, 3.2, Y + 6, 1, 'dgray');
    fig(v, cx - 1, cz - 0.5, Y + 7, 'lime', 'lime', null);
    v.part('dome', cx - 3, cz - 3, Y + 7, 'tgreen', { w: 6, d: 6, h: 10, free: true });
    v.part('bar', cx + 3, cz - 0.5, Y + 6, 'silver', { h: 4, free: true }); v.part('bar', cx - 4, cz - 0.5, Y + 6, 'silver', { h: 4, free: true });
    // Kuh, die gleich abgeholt wird, und ein staunender Bauer
    for (const [x, z] of [[4, 3], [6, 3], [4, 5], [6, 5]]) v.box(x, z, 1, 1, 1, 4, 'white');
    v.box(4, 3, 3, 3, 5, 4, 'white'); v.set(5, 7, 3, 'black'); v.set(4, 8, 4, 'black'); v.set(6, 6, 5, 'black'); v.box(5, 4, 1, 1, 9, 1, 'black');
    v.box(7, 3, 2, 3, 6, 3, 'white'); v.box(8, 3, 1, 3, 6, 1, 'pink'); v.set(7, 8, 3, 'black'); v.set(7, 8, 5, 'black'); v.set(7, 9, 3, 'white'); v.set(7, 9, 5, 'white');
    v.box(3, 4, 1, 1, 8, 1, 'white'); v.set(3, 7, 4, 'black');
    fig(v, 13, 2, 1, 'red', 'dblue', 'brown');
    v.part('bar', 15, 2, 1, 'brown', { h: 9, free: true });
    // Zaun und Heuballen
    fence(v, 0, 17, 18, 1, 'brown'); v.part('round', 15, 13, 1, 'yellow', { w: 2, d: 2, h: 3 }); v.part('round', 14, 15, 1, 'yellow', { w: 2, d: 2, h: 3 });
    return tileTops(v, -2, -2, 22, 22, (x, y, z, c) => y >= Y + 1);
  } },
  { id: 'astronaut', n: 'Astronaut Ole', o: 'Internationale Raumstation', f: 'Ein Raumanzug wiegt auf der Erde über 100 kg – im All spürt man davon fast nichts.', b() {
    const v = V(), W = 22, D = 18;
    // Mondboden mit Kratern, Steinen und Fußspuren
    ground(v, W, D, (i, j) => ((i * 5 + j * 3) % 9 === 0 ? 'dgray' : ((i + j * 2) % 7 === 0 ? 'white' : 'lgray')));
    for (const [x, z, r] of [[4, 13, 2.2], [18, 3, 1.6], [7.5, 16.5, 1]]) { v.cyl(x, z, r + 0.9, 1, 1, 'lgray', 0.9, (i, k, j) => ((i + j) % 3 ? 'lgray' : 'white')); v.cyl(x, z, r, 0, 1, 'dgray'); }
    for (const [x, z] of [[10, 2], [11, 4], [10, 6], [11, 8]]) v.set(x, 0, z, 'dgray');
    // Landefähre (Abstiegsstufe) mit Beinen, Leiter und Plattform
    const LX = 13, LZ = 9;
    for (const [x, z] of [[LX, LZ], [LX + 6, LZ], [LX, LZ + 6], [LX + 6, LZ + 6]]) { v.part('round', x - 0.5, z - 0.5, 1, 'silver', { w: 2, d: 2, h: 1 }); v.box(x, z, 1, 1, 2, 10, 'silver'); }
    v.box(LX + 2, LZ + 2, 3, 3, 1, 6, 'dgray');
    for (let k = 0; k < 6; k++) v.box(LX + 1, LZ + 1, 5, 5, 7 + k, 1, k % 3 === 1 ? 'yellow' : 'gold');
    v.box(LX, LZ, 7, 7, 13, 1, 'silver'); v.box(LX + 1, LZ + 1, 5, 5, 14, 3, 'lgray'); v.box(LX + 2, LZ + 1, 3, 1, 15, 2, 'black'); v.box(LX + 1, LZ + 1, 5, 5, 17, 1, 'white');
    v.part('ladder', LX + 3, LZ - 1, 1, 'silver', { w: 1, d: 1, h: 11 });
    v.part('dish', LX + 3, LZ + 3, 18, 'white', { w: 2, d: 2, h: 2, free: true });
    // Mondauto: vier Räder an Achsen, Sitze, Antenne, Kamera
    const RX = 2, RZ = 3;
    for (const z of [RZ, RZ + 5]) { v.part('wheel', RX - 1, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', RX + 4, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); }
    v.box(RX, RZ, 4, 7, 3, 1, 'dgray'); v.box(RX, RZ, 4, 7, 4, 1, 'lgray');
    v.box(RX, RZ + 2, 4, 1, 5, 2, 'black'); v.box(RX, RZ + 4, 4, 1, 5, 2, 'black'); v.box(RX, RZ + 3, 4, 1, 5, 1, 'blue');
    v.box(RX, RZ, 4, 1, 5, 1, 'gold'); v.part('round', RX + 3, RZ, 6, 'lgray', { w: 1, d: 1, h: 3, free: true }); v.part('dish', RX + 2.5, RZ - 0.5, 9, 'white', { w: 2, d: 2, h: 1, free: true });
    v.part('round', RX, RZ + 6, 5, 'lgray', { w: 1, d: 1, h: 3, free: true }); v.part('round', RX, RZ + 6, 8, 'black', { w: 1, d: 1, h: 1, free: true });
    // Astronauten mit Helm, Flagge, Messgerät
    fig(v, 7, 4, 1, 'white', 'white', 'white'); fig(v, 9, 11, 1, 'white', 'white', 'white');
    v.part('round', 7.5, 5, 1, 'lgray', { w: 1, d: 1, h: 3 });
    v.part('flag', 10, 13, 1, 'blue', { w: 1, d: 1, h: 15 });
    v.box(20, 10, 2, 2, 1, 2, 'silver'); v.part('round', 20, 10, 3, 'gold', { w: 1, d: 1, h: 3 }); v.part('bar', 21, 11, 3, 'silver', { h: 6, free: true });
    v.part('rock', 0, 11, 1, 'dgray', { w: 2, d: 2, h: 2 }); v.part('rock', 20, 7, 1, 'lgray', { w: 1, d: 1, h: 1 });
    // Erde am Himmel auf schwarzem Ständer
    v.part('round', 0, 15, 1, 'black', { w: 2, d: 2, h: 1 }); for (let k = 0; k < 6; k++) v.part('round', 0.5, 15.5, 2 + k * 3, 'black', { w: 1, d: 1, h: 3 });
    v.part('round', -1, 14, 20, 'blue', { w: 4, d: 4, h: 1, free: true }); v.part('round', -0.5, 14.5, 21, 'green', { w: 3, d: 3, h: 1, free: true }); v.part('dome', -1, 14, 22, 'blue', { w: 4, d: 4, h: 4, free: true });
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 17 || y === 13);
  } },
  { id: 'raumstation', n: 'Raumstation', o: 'Umlaufbahn, 400 km', f: 'Die ISS umrundet die Erde alle 90 Minuten – die Crew sieht 16 Sonnenaufgänge am Tag.', b() {
    const v = V(), W = 16, D = 16, cx = 8, cz = 8;
    ground(v, W, D, (i, j) => ((i * 7 + j * 11) % 17 === 0 ? 'yellow' : (i * 5 + j * 3) % 19 === 0 ? 'white' : 'black'));
    v.ell(1, 0.4, 15, 4.5, 2.8, 4.5, 'blue', (i, y, j) => { const n = Math.sin(i * 1.3) + Math.cos(j * 0.8 + y * 0.6); return n > 1.1 ? 'green' : n < -1.4 ? 'white' : 'blue'; });
    // Ständer
    v.part('round', cx - 1.5, cz - 1.5, 1, 'dgray', { w: 3, d: 3, h: 1 });
    for (let k = 0; k < 6; k++) v.part('round', cx - 1, cz - 1, 2 + k * 3, 'tclear', { w: 2, d: 2, h: 3, free: true });
    const Y = 20;
    v.box(cx - 1, cz - 4, 2, 8, Y, 1, 'dgray');
    // Module (weiße Zylinder mit Ringen), vorne angedockte Kapsel, Druckluftschleuse
    for (let j = cz - 6; j < cz + 7; j++) discZ(v, j, 1, (Y + 1) * 0.4 + 1.75, cx, 1.7, 'white', (r) => (r > 0.7 && (j - cz) % 4 === 0 ? 'lgray' : 'white'));
    for (let j = cz - 9; j < cz - 6; j++) discZ(v, j, 1, (Y + 1) * 0.4 + 1.75, cx, 1.1 - (cz - 7 - j) * 0.15, j === cz - 9 ? 'black' : 'white');
    let T = Y; while (v.get(cx, T + 1, cz)) T++; T -= 3; // T + 4 = über dem Modul
    // Gitterträger quer, darauf Sonnensegel-Paare (gold/blau) und Radiatoren
    v.part('brick', cx - 16, cz - 1, T + 4, 'lgray', { w: 16, d: 2, h: 3, free: true }); v.part('brick', cx, cz - 1, T + 4, 'lgray', { w: 16, d: 2, h: 3, free: true });
    for (const x of [cx - 15, cx - 11, cx + 9, cx + 13]) {
      v.part('plate', x, cz - 10, T + 7, 'dblue', { w: 3, d: 21, h: 1, free: true });
      v.part('tile', x + 1, cz - 10, T + 8, 'gold', { w: 1, d: 21, h: 1, free: true });
      for (const z of [cz - 10, cz + 10]) { v.part('tile', x, z, T + 8, 'lgray', { w: 1, d: 1, h: 1, free: true }); v.part('tile', x + 2, z, T + 8, 'lgray', { w: 1, d: 1, h: 1, free: true }); }
    }
    for (const x of [cx - 6, cx + 4]) v.part('plate', x, cz - 4, T + 7, 'white', { w: 2, d: 9, h: 1, free: true });
    // Roboterarm
    v.part('round', cx - 1, cz + 3, T + 4, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('plate', cx - 1, cz + 3, T + 7, 'white', { w: 1, d: 4, h: 1, free: true }); v.part('round', cx - 1, cz + 6, T + 8, 'dgray', { w: 1, d: 1, h: 2, free: true });
    v.part('dish', cx - 1, cz - 5, T + 4, 'white', { w: 2, d: 2, h: 2, free: true });
    return tileTops(v, -20, -12, 36, 28, (x, y, z, c) => y > 1);
  } },
  { id: 'startrampe', n: 'Startrampe', o: 'Meisterwerk', f: 'Startrampen werden beim Start mit riesigen Mengen Wasser geflutet – das dämpft Hitze und Lärm.', b() {
    const v = V(); base(v, 26, 26, 'lgray'); for (let i = 0; i < 26; i += 2) { v.set(i, 0, 0, 'yellow'); v.set(0, 0, i, 'yellow'); }
    v.box(7, 7, 12, 12, 0, 3, 'dgray'); v.box(10, 10, 6, 6, 0, 3, 'black'); v.box(7, 7, 12, 12, 3, 1, 'dgray'); v.box(10, 10, 6, 6, 3, 1, null);
    v.box(9, 12, 8, 2, 3, 1, 'dgray');
    // Hauptrakete + zwei Booster
    rocket(v, 13, 13, 4, 6, 18, ['white', 'white', 'white', 'black', 'white', 'white', 'white', 'white', 'black', 'white', 'white', 'white', 'white', 'white', 'black', 'white', 'white', 'white'], { fin: 'black', nose: 'white', fins: 'z' });
    for (const bx of [9, 17]) { rocket(v, bx, 13, 4, 2, 11, ['white', 'white', 'white', 'white', 'white', 'white', 'white', 'white', 'white', 'white', 'black'], { win: false, fins: false, ring: false, nose: 'white' }); }
    // Startturm aus Gitterteilen mit Arm
    // Startturm: Sockel, je Stockwerk 4 Gitterwände + Bodenplatte; Arme sind verlängerte Bodenplatten
    v.box(20, 11, 3, 5, 1, 3, 'red');
    for (let k = 0; k < 7; k++) { for (const [x, z] of [[20, 11], [22, 11], [20, 15], [22, 15]]) v.box(x, z, 1, 1, 4 + k * 9, 8, 'red'); v.part('lattice', 21, 11, 4 + k * 9, 'red', { w: 1, d: 1, h: 8, free: true }); v.part('lattice', 21, 15, 4 + k * 9, 'red', { w: 1, d: 1, h: 8, free: true }); if (k !== 5 && k !== 6) v.part('lattice', 20, 12, 4 + k * 9, 'red', { w: 3, d: 1, h: 8, r: 1, free: true }); v.part('lattice', 22, 12, 4 + k * 9, 'red', { w: 3, d: 1, h: 8, r: 1, free: true }); v.part('plate', 20, 11, 12 + k * 9, 'dgray', { w: 3, d: 5, h: 1, free: true }); }
    v.part('plate', 16, 13, 49, 'red', { w: 6, d: 1, h: 1, free: true }); v.part('plate', 16, 13, 58, 'red', { w: 6, d: 1, h: 1, free: true });
    v.box(20, 11, 3, 5, 67, 1, 'dgray'); v.part('bar', 21, 13, 68, 'silver', { h: 9, free: true });
    for (const [x, z] of [[2, 2], [23, 23], [2, 23], [23, 2]]) v.part('lamp', x, z, 1, 'dgray', { h: 12 });
    house(v, 1, 18, 5, 5, 1, { wall: 'white', roofC: 'dgray', roof: 'flat', frame: 'dgray', doorC: 'dgray' }); v.part('dish', 2, 19, 11, 'white', { w: 3, d: 3, h: 3, free: true });
    fig(v, 6, 3, 1, 'white', 'white', 'white');
    return v;
  } },
];

const welt = [
  { id: 'eiffel', n: 'Eiffelturm', o: 'Paris, Frankreich', f: 'Im Sommer ist der Eiffelturm bis zu 15 cm höher als im Winter – das Eisen dehnt sich bei Hitze aus.', b() {
    const v = V(); base(v, 22, 22, 'lime'); for (let i = 0; i < 22; i++) { v.set(i, 0, 10, 'tan'); v.set(i, 0, 11, 'tan'); v.set(10, 0, i, 'tan'); v.set(11, 0, i, 'tan'); }
    const col = 'nougat';
    // vier Pfeiler, die nach oben zusammenlaufen (versetzt, mit Platten verbunden)
    const ins = (lv) => (lv < 6 ? 2 + Math.floor(lv * 0.7) : lv < 14 ? 6 + Math.floor((lv - 6) * 0.38) : 9);
    let y = 1, prev = ins(0);
    for (let lv = 0; lv < 28; lv++) {
      const a = ins(lv);
      if (a !== prev) { for (const [sx, sz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = sx ? 20 - a : prev, z = sz ? 20 - a : prev; v.box(sx ? 20 - a : prev, sz ? 20 - a : prev, a - prev + 2, a - prev + 2, y, 1, col); } y += 1; prev = a; }
      const w2 = lv < 14 ? 2 : 1;
      if (lv < 14) for (const x of [a, 20 - a]) for (const z of [a, 20 - a]) v.box(x, z, 2, 2, y, 3, col);
      else if (lv < 21) { for (const [x, z] of [[9, 9], [12, 9], [9, 12], [12, 12]]) v.box(x, z, 1, 1, y, 3, col); if (lv % 2 === 0) v.walls(9, 9, 4, 4, y + 2, 1, col); } else if (lv === 21) v.box(9, 9, 4, 4, y, 3, col); else v.box(10, 10, 2, 2, y, 3, col);
      y += 3;
      // erste Plattform: zwei Plattenlagen, damit die Platten über die Pfeiler greifen
      if (lv === 5) { v.box(3, 3, 16, 16, y, 2, 'dtan'); v.box(8, 8, 6, 6, y, 2, null); fence(v, 3, 3, 16, y + 2, 'dtan'); fence(v, 3, 18, 16, y + 2, 'dtan'); y += 2; }
      if (lv === 13) { v.box(7, 7, 8, 8, y, 1, 'dtan'); v.box(10, 10, 2, 2, y, 1, null); y += 1; }
    }
    // Bögen zwischen den Füßen
    v.part('arch', 6, 2, 1, col, { w: 10, d: 1, h: 9, free: true }); v.part('arch', 6, 19, 1, col, { w: 10, d: 1, h: 9, free: true });
    v.part('arch', 2, 6, 1, col, { w: 10, d: 1, h: 9, r: 1, free: true }); v.part('arch', 19, 6, 1, col, { w: 10, d: 1, h: 9, r: 1, free: true });
    v.box(10, 10, 2, 2, y, 3, 'dtan'); v.part('round', 10.5, 10.5, y + 3, col, { w: 1, d: 1, h: 3, free: true }); v.part('bar', 10.5, 10.5, y + 6, 'silver', { h: 8, free: true });
    // Gitter-Optik: abwechselnd helle und dunkle Lagen
    for (const [k, c] of v.cells) { const y = Math.floor(k / 2048) % 2048 - 1024; if (c === col && y > 1 && y % 3 === 1) v.cells.set(k, 'dtan'); }
    // Marsfeld: Bäume, Wasserbecken, Spaziergänger, Laternen
    for (const [x, z] of [[0, 0], [20, 0], [0, 20], [20, 20]]) tree(v, x, z, 1, { trunk: 2, r: 1.4 });
    v.box(7, 0, 8, 2, 1, 1, 'lgray'); v.box(8, 0, 6, 1, 1, 1, 'azure');
    fig(v, 4, 4, 1, 'red', 'dblue', 'black'); fig(v, 16, 3, 1, 'yellow', 'black', 'brown'); fig(v, 14, 17, 1, 'blue', 'dgray', 'orange');
    for (const [x, z] of [[3, 9], [18, 12]]) v.part('lamp', x, z, 1, 'black', { h: 12 });
    return tileTops(v, 0, 0, 22, 22, (x, y, z, c) => y <= 1 && (c === 'tan' || c === 'azure' || c === 'lgray'));
  } },
  { id: 'bigben', n: 'Big Ben', o: 'London, England', f: 'Big Ben ist eigentlich der Name der 13,7 Tonnen schweren Glocke – der Turm heißt Elizabeth Tower.', b() {
    const v = V(); ground(v, 18, 14, (i, j) => (j < 3 ? ((i + j) % 2 ? 'lgray' : 'white') : j > 11 ? 'azure' : ((i * 3 + j) % 7 === 0 ? 'lime' : 'green')), -3, 0);
    v.walls(3, 3, 6, 6, 1, 48, 'tan', (i, j, k) => ((i === 0 || i === 5) && (j === 0 || j === 5) ? 'dtan' : (k % 6 >= 2 && k % 6 <= 4 && (i === 2 || i === 3 || j === 2 || j === 3) ? 'dblue' : 'tan')));
    v.box(2, 2, 8, 8, 49, 12, 'dtan');
    for (const [axis, pos] of [['z', 1], ['z', 10], ['x', 1], ['x', 10]]) {
      if (axis === 'z') discZ(v, pos, 1, (55) * 0.4, 6, 2.3, 'white', (r) => (r > 0.85 ? 'gold' : (r < 0.2 ? 'black' : 'white')));
      else discX(v, pos, 1, 55 * 0.4, 6, 2.3, 'white', (r) => (r > 0.85 ? 'gold' : (r < 0.2 ? 'black' : 'white')));
    }
    v.box(2, 2, 8, 8, 61, 1, 'gold'); v.walls(3, 3, 6, 6, 62, 9, 'tan', (i, j, k) => ((i + j) % 2 ? 'dtan' : 'tan'));
    v.box(3, 3, 6, 6, 71, 1, 'dgreen');
    for (let lv = 0; lv < 5; lv++) v.box(3 + lv * 0.5 | 0, 3 + lv * 0.5 | 0, 6 - (lv * 1 | 0), 6 - (lv * 1 | 0), 72 + lv * 3, 3, 'dgreen');
    v.part('bar', 5.5, 5.5, 87, 'gold', { h: 6, free: true });
    // Fialen an den Ecken über den Uhren und am Glockenstuhl
    for (const [x, z] of [[2, 2], [9, 2], [2, 9], [9, 9]]) { v.part('round', x, z, 62, 'tan', { w: 1, d: 1, h: 3 }); v.part('cone', x, z, 65, 'gold', { w: 1, d: 1, h: 3 }); }
    for (const [x, z] of [[3, 3], [8, 3], [3, 8], [8, 8]]) v.part('cone', x, z, 72, 'dgreen', { w: 1, d: 1, h: 3 });
    v.hollow();
    // rote Telefonzelle, Laterne, Besucher, Themse-Ufer
    v.box(-2, 0, 2, 2, 1, 9, 'red'); v.box(-2, 0, 2, 1, 3, 5, 'tclear'); v.box(-2, 0, 2, 2, 10, 1, 'red'); v.part('dome', -2, 0, 11, 'red', { w: 2, d: 2, h: 1 });
    v.part('lamp', 12, 1, 1, 'black', { h: 12 }); fig(v, 10, 0, 1, 'blue', 'dgray', 'brown'); fig(v, 0, 1, 1, 'black', 'black', 'black'); v.part('cone', 0.5, 1, 10, 'black', { w: 1, d: 1, h: 3, free: true });
    v.box(-3, 11, 18, 1, 1, 2, 'lgray');
    return tileTops(v, -3, 0, 15, 14, (x, y, z, c) => y === 0 && (z < 3 || z > 11) || y === 3 && c === 'lgray');
  } },
  { id: 'brandenburg', n: 'Brandenburger Tor', o: 'Berlin, Deutschland', f: 'Auf dem Tor steht die Quadriga: ein Wagen mit vier Pferden und der Siegesgöttin Victoria.', b() {
    const v = V(), W = 28, D = 16;
    // Pariser Platz: Pflaster, Grünstreifen hinten
    ground(v, W, D, (i, j) => (j > 13 ? 'green' : (i + j) % 2 ? 'lgray' : 'white'));
    // Sockel, sechs Säulenpaare (Durchfahrten, mittlere breiter)
    v.box(1, 3, 26, 9, 1, 2, 'tan');
    const cols = [2, 6, 10, 15, 19, 23];
    for (const x of cols) for (const z of [4, 9]) { v.part('round', x, z, 3, 'tan', { w: 2, d: 2, h: 1 }); for (let k = 0; k < 8; k++) v.part('round', x, z, 4 + k * 3, 'white', { w: 2, d: 2, h: 3 }); v.box(x, z, 2, 2, 28, 1, 'tan'); }
    // Gebälk mit Triglyphen-Fries, Attika mit Stufen
    v.box(1, 3, 26, 9, 29, 2, 'tan'); v.box(1, 3, 26, 1, 31, 2, 'white'); for (let x = 1; x < 27; x += 2) v.set(x, 32, 3, 'dtan'); v.box(1, 3, 26, 9, 31, 2, 'tan'); for (let x = 1; x < 27; x += 2) v.set(x, 32, 3, 'dtan');
    v.box(1, 3, 26, 9, 33, 1, 'white');
    v.box(3, 4, 22, 7, 34, 3, 'tan'); v.box(3, 4, 22, 1, 35, 1, 'dtan'); v.box(6, 5, 16, 5, 37, 2, 'tan'); v.box(9, 5, 10, 5, 39, 1, 'dtan');
    // Quadriga: vier Pferde, Wagen und Siegesgöttin (Grünspan)
    for (const x of [9, 11, 15, 17]) { v.box(x, 6, 1, 1, 40, 3, 'teal'); v.box(x, 8, 1, 1, 40, 3, 'teal'); v.box(x, 5, 1, 4, 43, 3, 'teal'); v.box(x, 4, 1, 2, 46, 3, 'teal'); v.set(x, 49, 4, 'teal'); }
    v.box(12, 7, 3, 2, 40, 6, 'teal'); v.box(12, 8, 3, 1, 46, 2, 'teal');
    fig(v, 12.5, 7, 46, 'teal', 'teal', 'teal'); v.part('bar', 14, 7, 46, 'teal', { h: 12, free: true });
    // Wachhäuschen links und rechts, Fahnen, Besucher
    for (const x of [0, 24]) { v.box(x, 12, 4, 2, 1, 9, 'tan'); v.box(x, 12, 4, 2, 10, 1, 'white'); v.part('window', x + 1, 12, 3, 'white', { w: 2, d: 1, h: 5 }); }
    v.part('flag', 1, 0, 1, 'yellow', { w: 1, d: 1, h: 15 }); v.part('flag', 26, 0, 1, 'red', { w: 1, d: 1, h: 15 });
    fig(v, 8, 0, 1, 'orange', 'dblue', 'brown'); fig(v, 18, 1, 1, 'lime', 'black', 'black'); fig(v, 13, 0, 1, 'dpink', 'blue', 'yellow');
    for (const x of [5, 22]) v.part('lamp', x, 1, 1, 'black', { h: 12 });
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 0 && z <= 13 || y === 33 || y === 39);
  } },
  { id: 'holstentor', n: 'Holstentor', o: 'Lübeck, Deutschland', f: 'Das Holstentor von 1478 neigt sich leicht – der weiche Untergrund gab unter dem schweren Backstein nach.', b() {
    const v = V(); base(v, 24, 14, 'green'); v.box(0, 0, 24, 4, 0, 1, 'lgray');
    for (const x of [5, 18]) { v.cyl(x, 8, 4.4, 1, 39, 'dred', 0, (i, k, j, c, a) => (k % 9 === 4 && Math.abs(a + Math.PI / 2) < 0.9 && k > 4 ? 'white' : ((i + k) % 7 === 0 ? 'red' : c))); for (let lv = 0; lv < 7; lv++) v.cyl(x, 8, 4.4 - lv * 0.62, 40 + lv * 3, 3, 'teal'); v.part('cone', x - 1, 7, 58, 'teal', { w: 2, d: 2, h: 3, free: true }); v.part('bar', x - 0.5, 7.5, 61, 'gold', { h: 6, free: true }); }
    v.box(8, 4, 8, 8, 1, 42, 'dred'); for (let k = 9; k < 42; k += 9) for (let i = 8; i < 16; i += 2) v.set(i, k, 4, 'white');
    v.part('arch', 9, 4, 1, 'dred', { w: 6, d: 8, h: 12 });
    v.box(8, 4, 8, 1, 30, 3, 'black'); for (let i = 8; i < 16; i++) v.set(i, 31, 4, (i % 2) ? 'gold' : 'black');
    v.gable(8, 4, 8, 8, 43, 'teal', 'z', 'dred', 'teal');
    v.hollow();
    // Vorplatz: Besucher, Laternen, Linden, Blumenbeet
    fig(v, 2, 0, 1, 'blue', 'dblue', 'brown'); fig(v, 20, 1, 1, 'yellow', 'black', 'black'); fig(v, 11, 0, 1, 'green', 'dgray', 'orange');
    v.part('lamp', 0, 3, 1, 'black', { h: 12 }); v.part('lamp', 23, 3, 1, 'black', { h: 12 });
    tree(v, 0, 12, 1, { trunk: 3, r: 1.6 }); tree(v, 22, 12, 1, { trunk: 3, r: 1.6 });
    return v;
  } },
  { id: 'pisa', n: 'Schiefer Turm', o: 'Pisa, Italien', f: 'Der Turm neigt sich um knapp 4 Grad. Ingenieure haben ihn 2001 stabilisiert, damit er nicht umfällt.', b() {
    const v = V(); base(v, 18, 18, 'lime'); for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) if (Math.hypot(i - 9, j - 9) > 7.5) v.set(i, 0, j, 'lgray');
    v.part('round', 3, 3, 1, 'white', { w: 12, d: 12, h: 1, free: true });
    // 7 Arkaden-Geschosse: Kern aus Rundsteinen, Säulenring, Gesims – jedes Geschoss etwas mehr geneigt
    let y = 2;
    for (let t = 0; t < 7; t++) {
      const off = t * 0.32, cx = 9 + off, cz = 9, D = t === 0 ? 8 : 7;
      v.part('round', cx - D / 2 + 0.5, cz - D / 2 + 0.5, y, 'white', { w: D - 1, d: D - 1, h: 3, free: true });
      v.part('round', cx - D / 2 + 0.5, cz - D / 2 + 0.5, y + 3, 'white', { w: D - 1, d: D - 1, h: 3, free: true });
      const n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.part('bar', cx - 0.5 + Math.cos(a) * (D / 2), cz - 0.5 + Math.sin(a) * (D / 2), y, 'white', { h: 6, free: true }); }
      v.part('round', cx - (D + 1) / 2, cz - (D + 1) / 2, y + 6, 'tan', { w: D + 1, d: D + 1, h: 1, free: true });
      y += 7;
    }
    // Glockenstube
    const cx = 9 + 7 * 0.32;
    v.part('round', cx - 2.5, 6.5, y, 'white', { w: 5, d: 5, h: 3, free: true }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; v.part('bar', cx - 0.5 + Math.cos(a) * 2.6, 8.5 + Math.sin(a) * 2.6, y, 'white', { h: 3, free: true }); }
    v.part('round', cx - 3, 6, y + 3, 'tan', { w: 6, d: 6, h: 1, free: true }); v.part('dome', cx - 1, 8, y + 4, 'white', { w: 2, d: 2, h: 1, free: true });
    fig(v, 1, 2, 1, 'orange', 'dblue', 'black'); tree(v, 16, 1, 1, { trunk: 2, r: 1.4 });
    // Touristen „stützen“ den Turm, Zypressen, Laternen, Souvenirstand
    fig(v, 4, 1, 1, 'dpink', 'blue', 'brown'); fig(v, 13, 15, 1, 'lime', 'dgray', 'yellow');
    for (const [x, z] of [[0, 16], [17, 10], [16, 16]]) { v.part('round', x, z, 1, 'brown', { w: 1, d: 1, h: 2 }); for (let k = 0; k < 3; k++) v.part('round', x, z, 3 + k * 3, 'dgreen', { w: 1, d: 1, h: 3 }); v.part('cone', x, z, 12, 'dgreen', { w: 1, d: 1, h: 3 }); }
    v.part('lamp', 0, 8, 1, 'black', { h: 12 }); v.part('lamp', 17, 6, 1, 'black', { h: 12 });
    v.box(13, 0, 3, 2, 1, 3, 'white'); v.box(13, 0, 3, 2, 4, 1, 'red'); v.part('round', 14, 0, 5, 'white', { w: 1, d: 1, h: 2 });
    return v;
  } },
  { id: 'kolosseum', n: 'Kolosseum', o: 'Rom, Italien', f: 'Ins Kolosseum passten rund 50.000 Zuschauer. Es konnte sogar für Schiffskämpfe geflutet werden.', b() {
    const v = V(); base(v, 28, 22, 'tan');
    const ring = (rx, rz, y, h, fn) => { for (let i = 0; i < 28; i++) for (let j = 0; j < 22; j++) { const dx = (i + 0.5 - 14) / rx, dz = (j + 0.5 - 11) / rz, d2 = dx * dx + dz * dz; if (d2 <= 1 && d2 >= Math.pow(1 - 2.2 / Math.min(rx, rz), 2)) for (let k = 0; k < h; k++) { const ang = Math.atan2(dz, dx); const cut = (ang > 2.0 || ang < -2.6) && k > 14 - (Math.sin(ang * 3) * 6 + 6); if (fn && !cut) { const cc = fn(i, j, k, ang); if (cc) v.set(i, y + k, j, cc); } } } };
    ring(13.5, 10.5, 1, 40, (i, j, k, a) => {
      const f = ((a + Math.PI) / (Math.PI / 16)) % 1, fk = k % 10, top = k >= 30;
      if (fk === 9) return 'dtan';
      if (fk === 0 || fk === 1) return (f < 0.18 || f > 0.82) ? 'white' : 'tan';
      if (!top && ((fk >= 2 && fk <= 6 && f > 0.2 && f < 0.8) || (fk === 7 && f > 0.33 && f < 0.67))) return null;
      if (top && fk >= 4 && fk <= 5 && f > 0.4 && f < 0.6) return null;
      return (fk < 7 && (f < 0.18 || f > 0.82)) ? 'white' : 'tan';
    });
    for (let y = 2; y < 42; y++) for (let i = 0; i < 28; i++) for (let j = 0; j < 22; j++) { if (!v.get(i, y, j) || v.get(i, y - 1, j)) continue; if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => v.get(i + p, y, j + q) && v.get(i + p, y - 1, j + q))) v.set(i, y, j, null); }
    for (let i = 6; i < 22; i++) for (let j = 5; j < 17; j++) { const dx = (i + 0.5 - 14) / 8, dz = (j + 0.5 - 11) / 6; if (dx * dx + dz * dz < 1) { v.set(i, 1, j, 'nougat'); } }
    // Touristen, Zypressen, Pinien, Laternen
    for (const [x, z] of [[0, 0], [27, 0], [0, 21], [27, 21]]) { v.part('round', x, z, 1, 'brown', { w: 1, d: 1, h: 2 }); for (let k = 0; k < 3; k++) v.part('round', x, z, 3 + k * 3, 'dgreen', { w: 1, d: 1, h: 3 }); v.part('cone', x, z, 12, 'dgreen', { w: 1, d: 1, h: 3 }); }
    fig(v, 6, 0, 1, 'red', 'dblue', 'black'); fig(v, 20, 0, 1, 'yellow', 'dgray', 'brown'); fig(v, 13, 0, 1, 'white', 'red', 'orange');
    v.part('lamp', 3, 1, 1, 'black', { h: 12 }); v.part('lamp', 24, 1, 1, 'black', { h: 12 });
    return v;
  } },
  { id: 'michel', n: 'Michel', o: 'Hamburg, Deutschland', f: 'Der Turm der Hauptkirche St. Michaelis ist 132 m hoch. Vom Turm bläst jeden Tag ein Türmer einen Choral.', b() {
    const v = V(); ground(v, 16, 26, (i, j) => (i < 2 || i > 13 || j < 2 ? ((i + j) % 2 ? 'lgray' : 'white') : ((i * 3 + j) % 7 === 0 ? 'lime' : 'green')), -1, 0);
    v.walls(3, 3, 8, 8, 1, 42, 'dred', (i, j, k) => (k % 12 >= 4 && k % 12 <= 9 && (i === 3 || i === 4 || j === 3 || j === 4) ? 'tclear' : 'dred'));
    v.box(2, 2, 10, 10, 43, 1, 'white');
    v.walls(4, 4, 6, 6, 44, 9, 'teal'); discZ(v, 3, 1, 50 * 0.4, 7, 1.6, 'gold', (r) => (r > 0.7 ? 'gold' : 'black'));
    v.cyl(7, 7, 3, 53, 9, 'teal', 1, (i, k, j, c, a) => (k > 2 && k < 7 && Math.floor((a + Math.PI) / (Math.PI / 4)) % 2 ? null : c));
    v.cyl(7, 7, 2, 53, 9, 'gold');
    v.cyl(7, 7, 2.6, 62, 6, 'teal', 1); for (let lv = 0; lv < 6; lv++) v.cyl(7, 7, 2.4 - lv * 0.38, 68 + lv * 3, 3, 'teal');
    v.part('cone', 6, 6, 83, 'teal', { w: 2, d: 2, h: 3, free: true }); v.part('bar', 6.5, 6.5, 86, 'gold', { h: 6, free: true });
    v.hollow();
    // Kirchenschiff hinter dem Turm: Backstein, hohe Bogenfenster, Kupferdach
    v.walls(2, 11, 10, 13, 1, 21, 'dred', (i, j, k) => ((i === 0 || i === 9) && j % 3 === 1 && k > 4 && k < 18 ? 'tclear' : (k === 20 ? 'white' : 'dred')));
    v.box(2, 11, 10, 13, 22, 1, 'white');
    v.sub('Kirchendach', () => v.gable(2, 11, 10, 13, 23, 'teal', 'z', 'dred', 'teal'));
    // Bäume, Besucher, Laternen
    tree(v, -1, 20, 1, { trunk: 2, r: 1.6 }); tree(v, 13, 22, 1, { trunk: 2, r: 1.6 });
    fig(v, 5, 0, 1, 'blue', 'dblue', 'brown'); fig(v, 9, 1, 1, 'yellow', 'black', 'black');
    v.part('lamp', 0, 1, 1, 'black', { h: 12 }); v.part('lamp', 13, 1, 1, 'black', { h: 12 });
    return tileTops(v, -1, 0, 15, 26, (x, y, z, c) => y === 0 && c !== 'green' && c !== 'lime');
  } },
  { id: 'towerbridge', n: 'Tower Bridge', o: 'London, England', f: 'Die Klappen der Tower Bridge öffnen sich rund 800 Mal im Jahr, damit große Schiffe durchfahren können.', b() {
    const v = V(); ground(v, 40, 12, (i, j) => ((i * 3 + j * 5) % 11 === 0 ? 'sky' : 'azure'));
    for (const tx of [9, 25]) {
      v.box(tx, 2, 6, 8, 0, 6, 'lgray');
      v.walls(tx, 2, 6, 8, 6, 45, 'tan', (i, j, k) => (k % 9 >= 3 && k % 9 <= 6 && (i === 2 || i === 3) ? 'dblue' : ((i === 0 || i === 5) && (j === 0 || j === 7) ? 'lgray' : 'tan')));
      v.box(tx, 2, 6, 8, 51, 1, 'lgray');
      for (const [x, z] of [[tx, 2], [tx + 5, 2], [tx, 9], [tx + 5, 9]]) { v.box(x, z, 1, 1, 52, 3, 'tan'); v.part('cone', x, z, 55, 'dblue', { w: 1, d: 1, h: 3 }); }
      v.hip(tx + 1, 3, 4, 6, 52, 'dblue');
    }
    // Fahrbahn und obere Fußwege greifen in die Turmwände
    v.box(14, 3, 12, 6, 15, 1, 'dgray'); v.box(15, 3, 10, 1, 16, 2, 'blue'); v.box(15, 8, 10, 1, 16, 2, 'blue');
    v.box(14, 4, 12, 1, 42, 4, 'sblue'); v.box(14, 7, 12, 1, 42, 4, 'sblue');
    for (const [x0, x1] of [[0, 9], [31, 40]]) { v.box(x0 ? x0 - 1 : 0, 3, x1 - x0 + 1, 6, 12, 1, 'dgray'); v.box(x0 ? x0 - 1 : 0, 3, x1 - x0 + 1, 1, 13, 1, 'lgray'); v.box(x0 ? x0 - 1 : 0, 8, x1 - x0 + 1, 1, 13, 1, 'lgray'); }
    // Kettenbögen der Seitenfelder (blau), von den Ufermauern zu den Türmen ansteigend, mit Hängern
    for (const s2 of [-1, 1]) for (let d = 0; d < 7; d++) { const x = s2 < 0 ? 2 + d : 37 - d, y0 = 12 + Math.round(d * 1.6); for (const z of [3, 8]) for (let y = y0; y < y0 + 3; y++) v.set(x, y, z, 'blue'); }
    for (const s2 of [-1, 1]) for (const d of [4, 6]) for (const z of [3, 8]) { const x = s2 < 0 ? 2 + d : 37 - d; v.part('bar', x, z, 14, 'blue', { h: Math.round(d * 1.6) - 3, free: true }); }
    // Schlepper auf der Themse
    v.part('hull', 17, 9, 1, 'red', { w: 3, d: 2, h: 3, r: 1 }); v.box(18, 10, 2, 1, 4, 3, 'white'); v.part('round', 19, 10, 7, 'black', { w: 1, d: 1, h: 3, free: true });
    v.box(0, 2, 3, 8, 0, 12, 'lgray'); v.box(37, 2, 3, 8, 0, 12, 'lgray');
    v.hollow();
    return tileTops(v, 0, 0, 40, 12, (x, y, z, c) => y === 0);
  } },
];

const winter = [
  { id: 'schneemann', n: 'Schneemann Frosti', o: 'Winterwald', f: 'Der größte Schneemann der Welt war über 37 m hoch – gebaut 2008 in Maine, USA.', b() {
    const v = V(); ground(v, 18, 15, (i, j) => ((i * 3 + j * 7) % 11 === 0 ? 'sky' : 'white'), -3, -1);
    v.ell(6, 3, 6, 3.6, 3, 3.6, 'white'); v.ell(6, 7.6, 6, 2.7, 2.2, 2.7, 'white'); v.ell(6, 11.2, 6, 1.9, 1.7, 1.9, 'white');
    paint(v, 6, 28, 0, 1, 'orange'); { let z = 0; while (z < 12 && !v.get(6, 28, z)) z++; v.box(6, z - 2, 1, 2, 28, 1, 'orange'); }
    paint(v, 5, 30, 0, 1, 'black'); paint(v, 7, 30, 0, 1, 'black');
    for (let k = 16; k < 22; k += 2) paint(v, 6, k, 0, 1, 'black');
    v.cyl(6, 6, 2.4, 22, 1, 'red'); v.box(7, 7, 1, 2, 18, 4, 'red');
    v.cyl(6, 6, 2.2, 31, 1, 'black'); v.cyl(6, 6, 1.5, 32, 6, 'black'); v.cyl(6, 6, 1.6, 33, 1, 'red');
    // Zweig-Arme stecken im Bauch (liegen auf), Finger zeigen nach oben
    { let x = 0; while (x < 6 && !v.get(x, 19, 6)) x++; v.box(x - 2, 6, 4, 1, 19, 1, 'brown'); v.box(x - 2, 6, 1, 1, 20, 3, 'brown'); }
    { let x = 12; while (x > 6 && !v.get(x, 19, 6)) x--; v.box(x - 1, 6, 4, 1, 19, 1, 'brown'); v.box(x + 2, 6, 1, 1, 20, 2, 'brown'); }
    v.hollow();
    // Winterwald: Tannen mit Schnee, Geschenke, Holzschlitten, Laterne, Vögelchen
    fir(v, -3, 10, 1, { levels: 4, c: 'dgreen', c2: 'white' }); fir(v, 12, 11, 1, { levels: 3, c: 'dgreen', c2: 'white' });
    for (const [x, z, c, r] of [[11, 0, 'red', 'gold'], [13, 1, 'blue', 'white']]) { v.box(x, z, 2, 2, 1, 3, c); v.set(x, 4, z, r); v.set(x + 1, 4, z + 1, r); }
    v.box(-3, 1, 1, 4, 1, 1, 'red'); v.box(-1, 1, 1, 4, 1, 1, 'red'); v.box(-3, 1, 3, 4, 2, 1, 'brown'); v.box(-3, 0, 3, 1, 2, 2, 'red');
    v.part('round', 13, 6, 1, 'black', { w: 1, d: 1, h: 3 }); v.part('round', 13, 6, 4, 'black', { w: 1, d: 1, h: 3 }); v.part('round', 13, 6, 7, 'tyellow', { w: 1, d: 1, h: 2 }); v.part('round', 13, 6, 9, 'black', { w: 1, d: 1, h: 1 });
    v.part('round', 10, 6, 1, 'dtan', { w: 1, d: 1, h: 3 }); v.part('bar', 10, 6, 4, 'brown', { h: 14, free: true });
    v.box(1, 13, 2, 1, 1, 1, 'red'); v.set(1, 2, 13, 'red'); v.set(0, 1, 13, 'dgray');
    for (const [x, z] of [[9, 12], [10, 13], [-2, 6]]) v.part('round', x, z, 1, 'white', { w: 1, d: 1, h: 2 });
    return v;
  } },
  { id: 'tannenbaum', n: 'Weihnachtsbaum', o: 'Marktplatz', f: 'Der Brauch, Tannenbäume zu schmücken, stammt aus Deutschland – erstmals erwähnt im 16. Jahrhundert.', b() {
    const v = V(); ground(v, 20, 18, (i, j) => ((i * 3 + j * 7) % 9 === 0 ? 'white' : (i + j) % 2 ? 'lgray' : 'dgray'), -3, -2);
    v.box(5, 5, 4, 4, 1, 6, 'red');
    // Etagen: jede Lage höchstens eine Noppe breiter als die darunter (wie echte Zweig-Etagen), Kugeln und Lichter oben auf dem Rand
    let y = 7, top = 2;
    for (let i = 0; i < 7; i++) {
      const R = 6.2 - i * 0.8, prof = [];
      for (let r = top + 0.9; r < R - 0.01; r += 0.9) prof.push(r);
      const kw = prof.length; prof.push(R, R - 0.9, R - 1.8);
      prof.forEach((rr, k) => v.cyl(7, 7, Math.max(0.8, rr), y + k, 1, k === prof.length - 1 ? 'green' : 'dgreen'));
      const yb = y + kw + 1; let n = 0;
      for (let x = 0; x < 14; x++) for (let z = 0; z < 14; z++) if (v.get(x, yb - 1, z) && !v.get(x, yb, z) && (x * 5 + z * 3 + i) % 4 === 0) v.part('round', x, z, yb, (n++ % 3 === 2) ? 'tyellow' : ['red', 'gold', 'blue', 'silver'][i % 4], { w: 1, d: 1, h: 1, free: true });
      top = Math.max(0.8, R - 1.8); y += prof.length;
    }
    v.box(6, 6, 2, 2, y, 3, 'dgreen'); v.part('cone', 6.5, 6.5, y + 3, 'gold', { w: 1, d: 1, h: 3, free: true }); v.part('dome', 6.5, 6.5, y + 6, 'gold', { w: 1, d: 1, h: 1, free: true });
    for (const [x, z, c] of [[1, 1, 'red'], [10, 2, 'blue'], [2, 10, 'gold'], [11, 10, 'green']]) { v.box(x, z, 2, 2, 1, 3, c); v.box(x, z, 2, 2, 4, 1, 'white'); }
    v.hollow();
    // Marktplatz: Kinder, Laternen, Bank mit Schnee, Glühweinbecher
    fig(v, -2, 3, 1, 'red', 'dblue', 'yellow'); fig(v, 14, 6, 1, 'green', 'dgray', 'brown'); fig(v, 4, -2, 1, 'blue', 'black', 'orange'); v.part('cone', 4.5, -2, 10, 'red', { w: 1, d: 1, h: 3, free: true });
    for (const [x, z] of [[-3, -2], [16, -2], [-3, 15], [16, 15]]) v.part('lamp', x, z, 1, 'black', { h: 12 });
    v.box(-2, 12, 1, 1, 1, 2, 'black'); v.box(1, 12, 1, 1, 1, 2, 'black'); v.box(-2, 12, 4, 2, 3, 1, 'brown'); v.box(-2, 12, 4, 2, 4, 1, 'white');
    return tileTops(v, -3, -2, 17, 16, (x, y, z, c) => y === 0 && (c === 'white') || y === 4 && c === 'white');
  } },
  { id: 'lebkuchen', n: 'Lebkuchenhaus', o: 'Hexenwald', f: 'Lebkuchen aus Nürnberg sind weltberühmt – das Rezept enthält bis zu 7 Gewürze.', b() {
    const v = V(), W = 18, D = 15;
    ground(v, W, D, (i, j) => ((i * 3 + j * 7) % 11 === 0 ? 'sky' : 'white'));
    for (let j = 0; j < 4; j++) for (const i of [8, 9]) v.set(i, 1, j, ['pink', 'yellow', 'lime', 'azure'][(i + j) % 4]);
    // Lebkuchen-Wände mit Zuckerguss-Streifen und Bonbon-Punkten, Fenster mit Licht
    const X = 4, Z = 4;
    v.walls(X, Z, 10, 8, 1, 15, 'nougat', (i, j, k) => (k % 5 === 4 ? 'white' : ((i * 3 + j + k) % 7 === 0 ? ['red', 'green', 'pink', 'yellow'][(i + k) % 4] : 'nougat')));
    v.part('door', X + 4, Z, 1, 'brown', { w: 2, d: 1, h: 7, c2: 'white' });
    for (const x of [X + 1, X + 7]) v.part('window', x, Z, 7, 'white', { w: 2, d: 1, h: 4, c2: 'tyellow' });
    v.box(X, Z, 10, 8, 16, 1, 'nougat');
    // Dach mit Schnee (Zuckerguss)
    v.sub('Dach', () => v.gable(X - 1, Z - 1, 12, 10, 17, 'white', 'x', 'nougat', 'red'));
    // Zuckerstangen, Lollis, Gummibärchen-Kuppeln, Lebkuchenmännchen, Hänsel und Gretel
    for (const [x, z] of [[1, 1], [16, 1], [1, 12], [16, 12]]) for (let k = 0; k < 4; k++) v.part('round', x, z, 1 + k * 3, k % 2 ? 'white' : 'red', { w: 1, d: 1, h: 3 });
    for (const [x, z, c] of [[4, 1, 'dpink'], [13, 1, 'lime']]) { v.part('round', x, z, 1, 'white', { w: 1, d: 1, h: 3 }); v.part('round', x, z, 4, 'white', { w: 1, d: 1, h: 3 }); v.part('round', x - 0.5, z - 0.5, 7, c, { w: 2, d: 2, h: 1, free: true }); v.part('round', x, z, 8, 'white', { w: 1, d: 1, h: 1, free: true }); }
    for (const [x, z, c] of [[2, 6, 'red'], [15, 7, 'green'], [2, 9, 'yellow'], [15, 10, 'pink'], [6, 13, 'orange'], [11, 13, 'purple']]) v.part('dome', x, z, 1, c, { w: 1, d: 1, h: 2 });
    for (const x of [11, 13]) { v.box(x, 2, 1, 1, 1, 2, 'nougat'); v.box(x - 0, 2, 1, 1, 3, 3, 'nougat'); v.set(x, 6, 2, 'nougat'); v.set(x, 4, 2, 'white'); }
    fig(v, 6, 1, 1, 'green', 'brown', 'yellow'); fig(v, 9, 0, 2, 'red', 'blue', 'orange');
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 1 && z < 4);
  } },
  { id: 'schlitten', n: 'Schlitten', o: 'Nordpol', f: 'Rentiere können bis zu 80 km/h schnell rennen und sehen sogar UV-Licht.', b() {
    const v = V(), W = 12, D = 30;
    ground(v, W, D, (i, j) => ((i * 3 + j * 5) % 11 === 0 ? 'sky' : 'white'));
    for (let j = 0; j < D; j++) for (const i of [2, 9]) if (j > 10 && (j % 3)) v.set(i, 0, j, 'lgray'); // Kufenspuren
    // Kufen (gold) mit Schnecken vorne, Stützen
    const S = 12;
    for (const x of [1, 10]) { v.box(x, S + 1, 1, 15, 1, 1, 'gold'); v.box(x, S, 1, 1, 2, 3, 'gold'); v.box(x, S, 1, 2, 5, 1, 'gold'); v.box(x, S + 1, 1, 1, 6, 2, 'gold'); for (const z of [S + 4, S + 9, S + 14]) v.box(x, z, 1, 1, 2, 3, 'gold'); }
    // Schlittenkasten: rot mit Goldkante, vorne geschwungen hochgezogen, hinten hohe Lehne
    v.box(1, S + 3, 10, 13, 5, 1, 'dred');
    v.walls(1, S + 3, 10, 13, 6, 6, 'red', (i, j, k) => (k === 5 ? 'gold' : (k === 2 && j > 0 && j < 12 ? 'dred' : 'red')));
    v.box(2, S + 3, 8, 1, 12, 3, 'red'); v.box(2, S + 3, 8, 1, 15, 1, 'gold'); v.box(1, S + 2, 10, 1, 9, 2, 'red'); v.box(1, S + 2, 10, 1, 11, 1, 'gold');
    v.box(1, S + 14, 10, 2, 12, 6, 'red'); v.box(1, S + 14, 10, 2, 18, 1, 'gold'); v.box(1, S + 15, 10, 1, 19, 3, 'red'); v.box(1, S + 15, 10, 1, 22, 1, 'gold');
    v.box(2, S + 10, 8, 4, 6, 3, 'dred'); v.box(2, S + 10, 8, 4, 9, 1, 'white');
    // Weihnachtsmann mit Mütze
    fig(v, 4, S + 11, 10, 'red', 'red', 'white'); v.part('cone', 4.5, S + 11, 19, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('round', 4.5, S + 11, 22, 'white', { w: 1, d: 1, h: 1, free: true });
    // Geschenkesack und Pakete mit Schleifen
    v.ell(6.5, 4.2, S + 6.5, 2.2, 1.8, 2, 'brown', (i, y) => (y > 13 ? 'dbrown' : 'brown')); v.box(6, S + 6, 1, 1, 14, 3, 'gold');
    for (const [x, z, c, r] of [[2, S + 5, 'blue', 'gold'], [2, S + 8, 'green', 'red'], [3, S + 7, 'yellow', 'red']]) { v.box(x, z, 2, 2, x === 3 ? 9 : 6, 3, c); v.set(x, x === 3 ? 12 : 9, z, r); v.set(x + 1, x === 3 ? 12 : 9, z + 1, r); }
    // Rentier mit roter Nase und Geweih
    for (const [x, z] of [[4, 3], [7, 3], [4, 8], [7, 8]]) { v.box(x, z, 1, 1, 1, 1, 'black'); v.box(x, z, 1, 1, 2, 6, 'brown'); }
    v.box(3, 2, 6, 8, 8, 6, 'brown'); v.box(4, 2, 4, 7, 8, 1, 'tan'); v.box(3, 9, 6, 1, 13, 1, 'white');
    v.box(4, 1, 4, 3, 14, 3, 'brown'); v.box(4, 0, 4, 3, 17, 5, 'brown'); v.box(4, -2, 4, 3, 18, 3, 'tan');
    v.set(4, 20, 0, 'black'); v.set(7, 20, 0, 'black');
    v.part('round', 5.5, -2, 21, 'red', { w: 1, d: 1, h: 2, free: true });
    for (const x of [4, 7]) { v.box(x, 1, 1, 1, 22, 6, 'dbrown'); v.box(x + (x === 4 ? -1 : 0), 1, 2, 1, 25, 1, 'dbrown'); v.box(x + (x === 4 ? -2 : 1), 1, 2, 1, 27, 1, 'dbrown'); v.box(x, 2, 1, 1, 26, 1, 'dbrown'); }
    // Geschirr: rote Riemen vom Rentier zum Schlitten mit Glöckchen
    for (const x of [3, 8]) v.box(x, 6, 1, 8, 12, 1, 'dred');
    for (const z of [6, 7]) for (const x of [3, 8]) v.set(x, 12, z, 'dred');
    v.part('round', 3, 11, 13, 'gold', { w: 1, d: 1, h: 1, free: true }); v.part('round', 8, 11, 13, 'gold', { w: 1, d: 1, h: 1, free: true });
    // Tannen am Rand
    fir(v, 10, 1, 1, { levels: 3 }); v.part('bush', 0, 27, 1, 'white', { w: 2, d: 2, h: 2 });
    return swapXZ(tileTops(v, -5, -5, 20, 35, (x, y, z, c) => c === 'gold' && y > 10 || (y === 9 && c === 'white')));
  } },
  { id: 'marktbude', n: 'Weihnachtsmarktbude', o: 'Lübecker Weihnachtsmarkt', f: 'Der älteste Weihnachtsmarkt Deutschlands ist wahrscheinlich der Dresdner Striezelmarkt von 1434.', b() {
    const v = V(); ground(v, 19, 14, (i, j) => ((i * 3 + j * 7) % 9 === 0 ? 'white' : (i + j) % 2 ? 'lgray' : 'dgray'), -3, -3);
    v.walls(1, 3, 12, 6, 1, 15, 'brown', (i, j, k) => (j === 0 && i > 0 && i < 11 && k > 4 ? null : (k % 3 === 0 ? 'dbrown' : 'brown')));
    v.box(1, 3, 12, 3, 4, 3, 'dbrown'); v.box(1, 2, 12, 2, 7, 1, 'tan');
    v.box(1, 3, 12, 6, 16, 1, 'brown'); v.gable(1, 2, 12, 8, 17, 'white', 'x', 'brown', 'white');
    // Lichterkette auf der Theke
    for (const x of [1, 5, 8, 11, 12]) v.part('round', x, 2, 8, ['tred', 'tyellow', 'tgreen', 'tblue', 'tyellow'][x % 5], { w: 1, d: 1, h: 1 });
    for (const [x, c] of [[2, 'red'], [4, 'nougat'], [6, 'pink'], [9, 'gold']]) v.part('round', x, 2, 8, c, { w: 1, d: 1, h: 2 });
    fir(v, -1, -1, 1, { levels: 2, star: 'gold' });
    fig(v, 6, 4, 1, 'red', 'dgray', 'white');
    // Glühweinbecher auf der Theke, Lebkuchenherzen, Kunden, Laterne
    for (const x of [3, 10]) v.part('round', x, 2, 8, 'red', { w: 1, d: 1, h: 2 });
    for (const x of [5, 7, 9]) v.part('tile', x, 3, 8, x === 7 ? 'nougat' : 'red', { w: 1, d: 1, h: 1, free: true });
    fig(v, 1, -2, 1, 'blue', 'dblue', 'brown'); fig(v, 9, -2, 1, 'green', 'black', 'black'); fig(v, 12, -1, 1, 'purple', 'dgray', 'yellow');
    v.part('lamp', 14, 4, 1, 'black', { h: 12 }); fir(v, 14, 9, 1, { levels: 2, star: 'gold' });
    return tileTops(v, 2, -3, 16, 11, (x, y, z, c) => y === 0 && z < 2);
  } },
  { id: 'iglu', n: 'Iglu', o: 'Grönland', f: 'In einem Iglu kann es innen bis zu 16 Grad wärmer sein als draußen – Schnee isoliert hervorragend.', b() {
    const v = V(), W = 18, D = 16, cx = 9, cz = 9.5;
    ground(v, W, D, (i, j) => ((i * 3 + j * 7) % 11 === 0 ? 'sky' : 'white'));
    // Kuppel aus Schneeblöcken: waagerechte Fugen, versetzte senkrechte Fugen je Reihe
    v.ell(cx, 0.4, cz, 6, 5.6, 6, 'white', (i, y, j) => { const a = Math.atan2(j + 0.5 - cz, i + 0.5 - cx), row = Math.floor((y - 1) / 3); if ((y - 1) % 3 === 2) return 'sky'; return Math.floor((a + Math.PI) / (Math.PI / (7 - row)) + row * 0.5) % 2 ? 'white' : (y % 3 === 1 ? 'white' : 'white'); });
    v.ell(cx, 0.4, cz, 6, 5.6, 6, 'white', (i, y, j) => { const cur = v.get(i, y, j); if (!cur || cur === 'sky') return cur; const a = Math.atan2(j + 0.5 - cz, i + 0.5 - cx), row = Math.floor((y - 1) / 3), n = Math.max(3, 9 - row * 2); const f = ((a + Math.PI) / (2 * Math.PI) * n + row * 0.5) % 1; return f < 0.14 ? 'sky' : 'white'; });
    v.ell(cx, 0.4, cz, 4.6, 4.2, 4.6, null, () => null);
    // Eingangstunnel mit Bogen
    v.walls(cx - 2, 1, 4, 6, 1, 6, 'white', (i, j, k) => (j === 0 && (i === 1 || i === 2) ? null : (k % 3 === 2 ? 'sky' : 'white')));
    v.part('arch', cx - 2, 1, 1, 'white', { w: 4, d: 1, h: 6 });
    v.box(cx - 2, 1, 4, 6, 7, 1, 'white'); v.box(cx - 1, 2, 2, 5, 8, 1, 'white');
    v.box(cx - 1, 2, 2, 4, 1, 1, 'black');
    // Eisfenster
    v.set(cx + 4, 6, 7, 'tblue'); v.set(cx + 4, 7, 7, 'tblue');
    // Eisloch mit Angel und Fisch, Inuit-Figur, Schlittenhund, Holzschlitten, Laterne
    v.cyl(3, 3, 1.6, 0, 1, 'dblue'); v.cyl(3, 3, 2.2, 1, 1, 'white', 0.7);
    v.part('round', 2.5, 2.5, 1, 'blue', { w: 1, d: 1, h: 1, free: true });
    fig(v, 4, 0, 1, 'brown', 'dbrown', 'black');
    v.part('bar', 6, 0, 1, 'dbrown', { h: 9, free: true });
    // kleiner Schneemann
    v.part('round', 12, 1, 1, 'white', { w: 3, d: 3, h: 3 }); v.part('round', 12, 1, 4, 'white', { w: 3, d: 3, h: 2 }); v.part('round', 12.5, 1.5, 6, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('round', 12.5, 1.5, 9, 'black', { w: 2, d: 2, h: 1, free: true }); v.part('round', 13, 2, 10, 'black', { w: 1, d: 1, h: 2, free: true });
    for (const x of [1, 6]) v.box(x, 13, 1, 3, 1, 1, 'brown'); v.box(1, 13, 6, 3, 2, 1, 'brown'); v.box(1, 13, 6, 1, 3, 3, 'brown');
    v.part('round', 0, 7, 1, 'brown', { w: 1, d: 1, h: 3 }); v.part('round', 0, 7, 4, 'tyellow', { w: 1, d: 1, h: 2, free: true });
    fir(v, 16, 14, 1, { levels: 3, c: 'dgreen', c2: 'white' });
    tileTops(v, -2, -2, 20, 20, (x, y, z, c) => (y > 1 && (c === 'white' || c === 'sky')) || (y === 1 && c === 'white' && Math.hypot(x - 3, z - 3) < 3));
    return v;
  } },
  { id: 'eisbaer', n: 'Eisbär Knut', o: 'Arktis', f: 'Eisbären haben eigentlich schwarze Haut – ihr Fell ist durchsichtig und wirkt nur weiß.', b() {
    const v = V(), W = 16, D = 22;
    ground(v, W, D, (i, j) => ((i * 3 + j * 5) % 7 === 0 ? 'blue' : ((i + j) % 5 === 0 ? 'azure' : 'dblue')));
    // Eisscholle: zwei Lagen, blaue Kanten, Risse
    const floe = (i, j) => { const dx = (i + 0.5 - 8) / 7, dz = (j + 0.5 - 11) / 10; return dx * dx + dz * dz < 1 + Math.sin(i * 1.7 + j * 0.9) * 0.12; };
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) if (floe(i, j)) { v.set(i, 1, j, 'azure'); if ((floe(i - 1, j) && floe(i + 1, j) && floe(i, j - 1) && floe(i, j + 1)) || (i >= 10 && i <= 15 && j >= 11 && j <= 18)) v.set(i, 2, j, (i * 7 + j * 3) % 4 === 0 ? 'sky' : 'azure'); }
    // Eisbär: kräftige Beine mit schwarzen Krallen, massiger Körper mit Schulterbuckel
    for (const [x, z] of [[5, 6], [8, 6], [5, 12], [8, 12]]) { v.box(x, z, 2, 2, 3, 10, 'white'); v.box(x, z - 1, 2, 1, 3, 1, 'white'); v.set(x, 3, z - 1, 'lgray'); v.set(x + 1, 3, z - 1, 'lgray'); }
    v.ell(7, 7.4, 9.5, 3.4, 2.6, 5.6, 'white', (i, y) => (y < 15 ? 'lgray' : 'white'));
    v.ell(7, 9.0, 7.5, 2.4, 1.2, 2.4, 'white');
    // Hals und Kopf: kräftige Schnauze mit großer schwarzer Nase, Augen, runde Ohren
    v.box(5, 1, 4, 5, 13, 2, 'white'); v.box(6, -2, 2, 3, 14, 1, 'white'); v.box(5, 3, 4, 3, 15, 5, 'white');
    v.box(5, 0, 4, 4, 15, 6, 'white'); v.box(5, 0, 1, 1, 20, 1, null); v.box(8, 0, 1, 1, 20, 1, null);
    v.box(6, -2, 2, 2, 15, 3, 'white'); v.box(6, -2, 2, 1, 17, 1, 'black');
    v.set(5, 18, 1, 'black'); v.set(8, 18, 1, 'black');
    v.set(5, 21, 2, 'white'); v.set(8, 21, 2, 'white'); v.set(5, 22, 2, 'white'); v.set(8, 22, 2, 'white');
    // Stummelschwanz
    v.box(6, 15, 2, 1, 18, 2, 'white');
    // Robbe auf der Scholle, Fisch
    v.box(1, 14, 2, 4, 3, 2, 'lgray'); v.box(1, 13, 2, 2, 5, 2, 'lgray'); v.set(1, 6, 12, 'black'); v.set(2, 6, 12, 'black');
    // Eisbär-Junges daneben
    for (const [x, z] of [[12, 13], [13, 13], [12, 16], [13, 16]]) v.box(x, z, 1, 1, 3, 3, 'white');
    v.box(11, 12, 4, 6, 6, 4, 'white'); v.box(12, 10, 2, 3, 9, 4, 'white'); v.box(12, 9, 2, 1, 9, 2, 'white'); v.set(12, 10, 9, 'black'); v.set(13, 10, 9, 'black');
    v.set(12, 12, 10, 'black'); v.set(13, 12, 10, 'black'); v.box(12, 11, 1, 1, 13, 1, 'white'); v.box(13, 11, 1, 1, 13, 1, 'white');
    // Eisloch mit Fisch, Fisch im Wasser
    v.box(2, 16, 2, 2, 2, 1, null); v.box(2, 16, 2, 2, 1, 1, 'dblue'); v.part('plate', 2, 17, 2, 'orange', { w: 2, d: 1, h: 1, free: true });
    v.box(13, 2, 2, 1, 1, 1, 'silver'); v.set(15, 1, 2, 'silver');
    return swapXZ(tileTops(v, -3, -3, 20, 25, (x, y, z, c) => (y === 2 && c !== 'orange') || (y === 1 && c === 'sky') || (y === 0 && !floe(x, z))));
  } },
  { id: 'nussknacker', n: 'Nussknacker', o: 'Erzgebirge', f: 'Die bekannten Nussknacker-Figuren werden seit über 200 Jahren im Erzgebirge geschnitzt.', b() {
    const v = V(), W = 12, D = 10, X = 2, Z = 3;
    // Holzsockel mit Goldkante, Nüsse daneben
    ground(v, W, D, (i, j) => ((i + j) % 2 ? 'dred' : 'red'));
    v.box(1, 2, 10, 6, 1, 3, 'dgreen'); v.walls(1, 2, 10, 6, 3, 1, 'gold'); v.box(2, 3, 8, 4, 3, 1, 'dgreen');
    // Stiefel, blaue Hose, rote Uniformjacke mit Goldknöpfen und Gürtel
    for (const x of [X + 1, X + 4]) { v.box(x, Z, 3, 3, 4, 4, 'black'); v.box(x, Z + 1, 3, 2, 8, 8, 'blue'); v.set(x + 1, 11, Z + 1, 'dblue'); }
    v.box(X, Z, 8, 4, 16, 2, 'black'); v.box(X + 3, Z, 2, 1, 16, 2, 'gold');
    v.box(X - 1, Z, 10, 4, 18, 1, 'red');
    v.box(X, Z, 8, 4, 19, 12, 'red'); for (const y of [21, 24, 27]) v.set(X + 4, y, Z, 'gold'); for (const y of [21, 24, 27]) v.set(X + 3, y, Z, 'gold');
    v.box(X + 3, Z, 2, 1, 19, 12, 'red'); for (const y of [20, 23, 26, 29]) { v.set(X + 3, y, Z, 'gold'); v.set(X + 4, y, Z, 'gold'); }
    v.box(X + 2, Z, 1, 1, 19, 12, 'gold'); v.box(X + 5, Z, 1, 1, 19, 12, 'gold');
    // Arme (stehen auf der Gürtel-Kante), Epauletten, weiße Handschuhe, Säbel
    for (const x of [X - 1, X + 8]) { v.box(x, Z + 1, 1, 2, 19, 3, 'white'); v.box(x, Z + 1, 1, 2, 22, 9, 'red'); v.box(x - (x < X ? 1 : 0), Z, 2, 4, 31, 1, 'gold'); }
    v.part('bar', X - 1, Z, 19, 'silver', { h: 11, free: true });
    // Kopf: Gesicht, rote Wangen, großer weißer Bart, Schnurrbart, Mund-Klappe
    v.box(X + 1, Z, 6, 4, 32, 1, 'gold');
    v.box(X + 1, Z, 6, 4, 33, 10, 'nougat'); v.box(X + 1, Z, 6, 1, 33, 4, 'white'); v.box(X + 2, Z, 4, 1, 36, 1, 'dred'); v.box(X + 2, Z, 4, 1, 37, 1, 'white');
    v.set(X + 2, 39, Z, 'black'); v.set(X + 5, 39, Z, 'black'); v.set(X + 1, 38, Z, 'pink'); v.set(X + 6, 38, Z, 'pink'); v.set(X + 3, 38, Z, 'nougat');
    v.box(X + 1, Z + 1, 6, 3, 37, 6, 'white'); v.box(X + 1, Z, 1, 4, 40, 3, 'white'); v.box(X + 6, Z, 1, 4, 40, 3, 'white');
    // hoher Hut mit Goldband, Abzeichen und Federbusch
    v.box(X, Z, 8, 4, 43, 2, 'black'); v.box(X + 1, Z, 6, 4, 45, 12, 'black'); v.box(X + 1, Z, 6, 1, 46, 2, 'gold'); v.box(X + 3, Z, 2, 1, 50, 3, 'gold');
    v.part('round', X + 3, Z + 1, 57, 'red', { w: 2, d: 2, h: 3, free: true }); v.part('dome', X + 3, Z + 1, 60, 'red', { w: 2, d: 2, h: 2, free: true });
    // Nüsse und eine geknackte Walnuss auf dem Sockel
    for (const [x, z] of [[1, 0], [3, 1], [9, 0], [10, 8]]) v.part('round', x, z, 1, 'brown', { w: 1, d: 1, h: 1 });
    v.part('dome', 7, 0, 1, 'nougat', { w: 2, d: 2, h: 1 });
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 3 || y === 0 && (c === 'red' || c === 'dred'));
  } },
];

const meer = [
  { id: 'piratenschiff', n: 'Piratenschiff Seeteufel', o: 'Karibik', f: 'Piraten trugen oft Ohrringe – angeblich, um damit ihr eigenes Begräbnis zu bezahlen.', b() {
    const v = V(); ground(v, 16, 36, (i, j) => ((i * 3 + j * 5) % 7 === 0 ? 'azure' : (i + j * 2) % 11 === 0 ? 'white' : 'blue'));
    for (let j = 0; j < 30; j++) {
      const t = j / 29, ww = Math.round(10 - Math.pow(Math.abs(t - 0.45) * 2, 2.2) * 6), xx = 8 - ww / 2 | 0;
      const hh = 9 + (j < 6 ? 6 : 0) + (j > 25 ? 3 : 0);
      for (let k = 0; k < hh; k++) for (let i = 0; i < ww; i++) {
        if (k > 2 && i > 0 && i < ww - 1 && k < hh - 1 && j < 29) continue;
        const c = k === hh - 1 ? 'dbrown' : (k === 6 ? 'gold' : (k > 3 && k < 6 && (i === 0 || i === ww - 1) && j % 3 === 1 ? 'black' : 'brown'));
        v.set(xx + i, 1 + k, 3 + j, c);
      }
    }
    for (let i = 5; i < 11; i++) for (const y of [10, 11]) if (i % 2) v.set(i, y, 32, 'tyellow');
    v.box(4, 3, 8, 30, 9, 1, 'tan');
    for (const [z, h] of [[9, 42], [18, 51], [27, 36]]) {
      v.part('bar', 7.5, z, 10, 'dbrown', { h, free: true });
      // Segel hängen am Mast
      for (const [yy, ww] of [[18, 10], [30, 8], [42, 6]]) if (yy < h) v.part('sail', 8 - ww / 2, z, yy + 1, yy === 30 && z === 18 ? 'black' : 'white', { w: ww, d: 1, h: 9, free: true });
    }
    v.part('flag', 8, 30, 17, 'black', { w: 1, d: 1, h: 12, free: true });
    v.box(6, 30, 4, 2, 13, 3, 'dbrown'); v.box(7, 30, 2, 2, 16, 1, 'brown'); v.part('lamp', 6, 31, 16, 'black', { h: 6, free: true });
    fig(v, 6, 12, 10, 'red', 'black', 'black'); fig(v, 7, 25, 10, 'white', 'dblue', 'red');
    // Kanonen an Deck, Fässer, Schatztruhe, Anker
    for (const z of [12, 15, 21, 24]) for (const x of [4, 11]) { v.part('round', x, z, 10, 'black', { w: 1, d: 1, h: 2 }); }
    v.part('barrel', 9, 27, 10, 'brown', { w: 1, d: 1, h: 3 }); v.part('barrel', 9, 28, 10, 'brown', { w: 1, d: 1, h: 3 }); v.part('barrel', 5, 6, 10, 'brown', { w: 1, d: 1, h: 3 });
    v.box(6, 20, 3, 2, 10, 2, 'brown'); v.box(6, 20, 3, 2, 12, 1, 'gold'); v.part('round', 7, 21, 13, 'gold', { w: 1, d: 1, h: 1 });
    v.hollow();
    return swapXZ(tileTops(v, -1, -1, 17, 37, (x, y, z, c) => y === 0 && !v.get(x, 1, z) || c === 'tan'));
  } },
  { id: 'schatz', n: 'Schatzkiste', o: 'Totenkopf-Insel', f: 'Der berühmteste Piratenschatz, der von Kapitän Kidd, wird bis heute gesucht.', b() {
    const v = V(), W = 18, D = 16;
    const isl = (i, j) => Math.hypot((i + 0.5 - 9) / 7.5, (j + 0.5 - 8.5) / 6.5) < 1 + Math.sin(i * 1.3 + j) * 0.06;
    ground(v, W, D, (i, j) => (isl(i, j) ? ((i * 5 + j * 3) % 11 === 0 ? 'lyellow' : 'tan') : ((i * 3 + j * 5) % 7 === 0 ? 'azure' : 'teal')));
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) if (isl(i, j) && Math.hypot((i + 0.5 - 9) / 6, (j + 0.5 - 9) / 5) < 1) v.set(i, 1, j, (i * 3 + j) % 7 === 0 ? 'dtan' : 'tan');
    // Schatzkiste: Holz mit Goldbeschlägen, Deckel steht offen nach hinten
    const X = 5, Z = 6;
    v.box(X, Z, 6, 4, 2, 6, 'brown'); for (const k of [3, 6]) v.walls(X, Z, 6, 4, 2 + k - 1, 1, 'dbrown');
    v.box(X, Z, 1, 4, 2, 6, 'gold'); v.box(X + 5, Z, 1, 4, 2, 6, 'gold'); v.box(X + 2, Z, 2, 1, 5, 2, 'gold'); v.set(X + 2, 6, Z, 'black');
    v.box(X + 1, Z + 1, 4, 2, 8, 1, 'gold');
    v.box(X, Z + 4, 6, 1, 2, 12, 'brown'); v.box(X, Z + 4, 1, 1, 2, 12, 'gold'); v.box(X + 5, Z + 4, 1, 1, 2, 12, 'gold'); v.box(X, Z + 4, 6, 1, 14, 1, 'gold');
    // Goldmünzen und Juwelen quellen heraus
    for (const [x, z, c] of [[X + 1, Z + 1, 'gold'], [X + 2, Z + 2, 'tred'], [X + 3, Z + 1, 'gold'], [X + 4, Z + 2, 'tgreen'], [X + 1, Z + 2, 'tblue'], [X + 4, Z + 1, 'gold']]) v.part('round', x, z, 9, c, { w: 1, d: 1, h: 1 });
    v.part('round', X + 1, Z + 1, 10, 'gold', { w: 1, d: 1, h: 1, free: true }); v.part('round', X + 4, Z + 2, 10, 'tred', { w: 1, d: 1, h: 1, free: true });
    for (const [x, z] of [[X - 1, Z + 1], [X + 1, Z - 1], [X + 3, Z - 2], [X + 6, Z], [X + 1, Z + 5]]) v.part('round', x, z, 2, 'gold', { w: 1, d: 1, h: 1 });
    // Palme (gebogener Stamm) mit Kokosnüssen und Papagei
    const P = [[13, 10], [13, 10], [13, 9], [14, 9], [14, 8], [14, 8]];
    P.forEach(([x, z], k) => v.box(x, z, 2, 2, 2 + k * 3, 3, k % 2 ? 'brown' : 'dbrown'));
    v.part('leaf', 11.5, 5.5, 20, 'green', { w: 6, d: 6, h: 1, free: true }); v.part('leaf', 12, 6, 21, 'lime', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 12.5, 6.5, 22, 'green', { w: 4, d: 4, h: 1, free: true });
    v.part('round', 14, 8, 23, 'dbrown', { w: 1, d: 1, h: 1, free: true }); v.part('round', 13, 9, 23, 'dbrown', { w: 1, d: 1, h: 1, free: true });
    v.box(15, 9, 1, 1, 23, 2, 'red'); v.set(15, 25, 9, 'blue'); v.set(15, 25, 8, 'yellow');
    // Schaufel im Sand, Totenkopf-Fels, Krabbe, Schatzkarte
    v.part('bar', 3, 4, 2, 'brown', { h: 6, free: true }); v.box(3, 4, 1, 1, 2, 1, 'silver');
    v.box(2, 9, 3, 2, 2, 6, 'lgray'); v.box(2, 9, 3, 2, 8, 2, 'white'); v.set(2, 9, 9, 'black'); v.set(4, 9, 9, 'black'); v.set(3, 8, 9, 'black');
    v.box(12, 3, 1, 1, 2, 1, 'red'); v.set(11, 2, 3, 'red'); v.set(13, 2, 3, 'red');
    v.box(8, 11, 2, 2, 2, 1, 'lyellow'); v.set(8, 2, 12, 'red');
    fig(v, 10, 12, 2, 'white', 'black', 'red');
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => (y === 0 && !isl(x, z)) || (y === 1 && c !== 'dtan') || y === 14);
  } },
  { id: 'schildkroete', n: 'Meeresschildkröte', o: 'Great Barrier Reef', f: 'Meeresschildkröten kehren zum Eierlegen oft an genau den Strand zurück, an dem sie selbst geschlüpft sind.', b() {
    const v = V(), W = 22, D = 20;
    // Meeresgrund: Sand in der Mitte, Riffsteine an den Rändern
    ground(v, W, D, (i, j) => ((i * 3 + j * 7) % 11 === 0 ? 'lyellow' : (i * 5 + j * 3) % 17 === 0 ? 'white' : 'tan'));
    const reef = (x0, z0, w, d) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { v.box(x0 + i, z0 + j, 1, 1, 1, 3, (i + j) % 3 ? 'dgray' : 'sblue'); } };
    reef(0, 14, 6, 6); reef(16, 0, 6, 5); reef(17, 13, 5, 7);
    const coral = (x, z, y, n, c, c2) => { for (let k = 0; k < n; k++) v.part('round', x, z, y + k * 3, k % 2 ? c2 : c, { w: 1, d: 1, h: 3 }); v.part('round', x - 0.5, z - 0.5, y + n * 3, c, { w: 2, d: 2, h: 1, free: true }); };
    coral(1, 15, 4, 3, 'coral', 'red'); coral(4, 18, 4, 2, 'orange', 'yellow'); coral(17, 1, 4, 2, 'purple', 'lav'); coral(20, 3, 4, 3, 'dpink', 'pink'); coral(19, 16, 4, 3, 'yellow', 'orange');
    for (const [x, z, c] of [[3, 15, 'lime'], [18, 14, 'purple'], [20, 18, 'coral'], [18, 2, 'lime']]) v.part('dome', x, z, 4, c, { w: 2, d: 2, h: 2 });
    for (const [x, z] of [[0, 19], [5, 14], [16, 4], [21, 13], [17, 19]]) v.part('plant', x, z, 4, 'green', { h: 2 });
    for (const [x, z] of [[2, 3], [3, 4], [8, 17], [13, 17], [14, 2]]) { v.part('round', x, z, 1, 'green', { w: 1, d: 1, h: 3 }); v.part('plant', x, z, 4, 'lime', { h: 2, free: true }); }
    v.box(9, 1, 3, 1, 1, 1, 'orange'); v.box(10, 0, 1, 3, 1, 1, 'orange');
    // Fischschwärme in Reihen auf Glasstäben
    for (const [x, z, n, c, c2] of [[2, 10, 3, 'orange', 'white'], [3, 12, 4, 'orange', 'white'], [19, 10, 4, 'yellow', 'black'], [20, 8, 3, 'yellow', 'black']]) { for (let k = 0; k < n; k++) v.part('round', x, z, 1 + k * 3, 'tclear', { w: 1, d: 1, h: 3 }); v.box(x - 1, z, 3, 1, 1 + n * 3, 1, c); v.set(x, 2 + n * 3, z, c2); v.set(x + 1, 2 + n * 3, z, c); }
    // Glas-Ständer und große Schildkröte: gewölbter Panzer mit Schildern, kräftiger Kopf, lange Vorderflossen
    const cx = 11, cz = 10, Y = 14;
    for (let k = 0; k < 4; k++) v.part('round', cx - 1, cz - 1, 1 + k * 3, 'tclear', { w: 2, d: 2, h: 3 });
    v.box(cx - 2, cz - 2, 4, 4, Y - 1, 1, 'lyellow'); v.box(5, 5, 12, 11, Y, 1, 'lyellow');
    v.box(7, 5, 8, 11, Y + 1, 1, 'sgreen');
    v.box(2, 7, 6, 2, Y + 1, 1, 'sgreen'); v.box(14, 7, 6, 2, Y + 1, 1, 'sgreen'); v.box(3, 6, 4, 1, Y + 1, 1, 'sgreen'); v.box(15, 6, 4, 1, Y + 1, 1, 'sgreen');
    v.box(4, 14, 4, 2, Y + 1, 1, 'sgreen'); v.box(14, 14, 4, 2, Y + 1, 1, 'sgreen');
    v.box(10, 2, 2, 4, Y + 1, 1, 'sgreen'); v.box(10, 16, 2, 1, Y + 1, 1, 'sgreen');
    const sc = (i, j) => ['brown', 'dbrown', 'nougat'][((Math.floor((i - 7) / 2) + Math.floor((j - 5) / 3)) % 3 + 3) % 3];
    for (let i = 7; i < 15; i++) for (let j = 5; j < 16; j++) { const r = Math.hypot((i + 0.5 - cx) / 4, (j + 0.5 - 10.5) / 5.5); if (r < 1.02) v.set(i, Y + 2, j, r > 0.82 ? 'dbrown' : sc(i, j)); if (r < 0.82) v.set(i, Y + 3, j, sc(i, j)); if (r < 0.6) v.set(i, Y + 4, j, sc(i + 1, j)); if (r < 0.32) v.set(i, Y + 5, j, 'brown'); }
    v.box(9, 2, 4, 3, Y + 2, 3, 'sgreen'); v.box(9, 2, 4, 1, Y + 2, 1, 'dtan'); v.set(9, Y + 4, 3, 'black'); v.set(12, Y + 4, 3, 'black'); v.box(10, 1, 2, 1, Y + 2, 1, 'dtan');
    return tileTops(v, -3, -3, 25, 24, (x, y, z, c) => y >= Y + 2 || (y === Y + 1 && !v.get(x, Y + 2, z)));
  } },
  { id: 'wal', n: 'Buckelwal', o: 'Nordatlantik', f: 'Buckelwale singen lange, komplexe Lieder, die man kilometerweit unter Wasser hört.', b() {
    const v = V(), W = 20, D = 30, cx = 10;
    // Meer mit Wellen, Gischt rund um den Wal
    ground(v, W, D, (i, j) => ((i * 3 + j * 5) % 7 === 0 ? 'azure' : ((i + j * 2) % 9 === 0 ? 'sky' : 'blue')));
    // Körper: Lagen von unten nach oben – weißer Bauch mit Furchen, dunkler Rücken
    const col = (y) => (y === 2 ? 'lgray' : y <= 3 ? 'white' : y === 4 ? 'lgray' : y <= 7 ? 'dgray' : 'black');
    v.ell(cx, 3.0, 12, 4.2, 3.0, 9.6, 'dgray', (i, y) => col(y));
    // flacher Kopf oben mit Höckern (Tuberkeln)
    for (const [x, z] of [[9, 4], [11, 4], [10, 6], [9, 7], [11, 7], [10, 9]]) { let y = 1; while (v.get(x, y, z)) y++; v.part('round', x, z, y, 'black', { w: 1, d: 1, h: 1 }); }
    for (const x of [0, 19]) { const s2 = x ? -1 : 1; for (let xx = x; xx !== cx; xx += s2) if (v.get(xx, 5, 6) && v.get(xx, 4, 6)) { v.set(xx, 5, 6, 'white'); v.set(xx, 5, 7, 'black'); break; } }
    // Rückenfinne
    { let y = 1; while (v.get(cx, y, 17)) y++; v.box(cx - 1, 16, 2, 3, y, 1, 'black'); v.box(cx - 1, 17, 2, 2, y + 1, 1, 'black'); v.box(cx - 1, 18, 2, 1, y + 2, 1, 'black'); }
    // Schwanzstiel biegt sich nach oben aus dem Wasser, Fluke (oben schwarz, unten weiß)
    for (const [z, x0, w, y0, y1] of [[21, 8, 4, 1, 6], [22, 8, 4, 2, 7], [23, 9, 2, 3, 8], [24, 9, 2, 5, 10], [25, 9, 2, 7, 12], [26, 9, 2, 9, 13]]) for (let y = y0; y <= y1; y++) for (let x = x0; x < x0 + w; x++) v.set(x, y, z, y >= 12 ? (y === 12 ? 'white' : 'black') : col(Math.min(y, 6)));
    for (const [z, hw] of [[25, 4], [26, 6], [27, 6], [28, 3]]) for (let x = cx - hw; x < cx + hw; x++) { if (z === 28 && Math.abs(x + 0.5 - cx) < 1) continue; v.set(x, 12, z, 'white'); v.set(x, 13, z, 'black'); }
    // lange weiße Brustflossen (typisch Buckelwal) mit Knick nach hinten
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? cx - 9 : cx + 3; v.box(x0, 10, 6, 2, 1, 1, 'white'); v.box(s < 0 ? cx - 10 : cx + 6, 11, 4, 2, 1, 1, 'white');
      v.box(s < 0 ? cx - 11 : cx + 8, 12, 3, 2, 2, 1, 'white'); v.box(s < 0 ? cx - 10 : cx + 7, 11, 2, 1, 2, 1, 'white');
    }
    // eine Brustflosse winkt aus dem Wasser (stufenweise aufsteigend, weiß mit grauer Kante)
    { const z0 = 9; let x0 = 0; while (!v.get(x0, 1, z0 + 1)) x0++; x0 -= 1; for (let d = 0; d < 7; d++) { const x = x0 - d, w = d < 4 ? 3 : 2; for (let k = 0; k < 2; k++) for (let z = z0 + (d > 4 ? 1 : 0); z < z0 + w + (d > 4 ? 1 : 0); z++) v.set(x, 1 + d + k, z, 'white'); } }
    // Kehlfurchen am Unterkiefer
    for (let j = 3; j < 12; j += 2) for (let x = 0; x < W; x++) if (v.get(x, 2, j) && !v.get(x - 1, 2, j)) v.set(x, 2, j, 'dgray');
    // Blas-Fontäne aus dem Blasloch
    { let y = 1; while (v.get(cx, y, 10)) y++; v.part('round', cx - 0.5, 9.5, y, 'tclear', { w: 1, d: 1, h: 3, free: true }); v.part('round', cx - 0.5, 9.5, y + 3, 'tblue', { w: 1, d: 1, h: 3, free: true }); v.part('round', cx - 1, 9, y + 6, 'tclear', { w: 2, d: 2, h: 1, free: true }); v.part('dome', cx - 1, 9, y + 7, 'tblue', { w: 2, d: 2, h: 2, free: true }); }
    // Gischt um Körper und Fluke, Möwe auf einem Glasstab
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) if (!v.get(i, 1, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b2]) => v.get(i + a, 1, j + b2)) && (i * 3 + j) % 4 === 0) v.set(i, 1, j, 'white');
    v.part('round', 3, 26, 1, 'tclear', { w: 1, d: 1, h: 3 }); v.part('round', 3, 26, 4, 'tclear', { w: 1, d: 1, h: 3 }); v.part('plate', 2, 26, 7, 'white', { w: 3, d: 1, h: 1, free: true }); v.part('plate', 3, 25, 8, 'white', { w: 1, d: 3, h: 1, free: true }); v.part('tile', 3, 25, 9, 'orange', { w: 1, d: 1, h: 1, free: true }); v.part('tile', 3, 27, 9, 'dgray', { w: 1, d: 1, h: 1, free: true });
    tileTops(v, 0, 0, W, D, (x, y, z, c) => (y === 0 && !v.get(x, 1, z) && !(x > 4 && x < 16 && z > 1 && z < 25)) || y === 1 && c === 'white' && !v.get(x, 2, z) || (y >= 7 && z > 10 && z < 25));
    return swapXZ(v);
  } },
  { id: 'uboot', n: 'Forschungs-U-Boot', o: 'Tiefsee', f: 'Forschungs-U-Boote tauchen bis in 11.000 m Tiefe – dort ist der Druck 1.000-mal höher als an Land.', b() {
    const v = V(), W = 16, D = 26, cx = 8;
    // Tiefseeboden: dunkler Sand, Felsen, Röhrenwürmer
    ground(v, W, D, (i, j) => ((i * 3 + j * 7) % 11 === 0 ? 'dtan' : (i * 5 + j * 3) % 13 === 0 ? 'dgray' : 'dblue'));
    // Kufen
    for (const x of [cx - 2, cx + 1]) { v.box(x, 4, 1, 16, 1, 1, 'lgray'); for (const z of [6, 12, 17]) v.box(x, z, 1, 1, 2, 1, 'dgray'); v.box(x, 6, 1, 12, 2, 1, 'dgray'); }
    // Rumpf: gelber Zylinder mit Bullaugen, vorne Glaskuppel, hinten verjüngt
    const cy = 3 * 0.4 + 2.9;
    for (let j = 3; j < 21; j++) { const r = j < 6 ? 1.8 + (j - 3) * 0.4 : j > 16 ? 2.9 - (j - 16) * 0.42 : 2.9; discZ(v, j, 1, cy, cx, r, 'yellow', (rr) => (rr > 0.7 && j > 6 && j < 15 && j % 3 === 1 && Math.abs(rr) > 0.7 ? 'yellow' : 'yellow')); }
    for (const j of [8, 11, 14]) for (const s2 of [-1, 1]) { let x = s2 < 0 ? 0 : W - 1; while (!v.get(x, 10, j) && x !== cx) x -= s2; v.set(x, 10, j, 'tblue'); v.set(x, 11, j, 'tblue'); }
    for (let y = 2; y < 15; y++) for (let x = 0; x < W; x++) for (const j of [3, 4]) if (v.get(x, y, j)) v.set(x, y, j, j === 3 ? 'tblue' : 'black');
    v.set(cx - 1, 6, 3, 'tyellow'); v.set(cx, 6, 3, 'tyellow');
    // Turm mit Luke, Periskop, Antenne und Warnlicht
    let T = 3; while (v.get(cx, T, 10)) T++;
    v.box(cx - 1, 9, 2, 4, T, 6, 'yellow'); v.box(cx - 1, 9, 2, 1, T + 2, 2, 'tblue'); v.box(cx - 1, 9, 2, 4, T + 6, 1, 'white');
    v.part('bar', cx - 1, 11, T + 7, 'silver', { h: 6, free: true }); v.part('round', cx, 12, T + 7, 'tred', { w: 1, d: 1, h: 1, free: true });
    // Heck: Propeller im Schutzring, Leitwerk
    let ty = 3; while (v.get(cx, ty, 20)) ty++;
    v.box(cx - 1, 19, 2, 2, ty, 3, 'yellow'); v.box(cx - 1, 20, 2, 1, ty + 3, 1, 'orange');
    for (let k = 0; k < 4; k++) v.set(cx - 1 + (k % 2), 4 + Math.floor(k / 2) * 3, 21, 'dgray');
    v.box(cx - 1, 21, 2, 1, 5, 2, 'silver'); v.box(cx - 2, 22, 4, 1, 4, 4, 'dgray'); v.box(cx - 1, 22, 2, 1, 5, 2, 'black');
    // Greifarm vorne mit Probenkorb
    v.box(cx + 2, 2, 1, 2, 3, 1, 'lgray'); v.box(cx + 2, 1, 1, 1, 3, 3, 'lgray'); v.box(cx + 2, 0, 1, 2, 5, 1, 'dgray');
    v.box(cx - 4, 1, 2, 2, 1, 3, 'silver'); v.box(cx - 4, 1, 2, 2, 4, 1, 'dgray');
    // Tiefsee-Leben: Röhrenwürmer, Anglerfisch mit Leuchtköder, Felsen
    for (const [x, z, n] of [[1, 3, 3], [2, 5, 2], [14, 20, 3], [13, 22, 2], [1, 22, 2]]) { for (let k = 0; k < n; k++) v.part('round', x, z, 1 + k * 3, 'white', { w: 1, d: 1, h: 3 }); v.part('round', x, z, 1 + n * 3, 'red', { w: 1, d: 1, h: 2 }); }
    for (let k = 0; k < 3; k++) v.part('round', 13, 5, 1 + k * 3, 'tclear', { w: 1, d: 1, h: 3 });
    v.box(12, 5, 3, 2, 10, 3, 'dgray'); v.box(11, 5, 1, 2, 10, 1, 'white'); v.set(12, 12, 5, 'tyellow'); v.set(12, 13, 5, 'dgray'); v.set(12, 14, 5, 'tyellow'); v.box(15, 5, 1, 2, 11, 2, 'dgray');
    // Taucher mit Flasche schwebt neben dem Boot
    for (let k = 0; k < 3; k++) v.part('round', 13, 9, 1 + k * 3, 'tclear', { w: 1, d: 1, h: 3 }); v.box(12, 9, 3, 2, 10, 1, 'tclear'); fig(v, 12.5, 9, 11, 'black', 'black', 'yellow'); v.part('round', 13.5, 10, 11, 'yellow', { w: 1, d: 1, h: 3 });
    v.part('rock', 12, 13, 1, 'dgray', { w: 3, d: 3, h: 3 }); v.part('rock', 0, 12, 1, 'black', { w: 2, d: 3, h: 2 });
    return swapXZ(tileTops(v, -2, -2, 20, 30, (x, y, z, c) => y > 2 && c === 'yellow'));
  } },
  { id: 'riff', n: 'Korallenriff', o: 'Rotes Meer', f: 'Korallenriffe bedecken weniger als 1 % des Meeresbodens, beherbergen aber ein Viertel aller Meerestiere.', b() {
    const v = V(), W = 20, D = 16;
    ground(v, W, D, (i, j) => ((i * 3 + j * 7) % 11 === 0 ? 'lyellow' : (i * 5 + j * 3) % 13 === 0 ? 'azure' : 'tan'));
    // Riffsockel aus Felsgestein (Steine, oben Noppen)
    const rh = (i, j) => { const r = Math.hypot((i - 10) * 0.75, (j - 11) * 1.1); return r < 3.5 ? 3 : r < 5.5 ? 2 : r < 7.5 ? 1 : 0; };
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) for (let b2 = 0; b2 < rh(i, j); b2++) v.box(i, j, 1, 1, 1 + b2 * 3, 3, (i * 3 + j * 5 + b2) % 7 < 2 ? 'sblue' : (b2 % 2 ? 'dgray' : 'lgray'));
    const top = (x, z) => { let y = 1; while (v.get(x, y, z)) y++; return y; };
    // Geweihkorallen: Stamm, Äste, Spitzen
    const branch = (x, z, h, c) => { let y = top(x, z); for (let k = 0; k < h; k++) { v.part('round', x, z, y, c, { w: 1, d: 1, h: 3 }); y += 3; if (k < h - 1) { const s2 = k % 2 ? 1 : -1; v.part('plate', s2 < 0 ? x - 2 : x, z, y, c, { w: 3, d: 1, h: 1, free: true }); v.part('round', s2 < 0 ? x - 2 : x + 2, z, y + 1, c, { w: 1, d: 1, h: 2, free: true }); y += 1; } } v.part('round', x, z, y, c, { w: 1, d: 1, h: 1, free: true }); };
    branch(10, 11, 4, 'orange'); branch(4, 4, 3, 'coral'); branch(16, 8, 3, 'yellow'); branch(13, 13, 2, 'dpink');
    // Fächerkorallen (Gitter), Hirnkorallen (Kuppeln), Röhrenschwämme
    // Tischkorallen: flache Scheibe auf kurzem Stamm
    for (const [x, z, c] of [[6, 11, 'teal'], [14, 9, 'lav']]) { const y = top(x, z); v.part('round', x, z, y, c, { w: 1, d: 1, h: 3 }); v.part('round', x - 1, z - 1, y + 3, c, { w: 3, d: 3, h: 1, free: true }); }
    for (const [x, z, c] of [[8, 8, 'lime'], [12, 6, 'coral'], [1, 10, 'purple'], [17, 13, 'lav']]) v.part('dome', x, z, top(x, z), c, { w: 2, d: 2, h: 2 });
    for (const [x, z, c] of [[9, 13, 'yellow'], [11, 9, 'purple']]) { v.part('round', x, z, top(x, z), c, { w: 1, d: 1, h: 3 }); v.part('round', x + 1, z, top(x + 1, z), c, { w: 1, d: 1, h: 2 }); }
    // Anemone mit Clownfischen
    v.part('round', 5, 7, 1, 'pink', { w: 2, d: 2, h: 1 }); for (const [x, z] of [[5, 7], [6, 7], [5, 8], [6, 8]]) v.part('plant', x, z, 2, 'pink', { h: 2, free: true });
    for (const [x, n] of [[2, 3], [9, 2]]) { for (let k = 0; k < n; k++) v.part('round', x, 6, 1 + k * 3, 'tclear', { w: 1, d: 1, h: 3 }); v.box(x - 1, 6, 3, 1, 1 + n * 3, 1, 'orange'); v.set(x, 2 + n * 3, 6, 'white'); v.set(x - 1, 2 + n * 3, 6, 'black'); }
    // Doktorfisch und Falterfisch weiter oben
    for (const [x, z, n, c, c2] of [[15, 2, 4, 'blue', 'yellow'], [18, 3, 3, 'blue', 'yellow']]) { for (let k = 0; k < n; k++) v.part('round', x, z, 1 + k * 3, 'tclear', { w: 1, d: 1, h: 3 }); v.box(x - 1, z, 3, 1, 1 + n * 3, 1, c); v.set(x + 1, 2 + n * 3, z, c2); v.set(x - 1, 2 + n * 3, z, c); }
    // Seestern, Riesenmuschel, Seegras
    v.box(17, 1, 3, 1, 1, 1, 'red'); v.box(18, 0, 1, 3, 1, 1, 'red');
    for (const [x, z] of [[19, 6], [0, 6], [12, 1], [7, 1], [19, 11], [4, 15]]) v.part('plant', x, z, top(x, z), (x + z) % 2 ? 'green' : 'lime', { h: 2, free: true });
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 0 && !rh(x, z) && c === 'azure');
  } },
  { id: 'strandhuette', n: 'Strandhütte', o: 'Südsee', f: 'Kokosnüsse können wochenlang im Meer treiben und an fernen Stränden neue Palmen wachsen lassen.', b() {
    const v = V(); ground(v, 18, 16, (i, j) => (j >= 12 + Math.round(Math.sin(i * 0.7)) ? ((i * 3 + j) % 5 ? 'teal' : 'azure') : (j === 11 + Math.round(Math.sin(i * 0.7)) ? 'white' : ((i * 5 + j * 3) % 11 === 0 ? 'lyellow' : 'tan'))));
    for (const [x, z] of [[3, 1], [10, 1], [3, 9], [10, 9]]) v.part('round', x, z, 1, 'brown', { w: 1, d: 1, h: 6, free: true });
    v.box(2, 1, 10, 9, 7, 1, 'brown'); v.walls(3, 2, 8, 7, 8, 9, 'tan', (i, j, k) => (k % 3 === 2 ? 'dtan' : 'tan'));
    v.part('door', 6, 2, 8, 'brown', { w: 2, d: 1, h: 7, c2: 'dtan' }); v.part('window', 3, 4, 10, 'brown', { w: 2, d: 1, h: 4, r: 1 });
    v.box(2, 1, 10, 9, 17, 1, 'dtan'); // Decke mit Dachüberstand
    v.sub('Dach', () => v.hip(2, 1, 10, 9, 18, 'dtan', 'brown'));
    // Treppe
    for (let s = 0; s < 3; s++) v.box(6, 0 - s + 0, 2, 1, 1, 6 - s * 2, 'brown'), v.box(6, 0, 2, 1, 1, 2, 'brown');
    // Palme: gebogener Stamm aus versetzten Rundsteinen, Palmwedel aus Blättern
    for (let k = 0; k < 6; k++) v.part('round', 14 + (k > 3 ? 1 : 0) * 0, 4, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3, free: true });
    v.part('leaf', 12, 2, 19, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 12.5, 2.5, 20, 'lime', { w: 4, d: 4, h: 1, free: true });
    for (const [x, z] of [[13, 4], [15, 4]]) v.part('round', x, z, 21, 'dbrown', { w: 1, d: 1, h: 1, free: true });
    // Surfbrett, Sonnenschirm mit Liege, Krabbe, Lagerfeuer
    v.box(14, 9, 1, 3, 1, 1, 'orange'); v.box(14, 10, 1, 1, 2, 1, 'white');
    v.part('round', 2, 12, 1, 'white', { w: 1, d: 1, h: 3 }); v.part('round', 2, 12, 4, 'white', { w: 1, d: 1, h: 3 }); v.part('umbrella', 0.5, 10.5, 7, 'red', { w: 4, d: 4, h: 2, c2: 'white', free: true });
    v.box(0, 9, 2, 3, 1, 1, 'blue'); v.box(0, 9, 2, 1, 2, 2, 'blue');
    v.box(16, 5, 1, 1, 1, 1, 'red'); v.set(15, 1, 5, 'red'); v.set(17, 1, 5, 'red');
    v.walls(12, 12, 3, 3, 1, 1, 'dgray'); v.part('round', 13, 13, 1, 'orange', { w: 1, d: 1, h: 1 }); v.part('round', 13, 13, 2, 'tyellow', { w: 1, d: 1, h: 1, free: true });
    fig(v, 11, 9, 1, 'orange', 'blue', 'black');
    return tileTops(v, 0, 0, 18, 16, (x, y, z, c) => y === 0 && (c === 'teal' || c === 'azure' || c === 'white'));
  } },
];

const dinos = [
  { id: 'trex', n: 'T-Rex', o: 'Kreidezeit', f: 'Der T-Rex hatte die stärkste Bisskraft aller Landtiere – rund 6 Tonnen.', b() {
    const v = V(), W = 16, D = 32, cx = 7.5;
    // Urwaldboden mit Farnen, Felsen und Knochen
    ground(v, W, D, (i, j) => ((i * 3 + j * 5) % 13 === 0 ? 'lime' : (i * 7 + j * 3) % 11 === 0 ? 'dtan' : ((i + j) % 9 === 0 ? 'dgreen' : 'green')));
    const col = (y) => (y < 19 ? 'tan' : y > 25 ? 'dbrown' : 'brown');
    // kräftige Beine: Fuß mit Krallen, Unterschenkel, dicker Oberschenkel
    for (const x of [4, 9]) {
      v.box(x - 1, 12, 4, 5, 1, 1, 'dbrown'); for (const dx of [-1, 1, 2]) v.set(x + dx, 1, 11, 'white');
      v.box(x, 13, 2, 3, 2, 9, 'brown'); v.box(x, 12, 2, 4, 11, 6, 'brown');
    }
    // Körper (waagerecht, Bauch hell, Rücken dunkel)
    v.ell(cx, 7.9, 12, 3.7, 3.1, 6.4, 'brown', (i, y) => col(y));
    // Schwanz nach hinten, leicht ansteigend und spitz zulaufend
    for (let z = 17; z < 31; z++) { const t = (z - 17) / 13, w = Math.max(1, Math.round(4 - t * 3)), th = Math.max(2, Math.round(5 - t * 3)), y0 = 18 + Math.floor((z - 17) / 3), x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + th; y++) for (let x = x0; x < x0 + w; x++) v.set(x, y, z, col(y)); }
    // kleine Ärmchen mit Krallen
    for (const s2 of [-1, 1]) { let x = s2 < 0 ? 0 : 15; while (!v.get(x, 19, 9) && x !== 7) x -= s2; for (let z = 5; z <= 9; z++) v.set(x, 19, z, 'brown'); v.set(x, 20, 5, 'white'); }
    // Rückenschuppen
    for (let z = 8; z < 24; z += 2) { let y = 30; while (y > 0 && !v.get(7, y, z)) y--; if (y > 0) { v.set(7, y + 1, z, 'dbrown'); v.set(8, y + 1, z, 'dbrown'); } }
    // Hals schräg nach vorn oben, großer Kopf mit offenem Maul, Zähnen und gelben Augen
    v.box(6, 5, 4, 3, 24, 3, 'brown'); v.box(6, 4, 4, 3, 26, 2, 'brown');
    v.box(5, -3, 6, 9, 27, 1, 'tan');
    for (let z = -3; z < 1; z++) { v.set(5, 28, z, 'white'); v.set(10, 28, z, 'white'); } v.set(6, 28, -3, 'white'); v.set(9, 28, -3, 'white');
    v.box(5, 1, 6, 5, 28, 1, 'brown');
    v.box(5, -3, 6, 9, 29, 1, 'white'); v.box(5, -2, 6, 8, 29, 1, 'brown');
    v.box(5, -3, 6, 9, 30, 3, 'brown'); v.box(6, -3, 4, 1, 30, 2, 'brown');
    v.set(5, 32, 2, 'tyellow'); v.set(10, 32, 2, 'tyellow'); v.set(5, 32, 3, 'black'); v.set(10, 32, 3, 'black');
    v.box(5, -1, 6, 7, 33, 2, 'brown'); v.box(6, -3, 4, 2, 33, 1, 'brown'); v.set(6, 33, -3, 'black'); v.set(9, 33, -3, 'black');
    v.box(5, 1, 6, 2, 35, 1, 'dbrown'); v.box(5, 3, 6, 3, 35, 2, 'brown'); v.box(6, 3, 4, 2, 37, 1, 'dbrown');
    v.set(5, 34, 2, 'dbrown'); v.set(10, 34, 2, 'dbrown');
    // Pflanzen, Felsen, Knochen, kleines Nest
    for (const [x, z] of [[0, 2], [1, 26], [14, 4], [15, 22], [13, 29], [0, 15]]) v.part('plant', x, z, 1, (x + z) % 2 ? 'green' : 'dgreen', { h: 2 });
    v.part('rock', 12, 0, 1, 'lgray', { w: 3, d: 3, h: 3 }); v.part('rock', 0, 9, 1, 'dgray', { w: 2, d: 2, h: 2 });
    v.box(13, 15, 3, 1, 1, 1, 'white'); v.set(13, 1, 14, 'white'); v.set(15, 1, 16, 'white');
    for (let k = 0; k < 3; k++) v.part('round', 1, 30, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3 }); v.part('leaf', -1, 28, 10, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', -0.5, 28.5, 11, 'lime', { w: 4, d: 4, h: 1, free: true });
    return swapXZ(tileTops(v, -2, -5, 20, 34, (x, y, z, c) => y > 26 && c !== 'white'));
  } },
  { id: 'triceratops', n: 'Triceratops', o: 'Kreidezeit', f: 'Triceratops heißt „Dreihorn-Gesicht“. Sein Nackenschild war bis zu 1 m breit.', b() {
    const v = V(), W = 18, D = 32, cx = 8.5;
    ground(v, W, D, (i, j) => ((i * 3 + j * 5) % 13 === 0 ? 'lime' : (i * 7 + j * 3) % 11 === 0 ? 'dtan' : ((i + j) % 9 === 0 ? 'dgreen' : 'green')));
    const col = (y) => (y < 12 ? 'nougat' : y > 20 ? 'brown' : 'orange');
    // vier stämmige Beine mit dunklen Füßen
    for (const [x, z, h] of [[4, 4, 7], [10, 4, 7], [4, 15, 9], [10, 15, 9]]) { v.box(x, z - 1, 3, 4, 1, 1, 'dbrown'); v.box(x, z, 3, 3, 2, h, 'orange'); for (const dx of [0, 2]) v.set(x + dx, 1, z - 1, 'white'); }
    // massiger Körper, Rücken mit dunklen Streifen
    v.ell(cx, 6.6, 12.5, 4.2, 3.2, 7, 'orange', (i, y, j) => col(y));
    // Schwanz zum Boden hin (von der Spitze aus aufgebaut)
    for (let z = 19; z <= 29; z++) { const y0 = Math.max(1, Math.round(1 + (29 - z) * 1.25)), th = 3 + Math.floor((29 - z) / 3), w = z < 23 ? 4 : z < 27 ? 2 : 1, x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + th; y++) for (let x = x0; x < x0 + w; x++) v.set(x, y, z, col(y)); }
    // Kopf: kräftiger Schädel, Papageienschnabel, großes Nackenschild, drei Hörner
    v.box(6, 2, 5, 5, 9, 3, 'orange'); v.box(6, 1, 5, 6, 12, 4, 'orange'); v.box(7, -2, 3, 5, 10, 1, 'orange'); v.box(7, -1, 3, 3, 11, 2, 'orange'); v.box(7, -2, 3, 1, 11, 2, 'dgray'); v.box(7, -1, 3, 2, 13, 1, 'orange');
    v.set(6, 14, 3, 'black'); v.set(10, 14, 3, 'black');
    // Nackenschild: wird nach oben breiter, gefleckter Rand
    for (let k = 0; k < 8; k++) { const hw = 3 + Math.min(k, 4) * 0.5 + (k > 5 ? -1 : 0), y = 16 + k; for (let x = Math.round(cx - hw); x < Math.round(cx + hw); x++) for (const z of [5, 6]) v.set(x, y, z, z === 5 && (x + k) % 3 === 0 && k > 1 ? 'dred' : 'nougat'); }
    // Hörner: zwei lange über den Augen, eins auf der Nase (schräg nach vorn oben)
    for (const x of [6, 10]) { v.set(x, 16, 2, 'lyellow'); v.set(x, 17, 2, 'lyellow'); v.set(x, 17, 1, 'lyellow'); v.set(x, 18, 1, 'lyellow'); v.set(x, 18, 0, 'white'); v.set(x, 19, 0, 'white'); v.set(x, 19, -1, 'white'); }
    v.set(8, 14, 0, 'lyellow'); v.set(8, 15, 0, 'lyellow'); v.set(8, 15, -1, 'white');
    // Farne, Palmfarne, Felsen
    for (const [x, z] of [[0, 3], [1, 28], [16, 2], [17, 22], [15, 30], [0, 18]]) v.part('plant', x, z, 1, (x + z) % 2 ? 'lime' : 'dgreen', { h: 2 });
    for (let k = 0; k < 3; k++) v.part('round', 15, 27, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3 }); v.part('leaf', 13, 25, 10, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 13.5, 25.5, 11, 'lime', { w: 4, d: 4, h: 1, free: true });
    v.part('rock', 1, 9, 1, 'dgray', { w: 2, d: 3, h: 3 }); v.part('rock', 14, 12, 1, 'lgray', { w: 2, d: 2, h: 2 });
    return swapXZ(tileTops(v, -2, -5, 22, 34, (x, y, z, c) => y > 18 && c === 'brown'));
  } },
  { id: 'brachio', n: 'Brachiosaurus', o: 'Jurazeit', f: 'Der Brachiosaurus war bis zu 13 m hoch und fraß täglich mehrere Hundert Kilo Blätter.', b() {
    const v = V(), W = 16, D = 34, cx = 7.5;
    ground(v, W, D, (i, j) => ((i * 3 + j * 5) % 13 === 0 ? 'lime' : (i * 7 + j * 3) % 11 === 0 ? 'dtan' : ((i + j) % 9 === 0 ? 'dgreen' : 'green')));
    const col = (y) => (y < 22 ? 'lgray' : y > 28 ? 'dblue' : 'sblue');
    // lange Säulenbeine (vorne höher – Rücken fällt nach hinten ab)
    for (const [x, z, h] of [[5, 12, 20], [9, 12, 20], [5, 21, 16], [9, 21, 16]]) { v.box(x, z - 1, 2, 3, 1, 1, 'dgray'); v.box(x, z, 2, 2, 2, h, 'sblue'); }
    v.ell(cx, 10, 17, 3.6, 2.9, 7.2, 'sblue', (i, y) => col(y));
    // langer Hals schräg nach vorn oben, kleiner Kopf mit Nasenhöcker
    for (let k = 0; k < 15; k++) { const z = 11 - Math.floor(k * 0.55), y0 = 27 + k * 2, w = k < 4 ? 3 : 2, x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + 4; y++) for (let x = x0; x < x0 + w; x++) for (let dz = 0; dz < 2; dz++) v.set(x, y, z + dz, col(Math.min(y, 28))); }
    const H = 27 + 14 * 2 + 2;
    v.box(6, 0, 3, 5, H, 3, 'sblue'); v.box(6, -1, 3, 2, H, 2, 'sblue'); v.box(7, 1, 1, 2, H + 3, 2, 'sblue');
    v.set(6, H + 2, 2, 'black'); v.set(8, H + 2, 2, 'black'); v.box(6, -1, 3, 1, H, 1, 'dgray');
    // Schwanz bis zum Boden (von der Spitze aus aufgebaut)
    for (let z = 24; z <= 33; z++) { const y0 = Math.max(1, Math.round(1 + (33 - z) * 1.7)), th = 3 + Math.floor((33 - z) / 3), w = z < 28 ? 3 : z < 31 ? 2 : 1, x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + th; y++) for (let x = x0; x < x0 + w; x++) v.set(x, y, z, col(Math.min(y, 28))); }
    // hoher Baum mit Blätterkrone, an dem er frisst; Palmfarne, Felsen
    for (let k = 0; k < 18; k++) v.part('round', 12, 2, 1 + k * 3, k % 3 ? 'brown' : 'dbrown', { w: 2, d: 2, h: 3 });
    const ty = 55; [[7, 'green'], [6, 'dgreen'], [7, 'lime'], [5, 'green'], [4, 'dgreen']].forEach(([s2, c], i) => v.part('leaf', 13 - s2 / 2, 3 - s2 / 2, ty + i, c, { w: s2, d: s2, h: 1, r: i % 4, free: true }));
    for (let k = 0; k < 4; k++) v.part('round', 1, 30, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3 }); v.part('leaf', -1, 28, 13, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', -0.5, 28.5, 14, 'lime', { w: 4, d: 4, h: 1, free: true });
    for (const [x, z] of [[0, 3], [15, 30], [14, 14], [0, 18], [3, 33]]) v.part('plant', x, z, 1, (x + z) % 2 ? 'lime' : 'dgreen', { h: 2 });
    v.part('rock', 13, 22, 1, 'lgray', { w: 2, d: 3, h: 3 });
    return swapXZ(tileTops(v, -2, -5, 20, 36, (x, y, z, c) => y > 28 && c === 'dblue'));
  } },
  { id: 'vulkan', n: 'Vulkan', o: 'Urzeit-Insel', f: 'Auf der Erde gibt es rund 1.500 aktive Vulkane – viele davon unter dem Meer.', b() {
    const v = V(), W = 24, D = 24, cx = 12, cz = 13;
    // Urzeit-Insel: Meer vorne, Strand, Dschungel um den Berg
    ground(v, W, D, (i, j) => (j < 2 ? ((i * 3 + j) % 5 ? 'blue' : 'azure') : j < 4 ? 'tan' : ((i * 3 + j * 5) % 7 === 0 ? 'lime' : (i + j) % 5 === 0 ? 'dgreen' : 'green')));
    // Vulkankegel aus Gesteinslagen, zwei Lavaströme nach vorne
    const lava = (a, lv) => lv > 1 && (Math.abs(a + 1.2 + Math.sin(lv) * 0.08) < 0.2 || Math.abs(a + 2.2) < 0.15 && lv > 4);
    for (let lv = 0; lv < 12; lv++) v.cyl(cx, cz, 9.5 - lv * 0.72, 1 + lv * 3, 3, 'dgray', 0, (i, k, j, c, a) => (lava(a, lv) ? (k === 2 ? 'torange' : 'orange') : (lv > 9 ? 'dbrown' : (lv < 1 ? 'dgreen' : (lv % 4 === 3 ? 'black' : c)))));
    // Krater mit glühender Lava, Rauchwolke
    v.cyl(cx, cz, 2.2, 34, 3, 'dbrown', 1); v.cyl(cx, cz, 1.4, 34, 2, 'torange'); v.cyl(cx, cz, 1, 36, 1, 'tyellow');
    v.part('round', cx - 1, cz - 1, 37, 'dgray', { w: 2, d: 2, h: 3, free: true });
    v.part('round', cx - 1.5, cz - 1.5, 40, 'lgray', { w: 3, d: 3, h: 3, free: true }); v.part('round', cx - 2, cz - 2, 43, 'white', { w: 4, d: 4, h: 3, free: true }); v.part('round', cx - 1.5, cz - 1, 46, 'lgray', { w: 3, d: 3, h: 3, free: true }); v.part('dome', cx - 1, cz - 0.5, 49, 'white', { w: 2, d: 2, h: 2, free: true });
    // Lavasee am Fuß, Felsbrocken
    v.box(cx - 5, 3, 3, 2, 1, 1, 'torange'); v.set(cx - 4, 1, 3, 'tyellow');
    v.part('rock', 19, 4, 1, 'black', { w: 2, d: 2, h: 2 }); v.part('rock', 3, 5, 1, 'dgray', { w: 2, d: 2, h: 2 });
    // Palmen und Farne, kleine Dinos
    for (const [x, z] of [[1, 8], [21, 9], [2, 21], [21, 21]]) tree(v, x, z, 1, { trunk: 3, r: 1.6, leaf: 'lime' });
    for (const [x, z] of [[5, 4], [17, 3], [22, 15], [0, 15]]) v.part('plant', x, z, 1, 'dgreen', { h: 2 });
    for (const [x, z, c] of [[8, 2, 'sblue'], [15, 2, 'orange']]) { v.box(x, z, 1, 1, 1, 3, c); v.box(x + 2, z, 1, 1, 1, 3, c); v.box(x, z, 3, 1, 4, 3, c); v.box(x + 3, z, 1, 1, 6, 4, c); v.box(x + 3, z, 2, 1, 10, 2, c); v.box(x - 1, z, 1, 1, 6, 1, c); }
    v.hollow();
    return tileTops(v, 0, 0, W, D, (x, y, z, c) => y === 0 && z < 4 || c === 'torange');
  } },
  { id: 'flugsaurier', n: 'Flugsaurier', o: 'Kreidezeit', f: 'Der Quetzalcoatlus hatte eine Flügelspannweite von etwa 11 m – so groß wie ein kleines Flugzeug.', b() {
    const v = V(), W = 18, D = 16;
    // Felsküste: Meer vorne, Strand, hinten eine hohe Klippe aus Steinen (Noppen oben, Moos, Nest)
    const isSea = (i, j) => j < 3.6 + Math.sin(i * 0.8) * 0.9 + i * 0.12;
    ground(v, W, D, (i, j) => (isSea(i, j) ? ((i * 3 + j * 5) % 7 === 0 ? 'sky' : (j < 2 ? 'blue' : 'azure')) : (isSea(i, j - 1) ? 'white' : ((i * 5 + j * 3) % 11 === 0 ? 'dtan' : 'tan'))));
    const cliffH = (i, j) => { const r = Math.hypot((i - 15.5) * 0.8, j - 14.5); return r < 4.5 ? 5 : r < 6.5 ? 4 : r < 8.5 ? 3 : r < 10 ? 2 : r < 11.5 ? 1 : 0; };
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { const h = cliffH(i, j); for (let b = 0; b < h; b++) v.box(i, j, 1, 1, 1 + b * 3, 3, (i * 7 + j * 3 + b * 5) % 13 < 2 ? 'dtan' : (['dgray', 'dgray', 'lgray', 'dgray', 'lgray'][b])); if (h && (i * 3 + j * 7) % 5 < 2) v.set(i, 1 + h * 3, j, (i + j) % 3 ? 'green' : 'dgreen'); }
    for (const [x, z] of [[2, 12], [9, 11], [6, 9], [14, 7], [11, 11], [4, 14], [16, 9]]) { let y = 1; while (v.get(x, y, z)) y++; v.part('plant', x, z, y, (x + z) % 2 ? 'green' : 'lime', { h: 2, free: true }); }
    // Nest oben auf der Klippe mit drei Eiern
    v.walls(13, 12, 4, 4, 16, 1, 'dbrown', (i, j) => ((i + j) % 2 ? 'brown' : 'dbrown')); v.box(14, 13, 2, 2, 16, 1, 'dtan');
    v.part('round', 14, 13, 17, 'white', { w: 1, d: 1, h: 2 }); v.part('round', 15, 14, 17, 'lyellow', { w: 1, d: 1, h: 2 }); v.part('round', 15, 13, 17, 'white', { w: 1, d: 1, h: 2 });
    v.part('rock', 1, 0, 1, 'dgray', { w: 2, d: 2, h: 2 }); v.part('rock', 12, 1, 1, 'lgray', { w: 1, d: 1, h: 1 });
    // Ständer: dunkler Fuß auf einer Felsstufe, schlanke Glas-Säule
    const cx = 9, cz = 8, y0 = 10;
    v.part('round', cx, cz, y0, 'black', { w: 1, d: 1, h: 3 });
    for (let k = 0; k < 6; k++) v.part('round', cx, cz, y0 + 3 + k * 3, 'tclear', { w: 1, d: 1, h: 3, free: true });
    const Y = y0 + 21; // Unterseite Körper
    // Körper unten: weißer Bauch auf dem Ständer
    v.box(9, 6, 2, 6, Y, 1, 'white'); v.box(8, 4, 4, 9, Y + 1, 1, 'white');
    // Flügel: zweilagig, nach außen in Stufen ansteigend (V-Form). Untere Lage = tragendes Gerüst (braun),
    // obere Lage = Flughaut mit Knochen-Vorderkante; an den Stufen läuft das braune Gerüst als „Fingerknochen“ durch.
    const L = 15, zle0 = (d) => (d <= 7 ? 4 + Math.round(d * 0.15) : 5 + Math.round((d - 7) * 0.8));
    const zte = [], zl = []; const zle = (d) => zl[d]; for (let d = 0; d < L; d++) { zl[d] = d ? Math.min(zle0(d), zte[d - 1] - 1) : zle0(d); const c = Math.max(1, Math.round(9 * Math.pow(1 - d / (L + 0.3), 0.75))); zte[d] = Math.min(zle(d) + c, d ? zte[d - 1] : 99); if (zte[d] <= zle(d)) zte[d] = zle(d) + 1; }
    const yb = (d) => Y + 2 + Math.floor(Math.max(0, d) / 3);
    const top = new Map();
    for (const s of [-1, 1]) for (let d = -2; d < L; d++) {
      const dd = Math.max(0, d), x = s < 0 ? 7 - d : 12 + d;
      for (let z = zle(dd); z < zte[dd]; z++) { v.set(x, yb(d), z, 'brown'); v.set(x, yb(d) + 1, z, 'brown'); top.set(x + ',' + z, [d, z - zle(dd), zte[dd] - 1 - z]); }
    }
    for (const [k, [d, fz, bz]] of top) {
      const [x, z] = k.split(',').map(Number), y = yb(d) + 1, s = x < 9.5 ? -1 : 1;
      if (d < 0) { v.set(x, y, z, 'tan'); continue; }
      const step = v.get(x + s, y, z) && v.get(x + s, y + 1, z);
      if (step) continue; // Gerüst bleibt sichtbar (Knochenlinie)
      const le = fz < (d < 5 ? 2 : 1);
      v.set(x, y, z, le ? (d > L - 4 ? 'dbrown' : 'brown') : (bz === 0 && fz > 1 ? 'dtan' : (fz % 3 === 2 ? 'orange' : 'nougat')));
    }
    // Rücken (liegt auf der Flügelwurzel) und Beine mit Krallen nach hinten
    v.box(8, 4, 4, 8, Y + 4, 1, 'tan'); v.box(9, 5, 2, 6, Y + 5, 1, 'brown');
    for (const x of [8, 11]) { v.box(x, 12, 1, 3, Y + 3, 1, 'tan'); v.set(x, Y + 3, 15, 'tan'); }
    // Hals schräg nach vorne oben
    v.box(9, 3, 2, 2, Y + 5, 1, 'tan'); v.box(9, 2, 2, 2, Y + 6, 1, 'tan');
    // Unterkiefer (lang und spitz), Kopf, Oberschnabel, Kamm nach hinten
    const H = Y + 7;
    v.box(9, -5, 2, 8, H, 1, 'lyellow');
    v.box(9, -5, 2, 7, H + 1, 1, 'lyellow'); v.box(9, -5, 2, 1, H + 1, 1, 'dtan'); v.box(9, -1, 2, 3, H + 2, 1, 'lyellow');
    v.box(9, 2, 2, 3, H + 1, 4, 'tan');
    v.set(9, H + 3, 2, 'black'); v.set(10, H + 3, 2, 'black');
    v.box(9, 2, 2, 3, H + 5, 1, 'red'); v.box(9, 3, 2, 4, H + 6, 1, 'red'); v.box(9, 5, 2, 4, H + 7, 1, 'red'); v.box(9, 7, 2, 3, H + 8, 1, 'dred');
    const stepC = (x, y, z) => [-1, 1].some((dx) => v.get(x + dx, y, z) && v.get(x + dx, y + 1, z));
    tileTops(v, -20, -8, 40, 20, (x, y, z, c) => (y >= Y && !stepC(x, y, z)) || (y === 0 && (c === 'azure' || c === 'blue' || c === 'sky' || c === 'white')));
    return v;
  } },
  { id: 'stego', n: 'Stegosaurus', o: 'Jurazeit', f: 'Der Stegosaurus hatte ein Gehirn so groß wie eine Walnuss – bei einem Körper so groß wie ein Bus.', b() {
    const v = V(), W = 16, D = 32, cx = 7.5;
    ground(v, W, D, (i, j) => ((i * 3 + j * 5) % 13 === 0 ? 'lime' : (i * 7 + j * 3) % 11 === 0 ? 'dtan' : ((i + j) % 9 === 0 ? 'dgreen' : 'green')));
    const col = (y) => (y < 11 ? 'sgreen' : y > 17 ? 'dgreen' : 'teal');
    // kurze Vorderbeine, lange Hinterbeine (Rücken wölbt sich hoch)
    for (const [x, z, h] of [[5, 8, 7], [9, 8, 7], [5, 17, 10], [9, 17, 10]]) { v.box(x, z - 1, 2, 3, 1, 1, 'dgray'); v.box(x, z, 2, 2, 2, h, 'teal'); }
    v.ell(cx, 6.3, 13.5, 3.4, 3.0, 7, 'teal', (i, y) => col(y));
    // Kopf grast an einem bemoosten Stein, Hals steigt zum Körper an
    v.box(6, 1, 4, 3, 1, 3, 'dgray'); v.box(6, 1, 4, 3, 4, 1, 'green');
    v.box(6, 1, 3, 4, 5, 3, 'teal'); v.box(6, 0, 3, 1, 5, 2, 'sgreen'); v.set(6, 7, 1, 'black'); v.set(8, 7, 1, 'black');
    v.box(6, 4, 3, 2, 7, 3, 'teal'); v.box(6, 5, 3, 2, 9, 3, 'teal');
    // Schwanz: steigt nach hinten an, am Ende vier Stacheln
    for (let z = 20; z < 31; z++) { const t = (z - 20) / 10, w = z < 24 ? 3 : z < 28 ? 2 : 1, th = Math.max(2, Math.round(4 - t * 2)), y0 = 12 + Math.min(4, Math.floor((z - 20) / 2)), x0 = Math.round(cx - w / 2); for (let y = y0; y < y0 + th; y++) for (let x = x0; x < x0 + w; x++) v.set(x, y, z, col(y)); }
    for (const z of [27, 29]) { let y = 30; while (!v.get(7, y, z)) y--; for (let x = 4; x < 12; x++) v.set(x, y, z, 'white'); v.set(4, y + 1, z, 'white'); v.set(11, y + 1, z, 'white'); }
    // Rückenplatten: zwei versetzte Reihen, rot/orange, nach oben spitz
    for (let z = 6; z < 26; z += 3) {
      for (const [x, dz] of [[7, 0], [8, 1]]) {
        const zz = z + dz; let y = 30; while (y > 0 && !v.get(x, y, zz + 1)) y--; if (y <= 0) continue;
        const big = zz > 9 && zz < 22, c = (zz % 2) ? 'orange' : 'red';
        v.set(x, y + 1, zz, c); v.set(x, y + 1, zz + 1, c); v.set(x, y + 1, zz + 2, c); v.set(x, y + 2, zz, c); v.set(x, y + 2, zz + 1, c); v.set(x, y + 2, zz + 2, c);
        if (big) { v.set(x, y + 3, zz + 1, c); v.set(x, y + 3, zz, c); v.set(x, y + 4, zz + 1, c); v.set(x, y + 5, zz + 1, 'yellow'); } else v.set(x, y + 3, zz + 1, 'yellow');
      }
    }
    // Farne, Schachtelhalme, Felsen
    for (const [x, z] of [[0, 3], [1, 28], [14, 2], [15, 22], [13, 30], [0, 16], [11, 0]]) v.part('plant', x, z, 1, (x + z) % 2 ? 'lime' : 'dgreen', { h: 2 });
    for (const [x, z, n] of [[13, 10, 3], [14, 11, 4], [13, 12, 2]]) { for (let k = 0; k < n; k++) v.part('round', x, z, 1 + k * 3, k % 2 ? 'lime' : 'green', { w: 1, d: 1, h: 3 }); v.part('plant', x, z, 1 + n * 3, 'green', { h: 2, free: true }); }
    v.part('rock', 1, 9, 1, 'lgray', { w: 2, d: 2, h: 2 });
    return swapXZ(tileTops(v, -2, -5, 20, 34, (x, y, z, c) => y > 17 && c === 'dgreen'));
  } },
  { id: 'nest', n: 'Dino-Nest', o: 'Ausgrabungsstätte', f: 'Dinosaurier-Eier waren erstaunlich klein – selbst die größten nur etwa so groß wie ein Fußball.', b() {
    const v = V(), cx = 7, cz = 7;
    // Urzeit-Boden: Sand, Erde, etwas Moos
    ground(v, 16, 15, (i, j) => ((i * 5 + j * 3) % 11 === 0 ? 'dtan' : (i * 3 + j * 7) % 13 === 0 ? 'green' : ((i + j) % 7 === 0 ? 'nougat' : 'tan')));
    // Nest: Ring aus Zweigen (zwei Brauntöne), innen weiches Polster
    v.cyl(cx, cz, 5.2, 1, 3, 'brown', 1.6, (i, k, j, c, a) => (Math.floor((a + 3.2) * 3 + k) % 3 === 0 ? 'dbrown' : c));
    v.cyl(cx, cz, 5.6, 4, 1, 'dbrown', 1.2, (i, k, j, c, a) => (Math.floor((a + 3.2) * 4) % 2 ? 'brown' : 'dbrown'));
    v.cyl(cx, cz, 3.8, 1, 1, 'dtan');
    // Eier (rund, gefleckt): Rundsteine mit Kuppel
    for (const [x, z, c] of [[4, 5, 'white'], [7, 4, 'lyellow'], [9, 7, 'white'], [5, 8, 'sky']]) { v.part('round', x, z, 2, c, { w: 2, d: 2, h: 3 }); v.part('round', x, z, 5, c, { w: 2, d: 2, h: 2 }); v.part('dome', x, z, 7, c, { w: 2, d: 2, h: 2 }); }
    // schlüpfendes Baby: untere Eierschale, Kopf und Hals schauen heraus
    v.part('round', 7, 8, 2, 'white', { w: 2, d: 2, h: 3 });
    v.box(7, 8, 2, 2, 5, 3, 'lime'); v.box(7, 7, 2, 2, 8, 3, 'lime'); v.box(7, 6, 2, 1, 8, 2, 'lime'); v.set(7, 9, 7, 'black'); v.set(8, 9, 7, 'black'); v.box(7, 8, 2, 1, 11, 1, 'green');
    v.part('round', 2, 9, 1, 'dtan', { w: 2, d: 2, h: 1 }); v.box(2, 9, 2, 2, 2, 3, 'orange'); v.box(2, 8, 2, 2, 5, 3, 'orange'); v.set(2, 6, 8, 'black'); v.set(3, 6, 8, 'black'); v.box(2, 11, 1, 1, 2, 1, 'orange');
    for (const [x, z] of [[9, 5], [4, 7]]) v.part('cheese', x, z, 2, 'white', { w: 1, d: 1, h: 1, r: (x + z) % 4 });
    // Farne, Palmfarn, Felsen, Knochen
    for (const [x, z] of [[0, 1], [1, 13], [14, 2], [13, 12], [15, 8]]) v.part('plant', x, z, 1, (x + z) % 2 ? 'green' : 'dgreen', { h: 2 });
    for (let k = 0; k < 4; k++) v.part('round', 14, 13, 1 + k * 3, k % 2 ? 'dbrown' : 'brown', { w: 1, d: 1, h: 3 });
    v.part('leaf', 12, 11, 13, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 12.5, 11.5, 14, 'lime', { w: 4, d: 4, h: 1, free: true });
    v.part('rock', 0, 9, 1, 'dgray', { w: 2, d: 3, h: 3 }); v.part('rock', 13, 5, 1, 'lgray', { w: 2, d: 2, h: 2 });
    v.box(1, 3, 3, 1, 1, 1, 'white'); v.box(1, 2, 1, 3, 1, 1, 'white'); v.box(3, 2, 1, 3, 1, 1, 'white');
    // Fußabdrücke der Dino-Mama
    for (const [x, z] of [[11, 13], [13, 0], [2, 0]]) { v.set(x, 0, z, 'dtan'); v.set(x + 1, 0, z, 'dtan'); }
    tileTops(v, 0, 0, 16, 15, (x, y, z, c) => y === 4 || (y === 1 && c === 'white'));
    return v;
  } },
  { id: 'ausgrabung', n: 'Ausgrabung', o: 'Museum für Naturkunde', f: 'Im Berliner Naturkundemuseum steht das höchste aufgebaute Dinosaurierskelett der Welt – ein Giraffatitan.', b() {
    const v = V(), W = 26, D = 17, P = [3, 3, 21, 11]; // Grube x0,z0,x1,z1
    const inPit = (i, j) => i >= P[0] && i < P[2] && j >= P[1] && j < P[3];
    ground(v, W, D, (i, j) => (inPit(i, j) ? ((i * 3 + j * 5) % 7 === 0 ? 'dbrown' : (i + j) % 4 === 0 ? 'brown' : 'nougat') : 'dtan'));
    // Gelände eine Stufe höher (Erdschichten), Grube ausgehoben
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) if (!inPit(i, j)) { v.set(i, 1, j, 'brown'); v.set(i, 2, j, 'nougat'); v.set(i, 3, j, (i * 5 + j * 3) % 11 === 0 ? 'green' : ((i + j) % 6 === 0 ? 'dtan' : 'tan')); }
    // T-Rex-Skelett im Boden: Schädel mit Augenhöhle und Zähnen, Wirbelsäule, Rippen, Beine, Schwanz
    v.box(4, 5, 4, 3, 1, 2, 'white'); v.box(4, 5, 3, 3, 3, 1, 'white'); v.set(5, 2, 5, 'black'); v.set(5, 3, 5, 'white');
    v.box(4, 4, 4, 1, 1, 1, 'white'); for (const x of [4, 5, 6, 7]) v.part('cone', x, 4, 2, 'lyellow', { w: 1, d: 1, h: 1 });
    v.box(8, 6, 1, 1, 1, 1, 'white');
    for (let x = 8; x < 20; x++) v.part('round', x, 6 + (x > 15 ? 1 : 0) - (x < 10 ? 0 : 0), 1, x % 2 ? 'white' : 'lyellow', { w: 1, d: 1, h: 1 });
    for (const x of [9, 11, 13]) { v.part('plate', x, 4, 2, 'white', { w: 1, d: 5, h: 1, free: true }); }
    for (const [x, z] of [[14, 7], [16, 8]]) { v.box(x, z + 1, 1, 2, 1, 1, 'white'); v.part('round', x, z + 3, 1, 'lyellow', { w: 1, d: 1, h: 1 }); v.box(x, z, 1, 1, 1, 1, 'white'); }
    v.box(12, 8, 1, 2, 1, 1, 'white'); v.box(12, 3, 1, 1, 1, 1, 'white');
    // Werkzeug, Eimer, Leiter in die Grube, Forscherinnen und Forscher
    fig(v, 10, 9, 1, 'orange', 'dtan', 'dbrown'); fig(v, 17, 4, 1, 'lime', 'dblue', 'black');
    fig(v, 22, 13, 4, 'white', 'dgray', 'orange');
    v.part('round', 19, 9, 1, 'red', { w: 1, d: 1, h: 2 }); v.part('round', 7, 9, 1, 'yellow', { w: 1, d: 1, h: 2 });
    v.part('ladder', 20, 7, 1, 'brown', { w: 1, d: 1, h: 6, r: 3 });
    // Absperrung mit Pfosten und Seil
    for (const [x, z] of [[2, 2], [8, 2], [14, 2], [20, 2], [21, 6], [21, 11], [2, 11], [11, 11]]) v.part('round', x, z, 4, 'yellow', { w: 1, d: 1, h: 3 });
    // Zelt: vier Pfosten, Plane, Tisch mit Fundstücken und Laptop
    for (const [x, z] of [[1, 12], [7, 12], [1, 16], [7, 16]]) { v.part('round', x, z, 4, 'dbrown', { w: 1, d: 1, h: 3 }); v.part('round', x, z, 7, 'dbrown', { w: 1, d: 1, h: 3 }); v.part('round', x, z, 10, 'dbrown', { w: 1, d: 1, h: 3 }); }
    v.box(1, 12, 7, 5, 13, 1, 'white'); v.box(1, 12, 7, 5, 14, 1, 'orange'); v.box(2, 13, 5, 3, 15, 1, 'orange'); v.box(3, 13, 3, 3, 16, 1, 'white');
    v.box(3, 14, 1, 1, 4, 3, 'dgray'); v.box(5, 14, 1, 1, 4, 3, 'dgray'); v.box(2, 14, 5, 2, 7, 1, 'brown');
    v.part('round', 2, 14, 8, 'white', { w: 1, d: 1, h: 2 }); v.box(4, 14, 2, 1, 8, 1, 'dgray'); v.box(4, 15, 2, 1, 8, 1, 'lgray'); v.box(4, 15, 2, 1, 9, 2, 'black');
    // Kisten mit Fundstücken, Sieb, Laterne
    v.part('crate', 22, 2, 4, 'brown', { w: 2, d: 2, h: 3 }); v.part('crate', 24, 2, 4, 'brown', { w: 2, d: 2, h: 3 }); v.part('crate', 23, 4, 4, 'nougat', { w: 2, d: 2, h: 3 });
    v.box(12, 13, 3, 3, 4, 3, 'brown'); v.box(13, 14, 1, 1, 4, 3, null); v.box(12, 13, 3, 3, 7, 1, 'lgray');
    v.part('lamp', 24, 15, 4, 'black', { h: 11 });
    tileTops(v, 0, 0, W, D, (x, y, z, c) => (y === 3 && c !== 'green') || y === 16 || (y === 8 && c !== 'white'));
    return v;
  } },
];

export const SERIES_B = [
  { id: 'garten', n: 'Garten & Park', c: '#a5c93a', ic: '🌷', sets: garten },
  { id: 'weltraum', n: 'Weltraum', c: '#6c3d99', ic: '🚀', sets: weltraum },
  { id: 'welt', n: 'Wahrzeichen der Welt', c: '#d9a72e', ic: '🗼', sets: welt },
  { id: 'winter', n: 'Winterzauber', c: '#9fd3ef', ic: '⛄', sets: winter },
  { id: 'meer', n: 'Piraten & Meer', c: '#1b9a8e', ic: '🏴‍☠️', sets: meer },
  { id: 'dinos', n: 'Dino-Welt', c: '#7a4a2a', ic: '🦕', sets: dinos },
];
