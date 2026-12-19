// Temporal noise reduction: a building block of the night modes, not a mode itself.
//
// In the dark the camera turns its gain up and the picture fizzes with noise that is different
// in every frame, while the scene itself barely changes in the 33 ms between two frames. So each
// pixel is averaged with its own recent past, which cancels the noise. Where something moved,
// averaging would leave a smear, so there the current frame is taken as it is.
//
// Motion is judged on the frame before it was brightened: after a gain of 8 the noise itself
// would look like motion everywhere. The previous frame's (unbrightened) brightness is kept in
// the history's alpha channel, which nothing else uses.
const TEMPORAL = `
uniform sampler2D u_image;    // this frame, as it will be shown (e.g. brightened)
uniform sampler2D u_raw;      // this frame before brightening, to detect motion on
uniform sampler2D u_previous; // the previous result; alpha = the previous raw brightness
uniform vec2 u_texel;
uniform float u_keep;         // share of the past kept where nothing moved
void main() {
  // Brightness slightly blurred (4 bilinear taps = 3x3), so noise alone does not look like motion.
  vec2 d = 0.5 * u_texel;
  float raw = 0.25 * (luma(texture(u_raw, v_uv - d).rgb) + luma(texture(u_raw, v_uv + vec2(d.x, -d.y)).rgb)
                    + luma(texture(u_raw, v_uv + vec2(-d.x, d.y)).rgb) + luma(texture(u_raw, v_uv + d).rgb));
  vec4 previous = texture(u_previous, v_uv);
  float still = 1.0 - smoothstep(0.02, 0.06, abs(raw - previous.a)); // 1 = nothing moved here
  // A freshly sized history (new resolution or source) is all zeros: no past to average with,
  // or dark areas would fade in from black.
  if (previous.a == 0.0) still = 0.0;
  vec3 current = texture(u_image, v_uv).rgb;
  outColor = vec4(mix(current, previous.rgb, u_keep * still), raw);
}`;

// Keeping 75% of the past is, where the scene is perfectly still, like averaging the last ~7
// frames (~0.25 s): noise drops to about 40% there. Heavy noise partly passes the motion test,
// so expect less in practice (about 55-60% on the test clips).
const KEEP = 0.75;

export function createDenoiser(gpu) {
  const temporal = gpu.program(TEMPORAL);
  const full = (w, h) => [w, h];
  const history = [gpu.target(full), gpu.target(full)]; // this frame's result and the last one
  let latest = 0;
  return {
    // Returns the denoised texture of `image`; `raw` is the same frame before brightening.
    render(image, raw) {
      const previous = history[latest];
      latest = 1 - latest;
      const into = history[latest];
      gpu.draw(temporal, into, {
        u_image: image,
        u_raw: raw,
        u_previous: previous.texture,
        u_texel: [1 / into.width, 1 / into.height],
        u_keep: KEEP,
      });
      return into.texture;
    },
  };
}
