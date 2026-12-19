// A small WebGL2 toolkit shared by the renderer and the filters: shader programs, render
// targets, full-screen passes and read-back that does not stall the GPU.

// One triangle that covers the whole target, so no vertex buffer is needed.
const VERTEX_SHADER = `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; // (0,0) (2,0) (0,2)
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// Put in front of every fragment shader, so filters only write their uniforms and main().
const FRAGMENT_HEADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); } // perceived brightness (Rec. 709)
`;

export function createGpu(gl) {
  const targets = [];
  let width = 0; // processing size that targets are sized from
  let height = 0;

  function program(fragmentSource) {
    const handle = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, FRAGMENT_HEADER + fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`Shader failed to compile: ${gl.getShaderInfoLog(shader)}`);
      }
      gl.attachShader(handle, shader);
      gl.deleteShader(shader); // freed together with the program
    }
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      throw new Error(`Shader program failed to link: ${gl.getProgramInfoLog(handle)}`);
    }
    const locations = new Map();
    return {
      handle,
      location(name) {
        if (!locations.has(name)) locations.set(name, gl.getUniformLocation(handle, name));
        return locations.get(name);
      },
    };
  }

  // A texture to draw into. sizeOf(width, height) gives its size from the processing size,
  // e.g. (w, h) => [w / 4, h / 4]; it is re-sized only when the processing size changes.
  function target(sizeOf) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); // smooth when upsampled
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const created = { texture, framebuffer: gl.createFramebuffer(), width: 0, height: 0, sizeOf };
    targets.push(created);
    if (width) fit(created);
    return created;
  }

  function resize(newWidth, newHeight) {
    width = newWidth;
    height = newHeight;
    for (const t of targets) fit(t);
  }

  function fit(t) {
    const [w, h] = t.sizeOf(width, height).map((n) => Math.max(1, Math.round(n)));
    if (w === t.width && h === t.height) return;
    gl.bindTexture(gl.TEXTURE_2D, t.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
    t.width = w;
    t.height = h;
  }

  // Runs a fragment shader over the whole of `into` (a target, or null for the canvas).
  // uniforms: { name: number | [x, y(, z, w)] | WebGLTexture }.
  function draw(prog, into, uniforms) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, into ? into.framebuffer : null);
    gl.viewport(0, 0, into ? into.width : gl.drawingBufferWidth, into ? into.height : gl.drawingBufferHeight);
    gl.useProgram(prog.handle);
    let unit = 0;
    for (const name in uniforms) {
      const value = uniforms[name];
      const location = prog.location(name);
      if (value instanceof WebGLTexture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value);
        gl.uniform1i(location, unit++);
      } else if (typeof value === 'number') {
        gl.uniform1f(location, value);
      } else if (value.length === 2) {
        gl.uniform2fv(location, value);
      } else if (value.length === 3) {
        gl.uniform3fv(location, value);
      } else {
        gl.uniform4fv(location, value);
      }
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // A texture filled from the CPU: one byte per texel (R8), e.g. lookup tables.
  function dataTexture(texWidth, texHeight) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, texWidth, texHeight);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return {
      texture,
      upload(bytes) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, texWidth, texHeight, gl.RED, gl.UNSIGNED_BYTE, bytes);
      },
    };
  }

  // Reads a (small) target back to the CPU without waiting for the GPU: request() queues a copy
  // into a GPU buffer; a later poll() returns { pixels (RGBA, rows top-down), width, height }
  // once it is done. A plain readPixels would block until every queued pass had finished.
  function reader(source) {
    const buffer = gl.createBuffer();
    let fence = null;
    const result = { pixels: new Uint8Array(0), width: 0, height: 0 };
    return {
      get busy() { return fence !== null; },
      request() {
        if (fence) return; // the previous copy is still in flight
        const size = source.width * source.height * 4;
        if (result.pixels.length !== size) result.pixels = new Uint8Array(size);
        result.width = source.width;
        result.height = source.height;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
        // Fresh storage each time tells the driver the old contents are done with (Chrome
        // otherwise warns that it had to throw away its copy of them).
        gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_READ);
        gl.bindFramebuffer(gl.FRAMEBUFFER, source.framebuffer);
        gl.readPixels(0, 0, source.width, source.height, gl.RGBA, gl.UNSIGNED_BYTE, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      },
      poll() {
        if (!fence || gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return null;
        gl.deleteSync(fence);
        fence = null;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, result.pixels);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        return result;
      },
    };
  }

  // Every `everyMs`, draws `prog` into a small target and reads it back. Call update() every
  // frame: it returns the latest finished read ({ pixels, width, height }) once, otherwise null.
  function sampler(prog, sizeOf, everyMs) {
    const small = target(sizeOf);
    const read = reader(small);
    let last = -Infinity;
    return {
      update(uniforms, now) {
        const result = read.poll();
        if (now - last >= everyMs && !read.busy) {
          draw(prog, small, uniforms);
          read.request();
          last = now;
        }
        return result;
      },
    };
  }

  return { program, target, resize, draw, dataTexture, sampler };
}
