// Ring Legends Idle – Vektor-Grafiken (Ausrüstung, Währungen, Porträts, Maskottchen)
import { RARITIES, PETS } from './core.js';

const O = '#1a1426';
const sv = (body, vb = '0 0 64 64', cls = '') => `<svg class="${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
let gid = 0;
function grad(c1, c2) { const id = 'g' + (++gid); return { id, def: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>` }; }
export function tint(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
}

/* ---------- Ausrüstung ---------- */
const GEAR = {
  mask: (c, d, l) => `<path d="M32 6c14 0 22 10 22 24 0 16-10 28-22 28S10 46 10 30C10 16 18 6 32 6z" fill="url(#${c})" stroke="${O}" stroke-width="3"/>
    <path d="M17 26c4-5 10-5 13 0-3 5-9 6-13 0zM34 26c3-5 9-5 13 0-4 6-10 5-13 0z" fill="#fff" stroke="${O}" stroke-width="2.5"/>
    <path d="M22 44c6 4 14 4 20 0" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M32 8v12M20 12l6 8M44 12l-6 8" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`,
  tape: (c, d, l) => `<rect x="14" y="10" width="36" height="44" rx="10" fill="url(#${c})" stroke="${O}" stroke-width="3"/>
    <path d="M14 22h36M14 34h36M14 46h36" stroke="${d}" stroke-width="3"/><path d="M18 16h10" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`,
  elbow: (c, d, l) => `<path d="M12 20c0-8 8-12 20-12s20 4 20 12v24c0 8-8 12-20 12S12 52 12 44z" fill="url(#${c})" stroke="${O}" stroke-width="3"/>
    <ellipse cx="32" cy="32" rx="11" ry="9" fill="${d}" stroke="${O}" stroke-width="2.5"/><path d="M20 14c4-2 8-2 12-2" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`,
  knee: (c, d, l) => `<path d="M14 10h36l-2 44H16z" fill="url(#${c})" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M22 26c3-6 17-6 20 0v10c-3 6-17 6-20 0z" fill="${d}" stroke="${O}" stroke-width="2.5"/><path d="M18 16h12" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`,
  tights: (c, d, l) => `<path d="M12 10h40l-4 44H36l-4-24-4 24H16z" fill="url(#${c})" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="12" y="10" width="40" height="8" fill="${d}" stroke="${O}" stroke-width="3"/><path d="M20 26l6 6M44 26l-6 6" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`,
  boots: (c, d, l) => `<path d="M18 6h18v30l18 8v12H14V40z" fill="url(#${c})" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 50h40" stroke="${d}" stroke-width="5"/><path d="M22 14h10M22 22h10M22 30h10" stroke="${l}" stroke-width="2.5" stroke-linecap="round"/>`,
  belt: (c, d, l) => `<rect x="4" y="24" width="56" height="16" rx="6" fill="#3b2412" stroke="${O}" stroke-width="3"/>
    <ellipse cx="32" cy="32" rx="18" ry="15" fill="url(#${c})" stroke="${O}" stroke-width="3"/>
    <circle cx="32" cy="32" r="7" fill="${d}" stroke="${O}" stroke-width="2"/><path d="M22 24c4-4 8-5 12-5" stroke="${l}" stroke-width="3" stroke-linecap="round" fill="none"/>
    <circle cx="9" cy="32" r="3" fill="url(#${c})" stroke="${O}" stroke-width="1.5"/><circle cx="55" cy="32" r="3" fill="url(#${c})" stroke="${O}" stroke-width="1.5"/>`,
  robe: (c, d, l) => `<path d="M20 6l12 8 12-8 10 10-4 40H14L10 16z" fill="url(#${c})" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M32 14v42" stroke="${d}" stroke-width="3"/><path d="M20 6l12 14 12-14" fill="none" stroke="${l}" stroke-width="3" stroke-linejoin="round"/>`,
};
/** Gear-Icon in Seltenheitsfarbe */
const AV = '?v=2';
export const img = (n, cls = 'ico') => `<img class="${cls}" src="img/${n}.webp${AV}" alt="" draggable="false">`;
const GSLOTS = ['mask', 'tape', 'elbow', 'knee', 'tights', 'boots', 'belt', 'robe'];
const GIMG = {}, GT = {};
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function tintGear(slot, r) {
  const im = GIMG[slot]; if (!im || !im.naturalWidth) return null;
  const S = 160, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  c.drawImage(im, 0, 0, S, S);
  // Farbe der Seltenheit aufmultiplizieren, Glanz bleibt erhalten
  const [R, G, B] = hexRgb(RARITIES[r].color);
  const lift = (v) => Math.round(v + (255 - v) * 0.18);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${lift(R)},${lift(G)},${lift(B)})`; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = 'destination-in'; c.drawImage(im, 0, 0, S, S);
  c.globalCompositeOperation = 'source-atop';
  const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  return cv.toDataURL('image/png');
}
/** Lädt die Ausrüstungsbilder und färbt sie für alle 8 Seltenheiten ein. */
export function preloadArt(onDone) {
  let left = GSLOTS.length;
  for (const sl of GSLOTS) {
    const im = new Image(); im.decoding = 'async';
    im.onload = im.onerror = () => { if (--left === 0) { for (const s2 of GSLOTS) for (let r = 0; r < RARITIES.length; r++) { const u = tintGear(s2, r); if (u) GT[s2 + r] = u; } onDone && onDone(); } };
    im.src = `img/g-${sl}.webp${AV}`; GIMG[sl] = im;
  }
}
export function gearIcon(slot, r) {
  const rr = r == null ? 0 : r;
  const u = GT[slot + rr];
  return u ? `<img class="gi" src="${u}" alt="" draggable="false">` : `<img class="gi" src="img/g-${slot}.webp${AV}" alt="" draggable="false">`;
}
/** Leerer Platz (grau, durchscheinend) */
export const gearGhost = (slot) => `<img class="gi ghost" src="img/g-${slot}.webp${AV}" alt="" draggable="false">`;

/* ---------- Währungen & Symbole ---------- */
export const ICON = {
  money: sv(`<rect x="6" y="18" width="48" height="28" rx="5" fill="#2fbf71" stroke="${O}" stroke-width="3" transform="rotate(-8 30 32)"/><rect x="10" y="22" width="48" height="28" rx="5" fill="#4ade80" stroke="${O}" stroke-width="3"/><circle cx="34" cy="36" r="7" fill="#1f9d5a" stroke="${O}" stroke-width="2"/><path d="M34 31v10" stroke="#eafff2" stroke-width="2.5"/>`),
  gem: sv(`<path d="M16 10h32l10 14-26 32L6 24z" fill="#38d4ff" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M6 24h52M22 10l10 46 10-46M16 10l6 14M48 10l-6 14" stroke="#0e7fb0" stroke-width="2" fill="none"/><path d="M20 14l-4 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
  heart: sv(`<path d="M32 56S6 40 6 22C6 12 14 6 22 6c5 0 8 3 10 6 2-3 5-6 10-6 8 0 16 6 16 16 0 18-26 34-26 34z" fill="#ff3d6e" stroke="${O}" stroke-width="3"/><path d="M14 18c1-4 4-6 8-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  can: sv(`<rect x="12" y="12" width="40" height="42" rx="6" fill="#f59e0b" stroke="${O}" stroke-width="3"/><ellipse cx="32" cy="12" rx="20" ry="6" fill="#fcd34d" stroke="${O}" stroke-width="3"/><path d="M22 34c4-6 16-6 20 0-4 6-16 6-20 0z" fill="#fff" stroke="${O}" stroke-width="2"/><circle cx="38" cy="34" r="2" fill="${O}"/>`),
  protein: sv(`<path d="M18 16h28v6l4 6v26H14V28l4-6z" fill="#e8ecf4" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><rect x="16" y="8" width="32" height="8" rx="3" fill="#6d5dfc" stroke="${O}" stroke-width="3"/><rect x="18" y="32" width="28" height="14" rx="3" fill="#6d5dfc" stroke="${O}" stroke-width="2"/><path d="M24 39h16" stroke="#fff" stroke-width="3"/>`),
  key: sv(`<circle cx="20" cy="24" r="12" fill="#ffd23f" stroke="${O}" stroke-width="3"/><circle cx="20" cy="24" r="4" fill="${O}"/><path d="M30 30l22 22M42 42l6-6M48 48l6-6" stroke="${O}" stroke-width="9" stroke-linecap="round"/><path d="M30 30l22 22M42 42l6-6M48 48l6-6" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>`),
  trophy: sv(`<path d="M18 8h28v14c0 10-6 16-14 16S18 32 18 22z" fill="#ffd23f" stroke="${O}" stroke-width="3"/><path d="M18 14H8c0 10 6 14 12 14M46 14h10c0 10-6 14-12 14" fill="none" stroke="${O}" stroke-width="3"/><path d="M28 38h8v8h-8z" fill="#e0a800" stroke="${O}" stroke-width="3"/><rect x="18" y="46" width="28" height="10" rx="3" fill="#7c4a12" stroke="${O}" stroke-width="3"/>`),
  fame: sv(`<path d="M32 4l8 17 18 2-13 12 4 18-17-9-17 9 4-18L6 23l18-2z" fill="#ffb020" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M32 14l4 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
  bolt: sv(`<path d="M36 4L12 36h16l-4 24 26-34H34z" fill="#ffd23f" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`),
  clover: sv(`<g stroke="${O}" stroke-width="3" fill="#3ccb7f"><circle cx="22" cy="22" r="11"/><circle cx="42" cy="22" r="11"/><circle cx="22" cy="40" r="11"/><circle cx="42" cy="40" r="11"/></g><path d="M32 32l6 26" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`),
  card: sv(`<rect x="10" y="8" width="34" height="46" rx="6" fill="#7c5cff" stroke="${O}" stroke-width="3" transform="rotate(-10 27 31)"/><rect x="20" y="10" width="34" height="46" rx="6" fill="#ff4fa3" stroke="${O}" stroke-width="3"/><path d="M37 22l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff" stroke="${O}" stroke-width="2"/>`),
  chest: (col = '#7c5cff') => sv(`<path d="M8 26c0-10 8-16 24-16s24 6 24 16z" fill="${tint(col, 0.15)}" stroke="${O}" stroke-width="3"/><rect x="8" y="26" width="48" height="28" rx="4" fill="${col}" stroke="${O}" stroke-width="3"/><rect x="26" y="22" width="12" height="14" rx="3" fill="#ffd23f" stroke="${O}" stroke-width="3"/><path d="M8 26h48" stroke="${O}" stroke-width="3"/>`),
  wheel: sv(`<circle cx="32" cy="32" r="26" fill="#fff" stroke="${O}" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M32 32L${32 + 26 * Math.cos(i * 0.785)} ${32 + 26 * Math.sin(i * 0.785)}A26 26 0 0 1 ${32 + 26 * Math.cos((i + 1) * 0.785)} ${32 + 26 * Math.sin((i + 1) * 0.785)}z" fill="${['#ff4fa3', '#ffd23f', '#38d4ff', '#7c5cff'][i % 4]}" stroke="${O}" stroke-width="1.5"/>`).join('')}<circle cx="32" cy="32" r="6" fill="#fff" stroke="${O}" stroke-width="3"/>`),
  quest: sv(`<rect x="12" y="6" width="40" height="52" rx="6" fill="#fff" stroke="${O}" stroke-width="3"/><path d="M20 20l4 4 8-8M20 34l4 4 8-8" stroke="#22c55e" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M36 22h10M36 36h10M20 48h26" stroke="#9aa3b5" stroke-width="3" stroke-linecap="round"/>`),
  sound: sv(`<path d="M10 24h10l14-12v40L20 40H10z" fill="#fff" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M42 22c4 6 4 14 0 20M48 16c8 9 8 23 0 32" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`),
};
Object.assign(ICON, { money: img('i-money'), gem: img('i-gem'), heart: img('i-heart'), can: img('i-can'), protein: img('i-protein'), key: img('i-key'), trophy: img('i-trophy'), fame: img('i-fame'), card: img('i-card'), wheel: img('i-wheel') });
ICON.chest = (col = '#7c5cff') => { const c = String(col).toLowerCase(); return img(/f5a3|ffd2|ffcf|f5b7/.test(c) ? 'i-chest2' : /9b5c|7c5c|a855/.test(c) ? 'i-chest1' : 'i-chest0'); };
ICON.gems = ICON.gem; ICON.hearts = ICON.heart; ICON.keys = ICON.key; ICON.cards = ICON.card; ICON.cans = ICON.can;

