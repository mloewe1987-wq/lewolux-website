// Klickwerk – kleine Bilder: Teile-Symbole für die Ablage, Vorschaubilder ganzer Modelle
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { partMesh, bakeModel, trayKey, PH } from './bricks.js';

let R = null, scene, cam;
function init() {
  if (R) return;
  const c = document.createElement('canvas');
  R = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.LinearToneMapping; R.toneMappingExposure = 0.95;
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(R), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x886644, 0.8));
  const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(5, 10, 7); scene.add(d);
  cam = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
}
function shoot(obj, size, dirx = 1, diry = 0.9, dirz = 1.25, pad = 1.18) {
  R.setSize(size, size, false);
  scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const r = Math.max(s.x, s.y, s.z) * 0.5 * pad + 0.2;
  const dist = r / Math.sin((cam.fov * Math.PI / 180) / 2);
  const dir = new THREE.Vector3(dirx, diry, dirz).normalize();
  cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c); cam.near = dist / 20; cam.far = dist * 4; cam.updateProjectionMatrix();
  R.render(scene, cam);
  scene.remove(obj);
  return R.domElement.toDataURL('image/png');
}
const ICONS = new Map();
export function partIcon(p) {
  const k = trayKey(p);
  if (ICONS.has(k)) return ICONS.get(k);
  init();
  const q = { ...p, x: 0, y: 0, z: 0, r: p.w < p.d ? 1 : 0 };
  if (p.t === 'slope' || p.t === 'cheese' || p.t === 'wheel' || p.t === 'axle' || p.t === 'rim' || p.t === 'tire' || p.t === 'door' || p.t === 'fence' || p.t === 'arch') q.r = 0;
  const g = partMesh(q, { solid: true });
  const url = shoot(g, 112, 1, 1.05, 1.3, 1.08);
  ICONS.set(k, url);
  return url;
}
const THUMBS = new Map();
/** Vorschaubild eines ganzen Modells (für Karten). dark = Silhouette */
export function modelThumb(id, parts, size = 256, dark = false) {
  const k = id + ':' + size + (dark ? ':d' : '');
  if (THUMBS.has(k)) return THUMBS.get(k);
  init();
  const g = bakeModel(parts);
  if (dark) g.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshBasicMaterial({ color: 0x2c2f3a, transparent: true, opacity: 0.85 }); });
  const url = shoot(g, size, 1, 0.8, 1.3, 1.22);
  g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
  THUMBS.set(k, url);
  return url;
}
export { PH };
