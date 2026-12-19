// CLAHE (Contrast Limited Adaptive Histogram Equalization), the CPU half: one brightness lookup
// table per tile of a small luminance frame. filters/clarity.js applies the tables on the GPU.
//
// Equalizing a tile spreads its brightness values over the full range: a foggy tile that only
// uses greys 150..190 gets stretched towards 0..255. The clip limit caps how far: no brightness
// range is stretched more than clipFactor + 1 times, so flat areas (sky, road) don't turn into
// amplified noise.

export const TILES = 8; // the frame is split into 8 x 8 tiles

const histogram = new Float32Array(256);

// pixels: RGBA bytes with brightness in R, rows top-down; width and height at least TILES.
// Writes TILES² tables of 256 values (0..1) into `out`: tile by tile, left to right, top to bottom.
export function buildLuts(pixels, width, height, clipFactor, out) {
  for (let ty = 0; ty < TILES; ty++) {
    const y0 = Math.floor((ty * height) / TILES);
    const y1 = Math.floor(((ty + 1) * height) / TILES);
    for (let tx = 0; tx < TILES; tx++) {
      const x0 = Math.floor((tx * width) / TILES);
      const x1 = Math.floor(((tx + 1) * width) / TILES);
      histogram.fill(0);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) histogram[pixels[(y * width + x) * 4]]++;
      }
      const count = (x1 - x0) * (y1 - y0);

      // Clip: no bin may hold more than clipFactor times the average; what is cut off is
      // shared out evenly over all bins. A table's slope is its bin's height, so the stretch is
      // at most clipFactor + 1 (cap plus share). clipFactor 0 shares everything evenly: no change.
      const limit = (clipFactor * count) / 256;
      let excess = 0;
      for (let i = 0; i < 256; i++) {
        if (histogram[i] > limit) {
          excess += histogram[i] - limit;
          histogram[i] = limit;
        }
      }
      const share = excess / 256;

      // Equalize: the table is the running total, so each brightness maps to the fraction of
      // the tile that is no brighter than it.
      const offset = (ty * TILES + tx) * 256;
      let total = 0;
      for (let i = 0; i < 256; i++) {
        total += histogram[i] + share;
        out[offset + i] = total / count;
      }
    }
  }
}
