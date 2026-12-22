// closeups.js: the close-up panels that open over the room (clock, chart, log page, chest dial,
// door keypad and porthole), and what a click inside each one means.

import { BACKDROP, PANEL, SPOTS } from './layout.js';
import { DIAL_CODE, LOG_PAGE, LOG_DIAL_LINES } from './puzzles.js';
import { drawChart, drawClock, drawDial } from './props.js';
import { drawPortholeWeather } from './room.js';
import { FONT, brass, glow, grain, woodPanel } from './paint.js';
import { hasItem } from './state.js';

const TAU = Math.PI * 2;

const TITLES = {
  clock: 'The wall clock',
  chart: 'Chart of the sound',
  log: 'A page of the keeper\u2019s log',
  dial: 'The sea chest\u2019s dial',
  keypad: 'The door keypad',
  window: 'Through the porthole',
};

const CLOSE = { x: PANEL.x + PANEL.w - 48, y: PANEL.y + 12, w: 36, h: 36 };
export const DIAL_BIG = { cx: 742, cy: 322, r: 148 };
const DIAL_BUTTONS = {
  left: { x: 606, y: 532, w: 80, h: 50 },
  set: { x: 694, y: 532, w: 96, h: 50 },
  right: { x: 798, y: 532, w: 80, h: 50 },
};
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'E'];
const KEY = { x0: 497, y0: 236, w: 86, h: 64, gap: 14 };
const LAY_CARD = { x: 520, y: 590, w: 240, h: 40 };

function inBox(b, x, y) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function keyBox(i) {
  const c = i % 3;
  const r = Math.floor(i / 3);
  return { x: KEY.x0 + c * (KEY.w + KEY.gap), y: KEY.y0 + r * (KEY.h + KEY.gap), w: KEY.w, h: KEY.h };
}

/** What a click at (x, y) means while a close-up is open. */
export function closeupHit(state, x, y) {
  if (!inBox(PANEL, x, y) || inBox(CLOSE, x, y)) return { type: 'close' };
  if (state.closeup === 'dial' && !state.chestOpen) {
    if (inBox(DIAL_BUTTONS.left, x, y)) return { type: 'turn', dir: -1 };
    if (inBox(DIAL_BUTTONS.right, x, y)) return { type: 'turn', dir: 1 };
    if (inBox(DIAL_BUTTONS.set, x, y)) return { type: 'set' };
    if (Math.hypot(x - DIAL_BIG.cx, y - DIAL_BIG.cy) < DIAL_BIG.r * 1.15) return { type: 'dialDrag' };
  }
  if (state.closeup === 'keypad' && !state.doorOpen) {
    for (let i = 0; i < KEYS.length; i++) if (inBox(keyBox(i), x, y)) return { type: 'key', key: KEYS[i] };
  }
  if (state.closeup === 'chart' && !state.cardLaid && hasItem(state, 'card') && inBox(LAY_CARD, x, y)) return { type: 'layCard' };
  return { type: 'none' };
}

/** The key under the mouse in the keypad close-up, for its hover light. */
export function keyAt(x, y) {
  for (let i = 0; i < KEYS.length; i++) if (inBox(keyBox(i), x, y)) return KEYS[i];
  return null;
}

export function drawCloseup(ctx, state, art, t) {
  const which = state.closeup;
  const age = t - (state.closeupAt ?? t);
  const ease = Math.min(1, Math.max(0, age / 0.18));
  ctx.save();
  ctx.fillStyle = `rgba(2,5,7,${0.68 * ease})`;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.globalAlpha = ease;
  ctx.translate(640, 349);
  ctx.scale(0.96 + 0.04 * ease, 0.96 + 0.04 * ease);
  ctx.translate(-640, -349);
  drawPanelFrame(ctx, TITLES[which] ?? '');
  if (which === 'clock') drawClockView(ctx);
  else if (which === 'chart') drawChartView(ctx, state, t);
  else if (which === 'log') drawLogView(ctx);
  else if (which === 'dial') drawDialView(ctx, state, t);
  else if (which === 'keypad') drawKeypadView(ctx, state, t);
  else if (which === 'window') drawWindowView(ctx, art, t);
  ctx.restore();
}

