const histogram = new Uint32Array(256);

// The brightness (0..1) that `fraction` of the samples are darker than, e.g. 0.5 = the median.
// pixels: RGBA bytes with the brightness in R. A histogram finds it without sorting.
export function percentile(pixels, fraction) {
  histogram.fill(0);
  for (let i = 0; i < pixels.length; i += 4) histogram[pixels[i]]++;
  const rank = (pixels.length / 4) * fraction;
  let total = 0;
  for (let value = 0; value < 256; value++) {
    total += histogram[value];
    if (total > rank) return value / 255;
  }
  return 1;
}
