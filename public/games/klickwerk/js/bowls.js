// Klickwerk – Schälchen: Steine nach dem Aufreißen nach Farbe sortiert in kleinen Keramik-Schalen (Teilevorrat beim Bauen)
import * as THREE from '../vendor/three.module.min.js';
import { S } from './scene.js';
import { partMesh, COLORS } from './bricks.js';
import { SFX } from './audio.js';

const MAX_BOWLS = 12, MAX_SHOW = 7, R = 1.05, BS = 1.22, GAP = 3.1, ROWGAP = 3.8;
const PASTELL = ['#f0a9a0', '#94d3b8', '#a3c3ee', '#f3d27a', '#c2acec', '#f2b48c', '#b5dc96', '#eaa9cd', '#8fd0dc', '#e3c9a0'];
const ease = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/* ---------- Geometrie (einmal) ---------- */
let G = null;
function geos() {
  if (G) return G;
  const out = [], inn = [];
  // Außenwand: Standring → bauchige Wand → gerundeter Rand
  out.push(new THREE.Vector2(0, 0.02), new THREE.Vector2(0.5, 0.02), new THREE.Vector2(0.56, 0.0), new THREE.Vector2(0.6, 0.06), new THREE.Vector2(0.62, 0.1));
  for (let i = 0; i <= 10; i++) { const a = i / 10; out.push(new THREE.Vector2(0.62 + Math.sin(a * Math.PI / 2) * (R - 0.62), 0.1 + (1 - Math.cos(a * Math.PI / 2)) * 0.0 + a * 0.56)); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI; out.push(new THREE.Vector2(R - 0.05 + Math.cos(a) * 0.05, 0.66 + Math.sin(a) * 0.05)); }
  // Innenwand (heller Glanz)
  for (let i = 0; i <= 10; i++) { const a = i / 10; inn.push(new THREE.Vector2(R - 0.1 - Math.sin(a * Math.PI / 2) * 0.0 - a * a * (R - 0.1), 0.66 - Math.sin(a * Math.PI / 2) * 0.5)); }
  const outer = new THREE.LatheGeometry(out, 44), inner = new THREE.LatheGeometry(inn.reverse(), 44);
  const shadow = new THREE.CircleGeometry(1.45, 32); shadow.rotateX(-Math.PI / 2);
  G = { outer, inner, shadow };
  return G;
}
const MATS = new Map();
function bowlMat(hex) {
  if (MATS.has(hex)) return MATS.get(hex);
  const m = new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.38, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.55 });
  MATS.set(hex, m); return m;
}
const INNER = new Map();
function innerMat(hex) {
  if (INNER.has(hex)) return INNER.get(hex);
  const c = new THREE.Color(hex).lerp(new THREE.Color(0xfffaf2), 0.42);
  const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, color: c, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.5 });
  INNER.set(hex, m); return m;
}
let shadowTex = null;
function shadowMat() {
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 10, 64, 64, 62); gr.addColorStop(0, 'rgba(40,22,10,.42)'); gr.addColorStop(0.55, 'rgba(40,22,10,.18)'); gr.addColorStop(1, 'rgba(40,22,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); shadowTex = new THREE.CanvasTexture(c);
  }
  return new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 1 });
}
/* ---------- Beschriftung: Farbpunkt + Anzahl ---------- */
function labelTex(color, n) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.shadowColor = 'rgba(40,20,8,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
  g.fillStyle = 'rgba(255,252,246,.96)'; rr(14, 12, 228, 84, 42); g.fill();
  g.shadowColor = 'transparent';
  const C = COLORS[color] || { hex: '#ccc' };
  g.fillStyle = C.hex; g.beginPath(); g.arc(60, 54, 27, 0, 7); g.fill();
  g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.15)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(52, 46, 9, 0, 7); g.fill();
  g.fillStyle = '#3a2618'; g.font = '400 54px Lilita, Nunito, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(n > 0 ? `${n}×` : '✓', 104, 58);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Ein einzelnes Teil passend klein für Schale/Purzeln */
export function smallPart(p, s) {
  const m = partMesh({ ...p, x: 0, z: 0, y: 0, r: 0 }, { solid: true });
  const k = s ?? Math.min(0.44, 1.3 / Math.max(p.w, p.d, 1));
  m.scale.setScalar(k);
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0);
  m.userData.k = k;
  return m;
}

/**
 * Schälchen-Reihe vor der Bauunterlage.
 * parts: Teile (alle, die einsortiert werden), anchor: {x, z} Mitte der Vorderkante, maxW: verfügbare Breite
 */
