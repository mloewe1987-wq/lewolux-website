// Karten-Kiosk – Oberfläche. Alle Regeln stehen in logik.js, Zahlen in daten.js, Positionen in layout.js.
import { DATEN as D } from './daten.js';
import { erstelleSpiel, ladeText, pruefeDaten } from './logik.js';
import { LAYOUT, REGAL, RAUM, KARTE, HAND, mische } from './layout.js';
import { bild, setze, lade, setzeTeams, fehlt } from './bilder.js';
import { kurz, RAHMENFARBE } from './platzhalter.js';
import * as Ton from './ton.js';

// Kartenliste: ohne sie wird NIE gespielt oder gespeichert (sonst gingen Karten verloren).
let daten = null;
for (let v = 0; v < 4 && !daten; v++) {
  if (v) await new Promise(r => setTimeout(r, 500 * v));
  try { const d = await import('./karten.js' + (v ? '?v=' + Date.now() : '')), f = pruefeDaten(d.TEAMS, [...d.KARTEN, ...d.EPISCHE_KARTEN]); if (f.length) console.warn('karten.js fehlerhaft:', f.slice(0, 5)); else daten = d; } catch { /* nochmal */ }
}
if (!daten) { window.kkFehler?.(); throw new Error('karten.js nicht geladen'); }
const TEAMS = daten.TEAMS, EPISCH = daten.EPISCH, KARTEN = [...daten.KARTEN, ...daten.EPISCHE_KARTEN], welt = { teams: TEAMS, karten: KARTEN, daten: D };
const SEITEN = [...TEAMS, EPISCH], teamVon = k => SEITEN.find(x => x.id === k.team);   // Albumseiten
setzeTeams(SEITEN);

// ================= Speicher =================
const KEY = 'kicker_kiosk_v1', KEY2 = KEY + '_sicher', KEYO = KEY + '_opt', KEYF = KEY + '_fenster', ICH = Math.random().toString(36).slice(2);   // KEYF: welches Fenster gerade spielt
const hol = k => { try { return localStorage.getItem(k); } catch { return null; } };
const leg = (k, w) => { try { localStorage.setItem(k, w); return true; } catch { return false; } };
const ladeStand = () => ladeText(hol(KEY) || '', welt) || ladeText(hol(KEY2) || '', welt);
let letzter = hol(KEY), speichern = 0, gewarnt = false, passiv = false;   // letzter = was DIESES Fenster zuletzt gelesen/geschrieben hat
const spiel = erstelleSpiel({ ...welt, stand: ladeStand() });
function sichere(neu = false) {
  if (passiv) return;
  const da = hol(KEY); if (!neu && da !== null && da !== letzter) { fremderStand(); return; }   // ein anderes Fenster hat gespielt
  const t = spiel.text(); let gut = leg(KEY, t);
  if (!gut) { try { localStorage.removeItem(KEY2); } catch { /* gesperrt */ } gut = leg(KEY, t); }
  if (gut) { letzter = t; if (neu || ++speichern % 20 === 1) leg(KEY2, t); }
  else if (!gewarnt) { gewarnt = true; melde('ui/knopf-album', 'Speichern geht hier nicht. Bitte Eltern fragen!'); }
}
/** Stand aus dem Speicher übernehmen */
function uebernimm() { const n = ladeStand(); if (!n) return; while (stapel.length) schliesse(undefined, true); spiel.lade(n); letzter = hol(KEY); spiel.holeEreignisse(); spiel.geaendert(); zeichneAlles(); }
/** Zwei Fenster: nur eins spielt, das andere wartet mit einem großen Knopf. */
function fremderStand() {
  if (passiv) return; if (!gestartet) { uebernimm(); return; }
  passiv = true; Ton.pause(true); const p = el('div', '', buehne); p.id = 'pause'; el('div', 'pausentext', p, 'Das Spiel ist noch woanders offen.');
  const k = el('button', 'gross', p); k.append(bild('ui/knopf-pack')); el('span', '', k, 'Hier spielen'); knopf(k, 'hier', weiterHier);
}
function weiterHier() { if (!passiv) return; $('#pause')?.remove(); uebernimm(); passiv = false; leg(KEYF, ICH); Ton.pause(false); sichere(true); zeigeOffenenZug(); }
const opt = { ton: 1, musik: 1 };
try { const o = JSON.parse(hol(KEYO) || '{}'); if (o && o.ton === 0) opt.ton = 0; if (o && o.musik === 0) opt.musik = 0; } catch { /* Standard */ }
Ton.stelle(!!opt.ton, !!opt.musik);
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ================= Helfer =================
const $ = s => document.querySelector(s);
const el = (tag, klasse = '', eltern = null, text = null) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text !== null) e.textContent = text; if (eltern) eltern.append(e); return e; };
const lege = (e, x, y, b, h) => { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = b + 'px'; if (h !== undefined) e.style.height = h + 'px'; return e; };
const spaeter = (ms, f) => setTimeout(f, ms);
function neuAnim(e, k) { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); }
const preisEl = (n, k = '') => { const p = el('span', 'preis ' + k); p.append(bild('ui/muenze')); el('span', '', p, n); return p; };
const knopf = (e, id, f) => { e.dataset.f = id; e._tipp = () => { if (e.disabled) return; if (!id.startsWith('fach')) aktiv(); f(); }; e.addEventListener('click', ev => { ev.stopPropagation(); if (ev.detail === 0) e._tipp(); }); return e; };
const finger = new Map(); let tippSperre = 0;
const sperreTipps = (ms = 350) => { tippSperre = performance.now() + ms; };   // nach Öffnen/Schließen: Doppeltipps treffen nicht das, was darunter liegt
const unter = ev => { const t = document.elementFromPoint(ev.clientX, ev.clientY); return t && { k: t.closest('[data-f]'), b: t.closest('.blatt') }; };
addEventListener('pointerdown', ev => { mitTasten = false; setzeFokus(null); Ton.start(); if (ev.button > 0) return; const u = unter(ev); if (u) finger.set(ev.pointerId, { f: u.k?.dataset.f, k: u.k, b: u.b, x: ev.clientX, y: ev.clientY, aus: performance.now() < tippSperre }); }, true);
addEventListener('pointercancel', ev => finger.delete(ev.pointerId), true);
addEventListener('pointerup', ev => {
  Ton.start(); const a = finger.get(ev.pointerId); finger.delete(ev.pointerId); if (!a || a.aus || performance.now() < tippSperre) return;
  const u = unter(ev) || {}, weg = Math.hypot(ev.clientX - a.x, ev.clientY - a.y) / M;
  let k = a.f && u.k?.dataset.f === a.f ? u.k : a.f && weg < 40 && a.k?.isConnected ? a.k : null;   // gleicher Knopf (auch neu gezeichnet) oder nur etwas verrutscht
  if (k) { k._tipp?.(); return; }
  if (a.f || !a.b && u.b) return;
  if (a.b) { if (a.b === u.b) a.b._flaeche?.(); } else if (gestartet && !passiv && weg < 40) tippeLaden((ev.clientX - X0) / M, (ev.clientY - Y0) / M);
});
let gestartet = false, ruheSeit = 0;
const aktiv = () => { ruheSeit = 0; hand.classList.remove('an'); };

const buehne = $('#buehne'), laden = $('#laden'), flug = $('#flug'), hand = $('#hand'), blaetter = $('#blaetter');
let B = 390, H = 844, M = 1, quer = false, Lt = LAYOUT.hoch, mix = 1, X0 = 0, Y0 = 0;
const L = (w) => mische(w, mix), V = KARTE.v;

// ================= Laden aufbauen =================
const raum = el('div', 'ersatz', laden); raum.id = 'raum'; const boden = el('div', 'boden', raum);
const O = {};
function objekt(id, name, tipp) {
  const o = O[id] = el(tipp ? 'button' : 'div', 'obj' + (tipp ? ' tippbar' : ''), laden); o.append(bild(name)); o.style.zIndex = (LAYOUT.hoch[id] || {}).z || 1;
  if (tipp) knopf(o, id, tipp); return o;
}
objekt('regal', 'shop/regal').firstChild.style.objectFit = 'fill';
for (let i = 1; i <= 6; i++) objekt('deko' + i, 'shop/deko' + i);
O.deko6.classList.add('flach');
// Das gelieferte Regal ist schmal mit 3 Brettern: nur die Mitte verbreitern, die Seitenwände bleiben schmal. Ein breites Bild (>= 1.2:1) wird direkt benutzt.
lade('shop/regal').then(r => { if (!r.echt) return; const i = new Image(); i.onload = () => { if (i.naturalWidth / i.naturalHeight >= 1.2) return; const w = i.naturalWidth, h = i.naturalHeight, c = document.createElement('canvas'), s = Math.round(w * .103), d = 48; c.width = 1140; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, s, 0, w - 2 * s, h, d - 1, 0, 1142 - 2 * d, 720); g.drawImage(i, 0, 0, s, h, 0, 0, d, 720); g.drawImage(i, w - s, 0, s, h, 1140 - d, 0, d, 720); const z = O.regal.querySelector('img'); z._name = 'regal-breit'; z.src = c.toDataURL('image/webp', .92); }; i.src = r.url; });
objekt('verkaeufer', 'shop/verkaeufer').classList.add('atmen'); objekt('kasse', 'shop/kasse');
objekt('helfer', 'shop/helfer').classList.add('atmen');
objekt('tisch', 'shop/tisch', () => zeigeTausch()).setAttribute('aria-label', 'Tauschtisch');
objekt('vitrine', 'shop/vitrine', () => zeigeVitrine()).setAttribute('aria-label', 'Vitrine');
const minis = el('div', 'minis', O.vitrine), vitPunkt = el('span', 'punkt', O.vitrine, '!'); vitPunkt.hidden = true;
const blase = el('div', '', laden); blase.id = 'blase'; blase.innerHTML = '<div class="wolke"></div><i></i><i></i>'; const blaseBild = bild(`shop/pack-${TEAMS[0].id}`); blase.append(blaseBild);
el('div', 'licht', laden);
const faecher = TEAMS.map((t, i) => { const f = el('button', 'fach', laden); f.style.zIndex = 25; f.setAttribute('aria-label', t.name); knopf(f, 'fach' + i, () => tippeFach(i)); return f; });

