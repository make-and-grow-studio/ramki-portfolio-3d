/*
 * Ramki's auto-rickshaw, with Ramki at the handlebar (black shirt and beard, as in his photo).
 * Faces +z in its own space; the scene turns it to follow the road.
 * Size: about 2.6 long, 1.4 wide, 1.9 high (a real auto is ~2.6 m × 1.3 m × 1.7 m).
 */
import * as THREE from 'three';

const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
const yellow = std('#f2c230', { roughness: .35, metalness: .1 });
const green = std('#2f6b45', { roughness: .4 });
const black = std('#1b1c1d', { roughness: .7 });
const canvas = std('#222426', { roughness: .95 });
const chrome = std('#cfd3d6', { roughness: .2, metalness: .9 });
const rubber = std('#141414', { roughness: .9 });
const glass = new THREE.MeshPhysicalMaterial({ color: '#9fb7c2', roughness: .05, transmission: .6, transparent: true, opacity: .45 });
const skin = std('#8d5a3b', { roughness: .7 });
const hair = std('#151312', { roughness: .9 });
const shirt = std('#18191b', { roughness: .85 });
const trousers = std('#2b2e33', { roughness: .9 });
export const headlamp = new THREE.MeshBasicMaterial({ color: '#fff1c8', toneMapped: false });

function m(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
}
/* rounded rectangle extruded: for the body panels */
function slab(w: number, h: number, depth: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function wheel() {
  const g = new THREE.Group();
  const tyre = m(new THREE.TorusGeometry(.26, .11, 10, 20), rubber); tyre.rotation.y = Math.PI / 2; g.add(tyre);
  const hub = m(new THREE.CylinderGeometry(.16, .16, .14, 14), chrome); hub.rotation.z = Math.PI / 2; g.add(hub);
  return g;
}

export function buildAuto() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);

  // floor pan and lower body: green skirt, yellow upper (Madurai colours)
  body.add(m(slab(1.36, .34, 2.3, .14).rotateX(0), green, 0, .5, -.1));
  // rear passenger tub
  const tub = m(slab(1.36, .62, 1.05, .16), yellow, 0, .95, -.72); body.add(tub);
  // front nose: tall rounded cowl with the windscreen above
  const nose = m(slab(.9, 1.05, .5, .2), yellow, 0, 1.0, .92); body.add(nose);
  body.add(m(new THREE.BoxGeometry(.92, .12, .52), green, 0, .58, .92));
  const screen = m(new THREE.BoxGeometry(.86, .62, .04), glass, 0, 1.78, .98); screen.rotation.x = -.12; body.add(screen);
  // headlamp, mirrors, handlebar
  const lamp = m(new THREE.CylinderGeometry(.11, .11, .08, 16), chrome, 0, 1.25, 1.2); lamp.rotation.x = Math.PI / 2; body.add(lamp);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.09, 16), headlamp); lens.position.set(0, 1.25, 1.245); body.add(lens);
  [-1, 1].forEach(s => {
    const arm = m(new THREE.CylinderGeometry(.015, .015, .5, 6), chrome, s * .55, 1.72, .9); arm.rotation.z = s * .9; body.add(arm);
    body.add(m(new THREE.SphereGeometry(.07, 10, 8), chrome, s * .74, 1.86, .9));
  });
  const bar = m(new THREE.CylinderGeometry(.025, .025, .9, 8), black, 0, 1.42, .66); bar.rotation.z = Math.PI / 2; body.add(bar);

  // canopy: black canvas roof on thin pillars, curving down at the back
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-.74, 0); roofShape.quadraticCurveTo(-.74, .26, -.5, .3); roofShape.lineTo(.5, .3); roofShape.quadraticCurveTo(.74, .26, .74, 0);
  roofShape.lineTo(.7, 0); roofShape.quadraticCurveTo(.7, .22, .5, .26); roofShape.lineTo(-.5, .26); roofShape.quadraticCurveTo(-.7, .22, -.7, 0);
  const roof = m(new THREE.ExtrudeGeometry(roofShape, { depth: 2.05, bevelEnabled: false, curveSegments: 8 }), canvas, 0, 1.92, -1.18);
  body.add(roof);
  const back = m(new THREE.BoxGeometry(1.44, .85, .05), canvas, 0, 1.6, -1.18); body.add(back);
  [[-.68, .95], [.68, .95], [-.68, -1.12], [.68, -1.12]].forEach(([x, z]) => body.add(m(new THREE.CylinderGeometry(.025, .025, .95, 6), chrome, x, 1.45, z)));
  // yellow-and-black stripe along the canopy edge, a touch of Tamil Nadu autos
  [-1, 1].forEach(s => body.add(m(new THREE.BoxGeometry(.02, .08, 2.05), yellow, s * .73, 1.93, -.15)));
  // rear seat
  body.add(m(slab(1.22, .18, .5, .06), black, 0, 1.15, -.78));
  body.add(m(slab(1.22, .5, .12, .06), black, 0, 1.45, -1.06));

  // wheels: one in front, two at the back
  const wheels: THREE.Group[] = [];
  const wf = wheel(); wf.position.set(0, .37, 1.02); root.add(wf); wheels.push(wf);
  [-1, 1].forEach(s => { const w = wheel(); w.position.set(s * .62, .37, -.78); root.add(w); wheels.push(w); });

  /* ---- Ramki ---- */
  const man = new THREE.Group(); man.position.set(0, 1.15, .28); body.add(man);
  man.add(m(new THREE.CapsuleGeometry(.2, .42, 6, 12), shirt, 0, .42, 0));                  // torso
  man.add(m(new THREE.CylinderGeometry(.07, .08, .14, 10), skin, 0, .78, .01));             // neck
  const head = new THREE.Group(); head.position.set(0, .98, .02); man.add(head);
  head.add(m(new THREE.SphereGeometry(.15, 20, 16), skin));
  const hairCap = m(new THREE.SphereGeometry(.158, 20, 12, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .01, -.01); hairCap.scale.set(1, .9, 1.05); head.add(hairCap);
  const beard = m(new THREE.SphereGeometry(.145, 16, 12, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), hair, 0, -.01, .015); head.add(beard);
  // arms reaching to the handlebar
  [-1, 1].forEach(s => {
    const upper = m(new THREE.CapsuleGeometry(.06, .26, 4, 8), shirt, s * .24, .56, .1); upper.rotation.set(-.9, 0, s * .25); man.add(upper);
    const fore = m(new THREE.CapsuleGeometry(.05, .26, 4, 8), skin, s * .3, .38, .33); fore.rotation.set(-1.5, 0, s * .1); man.add(fore);
  });
  [-1, 1].forEach(s => {
    const thigh = m(new THREE.CapsuleGeometry(.08, .3, 4, 8), trousers, s * .1, .05, .2); thigh.rotation.x = -1.45; man.add(thigh);
    const shin = m(new THREE.CapsuleGeometry(.07, .3, 4, 8), trousers, s * .1, -.15, .38); man.add(shin);
  });

  root.scale.setScalar(1.15);
  return { group: root, body, wheels, head };
}
