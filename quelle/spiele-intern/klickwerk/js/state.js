// Klickwerk – Spielstand, Fortschritt, Belohnungen
import { SETS, SET, SERIES } from './sets.js';
import { COUNTS } from './counts.js';

const KEY = 'klickwerk-v1';
export const P = load();
function fresh() {
  return { v: 1, name: 'Baumeister', av: 0, lvl: 1, xp: 0, coins: 120, career: 0, owned: {}, done: {}, build: null, display: null,
    stats: { parts: 0, sets: 0, time: 0 }, daily: {}, spinAt: 0, login: { day: 0, last: '' }, puzzle: { n: 0, pieces: 0, done: 0 },
    pass: { season: seasonId(), stars: 0, got: [] }, week: { id: weekId(), n: 0, got: false }, seriesGot: {}, ach: {},
    set: { sfx: true, music: true, easy: false }, creations: [], seen: {}, masterGot: {}, mat: null, matsGot: [] };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(fresh(), s); } catch (e) { /* */ }
  return fresh();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* */ } }
export function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
export function weekId() { const d = new Date(); const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor((t / 864e5 + 3) / 7); }
export function seasonId() { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); }
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export const parts = (id) => (COUNTS[id] ? COUNTS[id][0] : 50);
export const rarity = (id) => { const n = parts(id); return n >= 900 ? 'UR' : n >= 450 ? 'SSR' : n >= 180 ? 'SR' : 'R'; };
export const price = (id) => Math.round((parts(id) * 1.25 + 30) / 5) * 5;
export const rewardCoins = (id) => Math.round(parts(id) * 0.55 + 15);
export const xpNeed = (l) => 120 + (l - 1) * 90;

/* Karriere: alle normalen Sets nach Größe, kleine zuerst (Serien gemischt) */
export const CAREER = SETS.filter((s) => !s.edition && !s.master).slice().sort((a, b) => (parts(a.id) + (hash(a.id) % 40)) - (parts(b.id) + (hash(b.id) % 40))).map((s) => s.id);
export const SERIES_LVL = { kueste: 1, newyork: 1, winter: 1, hof: 2, zimmer: 2, autos: 3, garten: 3, bahn: 4, burg: 5, weltraum: 6, meer: 7, dinos: 8, welt: 9, anime: 3, editionen: 99 };
export const seriesOpen = (sid) => P.lvl >= (SERIES_LVL[sid] || 1);
export const nextCareer = () => CAREER[Math.min(P.career, CAREER.length - 1)];

export function addCoins(n) { P.coins = Math.max(0, P.coins + n); save(); }
/** XP gutschreiben, gibt erreichte Level zurück */
export function addXp(n) {
  P.xp += n; const ups = [];
  while (P.xp >= xpNeed(P.lvl)) { P.xp -= xpNeed(P.lvl); P.lvl++; ups.push(P.lvl); P.coins += 50 + P.lvl * 10; }
  save(); return ups;
}
/** Set fertig gebaut → Belohnungen */
export function finishSet(id, secs) {
  const n = parts(id), first = !P.done[id];
  P.done[id] = (P.done[id] || 0) + 1; delete P.owned[id];
  if (P.build && P.build.id === id) P.build = null;
  if (CAREER[P.career] === id) P.career++;
  P.stats.sets++; P.stats.time += secs || 0;
  const coins = first ? rewardCoins(id) : Math.round(rewardCoins(id) * 0.25);
  const xp = first ? n : Math.round(n * 0.3);
  P.coins += coins;
  const stars = Math.max(1, Math.round(n / 60));
  passStars(stars);
  // Puzzle-Teil
  const piece = first || Math.random() < 0.35 ? 1 : 0; P.puzzle.pieces = Math.min(9, P.puzzle.pieces + piece);
  // Wochen-Aufgabe
  const wk = weekTask(); if (wk && SET[id].s === wk.series && P.week.n < wk.need) P.week.n++;
  if (!P.display || first) P.display = id;
  const ups = addXp(xp);
  save();
  return { coins, xp, stars, piece, ups, first };
}
export function partPlaced(n = 1) { P.stats.parts += n; }