const leiste = $('#leiste');
const K = {};
for (const [id, name, f, wort] of [['pack', 'ui/knopf-pack', () => zeigePack(), 'Päckchen öffnen'], ['album', 'ui/knopf-album', () => zeigeAlbum(), 'Album'], ['ausbau', 'ui/knopf-hammer', () => zeigeAusbau(), 'Ausbauen']]) {
  const b = K[id] = el('button', '', leiste); b.append(bild(name)); b.setAttribute('aria-label', wort); knopf(b, 'k-' + id, f); b.punkt = el('span', 'punkt', b); b.punkt.hidden = true;
}
$('#geld').prepend(bild('ui/muenze')); $('#stufeStern').prepend(bild('ui/stern')); $('#geschenk').append(bild('ui/geschenk')); hand.append(bild('ui/hand'));
knopf($('#stufe'), 'stufe', () => { neuAnim($('#stufeStern'), 'pop'); Ton.spiele('plopp', .5); const f = spiel.fortschritt(); plus(`noch ${f.braucht - f.hat}`, mitte($('#stufe'), .5, 1.6), 'ui/stern'); });
knopf($('#geschenk'), 'geschenk', holeGeschenk);
knopf($('#zahnrad'), 'zahnrad', () => zeigeOptionen());

const box = id => { const o = Lt[id], b = L(o.b), h = L(o.h), x = L(o.x), u = L(o.u); return { x: x - b / 2, y: u - h, b, h, m: x, u }; };
function ordne() {
  const pr = getComputedStyle($('#probe')), px = k => parseFloat(pr[k]) || 0;
  const l = px('paddingLeft'), r = px('paddingRight'), o = px('paddingTop'), u = px('paddingBottom');
  const W = Math.max(200, innerWidth - l - r), HH = Math.max(200, innerHeight - o - u);
  quer = W > HH; Lt = quer ? LAYOUT.quer : LAYOUT.hoch;
  if (quer) { H = 390; B = Math.min(900, Math.max(620, H * W / HH)); mix = Math.min(1, (B - 620) / 224); } else { B = 390; H = Math.min(880, Math.max(640, B * HH / W)); mix = (H - 640) / 204; }
  B = Math.round(B); H = Math.round(H);
  M = Math.min(W / B, HH / H); X0 = l + (W - B * M) / 2; Y0 = o + (HH - H * M) / 2;
  buehne.style.width = B + 'px'; buehne.style.height = H + 'px'; buehne.style.transform = `translate(${X0}px,${Y0}px) scale(${M})`;
  document.body.classList.toggle('quer', quer);
  boden.style.top = L(Lt.boden.y) + 'px';
  for (const id in O) { const b = box(id); lege(O[id], b.x, b.y, b.b, b.h); O[id].style.zIndex = Lt[id].z; O[id].classList.toggle('haengt', !!Lt[id].haengt); }
  const rb = box('regal'), ib = rb.b * (REGAL.rechts - REGAL.links); let nr = 0;
  for (const z of REGAL.bretter) for (let s = 0; s < z.n && nr < faecher.length; s++) { const f = faecher[nr++], sb = ib / z.n; lege(f, rb.x + rb.b * REGAL.links + s * sb, rb.y + rb.h * z.o, sb, rb.h * (z.u - z.o)); f.style.setProperty('--fuss', rb.h * (z.u - z.brett) + 'px'); f.style.setProperty('--kopf', rb.h * (z.i - z.o) + 'px'); }
  const bb = box('blase'); lege(blase, bb.x, bb.y, bb.b, bb.h); blase.style.zIndex = Lt.blase.z; blase.classList.toggle('seite', !!Lt.blase.seite);
  const kb = L(Lt.knoepfe.b);
  ['pack', 'album', 'ausbau'].forEach((id, i) => { const q = Lt.knoepfe.quer; const cx = q ? B - Lt.knoepfe.rechts : Lt.knoepfe.x[i], un = q ? Lt.knoepfe.u[i] : L(Lt.knoepfe.u) + Math.max(0, H - 844); lege(K[id], cx - kb / 2, un - kb, kb, kb); });
  $('#hud').style.top = Lt.hud.y + 'px';
  const c = $('#fx'), d = Math.min(2, (devicePixelRatio || 1) * M); c.width = Math.round(B * d); c.height = Math.round(H * d); fxM = d;
  raumBild(); zeichneSchlange(true); fan && fan.el.remove(); fan = null;
  stapel.forEach(s => s.bau());
}
let raumTok = 0;
async function raumBild() {
  const t = ++raumTok, r = await lade('shop/raum'); if (t !== raumTok) return;
  raum.classList.toggle('ersatz', !r.echt); boden.hidden = r.echt; raum.style.backgroundImage = r.echt ? `url("${r.url}")` : ''; { const R = Lt.raum, h = Math.max(R.zoom * H, B * RAUM.h / RAUM.b), b = h * RAUM.b / RAUM.h, x = Math.min(0, Math.max(B - b, B / 2 - R.x * b)), y = Math.min(0, Math.max(H - h, R.unten ? H - h : R.kante - RAUM.kanteLinks * h)); raum.style.backgroundSize = r.echt ? `${b}px ${h}px` : ''; raum.style.backgroundPosition = `${x}px ${y}px`; }
  $('#fond').classList.toggle('ersatz', !r.echt); $('#fond').style.backgroundImage = r.echt ? `url("${r.url}")` : '';
}
/** Mittelpunkt eines Elements in Bühnen-Koordinaten */
function mitte(e, fx = .5, fy = .5) { const r = e.getBoundingClientRect(); return { x: (r.left + r.width * fx - X0) / M, y: (r.top + r.height * fy - Y0) / M }; }

// ================= Zeichnen =================
let gezeigt = -1;
function zeichneHud() {
  const S = spiel.S; if (gezeigt !== S.muenzen) { $('#geldZahl').textContent = S.muenzen; gezeigt = S.muenzen; }
  const f = spiel.fortschritt(); $('#stufeZahl').textContent = f.stufe; $('#balkenVoll').style.width = 100 * f.hat / f.braucht + '%';
  $('#geschenk').hidden = !spiel.geschenkDa(heute());
  const p = K.pack.punkt; p.hidden = !S.frei; p.textContent = S.frei || '!'; if (!S.frei && spiel.glitzerDa() && !S.glitzer && S.muenzen >= D.glitzer.preis) p.hidden = false; K.pack.classList.toggle('puls', S.frei > 0);
  const kann = ['team', 'fach', 'vitrine', 'deko', 'tisch', 'helfer'].filter(a => spiel.angebot(a).geht).length;
  K.ausbau.punkt.hidden = !kann; K.ausbau.punkt.textContent = '!';
  const be = TEAMS.some((_, i) => spiel.belohnungBereit(i)); K.album.punkt.hidden = !be; K.album.punkt.textContent = '!';
}
function zeichneRegal() {
  const S = spiel.S, vorn = S.schlange[0];
  faecher.forEach((f, i) => {
    const zu = i >= spiel.offen(), n = S.regal[i], kosten = zu ? 0 : spiel.fuellKosten(i), sig = zu ? 'zu' : n ? 'n' + n : 'leer' + kosten + (S.muenzen >= D.einkauf);
    f.classList.toggle('wunsch', !zu && n > 0 && !!vorn && vorn.wunsch === i);
    if (f._sig === sig) return; f._sig = sig; f.replaceChildren(); f.classList.toggle('zu', zu);
    if (zu) { el('span', 'deckel', f, '?'); return; }
    const name = `shop/pack-${TEAMS[i].id}`;
    if (n) { const s = el('span', 'stapel', f); for (let k = 0; k < Math.min(3, n); k++) s.append(bild(name)); if (n < 3) [...s.children].forEach((c, k) => { c.style.transform = `translateX(${-54 + (n - 1 - k) * 8}%) translateY(${-(n - 1 - k) * 3.5}%)`; }); el('span', 'zahl', f, n); }
    else { const l = el('span', 'leer', f); l.append(bild(name)); l.append(preisEl(kosten)); if (S.muenzen >= D.einkauf) l.lastChild.classList.add('geht'); }
  });
}
function zeichneObjekte() {
  const A = spiel.S.ausbau; for (let i = 1; i <= 6; i++) O['deko' + i].hidden = A.deko < i;
  vitPunkt.hidden = !(spiel.S.hilfe.vitrine && spiel.S.vitrine.includes(null) && spiel.doppelte().length);
  O.tisch.hidden = A.tisch < 1; O.helfer.hidden = A.helfer < 1;
  const sig = spiel.S.vitrine.map(v => (v ? v.id : '-')).join(); if (minis._sig === sig) return; minis._sig = sig; minis.replaceChildren();
  for (const v of spiel.S.vitrine) if (v) { const k = spiel.nachId.get(v.id), t = teamVon(k), m = el('span', 'mini', minis); m.style.borderColor = RAHMENFARBE[k.s]; m.style.background = t.farbe; lade('karten/' + k.id).then(r => { if (r.echt) m.append(bild('karten/' + k.id)); else m.textContent = kurz(t); }); }
}
const zeichne = () => { zeichneHud(); zeichneRegal(); zeichneObjekte(); };

// ----- Schlange -----
const leute = new Map();
const stelleHin = (f, x, y) => { f.style.transform = `translate(${x}px,${y}px)`; };
function figur(name, id) { const o = Lt[id], b = L(o.b), h = L(o.h), f = el('div', 'figur ' + id, laden); f.style.width = b + 'px'; f.style.height = h + 'px'; f.style.zIndex = o.z; const i = el('div', 'innen', f); el('div', 'schatten', i); i.append(bild(name)); return f; }
function platzX(i) { return L(Lt.kunde.x) - i * L(Lt.kunde.abstand) - L(Lt.kunde.b) / 2; }
const kundeY = () => L(Lt.kunde.u) - L(Lt.kunde.h);
function laufe(f, x, y, ms = 560) { f.classList.add('lauf'); stelleHin(f, x, y); clearTimeout(f._t); f._t = spaeter(ms, () => f.classList.remove('lauf')); }
let blaseTok = 0;
let rueckBis = 0;
function zeichneSchlange(sofort) {
  if (sofort) rueckBis = 0; else if (performance.now() < rueckBis) return;
  const S = spiel.S;
  if (sofort) { leute.forEach(f => f.remove()); leute.clear(); laden.querySelectorAll('.figur').forEach(f => f.remove()); }
  S.schlange.forEach((k, i) => {
    let f = leute.get(k.nr);
    if (!f) { f = figur(`shop/kunde${k.typ}`, 'kunde'); leute.set(k.nr, f); if (k.typ === 8) f.classList.add('rolli'); f.style.setProperty('--takt', -(k.nr * 0.77 % 3) + 's'); f.style.transition = 'none'; stelleHin(f, sofort ? platzX(i) : -L(Lt.kunde.b) - 10, kundeY()); void f.offsetWidth; f.style.transition = ''; f._i = sofort ? i : -1; }
    f.style.zIndex = Lt.kunde.z - i; if (f._i !== i) { f._i = i; laufe(f, platzX(i), kundeY()); }
  });
  const v = S.schlange[0], sig = v ? v.nr : 0;
  if (blase._nr === sig && !sofort) return; blase._nr = sig; blase.classList.remove('an'); const tok = ++blaseTok;
  if (v) spaeter(sofort ? 0 : 320, () => { if (tok !== blaseTok) return; setze(blaseBild, `shop/pack-${TEAMS[v.wunsch].id}`); blase.classList.add('an'); });
}
function gehtWeg(f, fach) {
  if (!f) return; const y = kundeY();
  const pk = bild(`shop/pack-${TEAMS[fach].id}`); pk.style.cssText = 'position:absolute;width:38%;height:30%;left:31%;top:52%;animation:none';
  spaeter(330, () => { f.style.zIndex = quer ? 38 : 57; stelleHin(f, platzX(0) + (quer ? 0 : 6), y + (quer ? -26 : 46)); f.firstChild.append(pk); neuAnim(f, 'hopp'); Ton.spiele('plopp', leise(.5)); });
  spaeter(760, () => { f.classList.remove('hopp'); f.classList.add('links'); f.style.transition = 'transform 1s linear'; laufe(f, -L(Lt.kunde.b) - 20, y + (quer ? -26 : 46), 1000); });
  spaeter(1800, () => f.remove());
}
const leise = v => (stapel.length ? v * .25 : v);

