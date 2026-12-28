import test from 'node:test'; import assert from 'node:assert/strict'; import { EventEmitter } from 'node:events'; import { signal, rooms } from '../signal.mjs';
const sock = () => { const w = new EventEmitter(); Object.assign(w, { readyState: 1, bufferedAmount: 0, got: [], send: s => w.got.push(JSON.parse(s)), ping() {}, close() { if (w.readyState === 1) { w.readyState = 3; w.emit('close'); } }, say: m => w.emit('message', JSON.stringify(m)) }); signal(w); return w; }, tick = () => new Promise(r => setTimeout(r, 30));
test('a phone finds a room by its code, and messages pass both ways', async () => {
  const h = sock(), p = sock(); h.say({ t: 'host', r: 'KFTM', key: 'a', url: 'https://x/play?r=KFTM' }); await tick(); assert.match(h.got[0].svg, /<svg/);
  p.say({ t: 'join', r: 'kftm' }); const id = p.got[0].id; assert.deepEqual(h.got[1], { t: 'met', id }); p.say({ t: 'to', d: 1 }); h.say({ t: 'to', id, d: 2 }); assert.deepEqual([h.got[2], p.got[1]], [{ t: 'from', id, d: 1 }, { t: 'from', d: 2 }]);
  p.close(); assert.deepEqual(h.got[3], { t: 'gone', id }); h.close(); assert.equal(rooms.size, 0);
});
test('a wrong code is turned away, and nobody can take over a room', async () => {
  const h = sock(), x = sock(), p = sock(); h.say({ t: 'host', r: 'ABCD', key: 'a' }); await tick(); x.say({ t: 'host', r: 'ABCD', key: 'b' }); await tick(); assert.equal(x.got[0].t, 'taken'); p.say({ t: 'join', r: 'WXYZ' }); assert.equal(p.got[0].t, 'none'); assert.equal(p.readyState, 3);
  const again = sock(); again.say({ t: 'host', r: 'ABCD', key: 'a' }); await tick(); assert.equal(rooms.get('ABCD').ws, again); x.close(); again.close();
});
