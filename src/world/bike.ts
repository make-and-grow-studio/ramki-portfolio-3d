/*
 * A café-racer motorcycle in the style of the Royal Enfield Continental GT 650, and its rider.
 * Faces +z in its own space; the scene turns it to follow the road and leans it into bends.
 * Real size: about 2.1 m long, 1.0 m to the seat (here scaled up a little to read on screen).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
export const BIKE_COLOUR = '#1f4a37';                     // British racing green
const paint = std(BIKE_COLOUR, { roughness: .25, metalness: .3 });
const pin = std('#c9a54a', { roughness: .3, metalness: .7 });   // gold pinstripe
const chrome = std('#dfe3e6', { roughness: .12, metalness: 1 });
const alloy = std('#a9adb1', { roughness: .35, metalness: .8 });
const black = std('#151617', { roughness: .6 });
const rubber = std('#111', { roughness: .95 });
const leather = std('#2a1d16', { roughness: .8 });
const jacket = std('#3a2a20', { roughness: .75 });       // brown leather jacket
const denim = std('#2f4058', { roughness: .9 });
const boot = std('#1b1410', { roughness: .7 });
const helmet = std('#e9e4da', { roughness: .3, metalness: .1 });
const visor = std('#16191c', { roughness: .05, metalness: .6 });
export const headlampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.6, 2.8), toneMapped: false });
const glass = new THREE.MeshBasicMaterial({ color: '#f7f1df' });

const m = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; return o;
};
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
  const len = a.distanceTo(b), o = m(new THREE.CylinderGeometry(r, r, len, 8), mat);
  o.position.copy(a).add(b).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return o;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* spoked wheel: tyre, chrome rim, hub and 20 spokes */
