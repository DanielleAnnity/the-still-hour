// state.js: the whole game as plain data, plus the few questions every other module asks of it
// (which stage the room is at, which locks are open, how long the player has been stuck).

/** Seconds without progress before the keeper's lantern offers a hint, then between hints. */
export const STALL_FIRST = 45;
export const STALL_NEXT = 25;

export function createState() {
  return {
    phase: 'title', // title | play | escaped
    startedAt: 0,
    endedAt: 0,
    now: 0,
    inventory: [], // item ids, in the order found
    used: [], // items spent on a lock, kept greyed in the tray
    selected: null, // the item id held on the cursor, if any
    coatSearched: false,
    drawerOpen: false,
    chestOpen: false,
    cardLaid: false,
    doorOpen: false,
    closeup: null, // clock | chart | log | dial | keypad | window | null
    hover: null, // the room spot under the mouse
    mouse: { x: -100, y: -100, down: false },
    message: { text: '', at: -100 },
    dial: { turns: 0, shown: 0, entered: [], flash: null },
    keypad: { entry: '', flash: null },
    hints: { used: 0, tier: 0, lastProgressAt: 0, shown: null },
    wrongTries: 0,
    anim: { drawer: 0, chest: 0, door: 0 },
    muted: false,
  };
}

export function startGame(state, now) {
  const muted = state.muted;
  Object.assign(state, createState());
  state.muted = muted;
  state.phase = 'play';
  state.startedAt = now;
  state.now = now;
  state.hints.lastProgressAt = now;
  say(state, 'The lamp has gone dark. The keeper is gone. The door is locked from the inside.', now);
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
}

export function dropItem(state, id) {
  state.inventory = state.inventory.filter((it) => it !== id);
  if (!state.used.includes(id)) state.used.push(id);
  if (state.selected === id) state.selected = null;
}

/** Which of the room's five stages the player is on, for hints and the objective line. */
export function stage(state) {
  if (!state.drawerOpen) return hasItem(state, 'key') ? 'drawer' : 'coat';
  if (!state.chestOpen) return 'chest';
  if (!state.cardLaid) return 'chart';
  return 'door';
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
  const end = state.endedAt || state.now;
  return Math.max(0, end - state.startedAt);
}

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