function drawPanelFrame(ctx, title) {
  const { x, y, w, h } = PANEL;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#121a1c';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.restore();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#1b2629');
  g.addColorStop(1, '#0c1214');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,161,77,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 10, w - 20, h - 20, 9);
  ctx.stroke();
  ctx.fillStyle = '#d9c48e';
  ctx.font = `600 22px ${FONT.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 30, y + 32);
  // close button
  ctx.strokeStyle = '#d9c48e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(CLOSE.x + 10, CLOSE.y + 10);
  ctx.lineTo(CLOSE.x + CLOSE.w - 10, CLOSE.y + CLOSE.h - 10);
  ctx.moveTo(CLOSE.x + CLOSE.w - 10, CLOSE.y + 10);
  ctx.lineTo(CLOSE.x + 10, CLOSE.y + CLOSE.h - 10);
  ctx.stroke();
  ctx.font = `13px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(217,196,142,0.6)';
  ctx.textAlign = 'right';
  ctx.fillText('Esc', CLOSE.x - 8, CLOSE.y + 18);
}

function caption(ctx, text, y = PANEL.y + PANEL.h - 28) {
  ctx.fillStyle = 'rgba(230,214,170,0.88)';
  ctx.font = `italic 17px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, y);
}

function drawClockView(ctx) {
  woodPanel(ctx, PANEL.x + 14, PANEL.y + 60, PANEL.w - 28, PANEL.h - 116, '#26363a', 140, true);
  ctx.fillStyle = 'rgba(8,14,16,0.55)';
  ctx.fillRect(PANEL.x + 14, PANEL.y + 60, PANEL.w - 28, PANEL.h - 116);
  drawClock(ctx, 640, 330, 200, 2);
  glow(ctx, 760, 220, 300, '255,170,90', 0.08);
  caption(ctx, 'It stopped, and no one wound it again. Each hand rests on a number.');
}

function drawChartView(ctx, state, t) {
  const highlight = state.cardLaid ? Math.max(0, 1 - (t - (state.closeupAt ?? t)) / 2.5) : 0;
  drawChart(ctx, 262, 102, 756, 470, { cardLaid: state.cardLaid, fontSize: 17, highlight: 0.4 + 0.6 * highlight });
  if (state.cardLaid) {
    caption(ctx, 'Four soundings show through the card. Read them as a pilot does: I, II, III, IV.', PANEL.y + PANEL.h - 22);
  } else if (hasItem(state, 'card')) {
    ctx.fillStyle = brass(ctx, LAY_CARD.x, LAY_CARD.y, LAY_CARD.x + LAY_CARD.w, LAY_CARD.y + LAY_CARD.h);
    ctx.beginPath();
    ctx.roundRect(LAY_CARD.x, LAY_CARD.y, LAY_CARD.w, LAY_CARD.h, 8);
    ctx.fill();
    ctx.fillStyle = '#2a1a06';
    ctx.font = `600 17px ${FONT.serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Lay the pilot card on it', LAY_CARD.x + LAY_CARD.w / 2, LAY_CARD.y + LAY_CARD.h / 2 + 1);
  } else {
    caption(ctx, 'Dozens of depth soundings, in fathoms. Too many numbers to mean anything alone.', PANEL.y + PANEL.h - 22);
  }
}

function drawLogView(ctx) {
  ctx.save();
  ctx.translate(640, 352);
  ctx.rotate(-0.015);
  const w = 600;
  const h = 500;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, '#e6d9b8');
  g.addColorStop(1, '#bfa97c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2 + 6);
  // the torn edge
  for (let i = 0; i <= 24; i++) ctx.lineTo(w / 2 - (i % 2) * 9 - (i % 3) * 3, -h / 2 + 6 + (i * (h - 6)) / 24);
  ctx.lineTo(-w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(80,110,140,0.28)';
  ctx.lineWidth = 1;
  for (let ly = -h / 2 + 78; ly < h / 2 - 20; ly += 32) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 20, ly + 6);
    ctx.lineTo(w / 2 - 24, ly + 6);
    ctx.stroke();
  }
  grain(ctx, -w / 2, -h / 2, w, h, 66, 0.12, 2400);
  ctx.fillStyle = '#2a2218';
  ctx.font = `20px ${FONT.hand}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(LOG_PAGE.title, -w / 2 + 34, -h / 2 + 48);
  ctx.font = `17px ${FONT.hand}`;
  let ly = -h / 2 + 80;
  for (const line of LOG_PAGE.lines) {
    ctx.fillText(line, -w / 2 + 34, ly);
    ly += 32;
  }
  ctx.font = `18px ${FONT.hand}`;
  ctx.textAlign = 'right';
  ctx.fillText(LOG_PAGE.sign, w / 2 - 40, h / 2 - 22);
  ctx.restore();
}

function drawDialView(ctx, state, t) {
  woodPanel(ctx, PANEL.x + 14, PANEL.y + 60, PANEL.w - 28, PANEL.h - 74, '#4a2c17', 61, false);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(PANEL.x + 14, PANEL.y + 60, PANEL.w - 28, PANEL.h - 74);
  drawDialNotes(ctx, state);
  const d = state.dial;
  const flash = d.flash && t - d.flash.at < 0.9 ? d.flash.color : null;
  drawDialEntered(ctx, state, flash);
  drawDial(ctx, DIAL_BIG.cx, DIAL_BIG.cy, DIAL_BIG.r, d.shown, { notch: true });
  if (!state.chestOpen) {
    for (const [b, label] of [[DIAL_BUTTONS.left, '\u25C0'], [DIAL_BUTTONS.right, '\u25B6'], [DIAL_BUTTONS.set, 'SET']]) {
      ctx.fillStyle = brass(ctx, b.x, b.y, b.x + b.w, b.y + b.h, 0.75);
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.fillStyle = '#24160a';
      ctx.font = `700 ${label === 'SET' ? 20 : 26}px ${FONT.serif}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    }
  }
  caption(ctx, state.chestOpen ? 'The lock has dropped. The lid is free.' : '\u2190 \u2192, wheel or drag to turn \u00b7 Enter or SET to enter the number under the notch', PANEL.y + PANEL.h - 22);
}

