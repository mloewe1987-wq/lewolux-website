// Klickwerk – Voxel-Baukasten: Formen in Noppen/Platten-Raster zeichnen, dann automatisch in echte Steine zerlegen
// Raster: x/z = Noppen, y = Platten (3 Platten = 1 Stein)

const BRICK_SHAPES = [[2, 8], [8, 2], [2, 6], [6, 2], [2, 4], [4, 2], [2, 3], [3, 2], [2, 2], [1, 8], [8, 1], [1, 6], [6, 1], [1, 4], [4, 1], [1, 3], [3, 1], [1, 2], [2, 1], [1, 1]];
const PLATE_SHAPES = [[8, 16], [16, 8], [16, 16], [8, 8], [6, 8], [8, 6], [6, 6], [4, 8], [8, 4], [4, 6], [6, 4], [4, 4], [2, 8], [8, 2], [2, 6], [6, 2], [3, 4], [4, 3], [2, 4], [4, 2], [2, 3], [3, 2], [2, 2], [1, 8], [8, 1], [1, 6], [6, 1], [1, 4], [4, 1], [1, 3], [3, 1], [1, 2], [2, 1], [1, 1]];

// Zellschlüssel als Zahl (schneller als Text)
const KEY = (x, y, z) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024);
const K2 = (x, z) => (x + 1024) * 2048 + (z + 1024);
const UNKEY = (k) => { const z = k % 2048, r = (k - z) / 2048, y = r % 2048, x = (r - y) / 2048; return [x - 1024, y - 1024, z - 1024]; };

