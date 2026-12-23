// verify-nights.mjs (Node 22+): checks that every night of The Still Hour can be solved, and solved
// one way only. For each night it checks the clock, the lights, the card and the chart, then plays
// the night through the game's own rules, reading each answer the way a player would: the emblem
// from the drawer's caption, the time from the clock's caption, the flashes from the porthole's,
// the light from the chart's Fl(n) labels and the code from the soundings under the card's holes.
//
//   node tools/verify-nights.mjs

import { CARD, LIGHTS, NIGHTS, coastX, holePoints, makeNight } from '../game/src/night.js';
import { NUMBER_WORDS } from '../game/src/puzzles.js';
import { chainCount, createState, startGame } from '../game/src/state.js';
import { chooseKey, examine, layCard, openCloseup, pressKey, setDial, useItem, watchWindow } from '../game/src/rules.js';

/** The chart close-up's paper: 703 x 417 px. A hole is 0.055 of its height across, in each direction. */
const HOLE = { du: (417 * 0.055) / 703 + 0.012, dv: 0.055 + 0.015 };

/** The number a clock hand points at most nearly, 1 to 12, from its angle (a fraction of a turn). */
function nearestNumber(turn) {
  const n = Math.round(turn * 12) % 12;
  return n === 0 ? 12 : n;
}

/** What shows through each of the card's holes when its notch sits on light i, read I to IV. */
function readHoles(night, i) {
  return holePoints(i).map((p) => {
    const seen = night.soundings.filter((s) => Math.abs(s.u - p.u) < HOLE.du && Math.abs(s.v - p.v) < HOLE.dv);
    return seen;
  });
}

