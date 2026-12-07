// Klickwerk – Freibau: eigene Modelle auf einer Grundplatte bauen
import * as THREE from '../vendor/three.module.min.js';
import { S, frame, raycast, nudgeOrbit } from './scene.js';
import { partMesh, COLORS, footprint, PH, partLabel } from './bricks.js';
import { partIcon } from './icons.js';
import { SFX, haptic } from './audio.js';

const N = 24;
const KINDS = [
  { t: 'brick', w: 2, d: 4, h: 3 }, { t: 'brick', w: 2, d: 2, h: 3 }, { t: 'brick', w: 1, d: 4, h: 3 }, { t: 'brick', w: 1, d: 2, h: 3 }, { t: 'brick', w: 1, d: 1, h: 3 },
  { t: 'plate', w: 2, d: 4, h: 1 }, { t: 'plate', w: 2, d: 2, h: 1 }, { t: 'plate', w: 1, d: 2, h: 1 }, { t: 'tile', w: 2, d: 2, h: 1 }, { t: 'tile', w: 1, d: 2, h: 1 },
  { t: 'slope', w: 1, d: 2, h: 3 }, { t: 'round', w: 1, d: 1, h: 3 }, { t: 'round', w: 2, d: 2, h: 3 }, { t: 'cone', w: 1, d: 1, h: 3 }, { t: 'dome', w: 2, d: 2, h: 3 },
  { t: 'arch', w: 4, d: 1, h: 6 }, { t: 'door', w: 2, d: 1, h: 6 }, { t: 'fence', w: 2, d: 1, h: 3 }, { t: 'flower', w: 1, d: 1, h: 1 }, { t: 'bush', w: 1, d: 1, h: 2 },
  { t: 'lamp', w: 1, d: 1, h: 5 }, { t: 'wheel', w: 1, d: 2, h: 4 },
];
const PAL = ['red', 'orange', 'yellow', 'lime', 'green', 'dgreen', 'azure', 'blue', 'dblue', 'purple', 'pink', 'white', 'lgray', 'dgray', 'black', 'tan', 'brown', 'nougat', 'teal', 'gold', 'tclear', 'tblue'];

