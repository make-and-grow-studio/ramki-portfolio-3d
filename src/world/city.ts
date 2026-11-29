/*
 * The city fabric: a painted ground map (fields, the concentric streets, roads),
 * instanced houses packed between the streets, trees, and warm window lights for the night.
 */
import * as THREE from 'three';
import { GANDHI, JUNCTION, MAHAL, PARANKUNDRAM, RAIL_X, RIVER, STREETS, TEMPLE, TEPPAKULAM, YANAIMALAI } from './layout';
import { M, col, pick, photoTexture, resetSeed, rnd, rr } from './kit';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LENGTH, pointAt } from '../journey/route';

export const WORLD = 1500; // ground size
const PX = 2048 / WORLD;   // ground texture pixels per world unit
const toPx = (v: number) => (v + WORLD / 2) * PX;

/* ---------- ground map ---------- */
function groundTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 2048;
  const x = c.getContext('2d')!;
  resetSeed(3);
  x.fillStyle = '#9db06c'; x.fillRect(0, 0, 2048, 2048);
  // patchwork of paddy fields, fallow land and groves
  const fields = ['#8fae5c', '#a9bb6a', '#b9b37a', '#7fa258', '#c4b98a', '#93ab66', '#6f9650'];
  for (let i = 0; i < 2600; i++) {
    const fx = rnd() * 2048, fy = rnd() * 2048, w = rr(14, 60), h = rr(14, 60);
    x.save(); x.translate(fx, fy); x.rotate(rr(-.2, .2));
    x.fillStyle = pick(fields); x.fillRect(-w / 2, -h / 2, w, h);
    x.strokeStyle = 'rgba(90,80,50,.25)'; x.lineWidth = 1; x.strokeRect(-w / 2, -h / 2, w, h);
    x.restore();
  }
  // built-up city: dusty beige, square-ish around the temple
  const city = (cx: number, cz: number, r: number, a = 1) => {
    const gr = x.createRadialGradient(toPx(cx), toPx(cz), r * PX * .55, toPx(cx), toPx(cz), r * PX);
    gr.addColorStop(0, `rgba(205,190,160,${a})`); gr.addColorStop(1, 'rgba(205,190,160,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 2048, 2048);
  };
  city(0, 0, 175); city(TEPPAKULAM.x, TEPPAKULAM.z, 60, .8); city(GANDHI.x, GANDHI.z - 10, 70, .7); city(JUNCTION.x, JUNCTION.z, 60, .8);
  // roads: the concentric streets
  x.strokeStyle = '#9b9283'; x.lineCap = 'square';
  STREETS.forEach((s, i) => {
    x.lineWidth = (i === 4 ? 4.2 : 3.2) * PX;
    x.strokeRect(toPx(-s.half), toPx(-s.half), s.half * 2 * PX, s.half * 2 * PX);
  });
  // main roads out to the landmarks
  x.lineWidth = 3.4 * PX;
  const road = (pts: [number, number][]) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(toPx(a), toPx(b)) : x.moveTo(toPx(a), toPx(b))); x.stroke(); };
  road([[0, 68], [0, 120], [-60, 150], [PARANKUNDRAM.x + 10, PARANKUNDRAM.z - 46]]);
  road([[68, 0], [TEPPAKULAM.x - 26, TEPPAKULAM.z], [TEPPAKULAM.x + 60, TEPPAKULAM.z]]);
  road([[-68, 0], [JUNCTION.x + 4, JUNCTION.z]]);
  road([[-18, -68], [-18, RIVER.z - 30], [GANDHI.x - 20, GANDHI.z + 10]]);
  road([[58, -68], [58, RIVER.z - 20], [YANAIMALAI.x - 60, YANAIMALAI.z + 40], [400, -500]]);
  road([[54, 54], [MAHAL.x - 10, MAHAL.z]]);
  road([[0, -68], [0, -90]]);
  // Ramki's road: footpath edges, then asphalt
  const ride = (w: number, c: string) => { x.strokeStyle = c; x.lineWidth = w * PX; x.lineJoin = 'round'; x.beginPath(); ROAD.forEach((p, i) => i ? x.lineTo(toPx(p.x), toPx(p.z)) : x.moveTo(toPx(p.x), toPx(p.z))); x.stroke(); };
  ride(11, '#c9bfae'); ride(7.5, '#5b5853'); x.setLineDash([2 * PX, 3 * PX]); ride(.25, '#e9e2d2'); x.setLineDash([]);
  // temple surroundings paved
  x.fillStyle = '#cbbfa7'; x.fillRect(toPx(-TEMPLE.w / 2 - 4), toPx(-TEMPLE.d / 2 - 4), (TEMPLE.w + 8) * PX, (TEMPLE.d + 8) * PX);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildGround() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, WORLD), new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  return ground;
}

