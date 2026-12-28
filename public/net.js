import { ONLINE, online } from './room.js';
export function connect(hello, on) {
  if (ONLINE) return online(hello, on);
  let ws, stop = false; const api = { send: m => ws && ws.readyState === 1 && ws.send(JSON.stringify(m)) };
  const open = () => { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`); ws.onopen = () => { api.send(hello); on({ t: 'up' }); };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.v) { if (api.v && api.v !== m.v) return location.reload(); api.v = m.v; } // the server restarted, so this page may be old
      if (m.t === 'full' || m.t === 'refused' || m.t === 'replaced') stop = true; on(m); }; ws.onclose = () => { on({ t: 'down' }); if (!stop) setTimeout(open, 1000); }; };
  open(); return api;
}
let ctx; // sound starts after the first tap, as browsers require
export const pips = (el, lit, need) => { const k = lit + '/' + need; if (el.dataset.k === k) return; el.dataset.k = k; el.innerHTML = need ? `<span class="pips" role="img" aria-label="${lit} of ${need} flames lit">` + '<svg viewBox="0 0 24 32" class="on"><path d="M12 1c2 6 9 10 9 19a9 9 0 0 1-18 0c0-5 3-7 4-11 2 2 3 3 3 5 2-3 3-7 2-13Z"/></svg>'.repeat(lit) + '<svg viewBox="0 0 24 32"><path d="M12 1c2 6 9 10 9 19a9 9 0 0 1-18 0c0-5 3-7 4-11 2 2 3 3 3 5 2-3 3-7 2-13Z"/></svg>'.repeat(Math.max(0, need - lit)) + '</span>' : ''; };
export function wake() { try { ctx ||= new AudioContext(); ctx.resume(); } catch {} }
export function tone(f, len = 0.2, type = 'sine', vol = 0.15, to = f) { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); }
// Only the god's device plays this: in one room, a sound from every phone would say nothing about who needs help.
export function helpSound() { tone(430, 0.16, 'square', 0.13, 640); setTimeout(() => tone(640, 0.4, 'square', 0.16, 470), 150); }
export function hopSound() { tone(660, 0.09, 'triangle', 0.12, 990); }
export function pointSound() { tone(980, 0.1, 'square', 0.12); setTimeout(() => tone(1310, 0.22, 'square', 0.14), 90); }
export function drum(loud) { tone(loud ? 120 : 92, 0.28, 'sine', 0.5, 42); tone(loud ? 240 : 180, 0.07, 'triangle', 0.2, 70); }
// The god's fate first, then a rising tune for dawn or a falling one for the night, in time with ending.js.
function endSound(o) { const play = (at, list, gap, len, type, vol) => list.forEach((f, i) => setTimeout(() => tone(f, len, type, vol), at + i * gap)); if (o.god) play(200, [262, 330, 392, 523], 260, 0.7, 'triangle', 0.18); else { tone(220, 4, 'sine', 0.3, 38); setTimeout(() => tone(110, 3, 'triangle', 0.2, 30), 900); }
  if (o.dawn) { play(6200, [392, 494, 587, 784, 988], 420, 1.3, 'triangle', 0.14); if (o.god) play(11500, [784, 988, 1175, 988, 784, 988, 1175, 1568], 230, 0.35, 'triangle', 0.13); else play(12000, [659, 587, 494, 440, 392], 700, 1.6, 'sine', 0.15); } else { setTimeout(() => tone(150, 5, 'sawtooth', 0.12, 34), 6000); play(10000, [196, 185, 156, 147, 98], 620, 1.6, 'triangle', 0.2); } }
export function sounds(ev) { for (const e of ev) {
  if (e.type === 'outcome') endSound(e); if (e.type === 'blown') { tone(900, 1.1, 'sawtooth', 0.07, 160); setTimeout(() => tone(392, 0.6, 'triangle', 0.18, 196), 350); } if (e.type === 'all-lit') [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.17), i * 120));
  if (e.type === 'five') { tone(880, 0.07, 'square', 0.12); setTimeout(() => tone(1320, 0.2, 'triangle', 0.18), 60); } if (e.type === 'tricked') [500, 420, 300].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'square', 0.11, f * 0.8), i * 130));
  if (e.type === 'fire-warning') tone(1100, 2.2, 'sine', 0.1, 240); if (e.type === 'fire') { tone(130, 0.7, 'sawtooth', 0.24, 32); tone(60, 0.9, 'square', 0.12, 28); } if (e.type === 'blocked') { tone(1240, 0.3, 'triangle', 0.2, 900); tone(820, 0.4, 'triangle', 0.14, 610); } if (e.type === 'swept') tone(300, 0.5, 'sine', 0.12, 900);
  if (e.type === 'down' || e.type === 'fake') /* the laptop must not sound different for a fake: the god can hear it */ tone(700, 0.5, 'triangle', 0.22, 320); if (e.type === 'saved') { tone(520, 0.15); setTimeout(() => tone(780, 0.25), 110); } if (e.type === 'left') tone(180, 0.9, 'sawtooth', 0.1, 60);
  if (e.type === 'lit') [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.35), i * 90)); if (e.type === 'storm-warning') { tone(70, 4, 'sawtooth', 0.2, 150); tone(330, 0.5, 'square', 0.1, 220); setTimeout(() => tone(330, 0.5, 'square', 0.1, 220), 600); } if (e.type === 'storm-held') [392, 523, 698].forEach((f, i) => setTimeout(() => tone(f, 0.4), i * 100)); if (e.type === 'storm') tone(160, 1.6, 'sawtooth', 0.28, 30); if (e.type === 'bolt') { tone(1800, 0.14, 'sawtooth', 0.2, 90); setTimeout(() => tone(75, 1.1, 'sawtooth', 0.26, 32), 70); } if (e.type === 'bolt-taken') tone(600, 0.3, 'sawtooth', 0.07, 1500); if (e.type === 'slap') tone(110, 0.25, 'square', 0.18, 45); if (e.type === 'wave-warning') tone(90, 2.6, 'sawtooth', 0.12, 210); if (e.type === 'wave') tone(200, 0.9, 'sawtooth', 0.2, 40); if (e.type === 'phase') tone(330, 0.5, 'triangle', 0.18, 440); } }
