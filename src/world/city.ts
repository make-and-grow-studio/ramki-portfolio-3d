/*
 * The city fabric: a painted ground map (fields, the concentric streets, roads),
 * instanced houses packed between the streets, trees, and warm window lights for the night.
 */
import * as THREE from 'three';
import { GANDHI, JUNCTION, MAHAL, PARANKUNDRAM, RAIL_X, RIVER, STREETS, TEMPLE, TEPPAKULAM, YANAIMALAI } from './layout';
import { M, col, pick, resetSeed, rnd, rr } from './kit';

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

/* ---------- where houses may go ---------- */
function free(x: number, z: number) {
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

const HOUSE = ['#f4efe4', '#efe2c6', '#f3e7b3', '#d9e6ee', '#f0d2c4', '#e8dcc8', '#f7f3ea', '#cfe0cf', '#e6c9a8', '#f2ead9'];

export function buildCity() {
  resetSeed(42);
  const g = new THREE.Group();
  const spots: { x: number; z: number; w: number; d: number; h: number }[] = [];
  const step = 3.3;
  for (let x = -230; x <= 300; x += step) for (let z = -260; z <= 230; z += step) {
    const px = x + rr(-.5, .5), pz = z + rr(-.5, .5);
    if (rnd() > density(px, pz) || !free(px, pz)) continue;
    const old = Math.max(Math.abs(px), Math.abs(pz)) < 70;
    spots.push({ x: px, z: pz, w: rr(2.2, 3.1), d: rr(2.2, 3.1), h: old ? rr(1.6, 4.6) : rr(1.2, 3.2) });
  }
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const houses = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: .9 }), spots.length);
  const parapet = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: .9 }), spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const c = new THREE.Color();
  spots.forEach((h, i) => {
    p.set(h.x, 0, h.z); s.set(h.w, h.h, h.d); m4.compose(p, q, s); houses.setMatrixAt(i, m4);
    houses.setColorAt(i, c.set(pick(HOUSE)));
    p.set(h.x, h.h, h.z); s.set(h.w * .96, .25, h.d * .96); m4.compose(p, q, s); parapet.setMatrixAt(i, m4);
    parapet.setColorAt(i, rnd() < .1 ? c.set('#c0684a') : c.set(pick(['#e4ddd0', '#d9d2c3', '#ece6da'])));
  });
  houses.castShadow = houses.receiveShadow = true; parapet.receiveShadow = true;
  g.add(houses, parapet);

  /* trees: neem and banyan canopies in the fields and between houses */
  const treeSpots: [number, number, number][] = [];
  for (let i = 0; i < 2600; i++) {
    const x = rr(-560, 560), z = rr(-560, 420);
    const d = Math.max(Math.abs(x), Math.abs(z));
    if (d < 70 && rnd() < .85) continue;
    if (!free(x, z) && d < 175) continue;
    if (Math.abs(z - RIVER.z) < RIVER.width / 2 + 1) continue;
    treeSpots.push([x, z, rr(.8, 1.6)]);
  }
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0).translate(0, 2.6, 0), M.leaf, treeSpots.length);
  const greens = ['#4f8a3a', '#5f9640', '#3f7a34', '#6b9a48'].map(x => col(x));
  treeSpots.forEach(([x, z, k], i) => { p.set(x, 0, z); s.setScalar(k); m4.compose(p, q, s); crown.setMatrixAt(i, m4); crown.setColorAt(i, pick(greens)); });
  crown.castShadow = true;
  g.add(crown);

  /* window lights for the night: one warm dot above most houses */
  const lp: number[] = [];
  spots.forEach(h => { if (rnd() < .7) lp.push(h.x + rr(-.6, .6), h.h + .6, h.z + rr(-.6, .6)); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lights = new THREE.Points(lg, new THREE.PointsMaterial({ color: '#ffc477', size: 2.5, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  g.add(lights);

  return { group: g, lights };
}
