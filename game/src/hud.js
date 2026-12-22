// hud.js: everything drawn over the room that is not the room: the title plate, the three lock
// badges, the timer and hint lantern, the caption strip, the inventory tray, the cursor and the
// title and escape screens.

import { ITEMS } from './puzzles.js';
import { TRAY, VIEW } from './layout.js';
import { FONT, brass, glow, grain, woodPanel } from './paint.js';
import { elapsed, formatTime, locks } from './state.js';
import { hintCharge, hintReady } from './hints.js';
import { spotLabel } from './hotspots.js';

const TAU = Math.PI * 2;
export const LANTERN = { cx: 1236, cy: 38, r: 22 };
export const MUTE = { x: 1150, y: 744, w: 116, h: 30 };

export function traySlotAt(x, y) {
  for (let i = 0; i < TRAY.slots; i++) {
    const sx = TRAY.slotX + i * (TRAY.slot + TRAY.gap);
    if (x >= sx && x <= sx + TRAY.slot && y >= TRAY.slotY && y <= TRAY.slotY + TRAY.slot) return i;
  }
  return -1;
}

export function lanternHit(x, y) {
  return Math.hypot(x - LANTERN.cx, y - LANTERN.cy) <= LANTERN.r + 6;
}

export function muteHit(x, y) {
  return x >= MUTE.x && x <= MUTE.x + MUTE.w && y >= MUTE.y && y <= MUTE.y + MUTE.h;
}

export function drawHud(ctx, state, t) {
  drawTitlePlate(ctx);
  drawLockBadges(ctx, state, t);
  drawCaption(ctx, state, t);
  drawTray(ctx, state);
  if (state.hover && !state.closeup && state.phase === 'play') drawHoverLabel(ctx, state);
}

function plate(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,11,13,0.72)';
  ctx.strokeStyle = 'rgba(201,161,77,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTitlePlate(ctx) {
  plate(ctx, 14, 12, 262, 52);
  ctx.fillStyle = '#e4cf96';
  ctx.font = `600 22px ${FONT.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE STILL HOUR', 28, 37);
  ctx.fillStyle = 'rgba(200,215,210,0.7)';
  ctx.font = `italic 13px ${FONT.serif}`;
  ctx.fillText('Gull Rock Light \u00b7 the watch room', 28, 55);
}

function drawLockBadges(ctx, state, t) {
  plate(ctx, 868, 12, 398, 52);
  const ls = locks(state);
  const openCount = ls.filter((l) => l.open).length;
  ctx.fillStyle = 'rgba(220,205,160,0.85)';
  ctx.font = `600 12px ${FONT.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LOCKS', 882, 29);
  ctx.fillStyle = '#efe0b0';
  ctx.font = `700 17px ${FONT.serif}`;
  ctx.fillText(`${openCount} / 3`, 882, 48);
  ls.forEach((l, i) => {
    const bx = 944 + i * 46;
    const by = 20;
    ctx.fillStyle = l.open ? brass(ctx, bx, by, bx + 36, by + 36) : '#1a1512';
    ctx.strokeStyle = l.open ? 'rgba(255,230,160,0.9)' : 'rgba(190,70,50,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 36, 36, 7);
    ctx.fill();
    ctx.stroke();
    drawLockIcon(ctx, l.kind, bx + 18, by + 18, l.open ? '#2a1a06' : '#c9b48a');
  });
  // timer
  ctx.fillStyle = '#efe0b0';
  ctx.font = `600 20px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText(formatTime(elapsed(state)), 1146, 31);
  ctx.fillStyle = 'rgba(200,215,210,0.6)';
  ctx.font = `11px ${FONT.serif}`;
  ctx.fillText(`hints ${state.hints.used} \u00b7 wrong ${state.wrongTries}`, 1146, 51);
  drawLantern(ctx, state, t);
}

function drawLockIcon(ctx, kind, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  if (kind === 'key') {
    ctx.beginPath();
    ctx.arc(cx - 6, cy, 5, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 1, cy);
    ctx.lineTo(cx + 10, cy);
    ctx.moveTo(cx + 6, cy);
    ctx.lineTo(cx + 6, cy + 5);
    ctx.moveTo(cx + 10, cy);
    ctx.lineTo(cx + 10, cy + 4);
    ctx.stroke();
  } else if (kind === 'dial') {
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.fillRect(cx + Math.sin(a) * 7 - 0.8, cy - Math.cos(a) * 7 - 0.8, 1.6, 1.6);
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15);
    ctx.lineTo(cx - 3, cy - 11);
    ctx.lineTo(cx + 3, cy - 11);
    ctx.fill();
  } else {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ctx.fillRect(cx - 9 + c * 7, cy - 11 + r * 6, 4.5, 4);
  }
  ctx.restore();
}

function drawLantern(ctx, state, t) {
  const { cx, cy, r } = LANTERN;
  const charge = hintCharge(state);
  const ready = hintReady(state);
  ctx.strokeStyle = 'rgba(80,70,50,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = ready ? '#ffd27a' : 'rgba(255,200,120,0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + charge * TAU);
  ctx.stroke();
  // the lantern body
  ctx.fillStyle = ready ? '#ffcf70' : '#4a3f2c';
  ctx.beginPath();
  ctx.roundRect(cx - 7, cy - 9, 14, 18, 3);
  ctx.fill();
  ctx.strokeStyle = '#1a140c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - 11, 4, Math.PI, 0);
  ctx.stroke();
  if (ready) glow(ctx, cx, cy, 40, '255,200,110', 0.35 + 0.2 * Math.sin(t * 5));
  ctx.fillStyle = 'rgba(220,205,160,0.75)';
  ctx.font = `10px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.fillText('H', cx + r - 2, cy + r - 2);
}

