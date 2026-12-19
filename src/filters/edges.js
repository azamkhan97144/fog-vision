import { dehazerFor } from './dehaze.js';

// Road edges: dehaze, then find edges with the Sobel operator and draw the strong ones in yellow
// over a darkened image, so lane lines, kerbs and obstacles stand out.

// Sobel: the brightness slope across x and across y, each from a 3x3 neighbourhood weighted
// towards the middle row/column. The slope's length is how strong the edge is.
const EDGES = `
uniform sampler2D u_image;
uniform vec2 u_texel;
uniform float u_threshold;
float l(float x, float y) { return luma(texture(u_image, v_uv + vec2(x, y) * u_texel).rgb); }
void main() {
  float gx = l(1.0, -1.0) + 2.0 * l(1.0, 0.0) + l(1.0, 1.0) - l(-1.0, -1.0) - 2.0 * l(-1.0, 0.0) - l(-1.0, 1.0);
  float gy = l(-1.0, 1.0) + 2.0 * l(0.0, 1.0) + l(1.0, 1.0) - l(-1.0, -1.0) - 2.0 * l(0.0, -1.0) - l(1.0, -1.0);
  // A soft ramp instead of a hard cut, so edges near the threshold fade rather than flicker.
  float edge = smoothstep(u_threshold, 1.5 * u_threshold, length(vec2(gx, gy)));
  vec3 c = texture(u_image, v_uv).rgb;
  outColor = vec4(mix(c * 0.6, vec3(1.0, 0.85, 0.1), edge), 1.0);
}`;

const DEHAZE_STRENGTH = 0.7; // Strength is the edge threshold here, so dehaze uses its default

export default {
  id: 'edges',
  name: 'Road edges',
  description: 'Dehazes, then outlines strong edges in yellow.',
  defaultStrength: 0.5,
  create(gpu) {
    const dehaze = dehazerFor(gpu);
    const edges = gpu.program(EDGES);
    const output = gpu.target((w, h) => [w, h]);
    return {
      render(frame, { strength, now }) {
        const clear = dehaze.render(frame, DEHAZE_STRENGTH, now);
        gpu.draw(edges, output, {
          u_image: clear,
          u_texel: [1 / output.width, 1 / output.height],
          // Higher Strength = lower threshold = more edges. A clean black-to-white step
          // measures 4; 0.8 keeps only strong edges, 0.15 shows faint texture too.
          u_threshold: 0.8 - 0.65 * strength,
        });
        return output.texture;
      },
    };
  },
};
