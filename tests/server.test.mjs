import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { WebSocket } from 'ws'; import { once } from 'node:events'; import http from 'node:http'; import { poseHand, classify } from '../public/hands.js';
test('hand shapes are recognised from their joints', () => { for (const m of ['pinch', 'cup', 'flat']) for (const i of [0, 1]) { const c = classify(poseHand(i, { x: 3, y: 2, z: 1 }, 0, m), 'open'); assert.equal(c.mode, m, `${m} ${i} ${c.straight}`); if (m === 'pinch') assert.ok(Math.hypot(c.x - 3, c.y - 2, c.z - 1) < 0.3); } });
test('phones join, get roles, and the god is not told where the Shadow is', async t => {
  const p = spawn(process.execPath, ['server.mjs', '--port', '8199', '--host', 'localhost']); t.after(() => p.kill()); await once(p.stdout, 'data');
  const open = async hello => { const w = new WebSocket('ws://localhost:8199'); w.got = {}; w.on('message', d => { const m = JSON.parse(d); w.got[m.t] = m; }); await once(w, 'open'); w.send(JSON.stringify(hello)); t.after(() => w.terminate()); return w; };
  const god = await open({ t: 'god' }), phones = await Promise.all(['a', 'b', 'c', 'd'].map(k => open({ t: 'join', token: k }))); const screen = await open({ t: 'screen' }); const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(300);
  assert.equal(screen.got.s.lobby.n.length, 4); phones[0].send('not json'); phones[0].send('null'); phones[0].send('{"t":"in","x":"NaN","z":1e999}'); screen.send('{"t":"start"}'); await wait(300);
  assert.equal(phones[0].got.s.ph, 'learn'); assert.equal(phones[0].got.s.a.filter(a => a.s === 'shadow').length, 1); assert.ok(god.got.s.a.every(a => a.s !== 'shadow')); assert.equal(phones[0].got.s.a.filter(a => a.b).length, 0);
  phones[1].close(); await wait(200); assert.equal(phones[0].got.s.a.filter(a => a.b).length, 1); const back = await open({ t: 'join', token: 'b' }); await wait(200); assert.equal(back.got.s.a.filter(a => a.b).length, 0);
  const code = u => new Promise(r => http.get({ port: 8199, path: u }, q => { q.resume(); r(q.statusCode); })); assert.equal(await code('/..%2fserver.mjs'), 403); assert.equal(await code('/play'), 200); assert.equal(await code('/god'), 200);
});

test('the server casts every group size as the lobby promises', async t => {
  const p = spawn(process.execPath, ['server.mjs', '--port', '8198', '--host', 'localhost']); t.after(() => p.kill()); await once(p.stdout, 'data'); const wait = ms => new Promise(r => setTimeout(r, ms));
  const open = async hello => { const w = new WebSocket('ws://localhost:8198'); w.on('message', d => { const m = JSON.parse(d); if (m.t === 's') w.s = m; }); await once(w, 'open'); w.send(JSON.stringify(hello)); t.after(() => w.terminate()); return w; };
  const screen = await open({ t: 'screen' }), want = ['0,0,3,1', '1,0,2,1', '2,0,1,1', '2,1,1,0', '3,1,0,0', '4,1,0,0', '4,2,0,0', '5,2,0,0'];
  for (let n = 0; n < 8; n++) { if (n) await open({ t: 'join', token: 'k' + n }); await wait(120); assert.equal(screen.s.lobby.n.length, n); screen.send('{"t":"start"}'); await wait(150);
    const a = screen.s.a, c = (o, b) => a.filter(q => q.o === o && q.b === b).length; assert.equal([c(0, 0), c(1, 0), c(0, 1), c(1, 1)].join(), want[n], n + ' phones'); assert.equal(new Set(a.map(q => q.p)).size, a.length); for (let i = 0; i < 5; i++) { screen.send('{"t":"skip"}'); await wait(70); } await wait(80); assert.equal(screen.s.ph, 'lobby'); }
});
test('the laptop picks the level and the round keeps it', async t => {
  const p = spawn(process.execPath, ['server.mjs', '--port', '8196', '--host', 'localhost']); t.after(() => p.kill()); await once(p.stdout, 'data'); const wait = ms => new Promise(r => setTimeout(r, ms));
  const w = new WebSocket('ws://localhost:8196'); w.on('message', d => { const m = JSON.parse(d); if (m.t === 's') w.s = m; }); await once(w, 'open'); t.after(() => w.terminate()); w.send('{"t":"screen"}'); await wait(120); assert.equal(w.s.lobby.lv, 0);
  for (const n of [3, 9, 'x', null, -1, 1.5]) w.send(JSON.stringify({ t: 'level', n })); await wait(150); assert.equal(w.s.lobby.lv, 3); assert.equal(w.s.lv, 3); w.send('{"t":"start"}'); await wait(150); assert.equal(w.s.ph, 'learn'); assert.ok(w.s.fg); w.send('{"t":"level","n":2}'); await wait(120); assert.equal(w.s.lv, 3, 'a round keeps its level'); assert.equal(w.s.lobby.lv, 2);
});

test('a second god page takes over for good, and the first is told', async t => {
  const p = spawn(process.execPath, ['server.mjs', '--port', '8197'], { stdio: ['ignore', 'pipe', 'inherit'] }); t.after(() => p.kill()); await new Promise(r => p.stdout.once('data', r));
  const god = () => new Promise(r => { const w = new WebSocket('ws://localhost:8197'), g = { w, types: [], closed: false }; w.on('message', d => { const m = JSON.parse(d); g.types.push(m.t); if (m.t === 'you') r(g); }); w.on('close', () => { g.closed = true; }); w.on('open', () => w.send('{"t":"god"}')); });
  const a = await god(), b = await god(); await new Promise(r => setTimeout(r, 300)); assert.ok(a.types.includes('replaced') && a.closed); assert.ok(!b.closed && !b.types.includes('replaced')); b.w.close();
});
