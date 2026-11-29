/*
 * The scrolling chapters. Each <section> matches one camera stop in journey/stops.ts.
 * Its panel stays pinned while the camera travels and holds, and fades in once the camera arrives.
 * All text is real HTML, so it is readable by screen readers and search engines.
 */
import { useRef, useState, type ReactNode } from 'react';
import { CONTACT, FOOTER, HERO, PERSON, PROJECTS, THINKING, TICKER, WORK, NDA_NOTE, type Project } from '../content';
import { STOPS } from '../journey/stops';
import { STREETS } from '../world/layout';
import { useStore } from '../store';
import { sfx } from '../audio/sound';

const RING_NAMES = ['Temple walls', ...STREETS.map(s => s.name)];

function Card({ p, wide }: { p: Project; wide?: boolean }) {
  const setCase = useStore(s => s.setCase);
  return (
    <article className={`card ${wide ? 'wide' : ''}`}>
      {p.phones && <div className="phones mini">{p.phones.map(s => <div className="phone" key={s}><img src={`img/nepty-${s}.webp`} alt="" loading="lazy" /></div>)}</div>}
      {p.img && <figure className="thumb"><img src={p.img} alt={p.imgAlt} loading="lazy" /></figure>}
      {p.nda && <div className="nda"><span className="chip dot">{p.nda[0]}</span><b>{p.nda[1]}</b><span className="label">{NDA_NOTE}</span></div>}
      <div className="card-body">
        <span className="label"><b>{p.n}</b> {p.kind}</span>
        <h3>{p.title}</h3>
        <p>{p.text}</p>
        {p.tags && <div className="tags">{p.tags.map(t => <span className="chip plain" key={t}>{t}</span>)}{p.live && <span className="chip live">Live</span>}</div>}
        {(p.caseId || p.url) && (
          <div className="acts">
            {p.caseId && <button className={`btn sm ${wide ? 'brand' : ''}`} onClick={() => setCase(p.caseId!)}>{p.caseLabel}</button>}
            {p.url && <a className="btn sm" href={p.url} target="_blank" rel="noopener">{p.urlLabel}</a>}
          </div>
        )}
      </div>
    </article>
  );
}

function Intro() {
  return (
    <div className="panel hero-panel">
      <span className="label"><b>{HERO.label[0]}</b> — {HERO.label[1]}</span>
      <h1>{HERO.h1a}<span className="b">{HERO.h1b}</span></h1>
      <p className="lede">{HERO.lede[0]}<strong>{HERO.lede[1]}</strong>{HERO.lede[2]}</p>
      <div className="cta"><a className="btn brand" href="#work">See the work</a><a className="btn" href="#contact">Get in touch</a></div>
    </div>
  );
}

function Temple() {
  const [flip, setFlip] = useState(false);
  return (
    <div className="panel side">
      <button className="face" onClick={() => setFlip(!flip)} aria-label="Flip photo"><img src={flip ? 'img/profile-bw.webp' : 'img/portrait.webp'} alt="Ramakrishnan" width="720" height="720" /></button>
      <p className="hand">{HERO.note}</p>
      <ul className="ticker">{TICKER.map(t => <li key={t}>{t}</li>)}</ul>
    </div>
  );
}

function WorkIntro() {
  return (
    <div className="panel">
      <span className="label"><b>{WORK.label[0]}</b> / {WORK.label[1]}</span>
      <h2>{WORK.h2a} <em>{WORK.h2b}</em></h2>
      <div className="metrics">{WORK.metrics.map(([b, s]) => <div key={s}><b>{b}</b><span>{s}</span></div>)}</div>
      <div className="regions"><span className="label">Delivered for</span>{WORK.regions.map(r => <span className="chip plain" key={r}>{r}</span>)}</div>
    </div>
  );
}

const Group = ({ title, items, wide }: { title: string; items: Project[]; wide?: boolean }) => (
  <div className={`panel ${wide ? 'side' : 'row'}`}>
    <span className="label"><b>Work</b> / {title}</span>
    <div className={wide ? 'cards' : 'cards scroller'}>{items.map(p => <Card key={p.n} p={p} wide={wide} />)}</div>
  </div>
);

function Thinking() {
  const { layer, setLayer } = useStore();
  const L = THINKING.layers[layer];
  const name = L.id[0].toUpperCase() + L.id.slice(1);
  return (
    <div className="panel side">
      <span className="label"><b>{THINKING.label[0]}</b> / {THINKING.label[1]}</span>
      <h2><span className="dim">{THINKING.h2dim}</span> {THINKING.h2}</h2>
      <div className="layers" role="group" aria-label="Choose a layer">
        {THINKING.layers.map((l, i) => (
          <button key={l.id} aria-pressed={i === layer} onClick={() => { setLayer(i); sfx.tick(); }}>{l.id[0].toUpperCase() + l.id.slice(1)}</button>
        ))}
      </div>
      <div className="layer-card" aria-live="polite">
        <span className="label">Layer {layer + 1} of 6 · on the map: {RING_NAMES[layer]}</span>
        <h3>{name}</h3>
        <p>{L.text}</p>
        <div className="where">{L.where.map(w => <span className="chip" key={w}>{w}</span>)}</div>
      </div>
    </div>
  );
}

