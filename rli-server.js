// Ring Legends Idle – Server (Durable Object, SQLite). Wird von worker.js unter /api/rli/* angesprochen.
// Spielstände, Rangliste (PvP gegen gespeicherte Wrestler), Stables mit Wochen-Fehde.
// Datenschutz: nur Spielername und Spielstand, keine E-Mail, keine IP-Adressen gespeichert.
import * as C from "./quelle/spiele-intern/ring-legends-idle/core.js";

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const BAD = ["arsch", "fick", "fuck", "nazi", "hitler", "hure", "nutte", "schlampe", "wichser", "fotze", "spast", "behindert", "neger", "nigger", "kanake", "bitch", "cunt", "porn", "sex", "penis", "vagina", "missgeburt", "hurensohn", "opfer", "sieg heil", "88"];
const cleanName = (s, min = 3, max = 16) => {
  s = String(s || "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (s.length < min || s.length > max) return null;
  if (!/^[\p{L}\p{N} ._\-]+$/u.test(s)) return null;
  const l = s.toLowerCase().replace(/[^a-zäöüß0-9]/g, "").replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s");
  if (BAD.some((b) => l.includes(b.replace(/ /g, "")))) return null;
  return s;
};
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const rid = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)));
const CODE_CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code6 = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => CODE_CH[b % CODE_CH.length]).join("");
// Tag/Woche nach deutscher Zeit (für tägliche Grenzen und die Wochen-Fehde)
const berlin = (t = Date.now()) => new Date(t + (isSummer(t) ? 2 : 1) * 3600e3);
function isSummer(t) { const d = new Date(t), y = d.getUTCFullYear(); const lastSun = (m) => { const x = new Date(Date.UTC(y, m + 1, 0)); return Date.UTC(y, m, x.getUTCDate() - x.getUTCDay(), 1); }; return t >= lastSun(2) && t < lastSun(9); }
const dayKey = (t) => berlin(t).toISOString().slice(0, 10);
function weekKey(t = Date.now()) { const d = berlin(t); const day = (d.getUTCDay() + 6) % 7; const mon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)); return mon.toISOString().slice(0, 10); }
const prevWeek = (w) => new Date(Date.parse(w + "T00:00:00Z") - 7 * 864e5).toISOString().slice(0, 10);
const XP_CAP = { workout: 8, quests: 1, gift: 3, pvp: 30 };

