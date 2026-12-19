// Dehaze with the Dark Channel Prior (He, Sun & Tang, 2009).
//
// Haze model: what the camera sees is I = J·t + A·(1 − t), where J is the clear scene,
// A the "airlight" (the colour of the fog) and t how much scene light gets through.
// The prior: in clear outdoor images almost every patch has some pixel that is very dark in at
// least one colour channel. Fog lifts those dark pixels towards A, so the patch's darkest value
// (its "dark channel") measures the fog: t = 1 − w · dark(I / A). Then solve for J.

// Pass 1 (quarter size): darkest colour channel, then darkest along a row of the patch.
// Two values: of I / A (for transmission) and of I itself (to find the airlight).
const DARK_ROWS = `
uniform sampler2D u_image;
uniform vec3 u_airlight;
uniform vec2 u_step;
uniform float u_radius;
float darkest(vec3 c) { return min(c.r, min(c.g, c.b)); }
void main() {
  vec2 dark = vec2(1.0);
  int r = int(u_radius);
  for (int i = -r; i <= r; i++) {
    vec3 c = texture(u_image, v_uv + float(i) * u_step).rgb;
    dark = min(dark, vec2(darkest(c / u_airlight), darkest(c)));
  }
  outColor = vec4(dark, 0.0, 1.0);
}`;

// Pass 2: darkest along the patch's column. Rows then columns = a square patch in 2r+2r taps
// instead of (2r+1)² taps.
const DARK_COLUMNS = `
uniform sampler2D u_image;
uniform vec2 u_step;
uniform float u_radius;
void main() {
  vec2 dark = vec2(1.0);
  int r = int(u_radius);
  for (int i = -r; i <= r; i++) dark = min(dark, texture(u_image, v_uv + float(i) * u_step).rg);
  outColor = vec4(dark, 0.0, 1.0);
}`;

// Passes 3 and 4: Gaussian blur of the dark channel, along rows then columns. The min-filter
// leaves blocky patch edges; blurring them (and the bilinear upsampling in pass 5) turns hard
// halos around objects into soft ones.
const BLUR = `
uniform sampler2D u_image;
uniform vec2 u_step;
uniform float u_radius;
void main() {
  float sigma = u_radius / 2.0;
  float sum = 0.0;
  float total = 0.0;
  int r = int(u_radius);
  for (int i = -r; i <= r; i++) {
    float weight = exp(-float(i * i) / (2.0 * sigma * sigma));
    sum += weight * texture(u_image, v_uv + float(i) * u_step).r;
    total += weight;
  }
  outColor = vec4(sum / total, 0.0, 0.0, 1.0);
}`;

// Pass 5 (full size): solve the haze model for the clear scene J.
const RECOVER = `
uniform sampler2D u_image;
uniform sampler2D u_dark;
uniform vec3 u_airlight;
uniform float u_amount;
uniform float u_lift;
void main() {
  vec3 hazy = texture(u_image, v_uv).rgb;
  float t = max(1.0 - u_amount * texture(u_dark, v_uv).r, 0.1); // 0.1: don't amplify noise without limit
  vec3 clear = (hazy - u_airlight) / t + u_airlight;
  outColor = vec4(pow(clamp(clear, 0.0, 1.0), vec3(u_lift)), 1.0); // u_lift < 1 brightens mid-tones
}`;

// Every ~0.5 s: a tiny grid of (colour, dark channel of I) samples, read back to find the airlight.
const SAMPLE = `
uniform sampler2D u_image;
uniform sampler2D u_dark;
void main() {
  outColor = vec4(texture(u_image, v_uv).rgb, texture(u_dark, v_uv).g);
}`;

const SAMPLE_EVERY_MS = 500;
const SMOOTHING = 0.3; // each new estimate moves A 30% of the way: a change settles in ~3 s

export default {
  id: 'dehaze',
  name: 'Dehaze',
  description: 'Removes haze to bring back contrast and colour.',
  defaultStrength: 0.7,
  create(gpu) {
    const quarter = (w, h) => [w / 4, h / 4];
    const a = gpu.target(quarter); // two quarter-size targets, used in turn (ping-pong)
    const b = gpu.target(quarter);
    const samples = gpu.target((w, h) => [64, (64 * h) / w]);
    const output = gpu.target((w, h) => [w, h]);
    const reader = gpu.reader(samples);
    const darkRows = gpu.program(DARK_ROWS);
    const darkColumns = gpu.program(DARK_COLUMNS);
    const blur = gpu.program(BLUR);
    const recover = gpu.program(RECOVER);
    const sample = gpu.program(SAMPLE);

    const airlight = [1, 1, 1];
    const estimate = [0, 0, 0];
    let hasAirlight = false;
    let lastSample = -Infinity;

    function updateAirlight(frame, now) {
      const pixels = reader.poll();
      if (pixels) {
        estimateAirlight(pixels, estimate);
        for (let i = 0; i < 3; i++) {
          airlight[i] = hasAirlight ? airlight[i] + (estimate[i] - airlight[i]) * SMOOTHING : estimate[i];
        }
        hasAirlight = true;
      }
      if (now - lastSample >= SAMPLE_EVERY_MS) {
        gpu.draw(sample, samples, { u_image: frame, u_dark: b.texture });
        reader.request();
        lastSample = now;
      }
    }

    return {
      render(frame, { strength, now }) {
        // Patch about 4% of the image's short side; blur twice as wide as the patch.
        const radius = Math.max(1, Math.round(Math.min(a.width, a.height) * 0.02));
        const amount = 0.6 + 0.35 * strength; // w in the paper
        gpu.draw(darkRows, a, { u_image: frame, u_airlight: airlight, u_step: [1 / a.width, 0], u_radius: radius });
        gpu.draw(darkColumns, b, { u_image: a.texture, u_step: [0, 1 / b.height], u_radius: radius });
        updateAirlight(frame, now); // needs the unblurred dark channel in b
        gpu.draw(blur, a, { u_image: b.texture, u_step: [1 / a.width, 0], u_radius: 2 * radius });
        gpu.draw(blur, b, { u_image: a.texture, u_step: [0, 1 / b.height], u_radius: 2 * radius });
        gpu.draw(recover, output, {
          u_image: frame,
          u_dark: b.texture,
          u_airlight: airlight,
          u_amount: amount,
          u_lift: 1 - 0.2 * strength,
        });
        return output.texture;
      },
    };
  },
};

const histogram = new Uint32Array(256);

// Airlight = average colour of the haziest 1% of samples (highest dark channel, in alpha).
// A histogram finds that threshold without sorting. Writes [r, g, b] (0..1) into `out`.
export function estimateAirlight(pixels, out) {
  const count = pixels.length / 4;
  histogram.fill(0);
  for (let i = 3; i < pixels.length; i += 4) histogram[pixels[i]]++;

  const wanted = Math.max(1, Math.round(count * 0.01));
  let threshold = 255;
  let kept = histogram[255];
  while (kept < wanted && threshold > 0) kept += histogram[--threshold];

  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < threshold) continue;
    r += pixels[i];
    g += pixels[i + 1];
    b += pixels[i + 2];
    n++;
  }
  // Never near 0: a black frame (covered lens) would make the shaders divide by zero.
  out[0] = Math.max(0.05, r / n / 255);
  out[1] = Math.max(0.05, g / n / 255);
  out[2] = Math.max(0.05, b / n / 255);
}
