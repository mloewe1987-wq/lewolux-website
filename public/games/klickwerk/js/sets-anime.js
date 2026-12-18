// Klickwerk – Serie „Anime“: eigene Figuren und Szenen im Anime-Stil (keine Figuren/Marken aus echten Serien)
// Wer alle 5 Sets gebaut hat, bekommt das Master-Set geschenkt (Feld master an der Serie).
import { V, tree, flowers, bushes, fence, figure, wheel } from './kit.js';

/* ================= Hilfen ================= */
/** Bodenplatte mit Farbmuster je Zelle: fn(i,j) → Farbe */
function ground(v, w, d, fn, x0 = 0, z0 = 0, y = 0) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const c = fn(i, j); if (c) v.set(x0 + i, y, z0 + j, c); } return v; }
/** Abschluss: alle obersten, getragenen Flächen glatt (Fliesen) – außer dort, wo etwas daraufsteht (dann Noppen) */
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
/** Anime-Figur zum Selberbauen (4 Teile). o: c Oberteil, c2 Hose, c3 Haare, c4 Augen/Akzent, hs Frisur (9 = Pilotenhelm),
 *  ex Augen (0 normal, 1 ^^, 2 erschrocken, 3 entschlossen), mo Mund (0 Lächeln, 1 Grinsen, 2 lachend, 3 „o“, 4 „ω“),
 *  outfit (siehe bricks.js), bottom (0 Hose, 1 Rock, 2 Hakama), r Blickrichtung (2 = nach vorn) */
const OUTFIT = { plain: 0, uniform: 1, sailor: 2, apron: 3, dress: 4, overall: 5, suit: 6, miko: 7, coat: 8, police: 9 };
function afig(v, x, z, y, o = {}) {
  const out = typeof o.outfit === 'string' ? OUTFIT[o.outfit] : (o.outfit || 0);
  figure(v, 'a', x, z, y, { c: o.c || 'white', c2: o.c2 || 'dblue', c3: o.c3 || 'black', c4: o.c4 || 'azure', eye: o.eye, outfit: out, bottom: o.seat ? 3 : o.bottom || 0, hs: o.hs || 0, face: (o.ex || 0) + 10 * (o.mo ?? 0), skin: 'peach', r: o.r ?? 2 });
  return v;
}
/** durchsichtiger Ständer aus Glas-Rundsteinen (n Steine) – trägt „schwebende“ Dinge */
function rod(v, x, z, y, n, c = 'tclear') { for (let k = 0; k < n; k++) v.part('round', x, z, y + k * 3, c, { w: 1, d: 1, h: 3, free: true }); return y + n * 3; }
/** Papierlaterne (Chōchin): schwarze Kappen, leuchtender Körper */
function chochin(v, x, z, y, c = 'tred', s = 1) {
  v.part('round', x, z, y, 'black', { w: s, d: s, h: 1, free: true });
  v.part('round', x, z, y + 1, c, { w: s, d: s, h: 3, free: true });
  if (s > 1) v.part('round', x, z, y + 4, c, { w: s, d: s, h: 3, free: true });
  v.part('round', x, z, y + (s > 1 ? 7 : 4), 'black', { w: s, d: s, h: 1, free: true });
  return y + (s > 1 ? 8 : 5);
}
/** Ramen-Schüssel 2×2 mit Nudeln, Narutomaki, Lauch und Stäbchen */
function ramenBowl(v, x, z, y, c = 'dred') {
  v.part('round', x, z, y, c, { w: 2, d: 2, h: 2, free: true });
  v.part('round', x, z, y + 2, 'lyellow', { w: 2, d: 2, h: 1, free: true });
  v.part('rtile', x, z, y + 3, 'white', { w: 1, d: 1, h: 1, free: true });
  v.part('tile', x + 1, z + 1, y + 3, 'green', { w: 1, d: 1, h: 1, free: true });
  v.part('tile', x + 1, z, y + 3, 'nougat', { w: 1, d: 1, h: 1, free: true });
  v.part('rtile', x, z + 1, y + 3, 'pink', { w: 1, d: 1, h: 1, free: true });
}
/** Stern (fünfzackig) als Punkt-Test: R Außen-, r Innenradius */
function inStar(px, pz, R, r, rot = -Math.PI / 2) {
  const seg = Math.PI / 5, a = Math.atan2(pz, px) - rot, d = Math.hypot(px, pz);
  const t = ((a % (2 * seg)) + 2 * seg) % (2 * seg), f = Math.abs(t - seg) / seg; // 1 an der Zacke, 0 in der Kerbe
  return d <= r + (R - r) * f * f;
}
/** stehendes Funkel-Zeichen ✦ (x-y-Ebene) auf einem Ständer */
function sparkle(v, x, z, y, c = 'tyellow') { v.box(x, z, 1, 1, y, 2, c); v.box(x - 1, z, 3, 1, y + 2, 2, c); v.box(x, z, 1, 1, y + 4, 2, c); return y + 6; }
/** kleines Herz (x-y-Ebene) */
function heart(v, x, z, y, c = 'dpink', c2 = 'pink', d = 1) {
  v.box(x + 2, z, 1, d, y, 2, c); v.box(x + 1, z, 3, d, y + 2, 2, c); v.box(x, z, 5, d, y + 4, 2, c); v.box(x, z, 5, d, y + 6, 2, c);
  v.box(x, z, 2, d, y + 8, 2, c); v.box(x + 3, z, 2, d, y + 8, 2, c); v.set(x + 1, y + 7, z, c2); v.set(x + 1, y + 8, z, c2);
  return y + 10;
}
/** liegende Katze („Katzenbrot“) aus Steinen, schaut nach vorn (-z): Kopf mit Augen und Ohren, Schwanz. o.fish = Fisch im Maul */
function cat(v, x, z, y, col = 'orange', o = {}) {
  const bib = o.bib || 'white';
  v.box(x, z, 2, 3, y, 3, col); v.set(x, y, z, bib); v.set(x + 1, y, z, bib); // Körper, Pfoten
  v.box(x, z, 2, 1, y + 3, 3, col); // Kopf
  v.set(x, y + 4, z, 'black'); v.set(x + 1, y + 4, z, 'black');
  if (o.fish) v.part('plate', x - 1, z, y + 3, 'sblue', { w: 3, d: 1, h: 1 }); else { v.set(x, y + 3, z, bib); v.set(x + 1, y + 3, z, bib); }
  v.part('cone', x, z, y + 6, col, { w: 1, d: 1, h: 2, free: true }); v.part('cone', x + 1, z, y + 6, col, { w: 1, d: 1, h: 2, free: true });
  v.part('round', x + 1, z + 3, y, col, { w: 1, d: 1, h: 3, free: true }); v.part('round', x + 1, z + 3, y + 3, o.tip || col, { w: 1, d: 1, h: 2, free: true });
  if (o.fish) v.part('tile', x - 1, z, y + 4, 'silver', { w: 1, d: 1, h: 1, free: true });
  return v;
}

/** sitzender Fuchs (Kitsune-Wächter) auf Sockel, schaut nach vorn (-z) */
function fox(v, x, z, y, c = 'white', tip = 'orange', o = {}) {
  v.box(x, z + 1, 2, 2, y, 3, c); // Hinterteil
  v.box(x, z, 2, 1, y, 6, c); v.box(x, z + 1, 2, 1, y + 3, 3, c); // Brust, Rücken
  if (o.bib !== false) { v.set(x, y + 4, z, o.bib || 'red'); v.set(x + 1, y + 4, z, o.bib || 'red'); }
  v.box(x, z, 2, 2, y + 6, 3, c); v.box(x, z - 1, 2, 1, y + 6, 2, c); v.set(x, y + 6, z - 1, tip === 'orange' ? 'black' : c); // Kopf, Schnauze, Nase
  v.set(x, y + 7, z, o.eye || 'dred'); v.set(x + 1, y + 7, z, o.eye || 'dred');
  v.box(x, z + 1, 1, 1, y + 9, 2, c); v.box(x + 1, z + 1, 1, 1, y + 9, 2, c); v.set(x, y + 10, z + 1, tip); v.set(x + 1, y + 10, z + 1, tip); // Ohren
  v.box(x, z + 3, 2, 1, y, 9, c); v.box(x, z + 3, 2, 1, y + 9, 2, tip); // Schwanz
  return v;
}
/** Steinlaterne (Tōrō) */
function toro(v, x, z, y) {
  v.box(x, z, 2, 2, y, 1, 'dgray'); v.part('round', x + 0.5, z + 0.5, y + 1, 'lgray', { w: 1, d: 1, h: 3, free: true });
  v.box(x, z, 2, 2, y + 4, 1, 'lgray'); v.box(x, z, 2, 2, y + 5, 3, 'lgray'); v.set(x, y + 6, z, 'tyellow'); v.set(x + 1, y + 6, z, 'tyellow');
  v.box(x - 1, z - 1, 4, 4, y + 8, 1, 'dgray'); v.box(x, z, 2, 2, y + 9, 1, 'dgray'); v.part('cone', x + 0.5, z + 0.5, y + 10, 'dgray', { w: 1, d: 1, h: 2, free: true });
}