/* ---------- Ramki's road, sampled every 2 units and bucketed for quick lookups ---------- */
const ROAD: THREE.Vector3[] = [];
for (let d = 0; d <= LENGTH; d += 2) ROAD.push(pointAt(d));
const BUCKET = new Map<string, THREE.Vector3[]>();
ROAD.forEach(p => { const k = `${Math.floor(p.x / 12)},${Math.floor(p.z / 12)}`; (BUCKET.get(k) ?? BUCKET.set(k, []).get(k)!).push(p); });
function nearRoad(x: number, z: number, r: number) {
  const bx = Math.floor(x / 12), bz = Math.floor(z / 12);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const p of BUCKET.get(`${bx + i},${bz + j}`) ?? []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true;
  }
  return false;
}

/* ---------- where houses may go ---------- */
function free(x: number, z: number) {
  if (nearRoad(x, z, 6.8)) return false;
  const ring = Math.max(Math.abs(x), Math.abs(z));
  if (Math.abs(x) < TEMPLE.w / 2 + 6 && Math.abs(z) < TEMPLE.d / 2 + 7) return false;
  for (const s of STREETS) if (Math.abs(ring - s.half) < 2.4) return false;
  if (Math.abs(z - RIVER.z) < RIVER.width / 2 + 4) return false;
  if (Math.abs(x - RAIL_X) < 9) return false;
  if (Math.abs(x) < 2.6 && ring < 120) return false;             // north–south road
  if (Math.abs(z) < 2.6 && ring > 66) return false;              // east–west roads
  const near = (p: { x: number; z: number }, r: number) => Math.hypot(x - p.x, z - p.z) < r;
  if (near(MAHAL, 22) || near(GANDHI, 30) || near(JUNCTION, 18)) return false;
  if (Math.abs(x - TEPPAKULAM.x) < TEPPAKULAM.half + 5 && Math.abs(z - TEPPAKULAM.z) < TEPPAKULAM.half + 5) return false;
  if (near(PARANKUNDRAM, 48) || near(YANAIMALAI, 40)) return false;
  return true;
}

/* density: packed in the old city, thinning out towards the fields */
function density(x: number, z: number) {
  const d = Math.max(Math.abs(x), Math.abs(z));
  let k = d < 68 ? .92 : d < 120 ? .7 : d < 175 ? .35 * (1 - (d - 120) / 55) : 0;
  const sub = (p: { x: number; z: number }, r: number, a: number) => { const q = Math.hypot(x - p.x, z - p.z); if (q < r) k = Math.max(k, a * (1 - q / r)); };
  sub(TEPPAKULAM, 75, .7); sub({ x: GANDHI.x, z: GANDHI.z - 10 }, 80, .6); sub(JUNCTION, 50, .7);
  return k;
}

const HOUSE = ['#f4efe4', '#efe2c6', '#f3e7b3', '#d9e6ee', '#f0d2c4', '#e8dcc8', '#f7f3ea', '#cfe0cf', '#e6c9a8', '#f2ead9', '#dfe9e1', '#f1dccd'];

