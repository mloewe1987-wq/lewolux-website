// Master-Sets aller Serien (ein Modul pro Serie, damit parallel gebaut werden kann).
// Dynamisch geladen: ein Fehler in EINER Master-Datei (z. B. Tippfehler) legt nicht das ganze Spiel lahm –
// dann fehlt nur dieses Master-Set (Fehler steht in der Konsole). statik.mjs prüft vor jedem Deploy alle Dateien mit node --check.
const IDS = ['kueste', 'newyork', 'hof', 'burg', 'autos', 'bahn', 'zimmer', 'garten', 'weltraum', 'welt', 'winter', 'meer', 'dinos'];
const res = await Promise.allSettled(IDS.map((id) => import(`./${id}.js`)));
export const MASTERS = {};
res.forEach((r, i) => {
  if (r.status === 'fulfilled' && r.value.MASTER) { MASTERS[IDS[i]] = r.value.MASTER; r.value.MASTER.src = 'masters/' + IDS[i] + '.js'; }
  else console.error('Klickwerk: Master-Set „' + IDS[i] + '“ konnte nicht geladen werden', r.reason);
});
