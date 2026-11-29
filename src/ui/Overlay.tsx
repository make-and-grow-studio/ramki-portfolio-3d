/*
 * Screen-space pieces:
 *  - ThinkingPanel: shown while the camera hangs above the temple and its six rings of streets
 *  - ReaderText: the whole site as plain text, hidden on screen but read by screen readers and
 *    search engines (the 3D ride itself is not readable by them)
 */
import { CASES, CONTACT, HERO, PERSON, PROJECTS, THINKING, WORK } from '../content';
import { STREETS } from '../world/layout';
import { BEATS } from '../journey/route';
import { useStore } from '../store';
import { useEffect, useState, type ReactNode } from 'react';
import { sfx } from '../audio/sound';

const RING_NAMES = ['Temple walls', ...STREETS.map(s => s.name)];

export function ThinkingPanel() {
  const { stop, layer, setLayer } = useStore();
  const on = BEATS[stop]?.id === 'thinking';
  const L = THINKING.layers[layer];
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  return (
    <aside className={`think ${on ? 'on' : ''}`} aria-hidden={!on}>
      <span className="lbl"><b>{THINKING.label[0]}</b> · {THINKING.label[1]}</span>
      <h2><span className="dim">{THINKING.h2dim}</span> {THINKING.h2}</h2>
      <div className="layers" role="group" aria-label="Choose a layer">
        {THINKING.layers.map((l, i) => <button key={l.id} tabIndex={on ? 0 : -1} aria-pressed={i === layer} onClick={() => { setLayer(i); sfx.tick(); }}>{cap(l.id)}</button>)}
      </div>
      <span className="lbl">Layer {layer + 1} of 6 · on the map: {RING_NAMES[layer]}</span>
      <h3>{cap(L.id)}</h3>
      <p>{L.text}</p>
      <div className="where">{L.where.map(w => <span key={w}>{w}</span>)}</div>
    </aside>
  );
}

export function ReaderText() {
  const all = [...PROJECTS.case, ...PROJECTS.web, ...PROJECTS.ent, ...PROJECTS.concept];
  return (
    <main className="sr-only">
      <h1>{HERO.h1a} {HERO.h1b}</h1>
      <p>{HERO.lede.join('')}</p>
      <h2>About</h2>
      <p>{CASES.about.lead}</p>
      {CASES.about.blocks.map((b, i) => ('p' in b ? <p key={i}>{b.p}</p> : null))}
      <h2>{WORK.h2a} {WORK.h2b}</h2>
      {all.map(p => <section key={p.n}><h3>{p.title}</h3><p>{p.kind}. {p.text}</p>{p.url && <a href={p.url}>{p.urlLabel}</a>}</section>)}
      <h2>{THINKING.h2dim} {THINKING.h2}</h2>
      <ul>{THINKING.layers.map(l => <li key={l.id}>{l.id}: {l.text}</li>)}</ul>
      <h2>{CONTACT.h2a} {CONTACT.h2b}</h2>
      <p>Email {PERSON.email}. Phone {PERSON.phone}. <a href={PERSON.linkedin}>LinkedIn</a>. <a href={PERSON.resume}>Résumé</a>.</p>
    </main>
  );
}

/* phones: the current stop's panel, as a sheet pinned to the bottom of the screen */
export function Sheet() {
  const sheet = useStore(s => s.sheet);
  const [shown, setShown] = useState<ReactNode>(null);
  useEffect(() => { if (sheet) setShown(sheet.node); }, [sheet]);
  return <div className="wp-sheet"><div className={`wp dark ${sheet ? 'on' : ''}`}>{shown}</div></div>;
}