export class Vox {
  constructor() {
    this.cells = new Map(); // "x,y,z" -> farbe
    this.tile = new Set(); // Zellen, die als Fliese (glatt) enden sollen
    this.parts = []; // Sonderteile
    this.reserved = new Set();
    this.subOf = new Map(); this.curSub = null;
    this.seats = []; // Sitzflächen (für die Statik-Prüfung: dort darf keine Figur stehen, nur sitzen)
  }
  /** Sitzfläche merken: x,z Ecke, w×d Noppen, y = Oberkante (Platten) */
  seatArea(x, z, w, d, y) { this.seats.push({ x, z, w, d, y }); return this; }
  /** Figur steht hier absichtlich (Tritt, Stufe vor einer Wand) – kein Sitzmöbel */
  standHere(x, z, y) { (this.stands || (this.stands = [])).push({ x, z, y }); return this; }
  /** Unterbau (wie im Bauheft: wird neben dem Modell gebaut und dann aufgesetzt) */
  sub(name, fn) { const o = this.curSub; this.curSub = name; const r = fn(); this.curSub = o; return r; }
  k(x, y, z) { return KEY(x, y, z); }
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
    if (o.c2) p.c2 = o.c2; if (o.c3) p.c3 = o.c3; if (o.c4) p.c4 = o.c4; if (o.v) p.v = o.v; if (this.curSub) p.sub = this.curSub;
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
      const [x, y, z] = UNKEY(key);
      if (y < 4) continue;
      let inner = true;
      for (let dx = -2; dx <= 2 && inner; dx++) for (let dz = -2; dz <= 2 && inner; dz++) for (const dy of [-6, -3, 0, 3, 6]) if (!has(x + dx, y + dy, z + dz)) { inner = false; break; }
      if (inner) kill.push(key);
    }
    kill.forEach((k) => this.cells.delete(k));
    return this;
  }
  /** In echte Teile zerlegen. Danach Statik: hängende Teile bekommen eine Stütze (Glas-Stein-Säule) oder fallen weg,
   * wenn sie nur als „Tropfen“ unter einem getragenen Teil hängen. So liegt jedes Teil wie beim echten Bauen auf. */
  toParts() {
    this.fixLog = { del: 0, pil: 0 };
    this.settleFigures();
    let parts = this.decompose();
    for (let it = 0; it < (globalThis.KW_NOFIX ? 0 : 40); it++) {
      const bad = unsupportedCells(parts);
      // nur Raster-Zellen lassen sich reparieren – frei gesetzte Sonderteile (V.part('plate'…)) meldet die Statik-Prüfung
      for (const k of bad) if (!this.cells.has(k)) bad.delete(k);
      if (!bad.size) break;
      if (!this.fixStatics(bad, parts)) break;
      parts = this.decompose();
    }
    return parts;
  }
  /** Figuren, die in Steinen/Teilen stecken würden, ein Stück zur Seite stellen (nächster freier Platz mit Halt darunter) */
  settleFigures() {
    const FT = { fl: 1, ft: 1, fh: 1, fr: 1, al: 1, at: 1, ah: 1, ar: 1 }, SOFT = { flower: 1, plant: 1, bush: 1, leaf: 1, sail: 1, flag: 1, umbrella: 1 };
    const groups = new Map();
    for (const p of this.parts) if (FT[p.t]) { const k = p.x + ',' + p.z + ',' + (p.t[0]); let g = groups.get(k); if (!g) groups.set(k, (g = [])); g.push(p); }
    const others = this.parts.filter((p) => !FT[p.t] && !SOFT[p.t]);
    const box = (p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return [p.x, p.z, p.x + fw, p.z + fd, p.y, p.y + p.h]; };
    for (const g of groups.values()) {
      const legs = g.find((p) => p.t === 'fl' || p.t === 'al'); if (!legs) continue;
      const y0 = Math.min(...g.map((p) => p.y)), y1 = Math.max(...g.map((p) => p.y + p.h));
      const [bx0, bz0, bx1, bz1] = box(legs);
      const free = (dx, dz, dy = 0) => {
        const Y0 = y0 + dy, Y1 = y1 + dy;
        for (let x = Math.floor(bx0 + dx + 0.01); x < Math.ceil(bx1 + dx - 0.01); x++) for (let z = Math.floor(bz0 + dz + 0.01); z < Math.ceil(bz1 + dz - 0.01); z++) for (let y = Y0; y < Y1; y++) if (this.cells.has(this.k(x, y, z))) return false;
        for (const q of others) { const [a, b, c, d, e, f] = box(q); if (e < Y1 && f > Y0 && a < bx1 + dx - 0.05 && c > bx0 + dx + 0.05 && b < bz1 + dz - 0.05 && d > bz0 + dz + 0.05) return false; }
        if (Y0 <= 0) return true;
        for (let x = Math.floor(bx0 + dx + 0.01); x < Math.ceil(bx1 + dx - 0.01); x++) for (let z = Math.floor(bz0 + dz + 0.01); z < Math.ceil(bz1 + dz - 0.01); z++) { const k = this.k(x, Y0 - 1, z); if (this.cells.has(k)) { this.tile.delete(k); return true; } }
        return false;
      };
      if (free(0, 0)) continue;
      const up = [1, 2, 3].find((dy) => free(0, 0, dy));
      if (up) { g.forEach((p) => { p.y += up; }); (globalThis.KW_SETTLE || []).push('hoch'); continue; }
      const cand = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [2, -1], [-2, -1], [3, 0], [-3, 0], [0, 3], [0, -3]];
      const hit = cand.find(([dx, dz]) => free(dx, dz));
      if (hit) { g.forEach((p) => { p.x += hit[0]; p.z += hit[1]; }); (globalThis.KW_SETTLE || []).push('seite'); }
    }
  }
  /** hängende Zellen reparieren: Tropfen löschen, sonst Säule unter die tiefste Zelle */
  fixStatics(bad, parts) {
    const has = (k) => this.cells.has(k);
    const free = this.parts.map(pshape);
    const freeAt = (x, y, z) => free.some((sh) => y >= sh.y0 - 0.01 && y < sh.y1 - 0.01 && inShape(sh, x + 0.5, z + 0.5));
    // steckt auf Zelle x,y,z etwas (Rasterzelle oder Sonderteil direkt darüber)?
    const covered = (x, y, z) => has(this.k(x, y + 1, z)) || free.some((sh) => Math.abs(sh.y0 - (y + 1)) < 0.01 && inShape(sh, x + 0.5, z + 0.5, 'bot'));
    const seen = new Set(); let changed = false;
    for (const k0 of bad) {
      if (seen.has(k0) || !has(k0)) continue;
      const comp = [], st = [k0]; seen.add(k0);
      while (st.length) { const k = st.pop(); comp.push(k); const [x, y, z] = UNKEY(k); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const nk = this.k(x + a, y + b, z + c); if (bad.has(nk) && !seen.has(nk)) { seen.add(nk); st.push(nk); } } }
      const cs = comp.map(UNKEY);
      // Überhang in anderer Farbe als die tragende Nachbarzelle: Farbe angleichen, damit ein Teil hineingreifen kann
      let rec = 0; this.recd = this.recd || new Set();
      for (const [x, y, z] of cs) {
        if (has(this.k(x, y - 1, z)) || this.recd.has(this.k(x, y, z))) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nk = this.k(x + dx, y, z + dz);
          if (!has(nk) || bad.has(nk) || !has(this.k(x + dx, y - 1, z + dz))) continue;
          const k = this.k(x, y, z), nc = this.cells.get(nk), ns = this.subOf.get(nk);
          // glatte Fliese nur übernehmen, wenn auf der Zelle nichts steckt – sonst beide als Platte (mit Noppen) zerlegen
          if (this.tile.has(nk) && covered(x, y, z)) this.tile.delete(nk);
          if (this.cells.get(k) === nc && (this.subOf.get(k) || null) === (ns || null) && this.tile.has(k) === this.tile.has(nk)) continue;
          this.cells.set(k, nc); this.recd.add(k); if (ns) this.subOf.set(k, ns); else this.subOf.delete(k); if (this.tile.has(nk)) this.tile.add(k); else this.tile.delete(k);
          rec++; break;
        }
      }
      if (rec) { this.fixLog.rec = (this.fixLog.rec || 0) + rec; changed = true; continue; }
      // Tropfen? jede Säule endet oben an einer getragenen Zelle
      const top = new Map(); for (const [x, y, z] of cs) { const kk = x + ',' + z; if (!top.has(kk) || top.get(kk) < y) top.set(kk, y); }
      let drip = true; for (const [kk, y] of top) { const [x, z] = kk.split(',').map(Number); const ak = this.k(x, y + 1, z); if (!has(ak) || bad.has(ak)) { drip = false; break; } }
      // kurze Säulen (max. 3 Platten, in Teilfarbe) unter die Unterseiten: je zusammenhängender Unterseiten-Gruppe eine
      const bottoms = cs.filter(([x, y, z]) => !has(this.k(x, y - 1, z)));
      const grp = new Map(); for (const c of bottoms) grp.set(this.k(c[0], c[1], c[2]), c);
      const seenB = new Set(); let added = 0, longest = 0;
      for (const [kb, cb] of grp) {
        if (seenB.has(kb)) continue;
        const cl = [], st2 = [cb]; seenB.add(kb);
        while (st2.length) { const c = st2.pop(); cl.push(c); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = this.k(c[0] + dx, c[1], c[2] + dz); if (grp.has(nk) && !seenB.has(nk)) { seenB.add(nk); st2.push(grp.get(nk)); } } }
        const mx = cl.reduce((a, c) => a + c[0], 0) / cl.length, mz = cl.reduce((a, c) => a + c[2], 0) / cl.length;
        cl.sort((a, b) => Math.hypot(a[0] - mx, a[2] - mz) - Math.hypot(b[0] - mx, b[2] - mz));
        let pick = null;
        for (const [px, py, pz] of cl) { let y = py - 1, n = 0; while (y >= 0 && !has(this.k(px, y, pz)) && !freeAt(px, y, pz)) { n++; y--; } if (n && (!pick || n < pick.n)) pick = { px, py, pz, n }; if (pick && pick.n <= 1) break; }
        if (!pick) continue;
        longest = Math.max(longest, pick.n);
        if (pick.n > (this.maxPillar ?? 3)) continue;
        const col = this.cells.get(this.k(pick.px, pick.py, pick.pz));
        if (!col) continue;
        for (let y = pick.py - 1; y >= pick.py - pick.n; y--) { this.cells.set(this.k(pick.px, y, pick.pz), col); this.subOf.delete(this.k(pick.px, y, pick.pz)); }
        this.fixLog.pil++; added++;
      }
      if (drip && comp.length <= 400 && !added) { comp.forEach((k) => { this.cells.delete(k); this.subOf.delete(k); this.tile.delete(k); }); this.fixLog.del += comp.length; changed = true; continue; }
      if (!added) {
        // nächster Versuch: diese Zellen bei der Zerlegung zuerst versorgen
        this.prio = this.prio || new Set(); let nw = 0;
        for (const k of comp) if (!this.prio.has(k)) { this.prio.add(k); nw++; }
        if (nw) changed = true;
        continue;
      }
      changed = true;
    }
    return changed;
  }
  /** Zerlegung (stützend: jedes Teil soll auf Noppen darunter liegen) */
  decompose() {
    const cells = this.cells, used = new Set();
    let minY = Infinity, maxY = -Infinity; const byY = new Map();
    for (const key of cells.keys()) {
      const [x, y, z] = UNKEY(key);
      if (!byY.has(y)) byY.set(y, []);
      byY.get(y).push([x, z]);
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    // Oberseiten der Sonderteile: dort darf ein Stein aufsitzen
    const freeTop = new Set();
    for (const p of this.parts) {
      const sh = pshape(p); if (!sh) continue;
      const yt = Math.round(sh.top);
      if (Math.abs(sh.top - yt) > 0.01) continue;
      for (let x = Math.floor(sh.x0); x < Math.ceil(sh.x1); x++) for (let z = Math.floor(sh.z0); z < Math.ceil(sh.z1); z++) if (inShape(sh, x + 0.5, z + 0.5, 'top')) freeTop.add(this.k(x, yt, z));
    }
    // gestützt = Zelle darunter gehört zu einem Teil, das selbst (bis zum Boden) gestützt ist
    const supCells = new Set();
    const sup0 = (x, y, z) => y <= 0 || cells.has(this.k(x, y - 1, z)) || freeTop.has(this.k(x, y, z));
    const sup = (x, y, z) => y <= 0 || supCells.has(this.k(x, y - 1, z)) || freeTop.has(this.k(x, y, z));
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
    // Zellen, die eine überstehende Nachbarzelle gleicher Farbe tragen müssen: dort keine durchgehenden Steine
    // (sonst kann die Überhang-Platte nicht in die Wand greifen)
    const needy = new Set();
    for (const [key, c] of cells) {
      const [x, y, z] = UNKEY(key);
      if (!sup0(x, y, z)) continue;
      const sb = this.subOf.get(key) || null, tl = this.tile.has(key);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = this.k(x + dx, y, z + dz);
        if (cells.get(nk) === c && (this.subOf.get(nk) || null) === sb && this.tile.has(nk) === tl && !sup0(x + dx, y, z + dz)) { needy.add(key); break; }
      }
    }
    const brickOK = (x, z, w, d, y) => { for (let k = 1; k < 3; k++) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (needy.has(this.k(x + i, y + k, z + j))) return false; return true; };
    const supported = (x, z, w, d, y) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (sup(x + i, y, z + j)) return true; return false; };
    const take = (best, y, c, isTile) => {
      const ok = supported(best.x, best.z, best.w, best.d, y);
      for (let k = 0; k < best.h; k++) for (let i = 0; i < best.w; i++) for (let j = 0; j < best.d; j++) { const kk = this.k(best.x + i, y + k, best.z + j); used.add(kk); if (ok) supCells.add(kk); }
      const np = { t: best.h === 3 ? 'brick' : (isTile ? 'tile' : 'plate'), x: best.x, z: best.z, y, w: best.w, d: best.d, h: best.h, c, r: 0 }; if (curS) np.sub = curS; out.push(np);
    };
    // bestes Rechteck, das Zelle x0,z0 enthält (beliebige Lage) und auf einer gestützten Zelle liegt
    // Ausdehnung der gleichfarbigen freien Fläche um eine Zelle (begrenzt die Suche)
    const region = (x0, z0, y, c) => {
      const sb = curS; let bx0 = x0, bx1 = x0, bz0 = z0, bz1 = z0; const seen = new Set([K2(x0, z0)]), st = [[x0, z0]];
      while (st.length && seen.size < 600) { const [x, z] = st.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, kk = K2(nx, nz); if (seen.has(kk)) continue; const ck = this.k(nx, y, nz); if (used.has(ck) || cells.get(ck) !== c || (this.subOf.get(ck) || null) !== sb) continue; seen.add(kk); st.push([nx, nz]); if (nx < bx0) bx0 = nx; if (nx > bx1) bx1 = nx; if (nz < bz0) bz0 = nz; if (nz > bz1) bz1 = nz; } }
      return { bx0, bx1, bz0, bz1, seen };
    };
    const anyRect = (x0, z0, y, c, isTile) => {
      // Wertung: Anteil ungestützter Zellen (schmale Streifen entlang der Kante), dann Anzahl, dann Größe
      let best = null, br = -1, bu = -1, bv = 0;
      const R = region(x0, z0, y, c), RW = R.bx1 - R.bx0 + 1, RD = R.bz1 - R.bz0 + 1;
      const unsup = (x, z, w, d) => { let n = 0; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (!sup(x + i, y, z + j)) n++; return n; };
      const tryAll = (shapes, h) => {
        for (const [w, d] of shapes) {
          if (w > RW || d > RD) continue;
          for (let i = Math.max(0, x0 + w - 1 - R.bx1); i < w && x0 - i >= R.bx0; i++) for (let j = Math.max(0, z0 + d - 1 - R.bz1); j < d && z0 - j >= R.bz0; j++) {
            const x = x0 - i, z = z0 - j;
            if (!fits(x, z, w, d, y, h, c, isTile) || !supported(x, z, w, d, y) || (h === 3 && !brickOK(x, z, w, d, y))) continue;
            const u = unsup(x, z, w, d), vol = w * d * h, rt = u / (w * d);
            if (rt > br + 1e-9 || (Math.abs(rt - br) < 1e-9 && (u > bu || (u === bu && vol > bv)))) { best = { x, z, w, d, h }; br = rt; bu = u; bv = vol; }
          }
        }
      };
      if (!isTile) tryAll(BRICK_SHAPES, 3);
      tryAll(PLATE_SHAPES, 1);
      return best;
    };
    for (let y = minY; y <= maxY; y++) {
      const list = byY.get(y); if (!list) continue;
      const flip = y % 2 === 1;
      list.sort((a, b) => flip ? (b[0] - a[0]) || (b[1] - a[1]) : (a[0] - b[0]) || (a[1] - b[1]));
      // 1) Zellen ohne eigene Stütze zuerst (die am weitesten von einer Stütze entfernten zuerst):
      //    sie brauchen ein Teil, das in eine gestützte Zelle greift
      const dist = new Map(), q = [];
      for (const [x0, z0] of list) if (sup(x0, y, z0)) { dist.set(K2(x0, z0), 0); q.push([x0, z0]); }
      for (let qi = 0; qi < q.length; qi++) { const [x, z] = q[qi], dd = dist.get(K2(x, z)), c = cells.get(this.k(x, y, z)); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = K2(x + dx, z + dz); if (dist.has(kk) || cells.get(this.k(x + dx, y, z + dz)) !== c) continue; dist.set(kk, dd + 1); q.push([x + dx, z + dz]); } }
      const pr = this.prio || new Set(), P = (c) => (pr.has(this.k(c[0], y, c[1])) ? 1000 : 0);
      const ulist = list.filter(([x0, z0]) => !sup(x0, y, z0)).sort((a, b) => (P(b) + (dist.get(K2(b[0], b[1])) ?? -1)) - (P(a) + (dist.get(K2(a[0], a[1])) ?? -1)));
      for (const [x0, z0] of ulist) {
        const key = this.k(x0, y, z0); if (used.has(key)) continue;
        if (!dist.has(K2(x0, z0))) continue;
        const c = cells.get(key), isTile = this.tile.has(key); curS = this.subOf.get(key) || null;
        const best = anyRect(x0, z0, y, c, isTile); if (best) take(best, y, c, isTile);
      }
      // 2) übrige Zellen: größtes gestütztes Teil in Scanrichtung
      const later = [];
      for (const [x0, z0] of list) {
        const key = this.k(x0, y, z0); if (used.has(key)) continue;
        const c = cells.get(key), isTile = this.tile.has(key); curS = this.subOf.get(key) || null;
        let best = null, bv = 0;
        const tryShapes = (shapes, h) => {
          for (const [w, d] of shapes) {
            if (w * d * h <= bv) continue;
            const x = flip ? x0 - w + 1 : x0, z = flip ? z0 - d + 1 : z0;
            if (fits(x, z, w, d, y, h, c, isTile) && supported(x, z, w, d, y) && (h === 1 || brickOK(x, z, w, d, y))) { best = { x, z, w, d, h }; bv = w * d * h; }
          }
        };
        if (!isTile) tryShapes(BRICK_SHAPES, 3);
        tryShapes(PLATE_SHAPES, 1);
        if (!best) { later.push([x0, z0]); continue; }
        take(best, y, c, isTile);
      }
      // 3) Rest: erst irgendeine gestützte Lage, sonst wie früher (meldet die Statik)
      for (const [x0, z0] of later) {
        const key = this.k(x0, y, z0); if (used.has(key)) continue;
        const c = cells.get(key), isTile = this.tile.has(key); curS = this.subOf.get(key) || null;
        let best = anyRect(x0, z0, y, c, isTile), bv = 0;
        if (!best) {
          // ohne Stütze nur Platten: so können die Lagen darüber stufenweise auskragen
          const tryShapes = (shapes, h) => { for (const [w, d] of shapes) { if (w * d * h <= bv) continue; const x = flip ? x0 - w + 1 : x0, z = flip ? z0 - d + 1 : z0; if (fits(x, z, w, d, y, h, c, isTile)) { best = { x, z, w, d, h }; bv = w * d * h; } } };
          tryShapes(PLATE_SHAPES, 1);
        }
        if (best) take(best, y, c, isTile);
      }
    }
    return out.concat(this.parts.map((p) => ({ ...p })));
  }
}

