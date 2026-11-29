/*
 * Sound, synthesized with Web Audio: nothing to download.
 *  - theme: a soft tanpura drone (Pa – Sa – Sa – low Sa), the sound of a Carnatic concert warming up
 *  - ambience: breeze, birds by day, crickets at night
 *  - effects: whoosh between chapters, train whistle, temple bell, found-a-secret chime, pour, alarm
 * Ported and extended from the previous portfolio.
 */

let ctx: AudioContext | null = null;
let master: GainNode, music: GainNode, amb: GainNode;
let enabled = false;
let noiseBuf: AudioBuffer | null = null;
export const audioState = { day: 1 };

function setup() {
  if (ctx) return ctx;
  const C = window.AudioContext || (window as any).webkitAudioContext;
  if (!C) return null;
  const c = ctx = new C();
  master = c.createGain(); master.gain.value = .34;
  const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5200;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 4;
  const conv = c.createConvolver(); const len = c.sampleRate * 2, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  conv.buffer = ir;
  const dry = c.createGain(), wet = c.createGain(); dry.gain.value = .8; wet.gain.value = .35;
  master.connect(tone); tone.connect(dry).connect(comp); tone.connect(conv).connect(wet).connect(comp); comp.connect(c.destination);
  music = c.createGain(); music.gain.value = 0; music.connect(master);
  amb = c.createGain(); amb.gain.value = 0; amb.connect(master);
  return c;
}

const live = () => (enabled && ctx && ctx.state === 'running' ? ctx : null);
function noise(c: AudioContext) {
  if (noiseBuf) return noiseBuf;
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (noiseBuf = b);
}
function env(g: GainNode, t: number, a: number, peak: number, dur: number) {
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
}
function tone(c: AudioContext, f: number, t: number, peak: number, dur: number, type: OscillatorType = 'sine', a = .012, dest: AudioNode = master) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  o.connect(g).connect(dest); env(g, t, a, peak, dur); o.start(t); o.stop(t + dur + .05); return o;
}
function hiss(c: AudioContext, t: number, dur: number, peak: number, type: BiquadFilterType, freq: number, q = 1, dest: AudioNode = master) {
  const n = c.createBufferSource(); n.buffer = noise(c);
  const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  const g = c.createGain(); n.connect(f).connect(g).connect(dest); env(g, t, Math.min(.08, dur / 3), peak, dur);
  n.start(t, Math.random()); n.stop(t + dur + .05); return f;
}
function ping(c: AudioContext, f: number, t: number, peak: number, dur: number) {
  tone(c, f, t, peak, dur, 'sine', .008); tone(c, f * 2.76, t, peak * .18, dur * .25, 'sine', .004); tone(c, f * .5, t, peak * .25, dur * .6, 'sine', .01);
}

/* ---------- tanpura drone ---------- */
const SA = 130.81; // C3
function pluck(c: AudioContext, f: number, t: number, peak: number) {
  // a bright string: several harmonics, slow decay, with the buzzing "jivari" from a narrow band-pass sweep
  const g = c.createGain(); g.connect(music);
  env(g, t, .04, peak, 5.5);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 4.5); lp.connect(g);
  [1, 2, 3, 4, 5, 6].forEach((h, i) => {
    const o = c.createOscillator(); o.type = i ? 'sine' : 'triangle';
    o.frequency.value = f * h * (1 + (Math.random() - .5) * .002);
    const og = c.createGain(); og.gain.value = 1 / (h * 1.4); o.connect(og).connect(lp); o.start(t); o.stop(t + 6);
  });
}
let droneOn = false;
function drone() {
  if (droneOn) return; droneOn = true;
  const cycle = [SA * 1.5 / 2, SA, SA, SA / 2]; // Pa (lower), Sa, Sa, low Sa
  let i = 0;
  const next = () => {
    const c = live();
    if (c) pluck(c, cycle[i % 4], c.currentTime + .05, i % 4 === 3 ? .05 : .035);
    i++;
    setTimeout(next, i % 4 === 0 ? 1500 : 1150);
  };
  next();
}

