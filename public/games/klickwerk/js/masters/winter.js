// Master-Set der Serie „Winterzauber“: Weihnachtsdorf am Nordpol – Werkstatt des Weihnachtsmanns mit Innenausbau
// (Spielzeugwerkstatt mit Werkbänken und Förderband, Stube mit Kamin, Geschenkelager), Rentierstall, Schlitten, Weihnachtsbaum
import { V, fig } from '../kit.js';

export const MASTER = { id: 'winter-meister', n: 'Weihnachtsdorf am Nordpol', o: 'Master-Set · Werkstatt des Weihnachtsmanns', f: 'Rentiere sind die einzigen Hirsche, bei denen auch die Weibchen ein Geweih tragen. Im Winter werden ihre Hufe hart und scharf wie Schneeschuhe mit Spikes!', master: true, b() {
  const v = V(), W = 58, D = 38;
  /* ---------- Hilfen ---------- */
  const HS = (a, b, s = 0) => { const t = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return t - Math.floor(t); };
  const P = (t, x, z, y, c, o = {}) => v.part(t, x, z, y, c, { w: 1, d: 1, h: 3, ...o });
  /** klassische Figur: o = { c Oberteil, l Hose, h Haare/Mütze, hat, outfit, mouth, acc, seat, bottom, r } */
  const F = (x, z, y, o = {}) => fig(v, x, z, y, o.c || 'red', o.l || 'dblue', o.h || 'dbrown', { hat: o.hat || 0, outfit: o.outfit || 0, mouth: o.mouth || 0, acc: o.acc, seat: o.seat, bottom: o.bottom, r: o.r ?? 2 });
  /** Wichtel: grüne/rote Kleidung, Zipfelmütze */
  const elf = (x, z, y, k = 0, o = {}) => F(x, z, y, { c: k % 2 ? 'red' : 'green', l: k % 2 ? 'green' : 'red', h: k % 3 === 0 ? 'red' : 'green', hat: 5, acc: 'white', mouth: 2, ...o });
  const win = (x, z, y, o = {}) => v.part('window', x, z, y, o.c || 'white', { w: o.w || 2, d: 1, h: o.h || 6, r: o.r || 0, c2: o.c2 || 'tyellow' });
  /** Geschenk: Würfel mit Schleife (Kreuz in anderer Farbe oben) */
  const gift = (x, z, y, s, c, r) => { v.box(x, z, s, s, y, s === 1 ? 2 : 3, c); const t = y + (s === 1 ? 2 : 3); if (s > 1) { for (let i = 0; i < s; i++) { v.set(x + i, t, z + (s >> 1), r); v.set(x + (s >> 1), t, z + i, r); } } else v.set(x, t, z, r); return t + 1; };
  /** Rentier (Blick nach -x), Körper x..x+3, z..z+1 */
  const deer = (x, z, y, o = {}) => {
    const c = o.c || 'brown';
    for (const [a, b] of [[0, 0], [0, 1], [3, 0], [3, 1]]) { v.box(x + a, z + b, 1, 1, y, 1, 'dbrown'); v.box(x + a, z + b, 1, 1, y + 1, 3, c); }
    v.box(x, z, 4, 2, y + 4, 4, c); v.box(x + 1, z, 2, 2, y + 4, 1, 'tan'); v.box(x + 3, z, 1, 2, y + 8, 1, 'white');
    v.box(x - 1, z, 2, 2, y + 8, 3, 'white'); v.box(x - 2, z, 2, 2, y + 11, 2, c); v.box(x - 2, z, 1, 2, y + 11, 1, 'tan');
    v.set(x - 2, y + 12, z, 'black'); v.set(x - 2, y + 12, z + 1, 'black');
    P('round', x - 3, z, y + 12, o.nose || 'black', { h: 1, free: true }); P('round', x - 3, z + 1, y + 12, 'tan', { h: 1, free: true });
    v.box(x - 3, z, 1, 2, y + 11, 1, c);
    // Geweih: zwei Stangen, die sich nach außen und oben verzweigen
    v.box(x - 1, z, 1, 2, y + 14, 2, 'dbrown'); v.box(x - 1, z - 1, 1, 4, y + 16, 1, 'dbrown');
    for (const b of [-1, 2]) { v.box(x - 1, z + b, 1, 1, y + 17, 3, 'dbrown'); v.box(x - 2, z + b, 3, 1, y + 20, 1, 'dbrown'); v.box(x - 2, z + b, 1, 1, y + 21, 1, 'dbrown'); v.box(x, z + b, 1, 1, y + 21, 2, 'dbrown'); }
    v.box(x - 1, z, 1, 2, y + 13, 1, c);
    if (o.harness) { v.box(x + 1, z, 2, 2, y + 8, 1, 'dred'); P('round', x + 1, z, y + 9, 'gold', { h: 1, free: true }); }
  };

  /* ---------- Boden: Schnee, Wege, Eisteich ---------- */
  const pond = (i, j) => Math.hypot((i + 0.5 - 7) / 6, (j + 0.5 - 5.5) / 4.6) < 1;
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    let c = HS(i >> 3, j >> 3, 2) < 0.25 ? 'sky' : 'white';
    if ((i >= 12 && i <= 15 && j <= 11) || (j >= 10 && j <= 11 && i >= 12 && i <= 50)) c = 'lgray';
    if (pond(i, j)) c = (i * 3 + j * 5) % 9 === 0 ? 'white' : 'tblue';
    v.set(i, 0, j, c);
  }

  /* ---------- Werkstatt des Weihnachtsmanns (Rückseite offen) ---------- */
  const X0 = 6, X1 = 35, Z0 = 12, Z1 = 25, XM = 23;
  const FE = 1, F1 = 16, TOPW = 29; // Fußböden; Dach ab TOPW
  for (let y = FE; y < TOPW; y++) {
    const trim = y === F1 - 2 || y === TOPW - 1;
    for (let x = X0; x <= X1; x++) v.set(x, y, Z0, trim ? 'white' : (x === X0 || x === X1) ? 'white' : (x % 4 === 0 ? 'dred' : 'red'));
    for (let z = Z0; z <= Z1; z++) for (const x of [X0, X1]) v.set(x, y, z, trim ? 'white' : (z === Z1 ? 'white' : z % 4 === 0 ? 'dred' : 'red'));
    // Pfosten an der offenen Rückseite (tragen die Decke)
    if (y < F1) for (const x of [14, 23, 31]) v.set(x, y, Z1, 'brown');
    else if (y > F1) for (const x of [14, 31]) v.set(x, y, Z1, 'brown');
  }
  for (let y = F1; y < TOPW; y++) for (let z = Z0; z <= Z1; z++) if (!(y > F1 && y < F1 + 9 && (z === 19 || z === 20))) v.set(XM, y, z, 'tan');
  // Böden: Werkstatt Holzdielen, Decke/Fußboden oben (2 Platten), Dachboden-Decke
  for (let x = X0 + 1; x < X1; x++) for (let z = Z0 + 1; z <= Z1; z++) v.set(x, FE, z, z % 2 ? 'brown' : 'nougat');
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    v.set(x, F1 - 1, z, 'white');
    if (x > X0 && x < X1 && z > Z0 && x !== XM) v.set(x, F1, z, x < XM ? (z % 2 ? 'brown' : 'nougat') : (z % 2 ? 'tan' : 'dtan'));
    v.set(x, TOPW, z, 'white');
  }
  // Treppe Werkstatt → Stube (an der linken Wand, Öffnung in der Decke)
  for (let s = 0; s < 7; s++) v.box(7, 13 + s, 2, 1, FE + 1, 2 * (s + 1), 'brown');
  for (let z = 15; z <= 19; z++) for (const x of [7, 8]) { v.set(x, F1 - 1, z, null); v.set(x, F1, z, null); }
  // Fassade: Tür, Fenster mit Licht, Kranz, Lichterkette, Zuckerstangen
  v.part('door', 13, Z0, FE + 1, 'dgreen', { w: 2, d: 1, h: 8, c2: 'white' });
  for (const x of [8, 17, 20, 26, 29, 32]) win(x, Z0, FE + 3, { h: 7 });
  for (const x of [9, 13, 17, 26, 30]) win(x, Z0, F1 + 3, { h: 6 });
  for (const z of [15, 20]) { win(X0, z, FE + 3, { r: 1, h: 7 }); win(X1, z, FE + 3, { r: 1, h: 7 }); win(X1, z, F1 + 3, { r: 1 }); }
  win(X0, 20, F1 + 3, { r: 1 });
  for (const a of [0, 1]) for (const b of [0, 1, 2]) v.set(13 + a, FE + 10 + b, Z0, b === 0 ? 'red' : 'dgreen');
  for (let x = X0; x <= X1; x++) v.set(x, TOPW - 2, Z0, ['tred', 'tyellow', 'tgreen', 'tblue'][x % 4]);
  for (const x of [11, 16]) for (let k = 0; k < 3; k++) P('round', x, Z0 - 1, FE + k * 3, k % 2 ? 'white' : 'red');
  for (const x of [11, 16]) P('cone', x, Z0 - 1, FE + 9, 'red', { h: 2 });
  // Schneedach mit Gauben, Schornstein mit Rauch
  v.gable(X0, Z0, X1 - X0 + 1, Z1 - Z0 + 1, TOPW + 1, 'white', 'x', 'red', 'white');
  for (const dx of [11, 27]) {
    v.parts = v.parts.filter((p) => !(p.t === 'slope' && p.x >= dx && p.x <= dx + 2 && p.z <= Z0 + 2 && p.y <= TOPW + 4));
    v.box(dx, Z0, 3, 2, TOPW + 1, 6, 'red'); v.box(dx, Z0 + 2, 3, 1, TOPW + 4, 3, 'red'); win(dx, Z0, TOPW + 2, { h: 4 });
    v.part('slope', dx, Z0, TOPW + 7, 'white', { w: 3, d: 2, r: 0 });
  }
  { const cx = 30, cz = 20; let top = 0; for (let y = 60; y > 0; y--) if (v.get(cx, y, cz) || v.parts.some((p) => p.t === 'slope' && p.x === cx && p.z <= cz && p.z + 2 > cz && p.y <= y && p.y + 3 > y)) { top = y; break; }
    v.parts = v.parts.filter((p) => !(p.t === 'slope' && p.x >= cx && p.x <= cx + 1 && p.z <= cz + 1 && p.z + 2 > cz));
    v.box(cx, cz, 2, 2, TOPW + 1, 24, 'dred'); for (let y = TOPW + 1; y < TOPW + 25; y += 3) v.set(cx, y, cz, 'red'); v.box(cx, cz, 2, 2, TOPW + 25, 1, 'dgray');
    P('round', cx, cz, TOPW + 26, 'white', { w: 2, d: 2, h: 3 }); P('round', cx, cz, TOPW + 29, 'tclear', { w: 2, d: 2, h: 3 }); P('round', cx + 0.5, cz + 0.5, TOPW + 32, 'tclear', { h: 3 }); }

  /* ----- Erdgeschoss: Spielzeugwerkstatt mit Werkbänken und Förderband ----- */
  // Werkbänke an der Vorderwand mit Werkzeug und halbfertigem Spielzeug
  for (const [bx, k] of [[17, 0], [26, 1], [31, 2]]) {
    v.box(bx, 13, 4, 2, FE + 1, 3, 'brown'); v.box(bx, 13, 4, 2, FE + 4, 1, 'tan');
    P('bar', bx, 13, FE + 5, 'dgray', { h: 2 }); P('round', bx + 1, 14, FE + 5, ['red', 'blue', 'yellow'][k], { h: 2 }); v.box(bx + 2, 13, 2, 1, FE + 5, 1, ['blue', 'green', 'pink'][k]);
    elf(bx + 1, 16, FE + 1, k, { r: 2 });
  }
  // Förderband (schwarzes Band auf Beinen, Rollen an den Enden) mit Spielzeug darauf
  const BZ = 20, BY = FE + 1;
  for (const x of [11, 17, 23, 29]) for (const z of [BZ, BZ + 1]) v.box(x, z, 1, 1, BY, 3, 'dgray');
  v.box(11, BZ, 20, 2, BY + 3, 1, 'lgray'); v.box(11, BZ, 20, 2, BY + 4, 1, 'black');
  for (const x of [10, 31]) { v.box(x, BZ, 1, 2, BY, 4, 'dgray'); P('round', x, BZ, BY + 4, 'yellow', { h: 1 }); P('round', x, BZ + 1, BY + 4, 'yellow', { h: 1 }); }
  { const ty = BY + 5; // Spielzeug auf dem Band
    v.box(12, BZ, 2, 1, ty, 2, 'red'); P('round', 12, BZ + 1, ty, 'black', { h: 1 }); P('round', 13, BZ + 1, ty, 'black', { h: 1 }); // Auto
    P('round', 15, BZ, ty, 'blue', { w: 2, d: 2, h: 3 }); // Ball
    v.box(18, BZ, 2, 2, ty, 3, 'brown'); v.box(18, BZ, 2, 1, ty + 3, 2, 'brown'); v.set(18, ty + 5, BZ, 'brown'); v.set(19, ty + 5, BZ, 'brown'); // Teddy
    gift(21, BZ, ty, 2, 'green', 'red'); gift(24, BZ, ty, 2, 'blue', 'gold'); gift(27, BZ, ty, 1, 'yellow', 'red'); gift(28, BZ + 1, ty, 1, 'pink', 'white');
    P('round', 26, BZ + 1, ty, 'red', { h: 3 }); P('cone', 26, BZ + 1, ty + 3, 'green', { h: 2 }); } // Kreisel
  // Geschenk-Maschine am Bandanfang: Trichter, Lichter, Messuhren
  v.box(32, 18, 3, 5, FE + 1, 9, 'lgray'); for (let z = 18; z < 23; z++) v.set(32, FE + 4, z, ['tred', 'tgreen', 'tyellow'][z % 3]);
  v.box(32, 18, 3, 5, FE + 10, 1, 'dgray'); P('cone', 32.5, 19.5, FE + 11, 'red', { w: 2, d: 2, h: 3 }); v.set(32, FE + 7, 20, 'white'); v.set(32, FE + 7, 21, 'black');
  // Wichtel am Band (schauen nach hinten), Spielzeugregal an der rechten Wand
  elf(14, 22, FE + 1, 3, { r: 0 }); elf(20, 22, FE + 1, 4, { r: 0, bottom: 1 }); elf(26, 23, FE + 1, 5, { r: 0 });
  v.box(10, 22, 1, 3, FE + 1, 10, 'brown'); for (const k of [3, 6, 9]) for (let z = 22; z < 25; z++) v.set(10, FE + k, z, ['red', 'blue', 'yellow', 'green', 'purple'][(z + k) % 5]);
  P('roomlamp', 16, 24, FE + 1, 'dgray', { h: 6, c2: 'green' });
  // Wichtel-Chef mit Liste (Klemmbrett) und Weihnachtsmann prüft ein Spielzeug
  F(9, 14, FE + 1, { c: 'red', l: 'red', h: 'red', hat: 5, acc: 'white', mouth: 2, r: 1 });

  /* ----- 1. Stock links (x < XM): gemütliche Stube mit Kamin, Sessel, Christbaum ----- */
  { const fy = F1 + 1;
    // gemauerter Kamin an der Trennwand mit Feuer, Strümpfen und Uhr
    v.box(20, 15, 3, 7, fy, 6, 'dred'); v.box(21, 16, 2, 5, fy + 7, 5, 'dred'); for (let z = 16; z <= 20; z++) for (let y = fy; y < fy + 5; y++) v.set(20, y, z, null); for (let z = 16; z <= 20; z++) for (let y = fy; y < fy + 5; y++) v.set(21, y, z, 'black');
    for (const z of [17, 19]) P('round', 20, z, fy, 'torange', { h: 2 }); P('round', 20, 18, fy, 'tyellow', { h: 3 });
    v.box(19, 14, 4, 9, fy + 6, 1, 'white');
    for (const z of [15, 21]) { v.set(20, fy + 4, z, 'red'); v.set(20, fy + 3, z, 'white'); }
    P('dome', 20, 18, fy + 7, 'gold', { h: 2 }); P('round', 19, 15, fy + 7, 'tred', { h: 2 }); P('round', 19, 21, fy + 7, 'tgreen', { h: 2 });
    for (const z of [14, 16, 20, 22]) v.set(19, fy + 7, z, 'dgreen');
    // Sessel mit dem Weihnachtsmann, Schaukelstuhl, Tischchen mit Milch und Keksen
    v.box(15, 19, 3, 2, fy, 2, 'dred'); v.box(15, 18, 3, 1, fy, 6, 'dred'); v.box(15, 19, 1, 2, fy + 2, 2, 'dred'); v.box(17, 19, 1, 2, fy + 2, 2, 'dred');
    F(15.5, 19, fy + 2, { c: 'red', l: 'red', h: 'white', hat: 5, acc: 'white', seat: true, mouth: 2, r: 0 });
    v.box(12, 20, 2, 2, fy, 2, 'brown'); v.box(12, 20, 2, 2, fy + 2, 1, 'tan'); P('round', 12, 20, fy + 3, 'white', { h: 2 }); P('round', 13, 21, fy + 3, 'nougat', { h: 1 });
    v.box(9, 17, 2, 1, fy, 2, 'brown'); v.box(9, 18, 2, 1, fy, 6, 'brown');
    F(9, 17, fy + 2, { c: 'dgreen', l: 'red', h: 'lgray', bottom: 1, seat: true, mouth: 2, r: 0 });
    // kleiner Christbaum in der Ecke mit Kugeln
    P('round', 9, 23, fy, 'dred', { h: 2 }); P('cone', 8, 22, fy + 2, 'dgreen', { w: 3, d: 3, h: 3 }); P('cone', 8.5, 22.5, fy + 5, 'green', { w: 2, d: 2, h: 3 }); P('cone', 9, 23, fy + 8, 'gold', { h: 2 });
    for (let x = 11; x <= 18; x++) for (let z = 21; z <= 24; z++) v.set(x, F1, z, x === 11 || x === 18 || z === 21 || z === 24 ? 'gold' : 'dred');
    // Katze schläft vor dem Kamin
    v.box(18, 17, 1, 2, fy, 1, 'orange'); v.set(18, fy + 1, 17, 'orange');
    P('roomlamp', 13, 13, fy, 'brown', { h: 6, c2: 'red' });
  }
  /* ----- 1. Stock rechts (x > XM): Geschenkelager ----- */
  { const fy = F1 + 1;
    const piles = [[25, 13, ['red', 'green', 'blue']], [28, 13, ['yellow', 'purple']], [31, 13, ['blue', 'pink', 'lime']], [32, 18, ['dgreen', 'red']], [25, 22, ['azure', 'orange']]];
    const rib = { red: 'gold', green: 'red', blue: 'white', yellow: 'red', purple: 'gold', pink: 'white', lime: 'red', dgreen: 'gold', azure: 'gold', orange: 'white' };
    for (const [x, z, cols] of piles) { let y = fy; cols.forEach((c, i) => { y = gift(x + (i % 2 ? 0 : 0), z + (i === 1 ? 0 : 0), y, i === cols.length - 1 ? 1 : 2, c, rib[c]); }); }
    // großer Geschenkesack und Wichtel mit Wunschzettel
    v.ell(29.5, (fy + 4) * 0.4, 21.5, 2, 1.8, 2, 'dbrown', (i, y) => (y < fy ? null : y > fy + 7 ? 'brown' : 'dbrown')); v.box(29, 21, 1, 1, fy + 9, 2, 'gold');
    elf(26, 17, fy, 6, { r: 0 }); v.box(26, 17, 1, 1, fy + 9, 1, 'red');
    v.box(34, 22, 1, 3, fy, 9, 'brown'); for (const k of [3, 6]) for (let z = 22; z < 25; z++) gift(33, z, fy + k, 1, ['red', 'gold', 'green'][z % 3], 'white');
    P('roomlamp', 34, 17, fy, 'gold', { h: 5, c2: 'tyellow' });
  }

  /* ---------- Rentierstall (offene Rückseite) mit Heuboden ---------- */
  const S0 = 39, S1 = 55, SZ0 = 15, SZ1 = 28, SH = 27;
  for (let y = FE; y < SH; y++) {
    for (let x = S0; x <= S1; x++) { const door = x >= 44 && x <= 50 && y < FE + 12; if (!door) v.set(x, y, SZ0, (x === S0 || x === S1) ? 'dbrown' : (y === SH - 1 || y === FE + 12) ? 'dbrown' : 'brown'); }
    for (let z = SZ0; z <= SZ1; z++) for (const x of [S0, S1]) v.set(x, y, z, z === SZ1 ? 'dbrown' : (y === SH - 1 ? 'dbrown' : 'brown'));
    if (y < SH) for (const x of [47]) v.set(x, y, SZ1, 'dbrown');
  }
  for (let x = S0; x <= S1; x++) for (let z = SZ0; z <= SZ1; z++) { if (x > S0 && x < S1 && z > SZ0) v.set(x, FE, z, HS(x >> 1, z >> 1, 3) < 0.5 ? 'tan' : 'yellow'); v.set(x, SH, z, 'dbrown'); }
  const LY = 20; for (let x = S0 + 1; x < S1; x++) for (let z = SZ0 + 1; z <= SZ0 + 6; z++) { v.set(x, LY - 1, z, 'dbrown'); v.set(x, LY, z, 'tan'); }
  // offene Stalltore, Stern über dem Tor, Laterne
  v.part('door', 42, SZ0 - 2, FE, 'dred', { w: 2, d: 1, h: 11, r: 1, c2: 'white' }); v.part('door', 51, SZ0 - 2, FE, 'dred', { w: 2, d: 1, h: 11, r: 1, c2: 'white' });
  for (let x = 45; x <= 49; x++) v.set(x, FE + 13, SZ0, x === 47 ? 'tyellow' : 'brown'); v.set(47, FE + 14, SZ0, 'tyellow'); v.set(46, FE + 13, SZ0, 'tyellow'); v.set(48, FE + 13, SZ0, 'tyellow'); v.set(47, FE + 12, SZ0, 'tyellow');
  v.gable(S0, SZ0, S1 - S0 + 1, SZ1 - SZ0 + 1, SH + 1, 'white', 'x', 'brown', 'white');
  // Boxen mit Rentieren (Trennwände, Futterkrippen), Heu
  for (let z = SZ0 + 8; z <= SZ1; z++) v.box(47, z, 1, 1, FE + 1, 3, 'tan');
  for (const x of [40, 48]) { v.box(x, 27, 3, 1, FE + 1, 3, 'dbrown'); v.box(x, 27, 3, 1, FE + 4, 1, 'tan'); }
  deer(43, 24, FE + 1, { c: 'brown' }); deer(51, 24, FE + 1, { c: 'nougat' }); deer(46, 17, FE + 1, { c: 'brown', nose: 'tred' });
  // Heuboden mit Heuballen, Treppe hinauf, Wichtel füttert
  for (const [x, z] of [[40, 16], [44, 19], [50, 17]]) { v.box(x, z, 3, 2, LY + 1, 3, 'yellow'); v.box(x, z, 3, 2, LY + 4, 1, 'tan'); }
  v.part('ladder', S1 - 0.56, 20, FE + 1, 'brown', { h: LY - FE, r: 1, free: true });
  elf(40, 18, FE + 1, 7, { r: 0 }); v.box(41, 17, 1, 1, FE + 1, 4, 'brown'); v.box(41, 17, 1, 1, FE + 5, 1, 'yellow');
  P('roomlamp', 54, 17, FE + 1, 'black', { h: 6, c2: 'torange' });

  /* ---------- Schlitten des Weihnachtsmanns, vorgespannte Rentiere ---------- */
  { const sx = 44, sz = 3;
    for (const z of [sz, sz + 5]) { v.box(sx, z, 11, 1, 1, 1, 'gold'); v.box(sx - 1, z, 1, 1, 1, 3, 'gold'); v.box(sx - 1, z, 1, 1, 4, 1, 'gold'); for (const x of [sx + 2, sx + 8]) v.box(x, z, 1, 1, 2, 2, 'gold'); }
    v.box(sx + 1, sz, 9, 6, 4, 1, 'dred');
    v.walls(sx + 1, sz, 9, 6, 5, 5, 'red', (i, j, k) => (k === 4 ? 'gold' : 'red'));
    v.box(sx + 7, sz, 3, 6, 10, 5, 'red'); v.box(sx + 7, sz, 3, 6, 15, 1, 'gold'); v.box(sx, sz, 1, 6, 8, 4, 'red'); v.box(sx, sz, 1, 6, 12, 1, 'gold');
    v.box(sx + 5, sz + 1, 2, 4, 5, 3, 'dred'); v.box(sx + 5, sz + 1, 2, 4, 8, 1, 'white');
    F(sx + 5, sz + 2, 9, { c: 'red', l: 'red', h: 'red', hat: 5, acc: 'white', seat: true, mouth: 2, r: 3 });
    v.ell(sx + 3.5, 4.4, sz + 3, 1.8, 1.8, 2, 'dbrown', (i, y) => (y < 5 ? null : 'brown')); v.box(sx + 3, sz + 2, 1, 1, 15, 2, 'gold');
    gift(sx + 1, sz + 1, 5, 2, 'green', 'gold'); gift(sx + 1, sz + 4, 5, 1, 'blue', 'white');
    for (const z of [sz + 1, sz + 4]) v.box(sx - 5, z, 5, 1, 9, 1, 'dred');
    deer(sx - 6, sz, 1, { c: 'brown', harness: true, nose: 'tred' }); deer(sx - 6, sz + 4, 1, { c: 'nougat', harness: true });
  }
  /* ---------- Großer Weihnachtsbaum auf dem Dorfplatz ---------- */
  { const cx = 25.5, cz = 5.5; v.box(24, 4, 3, 3, 1, 3, 'dred'); v.box(24, 4, 3, 3, 4, 1, 'gold');
    let y = 5, top = 1.6;
    for (let i = 0; i < 6; i++) {
      const R = 5 - i * 0.7, prof = [];
      for (let r = top + 0.9; r < R - 0.01; r += 0.9) prof.push(r);
      prof.push(R, R - 0.9);
      prof.forEach((rr, k) => v.cyl(cx, cz, Math.max(0.8, rr), y + k, 1, k === prof.length - 1 ? 'green' : 'dgreen'));
      const yb = y + prof.length - 1; let n = 0;
      for (let x = 19; x < 33; x++) for (let z = 0; z < 12; z++) if (v.get(x, yb - 1, z) && !v.get(x, yb, z) && (x * 5 + z * 3 + i) % 4 === 0) P('round', x, z, yb, (n++ % 3 === 2) ? 'tyellow' : ['red', 'gold', 'blue', 'silver'][i % 4], { h: 1, free: true });
      top = Math.max(0.8, R - 1.8); y += prof.length;
    }
    v.box(25, 5, 1, 1, y, 3, 'dgreen'); P('cone', 25, 5, y + 3, 'gold', { h: 3 }); P('round', 25, 5, y + 6, 'tyellow', { h: 2, free: true });
    for (const [x, z, c, r] of [[20, 2, 'red', 'gold'], [29, 1, 'blue', 'white'], [21, 8, 'gold', 'red']]) gift(x, z, 1, 2, c, r);
  }
  /* ---------- Nordpol-Säule, Cameos der Serie (Schneemann, Iglu, Eisbär, Nussknacker, Lebkuchenhaus, Marktbude) ---------- */
  for (let k = 0; k < 7; k++) P('round', 37, 12, 1 + k * 3, k % 2 ? 'white' : 'red');
  P('round', 36.5, 11.5, 22, 'gold', { w: 2, d: 2, h: 3 });
  P('flag', 37, 12, 25, 'red', { h: 6, free: true });
  // Schneemann Frosti
  P('round', 17, 2, 1, 'white', { w: 3, d: 3, h: 3 }); P('round', 17.5, 2.5, 4, 'white', { w: 2, d: 2, h: 3 }); P('round', 18, 3, 7, 'white', { h: 2 }); P('cone', 18, 2, 7, 'orange', { h: 1, free: true });
  P('round', 18, 3, 9, 'black', { h: 3 });
  // Iglu (Kuppel) mit Eingang
  P('dome', 1, 14, 1, 'white', { w: 4, d: 4, h: 5 }); v.box(2, 12, 2, 2, 1, 3, 'white'); v.box(2, 12, 2, 1, 1, 2, 'black');
  // Eisbär am Teich
  { const bx = 14, bz = 6; for (const [a, b] of [[0, 0], [0, 1], [3, 0], [3, 1]]) v.box(bx + a, bz + b, 1, 1, 1, 3, 'white'); v.box(bx, bz, 4, 2, 4, 3, 'white'); v.box(bx - 1, bz, 2, 2, 7, 2, 'white'); v.set(bx - 1, 8, bz, 'black'); v.set(bx, 9, bz, 'white'); v.set(bx, 9, bz + 1, 'white'); }
  // Nussknacker neben der Tür
  { const nx = 18, nz = 10; v.box(nx, nz, 2, 1, 1, 1, 'black'); v.box(nx, nz, 2, 1, 2, 4, 'white'); v.box(nx, nz, 2, 1, 6, 4, 'red'); v.box(nx, nz, 2, 1, 10, 3, 'peach'); v.set(nx, 11, nz, 'black'); v.set(nx + 1, 11, nz, 'black'); v.box(nx, nz, 2, 1, 13, 5, 'black'); v.box(nx, nz, 2, 1, 18, 1, 'gold'); }
  // Lebkuchenhäuschen
  { const lx = 1, lz = 20; v.box(lx, lz, 4, 4, 1, 6, 'nougat'); for (let x = lx; x < lx + 4; x++) v.set(x, 4, lz, ['red', 'white', 'green', 'white'][x - lx]); v.box(lx + 1, lz, 1, 1, 1, 3, 'brown'); v.gable(lx, lz, 4, 4, 7, 'white', 'z', 'nougat', 'pink'); }
  // Kakao-Bude
  { const mx = 30, mz = 0; v.box(mx, mz, 5, 2, 1, 4, 'brown'); v.box(mx, mz, 5, 2, 5, 1, 'tan'); for (const x of [mx, mx + 4]) v.box(x, mz + 1, 1, 1, 6, 6, 'dbrown'); v.box(mx - 1, mz, 7, 2, 12, 1, 'red'); v.box(mx - 1, mz, 7, 2, 13, 1, 'white');
    P('round', mx + 1, mz, 6, 'white', { h: 2 }); P('round', mx + 2, mz, 6, 'dbrown', { h: 2 }); P('round', mx + 3, mz, 6, 'red', { h: 2 }); elf(mx + 1, mz + 2, 1, 8, { r: 2 }); }
  // Wichtel beim Eislaufen und Schneeballschlacht
  elf(5, 4, 1, 1, { r: 3, mouth: 2 }); elf(8, 7, 1, 2, { r: 1 }); P('round', 11, 3, 1, 'white', { h: 1 }); P('round', 12, 4, 1, 'white', { h: 1 });
  // Laternen
  for (const [x, z] of [[11, 9], [37, 10], [52, 12], [3, 30]]) P('lamp', x, z, 1, 'black', { h: 11 });
  // Tannen im Schnee (Kegel mit weißer Spitze)
  for (const [x, z, n] of [[0, 34, 4], [5, 33, 3], [56, 34, 4], [56, 9, 3], [37, 35, 3], [56, 2, 3]]) { P('round', x, z, 1, 'brown'); let y = 4; for (let i = n; i >= 1; i--) { P('cone', x + 0.5 - i / 2, z + 0.5 - i / 2, y, i === 1 ? 'white' : i % 2 ? 'dgreen' : 'green', { w: i, d: i, h: 3, free: true }); y += 3; } }

  /* ---------- Abschluss: obere Flächen glatt ---------- */
  const occ = (x, y, z) => v.parts.some((p) => { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; return y >= Math.floor(p.y) && y < p.y + Math.max(1, p.h) && x + 1 > p.x + 0.01 && x < p.x + fw - 0.01 && z + 1 > p.z + 0.01 && z < p.z + fd - 0.01; });
  const tops = new Set();
  for (const p of v.parts) { const fw = p.r % 2 ? p.d : p.w, fd = p.r % 2 ? p.w : p.d; for (let x = Math.floor(p.x + 0.05); x < Math.ceil(p.x + fw - 0.05); x++) for (let z = Math.floor(p.z + 0.05); z < Math.ceil(p.z + fd - 0.05); z++) tops.add(v.k(x, Math.round(p.y) - 1, z)); }
  const dec = (k) => { const z = (k % 2048) - 1024, r = (k - (k % 2048)) / 2048, y = (r % 2048) - 1024, x = (r - (r % 2048)) / 2048 - 1024; return [x, y, z]; };
  for (const [k, c] of v.cells) {
    const [x, y, z] = dec(k);
    if (v.get(x, y + 1, z) || occ(x, y + 1, z) || tops.has(k)) continue;
    if (y > 0 && !v.get(x, y - 1, z)) continue;
    if (y > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => v.get(x + a, y, z + b) && !v.get(x + a, y - 1, z + b))) continue;
    const floor = (y === FE || y === F1) && x > X0 && x < X1 && z > Z0 || y === FE && x > S0 && x < S1 && z > SZ0;
    if (y === 0 || floor || c === 'white' && (y === TOPW || y === SH) || y === SH && c === 'brown') v.tile.add(k);
  }
  return v;
} };
