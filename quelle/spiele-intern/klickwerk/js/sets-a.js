// Klickwerk – Sets Teil A: Küste, New York, Bauernhof, Burg, Fahrzeuge, Eisenbahn, Zimmer
import { V, wheel, seat, base, discX, discZ, tree, fir, fig, house, crenel, crenelRing, car, bogie, rails, flowers, bushes, fence, water, rock, lineYZ } from './kit.js';


/* ================= Hilfen (Premium-Bau) ================= */
// Zufall ohne Zufall: gleiche Eingabe → gleiche Farbe
const HS = (i, j, s = 0) => { const x = Math.sin(i * 12.9898 + j * 78.233 + s * 37.719) * 43758.5453; return x - Math.floor(x); };
function vn(x, z, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const a = HS(xi, zi, s), b = HS(xi + 1, zi, s), c = HS(xi, zi + 1, s), d = HS(xi + 1, zi + 1, s);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
/** Abschluss: Fliesen, auf denen etwas steht, werden wieder zu Platten mit Noppen (nichts steckt auf glatten Teilen) */
function fin(v) {
  const has = (x, y, z) => v.cells.has(v.k(x, y, z));
  const tops = new Set();
  for (const p of v.parts) {
    const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d;
    for (let x = Math.floor(p.x + 0.05); x < Math.ceil(p.x + fw - 0.05); x++) for (let z = Math.floor(p.z + 0.05); z < Math.ceil(p.z + fd - 0.05); z++) tops.add(v.k(x, Math.round(p.y) - 1, z));
  }
  // ganze zusammenhängende Fliesenfläche (gleiche Farbe, gleiche Höhe) wird zu Platten, sobald etwas darauf steht
  const dec = (k) => { const z = (k % 2048) - 1024, r = (k - (k % 2048)) / 2048, y = (r % 2048) - 1024, x = (r - (r % 2048)) / 2048 - 1024; return [x, y, z]; };
  const seen = new Set();
  for (const k of [...v.tile]) {
    if (seen.has(k)) continue;
    const c = v.cells.get(k), reg = [k], st = [k]; seen.add(k); let hit = false;
    while (st.length) {
      const kk = st.pop(), [x, y, z] = dec(kk);
      if (has(x, y + 1, z) || tops.has(kk)) hit = true;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = v.k(x + dx, y, z + dz); if (!seen.has(nk) && v.tile.has(nk) && v.cells.get(nk) === c) { seen.add(nk); reg.push(nk); st.push(nk); } }
    }
    if (hit) reg.forEach((kk) => v.tile.delete(kk));
  }
  return v;
}
/** Fläche in drei Farbtönen (Flecken wie gewachsen) */
function patch(v, x, z, w, d, y, c1, c2, c3, s = 1, sc = 3.2) {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const n = vn((x + i) / sc, (z + j) / sc, s);
    v.set(x + i, y, z + j, n < 0.28 ? c2 : n > 0.74 ? c3 : c1);
  }
  return v;
}
const meadow = (v, x, z, w, d, y = 0, s = 1) => patch(v, x, z, w, d, y, 'green', 'dgreen', 'lime', s);
const sandy = (v, x, z, w, d, y = 0, s = 2) => patch(v, x, z, w, d, y, 'tan', 'dtan', 'lyellow', s, 2.6);
/** Wasser: Blautöne, glatt (Fliesen); wo etwas darauf steht, macht fin() wieder Noppen daraus */
function sea2(v, x, z, w, d, y = 0, s = 3, deep = 'blue', mid = 'azure') {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const n = vn((x + i) / 3, (z + j) / 3, s), h = HS(x + i, z + j, s);
    v.set(x + i, y, z + j, h > 0.975 ? 'white' : n < 0.42 ? deep : n > 0.84 ? 'sky' : mid);
  }
  v.smooth(x, z, w, d, y);
  return v;
}
/** Gelände aus Steinen: hf(i,j) → Höhe in Platten (0 = nichts); oben Deckfarbe, Seiten in Felstönen */
function terrain(v, x, z, w, d, y0, hf, top, side = ['lgray', 'dgray'], s = 5) {
  const H = []; for (let i = 0; i < w; i++) { H.push([]); for (let j = 0; j < d; j++) H[i].push(Math.max(0, Math.round(hf(i, j)))); }
  const hAt = (i, j) => (i < 0 || j < 0 || i >= w || j >= d ? 0 : H[i][j]);
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const h = H[i][j]; if (h <= 0) continue;
    for (let k = 0; k < h; k++) {
      const exp = hAt(i - 1, j) <= k || hAt(i + 1, j) <= k || hAt(i, j - 1) <= k || hAt(i, j + 1) <= k;
      const n = vn((x + i) / 2.2, (y0 + k) / 3 + (z + j) / 2.2, s);
      const tc = typeof top === 'function' ? top(i, j, k, h) : top;
      v.set(x + i, y0 + k, z + j, k === h - 1 && tc ? tc : exp ? side[n < 0.5 ? 0 : 1] : (side[2] || side[1]));
    }
  }
  return v;
}
/** Findling / Felsbrocken aus Steinen (mit Noppen) */
function boulder(v, cx, cz, rx, rz, ry, y, cols = ['lgray', 'dgray', 'white'], s = 7) {
  v.ell(cx, y * 0.4 + ry * 0.35, cz, rx, ry, rz, cols[0], (i, yy, j) => { if (yy < y) return null; const n = HS(i, j * 3 + yy, s); return n < 0.22 ? cols[1] : n > 0.9 && cols[2] ? cols[2] : cols[0]; });
  return v;
}
/** Grasbüschel, Blumen, Steinchen verteilen */
function tufts(v, list, y = null, cols = ['green', 'lime', 'dgreen']) { list.forEach(([x, z], i) => v.part('plant', x, z, y ?? topY(v, x, z), cols[i % cols.length], { w: 1, d: 1, h: 2, free: true })); return v; }
function blooms(v, list, y = null, cols = ['red', 'yellow', 'pink', 'white', 'purple', 'orange']) { list.forEach(([x, z], i) => v.part('flower', x, z, y ?? topY(v, x, z), cols[i % cols.length], { w: 1, d: 1, h: 1, free: true })); return v; }
function pebbles(v, list, y = 1, cols = ['lgray', 'dgray', 'white']) { list.forEach(([x, z], i) => v.part('round', x, z, y, cols[i % cols.length], { w: 1, d: 1, h: 1, free: true })); return v; }
function figure(v, x, z, y, shirt, legs, hair, r = 2, o = {}) { return fig(v, x, z, y, shirt, legs, hair || 'none', { ...o, r }); }
/** Bank: Füße, Sitz, Lehne (entlang x, Lehne hinten) */
function bench(v, x, z, y, L = 3, c = 'brown', leg = 'black') {
  v.box(x, z, 1, 2, y, 2, leg); v.box(x + L - 1, z, 1, 2, y, 2, leg);
  v.box(x, z, L, 2, y + 2, 1, c); v.box(x, z + 1, L, 1, y + 3, 3, c); v.smooth(x, z + 1, L, 1, y + 5);
  return v;
}
/** Sonnenschirm: Mast aus Rundsteinen (mit Noppen), Schirm oben drauf */
function parasol(v, x, z, y, nb = 4, c = 'yellow', c2 = 'white', D = 6, pole = 'white') {
  for (let i = 0; i < nb; i++) v.part('round', x, z, y + i * 3, pole, { w: 1, d: 1, h: 3, free: true });
  v.part('umbrella', x + 0.5 - D / 2, z + 0.5 - D / 2, y + nb * 3, c, { w: D, d: D, h: 3, c2, free: true });
  return v;
}
/** Laubbaum 2.0: Stamm aus Rundsteinen, Krone als runde Kugel aus Steinen (dreifarbig) */
function tree2(v, x, z, y, o = {}) {
  return v.sub(o.subName || 'Baum', () => {
    const th = o.trunk ?? 3, big = o.big, r = o.r ?? 2.4, ry = o.ry ?? r * 0.85;
    const tw = big ? 2 : 1;
    for (let k = 0; k < th; k++) v.part('round', x, z, y + k * 3, o.wood || 'brown', { w: tw, d: tw, h: 3, free: true });
    const yt = y + th * 3, cx = x + tw / 2, cz = z + tw / 2, cy = yt * 0.4 + ry * 0.92;
    const L = o.leaf || ['green', 'dgreen', 'lime'];
    v.ell(cx, cy, cz, r, ry, r, L[0], (i, yy, j) => { if (yy < yt) return null; if (yy <= yt + 1) return L[1]; const n = HS(i, j + yy * 7, 3); const up = yy > (cy / 0.4); return n < 0.25 ? L[1] : n > (up ? 0.72 : 0.9) ? L[2] : L[0]; });
    if (o.fruit) for (let a = 0; a < 5; a++) { const an = a * 1.3, fx = Math.floor(cx + Math.cos(an) * (r - 0.6)), fz = Math.floor(cz + Math.sin(an) * (r - 0.6)); const t = topY(v, fx, fz); if (t > yt) v.part('round', fx, fz, t, o.fruit, { w: 1, d: 1, h: 1, free: true }); }
    return yt;
  });
}
/** Fahrbahn mit Mittellinie (entlang z) und Gehweg mit Bordstein */
function road(v, x, z, w, d, axis = 'z') {
  v.box(x, z, w, d, 0, 1, 'dgray');
  if (axis === 'z') { const m = x + Math.floor(w / 2); for (let j = z; j < z + d; j++) if (j % 4 < 2) v.set(m, 0, j, 'white'); }
  else { const m = z + Math.floor(d / 2); for (let i = x; i < x + w; i++) if (i % 4 < 2) v.set(i, 0, m, 'white'); }
  v.smooth(x, z, w, d, 0); return v;
}
function walk(v, x, z, w, d, curb = null) {
  v.box(x, z, w, d, 0, 1, 'lgray');
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) v.set(x + i, 1, z + j, (Math.floor((x + i) / 2) + Math.floor((z + j) / 2)) % 2 ? 'lgray' : 'white');
  v.smooth(x, z, w, d, 1);
  if (curb === 'z0') for (let i = 0; i < w; i++) v.set(x + i, 1, z, 'dgray');
  if (curb === 'x0') for (let j = 0; j < d; j++) v.set(x, 1, z + j, 'dgray');
  if (curb === 'x1') for (let j = 0; j < d; j++) v.set(x + w - 1, 1, z + j, 'dgray');
  if (curb === 'z1') for (let i = 0; i < w; i++) v.set(x + i, 1, z + d - 1, 'dgray');
  return v;
}
/** Achse mit zwei Rädern quer (Räder außen, Achsträger dazwischen); x = linke Kante innen, w = Breite zwischen den Rädern */
function axle(v, x, z, y, w, hub = 'lgray', c = 'dgray', s = 0, spoke = false) {
  // Räder greifen 0,1 Noppen auf die Achse (sonst erkennt die Statik den seitlichen Halt nicht); Rad = Achse + Felge + Reifen
  wheel(v, x - 0.9, z, y, hub, { s, spoke }); wheel(v, x + w - 0.1, z, y, hub, { s, spoke });
  // Achsträger als echte Platten (seitlich an den Rädern), darauf kann das Fahrgestell aufsetzen
  for (const yy of [y + 1, y + 2]) { let i = 0; while (i < w) { const L = [8, 6, 4, 3, 2, 1].find((n) => n <= w - i); v.part('plate', x + i, z, yy, c, { w: L, d: 2, h: 1, free: true }); i += L; } }
  return y + 3;
}
/** Laterne auf Sockel */
function lampPost(v, x, z, y, c = 'black', h = 12) { v.part('lamp', x, z, y, c, { h, free: true }); return v; }
/** Poller */
function bollard(v, x, z, y, c = 'black') { v.part('round', x, z, y, c, { w: 1, d: 1, h: 2, free: true }); v.part('dome', x, z, y + 2, c, { w: 1, d: 1, h: 1, free: true }); return v; }
/** Schornstein mit Kopf */
function chim(v, x, z, y, h = 6, c = 'dred') { v.box(x, z, 1, 1, y, h, c); v.box(x, z, 1, 1, y + h, 1, 'dgray'); v.smooth(x, z, 1, 1, y + h); return v; }
/** Fensterreihe an einer Wand (Fassade entlang x bei z) */
function winRow(v, x0, z, y, n, step, o = {}) { for (let i = 0; i < n; i++) v.part('window', x0 + i * step, z, y, o.f || 'white', { w: o.w || 2, d: 1, h: o.h || 6, r: o.r || 0, c2: o.g || 'tclear' }); return v; }
/** Leuchtturm 2.0: Rundstein-Turm, Galerie mit Geländer, Laterne aus Glas-Rundsteinen (mit Noppen), Dach, Kegel, Blitzableiter */
function lt2(v, o) {
  const c = o.cx, cz = o.cz, y0 = o.y0 ?? 1, hb = o.hb || 9, r = o.r || 2.6, taper = o.taper ?? 0.8, bands = o.bands || ['white'], bh = o.bh || 1;
  let D = 0, y = y0;
  for (let lv = 0; lv < hb; lv++) {
    D = Math.max(2, Math.round(2 * (r - taper * lv / hb)));
    const col = typeof bands === 'function' ? bands(lv) : bands[Math.floor(lv / bh) % bands.length];
    if (o.ring && o.ring.lv === lv) { v.part('round', c - o.ring.D / 2, cz - o.ring.D / 2, y, o.ring.c || 'black', { w: o.ring.D, d: o.ring.D, h: 1, free: true }); y += 1; }
    v.part('round', c - D / 2, cz - D / 2, y, col, { w: D, d: D, h: 3, free: true }); y += 3;
  }
  const D0 = Math.max(2, Math.round(2 * r));
  if (o.door !== false) v.part('door', c - 1, cz - D0 / 2 - 0.35, y0, o.doorC || 'dgreen', { w: 2, d: 1, h: 6, c2: o.doorF || 'white', free: true });
  if (o.wins !== false) for (let lv = 3; lv < hb - 1; lv += 3) { const Dl = Math.max(2, Math.round(2 * (r - taper * lv / hb))); const yy = y0 + lv * 3 + (o.ring && o.ring.lv <= lv ? 1 : 0); v.part('window', c - 0.5, cz - Dl / 2 - 0.4, yy, o.winF || 'white', { w: 1, d: 1, h: 3, c2: 'tblue', free: true }); }
  return ltop(v, c, cz, y, D, o);
}
/** Laternen-Aufsatz (Galerie, Geländer, Leuchtfeuer, Dach) auf Höhe y, Turmdurchmesser D */
function ltop(v, c, cz, y, D, o = {}) {
  return v.sub(o.subName || 'Laterne', () => {
    const G = D + 2, gc = o.gallery || 'black', L = Math.max(2, D - (D > 3 ? 1 : 0));
    v.part('round', c - G / 2, cz - G / 2, y, gc, { w: G, d: G, h: 1, free: true });
    const n = Math.max(10, G * 4);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.part('bar', c - 0.5 + Math.cos(a) * (G / 2 - 0.3), cz - 0.5 + Math.sin(a) * (G / 2 - 0.3), y + 1, gc, { h: 3, free: true }); }
    v.part('round', c - L / 2, cz - L / 2, y + 1, o.lampC || 'gold', { w: L, d: L, h: 1, free: true });
    v.part('round', c - L / 2, cz - L / 2, y + 2, 'tyellow', { w: L, d: L, h: 3, free: true });
    v.part('round', c - L / 2, cz - L / 2, y + 5, 'tclear', { w: L, d: L, h: 2, free: true });
    v.part('round', c - (L + 1) / 2, cz - (L + 1) / 2, y + 7, o.roof || 'red', { w: L + 1, d: L + 1, h: 1, free: true });
    v.part('cone', c - L / 2, cz - L / 2, y + 8, o.roof || 'red', { w: L, d: L, h: 4, free: true });
    v.part('round', c - 0.5, cz - 0.5, y + 12, o.roof || 'red', { w: 1, d: 1, h: 1, free: true });
    v.part('bar', c - 0.5, cz - 0.5, y + 13, 'black', { h: 4, free: true });
    return y + 17;
  });
}
/** oberste belegte Höhe + 1 an einer Stelle */
function topY(v, x, z) { for (let y = 120; y >= 0; y--) if (v.cells.has(v.k(x, y, z))) return y + 1; return 0; }
/** Boot 2.0 auf dem Wasser (Rumpf-Element, Bug vorne = kleines z) */
function boat2(v, x, z, y, L, o = {}) {
  const W = o.w || 5, hull = o.hull || 'red', stripe = o.stripe || 'white';
  v.part('hull', x, z, y, o.keel || 'dred', { w: W, d: L, h: 1, free: true });
  v.part('hull', x, z, y + 1, hull, { w: W, d: L, h: 3, free: true });
  v.part('hull', x, z, y + 4, stripe, { w: W, d: L, h: 1, free: true });
  const b0 = z + Math.ceil(L * 0.42);
  v.box(x + 1, b0, W - 2, z + L - 1 - b0, y + 5, 1, o.deck || 'dtan');
  return { deckY: y + 6, b0 };
}
/** Satteldach-Haus 2.0: Sockel, Wände mit Ecklisenen, Fenster mit Läden, Tür mit Vordach, Dach mit Ortgang, Schornstein */
function cottage(v, x, z, w, d, y, o = {}) {
  const wall = o.wall || 'white', trim = o.trim || wall, h = (o.floors || 1) * 9, roofC = o.roofC || 'red', axis = o.axis || 'x';
  v.box(x, z, w, d, y, 1, o.plinth || 'dgray'); y += 1;
  v.walls(x, z, w, d, y, h, wall, (i, j, k) => ((i === 0 || i === w - 1) && (j === 0 || j === d - 1) ? trim : k === h - 1 && o.band ? o.band : wall));
  const fc = o.frame || 'white', g = o.glass || 'tclear';
  const doorX = o.doorX ?? x + Math.floor(w / 2) - 1, front = o.doorSide === 'back' ? z + d - 1 : z;
  for (let f = 0; f < (o.floors || 1); f++) {
    const wy = y + f * 9 + 2;
    for (const zz of [z, z + d - 1]) for (let i = 1; i + 2 <= w - 1; i += 3) {
      if (f === 0 && zz === front && o.door !== false && i + 1 >= doorX - x && i <= doorX - x + 1) continue;
      v.part('window', x + i, zz, wy, fc, { w: 2, d: 1, h: 5, c2: g });
    }
    for (const xx of [x, x + w - 1]) for (let j = 1; j + 2 <= d - 1; j += 3) v.part('window', xx, z + j, wy, fc, { w: 2, d: 1, h: 5, r: 1, c2: g });
  }
  if (o.door !== false) {
    v.part('door', doorX, front, y, o.doorC || 'dgreen', { w: 2, d: 1, h: 7, c2: fc });
  }
  v.box(x, z, w, d, y + h, 1, o.eave || wall);
  const top = y + h + 1;
  const ry = v.sub(o.subName || 'Dach', () => {
    if (o.roof === 'hip') return v.hip(x - 1, z - 1, w + 2, d + 2, top - 1 + 1, roofC);
    return v.gable(x, z, w, d, top, roofC, axis, o.gableC || wall, o.ridge || roofC);
  });
  if (o.chimney) { // Kamin außen an der Giebelseite, vom Boden bis über den First
    const rh = Math.floor((axis === 'x' ? d : w) / 2) * 3 + 4, cc = o.chimC || 'dred';
    const [cxx, czz] = axis === 'x' ? [x + w, z + Math.floor(d / 2) - (d % 2 ? 0 : 1)] : [x + Math.floor(w / 2) - (w % 2 ? 0 : 1), z + d];
    const [cw, cd] = axis === 'x' ? [1, 2] : [2, 1];
    v.box(cxx, czz, cw, cd, y - 1, top - y + 1 + rh, cc); v.box(cxx, czz, cw, cd, top + rh, 1, 'dgray');
  }
  return ry;
}
/** Mauerwerk-Farbe (hellgrau mit dunklen Steinen und Moos) */
const STONE = (x, y, z, s = 0) => { const by = Math.floor(y / 3), bx = Math.floor((x + z + (by % 2) * 2) / 3); const n = HS(bx, by * 7, s); return n < 0.14 ? 'dgray' : 'lgray'; };
/** Mauer mit Steintextur (gefüllt) */
function wallS(v, x, z, w, d, y, h, s = 0) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) v.set(x + i, y + k, z + j, STONE(x + i, y + k, z + j, s)); return v; }
/** Zinnen auf Rechteck-Rand */
function merlons(v, x, z, w, d, y, c = 'lgray') { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { if (i > 0 && j > 0 && i < w - 1 && j < d - 1) continue; if ((i + j) % 2 === 0) v.box(x + i, z + j, 1, 1, y, 3, c); } return v; }
/** Fackel auf Ständer */
function torchStand(v, x, z, y, n = 3) { for (let i = 0; i < n; i++) v.part('round', x, z, y + i * 3, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.part('cone', x, z, y + n * 3, 'torange', { w: 1, d: 1, h: 2, free: true }); return v; }
/** Pferd (Kopf vorne = kleines z) */
function horse(v, x, z, y, c = 'brown', mane = 'dbrown', saddle = null) {
  for (const [dx, dz] of [[0, 0], [1, 0], [0, 4], [1, 4]]) { v.box(x + dx, z + dz, 1, 1, y, 1, 'black'); v.box(x + dx, z + dz, 1, 1, y + 1, 5, c); }
  v.box(x, z, 2, 5, y + 6, 4, c);
  if (saddle) { v.box(x, z + 2, 2, 2, y + 10, 1, saddle); }
  v.box(x, z, 2, 1, y + 10, 4, c); v.box(x, z - 1, 2, 3, y + 14, 3, c); v.box(x, z - 1, 2, 1, y + 15, 1, 'black');
  v.box(x, z + 1, 2, 1, y + 10, 4, mane);
  return v;
}
/** Huhn (Kopf vorne = kleines z) */
function chicken(v, x, z, y, c = 'white') { v.box(x, z, 1, 2, y, 3, c); v.box(x, z, 1, 1, y + 3, 3, c); v.box(x, z, 1, 1, y + 6, 1, 'red'); v.box(x, z + 1, 1, 1, y + 3, 1, c); return v; }
/** Heuballen */
function hay(v, x, z, y, w = 2, d = 2) { v.box(x, z, w, d, y, 3, 'yellow'); v.box(x, z, w, d, y + 3, 1, 'lyellow'); v.smooth(x, z, w, d, y + 3); return v; }
/** Limousine entlang z (Front = kleines z): Achsen, Fahrgestell, Karosserie, Scheiben, Dach, Lichter */
function sedan(v, x, z, y, W, L, body, o = {}) {
  const ax = o.axles || [z + 2, z + L - 4];
  v.sub(o.subName || 'Fahrgestell', () => ax.forEach((za) => axle(v, x, za, y, W, o.hub || 'silver', 'dgray', o.ws ?? 1)));
  v.box(x, z, W, L, y + 3, 1, o.chassis || 'black');
  v.box(x, z, W, 1, y + 4, 1, o.bumper || 'silver'); v.box(x, z + L - 1, W, 1, y + 4, 1, o.bumper || 'silver');
  for (let j = 1; j < L - 1; j++) v.box(x, z + j, W, 1, y + 4, 3, body);
  if (o.stripe) for (let j = 1; j < L - 1; j++) for (const i of [0, W - 1]) v.set(x + i, y + 5, z + j, o.stripe);
  v.box(x + 1, z, W - 2, 1, y + 5, 1, o.grill || 'black'); v.set(x, y + 5, z, 'tyellow'); v.set(x + W - 1, y + 5, z, 'tyellow');
  v.box(x, z + L - 1, W, 1, y + 5, 2, body); v.set(x, y + 5, z + L - 1, 'tred'); v.set(x + W - 1, y + 5, z + L - 1, 'tred');
  const c0 = o.cab0 ?? 4, c1 = o.cab1 ?? L - 3;
  v.box(x - 1, z + 1, W + 2, c0 - 1, y + 7, 1, body); v.smooth(x - 1, z + 1, W + 2, c0 - 1, y + 7);
  v.box(x - 1, z + c1, W + 2, L - c1 - 1, y + 7, 1, body); v.smooth(x - 1, z + c1, W + 2, L - c1 - 1, y + 7);
  v.box(x, z, W, 1, y + 7, 1, body);
  for (let i = 0; i < W; i++) v.part('slope', x + i, z + c0, y + 7, o.glass || 'tclear', { w: 1, d: 2, r: 0 });
  for (let j = c0 + 2; j < c1; j++) for (const i of [0, W - 1]) v.box(x + i, z + j, 1, 1, y + 7, 3, j === Math.floor((c0 + c1) / 2) + 1 ? body : 'tclear');
  v.box(x + 1, z + c0 + 2, W - 2, c1 - c0 - 2, y + 7, 2, o.seat || 'black');
  v.box(x, z + c1 - 1, W, 1, y + 7, 3, 'tclear');
  v.box(x, z + c0 + 1, W, c1 - c0 - 1, y + 10, 1, o.roof || body); v.smooth(x, z + c0 + 1, W, c1 - c0 - 1, y + 10);
  return { roofY: y + 11, c0, c1 };
}
/** Verkehrskegel */
function cone2(v, x, z, y) { v.part('round', x, z, y, 'orange', { w: 1, d: 1, h: 1, free: true }); v.part('cone', x, z, y + 1, 'orange', { w: 1, d: 1, h: 3, free: true }); return v; }
/** Gleis entlang z: Schotter (y0), Schwellen (y1), Schienen (y2). Räder stehen auf y3. */
function track(v, x, z, L, w = 8) {
  patch(v, x, z, w, L, 0, 'dgray', 'lgray', 'dgray', 13, 1.4);
  for (let j = 0; j < L; j += 2) v.box(x, z + j, w, 1, 1, 1, 'dbrown');
  v.box(x + 2, z, 1, L, 2, 1, 'silver'); v.box(x + w - 3, z, 1, L, 2, 1, 'silver');
  return 3;
}
/** Radsatz auf den Schienen (Gleis bei x, Breite 8): Räder auf den Schienen, Achsträger + Lagerplatte dazwischen; Wagenboden auf y+5 (1 Platte Luft über den Rädern) */
function wheelset(v, x, z, y = 3, hub = 'dgray') {
  axle(v, x + 3, z, y, 2, hub, 'black');
  v.box(x + 3, z, 2, 2, y + 3, 2, 'black');
  return y + 5;
}
/** Zimmer-Ecke: Dielenboden, Rückwand (hinten, großes z) und Seitenwand (rechts, großes x) mit Fußleiste und Tapete */
function room(v, W, D, H, o = {}) {
  const fl = o.floor || ['brown', 'nougat', 'brown'], wall = o.wall || 'tan', wall2 = o.wall2 || wall;
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) v.set(i, 0, j, o.checker ? ((i + j) % 2 ? o.checker[0] : o.checker[1]) : fl[(Math.floor(i / 1) + (Math.floor((j + (i % 2) * 3) / 4) % 2)) % fl.length]);
  v.smooth(0, 0, W - 1, D - 1, 0);
  for (let k = 0; k < H; k++) {
    for (let i = 0; i < W; i++) v.set(i, 1 + k, D - 1, k === 0 ? (o.base || 'white') : k === H - 1 ? (o.trim || 'white') : (o.pattern ? o.pattern(i, k, wall) : wall));
    for (let j = 0; j < D - 1; j++) v.set(W - 1, 1 + k, j, k === 0 ? (o.base || 'white') : k === H - 1 ? (o.trim || 'white') : (o.pattern ? o.pattern(j, k, wall2) : wall2));
  }
  return v;
}
/** Bild an der Wand (Rückwand bei z, Fläche w×h ab x,y) */
function picture(v, x, y, z, w, h, frame, fill) { for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) v.set(x + i, y + k, z, i === 0 || k === 0 || i === w - 1 || k === h - 1 ? frame : (typeof fill === 'function' ? fill(i, k) : fill)); return v; }
/** Topfpflanze */
function pot(v, x, z, y, c = 'terra', big = false) { v.part('round', x, z, y, c === 'terra' ? 'nougat' : c, { w: 1, d: 1, h: 3, free: true }); v.part('plant', x, z, y + 3, 'green', { w: 1, d: 1, h: 2, free: true }); return v; }
/** Teppich (Fliesen, 2 Farben) */
function rug(v, x, z, w, d, c1, c2, y = 1) {
  const occ = (cx, cz) => v.cells.has(v.k(cx, y, cz)) || v.parts.some((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return p.y <= y && p.y + p.h > y && cx + 0.5 > p.x && cx + 0.5 < p.x + fw && cz + 0.5 > p.z && cz + 0.5 < p.z + fd; });
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { if (occ(x + i, z + j)) continue; v.set(x + i, y, z + j, i === 0 || j === 0 || i === w - 1 || j === d - 1 ? c2 : c1); v.smooth(x + i, z + j, 1, 1, y); }
  return v;
}
/** Möwe (sitzt auf Noppen) */
function gull(v, x, z, y) { v.box(x, z, 1, 1, y, 3, 'white'); v.box(x - 1, z, 3, 1, y + 3, 1, 'lgray'); v.box(x, z, 1, 1, y + 4, 1, 'white'); return v; }

