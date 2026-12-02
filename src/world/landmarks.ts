/*
 * Portsmouth's landmarks, each a builder that returns a Group placed on the map.
 * Shapes are simplified but proportioned after the real buildings.
 */
import * as THREE from 'three';
import {
  CASTLE, CATHEDRAL, COMMON, GOSPORT, GUILDHALL, GUNWHARF, LAND, PIER, ROUND_TOWER, SEA_Z, SPINNAKER,
  SQUARE_TOWER, UNIVERSITY, VICTORY, WARRIOR,
} from './layout';
import { M, box, canvasTex, gableRoof, mesh, resetSeed, rnd, rr, texBox } from './kit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ================= sea, harbour, land ================= */
export const GROUND = { x0: -60, x1: 580, z0: -310, z1: 190 };
export function buildWaterAndLand(groundMap: THREE.Texture) {
  const g = new THREE.Group();
  // water: one big plane; its bump map scrolls in Scene.tsx for a gentle shimmer
  const bump = canvasTex(256, 256, x => {
    resetSeed(31); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) { const v = 90 + rnd() * 80; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 256, 6 + rnd() * 14, 1 + rnd() * 2, 0, 0, 7); x.fill(); }
  });
  bump.repeat.set(60, 60);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#3d6b78', roughness: .22, metalness: .15, bumpMap: bump, bumpScale: .6 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -.6; water.receiveShadow = true; water.userData.keep = true;
  g.add(water);
  // Portsmouth: the island the city stands on, with stone sea walls down to the water
  const shape = new THREE.Shape(LAND.map(([x, z]) => new THREE.Vector2(x, -z)));
  const W = GROUND.x1 - GROUND.x0, H = GROUND.z1 - GROUND.z0;
  groundMap.repeat.set(1 / W, 1 / H); groundMap.offset.set(-GROUND.x0 / W, GROUND.z1 / H);
  const top = new THREE.Mesh(new THREE.ShapeGeometry(shape, 4), new THREE.MeshStandardMaterial({ map: groundMap, roughness: 1 }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; top.userData.keep = true;
  g.add(top);
  const wall = new THREE.ExtrudeGeometry(shape, { depth: 2.5, bevelEnabled: false });
  const walls = new THREE.Mesh(wall, [M.flint, M.flint]); walls.rotation.x = -Math.PI / 2; walls.position.y = -2.52; walls.userData.keep = true; walls.receiveShadow = true;
  g.add(walls);
  // Gosport across the harbour, and the Isle of Wight on the horizon
  const gos = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(GOSPORT.map(([x, z]) => new THREE.Vector2(x, -z)))), M.lawn);
  gos.rotation.x = -Math.PI / 2; gos.position.y = .05; gos.userData.keep = true; g.add(gos);
  resetSeed(44);
  for (let i = 0; i < 160; i++) { // low Gosport houses and trees
    const x = rr(-380, -125), z = rr(-280, 100);
    if (rnd() < .6) g.add(box(rr(4, 9), rr(4, 8), rr(4, 9), rnd() < .5 ? M.brick : M.white, x, 0, z));
    else g.add(mesh(new THREE.IcosahedronGeometry(rr(2, 4), 0), M.leaf, x, 2.5, z));
  }
  const iow = new THREE.MeshStandardMaterial({ color: '#7f9a8f', roughness: 1, flatShading: true });
  for (let i = 0; i < 7; i++) {
    const hill = mesh(new THREE.SphereGeometry(1, 12, 6), iow, -500 + i * 230, -30, 900 + rr(-40, 40));
    hill.scale.set(rr(160, 240), rr(55, 90), 120); hill.castShadow = false; g.add(hill);
  }
  return g;
}

