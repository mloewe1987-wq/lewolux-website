// Karten-Kiosk – die EINE Datentabelle: alle Zahlen des Spiels. Nur ganze Münzen!
export const DATEN = {
  startMuenzen: 10,
  einkauf: 1,                                   // Münzen je Päckchen
  verkauf: [2, 2, 2, 3, 3, 3, 3, 4, 4, 4],      // Verkaufspreis je Team (Reihenfolge wie TEAMS)
  kartenwert: { 1: 1, 2: 3, 3: 6, 4: 12, 5: 25, 6: 30 },
  chance: { 1: 55, 2: 27, 3: 12, 4: 5, 5: 1 },  // Prozent je Karte
  kartenProPack: 3,
  garantieSuper: 5,                             // spätestens jedes 5. Päckchen Super oder besser
  garantieRegenbogen: 40,                       // spätestens jedes 40. Päckchen Regenbogen
  pechNeu: 2,                                   // nach 2 Päckchen ohne neue Karte kommt sicher eine neue
  epischProPack: 0.02,                          // Chance je normalem Päckchen auf eine epische Karte
  glitzer: { preis: 30, abStufe: 3, chance: 0.12, garantie: 5 }, // Glitzer-Päckchen: 1 Super sicher; das 1. bringt sicher eine epische Karte, danach spätestens jedes 5.
  neuBevorzugt: 5,                              // in den ersten 5 Päckchen je Team möglichst neue Karten

  schlangeMax: 3,
  kundePause: 1.6,                              // Sekunden, bis der nächste Kunde nachrückt
  bedienPause: 0.7,                             // Schutz gegen Doppel-Tippen
  fuellPause: 0.6,
  kaufPause: 0.8,
  packPause: 0.8,
  legePause: 0.3,
  kundenArten: 8,
  gratisPacks: 3,                               // Hilfe-Lieferung bei 0 Münzen

  fachPlatz: [5, 6, 7, 8, 10],
  vitrinePlatz: [2, 3, 4, 5, 6],
  vitrineZeit: { 1: 20, 2: 28, 3: 40, 4: 55, 5: 75, 6: 90 }, // Sekunden bis ein Kunde kauft
  vitrineAbstand: 4,                            // Mindestabstand zwischen zwei Vitrinen-Käufen
  dekoTempo: 0.1,                               // je Deko kommen Kunden 0,1 s schneller
  helferFuellZeit: 2.5,
  helferBedienZeit: 5,

  tagesgeschenk: 10,                            // Münzen, dazu 1 Gratis-Päckchen zum Aufreißen
  geschenkAbSterne: 6,
  albumBelohnung: 100,                          // Münzen für ein volles Team, dazu 1 Gratis-Päckchen

  // Sterne (= zufriedene Kunden), ab denen die Laden-Stufe erreicht ist; danach alle +350
  stufen: [0, 26, 80, 170, 300, 470, 680, 930, 1220, 1550],
  stufeDanach: 350,

  // Ausbau: [Preis, nötige Laden-Stufe]
  ausbau: {
    team:    [[25, 2], [45, 3], [70, 4], [100, 5], [130, 6], [150, 7], [170, 8], [190, 9], [200, 10]],
    fach:    [[10, 1], [40, 2], [100, 5], [200, 8]],
    vitrine: [[12, 1], [50, 3], [120, 6], [200, 9]],
    deko:    [[10, 1], [30, 2], [70, 4], [120, 6], [180, 8], [200, 10]],
    tisch:   [[60, 3]],
    helfer:  [[120, 5], [200, 7]],
  },
  maxMuenzen: 999999,
};