const kueste = [
  { id: 'portland', n: 'Portland Head Light', o: 'Kap Elizabeth, USA', f: 'Einer der ältesten Leuchttürme der USA – 1791 in Betrieb genommen, auf Wunsch von George Washington gebaut.', b() {
    const v = V(); sea2(v, 0, 0, 28, 22);
    // Felsküste aus Steinen: Klippe mit Stufen, oben Wiese
    const e = (i, j) => Math.min(j - (4 + 1.6 * Math.sin(i * 0.55)), i - (3 + 1.6 * Math.sin(j * 0.7 + 1)));
    terrain(v, 0, 0, 28, 22, 1, (i, j) => { const d = e(i, j); if (d < 0) return 0; return Math.min(10, Math.round(3 + d * 2.6 + vn(i / 2, j / 2, 4) * 2)); },
      (i, j, k, h) => (h >= 10 ? (vn(i / 3, j / 3, 9) < 0.3 ? 'dgreen' : vn(i / 3, j / 3, 9) > 0.72 ? 'lime' : 'green') : null), ['lgray', 'dgray'], 3);
    // Brandung und Felsen im Wasser
    for (const [x, z, r] of [[2, 3, 1.6], [6, 2, 1.3], [12, 1.5, 1.4], [1, 9, 1.5], [1.5, 15, 1.7], [18, 2, 1.2], [24, 2.5, 1.5]]) boulder(v, x, z, r, r * 0.9, 1.1, 1, ['dgray', 'lgray', 'black'], x + z);
    v.part('rock', 9, 0, 1, 'dgray', { w: 2, d: 2, h: 2, free: true }); v.part('rock', 21, 0, 1, 'lgray', { w: 2, d: 1, h: 2, free: true });
    // Turm
    lt2(v, { cx: 10, cz: 12, r: 3, hb: 12, taper: 1, bands: ['white'], roof: 'black', gallery: 'black', y0: 11, doorC: 'dgreen' });
    // Verbindungsgang + Wärterhaus (Keeper's House)
    v.box(13, 11, 2, 3, 11, 7, 'white'); v.box(13, 11, 2, 3, 18, 1, 'red'); v.part('window', 13, 11, 13, 'dgreen', { w: 2, d: 1, h: 4, c2: 'tclear' });
    cottage(v, 15, 9, 9, 7, 11, { wall: 'white', trim: 'white', roofC: 'red', frame: 'dgreen', doorC: 'dgreen', axis: 'x', plinth: 'dgray', chimney: true });
    // Weg aus Kies vom Haus zum Klippenrand, Zaun, Fahne, Blumen
    for (let j = 4; j < 9; j++) for (const x of [18, 19]) { const t = topY(v, x, j); if (t === 11) { v.set(x, 10, j, j % 2 ? 'tan' : 'dtan'); v.smooth(x, j, 1, 1, 10); } }
    for (let i = 8; i < 26; i += 2) { const t1 = topY(v, i, 7), t2 = topY(v, i + 1, 7); if (t1 === 11 && t2 === 11 && i !== 18) v.part('fence', i, 7, 11, 'white', { w: 2, d: 1, h: 3 }); }
    v.part('flag', 7, 18, 11, 'blue', { w: 1, d: 1, h: 16, free: true });
    blooms(v, [[14, 8], [15, 16], [24, 9], [24, 15], [12, 16], [8, 8], [17, 16]], 11, ['red', 'yellow', 'pink', 'white']);
    tufts(v, [[6, 15], [9, 17], [26, 12], [26, 18], [14, 19], [6, 11]]);
    bench(v, 9, 18, 11, 3, 'white', 'dgray');
    figure(v, 22, 6, 11, 'red', 'dblue', 'dbrown'); figure(v, 11, 8, 11, 'dblue', 'tan', 'black');
    return fin(v);
  } },
  { id: 'westerhever', n: 'Westerheversand', o: 'Nordfriesland, Deutschland', f: 'Der rot-weiße Turm steht seit 1906 auf einer Warft in den Salzwiesen – eines der bekanntesten Fotomotive Deutschlands.', b() {
    const v = V(); patch(v, 0, 0, 26, 22, 0, 'green', 'sgreen', 'lime', 4);
    // Priel durch die Salzwiese
    for (let i = 0; i < 26; i++) { const c = 2.5 + 1.6 * Math.sin(i * 0.33); for (let j = 0; j < 7; j++) if (Math.abs(j - c) < 1.3) { v.set(i, 0, j, HS(i, j) > 0.8 ? 'sky' : 'sblue'); v.smooth(i, j, 1, 1, 0); } }
    // Warft (aufgeschütteter Hügel)
    const dw = (i, j) => Math.hypot((i - 12.5) / 1.9, j - 13);
    terrain(v, 0, 5, 26, 17, 1, (i, j) => { const d = dw(i, j + 5); return d < 6.4 ? 6 : Math.max(0, Math.round(6 - (d - 6.4) * 2.2)); },
      (i, j) => (vn(i / 3, j / 3, 6) > 0.7 ? 'lime' : 'green'), ['green', 'dgreen'], 8);
    const Y = 7;
    lt2(v, { cx: 12.5, cz: 13, r: 2.6, hb: 13, taper: 0.7, bands: ['red', 'red', 'white', 'white'], bh: 1, roof: 'red', gallery: 'black', y0: Y, doorC: 'dblue' });
    for (const x of [3, 17]) cottage(v, x, 10, 6, 7, Y, { wall: 'white', roofC: 'red', axis: 'z', frame: 'white', doorC: 'dblue', plinth: 'dred', chimney: true });
    // Treppenweg die Warft hinauf
    for (let j = 5; j < 11; j++) for (const x of [12, 13]) { const t = topY(v, x, j); if (t > 1) { v.set(x, t - 1, j, (j + x) % 2 ? 'tan' : 'dtan'); v.smooth(x, j, 1, 1, t - 1); } }
    // Salzwiese: Strandflieder, Schafe, Zaun, Bank
    blooms(v, [[1, 8], [3, 18], [23, 8], [24, 18], [7, 20], [20, 20], [0, 14], [25, 13], [9, 7], [16, 7]], null, ['purple', 'lav', 'purple', 'white']);
    tufts(v, [[2, 10], [22, 11], [5, 21], [18, 21], [0, 20], [24, 21], [10, 7], [15, 8]], null, ['sgreen', 'green', 'lime']);
    for (const [x, z, r] of [[1, 6, 1], [21, 4, 0], [23, 15, 0], [2, 15, 1], [6, 18, 0], [19, 18, 1]]) v.part('sheep', x, z, topY(v, x, z), 'white', { w: 1, d: 2, h: 3, r, free: true });
    for (let i = 0; i < 26; i += 2) if (i < 9 || i > 15) { const t = topY(v, i, 7); if (t === topY(v, i + 1, 7)) v.part('fence', i, 7, t, 'brown', { w: 2, d: 1, h: 3 }); }
    bench(v, 15, 5, 1, 3, 'brown', 'dbrown');
    figure(v, 10, 6, 1, 'yellow', 'dblue', 'dbrown'); figure(v, 14, 0, 1, 'red', 'dgray', 'orange');
    return fin(v);
  } },
  { id: 'rotersand', n: 'Leuchtturm Roter Sand', o: 'Wesermündung, Deutschland', f: 'Er steht seit 1885 mitten im Meer auf einem Senkkasten – damals ein technisches Meisterstück.', b() {
    const v = V(); sea2(v, 0, 0, 20, 20, 0, 4, 'dblue', 'blue');
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; if (Math.cos(a) < -0.6 && Math.sin(a) > 0) continue; v.part('rock', 9 + Math.cos(a) * 7.5, 9 + Math.sin(a) * 7.5, 1, i % 3 ? 'dgray' : 'lgray', { w: 2, d: 2, h: 2, free: true }); }
    v.part('round', 4, 4, 1, 'black', { w: 12, d: 12, h: 3, free: true });
    v.part('round', 4, 4, 4, 'dgray', { w: 12, d: 12, h: 3, free: true });
    v.part('round', 4, 4, 7, 'black', { w: 12, d: 12, h: 3, free: true });
    v.part('round', 3, 3, 10, 'dgray', { w: 14, d: 14, h: 1, free: true });
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; v.part('bar', 9.5 + Math.cos(a) * 6.4, 9.5 + Math.sin(a) * 6.4, 11, 'white', { h: 3, free: true }); }
    v.part('ladder', 9.5, 3.4, 1, 'dgray', { h: 10, free: true });
    for (const [x, z] of [[5, 7], [14, 12]]) v.part('crate', x, z, 11, 'dbrown', { w: 1, d: 1, h: 2, free: true });
    v.part('barrel', 13, 6, 11, 'red', { w: 1, d: 1, h: 3, free: true });
    lt2(v, { cx: 10, cz: 10, r: 2.8, hb: 11, taper: 0.5, bands: (lv) => (lv < 4 ? 'red' : lv < 8 ? 'white' : 'black'), roof: 'black', gallery: 'black', y0: 11, doorC: 'dred', ring: { lv: 8, D: 9, c: 'black' } });
    const yc = 11 + 8 * 3 + 1;
    for (const a of [Math.PI * 1.25, Math.PI * 1.75, Math.PI * 0.5]) {
      const x = 10 + Math.cos(a) * 3.5, z = 10 + Math.sin(a) * 3.5;
      v.part('round', x - 1, z - 1, yc, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('round', x - 1, z - 1, yc + 3, 'black', { w: 2, d: 2, h: 1, free: true });
      v.part('cone', x - 1, z - 1, yc + 4, 'black', { w: 2, d: 2, h: 3, free: true });
    }
    const b = boat2(v, 0, 11, 1, 8, { w: 4, hull: 'orange', stripe: 'white', deck: 'lgray' });
    v.box(1, 16, 2, 2, b.deckY, 3, 'white'); v.box(1, 16, 2, 1, b.deckY + 1, 2, 'tclear'); v.box(1, 16, 2, 2, b.deckY + 3, 1, 'orange');
    v.part('round', 17, 1, 1, 'red', { w: 2, d: 2, h: 3, free: true }); v.part('cone', 17, 1, 4, 'red', { w: 2, d: 2, h: 3, free: true });
    return fin(v);
  } },
  { id: 'kampen', n: 'Leuchtturm Kampen', o: 'Sylt, Deutschland', f: 'Der älteste Leuchtturm Sylts (1856). Sein schwarzes Band macht ihn bei Tag gut erkennbar.', b() {
    const v = V(); sandy(v, 0, 0, 22, 22, 0, 3);
    terrain(v, 0, 0, 22, 22, 1, (i, j) => { const d = Math.hypot(i - 11, j - 12); if (d < 5) return 4; if (i >= 9 && i <= 13 && j < 8) return 0; const n = vn(i / 3.5, j / 3.5, 5); return Math.max(0, Math.round(n * 7 - 1 - Math.max(0, 4 - j) * 2)); },
      (i, j, k, h) => (h === 4 && Math.hypot(i - 11, j - 12) < 5 ? (HS(i, j, 2) > 0.7 ? 'lime' : 'green') : vn(i / 2, j / 2, 7) > 0.68 ? 'purple' : HS(i, j, 3) > 0.75 ? 'lyellow' : 'tan'), ['tan', 'dtan'], 6);
    v.part('round', 7, 8, 5, 'lgray', { w: 8, d: 8, h: 1, free: true });
    lt2(v, { cx: 11, cz: 12, r: 3, hb: 14, taper: 0.7, bands: (lv) => (lv === 4 || lv === 5 ? 'black' : 'white'), roof: 'dgray', gallery: 'dgray', y0: 6, doorC: 'dgray' });
    for (let j = 0; j < 8; j++) { const t = Math.max(1, Math.min(4, 1 + Math.floor(j / 2))); for (const x of [10, 11, 12]) { for (let y = 1; y < t; y++) v.set(x, y, j, 'dtan'); v.set(x, t, j, x === 11 ? 'dbrown' : 'brown'); } }
    const pts = []; for (let i = 0; i < 22; i++) for (let j = 0; j < 22; j++) if (HS(i, j, 9) > 0.86 && Math.hypot(i - 11, j - 12) > 5.5 && (i < 9 || i > 13 || j > 8)) pts.push([i, j]);
    pts.forEach(([x, z], n) => v.part('plant', x, z, topY(v, x, z), n % 3 ? 'sgreen' : 'lime', { w: 1, d: 1, h: 2, free: true }));
    figure(v, 7, 7, topY(v, 7, 7), 'dblue', 'tan', 'yellow'); figure(v, 14, 9, 5, 'red', 'dblue', 'dbrown');
    // Meer mit Brandung vorne
    for (let i = 0; i < 22; i++) for (let j = 0; j < 3; j++) if (!v.get(i, 1, j)) { v.set(i, 0, j, j === 2 ? 'white' : HS(i, j) > 0.8 ? 'sky' : 'azure'); v.smooth(i, j, 1, 1, 0); }
    // Leuchtturmwärterhaus auf Sockel in den Dünen
    const hy = Math.max(topY(v, 15, 15), topY(v, 20, 15), topY(v, 15, 20), topY(v, 20, 20), topY(v, 17, 17));
    for (let i = 15; i < 21; i++) for (let j = 15; j < 21; j++) for (let yy = 1; yy < hy; yy++) if (!v.get(i, yy, j)) v.set(i, yy, j, 'lgray');
    for (let i = 15; i < 21; i++) for (let j = 15; j < 21; j++) { v.set(i, hy, j, null); for (let yy = hy + 1; yy < hy + 6; yy++) v.set(i, yy, j, null); }
    for (const p of v.parts.filter((p) => p.t === 'plant' && p.x >= 14 && p.x <= 21 && p.z >= 14 && p.z <= 21)) v.parts.splice(v.parts.indexOf(p), 1);
    cottage(v, 15, 15, 6, 6, hy, { wall: 'white', roofC: 'dgray', axis: 'x', frame: 'dgray', doorC: 'dgray', plinth: 'lgray', chimney: true });
    // Strandkorb und Badegäste am Wasser
    v.box(3, 3, 3, 2, 1, 2, 'white'); v.box(3, 4, 3, 1, 3, 5, 'blue'); v.box(3, 3, 1, 1, 3, 3, 'white'); v.box(5, 3, 1, 1, 3, 3, 'white'); v.box(3, 3, 3, 2, 8, 1, 'blue');
    figure(v, 15, 3, topY(v, 15, 3), 'red', 'yellow', 'black'); parasol(v, 18, 4, topY(v, 18, 4), 3, 'yellow', 'white', 4);
    return fin(v);
  } },
  { id: 'hatteras', n: 'Cape Hatteras', o: 'North Carolina, USA', f: 'Mit 63 Metern der höchste Ziegel-Leuchtturm der USA. 1999 wurde er komplett 870 m landeinwärts versetzt!', b() {
    const v = V(); sandy(v, 0, 0, 24, 24, 0, 5); sea2(v, 0, 0, 24, 4, 0, 6);
    for (let i = 0; i < 24; i++) { v.set(i, 0, 4, 'white'); v.smooth(i, 4, 1, 1, 0); }
    const cx = 11, cz = 13;
    v.cyl(cx, cz, 4.6, 1, 2, 'lgray'); v.cyl(cx, cz, 4.3, 3, 6, 'dred', 0, (i, k, j) => (k === 5 ? 'lgray' : 'dred'));
    v.part('door', cx - 1, cz - 5, 3, 'black', { w: 2, d: 1, h: 6, c2: 'lgray' });
    const H = 60;
    for (let k = 0; k < H; k++) {
      const r = 3.5 - 1.0 * k / H;
      v.cyl(cx, cz, r, 9 + k, 1, 'white', 1.6, (i, kk, j, c, a) => (((a / (Math.PI * 2) + k / 30) % 1 + 1) % 1 < 0.5 ? 'black' : 'white'));
    }
    v.cyl(cx, cz, 2.6, 9 + H, 1, 'black');
    ltop(v, cx, cz, 10 + H, 5, { roof: 'black', gallery: 'black' });
    cottage(v, 15, 15, 8, 6, 1, { wall: 'white', roofC: 'dgray', axis: 'x', frame: 'dgreen', doorC: 'dgreen', plinth: 'dred', chimney: true, doorX: 18 });
    for (let i = 16; i < 24; i += 2) v.part('fence', i, 13, 1, 'white', { w: 2, d: 1, h: 3 });
    for (let j = 6; j < 8; j++) for (const x of [cx - 1, cx]) { v.set(x, 0, j, 'lgray'); v.smooth(x, j, 1, 1, 0); }
    terrain(v, 0, 16, 10, 8, 1, (i, j) => Math.max(0, Math.round(vn(i / 3, j / 3, 3) * 5 - 1 + j * 0.3)), (i, j) => (HS(i, j, 1) > 0.7 ? 'lyellow' : 'tan'), ['tan', 'dtan']);
    const pts = []; for (let i = 0; i < 24; i++) for (let j = 6; j < 24; j++) if (HS(i, j, 4) > 0.88 && Math.hypot(i - cx, j - cz) > 5.5 && !(i >= 14 && j >= 13)) pts.push([i, j]);
    pts.forEach(([x, z], n) => v.part('plant', x, z, topY(v, x, z), n % 2 ? 'sgreen' : 'lime', { w: 1, d: 1, h: 2, free: true }));
    figure(v, 5, 7, 1, 'yellow', 'dblue', 'dbrown'); figure(v, 15, 8, 1, 'white', 'red', 'black');
    parasol(v, 3, 10, 1, 2, 'red', 'white', 4);
    return fin(v);
  } },
  { id: 'peggys', n: "Peggy's Cove", o: 'Nova Scotia, Kanada', f: 'Der Leuchtturm sitzt auf riesigen, vom Gletscher glattgeschliffenen Granitfelsen.', b() {
    const v = V(); sea2(v, 0, 0, 22, 20, 0, 7, 'blue', 'azure');
    const cx = 10, cz = 10;
    terrain(v, 0, 0, 22, 20, 1, (i, j) => {
      const d = Math.hypot((i - cx) / 1.25, j - cz); if (d < 3.4) return 9;
      const n = vn(i / 3.2, j / 3.2, 2); return Math.max(0, Math.round(10 - d * 1.15 + n * 4 - 2));
    }, (i, j, k) => (HS(i, j, k) > 0.8 ? 'white' : HS(i, j, k + 1) > 0.85 ? 'tan' : 'lgray'), ['lgray', 'white'], 11);
    lt2(v, { cx, cz, r: 2.8, hb: 9, taper: 0.6, bands: ['white'], roof: 'red', gallery: 'red', y0: 10, doorC: 'red', doorF: 'white' });
    const hy = Math.max(topY(v, 15, 12), topY(v, 19, 16), topY(v, 15, 16), topY(v, 19, 12));
    for (let i = 15; i < 20; i++) for (let j = 12; j < 17; j++) for (let y = 1; y < hy; y++) if (!v.get(i, y, j)) v.set(i, y, j, 'dgray');
    cottage(v, 15, 12, 5, 5, hy, { wall: 'red', trim: 'white', roofC: 'dgray', axis: 'x', frame: 'white', doorC: 'white', plinth: 'dgray' });
    for (const [x, z] of [[6, 5], [7, 5]]) v.part('crate', x, z, topY(v, x, z), 'tan', { w: 1, d: 1, h: 2, free: true });
    for (const [x, z, c] of [[5, 13, 'red'], [4, 14, 'yellow']]) { const t = topY(v, x, z); v.part('round', x, z, t, c, { w: 1, d: 1, h: 2, free: true }); v.part('round', x, z, t + 2, 'white', { w: 1, d: 1, h: 1, free: true }); }
    figure(v, 12, 5, topY(v, 12, 5), 'yellow', 'dblue', 'dbrown');
    for (let i = 0; i < 22; i++) for (let j = 0; j < 20; j++) if (!v.get(i, 1, j) && (v.get(i + 1, 1, j) || v.get(i - 1, 1, j) || v.get(i, 1, j + 1) || v.get(i, 1, j - 1)) && HS(i, j, 5) > 0.5) v.set(i, 0, j, 'white');
    v.part('rock', 1, 1, 1, 'lgray', { w: 3, d: 2, h: 3, free: true }); v.part('rock', 18, 1, 1, 'white', { w: 2, d: 2, h: 2, free: true });
    return fin(v);
  } },
  { id: 'kutter', n: 'Krabbenkutter Anni', o: 'Husum, Deutschland', f: 'Krabbenkutter fangen in der Nordsee Nordseekrabben – gekocht wird gleich an Bord.', b() {
    const v = V(); sea2(v, 0, 0, 30, 30, 0, 8, 'blue', 'azure');
    const cx = 15, z0 = 4, L = 22;
    const hw = (j) => { const t = (j - z0) / L; if (t < 0 || t > 1) return 0; return t < 0.32 ? 3.6 * Math.sqrt(t / 0.32) : 3.6; };
    // Rumpf aus Steinen: Unterwasser dunkelrot, Wasserlinie weiß, Rumpf grün, Schanzkleid weiß, Deck aus Planken
    for (let j = z0; j < z0 + L; j++) {
      const w = hw(j + 0.5); if (w < 0.6) continue;
      const bow = j - z0 < 5;
      for (let i = Math.floor(cx - w + 0.3); i < Math.ceil(cx + w - 0.3); i++) {
        const edge = Math.abs(i + 0.5 - cx) > w - 1.05;
        const top = bow ? 9 : 7;
        for (let y = 1; y <= top; y++) {
          let c = y <= 2 ? 'dred' : y === 3 ? 'white' : 'dgreen';
          if (y === top) { if (!edge && !bow) continue; c = 'white'; }
          if (y === 6 && !edge && !bow) c = (i + j) % 3 ? 'dtan' : 'tan';
          v.set(i, y, j, c);
        }
      }
    }
    for (let j = z0 + 7; j < z0 + 18; j += 3) { v.set(cx - 4, 5, j, 'white'); v.set(cx + 3, 5, j, 'white'); }
    // Ruderhaus mit Rundum-Fenstern, Rettungsring, Dach mit Reling, Radar, Positionslampen
    v.sub('Ruderhaus', () => {
      const wz = z0 + 14;
      v.walls(cx - 3, wz, 6, 5, 7, 11, 'white', (i, j, k) => (k >= 6 && k <= 8 && !((i === 0 || i === 5) && (j === 0 || j === 4)) ? 'tclear' : k === 10 ? 'dgreen' : 'white'));
      v.part('door', cx - 3, wz + 2, 7, 'dgreen', { w: 2, d: 1, h: 6, r: 1, c2: 'white' });
      for (const [i, k, c] of [[2, 1, 'red'], [3, 1, 'white'], [2, 2, 'white'], [3, 2, 'red']]) v.set(cx - 3 + i, 7 + k + 1, wz, c);
      v.box(cx - 4, wz - 1, 8, 7, 18, 1, 'white'); v.box(cx - 3, wz, 6, 5, 19, 1, 'lgray');
      for (const [x, z] of [[cx - 4, wz - 1], [cx + 3, wz - 1], [cx - 4, wz + 5], [cx + 3, wz + 5]]) v.box(x, z, 1, 1, 19, 2, 'white');
      v.part('dish', cx - 1, wz + 1, 20, 'white', { w: 2, d: 2, h: 2, free: true });
      v.part('round', cx - 4, wz - 1, 21, 'tred', { w: 1, d: 1, h: 1, free: true }); v.part('round', cx + 3, wz - 1, 21, 'tgreen', { w: 1, d: 1, h: 1, free: true });
      v.box(cx + 1, wz + 3, 1, 1, 20, 6, 'black'); v.box(cx + 1, wz + 3, 1, 1, 26, 1, 'red');
    });
    // Mast mit zwei ausgefahrenen Auslegern, Netze hängen bis ins Wasser
    const mz = z0 + 10;
    v.sub('Mast & Ausleger', () => {
      v.box(cx - 1, mz, 2, 2, 7, 30, 'black'); v.box(cx - 1, mz, 2, 2, 37, 1, 'yellow');
      v.part('round', cx - 1, mz, 38, 'white', { w: 1, d: 1, h: 1, free: true });
      v.box(cx - 8, mz, 16, 2, 22, 1, 'black');
      v.box(cx - 8, mz, 1, 2, 23, 1, 'yellow'); v.box(cx + 7, mz, 1, 2, 23, 1, 'yellow');
      v.box(cx - 4, mz, 1, 2, 23, 6, 'black'); v.box(cx + 3, mz, 1, 2, 23, 6, 'black');
    });
    for (const nx of [cx - 8, cx + 7]) { v.part('lattice', nx, mz, 1, 'dgreen', { w: 1, d: 1, h: 20, free: true }); v.part('lattice', nx, mz + 1, 1, 'green', { w: 1, d: 1, h: 20, free: true }); }
    for (const nx of [cx - 8, cx + 7]) v.box(nx, mz, 1, 2, 1, 1, 'tan');
    // Deck: Krabbenkocher mit Schornstein, Fischkisten, Taurolle, Fässer, Fischer
    v.box(cx - 2, z0 + 6, 3, 3, 7, 6, 'silver'); v.box(cx - 2, z0 + 6, 3, 3, 13, 1, 'dgray'); v.box(cx - 1, z0 + 7, 1, 1, 14, 6, 'dgray');
    for (const [x, z, c] of [[cx + 1, z0 + 6, 'orange'], [cx + 1, z0 + 7, 'blue'], [cx + 1, z0 + 8, 'orange'], [cx - 3, z0 + 12, 'blue']]) v.part('crate', x, z, 7, c, { w: 1, d: 1, h: 2, free: true });
    v.part('round', cx + 1, z0 + 11, 7, 'tan', { w: 2, d: 2, h: 1, free: true });
    v.part('barrel', cx + 2, z0 + 20, 7, 'dbrown', { w: 1, d: 1, h: 3, free: true });
    v.part('flag', cx - 1, z0 + 20, 7, 'red', { w: 1, d: 1, h: 10, free: true });
    figure(v, cx - 1, z0 + 4, 7, 'yellow', 'yellow', 'yellow', 2, { outfit: 6, hat: 4 }); figure(v, cx + 1, z0 + 9, 7, 'orange', 'dblue', 'none', 1);
    // Möwen auf Ruderhaus, Mast-Ausleger und Boje
    gull(v, cx - 2, z0 + 16, 20); gull(v, cx + 5, mz, 23);
    v.part('round', 2, 2, 1, 'yellow', { w: 2, d: 2, h: 3, free: true }); v.part('round', 2, 2, 4, 'black', { w: 2, d: 2, h: 3, free: true }); gull(v, 3, 2, 7);
    v.part('round', 26, 25, 1, 'red', { w: 2, d: 2, h: 3, free: true }); v.part('cone', 26, 25, 4, 'red', { w: 2, d: 2, h: 3, free: true });
    return fin(v);
  } },
  { id: 'strandkorb', n: 'Strandkorb', o: 'Ostseeküste', f: 'Der Strandkorb wurde 1882 in Rostock erfunden – für eine Dame, die trotz Rheuma an den Strand wollte.', b() {
    const v = V(); sandy(v, 0, 0, 20, 18, 0, 4); sea2(v, 0, 0, 20, 4, 0, 2, 'azure', 'azure');
    for (let i = 0; i < 20; i++) { v.set(i, 0, 4, 'white'); v.smooth(i, 4, 1, 1, 0); if (HS(i, 1) > 0.6) { v.set(i, 0, 5, 'white'); v.smooth(i, 5, 1, 1, 0); } }
    const x0 = 7, z0 = 9, W = 7;
    v.sub('Strandkorb', () => {
      v.box(x0, z0, W, 5, 1, 1, 'dbrown');
      v.walls(x0, z0, W, 5, 2, 3, 'white', (i, j) => ((i + j) % 2 ? 'blue' : 'white'));
      v.box(x0 + 1, z0 + 1, W - 2, 3, 2, 3, 'white');
      v.box(x0 + 1, z0, W - 2, 4, 5, 1, 'yellow'); v.box(x0 + 1, z0 + 3, W - 2, 1, 6, 6, 'yellow');
      for (let i = 0; i < W; i++) v.box(x0 + i, z0 + 4, 1, 1, 5, 13, i % 2 ? 'blue' : 'white');
      for (const x of [x0, x0 + W - 1]) for (let j = 0; j < 4; j++) { const hh = j < 2 ? 4 : 13; v.box(x, z0 + j, 1, 1, 5, hh, (j + x) % 2 ? 'blue' : 'white'); }
      for (const x of [x0, x0 + W - 1]) { v.box(x, z0, 1, 2, 9, 1, 'brown'); v.smooth(x, z0, 1, 2, 9); }
      v.box(x0, z0 + 1, W, 4, 18, 1, 'white');
      for (let i = 0; i < W; i++) { v.part('slope', x0 + i, z0 + 1, 19, i % 2 ? 'blue' : 'white', { w: 1, d: 2, r: 0 }); v.box(x0 + i, z0 + 3, 1, 2, 19, 3, i % 2 ? 'blue' : 'white'); }
      v.box(x0, z0 + 3, W, 2, 22, 1, 'blue'); v.smooth(x0, z0 + 3, W, 2, 22);
      for (const x of [x0 + 1, x0 + W - 3]) { v.box(x, z0 - 2, 2, 2, 1, 2, 'white'); v.box(x, z0 - 2, 2, 2, 3, 1, 'blue'); v.smooth(x, z0 - 2, 2, 2, 3); }
    });
    v.sub('Sandburg', () => {
      v.box(1, 10, 4, 4, 1, 3, 'tan'); v.box(2, 11, 2, 2, 4, 3, 'tan');
      for (const [x, z] of [[1, 10], [4, 10], [1, 13], [4, 13]]) { v.part('round', x, z, 4, 'tan', { w: 1, d: 1, h: 3, free: true }); v.part('cone', x, z, 7, 'tan', { w: 1, d: 1, h: 2, free: true }); }
      v.part('round', 2, 11, 7, 'tan', { w: 2, d: 2, h: 3, free: true }); v.part('flag', 2.5, 11.5, 10, 'red', { w: 1, d: 1, h: 6, free: true });
    });
    for (let i = 0; i < 6; i++) for (let j = 9; j < 15; j++) if ((i === 0 || i === 5 || j === 9 || j === 14) && !v.get(i, 1, j)) { v.set(i, 0, j, 'azure'); v.smooth(i, j, 1, 1, 0); }
    v.part('round', 5, 7, 1, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('bar', 6, 7, 1, 'yellow', { h: 4, free: true });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) v.set(15 + i, 1, 8 + j, j % 2 ? 'white' : 'dpink');
    v.smooth(15, 8, 3, 5, 1);
    v.part('dome', 13, 6, 1, 'red', { w: 2, d: 2, h: 2, free: true });
    parasol(v, 18, 6, 1, 4, 'yellow', 'white', 6);
    terrain(v, 0, 15, 20, 3, 1, (i, j) => 1 + Math.round(vn(i / 3, j, 3) * 3) + j, (i, j) => (HS(i, j) > 0.7 ? 'lyellow' : 'tan'), ['tan', 'dtan']);
    for (let i = 0; i < 20; i++) if (HS(i, 7) > 0.45) v.part('plant', i, 17, topY(v, i, 17), i % 2 ? 'sgreen' : 'lime', { w: 1, d: 1, h: 2, free: true });
    figure(v, 2, 7, 1, 'yellow', 'blue', 'yellow'); figure(v, 9, 10, 6, 'red', 'dblue', 'dbrown');
    v.part('rtile', 12, 6, 1, 'pink', { w: 1, d: 1, h: 1, free: true }); v.part('rtile', 3, 6, 1, 'white', { w: 1, d: 1, h: 1, free: true });
    return fin(v);
  } },
  { id: 'hafen', n: 'Kleiner Hafen', o: 'Ostfriesland', f: 'In kleinen Häfen liegen Fischkutter, Segelboote und Fähren dicht beieinander – mit Leuchtfeuer an der Mole.', b() {
    const v = V(); sea2(v, 0, 0, 34, 16, 0, 9, 'blue', 'azure');
    v.box(0, 15, 34, 13, 0, 4, 'dgray');
    for (let i = 0; i < 34; i++) for (let k = 1; k < 4; k++) v.set(i, k, 15, (i + k) % 3 === 0 ? 'dred' : 'brown');
    patch(v, 0, 16, 34, 12, 4, 'lgray', 'dgray', 'white', 3, 1.6); v.smooth(0, 16, 34, 12, 4);
    for (let i = 0; i < 34; i++) v.set(i, 4, 15, 'white');
    v.box(26, 2, 6, 13, 0, 4, 'dgray'); for (let j = 2; j < 15; j++) for (let k = 0; k < 4; k++) { v.set(26, k, j, (j + k) % 3 ? 'dgray' : 'lgray'); v.set(31, k, j, (j + k) % 3 ? 'dgray' : 'lgray'); }
    patch(v, 26, 2, 6, 13, 4, 'lgray', 'dgray', 'lgray', 5, 1.5); v.smooth(26, 2, 6, 13, 4);
    lt2(v, { cx: 29, cz: 4.5, r: 2, hb: 8, taper: 0.4, bands: ['red', 'white'], bh: 1, roof: 'red', gallery: 'black', y0: 5, wins: false, doorC: 'red' });
    for (const z of [9, 12]) { bollard(v, 26, z, 5); bollard(v, 31, z, 5); }
    cottage(v, 1, 21, 7, 6, 5, { wall: 'white', roofC: 'red', axis: 'x', frame: 'dgreen', doorC: 'dgreen', plinth: 'dgray', chimney: true });
    cottage(v, 9, 21, 6, 6, 5, { wall: 'yellow', trim: 'white', roofC: 'dgray', axis: 'z', frame: 'white', doorC: 'blue', plinth: 'dgray' });
    cottage(v, 16, 21, 8, 6, 5, { wall: 'sblue', trim: 'white', roofC: 'dred', axis: 'x', frame: 'white', doorC: 'red', plinth: 'dgray', chimney: true });
    v.walls(26, 21, 5, 5, 5, 8, 'white', (i, j, k) => (j === 0 && i > 0 && i < 4 && k > 2 ? null : 'white'));
    v.box(27, 21, 3, 1, 5, 3, 'tan');
    v.box(26, 21, 5, 5, 13, 1, 'white'); v.box(26, 22, 5, 4, 14, 1, 'red');
    for (let i = 0; i < 5; i++) v.part('slope', 26 + i, 20, 14, i % 2 ? 'white' : 'red', { w: 1, d: 2, r: 0 });
    for (const x of [3, 10, 17, 23]) bollard(v, x, 16, 5);
    for (const [x, z] of [[6, 17], [7, 17], [6, 18]]) v.part('barrel', x, z, 5, 'brown', { w: 1, d: 1, h: 3, free: true });
    v.part('crate', 12, 17, 5, 'tan', { w: 2, d: 2, h: 3, free: true }); v.part('crate', 14, 17, 5, 'orange', { w: 1, d: 1, h: 2, free: true }); v.part('crate', 14, 18, 5, 'blue', { w: 1, d: 1, h: 2, free: true });
    v.box(19, 17, 3, 2, 5, 1, 'dgreen'); v.box(19, 17, 2, 2, 6, 1, 'green');
    lampPost(v, 8, 19, 5); lampPost(v, 24, 19, 5);
    bench(v, 1, 18, 5, 3, 'brown', 'black');
    figure(v, 15, 19, 5, 'yellow', 'yellow', 'yellow', 2, { outfit: 6, hat: 4 }); figure(v, 27, 18, 5, 'white', 'dblue', 'orange');
    const k1 = boat2(v, 3, 2, 1, 12, { w: 5, hull: 'dgreen', stripe: 'white', deck: 'dtan' });
    v.walls(4, 9, 3, 3, k1.deckY, 7, 'white', (i, j, k) => (k > 2 && k < 6 && j === 0 && i === 1 ? 'tclear' : 'white')); v.box(4, 9, 3, 3, k1.deckY + 7, 1, 'red');
    v.box(5, 7, 1, 1, k1.deckY, 24, 'black'); for (let s = 0; s < 4; s++) { v.box(3 - s, 7, 2, 1, k1.deckY + 9 + s * 3, 3, 'black'); v.box(5 + s, 7, 2, 1, k1.deckY + 9 + s * 3, 3, 'black'); }
    const k2 = boat2(v, 12, 3, 1, 10, { w: 4, hull: 'white', stripe: 'blue', deck: 'brown' });
    v.box(13, 9, 2, 1, k2.deckY, 33, 'white'); v.part('sail', 13, 10, k2.deckY + 6, 'white', { w: 2, d: 1, h: 24, r: 1, free: true });
    const k3 = boat2(v, 19, 4, 1, 9, { w: 4, hull: 'red', stripe: 'white', deck: 'dtan' });
    v.box(20, 9, 2, 2, k3.deckY, 4, 'white'); v.box(20, 9, 2, 1, k3.deckY + 1, 2, 'tclear'); v.box(20, 9, 2, 2, k3.deckY + 4, 1, 'blue');
    return fin(v);
  } },
];

