// Klickwerk – Bausteine: Farben, Teile-Katalog, Geometrie und Materialien
import * as THREE from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

/* Maßeinheiten: 1 Noppe = 1 Einheit, 1 Platte = 0,4 Einheiten hoch, 1 Stein = 3 Platten = 1,2 */
export const PH = 0.4;
export const STUD_R = 0.245, STUD_H = 0.17;

/* ---------- Farben ---------- */
export const COLORS = {
  white: { hex: '#f4f4f1', name: 'Weiß' },
  lgray: { hex: '#a3a8ad', name: 'Hellgrau' },
  dgray: { hex: '#5b6068', name: 'Dunkelgrau' },
  black: { hex: '#25272b', name: 'Schwarz' },
  red: { hex: '#d0281e', name: 'Rot' },
  dred: { hex: '#7c1a1c', name: 'Dunkelrot' },
  orange: { hex: '#f47b20', name: 'Orange' },
  yellow: { hex: '#f8c81c', name: 'Gelb' },
  lyellow: { hex: '#f9e29c', name: 'Hellgelb' },
  lime: { hex: '#a5c93a', name: 'Limette' },
  green: { hex: '#2b8a3e', name: 'Grün' },
  dgreen: { hex: '#1f5130', name: 'Dunkelgrün' },
  sgreen: { hex: '#8fb39c', name: 'Salbei' },
  tan: { hex: '#dcc38f', name: 'Sand' },
  dtan: { hex: '#9a8461', name: 'Dunkelsand' },
  brown: { hex: '#7a4a2a', name: 'Braun' },
  dbrown: { hex: '#4a2d1e', name: 'Dunkelbraun' },
  blue: { hex: '#1e5bbd', name: 'Blau' },
  dblue: { hex: '#1b2f5c', name: 'Dunkelblau' },
  azure: { hex: '#3aa6dd', name: 'Azur' },
  sky: { hex: '#9fd3ef', name: 'Himmelblau' },
  sblue: { hex: '#7d98b5', name: 'Sandblau' },
  pink: { hex: '#f4a6c8', name: 'Rosa' },
  dpink: { hex: '#d9488b', name: 'Pink' },
  purple: { hex: '#6c3d99', name: 'Lila' },
  lav: { hex: '#bfa6e0', name: 'Lavendel' },
  teal: { hex: '#1b9a8e', name: 'Türkis' },
  coral: { hex: '#f06b5d', name: 'Koralle' },
  nougat: { hex: '#d39a6a', name: 'Nougat' },
  gold: { hex: '#d9a72e', name: 'Gold', metal: 0.75, rough: 0.28 },
  silver: { hex: '#c3c8cf', name: 'Silber', metal: 0.8, rough: 0.25 },
  tclear: { hex: '#eaf4ff', name: 'Glas', trans: 0.38 },
  tblue: { hex: '#62b6f3', name: 'Glas Blau', trans: 0.55 },
  tyellow: { hex: '#ffe36b', name: 'Glas Gelb', trans: 0.6, glow: 0.55 },
  tred: { hex: '#ff4a3d', name: 'Glas Rot', trans: 0.6, glow: 0.35 },
  tgreen: { hex: '#62d26f', name: 'Glas Grün', trans: 0.6, glow: 0.25 },
  torange: { hex: '#ff9b3d', name: 'Glas Orange', trans: 0.6, glow: 0.4 },
};

/* Kürzel für die Bauplan-Schrift (ein Zeichen = eine Noppe) */
export const CH = {
  W: 'white', g: 'lgray', G: 'dgray', K: 'black', R: 'red', r: 'dred', O: 'orange', Y: 'yellow', y: 'lyellow',
  L: 'lime', E: 'green', e: 'dgreen', s: 'sgreen', T: 'tan', t: 'dtan', N: 'brown', n: 'dbrown', B: 'blue', b: 'dblue',
  A: 'azure', a: 'sky', q: 'sblue', P: 'pink', p: 'dpink', V: 'purple', v: 'lav', H: 'teal', c: 'coral', u: 'nougat',
  U: 'gold', I: 'silver', C: 'tclear', Q: 'tblue', X: 'tyellow', Z: 'tred', J: 'tgreen', j: 'torange',
};

