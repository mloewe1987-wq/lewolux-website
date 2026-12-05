// Ring Legends Idle – Spielregeln, Zahlen und Kampf-Simulation.
// Diese Datei nutzen Spiel UND Server (Cloudflare Worker), damit PvP-Kämpfe überall gleich ausgehen.

export const VERSION = 1;
// Stellschrauben fürs Balancing (mit tools/balance.mjs geprüft)
export const BAL = { incG: 1.225, lPerStep: 0.33, oppF: 0.95, oppMin: 0.82, titleF: 1.12, incBase: 2, kBase: 40, kG: 2.25, sellBase: 30, sellG: 1.21, winSec: 25 };

/* ---------- Zufall (deterministisch) ---------- */
export function rng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/* ---------- Seltenheiten ---------- */
export const RARITIES = [
  { id: 'common', name: 'Gewöhnlich', color: '#9AA3B5', mult: 1 },
  { id: 'rare', name: 'Selten', color: '#3B82F6', mult: 1.6 },
  { id: 'epic', name: 'Episch', color: '#9B5CF6', mult: 2.6 },
  { id: 'legendary', name: 'Legendär', color: '#F5A30B', mult: 4.2 },
  { id: 'exotic', name: 'Exotisch', color: '#EF4444', mult: 6.8 },
  { id: 'mythic', name: 'Mythisch', color: '#EC4899', mult: 11 },
  { id: 'exalted', name: 'Erhaben', color: '#06B6D4', mult: 18 },
  { id: 'cosmic', name: 'Kosmisch', color: '#7CF5C4', mult: 30 },
];

/* Koffer-Chancen in Prozent je Stützstelle (Lv 21/22 exakt wie im Vorbild). Dazwischen linear. */
const ODDS_ANCHORS = [
  [1, [85, 15, 0, 0, 0, 0, 0, 0]],
  [3, [78, 21, 1, 0, 0, 0, 0, 0]],
  [5, [70, 28, 2, 0, 0, 0, 0, 0]],
  [8, [60, 37, 2.7, 0.3, 0, 0, 0, 0]],
  [10, [52, 44, 3.5, 0.5, 0, 0, 0, 0]],
  [15, [38, 56.45, 4.5, 0.9, 0.15, 0, 0, 0]],
  [20, [29, 63.55, 5.6, 1.25, 0.5, 0.1, 0, 0]],
  [21, [26, 66, 6.0, 1.4, 0.6, 0.18, 0.02, 0]],
  [22, [22, 68, 7.0, 1.8, 0.7, 0.26, 0.04, 0]],
  [25, [16, 69, 10, 3, 1.3, 0.55, 0.15, 0]],
  [30, [10, 64, 17, 5.5, 2.3, 0.9, 0.3, 0]],
  [40, [4, 49.68, 30, 10, 4.2, 1.5, 0.6, 0.02]],
  [50, [1, 34.8, 38, 16, 6.5, 2.4, 1.1, 0.2]],
  [60, [0, 20, 42, 22, 9.5, 4, 2, 0.5]],
];
export const KOFFER_MAX = 60;
export function kofferOdds(lv) {
  lv = Math.max(1, Math.min(KOFFER_MAX, lv | 0));
  let a = ODDS_ANCHORS[0], b = ODDS_ANCHORS[ODDS_ANCHORS.length - 1];
  for (let i = 0; i < ODDS_ANCHORS.length - 1; i++) if (lv >= ODDS_ANCHORS[i][0] && lv <= ODDS_ANCHORS[i + 1][0]) { a = ODDS_ANCHORS[i]; b = ODDS_ANCHORS[i + 1]; break; }
  const t = b[0] === a[0] ? 0 : (lv - a[0]) / (b[0] - a[0]);
  const p = a[1].map((v, i) => v + (b[1][i] - v) * t);
  const s = p.reduce((x, y) => x + y, 0);
  return p.map((v) => (v / s) * 100);
}
/** Kosten für Koffer Lv -> Lv+1 (Lv 21 -> 22 ≈ 1 Mrd., wie im Vorbild 948 Mio.) */
export const kofferCost = (lv) => Math.round(BAL.kBase * Math.pow(BAL.kG, lv));

/* ---------- Ausrüstung ---------- */
// main: Hauptwert (flach), sub: Prozentwert
export const SLOTS = [
  { id: 'mask', name: 'Maske', short: 'Maske', main: ['hp', 'def'], sub: 'reg' },
  { id: 'tape', name: 'Handtape', short: 'Tape', main: ['atk'], sub: 'crt' },
  { id: 'elbow', name: 'Ellbogenschoner', short: 'Ellbogen', main: ['atk', 'def'], sub: 'cmb' },
  { id: 'knee', name: 'Knieschoner', short: 'Knie', main: ['def', 'hp'], sub: 'dge' },
  { id: 'tights', name: 'Tights', short: 'Tights', main: ['hp'], sub: 'sta' },
  { id: 'boots', name: 'Stiefel', short: 'Stiefel', main: ['hp', 'atk'], sub: 'dge' },
  { id: 'belt', name: 'Titelgürtel', short: 'Gürtel', main: ['atk', 'hp'], sub: 'crt' },
  { id: 'robe', name: 'Einlaufmantel', short: 'Mantel', main: ['hp', 'def'], sub: 'sta' },
];
export const STAT_NAMES = { hp: 'Leben', atk: 'Angriff', def: 'Verteidigung', reg: 'Regeneration', crt: 'Kritisch', cmb: 'Combo', sta: 'Ausdauer', dge: 'Ausweichen' };
export const STAT_SHORT = { hp: 'HP', atk: 'ATK', def: 'DEF', reg: 'REG', crt: 'KRT', cmb: 'CMB', sta: 'AUS', dge: 'AUSW' };
const BASE = { hp: 60, atk: 8, def: 3 };
const SUB_BASE = { reg: 0.25, crt: 0.6, cmb: 0.6, sta: 0.6, dge: 0.5 };
const PCT_CAP = { reg: 8, crt: 60, cmb: 60, sta: 80, dge: 50 };
export const GROWTH = 1.15;

