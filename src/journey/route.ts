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
 * Beats: where the ride pauses. `d` is the distance along the road, `hold` how long it stays
 * (in scroll units; travelling 1 unit of road costs 1/240 of a scroll unit).
 */
export interface Beat { id: string; d: number; hold: number; label: string; hour: number }
export const BEATS: Beat[] = [
  { id: 'start', d: 0, hold: 1.6, label: 'Madurai', hour: 17.45 },          // brush reveal
  { id: 'hello', d: 30, hold: 1.4, label: 'Hello', hour: 17.5 },          // floating words over the bridge
  { id: 'about', d: AT[5] + 4, hold: 1.8, label: 'About', hour: 17.6 },   // in front of the North gopuram
  { id: 'work', d: AT[9] - 4, hold: .8, label: 'Work', hour: 17.68 },        // round the east side of the temple
  { id: 'nepty', d: AT[17] - 2, hold: 1.6, label: 'Nepty', hour: 17.8 },    // Teppakulam
  { id: 'eivaa', d: AT[21] - 6, hold: 1.6, label: 'Eivaa Homess', hour: 17.92 }, // Nayakkar Mahal
  { id: 'thinking', d: AT[24], hold: 2.6, label: 'Thinking', hour: 18.15 },  // crane up over the temple
  { id: 'enterprise', d: AT[27] - 14, hold: 1.2, label: 'Enterprise', hour: 18.5 }, // the railway crossing
  { id: 'contact', d: LENGTH - 16, hold: 2.2, label: 'Contact', hour: 19.2 },
];
const TRAVEL = 1 / 240;

/* Build the timeline: alternating travel and hold segments in scroll units. */
interface Seg { s0: number; s1: number; d0: number; d1: number; hold?: Beat }
const SEGS: Seg[] = [];
let s = 0, d = 0;
BEATS.forEach(b => {
  if (b.d > d) { const len = (b.d - d) * TRAVEL; SEGS.push({ s0: s, s1: s + len, d0: d, d1: b.d }); s += len; d = b.d; }
  SEGS.push({ s0: s, s1: s + b.hold, d0: d, d1: d, hold: b }); s += b.hold;
});
export const TOTAL = s;

/*
 * Speed along a stretch of road: pull away gently, cruise at a steady speed, brake into the stop.
 * `r` is the share of the stretch spent accelerating (and again braking).
 */
function cruise(k: number, r: number) {
  const v = 1 / (1 - r);
  if (k < r) return v * k * k / (2 * r);
  if (k > 1 - r) return 1 - v * (1 - k) * (1 - k) / (2 * r);
  return v * (r / 2 + (k - r));
}
const smooth = (a: number, b: number, x: number) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* scroll progress (0–1) → distance along the road, plus how far into a hold we are */
export function sample(p: number) {
  const x = THREE.MathUtils.clamp(p, 0, 1) * TOTAL;
  const seg = SEGS.find(g => x <= g.s1) ?? SEGS[SEGS.length - 1];
  const k = (x - seg.s0) / Math.max(1e-6, seg.s1 - seg.s0);
  const len = seg.d1 - seg.d0;
  const dd = seg.hold ? seg.d0 : seg.d0 + len * cruise(k, Math.min(.35, 14 / Math.max(len, 1)));
  return { d: dd, beat: seg.hold ?? null, k };
}

/* scroll progress at which a beat's hold is a given fraction through (used by the menu) */
export function pAtBeat(id: string, at = .5) {
  const g = SEGS.find(x => x.hold?.id === id)!;
  return (g.s0 + (g.s1 - g.s0) * at) / TOTAL;
}

/* time of day at a distance along the road (interpolated between beats) */
export function hourAt(dd: number) {
  for (let i = 0; i < BEATS.length - 1; i++) {
    const a = BEATS[i], b = BEATS[i + 1];
    if (dd <= b.d) return a.hour + (b.hour - a.hour) * THREE.MathUtils.clamp((dd - a.d) / Math.max(1, b.d - a.d), 0, 1);
  }
  return BEATS[BEATS.length - 1].hour;
}

/* Mutable ride state, read every frame (kept out of React on purpose). */
export const ride = {
  target: 0,   // scroll progress the reader asked for
  p: 0,        // smoothed progress
  d: 0,        // distance along the road
  reveal: 0,   // brush reveal (0–1), the first part of the start hold
  crane: 0,    // 0 = chase camera, 1 = high above the temple (Thinking)
  px: 0, py: 0,
  beat: '' as string, // id of the stop being held, '' while travelling
  k: 0,              // how far through that stop (0–1)
  snap: false, // jump the camera straight there (used by tests and menu jumps of long distance)
};

/*
 * Advance the ride by one frame. Called from the 3D frame loop (Scene.tsx) so the auto, the camera
 * and everything else move in the same frame: no stutter from two loops drifting apart.
 */
export function stepRide(dt: number) {
  ride.p += (ride.target - ride.p) * (1 - Math.exp(-dt * 2.4));
  if (Math.abs(ride.target - ride.p) < 1e-6) ride.p = ride.target;
  const { d, beat, k } = sample(ride.p);
  ride.d = d; ride.beat = beat?.id ?? ''; ride.k = k;
  ride.reveal = beat?.id === 'start' ? smooth(.05, .7, k) : 1;
  ride.crane = beat?.id === 'thinking' ? smooth(0, .22, k) * (1 - smooth(.82, 1, k)) : 0;
}
