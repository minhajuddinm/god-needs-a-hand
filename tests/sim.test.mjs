import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, R } from '../public/sim.js'; import { height, KNOLLS } from '../public/terrain.js';
const roster = (n = 3, s = 1) => [...Array(n + s)].map((_, i) => ({ id: 'p' + i, person: i, role: i < n ? 'villager' : 'shadow' }));
const make = (phase = 'run', n, s) => { const g = new Sim({ rand: () => 0.1 }); g.start(roster(n, s)); g.go(phase); return g; };
const run = (g, s, f) => { for (let i = 0; i < s * 30; i++) { f && f(i); g.step(1 / 30); } };
const far = g => g.actors.filter(a => a.origin === 'shadow').forEach(a => { a.x = -12; a.z = 0; a.rest = 999; });
const hand = (x, y, z, mode, dir = 0) => ({ x, y, z, mode, dir });
test('flood drowns the flats but leaves knolls and temple dry', () => { assert.ok(1.5 - height(6.8, 0) > R.deep); for (const k of KNOLLS) assert.ok(height(k.x, k.z) > 1.6); assert.ok(height(0, 0) > 3); });
test('the god is never sent a hidden Shadow; a stunned one is shown', () => { const g = make(); assert.equal(g.snapshot('god').a.length, 3); assert.equal(g.snapshot('villager').a.length, 4); g.actors[3].stun = 2; assert.equal(g.snapshot('god').a.length, 4); });
test('caught villager turns if nobody comes', () => { const g = make(); const [v] = g.actors, s = g.actors[3]; s.x = v.x; s.z = v.z; g.step(1 / 30); assert.equal(v.state, 'down'); s.rest = 999; run(g, R.downTime + 0.2); assert.equal(v.state, 'shadow'); assert.equal(v.left, 1); });
test('pinching a fallen villager saves them', () => { const g = make(); far(g); const v = g.actors[0]; v.x = 9; v.z = 0; g.fall(v, 'sea'); g.setHand(0, hand(9, 2, 0, 'open')); g.step(1 / 30); g.setHand(0, hand(9, 2, 0, 'pinch')); g.step(1 / 30); assert.equal(v.state, 'held'); assert.equal(v.saved, 1); g.setHand(0, hand(9, 2, 0, 'open')); run(g, R.letGo + 0.1); assert.equal(v.state, 'run'); assert.ok(v.immune > 0); });
test('god cannot carry anyone into the temple', () => { const g = make(); far(g); const v = g.actors[0]; v.x = 8; v.z = 0; v.flame = true; g.setHand(0, hand(8, 2, 0, 'open')); g.step(1 / 30); for (let x = 8; x > 0 && v.state !== 'run' || x === 8; x -= 0.2) { g.setHand(0, hand(x, 3, 0, 'pinch')); g.step(1 / 30); } assert.ok(Math.hypot(v.x, v.z) > 3.5); assert.equal(g.lit, 0); });
test('grip gives out', () => { const g = make(); far(g); const v = g.actors[0]; v.x = 8; v.z = 0; g.setHand(0, hand(8, 2, 0, 'open')); g.step(1 / 30); run(g, R.gripTime + 0.3, () => g.setHand(0, hand(8, 3, 0, 'pinch'))); assert.equal(v.state, 'run'); });
test('cupped hand keeps the Shadow off', () => { const g = make(); const v = g.actors[0], s = g.actors[3]; v.x = 5; v.z = 0; s.x = 8; s.z = 0; run(g, 5, () => { g.setHand(0, hand(5, 1.6, 0, 'cup')); s.mx = -1; }); assert.equal(v.state, 'run'); assert.ok(s.x > 6.9); });
test('flat hand is a bridge over deep water; without it you go under', () => { for (const [b, want] of [[true, 'run'], [false, 'down']]) { const g = make('flood'); far(g); g.left = 5; const v = g.actors[0]; v.x = 6.8; v.z = 0; run(g, 3, () => b && g.setHand(0, hand(6.8, 2, 0, 'flat'))); assert.equal(v.state, want); } });
test('a fast downward hand stuns, a slow one does not', () => { for (const [v, want] of [[20, true], [4, false]]) { const g = make(); const s = g.actors[3]; s.x = 9; s.z = 0; s.rest = 99; let y = 7; while (y > 1.4) { g.setHand(0, hand(9, y, 0, 'open')); g.step(1 / 60); y -= v / 60; } assert.equal(s.stun > 0, want, 'speed ' + v); } });
test('flame goes from knoll to temple', () => { const g = make(); far(g); const v = g.actors[0]; g.flames = [0]; v.x = KNOLLS[0].x; v.z = KNOLLS[0].z; g.step(1 / 30); assert.ok(v.flame); v.x = v.z = 0; g.step(1 / 30); assert.equal(g.lit, 1); assert.equal(v.delivered, 1); });
test('judgment: anyone may switch sides, and pulling on the drum beats pulling fast', () => {
  const go = (every, when) => { const g = make('judge'); g.left = R.judge; let next = 0; run(g, 8, () => { const e = R.judge - g.left; if (e >= next && (!when || g.onBeat())) { g.pull('p0', 1); next = e + every; } }); return g; };
  const beat = go(0.7, true), spam = go(0, false); assert.ok(beat.tug > spam.tug, beat.tug + ' v ' + spam.tug); beat.pull('p0', -1); assert.equal(beat.actors[0].side, -1);
  const all = make('judge'); all.left = R.judge; run(all, 20, () => { if (all.phase === 'judge' && all.onBeat()) all.actors.forEach(a => all.pull(a.id, 1)); }); assert.equal(all.phase, 'result'); assert.equal(all.outcome.god, true); });
