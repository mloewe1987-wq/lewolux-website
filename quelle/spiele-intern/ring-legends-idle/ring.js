// Ring Legends Idle – Arena, Wrestler und Match-Animation (Canvas, alles gezeichnet, keine Bilddateien)
import { rng, hashStr, RARITIES, PETS, WRESTLERS } from './core.js';

/* ---------------- Austragungsorte ---------------- */
// Jede Promotion hat ihren eigenen Ort mit eigener Stimmung
export const VENUES = [
  { name: 'Hinterhof', sky: ['#0b1430', '#1c2a57'], floor: '#24452a', crowd: 0.18, rope: ['#e8e8e8', '#e8e8e8', '#e8e8e8'], apron: '#3a3f4a', pad: '#c0392b', post: '#6b6f78', mat: '#d9d4c7', light: '#ffd27a', decor: 'yard' },
  { name: 'Turnhalle', sky: ['#3a2c1e', '#5a4330'], floor: '#b07a45', crowd: 0.35, rope: ['#d63a3a', '#f0f0f0', '#2f6fd6'], apron: '#2a2f3a', pad: '#2f6fd6', post: '#8e939c', mat: '#e9e6dc', light: '#fff4d6', decor: 'gym' },
  { name: 'Stadthalle', sky: ['#14112a', '#2b2350'], floor: '#1b1a2c', crowd: 0.6, rope: ['#ffffff', '#ff3b5c', '#ffffff'], apron: '#141626', pad: '#ff3b5c', post: '#c8ccd6', mat: '#f2efe6', light: '#ffe6b0', decor: 'hall' },
  { name: 'TV-Studio', sky: ['#04101f', '#0a2a4a'], floor: '#0a1626', crowd: 0.7, rope: ['#22d3ee', '#ffffff', '#22d3ee'], apron: '#061226', pad: '#22d3ee', post: '#dfe6ee', mat: '#f4f6f8', light: '#bff4ff', decor: 'tv' },
  { name: 'Arena', sky: ['#120414', '#3a0b3c'], floor: '#14060f', crowd: 0.9, rope: ['#ff2d7a', '#ffd23f', '#ff2d7a'], apron: '#16050f', pad: '#ffd23f', post: '#f1f1f1', mat: '#faf7ef', light: '#ffd1f0', decor: 'ppv' },
  { name: 'Tokio Dome', sky: ['#0c0c14', '#262636'], floor: '#151520', crowd: 0.95, rope: ['#ffffff', '#ffffff', '#ffffff'], apron: '#0d0d16', pad: '#e11d2e', post: '#e8e8e8', mat: '#ffffff', light: '#ffffff', decor: 'dome' },
  { name: 'Stadion', sky: ['#02030f', '#1a1050'], floor: '#0e0a26', crowd: 1, rope: ['#7c5cff', '#ffffff', '#7c5cff'], apron: '#0b0820', pad: '#7c5cff', post: '#ffffff', mat: '#fbfaff', light: '#d9cfff', decor: 'stadium' },
  { name: 'Weltmeisterschaft', sky: ['#120b00', '#3d2600'], floor: '#140d02', crowd: 1, rope: ['#ffcf3a', '#fff3c4', '#ffcf3a'], apron: '#120b00', pad: '#ffcf3a', post: '#fff1b8', mat: '#fffaf0', light: '#ffe9a6', decor: 'world' },
];

/* ---------------- Aussehen ---------------- */
const SKINS = ['#f5d0b0', '#e9b68f', '#d39a6a', '#b9774a', '#8c5a36', '#5e3b22'];
const HAIRS = ['#1d1a17', '#4a2f1c', '#8a5a2b', '#d9a441', '#e8e2d6', '#b8322a', '#2b4bd6'];
const TIGHTS = ['#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#111827', '#0ea5e9', '#db2777', '#f97316', '#10b981'];
export function lookFor(seed, extra = {}) {
  const r = rng(seed);
  return {
    skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * HAIRS.length)],
    style: Math.floor(r() * 5), beard: r() < 0.35, tights: TIGHTS[Math.floor(r() * TIGHTS.length)],
    trim: TIGHTS[Math.floor(r() * TIGHTS.length)], boots: r() < 0.5 ? '#111827' : '#f3f4f6', size: 0.92 + r() * 0.22,
    mask: r() < 0.22 ? TIGHTS[Math.floor(r() * TIGHTS.length)] : null, ...extra,
  };
}
/** Aussehen des Spielers aus seiner Ausrüstung: Seltenheits-Farben werden sichtbar */
export function lookFromGear(p) {
  const g = p.gear || {};
  const W = (WRESTLERS[p.wr] || WRESTLERS.rookie).look;
  const rc = (s, d) => (g[s] ? RARITIES[g[s].r].color : d);
  return {
    skin: W.skin, hair: W.hair, style: W.style ?? 1, beard: !!W.beard,
    tights: g.tights ? RARITIES[g.tights.r].color : W.tights, trim: rc('robe', '#94a3b8'),
    boots: rc('boots', '#1f2937'), knee: g.knee ? RARITIES[g.knee.r].color : null, elbow: g.elbow ? RARITIES[g.elbow.r].color : null,
    tape: g.tape ? RARITIES[g.tape.r].color : null, mask: W.mask || (g.mask ? RARITIES[g.mask.r].color : null),
    belt: g.belt ? RARITIES[g.belt.r].color : null, glow: Math.max(-1, ...Object.values(g).map((x) => (x ? x.r : -1))), size: (W.size || 1) * 1.05,
  };
}

/* ---------------- Posen (Winkel in Grad) ---------------- */
// t: Rumpfneigung, ua/la: Oberarm/Unterarm (vorn), ub/lb: hinten, th/sh: Oberschenkel/Schienbein vorn, tb/sb hinten, y: Hüfthöhe-Versatz
const POSES = {
  stand: { t: 3, ua: 10, la: 20, ub: 6, lb: 15, th: 6, sh: -6, tb: -6, sb: -4, y: 0 },
  guard: { t: 22, ua: 62, la: 35, ub: 48, lb: 45, th: 30, sh: -40, tb: -18, sb: -22, y: 10 },
  punch: { t: 28, ua: 95, la: 12, ub: 28, lb: 70, th: 34, sh: -32, tb: -24, sb: -14, y: 8 },
  smash: { t: 26, ua: 80, la: 95, ub: 30, lb: 70, th: 32, sh: -30, tb: -22, sb: -14, y: 8 },
  chopup: { t: 2, ua: 150, la: 50, ub: 20, lb: 60, th: 20, sh: -22, tb: -18, sb: -10, y: 6 },
  chop: { t: 20, ua: 100, la: 18, ub: 20, lb: 70, th: 26, sh: -26, tb: -20, sb: -12, y: 6 },
  kick: { t: -18, ua: 30, la: 50, ub: -25, lb: 40, th: 95, sh: -4, tb: -6, sb: -4, y: 0 },
  elbow: { t: 30, ua: 78, la: 145, ub: 30, lb: 60, th: 34, sh: -34, tb: -24, sb: -16, y: 8 },
  hurt: { t: -24, ua: -15, la: 40, ub: -30, lb: 35, th: -6, sh: -16, tb: -22, sb: -12, y: 8 },
  grab: { t: 30, ua: 80, la: 40, ub: 75, lb: 55, th: 30, sh: -34, tb: -24, sb: -18, y: 10 },
  lift: { t: -16, ua: 170, la: 15, ub: 165, lb: 20, th: 14, sh: -22, tb: -16, sb: -16, y: 12 },
  choke: { t: -8, ua: 145, la: 10, ub: 40, lb: 60, th: 12, sh: -10, tb: -14, sb: -6, y: 2 },
  jump: { t: 10, ua: 150, la: 20, ub: 140, lb: 30, th: 80, sh: -100, tb: 50, sb: -110, y: 0 },
  dropkick: { t: -70, ua: 100, la: 10, ub: 120, lb: 0, th: 160, sh: 0, tb: 150, sb: 0, y: 0 },
  flip: { t: 40, ua: 160, la: 10, ub: 150, lb: 10, th: 120, sh: -120, tb: 110, sb: -120, y: 0 },
  win: { t: -2, ua: 168, la: 15, ub: 160, lb: 25, th: 10, sh: -4, tb: -12, sb: -4, y: 0 },
  taunt: { t: 0, ua: 92, la: 130, ub: 88, lb: 130, th: 14, sh: -6, tb: -14, sb: -4, y: 0 },
  kneel: { t: 35, ua: 60, la: 20, ub: 40, lb: 30, th: 90, sh: -95, tb: -10, sb: -80, y: 34 },
  count: { t: 55, ua: 150, la: 10, ub: 40, lb: 30, th: 90, sh: -95, tb: -10, sb: -80, y: 34 },
  countdown: { t: 75, ua: 100, la: 0, ub: 40, lb: 30, th: 90, sh: -95, tb: -10, sb: -80, y: 34 },
  dodge: { t: -28, ua: 45, la: 90, ub: 30, lb: 90, th: -4, sh: -10, tb: -30, sb: -10, y: 8 },
  run: { t: 18, ua: 50, la: 85, ub: -40, lb: 75, th: 42, sh: -45, tb: -28, sb: -75, y: 2 },
  run2: { t: 18, ua: -35, la: 75, ub: 50, lb: 85, th: -28, sh: -75, tb: 42, sb: -45, y: 2 },
  lie: { t: 0, ua: 25, la: 15, ub: 10, lb: 10, th: 6, sh: -4, tb: -4, sb: -2, y: 0 },
  bent: { t: 70, ua: 20, la: 30, ub: 10, lb: 30, th: 12, sh: -14, tb: -10, sb: -8, y: 8 },
  spear: { t: 72, ua: 70, la: 50, ub: 55, lb: 60, th: 55, sh: -70, tb: -35, sb: -40, y: 28 },
  bridge: { t: -75, ua: 165, la: 10, ub: 160, lb: 10, th: 35, sh: -70, tb: 25, sb: -75, y: 34 },
  raise: { t: 0, ua: 170, la: 5, ub: 6, lb: 15, th: 6, sh: -6, tb: -6, sb: -4, y: 0 },
  tap: { t: 35, ua: 120, la: 10, ub: 40, lb: 30, th: 90, sh: -95, tb: -10, sb: -80, y: 34 },
};
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function mixPose(a, b, t) { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t); return o; }
const RAD = Math.PI / 180;

