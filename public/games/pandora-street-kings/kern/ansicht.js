// Schnittstelle kern → Variante (Darstellung). Der Kern kennt KEIN Layout: Er beschreibt, WAS gezeigt werden soll
// (Szene mit Optionen, Toast, Comic-Seite …), die Variante entscheidet, WIE. Jede Variante (varianten/<x>/js/main.js)
// meldet ihre Darstellung beim Start mit setzeAnsicht({...}) an. Vollständige Beschreibung: docs/80-technik.md Kap. „Varianten-Architektur“.
export const V = { comic: {} };

// Pflicht-Funktionen der Darstellung (fehlt eine, meldet setzeAnsicht einen Fehler in der Konsole)
export const PFLICHT = [
  'refresh', 'toast', 'szene', 'schliesseSzene', 'szeneOffen', 'ergebnis', 'geldFlug', 'ticker',
  'reiseStart', 'reiseEnde', 'animiere', 'oeffneKarte', 'zeigeAutos', 'laden', 'garage', 'hehler', 'lackiererei', 'inventar',
  'startSpielUI',
];
export const PFLICHT_COMIC = ['oeffne', 'zeige', 'schliesse', 'offen', 'platzhalter'];
// Freiwillige Haken (dürfen fehlen): jobFortschritt(status), nachItem(), nachImport()

// Layout-Werte, die Spielregeln berühren. Die Variante darf sie setzen; Standard = Verhalten der Handy-Variante.
export const LAYOUT = {
  maxAktionen: null,      // () => Anzahl sichtbarer Aktionen in „Hier & jetzt“ (null = balance.json: Handy 7, ab pcAbBreite px 10)
  kleineBilder: null,     // () => true lädt zuerst die 640-px-Ortsbilder (null = Fensterbreite < 700 px)
};

export function setzeAnsicht(impl, layout = {}) {
  const { comic, ...rest } = impl;
  Object.assign(V, rest); Object.assign(V.comic, comic || {});
  Object.assign(LAYOUT, layout);
  const fehlt = [...PFLICHT.filter(n => typeof V[n] !== 'function'), ...PFLICHT_COMIC.filter(n => typeof V.comic[n] !== 'function').map(n => 'comic.' + n)];
  if (fehlt.length) console.error('Variante unvollständig – fehlende Darstellungs-Funktionen:', fehlt.join(', '));
  return fehlt;
}

// Kennung der laufenden Variante (aus <html data-variante="…">) – bestimmt u. a. den Spielstand-Schlüssel
export const VARIANTE = (typeof document !== 'undefined' && document.documentElement.dataset.variante) || 'handy';
