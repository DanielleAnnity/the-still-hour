// main.js: starts The Still Hour: loads the painted backdrop, sizes the canvas, routes input to
// the rules, eases the animations and draws one frame at a time.

import { BACKDROP, ROOM, VIEW } from './layout.js';
import { createState, startGame, say } from './state.js';
import { chooseKey, clickItem, closeCloseup, examine, layCard, liftCard, pressKey, setDial, turnDial, useItem, watchWindow } from './rules.js';
import { makeNight, randomNight } from './night.js';
import { askHint, watchHint } from './hints.js';
import { spotAt } from './hotspots.js';
import { DIAL_BIG, closeupHit, drawCloseup } from './closeups.js';
import { drawRoom } from './room.js';
import { drawCursorItem, drawEscapeScreen, drawHud, drawTitleScreen, lanternHit, muteHit, traySlotAt } from './hud.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import { USED_TEXT } from './puzzles.js';
import { setMuted, wakeAudio } from './audio.js';

const canvas = document.getElementById('room');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const fixedNight = params.get('night') ? Number(params.get('night')) : null;
const state = createState(fixedNight ? makeNight(fixedNight) : randomNight());
const art = { backdrop: null };
let drag = null;
let restartArmedAt = -10;

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  const cssW = Math.floor(VIEW.w * scale);
  const cssH = Math.floor(VIEW.h * scale);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
}

function now() {
  return performance.now() / 1000;
}

/** Eases every moving part toward where the puzzle state says it should be. */
function update(t, dt) {
  state.now = t;
  const ease = (v, target, speed) => (v < target ? Math.min(target, v + dt * speed) : Math.max(target, v - dt * speed));
  state.anim.drawer = ease(state.anim.drawer, state.drawerOpen ? 1 : 0, 2.6);
  state.anim.chest = ease(state.anim.chest, state.chestOpen && state.closeup !== 'dial' ? 1 : 0, 1.6);
  state.anim.door = ease(state.anim.door, state.doorOpen && state.closeup === null ? 1 : 0, 0.75);
  state.dial.shown += (state.dial.turns - state.dial.shown) * Math.min(1, dt * 16);
  if (state.phase === 'play') {
    if (state.doorOpen && !state.endedAt) state.endedAt = t;
    if (state.doorOpen && state.anim.door >= 0.98) state.phase = 'escaped';
    watchWindow(state, t);
    watchHint(state);
  }
}

function render(t) {
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawRoom(ctx, state, art, t);
  drawHud(ctx, state, t);
  if (state.closeup) drawCloseup(ctx, state, art, t);
  if (state.phase === 'title') drawTitleScreen(ctx, state, t);
  if (state.phase === 'escaped') drawEscapeScreen(ctx, state, t);
  drawCursorItem(ctx, state);
  canvas.style.cursor = state.hover || state.closeup ? 'pointer' : 'default';
}

function toggleMute() {
  state.muted = !state.muted;
  setMuted(state.muted);
}

/** Starts the room: the same night again, or a new one (after an escape, or N on the title). */
function begin(nextNight = false) {
  const night = nextNight ? (fixedNight ? makeNight(state.night.no + 1) : randomNight()) : state.night;
  startGame(state, now(), night);
}