/* ================= Spinnaker Tower ================= */
export function buildSpinnaker() {
  const g = new THREE.Group(); g.position.set(SPINNAKER.x, 0, SPINNAKER.z); g.rotation.y = -.35;
  const H = SPINNAKER.h;
  const tube = (pts: THREE.Vector3[], r0: number, r1: number, mat: THREE.Material) => {
    const c = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(c, 60, 1, 10);
    // taper the tube from r0 at the bottom to r1 at the top
    const p = geo.attributes.position as THREE.BufferAttribute;
    const centre = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / 11) / 60; c.getPointAt(Math.min(1, t), centre);
      const r = r0 + (r1 - r0) * t;
      p.setXYZ(i, centre.x + (p.getX(i) - centre.x) * r, centre.y + (p.getY(i) - centre.y) * r, centre.z + (p.getZ(i) - centre.z) * r);
    }
    geo.computeVertexNormals();
    return mesh(geo, mat);
  };
  // the two back legs rising together into the spine
  g.add(tube([V(-3.2, 0, -6), V(-2.2, H * .4, -4.6), V(-.6, H * .8, -2.4), V(0, H * .97, -1)], 1.3, .5, M.tower));
  g.add(tube([V(3.2, 0, -6), V(2.2, H * .4, -4.6), V(.6, H * .8, -2.4), V(0, H * .97, -1)], 1.3, .5, M.tower));
  // the front bow: a sweeping arch from the quay up and back into the spine
  const bowPts = [V(0, 0, 11), V(0, H * .25, 9.5), V(0, H * .55, 6), V(0, H * .82, 1.5), V(0, H * .97, -1)];
  g.add(tube(bowPts, 1.1, .45, M.tower));
  // the "spinnaker" sail: a white skin stretched between bow and spine on the upper half
  const bow = new THREE.CatmullRomCurve3(bowPts);
  const sailGeo = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = [];
  const rows = 24, cols = 14;
  for (let r = 0; r <= rows; r++) {
    const t = .38 + .58 * r / rows, b = bow.getPointAt(t), y = b.y;
    const back = -6 + (5 * Math.min(1, y / (H * .97)));
    const zMid = (b.z + back) / 2, half = (b.z - back) / 2;
    const width = 5.2 * Math.sin(Math.PI * (r / rows) * .95 + .1);
    for (let c = 0; c <= cols; c++) {
      const a = (c / cols) * Math.PI * 2;
      pos.push(Math.sin(a) * width, y, zMid + Math.cos(a) * half);
    }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * (cols + 1) + c, b = a + cols + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  sailGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sailGeo.setIndex(idx); sailGeo.computeVertexNormals();
  const sailMat = new THREE.MeshStandardMaterial({ color: '#f7f8f9', roughness: .4, metalness: .2, side: THREE.DoubleSide });
  g.add(mesh(sailGeo, sailMat));
  // viewing decks: three glazed decks stacked high in the tower
  [.56, .6, .64].forEach((k, i) => {
    const deck = mesh(new THREE.CylinderGeometry(4.6 - i * .5, 4.6 - i * .5, 2.2, 24), M.glass, 0, H * k, -.8);
    deck.scale.z = 1.4; g.add(deck);
  });
  // the spire
  g.add(mesh(new THREE.ConeGeometry(.35, 10, 8), M.tower, 0, H * .97 + 5, -1));
  // a beacon at the top for the night
  const beacon = mesh(new THREE.SphereGeometry(.5, 8, 6), M.lamp, 0, H * .97 + 10.2, -1); beacon.userData.keep = true; g.add(beacon);
  return g;
}

/* ================= Gunwharf Quays ================= */
export function buildGunwharf() {
  const g = new THREE.Group(); g.position.set(GUNWHARF.x, 0, GUNWHARF.z);
  g.add(box(46, .2, 70, M.paving, -2, 0, 0));
  // low glass-and-white shopping buildings around the plaza
  g.add(texBox(16, 9, 26, M.glass, 20, 0, -12)); g.add(box(16.4, .6, 26.4, M.white, 20, 9, -12));
  g.add(texBox(14, 8, 18, M.glass, 20, 0, 22)); g.add(box(14.4, .6, 18.4, M.white, 20, 8, 22));
  g.add(texBox(12, 11, 14, M.white, -22, 0, -28));
  // No. 1 Gunwharf Quays, "the Lipstick": a tall round tower with a red top
  g.add(mesh(new THREE.CylinderGeometry(5.5, 5.5, 44, 24), M.glass, 30, 22, -32));
  g.add(mesh(new THREE.CylinderGeometry(5.7, 5.7, 5, 24), M.red, 30, 46.5, -32));
  // old Vulcan building: Georgian brick storehouse with a clock
  g.add(texBox(30, 10, 10, M.brick, 26, 0, 40)); const r = mesh(gableRoof(30, 10, 3, M.slate), M.slate, 26, 10, 40); g.add(r);
  return g;
}