/** Zellen von Voxel-Teilen, die (über alle Teile) keine Verbindung zum Boden haben */
function unsupportedCells(parts) {
  const sup = supportedSet(parts), out = new Set();
  parts.forEach((p, i) => { if (sup.has(i) || p.t !== 'brick' && p.t !== 'plate' && p.t !== 'tile') return; for (let a = 0; a < p.w; a++) for (let b = 0; b < p.d; b++) for (let c = 0; c < p.h; c++) out.add(KEY(p.x + a, p.y + c, p.z + b)); });
  return out;
}
/** Teile, die von unten nach oben gebaut auf etwas liegen (Index-Menge) */
export function supportedSet(parts) {
  const S = parts.map(pshape), n = parts.length, E = 0.01;
  const grid = new Map(), gk = (x, z) => x * 4096 + z;
  const cellsOf = (s, f) => { for (let x = Math.floor(s.x0 - 0.1); x <= Math.floor(s.x1 + 0.1); x++) for (let z = Math.floor(s.z0 - 0.1); z <= Math.floor(s.z1 + 0.1); z++) f(gk(x, z)); };
  S.forEach((s, i) => cellsOf(s, (k) => { let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(i); }));
  const ord = [...Array(n).keys()].sort((a, b) => S[a].y0 - S[b].y0);
  const sup = new Set();
  for (let pass = 0; pass < 4; pass++) {
    let ch = false;
    for (const i of ord) {
      if (sup.has(i)) continue;
      const s = S[i], p = parts[i];
      if (s.y0 <= E) { sup.add(i); ch = true; continue; }
      const nb = new Set(); cellsOf(s, (k) => { const l = grid.get(k); if (l) for (const j of l) if (j !== i && sup.has(j)) nb.add(j); });
      for (const j of nb) {
        const q = S[j], pq = parts[j];
        if (restsOn(s, q) || ((LATERAL.has(p.t) && q.y0 <= s.y0 + E) || WSUP.has(pq.t) || (p.t === 'sail' && pq.t === 'hbar')) && sideTouch(s, q)) { sup.add(i); ch = true; break; }
      }
    }
    if (!ch) break;
  }
  return sup;
}
const areaOf = (s, w) => (s.c ? Math.PI * (w === 'top' ? s.rt : w === 'bot' ? s.rb : s.r) ** 2 : (s.x1 - s.x0) * (s.z1 - s.z0));
export function restsOn(a, b) {
  if (Math.abs(a.y0 - b.top) > 0.01) return false;
  const ar = ovl(a, 'bot', b, 'top'); return ar > 0.04 && ar >= Math.min(0.2, 0.5 * areaOf(a, 'bot'), 0.5 * areaOf(b, 'top')) - 1e-9;
}
export function sideTouch(a, b) { return Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) >= 0.5 && ovl(a, 'full', b, 'full', 0.06) > 0.03; }

