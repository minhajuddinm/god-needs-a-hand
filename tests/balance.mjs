// Bots only: tunes difficulty, says nothing about people.
import { Sim } from '../public/sim.js'; import { drive, driveHand, makeAutoGod } from '../public/bots.js';
const N = +process.argv[2] || 60, LV = +(process.argv[3] ?? 1), LEND = process.argv[4] !== 'nolend'; // rounds, then level 0 to 4, then nolend to leave the hand out
for (const [name, god] of [['no god', null], ['slow god', { skill: 5, react: 1.5 }], ['average god', { skill: 9, react: 0.8 }], ['quick god', { skill: 13, react: 0.3 }]])
  for (const [v, s] of [[1, 0], [2, 0], [2, 1], [3, 1], [4, 1], [4, 2], [5, 2]]) {
    let dawn = 0, lit = 0, saved = 0, left = 0, surv = 0, time = 0, two = 0; const c = {};
    for (let n = 0; n < N; n++) { const g = new Sim({ level: LV, lending: LEND }), ag = god && makeAutoGod(god); g.start([...Array(v + s)].map((_, i) => ({ id: 'p' + i, person: i, bot: true, role: i < v ? 'villager' : 'shadow' })));
      while (g.phase !== 'result') { for (const a of g.actors) { drive(g, a, 1 / 20); if (g.holds(a.id)) driveHand(g, a, 1 / 20); } if (ag && !['judge', 'guess'].includes(g.phase)) ag(g, 1 / 20); g.step(1 / 20); for (const e of g.drain()) c[e.type] = (c[e.type] || 0) + 1; }
      const o = g.outcome; dawn += o.dawn; surv += o.god; lit += o.lit; saved += o.saved; left += o.left; time += g.time; two += g.calls.filter(c => c.others).length; }
    const p = x => (x / N).toFixed(1); console.log(`${name.padEnd(12)} ${v}v${s}  dawn ${(100 * dawn / N).toFixed(0).padStart(3)}%  flames ${p(lit)}  saved ${p(saved)}  left ${p(left)}  overlapping calls ${p(two)}  god survives ${(100 * surv / N).toFixed(0)}%  ${p(time)} s  storms held ${p(c['storm-held'] || 0)} missed ${p(c.storm || 0)}  points ${p(c.point || 0)}  bolts ${p(c.bolt || 0)}  fakes ${p(c.fake || 0)} fooled ${p(c.tricked || 0)}  fives ${p(c.five || 0)}  rocks hit ${p(c.fire || 0)} stopped ${p(c.blocked || 0)}`);
  }
