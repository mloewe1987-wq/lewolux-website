// Klickwerk – 3D-Bühne: Renderer, Licht, Holztisch, Kamera mit Drehen/Zoomen
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { PH } from './bricks.js';

export const S = {};
const lerp = (a, b, t) => a + (b - a) * t;

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  const planks = 6, pw = 1024 / planks;
  for (let p = 0; p < planks; p++) {
    const hue = 26 + (p * 7) % 6, l = 40 + ((p * 13) % 9);
    g.fillStyle = `hsl(${hue},45%,${l}%)`; g.fillRect(p * pw, 0, pw, 1024);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `hsla(${hue - 4},50%,${l - 10 - Math.random() * 8}%,${0.12 + Math.random() * 0.2})`;
      g.lineWidth = 1 + Math.random() * 2.5;
      const x = p * pw + Math.random() * pw; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= 1024; y += 64) g.lineTo(x + Math.sin(y / 140 + i) * 6 + (Math.random() - 0.5) * 3, y);
      g.stroke();
    }
    // Ast
    if (p % 2) { const ky = 200 + p * 130 % 700; g.fillStyle = `hsla(${hue - 6},50%,${l - 18}%,0.55)`; g.beginPath(); g.ellipse(p * pw + pw / 2, ky, 10, 26, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(40,20,8,.55)'; g.fillRect(p * pw, 0, 3, 1024);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function matTexture() {
  // Schneidematte unter dem Modell (Bau-Unterlage) mit Raster
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#2f6b55'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1;
  for (let i = 0; i <= 512; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function initScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 2 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 600);

  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6b4a2e, 0.55));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xbfd8ff, 0.45); fill.position.set(-30, 20, -20); scene.add(fill);

  // Tisch
  const wood = woodTexture(); wood.repeat.set(1.5, 1.5);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 3, 96), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55, metalness: 0 }));
  table.position.y = -1.5 - 0.01; table.receiveShadow = true; scene.add(table);
  const matM = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 1), new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  matM.receiveShadow = true; matM.position.y = -0.04; scene.add(matM);
  // Drehteller (für Präsentation)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.04, 0.5, 64), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.35 }));
  plinth.receiveShadow = true; plinth.castShadow = true; plinth.visible = false; scene.add(plinth);

  const root = new THREE.Group(); scene.add(root);
  // Overlay-Szene (z. B. Schalen-Ablage am Bildrand): wird nach dem Modell mit frischem Tiefenpuffer gezeichnet,
  // eigenes Licht relativ zur Kamera, kein Schnitt, keine Schatten
  const hud = new THREE.Scene(); hud.environment = scene.environment;
  hud.add(new THREE.HemisphereLight(0xfff4e0, 0x6b4a2e, 0.7));
  const hudSun = new THREE.DirectionalLight(0xfff0d8, 2.1); hud.add(hudSun); hud.add(hudSun.target);

  Object.assign(S, { renderer, scene, camera, sun, root, table, matM, plinth, hud, hudSun, lateTickers: new Set(),
    cut: { on: false, y: 1e4, tY: 1e4, plane: new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4) },
    orbit: { theta: 0.75, phi: 1.02, dist: 40, tTheta: 0.75, tPhi: 1.02, tDist: 40, target: new THREE.Vector3(), tTarget: new THREE.Vector3(), auto: 0, minD: 6, maxD: 160 },
    tickers: new Set(), w: 1, h: 1, frameSize: 20, vs: { cur: 0, tgt: 0, applied: 0 } });
  resize();
  addEventListener('resize', resize);
  bindOrbit(canvas);
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    // rAF-Zeit kann kurz vor performance.now() liegen → nie negativ (sonst laufen Kamera-Winkel/Abstand weg)
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);
    for (const f of S.tickers) f(dt, now);
    updateCamera(dt);
    for (const f of S.lateTickers) f(dt, now);
    renderer.render(scene, camera);
    if (hud.children.length > 3) renderHud();
  });
  return S;
}
const _hv = new THREE.Vector3();
function renderHud() {
  const r = S.renderer, cam = S.camera, cp = r.clippingPlanes, au = r.autoClear, su = r.shadowMap.autoUpdate;
  // Licht von oben-links-vorn, bezogen auf die Kamera (gleichbleibende Optik beim Drehen)
  S.hudSun.position.copy(_hv.set(-6, 9, 8).applyQuaternion(cam.quaternion).add(cam.position).addScaledVector(cam.getWorldDirection(_hv.clone()), 4));
  S.hudSun.target.position.copy(cam.position).addScaledVector(cam.getWorldDirection(_hv), 12); S.hudSun.target.updateMatrixWorld();
  r.autoClear = false; r.clippingPlanes = []; r.shadowMap.autoUpdate = false;
  r.clearDepth(); r.render(S.hud, cam);
  r.autoClear = au; r.clippingPlanes = cp; r.shadowMap.autoUpdate = su;
}
export function resize() {
  const w = innerWidth, h = innerHeight; S.w = w; S.h = h;
  S.renderer.setSize(w, h, false);
  S.camera.aspect = w / h; S.vs.applied = null; applyShift();
}
/** Bildmitte nach unten verschieben (px), z. B. wenn oben eine Teile-Leiste liegt. Weich, ohne Sprung. */
export function setViewShift(px, snap) { S.vs.tgt = Math.round(px || 0); if (snap) { S.vs.cur = S.vs.tgt; applyShift(); } }
function applyShift() {
  const v = S.vs, y = Math.round(v.cur);
  if (v.applied === y) return;
  v.applied = y;
  if (y) S.camera.setViewOffset(S.w, S.h, 0, -y, S.w, S.h); else S.camera.clearViewOffset();
  S.camera.updateProjectionMatrix();
}

