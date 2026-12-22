// Karten-Kiosk – die EINE Layout-Tabelle. Alle Positionen und Größen der Laden-Objekte.
// Jeder Wert ist [klein, groß]; dazwischen wird passend zur Bühne gemischt.
//   hoch: Bühne 390 breit, 640–880 hoch   (Mischung über die Höhe, 640 … 844)
//   quer: Bühne 390 hoch,  620–900 breit  (Mischung über die Breite, 620 … 844)
// x = Mitte des Objekts, u = Unterkante (Füße!), b = Breite, h = Höhe, z = Ebene.
// Bilder werden unten-mittig in ihre Box gesetzt – echte Bilder also ohne Rand zuschneiden.
export const LAYOUT = {
  hoch: {
    boden:     { y: [220, 250] },                       // Kante Wand/Boden (nur Platzhalter-Raum)
    raum:      { zoom: 1.27, x: 0.66, unten: true },    // Höhe = Bühne × zoom, x = Bildstelle in der Bühnenmitte, unten bündig
    regal:     { x: 172, u: [288, 328], b: 334, h: [224, 262], z: 20 },
    deko1:     { x: 370, u: [408, 498], b: 26,  h: [28, 34],  z: 42 },   // Pokal auf der Theke
    deko2:     { x: 24,  u: [458, 544], b: 44,  h: [54, 70],  z: 40 },   // Pflanze neben der Schlange
    deko3:     { x: 142, u: [552, 710], b: 28,  h: [26, 32],  z: 62 },   // Fußball
    deko4:     { x: 364, u: [118, 126], b: 46,  h: [62, 70],  z: 19, haengt: true }, // Lampe, hängt von der Decke (Kabel hinter der Kopfzeile)
    deko5:     { x: 328, u: [456, 540], b: 74,  h: [30, 34],  z: 43, haengt: true }, // Wimpel an der Theke
    deko6:     { x: 195, u: [552, 716], b: 330, h: [84, 132], z: 3 },    // runder Teppich (liegt flach)
    kunde:     { x: 228, abstand: 64, u: [458, 544], b: 66, h: [102, 138], z: 42 },
    blase:     { x: 222, u: [352, 404], b: 76,  h: [62, 76],  z: 50 },
    verkaeufer:{ x: 326, u: [432, 512], b: 88,  h: [112, 146], z: 40 },
    kasse:     { x: 326, u: [462, 550], b: 126, h: [72, 92],  z: 41 },
    tisch:     { x: 66,  u: [546, 704], b: 122, h: [72, 104], z: 60 },
    helfer:    { x: 172, u: [532, 672], b: 62,  h: [76, 110], z: 58 },
    fan:       { x: 232, u: [546, 704], b: 58,  h: [84, 116], z: 61 },
    vitrine:   { x: 326, u: [546, 708], b: [62, 96], h: [82, 136], z: 60 },
    knoepfe:   { x: [80, 195, 310], u: [634, 836], b: [80, 96], quer: false },
    hud:       { y: 4 },
  },
  quer: {
    boden:     { y: [120, 120] },
    raum:      { zoom: 0, x: 0.5, kante: 250 },         // zoom 0 = volle Breite; Bodenkante am linken Bildrand auf y = kante
    regal:     { x: [178, 222], u: 270, b: [344, 430], h: 210, z: 20 },
    deko1:     { x: [434, 550], u: 342, b: 28, h: 30, z: 42 },
    deko2:     { x: [22, 30], u: 385, b: 38, h: 60, z: 44 },
    deko3:     { x: [458, 588], u: 386, b: 24, h: 24, z: 59 },
    deko4:     { x: [432, 500], u: 84, b: 60, h: 84, z: 19, haengt: true },
    deko5:     { x: [394, 502], u: 380, b: [74, 80], h: 32, z: 43, haengt: true },
    deko6:     { x: [250, 330], u: 388, b: [430, 560], h: 80, z: 3 },
    kunde:     { x: [190, 240], abstand: [58, 72], u: 386, b: 62, h: 112, z: 42 },
    blase:     { x: [254, 312], u: 340, b: 70, h: 66, z: 50, seite: true },
    verkaeufer:{ x: [392, 500], u: 362, b: 76, h: 106, z: 40 },
    kasse:     { x: [392, 500], u: 386, b: [124, 140], h: 78, z: 41 },
    tisch:     { x: [396, 500], u: 246, b: [82, 116], h: [78, 96], z: 60 },
    helfer:    { x: [304, 388], u: 385, b: 48, h: 94, z: 43 },
    fan:       { x: [490, 640], u: 384, b: 58, h: 108, z: 61 },
    vitrine:   { x: [482, 640], u: 248, b: [72, 78], h: [100, 108], z: 60 },
    knoepfe:   { x: 0, rechts: 52, u: [166, 268, 370], b: 90, quer: true },
    hud:       { y: 4 },
  },
};
// raum.webp: Bodenkante am linken Bildrand (Anteil der Höhe)
export const RAUM = { b: 1080, h: 1883, kanteLinks: 0.57 };
// Regal-Bild mit 3 Brettern. Alle Werte als Anteil der Regal-Höhe:
//   o = Tippfläche oben, i = Fach innen oben, brett = hier stehen die Päckchen, u = Tippfläche unten, n = Fächer je Brett
export const REGAL = { links: 0.05, rechts: 0.95, bretter: [
  { o: 0.03, i: 0.085, brett: 0.352, u: 0.372, n: 4 }, { o: 0.372, i: 0.378, brett: 0.634, u: 0.655, n: 3 }, { o: 0.655, i: 0.662, brett: 0.908, u: 0.945, n: 3 }] };
// Fingerspitze im Bild ui/hand (Anteil von Breite/Höhe)
export const HAND = { b: 72, h: 67, x: 0.96, y: 0.05 };
// Karten: Höhe/Breite und Bild-Fenster je Rahmen [links, oben, rechts, unten] in Anteilen (aus rahmen-loch.json, ui/rahmenN 600×816)
export const KARTE = { v: 816 / 600, fenster: [[0.125, 0.092, 0.877, 0.906], [0.128, 0.097, 0.87, 0.902], [0.135, 0.103, 0.868, 0.896], [0.15, 0.112, 0.855, 0.888], [0.162, 0.123, 0.842, 0.879], [0.132, 0.102, 0.868, 0.9]] };

export function mische(w, t) { return Array.isArray(w) ? w[0] + (w[1] - w[0]) * t : w; }
