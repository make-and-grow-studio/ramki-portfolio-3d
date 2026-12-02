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
export const VICTORY = { x: 40, z: -112, len: 26 };       // in dry dock, bow north
export const ROUND_TOWER = { x: -16, z: 116 };
export const SQUARE_TOWER = { x: -4, z: 148 };
export const CATHEDRAL = { x: 34, z: 92 };
export const PIER = { x: 128, z: 182 };
export const CASTLE = { x: 352, z: 186 };
export const GUILDHALL = { x: 152, z: -66 };
export const UNIVERSITY = { x: 246, z: -4 };
export const COMMON = { x0: 60, x1: 330, z0: 112, z1: 152 };   // Southsea Common, the big lawn by the sea

/*
 * The ride, built like the reference: long straight runs joined by wide, gentle bends.
 *   1. west along the Southsea seafront (Clarence Pier)
 *   2. north past the Round Tower, Gunwharf and the Spinnaker Tower, HMS Warrior
 *   3. east past HMS Victory, then a bend south to the Guildhall and the University
 * Corners are turned into arcs of ROUTE_RADIUS in journey/route.ts.
 */
export const ROUTE_CORNERS: [number, number][] = [[360, 160], [8, 160], [8, -150], [190, -150], [190, -6]];
export const ROUTE_RADIUS = 60;
