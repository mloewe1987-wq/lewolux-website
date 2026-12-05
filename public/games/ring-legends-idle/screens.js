// Ring Legends Idle – alle Fenster (Shop, Matches, Moves, Stable, Rangliste, Quests, Karten …)
import * as C from './core.js';
import { P, $, $$, esc, fmt, toast, give, save, refreshAll, refreshCareer, resolveItem, getPending, clearPending, qAdd, ensureDaily, snapshot, playerFighter, setSpecial, addMoney, mmss, today, setP } from './main.js';
import { gearIcon, ICON, portrait, petSvg, kofferSvg, tint, wrImg, img } from './art.js';
import { lookFor } from './ring.js';
import * as A from './audio.js';
import { net } from './net.js';

let openSheet = null;
export const isOpen = () => !!openSheet;
export let liveUpdate = null;

/* ---------------- Fenster-Grundgerüst ---------------- */
export function sheet(title, body, { center = false, cls = '', head = '', onClose } = {}) {
  close();
  const s = document.createElement('div');
  s.className = 'sheet' + (center ? ' center' : '');
  s.innerHTML = `<div class="panel ${cls}"><div class="ph">${head || '<span style="width:38px"></span>'}<h2>${title}</h2><button class="x" data-close aria-label="Schließen">✕</button></div><div class="pb">${body}</div></div>`;
  document.body.appendChild(s);
  s.addEventListener('click', (e) => { if (e.target === s || e.target.closest('[data-close]')) { A.sfx.click(); close(); } });
  openSheet = { el: s, onClose };
  return s;
}
export function close() {
  if (!openSheet) return;
  const o = openSheet; openSheet = null; liveUpdate = null;
  o.el.remove(); o.onClose && o.onClose();
}
const pb = () => openSheet && openSheet.el.querySelector('.pb');

export function open(id) {
  ensureDaily();
  ({ shop, matches, skills, stable, pvp, quests, cards, managers, pets, menu, profile, wheel, train, wrestler }[id] || (() => {}))();
}

/* ---------------- Name / Start ---------------- */
export function nameSheet(first) {
  const s = sheet(first ? 'Willkommen!' : 'Name ändern', `
    <div class="center" style="padding:4px 4px 10px">
      ${first ? `<p style="margin:0 0 12px;font-size:15px;line-height:1.45">Du bist ein junger Wrestler mit großem Traum. Öffne Koffer voller Ausrüstung, gewinne Matches und hol dir den <b>Weltmeistertitel</b>.</p>` : ''}
      <input class="txt" id="nm" maxlength="16" placeholder="Dein Wrestler-Name" value="${first ? '' : esc(P.name)}" autocomplete="off">
      <div class="row" style="justify-content:center;gap:8px;margin:12px 0">${[0, 1, 2, 3, 4, 5].map((i) => `<button class="skin" data-s="${i}" style="width:38px;height:38px;border-radius:50%;background:${['#f5d0b0', '#e9b68f', '#d39a6a', '#b9774a', '#8c5a36', '#5e3b22'][i]};border:3px solid ${(P.look.skin || 0) === i ? '#fff' : 'transparent'}"></button>`).join('')}</div>
      <p class="muted" style="margin:0 0 12px">Keine echten Namen. Beleidigende Namen werden entfernt.</p>
      <button class="btn green wide" id="nmok">${first ? 'Los geht’s!' : 'Speichern'}</button>
    </div>`, { center: true });
  if (first) s.querySelector('[data-close]').remove();
  s.onclick = null;
  $$('.skin', s).forEach((b) => (b.onclick = () => { P.look.skin = +b.dataset.s; $$('.skin', s).forEach((x) => (x.style.borderColor = 'transparent')); b.style.borderColor = '#fff'; }));
  if (!first) s.querySelector('[data-close]').onclick = () => close();
  $('#nmok', s).onclick = async () => {
    const v = $('#nm', s).value.trim().replace(/\s+/g, ' ');
    if (v.length < 3) { toast('Mindestens 3 Zeichen.'); return; }
    if (!/^[\p{L}\p{N} ._\-]+$/u.test(v)) { toast('Nur Buchstaben, Zahlen, Leerzeichen, Punkt, Minus.'); return; }
    A.unlock(); A.sfx.upgrade();
    P.name = v; P.named = true; save(); close(); refreshAll();
    getDir().done = true;
    await ensureAccount();
    sync();
    if (first) setTimeout(() => tutorial(0), 600);
  };
}
async function ensureAccount() {
  if (net.token) { if (P.name !== P._srvName) { const r = await net.call('/rename', { name: P.name }); if (r.ok) P._srvName = P.name; else if (r.error === 'name') toast('Dieser Name ist nicht erlaubt.'); } return true; }
  const r = await net.call('/register', { name: P.name });
  if (r.ok) { net.token = r.token; localStorage.setItem('rli.token', r.token); P._srvName = P.name; P.uid = r.id; save(); return true; }
  return false;
}
let syncing = false;
export async function sync(beacon) {
  if (!P.named) return;
  if (!net.token) { if (beacon) return; await ensureAccount(); if (!net.token) return; }
  const body = { state: P, snap: snapshot() };
  if (beacon) { net.beacon('/save', body); return; }
  if (syncing) return; syncing = true;
  const r = await net.call('/save', body);
  syncing = false;
  if (r.ok) {
    if (typeof r.trophies === 'number') P.trophies = r.trophies;
    if (r.stable) { P.stableBoost = C.stableBoostOf(r.stable.lv || 1); P.stableName = r.stable.name; } else { P.stableBoost = 0; P.stableName = ''; }
    if (r.claim) handleClaims(r.claim);
  } else if (r.error === 'token') { net.token = null; localStorage.removeItem('rli.token'); }
}
function handleClaims(list) {
  for (const c of list) { if (c.gems) give('gems', c.gems); if (c.text) toast(esc(c.text), ICON.trophy); }
}

/* ---------------- Tutorial ---------------- */
function tip(text, el, below = false) {
  $$('.tip').forEach((t) => t.remove()); $$('.pulse').forEach((t) => t.classList.remove('pulse'));
  if (!text) return;
  const t = document.createElement('div'); t.className = 'tip'; t.textContent = text;
  document.body.appendChild(t);
  const r = el.getBoundingClientRect();
  t.style.top = (below ? r.bottom + 10 : Math.max(10, r.top - t.offsetHeight - 14)) + 'px';
  el.classList.add('pulse');
}
export function tutorial(step) {
  P.tutorial = step; save();
  if (step === 0) { tip('Tippe auf den Koffer!', $('#koffer')); const h = () => { $('#koffer').removeEventListener('click', h); setTimeout(() => tutorial(1), 50); }; $('#koffer').addEventListener('click', h); }
  else if (step === 1) { tip(''); }
  else if (step === 2) { tip('Dein Wrestler kämpft von allein. Jeder Sieg bringt Geld!', $('#stage'), true); setTimeout(() => tutorial(3), 4200); }
  else if (step === 3) { tip('Mit AUTO öffnet er Koffer selbst und behält nur Besseres.', $('#auto')); setTimeout(() => tutorial(4), 4500); }
  else if (step === 4) { tip('Upgrade den Koffer für seltenere Ausrüstung!', $('#kup')); setTimeout(() => { tip(''); P.tutorial = 9; save(); }, 4500); }
}

/* ---------------- Fundstück ---------------- */
export function foundSheet(it, shown) {
  const s = C.SLOTS.find((x) => x.id === it.s), R = C.RARITIES[it.r];
  // Großer Fund = großes Feedback: erst Banner und Konfetti, dann das Fenster
  if (!shown && it.r >= 2) burstFx(R.color);
  if (!shown && it.r >= 3) { const bn = document.createElement('div'); bn.className = 'rarban'; bn.style.setProperty('--rc', R.color); bn.textContent = R.name.toUpperCase() + '!'; document.body.appendChild(bn); setTimeout(() => bn.remove(), 1500); try { window.__rli.scene.party(); } catch (e) {} setTimeout(() => foundSheet(it, true), 1050); return; }
  const cur = P.gear[it.s];
  const keys = [...new Set([...Object.keys(it.st), ...Object.keys(cur ? cur.st : {})])];
  const delta = C.itemPowerDelta(P, it);
  const pct = (k) => ['reg', 'crt', 'cmb', 'sta', 'dge'].includes(k);
  const rows = keys.map((k) => {
    const a = cur ? cur.st[k] || 0 : 0, b = it.st[k] || 0, d = b - a;
    const f = (v) => (pct(k) ? (+v).toFixed(1) + '%' : fmt(v));
    return `<div class="n">${f(a)}</div><div class="k">${C.STAT_NAMES[k]}</div><div><b>${f(b)}</b> <span class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲' : d < 0 ? '▼' : ''}</span></div>`;
  }).join('');
  const sv = C.sellValue(it);
  const el = sheet('Neuer Fund!', `<div class="found" style="--rc:${R.color}">
      <div class="big">${gearIcon(it.s, it.r)}</div>
      <span class="rar">${R.name}</span>
      <h3>${C.itemName(it.s, it.r)}</h3>
      <div class="muted">${s.name} · Level ${it.lv} · Qualität ${Math.round(it.q * 100)} %</div>
      <div class="cmp"><div class="n muted" style="font-size:11px">ANGELEGT</div><div></div><div class="muted" style="font-size:11px">NEU</div>${rows}</div>
      <div class="pow ${delta > 0 ? 'up' : 'down'}">Kampfkraft ${delta > 0 ? '+' : ''}${fmt(delta)}</div>
      <div class="grid2"><button class="btn dark" id="fSell">Verkaufen +${fmt(sv)}</button><button class="btn ${delta > 0 ? 'green' : ''}" id="fEq">Anlegen</button></div>
    </div>`, { center: true, onClose: () => { if (getPending()) { /* bleibt offen bis Entscheidung */ } } });
  el.querySelector('[data-close]').remove();
  el.onclick = null;
  $('#fEq', el).onclick = () => { close(); resolveItem(it, true); afterFound(); };
  $('#fSell', el).onclick = () => { close(); resolveItem(it, false); afterFound(); };
}
function afterFound() { if (P.tutorial === 1) tutorial(2); }

export function itemInfo(slot) {
  const it = P.gear[slot], s = C.SLOTS.find((x) => x.id === slot);
  if (!it) { sheet(s.name, `<div class="center muted" style="padding:10px 0 20px">Noch leer. Öffne den Koffer, um ${s.name} zu finden.</div>`, { center: true }); return; }
  const R = C.RARITIES[it.r];
  sheet(s.name, `<div class="found" style="--rc:${R.color}"><div class="big">${gearIcon(it.s, it.r)}</div><span class="rar">${R.name}</span><h3>${C.itemName(it.s, it.r)}</h3><div class="muted">Level ${it.lv} · Qualität ${Math.round(it.q * 100)} %</div>
    <div class="cmp" style="grid-template-columns:1fr auto">${Object.entries(it.st).map(([k, v]) => `<div class="k" style="text-align:left">${C.STAT_NAMES[k]}</div><b>${['reg', 'crt', 'cmb', 'sta', 'dge'].includes(k) ? (+v).toFixed(1) + '%' : fmt(v)}</b>`).join('')}</div>
    <div class="muted">Verkaufswert ${fmt(C.sellValue(it))}</div></div>`, { center: true });
}

