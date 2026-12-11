// 꾹꾹 대기실 relay: one Durable Object per room relays presence and events between everyone in it.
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
    if (url.pathname === "/rooms") {
      const r = await env.LIST.get(env.LIST.idFromName("list")).fetch("https://list/get");
      return new Response(r.body, { headers: { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9_-]{1,24})$/);
    if (!m) return new Response("ggukgguk relay ok", { headers: { "content-type": "text/plain" } });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    const h = new Headers(req.headers); h.set("x-room", m[1]);
    return stub.fetch(new Request(req, { headers: h }));
  }
};

const MAX_MSG = 4096, MAX_PEERS = 24;

export class Room extends DurableObject {
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= MAX_PEERS) return new Response("room full", { status: 429 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    this.room = req.headers.get("x-room") || this.room || "?";
    // password rooms: the first one in may set a password (?pw=..&new=1); later arrivals need it. It goes when the room empties.
    const q = new URL(req.url).searchParams, pw = (q.get("pw") || "").slice(0, 32), live = this.ctx.getWebSockets().length;
    let hash = live ? await this.ctx.storage.get("pw") : null;
    if (!live && hash !== undefined) { await this.ctx.storage.delete("pw"); hash = null; }
    if (!live && pw && q.get("new") === "1" && this.room !== "main") { hash = await sha(this.room + "|" + pw); await this.ctx.storage.put("pw", hash); }
    if (hash && (await sha(this.room + "|" + pw)) !== hash) {
      server.accept(); server.send(JSON.stringify({ t: "denied", why: pw ? "wrong" : "need" })); server.close(4003, "password");
      return new Response(null, { status: 101, webSocket: client });
    }
    this.locked = !!hash;
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, p: null, t0: Date.now(), room: this.room });
    const peers = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === server) continue;
      const a = ws.deserializeAttachment();
      if (a && a.p) peers.push([a.id, a.p]);
    }
    server.send(JSON.stringify({ t: "hi", id, peers }));
    this.report(true).catch(() => {});
    return new Response(null, { status: 101, webSocket: client });
  }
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
      a.p = d.p; ws.serializeAttachment(a);
      if (d.p.G && typeof d.p.G === "object") { this.mode = d.p.G.m || null; this.ph = d.p.G.ph || null; this.host = name(d.p.n); }
      this.report(false).catch(() => {});
      this.broadcast(JSON.stringify({ t: "p", id: a.id, p: d.p }), ws);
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
    try { ws.close(1000); } catch (e) {}
    if (a) {
      this.broadcast(JSON.stringify({ t: "x", id: a.id }), ws);
      if (a.p && a.p.n && !a.gone) { a.gone = 1; this.log(a, "leave", { n: name(a.p.n), sec: Math.round((Date.now() - (a.t0 || Date.now())) / 1000), left: this.ctx.getWebSockets().length - 1 }); }
    }
    const n = this.ctx.getWebSockets().filter(w => w !== ws && w.readyState === 1).length;
    if (!n) { this.locked = false; this.ctx.waitUntil(this.ctx.storage.delete("pw").catch(() => {})); }
    this.report(true, n).catch(() => {});
  }
  // tell the room list how this room is doing (at most every 8 s unless something changed)
  async report(force, nOverride) {
    const now = Date.now();
    if (!force && now - (this.lastRep || 0) < 8000) return;
    this.lastRep = now;
    if (this.locked === undefined) this.locked = !!(await this.ctx.storage.get("pw"));
    const n = nOverride ?? this.ctx.getWebSockets().filter(w => w.readyState === 1).length;
    const body = JSON.stringify({ room: this.room || "?", n, mode: this.mode || null, ph: this.ph || null, host: this.host || null, lock: !!this.locked, ts: now });
    try { this.ctx.waitUntil(this.env.LIST.get(this.env.LIST.idFromName("list")).fetch("https://list/put", { method: "POST", body }).catch(() => {})); } catch (e) {}
  }
  // what goes in the log is read off the presence everyone already sends: names, chat bubbles (e/et), and the host's game state (G)
  watch(a, p) {
    const old = a.p || {};
    if (p.n && !old.n) this.log(a, "join", { n: name(p.n), in: this.ctx.getWebSockets().length });
    if (typeof p.e === "string" && p.e && p.et && p.et !== old.et) this.log(a, "chat", { n: name(p.n), text: String(p.e).slice(0, 60) });
    const G = p.G, g0 = this.g || {};
    if (G && typeof G === "object") {
      if (G.r !== g0.r && G.m && G.m !== "lobby" && G.ph === "play") { this.gT = Date.now(); this.log(a, "start", { m: G.m, mp: G.mp ?? null, r: G.r, players: G.n0 ?? null }); }
      if (G.ph === "end" && g0.ph !== "end" && G.res) {
        const l = Array.isArray(G.res.l) ? G.res.l.slice(0, 8).map(x => ({ n: name(x && x.n), v: x && x.v != null ? String(x.v).slice(0, 20) : null })) : [];
        this.log(a, "end", { m: G.m, r: G.r, sec: this.gT ? Math.round((Date.now() - this.gT) / 1000) : null, title: String(G.res.t || "").slice(0, 60), res: l });
      }
      this.g = { r: G.r, ph: G.ph, m: G.m };
    }
  }
  log(a, kind, data) {
    try {
      const stub = this.env.LOGS.get(this.env.LOGS.idFromName("main"));
      const body = JSON.stringify({ ts: Date.now(), room: a.room || this.room || "?", who: a.id, kind, data });
      this.ctx.waitUntil(stub.fetch("https://log/add", { method: "POST", body }).catch(() => {}));
    } catch (e) {}
  }
}
const name = n => String(n ?? "").slice(0, 16);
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
      for (const [k, v] of this.rooms) { if (now - v.ts > 45000 || !(v.n > 0)) { this.rooms.delete(k); continue } out.push({ room: v.room, n: v.n, mode: v.mode, ph: v.ph, host: v.host, lock: v.lock }); }
      out.sort((a, b) => b.n - a.n);
      return new Response(JSON.stringify(out.slice(0, 40)));
    }
    return new Response("not found", { status: 404 });
  }
}

export class LogStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS log (ts INTEGER, room TEXT, who TEXT, kind TEXT, data TEXT)");
    this.ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS log_ts ON log (ts)");
  }
  async fetch(req) {
    const url = new URL(req.url), sql = this.ctx.storage.sql;
    if (url.pathname === "/add" && req.method === "POST") {
      const d = await req.json();
      sql.exec("INSERT INTO log VALUES (?, ?, ?, ?, ?)", Math.floor(+d.ts) || Date.now(), String(d.room).slice(0, 24), String(d.who).slice(0, 16), String(d.kind).slice(0, 12), JSON.stringify(d.data ?? null).slice(0, 2000));
      if (Math.random() < 0.02) sql.exec("DELETE FROM log WHERE ts < ?", Date.now() - KEEP_MS);
      return new Response("ok");
    }
    if (url.pathname === "/read") {
      const since = +(url.searchParams.get("since") || 0), limit = Math.min(20000, +(url.searchParams.get("limit") || 5000));
      const rows = [...sql.exec("SELECT ts, room, who, kind, data FROM log WHERE ts >= ? ORDER BY ts LIMIT ?", since, limit)].map(r => ({ ...r, data: JSON.parse(r.data) }));
      return new Response(JSON.stringify(rows));
    }
    return new Response("not found", { status: 404 });
  }
}
