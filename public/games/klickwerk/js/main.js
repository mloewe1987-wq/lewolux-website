// Klickwerk – Hauptprogramm: Bildschirme, Ablauf, Belohnungen
import * as THREE from '../vendor/three.module.min.js';
import { initScene, S, frame, nudgeOrbit, setViewShift, raycast } from './scene.js';
import { bakeModel, COLORS } from './bricks.js';
import { SERIES, SETS, SET, model, PLAN_V } from './sets.js';
import { modelThumb } from './icons.js';
import { Builder } from './build.js';
import { SFX, AUDIO, unlock, setMusic, haptic } from './audio.js';
import * as G from './state.js';
import { initPad } from './pad.js';
import { FreeBuild } from './free.js';
import { makeBox, makeBag, placeBags, ripBag, disposeBag } from './unbox.js';
import { Bowls, bowlAnchor } from './bowls.js';
import { applyMat, matUrl, MAT_IDS } from './mats.js';
import { modelThumb as mthumb } from './icons.js';

const P = G.P;
const $ = (s, el = document) => el.querySelector(s);
const ui = $('#ui');
const fmt = (n) => n.toLocaleString('de-DE');
const AVATARS = ['🦁', '🦊', '🐼', '🐸', '🦉', '🐯', '🐨', '🐵', '🦄', '🐙', '🐧', '🐻'];
const RAR = { R: 'Selten', SR: 'Super selten', SSR: 'Episch', UR: 'Meisterwerk' };
AUDIO.sfx = P.set.sfx; AUDIO.music = P.set.music;

/* ---------- Grundgerüst ---------- */
initScene($('#c3d'));
let view = null; // aktuelles 3D-Objekt auf dem Tisch
let builder = null, free = null;
const T = { screen: 'home' };

function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function toast(txt, ic = '✨') {
  const el = h(`<div class="toast"><i>${ic}</i><span>${txt}</span></div>`);
  $('#toasts').appendChild(el); setTimeout(() => el.classList.add('out'), 2200); setTimeout(() => el.remove(), 2700);
}
function layer(html, cls = '') {
  const el = h(`<div class="layer ${cls}">${html}</div>`);
  ui.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
  return el;
}
function closeLayer(el) { if (!el) return; el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 220); }
function topLayer() { const l = ui.querySelectorAll('.layer'); return l[l.length - 1] || null; }
export function back() { const t = topLayer(); if (t && t.dataset.back !== 'no') { SFX.tap(); const b = t.querySelector('[data-back]'); if (b) b.click(); else closeLayer(t); return true; } return false; }

/* ---------- Vorschaubilder (Warteschlange, damit nichts ruckelt) ---------- */
const tq = []; let tbusy = false;
function thumb(id, dark = false, size = 256) {
  const img = new Image(); img.className = 'th' + (dark ? ' dark' : ''); img.alt = SET[id].n; img.decoding = 'async';
  img.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  tq.push({ id, dark, size, img }); pump();
  return img;
}
function pump() {
  if (tbusy || !tq.length) return; tbusy = true;
  requestAnimationFrame(() => setTimeout(() => {
    const j = tq.shift();
    if (j.img.isConnected || tq.length < 40) { try { j.img.src = modelThumb(j.id, model(j.id).parts, j.size, j.dark); j.img.classList.add('ok'); } catch (e) { console.warn(e); } }
    tbusy = false; pump();
  }, 0));
}

/* ---------- Kopfleiste ---------- */
function topbar() {
  const need = G.xpNeed(P.lvl), pc = Math.min(100, P.xp / need * 100);
  return `<header class="top">
    <button class="me" data-act="profile" data-nav aria-label="Profil"><span class="av">${AVATARS[P.av] || '🦁'}</span><span class="mi"><b>${esc(P.name)}</b><span class="lv">Lv ${P.lvl}</span><span class="xpb"><i style="width:${pc}%"></i></span></span></button>
    <div class="tr"><span class="coins" data-act="shop" data-nav><i class="cn"></i><b id="coinN">${fmt(P.coins)}</b><em>+</em></span>
    <button class="ibtn" data-act="settings" data-nav aria-label="Einstellungen">⚙️</button></div>
  </header>`;
}
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
function refreshTop() { const t = $('.top', ui); if (t) t.replaceWith(h(topbar())); }
function boxCard(id, o = {}) {
  const st = SET[id], sr = SERIES.find((s) => s.id === st.s), r = G.rarity(id);
  return `<div class="box ${o.cls || ''}" style="--sc:${sr.c}" data-id="${id}">
    <div class="bx-top"><span class="logo"><i></i>KLICKWERK</span><span class="rar r-${r}">${r}</span></div>
    <div class="bx-art" data-thumb="${id}"></div>
    <div class="bx-name">${st.n}</div>
    <div class="bx-foot"><span>${sr.ic} ${sr.n}</span><b>${G.parts(id)} Teile</b></div>
  </div>`;
}
function fillThumbs(el) { el.querySelectorAll('[data-thumb]').forEach((d) => { if (!d.firstChild) d.appendChild(thumb(d.dataset.thumb, d.dataset.dark === '1')); }); }

/* ---------- Tisch-Anzeige ---------- */
function clearView() { if (view) { S.root.remove(view); view.traverse((m) => { if ((m.isMesh || m.userData.edges) && !m.userData.keep) m.geometry.dispose(); }); view = null; } S.plinth.visible = false; updShift(); }
/* PC/Breitbild: Teile-Leiste liegt mittig oben über dem Modell (CSS) → Bildmitte um die halbe Leistenhöhe nach unten,
   damit das Modell im freien Bereich darunter steht. Handy: unverändert (0). */
const WIDE = matchMedia('(min-width: 900px) and (min-height: 560px) and (min-aspect-ratio: 1/1)');
function updShift(snap) {
  let px = 0;
  if (T.screen === 'build' && hud && !activeRip && WIDE.matches) { const tw = $('.trayw', hud); if (tw) px = Math.max(0, tw.getBoundingClientRect().bottom * 0.5 - 20); }
  S.fitK = px ? 0.88 : 1; // großer Bildschirm: Modell etwas näher heran, Leiste und Modell rücken zusammen
  setViewShift(px, snap);
}
addEventListener('resize', () => updShift(true));
function showModel(id, o = {}) {
  clearView();
  const m = model(id); view = new THREE.Group();
  const g = bakeModel(m.parts); view.add(g);
  const bb = m.bb, r = Math.max(bb.x1 - bb.x0, bb.z1 - bb.z0) * 0.62 + 1.5;
  if (o.plinth !== false) { S.plinth.visible = true; S.plinth.scale.set(r, 1, r); S.plinth.position.set(0, 0.25, 0); g.position.y = 0.5; }
  S.root.add(view);
  frame({ ...bb, x0: -r, x1: r, z0: -r, z1: r, y1: bb.y1 + 0.5 }, { snap: o.snap, zoom: o.zoom || 1 });
  S.orbit.auto = o.spin ?? 0.18; S.orbit.tPhi = 1.08;
  S.matM.visible = false;
  return view;
}

