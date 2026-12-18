// Klickwerk – 3D-Karton und Tüten: Klebeband aufschlitzen, Deckel auf, Tüten springen heraus;
// Folientüte am Rand aufreißen (Riss folgt dem Finger), Steine purzeln heraus und hüpfen sortiert in Schälchen
import * as THREE from '../vendor/three.module.min.js';
import { S, frame, toScreen } from './scene.js';
import { trayKey } from './bricks.js';
import { smallPart } from './bowls.js';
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
const cardboard = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.9 });
const cardIn = new THREE.MeshStandardMaterial({ color: 0xb5864f, roughness: 0.95, side: THREE.BackSide });
const cardFloor = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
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
  // fester, undurchsichtiger Kartonboden innen (vorher schien die Matte durch)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.14, D - 0.14), cardFloor); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.16; floor.receiveShadow = true; floor.renderOrder = 1; g.add(floor);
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
  const nb = o.bags.length, cols = Math.max(1, Math.min(nb, Math.ceil(Math.sqrt(nb * W / D * 0.6)))), rows = Math.ceil(nb / cols), cw = (W - 1) / cols, cd = (D - 1) / rows, bs = Math.min(1, cw / 2.8, cd / 1.25);
  const bags = o.bags.map((n, i) => { const b = makeBag(n, o.bagParts[i], { name: o.name, color: o.color }); b.scale.setScalar(bs); b.position.set(-W / 2 + 0.5 + cw * ((i % cols) + 0.5), 0.5 * bs + 0.12, -D / 2 + 0.5 + cd * (Math.floor(i / cols) + 0.5)); b.rotation.y = (i % 2 ? 0.2 : -0.15); g.add(b); return b; });
  S.root.add(g);
  // reinfallen
  g.position.y = 9; g.rotation.y = -0.5;
  anim(0.7, (t) => { g.position.y = 9 * (1 - ease(t)) + Math.sin(t * Math.PI) * 0.0; g.rotation.y = -0.5 * (1 - ease(t)); }, () => { SFX.box(); haptic(20); anim(0.25, (t) => { g.scale.set(1 + Math.sin(t * Math.PI) * 0.04, 1 - Math.sin(t * Math.PI) * 0.06, 1 + Math.sin(t * Math.PI) * 0.04); }); });
  const xs = o.bagSpots.map((v) => v.x), zs = o.bagSpots.map((v) => v.z);
  // erst nur den Karton zeigen (auch bei Riesen-Sets groß im Bild), beim Ausschütten weiter heraus
  frame({ x0: o.cx - W / 2 - 2, x1: o.cx + W / 2 + 2, z0: o.cz - D / 2 - 2, z1: o.cz + D / 2 + 2, y1: H * 2 }, { zoom: 0.8 });
  const frameAll = () => frame({ x0: Math.min(o.cx - W / 2, ...xs) - 2, x1: o.cx + W / 2 + 1, z0: Math.min(o.cz - D / 2, ...zs) - 2, z1: Math.max(o.cz + D / 2, ...zs) + 2, y1: H * 2 }, { zoom: 0.8 });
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
      // Tüten liegen sichtbar im Karton, dann springen sie heraus
      await wait(800);
      setTimeout(frameAll, 1400);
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
// Maße einer Tüte (vor Skalierung): Breite, Länge, Abreißstreifen, Dicke
const BW = 2.6, BL = 3.2, SH = 0.42, BT = 0.4, BAG_S = 1.9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);

