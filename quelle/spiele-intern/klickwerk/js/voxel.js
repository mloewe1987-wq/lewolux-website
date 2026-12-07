// Klickwerk – Voxel-Baukasten: Formen in Noppen/Platten-Raster zeichnen, dann automatisch in echte Steine zerlegen
// Raster: x/z = Noppen, y = Platten (3 Platten = 1 Stein)

const BRICK_SHAPES = [[2, 8], [8, 2], [2, 6], [6, 2], [2, 4], [4, 2], [2, 3], [3, 2], [2, 2], [1, 8], [8, 1], [1, 6], [6, 1], [1, 4], [4, 1], [1, 3], [3, 1], [1, 2], [2, 1], [1, 1]];
const PLATE_SHAPES = [[8, 16], [16, 8], [16, 16], [8, 8], [6, 8], [8, 6], [6, 6], [4, 8], [8, 4], [4, 6], [6, 4], [4, 4], [2, 8], [8, 2], [2, 6], [6, 2], [3, 4], [4, 3], [2, 4], [4, 2], [2, 3], [3, 2], [2, 2], [1, 8], [8, 1], [1, 6], [6, 1], [1, 4], [4, 1], [1, 3], [3, 1], [1, 2], [2, 1], [1, 1]];

export class Vox {
  constructor() {
    this.cells = new Map(); // "x,y,z" -> farbe
    this.tile = new Set(); // Zellen, die als Fliese (glatt) enden sollen
    this.parts = []; // Sonderteile
    this.reserved = new Set();
    this.subOf = new Map(); this.curSub = null;
  }
  /** Unterbau (wie im Bauheft: wird neben dem Modell gebaut und dann aufgesetzt) */
  sub(name, fn) { const o = this.curSub; this.curSub = name; const r = fn(); this.curSub = o; return r; }
  k(x, y, z) { return x + ',' + y + ',' + z; }
  set(x, y, z, c) { const k = this.k(x, y, z); if (c == null) { this.cells.delete(k); this.subOf.delete(k); } else { this.cells.set(k, c); if (this.curSub) this.subOf.set(k, this.curSub); else this.subOf.delete(k); } return this; }
  get(x, y, z) { return this.cells.get(this.k(x, y, z)); }
  /** Quader: x,z Ecke, w×d Noppen, y Platten-Start, h Platten-Höhe */
  box(x, z, w, d, y, h, c) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) this.set(x + i, y + k, z + j, c); return this; }
  /** Steine statt Platten: hb in Steinen */
  bricks(x, z, w, d, y, hb, c) { return this.box(x, z, w, d, y, hb * 3, c); }
  /** Hohle Wand: Rand eines Rechtecks */
  walls(x, z, w, d, y, h, c, fn) {
    for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
      if (i > 0 && j > 0 && i < w - 1 && j < d - 1) continue;
      const col = fn ? fn(i, j, k, c) : c;
      if (col) this.set(x + i, y + k, z + j, col);
    }
    return this;
  }
  /** Zylinder (gefüllt oder Ring) um Mittelpunkt cx,cz (darf .5 sein) */
  cyl(cx, cz, r, y, h, c, ring = 0, fn) {
    const R = Math.ceil(r) + 1;
    for (let i = Math.floor(cx - R); i <= Math.ceil(cx + R); i++) for (let j = Math.floor(cz - R); j <= Math.ceil(cz + R); j++) {
      const dx = i + 0.5 - cx, dz = j + 0.5 - cz, dd = Math.sqrt(dx * dx + dz * dz);
      if (dd > r) continue;
      if (ring && dd < r - ring) continue;
      for (let k = 0; k < h; k++) { const col = fn ? fn(i, k, j, c, Math.atan2(dz, dx)) : c; if (col) this.set(i, y + k, j, col); }
    }
    return this;
  }
  /** Ellipsoid in Weltmaß (Noppen; Höhe in Noppen umgerechnet: 1 Platte = 0,4) */
  ell(cx, cy, cz, rx, ry, rz, c, fn) {
    const y0 = Math.floor((cy - ry) / 0.4), y1 = Math.ceil((cy + ry) / 0.4);
    for (let y = y0; y <= y1; y++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) for (let j = Math.floor(cz - rz); j <= Math.ceil(cz + rz); j++) {
      const dx = (i + 0.5 - cx) / rx, dy = ((y + 0.5) * 0.4 - cy) / ry, dz = (j + 0.5 - cz) / rz;
      if (dx * dx + dy * dy + dz * dz <= 1 && y >= 0) { const col = fn ? fn(i, y, j, c) : c; if (col) this.set(i, y, j, col); }
    }
    return this;
  }
  /** Pyramiden-/Stufendach aus Steinen: schrumpft je Stufe um s */
  steps(x, z, w, d, y, c, stepH = 3, s = 1) {
    while (w > 0 && d > 0) { this.box(x, z, w, d, y, stepH, c); x += s; z += s; w -= 2 * s; d -= 2 * s; y += stepH; }
    return y;
  }
  /** Fliesen-Oberfläche markieren (oberste Lage glatt) */
  smooth(x, z, w, d, y) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) this.tile.add(this.k(x + i, y, z + j)); return this; }
  /** Sonderteil hinzufügen, belegt Zellen */
  part(t, x, z, y, c, o = {}) {
    const p = { t, x, z, y, c, w: o.w || 1, d: o.d || 1, h: o.h ?? 3, r: o.r || 0 };
    if (o.c2) p.c2 = o.c2; if (o.c3) p.c3 = o.c3; if (this.curSub) p.sub = this.curSub;
    const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d;
    if (!o.free) for (let i = 0; i < fw; i++) for (let j = 0; j < fd; j++) for (let k = 0; k < Math.max(1, Math.round(p.h)); k++) {
      this.cells.delete(this.k(x + i, y + k, z + j));
    }
    this.parts.push(p);
    return this;
  }
  /** Satteldach mit Dachsteinen. Firstrichtung entlang x (axis 'x') oder z. */
  gable(x, z, w, d, y, c, axis = 'x', fill = c, ridge = c) {
    let lv = 0;
    if (axis === 'x') {
      let z0 = z, z1 = z + d - 1;
      while (z1 - z0 + 1 >= 4) {
        for (let i = 0; i < w; i++) {
          this.part('slope', x + i, z0, y + lv * 3, c, { w: 1, d: 2, h: 3, r: 0 });
          this.part('slope', x + i, z1 - 1, y + lv * 3, c, { w: 1, d: 2, h: 3, r: 2 });
        }
        if (fill && z1 - z0 + 1 > 4) for (let j = z0 + 2; j <= z1 - 2; j++) { this.box(x, j, 1, 1, y + lv * 3, 3, fill); if (w > 1) this.box(x + w - 1, j, 1, 1, y + lv * 3, 3, fill); }
        z0++; z1--; lv++;
      }
      const rw = z1 - z0 + 1;
      if (rw > 0) this.box(x, z0, w, rw, y + lv * 3, 1, ridge).smooth(x, z0, w, rw, y + lv * 3);
    } else {
      let x0 = x, x1 = x + w - 1;
      while (x1 - x0 + 1 >= 4) {
        for (let j = 0; j < d; j++) {
          this.part('slope', x0, z + j, y + lv * 3, c, { w: 1, d: 2, h: 3, r: 3 });
          this.part('slope', x1 - 1, z + j, y + lv * 3, c, { w: 1, d: 2, h: 3, r: 1 });
        }
        if (fill && x1 - x0 + 1 > 4) for (let i = x0 + 2; i <= x1 - 2; i++) { this.box(i, z, 1, 1, y + lv * 3, 3, fill); if (d > 1) this.box(i, z + d - 1, 1, 1, y + lv * 3, 3, fill); }
        x0++; x1--; lv++;
      }
      const rw = x1 - x0 + 1;
      if (rw > 0) this.box(x0, z, rw, d, y + lv * 3, 1, ridge).smooth(x0, z, rw, d, y + lv * 3);
    }
    return y + lv * 3 + 1;
  }
  /** Walmdach/Pyramide aus Keilen: rundum Dachsteine */
  hip(x, z, w, d, y, c, cap = c) {
    let lv = 0;
    while (w >= 4 && d >= 4) {
      for (let i = 0; i < w; i++) { this.part('slope', x + i, z, y, c, { w: 1, d: 2, r: 0 }); this.part('slope', x + i, z + d - 2, y, c, { w: 1, d: 2, r: 2 }); }
      for (let j = 2; j < d - 2; j++) { this.part('slope', x, z + j, y, c, { w: 1, d: 2, r: 3 }); this.part('slope', x + w - 2, z + j, y, c, { w: 1, d: 2, r: 1 }); }
      x++; z++; w -= 2; d -= 2; y += 3; lv++;
    }
    if (w > 0 && d > 0) this.box(x, z, w, d, y, 1, cap).smooth(x, z, w, d, y);
    return y + 1;
  }
  /** Innenraum entfernen (Zellen, die rundum belegt sind) */
  hollow() {
    // nur tief innenliegende Zellen entfernen (mind. 2 Noppen / 6 Platten Abstand zur Oberfläche),
    // so bleibt eine dicke, durchgehend verbundene Hülle
    const has = (x, y, z) => this.cells.has(this.k(x, y, z));
    const kill = [];
    for (const key of this.cells.keys()) {
      const [x, y, z] = key.split(',').map(Number);
      if (y < 4) continue;
      let inner = true;
      for (let dx = -2; dx <= 2 && inner; dx++) for (let dz = -2; dz <= 2 && inner; dz++) for (const dy of [-6, -3, 0, 3, 6]) if (!has(x + dx, y + dy, z + dz)) { inner = false; break; }
      if (inner) kill.push(key);
    }
    kill.forEach((k) => this.cells.delete(k));
    return this;
  }
  /** In echte Teile zerlegen */
  toParts() {
    const cells = this.cells, used = new Set();
    let minY = Infinity, maxY = -Infinity; const byY = new Map();
    for (const key of cells.keys()) {
      const [x, y, z] = key.split(',').map(Number);
      if (!byY.has(y)) byY.set(y, []);
      byY.get(y).push([x, z]);
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const out = [];
    let curS = null;
    const fits = (x, z, w, d, y, h, c, isTile) => {
      for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
        const kk = this.k(x + i, y + k, z + j);
        if (used.has(kk) || cells.get(kk) !== c || (this.subOf.get(kk) || null) !== curS) return false;
        if (h === 1 && this.tile.has(kk) !== isTile) return false;
        if (h === 3 && this.tile.has(kk)) return false;
      }
      return true;
    };
    for (let y = minY; y <= maxY; y++) {
      const list = byY.get(y); if (!list) continue;
      const flip = y % 2 === 1;
      list.sort((a, b) => flip ? (b[0] - a[0]) || (b[1] - a[1]) : (a[0] - b[0]) || (a[1] - b[1]));
      for (const [x0, z0] of list) {
        const key = this.k(x0, y, z0); if (used.has(key)) continue;
        const c = cells.get(key), isTile = this.tile.has(key); curS = this.subOf.get(key) || null;
        let best = null, bv = 0;
        const tryShapes = (shapes, h) => {
          for (const [w, d] of shapes) {
            if (w * d * h <= bv) continue;
            // Zelle x0,z0 ist die erste in Scanrichtung → Rechteck in Scanrichtung aufspannen
            const x = flip ? x0 - w + 1 : x0, z = flip ? z0 - d + 1 : z0;
            if (fits(x, z, w, d, y, h, c, isTile)) { best = { x, z, w, d, h }; bv = w * d * h; }
          }
        };
        if (!isTile) tryShapes(BRICK_SHAPES, 3);
        tryShapes(PLATE_SHAPES, 1);
        if (!best) continue;
        for (let k = 0; k < best.h; k++) for (let i = 0; i < best.w; i++) for (let j = 0; j < best.d; j++) used.add(this.k(best.x + i, y + k, best.z + j));
        const np = { t: best.h === 3 ? 'brick' : (isTile ? 'tile' : 'plate'), x: best.x, z: best.z, y, w: best.w, d: best.d, h: best.h, c, r: 0 }; if (curS) np.sub = curS; out.push(np);
      }
    }
    return out.concat(this.parts.map((p) => ({ ...p })));
  }
}

