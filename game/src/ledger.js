// ledger.js: the keeper's ledger of the three locks. It writes down what the player has found for
// each lock as they find it (facts only; a lock's answer appears once it is open), so the chain of
// clues stays in view under the room.

import { LIGHTS } from './night.js';
import { CHAIN, formatClock } from './puzzles.js';
import { chainCount } from './state.js';

/** The three rows of the ledger: numeral, lock, what is known so far, and the answer once open. */
export function ledger(state) {
  const n = state.night;
  const k = n.windowCount;
  const named = `${LIGHTS[n.windowLight].name} Lt.`;
  const ring = 'ring: anchor, gull, star';

  let drawer = 'locked \u00b7 a brass lock plate';
  if (state.drawerOpen) drawer = `lock plate: ${n.emblem} \u00b7 the ${n.emblem} key`;
  else if (state.plateSeen && state.coatSearched) drawer = `lock plate: ${n.emblem} \u00b7 ${ring}`;
  else if (state.plateSeen) drawer = `lock plate: ${n.emblem} \u00b7 no key yet`;
  else if (state.coatSearched) drawer = `${ring} \u00b7 which lock?`;

  let chest = 'dial 1\u201312, like a clock face';
  const clock = `clock ${formatClock(n.clock)}`;
  if (state.logRead && state.clockRead) chest = `${clock} \u00b7 log: short, long, red hand`;
  else if (state.clockRead) chest = `${clock} \u00b7 the log says what of it?`;
  else if (state.logRead) chest = 'log: short hand, long hand, red hand';

  let door = 'keypad, four digits';
  if (state.doorOpen) door = `card on ${named} \u00b7 holes I\u2192IV`;
  else if (state.cardAt !== null) door = `card on ${LIGHTS[state.cardAt].name} Lt. \u00b7 I\u2192IV: ${[...n.codes[state.cardAt]].join(' ')}`;
  else if (state.counted && state.chartSeen) door = `far light \u00d7${k} = Fl(${k}), ${named} \u00b7 the notch there`;
  else if (state.counted) door = `far light flashes \u00d7${k} \u00b7 find Fl(${k}) on the chart`;
  else if (state.log2Read) door = 'card\u2019s notch on the light that answers the window';

  return [
    { numeral: 'I', name: 'Drawer', text: drawer, open: state.drawerOpen, answer: state.drawerOpen ? `${n.emblem} key` : '' },
    { numeral: 'II', name: 'Chest', text: chest, open: state.chestOpen, answer: state.chestOpen ? n.dialCode.join(' \u00b7 ') : '' },
    { numeral: 'III', name: 'Door', text: door, open: state.doorOpen, answer: state.doorOpen ? n.doorCode : '' },
  ];
}

/** How many links of the ten-link clue chain are done. */
export function chainProgress(state) {
  return { done: chainCount(state), of: CHAIN.length };
}