/* ================= Serie: New York ================= */
/** NYC-Hydrant: Fuß, Körper, Seitenstutzen, Haube */
function nycHydrant(v, x, z, y) {
  v.part('round', x, z, y, 'red', { w: 2, d: 2, h: 1, free: true });
  v.part('round', x + 0.5, z + 0.5, y + 1, 'red', { w: 1, d: 1, h: 3, free: true });
  v.part('round', x, z, y + 4, 'red', { w: 2, d: 2, h: 1, free: true });
  v.part('round', x + 0.5, z + 0.5, y + 5, 'red', { w: 1, d: 1, h: 1, free: true });
  v.part('dome', x + 0.5, z + 0.5, y + 6, 'red', { w: 1, d: 1, h: 1, free: true });
  return v;
}
function newsBox(v, x, z, y, c) { v.box(x, z, 1, 1, y, 1, 'dgray'); v.box(x, z, 1, 1, y + 1, 5, c); v.set(x, y + 3, z, 'tclear'); v.box(x, z, 1, 1, y + 6, 1, c); v.smooth(x, z, 1, 1, y + 6); return v; }
function trashCan(v, x, z, y) { v.part('round', x, z, y, 'dgreen', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, z, y + 3, 'black', { w: 1, d: 1, h: 1, free: true }); return v; }
const newyork = [
  { id: 'taxi', n: 'Gelbes Taxi', o: 'New York City, USA', f: 'Über 13.000 gelbe Taxis fahren durch New York – die Farbe wurde gewählt, weil man sie von Weitem am besten sieht.', b() {
    const v = V(); road(v, 0, 0, 12, 20); walk(v, 12, 0, 6, 20, 'x0');
    for (let j = 2; j < 18; j += 4) for (const x of [0, 1]) v.set(x, 0, j, 'white');
    // Taxi (Fahrgestell = Achsen, Räder außen)
    const x = 3, z = 3, W = 6, L = 14, y = 1;
    v.sub('Fahrgestell', () => { axle(v, x, z + 2, y, W, 'silver', 'dgray', 1); axle(v, x, z + L - 4, y, W, 'silver', 'dgray', 1); });
    v.box(x, z, W, L, y + 3, 1, 'black');
    v.box(x, z, W, 1, y + 4, 1, 'silver'); v.box(x, z + L - 1, W, 1, y + 4, 1, 'silver');
    for (let j = 1; j < L - 1; j++) for (let i = 0; i < W; i++) {
      const arch = (i === 0 || i === W - 1) && (j >= 1 && j <= 4 || j >= L - 5 && j <= L - 2);
      if (arch) { v.set(x + i, y + 4, z + j, 'black'); v.box(x + i, z + j, 1, 1, y + 5, 2, 'yellow'); continue; }
      v.box(x + i, z + j, 1, 1, y + 4, 3, 'yellow');
    }
    for (let j = 5; j < L - 5; j++) for (const i of [0, W - 1]) v.set(x + i, y + 5, z + j, (j % 2) ? 'black' : 'white');
    v.box(x + 1, z, W - 2, 1, y + 5, 1, 'black'); v.set(x + 1, y + 5, z, 'tyellow'); v.set(x + W - 2, y + 5, z, 'tyellow');
    v.set(x, y + 5, z, 'orange'); v.set(x + W - 1, y + 5, z, 'orange');
    v.box(x, z + L - 1, W, 1, y + 5, 2, 'yellow'); v.set(x, y + 5, z + L - 1, 'tred'); v.set(x + W - 1, y + 5, z + L - 1, 'tred');
    v.box(x, z, W, 4, y + 7, 1, 'yellow'); v.smooth(x, z, W, 4, y + 7);
    v.box(x, z + L - 3, W, 3, y + 7, 1, 'yellow'); v.smooth(x, z + L - 3, W, 3, y + 7);
    for (let i = 0; i < W; i++) v.part('slope', x + i, z + 4, y + 7, 'tclear', { w: 1, d: 2, r: 0 });
    for (let j = 6; j < L - 3; j++) for (const i of [0, W - 1]) v.box(x + i, z + j, 1, 1, y + 7, 3, j === 8 ? 'yellow' : 'tclear');
    v.box(x + 1, z + 6, W - 2, L - 9, y + 7, 2, 'black');
    v.box(x, z + L - 4, W, 1, y + 7, 3, 'tclear');
    v.box(x, z + 6, W, L - 9, y + 10, 1, 'yellow'); v.smooth(x, z + 6, W, L - 9, y + 10);
    v.box(x, z + 5, W, 1, y + 10, 1, 'yellow');
    v.box(x + 2, z + 8, 2, 2, y + 11, 1, 'white'); v.box(x + 2, z + 8, 2, 1, y + 12, 2, 'white'); v.set(x + 2, y + 13, z + 8, 'tyellow'); v.set(x + 3, y + 13, z + 8, 'tyellow');
    // Gehweg: Hydrant, Laterne, Zeitungsbox, Mülleimer, Passanten
    nycHydrant(v, 13, 3, 2); lampPost(v, 16, 1, 2, 'dgreen', 14); newsBox(v, 16, 9, 2, 'blue'); newsBox(v, 16, 10, 2, 'red'); trashCan(v, 16, 14, 2);
    figure(v, 13, 9, 2, 'pink', 'dblue', 'black', 3); figure(v, 13, 13, 2, 'dgray', 'black', 'brown', 1);
    tree2(v, 15, 17, 2, { trunk: 3, r: 1.8 });
    return fin(v);
  } },
  { id: 'hotdog', n: 'Hot-Dog-Wagen', o: 'Central Park, New York', f: 'In New York gibt es über 4.000 Straßenimbisse – Hot Dogs sind der Klassiker seit den 1870er-Jahren.', b() {
    const v = V(); meadow(v, 0, 0, 22, 18, 0, 6);
    // geschwungener Parkweg aus Platten
    for (let i = 0; i < 22; i++) { const c = 7 + 2 * Math.sin(i * 0.3); for (let j = 0; j < 18; j++) if (Math.abs(j - c) < 2.6) v.set(i, 0, j, Math.abs(j - c) > 2 ? 'lgray' : HS(i, j) > 0.85 ? 'dtan' : 'tan'); }
    // Wagen: Achse mit zwei großen Rädern, vorne Stützfuß und Deichsel
    const x = 7, z = 6, W = 7, D = 4;
    v.sub('Fahrgestell', () => {
      axle(v, x, z + 1, 1, W, 'silver', 'black', 1);
      v.box(x + 3, z - 2, 1, 1, 1, 3, 'black');
    });
    v.box(x, z - 2, W, D + 2, 4, 1, 'dgray');
    v.box(x + 3, z - 4, 1, 2, 4, 1, 'dgray');
    v.sub('Wagen', () => {
      // Edelstahlkasten mit blauem Streifen und Schild
      v.walls(x, z - 1, W, D + 1, 5, 6, 'silver', (i, j, k) => (k === 2 ? 'blue' : 'silver'));
      v.box(x + 1, z, W - 2, D - 1, 5, 6, 'silver');
      v.box(x + 1, z - 1, W - 2, 1, 7, 1, 'yellow'); v.set(x + 2, 7, z - 1, 'red'); v.set(x + 4, 7, z - 1, 'red');
      // Arbeitsplatte, Grill, Vitrine, Senf & Ketchup, Würstchen, Serviettenspender
      v.box(x, z - 1, W, D + 1, 11, 1, 'silver');
      v.box(x + 1, z, 2, 2, 12, 1, 'black'); v.smooth(x + 1, z, 2, 2, 12);
      v.box(x + 4, z - 1, 2, 2, 12, 1, 'dgray');
      v.part('round', x + 4, z - 1, 13, 'dred', { w: 1, d: 1, h: 1, free: true }); v.part('round', x + 5, z - 1, 13, 'dred', { w: 1, d: 1, h: 1, free: true }); v.part('round', x + 4, z, 13, 'nougat', { w: 1, d: 1, h: 1, free: true }); v.part('round', x + 5, z, 13, 'nougat', { w: 1, d: 1, h: 1, free: true });
      v.walls(x + 3, z + 1, 4, 3, 12, 5, 'tclear'); v.box(x + 3, z + 1, 4, 3, 17, 1, 'silver');
      v.part('round', x, z - 1, 12, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('round', x, z, 12, 'yellow', { w: 1, d: 1, h: 3, free: true });
      v.box(x + W - 1, z - 1, 1, 1, 12, 2, 'black'); v.set(x + W - 1, 13, z - 1, 'white');
    });
    // Sonnenschirm mit Mast aus Rundsteinen
    v.sub('Schirm', () => parasol(v, x + 4, z + 2, 18, 3, 'yellow', 'blue', 8, 'silver'));
    // Park: Bäume, Bank, Laternen, Leute
    tree2(v, 1, 13, 1, { trunk: 4, r: 3, big: true });
    tree2(v, 17, 13, 1, { trunk: 3, r: 2.6 });
    tree2(v, 19, 1, 1, { trunk: 3, r: 2.2, leaf: ['green', 'dgreen', 'yellow'] });
    bench(v, 9, 14, 1, 4, 'dgreen', 'black'); lampPost(v, 15, 11, 1, 'black', 13); lampPost(v, 3, 3, 1, 'black', 13);
    trashCan(v, 14, 14, 1);
    figure(v, 9, 1, 1, 'white', 'black', 'black', 2, { outfit: 3, hat: 3, acc: 'red' }); figure(v, 12, 2, 1, 'green', 'tan', 'dbrown', 0); figure(v, 10, 14, 4, 'red', 'dblue', 'orange');
    blooms(v, [[0, 1], [1, 2], [5, 16], [6, 17], [20, 16], [21, 17], [0, 17]], null, ['red', 'yellow', 'white', 'pink']);
    tufts(v, [[4, 1], [21, 9], [13, 17], [18, 6]]);
    return fin(v);
  } },
  { id: 'hydrant', n: 'Hydrant & Zeitungsbox', o: 'Brooklyn, New York', f: 'Im Sommer öffnen Kinder in New York manchmal Hydranten, um sich abzukühlen – mit Sprühdeckel ist das sogar erlaubt.', b() {
    const v = V(); road(v, 0, 0, 16, 5, 'x'); walk(v, 0, 5, 16, 9, 'z0');
    v.set(3, 0, 4, 'black'); v.set(4, 0, 4, 'black');
    // Backsteinfassade mit Laden, Markise und Feuertreppe
    v.box(0, 14, 16, 3, 0, 1, 'dgray');
    v.sub('Haus', () => {
      for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 30; k++) v.set(i, 1 + k, 14 + j, (Math.floor(k / 3) + i) % 7 === 0 && k % 3 === 1 ? 'dred' : k < 9 ? 'dgray' : 'brown');
      for (let i = 2; i < 9; i++) for (let k = 1; k < 7; k++) v.set(i, 1 + k, 14, i === 2 || i === 8 || k === 6 ? 'dgreen' : 'tclear');
      v.part('door', 11, 14, 1, 'dgreen', { w: 2, d: 1, h: 7, c2: 'dgreen' });
      for (const f of [0, 1]) for (const i of [2, 6, 11]) v.part('window', i, 14, 12 + f * 9, 'white', { w: 2, d: 1, h: 5, c2: 'tclear' });
      v.box(0, 13, 16, 3, 31, 1, 'dbrown'); v.box(0, 14, 16, 2, 32, 1, 'brown');
    });
    v.box(2, 12, 8, 3, 9, 1, 'dgreen'); for (let i = 2; i < 10; i++) v.part('slope', i, 12, 10, i % 2 ? 'white' : 'dgreen', { w: 1, d: 2, r: 0 });
    for (const yy of [19, 28]) { v.box(10, 12, 5, 3, yy, 1, 'black'); v.part('fence', 10, 12, yy + 1, 'black', { w: 2, d: 1, h: 3 }); v.part('fence', 12, 12, yy + 1, 'black', { w: 2, d: 1, h: 3 }); }
    nycHydrant(v, 2, 7, 2);
    newsBox(v, 6, 11, 2, 'blue'); newsBox(v, 7, 11, 2, 'red'); newsBox(v, 8, 11, 2, 'yellow'); newsBox(v, 9, 11, 2, 'dgreen');
    // Briefkasten (USPS-blau, runde Haube)
    v.box(11, 11, 2, 2, 2, 1, 'dgray'); v.box(11, 11, 2, 2, 3, 7, 'dblue'); v.set(11, 7, 11, 'black'); v.set(12, 7, 11, 'black');
    v.box(11, 11, 2, 2, 10, 1, 'dblue'); v.part('round', 11, 11, 11, 'dblue', { w: 2, d: 2, h: 1, free: true });
    bench(v, 4, 7, 2, 4, 'dgreen', 'black');
    v.walls(13, 6, 3, 3, 2, 1, 'dgray'); v.set(14, 2, 7, 'dbrown');
    tree2(v, 14, 7, 3, { trunk: 4, r: 2.2 });
    for (let k = 0; k < 5; k++) v.part('round', 1, 12, 2 + k * 3, 'dgreen', { w: 1, d: 1, h: 3, free: true });
    v.box(0, 12, 3, 1, 17, 1, 'dgreen'); v.box(1, 11, 1, 3, 18, 1, 'white');
    trashCan(v, 10, 6, 2);
    figure(v, 8, 8, 2, 'orange', 'dblue', 'dbrown', 2); figure(v, 5, 7, 5, 'blue', 'tan', 'black');
    return fin(v);
  } },
  { id: 'brownstone', n: 'Brownstone-Haus', o: 'Brooklyn Heights, New York', f: 'Die typischen Stadthäuser aus braunem Sandstein haben eine hohe Außentreppe – die „Stoop“.', b() {
    const v = V(); road(v, 0, 0, 20, 3, 'x'); walk(v, 0, 3, 20, 5, 'z0'); v.box(0, 8, 20, 10, 0, 1, 'dgray');
    const y = 2;
    for (const [x0, wall, dark, door] of [[0, 'brown', 'dbrown', 'dgreen'], [10, 'dred', 'dbrown', 'black']]) {
      v.sub('Haus ' + (x0 ? 2 : 1), () => {
        v.box(x0, 8, 10, 9, y - 1, 1, 'dgray');
        v.walls(x0, 8, 10, 9, y, 4, 'dtan');
        v.walls(x0, 8, 10, 9, y + 4, 27, wall, (i, j, k) => (k % 9 === 0 ? 'dtan' : wall));
        v.part('window', x0 + 1, 8, y + 1, 'black', { w: 2, d: 1, h: 3, c2: 'tclear' }); v.part('window', x0 + 7, 8, y + 1, 'black', { w: 2, d: 1, h: 3, c2: 'tclear' });
        for (let f = 0; f < 3; f++) for (const i of [1, 4, 7]) {
          if (f === 0 && i === 4) continue;
          v.part('window', x0 + i, 8, y + 6 + f * 9, 'dtan', { w: 2, d: 1, h: 5, c2: 'tclear' });
          v.box(x0 + i, 8, 2, 1, y + 11 + f * 9, 1, 'dtan');
        }
        v.part('door', x0 + 4, 8, y + 5, door, { w: 2, d: 1, h: 7, c2: 'dtan' });
        v.box(x0 + 4, 8, 2, 1, y + 12, 1, 'tyellow');
        v.box(x0, 7, 10, 10, y + 31, 1, dark);
        for (let i = 0; i < 10; i++) v.set(x0 + i, y + 32, 7, i % 2 ? dark : 'dtan');
        v.box(x0, 8, 10, 9, y + 32, 1, dark); v.smooth(x0 + 1, 8, 8, 9, y + 32);
      });
      {
        for (let s = 0; s < 5; s++) v.box(x0 + 4, 3 + s, 2, 1, 2, s + 1, 'dtan');
        v.box(x0 + 4, 7, 2, 1, 2, 3, 'dtan');
        for (let s = 0; s < 5; s++) { v.part('fence', x0 + 3, 3 + s, 2 + s, 'black', { w: 1, d: 1, h: 3 }); v.part('fence', x0 + 6, 3 + s, 2 + s, 'black', { w: 1, d: 1, h: 3 }); }
        for (const xx of [x0, x0 + 8]) v.part('fence', xx, 6, 2, 'black', { w: 2, d: 1, h: 3 });
        v.part('round', x0 + 1, 7, 2, 'dgray', { w: 1, d: 1, h: 3, free: true }); v.part('round', x0 + 2, 7, 2, 'dgray', { w: 1, d: 1, h: 3, free: true });
      }
    }
    lampPost(v, 9, 4, 2, 'black', 14); tree2(v, 1, 3, 2, { trunk: 4, r: 2 }); tree2(v, 18, 3, 2, { trunk: 4, r: 2, leaf: ['green', 'dgreen', 'orange'] });
    figure(v, 12, 4, 2, 'red', 'dblue', 'black'); figure(v, 15, 4, 2, 'yellow', 'dblue', 'orange', 1);
    return fin(v);
  } },
  { id: 'flatiron', n: 'Flatiron Building', o: 'Manhattan, New York', f: 'Das „Bügeleisen“ von 1902 ist an der Spitze nur 2 Meter breit – es war eines der ersten Hochhäuser der Stadt.', b() {
    const v = V(); road(v, 0, 0, 20, 3, 'x'); walk(v, 0, 3, 20, 3, 'z0'); v.box(0, 6, 20, 14, 0, 2, 'lgray');
    const wAt = (j) => Math.max(2, Math.round(2 + j * 1.1));
    const H = 48, Dp = 13;
    for (let k = 0; k < H; k++) {
      const kb = Math.floor(k / 3);
      for (let j = 0; j < Dp; j++) {
        const wd = wAt(j);
        for (let i = 0; i < wd; i++) {
          const edge = i === 0 || i === wd - 1 || j === Dp - 1 || j === 0;
          if (!edge) { if (k === 0) v.set(2 + i, 2 + k, 6 + j, 'lgray'); continue; }
          const col = (j === 0 || j === Dp - 1) ? i : j;
          let c;
          if (kb < 2) c = kb === 1 && col % 2 ? 'tclear' : 'dtan';
          else if (kb === 2 || kb === 12) c = 'white';
          else c = col % 2 ? 'sblue' : 'tan';
          v.set(2 + i, 2 + k, 6 + j, c);
        }
      }
    }
    for (let j = 0; j < Dp; j++) { const wd = wAt(j); v.box(2, 6 + j, wd, 1, 2 + H, 1, 'white'); v.box(2, 6 + j, wd, 1, 3 + H, 1, 'tan'); v.smooth(2, 6 + j, wd, 1, 3 + H); }
    lampPost(v, 17, 4, 2, 'dgreen', 14); lampPost(v, 1, 4, 2, 'dgreen', 14);
    figure(v, 8, 4, 2, 'red', 'dblue', 'black'); figure(v, 12, 3, 2, 'yellow', 'black', 'brown', 1);
    trashCan(v, 15, 4, 2); newsBox(v, 5, 3, 2, 'blue');
    // Platz an der Spitze: Bäume in Pflanzkübeln, Bank, Kiosk, Fahnenmast auf dem Dach
    for (const [tx, tz] of [[14, 8], [18, 12]]) { v.walls(tx - 1, tz - 1, 3, 3, 2, 1, 'dgray'); v.set(tx, 2, tz, 'dbrown'); tree2(v, tx, tz, 3, { trunk: 4, r: 2 }); }
    bench(v, 9, 7, 2, 3, 'dgreen', 'black');
    v.box(16, 16, 3, 3, 2, 8, 'dgreen'); v.box(16, 16, 3, 1, 5, 3, 'tclear'); v.box(15, 15, 5, 5, 10, 1, 'dgreen'); v.box(16, 16, 3, 3, 11, 1, 'yellow');
    v.set(16, 4, 16, 'red'); v.set(18, 4, 16, 'white');
    figure(v, 12, 9, 2, 'blue', 'tan', 'black', 1);
    v.part('flag', 4, 10, 3 + 48 + 1, 'red', { w: 1, d: 1, h: 10, free: true });
    return fin(v);
  } },
  { id: 'liberty', n: 'Freiheitsstatue', o: 'Liberty Island, New York', f: 'Ein Geschenk Frankreichs von 1886. Die grüne Farbe ist Patina – ursprünglich war die Kupferhaut braun-glänzend.', b() {
    const v = V(); sea2(v, 0, 0, 24, 24, 0, 2, 'blue', 'azure');
    meadow(v, 2, 2, 20, 20, 0, 3);
    // sternförmiges Fort Wood
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { const a = Math.atan2(j - 11.5, i - 11.5), d = Math.hypot(i - 11.5, j - 11.5); if (d < Math.min(9.5, 6.5 + 2.6 * Math.abs(Math.cos(a * 5.5)))) for (let y = 1; y < 4; y++) v.set(i, y, j, y === 3 ? 'tan' : 'dtan'); }
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) if (Math.hypot(i - 11.5, j - 11.5) < 5.7) v.set(i, 3, j, 'green');
    const c = 12, Y = 4;
    v.box(c - 4, c - 4, 8, 8, Y, 3, 'lgray');
    v.box(c - 3, c - 3, 6, 6, Y + 3, 18, 'tan');
    for (let k = 0; k < 18; k++) for (const [i, j] of [[0, 0], [5, 0], [0, 5], [5, 5]]) v.set(c - 3 + i, Y + 3 + k, c - 3 + j, 'dtan');
    for (const [x, z, r] of [[c - 1, c - 3, 0], [c - 1, c + 2, 0], [c - 3, c - 1, 1], [c + 2, c - 1, 1]]) v.part('window', x, z, Y + 9, 'dtan', { w: 2, d: 1, h: 6, r, c2: 'dgray' });
    v.box(c - 4, c - 4, 8, 8, Y + 21, 1, 'tan'); v.box(c - 3, c - 3, 6, 6, Y + 22, 3, 'lgray');
    const g = 'teal', yb = Y + 25;
    for (let k = 0; k < 27; k++) { const r = 2.4 - k * 0.032; v.cyl(c, c, r, yb + k, 1, g, 0, (i, kk, j) => (HS(i, j, k) > 0.8 ? 'sgreen' : g)); }
    v.cyl(c, c, 1.6, yb + 27, 2, g);
    v.ell(c, (yb + 31) * 0.4, c, 1.15, 1.2, 1.15, g, (i, yy) => (yy < yb + 29 ? null : g));
    const ht = topY(v, c - 1, c - 1);
    v.part('round', c - 1, c - 1, ht, g, { w: 2, d: 2, h: 1, free: true });
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.45 - Math.PI / 2; v.part('bar', c - 0.5 + Math.cos(a) * 0.8, c - 0.5 + Math.sin(a) * 0.8, ht + 1, g, { h: 2, free: true }); }
    v.box(c + 1, c, 1, 1, yb + 22, 26, g); v.box(c + 1, c, 1, 1, yb + 48, 1, 'gold');
    v.part('round', c + 1, c, yb + 49, 'gold', { w: 1, d: 1, h: 1, free: true }); v.part('cone', c + 1, c, yb + 50, 'torange', { w: 1, d: 1, h: 3, free: true });
    v.box(c - 3, c - 1, 1, 2, yb + 13, 6, 'sgreen'); v.box(c - 2, c, 1, 1, yb + 16, 2, g);
    for (const [x, z] of [[4, 6], [19, 6], [4, 17], [19, 17]]) tree2(v, x, z, topY(v, x, z), { trunk: 3, r: 1.6 });
    v.part('flag', 12, 19, topY(v, 12, 19), 'red', { w: 1, d: 1, h: 12, free: true });
    figure(v, 7, 11, 4, 'red', 'dblue', 'black'); figure(v, 16, 13, 4, 'yellow', 'tan', 'brown');
    const b = boat2(v, 0, 0, 1, 8, { w: 4, hull: 'white', stripe: 'dblue', deck: 'lgray' });
    v.box(1, 4, 2, 3, b.deckY, 3, 'white'); v.box(1, 4, 2, 1, b.deckY + 1, 1, 'tblue'); v.box(1, 4, 2, 3, b.deckY + 3, 1, 'dblue');
    return fin(v);
  } },
  { id: 'empire', n: 'Empire State Building', o: 'Manhattan, New York', f: 'Gebaut in nur 410 Tagen (1931). Mit 443 m inklusive Antenne war es fast 40 Jahre das höchste Gebäude der Welt.', b() {
    const v = V(); road(v, 0, 0, 22, 3, 'x'); walk(v, 0, 3, 22, 3, 'z0'); v.box(0, 6, 22, 18, 0, 2, 'lgray');
    const tiers = [[2, 18, 12], [4, 14, 48], [6, 10, 12], [7, 8, 9], [8, 6, 6]];
    let y = 2;
    tiers.forEach(([o, w, h], ti) => {
      const ox = o, oz = o + 4;
      v.walls(ox, oz, w, w, y, h, 'tan', (i, j, k) => {
        const face = (i === 0 || i === w - 1) ? j : i, kb = Math.floor(k / 3);
        if (face === 0 || face === w - 1 || face % 3 === 0) return 'lgray';
        if (ti === 0 && kb < 1) return 'tclear';
        return kb % 2 ? 'sblue' : 'tan';
      });
      v.box(ox, oz, w, w, y + h, 1, 'lgray');
      y += h + 1;
    });
    v.part('round', 9, 13, y, 'silver', { w: 4, d: 4, h: 3, free: true }); v.part('lantern', 9.5, 13.5, y + 3, 'silver', { w: 3, d: 3, h: 4, free: true });
    v.part('round', 10, 14, y + 7, 'silver', { w: 2, d: 2, h: 3, free: true }); v.part('cone', 10, 14, y + 10, 'silver', { w: 2, d: 2, h: 3, free: true });
    v.part('bar', 10.5, 14.5, y + 13, 'silver', { h: 16, free: true });
    v.hollow();
    v.box(9, 5, 4, 1, 8, 1, 'gold');
    lampPost(v, 1, 4, 2, 'dgreen', 14); lampPost(v, 20, 4, 2, 'dgreen', 14);
    figure(v, 6, 4, 2, 'red', 'dblue', 'black'); figure(v, 15, 4, 2, 'dblue', 'black', 'dbrown');
    return fin(v);
  } },
  { id: 'brooklyn', n: 'Brooklyn Bridge', o: 'East River, New York', f: 'Bei ihrer Eröffnung 1883 war sie die längste Hängebrücke der Welt. Zum Beweis der Stabilität führte man 21 Elefanten darüber.', b() {
    const v = V(); sea2(v, 0, 0, 48, 16, 0, 5, 'blue', 'azure');
    const deckY = 13;
    for (const x0 of [0, 42]) { v.box(x0, 1, 6, 14, 0, deckY, 'lgray'); for (let i = 0; i < 6; i++) for (let k = 0; k < deckY; k++) v.set(x0 + i, k, 1, (i + k) % 3 ? 'lgray' : 'dgray'); }
    // Türme aus Sandstein mit zwei Spitzbögen
    for (const tx of [12, 32]) {
      v.box(tx - 1, 2, 6, 12, 0, 4, 'dgray');
      for (let k = 0; k < 40; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) {
        const yy = 4 + k, side = j === 2 || j === 4 || j === 7 || j === 9;
        const arch = (j >= 2 && j <= 4 || j >= 7 && j <= 9) && yy > deckY + 1 && yy < 30 - (side ? 2 : 0);
        if (arch) continue;
        v.set(tx + i, yy, 2 + j, k % 9 === 8 ? 'dtan' : 'tan');
      }
      v.box(tx - 1, 1, 6, 14, 44, 1, 'dtan'); v.box(tx, 2, 4, 12, 45, 2, 'tan'); v.smooth(tx, 2, 4, 12, 46);
    }
    // Fahrbahn als Brückenträger: Lagen überlappen wie beim echten Bauen (von den Türmen aus)
    const seg = (x0, x1, y, c) => v.box(x0, 4, x1 - x0 + 1, 8, y, 1, c);
    seg(12, 19, deckY - 1, 'dgray'); seg(28, 35, deckY - 1, 'dgray');
    seg(0, 7, deckY, 'black'); seg(8, 15, deckY, 'dgray'); seg(16, 23, deckY, 'black'); seg(24, 31, deckY, 'black'); seg(32, 39, deckY, 'dgray'); seg(40, 47, deckY, 'black');
    v.box(0, 4, 48, 8, deckY + 1, 1, 'dgray');
    for (let i = 0; i < 48; i++) { v.set(i, deckY + 1, 7, 'dtan'); v.set(i, deckY + 1, 8, 'dtan'); if (i % 4 < 2) { v.set(i, deckY + 1, 5, 'white'); v.set(i, deckY + 1, 10, 'white'); } }
    v.smooth(0, 5, 48, 6, deckY + 1);
    // Tragseile (Kettenlinie) und Hänger
    const cab = (x) => {
      if (x <= 12) return deckY + 2 + Math.round((x / 12) ** 2 * 28);
      if (x >= 36) return deckY + 2 + Math.round(((48 - x) / 12) ** 2 * 28);
      const t = (x - 24) / 8; return deckY + 3 + Math.round(t * t * 27);
    };
    for (const z of [4, 11]) {
      for (let x = 0; x < 48; x++) { if ((x >= 12 && x < 16) || (x >= 32 && x < 36)) continue; const h0 = cab(x), nx = x + (x < 24 ? 1 : -1), h1 = cab(nx); const lo = Math.min(h0, h1); v.box(x, z, 1, 1, lo, Math.abs(h0 - h1) + 1, 'lgray'); }
      for (let x = 1; x < 47; x += 2) { if ((x >= 11 && x < 17) || (x >= 31 && x < 37)) continue; const hh = cab(x) - deckY - 3; if (hh > 1) v.part('bar', x, z, deckY + 2, 'lgray', { h: hh, free: true }); }
    }
    figure(v, 20, 7, deckY + 2, 'red', 'dblue', 'brown'); figure(v, 27, 8, deckY + 2, 'yellow', 'black', 'black', 0);
    for (const x of [8, 22, 26, 40]) lampPost(v, x, 6, deckY + 2, 'dgreen', 10);
    boat2(v, 20, 0, 1, 7, { w: 3, hull: 'red', stripe: 'white', deck: 'white' });
    // Skyline von Manhattan am Ufer, Fahnen auf den Türmen, Schlepper und Segelboot
    for (const [bx, bz, bw, bd, bh, c] of [[42, 12, 3, 2, 24, 'sblue'], [45, 11, 3, 3, 33, 'tan'], [42, 1, 2, 3, 15, 'lgray'], [45, 1, 3, 2, 21, 'sblue']]) {
      for (let k = 0; k < bh; k++) for (let i = 0; i < bw; i++) for (let j = 0; j < bd; j++) v.set(bx + i, 13 + k, bz + j, k % 3 === 1 ? 'tclear' : c);
      v.box(bx, bz, bw, bd, 13 + bh, 1, 'dgray');
    }
    for (const tx of [12, 32]) v.part('flag', tx + 1.9, 7.5, 47, 'red', { w: 1, d: 1, h: 6, free: true });
    const t = boat2(v, 37, 0, 1, 7, { w: 3, hull: 'red', stripe: 'black', deck: 'white' }); v.box(38, 4, 1, 2, t.deckY, 4, 'white'); v.box(38, 4, 1, 1, t.deckY + 4, 3, 'black');
    const s = boat2(v, 7, 0, 1, 6, { w: 3, hull: 'white', stripe: 'blue', deck: 'brown' }); v.box(8, 4, 1, 1, s.deckY, 18, 'white'); v.part('sail', 8, 4, s.deckY + 3, 'white', { w: 2, d: 1, h: 14, r: 1, free: true });
    return fin(v);
  } },
];

