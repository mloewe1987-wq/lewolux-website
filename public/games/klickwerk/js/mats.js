// Klickwerk – Spielmatten: Belohnung für fertig gebaute Master-Sets. Die Matte liegt als Textur auf der Bau-Unterlage
// (S.matM) – mit genähtem Rand und leichtem Glanz. Bilder werden erst bei Bedarf geladen.
import * as THREE from '../vendor/three.module.min.js';
import { S } from './scene.js';

export const MAT_V = '1'; // Cache-Busting: erhöhen, wenn sich die Bilder ändern
/** Serien mit Matte (Reihenfolge wie im Auswahlbildschirm) */
export const MAT_IDS = ['kueste', 'newyork', 'hof', 'burg', 'autos', 'bahn', 'zimmer', 'garten', 'weltraum', 'welt', 'winter', 'meer', 'dinos', 'anime'];
/** Randfarbe je Matte (Stoffkante) */
const EDGE = { kueste: '#1f6e8c', newyork: '#3a3f47', hof: '#7a4a22', burg: '#4d5560', autos: '#3c4148', bahn: '#4f3a26', zimmer: '#8a5a32', garten: '#2f6b3a',
  weltraum: '#241f4a', welt: '#8a6a3a', winter: '#4f7fa8', meer: '#14607e', dinos: '#4b3a22', anime: '#3a2a5e' };
export const matUrl = (id, small) => `assets/matten/${id}${small ? '-k' : ''}.webp?v=${MAT_V}`;

let defMat = null, cur = null; // cur: { id, img, mat, w, d }
const imgs = new Map();
function loadImg(id) {
  if (imgs.has(id)) return imgs.get(id);
  const pr = new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = matUrl(id); });
  imgs.set(id, pr); pr.catch(() => imgs.delete(id));
  return pr;
}
/** Oberseite zeichnen: Bild mittig zugeschnitten (passend zum Seitenverhältnis der Matte), genähter Rand.
 *  Die Leinwand ist immer 1024² (Mipmaps), sie wird durch die Matten-Skalierung auf w×d gestreckt –
 *  darum wird in Welt-Einheiten gezeichnet. */
function paint(c, im, id, w, d) {
  const g = c.getContext('2d'), N = c.width;
  g.setTransform(N / w, 0, 0, N / d, 0, 0);
  const a = w / d, src = im.width;
  const sw = a >= 1 ? src : src * a, sh = a >= 1 ? src / a : src;
  g.drawImage(im, (src - sw) / 2, (src - sh) / 2, sw, sh, 0, 0, w, d);
  const edge = EDGE[id] || '#333', B = 0.42;
  // Stoffkante
  g.fillStyle = edge; g.fillRect(0, 0, w, B); g.fillRect(0, d - B, w, B); g.fillRect(0, 0, B, d); g.fillRect(w - B, 0, B, d);
  // weicher Schatten nach innen
  const sh2 = 0.5;
  [[0, B, w, sh2, 0, B, 0, B + sh2], [0, d - B - sh2, w, sh2, 0, d - B, 0, d - B - sh2], [B, 0, sh2, d, B, 0, B + sh2, 0], [w - B - sh2, 0, sh2, d, w - B, 0, w - B - sh2, 0]].forEach(([x, y, ww, hh, x0, y0, x1, y1]) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
  });
  // Naht
  g.strokeStyle = 'rgba(255,246,222,.85)'; g.lineWidth = 0.06; g.setLineDash([0.32, 0.2]);
  g.strokeRect(B * 0.5, B * 0.5, w - B, d - B);
  g.setLineDash([]);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function build(id, im, w, d) {
  let c = cur && cur.id === id ? cur.canvas : null;
  if (!c) { c = document.createElement('canvas'); c.width = c.height = 1024; }
  paint(c, im, id, w, d);
  let tex = cur && cur.id === id ? cur.tex : null;
  if (tex) tex.needsUpdate = true;
  else { tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; }
  return { c, tex };
}
function sizeNow() { const s = S.matM.scale; return [Math.max(1, s.x), Math.max(1, s.z)]; }
/** Matte wechseln (null = Standard-Schneidematte). Lädt das Bild nur bei Bedarf. */
export async function applyMat(id) {
  const m = S.matM; if (!m) return;
  if (!defMat) defMat = m.material;
  if (!id || !MAT_IDS.includes(id)) { if (cur) { disposeCur(); } m.material = defMat; S.onMatSize = null; return; }
  if (cur && cur.id === id) return;
  let im; try { im = await loadImg(id); } catch (e) { return; }
  if (cur) disposeCur();
  const [w, d] = sizeNow(), { c, tex } = build(id, im, w, d);
  const side = new THREE.MeshStandardMaterial({ color: EDGE[id] || '#333', roughness: 0.7 });
  // leichter Glanz wie eine beschichtete Spielmatte; Polygon-Versatz wie bei der Standardmatte (kein Z-Fighting mit dem Tisch)
  const top = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.62, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.6,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  side.polygonOffset = true; side.polygonOffsetFactor = -2; side.polygonOffsetUnits = -4;
  m.material = [side, side, top, side, side, side];
  cur = { id, im, canvas: c, tex, top, side, w, d };
  S.onMatSize = (nw, nd) => { if (!cur || (Math.abs(nw - cur.w) < 0.01 && Math.abs(nd - cur.d) < 0.01)) return; cur.w = nw; cur.d = nd; build(cur.id, cur.im, nw, nd); };
}
function disposeCur() { cur.tex.dispose(); cur.top.dispose(); cur.side.dispose(); cur = null; }
export const currentMat = () => (cur ? cur.id : null);