/** Titelkoffer: Leder → Silber → Gold → Kosmos je nach Koffer-Level */
export const kofferTier = (lv = 1) => (lv >= 40 ? 3 : lv >= 25 ? 2 : lv >= 10 ? 1 : 0);
export function kofferSvg(lv = 1) { return `<img class="koffer" src="img/koffer${kofferTier(lv)}.webp${AV}" alt="" draggable="false">`; }

/* ---------- Porträts (Manager & Spieler) ---------- */
const MGR_LOOK = {
  maya: { skin: '#f2c7a5', hair: '#7a3e1d', style: 'long', top: '#ff4fa3', extra: 'phone' },
  jonas: { skin: '#e2a679', hair: '#2b2118', style: 'short', top: '#1f2937', extra: 'mic', beard: 1 },
  lena: { skin: '#f6d2b4', hair: '#e2b33c', style: 'ponytail', top: '#22c55e', extra: 'whistle' },
  rico: { skin: '#c98b5e', hair: '#111', style: 'slick', top: '#f59e0b', extra: 'shades' },
  sasha: { skin: '#8c5a36', hair: '#1b1b1b', style: 'buzz', top: '#ef4444', extra: 'belt' },
  vivian: { skin: '#f7d6c1', hair: '#b31d3a', style: 'bob', top: '#7c3aed', extra: 'earrings' },
  kane: { skin: '#d9b08c', hair: '#3b3b3b', style: 'slick', top: '#0f172a', extra: 'tie', beard: 1 },
  aurora: { skin: '#f3d1b5', hair: '#f8f4ff', style: 'long', top: '#ffd23f', extra: 'crown' },
};
const IMG_MGR = new Set(['maya', 'jonas', 'lena', 'rico', 'sasha', 'vivian', 'kane', 'aurora']);
export const wrImg = (id) => `<img class="pimg" src="img/wr-${id || 'rookie'}.webp?v=1" alt="" draggable="false">`;
export function portrait(id, look) {
  if (!look && IMG_MGR.has(id)) return `<img class="pimg" src="img/mgr-${id}.webp?v=1" alt="" draggable="false">`;
  const L = look || MGR_LOOK[id] || MGR_LOOK.maya;
  const hairBack = { long: `<path d="M12 30c0-16 8-24 20-24s20 8 20 24v26H12z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>`, ponytail: `<path d="M48 20c10 4 12 16 8 26-4-6-8-8-10-10z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>`, bob: `<path d="M12 32c0-16 8-24 20-24s20 8 20 24v8H12z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>` }[L.style] || '';
  const hairTop = {
    short: `<path d="M16 26c0-12 8-18 16-18s16 6 16 18c-6-6-24-6-32 0z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>`,
    slick: `<path d="M15 24c2-12 10-16 18-16 10 0 16 6 16 14-10-4-22-6-34 2z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>`,
    buzz: `<path d="M16 24c2-10 8-14 16-14s14 4 16 14c-10-3-22-3-32 0z" fill="${L.hair}" stroke="${O}" stroke-width="2"/>`,
    long: `<path d="M15 26c0-12 8-18 17-18s17 6 17 18c-4-8-12-10-17-10s-13 2-17 10z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>`,
    ponytail: `<path d="M15 26c0-12 8-18 17-18s17 6 17 18c-8-6-26-6-34 0z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>`,
    bob: `<path d="M14 28c0-14 8-20 18-20s18 6 18 20c-4-8-14-12-18-12s-14 4-18 12z" fill="${L.hair}" stroke="${O}" stroke-width="3"/>`,
  }[L.style] || '';
  const ex = {
    shades: `<rect x="19" y="27" width="11" height="7" rx="2" fill="${O}"/><rect x="34" y="27" width="11" height="7" rx="2" fill="${O}"/><path d="M30 30h4" stroke="${O}" stroke-width="2"/>`,
    crown: `<path d="M20 10l4-8 4 6 4-8 4 8 4-6 4 8z" fill="#ffd23f" stroke="${O}" stroke-width="2"/>`,
    earrings: `<circle cx="15" cy="38" r="2.5" fill="#ffd23f"/><circle cx="49" cy="38" r="2.5" fill="#ffd23f"/>`,
    mic: `<rect x="44" y="44" width="6" height="14" rx="2" fill="#333" stroke="${O}" stroke-width="2"/><circle cx="47" cy="42" r="5" fill="#9aa3b5" stroke="${O}" stroke-width="2"/>`,
    whistle: `<path d="M32 50v6" stroke="#fff" stroke-width="2"/><rect x="28" y="55" width="9" height="5" rx="2" fill="#c0c6d4" stroke="${O}" stroke-width="1.5"/>`,
    tie: `<path d="M32 50l-3 4 3 8 3-8z" fill="#e11d48" stroke="${O}" stroke-width="1.5"/>`,
    belt: `<ellipse cx="32" cy="60" rx="10" ry="4" fill="#ffd23f" stroke="${O}" stroke-width="2"/>`,
    phone: `<rect x="44" y="40" width="9" height="15" rx="2" fill="#111" stroke="${O}" stroke-width="2"/>`,
  }[L.extra] || '';
  const eyes = L.extra === 'shades' ? '' : `<ellipse cx="25" cy="31" rx="3" ry="3.4" fill="${O}"/><ellipse cx="39" cy="31" rx="3" ry="3.4" fill="${O}"/><circle cx="26" cy="30" r="1" fill="#fff"/><circle cx="40" cy="30" r="1" fill="#fff"/>`;
  return sv(`${hairBack}<path d="M10 64c2-10 10-14 22-14s20 4 22 14z" fill="${L.top}" stroke="${O}" stroke-width="3"/>
    <rect x="27" y="42" width="10" height="10" fill="${L.skin}"/>
    <ellipse cx="32" cy="31" rx="16" ry="18" fill="${L.skin}" stroke="${O}" stroke-width="3"/>
    ${L.beard ? `<path d="M18 36c4 12 24 12 28 0-6 4-22 4-28 0z" fill="${L.hair}"/>` : ''}
    ${eyes}<path d="M27 41c3 2 7 2 10 0" stroke="${O}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="21" cy="37" rx="3" ry="2" fill="#ff8fa3" opacity=".5"/><ellipse cx="43" cy="37" rx="3" ry="2" fill="#ff8fa3" opacity=".5"/>
    ${hairTop}${ex}`, '0 0 64 64', 'pt');
}

