/*
 * Madurai's other landmarks, each a small builder that returns a Group placed on the map.
 */
import * as THREE from 'three';
import { BRIDGES, GANDHI, JUNCTION, MAHAL, PARANKUNDRAM, RAIL_X, RIVER, TEPPAKULAM, YANAIMALAI } from './layout';
import { M, archTexture, kalasamGeo, rr, resetSeed, stationTexture } from './kit';
import { buildGopuram, buildVimana } from './gopuram';

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  return m;
};
const M4 = new THREE.Matrix4();

/* ================= Vandiyur Mariamman Teppakulam ================= */
export function buildTeppakulam() {
  const g = new THREE.Group(); g.position.set(TEPPAKULAM.x, 3.4, TEPPAKULAM.z);
  const h = TEPPAKULAM.half;
  // the tank sits in a raised granite embankment (the ground plane would hide a sunken one)
  [[0, -h - 1.4, h * 2 + 5, 2.4], [0, h + 1.4, h * 2 + 5, 2.4], [-h - 1.4, 0, 2.4, h * 2], [h + 1.4, 0, 2.4, h * 2]].forEach(([x, z, a, b]) => {
    g.add(mesh(new THREE.BoxGeometry(a, 3.6, b), M.granite, x, -1.6, z));
  });
  g.add(mesh(new THREE.BoxGeometry(h * 2, .4, h * 2), M.stoneDark, 0, -3.2, 0));
  // stepped ghats on all four sides, going down to the water
  for (let s = 0; s < 7; s++) {
    const half = h - s * 1.1, y = -s * .45;
    [[0, -half, half * 2, 1.1], [0, half, half * 2, 1.1], [-half, 0, 1.1, half * 2], [half, 0, 1.1, half * 2]].forEach(([x, z, a, b]) => {
      g.add(mesh(new THREE.BoxGeometry(a, .45, b), s % 2 ? M.stone : M.stoneDark, x, y, z));
    });
  }
  const water = mesh(new THREE.PlaneGeometry(h * 2 - 8, h * 2 - 8), M.water, 0, -2.5, 0, false);
  water.rotation.x = -Math.PI / 2; water.receiveShadow = true; g.add(water);
  // parapet with small pavilions at the corners
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const p = new THREE.Group(); p.position.set(sx * (h + 1.4), .2, sz * (h + 1.4)); g.add(p);
    p.add(mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), M.cream, 0, 1.1, 0));
    const roof = mesh(new THREE.ConeGeometry(1.5, 1.6, 4), M.ochre, 0, 3, 0); roof.rotation.y = Math.PI / 4; p.add(roof);
  });
  // central island: garden, mandapam and its vimana
  g.add(mesh(new THREE.BoxGeometry(14, 3, 14), M.stone, 0, -1.4, 0));
  const lawn = mesh(new THREE.BoxGeometry(13.4, .2, 13.4), M.lawn, 0, .2, 0); g.add(lawn);
  g.add(mesh(new THREE.BoxGeometry(5.4, 2.6, 5.4), M.white, 0, 1.6, 0));
  g.add(mesh(new THREE.BoxGeometry(6, .3, 6), M.cream, 0, 3, 0));
  const v = buildGopuram({ w: 3.4, d: 3.4, tiers: 4, tierH: .9, plinthH: .2, variant: 2, top: .5 });
  v.position.y = 3.1; g.add(v);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const t = buildVimana(.45); t.position.set(sx * 5, .3, sz * 5); g.add(t);
  });
  // coconut palms on the island
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, r = 4.6 + (i % 2) * 1.1;
    g.add(palm(Math.cos(a) * r, .3, Math.sin(a) * r, 3.6 + (i % 3) * .5));
  }
  return g;
}

/* A simple coconut palm: thin trunk and a cluster of drooping fronds. */
const frond = new THREE.ConeGeometry(.35, 2.2, 3).rotateX(Math.PI / 2).translate(0, 0, 1.1);
const trunkGeo = new THREE.CylinderGeometry(.09, .14, 1, 5).translate(0, .5, 0);
export function palm(x: number, y: number, z: number, h: number) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  const t = mesh(trunkGeo, M.trunk); t.scale.y = h; t.rotation.z = rr(-.15, .15); p.add(t);
  for (let i = 0; i < 7; i++) {
    const f = mesh(frond, M.leaf, 0, h, 0); f.rotation.set(.45, i / 7 * Math.PI * 2, 0, 'YXZ'); p.add(f);
  }
  return p;
}

