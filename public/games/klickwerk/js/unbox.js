// Klickwerk – 3D-Karton und Tüten: Klebeband aufschlitzen, Deckel auf, Tüten springen heraus, Tüte aufreißen, Teile purzeln heraus
import * as THREE from '../vendor/three.module.min.js';
import { S, frame } from './scene.js';
import { partMesh, COLORS, trayKey } from './bricks.js';
import { SFX, haptic } from './audio.js';

const ease = (t) => 1 - Math.pow(1 - t, 3);
const inout = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const anims = new Set();
let tickOn = false;
function anim(dur, fn, done, delay = 0) { anims.add({ t: -delay, dur, fn, done }); ensureTick(); }
function ensureTick() {
  if (tickOn) return; tickOn = true;
  S.tickers.add(function tk(dt) {
    for (const a of [...anims]) { a.t += dt; if (a.t < 0) continue; const k = Math.min(1, a.t / a.dur); a.fn(k, dt); if (k >= 1) { anims.delete(a); a.done && a.done(); } }
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Texturen ---------- */
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function boxArt(o, w = 1024, h = 720, top = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const sc = o.color;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sc); gr.addColorStop(1, shade(sc, -0.35)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // Lichtstrahlen
  g.save(); g.globalAlpha = 0.12; g.translate(w * 0.62, h * 0.55); for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, -40); g.lineTo(w, 40); g.fill(); } g.restore();
  // Bild des Modells
  if (o.img) { const s = Math.min(w * 0.62, h * 0.78); g.drawImage(o.img, w * 0.36, h * 0.12, s, s); }
  // Logo
  g.fillStyle = '#fff'; roundRect(g, 26, 22, 300, 70, 18); g.fill();
  g.fillStyle = '#f8c81c'; roundRect(g, 40, 36, 40, 26, 6); g.fill(); g.fillStyle = '#d0281e'; roundRect(g, 64, 30, 22, 16, 4); g.fill();
  g.fillStyle = '#2b1d14'; g.font = '900 42px Lilita, Nunito, sans-serif'; g.textBaseline = 'middle'; g.fillText('KLICKWERK', 98, 58);
  // Seltenheit, Alter
  g.fillStyle = o.rarC; roundRect(g, w - 130, 26, 104, 62, 14); g.fill(); g.fillStyle = '#fff'; g.font = '900 40px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(o.rar, w - 78, 59);
  g.textAlign = 'left';
  // Name + Teile
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, h - 150, w, 150);
  g.fillStyle = '#fff'; g.font = `400 ${o.name.length > 20 ? 54 : 66}px Lilita, Nunito, sans-serif`; g.fillText(o.name, 32, h - 96);
  g.font = '800 34px Nunito, sans-serif'; g.fillStyle = '#ffe9a6'; g.fillText(`${o.series}  ·  ${o.parts} Teile`, 32, h - 42);
  g.fillStyle = '#fff'; roundRect(g, 26, 112, 92, 60, 12); g.fill(); g.fillStyle = '#2b1d14'; g.font = '900 34px Nunito, sans-serif'; g.fillText('6+', 46, 143);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function sideArt(o, w = 512, h = 160) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = shade(o.color, -0.15); g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '400 54px Lilita, sans-serif'; g.textBaseline = 'middle'; g.fillText('KLICKWERK', 24, h / 2);
  g.fillStyle = '#f8c81c'; for (let i = 0; i < 6; i++) { roundRect(g, w - 200 + i * 30, h / 2 - 14, 24, 28, 5); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255; const m = f < 0 ? 0 : 255, k = Math.abs(f); r = Math.round(r + (m - r) * k); gg = Math.round(gg + (m - gg) * k); b = Math.round(b + (m - b) * k); return `rgb(${r},${gg},${b})`; }
function numberTex(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#1e5bbd'; g.stroke();
  g.fillStyle = '#1e5bbd'; g.font = '400 76px Lilita, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const cardboard = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.9 });
const cardIn = new THREE.MeshStandardMaterial({ color: 0xb5864f, roughness: 0.95, side: THREE.BackSide });
const hidden = new THREE.MeshBasicMaterial({ visible: false });

/* ================= KARTON ================= */
/**
 * Karton auf den Tisch stellen. o: {id,name,series,color,parts,rar,rarC,img,bags,bagParts,cx,cz,size}
 * Rückgabe: {open(): Promise} – öffnet bei Wischen über das Klebeband oder Aufruf von open()
 */
export function makeBox(o) {
  const W = Math.min(12, 7 + o.size * 0.12), D = W * 0.72, H = 3.2;
  const g = new THREE.Group(); g.position.set(o.cx, 0, o.cz);
  const front = boxArt(o), side = sideArt(o), topT = boxArt(o, 1024, 720, true);
  const sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 0.6 }), frontM = new THREE.MeshStandardMaterial({ map: front, roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [sideM, sideM, hidden, cardboard, frontM, sideM]);
  body.position.y = H / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, H - 0.06, D - 0.12), [cardIn, cardIn, hidden, cardIn, cardIn, cardIn]); inner.position.y = H / 2 + 0.03; g.add(inner);
  // Deckel mit Scharnier an der Rückseite
  const hinge = new THREE.Group(); hinge.position.set(0, H, -D / 2); g.add(hinge);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.16, D + 0.14), [sideM, sideM, new THREE.MeshStandardMaterial({ map: topT, roughness: 0.5 }), cardboard, sideM, sideM]);
  lid.position.set(0, 0.08, D / 2); lid.castShadow = true; hinge.add(lid);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.9, 0.06), sideM); flap.position.set(0, -0.37, D + 0.1); hinge.add(flap);
  // Klebeband
  const tapeM = new THREE.MeshStandardMaterial({ color: 0xf3e3b0, transparent: true, opacity: 0.85, roughness: 0.3 });
  const tape = new THREE.Group(); tape.position.set(0, H, D / 2);
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 1.6), tapeM); t1.position.set(0, 0.17, -0.7); tape.add(t1);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 0.02), tapeM); t2.position.set(0, -0.6, 0.2); tape.add(t2);
  g.add(tape);
  // Tüten im Karton
  const bags = o.bags.map((n, i) => { const b = makeBag(n, o.bagParts[i]); b.position.set(-W / 2 + 1.6 + (i % 3) * 2.8, 0.5, -D / 2 + 1.8 + Math.floor(i / 3) * 1.2); b.rotation.y = (i % 2 ? 0.2 : -0.15); b.visible = false; g.add(b); return b; });
  S.root.add(g);
  // reinfallen
  g.position.y = 9; g.rotation.y = -0.5;
  anim(0.7, (t) => { g.position.y = 9 * (1 - ease(t)) + Math.sin(t * Math.PI) * 0.0; g.rotation.y = -0.5 * (1 - ease(t)); }, () => { SFX.box(); haptic(20); anim(0.25, (t) => { g.scale.set(1 + Math.sin(t * Math.PI) * 0.04, 1 - Math.sin(t * Math.PI) * 0.06, 1 + Math.sin(t * Math.PI) * 0.04); }); });
  const xs = o.bagSpots.map((v) => v.x), zs = o.bagSpots.map((v) => v.z);
  frame({ x0: Math.min(o.cx - W / 2, ...xs) - 2, x1: o.cx + W / 2 + 1, z0: Math.min(o.cz - D / 2, ...zs) - 2, z1: Math.max(o.cz + D / 2, ...zs) + 2, y1: H * 2 }, { zoom: 0.8 });
  S.orbit.tPhi = 0.92; S.orbit.tTheta = 0.35; S.orbit.auto = 0;
  let opened = false;
  const api = {
    group: g, W, D, H, bags,
    hitTape(sx, sy) { return true; },
    async open() {
      if (opened) return; opened = true;
      // Klebeband aufschlitzen
      SFX.rip(); haptic(15);
      anim(0.35, (t) => { t1.scale.z = 1 - t; t2.scale.y = 1 - t; tapeM.opacity = 0.85 * (1 - t); });
      await wait(380);
      // Deckel aufklappen (mit kleinem Federn)
      SFX.box();
      anim(0.75, (t) => { const e = t < 0.8 ? ease(t / 0.8) * 1.08 : 1.08 - (t - 0.8) / 0.2 * 0.08; hinge.rotation.x = -2.05 * e; });
      await wait(650);
      // Tüten springen heraus
      bags.forEach((b) => { b.visible = true; });
      for (let i = 0; i < bags.length; i++) {
        const b = bags[i], tgt = o.bagSpots[i];
        const p0 = new THREE.Vector3(); b.getWorldPosition(p0); S.root.attach(b);
        const r0 = b.rotation.y;
        anim(0.62, (t) => {
          const e = inout(t); b.position.lerpVectors(p0, tgt, e); b.position.y = p0.y + (tgt.y - p0.y) * e + Math.sin(t * Math.PI) * 5.5;
          b.rotation.y = r0 + (tgt.ry - r0) * e; b.rotation.z = Math.sin(t * Math.PI * 2) * 0.35; b.rotation.x = Math.sin(t * Math.PI) * 0.5;
        }, () => { b.rotation.set(0, tgt.ry, 0); SFX.drop(); haptic(8); squish(b); });
        SFX.bag();
        await wait(220);
      }
      await wait(600);
      // Karton zur Seite schieben und verschwinden lassen
      anim(0.6, (t) => { g.position.x = o.cx + ease(t) * (W * 2.5); g.position.y = Math.sin(t * Math.PI) * 1.2; g.rotation.y = t * 0.6; }, () => { S.root.remove(g); });
      await wait(450);
      return bags;
    },
    dispose() { S.root.remove(g); },
  };
  return api;
}
function squish(b) { const k = b.scale.x; anim(0.28, (t) => { const s = Math.sin(t * Math.PI) * (1 - t); b.scale.set(k * (1 + s * 0.18), k * (1 - s * 0.3), k * (1 + s * 0.18)); }, () => b.scale.setScalar(k)); }