/** Beside the dial: the log's line about the chest (once found) and the stopped clock it points to. */
function drawDialNotes(ctx, state) {
  const read = hasItem(state, 'log');
  const p = { x: 244, y: 114, w: 262, h: 188 };
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
  ctx.rotate(-0.025);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(-p.w / 2, -p.h / 2, p.w / 2, p.h / 2);
  g.addColorStop(0, '#e4d6b2');
  g.addColorStop(1, '#bba678');
  ctx.fillStyle = g;
  ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#2a2218';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `italic 13px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(60,45,30,0.75)';
  ctx.fillText(read ? 'from the keeper\u2019s log' : 'scratched inside the lid', -p.w / 2 + 16, -p.h / 2 + 24);
  ctx.fillStyle = '#2a2218';
  ctx.font = `18px ${FONT.hand}`;
  const lines = read ? LOG_DIAL_LINES : ['Twelve numbers,', 'like a clock face.'];
  lines.forEach((line, i) => ctx.fillText(line, -p.w / 2 + 16, -p.h / 2 + 58 + i * 32));
  ctx.restore();
  drawClock(ctx, 374, 420, 70, 1);
  ctx.fillStyle = 'rgba(230,214,170,0.85)';
  ctx.font = `italic 15px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('the wall clock, stopped', 374, 522);
}

/** Right of the dial: the numbers set so far, lit amber, then green when the lock drops or red when it jams. */
function drawDialEntered(ctx, state, flash) {
  const d = state.dial;
  ctx.fillStyle = 'rgba(230,214,170,0.85)';
  ctx.font = `600 13px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SET SO FAR', 984, 150);
  for (let i = 0; i < DIAL_CODE.length; i++) {
    const cy = 196 + i * 78;
    const value = state.chestOpen ? DIAL_CODE[i] : d.entered[i];
    const rgb = flash === 'bad' ? '240,70,50' : flash === 'good' || state.chestOpen ? '120,240,140' : '255,190,90';
    ctx.fillStyle = '#120b05';
    ctx.strokeStyle = value !== undefined || flash ? `rgba(${rgb},0.9)` : 'rgba(201,161,77,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(952, cy - 30, 64, 60, 8);
    ctx.fill();
    ctx.stroke();
    if (value !== undefined) {
      glow(ctx, 984, cy, 44, rgb, 0.3);
      ctx.fillStyle = `rgb(${rgb})`;
      ctx.font = `700 36px ${FONT.serif}`;
      ctx.fillText(String(value), 984, cy + 2);
    } else {
      ctx.fillStyle = 'rgba(201,161,77,0.4)';
      ctx.font = `700 30px ${FONT.serif}`;
      ctx.fillText('\u2013', 984, cy);
    }
  }
}