/* ================= STARTBILDSCHIRM ================= */
function home() {
  T.screen = 'home'; ui.innerHTML = '';
  if (builder) { builder.destroy(); builder = null; }
  if (free) { free.destroy(); free = null; }
  clearBags(); swipeOff();
  const next = P.build ? P.build.id : G.nextCareer();
  const disp = P.display && SET[P.display] ? P.display : null;
  if (disp) showModel(disp, { snap: true, zoom: 1.3 });
  else showModel(next, { snap: true, spin: 0.25, zoom: 1.3 });
  const st = SET[disp || next], sr = SERIES.find((s) => s.id === st.s);
  const done = disp && P.done[disp];
  const d = G.dailyFree(), lg = G.loginState(), wk = G.weekTask(), spinOk = G.spinReady(), pz = P.puzzle.pieces;
  const passL = G.passLevel(), passOpen = G.PASS.some((r) => r.l <= passL && !P.pass.got.includes(r.l));
  const ownedN = Object.keys(P.owned).length;
  const el = h(`<div class="screen home">
    ${topbar()}
    <div class="title"><h1>${st.n}</h1><p>${st.o} <span class="rar r-${G.rarity(st.id)}">${G.rarity(st.id)}</span>${done ? '<span class="tag ok">Fertig gebaut</span>' : '<span class="tag">Als Nächstes</span>'}</p></div>
    <nav class="side l">
      <button class="ev" data-act="week" data-nav><span class="ei">🏰</span><b>Woche</b><small>${wk.got ? '✓' : wk.n + '/' + wk.need}</small><em class="tm">${wk.days} T</em>${!wk.got && wk.n >= wk.need ? '<i class="dot"></i>' : ''}</button>
      <button class="ev" data-act="wheel" data-nav><span class="ei">🎡</span><b>Drehen</b><small id="spinT">${spinOk ? 'Bereit!' : ''}</small>${spinOk ? '<i class="dot"></i>' : ''}</button>
      <button class="ev" data-act="pass" data-nav><span class="ei">⭐</span><b>Bau-Pass</b><small>Stufe ${passL}</small>${passOpen ? '<i class="dot"></i>' : ''}</button>
      <button class="ev" data-act="series" data-nav><span class="ei">${SERIES.find((s) => s.id === wk.series).ic}</span><b>Serien</b><small>${Object.keys(P.done).length}/${SETS.length}</small></button>
    </nav>
    <nav class="side r">
      <button class="ev" data-act="puzzle" data-nav><span class="ei">🧩</span><b>Puzzle</b><small>${pz}/9</small>${pz >= 9 ? '<i class="dot"></i>' : ''}</button>
      <button class="ev" data-act="login" data-nav><span class="ei">📅</span><b>7 Tage</b><small>Tag ${lg.day + 1}</small>${lg.can ? '<i class="dot"></i>' : ''}</button>
      <button class="ev" data-act="daily" data-nav><span class="ei">🎁</span><b>Gratis</b><small>${d.got ? 'morgen' : 'heute'}</small>${!d.got ? '<i class="dot"></i>' : ''}</button>
      <button class="ev" data-act="boxes" data-nav><span class="ei">📦</span><b>Kartons</b><small>${ownedN}</small>${ownedN ? '<i class="dot n">' + ownedN + '</i>' : ''}</button>
    </nav>
    <div class="nextbox" data-act="build" data-id="${next}">${boxCard(next, { cls: 'mini' })}</div>
    <footer class="bottom">
      <button class="nb" data-act="shop" data-nav><span>🛍️</span>Shop</button>
      <button class="nb" data-act="vitrine" data-nav><span>🏛️</span>Vitrine</button>
      <button class="go" data-act="build" data-id="${next}" data-nav data-default>${P.build ? 'WEITERBAUEN' : 'NÄCHSTES SET'}<small>${SET[next].n} · ${G.parts(next)} Teile${P.build ? ' · ' + Math.min(99, Math.round(P.build.done / G.parts(next) * 100)) + ' %' : ''}</small></button>
      <button class="nb" data-act="free" data-nav><span>🧱</span>Freibau</button>
      <button class="nb" data-act="ach" data-nav><span>🏅</span>Erfolge${G.achOpen() ? '<i class="dot"></i>' : ''}</button>
    </footer>
  </div>`);
  ui.appendChild(el); fillThumbs(el);
  if (!P.seen.intro) intro();
  tickHome();
  setTimeout(checkMasterGift, 650);
}
/** Master-Geschenk zeigen, sobald der Startbildschirm frei ist */
function checkMasterGift() {
  const sid = G.masterPending()[0];
  if (!sid || T.screen !== 'home' || topLayer() || !P.seen.intro) return;
  masterGift(sid);
}
function masterGift(sid) {
  const sr = SERIES.find((s) => s.id === sid), id = sr.master, st = SET[id];
  SFX.level(); haptic(30);
  const l = layer(`<div class="giftL" style="--sc:${sr.c}">
    <h2 class="gh">Serie „${sr.n}“ komplett!</h2><p class="gp">Du hast alle ${sr.sets.length} Sets gebaut. Hier ist dein Geschenk …</p>
    <div class="gift" id="gbox"><div class="g-lid"><i class="g-bow"></i></div><div class="g-body"><i class="g-rib"></i></div></div>
    <div class="greveal">${boxCard(id, { cls: 'big' })}<h2>Master-Set freigeschaltet!</h2><p>${st.n} · ${G.parts(id)} Teile</p></div>
    <div class="row g1"><button class="btn y huge" id="gopen" data-nav data-default>🎁 Geschenk öffnen</button></div>
    <div class="row g2"><button class="btn" id="glater" data-nav>Später</button><button class="btn y" id="gbuild" data-nav data-default>Jetzt bauen</button></div>
  </div>`, 'giftLayer');
  l.dataset.back = 'no';
  fillThumbs(l);
  $('#gopen', l).onclick = () => {
    if (!G.claimMaster(sid)) return;
    $('.giftL', l).classList.add('opened'); SFX.done(); haptic(50); confetti(); setTimeout(confetti, 450);
    $('#gopen', l).removeAttribute('data-default');
  };
  $('#glater', l).onclick = () => { closeLayer(l); home(); };
  $('#gbuild', l).onclick = () => { ui.querySelectorAll('.layer').forEach((x) => x.remove()); openBox(id); };
}
let homeTimer = 0;
function tickHome() {
  clearInterval(homeTimer);
  homeTimer = setInterval(() => {
    const t = $('#spinT'); if (!t) return clearInterval(homeTimer);
    if (!G.spinReady()) { const ms = G.SPIN_COOLDOWN - (Date.now() - P.spinAt); const hh = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4), ss = Math.floor(ms % 6e4 / 1e3); t.textContent = hh ? `${hh}:${String(mm).padStart(2, '0')} h` : `${mm}:${String(ss).padStart(2, '0')}`; }
    else t.textContent = 'Bereit!';
  }, 1000);
}
function intro() {
  P.seen.intro = 1; G.save();
  const l = layer(`<div class="panel intro"><div class="ph">Willkommen bei Klickwerk!</div>
    <p class="big">🧱 Bau berühmte Modelle Stein für Stein nach.</p>
    <ul class="how"><li><b>Wischen</b> – Karton aufschlitzen und Tüten aufreißen</li><li><b>Ziehen</b> – jedes Teil mit dem Finger auf seinen leuchtenden Platz ziehen, es rastet mit Klick ein</li><li><b>Antippen</b> – zeigt dir, wo das Teil hingehört</li><li><b>Wischen auf dem Tisch</b> – Modell drehen, mit zwei Fingern zoomen</li></ul>
    <label class="nm">Wie heißt du? <input id="nm" maxlength="14" value="${esc(P.name)}" autocomplete="off"></label>
    <div class="avs">${AVATARS.map((a, i) => `<button class="avp ${i === P.av ? 'sel' : ''}" data-av="${i}" data-nav>${a}</button>`).join('')}</div>
    <button class="btn y" data-close data-nav data-default>Los geht's!</button></div>`, 'modal');
  l.querySelectorAll('.avp').forEach((b) => b.onclick = () => { P.av = +b.dataset.av; l.querySelectorAll('.avp').forEach((x) => x.classList.toggle('sel', x === b)); SFX.tap(); });
  const nm = $('#nm', l); nm.onkeydown = (e) => { if (e.key === 'Enter') $('[data-close]', l).click(); };
  $('[data-close]', l).onclick = () => { P.name = (nm.value.trim() || 'Baumeister').slice(0, 14); G.save(); closeLayer(l); refreshTop(); unlock(); };
}

/* ================= KLICKS ================= */
ui.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  unlock(); SFX.tap();
  const a = b.dataset.act, id = b.dataset.id;
  ({
    build: () => openBox(id), shop, vitrine, series: () => seriesList(), settings, profile, wheel, login: loginScreen, daily: dailyScreen, puzzle: puzzleScreen,
    pass: passScreen, week: weekScreen, boxes: boxesScreen, free: freeBuild, ach: achScreen,
  })[a]?.();
});