/** Schnitt-Ansicht für den Innenausbau: alles oberhalb von y (Welt) wird ausgeblendet. y = null schaltet aus. */
export function setCut(y) {
  const c = S.cut;
  if (y == null) { c.on = false; return; }
  if (!S.renderer.clippingPlanes.length) S.renderer.clippingPlanes = [c.plane];
  c.on = true; c.tY = y;
}
/** Schnitt-Ansicht ganz entfernen (Bau-Modus verlassen) */
export function clearCut() { const c = S.cut; c.on = false; c.y = c.tY = 1e4; c.plane.constant = 1e4; S.renderer.clippingPlanes = []; }
/** Rahmen auf ein Modell einstellen */
export function frame(bb, o = {}) {
  const size = Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0, bb.y1 * 1.1, 6);
  S.frameSize = size;
  const vf = S.camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * S.camera.aspect);
  // sichtbare Fläche: oben/unten sind Leisten → nur ~60 % der Höhe nutzbar
  const fitD = Math.max(size * 0.62 / Math.tan(hf / 2), size * 0.85 / Math.tan(vf / 2)) * (o.zoom || 1) * (S.fitK || 1);
  S.orbit.tDist = Math.max(8, fitD);
  S.orbit.minD = Math.max(5, size * 0.4); S.orbit.maxD = Math.max(60, fitD * 2.8);
  S.orbit.tTarget.set((bb.x0 + bb.x1) / 2, Math.min(bb.y1 * 0.42, size * 0.4) + (o.lift || 0), (bb.z0 + bb.z1) / 2);
  if (o.snap) { S.orbit.dist = S.orbit.tDist; S.orbit.target.copy(S.orbit.tTarget); }
  // Matte & Schatten passend
  const mw = Math.max(bb.x1 - bb.x0, 8) + 6, md = Math.max(bb.z1 - bb.z0, 8) + 6;
  S.matM.scale.set(mw, 1, md); S.matM.position.set((bb.x0 + bb.x1) / 2, -0.04, (bb.z0 + bb.z1) / 2);
  if (S.onMatSize) S.onMatSize(mw, md); // Spielmatte: Zuschnitt/Rand an die neue Größe anpassen
  const sc = S.sun.shadow.camera, r = size * 0.9 + 6;
  sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = size * 6 + 80; sc.updateProjectionMatrix();
  S.sun.position.set(S.orbit.tTarget.x + size * 0.9 + 10, size * 2 + 20, S.orbit.tTarget.z + size * 0.6 + 8);
  S.sun.target.position.copy(S.orbit.tTarget);
}
function updateCamera(dt) {
  const o = S.orbit;
  if (o.auto) o.tTheta += o.auto * dt;
  const k = 1 - Math.pow(0.0008, dt);
  o.theta = lerp(o.theta, o.tTheta, k); o.phi = lerp(o.phi, o.tPhi, k); o.dist = lerp(o.dist, o.tDist, k);
  o.target.lerp(o.tTarget, k);
  const v = S.vs; if (v.cur !== v.tgt) { v.cur = Math.abs(v.tgt - v.cur) < 0.6 ? v.tgt : lerp(v.cur, v.tgt, k); applyShift(); }
  // Schnitt-Ansicht (Innenausbau): Ebene gleitet weich mit, Kamera bleibt immer oberhalb des Schnitts – dort ist nichts sichtbar, also kein Clipping in Wänden
  const c = S.cut;
  if (c.on || c.y < 9e3) {
    const goal = c.on ? c.tY : 1e4;
    c.y = c.on ? (c.y > 9e3 ? goal + 6 : lerp(c.y, goal, k)) : (c.y > 400 ? 1e4 : c.y + (40 * dt + (c.y - (o.target.y)) * k));
    c.plane.constant = c.y;
    if (c.on) {
      const need = c.y + 1.4 - o.target.y;
      if (need > 0) { const maxPhi = Math.acos(Math.min(0.97, need / Math.max(1, o.dist))); if (o.tPhi > maxPhi) o.tPhi = maxPhi; if (o.phi > maxPhi) o.phi = maxPhi; }
    }
  }
  const sp = Math.sin(o.phi);
  S.camera.position.set(o.target.x + o.dist * sp * Math.sin(o.theta), o.target.y + o.dist * Math.cos(o.phi), o.target.z + o.dist * sp * Math.cos(o.theta));
  S.camera.lookAt(o.target);
}
export function nudgeOrbit(dTheta, dPhi, dZoom) {
  const o = S.orbit;
  o.tTheta += dTheta; o.tPhi = Math.max(0.28, Math.min(1.45, o.tPhi + dPhi));
  if (dZoom) o.tDist = Math.max(o.minD, Math.min(o.maxD, o.tDist * dZoom));
}