export class RLIdle {
  constructor(state, env) {
    this.state = state; this.env = env; this.sql = state.storage.sql; this.lastSave = new Map(); this.regIp = new Map(); this.lastSay = new Map();
    state.blockConcurrencyWhile(async () => {
      this.sql.exec(`CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, tokh TEXT UNIQUE, name TEXT, created INT, seen INT, state TEXT, snap TEXT, power INT DEFAULT 0, trophies INT DEFAULT 0,
        pvp_day TEXT, pvp_left INT DEFAULT 0, offer TEXT, best_league INT DEFAULT 0, stable TEXT, xp_day TEXT, xp_cnt TEXT, flagged INT DEFAULT 0)`);
      this.sql.exec(`CREATE INDEX IF NOT EXISTS p_tro ON players(trophies)`);
      this.sql.exec(`CREATE TABLE IF NOT EXISTS stables(id TEXT PRIMARY KEY, name TEXT, name_lc TEXT UNIQUE, motto TEXT, code TEXT UNIQUE, leader TEXT, lv INT DEFAULT 1, xp INT DEFAULT 0, wxp INT DEFAULT 0, week TEXT, created INT, settled TEXT)`);
      this.sql.exec(`CREATE TABLE IF NOT EXISTS members(player TEXT PRIMARY KEY, stable TEXT, xp INT DEFAULT 0, wxp INT DEFAULT 0, week TEXT, joined INT)`);
      this.sql.exec(`CREATE INDEX IF NOT EXISTS m_st ON members(stable)`);
      this.sql.exec(`CREATE TABLE IF NOT EXISTS wars(week TEXT, a TEXT, b TEXT, PRIMARY KEY(week, a))`);
      this.sql.exec(`CREATE TABLE IF NOT EXISTS hist(stable TEXT, week TEXT, wxp INT, PRIMARY KEY(stable, week))`);
      this.sql.exec(`CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY AUTOINCREMENT, stable TEXT, player TEXT, name TEXT, text TEXT, t INT)`);
      this.sql.exec(`CREATE INDEX IF NOT EXISTS c_st ON chat(stable, id)`);
      this.sql.exec(`CREATE TABLE IF NOT EXISTS claims(id INTEGER PRIMARY KEY AUTOINCREMENT, player TEXT, gems INT, text TEXT, created INT)`);
    });
  }
  // ---------- Stable-Chat ----------
  stableChat(me, b) {
    const m = this.one("SELECT stable FROM members WHERE player=?", me.id);
    if (!m) return J({ ok: false, error: "nostable" });
    const since = Math.max(0, Math.floor(Number(b.since) || 0));
    const rows = this.all("SELECT id,name,text,t,player FROM chat WHERE stable=? AND id>? ORDER BY id DESC LIMIT 60", m.stable, since).reverse();
    return J({ ok: true, msgs: rows.map((r) => ({ id: r.id, name: r.name, text: r.text, t: r.t, me: r.player === me.id })) });
  }
  stableSay(me, b) {
    const m = this.one("SELECT stable FROM members WHERE player=?", me.id);
    if (!m) return J({ ok: false, error: "nostable" });
    let text = String(b.text || "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    if (!text) return J({ ok: false, error: "empty" });
    for (const w of BAD) if (w.length > 2) text = text.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "★".repeat(w.length));
    const last = this.lastSay.get(me.id) || 0;
    if (Date.now() - last < 1200) return J({ ok: false, error: "slow" });
    this.lastSay.set(me.id, Date.now());
    this.sql.exec("INSERT INTO chat(stable,player,name,text,t) VALUES(?,?,?,?,?)", m.stable, me.id, me.name, text, Date.now());
    this.sql.exec("DELETE FROM chat WHERE stable=? AND id NOT IN (SELECT id FROM chat WHERE stable=? ORDER BY id DESC LIMIT 120)", m.stable, m.stable);
    return this.stableChat(me, { since: Number(b.since) || 0 });
  }
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }

  async fetch(req) {
    const url = new URL(req.url);
    if (req.method !== "POST") return J({ ok: false, error: "method" }, 405);
    const len = +(req.headers.get("content-length") || 0);
    if (len > 400000) return J({ ok: false, error: "size" }, 413);
    let b; try { b = await req.json(); } catch (e) { return J({ ok: false, error: "json" }, 400); }
    const path = url.pathname.replace(/^\/api\/rli/, "");
    try {
      if (path === "/register") return this.register(b, req);
      const me = b.token && typeof b.token === "string" && b.token.length >= 32 ? this.one("SELECT * FROM players WHERE tokh=?", await sha(b.token)) : null;
      if (!me) return J({ ok: false, error: "token" }, 401);
      this.sql.exec("UPDATE players SET seen=? WHERE id=?", Date.now(), me.id);
      switch (path) {
        case "/save": return this.save(me, b);
        case "/load": return J({ ok: true, state: me.state ? JSON.parse(me.state) : null });
        case "/rename": { const n = cleanName(b.name); if (!n) return J({ ok: false, error: "name" }); this.sql.exec("UPDATE players SET name=? WHERE id=?", n, me.id); return J({ ok: true }); }
        case "/pvp/list": return this.pvpList(me);
        case "/pvp/fight": return this.pvpFight(me, b);
        case "/pvp/top": return this.pvpTop(me);
        case "/stable/info": return this.stableInfo(me);
        case "/stable/create": return this.stableCreate(me, b);
        case "/stable/join": return this.stableJoin(me, b);
        case "/stable/leave": return this.stableLeave(me);
        case "/stable/top": return this.stableTop(me);
        case "/stable/xp": return this.stableXpReq(me, b);
        case "/stable/chat": return this.stableChat(me, b);
        case "/stable/say": return this.stableSay(me, b);
      }
      return J({ ok: false, error: "path" }, 404);
    } catch (e) { return J({ ok: false, error: "server", msg: String(e && e.message || e).slice(0, 200) }, 500); }
  }

  /* ---------- Konto ---------- */
  async register(b, req) {
    const name = cleanName(b.name); if (!name) return J({ ok: false, error: "name" });
    const ip = req.headers.get("x-rli-ip") || "x", d = dayKey();
    const k = ip + d, n = (this.regIp.get(k) || 0) + 1; this.regIp.set(k, n);
    if (this.regIp.size > 5000) this.regIp.clear();
    if (n > 30) return J({ ok: false, error: "limit" }, 429);
    const token = rid(24), id = rid(8);
    this.sql.exec("INSERT INTO players(id,tokh,name,created,seen,pvp_day,pvp_left) VALUES(?,?,?,?,?,?,?)", id, await sha(token), name, Date.now(), Date.now(), d, C.PVP_PER_DAY);
    return J({ ok: true, token, id, name });
  }
  save(me, b) {
    const now = Date.now();
    if (now - (this.lastSave.get(me.id) || 0) < 4000) return J({ ok: true, trophies: me.trophies, stable: this.stableBrief(me), throttled: true });
    this.lastSave.set(me.id, now);
    if (this.lastSave.size > 20000) this.lastSave.clear();
    const st = b.state && typeof b.state === "object" ? JSON.stringify(b.state) : null;
    if (st && st.length > 300000) return J({ ok: false, error: "size" });
    let snap = null, power = me.power, flagged = me.flagged;
    if (b.snap && b.snap.st) {
      const s = sanitizeSnap(b.snap, me.name);
      if (s) {
        snap = JSON.stringify(s); power = s.power;
        // Plausibilität: Kraft darf nicht weit über dem liegen, was der Koffer hergibt
        const k = b.state && Number(b.state.koffer) || 1, pr = b.state && Number(b.state.prestige) || 0;
        const cap = C.power(C.expectedStats(Math.min(200, k + pr * C.PRESTIGE_ILV + 4))) * 15;
        flagged = power > cap ? 1 : 0;
      }
    }
    this.sql.exec("UPDATE players SET state=COALESCE(?,state), snap=COALESCE(?,snap), power=?, flagged=? WHERE id=?", st, snap, power, flagged, me.id);
    const claims = this.all("SELECT id,gems,text FROM claims WHERE player=?", me.id);
    if (claims.length) this.sql.exec("DELETE FROM claims WHERE player=?", me.id);
    this.settle(me);
    return J({ ok: true, trophies: me.trophies, stable: this.stableBrief(me), claim: claims.length ? claims : undefined });
  }

  /* ---------- Rangliste ---------- */
  refreshDay(me) {
    const d = dayKey();
    if (me.pvp_day !== d) { this.sql.exec("UPDATE players SET pvp_day=?, pvp_left=?, xp_day=?, xp_cnt=? WHERE id=?", d, C.PVP_PER_DAY, d, "{}", me.id); me.pvp_day = d; me.pvp_left = C.PVP_PER_DAY; me.xp_day = d; me.xp_cnt = "{}"; }
  }
  pvpList(me) {
    this.refreshDay(me);
    if (!me.snap) return J({ ok: false, error: "nosnap" });
    const t = me.trophies, since = Date.now() - 21 * 864e5;
    let opps = [];
    for (const w of [120, 300, 700, 2000, 100000]) {
      opps = this.all("SELECT DISTINCT id,name,trophies,power,snap,stable FROM players WHERE id!=? AND snap IS NOT NULL AND flagged=0 AND seen>? AND trophies BETWEEN ? AND ? ORDER BY RANDOM() LIMIT 3", me.id, since, t - w, t + w);
      opps = opps.filter((o, i, a) => a.findIndex((x) => x.id === o.id) === i);
      if (opps.length >= 3) break;
    }
    const mySnap = JSON.parse(me.snap);
    const list = opps.map((o) => { let wr = 'rookie'; try { wr = JSON.parse(o.snap).wr || 'rookie'; } catch (e) {} return { id: o.id, name: o.name, trophies: o.trophies, power: o.power, stable: this.stableName(o.stable), wr }; });
    // Zu wenig echte Spieler? Dann trainierte Sparringspartner (klar markiert)
    while (list.length < 3) {
      const seed = (Math.random() * 1e9) | 0, f = 0.82 + (seed % 1000) / 1000 * 0.33;
      const bt = Math.max(0, t + Math.round(((seed % 300) - 150)));
      list.push({ id: "bot:" + seed + ":" + bt + ":" + Math.round(f * 1000), name: BOTNAMES[seed % BOTNAMES.length] + " (Sparring)", trophies: bt, power: Math.round(mySnap.power * f), stable: "", wr: Object.keys(C.WRESTLERS)[seed % 10] });
    }
    this.sql.exec("UPDATE players SET offer=? WHERE id=?", JSON.stringify(list.map((x) => x.id)), me.id);
    const rank = (this.one("SELECT COUNT(*) AS n FROM players WHERE trophies>? AND flagged=0", t) || { n: 0 }).n + 1;
    return J({ ok: true, opps: list, left: me.pvp_left, trophies: t, rank });
  }
  pvpFight(me, b) {
    this.refreshDay(me);
    if (me.pvp_left < 1) return J({ ok: false, error: "limit" });
    const offer = me.offer ? JSON.parse(me.offer) : [];
    if (!offer.includes(b.opp)) return J({ ok: false, error: "offer" });
    if (!me.snap) return J({ ok: false, error: "nosnap" });
    const mine = JSON.parse(me.snap);
    let opp, oppT;
    if (String(b.opp).startsWith("bot:")) {
      const [, seed, bt, f] = String(b.opp).split(":").map(Number);
      const r = C.rng(seed);
      const st = {}; for (const k in mine.st) st[k] = ["hp", "atk", "def"].includes(k) ? Math.round(mine.st[k] * (f / 1000) * (0.9 + r() * 0.2)) : mine.st[k];
      opp = { name: BOTNAMES[seed % BOTNAMES.length], st, look: { seed }, moves: mine.moves.slice(0, 2), pets: [] };
      oppT = bt;
    } else {
      const o = this.one("SELECT name,trophies,snap FROM players WHERE id=?", b.opp);
      if (!o || !o.snap) return J({ ok: false, error: "opp" });
      opp = JSON.parse(o.snap); opp.name = o.name; oppT = o.trophies;
    }
    const seed = (crypto.getRandomValues(new Uint32Array(1))[0]) >>> 1;
    const res = C.simulate(mine, opp, seed);
    const win = res.win === "a";
    const delta = C.trophyDelta(me.trophies, oppT, win);
    const nt = Math.max(0, me.trophies + delta);
    const li = C.leagueOf(nt);
    let reward = 0, promoted = false;
    if (li > (me.best_league || 0)) { for (let i = (me.best_league || 0) + 1; i <= li; i++) reward += C.LEAGUES[i].reward; promoted = true; }
    else if (li > C.leagueOf(me.trophies)) promoted = true;
    this.sql.exec("UPDATE players SET trophies=?, pvp_left=pvp_left-1, offer=NULL, best_league=MAX(best_league,?) WHERE id=?", nt, li, me.id);
    if (win) this.addXp(me, "pvp", C.STABLE_XP.pvp);
    return J({ ok: true, seed, me: mine, opp, win, delta, trophies: nt, reward, promoted, left: me.pvp_left - 1 });
  }
  pvpTop(me) {
    const list = this.all("SELECT id,name,trophies,stable FROM players WHERE flagged=0 AND snap IS NOT NULL ORDER BY trophies DESC, power DESC LIMIT 50");
    return J({ ok: true, list: list.map((p) => ({ name: p.name, trophies: p.trophies, stable: this.stableName(p.stable), me: p.id === me.id })) });
  }

  /* ---------- Stables ---------- */
  stableName(id) { if (!id) return ""; const s = this.one("SELECT name FROM stables WHERE id=?", id); return s ? s.name : ""; }
  stableBrief(me) {
    const m = this.one("SELECT stable FROM members WHERE player=?", me.id);
    if (!m) return null;
    const s = this.one("SELECT name,lv FROM stables WHERE id=?", m.stable);
    return s ? { name: s.name, lv: s.lv } : null;
  }
  rollWeek(stableId) {
    const w = weekKey(), s = this.one("SELECT * FROM stables WHERE id=?", stableId);
    if (!s) return null;
    if (s.week !== w) {
      if (s.week) this.sql.exec("INSERT OR REPLACE INTO hist(stable,week,wxp) VALUES(?,?,?)", s.id, s.week, s.wxp);
      this.sql.exec("UPDATE stables SET week=?, wxp=0 WHERE id=?", w, s.id);
      s.week = w; s.wxp = 0;
    }
    return s;
  }
  addXp(me, kind, amount) {
    const m = this.one("SELECT * FROM members WHERE player=?", me.id);
    if (!m) return { ok: false, error: "nostable" };
    this.refreshDay(me);
    const cnt = JSON.parse(me.xp_cnt || "{}");
    if ((cnt[kind] || 0) >= (XP_CAP[kind] || 0)) return { ok: false, error: "cap" };
    cnt[kind] = (cnt[kind] || 0) + 1;
    this.sql.exec("UPDATE players SET xp_cnt=? WHERE id=?", JSON.stringify(cnt), me.id);
    me.xp_cnt = JSON.stringify(cnt);
    const s = this.rollWeek(m.stable); if (!s) return { ok: false, error: "nostable" };
    const w = weekKey();
    if (m.week !== w) this.sql.exec("UPDATE members SET week=?, wxp=0 WHERE player=?", w, me.id);
    this.sql.exec("UPDATE members SET xp=xp+?, wxp=wxp+? WHERE player=?", amount, amount, me.id);
    let xp = s.xp + amount, lv = s.lv;
    while (xp >= C.stableLvXp(lv) && lv < 100) { xp -= C.stableLvXp(lv); lv++; }
    this.sql.exec("UPDATE stables SET xp=?, lv=?, wxp=wxp+? WHERE id=?", xp, lv, amount, s.id);
    return { ok: true };
  }
  stableXpReq(me, b) {
    const kind = String(b.kind || "");
    if (!["workout", "quests", "gift"].includes(kind)) return J({ ok: false, error: "kind" });
    return J(this.addXp(me, kind, C.STABLE_XP[kind]));
  }
  ensureWar(stableId) {
    const w = weekKey();
    let war = this.one("SELECT * FROM wars WHERE week=? AND a=?", w, stableId);
    if (war) return war;
    // Gegner: ähnliches Level, noch ohne Fehde diese Woche
    const s = this.one("SELECT lv FROM stables WHERE id=?", stableId);
    const cand = this.all("SELECT id FROM stables WHERE id!=? AND id NOT IN (SELECT a FROM wars WHERE week=?) ORDER BY ABS(lv-?) ASC, RANDOM() LIMIT 1", stableId, w, s ? s.lv : 1);
    if (!cand.length) return null;
    this.sql.exec("INSERT OR IGNORE INTO wars(week,a,b) VALUES(?,?,?)", w, stableId, cand[0].id);
    this.sql.exec("INSERT OR IGNORE INTO wars(week,a,b) VALUES(?,?,?)", w, cand[0].id, stableId);
    return this.one("SELECT * FROM wars WHERE week=? AND a=?", w, stableId);
  }
  settle(me) {
    // Belohnung für die Fehde der letzten Woche (einmal pro Stable)
    const m = this.one("SELECT stable FROM members WHERE player=?", me.id);
    if (!m) return;
    const s = this.rollWeek(m.stable); if (!s) return;
    const pw = prevWeek(weekKey());
    if (s.settled === pw) return;
    this.sql.exec("UPDATE stables SET settled=? WHERE id=?", pw, s.id);
    const war = this.one("SELECT b FROM wars WHERE week=? AND a=?", pw, s.id);
    if (!war) return;
    const mine = (this.one("SELECT wxp FROM hist WHERE stable=? AND week=?", s.id, pw) || { wxp: 0 }).wxp;
    const riv = (this.one("SELECT wxp FROM hist WHERE stable=? AND week=?", war.b, pw) || { wxp: 0 }).wxp;
    if (mine > riv) {
      const rival = this.stableName(war.b) || "Rivale";
      for (const x of this.all("SELECT player FROM members WHERE stable=?", s.id)) this.sql.exec("INSERT INTO claims(player,gems,text,created) VALUES(?,?,?,?)", x.player, 300, `Fehde gegen ${rival} gewonnen!`, Date.now());
    }
  }
  stableInfo(me) {
    const m = this.one("SELECT * FROM members WHERE player=?", me.id);
    if (!m) {
      const open = this.all("SELECT s.name,s.motto,s.code,s.lv,(SELECT COUNT(*) FROM members WHERE stable=s.id) AS members FROM stables s ORDER BY s.lv DESC, s.xp DESC LIMIT 40")
        .filter((s) => s.members < C.STABLE_MAX).slice(0, 12);
      return J({ ok: true, stable: null, open });
    }
    const s = this.rollWeek(m.stable);
    if (!s) { this.sql.exec("DELETE FROM members WHERE player=?", me.id); return J({ ok: true, stable: null, open: [] }); }
    this.leaderCheck(s);
    const w = weekKey();
    const mem = this.all("SELECT m.player,m.xp,m.wxp,m.week,p.name,p.seen FROM members m JOIN players p ON p.id=m.player WHERE m.stable=?", s.id);
    const war = this.ensureWar(s.id);
    let warInfo = null;
    if (war) { const r = this.rollWeek(war.b); warInfo = { rivalName: r ? r.name : "?", rival: r ? r.wxp : 0, mine: s.wxp }; }
    const leader = this.one("SELECT leader FROM stables WHERE id=?", s.id).leader;
    return J({ ok: true, me: me.id, stable: { name: s.name, motto: s.motto, code: s.code, lv: s.lv, xp: s.xp, members: mem.length }, war: warInfo,
      members: mem.map((x) => ({ name: x.name, xp: x.xp, wxp: x.week === w ? x.wxp : 0, seen: x.seen, online: Date.now() - x.seen < 5 * 60e3, me: x.player === me.id, leader: x.player === leader })) });
  }
  leaderCheck(s) {
    // Inaktiver Chef (14 Tage)? Dann übernimmt automatisch das aktivste Mitglied
    const l = this.one("SELECT seen FROM players WHERE id=?", s.leader);
    if (l && Date.now() - l.seen < 14 * 864e5) return;
    const nx = this.one("SELECT m.player FROM members m JOIN players p ON p.id=m.player WHERE m.stable=? ORDER BY p.seen DESC, m.xp DESC LIMIT 1", s.id);
    if (nx) this.sql.exec("UPDATE stables SET leader=? WHERE id=?", nx.player, s.id);
  }
  stableCreate(me, b) {
    if (this.one("SELECT 1 FROM members WHERE player=?", me.id)) return J({ ok: false, error: "already" });
    const name = cleanName(b.name, 3, 22); if (!name) return J({ ok: false, error: "name" });
    const motto = (cleanName(b.motto, 1, 40) || "").slice(0, 40);
    if (this.one("SELECT 1 FROM stables WHERE name_lc=?", name.toLowerCase())) return J({ ok: false, error: "name" });
    let code; do { code = code6(); } while (this.one("SELECT 1 FROM stables WHERE code=?", code));
    const id = rid(8);
    this.sql.exec("INSERT INTO stables(id,name,name_lc,motto,code,leader,lv,xp,wxp,week,created,settled) VALUES(?,?,?,?,?,?,1,0,0,?,?,?)", id, name, name.toLowerCase(), motto, code, me.id, weekKey(), Date.now(), prevWeek(weekKey()));
    this.sql.exec("INSERT INTO members(player,stable,xp,wxp,week,joined) VALUES(?,?,0,0,?,?)", me.id, id, weekKey(), Date.now());
    this.sql.exec("UPDATE players SET stable=? WHERE id=?", id, me.id);
    return J({ ok: true, code });
  }
  stableJoin(me, b) {
    if (this.one("SELECT 1 FROM members WHERE player=?", me.id)) return J({ ok: false, error: "already" });
    const s = this.one("SELECT id FROM stables WHERE code=?", String(b.code || "").toUpperCase().slice(0, 6));
    if (!s) return J({ ok: false, error: "code" });
    const n = this.one("SELECT COUNT(*) AS n FROM members WHERE stable=?", s.id).n;
    if (n >= C.STABLE_MAX) return J({ ok: false, error: "full" });
    this.sql.exec("INSERT INTO members(player,stable,xp,wxp,week,joined) VALUES(?,?,0,0,?,?)", me.id, s.id, weekKey(), Date.now());
    this.sql.exec("UPDATE players SET stable=? WHERE id=?", s.id, me.id);
    return J({ ok: true });
  }
  stableLeave(me) {
    const m = this.one("SELECT stable FROM members WHERE player=?", me.id);
    if (!m) return J({ ok: true });
    this.sql.exec("DELETE FROM members WHERE player=?", me.id);
    this.sql.exec("UPDATE players SET stable=NULL WHERE id=?", me.id);
    const rest = this.one("SELECT player FROM members WHERE stable=? ORDER BY xp DESC LIMIT 1", m.stable);
    if (!rest) { this.sql.exec("DELETE FROM stables WHERE id=?", m.stable); this.sql.exec("DELETE FROM wars WHERE a=? OR b=?", m.stable, m.stable); }
    else this.sql.exec("UPDATE stables SET leader=? WHERE id=? AND leader=?", rest.player, m.stable, me.id);
    return J({ ok: true });
  }
  stableTop(me) {
    const mine = (this.one("SELECT stable FROM members WHERE player=?", me.id) || {}).stable;
    const list = this.all("SELECT s.id,s.name,s.lv,s.xp,(SELECT COUNT(*) FROM members WHERE stable=s.id) AS members FROM stables s ORDER BY s.lv DESC, s.xp DESC LIMIT 50");
    return J({ ok: true, list: list.map((s) => ({ name: s.name, lv: s.lv, xp: s.xp + Array.from({ length: s.lv - 1 }, (_, i) => C.stableLvXp(i + 1)).reduce((a, b) => a + b, 0), members: s.members, mine: s.id === mine })) });
  }
}
const BOTNAMES = ["Sparring-Sam", "Iron Ingo", "Coach Carla", "Matten-Max", "Tape-Tina", "Seil-Sepp", "Kurbel-Kai", "Brücken-Bea", "Hebel-Hugo", "Wurf-Wanda"];

