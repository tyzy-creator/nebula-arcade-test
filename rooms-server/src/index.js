// Nebula Arcade rooms: connects the players of one crew. Each room code is its own Durable Object.
// It never looks inside the game: it only puts the crew's messages in one order and passes them on, so everybody's
// world changes in the same way. Players connect to Cloudflare, never to each other, so nobody sees anybody's IP address.
import { DurableObject } from 'cloudflare:workers';

const MAX = 8, LETTERS = /^[A-HJ-NP-Z2-9]{5}$/, BIG = 400000;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '/health') return json({ ok: true, what: 'Nebula Arcade rooms', players: MAX });
    const m = /^\/room\/([a-z0-9-]{1,40})\/([A-Z0-9]{5})$/.exec(url.pathname);
    if (!m || !LETTERS.test(m[2])) return json({ ok: false, error: 'code' }, 404);
    if (request.headers.get('Upgrade') !== 'websocket') return json({ ok: false, error: 'websocket' }, 426);
    return env.ROOMS.get(env.ROOMS.idFromName(m[1] + '/' + m[2])).fetch(request);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.seq = Date.now(); this.rate = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  crew() { return this.ctx.getWebSockets().map((ws) => ({ ws, p: ws.deserializeAttachment() })).filter((c) => c.p && !c.p.gone).sort((a, b) => a.p.id - b.p.id); }
  async fetch(request) {
    const q = new URL(request.url).searchParams, crew = this.crew(), make = q.get('make') === '1', v = String(q.get('v') || '').slice(0, 12);
    const [client, server] = Object.values(new WebSocketPair());
    // problems are answered over the socket, because a browser can't read a refused connection
    const no = (error) => { server.accept(); server.send(JSON.stringify({ k: 'no', error })); server.close(4000, error); return new Response(null, { status: 101, webSocket: client }); };
    if (make && crew.length) return no('taken'); if (!make && !crew.length) return no('empty'); if (crew.length >= MAX) return no('full'); if (crew.length && await this.ctx.storage.get('locked')) return no('locked'); if (!crew.length) await this.ctx.storage.deleteAll(); if (crew.length && crew[0].p.v !== v) return no('version');
    const id = crew.reduce((a, c) => Math.max(a, c.p.id), 0) + 1, used = new Set(crew.map((c) => c.p.slot)); let slot = 0; while (used.has(slot)) slot++;
    const p = { id, slot, v, name: String(q.get('name') || 'Player').replace(/[\u0000-\u001f<>]/g, '').slice(0, 20) || 'Player' };
    this.ctx.acceptWebSocket(server); server.serializeAttachment(p);
    const all = this.crew(); server.send(JSON.stringify({ k: 'hi', id, host: all[0].p.id, crew: all.map((c) => ({ id: c.p.id, slot: c.p.slot, name: c.p.name })) }));
    this.order({ op: 'join', id, slot, name: p.name, host: all[0].p.id }, 0);
    return new Response(null, { status: 101, webSocket: client });
  }
  order(o, from, d) { this.seq++; const s = JSON.stringify({ k: 'o', s: this.seq, f: from, o, d }); for (const c of this.crew()) { try { c.ws.send(s); } catch { /* closing */ } } }
  webSocketMessage(ws, data) {
    const p = ws.deserializeAttachment(); if (!p || p.gone) return; if (typeof data !== 'string' || data.length > BIG) return this.drop(ws, 'big');
    const now = Date.now(), r = this.rate.get(p.id) || { t: now, n: 0, b: 0 }; if (now - r.t > 5000) { r.t = now; r.n = 0; r.b = 0; } r.n++; r.b += data.length; this.rate.set(p.id, r); if (r.n > 500 || r.b > 24e6) return this.drop(ws, 'flood');
    let m; try { m = JSON.parse(data); } catch { return; }
    if (m.k === 'o') { if (m.o && typeof m.o === 'object' && m.o.op !== 'join' && m.o.op !== 'leave') this.order(m.o, p.id, m.d); } // in order, to everyone, the sender too
    else if (m.k === 'p') { const s = JSON.stringify({ k: 'p', f: p.id, d: m.d }); for (const c of this.crew()) if (c.p.id !== p.id) { try { c.ws.send(s); } catch { /* closing */ } } } // where I am
    else if (m.k === 't') { const c = this.crew().find((x) => x.p.id === m.to); if (c) c.ws.send(JSON.stringify({ k: 't', f: p.id, d: m.d })); }        // to one player (the world, for someone who just joined)
    else if (m.k === 'h' && this.crew()[0]?.p.id === p.id) { // only the host
      if (m.do === 'lock') { this.ctx.storage.put('locked', !!m.on); const s = JSON.stringify({ k: 'lock', on: !!m.on }); for (const c of this.crew()) c.ws.send(s); }
      if (m.do === 'kick') { const c = this.crew().find((x) => x.p.id === m.id); if (c && c.p.id !== p.id) this.drop(c.ws, 'kicked'); }
    }
  }
  drop(ws, why) { try { ws.close(4001, why); } catch { /* closed */ } this.left(ws); }
  left(ws) { const p = ws.deserializeAttachment(); if (!p || p.gone) return; ws.serializeAttachment({ ...p, gone: true }); this.rate.delete(p.id); const c = this.crew(); if (c.length) this.order({ op: 'leave', id: p.id, host: c[0].p.id }, 0); }
  webSocketClose(ws) { try { ws.close(1000); } catch { /* closed */ } this.left(ws); }
  webSocketError(ws) { this.left(ws); }
}