// ================= Laden-Aktionen =================
/** Figuren und Denkblase reagieren: der Wunsch-Kunde zeigt das passende Fach. */
function tippeLaden(x, y) {
  const in_ = (id, r = 6) => { const b = box(id); return x > b.x - r && x < b.x + b.b + r && y > b.y - r && y < b.y + b.h + r; }, v = spiel.S.schlange[0];
  if (v && ((blase.classList.contains('an') && in_('blase')) || in_('kunde'))) { const f = leute.get(v.nr); if (f) neuAnim(f, 'hopp'); neuAnim(faecher[v.wunsch], 'wackel'); Ton.spiele('plopp', .5); ruheSeit = 9; return; }
  for (const id of ['helfer', 'kasse', 'verkaeufer']) if (!O[id].hidden && in_(id, 0)) { neuAnim(id === 'kasse' ? O.verkaeufer : O[id], 'pop'); Ton.spiele('plopp', .5); return; }
}
let merkTipp = null;
function tippeFach(i) {
  if (i >= spiel.offen()) { Ton.spiele('knack', .5); neuAnim(faecher[i], 'wackel'); neuAnim(K.ausbau, 'pop'); return; }
  const vorher = spiel.S.schlange[0], r = spiel.tippeFach(i);
  if (r.ok) aktiv();
  if (r.grund === 'warte') merkTipp = { i, bis: performance.now() + 900 };   // zu schnell getippt: gleich nachholen
  if (r.ok && r.art === 'gefuellt') { Ton.spiele('wusch', .5); Ton.sag('fuellen'); for (let k = 0; k < Math.min(5, r.kosten); k++) spaeter(k * 50, () => fliege('ui/muenze', mitte($('#geld'), .25), mitte(faecher[i]), { g: 24, dauer: 380 })); neuAnim(faecher[i], 'auf'); }
  else if (r.ok) verkaufZeigen(r);
  else if (r.grund === 'falsch') { const f = leute.get(vorher.nr); if (f) neuAnim(f, 'nein'); neuAnim(faecher[i], 'wackel'); Ton.spiele('boing', .5); Ton.sag('falsch'); ruheSeit = Math.max(ruheSeit, 6.5); }
  else if (r.grund === 'geld') { neuAnim($('#geld'), 'wackel'); Ton.spiele('boing', .4); }
  nachAktion();
}
function verkaufZeigen(r) {
  const f = leute.get(r.kunde.nr); leute.delete(r.kunde.nr);
  if (!stapel.length) { rueckBis = performance.now() + 420; blase.classList.remove('an'); blase._nr = -1; blaseTok++; spaeter(430, () => zeichneSchlange()); Ton.spiele('tipp', .5); neuAnim(O.verkaeufer, 'pop'); }
  if (!stapel.length) {
    const ziel = f ? mitte(f, .5, .6) : { x: B / 2, y: H / 2 };
    fliege(`shop/pack-${TEAMS[r.fach].id}`, mitte(faecher[r.fach]), ziel, { g: 54, dauer: 330, bogen: 40 });
    spaeter(420, () => { muenzRegen(ziel, r.preis); Ton.spiele('kasse', .55); });
  } else Ton.spiele('muenze', .15);
  gehtWeg(f, r.fach);
}
function muenzRegen(von, wert) {
  const ziel = mitte($('#geld'), .25), n = Math.min(8, wert);
  for (let k = 0; k < n; k++) spaeter(k * 70, () => fliege('ui/muenze', { x: von.x + (Math.random() - .5) * 30, y: von.y }, ziel, { g: 28, dauer: 520, bogen: 50, ende: () => { Ton.spiele('muenze', leise(.4), 1 + k * .05); if (k === 0) neuAnim($('#geld'), 'pop'); } }));
  plus('+' + wert, { x: von.x, y: von.y - 30 }, 'ui/muenze');
}
function holeGeschenk() {
  const p = mitte($('#geschenk')); const r = spiel.holeGeschenk(heute()); if (!r.ok) return;
  Ton.spiele('tada', .6); Ton.sag('geschenk'); funken(p.x, p.y, 40, ['#ffd84a', '#f0604a', '#5fb8e8', '#74d25e']); muenzRegen(p, r.muenzen); melde('ui/geschenk', `+${r.muenzen} Münzen und 1 Päckchen!`); nachAktion();
}
function nachAktion() { verarbeite(); zeichne(); zeichneSchlange(); if (spiel.geaendert()) sichere(); }
function verarbeite() {
  for (const e of spiel.holeEreignisse()) {
    if (e.typ === 'kunde') { if (!stapel.length && gestartet) Ton.spiele('plopp', .25, .8); }
    else if (e.typ === 'gratis') { if (gestartet) { melde(`shop/pack-${TEAMS[e.fach].id}`, 'Geschenkt! Neue Päckchen!'); Ton.spiele('tada', leise(.5)); Ton.sag('gratis'); neuAnim(faecher[e.fach], 'auf'); } }
    else if (e.typ === 'stufe') { banner.push({ stufe: e.stufe }); }
    else if (e.typ === 'helferFuellt') { if (!stapel.length) { neuAnim(faecher[e.fach], 'auf'); neuAnim(O.helfer, 'pop'); fliege(`shop/pack-${TEAMS[e.fach].id}`, mitte(O.helfer, .7, .6), mitte(faecher[e.fach]), { g: 40, dauer: 450, bogen: 30 }); Ton.spiele('wusch', .3); } }
    else if (e.typ === 'helferBedient') { neuAnim(O.helfer, 'pop'); verkaufZeigen(e); }
    else if (e.typ === 'vitrineVerkauft') vitrineZeigen(e);
  }
}

// ----- Vitrinen-Käufer -----
let fan = null, fanTyp = 0;
function fanKommt() {
  if (fan) return; const b = L(Lt.fan.b), h = L(Lt.fan.h), y = L(Lt.fan.u) - h; let t; do { fanTyp = fanTyp % 8 + 1; t = fanTyp; } while (spiel.S.schlange.some(k => k.typ === t));
  const f = figur(`shop/kunde${t}`, 'fan'); if (t === 8) f.classList.add('rolli'); f.style.zIndex = Lt.fan.z - 6; f.classList.add('links'); f.style.transition = 'none'; stelleHin(f, B + 10, y); void f.offsetWidth; f.style.transition = 'transform 1s linear';
  laufe(f, L(Lt.fan.x) - b / 2, y, 1000); fan = { el: f, geht: 0 };
}
function vitrineZeigen(e) {
  const offenV = stapel.at(-1)?.id === 'vitrine'; if (offenV) stapel.at(-1).bau();
  if (stapel.length) { Ton.spiele('muenze', .3); if (offenV) plus('+' + e.wert, { x: B / 2, y: 60 }, 'ui/muenze'); fanGeht(); return; }
  if (!fan) fanKommt();
  const f = fan.el, z = mitte(O.vitrine, .5, .3); neuAnim(f, 'hopp'); fliege(`karten/${e.karte.id}`, z, mitte(f, .5, .6), { g: 34, dauer: 350, ersatz: 'ui/kartenruecken' }); muenzRegen(z, e.wert); Ton.spiele('kasse', .45); Ton.sag('vitrine'); spaeter(700, fanGeht);
}
function fanGeht() { if (!fan || fan.geht) return; const g = fan; g.geht = 1; g.el.classList.remove('links', 'hopp'); g.el.style.transition = 'transform 1s linear'; laufe(g.el, B + 10, L(Lt.fan.u) - L(Lt.fan.h), 1000); spaeter(1050, () => { g.el.remove(); if (fan === g) fan = null; }); }