/* ---------- Maskottchen ---------- */
const PET_LOOK = {
  corgi: { c: '#f0a04b', c2: '#fff', ear: 'point', nose: '#2b1d14' },
  cat: { c: '#9aa3b5', c2: '#e8ecf4', ear: 'point', nose: '#ff8fa3', whisk: 1 },
  pug: { c: '#e8c99a', c2: '#3b2a1e', ear: 'flop', nose: '#2b1d14', muzzle: '#3b2a1e' },
  goose: { c: '#ffffff', c2: '#f59e0b', ear: 'none', beak: '#f59e0b' },
  owl: { c: '#a0703c', c2: '#f3e3c3', ear: 'tuft', beak: '#f5c542', big: 1 },
  hedgehog: { c: '#7a5634', c2: '#f3d9b1', ear: 'spikes', nose: '#2b1d14' },
  croc: { c: '#3fae5a', c2: '#bdf0c5', ear: 'none', nose: '#1d5e2c', croc: 1 },
  eagle: { c: '#6b4425', c2: '#ffffff', ear: 'none', beak: '#f5c542' },
  panther: { c: '#2a2a35', c2: '#4a4a5a', ear: 'round', nose: '#111', eyes: '#ffd23f' },
  dragon: { c: '#e4572e', c2: '#ffd23f', ear: 'horn', nose: '#7a1e0e', eyes: '#ffd23f' },
};
export function petSvg(id, vec) {
  if (!vec && PETS[id]) return `<img class="pimg pet" src="img/pet-${id}.webp${AV}" alt="" draggable="false">`;
  const L = PET_LOOK[id] || PET_LOOK.corgi;
  const ears = {
    point: `<path d="M12 22L16 4l12 12zM52 22L48 4 36 16z" fill="${L.c}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`,
    flop: `<path d="M12 18c-6 2-8 14-2 18l8-8zM52 18c6 2 8 14 2 18l-8-8z" fill="${L.c2}" stroke="${O}" stroke-width="3"/>`,
    tuft: `<path d="M14 18l2-12 10 8zM50 18l-2-12-10 8z" fill="${L.c}" stroke="${O}" stroke-width="3"/>`,
    round: `<circle cx="16" cy="16" r="7" fill="${L.c}" stroke="${O}" stroke-width="3"/><circle cx="48" cy="16" r="7" fill="${L.c}" stroke="${O}" stroke-width="3"/>`,
    horn: `<path d="M18 16L12 2l12 10zM46 16l6-14-12 10z" fill="#ffd23f" stroke="${O}" stroke-width="3"/>`,
    spikes: `<path d="M8 34L4 22l8 2-2-12 10 6 2-12 8 8 4-10 4 10 8-8 2 12 10-6-2 12 8-2-4 12z" fill="${L.c}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`,
    none: '',
  }[L.ear];
  const eyeC = L.eyes || O;
  const face = L.croc
    ? `<path d="M10 30c0-12 10-18 22-18s22 6 22 18v6c0 10-10 18-22 18S10 46 10 36z" fill="${L.c}" stroke="${O}" stroke-width="3"/><path d="M14 40c6 6 30 6 36 0" stroke="${O}" stroke-width="2.5" fill="${L.c2}"/><path d="M18 42l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3" stroke="#fff" stroke-width="2" fill="none"/>`
    : `<ellipse cx="32" cy="36" rx="22" ry="20" fill="${L.c}" stroke="${O}" stroke-width="3"/><ellipse cx="32" cy="44" rx="${L.big ? 16 : 13}" ry="${L.big ? 12 : 9}" fill="${L.muzzle || L.c2}"/>`;
  const snout = L.beak ? `<path d="M26 40h12l-6 9z" fill="${L.beak}" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>` : `<ellipse cx="32" cy="40" rx="4" ry="3" fill="${L.nose}"/><path d="M28 46c2 2 6 2 8 0" stroke="${O}" stroke-width="2" fill="none"/>`;
  const eyes = L.big ? `<circle cx="23" cy="32" r="7" fill="#fff" stroke="${O}" stroke-width="2.5"/><circle cx="41" cy="32" r="7" fill="#fff" stroke="${O}" stroke-width="2.5"/><circle cx="24" cy="32" r="3.5" fill="${O}"/><circle cx="40" cy="32" r="3.5" fill="${O}"/>`
    : `<ellipse cx="24" cy="31" rx="3.2" ry="3.8" fill="${eyeC}"/><ellipse cx="40" cy="31" rx="3.2" ry="3.8" fill="${eyeC}"/><circle cx="25" cy="30" r="1.1" fill="#fff"/><circle cx="41" cy="30" r="1.1" fill="#fff"/>`;
  const wh = L.whisk ? `<path d="M10 40h10M10 44l10-2M54 40H44M54 44l-10-2" stroke="${O}" stroke-width="1.5"/>` : '';
  return sv(`${L.ear === 'spikes' ? ears : ''}${face}${L.ear !== 'spikes' ? ears : ''}${eyes}${snout}${wh}`, '0 0 64 64', 'pet');
}
