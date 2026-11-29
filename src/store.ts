/* App state that the HTML interface reacts to. */
import { create } from 'zustand';
import type { ReactNode } from 'react';
import type { CaseId } from './content';
import { EGGS } from './content';

const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

interface State {
  started: boolean;
  sound: boolean;
  stop: number;               // current chapter stop
  menu: boolean;
  openCase: CaseId | null;
  layer: number;              // Thinking: selected ring
  seenLayers: number[];
  eggs: string[];
  toast: { text: string; id: number } | null;
  sheet: { key: number; node: ReactNode } | null; // phones: the stop panel shown as a bottom sheet
  start: (withSound: boolean) => void;
  setSound: (on: boolean) => void;
  setStop: (i: number) => void;
  setMenu: (on: boolean) => void;
  setCase: (c: CaseId | null) => void;
  setLayer: (i: number) => void;
  egg: (id: string) => boolean;
  say: (text: string) => void;
}

export const useStore = create<State>((set, get) => ({
  started: false,
  sound: load('rk-sound', true),
  stop: 0,
  menu: false,
  openCase: null,
  layer: 0,
  seenLayers: [0],
  eggs: load<string[]>('rk-eggs', []).filter(k => EGGS[k]),
  toast: null,
  sheet: null,
  start: withSound => { set({ started: true, sound: withSound }); save('rk-sound', withSound); },
  setSound: on => { set({ sound: on }); save('rk-sound', on); },
  setStop: i => { if (get().stop !== i) set({ stop: i }); },
  setMenu: on => set({ menu: on }),
  setCase: c => set({ openCase: c }),
  setLayer: i => {
    const seen = get().seenLayers.includes(i) ? get().seenLayers : [...get().seenLayers, i];
    set({ layer: i, seenLayers: seen });
    if (seen.length === 6) get().egg('rings');
  },
  egg: id => {
    const eggs = get().eggs;
    if (eggs.includes(id) || !EGGS[id]) return false;
    const next = [...eggs, id]; set({ eggs: next }); save('rk-eggs', next);
    const total = Object.keys(EGGS).length;
    get().say(`${next.length}/${total} · ${EGGS[id][0]}`);
    if (next.length === total) setTimeout(() => get().say(`${total}/${total} · You found everything. Now you really should hire me.`), 3800);
    return true;
  },
  say: text => set({ toast: { text, id: Date.now() } }),
}));