/* ================= ships ================= */
/* a ship's hull, lofted from U-shaped sections: blunt stern, sharp bow; `paint` wraps the sides */
function hull(len: number, beam: number, depth: number, paint: THREE.Material) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const NU = 40, NA = 12;
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const w = u < .65 ? beam / 2 * (.82 + .18 * Math.sin(u / .65 * Math.PI / 2)) : beam / 2 * Math.sqrt(Math.max(0, 1 - ((u - .65) / .35) ** 2));
    const sheer = .5 * ((u - .45) / .55) ** 2 * depth * .4;       // deck line rises toward bow and stern
    for (let j = 0; j <= NA; j++) {
      const a = -Math.PI / 2 + Math.PI * j / NA;
      pos.push(Math.sin(a) * w, depth + sheer - depth * 1.2 * Math.cos(a), (u - .5) * len);
      uv.push(u * len / 8, Math.abs(a) / (Math.PI / 2)); // v: 1 at the deck edge, 0 at the keel
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = mesh(geo, paint); (m.material as THREE.Material).side = THREE.DoubleSide;
  return m;
}
/* hull side paint: horizontal bands with a row of gun ports */
const hullPaint = (bands: [number, string][], ports: { y: number; h: number; colour: string; lid?: string }[]) => {
  const t = canvasTex(256, 128, x => {
    let y = 0; bands.forEach(([h, c]) => { x.fillStyle = c; x.fillRect(0, y, 256, h); y += h; });
    ports.forEach(p => { for (let i = 0; i < 8; i++) { x.fillStyle = p.lid ?? '#000'; x.fillRect(i * 32 + 10, p.y - 2, 14, p.h + 4); x.fillStyle = p.colour; x.fillRect(i * 32 + 12, p.y, 10, p.h); } });
  });
  t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: .6 });
};
function masts(g: THREE.Group, len: number, heights: number[], yards: number, deckY: number) {
  const lines: number[] = [];
  heights.forEach((h, i) => {
    const z = len * (.32 - i * .3);
    g.add(mesh(new THREE.CylinderGeometry(.18, .3, h, 8), M.wood, 0, deckY + h / 2, z));
    for (let k = 0; k < yards; k++) {
      const y = deckY + h * (.38 + k * .2), w = 9 - k * 2;
      const yard = mesh(new THREE.CylinderGeometry(.09, .09, w, 6), M.wood, 0, y, z); yard.rotation.z = Math.PI / 2; g.add(yard);
      lines.push(-w / 2, y, z, 0, deckY + h, z, w / 2, y, z, 0, deckY + h, z);
    }
    // stays to the bow and stern
    lines.push(0, deckY + h, z, 0, deckY + 1, len * .52, 0, deckY + h, z, 0, deckY + 1, -len * .45);
  });
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  g.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#2b2520', transparent: true, opacity: .7 })));
}
/* HMS Warrior (1860): iron-hulled, black with a row of gun ports, three masts and two funnels */
export function buildWarrior() {
  const g = new THREE.Group(); g.position.set(WARRIOR.x, -.6, WARRIOR.z);
  const L = WARRIOR.len, B = 7.5, D = 5.2;
  g.add(hull(L, B, D, hullPaint([[18, '#f2efe6'], [86, '#121314'], [24, '#7a2a22']], [{ y: 52, h: 14, colour: '#e9e2cf', lid: '#121314' }])));
  g.add(box(B * .92, .3, L * .82, M.wood, 0, D + .1, 0));
  [-.1, .14].forEach(k => g.add(mesh(new THREE.CylinderGeometry(.9, .9, 6, 12), M.ochre, 0, D + 3, L * k)));
  masts(g, L, [26, 30, 22], 3, D);
  const bowsprit = mesh(new THREE.CylinderGeometry(.15, .3, 12, 6), M.wood, 0, D + 2, L * .58); bowsprit.rotation.x = Math.PI / 2 - .35; g.add(bowsprit);
  return g;
}
/* HMS Victory (1765): Nelson's flagship, black and ochre bands, in her dry dock */
export function buildVictory() {
  const g = new THREE.Group(); g.position.set(VICTORY.x, -4, VICTORY.z);
  const L = VICTORY.len, B = 7, D = 7;
  // the stone dry dock, stepped down around her
  for (let s = 0; s < 4; s++) {
    const w = 16 - s * 1.6, l = L + 10 - s * 1.6;
    [[-w / 2, 0, 1.6, l], [w / 2, 0, 1.6, l], [0, -l / 2, w, 1.6], [0, l / 2, w, 1.6]].forEach(([x, z, a, b]) => g.add(box(a, 4 - s, b, M.flint, x, 0, z)));
  }
  const paint = hullPaint([[14, '#c99a3a'], [14, '#111'], [16, '#c99a3a'], [16, '#111'], [16, '#c99a3a'], [30, '#111'], [22, '#3b2a20']],
    [{ y: 18, h: 9, colour: '#111', lid: '#c99a3a' }, { y: 48, h: 10, colour: '#111', lid: '#c99a3a' }, { y: 80, h: 10, colour: '#111', lid: '#c99a3a' }]);
  g.add(hull(L, B, D, paint));
  g.add(box(B * .9, .3, L * .8, M.wood, 0, D + .3, 0));
  g.add(box(B * .8, 3, 3, paint, 0, D, -L * .46)); // stern galleries
  masts(g, L, [30, 34, 26], 3, D);
  const bowsprit = mesh(new THREE.CylinderGeometry(.15, .35, 14, 6), M.wood, 0, D + 2, L * .6); bowsprit.rotation.x = Math.PI / 2 - .3; g.add(bowsprit);
  return g;
}
/* the long Georgian storehouses of the Historic Dockyard, north of the road */
export function buildStorehouses() {
  const g = new THREE.Group();
  [[95, -186], [135, -186], [-8, -200]].forEach(([x, z]) => {
    g.add(texBox(36, 12, 14, M.darkBrick, x, 0, z)); g.add(mesh(gableRoof(36, 14, 4, M.slate), M.slate, x, 12, z));
  });
  return g;
}

