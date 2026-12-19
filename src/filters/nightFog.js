import { dehazerFor } from './dehaze.js';
import { createNightVision } from './nightVision.js';

// Night fog: dehaze, then everything Night vision does (gain, glare roll-off, noise reduction).
// At night the haziest, brightest parts of the frame are the lights, so they become the airlight
// estimate, and dehazing removes much of the glow the fog spreads around them.

const NIGHT_STRENGTH = 0.6; // Night vision's default brightness; Strength here is the dehazing

export default {
  id: 'night-fog',
  name: 'Night fog',
  description: 'For fog at night: removes the glow around lights, then brightens.',
  defaultStrength: 0.7,
  create(gpu) {
    const dehaze = dehazerFor(gpu);
    const night = createNightVision(gpu);
    return {
      render: (frame, { strength, now }) => night.render(dehaze.render(frame, strength, now), NIGHT_STRENGTH, now),
    };
  },
};