function Contact() {
  const { setCase, egg, say } = useStore();
  const [hold, setHold] = useState(0);
  const raf = useRef(0);
  const copy = async (v: string) => { try { await navigator.clipboard.writeText(v); say(`Copied ${v}`); } catch { say(`Copy this: ${v}`); } };
  const coffee = () => { sfx.pour(); if (!egg('coffee')) say('Refill. Still going.'); };
  const startHold = () => {
    const t0 = performance.now();
    const step = () => { const p = Math.min(1, (performance.now() - t0) / 3000); setHold(p); if (p >= 1) { sfx.alarm(); egg('sos'); setHold(0); return; } raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  const stopHold = () => { cancelAnimationFrame(raf.current); setHold(0); };
  return (
    <div className="panel side contact">
      <span className="label"><b>{CONTACT.label[0]}</b> / {CONTACT.label[1]}</span>
      <p className="hand">{CONTACT.note}</p>
      <h2>{CONTACT.h2a} <em>{CONTACT.h2b}</em></h2>
      <p>{CONTACT.body}</p>
      <div className="desk">
        <button className="obj notebook" onClick={() => setCase('about')}><span>{CONTACT.notebook[0]}</span><b>{CONTACT.notebook[1]}</b><small>{CONTACT.notebook[2]}</small></button>
        <a className="obj resume" href={PERSON.resume} target="_blank" rel="noopener"><span>{CONTACT.cv[0]}</span><b>{CONTACT.cv[1]}</b><small>{CONTACT.cv[2]}</small></a>
        <button className="obj coffee" onClick={coffee} aria-label="Filter coffee in a steel tumbler and dabara. Click for a refill"><span className="cup" /><small>Filter coffee · fuel</small></button>
        <button className="obj alarm" onPointerDown={startHold} onPointerUp={stopHold} onPointerLeave={stopHold} onClick={() => hold === 0 && say('Hold it for three seconds.')} aria-label="Hold for three seconds" style={{ ['--p' as string]: hold }}><span className="bell" /><small>Hold 3s</small></button>
      </div>
      <dl className="contact-list">
        <div><dt>Email</dt><dd><a href={`mailto:${PERSON.email}`}>{PERSON.email}</a></dd><button className="btn sm" onClick={() => copy(PERSON.email)}>Copy</button></div>
        <div><dt>Phone</dt><dd><a href={`tel:${PERSON.tel}`}>{PERSON.phone}</a></dd><button className="btn sm" onClick={() => copy(PERSON.tel)}>Copy</button></div>
        <div><dt>LinkedIn</dt><dd><a href={PERSON.linkedin} target="_blank" rel="noopener">{PERSON.linkedinLabel} ↗</a></dd></div>
      </dl>
      <div className="ruler" aria-label="Location: Coimbatore, 11.0168 north, 76.9558 east"><span>0</span><span>{CONTACT.ruler}</span><span>30 cm</span></div>
    </div>
  );
}

/* section height (in viewport heights) and panel for each stop */
const PANELS: Record<string, [number, () => ReactNode]> = {
  intro: [2.6, () => <Intro />],
  temple: [2, () => <Temple />],
  work: [2, () => <WorkIntro />],
  teppakulam: [2, () => <Group title="Case study 01" items={[PROJECTS.case[0]]} wide />],
  mahal: [2, () => <Group title="Case study 02" items={[PROJECTS.case[1]]} wide />],
  vaigai: [2.2, () => <Group title="Web · 5 live sites" items={PROJECTS.web} />],
  junction: [2, () => <Group title="Enterprise · 2" items={PROJECTS.ent} />],
  gandhi: [2, () => <Group title="Concepts · 3" items={PROJECTS.concept} />],
  thinking: [2.6, () => <Thinking />],
  contact: [2.4, () => <Contact />],
};
export const SECTION_VH = STOPS.map(s => PANELS[s.id][0]);

export function Chapters({ active }: { active: number[] }) {
  return (
    <main className="chapters">
      {STOPS.map((s, i) => (
        <section key={s.id} id={s.id === 'work' ? 'work' : s.id} data-stop={i} className={`chapter ch-${s.id} ${active[i] ? 'on' : ''}`} style={{ height: `${SECTION_VH[i] * 100}vh` }} aria-label={s.sheet}>
          <div className="pin">{PANELS[s.id][1]()}</div>
        </section>
      ))}
      <footer className="foot"><span>{FOOTER[0]}</span><span>{FOOTER[1]}</span></footer>
    </main>
  );
}
