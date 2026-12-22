// input.js: turns browser mouse and keyboard events into calls in logical canvas pixels, so the
// rest of the game never deals with CSS sizes or device pixel ratios.

import { VIEW } from './layout.js';

export function bindInput(canvas, on) {
  const toView = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * VIEW.w, y: ((e.clientY - r.top) / r.height) * VIEW.h };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toView(e);
    on.move(p.x, p.y);
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toView(e);
    e.preventDefault();
    on.down(p.x, p.y, e.button);
  });
  window.addEventListener('mouseup', () => on.up());
  canvas.addEventListener('mouseleave', () => on.move(-100, -100));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      on.wheel(Math.sign(e.deltaY));
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (on.key(e.key)) e.preventDefault();
  });
}
