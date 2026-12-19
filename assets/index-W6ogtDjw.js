(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();function e(e){return[{facingMode:{ideal:e},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},{facingMode:{ideal:e}},!0]}async function t(t){let n;for(let r of e(t))try{return await navigator.mediaDevices.getUserMedia({audio:!1,video:r})}catch(e){if(e.name!==`OverconstrainedError`)throw e;n=e}throw n}function n(e){for(let t of e.getTracks())t.stop()}var r=`Then tap Start camera again.`,i=`You can still test the app with a video or image file.`,a={title:`Camera permission is blocked`,help:[`FogVision needs the camera to show the enhanced view. To allow it:`,`• Android Chrome: tap the icon left of the address bar → Permissions → Camera → Allow.`,`• iPhone Safari: tap aA in the address bar → Website Settings → Camera → Allow.`,`• Desktop: click the camera or lock icon in the address bar.`,`${r} If it is still blocked, check your phone's or computer's privacy settings for the browser.`].join(`
`)},o={title:`No camera found`,help:`Connect a camera, or use a device that has one. ${i}`},s={title:`The camera is in use`,help:`Another app or browser tab is using the camera. Close it (video calls, other camera apps). ${r}`},c={title:`Camera not supported`,help:`This browser cannot use the camera. Try a recent Chrome, Safari, Edge or Firefox. ${i}`},l={NotAllowedError:a,SecurityError:a,NotFoundError:o,OverconstrainedError:o,NotReadableError:s,AbortError:s,UnsupportedError:c,NotSupportedError:c,InsecureContextError:{title:`This page needs HTTPS`,help:`Browsers only allow the camera on secure pages. Open the app from an https:// address (or localhost). ${i}`},CameraEndedError:{title:`The camera stopped`,help:`It may have been disconnected or taken by another app. ${r}`},FileError:{title:`Could not open that file`,help:`Pick a video (MP4 or WebM) or an image (JPG or PNG) that this browser can play.`}},u=[720,540,360],d=24,f=1e3,p=2,m=1e4,h=16e4;function g(){let e=0,t=0,n=null,r=0,i=0,a=0,o=0,s=-1/0,c=m;function l(){n=null,a=0}return{frame:function(l,m){if(n===null)return n=l,o=l,r=0,i=m===null?null:0,!1;r++,i!==null&&(i+=m);let g=l-n;if(g<f)return!1;t=r*1e3/g;let _=i===null||i>r*.1,v=t<d&&_;return n=l,r=0,i!==null&&(i=0),v?(a++,o=l):a=0,a>=p&&e<u.length-1?(l-s<c&&(c=Math.min(c*2,h)),e++,a=0):e>0&&l-o>=c&&(e--,s=l,o=l),!0},reset:l,resetAll:function(){l(),e=0,s=-1/0,c=m},get fps(){return t},get resolution(){return u[e]}}}var _=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; // (0,0) (2,0) (0,2)
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,v=`#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); } // perceived brightness (Rec. 709)
`;function ee(e){let t=[],n=0,r=0;function i(r){let i=e.createTexture();e.bindTexture(e.TEXTURE_2D,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let o={texture:i,framebuffer:e.createFramebuffer(),width:0,height:0,sizeOf:r};return t.push(o),n&&a(o),o}function a(t){let[i,a]=t.sizeOf(n,r).map(e=>Math.max(1,Math.round(e)));(i!==t.width||a!==t.height)&&(e.bindTexture(e.TEXTURE_2D,t.texture),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,i,a,0,e.RGBA,e.UNSIGNED_BYTE,null),e.bindFramebuffer(e.FRAMEBUFFER,t.framebuffer),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.texture,0),t.width=i,t.height=a)}function o(t,n,r){e.bindFramebuffer(e.FRAMEBUFFER,n?n.framebuffer:null),e.viewport(0,0,n?n.width:e.drawingBufferWidth,n?n.height:e.drawingBufferHeight),e.useProgram(t.handle);let i=0;for(let n in r){let a=r[n],o=t.location(n);a instanceof WebGLTexture?(e.activeTexture(e.TEXTURE0+i),e.bindTexture(e.TEXTURE_2D,a),e.uniform1i(o,i++)):typeof a==`number`?e.uniform1f(o,a):a.length===2?e.uniform2fv(o,a):a.length===3?e.uniform3fv(o,a):e.uniform4fv(o,a)}e.drawArrays(e.TRIANGLES,0,3)}function s(t){let n=e.createBuffer(),r=null,i={pixels:new Uint8Array,width:0,height:0};return{get busy(){return r!==null},request(){if(r)return;let a=t.width*t.height*4;i.pixels.length!==a&&(i.pixels=new Uint8Array(a)),i.width=t.width,i.height=t.height,e.bindBuffer(e.PIXEL_PACK_BUFFER,n),e.bufferData(e.PIXEL_PACK_BUFFER,a,e.STREAM_READ),e.bindFramebuffer(e.FRAMEBUFFER,t.framebuffer),e.readPixels(0,0,t.width,t.height,e.RGBA,e.UNSIGNED_BYTE,0),e.bindBuffer(e.PIXEL_PACK_BUFFER,null),r=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0)},poll(){return!r||e.getSyncParameter(r,e.SYNC_STATUS)!==e.SIGNALED?null:(e.deleteSync(r),r=null,e.bindBuffer(e.PIXEL_PACK_BUFFER,n),e.getBufferSubData(e.PIXEL_PACK_BUFFER,0,i.pixels),e.bindBuffer(e.PIXEL_PACK_BUFFER,null),i)}}}return{program:function(t){let n=e.createProgram();for(let[r,i]of[[e.VERTEX_SHADER,_],[e.FRAGMENT_SHADER,v+t]]){let t=e.createShader(r);if(e.shaderSource(t,i),e.compileShader(t),!e.getShaderParameter(t,e.COMPILE_STATUS))throw Error(`Shader failed to compile: ${e.getShaderInfoLog(t)}`);e.attachShader(n,t),e.deleteShader(t)}if(e.linkProgram(n),!e.getProgramParameter(n,e.LINK_STATUS))throw Error(`Shader program failed to link: ${e.getProgramInfoLog(n)}`);let r=new Map;return{handle:n,location(t){return r.has(t)||r.set(t,e.getUniformLocation(n,t)),r.get(t)}}},target:i,resize:function(e,i){n=e,r=i;for(let e of t)a(e)},draw:o,dataTexture:function(t,n){let r=e.createTexture();return e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,1,e.R8,t,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),{texture:r,upload(i){e.bindTexture(e.TEXTURE_2D,r),e.texSubImage2D(e.TEXTURE_2D,0,0,0,t,n,e.RED,e.UNSIGNED_BYTE,i)}}},sampler:function(e,t,n){let r=i(t),a=s(r),c=-1/0;return{update(t,i){let s=a.poll();return i-c>=n&&!a.busy&&(o(e,r,t),a.request(),c=i),s}}}}}var te=`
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
}`;function y(e,{filters:t,onStats:n,onResize:r}){let i=e.getContext(`webgl2`,{alpha:!1,antialias:!1,depth:!1,stencil:!1});if(!i)return null;let a=g(),o={strength:0,now:0},s=0,c=0,l=-1,u=null,d=null,f=null,p=null,m=null,h=0,_=0,v=0,y=0,b=null,x=t[0],S=null,C=null;function w(){d=ee(i),f=d.program(te),p=new Map(t.map(e=>[e,e.create(d)])),m=null,h=_=0,v=y=0}function T(){let e=b;if(e instanceof HTMLVideoElement&&e.requestVideoFrameCallback){let t=e.requestVideoFrameCallback(E);S=()=>e.cancelVideoFrameCallback(t)}else{let e=requestAnimationFrame(E);S=()=>cancelAnimationFrame(e)}}function E(e,t){if(S=null,!i.isContextLost()){if(ne(e)){let r=null;if(t?.presentedFrames!==void 0&&(r=C===null?0:Math.max(0,t.presentedFrames-C-1),C=t.presentedFrames),a.frame(e,r)){let{width:e,height:t}=D();n({fps:a.fps,resolution:Math.min(e,t)})}}T()}}function ne(t){if(!re())return!1;let{width:n,height:i}=D();(n!==v||i!==y)&&(e.width=v=n,e.height=y=i,d.resize(n,i),r()),o.now=t;let a=p.get(x).render(m,o),h=!x.unprocessed;return d.draw(f,null,{u_image:a,u_texel:[1/n,1/i],u_sharpness:h?2*c:0,u_gamma:h?2**-s:1,u_source:m,u_split:l}),u&&=(e.toBlob(u,`image/png`),null),!0}function D(){let e=Math.min(1,a.resolution/Math.min(h,_));return{width:Math.round(h*e),height:Math.round(_*e)}}function re(){let e=b instanceof HTMLVideoElement,t=e?b.videoWidth:b.naturalWidth,n=e?b.videoHeight:b.naturalHeight;if(!t||!n)return!1;let r=t!==h||n!==_;if(!r&&!e)return!0;if(i.activeTexture(i.TEXTURE0),r){i.deleteTexture(m),m=i.createTexture(),i.bindTexture(i.TEXTURE_2D,m);let r=e?1:Math.floor(Math.log2(Math.max(t,n)))+1;i.texStorage2D(i.TEXTURE_2D,r,i.RGBA8,t,n),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,e?i.LINEAR:i.LINEAR_MIPMAP_LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),h=t,_=n}else i.bindTexture(i.TEXTURE_2D,m);return i.texSubImage2D(i.TEXTURE_2D,0,0,0,i.RGBA,i.UNSIGNED_BYTE,b),e||i.generateMipmap(i.TEXTURE_2D),!0}return e.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),S?.(),S=null}),e.addEventListener(`webglcontextrestored`,()=>{w(),b&&T()}),document.addEventListener(`visibilitychange`,()=>a.reset()),w(),{setSource:function(t){S?.(),S=null,b=t,h=_=0,C=null,a.reset(),e.hidden=!t,t&&T()},setFilter:function(e){x=e,a.resetAll()},setStrength:function(e){o.strength=e},setBrightness:function(e){s=e},setSharpness:function(e){c=e},setSplit:function(e){l=e??-1},snapshot:function(){return new Promise(e=>{u=e})}}}var b={id:`original`,name:`Original`,description:`No processing, for comparison.`,unprocessed:!0,create:()=>({render:e=>e})},x=`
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
}`,S=`
uniform sampler2D u_image;
uniform vec2 u_step;
uniform float u_radius;
void main() {
  vec2 dark = vec2(1.0);
  int r = int(u_radius);
  for (int i = -r; i <= r; i++) dark = min(dark, texture(u_image, v_uv + float(i) * u_step).rg);
  outColor = vec4(dark, 0.0, 1.0);
}`,C=`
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
}`,w=`
uniform sampler2D u_image;
uniform sampler2D u_previous;
uniform float u_keep;
void main() {
  outColor = vec4(mix(texture(u_image, v_uv).r, texture(u_previous, v_uv).r, u_keep), 0.0, 0.0, 1.0);
}`,T=`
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
}`,E=`
uniform sampler2D u_image;
uniform sampler2D u_dark;
void main() {
  outColor = vec4(texture(u_image, v_uv).rgb, texture(u_dark, v_uv).g);
}`,ne=500,D=.3,re=.6,O={id:`dehaze`,name:`Dehaze`,description:`Removes haze to bring back contrast and colour.`,defaultStrength:.7,create(e){let t=ae(e);return{render:(e,{strength:n,now:r})=>t.render(e,n,r)}}},ie=new WeakMap;function ae(e){return ie.has(e)||ie.set(e,oe(e)),ie.get(e)}function oe(e){let t=(e,t)=>[e/4,t/4],n=e.target(t),r=e.target(t),i=[e.target(t),e.target(t)],a=0,o=e.target((e,t)=>[e,t]),s=e.program(x),c=e.program(S),l=e.program(C),u=e.program(w),d=e.program(T),f=e.sampler(e.program(E),(e,t)=>[64,64*t/e],ne),p=[1,1,1],m=[0,0,0],h=!1;function g(e,t){let n=f.update({u_image:e,u_dark:r.texture},t);if(n){se(n.pixels,m);for(let e=0;e<3;e++)p[e]=h?p[e]+(m[e]-p[e])*D:m[e];h=!0}}return{render(t,f,m){let h=Math.max(1,Math.round(Math.min(n.width,n.height)*.02)),_=.6+.35*f;e.draw(s,n,{u_image:t,u_airlight:p,u_step:[1/n.width,0],u_radius:h}),e.draw(c,r,{u_image:n.texture,u_step:[0,1/r.height],u_radius:h}),g(t,m),e.draw(l,n,{u_image:r.texture,u_step:[1/n.width,0],u_radius:2*h}),e.draw(l,r,{u_image:n.texture,u_step:[0,1/r.height],u_radius:2*h});let v=i[a];return a=1-a,e.draw(u,i[a],{u_image:r.texture,u_previous:v.texture,u_keep:re}),e.draw(d,o,{u_image:t,u_dark:i[a].texture,u_airlight:p,u_amount:_,u_lift:1-.2*f}),o.texture}}}var k=new Uint32Array(256);function se(e,t){let n=e.length/4;k.fill(0);for(let t=3;t<e.length;t+=4)k[e[t]]++;let r=Math.max(1,Math.round(n*.01)),i=255,a=k[255];for(;a<r&&i>0;)a+=k[--i];let o=0,s=0,c=0,l=0;for(let t=0;t<e.length;t+=4)e[t+3]<i||(o+=e[t],s+=e[t+1],c+=e[t+2],l++);t[0]=Math.max(.05,o/l/255),t[1]=Math.max(.05,s/l/255),t[2]=Math.max(.05,c/l/255)}var ce=new Uint32Array(256);function le(e,t){ce.fill(0);for(let t=0;t<e.length;t+=4)ce[e[t]]++;let n=e.length/4*t,r=0;for(let e=0;e<256;e++)if((r+=ce[e])>n)return e/255;return 1}var ue=`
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
}`,de=.75;function et(e){let t=e.program(ue),n=(e,t)=>[e,t],r=[e.target(n),e.target(n)],i=0;return{render(n,a){let o=r[i];i=1-i;let s=r[i];return e.draw(t,s,{u_image:n,u_raw:a,u_previous:o.texture,u_texel:[1/s.width,1/s.height],u_keep:de}),s.texture}}}var A=`
uniform sampler2D u_image;
void main() {
  outColor = vec4(vec3(luma(texture(u_image, v_uv).rgb)), 1.0);
}`,tt=`
uniform sampler2D u_image;
uniform float u_gain;

vec3 compressHighlights(vec3 c, float amount) {
  const float KNEE = 0.6;
  float l = luma(c);
  float over = max(l - KNEE, 0.0);
  float compressed = min(l, KNEE) + over / (1.0 + amount * over / (1.0 - KNEE));
  return clamp(c * (compressed / max(l, 1e-4)), 0.0, 1.0);
}
void main() {
  outColor = vec4(compressHighlights(texture(u_image, v_uv).rgb * u_gain, 1.0), 1.0);
}`,nt=200,rt=.3,it=8,j={id:`night-vision`,name:`Night vision`,description:`For dark roads: brightens the scene, tames headlight glare.`,defaultStrength:.6,create(e){let t=at(e);return{render:(e,{strength:n,now:r})=>t.render(e,n,r)}}};function at(e){let t=e.sampler(e.program(A),(e,t)=>[128,128*t/e],nt),n=e.program(tt),r=e.target((e,t)=>[e,t]),i=et(e),a=1;return{render(o,s,c){let l=t.update({u_image:o},c);if(l){let e=.15+.25*s;a+=(function(e,t){return Math.min(it,Math.max(1,t/Math.max(e,1/255)))}(le(l.pixels,.5),e)-a)*rt}return e.draw(n,r,{u_image:o,u_gain:a}),i.render(r.texture,o)}}}var ot=.6,st={id:`night-fog`,name:`Night fog`,description:`For fog at night: removes the glow around lights, then brightens.`,defaultStrength:.7,create(e){let t=ae(e),n=at(e);return{render:(e,{strength:r,now:i})=>n.render(t.render(e,r,i),ot,i)}}},M=new Float32Array(256);function ct(e,t,n,r,i){for(let a=0;a<8;a++){let o=Math.floor(a*n/8),s=Math.floor((a+1)*n/8);for(let n=0;n<8;n++){let c=Math.floor(n*t/8),l=Math.floor((n+1)*t/8);M.fill(0);for(let n=o;n<s;n++)for(let r=c;r<l;r++)M[e[(n*t+r)*4]]++;let u=(l-c)*(s-o),d=r*u/256,f=0;for(let e=0;e<256;e++)M[e]>d&&(f+=M[e]-d,M[e]=d);let p=f/256,m=(a*8+n)*256,h=0;for(let e=0;e<256;e++)h+=M[e]+p,i[m+e]=h/u}}}var lt=`
uniform sampler2D u_image;
uniform sampler2D u_luts; // 256 x TILES²: one table per row, x = brightness
const float TILES = 8.0;
float lookup(float l, float tx, float ty) {
  return texture(u_luts, vec2((l * 255.0 + 0.5) / 256.0, (ty * TILES + tx + 0.5) / (TILES * TILES))).r;
}
void main() {
  vec3 c = texture(u_image, v_uv).rgb;
  float l = luma(c);
  vec2 g = v_uv * TILES - 0.5; // position in tile units, measured from the first tile's centre
  vec2 base = floor(g);
  vec2 t0 = clamp(base, 0.0, TILES - 1.0); // outside the outer tile centres both neighbours
  vec2 t1 = clamp(base + 1.0, 0.0, TILES - 1.0); // are the edge tile
  vec2 f = g - base;
  float mapped = mix(
    mix(lookup(l, t0.x, t0.y), lookup(l, t1.x, t0.y), f.x),
    mix(lookup(l, t0.x, t1.y), lookup(l, t1.x, t1.y), f.x),
    f.y);
  // Change the brightness only, keeping each pixel's colour differences.
  outColor = vec4(clamp(c + (mapped - l), 0.0, 1.0), 1.0);
}`,ut=100,dt=.3,N=16384,en={id:`clarity`,name:`Clarity`,description:`Boosts contrast locally, in each part of the image.`,defaultStrength:.5,create(e){let t=e.sampler(e.program(A),(e,t)=>[256,Math.max(8,256*t/e)],ut),n=e.program(lt),r=e.target((e,t)=>[e,t]),i=e.dataTexture(256,64),a=new Float32Array(N),o=new Float32Array(N),s=new Uint8Array(N);for(let e=0;e<N;e++)o[e]=e%256/255;c();function c(){for(let e=0;e<N;e++)s[e]=Math.round(o[e]*255);i.upload(s)}return{render(s,{strength:l,now:u}){let d=t.update({u_image:s},u);if(d){ct(d.pixels,d.width,d.height,4*l,a);for(let e=0;e<N;e++)o[e]+=(a[e]-o[e])*dt;c()}return e.draw(n,r,{u_image:s,u_luts:i.texture}),r.texture}}}},tn=`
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
}`,nn=.7,rn={id:`edges`,name:`Road edges`,description:`Dehazes, then outlines strong edges in yellow.`,defaultStrength:.5,create(e){let t=ae(e),n=e.program(tn),r=e.target((e,t)=>[e,t]);return{render(i,{strength:a,now:o}){let s=t.render(i,nn,o);return e.draw(n,r,{u_image:s,u_texel:[1/r.width,1/r.height],u_threshold:.8-.65*a}),r.texture}}}},an=`
uniform sampler2D u_image;
uniform vec2 u_texel;
uniform vec2 u_levels; // the brightness that becomes black, and the one that becomes white
uniform float u_sharpen;
float stretched(vec2 uv) {
  return (luma(texture(u_image, uv).rgb) - u_levels.x) / (u_levels.y - u_levels.x);
}
void main() {
  vec2 d = 0.5 * u_texel;
  float l = stretched(v_uv);
  float blur = 0.25 * (stretched(v_uv - d) + stretched(v_uv + vec2(d.x, -d.y))
                     + stretched(v_uv + vec2(-d.x, d.y)) + stretched(v_uv + d));
  outColor = vec4(vec3(clamp(l + u_sharpen * (l - blur), 0.0, 1.0)), 1.0);
}`,on=200,sn=.3,cn={id:`mono`,name:`Mono`,description:`High-contrast black and white, sharpened.`,defaultStrength:.5,create(e){let t=e.sampler(e.program(A),(e,t)=>[128,128*t/e],on),n=e.program(an),r=e.target((e,t)=>[e,t]),i=[0,1],a=[0,1];return{render(o,{strength:s,now:c}){let l=t.update({u_image:o},c);if(l){ln(l.pixels,a);for(let e=0;e<2;e++)i[e]+=(a[e]-i[e])*sn}return e.draw(n,r,{u_image:o,u_texel:[1/r.width,1/r.height],u_levels:i,u_sharpen:2*s}),r.texture}}}},P=.1;function ln(e,t){let n=le(e,.01),r=le(e,.99);if(r-n<P){let e=(n+r)/2;n=e-P/2,r=e+P/2}t[0]=n,t[1]=r}var F=[{name:`Fog`,filters:[b,O,en,rn,cn],main:O},{name:`Night`,filters:[b,j,st],main:j}],I=[b,O,j,st,en,rn,cn];function un(e,t,n){let r=document.createElement(`button`);return r.type=`button`,r.className=t,r.textContent=e,r.addEventListener(`click`,n),r}function L(e,t,n){let r=document.getElementById(e),i=document.querySelector(`output[for="${e}"]`),a=()=>{i.textContent=t(Number(r.value))};return r.addEventListener(`input`,()=>{a(),n(r.value/100)}),a(),{set(e){return r.value=Math.round(e*100),a(),r.value/100}}}var dn=`fogvision-settings`,er=300,tr={safetyAccepted:!1,group:`Fog`,groupModes:{},strengths:{},brightness:0,sharpness:0,showStats:!1},R=null;function z(){if(R){clearTimeout(R.timer);try{localStorage.setItem(dn,JSON.stringify(R.settings))}catch{}R=null}}addEventListener(`pagehide`,z),document.addEventListener(`visibilitychange`,()=>{document.hidden&&z()});var nr=4e3,rr=[`pointerdown`,`pointermove`,`keydown`,`input`],ir=.05;function ar(e){let t=new Date,n=[t.getFullYear(),t.getMonth()+1,t.getDate(),t.getHours(),t.getMinutes(),t.getSeconds()].map(e=>String(e).padStart(2,`0`)).join(`-`),r=document.createElement(`a`);r.href=URL.createObjectURL(e),r.download=`fogvision-${n}.png`,r.click(),setTimeout(()=>URL.revokeObjectURL(r.href),1e4)}var B=e=>document.getElementById(e),V=B(`start-panel`),or=B(`toolbar`),sr=B(`switch-btn`),cr=B(`split-btn`),H=B(`file-input`),lr=B(`stats`),ur=B(`mode-bar`),U=function(){let e={};try{e=JSON.parse(localStorage.getItem(dn))??{}}catch{}let t={};for(let[n,r]of Object.entries(tr)){let i=e[n];t[n]=typeof i==typeof r&&i!==null?i:r}return t}(),W=()=>function(e){clearTimeout(R?.timer),R={settings:e,timer:setTimeout(z,er)}}(U),G=!1,dr=!1,K=function(){try{return y(B(`canvas`),{filters:I,onStats({fps:e,resolution:t}){lr.textContent=`${Math.round(e)} fps · ${t}p`},onResize:()=>ai.place()})}catch(e){return console.error(e),null}}();K||(B(`basic-notice`).hidden=!1,B(`sharpness-row`).hidden=!0,B(`snapshot-btn`).hidden=!0,document.body.classList.add(`basic`)),B(`fullscreen-btn`).hidden=!document.fullscreenEnabled;var ei=new Map(I.map(e=>[e,Number.isFinite(U.strengths[e.id])?U.strengths[e.id]:e.defaultStrength??0])),q=new Map(F.map(e=>[e,e.filters.find(t=>t.id===U.groupModes[e.name])??e.main])),J=F.find(e=>e.name===U.group)??F[0],Y=q.get(J),ti=function({groups:e,filters:t,onGroupChange:n,onModeChange:r,onStrengthChange:i}){let a=document.getElementById(`group-switch`),o=document.getElementById(`mode-chips`),s=document.getElementById(`mode-description`),c=document.getElementById(`strength-row`),l=L(`strength`,e=>`${e}%`,i),u=new Map(e.map(e=>[e,un(e.name,`segment`,()=>n(e))]));a.append(...u.values());let d=new Map(t.map(e=>[e,un(e.name,`chip`,()=>r(e))]));return o.append(...d.values()),{show:function(e,t,n){for(let[t,n]of u)n.setAttribute(`aria-pressed`,String(t===e));for(let[n,r]of d)r.hidden=!e.filters.includes(n),r.setAttribute(`aria-pressed`,String(n===t));return s.textContent=t.description,c.hidden=t.defaultStrength===void 0,l.set(n)}}}({groups:F,filters:I,onGroupChange(e){J=e,ni(q.get(e))},onModeChange:ni,onStrengthChange(e){ei.set(Y,e),U.strengths[Y.id]=e,W(),K?.setStrength(e)}});K&&ni(Y);function ni(e){Y=e,q.set(J,e);let t=ti.show(J,e,ei.get(e));ei.set(e,t),K.setFilter(e),K.setStrength(t),B(`split-mode`).textContent=e.name,U.group=J.name,U.groupModes[J.name]=e.id,W()}var ri=function({values:e,onBrightnessChange:t,onSharpnessChange:n,onShowStatsChange:r}){let i=document.getElementById(`settings`),a=L(`brightness`,e=>e>0?`+${e}`:String(e),t),o=L(`sharpness`,e=>`${e}%`,n),s=document.getElementById(`show-stats`);t(a.set(e.brightness)),n(o.set(e.sharpness)),s.checked=e.showStats,r(s.checked),s.addEventListener(`change`,()=>r(s.checked)),document.getElementById(`settings-btn`).addEventListener(`click`,()=>{i.hidden=!1});let c=()=>{i.hidden=!0};return document.getElementById(`settings-done`).addEventListener(`click`,c),{close:c,get isOpen(){return!i.hidden}}}({values:U,onBrightnessChange(e){U.brightness=e,W(),K?K.setBrightness(e):document.body.style.setProperty(`--brightness`,1+e/2)},onSharpnessChange(e){U.sharpness=e,W(),K?.setSharpness(e)},onShowStatsChange(e){U.showStats=e,W(),si()}}),X=function({keepVisible:e}){let t=!1,n=null;function r(){t&&(document.body.classList.remove(`idle`),clearTimeout(n),n=setTimeout(()=>{e()?r():document.body.classList.add(`idle`)},nr))}let i=!1;document.addEventListener(`pointerdown`,e=>{(i=t&&document.body.classList.contains(`idle`))&&e.preventDefault()},{capture:!0}),document.addEventListener(`click`,e=>{i&&(i=!1,e.stopPropagation(),e.preventDefault())},{capture:!0});for(let e of rr)document.addEventListener(e,r,{capture:!0,passive:!0});return{start(){t=!0,r()},stop(){t=!1,clearTimeout(n),document.body.classList.remove(`idle`)}}}({keepVisible:()=>ri.isOpen}),ii=function(){let e=!1,t=null,n=!1;async function r(){if(!(!e||t||n||document.hidden||!(`wakeLock`in navigator))){n=!0;try{let n=await navigator.wakeLock.request(`screen`);n.addEventListener(`release`,()=>{t===n&&(t=null)}),t=n,e||i()}catch{}finally{n=!1}}}function i(){let e=t;t=null,e?.release()}return document.addEventListener(`visibilitychange`,r),{set(t){e=t,t?r():i()}}}(),ai=function({canvas:e,handle:t,onChange:n}){let r=.5,i=!1;function a(){let t=e.getBoundingClientRect(),n=Math.min(t.width/e.width,t.height/e.height),r=e.width*n,i=e.height*n;return{left:t.left+(t.width-r)/2,top:t.top+(t.height-i)/2,width:r,height:i}}function o(e){r=Math.min(1,Math.max(0,e)),t.setAttribute(`aria-valuenow`,String(Math.round(r*100))),s(),n(r)}function s(){if(!i||!e.width)return;let{left:n,top:o,width:s,height:c}=a();t.style.left=`${n+r*s}px`,t.style.top=`${o}px`,t.style.height=`${c}px`}return t.addEventListener(`pointerdown`,e=>t.setPointerCapture(e.pointerId)),t.addEventListener(`pointermove`,e=>{if(!t.hasPointerCapture(e.pointerId))return;let{left:n,width:r}=a();o((e.clientX-n)/r)}),t.addEventListener(`keydown`,e=>{let t={ArrowLeft:-.05,ArrowRight:ir}[e.key];t&&o(r+t)}),addEventListener(`resize`,s),{place:s,get enabled(){return i},setEnabled(e){i=e,t.hidden=!e,s(),n(e?r:null)}}}({canvas:B(`canvas`),handle:B(`split-handle`),onChange:e=>K?.setSplit(e)});cr.addEventListener(`click`,()=>oi(!ai.enabled));function oi(e){ai.setEnabled(e),cr.setAttribute(`aria-pressed`,String(e))}var Z=function({video:e,image:r,onEnded:i,onSourceChange:a}){let o=null,s=null,c=`environment`,l=null,u=0;async function d(r=c){let a=++u;p(),l=`camera`,c=r;try{if(!window.isSecureContext)throw new DOMException(`Page is not served over HTTPS.`,`InsecureContextError`);if(!navigator.mediaDevices?.getUserMedia)throw new DOMException(`getUserMedia is missing.`,`UnsupportedError`);let r=await t(c);if(a!==u)return n(r),!1;o=r;for(let e of o.getVideoTracks())e.onended=()=>{o===r&&(f(),i(new DOMException(`The camera stopped.`,`CameraEndedError`)))};return e.srcObject=o,m(e),await e.play(),a===u}catch(e){if(a!==u)return!1;throw p(),l=null,e}}function f(){u++,p(),l=null}function p(){o&&n(o),o=null,e.pause(),e.srcObject=null,e.removeAttribute(`src`),e.load(),r.removeAttribute(`src`),s&&URL.revokeObjectURL(s),s=null,m(null)}function m(t){e.hidden=t!==e,r.hidden=t!==r,a(t)}return{start:d,stop:f,switchFacing:function(){return d(c===`environment`?`user`:`environment`)},openFile:async function(t){let n=++u;p(),l=`file`,s=URL.createObjectURL(t);try{return t.type.startsWith(`image/`)?(r.src=s,await r.decode(),n===u&&m(r)):(e.src=s,await e.play(),n===u&&m(e)),n===u}catch(e){if(n!==u)return!1;throw p(),l=null,new DOMException(e.message,`FileError`)}},hasMultipleCameras:async function(){return(await navigator.mediaDevices.enumerateDevices()).filter(e=>e.kind===`videoinput`).length>1},get source(){return l}}}({video:B(`video`),image:B(`image`),onSourceChange(e){K?.setSource(e),dr=!!e,lr.textContent=K?`– fps`:`Basic mode`,si()},onEnded(e){document.hidden?G=!0:Q(e)}});function si(){lr.hidden=!(dr&&U.showStats)}U.safetyAccepted?V.hidden=!1:B(`safety-panel`).hidden=!1,B(`safety-accept`).addEventListener(`click`,()=>{U.safetyAccepted=!0,W(),B(`safety-panel`).hidden=!0,V.hidden=!1}),B(`hide-btn`).addEventListener(`click`,()=>{ci(!0),X.stop(),B(`show-btn`).focus()}),B(`show-btn`).addEventListener(`click`,()=>{ci(!1),X.start(),B(`hide-btn`).focus()});function ci(e){document.body.classList.toggle(`controls-off`,e),B(`show-btn`).hidden=!e}function Q(e){let t=B(`message`);if(t.hidden=!e,e){let{title:t,help:n}=function(e){return l[e.name]??{title:`Something went wrong`,help:`${e.message||e.name}. ${r} If it keeps happening, reload the page.`}}(e);B(`message-title`).textContent=t,B(`message-help`).textContent=n}V.hidden=!1,or.hidden=!0,ur.hidden=!0,ri.close(),oi(!1),ci(!1),X.stop(),ii.set(!1)}function li(){V.hidden=!0,or.hidden=!1,ur.hidden=!K,X.start()}async function $(e){try{if(!await e())return;li(),ii.set(Z.source===`camera`),sr.hidden=!(Z.source===`camera`&&await Z.hasMultipleCameras())}catch(e){Q(e)}}B(`start-btn`).addEventListener(`click`,()=>$(()=>Z.start())),sr.addEventListener(`click`,()=>$(()=>Z.switchFacing())),B(`stop-btn`).addEventListener(`click`,()=>{Z.stop(),Q()}),B(`snapshot-btn`).addEventListener(`click`,async()=>{let e=await K.snapshot();e&&ar(e)}),B(`fullscreen-btn`).addEventListener(`click`,()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:`hide`}).catch(()=>{})});for(let e of document.querySelectorAll(`.file-btn`))e.addEventListener(`click`,()=>H.click());H.addEventListener(`change`,()=>{let e=H.files[0];H.value=``,ri.close(),e&&$(()=>Z.openFile(e))}),document.addEventListener(`visibilitychange`,()=>{document.hidden?Z.source===`camera`&&(G=!0,Z.stop()):G&&(G=!1,$(()=>Z.start()))}),`serviceWorker`in navigator&&navigator.serviceWorker.register(`./sw.js`).catch(e=>console.warn(`Offline support unavailable:`,e));