function checkNight(no) {
  const night = makeNight(no);
  const fail = (why) => {
    throw new Error(`night ${no}: ${why}`);
  };
  // the clock: each hand nearest one number, three different numbers, hands well apart
  const { h, m, s } = night.clock;
  const turns = [((h % 12) + m / 60) / 12, (m + s / 60) / 60, s / 60];
  const read = turns.map(nearestNumber);
  if (read.join() !== night.dialCode.join()) fail(`clock reads ${read} but the dial wants ${night.dialCode}`);
  if (new Set(read).size !== 3) fail('two hands on one number');
  for (let a = 0; a < 3; a++)
    for (let b = a + 1; b < 3; b++) {
      const d = Math.abs(turns[a] - turns[b]) % 1;
      if (Math.min(d, 1 - d) < 0.06) fail('two hands overlap');
    }
  // the lights: flash counts 2, 3 and 4, one each
  if ([...night.counts].sort().join() !== '2,3,4') fail(`flash counts ${night.counts}`);
  // the card: inside the chart, every hole over water, one single-digit sounding in each
  const codes = [];
  for (let i = 0; i < LIGHTS.length; i++) {
    const L = LIGHTS[i];
    if (L.u - CARD.w < 0 || L.v + CARD.h > 1) fail(`card off the chart on ${L.name}`);
    const seen = readHoles(night, i);
    holePoints(i).forEach((p, k) => {
      if (p.u < coastX(p.v) + 0.05) fail(`hole ${p.numeral} on land at ${L.name}`);
      if (seen[k].length !== 1) fail(`${seen[k].length} soundings in hole ${p.numeral} at ${L.name}`);
      if (seen[k][0].d.length !== 1) fail(`hole ${p.numeral} at ${L.name} shows ${seen[k][0].d}`);
    });
    codes.push(seen.map((list) => list[0].d).join(''));
  }
  if (codes[night.windowLight] !== night.doorCode) fail('the answering light does not show the door code');
  if (codes.filter((c) => c === night.doorCode).length !== 1) fail('more than one light shows the door code');

  // play it through the rules, as a player would
  const st = createState(night);
  startGame(st, 0, night);
  let t = 1;
  examine(st, 'coat', t++);
  if (!st.inventory.includes('ring')) fail('the coat gave no key ring');
  examine(st, 'drawer', t++);
  const emblem = /engraved with a (\w+)/.exec(st.message.text)?.[1];
  if (!emblem) fail('the drawer does not say its emblem');
  useItem(st, 'ring', 'drawer', t++);
  if (st.closeup !== 'keys') fail('the key ring did not open the key choice');
  for (const wrong of ['anchor', 'gull', 'star'].filter((e) => e !== emblem)) {
    chooseKey(st, wrong, t++);
    if (st.drawerOpen) fail(`the ${wrong} key opened the drawer`);
  }
  chooseKey(st, emblem, t++);
  if (!st.drawerOpen || !st.inventory.includes('log')) fail('the matching key did not open the drawer');
  openCloseup(st, 'log', t++);
  examine(st, 'clock', t++);
  const time = /stopped at (\d+):(\d\d):(\d\d)/.exec(st.message.text);
  if (!time) fail('the clock does not say its time');
  const [hh, mm, ss] = time.slice(1).map(Number);
  const dial = [((hh % 12) + mm / 60) / 12, (mm + ss / 60) / 60, ss / 60].map(nearestNumber);
  for (const n of dial) {
    st.dial.turns = n;
    setDial(st, t++);
  }
  if (!st.chestOpen || !st.inventory.includes('card')) fail(`dial ${dial} did not open the chest`);
  openCloseup(st, 'log', t++);
  if (!st.log2Read) fail('the torn half was not read');
  examine(st, 'window', t);
  watchWindow(st, t + 10);
  t += 11;
  const word = /round: (\w+) flashes/.exec(st.message.text)?.[1];
  const count = NUMBER_WORDS.indexOf(word);
  if (count < 2) fail(`the porthole says ${st.message.text}`);
  const light = night.counts.indexOf(count); // the chart prints each light's Fl(n)
  useItem(st, 'card', 'chart', t++);
  // a wrong light first: its soundings must not open the door
  const wrong = (light + 1) % 3;
  layCard(st, wrong, t++);
  const wrongCode = readHoles(night, wrong).map((list) => list[0].d).join('');
  for (const k of wrongCode) pressKey(st, k, t);
  pressKey(st, 'E', t++);
  if (st.doorOpen) fail(`the code under ${LIGHTS[wrong].name} opened the door`);
  st.cardAt = null;
  st.inventory.push('card');
  layCard(st, light, t++);
  const code = readHoles(night, light).map((list) => list[0].d).join('');
  for (const k of code) pressKey(st, k, t);
  pressKey(st, 'E', t++);
  if (!st.doorOpen) fail(`${code} under ${LIGHTS[light].name} did not open the door`);
  if (chainCount(st) !== 10) fail(`clue chain ${chainCount(st)} of 10 at the end`);
  return `${night.emblem}|${h}:${m}:${s}|${night.counts}|${night.windowLight}|${night.doorCode}`;
}

const failures = [];
const seen = new Set();
const tally = { emblem: {}, light: {}, count: {} };
for (let no = 1; no <= NIGHTS; no++) {
  try {
    seen.add(checkNight(no));
    const n = makeNight(no);
    tally.emblem[n.emblem] = (tally.emblem[n.emblem] ?? 0) + 1;
    tally.light[LIGHTS[n.windowLight].name] = (tally.light[LIGHTS[n.windowLight].name] ?? 0) + 1;
    tally.count[n.windowCount] = (tally.count[n.windowCount] ?? 0) + 1;
  } catch (err) {
    failures.push(err.message);
  }
}
const solvable = NIGHTS - failures.length;
console.log(`${solvable} of ${NIGHTS} nights solvable through the game's own rules; ${seen.size} different nights`);
console.log(`emblems ${JSON.stringify(tally.emblem)} \u00b7 answering light ${JSON.stringify(tally.light)} \u00b7 flashes ${JSON.stringify(tally.count)}`);
if (failures.length || seen.size !== NIGHTS) {
  console.error(failures.slice(0, 20).join('\n'));
  process.exitCode = 1;
}
// rules.js schedules a few sound and close-up timers; do not wait for them
setTimeout(() => process.exit(process.exitCode ?? 0), 0);
