// Runs the game inside a browser, away from the page, so it keeps its pace when the tab is in the background.
import { Host } from './host.js';
const conns = new Map(); let host = new Host(), last = performance.now();
onmessage = ({ data: m }) => {
  if (m.t === 'info') { host.info = m.info; for (const c of conns.values()) if (c.role === 'screen') c.send({ t: 'you', host: true, told: host.told, v: host.boot, ...m.info }); }
  else if (m.t === 'open') { const id = m.id, c = { local: !!m.local, raw: s => postMessage({ id, s }), send: x => postMessage({ id, s: JSON.stringify(x) }), close: () => postMessage({ id, end: true }) }; conns.set(id, c); host.open(c); }
  else if (m.t === 'gone') { const c = conns.get(m.id); if (c) { conns.delete(m.id); host.gone(c); } }
  else if (m.t === 'msg') { const c = conns.get(m.id); if (c) { if (m.m && m.m.t === 'god') c.local = true; host.hear(c, m.m); } } // whoever has the code may play the god, and the god may start the round
};
setInterval(() => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; host.tick(dt); }, 25);
