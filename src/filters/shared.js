// GLSL used by more than one mode.

// A whole fragment shader: the frame's brightness in grey, drawn small and read back to the CPU
// for statistics (CLAHE histograms, auto-levels, auto-exposure).
export const BRIGHTNESS = `
uniform sampler2D u_image;
void main() {
  outColor = vec4(vec3(luma(texture(u_image, v_uv).rgb)), 1.0);
}`;

// A function for the night modes. Above the knee, brightness rises ever more slowly, so
// headlights, street lamps and the glow fog spreads around them are pulled down while everything
// darker keeps its tones. The whole colour is scaled, so hues do not shift.
// amount 0 = unchanged; at 3, white comes down to 0.7; at 1, no brightness ever quite reaches
// white, so even values far above 1 (after a gain) roll off smoothly instead of clipping.
export const COMPRESS_HIGHLIGHTS = `
vec3 compressHighlights(vec3 c, float amount) {
  const float KNEE = 0.6;
  float l = luma(c);
  float over = max(l - KNEE, 0.0);
  float compressed = min(l, KNEE) + over / (1.0 + amount * over / (1.0 - KNEE));
  return clamp(c * (compressed / max(l, 1e-4)), 0.0, 1.0);
}`;
