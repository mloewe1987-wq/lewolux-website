// Wegfindung A* über den Stadtgraphen (GDD 4.2), Reisezeiten je Modus (GDD 4.3), Bus multimodal
import { D, other, edgePoint } from './data.js';
import { S } from './state.js';
import { skillLvl, minOfDay, stunde, phaseId } from './sim.js';

const M = () => D.B.bewegung;
export function erlaubt(edge, mode) { return (M().erlaubt[edge.typ] || []).includes(mode); }
export function autoKmh(car) {
  const a = M().modi.auto, typ = D.carType.get(car.typ);
  let v = Math.min(a.max, a.basis + a.proTempo * typ.tempo + a.proFahren * skillLvl('fahren'));
  if (car.zustand < 20) v -= 6;
  return v;
}
export function kmh(mode, edge, car) {
  const m = M().modi;
  if (mode === 'fuss') return S.spieler.werte.fitness >= m.fuss.fitAb ? m.fuss.kmhFit : m.fuss.kmh;
  if (mode === 'rad') return m.rad.kmh;
  if (mode === 'bus') return m.bus.kmh;
  if (mode === 'auto') { let v = autoKmh(car); if (edge?.typ === 'schnellstrasse') v *= m.auto.schnellstrasse; if (edge?.typ === 'gasse') v *= m.auto.gasse; return v; }
  return 5;
}
const minuten = (meter, v) => meter / 1000 / v * 60;
function kantenKosten(e, mode, opts) {
  let c = minuten(e.laenge_m, kmh(mode, e, opts.car));
  if (opts.unauffaellig && (e.typ === 'hauptstrasse' || e.kamera)) c *= 1 + M().unauffaelligAufschlag;
  return c;
}

// Kleiner Binär-Heap
class Heap { constructor() { this.a = []; } push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l].f < a[m].f) m = l; if (r < a.length && a[r].f < a[m].f) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; } get size() { return this.a.length; } }

// sources: [{n, c}], targets: Map(nodeId → Restkosten)
function astar(sources, targets, mode, opts = {}) {
  const vmax = mode === 'auto' ? 52 * 1.6 : mode === 'bus' ? 22 : mode === 'rad' ? 16 : 5.5;
  const tnodes = [...targets.keys()].map(id => D.node.get(id));
  const h = id => { const n = D.node.get(id); let best = Infinity; for (const t of tnodes) best = Math.min(best, Math.hypot(n.x - t.x, n.y - t.y)); return minuten(best, vmax); };
  const g = new Map(), prev = new Map(), heap = new Heap();
  for (const s of sources) { if (!g.has(s.n) || s.c < g.get(s.n)) { g.set(s.n, s.c); prev.set(s.n, null); heap.push({ id: s.n, f: s.c + h(s.n) }); } }
  let best = Infinity, bestEnd = null;
  const done = new Set();
  while (heap.size) {
    const cur = heap.pop();
    if (cur.f >= best) break;
    if (done.has(cur.id)) continue; done.add(cur.id);
    const gc = g.get(cur.id);
    if (targets.has(cur.id)) { const tot = gc + targets.get(cur.id); if (tot < best) { best = tot; bestEnd = cur.id; } }
    for (const e of D.adj.get(cur.id)) {
      if (!erlaubt(e, mode)) continue;
      const nb = other(e, cur.id), ng = gc + kantenKosten(e, mode, opts);
      if (!g.has(nb) || ng < g.get(nb)) { g.set(nb, ng); prev.set(nb, { from: cur.id, edge: e }); heap.push({ id: nb, f: ng + h(nb) }); }
    }
  }
  if (!bestEnd) return null;
  const path = []; let c = bestEnd;
  while (prev.get(c)) { const p = prev.get(c); path.unshift({ from: p.from, to: c, edge: p.edge }); c = p.from; }
  return { cost: best, startNode: c, endNode: bestEnd, path };
}

// Route von Position zu Position (Positionen: {edge, t})
export function route(from, to, mode, opts = {}) {
  const e0 = D.edge.get(from.edge), e1 = D.edge.get(to.edge);
  const v0 = kmh(mode, e0, opts.car), v1 = kmh(mode, e1, opts.car);
  const p0 = edgePoint(from.edge, from.t), p1 = edgePoint(to.edge, to.t);
  let direct = null;
  if (from.edge === to.edge) { const m = Math.abs(to.t - from.t) * e0.laenge_m; direct = { cost: minuten(m, v0), meter: m }; }
  const sources = [{ n: e0.von, c: minuten(from.t * e0.laenge_m, v0) }, { n: e0.nach, c: minuten((1 - from.t) * e0.laenge_m, v0) }];
  const targets = new Map([[e1.von, minuten(to.t * e1.laenge_m, v1)]]);
  const tn = minuten((1 - to.t) * e1.laenge_m, v1);
  if (!targets.has(e1.nach) || targets.get(e1.nach) > tn) targets.set(e1.nach, tn);
  const r = astar(sources, targets, mode, opts);
  if (direct && (!r || direct.cost <= r.cost)) {
    return fertig([p0, p1], [{ edge: e0, meter: direct.meter }], direct.cost, mode);
  }
  if (!r) return null;
  const pts = [p0, { ...D.node.get(r.startNode) }];
  const kanten = [{ edge: e0, meter: (r.startNode === e0.von ? from.t : 1 - from.t) * e0.laenge_m }];
  for (const st of r.path) { pts.push({ ...D.node.get(st.to) }); kanten.push({ edge: st.edge, meter: st.edge.laenge_m }); }
  pts.push(p1); kanten.push({ edge: e1, meter: (r.endNode === e1.von ? to.t : 1 - to.t) * e1.laenge_m });
  return fertig(pts, kanten, r.cost, mode);
}
function fertig(pts, kanten, cost, mode) {
  const meter = kanten.reduce((s, k) => s + k.meter, 0);
  return { mode, punkte: pts, kanten, meter, sm: Math.max(1, Math.ceil(cost)) };
}
function routeZuKnoten(from, nodeId, mode) {
  const e0 = D.edge.get(from.edge), v = kmh(mode, e0);
  const r = astar([{ n: e0.von, c: minuten(from.t * e0.laenge_m, v) }, { n: e0.nach, c: minuten((1 - from.t) * e0.laenge_m, v) }], new Map([[nodeId, 0]]), mode);
  if (!r) return null;
  const pts = [edgePoint(from.edge, from.t), { ...D.node.get(r.startNode) }];
  const kanten = [{ edge: e0, meter: (r.startNode === e0.von ? from.t : 1 - from.t) * e0.laenge_m }];
  for (const st of r.path) { pts.push({ ...D.node.get(st.to) }); kanten.push({ edge: st.edge, meter: st.edge.laenge_m }); }
  return { punkte: pts, kanten, cost: r.cost, meter: kanten.reduce((s, k) => s + k.meter, 0) };
}