// Namen pro Platz und Seltenheit
const ITEM_NAMES = {
  mask: ['Stoffmaske', 'Luchador-Maske', 'Flammenmaske', 'Goldene Maske', 'Drachenmaske', 'Phantom-Maske', 'Sternenmaske', 'Galaxie-Maske'],
  tape: ['Sporttape', 'Kämpfertape', 'Stachel-Tape', 'Champion-Tape', 'Lava-Tape', 'Blitz-Tape', 'Kristall-Tape', 'Kometen-Tape'],
  elbow: ['Schaumschoner', 'Stahlschoner', 'Hammer-Schoner', 'Titan-Schoner', 'Vulkan-Schoner', 'Donner-Schoner', 'Aurora-Schoner', 'Nebel-Schoner'],
  knee: ['Kniebandage', 'Pro-Knieschoner', 'Panzer-Knie', 'Gold-Knie', 'Magma-Knie', 'Sturm-Knie', 'Diamant-Knie', 'Sternen-Knie'],
  tights: ['Trainingstights', 'Glanz-Tights', 'Feuer-Tights', 'Legenden-Tights', 'Inferno-Tights', 'Mythos-Tights', 'Polarlicht-Tights', 'Kosmos-Tights'],
  boots: ['Ringschuhe', 'Highflyer-Stiefel', 'Stampf-Stiefel', 'Gold-Stiefel', 'Glut-Stiefel', 'Schatten-Stiefel', 'Himmels-Stiefel', 'Nova-Stiefel'],
  belt: ['Hallengürtel', 'Regionalgürtel', 'TV-Gürtel', 'Weltmeistergürtel', 'Rubin-Gürtel', 'Mythos-Gürtel', 'Kristallgürtel', 'Universum-Gürtel'],
  robe: ['Bademantel', 'Satinmantel', 'Pailletten-Mantel', 'Königsmantel', 'Flammenmantel', 'Phönix-Mantel', 'Engelsmantel', 'Galaxie-Mantel'],
};
export const itemName = (slot, r) => ITEM_NAMES[slot][r];

/** Koffer öffnen: liefert ein neues Teil. rand = Funktion () => [0,1) */
export function rollItem(lv, rand, luck = 0, lvBonus = 0) {
  const odds = kofferOdds(lv);
  if (luck > 0) { // Glück verschiebt etwas Chance von Gewöhnlich/Selten nach oben
    const move = Math.min(odds[0] + odds[1], luck);
    const take0 = Math.min(odds[0], move); odds[0] -= take0; odds[1] -= move - take0;
    const top = odds.map((v, i) => (i >= 2 ? v : 0)), ts = top.reduce((a, b) => a + b, 0) || 1;
    for (let i = 2; i < 8; i++) odds[i] += (move * top[i]) / ts;
  }
  let x = rand() * 100, r = 0;
  for (let i = 0; i < odds.length; i++) { if (x < odds[i]) { r = i; break; } x -= odds[i]; r = i; }
  while (r > 0 && odds[r] <= 0) r--;
  const slot = SLOTS[Math.floor(rand() * SLOTS.length)];
  const ilv = Math.max(1, lv + lvBonus + Math.floor(rand() * 3) - 1);
  const q = 0.85 + rand() * 0.3; // Qualität ±15 %
  return makeItem(slot.id, r, ilv, q);
}
export function makeItem(slot, r, ilv, q = 1) {
  const s = SLOTS.find((x) => x.id === slot);
  const m = RARITIES[r].mult, g = Math.pow(GROWTH, ilv - 1);
  const stats = {};
  s.main.forEach((k, i) => { stats[k] = Math.round(BASE[k] * m * g * q * (i === 0 ? 1 : 0.55)); });
  stats[s.sub] = +(SUB_BASE[s.sub] * (r + 1) * (1 + ilv / 40) * q).toFixed(2);
  return { s: slot, r, lv: ilv, q: +q.toFixed(3), st: stats };
}
export const sellValue = (it) => Math.round(BAL.sellBase * RARITIES[it.r].mult * Math.pow(BAL.sellG, it.lv));

/* ---------- Werte zusammenrechnen ---------- */
export function emptyStats() { return { hp: 0, atk: 0, def: 0, reg: 0, crt: 0, cmb: 0, sta: 0, dge: 0 }; }
export const BASE_FIGHTER = { hp: 200, atk: 18, def: 6, reg: 0, crt: 3, cmb: 2, sta: 0, dge: 2 };

