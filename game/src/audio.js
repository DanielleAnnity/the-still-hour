// audio.js: every sound in the room, synthesised with the Web Audio API (no sound files):
// the sea and wind outside, a far foghorn, and the clicks, ticks, thunks and creaks of the locks.

let ctx = null;
let master = null;
let noise = null;
let hornTimer = 0;

/** Starts audio on the first click or key press (browsers keep it asleep until then). */
export function wakeAudio(muted) {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
    noise = makeNoise(2);
    startSea();
    hornTimer = window.setInterval(foghorn, 23000);
    window.setTimeout(foghorn, 2500);
  } else if (ctx.state === 'suspended') {
    ctx.resume();
  }
}

export function setMuted(muted) {
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
}

export function stopAudio() {
  window.clearInterval(hornTimer);
}

function makeNoise(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.02 * white) / 1.02;
    data[i] = white * 0.35 + brown * 3.2;
  }
  return buf;
}

/** The sea: looping noise through a low filter, swelling slowly like waves on rock. */
function startSea() {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 420;
  const swell = ctx.createGain();
  swell.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const depth = ctx.createGain();
  depth.gain.value = 0.09;
  lfo.connect(depth).connect(swell.gain);
  src.connect(low).connect(swell).connect(master);
  src.start();
  lfo.start();
}

function foghorn() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.11, t + 1.2);
  out.gain.setValueAtTime(0.11, t + 2.6);
  out.gain.linearRampToValueAtTime(0, t + 4.6);
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 260;
  for (const f of [73, 73.6, 110.2]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.connect(low);
    o.start(t);
    o.stop(t + 4.8);
  }
  low.connect(out).connect(master);
}

function tone(freq, dur, type = 'sine', gain = 0.2, when = 0, glideTo = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function burst(dur, freq, q, gain, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = freq;
  band.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(band).connect(g).connect(master);
  src.start(t, Math.random());
  src.stop(t + dur + 0.02);
}

export const sfx = {
  /** A dull tap: looking at something. */
  look() { burst(0.06, 900, 2, 0.25); },
  /** Something taken into the inventory: cloth rustle and a soft chime. */
  pickup() { burst(0.18, 2400, 0.8, 0.18); tone(660, 0.25, 'triangle', 0.12, 0.05); tone(990, 0.35, 'triangle', 0.08, 0.12); },
  /** Paper unfolding. */
  page() { burst(0.12, 3200, 0.7, 0.2); burst(0.16, 2600, 0.7, 0.16, 0.09); },
  /** One detent of the chest dial: a short, heavy click. */
  tick() { burst(0.025, 4200, 6, 0.5); tone(180, 0.05, 'square', 0.05); },
  /** The dial's set button. */
  set() { burst(0.05, 1500, 3, 0.45); tone(240, 0.12, 'sine', 0.2, 0, 140); },
  /** A keypad button press. */
  key() { burst(0.03, 2800, 4, 0.35); tone(1250, 0.07, 'sine', 0.08); },
  /** A lock giving way: a thunk, then a bright ring of brass. */
  unlock() { tone(120, 0.35, 'sine', 0.5, 0, 55); burst(0.09, 700, 1.5, 0.5); tone(1320, 0.9, 'sine', 0.06, 0.12); tone(1980, 0.7, 'sine', 0.04, 0.14); },
  /** Wrong: a flat buzz and a rattle. */
  wrong() { tone(92, 0.32, 'square', 0.12); tone(87, 0.32, 'square', 0.1); burst(0.15, 500, 1, 0.3); },
  /** A drawer or lid on wood. */
  slide() { burst(0.45, 380, 0.6, 0.35); },
  /** The door: a long creak, then the wind through it. */
  door() { tone(140, 1.4, 'sawtooth', 0.05, 0, 95); burst(1.6, 300, 0.4, 0.4, 0.2); burst(2.4, 900, 0.3, 0.2, 0.6); },
  /** The keeper's lantern wakes: a hint is ready. */
  hint() { tone(523, 0.5, 'triangle', 0.08); tone(784, 0.7, 'triangle', 0.06, 0.12); },
  /** No use. */
  nope() { tone(220, 0.1, 'triangle', 0.08); tone(196, 0.14, 'triangle', 0.08, 0.08); },
};
