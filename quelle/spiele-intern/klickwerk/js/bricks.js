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
  peach: { hex: '#fbd5b8', name: 'Pfirsich' },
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
  dome: 'Kuppel', rock: 'Fels', roomlamp: 'Lampe', rotor: 'Flügelkreuz', umbrella: 'Schirm', hbar: 'Querstange', sheep: 'Schaf', rtile: 'Rundfliese', sail: 'Segel', lattice: 'Gitter', dish: 'Schüssel', flag: 'Fahne', barrel: 'Fass', crate: 'Kiste', ladder: 'Leiter', plant: 'Pflanze', lantern: 'Laternenhaus', hull: 'Rumpf', window: 'Fenster', leaf: 'Blätter', fl: 'Beine', ft: 'Oberkörper', fh: 'Kopf', fr: 'Haare', al: 'Beine', at: 'Oberkörper', ah: 'Kopf', ar: 'Haare', axle: 'Achse', rim: 'Felge', tire: 'Reifen', flower: 'Blume', bush: 'Busch', wheel: 'Rad', bar: 'Stange', fence: 'Zaun', arch: 'Bogen', lamp: 'Laterne', door: 'Tür',
};
export function partLabel(p) {
  const n = PART_NAMES[p.t] || 'Teil';
  if (isFigPart(p.t)) return (p.t === 'fr' && p.v) || (p.t === 'ar' && p.v === 9) ? (p.v === 2 || p.v === 9 ? 'Helm' : 'Mütze') : n;
  if (p.t === 'axle' || p.t === 'rim' || p.t === 'tire') return `${n} ${['S', 'M', 'L', 'XL', 'XXL'][(p.v || 0) % 10]}${p.t === 'rim' && p.v >= 10 ? ' Speichen' : ''}`;
  if (['flower', 'bush', 'wheel', 'lamp', 'rock', 'flag', 'barrel', 'plant', 'dish', 'sail', 'sheep', 'hbar', 'roomlamp'].includes(p.t)) return n;
  if (p.t === 'bar') return `${n} ${p.h > 3 ? 'lang' : 'kurz'}`;
  return `${n} ${Math.min(p.w, p.d)}×${Math.max(p.w, p.d)}`;
}
export const partKey = (p) => `${p.t}:${p.w}x${p.d}:${p.h}${isFigPart(p.t) || WPART[p.t] ? ':v' + (p.v || 0) : ''}`;
// gleiche Teile für die Ablage (Drehung egal)
export const trayKey = (p) => `${p.t}:${Math.min(p.w, p.d)}x${Math.max(p.w, p.d)}:${p.h}:${p.c}:${p.c2 || ''}:${p.c3 || ''}${isFigPart(p.t) || WPART[p.t] ? ':' + (p.c4 || '') + ':' + (p.v || 0) : ''}`;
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
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, h / 2 - 0.005));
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
  } else if (WPART[t]) {
    out = wheelGeo(t, p.v || 0);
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
  } else if (isFigPart(t)) {
    out = figGeo(p);
  } else {
    const b = rbox(w - gap, H - gap, d - gap); b.translate(0, H / 2, 0); out = [{ geo: merge([b]) }];
  }
  GEO.set(key, out);
  return out;
}

/* ---------- Räder zum Selberbauen: Achse (Halter + Stab), Felge, Reifen ----------
   v = Größe (0 S Ø1,44 · 1 M Ø1,9 · 2 L Ø2,4 · 3 XL Ø3,0 · 4 XXL Ø3,6) + 10 bei Speichenfelge. Achse quer (x), Grundfläche 1×d. */
export const WSIZE = [{ D: 1.44, d: 2, h: 4 }, { D: 1.9, d: 2, h: 5 }, { D: 2.4, d: 3, h: 6 }, { D: 3.0, d: 3, h: 8 }, { D: 3.6, d: 4, h: 9 }];
export const WPART = { axle: 1, rim: 1, tire: 1 };
function wheelGeo(t, v) {
  const S = WSIZE[v % 10] || WSIZE[0], R = S.D / 2, cy = R, tw = 0.66;
  const ax = (g) => { g.rotateZ(Math.PI / 2); g.translate(0, cy, 0); return g; };
  if (t === 'axle') {
    const pin = ax(new THREE.CylinderGeometry(0.09, 0.09, 1.04, 10));
    const hold = rbox(0.34, 0.42, 0.42, 0.05); hold.translate(0.4, cy, 0);
    return [{ geo: merge([pin]), mat: 'lgray' }, { geo: merge([hold]) }];
  }
  if (t === 'rim') {
    const rr = R * 0.62, list = [ax(new THREE.CylinderGeometry(rr, rr, tw - 0.06, 24)), ax(new THREE.CylinderGeometry(rr * 0.35, rr * 0.35, tw + 0.04, 14))];
    const dark = [];
    if (v >= 10) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, sp = new THREE.BoxGeometry(tw + 0.02, rr * 0.9, 0.06); sp.translate(0, rr * 0.45, 0); sp.rotateX(a); sp.translate(0, cy, 0); list.push(sp); }
    else for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = new THREE.CylinderGeometry(rr * 0.14, rr * 0.14, tw + 0.02, 8); h.rotateZ(Math.PI / 2); h.translate(0, cy + Math.sin(a) * rr * 0.62, Math.cos(a) * rr * 0.62); dark.push(h); }
    const out = [{ geo: merge(list) }]; if (dark.length) out.push({ geo: merge(dark), mat: 'dgray' });
    return out;
  }
  // Reifen: Gummiring mit Profil, innen offen (Felge sichtbar)
  const ri = R * 0.6, list = [];
  const outer = new THREE.CylinderGeometry(R, R, tw, 32, 1, true), inner = new THREE.CylinderGeometry(ri, ri, tw, 24, 1, true);
  const ix = inner.index.array; for (let k = 0; k < ix.length; k += 3) { const tt = ix[k]; ix[k] = ix[k + 2]; ix[k + 2] = tt; } inner.computeVertexNormals();
  const s1 = new THREE.RingGeometry(ri, R, 32); s1.rotateX(-Math.PI / 2); s1.translate(0, tw / 2, 0); const s2 = s1.clone(); s2.rotateX(Math.PI);
  [outer, inner, s1, s2].forEach((g) => list.push(ax(g)));
  const n = Math.round(R * 18);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = new THREE.BoxGeometry(tw * 0.9, 0.06, R * 0.22); b.translate(0, R + 0.015, 0); b.rotateX(a); b.translate(0, cy, 0); list.push(b); }
  return [{ geo: merge(list) }];
}