/** p: Spielerzustand. Liefert Endwerte für den Kampf. */
/* ---------------- Wrestler-Auswahl (Edelsteine) ---------------- */
// r = Seltenheit (Index in RARITIES), b = Spezial-Boni (hp/atk Faktor, crt Prozentpunkte)
export const WRESTLERS = {
  rookie: { name: 'Rookie', r: 0, price: 0, b: {}, look: { skin: '#e9b68f', hair: '#1d1a17', style: 1, tights: '#334155' }, tag: 'Jeder fängt mal klein an.' },
  brecher: { name: 'Brecher', r: 0, price: 50, b: { hp: 1.1 }, look: { skin: '#8c5a36', hair: '#1d1a17', style: 0, beard: true, tights: '#b91c1c', size: 1.1 }, tag: 'Ein Kreuz wie ein Kleiderschrank.' },
  blitz: { name: 'Blitz', r: 0, price: 50, b: { crt: 2 }, look: { skin: '#f5d0b0', hair: '#f2d27a', style: 2, tights: '#2563eb', size: 0.96 }, tag: 'Schneller als der Ringrichter zählt.' },
  lucha: { name: 'Lucha', r: 1, price: 250, b: { atk: 1.1, crt: 1 }, look: { skin: '#d39a6a', hair: '#1d1a17', style: 0, mask: '#16a34a', tights: '#15803d' }, tag: 'Die Maske fällt nie.' },
  wikinger: { name: 'Wikinger', r: 1, price: 250, b: { hp: 1.2 }, look: { skin: '#f0c4a0', hair: '#c2410c', style: 3, beard: true, tights: '#6b4f2a', size: 1.14 }, tag: 'Kommt mit Fellumhang und Kampfschrei.' },
  kobra: { name: 'Kobra', r: 2, price: 600, b: { atk: 1.15, crt: 2 }, look: { skin: '#e9b68f', hair: '#111111', style: 3, tights: '#7c3aed', size: 0.94 }, tag: 'Beißt zu, wenn du blinzelst.' },
  samurai: { name: 'Samurai', r: 2, price: 600, b: { hp: 1.15, atk: 1.15 }, look: { skin: '#e2b48a', hair: '#111111', style: 4, beard: true, tights: '#1e3a8a' }, tag: 'Ruhig. Präzise. Gnadenlos.' },
  phantom: { name: 'Phantom', r: 3, price: 1500, b: { hp: 1.2, atk: 1.2, crt: 2 }, look: { skin: '#c99a76', hair: '#1d1a17', style: 0, mask: '#f1f5f9', tights: '#111827', size: 1.04 }, tag: 'Niemand hat sein Gesicht gesehen.' },
  titanin: { name: 'Titanin', r: 3, price: 1500, b: { hp: 1.3, atk: 1.15 }, look: { skin: '#d9a37a', hair: '#f472b6', style: 3, tights: '#be185d', size: 1.02 }, tag: 'Hebt Gegner wie Einkaufstüten.' },
  kaiser: { name: 'Der Kaiser', r: 4, price: 4000, b: { hp: 1.3, atk: 1.25, crt: 3 }, look: { skin: '#e9b68f', hair: '#cbd5e1', style: 1, beard: true, tights: '#ca8a04', size: 1.1 }, tag: 'Legende. Hall of Fame. Unbesiegt.' },
};
export const wrestlerOf = (p) => WRESTLERS[p && p.wr] || WRESTLERS.rookie;
export function wrestlerBonusText(w) {
  const o = [];
  if (w.b.hp) o.push(['heart', `x${w.b.hp} HP`]); if (w.b.atk) o.push(['bolt', `x${w.b.atk} ATK`]); if (w.b.crt) o.push(['fame', `+${w.b.crt}% KRT`]);
  return o;
}
export function playerStats(p) {
  const t = { ...BASE_FIGHTER };
  for (const k in p.gear || {}) { const it = p.gear[k]; if (!it) continue; for (const s in it.st) t[s] += it.st[s]; }
  const mo = p.mgr && p.mgrs && p.mgrs[p.mgr.id];
  const mg = p.mgr && MANAGERS[p.mgr.id] ? managerStats(p.mgr.id, mo ? mo.lv : p.mgr.lv, mo ? mo.asc : null) : null;
  if (mg) { t.hp *= 1 + mg.hp / 100; t.atk *= 1 + mg.atk / 100; t.def *= 1 + mg.def / 100; }
  // Training (dauerhaft, Prozent)
  const tr = p.train || {};
  t.hp *= 1 + (tr.hp || 0) * 0.02; t.atk *= 1 + (tr.atk || 0) * 0.02; t.def *= 1 + (tr.def || 0) * 0.02;
  // Skills (passiv)
  const sk = skillBonus(p.skills || {});
  t.hp *= 1 + sk.hp; t.atk *= 1 + sk.atk; t.def *= 1 + sk.def;
  for (const k of ['reg', 'crt', 'cmb', 'sta', 'dge']) t[k] += sk[k] || 0;
  // Wrestler-Spezialboni
  const wb = wrestlerOf(p).b;
  t.hp *= wb.hp || 1; t.atk *= wb.atk || 1; t.crt += wb.crt || 0;
  // Stable-Boost
  const sb = (p.stableBoost || 0);
  t.hp *= 1 + sb; t.atk *= 1 + sb;
  // Maskottchen-Passiv (+ATK pro Familie)
  t.atk += petPassive((p.pets || []).slice(0, petSlots(p)));
  for (const k in PCT_CAP) t[k] = Math.min(PCT_CAP[k], +t[k].toFixed(2));
  t.hp = Math.round(t.hp); t.atk = Math.round(t.atk); t.def = Math.round(t.def);
  return t;
}
/** Kampfkraft: eine Zahl zum Vergleichen (≈ Schaden pro Sekunde × Überlebenszeit, Wurzel). */
export function power(st) {
  const dps = st.atk * (1 + st.crt / 100 * 0.8) * (1 + st.cmb / 100) * (1 + st.sta / 100);
  const ehp = st.hp * (1 + st.def / 60) / (1 - st.dge / 100) * (1 + st.reg / 25);
  return Math.round(Math.sqrt(dps * ehp) * 2);
}
/** Vergleich: wie viel Kraft bringt ein Teil gegenüber dem angelegten? */
export function itemPowerDelta(p, it) {
  const before = power(playerStats(p));
  const g2 = { ...(p.gear || {}), [it.s]: it };
  return power(playerStats({ ...p, gear: g2 })) - before;
}