/*
 * House facade: three floors tall, drawn white so each house's own colour tints it.
 * Ground floor: a shop shutter or a door; upper floors: windows with sunshades (chajjas).
 */
function facadeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384;
  const x = c.getContext('2d')!;
  resetSeed(77);
  x.fillStyle = '#f6f3ee'; x.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(90,70,50,${rnd() * .05})`; x.fillRect(rnd() * 256, rnd() * 384, 2 + rnd() * 5, 2 + rnd() * 9); }
  const floor = (top: number, ground: boolean) => {
    // floor band and chajja shadow
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, top, 256, 4);
    if (ground) {
      x.fillStyle = '#6d6f70'; x.fillRect(18, top + 40, 120, 84);                  // rolling shutter
      for (let y = top + 42; y < top + 124; y += 5) { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(18, y, 120, 1.5); }
      x.fillStyle = '#3a3027'; x.fillRect(170, top + 52, 58, 72);                 // door
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(10, top + 30, 236, 10);         // awning shadow
      x.fillStyle = '#b44d3a'; x.fillRect(10, top + 24, 236, 8);                  // painted signboard band
    } else {
      [36, 148].forEach(wx => {
        x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(wx - 10, top + 26, 92, 9);     // chajja shadow
        x.fillStyle = '#d9d3c8'; x.fillRect(wx - 12, top + 20, 96, 8);            // chajja
        x.fillStyle = '#2b3a44'; x.fillRect(wx, top + 36, 72, 64);                // glass
        x.fillStyle = '#4d7a6c'; x.fillRect(wx, top + 36, 14, 64); x.fillRect(wx + 58, top + 36, 14, 64); // shutters
        x.strokeStyle = '#f1ede6'; x.lineWidth = 4; x.strokeRect(wx, top + 36, 72, 64);
        x.fillStyle = '#e5e0d6'; x.fillRect(wx - 4, top + 100, 80, 6);           // sill
        for (let g = wx + 8; g < wx + 70; g += 9) { x.fillStyle = 'rgba(30,30,30,.55)'; x.fillRect(g, top + 38, 2, 60); } // grille
      });
    }
  };
  floor(256, true); floor(128, false); floor(0, false);
  x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, 256, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* box with its side faces mapped to `floors` of the facade texture */
function houseGeo(floors: number) {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (const f of [0, 1, 4, 5]) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setY(i, uv.getY(i) * floors / 3); }
  return g;
}

/* a leafy crown: a few soft blobs merged together */
function crownGeo() {
  resetSeed(5);
  const parts = [[0, 2.7, 0, 1.5], [.9, 2.3, .3, 1.1], [-.8, 2.4, -.4, 1.15], [.1, 3.4, -.2, 1.05]].map(([x, y, z, r]) => {
    const b = new THREE.IcosahedronGeometry(r, 1);
    const p = b.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const k = .85 + rnd() * .3; p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * .85 + y, p.getZ(i) * k + z); }
    return b;
  });
  const g = mergeGeometries(parts.map(b => b.toNonIndexed()))!; g.computeVertexNormals();
  return g;
}

/* coconut palm crown: drooping fronds around the top of the trunk */
function palmCrownGeo() {
  const fronds: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.PlaneGeometry(.55, 2.6, 1, 6).translate(0, 1.3, 0);
    const p = f.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < p.count; v++) { const y = p.getY(v); p.setZ(v, -y * y * .16); p.setX(v, p.getX(v) * (1 - y / 3)); }
    f.rotateX(-Math.PI / 2 + .55).rotateY(i / 9 * Math.PI * 2 + (i % 2) * .2);
    fronds.push(f);
  }
  const g = mergeGeometries(fronds)!; g.computeVertexNormals();
  return g;
}

export function buildCity() {
  resetSeed(42);
  const g = new THREE.Group();
  const spots: { x: number; z: number; w: number; d: number; f: number; r: number }[] = [];
  const step = 3.3;
  for (let x = -230; x <= 300; x += step) for (let z = -260; z <= 230; z += step) {
    const px = x + rr(-.5, .5), pz = z + rr(-.5, .5);
    if (rnd() > density(px, pz) || !free(px, pz)) continue;
    const old = Math.max(Math.abs(px), Math.abs(pz)) < 70;
    const f = old ? 1 + Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * 2);
    spots.push({ x: px, z: pz, w: rr(2.4, 3.2), d: rr(2.4, 3.2), f, r: Math.floor(rnd() * 4) * Math.PI / 2 });
  }
  const facade = new THREE.MeshStandardMaterial({ map: facadeTexture(), roughness: .92 });
  const roof = new THREE.MeshStandardMaterial({ color: '#d3cbbd', roughness: 1 });
  const FH = 1.3;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  const c = new THREE.Color();
  /* Two- and three-storey houses wear the Flow photo facades (a shop, a white house, a blue house);
     sheds and one-storey houses keep the painted facade. Photo houses get only a light tint. */
  const PHOTO = ['img/tex/house-shop.webp', 'img/tex/house-blue.webp', 'img/tex/house-white.webp']
    .map(u => new THREE.MeshStandardMaterial({ map: photoTexture(u), roughness: .95 }));
  const LIGHT = ['#ffffff', '#fbf7ef', '#f2f5f8', '#fbf1ec', '#f1f6ef', '#f7f2e4'];
  const fullGeo = houseGeo(3); // texture covers the whole wall
  const groups: { geo: THREE.BufferGeometry; mat: THREE.Material; list: typeof spots; tint: string[] }[] = [
    { geo: houseGeo(1), mat: facade, list: spots.filter(h => h.f === 1), tint: HOUSE },
    ...PHOTO.map((mat, k) => ({ geo: fullGeo, mat, list: spots.filter((h, i) => h.f > 1 && i % 3 === k && !(k === 0 && h.f === 3)), tint: LIGHT })),
  ];
  // three-storey houses that drew the shop facade go to the blue house instead (the shop is a two-storey picture)
  groups[2].list.push(...spots.filter((h, i) => h.f === 3 && i % 3 === 0));
  groups.forEach(({ geo, mat, list, tint }) => {
    const mesh = new THREE.InstancedMesh(geo, [mat, mat, roof, roof, mat, mat], list.length);
    list.forEach((h, i) => {
      const ht = h.f === 1 ? FH + .2 : h.f === 2 ? 2 * FH + .45 : 3 * FH + .3;
      q.setFromEuler(e.set(0, h.r, 0)); p.set(h.x, 0, h.z); s.set(h.w, ht, h.d); m4.compose(p, q, s);
      mesh.setMatrixAt(i, m4); mesh.setColorAt(i, c.set(pick(tint)));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  });

  /* rooftops: black water tanks and stair heads, as on every Madurai terrace */
  const tanks = spots.filter(() => rnd() < .42), stairs = spots.filter(() => rnd() < .2);
  const tankM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.34, .34, .62, 12).translate(0, .31, 0), new THREE.MeshStandardMaterial({ color: '#1d1e1f', roughness: .5 }), tanks.length);
  tanks.forEach((h, i) => { p.set(h.x + rr(-.6, .6), h.f * FH + .2, h.z + rr(-.6, .6)); m4.compose(p, q.identity(), s.set(1, 1, 1)); tankM.setMatrixAt(i, m4); });
  const stairM = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, .95, .9).translate(0, .47, 0), roof, stairs.length);
  stairs.forEach((h, i) => { p.set(h.x - h.w * .25, h.f * FH + .2, h.z - h.d * .25); m4.compose(p, q.identity(), s.set(1, 1, 1)); stairM.setMatrixAt(i, m4); });
  tankM.castShadow = stairM.castShadow = true;
  g.add(tankM, stairM);

  /* trees: soft neem and banyan crowns */
  const treeSpots: [number, number, number][] = [];
  for (let i = 0; i < 2400; i++) {
    const x = rr(-560, 560), z = rr(-560, 420);
    const d = Math.max(Math.abs(x), Math.abs(z));
    if (d < 70 && rnd() < .8) continue;
    if (nearRoad(x, z, 5.5)) continue;
    if (!free(x, z) && d < 175) continue;
    if (Math.abs(z - RIVER.z) < RIVER.width / 2 + 1) continue;
    treeSpots.push([x, z, rr(.75, 1.4)]);
  }
  // a line of trees along both sides of Ramki's road, like an avenue
  for (let d = 10; d < LENGTH; d += rr(9, 16)) {
    const a = pointAt(d), b = pointAt(Math.min(LENGTH, d + 1));
    const tx = b.x - a.x, tz = b.z - a.z, n = Math.hypot(tx, tz) || 1;
    const side = rnd() < .5 ? 1 : -1;
    const x = a.x - tz / n * side * 7.6, z = a.z + tx / n * side * 7.6;
    if (Math.abs(z - RIVER.z) < RIVER.width / 2 + 4) continue;
    treeSpots.push([x, z, rr(.8, 1.1)]);
  }
  const crown = new THREE.InstancedMesh(crownGeo(), new THREE.MeshStandardMaterial({ roughness: .85 }), treeSpots.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .2, 2.4, 7).translate(0, 1.2, 0), M.trunk, treeSpots.length);
  const greens = ['#4d7f36', '#5b8c3d', '#3f7030', '#6b9446', '#557f3a'].map(x => col(x));
  treeSpots.forEach(([x, z, k], i) => {
    q.setFromEuler(e.set(0, rnd() * 6, 0)); p.set(x, 0, z); s.setScalar(k); m4.compose(p, q, s);
    crown.setMatrixAt(i, m4); trunk.setMatrixAt(i, m4); crown.setColorAt(i, pick(greens));
  });
  crown.castShadow = trunk.castShadow = true; crown.receiveShadow = true;
  g.add(crown, trunk);

  /* coconut palms: in the fields, by the river and here and there in the city */
  const palmSpots: [number, number, number, number][] = [];
  for (let i = 0; i < 900; i++) {
    const x = rr(-420, 420), z = rr(-420, 340);
    if (nearRoad(x, z, 5.5) || (!free(x, z) && Math.max(Math.abs(x), Math.abs(z)) < 175)) continue;
    if (Math.abs(z - RIVER.z) < RIVER.width / 2 + 1) continue;
    palmSpots.push([x, z, rr(4.2, 6.5), rr(-.12, .12)]);
  }
  const pTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .17, 1, 6).translate(0, .5, 0), M.trunk, palmSpots.length);
  const pCrown = new THREE.InstancedMesh(palmCrownGeo(), new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: .8, side: THREE.DoubleSide }), palmSpots.length);
  palmSpots.forEach(([x, z, h, lean], i) => {
    q.setFromEuler(e.set(lean, rnd() * 6, lean * .5)); p.set(x, 0, z);
    m4.compose(p, q, s.set(1, h, 1)); pTrunk.setMatrixAt(i, m4);
    const top = new THREE.Vector3(0, h, 0).applyQuaternion(q).add(p);
    m4.compose(top, q, s.set(1, 1, 1)); pCrown.setMatrixAt(i, m4);
  });
  pTrunk.castShadow = pCrown.castShadow = true;
  g.add(pTrunk, pCrown);

  /* window lights for the night: a warm dot on most houses */
  const lp: number[] = [];
  spots.forEach(h => { if (rnd() < .7) lp.push(h.x + rr(-.6, .6), h.f * FH * rr(.4, .9), h.z + rr(-.6, .6)); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lights = new THREE.Points(lg, new THREE.PointsMaterial({ color: new THREE.Color(3, 2, 1), size: 2.5, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  g.add(lights);

  return { group: g, lights };
}