/* ================= TÜTE ================= */
const bagM = new THREE.MeshPhysicalMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.55, roughness: 0.12, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
const BAG_S = 1.9;
const sealM = new THREE.MeshStandardMaterial({ color: 0xe9f3fa, transparent: true, opacity: 0.8, roughness: 0.3 });
function pillow(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d, 14, 2, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), y = p.getY(i), z = p.getZ(i) / (d / 2);
    const prof = Math.max(0.05, (1 - Math.pow(Math.abs(x), 3)) * (1 - Math.pow(Math.abs(z), 3)));
    p.setY(i, y * prof + h / 2 * prof);
    // leichte Falten
    p.setX(i, p.getX(i) * (1 - 0.03 * Math.sin(z * 9)));
  }
  g.computeVertexNormals(); return g;
}
/** Eine Tüte mit Nummer und sichtbaren Teilen darin. parts: Teile der Tüte */
export function makeBag(n, parts) {
  const b = new THREE.Group();
  const body = new THREE.Mesh(pillow(2.5, 0.9, 2.9), bagM); body.renderOrder = 5; b.add(body);
  const seal = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.42), sealM); seal.position.set(0, 0.04, -1.62); b.add(seal);
  for (let i = 0; i < 9; i++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 3), sealM); tooth.rotation.x = Math.PI / 2; tooth.position.set(-1.16 + i * 0.29, 0.04, -1.88); seal.add(tooth); tooth.position.sub(seal.position); }
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: numberTex(n), transparent: true })); num.rotation.x = -Math.PI / 2; num.position.set(0.55, 0.92, 0.55); b.add(num);
  // ein paar echte Teile in der Tüte (verkleinert)
  const seen = new Set(), inside = new THREE.Group();
  for (const p of parts) { const k = trayKey(p); if (seen.has(k) || seen.size >= 10) continue; seen.add(k); const m = partMesh({ ...p, x: 0, z: 0, y: 0, r: (seen.size % 2) }); const s = Math.min(0.36, 1.3 / Math.max(p.w, p.d, 1)); m.scale.setScalar(s); m.position.set((Math.random() - 0.5) * 1.5, 0.12 + Math.random() * 0.25, (Math.random() - 0.5) * 1.8); m.rotation.y = Math.random() * 6; inside.add(m); }
  b.add(inside);
  b.userData = { body, seal, num, inside, n };
  b.scale.setScalar(BAG_S);
  b.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return b;
}
/** Tüten ohne Animation auf den Tisch legen (Weiterbauen) */
export function placeBags(list, spots) { list.forEach((b, i) => { b.position.copy(spots[i]); b.rotation.set(0, spots[i].ry, 0); S.root.add(b); }); }