/* ---------- Teile-Katalog ---------- */
// t: Teiltyp · w×d Grundfläche · h in Platten
export const PART_NAMES = {
  brick: 'Stein', plate: 'Platte', tile: 'Fliese', slope: 'Dachstein', cheese: 'Keil', round: 'Rundstein', cone: 'Kegel',
  dome: 'Kuppel', rock: 'Fels', roomlamp: 'Lampe', rotor: 'Flügelkreuz', umbrella: 'Schirm', hbar: 'Querstange', sheep: 'Schaf', rtile: 'Rundfliese', sail: 'Segel', lattice: 'Gitter', dish: 'Schüssel', flag: 'Fahne', barrel: 'Fass', crate: 'Kiste', ladder: 'Leiter', plant: 'Pflanze', lantern: 'Laternenhaus', hull: 'Rumpf', window: 'Fenster', leaf: 'Blätter', fig: 'Figur', flower: 'Blume', bush: 'Busch', wheel: 'Rad', bar: 'Stange', fence: 'Zaun', arch: 'Bogen', lamp: 'Laterne', door: 'Tür',
};
export function partLabel(p) {
  const n = PART_NAMES[p.t] || 'Teil';
  if (['flower', 'bush', 'wheel', 'lamp', 'fig', 'rock', 'flag', 'barrel', 'plant', 'dish', 'sail', 'sheep', 'hbar', 'roomlamp'].includes(p.t)) return n;
  if (p.t === 'bar') return `${n} ${p.h > 3 ? 'lang' : 'kurz'}`;
  return `${n} ${Math.min(p.w, p.d)}×${Math.max(p.w, p.d)}`;
}
export const partKey = (p) => `${p.t}:${p.w}x${p.d}:${p.h}${p.t === 'fig' && p.c3 === 'none' ? ':nh' : ''}`;
// gleiche Teile für die Ablage (Drehung egal)
export const trayKey = (p) => `${p.t}:${Math.min(p.w, p.d)}x${Math.max(p.w, p.d)}:${p.h}:${p.c}:${p.c2 || ''}:${p.c3 || ''}`;
export const matOf = (piece, p) => (piece.mat ? (piece.mat[0] === '$' ? (p[piece.mat.slice(1)] || (piece.mat === '$c2' && p.t === 'window' ? 'tclear' : piece.mat === '$c2' && p.t === 'door' ? 'white' : p.c)) : piece.mat) : p.c);

