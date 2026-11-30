/*
 * The ride. Scroll moves a single number, `journey.p` (0 → 1). That number is turned into a
 * distance along Ramki's road, with "holds" where the auto-rickshaw slows and stops so you can
 * read what stands beside the road. Every piece of content is placed by its distance along the road.
 */
import * as THREE from 'three';
import { ROUTE } from '../world/layout';

export const curve = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', .5);
curve.arcLengthDivisions = 2000;
export const LENGTH = curve.getLength();

/* distance along the road at each ROUTE point */
const lengths = curve.getLengths(2000);
export const AT = ROUTE.map((_, i) => lengths[Math.round(i / (ROUTE.length - 1) * 2000)]);

/* point and direction at a distance d along the road */
const _t = new THREE.Vector3();
export function pointAt(d: number, out = new THREE.Vector3()) {
  return curve.getPointAt(THREE.MathUtils.clamp(d / LENGTH, 0, 1), out);
}
export function tangentAt(d: number, out = new THREE.Vector3()) {
  return curve.getTangentAt(THREE.MathUtils.clamp(d / LENGTH, 0, 1), out);
}
/* a spot beside the road: side > 0 is to the driver's right */
export function besideRoad(d: number, side: number, up = 0): [number, number, number] {
  const p = pointAt(d), t = tangentAt(d, _t);
  return [p.x - t.z * side, up, p.z + t.x * side];
}
/* rotation (y) that makes a flat panel beside the road face the oncoming auto, turned by `turn` */
export function faceRoad(d: number, turn = 0) {
  const t = tangentAt(d);
  return Math.atan2(-t.x, -t.z) + turn;
}

/*
 * Beats: the places along the road where something is said.
 *  - `hold`: scroll spent standing still (only the brush reveal and the Thinking crane shot,
 *    where the camera itself is doing something)
 *  - `slow`: how strongly the auto slows down while passing (it never fully stops, like the
 *    scooter on the reference site)
 */
export interface Beat { id: string; d: number; hold: number; slow: number; label: string; hour: number }
export const BEATS: Beat[] = [
  { id: 'start', d: 0, hold: 1.2, slow: 0, label: 'Madurai', hour: 17.45 },               // brush reveal
  { id: 'hello', d: 30, hold: 0, slow: 3, label: 'Hello', hour: 17.5 },                    // floating words over the bridge
  { id: 'about', d: AT[5] + 4, hold: 0, slow: 5, label: 'About', hour: 17.6 },             // in front of the North gopuram
  { id: 'work', d: AT[9] - 4, hold: 0, slow: 2, label: 'Work', hour: 17.68 },              // round the east side of the temple
  { id: 'nepty', d: AT[17] - 2, hold: 0, slow: 5, label: 'Nepty', hour: 17.8 },            // Teppakulam
  { id: 'eivaa', d: AT[21] - 6, hold: 0, slow: 5, label: 'Eivaa Homess', hour: 17.92 },    // Nayakkar Mahal
  { id: 'thinking', d: AT[24], hold: 2.4, slow: 1, label: 'Thinking', hour: 18.15 },       // crane up over the temple
  { id: 'enterprise', d: AT[27] - 14, hold: 0, slow: 3, label: 'Enterprise', hour: 18.5 }, // the railway crossing
  { id: 'contact', d: LENGTH - 16, hold: 0, slow: 6, label: 'Contact', hour: 19.2 },
];
const ROAD_PER_UNIT = 60;     // road units travelled per scroll unit at cruising pace
const SLOW_WIDTH = 13;        // how far before and after a stop the auto is slowed
const RES = .5;               // table resolution in road units

/*
 * Scroll → road distance. Each road unit "costs" some scroll: 1 at cruising pace, more inside a
 * slow zone. Holds cost scroll without moving. The table is built once and looked up both ways.
 */
const cost = (dd: number) => 1 + BEATS.reduce((a, b) => a + b.slow * Math.exp(-(((dd - b.d) / SLOW_WIDTH) ** 2)), 0);
const N = Math.ceil(LENGTH / RES);
const S = new Float32Array(N + 1);   // scroll units used up to road distance i*RES (travel only)
for (let i = 1; i <= N; i++) S[i] = S[i - 1] + cost((i - .5) * RES) * RES / ROAD_PER_UNIT;
const HOLDS = BEATS.filter(b => b.hold > 0);
const holdBefore = (dd: number) => HOLDS.reduce((a, b) => a + (b.d < dd ? b.hold : 0), 0);
const travelAt = (dd: number) => { const f = THREE.MathUtils.clamp(dd / RES, 0, N), i = Math.floor(f); return S[i] + (S[Math.min(i + 1, N)] - S[i]) * (f - i); };
/* scroll units at which the reader reaches road distance d (before any hold at that exact spot) */
const scrollAt = (dd: number) => travelAt(dd) + holdBefore(dd);
export const TOTAL = S[N] + HOLDS.reduce((a, b) => a + b.hold, 0);

