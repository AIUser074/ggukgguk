// 꾹꾹 대기실 relay: one Durable Object per room relays presence and events between everyone in it.
import { DurableObject } from "cloudflare:workers";

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9_-]{1,24})$/);
    if (!m) return new Response("ggukgguk relay ok", { headers: { "content-type": "text/plain" } });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    return stub.fetch(req);
  }
};

const MAX_MSG = 4096, MAX_PEERS = 24;

export class Room extends DurableObject {
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= MAX_PEERS) return new Response("room full", { status: 429 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, p: null });
    const peers = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === server) continue;
      const a = ws.deserializeAttachment();
      if (a && a.p) peers.push([a.id, a.p]);
    }
    server.send(JSON.stringify({ t: "hi", id, peers }));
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
      a.p = d.p; ws.serializeAttachment(a);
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
    if (a) this.broadcast(JSON.stringify({ t: "x", id: a.id }), ws);
  }
}