/* ---------- Skills (Wrestling-Moves) ---------- */
// tier 0..3, eff: passiver Bonus je Level, move: Chance pro Angriff einen Spezialschlag auszulösen
export const SKILLS = [
  // Gewöhnlich
  { id: 'chop', tier: 0, name: 'Knife Edge Chop', icon: '✋', eff: { atk: 0.02 }, desc: '+2 % Angriff je Level' },
  { id: 'headlock', tier: 0, name: 'Headlock', icon: '🤼', eff: { def: 0.02 }, desc: '+2 % Verteidigung je Level' },
  { id: 'cardio', tier: 0, name: 'Ring-Kondition', icon: '🫀', eff: { hp: 0.03 }, desc: '+3 % Leben je Level' },
  { id: 'jab', tier: 0, name: 'Schnelle Fäuste', icon: '👊', eff: { sta: 0.6 }, desc: '+0,6 % Ausdauer je Level' },
  { id: 'crowd', tier: 0, name: 'Publikumsliebling', icon: '📣', eff: { money: 0.04 }, desc: '+4 % Geld je Level' },
  { id: 'bump', tier: 0, name: 'Saubere Bumps', icon: '🛬', eff: { reg: 0.08 }, desc: '+0,08 % Regeneration je Level' },
  { id: 'promo', tier: 0, name: 'Mikrofon-Ansage', icon: '🎤', eff: { fame: 0.05 }, desc: '+5 % Ruhm je Level' },
  { id: 'scout', tier: 0, name: 'Gegner-Studium', icon: '🔍', eff: { crt: 0.4 }, desc: '+0,4 % Kritisch je Level' },
  // Selten
  { id: 'dropkick', tier: 1, name: 'Dropkick', icon: '🦶', move: { ch: 0.06, mul: 1.8 }, eff: { atk: 0.02 }, desc: 'Sprungtritt: 1,8× Schaden' },
  { id: 'clothes', tier: 1, name: 'Clothesline', icon: '💪', move: { ch: 0.06, mul: 2.0 }, eff: { atk: 0.02 }, desc: 'Lariat: 2× Schaden' },
  { id: 'roll', tier: 1, name: 'Ausrollen', icon: '🌀', eff: { dge: 0.5 }, desc: '+0,5 % Ausweichen je Level' },
  { id: 'chain', tier: 1, name: 'Ketten-Combo', icon: '⛓️', eff: { cmb: 0.6 }, desc: '+0,6 % Combo je Level' },
  { id: 'iron', tier: 1, name: 'Eisenkinn', icon: '🗿', eff: { hp: 0.04, def: 0.02 }, desc: '+4 % Leben, +2 % Verteidigung' },
  { id: 'merch', tier: 1, name: 'Merch-Stand', icon: '👕', eff: { money: 0.07 }, desc: '+7 % Geld je Level' },
  { id: 'luck', tier: 1, name: 'Koffer-Glück', icon: '🍀', eff: { luck: 0.25 }, desc: 'Bessere Koffer-Chancen' },
  // Episch
  { id: 'suplex', tier: 2, name: 'German Suplex', icon: '🔄', move: { ch: 0.07, mul: 2.6, stun: 0.8 }, eff: { atk: 0.03 }, desc: 'Wurf: 2,6× Schaden, Gegner kurz benommen' },
  { id: 'spear', tier: 2, name: 'Spear', icon: '🏈', move: { ch: 0.06, mul: 3.0 }, eff: { atk: 0.03 }, desc: 'Tackle: 3× Schaden' },
  { id: 'second', tier: 2, name: 'Zweite Luft', icon: '🌬️', eff: { reg: 0.18, hp: 0.03 }, desc: 'Mehr Regeneration und Leben' },
  { id: 'heel', tier: 2, name: 'Heel-Trick', icon: '😈', eff: { crt: 0.8, dge: 0.4 }, desc: '+Kritisch, +Ausweichen' },
  { id: 'tv', tier: 2, name: 'TV-Vertrag', icon: '📺', eff: { money: 0.12, fame: 0.08 }, desc: '+12 % Geld, +8 % Ruhm' },
  { id: 'flurry', tier: 2, name: 'Schlaghagel', icon: '🌪️', eff: { cmb: 1.2, sta: 0.6 }, desc: '+Combo, +Ausdauer' },
  // Legendär
  { id: 'powerbomb', tier: 3, name: 'Powerbomb', icon: '💥', move: { ch: 0.07, mul: 4.0, stun: 1.2 }, eff: { atk: 0.05 }, desc: 'Finisher: 4× Schaden, lange benommen' },
  { id: 'moonsault', tier: 3, name: 'Moonsault', icon: '🌙', move: { ch: 0.06, mul: 4.5 }, eff: { atk: 0.04, dge: 0.4 }, desc: 'Salto vom Seil: 4,5× Schaden' },
  { id: 'chokeslam', tier: 3, name: 'Chokeslam', icon: '🖐️', move: { ch: 0.06, mul: 4.2, stun: 1.0 }, eff: { atk: 0.04, hp: 0.03 }, desc: 'Würgewurf: 4,2× Schaden' },
  { id: 'hulk', tier: 3, name: 'Comeback-Kraft', icon: '⚡', eff: { reg: 0.3, def: 0.04 }, desc: 'Steht immer wieder auf' },
  { id: 'legend', tier: 3, name: 'Legenden-Aura', icon: '👑', eff: { atk: 0.04, hp: 0.04, money: 0.1 }, desc: 'Alles ein bisschen besser' },
];
export const SKILL_TIERS = ['Gewöhnlich', 'Selten', 'Episch', 'Legendär'];
export const SKILL_MAX = 10;
export const skillCardsNeeded = (lv) => lv; // Lv1->2 braucht 1 Karte, Lv2->3: 2 …
export function skillBonus(sk) {
  const b = { hp: 0, atk: 0, def: 0, reg: 0, crt: 0, cmb: 0, sta: 0, dge: 0, money: 0, fame: 0, luck: 0 };
  for (const s of SKILLS) { const lv = (sk[s.id] && sk[s.id].lv) || 0; if (!lv) continue; for (const k in s.eff) b[k] += s.eff[k] * lv; }
  return b;
}
export const CHESTS = [
  { id: 'rare', name: 'Seltene Truhe', cost: 50, cards: 3, w: [70, 27, 3, 0] },
  { id: 'epic', name: 'Epische Truhe', cost: 140, cards: 5, w: [45, 38, 15, 2] },
  { id: 'legend', name: 'Legendäre Truhe', cost: 280, cards: 8, w: [25, 40, 27, 8] },
];
export function openChest(chest, rand) {
  const out = [];
  for (let i = 0; i < chest.cards; i++) {
    let x = rand() * 100, t = 0;
    for (let k = 0; k < 4; k++) { if (x < chest.w[k]) { t = k; break; } x -= chest.w[k]; t = k; }
    const pool = SKILLS.filter((s) => s.tier === t);
    out.push(pool[Math.floor(rand() * pool.length)].id);
  }
  return out;
}

/* ---------- Managerinnen / Manager (Gacha mit Herzen) ---------- */
export const MANAGERS = {
  maya: { name: 'Maya', r: 0, quote: 'Social-Media-Managerin mit 2 Mio. Followern', st: { atk: 6, hp: 60, def: 2 } },
  jonas: { name: 'Jonas', r: 0, quote: 'Ringsprecher mit Donnerstimme', st: { atk: 5, hp: 70, def: 2 } },
  lena: { name: 'Lena', r: 0, quote: 'Fitness-Trainerin, kennt keine Gnade', st: { atk: 4, hp: 80, def: 3 } },
  rico: { name: 'Rico', r: 1, quote: 'Promoter mit goldener Sonnenbrille', st: { atk: 10, hp: 110, def: 4 } },
  sasha: { name: 'Sasha', r: 1, quote: 'Ex-Champion, jetzt deine Ringseite', st: { atk: 12, hp: 95, def: 5 } },
  vivian: { name: 'Vivian', r: 2, quote: 'TV-Moderatorin, liebt das Rampenlicht', st: { atk: 18, hp: 170, def: 7 } },
  kane: { name: 'Mr. Kane', r: 2, quote: 'Geheimnisvoller Manager im Anzug', st: { atk: 21, hp: 150, def: 8 } },
  aurora: { name: 'Aurora', r: 3, quote: 'Hall-of-Fame-Legende', st: { atk: 32, hp: 280, def: 12 } },
};
export const MGR_ODDS = [57, 32, 9, 2];
export const MGR_MAX = 10; // Grund-Levelgrenze; jede Aufstiegsstufe +5
export const mgrMaxLv = (id, asc) => MGR_MAX + 5 * Math.max(0, (asc ?? MANAGERS[id].r) - MANAGERS[id].r);
export const mgrDupesNeeded = (lv) => Math.ceil(lv / 2); // Duplikate fürs Mergen auf das nächste Level
export const mgrAscendNeed = (asc) => 3 + asc * 2; // Duplikate für den Aufstieg (Seltenheit +1)
export const MGR_ASC_HEARTS = 25;
/** Manager-Boni in Prozent auf HP/ATK/DEF: 2 % je Seltenheitsstufe + 0,4 % je Level. Aufstieg behält das Level. */
export function managerStats(id, lv, asc) {
  const m = MANAGERS[id]; if (!m) return null;
  const a = asc == null ? m.r : asc;
  const pct = 2 * (a + 1) + 0.4 * ((lv || 1) - 1);
  const w = m.st; // Gewichtung je Manager (Angriff/Leben/Verteidigung)
  const tot = w.atk / 6 + w.hp / 60 + w.def / 2;
  const f = (x) => +(pct * (3 * x / tot)).toFixed(1);
  return { atk: f(w.atk / 6), hp: f(w.hp / 60), def: f(w.def / 2) };
}
export function rollManager(rand) {
  let x = rand() * 100, r = 0;
  for (let i = 0; i < 4; i++) { if (x < MGR_ODDS[i]) { r = i; break; } x -= MGR_ODDS[i]; r = i; }
  const pool = Object.keys(MANAGERS).filter((k) => MANAGERS[k].r === r);
  return pool[Math.floor(rand() * pool.length)];
}

