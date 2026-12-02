/*
 * The ride. Scrolling moves a single number, `ride.target` (0 → 1). It is smoothed once, turned
 * into a distance along the road, and everything (bike, camera, light, content) is placed from
 * that one distance in the same frame. That single chain is what keeps the motion smooth.
 */
import * as THREE from 'three';
import { GUILDHALL, PIER, ROUND_TOWER, ROUTE_CORNERS, ROUTE_RADIUS, SPINNAKER, VICTORY, WARRIOR } from '../world/layout';

/* ---------- the road: straight runs joined by circular arcs, then a smooth curve ---------- */
function filletPath(corners: [number, number][], R: number) {
  const P = corners.map(([x, z]) => new THREE.Vector2(x, z));
  const out: THREE.Vector2[] = [P[0].clone()];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], c = P[i], b = P[i + 1];
    const d1 = c.clone().sub(a).normalize(), d2 = b.clone().sub(c).normalize();
    const turn = Math.acos(THREE.MathUtils.clamp(d1.dot(d2), -1, 1));        // angle between the runs
    const cut = R * Math.tan(turn / 2);                                      // how far back from the corner the arc starts
    const p1 = c.clone().addScaledVector(d1, -cut), p2 = c.clone().addScaledVector(d2, cut);
    const side = Math.sign(d1.x * d2.y - d1.y * d2.x);
    const n1 = new THREE.Vector2(-d1.y, d1.x).multiplyScalar(side);         // towards the arc's centre
    const centre = p1.clone().addScaledVector(n1, R);
    const a0 = Math.atan2(p1.y - centre.y, p1.x - centre.x), a1 = Math.atan2(p2.y - centre.y, p2.x - centre.x);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    out.push(p1);
    const steps = Math.ceil(Math.abs(da) * R / 2);
    for (let k = 1; k < steps; k++) { const t = a0 + da * k / steps; out.push(new THREE.Vector2(centre.x + Math.cos(t) * R, centre.y + Math.sin(t) * R)); }
    out.push(p2);
  }
  out.push(P[P.length - 1].clone());
  // resample evenly every 2 units so the curve below has no uneven stretches
  const even: THREE.Vector2[] = [];
  for (let i = 0; i < out.length - 1; i++) {
    const n = Math.max(1, Math.round(out[i].distanceTo(out[i + 1]) / 2));
    for (let k = 0; k < n; k++) even.push(out[i].clone().lerp(out[i + 1], k / n));
  }
  even.push(out[out.length - 1]);
  return even;
}
const road2d = filletPath(ROUTE_CORNERS, ROUTE_RADIUS);
export const curve = new THREE.CatmullRomCurve3(road2d.map(v => new THREE.Vector3(v.x, 0, v.y)), false, 'centripetal', .5);
curve.arcLengthDivisions = 6000;
export const LENGTH = curve.getLength();

/* distance along the road nearest to a point (used to place each stop by its landmark) */
const SAMPLES = Array.from({ length: 3001 }, (_, i) => curve.getPointAt(i / 3000));
function distanceNear(x: number, z: number) {
  let best = 0, bd = Infinity;
  SAMPLES.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < bd) { bd = q; best = i; } });
  return best / 3000 * LENGTH;
}
/* where each stop is along the road: the point of the road closest to its landmark */
export const AT = {
  pier: distanceNear(PIER.x, PIER.z),
  roundtower: distanceNear(ROUND_TOWER.x, ROUND_TOWER.z),
  gunwharf: distanceNear(SPINNAKER.x, SPINNAKER.z + 18),
  warrior: distanceNear(WARRIOR.x, WARRIOR.z),
  victory: distanceNear(VICTORY.x, VICTORY.z),
  thinking: distanceNear(100, -150),
  guildhall: distanceNear(GUILDHALL.x, GUILDHALL.z),
};

