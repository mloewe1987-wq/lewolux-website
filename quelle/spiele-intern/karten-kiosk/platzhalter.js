// Platzhalter-Bilder im Knet-Look (SVG). Werden nur benutzt, solange die echte .webp-Datei fehlt.
const FILTER = `<filter id="c" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="4" result="b"/><feDiffuseLighting in="b" surfaceScale="5" diffuseConstant="1.18" lighting-color="#fff6e6" result="l"><feDistantLight azimuth="235" elevation="56"/></feDiffuseLighting><feComposite in="d" in2="l" operator="arithmetic" k1="1.02" result="m"/><feSpecularLighting in="b" surfaceScale="4" specularConstant=".4" specularExponent="16" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting><feComposite in="s" in2="d" operator="in" result="s2"/><feComposite in="m" in2="s2" operator="arithmetic" k2="1" k3=".6"/></filter>`;
const svg = (b, h, inhalt, defs = '') => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${h}" viewBox="0 0 ${b} ${h}"><defs>${FILTER}${defs}</defs>${inhalt}</svg>`);
const k = (...x) => x.map(s => `<g filter="url(#c)">${s}</g>`).join('');
const rect = (x, y, b, h, r, f) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${r}" fill="${f}"/>`;
const kreis = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const ell = (x, y, a, b, f, d = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" transform="rotate(${d} ${x} ${y})"/>`;
const linie = (d, f, w) => `<path d="${d}" stroke="${f}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const pfad = (d, f) => `<path d="${d}" fill="${f}" stroke="${f}" stroke-width="4" stroke-linejoin="round"/>`;
export function sternPfad(x, y, r, i = 0.48) { let d = ''; for (let n = 0; n < 10; n++) { const q = n % 2 ? r * i : r, a = -Math.PI / 2 + n * Math.PI / 5; d += (n ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return d + 'Z'; }
const stern = (x, y, r, f) => pfad(sternPfad(x, y, r), f);
const ball = (x, y, r) => { let s = kreis(x, y, r, '#f4f1e8'), p = ''; const eck = (cx, cy, q) => { let d = ''; for (let n = 0; n < 5; n++) { const a = -Math.PI / 2 + n * Math.PI * .4; d += (n ? 'L' : 'M') + (cx + q * Math.cos(a)) + ' ' + (cy + q * Math.sin(a)); } return `<path d="${d}Z" fill="#33313a"/>`; }; p += eck(x, y, r * .34); for (let n = 0; n < 5; n++) { const a = -Math.PI / 2 + n * Math.PI * .4; p += linie(`M${x + r * .34 * Math.cos(a)} ${y + r * .34 * Math.sin(a)}L${x + r * .7 * Math.cos(a)} ${y + r * .7 * Math.sin(a)}`, '#33313a', r * .06) + kreis(x + r * .8 * Math.cos(a), y + r * .8 * Math.sin(a), r * .17, '#33313a'); } return k(s + p); };
const muenze = (x, y, r) => k(kreis(x, y, r, '#e8a81c')) + k(kreis(x, y, r * .76, '#ffcf3d')) + k(stern(x, y + r * .04, r * .46, '#e09a12'));
const holz = '#9a6238', holz2 = '#7a4a28', pappe = '#cfa673';

function figur({ haut = '#f2b890', haar = '#7a4a28', hemd = '#2f7fd6', hose = '#5a5348', schuh = '#d8483a', frisur = 0, arm = 0, kappe, schuerze, kiste }) {
  const auge = x => kreis(x, 88, 17, '#fffdf6') + kreis(x + 5, 90, 7.5, '#241c1c') + kreis(x + 8, 87, 2.4, '#fff');
  const arme = arm === 1 ? k(linie('M58 188Q30 168 24 128', hemd, 24), kreis(23, 116, 14, haut)) : k(linie('M60 186Q40 210 40 236', hemd, 24), kreis(40, 250, 14, haut));
  const haare = [
    ell(100, 48, 60, 30, haar) + kreis(58, 60, 18, haar) + kreis(80, 36, 20, haar) + kreis(108, 28, 22, haar) + kreis(138, 46, 20, haar),
    ell(100, 50, 62, 32, haar) + ell(42, 100, 16, 46, haar) + ell(158, 100, 16, 46, haar),
    pfad('M44 62L52 18L74 38L92 6L110 34L136 10L140 40L160 62Q100 34 44 62Z', haar),
    ell(100, 48, 60, 28, haar) + kreis(100, 14, 20, haar),
    ell(100, 50, 60, 28, haar) + kreis(30, 74, 21, haar) + kreis(170, 74, 21, haar),
  ][frisur % 5];
  return svg(200, 360,
    k(rect(64, 262, 30, 70, 12, hose), rect(106, 262, 30, 70, 12, hose), ell(74, 340, 28, 16, schuh), ell(126, 340, 28, 16, schuh)) +
    k(rect(56, 160, 88, 122, 34, hemd)) + (schuerze ? k(rect(68, 196, 64, 86, 16, schuerze) + linie('M74 200L70 168M126 200L130 168', schuerze, 9)) : k(kreis(100, 212, 15, '#fff4d8'))) +
    arme + (kiste ? k(rect(96, 196, 84, 62, 8, pappe), rect(96, 220, 84, 8, 2, '#e8cf9a')) : '') + k(linie('M142 186Q164 208 162 236', hemd, 24), kreis(162, 250, 14, haut)) +
    k(kreis(38, 98, 14, haut), kreis(162, 98, 14, haut), ell(100, 94, 64, 66, haut)) +
    k(haare) + (kappe ? k(pfad('M40 62Q46 8 100 8Q154 8 160 62Z', kappe), ell(140, 62, 48, 12, kappe)) : '') +
    k(auge(76), auge(122)) + k(ell(101, 112, 10, 8, '#e59a74')) +
    `<path d="M72 126Q100 158 128 126Q100 136 72 126Z" fill="#7a2323"/><path d="M82 131Q100 140 118 131L116 136Q100 144 84 136Z" fill="#fff"/>` + ell(60, 118, 10, 7, '#f08a7a88') + ell(142, 118, 10, 7, '#f08a7a88'));
}
const KUNDEN = [
  { hemd: '#2f7fd6', haar: '#c8703a', frisur: 0 }, { hemd: '#e0483a', haar: '#5a3420', frisur: 2, schuh: '#8a8a8a' },
  { hemd: '#f2c22e', haar: '#3a2a22', haut: '#b87a50', hose: '#2f62b0', frisur: 0, schuh: '#2f7fd6' }, { hemd: '#d8508a', haar: '#a05a2a', frisur: 1, hose: '#3a4a7a' },
  { hemd: '#3f9a4a', haar: '#f0c860', frisur: 4, hose: '#6a4a8a' }, { hemd: '#ef8a2f', haar: '#2a2020', haut: '#8a5638', frisur: 3, schuh: '#3f9a4a' },
  { hemd: '#8a5ad0', haar: '#e8b04a', frisur: 2, hose: '#3a5a4a', schuh: '#f2c22e' }, { hemd: '#38b0b0', haar: '#8a3a2a', haut: '#dba070', frisur: 1, hose: '#7a4a28' },
];
const RAHMEN = { 1: ['#c9a36a', '#a87e48'], 2: ['#4c97e0', '#2f6db4'], 3: ['#a35ce0', '#7a3cb4'], 4: ['#f5c234', '#cf9416'], 5: ['url(#rb)', '#ffffff'], 6: ['#6a3fc0', '#ffd84a'] };
export const RAHMENFARBE = { 1: '#c9a36a', 2: '#4c97e0', 3: '#a35ce0', 4: '#f5c234', 5: '#ff6fae', 6: '#ffe95a' };
const rb = `<linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0504a"/><stop offset=".2" stop-color="#f79a2e"/><stop offset=".4" stop-color="#f8da3a"/><stop offset=".6" stop-color="#4fbf55"/><stop offset=".8" stop-color="#3f8fe8"/><stop offset="1" stop-color="#a55ce6"/></linearGradient>`;

function deko(n) {
  const F = ['#e0483a', '#f2c22e', '#3f9a4a', '#2f7fd6'];
  if (n === 5) { let s = linie('M4 8Q380 46 756 8', '#f4ead2', 5), f = ''; for (let i = 0; i < 13; i++) { const x = 32 + i * 58, y = 10 + 19 * (1 - ((x - 380) / 376) ** 2); f += pfad(`M${x - 18} ${y}L${x + 18} ${y}L${x} ${y + 26}Z`, F[i % 4]); } return svg(760, 62, s + k(f)); }
  if (n === 4) return svg(172, 208, k(rect(80, 0, 12, 90, 4, '#4a3a34')) + k(kreis(86, 176, 24, '#ffe98a')) + k(pfad('M62 84H110Q162 116 164 166H8Q10 116 62 84Z', '#ef8a2f')));
  if (n === 1) return svg(170, 180, k(rect(6, 146, 158, 26, 8, holz)) + k(linie('M52 50Q18 50 30 82Q38 100 62 98M118 50Q152 50 140 82Q132 100 108 98', '#e8a81c', 11)) + k(pfad('M48 26H122Q122 108 85 110Q48 108 48 26Z', '#ffcf3d'), rect(76, 106, 18, 22, 4, '#e8a81c'), rect(56, 124, 58, 24, 6, holz2)) + k(stern(85, 62, 18, '#fff4c8')));
  if (n === 2) return svg(130, 290, k(rect(44, 40, 42, 180, 21, '#4fa04a'), linie('M34 104V130Q34 148 52 148', '#4fa04a', 24), linie('M98 78V108Q98 124 80 124', '#4fa04a', 24)) + k(kreis(65, 34, 15, '#f07ab0')) + k(kreis(56, 92, 9, '#fff') + kreis(76, 92, 9, '#fff')) + kreis(58, 93, 4, '#222') + kreis(78, 93, 4, '#222') + k(pfad('M26 206H104L94 284H36Z', '#d8703a'), rect(18, 196, 94, 22, 8, '#e88a50')));
  if (n === 3) return svg(120, 120, ball(60, 60, 54));
  return svg(840, 340, k(ell(420, 170, 412, 162, '#2f7fd6'), ell(420, 170, 356, 138, '#f4ead2'), ell(420, 170, 300, 114, '#e0483a')) + k(stern(420, 176, 84, '#f2c22e')));
}

export function pack(farbe, farbe2, symbol) {
  let z = ''; for (let i = 0; i < 12; i++) z += `L${14 + i * 17.6 + 8.8} ${i < 12 ? 4 : 0}L${14 + (i + 1) * 17.6} 14`;
  let z2 = ''; for (let i = 12; i > 0; i--) z2 += `L${14 + i * 17.6 - 8.8} 336L${14 + (i - 1) * 17.6} 326`;
  return svg(240, 340, k(`<path d="M14 14${z}L225 326${z2}Z" fill="${farbe}"/>`) + k(rect(16, 30, 208, 14, 4, farbe2), rect(16, 296, 208, 14, 4, farbe2)) + k(linie('M34 96L92 66M150 276L208 246', farbe2, 15)) + k(kreis(120, 172, 72, '#fff4dc')) + zeichen(symbol, 120, 172, 88));
}
const zeichen = (s, x, y, g) => `<text x="${x}" y="${y}" font-size="${g}" text-anchor="middle" dominant-baseline="central" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif" font-weight="700" fill="#4a2f17">${String(s).replace(/[<&]/g, '')}</text>`;

const scheibe = i => svg(240, 240, k(kreis(120, 120, 112, '#c99d68')) + k(kreis(120, 116, 98, '#dcb581')) + i);
const TEILE = {
  'shop/raum': () => svg(1080, 1920, `<rect width="1080" height="1920" fill="#c99a66"/>${Array.from({ length: 68 }, (_, i) => `<rect x="${i * 16}" width="7" height="800" fill="#b98955" opacity=".35"/>`).join('')}<rect y="752" width="1080" height="34" fill="#a87848"/><rect y="780" width="1080" height="1140" fill="#2f8a45"/>` + linie('M-20 860H1100M540 860V1920', '#e8f0dc', 10) + `<ellipse cx="540" cy="1330" rx="300" ry="190" fill="none" stroke="#e8f0dc" stroke-width="10"/>`),
  'shop/regal': () => svg(1140, 720, k(rect(6, 6, 1128, 708, 26, '#8a5630')) + k(rect(34, 34, 1072, 304, 14, '#b9824f'), rect(34, 382, 1072, 298, 14, '#b9824f')) + k(rect(14, 338, 1112, 40, 14, '#a5693a'), rect(14, 680, 1112, 36, 14, '#a5693a'))),
  'shop/kasse': () => svg(420, 300, k(rect(24, 120, 372, 174, 18, '#8a5632')) + k(rect(6, 100, 408, 42, 16, '#a86c3e')) + k(rect(40, 44, 130, 66, 14, '#d8cdb4'), rect(58, 14, 70, 34, 8, '#6b7a80')) + k(rect(56, 62, 98, 34, 6, '#efe7d2')) + [0, 1, 2, 3].map(i => kreis(72 + i * 22, 79, 7, ['#e0483a', '#f2c22e', '#3f9a4a', '#2f7fd6'][i])).join('') + k(stern(210, 220, 34, '#f2c22e'))),
  'shop/verkaeufer': () => figur({ haar: '#7a4a28', hemd: '#efe7d2', schuerze: '#3f9a4a', kappe: '#c9ad7c', arm: 1, haut: '#f2b890' }),
  'shop/helfer': () => figur({ haar: '#e8b04a', frisur: 2, hemd: '#ef8a2f', schuerze: '#2f7fd6', haut: '#dba070', kiste: 1 }),
  'shop/tisch': () => svg(400, 340, k(rect(176, 150, 48, 150, 14, holz2), ell(200, 314, 84, 20, holz2), ell(200, 130, 192, 70, '#a86c3e'), ell(200, 118, 192, 70, '#bd7e4c')) + k(...[[90, 104, -20, '#2f7fd6'], [150, 140, 12, '#e0483a'], [260, 100, -8, '#f2c22e'], [308, 126, 24, '#3f9a4a'], [208, 92, 6, '#a35ce0']].map(([x, y, d, f]) => `<rect x="${x - 26}" y="${y - 16}" width="52" height="34" rx="6" fill="${f}" stroke="#fff4dc" stroke-width="6" transform="rotate(${d} ${x} ${y})"/>`))),
  'shop/vitrine': () => svg(400, 450, k(rect(20, 330, 360, 116, 18, '#8a5632')) + k(rect(6, 306, 388, 42, 16, '#a86c3e')) + `<rect x="34" y="14" width="332" height="296" rx="10" fill="#dff3ff" opacity=".42"/><rect x="34" y="14" width="332" height="296" rx="10" fill="none" stroke="#f4fcff" stroke-width="9" opacity=".95"/><path d="M60 36L120 36L60 130Z" fill="#fff" opacity=".6"/>` + k(stern(200, 390, 30, '#f2c22e'))),
  'ui/muenze': () => svg(200, 200, muenze(100, 100, 92)),
  'ui/stern': () => svg(200, 200, k(stern(100, 106, 92, '#ffcf3d'))),
  'ui/geschenk': () => svg(200, 200, k(rect(24, 84, 152, 104, 12, '#e0483a'), rect(12, 58, 176, 42, 12, '#f0604a')) + k(rect(84, 58, 32, 130, 4, '#ffd84a')) + k(ell(70, 40, 32, 19, '#ffd84a', 24), ell(130, 40, 32, 19, '#ffd84a', -24))),
  'ui/knopf-pack': () => scheibe(`<g transform="translate(62 36) scale(.48) rotate(6 120 170)">${k(rect(14, 8, 212, 324, 14, '#2f7fd6'), rect(14, 34, 212, 18, 4, '#f2c22e'), rect(14, 288, 212, 18, 4, '#f2c22e')) + k(stern(120, 178, 78, '#f2c22e'))}</g>`),
  'ui/knopf-album': () => scheibe(k(rect(66, 48, 116, 144, 12, '#fff4dc'), rect(56, 44, 116, 144, 12, '#a83a2e'), rect(56, 44, 20, 144, 8, '#7a2820')) + ball(122, 112, 32)),
  'ui/knopf-hammer': () => scheibe(k(linie('M84 178L142 96', '#a5693a', 24)) + k(linie('M112 62L172 104', '#8a949c', 40)) + k(linie('M170 102L184 112', '#6b757c', 46))),
  'ui/hand': () => svg(200, 230, k(linie('M78 34V130', '#ffd9b0', 40), rect(58, 100, 122, 104, 42, '#ffd9b0')) + k(linie('M114 104V128M146 110V132', '#ffd9b0', 34)) + k(linie('M62 136Q28 118 28 146Q34 176 74 188', '#ffd9b0', 32)) + k(rect(68, 186, 104, 40, 14, '#2f7fd6'))),
  'ui/kartenruecken': () => svg(600, 816, k(rect(6, 6, 588, 804, 56, '#2f7fd6')) + k(rect(46, 46, 508, 724, 34, '#2f8a45')) + linie('M46 400H554', '#e8f0dc', 10) + `<circle cx="300" cy="400" r="190" fill="none" stroke="#e8f0dc" stroke-width="10"/>` + ball(300, 400, 128)),
};
/** Liefert das Platzhalter-Bild als Data-URL oder null (z. B. Kartenbilder). */
export function platzhalter(name, teams) {
  if (TEILE[name]) return TEILE[name]();
  let m;
  if ((m = name.match(/^shop\/kunde(\d)$/))) return figur(KUNDEN[(+m[1] - 1) % 8]);
  if ((m = name.match(/^shop\/deko(\d)$/))) return deko(+m[1]);
  if ((m = name.match(/^shop\/pack-(.+)$/))) { const t = teams.find(x => x.id === m[1]) || {}; return pack(t.farbe || '#2f7fd6', t.farbe2 || '#f2c22e', kurz(t)); }
  if ((m = name.match(/^ui\/rahmen(\d)$/))) {
    return svg(600, 816, k(`<path fill-rule="evenodd" d="M46 6H554Q594 6 594 46V770Q594 810 554 810H46Q6 810 6 770V46Q6 6 46 6ZM78 82V734H522V82Z" fill="${RAHMEN[m[1]][0]}"/>`), rb);
  }
  return null;
}
/** Team-Zeichen: Emoji aus den Daten, sonst Anfangsbuchstabe. */
export function kurz(t) { const s = String(t?.symbol ?? ''); return s && [...s].length <= 5 && /[^\w\s-]/.test(s) ? s : String(t?.name || '?')[0].toUpperCase(); }
