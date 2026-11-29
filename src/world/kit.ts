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
const DEITY = ['#3d78b8', '#5b9bd0', '#c4564a', '#e2ad4c', '#ecd170', '#5a9f73', '#df8fae', '#9273bd', '#f1ece0', '#d9844c'];
const NICHE = ['#f3e6cb', '#efdcb8', '#d3e3d4', '#efd3c6', '#d8e1ee', '#f1e9d8'];
export function sculptureTexture(variant: number) {
  resetSeed(100 + variant * 31);
  return canvasTex(512, 256, x => {
    const base = pick(NICHE);
    x.fillStyle = base; x.fillRect(0, 0, 512, 256);
    // cornice mouldings top and bottom
    const band = (y: number, h: number, c: string) => { x.fillStyle = c; x.fillRect(0, y, 512, h); };
    band(0, 14, '#d4be93'); band(14, 4, '#8b6f45'); band(18, 10, pick(DEITY));
    band(228, 6, '#8b6f45'); band(234, 22, '#d4be93');
    for (let i = 0; i < 32; i++) { x.fillStyle = 'rgba(80,55,30,.35)'; x.fillRect(i * 16 + 4, 236, 8, 16); } // dentils
    const n = 8, w = 512 / n;
    for (let i = 0; i < n; i++) {
      const cx = i * w + w / 2;
      // pilasters with capitals
      x.fillStyle = pick(['#e7d7b0', '#d9c79c', '#f0e3c4']); x.fillRect(i * w, 28, 8, 200);
      x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(i * w + 8, 28, 2, 200);
      // niche: arch with a shadowed inside
      const g = x.createLinearGradient(cx - 22, 0, cx + 22, 0);
      g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.35, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
      x.fillStyle = pick(NICHE);
      x.beginPath(); x.moveTo(cx - 22, 222); x.lineTo(cx - 22, 90); x.quadraticCurveTo(cx, 40, cx + 22, 90); x.lineTo(cx + 22, 222); x.closePath(); x.fill();
      x.fillStyle = g; x.fill();
      x.strokeStyle = 'rgba(70,45,20,.5)'; x.lineWidth = 2.5; x.stroke();
      // kudu arch ornament above the niche
      x.strokeStyle = pick(DEITY); x.lineWidth = 4; x.beginPath(); x.arc(cx, 62, 14, Math.PI, 0); x.stroke();
      // the figure: robe, body, arms, crown, face, with a little shading
      const body = pick(DEITY), robe = pick(DEITY);
      x.fillStyle = robe; x.beginPath(); x.moveTo(cx - 12, 218); x.lineTo(cx - 8, 160); x.lineTo(cx + 8, 160); x.lineTo(cx + 12, 218); x.fill();
      x.fillStyle = body; x.fillRect(cx - 9, 118, 18, 44);
      x.fillRect(cx - 18, 124, 7, 28); x.fillRect(cx + 11, 124, 7, 28);
      if (rnd() < .6) { x.fillRect(cx - 22, 112, 6, 22); x.fillRect(cx + 16, 112, 6, 22); }
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(cx + 3, 118, 6, 44);
      x.fillStyle = '#e8b98a'; x.beginPath(); x.arc(cx, 108, 9, 0, 7); x.fill();
      x.fillStyle = '#e4b43c'; x.beginPath(); x.moveTo(cx - 9, 103); x.lineTo(cx, 82); x.lineTo(cx + 9, 103); x.fill();
      x.fillStyle = '#e4b43c'; x.fillRect(cx - 10, 160, 20, 3);
    }
    // weathering and soot streaks
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(60,40,20,${rnd() * .07})`; x.fillRect(rnd() * 512, rnd() * 256, 2, 2 + rnd() * 6); }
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
  lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.2), transparent: true, opacity: 0, toneMapped: false }),
};

/* Photo textures made in Google Flow (public/img/tex). They load in the background (a second or two). */
const loader = new THREE.TextureLoader();
export function photoTexture(url: string, mirror = false) {
  const t = loader.load(url, tex => { tex.needsUpdate = true; });
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
/* Gopuram tiers: the Flow sculpture band, shifted along for each variant so neighbouring tiers differ. */
export const SCULPTURE = [0, 1, 2, 3].map(v => {
  const t = photoTexture('img/tex/gopuram-tier.webp', true);
  t.offset.x = v * .37;
  return new THREE.MeshStandardMaterial({ map: t, roughness: .85 });
});
export const CROWN = new THREE.MeshStandardMaterial({ map: photoTexture('img/tex/gopuram-crown.webp', true), roughness: .85 });

/* Painted shrine colours for the miniatures on each cornice. */
export const SHRINE_COLOURS = ['#4a7fb8', '#c4605a', '#dfb25a', '#5f9d77', '#de9bb5', '#efe8d8', '#6aa3d0', '#e7d7a8'].map(c => col(c));

/* A golden kalasam (finial pot) made by spinning a profile. */
const kp = [[0, 0], [.32, 0], [.36, .12], [.2, .22], [.42, .5], [.38, .7], [.16, .82], [.2, .9], [.08, 1.1], [.04, 1.45], [0, 1.6]].map(([x, y]) => new THREE.Vector2(x, y));
export const kalasamGeo = new THREE.LatheGeometry(kp, 10);