/* ---------- Maskottchen (kämpfen von der Ringseite mit) ---------- */
export const PETS = {
  frog: { name: 'Quaki', kind: 'Frosch', fam: 'flink', r: 0, atk: 'Frog Splash', dmg: 0.30, int: 3.0 },
  bulldog: { name: 'Brutus', kind: 'Bulldogge', fam: 'kraft', r: 0, atk: 'Bulldog', dmg: 0.34, int: 3.4 },
  raccoon: { name: 'Ricky', kind: 'Waschbär', fam: 'flink', r: 0, atk: 'Schiri ablenken', dmg: 0.26, int: 2.6 },
  parrot: { name: 'Polly', kind: 'Papagei', fam: 'flink', r: 0, atk: 'Trash Talk', dmg: 0.28, int: 2.8 },
  kangaroo: { name: 'Skippy', kind: 'Känguru', fam: 'kraft', r: 1, atk: 'Superkick', dmg: 0.44, int: 2.8 },
  octopus: { name: 'Okto', kind: 'Krake', fam: 'mystik', r: 1, atk: 'Octopus Hold', dmg: 0.42, int: 2.8 },
  cobra: { name: 'Kaa', kind: 'Kobra', fam: 'mystik', r: 1, atk: 'Cobra Clutch', dmg: 0.5, int: 3.2 },
  gorilla: { name: 'King', kind: 'Gorilla', fam: 'kraft', r: 2, atk: 'Gorilla Press', dmg: 0.72, int: 2.7 },
  tiger: { name: 'Raja', kind: 'Tiger', fam: 'kraft', r: 2, atk: 'Tiger Driver', dmg: 0.7, int: 2.6 },
  dragon: { name: 'Ignis', kind: 'Drache', fam: 'mystik', r: 3, atk: 'Pyro-Atem', dmg: 1.2, int: 2.4 },
};
export const PET_FAM = { kraft: 'Kraftpakete', flink: 'Flitzer', mystik: 'Mystiker' };
// alte Maskottchen (v1) -> neue
export const PET_MIGRATE = { corgi: 'bulldog', cat: 'raccoon', pug: 'frog', goose: 'parrot', owl: 'kangaroo', hedgehog: 'octopus', croc: 'cobra', eagle: 'tiger', panther: 'gorilla' };
export const PET_STAR_MAX = 5;
export const PET_ODDS = [70, 25, 4.5, 0.5];
export const PET_RAR = ['Gewöhnlich', 'Selten', 'Episch', 'Legendär'];
export function rollPet(rand) {
  let x = rand() * 100, r = 0;
  for (let i = 0; i < 4; i++) { if (x < PET_ODDS[i]) { r = i; break; } x -= PET_ODDS[i]; r = i; }
  const pool = Object.keys(PETS).filter((k) => PETS[k].r === r);
  return pool[Math.floor(rand() * pool.length)];
}
/** Pet-Level (Sterne) kommt durch Mergen: 3 gleiche -> +1 Stern. pets = [{id, star}] ausgerüstet */
export function petPassive(pets) {
  const fams = {};
  pets.forEach((p) => { if (p && PETS[p.id]) fams[PETS[p.id].fam] = (fams[PETS[p.id].fam] || 0) + 1; });
  return Object.values(fams).reduce((a, n) => a + (n >= 2 ? 3 * n : 0), 0);
}
// Plätze hängen (wie beim Vorbild) an der Seltenheit des Wrestlers
export const PET_SLOTS_BY_R = [1, 2, 2, 3, 3];
export const WORK_SLOTS_BY_R = [1, 1, 2, 2, 3];
export const petSlots = (p) => PET_SLOTS_BY_R[Math.min(4, (WRESTLERS[p && p.wr] || WRESTLERS.rookie).r)];
export const workSlots = (p) => WORK_SLOTS_BY_R[Math.min(4, (WRESTLERS[p && p.wr] || WRESTLERS.rookie).r)];
// Crafting: 3 Maskottchen derselben Seltenheit -> 1 zufälliges der nächsten Seltenheit
export function craftPet(r, rand) { const pool = Object.keys(PETS).filter((k) => PETS[k].r === r + 1); return pool.length ? pool[Math.floor(rand() * pool.length)] : null; }

