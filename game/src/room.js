// room.js: paints the watch room itself: the painted backdrop, the fog and rain in the porthole,
// every object in its current state, the lamp light and the hover outline.

import { BACKDROP, FAR_LIGHT, ROOM, SPOTS, VIEW } from './layout.js';
import { drawChart, drawChest, drawClock, drawCoat, drawDial, drawDrawer, drawKeypadBox, drawLamp, drawOpenDoor } from './props.js';
import { glow, seeded } from './paint.js';
import { flashLevel } from './night.js';
import { hasItem } from './state.js';

const TAU = Math.PI * 2;

/** The door's leaf as a region of the backdrop image, for drawing it swung open. */
export function doorSource() {
  const d = SPOTS.door;
  return { x: d.x / BACKDROP.scale, y: (d.y - BACKDROP.offsetY) / BACKDROP.scale, w: d.w / BACKDROP.scale, h: d.h / BACKDROP.scale };
}

export function drawRoom(ctx, state, art, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.w, ROOM.bottom);
  ctx.clip();
  drawBackdrop(ctx, art);
  drawPortholeWeather(ctx, t, SPOTS.window, 1, state.night.windowCount);
  if (state.anim.door > 0) drawOpenDoor(ctx, art.backdrop, doorSource(), SPOTS.door, state.anim.door, t);
  drawKeypadBox(ctx, SPOTS.keypad, state.keypad.entry, state.doorOpen, t);
  drawCoat(ctx, SPOTS.coat, state.coatSearched);
  drawClock(ctx, SPOTS.clock.cx, SPOTS.clock.cy, SPOTS.clock.r, 1, state.night.clock);
  drawChart(ctx, SPOTS.chart.x, SPOTS.chart.y, SPOTS.chart.w, SPOTS.chart.h, { night: state.night, cardAt: state.cardAt, title: false });
  drawDrawer(ctx, SPOTS.drawer, state.anim.drawer, state.night.emblem);
  drawLamp(ctx, SPOTS.lamp, t);
  drawChest(ctx, SPOTS.chest, state.anim.chest, state.chestOpen && !hasItem(state, 'card') && state.cardAt === null && !state.used.includes('card'));
  drawDial(ctx, SPOTS.dial.cx, SPOTS.dial.cy, SPOTS.dial.r, state.dial.shown, { notch: true });
  drawLight(ctx, state, t);
  drawDust(ctx, t);
  if (state.hover && !state.closeup && state.phase === 'play') drawHoverOutline(ctx, state.hover, t);
  ctx.restore();
}

function drawBackdrop(ctx, art) {
  if (art.backdrop) {
    const s = BACKDROP.scale;
    ctx.drawImage(art.backdrop, 0, BACKDROP.offsetY, art.backdrop.width * s, art.backdrop.height * s);
    return;
  }
  // without the painting: plain plaster, floor and a porthole, so the room still plays
  const wall = ctx.createLinearGradient(0, 0, 0, ROOM.floorY);
  wall.addColorStop(0, '#1d2b2c');
  wall.addColorStop(1, '#3b4a46');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.w, ROOM.floorY);
  ctx.fillStyle = '#2a1d14';
  ctx.fillRect(0, ROOM.floorY, VIEW.w, ROOM.bottom - ROOM.floorY);
  ctx.fillStyle = '#2b1b10';
  const d = SPOTS.door;
  ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = '#3e2a17';
  const k = SPOTS.desk;
  ctx.fillRect(k.x, k.y, k.w, 34);
  ctx.fillRect(k.x + 60, k.y + 34, k.w - 100, 84);
  const w = SPOTS.window;
  ctx.fillStyle = '#3a3226';
  ctx.beginPath();
  ctx.arc(w.cx, w.cy, w.r + 34, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#122229';
  ctx.beginPath();
  ctx.arc(w.cx, w.cy, w.r, 0, TAU);
  ctx.fill();
}