/* Zeiger: Drehen (1 Finger), Zoomen (2 Finger / Rad). Teile-Ziehen hat Vorrang (S.dragLock) */
function bindOrbit(el) {
  const pts = new Map(); let pinch0 = 0, dist0 = 0;
  el.addEventListener('pointerdown', (e) => {
    if (S.dragLock) return;
    el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = S.orbit.tDist; }
    S.orbit.auto = 0; S.onUserOrbit && S.onUserOrbit();
  });
  el.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || S.dragLock) return;
    const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) nudgeOrbit(-dx * 0.008, -dy * 0.006, 0);
    else if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) S.orbit.tDist = Math.max(S.orbit.minD, Math.min(S.orbit.maxD, dist0 * pinch0 / d)); }
  });
  const up = (e) => { pts.delete(e.pointerId); pinch0 = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); nudgeOrbit(0, 0, Math.exp(e.deltaY * 0.0012)); }, { passive: false });
}

/** 3D-Punkt → Bildschirm */
const _v = new THREE.Vector3();
export function toScreen(x, y, z) {
  _v.set(x, y, z).project(S.camera);
  return { x: (_v.x + 1) / 2 * S.w, y: (1 - _v.y) / 2 * S.h, z: _v.z };
}
/** Bildschirm → Punkt auf waagerechter Ebene in Höhe y */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
export function screenToPlane(sx, sy, y) {
  ndc.set(sx / S.w * 2 - 1, -(sy / S.h) * 2 + 1);
  ray.setFromCamera(ndc, S.camera);
  plane.constant = -y;
  const out = new THREE.Vector3();
  return ray.ray.intersectPlane(plane, out) ? out : null;
}
export function raycast(sx, sy, objs) {
  ndc.set(sx / S.w * 2 - 1, -(sy / S.h) * 2 + 1);
  ray.setFromCamera(ndc, S.camera);
  return ray.intersectObjects(objs, true)[0] || null;
}
export { THREE, PH };
