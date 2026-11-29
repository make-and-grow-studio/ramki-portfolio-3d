/*
 * The page: a fixed 3D canvas behind, scrolling chapters in front.
 * Scroll position → journey.u (which stop the camera heads to) and journey.reveal (brush strokes).
 */
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Scene } from './world/Scene';
import { STOPS, journey } from './journey/stops';
import { Chapters, SECTION_VH } from './ui/Chapters';
import { BrushReveal } from './ui/BrushReveal';
import { CaseDialog, Menu, ScrollCue, StartGate, TitleBlock, Toast, TopBar } from './ui/Chrome';
import { useStore } from './store';
import { sfx } from './audio/sound';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export default function App() {
  const started = useStore(s => s.started);
  const setStop = useStore(s => s.setStop);
  const [active, setActive] = useState<number[]>(() => STOPS.map(() => 0));
  const [progress, setProgress] = useState(0);
  const [cue, setCue] = useState(true);
  const lastStop = useRef(0);

  /* scroll → journey, every frame */
  useEffect(() => {
    let raf = 0, prevKey = '';
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const vh = innerHeight, y = scrollY;
      let top = 0, i = 0, f = 0;
      for (let k = 0; k < SECTION_VH.length; k++) {
        const h = SECTION_VH[k] * vh;
        if (y >= top - 1 || k === 0) { i = k; f = clamp((y - top) / (h - vh)); }
        top += h;
      }
      if (i === 0) { journey.reveal = clamp(f / .5); journey.u = 0; }
      else { journey.reveal = 1; journey.u = i - 1 + ease(clamp(f / .5)); }
      const on = STOPS.map((_, k) => (k === i && (k === 0 ? f > .42 : f > .4) ? 1 : 0));
      const key = on.join('');
      if (key !== prevKey) { prevKey = key; setActive(on); }
      const stop = Math.round(journey.u);
      if (stop !== lastStop.current) { lastStop.current = stop; setStop(stop); sfx.whoosh(); }
      setProgress(Math.round(y / Math.max(1, document.documentElement.scrollHeight - vh) * 200) / 200);
      setCue(y < vh * .15);
    };
    loop();
    const pm = (e: PointerEvent) => { journey.px = e.clientX / innerWidth * 2 - 1; journey.py = -(e.clientY / innerHeight * 2 - 1); };
    addEventListener('pointermove', pm);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', pm); };
  }, [setStop]);

  useEffect(() => { document.body.classList.toggle('locked', !started); }, [started]);

  /* jump to a chapter: land where its panel is showing */
  const goTo = useCallback((i: number) => {
    let top = 0; for (let k = 0; k < i; k++) top += SECTION_VH[k] * innerHeight;
    const h = SECTION_VH[i] * innerHeight;
    window.scrollTo({ top: top + (h - innerHeight) * .62, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, []);

  /* in-page links (#work, #contact) go through the journey too */
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href^="#"]'); if (!a) return;
      const id = a.getAttribute('href')!.slice(1); const i = STOPS.findIndex(s => s.id === id);
      if (i >= 0) { e.preventDefault(); goTo(i); }
    };
    addEventListener('click', click); return () => removeEventListener('click', click);
  }, [goTo]);

  const small = Math.min(innerWidth, innerHeight) < 700;
  return (
    <>
      <div className="stage" aria-label="Interactive 3D model of Madurai: the Meenakshi Amman temple with its four gopurams, the Golden Lotus tank, the Vandiyur Mariamman Teppakulam, Thirumalai Nayakkar Mahal, the Vaigai river, Madurai Junction, the Gandhi Memorial Museum and Thiruparankundram hill. The light moves from sunrise to night as you scroll." role="img">
        <Canvas shadows dpr={[1, small ? 1.5 : 2]} camera={{ fov: small ? 52 : 40, near: 1, far: 5000, position: STOPS[0].pos }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
          <Suspense fallback={null}><Scene /></Suspense>
        </Canvas>
      </div>
      <BrushReveal />
      <ScrollCue visible={started && cue} />
      <TopBar goTo={goTo} />
      <Menu goTo={goTo} />
      <Chapters active={active} />
      <TitleBlock progress={progress} />
      <Toast />
      <CaseDialog />
      <StartGate />
    </>
  );
}