/* scroll progress (0–1) → target road distance, and which hold (if any) is in progress */
export function sample(p: number) {
  let x = THREE.MathUtils.clamp(p, 0, 1) * TOTAL;
  for (const h of HOLDS) {
    const s0 = scrollAt(h.d);
    if (x >= s0 && x <= s0 + h.hold) return { d: h.d, hold: h, k: (x - s0) / h.hold };
  }
  x -= HOLDS.reduce((a, h) => a + (scrollAt(h.d) + h.hold <= x + 1e-9 && x > scrollAt(h.d) ? h.hold : 0), 0);
  // binary search the travel table
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= x) lo = m; else hi = m; }
  const f = (x - S[lo]) / Math.max(1e-9, S[hi] - S[lo]);
  return { d: Math.min(LENGTH, (lo + THREE.MathUtils.clamp(f, 0, 1)) * RES), hold: null as Beat | null, k: 0 };
}

/* scroll progress at which the auto is at a beat (for holds: a fraction `at` through the hold) */
export function pAtBeat(id: string, at = .5) {
  const b = BEATS.find(x => x.id === id)!;
  return (scrollAt(b.d) + b.hold * at) / TOTAL;
}

/* time of day at a distance along the road (interpolated between beats) */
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
  p: 0,        // lightly smoothed scroll progress
  d: 0,        // where the auto actually is along the road
  v: 0,        // its speed (road units per second)
  holdK: 0,    // smoothed progress through a hold
  reveal: 0,   // brush reveal (0–1), the first part of the start hold
  crane: 0,    // 0 = chase camera, 1 = high above the temple (Thinking)
  px: 0, py: 0,
  beat: '' as string, // the stop the auto is at or passing, '' in between
  k: 0,              // how far through that stop (0–1; 0.5 = right at it)
  snap: false,       // jump straight there (tests, long menu jumps)
};

/* How the auto drives: never faster than TOP_SPEED, never accelerates or brakes harder than ACCEL. */
const TOP_SPEED = 12;   // road units per second, an easy auto-rickshaw pace at the model's scale
const ACCEL = 7;        // road units per second²

/*
 * Advance the ride by one frame. Called from the 3D frame loop (Scene.tsx) so the auto, the camera
 * and everything else move in the same frame.
 */
export function stepRide(dt: number) {
  // scroll steps (mouse-wheel notches) are smoothed a little first
  ride.p += (ride.target - ride.p) * (1 - Math.exp(-dt * 7));
  let tgt = sample(ride.p);
  // don't let the scroll run far ahead (or behind) of the auto: when you stop scrolling, it stops soon after
  const LEAD = 16;
  if (!ride.snap && !tgt.hold && Math.abs(tgt.d - ride.d) > LEAD) {
    const lim = ride.d + Math.sign(tgt.d - ride.d) * LEAD;
    ride.target = ride.p = scrollAt(lim) / TOTAL;
    tgt = sample(ride.p);
  }

  if (ride.snap) { ride.d = tgt.d; ride.v = 0; ride.holdK = tgt.k; }
  else {
    // drive towards the target like a vehicle: speed eases toward what's needed, within limits
    const gap = tgt.d - ride.d;
    const brake = Math.sqrt(2 * ACCEL * Math.abs(gap)) * Math.sign(gap);  // fastest speed that can still stop in time
    // near a stop the speed limit drops (it slows to pass the Teppakulam, the gopuram…), then picks up again
    const limit = TOP_SPEED / Math.sqrt(cost(ride.d + ride.v * .8));
    const want = THREE.MathUtils.clamp(Math.abs(gap) < 1.2 ? gap * 1.6 : brake * .85, -limit, limit);
    ride.v += THREE.MathUtils.clamp(want - ride.v, -ACCEL * dt, ACCEL * dt);
    ride.d = THREE.MathUtils.clamp(ride.d + ride.v * dt, 0, LENGTH);
    if (Math.abs(gap) < .02 && Math.abs(ride.v) < .05) { ride.d = tgt.d; ride.v = 0; }
    // a hold only plays once the auto has arrived at its spot
    const arrived = tgt.hold && Math.abs(ride.d - tgt.hold.d) < .6;
    ride.holdK += ((arrived ? tgt.k : tgt.hold ? 0 : tgt.d > ride.d ? 1 : 0) - ride.holdK) * (1 - Math.exp(-dt * 5));
  }

  // which beat is the auto at or passing, and how far through it
  const hold = tgt.hold && Math.abs(ride.d - tgt.hold.d) < .6 ? tgt.hold : null;
  if (hold) { ride.beat = hold.id; ride.k = ride.holdK; }
  else {
    const b = BEATS.find(x => x.hold === 0 && Math.abs(ride.d - x.d) < SLOW_WIDTH * 1.3);
    ride.beat = b?.id ?? ''; ride.k = b ? .5 + (ride.d - b.d) / (SLOW_WIDTH * 2.6) : 0;
  }
  ride.reveal = ride.beat === 'start' ? smooth(.05, .7, ride.k) : ride.d < .5 && ride.p < .02 ? 0 : 1;
  ride.crane = ride.beat === 'thinking' ? smooth(0, .22, ride.k) * (1 - smooth(.82, 1, ride.k)) : 0;
}