/* ---------------- Koffer-Upgrade ---------------- */
export function kofferSheet() {
  const draw = () => {
    const lv = P.koffer, now = C.kofferOdds(lv), nx = C.kofferOdds(Math.min(C.KOFFER_MAX, lv + 1));
    const cost = C.kofferCost(lv), max = lv >= C.KOFFER_MAX;
    pb().innerHTML = `<div style="width:150px;margin:0 auto">${kofferSvg(lv)}</div>
      <div class="sec">Chancen pro Koffer</div>
      <table class="odds"><tr><td></td><td class="muted">JETZT</td><td>LV ${max ? lv : lv + 1}</td></tr>
      ${C.RARITIES.map((r, i) => `<tr><td style="color:${r.color}"><i style="background:${r.color}"></i>${r.name}</td><td>${fmtPct(now[i])}</td><td>${fmtPct(nx[i])}</td></tr>`).join('')}</table>
      <div style="margin-top:14px">${max ? '<div class="center muted">Maximales Level erreicht.</div>' : `<button class="btn gold wide" id="kU" ${P.money < cost ? 'disabled' : ''}>UPGRADE AUF LV ${lv + 1} · ${ICON.money} ${fmt(cost)}</button>`}</div>
      ${lv >= C.PRESTIGE_LV ? `<div class="card" style="margin-top:12px"><b>Koffer-Prestige ${P.prestige ? '(' + P.prestige + ')' : ''}</b><p class="muted" style="margin:4px 0 10px">Koffer zurück auf Level 1. Dafür dauerhaft +25 % Geld, alle Teile +${C.PRESTIGE_ILV} Level und ${C.prestigeGems(P.prestige || 0)} Edelsteine. Deine Ausrüstung bleibt.</p><button class="btn wide" id="kP">Prestige machen</button></div>` : `<p class="muted center" style="margin-top:12px">Ab Level ${C.PRESTIGE_LV}: Koffer-Prestige</p>`}
      <div class="sec">Auto stoppt bei</div>
      <div class="row" style="flex-wrap:wrap;gap:6px;justify-content:center">${C.RARITIES.map((r, i) => i >= 2 ? `<button class="pill" data-stop="${i}" style="border-color:${(P.autoStop ?? 3) === i ? r.color : 'var(--line)'};color:${r.color}">${r.name}</button>` : '').join('')}</div>`;
    const u = $('#kU'); if (u) u.onclick = () => {
      if (P.money < cost) return;
      P.money -= cost; P.koffer++; A.sfx.upgrade(); toast(`Koffer Level ${P.koffer}!`, ICON.bolt); save(); refreshAll(); draw();
    };
    const pr = $('#kP'); if (pr) pr.onclick = () => confirmBox('Koffer-Prestige?', 'Dein Koffer startet wieder bei Level 1. Ausrüstung und alles andere bleibt.', () => {
      const g = C.prestigeGems(P.prestige || 0);
      P.prestige = (P.prestige || 0) + 1; P.koffer = 1; P.gems += g; save(); refreshAll(); A.sfx.win(); toast(`Prestige ${P.prestige}! +${g} Edelsteine`, ICON.gem); kofferSheet();
    });
    $$('[data-stop]').forEach((b) => (b.onclick = () => { P.autoStop = +b.dataset.stop; save(); draw(); }));
  };
  sheet('Koffer', '', { center: true, head: `<span class="pill">LV ${P.koffer}</span>` });
  draw();
}
const fmtPct = (v) => (v <= 0 ? '–' : v >= 10 ? v.toFixed(0) + '%' : v >= 1 ? v.toFixed(1).replace('.', ',') + '%' : v.toFixed(2).replace('.', ',') + '%');

export function confirmBox(title, text, yes) {
  const s = sheet(title, `<p class="center" style="margin:0 0 16px;line-height:1.45">${text}</p><div class="grid2"><button class="btn dark" data-close>Abbrechen</button><button class="btn" id="cfY">Ja</button></div>`, { center: true });
  $('#cfY', s).onclick = () => { close(); yes(); };
}

/* ---------------- Willkommen zurück / Titel ---------------- */
export function welcomeBack(sec, money) {
  const h = sec / 3600;
  sheet('Willkommen zurück!', `<div class="center"><p class="muted" style="margin:0">Du warst ${h >= 1 ? h.toFixed(1).replace('.', ',') + ' Stunden' : Math.round(sec / 60) + ' Minuten'} weg${h > 8 ? ' (max. 8 h zählen)' : ''}.</p>
    <div class="big-n" style="margin:14px 0;color:var(--green)">+${fmt(money)}</div>
    <p class="muted">Deine Fans haben Merch gekauft. Der Koffer ist wieder voll.</p>
    <button class="btn green wide" data-close>Weiter</button></div>`, { center: true });
  A.sfx.coin();
}
export function titleWon(promo, fame) {
  const next = C.PROMOS[(C.PROMOS.indexOf(promo) + 1) % C.PROMOS.length];
  sheet('NEUER CHAMPION!', `<div class="center"><div style="width:110px;margin:0 auto">${gearIcon('belt', Math.min(7, C.PROMOS.indexOf(promo)))}</div>
    <h3 style="margin:8px 0 4px">${esc(promo.name)}</h3><p class="muted" style="margin:0 0 12px">+${fmt(fame)} Ruhm. Nächster Halt: <b style="color:#fff">${esc(next.name)}</b></p>
    <button class="btn gold wide" data-close>Weiter!</button></div>`, { center: true });
}

/* ---------------- Boosts (gratis statt Werbung) ---------------- */
const BOOST = { speed: { cd: 3 * 3600e3, dur: 10 * 60e3, name: '2× Tempo', text: 'Kämpfe, Geld und Koffer-Nachladen doppelt so schnell.' }, clover: { cd: 6 * 3600e3, dur: 30 * 60e3, name: 'Glücksklee', text: 'Bessere Koffer-Chancen (+3 % auf Episch und höher).' } };
export const boostReady = (k) => Date.now() >= (P.daily['b_' + k] || 0) && (k === 'speed' ? P.speedUntil : P.cloverUntil) < Date.now();
export const boostWait = (k) => Math.max(0, (P.daily['b_' + k] || 0) - Date.now());
export function boostSheet(k) {
  const b = BOOST[k], active = (k === 'speed' ? P.speedUntil : P.cloverUntil) > Date.now();
  const s = sheet(b.name, `<div class="center"><div style="width:80px;margin:0 auto">${k === 'speed' ? ICON.bolt : ICON.clover}</div><p style="line-height:1.45">${b.text}<br><span class="muted">${Math.round(b.dur / 60000)} Minuten, gratis alle ${b.cd / 3600e3} Stunden. Keine Werbung.</span></p>
    ${active ? '<p class="muted">Läuft gerade.</p>' : boostReady(k) ? '<button class="btn green wide" id="bGo">Aktivieren</button>' : `<p class="muted">Wieder bereit in ${mmss(boostWait(k))}</p><button class="btn blue wide" id="bGem">Sofort für 20 ${ICON.gem}</button>`}</div>`, { center: true });
  const go = () => { if (k === 'speed') P.speedUntil = Date.now() + b.dur; else P.cloverUntil = Date.now() + b.dur; P.daily['b_' + k] = Date.now() + b.cd; save(); close(); A.sfx.upgrade(); toast(b.name + ' aktiv!', k === 'speed' ? ICON.bolt : ICON.clover); };
  const g = $('#bGo', s); if (g) g.onclick = go;
  const gm = $('#bGem', s); if (gm) gm.onclick = () => { if (P.gems < 20) return toast('Nicht genug Edelsteine.'); P.gems -= 20; go(); };
}

/* ---------------- Shop ---------------- */
function shop() {
  const free = (k) => P.daily.free && P.daily.free[k];
  const s = sheet('Shop', '', { head: `<span class="pill">${ICON.gem}<b id="gemN">${fmt(P.gems)}</b></span>` });
  const draw = () => {
    $('#gemN').textContent = fmt(P.gems);
    // Tagesangebot: jeden Tag ein anderes Paket, einmal kaufbar
    const OFFERS = [
      { t: 'Manager-Paket', items: [['hearts', 60], ['gems', 0]], cost: 150, img: 'i-heart' },
      { t: 'Maskottchen-Futter', items: [['cans', 12]], cost: 160, img: 'i-can' },
      { t: 'Trainingslager', items: [['protein', 8000], ['hearts', 10]], cost: 120, img: 'i-protein' },
      { t: 'Schlüsselbund', items: [['keys', 3]], cost: 140, img: 'i-key' },
      { t: 'Champion-Kiste', items: [['hearts', 30], ['cans', 6], ['protein', 4000]], cost: 220, img: 'i-chest2' },
    ];
    const di = Math.floor((Date.now() + 3600e3) / 864e5) % OFFERS.length, of = OFFERS[di], bought = P.daily.offer;
    const itemsTxt = of.items.filter(([, n]) => n).map(([k, n]) => `${fmt(n)} ${{ hearts: 'Herzen', cans: 'Futterdosen', protein: 'Protein', keys: 'Schlüssel (alle Matches)', gems: 'Edelsteine' }[k]}`).join(' + ');
    pb().innerHTML = `
    <div class="offer"><div class="oi">${img(of.img)}</div><div class="t"><small>TAGESANGEBOT · −50 %</small><b>${of.t}</b><span>${itemsTxt}</span></div><button class="btn gold" id="offer" ${bought ? 'disabled' : ''}>${bought ? 'Gekauft ✓' : ICON.gem + ' ' + of.cost}</button></div>
    <div class="sec">Täglich gratis</div>
    <div class="grid3">${[['gems', 25, 'Edelsteine'], ['protein', 500, 'Protein'], ['hearts', 5, 'Herzen']].map(([k, n, nm]) => `<div class="card center"><div style="width:44px;margin:0 auto">${ICON[k]}</div><b>${n}</b><div class="muted" style="font-size:11px">${nm}</div><button class="btn ${free(k) ? 'dark' : 'green'} wide" style="min-height:38px;margin-top:6px" data-free="${k}" data-n="${n}" ${free(k) ? 'disabled' : ''}>${free(k) ? 'Morgen' : 'Holen'}</button></div>`).join('')}</div>
    <div class="sec">Kartenpacks</div>
    <div class="li"><div class="ic">${ICON.card}</div><div class="t"><b>Ring-Legends-Kartenpack</b><span>5 zufällige Sammelkarten für dein Album</span></div><button class="btn blue" id="buyPack">${ICON.gem} ${C.CARD_PACK.cost}</button></div>
    <div class="sec">Skill-Truhen</div>
    <div class="grid3">${C.CHESTS.map((c, i) => `<div class="card center"><b style="font-size:12px">${c.name}</b><div style="width:58px;margin:6px auto">${ICON.chest(['#9aa3b5', '#9b5cf6', '#f5a30b'][i])}</div><div class="muted" style="font-size:11px">${c.cards} Karten</div><button class="btn blue wide" style="min-height:38px;margin-top:6px" data-chest="${i}">${ICON.gem} ${c.cost}</button></div>`).join('')}</div>
    <div class="sec">Glücksrad</div>
    <div class="li"><div class="ic">${ICON.wheel}</div><div class="t"><b>Glücksrad</b><span>Edelsteine, Geld, Truhen, Jackpot</span></div><button class="btn" id="toWheel">Drehen</button></div>
    <div class="sec">Tauschen</div>
    ${[['hearts', 25, 80], ['cans', 5, 90], ['protein', 3000, 60]].map(([k, n, c]) => `<div class="li"><div class="ic">${ICON[k]}</div><div class="t"><b>${fmt(n)} ${{ hearts: 'Herzen', cans: 'Futterdosen', protein: 'Protein' }[k]}</b><span>${{ hearts: 'Für neue Manager', cans: 'Für Maskottchen', protein: 'Fürs Training' }[k]}</span></div><button class="btn blue" data-swap="${k}" data-n="${n}" data-c="${c}">${ICON.gem} ${c}</button></div>`).join('')}
    <p class="muted center" style="margin-top:14px">Ring Legends Idle ist kostenlos. Keine Werbung, keine Käufe – Edelsteine gibt es nur durchs Spielen.</p>`;
    $$('[data-free]').forEach((b) => (b.onclick = () => { if (free(b.dataset.free)) return; P.daily.free[b.dataset.free] = 1; give(b.dataset.free, +b.dataset.n); A.sfx.coin(); save(); draw(); }));
    $('#buyPack').onclick = () => { if (!payGems(C.CARD_PACK.cost)) return; openPackAnim(); };
    $$('[data-chest]').forEach((b) => (b.onclick = () => { const c = C.CHESTS[+b.dataset.chest]; if (!payGems(c.cost)) return; openChestFree(c); }));
    $('#toWheel').onclick = () => wheel();
    $('#offer').onclick = () => { if (P.daily.offer || !payGems(of.cost)) return; P.daily.offer = 1; for (const [k, n] of of.items) { if (!n) continue; if (k === 'keys') { for (const e of C.EVENTS) P.keys[e.id] = (P.keys[e.id] || 0) + n; toast(`+${n} Schlüssel für jedes Sondermatch`, ICON.key); } else give(k, n); } A.sfx.win(); save(); draw(); };
    $$('[data-swap]').forEach((b) => (b.onclick = () => { if (!payGems(+b.dataset.c)) return; give(b.dataset.swap, +b.dataset.n); save(); draw(); }));
  };
  draw();
}
function payGems(n) { if (P.gems < n) { toast('Nicht genug Edelsteine. Gewinne Matches, Quests und Ranglisten-Kämpfe!', ICON.gem); return false; } P.gems -= n; save(); return true; }

