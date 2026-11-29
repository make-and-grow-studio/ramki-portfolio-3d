/*
 * The 3D scene. Builds Madurai once, then every frame:
 *  - drives Ramki's auto-rickshaw to the current distance along the road
 *  - follows it with a chase camera (or cranes up above the temple for Thinking)
 *  - sets the time of day (sun, sky, fog, lamps) from where the ride is
 *  - renders through a cinematic pass: ambient occlusion, bloom, AgX tone mapping, vignette
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Sky, Stars } from '@react-three/drei';
import { EffectComposer, N8AO, Bloom, ToneMapping, Vignette, SMAA, HueSaturation, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { STREETS, TEMPLE, PARANKUNDRAM, TEPPAKULAM, MAHAL } from './layout';
import { buildTemple } from './temple';
import { buildGandhi, buildHills, buildJunction, buildMahal, buildRiver, buildTeppakulam, buildTrain } from './landmarks';
import { buildCity, buildGround } from './city';
import { buildAuto } from './auto';
import { M } from './kit';
import { WorldContent } from './WorldContent';
import { hourAt, pointAt, ride, stepRide, tangentAt } from '../journey/route';
import { useStore } from '../store';
import { sfx, audioState } from '../audio/sound';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const daylight = (h: number) => smooth(5.6, 7.0, h) * (1 - smooth(17.9, 19.1, h));
const warmth = (h: number) => Math.min(1, Math.exp(-((h - 6.6) ** 2) / .7) + Math.exp(-((h - 18.0) ** 2) / 1.4));

/* Thinking: the six rings drawn on the city, from the temple walls out to the Veli streets */
const RING_HALVES = [Math.max(TEMPLE.w, TEMPLE.d) / 2 + 1, ...STREETS.map(s => s.half)];
function Rings() {
  const layer = useStore(s => s.layer);
  const g = useRef<THREE.Group>(null);
  const geos = useMemo(() => RING_HALVES.map(h => {
    const w = 1.1, s = new THREE.Shape();
    s.moveTo(-h - w, -h - w); s.lineTo(h + w, -h - w); s.lineTo(h + w, h + w); s.lineTo(-h - w, h + w); s.closePath();
    const hole = new THREE.Path(); hole.moveTo(-h + w, -h + w); hole.lineTo(-h + w, h - w); hole.lineTo(h - w, h - w); hole.lineTo(h - w, -h + w); hole.closePath();
    s.holes.push(hole);
    return new THREE.ShapeGeometry(s);
  }), []);
  useFrame(() => { if (g.current) g.current.visible = ride.crane > .55; });
  return (
    <group ref={g}>
      {geos.map((geo, i) => (
        <mesh key={i} geometry={geo} rotation-x={-Math.PI / 2} position-y={i === 0 ? 6 : .7} renderOrder={10}>
          <meshBasicMaterial color={i === layer ? '#ff6a2a' : '#ffffff'} transparent opacity={i === layer ? 1 : .4} depthTest={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* While the auto is stopped, the camera turns and rises towards the landmark of that stop. */
const FOCUS: Record<string, { look: THREE.Vector3; rise: number; pull: number }> = {
  about: { look: new THREE.Vector3(0, 9, -15), rise: 1.2, pull: .3 },
  nepty: { look: new THREE.Vector3(TEPPAKULAM.x - 4, 2, TEPPAKULAM.z + 6), rise: 6.5, pull: .32 },
  eivaa: { look: new THREE.Vector3(MAHAL.x, 7, MAHAL.z), rise: 3.5, pull: .3 },
  contact: { look: new THREE.Vector3(PARANKUNDRAM.x + 2, 14, PARANKUNDRAM.z - 30), rise: 2.5, pull: .25 },
};

export function Scene() {
  const { camera, scene, size } = useThree();
  const sky = useRef<any>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stars = useRef<THREE.Points>(null);
  const small = size.width < 760;

  const world = useMemo(() => {
    const group = new THREE.Group();
    const city = buildCity();
    const hills = buildHills();
    const train = buildTrain();
    const auto = buildAuto();
    group.add(buildGround(), buildTemple(), city.group, buildTeppakulam(), buildMahal(), buildRiver(), buildGandhi(), buildJunction(), hills.group);
    // headlight for the evening part of the ride
    const head = new THREE.SpotLight('#ffe2a8', 0, 40, .5, .6, 1.4);
    head.position.set(0, 1.3, 1.3); head.target.position.set(0, 0, 12); auto.group.add(head, head.target);
    return { group, city, hills, train, auto, head };
  }, []);

  const fog = useMemo(() => { const f = new THREE.Fog('#e8c3a4', 120, 700); scene.fog = f; return f; }, [scene]);
  const tmp = useMemo(() => ({
    v: new THREE.Vector3(), t: new THREE.Vector3(), cam: new THREE.Vector3(), look: new THREE.Vector3(), s: new THREE.Vector3(),
    camS: new THREE.Vector3(), lookS: new THREE.Vector3(), c: new THREE.Color(),
    dusk: new THREE.Color('#e9b391'), night: new THREE.Color('#1a2238'), day: new THREE.Color('#dfe3df'),
    aerialPos: new THREE.Vector3(0, 215, 34), aerialLook: new THREE.Vector3(0, 0, 4),
    first: true,
  }), []);

  useFrame((state, dt) => {
    dt = Math.min(dt, .05);
    stepRide(dt);
    /* ---- the auto-rickshaw ---- */
    if (ride.snap) { tmp.first = true; ride.snap = false; }
    const d = ride.d;
    pointAt(d, tmp.v); tangentAt(d, tmp.t);
    const a = world.auto;
    a.group.position.copy(tmp.v);
    const yaw = Math.atan2(tmp.t.x, tmp.t.z);
    let dy = yaw - a.group.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    a.group.rotation.y += tmp.first ? dy : dy * (1 - Math.exp(-dt * 8));
    const speed = Math.abs(d - (a.group.userData.lastD ?? d)) / Math.max(dt, 1e-3);
    a.group.userData.lastD = d;
    a.wheels.forEach(w => (w.rotation.x += speed * dt / .37));
    const t = state.clock.elapsedTime;
    a.body.position.y = Math.sin(t * 22) * .012 * Math.min(1, speed / 6) + Math.sin(t * 3) * .006;
    a.body.rotation.z = -dy * .6; // lean into turns
    a.head.rotation.y = Math.sin(t * .5) * .3 * (speed < 1 ? 1 : .2); // looks around when stopped

    /* ---- chase camera, with a crane up over the temple for Thinking ---- */
    const back = small ? 12.5 : 11.5, high = small ? 4.6 : 4.2;
    tmp.cam.copy(tmp.v).addScaledVector(tmp.t, -back).setY(high);
    tmp.look.copy(tmp.v).addScaledVector(tmp.t, 16).setY(2.6);
    tmp.cam.x += ride.px * .9; tmp.cam.y += ride.py * .45;
    const F = FOCUS[ride.beat];
    if (F) { const wgt = smooth(0, .3, ride.k) * (1 - smooth(.85, 1, ride.k)); tmp.look.lerp(F.look, wgt * F.pull * (small ? 0 : 1)); tmp.cam.y += wgt * F.rise; }
    const c = ride.crane, ce = c * c * (3 - 2 * c);
    tmp.cam.lerp(tmp.aerialPos, ce); tmp.look.lerp(tmp.aerialLook, ce);
    const k = tmp.first ? 1 : 1 - Math.exp(-dt * 4.5);
    tmp.first = false;
    tmp.camS.lerp(tmp.cam, k); tmp.lookS.lerp(tmp.look, k);
    camera.position.copy(tmp.camS); camera.lookAt(tmp.lookS);
    const cam = camera as THREE.PerspectiveCamera;
    const fov = (small ? 58 : 46) - ce * 6;
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // in the aerial view, slide the map aside so the Thinking panel fits next to it
    const sx = small ? 0 : -.2 * ce, sy = small ? .22 * ce : 0;
    cam.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height);

    /* ---- time of day ---- */
    const h = hourAt(d), day = daylight(h), w = warmth(h), night = 1 - day;
    const ang = (h - 6) / 12 * Math.PI;
    tmp.s.set(Math.cos(ang), Math.max(Math.sin(ang), -.2), .35).normalize();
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
    fog.near = 120 + ce * 200; fog.far = 700 + ce * 400;
    if (stars.current) (stars.current.material as THREE.PointsMaterial).opacity = smooth(.4, 1, night);
    const lamps = smooth(.3, .85, night);
    (world.city.lights.material as THREE.PointsMaterial).opacity = lamps;
    M.lamp.opacity = lamps;
    world.hills.lampLight.intensity = lamps * 400;
    world.head.intensity = lamps * 60;
    audioState.day = day;

    world.train.update(t);
  });

  const onTrain = (e: any) => { e.stopPropagation(); sfx.whistle(); if (!useStore.getState().egg('train')) useStore.getState().say('Whistle!'); };
  const onHill = (e: any) => { e.stopPropagation(); if (daylight(hourAt(ride.d)) < .5) { sfx.bell(); useStore.getState().egg('temple'); } };

  return (
    <>
      <Sky ref={sky} distance={4000} turbidity={7} rayleigh={1.6} mieCoefficient={.006} mieDirectionalG={.86} />
      <Stars ref={stars as any} radius={900} depth={200} count={2500} factor={12} fade />
      <hemisphereLight ref={hemi} args={['#dfe8ff', '#7a6248', .9]} />
      <directionalLight
        ref={sun} castShadow intensity={3}
        shadow-mapSize={small ? [1024, 1024] : [2048, 2048]} shadow-bias={-.0003} shadow-normalBias={.04}
        shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70}
        shadow-camera-near={10} shadow-camera-far={600}
      />
      <primitive object={world.group} />
      <primitive object={world.auto.group} />
      <primitive object={world.train.group} onClick={onTrain} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')} />
      <mesh position={[PARANKUNDRAM.x + 6, 8, PARANKUNDRAM.z - 40]} onClick={onHill}>
        <boxGeometry args={[10, 16, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Rings />
      <WorldContent />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO aoRadius={small ? 1.6 : 2.2} intensity={small ? 2 : 2.6} distanceFalloff={1} halfRes />
        <Bloom luminanceThreshold={1} luminanceSmoothing={.2} intensity={.7} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <HueSaturation saturation={.22} />
        <BrightnessContrast contrast={.08} />
        <Vignette offset={.25} darkness={.55} />
        <SMAA />
      </EffectComposer>
    </>
  );
}
