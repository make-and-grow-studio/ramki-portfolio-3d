/*
 * The page: a full-screen 3D ride. Like the reference, scrolling does not move a page;
 * it rides the motorcycle forward and back along the road (mouse wheel, trackpad,
 * touch drag, arrow keys, space). All content stands in the city (world/WorldContent.tsx).
 */
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Scene } from './world/Scene';
import { BEATS, TOTAL, pAtBeat, ride } from './journey/route';
import { BrushReveal } from './ui/BrushReveal';
import { CaseDialog, Menu, ScrollCue, StartGate, Toast, TopBar } from './ui/Chrome';
import { ThinkingPanel, ReaderText, Sheet } from './ui/Overlay';
import { useStore } from './store';
import { sfx } from './audio/sound';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export default function App() {
  // progress bar and scroll cue are updated directly (not through React state) so the 3D scene never re-renders mid-ride
  const bar = useRef<HTMLElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const small = Math.min(innerWidth, innerHeight) < 700;
  const maxDpr = small ? 1.5 : 1.75;
  const [dpr, setDpr] = useState(maxDpr);
  const [lowFx, setLowFx] = useState(false); // slower computers: no ambient occlusion or shadows, so the ride stays fluid

  /* input → ride.target */
  useEffect(() => {
    const blocked = () => { const s = useStore.getState(); return !s.started || s.menu || !!s.openCase; };
    const PX = TOTAL * 700; // wheel pixels for the whole ride
    const add = (px: number) => { ride.target = clamp(ride.target + px / PX); };
    const wheel = (e: WheelEvent) => {
      if (blocked() || (e.target as HTMLElement).closest('.wp, dialog')) return;
      e.preventDefault(); add(e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY);
    };
    let ty = 0, touching = false;
    const ts = (e: TouchEvent) => { if ((e.target as HTMLElement).closest('.wp')) return; touching = true; ty = e.touches[0].clientY; };
    const tm = (e: TouchEvent) => { if (!touching || blocked()) return; const y = e.touches[0].clientY; add((ty - y) * 2.2); ty = y; };
    const te = () => { touching = false; };
    const key = (e: KeyboardEvent) => {
      if (blocked() || (e.target as HTMLElement).closest('input,textarea,button,a')) return;
      const step = innerHeight * .9;
      if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); add(step); }
      if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); add(-step); }
      if (e.key === 'Home') ride.target = 0;
      if (e.key === 'End') ride.target = 1;
    };
    const pm = (e: PointerEvent) => { ride.px = e.clientX / innerWidth * 2 - 1; ride.py = -(e.clientY / innerHeight * 2 - 1); };
    addEventListener('wheel', wheel, { passive: false });
    addEventListener('touchstart', ts, { passive: true });
    addEventListener('touchmove', tm, { passive: true });
    addEventListener('touchend', te);
    addEventListener('keydown', key);
    addEventListener('pointermove', pm);
    return () => { removeEventListener('wheel', wheel); removeEventListener('touchstart', ts); removeEventListener('touchmove', tm); removeEventListener('touchend', te); removeEventListener('keydown', key); removeEventListener('pointermove', pm); };
  }, []);

  /* interface updates that follow the ride: current stop, scroll cue, progress bar */
  useEffect(() => {
    let raf = 0, lastStop = -2;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      // the ride itself advances in the 3D frame loop (Scene.tsx); this loop only updates the interface
      const beat = BEATS.find(b => b.id === ride.beat), k = ride.k;
      const stop = beat && k > .12 && k < .92 ? BEATS.indexOf(beat) : -1;
      if (stop !== lastStop) { if (stop >= 0 && lastStop !== -2) sfx.whoosh(); lastStop = stop; useStore.getState().setStop(stop); }
      if (bar.current) bar.current.style.transform = `scaleX(${ride.p})`;
      cue.current?.classList.toggle('on', useStore.getState().started && ride.p < .004);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // handy for testing in the browser console: __ride.jump('about')
  (window as any).__ride = { ride, pAtBeat, jump: (id: string, at = .55) => { ride.target = ride.p = pAtBeat(id, at); ride.snap = true; } };
  const goTo = (id: string) => { ride.target = ride.p = id === 'start' ? 0 : pAtBeat(id, .55); ride.snap = true; }; // menu: jump straight there
  return (
    <>
      <div className="stage" role="img" aria-label="A motorcycle ride through Portsmouth: along the Southsea seafront past Clarence Pier, Old Portsmouth and the Round Tower, Gunwharf Quays under the Spinnaker Tower, HMS Warrior and HMS Victory in the Historic Dockyard, Guildhall Square, and the University at night.">
        <Canvas shadows flat dpr={dpr} camera={{ fov: 46, near: .5, far: 4000 }} gl={{ antialias: false, powerPreference: 'high-performance' }}>
          {/* if the frame rate drops, render at a lower resolution rather than stutter */}
          <PerformanceMonitor onDecline={() => { if (dpr > 1) setDpr(1); else setLowFx(true); }} onIncline={() => setDpr(maxDpr)} flipflops={4} onFallback={() => { setDpr(1); setLowFx(true); }} />
          <Suspense fallback={null}><Scene lowFx={lowFx} /></Suspense>
        </Canvas>
      </div>
      <BrushReveal />
      <ScrollCue ref={cue} />
      <TopBar />
      <Menu goTo={goTo} />
      <ThinkingPanel />
      <Sheet />
      <div className="ride-bar" aria-hidden="true"><i ref={bar} /></div>
      <ReaderText />
      <Toast />
      <CaseDialog />
      <StartGate />
    </>
  );
}
