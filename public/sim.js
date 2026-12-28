// God Needs a Hand: all rules. Runs on the server; no rendering, no network.
import { poseHand } from './hands.js'; import { height, KNOLLS, RADIUS, TEMPLE_R, SACRED_R, setMap } from './terrain.js';
export const R = {
  learn: 25, count: 3, run: 60, flood: 120, judgeIntro: 6, judge: 28, result: 34,
  walk: 1.7, carry: 1.3, wade: 0.7, shadow: 1.75, turned: 1.45,
  dashTime: 0.35, dashMul: 2.5, villagerDash: 3.5, shadowDash: 5,
  catchR: 0.75, catchRest: 7, downTime: 4, breath: 2, deep: 0.6, immune: 2.5,
  grabR: 2.2, grabUp: 4, grabFor: 0.45, gripTime: 4, gripRest: 2.4, slipRest: 0.5, fumble: 0.6, slipSpeed: 32, letGo: 0.25, lostHand: 0.5,
  shieldR: 2.1, bridgeLen: 2.9, bridgeWid: 1.3, low: 1.9,
  beat: 1, early: 0.16, late: 0.24, offBeat: 0.2, pullRest: 0.6, pulls: 14, godShare: 0.5, // Judgment: 14 pulls on the beat by everyone decides it
  shout: 2.5, shoutRest: 4,
  slapSpeed: 11, slapR: 2.4, stun: 4, slapRest: 0.8,
  pointR: 10, pointRest: 5, mark: 2, // a villager points: the god sees that Shadow for `mark` seconds
  bigEvery: 3, crawl: 0.45, helpR: 2.4, // every third flame is big: alone you crawl with it, with a friend close by you walk
  vigil: 40, gust: 22, // once every flame is lit in the flood, hold out this long until dawn; a gust blows one out, and it must be lit again
  up: 8, stormFirst: 30, stormEvery: 38, stormWarn: 7, stormPush: 2, // storm: both hands above `up` for `stormPush` seconds, or shelter at the temple
  boltR: 3.2, boltStun: 8, boltTake: 0.25, boltEvery: 75, // lightning: pinch high to take it, open the hand to drop it; a used bolt comes back after boltEvery seconds
  fakeRest: 16, tricked: 2.4, // fake call: a Shadow leaves a false fallen villager where it stands; a hand that grabs it goes numb
  hide: 8, hideRest: 14, unmaskR: 1.8, // disguise: phones show the Shadow as a villager until it lunges, catches someone, is stunned or is pointed at
  hop: 2, hopRest: 9, fiveR: 1.3, fiveUp: 1.6, zoom: 3, zoomMul: 1.5, // high five: a villager jumps, the god touches them, they run faster
  flameEvery: 15, maxFlames: 3,
  fogClear: 10, fogHide: 0.3, fogSweep: 10, fogR: 3.6, // fog: an open hand moving faster than this clears a patch, which closes again over fogClear seconds
  fireFirst: 12, fireEvery: 8, fireWarn: 2.8, fireR: 1.8, fireDaze: 2, // burning rocks: a shield stops one
  lendAt: 12, lendAsk: 9, lendHold: 0.8, lendSpeed: 11, lendCarry: 6.5, catchHand: 2.2, lendFree: 1.5, takeHold: 1, takeGap: 5, takes: 3, harmFor: 5, // the lent hand: the temple asks at lendAt, and takes a hand if none is offered within lendAsk
  guess: 30, reveal: 7, guessSoon: 2.5, oneHand: 0.5, // naming the holder, then the answer; a god who guesses wrong pulls with one hand at Judgment
  waveFirst: 38, waveEvery: 18, waveWarn: 3, waveHalf: 1.9
};
// The five nights. Each adds one thing to learn; `look` picks the colours.
export const LEVELS = [
  { name: 'Calm night', line: 'Four flames, a gentle sea and no tricks. Start here.', map: 'whole', look: 'calm', need: 4, catchRest: 10 },
  { name: 'Storm night', line: 'Storms close in from every side, and the Shadow learns to trick you.', map: 'whole', look: 'storm', storms: true, tricks: true, big: true, bolts: true },
  { name: 'Broken island', line: 'A deep channel cuts off the temple. The god must bridge it or carry people over.', map: 'split', look: 'gold', current: 1.6, tricks: true, big: true, bolts: true },
  { name: 'Fog night', line: 'Fog hides the villagers from the god, who must wave it away by hand.', map: 'whole', look: 'fog', fog: true, tricks: true, big: true, bolts: true },
  { name: 'Fire night', line: 'Burning rocks fall from the sky, on top of storms and tricks.', map: 'whole', look: 'fire', fire: true, storms: true, tricks: true, big: true, bolts: true }
];
// Seconds left on the clock: until dawn while every flame burns, otherwise until the sea wins.
export const clock = s => Math.max(0, Math.ceil(s.vg != null ? Math.min(s.vg, s.left) : s.ph === 'guess' ? s.left - R.reveal : s.left));
// Where everyone stands while the holder is named: open sand between two hills, clear on every map. at(r, up) is a point on the line from the temple through the middle.
export const LINE = { r: 9.4, c: Math.cos(1.257), s: Math.sin(1.257), at: (r, up) => [LINE.c * r, up, LINE.s * r] };
export const handWork = l => { const t = [l.sv && `saved ${l.sv}`, l.li && `carried ${l.li}`, l.hm && `put ${l.hm} in danger`, l.st && `missed ${l.st} ${l.st === 1 ? 'storm' : 'storms'}`].filter(Boolean); return t.length ? `The lent hand ${t.join(', ')}.` : 'The lent hand saved nobody.'; }; // clues for the guess
export const STARS = ['Dawn came', 'Nobody left behind', 'The god lived'], starsFor = o => [!!o.dawn, o.left === 0, !!o.god];
export const FOG = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (i + (j % 2 ? 0.25 : -0.25)) * 3.1, z = j * 3.1, r = Math.hypot(x, z); if (r < 13.6 && r > 3.2) FOG.push({ x, z }); } // patches of fog; the temple stays clear
// Offerings: each flame lit gives the god something for the rest of the round.
export const OFFER = ['Your grip lasts longer', 'Your bridges are bigger', 'Your shields are wider', 'You can hold two lightning bolts'];
export const power = lit => ({ grip: R.gripTime + (lit >= 1 ? 2 : 0), bridge: lit >= 2 ? 1.4 : 1, shield: lit >= 3 ? 1.35 : 1 });
export const PEOPLE = [ // colour and hat shape both identify a player
  { name: 'Ruby', colour: '#e5484d', hat: 'cone' }, { name: 'Saffron', colour: '#f5b82e', hat: 'box' },
  { name: 'Teal', colour: '#2fb8a6', hat: 'ball' }, { name: 'Rose', colour: '#f08bb4', hat: 'ring' },
  { name: 'Cobalt', colour: '#4c7dff', hat: 'cone' }, { name: 'Lime', colour: '#a4d233', hat: 'box' },
  { name: 'Plum', colour: '#b46be0', hat: 'ball' }, { name: 'Chalk', colour: '#eceae4', hat: 'ring' }
];
// Who plays what, from the number of phones. The god is one more player, so 7 phones means 8 people.
export const MAX_PHONES = 7;
export function modeFor(phones, fill = true) {
  const bots = fill || !phones, shadows = phones >= 6 ? 2 : phones >= 3 ? 1 : 0, villagers = phones - shadows;
  return { phones, villagers, shadows, botVillagers: bots ? Math.max(0, 3 - villagers) : 0, botShadows: bots && !shadows ? 1 : 0 };
}
const N = ['no', 'one', 'two', 'three', 'four', 'five'], many = (n, w) => `${N[n]} ${w}${n === 1 ? '' : 's'}`;
export function describe(m, god = true) {
  const parts = [god && 'the god', m.villagers && many(m.villagers, 'villager'), m.shadows && many(m.shadows, 'Shadow')].filter(Boolean), list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
  const cpu = [!god && 'the god', m.botVillagers && many(m.botVillagers, 'villager'), m.botShadows && 'the Shadow'].filter(Boolean), n = m.phones + (god ? 1 : 0);
  return { title: n === 1 ? '1 player' : `${n} players`, people: n ? `You play ${list(parts)}.` : 'Nobody has joined yet.', computer: cpu.length ? `The computer plays ${list(cpu)}.` : m.shadows ? 'No computer players.' : 'No Shadow this time, only the sea.' };
}
// With two Shadows, flames come faster. With none, the sea does the hunting: it rises sooner and waves come more often.
const tune = (v, s) => ({ need: v === 1 ? 4 : v === 2 && s ? 4 : 5, flameEvery: s > 1 ? 9 : R.flameEvery, waveEvery: s ? R.waveEvery : 9, nextWave: s ? R.waveFirst : 14, rise: s ? 0.6 : 0.2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// What each viewer is told. The god hears a fake call as a real one, and never hears about disguises.
const PRIVATE = ['holder', 'guess']; // for the log only: nobody playing may hear these
const SECRET = ['setup', 'disguise', 'unmasked', 'accused'];
export function heard(all, viewer) { const ev = all.filter(e => !PRIVATE.includes(e.type)); return viewer !== 'god' ? ev : ev.flatMap(e => SECRET.includes(e.type) ? [] : e.type === 'fake' ? [{ type: 'down', t: e.t, phase: e.phase, id: e.fake, cause: 'shadow', others: 0 }, { type: 'shout', t: e.t, phase: e.phase, id: e.fake, down: true }] : e.type === 'tricked' ? [{ ...e, by: undefined }] : [e]); }

export class Sim {
  // gated: practice has no clock. It ends when every person, and the god if someone plays it, says they are ready.
  constructor({ rand = Math.random, gated = false, level = 1, lending = false } = {}) { this.rand = rand; this.lending = lending; this.setLevel(level); this.gated = gated; this.godHere = false; this.godReady = false; this.actors = []; this.phase = 'lobby'; this.left = 0; this.events = []; this.hands = [null, null]; this.clear(); }
  setLevel(n) { this.level = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(n) || 0)); this.lv = LEVELS[this.level]; setMap(this.lv.map); this.fog = this.lv.fog ? FOG.map(() => 0) : null; }
  clear() { this.lend = null; this.lendT = R.lendAt; this.past = []; this.ask = null; this.offer = [0, 0]; this.godGuess = null; this.shown = false; this.fog = this.lv.fog ? FOG.map(() => 0) : null; this.swept = false; this.rocks = []; this.nextFire = R.fireFirst; this.time = 0; this.sea = 0; this.flames = []; this.lit = 0; this.need = 5; this.flameEvery = R.flameEvery; this.waveEvery = R.waveEvery; this.rise = 0.6; this.vigil = R.vigil; this.nextGust = R.gust; this.lost = false; this.nextFlame = 3; this.nextWave = R.waveFirst; this.wave = null; this.tug = 0; this.calls = []; this.outcome = null; this.grip = [{}, {}]; this.big = []; this.flameN = 0; this.storm = null; this.nextStorm = R.stormFirst; this.brace = 0; this.bolts = this.boltCap = this.lv.bolts ? 1 : 0; this.boltT = R.boltEvery; this.want = null; this.drillT = 0; this.fake = null; this.fakes = 0; }
  emit(type, d = {}) { this.events.push({ type, t: +this.time.toFixed(2), phase: this.phase, ...d }); }
  drain() { const e = this.events; this.events = []; return e; }

  // roster: [{ id, person, bot, role: 'villager' | 'shadow' }]
  start(roster) {
    setMap(this.lv.map); this.clear();
    this.actors = roster.map((p, i) => {
      const a = i / roster.length * 6.283, r = p.role === 'shadow' ? 12 : 3;
      return { id: p.id, person: p.person, bot: !!p.bot, origin: p.role, state: p.role === 'shadow' ? 'shadow' : 'run',
        x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0, mx: 0, mz: 0, act: false, flame: false, dash: 0, dashRest: 0,
        rest: 0, stun: 0, down: 0, breath: R.breath, immune: 0, hand: -1, delivered: 0, saved: 0, left: 0, side: 0, taps: 0, pullRest: 0, heave: 0, face: a + 3.14, ready: false, shout: 0, shoutRest: 0, mark: 0, pointRest: 0, fakeRest: 0, hide: 0, hideRest: 0, like: -1, hop: 0, hopRest: 0, zoom: 0 };
    });
    const v = roster.filter(p => p.role === 'villager').length; Object.assign(this, tune(v, roster.length - v)); if (this.lv.need) this.need = Math.min(this.need, this.lv.need);
    this.godReady = false; this.go('learn'); if (this.gated) { this.left = R.count; this.flames = KNOLLS.map((_, k) => k); } // in practice every hill burns, so each villager can try a flame
  }
  go(phase) {
    if (phase !== 'flood') this.fake = null; if (phase !== 'flood') for (const a of this.actors) a.hide = a.hideRest = a.fakeRest = a.hop = a.hopRest = a.zoom = 0;
    if (phase === 'guess') this.gather();
    this.phase = phase; this.left = { guess: R.guess + R.reveal, learn: R.learn, run: R.run, flood: R.flood, judge: R.judgeIntro + R.judge, result: R.result, lobby: 0 }[phase];
    if (phase === 'run') { this.flames = []; this.bolts = this.boltCap = this.lv.bolts ? 1 : 0; this.boltT = R.boltEvery; this.storm = this.want = null; if (this.fog) this.fog.fill(0); this.rocks = []; this.brace = 0; for (const g of this.grip) g.bolt = false; for (const a of this.actors) { a.flame = false; a.mark = a.pointRest = 0; } } // nothing done in practice counts
    if (phase === 'judge') {
      if (this.lend) this.lend.on = false; this.hands = [null, null]; this.wave = this.storm = null; this.rocks = []; for (const g of this.grip) g.bolt = false;
      for (const a of this.actors) { if (a.state === 'held' || a.state === 'down') a.state = 'run'; a.hand = -1; a.flame = false; a.side = 0; a.taps = 0; a.stun = 0; a.pullRest = a.heave = 0; } this.beatN = -1; this.godRest = this.godHeave = 0;
    }
    this.emit('phase', { to: phase });
  }
  actor(id) { return this.actors.find(a => a.id === id); }
  input(id, { mx = 0, mz = 0, act = false } = {}) {
    const a = this.actor(id); if (!a) return; const l = Math.max(1, Math.hypot(mx, mz)); a.mx = mx / l; a.mz = mz / l; if (act) a.act = true;
  }
  ready(id, on = true) { if (this.phase !== 'learn') return; if (id === 'god') this.godReady = !!on; else { const a = this.actor(id); if (a) a.ready = !!on; } }
  readiness() { const p = this.actors.filter(a => !a.bot).map(a => a.ready); if (this.godHere) p.push(this.godReady); return [p.filter(Boolean).length, p.length]; }
  waiting() { const [n, all] = this.readiness(); return this.gated && this.phase === 'learn' && n < all; }
  shout(id) { const a = this.actor(id); if (!a || a.state === 'shadow' || a.state === 'held' || a.shoutRest > 0 || !(this.playing() || this.phase === 'learn')) return;
    a.shout = R.shout; a.shoutRest = R.shoutRest; this.emit('shout', { id, down: a.state === 'down' }); }
  // Villagers can see the Shadow and the god cannot, so pointing at it lends the god their eyes for a moment.
  point(id, target) { const a = this.actor(id); if (!a || a.pointRest > 0 || (a.state !== 'run' && a.state !== 'down') || !(this.playing() || this.phase === 'learn')) return;
    const far = this.phase === 'learn' ? 99 : R.pointR, F = this.fake;
    if (F && target === F.id && dist(a, F) < far) { a.pointRest = R.pointRest; this.fake = null; return this.emit('exposed', { id, x: +F.x.toFixed(1), z: +F.z.toFixed(1) }); }
    const real = target && this.actor(target); if (real && real !== a && real.state === 'run' && dist(a, real) < far) { a.pointRest = R.pointRest; return this.emit('accused', { id, target }); } // a wrong guess costs the pointer their next few seconds of pointing
    const b = this.actors.filter(b => b.state === 'shadow' && (!target || b.id === target) && dist(a, b) < far).sort((p, q) => dist(a, p) - dist(a, q))[0]; if (!b) return;
    this.unmask(b, 'pointed'); a.pointRest = R.pointRest; b.mark = R.mark; this.emit('point', { id, target: b.id, x: +b.x.toFixed(1), z: +b.z.toFixed(1) }); }
  // The Shadow's two tricks. The false villager borrows the name of someone still standing, so a careful god can notice there are two of them.
  trick(id) { const a = this.actor(id); if (!this.lv.tricks || !a || a.state !== 'shadow' || a.stun > 0 || a.fakeRest > 0 || this.fake || !(this.playing() || this.phase === 'learn')) return;
    const c = this.actors.filter(b => b.state === 'run'); if (!c.length) return; const b = c[Math.floor(this.rand() * c.length)];
    a.fakeRest = R.fakeRest; this.fake = { id: 'f' + ++this.fakes, person: b.person, x: a.x, z: a.z, y: 0, face: a.face, left: R.downTime, by: id }; this.emit('fake', { id, fake: this.fake.id, x: +a.x.toFixed(1), z: +a.z.toFixed(1) }); }
  disguise(id) { const a = this.actor(id); if (!this.lv.tricks || !a || a.state !== 'shadow' || a.stun > 0 || a.hide > 0 || a.hideRest > 0 || !(this.playing() || this.phase === 'learn')) return;
    const b = this.actors.filter(b => b.state === 'run').sort((p, q) => dist(a, q) - dist(a, p))[0]; if (!b) return; a.like = b.person; a.hide = R.hide; this.emit('disguise', { id }); } // copies whoever is farthest away
  unmask(a, why) { if (!(a.hide > 0)) return; a.hide = 0; a.hideRest = R.hideRest; this.emit('unmasked', { id: a.id, why }); }
  daze(a, t) { this.unmask(a, 'stunned'); a.stun = t; a.rest = Math.max(a.rest, t); }
  hop(id) { const a = this.actor(id); if (!a || a.state !== 'run' || a.hopRest > 0 || !(this.playing() || this.phase === 'learn')) return; a.hop = R.hop; a.hopRest = R.hopRest; this.emit('hop', { id }); }
  // The palm or any fingertip near a jumping villager counts as a high five.
  // Fog hides villagers from the god, except those who call, jump, fall or carry a flame. Open hands sweep it away.
  hidden(a) { if (!this.fog || a.state !== 'run' || Math.hypot(a.x, a.z) < SACRED_R || a.flame || a.shout > 0 || a.hop > 0) return false; let k = -1, d = 9; FOG.forEach((p, i) => { const q = dist(a, p); if (q < d) { d = q; k = i; } }); return d < 2.4 && this.fog[k] < R.fogHide; }
  sweep(h) { if (this.fog && h.mode !== 'pinch' && h.speed > R.fogSweep && this.gap(h) < 6) FOG.forEach((p, i) => { if (dist(h, p) < R.fogR) { if (this.fog[i] < R.fogHide && !this.swept) { this.swept = true; this.emit('swept'); } this.fog[i] = 1; } }); }
  // Burning rocks: a ring shows where each will land. Stand clear, or stand under a shield.
  stepFire(dt) {
    this.nextFire -= dt; if (this.nextFire <= 0 && !this.storm) { this.nextFire = R.fireEvery; const out = this.actors.filter(a => a.state === 'run' && Math.hypot(a.x, a.z) > SACRED_R), n = this.phase === 'flood' ? 3 : 2;
      for (let i = 0; i < n; i++) { const t = i < 2 && out.length ? out[Math.floor(this.rand() * out.length)] : null, w = this.rand() * 6.283, r = t ? this.rand() * 1.5 : 5.5 + this.rand() * 6; let x = (t ? t.x : 0) + Math.cos(w) * r, z = (t ? t.z : 0) + Math.sin(w) * r; const q = Math.hypot(x, z), k = q < SACRED_R + R.fireR ? (SACRED_R + R.fireR) / (q || 1) : q > RADIUS ? RADIUS / q : 1; x *= k; z *= k; if (this.rocks.every(b => dist(b, { x, z }) > R.fireR)) this.rocks.push({ x, z, t: R.fireWarn + i * 0.35 }); }
      this.emit('fire-warning'); }
    for (const b of this.rocks) { if ((b.t -= dt) > 0) continue; const at = { x: +b.x.toFixed(1), z: +b.z.toFixed(1) }; if (this.shields().some(h => dist(b, h) < R.shieldR * this.power().shield + 0.6)) { this.emit('blocked', at); continue; }
      const near = this.actors.filter(a => dist(a, b) < R.fireR && Math.hypot(a.x, a.z) > SACRED_R), hit = near.filter(a => a.state === 'run' && !a.immune); this.emit('fire', { ...at, hit: hit.length }); for (const a of near) if (a.state === 'shadow') this.daze(a, R.fireDaze); for (const a of hit) this.fall(a, 'fire'); }
    this.rocks = this.rocks.filter(b => b.t > 0);
  }
  touches(h, a) { const near = (x, y, z, r) => Math.hypot(x - a.x, z - a.z) < r && Math.abs(y - a.y - 1) < R.fiveUp; if (near(h.x, h.y, h.z, R.fiveR)) return true; const j = h.joints; return !!j && [4, 9, 14, 19, 24].some(k => near(j[k * 3], j[k * 3 + 1], j[k * 3 + 2], R.fiveR * 0.8)); }
  power() { return power(this.playing() ? this.lit : 0); }
  helped(a) { return this.actors.some(b => b !== a && b.state === 'run' && b.flame !== 2 && dist(a, b) < R.helpR); }
  // Judgment: anyone may pull or push, whatever happened to them earlier. A drum beats once a second; pulls on the beat count in full.
  onBeat() { const d = (R.judge - this.left) % R.beat; return d <= R.late || R.beat - d <= R.early; }
  pull(id, side) { const a = this.actor(id); if (this.phase !== 'judge' || !a || this.left > R.judge) return;
    a.side = side > 0 ? 1 : -1; if (a.pullRest > 0) return; const on = this.onBeat(); a.pullRest = R.pullRest; a.heave = 0.35; a.taps += a.side; this.tug += a.side * (on ? 1 : R.offBeat) / (this.actors.length * R.pulls); this.emit('pull', { id, side: a.side, on }); }
  godPull() { if (this.phase !== 'judge' || this.left > R.judge || this.godRest > 0) return; const on = this.onBeat(); this.godRest = R.pullRest; this.tug += R.godShare * (this.lend && this.godGuess !== this.lend.id ? R.oneHand : 1) * (on ? 1 : R.offBeat) / (this.actors.length * R.pulls); this.emit('pull', { id: 'god', side: 1, on }); }

  // hand: { x, y, z, dir, mode: 'open' | 'pinch' | 'cup' | 'flat', joints }
  setHand(i, h) { if (this.lend && this.lend.on && this.lend.i === i) return; this.putHand(i, h); } // a lent hand no longer answers to the god
  putHand(i, h) { // the tracked point moves from palm to fingertips on a pinch; clearing prev keeps that jump from counting as speed
    if (this.phase === 'judge' || this.phase === 'result') { this.hands[i] = null; return; }
    const old = this.hands[i];
    if (h && old) { h.vy = old.vy; h.speed = old.speed; h.slapRest = old.slapRest; h.prev = old.prev; h.was = old.was; h.fast = old.fast; h.ask = old.ask; if ((old.mode === 'pinch') !== (h.mode === 'pinch')) h.prev = null; } else if (h) { h.vy = 0; h.speed = 0; h.slapRest = 0; h.was = 'open'; h.fast = 0; h.ask = 0; }
    this.hands[i] = h;
  }
  surface(x, z) { return Math.max(height(x, z), this.sea); }
  gap(h) { return h.y - this.surface(h.x, h.z); }
  shields() { return this.hands.filter(h => h && h.mode === 'cup' && this.gap(h) < R.low); }
  bridged(x, z) {
    return this.hands.some(h => { if (!h || h.mode !== 'flat' || this.gap(h) > R.low) return false;
      const dx = x - h.x, dz = z - h.z, f = dx * Math.cos(h.dir) + dz * Math.sin(h.dir), s = -dx * Math.sin(h.dir) + dz * Math.cos(h.dir);
      const k = this.power().bridge; return Math.abs(f) < R.bridgeLen * k && Math.abs(s) < R.bridgeWid * k; });
  }
  shielded(a) { const r = R.shieldR * this.power().shield; return this.shields().some(h => dist(a, h) < r); }
  depth(x, z) { return this.bridged(x, z) ? 0 : this.sea - height(x, z); }
  inWave(a) { // the temple hill is safe
    if (Math.hypot(a.x, a.z) < SACRED_R) return false; const d = Math.atan2(a.z, a.x) - this.wave.dir; return Math.cos(d) > Math.cos(R.waveHalf);
  }
  // The lent hand. The god gives one hand to a player picked at random and never learns who; the computer walks that player's body meanwhile.
  holds(id) { return !!this.lend && this.lend.id === id && this.lend.on && this.playing(); }
  end() { this.go(this.lend ? 'guess' : 'judge'); }
  stepAsk(dt) {
    if (!this.lending || (this.lend && this.lend.on) || this.actors.length < 3) return;
    if (this.ask === null) { if ((this.lendT -= dt) > 0 || this.storm) return; this.ask = R.lendAsk; return this.emit('lend-ask'); }
    this.ask -= dt; this.offer = this.hands.map((h, i) => h && h.mode !== 'pinch' && Math.hypot(h.x, h.z) < SACRED_R && this.gap(h) < 6 ? this.offer[i] + dt : 0);
    const i = this.offer.findIndex(t => t > R.lendHold); if (i >= 0) return this.give(i, true);
    if (this.ask <= 0) this.give(this.actors.some(a => a.state === 'held' && a.hand === 0) ? 1 : 0, false);
  }
  give(i, offered, id = null) {
    const held = this.actors.find(a => a.state === 'held' && a.hand === i); if (held) this.release(held, i, 'lent'); const g = this.grip[i]; if (g.bolt) { g.bolt = false; this.bolts++; } g.rest = 0;
    if (!id) { const fresh = this.actors.filter(a => !this.past.includes(a.id)), last = this.past.at(-1), pot = (fresh.length ? fresh : this.actors.filter(a => a.id !== last)).flatMap(a => Array(a.bot ? 1 : 3).fill(a.id)); id = pot[Math.floor(this.rand() * pot.length)]; } // people are picked more often than computer players
    const h = this.hands[i], a = this.actor(id); this.ask = null; this.offer = [0, 0];
    this.lend = { i, id, on: true, x: h ? h.x : 0, y: h ? h.y : 7, z: h ? h.z : 0, dir: -Math.PI / 2, mx: 0, mz: 0, mode: 'open', slap: 0, by: null, free: 0, saved: 0, lifts: 0, storms: 0, harm: 0, take: 0 };
    this.emit('lent', { hand: i, offered, again: this.past.length }); this.emit('holder', { id, origin: a.origin, bot: a.bot });
  }
  // A god who doubts the holder drags the lent hand to the temple. The temple soon asks again, and passes it to someone who has not had it.
  takeBack() { const L = this.lend; L.on = false; L.by = null; this.past.push(L.id); this.grip[L.i].rest = 0; this.lendT = R.takeGap; this.emit('taken-back', { hand: L.i }); }
  // The holder's controls. mode: 'open' | 'pinch' | 'cup' | 'flat' | 'up' | 'slap'
  steer(id, { mx = 0, mz = 0, mode = 'open' } = {}) { if (!this.holds(id)) return; const L = this.lend, l = Math.max(1, Math.hypot(mx, mz)); L.mx = mx / l; L.mz = mz / l; if (mode === 'slap' && L.mode !== 'slap' && L.slap <= 0) L.slap = 0.5; L.mode = mode; }
  stepLend(dt) {
    const L = this.lend; if (!L || !L.on) return; const own = this.hands[1 - L.i], carrying = this.actors.some(a => a.state === 'held' && a.hand === L.i), near = (v, to, k) => v + Math.max(-k * dt, Math.min(k * dt, to - v)); L.slap = Math.max(0, L.slap - dt); L.free = Math.max(0, L.free - dt);
    let mode = L.mode === 'up' || L.mode === 'slap' ? 'flat' : L.mode;
    if (L.by !== null && own) { mode = 'open'; L.x = near(L.x, own.x, 30); L.y = near(L.y, own.y + 0.4, 30); L.z = near(L.z, own.z, 30); }
    else { const v = carrying ? R.lendCarry : R.lendSpeed; L.x += L.mx * v * dt; L.z += L.mz * v * dt; const r = Math.hypot(L.x, L.z); if (r > 14) { L.x *= 14 / r; L.z *= 14 / r; }
      const s = this.surface(L.x, L.z), five = this.actors.some(a => a.hop > 0 && a.state === 'run' && Math.hypot(a.x - L.x, a.z - L.z) < 1.5), y = L.slap > 0.24 ? s + 6 : L.slap > 0 ? s + 0.6 : L.mode === 'up' ? R.up + 1.6 : mode === 'pinch' ? s + (carrying ? 2.6 : 1) : mode === 'open' ? s + (five ? 1.4 : 3) : s + 1.2; L.y = near(L.y, y, L.slap > 0 && L.slap <= 0.24 ? 34 : 22); }
    const want = mode === 'flat' && L.mode === 'flat' ? Math.atan2(-L.z, -L.x) : -Math.PI / 2, q = Math.atan2(Math.sin(want - L.dir), Math.cos(want - L.dir)); L.dir += q * Math.min(1, dt * 10); // a bridge always points at the temple
    this.putHand(L.i, { x: L.x, y: L.y, z: L.z, dir: L.dir, mode, joints: poseHand(L.i, L, -L.dir - Math.PI / 2, mode) });
  }
  // The god can grab the lent hand and hold it down, for as long as a grip lasts.
  stepCatch(h, g, i, dt, held) {
    const L = this.lend; if (!L || !L.on || i === L.i) return false;
    if (L.by === i) { g.off = h && h.mode === 'pinch' ? 0 : (g.off || 0) + dt; g.time -= dt; if (g.off <= R.letGo && g.time > 0) { L.take = this.past.length < R.takes && Math.hypot(L.x, L.z) < SACRED_R ? L.take + dt : 0; if (L.take > R.takeHold) { this.tire(g, 0.5); this.takeBack(); } return true; } L.take = 0; L.by = null; L.free = R.lendFree; this.tire(g, R.gripRest); this.emit('hand-free'); return true; }
    if (!h || !(h.ask > 0) || held || g.rest || L.free > 0 || Math.hypot(h.x - L.x, h.y - L.y, h.z - L.z) > R.catchHand) return false;
    if (this.actors.some(a => a.state === 'down' && dist(a, h) < Math.hypot(h.x - L.x, h.z - L.z))) return false; // someone fallen comes first
    L.by = i; h.ask = 0; g.off = 0; g.time = g.max = this.power().grip; this.emit('hand-caught', { hand: L.i }); return true;
  }
  // Before the Judgment everyone stands in front of the god and names who had the hand.
  suspects() { return this.actors.map(a => a.id); }
  gather() { this.sea = 0.2; this.wave = this.storm = this.fake = null; this.rocks = []; this.flames = []; if (this.fog) this.fog = this.fog.map(() => 1); const n = this.actors.length; this.hands = [null, null]; if (this.lend) { this.lend.on = true; this.lend.by = null; } for (const g of this.grip) { g.bolt = false; g.rest = 0; }
    this.actors.forEach((a, i) => { if (a.state === 'held' || a.state === 'down') a.state = 'run'; const t = (i - (n - 1) / 2) * Math.min(1.25, 6 / n); a.x = LINE.c * LINE.r - LINE.s * t; a.z = LINE.s * LINE.r + LINE.c * t; a.y = this.surface(a.x, a.z); a.face = 1.257; a.hand = -1; a.flame = false; a.stun = a.mark = a.shout = a.dash = 0; a.guess = null; }); }
  guess(id, who) { if (this.phase !== 'guess' || this.shown || id === who || !this.actor(who)) return; if (id === 'god') this.godGuess = who; else { const a = this.actor(id); if (!a) return; a.guess = who; } this.emit('guess', { id, who }); }
  guessed() { const p = this.actors.filter(a => !a.bot).map(a => a.guess); if (this.godHere) p.push(this.godGuess); return [p.filter(Boolean).length, p.length]; }
  stepGuess(dt) {
    const L = this.lend; if (!this.shown) {
      this.hands.forEach((h, i) => { if (!h) return; h.ask = h.mode !== 'pinch' ? 0 : h.was !== 'pinch' ? R.grabFor : Math.max(0, h.ask - dt); h.was = h.mode; if (h.ask > 0 && i !== L.i) { const c = this.actors.filter(a => dist(a, h) < R.grabR).sort((a, b) => dist(a, h) - dist(b, h))[0]; if (c) { h.ask = 0; if (c.id !== this.godGuess) this.guess('god', c.id); } } });
      if (!this.godHere && !this.godGuess && this.left < R.reveal + R.guess - 5) { const s = this.suspects(); this.guess('god', s[Math.floor(this.rand() * s.length)]); }
      const [n, all] = this.guessed(); if (n >= all && this.left < R.reveal + R.guess - 6) this.left = Math.min(this.left, R.reveal + R.guessSoon);
      if (this.left <= R.reveal) { this.shown = true; const v = this.votes(); this.emit('reveal', { id: L.id, god: this.godGuess === L.id, right: v.right, of: v.of }); }
    }
    if (this.shown) { const a = this.actor(L.id), k = Math.min(1, dt * 3), y = this.surface(a.x, a.z) + 2.5; if (!this.hands[L.i]) Object.assign(L, { x: 0, y: 8, z: 0 }); L.x += (a.x - LINE.c * 1.1 - L.x) * k; L.y += (y - L.y) * k; L.z += (a.z - LINE.s * 1.1 - L.z) * k; this.putHand(L.i, { x: L.x, y: L.y, z: L.z, dir: 1.257, mode: 'open', joints: poseHand(L.i, L, -1.257 - Math.PI / 2, 'open') }); } // the hand comes from behind, so its fingers point at the holder
  }
  // The holder's own answer is left out: they know.
  votes() { const L = this.lend, v = this.actors.filter(a => a.id !== L.id && a.guess); return { right: v.filter(a => a.guess === L.id).length, of: v.length }; }
  playing() { return this.phase === 'run' || this.phase === 'flood'; }

  step(dt) {
    if (this.phase === 'lobby') return;
    dt = Math.min(dt, 0.1); this.time += dt; if (this.waiting() && this.left > 0) this.left = R.count; else this.left -= dt;
    if (this.phase === 'judge') this.stepJudge(dt); else if (this.phase === 'guess') this.stepGuess(dt);
    else if (this.phase !== 'result') { if (this.fog) this.fog = this.fog.map(k => Math.max(0, k - dt / R.fogClear)); if (this.fake) { this.fake.y = this.surface(this.fake.x, this.fake.z) - 0.25; if ((this.fake.left -= dt) <= 0) { this.emit('fake-gone', { x: +this.fake.x.toFixed(1), z: +this.fake.z.toFixed(1) }); this.fake = null; } } this.stepHands(dt); for (const a of this.actors) this.stepActor(a, dt); if (this.playing()) this.stepWorld(dt); else this.stepDrill(dt); }
    if (this.left > 0) return;
    if (this.phase === 'learn') this.go('run');
    else if (this.phase === 'run') this.go('flood');
    else if (this.phase === 'flood') this.end(); else if (this.phase === 'guess') this.go('judge');
    else if (this.phase === 'judge') this.finish();
    else if (this.phase === 'result') { this.go('lobby'); this.actors = []; this.clear(); }
  }
  stepWorld(dt) {
    this.sea = this.phase === 'run' ? 0.2 * (1 - this.left / R.run) : Math.min(1.5, 0.2 + 1.3 * (1 - this.left / R.flood) / this.rise);
    this.stepAsk(dt);
    this.nextFlame -= dt;
    if (this.nextFlame <= 0) {
      this.nextFlame = this.flameEvery;
      const free = KNOLLS.map((_, k) => k).filter(k => !this.flames.includes(k));
      if (this.flames.length < R.maxFlames) { const k = free[Math.floor(this.rand() * free.length)]; this.flames.push(k); const big = this.lv.big && ++this.flameN % R.bigEvery === 0 && this.actors.filter(a => a.state !== 'shadow').length > 1; if (big) this.big.push(k); this.emit('flame', { knoll: k, big }); }
    }
    this.stepCharge(dt); if (this.lv.storms) this.stepStorm(dt); if (this.lv.fire) this.stepFire(dt);
    if (!this.storm) this.nextWave -= dt; // a wave hits one side, so several people need a hand at the same moment
    if (this.nextWave <= 0 && !this.storm) {
      this.nextWave = this.waveEvery; const near = this.actors.filter(a => a.state === 'run' && Math.hypot(a.x, a.z) > SACRED_R);
      const t = near[Math.floor(this.rand() * near.length)]; this.wave = { dir: t ? Math.atan2(t.z, t.x) : this.rand() * 6.28, left: R.waveWarn }; this.emit('wave-warning');
    }
    if (this.wave && (this.wave.left -= dt) <= 0) {
      const hit = this.actors.filter(a => a.state === 'run' && this.inWave(a) && !this.bridged(a.x, a.z) && !this.shielded(a));
      this.wave = null; this.emit('wave', { hit: hit.length }); for (const a of hit) this.fall(a, 'wave');
    }
    if (!this.actors.some(a => a.state !== 'shadow')) { this.lost = true; this.emit('all-lost'); return this.end(); }
    if (this.lit >= this.need) { // lighting them all brings the flood, never the end: the village must hold out until dawn
      if (this.phase === 'run') { this.emit('all-lit'); return this.go('flood'); }
      if ((this.vigil -= dt) <= 0) { this.emit('dawn'); return this.end(); }
      if ((this.nextGust -= dt) <= 0) { this.nextGust = R.gust; this.lit--; this.nextFlame = Math.min(this.nextFlame, 1); this.emit('blown', { lit: this.lit }); }
    }
  }
  // Practice: the god can ask for a real storm or burning rock. It comes back until they stop it, and it never hurts anyone.
  drill(kind) { if (this.phase !== 'learn') return; this.want = (kind === 'storm' && this.lv.storms) || (kind === 'rock' && this.lv.fire) ? kind : null; this.storm = null; this.rocks = []; this.brace = 0; this.drillT = 1; }
  stepDrill(dt) {
    if (!this.want) return; if (!this.storm && !this.rocks.length && (this.drillT -= dt) > 0) return;
    if (this.want === 'storm') {
      if (!this.storm) { this.brace = 0; this.storm = { left: R.stormWarn }; return this.emit('storm-warning'); }
      if (this.brace >= R.stormPush) { this.storm = this.want = null; this.brace = 0; return this.emit('storm-held'); }
      if ((this.storm.left -= dt) <= 0) { this.storm = null; this.brace = 0; this.drillT = 2.5; this.emit('storm', { hit: 0 }); }
    } else {
      if (!this.rocks.length) { const w = this.rand() * 6.283; this.rocks = [{ x: Math.cos(w) * 7, z: Math.sin(w) * 7, t: R.fireWarn * 2 }]; return this.emit('fire-warning'); }
      const b = this.rocks[0]; if ((b.t -= dt) > 0) return; const at = { x: +b.x.toFixed(1), z: +b.z.toFixed(1) }, ok = this.shields().some(h => dist(b, h) < R.shieldR + 0.6);
      this.rocks = []; this.drillT = 2; if (ok) this.want = null; this.emit(ok ? 'blocked' : 'fire', ok ? at : { ...at, hit: 0 });
    }
  }
  // A used bolt charges again, one at a time. The fourth offering lets the god keep two.
  stepCharge(dt) { if (this.bolts + this.grip.filter(g => g.bolt).length >= this.boltCap) { this.boltT = R.boltEvery; return; } if ((this.boltT -= dt) <= 0) { this.boltT = R.boltEvery; this.bolts++; this.emit('bolt-ready'); } }
  tire(g, t, numb = false) { g.rest = g.full = t; g.numb = numb; }
  // A storm closes in from every side. The god holds it off with both raised hands, and can do nothing else meanwhile; villagers can run for the temple hill.
  stepStorm(dt) {
    if (!this.storm) { this.nextStorm -= dt; if (this.nextStorm > 0 || this.wave) return; this.nextStorm = R.stormEvery; this.nextWave = Math.max(this.nextWave, 6); this.brace = 0; this.storm = { left: R.stormWarn }; return this.emit('storm-warning'); }
    if (this.brace >= R.stormPush) { this.storm = null; this.brace = 0; return this.emit('storm-held'); }
    if ((this.storm.left -= dt) > 0) return;
    const hit = this.actors.filter(a => a.state === 'run' && Math.hypot(a.x, a.z) > SACRED_R && !this.bridged(a.x, a.z) && !this.shielded(a));
    if (this.lend && this.lend.on && this.lend.y < R.up) this.lend.storms++;
    this.storm = null; this.brace = 0; this.emit('storm', { hit: hit.length }); for (const a of hit) this.fall(a, 'storm');
  }
  // Lightning: pinch the sky to take the bolt, move over a spot, open the hand. True while this hand is busy with it.
  stepBolt(h, g, i, dt, held) {
    if (g.bolt) {
      if (h && h.mode === 'pinch') { g.bx = h.x; g.bz = h.z; g.gone = 0; return true; }
      g.gone += dt; if (g.gone < (h ? 0.08 : R.lostHand)) return true; g.bolt = false; g.sky = 0;
      if (!h || Math.hypot(g.bx, g.bz) > RADIUS + 2) { this.bolts++; return false; } // lost tracking or dropped off the table: it goes back to the sky
      const hit = this.actors.filter(a => a.state === 'shadow' && dist(a, { x: g.bx, z: g.bz }) < R.boltR); for (const a of hit) this.daze(a, R.boltStun);
      if (this.phase === 'learn') this.bolts++; if (g.rest < R.slipRest) this.tire(g, R.slipRest); this.emit('bolt', { hand: i, hits: hit.length, x: +g.bx.toFixed(2), z: +g.bz.toFixed(2) }); return true;
    }
    g.sky = h && h.mode === 'pinch' && h.y > R.up && !held && !this.storm && this.bolts > 0 ? (g.sky || 0) + dt : 0;
    if (g.sky > R.boltTake) { g.bolt = true; g.gone = 0; g.bx = h.x; g.bz = h.z; this.bolts--; this.emit('bolt-taken', { hand: i }); return true; } return false;
  }
  stepHands(dt) {
    this.stepLend(dt);
    const up = this.hands.every(h => h && h.mode !== 'pinch' && h.y > R.up) && !this.actors.some(a => a.state === 'held');
    this.brace = up && (this.storm || this.phase === 'learn') ? Math.min(R.stormPush, this.brace + dt) : Math.max(0, this.brace - dt * 0.5);
    this.hands.forEach((h, i) => {
      const g = this.grip[i]; g.rest = Math.max(0, (g.rest || 0) - dt);
      const held = this.actors.find(a => a.state === 'held' && a.hand === i), bolt = this.stepBolt(h, g, i, dt, held); if (h) h.ask = h.mode !== 'pinch' ? 0 : h.was !== 'pinch' ? R.grabFor : Math.max(0, h.ask - dt); // a pinch made just before reaching someone still takes them
      const busy = bolt || this.stepCatch(h, g, i, dt, held);
      if (!h) { g.off = (g.off || 0) + dt; if (held && g.off > R.lostHand) this.release(held, i, 'lost-tracking'); return; }
      if (h.prev) { const k = 1 - Math.exp(-dt * 25);
        h.vy += ((h.y - h.prev.y) / dt - h.vy) * k; h.speed += (Math.hypot(h.x - h.prev.x, h.z - h.prev.z) / dt - h.speed) * k; }
      this.sweep(h); h.prev = { x: h.x, y: h.y, z: h.z }; h.slapRest = Math.max(0, h.slapRest - dt);
      h.fast = h.vy < -R.slapSpeed ? 0.12 : Math.max(0, h.fast - dt); // remember a fast downswing until it lands
      if (!busy && h.mode !== 'pinch' && h.mode !== 'cup' && h.fast > 0 && this.gap(h) < R.low && !h.slapRest) {
        h.slapRest = R.slapRest; h.fast = 0; const hit = this.actors.filter(a => a.state === 'shadow' && dist(a, h) < R.slapR);
        for (const a of hit) this.daze(a, R.stun);
        this.emit('slap', { hand: i, hits: hit.length, x: h.x, z: h.z });
      }
      if (!busy && h.mode !== 'pinch') for (const a of this.actors) if (a.hop > 0 && a.state === 'run' && this.touches(h, a)) { a.hop = 0; a.zoom = R.zoom; this.emit('five', { id: a.id, hand: i }); }
      if (h.ask > 0 && !busy && !held && !g.rest && this.gap(h) < R.grabUp) {
        const c = this.actors.filter(a => (a.state === 'run' || a.state === 'down') && dist(a, h) < R.grabR).sort((a, b) => (b.state === 'down') - (a.state === 'down') || dist(a, h) - dist(b, h))[0], F = this.fake;
        if (F && dist(F, h) < R.grabR && !(c && c.state === 'down' && dist(c, h) < dist(F, h))) { this.fake = null; h.ask = 0; this.tire(g, R.tricked, true); this.emit('tricked', { hand: i, by: F.by, x: +F.x.toFixed(2), z: +F.z.toFixed(2) }); }
        else if (c) {
          const L = this.lend; if (L && L.on && L.i === i) L[c.state === 'down' ? 'saved' : 'lifts']++;
          if (c.state === 'down') { c.saved++; const k = this.calls.find(q => q.id === c.id && !q.end); if (k) { k.end = 'saved'; k.after = +(this.time - k.t).toFixed(2); this.emit('saved', { id: c.id, cause: k.cause, after: k.after, others: k.others }); } }
          else this.emit('lift', { id: c.id });
          const cr = Math.hypot(c.x, c.z); g.near = cr < SACRED_R ? Math.max(cr, 0.5) : 0; // picked up beside the temple: may be carried out, never further in
          c.state = 'held'; c.hand = i; c.down = 0; h.ask = 0; g.time = g.max = this.power().grip; g.off = 0;
        }
      }
      h.was = h.mode;
      const now = this.actors.find(a => a.state === 'held' && a.hand === i);
      if (now) {
        g.off = h.mode === 'pinch' ? 0 : g.off + dt; g.time -= dt; // a short flicker in tracking does not drop anyone
        const hr = Math.hypot(h.x, h.z); if (g.near && hr >= SACRED_R) g.near = 0;
        if (h.mode === 'pinch') { const k = g.near && hr < g.near ? g.near / (hr || 1) : 1; now.x = h.x * k; now.z = h.z * k; now.y = Math.max(h.y - 0.5, this.surface(h.x, h.z)); }
        const why = g.off > R.letGo ? 'released' : g.time <= 0 ? 'grip' : h.speed > R.slipSpeed ? 'slip' : hr < SACRED_R && !g.near ? 'sacred' : null;
        if (why) this.release(now, i, why);
      }
    });
  }
  release(a, i, why) { // the god may not carry anyone into the temple grounds
    a.state = 'run'; a.hand = -1; a.immune = R.immune; a.breath = R.breath; this.tire(this.grip[i], this.grip[i].max - this.grip[i].time < R.fumble ? R.slipRest : R.gripRest); // a fumble can be retried at once, a real carry tires the hand
    const L = this.lend; if (L && L.on && L.i === i) a.putDown = { by: L, at: this.time }; else a.putDown = null;
    const r = Math.hypot(a.x, a.z); if (r > RADIUS) { a.x *= RADIUS / r; a.z *= RADIUS / r; } this.emit('release', { id: a.id, why });
  }
  fall(a, cause) {
    if (a.putDown && this.time - a.putDown.at < R.harmFor) a.putDown.by.harm++; a.putDown = null; // whoever put them there has some explaining to do
    if (a.flame) this.emit('flame-out', { id: a.id });
    a.flame = false; a.hop = a.zoom = 0; a.state = 'down'; a.down = R.downTime; const others = this.actors.filter(b => b !== a && b.state === 'down').length;
    this.calls.push({ id: a.id, cause, t: this.time, others }); this.emit('down', { id: a.id, cause, others });
  }
  stepActor(a, dt) {
    for (const k of ['fakeRest', 'hideRest', 'hop', 'hopRest', 'zoom']) a[k] = Math.max(0, a[k] - dt); if (a.hide > 0 && (a.hide -= dt) <= 0) { a.hide = 0.001; this.unmask(a, 'over'); }
    a.dashRest = Math.max(0, a.dashRest - dt); a.dash = Math.max(0, a.dash - dt); a.rest = Math.max(0, a.rest - dt); a.immune = Math.max(0, a.immune - dt); a.shout = Math.max(0, a.shout - dt); a.shoutRest = Math.max(0, a.shoutRest - dt); a.mark = Math.max(0, a.mark - dt); a.pointRest = Math.max(0, a.pointRest - dt);
    if (a.stun > 0) { a.stun -= dt; a.act = false; return; }
    if (a.state === 'held') { a.act = false; return; }
    if (a.state === 'down') { a.act = false; a.down -= dt; a.y = this.surface(a.x, a.z) - 0.25;
      if (a.down <= 0) { a.state = 'shadow'; a.shout = 0; a.left++; a.rest = 3; const k = this.calls.find(q => q.id === a.id && !q.end); if (k) { k.end = 'left'; this.emit('left', { id: a.id, cause: k.cause, others: k.others }); } } return; }
    const shade = a.state === 'shadow';
    if (a.act && !a.dashRest) { this.unmask(a, 'lunge'); a.dash = R.dashTime; a.dashRest = shade ? R.shadowDash : R.villagerDash; } a.act = false;
    const d = this.depth(a.x, a.z);
    let v = shade ? (a.origin === 'shadow' ? R.shadow : R.turned) : a.flame === 2 && !this.helped(a) ? R.crawl : a.flame ? R.carry : R.walk;
    if (!shade && d > 0.15) v *= R.wade; if (a.dash > 0) v *= R.dashMul; if (a.zoom > 0) v *= R.zoomMul;
    a.x += a.mx * v * dt; a.z += a.mz * v * dt; if (a.mx || a.mz) a.face = Math.atan2(a.mz, a.mx);
    const r = Math.hypot(a.x, a.z); if (r > RADIUS) { a.x *= RADIUS / r; a.z *= RADIUS / r; }
    const sr = R.shieldR * this.power().shield; if (shade) for (const h of this.shields()) { const q = dist(a, h); if (q < sr) { const k = sr / (q || 1); a.x = h.x + (a.x - h.x) * k; a.z = h.z + (a.z - h.z) * k; } }
    a.y = this.bridged(a.x, a.z) ? this.surface(a.x, a.z) + 0.35 : shade ? this.surface(a.x, a.z) : Math.max(height(a.x, a.z), this.sea - 0.55);
    if (!this.playing()) { if (!shade && !a.bot && this.gated) this.tryFlame(a, r); return; }
    if (shade) {
      if (a.rest > 0) return;
      const c = this.actors.find(b => b.state === 'run' && !b.immune && dist(a, b) < R.catchR && !this.shielded(b));
      if (c) { this.unmask(a, 'catch'); a.rest = this.lv.catchRest || R.catchRest; this.fall(c, 'shadow'); } return;
    }
    if (d > R.deep) { a.breath -= dt * (this.lv.current || 1); if (a.breath <= 0) return this.fall(a, 'sea'); } else a.breath = Math.min(R.breath, a.breath + dt * 2);
    if (!a.flame) { const k = this.flames.find(k => dist(a, KNOLLS[k]) < 1); if (k !== undefined) { this.flames = this.flames.filter(q => q !== k); const big = this.big.includes(k); this.big = this.big.filter(q => q !== k); a.flame = big ? 2 : 1; this.emit('take', { id: a.id, big }); } }
    else if (r < TEMPLE_R) { a.flame = false; a.delivered++; this.lit = Math.min(this.need, this.lit + 1); this.emit('lit', { id: a.id, lit: this.lit }); if (this.lit === OFFER.length && this.lv.bolts && this.boltCap < 2) { this.boltCap = 2; this.bolts++; } if (this.lit < this.need && OFFER[this.lit - 1]) this.emit('offering', { n: this.lit }); }
  }
  tryFlame(a, r) { // practice: take and place a flame as in the round, without lighting one of the round's flames
    if (!a.flame && this.flames.some(k => dist(a, KNOLLS[k]) < 1)) { a.flame = 1; this.emit('take', { id: a.id }); }
    else if (a.flame && r < TEMPLE_R) { a.flame = false; this.emit('placed', { id: a.id }); }
  }
  stepJudge(dt) {
    this.godRest = Math.max(0, this.godRest - dt); for (const a of this.actors) { a.pullRest = Math.max(0, a.pullRest - dt); a.heave = Math.max(0, a.heave - dt); }
    if (this.left <= R.judge) { const n = Math.floor((R.judge - this.left) / R.beat); if (n > this.beatN) { this.beatN = n; this.emit('beat', { n }); } }
    this.tug = Math.max(-1, Math.min(1, this.tug)); if (Math.abs(this.tug) >= 1) this.left = 0;
  }
  finish() {
    const top = [...this.actors].filter(a => a.delivered).sort((a, b) => b.delivered - a.delivered)[0];
    this.outcome = { dawn: this.lit >= this.need && !this.lost, god: this.tug > 0, lit: this.lit, need: this.need, top: top ? top.id : null,
      saved: this.calls.filter(c => c.end === 'saved').length, left: this.calls.filter(c => c.end === 'left').length };
    if (this.lend) { const v = this.votes(), L = this.lend; this.outcome.hand = { id: L.id, god: this.godGuess === L.id, right: v.right, of: v.of, secret: v.right * 2 < v.of || !v.of, saved: L.saved, lifts: L.lifts, storms: L.storms, harm: L.harm, past: this.past.filter(id => id !== L.id) }; }
    this.emit('outcome', { ...this.outcome, tug: +this.tug.toFixed(2), people: this.actors.map(a => ({ id: a.id, bot: a.bot, origin: a.origin, end: a.state, delivered: a.delivered, saved: a.saved, left: a.left, taps: a.taps })) });
    this.go('result');
  }
  // viewer: 'god' never receives a hidden Shadow, so the headset cannot leak it.
  snapshot(viewer) {
    const f = v => +v.toFixed(2), G = this.phase === 'guess', L = this.lend, hide = viewer === 'god' && !G && this.phase !== 'judge' && this.phase !== 'result';
    const F = this.fake, faker = F && { i: F.id, p: F.person, b: 0, o: 0, s: 'down', x: f(F.x), y: f(F.y), z: f(F.z), r: f(F.face), f: 0, hp: 0, mk: 0, pr: 0, dn: f(F.left), st: 0, dr: 0, br: 2, sh: f(Math.max(0, F.left - R.downTime + R.shout)), sr: 0, rd: 0, sv: 0, lf: 0, dl: 0, hv: 0, sd: 0, hop: 0, hr: 0, zm: 0 }; if (faker && viewer !== 'god') faker.fk = 1; // only the god is fooled
    return { lv: this.level, fg: this.fog && this.fog.map(k => Math.round(k * 9)).join(''), rk: this.rocks.map(b => [f(b.x), f(b.z), f(b.t)]), ph: this.phase, left: f(this.left), sea: f(this.sea), need: this.need, lit: this.lit, vg: this.phase === 'flood' && this.lit >= this.need ? f(this.vigil) : null, fl: this.flames, fb: this.big, st: this.storm && { t: f(this.storm.left) }, br: f(this.brace / R.stormPush), bo: this.bolts, bt: this.lv.bolts && this.bolts < this.boltCap && !this.grip.some(g => g.bolt) ? f(this.boltT) : 0, hr: this.grip.map(g => [f(g.rest || 0), g.full || 1, g.numb ? 1 : 0, this.actors.some(a => a.state === 'held' && this.grip[a.hand] === g) ? f(g.time) : 0]), w: this.wave && { d: f(this.wave.dir), t: f(this.wave.left) }, ak: this.ask === null ? null : [f(this.ask), f(Math.max(...this.offer) / R.lendHold)], ln: L && L.on ? { i: L.i, c: L.by !== null ? 1 : 0, tk: f(L.take / R.takeHold), left: R.takes - this.past.length, n: this.past.length, hm: L.harm, sv: L.saved, li: L.lifts, st: L.storms } : null, gs: G ? { n: this.guessed(), god: viewer === 'god' ? this.godGuess : null, who: this.shown ? L.id : null, past: this.shown ? this.past.filter(id => id !== L.id) : null, ok: this.shown && this.godGuess === L.id ? 1 : 0, v: this.shown ? this.actors.map(a => a.guess || null) : null } : null, tug: +this.tug.toFixed(3), out: this.outcome, rdy: this.gated && this.phase === 'learn' ? [...this.readiness(), this.godReady ? 1 : 0] : null,
      a: [...this.actors.filter(a => !(hide && ((a.state === 'shadow' && a.stun <= 0 && a.mark <= 0) || this.hidden(a)))).map(a => ({ i: a.id, p: a.person, b: a.bot ? 1 : 0, o: a.origin === 'shadow' && !(G && viewer === 'god') ? 1 : 0, s: G ? 'run' : a.state, x: f(a.x), y: f(a.y), z: f(a.z), r: f(a.face), f: a.flame ? +a.flame : 0, hp: a.flame === 2 && this.helped(a) ? 1 : 0, mk: f(a.mark), pr: f(a.pointRest),
        dn: f(a.down), st: f(a.stun), dr: f(a.dashRest), br: f(a.breath), sh: f(a.shout), sr: f(a.shoutRest), rd: a.ready ? 1 : 0, sv: a.saved, lf: a.left, dl: a.delivered, hv: f(a.heave || 0), sd: a.side, hop: f(a.hop), hr: f(a.hopRest), zm: f(a.zoom), ...(viewer !== 'god' && !G && a.state === 'shadow' ? { dg: a.hide > 0 ? a.like : -1, hd: f(a.hide), dgr: f(a.hideRest), fr: f(a.fakeRest) } : {}) })), ...(faker ? [faker] : [])],
      h: this.hands.map((h, i) => h && !(G && i !== L.i) && { j: h.joints, m: h.mode, x: f(h.x), y: f(h.y), z: f(h.z), d: f(h.dir), lo: this.gap(h) < R.low ? 1 : 0, g: this.actors.some(a => a.hand === i) ? f(this.grip[i].time / this.grip[i].max) : 0, b: this.grip[i].bolt ? 1 : 0, gr: this.grip[i].rest > 0 ? 1 : 0 }) };
  }
}
