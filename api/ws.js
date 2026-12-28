// Vercel function: the meeting point for rooms (see signal.mjs).
import http from 'node:http'; import { WebSocketServer } from 'ws'; import { signal, here, rooms } from '../signal.mjs';
const server = http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); s.end(JSON.stringify({ at: here, rooms: rooms.size })); });
new WebSocketServer({ server, maxPayload: 65536 }).on('connection', signal);
export default server;
