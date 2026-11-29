/*
 * The journey: one camera stop per chapter. Scrolling moves the camera from stop to stop
 * along a smooth curve, and the time of day moves from sunrise to night with it.
 *
 *   pos     where the camera stands
 *   look    what it looks at
 *   hour    time of day at this stop (0–24)
 *   place   which landmark tag to show (see PLACES in world/layout.ts)
 */
import { GANDHI, JUNCTION, MAHAL, PARANKUNDRAM, RIVER, TEPPAKULAM } from '../world/layout';

export interface Stop {
  id: string;
  sheet: string;     // chapter label in the bottom-left title block
  pos: [number, number, number];
  look: [number, number, number];
  hour: number;
  place?: string;
  shift: [number, number]; // move the scene sideways/up (fraction of screen) so the landmark sits beside the panel
}

export const STOPS: Stop[] = [
  { id: 'intro', sheet: '01 Madurai', pos: [-150, 120, 230], look: [10, 0, -20], hour: 6.6, shift: [.2, .04] },
  { id: 'temple', sheet: '01 Madurai', pos: [-26, 10, 44], look: [1, 9, 2], hour: 7.8, place: 'temple', shift: [-.16, 0] },
  { id: 'work', sheet: '02 Work', pos: [70, 95, 150], look: [20, 0, 0], hour: 9.5, shift: [.22, 0] },
  { id: 'teppakulam', sheet: '02 Work · Case study', pos: [TEPPAKULAM.x - 44, 26, TEPPAKULAM.z + 58], look: [TEPPAKULAM.x, -1, TEPPAKULAM.z], hour: 11, place: 'teppakulam', shift: [.2, 0] },
  { id: 'mahal', sheet: '02 Work · Case study', pos: [MAHAL.x - 30, 13, MAHAL.z + 36], look: [MAHAL.x, 7, MAHAL.z - 4], hour: 12.8, place: 'mahal', shift: [.2, 0] },
  { id: 'vaigai', sheet: '02 Work · Web', pos: [-62, 16, RIVER.z + 30], look: [30, 0, RIVER.z - 6], hour: 14.6, place: 'vaigai', shift: [0, .26] },
  { id: 'junction', sheet: '02 Work · Enterprise', pos: [JUNCTION.x + 38, 17, JUNCTION.z + 46], look: [JUNCTION.x - 8, 2, JUNCTION.z - 4], hour: 16, place: 'junction', shift: [0, .22] },
  { id: 'gandhi', sheet: '02 Work · Concepts', pos: [GANDHI.x + 36, 18, GANDHI.z + 40], look: [GANDHI.x - 2, 4, GANDHI.z], hour: 17.1, place: 'gandhi', shift: [0, .2] },
  { id: 'thinking', sheet: '03 Thinking', pos: [0, 205, 26], look: [0, 0, 6], hour: 17.95, shift: [-.2, 0] },
  { id: 'contact', sheet: '04 Contact', pos: [PARANKUNDRAM.x + 105, 34, PARANKUNDRAM.z - 125], look: [PARANKUNDRAM.x - 4, 14, PARANKUNDRAM.z - 14], hour: 19.05, place: 'parankundram', shift: [.2, 0] },
];

/* Mutable journey state, read every frame by the 3D scene (kept out of React on purpose). */
export const journey = {
  u: 0,        // target position along the stops (0 … STOPS.length-1), from scroll
  cur: 0,      // smoothed position the camera is actually at
  reveal: 0,   // brush-stroke reveal at the very start (0 … 1)
  px: 0, py: 0, // pointer, −1 … 1, for a little parallax
};