/* ---------- Promotions (PvE-Karriere) ---------- */
export const PROMOS = [
  { id: 'yard', name: 'Hinterhof-Liga', champ: 'Rusty', bg: 0 },
  { id: 'gym', name: 'Turnhallen-Show', champ: 'Big Bert', bg: 1 },
  { id: 'regio', name: 'Regional Wrestling', champ: 'Viper', bg: 2 },
  { id: 'tv', name: 'TV Slam', champ: 'El Toro', bg: 3 },
  { id: 'ppv', name: 'Pay-per-View', champ: 'Mammut', bg: 4 },
  { id: 'japan', name: 'Tokio Dome', champ: 'Shogun', bg: 5 },
  { id: 'mania', name: 'Mega Mania', champ: 'Titan', bg: 6 },
  { id: 'world', name: 'Weltmeisterschaft', champ: 'Die Legende', bg: 7 },
];
export const PER_PROMO = 20; // Gegner bis zum Titelkampf
const FIRST = ['Bruiser', 'Shorty', 'Hammer', 'Bulldozer', 'Blitz', 'Grizzly', 'Rocky', 'Tornado', 'Brick', 'Ace', 'Cobra', 'Duke', 'Tank', 'Wolf', 'Jet', 'Moose', 'Bolt', 'Crusher', 'Fury', 'Ghost'];
export function opponent(promo, idx, loop = 0) {
  const title = idx >= PER_PROMO;
  const step = (loop * PROMOS.length + promo) * (PER_PROMO + 1) + Math.min(idx, PER_PROMO);
  const r = rng(hashStr('opp' + promo + ':' + idx + ':' + loop));
  const name = title ? PROMOS[promo].champ : FIRST[Math.floor(r() * FIRST.length)];
  // Gegner wachsen mit der Ausrüstung, die man bei diesem Fortschritt erwarten kann
  const L = 1 + step * BAL.lPerStep;
  const ex = expectedStats(L);
  const easy = !loop && !promo && idx < 3 ? [0.45, 0.62, 0.8][idx] : 1; // Einstieg: die ersten Gegner sind auch ohne Ausrüstung schlagbar
  const f = easy * BAL.oppF * (title ? BAL.titleF : BAL.oppMin + (1 - BAL.oppMin) * (Math.min(idx, PER_PROMO) / PER_PROMO));
  const st = {
    hp: Math.round(ex.hp * f * 1.1), atk: Math.round(ex.atk * f * 0.95), def: Math.round(ex.def * f),
    reg: +(Math.min(6, 0.2 + promo * 0.5)).toFixed(1), crt: Math.min(40, 3 + promo * 3), cmb: Math.min(40, 2 + promo * 3),
    sta: Math.min(50, promo * 4), dge: Math.min(30, 2 + promo * 2),
  };
  return { name, title, st, look: Math.floor(r() * 1e6) };
}
/** Beste Seltenheit, die man bei Koffer-Level L mit etwa 1.200 Zügen erwarten kann */
export function topRarity(L) {
  const o = kofferOdds(Math.round(L));
  let acc = 0;
  for (let r = 7; r >= 0; r--) { acc += o[r]; if (acc >= 0.08) return r; }
  return 0;
}
const _exCache = new Map();
/** Werte eines Spielers mit voller Ausrüstung auf Koffer-Level L (ohne Extras) */
export function expectedStats(L) {
  const key = Math.round(L * 10);
  if (_exCache.has(key)) return _exCache.get(key);
  const lv = Math.max(1, Math.round(L)), r = topRarity(L);
  // Mischung: Hälfte der Plätze beste Seltenheit, Hälfte eine darunter
  const gear = {};
  SLOTS.forEach((s, i) => { gear[s.id] = makeItem(s.id, Math.max(0, r - (i % 2)), lv, 1); });
  const st = playerStats({ gear });
  _exCache.set(key, st);
  return st;
}
/** Geld pro Sekunde (idle) */
export function incomePerSec(p) {
  const step = ((p.loop || 0) * PROMOS.length + p.promo) * (PER_PROMO + 1) + Math.min(p.idx, PER_PROMO);
  const sk = skillBonus(p.skills || {});
  return BAL.incBase * Math.pow(BAL.incG, step) * (1 + sk.money) * (1 + (p.stableBoost || 0)) * (1 + (p.prestige || 0) * 0.25);
}
export const winReward = (p) => incomePerSec(p) * BAL.winSec;
export const fameReward = (p, title) => Math.round((5 + (p.promo + (p.loop || 0) * 8) * 8) * (title ? 10 : 1) * (1 + skillBonus(p.skills || {}).fame));

/* ---------- PvP-Ligen ---------- */
export const LEAGUES = [
  { name: 'Bronze', min: 0, color: '#C07A3A', reward: 50 },
  { name: 'Silber', min: 400, color: '#AEB8C8', reward: 100 },
  { name: 'Gold', min: 1000, color: '#F5C542', reward: 200 },
  { name: 'Platin', min: 1800, color: '#7FE3D6', reward: 350 },
  { name: 'Diamant', min: 2800, color: '#7AB8FF', reward: 600 },
  { name: 'Legende', min: 4000, color: '#FF6AD5', reward: 1000 },
];
export const leagueOf = (t) => { let i = 0; LEAGUES.forEach((l, k) => { if (t >= l.min) i = k; }); return i; };
export const PVP_PER_DAY = 100;
export function trophyDelta(myT, oppT, win) {
  const d = Math.max(-200, Math.min(200, oppT - myT));
  return win ? Math.max(2, Math.round(10 + d / 25)) : -Math.max(2, Math.round(8 - d / 30));
}

/* ---------- Kampf-Simulation ---------- */
// a, b: { name, st, moves:[skillIds], pets:[{id, star}] }
// Liefert { win: 'a'|'b', events: [...], time }. Gleiches seed -> gleiches Ergebnis.
export const FIGHT_MAX = 40; // Sekunden
export function simulate(a, b, seed, opts = {}) {
  const r = rng(seed);
  const mk = (f, side) => ({
    side, name: f.name, st: f.st, hp: f.st.hp, max: f.st.hp, next: 0.4 + r() * 0.6, stun: 0,
    moves: (f.moves || []).map((id) => SKILLS.find((s) => s.id === id)).filter((s) => s && s.move),
    pets: (f.pets || []).filter((p) => p && PETS[p.id]).map((p) => ({ ...PETS[p.id], id: p.id, star: p.star || 1, next: 1 + r() * 1.5 })),
  });
  const A = mk(a, 'a'), B = mk(b, 'b');
  const ev = [];
  const dt = 0.1;
  const hit = (att, def, t, mult = 1, kind = 'hit', label = '') => {
    if (r() * 100 < def.st.dge && kind !== 'pet') { ev.push({ t, s: att.side, k: 'miss' }); return; }
    let dmg = att.st.atk * (0.9 + r() * 0.2) * mult;
    dmg = (dmg * dmg) / (dmg + def.st.def * 1.5);
    let crit = false;
    if (kind !== 'pet' && r() * 100 < att.st.crt) { dmg *= 1.8; crit = true; }
    dmg = Math.max(1, Math.round(dmg));
    def.hp -= dmg;
    ev.push({ t, s: att.side, k: kind, d: dmg, c: crit ? 1 : 0, l: label, hp: Math.max(0, def.hp) });
  };
  let t = 0;
  for (; t < FIGHT_MAX; t += dt) {
    t = +t.toFixed(2);
    for (const [x, y] of [[A, B], [B, A]]) {
      if (x.hp <= 0 || y.hp <= 0) continue;
      if (x.st.reg > 0 && x.hp < x.max) x.hp = Math.min(x.max, x.hp + (x.max * x.st.reg) / 100 * dt);
      if (x.stun > 0) { x.stun -= dt; continue; }
      x.next -= dt;
      if (x.next <= 0) {
        x.next = 1.15 / (1 + x.st.sta / 100);
        const mv = x.moves.find((m) => r() < m.move.ch);
        if (mv) {
          hit(x, y, t, mv.move.mul, 'move', mv.name);
          if (mv.move.stun && y.hp > 0) y.stun = mv.move.stun;
        } else {
          hit(x, y, t, 1, 'hit');
          if (y.hp > 0 && r() * 100 < x.st.cmb) hit(x, y, t + 0.15, 0.6, 'combo');
        }
      }
      for (const pet of x.pets) {
        pet.next -= dt;
        if (pet.next <= 0 && y.hp > 0) {
          pet.next = pet.int;
          const d = Math.max(1, Math.round(x.st.atk * pet.dmg * (1 + (pet.star - 1) * 0.35)));
          y.hp -= d;
          ev.push({ t, s: x.side, k: 'pet', d, l: pet.atk, id: pet.id, hp: Math.max(0, y.hp) });
        }
      }
    }
    if (A.hp <= 0 || B.hp <= 0) break;
  }
  let win;
  if (A.hp <= 0 && B.hp <= 0) win = 'a';
  else if (A.hp <= 0) win = 'b';
  else if (B.hp <= 0) win = 'a';
  else win = A.hp / A.max >= B.hp / B.max ? 'a' : 'b'; // Zeit um: Punktsieg
  // Wie endet das Match? Pin (1-2-3), Aufgabegriff (Tap-out) oder Zeitlimit (Ringrichter-Entscheidung)
  const ko = A.hp <= 0 || B.hp <= 0;
  const method = !ko ? 'decision' : r() < 0.25 ? 'submit' : 'pin';
  return { win, events: ev, time: +t.toFixed(2), ko, method, hpA: Math.max(0, Math.round(A.hp)), hpB: Math.max(0, Math.round(B.hp)) };
}

