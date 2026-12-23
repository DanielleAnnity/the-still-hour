// props.js: the room's objects, each a function that paints it at a given place and size, so the
// same clock, chart, dial and keypad are drawn small in the room and large in their close-ups.

import { CARD, COMPASS, LIGHTS, coastX, handTurns, holePoints } from './night.js';
import { FONT, brass, contactShadow, glow, grain, seeded, shade, woodPanel } from './paint.js';

const TAU = Math.PI * 2;

/** The stopped wall clock: Arabic numerals 1 to 12, short and long hands, a red second hand, set to `time`. */
export function drawClock(ctx, cx, cy, r, detail = 1, time = { h: 12, m: 0, s: 0 }) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 14 * detail;
  ctx.shadowOffsetX = -6 * detail;
  ctx.shadowOffsetY = 6 * detail;
  const caseG = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r * 1.22);
  caseG.addColorStop(0, '#5b3a22');
  caseG.addColorStop(1, '#22130a');
  ctx.fillStyle = caseG;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.2, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = brass(ctx, cx - r, cy - r, cx + r, cy + r, 0.9);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.06, 0, TAU);
  ctx.fill();

  const face = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.25, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#efe3c4');
  face.addColorStop(0.75, '#cdb98c');
  face.addColorStop(1, '#8f7b52');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  // damp foxing on the face
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  const rand = seeded(77);
  for (let i = 0; i < 7; i++) {
    const sx = cx + (rand() - 0.5) * r * 1.6;
    const sy = cy + (rand() - 0.5) * r * 1.6;
    const sr = r * (0.08 + rand() * 0.22);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    g.addColorStop(0, 'rgba(110,80,30,0.22)');
    g.addColorStop(1, 'rgba(110,80,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  ctx.restore();

  // minute ticks
  ctx.strokeStyle = '#2a1d10';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const long = i % 5 === 0;
    ctx.lineWidth = long ? Math.max(1.2, r * 0.03) : Math.max(0.6, r * 0.012);
    const r0 = r * (long ? 0.86 : 0.9);
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0);
    ctx.lineTo(cx + Math.sin(a) * r * 0.96, cy - Math.cos(a) * r * 0.96);
    ctx.stroke();
  }
  ctx.fillStyle = '#20150a';
  ctx.font = `600 ${Math.round(r * 0.2)}px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * TAU;
    ctx.fillText(String(n), cx + Math.sin(a) * r * 0.7, cy - Math.cos(a) * r * 0.7 + r * 0.01);
  }
  if (detail > 1.5) {
    ctx.font = `italic ${Math.round(r * 0.075)}px ${FONT.serif}`;
    ctx.fillStyle = 'rgba(40,25,10,0.8)';
    ctx.fillText('VARROW \u00b7 GULL ROCK', cx, cy + r * 0.36);
  }

  const [hourTurn, minuteTurn, secondTurn] = handTurns(time);
  hand(ctx, cx, cy, hourTurn, r * 0.48, r * 0.075, '#1b120a', r * 0.1);
  hand(ctx, cx, cy, minuteTurn, r * 0.8, r * 0.05, '#1b120a', r * 0.12);
  hand(ctx, cx, cy, secondTurn, r * 0.88, r * 0.018, '#a5221a', r * 0.22);
  ctx.fillStyle = brass(ctx, cx - r * 0.08, cy - r * 0.08, cx + r * 0.08, cy + r * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.07, 0, TAU);
  ctx.fill();

  // glass
  const sheen = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.3, cy + r * 0.3);
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
}

function hand(ctx, cx, cy, turn, len, width, color, tail) {
  const a = turn * TAU;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(a);
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = width * 1.5;
  ctx.shadowOffsetX = width * 0.6;
  ctx.shadowOffsetY = width * 0.6;
  ctx.beginPath();
  ctx.moveTo(-width / 2, tail);
  ctx.lineTo(-width / 2, -len * 0.82);
  ctx.lineTo(0, -len);
  ctx.lineTo(width / 2, -len * 0.82);
  ctx.lineTo(width / 2, tail);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Where the chart's paper sits inside its frame, and how chart units map to canvas pixels. */
export function chartGeom(x, y, w, h, fontSize) {
  const frame = Math.max(6, w * 0.035);
  const ix = x + frame;
  const iy = y + frame;
  const iw = w - frame * 2;
  const ih = h - frame * 2;
  return { frame, ix, iy, iw, ih, fs: fontSize ?? Math.max(7, h * 0.05), X: (u) => ix + u * iw, Y: (v) => iy + v * ih };
}

/** A light on the chart: a star with a magenta flare. */
function lightMark(ctx, lx, ly, fs, color = '#9b2a6a') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.quadraticCurveTo(lx + fs * 1.5, ly - fs * 0.9, lx + fs * 2.1, ly - fs * 0.1);
  ctx.quadraticCurveTo(lx + fs * 1.3, ly + fs * 0.4, lx, ly);
  ctx.fill();
  ctx.fillStyle = '#2a1a0c';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const rr = i % 2 === 0 ? fs * 0.42 : fs * 0.17;
    ctx.lineTo(lx + Math.cos(a) * rr, ly + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * The framed sea chart of the night: its coast, the three lights across the sound with their
 * flashes, every depth sounding, and the pilot card on top when its notch sits on a light.
 */
export function drawChart(ctx, x, y, w, h, opts = {}) {
  const night = opts.night;
  const g = chartGeom(x, y, w, h, opts.fontSize);
  const { ix, iy, iw, ih, fs, X, Y } = g;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = -6;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#2b1a0e';
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  woodPanel(ctx, x, y, w, h, '#3a2414', 31, false);
  const paper = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  paper.addColorStop(0, '#ddcda2');
  paper.addColorStop(1, '#b49c6c');
  ctx.fillStyle = paper;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();

  // depth contour, then land
  ctx.strokeStyle = 'rgba(60,90,110,0.45)';
  ctx.setLineDash([fs * 0.4, fs * 0.3]);
  ctx.lineWidth = Math.max(0.7, fs * 0.08);
  ctx.beginPath();
  for (let v = 0; v <= 1.001; v += 0.02) ctx.lineTo(X(coastX(v) + 0.06), Y(v));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(X(0), Y(0));
  for (let v = 0; v <= 1.001; v += 0.01) ctx.lineTo(X(coastX(v)), Y(v));
  ctx.lineTo(X(0), Y(1));
  ctx.closePath();
  ctx.fillStyle = '#c3a66a';
  ctx.fill();
  ctx.strokeStyle = '#4a321a';
  ctx.lineWidth = Math.max(1, fs * 0.14);
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(80,55,25,0.35)';
  ctx.lineWidth = Math.max(0.5, fs * 0.06);
  for (let k = -ih; k < iw; k += fs * 0.6) {
    ctx.beginPath();
    ctx.moveTo(ix + k, iy);
    ctx.lineTo(ix + k + ih, iy + ih);
    ctx.stroke();
  }
  ctx.restore();

  // our own light on the headland, dark tonight, and the wreck below it
  const gx = X(coastX(0.52) - 0.015);
  const gy = Y(0.52);
  lightMark(ctx, gx, gy, fs, 'rgba(90,60,50,0.55)');
  ctx.fillStyle = '#2a1a0c';
  ctx.font = `italic ${fs * 0.72}px ${FONT.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Gull Rock Lt.', X(0.015), Y(0.6));
  ctx.fillText('(dark)', X(0.015), Y(0.6) + fs * 0.8);
  const wx = X(coastX(0.58) + 0.03);
  const wy = Y(0.585);
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = Math.max(0.8, fs * 0.1);
  ctx.beginPath();
  ctx.moveTo(wx - fs * 0.6, wy);
  ctx.lineTo(wx + fs * 0.6, wy);
  ctx.moveTo(wx, wy - fs * 0.35);
  ctx.lineTo(wx, wy + fs * 0.35);
  ctx.moveTo(wx - fs * 0.3, wy - fs * 0.2);
  ctx.lineTo(wx - fs * 0.3, wy + fs * 0.2);
  ctx.moveTo(wx + fs * 0.3, wy - fs * 0.2);
  ctx.lineTo(wx + fs * 0.3, wy + fs * 0.2);
  ctx.stroke();

  // compass rose, on the land
  const rx = X(COMPASS.u);
  const ry = Y(COMPASS.v);
  const rr = fs * 1.5;
  ctx.strokeStyle = 'rgba(60,40,20,0.8)';
  ctx.lineWidth = Math.max(0.6, fs * 0.07);
  ctx.beginPath();
  ctx.arc(rx, ry, rr, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,40,20,0.85)';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    ctx.beginPath();
    ctx.moveTo(rx + Math.sin(a) * rr * 1.15, ry - Math.cos(a) * rr * 1.15);
    ctx.lineTo(rx + Math.sin(a + 0.6) * rr * 0.25, ry - Math.cos(a + 0.6) * rr * 0.25);
    ctx.lineTo(rx + Math.sin(a - 0.6) * rr * 0.25, ry - Math.cos(a - 0.6) * rr * 0.25);
    ctx.fill();
  }

  // the three lights across the sound, each printed with its name and flashes
  LIGHTS.forEach((L, i) => {
    const lx = X(L.u);
    const ly = Y(L.v);
    if (opts.targets) {
      const pulse = 0.5 + 0.5 * Math.sin((opts.t ?? 0) * 4 + i);
      ctx.strokeStyle = `rgba(255,214,120,${0.55 + 0.4 * pulse})`;
      ctx.lineWidth = Math.max(1.5, fs * 0.16);
      ctx.beginPath();
      ctx.arc(lx, ly, fs * (1.05 + 0.15 * pulse), 0, TAU);
      ctx.stroke();
    }
    lightMark(ctx, lx, ly, fs);
    ctx.fillStyle = '#2a1a0c';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${fs * 0.82}px ${FONT.serif}`;
    ctx.fillText(`${L.name} Lt.`, lx + fs * 0.75, ly - fs * 0.5);
    ctx.font = `italic ${fs * 0.82}px ${FONT.serif}`;
    ctx.fillStyle = '#6e1f4e';
    if (night) ctx.fillText(`Fl(${night.counts[i]})`, lx + fs * 0.75, ly + fs * 0.42);
  });

  // soundings in fathoms
  if (night) {
    ctx.fillStyle = '#2c2218';
    ctx.font = `italic ${fs}px ${FONT.serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of night.soundings) ctx.fillText(p.d, X(p.u), Y(p.v));
  }

  if (opts.title !== false) {
    ctx.font = `${fs * 0.62}px ${FONT.serif}`;
    ctx.fillStyle = 'rgba(40,28,14,0.85)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('THE SOUND \u2014 soundings in fathoms \u00b7 Fl(n): n flashes', X(0.98), Y(0.955));
  }
  grain(ctx, ix, iy, iw, ih, 5, 0.12, Math.floor((iw * ih) / 90));
  ctx.restore();

  if (opts.cardAt !== null && opts.cardAt !== undefined) drawPilotCard(ctx, g, opts.cardAt, opts.highlight ?? 0);
}

