// rules.js: what happens when the player clicks something, uses an item, picks a key off the ring,
// turns the chest dial, lays the pilot card or presses the door keypad. The only module that changes
// the room's puzzle state.

import { ITEMS, NUMBER_WORDS, formatClock } from './puzzles.js';
import { LIGHTS, flashPeriod } from './night.js';
import { dialNumber, dropItem, giveItem, hasItem, progress, say } from './state.js';
import { sfx } from './audio.js';

const later = (fn, ms) => globalThis.setTimeout(fn, ms);

/** Clicking an object in the room with empty hands. */
export function examine(state, spot, now) {
  const night = state.night;
  switch (spot) {
    case 'coat':
      if (!state.coatSearched) {
        state.coatSearched = true;
        giveItem(state, 'ring');
        progress(state, now);
        sfx.pickup();
        say(state, 'In the oilskin\u2019s pocket: a ring of three brass keys, tagged anchor, gull and star.', now);
      } else {
        sfx.look();
        say(state, 'Only sand and a spent match left in the pockets.', now);
      }
      return;
    case 'drawer':
    case 'desk':
      if (state.drawerOpen) {
        sfx.look();
        say(state, 'The drawer stands open, empty now save a dried-out pen.', now);
      } else {
        if (!state.plateSeen) progress(state, now);
        state.plateSeen = true;
        sfx.nope();
        say(state, `The desk drawer is locked. Its brass lock plate is engraved with a ${night.emblem}.`, now);
      }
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
      say(state, `The wall clock stopped at ${formatClock(night.clock)}. No one has wound it since.`, now);
      return;
    case 'chart':
      openCloseup(state, 'chart', now);
      if (state.cardAt !== null) say(state, `The pilot card\u2019s notch sits on ${LIGHTS[state.cardAt].name} light. Four soundings show through.`, now);
      else if (hasItem(state, 'card')) say(state, 'Click a light on the chart to set the card\u2019s notch on it.', now);
      else say(state, 'A chart of the sound: three lights, each printed with its flashes, and dozens of soundings.', now);
      return;
    case 'window':
      openCloseup(state, 'window', now);
      say(state, state.counted ? `The far light: ${NUMBER_WORDS[night.windowCount]} flashes, then dark.` : 'Across the sound a light flashes in groups, then rests. Watch it go round once.', now);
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
  if (item === 'ring' && (spot === 'drawer' || spot === 'desk')) {
    if (state.drawerOpen) return;
    if (!state.plateSeen) progress(state, now);
    state.plateSeen = true;
    openCloseup(state, 'keys', now);
    say(state, `Three keys, one keyhole. The lock plate is engraved with a ${state.night.emblem}.`, now);
    return;
  }
  if (item === 'card' && spot === 'chart') {
    openCloseup(state, 'chart', now);
    say(state, 'Click a light on the chart to set the card\u2019s notch on it.', now);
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
    state.selected = null;
    if (item === 'log') openCloseup(state, 'log', now);
    return;
  }
  state.selected = item;
  sfx.look();
  say(state, ITEMS[item].text, now);
}

export function openCloseup(state, which, now) {
  state.closeup = which;
  state.closeupAt = now;
  if (which === 'log') {
    if (!state.logRead || (state.logWhole && !state.log2Read)) progress(state, now);
    state.logRead = true;
    if (state.logWhole) state.log2Read = true;
  }
  if (which === 'chart') state.chartSeen = true;
  if (which === 'clock') {
    if (!state.clockRead) progress(state, now);
    state.clockRead = true;
  }
  if (which === 'log' || which === 'chart') sfx.page();
  else sfx.look();
}

export function closeCloseup(state) {
  state.closeup = null;
}

/** Trying one key of the ring in the drawer lock. */
export function chooseKey(state, emblem, now) {
  if (state.drawerOpen) return;
  if (emblem !== state.night.emblem) {
    state.keys.flash = { color: 'bad', at: now, emblem };
    state.wrongTries++;
    sfx.wrong();
    say(state, `The ${emblem} key goes in but will not turn.`, now);
    return;
  }
  state.keys.flash = { color: 'good', at: now, emblem };
  state.drawerOpen = true;
  dropItem(state, 'ring');
  giveItem(state, 'log');
  progress(state, now);
  sfx.unlock();
  later(() => sfx.slide(), 260);
  say(state, `The ${emblem} key turns with a dry click. In the drawer: a page torn from the keeper\u2019s log.`, now);
  later(() => {
    if (state.closeup === 'keys') openCloseup(state, 'log', state.now);
  }, 900);
}

/** The far light has been watched for one whole turn: its flashes are counted. */
export function watchWindow(state, now) {
  if (state.counted || state.closeup !== 'window') return;
  if (now - state.closeupAt < flashPeriod(state.night.windowCount) + 0.2) return;
  state.counted = true;
  progress(state, now);
  sfx.set();
  say(state, `You watch it go round: ${NUMBER_WORDS[state.night.windowCount]} flashes, then dark. Again: ${NUMBER_WORDS[state.night.windowCount]}.`, now);
}

/** Setting the pilot card's notch on light i of the chart. */
export function layCard(state, i, now) {
  if (!hasItem(state, 'card')) return;
  state.cardAt = i;
  dropItem(state, 'card');
  progress(state, now);
  sfx.set();
  say(state, `The notch sits on ${LIGHTS[i].name} light. Four soundings show through the holes: read them I to IV.`, now);
}

/** Lifting the card off the chart again, back into the hand. */
export function liftCard(state, now) {
  if (state.cardAt === null || state.doorOpen) return;
  state.cardAt = null;
  giveItem(state, 'card');
  state.selected = 'card';
  sfx.page();
  say(state, 'You lift the pilot card. Click a light to set its notch there.', now);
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
  const code = state.night.dialCode;
  d.entered.push(dialNumber(state));
  sfx.set();
  if (d.entered.length < code.length) return;
  if (d.entered.every((n, i) => n === code[i])) {
    state.chestOpen = true;
    state.logWhole = true;
    d.flash = { color: 'good', at: now };
    giveItem(state, 'card');
    progress(state, now);
    sfx.unlock();
    later(() => sfx.slide(), 350);
    say(state, 'The dial drops with a heavy clunk. Under the lid: a brass pilot card, wrapped in the torn half of the log page.', now);
    later(() => {
      if (state.closeup === 'dial') openCloseup(state, 'log', state.now);
    }, 1300);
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
  const code = state.night.doorCode;
  if (key === 'C') {
    pad.entry = pad.entry.slice(0, -1);
    sfx.key();
    return;
  }
  if (key === 'E') {
    if (pad.entry.length < code.length) {
      sfx.nope();
      say(state, 'The keypad wants four digits.', now);
      return;
    }
    if (pad.entry === code) {
      state.doorOpen = true;
      pad.flash = { color: 'good', at: now };
      progress(state, now);
      sfx.unlock();
      later(() => sfx.door(), 500);
      say(state, 'The bolt slams back. The door swings open on the stairs, and the cold air of the sea.', now);
      later(() => {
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
  if (pad.entry.length >= code.length) pad.entry = '';
  pad.entry += key;
  sfx.key();
}

export function itemHeld(state) {
  return state.selected && hasItem(state, state.selected) ? state.selected : null;
}
