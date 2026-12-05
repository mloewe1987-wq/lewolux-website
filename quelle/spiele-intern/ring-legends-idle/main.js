// Ring Legends Idle – Hauptspiel: Zustand, Spielschleife, Hauptbildschirm
import * as C from './core.js';
import { RingScene, Director, lookFor, lookFromGear, preloadVenues } from './ring.js';
import { gearIcon, gearGhost, ICON, kofferSvg, portrait, petSvg, wrImg } from './art.js';
import * as A from './audio.js';
import { net } from './net.js';
import * as UI from './screens.js';

const KEY = 'rli.v1';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = C.fmt;
const rand = Math.random;
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
export const REGEN = 2.5, CHARGE_MAX = 10, OFFLINE_H = 8;

/* ---------------- Zustand ---------------- */
export let P = load();
function load() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const d = C.newPlayer();
  if (!p || typeof p !== 'object') return d;
  for (const k in d) if (p[k] === undefined) p[k] = d[k];
  for (const k of ['stats', 'look', 'daily', 'events', 'keys', 'cards', 'setsDone', 'skills', 'mgrs', 'petBox', 'train', 'gear']) if (!p[k] || typeof p[k] !== 'object') p[k] = d[k];
  if (!Array.isArray(p.pets)) p.pets = [];
  // Maskottchen v1 -> v2 umstellen
  for (const pt of p.pets) if (pt && C.PET_MIGRATE[pt.id]) pt.id = C.PET_MIGRATE[pt.id];
  for (const k of Object.keys(p.petBox)) if (C.PET_MIGRATE[k]) { const nk = C.PET_MIGRATE[k], o = p.petBox[k], t = p.petBox[nk]; p.petBox[nk] = t ? { n: t.n + o.n, star: Math.max(t.star, o.star) } : o; delete p.petBox[k]; }
  p.pets = p.pets.filter((x) => x && C.PETS[x.id]);
  // Manager: Level je Stufe max. 10, Aufstiegsstufe merken
  for (const k of Object.keys(p.mgrs)) { const o = p.mgrs[k]; if (!C.MANAGERS[k]) { delete p.mgrs[k]; continue; } if (o.asc == null) o.asc = C.MANAGERS[k].r; o.lv = Math.max(1, Math.min(C.mgrMaxLv(k, o.asc), o.lv || 1)); o.d = o.d || 0; }
  if (p.mgr && !p.mgrs[p.mgr.id]) p.mgr = null;
  if (!Array.isArray(p.jobs)) p.jobs = p.trainJob ? [p.trainJob] : [];
  p.trainJob = null;
  if (!p.wrs || typeof p.wrs !== 'object') p.wrs = { rookie: 1 };
  p.wrs.rookie = 1; if (!C.WRESTLERS[p.wr] || !p.wrs[p.wr]) p.wr = 'rookie';
  if (!Array.isArray(p.moves)) p.moves = [];
  for (const k of ['money', 'gems', 'fame', 'hearts', 'cans', 'protein']) if (!Number.isFinite(p[k]) || p[k] < 0) p[k] = d[k];
  return p;
}
export function save() { P.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
export function setP(np) { P = np; save(); }

/* ---------------- Hilfen ---------------- */
export function toast(html, icon = '') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  for (const o of box.children) if (o.dataset.h === html) { o.remove(); }
  const t = document.createElement('div'); t.className = 'toast'; t.dataset.h = html; t.innerHTML = (icon || '') + `<span>${html}</span>`;
  box.appendChild(t); setTimeout(() => t.remove(), 2800);
  while (box.children.length > 3) box.firstChild.remove();
}
export function fly(text, el, col) {
  const r = (el || $('.money')).getBoundingClientRect();
  const f = document.createElement('div'); f.className = 'fly'; f.textContent = text;
  if (col) f.style.color = col;
  f.style.left = r.left + r.width / 2 - 30 + 'px'; f.style.top = r.top + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 1000);
}
export function addMoney(n) { if (!Number.isFinite(n) || n <= 0) return; P.money += n; }
export function spend(kind, n) { if ((P[kind] || 0) < n) return false; P[kind] -= n; return true; }
export function give(k, n, from) {
  const names = { gems: 'Edelsteine', money: 'Geld', hearts: 'Herzen', cans: 'Futterdosen', protein: 'Protein', keys: 'Schlüssel', chest: 'Skill-Truhe', fame: 'Ruhm' };
  if (k === 'keys') { C.EVENTS.forEach((e) => { P.keys[e.id] = (P.keys[e.id] || 0) + n; }); }
  else if (k === 'chest') { UI.openChestFree(C.CHESTS[1]); }
  else if (k === 'money' || k === 'jackpot') { const v = C.incomePerSec(P) * (k === 'jackpot' ? n * 10 : n); P.money += v; toast(`+${fmt(v)} Geld`, ICON.money); return; }
  else P[k] = (P[k] || 0) + n;
  if (k !== 'chest') toast(`+${fmt(n)} ${names[k] || k}`, ICON[k === 'keys' ? 'key' : k] || '');
}
export function qAdd(id, n = 1) {
  ensureDaily();
  const q = P.quests.list.find((x) => x.id === id);
  if (q && q.v < q.n) { q.v = Math.min(q.n, q.v + n); if (q.v >= q.n) { toast(`Quest erledigt: ${q.name}`, ICON.quest); dot(); } }
}
export function ensureDaily() {
  const d = today();
  if (!P.quests || P.quests.day !== d) {
    P.quests = { day: d, list: C.QUESTS.map((q) => ({ ...q, v: 0, done: false })), pts: 0, ms: [] };
  }
  if (P.daily.day !== d) {
    P.daily = { day: d, free: {}, wheel: 0, shopBuys: {} };
    C.EVENTS.forEach((e) => { P.keys[e.id] = Math.max(P.keys[e.id] || 0, C.KEYS_PER_DAY); });
  }
}
function dot() { const b = $('#qbtn'); if (b && !b.querySelector('.dot')) b.insertAdjacentHTML('beforeend', '<i class="dot"></i>'); }
export function playerFighter() {
  return { name: P.name, st: C.playerStats(P), look: { ...lookFromGear(P) }, moves: P.moves.slice(0, 3), pets: P.pets.slice(0, C.petSlots(P)) };
}
export function snapshot() {
  const f = playerFighter();
  return { name: P.name, st: f.st, look: f.look, moves: f.moves, pets: f.pets, wr: P.wr || 'rookie', power: C.power(f.st), fame: P.fame, promo: P.promo + (P.loop || 0) * 8 };
}

