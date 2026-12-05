// Ring Legends Idle – Verbindung zum Lewolux-Server (Cloudflare Worker /api/rli)
const BASE = (window.RLI_API || '') + '/api/rli';
export const net = {
  token: null, online: false, lastErr: '',
  async call(path, body = {}, timeout = 9000) {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, token: this.token }), signal: ctl.signal });
      const j = await r.json().catch(() => ({ ok: false, error: 'bad-json' }));
      this.online = true;
      if (!j.ok) this.lastErr = j.error || 'Fehler';
      return j;
    } catch (e) {
      this.online = false; this.lastErr = 'offline';
      return { ok: false, error: 'offline' };
    } finally { clearTimeout(tm); }
  },
  beacon(path, body) {
    try { return navigator.sendBeacon(BASE + path, new Blob([JSON.stringify({ ...body, token: this.token })], { type: 'application/json' })); } catch (e) { return false; }
  },
};
