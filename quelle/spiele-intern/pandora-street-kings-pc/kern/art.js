// Platzhalter-Grafik als SVG (Comic-Look: dicke Konturen, Flächen, Raster). Später durch echte Bilder ersetzbar.
import { D } from './data.js';

const INK = '#141018';
export function carSVG(typId, farbe = 'rot', opt = {}) {
  const t = D.carType.get(typId); const col = D.farbe[farbe] || farbe; const form = t?.form || 'limousine';
  const shapes = {
    limousine: 'M14 62 L22 44 L60 40 L82 22 L150 22 L178 40 L214 46 L222 62 Z',
    kleinwagen: 'M24 62 L28 42 L60 38 L80 20 L140 20 L170 40 L196 46 L200 62 Z',
    kombi: 'M12 62 L18 42 L54 38 L76 20 L196 20 L206 40 L218 46 L222 62 Z',
    gelaende: 'M20 64 L22 34 L64 32 L74 12 L176 12 L184 34 L206 36 L210 64 Z',
    pickup: 'M10 62 L14 40 L60 38 L80 16 L128 16 L134 38 L222 38 L224 62 Z',
    transporter: 'M14 64 L16 30 L44 24 L60 8 L214 8 L218 64 Z',
    sport: 'M10 60 L20 48 L70 40 L98 26 L150 26 L186 42 L222 48 L226 60 Z',
  };
  const win = {
    limousine: 'M66 40 L86 26 L146 26 L170 40 Z', kleinwagen: 'M64 38 L84 24 L136 24 L162 38 Z', kombi: 'M60 38 L80 24 L190 24 L198 38 Z',
    gelaende: 'M70 32 L78 16 L172 16 L178 32 Z', pickup: 'M64 38 L84 20 L124 20 L128 38 Z', transporter: 'M48 26 L62 12 L90 12 L90 28 Z', sport: 'M76 40 L100 30 L148 30 L176 42 Z',
  };
  const wheels = form === 'transporter' ? [52, 180] : form === 'pickup' ? [52, 186] : [56, 176];
  const extra = form === 'transporter' ? `<text x="150" y="46" font-family="Bebas Neue,Impact" font-size="12" text-anchor="middle" fill="${INK}" opacity=".7">UMZÜGE OHNE FRAGEN</text>` : form === 'sport' ? `<path d="M196 40 L222 34 L224 40 Z" fill="${INK}"/>` : '';
  const rost = t?.klasse === 'schrott' ? `<circle cx="40" cy="54" r="5" fill="#8a4b1f" opacity=".6"/><circle cx="160" cy="50" r="4" fill="#8a4b1f" opacity=".5"/>` : '';
  return `<svg viewBox="0 0 236 86" class="carsvg" role="img" aria-label="${t ? t.marke + ' ' + t.name : 'Auto'}"><ellipse cx="118" cy="78" rx="110" ry="6" fill="#000" opacity=".25"/>
  <path d="${shapes[form]}" fill="${col}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <path d="${win[form]}" fill="#9fd7ff" stroke="${INK}" stroke-width="3"/><path d="M30 50 L210 50" stroke="#fff" stroke-width="3" opacity=".35"/>
  ${rost}${extra}
  ${wheels.map(x => `<circle cx="${x}" cy="64" r="15" fill="${INK}"/><circle cx="${x}" cy="64" r="6" fill="#c9c9c9"/>`).join('')}
  <rect x="${form === 'transporter' ? 210 : 214}" y="46" width="8" height="6" fill="#ffe27a" stroke="${INK}" stroke-width="2"/></svg>`;
}