/* ================= Serie: Bauernhof ================= */
const hof = [
  { id: 'scheune', n: 'Rote Scheune', o: 'Bauernhof Sonnenwiese', f: 'Rote Scheunen sind kein Zufall: Früher mischte man Eisenoxid (Rost) in die Farbe – billig und gut gegen Pilze.', b() {
    const v = V(); meadow(v, 0, 0, 24, 22, 0, 12);
    for (let j = 0; j < 6; j++) for (let i = 8; i < 14; i++) v.set(i, 0, j, HS(i, j) > 0.7 ? 'dtan' : 'tan');
    const x = 6, z = 6, W = 12, D = 13;
    v.box(x, z, W, D, 1, 1, 'dgray');
    // Wände mit weißen Eckbrettern, großes Tor mit weißem X
    v.walls(x, z, W, D, 2, 15, 'red', (i, j, k) => ((i === 0 || i === W - 1) && (j === 0 || j === D - 1) ? 'white' : k === 14 ? 'white' : 'red'));
    for (let k = 0; k < 11; k++) for (let i = 3; i < 9; i++) { const u = i - 3, t = Math.round(k * 5 / 10); v.set(x + i, 2 + k, z, u === 0 || u === 5 || k === 0 || k === 10 || u === t || u === 5 - t ? 'white' : 'dred'); }
    for (const zz of [z + 3, z + 8]) v.part('window', x, zz, 7, 'white', { w: 2, d: 1, h: 4, r: 1, c2: 'tclear' });
    for (const zz of [z + 3, z + 8]) v.part('window', x + W - 1, zz, 7, 'white', { w: 2, d: 1, h: 4, r: 1, c2: 'tclear' });
    v.box(x, z, W, D, 17, 1, 'white');
    v.sub('Dach', () => {
      v.gable(x - 1, z, W + 2, D, 18, 'dgray', 'z', 'red', 'dgray');
      // Heuboden-Luke im Giebel mit Heu
      v.box(x + 5, z, 2, 1, 21, 4, 'white'); v.box(x + 5, z, 2, 1, 22, 2, 'yellow');
    });
    v.part('flag', x + 6 - 0.1, z + 6, 37, 'orange', { w: 1, d: 1, h: 2, free: true });
    // Heuballen, Schubkarre, Zaun, Hühner, Bauer, Katze
    hay(v, 1, 4, 1); hay(v, 1, 6, 1); hay(v, 3, 5, 1); hay(v, 1, 5, 5, 2, 2);
    hay(v, 19, 2, 1, 3, 2);
    v.box(16, 2, 2, 3, 2, 1, 'green'); v.walls(16, 2, 2, 3, 3, 2, 'green'); v.box(16, 2, 2, 3, 2, 1, 'green'); wheel(v, 16.5, 0, 1, 'black', { spoke: true });
    v.box(16, 5, 1, 1, 1, 1, 'dgray'); v.box(17, 5, 1, 1, 1, 1, 'dgray');
    for (let i = 0; i < 24; i += 2) if (i < 8 || i > 13) v.part('fence', i, 0, 1, 'white', { w: 2, d: 1, h: 3 });
    for (let j = 2; j < 22; j += 2) v.part('fence', 23, j, 1, 'white', { w: 2, d: 1, h: 3, r: 1 });
    chicken(v, 20, 8, 1); chicken(v, 21, 11, 1, 'brown'); chicken(v, 19, 13, 1); chicken(v, 3, 12, 1, 'brown');
    figure(v, 12, 2, 1, 'red', 'blue', 'brown', 2, { outfit: 5, acc: 'blue', hat: 1 }); figure(v, 4, 1, 1, 'red', 'tan', 'yellow', 1);
    tree2(v, 1, 17, 1, { trunk: 3, r: 2.4, fruit: 'red' });
    blooms(v, [[4, 9], [19, 19], [21, 19], [4, 20], [6, 20]], 1, ['yellow', 'white', 'red']); tufts(v, [[14, 20], [9, 21], [20, 16], [0, 12]], 1);
    return fin(v);
  } },
  { id: 'traktor', n: 'Traktor Fridolin', o: 'Bauernhof Sonnenwiese', f: 'Traktoren haben hinten riesige Räder für Zugkraft und vorne kleine zum Lenken.', b() {
    const v = V(); patch(v, 0, 0, 16, 26, 0, 'tan', 'dtan', 'brown', 3, 2);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 26; j++) if (i % 4 === 0) v.set(i, 0, j, 'dtan');
    const x = 4, W = 8;
    // große Hinterräder (Steine, gelbe Felgen) an durchgehender Hinterachse
    for (const wx of [x - 2, x + W]) discX(v, wx, 2, 2.5, 13, 2.5, 'black', (r) => (r < 0.35 ? 'yellow' : r < 0.5 ? 'dgray' : 'black'));
    v.box(x, 12, W, 2, 5, 2, 'dgray');
    // Vorderachse mit kleinen Rädern
    v.sub('Vorderachse', () => axle(v, x + 1, 3, 1, W - 2, 'yellow', 'dgray', 2));
    // Rahmen, Motorhaube, Kühlergrill, Scheinwerfer, Auspuff
    v.box(x + 1, 2, W - 2, 12, 4, 1, 'dgray'); v.box(x + 1, 11, W - 2, 3, 5, 2, 'dgray');
    v.box(x + 1, 2, W - 2, 8, 5, 6, 'green'); v.box(x + 2, 1, W - 4, 1, 5, 5, 'black'); v.box(x + 2, 1, W - 4, 1, 6, 1, 'dgray'); v.box(x + 2, 1, W - 4, 1, 8, 1, 'dgray');
    v.box(x + 1, 2, W - 2, 8, 11, 1, 'green'); v.smooth(x + 2, 2, W - 4, 8, 11);
    v.set(x + 1, 9, 2, 'tyellow'); v.set(x + W - 2, 9, 2, 'tyellow'); v.set(x + 1, 11, 2, 'yellow'); v.set(x + W - 2, 11, 2, 'yellow');
    for (let j = 3; j < 9; j += 2) { v.set(x + 1, 7, j, 'black'); v.set(x + W - 2, 7, j, 'black'); }
    v.box(x + W - 2, 6, 1, 1, 12, 9, 'dgray'); v.box(x + W - 2, 6, 1, 1, 21, 1, 'black');
    // Kotflügel über den Hinterrädern, Fahrerkabine mit Glas
    v.box(x - 2, 10, 2, 7, 14, 1, 'green'); v.box(x + W, 10, 2, 7, 14, 1, 'green');
    v.box(x, 10, W, 7, 7, 7, 'green');
    v.walls(x, 10, W, 7, 14, 9, 'green', (i, j, k) => ((i === 0 || i === W - 1) && (j === 0 || j === 6) ? 'green' : k >= 1 && k <= 7 ? 'tclear' : 'green'));
    v.box(x + 3, 15, 2, 1, 14, 6, 'black'); v.box(x + 3, 12, 1, 1, 14, 5, 'dgray');
    v.box(x - 1, 9, W + 2, 9, 23, 1, 'green'); v.box(x, 10, W, 7, 24, 1, 'white'); v.smooth(x, 10, W, 7, 24);
    v.part('round', x + 3, 15, 25, 'orange', { w: 1, d: 1, h: 1, free: true }); v.part('dome', x + 3, 15, 26, 'torange', { w: 1, d: 1, h: 1, free: true });
    v.box(x + 3, 14, 2, 1, 14, 2, 'black'); v.part('round', x + 2.5, 12, 19, 'black', { w: 2, d: 2, h: 1, free: true }); // Sitz und Lenkrad
    figure(v, x + 3, 14, 16, 'blue', 'dblue', 'brown', 2, { outfit: 5, acc: 'blue', hat: 1, seat: true });
    // Anhängerkupplung und Heuwagen
    v.sub('Anhänger', () => {
      axle(v, x + 1, 22, 1, W - 2, 'yellow', 'dgray', 0); v.box(x + 1, 22, W - 2, 2, 4, 1, 'dgray');
      v.box(x, 19, W, 6, 5, 1, 'red'); v.box(x + 3, 17, 2, 2, 5, 1, 'red'); v.box(x + 3, 17, 2, 1, 1, 4, 'dgray');
      v.walls(x, 19, W, 6, 6, 3, 'red', (i, j, k) => (k === 2 ? 'dred' : 'red'));
      hay(v, x + 1, 20, 6, 3, 2); hay(v, x + 4, 20, 6, 3, 2); hay(v, x + 1, 22, 6, 3, 2); hay(v, x + 4, 22, 6, 3, 2); hay(v, x + 2, 21, 10, 3, 2);
    });
    figure(v, 0, 2, 1, 'red', 'dblue', 'yellow'); tufts(v, [[15, 1], [0, 10], [15, 18], [0, 24]], 1, ['lime', 'green']);
    return fin(v);
  } },
  { id: 'muehle', n: 'Windmühle', o: 'Zaanse Schans, Niederlande', f: 'Windmühlen pumpten in Holland jahrhundertelang Wasser aus dem Land – ohne sie gäbe es viele Gebiete nicht.', b() {
    const v = V(); meadow(v, 0, 0, 24, 24, 0, 14);
    // Kanal mit Brücke
    for (let i = 0; i < 24; i++) for (let j = 19; j < 23; j++) { v.set(i, 0, j, HS(i, j) > 0.85 ? 'sky' : 'azure'); v.smooth(i, j, 1, 1, 0); }
    v.box(2, 18, 4, 6, 1, 1, 'brown'); v.walls(2, 18, 4, 6, 2, 2, 'white', (i) => (i === 0 || i === 3 ? 'white' : null));
    // Tulpenfelder in Reihen
    const cols = ['red', 'yellow', 'pink', 'orange'];
    for (let r = 0; r < 4; r++) for (let i = 14; i < 23; i++) v.part('flower', i, 2 + r * 2, 1, cols[r], { w: 1, d: 1, h: 1, free: true });
    for (let r = 0; r < 4; r++) for (let i = 14; i < 23; i++) v.set(i, 0, 3 + r * 2, 'dbrown');
    const cx = 8, cz = 9;
    // gemauerter Sockel mit Tür, Holz-Umgang mit Geländer, achteckiger Körper, Kappe
    v.part('round', cx - 5, cz - 5, 1, 'dred', { w: 10, d: 10, h: 3, free: true }); v.part('round', cx - 5, cz - 5, 4, 'dred', { w: 10, d: 10, h: 3, free: true });
    v.part('round', cx - 5, cz - 5, 7, 'white', { w: 10, d: 10, h: 1, free: true });
    v.part('door', cx - 1, cz - 5.4, 1, 'dgreen', { w: 2, d: 1, h: 6, c2: 'white', free: true });
    v.part('round', cx - 6.5, cz - 6.5, 8, 'brown', { w: 13, d: 13, h: 1, free: true });
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; v.part('bar', cx - 0.5 + Math.cos(a) * 6.1, cz - 0.5 + Math.sin(a) * 6.1, 9, 'white', { h: 3, free: true }); }
    const Ds = [8, 8, 8, 7, 7, 7, 6, 6, 6];
    Ds.forEach((D, i) => v.part('round', cx - D / 2, cz - D / 2, 9 + i * 3, i % 3 === 2 ? 'dgreen' : 'green', { w: D, d: D, h: 3, free: true }));
    for (const lv of [1, 4, 7]) v.part('window', cx - 0.5, cz - Ds[lv] / 2 - 0.4, 9 + lv * 3, 'white', { w: 1, d: 1, h: 3, c2: 'tclear', free: true });
    v.sub('Kappe & Flügel', () => {
      v.part('round', cx - 4, cz - 4, 36, 'white', { w: 8, d: 8, h: 1, free: true });
      v.part('dome', cx - 3, cz - 3, 37, 'dgray', { w: 6, d: 6, h: 6, free: true });
      v.box(cx - 1, cz - 4, 2, 1, 37, 3, 'dbrown');
      v.part('rotor', cx - 10, cz - 5, 0, 'brown', { w: 20, d: 1, h: 38.5, c2: 'white', free: true });
    });
    // Schafe, Bauer mit Holzschuhen, Fahrrad-Bank, Bäume
    v.part('sheep', 2, 3, 1, 'white', { w: 1, d: 2, h: 3, free: true }); v.part('sheep', 4, 2, 1, 'white', { w: 1, d: 2, h: 3, r: 1, free: true }); v.part('sheep', 18, 13, 1, 'white', { w: 1, d: 2, h: 3, free: true });
    figure(v, 12, 1, 1, 'blue', 'dblue', 'yellow'); figure(v, 3, 19, 2, 'red', 'white', 'orange', 1);
    tree2(v, 21, 14, 1, { trunk: 3, r: 2 }); tree2(v, 0, 13, 1, { trunk: 2, r: 1.6 });
    for (let j = 0; j < 18; j += 2) v.part('fence', 13, j, 1, 'white', { w: 2, d: 1, h: 3, r: 1 });
    tufts(v, [[1, 9], [6, 16], [11, 15], [16, 16], [23, 11]]);
    return fin(v);
  } },
  { id: 'huehner', n: 'Hühnerstall', o: 'Bauernhof Sonnenwiese', f: 'Ein Huhn legt fast jeden Tag ein Ei – rund 300 im Jahr.', b() {
    const v = V(); patch(v, 0, 0, 18, 16, 0, 'lime', 'green', 'tan', 15);
    // Stall auf Stelzen mit Rampe, Nestkasten mit Klappe, Dach
    for (const [x, z] of [[3, 6], [10, 6], [3, 11], [10, 11]]) v.box(x, z, 1, 1, 1, 5, 'dbrown');
    v.box(3, 6, 8, 6, 6, 1, 'brown');
    v.walls(3, 6, 8, 6, 7, 9, 'tan', (i, j, k) => ((i === 0 || i === 7) && (j === 0 || j === 5) ? 'brown' : k === 8 ? 'brown' : 'tan'));
    v.part('door', 6, 6, 7, 'brown', { w: 2, d: 1, h: 5, c2: 'dbrown' });
    v.part('window', 9, 6, 10, 'white', { w: 1, d: 1, h: 3, c2: 'tclear' }); v.part('window', 3, 9, 10, 'white', { w: 1, d: 1, h: 3, r: 1, c2: 'tclear' });
    // Nestkasten seitlich
    v.box(11, 8, 2, 3, 6, 1, 'brown'); v.box(11, 8, 2, 3, 7, 4, 'tan'); v.box(11, 8, 2, 3, 11, 1, 'dred'); v.smooth(11, 8, 2, 3, 11);
    v.box(3, 6, 8, 6, 16, 1, 'tan');
    v.sub('Dach', () => v.gable(2, 5, 10, 8, 17, 'dred', 'x', 'tan', 'dred'));
    for (let s = 0; s < 5; s++) v.box(6, 1 + s, 2, 1, 1, 1 + s, 'brown');
    // Auslauf: Zaun, Futtertrog, Wassertränke, Hühner, Eier im Körbchen
    for (let i = 0; i < 18; i += 2) { v.part('fence', i, 0, 1, 'white', { w: 2, d: 1, h: 3 }); v.part('fence', i, 15, 1, 'white', { w: 2, d: 1, h: 3 }); }
    for (let j = 2; j < 15; j += 2) { v.part('fence', 0, j, 1, 'white', { w: 2, d: 1, h: 3, r: 1 }); v.part('fence', 17, j, 1, 'white', { w: 2, d: 1, h: 3, r: 1 }); }
    v.walls(13, 2, 4, 1, 1, 2, 'brown'); v.box(14, 2, 2, 1, 1, 1, 'yellow');
    v.part('round', 14, 12, 1, 'lgray', { w: 2, d: 2, h: 1, free: true }); v.part('round', 14, 12, 2, 'tblue', { w: 2, d: 2, h: 1, free: true });
    chicken(v, 2, 3, 1); chicken(v, 9, 2, 1, 'brown'); chicken(v, 12, 5, 1); chicken(v, 15, 7, 1, 'brown'); chicken(v, 2, 12, 1); chicken(v, 12, 13, 1, 'white');
    chicken(v, 4, 7, 7, 'brown');
    figure(v, 10, 2, 1, 'pink', 'dblue', 'yellow'); v.part('round', 13, 9, 1, 'brown', { w: 1, d: 1, h: 2, free: true }); v.part('round', 13, 9, 3, 'white', { w: 1, d: 1, h: 1, free: true });
    tufts(v, [[1, 7], [16, 10], [8, 14], [5, 14]], 1, ['green', 'lime']); hay(v, 15, 14, 1, 2, 1);
    return fin(v);
  } },
  { id: 'kuh', n: 'Kuh Berta', o: 'Weide am Deich', f: 'Kühe haben vier Mägen-Abteilungen und kauen ihr Futter mehrmals wieder – das nennt man Wiederkäuen.', b() {
    const v = V(); meadow(v, 0, 0, 24, 26, 0, 16);
    const x = 4, z = 7, W = 6, L = 12;
    v.sub('Kuh', () => {
      // Beine (unten schwarze Hufe, Knie leicht abgesetzt)
      for (const [dx, dz] of [[0, 1], [W - 2, 1], [0, L - 3], [W - 2, L - 3]]) { v.box(x + dx, z + dz, 2, 2, 1, 1, 'black'); v.box(x + dx, z + dz, 2, 2, 2, 9, 'white'); }
      // Rumpf mit großen schwarzen Flecken, oben schmaler (Rücken), unten rosa Euter-Bereich
      const spot = (i, k, j) => vn((x + i) / 2.4, (z + j) / 2.4 + k / 7, 21) > 0.6;
      for (let k = 0; k < 9; k++) for (let i = 0; i < W; i++) for (let j = 0; j < L; j++) {
        const round = (k === 8 && (i === 0 || i === W - 1)) || ((j === 0 || j === L - 1) && (k === 8 || (i === 0 || i === W - 1)) && k > 6);
        if (round) continue;
        v.set(x + i, 11 + k, z + j, k > 1 && spot(i, k, j) ? 'black' : 'white');
      }
      for (const [i, j] of [[2, L - 4], [3, L - 4], [2, L - 5], [3, L - 5]]) v.set(x + i, 11, z + j, 'pink');
      // Hals und Kopf: Berta grast – der Kopf ist unten im Gras; rosa Maul, Augen, Ohren, Hörner
      v.box(x + 1, z - 5, 4, 4, 1, 8, 'white'); v.box(x + 1, z - 5, 4, 1, 1, 3, 'pink');
      v.set(x + 2, 2, z - 5, 'black'); v.set(x + 3, 2, z - 5, 'black');
      v.set(x + 1, 6, z - 4, 'black'); v.set(x + 4, 6, z - 4, 'black'); v.box(x + 2, z - 4, 2, 3, 8, 1, 'black');
      v.box(x, z - 3, 6, 1, 8, 1, 'white'); v.set(x, 8, z - 3, 'pink'); v.set(x + 5, 8, z - 3, 'pink');
      v.part('cone', x + 1, z - 4, 9, 'lyellow', { w: 1, d: 1, h: 3, free: true }); v.part('cone', x + 4, z - 4, 9, 'lyellow', { w: 1, d: 1, h: 3, free: true });
      v.box(x + 1, z - 1, 4, 2, 6, 11, 'white'); v.box(x + 1, z - 2, 4, 1, 4, 8, 'white');
      // Schwanz hängt hinten bis fast zum Boden (Quaste unten)
      v.box(x + 2, z + L, 1, 1, 1, 2, 'black'); v.box(x + 2, z + L, 1, 1, 3, 16, 'white');
    });
    // Unterstand mit Heuraufe und Futtertrog
    v.sub('Unterstand', () => {
      for (const [px, pz] of [[12, 13], [17, 13], [23, 13], [12, 19], [23, 19], [12, 25], [17, 25], [23, 25]]) v.box(px, pz, 1, 1, 1, 18, 'brown');
      v.walls(12, 13, 12, 13, 19, 1, 'dbrown'); v.walls(13, 14, 10, 11, 19, 1, 'dbrown');
      v.gable(12, 13, 12, 13, 20, 'dred', 'x', 'dbrown', 'dred');
      v.walls(13, 25, 4, 1, 1, 8, 'brown', (i, j, k) => (k % 3 === 2 ? 'dbrown' : 'brown'));
      v.box(15, 22, 6, 2, 1, 3, 'dbrown'); v.box(16, 22, 4, 2, 4, 1, 'yellow'); v.box(16, 23, 4, 1, 4, 4, 'yellow');
      v.box(14, 16, 6, 2, 1, 1, 'dbrown'); v.walls(14, 16, 6, 2, 2, 2, 'brown'); v.box(15, 16, 4, 1, 2, 1, 'lime');
    });
    // Kälbchen, Milchkannen, Bäuerin, Zaun, Blumen, Baum
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 4], [1, 4]]) v.box(17 + dx, 4 + dz, 1, 1, 1, 5, 'white');
    v.box(17, 4, 2, 5, 6, 4, 'brown'); v.box(17, 2, 2, 3, 9, 4, 'brown'); v.box(17, 2, 2, 1, 10, 2, 'pink'); v.set(17, 12, 3, 'white'); v.set(18, 12, 3, 'white');
    v.box(17, 9, 1, 1, 2, 6, 'brown');
    for (const [xx, zz] of [[1, 2], [2, 2], [1, 3]]) { v.part('round', xx, zz, 1, 'silver', { w: 1, d: 1, h: 3, free: true }); v.part('round', xx, zz, 4, 'silver', { w: 1, d: 1, h: 1, free: true }); }
    figure(v, 9, 2, 1, 'red', 'dblue', 'yellow', 1);
    for (let i = 0; i < 24; i += 2) v.part('fence', i, 0, 1, 'brown', { w: 2, d: 1, h: 3 });
    for (let j = 2; j < 26; j += 2) v.part('fence', 0, j, 1, 'brown', { w: 2, d: 1, h: 3, r: 1 });
    blooms(v, [[2, 9], [3, 17], [5, 23], [11, 22], [22, 9], [10, 4], [2, 21], [7, 1]], 1, ['yellow', 'white', 'yellow', 'pink']);
    tufts(v, [[2, 6], [10, 24], [12, 2], [21, 2], [1, 13], [7, 20]], 1);
    tree2(v, 2, 23, 1, { trunk: 3, r: 2 });
    return fin(v);
  } },
  { id: 'silo', n: 'Silo & Futterwagen', o: 'Bauernhof Sonnenwiese', f: 'In Silos wird Futter wie Mais luftdicht gelagert – so hält es den ganzen Winter.', b() {
    const v = V(); patch(v, 0, 0, 24, 22, 0, 'tan', 'dtan', 'lgray', 17, 2.4);
    for (let i = 0; i < 24; i++) for (let j = 18; j < 22; j++) v.set(i, 0, j, vn(i / 3, j / 3, 4) > 0.5 ? 'green' : 'lime');
    // Betonplatte, großes Stahlsilo mit Rippen und Ringen, Kegeldach mit Lüfter
    v.box(1, 3, 11, 11, 1, 1, 'lgray');
    const cx = 6.5, cz = 8.5;
    for (let k = 0; k < 42; k++) v.cyl(cx, cz, 4.2, 2 + k, 1, 'silver', 1.5, (i, kk, j, c, a) => {
      const rib = Math.abs(((a + Math.PI) / (Math.PI / 5)) % 1 - 0.5) < 0.13;
      return k % 7 === 6 ? 'dgray' : rib ? 'lgray' : 'silver';
    });
    v.cyl(cx, cz, 4.2, 44, 1, 'dgray');
    v.sub('Silodach', () => {
      v.part('round', cx - 4, cz - 4, 45, 'silver', { w: 8, d: 8, h: 1, free: true });
      v.part('cone', cx - 4, cz - 4, 46, 'silver', { w: 8, d: 8, h: 3, free: true }); v.part('cone', cx - 3, cz - 3, 49, 'lgray', { w: 6, d: 6, h: 3, free: true });
      v.part('cone', cx - 2, cz - 2, 52, 'silver', { w: 4, d: 4, h: 3, free: true }); v.part('round', cx - 1, cz - 1, 55, 'dgray', { w: 2, d: 2, h: 3, free: true }); v.part('dome', cx - 1, cz - 1, 58, 'lgray', { w: 2, d: 2, h: 1, free: true });
    });
    v.part('ladder', cx - 0.4, cz - 4.6, 2, 'dgray', { h: 42, free: true });
    // kleines blaues Futtersilo
    v.box(13, 2, 5, 5, 1, 1, 'lgray');
    for (let k = 0; k < 27; k++) v.cyl(15.5, 4.5, 2.6, 2 + k, 1, 'dblue', 1.3, (i, kk, j) => (k % 9 === 8 ? 'white' : 'dblue'));
    v.part('round', 13, 2, 29, 'white', { w: 5, d: 5, h: 1, free: true }); v.part('cone', 13.5, 2.5, 30, 'dblue', { w: 4, d: 4, h: 3, free: true });
    v.part('cone', 14.5, 3.5, 33, 'white', { w: 2, d: 2, h: 2, free: true });
    // Fülleitung vom kleinen Silo zum Wagen
    v.box(15, 7, 1, 1, 1, 6, 'dgray');
    // Hofgebäude (Maschinenhalle) mit offenem Tor und Satteldach
    v.box(12, 10, 10, 8, 1, 1, 'dgray');
    v.walls(12, 10, 10, 8, 2, 12, 'red', (i, j, k) => (j === 0 && i >= 3 && i <= 7 && k < 10 ? null : (i === 0 || i === 9) && (j === 0 || j === 7) ? 'white' : k === 11 ? 'white' : 'red'));
    v.part('window', 12, 12, 6, 'white', { w: 2, d: 1, h: 4, r: 1, c2: 'tclear' }); v.part('window', 12, 15, 6, 'white', { w: 2, d: 1, h: 4, r: 1, c2: 'tclear' });
    v.box(12, 10, 10, 8, 14, 1, 'white');
    v.sub('Hallendach', () => v.gable(12, 10, 10, 8, 15, 'dgray', 'x', 'red', 'dgray'));
    hay(v, 18, 15, 2, 3, 2); hay(v, 14, 15, 2, 3, 2); hay(v, 15, 15, 6, 2, 2);
    // Futterwagen mit Mais
    v.sub('Futterwagen', () => {
      axle(v, 3, 17, 1, 7, 'yellow', 'dgray', 1); v.box(3, 17, 7, 2, 4, 1, 'dgray');
      v.box(3, 15, 7, 6, 5, 1, 'green'); v.box(6, 14, 1, 1, 5, 1, 'green');
      v.walls(3, 15, 7, 6, 6, 4, 'green', (i, j, k) => (k === 3 ? 'yellow' : 'green'));
      v.box(4, 16, 5, 4, 6, 4, 'yellow'); v.box(5, 17, 3, 2, 10, 1, 'lyellow');
    });
    v.box(6, 13, 1, 1, 1, 4, 'dgray');
    for (const [x, z] of [[21, 3], [22, 3], [21, 4]]) v.part('barrel', x, z, 1, 'blue', { w: 1, d: 1, h: 3, free: true });
    chicken(v, 11, 1, 1); chicken(v, 20, 8, 1, 'brown'); chicken(v, 1, 20, 1);
    figure(v, 10, 18, 1, 'green', 'dblue', 'brown', 1); figure(v, 19, 1, 1, 'blue', 'dblue', 'none');
    tufts(v, [[0, 1], [23, 1], [23, 20], [12, 20], [0, 9]], 1, ['green', 'lime']);
    return fin(v);
  } },
  { id: 'bauernhaus', n: 'Reetdachhaus', o: 'Schleswig-Holstein', f: 'Reetdächer aus Schilfrohr halten 40 Jahre und länger – im Sommer kühl, im Winter warm.', b() {
    const v = V(); meadow(v, 0, 0, 26, 20, 0, 18);
    const x = 3, z = 6, W = 17, D = 9;
    v.box(x, z, W, D, 1, 1, 'dgray');
    // Klinkerwände mit weißen Sprossenfenstern, grüne Klöntür
    v.walls(x, z, W, D, 2, 10, 'red', (i, j, k) => ((i + k) % 5 === 0 && k % 3 === 1 ? 'dred' : 'red'));
    for (const i of [1, 4, 10, 13]) v.part('window', x + i, z, 4, 'white', { w: 2, d: 1, h: 5, c2: 'tclear' });
    for (const i of [1, 4, 7, 10, 13]) v.part('window', x + i, z + D - 1, 4, 'white', { w: 2, d: 1, h: 5, c2: 'tclear' });
    for (const j of [2, 5]) { v.part('window', x, z + j, 4, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' }); v.part('window', x + W - 1, z + j, 4, 'white', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' }); }
    v.part('door', x + 7, z, 2, 'dgreen', { w: 2, d: 1, h: 8, c2: 'white' });
    v.box(x, z, W, D, 12, 1, 'white');
    // dickes Reetdach mit Walm und Gaube, First aus Heidekraut
    v.sub('Reetdach', () => {
      let y = 13, x0 = x - 1, z0 = z - 1, w = W + 2, d = D + 2;
      for (let lv = 0; lv < 5; lv++) {
        for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { if (i > 1 && j > 1 && i < w - 2 && j < d - 2) continue; const outer = i === 0 || j === 0 || i === w - 1 || j === d - 1; v.box(x0 + i, z0 + j, 1, 1, y, 3, !outer && HS(i, j + lv, 4) > 0.6 ? 'dtan' : 'tan'); }
        x0 += lv % 2 ? 1 : 1; z0 += 1; w -= 2; d -= 2; y += 3;
      }
      v.box(x0 - 1, z0 - 1, w + 2, d + 2, y, 1, 'dgreen'); v.box(x0, z0, w, Math.max(1, d), y + 1, 2, 'dgreen');
      // Gaube mit Fenster über der Tür
      v.box(x + 6, z - 1, 5, 2, 16, 6, 'tan'); v.part('window', x + 7, z - 1, 16, 'white', { w: 2, d: 1, h: 4, c2: 'tclear' }); v.box(x + 6, z - 1, 5, 3, 22, 1, 'dtan');
    });
    chim(v, x + 13, z + 4, 28, 4, 'dred');
    // Bauerngarten: Friesenwall, Apfelbaum, Bank, Fahrrad, Blumen, Weg
    for (let i = 0; i < 26; i++) { if (i >= 10 && i <= 12) continue; v.box(i, 1, 1, 2, 1, 2, STONE(i, 0, 1, 3)); }
    for (let j = 1; j < 6; j++) for (const xx of [10, 11, 12]) v.set(xx, 0, j, 'tan');
    tree2(v, 23, 9, 1, { trunk: 4, r: 2.3, fruit: 'red' }); tree2(v, 1, 17, 1, { trunk: 3, r: 2 });
    bench(v, 15, 3, 1, 3, 'white', 'white'); figure(v, 15, 3, 4, 'blue', 'dblue', 'white', 2, { outfit: 3, acc: 'white', bottom: 1 });
    blooms(v, [[4, 4], [5, 4], [6, 4], [14, 4], [19, 4], [20, 4], [4, 5], [21, 5]], 1, ['red', 'pink', 'yellow', 'white', 'purple']);
    v.part('sheep', 24, 17, 1, 'white', { w: 1, d: 2, h: 3, free: true });
    tufts(v, [[0, 8], [25, 3], [24, 13], [8, 18]], 1);
    return fin(v);
  } },
  { id: 'schwein', n: 'Schweinchen Rosa', o: 'Bauernhof Sonnenwiese', f: 'Schweine sind sehr schlau – klüger als Hunde. Sie suhlen sich im Schlamm, weil sie nicht schwitzen können.', b() {
    const v = V(); patch(v, 0, 0, 28, 20, 0, 'green', 'dgreen', 'lime', 19);
    // Schlammsuhle vorne links: dunkelbraun und glatt, Rand heller, eine Wasserpfütze
    const mud = (i, j) => j > 0 && j < 11 && i < 12 && Math.hypot((i - 6) / 1.3, j - 6) < 4.2 + vn(i / 2, j / 2, 4) * 0.8;
    for (let i = 0; i < 12; i++) for (let j = 1; j < 13; j++) if (mud(i, j)) v.set(i, 0, j, 'dbrown');
    for (let i = 0; i < 13; i++) for (let j = 1; j < 12; j++) if (!mud(i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => mud(i + a, j + b))) v.set(i, 0, j, 'brown');
    for (const [i, j] of [[8, 4], [9, 4], [8, 5]]) v.set(i, 0, j, 'tblue');
    // Futterplatz: Sand
    for (let i = 12; i < 27; i++) for (let j = 1; j < 5; j++) if (HS(i, j, 3) > 0.25) v.set(i, 0, j, 'tan');
    /** Schwein (Kopf nach vorne = kleines z; rot=1: Kopf nach -x). s: 'sau' oder 'ferkel'; legs=false: liegt (suhlt sich/schläft) */
    const pig = (x, z, y, s, o = {}) => {
      const big = s === 'sau', W = big ? 9 : 5, L = big ? 11 : 7, H = big ? 8 : 5, leg = o.legs === false ? 0 : big ? 3 : 2;
      const ins = big ? [1, 0, 0, 0, 0, 0, 1, 2] : [0, 0, 0, 0, 1];
      const rot = o.rot || 0, body = o.c || 'pink', nose = 'dpink';
      const mine = [];
      const S = (lx, ly, lz, c) => { const [wx, wz] = rot ? [x + lz, z + lx] : [x + lx, z + lz]; mine.push([wx, y + ly, wz]); return v.set(wx, y + ly, wz, c); };
      const P = (t, lx, ly, lz, c, oo) => (rot ? v.part(t, x + lz, z + lx, y + ly, c, { ...oo, r: 3 }) : v.part(t, x + lx, z + lz, y + ly, c, oo));
      const hd = big ? 4 : 2, bz = hd - 1; // Kopf z 0..hd-1, Rumpf ab bz
      // Beine mit dunklen Klauen
      if (leg) { const lx = big ? [1, W - 3] : [0, W - 1], lz = [bz + 1, bz + L - 3], lw = big ? 2 : 1;
        for (const a of lx) for (const c of lz) for (let i = 0; i < lw; i++) for (let j = 0; j < lw; j++) { S(a + i, 0, c + j, 'black'); for (let k = 1; k < leg; k++) S(a + i, k, c + j, o.muddy && a === lx[0] && c === lz[0] ? 'dbrown' : body); } 
        // Ferkel: versteckte Bauchstütze in der Mitte (von außen kaum zu sehen), damit die Bauchplatten sicher aufliegen
        if (!big) for (let k = 0; k < leg; k++) S(2, k, bz + Math.floor(L / 2), body); }
      // praller Rumpf: abgestufte, gerundete Lagen (Superellipse) statt Kasten
      for (let k = 0; k < H; k++) { const a = W / 2 - ins[k], b = L / 2 - ins[k];
        for (let i = 0; i < W; i++) for (let j = 0; j < L; j++) { const dx = Math.abs(i + 0.5 - W / 2) / a, dz = Math.abs(j + 0.5 - L / 2) / b; // unterste Lage genau über den Beinen (so trägt sie jedes Bein)
          const inside = leg && k === 0 ? j >= 1 && j <= L - (big ? 2 : 3) && i >= (big ? 1 : 0) && i <= (big ? W - 2 : W - 1) : dx ** 2.6 + dz ** 2.6 <= 1;
          if (inside) S(i, leg + k, bz + j, o.spots && HS(i + x, j + z, k) > 0.86 && k > 1 ? 'dbrown' : body); } }
      // Kopf (etwas tiefer als der Rücken), Rüssel mit zwei Nasenlöchern, Augen, Ohren
      const hx = big ? 1 : 0, hw = big ? 7 : 5, hh = big ? 8 : 5, hy = leg + (big || leg ? 1 : 0);
      for (let i = 0; i < hw; i++) for (let j = 0; j < hd; j++) for (let k = 0; k < hh; k++) { if (k === hh - 1 && (i === 0 || i === hw - 1) && j === hd - 1) continue; S(hx + i, hy + k, j, body); }
      // Rüssel steht vor dem Kopf: Sau 5 breit (Nasenlöcher mit Abstand), Ferkel 3 breit
      const sw = big ? 5 : 3, sx = hx + 1, sy = hy + (big ? 1 : 0), nl = big ? [1, 3] : [0, 2];
      for (let i = 0; i < sw; i++) { S(sx + i, sy, -1, body); S(sx + i, sy + 1, -1, nl.includes(i) ? 'black' : nose); S(sx + i, sy + 2, -1, nose); if (big) S(sx + i, sy + 3, -1, nose); }
      // Augen: weiß + schwarz (Pupille innen)
      const ey = big ? hy + 6 : hy + 3; S(hx + 1, ey, 0, 'black'); S(hx + hw - 2, ey, 0, 'black'); S(hx, ey, 0, 'white'); S(hx + hw - 1, ey, 0, 'white');
      P('slope', hx, hy + hh, 0, o.ear || body, { w: 1, d: 2, h: 3 }); P('slope', hx + hw - 1, hy + hh, 0, o.ear || body, { w: 1, d: 2, h: 3 });
      // Ringelschwänzchen
      const ty = leg + H - 3, tx = Math.floor(W / 2);
      S(tx, ty, bz + L, body); P('round', tx, ty + 1, bz + L, nose, { w: 1, d: 1, h: 1, free: true });
      // glatter, runder Rücken: freiliegende Oberseiten als Fliesen (Ohren-/Schwanz-Auflagen macht fin() wieder zu Platten)
      const tail = rot ? [x + bz + L, z + tx] : [x + tx, z + bz + L];
      for (const [wx, wy, wz] of mine) if (wy > y + leg && !v.get(wx, wy + 1, wz) && !(wx === tail[0] && wz === tail[1]) && v.get(wx, wy, wz) !== 'black') v.smooth(wx, wz, 1, 1, wy);
    };
    // Muttersau Rosa am Trog
    v.sub('Sau Rosa', () => pig(12, 4, 1, 'sau', { muddy: true }));
    // Futtertrog aus Holz mit Futter (vor der Sau)
    v.box(12, 1, 15, 3, 1, 1, 'dbrown'); v.walls(12, 1, 15, 3, 2, 2, 'brown'); v.box(13, 2, 13, 1, 2, 1, 'orange'); v.box(13, 2, 13, 1, 3, 1, 'yellow'); v.smooth(13, 2, 13, 1, 3);
    v.smooth(12, 1, 15, 1, 3); v.smooth(12, 3, 15, 1, 3); v.smooth(12, 2, 1, 1, 3); v.smooth(26, 2, 1, 1, 3);
    // Ferkel, das am Trog mitfrisst (kleiner)
    v.sub('Ferkel Paul', () => pig(22, 6, 1, 'ferkel', {}));
    // Ferkel suhlt sich im Schlamm (liegt, Rücken voller Schlammspritzer)
    v.sub('Ferkel Lotte', () => pig(4, 4, 1, 'ferkel', { legs: false, spots: true }));
    for (const [i, j] of [[2, 3], [10, 6], [2, 8], [10, 9]]) { v.set(i, 1, j, 'dbrown'); }
    // Holzstall mit Stroh hinten links (vorne offen)
    const sx0 = 0, sz0 = 12;
    v.box(sx0, sz0, 12, 8, 0, 1, 'dbrown');
    for (let i = 1; i < 11; i++) for (let j = 1; j < 7; j++) v.set(sx0 + i, 1, sz0 + j, HS(i, j, 7) > 0.5 ? 'yellow' : 'lyellow');
    v.walls(sx0, sz0, 12, 8, 1, 12, 'brown', (i, j, k) => (j === 0 && i > 0 && i < 11 ? null : k % 3 === 2 ? 'dbrown' : (i + j) % 5 === 0 ? 'dbrown' : 'brown'));
    v.box(sx0, sz0, 1, 1, 1, 12, 'dbrown'); v.box(sx0 + 11, sz0, 1, 1, 1, 12, 'dbrown');
    v.box(sx0, sz0, 12, 1, 13, 1, 'dbrown');
    v.box(sx0, sz0 + 7, 12, 1, 13, 3, 'brown'); v.walls(sx0, sz0 + 1, 12, 6, 13, 3, 'brown');
    v.gable(sx0, sz0, 12, 8, 16, 'dred', 'x', 'brown', 'red');
    hay(v, sx0 + 1, sz0 + 6, 2, 3, 1); hay(v, sx0 + 8, sz0 + 6, 2, 3, 1); hay(v, sx0 + 8, sz0 + 6, 5, 2, 1);
    v.sub('Ferkel Max', () => pig(sx0 + 2, sz0 + 1, 2, 'ferkel', { legs: false, rot: 1 }));
    v.part('roomlamp', sx0 + 5, sz0 + 6, 2, 'yellow', { w: 1, d: 1, h: 3, free: true });
    // Schild über dem Eingang
    v.box(sx0 + 4, sz0, 4, 1, 14, 2, 'white'); v.set(sx0 + 5, 15, sz0, 'pink'); v.set(sx0 + 6, 15, sz0, 'pink');
    // Bauer mit Eimer, Futtersäcke, Mistgabel, Wassertrog
    figure(v, 23, 16, 1, 'dgreen', 'dblue', 'dbrown');
    v.part('round', 25, 16, 1, 'silver', { w: 1, d: 1, h: 3, free: true }); v.part('round', 25, 16, 4, 'orange', { w: 1, d: 1, h: 1, free: true });
    for (const [sx, sz] of [[26, 17], [26, 18], [25, 18]]) { v.box(sx, sz, 1, 1, 1, 4, 'tan'); v.box(sx, sz, 1, 1, 5, 1, 'white'); }
    v.part('bar', 26, 14, 1, 'brown', { w: 1, d: 1, h: 9, free: true });
    v.part('barrel', 20, 17, 1, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.box(21, 15, 2, 2, 1, 2, 'lgray'); v.walls(21, 15, 2, 2, 3, 1, 'lgray'); v.set(21, 3, 15, 'tblue'); v.set(22, 3, 16, 'tblue');
    // Zaun rundum mit Tor vorne
    fence(v, 0, 0, 10, 1, 'brown'); fence(v, 14, 0, 14, 1, 'brown');
    v.box(10, 0, 1, 1, 1, 6, 'dbrown'); v.box(13, 0, 1, 1, 1, 6, 'dbrown'); v.part('fence', 11, 0, 1, 'white', { w: 2, d: 1, h: 3 });
    fence(v, 27, 1, 18, 1, 'brown', 'z'); fence(v, 0, 1, 10, 1, 'brown', 'z'); fence(v, 12, 19, 16, 1, 'brown');
    // Wiese: Gräser, Blumen, Huhn-Besuch? nein – Schmetterling-Blumen und Steine
    tufts(v, [[24, 13], [26, 10], [12, 13], [20, 14], [11, 11], [12, 6]], 1, ['green', 'lime', 'dgreen']);
    blooms(v, [[26, 2], [26, 3], [24, 12], [12, 9], [12, 16]], 1, ['yellow', 'white', 'red', 'purple']);
    pebbles(v, [[26, 15], [11, 1]], 1);
    // glatte Flächen: Schlamm und Sand sind Fliesen (fin() macht sie zu Platten, wo etwas daraufsteht)
    for (let i = 0; i < 28; i++) for (let j = 0; j < 20; j++) { const c = v.get(i, 0, j); if ((c === 'dbrown' || c === 'tblue' || c === 'tan') && !v.get(i, 1, j)) v.smooth(i, j, 1, 1, 0); if (v.get(i, 1, j) === 'dbrown' && j < 12 && !v.get(i, 2, j)) v.smooth(i, j, 1, 1, 1); }
    return fin(v);
  } },
];