export class FreeBuild {
  constructor(ui, o) {
    this.o = o; this.parts = []; this.meshes = new Map(); this.kind = 0; this.color = 0; this.rot = 0; this.del = false;
    this.cursor = { x: 10, z: 10 };
    this.group = new THREE.Group(); S.root.add(this.group);
    const base = { t: 'plate', w: N, d: N, h: 1, c: 'green', x: -N / 2, z: -N / 2, y: -1 };
    this.base = partMesh(base); this.base.position.y = -PH + 0.001; this.group.add(this.base);
    frame({ x0: -N / 2, x1: N / 2, z0: -N / 2, z1: N / 2, y1: 6 }, { snap: true });
    S.orbit.tPhi = 0.95; S.orbit.auto = 0; S.matM.visible = false;
    this.el = document.createElement('div'); this.el.className = 'screen free';
    this.el.innerHTML = `<header class="bh"><button class="ibtn" data-x aria-label="Zurück">←</button><div class="bi"><b>Freibau</b><span id="fcount">0 Teile</span></div>
      <button class="ibtn" data-rot aria-label="Drehen">⟳</button><button class="ibtn" data-undo aria-label="Rückgängig">↶</button><button class="ibtn" data-del aria-label="Löschen">🗑️</button><button class="ibtn" data-menu aria-label="Menü">💾</button></header>
      <div class="fpal"><div class="kinds" id="kinds"></div><div class="cols" id="cols"></div></div>`;
    ui.appendChild(this.el);
    const kinds = this.el.querySelector('#kinds'), cols = this.el.querySelector('#cols');
    KINDS.forEach((k, i) => { const b = document.createElement('button'); b.className = 'kb'; b.dataset.i = i; b.title = partLabel(k); b.innerHTML = `<img alt="" src="${partIcon({ ...k, c: 'lgray' })}">`; b.onclick = () => { this.kind = i; this.sync(); SFX.tick(); }; kinds.appendChild(b); });
    PAL.forEach((c, i) => { const b = document.createElement('button'); b.className = 'cb'; b.style.setProperty('--c', COLORS[c].hex); b.title = COLORS[c].name; b.onclick = () => { this.color = i; this.sync(); SFX.tick(); }; cols.appendChild(b); });
    this.el.querySelector('[data-x]').onclick = () => o.exit();
    this.el.querySelector('[data-rot]').onclick = () => { this.rot = (this.rot + 1) % 4; this.updGhost(); SFX.tick(); };
    this.el.querySelector('[data-undo]').onclick = () => this.undo();
    this.el.querySelector('[data-del]').onclick = () => { this.del = !this.del; this.sync(); };
    this.el.querySelector('[data-menu]').onclick = () => this.menu();
    this.sync();
    // Zeiger: kurzer Tipp = setzen, Ziehen = Kamera
    const cv = S.renderer.domElement; let d0 = null;
    this.onDown = (e) => { d0 = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    this.onMove = (e) => { if (e.pointerType === 'mouse' && !d0) this.hover(e.clientX, e.clientY); };
    this.onUp = (e) => { if (d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) < 10 && performance.now() - d0.t < 500) { this.hover(e.clientX, e.clientY); this.act(); } d0 = null; };
    cv.addEventListener('pointerdown', this.onDown); cv.addEventListener('pointermove', this.onMove); cv.addEventListener('pointerup', this.onUp);
    this.key = (e) => { if (e.key === 'r') this.el.querySelector('[data-rot]').click(); if (e.key === 'z' && (e.ctrlKey || e.metaKey)) this.undo(); };
    addEventListener('keydown', this.key);
    this.updGhost();
  }
  get cur() { const k = KINDS[this.kind]; return { ...k, c: PAL[this.color], r: this.rot, x: this.cursor.x - N / 2, z: this.cursor.z - N / 2, y: 0 }; }
  sync() {
    this.el.querySelectorAll('.kb').forEach((b, i) => b.classList.toggle('sel', i === this.kind));
    this.el.querySelectorAll('.cb').forEach((b, i) => b.classList.toggle('sel', i === this.color));
    this.el.querySelector('[data-del]').classList.toggle('on', this.del);
    this.el.querySelector('#fcount').textContent = `${this.parts.length} Teile${this.del ? ' · Löschen aktiv' : ''}`;
    this.updGhost();
  }
  topAt(x, z, w, d) {
    let top = 0;
    for (const p of this.parts) { const [fw, fd] = footprint(p); if (p.x < x + w && p.x + fw > x && p.z < z + d && p.z + fd > z) top = Math.max(top, p.y + Math.max(1, p.h)); }
    return top;
  }
  hover(sx, sy) {
    const hit = raycast(sx, sy, [this.base, ...this.meshes.values()]);
    if (!hit) return;
    this.hitObj = hit.object;
    const pt = hit.point.clone();
    const [fw, fd] = footprint(this.cur);
    this.cursor.x = Math.max(0, Math.min(N - fw, Math.round(pt.x - fw / 2) + N / 2));
    this.cursor.z = Math.max(0, Math.min(N - fd, Math.round(pt.z - fd / 2) + N / 2));
    this.updGhost();
  }
  updGhost() {
    if (this.ghost) this.group.remove(this.ghost);
    if (this.del) { this.ghost = null; return; }
    const p = this.cur, [fw, fd] = footprint(p);
    p.x = Math.min(p.x, N / 2 - fw); p.z = Math.min(p.z, N / 2 - fd);
    p.y = this.topAt(p.x, p.z, fw, fd);
    this.ghost = partMesh(p, { ghost: true }); this.ghostP = p; this.group.add(this.ghost);
  }
  act() {
    if (this.del) {
      const m = this.hitObj && this.hitObj.parent; if (!m || !m.userData.part || m === this.base) return;
      const p = m.userData.part; this.parts = this.parts.filter((q) => q !== p); this.group.remove(m); this.meshes.delete(p);
      SFX.drop(); this.sync(); return;
    }
    const p = { ...this.ghostP };
    if (p.y > 60) return this.o.toast('Höher geht es nicht!', '⛔');
    this.parts.push(p);
    const m = partMesh(p); this.group.add(m); this.meshes.set(p, m);
    const y1 = m.position.y; m.position.y += 1.4;
    const t0 = performance.now();
    const an = () => { const t = Math.min(1, (performance.now() - t0) / 140); m.position.y = y1 + 1.4 * (1 - t * t); if (t < 1) requestAnimationFrame(an); else { SFX.snap(p.w * p.d * p.h / 3); haptic(8); } };
    an();
    this.sync();
  }
  undo() { const p = this.parts.pop(); if (!p) return; const m = this.meshes.get(p); this.group.remove(m); this.meshes.delete(p); SFX.drop(); this.sync(); }
  menu() {
    const P = this.o.P;
    const l = document.createElement('div'); l.className = 'layer modal in';
    l.innerHTML = `<div class="panel"><div class="ph">Meine Modelle</div>
      <div class="col"><button class="btn y" data-save data-nav data-default>💾 Speichern (${this.parts.length} Teile)</button>
      ${(P.creations || []).map((c, i) => `<div class="crow"><button class="btn" data-load="${i}" data-nav>📂 ${c.n} · ${c.p.length} Teile</button><button class="btn red sm" data-rm="${i}" data-nav>✕</button></div>`).join('')}
      <button class="btn" data-clear data-nav>Alles abreißen</button></div><button class="x" data-back aria-label="Schließen">✕</button></div>`;
    this.el.parentElement.appendChild(l);
    const close = () => l.remove();
    l.querySelector('[data-back]').onclick = close;
    l.querySelector('[data-save]').onclick = () => {
      if (!this.parts.length) return this.o.toast('Noch nichts gebaut', '🧱');
      P.creations = P.creations || []; if (P.creations.length >= 8) P.creations.shift();
      P.creations.push({ n: 'Modell ' + (P.creations.length + 1), p: this.parts.map(({ t, w, d, h, c, x, y, z, r }) => ({ t, w, d, h, c, x, y, z, r })) });
      this.o.save(); this.o.toast('Gespeichert!', '💾'); close();
    };
    l.querySelectorAll('[data-load]').forEach((b) => b.onclick = () => { this.clear(); for (const p of P.creations[+b.dataset.load].p) { const q = { ...p }; this.parts.push(q); const m = partMesh(q); this.group.add(m); this.meshes.set(q, m); } this.sync(); close(); });
    l.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { P.creations.splice(+b.dataset.rm, 1); this.o.save(); close(); this.menu(); });
    l.querySelector('[data-clear]').onclick = () => { this.clear(); close(); };
  }
  clear() { for (const m of this.meshes.values()) this.group.remove(m); this.meshes.clear(); this.parts = []; this.sync(); }
  pad(gp, edge, pressed) {
    const now = performance.now();
    if (!this.mv || now > this.mv) {
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const dx = pressed[15] || ax > 0.5 ? 1 : pressed[14] || ax < -0.5 ? -1 : 0, dz = pressed[13] || ay > 0.5 ? 1 : pressed[12] || ay < -0.5 ? -1 : 0;
      if (dx || dz) {
        // Bewegung relativ zur Kamera
        const th = S.orbit.theta, c = Math.cos(th), s = Math.sin(th);
        const wx = Math.round(dx * c + dz * s), wz = Math.round(-dx * s + dz * c);
        this.cursor.x = Math.max(0, Math.min(N - 1, this.cursor.x + wx)); this.cursor.z = Math.max(0, Math.min(N - 1, this.cursor.z + wz));
        this.updGhost(); this.mv = now + 130;
      }
    }
    if (edge(0)) this.act();
    if (edge(2)) this.undo();
    if (edge(3)) { this.rot = (this.rot + 1) % 4; this.updGhost(); }
    if (edge(4)) { this.kind = (this.kind + KINDS.length - 1) % KINDS.length; this.sync(); }
    if (edge(5)) { this.kind = (this.kind + 1) % KINDS.length; this.sync(); }
    if (edge(6)) { this.color = (this.color + PAL.length - 1) % PAL.length; this.sync(); }
    if (edge(7)) { this.color = (this.color + 1) % PAL.length; this.sync(); }
    if (edge(1)) this.o.exit();
    const rx = gp.axes[2] || 0, ry = gp.axes[3] || 0;
    nudgeOrbit(Math.abs(rx) > 0.15 ? -rx * 0.035 : 0, Math.abs(ry) > 0.15 ? -ry * 0.025 : 0, 0);
  }
  destroy() {
    const cv = S.renderer.domElement;
    cv.removeEventListener('pointerdown', this.onDown); cv.removeEventListener('pointermove', this.onMove); cv.removeEventListener('pointerup', this.onUp);
    removeEventListener('keydown', this.key);
    S.root.remove(this.group); this.el.remove();
  }
}