/* ================= KARTON ÖFFNEN ================= */
function openBox(id) {
  if (!id) return;
  const st = SET[id];
  if (P.build && P.build.id === id && P.build.step > 0) return startBuild(id, true);
  if (P.build && P.build.id !== id) {
    const l = layer(`<div class="panel"><div class="ph">Anderes Set angefangen</div><p>„${SET[P.build.id].n}“ ist noch nicht fertig (${Math.min(99, Math.round(P.build.done / G.parts(P.build.id) * 100))} %). Trotzdem neu anfangen? Der alte Fortschritt bleibt im Karton.</p>
      <div class="row"><button class="btn" data-back data-nav>Abbrechen</button><button class="btn y" id="go" data-nav data-default>Neu anfangen</button></div></div>`, 'modal');
    $('[data-back]', l).onclick = () => closeLayer(l);
    $('#go', l).onclick = () => { P.owned[P.build.id] = P.owned[P.build.id] || 1; P.build = null; G.save(); closeLayer(l); openBox(id); };
    return;
  }
  // Prüfen: Karriere, besessen oder schon gebaut
  const ok = G.nextCareer() === id || P.owned[id] || P.done[id];
  if (!ok) return toast('Dieses Set hast du noch nicht.', '🔒');
  const m = model(id), r = G.rarity(id), sr = SERIES.find((s) => s.id === st.s);
  ui.querySelectorAll('.screen,.layer').forEach((x) => x.remove());
  clearView(); S.matM.visible = true; frame(m.bb, { snap: true }); applyMat(P.mat);
  const img = new Image(); img.src = mthumb(id, m.parts, 512);
  const bagParts = m.bags.map((bg) => bg.flat());
  const go = () => {
    const box = makeBox({ id, name: st.n, series: sr.n, color: sr.c, parts: m.total, rar: r, rarC: { R: '#3aa6dd', SR: '#8a4fd0', SSR: '#e2563f', UR: '#d9a72e' }[r], img, bags: m.bags.map((_, i) => i + 1), bagParts, cx: (m.bb.x0 + m.bb.x1) / 2, cz: (m.bb.z0 + m.bb.z1) / 2, size: m.bb.size, bagSpots: bagSpots(m) });
    const l = layer(`<div class="gest"><div class="gtop"><b>${st.n}</b><small>${m.total} Teile · ${m.bags.length} ${m.bags.length > 1 ? 'Tüten' : 'Tüte'} · <span class="rar r-${r}">${r}</span></small></div>
      <div class="ghint"><span class="swipe"><i></i></span><b>Wisch über das Klebeband, um den Karton zu öffnen</b><button class="btn sm" id="open" data-nav data-default>Öffnen</button></div>
      <button class="x" data-back aria-label="Schließen">✕</button></div>`, 'gestL');
    $('[data-back]', l).onclick = () => { swipeOff(); box.dispose(); closeLayer(l); home(); };
    const doOpen = async () => {
      swipeOff(); l.classList.add('busy');
      P.build = { id, step: 0, done: 0, t: 0, pv: PLAN_V }; G.save();
      const bags = await box.open();
      closeLayer(l);
      startBuild(id, false, bags);
    };
    $('#open', l).onclick = doOpen;
    swipeOn(doOpen);
  };
  if (img.complete) go(); else { img.onload = go; img.onerror = go; }
}
/** Liegeplätze der Tüten links neben der Bauunterlage */
function bagSpots(m) {
  const list = [];
  m.bags.forEach((_, i) => { const col = Math.floor(i / 4); const v = new THREE.Vector3(m.bb.x0 - 3.5 - col * 5.4, 0, m.bb.z0 + 2.5 + (i % 4) * 6); v.ry = (i % 2 ? 0.25 : -0.2); list.push(v); });
  return list;
}
/* Wischgeste auf der 3D-Fläche */
let swipeFn = null;
const cv = $('#c3d'); let sw0 = null;
cv.addEventListener('pointerdown', (e) => { if (swipeFn) sw0 = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', (e) => { if (swipeFn && sw0 && Math.hypot(e.clientX - sw0.x, e.clientY - sw0.y) > 70) { const f = swipeFn; sw0 = null; f(); } });
cv.addEventListener('pointerup', () => { sw0 = null; });
function swipeOn(fn) { swipeFn = () => { swipeOff(); fn(); }; S.dragLock = true; }
function swipeOff() { swipeFn = null; S.dragLock = false; }
let tableBags = [], bowls = null, activeRip = null;
function clearBags() {
  if (activeRip) { activeRip.abort(); activeRip = null; } S.dragLock = false;
  tableBags.forEach((b) => b && disposeBag(b)); tableBags = [];
  if (bowls) { bowls.dispose(); bowls = null; }
}
const bagInfo = (id) => { const st = SET[id], sr = SERIES.find((s) => s.id === st.s); return { name: st.n, color: sr ? sr.c : '#e2563f' }; };
/* Aufreißen per Finger/Maus: Riss folgt der Bewegung */
cv.addEventListener('pointerdown', (e) => { if (activeRip) activeRip.down(e.clientX, e.clientY); });
cv.addEventListener('pointermove', (e) => { if (activeRip) activeRip.move(e.clientX, e.clientY); });
addEventListener('pointerup', () => { if (activeRip) activeRip.up(); });
addEventListener('pointercancel', () => { if (activeRip) activeRip.up(); });
/** Teile der aktuellen Tüte, die noch nicht verbaut sind (für die Schälchen) */
function restOfBag(b) {
  const bi = b.bag, end = b.bagStart[bi] + b.m.bags[bi].length, out = [];
  for (let s = b.step; s < Math.min(end, b.steps.length); s++) {
    if (s === b.step && b.cur) { for (const q of b.cur) if (!q._done) out.push(q); } else out.push(...b.steps[s]);
  }
  return out;
}
/** freier Bildbereich für die Schälchen (Pixel): unter der Kopfleiste, über der Teile-Leiste (Handy) */
let viewCache = null;
function bowlView() {
  const now = performance.now();
  if (viewCache && now - viewCache.t < 250 && viewCache.w === S.w && viewCache.h === S.h) return viewCache.r;
  const r = { left: 0, right: S.w, top: 0, bottom: S.h };
  if (hud) {
    const bh = $('.bh', hud); if (bh) r.top = bh.getBoundingClientRect().bottom;
    const tw = $('.trayw', hud);
    if (tw && !WIDE.matches) { const tr = tw.getBoundingClientRect(); if (tr.height > 0 && tr.top > S.h * 0.5) r.bottom = tr.top; }
  }
  viewCache = { t: now, w: S.w, h: S.h, r };
  return r;
}
/** Tüten, die auf dem Platz der Schälchen liegen, rutschen weiter nach links */
function avoidBowls(animate) {
  if (!bowls) return;
  const bx = bowls.box, hw = 2.6, hd = 3.3;
  const hit = (x, z, self) => (x + hw > bx.x0 - 0.4 && x - hw < bx.x1 + 0.4 && z + hd > bx.z0 - 0.4 && z - hd < bx.z1 + 0.2) ||
    tableBags.some((o) => o && o !== self && Math.abs((o.userData.tx ?? o.position.x) - x) < hw * 2 - 0.4 && Math.abs(o.position.z - z) < hd * 2 - 0.4);
  for (const bg of tableBags) {
    if (!bg || !bg.parent || bg.parent !== S.root) continue;
    let x = bg.position.x; const z = bg.position.z;
    if (!hit(x, z, bg)) continue;
    for (let k = 0; k < 8 && hit(x, z, bg); k++) x -= 5.4;
    bg.userData.tx = x;
    if (!animate) { bg.position.x = x; continue; }
    const x0 = bg.position.x; let t = 0;
    const tk = (dt) => { t = Math.min(1, t + dt / 0.45); const e = 1 - Math.pow(1 - t, 3); bg.position.x = x0 + (x - x0) * e; bg.position.y = Math.sin(t * Math.PI) * 0.6; if (t >= 1) { bg.position.y = 0; S.tickers.delete(tk); } };
    S.tickers.add(tk);
  }
}
function makeBowls(b, parts) {
  // Hochformat (Handy): schmaler, dafür mehrere Reihen – sonst ragen die äußeren Schalen links/rechts aus dem Bild
  const bb = b.m.bb, wide = Math.max(bb.x1 - bb.x0, 8) + 6, nb = new Bowls(parts, bowlAnchor(bb), S.camera.aspect < 1 ? Math.min(wide, 11) : wide);
  nb.selFn = () => (builder === b && b.selKey && !activeRip ? b.selKey.split(':')[3] : null);
  // Ablage am Bildrand: nur beim Bauen (nicht während eine Tüte aufgerissen wird); freier Bereich zwischen Kopfleiste und Teile-Leiste
  nb.dockOK = () => builder === b && T.screen === 'build' && !activeRip;
  nb.view = bowlView;
  nb.occ = () => (builder === b ? b.occUpdate() : null);
  return nb;
}

/* ================= BAUEN ================= */
/** Spielstand an neue Schrittfolge anpassen (Bauschritte wurden realistischer sortiert):
 *  Schritt aus der Zahl schon verbauter Teile neu bestimmen, nie über das Ende hinaus */
function fixBuildStep(id) {
  const m = model(id), b = P.build, n = m.steps.length;
  if (b.pv !== PLAN_V) {
    let acc = 0, s = 0;
    while (s < n - 1 && acc + m.steps[s].length <= (b.done || 0)) { acc += m.steps[s].length; s++; }
    b.step = s; b.done = acc; b.pv = PLAN_V;
  }
  b.step = Math.max(0, Math.min(b.step || 0, n - 1));
  G.save();
}
let buildT0 = 0, hud = null;
function startBuild(id, resume, bags) {
  clearView(); ui.innerHTML = ''; T.screen = 'build';
  S.matM.visible = true; applyMat(P.mat);
  const st = SET[id];
  hud = h(`<div class="screen build">
    <header class="bh">
      <button class="ibtn" id="pause" aria-label="Pause" data-nav>☰</button>
      <div class="bi"><b>${st.n}</b><span class="brow"><span id="bstep"></span><span class="bcount" id="bcount">🧱 <em id="bcn">0</em> / ${fmt(G.parts(id))}</span></span><span class="bpb"><i id="bpbar"></i></span></div>
      <button class="ibtn" id="hint" aria-label="Tipp" data-nav>💡</button>
      <button class="ibtn" id="cam" aria-label="Kamera" data-nav>🎯</button>
    </header>
    <div class="trayw"><div class="tl" id="tlabel">Teile für diesen Schritt</div><div class="trow"><div class="stepno" id="stepno">1</div><div class="tray" id="tray"></div></div></div>
  </div>`);
  ui.appendChild(hud);
  updShift(true);
  if (P.build && P.build.id === id) fixBuildStep(id);
  builder = new Builder(id, {
    tray: $('#tray', hud), marker: $('#marker'), startStep: P.build ? P.build.step : 0,
    progress: () => updHud(), stepDone: (s) => { P.build.step = s; P.build.done = builder.partsDone; G.partPlaced(0); G.save(); },
    bagDone: (b) => bagOverlay(b), done: () => { updHud(); const bc = $('#bcount', hud); if (bc) { $('#bcn', hud).textContent = fmt(G.parts(id) && builder ? builder.total : 0); bc.classList.add('gold'); } setTimeout(() => { if (builder) finished(id); }, 700); },
    tapHint: () => { if (!P.seen.drag) { P.seen.drag = 1; G.save(); } toast('Zieh das Teil mit dem Finger auf den leuchtenden Platz', '👆'); },
    subDone: (n) => toast(`${String(n).replace(/#\d+$/, '')} fertig – wird aufgesetzt!`, '🧩'),
  });
  buildT0 = performance.now();
  const startBag = builder.bagOf[builder.step] ?? 0;
  // Tüten auf dem Tisch: aus dem Karton oder (beim Weiterbauen) direkt hinlegen
  clearBags();
  const spots = bagSpots(builder.m);
  if (bags) tableBags = bags;
  else { tableBags = builder.m.bags.map((bg, i) => (i < startBag || (i === startBag && builder.step !== builder.bagStart[startBag]) ? null : makeBag(i + 1, bg.flat(), bagInfo(id)))); placeBags(tableBags.filter(Boolean), spots.filter((_, i) => tableBags[i])); }
  if (builder.step === 0 || builder.step === builder.bagStart[startBag]) bagOverlay(startBag);
  else {
    // Weiterbauen: Blick wie nach dem Aufreißen von vorn (nicht der zufällige Drehwinkel der Vitrine) – so liegen die Schälchen im Bild
    const o = S.orbit; o.auto = 0; o.tTheta = Math.round(o.theta / (Math.PI * 2)) * Math.PI * 2 + (S.camera.aspect < 1 ? 0.14 : 0.2); o.tPhi = 0.92;
    builder.showStep(); bowls = makeBowls(builder, restOfBag(builder)); bowls.showNow(); avoidBowls(false);
  }
  updShift(true);
  $('#pause', hud).onclick = pauseMenu;
  $('#hint', hud).onclick = () => { builder.hint(); SFX.tick(); };
  $('#cam', hud).onclick = () => { builder.camFit(false); builder.focusStep(); S.orbit.tTheta = 0.75; S.orbit.tPhi = 1.0; SFX.tick(); };
  updHud();
}
/* Maus: Teil direkt aus dem passenden Schälchen ziehen (wer zuerst zur Schale greift, landet nicht im Leeren).
   Touch bleibt wie bisher (Leiste), damit Drehen am Handy nicht versehentlich ein Teil greift. */
function bowlAt(x, y) {
  if (!bowls || !bowls.list.length) return null;
  const hit = raycast(x, y, bowls.list.map((b) => b.g)); if (!hit) return null;
  for (let o = hit.object; o; o = o.parent) { const b = bowls.list.find((q) => q.g === o); if (b) return b; }
  return null;
}
function bowlKey(b, bw) {
  if (!b.cur || bw.left <= 0) return null;
  const own = (c) => bowls.bowlByColor(c) === bw;
  const ok = (k) => k && own(k.split(':')[3]) && b.candidates(k).length;
  if (ok(b.selKey)) return b.selKey;
  for (const el of b.o.tray.querySelectorAll('.titem:not(.gone)')) if (ok(el.dataset.k)) return el.dataset.k;
  return null;
}

let bowlDrag = null;
addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || e.target !== cv || T.screen !== 'build' || !builder || activeRip || builder.waiting || builder.drag) return;
  // Touch: nur aus der Ablage am Bildrand (dort wird nicht gedreht); Maus: immer
  if (e.pointerType !== 'mouse' && !(bowls && bowls.dock.t > 0.5)) return;
  const bw = bowlAt(e.clientX, e.clientY); if (!bw) return;
  const k = bowlKey(builder, bw);
  if (!k) { if (bw.left > 0) toast('Diese Farbe brauchst du erst später', '🥣'); return; }
  e.preventDefault();
  builder.selKey = k; builder.markSel(); SFX.pick();
  bowlDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
  S.dragLock = true;
}, true);
addEventListener('pointermove', (e) => {
  if (!bowlDrag) { if (e.pointerType === 'mouse' && e.target === cv && T.screen === 'build' && bowls && !S.dragLock && e.buttons === 0) { const bw = bowlAt(e.clientX, e.clientY); cv.style.cursor = bw && builder && bowlKey(builder, bw) ? 'grab' : ''; } return; }
  if (e.pointerId !== bowlDrag.id || !builder) return;
  if (!bowlDrag.on && Math.hypot(e.clientX - bowlDrag.x, e.clientY - bowlDrag.y) > 6) { bowlDrag.on = true; cv.style.cursor = 'grabbing'; builder.startDrag(builder.selKey, e); }
  if (bowlDrag.on) builder.moveDrag(e);
}, true);
const bowlUp = (e) => {
  if (!bowlDrag || e.pointerId !== bowlDrag.id) return;
  const d = bowlDrag; bowlDrag = null; cv.style.cursor = '';
  if (!builder) { S.dragLock = false; return; }
  if (d.on && builder.drag) builder.endDrag(e); else { S.dragLock = false; if (!d.on) builder.hint(); }
};
addEventListener('pointerup', bowlUp, true);
addEventListener('pointercancel', (e) => { if (bowlDrag && e.pointerId === bowlDrag.id) { const on = bowlDrag.on; bowlDrag = null; cv.style.cursor = ''; S.dragLock = false; if (on && builder) builder.cancelDrag(); } }, true);
let lastParts = 0;
function updHud() {
  if (!builder || !hud) return;
  const b = builder, done = b.partsDone, tot = b.total;
  if (done > lastParts) { G.partPlaced(done - lastParts); }
  lastParts = done;
  $('#bstep', hud).textContent = `Tüte ${Math.min(b.bag + 1, b.m.bags.length)}/${b.m.bags.length} · Schritt ${Math.min(b.step + 1, b.steps.length)}/${b.steps.length}`;
  $('#stepno', hud).textContent = Math.min(b.step + 1, b.steps.length);
  $('#tlabel', hud).textContent = b.subName ? `Unterbau: ${b.subName.replace(/#\d+$/, '')}` : 'Teile für diesen Schritt';
  hud.classList.toggle('subm', !!b.subName);
  $('#bpbar', hud).style.width = (done / tot * 100) + '%';
  // Teile-Zähler: verbaut / gesamt (inkl. Figurenteile), kurzer Puls beim Hochzählen, golden bei 100 %
  const bc = $('#bcount', hud), bn = $('#bcn', hud);
  if (bc && bn) { const shown = +bn.dataset.n || 0; bn.textContent = fmt(done); bn.dataset.n = done; $('#bcount', hud).lastChild.textContent = ' / ' + fmt(tot);
    if (done > shown) { bc.classList.remove('pulse'); void bc.offsetWidth; bc.classList.add('pulse'); }
    bc.classList.toggle('gold', done >= tot); }
  if (bowls && !activeRip && b.cur) {
    bowls.sync(restOfBag(b));
    // Teile-Leiste passend zu den Schälchen einfärben
    hud.querySelectorAll('.titem').forEach((el) => { const c = bowls.tint(el.dataset.k.split(':')[3]); if (c && !el.classList.contains('bw')) { el.style.setProperty('--bowl', c); el.classList.add('bw'); } });
  }
}
async function bagOverlay(bi) {
  const b = builder; if (!b) return;
  const bp = b.m.bags[bi].flat(), n = bp.length;
  let bag = tableBags[bi];
  if (!bag) { bag = makeBag(bi + 1, bp, bagInfo(b.id)); const sp = bagSpots(b.m)[bi]; bag.position.copy(sp); S.root.add(bag); tableBags[bi] = bag; }
  // alte (leere) Schälchen weg, neue für diese Tüte bereitstellen
  if (bowls) { const old = bowls; bowls = null; old.popOut(); }
  const nb = makeBowls(b, bp); bowls = nb;
  tableBags[bi] = null; avoidBowls(true); tableBags[bi] = bag;
  S.dragLock = true;
  const rip = ripBag(bag, bp, { x: (nb.box.x0 + nb.box.x1) / 2, z: nb.box.z1 + 3.2 }, { bowls: nb });
  activeRip = rip; S.dragLock = true; updShift(); // Tüte/Schälchen wie bisher mittig, Leiste ist dabei leer
  const l = layer(`<div class="gest"><div class="ghint rip"><span class="swipe"><i></i></span><b>Tüte ${bi + 1} von ${b.m.bags.length} · ${n} Teile<br><span class="mtxt">Am Rand oben entlangwischen</span><span class="ptxt">Ⓐ halten zum Aufreißen</span></b><button class="btn sm" id="rip" data-nav data-default>Aufreißen</button></div></div>`, 'gestL');
  l.dataset.back = 'no';
  $('#rip', l).onclick = () => rip.auto();
  rip.onTorn = () => {
    const g = $('.ghint', l); if (!g) return;
    g.classList.add('sorting');
    g.innerHTML = `<span class="bowlic"></span><b>Steine werden in Schälchen sortiert …<br><span class="mtxt">Tippen = sofort fertig</span><span class="ptxt">Ⓐ = sofort fertig</span></b><button class="btn sm" id="skip" data-nav data-default>Überspringen</button>`;
    $('#skip', l).onclick = () => rip.skip();
  };
  await rip.done;
  if (activeRip === rip) activeRip = null;
  updShift();
  S.dragLock = false; const gh = $('.ghint', l); if (gh) gh.style.visibility = 'hidden'; closeLayer(l);
  if (tableBags[bi] === bag) tableBags[bi] = null;
  if (builder === b) { b.camFit(false); const o = S.orbit; o.tTheta = Math.round(o.theta / (Math.PI * 2)) * Math.PI * 2 + (S.camera.aspect < 1 ? 0.14 : 0.2); o.tPhi = 0.92; b.showStep(); }
}
function pauseMenu() {
  if (!builder) return;
  const b = builder;
  const l = layer(`<div class="panel"><div class="ph">Pause</div>
    <p>${SET[b.id].n} – ${b.partsDone} von ${b.total} Teilen (${Math.round(b.partsDone / b.total * 100)} %)</p>
    <div class="col"><button class="btn y" data-back data-nav data-default>Weiterbauen</button>
    <button class="btn" id="toHome" data-nav>Zum Startbildschirm</button>
    <button class="btn" id="snd" data-nav>${AUDIO.sfx ? '🔊 Klänge an' : '🔇 Klänge aus'}</button>
    <button class="btn" id="mus" data-nav>${AUDIO.music ? '🎵 Musik an' : '🎵 Musik aus'}</button>
    <button class="btn" id="mats" data-nav>🧶 Spielmatte</button></div>
    <p class="hint">Dein Fortschritt wird nach jedem Schritt gespeichert.</p></div>`, 'modal');
  $('#mats', l).onclick = () => { closeLayer(l); matsScreen(); };
  $('[data-back]', l).onclick = () => closeLayer(l);
  $('#toHome', l).onclick = () => { closeLayer(l); home(); };
  $('#snd', l).onclick = (e) => { AUDIO.sfx = P.set.sfx = !AUDIO.sfx; G.save(); e.target.textContent = AUDIO.sfx ? '🔊 Klänge an' : '🔇 Klänge aus'; };
  $('#mus', l).onclick = (e) => { P.set.music = !AUDIO.music; setMusic(P.set.music); G.save(); e.target.textContent = AUDIO.music ? '🎵 Musik an' : '🎵 Musik aus'; };
}
const FANS = ['Lena_baut', 'KlemmbausteinKai', 'Oma_Gerda', 'TurmTom', 'MiaMakes', 'Steinchen99', 'BauBen', 'Luca_L', 'NordseeNele', 'PixelPaul', 'Hanna.H', 'Jonas_Brick'];
const COMMENTS = ['Wow, so viele Details! 😍', 'Das steht jetzt in meinem Regal!', 'Die Farben sind der Hammer.', 'Hab ich auch gebaut, so entspannend 😌', 'Respekt, {n} Teile!', 'Sieht aus wie echt!', 'Mein Lieblingsset bisher 🧱', 'Wie lange hast du gebraucht?', 'Das muss ich auch bauen!', 'Klick, klick, klick … herrlich 😄', 'Mega schön geworden!', 'Das kenn ich aus dem Urlaub!'];
function finished(id) {
  const secs = Math.round((performance.now() - buildT0) / 1000);
  const res = G.finishSet(id, secs);
  // Master-Set fertig → Spielmatte der Serie freischalten (Geschenk kommt nach der Fertig-Tafel)
  let newMat = null;
  if (SET[id].master && MAT_IDS.includes(SET[id].s)) { P.matsGot = P.matsGot || []; if (!P.matsGot.includes(SET[id].s)) { P.matsGot.push(SET[id].s); newMat = SET[id].s; G.save(); } }
  builder.destroy(); builder = null; hud = null; lastParts = 0; clearBags(); updShift();
  ui.innerHTML = '';
  showModel(id, { spin: 0.45 });
  SFX.done(); haptic(40);
  confetti();
  const st = SET[id], n = G.parts(id);
  const pick = (arr, k) => arr.slice().sort(() => Math.random() - 0.5).slice(0, k);
  const us = pick(FANS, 3), ts = pick(COMMENTS, 3), avs = pick(AVATARS, 3);
  const coms = [0, 1, 2].map((i) => ({ u: us[i], t: ts[i].replace('{n}', n), likes: (Math.random() * 300 + 5) | 0, av: avs[i] }));
  const l = layer(`<div class="doneL">
    <div class="done-h"><div class="ribbon">GESCHAFFT!</div><h2>${st.n}</h2><p>${n} Teile · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} min</p></div>
    <div class="done-b">
      <div class="rewards"><span><i class="cn"></i>+${res.coins}</span><span>✨ +${res.xp} EP</span><span>⭐ +${res.stars}</span>${res.piece ? '<span>🧩 +1</span>' : ''}</div>
      <div class="fact"><b>Wusstest du?</b><p>${st.f}</p></div>
      <div class="coms">${coms.map((c) => `<div class="com"><span class="cav">${c.av}</span><div><b>${c.u}</b><p>${c.t}</p></div><em>♥ ${c.likes}</em></div>`).join('')}</div>
    </div>
    <button class="btn y huge" data-back data-nav data-default>Weiter</button></div>`, 'doneLayer');
  const lvl = () => { if (res.ups.length) setTimeout(() => levelUp(res.ups[res.ups.length - 1]), 300); };
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); if (newMat) setTimeout(() => matGift(newMat, lvl), 350); else lvl(); };
}
/** Geschenk nach einem Master-Set: neue Spielmatte mit Vorschau */
function matGift(sid, after) {
  const sr = SERIES.find((s) => s.id === sid);
  SFX.level(); haptic(30);
  const l = layer(`<div class="matGift" style="--sc:${sr.c}">
    <div class="mg-ribbon">GESCHENK</div>
    <h2>Neue Spielmatte freigeschaltet!</h2>
    <p>Für das Master-Set „${esc(sr.masterSet ? sr.masterSet.n : sr.n)}“</p>
    <div class="mg-prev"><img alt="" src="${matUrl(sid)}"><i class="mg-shine"></i></div>
    <b class="mg-name">${sr.ic} Spielmatte „${esc(sr.n)}“</b>
    <div class="row"><button class="btn" id="mlater" data-nav>Später</button><button class="btn y" id="muse" data-nav data-default>Jetzt verwenden</button></div>
  </div>`, 'giftLayer');
  l.dataset.back = 'no';
  confetti(); setTimeout(confetti, 500);
  const end = () => { closeLayer(l); after && after(); };
  $('#muse', l).onclick = () => { P.mat = sid; G.save(); applyMat(sid); toast('Spielmatte gewählt', '🧶'); end(); };
  $('#mlater', l).onclick = end;
}
/** Auswahl der Spielmatte (Einstellungen / Pause) */
function matsScreen(back) {
  const got = new Set(P.matsGot || []);
  const tiles = [{ id: null, n: 'Schneidematte', ic: '🟩' }, ...MAT_IDS.map((id) => { const sr = SERIES.find((s) => s.id === id); return { id, n: sr ? sr.n : id, ic: sr ? sr.ic : '', m: sr && sr.masterSet ? sr.masterSet.n : '' }; })];
  const l = layer(`<div class="sheet"><div class="sh"><button class="ibtn" data-back data-nav aria-label="Zurück">←</button><h2>🧶 Spielmatten</h2><span class="pr">${got.size}/${MAT_IDS.length}</span></div>
    <p class="hint">Für jedes fertig gebaute Master-Set gibt es die passende Spielmatte. Sie liegt beim Bauen unter deinem Modell.</p>
    <div class="matgrid">${tiles.map((t) => { const open = !t.id || got.has(t.id), sel = (P.mat || null) === t.id;
      return `<button class="mt ${open ? '' : 'lock'} ${sel ? 'sel' : ''}" data-mat="${t.id || ''}" data-nav>
        <span class="mi">${t.id ? `<img alt="" loading="lazy" src="${matUrl(t.id, true)}">` : '<i class="mdef"></i>'}${open ? '' : '<em class="ml">🔒</em>'}${sel ? '<em class="mok">✓</em>' : ''}</span>
        <b>${t.ic} ${esc(t.n)}</b><small>${open ? (sel ? 'Ausgewählt' : 'Antippen zum Wählen') : `Master-Set „${esc(t.m)}“ bauen`}</small></button>`; }).join('')}</div></div>`, 'sheetL');
  $('[data-back]', l).onclick = () => { closeLayer(l); back && back(); };
  l.querySelectorAll('[data-mat]').forEach((bt) => bt.onclick = () => {
    const id = bt.dataset.mat || null;
    if (id && !got.has(id)) { SFX.wrong(); toast(bt.querySelector('small').textContent, '🔒'); return; }
    P.mat = id; G.save(); applyMat(id); SFX.tick();
    l.querySelectorAll('.mt').forEach((x) => { const on = (x.dataset.mat || null) === id; x.classList.toggle('sel', on); const mi = x.querySelector('.mi'); const ok = mi.querySelector('.mok'); if (on && !ok) mi.insertAdjacentHTML('beforeend', '<em class="mok">✓</em>'); if (!on && ok) ok.remove(); if (!x.classList.contains('lock')) x.querySelector('small').textContent = on ? 'Ausgewählt' : 'Antippen zum Wählen'; });
  });
}
function levelUp(lv) {
  SFX.level();
  const opened = SERIES.filter((s) => G.SERIES_LVL[s.id] === lv);
  const l = layer(`<div class="panel lvup"><div class="ph">Level ${lv}!</div><div class="lvbig">${lv}</div><p>+${50 + lv * 10} Münzen</p>
    ${opened.length ? `<p class="new">Neue Serie im Shop: ${opened.map((s) => s.ic + ' <b>' + s.n + '</b>').join(', ')}</p>` : ''}
    <button class="btn y" data-back data-nav data-default>Super!</button></div>`, 'modal');
  $('[data-back]', l).onclick = () => { closeLayer(l); refreshTop(); setTimeout(checkMasterGift, 300); };
  confetti();
}
function confetti() {
  const c = h('<canvas class="confetti"></canvas>'); document.body.appendChild(c);
  const W = c.width = innerWidth, H = c.height = innerHeight, g = c.getContext('2d');
  const cols = ['#d0281e', '#f8c81c', '#1e5bbd', '#2b8a3e', '#f4f4f1', '#f47b20', '#d9488b'];
  const ps = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 16 - 4, w: 6 + Math.random() * 8, h: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0] }));
  let f = 0;
  (function loop() {
    g.clearRect(0, 0, W, H); f++;
    for (const p of ps) { p.vy += 0.42; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(0, -p.h / 2, p.h * 0.28, 0, 7); g.fill(); g.restore(); }
    if (f < 200) requestAnimationFrame(loop); else c.remove();
  })();
}