/* ================= Old Portsmouth: Round Tower, Square Tower, the Cathedral ================= */
function crenels(g: THREE.Group, r: number, y: number, n: number, mat: THREE.Material, cx = 0, cz = 0) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.add(box(1, 1, 1, mat, cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); }
}
export function buildOldPortsmouth() {
  const g = new THREE.Group();
  // Round Tower at the harbour mouth
  const rt = new THREE.Group(); rt.position.set(ROUND_TOWER.x, 0, ROUND_TOWER.z); g.add(rt);
  rt.add(mesh(new THREE.CylinderGeometry(6.5, 7, 9, 28), M.flint, 0, 4.5, 0));
  crenels(rt, 6.3, 9, 22, M.flint);
  // the sea wall battery running along to the Square Tower
  const sq = SQUARE_TOWER;
  const dx = sq.x - ROUND_TOWER.x, dz = sq.z - ROUND_TOWER.z, len = Math.hypot(dx, dz);
  const wall = box(4, 5, len, M.flint, (ROUND_TOWER.x + sq.x) / 2, 0, (ROUND_TOWER.z + sq.z) / 2); wall.rotation.y = Math.atan2(dx, dz); g.add(wall);
  g.add(texBox(11, 10, 11, M.stone, sq.x, 0, sq.z));
  g.add(mesh(new THREE.CylinderGeometry(.08, .08, 7, 6), M.white, sq.x, 13.5, sq.z));
  // Portsmouth Cathedral: nave, west tower and its white cupola with a gilded ship on top
  const c = new THREE.Group(); c.position.set(CATHEDRAL.x, 0, CATHEDRAL.z); g.add(c);
  c.add(texBox(10, 9, 30, M.stone, 0, 0, 0)); c.add(mesh(gableRoof(30, 10, 4, M.slate), M.slate, 0, 9, 0).rotateY(Math.PI / 2));
  c.add(texBox(8, 18, 8, M.stone, 0, 0, 17));
  const cup = mesh(new THREE.CylinderGeometry(2.8, 3.2, 5, 8), M.white, 0, 20.5, 17); c.add(cup);
  c.add(mesh(new THREE.SphereGeometry(2.8, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.copper, 0, 23, 17));
  c.add(box(1.4, .9, .3, M.gold, 0, 26, 17));
  return g;
}

/* ================= Southsea: seafront, Clarence Pier, castle, the Common ================= */
export function buildSouthsea() {
  const g = new THREE.Group();
  // pebble beach and promenade along the shore
  g.add(box(420, .3, 6, M.pebbles, 200, -.2, SEA_Z - 2));
  // Clarence Pier: a deck on piles with the amusements hall and a big wheel
  const p = new THREE.Group(); p.position.set(PIER.x, 0, PIER.z); g.add(p);
  p.add(box(44, .8, 18, M.wood, 0, 1.4, 0));
  for (let i = 0; i < 10; i++) for (const z of [-8, 8]) p.add(mesh(new THREE.CylinderGeometry(.3, .3, 3, 6), M.wood, -20 + i * 4.4, 0, z));
  p.add(texBox(30, 6, 12, M.white, -4, 2.2, -1));
  p.add(mesh(new THREE.CylinderGeometry(3, 3, 3, 16), M.ochre, -4, 9.7, -1));
  p.add(mesh(new THREE.SphereGeometry(3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.red, -4, 11.2, -1));
  const wheel = new THREE.Group(); wheel.position.set(16, 12, 0); wheel.userData.keep = true; wheel.userData.spin = true; p.add(wheel);
  wheel.add(mesh(new THREE.TorusGeometry(8, .25, 6, 40), M.white));
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const s = mesh(new THREE.CylinderGeometry(.08, .08, 8, 4), M.white, Math.cos(a) * 4, Math.sin(a) * 4, 0); s.rotation.z = a + Math.PI / 2; wheel.add(s);
    wheel.add(box(1.2, 1, 1.2, [M.red, M.ochre, M.white][i % 3], Math.cos(a) * 8, Math.sin(a) * 8 - .5, 0));
  }
  [-1, 1].forEach(sx => { const leg = mesh(new THREE.CylinderGeometry(.25, .25, 13, 6), M.white, 16 + sx * 3, 6, 0); leg.rotation.z = sx * .24; p.add(leg); });
  // Southsea Castle (1544): a low star-shaped fort with a square keep and the lighthouse
  const c = new THREE.Group(); c.position.set(CASTLE.x, 0, CASTLE.z); g.add(c);
  const star = new THREE.Shape();
  [[-16, -10], [0, -16], [16, -10], [20, 0], [16, 10], [0, 16], [-16, 10], [-20, 0]].forEach(([x, z], i) => i ? star.lineTo(x, z) : star.moveTo(x, z));
  const walls = mesh(new THREE.ExtrudeGeometry(star, { depth: 5, bevelEnabled: false }), M.flint); walls.rotation.x = -Math.PI / 2; c.add(walls);
  c.add(texBox(10, 10, 10, M.stone, 0, 0, 0));
  crenels(c, 6, 10, 16, M.stone);
  c.add(mesh(new THREE.CylinderGeometry(1.6, 1.9, 14, 16), M.white, 13, 7, -4));
  c.add(mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.4, 16), M.black, 13, 15.2, -4));
  const light = mesh(new THREE.SphereGeometry(.9, 10, 8), M.lamp, 13, 15.4, -4); light.userData.keep = true; c.add(light);
  // Southsea Common: the lawn, and the Naval Memorial obelisk with its copper globe
  const cw = COMMON.x1 - COMMON.x0, cd = COMMON.z1 - COMMON.z0;
  g.add(box(cw, .12, cd, M.lawn, COMMON.x0 + cw / 2, 0, COMMON.z0 + cd / 2));
  g.add(texBox(5, 3, 5, M.stone, 200, 0, 134)); g.add(texBox(2.6, 26, 2.6, M.stone, 200, 3, 134));
  g.add(mesh(new THREE.SphereGeometry(2, 16, 12), M.copper, 200, 32, 134));
  return g;
}

