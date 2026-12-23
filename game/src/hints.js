// hints.js: the keeper's lantern. It stays cold while the player is making progress and only
// wakes once the room has stalled, then gives a nudge first and the plain answer after.

import { hintsFor } from './puzzles.js';
import { STALL_FIRST, STALL_NEXT, say, stage } from './state.js';
import { sfx } from './audio.js';

/** Seconds of stall the current hint tier needs. */
function stallNeeded(state) {
  return state.hints.tier === 0 ? STALL_FIRST : STALL_NEXT;
}

/** 0..1: how close the lantern is to waking. */
export function hintCharge(state) {
  if (state.phase !== 'play') return 0;
  const waited = state.now - state.hints.lastProgressAt;
  return Math.max(0, Math.min(1, waited / stallNeeded(state)));
}

export function hintReady(state) {
  return hintCharge(state) >= 1 && state.hints.tier < 2;
}

/** Asking the lantern for help. */
export function askHint(state, now) {
  if (state.phase !== 'play') return;
  if (!hintReady(state)) {
    const left = Math.ceil(stallNeeded(state) - (now - state.hints.lastProgressAt));
    sfx.nope();
    if (state.hints.tier >= 2) say(state, 'The lantern has told you all it knows about this. Trust what you have read.', now);
    else say(state, `The keeper\u2019s lantern is still cold. Keep looking (${Math.max(1, left)}s).`, now);
    return;
  }
  const lines = hintsFor(stage(state), state.night);
  const text = lines[Math.min(state.hints.tier, lines.length - 1)];
  state.hints.tier++;
  state.hints.used++;
  state.hints.lastProgressAt = now;
  state.hints.shown = { text, at: now };
  sfx.hint();
  say(state, `Lantern: ${text}`, now);
}

/** Plays the lantern's chime once, the moment a hint becomes ready. */
export function watchHint(state) {
  const ready = hintReady(state);
  if (ready && !state.hints.chimed) sfx.hint();
  state.hints.chimed = ready;
}