const HAUT = ['#f3d2b5', '#e0b08a', '#c68c5e', '#9a6440', '#6b4229'];
const HAAR = ['#1d1a1a', '#5a3a1e', '#c9a14a', '#b23a1e', '#8a8a8a'];
export function avatarSVG(sp, opt = {}) {
  const st = sp.koerperstufe || 2, w = sp.geschlecht === 'w';
  const breite = [0, 30, 36, 44, 46, 58][st], arm = [0, 7, 8, 10, 13, 14][st], bauch = st === 5 ? 10 : st === 3 ? 4 : 0;
  const haut = HAUT[sp.aussehen?.haut ?? 1], haar = HAAR[sp.aussehen?.haar ?? 0];
  const top = sp.outfit?.oberkoerper === 'warnweste' ? '#ff8a1e' : sp.outfit?.oberkoerper === 'trainingsanzug' ? '#2b3f8f' : sp.outfit?.oberkoerper === 'kapuzenjacke' ? '#7b8088' : (w ? '#c2408f' : '#3d6fb5');
  const hose = sp.outfit?.oberkoerper === 'trainingsanzug' ? '#2b3f8f' : '#2a2f3a';
  const cx = 60, sh = breite / 2;
  const muetze = sp.outfit?.kopf === 'wollmuetze' ? `<path d="M44 24 Q60 4 76 24 Z" fill="#d8342c" stroke="${INK}" stroke-width="3"/>` : '';
  const haare = w ? `<path d="M42 30 Q42 8 60 8 Q80 8 78 30 L82 52 L72 46 L72 30 L48 30 L48 46 L38 52 Z" fill="${haar}" stroke="${INK}" stroke-width="3"/>` : `<path d="M44 26 Q46 8 60 8 Q76 8 76 26 L72 20 L48 20 Z" fill="${haar}" stroke="${INK}" stroke-width="3"/>`;
  return `<svg viewBox="0 0 120 230" class="avatarsvg" role="img" aria-label="Avatar ${opt.label || ''}">
  <ellipse cx="60" cy="222" rx="${sh + 8}" ry="6" fill="#000" opacity=".3"/>
  <path d="M${cx - sh + 6} 128 L${cx - sh + 2} 212 L${cx - 4} 212 L${cx} 150 L${cx + 4} 212 L${cx + sh - 2} 212 L${cx + sh - 6} 128 Z" fill="${hose}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M${cx - sh - 4} 214 h${sh} v8 h-${sh + 4} Z M${cx + 4} 214 h${sh} v8 h-${sh - 4} Z" fill="#eee" stroke="${INK}" stroke-width="3"/>
  <path d="M${cx - sh - arm} 70 Q${cx - sh - arm - 2} 110 ${cx - sh - arm + 2} 136 L${cx - sh + 2} 136 L${cx - sh + 4} 84 Z" fill="${haut}" stroke="${INK}" stroke-width="3"/>
  <path d="M${cx + sh + arm} 70 Q${cx + sh + arm + 2} 110 ${cx + sh + arm - 2} 136 L${cx + sh - 2} 136 L${cx + sh - 4} 84 Z" fill="${haut}" stroke="${INK}" stroke-width="3"/>
  <path d="M${cx - sh} 64 Q${cx} 56 ${cx + sh} 64 L${cx + sh + arm - 2} 96 L${cx + sh - 4} 96 Q${cx + sh + bauch} 116 ${cx + sh - 4} 132 L${cx - sh + 4} 132 Q${cx - sh - bauch} 116 ${cx - sh + 4} 96 L${cx - sh - arm + 2} 96 Z" fill="${top}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  ${sp.outfit?.oberkoerper === 'warnweste' ? `<path d="M${cx - sh + 6} 100 h${breite - 12}" stroke="#eef" stroke-width="5"/>` : ''}
  <rect x="54" y="46" width="12" height="14" fill="${haut}" stroke="${INK}" stroke-width="3"/>
  <ellipse cx="60" cy="32" rx="${st === 5 ? 19 : 16}" ry="20" fill="${haut}" stroke="${INK}" stroke-width="3"/>
  ${haare}${muetze}
  <circle cx="54" cy="32" r="2.5" fill="${INK}"/><circle cx="66" cy="32" r="2.5" fill="${INK}"/><path d="M54 42 Q60 45 66 41" stroke="${INK}" stroke-width="2.5" fill="none"/>
  </svg>`;
}

