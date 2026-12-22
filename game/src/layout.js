// layout.js: where everything in the watch room sits, in the 1280 x 800 logical canvas.
// The painted backdrop (art/watch-room.jpg, 1536 x 1024) is drawn scaled by BACKDROP.scale
// and shifted up by BACKDROP.offsetY, so the room's own objects line up with the painting.

export const VIEW = { w: 1280, h: 800 };

export const BACKDROP = { src: 'art/watch-room.jpg', scale: 1280 / 1536, offsetY: -36 };

/** The room fills the canvas above the inventory tray. */
export const ROOM = { bottom: 688, floorY: 572 };

/** Every object the player can look at or use, as a box or a circle in canvas pixels. */
export const SPOTS = {
  door: { x: 52, y: 101, w: 206, h: 517 },
  keypad: { x: 300, y: 288, w: 54, h: 98 },
  coat: { x: 364, y: 140, w: 88, h: 300 },
  window: { cx: 640, cy: 264, r: 153 },
  clock: { cx: 914, cy: 196, r: 54 },
  chart: { x: 994, y: 104, w: 212, h: 176 },
  desk: { x: 858, y: 401, w: 402, h: 213 },
  drawer: { x: 990, y: 448, w: 160, h: 50 },
  lamp: { x: 1166, y: 318, w: 50, h: 88 },
  chest: { x: 520, y: 520, w: 220, h: 128 },
  dial: { cx: 630, cy: 610, r: 22 },
};

/** The distant light across the sound, inside the porthole. */
export const FAR_LIGHT = { x: 735, y: 232 };

/** The close-up panel that opens over the room. */
export const PANEL = { x: 220, y: 54, w: 840, h: 590 };

/** The inventory tray under the room. */
export const TRAY = { y: 688, slotX: 236, slotY: 700, slot: 80, gap: 12, slots: 5 };