/* ================= SERIEN ================= */
function seriesList() {
  const l = layer(`<div class="sheet"><div class="sh"><button class="ibtn" data-back aria-label="Zurück">←</button><h2>Serien</h2><span></span></div>
    <div class="slist">${SERIES.map((s) => {
      const pr = G.seriesProgress(s.id), open = s.special || G.seriesOpen(s.id);
      return `<button class="scard ${open ? '' : 'locked'}" data-sid="${s.id}" style="--sc:${s.c}" data-nav>
        <span class="sic">${s.ic}</span><span class="sn"><b>${s.n}</b><small>${open ? (s.special ? 'Nur aus Events' : pr.n + ' von ' + pr.of + ' gebaut') : '🔒 ab Level ' + G.SERIES_LVL[s.id]}</small><span class="pb"><i style="width:${pr.n / pr.of * 100}%"></i></span></span>
        ${pr.n === pr.of && !P.seriesGot[s.id] && !s.special ? '<i class="dot"></i>' : ''}${P.seriesGot[s.id] ? '<span class="crown">👑</span>' : ''}</button>`;
    }).join('')}</div></div>`, 'sheetL');
  $('[data-back]', l).onclick = () => closeLayer(l);
  l.querySelectorAll('.scard').forEach((b) => b.onclick = () => { SFX.tap(); seriesDetail(b.dataset.sid); });
}
function setState(id) {
  if (P.done[id]) return 'done';
  if (P.build && P.build.id === id) return 'building';
  if (P.owned[id]) return 'owned';
  if (G.nextCareer() === id) return 'next';
  return 'locked';
}
function seriesDetail(sid) {
  const s = SERIES.find((x) => x.id === sid), pr = G.seriesProgress(sid), open = s.special || G.seriesOpen(sid);
  const l = layer(`<div class="sheet"><div class="sh" style="--sc:${s.c}"><button class="ibtn" data-back aria-label="Zurück">←</button><h2>${s.ic} ${s.n}</h2><span class="pr">${pr.n}/${pr.of}</span></div>
    ${pr.n === pr.of && !s.special ? `<div class="sreward">${P.seriesGot[sid] ? '👑 Serie komplett – Belohnung abgeholt' : '<button class="btn y" id="sgot" data-nav>Serie komplett! 500 Münzen + 400 EP abholen</button>'}</div>` : (!s.special ? `<div class="sreward dim">Alle ${pr.of} Sets bauen: 500 Münzen, 400 EP und eine Krone 👑</div>` : '<div class="sreward dim">Sonder-Editionen gibt es im Bau-Pass, beim Puzzle und im 7-Tage-Kalender.</div>')}
    <div class="grid">${s.sets.map((st) => {
      const ss = setState(st.id), known = ss !== 'locked' || open;
      const lab = { done: '✓ Gebaut', building: '▶ Weiterbauen', owned: '📦 Im Karton', next: '★ Als Nächstes', locked: s.special ? '🏆 Event' : (open ? G.price(st.id) + ' 🪙' : '🔒') }[ss];
      return `<button class="gcard ${ss}" data-id="${st.id}" data-nav><div class="gimg" data-thumb="${st.id}" data-dark="${ss === 'done' || ss === 'owned' || ss === 'building' || ss === 'next' || open ? '0' : '1'}"></div>
        <span class="rar r-${G.rarity(st.id)}">${G.rarity(st.id)}</span><b>${st.n}</b><small>${G.parts(st.id)} Teile</small><em>${lab}</em></button>`;
    }).join('')}${s.master ? masterTile(s, pr) : ''}</div></div>`, 'sheetL');
  fillThumbs(l);
  $('[data-back]', l).onclick = () => closeLayer(l);
  const mg = $('#mgift', l); if (mg) mg.onclick = (e) => { e.stopPropagation(); ui.querySelectorAll('.layer').forEach((x) => x.remove()); masterGift(sid); };
  const sg = $('#sgot', l); if (sg) sg.onclick = () => { if (G.claimSeries(sid)) { SFX.coin(); confetti(); toast('Serie komplett! +500', '👑'); closeLayer(l); seriesDetail(sid); refreshTop(); } };
  l.querySelectorAll('.gcard:not(#mgift)').forEach((b) => b.onclick = () => { SFX.tap(); setInfo(b.dataset.id); });
}
/** Kachel für das Master-Set: gesperrt mit Fortschritt und verschwommener Silhouette, sonst wie ein normales Set */
function masterTile(s, pr) {
  const id = s.master, st = SET[id];
  if (G.masterUnlocked(s.id)) { const ss = setState(id); return `<button class="gcard master ${ss}" data-id="${id}" data-nav><div class="gimg" data-thumb="${id}"></div><span class="rar r-UR">MASTER</span><b>${st.n}</b><small>${G.parts(id)} Teile</small><em>${{ done: '✓ Gebaut', building: '▶ Weiterbauen', owned: '🎁 Geschenk – bauen!' }[ss] || '🎁 Geschenk'}</em></button>`; }
  const ready = pr.n >= pr.of;
  return `<button class="gcard master mlocked" ${ready ? 'id="mgift"' : `data-id="${id}"`} data-nav><div class="gimg blur" data-thumb="${id}" data-dark="1"></div><span class="rar r-UR">MASTER</span><b>Master-Set ???</b><small>${G.parts(id)} Teile</small><em>${ready ? '🎁 Geschenk öffnen!' : `🔒 ${pr.n}/${pr.of} gebaut`}</em></button>`;
}
/** Set-Infokarte mit passenden Aktionen */
function setInfo(id) {
  const st = SET[id], ss = setState(id), sr = SERIES.find((s) => s.id === st.s), open = sr.special || G.seriesOpen(st.s);
  const pr = G.price(id);
  let act = '';
  if (ss === 'done') act = `<button class="btn" id="view" data-nav>Ansehen</button><button class="btn y" id="go" data-nav data-default>Nochmal bauen</button>`;
  else if (ss === 'owned' || ss === 'next' || ss === 'building') act = `<button class="btn y" id="go" data-nav data-default>${ss === 'building' ? 'Weiterbauen' : 'Jetzt bauen'}</button>`;
  else if (st.master) act = `<p class="hint">🎁 Bau alle ${sr.sets.length} Sets der Serie „${sr.n}“ – dann bekommst du dieses Master-Set geschenkt (${G.seriesProgress(sr.id).n}/${sr.sets.length} gebaut).</p>`;
  else if (sr.special) act = `<p class="hint">Gibt es als Belohnung in Events.</p>`;
  else if (open) act = `<button class="btn y" id="buy" data-nav data-default ${P.coins < pr ? 'disabled' : ''}>Kaufen · ${fmt(pr)} 🪙</button>`;
  else act = `<p class="hint">🔒 Serie öffnet ab Level ${G.SERIES_LVL[st.s]} – oder warte, bis das Set in deiner Karriere dran ist.</p>`;
  const hide = st.master && ss === 'locked';
  const l = layer(`<div class="panel sinfo">${boxCard(id, { cls: 'big' + ((ss === 'locked' && !open) || hide ? ' shadowed' : '') + (hide ? ' mblur' : '') })}
    <p class="so">${st.o}</p><div class="fact sm"><b>Wusstest du?</b><p>${st.f}</p></div>
    <div class="row">${act}</div><button class="x" data-back aria-label="Schließen">✕</button></div>`, 'modal');
  l.querySelectorAll('[data-thumb]').forEach((d) => { d.dataset.dark = (ss === 'locked' && !open) || hide ? '1' : '0'; });
  fillThumbs(l);
  $('[data-back]', l).onclick = () => closeLayer(l);
  const go = $('#go', l); if (go) go.onclick = () => { ui.querySelectorAll('.layer').forEach((x) => x.remove()); openBox(id); };
  const vw = $('#view', l); if (vw) vw.onclick = () => { closeLayer(l); viewer(id); };
  const buy = $('#buy', l); if (buy) buy.onclick = () => {
    if (P.coins < pr) return toast('Nicht genug Münzen', '🪙');
    G.addCoins(-pr); P.owned[id] = 1; G.save(); SFX.coin(); haptic(20); toast(`${st.n} gekauft!`, '📦'); closeLayer(l); refreshTop();
    ui.querySelectorAll('.sheetL').forEach((x) => x.remove()); seriesDetail(st.s);
  };
}

