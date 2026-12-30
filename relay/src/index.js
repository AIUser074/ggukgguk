// 꾹꾹 놀이터 relay: one Durable Object per room relays presence and events between everyone in it.
// It also keeps a play log (joins/leaves, chat lines, rounds started and finished) in one LogStore object, kept 30 days,
// readable only with the LOG_KEY secret: GET /logs?key=...&since=<ms>&limit=<n>
import { DurableObject } from "cloudflare:workers";

const KEEP_MS = 30 * 24 * 3600 * 1000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/logs") {
      const cors = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8" };
      if (!env.LOG_KEY || url.searchParams.get("key") !== env.LOG_KEY) return new Response('{"error":"forbidden"}', { status: 403, headers: cors });
      const r = await env.LOGS.get(env.LOGS.idFromName("main")).fetch("https://log/read" + url.search);
      return new Response(r.body, { status: r.status, headers: cors });
    }
    if (url.pathname === "/mark") {
      // the owner marks the network they're on as "me" in the play log. Only a salted hash of that one IP is kept; nobody else's IP is stored
      const cors = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8" };
      if (!env.LOG_KEY || url.searchParams.get("key") !== env.LOG_KEY) return new Response('{"error":"forbidden"}', { status: 403, headers: cors });
      const h = await sha((req.headers.get("cf-connecting-ip") || "") + "|kk-me|" + env.LOG_KEY);
      await env.LOGS.get(env.LOGS.idFromName("main")).fetch("https://log/owner", { method: "POST", body: JSON.stringify({ h }) });
      return new Response('{"ok":true}', { headers: cors });
    }
    if (url.pathname === "/purge") {
      // delete play-log rows: ?room=a&room=b (those rooms) and/or ?before=ms (everything older). Needs the log key.
      const cors = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8" };
      if (!env.LOG_KEY || url.searchParams.get("key") !== env.LOG_KEY) return new Response('{"error":"forbidden"}', { status: 403, headers: cors });
      const r = await env.LOGS.get(env.LOGS.idFromName("main")).fetch("https://log/purge" + url.search, { method: "POST" });
      return new Response(r.body, { status: r.status, headers: cors });
    }
    // weekly time-trial boards: GET /board?g=race&k=<week.track.sig>&d=<device> · POST /score · GET /ghost (the leader's run)
    if (url.pathname === "/board" || url.pathname === "/score" || url.pathname === "/ghost") {
      const cors = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
      if (url.pathname === "/score" && req.method !== "POST") return new Response('{"error":"method"}', { status: 405, headers: cors });
      if (+(req.headers.get("content-length") || 0) > 9000) return new Response('{"error":"big"}', { status: 413, headers: cors });
      const r = await env.LOGS.get(env.LOGS.idFromName("main")).fetch("https://log" + url.pathname + url.search, req.method === "POST" ? { method: "POST", body: (await req.text()).slice(0, 9000) } : {});
      return new Response(r.body, { status: r.status, headers: cors });
    }
    if (url.pathname === "/rooms") {
      const r = await env.LIST.get(env.LIST.idFromName("list")).fetch("https://list/get");
      return new Response(r.body, { headers: { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9_-]{1,24})$/);
    if (!m) return new Response("ggukgguk relay ok", { headers: { "content-type": "text/plain" } });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    const h = new Headers(req.headers); h.set("x-room", m[1]);
    h.set("x-me", await sha((req.headers.get("cf-connecting-ip") || "") + "|kk-me|" + (env.LOG_KEY || "")));
    return stub.fetch(new Request(req, { headers: h }));
  }
};