/* ---------------- Skill-Truhen & Moves ---------------- */
export function openChestFree(chest) {
  const ids = C.openChest(chest, Math.random);
  const got = {};
  ids.forEach((id) => { if (!P.skills[id]) P.skills[id] = { lv: 0, c: 0 }; P.skills[id].c++; got[id] = (got[id] || 0) + 1; });
  // neue Skills gleich auf Level 1
  for (const id in got) { const s = P.skills[id]; if (s.lv === 0) { s.lv = 1; s.c--; } }
  save(); refreshAll(); A.sfx.open(); setTimeout(() => A.sfx.roll(3), 150);
  sheet(chest.name, `<div class="skg">${Object.entries(got).map(([id, n]) => { const sk = C.SKILLS.find((x) => x.id === id); return `<div class="sk t${sk.tier}"><div class="si">${img('s-' + sk.id)}</div><b>${esc(sk.name)}</b><small>×${n}</small></div>`; }).join('')}</div><button class="btn green wide" style="margin-top:14px" id="toSk">Zu den Moves</button>`, { center: true });
  $('#toSk').onclick = () => skills();
}
function skills() {
  sheet('Moves & Skills', '');
  const draw = () => {
    const owned = (id) => P.skills[id] && P.skills[id].lv > 0;
    pb().innerHTML = `<p class="muted center" style="margin:0 0 6px">Passive Skills wirken immer. Bis zu <b style="color:#fff">3 Finisher-Moves</b> (mit ⚡) setzt dein Wrestler im Match ein.</p>
    ${C.SKILL_TIERS.map((tn, t) => `<div class="sec">${tn}</div><div class="skg">${C.SKILLS.filter((s) => s.tier === t).map((s) => {
      const st = P.skills[s.id] || { lv: 0, c: 0 }, need = C.skillCardsNeeded(st.lv || 1);
      const ready = owned(s.id) && st.c >= need && st.lv < C.SKILL_MAX;
      return `<button class="sk t${t} ${owned(s.id) ? '' : 'locked'} ${P.moves.includes(s.id) ? 'eq' : ''} ${ready ? 'ready' : ''}" data-sk="${s.id}"><div class="si">${img('s-' + s.id)}</div><b>${esc(s.name)}${s.move ? ' ⚡' : ''}</b><small>${owned(s.id) ? 'Lv ' + st.lv + ' · ' + st.c + '/' + need : '???'}</small>${owned(s.id) ? `<div class="bar"><i style="width:${Math.min(100, (st.c / need) * 100)}%"></i></div>` : ''}</button>`;
    }).join('')}</div>`).join('')}
    <button class="btn blue wide" style="margin-top:14px" id="toShop">Skill-Truhen im Shop</button>`;
    $$('[data-sk]').forEach((b) => (b.onclick = () => skillDetail(b.dataset.sk, draw)));
    $('#toShop').onclick = () => shop();
  };
  draw();
}
function skillDetail(id, back) {
  const s = C.SKILLS.find((x) => x.id === id), st = P.skills[id];
  if (!st || !st.lv) { toast('Noch nicht freigeschaltet – kommt aus Skill-Truhen.'); return; }
  const need = C.skillCardsNeeded(st.lv), cost = Math.round(C.incomePerSec(P) * 90 * st.lv);
  const panel = pb();
  panel.innerHTML = `<div class="center"><div style="width:96px;height:96px;margin:0 auto">${img('s-' + s.id)}</div><h3 style="margin:4px 0">${esc(s.name)}</h3><span class="rar" style="--rc:${['#9aa3b5', '#3b82f6', '#9b5cf6', '#f5a30b'][s.tier]}">${C.SKILL_TIERS[s.tier]} · Lv ${st.lv}/${C.SKILL_MAX}</span>
    <p style="line-height:1.45">${esc(s.desc)}${s.move ? `<br><span class="muted">Chance pro Angriff: ${Math.round(s.move.ch * 100)} %</span>` : ''}</p>
    <div class="bar" style="margin:8px 0 4px"><i style="width:${Math.min(100, (st.c / need) * 100)}%"></i></div><div class="muted">${st.c}/${need} Karten</div>
    <div class="grid2" style="margin-top:14px">
      ${s.move ? `<button class="btn ${P.moves.includes(id) ? 'dark' : 'green'}" id="mv">${P.moves.includes(id) ? 'Ablegen' : 'Ausrüsten'}</button>` : '<span></span>'}
      <button class="btn gold" id="upS" ${st.c < need || st.lv >= C.SKILL_MAX || P.money < cost ? 'disabled' : ''}>Upgrade ${ICON.money} ${fmt(cost)}</button>
    </div><button class="btn dark wide" style="margin-top:10px" id="bk">Zurück</button></div>`;
  $('#bk').onclick = back;
  const mv = $('#mv'); if (mv) mv.onclick = () => {
    if (P.moves.includes(id)) P.moves = P.moves.filter((x) => x !== id);
    else { if (P.moves.length >= 3) { toast('Höchstens 3 Finisher. Lege erst einen ab.'); return; } P.moves.push(id); }
    save(); refreshAll(); skillDetail(id, back);
  };
  $('#upS').onclick = () => { if (st.c < need || P.money < cost) return; st.c -= need; st.lv++; P.money -= cost; qAdd('skill'); A.sfx.upgrade(); save(); refreshAll(); skillDetail(id, back); };
}

/* ---------------- Sondermatches ---------------- */
function matches() {
  sheet('Sondermatches', '', { head: `<span class="pill">${ICON.key}<b>${C.EVENTS.reduce((a, e) => a + (P.keys[e.id] || 0), 0)}</b></span>` });
  const draw = () => {
    pb().innerHTML = `<p class="muted center" style="margin:0 0 10px">Jeden Tag ${C.KEYS_PER_DAY} Schlüssel pro Match. Jede Stufe wird härter und bringt mehr.</p>
    ${C.EVENTS.map((e, i) => {
      const stage = P.events[e.id] || 0, keys = P.keys[e.id] || 0, rw = C.eventReward(i, stage), opp = C.eventOpponent(i, stage);
      const myP = C.power(C.playerStats(P)), oP = C.power(opp.st);
      return `<div class="card" style="margin-bottom:10px;background:linear-gradient(120deg,${e.color}55,var(--card) 60%)"><div class="row"><div style="width:56px;height:56px;flex:none">${img('e-' + e.id)}</div><div style="flex:1;min-width:0;font-size:13px"><b style="font-size:16px">${e.name}</b><div class="muted">Stufe ${stage + 1} · Gegnerkraft ${fmt(oP)} <span class="${myP >= oP ? 'up' : 'down'}">(du ${fmt(myP)})</span></div><div class="muted">Belohnung: ${fmt(rw.n)} ${{ gems: 'Edelsteine', cans: rw.n === 1 ? 'Futterdose' : 'Futterdosen', hearts: rw.n === 1 ? 'Herz' : 'Herzen', chest: 'Epische Truhe', protein: 'Protein' }[rw.k]}</div></div>
        <div class="center"><span class="pill">${ICON.key} ${keys}/${C.KEYS_PER_DAY}</span><button class="btn" style="margin-top:6px;min-height:40px" data-ev="${i}" ${keys < 1 ? 'disabled' : ''}>Start</button></div></div></div>`;
    }).join('')}`;
    $$('[data-ev]').forEach((b) => (b.onclick = () => startEvent(+b.dataset.ev)));
  };
  draw();
}
function startEvent(i) {
  const e = C.EVENTS[i];
  if ((P.keys[e.id] || 0) < 1) return;
  P.keys[e.id]--; save();
  const stage = P.events[e.id] || 0, o = C.eventOpponent(i, stage);
  const me = playerFighter();
  const B = { name: ['Ketten-Karl', 'Leiter-Lutz', 'Barbed Bernd', 'Royal Rex', 'Doppel-Dieter'][i] + (stage ? ' ' + (stage + 1) : ''), st: o.st, look: lookFor(77 + i * 13 + stage, { size: 1.15, mask: e.color }) };
  const res = C.simulate(me, B, (Math.random() * 2 ** 31) | 0);
  close();
  qAdd('event');
  toast(`${e.name} – Stufe ${stage + 1} beginnt!`, img('e-' + e.id));
  setSpecial({ A: me, B, res, title: true, deco: e.id, label: e.name.toUpperCase(), sub: 'Stufe ' + (stage + 1), onEnd: (r) => {
    if (r.win === 'a') { const rw = C.eventReward(i, stage); P.events[e.id] = stage + 1; give(rw.k, rw.n); A.sfx.win(); toast(`Sieg im ${e.name}!`, ICON.trophy); }
    else { A.sfx.lose(); toast(`Niederlage im ${e.name}. Schlüssel verbraucht.`); }
    save();
  } });
  getDir().done = true; // laufendes Match abbrechen und Sondermatch starten
}
import { getDirector as getDir } from './main.js';

