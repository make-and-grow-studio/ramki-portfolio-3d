/*
 * Everything you read lives inside the city, beside Ramki's road:
 *   FloatingWords  — the greeting, words rising into the air over the bridge
 *   StreetLetters  — big extruded 3D letters standing on the street (ABOUT, WORK, THINKING, CONTACT)
 *   WorldPanel     — a dark glass panel standing in the scene, with real HTML text and buttons
 *   Billboard      — a project on two posts at the roadside
 * Each piece shows itself only while the bike is near it.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Text3D, Center } from '@react-three/drei';
import font from '../fonts/archivo-800.typeface.json';
import { AT, LENGTH, besideRoad, faceRoad, pointAt, ride } from '../journey/route';
import { CASES, CONTACT, HERO, NDA_NOTE, PERSON, PROJECTS, TICKER, type Project } from '../content';
import { useStore } from '../store';
import { sfx } from '../audio/sound';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const orange = new THREE.MeshStandardMaterial({ color: '#e4551c', roughness: .45 });
const cream = new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: .6 });
const post = new THREE.MeshStandardMaterial({ color: '#2a2c2e', roughness: .5, metalness: .4 });

/* ---------- floating greeting ---------- */
function Word({ text, pos, delay, at, mat, size = 1.6 }: { text: string; pos: [number, number, number]; delay: number; at: number; mat: THREE.Material; size?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const k = smooth(at - 34 + delay * 3, at - 14 + delay * 3, ride.d);
    g.current.position.set(pos[0], pos[1] - (1 - k) * 5, pos[2]);
    g.current.rotation.x = (1 - k) * 1.1;
    g.current.scale.setScalar(.001 + k);
    g.current.visible = k > .01 && ride.d < at + 60;
  });
  return (
    <group ref={g}>
      <Center><Text3D font={font as any} size={size} height={size * .28} curveSegments={6} bevelEnabled bevelSize={size * .02} bevelThickness={size * .03} castShadow material={mat}>{text}</Text3D></Center>
    </group>
  );
}

export function FloatingWords() {
  // over the promenade by Clarence Pier, facing the bike as it rides west along the seafront
  const at = AT.pier - 6;
  const p = pointAt(at + 17);
  const { size } = useThree();
  const fit = Math.max(.62, Math.min(1, size.width / size.height * 1.5)); // shrink the words on tall phone screens
  const words: [string, number, number, THREE.Material, number][] = [
    ["Hi,", -5.6, 9.4, cream, 2.3], ["I'm", -1.2, 9.4, cream, 2.3], ['Ramki.', 5.2, 9.4, cream, 2.3],
    ['I design how', -2.6, 6.6, orange, 1.6], ['products feel.', 3.0, 4.4, orange, 1.6],
  ];
  return (
    <group position={[p.x, 0, p.z]} rotation-y={faceRoad(at + 17)} scale={fit}>
      {words.map(([t, x, y, mat, s], i) => <Word key={t} text={t} pos={[x, y, 0]} delay={i} at={at} mat={mat} size={s} />)}
    </group>
  );
}

/* ---------- big letters standing on the street ---------- */
export function StreetLetters({ text, d, side = -1, turn = .5 }: { text: string; d: number; side?: number; turn?: number }) {
  const pos = besideRoad(d, side * 5.2);
  const g = useRef<THREE.Group>(null);
  useFrame(() => { if (g.current) g.current.visible = ride.d > d - 90 && ride.d < d + 25; });
  return (
    <group ref={g} position={pos} rotation-y={faceRoad(d, side * -turn)}>
      <Center bottom>
        <Text3D font={font as any} size={2.4} height={.9} curveSegments={6} bevelEnabled bevelSize={.05} bevelThickness={.06} castShadow receiveShadow material={orange}>{text}</Text3D>
      </Center>
    </group>
  );
}