/* ---------- Figuren zum Selberbauen ----------
   Jede Figur besteht aus 4 Teilen (Grundfläche 2×1, Blick +z), die genau aufeinander passen:
   Beine (h 3), Oberkörper (h 3), Kopf (h 2), Haare/Mütze/Helm (h 1, optional).
   Klassische Figur: fl ft fh fr · Anime-Figur (Chibi): al at ah ar.
   Farben: Beine c = Hose (v = 0 Hose, 1 Rock, 2 Hakama) · Oberkörper c = Oberteil, c2 = Hose, c4 = Akzent (v = Outfit)
   Kopf c = Haut, c4 = Augen (v = Augen + 10 × Mund) · Haare c = Haarfarbe, c4 = Haarband (v = Frisur/Mütze).
   Outfits: 0 schlicht, 1 Uniform (Kragen, Krawatte), 2 Matrosenkragen mit Schleife, 3 Schürze, 4 Kleid mit Schleife,
   5 Latzhose, 6 Overall/Einsatzanzug (Gürtel, Reflexstreifen), 7 Schreingewand (weite Ärmel, Schärpe), 8 Kittel (Arzt), 9 Polizei (Abzeichen, Gürtel).
   Münder: 0 Lächeln, 1 breites Grinsen, 2 offen lachend, 3 kleines „o“, 4 Katzenmund „ω“. */
export const FIG_SEG = { fl: 0, ft: 3, fh: 6, fr: 8, al: 0, at: 3, ah: 6, ar: 8 };
export const FIG_H = { fl: 3, ft: 3, fh: 2, fr: 1, al: 3, at: 3, ah: 2, ar: 1 };
export const FIG_NEXT = { fl: 'ft', ft: 'fh', fh: 'fr', al: 'at', at: 'ah', ah: 'ar' };
export const isFigPart = (t) => t in FIG_SEG;
const HY = 2.38, HR = 0.66; // Anime: Kopfmitte und -radius
function sph(r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 14, hs = 10) { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); g.translate(x, y, z); return g; }
function coneTo(r, len, x, y, z, dx, dy, dz, seg = 7) {
  const g = new THREE.ConeGeometry(r, len, seg); g.translate(0, len / 2, 0);
  const v = new THREE.Vector3(dx, dy, dz).normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); g.translate(x, y, z); return g;
}
function arc(r, tube, x, y, z, a0, len) { const g = new THREE.TorusGeometry(r, tube, 5, 12, len); g.rotateZ(a0); g.translate(x, y, z); return g; }
function headPt(dx, dy, dz, k = 1) { const v = new THREE.Vector3(dx, dy, dz).normalize(); return [v.x * HR * 1.05 * k, HY + v.y * HR * 0.95 * k, v.z * HR * 0.95 * k]; }
function frustum(rt, rb, h, y0, seg = 20) { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(0, y0 + h / 2, 0); return g; }
/** Liste [{geo-Liste, mat}] → zusammengeführt, leere weg */
function pack(groups) { return groups.filter((g) => g[0].length).map(([list, mat]) => (mat ? { geo: merge(list), mat } : { geo: merge(list) })); }
/** Mund vorn am Kopf: zf = Gesichtsebene, s = Größe */
function mouth(mo, y, zf, s, black, red, white, pink) {
  if (mo === 1) { const m = new THREE.CircleGeometry(0.1 * s, 14, Math.PI, Math.PI); m.scale(1.25, 0.8, 1); m.translate(0, y + 0.03 * s, zf); red.push(m); const t = rbox(0.2 * s, 0.035 * s, 0.02, 0.01); t.translate(0, y + 0.012 * s, zf + 0.006); white.push(t); }
  else if (mo === 2) { const m = new THREE.CircleGeometry(0.1 * s, 14, Math.PI, Math.PI); m.translate(0, y + 0.04 * s, zf); red.push(m); const t = new THREE.CircleGeometry(0.05 * s, 10, Math.PI, Math.PI); t.translate(0, y - 0.015 * s, zf + 0.005); pink.push(t); }
  else if (mo === 3) { const m = new THREE.TorusGeometry(0.045 * s, 0.02 * s, 6, 12); m.scale(1, 1.25, 1); m.translate(0, y, zf); black.push(m); }
  else if (mo === 4) { [-1, 1].forEach((sg) => black.push(arc(0.04 * s, 0.016 * s, sg * 0.04 * s, y + 0.02 * s, zf, Math.PI, Math.PI))); }
  else black.push(arc(0.075 * s, 0.022 * s, 0, y + 0.035 * s, zf, Math.PI, Math.PI));
}