/* ---------- Sammelkarten-Album (Kartenpacks) ---------- */
export const CARD_SETS = [
  ['Ringleben', ['Seile', 'Ringglocke', 'Matte', 'Ringecke', 'Ringrichter', 'Kommentator', 'Stuhl', 'Timekeeper', 'Spotlight']],
  ['Einmarsch', ['Rampe', 'Pyro', 'Nebel', 'Titantron', 'Musik', 'Fans', 'Schild', 'Konfetti', 'Kamera']],
  ['Finisher', ['Powerbomb', 'Suplex', 'Moonsault', 'Spear', 'DDT', 'Chokeslam', 'Piledriver', 'Clothesline', 'Dropkick']],
  ['Backstage', ['Kabine', 'Catering', 'Spiegel', 'Tape-Rolle', 'Hantel', 'Interview', 'Plan', 'Koffer', 'Handy']],
  ['Gürtel', ['Hallengürtel', 'Regional', 'TV-Titel', 'Tag-Team', 'Damen-Titel', 'Hardcore', 'Weltmeister', 'Legenden', 'Kosmos']],
  ['Hardcore', ['Tisch', 'Leiter', 'Mülleimer', 'Kendo-Stock', 'Käfig', 'Stacheldraht', 'Feuerlöscher', 'Bratpfanne', 'Gitarre']],
  ['Tour', ['Bus', 'Flugzeug', 'Hotel', 'Tokio', 'Mexiko', 'New York', 'London', 'Berlin', 'Rio']],
  ['Fans', ['Plakat', 'Maske', 'Trikot', 'Autogramm', 'Selfie', 'Schaumhand', 'Trommel', 'Fahne', 'Welle']],
  ['Training', ['Seilspringen', 'Kniebeugen', 'Bankdrücken', 'Sprint', 'Proteinshake', 'Dehnen', 'Sparring', 'Eisbad', 'Schlaf']],
  ['Maskottchen', ['Frosch', 'Bulldogge', 'Waschbär', 'Papagei', 'Känguru', 'Krake', 'Kobra', 'Gorilla', 'Drache']],
  ['Legenden', ['Der Riese', 'Der Showman', 'Die Bestie', 'Der Flieger', 'Die Königin', 'Der Techniker', 'Der Rebell', 'Der Clown', 'Die Legende']],
  ['Kosmos', ['Mond-Ring', 'Sternen-Seil', 'Komet', 'Nebel', 'Planet', 'Rakete', 'Satellit', 'Galaxie', 'Urknall']],
];
// Bild je Sammelkarte (Set-Index -> 9 Bilder aus img/, 'gear:belt:3' = eingefärbtes Ausrüstungsteil)
export const CARD_ART = [
  ['venue1', 'i-trophy', 's-bump', 'e-tag', 'pet-raccoon', 's-promo', 'e-hardcore', 's-cardio', 'venue5'],
  ['venue4', 'venue7', 'venue2', 'venue3', 's-promo', 's-crowd', 'i-card', 'i-fame', 's-tv'],
  ['s-powerbomb', 's-suplex', 's-moonsault', 's-spear', 's-bump', 's-chokeslam', 's-flurry', 's-clothes', 's-dropkick'],
  ['s-scout', 's-merch', 's-heel', 'gear:tape:1', 's-hulk', 's-promo', 's-scout', 'koffer2', 's-tv'],
  ['gear:belt:0', 'gear:belt:1', 'gear:belt:2', 'gear:belt:3', 'gear:belt:5', 'gear:belt:4', 'gear:belt:6', 'gear:belt:3', 'gear:belt:7'],
  ['e-hardcore', 'e-ladder', 'e-hardcore', 's-chain', 'e-cage', 's-chain', 's-iron', 's-heel', 'e-royal'],
  ['venue0', 'venue6', 'venue2', 'venue5', 'venue1', 'venue3', 'venue4', 'venue7', 'venue6'],
  ['s-crowd', 'gear:mask:2', 'gear:tights:1', 'i-card', 's-crowd', 's-jab', 's-flurry', 'e-royal', 's-crowd'],
  ['s-cardio', 's-hulk', 's-hulk', 's-second', 'i-protein', 's-roll', 's-jab', 's-iron', 's-second'],
  ['pet-frog', 'pet-bulldog', 'pet-raccoon', 'pet-parrot', 'pet-kangaroo', 'pet-octopus', 'pet-cobra', 'pet-gorilla', 'pet-dragon'],
  ['wr-brecher', 'wr-blitz', 'wr-wikinger', 'wr-lucha', 'wr-titanin', 'wr-samurai', 'wr-phantom', 'wr-rookie', 'wr-kaiser'],
  ['koffer3', 'l-4', 'i-fame', 'venue6', 'i-gem', 's-legend', 's-moonsault', 'koffer3', 's-legend'],
];
export const CARD_PACK = { cost: 100, n: 5 };
export function openPack(rand) {
  const out = [];
  for (let i = 0; i < CARD_PACK.n; i++) {
    const s = Math.floor(rand() * CARD_SETS.length);
    // seltener je höher im Set (Stern 1–3)
    const x = rand();
    const k = x < 0.6 ? Math.floor(rand() * 3) : x < 0.9 ? 3 + Math.floor(rand() * 3) : 6 + Math.floor(rand() * 3);
    out.push(s * 9 + k);
  }
  return out;
}

