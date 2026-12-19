import original from './original.js';
import dehaze from './dehaze.js';
import nightVision from './nightVision.js';
import nightFog from './nightFog.js';
import clarity from './clarity.js';
import edges from './edges.js';
import mono from './mono.js';

// The Fog / Night switch shows one group's modes, in this order. Original is in both, so the
// unprocessed picture is always one tap away. `main` is the mode a group opens with.
export const GROUPS = [
  { name: 'Fog', filters: [original, dehaze, clarity, edges, mono], main: dehaze },
  { name: 'Night', filters: [original, nightVision, nightFog], main: nightVision },
];

// Every mode once, in an order that keeps each group's chips in its own order.
export const FILTERS = [original, dehaze, nightVision, nightFog, clarity, edges, mono];
