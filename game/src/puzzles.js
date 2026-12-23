// puzzles.js: the words of the room: the items, the two halves of the keeper's log, the ten links
// of the clue chain and the lantern's hints. The answers themselves come from the night (night.js).

import { LIGHTS } from './night.js';

export const ITEMS = {
  ring: { name: 'Key ring', text: 'Three brass keys on a ring, tagged with an anchor, a gull and a star.' },
  log: { name: "Keeper's log", text: 'The keeper\u2019s log page. Click it again to read.' },
  card: { name: 'Pilot card', text: 'A brass card punched with four holes, I to IV, and a notch cut in one corner.' },
};

/** What the tray says of an item already spent on a lock. */
export const USED_TEXT = {
  ring: 'The key ring hangs from the drawer lock.',
  card: 'The pilot card lies on the chart. Open the chart to read it, or to lift it.',
  log: 'The log page.',
};

export const NUMBER_WORDS = ['none', 'one', 'two', 'three', 'four', 'five'];

export function formatClock({ h, m, s }) {
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** The log's lines about the chest, repeated beside the dial once the page is found. */
export const LOG_DIAL_LINES = ['My chest keeps the same', 'moment: the short hand,', 'the long hand, then', 'the red one.'];

/** The top half of the page, from the drawer. */
export function logTop(night) {
  return {
    title: night.date,
    lines: [
      'Fog since noon. At dusk our lamp failed, and the',
      'Merrow came onto the rocks below us.',
      'I stopped the wall clock at that moment, so this',
      'room would never forget it. My chest keeps the',
      'same moment: the short hand, the long hand,',
      'then the red one.',
    ],
  };
}

/** The bottom half, wrapped round the pilot card in the chest. */
export const LOG_BOTTOM = {
  lines: [
    'The card reads my chart as a pilot reads it. Set its',
    'notch on the light that answers my window: count it,',
    'and the chart will name it. Then hole by hole, I to IV.',
  ],
  sign: '\u2014 E. Varrow, Keeper',
};

/** The ten links of the clue chain, in the order the room gives them up. */
export const CHAIN = [
  { id: 'coat', text: 'Search the keeper\u2019s coat' },
  { id: 'plate', text: 'See the emblem on the drawer\u2019s lock plate' },
  { id: 'drawer', text: 'Open the drawer with the matching key' },
  { id: 'log', text: 'Read the log: the chest keeps the moment' },
  { id: 'clock', text: 'Read the stopped clock' },
  { id: 'chest', text: 'Set the chest dial' },
  { id: 'log2', text: 'Read the log\u2019s torn half' },
  { id: 'count', text: 'Count the far light\u2019s flashes' },
  { id: 'laid', text: 'Lay the card\u2019s notch on that light' },
  { id: 'door', text: 'Read the holes I to IV and open the door' },
];

/** Two hints for each link: a nudge, then the plain answer. */
export function hintsFor(id, night) {
  const light = LIGHTS[night.windowLight].name;
  const n = night.windowCount;
  switch (id) {
    case 'coat':
      return ['The keeper came in from the storm and hung something up by the door.', 'Click the oilskin coat on its peg to search the pockets.'];
    case 'plate':
    case 'drawer':
      return [
        'Three keys, one keyhole. The lock plate on the desk drawer is engraved with something.',
        `The lock plate shows a ${night.emblem}. Select the key ring, click the drawer, and choose the ${night.emblem} key.`,
      ];
    case 'log':
      return ['You found a page in the drawer. Read it: click it twice in the tray.', 'Click the keeper\u2019s log in your inventory, then click it again to read it.'];
    case 'clock':
    case 'chest': {
      const [a, b, c] = night.dialCode;
      return [
        'The log says the chest keeps the moment the wall clock stopped. Which number does each hand rest on?',
        `Short hand on ${a}, long hand on ${b}, red hand on ${c}: set the chest dial to ${a}, then ${b}, then ${c}.`,
      ];
    }
    case 'log2':
      return ['The pilot card was wrapped in paper. Read the log again: the page is whole now.', 'Click the keeper\u2019s log in your inventory twice and read the bottom half.'];
    case 'count':
      return ['\u201cThe light that answers my window.\u201d Look out of the porthole and count.', `Open the porthole: the far light flashes ${NUMBER_WORDS[n]} times, then rests.`];
    case 'laid':
      return [
        `The chart prints each light with its flashes: Fl(${n}) means ${NUMBER_WORDS[n]} flashes.`,
        `${light} light is Fl(${n}). Open the chart with the pilot card and click ${light}: the card\u2019s notch sits on it.`,
      ];
    case 'door':
      return [
        'Read only the numbers inside the card\u2019s holes, in the order of their numerals, not left to right.',
        `Through the holes, I to IV: ${[...night.doorCode].join(', ')}. Type ${night.doorCode} on the keypad by the door.`,
      ];
    default:
      return ['Look around the room.', 'Look around the room.'];
  }
}