export class Bowls {
  constructor(parts, anchor, maxW = 14) {
    this.g = new THREE.Group(); S.root.add(this.g);
    this.anims = new Set(); this.sel = null; this.selFn = null;
    // nach Farbe gruppieren, größte Gruppen zuerst; zu viele Farben → letzte Schale „gemischt“
    const map = new Map();
    for (const p of parts) { if (!map.has(p.c)) map.set(p.c, []); map.get(p.c).push(p); }
    let groups = [...map.entries()].sort((a, b) => b[1].length - a[1].length);
    if (groups.length > MAX_BOWLS) { const rest = groups.slice(MAX_BOWLS - 1).flatMap((x) => x[1]); groups = groups.slice(0, MAX_BOWLS - 1); groups.push(['mix', rest]); }
    const n = groups.length;
    const cols = Math.max(3, Math.min(n, Math.floor((maxW + 2) / GAP), 7)), rows = Math.ceil(n / cols);
    this.colorOf = new Map();
    const { outer, inner, shadow } = geos();
    this.list = groups.map(([color, list], i) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i % cols;
      const x = anchor.x + (col - (inRow - 1) / 2) * GAP, z = anchor.z + row * ROWGAP;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = (i * 1.7) % 6.28;
      const body = new THREE.Group(); body.scale.setScalar(BS); g.add(body);
      const o = new THREE.Mesh(outer, bowlMat(PASTELL[i % PASTELL.length])); o.castShadow = true; o.receiveShadow = true; body.add(o);
      const im = new THREE.Mesh(inner, innerMat(PASTELL[i % PASTELL.length])); im.receiveShadow = true; body.add(im);
      const sh = new THREE.Mesh(shadow, shadowMat()); sh.scale.setScalar(BS); sh.position.y = 0.012; sh.renderOrder = 1; g.add(sh);
      const content = new THREE.Group(); body.add(content);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(color === "mix" ? list[0].c : color, list.length), transparent: true, depthWrite: false, depthTest: false }));
      spr.scale.set(1.5, 0.66, 1); spr.position.set(x, 0.05, z + R * BS + 0.4); spr.center.set(0.5, 0); spr.renderOrder = 20; spr.visible = false;
      this.g.add(g); this.g.add(spr);
      for (const p of list) this.colorOf.set(p, i);
      const b = { i, color, list, total: list.length, left: list.length, g, body, content, spr, kinds: uniqKinds(list), shown: 0, label: list.length };
      g.scale.setScalar(0.001);
      return b;
    });
    this.box = { x0: anchor.x - (Math.min(cols, n) / 2) * GAP, x1: anchor.x + (Math.min(cols, n) / 2) * GAP, z0: anchor.z - R * BS, z1: anchor.z + (rows - 1) * ROWGAP + R * BS + 1.2, rows, cols };
    this.tick = (dt) => this.update(dt);
    S.tickers.add(this.tick);
  }
  /** Schale für ein Teil */
  bowlOf(p) { return this.list[this.colorOf.get(p) ?? this.list.findIndex((b) => b.color === p.c || b.color === 'mix')] || this.list[this.list.length - 1]; }
  /** Weltpunkt über der Schalenmitte (Ziel beim Einsortieren) */
  target(b) { return new THREE.Vector3(b.g.position.x, 0.75 * BS, b.g.position.z); }
  anim(dur, fn, done, delay = 0) { this.anims.add({ t: -delay, dur, fn, done }); }
  update() {
    const now0 = performance.now(), dt = Math.min(0.1, Math.max(0.001, (now0 - (this.lastT || now0)) / 1000)) * (window.__kwTS || 1); this.lastT = now0;
    for (const a of [...this.anims]) { a.t += dt; if (a.t < 0) continue; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { this.anims.delete(a); a.done && a.done(); } }
    // ausgewählte Teile-Farbe in der Leiste: passende Schale wippt leicht
    // Beschriftung lesbar halten: mindestens ~20 px hoch, aber nie breiter als der Schalenabstand
    const tanV = Math.tan(S.camera.fov * Math.PI / 360);
    for (const b of this.list) {
      if (!b.spr.visible || b.popping) continue;
      const d = S.camera.position.distanceTo(b.spr.position), ppu = S.h / (2 * d * tanV);
      const hh = Math.max(0.66, Math.min(1.2, 22 / ppu)); b.spr.scale.set(hh * 2.27, hh, 1);
    }
    const sc = this.selFn ? this.selFn() : null;
    const now = performance.now() / 1000;
    for (const b of this.list) {
      const on = sc && (b.color === sc || (b.color === 'mix' && !this.list.some((x) => x.color === sc))) && b.left > 0;
      const tgt = on ? 0.18 + Math.sin(now * 4) * 0.08 : 0;
      b.body.position.y += (tgt - b.body.position.y) * Math.min(1, dt * 10);
    }
  }
  /** Schalen erscheinen (gestaffelt, mit Federn) */
  popIn(stagger = 0.05) {
    this.list.forEach((b, i) => this.anim(0.42, (t) => b.g.scale.setScalar(Math.max(0.001, back(t))), () => b.g.scale.setScalar(1), i * stagger));
  }
  /** sofort sichtbar (Weiterbauen) */
  showNow() { this.list.forEach((b) => { b.g.scale.setScalar(1); this.fill(b, b.left); this.setLabel(b, b.left); }); }
  /** Teil-Mesh in eine Schale legen (oder verwerfen, wenn sie schon voll aussieht) */
  drop(b, mesh) {
    this.squish(b); SFX.plink(b.i);
    if (!b.spr.visible) { b.spr.visible = true; b.popping = true; this.anim(0.3, (t) => b.spr.scale.set(1.5 * back(t), 0.66 * back(t), 1), () => { b.popping = false; }); }
    if (b.shown >= MAX_SHOW || !mesh) { if (mesh && mesh.parent) mesh.parent.remove(mesh); return; }
    this.lay(b, mesh, b.shown++);
  }
  lay(b, mesh, i) {
    b.content.attach(mesh);
    const a = i * 2.39996, rr = i === 0 ? 0 : 0.22 + 0.2 * Math.sqrt(i / MAX_SHOW);
    mesh.position.set(Math.cos(a) * rr, 0.2 + i * 0.045, Math.sin(a) * rr);
    mesh.rotation.set((i % 3 - 1) * 0.35, a * 1.3, ((i + 1) % 3 - 1) * 0.3);
    const k = mesh.userData.k || 0.4; mesh.scale.setScalar(Math.min(k, 0.4) / BS);
  }
  /** Inhalt passend zur Restmenge aufbauen */
  fill(b, left) {
    const want = Math.min(MAX_SHOW, left);
    while (b.shown > want) { const m = b.content.children[b.content.children.length - 1]; if (!m) break; b.content.remove(m); b.shown--; }
    while (b.shown < want) { const p = b.kinds[b.shown % b.kinds.length]; this.lay(b, smallPart(p), b.shown); b.shown++; }
  }
  setLabel(b, n) {
    if (b.label === n && b.spr.visible) return;
    b.label = n; b.spr.visible = true;
    const old = b.spr.material.map; b.spr.material.map = labelTex(b.color === 'mix' ? b.list[0].c : b.color, n); b.spr.material.needsUpdate = true; old && old.dispose();
    b.spr.material.opacity = n > 0 ? 1 : 0.55;
  }
  /** alles sofort fertig einsortiert */
  finish() { this.anims.clear(); this.list.forEach((b) => { b.popping = false; b.g.scale.setScalar(1); b.body.scale.setScalar(BS); b.spr.scale.set(1.5, 0.66, 1); this.fill(b, b.left); this.setLabel(b, b.left); }); }
  /** Restmengen beim Bauen abgleichen. rest: Teile, die noch nicht verbaut sind */
  sync(rest) {
    const cnt = new Array(this.list.length).fill(0);
    for (const p of rest) { const b = this.bowlByColor(p.c); if (b) cnt[b.i]++; }
    this.list.forEach((b) => { const n = cnt[b.i]; if (n === b.left && b.label === n) return; const less = n < b.left; b.left = n; this.fill(b, n); this.setLabel(b, n); if (less) this.squish(b, 0.5); });
  }
  /** Pastellfarbe der Schale, in der eine Steinfarbe liegt (für die Teile-Leiste) */
  tint(c) { const b = this.bowlByColor(c); return b ? PASTELL[b.i % PASTELL.length] : null; }
  bowlByColor(c) { return this.list.find((b) => b.color === c) || this.list.find((b) => b.color === 'mix') || null; }
  squish(b, f = 1) { this.anim(0.3, (t) => { const s = Math.sin(t * Math.PI) * (1 - t) * f; b.body.scale.set(BS * (1 + s * 0.12), BS * (1 - s * 0.18), BS * (1 + s * 0.12)); }, () => b.body.scale.setScalar(BS)); }
  /** Schalen verschwinden lassen */
  popOut() {
    return new Promise((res) => {
      if (!this.list.length) { this.dispose(); return res(); }
      this.list.forEach((b, i) => { b.popping = true; this.anim(0.28, (t) => { const s = Math.max(0.001, 1 - ease(t)); b.g.scale.setScalar(s); b.spr.scale.set(1.5 * s, 0.66 * s, 1); }, null, i * 0.03); });
      setTimeout(() => { this.dispose(); res(); }, 300 + this.list.length * 30);
    });
  }
  dispose() {
    S.tickers.delete(this.tick); S.root.remove(this.g);
    this.list.forEach((b) => { b.spr.material.map && b.spr.material.map.dispose(); b.spr.material.dispose(); b.g.children.forEach((c) => c.material && c.material.map === shadowTex && c.material.dispose()); });
    this.list = [];
  }
}
function uniqKinds(list) {
  const seen = new Map();
  for (const p of list) { const k = `${p.t}:${Math.min(p.w, p.d)}x${Math.max(p.w, p.d)}:${p.h}:${p.c}`; if (!seen.has(k)) seen.set(k, p); }
  return [...seen.values()];
}
/** Anker für die Schälchen: vor der Bauunterlage (Matte reicht 3 Einheiten über das Modell hinaus) */
export function bowlAnchor(bb) { return { x: (bb.x0 + bb.x1) / 2, z: bb.z1 + 3 + 1.55 }; }