/* ----- Anime-Figur ----- */
function animeLegs(b) {
  const legs = [], shoes = [];
  if (b === 3) { // sitzend wie bei echten Spielfiguren: Beine waagerecht nach vorn (nur Hüftgelenk), Schuhspitzen nach oben
    const belt = rbox(0.8, 0.12, 0.54, 0.04); belt.translate(0, 0.36, 0); legs.push(belt);
    [-0.19, 0.19].forEach((x) => { const t = rbox(0.32, 0.32, 0.86, 0.06); t.translate(x, 0.16, 0.26); legs.push(t); const so = rbox(0.36, 0.42, 0.2, 0.07); so.translate(x, 0.24, 0.74); shoes.push(so); });
    return pack([[legs], [shoes, 'dbrown']]);
  }
  [-0.19, 0.19].forEach((x) => { const l = rbox(0.32, 0.6, 0.42, 0.06); l.translate(x, 0.5, 0); legs.push(l); const s = rbox(0.36, 0.22, 0.6, 0.08); s.translate(x, 0.11, 0.06); shoes.push(s); });
  const belt = rbox(0.8, 0.12, 0.54, 0.04); belt.translate(0, 0.82, 0); legs.push(belt);
  if (b === 1) legs.push(frustum(0.43, 0.55, 0.36, 0.5, 24));
  if (b === 2) legs.push(frustum(0.44, 0.56, 0.66, 0.2, 24));
  return pack([[legs], [shoes, 'dbrown']]);
}
function animeTorso(o) {
  const body = [], skin = [], white = [], acc = [], low = [], gold = [], dg = [];
  const torso = rbox(0.76, 0.86, 0.5, 0.12); torso.translate(0, 1.2, 0); body.push(torso);
  const col = rbox(0.6, 0.1, 0.52, 0.04); col.translate(0, 1.6, 0); white.push(col);
  const tie = () => { const t = new THREE.ConeGeometry(0.13, 0.32, 3); t.rotateZ(Math.PI); t.rotateY(Math.PI / 6); t.scale(1, 1, 0.4); t.translate(0, 1.42, 0.27); acc.push(t); };
  const bow = (y, s = 1) => { [-1, 1].forEach((sg) => acc.push(sph(0.1 * s, sg * 0.1 * s, y, 0.28, 1.2, 0.8, 0.5, 8, 6))); acc.push(sph(0.05 * s, 0, y, 0.3, 1, 1, 0.6, 8, 6)); };
  const wide = o === 7;
  [-1, 1].forEach((sg) => {
    const a = wide ? new THREE.CylinderGeometry(0.15, 0.22, 0.66, 10) : new THREE.CylinderGeometry(0.12, 0.13, 0.66, 10); a.rotateZ(sg * 0.06); a.translate(sg * (wide ? 0.52 : 0.49), 1.25, 0); body.push(a);
    body.push(sph(0.14, sg * 0.47, 1.52, 0, 1, 0.8, 1, 10, 8)); skin.push(sph(0.12, sg * 0.51, 0.86, 0.02, 1, 1, 1, 10, 8));
  });
  if (o === 0 || o === 1) tie();
  if (o === 1) [1.28, 1.06].forEach((y) => gold.push(sph(0.035, 0.13, y, 0.26, 1, 1, 0.5, 6, 5)));
  if (o === 2) { const sc = rbox(0.82, 0.07, 0.58, 0.03); sc.translate(0, 1.6, -0.02); white.push(sc); const st = rbox(0.6, 0.04, 0.02, 0.01); st.translate(0, 1.52, 0.262); white.push(st); bow(1.42); }
  if (o === 3) { const ap = rbox(0.56, 0.72, 0.03, 0.02); ap.translate(0, 1.15, 0.262); white.push(ap); [-1, 1].forEach((sg) => { const s = rbox(0.06, 0.2, 0.03, 0.01); s.translate(sg * 0.22, 1.56, 0.262); white.push(s); }); const pk = rbox(0.3, 0.12, 0.02, 0.01); pk.translate(0, 0.98, 0.28); acc.push(pk); }
  if (o === 4) { [-1, 1].forEach((sg) => body.push(sph(0.19, sg * 0.45, 1.55, 0, 1, 0.9, 1, 12, 8))); const fr = rbox(0.66, 0.08, 0.54, 0.03); fr.translate(0, 1.62, 0); white.push(fr); bow(1.42, 1.5); acc.push(sph(0.06, 0, 1.1, 0.27, 1, 1, 0.4, 8, 6)); }
  if (o === 5) { const bib = rbox(0.48, 0.42, 0.03, 0.02); bib.translate(0, 1.0, 0.262); low.push(bib); [-1, 1].forEach((sg) => { const s = rbox(0.08, 0.5, 0.03, 0.01); s.translate(sg * 0.2, 1.38, 0.262); low.push(s); const sb = s.clone(); sb.translate(0, 0, -0.524); low.push(sb); gold.push(sph(0.035, sg * 0.2, 1.2, 0.285, 1, 1, 0.5, 6, 5)); }); }
  if (o === 6) { const bl = rbox(0.8, 0.09, 0.54, 0.03); bl.translate(0, 0.94, 0); gold.push(bl); const pl = rbox(0.5, 0.26, 0.03, 0.02); pl.translate(0, 1.38, 0.262); acc.push(pl); const zp = rbox(0.03, 0.5, 0.02, 0.005); zp.translate(0.12, 1.2, 0.268); dg.push(zp); }
  if (o === 7) { const sash = rbox(0.8, 0.12, 0.54, 0.03); sash.translate(0, 0.92, 0); low.push(sash); [-1, 1].forEach((sg) => { const v = rbox(0.05, 0.36, 0.02, 0.01); v.rotateZ(sg * 0.5); v.translate(sg * 0.1, 1.45, 0.262); acc.push(v); }); }
  if (o === 8) { [-1, 1].forEach((sg) => { const l = rbox(0.12, 0.5, 0.03, 0.01); l.rotateZ(sg * 0.25); l.translate(sg * 0.14, 1.36, 0.262); white.push(l); }); tie(); }
  if (o === 9) { gold.push(sph(0.06, -0.18, 1.38, 0.265, 1, 1, 0.4, 8, 6)); const bl = rbox(0.8, 0.09, 0.54, 0.03); bl.translate(0, 0.94, 0); dg.push(bl); tie(); }
  return pack([[body], [skin, 'peach'], [white, 'white'], [acc, '$c4'], [low, '$c2'], [gold, 'gold'], [dg, 'dgray']]);
}
function animeHead(v) {
  const ex = v % 10, mo0 = Math.floor(v / 10) % 10, mo = mo0 || [0, 2, 3, 0][ex] || 0;
  const skin = [], white = [], iris = [], black = [], blush = [], red = [], drop = [];
  skin.push(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10).translate(0, 1.7, 0));
  skin.push(sph(HR, 0, HY, 0, 1.05, 0.95, 0.95, 24, 18));
  [-1, 1].forEach((sg) => skin.push(sph(0.1, sg * 0.69, HY - 0.05, 0, 0.5, 1, 0.8, 8, 6)));
  const ey = HY - 0.06;
  [-1, 1].forEach((sg) => {
    const x = sg * 0.25, zf = 0.565;
    const E = (g, list) => { g.rotateY(sg * 0.42); g.translate(x, ey, zf); list.push(g); };
    if (ex === 1) E(arc(0.13, 0.03, 0, -0.02, 0.03, 0, Math.PI), black);
    else {
      const big = ex === 2 ? 1.08 : 1;
      E(sph(0.175 * big, 0, 0, 0, 0.82, 1.18, 0.3), white);
      E(sph(0.14 * big, 0, -0.025, 0.022, 0.8, 1.12, 0.28), iris);
      E(sph(ex === 2 ? 0.045 : 0.075, 0, -0.03, 0.04, 0.85, 1.15, 0.28, 10, 8), black);
      E(sph(0.045, sg * 0.045, 0.08, 0.062, 1, 1, 0.45, 8, 6), white);
      E(sph(0.024, -sg * 0.05, -0.09, 0.058, 1, 1, 0.45, 6, 5), white);
      E(arc(0.165, 0.026, 0, -0.01, 0.03, Math.PI * 0.12, Math.PI * 0.76), black);
    }
    if (ex === 3) { const br = rbox(0.24, 0.05, 0.05, 0.02); br.rotateZ(sg * 0.35); br.translate(0, 0.31, 0.01); E(br, black); }
    blush.push(sph(0.075, sg * 0.4, HY - 0.25, 0.5, 1.1, 0.5, 0.3, 8, 6));
  });
  mouth(mo, HY - 0.36, 0.602, 1.25, black, red, white, blush);
  if (ex === 2) drop.push(sph(0.06, 0.55, HY + 0.3, 0.4, 0.8, 1.2, 0.6, 8, 6));
  return pack([[skin, 'peach'], [white, 'white'], [black, 'black'], [blush, 'pink'], [iris, '$c4'], [red, 'dred'], [drop, 'tblue']]);
}
function animeHair(hs) {
  const hair = [], acc = [], band = [], extra = [], visor = [];
  if (hs === 9) { // Pilotenhelm: offenes Gesicht, hochgeklapptes Visier, Streifen, Ohrschützer
    const h = new THREE.SphereGeometry(HR + 0.1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.4); h.scale(1.06, 1, 1); h.translate(0, HY + 0.04, -0.02); hair.push(h);
    const b = new THREE.SphereGeometry(HR + 0.1, 20, 14, Math.PI, Math.PI, 0, Math.PI * 0.72); b.scale(1.06, 1, 1); b.translate(0, HY + 0.04, -0.02); hair.push(b);
    const st = rbox(0.14, 0.06, 1.0, 0.02); st.translate(0, HY + HR + 0.12, -0.08); acc.push(st);
    const vz = new THREE.CylinderGeometry(HR + 0.16, HR + 0.16, 0.16, 24, 1, true, -Math.PI * 0.32, Math.PI * 0.64); vz.scale(1.06, 1, 1); vz.translate(0, HY + 0.52, 0); visor.push(vz);
    [-1, 1].forEach((sg) => acc.push(sph(0.13, sg * 0.74, HY - 0.02, 0, 0.5, 1, 1, 10, 8)));
    return pack([[hair], [acc, '$c4'], [visor, 'tblue']]);
  }
  const cap = new THREE.SphereGeometry(HR + 0.05, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42); cap.scale(1.06, 0.98, 0.98); cap.translate(0, HY + 0.02, -0.02); hair.push(cap);
  const backH = new THREE.SphereGeometry(HR + 0.05, 20, 14, Math.PI, Math.PI, 0, Math.PI * (hs === 2 || hs === 5 ? 0.78 : 0.68)); backH.scale(1.06, 0.98, 0.98); backH.translate(0, HY + 0.02, -0.02); hair.push(backH);
  const sideL = (len) => [-1, 1].forEach((sg) => hair.push(sph(0.13, sg * 0.67, HY - len * 0.3, 0.2, 0.62, 2.2 + len * 1.5, 1.15, 10, 10)));
  const fringe = (spiky) => { hair.push(sph(0.5, 0, HY + 0.47, 0.26, 1.3, 0.55, 0.85, 18, 10)); for (let i = -2; i <= 2; i++) { const [x, y, z] = headPt(i * 0.3, 0.5, 0.82, 0.94); hair.push(spiky ? coneTo(0.19, 0.44, x, y + 0.1, z, i * 0.3, -1, 0.5) : coneTo(0.2, 0.34, x, y + 0.09, z, i * 0.14, -1, 0.42)); } };
  const spikes = () => { [[0, 1, -0.2], [0.55, 0.8, -0.3], [-0.55, 0.8, -0.3], [0.35, 0.9, 0.3], [-0.35, 0.9, 0.3], [0.9, 0.3, -0.25], [-0.9, 0.3, -0.25], [0.3, 0.4, -0.95], [-0.3, 0.4, -0.95], [0, 0.75, -0.75], [0.7, 0.55, 0.2], [-0.7, 0.55, 0.2]].forEach(([dx, dy, dz]) => { const [x, y, z] = headPt(dx, dy, dz, 0.86); hair.push(coneTo(0.24, 0.62, x, y, z, dx, dy + 0.25, dz)); }); };
  if (hs === 0 || hs === 6 || hs === 8) { spikes(); fringe(true); sideL(0.2); }
  else if (hs === 1) { fringe(false); sideL(0.6); [-1, 1].forEach((sg) => { hair.push(sph(0.24, sg * 0.86, HY - 0.25, -0.1, 0.85, 2.3, 0.85, 12, 10)); hair.push(coneTo(0.17, 0.4, sg * 0.88, HY - 0.75, -0.1, sg * 0.1, -1, 0)); acc.push(sph(0.1, sg * 0.66, HY + 0.38, -0.08, 1, 1, 1, 10, 8)); }); }
  else if (hs === 2 || hs === 5) { fringe(false); sideL(0.9); for (let i = -1; i <= 1; i++) hair.push(sph(0.24, i * 0.35, HY - 0.5, -0.32, 1.1, 0.8, 0.8, 10, 8)); }
  else if (hs === 3) { fringe(false); sideL(0.5); [[0, HY + 0.55, -0.6, 0.24], [0, HY + 0.3, -0.85, 0.22], [0, HY - 0.05, -0.92, 0.2], [0, HY - 0.4, -0.88, 0.17]].forEach(([x, y, z, r]) => hair.push(sph(r, x, y, z, 1, 1.3, 1, 10, 8))); hair.push(coneTo(0.15, 0.35, 0, HY - 0.5, -0.86, 0, -1, 0.1)); acc.push(sph(0.1, 0, HY + 0.5, -0.66, 1.2, 0.8, 1, 10, 8)); }
  else if (hs === 4) { fringe(false); sideL(1.2); const lh = rbox(1.2, 1.3, 0.22, 0.1); lh.translate(0, HY - 0.75, -0.42); hair.push(lh); hair.push(coneTo(0.05, 0.4, 0, HY + HR * 0.93, 0.05, 0.6, 1, 0.3, 5)); }
  else if (hs === 7) { fringe(false); sideL(0.4); hair.push(sph(0.28, 0, HY + 0.72, -0.12, 1, 0.9, 1, 12, 10)); const st = new THREE.CylinderGeometry(0.025, 0.025, 0.8, 5); st.rotateZ(1.2); st.translate(0, HY + 0.78, -0.12); extra.push(st); }
  if (hs === 5) [-1, 1].forEach((sg) => { const e = new THREE.ConeGeometry(0.2, 0.4, 4); e.rotateY(Math.PI / 4); e.rotateZ(-sg * 0.35); e.translate(sg * 0.4, HY + 0.68, -0.05); hair.push(e); const ei = new THREE.ConeGeometry(0.1, 0.24, 4); ei.rotateY(Math.PI / 4); ei.rotateZ(-sg * 0.35); ei.translate(sg * 0.39, HY + 0.65, 0.04); acc.push(ei); });
  if (hs === 6 || hs === 8) { const b = new THREE.CylinderGeometry(HR * 1.08, HR * 1.08, 0.16, 24, 1, true); b.scale(1.05, 1, 0.97); b.translate(0, HY + 0.3, 0); band.push(b); const k = rbox(0.4, 0.2, 0.06, 0.03); k.translate(0, HY + 0.3, HR * 1.03); (hs === 6 ? extra : acc).push(k); [-1, 1].forEach((sg) => { const tl = rbox(0.1, 0.4, 0.04, 0.02); tl.rotateZ(sg * 0.5); tl.translate(sg * 0.12, HY + 0.1, -HR * 1.05); band.push(tl); }); }
  return pack([[hair], [acc, '$c4'], [band, hs === 6 ? 'dblue' : 'white'], [extra, hs === 6 ? 'silver' : 'red']]);
}

