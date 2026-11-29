/*
 * Meenakshi Amman Kovil.
 * Outer wall with the four great gopurams centred on the north, south, east and west sides
 * (the south one is the tallest), two inner enclosures with smaller gopurams, the golden
 * vimanas over the Meenakshi and Sundareswarar shrines, the Golden Lotus tank and the
 * Thousand Pillar Hall.
 */
import * as THREE from 'three';
import { TEMPLE } from './layout';
import { M, kalasamGeo } from './kit';
import { buildGopuram, buildVimana } from './gopuram';

function walls(g: THREE.Group, cx: number, cz: number, w: number, d: number, h: number, t: number, gate: number) {
  // four walls, each split around a central gate opening
  const seg = (x: number, z: number, len: number, alongX: boolean) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : t, h, alongX ? t : len), M.stone);
    m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : t * 1.4, .18, alongX ? t * 1.4 : len), M.cream);
    cap.position.set(x, h, z); g.add(cap);
  };
  const lw = (w - gate) / 2, ld = (d - gate) / 2;
  [-1, 1].forEach(s => {
    seg(cx + s * (gate / 2 + lw / 2), cz - d / 2, lw, true);
    seg(cx + s * (gate / 2 + lw / 2), cz + d / 2, lw, true);
    seg(cx - w / 2, cz + s * (gate / 2 + ld / 2), ld, false);
    seg(cx + w / 2, cz + s * (gate / 2 + ld / 2), ld, false);
  });
}

function flatHall(g: THREE.Group, x: number, z: number, w: number, d: number, h = 2.2) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.stone);
  m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m);
  const r = new THREE.Mesh(new THREE.BoxGeometry(w + .3, .2, d + .3), M.roofLight);
  r.position.set(x, h + .1, z); r.receiveShadow = true; g.add(r);
}