/* ================= Thirumalai Nayakkar Mahal ================= */
export function buildMahal() {
  const g = new THREE.Group(); g.position.set(MAHAL.x, 0, MAHAL.z);
  g.add(mesh(new THREE.BoxGeometry(30, .4, 22), M.roofLight, 0, .2, 0));
  // courtyard arcade of giant white columns
  const colGeo = new THREE.CylinderGeometry(.55, .6, 6, 12);
  const cols = new THREE.InstancedMesh(colGeo, M.white, 80); let n = 0;
  const put = (x: number, z: number) => { M4.makeTranslation(x, 3.4, z); cols.setMatrixAt(n++, M4); };
  for (let i = 0; i < 12; i++) { const x = -13 + i * 26 / 11; put(x, -9); put(x, 9); put(x, -7); }
  for (let i = 1; i < 7; i++) { const z = -9 + i * 18 / 7; put(-13, z); put(13, z); }
  cols.count = n; cols.castShadow = true; g.add(cols);
  // arcade roofs with arched beams
  const arch = new THREE.MeshStandardMaterial({ map: archTexture('#f3ede1', '#d8cbb0'), roughness: .8 });
  arch.map!.repeat.set(6, 1);
  [[0, -8, 28, 3], [0, 9, 28, 1.6], [-13, 0, 1.6, 18], [13, 0, 1.6, 18]].forEach(([x, z, a, b]) => {
    g.add(mesh(new THREE.BoxGeometry(a, 1.4, b), arch, x, 7.1, z));
    g.add(mesh(new THREE.BoxGeometry(a + .3, .3, b + .3), M.cream, x, 7.9, z));
  });
  // Swargavilasam: the great domed hall on the north side
  g.add(mesh(new THREE.BoxGeometry(12, 4, 7), M.white, 0, 10, -8));
  g.add(mesh(new THREE.CylinderGeometry(3.4, 3.6, 2, 16), M.cream, 0, 13, -8));
  g.add(mesh(new THREE.SphereGeometry(3.4, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.white, 0, 14, -8));
  const k = mesh(kalasamGeo, M.gold, 0, 17.2, -8); k.scale.setScalar(.9); g.add(k);
  [[-5, -10.5], [5, -10.5], [-5, -5.5], [5, -5.5]].forEach(([x, z]) => {
    g.add(mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.white, x, 12, z));
  });
  // courtyard lawn
  g.add(mesh(new THREE.BoxGeometry(22, .1, 12), M.lawn, 0, .45, 1.5));
  return g;
}

/* ================= Vaigai river with its bridges ================= */
export function buildRiver() {
  const g = new THREE.Group();
  const len = RIVER.x1 - RIVER.x0;
  // sandy riverbed and a narrow winding channel of water
  const bed = mesh(new THREE.PlaneGeometry(len, RIVER.width, 80, 1), M.sand, 0, .03, RIVER.z, false);
  bed.rotation.x = -Math.PI / 2; bed.receiveShadow = true; g.add(bed);
  const shape = new THREE.Shape();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 120; i++) { const x = RIVER.x0 + len * i / 120; pts.push(new THREE.Vector2(x, Math.sin(x * .035) * 4.5 + Math.sin(x * .011) * 2)); }
  shape.moveTo(pts[0].x, pts[0].y - 2.4);
  pts.forEach(p => shape.lineTo(p.x, p.y - 2.4));
  [...pts].reverse().forEach(p => shape.lineTo(p.x, p.y + 2.4));
  const ch = mesh(new THREE.ShapeGeometry(shape), M.water, 0, .1, RIVER.z, false);
  ch.rotation.x = -Math.PI / 2; ch.scale.y = -1; g.add(ch);
  // green embankments
  [-1, 1].forEach(s => g.add(mesh(new THREE.BoxGeometry(len, .8, 2.2), M.lawn, 0, .4, RIVER.z + s * (RIVER.width / 2 + 1.1))));
  // bridges: deck on arches
  BRIDGES.forEach((b, bi) => {
    const deckLen = RIVER.width + 8;
    g.add(mesh(new THREE.BoxGeometry(7, .7, deckLen), bi ? M.roofLight : M.stone, b.x, 3.2, RIVER.z));
    [-1, 1].forEach(s => g.add(mesh(new THREE.BoxGeometry(.3, .7, deckLen), M.cream, b.x + s * 3.4, 3.9, RIVER.z)));
    const spans = 5, sp = RIVER.width / spans;
    for (let i = 0; i < spans; i++) {
      const z = RIVER.z - RIVER.width / 2 + sp * (i + .5);
      const a = mesh(new THREE.TorusGeometry(sp / 2, .45, 6, 14, Math.PI).rotateY(Math.PI / 2), M.stone, b.x, .2, z);
      a.scale.set(1, 1.2, 1); g.add(a);
      if (i) g.add(mesh(new THREE.BoxGeometry(6.6, 3, .9), M.stone, b.x, 1.5, RIVER.z - RIVER.width / 2 + sp * i));
    }
  });
  return g;
}

