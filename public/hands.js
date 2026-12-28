// Hand shapes. poseHand builds 25 joints in WebXR order for the mouse and the autopilot; readHand reads a tracked hand.
const OFF = [0.7, 0.24, -0.22, -0.64], LEN = [[1.35, 0.9, 0.55, 0.45], [1.4, 1, 0.62, 0.48], [1.35, 0.92, 0.6, 0.46], [1.25, 0.7, 0.45, 0.42]];
// Hand 0 is the left, 1 the right. Palms face down, so thumbs point inwards.
// at: {x,y,z} is the pinch point when pinching, the palm otherwise. yaw turns the fingers, 0 = towards -z.
export function poseHand(i, at, yaw, mode) {
  const m = i ? 1 : -1, L = [], pinch = mode === 'pinch', curl = pinch ? 0.55 : mode === 'cup' ? 0.42 : mode === 'flat' ? 0.02 : 0.2;
  L.push([0, 0, 0]); L.push([0.75, -0.1, 0.45], [1.25, -0.25, 1.1], [1.6, -0.4, 1.7], [1.75, -0.6, 2.2]);
  for (let f = 0; f < 4; f++) { let a = 0, s = OFF[f], u = 0, z = 0.5; L.push([s * 0.8, 0, z]); LEN[f].forEach((l, k) => { a += (k ? curl : curl * 0.4) * (pinch && f ? 0.55 : 1) * 1.15; z += Math.cos(a) * l; u -= Math.sin(a) * l; L.push([s, u, z]); }); }
  if (pinch) { const t = L[9]; L[4] = [t[0] + 0.12, t[1] - 0.12, t[2] - 0.1]; L[3] = [(L[2][0] + t[0]) / 2 + 0.25, (L[2][1] + t[1]) / 2 - 0.1, (L[2][2] + t[2]) / 2]; }
  const o = pinch ? L[9] : [0, 0, 1.4], c = Math.cos(yaw), n = Math.sin(yaw), out = [];
  for (const [s, u, f] of L) { const lx = (s - o[0]) * m * -1, lz = -(f - o[2]); out.push(+(at.x + lx * c + lz * n).toFixed(2), +(at.y + u - o[1]).toFixed(2), +(at.z - lx * n + lz * c).toFixed(2)); }
  return out;
}
// joints: flat array of 25 xyz in island units. Pinch uses two thresholds so it does not flicker.
// unit: how many of these units make one table unit (0.04 m). The island is drawn far larger at Judgment, so distances must be converted.
export function classify(j, was, unit = 1) {
  const p = k => [j[k * 3], j[k * 3 + 1], j[k * 3 + 2]], d = (a, b) => { const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  let s = 0; for (const b of [5, 10, 15, 20]) s += d(b, b + 4) / (d(b, b + 1) + d(b + 1, b + 2) + d(b + 2, b + 3) + d(b + 3, b + 4)); s /= 4; // 1 = straight fingers
  const pinch = d(4, 9) * unit < (was === 'pinch' ? 1.2 : 0.8) || s < (was === 'pinch' ? 0.68 : 0.6); // 3.2 cm to take hold, 4.8 cm to let go; closing the whole hand works too
  const mid = pinch ? [0, 1, 2].map(k => (p(4)[k] + p(9)[k]) / 2) : [0, 1, 2].map(k => (p(0)[k] + p(11)[k]) / 2), w = p(0), f = p(11);
  return { x: mid[0], y: mid[1], z: mid[2], dir: Math.atan2(f[2] - w[2], f[0] - w[0]), mode: pinch ? 'pinch' : s > (was === 'flat' ? 0.93 : 0.955) ? 'flat' : 'cup', straight: s, j };
}
