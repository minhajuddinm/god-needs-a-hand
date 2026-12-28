// The island, shared by the rules and every view. One unit is about 4 cm on the real table.
export const RADIUS = 13.4, TEMPLE_R = 1.7, SACRED_R = 4.2, KNOLL_R = 10.5;
export const KNOLLS = [0, 1, 2, 3, 4].map(k => { const a = k * Math.PI * 2 / 5 + Math.PI / 5; return { x: Math.cos(a) * KNOLL_R, z: Math.sin(a) * KNOLL_R }; });
// 'whole' is one island. 'split' has a deep channel round the temple, with a causeway to two of the five hills.
export const CHANNEL = 6.8, CAUSEWAYS = [0, 3]; let map = 'whole'; export const setMap = m => { map = m || 'whole'; }; export const mapNow = () => map;
const g = (d, w) => Math.exp(-(d / w) * (d / w));
export function height(x, z) {
  const r = Math.hypot(x, z);
  let h = 0.55 - 0.25 * g(r - 6.8, 1.3) + 2.9 * g(r, 4.1);
  for (const k of KNOLLS) h += 2.3 * g(Math.hypot(x - k.x, z - k.z), 2.1);
  if (map === 'split') { let dry = 0; for (const c of CAUSEWAYS) { const k = KNOLLS[c], t = (x * k.x + z * k.z) / KNOLL_R; if (t > 0) dry = Math.max(dry, g(Math.hypot(x - k.x / KNOLL_R * t, z - k.z / KNOLL_R * t), 1.25)); } h -= 1.75 * Math.exp(-(((r - CHANNEL) / 1.75) ** 4)) * (1 - Math.min(1, dry * 1.5)); }
  if (r > 12.4) h -= (r - 12.4) * (r - 12.4) * 0.55;
  return Math.max(-3, h);
}
