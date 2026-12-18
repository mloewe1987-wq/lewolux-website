// Klickwerk – wiederverwendbare Bau-Helfer für die Sets
import { Vox } from './voxel.js';

export const V = () => new Vox();

/** Rad zum Selberbauen: Achse (Halter + Stab) → Felge → Reifen, alle an derselben Stelle. x/z wie früher das 1×2-Rad,
 *  größere Räder bleiben mittig (z wird verschoben) und stehen mit der Unterkante auf y. o: s Größe 0–4, spoke Speichenfelge, r */
const WS = [2, 2, 3, 3, 4], WHH = [4, 5, 6, 8, 9];
export function wheel(v, x, z, y, hub = 'lgray', o = {}) {
  const s = o.s || 0, d = WS[s], q = { w: 1, d, h: WHH[s], r: o.r || 0, free: true, v: s };
  const zz = (o.r || 0) % 2 ? z : z - (d - 2) / 2, xx = (o.r || 0) % 2 ? x - (d - 2) / 2 : x;
  v.part('axle', xx, zz, y, o.axleC || 'dgray', q);
  v.part('rim', xx, zz, y, hub, { ...q, v: s + (o.spoke ? 10 : 0) });
  v.part('tire', xx, zz, y, 'black', q);
  return v;
}
/** Grundplatte */
export function base(v, w, d, c = 'green', x = 0, z = 0) { v.box(x, z, w, d, 0, 1, c); return v; }

/** Scheibe senkrecht (Rad, Uhr): Achse entlang x. cy in Noppen-Höhe (Welt), cz Mitte */
export function discX(v, x, w, cy, cz, r, c, fn) {
  const y0 = Math.floor((cy - r) / 0.4), y1 = Math.ceil((cy + r) / 0.4);
  for (let y = Math.max(0, y0); y <= y1; y++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    const dy = (y + 0.5) * 0.4 - cy, dz = z + 0.5 - cz, dd = Math.sqrt(dy * dy + dz * dz);
    if (dd <= r) for (let i = 0; i < w; i++) { const col = fn ? fn(dd / r, i) : c; if (col) v.set(x + i, y, z, col); }
  }
  return v;
}
export function discZ(v, z, d, cy, cx, r, c, fn) {
  const y0 = Math.floor((cy - r) / 0.4), y1 = Math.ceil((cy + r) / 0.4);
  for (let y = Math.max(0, y0); y <= y1; y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
    const dy = (y + 0.5) * 0.4 - cy, dx = x + 0.5 - cx, dd = Math.sqrt(dy * dy + dx * dx);
    if (dd <= r) for (let j = 0; j < d; j++) { const col = fn ? fn(dd / r, j) : c; if (col) v.set(x, y, z + j, col); }
  }
  return v;
}