/* ---------- a panel standing in the scene ---------- */
export function WorldPanel({ d, ahead = 0, side = 1, up = 3.4, turn = .35, range = [-40, 14], width = 460, children, dark = true }:
  { d: number; ahead?: number; side?: number; up?: number; turn?: number; range?: [number, number]; width?: number; children: ReactNode; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const { size } = useThree();
  const sheet = size.width < 760 && ahead > 0; // phones: stop panels become a sheet at the bottom of the screen
  if (size.width < 760) { side *= .15; turn = 0; }
  // `d` is where the auto stops for it; the panel itself stands `ahead` further up the road
  const pos = besideRoad(d + ahead, side * 3.6, up);
  const wasOn = useRef(false);
  useFrame(() => {
    if (sheet) { // phones: hand the content to the bottom sheet outside the 3D canvas
      const on = ride.d > d + range[0] && ride.d < d + range[1] && ride.crane < .2;
      if (on !== wasOn.current) {
        wasOn.current = on;
        const cur = useStore.getState().sheet;
        if (on) useStore.setState({ sheet: { key: d, node: children } });
        else if (cur?.key === d) useStore.setState({ sheet: null });
      }
      return;
    }
    const near = ride.d > d + range[0] - 30 && ride.d < d + range[1] + 30;
    if (near !== mounted) setMounted(near);
    const on = ride.d > d + range[0] && ride.d < d + range[1] && ride.crane < .2;
    if (ref.current) ref.current.classList.toggle('on', on);
  });
  if (sheet || !mounted) return null;
  return (
    <group position={pos} rotation-y={faceRoad(d + ahead, -side * turn)}>
      <Html transform distanceFactor={7} zIndexRange={[20, 0]}>
        <div ref={ref} className={`wp ${dark ? 'dark' : ''}`} style={{ width }}>{children}</div>
      </Html>
    </group>
  );
}

/* posts under a billboard */
function Posts({ d, side, h }: { d: number; side: number; h: number }) {
  const pos = besideRoad(d, side * 3.6);
  const rot = faceRoad(d, -side * .35);
  return (
    <group position={pos} rotation-y={rot}>
      {[-2.4, 2.4].map(x => <mesh key={x} position={[x, h / 2, -.12]} material={post} castShadow><cylinderGeometry args={[.09, .09, h, 8]} /></mesh>)}
    </group>
  );
}

function ProjectCard({ p }: { p: Project }) {
  const setCase = useStore(s => s.setCase);
  return (
    <article className="bb">
      {p.img && <img src={p.img} alt={p.imgAlt} loading="lazy" />}
      {p.phones && <div className="bb-phones">{p.phones.map(s => <img key={s} src={`img/nepty-${s}.webp`} alt="" />)}</div>}
      {p.nda && <div className="bb-nda"><span>{p.nda[0]}</span><b>{p.nda[1]}</b><small>{NDA_NOTE}</small></div>}
      <div className="bb-body">
        <span className="lbl"><b>{p.n}</b> {p.kind}</span>
        <h3>{p.title}</h3>
        <p>{p.text}</p>
        {(p.caseId || p.url) && <div className="acts">
          {p.caseId && <button className="btn sm brand" onClick={() => { setCase(p.caseId!); sfx.tick(); }}>{p.caseLabel}</button>}
          {p.url && <a className="btn sm light" href={p.url} target="_blank" rel="noopener">{p.urlLabel}</a>}
        </div>}
      </div>
    </article>
  );
}

export function Billboard({ p, d, side }: { p: Project; d: number; side: number }) {
  return (
    <>
      <Posts d={d} side={side} h={3.1} />
      <WorldPanel d={d} side={side} up={5.6} range={[-34, 4]} width={360}><ProjectCard p={p} /></WorldPanel>
    </>
  );
}

/* ---------- all content along the road ---------- */
export function WorldContent() {
  const about = AT.roundtower;
  const work = AT.gunwharf;
  // web projects line the road from Gunwharf, under the Spinnaker Tower, to the Dockyard gate
  const web = useMemo(() => PROJECTS.web.map((p, i) => ({ p, d: work + 12 + i * 20, side: i % 2 ? 1 : -1 })), [work]);
  const ent = AT.guildhall;
  // concepts on the way from the Dockyard to Guildhall Square
  const concepts = PROJECTS.concept.map((p, i) => ({ p, d: AT.thinking + 18 + i * 16, side: i % 2 ? 1 : -1 }));
  return (
    <>
      <FloatingWords />

      <StreetLetters text="ABOUT ME" d={about - 26} side={-1} />
      <WorldPanel d={about} ahead={14} side={-.4} up={5.4} turn={-.1} range={[-24, 8]} width={520}>
        <span className="lbl"><b>About</b> · Old Portsmouth, by the Round Tower</span>
        <h2>{CASES.about.t}</h2>
        <p className="lead">{CASES.about.lead}</p>
        <p>{HERO.lede[0]}<strong>{HERO.lede[1]}</strong>{HERO.lede[2]}</p>
        <p className="hand">{HERO.city}</p>
        <div className="acts"><button className="btn sm brand" onClick={() => useStore.getState().setCase('about')}>Open the notebook</button><a className="btn sm light" href={PERSON.resume} target="_blank" rel="noopener">Résumé ↗</a></div>
        <ul className="tick">{TICKER.map(t => <li key={t}>{t}</li>)}</ul>
      </WorldPanel>

      <StreetLetters text="WORK" d={work - 6} side={-1} turn={.6} />
      {web.map(w => <Billboard key={w.p.n} {...w} />)}

      <WorldPanel d={AT.warrior} ahead={16} side={-.6} up={6.2} turn={-.15} range={[-24, 8]} width={500}>
        <span className="lbl"><b>Case study 01</b> · beside HMS Warrior</span>
        <ProjectCard p={PROJECTS.case[0]} />
      </WorldPanel>
      <WorldPanel d={AT.victory} ahead={16} side={.6} up={6.2} turn={-.15} range={[-24, 8]} width={500}>
        <span className="lbl"><b>Case study 02</b> · by HMS Victory</span>
        <ProjectCard p={PROJECTS.case[1]} />
      </WorldPanel>

      <StreetLetters text="THINKING" d={AT.thinking - 34} side={1} turn={.45} />

      {PROJECTS.ent.map((p, i) => <Billboard key={p.n} p={p} d={ent - 8 + i * 22} side={i ? 1 : -1} />)}
      {concepts.map(c => <Billboard key={c.p.n} {...c} />)}

      <StreetLetters text="CONTACT" d={LENGTH - 44} side={-1} turn={.4} />
      <ContactPanel />
    </>
  );
}

function ContactPanel() {
  const { egg, say } = useStore();
  const copy = async (v: string) => { try { await navigator.clipboard.writeText(v); say(`Copied ${v}`); } catch { say(`Copy this: ${v}`); } };
  return (
    <WorldPanel d={LENGTH - 16} ahead={15} side={-.5} up={5.6} turn={-.1} range={[-24, 40]} width={500}>
      <span className="lbl"><b>{CONTACT.label[0]}</b> · University of Portsmouth, after dark</span>
      <p className="hand">{CONTACT.note}</p>
      <h2>{CONTACT.h2a} <em>{CONTACT.h2b}</em></h2>
      <div className="desk">
        <button onClick={() => useStore.getState().setCase('about')}><small>{CONTACT.notebook[0]}</small><b>{CONTACT.notebook[1]}</b></button>
        <a href={PERSON.resume} target="_blank" rel="noopener"><small>{CONTACT.cv[0]}</small><b>{CONTACT.cv[2]}</b></a>
        <button onClick={() => { sfx.pour(); if (!egg('coffee')) say('Refill. Still going.'); }}><small>Filter coffee · fuel</small><b>Refill ☕</b></button>
        <HoldSos />
      </div>
      <dl>
        <div><dt>Email</dt><dd>{PERSON.email}</dd><button className="btn sm light" onClick={() => copy(PERSON.email)}>Copy</button></div>
        <div><dt>Phone</dt><dd>{PERSON.phone}</dd><button className="btn sm light" onClick={() => copy(PERSON.tel)}>Copy</button></div>
        <div><dt>LinkedIn</dt><dd><a href={PERSON.linkedin} target="_blank" rel="noopener">{PERSON.linkedinLabel} ↗</a></dd></div>
      </dl>
    </WorldPanel>
  );
}

function HoldSos() {
  const { egg, say } = useStore();
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = () => {
    const t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / 3000); setP(k); if (k >= 1) { sfx.alarm(); egg('sos'); setP(0); return; } raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  const stop = () => { cancelAnimationFrame(raf.current); setP(0); };
  return (
    <button onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onClick={() => p === 0 && say('Hold it for three seconds.')} style={{ ['--p' as string]: p }} className="sos">
      <small>Alarm</small><b>Hold 3s</b>
    </button>
  );
}
