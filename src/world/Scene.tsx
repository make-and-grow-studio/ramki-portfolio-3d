/*
 * The 3D scene. Builds Madurai once, then every frame:
 *  - moves the camera along the journey (smoothed, with a little pointer parallax)
 *  - sets the time of day (sun, sky, fog, night lights) from the camera's position
 *  - runs the train and the water shimmer
 */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Sky, Stars } from '@react-three/drei';
import { STOPS, journey } from '../journey/stops';
import { PLACES, PARANKUNDRAM, STREETS, TEMPLE, TEPPAKULAM, MAHAL, RIVER, JUNCTION, GANDHI } from './layout';
import { buildTemple } from './temple';
import { buildGandhi, buildHills, buildJunction, buildMahal, buildRiver, buildTeppakulam, buildTrain } from './landmarks';
import { buildCity, buildGround } from './city';
import { M } from './kit';
import { useStore } from '../store';
import { sfx, audioState } from '../audio/sound';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const daylight = (h: number) => smooth(5.6, 7.0, h) * (1 - smooth(17.6, 19.0, h));
const warmth = (h: number) => Math.min(1, Math.exp(-((h - 6.6) ** 2) / .7) + Math.exp(-((h - 17.9) ** 2) / .8));

/* Camera curve through all stops */
const posCurve = new THREE.CatmullRomCurve3(STOPS.map(s => new THREE.Vector3(...s.pos)), false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3(STOPS.map(s => new THREE.Vector3(...s.look)), false, 'centripetal');
const hourAt = (u: number) => { const i = Math.floor(clamp(u, 0, STOPS.length - 1.001)); const f = u - i; return STOPS[i].hour + (STOPS[Math.min(i + 1, STOPS.length - 1)].hour - STOPS[i].hour) * f; };

/* Where each place tag hangs */
const TAGS: Record<string, [number, number, number]> = {
  temple: [TEMPLE.x, 21, TEMPLE.z + 15],
  streets: [0, 24, 0],
  teppakulam: [TEPPAKULAM.x, 10, TEPPAKULAM.z],
  mahal: [MAHAL.x, 20, MAHAL.z - 8],
  vaigai: [20, 8, RIVER.z],
  junction: [JUNCTION.x, 14, JUNCTION.z],
  gandhi: [GANDHI.x, 15, GANDHI.z],
  parankundram: [PARANKUNDRAM.x - 2, 34, PARANKUNDRAM.z - 4],
};

/* The six thinking rings: the temple wall, then the five concentric streets */
const RING_HALVES = [Math.max(TEMPLE.w, TEMPLE.d) / 2 + 1, ...STREETS.map(s => s.half)];
function Rings() {
  const layer = useStore(s => s.layer);
  const stop = useStore(s => s.stop);
  const show = STOPS[stop]?.id === 'thinking';
  const geos = useMemo(() => RING_HALVES.map(h => {
    const w = 1.2, g = new THREE.Shape();
    g.moveTo(-h - w, -h - w); g.lineTo(h + w, -h - w); g.lineTo(h + w, h + w); g.lineTo(-h - w, h + w); g.closePath();
    const hole = new THREE.Path(); hole.moveTo(-h + w, -h + w); hole.lineTo(-h + w, h - w); hole.lineTo(h - w, h - w); hole.lineTo(h - w, -h + w); hole.closePath();
    g.holes.push(hole);
    return new THREE.ShapeGeometry(g);
  }), []);
  return (
    <group visible={show}>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} rotation-x={-Math.PI / 2} position-y={i === 0 ? 6 : .6} renderOrder={10}>
          <meshBasicMaterial color={i === layer ? '#e4551c' : '#ffffff'} transparent opacity={i === layer ? .95 : .35} depthTest={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function PlaceTag() {
  const stop = useStore(s => s.stop);
  const id = STOPS[stop]?.place;
  if (!id || !TAGS[id]) return null;
  const p = PLACES[id as keyof typeof PLACES];
  return (
    <Html position={TAGS[id]} center zIndexRange={[5, 0]} key={id}>
      <div className="place-tag"><b>{p.name}</b><span>{p.sub}</span></div>
    </Html>
  );
}

export function Scene() {
  const { camera, scene, size } = useThree();
  const sky = useRef<any>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stars = useRef<THREE.Points>(null);

  const world = useMemo(() => {
    const ground = buildGround();
    const temple = buildTemple();
    const city = buildCity();
    const hills = buildHills();
    const train = buildTrain();
    const group = new THREE.Group();
    group.add(ground, temple, city.group, buildTeppakulam(), buildMahal(), buildRiver(), buildGandhi(), buildJunction(), hills.group);
    return { group, city, hills, train };
  }, []);

  const fog = useMemo(() => { const f = new THREE.Fog('#cfd8dc', 260, 1100); scene.fog = f; return f; }, [scene]);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(), day: new THREE.Color('#d7dee0'), dusk: new THREE.Color('#e9b391'), night: new THREE.Color('#0e1626') }), []);

  useFrame((state, dt) => {
    // ---- camera along the journey ----
    const k = 1 - Math.exp(-dt * 2.4);
    journey.cur += (journey.u - journey.cur) * k;
    const u = clamp(journey.cur, 0, STOPS.length - 1);
    const t = u / (STOPS.length - 1);
    posCurve.getPoint(t, tmp.p); lookCurve.getPoint(t, tmp.l);
    const par = 1 - smooth(7.5, 8.2, u) * .8; // less parallax over the top-down map
    tmp.p.x += journey.px * 3 * par; tmp.p.y += journey.py * 1.5 * par;
    camera.position.copy(tmp.p); camera.lookAt(tmp.l);

    // ---- framing: slide the picture so the landmark sits beside the text panel ----
    const i0 = Math.floor(Math.min(u, STOPS.length - 1.001)), fr = u - i0;
    const A = STOPS[i0].shift, B = STOPS[Math.min(i0 + 1, STOPS.length - 1)].shift;
    const mobile = size.width < 760;
    const sx = mobile ? 0 : A[0] + (B[0] - A[0]) * fr;
    const sy = mobile ? .17 : A[1] + (B[1] - A[1]) * fr;
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height);

    // ---- time of day ----
    const h = hourAt(u), day = daylight(h), w = warmth(h), night = 1 - day;
    const a = (h - 6) / 12 * Math.PI;
    tmp.s.set(Math.cos(a), Math.max(Math.sin(a), -.25), .45).normalize();
    if (sky.current) sky.current.material.uniforms.sunPosition.value.copy(tmp.s);
    if (sun.current) {
      sun.current.position.copy(tmp.l).addScaledVector(tmp.s, 300);
      sun.current.target.position.copy(tmp.l); sun.current.target.updateMatrixWorld();
      sun.current.intensity = 3.2 * smooth(-.02, .25, Math.sin(a));
      sun.current.color.set('#ffffff').lerp(tmp.c.set('#ff9a5a'), w * .9);
    }
    if (hemi.current) {
      hemi.current.intensity = .55 + day * .55;
      hemi.current.color.set(night > .5 ? '#7d8fd0' : '#dfe8ff').lerp(tmp.c.set('#ffb37e'), w * .5);
    }
    fog.color.copy(tmp.day).lerp(tmp.dusk, w).lerp(tmp.night, smooth(.35, 1, night));
    if (stars.current) (stars.current.material as THREE.PointsMaterial).opacity = smooth(.4, 1, night);
    (world.city.lights.material as THREE.PointsMaterial).opacity = smooth(.35, .9, night);
    M.lamp.opacity = smooth(.4, .9, night);
    world.hills.lampLight.intensity = smooth(.4, .9, night) * 300;
    state.gl.toneMappingExposure = 1 - night * .1;
    audioState.day = day;

    // ---- life ----
    world.train.update(state.clock.elapsedTime);
  });

  const onTrain = (e: any) => { e.stopPropagation(); sfx.whistle(); if (!useStore.getState().egg('train')) useStore.getState().say('Whistle!'); };
  const onHill = (e: any) => {
    e.stopPropagation();
    if (daylight(hourAt(journey.cur)) < .5) { sfx.bell(); useStore.getState().egg('temple'); }
  };

  return (
    <>
      <Sky ref={sky} distance={4000} turbidity={6} rayleigh={1.4} mieCoefficient={.006} mieDirectionalG={.85} />
      <Stars ref={stars as any} radius={900} depth={200} count={2500} factor={12} fade />
      <hemisphereLight ref={hemi} args={['#dfe8ff', '#6b5a3e', .9]} />
      <directionalLight
        ref={sun} castShadow intensity={3}
        shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.05}
        shadow-camera-left={-110} shadow-camera-right={110} shadow-camera-top={110} shadow-camera-bottom={-110}
        shadow-camera-near={10} shadow-camera-far={700}
      />
      <primitive object={world.group} />
      <primitive object={world.train.group} onClick={onTrain} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')} />
      <mesh position={[PARANKUNDRAM.x + 6, 8, PARANKUNDRAM.z - 40]} onClick={onHill}>
        <boxGeometry args={[10, 16, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Rings />
      <PlaceTag />
    </>
  );
}