function num(v, max) { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0; }
function sanitizeSnap(s, name) {
  const st = {};
  for (const k of ["hp", "atk", "def"]) st[k] = Math.round(num(s.st[k], 1e30));
  for (const k of ["reg", "crt", "cmb", "sta", "dge"]) st[k] = num(s.st[k], 100);
  if (st.hp < 1 || st.atk < 1) return null;
  const moves = Array.isArray(s.moves) ? s.moves.filter((m) => C.SKILLS.some((x) => x.id === m && x.move)).slice(0, 3) : [];
  const pets = Array.isArray(s.pets) ? s.pets.filter((p) => p && C.PETS[p.id]).slice(0, 3).map((p) => ({ id: p.id, star: Math.round(num(p.star, 5)) || 1 })) : [];
  const look = {};
  if (s.look && typeof s.look === "object") for (const k of ["skin", "hair", "tights", "trim", "boots", "knee", "elbow", "tape", "mask", "belt"]) { const v = s.look[k]; if (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v)) look[k] = v; }
  if (s.look) { look.style = Math.round(num(s.look.style, 4)); look.beard = !!s.look.beard; look.size = 1.05; look.glow = Math.round(num(s.look.glow, 7)); }
  const wr = typeof s.wr === "string" && C.WRESTLERS[s.wr] ? s.wr : "rookie";
  return { name, st, moves, pets, look, wr, power: C.power(st) };
}
