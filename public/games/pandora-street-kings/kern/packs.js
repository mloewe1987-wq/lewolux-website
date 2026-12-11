// Pack-Modus für die Artefakt-Fassung (max. 512 Dateien): Bilder/SFX liegen gebündelt in packs/*.pack.webp bzw. sfx.pack.mp3,
// Adressen in packs/index.json. Ob Packs benutzt werden, entscheidet data.js: gibt es packs/index.json
// (tools/build-varianten.py ohne --ohne-packs), ist der Pack-Modus an. Ohne Packs lädt alles direkt aus assets/ (Entwicklungsfassung). Musik bleibt immer Einzeldatei.
let aktiv = false, idx = null; const packs = new Map(), urls = new Map();
export function setzePackModus(an, index = null) { aktiv = !!an; if (index) idx = Promise.resolve(index); }
export const packModus = () => aktiv;
const ladeIdx = () => idx || (idx = fetch('packs/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
const ladePack = n => { if (!packs.has(n)) packs.set(n, fetch('packs/' + n).then(r => r.arrayBuffer())); return packs.get(n); };
// ArrayBuffer einer Datei (SFX): aus dem Pack oder direkt aus assets/
export async function puffer(pfad) {
  if (!aktiv || pfad.startsWith('music/')) { const r = await fetch('assets/' + pfad); return r.ok ? r.arrayBuffer() : null; }
  const i = (await ladeIdx())[pfad]; if (!i) return null;
  const ab = await ladePack(i[0]); return ab.slice(i[1], i[1] + i[2]);
}
// URL eines Bildes: blob-URL aus dem Pack oder assets/-Pfad
export function url(pfad) {
  if (!aktiv) return Promise.resolve('assets/' + pfad);
  if (urls.has(pfad)) return urls.get(pfad);
  const p = (async () => { const i = (await ladeIdx())[pfad]; if (!i) return null; const ab = await ladePack(i[0]); return URL.createObjectURL(new Blob([new Uint8Array(ab, i[1], i[2])], { type: i[3] })); })();
  urls.set(pfad, p); return p;
}