/* ----- klassische Figur ----- */
function classicLegs(b) {
  const legs = [];
  if (b === 3) { // sitzend: Beine waagerecht nach vorn
    const hip = rbox(0.96, 0.18, 0.56, 0.04); hip.translate(0, 0.49, 0); legs.push(hip);
    [-0.24, 0.24].forEach((x) => { const t = rbox(0.42, 0.4, 1.3, 0.05); t.translate(x, 0.2, 0.4); legs.push(t); const f = rbox(0.42, 0.62, 0.16, 0.04); f.translate(x, 0.31, 1.0); legs.push(f); });
    return pack([[legs]]);
  } [-0.24, 0.24].forEach((x) => { const l = rbox(0.42, 1.2, 0.56, 0.05); l.translate(x, 0.6, 0); legs.push(l); const f = rbox(0.42, 0.16, 0.66, 0.04); f.translate(x, 0.08, 0.05); legs.push(f); });
  const hip = rbox(0.96, 0.18, 0.56, 0.04); hip.translate(0, 1.29, 0); legs.push(hip);
  if (b === 1) legs.push(frustum(0.5, 0.62, 0.6, 0.72, 24));
  if (b === 2) legs.push(frustum(0.52, 0.66, 1.1, 0.25, 24));
  return pack([[legs]]);
}
function classicTorso(o) {
  const torso = new THREE.CylinderGeometry(0.42, 0.56, 1.28, 4, 1); torso.rotateY(Math.PI / 4); torso.scale(1.18, 1, 0.62); torso.translate(0, 2.02, 0);
  const body = [torso], skin = [], white = [], acc = [], gold = [], dg = [], yel = [];
  [-1, 1].forEach((sg) => { const a = new THREE.CylinderGeometry(0.15, 0.17, 0.95, 10); a.rotateZ(sg * 0.18); a.translate(sg * 0.55, 2.05, 0.04); body.push(a); skin.push(sph(0.14, sg * 0.64, 1.52, 0.08, 1, 1, 1, 10, 8)); });
  // Vorderfläche des Rumpfs: z ≈ 0.25 (oben 0.19) – Aufdrucke liegen knapp davor
  const fz = (y) => 0.19 + (2.66 - y) / 1.28 * 0.065 + 0.012;
  const plate = (w, h, y, list, x = 0) => { const p = rbox(w, h, 0.02, 0.006); p.rotateX(-0.05); p.translate(x, y, fz(y)); list.push(p); };
  if (o === 1 || o === 8 || o === 9) { const t = new THREE.ConeGeometry(0.1, 0.42, 3); t.rotateZ(Math.PI); t.rotateY(Math.PI / 6); t.scale(1, 1, 0.35); t.translate(0, 2.35, fz(2.35) + 0.01); acc.push(t); plate(0.42, 0.08, 2.6, white); }
  if (o === 3) { plate(0.62, 0.9, 1.95, white); plate(0.28, 0.12, 1.75, acc); }
  if (o === 6) { plate(0.9, 0.08, 1.85, yel); plate(0.82, 0.08, 2.3, yel); const bl = new THREE.CylinderGeometry(0.69, 0.69, 0.1, 4, 1); bl.rotateY(Math.PI / 4); bl.scale(1.18, 1, 0.62); bl.translate(0, 1.47, 0); dg.push(bl); }
  if (o === 8) { [-1, 1].forEach((sg) => plate(0.16, 1.0, 2.0, white, sg * 0.3)); }
  if (o === 9) { gold.push(sph(0.07, -0.22, 2.3, fz(2.3) + 0.02, 1, 1, 0.4, 8, 6)); const bl = new THREE.CylinderGeometry(0.69, 0.69, 0.1, 4, 1); bl.rotateY(Math.PI / 4); bl.scale(1.18, 1, 0.62); bl.translate(0, 1.47, 0); dg.push(bl); }
  if (o === 5) { plate(0.56, 0.55, 1.72, acc); [-1, 1].forEach((sg) => plate(0.08, 0.6, 2.25, acc, sg * 0.22)); }
  if (o === 2 || o === 4) { [-1, 1].forEach((sg) => acc.push(sph(0.11, sg * 0.11, 2.42, fz(2.42) + 0.03, 1.2, 0.8, 0.5, 8, 6))); acc.push(sph(0.05, 0, 2.42, fz(2.42) + 0.05, 1, 1, 0.6, 8, 6)); plate(0.5, 0.08, 2.6, white); }
  return pack([[body], [skin, 'lyellow'], [white, 'white'], [acc, '$c4'], [gold, 'gold'], [dg, 'black'], [yel, 'yellow']]);
}
function classicHead(v) {
  const mo = Math.floor(v / 10) % 10;
  const skin = [new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10).translate(0, 2.7, 0), new THREE.CylinderGeometry(0.33, 0.33, 0.62, 20).translate(0, 3.06, 0), new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12).translate(0, 3.42, 0)];
  const black = [], red = [], white = [], pink = [];
  [-0.11, 0.11].forEach((x) => black.push(sph(0.045, x, 3.12, 0.31, 1, 1, 1, 6, 5)));
  mouth(mo, 2.93, 0.334, 0.95, black, red, white, pink);
  return pack([[skin, 'lyellow'], [black, 'black'], [red, 'dred'], [white, 'white'], [pink, 'pink']]);
}
function classicHair(hs) {
  const main = [], white = [], dark = [], ac = [];
  if (hs === 1) { const c = new THREE.SphereGeometry(0.36, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); c.translate(0, 3.3, 0); main.push(c); const br = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16, 1, false, -Math.PI / 2, Math.PI); br.translate(0, 3.31, 0.22); main.push(br); }
  else if (hs === 2) { const c = new THREE.SphereGeometry(0.4, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); c.scale(1, 0.9, 1); c.translate(0, 3.28, 0); main.push(c); const br = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20); br.translate(0, 3.29, -0.03); main.push(br); const r = rbox(0.12, 0.08, 0.7, 0.03); r.translate(0, 3.64, 0); main.push(r); const sh = rbox(0.24, 0.18, 0.04, 0.02); sh.translate(0, 3.48, 0.38); white.push(sh); }
  else if (hs === 3) { white.push(frustum(0.34, 0.34, 0.16, 3.24)); white.push(sph(0.38, 0, 3.66, 0, 1, 0.75, 1, 16, 10)); }
  else if (hs === 4) { const c = new THREE.SphereGeometry(0.37, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52); c.scale(1, 1.15, 1); c.translate(0, 3.26, 0); main.push(c); ac.push(sph(0.11, 0, 3.72, 0, 1, 1, 1, 10, 8)); ac.push(frustum(0.37, 0.37, 0.1, 3.22)); }
  else if (hs === 5) { main.push(frustum(0.03, 0.37, 0.75, 3.3, 18)); ac.push(frustum(0.37, 0.37, 0.1, 3.24)); ac.push(sph(0.1, 0, 4.06, 0, 1, 1, 1, 10, 8)); } // Zipfel-/Weihnachtsmütze
  else if (hs === 6) { main.push(sph(0.4, 0, 3.32, 0, 1, 1.35, 1, 18, 12)); main.push(frustum(0.42, 0.42, 0.08, 3.24)); dark.push(sph(0.07, 0, 3.86, 0, 1, 1, 1, 8, 6)); white.push(sph(0.08, 0, 3.5, 0.38, 1, 1, 0.4, 8, 6)); } // Bobby-Helm
  else { const h = new THREE.SphereGeometry(0.38, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.56); h.scale(1, 1.1, 1); h.translate(0, 3.24, -0.03); main.push(h); }
  return pack([[main], [white, 'white'], [dark, 'black'], [ac, '$c4']]);
}
/** Geometrie eines Figurenteils, um die Segment-Höhe nach unten verschoben (Ursprung = Unterkante des Teils) */
function figGeo(p) {
  const v = p.v || 0, t = p.t;
  const out = t === 'fl' ? classicLegs(v) : t === 'ft' ? classicTorso(v) : t === 'fh' ? classicHead(v) : t === 'fr' ? classicHair(v)
    : t === 'al' ? animeLegs(v) : t === 'at' ? animeTorso(v) : t === 'ah' ? animeHead(v) : animeHair(v);
  const dy = -FIG_SEG[t] * PH; out.forEach((o) => o.geo.translate(0, dy, 0));
  return out;
}