/** Tüte aufreißen: Tüte kommt in die Mitte, Siegelnaht fliegt weg, Teile purzeln auf den Tisch und fliegen in die Ablage */
export async function ripBag(b, parts, center) {
  // in die Mitte holen
  const p0 = b.position.clone(), tgt = new THREE.Vector3(center.x, 0.2, center.z + 1);
  anim(0.5, (t) => { const e = inout(t); b.position.lerpVectors(p0, tgt, e); b.position.y = 0.2 + Math.sin(t * Math.PI) * 3; b.rotation.y = (1 - e) * b.rotation.y; });
  S.orbit.tTarget.set(tgt.x, 1, tgt.z); S.orbit.tDist = 30; S.orbit.tPhi = 0.85;
  await wait(520);
  b.rotation.y = 0;
  return {
    async rip() {
      const { body, seal, num, inside } = b.userData;
      SFX.rip(); haptic(30);
      // Wackeln
      anim(0.18, (t) => { b.rotation.z = Math.sin(t * Math.PI * 4) * 0.12; });
      await wait(180);
      // Siegelnaht reißt ab
      const sp = seal.position.clone();
      anim(0.7, (t) => { seal.position.set(sp.x + t * 2.5, sp.y + Math.sin(t * Math.PI) * 2.5 + t * 1.5, sp.z - t * 2); seal.rotation.z = t * 4; seal.rotation.x = t * 2; seal.material.opacity = 0.8 * (1 - t); });
      SFX.pour();
      // Teile purzeln heraus
      const pts = parts.slice(0, 48), flying = [];
      const origin = b.position.clone().add(new THREE.Vector3(0, 0.6 * BAG_S, -1.3 * BAG_S));
      pts.forEach((p, i) => {
        const m = partMesh({ ...p, x: 0, z: 0, y: 0, r: i % 4 });
        const s = Math.min(0.5, 1.6 / Math.max(p.w, p.d, 1)); m.scale.setScalar(s);
        m.position.copy(origin); S.root.add(m);
        const a = Math.random() * Math.PI * 2, sp2 = 1.5 + Math.random() * 2.5;
        flying.push({ m, v: new THREE.Vector3(Math.cos(a) * sp2 * 0.8, 5 + Math.random() * 5, -Math.abs(Math.sin(a)) * sp2 - 1.5), w: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8), s, delay: i * 0.012 });
      });
      inside.visible = false; num.visible = false;
      anim(0.6, (t) => { body.scale.set(1 + t * 0.1, 1 - t * 0.85, 1 - t * 0.2); bagM.opacity = 0.42 * (1 - t); });
      let bounced = 0;
      await new Promise((res) => anim(1.25, (t, dt) => {
        for (const f of flying) {
          if (t * 1.25 < f.delay) continue;
          f.v.y -= 22 * dt; f.m.position.addScaledVector(f.v, dt);
          f.m.rotation.x += f.w.x * dt; f.m.rotation.y += f.w.y * dt; f.m.rotation.z += f.w.z * dt;
          if (f.m.position.y < 0.05 && f.v.y < 0) { f.m.position.y = 0.05; f.v.y *= -0.35; f.v.x *= 0.6; f.v.z *= 0.6; f.w.multiplyScalar(0.5); if (bounced++ % 4 === 0) SFX.tick(); }
        }
      }, res));
      // in die Ablage fliegen (zum unteren Bildschirmrand)
      const dest = new THREE.Vector3(); const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(0, -0.85), S.camera); dest.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 8);
      flying.forEach((f, i) => { const q0 = f.m.position.clone(); anim(0.45, (t) => { const e = inout(t); f.m.position.lerpVectors(q0, dest, e); f.m.position.y += Math.sin(t * Math.PI) * 2; f.m.scale.setScalar(f.s * (1 - e * 0.85)); }, () => S.root.remove(f.m), i * 0.015); });
      await wait(450 + flying.length * 15);
      SFX.bag();
      S.root.remove(b);
      bagM.opacity = 0.42; sealM.opacity = 0.8;
    },
  };
}