/* ---------- Bau-Pass (kostenlos) ---------- */
export const PASS_STEP = 6;
export const PASS = Array.from({ length: 30 }, (_, i) => {
  const l = i + 1;
  if (l % 10 === 0) return { l, t: 'set', id: ['gold-portland', 'silber-rakete', 'gold-eiffel'][l / 10 - 1], txt: 'Sonder-Edition' };
  if (l % 5 === 0) return { l, t: 'puzzle', n: 2, txt: '2 Puzzleteile' };
  if (l % 3 === 0) return { l, t: 'spin', txt: 'Gratis-Dreh' };
  return { l, t: 'coins', n: 40 + l * 12, txt: (40 + l * 12) + ' Münzen' };
});
export function passStars(n) {
  if (P.pass.season !== seasonId()) P.pass = { season: seasonId(), stars: 0, got: [] };
  P.pass.stars += n;
}
export const passLevel = () => Math.min(PASS.length, Math.floor(P.pass.stars / PASS_STEP));
export function claimPass(l) {
  const r = PASS[l - 1]; if (!r || P.pass.got.includes(l) || passLevel() < l) return null;
  P.pass.got.push(l); grant(r); save(); return r;
}
export function grant(r) {
  if (r.t === 'coins') P.coins += r.n;
  else if (r.t === 'puzzle') P.puzzle.pieces = Math.min(9, P.puzzle.pieces + r.n);
  else if (r.t === 'spin') P.spinAt = 0;
  else if (r.t === 'set') { if (!P.done[r.id]) P.owned[r.id] = 1; }
  else if (r.t === 'xp') addXp(r.n);
}

/* ---------- Tägliches Gratis-Set ---------- */
export function dailyFree() {
  const d = today();
  if (P.daily.d !== d) {
    const pool = SETS.filter((s) => !s.edition && !s.master && parts(s.id) < 260 && !P.done[s.id] && !P.owned[s.id]);
    const src = pool.length ? pool : SETS.filter((s) => !s.edition && !s.master);
    P.daily = { d, id: src[hash(d) % src.length].id, got: false }; save();
  }
  return P.daily;
}
export function claimDaily() { const d = dailyFree(); if (d.got) return null; d.got = true; P.owned[d.id] = 1; save(); return d.id; }

/* ---------- 7-Tage-Login ---------- */
export const LOGIN = [
  { t: 'coins', n: 60, txt: '60' }, { t: 'coins', n: 100, txt: '100' }, { t: 'puzzle', n: 2, txt: '2 Puzzleteile' }, { t: 'coins', n: 150, txt: '150' },
  { t: 'spin', txt: 'Gratis-Dreh' }, { t: 'coins', n: 250, txt: '250' }, { t: 'set', id: 'winter-muehle', txt: 'Winter-Mühle' },
];
export function loginState() {
  const d = today();
  const can = P.login.last !== d;
  return { day: P.login.day % 7, can };
}
export function claimLogin() {
  const st = loginState(); if (!st.can) return null;
  const r = LOGIN[st.day]; grant(r); P.login.day++; P.login.last = today(); save(); return r;
}

/* ---------- Glücksrad ---------- */
export const SPIN_COOLDOWN = 4 * 3600e3;
export const WHEEL = [
  { t: 'coins', n: 50, txt: '50', w: 22, c: '#f8c81c' }, { t: 'puzzle', n: 1, txt: '1 Puzzle', w: 14, c: '#a5c93a' },
  { t: 'coins', n: 100, txt: '100', w: 18, c: '#f47b20' }, { t: 'xp', n: 150, txt: '150 EP', w: 14, c: '#3aa6dd' },
  { t: 'coins', n: 200, txt: '200', w: 10, c: '#d0281e' }, { t: 'puzzle', n: 2, txt: '2 Puzzle', w: 8, c: '#2b8a3e' },
  { t: 'joker', txt: 'Set!', w: 8, c: '#6c3d99' }, { t: 'coins', n: 500, txt: '500', w: 3, c: '#d9a72e' },
];
export const spinReady = () => Date.now() - P.spinAt >= SPIN_COOLDOWN;
export function spin() {
  if (!spinReady()) return null;
  const tot = WHEEL.reduce((a, b) => a + b.w, 0); let r = Math.random() * tot, i = 0;
  for (; i < WHEEL.length; i++) { r -= WHEEL[i].w; if (r <= 0) break; }
  i = Math.min(i, WHEEL.length - 1);
  const w = WHEEL[i]; P.spinAt = Date.now();
  let setId = null;
  if (w.t === 'joker') { const pool = SETS.filter((s) => !s.edition && !s.master && !P.done[s.id] && !P.owned[s.id] && parts(s.id) < 300); setId = pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null; if (setId) P.owned[setId] = 1; else P.coins += 300; }
  else grant(w);
  save();
  return { i, w, setId };
}

/* ---------- Puzzle-Event ---------- */
export const PUZZLES = ['gold-holstentor', 'schnee-burgturm', 'gold-eiffel', 'neon-ufo', 'gold-portland'];
export const puzzleReward = () => PUZZLES[P.puzzle.n % PUZZLES.length];
export function claimPuzzle() { if (P.puzzle.pieces < 9) return null; const id = puzzleReward(); P.puzzle.pieces = 0; P.puzzle.n++; if (!P.done[id]) P.owned[id] = 1; P.coins += 200; save(); return id; }