/* ---------- Geometrie ---------- */
const GEO = new Map();
function studs(w, d, topY, list, r = STUD_R) {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const g = new THREE.CylinderGeometry(r, r, STUD_H, 18, 1);
    g.translate(i + 0.5 - w / 2, topY + STUD_H / 2, j + 0.5 - d / 2);
    list.push(g);
  }
}
function rbox(w, h, d, r = 0.05) {
  const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 2 - 0.005));
  return g.index ? g.toNonIndexed() : g;
}
function ni(g) { return g.index ? g.toNonIndexed() : g; }
function merge(list) {
  const m = mergeGeometries(list.map(ni), false);
  list.forEach((g) => g.dispose());
  m.computeBoundingBox();
  return m;
}
/** Grundgeometrie eines Teils, Ursprung = Mitte der Grundfläche (unten). Rückgabe: [{geo, mat}] mat = null → Teilfarbe */
export function partGeo(p) {
  const key = partKey(p);
  if (GEO.has(key)) return GEO.get(key);
  const { t, w, d, h } = p, H = h * PH, gap = 0.02;
  let out;
  if (t === 'brick' || t === 'plate' || t === 'tile') {
    const list = [];
    const b = rbox(w - gap, H - gap, d - gap, t === 'tile' ? 0.06 : 0.05); b.translate(0, H / 2, 0); list.push(b);
    if (t !== 'tile') studs(w, d, H - gap / 2, list);
    out = [{ geo: merge(list) }];
  } else if (t === 'slope' || t === 'cheese') {
    // Dachstein: hinten 1 Noppe Reihe (bei d>1), vorne Schräge bis auf 1 Platte
    const s = new THREE.Shape();
    const D = d - gap, top = H - gap, low = t === 'cheese' ? 0.02 : PH * 0.9, flat = t === 'cheese' ? 0 : Math.min(1, d - 1);
    // Profil in (z, y): z von -D/2 (vorne, niedrig) bis +D/2 (hinten, hoch)
    s.moveTo(-D / 2, 0); s.lineTo(D / 2, 0); s.lineTo(D / 2, top); s.lineTo(D / 2 - flat, top); s.lineTo(-D / 2, low); s.lineTo(-D / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: w - gap, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, steps: 1 });
    // Shape-Ebene ist (x=z, y=y), Extrusion in z → in Breite drehen
    // rotateY(-90°): Profil-x → Welt +z (hinten hoch), Extrusion → Welt -x
    g.rotateY(-Math.PI / 2); g.translate((w - gap) / 2, 0, 0);
    const list = [g];
    if (flat > 0) { const st = []; studs(w, 1, top, st); st.forEach((sg) => sg.translate(0, 0, (d - 1) / 2)); list.push(...st); }
    out = [{ geo: merge(list) }];
  } else if (t === 'round') {
    const R = w / 2 - gap;
    const list = [new THREE.CylinderGeometry(R, R, H - gap, w > 2 ? 48 : 28, 1)];
    list[0].translate(0, (H - gap) / 2, 0);
    if (w > 2) { const ring = new THREE.CylinderGeometry(R + 0.015, R + 0.015, 0.05, 48); ring.translate(0, H - gap - 0.04, 0); list.push(ring); }
    const st = []; studs(w, d, H - gap / 2, st);
    st.forEach((q) => { q.computeBoundingBox(); const c = q.boundingBox.getCenter(new THREE.Vector3()); if (Math.hypot(c.x, c.z) + STUD_R < R + 0.02 || w <= 2) list.push(q); else q.dispose(); });
    out = [{ geo: merge(list) }];
  } else if (t === 'cone') {
    const R = w / 2 - gap;
    const g = new THREE.CylinderGeometry(R * 0.5, R, H - gap, 24, 1); g.translate(0, (H - gap) / 2, 0);
    const list = [g]; const st = new THREE.CylinderGeometry(STUD_R * 0.9, STUD_R * 0.9, STUD_H, 14); st.translate(0, H - gap / 2 + STUD_H / 2, 0); list.push(st);
    out = [{ geo: merge(list) }];
  } else if (t === 'dome') {
    const R = w / 2 - gap;
    const g = new THREE.SphereGeometry(R, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, H / R, 1);
    const base = new THREE.CylinderGeometry(R, R, 0.06, 28); base.translate(0, 0.03, 0);
    out = [{ geo: merge([g, base]) }];
  } else if (t === 'flower') {
    const stem = new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8); stem.translate(0, 0.42, 0);
    const pot = new THREE.CylinderGeometry(0.42, 0.42, PH - gap, 18); pot.translate(0, (PH - gap) / 2, 0);
    const pet = [];
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const s = new THREE.SphereGeometry(0.16, 10, 8); s.scale(1, 0.55, 1); s.translate(Math.cos(a) * 0.17, 0.74, Math.sin(a) * 0.17); pet.push(s); }
    const mid = new THREE.SphereGeometry(0.1, 10, 8); mid.translate(0, 0.78, 0);
    out = [{ geo: merge([pot]), mat: 'green' }, { geo: merge([stem]), mat: 'dgreen' }, { geo: merge(pet) }, { geo: merge([mid]), mat: 'yellow' }];
  } else if (t === 'bush') {
    const list = [];
    const R = w / 2;
    [[0, 0.35, 0, 0.42], [0.22, 0.25, 0.12, 0.3], [-0.2, 0.27, -0.12, 0.3], [0.05, 0.55, -0.1, 0.3]].forEach(([x, y, z, r]) => { const s = new THREE.IcosahedronGeometry(r * R * 1.6, 1); s.translate(x * R * 1.4, y * R * 1.6, z * R * 1.4); list.push(s); });
    out = [{ geo: merge(list) }];
  } else if (t === 'wheel') {
    // Rad mit Achse quer (x-Richtung), Durchmesser ~1,5
    const tire = new THREE.CylinderGeometry(0.72, 0.72, 0.62, 28); tire.rotateZ(Math.PI / 2); tire.translate(0, 0.72, 0);
    const hub = new THREE.CylinderGeometry(0.38, 0.38, 0.66, 20); hub.rotateZ(Math.PI / 2); hub.translate(0, 0.72, 0);
    out = [{ geo: merge([tire]), mat: 'black' }, { geo: merge([hub]) }];
  } else if (t === 'bar') {
    const g = new THREE.CylinderGeometry(0.12, 0.12, H, 12); g.translate(0, H / 2, 0);
    const k = new THREE.SphereGeometry(0.17, 12, 8); k.translate(0, H, 0);
    out = [{ geo: merge([g, k]) }];
  } else if (t === 'lamp') {
    // klassische Straßenlaterne: Fuß, Mast mit Ring, Laternenkopf mit Glas, Dach und Spitze
    const HH = Math.max(H, 4.2);
    const base = new THREE.CylinderGeometry(0.42, 0.46, 0.22, 20); base.translate(0, 0.11, 0);
    const base2 = new THREE.CylinderGeometry(0.26, 0.32, 0.3, 16); base2.translate(0, 0.37, 0);
    const post = new THREE.CylinderGeometry(0.1, 0.12, HH - 1.35, 12); post.translate(0, 0.52 + (HH - 1.35) / 2, 0);
    const ring = new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14); ring.translate(0, 0.52 + (HH - 1.35) * 0.55, 0);
    const y0 = HH - 0.83;
    const cup = new THREE.CylinderGeometry(0.3, 0.16, 0.16, 4); cup.rotateY(Math.PI / 4); cup.translate(0, y0 + 0.08, 0);
    const corners = []; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; const c = new THREE.CylinderGeometry(0.03, 0.03, 0.48, 6); c.translate(Math.cos(a) * 0.3, y0 + 0.4, Math.sin(a) * 0.3); corners.push(c); }
    const roof = new THREE.ConeGeometry(0.42, 0.3, 4); roof.rotateY(Math.PI / 4); roof.translate(0, y0 + 0.79, 0);
    const tip = new THREE.SphereGeometry(0.07, 10, 6); tip.translate(0, y0 + 0.98, 0);
    const glass = new THREE.CylinderGeometry(0.27, 0.22, 0.46, 4); glass.rotateY(Math.PI / 4); glass.translate(0, y0 + 0.4, 0);
    const bulb = new THREE.SphereGeometry(0.12, 10, 8); bulb.translate(0, y0 + 0.36, 0);
    out = [{ geo: merge([base, base2, post, ring, cup, ...corners, roof, tip]) }, { geo: merge([glass]), mat: 'tyellow' }, { geo: merge([bulb]), mat: 'lyellow' }];
  } else if (t === 'fence') {
    const list = [];
    for (let i = 0; i < w; i++) { const p2 = rbox(0.18, H, 0.18, 0.04); p2.translate(i + 0.5 - w / 2, H / 2, 0); list.push(p2); }
    const r1 = rbox(w - 0.1, 0.12, 0.12, 0.03); r1.translate(0, H * 0.75, 0); list.push(r1);
    const r2 = r1.clone(); r2.translate(0, -H * 0.4, 0); list.push(r2);
    out = [{ geo: merge(list) }];
  } else if (t === 'arch') {
    // Bogen w×1, Höhe h (Platten)
    const s = new THREE.Shape(); const W2 = (w - gap) / 2, Ht = H - gap, r = Math.max(0.3, W2 - 0.9);
    s.moveTo(-W2, 0); s.lineTo(-W2, Ht); s.lineTo(W2, Ht); s.lineTo(W2, 0); s.lineTo(W2 - 0.9, 0);
    s.lineTo(W2 - 0.9, Math.max(0.05, Ht - 0.45 - r)); s.absarc(0, Math.max(0.05, Ht - 0.45 - r), r, 0, Math.PI, false); s.lineTo(-W2 + 0.9, 0); s.lineTo(-W2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - gap, bevelEnabled: false }); g.translate(0, 0, -(d - gap) / 2);
    const list = [g]; studs(w, d, Ht, list);
    out = [{ geo: merge(list) }];
  } else if (t === 'door') {
    // Tür mit Zarge, Kassetten, Knauf und kleinem Fenster
    const W = w - gap, HH = H - gap;
    const fr = []; [[-W / 2 + 0.07, 0.14], [W / 2 - 0.07, 0.14]].forEach(([x, bw]) => { const b = rbox(bw, HH, 0.9, 0.03); b.translate(x, HH / 2, 0); fr.push(b); });
    const top = rbox(W, 0.16, 0.9, 0.03); top.translate(0, HH - 0.08, 0); fr.push(top);
    const panel = rbox(W - 0.28, HH - 0.2, 0.3, 0.03); panel.translate(0, (HH - 0.2) / 2, 0);
    const pans = []; for (let i = 0; i < 2; i++) { const pp = rbox((W - 0.28) * 0.34, HH * 0.28, 0.36, 0.02); pp.translate((i ? 1 : -1) * (W - 0.28) * 0.2, HH * 0.28, 0); pans.push(pp); }
    const knob = new THREE.SphereGeometry(0.08, 10, 8); const k2 = knob.clone(); knob.translate(W / 2 - 0.36, HH * 0.47, 0.2); k2.translate(W / 2 - 0.36, HH * 0.47, -0.2);
    const win = rbox((W - 0.28) * 0.6, HH * 0.18, 0.32, 0.02); win.translate(0, HH * 0.74, 0);
    out = [{ geo: merge(fr), mat: '$c2' }, { geo: merge([panel, ...pans]) }, { geo: merge([knob, k2]), mat: 'gold' }, { geo: merge([win]), mat: 'tclear' }];
  } else if (t === 'window') {
    // Fenster mit Rahmen, Sprossenkreuz, Glas und Fensterbank
    const W = w - gap, HH = H - gap, ft = 0.13, dp = 0.92;
    const fr = [];
    [[0, ft / 2, W, ft], [0, HH - ft / 2, W, ft], [-W / 2 + ft / 2, HH / 2, ft, HH], [W / 2 - ft / 2, HH / 2, ft, HH]].forEach(([x, y, bw, bh]) => { const b = rbox(bw, bh, dp, 0.02); b.translate(x, y, 0); fr.push(b); });
    const mv = rbox(0.07, HH - 2 * ft, 0.4, 0.01); mv.translate(0, HH / 2, 0); fr.push(mv);
    const mh = rbox(W - 2 * ft, 0.07, 0.4, 0.01); mh.translate(0, HH * 0.58, 0); fr.push(mh);
    const sill = rbox(W + 0.06, 0.08, dp + 0.24, 0.02); sill.translate(0, 0.04, 0);
    const glass = new THREE.BoxGeometry(W - 2 * ft, HH - 2 * ft, 0.05); glass.translate(0, HH / 2, 0);
    out = [{ geo: merge([...fr, sill]) }, { geo: merge([glass]), mat: '$c2' }];
  } else if (t === 'lantern') {
    // Laternenhaus eines Leuchtturms: Glaszylinder mit Sprossen, Ringen und Leuchte
    const R = w / 2 - gap, HH = H - gap;
    const glass = new THREE.CylinderGeometry(R - 0.08, R - 0.08, HH - 0.16, 32, 1, true); glass.translate(0, HH / 2, 0);
    const fr = [];
    const r0 = new THREE.CylinderGeometry(R, R, 0.1, 32); r0.translate(0, 0.05, 0); fr.push(r0);
    const r1 = r0.clone(); r1.translate(0, HH - 0.1, 0); fr.push(r1);
    const n = Math.max(6, Math.round(R * 6));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const b = new THREE.BoxGeometry(0.07, HH, 0.07); b.translate(Math.cos(a) * (R - 0.06), HH / 2, Math.sin(a) * (R - 0.06)); fr.push(b); }
    const lamp = new THREE.SphereGeometry(Math.min(0.42, R * 0.45), 16, 12); lamp.translate(0, HH * 0.5, 0);
    const lb = new THREE.CylinderGeometry(0.14, 0.2, HH * 0.3, 10); lb.translate(0, HH * 0.15, 0);
    out = [{ geo: merge(fr) }, { geo: merge([glass]), mat: 'tclear' }, { geo: merge([lamp]), mat: 'tyellow' }, { geo: merge([lb]), mat: 'dgray' }];
  } else if (t === 'hull') {
    // Bootsrumpf: hinten gerade, vorne spitz zulaufender Bug, oben Deck mit Noppen
    const W = w - gap, D = d - gap, HH = H - gap, bow = Math.min(D * 0.45, W * 1.3);
    const sh = new THREE.Shape();
    sh.moveTo(-W / 2, -D / 2); sh.lineTo(W / 2, -D / 2); sh.lineTo(W / 2, D / 2 - bow);
    sh.quadraticCurveTo(W / 2, D / 2 - bow * 0.15, 0, D / 2); sh.quadraticCurveTo(-W / 2, D / 2 - bow * 0.15, -W / 2, D / 2 - bow); sh.lineTo(-W / 2, -D / 2);
    const g = new THREE.ExtrudeGeometry(sh, { depth: HH, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); // Bug zeigt nach -z
    // unten schmaler (Kiel) durch Skalierung der unteren Punkte
    const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < HH * 0.5) { const k = 0.55 + 0.45 * (y / (HH * 0.5)); pos.setX(i, pos.getX(i) * k); } }
    pos.needsUpdate = true; g.computeVertexNormals();
    const st = []; studs(w, d, HH, st); const list = [g];
    st.forEach((q) => { q.computeBoundingBox(); const c = q.boundingBox.getCenter(new THREE.Vector3()); const zz = -c.z; const half = zz > D / 2 - bow ? (W / 2) * Math.max(0, (D / 2 - zz) / bow) : W / 2; if (Math.abs(c.x) + STUD_R < half - 0.05) list.push(q); });
    out = [{ geo: merge(list) }];
  } else if (t === 'rock') {
    // Felsbrocken (unregelmäßig, kantig) mit ein paar Noppen
    const R = Math.min(w, d) / 2, g = new THREE.DodecahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const n = 0.82 + 0.18 * Math.sin(x * 5.1 + z * 3.7 + w) * Math.cos(y * 4.3 + d); pos.setXYZ(i, x * R * n, Math.max(0, (y + 0.35)) * H * 0.78 * n, z * (d / 2) * n); }
    g.computeVertexNormals();
    const st = []; studs(Math.max(1, w - 2), Math.max(1, d - 2), H * 0.9, st);
    out = [{ geo: merge([g.index ? g.toNonIndexed() : g]) }];
  } else if (t === 'rtile') {
    const g = new THREE.CylinderGeometry(w / 2 - gap, w / 2 - gap, H - gap, 24); g.translate(0, (H - gap) / 2, 0); out = [{ geo: merge([g]) }];
  } else if (t === 'sail') {
    // gewölbtes Segel / Stoff: w breit, h hoch, gebogen in z
    const W = w - gap, HH = H, g = new THREE.PlaneGeometry(W, HH, 12, 10), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, -Math.cos(x / W * Math.PI) * 0.35 * (1 - Math.abs(y / HH) * 0.5)); pos.setY(i, y + HH / 2); }
    g.computeVertexNormals();
    const back = g.clone(); const ix = back.index.array; for (let i = 0; i < ix.length; i += 3) { const tt = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = tt; }
    back.computeVertexNormals();
    out = [{ geo: merge([g, back]) }];
  } else if (t === 'lattice') {
    // Gitterwand (Fachwerk): Rahmen mit X-Streben, w breit, h hoch, 1 tief
    const W = w - gap, HH = H - gap, bt = 0.1, list = [];
    const bar = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1); const b = new THREE.BoxGeometry(bt, L, bt); b.rotateZ(-Math.atan2(x2 - x1, y2 - y1)); b.translate((x1 + x2) / 2, (y1 + y2) / 2, 0); list.push(b); };
    bar(-W / 2, 0, -W / 2, HH); bar(W / 2, 0, W / 2, HH); bar(-W / 2, HH, W / 2, HH); bar(-W / 2, 0, W / 2, 0);
    const n = Math.max(1, Math.round(HH / W)); for (let i = 0; i < n; i++) { const y0 = HH * i / n, y1 = HH * (i + 1) / n; bar(-W / 2, y0, W / 2, y1); bar(W / 2, y0, -W / 2, y1); bar(-W / 2, y1, W / 2, y1); }
    out = [{ geo: merge(list) }];
  } else if (t === 'dish') {
    const R = w / 2 - gap, g = new THREE.SphereGeometry(R, 24, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38); g.translate(0, R * 0.95, 0);
    const st = new THREE.CylinderGeometry(0.12, 0.12, R * 0.4, 8); st.translate(0, R * 0.2, 0);
    const ant = new THREE.CylinderGeometry(0.04, 0.04, R * 0.9, 6); ant.translate(0, R * 0.7, 0);
    out = [{ geo: merge([g, st]) }, { geo: merge([ant]), mat: 'lgray' }];
  } else if (t === 'flag') {
    const pole = new THREE.CylinderGeometry(0.06, 0.06, H, 8); pole.translate(-0.4, H / 2, 0);
    const cl = new THREE.PlaneGeometry(1.4, 0.8, 8, 1), pos = cl.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 3) * 0.12);
    cl.computeVertexNormals(); cl.translate(0.3, H - 0.45, 0);
    out = [{ geo: merge([pole]), mat: 'lgray' }, { geo: merge([cl]) }];
  } else if (t === 'barrel') {
    const g = new THREE.CylinderGeometry(0.36, 0.36, H - gap, 16); g.scale(1, 1, 1); const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / ((H - gap) / 2); const k = 1 + 0.12 * (1 - y * y); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
    g.computeVertexNormals(); g.translate(0, (H - gap) / 2, 0);
    const r1 = new THREE.TorusGeometry(0.4, 0.03, 6, 16); r1.rotateX(Math.PI / 2); const r2 = r1.clone(); r1.translate(0, (H - gap) * 0.25, 0); r2.translate(0, (H - gap) * 0.75, 0);
    out = [{ geo: merge([g]) }, { geo: merge([r1, r2]), mat: 'dgray' }];
  } else if (t === 'crate') {
    const b = rbox(w - gap, H - gap, d - gap, 0.03); b.translate(0, (H - gap) / 2, 0);
    const list = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const e = rbox(0.12, H - gap, 0.12, 0.02); e.translate(sx * ((w - gap) / 2 - 0.04), (H - gap) / 2, sz * ((d - gap) / 2 - 0.04)); list.push(e); }
    const x1 = new THREE.BoxGeometry((w - gap) * 1.3, 0.1, 0.06); x1.rotateZ(0.7); x1.translate(0, (H - gap) / 2, (d - gap) / 2 + 0.02); const x2 = x1.clone(); x2.rotateY(Math.PI);
    out = [{ geo: merge([b]) }, { geo: merge([...list, x1, x2]), mat: 'dbrown' }];
  } else if (t === 'ladder') {
    const list = []; for (const x of [-0.35, 0.35]) { const r = new THREE.BoxGeometry(0.08, H, 0.08); r.translate(x, H / 2, 0); list.push(r); }
    for (let y = 0.25; y < H; y += 0.4) { const r = new THREE.BoxGeometry(0.7, 0.06, 0.06); r.translate(0, y, 0); list.push(r); }
    out = [{ geo: merge(list) }];
  } else if (t === 'plant') {
    const list = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const l = new THREE.ConeGeometry(0.1, 0.7, 4); l.translate(0, 0.35, 0); l.rotateZ(0.5); l.rotateY(a); l.translate(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05); list.push(l); }
    const c = new THREE.ConeGeometry(0.1, 0.8, 4); c.translate(0, 0.4, 0); list.push(c);
    out = [{ geo: merge(list) }];
  } else if (t === 'hbar') {
    // waagerechte Stange (w lang in x), auf Höhe h Platten
    const g = new THREE.CylinderGeometry(0.1, 0.1, w - 0.1, 10); g.rotateZ(Math.PI / 2); g.translate(0, H, 0);
    out = [{ geo: merge([g]) }];
  } else if (t === 'sheep') {
    const body = new THREE.SphereGeometry(0.55, 12, 8); body.scale(1, 0.8, 1.35); body.translate(0, 0.75, 0);
    const legs = []; for (const x of [-0.25, 0.25]) for (const z of [-0.4, 0.4]) { const l = new THREE.CylinderGeometry(0.08, 0.08, 0.45, 6); l.translate(x, 0.22, z); legs.push(l); }
    const head = new THREE.SphereGeometry(0.24, 10, 8); head.scale(0.9, 1, 1.2); head.translate(0, 0.95, -0.75);
    out = [{ geo: merge([body]) }, { geo: merge([...legs, head]), mat: 'black' }];
  } else if (t === 'umbrella') {
    // Sonnenschirm-Dach: flacher Kegel in Segmenten (zwei Farben im Wechsel)
    const R = w / 2, n = 8, A = [], B = [];
    for (let i = 0; i < n; i++) { const g = new THREE.ConeGeometry(R, H, n, 1, true, i / n * Math.PI * 2, Math.PI * 2 / n); g.translate(0, H / 2, 0); (i % 2 ? A : B).push(g); }
    const under = []; for (let i = 0; i < n; i++) { const g = new THREE.ConeGeometry(R * 0.98, H * 0.98, n, 1, true, i / n * Math.PI * 2, Math.PI * 2 / n); const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const tt = ix[k]; ix[k] = ix[k + 2]; ix[k + 2] = tt; } g.computeVertexNormals(); g.translate(0, H / 2 - 0.02, 0); under.push(g); }
    const tip = new THREE.SphereGeometry(0.1, 8, 6); tip.translate(0, H + 0.04, 0);
    out = [{ geo: merge([...A, tip]) }, { geo: merge(B), mat: '$c2' }, { geo: merge(under), mat: '$c2' }];
  } else if (t === 'rotor') {
    // Windmühlen-Flügelkreuz: Nabe (Achse in z), 4 Ruten mit Gitter und Segeltuch; Mitte = Teilmitte, Höhe h = Nabenhöhe
    const R = w / 2, cy = H, fr = [], sails = [];
    const hub = new THREE.CylinderGeometry(0.45, 0.45, 0.8, 16); hub.rotateX(Math.PI / 2); hub.translate(0, cy, 0); fr.push(hub);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.26, ca = Math.cos(a), sa = Math.sin(a), pc = -sa, ps = ca;
      const sp = new THREE.BoxGeometry(R, 0.16, 0.16); sp.rotateZ(a); sp.translate(ca * R / 2, cy + sa * R / 2, 0.2); fr.push(sp);
      for (let k = 0; k < 5; k++) { const t = 0.3 + k * 0.17; const rb = new THREE.BoxGeometry(0.08, 1.1, 0.08); rb.rotateZ(a); rb.translate(ca * R * t + pc * 0.55, cy + sa * R * t + ps * 0.55, 0.22); fr.push(rb); }
      const sl = new THREE.BoxGeometry(R * 0.68, 1.0, 0.04); sl.rotateZ(a); sl.translate(ca * R * 0.64 + pc * 0.55, cy + sa * R * 0.64 + ps * 0.55, 0.28); sails.push(sl);
    }
    out = [{ geo: merge(fr) }, { geo: merge(sails), mat: '$c2' }];
  } else if (t === 'roomlamp') {
    // Zimmerlampe (Steh- oder Tischlampe): Fuß, dünner Ständer, Stoffschirm, Glühbirne
    const HH = Math.max(H, 1.6), R = Math.max(0.42, w * 0.55);
    const base = new THREE.CylinderGeometry(0.34, 0.4, 0.12, 18); base.translate(0, 0.06, 0);
    const pole = new THREE.CylinderGeometry(0.05, 0.05, HH - 0.55, 8); pole.translate(0, 0.12 + (HH - 0.55) / 2, 0);
    const shade = new THREE.CylinderGeometry(R * 0.6, R, 0.62, 20, 1, true); shade.translate(0, HH - 0.31, 0);
    const sh2 = shade.clone(); const ix = sh2.index.array; for (let k = 0; k < ix.length; k += 3) { const tt = ix[k]; ix[k] = ix[k + 2]; ix[k + 2] = tt; } sh2.computeVertexNormals();
    const bulb = new THREE.SphereGeometry(0.14, 10, 8); bulb.translate(0, HH - 0.45, 0);
    out = [{ geo: merge([base, pole]) }, { geo: merge([shade, sh2]), mat: '$c2' }, { geo: merge([bulb]), mat: 'tyellow' }];
  } else if (t === 'leaf') {
    // Blätter-Element: gelappte flache Platte mit Noppen (wie Bausatz-Bäume)
    const R = Math.min(w, d) / 2, sh = new THREE.Shape(), n = 9;
    for (let i = 0; i <= n * 8; i++) { const a = i / (n * 8) * Math.PI * 2, rr = R * (0.88 + 0.12 * Math.cos(a * n)) * (1 - 0.05 * Math.sin(a * 3 + w)); const x = Math.cos(a) * rr, z = Math.sin(a) * rr; i ? sh.lineTo(x, z) : sh.moveTo(x, z); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: PH - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.04, bevelSegments: 1, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0);
    const list = [g]; const st = []; studs(w, d, PH - 0.02, st);
    st.forEach((q) => { q.computeBoundingBox(); const c = q.boundingBox.getCenter(new THREE.Vector3()); if (Math.hypot(c.x, c.z) < R * 0.62) list.push(q); });
    out = [{ geo: merge(list) }];
  } else if (t === 'fig') {
    // Spielfigur: Beine, Hüfte, Oberkörper, Arme, Hände, Kopf mit Noppe, Haare
    const legs = []; [-0.24, 0.24].forEach((x) => { const l = rbox(0.42, 1.2, 0.56, 0.05); l.translate(x, 0.6, 0); legs.push(l); const f = rbox(0.42, 0.16, 0.66, 0.04); f.translate(x, 0.08, 0.05); legs.push(f); });
    const hip = rbox(0.96, 0.18, 0.56, 0.04); hip.translate(0, 1.29, 0); legs.push(hip);
    const torso = new THREE.CylinderGeometry(0.42, 0.56, 1.28, 4, 1); torso.rotateY(Math.PI / 4); torso.scale(1.18, 1, 0.62); torso.translate(0, 2.02, 0);
    const arms = []; [-1, 1].forEach((sg) => { const a = new THREE.CylinderGeometry(0.15, 0.17, 0.95, 10); a.rotateZ(sg * 0.18); a.translate(sg * 0.55, 2.05, 0.04); arms.push(a); });
    const hands = []; [-1, 1].forEach((sg) => { const hnd = new THREE.SphereGeometry(0.14, 10, 8); hnd.translate(sg * 0.64, 1.52, 0.08); hands.push(hnd); });
    const neck = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10); neck.translate(0, 2.7, 0);
    const head = new THREE.CylinderGeometry(0.33, 0.33, 0.62, 20); head.translate(0, 3.06, 0);
    const hs = new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12); hs.translate(0, 3.42, 0);
    const eyes = []; [-0.11, 0.11].forEach((x) => { const e = new THREE.SphereGeometry(0.045, 6, 5); e.translate(x, 3.1, 0.31); eyes.push(e); });
    const hair = new THREE.SphereGeometry(0.38, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.56); hair.scale(1, 1.1, 1); hair.translate(0, 3.24, -0.03);
    out = [{ geo: merge(legs), mat: '$c2' }, { geo: merge([torso, ...arms]) }, { geo: merge([...hands, neck, head]), mat: 'lyellow' }, { geo: merge(eyes), mat: 'black' }, { geo: merge([hair]), mat: '$c3' }];
    if (p.c3 === 'none') out.pop();
  } else {
    const b = rbox(w - gap, H - gap, d - gap); b.translate(0, H / 2, 0); out = [{ geo: merge([b]) }];
  }
  GEO.set(key, out);
  return out;
}

