/*
 * Brush-stroke reveal.
 * A sheet of paper covers the 3D city. As you scroll the first chapter, painted strokes
 * wipe the paper away from the centre outwards, until the whole city shows.
 * Scrolling back up paints the paper back. Reduced motion: no paper at all.
 */
import { useEffect, useRef } from 'react';
import { ride as journey } from '../journey/route';

/* One bristle stamp: many thin streaks of varying strength, soft at the ends. */
function makeStamp() {
  const c = document.createElement('canvas'); c.width = 96; c.height = 96;
  const x = c.getContext('2d')!;
  for (let i = 0; i < 140; i++) {
    const y = 4 + Math.random() * 88;
    const edge = Math.min(y - 4, 92 - y) / 44; // weaker at the stroke's edges
    x.strokeStyle = `rgba(0,0,0,${(.25 + Math.random() * .75) * Math.min(1, edge * 2.2)})`;
    x.lineWidth = .6 + Math.random() * 2.4;
    x.beginPath(); x.moveTo(Math.random() * 20, y); x.lineTo(76 + Math.random() * 20, y + (Math.random() - .5) * 3); x.stroke();
  }
  return c;
}

type P = [number, number];
interface Stroke { a: P; b: P; c: P; d: P; w: number; t0: number; t1: number }

/* Strokes in screen fractions (0–1), ordered from the centre outwards. */
const STROKES: Stroke[] = [
  { a: [.38, .62], b: [.45, .35], c: [.55, .45], d: [.62, .3], w: .16, t0: .0, t1: .22 },
  { a: [.3, .45], b: [.45, .6], c: [.58, .58], d: [.7, .48], w: .2, t0: .08, t1: .3 },
  { a: [.42, .78], b: [.48, .5], c: [.62, .62], d: [.6, .24], w: .17, t0: .14, t1: .36 },
  { a: [.2, .3], b: [.4, .42], c: [.6, .2], d: [.82, .36], w: .22, t0: .22, t1: .46 },
  { a: [.18, .7], b: [.38, .82], c: [.62, .7], d: [.86, .74], w: .24, t0: .3, t1: .54 },
  { a: [.1, .5], b: [.3, .36], c: [.5, .7], d: [.92, .52], w: .26, t0: .38, t1: .62 },
  { a: [.28, .05], b: [.5, .2], c: [.68, .02], d: [.96, .16], w: .26, t0: .46, t1: .7 },
  { a: [.04, .92], b: [.3, .78], c: [.6, 1.0], d: [.98, .9], w: .3, t0: .52, t1: .76 },
  { a: [.0, .2], b: [.12, .5], c: [.04, .7], d: [.16, 1.0], w: .3, t0: .58, t1: .82 },
  { a: [.86, .0], b: [.98, .3], c: [.88, .6], d: [1.0, .98], w: .32, t0: .62, t1: .86 },
  { a: [.0, .02], b: [.4, .1], c: [.7, -.04], d: [1.0, .06], w: .3, t0: .7, t1: .92 },
  { a: [.0, .5], b: [.4, .4], c: [.6, .6], d: [1.0, .5], w: .5, t0: .8, t1: 1 },
];

const bez = (s: Stroke, t: number): P => {
  const u = 1 - t;
  return [
    u * u * u * s.a[0] + 3 * u * u * t * s.b[0] + 3 * u * t * t * s.c[0] + t * t * t * s.d[0],
    u * u * u * s.a[1] + 3 * u * u * t * s.b[1] + 3 * u * t * t * s.c[1] + t * t * t * s.d[1],
  ];
};

export function BrushReveal() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const x = cv.getContext('2d')!;
    const stamp = makeStamp();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = -1, raf = 0, W = 0, H = 0;
    const size = () => {
      const dpr = Math.min(devicePixelRatio, 1.5);
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); last = -1;
    };
    size(); addEventListener('resize', size);
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#e9e5dc';
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const r = reduce ? 1 : Math.round(journey.reveal * 400) / 400;
      if (r === last) return; last = r;
      cv.style.display = r >= 1 ? 'none' : 'block';
      if (r >= 1) return;
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = paper; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'destination-out';
      const m = Math.min(W, H) * 1.15;
      for (const s of STROKES) {
        const k = Math.max(0, Math.min(1, (r - s.t0) / (s.t1 - s.t0)));
        if (k <= 0) continue;
        const steps = Math.ceil(90 * k);
        for (let i = 0; i <= steps; i++) {
          const t = (i / 90);
          if (t > k) break;
          const [px, py] = bez(s, t), [qx, qy] = bez(s, Math.min(1, t + .01));
          const ang = Math.atan2((qy - py) * H, (qx - px) * W);
          const taper = Math.min(1, t * 8, (k - t) * 10 + .35); // narrow at the start and at the wet tip
          const w = s.w * m * taper;
          x.save(); x.translate(px * W, py * H); x.rotate(ang);
          x.drawImage(stamp, -w * .35, -w / 2, w * .7, w);
          x.restore();
        }
      }
    };
    draw();
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  }, []);
  return <canvas ref={ref} className="brush" aria-hidden="true" />;
}
