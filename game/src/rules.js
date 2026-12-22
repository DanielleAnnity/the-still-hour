// rules.js: what happens when the player clicks something, uses an item on something, turns the
// chest dial or presses the door keypad. The only module that changes the room's puzzle state.

import { CLOCK_TIME, DIAL_CODE, DOOR_CODE, ITEMS } from './puzzles.js';
import { dialNumber, dropItem, giveItem, hasItem, progress, say } from './state.js';
import { sfx } from './audio.js';

/** Clicking an object in the room with empty hands. */
export function examine(state, spot, now) {
  switch (spot) {
    case 'coat':
      if (!state.coatSearched) {
        state.coatSearched = true;
        giveItem(state, 'key');
        progress(state, now);
        sfx.pickup();
        say(state, 'You search the keeper\u2019s oilskin coat. In the pocket: a small brass key.', now);
      } else {
        sfx.look();
        say(state, 'Only sand and a spent match left in the pockets.', now);
      }
      return;
    case 'drawer':
      if (state.drawerOpen) {
        sfx.look();
        say(state, 'The drawer is empty now, save a dried-out pen.', now);
      } else {
        sfx.nope();
        say(state, 'The desk drawer is locked. A small brass keyhole.', now);
      }
      return;
    case 'desk':
      sfx.look();
      say(state, state.drawerOpen ? 'The keeper\u2019s desk. The drawer stands open.' : 'The keeper\u2019s desk. One drawer, locked.', now);
      return;
    case 'chest':
    case 'dial':
      if (state.chestOpen) {
        sfx.look();
        say(state, 'The sea chest is open and empty, smelling of tar.', now);
      } else {
        openCloseup(state, 'dial', now);
        say(state, 'A sea chest painted MERROW, shut with a brass dial lock numbered 1 to 12.', now);
      }
      return;
    case 'keypad':
      openCloseup(state, 'keypad', now);
      say(state, state.doorOpen ? 'The keypad glows green.' : 'A brass keypad wired to the door bolt. Four digits.', now);
      return;
    case 'door':
      sfx.nope();
      say(state, state.doorOpen ? 'The way down the stairs is open.' : 'Iron bands, no keyhole. The bolt answers only to the keypad beside it.', now);
      return;
    case 'clock':
      openCloseup(state, 'clock', now);
      say(state, `The wall clock has stopped at ${CLOCK_TIME.h}:${String(CLOCK_TIME.m).padStart(2, '0')} and ${CLOCK_TIME.s} seconds. No one has wound it since.`, now);
      return;
    case 'chart':
      openCloseup(state, 'chart', now);
      say(state, state.cardLaid ? 'The pilot card lies over the chart. Four numbers show through.' : 'A sea chart of the sound, crowded with depth soundings.', now);
      return;
    case 'window':
      openCloseup(state, 'window', now);
      say(state, 'Across the sound the Skerry light still turns. Ours is dark.', now);
      return;
    case 'lamp':
      sfx.look();
      say(state, 'The oil lamp gutters. It is the only warm thing in the room.', now);
      return;
    default:
      return;
  }
}

/** Using the held item on an object in the room. */
export function useItem(state, item, spot, now) {
  if (item === 'key' && (spot === 'drawer' || spot === 'desk')) {
    if (state.drawerOpen) return;
    state.drawerOpen = true;
    dropItem(state, 'key');
    giveItem(state, 'log');
    progress(state, now);
    sfx.unlock();
    window.setTimeout(() => sfx.slide(), 260);
    say(state, 'The key turns with a dry click. The drawer slides open: inside, a torn page of the keeper\u2019s log.', now);
    openCloseup(state, 'log', now + 0.9);
    return;
  }
  if (item === 'card' && spot === 'chart') {
    state.cardLaid = true;
    dropItem(state, 'card');
    progress(state, now);
    sfx.set();
    openCloseup(state, 'chart', now);
    say(state, 'The card fits the frame exactly. Four soundings show through its holes, each beside a numeral.', now);
    return;
  }
  if (item === 'log') {
    openCloseup(state, 'log', now);
    state.selected = null;
    return;
  }
  sfx.nope();
  say(state, `The ${ITEMS[item].name.toLowerCase()} is no use there.`, now);
}

/** Clicking an item in the inventory: select it, or read it if it is already held. */
export function clickItem(state, item, now) {
  if (state.selected === item) {
    if (item === 'log') {
      state.selected = null;
      openCloseup(state, 'log', now);
      return;
    }
    state.selected = null;
    return;
  }
  state.selected = item;
  sfx.look();
  say(state, ITEMS[item].text, now);
}

export function openCloseup(state, which, now) {
  state.closeup = which;
  state.closeupAt = now;
  if (which === 'log' || which === 'chart') sfx.page();
  else sfx.look();
}

export function closeCloseup(state) {
  state.closeup = null;
}

/** Turns the chest dial one number: +1 clockwise, -1 back. */
export function turnDial(state, dir) {
  if (state.chestOpen) return;
  state.dial.turns += dir;
  sfx.tick();
}

/** Presses the dial's set button: the number under the notch is entered. */
export function setDial(state, now) {
  if (state.chestOpen) return;
  const d = state.dial;
  d.entered.push(dialNumber(state));
  sfx.set();
  if (d.entered.length < DIAL_CODE.length) return;
  if (d.entered.every((n, i) => n === DIAL_CODE[i])) {
    state.chestOpen = true;
    d.flash = { color: 'good', at: now };
    giveItem(state, 'card');
    progress(state, now);
    sfx.unlock();
    window.setTimeout(() => sfx.slide(), 350);
    say(state, 'The dial drops into place with a heavy clunk. Under the lid, wrapped in oilcloth: a brass pilot card with four holes.', now);
    window.setTimeout(() => {
      if (state.closeup === 'dial') state.closeup = null;
    }, 1100);
  } else {
    d.flash = { color: 'bad', at: now };
    d.entered = [];
    state.wrongTries++;
    sfx.wrong();
    say(state, 'The dial jams and spins back. Wrong combination.', now);
  }
}

/** Presses one key of the door keypad: a digit, 'C' to clear, 'E' to try the code. */
export function pressKey(state, key, now) {
  if (state.doorOpen) return;
  const pad = state.keypad;
  if (key === 'C') {
    pad.entry = pad.entry.slice(0, -1);
    sfx.key();
    return;
  }
  if (key === 'E') {
    if (pad.entry.length < DOOR_CODE.length) {
      sfx.nope();
      say(state, 'The keypad wants four digits.', now);
      return;
    }
    if (pad.entry === DOOR_CODE) {
      state.doorOpen = true;
      pad.flash = { color: 'good', at: now };
      progress(state, now);
      sfx.unlock();
      window.setTimeout(() => sfx.door(), 500);
      say(state, 'The bolt slams back. The door swings open on the stairs, and the cold air of the sea.', now);
      window.setTimeout(() => {
        state.closeup = null;
      }, 900);
    } else {
      pad.flash = { color: 'bad', at: now };
      pad.entry = '';
      state.wrongTries++;
      sfx.wrong();
      say(state, 'A flat buzz. The bolt does not move.', now);
    }
    return;
  }
  if (pad.entry.length >= DOOR_CODE.length) pad.entry = '';
  pad.entry += key;
  sfx.key();
}

export function itemHeld(state) {
  return state.selected && hasItem(state, state.selected) ? state.selected : null;
}
