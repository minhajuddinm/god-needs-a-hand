// The god's powers and how long each still needs. Drawn once, shown on the laptop page and as a panel in the headset.
const INK = '#0e2a38', SAND = '#f1dfb6', FLAME = '#ffb347', CORAL = '#ff7a5c', SKY = '#bcd4ff', secs = v => String(Math.max(1, Math.ceil(v)));
// [label, word, colour, how full the ring is, seconds to show or null, picture]
function rows(s, bolts) {
  const hand = (i, name) => { const [rest, full, numb, carry] = s.hr[i]; if (s.ln && s.ln.i === i) return [name, s.ln.c ? 'You hold it' : 'Lent out', '#7fe3e0', 1, null, 'hand', i]; return rest > 0.05 ? [name, numb ? 'Numb' : 'Resting', numb ? CORAL : SAND, 1 - rest / full, secs(rest), 'hand', i] : carry > 0 ? [name, 'Carrying', FLAME, s.h[i] ? s.h[i].g : 0, secs(carry), 'hand', i] : [name, 'Ready', FLAME, 1, null, 'hand', i]; };
  const out = [hand(0, 'Left hand'), hand(1, 'Right hand')];
  if (bolts) { const held = s.h.some(h => h && h.b); out.push(['Lightning', held ? 'In your hand' : s.bo ? s.bo > 1 ? 'Ready, twice' : 'Ready' : 'Charging', SKY, held || s.bo ? 1 : 1 - s.bt / BOLT, held || s.bo ? null : secs(s.bt), 'bolt']); }
  return out;
}
import { R } from './sim.js'; const BOLT = R.boltEvery;
function ring(x, cx, cy, r, full, colour, w) { x.lineWidth = w; x.lineCap = 'butt'; x.strokeStyle = '#f1dfb633'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); if (full > 0.01) { x.strokeStyle = colour; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, full) * Math.PI * 2); x.stroke(); } }
function picture(x, kind, cx, cy, left, colour) { x.save(); x.translate(cx, cy); x.fillStyle = x.strokeStyle = colour; x.lineCap = x.lineJoin = 'round';
  if (kind === 'bolt') { x.beginPath(); for (const [a, b] of [[6, -32], [-19, 5], [-3, 5], [-8, 32], [19, -8], [3, -8]]) x.lineTo(a, b); x.fill(); }
  else { if (left) x.scale(-1, 1); x.lineWidth = 9.5; x.beginPath(); for (const [a, b, c, d] of [[-12, 4, -15, -18], [-3, 2, -4, -27], [7, 2, 8, -24], [16, 6, 19, -13], [-14, 16, -26, 2]]) { x.moveTo(a, b); x.lineTo(c, d); } x.stroke(); x.beginPath(); x.roundRect(-18, 0, 38, 30, 13); x.fill(); } x.restore(); }
export function drawPowers(c, s, bolts) { // redraws only when something visible changed; returns whether it did
  const list = rows(s, bolts), key = list.map(q => q[1] + Math.round(q[3] * 40) + q[4]).join(); if (c.key === key) return false; c.key = key;
  const x = c.getContext('2d'), W = c.width, H = c.height, w = 326, x0 = (W - w * list.length) / 2; x.clearRect(0, 0, W, H); x.fillStyle = '#0e2a38e0'; x.beginPath(); x.roundRect(x0, 14, w * list.length, H - 28, 86); x.fill();
  list.forEach(([label, word, colour, full, sec, kind, i], n) => { const cx = x0 + n * w + 88, cy = H / 2; ring(x, cx, cy, 56, full, colour, 12); if (sec) { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '66px Caprasimo'; x.fillText(sec, cx, cy + 3); } else picture(x, kind, cx, cy, i === 0, colour);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = SAND; x.font = '700 34px "Alegreya Sans"'; x.fillText(label, cx + 74, cy - 6, 156); x.fillStyle = sec ? '#fff' : colour; x.font = '34px "Alegreya Sans"'; x.fillText(word, cx + 74, cy + 32, 156); });
  return true; }
// A ring with the seconds left, floating over a hand that is resting.
export class HandClock {
  constructor(T) { this.c = document.createElement('canvas'); this.c.width = this.c.height = 128; this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.mesh = new T.Sprite(new T.SpriteMaterial({ map: this.t, transparent: true, depthTest: false })); this.mesh.scale.setScalar(1.7); this.mesh.renderOrder = 21; this.mesh.visible = false; }
  step(q, h) { const on = !!q && q[0] > 0.05 && q[1] > 1 && !!h && !!h.j; this.mesh.visible = on; if (!on) return; this.mesh.position.set(h.j[0], h.j[1] + 1.5, h.j[2]); const [rest, full, numb] = q, key = secs(rest) + Math.round(rest / full * 24) + numb; if (key === this.key) return; this.key = key;
    const x = this.c.getContext('2d'); x.clearRect(0, 0, 128, 128); x.fillStyle = INK; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); ring(x, 64, 64, 50, 1 - rest / full, numb ? CORAL : FLAME, 11); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '62px Caprasimo'; x.fillText(secs(rest), 64, 67); this.t.needsUpdate = true; }
}
