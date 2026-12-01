/*
 * Shared building kit for Portsmouth: seeded random numbers, painted canvas textures, materials,
 * small mesh helpers, and `mergeStatic`, which fuses everything that never moves into a few big
 * meshes so the city draws in a handful of calls (the key to a smooth frame rate).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ---------- seeded random, so the city looks the same on every visit ---------- */
let seed = 1337;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a: number, b: number) => a + (b - a) * rnd();
export const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
export const resetSeed = (s: number) => { seed = s; };
export const col = (h: string | number) => new THREE.Color(h);

/* ---------- canvas textures ---------- */
export function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const noise = (x: CanvasRenderingContext2D, w: number, h: number, n: number, a: number) => {
  for (let i = 0; i < n; i++) { const g = rnd() < .5 ? 0 : 255; x.fillStyle = `rgba(${g},${g},${g},${rnd() * a})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
};

/* red Victorian brick with pale mortar */
export const brickTexture = (base = '#9c4a35') => canvasTex(256, 256, x => {
  resetSeed(11);
  x.fillStyle = '#c9bba4'; x.fillRect(0, 0, 256, 256);
  const bw = 32, bh = 11;
  for (let row = 0; row < 256 / bh + 1; row++) for (let c = -1; c < 256 / bw + 1; c++) {
    const off = row % 2 ? bw / 2 : 0;
    const k = rr(-.12, .12); const b = new THREE.Color(base).offsetHSL(rr(-.02, .02), 0, k);
    x.fillStyle = `#${b.getHexString()}`; x.fillRect(c * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
  }
  noise(x, 256, 256, 3000, .08);
});

