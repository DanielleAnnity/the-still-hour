// state.js: the whole game as plain data, plus the few questions every other module asks of it
// (which links of the clue chain are done, which locks are open, how long the player has been stuck).

import { CHAIN } from './puzzles.js';
import { makeNight } from './night.js';

/** Seconds without progress before the keeper's lantern offers a hint, then between hints. */
export const STALL_FIRST = 45;
export const STALL_NEXT = 25;

export function createState(night = makeNight(1)) {
  return {
    phase: 'title', // title | play | escaped
    night,
    startedAt: 0,
    endedAt: 0,
    now: 0,
    inventory: [], // item ids, in the order found
    used: [], // items spent on a lock, kept greyed in the tray
    selected: null, // the item id held on the cursor, if any
    coatSearched: false,
    plateSeen: false,
    drawerOpen: false,
    logRead: false,
    clockRead: false,
    chestOpen: false,
    logWhole: false, // the torn half from the chest joined to the page
    log2Read: false,
    counted: false, // watched one full turn of the far light
    chartSeen: false,
    cardAt: null, // the light (0..2) the card's notch sits on, or null
    doorOpen: false,
    closeup: null, // clock | chart | log | dial | keypad | window | keys | null
    closeupAt: 0,
    hover: null, // the room spot under the mouse
    mouse: { x: -100, y: -100, down: false },
    message: { text: '', at: -100 },
    dial: { turns: 0, shown: 0, entered: [], flash: null },
    keypad: { entry: '', flash: null },
    keys: { flash: null }, // the key ring chooser
    hints: { used: 0, tier: 0, lastProgressAt: 0, shown: null },
    wrongTries: 0,
    anim: { drawer: 0, chest: 0, door: 0 },
    muted: false,
  };
}

export function startGame(state, now, night = state.night) {
  const muted = state.muted;
  Object.assign(state, createState(night));
  state.muted = muted;
  state.phase = 'play';
  state.startedAt = now;
  state.now = now;
  state.hints.lastProgressAt = now;
  say(state, 'The lamp has gone dark. The keeper is gone. The door is bolted from the inside.', now);
}

/** Shows a line in the caption strip at the foot of the room. */
export function say(state, text, now) {
  state.message = { text, at: now };
}

/** Marks real progress: the stall timer restarts and hints go back to their first tier. */
export function progress(state, now) {
  state.hints.lastProgressAt = now;
  state.hints.tier = 0;
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (!state.inventory.includes(id)) state.inventory.push(id);
  state.used = state.used.filter((it) => it !== id);
}

export function dropItem(state, id) {
  state.inventory = state.inventory.filter((it) => it !== id);
  if (!state.used.includes(id)) state.used.push(id);
  if (state.selected === id) state.selected = null;
}

/** Whether the card lies on the light that answers the window. */
export function cardRight(state) {
  return state.cardAt === state.night.windowLight;
}

/** Each link of the clue chain: done or not. */
export function chainDone(state) {
  const done = {
    coat: state.coatSearched,
    plate: state.plateSeen,
    drawer: state.drawerOpen,
    log: state.logRead,
    clock: state.clockRead,
    chest: state.chestOpen,
    log2: state.log2Read,
    count: state.counted,
    laid: cardRight(state) || state.doorOpen,
    door: state.doorOpen,
  };
  return CHAIN.map((link) => ({ ...link, done: Boolean(done[link.id]) }));
}

export function chainCount(state) {
  return chainDone(state).filter((l) => l.done).length;
}

/** The first link not yet done: what the lantern's hints are about. */
export function stage(state) {
  const next = chainDone(state).find((l) => !l.done);
  return next ? next.id : 'door';
}

/** The three locks of the room, in the order they open. */
export function locks(state) {
  return [
    { id: 'drawer', name: 'Desk drawer', kind: 'key', open: state.drawerOpen },
    { id: 'chest', name: 'Sea chest', kind: 'dial', open: state.chestOpen },
    { id: 'door', name: 'Door', kind: 'keypad', open: state.doorOpen },
  ];
}

/** The number under the chest dial's notch, 1 to 12. */
export function dialNumber(state) {
  const n = ((state.dial.turns % 12) + 12) % 12;
  return n === 0 ? 12 : n;
}

export function elapsed(state) {
  if (state.phase === 'title') return 0;
  const end = state.endedAt || state.now;
  return Math.max(0, end - state.startedAt);
}

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
