// Klickwerk – Sets Teil B: Garten, Weltraum, Wahrzeichen, Winter, Meer, Dinos
import { V, base, discX, discZ, tree, fir, fig, house, crenel, crenelRing, car, flowers, bushes, fence, water, rock } from './kit.js';


/* Hilfen für Tiere: Ketten aus überlappenden Steinen (Schwanz/Hals) und Farbe auf die Oberfläche malen */
function chain(v, x, w, z0, dz, y0, dy, n, h, c, shrink = 0) {
  for (let s = 0; s < n; s++) { const ww = Math.max(1, w - Math.floor(s * shrink)); v.box(x + Math.floor((w - ww) / 2), Math.round(z0 + s * dz), ww, 1, Math.max(1, Math.round(y0 + s * dy)), Math.max(h, Math.abs(Math.round(dy)) + 2), c); }
}
function paint(v, x, y, z0, dz, c, steps = 14) { for (let s = 0; s < steps; s++) { const z = z0 + s * dz; if (v.get(x, y, z)) { v.set(x, y, z, c); return true; } } return false; }
function paintX(v, x0, dx, y, z, c, steps = 14) { for (let s = 0; s < steps; s++) { const x = x0 + s * dx; if (v.get(x, y, z)) { v.set(x, y, z, c); return true; } } return false; }

/** Rakete aus Rundsteinen: Triebwerk, Rumpf mit Ringen, Fenster, Flossen, Spitze */
function rocket(v, cx, cz, y, D, n, cols, o = {}) {
  const R = D / 2;
  v.part('cone', cx - R + 0.5, cz - R + 0.5, y, 'dgray', { w: D - 1, d: D - 1, h: 3, free: true });
  // breiter Startring: darauf stehen die Finnen, die außen am Rumpf anliegen
  const Dr = o.fins === false ? D : D + 2;
  if (o.ring !== false) v.part('round', cx - Dr / 2, cz - Dr / 2, y + 3, 'dgray', { w: Dr, d: Dr, h: 1, free: true });
  let yy = y + 4;
  for (let i = 0; i < n; i++) { v.part('round', cx - R, cz - R, yy, cols[i % cols.length], { w: D, d: D, h: 3, free: true }); yy += 3; }
  if (o.win !== false) v.part('window', cx - 0.5, cz - R - 0.35, yy - 9, 'white', { w: 1, d: 1, h: 3, c2: 'tblue', free: true });
  if (o.fins !== false) for (const [dx, dz, r] of (o.fins === 'z' ? [[0, -1, 0], [0, 1, 2]] : [[0, -1, 0], [0, 1, 2], [-1, 0, 3], [1, 0, 1]])) {
    const x0 = dx ? (dx < 0 ? cx - R - 2 : cx + R) : cx - 0.5, z0 = dz ? (dz < 0 ? cz - R - 2 : cz + R) : cz - 0.5;
    v.part('slope', x0, z0, y + 4, o.fin || 'red', { w: 1, d: 2, h: 3, r: (r + 2) % 4, free: true });
  }
  v.part('cone', cx - R, cz - R, yy, o.nose || 'red', { w: D, d: D, h: Math.max(3, D), free: true }); yy += Math.max(3, D);
  if (D > 2) { v.part('cone', cx - 1, cz - 1, yy, o.nose || 'red', { w: 2, d: 2, h: 3, free: true }); yy += 3; }
  v.part('bar', cx - 0.5, cz - 0.5, yy, 'lgray', { h: 3, free: true });
  return yy + 3;
}
const garten = [
  { id: 'blumenbeet', n: 'Blumenbeet', o: 'Mein Garten', f: 'Bienen besuchen an einem Tag bis zu 3.000 Blüten.', b() {
    const v = V(); base(v, 10, 8, 'green');
    v.walls(1, 1, 8, 6, 1, 3, 'brown'); v.box(2, 2, 6, 4, 1, 2, 'dbrown');
    flowers(v, [[2, 2], [3, 3], [4, 2], [5, 4], [6, 2], [7, 3], [2, 4], [4, 4], [6, 4], [3, 2], [5, 2], [7, 4]], 3);
    v.part('round', 0, 7, 1, 'teal', { w: 1, d: 1, h: 3 }); v.box(0, 6, 1, 1, 3, 1, 'teal');
    return v;
  } },
  { id: 'gartenhaus', n: 'Gartenhaus', o: 'Schrebergarten', f: 'In Deutschland gibt es rund 900.000 Kleingärten – viele davon mit Gartenzwerg.', b() {
    const v = V(); base(v, 14, 12, 'green');
    v.box(3, 4, 8, 6, 1, 1, 'brown');
    house(v, 3, 4, 8, 6, 2, { wall: 'sky', trim: 'white', roofC: 'dgreen', axis: 'x', doorC: 'white' });
    fence(v, 0, 0, 14, 1, 'white'); flowers(v, [[1, 2], [3, 2], [9, 2], [12, 2], [12, 5]], 1);
    fig(v, 11, 9, 1, 'blue', 'brown', 'red', { hat: 'cone', arms: false });
    tree(v, 0, 10, 1, { trunk: 2, r: 1.6, fruit: 'red' });
    return v;
  } },
  { id: 'teich', n: 'Teich mit Brücke', o: 'Japanischer Garten', f: 'In japanischen Gärten führen Zickzack-Brücken über Teiche – angeblich, weil böse Geister nur geradeaus gehen können.', b() {
    const v = V(); base(v, 18, 14, 'green');
    for (let i = 2; i < 16; i++) for (let j = 2; j < 12; j++) { const dx = (i - 9) / 7, dz = (j - 7) / 5; if (dx * dx + dz * dz < 1) v.set(i, 0, j, ((i + j) % 5 ? 'azure' : 'sky')); }
    v.smooth(2, 2, 14, 10, 0);
    v.part('arch', 4, 6, 1, 'red', { w: 10, d: 3, h: 6, free: true });
    v.box(3, 6, 1, 3, 1, 6, 'red'); v.box(14, 6, 1, 3, 1, 6, 'red');
    v.box(3, 6, 12, 3, 7, 1, 'dred'); v.smooth(3, 6, 12, 3, 7);
    for (let i = 3; i < 15; i += 2) { v.box(i, 6, 1, 1, 8, 3, 'red'); v.box(i, 8, 1, 1, 8, 3, 'red'); }
    v.box(3, 6, 12, 1, 11, 1, 'red'); v.box(3, 8, 12, 1, 11, 1, 'red');
    v.part('plant', 6, 3, 1, 'green', { h: 2, free: true }); v.part('flower', 11, 10, 1, 'white', { h: 1 }); v.part('flower', 12, 4, 1, 'pink', { h: 1 });
    rock(v, 1.5, 2, 1.5, 1); tree(v, 16, 2, 1, { trunk: 3, r: 2.2, leaf: 'pink', leaf2: 'dpink' });
    for (const [x, z, c] of [[7, 4, 'orange'], [11, 9, 'white'], [5, 9, 'orange']]) { v.box(x, z, 2, 1, 1, 1, c); }
    v.box(1, 11, 1, 1, 1, 6, 'lgray'); v.part('round', 0, 10, 7, 'dgray', { w: 3, d: 3, h: 1, free: true }); v.box(1, 11, 1, 1, 8, 2, 'tyellow'); v.part('round', 0, 10, 10, 'dgray', { w: 3, d: 3, h: 1, free: true });
    return v;
  } },
  { id: 'apfelbaum', n: 'Apfelbaum', o: 'Altes Land', f: 'Das Alte Land bei Hamburg ist das größte zusammenhängende Obstanbaugebiet Nordeuropas.', b() {
    const v = V(); base(v, 12, 12, 'green');
    tree(v, 5, 5, 1, { trunk: 4, r: 4.2, fruit: 'red' });
    v.box(8, 8, 3, 2, 1, 3, 'brown'); v.box(8, 8, 3, 2, 4, 1, 'red');
    v.part('round', 1, 9, 1, 'red', { w: 1, d: 1, h: 1 }); v.part('round', 2, 10, 1, 'red', { w: 1, d: 1, h: 1 });
    v.box(0, 2, 1, 1, 1, 15, 'brown'); for (let k = 2; k < 15; k += 3) v.box(0, 1, 1, 1, k, 1, 'brown');
    return v;
  } },
  { id: 'gewaechshaus', n: 'Gewächshaus', o: 'Gärtnerei', f: 'Glas lässt Sonnenlicht hinein, hält aber die Wärme drinnen – darum wachsen Tomaten im Gewächshaus besser.', b() {
    const v = V(); base(v, 14, 12, 'dtan');
    v.walls(1, 1, 12, 10, 1, 3, 'white'); v.walls(1, 1, 12, 10, 4, 12, 'tclear', (i, j, k) => (i % 4 === 0 || (j % 3 === 0 && (i === 0 || i === 11)) ? 'white' : 'tclear'));
    v.box(1, 1, 12, 10, 16, 1, 'white');
    v.gable(1, 1, 12, 10, 17, 'tclear', 'x', 'tclear', 'white');
    for (let i = 2; i < 12; i += 2) { v.box(i, 2, 1, 1, 1, 3, 'brown'); v.part('bush', i, 2, 4, 'green', { h: 2 }); v.box(i, 8, 1, 1, 1, 3, 'brown'); v.part('flower', i, 8, 4, i % 4 ? 'red' : 'yellow', { h: 1 }); }
    v.box(3, 4, 8, 3, 1, 6, 'brown'); for (let i = 3; i < 11; i++) v.part('round', i, 5, 7, i % 2 ? 'red' : 'green', { w: 1, d: 1, h: 2 });
    return v;
  } },
  { id: 'brunnen', n: 'Springbrunnen', o: 'Schlosspark', f: 'Der höchste Springbrunnen der Welt (König-Fahd-Fontäne) schießt Wasser 312 m hoch.', b() {
    const v = V(); base(v, 14, 14, 'lgray'); for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2) v.set(i, 0, j, 'white'); v.smooth(0, 0, 14, 14, 0);
    v.cyl(7, 7, 6, 1, 3, 'white', 1); v.cyl(7, 7, 5, 1, 2, 'azure'); v.smooth(2, 2, 10, 10, 2);
    // Säule, runde Brunnenschale (Rundplatten), Wasser, obere Säule und Schale
    v.cyl(7, 7, 1, 1, 12, 'white'); v.part('round', 4, 4, 13, 'white', { w: 6, d: 6, h: 1, free: true }); v.part('round', 4.5, 4.5, 14, 'tblue', { w: 5, d: 5, h: 1, free: true });
    v.cyl(7, 7, 0.8, 15, 5, 'white'); v.part('round', 5.5, 5.5, 20, 'white', { w: 3, d: 3, h: 1, free: true });
    v.part('cone', 6.5, 6.5, 21, 'tblue', { w: 1, d: 1, h: 4, free: true });
    for (let a = 0; a < 6; a++) v.part('bar', Math.round(7 + Math.cos(a) * 2) - 0.5, Math.round(7 + Math.sin(a) * 2) - 0.5, 15, 'tblue', { h: 3, free: true });
    bushes(v, [[0, 0, 2], [12, 0, 2], [0, 12, 2], [12, 12, 2]], 1);
    return v;
  } },
  { id: 'bank', n: 'Parkbank & Laterne', o: 'Stadtpark', f: 'Die erste Gaslaterne Deutschlands leuchtete 1826 in Berlin Unter den Linden.', b() {
    const v = V(); base(v, 12, 8, 'green');
    v.box(0, 0, 12, 3, 1, 1, 'tan'); v.smooth(0, 0, 12, 3, 1);
    for (let i = 0; i < 12; i += 3) v.set(i, 1, 1, 'dtan');
    // Bank: schwarze Füße, Holzlatten, Lehne
    for (const x of [3, 8]) { v.box(x, 4, 1, 2, 1, 2, 'black'); v.box(x, 6, 1, 1, 3, 6, 'black'); }
    v.box(3, 4, 6, 2, 3, 1, 'brown'); v.smooth(3, 4, 6, 2, 3); v.box(3, 4, 6, 1, 3, 0, 'brown');
    v.box(4, 6, 4, 1, 4, 1, 'brown'); v.box(3, 6, 6, 1, 6, 1, 'brown'); v.box(3, 6, 6, 1, 8, 1, 'brown'); v.smooth(3, 6, 6, 1, 8);
    v.box(4, 6, 4, 1, 5, 1, null); v.box(4, 6, 4, 1, 7, 1, null);
    // Laterne, Mülleimer, Büsche, Blumen
    v.part('lamp', 10, 5, 1, 'black', { h: 12 });
    v.part('round', 1, 5, 1, 'dgreen', { w: 1, d: 1, h: 3 }); v.part('round', 1, 5, 4, 'black', { w: 1, d: 1, h: 1 });
    v.part('bush', 0, 6, 1, 'green', { w: 2, d: 2, h: 2 }); v.part('bush', 10, 7, 1, 'dgreen', { w: 1, d: 1, h: 2 });
    flowers(v, [[2, 7], [9, 7], [11, 3]], 1, ['red', 'yellow', 'pink']);
    fig(v, 5, 1, 2, 'dpink', 'dblue', 'orange');
    return v;
  } },
  { id: 'bonsai', n: 'Bonsai', o: 'Kyoto, Japan', f: 'Manche Bonsai-Bäume sind über 800 Jahre alt und werden über Generationen gepflegt.', b() {
    const v = V(); base(v, 12, 10, 'dbrown');
    v.box(2, 2, 8, 6, 1, 3, 'dblue'); v.box(1, 1, 10, 8, 4, 1, 'dblue'); v.box(2, 2, 8, 6, 5, 1, 'dbrown'); v.smooth(2, 2, 8, 6, 5);
    v.part('rock', 7, 5, 6, 'lgray', { w: 2, d: 2, h: 2, free: true }); v.part('plant', 3, 3, 6, 'lime', { h: 2, free: true });
    // knorriger Stamm aus versetzten 2er-Steinen
    const tr = [[5, 4], [5, 4], [6, 4], [6, 4], [5, 4], [4, 4], [4, 4]];
    tr.forEach(([x, z], k) => v.box(x, z, 2, 2, 6 + k * 3, 3, k % 2 ? 'brown' : 'dbrown'));
    v.box(6, 4, 3, 2, 15, 3, 'brown'); v.box(3, 4, 3, 2, 21, 3, 'brown');
    // Blätterpolster auf den Astenden
    v.part('leaf', 6.5, 2.5, 18, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 7, 3, 19, 'dgreen', { w: 4, d: 4, h: 1, free: true });
    v.part('leaf', 1.5, 2.5, 24, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 2, 3, 25, 'dgreen', { w: 4, d: 4, h: 1, free: true });
    v.part('leaf', 2.5, 2.5, 27, 'green', { w: 6, d: 6, h: 1, free: true }); v.part('leaf', 3, 3, 28, 'lime', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 3.5, 3.5, 29, 'green', { w: 4, d: 4, h: 1, free: true });
    return v;
  } },
];