// ================= Effekte =================
function fliege(name, a, b, { g = 40, dauer = 420, bogen = 0, ende = null, ersatz = null } = {}) {
  if (document.hidden || flug.childElementCount > 40) { ende && ende(); return; }
  const i = bild(name); if (ersatz) lade(name).then(r => { if (!r.url) setze(i, ersatz); }); i.style.width = i.style.height = g + 'px'; flug.append(i);
  const t = (x, y, s) => `translate(${x - g / 2}px,${y - g / 2}px) scale(${s})`;
  const an = i.animate([{ transform: t(a.x, a.y, .7) }, { transform: t((a.x + b.x) / 2, Math.min(a.y, b.y) - bogen, 1.1), offset: .5 }, { transform: t(b.x, b.y, .8) }], { duration: dauer, easing: 'ease-in-out', fill: 'both' });
  let f = false; const aus = () => { if (f) return; f = true; i.remove(); ende && ende(); }; an.onfinish = aus; an.oncancel = aus; spaeter(dauer + 400, aus);
}
function plus(text, p, icon) {
  if (flug.childElementCount > 40) return; const e = el('div', 'plus', flug, text); if (icon) e.append(bild(icon)); const w = e.offsetWidth, x = Math.max(6, Math.min(B - w - 6, p.x - w / 2)); p = { x: p.x, y: Math.max(64, p.y) };
  e.animate([{ transform: `translate(${x}px,${p.y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x}px,${p.y - 14}px) scale(1.15)`, opacity: 1, offset: .2 }, { transform: `translate(${x}px,${p.y - 26}px)`, opacity: 1, offset: .7 }, { transform: `translate(${x}px,${p.y - 48}px)`, opacity: 0 }], { duration: 1200, fill: 'both' }); spaeter(1200, () => e.remove());
}
let teile = [], fxM = 1, fxLeer = true;
function funken(x, y, n, farben, kraft = 1) { for (let i = 0; i < n && teile.length < 260; i++) { const a = Math.random() * 6.283, v = (60 + Math.random() * 260) * kraft; teile.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * kraft, r: 3 + Math.random() * 5, f: farben[i % farben.length], t: 0, d: .7 + Math.random() * .8, w: Math.random() * 6, s: Math.random() < .3 }); } }
function malFx(dt) {
  if (!teile.length && fxLeer) return; const c = $('#fx').getContext('2d'); c.setTransform(fxM, 0, 0, fxM, 0, 0); c.clearRect(0, 0, B, H);
  teile = teile.filter(p => (p.t += dt) < p.d);
  for (const p of teile) { p.vy += 420 * dt; p.vx *= 1 - dt; p.x += p.vx * dt; p.y += p.vy * dt; const q = p.r * Math.min(1, (p.d - p.t) * 3); c.fillStyle = p.f; c.beginPath(); if (p.s) { for (let n = 0; n < 10; n++) { const rr = n % 2 ? q * .8 : q * 1.7, a = p.w + p.t * 4 + n * Math.PI / 5; c.lineTo(p.x + rr * Math.cos(a), p.y + rr * Math.sin(a)); } } else c.arc(p.x, p.y, q, 0, 7); c.fill(); c.fillStyle = '#fff7'; c.beginPath(); c.arc(p.x - q * .3, p.y - q * .35, q * .28, 0, 7); c.fill(); }
  fxLeer = !teile.length;
}
// Banner (erst wenn kein Blatt offen ist)
const banner = []; let bannerBis = 0;
function melde(name, text) { if (banner.length < 5 && !banner.some(b => b.text === text)) banner.push({ name, text }); }
function zeigeBanner(jetzt) {
  if (stapel.length || jetzt < bannerBis || !banner.length) return; const b = banner.shift(); bannerBis = jetzt + 2700; const e = el('div', 'ban');
  if (b.stufe) { const s = el('span', 'stz', e); s.append(bild('ui/stern')); el('b', '', s, b.stufe); el('span', '', e, `Stufe ${b.stufe}! Gratis-Päckchen!`); Ton.spiele('tada', .7); Ton.sag('stufe'); funken(B / 2, H / 2, 70, ['#ffd84a', '#f0604a', '#5fb8e8', '#74d25e', '#ff9ad0']); }
  else { e.append(bild(b.name)); el('span', '', e, b.text); }
  $('#banner').replaceChildren(e); spaeter(2600, () => e.remove());
}

// ================= Blätter =================
const stapel = [];
function oeffneBlatt(id, klasse, bau, zuF) {
  if (stapel.some(s => s.id === id)) return null; const e = el('div', 'blatt ' + klasse, blaetter);
  const s = { id, el: e, zu: zuF, vor: fokusEl()?.dataset.f, bau: () => {
    if (s.fertig) return; const alt = fokusEl(), f = e.contains(alt) ? alt.dataset.f : null, dop = () => [...e.querySelectorAll('[data-doppelt]')], nr = alt ? dop().indexOf(alt) : -1;
    e.replaceChildren(); e._flaeche = null; bau(e, s); if (!mitTasten) return;
    const z = ziele(), find = id2 => z.find(q => q.dataset.f === id2); let n = f && find(f);
    if (nr >= 0 && (!n || !n.dataset.doppelt)) { const d = dop(); n = find('tausch') || d[Math.min(nr, d.length - 1)]; } else if (nr >= 0 && id === 'tausch') n = find('tausch') || n;
    if (!n && (f === 'pl' || f === 'pr')) n = find(f === 'pl' ? 'pr' : 'pl');
    setzeFokus(n || z.find(q => q.dataset.start) || z.find(q => q.dataset.f !== 'x') || z[0]);
  } };
  stapel.push(s); sperreTipps(); merkeZurueck(); document.body.classList.toggle('dunkel', klasse === 'dunkel'); s.bau(); laden.inert = true; $('#hud').inert = true; leiste.inert = true; aktiv(); return s;
}
function schliesse(id, still = false) {
  const i = id ? stapel.findIndex(s => s.id === id) : stapel.length - 1; if (i < 0) return;
  let vor; for (const s of stapel.splice(i)) { vor ??= s.vor; s.fertig = true; s.el.remove(); s.zu && s.zu(); }
  sperreTipps(); document.body.classList.toggle('dunkel', !!stapel.at(-1)?.el.classList.contains('dunkel'));
  if (!stapel.length) laden.inert = $('#hud').inert = leiste.inert = false; if (mitTasten) { const n = ziele().find(q => q.dataset.f === vor); setzeFokus(n || null); if (!n) sicherFokus(); }
  if (still) return; Ton.spiele('tipp', .4); aktiv(); nachAktion();
}
// Zurück-Geste des Handys schließt das oberste Blatt statt das Spiel zu verlassen
let zurueckDa = false;
function merkeZurueck() { if (zurueckDa || window !== window.top) return;   // in der Website (Rahmen) regelt die Seite das Zurück selbst
  try { history.pushState({ kk: 1 }, ''); zurueckDa = true; } catch { /* geht hier nicht */ } }
addEventListener('popstate', () => { zurueckDa = false; if (!stapel.length) return; const s = stapel.at(-1); if (s.id === 'pack' && (s.phase() === 'karten' || s.phase() === 'riss')) { merkeZurueck(); return; } schliesse(); if (stapel.length) merkeZurueck(); });
const xKnopf = (e, id) => { const x = el('button', 'x', e); x.setAttribute('aria-label', 'Zurück'); knopf(x, 'x', () => schliesse(id)); };
function titel(e, icon, text) { const t = el('div', 'titel', e); if (icon) t.append(bild(icon)); el('span', 'fl', t, text); return t; }
function geldTafel(t) { const g = el('span', 'tafel', t); g.append(bild('ui/muenze')); el('span', '', g, spiel.S.muenzen); }
/** größtes Raster, in das n Karten (Seitenverhältnis v = h/b) passen */
function raster(n, b, h, v, l = 8, max = 999, min = 0) { let best = null; for (let s = 1; s <= Math.max(1, n); s++) { const z = Math.ceil(n / s), w = Math.floor(Math.min((b - l * (s - 1)) / s, (h - l * (z - 1)) / z / v, max)); if (w >= min && (!best || w > best.w)) best = { s, z, w, h: w * v }; } return best; }

function karteEl(k, w, { neu = false, anzahl = 0, id = null, tipp = null, zu = false } = {}) {
  const c = el(tipp ? 'button' : 'div', `karte s${k.s}` + (zu ? ' fehlt' : w < 120 ? ' klein' : '')); c.style.setProperty('--w', w + 'px'); if (tipp) knopf(c, id || k.id, tipp);
  if (zu) { c.append('?'); el('i', '', c, k.nr); return c; }
  const t = teamVon(k), a = el('div', 'art', c), F = KARTE.fenster[k.s - 1]; a.style.background = t.farbe;
  a.style.left = F[0] * 100 - 1 + '%'; a.style.top = F[1] * 100 - 1 + '%'; a.style.width = (F[2] - F[0]) * 100 + 2 + '%'; a.style.height = (F[3] - F[1]) * 100 + 2 + '%';
  lade('karten/' + k.id).then(r => { a.append(r.echt ? bild('karten/' + k.id) : bild(t === EPISCH ? 'shop/pack-glitzer' : `shop/pack-${t.id}`, 'ersatzbild')); });
  c.append(bild('ui/rahmen' + k.s, 'ra')); const n = el('div', 'nm', c, k.name); n.style.fontSize = Math.min(1.75, 25 / k.name.length) + 'em';
  const s = el('div', 'st', c); for (let i = 0; i < k.s; i++) s.append(bild('ui/stern'));
  const kr = el('div', 'kr', c); el('b', '', kr, k.kraft);
  if (anzahl > 1) el('span', 'zahl', c, '×' + anzahl); if (neu) { const q = el('span', 'neu', c); q.append(bild('ui/stern')); el('b', '', q, 'NEU'); }
  return c;
}
function zeigeKarte(k) {
  const s = oeffneBlatt('karte', 'dunkel', e => {
    const w = Math.min(330, B * .8, (H - (quer ? 90 : 210)) / V), c = karteEl(k, w, {}), y = quer ? 22 : (H - w * V) / 2 - 40; c.style.position = 'absolute'; c.style.left = (B - w) / 2 + 'px'; c.style.top = y + 'px'; e.append(c);
    const t = el('div', 'mittext', e, k.spruch || ''); t.style.top = y + w * V + (quer ? 10 : 22) + 'px'; e._flaeche = () => schliesse('karte'); xKnopf(e, 'karte');
  }); if (s) { Ton.spiele('plopp', .5); }
}

// ----- Ausbau -----
const WORTE = { team: 'Neues Team', fach: 'Mehr Platz', vitrine: 'Vitrine', deko: 'Deko', tisch: 'Tauschtisch', helfer: 'Helfer' };
function zeigeAusbau() {
  Ton.spiele('tipp', .6); Ton.sag('ausbau');
  oeffneBlatt('ausbau', 'filz', e => {
    xKnopf(e, 'ausbau'); geldTafel(titel(e, 'ui/knopf-hammer', 'Ausbauen')); const sp = quer ? 3 : 2, z = 6 / sp, l = 10, b = (B - 32 - l * (sp - 1)) / sp, h = (H - 98 - l * (z - 1)) / z;
    ['team', 'fach', 'vitrine', 'deko', 'tisch', 'helfer'].forEach((a, i) => {
      const o = spiel.angebot(a), k = el('button', 'kachel', e); lege(k, 16 + (i % sp) * (b + l), 80 + Math.floor(i / sp) * (h + l), b, h); k.setAttribute('aria-label', WORTE[a]);
      const n = a === 'team' ? `shop/pack-${TEAMS[Math.min(TEAMS.length - 1, o.stand + 1)].id}` : a === 'fach' ? 'shop/regal' : a === 'deko' ? `shop/deko${Math.min(6, o.stand + 1)}` : 'shop/' + a;
      k.append(bild(n, 'gr')); el('div', 'na', k, WORTE[a]); const p = el('div', 'pu', k); for (let q = 0; q < o.max; q++) el('i', q < o.stand ? 'an' : '', p);
      const u = el('div', 'un', k);
      if (o.fertig) el('span', 'haken', u); else if (!o.frei) { k.classList.add('zu'); el('span', 'schloss', u); u.style.gap = '6px'; const s = el('span', 'stz', u); s.append(bild('ui/stern')); el('b', '', s, o.abStufe); } else { u.append(preisEl(o.preis, o.geht ? 'geht' : 'nein')); if (o.geht) k.classList.add('geht'); }
      knopf(k, 'a-' + a, () => {
        const r = spiel.kaufe(a);
        if (!r.ok) { if (r.grund !== 'warte') { neuAnim(k, 'wackel'); Ton.spiele('boing', .4); if (r.grund === 'stufe') Ton.sag('stufe-fehlt'); if (r.grund === 'geld') Ton.sag('sparen'); } return; }
        spiel.merke('ausbau'); Ton.spiele('tada', .7); Ton.sag('ausbau-' + a); const m = mitte(k); schliesse('ausbau'); funken(m.x, m.y, 50, ['#ffd84a', '#f0604a', '#5fb8e8', '#74d25e']);
        const zeig = { team: faecher[spiel.offen() - 1], fach: O.regal, vitrine: O.vitrine, deko: O['deko' + r.stand], tisch: O.tisch, helfer: O.helfer }[a]; if (zeig) neuAnim(zeig, 'auf');
        if (a === 'team') melde(`shop/pack-${TEAMS[r.stand].id}`, `Neu: ${TEAMS[r.stand].name}!`); if (a === 'fach') melde('shop/regal', `Jetzt ${spiel.platz()} pro Fach!`); if (a === 'vitrine') melde('shop/vitrine', `${spiel.S.vitrine.length} Plätze!`);
      });
    });
  });
}

