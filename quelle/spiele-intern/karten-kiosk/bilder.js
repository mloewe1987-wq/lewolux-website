// Lädt echte Bilder aus assets/ – fehlt eins, kommt der Platzhalter. Nie ein kaputtes Bild.
import { platzhalter } from './platzhalter.js';
let teams = [];
export const setzeTeams = t => { teams = t; };
const speicher = new Map();
export const fehlt = new Set();
/** -> Promise<{url, echt}>, url kann null sein (kein Bild, kein Platzhalter) */
export function lade(name) {
  if (speicher.has(name)) return speicher.get(name);
  // Bild kam zu spät oder erst beim nächsten Versuch: überall austauschen
  const nachtrag = url => { if (!fehlt.has(name)) return; fehlt.delete(name); speicher.set(name, Promise.resolve({ url, echt: true })); for (const e of document.querySelectorAll('img')) if (e._name === name) { e.src = url; e.classList.remove('ersatzbild'); } dispatchEvent(new CustomEvent('bildda', { detail: name })); };
  const nochmal = v => { if (v > 3 || !fehlt.has(name)) return; setTimeout(() => { if (!fehlt.has(name)) return; const j = new Image(); j.onload = () => nachtrag(j.src); j.onerror = () => nochmal(v + 1); j.src = `assets/${name}.webp`; }, [0, 4000, 15000, 45000][v]); };
  const p = new Promise(gut => {
    const i = new Image(); let fertig = false;
    const ende = echt => {
      if (fertig) return; fertig = true;
      if (!echt) { fehlt.add(name); }
      gut({ url: echt ? i.src : platzhalter(name, teams), echt });
    };
    i.onload = () => { if (fertig) nachtrag(i.src); else ende(i.naturalWidth > 0); }; i.onerror = () => { ende(false); nochmal(1); }; setTimeout(() => ende(false), 9000);
    i.src = `assets/${name}.webp`;
  });
  speicher.set(name, p); return p;
}
const LEER = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export function bild(name, klasse = '') {
  const i = document.createElement('img'); i.alt = ''; i.draggable = false; i.className = klasse; i.src = LEER; setze(i, name); return i;
}
export function setze(i, name) {
  if (i._name === name) return; i._name = name;
  lade(name).then(r => { if (i._name === name && r.url) i.src = r.url; });
}