/* ================= Gandhi Memorial Museum (Tamukkam Palace) ================= */
export function buildGandhi() {
  const g = new THREE.Group(); g.position.set(GANDHI.x, 0, GANDHI.z);
  g.add(mesh(new THREE.BoxGeometry(44, .3, 30), M.lawn, 0, .15, 0));
  const facade = new THREE.MeshStandardMaterial({ map: archTexture('#f4efe4', '#5b4d3f'), roughness: .85 });
  facade.map!.repeat.set(5, 2);
  g.add(mesh(new THREE.BoxGeometry(22, 7, 10), facade, 0, 3.8, 0));
  g.add(mesh(new THREE.BoxGeometry(23, .5, 11), M.cream, 0, 7.5, 0));
  g.add(mesh(new THREE.BoxGeometry(7, 3, 6), facade, 0, 9.2, 0));
  g.add(mesh(new THREE.BoxGeometry(7.6, .4, 6.6), M.cream, 0, 10.9, 0));
  // front path and garden trees
  g.add(mesh(new THREE.BoxGeometry(3, .32, 12), M.sand, 0, .2, 11));
  for (let i = 0; i < 8; i++) g.add(tree(-18 + i * 5.1, 12 + (i % 2) * 2));
  return g;
}

const canopy = new THREE.IcosahedronGeometry(1.6, 0);
export function tree(x: number, z: number, s = 1) {
  const t = new THREE.Group(); t.position.set(x, 0, z);
  const tr = mesh(trunkGeo, M.trunk); tr.scale.set(s, 1.6 * s, s); t.add(tr);
  const c = mesh(canopy, M.leaf, 0, 2.6 * s, 0); c.scale.setScalar(s); t.add(c);
  return t;
}

/* ================= Madurai Junction, rails and the train ================= */
export function buildJunction() {
  const g = new THREE.Group();
  const st = new THREE.Group(); st.position.set(JUNCTION.x, 0, JUNCTION.z); g.add(st);
  const brick = new THREE.MeshStandardMaterial({ map: stationTexture(), roughness: .85 });
  brick.map!.repeat.set(8, 1);
  st.add(mesh(new THREE.BoxGeometry(5, 4.2, 30), brick, 0, 2.1, 0));
  st.add(mesh(new THREE.BoxGeometry(5.6, .4, 30.6), M.cream, 0, 4.4, 0));
  // clock tower in the middle
  st.add(mesh(new THREE.BoxGeometry(3.4, 9, 3.4), brick, 0, 4.5, 0));
  const spire = mesh(new THREE.ConeGeometry(2.6, 2.4, 4), M.cream, 0, 10.2, 0); spire.rotation.y = Math.PI / 4; st.add(spire);
  const clock = mesh(new THREE.CircleGeometry(.9, 20), M.white, 1.75, 7.4, 0, false); clock.rotation.y = Math.PI / 2; st.add(clock);
  // platforms with canopies
  [-6, -11].forEach(dx => {
    g.add(mesh(new THREE.BoxGeometry(3, .6, 46), M.stone, RAIL_X + (dx === -6 ? 4 : -4), .3, JUNCTION.z));
    g.add(mesh(new THREE.BoxGeometry(3.4, .2, 40), M.roofLight, RAIL_X + (dx === -6 ? 4 : -4), 3.4, JUNCTION.z));
  });
  // two lines of track running north–south across the whole map
  [-1.4, 1.4].forEach(o => {
    [-.5, .5].forEach(r => g.add(mesh(new THREE.BoxGeometry(.14, .14, 820), M.rail, RAIL_X + o + r, .2, 0, false)));
  });
  // rail bridge over the Vaigai
  g.add(mesh(new THREE.BoxGeometry(6, .8, RIVER.width + 6), M.stoneDark, RAIL_X, 1.4, RIVER.z));
  return g;
}