/* Knitter-Normalmap (einmal erzeugt): zufällige Falten → glänzende Lichtkanten auf der Folie */
let crinkleTex = null;
function crinkle() {
  if (crinkleTex) return crinkleTex;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, N, N);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  try { g.filter = 'blur(1.6px)'; } catch (e) { /* */ }
  for (let i = 0; i < 70; i++) {
    const x = rnd() * N, y = rnd() * N, a = rnd() * Math.PI, l = 30 + rnd() * 120, v = rnd() < 0.5 ? 255 : 0;
    g.strokeStyle = `rgba(${v},${v},${v},${0.18 + rnd() * 0.3})`; g.lineWidth = 1 + rnd() * 4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * 20, y + Math.sin(a) * l * 0.5); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const src = g.getImageData(0, 0, N, N).data, out = g.createImageData(N, N), o = out.data;
  const H = (x, y) => src[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y + 1) - H(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1), k = (y * N + x) * 4;
    o[k] = (-dx / l * 0.5 + 0.5) * 255; o[k + 1] = (dy / l * 0.5 + 0.5) * 255; o[k + 2] = (1 / l * 0.5 + 0.5) * 255; o[k + 3] = 255;
  }
  const c2 = document.createElement('canvas'); c2.width = c2.height = N; c2.getContext('2d').putImageData(out, 0, 0);
  crinkleTex = new THREE.CanvasTexture(c2); crinkleTex.wrapS = crinkleTex.wrapT = THREE.RepeatWrapping; crinkleTex.repeat.set(1.6, 2);
  return crinkleTex;
}
/* Quetschnaht (Riffel) auf die Leinwand malen */
function crimp(g, x, y, w, h, a = 0.75) {
  g.fillStyle = `rgba(250,252,255,${a})`; g.fillRect(x, y, w, h);
  for (let i = x; i < x + w; i += 5) { g.fillStyle = 'rgba(170,190,210,.55)'; g.fillRect(i, y, 1.6, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(i + 2, y, 1, h); }
}
/* Aufdruck der Tüte: Logo, Set-Name, große Tüten-Nummer, Sichtfenster, Info-Leiste */
function bagArt(n, info, back) {
  const w = 512, h = 630, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const col = info.color || '#e2563f';
  // Folie (leicht milchig, durchsichtig) mit Glanzstreifen
  const fg = g.createLinearGradient(0, 0, w, h); fg.addColorStop(0, 'rgba(236,244,252,.42)'); fg.addColorStop(0.5, 'rgba(225,236,248,.22)'); fg.addColorStop(1, 'rgba(236,244,252,.4)');
  g.fillStyle = fg; g.fillRect(0, 0, w, h);
  crimp(g, 0, 0, w, 30); crimp(g, 0, h - 34, w, 34);
  if (!back) {
    // Kopfband in Serienfarbe
    const hb = g.createLinearGradient(0, 34, 0, 196); hb.addColorStop(0, shade(col, 0.12)); hb.addColorStop(1, shade(col, -0.18));
    g.fillStyle = hb; roundRect(g, 18, 40, w - 36, 150, 26); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; roundRect(g, 26, 46, w - 52, 50, 22); g.fill();
    // Logo
    g.fillStyle = '#fff'; roundRect(g, 36, 56, 236, 54, 16); g.fill();
    g.fillStyle = '#f8c81c'; roundRect(g, 48, 70, 32, 22, 5); g.fill(); g.fillStyle = '#d0281e'; roundRect(g, 66, 64, 18, 13, 4); g.fill();
    g.fillStyle = '#2b1d14'; g.font = '400 36px Lilita, Nunito, sans-serif'; g.textBaseline = 'middle'; g.fillText('KLICKWERK', 92, 85);
    // Set-Name
    const nm = info.name || '';
    g.fillStyle = '#fff'; g.font = `400 ${nm.length > 18 ? 28 : 34}px Lilita, Nunito, sans-serif`; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 6;
    g.fillText(nm.length > 24 ? nm.slice(0, 23) + '…' : nm, 38, 152); g.shadowBlur = 0;
    // Nummer
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w - 92, 190, 66, 0, 7); g.fill();
    g.lineWidth = 12; g.strokeStyle = col; g.stroke();
    g.fillStyle = shade(col, -0.25); g.font = '400 92px Lilita, sans-serif'; g.textAlign = 'center'; g.fillText(String(n), w - 92, 198); g.textAlign = 'left';
  } else {
    g.fillStyle = 'rgba(60,70,90,.1)'; g.font = '400 30px Lilita, sans-serif'; g.textBaseline = 'middle';
    for (let i = 0; i < 5; i++) g.fillText('KLICKWERK · KLICKWERK', 40 + (i % 2) * 40, 90 + i * 100);
  }
  // Glanz-Diagonalen über dem Sichtfenster
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16; g.fillStyle = '#fff';
  for (const [x0, ww] of [[40, 46], [120, 16], [300, 70], [400, 14]]) { g.beginPath(); g.moveTo(x0, h); g.lineTo(x0 + ww, h); g.lineTo(x0 + ww + 260, 0); g.lineTo(x0 + 260, 0); g.fill(); }
  g.restore();
  // Info-Leiste unten (nur vorne)
  if (back) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  g.fillStyle = 'rgba(255,252,246,.86)'; roundRect(g, 24, h - 96, w - 48, 52, 18); g.fill();
  g.fillStyle = '#3a2618'; g.font = '800 26px Nunito, sans-serif'; g.textBaseline = 'middle';
  g.fillText(`Tüte ${n}${info.count ? ' · ' + info.count + ' Teile' : ''}`, 44, h - 70);
  g.fillStyle = col; for (let i = 0; i < 4; i++) { roundRect(g, w - 170 + i * 34, h - 82, 26, 24, 5); g.fill(); }
  g.fillStyle = '#3a2618'; g.font = '900 24px Nunito, sans-serif'; g.fillText('6+', w - 210, h - 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* Abreißstreifen: Riffelnaht, Einriss-Kerben, gestrichelte Perforation */
function stripArt() {
  const w = 512, h = 70, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  crimp(g, 0, 0, w, h - 8, 0.8);
  g.fillStyle = 'rgba(236,244,252,.55)'; g.fillRect(0, h - 8, w, 8);
  // Perforation
  g.fillStyle = 'rgba(70,90,120,.75)'; for (let x = 6; x < w; x += 14) g.fillRect(x, h - 6, 8, 3);
  // Kerben links/rechts
  g.globalCompositeOperation = 'destination-out';
  for (const x of [0, w]) { g.beginPath(); g.moveTo(x, h - 22); g.lineTo(x + (x ? -14 : 14), h - 6); g.lineTo(x, h + 4); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  // kleiner Pfeil als Hinweis
  g.fillStyle = 'rgba(226,86,63,.9)'; g.beginPath(); g.moveTo(26, 20); g.lineTo(58, 32); g.lineTo(26, 44); g.fill(); g.fillRect(8, 28, 22, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* Kissenförmige Folienfläche: front = +1 (oben) / -1 (unten); open = Öffnung oben (0..1) */
const NX = 26, NZ = 30;
function bagSurface(sign) {
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3), uv = new Float32Array((NX + 1) * (NZ + 1) * 2), idx = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i; uv[k * 2] = sign > 0 ? i / NX : 1 - i / NX; uv[k * 2 + 1] = 1 - j / NZ; }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + NX + 1, c = a + 1, d = b + 1;
    if (sign > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  shapeSurface(geo, sign, 0);
  return geo;
}
function shapeSurface(geo, sign, open) {
  const p = geo.attributes.position;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const xn = i / NX * 2 - 1, zn = j / NZ * 2 - 1, k = j * (NX + 1) + i;
    let hgt = BT * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(xn), 4)), 0.8) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(zn), 6)), 0.6);
    hgt += 0.025 * Math.sin(xn * 9 + zn * 4) * (1 - Math.abs(zn)) * (1 - xn * xn); // leichte Wellen
    if (open > 0) { const wz = clamp((-zn - 0.35) / 0.65, 0, 1); hgt += open * BT * 0.85 * smooth(wz) * (1 - xn * xn); }
    p.setXYZ(k, xn * BW / 2 * (1 - 0.04 * hgt / BT), sign * Math.max(0.006, hgt), zn * BL / 2);
  }
  p.needsUpdate = true; geo.computeVertexNormals();
}
function stripGeo() {
  const nx = 28, nz = 3, pos = [], uv = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { pos.push(-BW / 2 + i / nx * BW, 0, -BL / 2 - SH + j / nz * SH); uv.push(i / nx, 1 - j / nz); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  geo.userData.base = Float32Array.from(pos);
  return geo;
}
function foilMat(map, opacity = 1) {
  return new THREE.MeshPhysicalMaterial({ map, transparent: true, opacity, roughness: 0.3, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.25, normalMap: crinkle(), normalScale: new THREE.Vector2(0.3, 0.3), side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.75 });
}
/** Eine glänzende Folientüte mit Aufdruck und sichtbaren Teilen darin. info: {name, color} */
export function makeBag(n, parts, info = {}) {
  const b = new THREE.Group(), core = new THREE.Group(); core.position.y = BT; b.add(core);
  const inf = { ...info, count: parts.length };
  const frontM = foilMat(bagArt(n, inf, false)), backM = foilMat(bagArt(n, inf, true)), stripM = foilMat(stripArt());
  const fg = bagSurface(1), bg = bagSurface(-1);
  const front = new THREE.Mesh(fg, frontM); front.renderOrder = 6; core.add(front);
  const backS = new THREE.Mesh(bg, backM); backS.renderOrder = 5; core.add(backS);
  const strip = new THREE.Mesh(stripGeo(), stripM); strip.renderOrder = 6; core.add(strip);
  // echte Teile in der Tüte (verkleinert, durchs Sichtfenster sichtbar)
  const inside = new THREE.Group(); core.add(inside);
  const kinds = []; const seen = new Set();
  for (const p of parts) { const k = trayKey(p); if (seen.has(k)) continue; seen.add(k); kinds.push(p); if (kinds.length >= 10) break; }
  const show = Math.min(parts.length, 14);
  let sd = n * 97 + parts.length; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < show; i++) {
    const p = kinds[i % kinds.length], m = smallPart(p, Math.min(0.19, 0.62 / Math.max(p.w, p.d, 1)));
    m.position.set((rnd() - 0.5) * BW * 0.5, (rnd() - 0.5) * 0.08 - 0.08, BL * (-0.04 + rnd() * 0.3));
    m.rotation.set(rnd() * 0.3 - 0.15, rnd() * 6.3, rnd() * 0.3 - 0.15); inside.add(m);
  }
  b.userData = { core, front, backS, strip, inside, n, mats: [frontM, backM, stripM] };
  b.scale.setScalar(BAG_S);
  b.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  front.castShadow = backS.castShadow = strip.castShadow = true;
  return b;
}
function disposeBag(b) {
  if (!b) return; b.parent && b.parent.remove(b);
  const u = b.userData; if (!u.mats) return;
  u.mats.forEach((m) => { m.map && m.map.dispose(); m.dispose(); });
  [u.front, u.backS, u.strip].forEach((m) => m.geometry.dispose());
  u.mats = null;
}
export { disposeBag };
/** Tüten ohne Animation auf den Tisch legen (Weiterbauen) */
export function placeBags(list, spots) { list.forEach((b, i) => { b.position.copy(spots[i]); b.rotation.set(0, spots[i].ry, 0); S.root.add(b); }); }