/* ================= Serie: Ritterburg ================= */
/** Runder Steinturm (Ring), Schießscharten, Kragsteine, Zinnenkranz */
function roundTower(v, cx, cz, r, y, h, o = {}) {
  for (let k = 0; k < h; k++) v.cyl(cx, cz, r, y + k, 1, 'lgray', o.solid ? 0 : 1.6, (i, kk, j, c, a) => {
    if (k % 9 >= 4 && k % 9 <= 6 && k > 6 && Math.abs(Math.sin(a * 2)) < 0.12 && Math.hypot(i + 0.5 - cx, j + 0.5 - cz) > r - 1) return 'black';
    return STONE(i, y + k, j, 2);
  });
  const yt = y + h;
  v.cyl(cx, cz, r, yt, 1, 'dgray', 1.6);
  v.cyl(cx, cz, r, yt + 1, 3, 'lgray', 1, (i, k, j, c, a) => (Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? STONE(i, yt + 1, j, 4) : null));
  return yt + 1;
}
/** Kegeldach aus Rundsteinen/Kegeln auf Ring-Plattform */
function coneRoof(v, cx, cz, D, y, c = 'blue', c2 = 'dblue', flag = null) {
  v.part('round', cx - D / 2, cz - D / 2, y, c2, { w: D, d: D, h: 1, free: true });
  let yy = y + 1, d = D;
  while (d >= 2) { const nd = d; v.part('cone', cx - nd / 2, cz - nd / 2, yy, (D - d) % 4 ? c2 : c, { w: nd, d: nd, h: 3, free: true }); yy += 3; d -= 2; if (d < 2) break; }
  if (flag) v.part('flag', cx - 0.1, cz - 0.5, yy, flag, { w: 1, d: 1, h: 7, free: true });
  return yy;
}
const burg = [
  { id: 'burgturm', n: 'Burgturm', o: 'Burg Löwenstein', f: 'Der höchste Turm einer Burg heißt Bergfried – er war die letzte Zuflucht bei einer Belagerung.', b() {
    const v = V(); meadow(v, 0, 0, 18, 18, 0, 2);
    // felsiger Hügel
    terrain(v, 0, 0, 18, 18, 1, (i, j) => { const d = Math.hypot(i - 9, j - 10); return d < 6 ? 4 : Math.max(0, Math.round(4 - (d - 6) * 1.4 + vn(i / 2, j / 2, 3) * 1.5 - 0.7)); },
      (i, j, k, h) => (h === 4 && Math.hypot(i - 9, j - 10) < 6 ? null : vn(i / 3, j / 3, 4) > 0.55 ? 'green' : 'lime'), ['lgray', 'dgray'], 6);
    const cx = 9, cz = 10;
    {
      const yt = roundTower(v, cx, cz, 4.2, 5, 45, { solid: false });
      // Holzboden oben, Fahnenmast mit großer Fahne
      v.cyl(cx, cz, 3.2, yt - 1, 1, 'brown');
      v.part('round', cx - 1, cz - 1, yt, 'dgray', { w: 2, d: 2, h: 1, free: true });
      v.part('bar', cx - 0.5, cz - 0.5, yt + 1, 'brown', { h: 14, free: true });
      v.part('flag', cx - 0.5, cz - 0.5, yt + 1, 'red', { w: 1, d: 1, h: 14, free: true });
    }
    // Tür mit Holztreppe
    v.part('door', cx - 1, cz - 5, 9, 'brown', { w: 2, d: 1, h: 7, c2: 'dgray' });
    for (let s = 0; s < 4; s++) { const top = 9 - s; v.box(cx - 1, cz - 6 - s, 2, 1, 1, top - 2, 'dgray'); v.box(cx - 1, cz - 6 - s, 2, 1, top - 1, 1, 'dbrown'); }
    // Fackeln, Wachen, Bäume, Weg
    torchStand(v, cx + 2, cz - 8, topY(v, cx + 2, cz - 8), 3);
    figure(v, cx - 4, cz - 7, topY(v, cx - 4, cz - 7), 'dgray', 'dgray', 'black'); figure(v, 2, 3, topY(v, 2, 3), 'red', 'dgray', 'dbrown');
    tree2(v, 1, 14, topY(v, 1, 14), { trunk: 3, r: 2.2 }); tree2(v, 15, 3, topY(v, 15, 3), { trunk: 2, r: 1.8 });
    for (let j = 0; j < 4; j++) for (const x of [8, 9]) { const t = topY(v, x, j); v.set(x, t - 1, j, (x + j) % 2 ? 'tan' : 'dtan'); }
    blooms(v, [[3, 9], [14, 14], [4, 16], [16, 9]], null, ['red', 'yellow', 'white', 'purple']);
    return fin(v);
  } },
  { id: 'torhaus', n: 'Torhaus mit Fallgitter', o: 'Burg Löwenstein', f: 'Das Fallgitter aus Eisen konnte blitzschnell heruntergelassen werden – so war das Tor in Sekunden versperrt.', b() {
    const v = V(); meadow(v, 0, 0, 22, 16, 0, 4);
    sea2(v, 0, 0, 22, 4, 0, 3, 'blue', 'azure');
    for (let i = 0; i < 22; i++) { v.set(i, 0, 4, 'dgray'); }
    // Brücke über den Graben
    v.box(8, 0, 6, 5, 1, 1, 'dbrown'); for (let j = 0; j < 5; j++) v.box(8, j, 6, 1, 2, 1, j % 2 ? 'brown' : 'dbrown');
    // Torbau: Mauer mit Spitzbogen-Durchgang
    for (let k = 0; k < 27; k++) for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) {
      const inArch = i >= 3 && i <= 8 && k < 13 - (i === 3 || i === 8 ? 3 : i === 4 || i === 7 ? 1 : 0);
      if (inArch) continue;
      v.set(5 + i, 1 + k, 5 + j, STONE(5 + i, k, 5 + j, 1));
    }
    merlons(v, 5, 5, 12, 6, 28);
    // Fallgitter (halb hochgezogen) und Wappen
    for (let i = 9; i < 13; i++) v.part('lattice', i, 5, 1, 'dgray', { w: 1, d: 1, h: 11, free: true });
    v.box(10, 5, 2, 1, 18, 4, 'blue'); v.set(10, 19, 5, 'gold'); v.set(11, 20, 5, 'gold'); v.set(10, 21, 5, 'gold');
    // Flankentürme
    for (const cx of [3.5, 18.5]) { const yt = roundTower(v, cx, 8, 3.2, 1, 33, {}); v.sub('Turmdach', () => coneRoof(v, cx, 8, 8, yt + 3, 'red', 'dred', 'yellow')); }
    // Wachen, Fackeln, Fässer
    figure(v, 6, 4, 1, 'blue', 'dgray', 'black'); figure(v, 15, 4, 1, 'blue', 'dgray', 'dbrown');
    torchStand(v, 4, 4, 1, 3); torchStand(v, 17, 4, 1, 3);
    v.part('barrel', 1, 13, 1, 'brown', { w: 1, d: 1, h: 3, free: true }); v.part('barrel', 2, 14, 1, 'brown', { w: 1, d: 1, h: 3, free: true });
    tufts(v, [[0, 6], [21, 6], [20, 14], [0, 15], [9, 14]]);
    return fin(v);
  } },
  { id: 'katapult', n: 'Katapult', o: 'Burg Löwenstein', f: 'Ein Trebuchet konnte 100 kg schwere Steine über 300 m weit schleudern.', b() {
    const v = V(); patch(v, 0, 0, 16, 18, 0, 'green', 'tan', 'lime', 5);
    // Fahrgestell: zwei Achsen mit Holzrädern, Längsbalken, Querbalken
    v.sub('Fahrgestell', () => { axle(v, 4, 3, 1, 8, 'dbrown', 'dbrown', 2, true); axle(v, 4, 12, 1, 8, 'dbrown', 'dbrown', 2, true); });
    v.box(4, 2, 1, 13, 4, 3, 'brown'); v.box(11, 2, 1, 13, 4, 3, 'brown');
    v.box(4, 2, 8, 1, 7, 1, 'dbrown'); v.box(4, 11, 8, 2, 7, 1, 'dbrown'); v.box(4, 8, 8, 1, 7, 1, 'dbrown');
    // A-Rahmen: schräge Streben (Treppe) zur Achse oben
    const ax = 8, top = 30;
    for (const x of [4, 11]) {
      for (let k = 0; k < 8; k++) { v.box(x, 3 + Math.round(k * 4 / 8), 1, 2, 7 + k * 3, 3, 'brown'); v.box(x, 13 - Math.round(k * 4 / 8), 1, 2, 7 + k * 3, 3, 'brown'); }
      v.box(x, 7, 1, 3, 31, 2, 'brown');
    }
    v.box(4, 7, 8, 2, 33, 1, 'dbrown');
    // Wurfarm: Gegengewicht unten (liegt im Rahmen), Arm steigt über die Achse zur Schlinge
    v.sub('Wurfarm', () => {
      v.box(6, 10, 4, 4, 8, 6, 'dgray'); v.box(6, 10, 4, 4, 14, 3, 'dbrown'); v.box(7, 11, 2, 2, 17, 1, 'black');
      for (let z = 12; z >= 0; z--) { const H = 18 + (12 - z) * 2; v.box(7, z, 2, 1, H, 3, z === 0 ? 'dbrown' : 'brown'); }
    });
    // Steinhaufen, Ritter, Werkzeug
    for (const [x, z, c] of [[1, 14, 'dgray'], [2, 14, 'lgray'], [1, 15, 'lgray'], [2, 15, 'dgray']]) v.part('round', x, z, 1, c, { w: 1, d: 1, h: 3, free: true });
    v.part('round', 13, 1, 1, 'dgray', { w: 2, d: 2, h: 3, free: true });
    figure(v, 13, 6, 1, 'silver', 'dgray', 'none'); figure(v, 0, 9, 1, 'dred', 'dbrown', 'orange', 1);
    v.part('crate', 13, 15, 1, 'brown', { w: 2, d: 2, h: 3, free: true });
    tufts(v, [[0, 1], [15, 10], [14, 4], [0, 17]]);
    return fin(v);
  } },
  { id: 'wachturm', n: 'Holz-Wachturm', o: 'Grenzwald', f: 'Von Wachtürmen aus sahen die Wächter Feinde schon kilometerweit kommen.', b() {
    const v = V(); meadow(v, 0, 0, 16, 16, 0, 7);
    // Steinfundament, vier Pfosten aus Rundsteinen, Kreuzstreben
    for (const [x, z] of [[4, 4], [10, 4], [4, 10], [10, 10]]) { v.box(x, z, 2, 2, 1, 2, 'dgray'); v.box(x, z, 2, 2, 3, 10, 'brown'); v.box(x, z, 2, 2, 15, 8, 'brown'); v.box(x, z, 2, 2, 25, 5, 'brown'); }
    for (const k of [13, 23]) { v.box(4, 4, 8, 2, k, 1, 'dbrown'); v.box(4, 10, 8, 2, k, 1, 'dbrown'); v.box(4, 4, 2, 8, k + 1, 1, 'brown'); v.box(10, 4, 2, 8, k + 1, 1, 'brown'); }
    // Plattform mit Brüstung aus Brettern, Leiter
    v.box(3, 3, 10, 10, 30, 1, 'brown');
    v.part('ladder', 7, 2.6, 1, 'dbrown', { h: 28, free: true });
    v.walls(3, 3, 10, 10, 31, 4, 'brown', (i, j, k) => (j === 0 && i >= 4 && i <= 5 ? null : (k === 3 ? 'dbrown' : 'brown')));
    // Eckpfosten und Walmdach
    for (const [x, z] of [[3, 3], [12, 3], [3, 12], [12, 12]]) v.box(x, z, 1, 1, 35, 9, 'dbrown');
    v.box(2, 2, 12, 12, 44, 1, 'dbrown');
    v.sub('Dach', () => v.hip(2, 2, 12, 12, 45, 'dred'));
    // Wache, Glocke, Fahne, Lagerfeuer, Tannen
    figure(v, 8, 6, 31, 'dgreen', 'dbrown', 'dbrown');
    v.part('flag', 13, 13, 45, 'green', { w: 1, d: 1, h: 10, free: true });
    v.box(12, 1, 1, 1, 1, 1, 'dgray'); v.walls(11, 0, 3, 3, 1, 1, 'dgray'); v.part('cone', 12, 1, 2, 'torange', { w: 1, d: 1, h: 2, free: true });
    v.box(13, 5, 2, 1, 1, 3, 'dbrown'); v.box(13, 7, 2, 1, 1, 3, 'dbrown');
    tree2(v, 0, 14, 1, { trunk: 2, r: 1.6, leaf: ['dgreen', 'dgreen', 'green'] }); tree2(v, 15, 14, 1, { trunk: 3, r: 1.5, leaf: ['dgreen', 'dgreen', 'green'] }); tree2(v, 0, 0, 1, { trunk: 2, r: 1.4, leaf: ['green', 'dgreen', 'lime'] });
    tufts(v, [[6, 1], [9, 14], [15, 9], [0, 7]]); blooms(v, [[2, 7], [14, 3], [6, 14]], null, ['yellow', 'white', 'red']);
    return fin(v);
  } },
  { id: 'zelt', n: 'Ritterzelt', o: 'Turnierplatz', f: 'Bei Ritterturnieren wohnten die Ritter in bunten Zelten mit ihren Wappenfarben.', b() {
    const v = V(); meadow(v, 0, 0, 22, 24, 0, 8);
    const c = 7, cz = 9;
    // gestreiftes Rundzelt mit Kegeldach und Wimpel
    v.sub('Zelt', () => {
      for (let k = 0; k < 9; k++) v.cyl(c, cz, 4.2, 1 + k, 1, 'white', 1, (i, kk, j, cc, a) => (Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? 'blue' : 'white'));
      v.cyl(c, cz, 4.7, 10, 1, 'yellow');
      v.part('cone', c - 4, cz - 4, 11, 'blue', { w: 8, d: 8, h: 4, free: true }); v.part('cone', c - 3, cz - 3, 15, 'white', { w: 6, d: 6, h: 4, free: true });
      v.part('cone', c - 2, cz - 2, 19, 'blue', { w: 4, d: 4, h: 3, free: true }); v.part('cone', c - 1, cz - 1, 22, 'yellow', { w: 2, d: 2, h: 3, free: true });
      v.part('flag', c - 0.1, cz - 0.5, 25, 'red', { w: 1, d: 1, h: 10, free: true });
    });
    v.part('door', c - 1, cz - 4.5, 1, 'dblue', { w: 2, d: 1, h: 8, c2: 'yellow', free: true });
    // Turnierbahn mit Schranke, Ritter zu Pferd
    for (let j = 0; j < 24; j += 2) v.part('fence', 15, j, 1, 'white', { w: 2, d: 1, h: 3, r: 1 });
    horse(v, 17, 6, 1, 'white', 'lgray', 'red'); figure(v, 17, 8, 11, 'silver', 'dgray', 'none', 2);
    v.part('bar', 18, 5, 18, 'brown', { h: 2, free: true });
    // Waffenständer, Schild, Strohpuppe, Banner, Fass
    v.box(1, 2, 4, 1, 1, 1, 'brown'); for (const x of [1, 4]) v.box(x, 2, 1, 1, 2, 7, 'brown'); v.box(1, 2, 4, 1, 9, 1, 'brown');
    v.part('bar', 2, 2, 2, 'silver', { h: 9, free: true }); v.part('bar', 3, 2, 2, 'silver', { h: 9, free: true });
    v.box(12, 14, 1, 1, 1, 8, 'dbrown'); v.box(11, 14, 3, 1, 7, 1, 'dbrown'); v.box(12, 14, 1, 1, 9, 3, 'tan');
    v.part('flag', 12, 3, 1, 'blue', { w: 1, d: 1, h: 16, free: true });
    v.part('barrel', 1, 15, 1, 'brown', { w: 1, d: 1, h: 3, free: true }); v.part('crate', 2, 15, 1, 'tan', { w: 1, d: 1, h: 2, free: true });
    figure(v, 9, 2, 1, 'red', 'brown', 'orange'); figure(v, 3, 6, 1, 'dgreen', 'dbrown', 'black');
    blooms(v, [[0, 0], [13, 1], [0, 11], [13, 17], [6, 16]], null, ['yellow', 'white', 'red', 'purple']); tufts(v, [[10, 16], [14, 9], [5, 1]]);
    // zweites Zelt (rot-weiß), Festtafel mit Essen, Wimpelkette, Strohballen
    v.sub('Zelt 2', () => {
      for (let k = 0; k < 6; k++) v.cyl(4, 19.5, 2.8, 1 + k, 1, 'white', 1, (i, kk, j, cc, a) => (Math.floor((a + Math.PI) / (Math.PI / 5)) % 2 ? 'red' : 'white'));
      v.cyl(4, 19.5, 3.2, 7, 1, 'red');
      v.part('cone', 1, 16.5, 8, 'red', { w: 6, d: 6, h: 3, free: true }); v.part('cone', 2, 17.5, 11, 'white', { w: 4, d: 4, h: 3, free: true }); v.part('cone', 3, 18.5, 14, 'red', { w: 2, d: 2, h: 2, free: true });
      v.part('flag', 3.9, 19, 16, 'yellow', { w: 1, d: 1, h: 7, free: true });
    });
    for (const [lx, lz] of [[9, 19], [13, 19], [9, 21], [13, 21]]) v.box(lx, lz, 1, 1, 1, 4, 'dbrown');
    v.box(9, 19, 5, 3, 5, 1, 'brown');
    v.part('round', 10, 20, 6, 'tan', { w: 1, d: 1, h: 1, free: true }); v.part('round', 11, 19, 6, 'red', { w: 1, d: 1, h: 1, free: true }); v.part('round', 12, 20, 6, 'gold', { w: 1, d: 1, h: 2, free: true }); v.part('round', 11, 21, 6, 'lime', { w: 1, d: 1, h: 1, free: true });
    v.box(9, 17, 5, 1, 1, 2, 'dbrown'); v.box(9, 23, 5, 1, 1, 2, 'dbrown');
    figure(v, 10, 17, 3, 'dgreen', 'brown', 'orange', 0); figure(v, 12, 23, 3, 'purple', 'black', 'yellow', 2);
    hay(v, 17, 20, 1, 2, 2); hay(v, 19, 21, 1, 2, 2);
    return fin(v);
  } },
  { id: 'drache', n: 'Drache Glutzahn', o: 'Drachenhöhle', f: 'In Sagen bewachen Drachen meist einen Schatz – in Deutschland ist der Drache Fafnir aus der Nibelungensage berühmt.', b() {
    const v = V(); patch(v, 0, 0, 26, 26, 0, 'dgray', 'black', 'dgray', 9);
    // Höhlenfelsen hinten links und rechts, Lava-Spalten, Schatz
    terrain(v, 0, 20, 8, 6, 1, (i, j) => Math.round(4 + j * 2.2 + vn(i / 2, j / 2, 2) * 5 - i * 0.6), null, ['dgray', 'lgray'], 4);
    terrain(v, 19, 19, 7, 7, 1, (i, j) => Math.round(3 + j * 2 + vn(i / 2, j / 2, 5) * 5 + i * 0.5), null, ['dgray', 'lgray'], 6);
    for (let i = 0; i < 26; i++) { const z = 2 + Math.round(1.5 * Math.sin(i * 0.45)); if (i % 9 < 5) { v.set(i, 0, z, 'orange'); v.set(i, 0, z + 1, 'torange'); v.smooth(i, z, 1, 2, 0); } }
    v.box(18, 12, 6, 5, 1, 2, 'gold'); v.box(19, 13, 4, 3, 3, 1, 'gold'); v.box(20, 14, 2, 1, 4, 1, 'gold');
    for (const [x, z, y, c] of [[18, 12, 3, 'gold'], [23, 15, 3, 'tred'], [19, 13, 4, 'tgreen'], [22, 13, 4, 'tblue'], [20, 14, 5, 'gold']]) v.part('round', x, z, y, c, { w: 1, d: 1, h: 1, free: true });
    v.part('crate', 23, 10, 1, 'dbrown', { w: 2, d: 2, h: 3, free: true });
    const g = 'dgreen', g2 = 'green', belly = 'lime', cx = 11, cz = 13;
    v.sub('Drache', () => {
      // kräftige Beine mit weißen Krallen
      for (const [x, z, h] of [[8, 9, 9], [13, 9, 9], [7, 15, 8], [14, 15, 8]]) { v.box(x, z - 1, 2, 1, 1, 1, 'white'); v.box(x, z, 2, 2, 1, h, g); }
      // Körper (unten hellgrüner Bauch)
      v.ell(cx + 0.5, 6.0, cz, 3.8, 2.8, 5.2, g, (i, y, j) => (y < 12 ? belly : (i * 3 + j + y) % 7 === 0 ? g2 : g));
      // langer Hals nach vorne oben
      for (let s = 0; s < 7; s++) v.box(cx - 1 + 1, cz - 5 - s, 2, 2, 14 + s * 4, 4, s % 2 ? g2 : g);
      const hy = 14 + 7 * 4, hz = cz - 12;
      // Kopf: Schnauze, offenes Maul mit Zähnen und Feuer, Augen, Hörner
      v.box(cx - 1, hz - 2, 4, 6, hy, 1, g); v.box(cx - 1, hz, 4, 4, hy + 1, 3, g); v.box(cx - 1, hz - 2, 4, 2, hy + 3, 2, g);
      v.set(cx - 1, hy + 1, hz - 2, 'white'); v.set(cx + 2, hy + 1, hz - 2, 'white'); v.set(cx - 1, hy + 2, hz - 2, 'white'); v.set(cx + 2, hy + 2, hz - 2, 'white');
      v.set(cx, hy + 1, hz - 2, 'torange'); v.set(cx + 1, hy + 1, hz - 2, 'tyellow');
      v.set(cx - 1, hy + 3, hz, 'tyellow'); v.set(cx + 2, hy + 3, hz, 'tyellow');
      v.box(cx - 1, hz, 4, 4, hy + 4, 1, g);
      v.part('cone', cx - 1, hz + 2, hy + 5, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('cone', cx + 2, hz + 2, hy + 5, 'white', { w: 1, d: 1, h: 3, free: true });
      v.part('cone', cx, hz + 3, hy + 5, 'orange', { w: 1, d: 1, h: 2, free: true });
      // Schwanz läuft seitlich auf dem Boden aus
      for (let s = 0; s < 7; s++) v.box(cx + 1 + s, cz + 5, 2, 2, Math.max(1, Math.round(9 - s * 1.4)), 3, g);
      v.box(cx + 8, cz + 5, 2, 2, 1, 2, 'orange');
    });
    // Flügel: steil nach oben, Flughaut rot, Vorderkante mit schwarzen Fingerknochen
    v.sub('Drache', () => {
      for (const sd of [-1, 1]) {
        const rx = sd < 0 ? cx - 1 : cx + 2, y0 = topY(v, rx, cz);
        for (let i = 0; i < 7; i++) {
          const x = sd < 0 ? rx - 1 - i : rx + i, d = Math.max(2, 7 - i), yy = y0 + i * 3;
          v.box(x, cz - 2, 2, d, yy, 3, i % 2 ? 'dred' : 'red');
          v.box(x, cz - 2, 2, 1, yy, 3, 'black');
        }
      }
    });
    // Rückenstacheln
    for (const j of [cz - 1, cz + 1, cz + 3]) { const t = topY(v, cx, j); if (t) v.part('cone', cx, j, t, 'orange', { w: 1, d: 1, h: 2, free: true }); }
    // tapferer Ritter mit Fackel
    figure(v, 3, 6, 1, 'silver', 'dgray', 'none', 2); torchStand(v, 1, 8, 1, 2);
    v.part('rock', 1, 13, 1, 'dgray', { w: 2, d: 2, h: 2, free: true }); v.part('rock', 22, 5, 1, 'lgray', { w: 2, d: 2, h: 2, free: true });
    return fin(v);
  } },
  { id: 'zugbruecke', n: 'Zugbrücke', o: 'Burg Löwenstein', f: 'Die Zugbrücke wurde mit Ketten hochgezogen und verschloss dann zusätzlich das Tor.', b() {
    const v = V(); meadow(v, 0, 0, 20, 18, 0, 10);
    sea2(v, 0, 4, 20, 5, 0, 2, 'blue', 'azure');
    for (let i = 0; i < 20; i++) { v.set(i, 0, 3, 'dgray'); v.set(i, 0, 9, 'dgray'); }
    // Burgmauer mit Torbogen
    for (let k = 0; k < 24; k++) for (let i = 0; i < 20; i++) for (let j = 0; j < 5; j++) {
      const inArch = i >= 7 && i <= 12 && k < 13 - (i === 7 || i === 12 ? 3 : i === 8 || i === 11 ? 1 : 0);
      if (inArch) continue;
      v.set(i, 1 + k, 10 + j, STONE(i, k, 10 + j, 5));
    }
    merlons(v, 0, 10, 20, 5, 25);
    // heruntergelassene Zugbrücke aus Bohlen über dem Graben
    v.box(7, 2, 6, 8, 1, 1, 'dbrown');
    for (let j = 2; j < 10; j++) v.box(7, j, 6, 1, 2, 1, j % 2 ? 'brown' : 'dbrown');
    for (let j = 2; j < 10; j += 3) { v.set(7, 2, j, 'dgray'); v.set(12, 2, j, 'dgray'); }
    // Ketten (Stangen) zur Mauer, Fallgitter oben, Wappen
    v.part('bar', 7, 3, 3, 'black', { h: 14, free: true }); v.part('bar', 12, 3, 3, 'black', { h: 14, free: true });
    v.box(8, 10, 4, 1, 17, 6, 'red'); v.box(9, 10, 2, 1, 19, 2, 'gold');
    // Wachen, Fackeln, Seerosen
    figure(v, 4, 10, 25, 'red', 'dgray', 'none', 2); figure(v, 9, 6, 3, 'silver', 'dgray', 'none');
    torchStand(v, 5, 9, 1, 3); torchStand(v, 14, 9, 1, 3);
    v.box(2, 6, 2, 1, 0, 1, 'green'); v.box(16, 5, 1, 2, 0, 1, 'lime'); v.part('flower', 17, 6, 1, 'pink', { w: 1, d: 1, h: 1, free: true });
    tufts(v, [[0, 1], [5, 2], [15, 1], [19, 2]]); blooms(v, [[2, 1], [17, 0], [11, 0]], null, ['yellow', 'red', 'white']);
    return fin(v);
  } },
  { id: 'grossburg', n: 'Burg Löwenstein', o: 'Meisterwerk', f: 'Mittelalterliche Burgen wurden oft über 100 Jahre lang immer weiter ausgebaut – Mauer für Mauer.', b() {
    const v = V(); meadow(v, 0, 0, 34, 34, 0, 11);
    sea2(v, 0, 0, 34, 4, 0, 4, 'blue', 'azure'); for (let i = 0; i < 34; i++) v.set(i, 0, 4, 'dgray');
    // Ringmauer mit Wehrgang und Tor
    v.sub('Ringmauer', () => {
      for (let i = 0; i < 26; i++) for (let j = 0; j < 24; j++) {
        if (i > 1 && j > 1 && i < 24 && j < 22) continue;
        for (let k = 0; k < 18; k++) { if (j <= 1 && i >= 11 && i <= 14 && k < 12 - (i === 11 || i === 14 ? 2 : 0)) continue; v.set(4 + i, 1 + k, 6 + j, STONE(4 + i, k, 6 + j, 7)); }
      }
      v.walls(4, 6, 26, 24, 19, 1, 'dgray'); merlons(v, 4, 6, 26, 24, 20);
    });
    for (let i = 16; i < 18; i++) v.part('lattice', i, 6, 1, 'dgray', { w: 1, d: 1, h: 10, free: true });
    v.box(15, 0, 4, 6, 1, 1, 'dbrown'); for (let j = 0; j < 6; j++) v.box(15, j, 4, 1, 2, 1, j % 2 ? 'brown' : 'dbrown');
    v.box(16, 5, 2, 1, 15, 3, 'blue'); v.set(16, 16, 5, 'gold'); v.set(17, 16, 5, 'gold');
    // vier Ecktürme mit Kegeldächern
    for (const [x, z] of [[5, 7], [29, 7], [5, 29], [29, 29]]) { const yt = roundTower(v, x, z, 3.2, 1, 27, {}); v.sub('Turmdach', () => coneRoof(v, x, z, 8, yt + 3, 'blue', 'dblue', 'red')); }
    // Palas mit Fachwerk-Obergeschoss
    v.sub('Palas', () => {
      wallS(v, 9, 20, 16, 8, 1, 9, 9);
      v.walls(9, 20, 16, 8, 10, 9, 'white', (i, j, k) => ((i % 3 === 0 && (j === 0 || j === 7)) || (j % 3 === 0 && (i === 0 || i === 15)) || k === 0 || k === 8 ? 'dbrown' : 'white'));
      for (let i = 1; i < 15; i += 3) { v.part('window', 9 + i, 20, 12, 'dbrown', { w: 2, d: 1, h: 5, c2: 'tyellow' }); }
      v.part('door', 16, 20, 1, 'dbrown', { w: 2, d: 1, h: 7, c2: 'dgray' });
      v.box(9, 20, 16, 8, 19, 1, 'dbrown');
      v.gable(9, 20, 16, 8, 20, 'dred', 'x', 'white', 'dred');
    });
    // Bergfried
    { const yt = roundTower(v, 12, 13, 3.4, 1, 42, { solid: false }); v.cyl(12, 13, 3.4, yt - 1, 1, 'brown'); v.part('flag', 11.9, 12.5, yt, 'gold', { w: 1, d: 1, h: 14, free: true }); }
    // Hof: Brunnen, Stall mit Pferd, Ritter, Bäume
    v.walls(21, 12, 3, 3, 1, 3, 'lgray'); v.set(22, 1, 13, 'blue'); v.box(21, 12, 1, 1, 4, 5, 'dbrown'); v.box(23, 12, 1, 1, 4, 5, 'dbrown'); v.box(21, 12, 3, 1, 9, 1, 'dred');
    horse(v, 25, 11, 1, 'brown', 'dbrown', 'blue');
    figure(v, 13, 3, 1, 'red', 'dgray', 'none'); figure(v, 19, 3, 1, 'blue', 'dgray', 'none'); figure(v, 18, 15, 1, 'silver', 'dgray', 'none');
    figure(v, 10, 6, 19, 'dgreen', 'dbrown', 'dbrown');
    tree2(v, 1, 14, 1, { trunk: 3, r: 2 }); tree2(v, 31, 18, 1, { trunk: 3, r: 2, fruit: 'red' });
    tufts(v, [[2, 6], [32, 9], [1, 30], [32, 32], [0, 22]]);
    v.hollow();
    return fin(v);
  } },
];