const _t = new THREE.Vector3();
export function pointAt(d: number, out = new THREE.Vector3()) {
  return curve.getPointAt(THREE.MathUtils.clamp(d / LENGTH, 0, 1), out);
}
export function tangentAt(d: number, out = new THREE.Vector3()) {
  return curve.getTangentAt(THREE.MathUtils.clamp(d / LENGTH, 0, 1), out);
}
/* a spot beside the road: side > 0 is to the rider's right */
export function besideRoad(d: number, side: number, up = 0): [number, number, number] {
  const p = pointAt(d), t = tangentAt(d, _t);
  return [p.x - t.z * side, up, p.z + t.x * side];
}
/* rotation (y) that makes a flat panel beside the road face the oncoming bike, turned by `turn` */
export function faceRoad(d: number, turn = 0) {
  const t = tangentAt(d);
  return Math.atan2(-t.x, -t.z) + turn;
}

/*
 * Beats: the places along the road where something is said.
 *  - `hold`: scroll spent standing still (only the brush reveal and the Thinking crane shot)
 *  - `slow`: how strongly the bike eases off while passing (it never fully stops, like the reference)
 */
export interface Beat { id: string; d: number; hold: number; slow: number; label: string; hour: number }
export const BEATS: Beat[] = [
  { id: 'start', d: 0, hold: 1.2, slow: 6, label: 'Southsea', hour: 17.45 },
  { id: 'hello', d: AT.pier - 6, hold: 0, slow: 1.5, label: 'Hello', hour: 17.5 },
  { id: 'about', d: AT.roundtower, hold: 0, slow: 2.5, label: 'About', hour: 17.6 },
  { id: 'work', d: AT.gunwharf, hold: 0, slow: 1, label: 'Work', hour: 17.68 },
  { id: 'nepty', d: AT.warrior, hold: 0, slow: 2.5, label: 'Nepty', hour: 17.8 },
  { id: 'eivaa', d: AT.victory, hold: 0, slow: 2.5, label: 'Eivaa Homess', hour: 17.92 },
  { id: 'thinking', d: AT.thinking, hold: 2.4, slow: 6, label: 'Thinking', hour: 18.15 },
  { id: 'enterprise', d: AT.guildhall, hold: 0, slow: 1.5, label: 'Enterprise', hour: 18.3 },
  { id: 'contact', d: LENGTH - 12, hold: 0, slow: 3, label: 'Contact', hour: 19.3 },
];
const ROAD_PER_UNIT = 60;     // road units travelled per scroll unit at cruising pace
const SLOW_WIDTH = 13;        // how far before and after a stop the bike eases off
const RES = .5;

/* Scroll → road distance. Each road unit "costs" scroll: 1 when cruising, more in a slow zone. */
const cost = (dd: number) => 1 + BEATS.reduce((a, b) => a + b.slow * Math.exp(-(((dd - b.d) / SLOW_WIDTH) ** 2)), 0);
const N = Math.ceil(LENGTH / RES);
const S = new Float32Array(N + 1);
for (let i = 1; i <= N; i++) S[i] = S[i - 1] + cost((i - .5) * RES) * RES / ROAD_PER_UNIT;
const HOLDS = BEATS.filter(b => b.hold > 0);
const holdBefore = (dd: number) => HOLDS.reduce((a, b) => a + (b.d < dd ? b.hold : 0), 0);
const travelAt = (dd: number) => { const f = THREE.MathUtils.clamp(dd / RES, 0, N), i = Math.floor(f); return S[i] + (S[Math.min(i + 1, N)] - S[i]) * (f - i); };
const scrollAt = (dd: number) => travelAt(dd) + holdBefore(dd);
export const TOTAL = S[N] + HOLDS.reduce((a, b) => a + b.hold, 0);