const handlers = {
  move(x, y) {
    state.mouse.x = x;
    state.mouse.y = y;
    state.hover = state.phase === 'play' && !state.closeup && y < ROOM.bottom ? spotAt(x, y) : null;
    if (drag) {
      const a = Math.atan2(y - DIAL_BIG.cy, x - DIAL_BIG.cx);
      let d = a - drag.angle;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      drag.acc += d;
      drag.angle = a;
      const step = Math.PI / 6;
      while (Math.abs(drag.acc) >= step) {
        // turning the dial clockwise brings the lower numbers under the notch
        turnDial(state, drag.acc > 0 ? -1 : 1);
        drag.acc -= Math.sign(drag.acc) * step;
      }
    }
  },
  down(x, y, button) {
    const t = now();
    wakeAudio(state.muted);
    state.mouse.down = true;
    if (state.phase === 'title') return begin();
    if (state.phase === 'escaped') {
      if (t - state.endedAt > 2) begin(true);
      return;
    }
    if (button === 2) {
      if (state.closeup) closeCloseup(state);
      else state.selected = null;
      return;
    }
    if (state.closeup) {
      const hit = closeupHit(state, x, y);
      if (hit.type === 'close') closeCloseup(state);
      else if (hit.type === 'turn') turnDial(state, hit.dir);
      else if (hit.type === 'set') setDial(state, t);
      else if (hit.type === 'key') pressKey(state, hit.key, t);
      else if (hit.type === 'layCard') layCard(state, hit.light, t);
      else if (hit.type === 'liftCard') liftCard(state, t);
      else if (hit.type === 'chooseKey') chooseKey(state, hit.emblem, t);
      else if (hit.type === 'dialDrag') drag = { angle: Math.atan2(y - DIAL_BIG.cy, x - DIAL_BIG.cx), acc: 0 };
      return;
    }
    if (lanternHit(x, y)) return askHint(state, t);
    if (muteHit(x, y)) return toggleMute();
    const slot = traySlotAt(x, y);
    if (slot >= 0) {
      const item = state.inventory[slot];
      if (item) clickItem(state, item, t);
      else if (state.used[slot - state.inventory.length]) say(state, USED_TEXT[state.used[slot - state.inventory.length]], t);
      return;
    }
    const spot = y < ROOM.bottom ? spotAt(x, y) : null;
    if (!spot) return;
    if (state.selected) useItem(state, state.selected, spot, t);
    else examine(state, spot, t);
    state.hover = state.closeup ? null : spot;
  },
  up() {
    state.mouse.down = false;
    drag = null;
  },
  wheel(dir) {
    if (state.closeup === 'dial') turnDial(state, dir);
  },
  key(key) {
    const t = now();
    wakeAudio(state.muted);
    const k = key.length === 1 ? key.toLowerCase() : key;
    if (state.phase === 'title') {
      if (k === 'Enter' || k === ' ') begin();
      if (k === 'n') state.night = fixedNight ? makeNight(state.night.no + 1) : randomNight();
      return true;
    }
    if (state.phase === 'escaped') {
      if ((k === 'r' || k === 'Enter') && t - state.endedAt > 2) begin(true);
      return true;
    }
    if (k === 'm') return toggleMute(), true;
    if (state.closeup === 'keypad' && !state.doorOpen) {
      if (/^[0-9]$/.test(k)) return pressKey(state, k, t), true;
      if (k === 'Backspace') return pressKey(state, 'C', t), true;
      if (k === 'Enter') return pressKey(state, 'E', t), true;
    }
    if (state.closeup === 'dial' && !state.chestOpen) {
      if (k === 'ArrowLeft' || k === 'a') return turnDial(state, -1), true;
      if (k === 'ArrowRight' || k === 'd') return turnDial(state, 1), true;
      if (k === 'Enter' || k === ' ') return setDial(state, t), true;
    }
    if (k === 'Escape') {
      if (state.closeup) closeCloseup(state);
      else state.selected = null;
      return true;
    }
    if (k === 'h') return askHint(state, t), true;
    if (k === 'r') {
      if (t - restartArmedAt < 3) begin();
      else {
        restartArmedAt = t;
        say(state, 'Press R again to start the room over.', t);
      }
      return true;
    }
    if (/^[1-5]$/.test(k) && !state.closeup) {
      const item = state.inventory[Number(k) - 1];
      if (item) clickItem(state, item, t);
      return true;
    }
    return false;
  },
};

async function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  art.backdrop = await loadImage(BACKDROP.src);
  if (shot) {
    const t = applyShot(state, shot, fixedNight ?? undefined);
    update(t, 0);
    render(t);
    window.__shotReady = true;
    return;
  }
  bindInput(canvas, handlers);
  window.__stillHour = state; // read by tools/capture.mjs --play to check each lock
  let last = now();
  const frame = () => {
    const t = now();
    update(t, Math.min(0.05, t - last));
    last = t;
    render(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