test('judgment: the god can tip a tie but not outvote everyone', () => { for (const [sides, want] of [[[1, -1, 1, -1], true], [[-1, -1, -1, -1], false]]) { const g = make('judge'); g.left = R.judge; run(g, 30, () => { if (g.phase === 'judge' && g.onBeat()) { g.actors.forEach((a, i) => g.pull(a.id, sides[i])); g.godPull(); } }); assert.equal(g.outcome.god, want); } });
test('a full round reaches a result and returns to the lobby', () => { const g = new Sim(); g.start(roster()); run(g, 300); assert.equal(g.phase, 'lobby'); assert.ok(g.drain().some(e => e.type === 'outcome')); });
test('a wave knocks down everyone on its side at once, except under a cupped hand', () => { const g = make('flood'); far(g); const [a, b, c] = g.actors; a.x = b.x = c.x = 9; a.z = 0; b.z = 3; c.z = -3; g.wave = { dir: 0, left: 0.05 }; run(g, 0.2, () => g.setHand(0, hand(9, 1.6, -3, 'cup'))); assert.equal(a.state, 'down'); assert.equal(b.state, 'down'); assert.equal(c.state, 'run'); });

test('a fast slap stuns a nearby Shadow, a slow hand does not', () => { for (const [speed, stunned] of [[34, true], [5, false]]) { const g = new Sim(); g.start([{ id: 'v', person: 0, role: 'villager' }, { id: 's', person: 1, role: 'shadow' }]); g.go('run'); const s = g.actor('s'); s.x = 7; s.z = 0; let y = g.surface(7, 0) + 6; const low = g.surface(7, 0) + 0.6;
  for (let i = 0; i < 60; i++) { y = Math.max(low, y - speed / 30); g.setHand(0, { x: 7, y, z: 0, dir: 0, mode: 'open' }); g.step(1 / 30); s.x = 7; s.z = 0; if (s.stun > 0) break; } assert.equal(s.stun > 0, stunned); if (stunned) assert.ok(g.snapshot('god').a.some(a => a.i === 's')); } });

test('reaching down fast with a curled hand is not a slap', () => { const g = new Sim(); g.start([{ id: 'v', person: 0, role: 'villager' }, { id: 's', person: 1, role: 'shadow' }]); g.go('run'); const s = g.actor('s'); let y = g.surface(7, 0) + 6; const low = g.surface(7, 0) + 0.6;
  for (let i = 0; i < 30; i++) { y = Math.max(low, y - 34 / 30); g.setHand(0, { x: 7, y, z: 0, dir: 0, mode: 'cup' }); g.step(1 / 30); s.x = 7; s.z = 0; } assert.equal(s.stun > 0, false); });

test('every group size gets a playable cast', async () => {
  const { modeFor, describe, MAX_PHONES } = await import('../public/sim.js');
  const got = [...Array(MAX_PHONES + 1)].map((_, n) => { const m = modeFor(n); assert.equal(m.villagers + m.shadows, n); assert.ok(m.villagers + m.botVillagers >= 3); assert.ok(m.shadows + m.botShadows >= 1); return [m.villagers, m.shadows, m.botVillagers, m.botShadows].join(); });
  assert.deepEqual(got, ['0,0,3,1', '1,0,2,1', '2,0,1,1', '2,1,1,0', '3,1,0,0', '4,1,0,0', '4,2,0,0', '5,2,0,0']);
  assert.equal(describe(modeFor(1)).people, 'You play the god and one villager.'); assert.equal(modeFor(1, false).botVillagers, 0); assert.equal(modeFor(0, false).botVillagers, 3);
});