const ORT_FARBE = { imbiss: '#f2a33a', cafe: '#3a8fd8', bar: '#8b2d2d', motel: '#d8b24a', garage: '#6d6d6d', supermarkt: '#f2d04a', polizei: '#2c5aa0', herberge: '#e8e1d0', kleidung: '#b06cc4', faehre: '#2b7fb5', behoerde: '#888', markt: '#d96b3b', wohnung: '#79a6a0', kiosk: '#4b8b4b', lackiererei: '#e04fc0', sauna: '#9c6a3c', hehler: '#a35d2a', fitness: '#5b5b5b', park: '#4fa34f', spielhalle: '#c42d6b', arbeit: '#e08a2e', plattenbau: '#9aa3ad', sehenswuerdigkeit: '#e8e8e8', pizzeria: '#cf3b2b', krankenhaus: '#e9eef2', restaurant: '#e0603a', hotel: '#c79bea', friseur: '#ff8fb8', werkstatt: '#8a6a4a', autohaendler: '#36c0ff', bank: '#ffd23f', strassenort: '#bdb3cc', sonstiges: '#a99fc0' };
export const ortFarbe = typ => ORT_FARBE[typ] || '#999';
export const ORT_ICON = { imbiss: '🍔', cafe: '☕', bar: '🍺', motel: '🛏', garage: '🅿', supermarkt: '🛒', polizei: '🚓', herberge: '🛏', kleidung: '👕', faehre: '🚏', behoerde: '📜', markt: '🛍', wohnung: '🏠', kiosk: '🗞', lackiererei: '🎨', sauna: '♨', hehler: '💰', fitness: '🏋', park: '🌳', spielhalle: '🎰', arbeit: '🏗', plattenbau: '🏢', sehenswuerdigkeit: '👁', pizzeria: '🍕', krankenhaus: '✚' };
export const ORT_KUERZEL = { imbiss: 'IM', cafe: 'CA', bar: 'BA', motel: 'MO', garage: 'P', supermarkt: 'SU', polizei: 'PO', herberge: 'HE', kleidung: 'KL', faehre: 'FÄ', behoerde: 'ZO', markt: 'MA', wohnung: 'WO', kiosk: 'KI', lackiererei: 'LA', sauna: 'SA', hehler: 'HL', fitness: 'FI', park: 'PA', spielhalle: 'SP', arbeit: 'JOB', plattenbau: 'B17', sehenswuerdigkeit: '!', pizzeria: 'PZ', krankenhaus: '+', restaurant: 'RE', hotel: 'HO', friseur: 'FR', werkstatt: 'WS', autohaendler: 'AH', bank: 'BK', strassenort: '•', sonstiges: '?' };