// ----- Album -----
let albumSeite = 0;
function zeigeAlbum() {
  Ton.spiele('tipp', .6); Ton.sag('album'); spiel.merke('album'); let sx = null, wisch = false;
  const geh = d => { const n = Math.min(SEITEN.length - 1, Math.max(0, albumSeite + d)); if (n === albumSeite) return; albumSeite = n; Ton.spiele('wusch', .35); s.bau(); };
  const s = oeffneBlatt('album', 'filz', e => {
    xKnopf(e, 'album'); const t = albumSeite, T = SEITEN[t], st = spiel.teamStand(t), ti = titel(e, null, ''); ti.querySelector('.fl').remove(); const z = el('span', 'tafel', ti, `${st.hat}/${st.von}`); z.style.padding = '0 12px'; const nm = el('span', 'fl', ti, T.name); nm.style.fontSize = Math.min(25, (B - (quer ? 390 : 196)) / T.name.length / .56) + 'px';
    const unten = quer ? 0 : 74, links = quer ? 76 : 0, bx = 16 + links, by = 80, bb = B - 32 - links * 2, bh = H - by - 16 - unten, r = raster(spiel.proTeam[t].length, bb, bh, V, 7, 170), ox = bx + (bb - r.s * r.w - (r.s - 1) * 7) / 2, oy = by + (bh - r.z * r.h - (r.z - 1) * 7) / 2;
    spiel.proTeam[t].forEach((k, i) => { const n = spiel.anzahl(k.id), c = karteEl(k, r.w, { zu: !n, anzahl: n, tipp: () => { if (wisch) return; if (n) zeigeKarte(k); else { neuAnim(c, 'wackel'); Ton.spiele('knack', .4); } } }); c.style.position = 'absolute'; c.style.left = ox + (i % r.s) * (r.w + 7) + 'px'; c.style.top = oy + Math.floor(i / r.s) * (r.h + 7) + 'px'; e.append(c); });
    const pl = el('button', 'pfeil', e), pr = el('button', 'pfeil re', e), py = quer ? H / 2 : H - 80; lege(pl, 14, py, 66, 62); lege(pr, B - 80, py, 66, 62); pl.disabled = t === 0; pr.disabled = t === SEITEN.length - 1; pl.setAttribute('aria-label', 'Zurückblättern'); pr.setAttribute('aria-label', 'Weiterblättern'); knopf(pl, 'pl', () => geh(-1)); knopf(pr, 'pr', () => geh(1));
    if (spiel.belohnungBereit(t)) { const g = el('button', 'gross puls', e); lege(g, quer ? B - 276 : 90, quer ? 9 : H - 82, quer ? 190 : B - 180, 62); g.append(bild('ui/geschenk')); g.append(preisEl('+' + D.albumBelohnung)); knopf(g, 'beloh', () => { const r2 = spiel.holeBelohnung(t); if (!r2.ok) return; const p = mitte(g); funken(p.x, p.y - 100, 120, ['#ffd84a', '#f0604a', '#5fb8e8', '#74d25e', '#ff9ad0'], 1.4); muenzRegen(p, r2.muenzen); Ton.fanfare(5); Ton.sag('team-komplett'); nachAktion(); s.bau(); if (spiel.S.belohnt.length === TEAMS.length) spaeter(900, zeigeFinale); }); }
    else if (!quer) { const G = spiel.gesamt(), f = el('div', 'mittext', e, `${G.hat} von ${G.von}`); f.style.top = H - 62 + 'px'; f.style.left = f.style.right = '90px'; }
  });
  if (!s) return; s.geh = geh;
  s.el.addEventListener('pointerdown', ev => { sx = ev.clientX; wisch = false; });
  s.el.addEventListener('pointerup', ev => { if (sx === null) return; const d = (ev.clientX - sx) / M; sx = null; if (Math.abs(d) > 45) { wisch = true; spaeter(60, () => { wisch = false; }); geh(d < 0 ? 1 : -1); } });
}

/** Alle 200 Karten gesammelt */
function zeigeFinale() {
  const s = oeffneBlatt('finale', 'dunkel', e => { const g = Math.min(230, H * .42), p = bild('ui/pokal'); p.style.cssText = `position:absolute;left:${(B - g) / 2}px;top:${H * (quer ? .06 : .2)}px;width:${g}px;height:${g}px;object-fit:contain`; e.append(p); const t = el('div', 'mittext', e, 'Alle 200 Karten!\nDu bist der Karten-König!'); t.style.top = H * (quer ? .06 : .2) + g + 18 + 'px'; t.style.fontSize = '28px'; const f = el('button', 'gross', e); lege(f, B / 2 - 74, H - (quer ? 84 : 150), 148, 68); el('span', 'haken weiss', f); f.setAttribute('aria-label', 'Fertig'); knopf(f, 'fertig', () => schliesse('finale')); });
  if (!s) return; Ton.fanfare(6); for (let i = 0; i < 5; i++) spaeter(i * 450, () => { if (!s.fertig) funken(B * (.2 + .15 * i), H * .3, 90, FUNKEN[5], 1.4); });
}

// ----- Doppelte auswählen (Vitrine und Tauschtisch) -----
const wertSchild = (c, k) => { c.classList.add('ohnekraft'); const w = preisEl(D.kartenwert[k.s]); w.style.cssText = 'position:absolute;right:-3px;bottom:-4px;height:24px;font-size:16px;z-index:3'; c.append(w); };
function doppelGitter(e, liste, seite, setzeSeite, by, tipp, wert = false) {
  const l = 12, w = quer ? 72 : 76, h = w * V, bb = B - 32, bh = H - by - 16, sp = Math.floor((bb - 2 + l) / (w + l)), z = Math.max(1, Math.floor((bh + l) / (h + l)));
  let pro = sp * z; const mehr = liste.length > pro; let sp2 = sp; if (mehr) { sp2 = Math.floor((bb - 152 + l) / (w + l)); pro = sp2 * z; if (!quer && z > 1) { const z2 = Math.max(1, Math.floor((bh - 72 + l) / (h + l))); if (sp * z2 >= pro) { sp2 = sp; pro = sp * z2; } } }
  const unten = mehr && sp2 === sp, max = Math.max(0, Math.ceil(liste.length / pro) - 1); seite = Math.min(seite, max); const sicht = liste.slice(seite * pro, seite * pro + pro), z3 = Math.ceil(Math.max(1, sicht.length) / sp2), ox = (B - (Math.min(sp2, Math.max(sp2, 1)) * (w + l) - l)) / 2;
  sicht.forEach((d, i) => { const c = karteEl(d.karte, w, { anzahl: d.anzahl > 1 ? d.anzahl : 0, id: 'd-' + d.karte.id, tipp: () => tipp(d.karte, c) }); c.style.position = 'absolute'; c.style.left = ox + (i % sp2) * (w + l) + 'px'; c.style.top = by + Math.floor(i / sp2) * (h + l) + 'px'; c.dataset.doppelt = 1; if (wert) wertSchild(c, d.karte); e.append(c); });
  if (mehr) { const a = el('button', 'pfeil', e), b = el('button', 'pfeil re', e), y = unten ? H - 78 : by + Math.min(bh, z3 * (h + l) - l) / 2 - 31; lege(a, 14, y, 66, 62); lege(b, B - 80, y, 66, 62); a.disabled = seite === 0; b.disabled = seite >= max; knopf(a, 'dl', () => { setzeSeite(seite - 1); Ton.spiele('tipp', .4); }); knopf(b, 'dr', () => { setzeSeite(seite + 1); Ton.spiele('tipp', .4); }); }
  if (!liste.length) { const t = el('div', 'mittext', e, 'Keine doppelten Karten. Reiß Päckchen auf!'); t.style.top = by + 14 + 'px'; const k = el('button', 'gross', e); lege(k, B / 2 - 80, Math.min(H - 80, by + 72), 160, 64); k.append(bild('ui/knopf-pack')); el('span', 'pfeilr', k, 'Los!'); knopf(k, 'zupack', () => { schliesse(); zeigePack(); }); }
}
let vitSeite = 0;
function zeigeVitrine() {
  Ton.spiele('tipp', .6);
  const s = oeffneBlatt('vitrine', 'filz', e => {
    xKnopf(e, 'vitrine'); titel(e, 'shop/vitrine', 'Verkaufen'); const plaetze = spiel.S.vitrine, bh = quer ? 104 : plaetze.length > 4 ? 250 : 132, r = raster(plaetze.length, B - 40, bh - 14, V, quer ? 10 : 30, 88), l = quer ? 10 : 22, zl = quer ? 20 : 30, ox = (B - r.s * r.w - (r.s - 1) * l) / 2, uhren = [];
    plaetze.forEach((v, i) => { const x = ox + (i % r.s) * (r.w + l), y = 82 + Math.floor(i / r.s) * (r.h + zl); if (!v) { lege(el('div', 'platzl', e), x, y, r.w, r.h); return; } const k = spiel.nachId.get(v.id), c = karteEl(k, r.w, { id: 'v' + i, tipp: () => { const q = spiel.nimmAusVitrine(i); if (q.ok) { Ton.spiele('wusch', .4); nachAktion(); s2().bau(); } } }); c.style.position = 'absolute'; c.style.left = x + 'px'; c.style.top = y + 'px'; e.append(c); const u = el('div', 'uhr', c), ui = el('i', '', u); uhren.push([i, ui, D.vitrineZeit[k.s]]); wertSchild(c, k); });
    e._uhren = uhren; const by = 82 + r.z * (r.h + zl) + (quer ? 14 : 4);
    doppelGitter(e, spiel.doppelte(), vitSeite, n => { vitSeite = n; s2().bau(); }, by, (k, c) => { const q = spiel.legeInVitrine(k.id); if (q.ok) { spiel.merke('vitrine'); Ton.spiele('plopp', .7); Ton.sag('vitrine-voll'); nachAktion(); s2().bau(); } else if (q.grund === 'voll') { neuAnim(c, 'wackel'); Ton.spiele('boing', .4); } }, true);
  }); const s2 = () => s || { bau() {} };
}
function uhrenStellen() { const s = stapel.at(-1); if (s?.id !== 'vitrine') return; for (const [i, u, voll] of s.el._uhren || []) { const v = spiel.S.vitrine[i]; if (v) u.style.width = 100 * (1 - v.rest / voll) + '%'; } }

