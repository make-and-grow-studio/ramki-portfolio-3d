/*
 * Shared building kit: seeded random numbers, painted canvas textures and materials.
 * Everything in the world is generated in code, so there are no model files to load.
 */
import * as THREE from 'three';

/* ---------- seeded random, so the city looks the same on every visit ---------- */
let seed = 1337;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a: number, b: number) => a + (b - a) * rnd();
export const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
export const resetSeed = (s: number) => { seed = s; };

export const col = (h: string | number) => new THREE.Color(h);

/* ---------- canvas texture helper ---------- */
function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/*
 * Gopuram sculpture band: rows of niches, each with a painted deity figure.
 * Madurai's gopurams are repainted every few years in bright pastel colours.
 */
const DEITY = ['#2c6db5', '#3d8fd1', '#d8423a', '#e9a43a', '#f2d04b', '#4aa36a', '#e47aa6', '#8f5bc0', '#f4efe2', '#e86d2c'];
const NICHE = ['#f6ead0', '#f3dfb7', '#cfe3d4', '#f1cfc4', '#d6e2f2'];
export function sculptureTexture(variant: number) {
  resetSeed(100 + variant * 31);
  return canvasTex(256, 128, x => {
    x.fillStyle = pick(NICHE); x.fillRect(0, 0, 256, 128);
    // cornice stripes top and bottom
    x.fillStyle = '#c9b48a'; x.fillRect(0, 0, 256, 10); x.fillRect(0, 118, 256, 10);
    x.fillStyle = '#8b6f45'; x.fillRect(0, 10, 256, 3); x.fillRect(0, 115, 256, 3);
    const n = 6, w = 256 / n;
    for (let i = 0; i < n; i++) {
      const cx = i * w + w / 2;
      // pilasters
      x.fillStyle = pick(['#e7d7b0', '#d9c79c', '#f0e3c4']); x.fillRect(i * w, 13, 5, 102);
      // niche arch
      x.fillStyle = pick(NICHE);
      x.beginPath(); x.moveTo(cx - 15, 112); x.lineTo(cx - 15, 46); x.quadraticCurveTo(cx, 16, cx + 15, 46); x.lineTo(cx + 15, 112); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(80,50,20,.45)'; x.lineWidth = 2; x.stroke();
      // figure: body, arms, crown, face
      const body = pick(DEITY), dress = pick(DEITY);
      x.fillStyle = dress; x.fillRect(cx - 9, 78, 18, 32);
      x.fillStyle = body; x.fillRect(cx - 7, 56, 14, 24);
      x.fillRect(cx - 15, 60, 6, 18); x.fillRect(cx + 9, 60, 6, 18);
      if (rnd() < .5) { x.fillRect(cx - 19, 52, 5, 14); x.fillRect(cx + 14, 52, 5, 14); } // four arms
      x.fillStyle = '#f1c48a'; x.beginPath(); x.arc(cx, 48, 7, 0, 7); x.fill();
      x.fillStyle = '#e8b83c'; x.beginPath(); x.moveTo(cx - 7, 44); x.lineTo(cx, 30); x.lineTo(cx + 7, 44); x.fill();
    }
    // weathering
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(60,40,20,${rnd() * .06})`; x.fillRect(rnd() * 256, rnd() * 128, 2, 2); }
  });
}

/* Granite plinth: big blocks with vertical pilaster lines. */
export const graniteTexture = () => canvasTex(128, 128, x => {
  resetSeed(9);
  x.fillStyle = '#8d8478'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { const g = 100 + rnd() * 60; x.fillStyle = `rgba(${g},${g - 6},${g - 14},.35)`; x.fillRect(rnd() * 128, rnd() * 128, 2, 2); }
  x.strokeStyle = 'rgba(40,34,28,.45)'; x.lineWidth = 2;
  for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(i * 32 + 4, 0); x.lineTo(i * 32 + 4, 128); x.stroke(); }
  x.strokeStyle = 'rgba(40,34,28,.3)';
  [30, 64, 98].forEach(y => { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke(); });
});

/* Facade of arches (palace and museum walls). */
export const archTexture = (wall: string, dark: string) => canvasTex(128, 128, x => {
  x.fillStyle = wall; x.fillRect(0, 0, 128, 128);
  x.fillStyle = dark;
  for (let i = 0; i < 2; i++) {
    const cx = 32 + i * 64;
    x.beginPath(); x.moveTo(cx - 20, 124); x.lineTo(cx - 20, 58); x.arc(cx, 58, 20, Math.PI, 0); x.lineTo(cx + 20, 124); x.fill();
  }
  x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, 128, 8);
});

/* Station brick (Madurai Junction is painted a deep red). */
export const stationTexture = () => canvasTex(128, 128, x => {
  x.fillStyle = '#a8432f'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#f0e2c8';
  for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 9, 30, 14, 34); x.fillRect(i * 32 + 9, 84, 14, 30); }
  x.fillStyle = '#f0e2c8'; x.fillRect(0, 0, 128, 6); x.fillRect(0, 72, 128, 4);
});

/* ---------- materials ---------- */
export const M = {
  granite: new THREE.MeshStandardMaterial({ map: graniteTexture(), roughness: .95 }),
  stone: new THREE.MeshStandardMaterial({ color: '#b8ab95', roughness: .95 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: '#7d7466', roughness: 1 }),
  roofLight: new THREE.MeshStandardMaterial({ color: '#d9d2c3', roughness: .9 }),
  gold: new THREE.MeshStandardMaterial({ color: '#e2b23c', metalness: .9, roughness: .28, emissive: '#5a3a00', emissiveIntensity: .25 }),
  white: new THREE.MeshStandardMaterial({ color: '#f3ede1', roughness: .8 }),
  cream: new THREE.MeshStandardMaterial({ color: '#ecdcb9', roughness: .85 }),
  ochre: new THREE.MeshStandardMaterial({ color: '#c98a3d', roughness: .8 }),
  doorway: new THREE.MeshStandardMaterial({ color: '#1d1713', roughness: 1 }),
  water: new THREE.MeshStandardMaterial({ color: '#3f7d86', roughness: .08, metalness: .25, transparent: true, opacity: .92 }),
  lawn: new THREE.MeshStandardMaterial({ color: '#6f9a4c', roughness: 1 }),
  sand: new THREE.MeshStandardMaterial({ color: '#d6c39a', roughness: 1 }),
  rock: new THREE.MeshStandardMaterial({ color: '#8b7d6c', roughness: 1, flatShading: true }),
  rail: new THREE.MeshStandardMaterial({ color: '#4a4540', roughness: .6, metalness: .5 }),
  trainBlue: new THREE.MeshStandardMaterial({ color: '#2f62a8', roughness: .45 }),
  trainCream: new THREE.MeshStandardMaterial({ color: '#f0e4c6', roughness: .5 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#4f8a3a', roughness: .9, flatShading: true }),
  trunk: new THREE.MeshStandardMaterial({ color: '#7a5f45', roughness: 1 }),
  lamp: new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0, toneMapped: false }),
};

export const SCULPTURE = [0, 1, 2, 3].map(v => new THREE.MeshStandardMaterial({ map: sculptureTexture(v), roughness: .85 }));

/* Painted shrine colours for the miniatures on each cornice. */
export const SHRINE_COLOURS = ['#2c6db5', '#d8423a', '#e9a43a', '#4aa36a', '#e47aa6', '#f4efe2', '#3d8fd1'].map(c => col(c));

/* A golden kalasam (finial pot) made by spinning a profile. */
const kp = [[0, 0], [.32, 0], [.36, .12], [.2, .22], [.42, .5], [.38, .7], [.16, .82], [.2, .9], [.08, 1.1], [.04, 1.45], [0, 1.6]].map(([x, y]) => new THREE.Vector2(x, y));
export const kalasamGeo = new THREE.LatheGeometry(kp, 10);