/* ---------- Wochen-Event ---------- */
const WEEK_SERIES = ['burg', 'kueste', 'hof', 'autos', 'garten', 'bahn', 'zimmer', 'weltraum', 'meer', 'dinos', 'newyork', 'welt', 'winter', 'anime'];
export function weekTask() {
  const id = weekId();
  if (P.week.id !== id) P.week = { id, n: 0, got: false };
  let s = WEEK_SERIES[id % WEEK_SERIES.length];
  if (new Date().getMonth() === 11) s = 'winter';
  const sr = SERIES.find((x) => x.id === s);
  const left = 7 - ((new Date().getDay() + 6) % 7);
  return { series: s, name: sr ? sr.n : s, need: 3, n: P.week.n, got: P.week.got, days: left };
}
export function claimWeek() { const w = weekTask(); if (w.got || w.n < w.need) return null; P.week.got = true; P.coins += 400; P.puzzle.pieces = Math.min(9, P.puzzle.pieces + 3); save(); return true; }

/* ---------- Serien-Belohnung ---------- */
export function seriesProgress(sid) { const s = SERIES.find((x) => x.id === sid); const n = s.sets.filter((x) => P.done[x.id]).length; return { n, of: s.sets.length }; }
export function claimSeries(sid) { const pr = seriesProgress(sid); if (pr.n < pr.of || P.seriesGot[sid]) return null; P.seriesGot[sid] = 1; P.coins += 500; addXp(400); save(); return true; }

/* ---------- Master-Sets: alle Sets einer Serie gebaut → großes Bauprojekt als Geschenk ---------- */
export const masterOf = (sid) => { const s = SERIES.find((x) => x.id === sid); return s && s.master ? s.master : null; };
export const masterUnlocked = (sid) => !!(P.masterGot && P.masterGot[sid]);
/** Serien, deren Master-Geschenk bereitliegt (alle Sets gebaut, noch nicht geöffnet) */
export function masterPending() { return SERIES.filter((s) => s.master && !masterUnlocked(s.id) && s.sets.every((x) => P.done[x.id])).map((s) => s.id); }
export function claimMaster(sid) {
  if (!masterPending().includes(sid)) return null;
  P.masterGot = P.masterGot || {}; P.masterGot[sid] = 1;
  const id = masterOf(sid); if (!P.done[id]) P.owned[id] = 1;
  save(); return id;
}

/* ---------- Erfolge ---------- */
export const ACH = [
  { id: 'p100', n: 'Erste 100 Steine', d: '100 Teile eingesetzt', ok: () => P.stats.parts >= 100, r: 50 },
  { id: 'p1000', n: 'Steinmetz', d: '1.000 Teile eingesetzt', ok: () => P.stats.parts >= 1000, r: 150 },
  { id: 'p5000', n: 'Baumeister', d: '5.000 Teile eingesetzt', ok: () => P.stats.parts >= 5000, r: 400 },
  { id: 'p20000', n: 'Großmeister', d: '20.000 Teile eingesetzt', ok: () => P.stats.parts >= 20000, r: 1000 },
  { id: 's5', n: 'Sammler', d: '5 Sets gebaut', ok: () => Object.keys(P.done).length >= 5, r: 100 },
  { id: 's25', n: 'Vitrinen-Fan', d: '25 Sets gebaut', ok: () => Object.keys(P.done).length >= 25, r: 300 },
  { id: 's60', n: 'Museumsdirektor', d: '60 Sets gebaut', ok: () => Object.keys(P.done).length >= 60, r: 800 },
  { id: 'big', n: 'Meisterwerk', d: 'Ein Set mit 900+ Teilen gebaut', ok: () => Object.keys(P.done).some((id) => parts(id) >= 900), r: 500 },
  { id: 'ser', n: 'Komplett!', d: 'Eine Serie vollständig', ok: () => SERIES.some((s) => s.id !== 'editionen' && s.sets.every((x) => P.done[x.id])), r: 300 },
  { id: 'free', n: 'Freigeist', d: 'Ein eigenes Modell gespeichert', ok: () => P.creations.length > 0, r: 100 },
];
export function claimAch(id) { const a = ACH.find((x) => x.id === id); if (!a || P.ach[id] || !a.ok()) return null; P.ach[id] = 1; P.coins += a.r; save(); return a; }
export const achOpen = () => ACH.filter((a) => !P.ach[a.id] && a.ok()).length;
