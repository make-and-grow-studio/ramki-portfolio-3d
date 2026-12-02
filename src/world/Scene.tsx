/*
 * The 3D scene. Builds Portsmouth once (fusing everything static into a few meshes), then every frame:
 *  - advances the ride (journey/route.ts) and places the bike exactly on the road
 *  - places the camera rigidly behind it on the same road, so the rider stays still in the frame
 *    and the city flows past (the feel of the reference site)
 *  - eases the camera towards a landmark at stops, or cranes it up over the harbour for Thinking
 *  - sets the time of day (sun, sky, fog, lamps) and renders through a cinematic pass
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Sky, Stars } from '@react-three/drei';
import { EffectComposer, N8AO, Bloom, ToneMapping, Vignette, SMAA, HueSaturation, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { GUILDHALL, ROUND_TOWER, SPINNAKER, UNIVERSITY, VICTORY, WARRIOR } from './layout';
import { buildFerry, buildGuildhall, buildGunwharf, buildOldPortsmouth, buildSouthsea, buildSpinnaker, buildStorehouses, buildUniversity, buildVictory, buildWarrior, buildWaterAndLand } from './landmarks';
import { buildCity, groundTexture } from './city';
import { buildBike } from './bike';
import { M, mergeStatic } from './kit';
import { WorldContent } from './WorldContent';
import { LENGTH, hourAt, pointAt, ride, stepRide, tangentAt } from '../journey/route';
import { useStore } from '../store';
import { audioState } from '../audio/sound';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const daylight = (h: number) => smooth(5.6, 7.0, h) * (1 - smooth(17.9, 19.1, h));
const warmth = (h: number) => Math.min(1, Math.exp(-((h - 6.6) ** 2) / .7) + Math.exp(-((h - 18.0) ** 2) / 1.4));

/* a point on the road, continuing straight past either end (so the camera can sit behind the start) */
const _a = new THREE.Vector3();
function roadPoint(d: number, out: THREE.Vector3) {
  if (d < 0) return pointAt(0, out).addScaledVector(tangentAt(0, _a), d);
  if (d > LENGTH) return pointAt(LENGTH, out).addScaledVector(tangentAt(LENGTH, _a), d - LENGTH);
  return pointAt(d, out);
}

