// Hilfsfunktionen: Zufall, Formatierung, Platzhalter, DOM
export const clamp = (min, max, x) => Math.max(min, Math.min(max, x));
export const round = Math.round;

export function hashStr(str, seed = 0) { // cyrb53
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
export function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Rng aus beliebigen Schlüsseln (gleiche Schlüssel = gleiche Folge)
export function rngFrom(...keys) { return mulberry32(hashStr(keys.join('|')) >>> 0); }
export const rint = (rng, a, b) => Math.floor(a + (b - a + 1) * rng());
export const rpick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export function rweighted(rng, arr, w = x => x.gewicht ?? 1) {
  const tot = arr.reduce((s, x) => s + Math.max(0, w(x)), 0); if (tot <= 0) return null;
  let r = rng() * tot; for (const x of arr) { r -= Math.max(0, w(x)); if (r <= 0) return x; } return arr[arr.length - 1];
}

// Platzhalter laut Regie-Handbuch 4.2
const G = {
  'er/sie': ['er', 'sie'], 'Er/Sie': ['Er', 'Sie'], 'ihn/sie': ['ihn', 'sie'], 'ihm/ihr': ['ihm', 'ihr'], 'sein/ihr': ['sein', 'ihr'], 'Sein/Ihr': ['Sein', 'Ihr'],
  'der/die': ['der', 'die'], 'Der/Die': ['Der', 'Die'], 'den/die': ['den', 'die'], 'dem/der': ['dem', 'der'], 'ein/eine': ['ein', 'eine'], 'einen/eine': ['einen', 'eine'], '/in': ['', 'in'],
};
export function fill(text, ctx = {}) {
  if (!text) return '';
  const w = ctx.geschlecht === 'w' ? 1 : 0;
  // Typografischer Apostroph im Spieltext (hat’s, Käpt’n, ’ne) – Testbericht 92 Nr. 26
  return String(text).replace(/(\p{L})'(?=\p{L}|[\s.,!?…“]|$)|(^|[\s„(])'(?=(ne|n|s|nen|nem|ner|nen)\b)/gu, (m, a, b) => (a || b || '') + '’').replace(/\{([^{}]+)\}/g, (m, k) => {
    if (k === 'name') return (ctx.name || 'du').replace(/„/g, '‚').replace(/“/g, '‘'); // im Satz in „…“ eingebettet
    if (k === 'NAME') return (ctx.name || 'du').toUpperCase();
    if (k.startsWith('g:')) { const [a, b] = k.slice(2).split('|'); return w ? b : a; }
    // Währung (Abnahme 96): {geld:200} → „200 €“ / „$ 200“, {waehrung} → „Euro“/„Kohle“/„Dollar“
    const wa = ctx.waehrung || { symbol: '₭', name: 'Kohle', position: 'nach' };
    if (k.startsWith('geld:')) { const n = (+k.slice(5)).toLocaleString('de-DE'); return wa.position === 'vor' ? wa.symbol + ' ' + n : n + ' ' + wa.symbol; }
    if (k === 'waehrung') return wa.name;
    if (G[k]) return G[k][w];
    if (ctx[k] != null) return ctx[k];
    return m;
  });
}

export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sv == null) continue; if (sk.startsWith('--')) e.style.setProperty(sk, sv); else e.style[sk] = sv; } } else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
export const pad2 = n => String(n).padStart(2, '0');
export function fmtDist(m) { return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'; }
export function fmtDauer(sm) { sm = Math.round(sm); if (sm < 60) return sm + ' Min'; const h = Math.floor(sm / 60), m = sm % 60; return h + ' Std' + (m ? ' ' + m + ' Min' : ''); }
export function fmtEcht(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + pad2(m) : m) + ':' + pad2(ss); }
export const sleep = ms => new Promise(r => setTimeout(r, ms));
