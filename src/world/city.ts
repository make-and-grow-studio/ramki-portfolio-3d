/*
 * Portsmouth's streets: a painted ground map, rows of Victorian terraced houses (bay window,
 * sash windows, slate roof, chimneys), trees, street lamps along the ride, and lit windows at night.
 * Everything repeated is instanced, so thousands of houses cost a handful of draw calls.
 */
import * as THREE from 'three';
import { CASTLE, CATHEDRAL, COMMON, GUILDHALL, GUNWHARF, LAND, PIER, ROUND_TOWER, SPINNAKER, SQUARE_TOWER, UNIVERSITY, VICTORY, WARRIOR } from './layout';
import { M, col, pick, resetSeed, rnd, rr, terraceTexture, slateTexture } from './kit';
import { GROUND } from './landmarks';
import { LENGTH, pointAt } from '../journey/route';

/* ---------- the ride's road, sampled for quick "is this near the road?" checks ---------- */
const ROAD: THREE.Vector3[] = [];
for (let d = 0; d <= LENGTH; d += 2) ROAD.push(pointAt(d));
const BUCKET = new Map<string, THREE.Vector3[]>();
ROAD.forEach(p => { const k = `${Math.floor(p.x / 12)},${Math.floor(p.z / 12)}`; (BUCKET.get(k) ?? BUCKET.set(k, []).get(k)!).push(p); });
export function nearRoad(x: number, z: number, r: number) {
  const bx = Math.floor(x / 12), bz = Math.floor(z / 12);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
    for (const p of BUCKET.get(`${bx + i},${bz + j}`) ?? []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true;
  return false;
}

/* point-in-polygon for the land outline (with an optional margin back from the shore) */
function onLand(x: number, z: number, margin = 0): boolean {
  let inside = false;
  for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const [xi, zi] = LAND[i], [xj, zj] = LAND[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  if (!inside || margin === 0) return inside;
  return [[margin, 0], [-margin, 0], [0, margin], [0, -margin]].every(([a, b]) => onLand(x + a, z + b, 0));
}

/* places where no houses go: the landmarks and their squares */
const CLEAR: [number, number, number][] = [
  [SPINNAKER.x, SPINNAKER.z, 18], [GUNWHARF.x + 6, GUNWHARF.z, 38], [WARRIOR.x + 8, WARRIOR.z, 30], [VICTORY.x + 14, VICTORY.z, 42],
  [ROUND_TOWER.x, ROUND_TOWER.z, 14], [SQUARE_TOWER.x, SQUARE_TOWER.z, 12], [CATHEDRAL.x, CATHEDRAL.z, 20], [PIER.x, PIER.z, 26],
  [CASTLE.x, CASTLE.z, 30], [GUILDHALL.x, GUILDHALL.z + 10, 40], [UNIVERSITY.x, UNIVERSITY.z, 34],
];
function free(x: number, z: number) {
  if (!onLand(x, z, 6)) return false;
  if (nearRoad(x, z, 9)) return false;
  if (x > COMMON.x0 - 4 && x < COMMON.x1 + 4 && z > COMMON.z0 - 4) return false;  // the Common and seafront
  if (x < 70 && z < -46) return false;                                            // the Historic Dockyard
  if (x > COMMON.x1 && z > 136) return false;                                     // open seafront by the castle
  for (const [cx, cz, r] of CLEAR) if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return false;
  return true;
}

/* ---------- street grid: east–west streets every 26 units, cross streets every 64 ---------- */
const STREET_Z = (z: number) => Math.floor((z + 1000) / 26) * 26 - 1000;
const CROSS_X = (x: number) => Math.floor((x + 1000) / 64) * 64 - 1000;

/* ---------- ground map ---------- */
export function groundTexture() {
  const W = GROUND.x1 - GROUND.x0, H = GROUND.z1 - GROUND.z0, S = 2048;
  const c = document.createElement('canvas'); c.width = S; c.height = Math.round(S * H / W);
  const x = c.getContext('2d')!, k = S / W;
  const px = (v: number) => (v - GROUND.x0) * k, pz = (v: number) => (v - GROUND.z0) * k;
  resetSeed(3);
  x.fillStyle = '#8f9a7e'; x.fillRect(0, 0, c.width, c.height);                     // back gardens
  for (let i = 0; i < 2500; i++) { x.fillStyle = pick(['#869471', '#97a283', '#a29f8c', '#7e8d68']); x.fillRect(rnd() * c.width, rnd() * c.height, 6 + rnd() * 18, 4 + rnd() * 10); }
  // streets and pavements
  x.fillStyle = '#5d5f61';
  for (let z = STREET_Z(GROUND.z0); z < GROUND.z1; z += 26) x.fillRect(0, pz(z - 3.5), c.width, 7 * k);
  for (let xx = CROSS_X(GROUND.x0); xx < GROUND.x1; xx += 64) x.fillRect(px(xx - 3.5), 0, 7 * k, c.height);
  x.fillStyle = '#a7a39b';
  for (let z = STREET_Z(GROUND.z0); z < GROUND.z1; z += 26) { x.fillRect(0, pz(z - 5), c.width, 1.5 * k); x.fillRect(0, pz(z + 3.5), c.width, 1.5 * k); }
  // dockyard cobbles, squares
  x.fillStyle = '#a69f92'; x.fillRect(px(-40), pz(-310), 110 * k, 264 * k);
  x.fillStyle = '#c3bcb0'; x.fillRect(px(GUILDHALL.x - 40), pz(GUILDHALL.z - 10), 80 * k, 60 * k);
  x.fillRect(px(GUNWHARF.x - 28), pz(GUNWHARF.z - 40), 60 * k, 80 * k);
  // the Common and the promenade
  x.fillStyle = '#76a157'; x.fillRect(px(COMMON.x0), pz(COMMON.z0), (COMMON.x1 - COMMON.x0) * k, (COMMON.z1 - COMMON.z0) * k);
  x.fillStyle = '#c9c2b4'; x.fillRect(px(30), pz(164), 540 * k, 8 * k);
  // the ride's road: kerbs, asphalt, centre line
  const ride = (w: number, s: string, dash?: number[]) => {
    x.strokeStyle = s; x.lineWidth = w * k; x.lineJoin = x.lineCap = 'round'; x.setLineDash(dash ?? []);
    x.beginPath(); ROAD.forEach((p, i) => i ? x.lineTo(px(p.x), pz(p.z)) : x.moveTo(px(p.x), pz(p.z))); x.stroke();
  };
  ride(13, '#b7b0a3'); ride(9, '#47494c'); ride(.25, '#e9e4d6', [3 * k, 4 * k]); x.setLineDash([]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* ---------- houses ---------- */
const PAINT = ['#ffffff', '#f6efe4', '#eef3f6', '#f7e8e1', '#eef3ea', '#fbf3dc', '#e9c3b3', '#e4b9a6', '#f0d3c4', '#dde8ef', '#f2e6cf'];

export function buildCity() {
  resetSeed(42);
  const g = new THREE.Group();
  type House = { x: number; z: number; face: number; h: number };
  const houses: House[] = [];
  const HW = 5.2, HD = 9;                                 // one house: 5.2 wide, 9 deep
  for (let z = STREET_Z(GROUND.z0); z < GROUND.z1; z += 26) {
    // two rows per block, back to back: the first faces the street to the north, the second the street to the south
    for (const [row, face] of [[z + 3.5 + 1.6 + HD / 2, Math.PI], [z + 26 - 3.5 - 1.6 - HD / 2, 0]] as [number, number][]) {
      for (let xx = GROUND.x0; xx < GROUND.x1; xx += HW) {
        const inBlock = (xx - CROSS_X(xx)) > 6 && (xx - CROSS_X(xx)) < 58; // leave the cross streets open
        if (!inBlock || !free(xx, row)) continue;
        houses.push({ x: xx, z: row, face, h: rnd() < .12 ? 10 : 7 });
      }
    }
  }
  // front and back: the terrace facade; sides: brick; top: hidden under the roof
  const front = new THREE.MeshStandardMaterial({ map: terraceTexture(), roughness: .9 });
  const roofMat = new THREE.MeshStandardMaterial({ map: slateTexture(), roughness: .8 });
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), [M.brick, M.brick, roofMat, roofMat, front, front], houses.length);
  // pitched roof: a prism whose ridge runs along the row
  const rs = new THREE.Shape(); rs.moveTo(-.5, 0); rs.lineTo(0, 1); rs.lineTo(.5, 0); rs.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(rs, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2);
  const roof = new THREE.InstancedMesh(roofGeo, roofMat, houses.length);
  const chimney = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, 1.6, 1.6).translate(0, .8, 0), M.darkBrick, houses.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  const c = new THREE.Color();
  houses.forEach((h, i) => {
    q.setFromEuler(e.set(0, h.face, 0));
    p.set(h.x, 0, h.z); s.set(HW + .02, h.h, HD); m4.compose(p, q, s); body.setMatrixAt(i, m4); body.setColorAt(i, c.set(pick(PAINT)));
    p.set(h.x, h.h, h.z); s.set(HW + .3, 2.6, HD + .6); m4.compose(p, q, s); roof.setMatrixAt(i, m4);
    p.set(h.x + HW / 2 - .1, h.h + 1.1, h.z); m4.compose(p, q, s.set(1, 1, 1)); chimney.setMatrixAt(i, m4);
  });
  [body, roof, chimney].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); });

  /* trees: along the Common, by the ride, and here and there in back gardens */
  const trees: [number, number, number][] = [];
  for (let xx = COMMON.x0 + 4; xx < COMMON.x1; xx += rr(9, 14)) { trees.push([xx, COMMON.z0 + 2, rr(.9, 1.3)]); if (rnd() < .5) trees.push([xx, COMMON.z0 + rr(10, 30), rr(.9, 1.4)]); }
  for (let i = 0; i < 700; i++) {
    const xx = rr(GROUND.x0, GROUND.x1), z = rr(GROUND.z0, GROUND.z1);
    if (!onLand(xx, z, 4) || nearRoad(xx, z, 7)) continue;
    const zz = z - STREET_Z(z); if (zz > 2 && zz < 24 && free(xx, z) && rnd() < .75) continue; // mostly not inside a house row
    trees.push([xx, z, rr(.7, 1.2)]);
  }
  for (let d = 30; d < LENGTH; d += rr(18, 30)) {
    const a = pointAt(d), b = pointAt(Math.min(LENGTH, d + 1)), tx = b.x - a.x, tz = b.z - a.z, n = Math.hypot(tx, tz) || 1;
    const sd = rnd() < .5 ? 1 : -1, xx = a.x - tz / n * sd * 8.5, z = a.z + tx / n * sd * 8.5;
    if (onLand(xx, z, 2)) trees.push([xx, z, rr(.9, 1.2)]);
  }
  const crownGeo = (() => {
    resetSeed(5);
    const pos: number[] = [];
    [[0, 4.4, 0, 2.4], [1.4, 3.8, .5, 1.8], [-1.3, 4, -.6, 1.9], [.2, 5.6, -.3, 1.7]].forEach(([x, y, z, r]) => {
      const b = new THREE.IcosahedronGeometry(r, 1).toNonIndexed();
      const ps = b.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ps.count; i++) { const k = .88 + rnd() * .24; pos.push(ps.getX(i) * k + x, ps.getY(i) * k * .85 + y, ps.getZ(i) * k + z); }
    });
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); merged.computeVertexNormals();
    return merged;
  })();
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ roughness: .9 }), trees.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .3, 3.6, 7).translate(0, 1.8, 0), M.trunk, trees.length);
  const greens = ['#4c7a37', '#5a8840', '#3f6d31', '#6a9147', '#577d3b'].map(x => col(x));
  trees.forEach(([xx, z, k], i) => {
    q.setFromEuler(e.set(0, rnd() * 6, 0)); p.set(xx, 0, z); s.setScalar(k); m4.compose(p, q, s);
    crown.setMatrixAt(i, m4); trunk.setMatrixAt(i, m4); crown.setColorAt(i, pick(greens));
  });
  crown.castShadow = trunk.castShadow = true; crown.receiveShadow = true;
  g.add(crown, trunk);

  /* Victorian street lamps along the ride (they light up in the evening) */
  const lamps: THREE.Vector3[] = [];
  for (let d = 8; d < LENGTH; d += 16) {
    const a = pointAt(d), b = pointAt(Math.min(LENGTH, d + 1)), tx = b.x - a.x, tz = b.z - a.z, n = Math.hypot(tx, tz) || 1;
    const sd = (Math.floor(d / 16) % 2) ? 1 : -1;
    lamps.push(new THREE.Vector3(a.x - tz / n * sd * 6, 0, a.z + tx / n * sd * 6));
  }
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .14, 4.6, 6).translate(0, 2.3, 0), M.black, lamps.length);
  const head = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .6, .5).translate(0, 4.85, 0), M.lamp, lamps.length);
  lamps.forEach((l, i) => { m4.makeTranslation(l.x, 0, l.z); post.setMatrixAt(i, m4); head.setMatrixAt(i, m4); });
  post.castShadow = true;
  g.add(post, head);

  /* lit windows for the night: a warm dot on most houses */
  const lp: number[] = [];
  houses.forEach(h => { if (rnd() < .6) lp.push(h.x + rr(-1.5, 1.5), rr(1.6, h.h - 1), h.z + Math.cos(h.face) * (HD / 2 + .05)); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lights = new THREE.Points(lg, new THREE.PointsMaterial({ color: new THREE.Color(3, 2, 1), size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  g.add(lights);

  return { group: g, lights, count: houses.length };
}