/** Baum wie im Bausatz: runder Stamm + gestapelte Blätter-Elemente (o.voxel = alte Kugelkrone) */
export function tree(v, x, z, y, o = {}) { return v.sub(o.subName || 'Baum', () => tree0(v, x, z, y, o)); }
function tree0(v, x, z, y, o = {}) {
  const th = o.trunk ?? 2, cr = o.r ?? 2.2, leaf = o.leaf || 'green', leaf2 = o.leaf2 || 'dgreen', fruit = o.fruit;
  for (let k = 0; k < th; k++) v.part('round', x, z, y + k * 3, o.wood || 'brown', { w: 1, d: 1, h: 3 });
  let yy = y + th * 3;
  const big = Math.max(3, Math.round(cr * 2.3)), lv = Math.max(3, Math.round(cr * 1.8));
  for (let i = 0; i < lv; i++) {
    const t = i / (lv - 1), prof = Math.sin(Math.min(1, 0.35 + t * 0.9) * Math.PI);
    const sz = Math.max(2, Math.round(big * (0.45 + 0.55 * prof)));
    const ox = [0, 0.5, -0.5, 0.5, 0][i % 5] * (sz > 3 ? 1 : 0), oz = [0, -0.5, 0.5, 0.5, -0.5][i % 5] * (sz > 3 ? 1 : 0);
    v.part('leaf', x + 0.5 - sz / 2 + ox, z + 0.5 - sz / 2 + oz, yy, i % 2 ? leaf2 : leaf, { w: sz, d: sz, h: 1, r: i % 4, free: true });
    if (fruit && sz > 3 && i % 2 === 0) { const cx = x + 0.5 + ox, cz = z + 0.5 + oz, rr = sz / 2 * 0.92 - 0.9; v.part('round', cx - rr - 0.5, cz - 0.5, yy + 1, fruit, { w: 1, d: 1, h: 1, free: true }); v.part('round', cx + rr * 0.7 - 0.5, cz + rr * 0.7 - 0.5, yy + 1, fruit, { w: 1, d: 1, h: 1, free: true }); }
    yy += 1;
  }
  return v;
}
/** Tanne */
export function fir(v, x, z, y, o = {}) {
  const lv = o.levels ?? 4, c = o.c || 'dgreen', c2 = o.c2 || 'green';
  v.box(x, z, 1, 1, y, 3, 'brown');
  let yy = y + 3;
  // Unterseite der untersten Etage wächst lagenweise aus dem Stamm (jede Lage liegt auf der darunter)
  for (let r0 = 1.5; r0 < lv * 0.9 + 0.6 - 0.01; r0 += 0.9) { v.cyl(x + 0.5, z + 0.5, r0, yy, 1, c); yy += 1; }
  for (let i = 0; i < lv; i++) {
    const r = (lv - i) * 0.9 + 0.6;
    v.cyl(x + 0.5, z + 0.5, r, yy, 2, i % 2 ? c2 : c);
    v.cyl(x + 0.5, z + 0.5, Math.max(0.6, r - 0.9), yy + 2, 2, i % 2 ? c : c2);
    yy += 4;
  }
  if (o.star) v.part('cone', x, z, yy, o.star, { w: 1, d: 1, h: 2 });
  else v.box(x, z, 1, 1, yy, 2, c);
  return yy + 2;
}
/** Spielfigur zum Selberbauen: 4 Teile (Beine, Oberkörper, Kopf, Haare/Mütze), schaut zur Vorderseite.
 * o: outfit (0 schlicht, 1 Uniform, 3 Schürze, 5 Latzhose, 6 Einsatzanzug, 8 Kittel, 9 Polizei), acc = Akzentfarbe (Krawatte …),
 *    bottom (0 Hose, 1 Rock), hat (0 Haare, 1 Schirmmütze, 2 Helm, 3 Kochmütze, 4 Wollmütze), mouth (0 Lächeln, 2 lachend, 3 „o“), r */
export function fig(v, x, z, y, shirt = 'red', legs = 'dblue', hair = 'dbrown', o = {}) {
  figure(v, 'f', x, z, y, { c: shirt, c2: legs, c3: hair, c4: o.acc || 'red', outfit: o.outfit || 0, bottom: o.seat ? 3 : o.bottom || 0, hs: o.hat || 0, face: 10 * (o.mouth || 0), skin: 'lyellow', r: o.r ?? 2 });
  return v;
}
/** Sitz (Sitzfläche + Lehne) für eine sitzende Figur, Blick nach -z: Fläche 2×1 bei x,z auf Höhe y (h Platten), Lehne dahinter.
 *  Rückgabe: Sitzhöhe (y für fig(..., { seat: true })) */
export function seat(v, x, z, y, c = 'dgray', h = 2, back = 5) { v.box(x, z, 2, 1, y, h, c); if (back) v.box(x, z + 1, 2, 1, y, h + back, c); v.seatArea(x, z, 2, 1, y + h); return y + h; }
/** Sitzmöbel im Figuren-Maßstab (wie in echten Klemmbaustein-Sets): pro Person 2 Noppen Sitzbreite, Sitzhöhe 1 Stein,
 *  Lehne bis Schulterhöhe der sitzenden Figur, niedrige Armlehnen. Die Figur sitzt direkt vor der Lehne.
 *  kind: 'chair' Stuhl · 'armchair' Sessel · 'wing' Ohrensessel · 'sofa' (n Plätze) · 'bench' Parkbank mit Lehne ·
 *        'stool' Hocker/Klavierbank ohne Lehne (n Plätze) · 'throne' Thron auf Podest · 'gaming' Gaming-Stuhl
 *  r wie bei Figuren: 2 = Blick nach −z (Standard), 0 = +z, 1 = −x, 3 = +x. x,z = Ecke des ganzen Möbels.
 *  o: c Bezug/Holz, c2 Polster/Akzent, leg Beine/Sockel, n Plätze.
 *  Rückgabe { y: Sitzhöhe, r, spots: [[x,z] …] } – Figur mit fig(v, sx, sz, y, …, { seat: true, r }) */
