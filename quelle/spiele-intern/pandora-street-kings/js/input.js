// Xbox-Controller (Gamepad-API) + Tastatur: räumliche Fokus-Navigation über [data-nav]-Elemente der obersten Ebene
let api = {};
export function initInput(handlers) {
  api = handlers;
  window.addEventListener('keydown', onKey);
  let pollt = false;
  window.addEventListener('gamepadconnected', () => { document.body.classList.add('gamepad'); fokusReset(); if (!pollt) { pollt = true; requestAnimationFrame(poll); } });
}
function ebene() {
  const co = document.getElementById('comic'); if (co && !co.hidden) { const sz0 = document.getElementById('szene'); if (sz0 && !sz0.hidden) return sz0; return co; }
  const sz = document.getElementById('szene'); if (sz && !sz.hidden) return sz;
  const bl = document.getElementById('blatt'); if (bl && !bl.hidden) return bl;
  const t = document.getElementById('screen-title'); if (t && !t.hidden) return t;
  return document.getElementById('screen-game');
}
function kandidaten() {
  return [...ebene().querySelectorAll('[data-nav], button:not([disabled]), input, textarea, select')].filter(e => !e.disabled && e.offsetParent !== null && !e.closest('[hidden]'));
}
export function fokusReset() {
  requestAnimationFrame(() => {
    const k = kandidaten(); const akt = document.activeElement;
    if (k.includes(akt)) return;
    if (!document.body.classList.contains('gamepad') && !document.body.classList.contains('tastatur')) return;
    const e = ebene(); const first = e.querySelector('.akt[data-nav]:not([disabled]), .opt[data-nav]:not([disabled])') || e.querySelector('#panel [data-nav]:not([disabled]), #blatt [data-nav]:not([disabled])') || e.querySelector('[data-nav]:not([disabled])');
    (first || k[0])?.focus({ preventScroll: false });
  });
}
function bewege(dx, dy) {
  const k = kandidaten(); if (!k.length) return;
  const akt = document.activeElement;
  // Regler (Lautstärke): links/rechts verstellt den Wert statt den Fokus zu wechseln
  if (dx && akt?.matches?.('input[type=range]') && k.includes(akt)) {
    const st = +akt.step || 1, v = Math.max(+akt.min, Math.min(+akt.max, +akt.value + dx * st * 2));
    if (v !== +akt.value) { akt.value = v; akt.dispatchEvent(new Event('input', { bubbles: true })); akt.dispatchEvent(new Event('change', { bubbles: true })); }
    return;
  }
  // Ohne Fokus zuerst in die Aktionsliste/Optionen, nicht in die Minimap-Knöpfe (Testbericht 92 Nr. 21)
  if (!k.includes(akt)) { (ebene().querySelector('.akt[data-nav]:not([disabled]), .opt[data-nav]:not([disabled])') || ebene().querySelector('#panel [data-nav]:not([disabled]), #blatt [data-nav]:not([disabled])') || k[0]).focus(); return; }
  const r = akt.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = Infinity;
  for (const e of k) {
    if (e === akt) continue;
    // Regler zählen mit ihrer ganzen Zeile (Label), damit sie beim Hoch/Runter nicht übersprungen werden
    const q = (e.matches('input[type=range]') && e.closest('label') || e).getBoundingClientRect(), ex = q.left + q.width / 2, ey = q.top + q.height / 2;
    const vx = ex - cx, vy = ey - cy;
    const haupt = dx ? vx * dx : vy * dy; if (haupt <= 2) continue;
    // quer = Lücke zwischen den Kanten (0, wenn sie sich überdecken) + kleiner Anteil Mittelpunkt-Versatz
    const luecke = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right);
    const quer = luecke * 2.5 + (dx ? Math.abs(vy) : Math.abs(vx)) * 0.4;
    const s = haupt + quer; if (s < bs) { bs = s; best = e; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
function ok() { const a = document.activeElement; if (a && a !== document.body) a.click(); }
function zurueck() {
  const co = document.getElementById('comic'); if (co && !co.hidden && document.getElementById('szene').hidden) { const w = [...co.querySelectorAll('.opt:not([disabled])')].find(b => /Weiter|Abschließen/.test(b.textContent)); if (w) w.click(); return; }
  const sz = document.getElementById('szene');
  if (!sz.hidden) { const opts = [...sz.querySelectorAll('.opt:not([disabled])')]; const z = opts.find(b => /Zurück|Schließen|Doch nicht|Später|Lassen|Alles klar|Weiter$/.test(b.textContent)); if (z) z.click(); return; }
  const appZurueck = document.querySelector('#blatt:not([hidden]) .app-zurueck'); if (appZurueck) return appZurueck.click(); // im Handy: B = zurück zum Home-Bildschirm
  if (!document.getElementById('blatt').hidden) return api.schliesseBlatt?.();
  api.zurueck?.();
}
function onKey(e) {
  if (e.target.matches('input[type=text], textarea')) { if (e.key === 'Escape') e.target.blur(); return; }
  document.body.classList.add('tastatur');
  const k = e.key;
  const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  if (map[k]) { e.preventDefault(); return bewege(...map[k]); }
  if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); return zurueck(); }
  if (k === 'Enter' || k === ' ') { if (document.activeElement?.tagName === 'BUTTON') return; e.preventDefault(); return ok(); }
  if (k === 'm' || k === 'M') return api.karte?.();
  if (k === 'h' || k === 'H') return api.handy?.();
  if (k === 'q' || k === 'Q') return api.tab?.(-1);
  if (k === 'e' || k === 'E') return api.tab?.(1);
  if (/^[1-9]$/.test(k) && ebene().id === 'screen-game') { const b = document.querySelectorAll('#panel .akt:not([disabled])')[+k - 1]; b?.click(); }
}
// Gamepad-Abfrage
let prev = {}, wiederhol = {};
function poll(t) {
  const gp = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (gp) {
    const b = i => !!gp.buttons[i]?.pressed;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    const zust = { up: b(12) || ay < -0.5, down: b(13) || ay > 0.5, left: b(14) || ax < -0.5, right: b(15) || ax > 0.5, A: b(0), B: b(1), X: b(2), Y: b(3), LB: b(4), RB: b(5), LT: (gp.buttons[6]?.value || 0) > 0.5, RT: (gp.buttons[7]?.value || 0) > 0.5, view: b(8), menu: b(9) };
    const neu = k => zust[k] && (!prev[k] || (['up', 'down', 'left', 'right'].includes(k) && t - (wiederhol[k] || 0) > 220));
    for (const k of Object.keys(zust)) if (neu(k)) {
      wiederhol[k] = t + (prev[k] ? 0 : 200);
      if (k === 'up') bewege(0, -1); if (k === 'down') bewege(0, 1); if (k === 'left') bewege(-1, 0); if (k === 'right') bewege(1, 0);
      if (k === 'A') ok(); if (k === 'B') zurueck(); if (k === 'X') api.karte?.(); if (k === 'Y') api.handy?.();
      if (k === 'LB') api.tab?.(-1); if (k === 'RB') api.tab?.(1); if (k === 'LT') api.zoom?.(1 / 1.6); if (k === 'RT') api.zoom?.(1.6);
      if (k === 'menu') api.handy?.(); if (k === 'view') api.inventar?.();
    }
    prev = zust;
  }
  requestAnimationFrame(poll);
}
