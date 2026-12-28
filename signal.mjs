// Introduces the players of one room to the browser that runs their game. It never runs the game itself.
// Players then talk to that browser directly (WebRTC). If their network blocks that, their messages pass through here.
import QRCode from 'qrcode'; import { randomUUID } from 'node:crypto';
export const here = randomUUID().slice(0, 8), rooms = new Map(); // code -> { ws, key, peers: Map(id -> ws) }
const say = (ws, m) => ws.readyState === 1 && ws.bufferedAmount < 400000 && ws.send(JSON.stringify(m));
export function signal(ws) {
  let room = null, id = null, hosting = false; const beat = setInterval(() => ws.readyState === 1 && ws.ping(), 25000);
  ws.on('error', () => {}); ws.on('close', () => { clearInterval(beat); if (!room) return; if (hosting) { if (rooms.get(room.code) === room) rooms.delete(room.code); for (const p of room.peers.values()) p.close(); } else { room.peers.delete(id); say(room.ws, { t: 'gone', id }); } });
  ws.on('message', async raw => {
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'host' && !room) {
      const code = String(m.r || '').toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) return ws.close(); const old = rooms.get(code);
      if (old && old.key !== m.key) return say(ws, { t: 'taken' }); if (old) old.ws.close();
      rooms.set(code, room = { code, key: String(m.key), ws, peers: new Map() }); hosting = true;
      say(ws, { t: 'hosting', r: code, at: here, svg: await QRCode.toString(String(m.url || code).slice(0, 200), { type: 'svg', margin: 0 }) });
    } else if (m.t === 'join' && !room) {
      const r = rooms.get(String(m.r || '').toUpperCase()); if (!r) { say(ws, { t: 'none', at: here }); return ws.close(); } if (r.peers.size >= 12) { say(ws, { t: 'busy' }); return ws.close(); }
      room = r; id = randomUUID().slice(0, 8); room.peers.set(id, ws); say(ws, { t: 'met', id, at: here }); say(room.ws, { t: 'met', id });
    } else if (m.t === 'to' && room) { if (hosting) { const p = room.peers.get(m.id); if (p) say(p, { t: 'from', d: m.d }); } else say(room.ws, { t: 'from', id, d: m.d }); }
  });
}
