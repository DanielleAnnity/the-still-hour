// paint.js: small drawing helpers shared by the room, the close-ups and the tray: seeded noise,
// wood, brass, soft shadows and wrapped text, so every object is painted the same way.

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A plank of weathered wood with grain lines, drawn inside a box. */
export function woodPanel(ctx, x, y, w, h, base, seed, vertical = true) {
  const rand = seeded(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  const lines = Math.max(6, Math.floor((vertical ? w : h) / 3));
  for (let i = 0; i < lines; i++) {
    const p = rand();
    const dark = rand() < 0.6;
    ctx.strokeStyle = dark ? `rgba(10,5,2,${0.12 + rand() * 0.2})` : `rgba(255,220,170,${0.03 + rand() * 0.05})`;
    ctx.lineWidth = 0.6 + rand() * 1.4;
    ctx.beginPath();
    const amp = 1 + rand() * 3;
    const freq = 0.01 + rand() * 0.03;
    const phase = rand() * 6;
    if (vertical) {
      const lx = x + p * w;
      for (let yy = y; yy <= y + h; yy += 6) ctx.lineTo(lx + Math.sin(yy * freq + phase) * amp, yy);
    } else {
      const ly = y + p * h;
      for (let xx = x; xx <= x + w; xx += 6) ctx.lineTo(xx, ly + Math.sin(xx * freq + phase) * amp);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Brass with a highlight band, for a box. */
export function brass(ctx, x0, y0, x1, y1, dim = 1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, shade('#7a5a22', dim));
  g.addColorStop(0.35, shade('#c9a14d', dim));
  g.addColorStop(0.5, shade('#f0d488', dim));
  g.addColorStop(0.65, shade('#b88a3a', dim));
  g.addColorStop(1, shade('#5a3f14', dim));
  return g;
}

/** Darkens a #rrggbb colour by a factor (1 = unchanged). */
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
}

/** A soft dark ellipse under an object, so it sits on the floor or the wall. */
export function contactShadow(ctx, cx, cy, rx, ry, alpha = 0.55) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.translate(-cx, -cy);
  ctx.beginPath();
  ctx.arc(cx, cy, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A radial glow added on top (light, not paint). */
export function glow(ctx, cx, cy, r, rgb, alpha) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.4, `rgba(${rgb},${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

/** A dusting of grain over a box, so flat fills read as paint like the backdrop. */
export function grain(ctx, x, y, w, h, seed, alpha = 0.08, count = 0) {
  const rand = seeded(seed);
  const n = count || Math.floor((w * h) / 60);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const light = rand() < 0.5;
    ctx.fillStyle = light ? `rgba(255,240,210,${alpha * rand()})` : `rgba(0,0,0,${alpha * 1.6 * rand()})`;
    ctx.fillRect(x + rand() * w, y + rand() * h, 1 + rand() * 2.2, 1 + rand() * 2.2);
  }
  ctx.restore();
}

/** Writes text wrapped to a width; returns the y below the last line. */
export function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineH;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export const FONT = {
  serif: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  hand: '"Segoe Script", "Bradley Hand", "Lucida Handwriting", "Comic Sans MS", cursive',
  mono: '"Consolas", "Courier New", monospace',
};
