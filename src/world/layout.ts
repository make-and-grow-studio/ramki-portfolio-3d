/*
 * Map of Madurai used by the 3D world and the camera journey.
 * Units: roughly 10 m, with distances compressed so the landmarks fit one view.
 * North is -z, east is +x. The Meenakshi Amman temple sits at the origin,
 * the way the old city is laid out around it.
 */

export const TEMPLE = { x: 0, z: 0, w: 34, d: 30 }; // outer wall, east–west × north–south

// Concentric streets around the temple (half-size of each square), inside to outside.
// These are also the six "rings" of the Thinking chapter.
export const STREETS = [
  { name: 'Chithirai Streets', half: 22 },
  { name: 'Avani Moola Streets', half: 30 },
  { name: 'Masi Streets', half: 42 },
  { name: 'Marret Streets', half: 54 },
  { name: 'Veli Streets', half: 68 },
];

export const RIVER = { z: -100, width: 22, x0: -420, x1: 420 };
export const BRIDGES = [{ x: 0, name: 'A. V. Bridge' }, { x: 58, name: 'Vaigai bridge' }];
export const GANDHI = { x: 44, z: -146 };
export const MAHAL = { x: 84, z: 64 };
export const TEPPAKULAM = { x: 170, z: 22, half: 23 };
export const JUNCTION = { x: -98, z: 6 };
export const RAIL_X = -110;
export const PARANKUNDRAM = { x: -196, z: 196 };
export const YANAIMALAI = { x: 250, z: -220 };

/* Place names, shown as small tags at each stop. */
export const PLACES = {
  temple: { name: 'Meenakshi Amman Kovil', sub: 'Four gopurams, north · south · east · west' },
  teppakulam: { name: 'Vandiyur Mariamman Teppakulam', sub: 'Temple tank with a central mandapam' },
  mahal: { name: 'Thirumalai Nayakkar Mahal', sub: 'Palace of white columns, 1636' },
  vaigai: { name: 'Vaigai river', sub: 'The river the city grew on' },
  junction: { name: 'Madurai Junction', sub: 'Trains to every corner of Tamil Nadu' },
  gandhi: { name: 'Gandhi Memorial Museum', sub: 'Tamukkam Palace, north bank of the Vaigai' },
  streets: { name: 'The old city', sub: 'Concentric streets around the temple' },
  parankundram: { name: 'Thiruparankundram', sub: 'Rock hill and cave temple, south-west' },
};

/*
 * Ramki's ride: the road the auto-rickshaw follows, as (x, z) points.
 * North bank of the Vaigai → over the bridge → North gopuram → round the temple's east side →
 * east to the Teppakulam → back south-west past the Nayakkar Mahal → west over the railway →
 * Thiruparankundram at night. Houses are cleared along it automatically (see city.ts).
 */
export const ROUTE: [number, number][] = [
  [0, -168], [0, -140], [0, -112], [0, -88], [0, -62], [0, -40], [2, -27], [10, -22.5], [20, -21.5],
  [23, -10], [23, 8], [26, 21], [40, 22], [70, 12], [106, 8], [130, 6], [139, 14], [140, 30], [139, 50],
  [128, 72], [108, 86], [86, 90], [62, 96], [32, 108], [0, 116], [-36, 130], [-76, 144], [-110, 150],
  [-142, 152], [-166, 148], [-176, 140],
];