/* ---------- Materialien ---------- */
const MAT = new Map();
export function mat(color, opt = {}) {
  const k = color + (opt.ghost ? ':g' : '') + (opt.hi ? ':h' : '') + (opt.solid ? ':s' : '');
  if (MAT.has(k)) return MAT.get(k);
  const C = COLORS[color] || COLORS.white;
  let m;
  if (opt.ghost) {
    // Glas-Geister kräftig einfärben (wie in der Teile-Leiste), sonst sieht man sie auf der hellen Matte kaum
    const gc = C.trans ? (color === 'tclear' ? '#6aaee8' : C.hex) : C.hex;
    m = new THREE.MeshStandardMaterial({ color: gc, transparent: true, opacity: 0.35, roughness: 0.4, depthWrite: false, emissive: new THREE.Color(gc), emissiveIntensity: C.trans ? 0.5 : 0.35 });
  } else if (C.trans && opt.solid) {
    // Schale/Teile-Leiste: Glas deutlich sichtbar (kräftiger Farbton, Glanz, eigenes Leuchten), aber noch als Glas erkennbar
    const tint = color === 'tclear' ? '#6aaee8' : C.hex;
    m = new THREE.MeshPhysicalMaterial({ color: tint, transparent: true, opacity: 0.9, roughness: 0.05, metalness: 0.1, clearcoat: 1, depthWrite: true, emissive: new THREE.Color(tint), emissiveIntensity: Math.max(0.3, C.glow || 0) });
  } else if (C.trans) {
    // gesetztes Glas: Klarglas leicht bläulich getönt und etwas dichter, damit es auf der hellen Matte erkennbar bleibt
    const tint = color === 'tclear' ? '#cfe5fa' : C.hex, op = color === 'tclear' ? 0.5 : C.trans;
    m = new THREE.MeshPhysicalMaterial({ color: tint, transparent: true, opacity: op, roughness: 0.06, metalness: 0, transmission: 0, depthWrite: false, emissive: new THREE.Color(tint), emissiveIntensity: C.glow || 0.08 });
  } else {
    m = new THREE.MeshStandardMaterial({ color: C.hex, roughness: C.rough ?? 0.3, metalness: C.metal ?? 0, envMapIntensity: 0.9 });
  }
  MAT.set(k, m);
  return m;
}