/* ================= SHOP ================= */
function shop() {
  const pool = SETS.filter((s) => !s.edition && !s.master && G.seriesOpen(s.s) && !P.done[s.id] && !P.owned[s.id] && G.nextCareer() !== s.id);
  // Tagesangebote: 3 Sets mit Rabatt
  const d = G.today(); let hs = 0; for (const c of d) hs = (hs * 31 + c.charCodeAt(0)) >>> 0;
  const deals = pool.length ? [0, 1, 2].map((i) => pool[(hs + i * 7919) % pool.length]).filter((v, i, a) => a.indexOf(v) === i) : [];
  P.deals = P.deals && P.deals.d === d ? P.deals : { d, got: [] };
  const l = layer(`<div class="sheet"><div class="sh"><button class="ibtn" data-back aria-label="Zurück">←</button><h2>🛍️ Shop</h2><span class="coins sm"><i class="cn"></i><b>${fmt(P.coins)}</b></span></div>
    <h3 class="sub">Angebote des Tages <small>−40 %</small></h3>
    <div class="grid deals">${deals.map((st) => { const pr = Math.round(G.price(st.id) * 0.6 / 5) * 5, got = P.deals.got.includes(st.id); return `<button class="gcard deal ${got ? 'done' : ''}" data-deal="${st.id}" data-pr="${pr}" data-nav><div class="gimg" data-thumb="${st.id}"></div><span class="rar r-${G.rarity(st.id)}">${G.rarity(st.id)}</span><b>${st.n}</b><small>${G.parts(st.id)} Teile</small><em>${got ? '✓ Gekauft' : `<s>${G.price(st.id)}</s> ${pr} 🪙`}</em></button>`; }).join('') || '<p class="hint">Alles gekauft – morgen gibt es neue Angebote.</p>'}</div>
    <h3 class="sub">Überraschungs-Karton</h3>
    <button class="mystery" id="myst" data-nav><span class="mq">?</span><span><b>Überraschungs-Karton</b><small>Ein zufälliges Set aus deinen offenen Serien – oft ein großes!</small></span><em>150 🪙</em></button>
    <h3 class="sub">Alle Sets</h3>
    <div class="grid">${pool.map((st) => `<button class="gcard" data-id="${st.id}" data-nav><div class="gimg" data-thumb="${st.id}"></div><span class="rar r-${G.rarity(st.id)}">${G.rarity(st.id)}</span><b>${st.n}</b><small>${G.parts(st.id)} Teile</small><em>${fmt(G.price(st.id))} 🪙</em></button>`).join('')}</div>
    <p class="hint">Weitere Serien öffnen sich mit deinem Level. Keine Werbung, kein Echtgeld – Münzen verdienst du nur durchs Bauen.</p></div>`, 'sheetL');
  fillThumbs(l);
  $('[data-back]', l).onclick = () => closeLayer(l);
  l.querySelectorAll('[data-deal]').forEach((b) => b.onclick = () => {
    const id = b.dataset.deal, pr = +b.dataset.pr; if (P.deals.got.includes(id)) return;
    if (P.coins < pr) return toast('Nicht genug Münzen', '🪙');
    G.addCoins(-pr); P.owned[id] = 1; P.deals.got.push(id); G.save(); SFX.coin(); toast(`${SET[id].n} gekauft!`, '📦'); closeLayer(l); shop(); refreshTop();
  });
  l.querySelectorAll('.gcard[data-id]').forEach((b) => b.onclick = () => setInfo(b.dataset.id));
  $('#myst', l).onclick = () => {
    if (P.coins < 150) return toast('Nicht genug Münzen', '🪙');
    if (!pool.length) return toast('Du hast schon alles!', '🏆');
    const w = pool.map((s) => Math.sqrt(G.parts(s.id))), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot, i = 0;
    for (; i < pool.length - 1; i++) { r -= w[i]; if (r <= 0) break; }
    const id = pool[i].id; G.addCoins(-150); P.owned[id] = 1; G.save(); refreshTop();
    reveal(id, () => { closeLayer(l); shop(); });
  };
}
function reveal(id, after) {
  SFX.box();
  const l = layer(`<div class="revealL"><div class="rays"></div>${boxCard(id, { cls: 'big pop' })}<h2>${SET[id].n}</h2><p><span class="rar r-${G.rarity(id)}">${G.rarity(id)}</span> ${RAR[G.rarity(id)]} · ${G.parts(id)} Teile</p>
    <div class="row"><button class="btn" data-back data-nav>Später</button><button class="btn y" id="go" data-nav data-default>Gleich bauen</button></div></div>`, 'modal reveal');
  fillThumbs(l); setTimeout(() => { SFX.done(); confetti(); }, 300);
  $('[data-back]', l).onclick = () => { closeLayer(l); after && after(); };
  $('#go', l).onclick = () => { ui.querySelectorAll('.layer').forEach((x) => x.remove()); openBox(id); };
}