const weltraum = [
  { id: 'rakete', n: 'Rakete Polaris', o: 'Raumhafen', f: 'Eine Rakete braucht etwa 8 Minuten, um die Erdumlaufbahn zu erreichen – mit über 27.000 km/h.', b() {
    const v = V(); base(v, 14, 14, 'dgray'); v.walls(0, 0, 14, 14, 0, 1, 'yellow'); for (let i = 2; i < 12; i += 3) v.set(i, 0, 7, 'yellow');
    v.part('round', 3, 3, 1, 'lgray', { w: 8, d: 8, h: 1, free: true });
    rocket(v, 7, 7, 2, 4, 9, ['white', 'white', 'red', 'white', 'white', 'white', 'red', 'white', 'white'], { fin: 'red', nose: 'red' });
    v.part('ladder', 10.5, 3, 1, 'silver', { h: 12, free: true });
    v.part('lamp', 1, 1, 1, 'dgray', { h: 12 }); v.part('lamp', 12, 12, 1, 'dgray', { h: 12 });
    fig(v, 11, 10, 1, 'white', 'white', 'white');
    return v;
  } },
  { id: 'mondfaehre', n: 'Mondfähre', o: 'Meer der Ruhe, Mond', f: 'Am 20. Juli 1969 landete die erste bemannte Mondfähre – Neil Armstrong betrat als erster Mensch den Mond.', b() {
    const v = V(); base(v, 16, 16, 'lgray'); for (const [x, z, r] of [[2, 2, 1.5], [13, 3, 2], [3, 13, 1.2], [12, 12, 1]]) v.cyl(x, z, r, 0, 1, 'dgray');
    // Landebeine mit Tellerfüßen
    for (const [x, z] of [[3, 3], [11, 3], [3, 11], [11, 11]]) { v.part('round', x - 0.5, z - 0.5, 1, 'silver', { w: 2, d: 2, h: 1, free: true }); v.box(x, z, 1, 1, 2, 7, 'silver'); }
    // Abstiegsstufe (Goldfolie)
    v.box(3, 3, 9, 9, 8, 6, 'gold'); for (let k = 0; k < 6; k += 2) v.walls(3, 3, 9, 9, 8 + k, 1, 'yellow');
    v.box(2, 2, 11, 11, 14, 1, 'silver');
    v.box(6, 2, 3, 1, 9, 3, 'silver'); v.part('ladder', 7, 1, 1, 'silver', { h: 12, free: true });
    // Aufstiegsstufe
    v.walls(4, 4, 7, 7, 15, 9, 'lgray', (i, j, k) => (j === 0 && i > 1 && i < 5 && k > 2 && k < 7 ? 'black' : 'lgray'));
    v.box(4, 4, 7, 7, 24, 1, 'white'); v.box(5, 5, 5, 5, 25, 3, 'lgray');
    v.part('dish', 8, 8, 28, 'white', { w: 2, d: 2, h: 3, free: true }); v.part('bar', 5, 5, 28, 'silver', { h: 6, free: true });
    v.box(4, 8, 1, 2, 18, 3, 'black');
    v.part('flag', 13, 8, 1, 'blue', { w: 1, d: 1, h: 12, free: true });
    fig(v, 12, 13, 1, 'white', 'white', 'white');
    return v;
  } },
  { id: 'rover', n: 'Mars-Rover', o: 'Jezero-Krater, Mars', f: 'Der Rover „Perseverance“ landete 2021 auf dem Mars und hatte sogar einen kleinen Hubschrauber dabei.', b() {
    const v = V(); base(v, 12, 14, 'dred'); for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) if ((i * 3 + j * 7) % 9 === 0 && i !== 1 && i !== 10) v.set(i, 1, j, 'nougat');
    for (const z of [2, 6, 10]) { v.part('wheel', 1, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); v.part('wheel', 10, z, 1, 'lgray', { w: 1, d: 2, h: 4, free: true }); }
    v.box(2, 2, 8, 10, 4, 1, 'dgray'); v.box(2, 2, 8, 10, 5, 4, 'white'); v.box(2, 2, 8, 10, 9, 1, 'gold');
    v.box(3, 10, 1, 1, 10, 9, 'lgray'); v.box(2, 10, 3, 2, 19, 3, 'white'); v.set(3, 20, 12, 'black'); v.set(2, 20, 12, 'tblue');
    v.box(6, 5, 3, 3, 10, 1, 'dblue'); v.box(7, 6, 1, 1, 11, 6, 'silver'); v.box(6, 6, 3, 1, 17, 1, 'black');
    v.box(8, 2, 1, 1, 10, 6, 'lgray'); v.box(8, 0, 1, 3, 15, 1, 'lgray');
    return v;
  } },
  { id: 'satellit', n: 'Satellit', o: 'Erdumlaufbahn', f: 'Über 8.000 aktive Satelliten kreisen um die Erde – für Navi, Wetter, Fernsehen und Internet.', b() {
    const v = V(); base(v, 8, 8, 'black'); for (const [x, z] of [[1, 1], [6, 2], [2, 6]]) v.set(x, 0, z, 'yellow');
    v.part('round', 2, 2, 1, 'dgray', { w: 4, d: 4, h: 1, free: true }); v.box(3, 3, 2, 2, 2, 15, 'dgray');
    v.box(2, 2, 4, 4, 17, 12, 'gold'); v.walls(2, 2, 4, 4, 20, 1, 'silver'); v.walls(2, 2, 4, 4, 26, 1, 'silver'); v.box(2, 2, 4, 4, 29, 1, 'silver');
    // Querträger durch den Körper, darauf die Solarflügel (4×12-Platten mit dunklen Feldern)
    v.box(0, 3, 8, 2, 22, 1, 'silver');
    for (const x of [-10, 6]) { v.part('plate', x, 2, 23, 'blue', { w: 12, d: 4, h: 1, free: true }); for (const k of [0, 6]) v.part('tile', x + k + (x < 0 ? 0 : 3), 2, 24, 'dblue', { w: 3, d: 4, h: 1, free: true }); }
    v.part('dish', 2, 2, 30, 'white', { w: 4, d: 4, h: 4, free: true }); v.part('bar', 5, 5, 30, 'silver', { h: 6, free: true });
    return v;
  } },
  { id: 'ufo', n: 'UFO Blinki', o: 'Irgendwo im All', f: 'UFO heißt „unbekanntes Flugobjekt“ – meist stellt sich heraus, dass es Wetterballons oder Satelliten waren.', b() {
    const v = V(); base(v, 14, 14, 'dblue'); for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) if ((i * 7 + j * 11) % 17 === 0) v.set(i, 0, j, 'yellow');
    v.cyl(7, 7, 1, 1, 9, 'tgreen');
    v.cyl(7, 7, 3, 10, 2, 'silver'); v.cyl(7, 7, 6, 12, 2, 'silver', 0, (i, k, j, c, a) => (k === 0 && Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? 'tyellow' : (k === 0 ? 'tred' : c)));
    v.cyl(7, 7, 4.5, 14, 2, 'lgray');
    v.part('dome', 4, 4, 16, 'tgreen', { w: 6, d: 6, h: 6 });
    fig(v, 6, 7, 16, 'lime', 'lime', null, { skin: 'lime', arms: false });
    return v;
  } },
  { id: 'astronaut', n: 'Astronaut Ole', o: 'Internationale Raumstation', f: 'Ein Raumanzug wiegt auf der Erde über 100 kg – im All spürt man davon fast nichts.', b() {
    const v = V(); base(v, 10, 8, 'lgray');
    v.box(2, 3, 2, 2, 1, 15, 'white'); v.box(6, 3, 2, 2, 1, 15, 'white'); v.box(2, 3, 2, 2, 1, 3, 'dgray'); v.box(6, 3, 2, 2, 1, 3, 'dgray');
    v.box(1, 2, 8, 4, 16, 18, 'white'); v.box(3, 1, 4, 1, 22, 6, 'lgray'); v.set(4, 24, 1, 'red'); v.set(5, 24, 1, 'blue');
    v.box(2, 5, 6, 2, 17, 15, 'lgray');
    v.box(0, 3, 1, 2, 19, 15, 'white'); v.box(9, 3, 1, 2, 19, 15, 'white'); v.box(0, 3, 1, 2, 16, 3, 'dgray'); v.box(9, 3, 1, 2, 16, 3, 'dgray');
    v.ell(5, 15.2, 4, 2.8, 2.2, 2.6, 'white');
    v.box(3, 1, 4, 2, 36, 6, 'gold'); v.box(3, 1, 4, 1, 36, 6, 'gold');
    v.hollow();
    return v;
  } },
  { id: 'raumstation', n: 'Raumstation', o: 'Umlaufbahn, 400 km', f: 'Die ISS umrundet die Erde alle 90 Minuten – die Crew sieht 16 Sonnenaufgänge am Tag.', b() {
    const v = V(); base(v, 12, 12, 'black'); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if ((i * 7 + j * 13) % 19 === 0) v.set(i, 0, j, 'white');
    // Ausstellungsständer
    v.part('round', 4, 4, 1, 'dgray', { w: 4, d: 4, h: 1, free: true }); v.box(5, 5, 2, 2, 2, 16, 'dgray');
    // Gitterträger (Truss) quer
    v.box(-10, 5, 32, 2, 18, 3, 'lgray');
    // Module entlang z
    for (let j = -4; j < 16; j++) { const r = j < 0 || j > 11 ? 1.3 : 1.7; discZ(v, j, 1, 21 * 0.4 + 0.6, 6, r, 'white', (rr) => (rr > 0.8 && j % 4 === 0 ? 'lgray' : 'white')); }
    // Sonnensegel liegen oben auf den Trägerenden (große Platten mit goldenem Mittelstreifen)
    for (const x of [-10, -6, 14, 18]) { v.part('plate', x, -3, 21, 'dblue', { w: 3, d: 18, h: 1, free: true }); v.part('tile', x + 1, -3, 22, 'gold', { w: 1, d: 18, h: 1, free: true }); }
    v.box(-2, 3, 2, 6, 21, 1, 'gold'); v.box(10, 3, 2, 6, 21, 1, 'gold');
    return v;
  } },
  { id: 'startrampe', n: 'Startrampe', o: 'Meisterwerk', f: 'Startrampen werden beim Start mit riesigen Mengen Wasser geflutet – das dämpft Hitze und Lärm.', b() {
    const v = V(); base(v, 26, 26, 'lgray'); for (let i = 0; i < 26; i += 2) { v.set(i, 0, 0, 'yellow'); v.set(0, 0, i, 'yellow'); }
    v.box(7, 7, 12, 12, 0, 3, 'dgray'); v.box(10, 10, 6, 6, 0, 3, 'black'); v.box(7, 7, 12, 12, 3, 1, 'dgray'); v.box(10, 10, 6, 6, 3, 1, null);
    v.box(9, 12, 8, 2, 3, 1, 'dgray');
    // Hauptrakete + zwei Booster
    rocket(v, 13, 13, 4, 6, 18, ['white', 'white', 'white', 'black', 'white', 'white', 'white', 'white', 'black', 'white', 'white', 'white', 'white', 'white', 'black', 'white', 'white', 'white'], { fin: 'black', nose: 'white', fins: 'z' });
    for (const bx of [9, 17]) { rocket(v, bx, 13, 4, 2, 11, ['white', 'white', 'white', 'white', 'white', 'white', 'white', 'white', 'white', 'white', 'black'], { win: false, fins: false, ring: false, nose: 'white' }); }
    // Startturm aus Gitterteilen mit Arm
    // Startturm: Sockel, je Stockwerk 4 Gitterwände + Bodenplatte; Arme sind verlängerte Bodenplatten
    v.box(20, 11, 3, 5, 1, 3, 'red');
    for (let k = 0; k < 7; k++) { v.part('lattice', 20, 11, 4 + k * 9, 'red', { w: 3, d: 1, h: 8, free: true }); v.part('lattice', 20, 15, 4 + k * 9, 'red', { w: 3, d: 1, h: 8, free: true }); v.part('lattice', 20, 12, 4 + k * 9, 'red', { w: 3, d: 1, h: 8, r: 1, free: true }); v.part('lattice', 22, 12, 4 + k * 9, 'red', { w: 3, d: 1, h: 8, r: 1, free: true }); v.box(20, 11, 3, 5, 12 + k * 9, 1, 'red'); }
    v.box(16, 12, 4, 1, 48, 1, 'red'); v.box(16, 12, 4, 1, 57, 1, 'red');
    v.box(20, 11, 3, 5, 67, 1, 'dgray'); v.part('bar', 21, 13, 68, 'silver', { h: 9, free: true });
    for (const [x, z] of [[2, 2], [23, 23], [2, 23], [23, 2]]) v.part('lamp', x, z, 1, 'dgray', { h: 12 });
    house(v, 1, 18, 5, 5, 1, { wall: 'white', roofC: 'dgray', roof: 'flat', frame: 'dgray', doorC: 'dgray' }); v.part('dish', 2, 19, 11, 'white', { w: 3, d: 3, h: 3, free: true });
    fig(v, 6, 3, 1, 'white', 'white', 'white');
    return v;
  } },
];