/* ---------------- Training (Protein) ---------------- */
function train() {
  sheet('Training', '', { head: `<span class="pill">${ICON.protein}<b id="prN"></b></span>` });
  const draw = () => {
    const now = Date.now(), store = Math.floor(P.proteinStore || 0), slots = C.workSlots(P), jobs = P.jobs || (P.jobs = []);
    $('#prN').textContent = fmt(P.protein);
    pb().innerHTML = `<div class="card"><div class="row"><div style="width:40px">${ICON.protein}</div><div style="flex:1"><b>Protein-Shaker</b><div class="muted">${C.PROTEIN_PER_H}/h, auch offline, max. ${C.PROTEIN_CAP_H} h</div><div class="bar" style="margin-top:6px"><i style="width:${(store / (C.PROTEIN_PER_H * C.PROTEIN_CAP_H)) * 100}%"></i></div></div><button class="btn green" id="prGet" ${store < 1 ? 'disabled' : ''}>+${store}</button></div></div>
    <div class="sec">Trainings · ${jobs.length}/${slots} Plätze belegt</div>
    ${C.TRAININGS.map((t) => {
      const lv = P.train[t.id] || 0, cost = C.trainCost(lv), tm = C.trainTime(lv), job = jobs.find((x) => x.id === t.id), done = job && now >= job.end;
      return `<div class="li"><div class="ic">${img({ hp: 's-cardio', atk: 's-hulk', def: 's-iron' }[t.id])}</div><div class="t"><b>${t.name} · Lv ${lv}</b><span>+2 % ${C.STAT_NAMES[t.stat]} je Level · Dauer ${mmss(tm * 1000)}</span>${job && !done ? `<div class="bar" style="margin-top:4px"><i style="width:${((now - job.start) / (job.end - job.start)) * 100}%"></i></div>` : ''}</div>
        ${done ? `<button class="btn green" data-done="${t.id}">Fertig!</button>` : job ? `<span class="pill">${mmss(job.end - now)}</span>` : `<button class="btn blue" data-tr="${t.id}" ${jobs.length >= slots || P.protein < cost ? 'disabled' : ''}>${ICON.protein} ${fmt(cost)}</button>`}</div>`;
    }).join('')}
    <p class="muted center">Dein Wrestler hat ${slots} ${slots > 1 ? 'Trainingsplätze' : 'Trainingsplatz'} (seltenere Wrestler haben mehr). Jedes fertige Training bringt deinem Stable ${C.STABLE_XP.workout} XP.</p>`;
    $('#prGet').onclick = () => { const n = Math.floor(P.proteinStore || 0); P.protein += n; P.proteinStore -= n; A.sfx.coin(); save(); draw(); };
    $$('[data-tr]').forEach((b) => (b.onclick = () => { const t = b.dataset.tr, lv = P.train[t] || 0, c = C.trainCost(lv); if (P.protein < c || jobs.length >= C.workSlots(P) || jobs.some((x) => x.id === t)) return; P.protein -= c; jobs.push({ id: t, start: Date.now(), end: Date.now() + C.trainTime(lv) * 1000 }); A.sfx.click(); save(); draw(); }));
    $$('[data-done]').forEach((b) => (b.onclick = () => { const t = b.dataset.done; P.train[t] = (P.train[t] || 0) + 1; P.jobs = jobs.filter((x) => x.id !== t); qAdd('train'); A.sfx.upgrade(); toast('Training abgeschlossen!', ICON.protein); net.call('/stable/xp', { kind: 'workout' }); save(); refreshAll(); draw(); }));
  };
  draw();
  let t = 0; liveUpdate = () => { if (++t % 6 === 0 && (P.jobs || []).length) draw(); };
}

