// hotspots.js: which object in the room is under the mouse, and what its label says, so the
// player can tell what can be clicked before clicking it.

import { SPOTS } from './layout.js';

/** Front to back: the first that contains the point wins. */
const ORDER = ['keypad', 'dial', 'drawer', 'lamp', 'clock', 'chart', 'coat', 'chest', 'window', 'door', 'desk'];

function inside(spot, x, y) {
  if ('r' in spot) return Math.hypot(x - spot.cx, y - spot.cy) <= spot.r + 6;
  return x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h;
}

export function spotAt(x, y) {
  for (const id of ORDER) if (inside(SPOTS[id], x, y)) return id;
  return null;
}

/** The short label shown beside the cursor. */
export function spotLabel(state, id) {
  switch (id) {
    case 'keypad': return state.doorOpen ? 'Door keypad \u2014 open' : 'Door keypad \u2014 4 digits';
    case 'dial':
    case 'chest': return state.chestOpen ? 'Sea chest \u2014 open' : 'Sea chest \u2014 dial lock';
    case 'drawer': return state.drawerOpen ? 'Desk drawer \u2014 open' : 'Desk drawer \u2014 locked';
    case 'lamp': return 'Oil lamp';
    case 'clock': return 'Wall clock \u2014 stopped';
    case 'chart': return state.cardAt !== null ? 'Sea chart \u2014 card laid' : 'Sea chart \u2014 three lights';
    case 'coat': return state.coatSearched ? 'Oilskin coat \u2014 searched' : 'Oilskin coat';
    case 'window': return state.counted ? `Porthole \u2014 the far light, \u00d7${state.night.windowCount}` : 'Porthole \u2014 the far light';
    case 'door': return state.doorOpen ? 'The stairs down' : 'Door \u2014 bolted';
    case 'desk': return 'Keeper\u2019s desk';
    default: return '';
  }
}