const welt = [
  { id: 'eiffel', n: 'Eiffelturm', o: 'Paris, Frankreich', f: 'Im Sommer ist der Eiffelturm bis zu 15 cm höher als im Winter – das Eisen dehnt sich bei Hitze aus.', b() {
    const v = V(); base(v, 22, 22, 'lime'); for (let i = 0; i < 22; i++) { v.set(i, 0, 10, 'tan'); v.set(i, 0, 11, 'tan'); v.set(10, 0, i, 'tan'); v.set(11, 0, i, 'tan'); }
    const col = 'nougat';
    // vier Pfeiler, die nach oben zusammenlaufen (versetzt, mit Platten verbunden)
    const ins = (lv) => (lv < 6 ? 2 + Math.floor(lv * 0.7) : lv < 14 ? 6 + Math.floor((lv - 6) * 0.38) : 9);
    let y = 1, prev = ins(0);
    for (let lv = 0; lv < 30; lv++) {
      const a = ins(lv);
      if (a !== prev) { for (const [sx, sz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = sx ? 20 - a : prev, z = sz ? 20 - a : prev; v.box(sx ? 20 - a : prev, sz ? 20 - a : prev, a - prev + 2, a - prev + 2, y, 1, col); } y += 1; prev = a; }
      const w2 = lv < 14 ? 2 : 1;
      if (lv < 14) for (const x of [a, 20 - a]) for (const z of [a, 20 - a]) v.box(x, z, 2, 2, y, 3, col);
      else v.box(9, 9, 4, 4, y, 3, col), v.box(10, 10, 2, 2, y, 3, null), v.box(9, 9, 4, 4, y, 3, (lv % 3 === 0) ? 'dtan' : col);
      y += 3;
      // erste Plattform: zwei Plattenlagen, damit die Platten über die Pfeiler greifen
      if (lv === 5) { v.box(3, 3, 16, 16, y, 2, 'dtan'); v.box(8, 8, 6, 6, y, 2, null); fence(v, 3, 3, 16, y + 2, 'dtan'); fence(v, 3, 18, 16, y + 2, 'dtan'); y += 2; }
      if (lv === 13) { v.box(7, 7, 8, 8, y, 1, 'dtan'); v.box(10, 10, 2, 2, y, 1, null); y += 1; }
    }
    // Bögen zwischen den Füßen
    v.part('arch', 6, 2, 1, col, { w: 10, d: 1, h: 9, free: true }); v.part('arch', 6, 19, 1, col, { w: 10, d: 1, h: 9, free: true });
    v.part('arch', 2, 6, 1, col, { w: 10, d: 1, h: 9, r: 1, free: true }); v.part('arch', 19, 6, 1, col, { w: 10, d: 1, h: 9, r: 1, free: true });
    v.box(10, 10, 2, 2, y, 3, 'dtan'); v.part('round', 10.5, 10.5, y + 3, col, { w: 1, d: 1, h: 3, free: true }); v.part('bar', 10.5, 10.5, y + 6, 'silver', { h: 8, free: true });
    tree(v, 1, 1, 1, { trunk: 1, r: 1.4 }); tree(v, 20, 20, 1, { trunk: 1, r: 1.4 });
    return v;
  } },
  { id: 'bigben', n: 'Big Ben', o: 'London, England', f: 'Big Ben ist eigentlich der Name der 13,7 Tonnen schweren Glocke – der Turm heißt Elizabeth Tower.', b() {
    const v = V(); base(v, 12, 12, 'dgray'); v.box(0, 0, 12, 3, 0, 1, 'lgray');
    v.walls(3, 3, 6, 6, 1, 48, 'tan', (i, j, k) => ((i === 0 || i === 5) && (j === 0 || j === 5) ? 'dtan' : (k % 6 >= 2 && k % 6 <= 4 && (i === 2 || i === 3 || j === 2 || j === 3) ? 'dblue' : 'tan')));
    v.box(2, 2, 8, 8, 49, 12, 'dtan');
    for (const [axis, pos] of [['z', 1], ['z', 10], ['x', 1], ['x', 10]]) {
      if (axis === 'z') discZ(v, pos, 1, (55) * 0.4, 6, 2.3, 'white', (r) => (r > 0.85 ? 'gold' : (r < 0.2 ? 'black' : 'white')));
      else discX(v, pos, 1, 55 * 0.4, 6, 2.3, 'white', (r) => (r > 0.85 ? 'gold' : (r < 0.2 ? 'black' : 'white')));
    }
    v.box(2, 2, 8, 8, 61, 1, 'gold'); v.walls(3, 3, 6, 6, 62, 9, 'tan', (i, j, k) => ((i + j) % 2 ? 'dtan' : 'tan'));
    v.box(3, 3, 6, 6, 71, 1, 'dgreen');
    for (let lv = 0; lv < 5; lv++) v.box(3 + lv * 0.5 | 0, 3 + lv * 0.5 | 0, 6 - (lv * 1 | 0), 6 - (lv * 1 | 0), 72 + lv * 3, 3, 'dgreen');
    v.part('bar', 5.5, 5.5, 87, 'gold', { h: 6, free: true });
    v.hollow();
    return v;
  } },
  { id: 'brandenburg', n: 'Brandenburger Tor', o: 'Berlin, Deutschland', f: 'Auf dem Tor steht die Quadriga: ein Wagen mit vier Pferden und der Siegesgöttin Victoria.', b() {
    const v = V(); base(v, 26, 12, 'lgray');
    v.box(1, 2, 24, 8, 1, 2, 'tan');
    for (let c = 0; c < 6; c++) for (const z of [2, 8]) { const x = 2 + c * 4 + (c > 2 ? 1 : 0); v.part('round', x, z, 3, 'white', { w: 2, d: 2, h: 3 }); for (let k = 1; k < 9; k++) v.part('round', x, z, 3 + k * 3, 'white', { w: 2, d: 2, h: 3 }); }
    v.box(1, 2, 24, 8, 30, 3, 'tan'); v.box(1, 2, 24, 8, 33, 1, 'white'); v.box(1, 2, 24, 1, 34, 6, 'tan'); v.box(1, 9, 24, 1, 34, 6, 'tan'); v.box(1, 2, 1, 8, 34, 6, 'tan'); v.box(24, 2, 1, 8, 34, 6, 'tan');
    v.box(6, 3, 14, 6, 34, 3, 'tan'); v.box(8, 4, 10, 4, 37, 3, 'tan'); v.box(9, 4, 8, 3, 40, 1, 'dtan');
    for (const x of [10, 12, 14, 16]) { v.box(x, 4, 1, 3, 41, 3, 'teal'); v.box(x, 6, 1, 1, 44, 3, 'teal'); }
    v.box(11, 3, 4, 2, 41, 3, 'teal'); v.box(12, 3, 2, 1, 44, 6, 'teal'); v.box(12, 3, 2, 1, 50, 1, 'gold');
    return v;
  } },
  { id: 'holstentor', n: 'Holstentor', o: 'Lübeck, Deutschland', f: 'Das Holstentor von 1478 neigt sich leicht – der weiche Untergrund gab unter dem schweren Backstein nach.', b() {
    const v = V(); base(v, 24, 14, 'green'); v.box(0, 0, 24, 4, 0, 1, 'lgray');
    for (const x of [5, 18]) { v.cyl(x, 8, 4.4, 1, 39, 'dred', 0, (i, k, j, c, a) => (k % 9 === 4 && Math.abs(a + Math.PI / 2) < 0.9 && k > 4 ? 'white' : ((i + k) % 7 === 0 ? 'red' : c))); for (let lv = 0; lv < 7; lv++) v.cyl(x, 8, 4.4 - lv * 0.62, 40 + lv * 3, 3, 'teal'); v.part('cone', x - 1, 7, 58, 'teal', { w: 2, d: 2, h: 3, free: true }); v.part('bar', x - 0.5, 7.5, 61, 'gold', { h: 6, free: true }); }
    v.box(8, 4, 8, 8, 1, 42, 'dred'); for (let k = 9; k < 42; k += 9) for (let i = 8; i < 16; i += 2) v.set(i, k, 4, 'white');
    v.part('arch', 9, 4, 1, 'dred', { w: 6, d: 8, h: 12 });
    v.box(8, 4, 8, 1, 30, 3, 'black'); for (let i = 8; i < 16; i++) v.set(i, 31, 4, (i % 2) ? 'gold' : 'black');
    v.gable(8, 4, 8, 8, 43, 'teal', 'z', 'dred', 'teal');
    v.hollow();
    return v;
  } },
  { id: 'pisa', n: 'Schiefer Turm', o: 'Pisa, Italien', f: 'Der Turm neigt sich um knapp 4 Grad. Ingenieure haben ihn 2001 stabilisiert, damit er nicht umfällt.', b() {
    const v = V(); base(v, 18, 18, 'lime'); for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) if (Math.hypot(i - 9, j - 9) > 7.5) v.set(i, 0, j, 'lgray');
    v.part('round', 3, 3, 1, 'white', { w: 12, d: 12, h: 1, free: true });
    // 7 Arkaden-Geschosse: Kern aus Rundsteinen, Säulenring, Gesims – jedes Geschoss etwas mehr geneigt
    let y = 2;
    for (let t = 0; t < 7; t++) {
      const off = t * 0.32, cx = 9 + off, cz = 9, D = t === 0 ? 8 : 7;
      v.part('round', cx - D / 2 + 0.5, cz - D / 2 + 0.5, y, 'white', { w: D - 1, d: D - 1, h: 3, free: true });
      v.part('round', cx - D / 2 + 0.5, cz - D / 2 + 0.5, y + 3, 'white', { w: D - 1, d: D - 1, h: 3, free: true });
      const n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.part('bar', cx - 0.5 + Math.cos(a) * (D / 2), cz - 0.5 + Math.sin(a) * (D / 2), y, 'white', { h: 6, free: true }); }
      v.part('round', cx - (D + 1) / 2, cz - (D + 1) / 2, y + 6, 'tan', { w: D + 1, d: D + 1, h: 1, free: true });
      y += 7;
    }
    // Glockenstube
    const cx = 9 + 7 * 0.32;
    v.part('round', cx - 2.5, 6.5, y, 'white', { w: 5, d: 5, h: 3, free: true }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; v.part('bar', cx - 0.5 + Math.cos(a) * 2.6, 8.5 + Math.sin(a) * 2.6, y, 'white', { h: 3, free: true }); }
    v.part('round', cx - 3, 6, y + 3, 'tan', { w: 6, d: 6, h: 1, free: true }); v.part('dome', cx - 1, 8, y + 4, 'white', { w: 2, d: 2, h: 1, free: true });
    fig(v, 1, 2, 1, 'orange', 'dblue', 'black'); tree(v, 16, 1, 1, { trunk: 2, r: 1.4 });
    return v;
  } },
  { id: 'kolosseum', n: 'Kolosseum', o: 'Rom, Italien', f: 'Ins Kolosseum passten rund 50.000 Zuschauer. Es konnte sogar für Schiffskämpfe geflutet werden.', b() {
    const v = V(); base(v, 28, 22, 'tan');
    const ring = (rx, rz, y, h, fn) => { for (let i = 0; i < 28; i++) for (let j = 0; j < 22; j++) { const dx = (i + 0.5 - 14) / rx, dz = (j + 0.5 - 11) / rz, d2 = dx * dx + dz * dz; if (d2 <= 1 && d2 >= Math.pow(1 - 2.2 / Math.min(rx, rz), 2)) for (let k = 0; k < h; k++) { const ang = Math.atan2(dz, dx); const cut = ang > 0.4 && ang < 2.2 && k > 14 - (Math.sin(ang * 3) * 6 + 6); if (fn && !cut) { const cc = fn(i, j, k, ang); if (cc) v.set(i, y + k, j, cc); } } } };
    ring(13.5, 10.5, 1, 40, (i, j, k, a) => {
      const seg = Math.floor((a + Math.PI) / (Math.PI / 14));
      const floorK = k % 10;
      if (floorK >= 2 && floorK <= 7 && seg % 1 === 0 && ((i + j) % 2 === 0)) return null;
      return floorK === 9 ? 'dtan' : 'tan';
    });
    for (let i = 6; i < 22; i++) for (let j = 5; j < 17; j++) { const dx = (i + 0.5 - 14) / 8, dz = (j + 0.5 - 11) / 6; if (dx * dx + dz * dz < 1) v.set(i, 1, j, 'nougat'); }
    return v;
  } },
  { id: 'michel', n: 'Michel', o: 'Hamburg, Deutschland', f: 'Der Turm der Hauptkirche St. Michaelis ist 132 m hoch. Vom Turm bläst jeden Tag ein Türmer einen Choral.', b() {
    const v = V(); base(v, 14, 14, 'lgray');
    v.walls(3, 3, 8, 8, 1, 42, 'dred', (i, j, k) => (k % 12 >= 4 && k % 12 <= 9 && (i === 3 || i === 4 || j === 3 || j === 4) ? 'tclear' : 'dred'));
    v.box(2, 2, 10, 10, 43, 1, 'white');
    v.walls(4, 4, 6, 6, 44, 9, 'teal'); discZ(v, 3, 1, 50 * 0.4, 7, 1.6, 'gold', (r) => (r > 0.7 ? 'gold' : 'black'));
    v.cyl(7, 7, 3, 53, 9, 'teal', 1, (i, k, j, c, a) => (k > 2 && k < 7 && Math.floor((a + Math.PI) / (Math.PI / 4)) % 2 ? null : c));
    v.cyl(7, 7, 2, 53, 9, 'gold');
    v.cyl(7, 7, 2.6, 62, 6, 'teal', 1); for (let lv = 0; lv < 6; lv++) v.cyl(7, 7, 2.4 - lv * 0.38, 68 + lv * 3, 3, 'teal');
    v.part('cone', 6, 6, 83, 'teal', { w: 2, d: 2, h: 3, free: true }); v.part('bar', 6.5, 6.5, 86, 'gold', { h: 6, free: true });
    v.hollow();
    return v;
  } },
  { id: 'towerbridge', n: 'Tower Bridge', o: 'London, England', f: 'Die Klappen der Tower Bridge öffnen sich rund 800 Mal im Jahr, damit große Schiffe durchfahren können.', b() {
    const v = V(); water(v, 0, 0, 40, 12, 0);
    for (const tx of [9, 25]) {
      v.box(tx, 2, 6, 8, 0, 6, 'lgray');
      v.walls(tx, 2, 6, 8, 6, 45, 'tan', (i, j, k) => (k % 9 >= 3 && k % 9 <= 6 && (i === 2 || i === 3) ? 'dblue' : ((i === 0 || i === 5) && (j === 0 || j === 7) ? 'lgray' : 'tan')));
      v.box(tx, 2, 6, 8, 51, 1, 'lgray');
      for (const [x, z] of [[tx, 2], [tx + 5, 2], [tx, 9], [tx + 5, 9]]) { v.box(x, z, 1, 1, 52, 3, 'tan'); v.part('cone', x, z, 55, 'dblue', { w: 1, d: 1, h: 3 }); }
      v.hip(tx + 1, 3, 4, 6, 52, 'dblue');
    }
    // Fahrbahn und obere Fußwege greifen in die Turmwände
    v.box(14, 3, 12, 6, 15, 1, 'dgray'); v.box(15, 3, 10, 1, 16, 2, 'blue'); v.box(15, 8, 10, 1, 16, 2, 'blue');
    v.box(14, 4, 12, 1, 42, 4, 'sblue'); v.box(14, 7, 12, 1, 42, 4, 'sblue');
    for (const [x0, x1] of [[0, 9], [31, 40]]) { v.box(x0 ? x0 - 1 : 0, 3, x1 - x0 + 1, 6, 12, 1, 'dgray'); for (let x = x0; x < x1; x += 2) { const h = Math.round(Math.abs((x - (x0 === 0 ? 9 : 31)) / 9) * -10 + 26); v.part('bar', x, 3, 13, 'blue', { h: Math.max(2, 26 - h + 2), free: true }); v.part('bar', x, 8, 13, 'blue', { h: Math.max(2, 26 - h + 2), free: true }); } }
    v.box(0, 2, 3, 8, 0, 12, 'lgray'); v.box(37, 2, 3, 8, 0, 12, 'lgray');
    v.hollow();
    return v;
  } },
];