const MAX_MSG = 14000, MAX_PEERS = 24;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // the object is evicted while sockets sleep: remember the last round seen, or a tab parked on the results screen logs the same end over and over
    this.ctx.blockConcurrencyWhile(async () => { const x = await this.ctx.storage.get("g"); if (x) { this.g = x.g; this.gT = x.gT; } });
  }
  // room settings, Among Us style: the one who makes it names it, caps the head count and may lock it with a password.
  // They live while anyone is in; when the room empties it forgets them (the code can be reused as a fresh room).
  async cfgGet() {
    if (this.cfg) return this.cfg;
    const c = await this.ctx.storage.get("cfg");
    this.cfg = c || { name: this.room === "main" ? "기본방" : "", max: MAX_PEERS, lock: false };
    return this.cfg;
  }
  async fetch(req) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    this.room = req.headers.get("x-room") || this.room || "?";
    const q = new URL(req.url).searchParams, pw = (q.get("pw") || "").slice(0, 32);
    const live = this.ctx.getWebSockets().filter(w => w.readyState === 1).length;
    const deny = why => { server.accept(); server.send(JSON.stringify({ t: "denied", why })); server.close(4003, why); return new Response(null, { status: 101, webSocket: client }); };
    if (!live) {
      // first one in: a fresh room. ?new=1 carries the maker's settings
      await this.ctx.storage.delete(["pw", "cfg"]); this.cfg = null;
      const c = { name: this.room === "main" ? "기본방" : "", max: MAX_PEERS, lock: false };
      if (q.get("new") === "1" && this.room !== "main") {
        c.name = clean(q.get("name") || "");
        c.max = clampN(+q.get("max") || MAX_PEERS, 2, MAX_PEERS);
        if (pw) { await this.ctx.storage.put("pw", await sha(this.room + "|" + pw)); c.lock = true; }
      }
      this.cfg = c; await this.ctx.storage.put("cfg", c);
    }
    const cfg = await this.cfgGet();
    if (live >= Math.min(cfg.max || MAX_PEERS, MAX_PEERS)) return deny("full");
    if (cfg.lock) { const h = await this.ctx.storage.get("pw"); if (h && (await sha(this.room + "|" + pw)) !== h) return deny(pw ? "wrong" : "need"); }
    let me = q.get("me") === "1";
    if (!me) { const hh = req.headers.get("x-me"); if (hh) me = (await this.owners()).includes(hh); }
    this.ctx.acceptWebSocket(server);
    const test = q.get("t") === "1"; // automated tests: never written to the play log
    server.serializeAttachment({ id, p: null, t0: Date.now(), room: this.room, me, test });
    const peers = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === server) continue;
      const a = ws.deserializeAttachment();
      const p = a && ((this.big && this.big.get(a.id)) || a.p);
      if (p) peers.push([a.id, p]);
    }
    server.send(JSON.stringify({ t: "hi", id, peers, cfg: this.pub(cfg) }));
    this.broadcast(JSON.stringify({ t: "cfg", cfg: this.pub(cfg) }), server);
    this.report(true).catch(() => {});
    return new Response(null, { status: 101, webSocket: client });
  }
  async owners() {
    if (this.ownC && Date.now() - this.ownC.t < 60000) return this.ownC.l;
    try { const r = await this.env.LOGS.get(this.env.LOGS.idFromName("main")).fetch("https://log/owners"); const l = await r.json(); this.ownC = { t: Date.now(), l }; return l; } catch (e) { return []; }
  }
  // the owner is whoever has been in longest (the maker, then the next in line if they leave)
  owner(except) {
    let o = null;
    for (const w of this.ctx.getWebSockets()) { if (w === except || w.readyState !== 1) continue; const a = w.deserializeAttachment(); if (a && (!o || a.t0 < o.t0)) o = a; }
    return o ? o.id : null;
  }
  pub(cfg, except) { return { name: cfg.name || "", max: cfg.max || MAX_PEERS, lock: !!cfg.lock, owner: this.owner(except), code: this.room }; }
  broadcast(msg, except) {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      try { ws.send(msg); } catch (e) {}
    }
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > MAX_MSG) return;
    let d; try { d = JSON.parse(raw); } catch (e) { return; }
    if (!d || typeof d !== "object") return;
    const a = ws.deserializeAttachment() || {};
    if (d.t === "ping") { ws.send(JSON.stringify({ t: "pong", ts: d.ts })); return; }
    if (d.t === "p" && d.p && typeof d.p === "object") {
      this.watch(a, d.p);
      if (d.p.G && typeof d.p.G === "object") { this.mode = d.p.G.m || null; this.ph = d.p.G.ph || null; this.host = name(d.p.n); }
      this.report(false).catch(() => {});
      this.broadcast(JSON.stringify({ t: "p", id: a.id, p: d.p }), ws);
      // kept for late joiners; the socket's own storage is capped, so a big state stays in memory instead
      a.p = d.p; this.big = this.big || new Map(); this.big.delete(a.id);
      try { ws.serializeAttachment(a); } catch (e) { this.big.set(a.id, d.p); a.p = Object.assign({}, d.p, { G: null }); try { ws.serializeAttachment(a); } catch (e2) {} }
      return;
    }
    if (d.t === "cfg" && d.cfg && typeof d.cfg === "object") {
      // only the owner changes the room: name, head count (never below who's in), password ("" = open)
      if (a.id !== this.owner() || this.room === "main") return;
      const cfg = await this.cfgGet(), c = d.cfg, live = this.ctx.getWebSockets().filter(w => w.readyState === 1).length;
      if (typeof c.name === "string") cfg.name = clean(c.name);
      if (c.max != null) cfg.max = clampN(+c.max || MAX_PEERS, Math.max(2, live), MAX_PEERS);
      if (typeof c.pw === "string") { const pw = c.pw.slice(0, 32); if (pw) { await this.ctx.storage.put("pw", await sha(this.room + "|" + pw)); cfg.lock = true } else { await this.ctx.storage.delete("pw"); cfg.lock = false } }
      this.cfg = cfg; await this.ctx.storage.put("cfg", cfg);
      this.broadcast(JSON.stringify({ t: "cfg", cfg: this.pub(cfg) }));
      this.report(true).catch(() => {});
      return;
    }
    // in-game feedback (💬 button) and the one-tap rating on the results card; logged only, never broadcast
    if (d.t === "fb" && d.fb && typeof d.fb === "object") {
      const now = Date.now(), f = d.fb;
      if ((a.fbN | 0) >= 12 || now - (a.fbT || 0) < 8000) return;
      const cat = ["fun", "bug", "change", "idea", "etc"].includes(f.cat) ? f.cat : null; if (!cat) return;
      const text = cleanTxt(f.text, 100), chips = Array.isArray(f.chips) ? f.chips.slice(0, 6).map(c => cleanTxt(c, 14)).filter(Boolean) : [];
      if (!text && !chips.length && cat !== "fun") return;
      const c = f.ctx && typeof f.ctx === "object" ? f.ctx : {};
      a.fbN = (a.fbN | 0) + 1; a.fbT = now; ws.serializeAttachment(a);
      this.log(a, "fb", { n: name(f.n || (a.p && a.p.n)), cat, m: f.m ? String(f.m).slice(0, 16) : null, chips, text,
        ctx: { ph: c.ph ? String(c.ph).slice(0, 8) : null, r: Number.isFinite(c.r) ? c.r : null, v: c.v ? String(c.v).slice(0, 8) : null, dev: c.dev ? String(c.dev).slice(0, 24) : null, err: c.err ? String(c.err).slice(0, 140) : null } });
      ws.send(JSON.stringify({ t: "fbok" }));
      return;
    }
    if (d.t === "rate" && d.m && (d.v | 0) >= 1 && (d.v | 0) <= 4) {
      const key = String(d.m).slice(0, 16) + "|" + (d.r | 0);
      if (a.rateK === key || (a.rateN | 0) >= 60) return;
      a.rateK = key; a.rateN = (a.rateN | 0) + 1; ws.serializeAttachment(a);
      this.log(a, "rate", { n: name(a.p && a.p.n), m: String(d.m).slice(0, 16), v: d.v | 0, r: d.r | 0, pt: typeof d.pt === "string" ? d.pt.slice(0, 8) : null });
      return;
    }
    if (d.t === "e" && typeof d.topic === "string") {
      this.broadcast(JSON.stringify({ t: "e", topic: d.topic.slice(0, 32), data: d.data, from: a.id }));
    }
  }
  async webSocketClose(ws) { this.left(ws); }
  async webSocketError(ws) { this.left(ws); }
  left(ws) {
    const a = ws.deserializeAttachment();
    if (a && this.big) this.big.delete(a.id);
    try { ws.close(1000); } catch (e) {}
    if (a) {
      this.broadcast(JSON.stringify({ t: "x", id: a.id }), ws);
      if (a.p && a.p.n && !a.gone) { a.gone = 1; this.log(a, "leave", { n: name(a.p.n), sec: Math.round((Date.now() - (a.t0 || Date.now())) / 1000), left: this.ctx.getWebSockets().length - 1 }); }
    }
    const n = this.ctx.getWebSockets().filter(w => w !== ws && w.readyState === 1).length;
    if (!n) { this.cfg = null; this.g = null; this.ctx.waitUntil(this.ctx.storage.delete(["pw", "cfg", "g"]).catch(() => {})); }
    else this.cfgGet().then(cfg => this.broadcast(JSON.stringify({ t: "cfg", cfg: this.pub(cfg, ws) }), ws)).catch(() => {});
    this.report(true, n).catch(() => {});
  }
  // tell the room list how this room is doing (at most every 8 s unless something changed)
  async report(force, nOverride) {
    const now = Date.now();
    if (!force && now - (this.lastRep || 0) < 8000) return;
    this.lastRep = now;
    const n = nOverride ?? this.ctx.getWebSockets().filter(w => w.readyState === 1).length;
    const cfg = n ? await this.cfgGet() : {};
    const body = JSON.stringify({ room: this.room || "?", n, name: cfg.name || "", max: cfg.max || MAX_PEERS, mode: this.mode || null, ph: this.ph || null, host: this.host || null, lock: !!cfg.lock, ts: now });
    try { this.ctx.waitUntil(this.env.LIST.get(this.env.LIST.idFromName("list")).fetch("https://list/put", { method: "POST", body }).catch(() => {})); } catch (e) {}
  }
  // what goes in the log is read off the presence everyone already sends: names, chat bubbles (e/et), and the host's game state (G)
  watch(a, p) {
    const old = a.p || {};
    if (p.n && !old.n) this.log(a, "join", { n: name(p.n), in: this.ctx.getWebSockets().length });
    if (typeof p.e === "string" && p.e && p.et && p.et !== old.et) this.log(a, "chat", { n: name(p.n), text: String(p.e).slice(0, 60) });
    const G = p.G, g0 = this.g || {};
    if (G && typeof G === "object") {
      if (G.r !== g0.r && G.m && G.m !== "lobby" && G.ph === "play") { this.gT = Date.now(); this.log(a, "start", { m: G.m, mp: G.mp ?? null, r: G.r, players: G.n0 ?? null, pt: ptOf(G) }); }
      const rt = G.res ? String(G.res.t || "").slice(0, 60) : "";
      if (G.ph === "end" && G.res && (g0.ph !== "end" || rt !== g0.rt)) {
        const l = Array.isArray(G.res.l) ? G.res.l.slice(0, 8).map(x => { const o = { n: name(x && x.n), v: x && x.v != null ? String(x.v).slice(0, 20) : null }; if (x && x.b === 1) o.b = 1; return o; }) : [];
        this.log(a, "end", { m: G.m, r: G.r, sec: this.gT ? Math.round((Date.now() - this.gT) / 1000) : null, title: rt, res: l, pt: ptOf(G) });
      }
      this.g = { r: G.r, ph: G.ph, m: G.m, rt: G.ph === "end" && G.res ? String(G.res.t || "").slice(0, 60) : "" };
      if (["r", "ph", "m", "rt"].some(k => this.g[k] !== g0[k])) this.ctx.waitUntil(this.ctx.storage.put("g", { g: this.g, gT: this.gT || 0 }).catch(() => {}));
    }
  }
  log(a, kind, data) {
    if (a && a.test) return;
    try {
      const stub = this.env.LOGS.get(this.env.LOGS.idFromName("main"));
      if (a.me && data && typeof data === "object") data.me = 1;
      const body = JSON.stringify({ ts: Date.now(), room: a.room || this.room || "?", who: a.id, kind, data });
      this.ctx.waitUntil(stub.fetch("https://log/add", { method: "POST", body }).catch(() => {}));
    } catch (e) {}
  }
}
const name = n => String(n ?? "").slice(0, 16);
const clampN = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
// room names are shown to everyone (kids): strip control characters, cap the length, blank out swear words
const BAD = ["씨발","시발","ㅅㅂ","ㅆㅂ","씹","병신","ㅂㅅ","좆","존나","졸라","개새","새끼","니애미","느금","애미","에미","섹스","야동","fuck","shit","bitch","sex"];
// party mode: which game of the run this is ("2/5"), or "fin" for the final podium; null outside a party
const ptOf = G => { const p = G && G.pt; if (!p || !p.on) return null; return p.fin ? "fin" : `${p.i | 0}/${p.n | 0}`; };
// free text kids type: control chars out, long digit runs (phone numbers) masked, swear words blanked
const cleanTxt = (t, n) => { let s = String(t ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n); s = s.replace(/\d[\d\s-]{5,}\d/g, m => "#".repeat(m.length)); for (const w of BAD) s = s.replace(new RegExp(w, "gi"), "*".repeat(w.length)); return s; };
const clean = t => { let s = String(t ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16); for (const w of BAD) s = s.replace(new RegExp(w, "gi"), "*".repeat(w.length)); return s; };
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }

// the open-room list: rooms report in; anything quiet for 45 s or empty drops off
export class RoomList extends DurableObject {
  async fetch(req) {
    const url = new URL(req.url);
    this.rooms = this.rooms || new Map();
    if (url.pathname === "/put" && req.method === "POST") {
      const d = await req.json(); if (!d || !d.room) return new Response("bad", { status: 400 });
      if (d.n > 0) this.rooms.set(d.room, d); else this.rooms.delete(d.room);
      return new Response("ok");
    }
    if (url.pathname === "/get") {
      const now = Date.now(), out = [];
      for (const [k, v] of this.rooms) { if (now - v.ts > 45000 || !(v.n > 0)) { this.rooms.delete(k); continue } out.push({ room: v.room, name: v.name || "", n: v.n, max: v.max || 24, mode: v.mode, ph: v.ph, host: v.host, lock: v.lock }); }
      out.sort((a, b) => b.n - a.n);
      return new Response(JSON.stringify(out.slice(0, 40)));
    }
    return new Response("not found", { status: 404 });
  }
}

const weekNow = t => Math.floor(((t ?? Date.now()) / 864e5 + 9 / 24 + 3) / 7); // Monday 00:00 Korea time
export class LogStore extends DurableObject {
  async score(url, req, sql) {
    const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200 }), q = url.searchParams;
    let b = null; if (url.pathname === "/score") { try { b = JSON.parse(await req.text()); } catch (e) {} if (!b || typeof b !== "object") return J({ error: "bad" }, 400); }
    const g = String(b ? b.g : q.get("g")), k0 = String(b ? b.k : q.get("k")), d = String((b ? b.d : q.get("d")) || ""), test = (b ? b.t : q.get("t")) ? "t:" : "";
    if (!["race"].includes(g) || !/^\d{3,5}\.[0-9]\.[a-z0-9]{1,8}$/.test(k0)) return J({ error: "bad" }, 400);
    const k = test + g + ":" + k0;
    if (url.pathname === "/ghost") { const r = [...sql.exec("SELECT n, c, ms, gh FROM score WHERE k = ? ORDER BY ms, ts LIMIT 1", k)][0]; return J(r || {}); }
    let best = false;
    if (b) {
      const now = Date.now(), ms = Math.round(+b.ms), gh = String(b.gh || ""), wk = +k0.split(".")[0];
      if (wk !== weekNow(now) && wk !== weekNow(now - 6e5)) return J({ error: "week", wk: weekNow(now) }, 409);
      if (!/^[A-Za-z0-9]{12,40}$/.test(d) || !(ms >= 7000 && ms <= 6e5)) return J({ error: "bad" }, 400);
      // the run comes with its own path, 4 letters every 0.1 s: its length has to match the time
      if (!/^[A-Za-z0-9_-]*$/.test(gh) || gh.length > 4800 || gh.length % 4 || (ms < 118000 && Math.abs(gh.length / 4 - ms / 100) > 4)) return J({ error: "run" }, 400);
      const old = [...sql.exec("SELECT ms, ts FROM score WHERE k = ? AND d = ?", k, d)][0];
      if (!old && [...sql.exec("SELECT COUNT(*) AS n FROM score WHERE k = ?", k)][0].n >= 2000) return J({ error: "full" }, 429);
      if (!old || ms < old.ms) { best = true; sql.exec("INSERT OR REPLACE INTO score VALUES (?, ?, ?, ?, ?, ?, ?)", k, d, clean(b.n) || "익명", /^#[0-9a-f]{6}$/i.test(b.c) ? b.c : "#ffcf3d", ms, gh, now); }
      if (Math.random() < 0.05) { sql.exec("DELETE FROM score WHERE ts < ?", now - KEEP_MS); sql.exec("DELETE FROM score WHERE k LIKE 't:%' AND ts < ?", now - 864e5); }
    }
    const top = [...sql.exec("SELECT d, n, c, ms FROM score WHERE k = ? ORDER BY ms, ts LIMIT 10", k)].map(r => ({ n: r.n, c: r.c, ms: r.ms, me: d && r.d === d ? 1 : 0 }));
    const total = [...sql.exec("SELECT COUNT(*) AS n FROM score WHERE k = ?", k)][0].n, m = d ? [...sql.exec("SELECT ms, ts FROM score WHERE k = ? AND d = ?", k, d)][0] : null;
    const me = m ? { ms: m.ms, r: 1 + [...sql.exec("SELECT COUNT(*) AS n FROM score WHERE k = ? AND (ms < ? OR (ms = ? AND ts < ?))", k, m.ms, m.ms, m.ts)][0].n } : null;
    return J({ top, total, me, best, wk: weekNow() });
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS log (ts INTEGER, room TEXT, who TEXT, kind TEXT, data TEXT)");
    this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS log_ts ON log (ts)");
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS owner (h TEXT PRIMARY KEY, ts INTEGER)");
    // one row per device and course: its best run. d is a random id the browser made up, never shown to anyone
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS score (k TEXT, d TEXT, n TEXT, c TEXT, ms INTEGER, gh TEXT, ts INTEGER, PRIMARY KEY (k, d))");
    this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS score_ms ON score (k, ms, ts)");
  }
  async fetch(req) {
    const url = new URL(req.url), sql = this.ctx.storage.sql;
    if (url.pathname === "/add" && req.method === "POST") {
      const d = await req.json();
      sql.exec("INSERT INTO log VALUES (?, ?, ?, ?, ?)", Math.floor(+d.ts) || Date.now(), String(d.room).slice(0, 24), String(d.who).slice(0, 16), String(d.kind).slice(0, 12), JSON.stringify(d.data ?? null).slice(0, 2000));
      if (Math.random() < 0.02) sql.exec("DELETE FROM log WHERE ts < ?", Date.now() - KEEP_MS);
      return new Response("ok");
    }
    if (url.pathname === "/owner" && req.method === "POST") { const d = await req.json(); if (d && d.h) sql.exec("INSERT OR REPLACE INTO owner VALUES (?, ?)", String(d.h).slice(0, 64), Date.now()); return new Response("ok"); }
    if (url.pathname === "/board" || url.pathname === "/ghost" || url.pathname === "/score") return this.score(url, req, sql);
    if (url.pathname === "/purge" && req.method === "POST") {
      const rooms = url.searchParams.getAll("room").map(r => String(r).slice(0, 24)).filter(Boolean), before = +(url.searchParams.get("before") || 0);
      let n = 0;
      for (const r of rooms) n += sql.exec("DELETE FROM log WHERE room = ?", r).rowsWritten;
      if (before > 0) n += sql.exec("DELETE FROM log WHERE ts < ?", before).rowsWritten;
      return new Response(JSON.stringify({ ok: true, deleted: n }));
    }
    if (url.pathname === "/owners") return new Response(JSON.stringify([...sql.exec("SELECT h FROM owner")].map(r => r.h)));
    if (url.pathname === "/read") {
      const since = +(url.searchParams.get("since") || 0), limit = Math.min(20000, +(url.searchParams.get("limit") || 5000));
      const rows = [...sql.exec("SELECT ts, room, who, kind, data FROM log WHERE ts >= ? ORDER BY ts LIMIT ?", since, limit)].map(r => ({ ...r, data: JSON.parse(r.data) }));
      return new Response(JSON.stringify(rows));
    }
    return new Response("not found", { status: 404 });
  }
}