/* ---------------- Wrestler zeichnen ---------------- */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
const OUT = '#1a1426';
function limb(c, x1, y1, x2, y2, w, col, out = true) {
  c.lineCap = 'round';
  if (out) { c.strokeStyle = OUT; c.lineWidth = w + 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
const DEF_LOOK = { skin: '#e9b68f', hair: '#1d1a17', style: 1, beard: false, tights: '#334155', trim: '#94a3b8', boots: '#1f2937', size: 1 };
/** Zeichnet einen Wrestler. x,y = Fußpunkt Mitte, s = Maßstab, dir = 1 schaut nach rechts */
export function drawWrestler(c, f, x, y, s, dir, pose, opt = {}) {
  const L = { ...DEF_LOOK };
  for (const k in (f.look || {})) if (f.look[k] != null && f.look[k] !== '') L[k] = f.look[k];
  for (const k of ['skin', 'hair', 'tights', 'trim', 'boots']) if (typeof L[k] !== 'string' || !/^#[0-9a-f]{6}$/i.test(L[k])) L[k] = DEF_LOOK[k];
  const sz = (L.size || 1) * s;
  c.save();
  c.translate(x, y); c.scale(dir * sz, sz);
  // Schatten
  if (!opt.noShadow) { c.save(); c.translate(0, (opt.shadowY || 0) / sz); c.scale(1, 0.25); c.fillStyle = `rgba(0,0,0,${opt.shadowY ? 0.16 : 0.28})`; c.beginPath(); c.arc(0, 0, opt.rot ? 60 : 34, 0, 7); c.fill(); c.restore(); }
  if (opt.rot) { c.translate(0, -60); c.rotate(opt.rot); c.translate(0, 60); }
  const hipY = -78 + (pose.y || 0);
  const thighL = 40, shinL = 40, upL = 30, loL = 28;
  const leg = (ang, sh, front) => {
    const a1 = (90 - ang) * RAD, kx = Math.cos(a1) * thighL, ky = Math.sin(a1) * thighL;
    const a2 = a1 + sh * RAD * -1, fx = kx + Math.cos(a2) * shinL, fy = ky + Math.sin(a2) * shinL;
    const hx = front ? 5 : -5;
    limb(c, hx, hipY, hx + kx, hipY + ky, 21, front ? L.tights : shade(L.tights, -0.25));
    limb(c, hx + kx, hipY + ky, hx + fx, hipY + fy, 17, L.pants ? (front ? L.pants : shade(L.pants, -0.25)) : front ? L.skin : shade(L.skin, -0.18));
    if (L.knee) limb(c, hx + kx * 0.9, hipY + ky * 0.9, hx + kx * 1.1 + (fx - kx) * 0.1, hipY + ky * 1.1 + (fy - ky) * 0.1, 18, front ? L.knee : shade(L.knee, -0.3), false);
    // Stiefel
    const bx = hx + fx, by = hipY + fy;
    limb(c, hx + kx + (fx - kx) * 0.55, hipY + ky + (fy - ky) * 0.55, bx, by, 18, front ? L.boots : shade(L.boots, -0.3));
    c.fillStyle = front ? L.boots : shade(L.boots, -0.3); c.strokeStyle = OUT; c.lineWidth = 3;
    c.beginPath(); c.ellipse(bx + 7 * Math.cos(a2 - 1.57) + 6, by + 3, 13, 7, 0, 0, 7); c.fill(); c.stroke();
  };
  const torsoA = (pose.t || 0) * RAD;
  const tx = Math.sin(torsoA) * 52, ty = -Math.cos(torsoA) * 52;
  const shX = tx * 0.92, shY = hipY + ty * 0.92;
  const arm = (ang, el, front) => {
    const a1 = (90 - ang) * RAD, ex = Math.cos(a1) * upL, ey = Math.sin(a1) * upL;
    const a2 = a1 + el * RAD * -1, hx2 = ex + Math.cos(a2) * loL, hy2 = ey + Math.sin(a2) * loL;
    const sx = shX + (front ? 6 : -6), sy = shY + 4;
    limb(c, sx, sy, sx + ex, sy + ey, 18, L.shirt ? (front ? '#f4f4f4' : '#cfcfcf') : front ? L.skin : shade(L.skin, -0.2));
    limb(c, sx + ex, sy + ey, sx + hx2, sy + hy2, 15, front ? L.skin : shade(L.skin, -0.2));
    if (L.elbow) limb(c, sx + ex * 0.85, sy + ey * 0.85, sx + ex * 1.12, sy + ey * 1.12, 17, front ? L.elbow : shade(L.elbow, -0.3), false);
    const tc = L.shirt ? L.skin : L.tape || '#f5f5f5';
    limb(c, sx + ex + (hx2) * 0.75, sy + ey + hy2 * 0.75, sx + hx2, sy + hy2, 15, front ? tc : shade(tc, -0.25), false);
    c.fillStyle = front ? L.skin : shade(L.skin, -0.2); c.strokeStyle = OUT; c.lineWidth = 3;
    c.beginPath(); c.arc(sx + hx2 + Math.cos(a2) * 4, sy + hy2 + Math.sin(a2) * 4, 9, 0, 7); c.fill(); c.stroke();
  };
  // hinten
  arm(pose.ub, pose.lb, false);
  leg(pose.tb, pose.sb, false);
  // Rumpf
  c.save();
  c.translate(0, hipY); c.rotate(torsoA);
  const g = c.createLinearGradient(-26, -55, 26, 0);
  g.addColorStop(0, shade(L.skin, 0.12)); g.addColorStop(1, shade(L.skin, -0.16));
  c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(-16, 6); c.quadraticCurveTo(-22, -24, -27, -46); c.quadraticCurveTo(-26, -60, -8, -60);
  c.lineTo(10, -60); c.quadraticCurveTo(30, -60, 30, -44); c.quadraticCurveTo(26, -22, 18, 6); c.closePath();
  c.fill();
  if (L.shirt) {
    c.save(); c.clip(); c.fillStyle = '#f4f4f4'; c.fillRect(-40, -70, 80, 90);
    c.fillStyle = '#141414'; for (let i = -36; i < 40; i += 11) c.fillRect(i, -70, 5, 90);
    c.restore();
  }
  c.stroke();
  // Brust & Bauch
  if (!L.shirt) {
  c.strokeStyle = 'rgba(40,20,20,.35)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(2, -50); c.quadraticCurveTo(14, -38, 26, -46); c.stroke();
  c.beginPath(); c.moveTo(6, -30); c.lineTo(6, -6); c.moveTo(-1, -24); c.lineTo(13, -24); c.moveTo(0, -15); c.lineTo(12, -15); c.stroke();
  }
  // Tights-Bund
  c.fillStyle = L.tights; c.strokeStyle = OUT; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-18, -2); c.lineTo(20, -2); c.lineTo(20, 14); c.lineTo(-18, 14); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = L.trim; c.fillRect(-17, -2, 36, 4);
  // Titelgürtel
  if (L.belt) {
    c.fillStyle = '#2a1d10'; c.fillRect(-19, -6, 40, 9);
    const bg = c.createLinearGradient(-6, -12, 14, 6); bg.addColorStop(0, '#fff5c2'); bg.addColorStop(0.5, '#f5c542'); bg.addColorStop(1, '#a0701a');
    c.fillStyle = bg; c.strokeStyle = OUT; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(5, -2, 12, 10, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = L.belt; c.beginPath(); c.arc(5, -2, 4.5, 0, 7); c.fill();
  }
  // Kopf
  c.translate(2, -66);
  const hs = 17;
  c.fillStyle = L.skin; c.strokeStyle = OUT; c.lineWidth = 3.5;
  c.beginPath(); c.ellipse(4, -4, hs, hs * 1.08, 0, 0, 7); c.fill(); c.stroke();
  // Hals
  c.fillStyle = L.skin; c.fillRect(-6, 8, 15, 8);
  if (L.mask) {
    c.fillStyle = L.mask;
    c.beginPath(); c.ellipse(4, -4, hs + 0.5, hs * 1.08 + 0.5, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(13, -8, 6, 4, -0.2, 0, 7); c.fill();
    c.strokeStyle = shade(L.mask, 0.5); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-8, -18); c.quadraticCurveTo(4, -24, 18, -16); c.stroke();
    c.fillStyle = OUT; c.beginPath(); c.arc(15, -8, 2.2, 0, 7); c.fill();
    c.fillStyle = L.skin; c.beginPath(); c.ellipse(14, 5, 5, 3.5, 0, 0, 7); c.fill();
  } else {
    // Haare
    c.fillStyle = L.hair; c.strokeStyle = OUT; c.lineWidth = 3;
    const st = L.style % 5;
    if (st === 1) { c.beginPath(); c.ellipse(1, -14, hs, 9, -0.15, Math.PI, 0); c.fill(); c.stroke(); }
    else if (st === 2) { c.beginPath(); c.moveTo(-10, -18); for (let i = 0; i < 5; i++) c.lineTo(-6 + i * 5, -30 + (i % 2) * 6); c.lineTo(14, -18); c.closePath(); c.fill(); c.stroke(); }
    else if (st === 3) { c.beginPath(); c.ellipse(-2, -10, hs + 2, 12, -0.2, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(-16, 18); c.lineTo(-20, 4); c.closePath(); c.fill(); c.stroke(); }
    else if (st === 4) { c.beginPath(); c.ellipse(3, -17, 5, 9, 0, 0, 7); c.fill(); c.stroke(); }
    // Gesicht
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(14, -6, 4.5, 3.5, 0, 0, 7); c.fill();
    c.fillStyle = OUT; c.beginPath(); c.arc(15.5, -6, 2, 0, 7); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(9, -12); c.lineTo(19, -11 + (opt.angry ? 2 : 0)); c.stroke();
    if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.moveTo(2, 4); c.quadraticCurveTo(12, 16, 21, 4); c.lineTo(20, 0); c.quadraticCurveTo(12, 6, 3, 0); c.fill(); }
    c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath();
    if (opt.face === 'hurt') { c.arc(16, 6, 3, 0, 7); } else { c.moveTo(11, 5); c.lineTo(19, 4); }
    c.stroke();
  }
  c.restore();
  // vorn
  leg(pose.th, pose.sh, true);
  arm(pose.ua, pose.la, true);
  c.restore();
}

const VIMG = [];
const PIMG = {};
function petImg(id) { if (!PIMG[id]) { const im = new Image(); im.src = `img/pet-${id}.webp?v=2`; PIMG[id] = im; } return PIMG[id]; }
export function preloadVenues(onload) {
  for (let i = 0; i < 8; i++) { const im = new Image(); im.decoding = 'async'; im.onload = () => onload && onload(i); im.src = `img/venue${i}.webp?v=1`; VIMG[i] = im; }
}
/* ---------------- Ring-Szene ---------------- */
export class RingScene {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d');
    this.venue = 0; this.bg = null; this.t = 0; this.fx = []; this.texts = []; this.shake = 0; this.flash = 0;
    this.A = null; this.B = null; this.ref = { x: 0, pose: 'stand', count: 0 };
    this.crowdSeed = 1; this.hype = 0.3; this.confetti = []; this.flyers = [];
    this.resize();
    if (document.fonts) document.fonts.load('40px Bebas').then(() => { this.bg = null; }).catch(() => {});
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(200, r.width); this.h = Math.max(150, r.height); this.dpr = dpr;
    this.cv.width = Math.round(this.w * dpr); this.cv.height = Math.round(this.h * dpr);
    this.bg = null;
  }
  setVenue(i, label) { if (this.venue !== i || this.label !== label) { this.venue = i; this.label = label; this.bg = null; } }
  geo() {
    const w = this.w, h = this.h;
    const ringW = Math.min(w * 0.94, h * 1.75);
    const front = h * 0.9, depth = ringW * 0.24, back = front - depth, inset = depth * 0.62;
    const left = w / 2 - ringW / 2, right = w / 2 + ringW / 2;
    // mat = Fußlinie der Kämpfer (Mitte der Matte)
    return { w, h, cx: w / 2, ringW, front, back, depth, inset, left, right, mat: front - depth * 0.42, s: Math.min(1.25, ringW / 500) };
  }
  // ---------- Hintergrund (einmal gezeichnet) ----------
  drawBg() {
    const V = VENUES[this.venue % VENUES.length], G = this.geo();
    const off = document.createElement('canvas'); off.width = this.cv.width; off.height = this.cv.height;
    const c = off.getContext('2d'); c.scale(this.dpr, this.dpr);
    const { w, h } = G;
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, V.sky[0]); sky.addColorStop(1, V.sky[1]);
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const r = rng(hashStr('venue' + this.venue));
    const d = V.decor;
    const img = VIMG[this.venue % VIMG.length];
    if (img && img.complete && img.naturalWidth) {
      // gemaltes Hallenbild: Absperrung (80 % Bildhöhe) liegt an der hinteren Ringkante
      const back = this.geo().back, iw = img.naturalWidth, ih = img.naturalHeight;
      const sc = Math.max(w / iw, (back + 6) / (0.8 * ih));
      const dw = iw * sc, dh = ih * sc, dx = (w - dw) / 2, dy = back + 6 - 0.8 * dh;
      c.fillStyle = V.floor; c.fillRect(0, 0, w, h);
      c.drawImage(img, dx, dy, dw, dh);
      if (dy + dh < h) { const fg = c.createLinearGradient(0, dy + dh - 30, 0, h); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = fg; c.fillRect(0, dy + dh - 30, w, h); }
      // oben abdunkeln für Lesbarkeit der Leisten
      const tg = c.createLinearGradient(0, 0, 0, h * 0.3); tg.addColorStop(0, 'rgba(8,5,20,.55)'); tg.addColorStop(1, 'rgba(8,5,20,0)');
      c.fillStyle = tg; c.fillRect(0, 0, w, h * 0.3);
      this.crowd = []; this.flashZone = [Math.max(0, dy + dh * 0.45), back - 10];
      this.bg = off; return;
    }
    this.flashZone = null;
    if (d === 'yard') {
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; c.fillRect(r() * w, r() * h * 0.35, 1.5, 1.5); }
      c.fillStyle = '#5b3d24'; for (let x = 0; x < w; x += 22) c.fillRect(x, h * 0.36, 18, h * 0.26);
      c.fillStyle = '#3e2a19'; c.fillRect(0, h * 0.42, w, 5); c.fillRect(0, h * 0.54, w, 5);
      for (let i = 0; i < 22; i++) { const x = (i + 0.5) * (w / 22), y = h * 0.18 + Math.sin(i * 0.7) * 10; c.fillStyle = ['#ffd27a', '#ff7aa8', '#7ad7ff', '#a8ff7a'][i % 4]; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); for (let i = 0; i <= 22; i++) { const x = i * (w / 22), y = h * 0.18 + Math.sin((i - 0.5) * 0.7) * 10; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      c.fillStyle = V.floor; c.fillRect(0, h * 0.6, w, h);
    } else if (d === 'gym') {
      c.fillStyle = '#7a5530'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h * 0.6);
      c.fillStyle = '#c99a5b'; for (let y = h * 0.08; y < h * 0.5; y += 14) c.fillRect(0, y, w, 3);
      c.fillStyle = 'rgba(255,255,240,.85)'; for (let i = 0; i < 4; i++) c.fillRect(w * (0.12 + i * 0.22), 6, w * 0.14, 6);
      c.strokeStyle = '#e0e0e0'; c.lineWidth = 3; c.strokeRect(w * 0.84, h * 0.12, w * 0.1, h * 0.08);
      c.strokeStyle = '#ff7a1a'; c.beginPath(); c.ellipse(w * 0.89, h * 0.22, w * 0.025, 4, 0, 0, 7); c.stroke();
      c.fillStyle = V.floor; c.fillRect(0, h * 0.58, w, h);
      c.strokeStyle = 'rgba(0,0,0,.15)'; for (let x = 0; x < w; x += 30) { c.beginPath(); c.moveTo(x, h * 0.58); c.lineTo(x - 20, h); c.stroke(); }
    } else {
      // Hallen: Ränge, Banner, Titantron
      c.fillStyle = 'rgba(255,255,255,.03)';
      for (let i = 0; i < 6; i++) c.fillRect(0, h * (0.08 + i * 0.07), w, 2);
      const tw = Math.min(w * 0.36, 260), th = tw * 0.42, tx = w / 2 - tw / 2, ty = h * 0.05;
      if (d !== 'yard') {
        c.fillStyle = '#05060a'; c.fillRect(tx - 6, ty - 6, tw + 12, th + 12);
        const tg = c.createLinearGradient(tx, ty, tx + tw, ty + th); tg.addColorStop(0, V.pad); tg.addColorStop(1, V.sky[1]);
        c.fillStyle = tg; c.fillRect(tx, ty, tw, th);
        c.fillStyle = 'rgba(255,255,255,.08)'; for (let y = ty; y < ty + th; y += 3) c.fillRect(tx, y, tw, 1);
        c.fillStyle = '#fff'; c.font = `${Math.round(th * 0.34)}px Bebas, Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText((this.label || V.name).toUpperCase(), w / 2, ty + th / 2 + 2);
      }
      if (d === 'dome') { c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; for (let i = 1; i < 8; i++) { c.beginPath(); c.ellipse(w / 2, h * 0.75, w * 0.08 * i, h * 0.9, 0, Math.PI, 0); c.stroke(); } }
      if (d === 'stadium' || d === 'world') { for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.7})`; c.fillRect(r() * w, r() * h * 0.2, 1.5, 1.5); } }
      if (d === 'tv') { for (let i = 0; i < 2; i++) { const x = i ? w * 0.86 : w * 0.06; c.fillStyle = '#0b2540'; c.fillRect(x, h * 0.3, w * 0.08, h * 0.12); c.fillStyle = '#22d3ee'; c.fillRect(x + 4, h * 0.3 + 4, w * 0.08 - 8, h * 0.12 - 8); } }
      c.fillStyle = V.floor; c.fillRect(0, h * 0.6, w, h);
    }
    // Publikum (statisch), Bewegung kommt später
    this.crowd = [];
    const rows = Math.round(3 + V.crowd * 5);
    for (let row = 0; row < rows; row++) {
      const y = h * 0.4 + row * (h * 0.2 / rows), size = 4.5 + row * 0.8;
      for (let x = -10; x < w + 10; x += size * 1.9 + r() * 6) {
        if (r() > V.crowd * 1.05 + 0.05) continue;
        this.crowd.push({ x, y, s: size, col: `hsl(${Math.floor(r() * 360)},${12 + r() * 22}%,${10 + r() * 12 + row * 1.2}%)`, rim: `hsla(${Math.floor(r() * 360)},60%,70%,.35)`, ph: r() * 7, sign: r() < 0.03 * V.crowd ? Math.floor(r() * 4) : -1 });
      }
    }
    // Absperrung
    c.fillStyle = '#0a0a10'; c.fillRect(0, h * 0.6, w, h * 0.035);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, h * 0.6, w, 2);
    this.bg = off;
  }
  // ---------- Ring vorne/hinten ----------
  rope(c, x1, y1, x2, y2, col, sag, wob) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag + wob;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 5.5; c.beginPath(); c.moveTo(x1, y1 + 1.5); c.quadraticCurveTo(mx, my + 1.5, x2, y2 + 1.5); c.stroke();
    c.strokeStyle = col; c.lineWidth = 3.6; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x1, y1 - 1); c.quadraticCurveTo(mx, my - 1, x2, y2 - 1); c.stroke();
  }
  post(c, x, yBase, pH, wdt, V, padCol, front) {
    // Pfosten mit Rundung + Glanz
    const g = c.createLinearGradient(x - wdt, 0, x + wdt, 0);
    g.addColorStop(0, shade(V.post, -0.35)); g.addColorStop(0.45, shade(V.post, 0.25)); g.addColorStop(1, shade(V.post, -0.25));
    c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = front ? 2 : 1.5;
    c.beginPath(); c.roundRect(x - wdt / 2, yBase - pH, wdt, pH + (front ? 6 : 3), 2); c.fill(); c.stroke();
    // Spannschloss-Polster an jedem Seil
    for (let i = 0; i < 3; i++) {
      const y = yBase - pH * (0.33 + i * 0.27), pw = wdt * 1.9, ph = wdt * 1.6;
      const pg = c.createLinearGradient(0, y - ph / 2, 0, y + ph / 2);
      pg.addColorStop(0, shade(padCol, 0.25)); pg.addColorStop(1, shade(padCol, -0.2));
      c.fillStyle = pg; c.beginPath(); c.roundRect(x - pw / 2, y - ph / 2, pw, ph, ph * 0.35); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - pw / 2 + 2, y - ph / 2 + 2, pw - 4, 1.5);
    }
    // Kappe
    c.fillStyle = shade(V.post, 0.4); c.beginPath(); c.roundRect(x - wdt * 0.7, yBase - pH - 3, wdt * 1.4, 5, 2); c.fill(); c.stroke();
  }
  corners(G) {
    const { left, right, front, back, inset, ringW } = G;
    const pf = ringW * 0.2, pb = pf * 0.8;
    return { FL: [left, front], FR: [right, front], BL: [left + inset, back], BR: [right - inset, back], pf, pb };
  }
  ropeY(base, pH, i) { return base - pH * (0.33 + i * 0.27); }
  drawRingBack(c, G, V) {
    const K = this.corners(G), [flx, fy] = K.FL, [frx] = K.FR, [blx, by] = K.BL, [brx] = K.BR;
    // Schatten unter dem Ring
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(G.cx, fy + 6, G.ringW * 0.56, G.depth * 0.5, 0, 0, 7); c.fill();
    // Matte
    const mg = c.createLinearGradient(0, by, 0, fy);
    mg.addColorStop(0, shade(V.mat, -0.16)); mg.addColorStop(1, V.mat);
    c.fillStyle = mg; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(blx, by); c.lineTo(brx, by); c.lineTo(frx, fy); c.lineTo(flx, fy); c.closePath(); c.fill(); c.stroke();
    // Licht-Kegel auf der Matte
    c.save(); c.clip();
    const lg = c.createRadialGradient(G.cx, (by + fy) / 2, 4, G.cx, (by + fy) / 2, G.ringW * 0.5);
    lg.addColorStop(0, 'rgba(255,255,255,.22)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lg; c.fillRect(flx, by, frx - flx, fy - by);
    // Mitte-Logo
    c.globalAlpha = 0.22; c.strokeStyle = V.pad; c.lineWidth = 3;
    c.beginPath(); c.ellipse(G.cx, (by + fy) / 2 + 2, G.ringW * 0.13, G.depth * 0.26, 0, 0, 7); c.stroke();
    c.fillStyle = V.pad; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? 0.42 : 1) * G.depth * 0.16; c.lineTo(G.cx + Math.cos(a) * rr * 1.9, (by + fy) / 2 + 2 + Math.sin(a) * rr); }
    c.closePath(); c.fill();
    c.restore();
    // Matten-Kante (Seilumrandung unten)
    c.strokeStyle = shade(V.apron.length === 7 ? V.apron : '#222222', 0.3); c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(blx, by); c.lineTo(brx, by); c.stroke();
    // hintere Pfosten + Seile
    const w = Math.max(5, G.ringW * 0.018);
    this.post(c, blx, by, K.pb, w * 0.85, V, V.pad, false);
    this.post(c, brx, by, K.pb, w * 0.85, V, V.pad, false);
    const wob = this.ropeWob || 0;
    for (let i = 0; i < 3; i++) {
      this.rope(c, blx, this.ropeY(by, K.pb, i), brx, this.ropeY(by, K.pb, i), V.rope[i], 2, 0);
      // Seitenseile (vorne-hinten)
      this.rope(c, blx, this.ropeY(by, K.pb, i), flx, this.ropeY(fy, K.pf, i), V.rope[i], 2, wob * 0.3);
      this.rope(c, brx, this.ropeY(by, K.pb, i), frx, this.ropeY(fy, K.pf, i), V.rope[i], 2, wob * 0.3);
    }
    return { top: by, pH: K.pb, depth: G.depth };
  }
  mesh(c, pts, alpha) {
    // Maschendraht-Feld zwischen 4 Punkten (Viereck)
    c.save(); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    c.fillStyle = `rgba(160,170,185,${alpha * 0.18})`; c.fill(); c.clip();
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs) - 200, x1 = Math.max(...xs) + 200, y0 = Math.min(...ys), y1 = Math.max(...ys), st = 9;
    c.strokeStyle = `rgba(210,218,228,${alpha})`; c.lineWidth = 1;
    c.beginPath();
    for (let x = x0; x < x1; x += st) { c.moveTo(x, y0); c.lineTo(x + (y1 - y0), y1); c.moveTo(x, y1); c.lineTo(x + (y1 - y0), y0); }
    c.stroke(); c.restore();
  }
  decoBack(c, G) {
    const K = this.corners(G), [flx, fy] = K.FL, [frx] = K.FR, [blx, by] = K.BL, [brx] = K.BR;
    if (this.deco === 'cage') {
      const top = G.h * 0.06, tb = by - (fy - top) * 0.86;
      this.mesh(c, [[blx, by], [brx, by], [brx, tb], [blx, tb]], 0.5);
      this.mesh(c, [[blx, by], [flx, fy], [flx, top], [blx, tb]], 0.55);
      this.mesh(c, [[brx, by], [frx, fy], [frx, top], [brx, tb]], 0.55);
      c.strokeStyle = '#5b6170'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(blx, by); c.lineTo(blx, tb); c.lineTo(brx, tb); c.lineTo(brx, by); c.moveTo(blx, tb); c.lineTo(flx, top); c.moveTo(brx, tb); c.lineTo(frx, top); c.stroke();
    } else if (this.deco === 'ladder') {
      // Gürtel hängt über der Ringmitte
      const bx = G.cx, byy = G.h * 0.3;
      c.strokeStyle = '#d8dde6'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx, byy - 10); c.stroke();
      c.fillStyle = '#2a1d10'; c.beginPath(); c.roundRect(bx - 34, byy - 6, 68, 12, 5); c.fill();
      const g = c.createLinearGradient(bx - 14, byy - 16, bx + 14, byy + 16); g.addColorStop(0, '#fff5c2'); g.addColorStop(0.5, '#f5c542'); g.addColorStop(1, '#a0701a');
      c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = 2.5; c.beginPath(); c.ellipse(bx, byy, 18, 15, 0, 0, 7); c.fill(); c.stroke();
      // Leiter in der hinteren linken Ecke
      const lx = blx - G.ringW * 0.03, lh = G.ringW * 0.27, w = G.ringW * 0.06, yb = by + G.depth * 0.12;
      c.save(); c.translate(lx, yb); c.rotate(-0.12);
      c.strokeStyle = OUT; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -lh); c.moveTo(w, 0); c.lineTo(w, -lh); c.stroke();
      c.strokeStyle = '#f2c230'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -lh); c.moveTo(w, 0); c.lineTo(w, -lh); c.stroke();
      for (let y = -12; y > -lh; y -= lh / 7) { c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.strokeStyle = '#d6a21c'; c.lineWidth = 3; c.stroke(); }
      c.restore();
    } else if (this.deco === 'hardcore') {
      // Stuhl auf der Matte
      const x = blx + G.ringW * 0.07, y = by + G.depth * 0.3, s = G.s;
      c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = OUT; c.lineWidth = 3; c.fillStyle = '#8d96a6';
      c.beginPath(); c.roundRect(-18, -60, 36, 26, 4); c.fill(); c.stroke();
      c.beginPath(); c.roundRect(-20, -32, 40, 7, 2); c.fill(); c.stroke();
      c.strokeStyle = '#4b5160'; c.lineWidth = 4; c.beginPath(); c.moveTo(-16, -25); c.lineTo(-20, 0); c.moveTo(16, -25); c.lineTo(20, 0); c.moveTo(-16, -60); c.lineTo(-16, -25); c.moveTo(16, -60); c.lineTo(16, -25); c.stroke();
      c.restore();
    }
  }
  decoFront(c, G) {
    const K = this.corners(G), [flx, fy] = K.FL, [frx] = K.FR;
    if (this.deco === 'cage') {
      const top = G.h * 0.06;
      this.mesh(c, [[flx, fy], [frx, fy], [frx, top], [flx, top]], 0.14);
      c.strokeStyle = '#5b6170'; c.lineWidth = 5; c.beginPath(); c.moveTo(flx, fy); c.lineTo(flx, top); c.lineTo(frx, top); c.lineTo(frx, fy); c.stroke();
    } else if (this.deco === 'hardcore') {
      // Mülltonne + Tisch vor dem Ring
      const s = G.s * 0.85, x = frx - G.ringW * 0.12, y = fy - 4;
      c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = OUT; c.lineWidth = 3;
      const g = c.createLinearGradient(-22, 0, 22, 0); g.addColorStop(0, '#6b7280'); g.addColorStop(0.5, '#c5ccd6'); g.addColorStop(1, '#6b7280');
      c.fillStyle = g; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-24, -50); c.lineTo(24, -50); c.lineTo(20, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#9aa3b2'; c.beginPath(); c.ellipse(0, -52, 27, 6, 0, 0, 7); c.fill(); c.stroke();
      c.restore();
    }
  }
  drawRingFront(c, G, V) {
    const K = this.corners(G), [flx, fy] = K.FL, [frx] = K.FR;
    const apronH = Math.max(14, G.h - fy + 2);
    // Schürze
    const base = V.apron.length === 7 ? V.apron : '#222222';
    const ag = c.createLinearGradient(0, fy, 0, fy + apronH); ag.addColorStop(0, shade(base, 0.18)); ag.addColorStop(1, shade(base, -0.2));
    c.fillStyle = ag; c.fillRect(flx, fy, frx - flx, apronH);
    c.fillStyle = V.pad; c.fillRect(flx, fy, frx - flx, 3);
    c.fillStyle = 'rgba(255,255,255,.07)'; for (let x = flx + 18; x < frx; x += 36) c.fillRect(x, fy + 4, 1, apronH);
    c.fillStyle = V.pad; c.font = `${Math.round(Math.min(apronH * 0.7, G.ringW * 0.06))}px Bebas, Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText((this.label || VENUES[this.venue].name).toUpperCase(), G.cx, fy + Math.min(apronH, 40) * 0.55);
    // Ringtreppe rechts vorne
    const st = G.ringW * 0.07;
    if (frx + st * 1.2 < G.w) {
      c.fillStyle = '#4b5160'; c.strokeStyle = OUT; c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.rect(frx + 4, fy - 2 + i * st * 0.35, st * (0.5 + i * 0.25), st * 0.35); c.fill(); c.stroke(); }
    }
    // vordere Pfosten: rote und blaue Ecke
    const w = Math.max(6, G.ringW * 0.022);
    this.post(c, flx, fy, K.pf, w, V, '#e0313f', true);
    this.post(c, frx, fy, K.pf, w, V, '#2f6fe0', true);
    const wob = this.ropeWob || 0;
    for (let i = 0; i < 3; i++) {
      const y = this.ropeY(fy, K.pf, i);
      this.rope(c, flx, y, frx, y, V.rope[i], 3, wob * (i + 1));
    }
  }
  // ---------- Kampf-Steuerung ----------
  setFighters(a, b) {
    const G = this.geo();
    this.A = { ...a, x: G.cx - G.ringW * 0.16, y: 0, pose: { ...POSES.guard }, target: 'guard', pt: 1, dir: 1, hp: 1, rot: 0, lift: 0, alpha: 1 };
    this.B = { ...b, x: G.cx + G.ringW * 0.16, y: 0, pose: { ...POSES.guard }, target: 'guard', pt: 1, dir: -1, hp: 1, rot: 0, lift: 0, alpha: 1 };
    this.ref = { x: G.cx, pose: 'stand' };
  }
  posed(f, name, dur = 0.18) { if (f.target === name || !POSES[name]) return; f.from = { ...f.pose }; f.target = name; f.pt = 0; f.pd = dur; }
  spawnPet(id, side, tx, ty) {
    const G = this.geo(), im = petImg(id);
    const sx = side === 'a' ? G.left + G.ringW * 0.05 : G.right - G.ringW * 0.05, sy = G.h * 0.96;
    this.flyers.push({ im, sx, sy, tx, ty, t: 0, dir: side === 'a' ? 1 : -1, hit: 0 });
  }
  popText(text, x, y, col = '#fff', big = false) { this.texts.push({ text, x, y, col, t: 0, big }); }
  burst(x, y, col = '#fff', n = 10) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 160; this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 0.5 + Math.random() * 0.3, col, s: 2 + Math.random() * 3 }); } }
  party() { const G = this.geo(); for (let i = 0; i < 90; i++) this.confetti.push({ x: Math.random() * G.w, y: -Math.random() * G.h * 0.5, vy: 60 + Math.random() * 90, vx: -30 + Math.random() * 60, r: Math.random() * 6, col: ['#ffd23f', '#ff2d7a', '#22d3ee', '#7c5cff', '#ffffff'][i % 5], t: 0 }); }
  // ---------- Bild ----------
  frame(dt) {
    this.t += dt;
    const c = this.c, G = this.geo(), V = VENUES[this.venue % VENUES.length];
    if (!this.bg) this.drawBg();
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    let sx = 0, sy = 0;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3); sx = (Math.random() - 0.5) * 14 * this.shake; sy = (Math.random() - 0.5) * 10 * this.shake; }
    c.drawImage(this.bg, 0, 0, G.w, G.h);
    c.save(); c.translate(sx, sy);
    // Publikum
    const hype = this.hype;
    for (const p of this.crowd) {
      const b = Math.max(0, Math.sin(this.t * (4 + hype * 6) + p.ph)) * (1.5 + hype * 4);
      c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y - b, p.s, 0, 7); c.fill();
      c.fillRect(p.x - p.s * 1.1, p.y - b + p.s * 0.6, p.s * 2.2, p.s * 2.4);
      c.fillStyle = p.rim; c.fillRect(p.x - p.s * 0.6, p.y - b - p.s * 0.9, p.s * 1.2, 1.2);
      if (p.sign >= 0) { c.fillStyle = ['#ffd23f', '#ffffff', '#ff2d7a', '#22d3ee'][p.sign]; c.fillRect(p.x - p.s * 1.6, p.y - b - p.s * 3.4, p.s * 3.2, p.s * 1.8); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(p.x - p.s * 1.1, p.y - b - p.s * 2.7, p.s * 2.2, p.s * 0.4); }
      if (hype > 0.6 && Math.random() < 0.0015) this.fx.push({ x: p.x, y: p.y - p.s, vx: 0, vy: 0, t: 0, life: 0.15, col: '#ffffff', s: 3, flash: 1 });
    }
    if (this.flashZone && Math.random() < 0.04 + hype * 0.12) { const [y0, y1] = this.flashZone; this.fx.push({ x: Math.random() * G.w, y: y0 + Math.random() * (y1 - y0), vx: 0, vy: 0, t: 0, life: 0.12, col: '#ffffff', s: 2, flash: 1, nog: 1 }); }
    // Scheinwerfer
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x0 = G.w * (0.12 + i * 0.25), sw = Math.sin(this.t * 0.6 + i * 1.7) * G.w * 0.08;
      const lg = c.createLinearGradient(x0, 0, G.cx + sw, G.mat);
      lg.addColorStop(0, hexA(V.light, 0.22)); lg.addColorStop(1, hexA(V.light, 0));
      c.fillStyle = lg; c.beginPath(); c.moveTo(x0 - 6, 0); c.lineTo(x0 + 6, 0); c.lineTo(G.cx + sw + 60, G.mat); c.lineTo(G.cx + sw - 60, G.mat); c.closePath(); c.fill();
    }
    c.restore();
    const R = this.drawRingBack(c, G, V);
    if (this.deco) this.decoBack(c, G);
    // Ringrichter (hinten)
    const floorY = G.back + G.depth * 0.2;
    if (this.A) {
      const refF = this.refF || (this.refF = { look: { skin: '#e9b68f', hair: '#3a2a1c', style: 1, tights: '#141414', trim: '#141414', boots: '#111111', pants: '#141414', shirt: 1, size: 0.86 } });
      const rp = this.ref.pose || 'stand';
      const refPose = rp === 'count' ? (this.ref.slap ? POSES.countdown : POSES.count) : POSES[rp] || POSES.stand;
      drawWrestler(c, refF, this.ref.x, floorY, G.s * 0.85, this.ref.dir || 1, refPose, { noShadow: false });
    }
    // Kämpfer (Reihenfolge nach y)
    const fs = [this.A, this.B].filter(Boolean).sort((a, b) => (a.z || 0) - (b.z || 0));
    for (const f of fs) {
      f.pt = Math.min(1, (f.pt || 0) + dt / (f.pd || 0.18));
      if (f.from) f.pose = mixPose(f.from, POSES[f.target], ease(f.pt));
      c.save(); c.globalAlpha = f.alpha ?? 1;
      if (f.glow >= 3) { c.shadowColor = RARITIES[Math.min(7, f.glow)].color; c.shadowBlur = 16 + Math.sin(this.t * 3) * 6; }
      const bob = f.target === 'guard' && f.pt >= 1 && !f.rot ? Math.sin(this.t * 3.2 + (f.side === 'b' ? 1.7 : 0)) * 1.6 * G.s : 0;
      drawWrestler(c, f, f.x, G.mat - (f.lift || 0) + bob, G.s, f.dir, f.pose, { rot: f.rot || 0, face: f.face, angry: f.side === 'b', shadowY: (f.lift || 0) > 0 ? f.lift : 0 });
      c.restore();
    }
    this.drawRingFront(c, G, V);
    // Maskottchen springen von der Ringseite zum Gegner
    for (const f of this.flyers) {
      f.t += dt;
      const sz = 62 * G.s * 1.15;
      let x, y, a = 1, rot = 0;
      if (f.t < 0.42) { const u = f.t / 0.42; x = f.sx + (f.tx - f.sx) * u; y = f.sy + (f.ty - f.sy) * u - Math.sin(u * Math.PI) * G.h * 0.28; rot = f.dir * u * 0.5; }
      else { if (!f.hit) { f.hit = 1; this.burst(f.tx, f.ty, '#ffd23f', 12); this.shake = Math.max(this.shake, 0.35); } const u = (f.t - 0.42) / 0.5; x = f.tx - f.dir * u * G.ringW * 0.12; y = f.ty - Math.sin(Math.min(1, u) * Math.PI) * G.h * 0.12 + u * G.h * 0.1; a = Math.max(0, 1 - u); rot = -f.dir * u * 0.6; }
      if (f.im.complete && f.im.naturalWidth) { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.scale(f.dir, 1); c.drawImage(f.im, -sz / 2, -sz / 2, sz, sz); c.restore(); }
    }
    this.flyers = this.flyers.filter((f) => f.t < 0.95);
    if (this.deco) this.decoFront(c, G);
    // Effekte
    for (const p of this.fx) {
      p.t += dt; if (!p.nog) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }
      c.globalAlpha = Math.max(0, 1 - p.t / p.life); c.fillStyle = p.col;
      if (p.flash) { c.beginPath(); c.arc(p.x, p.y, p.nog ? 2.5 : 6, 0, 7); c.fill(); } else c.fillRect(p.x, p.y, p.s, p.s);
    }
    c.globalAlpha = 1; this.fx = this.fx.filter((p) => p.t < p.life);
    for (const q of this.confetti) {
      q.t += dt; q.y += q.vy * dt; q.x += q.vx * dt + Math.sin(q.t * 4 + q.r) * 0.6;
      c.fillStyle = q.col; c.save(); c.translate(q.x, q.y); c.rotate(q.t * 5 + q.r); c.fillRect(-3, -2, 6, 4); c.restore();
    }
    this.confetti = this.confetti.filter((q) => q.y < G.h + 20);
    c.restore();
    // Texte
    for (const tx of this.texts) {
      tx.t += dt;
      const a = tx.big ? Math.min(1, (1.6 - tx.t) * 2) : 1 - tx.t / 0.9;
      const sc = tx.big ? 1 + Math.max(0, 0.25 - tx.t) * 2 : 1;
      c.save(); c.globalAlpha = Math.max(0, a);
      c.translate(tx.x, tx.y - (tx.big ? 0 : tx.t * 50)); c.scale(sc, sc);
      c.font = tx.big ? `${Math.round(G.h * 0.13)}px Bebas, Impact, sans-serif` : `${Math.round(G.h * 0.07)}px Bebas, Impact, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.strokeStyle = 'rgba(10,6,20,.9)'; c.lineWidth = tx.big ? 8 : 5; c.strokeText(tx.text, 0, 0);
      c.fillStyle = tx.col; c.fillText(tx.text, 0, 0);
      c.restore();
    }
    this.texts = this.texts.filter((tx) => tx.t < (tx.big ? 1.6 : 0.9));
    if (this.flash > 0) { c.fillStyle = `rgba(255,255,255,${this.flash})`; c.fillRect(0, 0, G.w, G.h); this.flash = Math.max(0, this.flash - dt * 4); }
    this.ropeWob = (this.ropeWob || 0) * Math.pow(0.02, dt);
  }
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

