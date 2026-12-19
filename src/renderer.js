import { createAdaptiveResolution } from './adaptiveResolution.js';
import { createGpu } from './gpu.js';

// The last pass, drawn to the screen: the global Sharpness and Brightness, after any mode, and
// split view (left of the divider, the unprocessed frame).
// Frames are uploaded top row first, so in every texture the image's top is at v = 0.
// Passes keep that order (and CPU read-backs get rows top-down); only this pass flips it.
const OUTPUT_SHADER = `
uniform sampler2D u_image;
uniform vec2 u_texel;      // one pixel, in texture coordinates
uniform float u_sharpness; // 0 = off
uniform float u_gamma;     // 1 = unchanged, < 1 brighter, > 1 darker
uniform sampler2D u_source; // the unprocessed frame
uniform float u_split;     // divider position across the picture, 0..1; below 0 = no split
void main() {
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  if (v_uv.x < u_split) {
    outColor = vec4(texture(u_source, uv).rgb, 1.0);
    return;
  }
  vec3 c = texture(u_image, uv).rgb;
  // Unsharp mask: add back the difference from a blurred copy, which is the fine detail.
  // Each tap sits between 4 pixels, so bilinear filtering averages them for free:
  // 4 taps give a 3x3 blur (weights 1-2-1) instead of 9.
  // Both steps are skipped at their defaults, so they cost nothing unless used (every pixel
  // takes the same branch, which is cheap on GPUs).
  if (u_sharpness > 0.0) {
    vec2 d = 0.5 * u_texel;
    vec3 blur = 0.25 * (texture(u_image, uv + vec2(-d.x, -d.y)).rgb + texture(u_image, uv + vec2(d.x, -d.y)).rgb
                      + texture(u_image, uv + vec2(-d.x, d.y)).rgb + texture(u_image, uv + d).rgb);
    c = clamp(c + u_sharpness * (c - blur), 0.0, 1.0);
  }
  // Brightness as a gamma curve: mid-tones move, black and white stay put. Adding light would
  // grey out the blacks (less contrast, the opposite of the goal); scaling would clip bright fog.
  if (u_gamma != 1.0) c = pow(c, vec3(u_gamma));
  outColor = vec4(c, 1.0);
}`;

