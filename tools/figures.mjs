// Renders the paper's pictures from the game. Run `npm run figures`, open the printed address, wait for "all saved".
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const top = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), pub = path.join(top, 'public'), out = path.join(top, 'paper', 'figures', 'renders'); fs.mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
http.createServer((q, s) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (q.method === 'POST') { const m = /^\/save\/([a-zA-Z]+\.jpg)$/.exec(p); if (!m) { s.writeHead(400); return s.end(); } const b = []; q.on('data', d => b.push(d)); q.on('end', () => { fs.writeFileSync(path.join(out, m[1]), Buffer.concat(b)); console.log('saved', m[1]); s.end('ok'); }); return; }
  const f = path.normalize(path.join(pub, p)); if (!f.startsWith(pub + path.sep)) { s.writeHead(403); return s.end(); } fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(e ? '' : b); });
}).listen(8090, '127.0.0.1', () => console.log('Open http://localhost:8090/figures.html?save'));
