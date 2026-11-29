/*
 * Gopuram builder: the tall gateway towers of a South Indian temple.
 *
 *   crown   barrel-vault roof (sala) with horseshoe gables and a row of golden kalasams
 *   tiers   tapering storeys, each a painted band of deities, a projecting centre bay,
 *           a cornice ledge and miniature shrines along the edge
 *   plinth  two storeys of granite with the doorway running through
 *
 * The passage runs along local z, so a gopuram on the north or south wall needs no
 * rotation and one on the east or west wall is turned 90°.
 */
import * as THREE from 'three';
import { M, SCULPTURE, SHRINE_COLOURS, kalasamGeo, pick, resetSeed } from './kit';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface GopuramOpts {
  w: number;        // base width (across the passage)
  d: number;        // base depth (along the passage)
  tiers: number;    // painted storeys above the granite
  tierH?: number;
  plinthH?: number;
  top?: number;     // width of the top tier relative to the base
  variant?: number; // which painted texture set
  kalasams?: number;
}

/* Scale a box's UVs so the sculpture texture repeats at a fixed size instead of stretching. */
function boxUV(geo: THREE.BoxGeometry, w: number, h: number, d: number, unit = 2.6) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const faceW = [d, d, w, w, w, w];
  const faceH = [h, h, d, d, h, h];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    uv.setXY(i, uv.getX(i) * faceW[f] / unit, uv.getY(i) * Math.max(1, faceH[f] / (unit * .5)));
  }
  uv.needsUpdate = true;
  return geo;
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);
/* miniature shrine on each cornice: a little pavilion with a barrel roof and a finial */
const shrineGeo = mergeGeometries([
  new THREE.BoxGeometry(.34, .24, .26).translate(0, .12, 0),
  new THREE.CylinderGeometry(.15, .15, .34, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, .24, 0),
  new THREE.ConeGeometry(.04, .14, 6).translate(0, .45, 0),
].map(g => g.toNonIndexed()))!;
const M4 = new THREE.Matrix4();

export function buildGopuram(o: GopuramOpts) {
  const { w, d, tiers } = o;
  const tierH = o.tierH ?? 1.0, plinthH = o.plinthH ?? 3, top = o.top ?? .42, variant = o.variant ?? 0;
  resetSeed(7 + variant * 13 + tiers);
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };

  /* ---- granite plinth with the doorway ---- */
  add(boxUV(new THREE.BoxGeometry(w, plinthH, d), w, plinthH, d, 3), M.granite, 0, plinthH / 2, 0);
  add(new THREE.BoxGeometry(w * 1.04, .22, d * 1.04), M.stone, 0, plinthH * .5, 0);
  add(new THREE.BoxGeometry(w * 1.06, .3, d * 1.06), M.stone, 0, plinthH, 0);
  add(new THREE.BoxGeometry(w * .2, plinthH * .82, d + .08), M.doorway, 0, plinthH * .41, 0);

  /* ---- painted tiers ---- */
  const shrinePos: [number, number, number][] = [];
  let y = plinthH + .15;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const wi = w * (1 - (1 - top) * k) * .96;
    const di = d * (1 - (1 - top * 1.35) * k) * .96;
    const bh = tierH * .8;
    const mat = SCULPTURE[(variant + i) % SCULPTURE.length];
    add(boxUV(new THREE.BoxGeometry(wi * .94, bh, di * .94), wi * .94, bh, di * .94), mat, 0, y + bh / 2, 0);
    // projecting centre bay, front and back
    const bay = boxUV(new THREE.BoxGeometry(wi * .26, bh, .3), wi * .26, bh, .3);
    add(bay, mat, 0, y + bh / 2, di * .47 + .12);
    add(bay, mat, 0, y + bh / 2, -di * .47 - .12);
    // cornice ledge
    const ledge = add(unitBox, M.cream, 0, y + bh + tierH * .07, 0);
    ledge.scale.set(wi, tierH * .14, di);
    // miniature shrines along the ledge edge
    const ly = y + bh + tierH * .14;
    const nx = Math.max(3, Math.round(wi / .95)), nz = Math.max(2, Math.round(di / 1.1));
    for (let a = 0; a < nx; a++) {
      const x = -wi / 2 + .25 + (wi - .5) * a / (nx - 1);
      shrinePos.push([x, ly, di / 2 - .2], [x, ly, -di / 2 + .2]);
    }
    for (let b = 1; b < nz - 1; b++) {
      const z = -di / 2 + .2 + (di - .4) * b / (nz - 1);
      shrinePos.push([wi / 2 - .2, ly, z], [-wi / 2 + .2, ly, z]);
    }
    y += tierH;
  }
  const shrines = new THREE.InstancedMesh(shrineGeo, new THREE.MeshStandardMaterial({ roughness: .8 }), shrinePos.length);
  shrinePos.forEach((p, i) => { M4.makeTranslation(p[0], p[1], p[2]); shrines.setMatrixAt(i, M4); shrines.setColorAt(i, pick(SHRINE_COLOURS)); });
  shrines.castShadow = true;
  g.add(shrines);

  /* ---- crown: barrel vault, gables and kalasams ---- */
  const wt = w * top * .92, dt = d * top * 1.35 * .96;
  const r = dt * .5;
  const vault = new THREE.CylinderGeometry(r, r, wt, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  add(vault, SCULPTURE[(variant + 2) % 4], 0, y + .1, 0);
  const gable = new THREE.TorusGeometry(r * 1.02, r * .2, 6, 18, Math.PI).rotateY(Math.PI / 2);
  add(gable, M.ochre, wt / 2, y + .1, 0);
  add(gable, M.ochre, -wt / 2, y + .1, 0);
  const n = o.kalasams ?? (tiers >= 9 ? 11 : tiers >= 6 ? 7 : 5);
  const ks = r * .55;
  for (let i = 0; i < n; i++) {
    const kx = -wt / 2 + wt * (i + .5) / n;
    const k = add(kalasamGeo, M.gold, kx, y + .1 + r * .92, 0);
    k.scale.setScalar(ks);
  }
  g.userData.height = y + r + ks * 1.6;
  return g;
}

/* A golden vimana: the stepped tower above an inner shrine, covered in gold. */
export function buildVimana(s = 1) {
  const g = new THREE.Group();
  const steps = [[3.2, .9], [2.5, .7], [1.9, .6], [1.3, .5]];
  let y = 0;
  steps.forEach(([w, h]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s, w * s), M.gold);
    m.position.y = y + h * s / 2; m.castShadow = true; g.add(m); y += h * s;
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.8 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.gold);
  dome.position.y = y; g.add(dome);
  const k = new THREE.Mesh(kalasamGeo, M.gold); k.position.y = y + .75 * s; k.scale.setScalar(.6 * s); g.add(k);
  return g;
}