// Returns null if WebGL2 is unavailable. Throws if a shader fails on this GPU.
// onResize(): the picture's size changed (new source, or a new processing resolution).
export function createRenderer(canvas, { filters, onStats, onResize }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;

  const adaptive = createAdaptiveResolution();
  const params = { strength: 0, now: 0 }; // handed to the filter every frame
  let brightness = 0; // -1..1
  let sharpness = 0; // 0..1
  let split = -1; // divider position 0..1, or -1 for no split
  let snapshotRequest = null; // resolve() of a pending snapshot()
  let gpu = null;
  let outputProgram = null;
  let instances = null; // filter -> its programs and targets, built once by filter.create(gpu)
  let sourceTexture = null;
  let sourceWidth = 0;
  let sourceHeight = 0;
  let processedWidth = 0; // size the canvas and targets were last sized for
  let processedHeight = 0;
  let source = null; // the <video> or <img> being processed
  let filter = filters[0];
  let cancelFrame = null;
  let lastPresented = null;

  // Builds every GL object. Runs at start and again after a lost context is restored.
  // All filters are built up front, so a shader this GPU rejects fails here, not mid-drive.
  function setup() {
    gpu = createGpu(gl);
    outputProgram = gpu.program(OUTPUT_SHADER);
    instances = new Map(filters.map((f) => [f, f.create(gpu)]));
    sourceTexture = null;
    sourceWidth = sourceHeight = 0;
    processedWidth = processedHeight = 0;
  }

  function setSource(element) {
    cancelFrame?.();
    cancelFrame = null;
    source = element;
    sourceWidth = sourceHeight = 0; // allocate a texture for the new source on its first frame
    lastPresented = null;
    adaptive.reset();
    canvas.hidden = !element;
    if (element) scheduleFrame();
  }

  // Each mode costs differently, so resolution is re-measured from the top.
  function setFilter(nextFilter) {
    filter = nextFilter;
    adaptive.resetAll();
  }

  function setStrength(value) {
    params.strength = value;
  }

  function setBrightness(value) {
    brightness = value;
  }

  function setSharpness(value) {
    sharpness = value;
  }

  // position 0..1 across the picture, or null to turn split view off.
  function setSplit(position) {
    split = position ?? -1;
  }

  // Resolves with a PNG of the next frame drawn, exactly as shown (processed, adjusted, split).
  function snapshot() {
    return new Promise((resolve) => {
      snapshotRequest = resolve;
    });
  }

  // requestVideoFrameCallback runs once per new video frame: no wasted redraws of the same
  // frame, and it reports frames we missed. Still images and older browsers use rAF.
  function scheduleFrame() {
    const element = source;
    if (element instanceof HTMLVideoElement && element.requestVideoFrameCallback) {
      const id = element.requestVideoFrameCallback(onFrame);
      cancelFrame = () => element.cancelVideoFrameCallback(id);
    } else {
      const id = requestAnimationFrame(onFrame);
      cancelFrame = () => cancelAnimationFrame(id);
    }
  }

  function onFrame(now, metadata) {
    cancelFrame = null;
    if (gl.isContextLost()) return; // the "restored" handler starts the loop again
    if (draw(now)) {
      let dropped = null;
      if (metadata?.presentedFrames !== undefined) {
        // presentedFrames counts every frame the video produced; a gap means frames we never drew.
        dropped = lastPresented === null ? 0 : Math.max(0, metadata.presentedFrames - lastPresented - 1);
        lastPresented = metadata.presentedFrames;
      }
      if (adaptive.frame(now, dropped)) {
        const { width, height } = processingSize(); // the level may just have changed
        onStats({ fps: adaptive.fps, resolution: Math.min(width, height) });
      }
    }
    scheduleFrame();
  }

  function draw(now) {
    if (!uploadSource()) return false;

    const { width, height } = processingSize();
    // The canvas is the processing size; CSS scales it to the screen for free.
    if (width !== processedWidth || height !== processedHeight) {
      canvas.width = processedWidth = width;
      canvas.height = processedHeight = height;
      gpu.resize(width, height);
      onResize();
    }

    params.now = now;
    const output = instances.get(filter).render(sourceTexture, params);
    // Original stays untouched, so it remains an honest comparison.
    const adjust = !filter.unprocessed;
    gpu.draw(outputProgram, null, {
      u_image: output,
      u_texel: [1 / width, 1 / height],
      u_sharpness: adjust ? 2 * sharpness : 0,
      u_gamma: adjust ? 2 ** -brightness : 1, // 0.5 (brightest) .. 2 (darkest)
      u_source: sourceTexture,
      u_split: split,
    });
    if (snapshotRequest) {
      // Read now, in the same task as the draw: once the browser shows the frame, a WebGL
      // canvas's pixels are gone (keeping them would cost every frame: preserveDrawingBuffer).
      canvas.toBlob(snapshotRequest, 'image/png');
      snapshotRequest = null;
    }
    return true;
  }

  // The source size scaled down so its short side fits the current level (never scaled up).
  function processingSize() {
    const scale = Math.min(1, adaptive.resolution / Math.min(sourceWidth, sourceHeight));
    return { width: Math.round(sourceWidth * scale), height: Math.round(sourceHeight * scale) };
  }

  // Copies the current frame into sourceTexture. Returns false if there is no frame yet.
  function uploadSource() {
    const isVideo = source instanceof HTMLVideoElement;
    const width = isVideo ? source.videoWidth : source.naturalWidth;
    const height = isVideo ? source.videoHeight : source.naturalHeight;
    if (!width || !height) return false;

    const sizeChanged = width !== sourceWidth || height !== sourceHeight;
    if (!sizeChanged && !isVideo) return true; // a still image is uploaded once

    gl.activeTexture(gl.TEXTURE0);
    if (sizeChanged) {
      // Fixed-size storage, re-created only when the source size changes (new camera, rotation, file).
      gl.deleteTexture(sourceTexture);
      sourceTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, sourceTexture);
      // Photos can be far larger than the processing size; mipmaps stop them aliasing when shrunk.
      const levels = isVideo ? 1 : Math.floor(Math.log2(Math.max(width, height))) + 1;
      gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, width, height);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, isVideo ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      sourceWidth = width;
      sourceHeight = height;
    } else {
      gl.bindTexture(gl.TEXTURE_2D, sourceTexture);
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (!isVideo) gl.generateMipmap(gl.TEXTURE_2D);
    return true;
  }

  // Phones can drop the GPU context (e.g. under memory pressure). preventDefault() asks the
  // browser to restore it; then every GL object is rebuilt.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    cancelFrame?.();
    cancelFrame = null;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    setup();
    if (source) scheduleFrame();
  });
  // Frames stop while the page is hidden; that gap must not count as slow rendering.
  document.addEventListener('visibilitychange', () => adaptive.reset());

  setup();
  return { setSource, setFilter, setStrength, setBrightness, setSharpness, setSplit, snapshot };
}