/* ---------- Form eines Teils (für Statik und Bau-Reihenfolge) ---------- */
// runde Teile: Kreis; Höhe in Platten. top/bot = Radius der Auflagefläche oben/unten
const CIRC = { round: 1, cone: 1, dome: 1, lantern: 1, rtile: 1, barrel: 1, leaf: 1, bar: 1, lamp: 1, flower: 1, plant: 1, bush: 1, roomlamp: 1, umbrella: 1, dish: 1, flag: 1 };
/** seitlich befestigte Teile (Fenster, Türen, Leitern, Fahnen, Stangen …) */
/** Räder: Achse (Halter + Stab) → Felge → Reifen; wer seitlich an Achse/Reifen anliegt, ist gehalten (Fahrgestell) */
export const WH = new Set(['wheel', 'axle', 'rim', 'tire']);
const WSUP = new Set(['wheel', 'axle', 'tire']);
export const LATERAL = new Set(['door', 'window', 'ladder', 'wheel', 'rim', 'tire', 'flag', 'rotor', 'sail', 'hbar', 'lattice', 'fence', 'barrel']);
export function pshape(p) {
  const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d, cx = p.x + fw / 2, cz = p.z + fd / 2, t = p.t;
  const s = { cx, cz, x0: p.x, x1: p.x + fw, z0: p.z, z1: p.z + fd, y0: p.y, y1: p.y + p.h, top: p.y + p.h };
  const a = (p.r || 0) * Math.PI / 2, rot = (lx, lz) => [lx * Math.cos(a) + lz * Math.sin(a), -lx * Math.sin(a) + lz * Math.cos(a)];
  if (CIRC[t]) {
    let R = Math.min(fw, fd) / 2, top = R, bot = R;
    if (t === 'cone' || t === 'dome') top = 0.3;
    else if (t === 'barrel') R = top = bot = 0.4;
    else if (t === 'leaf') { R *= 0.92; top = bot = R; }
    else if (t === 'bar') R = top = bot = 0.17;
    else if (t === 'lamp') { R = bot = 0.46; top = 0.1; s.y1 = s.top = p.y + Math.max(p.h, 10.5); }
    else if (t === 'flower' || t === 'roomlamp') { R = bot = 0.42; top = 0.1; }
    else if (t === 'plant') { R = bot = 0.3; top = 0.05; }
    else if (t === 'bush') R = top = bot = R * 0.8;
    else if (t === 'umbrella') { bot = 0.15; top = 0.1; }
    else if (t === 'dish') { bot = Math.min(fw, fd) / 4; top = 0.05; }
    else if (t === 'flag') { const [dx, dz] = rot(-0.4, 0); s.cx += dx; s.cz += dz; R = top = bot = 0.12; }
    s.c = true; s.r = R; s.rt = top; s.rb = bot;
    s.x0 = s.cx - R; s.x1 = s.cx + R; s.z0 = s.cz - R; s.z1 = s.cz + R;
  } else {
    let lw = null, ld = null;
    if (t === 'ladder') { lw = 0.8; ld = 0.12; }
    else if (t === 'fence' || t === 'lattice') { lw = p.w; ld = 0.2; }
    else if (t === 'sail') { lw = p.w; ld = 0.5; }
    else if (t === 'hbar') { lw = p.w - 0.1; ld = 0.24; s.y0 = p.y + p.h - 0.3; s.y1 = s.top = p.y + p.h + 0.3; }
    else if (t === 'rotor') { lw = 1; ld = 1; s.y0 = p.y + p.h - 1.2; s.y1 = s.top = p.y + p.h + 1.2; }
    if (lw != null) { const [q1, q2] = rot(lw / 2, ld / 2), [q3, q4] = rot(lw / 2, -ld / 2); const hx = Math.max(Math.abs(q1), Math.abs(q3)), hz = Math.max(Math.abs(q2), Math.abs(q4)); s.x0 = cx - hx; s.x1 = cx + hx; s.z0 = cz - hz; s.z1 = cz + hz; }
  }
  return s;
}
export function inShape(s, x, z, which = 'full', grow = 0) {
  if (s.c) { const R = (which === 'top' ? s.rt : which === 'bot' ? s.rb : s.r) + grow, dx = x - s.cx, dz = z - s.cz; return dx * dx + dz * dz <= R * R; }
  return x >= s.x0 - grow && x <= s.x1 + grow && z >= s.z0 - grow && z <= s.z1 + grow;
}
function ovl(a, wa, b, wb, grow = 0) {
  const x0 = Math.max(a.x0 - grow, b.x0), x1 = Math.min(a.x1 + grow, b.x1), z0 = Math.max(a.z0 - grow, b.z0), z1 = Math.min(a.z1 + grow, b.z1);
  if (x1 <= x0 || z1 <= z0) return 0;
  if (!a.c && !b.c && !grow) return (x1 - x0) * (z1 - z0);
  const st = 0.125; let n = 0;
  for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) if (inShape(a, x, z, wa, grow) && inShape(b, x, z, wb)) n++;
  return n * st * st;
}

