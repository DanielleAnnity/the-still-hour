// night.js: each game is one night of the watch, numbered 1 to NIGHTS. A night fixes everything the
// player must work out: the emblem on the drawer's lock plate, the minute the clock stopped, which
// light across the sound answers the window, and the soundings under the pilot card's holes.
// Pure data and arithmetic, no drawing: tools/verify-nights.mjs checks every night with it.

export const NIGHTS = 1000;

/** A tiny seeded generator, so a night is the same every time it is played. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The coastline of the chart: land lies left of coastX(v); u and v run 0..1 across the chart. */
export function coastX(v) {
  return 0.13 + 0.045 * Math.sin(v * 9.3) + 0.03 * Math.sin(v * 23) + 0.14 * Math.exp(-(((v - 0.52) / 0.07) ** 2));
}

/** The three lights across the sound, where the chart prints them. */
export const LIGHTS = [
  { name: 'Skerry', u: 0.57, v: 0.111 },
  { name: 'Hound', u: 0.513, v: 0.457 },
  { name: 'Calf', u: 0.777, v: 0.467 },
];

/** Seconds between the flashes of one group, and the dark rest after the group. */
export const FLASH = { gap: 0.55, on: 0.28, rest: 2.8 };

/** The brass pilot card: its notch is its top-right corner, and it hangs left and down from it. */
export const CARD = {
  w: 0.36,
  h: 0.42,
  // each hole as (left of the notch, below the notch), in chart units, with its struck numeral and
  // the side of the hole the numeral is struck on (so no numeral sits by a neighbouring hole)
  holes: [
    { numeral: 'I', du: 0.181, dv: 0.117, side: 'up' },
    { numeral: 'II', du: 0.101, dv: 0.148, side: 'right' },
    { numeral: 'III', du: 0.262, dv: 0.178, side: 'left' },
    { numeral: 'IV', du: 0.207, dv: 0.286, side: 'down' },
  ],
};

/** The chart's other marks, kept clear of soundings. */
export const COMPASS = { u: 0.075, v: 0.14 };

export const EMBLEMS = ['anchor', 'gull', 'star'];

const MONTHS = ['October', 'November', 'December'];

/** The four points the card's holes fall on when its notch sits on light i. */
export function holePoints(i) {
  const L = LIGHTS[i];
  return CARD.holes.map((h) => ({ numeral: h.numeral, side: h.side, u: L.u - h.du, v: L.v + h.dv }));
}

/** Seconds one full turn of a light takes: its group of flashes, then the rest. */
export function flashPeriod(count) {
  return count * FLASH.gap + FLASH.rest;
}

/** 0..1: how bright a light flashing in groups of `count` is at time t. */
export function flashLevel(count, t) {
  const phase = ((t % flashPeriod(count)) + flashPeriod(count)) % flashPeriod(count);
  const k = Math.floor(phase / FLASH.gap);
  if (k >= count) return 0;
  const p = (phase - k * FLASH.gap) / FLASH.on;
  return p < 1 ? Math.sin(p * Math.PI) : 0;
}

/** The number each hand rests on, as the chest dial counts them (1 to 12). */
export function handNumbers({ h, m, s }) {
  const onFace = (n) => (n % 12 === 0 ? 12 : n % 12);
  return [onFace(h), onFace(Math.round(m / 5)), onFace(Math.round(s / 5))];
}

/** Each hand's angle as a fraction of a full turn. */
export function handTurns({ h, m, s }) {
  return [((h % 12) + m / 60) / 12, (m + s / 60) / 60, s / 60];
}

function ordinal(d) {
  const tail = d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th';
  return `${d}${tail}`;
}

/** Shortest distance between two turns, in turns. */
function turnGap(a, b) {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
}

function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

function digit(rand) {
  return String(1 + Math.floor(rand() * 9));
}

function clockFor(rand) {
  for (;;) {
    const time = { h: 1 + Math.floor(rand() * 12), m: 5 * (1 + Math.floor(rand() * 5)), s: 5 * Math.floor(rand() * 12) };
    const nums = handNumbers(time);
    const turns = handTurns(time);
    const distinct = new Set(nums).size === 3;
    const apart = turnGap(turns[0], turns[1]) > 0.06 && turnGap(turns[0], turns[2]) > 0.06 && turnGap(turns[1], turns[2]) > 0.06;
    if (distinct && apart) return time;
  }
}

function codeFor(rand) {
  for (;;) {
    const code = [0, 1, 2, 3].map(() => digit(rand)).join('');
    if (new Set(code).size >= 3) return code;
  }
}

/** Soundings that differ from `code` in at least two places, for the lights that do not answer. */
function decoyFor(rand, code, taken) {
  for (;;) {
    const d = [0, 1, 2, 3].map(() => digit(rand)).join('');
    const diff = [...d].filter((c, i) => c !== code[i]).length;
    if (diff >= 2 && !taken.includes(d)) return d;
  }
}

/** Every number printed on the chart: the twelve under the three card positions, then the rest. */
function soundingsFor(rand, codes) {
  const list = [];
  codes.forEach((code, i) => holePoints(i).forEach((p, k) => list.push({ u: p.u, v: p.v, d: code[k], hole: true })));
  const clear = (u, v) => {
    if (list.some((p) => Math.hypot(p.u - u, (p.v - v) * 0.6) < 0.075)) return false;
    if (LIGHTS.some((L) => Math.hypot(L.u - u, (L.v - v) * 0.6) < 0.06 || (u > L.u - 0.02 && u < L.u + 0.21 && v > L.v - 0.06 && v < L.v + 0.07))) return false;
    if (u > 0.55 && v > 0.9) return false; // the chart's title
    return true;
  };
  let tries = 0;
  while (list.length < 50 && tries < 6000) {
    tries++;
    const v = 0.06 + rand() * 0.88;
    const u = coastX(v) + 0.07 + rand() * (0.95 - coastX(v) - 0.07);
    if (!clear(u, v)) continue;
    const d = rand() < 0.45 ? digit(rand) : String(10 + Math.floor(rand() * 38));
    list.push({ u, v, d, hole: false });
  }
  return list;
}

/** Everything about night n (1 to NIGHTS), the same every time. */
export function makeNight(n) {
  const no = ((Math.floor(n) - 1 + NIGHTS) % NIGHTS) + 1;
  const rand = seeded(0x5ee1 + no * 7919);
  const clock = clockFor(rand);
  const emblem = pick(rand, EMBLEMS);
  // the three lights' flash counts, shuffled; the window shows one of them
  const counts = [2, 3, 4];
  for (let i = counts.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [counts[i], counts[j]] = [counts[j], counts[i]];
  }
  const windowLight = Math.floor(rand() * 3);
  const doorCode = codeFor(rand);
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push(i === windowLight ? doorCode : decoyFor(rand, doorCode, [doorCode, ...codes]));
  const date = `${ordinal(1 + Math.floor(rand() * 28))} ${pick(rand, MONTHS)}`;
  return {
    no,
    date,
    emblem,
    clock,
    dialCode: handNumbers(clock),
    counts,
    windowLight,
    windowCount: counts[windowLight],
    codes,
    doorCode,
    soundings: soundingsFor(rand, codes),
  };
}

/** A night at random, for a new game. */
export function randomNight() {
  return makeNight(1 + Math.floor(Math.random() * NIGHTS));
}
