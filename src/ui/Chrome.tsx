/* Interface around the 3D world: start gate, top bar, menu, title block, toast, case dialog. */
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { CASES, EGGS, PERSON } from '../content';
import { STOPS } from '../journey/stops';
import { setSoundOn, sfx } from '../audio/sound';

/* ---------- logo: the "ramki" wordmark from the previous site ---------- */
export const Logo = () => (
  <svg viewBox="0 0 1040 410" role="img" aria-label="ramki" className="logo-svg">
    <defs><clipPath id="rkK"><rect x="621" y="140" width="200" height="160" /></clipPath></defs>
    <g transform="translate(40 40)" fill="none" stroke="currentColor" strokeWidth="46" strokeLinecap="butt">
      <path d="M60 300V218a55 55 0 0 1 55-55h23" /><circle cx="240" cy="220" r="57" /><path d="M297 140v160" />
      <path d="M367 300V140M367 300V205a46 46 0 0 1 92 0v95M459 205a46 46 0 0 1 92 0v95" />
      <path d="M621 300V40" /><g clipPath="url(#rkK)" strokeWidth="44"><path d="M627 246 753 106" /><path d="M665 212 757 330" /></g>
      <path d="M805 300V140" /><circle cx="805" cy="78" r="36" stroke="#e4551c" strokeWidth="17" />
      <polygon points="839.5,112.5 869.5,180 879.5,158.4 901.7,177.9 911.7,167.3 890,148.8 910.4,139.7" fill="#e4551c" stroke="#e4551c" strokeWidth="5" strokeLinejoin="round" />
    </g>
  </svg>
);

/* ---------- start gate ---------- */
export function StartGate() {
  const started = useStore(s => s.started);
  const start = useStore(s => s.start);
  const [n, setN] = useState(0);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let v = 0; const id = setInterval(() => { v = Math.min(100, v + 3 + Math.random() * 7); setN(Math.round(v)); if (v >= 100) clearInterval(id); }, 60);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (started) { const t = setTimeout(() => setGone(true), 900); return () => clearTimeout(t); } }, [started]);
  if (gone) return null;
  const go = (snd: boolean) => { start(snd); setSoundOn(snd); window.scrollTo(0, 0); };
  return (
    <div className={`gate ${started ? 'out' : ''}`}>
      <div className="gate-inner">
        <div className="gate-logo"><Logo /></div>
        <div className="gate-count" aria-live="polite">{n}</div>
        <p className="gate-sub">A day in Madurai, from sunrise to the temple lamps.</p>
        <div className="gate-btns" style={{ opacity: n >= 100 ? 1 : .25, pointerEvents: n >= 100 ? 'auto' : 'none' }}>
          <button className="btn brand" onClick={() => go(true)}>Start with sound</button>
          <button className="btn ghost" onClick={() => go(false)}>Start in silence</button>
        </div>
        <p className="gate-hint">For the best experience, turn your sound on</p>
      </div>
    </div>
  );
}

/* ---------- scroll cue shown on the paper before the reveal ---------- */
export function ScrollCue({ visible }: { visible: boolean }) {
  return <div className={`scroll-cue ${visible ? 'on' : ''}`} aria-hidden="true"><span>Scroll</span><i /></div>;
}

/* ---------- top bar ---------- */
export function TopBar({ goTo }: { goTo: (i: number) => void }) {
  const { sound, setSound, menu, setMenu, eggs, say } = useStore();
  const total = Object.keys(EGGS).length;
  const toggleSound = () => { setSound(!sound); setSoundOn(!sound); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'm' && !(e.target as HTMLElement).closest('input,textarea')) toggleSound(); if (e.key === 'Escape') setMenu(false); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const hint = () => { const left = Object.keys(EGGS).filter(k => !eggs.includes(k)); say(left.length ? `${eggs.length}/${total} · Hint: ${EGGS[left[0]][1]}.` : `${total}/${total} · All found. Thank you for playing.`); };
  return (
    <header className="topbar">
      <button className="logo" onClick={() => goTo(0)} aria-label="Ramki — back to the start"><Logo /><span>UX</span></button>
      <div className="tb-right">
        <button className="chip-btn" onClick={hint} title="Hidden details in the city">Secrets {eggs.length}/{total}</button>
        <button className="icon-btn" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu">
          <span className={`burger ${menu ? 'x' : ''}`}><i /><i /><i /></span><small>menu</small>
        </button>
        <button className="icon-btn" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? 'Mute sound' : 'Turn sound on'}>
          <span className={`eq ${sound ? 'on' : ''}`}><i /><i /><i /><i /></span><small>sound</small>
        </button>
      </div>
    </header>
  );
}