/** The brass pilot card lying on the chart, its notch on light i: four holes, each with its numeral. */
function drawPilotCard(ctx, g, i, highlight) {
  const { ix, iy, iw, ih, fs, X, Y } = g;
  const L = LIGHTS[i];
  const hr = Math.max(3.5, ih * 0.055);
  const cx0 = X(L.u - CARD.w);
  const cy0 = Y(L.v);
  const cw = CARD.w * iw;
  const ch = CARD.h * ih;
  const nx = X(L.u);
  const ny = Y(L.v);
  const notch = hr * 1.25;
  const corner = Math.max(2, hr * 0.4);
  const holes = holePoints(i).map((p) => ({ ...p, x: X(p.u), y: Y(p.v) }));
  const outline = () => {
    ctx.moveTo(cx0 + corner, cy0);
    ctx.lineTo(nx - notch, cy0);
    ctx.arc(nx, ny, notch, Math.PI, Math.PI / 2, true); // the notch: a quarter circle round the light
    ctx.lineTo(nx, cy0 + ch - corner);
    ctx.arcTo(nx, cy0 + ch, nx - corner, cy0 + ch, corner);
    ctx.lineTo(cx0 + corner, cy0 + ch);
    ctx.arcTo(cx0, cy0 + ch, cx0, cy0 + ch - corner, corner);
    ctx.lineTo(cx0, cy0 + corner);
    ctx.arcTo(cx0, cy0, cx0 + corner, cy0, corner);
    ctx.closePath();
  };
  ctx.save();
  ctx.beginPath();
  outline();
  for (const hole of holes) {
    ctx.moveTo(hole.x + hr, hole.y);
    ctx.arc(hole.x, hole.y, hr, 0, TAU);
  }
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = hr * 0.9;
  ctx.shadowOffsetX = -hr * 0.18;
  ctx.shadowOffsetY = hr * 0.22;
  ctx.fillStyle = brass(ctx, cx0, cy0, cx0 + cw, cy0 + ch, 0.84);
  ctx.fill('evenodd');
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  outline();
  ctx.clip();
  grain(ctx, cx0, cy0, cw, ch, 12, 0.1, Math.floor((cw * ch) / 140));
  ctx.restore();
  ctx.save();
  ctx.font = `700 ${Math.max(7, fs * 1.25)}px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const hole of holes) {
    ctx.strokeStyle = 'rgba(60,35,8,0.9)';
    ctx.lineWidth = Math.max(1, hr * 0.12);
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, hr * 1.05, 0, TAU);
    ctx.stroke();
    if (highlight > 0) {
      ctx.strokeStyle = `rgba(255,230,160,${0.6 * highlight})`;
      ctx.lineWidth = Math.max(1, hr * 0.16);
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hr * 1.22, 0, TAU);
      ctx.stroke();
    }
    // the numeral, struck into the brass on its own side of the hole
    const [ox, oy] = { up: [0, -1.85], down: [0, 1.85], left: [-2.1, 0], right: [2.1, 0] }[hole.side];
    ctx.fillStyle = 'rgba(255,236,180,0.35)';
    ctx.fillText(hole.numeral, hole.x + ox * hr + 1, hole.y + oy * hr + 1);
    ctx.fillStyle = 'rgba(48,26,4,0.95)';
    ctx.fillText(hole.numeral, hole.x + ox * hr, hole.y + oy * hr);
  }
  // rivets at the card's corners
  ctx.fillStyle = 'rgba(60,35,10,0.8)';
  for (const [u, v] of [[0.05, 0.05], [0.05, 0.95], [0.95, 0.95]]) {
    ctx.beginPath();
    ctx.arc(cx0 + u * cw, cy0 + v * ch, Math.max(1.2, hr * 0.16), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** One of the three emblems (anchor, gull, star), as tags on the keys and on the drawer's lock plate. */
export function drawEmblem(ctx, kind, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 20, s / 20);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'anchor') {
    ctx.beginPath();
    ctx.arc(0, -7, 2.6, 0, TAU);
    ctx.moveTo(0, -4.4);
    ctx.lineTo(0, 8);
    ctx.moveTo(-5, -2);
    ctx.lineTo(5, -2);
    ctx.moveTo(-7, 3);
    ctx.quadraticCurveTo(-6, 9, 0, 9);
    ctx.quadraticCurveTo(6, 9, 7, 3);
    ctx.stroke();
  } else if (kind === 'gull') {
    ctx.beginPath();
    ctx.moveTo(-9, -1);
    ctx.quadraticCurveTo(-4.5, -7, 0, 1);
    ctx.quadraticCurveTo(4.5, -7, 9, -1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2;
      const r = i % 2 === 0 ? 9 : 3.8;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A brass key with a round tag bearing its emblem; `turn` rotates it about its bow. */
export function drawKey(ctx, cx, cy, size, turn, emblem, opts = {}) {
  const s = size / 100;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(turn);
  ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = brass(ctx, -20, -20, 20, 90, opts.dim ?? 1);
  // bow
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, TAU);
  ctx.arc(0, 0, 8, 0, TAU, true);
  ctx.fill('evenodd');
  // shank and bit
  ctx.fillRect(-4.5, 16, 9, 64);
  ctx.fillRect(4, 62, 14, 7);
  ctx.fillRect(4, 74, 10, 6);
  ctx.restore();
  if (emblem) {
    // the tag hangs beside the shank on a short string
    const rot = (u, v) => ({ x: cx + (u * Math.cos(turn) - v * Math.sin(turn)) * s, y: cy + (u * Math.sin(turn) + v * Math.cos(turn)) * s });
    const tag = rot(31, 42);
    const tie = rot(12, 12);
    const tx = tag.x;
    const ty = tag.y;
    ctx.save();
    ctx.strokeStyle = 'rgba(40,30,20,0.8)';
    ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath();
    ctx.moveTo(tie.x, tie.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = '#e8dcbc';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 6 * s;
    ctx.beginPath();
    ctx.arc(tx, ty, 16 * s, 0, TAU);
    ctx.fill();
    ctx.restore();
    drawEmblem(ctx, emblem, tx, ty, 22 * s, '#3a2614');
  }
}

/** The chest's rotary dial, numbers 1 to 12 laid out like the clock face. */
export function drawDial(ctx, cx, cy, r, shownTurns, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = r * 0.3;
  ctx.shadowOffsetX = -r * 0.08;
  ctx.shadowOffsetY = r * 0.1;
  ctx.fillStyle = brass(ctx, cx - r, cy - r, cx + r, cy + r, 0.85);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.12, 0, TAU);
  ctx.fill();
  ctx.restore();
  // knurled rim, turning with the dial
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-shownTurns / 12) * TAU);
  ctx.strokeStyle = 'rgba(50,30,8,0.55)';
  ctx.lineWidth = Math.max(0.6, r * 0.015);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r * 0.98, -Math.cos(a) * r * 0.98);
    ctx.lineTo(Math.sin(a) * r * 1.1, -Math.cos(a) * r * 1.1);
    ctx.stroke();
  }
  const face = ctx.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r);
  face.addColorStop(0, '#3c3326');
  face.addColorStop(1, '#14100b');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e9d39a';
  ctx.font = `700 ${Math.round(r * 0.22)}px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * TAU;
    ctx.save();
    ctx.translate(Math.sin(a) * r * 0.72, -Math.cos(a) * r * 0.72);
    ctx.rotate(a);
    ctx.fillText(String(n), 0, 0);
    ctx.restore();
    ctx.strokeStyle = 'rgba(233,211,154,0.6)';
    ctx.lineWidth = Math.max(0.6, r * 0.02);
    ctx.beginPath();
    ctx.moveTo(Math.sin(a + TAU / 24) * r * 0.86, -Math.cos(a + TAU / 24) * r * 0.86);
    ctx.lineTo(Math.sin(a + TAU / 24) * r * 0.93, -Math.cos(a + TAU / 24) * r * 0.93);
    ctx.stroke();
  }
  // the grip across the centre
  ctx.fillStyle = brass(ctx, -r * 0.4, -r * 0.4, r * 0.4, r * 0.4);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, TAU);
  ctx.fill();
  ctx.fillStyle = brass(ctx, -r * 0.1, -r * 0.45, r * 0.1, r * 0.45, 0.8);
  ctx.beginPath();
  ctx.roundRect(-r * 0.09, -r * 0.42, r * 0.18, r * 0.84, r * 0.06);
  ctx.fill();
  ctx.restore();
  // the fixed notch above
  if (opts.notch !== false) {
    ctx.fillStyle = opts.notchColor ?? '#f3dc9a';
    ctx.strokeStyle = 'rgba(40,20,4,0.9)';
    ctx.lineWidth = Math.max(1, r * 0.02);
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.97);
    ctx.lineTo(cx - r * 0.1, cy - r * 1.24);
    ctx.lineTo(cx + r * 0.1, cy - r * 1.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/** The sea chest on the floor: lid opens backwards by `open` (0..1). */
export function drawChest(ctx, box, open, hasCard) {
  const { x, w } = box;
  const top = box.y;
  const front = top + Math.round(box.h * 0.29);
  const bottom = box.y + box.h;
  contactShadow(ctx, x + w / 2 - 10, bottom - 2, w * 0.62, 20, 0.7);
  // back edge of the lid
  const bx0 = x + 20;
  const bx1 = x + w - 20;
  if (open > 0) {
    // interior
    ctx.fillStyle = '#120a05';
    ctx.beginPath();
    ctx.moveTo(bx0, top);
    ctx.lineTo(bx1, top);
    ctx.lineTo(x + w, front);
    ctx.lineTo(x, front);
    ctx.closePath();
    ctx.fill();
    if (hasCard) {
      ctx.fillStyle = brass(ctx, x + w * 0.38, top + 12, x + w * 0.62, top + 34);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.4, top + 12);
      ctx.lineTo(x + w * 0.62, top + 14);
      ctx.lineTo(x + w * 0.6, top + 34);
      ctx.lineTo(x + w * 0.37, top + 32);
      ctx.closePath();
      ctx.fill();
    }
    // the lid standing up behind
    const lift = 66 * open;
    ctx.save();
    woodLid(ctx, [bx0, top], [bx1, top], [bx1 + 6 * open, top - lift], [bx0 - 6 * open, top - lift], 0.72);
    ctx.restore();
  } else {
    woodLid(ctx, [bx0, top], [bx1, top], [x + w, front], [x, front], 1);
  }
  // front face
  woodPanel(ctx, x, front, w, bottom - front, '#4a2c17', 61, false);
  ctx.strokeStyle = 'rgba(15,8,3,0.7)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const py = front + ((bottom - front) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
  }
  // iron straps and corners
  ctx.fillStyle = '#1d1a17';
  for (const sx of [x + w * 0.16, x + w * 0.84 - 16]) ctx.fillRect(sx, front, 16, bottom - front);
  ctx.fillStyle = '#3d3934';
  for (const sx of [x + w * 0.16, x + w * 0.84 - 16]) {
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(sx + 8, front + 12 + k * ((bottom - front - 24) / 3), 2.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#141210';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, front + 2, w - 4, bottom - front - 4);
  // rope handles
  ctx.strokeStyle = '#8a7650';
  ctx.lineWidth = 5;
  for (const [hx, dir] of [[x, -1], [x + w, 1]]) {
    ctx.beginPath();
    ctx.ellipse(hx + dir * 4, front + (bottom - front) * 0.42, 8, 13, 0, dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dir < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
    ctx.stroke();
  }
  // stencilled name
  ctx.fillStyle = 'rgba(214,205,180,0.5)';
  ctx.font = `700 13px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M E R R O W', x + w / 2, front + 13);
  grain(ctx, x, top, w, bottom - top, 91, 0.1);
}

function woodLid(ctx, a, b, c, d, light) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.lineTo(...d);
  ctx.closePath();
  const g = ctx.createLinearGradient(a[0], a[1], d[0], d[1]);
  g.addColorStop(0, shade('#5d3a1f', light));
  g.addColorStop(1, shade('#3a2312', light));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(15,8,3,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t);
    ctx.lineTo(b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#141210';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.lineTo(...d);
  ctx.closePath();
  ctx.stroke();
}

/** The keeper's oilskin coat and sou'wester on a peg. */
export function drawCoat(ctx, box, searched) {
  const cx = box.x + box.w / 2;
  const top = box.y;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = -10;
  ctx.shadowOffsetY = 8;
  // body
  const g = ctx.createLinearGradient(box.x, 0, box.x + box.w, 0);
  g.addColorStop(0, '#24220f');
  g.addColorStop(0.45, '#5a5222');
  g.addColorStop(0.72, '#716629');
  g.addColorStop(1, '#2c2a12');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - 6, top + 40);
  ctx.quadraticCurveTo(cx - 34, top + 52, cx - 40, top + 92);
  ctx.lineTo(cx - 46, top + box.h - 8);
  ctx.quadraticCurveTo(cx - 10, top + box.h + 4, cx + 2, top + box.h - 6);
  ctx.quadraticCurveTo(cx + 22, top + box.h + 6, cx + 44, top + box.h - 12);
  ctx.lineTo(cx + 40, top + 92);
  ctx.quadraticCurveTo(cx + 34, top + 52, cx + 6, top + 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // folds and seam
  ctx.strokeStyle = 'rgba(30,22,6,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 2, top + 48);
  ctx.lineTo(cx + 4, top + box.h - 8);
  ctx.moveTo(cx - 22, top + 110);
  ctx.quadraticCurveTo(cx - 26, top + 190, cx - 30, top + box.h - 14);
  ctx.moveTo(cx + 24, top + 120);
  ctx.quadraticCurveTo(cx + 28, top + 200, cx + 30, top + box.h - 16);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,160,0.18)';
  ctx.beginPath();
  ctx.moveTo(cx + 16, top + 70);
  ctx.quadraticCurveTo(cx + 22, top + 160, cx + 18, top + box.h - 30);
  ctx.stroke();
  // pocket flap
  ctx.fillStyle = searched ? '#2f2810' : '#5e4f1e';
  ctx.beginPath();
  ctx.moveTo(cx + 8, top + 176);
  ctx.lineTo(cx + 38, top + 172);
  ctx.lineTo(cx + 39, top + (searched ? 186 : 196));
  ctx.lineTo(cx + 9, top + (searched ? 190 : 200));
  ctx.closePath();
  ctx.fill();
  // buttons
  ctx.fillStyle = '#2a2414';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(cx - 4, top + 86 + i * 44, 3.2, 0, TAU);
    ctx.fill();
  }
  // peg and hat
  ctx.fillStyle = '#2a1a0d';
  ctx.fillRect(cx - 5, top + 22, 10, 14);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = -6;
  ctx.shadowOffsetY = 5;
  const hat = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0);
  hat.addColorStop(0, '#26230f');
  hat.addColorStop(0.6, '#6a6028');
  hat.addColorStop(1, '#2e2b14');
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(cx, top + 36, 42, 11, -0.08, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 24, top + 34);
  ctx.quadraticCurveTo(cx - 20, top + 2, cx, top);
  ctx.quadraticCurveTo(cx + 22, top + 2, cx + 24, top + 32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  grain(ctx, box.x, box.y, box.w, box.h, 44, 0.08);
}

/** The small brass keypad box on the wall beside the door, its tiny display and lamp. */
export function drawKeypadBox(ctx, box, entry, open, t) {
  const { x, y, w, h } = box;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = -5;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = brass(ctx, x, y, x + w, y + h, 0.7);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.restore();
  // display
  ctx.fillStyle = '#0d1410';
  ctx.fillRect(x + 6, y + 8, w - 12, 16);
  ctx.fillStyle = open ? '#9cf0a6' : '#e0a24a';
  ctx.font = `700 11px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(open ? 'OPEN' : (entry + '----').slice(0, 4).split('').join(' '), x + w / 2, y + 16.5);
  // buttons
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const bx = x + 8 + c * ((w - 16) / 3);
      const by = y + 30 + r * 14;
      ctx.fillStyle = '#2c2418';
      ctx.fillRect(bx + 1, by, (w - 16) / 3 - 3, 10);
      ctx.fillStyle = 'rgba(240,220,170,0.25)';
      ctx.fillRect(bx + 1, by, (w - 16) / 3 - 3, 2);
    }
  }
  // lamp
  const lampOn = open ? '120,240,140' : '240,70,50';
  ctx.fillStyle = `rgb(${lampOn})`;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 6, 3.2, 0, TAU);
  ctx.fill();
  glow(ctx, x + w / 2, y + h - 6, 16, lampOn, open ? 0.5 : 0.28 + 0.1 * Math.sin(t * 3));
}

