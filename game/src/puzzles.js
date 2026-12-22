// puzzles.js: the room's secrets in one place: the codes, the items, the keeper's log, the sea
// chart's soundings and the hints. Everything the player must work out is derived from here.

/** The wall clock stopped at 7:10:45: short hand on 7, long hand on 2, red second hand on 9. */
export const CLOCK_TIME = { h: 7, m: 10, s: 45 };

/** The chest dial (numbers 1 to 12, like the clock face): short hand, long hand, red hand. */
export const DIAL_CODE = [7, 2, 9];

/** The door keypad: the four soundings the pilot card's holes show, read I, II, III, IV. */
export const DOOR_CODE = '4179';

/** What the tray says of an item already spent on a lock. */
export const USED_TEXT = {
  key: 'The brass key stays in the drawer lock.',
  card: 'The pilot card lies on the chart, where it belongs.',
  log: 'The log page.',
};

export const ITEMS = {
  key: { name: 'Brass key', text: 'A small brass key, green with salt, warm from the coat pocket.' },
  log: { name: "Keeper's log", text: 'A torn page from the keeper\u2019s log. Click it again to read.' },
  card: { name: 'Pilot card', text: 'A brass card punched with four holes, marked I to IV. It is the size of the chart.' },
};

/** The log's lines about the chest, repeated beside the dial once the page is found. */
export const LOG_DIAL_LINES = ['My chest keeps the same', 'moment: the short hand,', 'the long hand, then', 'the red one.'];

export const LOG_PAGE = {
  title: '9th November',
  lines: [
    'Fog since noon. At dusk the lamp failed, and',
    'the Merrow came onto the rocks below us.',
    'I could do nothing but watch.',
    '',
    'I stopped the wall clock at that moment, so',
    'this room would never forget it. My chest keeps',
    'the same moment: the short hand, the long hand,',
    'then the red one.',
    '',
    'The card inside reads my chart as a pilot reads',
    'it: hole by hole, I to IV. That is the way out.',
  ],
  sign: '\u2014 E. Varrow, Keeper',
};

/** A tiny seeded generator, so the chart is the same in every game and every screenshot. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The coastline of the chart: land lies left of coastX(y), both in 0..1 chart units. */
export function coastX(y) {
  return 0.13 + 0.045 * Math.sin(y * 9.3) + 0.03 * Math.sin(y * 23) + 0.14 * Math.exp(-(((y - 0.52) / 0.07) ** 2));
}

/** The four soundings the card's holes fall on, with the numeral engraved beside each hole. */
export const CARD_HOLES = [
  { numeral: 'I', x: 0.74, y: 0.63, v: '4' },
  { numeral: 'II', x: 0.38, y: 0.27, v: '1' },
  { numeral: 'III', x: 0.57, y: 0.2, v: '7' },
  { numeral: 'IV', x: 0.45, y: 0.77, v: '9' },
];

/** Where the pilot card lies on the chart, in chart units: smaller than the chart, so the coast shows. */
export const CARD_RECT = { u0: 0.27, v0: 0.07, u1: 0.87, v1: 0.9 };

/** Every depth sounding printed on the chart: the four under the holes hide among the rest. */
export const SOUNDINGS = (() => {
  const rand = seeded(9117);
  const list = CARD_HOLES.map((h) => ({ x: h.x, y: h.y, v: h.v }));
  let tries = 0;
  while (list.length < 46 && tries < 4000) {
    tries++;
    const y = 0.08 + rand() * 0.84;
    const x = coastX(y) + 0.07 + rand() * (0.94 - coastX(y) - 0.07);
    if (list.some((p) => Math.hypot(p.x - x, (p.y - y) * 0.8) < 0.075)) continue;
    const deep = rand();
    const v = deep < 0.45 ? String(1 + Math.floor(rand() * 9)) : String(10 + Math.floor(rand() * 38));
    list.push({ x, y, v });
  }
  return list;
})();

/** Two hints for each stage of the room: a nudge, then the plain answer. */
export const HINTS = {
  coat: [
    'The keeper came in from the storm and hung something up by the door.',
    'Click the oilskin coat on its peg to search the pockets.',
  ],
  drawer: [
    'A small brass key wants a small brass keyhole. Look at the desk.',
    'Select the brass key in your inventory, then click the desk drawer.',
  ],
  chest: [
    'The log says the chest keeps the moment the wall clock stopped. Look closely at its hands.',
    'Short hand on 7, long hand on 2, red hand on 9: set the chest dial to 7, then 2, then 9.',
  ],
  chart: [
    'The pilot card is exactly the size of something framed on the wall.',
    'Select the pilot card, then click the sea chart above the desk.',
  ],
  door: [
    'Read only the numbers inside the card\u2019s holes, in the order of their numerals, not left to right.',
    'I is 4, II is 1, III is 7, IV is 9: type 4179 on the keypad by the door.',
  ],
};