/* scroll progress (0–1) → road distance, and which hold (if any) is in progress */
export function sample(p: number) {
  let x = THREE.MathUtils.clamp(p, 0, 1) * TOTAL;
  for (const h of HOLDS) {
    const s0 = scrollAt(h.d);
    if (x >= s0 && x <= s0 + h.hold) return { d: h.d, hold: h as Beat | null, k: (x - s0) / h.hold };
  }
  x -= HOLDS.reduce((a, h) => a + (x > scrollAt(h.d) + h.hold ? h.hold : 0), 0);
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= x) lo = m; else hi = m; }
  const f = THREE.MathUtils.clamp((x - S[lo]) / Math.max(1e-9, S[hi] - S[lo]), 0, 1);
  return { d: Math.min(LENGTH, (lo + f) * RES), hold: null as Beat | null, k: 0 };
}

export function pAtBeat(id: string, at = .5) {
  const b = BEATS.find(x => x.id === id)!;
  return (scrollAt(b.d) + b.hold * at) / TOTAL;
}

export function hourAt(dd: number) {
  for (let i = 0; i < BEATS.length - 1; i++) {
    const a = BEATS[i], b = BEATS[i + 1];
    if (dd <= b.d) return a.hour + (b.hour - a.hour) * THREE.MathUtils.clamp((dd - a.d) / Math.max(1, b.d - a.d), 0, 1);
  }
  return BEATS[BEATS.length - 1].hour;
}

const smooth = (a: number, b: number, x: number) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* Mutable ride state, read every frame (kept out of React on purpose). */
export const ride = {
  target: 0,   // scroll progress the reader asked for (0–1)
  p: 0,        // smoothed progress
  d: 0,        // where the bike is along the road
  v: 0,        // its speed (road units per second), for wheels and lean
  reveal: 0,   // brush reveal (0–1)
  crane: 0,    // 0 = chase camera, 1 = high above the harbour (Thinking)
  px: 0, py: 0,
  beat: '' as string,
  k: 0,        // how far through that beat (0–1; 0.5 = right at it)
  snap: false,
};

/*
 * Advance the ride by one frame. Like the reference, the scroll is a heavy flywheel: each frame the
 * bike closes only a small part of the gap to where you scrolled, so it builds up speed gently and
 * glides to a stop over a second or two. Two stages in a row (a quick one, then the slow glide)
 * mean even a single mouse-wheel notch starts the bike off smoothly instead of with a jolt.
 */
const QUICK = 7;     // first stage, per second: softens each wheel notch
const GLIDE = 1.15;  // second stage, per second: the long glide (reference ≈ 0.72)
let mid = 0;         // output of the first stage
const LEAD = 30;     // road units (at cruising pace) the scroll may run ahead of the bike
export function stepRide(dt: number) {
  const before = ride.d;
  // a hard flick can't send the bike rocketing: the scroll may run at most LEAD road units ahead
  const lead = LEAD / ROAD_PER_UNIT / TOTAL;
  if (!ride.snap) ride.target = THREE.MathUtils.clamp(ride.target, ride.p - lead, ride.p + lead);
  if (ride.snap) { mid = ride.p = ride.target; }
  else {
    mid += (ride.target - mid) * (1 - Math.exp(-dt * QUICK));
    ride.p += (mid - ride.p) * (1 - Math.exp(-dt * GLIDE));
    if (Math.abs(ride.target - ride.p) < 1e-7) ride.p = ride.target;
  }
  const s = sample(ride.p);
  ride.d = s.d;
  ride.v = dt > 0 && !ride.snap ? (ride.d - before) / dt : 0;
  if (s.hold) { ride.beat = s.hold.id; ride.k = s.k; }
  else {
    const b = BEATS.find(x => x.hold === 0 && Math.abs(ride.d - x.d) < SLOW_WIDTH * 1.3);
    ride.beat = b?.id ?? ''; ride.k = b ? .5 + (ride.d - b.d) / (SLOW_WIDTH * 2.6) : 0;
  }
  ride.reveal = ride.beat === 'start' ? smooth(.05, .7, ride.k) : ride.d < .5 && ride.p < .02 ? 0 : 1;
  ride.crane = ride.beat === 'thinking' ? smooth(0, .22, ride.k) * (1 - smooth(.82, 1, ride.k)) : 0;
}