/* ---------- full-screen menu ---------- */
const MENU: [string, string, number][] = [
  ['Madurai', 'Hello', 0], ['Work', 'Twelve projects across the city', 2], ['Thinking', 'Six rings, six streets', 8], ['About', 'The notebook', -1], ['Contact', "Let's talk", 9],
];
export function Menu({ goTo }: { goTo: (i: number) => void }) {
  const { menu, setMenu, setCase } = useStore();
  return (
    <nav className={`menu ${menu ? 'open' : ''}`} aria-hidden={!menu} aria-label="Main">
      <ol>
        {MENU.map(([t, s, i], k) => (
          <li key={t} style={{ transitionDelay: `${menu ? 80 + k * 60 : 0}ms` }}>
            <button tabIndex={menu ? 0 : -1} onClick={() => { setMenu(false); if (i < 0) setCase('about'); else goTo(i); sfx.tick(); }}>
              <span className="n">0{k + 1}</span><b>{t}</b><em>{s}</em>
            </button>
          </li>
        ))}
      </ol>
      <div className="menu-foot">
        <span>{PERSON.status}</span>
        <a href={`mailto:${PERSON.email}`} tabIndex={menu ? 0 : -1}>{PERSON.email}</a>
      </div>
    </nav>
  );
}

/* ---------- title block, bottom left (drawing-sheet style, as on the previous site) ---------- */
export function TitleBlock({ progress }: { progress: number }) {
  const stop = useStore(s => s.stop);
  const [clock, setClock] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    const t = () => setClock(f.format(new Date()) + ' IST'); t(); const id = setInterval(t, 10000); return () => clearInterval(id);
  }, []);
  return (
    <div className="titleblock" aria-hidden="true">
      <span>Sheet</span><b>{STOPS[stop].sheet}</b>
      <span>Plot</span><b>{Math.round(progress * 100)}%</b>
      <span>Live</span><b>{clock}</b>
      <i style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

/* ---------- toast ---------- */
export function Toast() {
  const toast = useStore(s => s.toast);
  const [show, setShow] = useState(false);
  useEffect(() => { if (!toast) return; setShow(true); sfx.found(); const t = setTimeout(() => setShow(false), 3600); return () => clearTimeout(t); }, [toast]);
  return <div className={`toast ${show ? 'show' : ''}`} role="status">{toast?.text}</div>;
}

/* ---------- case study dialog ---------- */
export function CaseDialog() {
  const { openCase, setCase } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!; if (openCase && !d.open) d.showModal(); if (!openCase && d.open) d.close();
  }, [openCase]);
  const c = openCase ? CASES[openCase] : null;
  return (
    <dialog ref={ref} className="case" onClose={() => setCase(null)} onClick={e => { if (e.target === ref.current) setCase(null); }} aria-labelledby="case-title">
      {c && (
        <div className="case-body">
          <header>
            <div><span className="label"><b>{c.k[0]}</b> · {c.k[1]}</span><h2 id="case-title">{c.t}</h2></div>
            <button className="close" onClick={() => setCase(null)} aria-label="Close">×</button>
          </header>
          <p className="lead">{c.lead}</p>
          {c.blocks.map((b, i) => {
            if ('p' in b) return <p key={i}>{b.p}</p>;
            if ('strongP' in b) return <p key={i}><strong>{b.strongP[0]}</strong>{b.strongP[1]}</p>;
            if ('honest' in b) return <p key={i} className="honest">{b.honest}</p>;
            if ('tools' in b) return <p key={i}><strong>Tools:</strong> {b.tools}</p>;
            if ('link' in b) return <p key={i}><a className="btn sm" href={b.link[0]} target="_blank" rel="noopener">{b.link[1]}</a></p>;
            if ('phones' in b) return <div key={i} className="phones">{b.phones.map(s => <div className="phone" key={s}><img src={`img/nepty-${s}.webp`} alt={`Nepty ${s} screen`} loading="lazy" /></div>)}</div>;
            if ('laptop' in b) return <figure key={i} className="shot"><img src={b.laptop[0]} alt={b.laptop[1]} loading="lazy" /></figure>;
            if ('steps' in b) return <ol key={i} className="steps">{b.steps.map(([t, d]) => <li key={t}><b>{t}</b><p>{d}</p></li>)}</ol>;
            return null;
          })}
        </div>
      )}
    </dialog>
  );
}