function drawKeypadView(ctx, state, t) {
  const plate = { x: 462, y: 96, w: 356, h: 500 };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = brass(ctx, plate.x, plate.y, plate.x + plate.w, plate.y + plate.h, 0.72);
  ctx.beginPath();
  ctx.roundRect(plate.x, plate.y, plate.w, plate.h, 16);
  ctx.fill();
  ctx.restore();
  grain(ctx, plate.x, plate.y, plate.w, plate.h, 8, 0.1);
  const pad = state.keypad;
  const flash = pad.flash && t - pad.flash.at < 0.9 ? pad.flash.color : null;
  // four number drums
  for (let i = 0; i < 4; i++) {
    const dx = 520 + i * 64;
    ctx.fillStyle = '#0e0b07';
    ctx.fillRect(dx - 4, 128, 56, 80);
    const dg = ctx.createLinearGradient(0, 132, 0, 204);
    dg.addColorStop(0, '#5a5040');
    dg.addColorStop(0.5, '#efe4c6');
    dg.addColorStop(1, '#5a5040');
    ctx.fillStyle = dg;
    ctx.fillRect(dx, 132, 48, 72);
    ctx.fillStyle = flash === 'bad' ? '#a5221a' : flash === 'good' || state.doorOpen ? '#1d6a2a' : '#1d140a';
    ctx.font = `700 46px ${FONT.serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ch = state.doorOpen ? '4179'[i] : pad.entry[i] ?? '\u2013';
    ctx.fillText(ch, dx + 24, 170);
  }
  const hoverKey = keyAt(state.mouse.x, state.mouse.y);
  for (let i = 0; i < KEYS.length; i++) {
    const b = keyBox(i);
    const k = KEYS[i];
    const pressed = state.mouse.down && hoverKey === k;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = pressed ? 2 : 8;
    ctx.shadowOffsetY = pressed ? 1 : 5;
    ctx.fillStyle = hoverKey === k ? '#3a2e1c' : '#2a2014';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y + (pressed ? 3 : 0), b.w, b.h, 10);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,230,170,0.12)';
    ctx.fillRect(b.x + 6, b.y + (pressed ? 6 : 3), b.w - 12, 4);
    ctx.fillStyle = k === 'E' ? '#9fe0a0' : k === 'C' ? '#f0a080' : '#ecd9a6';
    ctx.font = `700 ${k === 'C' || k === 'E' ? 20 : 30}px ${FONT.serif}`;
    ctx.fillText(k === 'C' ? 'CLR' : k === 'E' ? 'TRY' : k, b.x + b.w / 2, b.y + b.h / 2 + (pressed ? 4 : 1));
  }
  const lampRgb = state.doorOpen || flash === 'good' ? '120,240,140' : flash === 'bad' ? '255,60,40' : '200,60,40';
  ctx.fillStyle = `rgb(${lampRgb})`;
  ctx.beginPath();
  ctx.arc(640, 224, 6, 0, TAU);
  ctx.fill();
  glow(ctx, 640, 224, 34, lampRgb, flash || state.doorOpen ? 0.7 : 0.25);
  caption(ctx, state.doorOpen ? 'The bolt is drawn.' : 'Type digits on your keyboard or click \u00b7 Enter to try \u00b7 Backspace to clear', PANEL.y + PANEL.h - 22);
}

function drawWindowView(ctx, art, t) {
  const win = { cx: 640, cy: 336, r: 236 };
  const s = BACKDROP.scale;
  const sw = SPOTS.window;
  ctx.save();
  ctx.beginPath();
  ctx.arc(win.cx, win.cy, win.r, 0, TAU);
  ctx.clip();
  if (art.backdrop) {
    const scx = sw.cx / s;
    const scy = (sw.cy - BACKDROP.offsetY) / s;
    const sr = sw.r / s;
    ctx.drawImage(art.backdrop, scx - sr, scy - sr, sr * 2, sr * 2, win.cx - win.r, win.cy - win.r, win.r * 2, win.r * 2);
  } else {
    ctx.fillStyle = '#132229';
    ctx.fillRect(win.cx - win.r, win.cy - win.r, win.r * 2, win.r * 2);
  }
  // the wreck's masts on the rocks below
  ctx.strokeStyle = 'rgba(8,12,14,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(560, 470);
  ctx.lineTo(548, 382);
  ctx.moveTo(600, 474);
  ctx.lineTo(612, 400);
  ctx.moveTo(530, 410);
  ctx.lineTo(566, 404);
  ctx.stroke();
  ctx.fillStyle = 'rgba(8,12,14,0.85)';
  ctx.beginPath();
  ctx.moveTo(520, 480);
  ctx.quadraticCurveTo(580, 455, 640, 478);
  ctx.lineTo(640, 492);
  ctx.lineTo(520, 492);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawPortholeWeather(ctx, t, win, win.r / sw.r);
  ctx.strokeStyle = brass(ctx, win.cx - win.r, win.cy - win.r, win.cx + win.r, win.cy + win.r, 0.55);
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(win.cx, win.cy, win.r + 12, 0, TAU);
  ctx.stroke();
  caption(ctx, 'Across the sound the Skerry light still turns. On the rocks below, the masts of the Merrow.', PANEL.y + PANEL.h - 22);
}
