// shots.js: fixed scenes for the screenshots (?shot=cover, dial, chart, escaped), each built by
// playing the room's own rules into a known state, so every picture is the real game.

import { DIAL_CODE } from './puzzles.js';
import { SPOTS } from './layout.js';
import { createState, giveItem, startGame } from './state.js';

/** The frozen moment each shot is drawn at (seconds), so fog and flame are the same every run. */
export const SHOT_TIME = 200;

export function applyShot(state, name) {
  const t = SHOT_TIME;
  Object.assign(state, createState());
  startGame(state, t - 277);
  state.now = t;
  state.muted = true;
  // the first lock: coat searched, key turned in the drawer, the log page read
  state.coatSearched = true;
  state.drawerOpen = true;
  state.anim.drawer = 1;
  giveItem(state, 'log');
  state.used = ['key'];
  state.wrongTries = 1;
  if (name === 'cover') {
    state.chestOpen = true;
    state.anim.chest = 1;
    state.dial.turns = DIAL_CODE[2];
    state.dial.shown = DIAL_CODE[2];
    giveItem(state, 'card');
    state.selected = 'card';
    state.mouse = { x: SPOTS.chart.x + 96, y: SPOTS.chart.y + 120, down: false };
    state.hover = 'chart';
    state.message = { text: 'Log: \u201cThe card inside reads my chart as a pilot reads it: hole by hole, I to IV.\u201d', at: t - 1 };
    state.hints.lastProgressAt = t - 20;
  } else if (name === 'dial') {
    state.dial.turns = 14; // the notch on 2: 7 is set, 2 is next
    state.dial.shown = 13.82;
    state.dial.entered = [7];
    state.closeup = 'dial';
    state.closeupAt = t - 5;
    state.message = { text: '', at: 0 };
  } else if (name === 'chart') {
    state.chestOpen = true;
    state.anim.chest = 1;
    state.cardLaid = true;
    state.used = ['key', 'card'];
    state.dial.turns = 9;
    state.dial.shown = 9;
    state.closeup = 'chart';
    state.closeupAt = t - 0.6;
    state.hints.used = 1;
  } else if (name === 'escaped') {
    state.chestOpen = true;
    state.anim.chest = 1;
    state.cardLaid = true;
    state.used = ['key', 'card'];
    state.dial.turns = 9;
    state.dial.shown = 9;
    state.doorOpen = true;
    state.anim.door = 1;
    state.keypad.entry = '4179';
    state.hints.used = 1;
    state.phase = 'escaped';
    state.endedAt = t - 5;
    state.startedAt = state.endedAt - 402;
  }
  return t;
}