// Ortsbild-Banner (Außen/Innen, Tag/Nacht)
export function ortSVG(ort, { nacht = false, abend = false, innen = false, wetter = 'sonnig', distrikt, schild = true } = {}) {
  const sky = nacht ? ['#0b1030', '#23215a'] : abend ? ['#f08a3a', '#6b2f7a'] : ['#67c3ff', '#d9f1ff'];
  const col = ort ? ortFarbe(ort.typ) : (distrikt === 'BET' ? '#9aa3ad' : '#b5693a');
  const name = ort ? ort.name : '';
  const schildName = schild ? name : '';
  const lit = nacht ? '#ffd65a' : '#2c3e66';
  let body;
  if (innen && ort) {
    body = `<rect width="400" height="130" fill="${nacht ? '#2a1d2a' : '#5a4636'}"/><rect y="96" width="400" height="34" fill="#3a2a20"/>
    <rect x="20" y="20" width="110" height="60" fill="${col}" stroke="${INK}" stroke-width="4"/><rect x="150" y="28" width="230" height="64" fill="#e8d7b0" stroke="${INK}" stroke-width="4"/>
    <text x="265" y="68" font-family="Bangers,Impact" font-size="22" text-anchor="middle" fill="${INK}">${esc(shortName(schildName))}</text>
    <circle cx="200" cy="12" r="8" fill="#ffe27a" stroke="${INK}" stroke-width="3"/>`;
  } else {
    const blds = [];
    const seed = [...(name || distrikt || 'x')].reduce((s, c) => s + c.charCodeAt(0), 0);
    for (let i = 0; i < 7; i++) { const w = 46 + (seed * (i + 3)) % 30, h = 40 + (seed * (i + 7)) % 60, x = i * 60 - 10; blds.push(`<rect x="${x}" y="${100 - h}" width="${w}" height="${h + 30}" fill="${nacht ? '#1d1b2e' : '#556'}" stroke="${INK}" stroke-width="3"/>`); for (let k = 0; k < 3; k++) blds.push(`<rect x="${x + 8 + k * 12}" y="${108 - h}" width="7" height="9" fill="${(seed + i + k) % 3 ? lit : '#444'}"/>`); }
    const haus = ort ? `<rect x="120" y="34" width="160" height="80" fill="${col}" stroke="${INK}" stroke-width="5"/><rect x="108" y="22" width="184" height="26" fill="${INK}"/>
      <text x="200" y="42" font-family="Bangers,Impact" font-size="19" text-anchor="middle" fill="${nacht ? '#ff5fd2' : '#ffe14d'}">${esc(shortName(schildName))}</text>
      <rect x="178" y="74" width="44" height="40" fill="#2b2230" stroke="${INK}" stroke-width="4"/><rect x="132" y="62" width="34" height="28" fill="${lit}" stroke="${INK}" stroke-width="3"/><rect x="234" y="62" width="34" height="28" fill="${lit}" stroke="${INK}" stroke-width="3"/>` : '';
    const wasser = distrikt === 'KAI' && !ort ? `<rect y="108" width="400" height="22" fill="#1e5d86"/><path d="M0 112 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#9fd7ff" stroke-width="3" fill="none"/><path d="M300 30 L300 100 M300 34 L370 34 L370 50" stroke="${INK}" stroke-width="5" fill="none"/>` : '';
    body = `<rect width="400" height="130" fill="url(#sky)"/>${nacht ? '<circle cx="350" cy="24" r="12" fill="#fff6c8"/>' : ['regen', 'gewitter', 'nebel', 'sturm'].includes(wetter) ? '' : '<circle cx="350" cy="26" r="16" fill="#ffe14d" stroke="' + INK + '" stroke-width="3"/>'}
    ${blds.join('')}<rect y="112" width="400" height="18" fill="${nacht ? '#22202a' : '#4a4a52'}"/>${haus}${wasser}`;
  }
  const regen = (wetter === 'regen' || wetter === 'gewitter') ? `<g stroke="#bfe3ff" stroke-width="2" opacity=".6">${Array.from({ length: 30 }, (_, i) => `<line x1="${(i * 37) % 400}" y1="${(i * 53) % 120}" x2="${(i * 37) % 400 - 6}" y2="${(i * 53) % 120 + 14}"/>`).join('')}</g>` : '';
  const nebel = wetter === 'nebel' ? '<rect width="400" height="130" fill="#dfe6ea" opacity=".55"/>' : '';
  return `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice" class="ortsvg"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
  <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="#000" opacity=".18"/></pattern></defs>${body}${regen}${nebel}<rect width="400" height="130" fill="url(#dots)"/></svg>`;
}
function shortName(n) { n = n.replace(/„|“/g, ''); return n.length > 22 ? n.slice(0, 21) + '…' : n; }
function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