/* ================= Guildhall and the University ================= */
export function buildGuildhall() {
  const g = new THREE.Group(); g.position.set(GUILDHALL.x, 0, GUILDHALL.z);
  g.add(box(70, .2, 46, M.paving, 0, 0, 20));          // Guildhall Square
  g.add(texBox(44, 14, 18, M.stone, 0, 0, 0));
  g.add(box(45, 1.2, 19, M.stone, 0, 14, 0));
  // portico: steps, eight columns, pediment
  for (let s = 0; s < 5; s++) g.add(box(26 - s, .5, 6 - s * .6, M.stone, 0, s * .5, 11 + s * .3));
  for (let i = 0; i < 8; i++) g.add(mesh(new THREE.CylinderGeometry(.7, .8, 11, 14), M.stone, -10.5 + i * 3, 8, 12.4));
  const ped = new THREE.Shape(); ped.moveTo(-13, 0); ped.lineTo(0, 4); ped.lineTo(13, 0); ped.closePath();
  g.add(mesh(new THREE.ExtrudeGeometry(ped, { depth: 3, bevelEnabled: false }), M.stone, 0, 13.6, 10.8));
  // the clock tower: square stages, a clock face, a lantern and a small dome
  g.add(texBox(9, 30, 9, M.stone, 0, 0, -4));
  g.add(texBox(7, 8, 7, M.stone, 0, 30, -4));
  g.add(mesh(new THREE.CircleGeometry(2.2, 24), M.white, 0, 33.6, -.45));
  g.add(mesh(new THREE.CylinderGeometry(2.6, 3.2, 6, 8), M.stone, 0, 41, -4));
  g.add(mesh(new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.copper, 0, 44, -4));
  const lamp = mesh(new THREE.BoxGeometry(5, 3, 5), M.lamp, 0, 33.6, -4); lamp.userData.keep = true; g.add(lamp);
  return g;
}
export function buildUniversity() {
  const g = new THREE.Group(); g.position.set(UNIVERSITY.x, 0, UNIVERSITY.z);
  g.add(box(60, .2, 40, M.paving, 0, 0, 0));
  g.add(texBox(22, 16, 16, M.glass, -16, 0, -6)); g.add(box(22.4, .6, 16.4, M.white, -16, 16, -6));
  g.add(texBox(14, 30, 12, M.glass, 10, 0, -10)); g.add(box(14.4, .6, 12.4, M.white, 10, 30, -10));
  g.add(texBox(26, 14, 12, M.brick, 4, 0, 14)); g.add(mesh(gableRoof(26, 12, 4, M.slate), M.slate, 4, 14, 14));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.IcosahedronGeometry(2.4, 1), M.leaf, -26 + i * 9, 4.6, 18));
  return g;
}

/* ================= moving things ================= */
/* the Isle of Wight car ferry, crossing the Solent; returns an update(t) function */
export function buildFerry() {
  const g = new THREE.Group(); g.userData.keep = true;
  g.add(box(10, 4, 34, M.white, 0, -.6, 0));
  g.add(box(10.2, 1, 34.2, new THREE.MeshStandardMaterial({ color: '#1d4f8f' }), 0, -.6, 0));
  g.add(box(8, 4, 16, M.white, 0, 3.4, -2));
  g.add(box(2, 3, 2, new THREE.MeshStandardMaterial({ color: '#1d4f8f' }), 0, 7.4, -2));
  const update = (t: number) => { const k = (t % 140) / 140; g.position.set(-60 + k * 520, 0, 260 + Math.sin(k * 6) * 6); g.rotation.y = Math.PI / 2; };
  update(0);
  return { group: g, update };
}
