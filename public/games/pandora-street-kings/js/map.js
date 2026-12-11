// Minimap und große Karte (Canvas). Punkt = Spieler, animierte Route, Suchkreis, Symbole.
import { D, edgePoint } from '../kern/data.js';
import { S } from '../kern/state.js';
import { sterne, sternInfo, istOffen, istNacht } from '../kern/sim.js';
import { ortSymbol, ortFarbe, ORT_KUERZEL } from '../kern/art.js';
import { aktiveQuestZiele, kartenZieleDetail } from '../kern/game.js';

const ZOOM = [1 / 1.6, 1 / 4, 1 / 10]; // px pro Meter (3 Stufen)
export class MapView {
  constructor(canvas, opt = {}) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.big = !!opt.big;
    this.scale = opt.scale || ZOOM[1]; this.cx = 0; this.cy = 0; this.follow = !opt.big;
    this.anim = null; this.route = null; this.target = null; this.filter = opt.filter || null;
    this.onTap = opt.onTap || (() => { }); this.pointers = new Map(); this.dragged = false; this.lastT = 0;
    this.resize(); this.bind();
    const p = edgePoint(S.pos.edge, S.pos.t); this.cx = p.x; this.cy = p.y;
    this.loop = this.loop.bind(this); this.running = true; requestAnimationFrame(this.loop);
  }
  destroy() { this.running = false; this.ro?.disconnect(); }
  resize() {
    const r = this.c.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.dpr = dpr;
    this.c.width = Math.round(this.w * dpr); this.c.height = Math.round(this.h * dpr);
  }
  zoomStufe(i) { this.scale = ZOOM[i]; this.stufe = i; }
  zoomBy(f, px, py) {
    const before = this.toWorld(px ?? this.w / 2, py ?? this.h / 2);
    this.scale = Math.max(1 / 16, Math.min(1 / 0.9, this.scale * f));
    if (!this.follow) { const after = this.toWorld(px ?? this.w / 2, py ?? this.h / 2); this.cx += before.x - after.x; this.cy += before.y - after.y; }
  }
  toScreen(x, y) { return { x: (x - this.cx) * this.scale + this.w / 2, y: (y - this.cy) * this.scale + this.h / 2 }; }
  toWorld(x, y) { return { x: (x - this.w / 2) / this.scale + this.cx, y: (y - this.h / 2) / this.scale + this.cy }; }
  bind() {
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.c);
    this.c.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.offsetX, e.offsetY); }, { passive: false });
    this.c.addEventListener('pointerdown', e => { try { this.c.setPointerCapture(e.pointerId); } catch { } this.pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY, sx: e.offsetX, sy: e.offsetY }); this.dragged = false; this.pinchD = null; });
    this.c.addEventListener('pointermove', e => {
      const p = this.pointers.get(e.pointerId); if (!p) return;
      const dx = e.offsetX - p.x, dy = e.offsetY - p.y; p.x = e.offsetX; p.y = e.offsetY;
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8) this.dragged = true;
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinchD) this.zoomBy(d / this.pinchD, (a.x + b.x) / 2, (a.y + b.y) / 2); this.pinchD = d;
      } else if (this.big && this.dragged) { this.cx -= dx / this.scale; this.cy -= dy / this.scale; }
    });
    const up = e => {
      const p = this.pointers.get(e.pointerId); this.pointers.delete(e.pointerId);
      if (p && !this.dragged && this.pointers.size === 0) this.tap(e.offsetX, e.offsetY);
      if (this.pointers.size < 2) this.pinchD = null;
    };
    this.c.addEventListener('pointerup', up); this.c.addEventListener('pointercancel', e => this.pointers.delete(e.pointerId));
  }
  tap(x, y) {
    if (this.anim) { this.anim.skip = true; return; }
    const w = this.toWorld(x, y); let best = null, bd = 26;
    for (const o of D.city.orte) { if (!this.zeigeOrt(o)) continue; const s = this.toScreen(o.x, o.y); const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = { typ: 'ort', ort: o }; } }
    for (const a of S.autos) { if (!a.ort?.edge) continue; const p = edgePoint(a.ort.edge, a.ort.t), s = this.toScreen(p.x, p.y), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = { typ: 'auto', auto: a, x: p.x, y: p.y }; } }
    this.onTap(best, w);
  }
  zeigeOrt(o) {
    if (!this.filter || this.filter === 'alle') return true;
    const F = { laeden: ['supermarkt', 'kiosk', 'kleidung', 'imbiss', 'cafe', 'pizzeria', 'bar'], hehler: ['hehler', 'lackiererei'], garagen: ['garage', 'wohnung', 'motel', 'herberge'], jobs: ['pizzeria', 'arbeit', 'fitness'] };
    if (this.filter === 'quest') return aktiveQuestZiele().includes(o.id);
    if (this.filter === 'garagen' && ['BET-08', 'KAI-05'].includes(o.id)) return true; // Garagen mit Bar-Typ (Garagenhof, Bootsschuppen)
    return (F[this.filter] || []).includes(o.typ);
  }
  spielerXY() { if (this.anim) return this.anim.pos; return edgePoint(S.pos.edge, S.pos.t); }
  // Punkt entlang einer Route bewegen; stopAt = Anteil (0–1), an dem gestoppt wird
  animiere(punkte, dauerMs, stopAt = 1) {
    return new Promise(res => {
      const seg = []; let tot = 0;
      for (let i = 1; i < punkte.length; i++) { const d = Math.hypot(punkte[i].x - punkte[i - 1].x, punkte[i].y - punkte[i - 1].y); seg.push(d); tot += d; }
      const ziel = tot * stopAt;
      this.route = punkte; this.anim = { start: performance.now(), dauer: dauerMs * stopAt, pos: { ...punkte[0] }, skip: false, done: res, seg, punkte, ziel };
      this.follow = true;
    });
  }
  stepAnim(now) {
    const a = this.anim; let f = (now - a.start) / a.dauer; if (a.skip) f = 1; f = Math.min(1, f);
    const ease = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    let d = a.ziel * ease, i = 0;
    while (i < a.seg.length && d > a.seg[i]) { d -= a.seg[i]; i++; }
    if (i >= a.seg.length) a.pos = { ...a.punkte[a.punkte.length - 1] };
    else { const p = a.punkte[i], q = a.punkte[i + 1], t = a.seg[i] ? d / a.seg[i] : 0; a.pos = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; }
    if (f >= 1) { this.anim = null; this.route = null; a.done(); }
  }
  loop(now) {
    if (!this.running) return;
    if (this.anim) this.stepAnim(now);
    if (now - this.lastT > 30) { this.lastT = now; this.draw(now); }
    requestAnimationFrame(this.loop);
  }
  draw(now) {
    const ctx = this.ctx, s = this.scale, dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.follow) { const p = this.spielerXY(); this.cx = p.x; this.cy = p.y; }
    const nacht = istNacht();
    ctx.fillStyle = nacht ? '#0d2a45' : '#1b5a8a'; ctx.fillRect(0, 0, this.w, this.h);
    ctx.save(); ctx.translate(this.w / 2, this.h / 2); ctx.scale(s, s); ctx.translate(-this.cx, -this.cy);
    const lw = px => px / s;
    // Stadtteile
    for (const d of D.city.stadtteile) {
      ctx.beginPath(); d.poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
      ctx.fillStyle = mix(d.farbe, nacht ? '#121018' : '#2a2730', d.detail ? 0.72 : 0.82); ctx.fill();
      ctx.strokeStyle = mix(d.farbe, '#000', 0.3); ctx.lineWidth = lw(2); ctx.setLineDash(d.detail ? [] : [lw(6), lw(4)]); ctx.stroke(); ctx.setLineDash([]);
    }
    // Strand + Insel
    ctx.fillStyle = '#e9d48a'; ctx.beginPath(); D.city.strand.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
    for (const i of D.city.inseln) { ctx.beginPath(); ctx.ellipse(i.x, i.y, i.rx, i.ry, 0, 0, Math.PI * 2); ctx.fillStyle = '#6b6f76'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = lw(2); ctx.stroke(); }
    // Straßen
    const W = { hauptstrasse: 5, nebenstrasse: 3.4, gasse: 1.8, fussweg: 1.6, schnellstrasse: 6.5, bruecke: 5 };
    ctx.lineCap = 'round';
    for (const pass of [0, 1]) for (const e of D.city.abschnitte) {
      const a = D.node.get(e.von), b = D.node.get(e.nach);
      const w = W[e.typ] || 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      if (pass === 0) { ctx.strokeStyle = '#0c0a10'; ctx.lineWidth = lw(w + 2.4); ctx.stroke(); }
      else { ctx.strokeStyle = e.typ === 'schnellstrasse' ? '#ffcc33' : e.typ === 'fussweg' ? '#c9b48a' : e.typ === 'gasse' ? '#9b93a6' : nacht ? '#bdb6c9' : '#f1ece0'; ctx.lineWidth = lw(w); ctx.stroke(); }
    }
    // Route
    const R = this.route || this.vorschau;
    if (R) { ctx.beginPath(); R.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.strokeStyle = '#ff7a1e'; ctx.lineWidth = lw(4); ctx.setLineDash([lw(8), lw(6)]); ctx.stroke(); ctx.setLineDash([]); }
    // Suchkreis
    const st = sterne();
    if (st && S.fahndung.kreis) {
      const k = S.fahndung.kreis, r = sternInfo(st).radius, puls = 0.5 + 0.5 * Math.sin(now / 300);
      ctx.beginPath(); ctx.arc(k.x, k.y, r, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,40,60,${0.12 + 0.1 * puls})`; ctx.fill();
      ctx.strokeStyle = `rgba(255,60,80,${0.6 + 0.4 * puls})`; ctx.lineWidth = lw(3); ctx.setLineDash([lw(10), lw(6)]); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    // Symbole in Bildschirm-Koordinaten (konstante Größe)
    const R0 = Math.max(7, Math.min(13, 6 + s * 6));
    if (s > 1 / 7) {
      ctx.font = `700 ${Math.round(R0 * 0.9)}px "Nunito Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const n of D.city.knoten) if (n.halt) { const p = this.toScreen(n.x, n.y); if (offscreen(p, this)) continue; ctx.fillStyle = '#36c0ff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); ctx.strokeRect(p.x - 4, p.y - 4, 8, 8); }
    }
    // Ziele: Hauptstory = großer goldener Stern, Nebenmission = kleiner weißer Stern, Angebot = kleines „!“ (Testbericht 92 Nr. 22)
    const ziele = kartenZieleDetail(); const zielArt = new Map();
    for (const z of ziele) { const alt = zielArt.get(z.ort); const rang = z.haupt ? 3 : z.angebot ? 1 : 2; if (!alt || rang > alt) zielArt.set(z.ort, rang); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sichtbar = [];
    for (const o of D.city.orte) {
      if (!this.zeigeOrt(o)) continue;
      const p = this.toScreen(o.x, o.y); if (offscreen(p, this)) continue;
      sichtbar.push([o, p]);
      const offen = istOffen(o);
      ctx.beginPath(); ctx.arc(p.x, p.y, R0, 0, Math.PI * 2); ctx.fillStyle = offen ? ortFarbe(o.typ) : '#55505e'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#111'; ctx.stroke();
      ctx.fillStyle = '#111'; ctx.font = `800 ${Math.round(R0 * 0.82)}px "Nunito Sans", sans-serif`; ctx.fillText(ortSymbol(o.typ), p.x, p.y + 1);
      const za = zielArt.get(o.id);
      if (za === 3) drawStar(ctx, p.x + R0, p.y - R0, 9, '#ffe14d');
      else if (za === 2) drawStar(ctx, p.x + R0, p.y - R0, 6, '#ffffff');
      else if (za === 1) { ctx.beginPath(); ctx.arc(p.x + R0, p.y - R0, 5, 0, Math.PI * 2); ctx.fillStyle = '#36c0ff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.fillStyle = '#111'; ctx.font = '800 8px "Nunito Sans", sans-serif'; ctx.fillText('!', p.x + R0, p.y - R0 + 0.5); }
    }
    // Namen ohne Überlappung: Ziele zuerst, dann der Rest; unter oder über dem Pin, am Rand eingerückt, sonst weglassen
    if (this.big && s > 1 / 5) {
      ctx.font = '700 11px "Nunito Sans", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
      const W = this.w, H = this.h;
      const belegt = sichtbar.map(([, p]) => ({ x0: p.x - R0, x1: p.x + R0, y0: p.y - R0, y1: p.y + R0 }));
      const frei = r => r.x0 >= 2 && r.x1 <= W - 2 && r.y0 >= 2 && r.y1 <= H - 2 && !belegt.some(b => r.x0 < b.x1 && r.x1 > b.x0 && r.y0 < b.y1 && r.y1 > b.y0);
      sichtbar.sort((a, b) => (zielArt.get(b[0].id) || 0) - (zielArt.get(a[0].id) || 0));
      for (const [o, p] of sichtbar) {
        const nm = S.ortZustand?.[o.id] === 'baufeld' ? 'Baufeld' : o.name;
        const w = ctx.measureText(nm).width + 4, h = 13;
        for (const dy of [R0 + 9, -(R0 + 9)]) {
          let cx = Math.min(Math.max(p.x, w / 2 + 3), W - w / 2 - 3);
          const r = { x0: cx - w / 2, x1: cx + w / 2, y0: p.y + dy - h / 2, y1: p.y + dy + h / 2 };
          if (!frei(r)) continue;
          belegt.push(r); ctx.strokeText(nm, cx, p.y + dy); ctx.fillText(nm, cx, p.y + dy); break;
        }
      }
    }
    if (this.big || s <= 1 / 7) {
      ctx.font = `${this.big ? 20 : 15}px Bangers, Impact, sans-serif`;
      for (const d of D.city.stadtteile) { const p = this.toScreen(d.mitte[0], d.mitte[1]); if (offscreen(p, this, 80)) continue; ctx.fillStyle = d.detail ? '#fff' : 'rgba(255,255,255,.7)'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4; const t = d.name.toUpperCase() + (d.detail ? '' : ' (bald)'); const hw = ctx.measureText(t).width / 2 + 6; const x = Math.min(Math.max(p.x, hw), this.w - hw); ctx.strokeText(t, x, p.y); ctx.fillText(t, x, p.y); } // Bezirksnamen nicht am Rand abschneiden
    }
    // Eigene Autos
    for (const a of S.autos) {
      if (!a.ort?.edge) continue; const q = edgePoint(a.ort.edge, a.ort.t), p = this.toScreen(q.x, q.y); if (offscreen(p, this)) continue;
      ctx.fillStyle = D.farbe[a.farbe] || '#f00'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; roundRect(ctx, p.x - 9, p.y - 5, 18, 10, 3); ctx.fill(); ctx.stroke();
    }
    // Ziel
    if (this.target) { const p = this.toScreen(this.target.x, this.target.y); drawPin(ctx, p.x, p.y); }
    // Spieler-Punkt
    const pp = this.toScreen(...Object.values(this.spielerXY()));
    const puls = 0.5 + 0.5 * Math.sin(now / 250);
    ctx.beginPath(); ctx.arc(pp.x, pp.y, 11 + 5 * puls, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,225,77,.35)'; ctx.fill();
    ctx.beginPath(); ctx.arc(pp.x, pp.y, 8, 0, Math.PI * 2); ctx.fillStyle = '#ffe14d'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#111'; ctx.stroke();
    if (st) { ctx.beginPath(); ctx.arc(pp.x, pp.y, 3, 0, Math.PI * 2); ctx.fillStyle = now % 600 < 300 ? '#ff2b45' : '#2b6bff'; ctx.fill(); }
  }
}
function offscreen(p, m, pad = 20) { return p.x < -pad || p.y < -pad || p.x > m.w + pad || p.y > m.h + pad; }
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawStar(ctx, x, y, r, col) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke(); }
function drawPin(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y - 18, 9, Math.PI * 0.75, Math.PI * 0.25); ctx.closePath(); ctx.fillStyle = '#ff3d6e'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 18, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); }
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t), g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t), bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}
export const ZOOMSTUFEN = ZOOM;
