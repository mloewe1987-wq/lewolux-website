// Klickwerk – Bau-Modus: Schritt für Schritt, Teile ziehen oder antippen, Einrasten mit Klick
import * as THREE from '../vendor/three.module.min.js';
import { S, frame, toScreen, screenToPlane, nudgeOrbit, setCut, clearCut } from './scene.js';
import { partMesh, bakeModel, coverCells, mat, trayKey, partLabel, footprint, PH, COLORS } from './bricks.js';
import { model } from './sets.js';
import { partIcon } from './icons.js';
import { SFX, haptic } from './audio.js';

const ease = (t) => 1 - Math.pow(1 - t, 3);
// Teile, die den Blick kaum verdecken (dünn, durchsichtig, Figuren)
const OCC_SKIP = new Set(['window', 'fence', 'lattice', 'ladder', 'flag', 'bar', 'lamp', 'plant', 'flower', 'hbar', 'sail', 'rotor', 'fl', 'ft', 'fh', 'fr', 'al', 'at', 'ah', 'ar', 'umbrella', 'roomlamp']);
const back = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export class Builder {
  constructor(id, o) {
    this.id = id; this.o = o; // o: {tray, marker, stepDone(stepIdx), bagDone(bagIdx), done(), progress()}
    this.m = model(id);
    this.steps = this.m.steps; this.bagOf = [];
    this.m.bags.forEach((b, bi) => b.forEach(() => this.bagOf.push(bi)));
    this.bagStart = []; let acc = 0; this.m.bags.forEach((b) => { this.bagStart.push(acc); acc += b.length; });
    this.group = new THREE.Group(); S.root.add(this.group);
    this.bagChunks = []; this.live = []; this.anims = new Set(); this.ghosts = new Map(); this.real = new Map();
    this.step = o.startStep || 0; this.waiting = false;
    // Unterbauten: wo werden sie gebaut (neben dem Modell), wann sind sie fertig
    this.subs = new Map();
    const bb = this.m.bb;
    this.steps.forEach((st, i) => { if (!st.sub) return; let sb = this.subs.get(st.sub); if (!sb) { sb = { first: i, last: i, parts: [] }; this.subs.set(st.sub, sb); } sb.last = i; sb.parts.push(...st); });
    let extra = 0;
    for (const sb of this.subs.values()) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9;
      for (const p of sb.parts) { const [fw, fd] = footprint(p); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + fw); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z + fd); y0 = Math.min(y0, p.y); }
      sb.off = new THREE.Vector3(bb.x1 + 3 - x0, -y0 * PH, (bb.z0 + bb.z1) / 2 - (z0 + z1) / 2);
      sb.w = x1 - x0; extra = Math.max(extra, x1 - x0 + 3);
    }
    this.fbb = { ...bb, x1: bb.x1 + extra, x0: bb.x0 - 9 };
    this.tick = (dt, now) => this.update(dt, now);
    S.tickers.add(this.tick);
    this.camFit(true);
    // fertige Schritte backen
    for (let bi = 0; bi < this.m.bags.length; bi++) this.rebakeBag(bi, this.step);
    this.selKey = null; this.pulse = 0;
  }
  /** Kamera auf das Modell einstellen. Große Modelle (Master-Sets): nicht den ganzen Tisch zeigen, sondern näher an den
   *  Bauplatz (Kamera folgt dem Schritt). Rauszoomen bleibt möglich. */
  camFit(snap) {
    frame(this.fbb, { snap });
    const CAP = S.camera.aspect < 1 ? 22 : 30, sz = S.frameSize; // Hochformat (Handy): noch etwas näher
    if (sz > CAP) {
      const o = S.orbit; o.tDist *= CAP / sz; if (snap) o.dist = o.tDist;
      o.minD = Math.max(5, Math.min(o.minD, o.tDist * 0.35));
    }
  }
  get bag() { return this.bagOf[Math.min(this.step, this.steps.length - 1)]; }
  get partsDone() { let n = 0; for (let i = 0; i < this.step; i++) n += this.steps[i].length; return n + (this.cur ? this.cur.filter((p) => p._done).length : 0); }
  get total() { return this.m.total; }

  rebakeBag(bi, uptoStep) {
    const old = this.bagChunks[bi];
    if (old) { this.group.remove(old); old.traverse((x) => { if (x.isMesh || x.userData.edges) x.geometry.dispose(); }); this.bagChunks[bi] = null; }
    this.dropLive(bi);
    const s0 = this.bagStart[bi], s1 = Math.min(uptoStep, s0 + this.m.bags[bi].length);
    if (s1 <= s0) return;
    const parts = []; for (let s = s0; s < s1; s++) { const st = this.steps[s]; if (st.sub && this.subs.get(st.sub).last >= uptoStep) continue; parts.push(...st); }
    const g = bakeModel(parts, this.coverTo(uptoStep)); this.group.add(g); this.bagChunks[bi] = g;
  }
  /** Leistung: fertigen Schritt nur als kleines Zusatzstück backen statt die ganze Tüte neu (bei 3.000+ Teilen sonst
   *  spürbares Ruckeln pro Schritt). Alle 16 Schritte und am Tütenende werden die Stücke zur Tüte zusammengefasst. */
  appendStep(bi, si) {
    const st = this.steps[si];
    if (!st || (st.sub && this.subs.get(st.sub).last >= si + 1)) return;
    const g = bakeModel(st, this.coverTo(si + 1)); this.group.add(g);
    const l = this.live[bi] || (this.live[bi] = []); l.push(g);
    if (l.length >= 16) this.rebakeBag(bi, si + 1);
  }
  /** von schon gebauten Teilen bedeckte Noppen-Zellen (wächst mit; Unterbauten erst nach dem Aufsetzen) */
  coverTo(upto) {
    let c = this.cov;
    if (!c || c.upto > upto) c = this.cov = { set: new Set(), upto: 0 };
    for (; c.upto < upto; c.upto++) {
      const st = this.steps[c.upto];
      if (st.sub) { const sb = this.subs.get(st.sub); if (sb.last >= upto) break; if (c.upto === sb.first) coverCells(sb.parts, c.set); continue; }
      coverCells(st, c.set);
    }
    return c.set;
  }
  dropLive(bi) {
    const l = this.live && this.live[bi]; if (!l) return;
    for (const g of l) { this.group.remove(g); g.traverse((x) => { if (x.isMesh || x.userData.edges) x.geometry.dispose(); }); }
    this.live[bi] = null;
  }
  /** Schritt anzeigen: Geisterbilder + Ablage */
  showStep() {
    this.clearStep();
    if (this.step >= this.steps.length) return;
    const st = this.steps[this.step];
    this.cur = st.map((p) => ({ ...p, _done: false }));
    this.setSub(st.sub);
    for (const p of this.cur) { const g = partMesh(p, { ghost: true }); g.renderOrder = 3; this.par.add(g); this.ghosts.set(p, g); }
    this.renderTray();
    this.focusStep();
    this.o.progress && this.o.progress();
  }
  /** aktiven Unterbau-Bereich setzen (Teile werden dort gebaut) */
  setSub(name) {
    this.subName = name || null;
    if (!name) { this.par = this.group; return; }
    const sb = this.subs.get(name);
    if (!sb.g) { sb.g = new THREE.Group(); sb.g.position.copy(sb.off); this.group.add(sb.g); }
    this.par = sb.g;
    this.rebakeSub(name, this.step);
  }
  rebakeSub(name, upto) {
    const sb = this.subs.get(name);
    if (sb.bake) { sb.g.remove(sb.bake); sb.bake.traverse((x) => { if (x.isMesh || x.userData.edges) x.geometry.dispose(); }); sb.bake = null; }
    const parts = []; for (let i = sb.first; i < Math.min(upto, sb.last + 1); i++) if (this.steps[i].sub === name) parts.push(...this.steps[i]);
    if (parts.length) { sb.bake = bakeModel(parts); sb.g.add(sb.bake); }
  }
  clearStep() {
    for (const g of this.ghosts.values()) g.parent && g.parent.remove(g);
    for (const g of this.real.values()) g.parent && g.parent.remove(g);
    this.ghosts.clear(); this.real.clear(); this.cur = null;
  }
  focusStep() {
    const bb = this.m.bb; let cx = 0, cy = 0, cz = 0;
    for (const p of this.cur) { const c = this.centerOf(p); cx += c.x; cy += c.y; cz += c.z; }
    const n = this.cur.length; cx /= n; cy /= n; cz /= n;
    if (this.subName) { this.endInside(); S.orbit.tTarget.set(cx * 0.7 + (bb.x0 + bb.x1) / 2 * 0.3, Math.max(1.2, cy + 0.6), cz); return; }
    const mx = (bb.x0 + bb.x1) / 2, mz = (bb.z0 + bb.z1) / 2;
    // große Modelle: Kamera folgt dem Bauplatz stärker, damit er auch auf dem Handy im Bild ist
    const kf = bb.x1 - bb.x0 > 30 || bb.z1 - bb.z0 > 30 ? 0.9 : 0.45;
    const nt = new THREE.Vector3(mx + (cx - mx) * kf, Math.max(1.2, cy * 0.85 + 0.6), mz + (cz - mz) * kf);
    const ins = this.insideInfo(nt);
    if (ins) {
      // Innenausbau: Kamera richtet sich weich auf den Zielplatz aus und geht näher heran, alles darüber wird ausgeblendet
      if (!this.inside) { this.inside = { dist: S.orbit.tDist, phi: S.orbit.tPhi }; }
      setCut(ins.cutY);
      S.orbit.tTarget.set(cx, Math.max(0.8, cy), cz);
      S.orbit.tDist = Math.max(S.orbit.minD, Math.min(this.inside.dist, ins.dist));
      S.orbit.tPhi = Math.min(this.inside.phi, 0.82);
      return;
    }
    this.endInside();
    S.orbit.tTarget.copy(nt);
  }
  /** nach dem Innenausbau zurück zur normalen Ansicht */
  endInside() { if (!this.inside) return; setCut(null); S.orbit.tDist = this.inside.dist; S.orbit.tPhi = this.inside.phi; this.inside = null; }
  /** Belegungsraster der schon gebauten (sichtbaren, undurchsichtigen) Teile – für den Sichttest. Wächst Schritt für Schritt mit. */
  occUpdate() {
    const o = this.occ || (this.occ = { g: new Set(), upto: 0, top: 0 });
    const add = (p) => {
      if (OCC_SKIP.has(p.t) || (COLORS[p.c] && COLORS[p.c].trans)) return;
      const [fw, fd] = footprint(p), y0 = Math.floor(p.y), y1 = Math.max(y0 + 1, Math.ceil(p.y + p.h));
      for (let x = p.x; x < p.x + fw; x++) for (let z = p.z; z < p.z + fd; z++) for (let y = y0; y < y1; y++) o.g.add(((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512));
      o.top = Math.max(o.top, y1);
    };
    for (; o.upto < this.step; o.upto++) {
      const st = this.steps[o.upto];
      if (st.sub) { const sb = this.subs.get(st.sub); if (sb.last >= this.step) break; if (o.upto === sb.first) sb.parts.forEach(add); continue; }
      st.forEach(add);
    }
    return o;
  }
  /** Liegt der aktuelle Schritt „innen“ = ist der Zielplatz von der normalen Kamera aus durch schon gebaute Teile verdeckt?
   *  (Sichtstrahl vom Zielplatz zur Kamera durch das Belegungsraster.) Bodenplatten im Freien lösen so nichts mehr aus.
   *  Rückgabe: Schnitthöhe (knapp über dem Schritt) und Kamera-Abstand */
  insideInfo(nt) {
    if (!this.cur || !this.cur.length || this.step < 1) return null;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = 0;
    for (const p of this.cur) { const [fw, fd] = footprint(p); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + fw); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z + fd); top = Math.max(top, p.y + p.h); }
    const occ = this.occUpdate(), o = S.orbit, base = this.inside || { dist: o.tDist, phi: o.tPhi };
    const sp = Math.sin(base.phi), cam = new THREE.Vector3(nt.x + base.dist * sp * Math.sin(o.tTheta), nt.y + base.dist * Math.cos(base.phi), nt.z + base.dist * sp * Math.cos(o.tTheta));
    const yMax = occ.top * PH + 0.5, d = new THREE.Vector3(), P = new THREE.Vector3();
    let hidden = 0;
    for (const p of this.cur) {
      const [fw, fd] = footprint(p);
      P.set(p.x + fw / 2, (p.y + p.h) * PH + 0.05, p.z + fd / 2);
      d.subVectors(cam, P); const len = Math.min(d.length(), 80); d.normalize();
      for (let t = 0.55; t < len; t += 0.25) {
        const x = P.x + d.x * t, y = P.y + d.y * t, z = P.z + d.z * t;
        if (y > yMax) break;
        if (occ.g.has(((Math.floor(x) + 512) * 1024 + (Math.floor(y / PH) + 512)) * 1024 + (Math.floor(z) + 512))) { hidden++; break; }
      }
    }
    // Einstieg: mind. die Hälfte des Schritts verdeckt; schon im Innenausbau: bleiben, solange noch etwas verdeckt ist (kein Hin-und-her-Springen)
    if (this.inside ? !hidden : hidden * 2 < this.cur.length) return null;
    return { cutY: (top + 2.5) * PH, dist: 14 + (x1 - x0 + z1 - z0) * 0.6 };
  }
  groups() {
    const map = new Map();
    for (const p of this.cur) {
      if (p._done) continue;
      const k = trayKey(p); if (!map.has(k)) map.set(k, []); map.get(k).push(p);
    }
    return map;
  }
  renderTray() {
    const tray = this.o.tray; tray.innerHTML = '';
    const gr = this.groups();
    for (const [k, list] of gr) {
      const p = list[0];
      const b = document.createElement('button');
      b.className = 'titem'; b.dataset.k = k; b.dataset.nav = 'tray';
      b.innerHTML = `<img alt="" src="${partIcon(p)}"><b>${list.length}×</b><span style="--c:${COLORS[p.c].hex}"></span>`;
      b.title = `${partLabel(p)} · ${COLORS[p.c].name}`;
      this.bindItem(b, k);
      tray.appendChild(b);
    }
    if (!this.selKey || !gr.has(this.selKey)) this.selKey = gr.keys().next().value || null;
    this.markSel();
  }
  markSel() { this.o.tray.querySelectorAll('.titem').forEach((b) => b.classList.toggle('sel', b.dataset.k === this.selKey)); }
  updateTrayCounts() {
    const gr = this.groups();
    this.o.tray.querySelectorAll('.titem').forEach((b) => {
      const l = gr.get(b.dataset.k);
      if (!l) { b.classList.add('gone'); setTimeout(() => b.remove(), 260); } else b.querySelector('b').textContent = l.length + '×';
    });
    if (!gr.has(this.selKey)) { this.selKey = gr.keys().next().value || null; this.markSel(); }
  }
  bindItem(b, k) {
    // Teile müssen selbst gezogen werden: Antippen wählt nur aus und zeigt den Platz
    let down = null, dragging = false, scrolling = false, sl0 = 0;
    b.addEventListener('pointerdown', (e) => {
      if (this.waiting) return;
      e.preventDefault();
      down = { x: e.clientX, y: e.clientY, t: performance.now() }; dragging = false; scrolling = false; sl0 = this.o.tray.scrollLeft;
      this.selKey = k; this.markSel(); SFX.pick();
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!dragging && !scrolling) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) scrolling = true;
        else if (Math.hypot(dx, dy) > 8) { dragging = true; this.startDrag(k, e); }
      }
      if (scrolling) this.o.tray.scrollLeft = sl0 - dx;
      if (dragging) this.moveDrag(e);
    });
    const up = (e) => {
      if (!down) return;
      if (dragging) this.endDrag(e);
      else if (!scrolling) { this.hint(); this.o.tapHint && this.o.tapHint(); }
      down = null; dragging = false; scrolling = false;
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', () => { if (dragging) this.cancelDrag(); down = null; dragging = false; });
  }
  candidates(k) { return this.cur ? this.cur.filter((p) => !p._done && !p._busy && trayKey(p) === k) : []; }
  centerOf(p) { const [fw, fd] = footprint(p); const v = new THREE.Vector3(p.x + fw / 2, (p.y + p.h / 2) * PH, p.z + fd / 2); if (p.sub && this.subName === p.sub) v.add(this.subs.get(p.sub).off); return v; }
  offOf(p) { return p.sub && this.subName === p.sub ? this.subs.get(p.sub).off : new THREE.Vector3(); }
  startDrag(k, e) {
    const c = this.candidates(k); if (!c.length) return;
    S.dragLock = true;
    const it = this.o.tray.querySelector('.titem.sel'), r = it ? it.getBoundingClientRect() : null;
    this.drag = { k, mesh: partMesh({ ...c[0], x: 0, z: 0 }, { solid: true }), y: c[0].y * PH, near: null, home: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null };
    this.drag.mesh.scale.setScalar(1.08);
    this.group.add(this.drag.mesh);
    this.moveDrag(e);
  }
  moveDrag(e) {
    const d = this.drag; if (!d) return;
    const px = e.clientX, py = e.clientY - 70;
    // nächstes Ziel auf dem Bildschirm suchen
    let best = null, bd = 1e9;
    for (const p of this.candidates(d.k)) { const c = this.centerOf(p), s = toScreen(c.x, c.y, c.z); const dd = Math.hypot(s.x - px, s.y - py); if (dd < bd) { bd = dd; best = p; } }
    const snapR = Math.max(56, Math.min(S.w, S.h) * 0.11);
    d.near = bd < snapR ? best : null;
    const target = d.near ? d.near : (best || this.candidates(d.k)[0]);
    if (target) d.y = target.y * PH + this.offOf(target).y;
    const hit = screenToPlane(px, py, d.y + (d.near ? 0 : 0.8));
    if (hit) {
      const [fw, fd] = footprint(target || {});
      let x = hit.x - (fw || 1) / 2, z = hit.z - (fd || 1) / 2, y = d.y + 0.8;
      if (d.near) { const of = this.offOf(d.near); x = d.near.x + of.x; z = d.near.z + of.z; y = d.y + 0.25; }
      d.mesh.position.set(x + (fw || 1) / 2, y, z + (fd || 1) / 2);
      d.mesh.rotation.y = target ? -(target.r || 0) * Math.PI / 2 : 0;
    }
    const gh = d.near && this.ghosts.get(d.near);
    for (const [p, g] of this.ghosts) g.scale.setScalar(g === gh ? 1.06 : 1);
  }
  endDrag() {
    const d = this.drag; if (!d) return;
    S.dragLock = false; this.drag = null;
    for (const g of this.ghosts.values()) g.scale.setScalar(1);
    if (d.near) { this.group.remove(d.mesh); this.place(d.near, d.mesh.position.clone().sub(this.offOf(d.near))); }
    else { SFX.wrong(); this.flyBack(d); }
  }
  cancelDrag() { const d = this.drag; if (!d) return; S.dragLock = false; this.drag = null; this.flyAway(d.mesh); }
  flyBack(d) {
    // Teil fliegt zurück in die Ablage
    const mesh = d.mesh, p0 = mesh.position.clone();
    const ray = new THREE.Raycaster(), h = d.home || { x: S.w / 2, y: S.h - 60 };
    ray.setFromCamera(new THREE.Vector2(h.x / S.w * 2 - 1, -(h.y / S.h) * 2 + 1), S.camera);
    const p1 = ray.ray.origin.clone().addScaledVector(ray.ray.direction, 6);
    this.anim(0.32, (t) => { const e = ease(t); mesh.position.lerpVectors(p0, p1, e); mesh.position.y += Math.sin(t * Math.PI) * 1.5; mesh.scale.setScalar(1.08 * (1 - e * 0.8)); }, () => this.group.remove(mesh));
  }
  flyAway(mesh) {
    const p0 = mesh.position.clone();
    this.anim(0.28, (t) => { mesh.position.y = p0.y + t * 3; mesh.scale.setScalar(1.08 * (1 - t)); }, () => this.group.remove(mesh));
  }
  placeNext(k) {
    const c = this.candidates(k); if (!c.length) return false;
    // bevorzugt das Teil, das der Kamera am nächsten ist → gut sichtbar
    let best = c[0], bd = 1e9;
    for (const p of c) { const ce = this.centerOf(p); const dd = ce.distanceTo(S.camera.position) - ce.y * 0.6; if (dd < bd) { bd = dd; best = p; } }
    this.place(best);
    return true;
  }
  placeAll(k) {
    const c = this.candidates(k); if (!c.length) return;
    haptic(15);
    c.forEach((p, i) => { p._busy = true; setTimeout(() => { p._busy = false; if (!p._done && this.cur && this.cur.includes(p)) this.place(p); }, i * 110); });
  }
  place(p, from) {
    if (!this.cur || p._done) return;
    p._done = true;
    const g = this.ghosts.get(p); if (g) { g.parent && g.parent.remove(g); this.ghosts.delete(p); }
    const mesh = partMesh(p); this.par.add(mesh); this.real.set(p, mesh);
    const end = mesh.position.clone(), start = from ? from.clone() : end.clone().add(new THREE.Vector3(0, 3.2 + Math.random(), 0));
    mesh.position.copy(start);
    const dur = from ? 0.16 : 0.32;
    this.anim(dur, (t) => {
      const e = from ? ease(t) : ease(t);
      mesh.position.lerpVectors(start, end, e);
      mesh.scale.setScalar(1 + (1 - t) * 0.06);
    }, () => {
      mesh.position.copy(end);
      SFX.snap(p.w * p.d * (p.h / 3)); haptic(9);
      this.squash(mesh); this.puff(end.clone().add(this.offOf(p)), p);
      this.updateTrayCounts();
      this.o.progress && this.o.progress();
      p._landed = true;
      if (this.cur && this.cur.includes(p) && !this.waiting && this.cur.every((q) => q._landed)) this.finishStep();
    });
  }
  squash(mesh) {
    this.anim(0.22, (t) => { const s = 1 + Math.sin(t * Math.PI) * 0.06 * (1 - t); mesh.scale.set(1 + (s - 1) * 0.6, 2 - s, 1 + (s - 1) * 0.6); }, () => mesh.scale.setScalar(1));
  }
  puff(pos, p) {
    const n = 6, geo = new THREE.SphereGeometry(0.09, 6, 4), m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    const [fw, fd] = footprint(p);
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(geo, m); const a = (i / n) * Math.PI * 2;
      const r0 = Math.max(fw, fd) * 0.55;
      s.position.set(pos.x + Math.cos(a) * r0, pos.y + 0.05, pos.z + Math.sin(a) * r0); this.group.add(s);
      const v = new THREE.Vector3(Math.cos(a), 0.5, Math.sin(a)).multiplyScalar(1.6);
      this.anim(0.35, (t) => { s.position.addScaledVector(v, 0.016); m.opacity = 0.9 * (1 - t); s.scale.setScalar(1 + t); }, () => this.group.remove(s));
    }
  }
  finishStep() {
    this.waiting = true;
    SFX.step();
    const bi = this.bag, st = this.steps[this.step];
    const lastInBag = this.step + 1 >= this.bagStart[bi] + this.m.bags[bi].length;
    const sb = st.sub ? this.subs.get(st.sub) : null, subDone = sb && sb.last === this.step;
    const next = () => {
      this.step++;
      for (const g of this.real.values()) g.parent && g.parent.remove(g); this.real.clear();
      if (sb && !subDone) this.rebakeSub(st.sub, this.step);
      if (subDone) {
        for (let b2 = this.bagOf[sb.first]; b2 <= bi; b2++) this.rebakeBag(b2, this.step); // nur Tüten mit Unterbau-Schritten neu backen
        // aufgesetzten Unterbau erst jetzt wegnehmen – im selben Moment, in dem er im Modell gebacken ist (kein Frame ohne Dach)
        if (sb.g) { if (sb.bake) { sb.g.remove(sb.bake); sb.bake.traverse((x) => { if (x.isMesh || x.userData.edges) x.geometry.dispose(); }); sb.bake = null; } this.group.remove(sb.g); sb.g = null; }
      }
      else if (lastInBag) this.rebakeBag(bi, this.step);
      else if (!sb) this.appendStep(bi, this.step - 1);
      this.o.stepDone && this.o.stepDone(this.step);
      this.waiting = false;
      // Tütenwechsel / Ende: Innenausbau-Schnitt beenden (sonst bleibt das Modell oben abgeschnitten)
      if (this.step >= this.steps.length) { this.endInside(); this.clearStep(); this.o.tray.innerHTML = ''; this.o.done && this.o.done(); }
      else if (lastInBag) { this.endInside(); this.clearStep(); this.o.tray.innerHTML = ''; this.o.bagDone && this.o.bagDone(bi + 1); }
      else this.showStep();
    };
    if (subDone) {
      // Unterbau fertig: anheben und aufs Modell setzen
      setTimeout(() => {
        this.rebakeSub(st.sub, this.step + 1);
        for (const g of this.real.values()) g.parent && g.parent.remove(g); this.real.clear();
        this.o.subDone && this.o.subDone(st.sub);
        const p0 = sb.g.position.clone(), lift = Math.max(4, this.m.bb.y1 * 0.4);
        this.endInside();
        const follow = this.aimLanding(sb, lift);
        this.anim(1.1, (t) => { const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; sb.g.position.lerpVectors(p0, new THREE.Vector3(), e); sb.g.position.y += Math.sin(t * Math.PI) * lift; follow && follow(e); }, () => {
          sb.g.position.set(0, 0, 0); SFX.snap(6); haptic(25);
          setTimeout(next, 150); // Unterbau bleibt sichtbar, bis next() ihn ins Modell gebacken hat
        });
      }, 260);
      return;
    }
    setTimeout(next, 260);
  }
  /** Kamera beim Aufsetzen eines Unterbaus: Modell (vom Boden an) und der landende Unterbau samt Hub-Bogen im Bild */
  aimLanding(sb, lift) {
    const bb = this.m.bb, o = S.orbit;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = 0;
    for (const p of sb.parts) { const [fw, fd] = footprint(p); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + fw); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z + fd); top = Math.max(top, (p.y + p.h) * PH); }
    const big = bb.x1 - bb.x0 > 30 || bb.z1 - bb.z0 > 30;
    const vf = S.camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * S.camera.aspect);
    const fit = (size) => Math.max(size * 0.62 / Math.tan(hf / 2), size * 0.85 / Math.tan(vf / 2)) * (S.fitK || 1);
    if (big) {
      // großes Modell (Master-Set): Kamera begleitet den Unterbau vom Bauplatz bis zum Landeplatz
      const lx = (x0 + x1) / 2, lz = (z0 + z1) / 2, ly = Math.max(1.2, top * 0.5), sp = sb.g.position.clone();
      const size = Math.max(x1 - x0, z1 - z0, top + lift) + 10;
      o.tDist = Math.min(o.maxD || 1e9, Math.max(o.tDist, fit(size)));
      const from = new THREE.Vector3(lx + sp.x, ly + lift * 0.3, lz + sp.z), to = new THREE.Vector3(lx, ly, lz);
      o.tTarget.copy(from);
      return (e) => o.tTarget.lerpVectors(from, to, e);
    }
    // normales Modell: ganzes Modell vom Boden an samt Hub-Bogen
    const hTop = Math.max(bb.y1, top + lift * 0.5);
    o.tTarget.set((bb.x0 + bb.x1) / 2, Math.max(1.2, hTop * 0.42), (bb.z0 + bb.z1) / 2);
    o.tDist = Math.min(o.maxD || 1e9, Math.max(o.tDist, fit(Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0, hTop * 1.1, 6))));
    return null;
  }
  /** Tipp: Kamera zum Schritt drehen und Geister aufblitzen lassen */
  hint() {
    if (!this.cur) return;
    const p = this.cur.find((q) => !q._done && trayKey(q) === this.selKey) || this.cur.find((q) => !q._done); if (!p) return;
    const c = this.centerOf(p), o = S.orbit;
    o.tTheta = Math.atan2(c.x - o.target.x, c.z - o.target.z) || o.tTheta; o.tPhi = 0.9;
    this.flash = 1.4;
  }
  anim(dur, fn, done) { this.anims.add({ t: 0, dur, fn, done }); }
  update(dt, now) {
    for (const a of [...this.anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { this.anims.delete(a); a.done && a.done(); } }
    // Geister pulsieren
    this.pulse += dt * (this.flash ? 9 : 3.2); if (this.flash) this.flash = Math.max(0, this.flash - dt);
    const op = 0.22 + (Math.sin(this.pulse) * 0.5 + 0.5) * (this.flash ? 0.6 : 0.3);
    for (const g of this.ghosts.values()) g.children.forEach((m) => { m.material.opacity = op; });
    // Markierung über dem nächsten Ziel
    const mk = this.o.marker;
    if (mk) {
      const p = this.cur && !this.drag && this.cur.find((q) => !q._done && trayKey(q) === this.selKey);
      if (p) { const c = this.centerOf(p); const s = toScreen(c.x, c.y + p.h * PH * 0.5 + 0.4, c.z); mk.style.transform = `translate(${s.x}px,${s.y}px)`; mk.hidden = false; }
      else mk.hidden = true;
    }
  }
  /** Controller: Auswahl wechseln */
  cycle(dir) {
    const keys = [...this.groups().keys()]; if (!keys.length) return;
    const i = Math.max(0, keys.indexOf(this.selKey)); this.selKey = keys[(i + dir + keys.length) % keys.length]; this.markSel(); SFX.tick();
    const el = this.o.tray.querySelector('.titem.sel'); el && el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }
  placeSel() { if (!this.waiting && this.selKey) this.placeNext(this.selKey); }
  placeSelAll() { if (!this.waiting && this.selKey) this.placeAll(this.selKey); }
  destroy() {
    S.tickers.delete(this.tick); S.dragLock = false; clearCut();
    S.root.remove(this.group);
    this.group.traverse((x) => { if (x.isMesh && (this.bagChunks.some((c) => c && c.children.includes(x)) || this.live.some((l) => l && l.some((g) => g.children.includes(x))))) x.geometry.dispose(); });
    if (this.o.marker) this.o.marker.hidden = true;
  }
}
export { nudgeOrbit };