/* ---------------- Match-Regie: spielt Simulations-Ereignisse als Wrestling-Show ab ---------------- */
const NOOP = () => {};
const PI = Math.PI;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
export class Director {
  constructor(scene, sfx) { this.S = scene; this.sfx = sfx || {}; this.t = 0; this.done = true; this.speed = 1; this.acts = []; this.timers = []; }
  sx(n, ...a) { (this.sfx[n] || NOOP)(...a); }
  later(sec, fn) { this.timers.push({ t: this.t + sec, fn }); }
  play(res, A, B, opts = {}) {
    const S = this.S, G = S.geo();
    S.setFighters(A, B);
    for (const [f, side] of [[S.A, 'a'], [S.B, 'b']]) { f.side = side; f.down = 0; f.trot = 0; f.tlift = 0; f.seq = null; f.ctl = 0; f.home = f.dir; }
    S.A.max = A.st.hp; S.B.max = B.st.hp; S.A.hpv = A.st.hp; S.B.hpv = B.st.hp;
    this.res = res; this.ev = res.events.slice(); this.t = -1.1; this.done = false; this.onEnd = opts.onEnd; this.opts = opts;
    this.acts = []; this.timers = []; this.busy = 0; this.lock = 0; this.nHit = 0; this.fin = null;
    S.ref.pose = 'stand'; S.ref.slap = 0;
    S.hype = 0.35 + (opts.title ? 0.4 : 0);
    S.popText(opts.title ? 'TITELKAMPF!' : 'DING DING!', G.cx, G.h * 0.3, opts.title ? '#ffd23f' : '#ffffff', true);
    this.sx('bell');
    this.onHp && this.onHp(1, 1);
  }
  // ---------- Hilfen ----------
  seq(f, steps) { f.seq = steps.slice(); f.seqT = 0; }
  lieLift(f) { return -45 * this.S.geo().s * ((f.look && f.look.size) || 1); }
  layDown(f) { f.upTok = (f.upTok || 0) + 1; f.down = 1; f.seq = null; this.S.posed(f, 'lie', 0.15); f.trot = -PI / 2; f.tlift = this.lieLift(f); f.tk = 9; }
  getUp(f, delay = 0.6) {
    const tok = (f.upTok = (f.upTok || 0) + 1);
    this.later(delay, () => {
      if (this.fin || !f.down || f.upTok !== tok) return;
      f.trot = 0; f.tlift = 0; f.tk = 7; f.dir = f.home;
      this.S.posed(f, 'kneel', 0.25);
      this.later(0.35, () => { if (!this.fin) { f.down = 0; this.S.posed(f, 'guard', 0.3); } });
    });
  }
  head(f) { const G = this.S.geo(); return { x: f.x, y: G.mat - 132 * G.s - (f.lift > 0 ? f.lift : 0) }; }
  base(f) {
    const G = this.S.geo(), gap = G.ringW * 0.3;
    const sway = Math.sin(this.t * 1.1 + (f.side === 'b' ? 2 : 0)) * G.ringW * 0.012;
    return (f.side === 'a' ? G.cx - gap / 2 : G.cx + gap / 2) + sway;
  }
  // ---------- Takt ----------
  update(dt) {
    const S = this.S; if (!S.A || this.done) return;
    dt *= this.speed;
    this.t += dt;
    const G = S.geo();
    for (const f of [S.A, S.B]) {
      if (!this.lock && !f.ctl) f.x += (this.base(f) - f.x) * Math.min(1, dt * (f.down ? 1.5 : 4));
      if (!f.ctl) {
        f.rot = (f.rot || 0) + ((f.trot || 0) - (f.rot || 0)) * Math.min(1, dt * (f.tk || 8));
        f.lift = (f.lift || 0) + ((f.tlift || 0) - (f.lift || 0)) * Math.min(1, dt * (f.tk || 8));
      }
      if (f.seq && f.seq.length) {
        f.seqT -= dt;
        if (f.seqT <= 0) { const st = f.seq.shift(); S.posed(f, st.p, st.d ?? 0.1); f.seqT = st.w ?? 0.15; st.fn && st.fn(); }
      }
    }
    // Ringrichter
    const R = S.ref;
    if (R.pose === 'stand') R.x += ((G.cx + G.ringW * 0.25 + Math.sin(this.t * 0.7) * G.ringW * 0.03) - R.x) * Math.min(1, dt * 2);
    else if (R.tx != null) R.x += (R.tx - R.x) * Math.min(1, dt * 5);
    // Zeitgeber + Aktionen
    for (let i = this.timers.length - 1; i >= 0; i--) if (this.timers[i].t <= this.t) { const tm = this.timers.splice(i, 1)[0]; tm.fn(); }
    for (let i = this.acts.length - 1; i >= 0; i--) if (this.acts[i](dt)) this.acts.splice(i, 1);
    if (!this.fin) {
      while (this.ev.length && this.ev[0].t <= this.t) this.handle(this.ev.shift());
      if (!this.ev.length && this.t > (this.res.time || 0) + 0.5 && !this.busy) this.finish();
    } else if (this.fin(dt)) this.end();
  }
  // ---------- Ereignisse ----------
  handle(e) {
    const S = this.S;
    const att = e.s === 'a' ? S.A : S.B, def = e.s === 'a' ? S.B : S.A;
    const H = this.head(def);
    if (e.k === 'miss') {
      if (!this.busy && !att.down && !def.down) {
        this.seq(att, [{ p: 'punch', d: 0.08, w: 0.25 }, { p: 'guard', d: 0.25 }]);
        this.seq(def, [{ p: 'dodge', d: 0.1, w: 0.35 }, { p: 'guard', d: 0.25 }]);
      }
      S.popText('AUSGEWICHEN!', H.x, H.y - 18, '#9ad7ff'); this.sx('whoosh');
      return;
    }
    if (e.k === 'pet') {
      S.popText(`${e.l}! −${shortN(e.d)}`, H.x, H.y - 30, '#ffd23f');
      if (e.id) S.spawnPet(e.id, e.s, H.x, H.y + 36 * S.geo().s); else S.burst(H.x, H.y + 30, '#ffd23f', 8);
      this.sx('pet'); this.onPet && this.onPet(e.s, e.id);
    } else if (e.k === 'move') {
      S.popText(e.l.toUpperCase() + '!', S.geo().cx, S.geo().h * 0.24, '#ff4fa3', true);
      S.hype = Math.min(1, S.hype + 0.15);
      if (this.busy || att.down) { S.burst(H.x, H.y, '#ff4fa3', 12); S.shake = 0.6; this.sx('slam'); }
      else this.move(e.l, att, def, e);
      S.popText('−' + shortN(e.d), H.x, H.y - 10, '#ffffff');
    } else this.strike(e, att, def, H);
    def.hpv = e.hp;
    this.onHp && this.onHp(S.A.hpv / S.A.max, S.B.hpv / S.B.max);
  }
  strike(e, att, def, H) {
    const S = this.S, G = S.geo();
    const crit = !!e.c;
    S.popText((crit ? 'KRIT! ' : '') + '−' + shortN(e.d), H.x, H.y - 10, crit ? '#ffd23f' : e.k === 'combo' ? '#9ad7ff' : '#ffffff');
    const fx = () => { S.burst(H.x - def.dir * 10, H.y + 18, crit ? '#ffd23f' : '#ffffff', crit ? 12 : 5); if (crit) S.shake = 0.45; this.sx('hit', crit); };
    if (this.busy || att.down) { fx(); return; }
    if (def.down) { // Gegner liegt: Stampfer
      this.seq(att, [{ p: 'kick', d: 0.1, w: 0.2, fn: fx }, { p: 'guard', d: 0.25 }]);
      return;
    }
    this.nHit++;
    // ab und zu: Lock-up (Kragen-und-Ellbogen-Griff) vor dem Schlag
    if (this.nHit % 7 === 4 && e.k === 'hit') {
      this.busy = 1; this.lock = 1;
      S.posed(att, 'grab', 0.15); S.posed(def, 'grab', 0.15);
      let k = 0; const mid = (att.x + def.x) / 2, push = (Math.random() < 0.5 ? -1 : 1) * G.ringW * 0.03;
      this.acts.push((dt) => {
        k += dt;
        const c = mid + push * Math.sin(clamp01(k / 0.7) * PI);
        att.x += (c - att.dir * 26 * G.s - att.x) * Math.min(1, dt * 10); def.x += (c - def.dir * 26 * G.s - def.x) * Math.min(1, dt * 10);
        if (k > 0.75 && !this._lk) { this._lk = 1; S.posed(att, 'elbow', 0.07); S.posed(def, 'hurt', 0.06); fx(); def.x -= def.dir * 14; }
        if (k > 1.05) { this._lk = 0; this.busy = 0; this.lock = 0; S.posed(att, 'guard', 0.25); S.posed(def, 'guard', 0.3); return true; }
        return false;
      });
      return;
    }
    const kinds = e.k === 'combo' ? ['elbow', 'kick'] : ['smash', 'chop', 'chop', 'kick', 'elbow', 'punch'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const react = () => { this.seq(def, [{ p: 'hurt', d: 0.06, w: 0.28 }, { p: 'guard', d: 0.28 }]); def.x -= def.dir * (crit ? 16 : 8); def.face = 'hurt'; setTimeout(() => { def.face = null; }, 260); fx(); };
    if (kind === 'chop') {
      this.seq(att, [{ p: 'chopup', d: 0.1, w: 0.12 }, { p: 'chop', d: 0.06, w: 0.24, fn: () => { react(); if (Math.random() < 0.3) S.popText('WOOO!', G.cx + (Math.random() - 0.5) * G.ringW * 0.5, G.h * 0.36, '#ffffff'); } }, { p: 'guard', d: 0.25 }]);
    } else {
      this.seq(att, [{ p: kind, d: 0.08, w: 0.24, fn: react }, { p: 'guard', d: 0.25 }]);
    }
  }
  // ---------- Spezialmoves ----------
  move(name, a, d, e) {
    const S = this.S, G = S.geo(), s = G.s, dir = a.dir;
    const n = name.toLowerCase();
    const impact = (big = 1) => { S.shake = big; S.burst(d.x, G.mat - 8, '#ffffff', 18); S.ropeWob = 6 * big; this.sx('slam'); S.hype = Math.min(1, S.hype + 0.1); };
    let k = 0; this.busy = 1; this.lock = 1; a.seq = null; d.seq = null; a.ctl = 1; d.ctl = 1;
    let pre = d.down ? 0.4 : 0; const r0 = d.rot || 0, l0 = d.lift || 0; d.upTok = (d.upTok || 0) + 1; if (pre) { d.down = 0; S.posed(d, 'kneel', 0.15); }
    const x0 = a.x;
    const done = (getUpDelay = 0.7) => {
      this.busy = 0; this.lock = 0; a.ctl = 0; d.ctl = 0; a._f = 0; d._f = 0;
      if (!a.down) S.posed(a, 'guard', 0.25);
      if (d.down && e.hp > 0) this.getUp(d, getUpDelay);
    };
    const settleLie = (f) => { f.down = 1; f.rot = -PI / 2; f.lift = this.lieLift(f); f.trot = f.rot; f.tlift = f.lift; S.posed(f, 'lie', 0.1); };
    let run;
    if (n.includes('clothes')) {
      // Anlauf aus den Seilen + Lariat
      const ropeX = a.side === 'a' ? G.left + G.inset * 0.7 + 20 : G.right - G.inset * 0.7 - 20;
      run = (dt) => {
        k += dt;
        if (k < 0.42) { a.dir = -dir; a.x += (ropeX - a.x) * Math.min(1, dt * 7); S.posed(a, Math.floor(k * 9) % 2 ? 'run' : 'run2', 0.06); }
        else if (k < 0.5) { if (!a._f) { a._f = 1; S.ropeWob = 7; this.sx('whoosh'); } a.dir = dir; }
        else if (k < 0.78) { a.x += (d.x - dir * 40 * s - a.x) * Math.min(1, dt * 9); S.posed(a, Math.floor(k * 9) % 2 ? 'run' : 'run2', 0.06); }
        else if (!d._f) { d._f = 1; S.posed(a, 'punch', 0.05); S.posed(d, 'hurt', 0.04); impact(0.9); }
        if (d._f) { const u = clamp01((k - 0.78) / 0.25); d.rot = -PI / 2 * u; d.lift = Math.sin(u * PI) * 30 * s + this.lieLift(d) * u; if (u >= 1) settleLie(d); }
        if (k > 1.35) { done(0.5); return true; }
        return false;
      };
    } else if (n.includes('spear')) {
      run = (dt) => {
        k += dt;
        if (k < 0.3) { S.posed(a, 'spear', 0.12); a.x += (x0 - dir * 30 * s - a.x) * Math.min(1, dt * 8); }
        else if (k < 0.55) { a.x += (d.x - dir * 30 * s - a.x) * Math.min(1, dt * 14); }
        else if (!d._f) { d._f = 1; impact(1); }
        if (d._f) { const u = clamp01((k - 0.55) / 0.22); d.x += dir * 50 * s * dt * 4 * (1 - u); d.rot = -PI / 2 * u; d.lift = this.lieLift(d) * u; if (u >= 1) settleLie(d); if (k > 0.8) S.posed(a, 'kneel', 0.2); }
        if (k > 1.4) { done(0.5); return true; }
        return false;
      };
    } else if (n.includes('dropkick')) {
      run = (dt) => {
        k += dt;
        if (k < 0.3) { a.x += (d.x - dir * 95 * s - a.x) * Math.min(1, dt * 8); S.posed(a, Math.floor(k * 9) % 2 ? 'run' : 'run2', 0.06); }
        else if (k < 0.62) { const u = (k - 0.3) / 0.32; a.lift = Math.sin(u * PI) * 60 * s; a.x += (d.x - dir * 55 * s - a.x) * Math.min(1, dt * 8); S.posed(a, u < 0.3 ? 'jump' : 'dropkick', 0.08); if (u > 0.55 && !d._f) { d._f = 1; impact(0.8); } }
        else if (!a._f) { a._f = 1; a.lift = 0; settleLie(a); }
        if (d._f) { const u = clamp01((k - 0.5) / 0.3); d.x += dir * 70 * s * dt * 3 * (1 - u); d.rot = -PI / 2 * u; d.lift = this.lieLift(d) * u; if (u >= 1) settleLie(d); }
        if (k > 1.2) { a.ctl = 0; this.getUp(a, 0.05); done(0.55); return true; }
        return false;
      };
    } else if (n.includes('power')) {
      run = (dt) => {
        k += dt;
        if (k < 0.3) { S.posed(d, 'bent', 0.12); S.posed(a, 'grab', 0.12); d.x += (a.x + dir * 34 * s - d.x) * Math.min(1, dt * 10); }
        else if (k < 0.7) { const u = (k - 0.3) / 0.4; S.posed(a, 'lift', 0.15); d.x += (a.x + dir * 6 * s - d.x) * Math.min(1, dt * 8); d.lift = u * 92 * s; d.rot = -PI / 2 * u; S.posed(d, 'lie', 0.2); }
        else if (k < 0.95) { d.lift = 92 * s + Math.sin(k * 30) * 1.5; }
        else if (k < 1.12) { const u = (k - 0.95) / 0.17; d.x += (a.x + dir * 62 * s - d.x) * Math.min(1, dt * 16); d.lift = 92 * s * (1 - u) + this.lieLift(d) * u; S.posed(a, 'kneel', 0.1); }
        else if (!d._f) { d._f = 1; settleLie(d); impact(1.2); }
        if (k > 1.75) { done(0.8); return true; }
        return false;
      };
    } else if (n.includes('choke')) {
      run = (dt) => {
        k += dt;
        if (k < 0.2) { S.posed(a, 'choke', 0.12); d.x += (a.x + dir * 42 * s - d.x) * Math.min(1, dt * 10); S.posed(d, 'hurt', 0.1); }
        else if (k < 0.6) { const u = (k - 0.2) / 0.4; d.lift = u * 78 * s; }
        else if (k < 0.82) { d.lift = 78 * s + Math.sin(k * 26) * 2; }
        else if (k < 0.97) { const u = (k - 0.82) / 0.15; d.lift = 78 * s * (1 - u) + this.lieLift(d) * u; d.rot = -PI / 2 * u; S.posed(a, 'smash', 0.08); }
        else if (!d._f) { d._f = 1; settleLie(d); impact(1.1); }
        if (k > 1.6) { done(0.8); return true; }
        return false;
      };
    } else if (n.includes('moon')) {
      // erst umhauen, dann auf die Ecke und Rückwärtssalto
      const cornerX = a.side === 'a' ? G.left + G.ringW * 0.07 : G.right - G.ringW * 0.07, top = 58 * s;
      run = (dt) => {
        k += dt;
        if (k < 0.2) { S.posed(a, 'elbow', 0.07); if (!d._f) { d._f = 1; S.burst(d.x, G.mat - 100 * s, '#ffffff', 6); this.sx('hit'); } const u = clamp01(k / 0.2); d.rot = -PI / 2 * u; d.lift = this.lieLift(d) * u; }
        else if (k < 0.75) { if (d._f === 1) { d._f = 2; settleLie(d); } a.dir = -dir; a.x += (cornerX - a.x) * Math.min(1, dt * 6); S.posed(a, Math.floor(k * 9) % 2 ? 'run' : 'run2', 0.06); }
        else if (k < 1.05) { a.lift += (top - a.lift) * Math.min(1, dt * 12); S.posed(a, 'kneel', 0.12); if (!a._f) { a._f = 1; S.hype = 1; S.popText('AUF DIE ECKE!', G.cx, G.h * 0.36, '#ffffff'); } }
        else if (k < 1.55) { const u = (k - 1.05) / 0.5; S.posed(a, 'flip', 0.08); a.x = cornerX + (d.x - cornerX) * u; a.lift = top * (1 - u) + Math.sin(u * PI) * 80 * s + this.lieLift(a) * u; a.rot = -2 * PI * u - PI / 2 * u; }
        else if (a._f === 1) { a._f = 2; settleLie(a); a.rot = -PI / 2; impact(1.2); }
        if (k > 2.0) { a.ctl = 0; this.getUp(a, 0.05); done(0.9); return true; }
        return false;
      };
    } else {
      // German Suplex: über den eigenen Kopf, Gegner rollt danach weg
      const R = 34 * s, side0 = this.base(d);
      run = (dt) => {
        k += dt;
        if (k < 0.25) { S.posed(a, 'grab', 0.12); S.posed(d, 'hurt', 0.1); d.x += (a.x + dir * R - d.x) * Math.min(1, dt * 12); }
        else if (k < 0.78) { const u = (k - 0.25) / 0.53, ph = ease(u) * PI; S.posed(a, u < 0.4 ? 'lift' : 'bridge', 0.12); d.x = a.x + dir * R * Math.cos(ph); d.lift = Math.sin(ph) * 82 * s; d.rot = ph; }
        else if (k < 0.92) { if (!d._f) { d._f = 1; impact(1); } const u = (k - 0.78) / 0.14; d.rot = PI + PI / 2 * u; d.lift = this.lieLift(d) * u; S.posed(d, 'lie', 0.1); }
        else if (k < 1.35) { if (k > 1.05) S.posed(a, 'guard', 0.2); const u = (k - 0.92) / 0.43; d.rot = 1.5 * PI + 2 * PI * u; d.x += (side0 - d.x) * Math.min(1, dt * 6); }
        else { d.rot = -PI / 2; settleLie(d); done(0.4); return true; }
        return false;
      };
    }
    const main = run;
    this.acts.push((dt) => {
      if (pre > 0) { // Gegner liegt noch: erst hochziehen
        pre -= dt; const u = clamp01(1 - pre / 0.4);
        d.rot = r0 * (1 - u); d.lift = l0 * (1 - u); a.x += (d.x - dir * 50 * s - a.x) * Math.min(1, dt * 6);
        S.posed(a, 'grab', 0.15); if (u > 0.5) S.posed(d, 'hurt', 0.12);
        return false;
      }
      return main(dt);
    });
  }
  // ---------- Ende: Pin, Aufgabe oder Wertung ----------
  finish() {
    const S = this.S, G = S.geo(), res = this.res;
    const W = res.win === 'a' ? S.A : S.B, Lz = res.win === 'a' ? S.B : S.A;
    for (const f of [W, Lz]) { f.seq = null; f.ctl = 0; }
    if (W.down) { W.down = 0; W.trot = 0; W.tlift = 0; W.dir = W.home; S.posed(W, 'guard', 0.2); }
    W.dir = W.home; Lz.dir = Lz.home;
    let k = 0, counted = 0; const R = S.ref;
    this.lock = 1;
    const raise = () => { this.sx('bell'); S.posed(W, 'win', 0.35); R.pose = 'raise'; R.tx = W.x - W.dir * 78 * G.s; R.dir = W.dir; S.hype = 1; };
    this.fin = (dt) => {
      k += dt;
      if (res.method === 'decision') {
        if (!this._d) { this._d = 1; S.popText('ZEITLIMIT!', G.cx, G.h * 0.26, '#ffd23f', true); S.posed(Lz, 'hurt', 0.2); R.pose = 'stand'; }
        if (k > 1.2 && !this._raised) { this._raised = 1; raise(); S.popText('SIEG NACH WERTUNG', G.cx, G.h * 0.4, '#ffffff'); }
        if (k > 1.6) S.posed(W, Math.floor(k * 1.4) % 2 ? 'win' : 'taunt', 0.25);
        return k > 2.6;
      }
      if (!Lz.down && !this._fall) { this._fall = 1; S.posed(Lz, 'hurt', 0.08); this.later(0.25, () => this.layDown(Lz)); }
      if (res.method === 'submit') {
        if (k > 0.7 && !this._hold) { this._hold = 1; Lz.trot = -0.25; Lz.tlift = 0; S.posed(Lz, 'kneel', 0.2); W.ctl = 1; W.x = Lz.x - Lz.dir * 28 * G.s; W.dir = Lz.dir; S.posed(W, 'grab', 0.25); S.popText('AUFGABEGRIFF!', G.cx, G.h * 0.26, '#ff4fa3', true); R.pose = 'stand'; }
        if (this._hold && k < 1.9) { const ph = Math.floor(k * 7) % 2; if (ph !== this._tp) { this._tp = ph; S.posed(Lz, ph ? 'tap' : 'kneel', 0.06); } }
        if (k > 1.7 && !this._tap) { this._tap = 1; S.popText('TAP OUT!', G.cx, G.h * 0.4, '#ffd23f', true); this.sx('slam'); }
        if (k > 2.3 && !this._raised) { this._raised = 1; W.ctl = 0; W.dir = W.home; W.x = this.base(W); layDownSoft(Lz, this); raise(); }
        if (k > 2.6) S.posed(W, Math.floor(k * 1.4) % 2 ? 'win' : 'taunt', 0.25);
        return k > 3.7;
      }
      // Pin: Cover (Sieger liegt quer auf dem Gegner), Ringrichter zählt mit Mattenschlägen – manchmal Kickout bei 2!
      if (this._kick == null) this._kick = Math.random() < 0.38 ? 1 : 0;
      const T0 = this._kick ? 2.6 : 0; // Zeitversatz durch den Kickout
      const cover = () => { W.ctl = 1; W.x = Lz.x + W.dir * 4 * G.s; W.rot = PI / 2 * 0.92; W.lift = this.lieLift(W) + 20 * G.s; S.posed(W, 'lie', 0.2); R.pose = 'count'; R.tx = Lz.x - Lz.dir * 70 * G.s; R.dir = -Lz.dir; };
      const uncover = () => { W.rot = 0; W.lift = 0; W.ctl = 0; W.x = Lz.x - W.dir * 70 * G.s; S.posed(W, 'guard', 0.2); R.pose = 'stand'; };
      const slap = (n, t) => { if (counted < n && k > t) { counted = n; R.slap = 1; setTimeout(() => { R.slap = 0; }, 140); S.popText(String(n), G.cx, G.h * 0.3, n === 3 ? '#ffd23f' : '#ffffff', true); this.sx('count', n); if (n === 3) S.hype = 1; } };
      if (k > 0.7 && !this._cover) { this._cover = 1; cover(); }
      if (this._kick) {
        if (this._cover === 1) { slap(1, 1.15); slap(2, 1.75); }
        if (k > 2.15 && this._cover === 1) { this._cover = 2; counted = 0; uncover(); Lz.rot = -PI / 2 + 0.5; S.popText('KICKOUT!', G.cx, G.h * 0.36, '#2fd3ff', true); S.hype = 1; S.shake = 0.5; this.sx('whoosh'); }
        if (k > 2.45 && k < 2.6) Lz.rot = -PI / 2;
        if (k > 2.6 && this._cover === 2) { this._cover = 3; S.posed(W, 'taunt', 0.2); S.popText('NOCHMAL!', G.cx, G.h * 0.26, '#ff4fa3', true); }
        if (k > 3.1 && this._cover === 3) { this._cover = 4; S.shake = 0.8; S.burst(Lz.x, G.mat - 8, '#ffffff', 14); this.sx('slam'); S.posed(W, 'smash', 0.08); }
        if (k > 3.35 && this._cover === 4) { this._cover = 5; cover(); }
      }
      if (!this._kick || this._cover >= 5) { slap(1, 1.15 + T0 + (this._kick ? 0.1 : 0)); slap(2, 1.75 + T0 + (this._kick ? 0.1 : 0)); slap(3, 2.35 + T0 + (this._kick ? 0.1 : 0)); }
      if (counted >= 3 && k > 2.75 + T0 && !this._raised) { this._raised = 1; W.ctl = 0; W.rot = 0; W.lift = 0; W.x = this.base(W); raise(); }
      if (k > 3.1 + T0) S.posed(W, Math.floor(k * 1.4) % 2 ? 'win' : 'taunt', 0.25);
      return k > 4.0 + T0;
    };
  }
  end() {
    if (this.done) return; this.done = true;
    this._raised = this._cover = this._fall = this._hold = this._tap = this._d = 0; this._kick = null;
    const S = this.S; S.hype = 0.35; S.ref.pose = 'stand'; S.ref.tx = null; S.ref.slap = 0;
    this.fin = null; this.acts = []; this.timers = []; this.lock = 0; this.busy = 0;
    this.onEnd && this.onEnd(this.res);
  }
}
function layDownSoft(f, D) { if (!f.down) D.layDown(f); }
export function shortN(n) {
  n = Math.round(n);
  if (n < 1000) return String(n);
  const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx']; let i = 0;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? n.toFixed(0) : n.toFixed(1)).replace('.', ',') + u[i];
}
export { POSES };
