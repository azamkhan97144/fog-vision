import { createAdaptiveResolution } from './adaptiveResolution.js';

// One triangle that covers the whole target, so no vertex buffer is needed.
const VERTEX_SHADER = `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; // (0,0) (2,0) (0,2)
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// Frames are uploaded top row first, so in every texture the image's top is at v = 0.
// Passes keep that order (and CPU read-backs get rows top-down); only this last pass,
// which draws to the screen, flips it.
const OUTPUT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D u_image;
in vec2 v_uv;
out vec4 outColor;
void main() {
  outColor = vec4(texture(u_image, vec2(v_uv.x, 1.0 - v_uv.y)).rgb, 1.0);
}`;

// Returns null if WebGL2 is unavailable.
export function createRenderer(canvas, { onStats }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;

  const adaptive = createAdaptiveResolution();
  let outputProgram = null;
  let sourceTexture = null;
  let sourceWidth = 0;
  let sourceHeight = 0;
  let source = null; // the <video> or <img> being processed
  let filter = null;
  let cancelFrame = null;
  let lastPresented = null;

  function setup() {
    outputProgram = createProgram(gl, OUTPUT_SHADER);
    sourceTexture = null;
    sourceWidth = sourceHeight = 0;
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

  function setFilter(nextFilter) {
    filter = nextFilter;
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
    if (draw()) {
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

  function draw() {
    if (!uploadSource()) return false;

    const { width, height } = processingSize();
    // The canvas is the processing size; CSS scales it to the screen for free.
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const output = filter.render(sourceTexture);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(outputProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, output);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
  return { setSource, setFilter };
}

function createProgram(gl, fragmentSource) {
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(`Shader failed to compile: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // freed together with the program
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Shader program failed to link: ${gl.getProgramInfoLog(program)}`);
  }
  return program;
}
