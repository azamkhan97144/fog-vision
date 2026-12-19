import { percentile } from '../percentile.js';
import { createDenoiser } from './denoise.js';
import { BRIGHTNESS, COMPRESS_HIGHLIGHTS } from './shared.js';

// Night vision: for dark roads without fog. It measures how dark the frame is and amplifies it
// until the scene's middle tone is clearly visible, rolls headlights off smoothly instead of
// letting them blow out, then averages out the noise that amplifying reveals. It can only show
// light that reaches the camera: in total darkness there is nothing to amplify.

// A gain, not a gamma curve: every tone is scaled alike, so black stays black and differences
// grow with the brightness. (A gamma curve strong enough for night lifts the shadows towards
// grey and flattens them.) The shoulder keeps values far above 1 from clipping.
const TONE = `
uniform sampler2D u_image;
uniform float u_gain;
${COMPRESS_HIGHLIGHTS}
void main() {
  outColor = vec4(compressHighlights(texture(u_image, v_uv).rgb * u_gain, 1.0), 1.0);
}`;

const SAMPLE_EVERY_MS = 200;
const SMOOTHING = 0.3; // settles in ~1 s, so a passing headlight doesn't make the picture pump
const MAX_GAIN = 8; // more mostly amplifies noise and the 8-bit steps of the camera image

export default {
  id: 'night-vision',
  name: 'Night vision',
  description: 'For dark roads: brightens the scene, tames headlight glare.',
  defaultStrength: 0.6,
  create(gpu) {
    const night = createNightVision(gpu);
    return { render: (frame, { strength, now }) => night.render(frame, strength, now) };
  },
};

// Also the second half of Night fog, which dehazes first.
export function createNightVision(gpu) {
  const sampler = gpu.sampler(gpu.program(BRIGHTNESS), (w, h) => [128, (128 * h) / w], SAMPLE_EVERY_MS);
  const tone = gpu.program(TONE);
  const toned = gpu.target((w, h) => [w, h]);
  const denoise = createDenoiser(gpu);
  let gain = 1; // unchanged until the first measurement
  return {
    // strength 0..1 sets how bright the middle tone becomes: 15% .. 40% grey.
    render(frame, strength, now) {
      const result = sampler.update({ u_image: frame }, now);
      if (result) {
        const target = 0.15 + 0.25 * strength;
        gain += (gainFor(percentile(result.pixels, 0.5), target) - gain) * SMOOTHING;
      }
      gpu.draw(tone, toned, { u_image: frame, u_gain: gain });
      return denoise.render(toned.texture, frame);
    },
  };
}

// The gain that brings the frame's median brightness to `target`, between 1 (a bright enough
// frame is left alone) and MAX_GAIN.
export function gainFor(median, target) {
  return Math.min(MAX_GAIN, Math.max(1, target / Math.max(median, 1 / 255))); // 1/255: a black frame
}