const winter = [
  { id: 'schneemann', n: 'Schneemann Frosti', o: 'Winterwald', f: 'Der größte Schneemann der Welt war über 37 m hoch – gebaut 2008 in Maine, USA.', b() {
    const v = V(); base(v, 12, 12, 'white');
    v.ell(6, 3, 6, 3.6, 3, 3.6, 'white'); v.ell(6, 7.6, 6, 2.7, 2.2, 2.7, 'white'); v.ell(6, 11.2, 6, 1.9, 1.7, 1.9, 'white');
    paint(v, 6, 28, 0, 1, 'orange'); { let z = 0; while (z < 12 && !v.get(6, 28, z)) z++; v.box(6, z - 2, 1, 2, 28, 1, 'orange'); }
    paint(v, 5, 30, 0, 1, 'black'); paint(v, 7, 30, 0, 1, 'black');
    for (let k = 16; k < 22; k += 2) paint(v, 6, k, 0, 1, 'black');
    v.cyl(6, 6, 2.4, 22, 1, 'red'); v.box(7, 7, 1, 2, 18, 4, 'red');
    v.cyl(6, 6, 2.2, 31, 1, 'black'); v.cyl(6, 6, 1.5, 32, 6, 'black'); v.cyl(6, 6, 1.6, 33, 1, 'red');
    // Zweig-Arme stecken im Bauch (liegen auf), Finger zeigen nach oben
    { let x = 0; while (x < 6 && !v.get(x, 19, 6)) x++; v.box(x - 2, 6, 4, 1, 19, 1, 'brown'); v.box(x - 2, 6, 1, 1, 20, 3, 'brown'); }
    { let x = 12; while (x > 6 && !v.get(x, 19, 6)) x--; v.box(x - 1, 6, 4, 1, 19, 1, 'brown'); v.box(x + 2, 6, 1, 1, 20, 2, 'brown'); }
    v.hollow();
    return v;
  } },
  { id: 'tannenbaum', n: 'Weihnachtsbaum', o: 'Marktplatz', f: 'Der Brauch, Tannenbäume zu schmücken, stammt aus Deutschland – erstmals erwähnt im 16. Jahrhundert.', b() {
    const v = V(); base(v, 14, 14, 'white');
    v.box(5, 5, 4, 4, 1, 6, 'red');
    // Etagen: jede Lage höchstens eine Noppe breiter als die darunter (wie echte Zweig-Etagen), Kugeln und Lichter oben auf dem Rand
    let y = 7, top = 2;
    for (let i = 0; i < 7; i++) {
      const R = 6.2 - i * 0.8, prof = [];
      for (let r = top + 0.9; r < R - 0.01; r += 0.9) prof.push(r);
      const kw = prof.length; prof.push(R, R - 0.9, R - 1.8);
      prof.forEach((rr, k) => v.cyl(7, 7, Math.max(0.8, rr), y + k, 1, k === prof.length - 1 ? 'green' : 'dgreen'));
      const yb = y + kw + 1; let n = 0;
      for (let x = 0; x < 14; x++) for (let z = 0; z < 14; z++) if (v.get(x, yb - 1, z) && !v.get(x, yb, z) && (x * 5 + z * 3 + i) % 4 === 0) v.part('round', x, z, yb, (n++ % 3 === 2) ? 'tyellow' : ['red', 'gold', 'blue', 'silver'][i % 4], { w: 1, d: 1, h: 1, free: true });
      top = Math.max(0.8, R - 1.8); y += prof.length;
    }
    v.box(6, 6, 2, 2, y, 3, 'dgreen'); v.part('cone', 6.5, 6.5, y + 3, 'gold', { w: 1, d: 1, h: 3, free: true }); v.part('dome', 6.5, 6.5, y + 6, 'gold', { w: 1, d: 1, h: 1, free: true });
    for (const [x, z, c] of [[1, 1, 'red'], [10, 2, 'blue'], [2, 10, 'gold'], [11, 10, 'green']]) { v.box(x, z, 2, 2, 1, 3, c); v.box(x, z, 2, 2, 4, 1, 'white'); }
    v.hollow();
    return v;
  } },
  { id: 'lebkuchen', n: 'Lebkuchenhaus', o: 'Hexenwald', f: 'Lebkuchen aus Nürnberg sind weltberühmt – das Rezept enthält bis zu 7 Gewürze.', b() {
    const v = V(); base(v, 14, 12, 'white');
    v.walls(2, 2, 10, 8, 1, 15, 'nougat', (i, j, k) => (k % 5 === 4 ? 'white' : ((i + j + k) % 9 === 0 ? ['red', 'green', 'pink', 'yellow'][(i + k) % 4] : 'nougat')));
    v.part('door', 6, 2, 1, 'brown', { w: 2, d: 1, h: 6 });
    v.box(2, 2, 10, 8, 16, 1, 'nougat');
    v.gable(2, 1, 10, 10, 17, 'white', 'x', 'nougat', 'red');
    for (const [x, z] of [[1, 0], [4, 0], [9, 0], [12, 0], [0, 4], [13, 7]]) v.part('round', x, z, 1, (x + z) % 2 ? 'red' : 'white', { w: 1, d: 1, h: 6 });
    for (const x of [3, 9]) v.box(x, 2, 2, 1, 6, 4, 'tyellow');
    return v;
  } },
  { id: 'schlitten', n: 'Schlitten', o: 'Nordpol', f: 'Rentiere können bis zu 80 km/h schnell rennen und sehen sogar UV-Licht.', b() {
    const v = V(); base(v, 10, 18, 'white');
    for (const x of [1, 8]) { v.box(x, 1, 1, 15, 1, 1, 'gold'); v.box(x, 15, 1, 1, 2, 3, 'gold'); v.box(x, 16, 1, 1, 4, 3, 'gold'); for (const z of [3, 10]) v.box(x, z, 1, 1, 2, 3, 'gold'); }
    v.box(1, 2, 8, 12, 5, 1, 'dred'); v.walls(1, 2, 8, 12, 6, 6, 'red'); v.box(1, 12, 8, 2, 12, 3, 'red'); v.walls(1, 2, 8, 12, 12, 1, 'gold');
    v.box(2, 3, 6, 6, 6, 3, 'brown'); v.box(3, 4, 4, 4, 9, 3, 'green'); v.box(3, 4, 4, 1, 12, 3, 'gold');
    v.ell(5, 6.4, 9, 2, 2.2, 1.8, 'red'); v.box(4, 9, 2, 1, 22, 3, 'lyellow'); v.box(4, 9, 2, 1, 21, 1, 'white');
    return v;
  } },
  { id: 'marktbude', n: 'Weihnachtsmarktbude', o: 'Lübecker Weihnachtsmarkt', f: 'Der älteste Weihnachtsmarkt Deutschlands ist wahrscheinlich der Dresdner Striezelmarkt von 1434.', b() {
    const v = V(); base(v, 17, 13, 'lgray', -3, -3);
    v.walls(1, 3, 12, 6, 1, 15, 'brown', (i, j, k) => (j === 0 && i > 0 && i < 11 && k > 4 ? null : (k % 3 === 0 ? 'dbrown' : 'brown')));
    v.box(1, 3, 12, 3, 4, 3, 'dbrown'); v.box(1, 2, 12, 2, 7, 1, 'tan');
    v.box(1, 3, 12, 6, 16, 1, 'brown'); v.gable(1, 2, 12, 8, 17, 'white', 'x', 'brown', 'white');
    // Lichterkette auf der Theke
    for (const x of [1, 5, 8, 11, 12]) v.part('round', x, 2, 8, ['tred', 'tyellow', 'tgreen', 'tblue', 'tyellow'][x % 5], { w: 1, d: 1, h: 1 });
    for (const [x, c] of [[2, 'red'], [4, 'nougat'], [6, 'pink'], [9, 'gold']]) v.part('round', x, 2, 8, c, { w: 1, d: 1, h: 2 });
    fir(v, -1, -1, 1, { levels: 2, star: 'gold' });
    fig(v, 6, 1, 1, 'red', 'dgray', 'white');
    return v;
  } },
  { id: 'iglu', n: 'Iglu', o: 'Grönland', f: 'In einem Iglu kann es innen bis zu 16 Grad wärmer sein als draußen – Schnee isoliert hervorragend.', b() {
    const v = V(); base(v, 14, 14, 'white'); for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) if ((i + j * 3) % 7 === 0) v.set(i, 0, j, 'sky');
    v.ell(7, 0.4, 7, 5.5, 5, 5.5, 'white', (i, y, j) => ((y % 3 === 2) ? 'sky' : 'white'));
    for (let i = 0; i < 4; i++) v.box(6, 1 + i, 2, 1, 1, 6, 'white');
    v.box(6, 1, 2, 4, 1, 5, null); v.box(6, 0, 2, 5, 1, 0, null);
    v.box(5, 0, 1, 4, 1, 7, 'white'); v.box(8, 0, 1, 4, 1, 7, 'white'); v.box(5, 0, 4, 4, 8, 1, 'white');
    v.box(11, 11, 2, 1, 1, 6, 'brown'); v.ell(12, 3.2, 11.5, 0.8, 0.7, 0.8, 'tyellow');
    v.hollow();
    return v;
  } },
  { id: 'eisbaer', n: 'Eisbär Knut', o: 'Arktis', f: 'Eisbären haben eigentlich schwarze Haut – ihr Fell ist durchsichtig und wirkt nur weiß.', b() {
    const v = V(); water(v, 0, 0, 16, 14, 0, 'dblue', 'blue'); v.box(1, 2, 13, 10, 1, 2, 'white'); v.box(2, 3, 11, 8, 3, 1, 'sky');
    for (const [x, z] of [[4, 4], [9, 4], [4, 8], [9, 8]]) v.box(x, z, 2, 2, 3, 6, 'white');
    v.ell(7.5, 4.4, 6.5, 3.2, 2, 4.4, 'white');
    v.ell(7.5, 5.4, 12, 1.7, 1.5, 1.8, 'white'); v.set(7, 13, 13, 'black'); v.set(7, 14, 13, 'black'); v.set(6, 15, 13, 'black'); v.set(8, 15, 13, 'black');
    for (const x of [6, 9]) { let top = 0; for (let y = 25; y > 0; y--) if (v.get(x, y, 12) || v.get(x + (x < 7 ? 1 : -1), y, 12)) { top = y; break; } v.set(x < 7 ? 7 : 8, top + 1, 12, 'white'); }
    return v;
  } },
  { id: 'nussknacker', n: 'Nussknacker', o: 'Erzgebirge', f: 'Die bekannten Nussknacker-Figuren werden seit über 200 Jahren im Erzgebirge geschnitzt.', b() {
    const v = V(); base(v, 8, 8, 'dgreen');
    v.box(2, 3, 2, 2, 1, 15, 'black'); v.box(4, 3, 2, 2, 1, 15, 'black'); v.box(2, 3, 4, 2, 1, 3, 'black');
    v.box(1, 2, 6, 4, 16, 12, 'red'); v.box(1, 2, 6, 4, 18, 1, 'gold'); v.box(3, 1, 2, 1, 16, 12, 'gold');
    v.box(0, 3, 1, 2, 17, 10, 'red'); v.box(7, 3, 1, 2, 17, 10, 'red');
    v.box(2, 2, 4, 4, 28, 9, 'nougat'); v.box(2, 1, 4, 1, 28, 3, 'white'); v.box(3, 1, 2, 1, 31, 1, 'black'); v.box(2, 2, 1, 1, 33, 1, 'black'); v.box(5, 2, 1, 1, 33, 1, 'black'); v.set(3, 32, 1, 'nougat'); v.set(4, 32, 1, 'nougat');
    v.box(1, 2, 6, 4, 37, 9, 'black'); v.box(2, 2, 4, 4, 46, 1, 'black'); v.box(1, 2, 6, 1, 37, 2, 'gold'); v.box(3, 2, 2, 1, 40, 3, 'gold'); // Hutband und Abzeichen bündig in der Hutfront
    v.hollow();
    return v;
  } },
];

