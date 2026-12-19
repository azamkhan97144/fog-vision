import { TILES, buildLuts } from '../clahe.js';
import { BRIGHTNESS } from './shared.js';

// Clarity: local contrast with CLAHE. The CPU builds a lookup table per tile from a small
// brightness frame (clahe.js); this shader applies them at full size.

// Using only a pixel's own tile would show the tile grid. Instead each pixel blends the tables
// of the 4 nearest tile centres by distance (bilinear), so the mapping changes smoothly.
const APPLY = `
uniform sampler2D u_image;
uniform sampler2D u_luts; // 256 x TILES²: one table per row, x = brightness
const float TILES = ${TILES}.0;
float lookup(float l, float tx, float ty) {
  return texture(u_luts, vec2((l * 255.0 + 0.5) / 256.0, (ty * TILES + tx + 0.5) / (TILES * TILES))).r;
}
void main() {
  vec3 c = texture(u_image, v_uv).rgb;
  float l = luma(c);
  vec2 g = v_uv * TILES - 0.5; // position in tile units, measured from the first tile's centre
  vec2 base = floor(g);
  vec2 t0 = clamp(base, 0.0, TILES - 1.0); // outside the outer tile centres both neighbours
  vec2 t1 = clamp(base + 1.0, 0.0, TILES - 1.0); // are the edge tile
  vec2 f = g - base;
  float mapped = mix(
    mix(lookup(l, t0.x, t0.y), lookup(l, t1.x, t0.y), f.x),
    mix(lookup(l, t0.x, t1.y), lookup(l, t1.x, t1.y), f.x),
    f.y);
  // Change the brightness only, keeping each pixel's colour differences.
  outColor = vec4(clamp(c + (mapped - l), 0.0, 1.0), 1.0);
}`;

const SAMPLE_EVERY_MS = 100; // tables rebuilt about every 3rd frame at 30 fps
const SMOOTHING = 0.3; // as for the airlight: steady tables, no flicker from frame to frame
const SIZE = 256 * TILES * TILES;

export default {
  id: 'clarity',
  name: 'Clarity',
  description: 'Boosts contrast locally, in each part of the image.',
  defaultStrength: 0.5,
  create(gpu) {
    // 256 wide gives each tile 32 x 18 samples (16:9): enough for a histogram, cheap to read back.
    const sampler = gpu.sampler(gpu.program(BRIGHTNESS), (w, h) => [256, Math.max(TILES, (256 * h) / w)], SAMPLE_EVERY_MS);
    const apply = gpu.program(APPLY);
    const output = gpu.target((w, h) => [w, h]);
    const luts = gpu.dataTexture(256, TILES * TILES);
    const fresh = new Float32Array(SIZE);
    const smoothed = new Float32Array(SIZE);
    const bytes = new Uint8Array(SIZE);

    // Until the first tables arrive (and to fade in from): every brightness maps to itself.
    for (let i = 0; i < SIZE; i++) smoothed[i] = (i % 256) / 255;
    upload();

    function upload() {
      for (let i = 0; i < SIZE; i++) bytes[i] = Math.round(smoothed[i] * 255);
      luts.upload(bytes);
    }

    return {
      render(frame, { strength, now }) {
        const result = sampler.update({ u_image: frame }, now);
        if (result) {
          // Strength 0..100% = contrast stretched at most 1x (no change) .. 5x.
          buildLuts(result.pixels, result.width, result.height, 4 * strength, fresh);
          for (let i = 0; i < SIZE; i++) smoothed[i] += (fresh[i] - smoothed[i]) * SMOOTHING;
          upload();
        }
        gpu.draw(apply, output, { u_image: frame, u_luts: luts.texture });
        return output.texture;
      },
    };
  },
};
