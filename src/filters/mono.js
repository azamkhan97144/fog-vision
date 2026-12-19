import { percentile } from '../percentile.js';
import { BRIGHTNESS } from './shared.js';

// High-contrast mono: grey only, stretched so the darkest 1% of the frame is black and the
// brightest 1% white (auto-levels), then sharpened. Ignoring the outer 1% stops a single
// headlight or black pixel from deciding the range.

// Levels and sharpening in one pass. Both are linear, so the blur can be taken of the stretched
// values directly: 4 bilinear taps between pixels give a 3x3 blur, as in the output pass.
const MONO = `
uniform sampler2D u_image;
uniform vec2 u_texel;
uniform vec2 u_levels; // the brightness that becomes black, and the one that becomes white
uniform float u_sharpen;
float stretched(vec2 uv) {
  return (luma(texture(u_image, uv).rgb) - u_levels.x) / (u_levels.y - u_levels.x);
}
void main() {
  vec2 d = 0.5 * u_texel;
  float l = stretched(v_uv);
  float blur = 0.25 * (stretched(v_uv - d) + stretched(v_uv + vec2(d.x, -d.y))
                     + stretched(v_uv + vec2(-d.x, d.y)) + stretched(v_uv + d));
  outColor = vec4(vec3(clamp(l + u_sharpen * (l - blur), 0.0, 1.0)), 1.0);
}`;

const SAMPLE_EVERY_MS = 200;
const SMOOTHING = 0.3;

export default {
  id: 'mono',
  name: 'Mono',
  description: 'High-contrast black and white, sharpened.',
  defaultStrength: 0.5,
  create(gpu) {
    const sampler = gpu.sampler(gpu.program(BRIGHTNESS), (w, h) => [128, (128 * h) / w], SAMPLE_EVERY_MS);
    const mono = gpu.program(MONO);
    const output = gpu.target((w, h) => [w, h]);
    const levels = [0, 1]; // no stretch until the first measurement
    const fresh = [0, 1];
    return {
      render(frame, { strength, now }) {
        const result = sampler.update({ u_image: frame }, now);
        if (result) {
          percentileLevels(result.pixels, fresh);
          for (let i = 0; i < 2; i++) levels[i] += (fresh[i] - levels[i]) * SMOOTHING;
        }
        gpu.draw(mono, output, {
          u_image: frame,
          u_texel: [1 / output.width, 1 / output.height],
          u_levels: levels,
          u_sharpen: 2 * strength,
        });
        return output.texture;
      },
    };
  },
};

const MIN_RANGE = 0.1; // never stretch more than 10x: a flat frame (fog bank, covered lens) is mostly noise

// Writes the 1st and 99th percentile brightness (0..1) of the RGBA `pixels` into `out`.
export function percentileLevels(pixels, out) {
  let low = percentile(pixels, 0.01);
  let high = percentile(pixels, 0.99);
  if (high - low < MIN_RANGE) {
    const middle = (low + high) / 2;
    low = middle - MIN_RANGE / 2;
    high = middle + MIN_RANGE / 2;
  }
  out[0] = low;
  out[1] = high;
}