const meer = [
  { id: 'piratenschiff', n: 'Piratenschiff Seeteufel', o: 'Karibik', f: 'Piraten trugen oft Ohrringe – angeblich, um damit ihr eigenes Begräbnis zu bezahlen.', b() {
    const v = V(); water(v, 0, 0, 16, 36, 0, 'blue', 'azure');
    for (let j = 0; j < 30; j++) {
      const t = j / 29, ww = Math.round(10 - Math.pow(Math.abs(t - 0.45) * 2, 2.2) * 6), xx = 8 - ww / 2 | 0;
      const hh = 9 + (j < 6 ? 6 : 0) + (j > 25 ? 3 : 0);
      for (let k = 0; k < hh; k++) for (let i = 0; i < ww; i++) {
        if (k > 2 && i > 0 && i < ww - 1 && k < hh - 1) continue;
        const c = k === hh - 1 ? 'dbrown' : (k === 6 ? 'gold' : (k > 3 && k < 6 && (i === 0 || i === ww - 1) && j % 3 === 1 ? 'black' : 'brown'));
        v.set(xx + i, 1 + k, 3 + j, c);
      }
      if (k3(j)) {}
    }
    function k3() { return false; }
    v.box(4, 3, 8, 30, 9, 1, 'tan');
    for (const [z, h] of [[9, 42], [18, 51], [27, 36]]) {
      v.part('bar', 7.5, z, 10, 'dbrown', { h, free: true });
      // Segel hängen am Mast
      for (const [yy, ww] of [[18, 10], [30, 8], [42, 6]]) if (yy < h) v.part('sail', 8 - ww / 2, z, yy + 1, 'white', { w: ww, d: 1, h: 9, free: true });
    }
    v.part('flag', 7.9, 9, 52, 'black', { w: 1, d: 1, h: 9, free: true });
    v.box(6, 30, 4, 2, 13, 3, 'dbrown'); v.box(7, 30, 2, 2, 16, 1, 'brown'); v.part('lamp', 6, 31, 16, 'black', { h: 6, free: true });
    fig(v, 6, 12, 10, 'red', 'black', 'black'); fig(v, 7, 25, 10, 'white', 'dblue', 'red');
    v.hollow();
    return v;
  } },
  { id: 'schatz', n: 'Schatzkiste', o: 'Totenkopf-Insel', f: 'Der berühmteste Piratenschatz, der von Kapitän Kidd, wird bis heute gesucht.', b() {
    const v = V(); base(v, 12, 10, 'tan'); water(v, 0, 8, 12, 2, 0);
    v.box(2, 2, 8, 5, 1, 9, 'brown'); for (const k of [2, 7]) v.walls(2, 2, 8, 5, k, 1, 'gold');
    v.box(5, 1, 2, 1, 4, 3, 'gold');
    v.box(2, 6, 8, 1, 10, 8, 'brown'); v.box(2, 6, 8, 1, 18, 1, 'gold'); v.box(3, 3, 6, 3, 9, 1, 'gold');
    for (let i = 3; i < 9; i++) for (let j = 3; j < 6; j++) if ((i + j) % 2) v.part('round', i, j, 10, i % 3 ? 'gold' : 'tred', { w: 1, d: 1, h: 1, free: true });
    for (const [x, z] of [[0, 1], [10, 2], [1, 7], [9, 6]]) v.part('round', x, z, 1, 'gold', { w: 1, d: 1, h: 1 });
    tree(v, 11, 0, 1, { trunk: 4, r: 2, leaf: 'lime', leaf2: 'green' });
    return v;
  } },
  { id: 'schildkroete', n: 'Meeresschildkröte', o: 'Great Barrier Reef', f: 'Meeresschildkröten kehren zum Eierlegen oft an genau den Strand zurück, an dem sie selbst geschlüpft sind.', b() {
    const v = V(); water(v, 0, 0, 14, 16, 0, 'teal', 'azure');
    v.ell(7, 1.8, 8, 4.2, 1.6, 5, 'green', (i, y, j) => ((i + j) % 3 === 0 && y > 3 ? 'dgreen' : (y < 4 ? 'lime' : 'green')));
    v.ell(7, 1.6, 14, 1.4, 1, 1.6, 'lime'); paintX(v, 0, 1, 4, 14, 'black'); paintX(v, 13, -1, 4, 14, 'black');
    for (const [x, z, w] of [[0, 9, 4], [10, 9, 4], [2, 3, 3], [9, 3, 3]]) v.box(x, z, w, 2, 1, 1, 'lime');
    v.part('round', 1, 1, 1, 'coral', { w: 1, d: 1, h: 3 }); v.part('round', 12, 14, 1, 'pink', { w: 1, d: 1, h: 3 });
    return v;
  } },
  { id: 'wal', n: 'Buckelwal', o: 'Nordatlantik', f: 'Buckelwale singen lange, komplexe Lieder, die man kilometerweit unter Wasser hört.', b() {
    const v = V(); water(v, 0, 0, 16, 30, 0, 'dblue', 'blue');
    // Körper: Bauch hell gestreift, Rücken dunkelblau
    v.ell(8, 3, 13, 4, 3, 9, 'dblue', (i, y, j) => (y < 5 ? ((j % 2) ? 'white' : 'lgray') : 'dblue'));
    v.ell(8, 2.4, 3.4, 1.5, 1, 2.6, 'dblue');
    // Brustflossen (lang, weiß) und Schwanzflosse
    // (Flossen greifen 2 Noppen in den Körper)
    for (const s of [-1, 1]) { const ex = s < 0 ? 4 : 12; let x = ex; while (x > 0 && x < 16 && !v.get(x, 5, 15)) x -= s; v.box(s < 0 ? x - 4 : x - 1, 14, 6, 3, 5, 1, 'white'); v.box(s < 0 ? x - 6 : x + 5, 15, 2, 2, 5, 1, 'white'); }
    v.box(4, 1, 8, 2, 5, 1, 'dblue'); // Schwanzflosse: eine 2×8-Platte quer über dem Schwanzstiel
    paintX(v, 0, 1, 10, 19, 'black'); paintX(v, 15, -1, 10, 19, 'black');
    { let top = 0; for (let y = 20; y > 0; y--) if (v.get(8, y, 15)) { top = y + 1; break; } for (let k = 0; k < 3; k++) v.part('round', 7.5, 14.5, top + k * 2, 'tblue', { w: 1, d: 1, h: 2, free: true }); }
    return v;
  } },
  { id: 'uboot', n: 'Forschungs-U-Boot', o: 'Tiefsee', f: 'Forschungs-U-Boote tauchen bis in 11.000 m Tiefe – dort ist der Druck 1.000-mal höher als an Land.', b() {
    const v = V(); base(v, 12, 22, 'dblue'); for (let i = 0; i < 12; i++) for (let j = 0; j < 22; j++) if ((i * 5 + j * 3) % 13 === 0) v.set(i, 0, j, 'tan');
    for (let j = 0; j < 18; j++) { const t = j / 17, r = 3 * Math.sqrt(Math.max(0.05, 1 - Math.pow(t * 2 - 1, 4))); discZ(v, 2 + j, 1, 3.4, 6, r, 'yellow', (rr) => (j > 4 && j < 14 && rr > 0.75 && j % 4 === 1 ? 'tblue' : 'yellow')); }
    v.box(5, 8, 3, 5, 15, 6, 'yellow'); v.box(6, 9, 1, 1, 21, 6, 'silver'); v.box(6, 9, 2, 1, 27, 1, 'silver');
    v.part('dish', 5, 10, 21, 'white', { w: 2, d: 2, h: 2, free: true });
    v.part('round', 1, 20, 1, 'coral', { w: 1, d: 1, h: 3 }); v.part('round', 10, 1, 1, 'green', { w: 1, d: 1, h: 6 });
    v.hollow();
    return v;
  } },
  { id: 'riff', n: 'Korallenriff', o: 'Rotes Meer', f: 'Korallenriffe bedecken weniger als 1 % des Meeresbodens, beherbergen aber ein Viertel aller Meerestiere.', b() {
    const v = V(); base(v, 18, 14, 'tan'); for (let i = 0; i < 18; i++) for (let j = 0; j < 14; j++) if ((i * 3 + j * 7) % 11 === 0) v.set(i, 0, j, 'lyellow');
    // Korallen: Stämme aus Rundsteinen mit Ästen (Platten, die den Stamm überlappen)
    for (const [x, z, h, c] of [[2, 3, 4, 'coral'], [6, 8, 3, 'purple'], [10, 4, 5, 'orange'], [14, 9, 3, 'dpink'], [8, 11, 2, 'yellow'], [15, 3, 3, 'pink']]) {
      let y = 1;
      for (let k = 0; k < h; k++) {
        v.part('round', x, z, y, c, { w: 1, d: 1, h: 3, free: true }); y += 3;
        // Ast: Platte liegt auf dem Stamm und ragt seitlich heraus, darauf die Astspitze
        if (k < h - 1) { const side = k % 2 ? 1 : -1; v.box(side < 0 ? x - 2 : x, z, 3, 1, y, 1, c); v.part('round', side < 0 ? x - 2 : x + 2, z, y + 1, c, { w: 1, d: 1, h: 2, free: true }); y += 1; }
      }
      v.part('dome', x, z, y, c, { w: 1, d: 1, h: 1, free: true });
    }
    v.part('rock', 1, 9, 1, 'dgray', { w: 3, d: 4, h: 4, free: true }); v.part('rock', 12, 1, 1, 'lgray', { w: 3, d: 3, h: 3, free: true });
    for (const [x, z] of [[1, 12], [5, 1], [16, 12], [12, 12]]) v.part('plant', x, z, 1, 'green', { h: 2, free: true });
    // Fische auf Stäben (wie im Bausatz)
    for (const [x, z, h, c] of [[5, 5, 12, 'orange'], [12, 7, 15, 'azure'], [9, 9, 10, 'yellow']]) { v.part('bar', x + 0.5, z, 1, 'tclear', { h, free: true }); v.box(x - 1, z, 4, 1, h + 1, 1, c); }
    v.ell(15, 0.8, 6.5, 1.5, 0.6, 1.5, 'red'); paint(v, 15, 2, 0, 1, 'black');
    return v;
  } },
  { id: 'strandhuette', n: 'Strandhütte', o: 'Südsee', f: 'Kokosnüsse können wochenlang im Meer treiben und an fernen Stränden neue Palmen wachsen lassen.', b() {
    const v = V(); base(v, 18, 16, 'tan'); water(v, 0, 11, 18, 5, 0, 'teal', 'azure');
    for (const [x, z] of [[3, 1], [10, 1], [3, 9], [10, 9]]) v.part('round', x, z, 1, 'brown', { w: 1, d: 1, h: 6, free: true });
    v.box(2, 1, 10, 9, 7, 1, 'brown'); v.walls(3, 2, 8, 7, 8, 9, 'tan', (i, j, k) => (k % 3 === 2 ? 'dtan' : 'tan'));
    v.part('door', 6, 2, 8, 'brown', { w: 2, d: 1, h: 7, c2: 'dtan' }); v.part('window', 3, 4, 10, 'brown', { w: 2, d: 1, h: 4, r: 1 });
    v.box(2, 1, 10, 9, 17, 1, 'dtan'); // Decke mit Dachüberstand
    v.sub('Dach', () => v.hip(2, 1, 10, 9, 18, 'lyellow', 'dtan'));
    // Treppe
    for (let s = 0; s < 3; s++) v.box(6, 0 - s + 0, 2, 1, 1, 6 - s * 2, 'brown'), v.box(6, 0, 2, 1, 1, 2, 'brown');
    // Palme: gebogener Stamm aus versetzten Rundsteinen, Palmwedel aus Blättern
    for (let k = 0; k < 6; k++) v.part('round', 14 + (k > 3 ? 1 : 0) * 0, 4, 1 + k * 3, 'brown', { w: 1, d: 1, h: 3, free: true });
    v.part('leaf', 12, 2, 19, 'green', { w: 5, d: 5, h: 1, free: true }); v.part('leaf', 12.5, 2.5, 20, 'lime', { w: 4, d: 4, h: 1, free: true });
    for (const [x, z] of [[13, 4], [15, 4]]) v.part('round', x, z, 21, 'dbrown', { w: 1, d: 1, h: 1, free: true });
    v.box(7, 12, 4, 1, 1, 1, 'red'); v.box(7, 12, 1, 1, 1, 1, 'white');
    fig(v, 12, 9, 1, 'orange', 'blue', 'black');
    return v;
  } },
];