/** Fog drifting past the porthole glass, rain running down it, and the far light flashing its groups. */
export function drawPortholeWeather(ctx, t, win, scale = 1, flashes = 3) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(win.cx, win.cy, win.r, 0, TAU);
  ctx.clip();
  const rand = seeded(3);
  for (let i = 0; i < 7; i++) {
    const speed = 6 + rand() * 10;
    const span = win.r * 2 + 240 * scale;
    const fx = win.cx - win.r - 120 * scale + ((rand() * span + t * speed * scale) % span);
    const fy = win.cy - win.r * 0.6 + rand() * win.r * 1.2;
    const fr = (70 + rand() * 90) * scale;
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
    const a = 0.06 + rand() * 0.08;
    g.addColorStop(0, `rgba(170,195,200,${a})`);
    g.addColorStop(1, 'rgba(170,195,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
  }
  // the far light: `flashes` quick flashes, then a dark rest, round and round
  const lx = win.cx + (FAR_LIGHT.x - SPOTS.window.cx) * scale;
  const ly = win.cy + (FAR_LIGHT.y - SPOTS.window.cy) * scale;
  const flash = flashLevel(flashes, t);
  glow(ctx, lx, ly, 16 * scale, '255,236,190', 0.22);
  if (flash > 0) {
    glow(ctx, lx, ly, (30 + 70 * flash) * scale, '255,240,200', 0.85 * flash);
    ctx.fillStyle = `rgba(255,250,230,${0.9 * flash})`;
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2 * scale, 0, TAU);
    ctx.fill();
  }
  // rain on the glass
  ctx.strokeStyle = 'rgba(200,220,230,0.16)';
  ctx.lineWidth = 1 * scale;
  for (let i = 0; i < 40; i++) {
    const rx = win.cx - win.r + rand() * win.r * 2;
    const len = (8 + rand() * 18) * scale;
    const ry = win.cy - win.r + ((rand() * win.r * 2 + t * (60 + rand() * 80) * scale) % (win.r * 2 + len)) - len;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 2 * scale, ry + len);
    ctx.stroke();
  }
  ctx.restore();
}

/** Warm lamp light breathing over the right of the room, cold light from the porthole, dark corners. */
function drawLight(ctx, state, t) {
  const flick = 0.92 + Math.sin(t * 11) * 0.04 + Math.sin(t * 4.7) * 0.04;
  glow(ctx, 1192, 330, 330 * flick, '255,160,80', 0.16);
  glow(ctx, 640, 300, 260, '120,160,175', 0.05);
  if (state.anim.door > 0) glow(ctx, 160, 420, 420, '170,205,210', 0.18 * state.anim.door);
  const v = ctx.createRadialGradient(660, 330, 260, 660, 330, 860);
  v.addColorStop(0, 'rgba(2,6,8,0)');
  v.addColorStop(1, 'rgba(2,6,8,0.62)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.w, ROOM.bottom);
}

/** Specks of dust drifting through the lamp light. */
function drawDust(ctx, t) {
  const rand = seeded(21);
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const bx = 760 + rand() * 520;
    const by = rand() * 600;
    const x = bx + Math.sin(t * 0.3 + i) * 18;
    const y = (by + t * (4 + rand() * 6)) % 640;
    ctx.fillStyle = `rgba(255,220,170,${0.08 + rand() * 0.18})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();
}

function drawHoverOutline(ctx, id, t) {
  const s = SPOTS[id === 'dial' ? 'chest' : id];
  ctx.save();
  ctx.strokeStyle = `rgba(255,222,150,${0.32 + 0.14 * Math.sin(t * 4)})`;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = 'rgba(255,200,110,0.8)';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  if ('r' in s) ctx.arc(s.cx, s.cy, s.r + 8, 0, TAU);
  else ctx.roundRect(s.x - 5, s.y - 5, s.w + 10, s.h + 10, 8);
  ctx.stroke();
  ctx.restore();
}