let tauSeite = 0;
function zeigeTausch() {
  Ton.spiele('tipp', .6); Ton.sag('tausch'); let wahl = [], neu = null;
  const s = oeffneBlatt('tausch', 'filz', e => {
    xKnopf(e, 'tausch'); titel(e, 'shop/tisch', 'Tauschen'); const w = quer ? 74 : 72, h = w * V, l = 8, g = 34, ox = (B - 4 * w - 2 * l - g - (quer ? 120 : 0)) / 2;
    for (let i = 0; i < 3; i++) { const x = ox + i * (w + l); lege(el('div', 'platzl', e), x, 82, w, h); if (wahl[i]) { const c = karteEl(spiel.nachId.get(wahl[i]), w, { id: 'w' + i, tipp: () => { wahl.splice(i, 1); Ton.spiele('wusch', .4); s.bau(); } }); c.style.position = 'absolute'; c.style.left = x + 'px'; c.style.top = '82px'; e.append(c); } }
    const pf = el('div', 'mittext', e, '➜'); pf.style.cssText = `left:${ox + 3 * (w + l) - l}px;width:${g}px;right:auto;top:${82 + h / 2 - 16}px;font-size:28px;font-family:system-ui,sans-serif`;
    const zx = ox + 3 * (w + l) - l + g; if (neu) { const c = karteEl(neu, w, { neu: true, tipp: () => zeigeKarte(neu) }); c.style.position = 'absolute'; c.style.left = zx + 'px'; c.style.top = '82px'; e.append(c); } else { const f = el('div', 'platzl', e, '?'); lege(f, zx, 82, w, h); f.style.fontSize = '38px'; f.style.color = '#fff9'; }
    const b = el('button', 'gross' + (wahl.length === 3 ? ' puls' : ''), e), by = 82 + h + 12; if (quer) lege(b, zx + w + 18, 82 + h / 2 - 32, 100, 64); else lege(b, B / 2 - 90, by, 180, 62); b.append(bild('shop/tisch')); if (!quer) el('span', '', b, 'Tauschen'); const fertig = !spiel.fehlende().length, geht = wahl.length === 3 && spiel.tauschTopf(wahl).length > 0; b.disabled = !geht; b.classList.toggle('puls', geht); b.setAttribute('aria-label', 'Tauschen');
    if (fertig && !neu) { const t = el('div', 'mittext', e, spiel.offen() < TEAMS.length ? 'Alle Karten da! Hol dir ein neues Team!' : 'Du hast schon alle Karten!'); t.style.top = (quer ? 82 + h + 26 : by + 84) + 'px'; for (const q of [pf]) q.remove(); return; }
    if (wahl.length === 3 && !geht) { neuAnim(b, 'wackel'); const t = el('div', 'mittext', e, 'Leg eine bessere Karte dazu!'); t.style.top = '64px'; t.style.fontSize = '17px'; t.style.right = '80px'; }
    knopf(b, 'tausch', () => { const r = spiel.tausche(wahl); if (!r.ok) { if (r.grund === 'komplett') { Ton.spiele('boing', .4); melde('ui/stern', 'Du hast schon alle Karten!'); schliesse('tausch'); } return; } spiel.merke('tausch'); wahl = []; neu = r.karte; const m = { x: zx + w / 2, y: 82 + h / 2 }; funken(m.x, m.y, 60, ['#ffd84a', '#5fb8e8', '#74d25e', '#ff9ad0']); Ton.fanfare(r.karte.s); Ton.sag('neu'); nachAktion(); s.bau(); });
    const frei = spiel.doppelte().map(d => ({ karte: d.karte, anzahl: d.anzahl - wahl.filter(x => x === d.karte.id).length })).filter(d => d.anzahl > 0).reverse();
    if (frei.length || !wahl.length) doppelGitter(e, frei, tauSeite, n => { tauSeite = n; s.bau(); }, quer ? 82 + h + 20 : by + 80, (k, c) => { if (wahl.length >= 3) { neuAnim(c, 'wackel'); return; } neu = null; wahl.push(k.id); Ton.spiele('plopp', .7); s.bau(); });
  });
}