export function seating(v, x, z, y, o = {}) {
  const kind = o.kind || 'armchair', r = o.r ?? 2, n = o.n || 1, c = o.c || 'red', c2 = o.c2 || c, leg = o.leg || 'dbrown';
  const arms = kind === 'armchair' || kind === 'wing' || kind === 'sofa' || kind === 'throne' || kind === 'gaming' ? 1 : 0;
  const back = kind !== 'stool';
  const W = n * 2 + arms * 2, D = back ? 3 : 2;
  const at = (lx, lz) => (r === 2 ? [x + lx, z + lz] : r === 0 ? [x + W - 1 - lx, z + D - 1 - lz] : r === 1 ? [x + lz, z + W - 1 - lx] : [x + D - 1 - lz, z + lx]);
  const B = (lx, lz, lw, ld, yy, h, col) => { for (let i = 0; i < lw; i++) for (let j = 0; j < ld; j++) { const [wx, wz] = at(lx + i, lz + j); v.box(wx, wz, 1, 1, yy, h, col); } };
  let sy; // Sitzhöhe (Oberkante Polster)
  const x0 = arms, x1 = W - arms; // Sitzbereich lokal
  if (kind === 'chair' || kind === 'stool' || kind === 'bench') {
    // Beine (2 Platten) an den Ecken, Sitzplatte darüber
    const lz1 = D - 1;
    for (const lx of [0, W - 1]) for (const lz of [0, lz1]) B(lx, lz, 1, 1, y, 2, leg);
    if (kind === 'bench' && W > 4) for (let lx = 2; lx < W - 2; lx += 4) { B(lx, 0, 1, 1, y, 2, leg); B(lx, lz1, 1, 1, y, 2, leg); }
    B(0, 0, W, D, y + 2, 1, c); sy = y + 3;
    if (kind === 'chair') { B(0, 2, W, 1, sy, 4, c); B(0, 2, W, 1, sy + 4, 1, c2); }
    if (kind === 'bench') { for (let lx = 0; lx < W; lx++) B(lx, 2, 1, 1, sy, lx === 0 || lx === W - 1 ? 4 : 1, leg); B(0, 2, W, 1, sy + 1, 1, c); B(0, 2, W, 1, sy + 2, 1, leg === c ? c2 : c); B(1, 2, W - 2, 1, sy + 3, 1, c); B(0, 2, W, 1, sy + 4, 1, c); }
  } else if (kind === 'gaming') {
    // Fußkreuz, Säule, Sitzschale, Armlehnen, hohe Rückenlehne mit Streifen und Kopfstütze
    B(1, 0, 2, 2, y, 1, 'black'); B(0, 1, 1, 1, y, 1, 'black'); B(3, 1, 1, 1, y, 1, 'black'); B(1, 2, 2, 1, y, 1, 'black');
    B(1, 1, 2, 1, y + 1, 1, 'dgray');
    B(0, 0, W, D, y + 2, 1, 'black'); B(x0, 0, x1 - x0, 2, y + 3, 1, c); sy = y + 4;
    for (const lx of [0, W - 1]) { B(lx, 0, 1, 2, y + 3, 2, 'black'); B(lx, 0, 1, 2, y + 5, 1, c); }
    B(0, 2, W, 1, y + 3, 8, c); B(1, 2, 2, 1, y + 5, 5, c2); B(1, 2, 2, 1, y + 11, 1, 'black');
  } else {
    // Polstermöbel: Sockel, Sitzpolster, Armlehnen 2 Platten über dem Sitz, Rückenlehne bis Schulterhöhe
    const dais = kind === 'throne' ? 1 : 0, yb = y + dais;
    if (dais) { B(-0, -0, W, D, y, 1, o.dais || 'dred'); }
    B(0, 0, W, D, yb, 1, leg); B(x0, 0, x1 - x0, 2, yb + 1, 2, c2); sy = yb + 3;
    for (const lx of [0, W - 1]) B(lx, 0, 1, 2, yb + 1, 4, c);
    const bh = kind === 'throne' ? 12 : kind === 'wing' ? 7 : 6;
    B(0, 2, W, 1, yb + 1, bh, c);
    if (kind === 'wing') for (const lx of [0, W - 1]) { B(lx, 1, 1, 1, yb + 5, 3, c); B(lx, 2, 1, 1, yb + 1 + bh, 1, c); }
    if (kind === 'throne') { const g = o.trim || 'gold'; for (const lx of [0, W - 1]) { B(lx, 0, 1, 1, yb + 5, 1, g); B(lx, 2, 1, 1, yb + 1 + bh, 2, g); } B(x0, 2, x1 - x0, 1, yb + 1 + bh, 1, g); B(x0, 2, x1 - x0, 1, yb + 5, 5, c2); }
    else if (kind !== 'wing') B(x0, 2, x1 - x0, 1, yb + bh, 1, c2);
    // Kissen in der Lehne (Sofa: pro Platz)
    if (kind === 'sofa' && o.pillows) o.pillows.forEach((pc, i) => { if (i < n) B(x0 + i * 2, 2, 2, 1, yb + 4, 2, pc); });
  }
  const spots = [];
  for (let i = 0; i < n; i++) {
    const lx = x0 + i * 2, a = at(lx, 1), b = at(lx + 1, 1);
    spots.push([Math.min(a[0], b[0]), Math.min(a[1], b[1])]);
  }
  // ganze Sitzfläche merken
  const sa = at(x0, 0), sb = at(x1 - 1, back ? 1 : D - 1);
  v.seatArea(Math.min(sa[0], sb[0]), Math.min(sa[1], sb[1]), Math.abs(sa[0] - sb[0]) + 1, Math.abs(sa[1] - sb[1]) + 1, sy);
  return { y: sy, r, spots, w: (r % 2 ? D : W), d: (r % 2 ? W : D) };
}
/** gemeinsamer Teil für klassische ('f') und Anime-Figuren ('a') */
export function figure(v, fam, x, z, y, f) {
  // sitzend (bottom 3): Beine-Teil nur 1 Platte hoch, y = Sitzfläche; alles darüber rückt 2 Platten tiefer
  const sit = f.bottom === 3, lh = sit ? 1 : 3;
  const P = (t, dy, c, oo) => v.part(fam + t, x, z, y + dy, c, { w: 2, d: 1, h: { l: lh, t: 3, h: 2, r: 1 }[t], r: f.r ?? 2, free: true, ...oo });
  P('l', 0, f.c2, { v: f.bottom || 0 });
  P('t', lh, f.c, { c2: f.c2, c4: f.c4, v: f.outfit || 0 });
  P('h', lh + 3, f.skin, { c4: f.eye || f.c4, v: f.face || 0 });
  if (f.c3 && f.c3 !== 'none') P('r', lh + 5, f.c3, { c4: f.c4, v: f.hs || 0 });
}
/** Haus mit Fenster-Elementen, Tür und Satteldach */
export function house(v, x, z, w, d, y, o = {}) {
  const fl = o.floors ?? 1, wall = o.wall || 'white', h = fl * 9, fc = o.frame || 'white';
  v.walls(x, z, w, d, y, h, wall, (i, j, k) => (o.trim && k % 9 === 8 ? o.trim : wall));
  const dx = x + Math.floor(w / 2) - 1;
  for (let f = 0; f < fl; f++) {
    const wy = y + f * 9 + 2;
    for (const zz of [z, z + d - 1]) for (let i = 1; i + 1 < w - 1; i += 3) {
      if (f === 0 && zz === z && o.door !== false && i + 1 >= dx - x && i <= dx - x + 1) continue;
      v.part('window', x + i, zz, wy, fc, { w: 2, d: 1, h: 6, c2: o.win || 'tclear' });
    }
    if (d > 4) for (const xx of [x, x + w - 1]) for (let j = 1; j + 1 < d - 1; j += 3) v.part('window', xx, z + j, wy, fc, { w: 2, d: 1, h: 6, r: 1, c2: o.win || 'tclear' });
  }
  if (o.door !== false) v.part('door', dx, z, y, o.doorC || 'brown', { w: 2, d: 1, h: 7, c2: fc });
  v.box(x, z, w, d, y + h, 1, o.ceil || wall);
  const top = y + h + 1;
  if (o.roof === 'flat') { v.walls(x, z, w, d, top, 1, o.roofC || 'dgray'); return top + 1; }
  const nm = o.subName || 'Dach';
  if (o.roof === 'hip') return v.sub(nm, () => v.hip(x, z, w, d, top, o.roofC || 'red'));
  return v.sub(nm, () => v.gable(x, z, w, d, top, o.roofC || 'red', o.axis || 'x', wall, o.ridge || o.roofC || 'red'));
}
/** Zinnen auf einer Mauer-Oberkante (Rechteck) */
export function crenel(v, x, z, w, d, y, c) {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    if (i > 0 && j > 0 && i < w - 1 && j < d - 1) continue;
    if ((i + j) % 2 === 0) v.box(x + i, z + j, 1, 1, y, 3, c);
  }
  return v;
}
export function crenelRing(v, cx, cz, r, y, c) {
  return v.cyl(cx, cz, r, y, 3, c, 1, (i, k, j, cc, a) => (Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? cc : null));
}
/** Auto entlang z (Front = kleines z). x = linke Kante, w Breite (4..6), L Länge – Bauweise wie Stadt-Autos */
export function car(v, x, z, y, L, w, body, o = {}) {
  const cab0 = o.cab0 ?? Math.floor(L * 0.35), cab1 = o.cab1 ?? Math.floor(L * 0.72), roof = o.roof || body, ch = o.cabH ?? 3;
  // Fahrgestell: eine durchgehende Platte über die ganze Länge – liegt seitlich an beiden Achsen an (hängt nicht in der Luft)
  v.box(x, z, w, L, y + 2, 1, o.chassis || 'dgray');
  // Karosserie mit Radkästen
  const wz = [z + 1, z + L - 3];
  for (let j = 0; j < L; j++) for (let i = 0; i < w; i++) {
    const arch = (i === 0 || i === w - 1) && wz.some((q) => j >= q && j < q + 2);
    v.box(x + i, z + j, 1, 1, y + (arch ? 4 : 3), arch ? 2 : 3, body);
  }
  // Stoßstangen (auf dem Fahrgestell)
  v.box(x, z, w, 1, y + 3, 1, o.bumper || 'lgray'); v.box(x, z + L - 1, w, 1, y + 3, 1, o.bumper || 'lgray');
  // Scheinwerfer, Rücklichter, Kühlergrill
  v.box(x, z, 1, 1, y + 4, 1, 'tyellow'); v.box(x + w - 1, z, 1, 1, y + 4, 1, 'tyellow');
  v.box(x, z + L - 1, 1, 1, y + 4, 1, 'tred'); v.box(x + w - 1, z + L - 1, 1, 1, y + 4, 1, 'tred');
  if (w > 3) v.box(x + 1, z, w - 2, 1, y + 3, 2, o.grill || 'dgray');
  // Motorhaube glatt
  v.smooth(x, z, w, cab0, y + 5); v.smooth(x, z + cab1 + 1, w, L - cab1 - 1, y + 5);
  // Windschutzscheibe (Glas-Dachstein), Seitenfenster, Heckscheibe, Dach
  for (let i = 0; i < w; i++) v.part('slope', x + i, z + cab0, y + 6, o.glass || 'tclear', { w: 1, d: 2, h: 3, r: 0 });
  const c0 = z + cab0 + 2;
  for (let j = c0; j <= z + cab1; j++) for (const i of [0, w - 1]) v.set(x + i, y + 6, j, 'tclear'), v.set(x + i, y + 7, j, 'tclear'), v.set(x + i, y + 8, j, 'tclear');
  v.box(x, z + cab1, w, 1, y + 6, 3, 'tclear');
  v.box(x + 1, c0, w - 2, z + cab1 - c0, y + 6, 2, o.seat || 'black');
  v.box(x, c0 - 1 < z + cab0 + 1 ? z + cab0 + 1 : c0, w, z + cab1 - c0 + 1, y + 6 + ch, 1, roof); v.smooth(x, c0, w, z + cab1 - c0 + 1, y + 6 + ch);
  // Räder (rollen in z)
  // Räder greifen 0,1 Noppen ins Fahrgestell (wie vehicle()): so trägt die Achse das Fahrgestell seitlich
  for (const zz of wz) { wheel(v, x - 0.9, zz, y, o.hub || 'lgray', { s: o.ws ?? 1 }); wheel(v, x + w - 0.1, zz, y, o.hub || 'lgray', { s: o.ws ?? 1 }); }
  return y + 7 + ch;
}
/** Lok-/Waggon-Fahrgestell mit Rädern entlang z */
export function bogie(v, x, z, y, L, w = 4) {
  v.box(x, z, w, L, y + 2, 1, 'black');
  const n = Math.max(2, Math.floor(L / 3));
  for (let i = 0; i < n; i++) { const zz = z + 1 + Math.round(i * (L - 3) / (n - 1)); wheel(v, x - 1, zz, y, 'dgray'); wheel(v, x + w, zz, y, 'dgray'); }
  return y + 3;
}
/** Gleis entlang z */
export function rails(v, x, z, L, w = 6) {
  for (let j = 0; j < L; j++) { if (j % 2 === 0) v.box(x, z + j, w, 1, 0, 1, 'dbrown'); }
  v.box(x + 1, z, 1, L, 1, 1, 'silver'); v.box(x + w - 2, z, 1, L, 1, 1, 'silver');
  for (let j = 0; j < L; j++) { if (j % 2 === 1) { v.box(x, z + j, 1, 1, 0, 1, 'dtan'); v.box(x + w - 1, z + j, 1, 1, 0, 1, 'dtan'); for (let i = 1; i < w - 1; i++) if (i !== 1 && i !== w - 2) v.box(x + i, z + j, 1, 1, 0, 1, 'dtan'); } }
  return v;
}
/** Blumen und Büsche verteilen */
export function flowers(v, list, y, cols = ['red', 'yellow', 'pink', 'white', 'purple', 'orange']) {
  list.forEach(([x, z], i) => v.part('flower', x, z, y, cols[i % cols.length], { w: 1, d: 1, h: 1 }));
  return v;
}
export function bushes(v, list, y, c = 'green') { list.forEach(([x, z, s]) => v.part('bush', x, z, y, c, { w: s || 1, d: s || 1, h: 2 })); return v; }
/** Zaun */
export function fence(v, x, z, n, y, c = 'white', axis = 'x') {
  for (let i = 0; i < n; i += 2) {
    const len = Math.min(2, n - i);
    if (axis === 'x') v.part('fence', x + i, z, y, c, { w: len, d: 1, h: 3 });
    else v.part('fence', x, z + i, y, c, { w: len, d: 1, h: 3, r: 1 });
  }
  return v;
}
/** Wasserfläche mit Wellen */
export function water(v, x, z, w, d, y = 0, c1 = 'azure', c2 = 'sky') {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) v.set(x + i, y, z + j, (i * 3 + j * 5) % 11 === 0 ? c2 : c1);
  v.smooth(x, z, w, d, y);
  return v;
}
/** Felsen: unregelmäßige Kugel */
export function rock(v, cx, cz, r, y, c = 'lgray', c2 = 'dgray') {
  v.ell(cx, y * 0.4 + r * 0.3, cz, r, r * 0.75, r * 0.9, c, (i, yy, j) => ((i * 5 + j * 3 + yy) % 7 === 0 ? c2 : c));
  return v;
}

/** Linie in der y-z-Ebene (Welt-Höhe in Noppen), Breite w in x */
export function lineYZ(v, x, w, z0, y0, z1, y1, c, th = 1) {
  const n = Math.ceil(Math.hypot(z1 - z0, (y1 - y0) / 0.4) * 2) + 1;
  for (let i = 0; i <= n; i++) { const t = i / n, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; for (let k = 0; k < th; k++) for (let a = 0; a < w; a++) v.set(x + a, Math.floor(y / 0.4) + k, Math.floor(z), c); }
  return v;
}
