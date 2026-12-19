// Chooses the processing resolution from the measured frame rate.
// Each level is the short side of the processed image: 720p, 540p, 360p.

const LEVELS = [720, 540, 360];
const MIN_FPS = 24;
const WINDOW_MS = 1000; // frame rate is measured over 1-second windows
const SLOW_WINDOWS = 2; // about 2 s below MIN_FPS before stepping down
const RETRY_MS = 10_000; // time without slowness at a lower level before trying one step up
const MAX_RETRY_MS = 160_000;

export function createAdaptiveResolution() {
  let level = 0;
  let fps = 0;
  let windowStart = null;
  let frames = 0;
  let dropped = 0;
  let slowWindows = 0;
  let calmSince = 0;
  let lastStepUp = -Infinity;
  let retryMs = RETRY_MS;

  // Starts measuring afresh, e.g. after the source changed or the page was hidden,
  // so a pause is not mistaken for slow rendering.
  function reset() {
    windowStart = null;
    slowWindows = 0;
  }

  // Also forgets the level and retry delay learned so far, e.g. when the workload changes.
  function resetAll() {
    reset();
    level = 0;
    lastStepUp = -Infinity;
    retryMs = RETRY_MS;
  }

  // Call once per drawn frame. droppedFrames: frames the source produced that were never drawn,
  // or null where the browser cannot tell (requestAnimationFrame, still images).
  // Returns true when a measuring window has ended, so fps (and maybe resolution) changed.
  function frame(now, droppedFrames) {
    if (windowStart === null) {
      windowStart = now;
      calmSince = now;
      frames = 0;
      dropped = droppedFrames === null ? null : 0;
      return false;
    }
    frames++;
    if (dropped !== null) dropped += droppedFrames;
    const elapsed = now - windowStart;
    if (elapsed < WINDOW_MS) return false;

    fps = (frames * 1000) / elapsed;
    // Only slow if the renderer is the bottleneck. A camera that delivers 15 fps in the dark,
    // with every frame drawn, gets no faster at a lower resolution; it only loses detail.
    const behind = dropped === null || dropped > frames * 0.1;
    const slow = fps < MIN_FPS && behind;
    windowStart = now;
    frames = 0;
    if (dropped !== null) dropped = 0;

    if (slow) {
      slowWindows++;
      calmSince = now;
    } else {
      slowWindows = 0;
    }

    if (slowWindows >= SLOW_WINDOWS && level < LEVELS.length - 1) {
      // Slow again soon after stepping up: that level is too heavy, so wait longer next time.
      if (now - lastStepUp < retryMs) retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
      level++;
      slowWindows = 0;
    } else if (level > 0 && now - calmSince >= retryMs) {
      // FPS cannot show spare capacity while the camera limits it, so headroom is
      // judged by trying: no slowness for retryMs means it is worth one step up.
      level--;
      lastStepUp = now;
      calmSince = now;
    }
    return true;
  }

  return {
    frame,
    reset,
    resetAll,
    get fps() { return fps; },
    get resolution() { return LEVELS[level]; },
  };
}