// ----- Päckchen -----
const GLUT = { 1: '#fff6', 2: '#5aa8ff', 3: '#b868ff', 4: '#ffc52e', 5: '#ff5fb0', 6: '#ffe95a' }, GLITZER = -1;
const packBild = t => 'shop/pack-' + (t === GLITZER ? 'glitzer' : TEAMS[t].id);
const FUNKEN = { 1: ['#fff4dc', '#dcb581'], 2: ['#5aa8ff', '#fff'], 3: ['#b868ff', '#e8c8ff', '#fff'], 4: ['#ffd84a', '#ffb01e', '#fff4b0'], 5: ['#f0504a', '#f79a2e', '#f8da3a', '#4fbf55', '#3f8fe8', '#a55ce6'], 6: ['#ffe95a', '#fff', '#b868ff', '#ffb01e', '#5fe0ff'] };
/** Neu geladen, bevor die Karten zu sehen waren? Dann jetzt zeigen. */
function zeigeOffenenZug() { const z = spiel.zug(); if (z && z.karten.every(k => k.karte)) zeigePack(z); }
function zeigePack(zug = null) {
  Ton.spiele('tipp', .6); let ph = zug ? 'karten' : spiel.offen() === 1 && !spiel.glitzerDa() ? 'zu' : 'wahl', team = zug ? zug.team : 0, erg = zug ? zug.karten : null, nr = 0, bis = 0, tok = 0, aufgedeckt = false;
  const wartet = () => performance.now() < bis, ruhe = ms => { bis = performance.now() + ms; };
  const s = oeffneBlatt('pack', 'dunkel', e => { if (ph === 'riss') ph = 'karten'; ({ wahl: bauWahl, zu: bauZu, karten: bauKarten, ende: bauEnde })[ph](e); }, () => { tok++; });
  if (!s) return;
  s.ziel = () => (ph === 'zu' ? s.el.querySelector('.packgr') : ph === 'karten' ? s.el.querySelector('.dreh') : ph === 'ende' ? s.el.querySelector('[data-f=fertig]') : null); s.phase = () => ph;
  function zahlung(t) { if (t === GLITZER) return preisEl(D.glitzer.preis, spiel.S.muenzen >= D.glitzer.preis ? 'geht' : 'nein'); const z = spiel.packZahlung(t); if (z === 'frei') { const p = el('span', 'preis geht'); p.append(bild('ui/geschenk')); if (ph !== 'wahl') el('span', '', p, spiel.S.frei); else p.style.padding = '0 4px'; return p; } if (z === 'regal') { const p = el('span', 'preis'); p.append(bild(`shop/pack-${TEAMS[t].id}`)); el('span', '', p, spiel.S.regal[t]); return p; } return preisEl(D.einkauf, z ? 'geht' : 'nein'); }
  function bauWahl(e) {
    xKnopf(e, 'pack'); const ti = titel(e, 'ui/knopf-pack', 'Welches?'); if (spiel.S.frei) { const g = el('span', 'tafel', ti); g.append(bild('ui/geschenk')); el('span', '', g, spiel.S.frei); } const nT = spiel.offen(), n = nT + (spiel.glitzerDa() ? 1 : 0), by = 84, bh = H - by - 12, r = raster(n, B - 32, bh - 10, 1.55, 12, 150), ox = (B - r.s * (r.w + 12) + 12) / 2, oy = by + (bh - r.z * (r.h + 12) + 12) / 2;
    for (let j = 0; j < n; j++) { const i = j < nT ? j : GLITZER, rest = n - Math.floor(j / r.s) * r.s, mitteX = rest < r.s ? (r.s - rest) * (r.w + 12) / 2 : 0, b = el('button', 'abs', e); lege(b, ox + mitteX + (j % r.s) * (r.w + 12), oy + Math.floor(j / r.s) * (r.h + 12), r.w, r.h); const im = bild(packBild(i)); im.style.cssText = `width:100%;height:${r.h - 42}px;object-fit:contain`; b.append(im); if (i === GLITZER) b.classList.add('glitzer');
      if (i !== GLITZER) { const st = spiel.teamStand(i), ba = el('i', 'sammel', b), u = el('u', '', ba); u.style.width = 100 * st.hat / st.von + '%'; if (st.hat === st.von) ba.classList.add('voll'); } const p = zahlung(i); p.style.cssText = 'position:absolute;bottom:0;left:50%;transform:translateX(-50%)'; b.append(p); b.setAttribute('aria-label', i === GLITZER ? 'Glitzer-Päckchen' : TEAMS[i].name); knopf(b, i === GLITZER ? 'pg' : 'p' + i, () => { if (i === GLITZER && spiel.S.muenzen < D.glitzer.preis) { neuAnim(b, 'wackel'); Ton.spiele('boing', .4); return; } team = i; ph = 'zu'; Ton.spiele('plopp', .6); s.bau(); }); }
  }
  function packMass() { const h = Math.min(H * (quer ? .66 : .5), 400), b = h * 240 / 340; return { b, h, x: (B - b) / 2, y: (H - h) / 2 - (quer ? 14 : 20) }; }
  function bauZu(e) {
    xKnopf(e, 'pack'); const m = packMass(), p = el('button', 'packgr wart', e); lege(p, m.x, m.y, m.b, m.h); p.setAttribute('aria-label', 'Aufreißen'); for (const k of ['un2', 'o']) el('div', k, p).append(bild(packBild(team))); p.classList.toggle('glitzer', team === GLITZER);
    const z = zahlung(team); z.style.cssText = `position:absolute;left:50%;top:${m.y + m.h + 14}px;transform:translateX(-50%)`; e.append(z);
    let sx = null, sy = 0; p.onpointerdown = ev => { if (performance.now() < tippSperre) return; sx = ev.clientX; sy = ev.clientY; try { p.setPointerCapture(ev.pointerId); } catch { /* egal */ } }; p.onpointermove = ev => { if (sx !== null && Math.hypot(ev.clientX - sx, ev.clientY - sy) / M > 32) { sx = null; reisse(p); } }; p.onpointerup = p.onpointercancel = () => { sx = null; };
    knopf(p, 'riss', () => reisse(p));
  }
  function reisse(p) {
    if (ph !== 'zu') return; const r = team === GLITZER ? spiel.oeffneGlitzer() : spiel.oeffne(team);
    if (!r.ok) { if (r.grund !== 'warte') { neuAnim(p, 'wackel'); Ton.spiele('boing', .4); nachAktion(); } return; }
    ph = 'riss'; erg = r.karten; nr = 0; aufgedeckt = false; spiel.merke('pack'); aktiv(); nachAktion(); Ton.spiele('knack', .9); Ton.spiele('wusch', .6);
    p.classList.remove('wart'); const m = mitte(p, .5, .1); sperreTipps(250); funken(m.x, m.y, 26, [(TEAMS[team] || EPISCH).farbe, (TEAMS[team] || EPISCH).farbe2, '#fff']); s.el.querySelectorAll('.x,.preis').forEach(x => x.remove());
    p.querySelector('.o').animate([{ transform: 'none' }, { transform: `translate(120px,-90px) rotate(50deg)`, opacity: 0 }], { duration: 480, fill: 'both', easing: 'ease-out' }); p.querySelector('.un2').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px) scale(.97)', opacity: 1, offset: .5 }, { transform: `translateY(${H * .7}px)`, opacity: 1 }], { duration: 620, fill: 'both', easing: 'ease-in' });
    const t = ++tok; ruhe(700); spaeter(620, () => { if (t !== tok || s.fertig || ph !== 'riss') return; ph = 'karten'; s.bau(); });
  }
  function kMass() { const w = Math.min(quer ? 190 : 266, (H - (quer ? 112 : 290)) / V); return { w, h: w * V, x: (B - w) / 2, y: quer ? 24 : 74 }; }
  function kl() { return quer ? 58 : 76; }
  function bauKarten(e) {
    const m = kMass(), g = erg[nr], strahl = el('div', 'strahlen', e); strahl.style.left = '50%'; strahl.style.top = m.y + m.h / 2 + 'px'; const f = GLUT[g.karte.s]; strahl.style.background = `repeating-conic-gradient(${f} 0 9deg,transparent 9deg 24deg)`;
    const w = kl(), n = erg.length; for (let i = 0; i < n; i++) { const x = (B - n * w - (n - 1) * 14) / 2 + i * (w + 14), y = H - w * V - 12; if (i < nr) { const c = karteEl(erg[i].karte, w); c.style.position = 'absolute'; c.style.left = x + 'px'; c.style.top = y + 'px'; e.append(c); } else { const c = lege(el('div', 'abs', e), x, y, w, w * V); if (i > nr) { const r = bild('ui/kartenruecken'); r.style.cssText = 'width:100%;height:100%'; c.append(r); } else c.className = 'platzl', c.style.position = 'absolute'; } }
    const d = el('button', 'dreh', e); lege(d, m.x, m.y, m.w, m.h); d.setAttribute('aria-label', 'Umdrehen'); const gl = el('div', 'gluehen', d); gl.style.background = `radial-gradient(${f},transparent 68%)`; const we = el('div', 'wend', d), v = el('div', 'vor', we); v.append(karteEl(g.karte, m.w, { neu: g.neu })); el('div', 'hin', we).append(bild('ui/kartenruecken'));
    if (aufgedeckt) { d.classList.add('offen'); if (g.karte.s >= 3) strahl.style.opacity = .55; } else d.animate([{ transform: 'translateY(60px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    const weiter = () => {
      if (wartet() || s.fertig || ph !== 'karten') return;
      if (!aufgedeckt) {
        const sp = [0, 60, 400, 650, 950, 1600, 2000][g.karte.s]; aufgedeckt = true; ruhe(sp + 520); if (g.karte.s >= 2) d.classList.add('spannung'); if (g.karte.s >= 3) { Ton.spiele('funkel', .4, .7); Ton.trommel(sp); }
        const t = tok; spaeter(sp, () => { if (t !== tok || s.fertig || !d.isConnected) return; d.classList.remove('spannung'); d.classList.add('offen'); const c = mitte(d); funken(c.x, c.y, [0, 10, 24, 60, 110, 200, 240][g.karte.s], FUNKEN[g.karte.s], [0, .7, .9, 1.1, 1.4, 1.7, 1.8][g.karte.s]); Ton.fanfare(g.karte.s); Ton.sag(['', '', 'selten', 'super', 'gold', 'regenbogen', 'episch'][g.karte.s] || (g.neu ? 'neu' : 'doppelt')); if (g.karte.s >= 3) strahl.style.opacity = .55; if (g.karte.s >= 4) neuAnim(e, 'beben'); });
        return;
      }
      ruhe(260); aufgedeckt = false; if (++nr >= erg.length) { nr = erg.length - 1; ph = 'ende'; spiel.zugGesehen(); nachAktion(); } Ton.spiele('wusch', .35); s.bau();
    };
    knopf(d, 'karte', weiter); e._flaeche = () => { aktiv(); weiter(); }; if (!e.classList.contains('ruhig')) e.classList.add('ruhig');
  }
  function bauEnde(e) {
    e._flaeche = null; const n = erg.length, w = Math.min(quer ? 178 : 170, (B - 30 - (n - 1) * 12) / n, (H - 130) * .71), h = w * V, y = (H - 96 - h) / 2;
    erg.forEach((g, i) => { const c = karteEl(g.karte, w, { neu: g.neu, id: 'e' + i, tipp: () => zeigeKarte(g.karte) }); c.style.position = 'absolute'; c.style.left = (B - n * w - (n - 1) * 12) / 2 + i * (w + 12) + 'px'; c.style.top = y + 'px'; e.append(c); });
    const z = el('button', 'gross', e), f = el('button', 'gross', e); z.classList.add('ruhigknopf'); f.dataset.start = 1; lege(z, B / 2 - 156, H - 86, 126, 64); lege(f, B / 2 - 16, H - 90, 172, 72); z.append(bild(packBild(team))); z.append(zahlung(team)); z.setAttribute('aria-label', 'Noch eins'); el('span', 'haken weiss', f); f.setAttribute('aria-label', 'Fertig'); z.disabled = team === GLITZER ? spiel.S.muenzen < D.glitzer.preis : !spiel.packZahlung(team);
    knopf(z, 'nochmal', () => { if (wartet()) return; e.classList.remove('ruhig'); ph = 'zu'; ruhe(200); Ton.spiele('plopp', .6); s.bau(); }); knopf(f, 'fertig', () => { if (!wartet()) schliesse('pack'); });
  }
}

// ----- Einstellungen & Eltern -----
function zeigeOptionen() {
  Ton.spiele('tipp', .6);
  const s = oeffneBlatt('optionen', 'filz', e => {
    xKnopf(e, 'optionen'); titel(e, null, 'Einstellungen'); const b = Math.min(280, B - 60), x = (B - b) / 2, y0 = quer ? 92 : H * .26;
    [['ton', opt.ton ? '🔊 Ton an' : '🔇 Ton aus'], ['musik', opt.musik ? '🎵 Musik an' : '🎵 Musik aus'], ['info', 'Für Eltern']].forEach(([id, t], i) => { const k = el('button', 'taste', e, t); lege(k, x, y0 + i * 88, b, 72); k.style.fontSize = '26px'; if (id !== 'info' && !opt[id]) k.style.filter = 'grayscale(.8)';
      knopf(k, 'o-' + id, () => { if (id === 'info') { zeigeInfo(); return; } opt[id] = opt[id] ? 0 : 1; leg(KEYO, JSON.stringify(opt)); Ton.stelle(!!opt.ton, !!opt.musik); Ton.spiele('tipp', .6); s.bau(); }); });
  });
}
function zeigeInfo() {
  oeffneBlatt('info', 'filz', e => {
    xKnopf(e, 'info'); titel(e, null, 'Für Eltern'); const c = D.chance, t = el('div', 'mittext elterntext', e);
    t.textContent = `Kein echtes Geld, keine Werbung, keine Anmeldung. Der Spielstand liegt nur auf diesem Gerät.\n\nWas im Päckchen steckt, ist Zufall. Chance je Karte: Normal ${c[1]} %, Selten ${c[2]} %, Super ${c[3]} %, Gold ${c[4]} %, Regenbogen ${c[5]} %.\n\nSicher dabei: spätestens im ${D.garantieSuper}. Päckchen eine Super-Karte, im ${D.garantieRegenbogen}. eine Regenbogen-Karte. Glitzer-Päckchen kosten nur Spiel-Münzen. Epische Karten sind sehr selten: ${String(+(D.glitzer.chance * 100).toFixed(2)).replace(".", ",")} % je Glitzer-Päckchen, spätestens im ${D.glitzer.garantie}.`;
    const k = el('button', 'taste', e, 'Neu anfangen'); lege(k, B / 2 - 110, H - 92, 220, 62); k.style.fontSize = '22px'; knopf(k, 'o-neu', zeigeEltern);
  });
}
function zeigeEltern() {
  let a, b, ein = '', sicher = false; const neueAufgabe = () => { a = 12 + Math.floor(Math.random() * 7); b = 6 + Math.floor(Math.random() * 4); ein = ''; }; neueAufgabe();
  const s = oeffneBlatt('eltern', 'filz', e => {
    xKnopf(e, 'eltern'); titel(e, null, 'Für Eltern');
    if (sicher) { const t = el('div', 'mittext', e, 'Wirklich alles löschen?\nMünzen, Karten und Laden sind dann weg.'); t.style.top = H * .24 + 'px'; const n = el('button', 'gross', e, 'Behalten'), j = el('button', 'taste', e, 'Löschen'); n.dataset.start = 1; lege(n, B / 2 - 120, H * .5, 240, 72); lege(j, B / 2 - 90, H * .5 + 90, 180, 64); j.style.fontSize = '22px'; knopf(n, 'behalten', () => schliesse('eltern')); knopf(j, 'loeschen', () => { spiel.lade(null); banner.length = 0; albumSeite = vitSeite = tauSeite = 0; sichere(true); schliesse('optionen'); zeichneAlles(); }); return; }
    const f = el('div', 'mittext', e, `Alles löschen? Bitte rechnen:\n${a} × ${b} = ${ein || '?'}`); f.style.top = '84px'; const w = 76, h = quer ? 60 : 70, sp = quer ? 6 : 3, ox = (B - sp * (w + 10) + 10) / 2, y0 = quer ? 150 : 170;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach((t, i) => { const k = el('button', 'taste', e, t); lege(k, ox + (i % sp) * (w + 10), y0 + Math.floor(i / sp) * (h + 10), w, h); knopf(k, 'e' + i, () => { Ton.spiele('tipp', .4); if (t === '⌫') ein = ein.slice(0, -1); else if (t === 'OK') { if (+ein === a * b) sicher = true; else { neueAufgabe(); Ton.spiele('boing', .4); } } else if (ein.length < 3) ein += t; s.bau(); }); });
  });
}
function zeichneAlles() { faecher.forEach(f => { f._sig = null; }); minis._sig = null; zeichneSchlange(true); zeichne(); }

// ================= Finger-Hinweis =================
function hinweisZiel() {
  const S = spiel.S, h = S.hilfe, oben = stapel.at(-1), v = S.schlange[0];
  if (oben) {
    if (oben.id === 'pack') { const z = oben.ziel(); if (z && (!h.pack || ruheSeit > (oben.phase() === 'karten' ? 2.5 : 4))) return { e: z, wisch: oben.phase() === 'zu' }; if (z) return null; }
    if (oben.id === 'ausbau' && !h.ausbau) return { e: oben.el.querySelector('.kachel.geht') };
    if (oben.id === 'vitrine' && !h.vitrine) return { e: oben.el.querySelector('[data-doppelt]') };
    if (oben.id === 'tausch' && !h.tausch) { const b = oben.el.querySelector('[data-f=tausch]'), d = oben.el.querySelector('[data-doppelt]'); if (b && !b.disabled) return { e: b }; if (d && oben.el.querySelectorAll('.platzl').length > 1) return { e: d }; }
    if (oben.id === 'vitrine' && !S.vitrine.some(Boolean) && ruheSeit > 5 && oben.el.querySelector('[data-doppelt]')) return { e: oben.el.querySelector('[data-doppelt]') };
    return ruheSeit > 6 ? { e: oben.el.querySelector('.x') } : null;
  }
  if (!gestartet || !v || !blase.classList.contains('an')) return null;
  const kunde = { e: faecher[v.wunsch] };
  if (S.verkauft < 4) return kunde;
  if (!h.pack && spiel.packZahlung(0)) return { e: K.pack };
  if (!h.ausbau && !K.ausbau.punkt.hidden) return { e: K.ausbau };
  if (!h.vitrine && S.vitrine.includes(null) && spiel.doppelte().length) return { e: O.vitrine };
  if (!h.album && S.packs >= 2) return { e: K.album };
  return ruheSeit > 7 ? kunde : null;
}
function hinweis() {
  const z = ruheSeit > .9 ? hinweisZiel() : null; if (!z || !z.e || !z.e.isConnected) { hand.classList.remove('an'); return; }
  const m = mitte(z.e, .5, z.wisch ? .14 : z.e.classList.contains('kachel') ? .34 : .62); m.x = Math.max(74, m.x); hand.style.transform = `translate(${m.x - HAND.b * HAND.x}px,${m.y - HAND.h * HAND.y}px)`; hand.classList.toggle('wisch', !!z.wisch); hand.classList.add('an');
}

// ================= Tasten & Controller =================
let mitTasten = false; const fokusEl = () => { const e = document.querySelector('.fokus'); return e && e.isConnected ? e : null; };
function ziele() { const w = passiv ? $('#pause') : !gestartet ? $('#start') : stapel.length ? stapel.at(-1).el : null, q = w ? [...w.querySelectorAll('[data-f]')] : [...document.querySelectorAll('#laden [data-f],#hud [data-f],#leiste [data-f]')]; return q.filter(e => !e.disabled && !e.hidden && e.getClientRects().length && !(e.classList.contains('fach') && e.classList.contains('zu'))); }
function setzeFokus(e) { document.querySelectorAll('.fokus').forEach(x => x.classList.remove('fokus')); if (e) e.classList.add('fokus'); }
function sicherFokus() { const z = ziele(), f = fokusEl(); if (f && z.includes(f)) return f; const n = z.find(e => e.dataset.start) || z.find(e => e.dataset.f !== 'x') || z[0]; setzeFokus(n); return null; }
function richte(dx, dy) {
  mitTasten = true; aktiv(); const f = sicherFokus(); if (!f) return; const a = mitte(f); let best = null, bw = 1e9;
  for (const e of ziele()) { if (e === f) continue; const b = mitte(e), x = b.x - a.x, y = b.y - a.y, vor = x * dx + y * dy, seit = Math.abs(x * dy) + Math.abs(y * dx); if (vor < 6) continue; const w = vor + seit * 2.2; if (w < bw) { bw = w; best = e; } }
  if (best) { setzeFokus(best); Ton.spiele('tipp', .25); }
}
function ok() { mitTasten = true; Ton.start(); let f = sicherFokus(); if (!f && (!gestartet || passiv)) f = fokusEl(); if (f) f.click(); }
function zurueck() { mitTasten = true; if (passiv) return; const s = stapel.at(-1); if (s?.id === 'pack' && s.phase() === 'karten') { s.el.querySelector('.dreh')?.click(); return; } if (s && s.el.querySelector('.x')) schliesse(); else if (s) s.el.querySelector('[data-f=fertig]')?.click(); }
addEventListener('keydown', e => {
  const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === 'Tab') { e.preventDefault(); mitTasten = true; const z = ziele(), f = sicherFokus(); if (f) setzeFokus(z[(z.indexOf(f) + (e.shiftKey ? z.length - 1 : 1)) % z.length]); }
  else if (r) { e.preventDefault(); richte(...r); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) ok(); } else if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); zurueck(); }
});
const padAlt = {}; let padWdh = 0;
function pad(jetzt) {
  let p; try { p = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected); } catch { return; } if (!p) return;
  const b = i => !!p.buttons[i]?.pressed, ax = p.axes[0] || 0, ay = p.axes[1] || 0, st = { l: b(14) || ax < -.55, r: b(15) || ax > .55, o: b(12) || ay < -.55, u: b(13) || ay > .55, a: b(0), b: b(1), lb: b(4), rb: b(5) };
  const neu = k => st[k] && !padAlt[k], ri = { l: [-1, 0], r: [1, 0], o: [0, -1], u: [0, 1] };
  for (const k in ri) if (neu(k)) { richte(...ri[k]); padWdh = jetzt + 380; } else if (st[k] && jetzt > padWdh) { richte(...ri[k]); padWdh = jetzt + 150; }
  if (neu('a')) ok(); if (neu('b')) zurueck(); const o = stapel.at(-1); if (o?.id === 'album') { if (neu('lb')) o.geh(-1); if (neu('rb')) o.geh(1); }
  Object.assign(padAlt, st);
}