/** The desk drawer front, pulled out toward the player by `open` (0..1). */
export function drawDrawer(ctx, box, open, emblem) {
  const dy = 14 * open;
  const grow = 1 + 0.06 * open;
  const w = box.w * grow;
  const h = box.h * grow;
  const x = box.x + (box.w - w) / 2;
  const y = box.y + dy;
  if (open > 0) {
    ctx.fillStyle = '#0d0805';
    ctx.beginPath();
    ctx.moveTo(box.x, box.y);
    ctx.lineTo(box.x + box.w, box.y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#24160c';
    ctx.fillRect(x + 6, y - 4, w - 12, 4);
  }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8 + 10 * open;
  ctx.shadowOffsetY = 4 + 8 * open;
  ctx.fillStyle = '#4b2f18';
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  woodPanel(ctx, x, y, w, h, '#5a3a1e', 18, false);
  ctx.strokeStyle = 'rgba(20,10,4,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  // escutcheon and keyhole, with the lock plate's engraved emblem beside it
  const kx = x + w / 2;
  const ky = y + h / 2;
  if (emblem) {
    const px = kx - 34;
    ctx.fillStyle = brass(ctx, px - 13, ky - 11, px + 13, ky + 11, 0.85);
    ctx.beginPath();
    ctx.roundRect(px - 13, ky - 11, 26, 22, 4);
    ctx.fill();
    drawEmblem(ctx, emblem, px, ky + 0.5, 15, 'rgba(40,24,8,0.9)');
  }
  ctx.fillStyle = brass(ctx, kx - 10, ky - 14, kx + 10, ky + 14);
  ctx.beginPath();
  ctx.ellipse(kx, ky, 9, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#0c0703';
  ctx.beginPath();
  ctx.arc(kx, ky - 3, 3, 0, TAU);
  ctx.fill();
  ctx.fillRect(kx - 1.5, ky - 2, 3, 8);
  if (open > 0.5) {
    // the key ring left hanging in the lock
    ctx.fillStyle = brass(ctx, kx - 6, ky - 2, kx + 6, ky + 20);
    ctx.fillRect(kx - 1.6, ky - 3, 3.2, 12);
    ctx.beginPath();
    ctx.arc(kx, ky + 14, 5, 0, TAU);
    ctx.fill();
  }
  grain(ctx, x, y, w, h, 19, 0.08);
}

/** The oil lamp on the desk, its flame flickering with `t`. */
export function drawLamp(ctx, box, t) {
  const cx = box.x + box.w / 2;
  const base = box.y + box.h;
  contactShadow(ctx, cx - 6, base, 30, 6, 0.6);
  ctx.fillStyle = brass(ctx, cx - 22, base - 14, cx + 22, base);
  ctx.beginPath();
  ctx.ellipse(cx, base - 4, 22, 6, 0, 0, TAU);
  ctx.fill();
  ctx.fillRect(cx - 6, base - 22, 12, 18);
  // fount
  const f = ctx.createRadialGradient(cx - 6, base - 34, 2, cx, base - 30, 20);
  f.addColorStop(0, 'rgba(255,220,150,0.9)');
  f.addColorStop(1, 'rgba(120,70,20,0.85)');
  ctx.fillStyle = f;
  ctx.beginPath();
  ctx.ellipse(cx, base - 32, 19, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = brass(ctx, cx - 12, base - 50, cx + 12, base - 44);
  ctx.fillRect(cx - 11, base - 50, 22, 6);
  // chimney
  ctx.fillStyle = 'rgba(255,230,190,0.16)';
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 9, base - 50);
  ctx.quadraticCurveTo(cx - 17, base - 64, cx - 8, base - 78);
  ctx.lineTo(cx - 7, base - box.h);
  ctx.lineTo(cx + 7, base - box.h);
  ctx.lineTo(cx + 8, base - 78);
  ctx.quadraticCurveTo(cx + 17, base - 64, cx + 9, base - 50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // flame
  const flick = 1 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.05;
  const fy = base - 56;
  const fl = ctx.createRadialGradient(cx, fy - 4, 1, cx, fy - 4, 12 * flick);
  fl.addColorStop(0, 'rgba(255,250,220,1)');
  fl.addColorStop(0.4, 'rgba(255,190,90,0.95)');
  fl.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = fl;
  ctx.beginPath();
  ctx.ellipse(cx + Math.sin(t * 5) * 0.8, fy - 5, 5 * flick, 11 * flick, 0, 0, TAU);
  ctx.fill();
  glow(ctx, cx, fy - 4, 70 * flick, '255,180,90', 0.45);
}

/** The heavy door swung open on its left hinge by `open` (0..1), with light from the stairs. */
export function drawOpenDoor(ctx, img, src, box, open, t) {
  const { x, y, w, h } = box;
  // the stairwell beyond
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#0a1418');
  g.addColorStop(0.6, '#4a6470');
  g.addColorStop(1, '#a8c2c4');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(10,20,24,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const sy = y + h * 0.45 + i * (h * 0.07);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.1 + i * 6, sy);
    ctx.lineTo(x + w - i * 4, sy + 6);
    ctx.stroke();
  }
  glow(ctx, x + w * 0.55, y + h * 0.85, w * 1.4, '190,220,225', 0.35 * open);
  // the door leaf, foreshortened as it turns
  const leafW = w * Math.cos(open * 1.3);
  if (img && leafW > 2) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.drawImage(img, src.x, src.y, src.w, src.h, x, y - 6 * open, leafW, h + 12 * open);
    ctx.fillStyle = `rgba(0,0,0,${0.55 * open})`;
    ctx.fillRect(x, y - 6 * open, leafW, h + 12 * open);
    ctx.restore();
  }
  // light spilling onto the floor
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const spill = ctx.createLinearGradient(0, y + h, 0, y + h + 80);
  spill.addColorStop(0, `rgba(170,205,210,${0.3 * open})`);
  spill.addColorStop(1, 'rgba(170,205,210,0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.moveTo(x + leafW, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w + 120, y + h + 80);
  ctx.lineTo(x + leafW + 30, y + h + 80);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
