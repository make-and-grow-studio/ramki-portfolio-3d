/*
 * Map of Portsmouth used by the 3D world and the ride.
 * North is -z, east is +x. Distances are compressed so the landmarks fit one ride:
 * near the bike 1 unit ≈ 1 m, across the city it is squeezed.
 *
 *   harbour (water) ─ west of x ≈ -30         the Solent (sea) ─ south of z ≈ 172
 *   Historic Dockyard ─ north                  Southsea seafront ─ south-east
 *   Gunwharf + Spinnaker Tower ─ middle west   Guildhall + University ─ middle east
 */

export const SEA_Z = 172;            // Southsea shoreline
export const HARBOUR_X = -30;        // harbour shoreline

/* land outline (x, z), clockwise from the north-west; everything else is water */
export const LAND: [number, number][] = [
  [-30, -300], [560, -300], [560, 170], [300, 172], [150, 172], [40, 170], [14, 152], [-14, 126],
  [-26, 108], [-30, 80], [-24, 50], [-30, 30], [-32, -40], [-34, -60], [-30, -140], [-34, -300],
];
/* Gosport, across the harbour */
export const GOSPORT: [number, number][] = [[-400, -300], [-120, -300], [-110, -100], [-120, 40], [-140, 110], [-400, 130]];

export const SPINNAKER = { x: -27, z: 14, h: 64 };
export const GUNWHARF = { x: 10, z: 22 };
export const WARRIOR = { x: -38, z: -78, len: 44 };       // moored along the harbour wall, bow north
export const VICTORY = { x: 24, z: -118, len: 26 };       // in dry dock, bow north
export const ROUND_TOWER = { x: -16, z: 116 };
export const SQUARE_TOWER = { x: 8, z: 140 };
export const CATHEDRAL = { x: 34, z: 92 };
export const PIER = { x: 128, z: 182 };
export const CASTLE = { x: 352, z: 186 };
export const GUILDHALL = { x: 152, z: -66 };
export const UNIVERSITY = { x: 246, z: -4 };
export const COMMON = { x0: 60, x1: 330, z0: 118, z1: 162 };   // Southsea Common, the big lawn by the sea

/*
 * The ride: the road the bike follows, as named points (x, z).
 * Seafront by Southsea Castle → west past Clarence Pier → Old Portsmouth and the Round Tower →
 * up the High Street → Gunwharf under the Spinnaker Tower → the Historic Dockyard (HMS Warrior,
 * HMS Victory) → east to Guildhall Square → the University at night.
 * The corners are rounded automatically (journey/route.ts), and houses are cleared along it (city.ts).
 */
export const ROUTE: { x: number; z: number; name?: string }[] = [
  { x: 360, z: 160, name: 'start' }, { x: 300, z: 160 }, { x: 240, z: 160 }, { x: 180, z: 160 },
  { x: 128, z: 160, name: 'pier' }, { x: 82, z: 158 }, { x: 50, z: 150 }, { x: 26, z: 136 },
  { x: 4, z: 120, name: 'roundtower' }, { x: 12, z: 102 }, { x: 18, z: 80 }, { x: 18, z: 60 },
  { x: 14, z: 42, name: 'gunwharf' }, { x: 8, z: 20, name: 'spinnaker' }, { x: 6, z: -10 }, { x: 6, z: -40 },
  { x: 0, z: -58, name: 'dockgate' }, { x: -16, z: -74, name: 'warrior' }, { x: -14, z: -98 },
  { x: 2, z: -112, name: 'victory' }, { x: 30, z: -104 }, { x: 62, z: -94 }, { x: 96, z: -84, name: 'thinking' },
  { x: 126, z: -64 }, { x: 150, z: -40, name: 'guildhall' }, { x: 172, z: -30 }, { x: 196, z: -24 },
  { x: 208, z: -30, name: 'university' },
];