// ================= Hauptschleife =================
let spielZeit = 0, alt = 0, hTakt = 0, sTakt = 0;
function schleife(t) {
  requestAnimationFrame(schleife); const dt = Math.min(.05, Math.max(0, (t - alt) / 1000 || 0)); alt = t; pad(t); if (document.hidden || passiv) return;
  if (gestartet) {
    spiel.tick(dt); ruheSeit += dt; verarbeite(); if (spiel.geaendert()) { zeichne(); zeichneSchlange(); sichere(); }
    if (!stapel.length && !fan && spiel.S.vitrine.some(v => v && v.rest < 2.2)) fanKommt(); else if (fan && !fan.geht && !spiel.S.vitrine.some(v => v && v.rest < 2.6)) { fan.leer = (fan.leer || 0) + dt; if (fan.leer > 1.5) fanGeht(); }
    if (merkTipp) { const m = merkTipp, v = spiel.S.schlange[0]; if (t > m.bis || stapel.length) merkTipp = null; else if (v && v.wunsch === m.i && spiel.S.regal[m.i] > 0 && t > rueckBis) { const r = spiel.tippeFach(m.i); if (r.grund !== 'warte') { merkTipp = null; if (r.ok) { aktiv(); verkaufZeigen(r); nachAktion(); } } } }
    if (stapel.at(-1)?.id === 'ausbau' && stapel.at(-1).geld !== spiel.S.muenzen && !finger.size) { const s = stapel.at(-1); if (s.geld !== undefined) s.bau(); s.geld = spiel.S.muenzen; }
    if ((spielZeit += dt) > 1500) { spielZeit = 0; melde('ui/stern', 'Schön gespielt! Zeit für eine kleine Pause?'); }
    zeigeBanner(t); uhrenStellen(); if ((hTakt += dt) > .25) { hTakt = 0; hinweis(); if (mitTasten) sicherFokus(); } if ((sTakt += dt) > 5) { sTakt = 0; zeichneHud(); if (spiel.S.vitrine.some(Boolean)) sichere(); }
  }
  malFx(dt);
}
document.addEventListener('visibilitychange', () => { Ton.pause(document.hidden || passiv); if (document.hidden) { if (gestartet) sichere(); } else abgleich(); });
// zurück im Fenster: hat inzwischen ein anderes gespielt, dessen Stand übernehmen
function abgleich() { spiel.pruefeTag(heute()); if (passiv) { weiterHier(); return; } const da = hol(KEY); if (da !== null && da !== letzter) uebernimm(); }
addEventListener('pageshow', e => { if (e.persisted) abgleich(); });
addEventListener('pagehide', () => { if (gestartet && !document.hidden) sichere(); });
addEventListener('storage', e => { if (e.key === KEYF && e.newValue && e.newValue !== ICH && gestartet) { fremderStand(); return; } if (e.key !== KEY || !e.newValue || e.newValue === letzter) return; if (document.hidden || !gestartet) uebernimm(); else fremderStand(); });
addEventListener('bildda', e => { if (e.detail === 'shop/raum') raumBild(); else if (e.detail.startsWith('karten/')) minis._sig = null; });
let rT = 0; const neuGroesse = () => { clearTimeout(rT); rT = spaeter(80, ordne); }; addEventListener('resize', neuGroesse); addEventListener('orientationchange', () => spaeter(250, ordne));
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());

spiel.pruefeTag(heute()); ordne(); zeichne();
knopf($('#los'), 'los', () => { if (gestartet) return; Ton.start(); gestartet = true; leg(KEYF, ICH); $('#start').remove(); Ton.spiele('tada', .6); Ton.sag('start'); setzeFokus(null); sperreTipps(); spiel.holeEreignisse(); zeichneAlles(); zeigeOffenenZug(); if (mitTasten) sicherFokus(); });
const vorab = ['shop/raum', 'shop/regal', 'shop/kasse', 'shop/verkaeufer', 'shop/vitrine', 'ui/muenze', 'ui/stern', 'ui/hand', 'ui/knopf-pack', 'ui/knopf-album', 'ui/knopf-hammer', 'ui/kartenruecken', 'ui/pokal', ...TEAMS.slice(0, spiel.offen()).map(t => 'shop/pack-' + t.id)];
Promise.all(vorab.map(lade)).then(() => { $('#los').disabled = false; });
requestAnimationFrame(schleife);
window.__kk = { spiel, stapel, fehlt, get quer() { return quer; }, get masse() { return { B, H, M }; } };
