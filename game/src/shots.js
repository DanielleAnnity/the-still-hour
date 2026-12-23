// shots.js: fixed scenes for the screenshots (?shot=cover, dial, chart, escaped), each built by
// playing the room's own rules into a known state on a fixed night, so every picture is the real game.

import { SPOTS } from './layout.js';
import { FLASH, flashPeriod, makeNight } from './night.js';
import { createState, startGame } from './state.js';
import { chooseKey, closeCloseup, examine, layCard, openCloseup, pressKey, setDial, useItem } from './rules.js';

/** The night every screenshot shows. */
export const SHOT_NIGHT = 504;

/** A moment when the far light is at the top of a flash, so the porthole shows it. */
function flashMoment(count) {
  return flashPeriod(count) * 40 + FLASH.gap + FLASH.on / 2;
}

export function applyShot(state, name, nightNo = SHOT_NIGHT) {
  const night = makeNight(nightNo);
  const t = flashMoment(night.windowCount);
  Object.assign(state, createState(night));
  startGame(state, t - 277, night);
  state.now = t;
  state.muted = true;
  // lock I: the coat's key ring, the lock plate, one wrong key, then the matching one; the log read
  examine(state, 'coat', t);
  examine(state, 'drawer', t);
  useItem(state, 'ring', 'drawer', t);
  chooseKey(state, night.emblem === 'star' ? 'anchor' : 'star', t);
  chooseKey(state, night.emblem, t);
  openCloseup(state, 'log', t);
  examine(state, 'clock', t);
  closeCloseup(state);
  state.anim.drawer = 1;
  const code = night.dialCode;
  if (name === 'dial') {
    state.dial.entered = [code[0]];
    state.dial.turns = code[1] + 12; // the notch on the second number, about to be set
    state.dial.shown = code[1] + 12 - 0.18;
    openCloseup(state, 'dial', t - 5);
    state.message = { text: '', at: 0 };
    return t;
  }
  // lock II: the dial set to the stopped moment; the torn half of the log read
  for (const n of code) {
    state.dial.turns = n;
    setDial(state, t);
  }
  state.dial.shown = state.dial.turns;
  state.anim.chest = 1;
  openCloseup(state, 'log', t);
  closeCloseup(state);
  // the far light watched for one turn, the chart looked at
  openCloseup(state, 'window', t - 10);
  state.counted = true;
  openCloseup(state, 'chart', t);
  closeCloseup(state);
  if (name === 'cover') {
    state.selected = 'card';
    state.mouse = { x: SPOTS.chart.x + 70, y: SPOTS.chart.y + 132, down: false };
    state.hover = 'chart';
    state.message = { text: 'Log: \u201cSet its notch on the light that answers my window: count it, and the chart will name it.\u201d', at: t - 1 };
    state.hints.lastProgressAt = t - 20;
    return t;
  }
  layCard(state, night.windowLight, t);
  state.hints.used = 1;
  if (name === 'chart') {
    openCloseup(state, 'chart', t - 0.6);
    return t;
  }
  // lock III: the four soundings, I to IV
  openCloseup(state, 'keypad', t);
  for (const k of night.doorCode) pressKey(state, k, t);
  pressKey(state, 'E', t);
  closeCloseup(state);
  state.anim.door = 1;
  state.phase = 'escaped';
  state.endedAt = t - 5;
  state.startedAt = state.endedAt - 402;
  return t;
}