/** Teile in Schritte und Tüten aufteilen */
export function planSteps(parts) {
  const basic = (p) => (p.t === 'brick' || p.t === 'plate' || p.t === 'tile' ? 0 : 1);
  const ord = (a, b) => (a.y - b.y) || basic(a) - basic(b) || (a.x - b.x) || (a.z - b.z);
  const main = parts.filter((p) => !p.sub).sort(ord);
  const subs = new Map(); for (const p of parts) if (p.sub) { if (!subs.has(p.sub)) subs.set(p.sub, []); subs.get(p.sub).push(p); }
  // Unterbauten werden eingefügt, sobald das Hauptmodell ihre Höhe erreicht hat
  const blocks = [...subs.entries()].map(([name, l]) => ({ name, l: l.sort(ord), y: Math.min(...l.map((p) => p.y)) })).sort((a, b) => a.y - b.y);
  const seq = []; let mi = 0;
  for (const bl of blocks) { while (mi < main.length && main[mi].y < bl.y) seq.push({ p: main[mi++], s: null }); bl.l.forEach((p) => seq.push({ p, s: bl.name })); }
  while (mi < main.length) seq.push({ p: main[mi++], s: null });
  const total = seq.length;
  const per = total < 60 ? 3 : total < 200 ? 4 : total < 500 ? 5 : 6;
  const steps = [];
  let cur = [], curY = null, curS;
  const flush = () => { if (cur.length) { cur.sub = curS || null; steps.push(cur); } cur = []; };
  for (const { p, s } of seq) {
    if (cur.length && (s !== curS || cur.length >= per || (p.y !== curY && cur.length >= 2) || p.y - curY > 3)) flush();
    if (!cur.length) { curY = p.y; curS = s; }
    cur.push(p);
  }
  flush();
  // Tüten
  const bagCount = Math.max(1, Math.min(12, Math.round(total / (total < 120 ? 40 : total < 400 ? 70 : 110))));
  const target = total / bagCount;
  const bags = []; let acc = 0, bag = [];
  for (const s of steps) {
    bag.push(s); acc += s.length;
    if (acc >= target * (bags.length + 1) && bags.length < bagCount - 1) { bags.push(bag); bag = []; }
  }
  if (bag.length) bags.push(bag);
  return { steps, bags, total };
}

export function bounds(parts) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y1 = 0;
  for (const p of parts) {
    const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d;
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + fw); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z + fd); y1 = Math.max(y1, (p.y + p.h) * 0.4);
  }
  return { x0, x1, z0, z1, y1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, size: Math.max(x1 - x0, z1 - z0, y1) };
}