/* Thinking: six rings spreading across the harbour from the Spinnaker Tower */
const RING_R = [9, 17, 27, 39, 53, 69];
function Rings() {
  const layer = useStore(s => s.layer);
  const g = useRef<THREE.Group>(null);
  const geos = useMemo(() => RING_R.map(r => new THREE.RingGeometry(r - 1, r + 1, 96)), []);
  useFrame(() => { if (g.current) g.current.visible = ride.crane > .55; });
  return (
    <group ref={g} position={[SPINNAKER.x, 1, SPINNAKER.z]}>
      {geos.map((geo, i) => (
        <mesh key={i} geometry={geo} rotation-x={-Math.PI / 2} renderOrder={10}>
          <meshBasicMaterial color={i === layer ? '#ff6a2a' : '#ffffff'} transparent opacity={i === layer ? 1 : .45} depthTest={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* While passing a stop, the camera turns a little towards its landmark and rises. */
const FOCUS: Record<string, { look: THREE.Vector3; rise: number; pull: number }> = {
  // gentle: the rider must always stay in frame, as on the reference
  about: { look: new THREE.Vector3(ROUND_TOWER.x, 6, ROUND_TOWER.z), rise: .4, pull: .14 },
  work: { look: new THREE.Vector3(SPINNAKER.x, 18, SPINNAKER.z), rise: .4, pull: .12 },
  nepty: { look: new THREE.Vector3(WARRIOR.x, 6, WARRIOR.z), rise: .4, pull: .15 },
  eivaa: { look: new THREE.Vector3(VICTORY.x, 8, VICTORY.z), rise: .4, pull: .15 },
  enterprise: { look: new THREE.Vector3(GUILDHALL.x, 12, GUILDHALL.z), rise: .4, pull: .15 },
  contact: { look: new THREE.Vector3(UNIVERSITY.x, 10, UNIVERSITY.z), rise: .4, pull: .14 },
};

export function Scene({ lowFx = false }: { lowFx?: boolean }) {
  const { camera, scene, size, gl } = useThree();
  (window as any).__gl = gl; (window as any).__scene = scene; // for performance checks in the browser console
  const sky = useRef<any>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stars = useRef<THREE.Points>(null);
  const small = size.width < 760;

  const world = useMemo(() => {
    const raw = new THREE.Group();
    const land = buildWaterAndLand(groundTexture());
    const city = buildCity();
    raw.add(land, buildSpinnaker(), buildGunwharf(), buildWarrior(), buildVictory(), buildOldPortsmouth(), buildSouthsea(), buildGuildhall(), buildUniversity(), buildStorehouses());
    // fuse every static mesh into one mesh per material: hundreds of draw calls become a few dozen
    const merged = mergeStatic(raw);
    const group = new THREE.Group(); group.add(raw, merged, city.group);
    let wheel: THREE.Object3D | undefined; raw.traverse(o => { if (o.userData.spin) wheel = o; });
    const water = land.children[0] as THREE.Mesh;
    const ferry = buildFerry();
    const bike = buildBike();
    const head = new THREE.SpotLight('#ffe9c4', 0, 45, .45, .6, 1.4);
    head.position.set(0, 1.2, .3); head.target.position.set(0, 0, 14); bike.steer.add(head, head.target);
    return { group, city, ferry, bike, head, wheel, water };
  }, []);

  const fog = useMemo(() => { const f = new THREE.Fog('#e8c3a4', 140, 900); scene.fog = f; return f; }, [scene]);
  const tmp = useMemo(() => ({
    v: new THREE.Vector3(), t: new THREE.Vector3(), cam: new THREE.Vector3(), look: new THREE.Vector3(), s: new THREE.Vector3(),
    lookS: new THREE.Vector3(), c: new THREE.Color(), t0: new THREE.Vector3(), t1: new THREE.Vector3(),
    dusk: new THREE.Color('#e9b391'), night: new THREE.Color('#1a2238'), day: new THREE.Color('#dfe3df'),
    aerialPos: new THREE.Vector3(SPINNAKER.x + 36, 200, SPINNAKER.z + 80), aerialLook: new THREE.Vector3(SPINNAKER.x, 0, SPINNAKER.z),
    focusW: 0, px: 0, py: 0, lean: 0,
  }), []);

  useFrame((state, dt) => {
    dt = Math.min(dt, .05);
    stepRide(dt);
    const t = state.clock.elapsedTime;

    /* ---- the bike: exactly on the road, pointing along it ---- */
    const d = ride.d, b = world.bike;
    pointAt(d, tmp.v); tangentAt(d, tmp.t);
    b.group.position.copy(tmp.v);
    b.group.rotation.y = Math.atan2(tmp.t.x, tmp.t.z);
    // lean into bends: how sharply the road turns here, times speed²
    tangentAt(d - 2, tmp.t0); tangentAt(d + 2, tmp.t1);
    const turn = Math.atan2(tmp.t0.x * tmp.t1.z - tmp.t0.z * tmp.t1.x, tmp.t0.dot(tmp.t1)) / 4;   // radians per road unit
    const targetLean = clamp(-turn * ride.v * ride.v * .9, -.42, .42);
    tmp.lean += (targetLean - tmp.lean) * (1 - Math.exp(-dt * 6));
    b.lean.rotation.z = tmp.lean;
    b.steer.rotation.y = clamp(turn * 6, -.3, .3);
    b.wheels.forEach(w => (w.rotation.x += ride.v * dt / (b.R * 1.25)));
    b.lean.position.y = Math.sin(t * 30) * .004 * Math.min(1, Math.abs(ride.v) / 4);
    b.head.rotation.y = Math.sin(t * .6) * .35 * (Math.abs(ride.v) < .5 ? 1 : 0) * (1 - ride.crane);

    /* ---- camera: rigidly behind the bike on the road itself ---- */
    const back = small ? 9.5 : 8.5, high = small ? 3.4 : 3;
    roadPoint(d - back, tmp.cam).setY(high);
    roadPoint(d + 12, tmp.look).setY(1.9);
    tmp.px += (ride.px - tmp.px) * (1 - Math.exp(-dt * 3)); tmp.py += (ride.py - tmp.py) * (1 - Math.exp(-dt * 3));
    tmp.cam.x += tmp.px * .5; tmp.cam.y += tmp.py * .3;
    const F = FOCUS[ride.beat];
    const wTarget = F ? smooth(0, .3, ride.k) * (1 - smooth(.8, 1, ride.k)) : 0;
    tmp.focusW += (wTarget - tmp.focusW) * (1 - Math.exp(-dt * 4));
    if (F || tmp.focusW > .001) {
      const f = F ?? FOCUS.about;
      tmp.look.lerp(f.look, tmp.focusW * f.pull * (small ? .35 : 1));
      tmp.cam.y += tmp.focusW * f.rise;
    }
    const c = ride.crane, ce = c * c * (3 - 2 * c);
    tmp.cam.lerp(tmp.aerialPos, ce); tmp.look.lerp(tmp.aerialLook, ce);
    camera.position.copy(tmp.cam); camera.lookAt(tmp.look); tmp.lookS.copy(tmp.look);
    const cam = camera as THREE.PerspectiveCamera;
    const fov = (small ? 58 : 46) - ce * 6;
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const sx = small ? 0 : -.2 * ce, sy = small ? .22 * ce : 0;
    cam.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height);

    /* ---- time of day ---- */
    const h = hourAt(d), day = daylight(h), w = warmth(h), night = 1 - day;
    const ang = (h - 6) / 12 * Math.PI;
    // the evening sun sits in the south-west, off to the rider's left on the seafront, not straight ahead
    tmp.s.set(Math.cos(ang) * .7, Math.max(Math.sin(ang), -.2), 1).normalize();
    if (sky.current) sky.current.material.uniforms.sunPosition.value.copy(tmp.s);
    if (sun.current) {
      sun.current.position.copy(tmp.lookS).addScaledVector(tmp.s, 260);
      sun.current.target.position.copy(tmp.lookS); sun.current.target.updateMatrixWorld();
      sun.current.intensity = 3.6 * smooth(-.03, .2, Math.sin(ang));
      sun.current.color.set('#fff3e6').lerp(tmp.c.set('#ff9452'), w * .85);
    }
    if (hemi.current) {
      hemi.current.intensity = .6 + day * .5;
      hemi.current.color.set('#dfe8ff').lerp(tmp.c.set('#ffb88a'), w * .55).lerp(tmp.c.set('#6f82c8'), smooth(.4, 1, night));
    }
    fog.color.copy(tmp.day).lerp(tmp.dusk, w).lerp(tmp.night, smooth(.35, 1, night));
    fog.near = 140 + ce * 200; fog.far = 900 + ce * 400;
    if (stars.current) (stars.current.material as THREE.PointsMaterial).opacity = smooth(.4, 1, night);
    const lamps = smooth(.3, .85, night);
    (world.city.lights.material as THREE.PointsMaterial).opacity = lamps;
    M.lamp.opacity = lamps;
    M.tower.emissive.set('#9fc4ff'); M.tower.emissiveIntensity = lamps * .35;   // the Spinnaker Tower is lit at night
    world.head.intensity = lamps * 70;
    audioState.day = day;

    /* ---- life: the ferry, the big wheel on the pier, the water ---- */
    world.ferry.update(t);
    if (world.wheel) world.wheel.rotation.z = t * .15;
    const wm = world.water.material as THREE.MeshStandardMaterial;
    if (wm.bumpMap) { wm.bumpMap.offset.x = t * .004; wm.bumpMap.offset.y = t * .002; }
  });

  return (
    <>
      <Sky ref={sky} distance={4000} turbidity={7} rayleigh={1.6} mieCoefficient={.006} mieDirectionalG={.86} />
      <Stars ref={stars as any} radius={1200} depth={200} count={2500} factor={12} fade />
      <hemisphereLight ref={hemi} args={['#dfe8ff', '#7a6248', .9]} />
      <directionalLight
        ref={sun} castShadow={!lowFx} intensity={3}
        shadow-mapSize={small ? [1024, 1024] : [2048, 2048]} shadow-bias={-.0003} shadow-normalBias={.04}
        shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60}
        shadow-camera-near={10} shadow-camera-far={600}
      />
      <primitive object={world.group} />
      <primitive object={world.ferry.group} />
      <primitive object={world.bike.group} />
      <Rings />
      <WorldContent />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO aoRadius={small ? 1.4 : 2} intensity={lowFx ? 0 : small ? 1.8 : 2.4} distanceFalloff={1} halfRes quality={lowFx ? 'performance' : 'medium'} />
        <Bloom luminanceThreshold={1} luminanceSmoothing={.2} intensity={.7} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <HueSaturation saturation={.18} />
        <BrightnessContrast contrast={.08} />
        <Vignette offset={.25} darkness={.55} />
        <SMAA />
      </EffectComposer>
    </>
  );
}