/* The blue-and-cream express. Returns the group and a function that moves it along the line. */
export function buildTrain() {
  const g = new THREE.Group();
  const cars: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    const engine = i === 0;
    c.add(mesh(new THREE.BoxGeometry(2.2, 1.7, 6), engine ? M.trainBlue : M.trainCream, 0, 1.3, 0));
    c.add(mesh(new THREE.BoxGeometry(2.24, .55, 6.04), M.trainBlue, 0, 1.75, 0));
    c.add(mesh(new THREE.BoxGeometry(2.3, .2, 6.1), M.roofLight, 0, 2.2, 0));
    c.position.z = i * 6.4;
    g.add(c); cars.push(c);
  }
  g.position.x = RAIL_X + 1.4;
  const update = (t: number) => {
    // loops from the far south to the far north, pausing at the Junction
    const period = 70, k = (t % period) / period;
    const ease = k < .4 ? k / .4 * .5 : k < .55 ? .5 : .5 + (k - .55) / .45 * .5;
    g.position.z = 340 - ease * 700 + JUNCTION.z;
  };
  return { group: g, update };
}

/* ================= hills: Thiruparankundram, Yanaimalai, Alagar range ================= */
function rockGeo(r: number, detail: number, seedN: number, squash: [number, number, number]) {
  resetSeed(seedN);
  const geo = new THREE.IcosahedronGeometry(r, detail);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const cache = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    if (!cache.has(key)) cache.set(key, rr(.82, 1.12));
    const k = cache.get(key)!;
    p.setXYZ(i, p.getX(i) * k * squash[0], Math.max(-2, p.getY(i) * k * squash[1]), p.getZ(i) * k * squash[2]);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildHills() {
  const g = new THREE.Group();
  // Thiruparankundram: a rounded granite hill with the cave temple's gopuram at its foot
  const tp = mesh(rockGeo(30, 3, 21, [1.15, .95, 1]), M.rock, PARANKUNDRAM.x, -4, PARANKUNDRAM.z);
  g.add(tp);
  const shrub = mesh(rockGeo(31, 2, 22, [1.12, .55, 1.02]), M.leaf, PARANKUNDRAM.x, -4, PARANKUNDRAM.z, false);
  g.add(shrub);
  const tg = buildGopuram({ w: 6, d: 4.2, tiers: 7, tierH: 1, plinthH: 2.6, variant: 1 });
  tg.position.set(PARANKUNDRAM.x + 6, 0, PARANKUNDRAM.z - 40); g.add(tg);
  // the lamp on the summit, lit at night
  const lamp = mesh(new THREE.SphereGeometry(1.2, 10, 8), M.lamp, PARANKUNDRAM.x - 2, 25, PARANKUNDRAM.z - 4, false);
  g.add(lamp);
  const lampLight = new THREE.PointLight('#ffb35c', 0, 90, 1.6); lampLight.position.copy(lamp.position).add(new THREE.Vector3(0, 3, 0)); g.add(lampLight);
  // Yanaimalai: the long elephant-shaped rock, with its "head" to the west
  const yb = mesh(rockGeo(20, 3, 31, [3.6, .9, 1.1]), M.rock, YANAIMALAI.x, -3, YANAIMALAI.z);
  g.add(yb);
  const yh = mesh(rockGeo(14, 2, 32, [1.1, 1.15, 1]), M.rock, YANAIMALAI.x - 62, -2, YANAIMALAI.z + 2);
  g.add(yh);
  // Alagar hills: a distant blue-green range to the north-east
  const range = new THREE.MeshStandardMaterial({ color: '#7f9a86', roughness: 1, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const m = mesh(rockGeo(rr(50, 80), 2, 40 + i, [1.6, rr(.55, .9), 1]), range, -260 + i * 95, -10, -470 - rr(0, 60), false);
    g.add(m);
  }
  return { group: g, lamp, lampLight };
}

export { buildVimana };