const dinos = [
  { id: 'trex', n: 'T-Rex', o: 'Kreidezeit', f: 'Der T-Rex hatte die stärkste Bisskraft aller Landtiere – rund 6 Tonnen.', b() {
    const v = V(); base(v, 16, 24, 'lime'); for (let i = 0; i < 16; i++) for (let j = 0; j < 24; j++) if ((i * 3 + j * 5) % 13 === 0 && !(i >= 12 && i < 15 && j >= 1 && j < 4)) v.set(i, 1, j, 'green');
    // kräftige Beine mit Füßen
    for (const x of [4, 10]) { v.box(x - 1, 9, 3, 4, 1, 2, 'dgreen'); v.box(x, 10, 2, 2, 3, 14, 'green'); v.box(x - 1, 9, 4, 4, 13, 6, 'green'); }
    // Körper (schräg), Brust heller
    v.ell(8, 8.4, 11, 3.2, 2.8, 4.6, 'green', (i, y, j) => (y < 19 && j < 11 ? 'lime' : 'green'));
    // Schwanz nach hinten, leicht abfallend
    chain(v, 7, 2, 15, 1, 20, 0, 7, 3, 'green'); // waagerecht (balanciert den Körper)
    // Hals + Kopf mit Maul und Zähnen
    v.box(7, 6, 2, 3, 22, 9, 'green');
    // Kopf liegt auf dem Hals und kragt nach vorne aus (Maul-Linie und Zähne vorn)
    v.box(6, 0, 4, 8, 28, 8, 'green'); v.box(6, 0, 4, 4, 30, 1, 'dgreen'); v.box(6, 0, 4, 1, 31, 1, 'white');
    v.set(6, 34, 4, 'tyellow'); v.set(9, 34, 4, 'tyellow'); v.set(6, 34, 5, 'black'); v.set(9, 34, 5, 'black');
    // kleine Ärmchen
    v.box(6, 5, 1, 3, 20, 1, 'green'); v.box(9, 5, 1, 3, 20, 1, 'green');
    // Rückenzacken
    for (let j = 8; j < 16; j += 2) paintX(v, 8, 0, 0, j, 'dgreen'), v.box(8, j, 1, 1, 26 - Math.abs(j - 11), 1, 'dgreen');
    v.part('plant', 1, 2, 1, 'green', { h: 2, free: true }); v.part('plant', 14, 20, 1, 'green', { h: 2, free: true }); v.part('rock', 12, 1, 1, 'lgray', { w: 3, d: 3, h: 3, free: true });
    return v;
  } },
  { id: 'triceratops', n: 'Triceratops', o: 'Kreidezeit', f: 'Triceratops heißt „Dreihorn-Gesicht“. Sein Nackenschild war bis zu 1 m breit.', b() {
    const v = V(); base(v, 16, 22, 'tan'); for (let i = 0; i < 16; i++) for (let j = 0; j < 22; j++) if ((i * 5 + j * 3) % 11 === 0) v.set(i, 1, j, 'dtan');
    for (const [x, z] of [[4, 6], [10, 6], [4, 14], [10, 14]]) { v.box(x, z, 2, 2, 1, 8, 'orange'); v.box(x, z, 2, 1, 1, 1, 'dbrown'); }
    v.ell(8, 4.6, 11, 4, 2.8, 6, 'orange', (i, y, j) => (y > 15 && (i + j) % 3 === 0 ? 'nougat' : 'orange'));
    chain(v, 7, 2, 17, 1, 10, -1.4, 5, 3, 'orange');
    // Nackenschild, Kopf, Hörner
    // Kopf greift in den Körper, Nackenschild steht hinten auf dem Kopf, Hörner oben
    v.box(6, 0, 4, 6, 12, 6, 'orange');
    discZ(v, 5, 1, 9.6, 8, 3, 'nougat', (r) => (r > 0.8 ? 'brown' : 'nougat'));
    v.part('cone', 7.5, 0, 18, 'white', { w: 1, d: 1, h: 3, free: true });
    v.part('cone', 6, 2, 18, 'white', { w: 1, d: 1, h: 6, free: true }); v.part('cone', 9, 2, 18, 'white', { w: 1, d: 1, h: 6, free: true });
    v.set(6, 15, 1, 'black'); v.set(9, 15, 1, 'black');
    return v;
  } },
  { id: 'brachio', n: 'Brachiosaurus', o: 'Jurazeit', f: 'Der Brachiosaurus war bis zu 13 m hoch und fraß täglich mehrere Hundert Kilo Blätter.', b() {
    const v = V(); base(v, 16, 26, 'lime'); tree(v, 2, 22, 1, { trunk: 7, r: 2.6 }); tree(v, 13, 2, 1, { trunk: 3, r: 2 });
    for (const [x, z] of [[5, 8], [9, 8], [5, 15], [9, 15]]) v.box(x, z, 2, 2, 1, 19, 'sblue');
    v.ell(8, 8.2, 12, 3.8, 2.8, 6, 'sblue', (i, y, j) => (y < 18 ? 'lgray' : 'sblue'));
    // langer Hals nach vorne oben, Schwanz nach hinten unten
    chain(v, 7, 2, 7, -0.25, 24, 3, 13, 4, 'sblue');
    v.box(6, 2, 4, 3, 60, 4, 'sblue'); v.box(7, 1, 2, 2, 60, 3, 'sblue'); v.set(6, 62, 2, 'black'); v.set(9, 62, 2, 'black');
    chain(v, 7, 2, 18, 1, 16, -1.3, 8, 3, 'sblue'); v.box(7, 25, 2, 1, 1, 6, 'sblue'); // Schwanzspitze berührt den Boden
    return v;
  } },
  { id: 'vulkan', n: 'Vulkan', o: 'Urzeit-Insel', f: 'Auf der Erde gibt es rund 1.500 aktive Vulkane – viele davon unter dem Meer.', b() {
    const v = V(); base(v, 22, 22, 'dgray'); water(v, 0, 0, 22, 2, 0, 'blue', 'azure');
    for (let lv = 0; lv < 12; lv++) v.cyl(11, 12, 9.5 - lv * 0.72, 1 + lv * 3, 3, 'dgray', 0, (i, k, j, c, a) => (Math.abs(a - 1.2) < 0.25 && lv > 2 ? 'orange' : ((i * 3 + j + lv) % 7 === 0 ? 'black' : (lv > 9 ? 'dbrown' : c))));
    v.cyl(11, 12, 1.8, 34, 3, 'torange'); v.cyl(11, 12, 1, 37, 2, 'tyellow');
    for (let k = 0; k < 5; k++) v.part('round', 10.5, 11.5, 39 + k * 3, k % 2 ? 'lgray' : 'white', { w: 2 - (k > 2 ? 1 : 0), d: 2 - (k > 2 ? 1 : 0), h: 3, free: true });
    for (const [x, z] of [[2, 4], [18, 18], [3, 19]]) tree(v, x, z, 1, { trunk: 3, r: 1.6, leaf: 'lime' });
    v.hollow();
    return v;
  } },
  { id: 'flugsaurier', n: 'Flugsaurier', o: 'Kreidezeit', f: 'Der Quetzalcoatlus hatte eine Flügelspannweite von etwa 11 m – so groß wie ein kleines Flugzeug.', b() {
    const v = V(); base(v, 10, 10, 'dgray'); v.part('rock', 1, 1, 1, 'lgray', { w: 8, d: 8, h: 6, free: true });
    v.box(4, 4, 2, 2, 7, 6, 'lgray'); // Ständer steht auf dem Felsen
    // Körper, Kopf mit Kamm und Schnabel
    v.box(4, 3, 2, 4, 13, 3, 'orange'); v.box(4, 2, 2, 2, 16, 3, 'orange'); v.box(4, 0, 2, 3, 17, 1, 'yellow'); v.box(4, 3, 2, 2, 19, 3, 'orange'); v.box(4, 4, 2, 1, 22, 2, 'dred');
    v.set(4, 18, 2, 'black'); v.set(5, 18, 2, 'black');
    // Flügel: Platten, nach außen schmaler
    // Flügel: drei Lagen, jede liegt mit einer Reihe auf der inneren (leicht nach oben gestellt, außen schmaler)
    for (const s of [-1, 1]) {
      v.box(s < 0 ? 1 : 5, 4, 4, 4, 16, 1, 'dred'); v.box(s < 0 ? -2 : 8, 4, 4, 3, 17, 1, 'dred'); v.box(s < 0 ? -4 : 11, 4, 3, 2, 18, 1, 'brown');
    }
    return v;
  } },
  { id: 'stego', n: 'Stegosaurus', o: 'Jurazeit', f: 'Der Stegosaurus hatte ein Gehirn so groß wie eine Walnuss – bei einem Körper so groß wie ein Bus.', b() {
    const v = V(); base(v, 14, 24, 'lime');
    for (const [x, z] of [[3, 7], [9, 7], [3, 14], [9, 14]]) v.box(x, z, 2, 2, 1, 7, 'teal');
    v.ell(7, 4.4, 11, 3.4, 2.4, 6.2, 'teal', (i, y, j) => (y < 8 ? 'sgreen' : 'teal'));
    chain(v, 6, 2, 17, 1, 8, -0.8, 6, 3, 'teal');
    // Schwanzstacheln oben auf der Schwanzspitze
    for (const x of [6, 7]) { let t = 0; for (let y = 20; y > 0 && !t; y--) if (v.get(x, y, 22)) t = y + 1; v.part('cone', x, 22, t, 'white', { w: 1, d: 1, h: 3, free: true }); }
    chain(v, 6, 2, 4, -1, 7, -0.8, 3, 3, 'teal');
    v.box(6, 1, 2, 2, 3, 4, 'teal'); v.set(6, 6, 1, 'black'); v.set(7, 6, 1, 'black');
    // Rückenplatten (Dachsteine) abwechselnd rot/orange entlang der Wirbelsäule
    for (let j = 6; j < 18; j += 2) { let top = 0; for (let y = 30; y > 0; y--) if (v.get(7, y, j)) { top = y + 1; break; } if (top) { v.part('slope', 5, j, top, j % 4 === 2 ? 'orange' : 'red', { w: 1, d: 2, r: 3, free: true }); v.part('slope', 7, j, top, j % 4 === 2 ? 'orange' : 'red', { w: 1, d: 2, r: 1, free: true }); } }
    return v;
  } },
  { id: 'nest', n: 'Dino-Nest', o: 'Ausgrabungsstätte', f: 'Dinosaurier-Eier waren erstaunlich klein – selbst die größten nur etwa so groß wie ein Fußball.', b() {
    const v = V(); base(v, 12, 12, 'tan');
    v.cyl(6, 6, 5, 1, 3, 'brown', 1.5, (i, k, j) => ((i + j + k) % 4 === 0 ? 'dbrown' : 'tan')); v.cyl(6, 6, 3.6, 1, 1, 'dtan');
    for (const [x, z, c] of [[4, 4, 'white'], [7, 4, 'lyellow'], [5, 7, 'white'], [8, 7, 'sky']]) v.ell(x + 0.5, 1.6, z + 0.5, 1.1, 1.3, 1.1, c, (i, y, j) => ((i + y + j) % 5 === 0 ? 'lgray' : c));
    v.ell(7, 2.9, 7.5, 0.8, 0.8, 0.8, 'lime'); v.set(6, 7, 8, 'black');
    for (const [x, z] of [[0, 0], [11, 11], [11, 0]]) v.part('bush', x, z, 1, 'green', { h: 2 });
    return v;
  } },
  { id: 'ausgrabung', n: 'Ausgrabung', o: 'Museum für Naturkunde', f: 'Im Berliner Naturkundemuseum steht das höchste aufgebaute Dinosaurierskelett der Welt – ein Giraffatitan.', b() {
    const v = V(); base(v, 22, 14, 'dtan'); for (let i = 0; i < 22; i++) for (let j = 0; j < 14; j++) if ((i + j * 3) % 5 === 0) v.set(i, 1, j, 'tan');
    v.walls(0, 0, 22, 14, 1, 3, 'brown');
    const bone = 'white';
    for (let j = 2; j < 20; j++) v.set(j, 2, 7, bone);
    for (let j = 6; j < 15; j += 2) { v.set(j, 2, 5, bone); v.set(j, 2, 6, bone); v.set(j, 2, 8, bone); v.set(j, 2, 9, bone); }
    v.box(18, 5, 3, 4, 2, 1, bone); v.box(19, 5, 1, 4, 3, 1, 'lgray');
    for (const [x, z] of [[6, 3], [12, 3], [6, 10], [12, 10]]) v.box(x, z, 1, 2, 2, 1, bone);
    fig(v, 3, 10, 1, 'orange', 'dtan', 'dtan'); v.part('bar', 5, 10, 2, 'silver', { h: 4, free: true });
    v.part('lamp', 20, 1, 1, 'black', { h: 11 }); v.box(15, 11, 3, 2, 1, 3, 'tan');
    return v;
  } },
];

export const SERIES_B = [
  { id: 'garten', n: 'Garten & Park', c: '#a5c93a', ic: '🌷', sets: garten },
  { id: 'weltraum', n: 'Weltraum', c: '#6c3d99', ic: '🚀', sets: weltraum },
  { id: 'welt', n: 'Wahrzeichen der Welt', c: '#d9a72e', ic: '🗼', sets: welt },
  { id: 'winter', n: 'Winterzauber', c: '#9fd3ef', ic: '⛄', sets: winter },
  { id: 'meer', n: 'Piraten & Meer', c: '#1b9a8e', ic: '🏴‍☠️', sets: meer },
  { id: 'dinos', n: 'Dino-Welt', c: '#7a4a2a', ic: '🦕', sets: dinos },
];