const EDGE_MAT = new THREE.LineBasicMaterial({ color: 0x24405e, transparent: true, opacity: 0.9 });
// Geister aus Glas: deutliche Kanten · gesetztes Glas: feine Kante (nur Klarglas, Farbglas ist kräftig genug)
const GHOST_EDGE = new THREE.LineBasicMaterial({ color: 0x1d5d9c, transparent: true, opacity: 0.85, depthWrite: false });
const GLASS_EDGE = new THREE.LineBasicMaterial({ color: 0x5f86ab, transparent: true, opacity: 0.45, depthWrite: false });
const EDGES = new Map();
function edgesOf(geo) { let e = EDGES.get(geo.uuid); if (!e) { e = new THREE.EdgesGeometry(geo, 35); EDGES.set(geo.uuid, e); } return e; }
/* ---------- Teil als Mesh ---------- */
/** Mesh-Gruppe eines Teils in Weltlage. p = {t,w,d,h,c,x,y,z,r} (x/z = Ecke der Grundfläche in Noppen, y in Platten) */
export function partMesh(p, opt = {}) {
  const g = new THREE.Group();
  for (const piece of partGeo(p)) {
    const m = new THREE.Mesh(piece.geo, mat(opt.ghost ? p.c : matOf(piece, p), opt));
    const mc = opt.ghost ? p.c : matOf(piece, p);
    if (COLORS[mc] && COLORS[mc].trans) {
      if (opt.solid) m.add(new THREE.LineSegments(edgesOf(piece.geo), EDGE_MAT));
      else if (opt.ghost) { const e = new THREE.LineSegments(edgesOf(piece.geo), GHOST_EDGE); e.renderOrder = 4; m.add(e); }
      else if (mc === 'tclear') { const e = new THREE.LineSegments(edgesOf(piece.geo), GLASS_EDGE); e.renderOrder = 2; m.add(e); }
    }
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
/* Verdeckte Noppen weglassen (Leistung): eine Noppe, auf der schon ein Teil sitzt, sieht man nie.
   Bei großen Master-Sets spart das ein gutes Drittel aller Dreiecke – wichtig fürs Handy. */
const COVERS = new Set(['brick', 'plate', 'tile', 'slope', 'cheese', 'crate', 'round', 'cone', 'rtile', 'window', 'door', 'fl', 'al', 'lantern', 'hull', 'dome']);
const CK = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
/** Zellen, die von der Unterseite eines (undurchsichtigen) Teils bedeckt sind; set wird ergänzt */
export function coverCells(parts, set = new Set()) {
  for (const q of parts) {
    if (!COVERS.has(q.t) || (COLORS[q.c] && COLORS[q.c].trans) || q.y !== Math.round(q.y)) continue;
    const [fw, fd] = footprint(q);
    for (let x = Math.floor(q.x); x < Math.ceil(q.x + fw); x++) for (let z = Math.floor(q.z); z < Math.ceil(q.z + fd); z++) {
      if (x + 0.5 < q.x || x + 0.5 > q.x + fw || z + 0.5 < q.z || z + 0.5 > q.z + fd) continue;
      set.add(CK(x, q.y, z));
    }
  }
  return set;
}
let STUD = null;
function bodyGeo(p) {
  const key = 'body:' + partKey(p);
  if (GEO.has(key)) return GEO.get(key);
  const H = p.h * PH, gap = 0.02, b = rbox(p.w - gap, H - gap, p.d - gap, 0.05); b.translate(0, H / 2, 0); b.computeBoundingBox();
  GEO.set(key, b); return b;
}
export function bakeModel(parts, cover) {
  const byMat = new Map();
  const tmp = new THREE.Object3D();
  cover = cover || coverCells(parts);
  if (!STUD) { STUD = ni(new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 18, 1)); }
  const push = (mk, g) => { if (!byMat.has(mk)) byMat.set(mk, []); byMat.get(mk).push(g); };
  for (const p of parts) {
    const [fw, fd] = footprint(p);
    tmp.position.set(p.x + fw / 2, p.y * PH, p.z + fd / 2); tmp.rotation.set(0, -(p.r || 0) * Math.PI / 2, 0); tmp.updateMatrix();
    if ((p.t === 'brick' || p.t === 'plate') && p.x === Math.round(p.x) && p.z === Math.round(p.z)) {
      const g = bodyGeo(p).clone(); g.applyMatrix4(tmp.matrix); push(p.c, g);
      const ty = p.y + p.h, sy = ty * PH - 0.01 + STUD_H / 2;
      for (let x = p.x; x < p.x + fw; x++) for (let z = p.z; z < p.z + fd; z++) {
        if (cover.has(CK(x, ty, z))) continue;
        const sg = STUD.clone(); sg.translate(x + 0.5, sy, z + 0.5); push(p.c, sg);
      }
      continue;
    }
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
    if (mk === 'tclear') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 35), GLASS_EDGE); e.renderOrder = 2; e.userData.edges = 1; m.add(e); }
    grp.add(m);
  }
  return grp;
}