/* ================= VITRINE ================= */
function vitrine() {
  const ids = SETS.filter((s) => P.done[s.id]).map((s) => s.id);
  const l = layer(`<div class="sheet"><div class="sh"><button class="ibtn" data-back aria-label="Zurück">←</button><h2>🏛️ Vitrine</h2><span class="pr">${ids.length}/${SETS.length}</span></div>
    ${ids.length ? `<div class="shelf">${ids.map((id) => `<button class="vit" data-id="${id}" data-nav><div class="gimg" data-thumb="${id}"></div><b>${SET[id].n}</b>${P.display === id ? '<span class="tag ok">Auf dem Tisch</span>' : ''}</button>`).join('')}</div>` : '<p class="empty">Hier stehen deine fertigen Modelle.<br>Bau dein erstes Set!</p>'}
    <div class="stats"><span><b>${fmt(P.stats.parts)}</b>Teile eingesetzt</span><span><b>${Object.keys(P.done).length}</b>Sets gebaut</span><span><b>${Math.round(P.stats.time / 60)}</b>Minuten gebaut</span></div></div>`, 'sheetL');
  fillThumbs(l);
  $('[data-back]', l).onclick = () => closeLayer(l);
  l.querySelectorAll('.vit').forEach((b) => b.onclick = () => { SFX.tap(); viewer(b.dataset.id); });
}
function viewer(id) {
  ui.querySelectorAll('.layer').forEach((x) => x.remove());
  ui.innerHTML = '';
  showModel(id, { spin: 0.3, snap: false });
  const st = SET[id];
  const el = h(`<div class="screen viewer"><header class="vh"><button class="ibtn" id="vb" aria-label="Zurück" data-nav>←</button><div><b>${st.n}</b><small>${st.o} · ${G.parts(id)} Teile · ${P.done[id]}× gebaut</small></div><span></span></header>
    <div class="vf"><div class="fact sm"><b>Wusstest du?</b><p>${st.f}</p></div>
    <div class="row"><button class="btn" id="spin" data-nav>⟳ Drehen</button><button class="btn" id="desk" data-nav ${P.display === id ? 'disabled' : ''}>Auf den Tisch</button><button class="btn y" id="again" data-nav data-default>Nochmal bauen</button></div></div></div>`);
  ui.appendChild(el);
  $('#vb', el).onclick = () => { home(); vitrine(); };
  $('#spin', el).onclick = () => { S.orbit.auto = S.orbit.auto ? 0 : 0.3; };
  $('#desk', el).onclick = (e) => { P.display = id; G.save(); e.target.disabled = true; toast('Steht jetzt auf deinem Tisch', '🏠'); };
  $('#again', el).onclick = () => openBox(id);
}

