// God Needs a Hand server. Runs the rules and connects the headset, phones and big screen over the local network.
//   node server.mjs [--port 8080] [--host 192.168.x.x] [--log] [--no-warning]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws'; import QRCode from 'qrcode';
import { Host } from './public/host.js'; import { signal } from './signal.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const port = +arg('port', 8080), root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const lan = () => { const a = Object.values(os.networkInterfaces()).flat().filter(n => n.family === 'IPv4' && !n.internal).map(n => n.address);
  return a.find(x => x.startsWith('192.168.')) || a.find(x => x.startsWith('10.')) || a.find(x => /^172\.(1[6-9]|2\d|3[01])\./.test(x)) || a[0] || 'localhost'; };
const joinUrl = `http://${arg('host', lan())}:${port}/play`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.LICENSE': 'text/plain' };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/screen.html'; if (['/play', '/god', '/screen', '/figures', '/endings'].includes(p)) p += '.html';
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root + path.sep)) { s.writeHead(403); return s.end(); }
  fs.readFile(file, (e, b) => { if (e) { s.writeHead(404); return s.end('Not found'); } s.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b); });
});
const wss = new WebSocketServer({ server, maxPayload: 65536 });
const told = !arg('no-warning', false); // study switch: are players told about the Judgment beforehand?
let log = null;
if (arg('log', false)) { fs.mkdirSync('logs', { recursive: true }); log = fs.createWriteStream(`logs/${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`); }
const local = q => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(q.socket.remoteAddress);
const host = new Host({ told, info: { url: joinUrl, svg: await QRCode.toString(joinUrl, { type: 'svg', margin: 0 }) }, onEvents: ev => { if (log) for (const e of ev) log.write(JSON.stringify(e) + '\n'); } });
wss.on('connection', (ws, q) => {
  if (q.url.startsWith('/api/ws')) return signal(ws); // the online version, tried locally with ?online
  const ok = () => ws.readyState === 1 && ws.bufferedAmount < 200000, c = { local: local(q), raw: s => ok() && ws.send(s), send: m => ok() && ws.send(JSON.stringify(m)), close: () => ws.close() };
  host.open(c); ws.on('error', () => {}); ws.on('message', raw => { let m; try { m = JSON.parse(raw); } catch { return; } host.hear(c, m); }); ws.on('close', () => host.gone(c));
});
let last = performance.now(); setInterval(() => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; host.tick(dt); }, 25);
server.listen(port, () => console.log(`God Needs a Hand is running.\n  Big screen (this laptop):  http://localhost:${port}/\n  God, mouse or Quest:       http://localhost:${port}/god\n  Phones, same Wi-Fi:        ${joinUrl}\n  Session log: ${log ? log.path : 'off (add --log)'}`));
