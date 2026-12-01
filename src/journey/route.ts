/*
 * The ride. Scrolling moves a single number, `ride.target` (0 → 1). It is smoothed once, turned
 * into a distance along the road, and everything (bike, camera, light, content) is placed from
 * that one distance in the same frame. That single chain is what keeps the motion smooth.
 */
import * as THREE from 'three';
import { ROUTE } from '../world/layout';

/* ---------- the road: rounded corners, then a smooth curve ---------- */
// Chaikin corner cutting: replaces every sharp corner with a gentle arc
function roundCorners(pts: THREE.Vector2[], passes: number) {
  let p = pts;
  for (let k = 0; k < passes; k++) {
    const out = [p[0]];
    for (let i = 0; i < p.length - 1; i++) out.push(p[i].clone().lerp(p[i + 1], .25), p[i].clone().lerp(p[i + 1], .75));
    out.push(p[p.length - 1]);
    p = out;
  }
  return p;
}
const rounded = roundCorners(ROUTE.map(r => new THREE.Vector2(r.x, r.z)), 3);
export const curve = new THREE.CatmullRomCurve3(rounded.map(v => new THREE.Vector3(v.x, 0, v.y)), false, 'centripetal', .5);
curve.arcLengthDivisions = 4000;
export const LENGTH = curve.getLength();

/* distance along the road nearest to a point (used to find where each named place is) */
const SAMPLES = Array.from({ length: 2001 }, (_, i) => curve.getPointAt(i / 2000));
function distanceNear(x: number, z: number) {
  let best = 0, bd = Infinity;
  SAMPLES.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < bd) { bd = q; best = i; } });
  return best / 2000 * LENGTH;
}
/* distance along the road of each named point in ROUTE, e.g. AT.pier */
export const AT: Record<string, number> = {};
ROUTE.forEach(r => { if (r.name) AT[r.name] = distanceNear(r.x, r.z); });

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
  { id: 'start', d: 0, hold: 1.2, slow: 10, label: 'Southsea', hour: 17.45 },
  { id: 'hello', d: AT.pier - 6, hold: 0, slow: 3, label: 'Hello', hour: 17.5 },
  { id: 'about', d: AT.roundtower, hold: 0, slow: 5, label: 'About', hour: 17.6 },
  { id: 'work', d: AT.gunwharf, hold: 0, slow: 2, label: 'Work', hour: 17.68 },
  { id: 'nepty', d: AT.warrior, hold: 0, slow: 5, label: 'Nepty', hour: 17.8 },
  { id: 'eivaa', d: AT.victory, hold: 0, slow: 5, label: 'Eivaa Homess', hour: 17.92 },
  { id: 'thinking', d: AT.thinking, hold: 2.4, slow: 10, label: 'Thinking', hour: 18.15 },
  { id: 'enterprise', d: AT.guildhall, hold: 0, slow: 3, label: 'Enterprise', hour: 18.3 },
  { id: 'contact', d: LENGTH - 12, hold: 0, slow: 6, label: 'Contact', hour: 19.3 },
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
 * Advance the ride by one frame. One smoothing step, nothing else: the scroll eases towards the
 * target like a heavy flywheel, and the bike sits exactly where the eased scroll says.
 * The waiting scroll is capped, so a hard flick can't make the bike rocket.
 */
const OMEGA = 3.6;  // spring stiffness: how quickly the bike catches up with the scroll (per second)
const GAP = 8;      // at most this many road units (at cruising pace) of scroll waiting to be ridden
let pv = 0; // speed of the smoothed scroll
export function stepRide(dt: number) {
  const gap = GAP / ROAD_PER_UNIT / TOTAL;
  ride.target = THREE.MathUtils.clamp(ride.target, Math.max(0, ride.p - gap), Math.min(1, ride.p + gap));
  const before = ride.d;
  if (ride.snap) { ride.p = ride.target; pv = 0; }
  else {
    // critically damped spring: a mouse-wheel notch changes the acceleration, never the speed directly,
    // so the bike's speed always changes smoothly (no jolt on each notch)
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      pv += (OMEGA * OMEGA * (ride.target - ride.p) - 2 * OMEGA * pv) * h;
      ride.p += pv * h;
    }
    ride.p = THREE.MathUtils.clamp(ride.p, 0, 1);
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