// Kleine UI-Symbole (statt Emoji, damit überall gleich)
export const ICON = {
  herz: '<svg viewBox="0 0 24 24"><path d="M12 21 C4 14 2 10 4 6 C6 2 11 3 12 7 C13 3 18 2 20 6 C22 10 20 14 12 21Z" fill="#ff4b5c" stroke="#141018" stroke-width="2"/></svg>',
  stern: '<svg viewBox="0 0 24 24"><path d="M12 2 L15 9 L22 9 L16.5 13.5 L18.5 21 L12 16.5 L5.5 21 L7.5 13.5 L2 9 L9 9 Z" stroke="#141018" stroke-width="1.6"/></svg>',
  karte: '<svg viewBox="0 0 24 24"><path d="M3 6 L9 3 L15 6 L21 3 L21 18 L15 21 L9 18 L3 21 Z M9 3 L9 18 M15 6 L15 21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  handy: '<svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="18" r="1.3" fill="currentColor"/></svg>',
  garage: '<svg viewBox="0 0 24 24"><path d="M2 10 L12 3 L22 10 L22 21 L2 21 Z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M6 21 V13 H18 V21 M6 16 H18" stroke="currentColor" stroke-width="2"/></svg>',
  rucksack: '<svg viewBox="0 0 24 24"><path d="M6 8 Q6 4 12 4 Q18 4 18 8 L19 21 L5 21 Z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 4 Q9 1 12 1 Q15 1 15 4 M8 13 H16" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  menue: '<svg viewBox="0 0 24 24"><path d="M3 6 H21 M3 12 H21 M3 18 H21" stroke="currentColor" stroke-width="2.6"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 4 V20 M4 12 H20" stroke="currentColor" stroke-width="3"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M4 12 H20" stroke="currentColor" stroke-width="3"/></svg>',
  voll: '<svg viewBox="0 0 24 24"><path d="M3 9 V3 H9 M15 3 H21 V9 M21 15 V21 H15 M9 21 H3 V15" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
};
export const WETTER_ICON = {
  sonnig: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#ffd23f" stroke="#141018" stroke-width="1.6"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="#ffd23f" stroke-width="2"/></svg>',
  bewoelkt: '<svg viewBox="0 0 24 24"><path d="M6 18 Q2 18 3 14 Q4 10 8 11 Q9 6 14 7 Q19 7 19 12 Q23 13 21 17 Q20 18 18 18 Z" fill="#dfe6ea" stroke="#141018" stroke-width="1.6"/></svg>',
  regen: '<svg viewBox="0 0 24 24"><path d="M6 14 Q2 14 3 10 Q4 6 8 7 Q9 3 14 4 Q19 4 19 9 Q23 10 21 13 Q20 14 18 14 Z" fill="#b8c4cc" stroke="#141018" stroke-width="1.6"/><path d="M8 17 l-2 4 M13 17 l-2 4 M18 17 l-2 4" stroke="#36c0ff" stroke-width="2"/></svg>',
  gewitter: '<svg viewBox="0 0 24 24"><path d="M6 13 Q2 13 3 9 Q4 5 8 6 Q9 2 14 3 Q19 3 19 8 Q23 9 21 12 Q20 13 18 13 Z" fill="#7d8790" stroke="#141018" stroke-width="1.6"/><path d="M12 13 L9 18 H13 L10 23" stroke="#ffd23f" stroke-width="2.4" fill="none"/></svg>',
  nebel: '<svg viewBox="0 0 24 24"><path d="M3 8 H21 M2 12 H18 M5 16 H22 M3 20 H17" stroke="#dfe6ea" stroke-width="2.4"/></svg>',
  hitze: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#ff7a1e" stroke="#141018" stroke-width="1.6"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3" stroke="#ff7a1e" stroke-width="2.4"/></svg>',
};

// Symbol für Karte/Listen: Emoji je Ortstyp, sonst Kürzel (Abnahmetest 94: Kürzel waren kryptisch)
export const ortSymbol = typ => ORT_ICON[typ] || ORT_KUERZEL[typ] || '?';