/* ================= Sets ================= */
const anime = [
  /* ---------- 1) Ramen-Imbiss bei Nacht ---------- */
  { id: 'ramen', n: 'Ramen-Imbiss Mitternacht', o: 'Seitenstraße, Neo-Tokio', f: 'In Japan schlürft man Ramen laut – das gilt als Kompliment an den Koch und kühlt die heißen Nudeln.', b() {
    const v = V(), W = 22, D = 15;
    // Straße (Asphalt, Mittellinie, Pfütze) und erhöhter Gehweg mit Fugen
    const pud = (i, j) => Math.hypot((i - 4.5) / 2.2, (j - 1.5) / 1.1) < 1;
    ground(v, W, 4, (i, j) => (pud(i, j) ? ((i + j) % 3 ? 'tblue' : 'sky') : j === 2 && i % 4 < 2 ? 'white' : (i * 7 + j * 5) % 9 === 0 ? 'black' : 'dgray'));
    ground(v, W, D - 4, (i, j) => (j === 0 ? 'lgray' : 'dgray'), 0, 4);
    ground(v, W, D - 5, (i, j) => ((i % 3 === 0 || j % 3 === 0) ? 'dgray' : (i * 5 + j * 3) % 7 === 0 ? 'sblue' : 'lgray'), 0, 5, 1);
    for (let i = 0; i < W; i++) v.set(i, 1, 4, 'lgray');
    // Imbisswagen (Yatai): Holzkasten mit Leisten, Theke mit Überstand, Räder an der Achse
    const X = 5, Z = 8;
    v.box(X, Z, 11, 4, 2, 6, 'brown');
    for (let i = 0; i < 11; i++) for (let k = 0; k < 6; k++) v.set(X + i, 2 + k, Z, i % 2 ? 'dbrown' : 'brown');
    for (let i = 0; i < 11; i++) v.set(X + i, 7, Z, 'dbrown');
    v.box(X + 3, Z, 5, 1, 3, 3, 'dred'); v.box(X + 4, Z, 3, 1, 4, 1, 'white'); // Schild am Wagen
    v.box(X - 1, Z - 1, 13, 5, 8, 1, 'tan');
    wheel(v, X - 1, Z + 1, 2, 'dbrown', { spoke: true }); wheel(v, X + 11, Z + 1, 2, 'dbrown', { spoke: true });
    v.box(X - 3, Z + 1, 4, 1, 7, 1, 'dbrown'); v.box(X - 3, Z + 2, 4, 1, 7, 1, 'dbrown'); v.box(X - 3, Z + 1, 1, 2, 8, 1, 'dbrown'); // Deichsel (Griffe)
    // Pfosten, Dachrahmen, Satteldach, Noren-Vorhang an der Stange
    for (const x of [X, X + 10]) for (const z of [Z, Z + 3]) v.box(x, z, 1, 1, 9, 12, 'dbrown');
    v.box(X - 1, Z - 1, 13, 6, 21, 1, 'dbrown');
    const ry = v.sub('Dach', () => v.gable(X - 1, Z - 1, 13, 6, 22, 'dred', 'x', 'dbrown', 'red')) - 1;
    v.part('hbar', X, Z, 16, 'dbrown', { w: 11, d: 1, h: 2, free: true });
    for (let i = 0; i < 4; i++) v.part('sail', X + 1 + i * 2.25, Z, 14, i % 2 ? 'blue' : 'dblue', { w: 2, d: 1, h: 5, free: true });
    // Rote Laternen an Auslegern
    for (const [x, bx] of [[X - 1, X - 1], [X + 11, X + 10]]) { v.box(Math.min(x, bx), Z, 2, 1, 15, 1, 'dbrown'); chochin(v, x, Z, 16, 'tred'); }
    // Dachschild: Schüssel mit Nudeln, Dampf und Stäbchen
    const sx = X + 2, sz = Z + 2;
    for (let i = 0; i < 7; i++) v.tile.delete(v.k(sx + i, ry, sz));
    v.box(sx, sz, 7, 1, ry + 1, 12, 'white');
    for (let i = 0; i < 7; i++) { v.set(sx + i, 29, sz, 'dbrown'); v.set(sx + i, 40, sz, 'dbrown'); }
    for (let k = 29; k <= 40; k++) { v.set(sx, k, sz, 'dbrown'); v.set(sx + 6, k, sz, 'dbrown'); }
    for (let i = 2; i <= 4; i++) v.set(sx + i, 31, sz, 'black');
    for (let i = 1; i <= 5; i++) { v.set(sx + i, 32, sz, i === 3 ? 'red' : 'black'); v.set(sx + i, 33, sz, 'red'); v.set(sx + i, 34, sz, i === 4 ? 'orange' : 'lyellow'); }
    for (const [a, b] of [[2, 36], [2, 38], [3, 37], [3, 39]]) v.set(sx + a, b, sz, 'lgray');
    for (const [a, b] of [[4, 35], [4, 36], [5, 37], [5, 38]]) v.set(sx + a, b, sz, 'dbrown');
    // Auf der Theke: großer Topf mit Dampf, gestapelte Schalen, zwei Ramen-Schüsseln
    v.part('round', X + 1, Z + 2, 9, 'silver', { w: 2, d: 2, h: 6, free: true }); v.part('round', X + 1, Z + 2, 15, 'lgray', { w: 2, d: 2, h: 1, free: true });
    rod(v, X + 1, Z + 2, 16, 1); v.part('round', X + 2, Z + 3, 16, 'tclear', { w: 1, d: 1, h: 2, free: true });
    for (let k = 0; k < 3; k++) v.part('round', X + 6, Z + 3, 9 + k * 2, k % 2 ? 'white' : 'dred', { w: 1, d: 1, h: 2, free: true });
    v.part('round', X + 7, Z + 3, 9, 'brown', { w: 1, d: 1, h: 3, free: true });
    ramenBowl(v, X + 1, Z - 1, 9); ramenBowl(v, X + 5, Z - 1, 9, 'black');
    // Koch (Stirnband) auf einem Tritt hinter der Theke – erschrocken, weil die Katze den Fisch klaut
    v.box(X + 4, Z + 4, 2, 1, 2, 3, 'dgray');
    afig(v, X + 4, Z + 4, 5, { c: 'white', c2: 'dgray', c3: 'black', c4: 'dbrown', hs: 8, ex: 2, mo: 3, outfit: 'apron' }); v.standHere(X + 4, Z + 4, 5);
    cat(v, X + 8, Z - 1, 9, 'orange', { fish: true, tip: 'white' });
    // Gäste: Mädchen mit Zöpfen von hinten, Junge am Ende der Theke
    afig(v, X + 2, Z - 3, 2, { c: 'white', c2: 'dblue', c3: 'yellow', c4: 'dpink', hs: 1, ex: 1, mo: 2, outfit: 'sailor', bottom: 1, r: 0 });
    v.part('round', X + 7, Z - 2, 2, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('round', X + 7, Z - 2, 5, 'dred', { w: 1, d: 1, h: 1, free: true });
    afig(v, X + 13, Z, 2, { c: 'teal', c2: 'dgray', c3: 'dblue', c4: 'azure', hs: 2, ex: 1, mo: 4, outfit: 'uniform', r: 1 });
    // gestolperter Lieferbote: Schüsseln fliegen durch die Luft
    afig(v, 1, 1, 1, { c: 'red', c2: 'dblue', c3: 'orange', c4: 'green', hs: 0, ex: 2, mo: 3, outfit: 'apron' });
    v.part('crate', 3, 0, 1, 'red', { w: 2, d: 2, h: 3 });
    const fly = [[0, 0, 3], [5, 1, 4]];
    for (const [x, z, n] of fly) { const yy = rod(v, x, z, 1, n); v.part('round', x, z, yy, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('plate', x, z, yy + 2, 'lyellow', { w: 1, d: 2, h: 1, free: true }); }
    // Getränkeautomat mit beleuchteten Flaschen
    const AX = 17, AZ = 10;
    v.box(AX, AZ, 4, 3, 2, 18, 'white');
    for (let i = 0; i < 4; i++) { v.set(AX + i, 18, AZ, 'red'); v.set(AX + i, 19, AZ, 'red'); }
    for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { v.set(AX + i, 10 + k, AZ, 'tclear'); v.set(AX + i, 10 + k, AZ + 1, ['red', 'azure', 'yellow', 'lime', 'orange', 'dpink'][(i + Math.floor(k / 2) * 2) % 6]); }
    for (let k = 0; k < 6; k++) v.set(AX + 3, 10 + k, AZ, k % 2 ? 'tyellow' : 'dgray');
    v.box(AX, AZ, 3, 1, 4, 2, 'black'); v.box(AX, AZ, 4, 1, 20, 1, 'tyellow');
    // Straßenlaterne, Mülleimer, Topfpflanze, Leuchtkasten
    v.part('lamp', 1, 12, 2, 'black', { h: 12 });
    v.part('round', 15, 13, 2, 'dgray', { w: 2, d: 2, h: 4, free: true }); v.part('round', 15, 13, 6, 'lgray', { w: 2, d: 2, h: 1, free: true });
    v.part('round', 0, 6, 2, 'brown', { w: 2, d: 2, h: 3, free: true }); v.part('plant', 0, 6, 5, 'green', { h: 2, free: true }); v.part('plant', 1, 7, 5, 'lime', { h: 2, free: true });
    v.box(2, 13, 3, 2, 2, 3, 'dgray'); v.box(2, 13, 3, 2, 5, 6, 'torange'); v.box(2, 13, 3, 2, 11, 1, 'dgray');
    // Strommast mit Querträger und Isolatoren
    v.box(20, 13, 1, 1, 2, 36, 'lgray'); v.box(18, 13, 4, 1, 38, 1, 'dgray');
    for (const x of [18, 21]) v.part('round', x, 13, 39, 'white', { w: 1, d: 1, h: 2, free: true });
    v.box(20, 13, 1, 1, 20, 3, 'yellow');
    // Hocker vor der Theke, Aufsteller mit Speisekarte
    v.part('round', X + 9, Z - 3, 2, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('round', X + 9, Z - 3, 5, 'dred', { w: 1, d: 1, h: 1, free: true });
    return fin(v, (x, y, z, c) => y <= 1 || c === 'tan' || c === 'dbrown');
  } },
  /* ---------- 2) Magical Girl: Verwandlung auf dem Sternenpodest ---------- */
  { id: 'zauberstern', n: 'Sternenstab-Verwandlung', o: 'Mondscheinbühne', f: 'Verwandlungsszenen im Anime dauern oft nur Sekunden – werden aber in jeder Folge wiederholt, damit Fans mitfiebern können.', b() {
    const v = V(), W = 18, D = 18, cx = 9, cz = 9;
    // Nachthimmel-Boden mit Funkeln, runde Bühne in Rosa/Lavendel mit Sternmuster
    ground(v, W, D, (i, j) => { const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz); return d < 7.6 ? 'purple' : (i * 5 + j * 7) % 11 === 0 ? 'tyellow' : (i * 3 + j) % 7 === 0 ? 'blue' : 'dblue'; });
    for (let y = 1; y <= 2; y++) v.cyl(cx, cz, 7, y, 1, 'purple', 0, (i, k, j) => { const dx = i + 0.5 - cx, dz = j + 0.5 - cz, d = Math.hypot(dx, dz); if (y === 1) return d > 6.4 ? 'dpink' : 'purple'; return inStar(dx, dz, 6.2, 2.6) ? (d < 2 ? 'white' : 'pink') : d > 6.3 ? 'lav' : 'lav'; });
    // gläserne Säule, oben ein goldener Stern, darauf das Magical Girl
    rod(v, cx - 1, cz - 1, 3, 3, 'tclear'); rod(v, cx, cz - 1, 3, 3, 'tclear'); rod(v, cx - 1, cz, 3, 3, 'tclear'); rod(v, cx, cz, 3, 3, 'tclear');
    const SR = [[1.9, 1.2, 'gold'], [2.6, 1.4, 'gold'], [3.3, 1.6, 'gold'], [4.0, 1.85, 'yellow'], [4.7, 2.1, 'yellow'], [5.3, 2.3, 'yellow']];
    SR.forEach(([R1, r1, c], k) => { for (let i = -6; i <= 5; i++) for (let j = -6; j <= 5; j++) { const dx = i + 0.5, dz = j + 0.5; if (inStar(dx, dz, R1, r1) || (k < 2 && Math.abs(dx) < 1 && Math.abs(dz) < 1)) v.set(cx + i, 12 + k, cz + j, k === 5 && Math.hypot(dx, dz) < 1.8 ? 'lyellow' : c); } });
    afig(v, cx - 1, cz, 18, { c: 'white', c2: 'dpink', c3: 'dpink', c4: 'azure', hs: 1, ex: 1, mo: 2, outfit: 'dress', bottom: 1 });
    // Herzstab: goldener Stab, Edelstein, großes Herz
    const hx = cx + 3, hz = cz - 1;
    v.part('round', hx, hz, 18, 'gold', { w: 1, d: 1, h: 3, free: true }); v.part('round', hx, hz, 21, 'gold', { w: 1, d: 1, h: 3, free: true }); v.part('round', hx, hz, 24, 'tred', { w: 1, d: 1, h: 2, free: true });
    heart(v, hx - 2, hz, 26);
    // Bänder flattern um die Säule
    for (const [k, r, x, z] of [[0, 0, cx - 1, cz - 1.65], [1, 1, cx + 0.65, cz - 1], [2, 2, cx - 1, cz + 0.65], [3, 3, cx - 1.65, cz - 1]]) v.part('sail', x, z, 3 + k * 2, k % 2 ? 'pink' : 'dpink', { w: 2, d: 1, h: 4, r, free: true });
    // Mondsichel hinten (schlafendes Gesicht)
    const mx = cx - 1, R = 6, my = R + 0.45, mz = 16;
    for (let y = 1; y < 50; y++) for (let x = mx - 9; x <= mx + 9; x++) { const dx = x + 0.5 - mx, dy = (y + 0.5) * 0.4 - my; if (Math.hypot(dx, dy) > R || Math.hypot(dx - 2.9, dy + 0.9) < R * 0.86) continue; v.set(x, y, mz, 'lyellow'); v.set(x, y, mz + 1, 'yellow'); }
    // Funkelsterne und Herzen auf Glasstäben
    for (const [x, z, n, c] of [[3, 6, 2, 'tyellow'], [15, 5, 3, 'tyellow'], [5, 13, 5, 'tyellow'], [15, 9, 5, 'tyellow'], [8, 3, 1, 'tred'], [12, 13, 2, 'tyellow']]) { const yy = rod(v, x, z, v.get(x, 2, z) ? 3 : 1, n); sparkle(v, x, z, yy, c); }
    for (const [x, z, n] of [[11, 14, 4], [1, 11, 3]]) { const yy = rod(v, x + 2, z, v.get(x + 2, 2, z) ? 3 : 1, n); heart(v, x, z, yy, 'dpink', 'pink'); }
    // Maskottchen auf einer Wolke: weißes Wesen mit langen Ohren und rotem Juwel
    const wx = 0, wz = 1;
    v.box(wx, wz, 5, 3, 1, 2, 'white'); v.box(wx + 1, wz, 3, 3, 3, 1, 'white');
    v.box(wx + 1, wz + 1, 3, 2, 4, 3, 'white'); v.set(wx + 2, 4, wz, 'white'); v.set(wx + 2, 5, wz, 'white'); v.set(wx + 2, 6, wz, 'white');
    v.box(wx + 1, wz, 3, 2, 7, 4, 'white');
    v.set(wx + 1, 9, wz, 'black'); v.set(wx + 3, 9, wz, 'black'); v.set(wx + 2, 8, wz, 'pink');
    v.part('round', wx + 1, wz + 1, 11, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('round', wx + 3, wz + 1, 11, 'white', { w: 1, d: 1, h: 3, free: true });
    v.part('cone', wx + 1, wz + 1, 14, 'pink', { w: 1, d: 1, h: 2, free: true }); v.part('cone', wx + 3, wz + 1, 14, 'pink', { w: 1, d: 1, h: 2, free: true });
    v.part('round', wx + 2, wz, 11, 'tred', { w: 1, d: 1, h: 1, free: true });
    v.part('round', wx + 4, wz + 2, 3, 'lav', { w: 1, d: 1, h: 2, free: true });
    // Freundin mit Crêpe staunt (seitlich zur Bühne)
    afig(v, 13, 5, 3, { c: 'white', c2: 'dblue', c3: 'dbrown', c4: 'green', hs: 2, ex: 2, mo: 3, outfit: 'sailor', bottom: 1, r: 1 });
    v.part('cone', 13, 4, 3, 'tan', { w: 1, d: 1, h: 2, free: true }); v.part('round', 13, 4, 5, 'pink', { w: 1, d: 1, h: 1, free: true });
    // rosa Wolken am Rand
    for (const [x, z, s2, c] of [[16, 0, 2, 'pink'], [0, 15, 2, 'white'], [16, 15, 2, 'lav'], [10, 0, 1, 'white']]) v.part('bush', x, z, 1, c, { w: s2, d: s2, h: 2 });
    for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2, x = Math.floor(cx + Math.cos(an) * 6.5), z = Math.floor(cz + Math.sin(an) * 6.5); if (v.get(x, 2, z) && !v.parts.some((p) => p.x < x + 1 && p.x + (p.r % 2 ? p.d : p.w) > x && p.z < z + 1 && p.z + (p.r % 2 ? p.w : p.d) > z && p.y <= 3)) v.part('round', x, z, 3, a % 2 ? 'tyellow' : 'tred', { w: 1, d: 1, h: 1, free: true }); }
    return fin(v, (x, y, z, c) => y <= 2 || y === 17);
  } },
  /* ---------- 3) Kampfroboter-Hangar ---------- */
  { id: 'mecha', n: 'Mecha-Hangar Kaiser-07', o: 'Geheime Basis unter dem Berg', f: 'Riesige Kampfroboter heißen im Anime „Mecha“. Der erste Anime mit einem gesteuerten Riesenroboter lief schon 1972.', b() {
    const v = V(), W = 24, D = 18;
    // Hallenboden mit Fugen, Warnstreifen um die Parkbucht, Bodenlampen
    ground(v, W, D, (i, j) => { const ring = i >= 3 && i <= 20 && j >= 3 && j <= 14 && (i === 3 || i === 20 || j === 3 || j === 14); return ring ? ((i + j) % 4 < 2 ? 'yellow' : 'black') : (i % 4 === 0 || j % 4 === 0) ? 'lgray' : 'dgray'; });
    for (const [x, z] of [[3, 3], [20, 3], [3, 14], [20, 14]]) v.set(x, 0, z, 'tyellow');
    v.sub('Mecha', () => {
      // Füße mit Zehenkappe und Ferse, Schienbeine mit Knieschützern, Oberschenkel (Beine x 7–9 und 12–14)
      for (const fx of [7, 12]) {
        v.box(fx, 6, 3, 6, 1, 3, 'dgray'); v.box(fx, 5, 3, 1, 1, 3, 'white'); v.box(fx, 5, 3, 1, 4, 1, 'red'); v.box(fx, 7, 3, 4, 4, 1, 'white');
        v.box(fx, 8, 3, 3, 5, 15, 'white'); v.box(fx, 7, 3, 1, 8, 8, 'white'); v.box(fx + 1, 7, 1, 1, 10, 4, 'blue');
        v.box(fx, 7, 3, 4, 18, 6, 'blue'); v.set(fx + 1, 21, 7, 'yellow'); v.set(fx + 1, 22, 7, 'yellow');
        v.box(fx, 8, 3, 3, 24, 10, 'dgray'); v.box(fx === 7 ? 7 : 14, 8, 1, 3, 24, 10, 'white'); v.box(fx, 8, 3, 1, 27, 4, 'white');
      }
      // Hüfte mit roter Gürtelschnalle und Seitenschürzen
      v.box(7, 7, 8, 5, 34, 4, 'dgray'); v.box(10, 7, 2, 1, 35, 3, 'red'); v.box(6, 7, 1, 4, 31, 7, 'white'); v.box(15, 7, 1, 4, 31, 7, 'white');
      v.box(6, 7, 1, 4, 31, 1, 'red'); v.box(15, 7, 1, 4, 31, 1, 'red');
      v.box(7, 8, 1, 3, 31, 3, 'white'); v.box(14, 8, 1, 3, 31, 3, 'white');
      // Bauch (gerippt), Brust mit Lüftungen, Cockpit-Luke, Emblem, weißer Kragen
      v.box(8, 8, 6, 3, 38, 4, 'dgray'); for (let i = 8; i < 14; i++) v.set(i, 39, 8, 'lgray');
      v.box(6, 7, 10, 5, 42, 12, 'blue');
      for (const x of [7, 8, 13, 14]) for (const y of [45, 47]) { v.set(x, y, 7, 'yellow'); v.set(x, y + 1, 7, 'black'); }
      v.box(10, 7, 2, 1, 43, 8, 'white'); v.box(10, 7, 2, 1, 46, 3, 'tblue'); v.box(10, 7, 2, 1, 42, 1, 'gold');
      v.box(6, 7, 10, 1, 53, 1, 'white'); v.box(6, 7, 1, 5, 47, 7, 'white'); v.box(15, 7, 1, 5, 47, 7, 'white');
      // Rückentornister mit zwei Boostern
      v.box(8, 11, 6, 3, 42, 12, 'dgray');
      for (const bx of [8, 12]) { v.part('round', bx, 12, 54, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('round', bx, 12, 57, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('cone', bx, 12, 60, 'red', { w: 2, d: 2, h: 3, free: true }); }
      // Schultern (weiß, rote Kante), Oberarme, Ellbogen, Unterarme, Fäuste
      for (const [sx, ox] of [[3, 3], [16, 16]]) {
        v.box(sx, 7, 3, 5, 47, 7, 'white'); v.box(sx, 7, 3, 5, 54, 1, 'red'); v.box(sx, 7, 3, 1, 50, 1, 'yellow');
        v.box(ox, 8, 3, 3, 38, 9, 'dgray'); v.box(ox, 7, 3, 4, 34, 4, 'blue');
        v.box(ox, 7, 3, 4, 25, 9, 'white'); v.box(ox, 7, 3, 1, 29, 1, 'red'); v.box(ox, 8, 3, 3, 21, 4, 'dgray');
      }
      // rechte Hand: Energieschwert (Klinge steht auf dem Boden), linke Hand: Gewehr
      v.box(4, 8, 1, 3, 1, 19, 'tblue'); v.box(2, 8, 5, 3, 20, 1, 'gold');
      v.box(17, 8, 1, 1, 1, 14, 'black'); v.box(16, 8, 3, 3, 15, 6, 'dgray'); v.set(16, 18, 8, 'tgreen'); v.box(16, 11, 3, 2, 15, 2, 'dgray');
      // Kopf: Helm, Gesichtsmaske, grünes Visier, ein Horn, Antennen
      v.box(10, 8, 2, 3, 54, 1, 'dgray');
      v.box(9, 7, 4, 4, 55, 8, 'white'); v.box(9, 7, 4, 1, 55, 2, 'dgray'); v.set(10, 55, 7, 'lgray'); v.set(11, 55, 7, 'lgray');
      v.box(9, 7, 4, 1, 57, 2, 'tgreen'); v.box(9, 7, 4, 1, 59, 1, 'dgray'); v.set(9, 56, 7, 'red'); v.set(12, 56, 7, 'red');
      v.box(10, 7, 2, 1, 63, 2, 'red'); v.box(10, 7, 1, 1, 65, 3, 'red'); v.set(11, 63, 7, 'yellow');
      v.part('bar', 9, 10, 63, 'lgray', { h: 4, free: true }); v.part('bar', 12, 10, 63, 'lgray', { h: 4, free: true });
    });
    // Wartungsgerüst hinten: gelbe Säulen, Gitter, Laufsteg mit Geländer
    for (const [x, z] of [[1, 15], [1, 17], [22, 15], [22, 17], [10, 17], [11, 17], [10, 15], [11, 15]]) v.box(x, z, 1, 1, 1, 44, 'yellow');
    v.part('lattice', 2, 17, 1, 'yellow', { w: 8, d: 1, h: 42 }); v.part('lattice', 12, 17, 1, 'yellow', { w: 10, d: 1, h: 42 });
    v.box(1, 15, 22, 3, 45, 1, 'dgray'); for (let i = 1; i < 23; i++) v.set(i, 45, 15, 'yellow');
    fence(v, 1, 15, 6, 46, 'lgray'); fence(v, 16, 15, 7, 46, 'lgray');
    for (const x of [2, 21]) v.part('lamp', x, 16, 46, 'dgray', { h: 10 });
    // Pilotin auf dem Laufsteg, Mechanikerin mit Riesen-Schraubenschlüssel, Katze schläft auf dem Fuß
    afig(v, 19, 16, 46, { c: 'white', c2: 'blue', c3: 'white', c4: 'red', eye: 'blue', hs: 9, ex: 3, mo: 1, outfit: 'suit' });
    afig(v, 1, 2, 1, { c: 'white', c2: 'orange', c3: 'dbrown', c4: 'green', hs: 3, ex: 1, mo: 2, outfit: 'overall' });
    v.box(3, 2, 1, 1, 1, 7, 'silver'); v.box(3, 1, 1, 3, 8, 2, 'silver'); v.set(3, 9, 2, null);
    cat(v, 9, 1, 1, 'white', { bib: 'white', tip: 'black' });
    // Werkzeugwagen, Treibstofffässer, Kisten
    v.box(19, 1, 3, 2, 1, 6, 'red'); for (const y of [2, 4]) for (let i = 0; i < 3; i++) v.set(19 + i, y, 1, 'dred'); v.box(19, 1, 3, 2, 7, 1, 'dgray');
    v.part('round', 19, 1, 8, 'silver', { w: 1, d: 1, h: 2, free: true }); v.part('round', 21, 2, 8, 'yellow', { w: 1, d: 1, h: 1, free: true });
    for (const [x, z] of [[22, 5], [22, 7], [21, 6]]) v.part('barrel', x, z, 1, x === 21 ? 'red' : 'yellow', { w: 1, d: 1, h: 4 });
    v.part('crate', 0, 9, 1, 'tan', { w: 2, d: 2, h: 3 }); v.part('crate', 0, 11, 1, 'tan', { w: 2, d: 2, h: 3 });
    return fin(v, (x, y, z, c) => y === 0 || c === 'dgray' && y === 45);
  } },
  /* ---------- 4) Fuchsschrein mit Torii ---------- */
  { id: 'schrein', n: 'Schrein des Fuchsgeists', o: 'Bergdorf im Frühling', f: 'Füchse gelten in Japan als Boten der Reisgöttin Inari. Vor vielen Schreinen sitzen deshalb steinerne Fuchswächter.', b() {
    const v = V(), W = 22, D = 18;
    // Moos-Wiese, Kiesweg durch das Tor, Kirschblüten-Blätter
    ground(v, W, D, (i, j) => (i >= 9 && i <= 12 && j <= 10 ? ((i + j) % 3 ? 'lgray' : 'white') : (i * 7 + j * 3) % 11 === 0 ? 'lime' : (i * 5 + j * 9) % 13 === 0 ? 'dgreen' : 'green'));
    // Steinterrasse mit Treppe
    v.box(3, 11, 16, 7, 1, 2, 'dgray'); v.box(3, 11, 16, 7, 3, 4, 'lgray');
    for (let i = 3; i < 19; i++) for (const y of [3, 5]) if ((i + y) % 4 === 0) v.set(i, y, 11, 'sblue');
    v.box(9, 8, 4, 1, 1, 2, 'lgray'); v.box(9, 9, 4, 1, 1, 4, 'lgray'); v.box(9, 10, 4, 1, 1, 6, 'lgray');
    v.box(3, 11, 16, 7, 7, 1, 'white');
    // Schrein: Holzboden mit Veranda, rote Pfosten, Schiebetüren mit Gitter, Strohseil, großes Dach
    v.box(5, 12, 12, 6, 8, 1, 'dbrown');
    for (let i = 0; i < 10; i++) for (let k = 0; k < 9; k++) { const x = 6 + i, y = 9 + k; const post = i === 0 || i === 9 || i === 3 || i === 6; v.set(x, y, 13, post ? 'red' : (k === 8 ? 'red' : ((i + k) % 2 ? 'white' : 'tan'))); v.set(x, y, 17, post ? 'red' : 'white'); }
    for (let j = 14; j < 17; j++) for (let k = 0; k < 9; k++) { v.set(6, 9 + k, j, j === 15 ? 'white' : 'red'); v.set(15, 9 + k, j, j === 15 ? 'white' : 'red'); }
    v.box(6, 13, 10, 5, 18, 1, 'dred'); v.box(5, 12, 12, 1, 17, 1, 'tan'); v.box(5, 12, 12, 1, 18, 1, 'dred');
    const ry = v.sub('Dach', () => v.gable(4, 11, 14, 7, 19, 'dgray', 'x', 'dred', 'black')) - 1;
    for (const x of [4, 17]) v.part('cone', x, 14, ry + 1, 'gold', { w: 1, d: 1, h: 2, free: true });
    for (let i = 4; i < 18; i++) v.tile.delete(v.k(i, ry, 14));
    v.box(5, 14, 12, 1, ry + 1, 1, 'black');
    // Opferkasten, Glockenseil, Glocke
    v.box(10, 12, 2, 1, 9, 3, 'dbrown'); v.box(10, 12, 2, 1, 12, 1, 'black');
    for (let k = 0; k < 3; k++) v.part('round', 10, 12, 13 + k, k % 2 ? 'white' : 'red', { w: 1, d: 1, h: 1, free: true });
    v.part('round', 10, 12, 16, 'gold', { w: 1, d: 1, h: 1, free: true });
    // Torii vor der Treppe: schwarze Füße, runde rote Säulen, Querbalken, geschwungener Deckbalken, Namenstafel
    const TZ = 5;
    for (const x of [6, 14]) { v.part('round', x, TZ, 1, 'black', { w: 2, d: 2, h: 1 }); v.part('round', x, TZ, 2, 'black', { w: 2, d: 2, h: 1 }); for (let k = 0; k < 4; k++) v.part('round', x, TZ, 3 + k * 3, 'red', { w: 2, d: 2, h: 3 }); v.part('round', x, TZ, 17, 'red', { w: 2, d: 2, h: 3 }); v.part('round', x, TZ, 20, 'red', { w: 2, d: 2, h: 1 }); }
    v.box(4, TZ, 14, 2, 15, 2, 'red'); v.box(5, TZ, 12, 2, 21, 1, 'red'); v.box(3, TZ, 16, 2, 22, 1, 'black'); v.box(2, TZ, 18, 2, 23, 1, 'black'); v.box(2, TZ, 1, 2, 24, 1, 'black'); v.box(19, TZ, 1, 2, 24, 1, 'black');
    v.box(10, TZ, 2, 1, 17, 4, 'black'); v.set(10, 18, TZ, 'gold'); v.set(11, 18, TZ, 'gold');
    // Fuchswächter auf Sockeln vor dem Tor
    v.box(3, 1, 2, 4, 1, 6, 'lgray'); v.box(3, 1, 2, 4, 7, 1, 'dgray'); fox(v, 3, 1, 8);
    v.box(17, 1, 2, 4, 1, 6, 'lgray'); v.box(17, 1, 2, 4, 7, 1, 'dgray'); fox(v, 17, 1, 8);
    // Fuchsgeist aus Glas schwebt über der Wiese, umgeben von Fuchsfeuern
    const gy = rod(v, 1, 9, 1, 4); fox(v, 0, 8, gy, 'tblue', 'tclear', { bib: false, eye: 'tyellow' });
    for (const [x, z, n, c] of [[2, 7, 3, 'torange'], [0, 5, 5, 'tblue'], [2, 12, 6, 'torange']]) { const yy = rod(v, x, z, 1, n); v.part('round', x, z, yy, c, { w: 1, d: 1, h: 2, free: true }); v.part('cone', x, z, yy + 2, c, { w: 1, d: 1, h: 2, free: true }); }
    // Steinlaternen, Ema-Gestell mit Wunschtafeln
    toro(v, 0, 15, 1); toro(v, 20, 7, 1);
    for (const x of [18, 21]) v.box(x, 10, 1, 1, 1, 10, 'dbrown');
    v.box(18, 10, 4, 1, 7, 1, 'dbrown'); v.box(18, 10, 4, 2, 11, 1, 'dgray');
    for (const x of [19, 20]) v.part('tile', x, 10, 8, x === 19 ? 'tan' : 'nougat', { w: 1, d: 1, h: 1, free: true });
    // Kirschbaum mit Blüten und Blütenblättern im Gras
    tree(v, 20, 15, 1, { trunk: 4, r: 2.4, leaf: 'pink', leaf2: 'dpink', wood: 'dbrown' });
    for (const [x, z] of [[16, 6], [19, 5], [13, 3], [20, 12], [7, 1], [21, 2]]) v.part('rtile', x, z, 1, 'pink', { w: 1, d: 1, h: 1 });
    // Schreinmädchen fegt den Weg (Besen), Besucher läutet die Glocke
    afig(v, 12, 0, 1, { c: 'white', c2: 'red', c3: 'black', c4: 'dred', hs: 4, ex: 1, mo: 0, outfit: 'miko', bottom: 2 });
    v.part('round', 14, 0, 1, 'tan', { w: 1, d: 1, h: 1, free: true }); v.part('bar', 14, 0, 2, 'brown', { h: 8, free: true });
    afig(v, 13, 11, 8, { c: 'azure', c2: 'dblue', c3: 'yellow', c4: 'blue', hs: 0, ex: 1, mo: 1 }); v.standHere(13, 11, 8); // steht vor dem Schrein und läutet
    return fin(v, (x, y, z, c) => y === 0 || y === 7 || c === 'black' && y >= 23);
  } },
  /* ---------- 5) Schul-Dachterrasse in der Mittagspause ---------- */
  { id: 'dachpause', n: 'Mittagspause auf dem Schuldach', o: 'Oberschule am Hügel', f: 'Das Schuldach ist im Anime der klassische Ort für Mittagessen, Geständnisse und große Gespräche – in echten japanischen Schulen ist es meist abgeschlossen.', b() {
    const v = V(), W = 22, D = 17;
    // Dachboden: Betonplatten mit Fugen, Brüstung mit grünem Gitterzaun hinten und an den Seiten
    ground(v, W, D, (i, j) => ((i % 5 === 0 || j % 5 === 0) ? 'dgray' : (i * 7 + j * 3) % 11 === 0 ? 'white' : 'lgray'));
    v.walls(0, 0, W, D, 1, 3, 'white'); for (let i = 1; i < W - 1; i++) v.set(i, 1, 0, null), v.set(i, 2, 0, null), v.set(i, 3, 0, null);
    for (let i = 1; i < W - 1; i++) v.set(i, 1, 0, 'white');
    for (let x = 1; x < W - 1; x += 2) v.part('lattice', x, D - 1, 4, 'dgreen', { w: 2, d: 1, h: 9 });
    for (let z = 1; z < D - 1; z += 2) { v.part('lattice', 0, z, 4, 'dgreen', { w: 2, d: 1, h: 9, r: 1 }); if (z < 5 || z > 8) v.part('lattice', W - 1, z, 4, 'dgreen', { w: 2, d: 1, h: 9, r: 1 }); }
    // Treppenhaus mit Tür, Fenster und Wassertank auf dem Dach
    const HX = 1, HZ = 10;
    v.walls(HX, HZ, 7, 6, 1, 15, 'white', (i, j, k) => (k === 14 ? 'lgray' : 'white'));
    v.part('door', HX + 3, HZ, 1, 'dgray', { w: 2, d: 1, h: 7, c2: 'lgray' });
    v.part('window', HX + 6, HZ + 2, 6, 'lgray', { w: 2, d: 1, h: 6, r: 1, c2: 'tblue' });
    v.box(HX + 1, HZ, 1, 1, 9, 1, 'tyellow');
    v.box(HX, HZ, 7, 6, 16, 1, 'lgray'); v.walls(HX, HZ, 7, 6, 17, 1, 'dgray');
    for (const [x, z] of [[HX + 2, HZ + 2], [HX + 4, HZ + 2], [HX + 2, HZ + 4], [HX + 4, HZ + 4]]) v.box(x, z, 1, 1, 17, 3, 'dgray');
    ['lgray', 'sblue', 'lgray'].forEach((c, k) => v.part('round', HX + 1.5, HZ + 1.5, 20 + k * 3, c, { w: 4, d: 4, h: 3, free: true }));
    v.part('dome', HX + 1.5, HZ + 1.5, 29, 'lgray', { w: 4, d: 4, h: 2, free: true });
    // Hochbeet mit großem Kirschbaum, Blütenblätter fliegen
    v.box(14, 10, 5, 5, 1, 3, 'dbrown'); v.box(15, 11, 3, 3, 4, 1, 'brown'); for (let i = 14; i < 19; i++) { v.set(i, 4, 10, 'tan'); v.set(i, 4, 14, 'tan'); } v.set(14, 4, 12, 'tan'); v.set(18, 4, 12, 'tan');
    tree(v, 16, 12, 5, { trunk: 4, r: 2.8, leaf: 'pink', leaf2: 'dpink', wood: 'dbrown' });
    for (const [x, z, n] of [[12, 8, 4], [19, 5, 5], [11, 11, 6]]) { const yy = rod(v, x, z, 1, n); v.part('tile', x, z, yy, 'pink', { w: 1, d: 1, h: 1, free: true }); }
    for (const [x, z] of [[13, 3], [17, 7], [12, 12], [4, 5], [16, 5]]) v.part('rtile', x, z, 1, 'pink', { w: 1, d: 1, h: 1 });
    // Picknickdecke mit Bentos, Reisbällchen, Saftpäckchen
    for (let i = 6; i < 13; i++) for (let j = 2; j < 7; j++) v.set(i, 1, j, (i + j) % 2 ? 'red' : 'white');
    const bento = (x, z, c) => { v.part('plate', x, z, 2, 'black', { w: 2, d: 2, h: 1, free: true }); v.part('tile', x, z, 3, 'white', { w: 1, d: 1, h: 1, free: true }); v.part('tile', x + 1, z, 3, 'yellow', { w: 1, d: 1, h: 1, free: true }); v.part('tile', x, z + 1, 3, 'green', { w: 1, d: 1, h: 1, free: true }); v.part('rtile', x + 1, z + 1, 3, c, { w: 1, d: 1, h: 1, free: true }); };
    bento(7, 3, 'red'); bento(10, 4, 'coral');
    v.part('round', 9, 2, 2, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('tile', 9, 2, 4, 'black', { w: 1, d: 1, h: 1, free: true });
    v.part('brick', 12, 2, 2, 'yellow', { w: 1, d: 1, h: 3, free: true }); v.part('bar', 12, 2, 5, 'white', { h: 2, free: true });
    v.part('brick', 6, 6, 2, 'lime', { w: 1, d: 1, h: 3, free: true });
    // Schüler: Junge ist geschockt (die Krähe hat sein Würstchen geklaut), Mädchen lacht, Mädchen liest
    afig(v, 4, 2, 1, { c: 'dblue', c2: 'dblue', c3: 'yellow', c4: 'azure', hs: 0, ex: 2, mo: 3, outfit: 'uniform', r: 3 });
    afig(v, 13, 4, 1, { c: 'white', c2: 'dblue', c3: 'dbrown', c4: 'red', hs: 2, ex: 1, mo: 2, outfit: 'sailor', bottom: 1, r: 3 });
    afig(v, 8, 8, 1, { c: 'white', c2: 'dblue', c3: 'purple', c4: 'purple', hs: 4, ex: 0, mo: 4, outfit: 'sailor', bottom: 1 });
    // Krähe auf der Brüstung mit Würstchen im Schnabel
    const kx = W - 1, kz = 6;
    v.box(kx, kz, 1, 2, 4, 2, 'black'); v.box(kx, kz, 1, 1, 7, 2, 'black'); v.part('plate', kx, kz - 1, 6, 'dgray', { w: 1, d: 2, h: 1 });
    v.part('round', kx, kz + 1, 6, 'black', { w: 1, d: 1, h: 2, free: true }); v.part('round', kx, kz - 1, 7, 'red', { w: 1, d: 1, h: 1, free: true });
    // Papierflieger auf Glasstab, Bank, Klimaanlage
    { const yy = rod(v, 15, 3, 1, 5); v.part('plate', 14, 3, yy, 'white', { w: 3, d: 1, h: 1, free: true }); v.part('plate', 15, 2, yy + 1, 'white', { w: 1, d: 3, h: 1, free: true }); }
    v.box(9, 13, 1, 2, 1, 2, 'dgray'); v.box(12, 13, 1, 2, 1, 2, 'dgray'); v.box(9, 13, 4, 2, 3, 1, 'brown'); v.box(9, 14, 4, 1, 4, 3, 'brown');
    v.box(18, 1, 3, 3, 1, 5, 'lgray'); v.part('rtile', 18.5, 1.5, 6, 'dgray', { w: 2, d: 2, h: 1, free: true }); for (let k = 2; k < 6; k += 2) for (let j = 1; j < 4; j++) v.set(18, k, j, 'dgray');
    return fin(v, (x, y, z, c) => y <= 1 || (y === 3 && c === 'white') || y === 16);
  } },
];

/* ================= Master-Set: großes Bauprojekt ================= */
const HS = (i, j, k = 0) => { const x = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453; return x - Math.floor(x); };
/** Hochhaus mit Fensterraster (hohle Wände), Dachkante. wins = Lichtfarben */
function skyscraper(v, x, z, w, d, h, wall, wins, o = {}) {
  v.walls(x, z, w, d, 1, h, wall, (i, j, k) => {
    if (k < 3) return o.base || 'dgray';
    const kk = (k - 3) % 6, row = Math.floor((k - 3) / 6);
    if (kk === 0 || j === d - 1) return o.band && kk === 0 ? o.band : wall; // Rückseite ohne Fenster (sieht man nicht)
    const front = j === 0, col = front ? i : j, n = front ? w : d;
    // Fenster paarweise (2 breit), gleiche Farbe je Paar → größere Teile
    if (kk >= 2 && kk <= 4 && col > 0 && col < n - 1 && (col - 1) % 3 !== 2) { const r = HS(x + (front ? Math.floor((i - 1) / 3) : 0), z + (front ? 0 : Math.floor((j - 1) / 3)) + (front ? 0 : i * 7), row); return r < 0.62 ? wins[Math.floor(r * 10) % wins.length] : 'black'; }
    return wall;
  });
  v.box(x, z, w, d, h + 1, 1, o.roof || 'dgray');
  v.walls(x, z, w, d, h + 2, 1, o.edge || wall);
  return h + 2;
}
/** Feuerwerk über einem Dach: Glasstab, gestapelte Leucht-Blüten */
function firework(v, x, z, y, n, cols) {
  const yy = rod(v, x, z, y, n);
  v.part('leaf', x - 2.5, z - 2.5, yy, cols[0], { w: 6, d: 6, h: 1, free: true });
  v.part('leaf', x - 1.5, z - 1.5, yy + 1, cols[1], { w: 4, d: 4, h: 1, free: true, r: 1 });
  v.part('leaf', x - 0.5, z - 0.5, yy + 2, cols[2], { w: 2, d: 2, h: 1, free: true });
  v.part('round', x, z, yy + 3, cols[2], { w: 1, d: 1, h: 1, free: true });
}
/** Neon-Haus vorn: offene Seite (Puppenhaus-Schnitt), drei Etagen mit Innenausbau – Ramen-Lokal, Wohnung, Gamer-Zimmer, Dachterrasse */
function neonHouse(v) {
  const X0 = 11, X1 = 21, Z0 = 0, Z1 = 7;
  ground(v, X1 - X0 - 1, Z1 - Z0 - 1, (i, j) => ((i + j) % 2 ? 'tan' : 'white'), X0 + 1, Z0 + 1, 1);
  for (let f = 0; f < 3; f++) {
    const y0 = 1 + f * 12;
    // Rückwand (innen Leuchtschild/Bildschirme), linke Wand mit Fenstern, Vorderfront mit großen Fenstern; rechte Seite offen (Puppenhaus-Schnitt)
    for (let k = 0; k < 11; k++) {
      for (let x = X0; x <= X1; x++) v.set(x, y0 + k, Z1, f === 0 && k >= 5 && k <= 7 && x >= 13 && x <= 18 ? (x % 2 ? 'tred' : 'torange') : f === 2 && k >= 4 && k <= 7 && x >= 13 && x <= 18 ? 'tblue' : 'dblue');
      for (let z = Z0; z <= Z1; z++) v.set(X1, y0 + k, z, k >= 3 && k <= 7 && z >= 2 && z <= 5 ? 'tyellow' : 'dblue');
      for (let x = X0; x <= X1; x++) v.set(x, y0 + k, Z0, x === X0 || x === X1 || x === 16 ? 'dblue' : (k < 2 || k > 8 ? 'dblue' : 'tclear'));
    }
    v.box(X0, Z0, X1 - X0 + 1, Z1 - Z0 + 1, y0 + 11, 1, f === 2 ? 'dgray' : 'lgray');
  }
  for (let k = 0; k < 8; k++) v.set(16, 13 + k, Z0 - 0, k % 2 ? 'tred' : 'tyellow');
  // --- Erdgeschoss: Ramen-Lokal mit Theke, Hockern, Lampe, Koch und Katze ---
  v.box(13, 4, 5, 1, 2, 3, 'dbrown'); v.box(12, 3, 7, 2, 5, 1, 'tan');
  for (const x of [13, 15, 17]) { v.part('round', x, 2, 2, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, 2, 5, 'dred', { w: 1, d: 1, h: 1, free: true }); }
  ramenBowl(v, 13, 3, 6, 'black'); v.part('roomlamp', 17, 3, 6, 'black', { w: 1, d: 1, h: 4, c2: 'red' });
  afig(v, 14, 5, 2, { c: 'white', c2: 'dgray', c3: 'black', c4: 'dbrown', hs: 8, ex: 0, mo: 1, outfit: 'apron' });
  cat(v, 19, 2, 2, 'black', { bib: 'white', tip: 'black' });
  // Treppe nach oben (Ecke hinten links)
  for (let s = 0; s < 4; s++) v.box(19, 6, 2, 1, 2 + s * 2, 2, 'lgray');
  // Speisekarte und Leuchtschild an der Rückwand (innen), Regal mit Schalen, Laterne, Topfpflanze
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) v.set(12 + i, 7 + k, Z1, k === 2 ? 'red' : (i + k) % 2 ? 'white' : 'lyellow');
  v.box(15, 6, 3, 1, 2, 6, 'dbrown'); v.box(15, 6, 3, 1, 8, 1, 'tan');
  for (let i = 15; i < 18; i++) v.part('round', i, 6, 9, i % 2 ? 'white' : 'dred', { w: 1, d: 1, h: 1, free: true });
  chochin(v, 12, 4, 6, 'tred');
  v.part('round', 12, 1, 2, 'brown', { w: 1, d: 1, h: 2, free: true }); v.part('plant', 12, 1, 4, 'green', { h: 2, free: true });
  // --- 1. Stock: Wohnung mit Bett, Tisch, Fernseher, Pflanze ---
  const F1 = 13;
  v.box(12, 4, 3, 3, F1, 2, 'dbrown'); v.box(12, 4, 3, 3, F1 + 2, 1, 'azure'); v.box(12, 6, 3, 1, F1 + 3, 1, 'white');
  v.box(17, 3, 1, 1, F1, 2, 'dbrown'); v.box(16, 2, 3, 3, F1 + 2, 1, 'brown');
  v.part('round', 16, 2, F1 + 3, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('round', 18, 4, F1 + 3, 'red', { w: 1, d: 1, h: 2, free: true });
  v.box(15, 6, 4, 1, F1, 3, 'dgray'); v.box(15, 6, 4, 1, F1 + 3, 3, 'black'); for (const x of [16, 17]) for (const y of [F1 + 4, F1 + 5]) v.set(x, y, 6, 'tblue');
  v.part('round', 20, 1, F1, 'brown', { w: 1, d: 1, h: 2, free: true }); v.part('plant', 20, 1, F1 + 2, 'green', { h: 2, free: true });
  afig(v, 13, 2, F1, { c: 'lav', c2: 'purple', c3: 'lav', c4: 'teal', hs: 5, ex: 1, mo: 4, outfit: 'dress', bottom: 1 });
  // Bücherregal, Poster mit Herz, Teppich, Leselampe
  v.box(20, 5, 1, 1, F1, 7, 'white'); for (let k = 0; k < 6; k++) if (k % 3) v.set(20, F1 + k, 5, ['red', 'blue', 'yellow', 'lime', 'purple', 'orange'][k]);
  for (const [a, b] of [[13, 1], [14, 2], [15, 1], [14, 1]]) v.set(a, F1 + 4 + b, Z1, 'dpink');
  for (let i = 15; i < 19; i++) v.set(i, F1, 1, i % 2 ? 'pink' : 'white');
  v.part('roomlamp', 12, 6, F1 + 4, 'white', { w: 1, d: 1, h: 3, c2: 'lav' });
  // --- 2. Stock: Kommandozentrale mit Bildschirmwand, Pult mit Knöpfen, Stuhl, Lampe ---
  const F2 = 25;
  v.box(13, 5, 6, 2, F2, 3, 'dgray'); v.box(13, 5, 6, 1, F2 + 3, 1, 'lgray');
  for (const x of [13, 15, 17]) v.part('tile', x, 5, F2 + 4, x === 15 ? 'tred' : 'tgreen', { w: 1, d: 1, h: 1, free: true });
  v.box(15, 2, 2, 2, F2, 2, 'dgray'); v.box(15, 2, 2, 2, F2 + 2, 1, 'red'); v.box(15, 3, 2, 1, F2 + 3, 3, 'red');
  afig(v, 13, 3, F2, { c: 'white', c2: 'blue', c3: 'orange', c4: 'green', hs: 0, ex: 3, mo: 1, outfit: 'suit', r: 3 });
  v.part('roomlamp', 12, 6, F2, 'dgray', { w: 1, d: 1, h: 5, c2: 'tyellow' });
  // Serverschrank mit Blinklichtern, Weltkarte an der Wand, Kaffeetasse
  v.box(20, 5, 1, 2, F2, 8, 'black'); for (let k = 1; k < 8; k += 2) { v.set(20, F2 + k, 5, k % 4 === 1 ? 'tgreen' : 'tred'); v.set(20, F2 + k, 6, 'tblue'); }
  v.part('round', 18, 5, F2 + 4, 'white', { w: 1, d: 1, h: 1, free: true });
  // --- Dach: Schüler schauen dem Kampf zu ---
  const R = 37;
  v.walls(X0, Z0, X1 - X0 + 1, Z1 - Z0 + 1, R, 1, 'lgray');
  afig(v, 13, 2, R, { c: 'dblue', c2: 'dblue', c3: 'yellow', c4: 'azure', hs: 0, ex: 2, mo: 3, outfit: 'uniform' });
  afig(v, 16, 2, R, { c: 'white', c2: 'dblue', c3: 'dbrown', c4: 'red', hs: 2, ex: 1, mo: 2, outfit: 'sailor', bottom: 1 });
  firework(v, 19, 4, R, 3, ['tred', 'tyellow', 'tclear']);
}
const master = { id: 'anime-meister', n: 'Mecha gegen Kaiju – Neon-Stadt', o: 'Master-Set · Neo-Tokio bei Nacht', f: 'Riesenmonster heißen in Japan „Kaijū“ (seltsame Bestie). Im Anime werden die großen Kämpfe oft genau dann ausgetragen, wenn in der Stadt gerade ein Sommerfest mit Feuerwerk ist.', master: true, b() {
  const v = V(), W = 48, D = 32;
  ground(v, W, D, (i, j) => {
    if (j >= 9 && j <= 12) return (j === 10 || j === 11) && i % 4 < 2 && !(i >= 22 && i <= 25) ? 'white' : (i >= 22 && i <= 25 && i % 2 === 0 ? 'white' : 'black');
    if (j === 8 || j === 22) return 'lgray';
    if (j >= 13 && j <= 21) return (i % 8 === 0 || j === 17) ? 'lgray' : 'dgray';
    if (j >= 23) return 'dgray';
    if (i <= 10) return 'dgray';
    if (i >= 37) return 'dgreen';
    return i % 6 === 0 ? 'nougat' : 'tan';
  });
  // ---------- Hochhäuser der Neon-Stadt (hinten) ----------
  { /* Hochhaus Blau */ const t = skyscraper(v, 0, 24, 8, 8, 39, 'dblue', ['tyellow', 'tblue', 'tyellow'], { band: 'blue' });
    for (const x of [1, 6]) v.box(x, 27, 1, 1, t, 6, 'dgray'); v.box(1, 27, 6, 1, t + 6, 7, 'tred'); for (let i = 1; i < 7; i++) v.set(i, t + 9, 27, i % 2 ? 'tyellow' : 'tred'); }
  { /* Hochhaus Schwarz */ const t = skyscraper(v, 9, 24, 7, 7, 51, 'black', ['tblue', 'tclear', 'tblue', 'tyellow'], { band: 'dgray' });
    for (let k = 6; k < 48; k++) v.set(9, k, 24, k % 6 < 3 ? 'tgreen' : 'tblue');
    v.part('bar', 12, 27, t, 'lgray', { h: 9, free: true }); }
  { /* Hochhaus Lila */ const t = skyscraper(v, 39, 23, 9, 9, 36, 'purple', ['torange', 'tyellow'], { band: 'lav' });
    v.box(41, 25, 5, 5, t, 1, 'dgray'); v.box(42, 26, 3, 3, t + 1, 1, 'yellow'); v.set(43, t + 1, 27, 'dgray'); }
  { /* Hochhaus Grün */ const t = skyscraper(v, 31, 24, 7, 7, 48, 'dgray', ['tgreen', 'tyellow', 'tclear'], { band: 'teal' });
    for (let k = 9; k < 44; k++) v.set(37, k, 24, Math.floor(k / 3) % 2 ? 'tred' : 'torange');
    v.part('round', 32, 25, t, 'lgray', { w: 3, d: 3, h: 3, free: true }); v.part('dome', 32, 25, t + 3, 'lgray', { w: 3, d: 3, h: 2, free: true }); }
  { /* Fernsehturm */
    for (let k = 1; k <= 88; k += 3) { const r = k < 40 ? 2.6 : k < 70 ? 1.9 : 1.2; v.cyl(27.5, 27.5, r, k, 3, Math.floor(k / 6) % 2 ? 'white' : 'red', r > 2 ? 0.95 : 0); }
    for (const [y, r] of [[37, 3.6], [67, 2.8]]) { v.cyl(27.5, 27.5, r, y, 1, 'white'); v.cyl(27.5, 27.5, r, y + 1, 3, 'tblue', 1); v.cyl(27.5, 27.5, r, y + 4, 1, 'white'); }
    v.part('bar', 27, 27, 91, 'red', { h: 12, free: true });
  }
  // zerstörtes Haus mit Trümmern und Feuer
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { if (i > 0 && j > 0 && i < 5 && j < 4) continue; const top = 12 + Math.floor(HS(i >> 1, j >> 1, 7) * 6) * 3 - (i < 2 ? 6 : 0); for (let k = 1; k <= top; k++) v.set(17 + i, k, 23 + j, k % 6 >= 3 && k % 6 <= 4 && j === 0 && i % 3 !== 0 ? 'black' : 'sblue'); if (HS(i, j, 9) < 0.35) v.set(17 + i, top + 1, 23 + j, HS(i, j, 2) < 0.5 ? 'torange' : 'tred'); }
  for (let i = 15; i < 25; i++) for (let j = 19; j < 22; j++) { const hh = HS(i, j, 5) < 0.45 ? 0 : 1 + Math.floor(HS(i, j, 6) * 2) * 2; for (let k = 1; k <= hh; k++) v.set(i, k, j, HS(i, j, k) < 0.5 ? 'lgray' : 'dgray'); if (hh && HS(i, j, 11) < 0.25) v.set(i, hh + 1, j, 'torange'); }
  // ---------- Riesen-Mecha ----------
  const M = 32;
  { // Mecha Beine
    for (const fx of [M, M + 6]) {
      v.box(fx, 13, 4, 7, 1, 4, 'dgray'); v.box(fx, 12, 4, 1, 1, 4, 'white'); v.box(fx, 12, 4, 1, 5, 1, 'red'); v.box(fx, 14, 4, 5, 5, 1, 'white');
      v.box(fx, 15, 4, 4, 6, 20, 'white'); v.box(fx, 14, 4, 1, 9, 10, 'white'); v.box(fx + 1, 14, 2, 1, 12, 5, 'blue');
      v.box(fx, 14, 4, 5, 22, 8, 'blue'); v.box(fx + 1, 14, 2, 1, 26, 2, 'yellow');
      v.box(fx, 15, 4, 4, 30, 14, 'dgray'); v.box(fx === M ? M : M + 3 + 6, 15, 1, 4, 30, 14, 'white'); v.box(fx, 15, 4, 1, 34, 6, 'white');
    }
  }
  { // Mecha Rumpf
    v.box(M - 1, 14, 12, 6, 44, 5, 'dgray'); v.box(M + 4, 14, 2, 1, 45, 4, 'red'); v.box(M - 2, 14, 1, 5, 40, 9, 'white'); v.box(M + 11, 14, 1, 5, 40, 9, 'white'); v.box(M - 2, 14, 1, 5, 40, 1, 'red'); v.box(M + 11, 14, 1, 5, 40, 1, 'red');
    v.box(M - 1, 15, 1, 4, 40, 4, 'white'); v.box(M + 10, 15, 1, 4, 40, 4, 'white');
    v.box(M + 1, 15, 8, 4, 49, 5, 'dgray'); for (let i = M + 1; i < M + 9; i++) { v.set(i, 50, 15, 'lgray'); v.set(i, 52, 15, 'lgray'); }
    v.box(M - 2, 14, 14, 6, 54, 16, 'blue');
    for (const x of [M - 1, M, M + 1, M + 8, M + 9, M + 10]) for (const y of [58, 61]) { v.set(x, y, 14, 'yellow'); v.set(x, y + 1, 14, 'black'); }
    v.box(M + 3, 14, 4, 1, 55, 11, 'white'); v.box(M + 4, 14, 2, 1, 59, 4, 'tblue'); v.box(M + 4, 14, 2, 1, 54, 1, 'gold');
    v.box(M - 2, 14, 14, 1, 69, 1, 'white'); v.box(M - 2, 14, 1, 6, 61, 9, 'white'); v.box(M + 11, 14, 1, 6, 61, 9, 'white');
    v.box(M + 1, 19, 8, 3, 54, 16, 'dgray');
    for (const bx of [M + 1, M + 6]) { for (let k = 0; k < 3; k++) v.part('round', bx, 20, 70 + k * 3, 'white', { w: 3, d: 3, h: 3, free: true }); v.part('cone', bx, 20, 79, 'red', { w: 3, d: 3, h: 3, free: true }); }
  }
  { // Mecha Arme
    for (const sx of [M - 6, M + 12]) { v.box(sx, 14, 4, 6, 61, 9, 'white'); v.box(sx, 14, 4, 6, 70, 1, 'red'); v.box(sx, 14, 4, 1, 65, 1, 'yellow'); }
    const ax = M - 6;
    v.box(ax, 15, 4, 4, 50, 11, 'dgray'); v.box(ax, 14, 4, 5, 45, 5, 'blue'); v.box(ax, 14, 4, 5, 32, 13, 'white'); v.box(ax, 14, 4, 1, 38, 1, 'red'); v.box(ax, 15, 4, 4, 27, 5, 'dgray');
    for (let j = 0; j < 9; j++) for (let k = 1; k <= 34; k++) { const edge = j === 0 || j === 8 || k === 1 || k === 34; const em = Math.abs(j - 4) + Math.abs(k - 18) / 2.2; v.set(ax - 2, k, 12 + j, edge ? 'yellow' : em < 1.5 ? 'tred' : em < 3 ? 'red' : 'white'); }
    v.box(ax - 1, 15, 1, 4, 27, 5, 'dgray');
    const bx = M + 12;
    v.box(bx, 15, 4, 4, 71, 10, 'dgray'); v.box(bx, 14, 4, 5, 81, 4, 'blue'); v.box(bx, 14, 4, 5, 85, 11, 'white'); v.box(bx, 14, 4, 1, 90, 1, 'red'); v.box(bx, 15, 4, 4, 96, 4, 'dgray');
    v.box(bx - 1, 15, 6, 4, 100, 1, 'gold'); v.box(bx + 1, 16, 2, 2, 101, 2, 'gold');
    v.box(bx + 1, 16, 2, 2, 103, 20, 'tblue'); v.box(bx + 1, 16, 2, 1, 103, 20, 'tclear'); v.box(bx + 1, 16, 1, 2, 123, 2, 'tblue');
  }
  { // Mecha Kopf
    v.box(M + 3, 15, 4, 4, 70, 1, 'dgray');
    v.box(M + 2, 14, 6, 5, 71, 10, 'white'); v.box(M + 2, 14, 6, 1, 71, 3, 'dgray'); for (const x of [M + 3, M + 6]) v.set(x, 72, 14, 'lgray');
    v.box(M + 2, 14, 6, 1, 74, 2, 'tgreen'); v.box(M + 2, 14, 6, 1, 76, 1, 'dgray'); v.set(M + 2, 73, 14, 'red'); v.set(M + 7, 73, 14, 'red');
    v.box(M + 4, 14, 2, 1, 81, 3, 'red'); v.box(M + 4, 14, 1, 1, 84, 4, 'red'); v.set(M + 5, 81, 14, 'yellow');
    for (const x of [M + 2, M + 7]) v.part('bar', x, 17, 81, 'lgray', { h: 6, free: true });
  }
  // ---------- Kristall-Kaiju ----------
  { // Kaiju
    const body = (i, y, j, c) => (i >= 13 ? 'lav' : c);
    for (const lz of [14, 19]) {
      v.box(8, lz, 7, 3, 1, 3, 'purple'); for (const j of [0, 2]) { v.set(15, 1, lz + j, 'white'); v.set(15, 2, lz + j, 'white'); }
      v.box(9, lz, 4, 3, 4, 10, 'purple');
      v.ell(10.5, 7.5, lz + 1.5, 3.2, 4.2, 2, 'purple');
    }
    v.ell(10.5, 13.5, 17.5, 5.8, 7.5, 3.8, 'purple', body);
    v.ell(14.5, 20.5, 17.5, 3.2, 3.4, 2.7, 'purple', body);
    v.ell(18.5, 23.6, 17.5, 4.2, 2.1, 2.6, 'purple');
    v.box(15, 16, 7, 3, 48, 3, 'purple'); v.box(15, 17, 6, 1, 50, 1, 'dred');
    for (let x = 17; x <= 21; x += 2) { v.set(x, 51, 16, 'white'); v.set(x, 51, 18, 'white'); }
    for (let x = 18; x <= 22; x++) for (let y = 52; y <= 53; y++) for (let z = 16; z <= 18; z++) v.set(x, y, z, null);
    for (let x = 18; x <= 22; x += 2) for (const z of [16, 18]) if (v.get(x, 54, z)) v.set(x, 54, z, 'white');
    v.box(16, 17, 2, 1, 52, 2, 'tred');
    for (let x = 19; x <= 20; x++) { for (let z = 13; z < 18; z++) if (v.get(x, 58, z)) { v.set(x, 58, z, 'tyellow'); break; } for (let z = 22; z > 17; z--) if (v.get(x, 58, z)) { v.set(x, 58, z, 'tyellow'); break; } }
    for (const az of [15, 19]) { v.box(14, az, 4, 1, 36, 2, 'purple'); v.set(17, 38, az, 'white'); v.set(16, 38, az, 'white'); }
    for (const [cx2, cy, cz2, r, ry] of [[5.5, 8.5, 17.5, 3.2, 2.8], [3, 5.5, 15.5, 2.6, 2.4], [2, 2.6, 12, 2.2, 2.2], [3.5, 1.9, 8.5, 1.8, 1.5], [6.5, 1.4, 6.5, 1.4, 1.0]]) v.ell(cx2, cy, cz2, r, ry, r, 'purple', (i, y, j, c) => (y === 0 ? null : c));
    let n = 0;
    for (const [x, z] of [[4, 15], [5, 17], [6, 17], [8, 17], [10, 17], [12, 17], [14, 17], [16, 17], [2, 13]]) {
      let top = -1; for (let y = 90; y > 0; y--) if (v.get(x, y, z)) { top = y; break; } if (top < 0) continue;
      const c = n++ % 2 ? 'tblue' : 'tgreen';
      v.box(x, z, 1, 1, top + 1, 4, c); v.box(x, z - 1, 1, 1, top + 1, 2, c); v.box(x, z + 1, 1, 1, top + 1, 2, c);
      v.part('cone', x, z, top + 5, c, { w: 1, d: 1, h: 2, free: true });
    }
  }
  // ---------- vorn: Neon-Haus mit Innenausbau ----------
  neonHouse(v);
  // Ramen-Wagen (der Schwanz des Kaiju kommt gefährlich nah)
  { // Imbiss
    v.box(1, 2, 7, 3, 1, 6, 'brown'); for (let i = 1; i < 8; i++) v.set(i, 3, 2, 'dbrown'); v.box(0, 1, 9, 5, 7, 1, 'tan');
    wheel(v, 0, 2, 1, 'dbrown', { spoke: true }); wheel(v, 8, 2, 1, 'dbrown', { spoke: true });
    for (const x of [0, 8]) for (const z of [1, 5]) v.box(x, z, 1, 1, 8, 9, 'dbrown');
    v.box(0, 1, 9, 5, 17, 1, 'dbrown'); v.gable(0, 1, 9, 5, 18, 'dred', 'x', 'dbrown', 'red');
    ramenBowl(v, 2, 1, 8); v.box(3, 6, 2, 1, 1, 3, 'dgray');
  }
  afig(v, 3, 6, 4, { c: 'white', c2: 'dgray', c3: 'black', c4: 'dbrown', hs: 8, ex: 2, mo: 3, outfit: 'apron' }); v.standHere(3, 6, 4); // Koch auf einem Tritt
  cat(v, 5, 1, 8, 'orange', { fish: true, tip: 'white' });
  for (const [x, c] of [[27, 'tred'], [34, 'torange']]) { v.box(x, 0, 1, 1, 1, 12, 'dbrown'); chochin(v, x, 0, 13, c); }
  // Magical Girl fliegt auf einem Glasstab über den Platz
  { const yy = rod(v, 24, 4, 1, 12); v.box(23, 4, 5, 1, yy, 1, 'yellow'); v.box(23, 4, 2, 1, yy + 1, 1, 'gold');
    afig(v, 23, 4, yy + 2, { c: 'white', c2: 'dpink', c3: 'dpink', c4: 'azure', hs: 1, ex: 1, mo: 2, outfit: 'dress', bottom: 1 });
    v.part('round', 27, 4, yy + 1, 'gold', { w: 1, d: 1, h: 3, free: true }); v.part('round', 27, 4, yy + 4, 'gold', { w: 1, d: 1, h: 3, free: true }); heart(v, 25, 4, yy + 7);
    sparkle(v, 28, 3, rod(v, 28, 3, 1, 9)); sparkle(v, 31, 6, rod(v, 31, 6, 1, 7)); }
  // Mechanikerin jubelt, Pilotin auf der Schulter
  afig(v, 29, 5, 1, { c: 'orange', c2: 'orange', c3: 'dbrown', c4: 'green', hs: 3, ex: 1, mo: 2, outfit: 'overall' });
  v.box(31, 4, 1, 1, 1, 7, 'silver'); v.box(31, 3, 1, 3, 8, 2, 'silver'); v.set(31, 9, 4, null);
  afig(v, M + 13, 16, 71, { c: 'white', c2: 'blue', c3: 'red', c4: 'blue', hs: 9, ex: 3, mo: 1, outfit: 'suit', r: 1 });
  // Schrein auf dem Hügel mit Torii, Fuchs, Kirschbaum
  { /* Schrein */
    v.box(38, 0, 10, 8, 1, 3, 'lgray'); v.box(38, 0, 10, 8, 4, 1, 'white');
    v.box(42, 3, 5, 4, 5, 6, 'red'); for (let i = 43; i < 46; i++) for (let k = 6; k < 10; k++) v.set(i, k, 3, (i + k) % 2 ? 'white' : 'tan');
    v.box(41, 2, 7, 6, 11, 1, 'dred'); v.gable(41, 2, 7, 6, 12, 'dgray', 'x', 'dred', 'black');
    for (const x of [38, 40]) { v.part('round', x, 1, 5, 'red', { w: 1, d: 1, h: 3 }); v.part('round', x, 1, 8, 'red', { w: 1, d: 1, h: 3 }); }
    v.box(38, 1, 3, 1, 11, 1, 'red'); v.box(37, 1, 5, 1, 12, 1, 'black');
    fox(v, 39, 5, 5, 'white', 'orange', { bib: 'red' });
  }
  afig(v, 38, 3, 5, { c: 'white', c2: 'red', c3: 'black', c4: 'dred', hs: 4, ex: 1, mo: 0, outfit: 'miko', bottom: 2 });
  tree(v, 46, 1, 5, { trunk: 2, r: 1.6, leaf: 'pink', leaf2: 'dpink', wood: 'dbrown' });
  // Feuerwerk über den Dächern
  firework(v, 3, 30, 41, 4, ['tred', 'torange', 'tyellow']);
  firework(v, 12, 28, 53, 3, ['tgreen', 'tblue', 'tclear']);
  firework(v, 44, 30, 38, 6, ['tyellow', 'tred', 'torange']);
  firework(v, 35, 29, 50, 4, ['tblue', 'tgreen', 'tyellow']);
  return fin(v, (x, y, z, c) => (y === 0 && !(x <= 13 && z >= 4 && z <= 21)) || c === 'white' && y === 4 || c === 'dgray' && y > 40);
} };

export const SERIES_ANIME = [
  { id: 'anime', n: 'Anime', c: '#ff5fa2', ic: '🌸', sets: anime, master: 'anime-meister', masterSet: master },
];