/* ---------- Glücksrad ---------- */
export const WHEEL = [
  { k: 'gems', n: 30, w: 18 }, { k: 'money', n: 600, w: 22 }, { k: 'keys', n: 1, w: 10 }, { k: 'hearts', n: 10, w: 12 },
  { k: 'cans', n: 2, w: 12 }, { k: 'protein', n: 800, w: 14 }, { k: 'gems', n: 150, w: 4 }, { k: 'chest', n: 1, w: 6 },
  { k: 'jackpot', n: 1000, w: 2 },
];
export const WHEEL_COST = 100;
export function spinWheel(rand) {
  const tot = WHEEL.reduce((a, b) => a + b.w, 0);
  let x = rand() * tot;
  for (let i = 0; i < WHEEL.length; i++) { if (x < WHEEL[i].w) return i; x -= WHEEL[i].w; }
  return 0;
}

/* ---------- Sondermatches (Events mit Schlüsseln) ---------- */
export const EVENTS = [
  { id: 'cage', name: 'Käfig-Match', icon: '🔒', reward: 'gems', color: '#E4572E' },
  { id: 'ladder', name: 'Leiter-Match', icon: '🪜', reward: 'cans', color: '#2E86E4' },
  { id: 'hardcore', name: 'Hardcore-Nacht', icon: '🔥', reward: 'hearts', color: '#C0392B' },
  { id: 'royal', name: 'Battle Royal', icon: '👑', reward: 'chest', color: '#9B5CF6' },
  { id: 'tag', name: 'Tag-Team-Turnier', icon: '🤝', reward: 'protein', color: '#22A06B' },
];
export const KEYS_PER_DAY = 2;
export function eventOpponent(evIdx, stage) {
  const f = Math.pow(1.32, stage) * 1.6;
  return { name: EVENTS[evIdx].name + ' ' + (stage + 1), st: { hp: Math.round(300 * f), atk: Math.round(20 * f), def: Math.round(6 * f), reg: 1, crt: 10, cmb: 10, sta: 10, dge: 5 } };
}
export function eventReward(evIdx, stage) {
  const e = EVENTS[evIdx];
  const n = { gems: Math.min(150, 20 + stage * 4), cans: 1 + Math.floor(stage / 5), hearts: 5 + stage, chest: 1, protein: 400 + stage * 200 }[e.reward];
  return { k: e.reward, n };
}

/* ---------- Training (Protein) ---------- */
export const TRAININGS = [
  { id: 'hp', name: 'Kondition', icon: '🏃', stat: 'hp' },
  { id: 'atk', name: 'Hanteln', icon: '🏋️', stat: 'atk' },
  { id: 'def', name: 'Sparring', icon: '🥋', stat: 'def' },
];
export const trainCost = (lv) => Math.round(300 * Math.pow(1.35, lv));
export const trainTime = (lv) => Math.min(8 * 3600, Math.round(60 * Math.pow(1.6, lv))); // Sekunden
export const PROTEIN_PER_H = 120, PROTEIN_CAP_H = 8;

/* ---------- Stables (Teams) ---------- */
export const STABLE_MAX = 50; // Mitglieder
export const STABLE_LV_MAX = 100;
export const stableLvXp = (lv) => Math.round(1000 * Math.pow(1.12, lv - 1));
export const stableBoostOf = (lv) => Math.min(0.6, (lv - 1) * 0.006);
export const STABLE_XP = { workout: 30, pvp: 15, quests: 250, gift: 100 };

/* ---------- Tagesquests ---------- */
export const QUESTS = [
  { id: 'win', name: 'Gewinne 20 Matches', n: 20, pts: 25 },
  { id: 'pvp', name: 'Gewinne 5 Ranglisten-Kämpfe', n: 5, pts: 25 },
  { id: 'roll', name: 'Öffne 150 Koffer', n: 150, pts: 25 },
  { id: 'skill', name: 'Verbessere 2 Skills', n: 2, pts: 25 },
  { id: 'train', name: 'Schließe 2 Trainings ab', n: 2, pts: 25 },
  { id: 'event', name: 'Kämpfe 1 Sondermatch', n: 1, pts: 25 },
];
export const QUEST_MILESTONES = [{ pts: 25, k: 'gems', n: 20 }, { pts: 50, k: 'keys', n: 1 }, { pts: 100, k: 'gems', n: 60 }, { pts: 150, k: 'chest', n: 1 }];

/* ---------- Prestige (Koffer) ---------- */
export const PRESTIGE_LV = 55; // ab Koffer-Lv 40: Koffer zurück auf 1, dafür +25 % Geld und +4 Gegenstand-Level dauerhaft, Edelsteine
export const PRESTIGE_ILV = 2;
export const prestigeGems = (n) => Math.min(500, 200 + n * 50);

/* ---------- Zahlen schön anzeigen ---------- */
export function fmt(n) {
  n = Number(n) || 0;
  const neg = n < 0; n = Math.abs(n);
  const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  let i = 0;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  const s = i === 0 ? String(Math.floor(n)) : (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.?0+$/, '');
  return (neg ? '-' : '') + s.replace('.', ',') + u[i];
}

/* ---------- Neuer Spielstand ---------- */
export function newPlayer(name = 'Rookie') {
  return {
    v: VERSION, name, created: Date.now(), last: Date.now(),
    money: 50, gems: 100, fame: 0, hearts: 10, cans: 3, protein: 0, keys: {},
    koffer: 1, charges: 10, chargeT: 0, rolls: 0, auto: false, autoMin: 0,
    gear: {}, promo: 0, idx: 0, wins: 0, losses: 0, titles: 0, loop: 0,
    skills: {}, moves: [], mgr: null, mgrs: {}, pets: [], petBox: {}, train: {}, jobs: [], proteinT: Date.now(),
    trophies: 0, pvpDay: '', pvpLeft: PVP_PER_DAY, bestLeague: 0,
    cards: {}, setsDone: {}, quests: null, wheelFree: '', daily: {}, events: {},
    stableBoost: 0, prestige: 0, speedUntil: 0, cloverUntil: 0, look: { skin: 0, hair: 0, color: 0 },
    stats: { rolls: 0, sold: 0, best: 0 }, tutorial: 0, wr: 'rookie', wrs: { rookie: 1 },
  };
}