export function buildTemple() {
  const g = new THREE.Group();
  g.position.set(TEMPLE.x, 0, TEMPLE.z);
  const { w, d } = TEMPLE;

  // paved courtyard
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, .2, d), M.roofLight);
  floor.position.y = .1; floor.receiveShadow = true; g.add(floor);

  walls(g, 0, 0, w, d, 3.2, .9, 9);

  /* ---- the four outer gopurams ---- */
  const south = buildGopuram({ w: 10.5, d: 6.8, tiers: 9, tierH: 1.32, plinthH: 3.6, variant: 0 });
  south.position.set(0, 0, d / 2); g.add(south);
  const north = buildGopuram({ w: 10, d: 6.4, tiers: 9, tierH: 1.24, plinthH: 3.4, variant: 1 });
  north.position.set(0, 0, -d / 2); g.add(north);
  const east = buildGopuram({ w: 9.6, d: 6.2, tiers: 9, tierH: 1.18, plinthH: 3.4, variant: 2 });
  east.position.set(w / 2, 0, 0); east.rotation.y = Math.PI / 2; g.add(east);
  const west = buildGopuram({ w: 9.8, d: 6.3, tiers: 9, tierH: 1.22, plinthH: 3.4, variant: 3 });
  west.position.set(-w / 2, 0, 0); west.rotation.y = Math.PI / 2; g.add(west);

  /* ---- Sundareswarar shrine enclosure (larger, north-east of centre) ---- */
  walls(g, 3, -3.5, 14, 12, 2.6, .7, 4);
  const sg1 = buildGopuram({ w: 4.6, d: 3.2, tiers: 5, tierH: .9, plinthH: 2.2, variant: 1 });
  sg1.position.set(3 + 7, 0, -3.5); sg1.rotation.y = Math.PI / 2; g.add(sg1);
  const sg2 = buildGopuram({ w: 4.2, d: 3, tiers: 4, tierH: .9, plinthH: 2.2, variant: 2 });
  sg2.position.set(3, 0, -3.5 + 6); g.add(sg2);
  flatHall(g, 3, -3.5, 9, 7, 2.3);
  const v1 = buildVimana(1.15); v1.position.set(3, 2.4, -4); g.add(v1);

  /* ---- Meenakshi shrine enclosure (south-west) ---- */
  walls(g, -9, 3, 9, 9, 2.4, .6, 3.4);
  const mg = buildGopuram({ w: 4, d: 2.8, tiers: 5, tierH: .85, plinthH: 2, variant: 3 });
  mg.position.set(-9 + 4.5, 0, 3); mg.rotation.y = Math.PI / 2; g.add(mg);
  flatHall(g, -9, 3, 5.5, 5.5, 2.2);
  const v2 = buildVimana(.95); v2.position.set(-9, 2.3, 3); g.add(v2);

  /* ---- Golden Lotus tank (Potramarai Kulam) ---- */
  const tank = new THREE.Group(); tank.position.set(-4, .75, 10.2); g.add(tank);
  const tw = 9, td = 4.6;
  for (let s = 0; s < 4; s++) { // steps down into the water
    const k = s * .45;
    const ring = new THREE.Mesh(new THREE.BoxGeometry(tw - k * 2, .18, td - k * 2), M.stone);
    ring.position.y = .2 - s * .2; ring.receiveShadow = true; tank.add(ring);
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(tw - 3.6, td - 3.6), M.water);
  water.rotation.x = -Math.PI / 2; water.position.y = -.42; tank.add(water);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.4, 6), M.gold); pole.position.y = .3; tank.add(pole);
  for (let i = 0; i < 8; i++) { // golden lotus petals
    const p = new THREE.Mesh(new THREE.ConeGeometry(.16, .55, 5), M.gold);
    const a = i / 8 * Math.PI * 2;
    p.position.set(Math.cos(a) * .2, 1.05, Math.sin(a) * .2); p.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); tank.add(p);
  }
  // pillared corridor around the tank
  const colGeo = new THREE.CylinderGeometry(.14, .14, 1.9, 6);
  const cols = new THREE.InstancedMesh(colGeo, M.cream, 36);
  let ci = 0; const m4 = new THREE.Matrix4();
  for (let i = 0; i < 12; i++) { const x = -tw / 2 - .4 + (tw + .8) * i / 11; [td / 2 + .5, -td / 2 - .5].forEach(z => { m4.makeTranslation(x, 1.05, z); cols.setMatrixAt(ci++, m4); }); }
  for (let i = 0; i < 6; i++) { const z = -td / 2 - .2 + (td + .4) * i / 5; [tw / 2 + .5, -tw / 2 - .5].forEach(x => { m4.makeTranslation(x, 1.05, z); cols.setMatrixAt(ci++, m4); }); }
  cols.count = ci; cols.castShadow = true; tank.add(cols);
  // corridor roof: four strips forming a frame around the open tank
  [[0, td / 2 + .55, tw + 2, .9], [0, -td / 2 - .55, tw + 2, .9], [tw / 2 + .55, 0, .9, td], [-tw / 2 - .55, 0, .9, td]].forEach(([x, z, a, b]) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(a, .16, b), M.roofLight); s.position.set(x, 2.05, z); s.castShadow = true; tank.add(s);
  });

  /* ---- Thousand Pillar Hall (north-east) and the corridors ---- */
  flatHall(g, 11.5, 9, 8, 6, 2.4);
  flatHall(g, -11, -9, 8, 6, 2.2);
  flatHall(g, 12, -10, 6, 5, 2.2);
  flatHall(g, 6, 9.5, 4, 5, 2.2);

  // a small kalasam on the outer wall corners
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const k = new THREE.Mesh(kalasamGeo, M.gold); k.position.set(sx * w / 2, 3.3, sz * d / 2); k.scale.setScalar(.7); g.add(k);
  });

  g.userData.gopurams = { south, north, east, west };
  return g;
}
