// Runs one game: who is connected, who plays what, and what each of them is told. No network and no page here,
// so the laptop server (server.mjs), a browser (worker.js) and the video recorder all use the same code.
// A connection is any object with send(message) and close(), and optionally local: true for the machine in charge.
import { Sim, R, heard, PEOPLE, MAX_PHONES as MAX, modeFor, LEVELS, starsFor } from './sim.js'; import { drive, driveHand, makeAutoGod } from './bots.js'; import { poseHand } from './hands.js';
const num = v => Number.isFinite(v) ? Math.max(-60, Math.min(60, v)) : 0;
export class Host {
  constructor({ told = true, info = {}, onEvents = null, boot = Date.now() } = {}) {
    Object.assign(this, { told, info, onEvents, boot }); this.sim = new Sim({ gated: true, lending: true }); this.people = new Map(); // token -> { id, person, c }
    this.conns = new Set(); this.god = null; this.bots = true; this.serial = 0; this.level = 0; this.stars = LEVELS.map(() => 0); this.auto = makeAutoGod({ skill: 8, react: 0.9 }); this.n = 0;
  }
  live() { return [...this.people.values()].filter(p => p.c); }
  start() {
    const { sim, people, bots } = this; if (sim.phase !== 'lobby' && sim.phase !== 'result') return; for (const [k, p] of people) if (!p.c) people.delete(k);
    const cast = this.live().sort(() => Math.random() - 0.5), mode = modeFor(cast.length, bots), humans = cast.map((p, i) => ({ id: p.id, person: p.person, role: i < mode.shadows ? 'shadow' : 'villager' }));
    const free = PEOPLE.map((_, i) => i).filter(i => !humans.some(h => h.person === i));
    for (let i = 0; i < mode.botShadows; i++) humans.push({ id: 'bot' + ++this.serial, person: free.pop(), bot: true, role: 'shadow' });
    for (let i = 0; i < mode.botVillagers; i++) humans.push({ id: 'bot' + ++this.serial, person: free.shift(), bot: true, role: 'villager' });
    sim.setLevel(this.level); sim.start(humans); sim.emit('setup', { people: humans.length, bots: humans.filter(h => h.bot).length, told: this.told, god: !!this.god, level: this.level });
  }
  open(c) { this.conns.add(c); }
  hear(c, m) {
    const { sim, people, told, boot } = this; if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !c.role) {
      const token = String(m.token || '').slice(0, 40); let p = people.get(token);
      if (!p) { const used = [...people.values()].map(x => x.person), person = PEOPLE.findIndex((_, i) => !used.includes(i) && !sim.actors.some(a => a.person === i)); if (person < 0 || people.size >= MAX) return c.send({ t: 'full' });
        people.set(token, p = { id: 'p' + ++this.serial, person }); }
      if (p.c && p.c !== c) p.c.close(); p.c = c; c.role = 'player'; c.p = p; const a = sim.actor(p.id); if (a) a.bot = false; c.send({ t: 'you', host: !!c.local, id: p.id, person: p.person, told, v: boot });
    } else if (m.t === 'god' && !c.role) { if (!c.local) return c.send({ t: 'refused' }); if (this.god && this.god !== c) { this.god.send({ t: 'replaced' }); this.god.close(); } this.god = c; c.role = 'god'; c.send({ t: 'you', host: !!c.local, id: 'god', told, v: boot, ...this.info }); }
    else if (m.t === 'screen' && !c.role) { c.role = 'screen'; c.send({ t: 'you', host: !!c.local, told, v: boot, ...this.info }); }
    else if (m.t === 'start' && c.local) this.start();
    else if (m.t === 'level' && c.local) { if (LEVELS[m.n]) this.level = +m.n; }
    else if (m.t === 'bots' && c.local) this.bots = !!m.on; else if (m.t === 'lending' && c.local) { if (sim.phase === 'lobby') sim.lending = !!m.on; }
    else if (m.t === 'skip' && c.local && sim.phase !== 'lobby') sim.left = sim.phase === 'guess' && !sim.shown ? Math.min(sim.left, R.reveal) : 0;
    else if (c.role === 'player') { const id = c.p.id; if (m.t === 'guess') sim.guess(id, typeof m.who === 'string' ? m.who.slice(0, 40) : null); else if (sim.holds(id) && !['ready', 'pull'].includes(m.t)) { if (m.t === 'hand') sim.steer(id, { mx: num(m.x), mz: num(m.z), mode: ['pinch', 'cup', 'flat', 'up', 'slap'].includes(m.m) ? m.m : 'open' }); } else if (m.t === 'in') sim.input(id, { mx: num(m.x), mz: num(m.z), act: !!m.a }); else if (m.t === 'pull') sim.pull(id, m.s); else if (m.t === 'shout') sim.shout(id); else if (m.t === 'point') sim.point(id, typeof m.at === 'string' ? m.at.slice(0, 40) : undefined); else if (m.t === 'trick') sim.trick(id); else if (m.t === 'disguise') sim.disguise(id); else if (m.t === 'hop') sim.hop(id); else if (m.t === 'ready') sim.ready(id, m.on !== false); }
    else if (c.role === 'god' && this.god === c) {
      if (m.t === 'hands' && Array.isArray(m.h)) for (const i of [0, 1]) { const h = m.h[i]; sim.setHand(i, h && typeof h === 'object' ? { x: num(h.x), y: num(h.y), z: num(h.z), dir: num(h.dir), mode: ['pinch', 'cup', 'flat'].includes(h.mode) ? h.mode : 'open', joints: Array.isArray(h.j) && h.j.length === 75 ? h.j.map(num) : null } : null); }
      else if (m.t === 'tug') sim.godPull(); else if (m.t === 'guess') sim.guess('god', typeof m.who === 'string' ? m.who.slice(0, 40) : null); else if (m.t === 'ready') sim.ready('god', m.on !== false); else if (m.t === 'drill') sim.drill(m.k);
    }
  }
  gone(c) {
    if (!this.conns.delete(c)) return; const { sim, people } = this; if (c === this.god) { this.god = null; sim.setHand(0, null); sim.setHand(1, null); }
    if (c.p && c.p.c === c) { c.p.c = null; const a = sim.actor(c.p.id); if (a) a.bot = true; else if (sim.phase === 'lobby') for (const [k, v] of people) if (v === c.p) people.delete(k); }
  }
  // Call about 40 times a second. Every second call sends the state to everyone.
  tick(dt) {
    const { sim } = this; for (const a of sim.actors) { if (a.bot || sim.holds(a.id)) drive(sim, a, dt); if (a.bot && sim.holds(a.id)) driveHand(sim, a, dt); } // the computer walks the holder's body
    if (!this.god && ['learn', 'run', 'flood'].includes(sim.phase)) this.auto(sim, dt, (h, i) => poseHand(i, h, -h.dir - Math.PI / 2, h.mode));
    sim.godHere = !!this.god; sim.step(dt); for (const p of this.live()) { const on = sim.holds(p.id); if (p.c.hold !== on) { p.c.hold = on; p.c.send({ t: 'hold', on }); } } // only the holder is told
    if (++this.n % 2) return;
    const ev = sim.drain(); this.onEvents?.(ev);
    if (ev.some(e => e.type === 'outcome')) { const n = sim.level; this.stars[n] = Math.max(this.stars[n], starsFor(sim.outcome).filter(Boolean).length); if (sim.outcome.dawn) this.level = Math.min(n + 1, LEVELS.length - 1); } // dawn leads on to the next night
    if (sim.phase === 'lobby' && sim.level !== this.level) sim.setLevel(this.level);
    const lobby = { lv: this.level, st: this.stars, n: this.live().map(p => p.person), god: !!this.god, bots: this.bots, lend: sim.lending }, made = {};
    this.send(v => made[v] ||= { t: 's', ...sim.snapshot(v), ev: heard(ev, v), lobby });
  }
  send(view) { const text = {}; for (const c of this.conns) if (c.role) { const v = c.role === 'god' ? 'god' : 'all', m = view(v); if (c.raw) c.raw(text[v] ||= JSON.stringify(m), v); else c.send(m); } }
}
