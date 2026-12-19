import original from './original.js';
import dehaze from './dehaze.js';

// All modes, in the order their chips appear.
export const FILTERS = [original, dehaze];

export const DEFAULT_FILTER = dehaze;