/* Abreißstreifen schälen: p = Rissfortschritt 0..1 (von links nach rechts) */
function peel(strip, p) {
  const geo = strip.geometry, base = geo.userData.base, pos = geo.attributes.position, zp = -BL / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], z = base[i * 3 + 2], u = (x + BW / 2) / BW, dz = z - zp;
    const s = clamp(p - u, 0, 1), k = smooth(clamp(s / 0.22, 0, 1));
    const a = -k * (0.8 + 1.3 * s) * (0.55 + 0.45 * (-dz / SH)), lift = k * (0.12 + 0.3 * s);
    pos.setXYZ(i, x + k * 0.05, -dz * Math.sin(a), zp + dz * Math.cos(a) - lift);
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
}

/**
 * Tüte aufreißen. Tüte stellt sich vor der Kamera auf; Riss folgt Finger/Maus (oder Taste/Ⓐ halten),
 * danach kippt sie, Steine purzeln heraus und hüpfen sortiert in die Schälchen (opts.bowls).
 * center: Stelle auf dem Tisch, wo die Steine landen. Rückgabe: Steuerobjekt (siehe unten).
 */
export function ripBag(b, parts, center, opts = {}) {
  const bowls = opts.bowls;
  const u = b.userData, { core, strip, inside } = u;
  const standY = (BL * BAG_S) / 2 + 0.9;
  const P = new THREE.Vector3(center.x, 0, center.z);
  // Bühne: Tüte richtet sich vor der Kamera auf
  const pivot = new THREE.Group(); pivot.position.set(P.x, standY, P.z); S.root.add(pivot);
  const wp = new THREE.Vector3(); b.getWorldPosition(wp);
  const r0y = b.rotation.y; pivot.attach(b);
  const p0 = b.position.clone();
  const tr = new THREE.Vector3(0, -BT * BAG_S * 0.5, 0);
  const o = S.orbit, twoPi = Math.PI * 2;
  const vf = S.camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * S.camera.aspect);
  const hS = (BL + SH) * BAG_S, wS = BW * BAG_S;
  o.tTheta = Math.round(o.theta / twoPi) * twoPi; o.tPhi = 1.18; o.auto = 0;
  o.tDist = Math.max(hS / 0.5 / (2 * Math.tan(vf / 2)), wS / 0.66 / (2 * Math.tan(hf / 2)));
  o.tTarget.set(P.x, standY - 0.35, P.z);
  // Schatten und Matte so lassen; Sonne auf die Bühne richten, damit die Tüte Schatten wirft
  let standing = true;
  const ready = new Promise((res) => anim(0.5, (t) => {
    if (!standing) return;
    const e = inout(t); b.position.lerpVectors(p0, tr, e); b.position.y += Math.sin(t * Math.PI) * 1.5;
    b.rotation.set((Math.PI / 2 - 0.16) * e, r0y * (1 - e), Math.sin(t * Math.PI) * 0.15);
  }, () => { standing = false; res(); }));
  SFX.bag();
  // Fetzen-Pool
  const fetzM = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, emissive: 0x8796a8, transparent: true, opacity: 0.85, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const fetzG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.09, 0, 0), new THREE.Vector3(0.1, 0.02, 0), new THREE.Vector3(0, 0.13, 0)]); fetzG.computeVertexNormals();
  const fx = [];
  const fetzMats = [];
  const run = new Set(); let dead = false;
  const R = (dur, fn, done, delay = 0) => run.add({ t: -delay, dur, fn, done });
  const sleep = (ms) => new Promise((r) => run.add({ t: 0, dur: ms / 1000, fn() {}, done: r })); // Spielzeit, nicht Echtzeit
  let pDraw = -1, sndAcc = 0, lastHap = 0;
  const _v = new THREE.Vector3();
  const ctl = {
    p: 0, tgt: 0, phase: 'tear', holding: false, d0: null,
    done: null, onTorn: null, ready,
    /** Bildschirm-Rechteck des Abreißstreifens (für Finger-Zuordnung) */
    stripRect() {
      const a = toScreen(...core.localToWorld(_v.set(-BW / 2, 0, -BL / 2 - SH / 2)).toArray()), c = toScreen(...core.localToWorld(_v.set(BW / 2, 0, -BL / 2 - SH / 2)).toArray());
      return { l: Math.min(a.x, c.x), r: Math.max(a.x, c.x), y: (a.y + c.y) / 2 };
    },
    down(x, y) {
      if (ctl.phase === 'pour') { ctl.skip(); return; }
      if (ctl.phase !== 'tear') return;
      ctl.d0 = { x, y, t: performance.now(), p0: ctl.tgt, moved: 0 };
    },
    move(x, y) {
      const d = ctl.d0; if (!d || ctl.phase !== 'tear') return;
      const dx = x - d.x, dy = y - d.y; d.moved = Math.max(d.moved, Math.hypot(dx, dy)); if (d.moved < 8) return;
      const r = ctl.stripRect(), w = Math.max(60, r.r - r.l);
      const rel = d.p0 + Math.max(Math.abs(dx), Math.abs(dy) * 0.7) / (w * 0.9);
      const fing = (x - r.l) / w;
      ctl.tgt = clamp(Math.max(ctl.tgt, rel, Math.min(fing, rel + 0.3)), 0, 1);
    },
    up() {
      const d = ctl.d0; ctl.d0 = null; if (!d || ctl.phase !== 'tear') return;
      if ((d.moved < 10 && performance.now() - d.t < 400) || ctl.tgt > 0.4) ctl.auto();
    },
    holdOn() { if (ctl.phase === 'pour') return ctl.skip(); if (ctl.phase !== 'tear' || ctl.holding) return; ctl.holding = performance.now(); },
    holdOff() { if (!ctl.holding) return; const short = performance.now() - ctl.holding < 260; ctl.holding = false; if (short || ctl.tgt > 0.5) ctl.auto(); },
    /** Controller: a = Ⓐ gedrückt, ea/eb = gerade gedrückt */
    pad(a, ea, eb) {
      if (ctl.phase === 'pour') { if (ea || eb) ctl.skip(); return; }
      if (ctl.phase !== 'tear') return;
      if (eb) return ctl.auto();
      if (a && !ctl.holding) ctl.holdOn(); else if (!a && ctl.holding) ctl.holdOff();
    },
    auto() { if (ctl.phase === 'tear') { ctl.tgt = 1; ctl.autoOn = true; } },
    skip: () => {},
    abort() { dead = true; finishAll(true); },
  };
  let resolveDone; ctl.done = new Promise((r) => { resolveDone = r; });
  let lastT = performance.now();
  const tick = () => {
    if (dead) return;
    // eigene Uhr: Ablauf bleibt auch bei wenig Bildern pro Sekunde im Takt
    const nowT = performance.now(), dt = Math.min(0.1, Math.max(0.001, (nowT - lastT) / 1000)) * (window.__kwTS || 1); lastT = nowT;
    // Riss fortschreiben
    if (ctl.phase === 'tear') {
      if (ctl.holding) ctl.tgt = Math.min(1, ctl.tgt + dt * 1.45);
      const sp = ctl.autoOn ? 3.2 : 4.5, before = ctl.p;
      ctl.p = Math.min(ctl.tgt, ctl.p + Math.min(sp * dt, Math.max(0.004, (ctl.tgt - ctl.p) * Math.min(1, dt * 16))));
      const dp = ctl.p - before;
      if (dp > 0) {
        sndAcc += dp;
        if (sndAcc > 0.045) { sndAcc = 0; SFX.tear(clamp(dp / dt / 3, 0.2, 1)); const now = performance.now(); if (now - lastHap > 70) { haptic(6); lastHap = now; } }
        if (Math.random() < dp * 18) spawnFetzen(1 + (Math.random() < 0.4));
        // Tüte zuckt leicht mit
        b.rotation.z = Math.sin(performance.now() / 30) * 0.012 * clamp(dp / dt, 0, 2);
      }
      if (Math.abs(ctl.p - pDraw) > 0.002) { peel(strip, ctl.p); pDraw = ctl.p; }
      if (ctl.p >= 0.999) torn();
    }
    for (const a of [...run]) { a.t += dt; if (a.t < 0) continue; const k = Math.min(1, a.t / a.dur); a.fn(k, dt); if (k >= 1) { run.delete(a); a.done && a.done(); } }
    // Fetzen
    for (const f of fx) { if (!f.on) continue; f.life -= dt; f.v.y -= 9 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.w * dt; f.m.rotation.y += f.w * 0.7 * dt; f.m.material.opacity = clamp(f.life / 0.5, 0, 0.85); if (f.life <= 0 || f.m.position.y < 0.02) { f.on = false; f.m.visible = false; } }
  };
  S.tickers.add(tick);
  function spawnFetzen(n) {
    for (let k = 0; k < n; k++) {
      let f = fx.find((q) => !q.on);
      if (!f) { if (fx.length >= 26) return; const fm = fetzM.clone(); fetzMats.push(fm); const m = new THREE.Mesh(fetzG, fm); S.root.add(m); f = { m }; fx.push(f); }
      const x = -BW / 2 + ctl.p * BW; core.localToWorld(f.m.position.set(x, 0.02, -BL / 2));
      f.v = new THREE.Vector3((Math.random() - 0.3) * 2.4, 1.5 + Math.random() * 2.5, 0.8 + Math.random() * 1.6); f.w = (Math.random() - 0.5) * 18; f.life = 0.7 + Math.random() * 0.5; f.on = true; f.m.visible = true;
      f.m.scale.setScalar(0.7 + Math.random() * 0.9); f.m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    }
  }
  // ---------- Ausschütten + Einsortieren ----------
  const flying = [];
  const pts = parts.slice();
  const MAXF = parts.length > 90 ? 28 : 36;
  // gleichmäßig über die Farben verteilt auswählen, Rest geht direkt in die Schalen
  const pick = []; { const step = pts.length / Math.min(MAXF, pts.length); for (let i = 0; i < Math.min(MAXF, pts.length); i++) pick.push(pts[Math.floor(i * step)]); }
  async function torn() {
    if (ctl.phase !== 'tear') return; ctl.phase = 'pour'; peel(strip, 1);
    if (standing) { standing = false; b.position.copy(tr); b.rotation.set(Math.PI / 2 - 0.16, 0, 0); }
    SFX.ripEnd(); haptic(28); spawnFetzen(6);
    ctl.onTorn && ctl.onTorn();
    // Streifen fliegt weg
    const sp0 = strip.position.clone();
    R(0.7, (t) => { strip.position.set(sp0.x + t * 1.6, sp0.y + Math.sin(t * Math.PI) * 0.8 + t * 0.6, sp0.z - t * 1.4); strip.rotation.set(-t * 2.2, t * 1.2, t * 1.8); strip.material.opacity = 1 - smooth(t); }, () => { strip.visible = false; });
    if (bowls) R(0.01, () => {}, () => bowls.popIn(0.045), 0.15);
    // Kamera: Tüte + Schalen zeigen
    if (bowls) {
      const bx = bowls.box, w = Math.max(bx.x1 - bx.x0 + 2, 9), d = P.z - bx.z0 + 2;
      const fitD = Math.max(w * 0.58 / Math.tan(hf / 2), d * 0.8 / Math.tan(vf / 2), 13);
      o.tTarget.set(P.x, 0.8, (bx.z0 + P.z) / 2 + 1.3); o.tDist = fitD; o.tPhi = 0.62;
    }
    // Tüte öffnet sich, hebt an und kippt (Öffnung nach rechts unten über der Landestelle)
    const roll = -2.45, L = BL / 2 * BAG_S, ox = -L * Math.sin(roll), oy = L * Math.cos(roll);
    const q0 = pivot.position.clone(), q1 = new THREE.Vector3(P.x - ox, 1.9 - oy, P.z + 0.6);
    R(0.28, (t) => shapeSurface(u.front.geometry, 1, t) || shapeSurface(u.backS.geometry, -1, t), null, 0.08);
    R(0.5, (t) => { const e = inout(t); pivot.position.lerpVectors(q0, q1, e); pivot.position.y += Math.sin(t * Math.PI) * 0.6; pivot.rotation.z = roll * e; }, null, 0.12);
    await sleep(420); if (ctl.phase !== 'pour') return;
    SFX.pour();
    inside.visible = false;
    // Steine ausschütten
    const n = pick.length, emitT = 0.5;
    pick.forEach((p, i) => R(0.01, () => {}, () => {
      if (dead) return;
      const m = smallPart(p); m.castShadow = true; S.root.add(m);
      core.localToWorld(m.position.set((Math.random() - 0.5) * BW * 0.5, 0, -BL / 2 + 0.1));
      const dir = new THREE.Vector3(Math.sin(-roll), Math.cos(roll), 0).multiplyScalar(-1);
      const v = new THREE.Vector3(1.6 + Math.random() * 1.6, -0.5 - Math.random() * 1.5, (Math.random() - 0.5) * 3.2 + 0.6);
      v.addScaledVector(dir, 0.3);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      flying.push({ m, p, v, w: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14), rest: false, g: 0.05 + (m.userData.k || 0.4) * 0.35 });
    }, (i / n) * emitT));
    // Schütteln während des Ausschüttens
    R(emitT + 0.1, (t) => { pivot.rotation.z = roll + Math.sin(t * 38) * 0.06 * (1 - t); });
    if (n > 8) R(0.01, () => {}, () => SFX.pour(), 0.25);
    // Physik der fallenden Steine
    let ticks = 0;
    R(3.0, (t, dt) => {
      for (const f of flying) {
        if (f.rest || f.hop) continue;
        f.v.y -= 26 * dt; f.m.position.addScaledVector(f.v, dt);
        f.m.rotation.x += f.w.x * dt; f.m.rotation.y += f.w.y * dt; f.m.rotation.z += f.w.z * dt;
        if (f.m.position.y < f.g && f.v.y < 0) {
          f.m.position.y = f.g; f.v.y *= -0.32; f.v.x *= 0.55; f.v.z *= 0.55; f.w.multiplyScalar(0.45);
          if (ticks++ % 3 === 0) SFX.tick();
          if (Math.abs(f.v.y) < 0.9) { f.v.set(0, 0, 0); f.rest = true; f.m.rotation.x = Math.round(f.m.rotation.x / (Math.PI / 2)) * (Math.PI / 2); f.m.rotation.z = Math.round(f.m.rotation.z / (Math.PI / 2)) * (Math.PI / 2); }
        }
      }
    });
    await sleep(emitT * 1000 + 260); if (ctl.phase !== 'pour') return;
    // Tüte (leer) fliegt weg
    const q2 = pivot.position.clone();
    R(0.4, (t) => { const e = ease(t); pivot.position.set(q2.x - e * 4, q2.y + e * 5, q2.z - e * 3); pivot.scale.setScalar(Math.max(0.001, 1 - e)); }, () => { pivot.visible = false; });
    SFX.bag();
    await sleep(240); if (ctl.phase !== 'pour') return;
    // Steine hüpfen in ihre Schälchen
    if (bowls) {
      const order = flying.slice().sort((a, b2) => bowls.bowlOf(a.p).i - bowls.bowlOf(b2.p).i);
      const spread = Math.min(0.75, 0.03 * order.length + 0.25);
      order.forEach((f, i) => {
        R(0.4, (t) => {
          if (!f.hop) { f.hop = { a: f.m.position.clone(), r: f.m.rotation.clone(), bw: bowls.bowlOf(f.p) }; f.hop.b = bowls.target(f.hop.bw); }
          const e = inout(t); f.m.position.lerpVectors(f.hop.a, f.hop.b, e); f.m.position.y += Math.sin(t * Math.PI) * 2.4;
          f.m.rotation.set(f.hop.r.x * (1 - e), f.hop.r.y + t * 3, f.hop.r.z * (1 - e));
        }, () => { f.m.position.copy(f.hop.b); bowls.drop(f.hop.bw, f.m); f.inBowl = true; }, (i / Math.max(1, order.length)) * spread);
      });
      await sleep((spread + 0.42) * 1000); if (ctl.phase !== 'pour') return;
    }
    finishAll(false);
  }
  /** Endzustand herstellen (auch beim Überspringen) */
  function finishAll(aborted) {
    if (ctl.phase === 'done') return; ctl.phase = 'done';
    run.clear();
    S.tickers.delete(tick);
    for (const f of flying) { if (f.inBowl) continue; f.m.parent && f.m.parent.remove(f.m); }
    fx.forEach((f) => S.root.remove(f.m)); fetzG.dispose(); fetzMats.forEach((m) => m.dispose()); fetzM.dispose();
    S.root.remove(pivot); disposeBag(b);
    if (bowls && !aborted) bowls.finish();
    if (!aborted) { SFX.step(); }
    resolveDone();
  }
  ctl.skip = () => { if (ctl.phase === 'pour') finishAll(false); };
  return ctl;
}