/* ================= Serie: Fahrzeuge ================= */
const autos = [
  { id: 'oldtimer', n: 'Oldtimer Cabrio', o: 'Klassik-Rallye', f: 'Ein Auto gilt in Deutschland ab 30 Jahren als Oldtimer und bekommt dann ein H-Kennzeichen.', b() {
    const v = V(); patch(v, 0, 0, 14, 22, 0, 'lgray', 'dgray', 'lgray', 4, 1.3); v.smooth(0, 0, 14, 22, 0);
    for (let j = 0; j < 22; j++) { v.set(0, 0, j, 'green'); v.set(13, 0, j, 'green'); }
    const x = 4, z = 3, W = 6, L = 16, y = 1;
    v.sub('Fahrgestell', () => { axle(v, x, z + 2, y, W, 'white', 'black', 0, true); axle(v, x, z + L - 4, y, W, 'white', 'black', 0, true); });
    v.box(x, z, W, L, y + 3, 1, 'black');
    // Trittbretter
    for (const xx of [x - 1, x + W]) v.box(xx, z + 5, 1, 6, y + 4, 1, 'black');
    // lange Motorhaube mit Kühlergrill und runden Scheinwerfern
    v.box(x + 1, z, W - 2, 1, y + 4, 4, 'silver'); v.box(x + 2, z, 2, 1, y + 5, 2, 'black');
    v.box(x + 1, z + 1, W - 2, 6, y + 4, 4, 'dred'); v.box(x + 1, z + 1, W - 2, 6, y + 8, 1, 'dred'); v.smooth(x + 1, z + 1, W - 2, 6, y + 8);
    v.part('round', x, z, y + 4, 'silver', { w: 1, d: 1, h: 3, free: true }); v.part('round', x + W - 1, z, y + 4, 'silver', { w: 1, d: 1, h: 3, free: true });
    v.part('round', x, z, y + 7, 'tyellow', { w: 1, d: 1, h: 1, free: true }); v.part('round', x + W - 1, z, y + 7, 'tyellow', { w: 1, d: 1, h: 1, free: true });
    // geschwungene Kotflügel
    for (const xx of [x - 1, x + W]) { v.box(xx, z + 1, 1, 3, y + 5, 1, 'dred'); v.box(xx, z + L - 5, 1, 3, y + 5, 1, 'dred'); }
    for (const xx of [x, x + W - 1]) v.box(xx, z + 1, 1, L - 2, y + 4, 1, 'dred');
    // Fahrgastraum: Türen, Sitze (Leder), Lenkrad, Windschutzscheibe
    v.walls(x, z + 7, W, 7, y + 4, 4, 'dred', (i, j, k) => (k === 3 ? 'silver' : 'dred'));
    v.box(x + 1, z + 8, W - 2, 5, y + 4, 2, 'dred');
    v.box(x + 1, z + 9, W - 2, 1, y + 6, 1, 'tan'); v.box(x + 1, z + 10, W - 2, 1, y + 6, 3, 'tan');
    v.box(x + 1, z + 11, W - 2, 2, y + 6, 1, 'tan'); v.box(x + 1, z + 12, W - 2, 1, y + 7, 3, 'tan');
    v.box(x + 1, z + 7, W - 2, 1, y + 8, 3, 'tclear'); v.box(x, z + 7, 1, 1, y + 8, 3, 'silver'); v.box(x + W - 1, z + 7, 1, 1, y + 8, 3, 'silver');
    v.box(x + 1, z + 7, W - 2, 1, y + 7, 1, 'black'); // Armaturenbrett
    // Heck mit Reserverad und gefaltetem Verdeck
    v.box(x, z + 14, W, 1, y + 4, 4, 'dred'); v.box(x + 1, z + 13, W - 2, 1, y + 8, 1, 'black'); v.smooth(x + 1, z + 13, W - 2, 1, y + 8);
    v.box(x, z + L - 1, W, 1, y + 4, 1, 'silver'); v.box(x, z + L - 1, W, 1, y + 5, 2, 'dred'); v.set(x, y + 6, z + L - 1, 'tred'); v.set(x + W - 1, y + 6, z + L - 1, 'tred');
    v.box(x + 2, z + L - 1, 2, 1, y + 7, 1, 'dred'); v.box(x + 2, z + L - 1, 2, 1, y + 5, 1, 'white');
    figure(v, x + 1, z + 9, y + 7, 'white', 'tan', 'brown', 2, { seat: true, hat: 1, acc: 'dred' });
    // Reserveräder auf den Trittbrettern, Kühlerfigur, Hupe
    wheel(v, x - 1, z + 5, y + 5, 'white', { spoke: true }); wheel(v, x + W, z + 5, y + 5, 'white', { spoke: true });
    v.part('round', x + 2.5, z + 1, y + 9, 'silver', { w: 1, d: 1, h: 1, free: true }); v.part('cone', x + 2.5, z + 1, y + 10, 'gold', { w: 1, d: 1, h: 1, free: true });
    tree2(v, 1, 19, 1, { trunk: 3, r: 1.6 }); rug(v, 9, 19, 3, 3, 'red', 'white'); v.part('crate', 10, 20, 2, 'brown', { w: 1, d: 1, h: 2, free: true });
    // Straßenrand: Laterne, Zielflagge, Zuschauer
    lampPost(v, 12, 2, 1, 'black', 13); lampPost(v, 12, 18, 1, 'black', 13);
    v.part('flag', 1, 10, 1, 'white', { w: 1, d: 1, h: 12, free: true });
    figure(v, 11, 9, 1, 'yellow', 'dblue', 'black', 1); figure(v, 1, 15, 1, 'red', 'black', 'dbrown', 3);
    tufts(v, [[0, 3], [13, 6], [0, 19], [13, 14]], 1);
    // historische Zapfsäule und Werbeschild
    v.box(11, 12, 2, 2, 1, 1, 'dgray'); v.box(11, 12, 2, 2, 2, 9, 'red'); v.box(11, 12, 2, 1, 6, 2, 'white'); v.set(11, 7, 12, 'black');
    v.part('round', 11, 12, 11, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('round', 11.5, 12.5, 14, 'yellow', { w: 1, d: 1, h: 1, free: true });
    v.box(10, 13, 1, 1, 6, 1, 'black');
    for (let k = 0; k < 5; k++) v.part('round', 12, 20, 1 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.box(11, 20, 3, 1, 16, 1, 'dgray'); v.box(11, 20, 3, 1, 17, 5, 'yellow'); v.box(12, 20, 1, 1, 18, 3, 'red');
    return fin(v);
  } },
  { id: 'feuerwehr', n: 'Feuerwehrauto', o: 'Feuerwache 1', f: 'Ein großes Löschfahrzeug hat bis zu 4.000 Liter Wasser an Bord – das reicht für die ersten Minuten.', b() {
    const v = V(); road(v, 0, 0, 16, 28); walk(v, 16, 0, 5, 28, 'x0');
    const x = 4, z = 3, W = 8, L = 22, y = 1;
    v.sub('Fahrgestell', () => { axle(v, x, z + 2, y, W, 'silver', 'dgray', 2); axle(v, x, z + 15, y, W, 'silver', 'dgray', 2); axle(v, x, z + 18, y, W, 'silver', 'dgray', 2); });
    v.box(x, z, W, L, y + 3, 1, 'black');
    // Fahrerhaus mit großen Scheiben, Blaulicht, Kühlergrill
    v.box(x, z, W, 1, y + 4, 1, 'silver'); v.box(x + 1, z, W - 2, 1, y + 5, 2, 'black'); v.set(x, y + 5, z, 'tyellow'); v.set(x + W - 1, y + 5, z, 'tyellow');
    v.box(x, z + 1, W, 5, y + 4, 4, 'red'); v.box(x, z, W, 1, y + 7, 1, 'red');
    v.walls(x, z, W, 6, y + 8, 5, 'red', (i, j, k) => (k >= 1 && k <= 3 && (j === 0 || (j < 4 && (i === 0 || i === W - 1))) && !(j === 0 && (i === 0 || i === W - 1)) ? 'tclear' : 'red'));
    v.box(x + 1, z + 2, W - 2, 3, y + 8, 2, 'black');
    v.box(x, z, W, 6, y + 13, 1, 'white'); v.smooth(x + 1, z + 1, W - 2, 4, y + 13);
    v.box(x + 1, z, W - 2, 1, y + 14, 1, 'black'); v.set(x + 1, y + 14, z, 'tblue'); v.set(x + 2, y + 14, z, 'tblue'); v.set(x + W - 2, y + 14, z, 'tblue'); v.set(x + W - 3, y + 14, z, 'tblue');
    v.box(x, z + 1, W, 1, y + 6, 1, 'white');
    // Aufbau mit Rollläden (grau gestreift), weißer Streifen, Pumpe hinten
    v.walls(x, z + 6, W, L - 6, y + 4, 9, 'red', (i, j, k) => ((i === 0 || i === W - 1) && j > 0 && j < L - 7 && k >= 1 && k <= 6 && j % 4 !== 0 ? (k % 2 ? 'lgray' : 'silver') : k === 7 ? 'white' : 'red'));
    v.box(x + 1, z + 7, W - 2, L - 8, y + 4, 8, 'red');
    v.box(x, z + 6, W, L - 6, y + 13, 1, 'red');
    v.box(x + 2, z + L - 1, 4, 1, y + 6, 4, 'silver'); v.set(x + 3, y + 8, z + L - 1, 'red'); v.set(x + 4, y + 8, z + L - 1, 'yellow');
    v.set(x, y + 5, z + L - 1, 'tred'); v.set(x + W - 1, y + 5, z + L - 1, 'tred');
    // Drehleiter auf dem Dach (liegt auf Stützen), Schlauchhaspel
    for (const zz of [z + 6, z + 12, z + 18]) v.box(x + 2, zz, 4, 2, y + 14, 3, 'silver');
    v.box(x + 2, z + 4, 4, 16, y + 17, 1, 'lgray');
    for (const xx of [x + 2, x + 5]) v.box(xx, z + 4, 1, 16, y + 18, 1, 'white');
    for (let j = z + 4; j < z + 20; j += 2) v.box(x + 3, j, 2, 1, y + 18, 1, 'white');
    v.part('round', x + 3, z + 14, y + 14, 'dgray', { w: 2, d: 2, h: 3, free: true });
    // Feuerwehrleute, Hydrant, Kegel, Schlauch
    figure(v, 17, 6, 2, 'red', 'dblue', 'red', 2, { outfit: 6, hat: 2 }); figure(v, 18, 14, 2, 'red', 'dblue', 'red', 1, { outfit: 6, hat: 2, mouth: 2 });
    v.part('round', 17, 21, 2, 'red', { w: 1, d: 1, h: 3, free: true }); v.part('dome', 17, 21, 5, 'red', { w: 1, d: 1, h: 1, free: true });
    for (let j = 21; j < 26; j++) v.set(16, 1, j, 'white');
    cone2(v, 1, 2, 1); cone2(v, 1, 26, 1); cone2(v, 14, 26, 1);
    return fin(v);
  } },
  { id: 'polizei', n: 'Polizeiauto', o: 'Revier Mitte', f: 'Deutsche Polizeiautos sind seit einigen Jahren blau-silber – davor waren sie grün-weiß.', b() {
    const v = V(); road(v, 0, 0, 14, 22); walk(v, 14, 0, 5, 22, 'x0');
    const r = sedan(v, 4, 3, 1, 6, 15, 'silver', { stripe: 'blue', roof: 'silver', hub: 'silver', cab0: 5, cab1: 11 });
    for (let j = 4; j < 17; j++) { v.set(4, 6, j, 'blue'); v.set(9, 6, j, 'blue'); }
    // Blaulichtbalken
    v.box(5, 9, 4, 2, r.roofY, 1, 'black'); v.set(5, r.roofY + 1, 9, 'tblue'); v.set(8, r.roofY + 1, 9, 'tblue'); v.box(6, 9, 2, 1, r.roofY + 1, 1, 'white');
    v.box(5, 10, 4, 1, r.roofY + 1, 1, 'blue');
    // Straßensperre, Kegel, Polizisten, Ampel
    v.box(15, 4, 1, 1, 2, 3, 'white'); v.box(18, 4, 1, 1, 2, 3, 'white'); v.box(15, 4, 4, 1, 5, 2, 'red'); v.set(16, 5, 4, 'white'); v.set(17, 6, 4, 'white');
    cone2(v, 1, 1, 1); cone2(v, 2, 19, 1); cone2(v, 12, 1, 1);
    figure(v, 15, 9, 2, 'blue', 'dblue', 'dblue', 2, { outfit: 9, hat: 1, acc: 'dblue' }); figure(v, 11, 6, 1, 'blue', 'dblue', 'dblue', 1, { outfit: 9, hat: 1, acc: 'dblue' });
    for (let k = 0; k < 5; k++) v.part('round', 17, 15, 2 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.box(16, 15, 3, 1, 17, 1, 'dgray'); v.box(16, 15, 1, 1, 18, 5, 'black'); v.set(16, 19, 15, 'tred'); v.set(16, 21, 15, 'tgreen');
    trashCan(v, 17, 19, 2);
    // Polizeirevier mit blauem Schild, Glastür, Fenstern
    v.box(19, 0, 4, 22, 0, 1, 'dgray');
    v.sub('Revier', () => {
      for (let j = 0; j < 22; j++) for (let k = 0; k < 24; k++) for (let i = 0; i < 3; i++) v.set(19 + i, 1 + k, j, k < 1 ? 'dgray' : k === 23 ? 'lgray' : 'white');
      for (let j = 8; j < 12; j++) for (let k = 1; k < 8; k++) v.set(19, 1 + k, j, j === 8 || j === 11 || k === 7 ? 'blue' : 'tclear');
      for (const j of [2, 14, 18]) for (const yy of [4, 14]) v.part('window', 19, j, yy, 'blue', { w: 2, d: 1, h: 5, r: 1, c2: 'tclear' });
      for (let j = 6; j < 14; j++) v.set(19, 11, j, 'blue'); for (let j = 7; j < 13; j++) v.set(19, 12, j, j % 2 ? 'white' : 'blue'); for (let j = 6; j < 14; j++) v.set(19, 13, j, 'blue');
    });
    return fin(v);
  } },
  { id: 'bus', n: 'Stadtbus', o: 'Linie 7', f: 'Ein Gelenkbus kann bis zu 150 Fahrgäste befördern.', b() {
    const v = V(); road(v, 0, 0, 13, 32); walk(v, 13, 0, 7, 32, 'x0');
    const x = 3, z = 3, W = 7, L = 26, y = 1;
    v.sub('Fahrgestell', () => { axle(v, x, z + 3, y, W, 'silver', 'dgray', 2); axle(v, x, z + 19, y, W, 'silver', 'dgray', 2); });
    v.box(x, z, W, L, y + 3, 1, 'dgray');
    v.box(x, z, W, 1, y + 4, 1, 'black'); v.box(x, z + L - 1, W, 1, y + 4, 1, 'black');
    // Karosserie gelb mit Fensterband, Türen rechts (Gehwegseite)
    v.walls(x, z, W, L, y + 4, 12, 'yellow', (i, j, k) => {
      if (k <= 1) return 'yellow'; k -= 1;
      const door = i === W - 1 && ((j >= 3 && j <= 4) || (j >= 12 && j <= 13) || (j >= 21 && j <= 22));
      if (door) return k <= 8 ? 'tclear' : 'yellow';
      if (j === 0) return k >= 3 && k <= 8 ? 'tclear' : k === 2 ? 'white' : 'yellow';
      if (k >= 4 && k <= 8 && j % 4 !== 2) return 'tblue';
      if (k === 2) return 'white';
      return 'yellow';
    });
    v.box(x + 1, z + 1, W - 2, L - 2, y + 4, 2, 'dgray');
    for (let j = z + 4; j < z + L - 2; j += 3) for (const i of [x + 1, x + W - 3]) { v.box(i, j, 2, 1, y + 6, 2, 'blue'); v.box(i, j + 1, 2, 1, y + 6, 5, 'blue'); }
    v.box(x, z, W, L, y + 16, 1, 'white'); v.smooth(x, z, W, L, y + 16);
    v.box(x + 1, z, W - 2, 1, y + 13, 2, 'black'); v.box(x + 2, z, 3, 1, y + 14, 1, 'torange');
    v.set(x, y + 6, z, 'tyellow'); v.set(x + W - 1, y + 6, z, 'tyellow'); v.set(x, y + 6, z + L - 1, 'tred'); v.set(x + W - 1, y + 6, z + L - 1, 'tred');
    v.box(x + 2, z + 8, 3, 4, y + 17, 2, 'lgray'); v.box(x + 2, z + 16, 3, 3, y + 17, 2, 'lgray');
    figure(v, x + 1, z + 1, seat(v, x + 1, z + 1, y + 6, 'dgray', 1, 5), 'blue', 'dblue', 'dblue', 2, { outfit: 1, hat: 1, acc: 'yellow', seat: true });
    // Haltestelle mit Wartehäuschen, Fahrplan, Fahrgästen
    v.box(15, 8, 5, 1, 2, 12, 'tclear'); v.box(15, 8, 1, 4, 2, 12, 'dgray'); v.box(19, 8, 1, 4, 2, 12, 'dgray');
    v.box(14, 7, 7, 6, 14, 1, 'dgray'); v.box(14, 7, 7, 6, 15, 1, 'white'); v.smooth(14, 7, 7, 6, 15);
    bench(v, 16, 9, 2, 3, 'silver', 'dgray');
    for (let k = 0; k < 4; k++) v.part('round', 14, 18, 2 + k * 3, 'silver', { w: 1, d: 1, h: 3, free: true });
    v.box(14, 18, 1, 1, 14, 3, 'yellow'); v.box(14, 18, 1, 1, 17, 1, 'dgreen');
    figure(v, 17, 9, 5, 'red', 'dblue', 'orange'); figure(v, 15, 14, 2, 'green', 'tan', 'black', 1); figure(v, 17, 22, 2, 'purple', 'black', 'brown', 3);
    trashCan(v, 19, 14, 2); lampPost(v, 19, 27, 2, 'dgray', 14);
    return fin(v);
  } },
  { id: 'eiswagen', n: 'Eiswagen', o: 'Strandpromenade', f: 'Die Deutschen essen im Schnitt etwa 8 Liter Eis pro Jahr – am liebsten Vanille.', b() {
    const v = V(); walk(v, 0, 0, 8, 22); sandy(v, 8, 0, 16, 22, 0, 6); v.box(7, 0, 1, 22, 1, 1, 'white');
    for (let j = 0; j < 22; j++) if (j % 3 === 0) v.set(7, 1, j, 'lgray');
    const x = 10, z = 3, W = 8, L = 16, y = 1;
    v.sub('Fahrgestell', () => { axle(v, x, z + 2, y, W, 'white', 'dgray', 1); axle(v, x, z + 12, y, W, 'white', 'dgray', 1); });
    v.box(x, z, W, L, y + 3, 1, 'dgray');
    // Fahrerhaus vorne: Kühler, Scheinwerfer, Motorhaube, Windschutzscheibe, Dach
    v.box(x, z, W, 1, y + 4, 1, 'silver'); v.box(x + 1, z, W - 2, 1, y + 5, 2, 'silver'); v.set(x, y + 5, z, 'tyellow'); v.set(x + W - 1, y + 5, z, 'tyellow');
    v.box(x, z + 1, W, 4, y + 4, 4, 'pink'); v.box(x, z, W, 1, y + 7, 1, 'pink'); v.box(x, z + 1, W, 2, y + 8, 1, 'pink'); v.smooth(x, z + 1, W, 2, y + 8);
    for (let i = 0; i < W; i++) v.part('slope', x + i, z + 3, y + 8, 'tclear', { w: 1, d: 2, r: 0 });
    for (const xx of [x, x + W - 1]) v.box(xx, z + 5, 1, 1, y + 8, 3, 'tclear');
    v.box(x + 1, z + 4, W - 2, 1, y + 4, 4, null); v.box(x + 1, z + 4, W - 2, 1, y + 4, 1, 'black'); // Fußraum
    v.box(x, z + 3, W, 2, y + 11, 1, 'pink'); for (const xx of [x, x + W - 1]) v.set(xx, y + 11, z + 5, 'tclear');
    v.box(x, z + 4, W, 2, y + 12, 1, 'pink'); v.smooth(x, z + 4, W, 2, y + 12);
    figure(v, x + 1, z + 5, seat(v, x + 1, z + 5, y + 4, 'white', 1, 5), 'white', 'dpink', 'brown', 2, { outfit: 3, acc: 'pink', mouth: 2, seat: true });
    // Verkaufsaufbau: weiß mit rosa Streifen, Verkaufsfenster zur Promenade (links), Theke, Markise
    const bz = z + 6, BL = L - 6;
    v.walls(x, bz, W, BL, y + 4, 15, 'white', (i, j, k) => {
      if (i === 0 && j >= 2 && j <= 7 && k >= 5 && k <= 10) return null;
      return k <= 1 ? 'dpink' : k === 3 || k === 13 ? 'pink' : 'white';
    });
    v.box(x + 1, bz + 1, W - 2, BL - 2, y + 4, 5, 'white');
    v.box(x - 1, bz + 2, 2, 6, y + 8, 1, 'silver');
    for (const [j, c] of [[2, 'pink'], [3, 'lyellow'], [4, 'brown'], [5, 'lime'], [6, 'white'], [7, 'coral']]) v.part('round', x + 1, bz + j, y + 9, c, { w: 1, d: 1, h: 1, free: true });
    for (const j of [3, 6]) { v.part('round', x - 1, bz + j, y + 9, 'nougat', { w: 1, d: 1, h: 2, free: true }); v.part('round', x - 1, bz + j, y + 11, j === 3 ? 'pink' : 'lyellow', { w: 1, d: 1, h: 1, free: true }); }
    v.box(x + 3, bz + 2, 3, 6, y + 4, 9, 'lgray'); v.box(x + 3, bz + 2, 1, 6, y + 13, 1, 'silver');
    figure(v, x + 2, bz + 4, y + 9, 'pink', 'white', 'orange', 1, { outfit: 3, acc: 'pink', mouth: 2 });
    v.box(x - 2, bz + 1, 3, 8, y + 15, 1, 'pink');
    for (let j = 1; j < 9; j++) v.part('slope', x - 2, bz + j, y + 16, j % 2 ? 'white' : 'dpink', { w: 1, d: 2, r: 3 });
    v.box(x, bz, W, BL, y + 19, 1, 'white'); v.box(x, bz, W, BL, y + 20, 1, 'pink');
    // Schild und Riesen-Eiswaffel auf dem Dach
    v.box(x + 1, bz + 2, 1, 6, y + 21, 5, 'yellow'); for (const [j, c] of [[3, 'pink'], [5, 'dpink'], [6, 'brown']]) v.set(x + 1, y + 23, bz + j, c); v.set(x + 1, y + 24, bz + 4, 'red');
    v.sub('Eiswaffel', () => {
      v.part('round', x + 4, bz + 5, y + 21, 'tan', { w: 2, d: 2, h: 1, free: true });
      v.part('round', x + 4, bz + 5, y + 22, 'nougat', { w: 2, d: 2, h: 3, free: true });
      v.part('round', x + 3, bz + 4, y + 25, 'nougat', { w: 4, d: 4, h: 1, free: true });
      v.part('round', x + 3, bz + 4, y + 26, 'pink', { w: 4, d: 4, h: 3, free: true }); v.part('round', x + 3, bz + 4, y + 29, 'white', { w: 4, d: 4, h: 3, free: true });
      v.part('round', x + 3.5, bz + 4.5, y + 32, 'brown', { w: 3, d: 3, h: 1, free: true }); v.part('dome', x + 4, bz + 5, y + 33, 'red', { w: 2, d: 2, h: 2, free: true });
    });
    v.set(x, y + 6, z + L - 1, 'tred'); v.set(x + W - 1, y + 6, z + L - 1, 'tred');
    // Promenade: Kinder in der Schlange mit Eis, Menütafel, Bank, Mülleimer, Strand mit Schirm und Ball
    figure(v, 4, 12, 2, 'yellow', 'blue', 'orange', 1); figure(v, 3, 15, 2, 'pink', 'dpink', 'black', 1); figure(v, 5, 9, 2, 'green', 'tan', 'brown', 1);
    v.box(3, 5, 1, 1, 2, 7, 'brown'); v.box(3, 4, 1, 3, 9, 6, 'black'); for (const [j, k, c] of [[4, 10, 'pink'], [5, 11, 'yellow'], [6, 12, 'white'], [5, 13, 'lime']]) v.set(3, k, j, c);
    bench(v, 1, 18, 2, 4, 'brown', 'dgray'); trashCan(v, 6, 2, 2);
    parasol(v, 20, 15, 1, 4, 'red', 'white', 6);
    v.part('dome', 21, 6, 1, 'yellow', { w: 2, d: 2, h: 2, free: true });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) v.set(19 + i, 1, 18 + j - 2, j % 2 ? 'white' : 'sky');
    v.smooth(19, 16, 3, 5, 1);
    tufts(v, [[23, 1], [23, 9], [9, 21]], 1, ['sgreen', 'lime']);
    return fin(v);
  } },
  { id: 'rennwagen', n: 'Rennwagen Blitz', o: 'Rennstrecke', f: 'Formel-Rennwagen erzeugen so viel Abtrieb, dass sie theoretisch an der Decke fahren könnten.', b() {
    const v = V(); v.box(0, 0, 16, 26, 0, 1, 'dgray'); v.smooth(0, 0, 16, 26, 0);
    for (let j = 0; j < 26; j++) for (const x of [0, 15]) v.set(x, 0, j, Math.floor(j / 2) % 2 ? 'red' : 'white');
    for (let i = 1; i < 15; i++) v.set(i, 0, 22, (i % 2) ? 'black' : 'white');
    for (let i = 1; i < 15; i++) v.set(i, 0, 23, (i % 2) ? 'white' : 'black');
    const x = 5, z = 3, W = 6, y = 1;
    v.sub('Fahrgestell', () => { axle(v, x, z + 3, y, W, 'silver', 'black', 2); axle(v, x, z + 14, y, W, 'silver', 'black', 3); });
    // Unterboden, Nase mit Frontflügel
    v.box(x + 1, z, W - 2, 17, y + 3, 1, 'black');
    v.box(x - 2, z, W + 4, 2, y + 4, 1, 'red'); v.box(x - 2, z, 1, 2, y + 5, 2, 'red'); v.box(x + W + 1, z, 1, 2, y + 5, 2, 'red');
    v.box(x + 2, z, 2, 6, y + 4, 2, 'red'); v.box(x + 2, z + 2, 2, 4, y + 6, 1, 'white');
    // Seitenkästen, Cockpit mit Fahrer und Halo, Airbox
    v.box(x, z + 6, W, 10, y + 4, 3, 'red'); v.box(x - 1, z + 8, 1, 5, y + 4, 2, 'red'); v.box(x + W, z + 8, 1, 5, y + 4, 2, 'red');
    v.box(x, z + 6, W, 10, y + 7, 1, 'red');
    v.box(x + 2, z + 7, 2, 3, y + 4, 4, null); v.box(x + 2, z + 8, 2, 1, y + 4, 1, 'black'); v.box(x + 2, z + 9, 2, 1, y + 4, 4, 'black'); // Cockpit mit Sitz
    v.box(x + 2, z + 10, 2, 3, y + 8, 3, 'red'); v.box(x + 2, z + 10, 2, 1, y + 10, 1, 'black');
    v.box(x + 1, z + 7, 1, 1, y + 8, 2, 'black'); v.box(x + 4, z + 7, 1, 1, y + 8, 2, 'black'); v.box(x + 1, z + 7, 4, 1, y + 10, 1, 'black');
    figure(v, x + 2, z + 8, y + 5, 'red', 'red', 'white', 2, { outfit: 6, hat: 2, seat: true });
    // Heckflügel auf Stützen
    v.box(x + 2, z + 14, 2, 3, y + 8, 6, 'red');
    v.box(x - 1, z + 15, W + 2, 2, y + 14, 1, 'black'); v.box(x - 1, z + 15, W + 2, 1, y + 15, 1, 'red'); v.box(x - 1, z + 15, 1, 2, y + 15, 2, 'red'); v.box(x + W, z + 15, 1, 2, y + 15, 2, 'red');
    v.set(x + 2, y + 4, z + 16, 'tred'); v.set(x + 3, y + 4, z + 16, 'tred');
    for (const xx of [x, x + W - 1]) v.set(xx, y + 6, z + 10, 'yellow');
    // Boxenschild, Streckenposten, Zielflagge
    for (let k = 0; k < 3; k++) v.part('round', 1, 12, 1 + k * 3, 'white', { w: 1, d: 1, h: 3, free: true }); v.box(1, 12, 1, 1, 10, 3, 'yellow');
    figure(v, 13, 18, 1, 'orange', 'orange', 'black', 1); v.part('flag', 13, 21, 1, 'black', { w: 1, d: 1, h: 12, free: true });
    v.part('rtile', 2, 3, 1, 'black', { w: 1, d: 1, h: 1, free: true }); v.part('rtile', 13, 2, 1, 'black', { w: 1, d: 1, h: 1, free: true });
    // Tribüne mit Dach und Fans in Teamfarben
    v.box(16, 0, 7, 26, 0, 1, 'lgray');
    v.sub('Tribüne', () => {
      for (let r = 0; r < 4; r++) v.box(17 + r, 1, 6 - r, 24, 1, 3 + r * 3, r % 2 ? 'dgray' : 'lgray');
      const fans = ['red', 'yellow', 'blue', 'white', 'red', 'orange', 'green'];
      for (let r = 0; r < 4; r++) for (let j = 2; j < 24; j += 2) if (HS(r, j) > 0.35) { v.part('round', 17 + r, j, 4 + r * 3, fans[(r + j) % fans.length], { w: 1, d: 1, h: 3, free: true }); v.part('round', 17 + r, j, 7 + r * 3, 'lyellow', { w: 1, d: 1, h: 1, free: true }); }
      for (const j of [0, 4, 8, 12, 16, 20, 25]) v.box(22, j, 1, 1, 13, 12, 'white');
      v.box(19, 0, 4, 26, 25, 1, 'red'); v.box(19, 1, 4, 24, 26, 1, 'white'); v.smooth(19, 1, 4, 24, 26);
    });
    return fin(v);
  } },
  { id: 'bagger', n: 'Bagger Max', o: 'Baustelle', f: 'Große Bagger können mit einer Schaufel über 20 Tonnen Erde bewegen.', b() {
    const v = V(); patch(v, 0, 0, 26, 24, 0, 'tan', 'dtan', 'brown', 7, 2.4);
    // Erdhaufen vorne
    terrain(v, 0, 0, 12, 7, 1, (i, j) => Math.max(0, Math.round(6 - Math.hypot(i - 6, j - 1.5) * 1.1 + vn(i / 2, j / 2, 3))), (i, j) => (HS(i, j) > 0.7 ? 'brown' : 'dtan'), ['dtan', 'brown']);
    const x = 5, z = 10;
    // Raupenketten
    for (const tx of [x, x + 8]) { v.box(tx, z, 3, 10, 1, 4, 'black'); for (let j = 0; j < 10; j += 2) v.set(tx + (tx === x ? 0 : 2), 2, z + j, 'dgray'); v.box(tx, z + 1, 3, 8, 5, 1, 'dgray'); }
    v.box(x + 3, z + 2, 5, 6, 3, 3, 'dgray');
    // Drehkranz und Oberwagen mit Kabine, Gegengewicht, Auspuff
    v.part('round', x + 2, z + 1, 6, 'dgray', { w: 7, d: 7, h: 1, free: true });
    v.box(x + 1, z + 1, 9, 9, 7, 6, 'yellow'); v.box(x + 1, z + 8, 9, 2, 13, 3, 'yellow'); v.box(x + 1, z + 9, 9, 1, 7, 6, 'dgray');
    v.walls(x + 1, z + 1, 4, 5, 13, 9, 'yellow', (i, j, k) => (k >= 1 && k <= 7 && !((i === 0 || i === 3) && (j === 0 || j === 4)) ? 'tclear' : 'yellow'));
    v.box(x + 1, z + 1, 4, 5, 22, 1, 'yellow'); v.smooth(x + 1, z + 1, 4, 5, 22);
    v.part('round', x + 2, z + 3, 23, 'orange', { w: 1, d: 1, h: 1, free: true }); v.part('dome', x + 2, z + 3, 24, 'torange', { w: 1, d: 1, h: 1, free: true });
    v.box(x + 8, z + 7, 1, 1, 16, 6, 'dgray');
    figure(v, x + 2, z + 3, seat(v, x + 2, z + 3, 13, 'black', 2, 4), 'orange', 'dblue', 'yellow', 2, { outfit: 6, hat: 2, seat: true });
    // Ausleger steigt nach vorne, Stiel geht hinunter zur Schaufel im Erdhaufen
    {
      for (let s = 0; s < 6; s++) v.box(x + 6, z + 1 - s, 2, 2, 13 + s * 3, 3, 'yellow');
      v.box(x + 6, z - 6, 2, 3, 31, 3, 'yellow');
      const top = topY(v, 7, 4);
      v.box(x + 6, z - 7, 2, 1, top, 3, 'dgray');
      for (let s = 0; ; s++) { const yy = top + 3 + s * 3; if (yy > 30) break; v.box(x + 6, z - 7, 2, 1, yy, 3, 'yellow'); }
      v.box(x + 6, z - 7, 2, 2, 31, 3, 'yellow');
    }
    // Baustelle: Absperrung, Kegel, Rohre, Arbeiter, Schild
    for (let i = 13; i < 22; i += 2) v.part('fence', i, 0, 1, i % 4 === 1 ? 'red' : 'white', { w: 2, d: 1, h: 3 });
    cone2(v, 15, 4, 1); cone2(v, 19, 5, 1); cone2(v, 17, 21, 1);
    figure(v, 2, 18, 1, 'yellow', 'dblue', 'none', 1); figure(v, 1, 9, 1, 'orange', 'dblue', 'yellow', 1);
    // Kipplaster wartet auf die nächste Schaufel
    const tx = 19, tz = 6;
    v.sub('Kipplaster', () => { axle(v, tx, tz + 2, 1, 5, 'silver', 'dgray', 1); axle(v, tx, tz + 10, 1, 5, 'silver', 'dgray', 1); axle(v, tx, tz + 13, 1, 5, 'silver', 'dgray', 1); });
    v.box(tx, tz, 5, 16, 4, 1, 'black');
    v.box(tx, tz, 5, 1, 5, 1, 'silver'); v.set(tx, 6, tz, 'tyellow'); v.set(tx + 4, 6, tz, 'tyellow');
    v.box(tx, tz + 1, 5, 4, 5, 4, 'orange'); v.box(tx, tz, 5, 1, 6, 3, 'orange');
    v.walls(tx, tz + 1, 5, 4, 9, 9, 'orange', (i, j, k) => (k >= 2 && k <= 6 && (j === 0 || ((i === 0 || i === 4) && j < 3)) && !(j === 0 && (i === 0 || i === 4)) ? 'tclear' : 'orange'));
    v.box(tx, tz + 1, 5, 4, 18, 1, 'orange'); v.part('round', tx + 2, tz + 2, 19, 'torange', { w: 1, d: 1, h: 1, free: true });
    v.box(tx, tz + 6, 5, 10, 5, 1, 'dgray');
    v.walls(tx, tz + 6, 5, 10, 6, 6, 'yellow', (i, j, k) => (k === 5 ? 'dgray' : 'yellow'));
    v.box(tx + 1, tz + 7, 3, 8, 6, 5, 'dtan');
    for (let i = 1; i < 4; i++) for (let j = 7; j < 15; j++) if (HS(i, j) > 0.4) v.box(tx + i, tz + j, 1, 1, 11, 1 + (HS(j, i) > 0.6 ? 1 : 0), HS(i * 2, j) > 0.5 ? 'brown' : 'dtan');
    figure(v, tx + 1, tz + 3, seat(v, tx + 1, tz + 3, 9, 'black', 1, 0), 'blue', 'dblue', 'yellow', 2, { seat: true, outfit: 6, hat: 2 });
    return fin(v);
  } },
  { id: 'lkw', n: 'Sattelzug', o: 'Autobahn A7', f: 'Ein Sattelzug darf in Deutschland 40 Tonnen wiegen und 16,5 Meter lang sein.', b() {
    const v = V(); road(v, 0, 0, 14, 44); v.box(14, 0, 4, 44, 0, 1, 'green'); for (let j = 0; j < 44; j++) v.set(14, 1, j, 'silver');
    for (let j = 0; j < 44; j += 6) { v.part('round', 16, j, 1, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('round', 16, j, 4, 'black', { w: 1, d: 1, h: 1, free: true }); }
    const x = 3, W = 8, y = 1;
    // Zugmaschine
    v.sub('Zugmaschine', () => { axle(v, x, 3, y, W, 'silver', 'dgray', 2); axle(v, x, 10, y, W, 'silver', 'dgray', 2); });
    v.box(x, 1, W, 12, y + 3, 1, 'black');
    v.box(x, 1, W, 1, y + 4, 1, 'silver'); v.box(x + 1, 1, W - 2, 1, y + 5, 3, 'dgray'); v.set(x, y + 5, 1, 'tyellow'); v.set(x + W - 1, y + 5, 1, 'tyellow');
    v.box(x, 2, W, 5, y + 4, 4, 'blue'); v.box(x, 1, 1, 1, y + 5, 3, 'blue'); v.box(x + W - 1, 1, 1, 1, y + 5, 3, 'blue');
    v.walls(x, 1, W, 6, y + 8, 12, 'blue', (i, j, k) => (k >= 3 && k <= 9 && (j === 0 || (j < 4 && (i === 0 || i === W - 1))) && !(j === 0 && (i === 0 || i === W - 1)) ? 'tclear' : k === 10 ? 'white' : 'blue'));
    v.box(x + 1, 2, W - 2, 4, y + 8, 1, 'black');
    v.box(x, 1, W, 6, y + 20, 1, 'blue'); v.box(x + 1, 2, W - 2, 3, y + 21, 3, 'blue'); v.smooth(x + 1, 2, W - 2, 3, y + 23);
    v.box(x + 1, 1, W - 2, 1, y + 21, 1, 'tyellow');
    for (const xx of [x - 1, x + W]) v.box(xx, 2, 1, 1, y + 13, 3, 'black');
    v.box(x, 7, 2, 2, y + 4, 9, 'silver'); v.box(x + W - 1, 7, 1, 1, y + 4, 18, 'silver');
    v.box(x + 2, 8, 4, 4, y + 4, 1, 'dgray');
    figure(v, x + 1, 3, seat(v, x + 1, 3, y + 9, 'dgray', 2, 6), 'white', 'dblue', 'black', 2, { seat: true, outfit: 1, acc: 'blue', hat: 1 });
    { const sy = seat(v, x + 4, 3, y + 9, 'dgray', 2, 6); v.part('round', x + 4, 3, sy, 'tan', { w: 1, d: 1, h: 2, free: true }); }
    // Auflieger mit Plane, drei Achsen, Stützbeine
    v.sub('Auflieger', () => {
      for (const za of [33, 36, 39]) axle(v, x, za, y, W, 'silver', 'dgray', 2);
      v.box(x, 31, W, 11, y + 3, 1, 'dgray');
      v.box(x + 1, 16, 1, 1, 1, 5, 'dgray'); v.box(x + W - 2, 16, 1, 1, 1, 5, 'dgray');
      v.box(x, 10, W, 32, y + 5, 1, 'dgray');
      v.box(x + 2, 31, 4, 1, y + 4, 1, 'dgray');
      v.walls(x, 10, W, 32, y + 6, 18, 'white', (i, j, k) => (k === 17 ? 'lgray' : (i === 0 || i === W - 1) && k >= 6 && k <= 11 && j > 2 && j < 29 ? (k === 6 || k === 11 ? 'red' : 'white') : 'white'));
      v.box(x + 1, 11, W - 2, 30, y + 6, 1, 'dgray');
      v.box(x, 10, W, 32, y + 24, 1, 'lgray'); v.smooth(x, 10, W, 32, y + 24);
      v.set(x, y + 6, 41, 'tred'); v.set(x + W - 1, y + 6, 41, 'tred');
    });
    v.box(x + 2, 9, 4, 3, y + 4, 1, 'dgray');
    figure(v, 15, 20, 1, 'orange', 'dblue', 'none', 1);
    return fin(v);
  } },
];

/* ================= Serie: Eisenbahn ================= */
/** Puffer an beiden Enden eines Wagens */
function buffers(v, x, z0, z1, y) { for (const xx of [x + 1, x + 6]) { const c = v.get(xx, y, z0) || 'black'; v.set(xx, y, z0 - 1, c); v.set(xx, y, z1 + 1, v.get(xx, y, z1) || 'black'); } }
const bahn = [
  { id: 'dampflok', n: 'Dampflok 01', o: 'Museumsbahn', f: 'Die Baureihe 01 fuhr ab 1926 Schnellzüge mit bis zu 130 km/h – angetrieben von Kohle und Wasserdampf.', b() {
    const v = V(); meadow(v, 0, 0, 18, 34, 0, 21); const x = 4; track(v, x, 0, 34);
    const y = 4;
    v.sub('Fahrwerk', () => { for (const za of [3, 7, 10, 13, 16]) wheelset(v, x, za, 3, 'red'); for (const za of [23, 27]) wheelset(v, x, za, 3, 'red'); });
    // roter Rahmen mit Pufferbohle, schwarzer Umlauf (breiter), Windleitbleche
    v.box(x + 1, 1, 6, 19, y + 4, 1, 'red');
    v.box(x + 1, 2, 6, 18, y + 5, 1, 'black');
    v.box(x, 2, 8, 12, y + 6, 1, 'black'); for (let j = 2; j < 14; j++) { v.set(x, y + 6, j, j % 3 ? 'black' : 'silver'); v.set(x + 7, y + 6, j, j % 3 ? 'black' : 'silver'); }
    v.box(x, 2, 1, 4, y + 7, 9, 'black'); v.box(x + 7, 2, 1, 4, y + 7, 9, 'black');
    // runder Kessel mit Messingringen, Rauchkammer mit Tür und Lampen
    const cy = (y + 7) * 0.4 + 2.5;
    discZ(v, 3, 11, cy, x + 4, 2.7, 'black', (r, j) => (j === 3 || j === 7 ? 'gold' : 'black'));
    discZ(v, 2, 1, cy, x + 4, 2.7, 'dgray', (r) => (r < 0.35 ? 'silver' : 'dgray'));
    v.part('round', x + 1, 1, y + 5, 'tyellow', { w: 1, d: 1, h: 1, free: true }); v.part('round', x + 6, 1, y + 5, 'tyellow', { w: 1, d: 1, h: 1, free: true }); v.part('round', x + 3, 1, y + 5, 'tyellow', { w: 1, d: 1, h: 1, free: true });
    // Schornstein mit Dampfwolke, Dampfdom, Sanddom, Pfeife
    const ky = topY(v, x + 3, 5), ky2 = topY(v, x + 3, 9);
    v.part('round', x + 3, 4, ky, 'black', { w: 2, d: 2, h: 3, free: true }); v.part('round', x + 3, 4, ky + 3, 'dgray', { w: 2, d: 2, h: 1, free: true });
    v.sub('Dampf', () => {
      v.part('round', x + 3, 4, ky + 4, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('round', x + 2, 3, ky + 7, 'lgray', { w: 4, d: 4, h: 3, free: true });
      v.part('round', x + 2.5, 3.5, ky + 10, 'white', { w: 3, d: 3, h: 3, free: true }); v.part('dome', x + 3, 4, ky + 13, 'white', { w: 2, d: 2, h: 2, free: true });
    });
    v.part('dome', x + 3, 8, ky2, 'black', { w: 2, d: 2, h: 2, free: true }); v.part('dome', x + 3, 11, ky2, 'gold', { w: 2, d: 2, h: 2, free: true });
    v.part('round', x + 4, 13, ky2, 'gold', { w: 1, d: 1, h: 2, free: true }); v.part('cone', x + 4, 13, ky2 + 2, 'gold', { w: 1, d: 1, h: 1, free: true });
    // Führerhaus mit Fenstern und Dach
    v.walls(x + 1, 14, 6, 6, y + 6, 11, 'black', (i, j, k) => (k >= 4 && k <= 7 && ((j === 0 && i > 0 && i < 5 && i !== 2 && i !== 3) || ((i === 0 || i === 5) && j > 0 && j < 4)) ? 'tclear' : k === 2 ? 'red' : 'black'));
    v.box(x, 13, 8, 8, y + 17, 1, 'black'); v.box(x + 1, 14, 6, 6, y + 18, 1, 'dred'); v.smooth(x + 1, 14, 6, 6, y + 18);
    figure(v, x + 3, 17, y + 6, 'dblue', 'dblue', 'dblue', 2, { outfit: 1, hat: 1, acc: 'red' });
    // Tender mit Kohle und Wasserkasten
    v.box(x + 1, 21, 6, 10, y + 4, 1, 'red'); v.walls(x + 1, 21, 6, 10, y + 5, 8, 'black', (i, j, k) => (k === 7 ? 'red' : k === 2 ? 'red' : 'black'));
    v.box(x + 2, 22, 4, 8, y + 5, 8, 'black');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) v.box(x + 2 + i, 22 + j, 1, 1, y + 13, HS(i, j) > 0.5 ? 2 : 1, HS(i, j, 1) > 0.6 ? 'dgray' : 'black');
    // Bahnsteig mit Wasserkran, Lokführer, Laterne, Kohlen
    v.box(13, 4, 5, 26, 1, 3, 'lgray'); v.box(13, 4, 1, 26, 4, 1, 'white'); patch(v, 14, 4, 4, 26, 4, 'lgray', 'dgray', 'lgray', 3, 1.4);
    for (let k = 0; k < 5; k++) v.part('round', 15, 20, 5 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true }); v.box(12, 20, 4, 1, 20, 1, 'dgray'); v.box(12, 20, 1, 1, 18, 2, 'dgray');
    figure(v, 14, 10, 5, 'dblue', 'black', 'white', 1); lampPost(v, 16, 28, 5, 'dgreen', 12); lampPost(v, 16, 6, 5, 'dgreen', 12);
    bench(v, 15, 13, 5, 3, 'brown', 'black');
    return fin(v);
  } },
  { id: 'personenwagen', n: 'Personenwagen', o: 'Museumsbahn', f: 'Früher gab es in Zügen drei, manchmal sogar vier Wagenklassen.', b() {
    const v = V(); meadow(v, 0, 0, 16, 30, 0, 22); const x = 4; track(v, x, 0, 30);
    const y = 4;
    v.sub('Drehgestelle', () => { for (const za of [3, 6, 21, 24]) wheelset(v, x, za, 3, 'dgray'); });
    v.box(x + 1, 2, 6, 26, y + 4, 1, 'black');
    // Wagenkasten dunkelgrün mit Fensterband, Zierleiste, Türen an den Enden
    v.walls(x + 1, 2, 6, 26, y + 5, 11, 'dgreen', (i, j, k) => {
      if (k === 0) return 'dgreen';
      if (j === 0 || j === 25) return k >= 1 && k <= 8 && i >= 2 && i <= 3 ? 'dbrown' : 'dgreen';
      if ((j >= 1 && j <= 2) || (j >= 23 && j <= 24)) return k >= 4 && k <= 7 && (i === 0 || i === 5) ? 'tclear' : 'dgreen';
      if (k >= 4 && k <= 7 && j % 3 !== 0) return 'tyellow';
      if (k === 3 || k === 8) return 'gold';
      return 'dgreen';
    });
    v.box(x + 2, 3, 4, 24, y + 5, 1, 'dgreen');
    for (let j = 4; j < 24; j += 3) { v.box(x + 2, j, 1, 2, y + 6, 2, 'red'); v.box(x + 5, j, 1, 2, y + 6, 2, 'red'); }
    // gewölbtes Dach
    v.box(x + 1, 2, 6, 26, y + 16, 1, 'lgray');
    for (let j = 2; j < 28; j++) { v.part('slope', x + 1, j, y + 17, 'lgray', { w: 1, d: 2, r: 3 }); v.part('slope', x + 5, j, y + 17, 'lgray', { w: 1, d: 2, r: 1 }); }
    v.box(x + 3, 2, 2, 26, y + 17, 1, 'lgray'); v.smooth(x + 3, 2, 2, 26, y + 17);
    for (const j of [6, 14, 22]) v.part('round', x + 3, j, y + 18, 'dgray', { w: 2, d: 2, h: 1, free: true });
    figure(v, x + 2, 9, y + 6, 'red', 'dblue', 'yellow'); figure(v, x + 3, 17, y + 6, 'white', 'black', 'black');
    // Bahnsteig mit Bank und Laterne
    v.box(13, 2, 3, 26, 1, 4, 'lgray'); v.box(13, 2, 1, 26, 5, 1, 'white');
    bench(v, 14, 10, 5, 2, 'dgreen', 'black'); lampPost(v, 14, 4, 5, 'dgreen', 12); lampPost(v, 14, 24, 5, 'dgreen', 12);
    figure(v, 14, 16, 5, 'blue', 'dblue', 'brown', 1); v.part('crate', 15, 19, 5, 'brown', { w: 1, d: 1, h: 2, free: true });
    return fin(v);
  } },
  { id: 'gueterwagen', n: 'Holzwagen', o: 'Güterbahnhof', f: 'Holz wird oft mit dem Zug transportiert – ein Wagen trägt so viel wie drei Lastwagen.', b() {
    const v = V(); patch(v, 0, 0, 18, 30, 0, 'tan', 'dtan', 'green', 23); const x = 4; track(v, x, 0, 30);
    const y = 4;
    v.sub('Drehgestelle', () => { for (const za of [3, 6, 21, 24]) wheelset(v, x, za, 3, 'dgray'); });
    v.box(x + 1, 2, 6, 26, y + 4, 1, 'dbrown'); v.box(x + 1, 2, 6, 26, y + 5, 1, 'brown');
    // Rungen und Stämme (liegende Zylinder mit hellen Schnittflächen)
    for (const j of [3, 9, 15, 21, 26]) for (const xx of [x + 1, x + 6]) v.box(xx, j, 1, 1, y + 6, 12, 'dgray');
    for (const [cx, cy, r] of [[x + 2.5, 0, 1], [x + 5.5, 0, 1], [x + 4, 1.6, 1]]) {
      const wy = (y + 6) * 0.4 + 1 + cy;
      discZ(v, 3, 24, wy, cx, r + 0.02, 'brown', (rr) => (rr > 0.7 ? 'dbrown' : 'brown'));
      discZ(v, 2, 1, wy, cx, r + 0.02, 'tan'); discZ(v, 27, 1, wy, cx, r + 0.02, 'tan');
    }
    // Holzlager mit Stapel, Kran-Arbeiter, Tannen
    for (let s = 0; s < 3; s++) discZ(v, 2, 10, 0.4 + 1 + s * 0, 14 + s * 0, 0.9, 'brown');
    v.box(13, 2, 4, 10, 1, 1, 'dbrown'); discZ(v, 2, 10, 1.3, 14, 0.9, 'brown', (rr) => (rr > 0.7 ? 'dbrown' : 'brown')); discZ(v, 2, 10, 1.3, 16, 0.9, 'brown', (rr) => (rr > 0.7 ? 'dbrown' : 'brown'));
    figure(v, 14, 15, 1, 'orange', 'dblue', 'yellow'); figure(v, 1, 8, 1, 'red', 'dblue', 'black', 3);
    tree2(v, 15, 24, 1, { trunk: 2, r: 1.7, leaf: ['dgreen', 'dgreen', 'green'] }); tree2(v, 1, 25, 1, { trunk: 2, r: 1.5, leaf: ['dgreen', 'dgreen', 'green'] });
    return fin(v);
  } },
  { id: 'kesselwagen', n: 'Kesselwagen', o: 'Güterbahnhof', f: 'Kesselwagen transportieren Flüssigkeiten wie Milch, Öl oder Saft.', b() {
    const v = V(); patch(v, 0, 0, 18, 30, 0, 'lgray', 'dgray', 'tan', 24, 2); const x = 4; track(v, x, 0, 30);
    const y = 4;
    v.sub('Drehgestelle', () => { for (const za of [3, 6, 21, 24]) wheelset(v, x, za, 3, 'dgray'); });
    v.box(x + 1, 1, 6, 28, y + 4, 1, 'black');
    for (const zz of [5, 22]) v.box(x + 2, zz, 4, 2, y + 5, 1, 'black');
    // Kessel: runder Zylinder mit gewölbten Enden, roter Bauchbinde und Schweißnähten
    const cy = (y + 6) * 0.4 + 2.5;
    discZ(v, 4, 20, cy, x + 4, 2.9, 'silver', (r, j) => (j === 9 || j === 10 ? 'red' : j === 4 || j === 15 ? 'lgray' : 'silver'));
    discZ(v, 3, 1, cy, x + 4, 2.4, 'lgray'); discZ(v, 24, 1, cy, x + 4, 2.4, 'lgray');
    discZ(v, 2, 1, cy, x + 4, 1.6, 'dgray'); discZ(v, 25, 1, cy, x + 4, 1.6, 'dgray');
    // Dom mit Laufsteg und Geländer, Gefahrgut-Tafel
    const ty = topY(v, x + 3, 13);
    v.box(x + 1, 11, 6, 6, ty, 1, 'dgray');
    for (const [fx, fz, r] of [[x + 1, 11, 0], [x + 1, 16, 0], [x + 1, 11, 1], [x + 6, 11, 1]]) { if (r) { v.part('fence', fx, fz + 1, ty + 1, 'yellow', { w: 2, d: 1, h: 3, r: 1 }); v.part('fence', fx, fz + 3, ty + 1, 'yellow', { w: 2, d: 1, h: 3, r: 1 }); } else { v.part('fence', fx, fz, ty + 1, 'yellow', { w: 2, d: 1, h: 3 }); v.part('fence', fx + 4, fz, ty + 1, 'yellow', { w: 2, d: 1, h: 3 }); } }
    v.part('round', x + 3, 13, ty + 1, 'lgray', { w: 2, d: 2, h: 3, free: true }); v.part('round', x + 3, 13, ty + 4, 'dgray', { w: 2, d: 2, h: 1, free: true });
    for (let k = 0; k < 3; k++) v.set(x + 1, y + 6 + k, 12, k === 1 ? 'orange' : 'white');
    // Endbühnen mit Geländer und Handbremsrad
    for (const zz of [1, 28]) { v.part('fence', x + 1, zz, y + 5, 'white', { w: 2, d: 1, h: 3 }); v.part('fence', x + 5, zz, y + 5, 'white', { w: 2, d: 1, h: 3 }); }
    v.part('round', x + 3, 28, y + 5, 'black', { w: 2, d: 1, h: 1, free: true });
    v.part('ladder', x + 0.6, 14, y + 5, 'dgray', { h: 9, free: true, r: 1 });
    // Abfüllanlage mit Brücke, Rohr, Treppe; Arbeiter, Fässer
    v.box(13, 9, 3, 4, 1, 17, 'dgray'); v.box(11, 10, 5, 2, 18, 1, 'yellow'); v.box(10, 11, 2, 1, 17, 1, 'silver'); v.box(10, 11, 1, 1, 14, 3, 'silver');
    for (let s = 0; s < 6; s++) v.box(13, 13 + s, 3, 1, 1, 17 - s * 3, 'lgray');
    v.part('fence', 13, 10, 19, 'yellow', { w: 2, d: 1, h: 3 });
    figure(v, 14, 10, 19, 'orange', 'dblue', 'none', 1); figure(v, 15, 22, 1, 'orange', 'dblue', 'none', 1);
    for (const [bx, bz, c] of [[15, 3, 'blue'], [16, 4, 'red'], [15, 4, 'blue'], [16, 3, 'yellow']]) v.part('barrel', bx, bz, 1, c, { w: 1, d: 1, h: 3, free: true });
    cone2(v, 13, 27, 1);
    return fin(v);
  } },
  { id: 'bahnhof', n: 'Kleiner Bahnhof', o: 'Bahnhof Boostedt', f: 'Viele kleine Bahnhöfe auf dem Land haben noch ihr altes Empfangsgebäude aus Backstein.', b() {
    const v = V(); meadow(v, 0, 0, 34, 24, 0, 25); track(v, 0, 0, 34, 8);
    // Gleis liegt quer (entlang x): Schwellen/Schienen neu legen
    for (let i = 0; i < 34; i++) for (let j = 0; j < 8; j++) { v.set(i, 1, j, null); v.set(i, 2, j, null); v.set(i, 0, j, HS(i, j, 3) > 0.7 ? 'lgray' : 'dgray'); }
    for (let i = 0; i < 34; i += 2) v.box(i, 0, 1, 8, 1, 1, 'dbrown');
    v.box(0, 2, 34, 1, 2, 1, 'silver'); v.box(0, 5, 34, 1, 2, 1, 'silver');
    // Bahnsteig mit weißer Kante
    v.box(0, 8, 34, 6, 1, 3, 'lgray'); v.box(0, 8, 34, 1, 4, 1, 'white'); patch(v, 0, 9, 34, 5, 4, 'lgray', 'dgray', 'lgray', 3, 1.2);
    // Empfangsgebäude aus Backstein mit Sprossenfenstern, Uhr, Walmdach
    const bx = 8, bz = 14;
    v.box(bx, bz, 18, 8, 1, 4, 'dgray');
    v.walls(bx, bz, 18, 8, 5, 12, 'red', (i, j, k) => (k === 11 || ((i === 0 || i === 17) && (j === 0 || j === 7)) ? 'white' : (i + k) % 6 === 0 && k % 3 === 1 ? 'dred' : 'red'));
    for (const i of [2, 5, 11, 14]) v.part('window', bx + i, bz, 7, 'white', { w: 2, d: 1, h: 6, c2: 'tclear' });
    v.part('door', bx + 8, bz, 5, 'dgreen', { w: 2, d: 1, h: 9, c2: 'white' });
    v.box(bx - 1, bz - 1, 20, 10, 17, 1, 'white');
    v.sub('Dach', () => v.hip(bx - 1, bz - 1, 20, 10, 18, 'dgray'));
    v.box(bx + 8, bz, 2, 1, 14, 2, 'white'); v.set(bx + 8, 15, bz, 'black');
    // Bahnsteigdach auf Säulen
    for (const i of [1, 6, 11, 16, 21, 26, 31]) for (let k = 0; k < 4; k++) v.part('round', i, 11, 5 + k * 3, 'dgreen', { w: 1, d: 1, h: 3, free: true });
    v.box(1, 9, 31, 4, 17, 1, 'dgreen'); v.box(1, 9, 31, 1, 18, 1, 'white');
    // Ausstattung: Bänke, Uhr, Laternen, Gepäck, Reisende, Fahrkartenautomat
    bench(v, 4, 12, 4, 3, 'brown', 'black'); bench(v, 26, 12, 4, 3, 'brown', 'black');
    v.box(20, 12, 1, 1, 4, 6, 'red'); v.box(20, 12, 1, 1, 10, 1, 'black');
    figure(v, 12, 10, 4, 'red', 'dblue', 'brown'); figure(v, 17, 9, 4, 'yellow', 'black', 'black', 3); figure(v, 28, 10, 4, 'dblue', 'dblue', 'red', 2, { outfit: 1, hat: 1, acc: 'red' });
    v.part('crate', 14, 10, 5, 'brown', { w: 1, d: 1, h: 2, free: true });
    tree2(v, 1, 19, 1, { trunk: 3, r: 2.2 }); tree2(v, 30, 19, 1, { trunk: 3, r: 2.2 });
    blooms(v, [[5, 22], [6, 22], [27, 22], [28, 22], [4, 15], [29, 15]], 1, ['red', 'yellow', 'pink']);
    for (let i = 8; i < 26; i += 2) v.part('fence', i, 23, 1, 'white', { w: 2, d: 1, h: 3 });
    return fin(v);
  } },
  { id: 'signal', n: 'Signal & Schranke', o: 'Bahnübergang', f: 'Andreaskreuze an Bahnübergängen bedeuten: Der Zug hat immer Vorfahrt!', b() {
    const v = V(); meadow(v, 0, 0, 24, 24, 0, 26);
    track(v, 8, 0, 24, 8);
    // Straße quer über das Gleis (Bahnübergang mit Gummiplatten)
    for (let i = 0; i < 24; i++) for (let j = 9; j < 15; j++) { if (i >= 8 && i < 16) { v.set(i, 1, j, 'black'); v.set(i, 2, j, null); } else v.set(i, 0, j, j === 12 && i % 3 ? 'white' : 'dgray'); }
    v.box(10, 9, 1, 6, 2, 1, 'silver'); v.box(13, 9, 1, 6, 2, 1, 'silver');
    // Schranken (rot-weiß, unten) mit Antrieb, Andreaskreuze, Blinklichter
    for (const [px, pz, dir] of [[6, 8, 1], [17, 15, -1]]) {
      v.box(px, pz, 1, 1, 1, 6, 'lgray');
      for (let i = 0; i < 6; i++) { v.box(px - i * dir, pz, 1, 1, 7, 1, 'white'); if (i % 2) v.box(px - i * dir, pz, 1, 1, 8, 1, 'red'); }
      for (let k = 0; k < 4; k++) v.part('round', px + dir * 0, pz - dir, 1 + k * 3, 'white', { w: 1, d: 1, h: 3, free: true });
      v.box(px, pz - dir, 1, 1, 13, 2, 'black'); v.set(px, 13, pz - dir, 'tred');
      v.box(px - 1, pz - dir, 3, 1, 15, 1, 'red'); v.box(px, pz - dir, 1, 1, 16, 1, 'white'); v.box(px - 1, pz - dir, 3, 1, 17, 1, 'red');
    }
    // Lichtsignal am Gleis
    for (let k = 0; k < 6; k++) v.part('round', 17, 3, 1 + k * 3, 'lgray', { w: 1, d: 1, h: 3, free: true });
    v.box(16, 3, 3, 1, 19, 1, 'black'); v.box(17, 3, 1, 1, 20, 6, 'black'); v.set(17, 21, 3, 'tgreen'); v.set(17, 23, 3, 'tred'); v.box(17, 3, 1, 1, 26, 1, 'black');
    // Stellwerk-Häuschen, wartendes Auto, Radfahrer
    v.box(18, 18, 5, 5, 1, 1, 'dgray'); v.walls(18, 18, 5, 5, 2, 8, 'tan', (i, j, k) => (k >= 3 && k <= 5 && i > 0 && i < 4 && j === 0 ? 'tclear' : 'tan'));
    v.box(17, 17, 7, 7, 10, 1, 'dred'); v.box(18, 18, 5, 5, 11, 1, 'dred');
    const r = sedan(v, 1, 15, 1, 5, 8, 'blue', { axles: [16, 20], cab0: 3, cab1: 6, hub: 'lgray', ws: 0 });
    figure(v, 20, 6, 1, 'green', 'dblue', 'brown', 1);
    tree2(v, 2, 3, 1, { trunk: 3, r: 2 }); tree2(v, 21, 1, 1, { trunk: 2, r: 1.6 });
    tufts(v, [[0, 22], [6, 20], [23, 15], [5, 7]], 1);
    // Rangierlok wartet vor dem roten Signal
    v.sub('Lok', () => { wheelset(v, 8, 17, 3, 'dgray'); wheelset(v, 8, 21, 3, 'dgray'); });
    v.box(9, 16, 6, 8, 8, 1, 'black');
    v.box(9, 16, 6, 3, 9, 5, 'red'); v.box(10, 16, 4, 1, 10, 1, 'tyellow'); v.set(9, 10, 16, 'white'); v.set(14, 10, 16, 'white');
    v.box(9, 16, 6, 3, 14, 1, 'dgray');
    v.walls(9, 19, 6, 5, 9, 10, 'red', (i, j, k) => (k >= 5 && k <= 7 && (j === 0 || i === 0 || i === 5) && !((i === 0 || i === 5) && (j === 0 || j === 4)) ? 'tclear' : k === 2 ? 'yellow' : 'red'));
    v.box(8, 18, 8, 7, 19, 1, 'white'); v.box(9, 19, 6, 5, 20, 1, 'red'); v.smooth(9, 19, 6, 5, 20);
    figure(v, 11, 21, 9, 'orange', 'dblue', 'black', 2);
    return fin(v);
  } },
  { id: 'ice', n: 'Hochgeschwindigkeitszug', o: 'Hamburg – München', f: 'Hochgeschwindigkeitszüge fahren in Deutschland bis zu 300 km/h schnell.', b() {
    const v = V(); meadow(v, 0, 0, 16, 48, 0, 27); const x = 4; track(v, x, 0, 48);
    const y = 4;
    v.sub('Drehgestelle', () => { for (const za of [5, 8, 18, 21, 27, 30, 40, 43]) wheelset(v, x, za, 3, 'dgray'); });
    // Triebkopf mit schräger Nase, Wagen mit Fensterband und rotem Streifen
    v.box(x + 1, 2, 6, 44, y + 4, 1, 'lgray');
    v.walls(x + 1, 6, 6, 40, y + 5, 10, 'white', (i, j, k) => {
      if (k === 2) return 'red';
      if (k >= 5 && k <= 7 && (i === 0 || i === 5) && j % 20 !== 0 && j % 20 !== 19 && j > 6) return 'dgray';
      if ((j === 19 || j === 20) && k >= 1 && k <= 8 && (i === 0 || i === 5)) return k === 2 ? 'red' : 'lgray';
      return 'white';
    });
    v.box(x + 2, 7, 4, 38, y + 5, 1, 'white');
    for (let j = 7; j < 45; j += 2) if (j > 13) { v.box(x + 2, j, 1, 1, y + 6, 2, 'dblue'); v.box(x + 5, j, 1, 1, y + 6, 2, 'dblue'); }
    v.box(x + 1, 6, 6, 40, y + 15, 1, 'white'); v.smooth(x + 1, 6, 6, 40, y + 15);
    // Nase: abgestufte Platten und Dachsteine
    v.box(x + 1, 2, 6, 4, y + 5, 3, 'white'); v.box(x + 1, 2, 6, 1, y + 6, 1, 'red'); v.set(x + 1, y + 7, 2, 'tyellow'); v.set(x + 6, y + 7, 2, 'tyellow');
    for (let i = 0; i < 6; i++) { v.part('slope', x + 1 + i, 2, y + 8, 'white', { w: 1, d: 2, r: 0 }); v.part('slope', x + 1 + i, 4, y + 11, 'dgray', { w: 1, d: 2, r: 0 }); }
    v.box(x + 1, 4, 6, 2, y + 8, 3, 'white');
    v.box(x + 1, 46, 6, 1, y + 5, 10, 'white');
    v.box(x + 3, 30, 2, 2, y + 16, 1, 'dgray'); v.box(x + 3, 31, 1, 1, y + 17, 2, 'dgray'); v.box(x + 2, 31, 4, 1, y + 19, 1, 'dgray');
    figure(v, x + 3, 7, y + 6, 'dblue', 'dblue', 'red', 2, { outfit: 1, hat: 1, acc: 'red' });
    // Bahnsteig mit Anzeiger und Reisenden
    v.box(13, 6, 3, 38, 1, 4, 'lgray'); v.box(13, 6, 1, 38, 5, 1, 'white');
    for (const j of [12, 34]) { for (let k = 0; k < 3; k++) v.part('round', 14, j, 5 + k * 3, 'dgray', { w: 1, d: 1, h: 3, free: true }); v.box(14, j - 1, 1, 3, 14, 2, 'dblue'); v.set(14, 15, j, 'white'); }
    figure(v, 14, 18, 5, 'yellow', 'dblue', 'brown', 1); figure(v, 14, 25, 5, 'dgray', 'black', 'black', 1); v.part('crate', 15, 26, 5, 'red', { w: 1, d: 1, h: 2, free: true });
    return fin(v);
  } },
];

/* ================= Serie: Gemütliche Zimmer ================= */
const STRIPE = (c1, c2) => (i, k, w) => (i % 3 === 0 ? c2 : c1);
/** Fenster in der Rückwand mit Vorhängen (Rückwand bei z = D-1) */
function roomWindow(v, x, y, z, w, h, curtain) {
  for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) v.set(x + i, y + k, z, i === 0 || i === w - 1 || k === 0 || k === h - 1 ? 'white' : i === Math.floor(w / 2) ? 'white' : 'tblue');
  if (curtain) for (let k = 0; k < h + 1; k++) { v.set(x - 1, y + k - 1, z, curtain); v.set(x + w, y + k - 1, z, curtain); }
  return v;
}
const zimmer = [
  { id: 'schreibtisch', n: 'Schreibtisch-Ecke', o: 'Mein Zimmer', f: 'Grünpflanzen am Schreibtisch sollen nachweislich die Konzentration verbessern.', b() {
    const v = V(); room(v, 16, 14, 24, { wall: 'sky', wall2: 'white', pattern: STRIPE('sky', 'white') });
    roomWindow(v, 2, 9, 13, 6, 9, 'yellow');
    picture(v, 15, 10, 4, 1, 1, 'white', 'white'); for (let j = 3; j < 9; j++) for (let k = 12; k < 18; k++) v.set(15, k, j, j === 3 || j === 8 || k === 12 || k === 17 ? 'brown' : (j + k) % 3 === 0 ? 'red' : (j + k) % 3 === 1 ? 'yellow' : 'tan');
    // Schreibtisch mit Schubladen-Container
    const dx = 5, dz = 9;
    v.box(dx, dz, 1, 4, 1, 8, 'dbrown'); v.box(dx + 8, dz, 3, 4, 1, 8, 'white'); for (const k of [2, 5]) v.box(dx + 8, dz - 0, 3, 1, k, 1, 'lgray');
    v.box(dx, dz - 1, 11, 5, 9, 1, 'nougat'); v.smooth(dx, dz - 1, 11, 5, 9);
    // Monitor, Tastatur, Maus, Lampe, Becher
    v.box(dx + 4, dz + 2, 2, 1, 10, 2, 'dgray'); v.box(dx + 2, dz + 2, 6, 1, 12, 6, 'black'); v.box(dx + 3, dz + 2, 4, 1, 13, 4, 'tblue');
    v.box(dx + 3, dz, 4, 1, 10, 1, 'lgray'); v.smooth(dx + 3, dz, 4, 1, 10); v.part('round', dx + 8, dz, 10, 'white', { w: 1, d: 1, h: 1, free: true });
    v.part('roomlamp', dx, dz + 2, 10, 'black', { w: 1, d: 1, h: 5, c2: 'yellow', free: true });
    v.part('round', dx + 9, dz + 2, 10, 'red', { w: 1, d: 1, h: 2, free: true }); v.part('plant', dx + 10, dz + 3, 10, 'green', { w: 1, d: 1, h: 2, free: true });
    // Bürostuhl auf Rollen
    v.part('round', 8, 4, 1, 'black', { w: 3, d: 3, h: 1, free: true }); v.part('round', 9, 5, 2, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.box(8, 4, 3, 3, 5, 1, 'red'); v.box(8, 4, 3, 3, 6, 1, 'red'); v.box(8, 7, 3, 1, 5, 9, 'red');
    // Regal mit Büchern, Globus, Teppich, Pflanze, Papierkorb
    v.box(13, 1, 2, 5, 1, 1, 'white'); for (const k of [1, 7, 13]) v.box(13, 1, 2, 5, k, 1, 'white');
    v.box(14, 1, 1, 5, 2, 17, 'white'); v.box(13, 1, 2, 1, 2, 12, 'white'); v.box(13, 5, 2, 1, 2, 12, 'white');
    for (let j = 2; j < 5; j++) { v.box(13, j, 1, 1, 2, 4 + (j % 2), ['red', 'blue', 'green'][j % 3]); v.box(13, j, 1, 1, 8, 3 + (j % 2), ['yellow', 'purple', 'orange'][j % 3]); }
    v.part('round', 13, 3, 14, 'dgray', { w: 1, d: 1, h: 1, free: true }); v.part('dome', 13, 3, 15, 'blue', { w: 1, d: 1, h: 2, free: true });
    rug(v, 2, 1, 9, 6, 'lav', 'purple');
    pot(v, 1, 11, 1); v.part('round', 3, 9, 1, 'dgray', { w: 1, d: 1, h: 2, free: true });
    figure(v, 1, 3, 1, 'green', 'dblue', 'orange', 1);
    return fin(v);
  } },
  { id: 'buecher', n: 'Bücherregal', o: 'Leseecke', f: 'Die größte Bibliothek der Welt ist die Library of Congress in Washington mit über 170 Millionen Medien.', b() {
    const v = V(); room(v, 16, 14, 26, { wall: 'sgreen', wall2: 'sgreen', floor: ['dbrown', 'brown', 'dbrown'] });
    // großes Regal an der Rückwand, bunte Bücher in verschiedenen Höhen
    const x0 = 1, z0 = 11;
    v.box(x0, z0, 10, 2, 1, 1, 'dbrown');
    for (const xx of [x0, x0 + 9]) v.box(xx, z0, 1, 2, 2, 24, 'brown');
    const cols = ['red', 'blue', 'dgreen', 'yellow', 'dred', 'white', 'orange', 'purple', 'dblue', 'tan', 'teal', 'black'];
    for (const sy of [2, 8, 14, 20]) {
      v.box(x0 + 1, z0, 8, 2, sy - 1 + (sy === 2 ? 0 : 0), sy === 2 ? 0 : 1, 'brown');
      for (let i = 1; i < 9; i++) { const h = 3 + Math.floor(HS(i, sy) * 3); if (HS(i, sy, 2) > 0.85) continue; v.box(x0 + i, z0, 1, 2, sy, h, cols[Math.floor(HS(i * 3, sy) * cols.length)]); }
    }
    v.box(x0 + 1, z0, 8, 2, 26 - 1, 1, 'brown');
    for (const sy of [8, 14, 20]) for (let i = 1; i < 9; i++) if (!v.get(x0 + i, sy - 1, z0)) v.box(x0 + i, z0, 1, 2, sy - 1, 1, 'brown');
    // Ohrensessel, Leselampe, Beistelltisch mit Tasse, Stapel Bücher, Katze
    const ax = 9, az = 3;
    v.box(ax, az, 4, 4, 1, 1, 'dbrown'); v.box(ax, az, 4, 4, 2, 3, 'dred'); v.box(ax, az + 3, 4, 1, 5, 9, 'dred'); v.box(ax, az, 1, 4, 5, 3, 'dred'); v.box(ax + 3, az, 1, 4, 5, 3, 'dred');
    v.box(ax + 1, az, 2, 3, 5, 1, 'red');
    v.part('roomlamp', 14, 8, 1, 'gold', { w: 1, d: 1, h: 16, c2: 'lyellow', free: true });
    v.part('round', 5, 4, 1, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.part('round', 5, 4, 4, 'dbrown', { w: 1, d: 1, h: 3, free: true }); v.part('round', 4, 3, 7, 'brown', { w: 3, d: 3, h: 1, free: true });
    v.part('round', 5, 4, 8, 'white', { w: 1, d: 1, h: 2, free: true });
    v.box(2, 2, 2, 1, 1, 1, 'blue'); v.box(2, 2, 2, 1, 2, 1, 'red'); v.box(2, 2, 2, 1, 3, 1, 'yellow');
    v.box(7, 7, 1, 2, 1, 2, 'orange'); v.box(7, 7, 1, 1, 3, 2, 'orange'); v.box(7, 9, 1, 1, 2, 1, 'orange');
    rug(v, 3, 1, 11, 9, 'dpink', 'dred'); figure(v, ax + 1, az + 1, 5, 'teal', 'dblue', 'brown');
    pot(v, 14, 1, 1); picture(v, 11, 16, 13, 4, 5, 'gold', (i, k) => (k < 2 ? 'green' : 'sky'));
    return fin(v);
  } },
  { id: 'kueche', n: 'Gemütliche Küche', o: 'Wohnung Hafenblick', f: 'Der erste Kühlschrank für zu Hause kam um 1913 auf den Markt – davor kühlte man mit Eisblöcken.', b() {
    const v = V(); room(v, 18, 16, 26, { wall: 'lyellow', wall2: 'lyellow', checker: ['black', 'white'] });
    // Fliesenspiegel
    for (let i = 0; i < 17; i++) for (let k = 10; k < 15; k++) v.set(i, k, 15, (i + k) % 2 ? 'white' : 'sky');
    roomWindow(v, 7, 15, 15, 5, 7, 'red');
    // Unterschränke mit Arbeitsplatte, Spüle, Herd mit Backofen
    v.box(1, 13, 16, 2, 1, 8, 'white'); for (let i = 1; i < 17; i += 3) v.box(i, 13, 1, 1, 6, 1, 'lgray');
    v.box(1, 12, 16, 3, 9, 1, 'nougat');
    v.box(8, 13, 3, 1, 9, 1, 'silver'); v.box(9, 13, 1, 1, 9, 1, 'tblue'); v.box(9, 14, 1, 1, 10, 3, 'silver'); v.box(9, 13, 1, 1, 12, 1, 'silver');
    v.box(3, 12, 4, 3, 10, 1, 'black'); v.smooth(3, 12, 4, 3, 10); for (const [i, j] of [[3, 12], [3, 14]]) v.part('rtile', i, j, 11, 'red', { w: 1, d: 1, h: 1, free: true });
    v.box(3, 12, 4, 1, 3, 5, 'black'); v.box(4, 12, 2, 1, 4, 3, 'tyellow');
    v.part('round', 5, 13, 11, 'silver', { w: 2, d: 2, h: 3, free: true });
    // Oberschränke über Fliesenwand (mit Wandstücken verbunden)
    v.box(1, 14, 6, 1, 15, 1, 'lyellow'); v.box(1, 13, 6, 2, 16, 6, 'white'); v.box(12, 14, 4, 1, 15, 1, 'lyellow'); v.box(12, 13, 4, 2, 16, 6, 'white');
    for (const i of [2, 4, 13]) v.set(i, 19, 13, 'lgray');
    // Kühlschrank, Esstisch mit Stühlen und Obstschale
    v.box(14, 9, 3, 3, 1, 24, 'silver'); v.box(14, 9, 1, 1, 10, 6, 'dgray'); v.box(14, 9, 3, 1, 9, 1, 'lgray');
    v.box(4, 3, 1, 1, 1, 7, 'dbrown'); v.box(9, 3, 1, 1, 1, 7, 'dbrown'); v.box(4, 6, 1, 1, 1, 7, 'dbrown'); v.box(9, 6, 1, 1, 1, 7, 'dbrown');
    v.box(3, 2, 8, 6, 8, 1, 'brown');
    v.part('round', 6, 4, 9, 'white', { w: 2, d: 2, h: 1, free: true }); v.part('round', 6, 4, 10, 'red', { w: 1, d: 1, h: 1, free: true }); v.part('round', 7, 5, 10, 'yellow', { w: 1, d: 1, h: 1, free: true }); v.part('round', 7, 4, 10, 'lime', { w: 1, d: 1, h: 1, free: true });
    for (const [cx, cz, back] of [[1, 4, 'x0'], [12, 4, 'x1']]) { v.box(cx, cz, 2, 2, 1, 4, 'nougat'); v.box(cx, cz, 2, 2, 5, 1, 'nougat'); v.box(back === 'x0' ? cx : cx + 1, cz, 1, 2, 6, 6, 'nougat'); }
    figure(v, 10, 8, 1, 'white', 'dblue', 'black', 2, { outfit: 3, hat: 3, acc: 'red', mouth: 2 }); v.part('round', 1, 13, 10, 'red', { w: 1, d: 1, h: 2, free: true }); pot(v, 16, 6, 1);
    return fin(v);
  } },
  { id: 'sofa', n: 'Sofa mit Stehlampe', o: 'Wohnzimmer', f: 'Das Wort Sofa kommt aus dem Arabischen „suffa“ – eine gepolsterte Bank.', b() {
    const v = V(); room(v, 20, 16, 24, { wall: 'lav', wall2: 'lav', pattern: (i, k, w) => (k % 6 === 3 && i % 2 ? 'white' : w) });
    roomWindow(v, 13, 9, 15, 5, 9, 'teal');
    picture(v, 2, 12, 15, 8, 6, 'black', (i, k) => (k < 2 ? 'green' : k < 3 ? 'blue' : (i + k) % 4 === 0 ? 'white' : 'sky'));
    // Sofa: Sockel, Sitzpolster, Rückenlehne, Armlehnen, Kissen
    const sx = 2, sz = 10, L = 10;
    v.box(sx, sz, L, 4, 1, 1, 'dbrown'); v.box(sx, sz, L, 4, 2, 3, 'teal');
    v.box(sx + 1, sz, L - 2, 3, 5, 1, 'teal'); v.box(sx, sz + 3, L, 1, 5, 7, 'teal'); v.box(sx, sz, 1, 3, 5, 3, 'teal'); v.box(sx + L - 1, sz, 1, 3, 5, 3, 'teal');
    for (const [i, c] of [[2, 'coral'], [5, 'yellow'], [7, 'coral']]) v.box(sx + i, sz + 2, 2, 1, 6, 3, c);
    v.box(sx + 1, sz + 1, 3, 1, 6, 1, 'white');
    // Couchtisch mit Zeitschrift, Tasse, Kerze; Teppich, Stehlampe, TV-Board, Pflanzen
    rug(v, 2, 3, 12, 7, 'lgray', 'dgray');
    v.box(3, 4, 1, 1, 1, 3, 'dbrown'); v.box(11, 4, 1, 1, 1, 3, 'dbrown'); v.box(3, 8, 1, 1, 1, 3, 'dbrown'); v.box(11, 8, 1, 1, 1, 3, 'dbrown');
    v.box(3, 4, 9, 5, 4, 1, 'nougat'); v.box(5, 5, 2, 3, 5, 1, 'red'); v.smooth(5, 5, 2, 3, 5); v.part('round', 9, 6, 5, 'white', { w: 1, d: 1, h: 2, free: true }); v.part('round', 8, 5, 5, 'lyellow', { w: 1, d: 1, h: 2, free: true }); v.part('cone', 8, 5, 7, 'torange', { w: 1, d: 1, h: 1, free: true });
    v.part('roomlamp', 13, 12, 1, 'gold', { w: 1, d: 1, h: 18, c2: 'white', free: true });
    v.box(16, 2, 3, 8, 1, 4, 'white'); v.box(17, 3, 1, 6, 5, 1, 'black'); v.box(17, 3, 1, 6, 6, 6, 'black'); v.box(17, 4, 1, 4, 7, 4, 'dblue');
    pot(v, 18, 12, 1); pot(v, 1, 1, 1); figure(v, sx + 4, sz + 1, 6, 'yellow', 'dblue', 'brown');
    v.box(15, 13, 2, 2, 1, 1, 'nougat'); v.box(15, 14, 1, 1, 2, 3, 'orange'); v.box(15, 13, 1, 1, 2, 2, 'orange');
    return fin(v);
  } },
  { id: 'aquarium', n: 'Aquarium', o: 'Wohnzimmer', f: 'Clownfische leben in Anemonen, deren Nesselgift ihnen nichts anhaben kann.', b() {
    const v = V(); room(v, 18, 14, 26, { wall: 'sblue', wall2: 'sblue', floor: ['nougat', 'tan', 'nougat'] });
    // Unterschrank
    const x = 2, z = 8, W = 12, D = 5;
    v.box(x, z, W, D, 1, 7, 'black'); for (const i of [3, 8]) v.box(x + i, z, 1, 1, 5, 1, 'silver');
    v.box(x, z, W, D, 8, 1, 'black');
    // Becken: Kies, Wasser (Glasstein blau), Fische, Pflanzen, Burg – alles steckt im Wasser auf dem Kies
    const y0 = 9, H = 14;
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
      v.set(x + i, y0, z + j, HS(i, j) > 0.6 ? 'tan' : 'lyellow');
      for (let k = 1; k < H; k++) {
        const edge = i === 0 || j === 0 || i === W - 1 || j === D - 1;
        v.set(x + i, y0 + k, z + j, edge ? 'tclear' : 'tblue');
      }
    }
    const fish = [[3, 2, 6, 'orange'], [4, 2, 6, 'white'], [8, 2, 9, 'yellow'], [9, 2, 9, 'yellow'], [6, 1, 4, 'coral'], [10, 3, 5, 'orange'], [2, 3, 10, 'purple']];
    for (const [i, j, k, c] of fish) v.set(x + i, y0 + k, z + j, c);
    for (const [i, h] of [[1, 9], [2, 6], [10, 11], [11, 7]]) for (let k = 1; k <= h; k++) v.set(x + i, y0 + k, z + 3, k % 3 === 0 ? 'lime' : 'green');
    for (let k = 1; k < 6; k++) for (const [i, j] of [[6, 2], [7, 2], [6, 3], [7, 3]]) v.set(x + i, y0 + k, z + j, k === 5 && (i + j) % 2 ? 'tblue' : 'lgray');
    v.set(x + 6, y0 + 2, z + 2, 'black');
    v.box(x, z, W, D, y0 + H, 1, 'black'); v.box(x + 1, z + 1, W - 2, 1, y0 + H + 1, 1, 'dgray'); v.set(x + 2, y0 + H + 1, z + 1, 'tyellow');
    // Sessel, Fischfutter, Pflanze, Katze schaut zu
    v.box(13, 1, 4, 4, 1, 3, 'mustard' === 'x' ? 'yellow' : 'orange'); v.box(13, 4, 4, 1, 4, 6, 'orange'); v.box(13, 1, 1, 3, 4, 2, 'orange'); v.box(16, 1, 1, 3, 4, 2, 'orange');
    v.part('round', 14, 9, 1, 'red', { w: 1, d: 1, h: 2, free: true }); pot(v, 16, 11, 1);
    v.box(6, 5, 1, 2, 1, 2, 'black'); v.box(6, 5, 1, 1, 3, 2, 'black'); figure(v, 9, 5, 1, 'blue', 'dblue', 'yellow', 2);
    picture(v, 17, 12, 4, 1, 1, 'gold', 'gold'); for (let j = 3; j < 8; j++) for (let k = 14; k < 19; k++) v.set(17, k, j, j === 3 || j === 7 || k === 14 || k === 18 ? 'gold' : 'teal');
    // Korallen, Anemone mit Clownfisch, Luftblasen, Schatzkiste im Becken (an der Frontscheibe gut sichtbar)
    for (const [i, h, c] of [[4, 3, 'coral'], [5, 2, 'dpink'], [8, 3, 'orange'], [9, 2, 'red']]) for (let k = 1; k <= h; k++) v.set(x + i, y0 + k, z + 1, c);
    v.set(x + 4, y0 + 4, z + 1, 'orange'); v.set(x + 5, y0 + 4, z + 1, 'white');
    for (let k = 1; k < H; k++) if (k % 2) v.set(x + 10, y0 + k, z + 1, 'white');
    v.set(x + 2, y0 + 1, z + 1, 'brown'); v.set(x + 2, y0 + 2, z + 1, 'gold');
    for (const [i, k, c] of [[3, 8, 'yellow'], [6, 11, 'blue'], [7, 7, 'orange'], [9, 6, 'white'], [2, 5, 'lime']]) v.set(x + i, y0 + k, z + 1, c);
    // Zimmer: Stehlampe, Teppich, Bild, Bücherstapel
    v.part('roomlamp', 16, 7, 1, 'black', { w: 1, d: 1, h: 16, c2: 'white', free: true });
    v.box(1, 2, 2, 2, 1, 1, 'red'); v.box(1, 2, 2, 2, 2, 1, 'blue'); v.box(1, 2, 2, 2, 3, 1, 'yellow');
    rug(v, 4, 1, 9, 6, 'teal', 'white');
    return fin(v);
  } },
  { id: 'klavier', n: 'Klavier', o: 'Musikzimmer', f: 'Ein Klavier hat 88 Tasten – 52 weiße und 36 schwarze.', b() {
    const v = V(); room(v, 18, 14, 28, { wall: 'dred', wall2: 'dred', pattern: (i, k, w) => (k > 9 && i % 3 === 1 && k % 4 === 0 ? 'gold' : w), floor: ['dbrown', 'brown', 'dbrown'] });
    // Klavier: Korpus schwarz, Tastatur (weiß mit schwarzen Tasten), Notenpult, Pedale
    const x = 2, z = 9, W = 12;
    v.box(x, z, W, 4, 1, 25, 'black'); v.box(x, z - 1, 1, 1, 1, 10, 'black'); v.box(x + W - 1, z - 1, 1, 1, 1, 10, 'black');
    v.box(x, z - 2, W, 2, 10, 1, 'black');
    for (let i = 1; i < W - 1; i++) v.set(x + i, 11, z - 2, 'white'); v.smooth(x + 1, z - 2, W - 2, 1, 11);
    for (let i = 1; i < W - 1; i++) if (i % 7 !== 3 && i % 7 !== 0) v.set(x + i, 11, z - 1, 'black'); else v.set(x + i, 11, z - 1, 'white');
    v.box(x + 3, z - 1, 6, 1, 12, 3, 'black'); v.box(x + 4, z - 1, 2, 1, 15, 2, 'white'); v.box(x + 6, z - 1, 2, 1, 15, 2, 'white');
    for (const i of [5, 6, 7]) v.set(x + i, 1, z - 1, 'gold');
    v.box(x, z, W, 4, 26, 1, 'black');
    v.part('round', x + 1, z + 1, 27, 'black', { w: 1, d: 1, h: 3, free: true }); v.part('roomlamp', x + 1, z + 1, 30, 'gold', { w: 1, d: 1, h: 5, c2: 'white', free: true });
    v.box(x + 9, z + 1, 2, 2, 27, 3, 'dbrown'); v.box(x + 9, z + 1, 1, 1, 30, 2, 'dbrown');
    v.part('round', x + 6, z + 2, 27, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('flower', x + 6, z + 2, 30, 'red', { w: 1, d: 1, h: 1, free: true });
    // Klavierbank, Teppich, Notenständer, Bilder, Pflanze, Pianistin
    rug(v, 1, 1, 14, 6, 'gold', 'dred');
    v.box(5, 3, 1, 1, 2, 5, 'black'); v.box(10, 3, 1, 1, 2, 5, 'black'); v.box(5, 4, 1, 1, 2, 5, 'black'); v.box(10, 4, 1, 1, 2, 5, 'black');
    v.box(5, 3, 6, 2, 7, 1, 'black'); v.box(5, 3, 6, 2, 8, 1, 'dred');
    figure(v, 7, 3, 9, 'purple', 'black', 'black', 0);
    for (let k = 0; k < 4; k++) v.part('round', 15, 4, 1 + k * 3, 'black', { w: 1, d: 1, h: 3, free: true }); v.box(14, 4, 3, 1, 13, 1, 'black'); v.box(14, 4, 3, 1, 14, 3, 'white');
    picture(v, 3, 30 - 12, 13, 1, 1, 'gold', 'gold');
    for (let j = 2; j < 8; j++) for (let k = 14; k < 22; k++) v.set(17, k, j, j === 2 || j === 7 || k === 14 || k === 21 ? 'gold' : k > 17 ? 'sky' : 'green');
    pot(v, 16, 10, 1);
    // Standuhr, Zuhörer-Sessel, Katze, Notenstapel
    v.box(15, 7, 2, 2, 1, 22, 'dbrown'); v.box(15, 7, 1, 2, 15, 4, 'gold'); v.set(15, 16, 7, 'white'); v.set(15, 16, 8, 'white'); v.box(15, 7, 1, 2, 5, 6, 'brown');
    v.box(15, 7, 2, 2, 23, 1, 'dbrown'); v.part('cone', 15.5, 7.5, 24, 'gold', { w: 1, d: 1, h: 1, free: true });
    v.box(1, 1, 3, 3, 2, 3, 'dgreen'); v.box(1, 3, 3, 1, 5, 5, 'dgreen'); v.box(1, 1, 1, 2, 5, 2, 'dgreen'); v.box(3, 1, 1, 2, 5, 2, 'dgreen');
    figure(v, 1, 1, 5, 'tan', 'dblue', 'white', 2);
    v.box(12, 2, 2, 1, 2, 2, 'orange'); v.box(12, 2, 1, 1, 4, 2, 'orange');
    v.box(x + 9, z - 2, 2, 1, 11, 1, 'white'); v.set(x + 9, 12, z - 2, 'white');
    return fin(v);
  } },
  { id: 'kamin', n: 'Kaminzimmer', o: 'Winterabend', f: 'Ein gemauerter Kamin speichert die Wärme stundenlang, selbst wenn das Feuer längst aus ist.', b() {
    const v = V(); room(v, 18, 14, 28, { wall: 'tan', wall2: 'tan', pattern: (i, k, w) => (i % 4 === 0 && k > 1 ? 'dtan' : w), floor: ['brown', 'dbrown', 'brown'] });
    // Kamin aus Ziegeln mit Sims, Feuerraum, Feuer, Holzscheite
    const x = 3, z = 10, W = 10;
    for (let i = 0; i < W; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 27; k++) {
      const fire = i >= 3 && i <= 6 && k < 8 && j < 2;
      if (fire) continue;
      v.set(x + i, 1 + k, z + j, (Math.floor(k / 3) % 2 ? (i + 1) % 2 : i % 2) && k % 3 === 2 ? 'dred' : (k > 12 ? 'red' : 'red'));
    }
    v.box(x + 3, z, 4, 2, 1, 1, 'dgray');
    for (const i of [3, 5]) v.box(x + i, z, 2, 2, 2, 1, 'dbrown');
    v.part('cone', x + 3, z, 3, 'torange', { w: 2, d: 2, h: 3, free: true }); v.part('cone', x + 5, z, 3, 'tyellow', { w: 2, d: 2, h: 2, free: true });
    v.box(x - 1, z - 1, W + 2, 4, 13, 1, 'white');
    v.part('round', x, z - 1, 14, 'gold', { w: 1, d: 1, h: 3, free: true }); v.part('round', x + W - 1, z - 1, 14, 'gold', { w: 1, d: 1, h: 3, free: true });
    v.box(x + 4, z - 1, 2, 1, 14, 4, 'dbrown'); v.set(x + 4, 16, z - 1, 'white');
    v.part('round', x + 2, z - 1, 14, 'white', { w: 1, d: 1, h: 3, free: true }); v.part('cone', x + 2, z - 1, 17, 'tyellow', { w: 1, d: 1, h: 1, free: true });
    picture(v, x + 2, 19, z, 6, 5, 'gold', (i, k) => (k < 2 ? 'dgreen' : 'sblue'));
    v.box(x + 2, z - 1, 6, 1, 1, 1, 'black');
    // Sessel, Teppich, Katze, Holzkorb, Stehlampe
    rug(v, 2, 2, 13, 7, 'dred', 'gold');
    v.box(12, 3, 4, 4, 1, 4, 'dgreen'); v.box(12, 6, 4, 1, 5, 7, 'dgreen'); v.box(12, 3, 1, 3, 5, 2, 'dgreen'); v.box(15, 3, 1, 3, 5, 2, 'dgreen');
    figure(v, 13, 4, 5, 'red', 'dblue', 'white');
    v.box(6, 5, 2, 1, 2, 2, 'orange'); v.box(6, 5, 1, 1, 4, 2, 'orange');
    v.walls(1, 10, 2, 3, 1, 3, 'brown'); for (const j of [10, 11, 12]) v.box(1, j, 2, 1, 4, 1, 'dbrown');
    v.part('roomlamp', 16, 9, 1, 'black', { w: 1, d: 1, h: 17, c2: 'tan', free: true });
    figure(v, 3, 3, 2, 'dblue', 'tan', 'dbrown', 1);
    return fin(v);
  } },
  { id: 'gaming', n: 'Gaming-Ecke', o: 'Mein Zimmer', f: 'Die erste Spielkonsole für zu Hause, die Magnavox Odyssey, erschien 1972 – noch ganz ohne Ton.', b() {
    const v = V(); room(v, 18, 14, 26, { wall: 'dblue', wall2: 'dblue', floor: ['dgray', 'black', 'dgray'] });
    // LED-Leiste und Poster
    for (let i = 0; i < 17; i++) v.set(i, 24, 13, ['tred', 'tyellow', 'tgreen', 'tblue', 'torange'][Math.floor(i / 3.5)]);
    for (let j = 0; j < 13; j++) v.set(17, 24, j, 'tblue');
    picture(v, 1, 12, 13, 5, 8, 'black', (i, k) => (k > 4 ? 'purple' : k > 2 ? 'dpink' : 'orange'));
    // Schreibtisch mit drei Monitoren, Tastatur mit RGB, PC mit Glasfront
    const x = 3, z = 9;
    v.box(x, z, 1, 4, 1, 8, 'black'); v.box(x + 11, z, 1, 4, 1, 8, 'black');
    v.box(x, z - 1, 12, 5, 9, 1, 'black'); v.box(x, z - 1, 12, 1, 10, 1, 'tred');
    for (const [mx, w] of [[x + 1, 3], [x + 4, 4], [x + 8, 3]]) { v.box(mx + Math.floor(w / 2), z + 2, 1, 1, 10, 2, 'dgray'); v.box(mx, z + 2, w, 1, 12, 5, 'black'); v.box(mx, z + 2, w, 1, 13, 3, mx === x + 4 ? 'tgreen' : 'tblue'); }
    v.box(x + 3, z, 6, 1, 10, 1, 'black'); for (let i = 3; i < 9; i++) v.set(x + i, 10, z, ['tred', 'tyellow', 'tgreen', 'tblue', 'tred', 'tyellow'][i - 3]);
    v.part('round', x + 10, z, 10, 'white', { w: 1, d: 1, h: 1, free: true });
    v.box(15, 9, 2, 3, 1, 9, 'black'); v.box(15, 9, 1, 2, 2, 7, 'tclear'); v.set(15, 4, 10, 'tred'); v.set(15, 6, 10, 'tblue');
    // Gaming-Stuhl, Sitzsack, Konsole, Headset, Snacks
    v.part('round', 7, 3, 1, 'black', { w: 3, d: 3, h: 1, free: true }); v.part('round', 8, 4, 2, 'dgray', { w: 1, d: 1, h: 3, free: true });
    v.box(7, 3, 3, 3, 5, 1, 'black'); v.box(7, 3, 3, 3, 6, 1, 'red'); v.box(7, 5, 3, 1, 7, 11, 'red'); v.box(8, 5, 1, 1, 8, 8, 'black'); v.box(7, 5, 3, 1, 18, 1, 'black');
    v.box(12, 2, 4, 4, 1, 3, 'purple'); v.box(12, 4, 4, 2, 4, 2, 'purple'); v.box(13, 2, 2, 2, 4, 1, 'dpink');
    v.box(1, 2, 3, 2, 1, 1, 'white'); v.box(1, 2, 1, 2, 2, 1, 'tblue');
    v.part('round', 11, 10, 10, 'red', { w: 1, d: 1, h: 2, free: true });
    rug(v, 3, 1, 11, 6, 'teal', 'black');
    figure(v, 7, 4, 7, 'black', 'dblue', 'orange', 2, { seat: true, mouth: 2 });
    // Neon-Herz an der Wand, Regal mit Spielen und Figuren, Mini-Kühlschrank, Pflanze
    for (const [i, k] of [[10, 18], [11, 19], [12, 18], [13, 19], [14, 18], [10, 17], [14, 17], [11, 16], [13, 16], [12, 15], [12, 17], [11, 17], [13, 17], [11, 18], [13, 18], [12, 16]]) v.set(i, k, 13, 'tred');
    v.box(15, 1, 2, 4, 1, 1, 'white'); v.box(16, 1, 1, 4, 2, 15, 'white'); for (const k of [6, 11, 16]) v.box(15, 1, 2, 4, k, 1, 'white');
    for (let j = 1; j < 5; j++) { v.box(15, j, 1, 1, 2, 3, ['red', 'blue', 'green', 'yellow'][j - 1]); v.box(15, j, 1, 1, 7, 2 + (j % 2), ['purple', 'orange', 'dpink', 'teal'][j - 1]); }
    v.part('round', 15, 2, 12, 'gold', { w: 1, d: 1, h: 2, free: true }); v.part('cone', 15, 2, 14, 'gold', { w: 1, d: 1, h: 1, free: true }); // Pokal
    v.box(1, 9, 2, 2, 1, 6, 'white'); v.set(1, 4, 9, 'lgray'); pot(v, 1, 12, 1);
    return fin(v);
  } },
];
export const SERIES_A = [
  { id: 'kueste', n: 'Küste & Leuchttürme', c: '#3aa6dd', ic: '🌊', sets: kueste },
  { id: 'newyork', n: 'Großstadt New York', c: '#f8c81c', ic: '🗽', sets: newyork },
  { id: 'hof', n: 'Bauernhof', c: '#d0281e', ic: '🚜', sets: hof },
  { id: 'burg', n: 'Ritterburg', c: '#5b6068', ic: '🏰', sets: burg },
  { id: 'autos', n: 'Fahrzeuge', c: '#f47b20', ic: '🚒', sets: autos },
  { id: 'bahn', n: 'Eisenbahn', c: '#2b8a3e', ic: '🚂', sets: bahn },
  { id: 'zimmer', n: 'Gemütliche Zimmer', c: '#d39a6a', ic: '🛋️', sets: zimmer },
];