/* pale Portland stone, laid in courses (Guildhall, cathedral, forts) */
export const stoneTexture = (base = '#d9d2c2') => canvasTex(256, 256, x => {
  resetSeed(12);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(80,70,55,.22)'; x.lineWidth = 1.5;
  for (let y = 0; y < 256; y += 32) {
    x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke();
    for (let c = 0; c < 4; c++) { const cx = c * 64 + (y / 32 % 2 ? 32 : 0); x.beginPath(); x.moveTo(cx, y); x.lineTo(cx, y + 32); x.stroke(); }
  }
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(60,55,45,${rnd() * .08})`; x.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 30, 30 + rnd() * 80); } // weathering streaks
  noise(x, 256, 256, 2500, .06);
});

/* grey slate roof tiles */
export const slateTexture = () => canvasTex(128, 128, x => {
  resetSeed(13);
  x.fillStyle = '#4c5257'; x.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) for (let c = 0; c < 8; c++) {
    const g = 70 + rnd() * 25; x.fillStyle = `rgb(${g},${g + 4},${g + 8})`;
    x.fillRect(c * 16 + (y / 8 % 2 ? 8 : 0), y, 15, 7);
  }
});

/* terraced-house front: bay window downstairs, sash windows upstairs, front door, one bay wide.
   Drawn white-ish where paint goes, so each house's instance colour tints render vs brick. */
export function terraceTexture() {
  return canvasTex(256, 384, x => {
    resetSeed(21);
    // brick base (tinted per house, so keep it mid-tone)
    x.fillStyle = '#c8b6a6'; x.fillRect(0, 0, 256, 384);
    for (let y = 0; y < 384; y += 6) for (let c = 0; c < 9; c++) { x.fillStyle = `rgba(80,40,30,${.1 + rnd() * .12})`; x.fillRect(c * 30 + (y / 6 % 2 ? 15 : 0), y, 28, 5); }
    const win = (wx: number, wy: number, w: number, h: number) => {
      x.fillStyle = '#f2efe8'; x.fillRect(wx - 5, wy - 5, w + 10, h + 10);         // painted stone surround
      x.fillStyle = '#2a3238'; x.fillRect(wx, wy, w, h);                             // glass
      x.fillStyle = 'rgba(160,190,210,.25)'; x.fillRect(wx, wy, w, h * .45);           // sky reflection
      x.fillStyle = '#f2efe8'; x.fillRect(wx, wy + h / 2 - 2, w, 4); x.fillRect(wx + w / 2 - 2, wy, 4, h); // sash bars
    };
    // upstairs: two sash windows
    win(40, 50, 64, 96); win(152, 50, 64, 96);
    x.fillStyle = '#e9e4da'; x.fillRect(0, 178, 256, 10); // string course
    // ground floor: bay window and front door
    x.fillStyle = '#efebe3'; x.fillRect(16, 210, 140, 160);
    win(26, 222, 36, 120); win(70, 222, 36, 120); win(114, 222, 32, 120);
    x.fillStyle = pick(['#1f3b5a', '#7a1f24', '#1e4a35', '#222']); x.fillRect(180, 236, 52, 134); // front door
    x.fillStyle = '#f2efe8'; x.fillRect(176, 226, 60, 10);
    x.fillStyle = '#c9b25a'; x.fillRect(222, 300, 5, 5);
    // parapet / gutter shadow
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 256, 8);
  });
}

/* glass curtain wall (Gunwharf, the university) */
export const glassTexture = () => canvasTex(128, 128, x => {
  x.fillStyle = '#5f7b8c'; x.fillRect(0, 0, 128, 128);
  const g = x.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(0,0,0,.1)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#d7dde0'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 32 - 1, 0, 3, 128); x.fillRect(0, i * 32 - 1, 128, 3); }
});

/* ---------- materials ---------- */
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
export const M = {
  brick: std({ map: brickTexture() }),
  darkBrick: std({ map: brickTexture('#6e3a2c') }),
  stone: std({ map: stoneTexture() }),
  flint: std({ map: stoneTexture('#a9a296'), roughness: .95 }),
  slate: std({ map: slateTexture() }),
  white: std({ color: '#f1eee7' }),
  cream: std({ color: '#e6dcc6' }),
  paint: std({ color: '#efe9dd', roughness: .7 }),
  black: std({ color: '#1c1d1f', roughness: .6 }),
  hull: std({ color: '#141516', roughness: .5 }),
  ochre: std({ color: '#c99a3a', roughness: .6 }),
  wood: std({ color: '#6b4a2f' }),
  rope: std({ color: '#3b2f25' }),
  sail: std({ color: '#efe8d6', side: THREE.DoubleSide }),
  red: std({ color: '#a8322b', roughness: .6 }),
  steel: std({ color: '#cfd6db', roughness: .25, metalness: .8 }),
  tower: std({ color: '#f4f6f7', roughness: .35, metalness: .3 }),
  glass: std({ map: glassTexture(), roughness: .15, metalness: .4 }),
  copper: std({ color: '#5f9c8a', roughness: .7 }),      // weathered copper (cathedral cupola)
  gold: std({ color: '#d8b24a', roughness: .3, metalness: .9 }),
  lawn: std({ color: '#6f9a4c', roughness: 1 }),
  pebbles: std({ color: '#b8ab95', roughness: 1 }),
  asphalt: std({ color: '#4d4f52', roughness: .95 }),
  paving: std({ color: '#b9b2a6', roughness: .95 }),
  leaf: std({ color: '#4f7d3a', roughness: .9 }),
  trunk: std({ color: '#5d4634', roughness: 1 }),
  lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 1.6), transparent: true, opacity: 0, toneMapped: false }),
};

/* ---------- mesh helpers ---------- */
export const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
};
export const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) =>
  mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
/* box with UVs scaled to world size, so brick/stone textures keep the same scale on any size */
export function texBox(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0, unit = 4) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const fw = [d, d, w, w, w, w], fh = [h, h, d, d, h, h];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * fw[f] / unit, uv.getY(i) * fh[f] / unit); }
  return mesh(g, mat, x, y + h / 2, z);
}
/* gable roof (triangular prism) along x */
export function gableRoof(w: number, d: number, h: number, mat: THREE.Material) {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  return g;
}

/*
 * Fuse every plain mesh under `root` into one mesh per material (with world transforms baked in).
 * Instanced meshes, points and anything marked userData.keep stay as they are.
 */
export function mergeStatic(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const drop: THREE.Object3D[] = [];
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as any).isInstancedMesh || Array.isArray(m.material) || o.userData.keep) return;
    let parentKept = false; o.traverseAncestors(a => { if (a.userData.keep) parentKept = true; });
    if (parentKept) return;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(m.matrixWorld);
    g.groups = [];
    const list = byMat.get(m.material as THREE.Material) ?? [];
    list.push(g); byMat.set(m.material as THREE.Material, list);
    drop.push(o);
  });
  drop.forEach(o => o.parent?.remove(o));
  const out = new THREE.Group();
  byMat.forEach((geos, mat) => {
    const merged = mergeGeometries(geos);
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false;
    out.add(m);
  });
  return out;
}