/* ================= EVENTS ================= */
function wheel() {
  const W = G.WHEEL, n = W.length, ready = G.spinReady();
  const segs = W.map((w, i) => { const a0 = i / n * 360, a1 = (i + 1) / n * 360; return `${w.c} ${a0}deg ${a1}deg`; }).join(',');
  const l = layer(`<div class="panel wheelP"><div class="ph">Glücksrad</div>
    <div class="wheel"><div class="wd" id="wd" style="background:conic-gradient(${segs})">${W.map((w, i) => { const a = (i + 0.5) / n * 360 - 90, left = a > 90 && a < 270; return `<span style="transform:rotate(${left ? a + 180 : a}deg) translateX(${left ? '-100%' : '0'}) translateX(${left ? -44 : 44}px);${left ? 'transform-origin:0 50%;flex-direction:row-reverse' : ''}">${w.t === 'coins' ? w.txt + '<i class="cn"></i>' : w.txt}</span>`; }).join('')}</div><div class="wptr"></div><div class="wcap">🧱</div></div>
    <button class="btn y huge" id="spinB" data-nav data-default ${ready ? '' : 'disabled'}>${ready ? 'Drehen!' : 'Wieder in ' + Math.ceil((G.SPIN_COOLDOWN - (Date.now() - P.spinAt)) / 6e4) + ' min'}</button>
    <p class="hint">Alle 4 Stunden ein Gratis-Dreh.</p><button class="x" data-back aria-label="Schließen">✕</button></div>`, 'modal');
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); };
  $('#spinB', l).onclick = (e) => {
    const r = G.spin(); if (!r) return; e.target.disabled = true; l.dataset.back = 'no';
    const wd = $('#wd', l), target = 360 * 6 + (360 - (r.i + 0.5) / n * 360) + (Math.random() - 0.5) * (300 / n);
    wd.style.transition = 'transform 4.2s cubic-bezier(.12,.6,.1,1)'; wd.style.transform = `rotate(${target}deg)`;
    let k = 0; const ti = setInterval(() => { SFX.tick(); if (++k > 26) clearInterval(ti); }, 140);
    setTimeout(() => {
      delete l.dataset.back; SFX.coin(); confetti(); refreshTop();
      if (r.setId) { closeLayer(l); reveal(r.setId, home); }
      else { toast(r.w.t === 'coins' ? `+${r.w.n} Münzen` : r.w.t === 'puzzle' ? `+${r.w.n} Puzzleteil${r.w.n > 1 ? 'e' : ''}` : r.w.t === 'xp' ? `+${r.w.n} EP` : 'Gewonnen!', '🎉'); e.target.textContent = 'Wieder in 4 h'; }
    }, 4300);
  };
}
function loginScreen() {
  const st = G.loginState();
  const l = layer(`<div class="panel"><div class="ph">7-Tage-Kalender</div><p>Jeden Tag vorbeischauen – an Tag 7 gibt's eine Sonder-Edition!</p>
    <div class="days">${G.LOGIN.map((r, i) => `<div class="day ${i < st.day ? 'got' : ''} ${i === st.day && st.can ? 'now' : ''} ${i === 6 ? 'big' : ''}"><small>Tag ${i + 1}</small><span>${r.t === 'coins' ? '🪙' : r.t === 'puzzle' ? '🧩' : r.t === 'spin' ? '🎡' : '🏆'}</span><b>${r.txt}</b></div>`).join('')}</div>
    <button class="btn y" id="claim" data-nav data-default ${st.can ? '' : 'disabled'}>${st.can ? 'Abholen' : 'Morgen wieder!'}</button><button class="x" data-back aria-label="Schließen">✕</button></div>`, 'modal');
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); };
  $('#claim', l).onclick = () => { const r = G.claimLogin(); if (!r) return; SFX.coin(); confetti(); closeLayer(l); if (r.t === 'set') reveal(r.id, home); else { toast(r.t === 'coins' ? `+${r.n} Münzen` : r.txt, '📅'); home(); } };
}
function dailyScreen() {
  const d = G.dailyFree();
  const l = layer(`<div class="panel"><div class="ph">Gratis-Set des Tages</div>${boxCard(d.id, { cls: 'big' })}
    <button class="btn y" id="claim" data-nav data-default ${d.got ? 'disabled' : ''}>${d.got ? 'Morgen gibt es ein neues!' : 'Gratis abholen'}</button><button class="x" data-back aria-label="Schließen">✕</button></div>`, 'modal');
  fillThumbs(l);
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); };
  $('#claim', l).onclick = () => { const id = G.claimDaily(); if (!id) return; SFX.coin(); closeLayer(l); reveal(id, home); };
}
function puzzleScreen() {
  const id = G.puzzleReward(), n = P.puzzle.pieces;
  const l = layer(`<div class="panel"><div class="ph">Puzzle-Event</div><p>Sammle 9 Puzzleteile beim Bauen und am Glücksrad. Belohnung: <b>${SET[id].n}</b> + 200 Münzen</p>
    <div class="puz"><div class="pimg" data-thumb="${id}"></div>${Array.from({ length: 9 }, (_, i) => `<i class="${i < n ? 'have' : ''}" style="--i:${i}"></i>`).join('')}</div>
    <p class="big">${n} / 9</p><button class="btn y" id="claim" data-nav data-default ${n >= 9 ? '' : 'disabled'}>${n >= 9 ? 'Belohnung abholen' : 'Weiter sammeln'}</button><button class="x" data-back aria-label="Schließen">✕</button></div>`, 'modal');
  fillThumbs(l);
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); };
  $('#claim', l).onclick = () => { const r = G.claimPuzzle(); if (!r) return; closeLayer(l); reveal(r, home); };
}
function passScreen() {
  const lv = G.passLevel(), into = P.pass.stars % G.PASS_STEP;
  const l = layer(`<div class="sheet"><div class="sh"><button class="ibtn" data-back aria-label="Zurück">←</button><h2>⭐ Bau-Pass</h2><span class="pr">Stufe ${lv}</span></div>
    <p class="hint">Sterne gibt es für jedes fertige Set. Der Pass ist komplett kostenlos und startet jeden Monat neu.</p>
    <div class="pbar"><span>⭐ ${P.pass.stars}</span><span class="pb"><i style="width:${lv >= G.PASS.length ? 100 : into / G.PASS_STEP * 100}%"></i></span><span>${lv >= G.PASS.length ? 'MAX' : 'nächste Stufe: ' + (G.PASS_STEP - into) + ' ⭐'}</span></div>
    <div class="passl">${G.PASS.map((r) => { const got = P.pass.got.includes(r.l), can = r.l <= lv && !got; return `<div class="pr ${got ? 'got' : ''} ${can ? 'can' : ''} ${r.l > lv ? 'lock' : ''}"><span class="pl">${r.l}</span><span class="pi">${r.t === 'set' ? '🏆' : r.t === 'puzzle' ? '🧩' : r.t === 'spin' ? '🎡' : '🪙'}</span><b>${r.txt}${r.t === 'set' ? ': ' + SET[r.id].n : ''}</b>${can ? `<button class="btn y sm" data-l="${r.l}" data-nav>Holen</button>` : got ? '<em>✓</em>' : '<em>🔒</em>'}</div>`; }).join('')}</div></div>`, 'sheetL');
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); };
  l.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { const r = G.claimPass(+b.dataset.l); if (!r) return; SFX.coin(); refreshTop(); if (r.t === 'set') { closeLayer(l); reveal(r.id, home); } else { toast(r.txt, '⭐'); closeLayer(l); passScreen(); } });
}
function weekScreen() {
  const w = G.weekTask(), sr = SERIES.find((s) => s.id === w.series);
  const l = layer(`<div class="panel"><div class="ph">${sr.ic} ${w.name}-Woche</div><p>Baue diese Woche <b>${w.need} Sets</b> aus der Serie „${w.name}“. Noch ${w.days} ${w.days === 1 ? 'Tag' : 'Tage'}.</p>
    <div class="wk">${Array.from({ length: w.need }, (_, i) => `<span class="${i < w.n ? 'ok' : ''}">${i < w.n ? '✓' : i + 1}</span>`).join('')}</div>
    <p>Belohnung: <b>400 Münzen + 3 Puzzleteile</b></p>
    <div class="row"><button class="btn" id="toS" data-nav>Zur Serie</button><button class="btn y" id="claim" data-nav data-default ${!w.got && w.n >= w.need ? '' : 'disabled'}>${w.got ? 'Abgeholt ✓' : 'Abholen'}</button></div><button class="x" data-back aria-label="Schließen">✕</button></div>`, 'modal');
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); };
  $('#toS', l).onclick = () => { closeLayer(l); seriesDetail(w.series); };
  $('#claim', l).onclick = () => { if (G.claimWeek()) { SFX.coin(); confetti(); toast('+400 Münzen, +3 Puzzleteile', '🏰'); closeLayer(l); home(); } };
}
function boxesScreen() {
  const ids = Object.keys(P.owned).filter((id) => SET[id]);
  const l = layer(`<div class="sheet"><div class="sh"><button class="ibtn" data-back aria-label="Zurück">←</button><h2>📦 Meine Kartons</h2><span class="pr">${ids.length}</span></div>
    ${ids.length ? `<div class="grid">${ids.map((id) => `<button class="gcard owned" data-id="${id}" data-nav><div class="gimg" data-thumb="${id}"></div><span class="rar r-${G.rarity(id)}">${G.rarity(id)}</span><b>${SET[id].n}</b><small>${G.parts(id)} Teile</small><em>${P.build && P.build.id === id ? '▶ Weiterbauen' : 'Bauen'}</em></button>`).join('')}</div>` : '<p class="empty">Noch keine Kartons. Hol dir Sets im Shop, beim Glücksrad oder als Gratis-Set.</p>'}</div>`, 'sheetL');
  fillThumbs(l);
  $('[data-back]', l).onclick = () => closeLayer(l);
  l.querySelectorAll('.gcard').forEach((b) => b.onclick = () => { ui.querySelectorAll('.layer').forEach((x) => x.remove()); openBox(b.dataset.id); });
}
function achScreen() {
  const l = layer(`<div class="sheet"><div class="sh"><button class="ibtn" data-back aria-label="Zurück">←</button><h2>🏅 Erfolge</h2><span></span></div>
    <div class="achs">${G.ACH.map((a) => { const got = P.ach[a.id], ok = a.ok(); return `<div class="ach ${got ? 'got' : ok ? 'can' : ''}"><span>${got ? '🏅' : ok ? '🎁' : '🔒'}</span><div><b>${a.n}</b><small>${a.d}</small></div>${ok && !got ? `<button class="btn y sm" data-a="${a.id}" data-nav>+${a.r}</button>` : `<em>${got ? '✓' : a.r + ' 🪙'}</em>`}</div>`; }).join('')}</div></div>`, 'sheetL');
  $('[data-back]', l).onclick = () => { closeLayer(l); home(); };
  l.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => { const a = G.claimAch(b.dataset.a); if (a) { SFX.coin(); toast(`${a.n}: +${a.r}`, '🏅'); closeLayer(l); achScreen(); refreshTop(); } });
}
function profile() {
  const done = Object.keys(P.done).length;
  const l = layer(`<div class="panel"><div class="ph">Profil</div>
    <div class="avs">${AVATARS.map((a, i) => `<button class="avp ${i === P.av ? 'sel' : ''}" data-av="${i}" data-nav>${a}</button>`).join('')}</div>
    <label class="nm">Name <input id="nm" maxlength="14" value="${esc(P.name)}" autocomplete="off"></label>
    <div class="stats"><span><b>${P.lvl}</b>Level</span><span><b>${done}</b>Sets</span><span><b>${fmt(P.stats.parts)}</b>Teile</span></div>
    <button class="btn y" data-back data-nav data-default>Fertig</button></div>`, 'modal');
  l.querySelectorAll('.avp').forEach((b) => b.onclick = () => { P.av = +b.dataset.av; l.querySelectorAll('.avp').forEach((x) => x.classList.toggle('sel', x === b)); });
  $('[data-back]', l).onclick = () => { P.name = ($('#nm', l).value.trim() || 'Baumeister').slice(0, 14); G.save(); closeLayer(l); refreshTop(); };
}
function settings() {
  const l = layer(`<div class="panel"><div class="ph">Einstellungen</div><div class="col">
    <button class="btn" id="snd" data-nav>${AUDIO.sfx ? '🔊 Klänge an' : '🔇 Klänge aus'}</button>
    <button class="btn" id="mus" data-nav>${AUDIO.music ? '🎵 Musik an' : '🎵 Musik aus'}</button>
    <button class="btn" id="full" data-nav>⛶ Vollbild</button>
    <button class="btn" id="mats" data-nav>🧶 Spielmatten</button>
    <button class="btn red" id="reset" data-nav>Spielstand löschen</button></div>
    <p class="hint">Steuerung: Teil auf seinen leuchtenden Platz ziehen · Antippen zeigt den Platz · Wischen öffnet Karton und Tüten · Controller: A einsetzen, Y alle gleichen Teile, LB/RB Teil wählen, rechter Stick dreht, LT/RT zoomt.</p>
    <button class="btn y" data-back data-nav data-default>Fertig</button></div>`, 'modal');
  $('[data-back]', l).onclick = () => closeLayer(l);
  $('#snd', l).onclick = (e) => { AUDIO.sfx = P.set.sfx = !AUDIO.sfx; G.save(); e.target.textContent = AUDIO.sfx ? '🔊 Klänge an' : '🔇 Klänge aus'; };
  $('#mus', l).onclick = (e) => { P.set.music = !AUDIO.music; setMusic(P.set.music); G.save(); e.target.textContent = AUDIO.music ? '🎵 Musik an' : '🎵 Musik aus'; };
  $('#mats', l).onclick = () => { closeLayer(l); matsScreen(); };
  $('#full', l).onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) { /* */ } };
  $('#reset', l).onclick = (e) => {
    if (e.target.dataset.sure) { localStorage.removeItem('klickwerk-v1'); location.reload(); }
    else { e.target.dataset.sure = 1; e.target.textContent = 'Wirklich alles löschen? Nochmal tippen'; }
  };
}
function freeBuild() {
  ui.innerHTML = ''; clearView(); T.screen = 'free';
  free = new FreeBuild(ui, { exit: () => { free.destroy(); free = null; home(); }, toast, save: () => G.save(), P });
}