/** Abhängigkeiten: welches Teil muss vor welchem liegen (Stütze, Darunter, Wandbefestigung, Achse) */
export function dependencies(parts) {
  const S = parts.map(pshape), E = 0.01, n = parts.length;
  const grid = new Map(), gk = (x, z) => x * 4096 + z;
  const cellsOf = (s, f) => { for (let x = Math.floor(s.x0 - 0.1); x <= Math.floor(s.x1 + 0.1); x++) for (let z = Math.floor(s.z0 - 0.1); z <= Math.floor(s.z1 + 0.1); z++) f(gk(x, z)); };
  S.forEach((s, i) => cellsOf(s, (k) => { let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(i); }));
  const pre = parts.map(() => new Set());
  for (let i = 0; i < n; i++) {
    const s = S[i], p = parts[i], nb = new Set();
    cellsOf(s, (k) => { const l = grid.get(k); if (l) for (const j of l) if (j !== i) nb.add(j); });
    for (const j of nb) {
      const q = S[j], pq = parts[j];
      // q liegt darunter (in der Grundfläche) → zuerst
      if (q.y1 <= s.y0 + E) { if (ovl(q, 'full', s, 'full') > 0.06) pre[i].add(j); continue; }
      const yo = Math.min(s.y1, q.y1) - Math.max(s.y0, q.y0);
      if (yo < 0.5) continue;
      const touch = () => ovl(s, 'full', q, 'full', 0.06) > 0.03;
      // Wandteil an tragendem Teil: Träger zuerst
      if (p.t === 'rim' && pq.t === 'axle' && touch()) pre[i].add(j);
      else if (p.t === 'tire' && pq.t === 'rim' && touch()) pre[i].add(j);
      else if (WH.has(p.t) && WH.has(pq.t)) continue;
      else if (LATERAL.has(p.t) && p.t !== 'wheel' && !WH.has(p.t) && !LATERAL.has(pq.t) && q.y0 <= s.y0 + E && touch()) pre[i].add(j);
      // Netz/Segel hängt an einer Querstange
      else if (p.t === 'sail' && pq.t === 'hbar' && touch()) pre[i].add(j);
      // Rad mit Achse: Rad zuerst, dann das Fahrgestell daran
      else if (WH.has(pq.t) && !WH.has(p.t) && q.y0 <= s.y0 + E && touch()) pre[i].add(j);
      else if ((p.t === 'wheel' || p.t === 'axle') && !LATERAL.has(pq.t) && q.y0 < s.y0 - E && touch()) pre[i].add(j);
    }
  }
  return pre;
}