function wheel(r: number) {
  const g = new THREE.Group();
  g.add(m(new THREE.TorusGeometry(r - .045, .055, 10, 28), rubber, 0, 0, 0, 0, Math.PI / 2));
  g.add(m(new THREE.TorusGeometry(r - .1, .015, 6, 28), chrome, 0, 0, 0, 0, Math.PI / 2));
  g.add(m(new THREE.CylinderGeometry(.06, .06, .12, 12), alloy, 0, 0, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2, side = i % 2 ? .04 : -.04;
    g.add(rod(V(side, 0, 0), V(0, Math.sin(a) * (r - .1), Math.cos(a) * (r - .1)), .004, chrome));
  }
  return g;
}

/* fuse the plain meshes directly inside a group (one mesh per material); moving sub-groups stay separate */
function fuse(g: THREE.Group) {
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const meshes = g.children.filter(o => (o as THREE.Mesh).isMesh) as THREE.Mesh[];
  meshes.forEach(o => {
    o.updateMatrix();
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    geo.groups = [];
    const l = byMat.get(o.material as THREE.Material) ?? []; l.push(geo); byMat.set(o.material as THREE.Material, l);
    g.remove(o);
  });
  byMat.forEach((geos, mat) => { const one = new THREE.Mesh(mergeGeometries(geos)!, mat); one.castShadow = one.receiveShadow = true; g.add(one); });
}

export function buildBike() {
  const root = new THREE.Group();       // follows the road
  const lean = new THREE.Group();       // rolls into bends
  root.add(lean);
  const R = .34, WB = 1.42;             // wheel radius, wheelbase
  const front = wheel(R), rear = wheel(R);
  front.position.set(0, R, WB / 2); rear.position.set(0, R, -WB / 2);
  const steer = new THREE.Group(); steer.position.set(0, 0, WB / 2 - .18); lean.add(steer);
  front.position.z = .18; steer.add(front);
  lean.add(rear);

  /* ---- front end: forks, mudguard, headlamp, clip-ons ---- */
  [-.1, .1].forEach(x => steer.add(rod(V(x, R, .18), V(x, 1.02, -.05), .022, chrome)));
  steer.add(m(new THREE.CylinderGeometry(R + .03, R + .03, .1, 20, 1, true, -.4, 2), chrome, 0, R, .18, 0, 0, Math.PI / 2));
  steer.add(m(new THREE.SphereGeometry(.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), chrome, 0, .98, .02, Math.PI / 2));
  steer.add(m(new THREE.CircleGeometry(.085, 20), glass, 0, .98, .025));
  const lamp = m(new THREE.CircleGeometry(.07, 16), headlampGlow, 0, .98, .03); steer.add(lamp);
  [-.05, .05].forEach(x => steer.add(m(new THREE.CylinderGeometry(.035, .035, .04, 14), black, x, 1.1, -.04, -1.1)));  // twin clocks
  [-1, 1].forEach(s => {
    steer.add(rod(V(s * .1, 1.0, -.08), V(s * .34, .97, -.16), .016, black));                                     // clip-on bars
    steer.add(m(new THREE.CylinderGeometry(.022, .022, .1, 8), black, s * .37, .965, -.17, 0, 0, Math.PI / 2));    // grips
  });

  /* ---- frame, engine, exhausts ---- */
  lean.add(rod(V(0, 1.0, .5), V(0, .9, -.35), .03, black));        // top tube under the tank
  lean.add(rod(V(0, 1.0, .5), V(0, .38, .25), .028, black));       // down tube
  lean.add(rod(V(0, .38, .25), V(0, .38, -.4), .028, black));
  lean.add(rod(V(0, .9, -.35), V(0, R, -WB / 2), .025, black));    // swingarm area
  [-.12, .12].forEach(x => {
    lean.add(rod(V(x, R, -WB / 2), V(x, .44, -.25), .022, black));                 // swingarm
    lean.add(rod(V(x, R + .06, -WB / 2 + .05), V(x, .9, -.52), .025, chrome));     // twin rear shocks
  });
  // parallel twin: crankcase with two finned cylinders leaning forward
  lean.add(m(new THREE.BoxGeometry(.36, .26, .42), alloy, 0, .46, .04));
  [-.08, .08].forEach(x => {
    for (let f = 0; f < 7; f++) lean.add(m(new THREE.BoxGeometry(.13, .018, .17), alloy, x, .62 + f * .035, .14 + f * .012, -.2));
    lean.add(m(new THREE.BoxGeometry(.11, .05, .14), alloy, x, .88, .2, -.2));
  });
  [-1, 1].forEach(s => lean.add(m(new THREE.CylinderGeometry(.07, .07, .04, 18), chrome, s * .19, .46, .06, 0, 0, Math.PI / 2))); // engine covers
  // the GT's signature twin "peashooter" exhausts, one each side
  [-1, 1].forEach(s => {
    lean.add(rod(V(s * .08, .74, .24), V(s * .17, .42, .32), .028, chrome));
    lean.add(rod(V(s * .17, .42, .32), V(s * .2, .34, -.1), .028, chrome));
    lean.add(rod(V(s * .2, .34, -.1), V(s * .22, .44, -.86), .045, chrome));
    lean.add(m(new THREE.CylinderGeometry(.03, .03, .02, 12), black, s * .22, .445, -.87, Math.PI / 2 - .13));
  });

  /* ---- tank, seat with tail cowl, side panel, mudguard ---- */
  const tank = m(new THREE.SphereGeometry(.5, 24, 16), paint, 0, 1.03, .18); tank.scale.set(.38, .3, .68); lean.add(tank);
  const stripe = m(new THREE.SphereGeometry(.502, 24, 4, 0, Math.PI * 2, Math.PI * .47, Math.PI * .06), pin, 0, 1.03, .18); stripe.scale.copy(tank.scale); lean.add(stripe);
  [-1, 1].forEach(s => lean.add(m(new THREE.CircleGeometry(.05, 16), chrome, s * .19, 1.02, .2, 0, s * Math.PI / 2)));  // tank badges
  lean.add(m(new THREE.BoxGeometry(.25, .08, .5), leather, 0, .96, -.36));                    // seat
  const cowl = m(new THREE.SphereGeometry(.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), paint, 0, .97, -.66); cowl.scale.set(.75, .7, 1.1); lean.add(cowl);  // tail hump
  lean.add(m(new THREE.BoxGeometry(.06, .2, .26), paint, .14, .78, -.28));                    // side panel
  lean.add(m(new THREE.CylinderGeometry(R + .03, R + .03, .12, 20, 1, true, 2.4, 2.2), chrome, 0, R, -WB / 2, 0, 0, Math.PI / 2));
  const tail = m(new THREE.BoxGeometry(.09, .04, .02), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, .2, .15), toneMapped: false }), 0, .9, -.83); lean.add(tail);

  /* ---- rider: café-racer tuck over the tank ---- */
  const rider = new THREE.Group(); rider.position.set(0, .98, -.3); lean.add(rider);
  const torso = new THREE.Group(); torso.rotation.x = .78; rider.add(torso);                 // leaning forward
  torso.add(m(new THREE.CapsuleGeometry(.17, .38, 6, 12), jacket, 0, .32, 0));
  const head = new THREE.Group(); head.position.set(0, .72, .06); torso.add(head);
  head.add(m(new THREE.SphereGeometry(.15, 20, 16), helmet));
  const v = m(new THREE.SphereGeometry(.152, 20, 12, -.9, 1.8, Math.PI * .35, Math.PI * .3), visor); head.add(v);
  head.add(m(new THREE.BoxGeometry(.02, .3, .01), std('#a8322b'), 0, .02, -.005));            // helmet stripe
  // arms reaching forward to the clip-ons
  [-1, 1].forEach(s => {
    torso.add(rod(V(s * .17, .55, .02), V(s * .27, .42, .3), .055, jacket));
    torso.add(rod(V(s * .27, .42, .3), V(s * .35, .2, .5), .05, jacket));
    torso.add(m(new THREE.SphereGeometry(.05, 10, 8), black, s * .35, .2, .52));                // gloves
  });
  // legs: knees gripping the tank, feet on rear-set pegs
  [-1, 1].forEach(s => {
    rider.add(rod(V(s * .12, .05, 0), V(s * .2, -.05, .38), .075, denim));
    rider.add(rod(V(s * .2, -.05, .38), V(s * .2, -.48, .1), .065, denim));
    rider.add(m(new THREE.BoxGeometry(.1, .1, .24), boot, s * .2, -.52, .14));
    lean.add(m(new THREE.CylinderGeometry(.015, .015, .12, 6), alloy, s * .24, .45, -.18, 0, 0, Math.PI / 2)); // pegs
  });

  // fewer, bigger meshes draw much faster: fuse each moving piece's parts
  [front, rear, steer, lean, rider, torso, head].forEach(fuse);

  root.scale.setScalar(1.25);
  return { group: root, lean, steer, wheels: [front, rear], head, R };
}