// ---------- Bus ----------
const busCache = new Map();
function busStrecke(a, b) {
  const k = a + '>' + b; if (busCache.has(k)) return busCache.get(k);
  const r = astar([{ n: a, c: 0 }], new Map([[b, 0]]), 'bus');
  const res = r ? { cost: r.cost, punkte: [D.node.get(a), ...r.path.map(s => D.node.get(s.to))], kanten: r.path.map(s => ({ edge: s.edge, meter: s.edge.laenge_m })) } : null;
  busCache.set(k, res); return res;
}
export function busFahrt(from, to) {
  const B = M().modi.bus; let best = null;
  const zuFuss = (pos, nid, rev) => rev ? routeZuKnoten(pos, nid, 'fuss') : routeZuKnoten(pos, nid, 'fuss');
  for (const L of D.city.buslinien) {
    const st = L.stops;
    const hin = st.map(id => ({ id, w: zuFuss(from, id) })).filter(x => x.w && x.w.meter <= B.maxFussZurHalte);
    const rueck = st.map(id => ({ id, w: zuFuss(to, id) })).filter(x => x.w && x.w.meter <= B.maxFussZurHalte);
    for (const a of hin) for (const b of rueck) {
      const i = st.indexOf(a.id), j = st.indexOf(b.id); if (i === j) continue;
      const dir = j > i ? 1 : -1; let ride = 0, pts = [], kanten = [], ok = true;
      for (let k = i; k !== j; k += dir) { const s = busStrecke(st[k], st[k + dir]); if (!s) { ok = false; break; } ride += s.cost; pts.push(...s.punkte); kanten.push(...s.kanten); }
      if (!ok) continue;
      const ankunft = S.t + a.w.cost;
      const wait = busWarten(L, a.id, ankunft); if (wait == null) continue;
      const tot = a.w.cost + wait + ride + b.w.cost;
      if (!best || tot < best.sm) {
        best = { mode: 'bus', linie: L.id, linieName: L.name, ein: a.id, aus: b.id, warten: Math.round(wait), sm: Math.max(1, Math.ceil(tot)),
          punkte: [...a.w.punkte, ...pts, ...[...b.w.punkte].reverse()], kanten: [...a.w.kanten, ...kanten, ...b.w.kanten],
          meter: a.w.meter + kanten.reduce((s, k) => s + k.meter, 0) + b.w.meter, fussMeter: a.w.meter + b.w.meter };
      }
    }
  }
  return best;
}
export function busWarten(L, stopId, t0) {
  const t = Math.ceil(t0), extra = t - t0;
  const n = D.node.get(stopId), off = n.halt.offset[L.id] || 0;
  for (let w = 0; w < 24 * 60; w++) {
    const tt = t + w, h = stunde(tt);
    const inBetrieb = h >= L.betrieb[0] && h < L.betrieb[1];
    if (!inBetrieb) continue;
    const ph = phaseId(tt), takt = ph === 'abend' ? L.takt.abend : (ph === 'nacht' || ph === 'tiefnacht') ? L.takt.nacht : L.takt.tag;
    if (!takt) continue;
    if (((minOfDay(tt) % 60) - off + 600) % takt === 0) return w + extra;
    if (w > 180) return null;
  }
  return null;
}
export function naechsteAbfahrt(L, stopId) { return busWarten(L, stopId, S.t); }

// Nächste Kante zu einem Kartenpunkt
export function naechstePos(x, y, filt) {
  let best = null, bd = Infinity;
  for (const e of D.city.abschnitte) {
    if (filt && !filt(e)) continue;
    const a = D.node.get(e.von), b = D.node.get(e.nach);
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1;
    let t = ((x - a.x) * dx + (y - a.y) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
    if (d < bd) { bd = d; best = { edge: e.id, t: +t.toFixed(3), dist: d }; }
  }
  return best;
}
// Luftlinie zwischen zwei Positionen
export const luft = (p, q) => { const a = edgePoint(p.edge, p.t), b = edgePoint(q.edge, q.t); return Math.hypot(a.x - b.x, a.y - b.y); };
