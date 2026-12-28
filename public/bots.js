// Fill-in players, so one or two people can still try a round. autoGod is used for tests and attract mode.
import { height, KNOLLS, SACRED_R, CHANNEL, CAUSEWAYS, mapNow } from './terrain.js';
import { R } from './sim.js';
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const to = (a, b) => { const l = d2(a, b) || 1; return { mx: (b.x - a.x) / l, mz: (b.z - a.z) / l }; };
export function drive(sim, a, dt) {
  if (sim.phase === 'judge') { const e = R.judge - sim.left, n = Math.floor(e / R.beat); if (e < 0) { a.botBeat = -1; a.botLag = 0.2; return; } if (n > a.botBeat && e - n * R.beat > a.botLag) { a.botBeat = n; a.botLag = Math.random() * 0.36; sim.pull(a.id, a.left > a.saved || (a.origin === 'shadow') ? -1 : 1); } return; }
  if (sim.phase === 'guess') { if (!a.guess && sim.left < R.reveal + R.guess - 4 - a.person % 4) { const o = sim.suspects().filter(i => i !== a.id); sim.guess(a.id, a.id !== sim.lend.id && Math.random() < 0.35 ? sim.lend.id : o[Math.floor(Math.random() * o.length)]); } return; }
  if (a.state === 'shadow') {
    const c = sim.actors.filter(b => b.state === 'run').sort((p, q) => d2(a, p) - (p.flame ? 3 : 0) - d2(a, q) + (q.flame ? 3 : 0))[0];
    if (!c) return sim.input(a.id, {}); const m = to(a, c); if (a.rest > 0) { m.mx *= -0.4; m.mz *= -0.4; }
    const near = d2(a, c); if (!a.fakeRest && !sim.fake && a.stun <= 0 && near > 2.5 && sim.playing() && Math.random() < dt * 0.12) sim.trick(a.id); if (!a.hide && !a.hideRest && near > 4 && sim.playing() && Math.random() < dt * 0.2) sim.disguise(a.id);
    return sim.input(a.id, { ...m, act: !a.rest && d2(a, c) < 2.2 });
  }
  if (a.state === 'down') { if (a.down < R.downTime - 1 && !a.shout && !a.called) { a.called = true; sim.shout(a.id); } return; } a.called = false;
  let goal = a.flame ? { x: 0, z: 0 } : null;
  if (!goal) { const f = sim.flames.map(k => KNOLLS[k]).sort((p, q) => d2(a, p) - d2(a, q)); goal = f[(a.person % 2) && f.length > 1 ? 1 : 0] || KNOLLS[a.person % 5];
    const big = sim.actors.find(b => b !== a && b.flame === 2 && b.state === 'run'), mate = big && sim.actors.filter(b => b !== big && b.bot && b.state === 'run' && !b.flame).sort((p, q) => d2(p, big) - d2(q, big))[0]; if (mate === a) goal = d2(a, big) < 1.3 ? { x: a.x, z: a.z } : big; } // the nearest free one helps with a big flame
  if (sim.storm) goal = Math.hypot(a.x, a.z) < SACRED_R - 0.4 && !a.flame ? { x: a.x, z: a.z } : { x: 0, z: 0 }; // shelter
  if (mapNow() === 'split') { const r = Math.hypot(a.x, a.z), over = Math.hypot(goal.x, goal.z) > CHANNEL !== r > CHANNEL; const mid = r > 4.8 && r < 8.7, inward = Math.hypot(goal.x, goal.z) < CHANNEL; if (over || mid) { const [c] = CAUSEWAYS.map(k => KNOLLS[k]).sort((p, q) => d2(a, p) - d2(a, q)), on = Math.abs(a.x * c.z - a.z * c.x) / 10.5 < 0.45 && a.x * c.x + a.z * c.z > 0; // cross by the nearest causeway when it is close, otherwise wait on the bank for a hand
      const near = d2(a, { x: c.x * 0.65, z: c.z * 0.65 }) < 7; if (on) goal = inward ? { x: 0, z: 0 } : c; else if (near && over) { const e = r > CHANNEL ? 0.93 : 0.42; goal = { x: c.x * e, z: c.z * e }; } }
    else if (!inward && r > CHANNEL) { const w = Math.atan2(a.z, a.x), q = Math.atan2(goal.z, goal.x) - w, turn = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(turn) > 0.35) { const e = w + Math.sign(turn) * 0.35; goal = { x: Math.cos(e) * 10.3, z: Math.sin(e) * 10.3 }; } } } // round the rim, not through the water
  let m = to(a, goal); if (d2(a, goal) < 0.4) m = { mx: 0, mz: 0 };
  const s = sim.actors.filter(b => b.state === 'shadow' && b.stun <= 0 && !b.rest && !(b.hide > 0 && d2(a, b) > 1.7)).sort((p, q) => d2(a, p) - d2(a, q))[0];
  let act = false; if (s && !a.pointRest && d2(a, s) < 6 && sim.playing() && Math.random() < dt * 0.6) sim.point(a.id, s.id);
  if (sim.fake && !a.pointRest && d2(a, sim.fake) < 6 && sim.playing() && Math.random() < dt * 0.25) sim.point(a.id, sim.fake.id);
  if (!a.hopRest && Math.random() < dt * (sim.playing() ? 0.05 : 0.15)) sim.hop(a.id); // jump for a high five now and then
  if (s && d2(a, s) < 3) { const e = to(s, a), k = 1.4 - d2(a, s) / 3; m = { mx: m.mx + e.mx * k * 1.3, mz: m.mz + e.mz * k * 1.3 }; act = d2(a, s) < 1.8; }
  if (sim.wave && sim.inWave(a)) { const w = sim.wave.dir, side = Math.sin(Math.atan2(a.z, a.x) - w) >= 0 ? 1 : -1, r = Math.hypot(a.x, a.z); m = r < 7 ? to(a, { x: 0, z: 0 }) : to(a, { x: Math.cos(w + side * 1.6) * r, z: Math.sin(w + side * 1.6) * r }); act = true; }
  const b = sim.rocks.find(b => d2(a, b) < R.fireR + 0.7); if (b) { const e = to(b, a); m = d2(a, b) < 0.1 ? { mx: 1, mz: 0 } : e; act = b.t < 1.2 && d2(a, b) < R.fireR; }
  a.waiting = false;
  const nx = a.x + m.mx * 0.8, nz = a.z + m.mz * 0.8; // wait at the shore for a hand
  if (sim.depth(nx, nz) > R.deep - 0.05 && sim.depth(a.x, a.z) < R.deep) { m = { mx: 0, mz: 0 }; a.waiting = true; }
  sim.input(a.id, { ...m, act });
}
// A computer player with the god's hand. A villager helps. A Shadow helps now and then, so it is not obvious.
export function driveHand(sim, a, dt) {
  const L = sim.lend, bad = a.state === 'shadow'; if ((L.moodT = (L.moodT || 0) - dt) <= 0) { L.moodT = 7; L.nasty = bad && Math.random() < 0.65; }
  const go = (t, mode) => { const l = Math.hypot(t.x - L.x, t.z - L.z), k = Math.min(1, l / 1.2) / (l || 1) * 0.85; sim.steer(a.id, { mx: (t.x - L.x) * k, mz: (t.z - L.z) * k, mode }); return l; };
  const held = sim.actors.find(b => b.state === 'held' && b.hand === L.i); L.wait = Math.max(0, (L.wait || 0) - dt);
  if (sim.storm && !L.nasty && sim.storm.left < R.stormWarn - 1.2) return go({ x: 0, z: 3 }, 'up');
  if (held) { const r = Math.hypot(held.x, held.z) || 1, k = L.nasty ? 12.4 / r : 4.6 / r; if (go({ x: held.x * k, z: held.z * k }, 'pinch') < 0.8) { L.wait = L.nasty ? 5 : 0.6; sim.steer(a.id, {}); } return; }
  const list = sim.actors.filter(b => L.nasty ? b.state === 'run' && b.id !== a.id && !(b.immune > 0) : b.state === 'down' && b.down < R.downTime - 0.8 || b.waiting && b.state === 'run').sort((p, q) => (L.nasty ? !!q.flame - !!p.flame : 0) || d2(p, L) - d2(q, L)), t = !L.wait && !sim.grip[L.i].rest && list[0];
  if (!t) { const w = sim.time * 0.5; return go({ x: Math.cos(w) * 5, z: Math.sin(w) * 5 }, 'open'); }
  if (go(t, d2(t, L) < 1.1 ? 'pinch' : 'open') < 1.1 && L.y - sim.surface(L.x, L.z) < 2) L.wait = 0.5;
}
const loud = a => a.shout > 0 && !a.bot ? 1 : 0; // only people's shouts steer the computer god
// skill: how fast hands travel, in units per second. Also returns what it is doing for display.
export function makeAutoGod({ skill = 9, react = 0.7, ferry = true } = {}) {
  const hands = [0, 1].map(i => ({ x: i ? 5 : -5, y: 6, z: 3, dir: 0, mode: 'open', wait: 0 }));
  let seenStorm = 0, zap = null;
  return (sim, dt, joints) => {
    const taken = new Set(); seenStorm = sim.storm ? seenStorm + dt : 0; const brace = seenStorm > react && !sim.actors.some(a => a.state === 'held');
    if (zap && ((zap.t += dt) > 5 || !sim.playing())) zap = null; const spot = sim.playing() && sim.bolts > 0 && !sim.storm && sim.actors.find(a => a.state === 'shadow' && a.mark > 0); if (!zap && spot && !sim.actors.some(a => a.state === 'down')) zap = { x: spot.x, z: spot.z, t: 0 };
    const L = sim.lend && sim.lend.on ? sim.lend : null, doubt = L && L.harm >= 3 && sim.past.length < R.takes && !brace && !sim.actors.some(a => a.state === 'down'); // enough damage: take the lent hand back
    hands.forEach((h, i) => { if (L && L.i === i) return;
      if (doubt && (L.by === i || !sim.actors.some(a => a.state === 'held' && a.hand === i))) { const t = L.by === i ? { x: 0, y: 7, z: 0 } : L, x = t.x - h.x, y = t.y - h.y, z = t.z - h.z, l = Math.hypot(x, y, z) || 1, s = Math.min(l, skill * 1.4 * dt); h.x += x / l * s; h.y += y / l * s; h.z += z / l * s; h.mode = L.by === i ? 'pinch' : l < 1.6 && !(L.free > 0) && h.mode !== 'pinch' ? 'pinch' : 'open'; return sim.setHand(i, { x: h.x, y: h.y, z: h.z, dir: h.dir, mode: h.mode, joints: joints ? joints(h, i) : null }); }
      if (brace || (zap && i === 1)) { const t = brace ? { x: i ? 5 : -5, y: 9.5, z: 3 } : { x: zap.x, y: 9, z: zap.z }, l = Math.hypot(t.x - h.x, t.y - h.y, t.z - h.z) || 1, s = Math.min(l, skill * 1.5 * dt); h.x += (t.x - h.x) / l * s; h.y += (t.y - h.y) / l * s; h.z += (t.z - h.z) / l * s;
        if (brace) h.mode = 'open'; else if (sim.grip[1].bolt && l < 0.3) { h.mode = 'open'; zap = null; } else h.mode = h.y > R.up + 0.3 ? 'pinch' : 'open'; return sim.setHand(i, { x: h.x, y: h.y, z: h.z, dir: h.dir, mode: h.mode, joints: joints ? joints(h, i) : null }); }
      const held = sim.actors.find(a => a.state === 'held' && a.hand === i); let t = { x: i ? 6 : -6, y: 6, z: 4 }; h.wait -= dt;
      if (held) {
        const r = Math.hypot(held.x, held.z) || 1, dest = held.flame ? 4.5 : null;
        const goal = dest ? { x: held.x / r * dest, z: held.z / r * dest } : sim.flames.map(k => KNOLLS[k])[0] || { x: held.x / r * 4.5, z: held.z / r * 4.5 };
        t = { ...goal, y: 4.5 }; h.mode = 'pinch'; if (d2(h, t) < 0.7 || (seenStorm > react && held.y < 9)) { h.mode = 'open'; h.wait = 0.4; }
      } else {
        const want = sim.actors.filter(a => !taken.has(a.id) && ((a.state === 'down' && R.downTime - a.down > (loud(a) ? react / 2 : react)) || (ferry && a.waiting && a.state === 'run' && !sim.hidden(a)))).sort((a, b) => (b.state === 'down') - (a.state === 'down') || loud(b) - loud(a) || d2(h, a) - d2(h, b))[0];
        h.mode = 'open'; if (want && h.wait <= 0) { taken.add(want.id); t = { x: want.x, y: sim.surface(want.x, want.z) + 1.2, z: want.z }; if (d2(h, t) < 0.6 && h.y - t.y < 1) { h.mode = 'pinch'; h.wait = 0.5; } }
        const F = sim.fake; if (F) F.trust ??= Math.random() < 0.6; if (F && F.trust && !taken.has(F.id) && R.downTime - F.left > react && (!want || d2(h, F) < d2(h, want))) { if (want) taken.delete(want.id); taken.add(F.id); t = { x: F.x, y: sim.surface(F.x, F.z) + 1.2, z: F.z }; h.mode = 'open'; if (d2(h, t) < 0.6 && h.y - t.y < 1) { h.mode = 'pinch'; h.wait = 0.5; } } // the computer god is fooled now and then too
        const five = !want && !taken.has(F?.id) && sim.actors.find(a => a.hop > 0 && a.state === 'run' && !taken.has(a.id) && d2(h, a) < 7); if (five) { taken.add(five.id); t = { x: five.x, y: five.y + 1.7, z: five.z }; }
        const rock = !want && !five && sim.rocks.find(b => !taken.has(b) && sim.actors.some(a => a.state === 'run' && d2(a, b) < R.fireR)); if (rock) { taken.add(rock); t = { x: rock.x, y: sim.surface(rock.x, rock.z) + 1.4, z: rock.z }; h.mode = 'cup'; }
        const caller = !want && sim.actors.find(a => loud(a) && a.state === 'run' && !taken.has(a.id)); // someone still standing called: cover them
        if (caller) { taken.add(caller.id); t = { x: caller.x, y: sim.surface(caller.x, caller.z) + 1.4, z: caller.z }; h.mode = 'cup'; }
      }
      const dx = t.x - h.x, dy = t.y - h.y, dz = t.z - h.z, l = Math.hypot(dx, dy, dz) || 1, s = Math.min(l, skill * dt);
      h.x += dx / l * s; h.y += dy / l * s; h.z += dz / l * s;
      sim.setHand(i, { x: h.x, y: h.y, z: h.z, dir: h.dir, mode: h.mode, joints: joints ? joints(h, i) : null });
    });
  };
}