/* ---------- ambience ---------- */
let ambOn = false;
function ambTone(c: AudioContext, f0: number, f1: number, t: number, dur: number, peak: number, type: OscillatorType = 'sine') {
  const o = c.createOscillator(), g = c.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  o.connect(g).connect(amb); env(g, t, Math.min(.03, dur / 3), peak, dur); o.start(t); o.stop(t + dur + .03);
}
function ambience() {
  if (ambOn || !ctx) return; ambOn = true;
  const c = ctx;
  const n = c.createBufferSource(); n.buffer = noise(c); n.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
  const wg = c.createGain(); wg.gain.value = .02;
  const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .06; lg.gain.value = 110; l.connect(lg).connect(lp.frequency); l.start();
  n.connect(lp).connect(wg).connect(amb); n.start();
  const tick = () => {
    const cc = live();
    if (cc) {
      const t = cc.currentTime + .05;
      if (audioState.day > .45) {
        if (Math.random() < .7) { const f = 2200 + Math.random() * 700, k = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < k; i++) ambTone(cc, f, f * (Math.random() < .5 ? 1.25 : .8), t + i * .17, .11, .02); }
      } else {
        const f = 3900 + Math.random() * 300; for (let k = 0; k < 3; k++) ambTone(cc, f, f, t + k * .06, .03, .006, 'triangle');
      }
    }
    setTimeout(tick, audioState.day > .45 ? 2800 + Math.random() * 5000 : 1100 + Math.random() * 900);
  };
  tick();
}

/* ---------- public ---------- */
export function setSoundOn(on: boolean) {
  enabled = on;
  const c = on ? setup() : ctx;
  if (!c) return;
  if (on) {
    c.resume();
    drone(); ambience();
    music.gain.setTargetAtTime(1, c.currentTime, 1.2);
    amb.gain.setTargetAtTime(.9, c.currentTime, 1.2);
  } else {
    music.gain.setTargetAtTime(0, c.currentTime, .2);
    amb.gain.setTargetAtTime(0, c.currentTime, .2);
  }
}
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (enabled) ctx.resume(); });

export const sfx = {
  whoosh() { const c = live(); if (!c) return; const t = c.currentTime; for (let k = 0; k < 2; k++) { const f = hiss(c, t + k * .25, .7, .04 - k * .012, 'bandpass', 280, 1.6); f.frequency.exponentialRampToValueAtTime(1100, t + k * .25 + .5); } },
  whistle() {
    const c = live(); if (!c) return; const t = c.currentTime;
    [659, 988].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'triangle'; o.frequency.setValueAtTime(f * .96, t + i * .01); o.frequency.linearRampToValueAtTime(f, t + .25);
      lp.type = 'lowpass'; lp.frequency.value = 1400; o.connect(lp).connect(g).connect(master);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .18); g.gain.setValueAtTime(.09, t + .55); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
      o.start(t); o.stop(t + 1.3);
    });
    for (let k = 0; k < 6; k++) { const tt = t + 1 + k * .3, f = hiss(c, tt, .22, .09 * (.8 - k * .1), 'lowpass', 700); f.frequency.exponentialRampToValueAtTime(200, tt + .22); }
  },
  bell() { const c = live(); if (!c) return; const t = c.currentTime; ([[392, .09, 3.4], [784, .035, 2.4], [1176, .018, 1.6], [1960, .006, 1]] as const).forEach(([f, p, d]) => tone(c, f, t, p, d)); },
  found() { const c = live(); if (!c) return; const t = c.currentTime; ping(c, 784, t, .05, .5); ping(c, 1175, t + .12, .05, .8); },
  tick() { const c = live(); if (!c) return; ping(c, 2093, c.currentTime, .02, .18); },
  pour() { const c = live(); if (!c) return; const t = c.currentTime; const f = hiss(c, t, .9, .035, 'bandpass', 800, 2.5); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 12; lg.gain.value = 300; l.connect(lg).connect(f.frequency); l.start(t); l.stop(t + 1); ping(c, 659, t + .85, .03, .5); },
  alarm() { const c = live(); if (!c) return; const t = c.currentTime; for (let k = 0; k < 3; k++) { ping(c, 880, t + k * .24, .05, .2); ping(c, 659, t + k * .24 + .12, .04, .2); } },
};