/* ---------- Materialien ---------- */
const MAT = new Map();
export function mat(color, opt = {}) {
  const k = color + (opt.ghost ? ':g' : '') + (opt.hi ? ':h' : '');
  if (MAT.has(k)) return MAT.get(k);
  const C = COLORS[color] || COLORS.white;
  let m;
  if (opt.ghost) {
    m = new THREE.MeshStandardMaterial({ color: C.hex, transparent: true, opacity: 0.35, roughness: 0.4, depthWrite: false, emissive: new THREE.Color(C.hex), emissiveIntensity: 0.35 });
  } else if (C.trans) {
    m = new THREE.MeshPhysicalMaterial({ color: C.hex, transparent: true, opacity: C.trans, roughness: 0.06, metalness: 0, transmission: 0, depthWrite: false, emissive: new THREE.Color(C.hex), emissiveIntensity: C.glow || 0.05 });
  } else {
    m = new THREE.MeshStandardMaterial({ color: C.hex, roughness: C.rough ?? 0.3, metalness: C.metal ?? 0, envMapIntensity: 0.9 });
  }
  MAT.set(k, m);
  return m;
}

/* ---------- Teil als Mesh ---------- */
/** Mesh-Gruppe eines Teils in Weltlage. p = {t,w,d,h,c,x,y,z,r} (x/z = Ecke der Grundfläche in Noppen, y in Platten) */
export function partMesh(p, opt = {}) {
  const g = new THREE.Group();
  for (const piece of partGeo(p)) {
    const m = new THREE.Mesh(piece.geo, mat(opt.ghost ? p.c : matOf(piece, p), opt));
    m.castShadow = !opt.ghost; m.receiveShadow = !opt.ghost;
    g.add(m);
  }
  place(g, p);
  g.userData.part = p;
  return g;
}
export function footprint(p) { return (p.r || 0) % 2 ? [p.d, p.w] : [p.w, p.d]; }
export function place(obj, p) {
  const [fw, fd] = footprint(p);
  obj.position.set(p.x + fw / 2, p.y * PH, p.z + fd / 2);
  obj.rotation.set(0, -(p.r || 0) * Math.PI / 2, 0);
}

/* ---------- Ganze Modelle zusammenbacken (schnell für Vitrine/Start) ---------- */
export function bakeModel(parts) {
  const byMat = new Map();
  const tmp = new THREE.Object3D();
  for (const p of parts) {
    const [fw, fd] = footprint(p);
    tmp.position.set(p.x + fw / 2, p.y * PH, p.z + fd / 2); tmp.rotation.set(0, -(p.r || 0) * Math.PI / 2, 0); tmp.updateMatrix();
    for (const piece of partGeo(p)) {
      const mk = matOf(piece, p);
      const g = piece.geo.clone(); g.applyMatrix4(tmp.matrix);
      if (!byMat.has(mk)) byMat.set(mk, []);
      byMat.get(mk).push(g);
    }
  }
  const grp = new THREE.Group();
  for (const [mk, list] of byMat) {
    const geo = mergeGeometries(list, false); list.forEach((x) => x.dispose());
    const m = new THREE.Mesh(geo, mat(mk)); m.castShadow = true; m.receiveShadow = true;
    if (COLORS[mk] && COLORS[mk].trans) m.renderOrder = 2;
    grp.add(m);
  }
  return grp;
}