/* ---------- Controller ---------- */
initPad({
  back, top: () => topLayer() || $('.screen', ui),
  build: () => (builder && !topLayer() ? builder : null), free: () => (free && !topLayer() ? free : null),
  pause: () => { if (builder && !topLayer()) pauseMenu(); },
  orbit: (dx, dy, z) => nudgeOrbit(dx, dy, z),
  rip: () => (activeRip && !ui.querySelector('.layer.modal') ? activeRip : null),
});
addEventListener('keydown', (e) => {
  if (activeRip && !ui.querySelector('.layer.modal')) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) activeRip.holdOn(); return; }
    if (e.key === 'Escape' && activeRip.phase === 'pour') { activeRip.skip(); return; }
  }
  if (e.key === 'Escape') { if (!back() && builder) pauseMenu(); }
  if (builder && !topLayer()) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); builder.placeSel(); }
    if (e.key === 'ArrowRight' || e.key === 'Tab') { e.preventDefault(); builder.cycle(1); }
    if (e.key === 'ArrowLeft') builder.cycle(-1);
    if (e.key === 'a') builder.placeSelAll();
    if (e.key === 'h') builder.hint();
  }
});
addEventListener('keyup', (e) => { if (activeRip && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); activeRip.holdOff(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); });

/* ---------- Start ---------- */
if (new URLSearchParams(location.search).has('view')) {
  const id = new URLSearchParams(location.search).get('view');
  ui.innerHTML = ''; showModel(id, { snap: true, spin: 0 }); window.__ready = true;
} else {
  home(); window.__ready = true;
}
window.__K = { G, P, SETS, model, home, openBox, startBuild, matGift, matsScreen, applyMat, get builder() { return builder; }, get rip() { return activeRip; }, get bowls() { return bowls; }, showModel, S };
