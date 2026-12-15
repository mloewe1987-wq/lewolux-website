// Klickwerk – Xbox-/Gamepad-Steuerung: Menüs per Steuerkreuz, Bauen mit Tasten und Sticks
let H = null, prev = [], focus = null, rep = { t: 0, d: '' };
export function initPad(hooks) {
  H = hooks;
  addEventListener('gamepadconnected', () => document.body.classList.add('pad'));
  addEventListener('pointerdown', () => { document.body.classList.remove('pad'); if (focus) focus.classList.remove('pfocus'); focus = null; });
  requestAnimationFrame(loop);
}
const btn = (gp, i) => gp.buttons[i] && gp.buttons[i].pressed;
function visible(el) { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !el.disabled && getComputedStyle(el).visibility !== 'hidden'; }
function candidates() {
  const root = H.top(); if (!root) return [];
  return [...root.querySelectorAll('button,[data-nav],input')].filter(visible);
}
function setFocus(el) {
  if (focus) focus.classList.remove('pfocus');
  focus = el; if (!el) return;
  el.classList.add('pfocus'); el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  if (el.tagName === 'INPUT') el.focus();
}
function move(dir) {
  const list = candidates(); if (!list.length) return;
  if (!focus || !list.includes(focus)) return setFocus(list.find((e) => e.hasAttribute('data-default')) || list[0]);
  const a = focus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bd = 1e9;
  for (const el of list) {
    if (el === focus) continue;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, dx = x - ax, dy = y - ay;
    const ok = dir === 'r' ? dx > 4 : dir === 'l' ? dx < -4 : dir === 'd' ? dy > 4 : dy < -4;
    if (!ok) continue;
    const main = dir === 'r' || dir === 'l' ? Math.abs(dx) : Math.abs(dy), side = dir === 'r' || dir === 'l' ? Math.abs(dy) : Math.abs(dx);
    const d = main + side * 2.2;
    if (d < bd) { bd = d; best = el; }
  }
  if (best) setFocus(best);
}
function loop() {
  requestAnimationFrame(loop);
  const gps = navigator.getGamepads ? navigator.getGamepads() : []; const gp = [...gps].find((g) => g && g.connected);
  if (!gp) return;
  const now = performance.now();
  const pressed = gp.buttons.map((b) => b.pressed);
  const edge = (i) => pressed[i] && !prev[i];
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, rx = gp.axes[2] || 0, ry = gp.axes[3] || 0;
  const rp = H.rip && H.rip();
  if (rp) { rp.pad(pressed[0], edge(0), edge(1)); prev = pressed; return; }
  const b = H.build && H.build(), f = H.free && H.free();
  if (b) {
    if (edge(0)) b.placeSel();
    if (edge(3)) b.placeSelAll();
    if (edge(2)) b.hint();
    if (edge(4) || edge(14)) b.cycle(-1);
    if (edge(5) || edge(15)) b.cycle(1);
    if (edge(1) || edge(9)) H.pause();
    const lt = gp.buttons[6] ? gp.buttons[6].value : 0, rt = gp.buttons[7] ? gp.buttons[7].value : 0;
    const dz = (v) => (Math.abs(v) > 0.15 ? v : 0);
    H.orbit(dz(rx || ax) * -0.035, dz(ry || ay) * -0.025, 1 + (lt - rt) * 0.025);
  } else if (f) {
    f.pad(gp, edge, pressed);
  } else {
    const dir = (pressed[12] || ay < -0.5) ? 'u' : (pressed[13] || ay > 0.5) ? 'd' : (pressed[14] || ax < -0.5) ? 'l' : (pressed[15] || ax > 0.5) ? 'r' : '';
    if (dir) {
      if (rep.d !== dir) { rep = { d: dir, t: now + 380 }; move(dir); }
      else if (now > rep.t) { rep.t = now + 140; move(dir); }
    } else rep.d = '';
    if (edge(0)) { if (!focus || !candidates().includes(focus)) move('d'); else focus.click(); }
    if (edge(1)) H.back();
    const sx = Math.abs(rx) > 0.2 ? rx : 0, sy = Math.abs(ry) > 0.2 ? ry : 0;
    if (sx || sy) H.orbit(-sx * 0.03, -sy * 0.02, 0);
    const sc = H.top() && H.top().querySelector('.sheet .grid, .slist, .passl, .shelf, .achs');
    if (sc && Math.abs(ry) > 0.3) sc.parentElement.scrollBy(0, ry * 14);
  }
  prev = pressed;
}
