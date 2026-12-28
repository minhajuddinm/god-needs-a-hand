// Real hands: they move while they grab, arrive about 26 times a second, and tracking flickers.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Sim } from '../public/sim.js'; import { classify, poseHand } from '../public/hands.js';
// Reaches in at `speed` units a second (25 units = 1 m), pinches over a fallen villager and carries on. Returns seconds held and why it ended.
function grab({ speed, x0 = 6.6, z0 = 5, dir = 1, secs = 2, drop = () => null }) {
  const g = new Sim(); g.start([{ id: 'v', person: 0, role: 'villager' }, { id: 'w', person: 1, role: 'villager' }]); g.phase = 'run'; g.left = 50; const v = g.actors[0]; Object.assign(v, { x: x0, z: z0, state: 'down', down: 4, immune: 0 }); g.actors[1].x = -9;
  const why = [], emit = g.emit.bind(g); g.emit = (t, o) => { if (t === 'release') why.push(o.why); return emit(t, o); }; let held = 0, next = 0; const step = 1 / 60, a = -0.35;
  for (let t = a; t < secs; t += step) { if (t >= next + a) { next += 0.038; const s = t < 0 ? t * speed : dir * Math.min(t * speed, speed * 0.35), k = t >= 0 ? drop(t) : null; g.setHand(0, k === 'lost' ? null : { x: x0 + s * (x0 / Math.hypot(x0, z0)), z: z0 + s * (z0 / Math.hypot(x0, z0)), y: g.surface(x0, z0) + 1.2, dir: 0, mode: k || (t >= 0 ? 'pinch' : 'open') }); } g.left = 50; g.step(step); if (v.state === 'held') held += step; }
  return { held: +held.toFixed(2), why };
}
test('a normal reach keeps hold of the villager, a throw does not', () => { for (const speed of [2, 10, 15, 20]) assert.deepEqual(grab({ speed }).why, [], speed + ' units a second'); assert.deepEqual(grab({ speed: 40 }).why, ['slip']); });
test('a flicker in tracking does not drop anyone, letting go does', () => {
  assert.deepEqual(grab({ speed: 3, drop: t => t > 0.5 && t < 0.58 ? 'cup' : null }).why, []); assert.deepEqual(grab({ speed: 3, drop: t => t > 0.5 && t < 0.75 ? 'lost' : null }).why, []);
  assert.deepEqual(grab({ speed: 3, drop: t => t > 0.5 ? 'flat' : null }).why, ['released']); assert.deepEqual(grab({ speed: 3, drop: t => t > 0.5 ? 'lost' : null }).why, ['lost-tracking']);
});
test('closing the fingers of a still hand carries, and opening them is not a slap', () => { // joints as the headset sends them, wrist fixed
  const g = new Sim(), why = [], slaps = [], emit = g.emit.bind(g); g.emit = (t, o) => { if (t === 'release') why.push(o.why); if (t === 'slap') slaps.push(o); return emit(t, o); };
  g.start([{ id: 'v', person: 0, role: 'villager' }, { id: 'w', person: 1, role: 'villager' }]); g.phase = 'run'; const v = g.actors[0], y = g.surface(6.6, 5) + 1.2;
  const pose = m => { const j = poseHand(0, { x: 0, y: 0, z: 0 }, 0, m), w = j.slice(0, 3); return j.map((n, k) => n - w[k % 3] + [6.6, y, 5][k % 3]); };
  const at = classify(pose('pinch'), 'cup'); Object.assign(v, { x: at.x, z: at.z, state: 'down', down: 4 }); let was = 'open', held = 0;
  for (let i = 0; i < 120; i++) { g.left = 50; if (i % 2 === 0) { const h = classify(pose(i < 20 || i >= 90 ? 'open' : 'pinch'), was); was = h.mode; g.setHand(0, h); } g.step(1 / 60); if (v.state === 'held') held++; }
  assert.ok(held > 65, 'held ' + held + ' steps'); assert.deepEqual(why, ['released']); assert.equal(slaps.length, 0);
});
test('hands read the same at Judgment, where the island is far larger', () => { const k = 0.04 / 1.9; for (const m of ['pinch', 'cup', 'flat']) assert.equal(classify(poseHand(1, { x: 0, y: 0, z: 0 }, 0, m).map(n => n * k), 'cup', 1 / k).mode, m); });
const two = () => { const g = new Sim(); g.start([{ id: 'v', person: 0, role: 'villager' }, { id: 'w', person: 1, role: 'villager' }]); g.phase = 'run'; g.left = 50; g.actors[1].x = -9; Object.assign(g.actors[0], { x: 6.6, z: 5 }); return g; };
const hold = (g, x, mode, secs) => { for (let t = 0; t < secs; t += 1 / 60) { g.left = 50; g.setHand(0, { x, y: g.surface(x, 5) + 1.2, z: 5, dir: 0, mode }); g.step(1 / 60); } };
test('a loose pinch or a closed fist takes hold, a relaxed hand does not', () => {
  const open = poseHand(1, { x: 0, y: 0, z: 0 }, 0, 'cup'), near = cm => { const j = [...open]; for (let k = 0; k < 3; k++) j[12 + k] = j[27 + k] + (k ? 0 : cm / 4); return j; };
  assert.equal(classify(near(3), 'cup').mode, 'pinch'); assert.equal(classify(near(4), 'cup').mode, 'cup'); assert.equal(classify(near(4.5), 'pinch').mode, 'pinch'); assert.equal(classify(near(5.5), 'pinch').mode, 'cup');
});
test('pinching just before reaching someone still takes them, a long-held pinch does not', () => {
  const reach = g => { for (let x = 10.5; x > 7; x -= 0.25) hold(g, x, 'pinch', 1 / 60); }, g = two(); hold(g, 10.5, 'open', 0.2); hold(g, 10.5, 'pinch', 0.15); reach(g); assert.equal(g.actors[0].state, 'held');
  const q = two(); hold(q, 10.5, 'open', 0.2); hold(q, 10.5, 'pinch', 1); reach(q); assert.equal(q.actors[0].state, 'run');
});
test('after an accidental drop the same hand can grab again quickly', () => { const g = two(); hold(g, 7, 'open', 0.1); hold(g, 7, 'pinch', 0.2); hold(g, 7, 'open', 0.9); g.actors[0].x = 6.6; g.actors[0].z = 5; hold(g, 7, 'pinch', 0.1); assert.equal(g.actors[0].state, 'held'); });
test('someone beside the temple can be picked up and carried out, but never further in', () => {
  const g = two(), v = g.actors[0], go = (x, m, s) => { for (let t = 0; t < s; t += 1 / 60) { g.left = 50; g.setHand(0, { x, y: g.surface(x, 0) + 1.2, z: 0.1, dir: 0, mode: m }); g.step(1 / 60); } };
  Object.assign(v, { x: 3, z: 0 }); go(2, 'open', 0.2); go(2, 'pinch', 0.5); assert.equal(v.state, 'held'); assert.ok(Math.hypot(v.x, v.z) > 2.9);
  for (let x = 2; x < 5; x += 0.1) go(x, 'pinch', 1 / 60); assert.equal(v.state, 'held'); for (let x = 5; x > 3.8; x -= 0.1) go(x, 'pinch', 1 / 60); assert.equal(v.state, 'run');
});
