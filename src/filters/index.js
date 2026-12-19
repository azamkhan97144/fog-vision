import original from './original.js';
import dehaze from './dehaze.js';
import nightVision from './nightVision.js';
import nightFog from './nightFog.js';
import clarity from './clarity.js';
import edges from './edges.js';
import mono from './mono.js';

// All modes, in the order their chips appear: the main fog mode and the main night mode first,
// so both fit on a phone screen without scrolling the chips.
export const FILTERS = [original, dehaze, nightVision, nightFog, clarity, edges, mono];

export const DEFAULT_FILTER = dehaze;
