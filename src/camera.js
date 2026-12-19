// Owns the frame source: the live camera or a local test file, never both.
// It plays the source in the <video> or <img> element it is given and reports
// which one holds the current source through onSourceChange (null when none).

// Tried in order. An OverconstrainedError moves on to the next, looser set.
// Everything is "ideal", so this rarely happens, but some devices reject frameRate or size.
function constraintSteps(facing) {
  return [
    { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
    { facingMode: { ideal: facing } },
    true,
  ];
}

export function createCamera({ video, image, onEnded, onSourceChange }) {
  let stream = null;
  let fileUrl = null;
  let facing = 'environment';
  let source = null; // 'camera' | 'file' | null

  // Bumped by every start, stop and openFile. When an older request finishes after a newer
  // one began (e.g. two quick taps on Switch), it sees a different number and backs off.
  let request = 0;

  async function start(nextFacing = facing) {
    const id = ++request;
    release();
    source = 'camera';
    facing = nextFacing;
    try {
      if (!window.isSecureContext) throw new DOMException('Page is not served over HTTPS.', 'InsecureContextError');
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('getUserMedia is missing.', 'UnsupportedError');

      const newStream = await openStream(facing);
      if (id !== request) {
        stopTracks(newStream);
        return false;
      }
      stream = newStream;
      // "ended" fires only when something outside the app stops the camera (unplugged,
      // taken by another app, permission revoked); our own track.stop() does not fire it.
      // Without this the last frame would stay frozen on screen and look live.
      for (const track of stream.getVideoTracks()) {
        track.onended = () => {
          if (stream !== newStream) return;
          stop();
          onEnded(new DOMException('The camera stopped.', 'CameraEndedError'));
        };
      }
      video.srcObject = stream;
      show(video);
      await video.play();
      return id === request;
    } catch (err) {
      if (id !== request) return false; // superseded: nobody is waiting for this result
      release();
      source = null;
      throw err;
    }
  }

  function stop() {
    request++;
    release();
    source = null;
  }

  function switchFacing() {
    return start(facing === 'environment' ? 'user' : 'environment');
  }

  async function openFile(file) {
    const id = ++request;
    release();
    source = 'file';
    fileUrl = URL.createObjectURL(file);
    try {
      if (file.type.startsWith('image/')) {
        image.src = fileUrl;
        await image.decode();
        if (id === request) show(image);
      } else {
        video.src = fileUrl;
        await video.play();
        if (id === request) show(video);
      }
      return id === request;
    } catch (err) {
      if (id !== request) return false;
      release();
      source = null;
      throw new DOMException(err.message, 'FileError');
    }
  }

  // Before permission is granted, browsers hide the device list, so call this after start().
  async function hasMultipleCameras() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'videoinput').length > 1;
  }

  function release() {
    if (stream) stopTracks(stream);
    stream = null;
    video.pause();
    video.srcObject = null;
    video.removeAttribute('src');
    video.load(); // removing src alone does not unload a file video; load() resets the element
    image.removeAttribute('src');
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = null;
    show(null);
  }

  function show(element) {
    video.hidden = element !== video;
    image.hidden = element !== image;
    onSourceChange(element);
  }

  return {
    start,
    stop,
    switchFacing,
    openFile,
    hasMultipleCameras,
    get source() { return source; },
  };
}

async function openStream(facing) {
  let lastError;
  for (const videoConstraints of constraintSteps(facing)) {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: false, video: videoConstraints });
    } catch (err) {
      if (err.name !== 'OverconstrainedError') throw err;
      lastError = err;
    }
  }
  throw lastError;
}

function stopTracks(mediaStream) {
  for (const track of mediaStream.getTracks()) track.stop();
}

const AGAIN = 'Then tap Start camera again.';
const OR_FILE = 'You can still test the app with a video or image file.';

const denied = {
  title: 'Camera permission is blocked',
  help: [
    'FogVision needs the camera to show the enhanced view. To allow it:',
    '• Android Chrome: tap the icon left of the address bar → Permissions → Camera → Allow.',
    '• iPhone Safari: tap aA in the address bar → Website Settings → Camera → Allow.',
    '• Desktop: click the camera or lock icon in the address bar.',
    `${AGAIN} If it is still blocked, check your phone's or computer's privacy settings for the browser.`,
  ].join('\n'),
};
const noCamera = {
  title: 'No camera found',
  help: `Connect a camera, or use a device that has one. ${OR_FILE}`,
};
const busy = {
  title: 'The camera is in use',
  help: `Another app or browser tab is using the camera. Close it (video calls, other camera apps). ${AGAIN}`,
};
const unsupported = {
  title: 'Camera not supported',
  help: `This browser cannot use the camera. Try a recent Chrome, Safari, Edge or Firefox. ${OR_FILE}`,
};

const MESSAGES = {
  NotAllowedError: denied,
  SecurityError: denied,
  NotFoundError: noCamera,
  OverconstrainedError: noCamera, // even { video: true } failed: no usable camera
  NotReadableError: busy,
  AbortError: busy, // Firefox reports a busy camera this way on some systems
  UnsupportedError: unsupported,
  NotSupportedError: unsupported, // some in-app browsers (WebViews) refuse the camera this way
  InsecureContextError: {
    title: 'This page needs HTTPS',
    help: `Browsers only allow the camera on secure pages. Open the app from an https:// address (or localhost). ${OR_FILE}`,
  },
  CameraEndedError: {
    title: 'The camera stopped',
    help: `It may have been disconnected or taken by another app. ${AGAIN}`,
  },
  FileError: {
    title: 'Could not open that file',
    help: 'Pick a video (MP4 or WebM) or an image (JPG or PNG) that this browser can play.',
  },
};

export function describeError(err) {
  return MESSAGES[err.name] ?? {
    title: 'Something went wrong',
    help: `${err.message || err.name}. ${AGAIN} If it keeps happening, reload the page.`,
  };
}