/* ---------------- Stable (online) ---------------- */
async function stable() {
  sheet('Stable', '<div class="center muted" style="padding:30px">Lade …</div>', { head: `<button class="pill" id="trBtn">${ICON.protein} Training</button>` });
  $('#trBtn').onclick = () => train();
  if (!net.token) await ensureAccount();
  const r = await net.call('/stable/info');
  if (!openSheet) return;
  if (!r.ok) { pb().innerHTML = offlineMsg(); return; }
  if (!r.stable) return stableNone(r);
  const s = r.stable, me = r.me;
  P.stableBoost = C.stableBoostOf(s.lv); P.stableName = s.name;
  const need = C.stableLvXp(s.lv);
  pb().innerHTML = `<div class="card" style="background:linear-gradient(135deg,#3b1b55,var(--card))"><div class="row"><div style="font-size:40px">🏟️</div><div style="flex:1;min-width:0"><b style="font-size:18px">${esc(s.name)}</b><div class="muted">${esc(s.motto || '')}</div><div class="muted">Lv ${s.lv} · Boost +${Math.round(C.stableBoostOf(s.lv) * 100)} % Geld & Kraft</div></div><div class="center"><b>${s.members}/${C.STABLE_MAX}</b><div class="muted" style="font-size:10px">MITGLIEDER</div></div></div>
    <div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, (s.xp / need) * 100)}%"></i></div><div class="muted" style="font-size:12px;margin-top:3px">${fmt(s.xp)} / ${fmt(need)} XP</div></div>
    ${r.war ? `<div class="card" style="margin-top:10px"><b>⚔️ Fehde der Woche</b><div class="row" style="margin-top:6px"><div style="flex:1"><b>${esc(s.name)}</b><div class="big-n" style="font-size:26px;color:var(--cyan)">${fmt(r.war.mine)}</div></div><div class="H" style="font-size:22px">VS</div><div style="flex:1;text-align:right"><b>${esc(r.war.rivalName)}</b><div class="big-n" style="font-size:26px;color:var(--pink)">${fmt(r.war.rival)}</div></div></div><div class="muted" style="font-size:12px">Mehr Wochen-XP als der Rivale bis Sonntag 24 Uhr = 300 Edelsteine für alle.</div></div>` : ''}
    <div class="tabs" style="margin-top:12px"><button class="on" data-t="w">Wochen-XP</button><button data-t="a">Gesamt-XP</button><button data-t="c">💬 Chat</button></div>
    <div id="mem"></div>
    <div class="sec">So sammelst du Stable-XP</div>
    <div class="muted" style="font-size:13px;line-height:1.6">Training abschließen +${C.STABLE_XP.workout} · Ranglisten-Sieg +${C.STABLE_XP.pvp} · Alle Tagesquests +${C.STABLE_XP.quests} · Doppelte Karte verschenken +${C.STABLE_XP.gift}</div>
    <div class="grid2" style="margin-top:12px"><button class="btn blue" id="inv">Code: ${esc(s.code)}</button><button class="btn dark" id="lv">Verlassen</button></div>
    <button class="btn dark wide" style="margin-top:8px" id="topS">Stable-Rangliste</button>`;
  const mem = (k) => { $('#mem').innerHTML = r.members.slice().sort((a, b) => (k === 'w' ? b.wxp - a.wxp : b.xp - a.xp)).map((m, i) => `<div class="li ${m.me ? 'me' : ''}"><span class="rank ${['g', 's', 'b'][i] || ''}">${i + 1}</span><div class="t"><b>${esc(m.name)}${m.leader ? ' 👑' : ''}</b><span>${m.online ? '<b style="color:var(--green)">online</b>' : 'vor ' + ago(m.seen)}</span></div><b>${fmt(k === 'w' ? m.wxp : m.xp)} XP</b></div>`).join(''); };
  // Stable-Chat
  let chatLast = 0, chatOn = false;
  const chatRender = (msgs, append) => {
    const box = $('#chatL'); if (!box) return;
    if (!append) box.innerHTML = '';
    for (const m of msgs) { chatLast = Math.max(chatLast, m.id); const d = document.createElement('div'); d.className = 'cm' + (m.me ? ' me' : ''); d.innerHTML = `<b>${esc(m.name)}</b><span>${esc(m.text)}</span><small>${new Date(m.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</small>`; box.appendChild(d); }
    if (!box.children.length) box.innerHTML = '<p class="muted center" style="margin:20px 0">Noch keine Nachrichten. Sag Hallo!</p>';
    box.scrollTop = box.scrollHeight;
  };
  const chatPull = async (append) => { const x = await net.call('/stable/chat', { since: append ? chatLast : 0 }); if (x.ok && chatOn) chatRender(x.msgs, append && chatLast > 0); };
  const chat = () => {
    chatOn = true; chatLast = 0;
    $('#mem').innerHTML = `<div class="chat"><div class="chatL" id="chatL"><p class="muted center">Lade …</p></div><form class="chatF" id="chatF"><input id="chatI" maxlength="140" placeholder="Nachricht an deinen Stable …" autocomplete="off"><button class="btn sm" type="submit">Senden</button></form></div>`;
    chatPull(false);
    let sending = false;
    $('#chatF').onsubmit = async (e) => { e.preventDefault(); const t = $('#chatI').value.trim(); if (!t || sending) return; sending = true; $('#chatF button').disabled = true; const x = await net.call('/stable/say', { text: t, since: chatLast }); sending = false; if ($('#chatF button')) $('#chatF button').disabled = false; if (x.ok) { if ($('#chatI').value.trim() === t) $('#chatI').value = ''; chatRender(x.msgs, chatLast > 0); } else toast(x.error === 'slow' ? 'Kurz warten, dann nochmal senden.' : 'Nachricht nicht gesendet.'); };
  };
  let tick = 0; liveUpdate = () => { if (chatOn && ++tick % 25 === 0) chatPull(true); };
  mem('w');
  $$('[data-t]').forEach((b) => (b.onclick = () => { $$('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); chatOn = false; if (b.dataset.t === 'c') chat(); else mem(b.dataset.t); }));
  $('#inv').onclick = () => { try { navigator.clipboard.writeText(s.code); toast('Code kopiert: ' + s.code); } catch (e) { toast('Code: ' + s.code); } };
  $('#lv').onclick = () => confirmBox('Stable verlassen?', 'Deine XP bleiben beim Stable.', async () => { const x = await net.call('/stable/leave'); if (x.ok) { P.stableBoost = 0; save(); toast('Stable verlassen.'); } stable(); });
  $('#topS').onclick = () => topStables();
}
function stableNone(r) {
  pb().innerHTML = `<p class="center" style="line-height:1.45;margin-top:0">Ein Stable ist ein Team aus bis zu ${C.STABLE_MAX} Wrestlern. Gemeinsam sammelt ihr XP, steigt im Level und bekommt <b>dauerhaft mehr Geld und Kraft</b>. Jede Woche gibt es eine Fehde gegen einen anderen Stable.</p>
    <div class="card"><b>Mit Code beitreten</b><div class="row" style="margin-top:8px"><input class="txt" id="jc" maxlength="6" placeholder="CODE" style="text-transform:uppercase"><button class="btn green" id="jb">Beitreten</button></div></div>
    <div class="sec">Offene Stables</div><div id="openS">${(r.open || []).map((s) => `<div class="li"><div class="ic">🏟️</div><div class="t"><b>${esc(s.name)}</b><span>Lv ${s.lv} · ${s.members}/${C.STABLE_MAX} · ${esc(s.motto || '')}</span></div><button class="btn" data-join="${esc(s.code)}">Beitreten</button></div>`).join('') || '<p class="muted center">Noch keine – gründe den ersten!</p>'}</div>
    <div class="card" style="margin-top:10px"><b>Eigenen Stable gründen</b><input class="txt" id="sn" maxlength="22" placeholder="Name des Stables" style="margin-top:8px"><input class="txt" id="sm" maxlength="40" placeholder="Motto (optional)" style="margin-top:8px"><button class="btn wide" style="margin-top:10px" id="sb">Gründen</button></div>`;
  const join = async (code) => { const x = await net.call('/stable/join', { code: String(code).toUpperCase().trim() }); if (x.ok) { toast('Willkommen im Stable!'); A.sfx.win(); stable(); } else toast(x.error === 'full' ? 'Der Stable ist voll.' : x.error === 'code' ? 'Code nicht gefunden.' : 'Hat nicht geklappt.'); };
  $('#jb').onclick = () => join($('#jc').value);
  $$('[data-join]').forEach((b) => (b.onclick = () => join(b.dataset.join)));
  $('#sb').onclick = async () => {
    const n = $('#sn').value.trim(); if (n.length < 3) return toast('Name: mindestens 3 Zeichen.');
    const x = await net.call('/stable/create', { name: n, motto: $('#sm').value.trim() });
    if (x.ok) { toast('Stable gegründet! Teile den Code ' + x.code); A.sfx.win(); stable(); } else toast(x.error === 'name' ? 'Name nicht erlaubt oder vergeben.' : 'Hat nicht geklappt.');
  };
}
async function topStables() {
  sheet('Stable-Rangliste', '<div class="center muted" style="padding:30px">Lade …</div>');
  const r = await net.call('/stable/top');
  if (!openSheet) return;
  if (!r.ok) { pb().innerHTML = offlineMsg(); return; }
  pb().innerHTML = r.list.map((s, i) => `<div class="li ${s.mine ? 'me' : ''}"><span class="rank ${['g', 's', 'b'][i] || ''}">${i + 1}</span><div class="ic">🏟️</div><div class="t"><b>${esc(s.name)}</b><span>Lv ${s.lv} · ${s.members}/${C.STABLE_MAX}</span></div><b>${fmt(s.xp)}</b></div>`).join('') || '<p class="muted center">Noch leer.</p>';
}
const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 3600 ? Math.round(s / 60) + ' Min' : s < 86400 ? Math.round(s / 3600) + ' Std' : Math.round(s / 86400) + ' T'; };
const offlineMsg = () => `<div class="center" style="padding:20px"><div style="font-size:40px">📡</div><p>Keine Verbindung zum Server.</p><p class="muted">Ranglisten und Stables brauchen Internet. Alles andere läuft weiter.</p></div>`;

/* ---------------- Rangliste (PvP) ---------------- */
async function pvp() {
  sheet('Rangliste', '<div class="center muted" style="padding:30px">Lade …</div>', { head: `<span class="pill">${ICON.trophy}<b>${fmt(P.trophies)}</b></span>` });
  await sync();
  const r = await net.call('/pvp/list');
  if (!openSheet) return;
  if (!r.ok) { pb().innerHTML = offlineMsg(); return; }
  P.trophies = r.trophies; save();
  const li = C.leagueOf(r.trophies), L = C.LEAGUES[li], N = C.LEAGUES[li + 1];
  pb().innerHTML = `<div class="card" style="background:linear-gradient(135deg,${L.color}44,var(--card))"><div class="row"><div style="width:64px;flex:none">${img('l-' + li)}</div><div style="flex:1"><b style="font-size:18px;color:${L.color}">${L.name}-Liga</b><div class="muted">Platz ${r.rank} · ${fmt(r.trophies)} Trophäen</div>${N ? `<div class="bar" style="margin-top:6px"><i style="width:${((r.trophies - L.min) / (N.min - L.min)) * 100}%"></i></div><div class="muted" style="font-size:12px">${N.name} ab ${N.min} · Aufstiegsbonus ${N.reward} Edelsteine</div>` : ''}</div></div></div>
    <div class="sec">Wähle deinen Gegner · deine Kraft ${fmt(C.power(C.playerStats(P)))}</div>
    ${r.opps.length ? r.opps.map((o) => `<div class="li"><div class="ic">${portraitFor(o)}</div><div class="t"><b>${esc(o.name)}</b><span>${`<span class="mini">${ICON.trophy}</span>`} ${o.trophies} · Kraft ${fmt(o.power)}${o.stable ? ' · ' + esc(o.stable) : ''}</span><div class="pvpd">Sieg <span class="up" style="font-weight:800">+${C.trophyDelta(r.trophies, o.trophies, true)} 🏆</span> · Niederlage <span class="down" style="font-weight:800">${C.trophyDelta(r.trophies, o.trophies, false)}</span></div></div><button class="btn" data-opp="${o.id}" ${r.left < 1 ? 'disabled' : ''}>Kampf</button></div>`).join('') : '<p class="muted center">Gerade keine Gegner gefunden. Versuch es gleich nochmal.</p>'}
    <p class="muted center">Noch ${r.left}/${C.PVP_PER_DAY} Kämpfe heute</p>
    <button class="btn dark wide" id="ref">Neue Gegner</button>
    <div class="sec">Top 50</div><div id="top"></div>`;
  $$('[data-opp]').forEach((b) => (b.onclick = () => { $$('[data-opp]').forEach((x) => (x.disabled = true)); pvpFight(b.dataset.opp); }));
  $('#ref').onclick = () => pvp();
  const t = await net.call('/pvp/top');
  if (t.ok && $('#top')) $('#top').innerHTML = t.list.map((p, i) => `<div class="li ${p.me ? 'me' : ''}"><span class="rank ${['g', 's', 'b'][i] || ''}">${i + 1}</span><div class="t"><b>${esc(p.name)}</b><span>${esc(p.stable || '')}</span></div><b>${p.trophies} 🏆</b></div>`).join('');
}
const portraitFor = (o) => `<div class="oppP">${o.wr ? wrImg(o.wr) : gearIcon('mask', Math.min(7, Math.floor(o.trophies / 600)))}</div>`;
async function pvpFight(id) {
  const r = await net.call('/pvp/fight', { opp: id });
  if (!r.ok) { toast(r.error === 'limit' ? 'Heute keine Kämpfe mehr.' : 'Kampf nicht möglich.'); $$('[data-opp]').forEach((x) => (x.disabled = false)); return; }
  close(); $$('.tip').forEach((t) => t.remove());
  const res = C.simulate(r.me, r.opp, r.seed);
  const B = { ...r.opp, look: r.opp.look && r.opp.look.skin ? r.opp.look : lookFor((r.opp.look && r.opp.look.seed) || 7) };
  const Am = { ...r.me, look: r.me.look && r.me.look.skin ? r.me.look : lookFor(3) };
  setSpecial({ A: Am, B, res, title: true, label: 'RANGLISTE', sub: fmt(P.trophies) + ' 🏆', onEnd: () => {
    P.trophies = r.trophies;
    if (r.win) { qAdd('pvp'); A.sfx.win(); }
    if (r.reward) give('gems', r.reward);
    sheet(r.win ? 'SIEG!' : 'NIEDERLAGE', `<div class="center"><div class="big-n ${r.win ? 'up' : 'down'}">${r.delta > 0 ? '+' : ''}${r.delta} 🏆</div><p class="muted">Jetzt ${r.trophies} Trophäen${r.promoted ? ` · <b style="color:var(--gold)">Aufstieg in die ${C.LEAGUES[C.leagueOf(r.trophies)].name}-Liga!</b>` : ''}</p><button class="btn green wide" id="again">Zur Rangliste</button></div>`, { center: true });
    $('#again').onclick = () => pvp();
    save();
  } });
  getDir().done = true;
}

/* ---------------- Quests ---------------- */
function quests() {
  ensureDaily();
  sheet('Tagesquests', '', { head: `<span class="pill">⭐ <b id="qp"></b></span>` });
  const draw = () => {
    const Q = P.quests;
    $('#qp').textContent = Q.pts;
    pb().innerHTML = `<div class="row" style="gap:6px;justify-content:space-between">${C.QUEST_MILESTONES.map((m, i) => { const got = Q.ms.includes(i), can = !got && Q.pts >= m.pts; return `<button class="card center" style="flex:1;padding:8px 4px;${can ? 'border-color:var(--gold);box-shadow:0 0 12px rgba(255,207,58,.4)' : ''}" data-ms="${i}"><div style="width:34px;margin:0 auto">${m.k === 'chest' ? ICON.chest('#f5a30b') : ICON[m.k === 'keys' ? 'key' : m.k]}</div><b style="font-size:12px">${got ? '✓' : m.pts + ' ⭐'}</b></button>`; }).join('')}</div>
    <div class="bar" style="margin:10px 0 14px"><i style="width:${Math.min(100, (Q.pts / 150) * 100)}%"></i></div>
    ${Q.list.map((q, i) => `<div class="li"><div class="t"><b>${esc(q.name)}</b><div class="bar" style="margin-top:5px;height:7px"><i style="width:${(q.v / q.n) * 100}%"></i></div><span>${q.v}/${q.n} · +${q.pts} ⭐</span></div>${q.done ? '<b class="up" style="font-size:22px">✓</b>' : `<button class="btn ${q.v >= q.n ? 'green' : 'dark'}" data-q="${i}" ${q.v >= q.n ? '' : 'disabled'}>Holen</button>`}</div>`).join('')}
    <p class="muted center">Neue Quests jeden Tag um Mitternacht.</p>`;
    $$('[data-q]').forEach((b) => (b.onclick = () => { const q = Q.list[+b.dataset.q]; if (q.v < q.n || q.done) return; q.done = true; Q.pts += q.pts; A.sfx.coin(); if (Q.list.every((x) => x.done)) net.call('/stable/xp', { kind: 'quests' }); save(); draw(); }));
    $$('[data-ms]').forEach((b) => (b.onclick = () => { const i = +b.dataset.ms, m = C.QUEST_MILESTONES[i]; if (Q.ms.includes(i) || Q.pts < m.pts) return; Q.ms.push(i); give(m.k, m.n); A.sfx.upgrade(); save(); draw(); }));
  };
  draw();
}

/* ---------------- Glücksrad ---------------- */
let wheelBusy = false;
let wheelAngle = 0;
function wheel() {
  const n = C.WHEEL.length, seg = 360 / n;
  const ic = { gems: 'i-gem', money: 'i-money', keys: 'i-key', hearts: 'i-heart', cans: 'i-can', protein: 'i-protein', chest: 'i-chest1', jackpot: 'i-chest2' };
  const lab = (w) => (w.k === 'jackpot' ? 'JACKPOT' : w.k === 'money' ? 'Geld' : w.k === 'chest' ? 'Truhe' : w.k === 'keys' ? w.n + '×' : fmt(w.n));
  const cols = ['#ff4fa3', '#7c5cff', '#2fd3ff', '#ffcf3a', '#2ee59d', '#ff8a5b'];
  const stops = C.WHEEL.map((w, i) => `${w.k === 'jackpot' ? '#1a1030' : cols[i % 6]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',');
  // Jedes Feld: Symbol + kurze Zahl, radial ausgerichtet und auf die Feldbreite begrenzt
  const labels = C.WHEEL.map((w, i) => { const a = i * seg + seg / 2, flip = a > 90 && a < 270; return `<div class="wl" style="transform:rotate(${a}deg)"><div class="wli ${w.k === 'jackpot' ? 'jp' : ''} ${flip ? 'flip' : ''}">${img(ic[w.k] || 'i-gem')}<b>${lab(w)}</b></div></div>`; }).join('');
  const tot = C.WHEEL.reduce((a, b) => a + b.w, 0);
  const odds = C.WHEEL.map((w) => `${{ gems: fmt(w.n) + ' 💎', money: 'Geld', keys: 'Schlüssel', hearts: w.n + ' Herzen', cans: w.n + ' Dosen', protein: fmt(w.n) + ' Protein', chest: 'Truhe', jackpot: 'JACKPOT' }[w.k]} ${String(+(w.w / tot * 100).toFixed(1)).replace('.', ',')} %`).join(' · ');
  const lines = C.WHEEL.map((_, i) => `<div class="wsep" style="transform:rotate(${i * seg}deg)"></div>`).join('');
  const free = !P.daily.wheel;
  const s = sheet('Glücksrad', `<div class="wheel"><div class="ptr"></div><div class="wd" id="wd" style="background:conic-gradient(${stops});transform:rotate(${wheelAngle}deg)">${lines}${labels}<div class="whub">${img('i-fame')}</div></div></div>
    <button class="btn ${free ? 'green' : ''} wide" id="spin">${free ? 'Gratis drehen!' : `Drehen · ${ICON.gem} ${C.WHEEL_COST}`}</button><p class="muted center">Einmal am Tag gratis.</p><p class="muted center" style="font-size:11px">Chancen: ${odds}</p>`, { center: true, head: `<span class="pill">${ICON.gem}<b>${fmt(P.gems)}</b></span>` });
  if (wheelBusy) $('#spin', s).disabled = true;
  $('#spin', s).onclick = () => {
    if (wheelBusy) return;
    if (!P.daily.wheel) P.daily.wheel = 1; else if (!payGems(C.WHEEL_COST)) return;
    wheelBusy = true;
    const i = C.spinWheel(Math.random);
    const target = 360 * 5 + (360 - (i * seg + seg / 2));
    wheelAngle = (wheelAngle - (wheelAngle % 360)) + target;
    $('#wd').style.transform = `rotate(${wheelAngle}deg)`;
    $('#spin').disabled = true; A.sfx.whoosh();
    save();
    setTimeout(() => { wheelBusy = false; const w = C.WHEEL[i]; A.sfx.roll(w.k === 'jackpot' ? 6 : 3); give(w.k, w.n); save(); if (openSheet && $('#wd')) wheel(); }, 4400);
  };
}

/* ---------------- Sammelkarten ---------------- */
function cardArt(id) {
  const a = C.CARD_ART[Math.floor(id / 9)][id % 9];
  if (a.startsWith('gear:')) { const [, sl, r] = a.split(':'); return `<div class="ca gear">${gearIcon(sl, +r)}</div>`; }
  const cover = a.startsWith('venue') || a.startsWith('wr-');
  return `<div class="ca ${cover ? 'cover' : ''}"><img src="img/${a}.webp?v=2" alt="" draggable="false"></div>`;
}
const cardTier = (k) => Math.floor(k / 3); // 0..2 -> Rahmenfarbe
function cards() {
  sheet('Sammelkarten', '', { head: `<span class="pill">${ICON.card}<b>${Object.keys(P.cards).length}/108</b></span>` });
  const drawAlbum = () => {
    pb().innerHTML = `<div class="album">${C.CARD_SETS.map(([name, list], si) => { const have = list.filter((_, k) => P.cards[si * 9 + k]).length; return `<button class="set" data-set="${si}" style="${P.setsDone[si] ? 'border-color:var(--gold)' : ''}"><b>${esc(name)}</b><div class="muted" style="font-size:12px">${have}/9 ${P.setsDone[si] ? '✓' : ''}</div><div class="bar"><i style="width:${(have / 9) * 100}%"></i></div></button>`; }).join('')}</div>
      <button class="btn blue wide" style="margin-top:14px" id="pk">Kartenpack öffnen · ${ICON.gem} ${C.CARD_PACK.cost}</button>
      <p class="muted center">Volles Set = 200 Edelsteine. Doppelte Karten kannst du im Stable verschenken (+${C.STABLE_XP.gift} Stable-XP).</p>`;
    $$('[data-set]').forEach((b) => (b.onclick = () => drawSet(+b.dataset.set)));
    $('#pk').onclick = () => { if (!payGems(C.CARD_PACK.cost)) return; openPackAnim(); };
  };
  const drawSet = (si) => {
    const [name, list] = C.CARD_SETS[si], have = list.filter((_, k) => P.cards[si * 9 + k]).length;
    pb().innerHTML = `<div class="sec">${esc(name)} · ${have}/9</div><div class="cards9">${list.map((n, k) => { const c = P.cards[si * 9 + k] || 0; return `<div class="tc t${cardTier(k)} ${c ? 'have' : ''}">${c ? cardArt(si * 9 + k) : '<div class="ca back">?</div>'}<span class="st">${'★'.repeat(1 + cardTier(k))}</span><span class="nm">${c ? esc(n) : '???'}</span>${c > 1 ? `<span class="cnt">×${c}</span>` : ''}${c > 1 ? `<button class="pill gift" data-gift="${si * 9 + k}">Schenken</button>` : ''}</div>`; }).join('')}</div>
      ${have === 9 && !P.setsDone[si] ? '<button class="btn gold wide" style="margin-top:12px" id="claim">200 Edelsteine abholen</button>' : ''}
      <button class="btn dark wide" style="margin-top:10px" id="bk">Zurück</button>`;
    $('#bk').onclick = drawAlbum;
    const cl = $('#claim'); if (cl) cl.onclick = () => { P.setsDone[si] = 1; give('gems', 200); A.sfx.win(); save(); drawSet(si); };
    $$('[data-gift]').forEach((b) => (b.onclick = async () => { if (b.disabled) return; b.disabled = true; const id = +b.dataset.gift; if ((P.cards[id] || 0) < 2) return; const r = await net.call('/stable/xp', { kind: 'gift' }); if (r.ok && (P.cards[id] || 0) >= 2) { P.cards[id]--; save(); toast('Karte verschenkt! +' + C.STABLE_XP.gift + ' Stable-XP'); drawSet(si); } else toast(r.error === 'nostable' ? 'Erst einem Stable beitreten.' : r.error === 'cap' ? 'Heute schon genug verschenkt.' : 'Gerade nicht möglich.'); }));
  };
  drawAlbum();
}
function openPackAnim() {
  const ids = C.openPack(Math.random);
  ids.forEach((id) => { P.cards[id] = (P.cards[id] || 0) + 1; });
  save(); A.sfx.open(); setTimeout(() => A.sfx.roll(4), 150);
  sheet('Kartenpack!', `<div class="cards9 pack">${ids.map((id) => { const si = Math.floor(id / 9), k = id % 9; return `<div class="tc t${cardTier(k)} have flipin" style="animation-delay:${0.15 + ids.indexOf(id) * 0.18}s">${cardArt(id)}<span class="st">${'★'.repeat(1 + cardTier(k))}</span><span class="nm">${esc(C.CARD_SETS[si][1][k])}</span><small class="setn">${esc(C.CARD_SETS[si][0])}</small>${(P.cards[id] || 0) === 1 ? '<span class="neu">NEU</span>' : ''}</div>`; }).join('')}</div><button class="btn green wide" style="margin-top:14px" id="toAl">Zum Album</button>`, { center: true });
  $('#toAl').onclick = () => cards();
}

/* ---------------- Manager ---------------- */
const RC = (r) => C.RARITIES[Math.min(7, r)].color;
const mgrMax = (id) => C.mgrMaxLv(id, P.mgrs[id].asc);
const mgrCan = (o, id) => o && ((o.lv < C.mgrMaxLv(id, o.asc) && o.d >= C.mgrDupesNeeded(o.lv)) || (o.lv >= C.mgrMaxLv(id, o.asc) && o.asc < 7 && o.d >= C.mgrAscendNeed(o.asc) && P.hearts >= C.MGR_ASC_HEARTS));
function managers() {
  sheet('Manager', '', { head: `<span class="pill">${ICON.heart}<b id="hN"></b></span>` });
  const draw = () => {
    $('#hN').textContent = fmt(P.hearts);
    const ids = Object.keys(C.MANAGERS);
    pb().innerHTML = `<p class="muted center" style="margin:0 0 10px">Dein Manager steht am Ring und gibt dir Angriff, Leben und Verteidigung. Doppelte Manager kannst du <b style="color:#fff">mergen</b> (Level +1). Auf dem Höchstlevel lassen sie sich <b style="color:#fff">aufsteigen</b> – bis Kosmisch! Boni gelten in Prozent.</p>
    <div class="grid3">${ids.map((id) => { const m = C.MANAGERS[id], own = P.mgrs[id]; const col = RC(own ? own.asc : m.r); const can = mgrCan(own, id);
      return `<button class="mcard ${own ? '' : 'locked'} ${P.mgr && P.mgr.id === id ? 'on' : ''}" data-m="${id}" style="--rc:${col}">${can ? '<span class="dotn">!</span>' : ''}<div class="mp">${portrait(id)}</div><b>${own ? esc(m.name) : '???'}</b><small>${own ? C.RARITIES[own.asc].name + ' · Lv ' + own.lv : C.RARITIES[m.r].name}</small>${own ? `<div class="bar sm"><i style="width:${Math.min(100, (own.d / (own.lv >= mgrMax(id) ? C.mgrAscendNeed(own.asc) : C.mgrDupesNeeded(own.lv))) * 100)}%"></i></div>` : ''}</button>`; }).join('')}</div>
    <div class="card" style="margin-top:12px"><div class="muted" style="font-size:12px;margin-bottom:8px">CHANCEN: ${C.MGR_ODDS.map((o, i) => C.RARITIES[i].name + ' ' + o + ' %').join(' · ')}</div>
      <div class="grid2"><button class="btn" id="mRoll">Suchen · ${ICON.heart} 5</button><button class="btn gold" id="mRoll10">10× · ${ICON.heart} 45</button></div>
      <button class="btn green wide" id="mAll" style="margin-top:8px" ${ids.some((id) => P.mgrs[id] && P.mgrs[id].lv < mgrMax(id) && P.mgrs[id].d >= C.mgrDupesNeeded(P.mgrs[id].lv)) ? '' : 'disabled'}>Alle mergen</button></div>`;
    const roll = (n, cost) => {
      if (P.hearts < cost) return toast('Nicht genug Herzen. Gibt es im Shop, Glücksrad und in Sondermatches.', ICON.heart);
      P.hearts -= cost; let best = 0; const got = [];
      for (let k = 0; k < n; k++) {
        const id = C.rollManager(Math.random), m = C.MANAGERS[id];
        const own = P.mgrs[id];
        if (own) own.d = (own.d || 0) + 1; else { P.mgrs[id] = { lv: 1, d: 0, asc: m.r }; if (!P.mgr) P.mgr = { id, lv: 1 }; }
        got.push(id); best = Math.max(best, m.r);
      }
      A.sfx.roll(best + 1); save(); refreshAll(); draw(); revealMgrs(got);
    };
    $('#mRoll').onclick = () => roll(1, 5);
    $('#mRoll10').onclick = () => roll(10, 45);
    $('#mAll').onclick = () => { let n = 0; for (const id of ids) { const o = P.mgrs[id]; if (!o) continue; while (o.lv < mgrMax(id) && o.d >= C.mgrDupesNeeded(o.lv)) { o.d -= C.mgrDupesNeeded(o.lv); o.lv++; n++; } if (P.mgr && P.mgr.id === id) P.mgr.lv = o.lv; } if (n) { A.sfx.upgrade(); burstFx('#ffd23f'); toast(`${n} Level-Ups durch Mergen!`, ICON.heart); } save(); refreshAll(); draw(); };
    $$('[data-m]').forEach((b) => (b.onclick = () => mgrDetail(b.dataset.m, draw)));
  };
  draw();
}
function revealMgrs(ids) {
  const box = document.createElement('div'); box.className = 'reveal';
  box.innerHTML = `<div class="rv">${ids.map((id, k) => { const m = C.MANAGERS[id]; return `<div class="rvc" style="--rc:${RC(m.r)};animation-delay:${k * 0.08}s"><div class="mp">${portrait(id)}</div><b>${esc(m.name)}</b><small>${C.RARITIES[m.r].name}</small></div>`; }).join('')}</div><button class="btn wide" id="rvOk">Weiter</button>`;
  document.body.appendChild(box);
  box.querySelector('#rvOk').onclick = () => { A.sfx.click(); box.remove(); };
}
function mgrDetail(id, back) {
  const m = C.MANAGERS[id], own = P.mgrs[id];
  if (!own) return toast('Noch nicht gefunden.');
  const mx = mgrMax(id), maxed = own.lv >= mx, top = own.asc >= 7;
  const st = C.managerStats(id, own.lv, own.asc);
  const nx = maxed ? (top ? st : C.managerStats(id, own.lv, own.asc + 1)) : C.managerStats(id, own.lv + 1, own.asc);
  const need = maxed ? C.mgrAscendNeed(own.asc) : C.mgrDupesNeeded(own.lv), col = RC(own.asc);
  pb().innerHTML = `<div class="center"><div class="mbig" style="--rc:${col}">${portrait(id)}</div><h3 style="margin:8px 0 2px">${esc(m.name)}</h3><div class="muted">„${esc(m.quote)}“</div>
    <span class="rar" style="--rc:${col};margin-top:6px">${C.RARITIES[own.asc].name} · Lv ${own.lv}/${mx}</span>
    <div class="cmp" style="grid-template-columns:1fr auto auto">${['atk', 'hp', 'def'].map((k) => `<div class="k" style="text-align:left">${C.STAT_NAMES[k]}</div><b>+${String(st[k]).replace('.', ',')} %</b><span class="up">${top && maxed ? '' : '+' + String(+(nx[k] - st[k]).toFixed(1)).replace('.', ',') + ' %'}</span>`).join('')}</div>
    <div class="card" style="text-align:left"><div class="row" style="justify-content:space-between"><b>${maxed ? (top ? 'Höchste Stufe erreicht!' : 'Aufstieg zu ' + C.RARITIES[own.asc + 1].name) : 'Mergen zu Level ' + (own.lv + 1)}</b><span class="muted">${own.d}/${need} Duplikate</span></div>
      <div class="bar" style="margin:8px 0"><i style="width:${Math.min(100, (own.d / need) * 100)}%;background:${col}"></i></div>
      ${top && maxed ? '' : maxed ? `<button class="btn gold wide" id="asc" ${own.d < need || P.hearts < C.MGR_ASC_HEARTS ? 'disabled' : ''}>Aufsteigen · ${ICON.heart} ${C.MGR_ASC_HEARTS}</button>` : `<button class="btn green wide" id="merge" ${own.d < need ? 'disabled' : ''}>Mergen</button>`}</div>
    <div class="grid2" style="margin-top:12px"><button class="btn dark" id="bk">Zurück</button><button class="btn ${P.mgr && P.mgr.id === id ? 'dark' : 'green'}" id="eq">${P.mgr && P.mgr.id === id ? 'Ausgerüstet ✓' : 'Ausrüsten'}</button></div></div>`;
  $('#bk').onclick = back;
  $('#eq').onclick = () => { P.mgr = { id, lv: own.lv }; save(); refreshAll(); mgrDetail(id, back); };
  const mg = $('#merge'); if (mg) mg.onclick = () => { if (own.d < need) return; own.d -= need; own.lv++; if (P.mgr && P.mgr.id === id) P.mgr.lv = own.lv; A.sfx.upgrade(); burstFx(col); toast(`${m.name} ist jetzt Level ${own.lv}!`, ICON.heart); save(); refreshAll(); mgrDetail(id, back); };
  const as = $('#asc'); if (as) as.onclick = () => { if (own.d < need || P.hearts < C.MGR_ASC_HEARTS) return; own.d -= need; P.hearts -= C.MGR_ASC_HEARTS; own.asc++; A.sfx.roll(Math.min(7, own.asc + 1)); burstFx(RC(own.asc)); toast(`AUFSTIEG! ${m.name} ist jetzt ${C.RARITIES[own.asc].name}!`, ICON.heart); save(); refreshAll(); mgrDetail(id, back); };
}
function burstFx(col) {
  const f = document.createElement('div'); f.className = 'burstfx'; f.style.setProperty('--rc', col); document.body.appendChild(f); setTimeout(() => f.remove(), 900);
}

/* ---------------- Maskottchen ---------------- */
function pets() {
  sheet('Maskottchen', '', { head: `<span class="pill">${ICON.can}<b id="cN"></b></span>` });
  const draw = () => {
    $('#cN').textContent = fmt(P.cans);
    const slots = C.petSlots(P), W = C.wrestlerOf(P);
    const fam = {}; P.pets.forEach((p) => { if (p && C.PETS[p.id]) fam[C.PETS[p.id].fam] = (fam[C.PETS[p.id].fam] || 0) + 1; });
    const famTxt = Object.entries(fam).filter(([, n]) => n >= 2).map(([f, n]) => `${C.PET_FAM[f]} ×${n}: +${3 * n} ATK`).join(' · ');
    pb().innerHTML = `<div class="sec">Am Ring · ${slots}/3 Plätze</div>
    <div class="petring">${[0, 1, 2].map((i) => i < slots ? `<button class="pslot" data-un="${i}">${P.pets[i] ? `<div class="pp">${petSvg(P.pets[i].id)}</div><small class="stars">${'★'.repeat(P.pets[i].star || 1)}</small>` : '<div class="plus">＋</div>'}</button>` : `<div class="pslot lock"><div class="plus">🔒</div><small>${['', 'Seltener', 'Legendärer'][i]} Wrestler</small></div>`).join('')}</div>
    <p class="muted center" style="font-size:12px">${W.name} hat ${slots} ${slots > 1 ? 'Plätze' : 'Platz'}. Seltenere Wrestler bringen mehr Plätze. ${famTxt ? '<br><b style="color:#2ee59d">Familien-Bonus: ' + famTxt + '</b>' : 'Zwei aus derselben Familie geben Bonus-Angriff.'}</p>
    <div class="sec">Sammlung</div>
    <div class="grid3">${Object.keys(C.PETS).map((id) => { const pd = C.PETS[id], b = P.petBox[id]; const col = RC(pd.r); const can = b && b.n >= 3 && b.star < C.PET_STAR_MAX;
      return `<button class="mcard ${b ? '' : 'locked'}" data-p="${id}" style="--rc:${col}">${can ? '<span class="dotn">!</span>' : ''}<div class="mp pet">${petSvg(id)}</div><b>${b ? esc(pd.name) : '???'}</b><small>${b ? '★'.repeat(b.star) + ' · ' + b.n + '×' : C.RARITIES[pd.r].name}</small></button>`; }).join('')}</div>
    <div class="card" style="margin-top:12px"><div class="muted" style="font-size:12px;margin-bottom:8px">CHANCEN: ${C.PET_ODDS.map((o, i) => C.RARITIES[i].name + ' ' + o + ' %').join(' · ')}</div>
      <div class="grid2"><button class="btn" id="pRoll">Anlocken · ${ICON.can} 1</button><button class="btn gold" id="pRoll10">10× · ${ICON.can} 9</button></div>
      <button class="btn blue wide" id="craft" style="margin-top:8px">Crafting: 3 → 1 seltener</button>
      <p class="muted" style="font-size:12px;margin:8px 0 0">Mergen: 3 gleiche = 1 Stern mehr (max. ${C.PET_STAR_MAX} ★, je Stern +35 % Schaden).</p></div>`;
    const roll = (n, cost) => {
      if (P.cans < cost) return toast('Nicht genug Futterdosen. Gibt es im Leiter-Match, Glücksrad und Shop.', ICON.can);
      P.cans -= cost; const got = []; let best = 0;
      for (let k = 0; k < n; k++) { const id = C.rollPet(Math.random); const b = P.petBox[id] || (P.petBox[id] = { n: 0, star: 1 }); b.n++; got.push(id); best = Math.max(best, C.PETS[id].r); autoPlace(id); }
      A.sfx.roll(best + 1); save(); refreshAll(); draw(); revealPets(got);
    };
    $('#pRoll').onclick = () => roll(1, 1);
    $('#pRoll10').onclick = () => roll(10, 9);
    $('#craft').onclick = () => craftSheet(draw);
    $$('[data-p]').forEach((b) => (b.onclick = () => petDetail(b.dataset.p, draw)));
    $$('[data-un]').forEach((b) => (b.onclick = () => { const i = +b.dataset.un; if (P.pets[i]) petDetail(P.pets[i].id, draw); }));
  };
  draw();
}
function autoPlace(id) {
  const slots = C.petSlots(P); P.pets = P.pets.filter(Boolean);
  if (P.pets.length < slots && !P.pets.some((p) => p.id === id)) P.pets.push({ id, star: P.petBox[id].star });
}
function revealPets(ids) {
  const box = document.createElement('div'); box.className = 'reveal';
  box.innerHTML = `<div class="rv">${ids.map((id, k) => { const pd = C.PETS[id]; return `<div class="rvc" style="--rc:${RC(pd.r)};animation-delay:${k * 0.08}s"><div class="mp pet">${petSvg(id)}</div><b>${esc(pd.name)}</b><small>${C.RARITIES[pd.r].name}</small></div>`; }).join('')}</div><button class="btn wide" id="rvOk">Weiter</button>`;
  document.body.appendChild(box);
  box.querySelector('#rvOk').onclick = () => { A.sfx.click(); box.remove(); };
}
function craftSheet(back) {
  // pro Seltenheit: wie viele übrige Exemplare (über dem 1. Exemplar) stehen zur Verfügung?
  const spare = (r) => Object.keys(C.PETS).filter((k) => C.PETS[k].r === r).reduce((a, k) => a + Math.max(0, ((P.petBox[k] || {}).n || 0) - 1), 0);
  pb().innerHTML = `<p class="muted center">Wirf 3 doppelte Maskottchen derselben Seltenheit zusammen und erhalte ein zufälliges der nächsthöheren Seltenheit.</p>
    ${[0, 1, 2].map((r) => `<div class="li"><div class="ic" style="color:${RC(r)}">★</div><div class="t"><b>3 × ${C.RARITIES[r].name} → 1 × ${C.RARITIES[r + 1].name}</b><span>Doppelte übrig: ${spare(r)}</span></div><button class="btn blue" data-cr="${r}" ${spare(r) < 3 ? 'disabled' : ''}>Craften</button></div>`).join('')}
    <button class="btn dark wide" id="bk" style="margin-top:10px">Zurück</button>`;
  $('#bk').onclick = back;
  $$('[data-cr]').forEach((b) => (b.onclick = () => {
    const r = +b.dataset.cr; if (spare(r) < 3) return;
    let left = 3;
    const ids = Object.keys(C.PETS).filter((k) => C.PETS[k].r === r).sort((a, b2) => ((P.petBox[b2] || {}).n || 0) - ((P.petBox[a] || {}).n || 0));
    for (const k of ids) { while (left > 0 && P.petBox[k] && P.petBox[k].n > 1) { P.petBox[k].n--; left--; } }
    const id = C.craftPet(r, Math.random); const bx = P.petBox[id] || (P.petBox[id] = { n: 0, star: 1 }); bx.n++; autoPlace(id);
    A.sfx.roll(r + 2); save(); refreshAll(); revealPets([id]); craftSheet(back);
  }));
}
function petDetail(id, back) {
  const pd = C.PETS[id], b = P.petBox[id];
  if (!b) return toast('Noch nicht angelockt.');
  const eq = P.pets.some((p) => p && p.id === id), slots = C.petSlots(P), col = RC(pd.r);
  const dmg = Math.round(pd.dmg * 100 * (1 + (b.star - 1) * 0.35)), dmgN = Math.round(pd.dmg * 100 * (1 + b.star * 0.35));
  const canMerge = b.n >= 3 && b.star < C.PET_STAR_MAX;
  pb().innerHTML = `<div class="center"><div class="mbig pet" style="--rc:${col}">${petSvg(id)}</div><h3 style="margin:6px 0 2px">${esc(pd.name)} <small class="stars">${'★'.repeat(b.star)}</small></h3><div class="muted">${esc(pd.kind)} · ${C.PET_FAM[pd.fam]} · ${C.RARITIES[pd.r].name}</div>
    <div class="cmp" style="grid-template-columns:1fr auto"><div class="k" style="text-align:left">Spezialangriff</div><b>${esc(pd.atk)}</b><div class="k" style="text-align:left">Schaden</div><b>${dmg} % deines ATK</b><div class="k" style="text-align:left">Alle</div><b>${pd.int.toFixed(1).replace('.', ',')} s</b></div>
    <div class="card" style="text-align:left"><div class="row" style="justify-content:space-between"><b>${b.star >= C.PET_STAR_MAX ? 'Maximale Sterne!' : 'Mergen zu ' + (b.star + 1) + ' ★ (' + dmgN + ' %)'}</b><span class="muted">${b.n}/3</span></div>
      <div class="bar" style="margin:8px 0"><i style="width:${Math.min(100, (b.n / 3) * 100)}%;background:${col}"></i></div>
      ${b.star >= C.PET_STAR_MAX ? '' : `<button class="btn green wide" id="merge" ${canMerge ? '' : 'disabled'}>Mergen (3 → 1)</button>`}</div>
    <div class="grid2" style="margin-top:10px"><button class="btn dark" id="bk">Zurück</button><button class="btn ${eq ? 'dark' : 'green'}" id="eq">${eq ? 'Ablegen' : 'An den Ring'}</button></div></div>`;
  $('#bk').onclick = back;
  $('#eq').onclick = () => {
    if (eq) P.pets = P.pets.filter((p) => !p || p.id !== id);
    else { P.pets = P.pets.filter(Boolean); if (P.pets.length >= slots) { toast('Alle Plätze belegt. Lege erst eins ab.'); return; } P.pets.push({ id, star: b.star }); }
    save(); refreshAll(); petDetail(id, back);
  };
  const mg = $('#merge'); if (mg) mg.onclick = () => { if (!canMerge) return; b.n -= 2; b.star++; P.pets.forEach((p) => { if (p && p.id === id) p.star = b.star; }); A.sfx.upgrade(); burstFx(col); toast(`${pd.name} ist jetzt ${b.star} ★!`); save(); refreshAll(); petDetail(id, back); };
}

/* ---------------- Menü & Profil ---------------- */
function menu() {
  const s = sheet('Menü', `
    <div class="li"><div class="ic">🎵</div><div class="t"><b>Musik</b><span>Entspannter Lo-Fi-Beat</span></div><button class="btn ${P.music === false ? 'dark' : 'green'}" id="mu">${P.music === false ? 'Aus' : 'An'}</button></div>
    <div class="li"><div class="ic">🔔</div><div class="t"><b>Sounds</b><span>Glocke, Treffer, Publikum</span></div><button class="btn ${P.sfx === false ? 'dark' : 'green'}" id="sx">${P.sfx === false ? 'Aus' : 'An'}</button></div>
    <div class="li"><div class="ic">${ICON.protein}</div><div class="t"><b>Training</b><span>Dauerhaft stärker mit Protein</span></div><button class="btn blue" id="tr">Öffnen</button></div>
    <div class="li"><div class="ic">${ICON.wheel}</div><div class="t"><b>Glücksrad</b><span>Einmal am Tag gratis</span></div><button class="btn" id="wh">Drehen</button></div>
    <div class="li"><div class="ic">✏️</div><div class="t"><b>Name & Aussehen</b><span>${esc(P.name)}</span></div><button class="btn dark" id="nm">Ändern</button></div>
    <div class="li"><div class="ic">🔑</div><div class="t"><b>Spielstand-Code</b><span>Damit holst du deinen Spielstand auf ein anderes Gerät</span></div><button class="btn dark" id="code">Zeigen</button></div>
    <div class="li"><div class="ic">📲</div><div class="t"><b>Spielstand laden</b><span>Code von einem anderen Gerät eingeben</span></div><button class="btn dark" id="load">Laden</button></div>
    <p class="muted center" style="margin-top:12px">Ring Legends Idle · Lewolux Studio<br>${net.online ? '🟢 Online' : '⚪ Offline'}</p>`);
  $('#mu', s).onclick = () => { P.music = P.music === false; A.setMusic(P.music !== false); save(); menu(); };
  $('#sx', s).onclick = () => { P.sfx = P.sfx === false; A.setSfx(P.sfx !== false); save(); menu(); };
  $('#tr', s).onclick = () => train();
  $('#wh', s).onclick = () => wheel();
  $('#nm', s).onclick = () => nameSheet(false);
  $('#code', s).onclick = () => sheet('Spielstand-Code', `<p class="center">Gib diesen Code niemandem weiter. Damit kann man deinen Spielstand laden.</p><input class="txt" readonly value="${esc(net.token || 'noch nicht verbunden')}" style="font-size:13px"><button class="btn wide" style="margin-top:10px" id="cp">Kopieren</button>`, { center: true }) && ($('#cp').onclick = () => { try { navigator.clipboard.writeText(net.token); toast('Kopiert'); } catch (e) {} });
  $('#load', s).onclick = () => {
    sheet('Spielstand laden', `<p class="center muted">Dein aktueller Spielstand auf diesem Gerät wird ersetzt.</p><input class="txt" id="tk" placeholder="Code einfügen"><button class="btn wide" style="margin-top:10px" id="go">Laden</button>`, { center: true });
    $('#go').onclick = async () => {
      const tk = $('#tk').value.trim(); if (tk.length < 20) return toast('Code zu kurz.');
      const old = net.token; net.token = tk;
      const r = await net.call('/load');
      if (r.ok && r.state) { localStorage.setItem('rli.token', tk); setP(r.state); toast('Spielstand geladen!'); close(); location.reload(); }
      else { net.token = old; toast('Code ungültig.'); }
    };
  };
}
function wrestler(sel) {
  const ids = Object.keys(C.WRESTLERS);
  const cur = sel && C.WRESTLERS[sel] ? sel : (C.WRESTLERS[P.wr] ? P.wr : 'rookie');
  const W = C.WRESTLERS[cur], col = C.RARITIES[W.r].color, own = !!P.wrs[cur], st = C.playerStats(P);
  const chips = C.wrestlerBonusText(W).map(([i, t]) => [i, t.replace('.', ',')]);
  sheet('Wrestler', `<div class="wr-top">
      <div class="wr-big" style="--rc:${col}">${wrImg(cur)}</div>
      <span class="rar" style="--rc:${col}">${C.RARITIES[W.r].name}</span>
      <div class="wr-name"><b>${esc(cur === P.wr || !own ? (cur === P.wr ? P.name : W.name) : W.name)}</b>${cur === P.wr ? '<button class="btn sm dark" id="wrRen">Name ändern</button>' : ''}</div>
      <div class="muted wr-tag">${esc(W.name)} · „${esc(W.tag)}“</div>
    </div>
    <div class="card wr-stats"><div>${ICON.trophy}<span><small>Deine Kraft</small><b>${fmt(C.power(st))}</b></span></div><div><small>Training-Plätze</small><b>${C.WORK_SLOTS_BY_R[W.r]}</b></div><div><small>Maskottchen-Plätze</small><b>${C.PET_SLOTS_BY_R[W.r]}</b></div></div>
    <div class="card"><div class="sec" style="margin:0 0 8px">Spezial-Boni</div><div class="wr-chips">${chips.length ? chips.map(([i, t]) => `<span class="chip">${ICON[i] || ''}${t}</span>`).join('') : '<span class="muted">Keine – kauf dir einen stärkeren Wrestler!</span>'}</div></div>
    <div class="wr-act">${cur === P.wr ? '<button class="btn wide dark" disabled>Aktiv im Ring</button>' : own ? `<button class="btn wide" id="wrSel">Auswählen</button>` : `<button class="btn wide gold" id="wrBuy" ${P.gems < W.price ? 'disabled' : ''}>Freischalten · ${ICON.gem} ${fmt(W.price)}</button>`}</div>
    <div class="wr-grid">${ids.map((id) => { const w = C.WRESTLERS[id], c = C.RARITIES[w.r].color, o = !!P.wrs[id];
      return `<button class="wr-cell ${id === cur ? 'on' : ''} ${o ? '' : 'locked'}" data-wr="${id}" style="--rc:${c}"><div class="wr-p">${wrImg(id)}</div><small style="color:${c}">${C.RARITIES[w.r].name}</small><b>${id === P.wr ? '✓ Aktiv' : o ? 'Besitzt' : `${ICON.gem}${fmt(w.price)}`}</b></button>`; }).join('')}</div>
    <button class="btn wide dark" id="wrProf" style="margin-top:12px">Karriere & Statistik</button>`, { cls: 'wr-sheet' });
  const s = openSheet.el;
  s.querySelectorAll('[data-wr]').forEach((b) => (b.onclick = () => { A.sfx.click(); wrestler(b.dataset.wr); }));
  const g = (q) => s.querySelector(q);
  if (g('#wrRen')) g('#wrRen').onclick = () => nameSheet(false);
  if (g('#wrProf')) g('#wrProf').onclick = () => profile();
  const trimPets = () => { P.pets = P.pets.filter(Boolean).slice(0, C.petSlots(P)); };
  if (g('#wrSel')) g('#wrSel').onclick = () => { P.wr = cur; trimPets(); save(); A.sfx.upgrade(); refreshAll(); toast(`${esc(W.name)} steigt in den Ring!`); wrestler(cur); };
  if (g('#wrBuy')) g('#wrBuy').onclick = () => {
    if (P.gems < W.price || P.wrs[cur]) return;
    P.gems -= W.price; P.wrs[cur] = 1; P.wr = cur; trimPets(); save(); A.sfx.roll(Math.min(7, W.r + 2)); refreshAll();
    toast(`Neu: ${esc(W.name)}!`, ICON.gem); wrestler(cur);
  };
}
function profile() {
  const st = C.playerStats(P);
  sheet(esc(P.name), `<div class="center"><div class="big-n">${fmt(C.power(st))}</div><div class="muted">Kampfkraft</div></div>
    <div class="grid3" style="margin-top:12px">${[['Siege', P.wins], ['Niederlagen', P.losses], ['Titel', P.titles], ['Koffer geöffnet', P.rolls], ['Ruhm', P.fame], ['Trophäen', P.trophies]].map(([k, v]) => `<div class="card center"><b>${fmt(v)}</b><div class="muted" style="font-size:11px">${k}</div></div>`).join('')}</div>
    <div class="sec">Karriere</div>${C.PROMOS.map((p, i) => `<div class="li ${i === P.promo ? 'me' : ''}"><span class="rank ${i < P.promo || P.loop ? 'g' : ''}">${i + 1}</span><div class="t"><b>${esc(p.name)}</b><span>Champion: ${esc(p.champ)}</span></div><b>${i < P.promo || P.loop ? '🏆' : i === P.promo ? P.idx + '/' + C.PER_PROMO : '🔒'}</b></div>`).join('')}
    ${P.stableName ? `<p class="muted center">Stable: <b style="color:#fff">${esc(P.stableName)}</b></p>` : ''}`);
}

/* ---------------- Controller ---------------- */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { const rv = document.querySelector('.reveal'); if (rv) { rv.remove(); return; } if (openSheet && openSheet.el.querySelector('[data-close]')) { A.sfx.click(); close(); } }
  if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'nm') { const b = document.querySelector('#nmok'); if (b) b.click(); }
});
export function initPad() {
  const go = () => {
    const LX = window.LXPAD; if (!LX) return;
    LX.root = () => (openSheet ? openSheet.el : null);
    LX.back = () => { if (openSheet && openSheet.el.querySelector('[data-close]')) { close(); return true; } return false; };
  };
  if (window.LXPAD) go(); else setTimeout(go, 1500);
}