function drawCaption(ctx, state, t) {
  const msg = state.message;
  if (!msg.text || state.phase !== 'play') return;
  const age = t - msg.at;
  const alpha = age < 9 ? 1 : Math.max(0, 1 - (age - 9) / 1.5);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `italic 18px ${FONT.serif}`;
  const w = Math.min(1100, ctx.measureText(msg.text).width + 48);
  plate(ctx, 640 - w / 2, 645, w, 38);
  ctx.fillStyle = msg.text.startsWith('Lantern:') ? '#ffd88a' : '#eadcb6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(msg.text, 640, 665);
  ctx.restore();
}

function drawTray(ctx, state) {
  woodPanel(ctx, 0, TRAY.y, VIEW.w, VIEW.h - TRAY.y, '#24170e', 7, false);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, TRAY.y, VIEW.w, VIEW.h - TRAY.y);
  ctx.fillStyle = brass(ctx, 0, TRAY.y, 0, TRAY.y + 4, 0.6);
  ctx.fillRect(0, TRAY.y, VIEW.w, 4);
  ctx.fillStyle = '#e4cf96';
  ctx.font = `600 17px ${FONT.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('INVENTORY', 26, 730);
  ctx.fillStyle = 'rgba(210,200,170,0.7)';
  ctx.font = `italic 13px ${FONT.serif}`;
  const n = state.inventory.length + state.used.length;
  ctx.fillText(n === 0 ? 'nothing found yet' : `${n} thing${n === 1 ? '' : 's'} found`, 26, 750);
  ctx.fillText('keys 1\u20135 to pick', 26, 768);
  for (let i = 0; i < TRAY.slots; i++) {
    const sx = TRAY.slotX + i * (TRAY.slot + TRAY.gap);
    const usedIndex = i - state.inventory.length;
    const spent = usedIndex >= 0 ? state.used[usedIndex] : null;
    const item = state.inventory[i] ?? spent;
    const sel = item && !spent && state.selected === item;
    ctx.fillStyle = 'rgba(8,6,4,0.7)';
    ctx.strokeStyle = sel ? '#ffd27a' : 'rgba(201,161,77,0.4)';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(sx, TRAY.slotY, TRAY.slot, TRAY.slot, 9);
    ctx.fill();
    ctx.stroke();
    if (sel) glow(ctx, sx + TRAY.slot / 2, TRAY.slotY + TRAY.slot / 2, 60, '255,200,110', 0.18);
    ctx.fillStyle = 'rgba(220,205,160,0.5)';
    ctx.font = `11px ${FONT.serif}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), sx + 6, TRAY.slotY + 14);
    if (item) {
      ctx.save();
      if (spent) ctx.globalAlpha = 0.38;
      drawItemIcon(ctx, item, sx + TRAY.slot / 2, TRAY.slotY + 34, 46);
      ctx.restore();
      if (spent) {
        ctx.fillStyle = 'rgba(140,200,140,0.85)';
        ctx.font = `600 10px ${FONT.serif}`;
        ctx.textAlign = 'right';
        ctx.fillText('USED', sx + TRAY.slot - 6, TRAY.slotY + 14);
      }
      ctx.fillStyle = spent ? 'rgba(232,217,176,0.5)' : '#e8d9b0';
      ctx.font = `12px ${FONT.serif}`;
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[item].name, sx + TRAY.slot / 2, TRAY.slotY + TRAY.slot - 8);
    }
  }
  // right side: what the held item is, or how to play
  ctx.textAlign = 'left';
  const held = state.selected;
  if (held) {
    ctx.fillStyle = '#ffd88a';
    ctx.font = `600 16px ${FONT.serif}`;
    ctx.fillText(`Holding: ${ITEMS[held].name}`, 712, 728);
    ctx.fillStyle = 'rgba(225,212,180,0.85)';
    ctx.font = `italic 14px ${FONT.serif}`;
    ctx.fillText('Click where to use it \u00b7 right-click to put it away', 712, 750);
  } else {
    ctx.fillStyle = 'rgba(225,212,180,0.85)';
    ctx.font = `14px ${FONT.serif}`;
    ctx.fillText('Click anything to look at it.', 712, 726);
    ctx.fillText('Pick an item, then click where to use it.', 712, 746);
    ctx.fillStyle = 'rgba(200,190,160,0.6)';
    ctx.font = `italic 13px ${FONT.serif}`;
    ctx.fillText('Esc closes \u00b7 H lantern hint \u00b7 R restart', 712, 766);
  }
  ctx.fillStyle = 'rgba(8,6,4,0.6)';
  ctx.beginPath();
  ctx.roundRect(MUTE.x, MUTE.y, MUTE.w, MUTE.h, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(225,212,180,0.8)';
  ctx.font = `13px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? 'M \u00b7 sound off' : 'M \u00b7 sound on', MUTE.x + MUTE.w / 2, MUTE.y + 20);
  grain(ctx, 0, TRAY.y, VIEW.w, VIEW.h - TRAY.y, 3, 0.05, 900);
}

/** Item pictures, for the tray and the cursor. */
export function drawItemIcon(ctx, id, cx, cy, size) {
  const s = size / 46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  if (id === 'key') {
    ctx.rotate(-0.5);
    ctx.fillStyle = brass(ctx, -20, -8, 20, 8);
    ctx.beginPath();
    ctx.arc(-12, 0, 9, 0, TAU);
    ctx.arc(-12, 0, 4.5, 0, TAU, true);
    ctx.fill('evenodd');
    ctx.fillRect(-4, -2.5, 26, 5);
    ctx.fillRect(14, 2, 4, 7);
    ctx.fillRect(19, 2, 3, 5);
  } else if (id === 'log') {
    ctx.rotate(-0.12);
    ctx.fillStyle = '#e2d3ad';
    ctx.beginPath();
    ctx.moveTo(-15, -20);
    ctx.lineTo(15, -19);
    for (let i = 0; i <= 8; i++) ctx.lineTo(15 - (i % 2) * 3, -19 + i * 5);
    ctx.lineTo(-15, 20);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(40,30,20,0.7)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-11, -12 + i * 6);
      ctx.lineTo(8 - (i % 3) * 3, -12 + i * 6);
      ctx.stroke();
    }
  } else if (id === 'card') {
    ctx.rotate(0.1);
    ctx.beginPath();
    ctx.rect(-20, -15, 40, 30);
    for (const [hx, hy] of [[8, 4], [-6, -6], [2, -9], [-3, 8]]) {
      ctx.moveTo(hx + 3.5, hy);
      ctx.arc(hx, hy, 3.5, 0, TAU);
    }
    ctx.fillStyle = brass(ctx, -20, -15, 20, 15);
    ctx.fill('evenodd');
  }
  ctx.restore();
}

function drawHoverLabel(ctx, state) {
  const text = spotLabel(state, state.hover);
  if (!text) return;
  ctx.font = `600 15px ${FONT.serif}`;
  const w = ctx.measureText(text).width + 22;
  let x = state.mouse.x + 18;
  let y = state.mouse.y + 14;
  if (x + w > VIEW.w - 8) x = state.mouse.x - w - 12;
  if (y + 30 > TRAY.y - 4) y = state.mouse.y - 40;
  plate(ctx, x, y, w, 28);
  ctx.fillStyle = '#f0dfae';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 11, y + 14.5);
}

/** The held item, following the mouse. */
export function drawCursorItem(ctx, state) {
  if (!state.selected || state.closeup || state.phase !== 'play') return;
  drawItemIcon(ctx, state.selected, state.mouse.x + 16, state.mouse.y + 18, 40);
}

export function drawTitleScreen(ctx, t) {
  ctx.fillStyle = 'rgba(2,6,8,0.62)';
  ctx.fillRect(0, 0, VIEW.w, TRAY.y);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  glow(ctx, 640, 250, 420, '255,170,90', 0.08);
  ctx.fillStyle = '#ecd8a0';
  ctx.font = `600 78px ${FONT.serif}`;
  ctx.fillText('THE STILL HOUR', 640, 236);
  ctx.fillStyle = 'rgba(205,220,215,0.85)';
  ctx.font = `italic 22px ${FONT.serif}`;
  ctx.fillText('an escape room at Gull Rock Light', 640, 290);
  ctx.fillStyle = 'rgba(235,225,200,0.9)';
  ctx.font = `19px ${FONT.serif}`;
  ctx.fillText('The lamp went dark on the night of the wreck. The keeper is gone.', 640, 372);
  ctx.fillText('You are locked in his watch room. Everything you need is in plain sight.', 640, 402);
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.fillStyle = `rgba(255,214,140,${pulse})`;
  ctx.font = `600 24px ${FONT.serif}`;
  ctx.fillText('Click or press Enter to begin', 640, 480);
  ctx.fillStyle = 'rgba(200,190,160,0.7)';
  ctx.font = `14px ${FONT.serif}`;
  ctx.fillText('mouse to look and use \u00b7 keys 1\u20135 pick items \u00b7 Esc closes \u00b7 H hint \u00b7 M sound', 640, 530);
}

export function drawEscapeScreen(ctx, state, t) {
  const age = t - state.endedAt;
  const a = Math.min(1, Math.max(0, (age - 1.2) / 1.2));
  if (a <= 0) return;
  // a light veil, so the open door and the green keypad still show
  ctx.fillStyle = `rgba(4,10,12,${0.3 * a})`;
  ctx.fillRect(0, 0, VIEW.w, TRAY.y);
  ctx.save();
  ctx.globalAlpha = a;
  const p = { x: 420, y: 150, w: 720, h: 330 };
  ctx.fillStyle = 'rgba(5,11,13,0.78)';
  ctx.strokeStyle = 'rgba(201,161,77,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, p.h, 16);
  ctx.fill();
  ctx.stroke();
  const cx = p.x + p.w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  glow(ctx, cx, p.y + 80, 300, '180,215,220', 0.1);
  ctx.fillStyle = '#eef0e0';
  ctx.font = `600 58px ${FONT.serif}`;
  ctx.fillText('YOU ESCAPED', cx, p.y + 72);
  ctx.fillStyle = 'rgba(215,228,222,0.9)';
  ctx.font = `italic 20px ${FONT.serif}`;
  ctx.fillText('Down the stairs, out into the fog, toward the Skerry light.', cx, p.y + 124);
  // the three locks, in the order they fell
  const steps = ['coat \u2192 key \u2192 drawer', 'clock \u2192 dial 7\u00b72\u00b79', 'card \u2192 chart \u2192 keypad 4179'];
  ctx.font = `15px ${FONT.serif}`;
  steps.forEach((s, i) => {
    const sx = p.x + 120 + i * 215;
    ctx.fillStyle = 'rgba(120,240,140,0.9)';
    ctx.beginPath();
    ctx.arc(sx - 78, p.y + 176, 5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(225,215,190,0.9)';
    ctx.textAlign = 'left';
    ctx.fillText(s, sx - 66, p.y + 177);
  });
  ctx.textAlign = 'center';
  ctx.font = `600 22px ${FONT.mono}`;
  ctx.fillStyle = '#ffd88a';
  ctx.fillText(`time ${formatTime(elapsed(state))}   \u00b7   hints ${state.hints.used}   \u00b7   wrong tries ${state.wrongTries}`, cx, p.y + 226);
  ctx.font = `18px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(225,215,190,0.85)';
  const rank = state.hints.used === 0 && state.wrongTries === 0 ? 'Keeper\u2019s eye: not one wrong turn.' : state.hints.used === 0 ? 'No lantern needed.' : 'The lantern helped you home.';
  ctx.fillText(rank, cx, p.y + 262);
  ctx.fillStyle = `rgba(255,214,140,${0.6 + 0.4 * Math.sin(t * 3)})`;
  ctx.font = `600 19px ${FONT.serif}`;
  ctx.fillText('Click or press R to play again', cx, p.y + 302);
  ctx.restore();
}