/** Teile in Schritte und Tüten aufteilen – immer von unten nach oben, jedes Teil erst nach seinen Stützen */
/** Unterbauten, deren Teile räumlich getrennt liegen (z. B. vier Bäume, die alle v.sub('Baum') heißen, oder zwei
 *  Drehgestelle), in eigene Unterbauten aufteilen – sonst würde ein riesiger, verstreuter „Unterbau“ neben dem Modell
 *  gebaut. Getrennt = Grundflächen (um 1 Noppe vergrößert) berühren sich nicht. Neue Namen: „Baum#2“ usw. */
function splitSubs(parts) {
  const by = new Map();
  parts.forEach((p) => { if (p.sub) { let l = by.get(p.sub); if (!l) by.set(p.sub, (l = [])); l.push(p); } });
  const used = new Set(by.keys());
  for (const [name, list] of by) {
    if (list.length < 2) continue;
    const box = list.map((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return [p.x - 1, p.x + fw + 1, p.z - 1, p.z + fd + 1]; });
    // kleine Unterbauten (z. B. Fahrgestell mit zwei Achsen) bleiben ganz – nur weit verstreute werden geteilt
    const ext = (a, b) => Math.max(...box.map((x) => x[b])) - Math.min(...box.map((x) => x[a])) - 2;
    if (ext(0, 1) <= 14 && ext(2, 3) <= 14) continue;
    const par = list.map((_, i) => i), f = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    // Raster: Teile über ihre Zellen verbinden (schnell auch bei großen Unterbauten)
    const grid = new Map();
    box.forEach((b, i) => { for (let x = Math.floor(b[0]); x < Math.ceil(b[1]); x++) for (let z = Math.floor(b[2]); z < Math.ceil(b[3]); z++) { const k = x * 8192 + z, j = grid.get(k); if (j == null) grid.set(k, i); else { const a = f(i), c = f(j); if (a !== c) par[a] = c; } } });
    const comps = new Map(); list.forEach((p, i) => { const r = f(i); let c = comps.get(r); if (!c) comps.set(r, (c = [])); c.push(p); });
    if (comps.size < 2) continue;
    // größte Gruppe behält den Namen, die anderen werden nummeriert (Reihenfolge stabil nach Lage)
    const cs = [...comps.values()].sort((a, b) => (b.length - a.length) || (a[0].x - b[0].x) || (a[0].z - b[0].z));
    let k = 2;
    for (const c of cs.slice(1)) { let nm; do nm = name + '#' + k++; while (used.has(nm)); used.add(nm); c.forEach((p) => { p.sub = nm; }); }
  }
}
/** Figuren (Beine → Oberkörper → Kopf → Haare, genau übereinander) finden: Index der Beine → Indizes aller 4 Teile */
function figGroups(parts) {
  const NEXT = { fl: 'ft', ft: 'fh', fh: 'fr', al: 'at', at: 'ah', ah: 'ar' };
  const at = new Map(); parts.forEach((p, i) => { if (p.t in NEXT || p.t === 'fr' || p.t === 'ar') at.set(p.t + '|' + p.x + '|' + p.z + '|' + p.y + '|' + (p.r || 0), i); });
  const out = new Map();
  parts.forEach((p, i) => {
    if (p.t !== 'fl' && p.t !== 'al') return;
    const ch = [i]; let c = p;
    while (NEXT[c.t]) { const j = at.get(NEXT[c.t] + '|' + c.x + '|' + c.z + '|' + (c.y + c.h) + '|' + (c.r || 0)); if (j == null || (parts[j].sub || null) !== (p.sub || null)) break; ch.push(j); c = parts[j]; }
    if (ch.length > 1) out.set(i, ch);
  });
  return out;
}
export function planSteps(parts) {
  splitSubs(parts);
  const n = parts.length, idx = new Map(parts.map((p, i) => [p, i]));
  const pre = dependencies(parts), S = parts.map(pshape);
  const basic = (p) => (p.t === 'brick' || p.t === 'plate' || p.t === 'tile' ? 0 : 1);
  const cmp = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]) || (a[3] - b[3]);
  const keyOf = (i) => { const p = parts[i]; return [S[i].y0, basic(p), p.x, p.z]; };
  // Heap
  const heap = { a: [], push(e) { const a = this.a; a.push(e); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (cmp(a[j].k, a[i].k) <= 0) break; [a[i], a[j]] = [a[j], a[i]]; i = j; } }, pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && cmp(a[l].k, a[m].k) < 0) m = l; if (r < a.length && cmp(a[r].k, a[m].k) < 0) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; } };
  /** topologisch sortieren; Unterbauten bleiben zusammen (als ein Knoten) */
  const order = () => {
    const subOf = parts.map((p) => p.sub || null);
    const node = (i) => (subOf[i] ? 's:' + subOf[i] : i);
    const nodes = new Map(); // node -> {members, preN:Set, k}
    for (let i = 0; i < n; i++) { const nd = node(i); let o = nodes.get(nd); if (!o) nodes.set(nd, (o = { id: nd, m: [], pre: new Set(), post: new Set() })); o.m.push(i); }
    for (let i = 0; i < n; i++) for (const j of pre[i]) { const a = node(j), b = node(i); if (a !== b) { nodes.get(b).pre.add(a); nodes.get(a).post.add(b); } }
    for (const o of nodes.values()) { o.k = o.m.map(keyOf).sort(cmp)[0]; if (typeof o.id === 'string') o.k = [o.k[0], -1, o.k[2], o.k[3]]; o.cnt = o.pre.size; }
    heap.a = []; for (const o of nodes.values()) if (!o.cnt) heap.push(o);
    const seq = [];
    while (heap.a.length) {
      const o = heap.pop();
      if (typeof o.id === 'string') {
        // innen: eigene Reihenfolge
        const mem = new Set(o.m), cnt = new Map(o.m.map((i) => [i, [...pre[i]].filter((j) => mem.has(j)).length]));
        const h2 = []; const take = () => { h2.sort((x, y) => cmp(keyOf(y), keyOf(x))); return h2.pop(); };
        for (const i of o.m) if (!cnt.get(i)) h2.push(i);
        const post = new Map(o.m.map((i) => [i, []])); for (const i of o.m) for (const j of pre[i]) if (mem.has(j)) post.get(j).push(i);
        let got = 0;
        while (h2.length) { const i = take(); seq.push({ i, s: subOf[i] }); got++; for (const k of post.get(i)) { cnt.set(k, cnt.get(k) - 1); if (!cnt.get(k)) h2.push(k); } }
        if (got < o.m.length) o.m.filter((i) => !seq.some((e) => e.i === i)).sort((x, y) => cmp(keyOf(x), keyOf(y))).forEach((i) => seq.push({ i, s: subOf[i] }));
      } else seq.push({ i: o.id, s: null });
      for (const b of o.post) { const ob = nodes.get(b); if (!--ob.cnt) heap.push(ob); }
    }
    return { seq, nodes, ok: seq.length === n, left: [...nodes.values()].filter((o) => o.cnt > 0) };
  };
  let res = order();
  for (let tries = 0; !res.ok && tries < 40; tries++) {
    // Ring zwischen Hauptmodell und Unterbau: Teile, die zwischen Unterbau-Teilen stecken, gehören zum Unterbau
    let changed = false;
    for (const o of res.left) {
      if (typeof o.id === 'string') continue;
      const i = o.id, subsBefore = new Set([...pre[i]].map((j) => parts[j].sub).filter(Boolean));
      for (let k = 0; k < n && !changed; k++) if (parts[k].sub && subsBefore.has(parts[k].sub) && pre[k].has(i)) { parts[i].sub = parts[k].sub; changed = true; }
      if (changed) break;
    }
    if (!changed) { const sb = res.left.find((o) => typeof o.id === 'string'); if (!sb) break; for (const i of sb.m) delete parts[i].sub; }
    res = order();
  }
  if (!res.ok) { const have = new Set(res.seq.map((e) => e.i)); for (let i = 0; i < n; i++) if (!have.has(i)) res.seq.push({ i, s: parts[i].sub || null }); }
  // Figuren am Stück: sobald die Beine dran sind, folgen Oberkörper, Kopf und Haare direkt danach
  // (nur wenn alles darunter schon gebaut ist – nach vorn ziehen verletzt nie eine spätere Abhängigkeit)
  // Figuren, die sich gegenseitig stützen (dicht nebeneinander sitzend), bilden eine Gruppe. Die ganze Gruppe kommt an
  // die Stelle direkt nach ihrer letzten Stütze (frühestens dort, wo die Beine sowieso drankämen) – nur wenn kein
  // fremdes Teil, das auf der Figur liegt, vorher gebaut werden müsste.
  const figStep = new Map(); // erstes Teil → alle Teile der Figur(en), die zusammen einen Schritt bilden
  {
    const figs = [...figGroups(parts).values()];
    const gOf = new Map(); figs.forEach((g, gi) => g.forEach((i) => gOf.set(i, gi)));
    const gp = figs.map((_, i) => i), gf = (i) => { while (gp[i] !== i) i = gp[i] = gp[gp[i]]; return i; };
    figs.forEach((g, gi) => g.forEach((i) => pre[i].forEach((j) => { const gj = gOf.get(j); if (gj != null && (parts[j].sub || null) === (parts[i].sub || null)) { const a = gf(gi), b = gf(gj); if (a !== b) gp[a] = b; } })));
    const cl = new Map(); figs.forEach((g, gi) => { const r = gf(gi); if (!cl.has(r)) cl.set(r, []); cl.get(r).push(...g); });
    const post = parts.map(() => []); for (let i = 0; i < n; i++) for (const j of pre[i]) post[j].push(i);
    let seqA = res.seq;
    for (const mem of cl.values()) {
      if (mem.length > 12) continue;
      const M = new Set(mem), pos = new Map(seqA.map((e, k) => [e.i, k]));
      // eingeklemmte Teile (liegen auf der Figur und tragen zugleich ein höheres Figurteil, z. B. ein Blatt zwischen Bauch und Kopf) kommen mit in den Schritt
      for (let ch = true, guard = 0; ch && guard < 6; guard++) { ch = false; for (const i of [...M]) for (const j of pre[i]) if (!M.has(j) && M.size < 12 && [...pre[j]].some((q) => M.has(q)) && (parts[j].sub || null) === (parts[i].sub || null)) { M.add(j); mem.push(j); ch = true; } }
      const s0 = seqA[pos.get(mem[0])].s;
      if (mem.some((i) => seqA[pos.get(i)].s !== s0)) continue;
      let T = -1, P = Infinity, first = Infinity;
      for (const i of mem) { first = Math.min(first, pos.get(i)); for (const j of pre[i]) if (!M.has(j)) T = Math.max(T, pos.get(j)); for (const k of post[i]) if (!M.has(k)) P = Math.min(P, pos.get(k)); }
      let at = Math.max(T, first - 1); // nach diesem Index einfügen
      // nicht mitten in einen fremden Unterbau-Block
      while (at + 1 < seqA.length && seqA[at + 1].s && seqA[at + 1].s !== s0 && seqA[at].s === seqA[at + 1].s) at++;
      if (at >= P) continue;
      const ordered = mem.slice().sort((a, b) => pos.get(a) - pos.get(b));
      const keep = [], ins = ordered.map((i) => ({ i, s: s0 }));
      for (let k = 0; k < seqA.length; k++) { if (!M.has(seqA[k].i)) keep.push(seqA[k]); if (k === at) keep.push(...ins); }
      if (at < 0) keep.unshift(...ins);
      seqA = keep;
      figStep.set(ordered[0], ordered);
    }
    // nicht als Ganzes verschiebbar: wenigstens Oberkörper/Kopf/Haare direkt hinter die Beine ziehen, soweit ihre Stützen schon da sind
    const done = new Set(); for (const g of figStep.values()) g.forEach((i) => done.add(i));
    const pulled = new Set(), placed = new Set(), out = [];
    for (const e of seqA) {
      if (pulled.has(e.i)) continue;
      out.push(e); placed.add(e.i);
      const g = figs[gOf.get(e.i)];
      if (!g || g[0] !== e.i || done.has(e.i)) continue;
      const got = [e.i];
      for (const j of g.slice(1)) {
        if (placed.has(j) || (parts[j].sub || null) !== e.s || ![...pre[j]].every((q) => placed.has(q))) break;
        out.push({ i: j, s: e.s }); placed.add(j); pulled.add(j); got.push(j);
      }
      if (got.length > 1) figStep.set(e.i, got);
    }
    res.seq = out;
  }
  const seq = res.seq.map(({ i, s }) => ({ p: parts[i], s }));
  const total = seq.length;
  const per = total < 60 ? 3 : total < 200 ? 4 : total < 500 ? 5 : 6;
  const steps = [];
  let cur = [], curY = null, curS, curIdx = new Set();
  const flush = () => { if (cur.length) { cur.sub = curS || null; steps.push(cur); } cur = []; curIdx = new Set(); };
  const inFig = new Set(); for (const g of figStep.values()) g.slice(1).forEach((j) => inFig.add(j));
  for (const { p, s } of seq) {
    const i = idx.get(p);
    if (inFig.has(i)) continue; // kommt mit den Beinen
    const fg = figStep.get(i);
    if (fg) { flush(); curS = s; curY = p.y; for (const j of fg) { cur.push(parts[j]); curIdx.add(j); } flush(); continue; }
    const dep = [...pre[i]].some((j) => curIdx.has(j));
    // Teile eines Schritts liegen nah beieinander (Kamera kann den Platz zeigen)
    const far = total >= 2500 && cur.length && Math.abs(p.x - cur[0].x) + Math.abs(p.z - cur[0].z) > 12;
    if (cur.length && (s !== curS || dep || far || cur.length >= per || (p.y !== curY && cur.length >= 2) || p.y - curY > 3)) flush();
    if (!cur.length) { curY = p.y; curS = s; }
    cur.push(p); curIdx.add(i);
  }
  flush();
  // Tüten (nie mitten in einem Unterbau trennen)
  const bagCount = Math.max(1, Math.min(total >= 1800 ? 24 : 12, Math.round(total / (total < 120 ? 40 : total < 400 ? 70 : 110))));
  const target = total / bagCount;
  const bags = []; let acc = 0, bag = [];
  steps.forEach((s, si) => {
    bag.push(s); acc += s.length;
    const nx = steps[si + 1], inSub = s.sub && nx && nx.sub === s.sub;
    if (!inSub && acc >= target * (bags.length + 1) && bags.length < bagCount - 1) { bags.push(bag); bag = []; }
  });
  if (bag.length) bags.push(bag);
  // Mindestgröße: Tüten mit zu wenigen Teilen (z. B. nur 2 Scheinwerfer) mit dem Nachbarn zusammenlegen – nie mitten in einem Unterbau
  const MIN = total < 60 ? 0 : Math.min(20, Math.floor(total / 4));
  const cnt = (b) => b.reduce((a, s) => a + s.length, 0);
  for (let i = 0; i < bags.length && bags.length > 1; i++) {
    if (cnt(bags[i]) >= MIN) continue;
    const j = i === 0 ? 1 : (i === bags.length - 1 || cnt(bags[i - 1]) <= cnt(bags[i + 1]) ? i - 1 : i + 1);
    const a = Math.min(i, j); bags.splice(a, 2, bags[a].concat(bags[a + 1])); i = -1;
  }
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