/* ---------------- Aufbau Hauptbildschirm ---------------- */
const NAV = [
  ['shop', 'Shop', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9h18l-1.5 11h-15z"/><path d="M8 9V6a4 4 0 018 0v3"/></svg>'],
  ['matches', 'Matches', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'],
  ['skills', 'Moves', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.5 6.5L21 9l-5 4.5L17.5 21 12 17l-5.5 4L8 13.5 3 9l6.5-.5z"/></svg>'],
  ['stable', 'Stable', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12h3M19 12h3M5 8v8M19 8v8M8 10v4h8v-4z"/></svg>'],
  ['pvp', 'Rangliste', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4h10v5a5 5 0 01-10 0zM12 14v4M8 21h8M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4"/></svg>'],
];
function build() {
  const app = $('#app');
  app.innerHTML = `
  <header class="top">
    <button class="ava" id="ava" aria-label="Profil"><div id="avaSvg"></div></button>
    <div class="who"><b id="pname"></b><span>${ICON.fame}<em id="pfame" style="font-style:normal"></em></span></div>
    <div class="money"><span class="v">${ICON.money}<span id="mval"></span></span><span class="s" id="mps"></span></div>
    <button class="menu" id="menu" aria-label="Menü"><i></i></button>
  </header>
  <div class="career">
    <div><small>Wrestler</small><b id="cName"></b></div>
    <div class="mid"><small id="cPromo"></small><b id="cRec"></b></div>
    <div id="cOppBox"><small id="cOppL">Gegner</small><b id="cOpp"></b></div>
  </div>
  <div class="stage" id="stage">
    <canvas id="ring"></canvas>
    <div class="hpbars"><div class="hp a"><i id="hpA"></i><span id="hpAn"></span></div><div class="vs">VS</div><div class="hp b"><i id="hpB"></i><span id="hpBn"></span></div></div>
    <div class="side l">
      <button class="chip" id="clover">${ICON.clover}<div><span id="clv">Glück</span><small id="clvT"></small></div></button>
      <button class="chip" id="cardsBtn">${ICON.card}<div>Karten</div></button>
    </div>
    <div class="side r">
      <button class="chip" id="speed">${ICON.bolt}<div><span>2× Tempo</span><small id="spT"></small></div></button>
      <button class="chip" id="bonus" hidden>${ICON.money}<div><span id="bonusV"></span><small>Geldkoffer</small></div></button>
    </div>
    <div class="pets" id="petsRow"></div>
    <button class="chip qbtn" id="qbtn">${ICON.quest}<div>Quests</div></button>
  </div>
  <div class="stats" id="stats"></div>
  <div class="gear" id="gear"></div>
  <div class="kofferRow">
    <button class="kup" id="kup"><div><small>KOFFER</small><b id="kupLv"></b><span class="kupU">▲ <span id="kupC"></span></span></div></button>
    <button class="kodds" id="kinfo" aria-label="Chancen ansehen"><b>%</b><small>Chancen</small></button>
    <button class="kbtn" id="koffer" aria-label="Koffer öffnen"><span id="kSvg"></span><span class="kbadge" id="kBadge"></span><span class="kregen"><i id="kRegen"></i></span></button>
    <button class="auto" id="auto"><div>AUTO<small id="autoS">AUS</small></div></button>
  </div>
  <nav>${NAV.map(([id, n, ic]) => `<button data-nav="${id}">${ic}${n}</button>`).join('')}</nav>`;
  // Ereignisse
  $('#koffer').onclick = () => { A.unlock(); manualRoll(); };
  $('#auto').onclick = () => { A.unlock(); A.sfx.click(); P.auto = !P.auto; if (P.tutorial < 2) { document.querySelectorAll('.tip').forEach((t) => t.remove()); document.querySelectorAll('.pulse').forEach((t) => t.classList.remove('pulse')); P.tutorial = 9; } if (P.auto) toast('Auto: legt bessere Teile an, verkauft schwächere. Ab ' + C.RARITIES[P.autoStop ?? 3].name + ' wird gestoppt.', ICON.bolt); refreshAll(); };
  $('#kup').onclick = () => UI.kofferSheet();
  $('#kinfo').onclick = () => { A.sfx.click(); UI.kofferSheet(); };
  { let lp = 0; const k = $('#koffer'); k.addEventListener('pointerdown', () => { clearTimeout(lp); lp = setTimeout(() => { lp = -1; UI.kofferSheet(); }, 550); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => k.addEventListener(ev, () => { if (lp !== -1) clearTimeout(lp); })); k.addEventListener('click', (e) => { if (lp === -1) { lp = 0; e.stopImmediatePropagation(); } }, true); }
  $$('nav button').forEach((b) => (b.onclick = () => { A.unlock(); A.sfx.click(); UI.open(b.dataset.nav); }));
  $('#menu').onclick = () => UI.open('menu');
  $('#ava').onclick = () => UI.open('wrestler');
  $('#qbtn').onclick = () => { $('#qbtn .dot')?.remove(); UI.open('quests'); };
  $('#cardsBtn').onclick = () => UI.open('cards');
  $('#clover').onclick = () => UI.boostSheet('clover');
  $('#speed').onclick = () => UI.boostSheet('speed');
  $('#bonus').onclick = () => claimBonus();
  $('#gear').onclick = (e) => {
    const s = e.target.closest('[data-slot]'); if (!s) return;
    if (s.dataset.slot === 'mgr') UI.open('managers'); else UI.itemInfo(s.dataset.slot);
  };
  $('#petsRow').onclick = () => UI.open('pets');
  document.addEventListener('pointerdown', () => A.unlock(), { once: true });
}

let lastStats = '';
export function refreshAll() {
  $('#pname').textContent = P.name;
  const wid = C.WRESTLERS[P.wr] ? P.wr : 'rookie';
  if ($('#avaSvg').dataset.wr !== wid) { $('#avaSvg').dataset.wr = wid; $('#avaSvg').innerHTML = wrImg(wid); }
  if (scene && scene.A && fightMode === 'career') scene.A.look = { ...lookFromGear(P) };
  const st = C.playerStats(P);
  const key = JSON.stringify(st);
  if (key !== lastStats) {
    lastStats = key;
    const items = [['HP', fmt(st.hp)], ['ATK', fmt(st.atk)], ['DEF', fmt(st.def)], ['REG', st.reg + '%'], ['KRT', st.crt + '%'], ['CMB', st.cmb + '%'], ['AUS', st.sta + '%'], ['AUSW', st.dge + '%']];
    $('#stats').innerHTML = items.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
  }
  $('#gear').innerHTML = C.SLOTS.map((s) => {
    const it = P.gear[s.id];
    return it ? `<button class="slot" data-slot="${s.id}" data-r="${it.r}" style="--rc:${C.RARITIES[it.r].color}"><small>${s.short}</small>${gearIcon(s.id, it.r)}<em>Lv ${it.lv}</em></button>`
      : `<button class="slot" data-slot="${s.id}"><small>${s.short}</small>${gearGhost(s.id)}</button>`;
  }).join('') + (() => {
    const m = P.mgr && C.MANAGERS[P.mgr.id];
    return `<button class="slot mgr" data-slot="mgr"><div class="pt">${m ? portrait(P.mgr.id) : ICON.heart}</div><div style="text-align:left;min-width:0"><b>${m ? esc(m.name) : 'Manager'}</b><span>${m ? 'Lv ' + P.mgr.lv : 'Herzen einsetzen'}</span></div></button>`;
  })();
  const slots = C.petSlots(P);
  $('#petsRow').innerHTML = [0, 1, 2].map((i) => (i < slots ? `<button>${P.pets[i] ? petSvg(P.pets[i].id) : '<span class="lock">＋</span>'}</button>` : `<button><span class="lock">🔒</span></button>`)).join('');
  $('#auto').classList.toggle('on', !!P.auto); $('#autoS').textContent = P.auto ? 'AN' : 'AUS';
  $('#kSvg').innerHTML = kofferSvg(P.koffer);
  $('#kupLv').textContent = 'LV ' + P.koffer;
  refreshCareer();
  tick(0, true);
}
export function refreshCareer() {
  $('#cName').textContent = P.name;
  const promo = C.PROMOS[P.promo] || C.PROMOS[0];
  $('#cPromo').textContent = promo.name + (P.loop ? ' · Tour ' + (P.loop + 1) : '');
  $('#cRec').textContent = P.wins + '–' + P.losses;
  const o = C.opponent(P.promo, P.idx, P.loop || 0);
  $('#cOppL').textContent = o.title ? '★ Champion ★' : 'Gegner ' + (P.idx + 1) + '/' + C.PER_PROMO;
  $('#cOpp').textContent = o.name;
  $('#cOppBox').classList.toggle('title', o.title);
  scene.setVenue(promo.bg, promo.name);
}

/* ---------------- Koffer ---------------- */
let pendingItem = null;
function rollItem() {
  if (P.charges < 1) return null;
  P.charges--; P.rolls++; P.stats.rolls = (P.stats.rolls || 0) + 1;
  const luck = (P.cloverUntil > Date.now() ? 3 : 0) + C.skillBonus(P.skills).luck;
  const it = C.rollItem(P.koffer, rand, luck, (P.prestige || 0) * C.PRESTIGE_ILV);
  qAdd('roll');
  return it;
}
function manualRoll() {
  if (pendingItem) { UI.foundSheet(pendingItem); return; }
  if (P.charges < 1) { $('#koffer').classList.remove('shake'); void $('#koffer').offsetWidth; $('#koffer').classList.add('shake'); toast('Koffer lädt nach… gleich wieder voll.', ICON.bolt); return; }
  const it = rollItem(); if (!it) return;
  $('#koffer').classList.remove('shake'); void $('#koffer').offsetWidth; $('#koffer').classList.add('shake');
  A.sfx.open(); setTimeout(() => A.sfx.roll(it.r), 120);
  pendingItem = it;
  setTimeout(() => UI.foundSheet(it), 200);
  save();
}
export function resolveItem(it, equip) {
  if (equip) {
    const old = P.gear[it.s];
    if (old) { const v = C.sellValue(old); addMoney(v); }
    P.gear[it.s] = it;
    const el = $(`[data-slot="${it.s}"]`);
    refreshAll();
    const el2 = $(`[data-slot="${it.s}"]`); if (el2) { el2.classList.add('pop'); }
    A.sfx.upgrade();
  } else {
    const v = C.sellValue(it); addMoney(v); P.stats.sold = (P.stats.sold || 0) + 1; A.sfx.sell(); fly('+' + fmt(v), $('#koffer'));
  }
  pendingItem = null;
  save();
}
export const getPending = () => pendingItem;
export function clearPending() { pendingItem = null; }
let autoT = 0;
// Fundstück fliegt sichtbar aus dem Koffer: Symbol in Seltenheitsfarbe + „Angelegt“ oder Verkaufspreis
function kofferPop(it, up) {
  const k = $('#koffer'); if (!k) return;
  const r = k.getBoundingClientRect(), R = C.RARITIES[it.r];
  const el = document.createElement('div'); el.className = 'kpop' + (up ? ' up' : '');
  el.style.setProperty('--rc', R.color);
  el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.top + r.height * 0.25) + 'px';
  el.innerHTML = `<div class="ki">${gearIcon(it.s, it.r)}</div><b>${up ? '▲ ' + esc(C.SLOTS.find((s) => s.id === it.s).name) : '+' + fmt(C.sellValue(it))}</b><small>${R.name}</small>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 1300);
}
function autoRoll(dt) {
  if (!P.auto || pendingItem || UI.isOpen()) return;
  autoT -= dt; if (autoT > 0 || P.charges < 1) return;
  autoT = 1.25 / speedMul();
  const it = rollItem(); if (!it) return;
  $('#koffer').classList.remove('shake'); void $('#koffer').offsetWidth; $('#koffer').classList.add('shake');
  A.sfx.open();
  const stop = P.autoStop ?? 3;
  if (it.r >= stop) { pendingItem = it; A.sfx.roll(it.r); UI.foundSheet(it); return; }
  const d = C.itemPowerDelta(P, it), up = d > 0;
  kofferPop(it, up);
  if (up) { resolveItem(it, true); }
  else { const v = C.sellValue(it); addMoney(v); P.stats.sold = (P.stats.sold || 0) + 1; if (it.r >= 2) A.sfx.roll(it.r); else A.sfx.sell(); }
}

/* ---------------- Kämpfe ---------------- */
let scene, director, fightMode = 'career', special = null, betweenT = 0.6;
export function setSpecial(sp) { special = sp; } // { A, B, res, onEnd, title }
function startNext() {
  if (special) {
    const sp = special; special = null; fightMode = 'special'; scene.deco = sp.deco || null;
    if (sp.label) { $('#cPromo').textContent = sp.label; $('#cRec').textContent = sp.sub || ''; $('#cOppL').textContent = 'Gegner'; $('#cOpp').textContent = sp.B.name; }
    $('#hpAn').textContent = sp.A.name; $('#hpBn').textContent = sp.B.name;
    director.play(sp.res, sp.A, sp.B, { title: sp.title, onEnd: (res) => { fightMode = 'career'; betweenT = 1.2; refreshCareer(); sp.onEnd && sp.onEnd(res); } });
    return;
  }
  fightMode = 'career'; scene.deco = null;
  const o = C.opponent(P.promo, P.idx, P.loop || 0);
  const me = playerFighter();
  const B = { name: o.name, st: o.st, look: lookFor(o.look, o.title ? { belt: '#ffcf3a', size: 1.12 } : {}) };
  const res = C.simulate(me, B, (Math.random() * 2 ** 31) | 0);
  $('#hpAn').textContent = me.name; $('#hpBn').textContent = B.name;
  director.play(res, me, B, { title: o.title, onEnd: (r) => careerResult(r, o) });
}
function careerResult(res, o) {
  if (res.win === 'a') {
    const m = C.winReward(P), f = C.fameReward(P, o.title);
    addMoney(m); P.fame += f; P.wins++; qAdd('win');
    if (o.title) give('gems', 25); else if (P.wins % 10 === 0) give('gems', 3);
    fly('+' + fmt(m), $('.money'));
    A.sfx.win();
    if (o.title) {
      P.titles++;
      const promo = C.PROMOS[P.promo];
      scene.party();
      setTimeout(() => UI.titleWon(promo, f), 600);
      P.promo++; P.idx = 0;
      if (P.promo >= C.PROMOS.length) { P.promo = 0; P.loop = (P.loop || 0) + 1; }
    } else P.idx++;
  } else { P.losses++; A.sfx.lose(); if (o.title && P.losses % 3 === 0) toast('Der Champion ist zu stark. Öffne mehr Koffer und upgrade deinen Koffer!', ICON.bolt); }
  refreshCareer(); save();
  betweenT = 1.0;
}

/* ---------------- Bonus-Geldkoffer ---------------- */
let bonusAt = Date.now() + 90 * 1000;
function bonusValue() { return C.incomePerSec(P) * 120; }
function claimBonus() {
  const v = bonusValue(); addMoney(v); A.sfx.coin(); fly('+' + fmt(v), $('#bonus')); $('#bonus').hidden = true; bonusAt = Date.now() + (5 + Math.random() * 5) * 60 * 1000; save();
}

/* ---------------- Schleife ---------------- */
const loopErrs = new Set();
let last = performance.now(), saveT = 0, uiT = 0, syncT = 20;
export function speedMul() { return P.speedUntil > Date.now() ? 2 : 1; }
function tick(dt, force) {
  const sp = speedMul();
  // Geld
  P.money += C.incomePerSec(P) * dt * sp;
  // Koffer-Ladungen
  if (P.charges < CHARGE_MAX) { P.chargeT = (P.chargeT || 0) + dt * sp; while (P.chargeT >= REGEN && P.charges < CHARGE_MAX) { P.chargeT -= REGEN; P.charges++; } } else P.chargeT = 0;
  // Protein
  const now = Date.now();
  if (now - (P.proteinT || now) > 60000) {
    const h = Math.min(C.PROTEIN_CAP_H, (now - P.proteinT) / 3600e3);
    P.proteinStore = Math.min(C.PROTEIN_PER_H * C.PROTEIN_CAP_H, (P.proteinStore || 0) + h * C.PROTEIN_PER_H);
    P.proteinT = now;
  }
  uiT -= dt;
  if (uiT <= 0 || force) {
    uiT = 0.15;
    $('#mval').textContent = fmt(P.money);
    $('#mps').textContent = '+' + fmt(C.incomePerSec(P) * sp) + '/s';
    $('#pfame').textContent = fmt(P.fame);
    const b = $('#kBadge'); b.textContent = P.charges; b.classList.toggle('zero', P.charges < 1);
    $('#kRegen').style.width = (P.charges >= CHARGE_MAX ? 100 : (P.chargeT / REGEN) * 100) + '%';
    const cost = C.kofferCost(P.koffer);
    const can = P.koffer < C.KOFFER_MAX && P.money >= cost;
    $('#kup').classList.toggle('can', can);
    $('#kupC').textContent = P.koffer >= C.KOFFER_MAX ? 'MAX' : fmt(cost);
    const sl = Math.max(0, P.speedUntil - now), cl = Math.max(0, P.cloverUntil - now);
    $('#speed').classList.toggle('on', sl > 0); $('#spT').textContent = sl > 0 ? mmss(sl) : (UI.boostReady('speed') ? 'gratis!' : mmss(UI.boostWait('speed')));
    $('#clover').classList.toggle('on', cl > 0); $('#clvT').textContent = cl > 0 ? mmss(cl) : (UI.boostReady('clover') ? 'gratis!' : mmss(UI.boostWait('clover')));
    if (now > bonusAt && $('#bonus').hidden) { $('#bonus').hidden = false; $('#bonusV').textContent = '+' + fmt(bonusValue()); }
    UI.liveUpdate && UI.liveUpdate();
  }
}
export const mmss = (ms) => { const s = Math.ceil(ms / 1000); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h ${m}m` : `${m}:${String(x).padStart(2, '0')}`; };
function loop(t) {
  const dt = Math.min(0.1, (t - last) / 1000); last = t;
  try {
    tick(dt);
    autoRoll(dt);
    director.speed = speedMul();
    director.update(dt);
    if (director.done !== false) { betweenT -= dt * speedMul(); if (betweenT <= 0) startNext(); }
    scene.frame(dt);
    saveT += dt; if (saveT > 5) { saveT = 0; save(); }
    syncT -= dt; if (syncT <= 0) { syncT = 60; UI.sync(); }
  } catch (e) { const m = String(e && e.stack || e); if (!loopErrs.has(m)) { loopErrs.add(m); console.error(e); } }
  requestAnimationFrame(loop);
}

/* ---------------- Offline-Fortschritt ---------------- */
function offline() {
  const now = Date.now(), away = Math.max(0, (now - (P.last || now)) / 1000);
  if (away < 60) return;
  const sec = Math.min(away, OFFLINE_H * 3600);
  const money = C.incomePerSec(P) * sec;
  P.money += money; P.charges = CHARGE_MAX;
  setTimeout(() => UI.welcomeBack(away, money), 400);
}

/* ---------------- Start ---------------- */
async function boot() {
  build();
  A.setMusic(P.music !== false); A.setSfx(P.sfx !== false);
  scene = new RingScene($('#ring'));
  preloadVenues((i) => { if (scene.venue % 8 === i) scene.bg = null; });
  director = new Director(scene, A.sfx);
  director.done = true;
  director.onPet = (side, id) => { if (side !== 'a') return; const i = P.pets.findIndex((p) => p && p.id === id); const b = $('#petsRow').children[i]; if (b) { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } };
  director.onHp = (a, b) => { $('#hpA').style.transform = `scaleX(${Math.max(0, a)})`; $('#hpB').style.transform = `scaleX(${Math.max(0, b)})`; };
  window.addEventListener('resize', () => { scene.resize(); });
  new ResizeObserver(() => scene.resize()).observe($('#stage'));
  ensureDaily();
  offline();
  refreshAll();
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); UI.sync(true); } else { offline(); refreshAll(); } });
  window.addEventListener('pagehide', () => { save(); UI.sync(true); });
  net.token = localStorage.getItem('rli.token');
  if (!P.named) UI.nameSheet(true); else UI.sync();
  UI.initPad();
}
export function getScene() { return scene; }
export function getDirector() { return director; }
boot();
window.__rli = { get P() { return P; }, get scene() { return scene; }, get director() { return director; }, C, UI, save, refreshAll, setP: (p) => { P = p; refreshAll(); } };
