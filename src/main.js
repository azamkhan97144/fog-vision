import { createCamera, describeError } from './camera.js';

const $ = (id) => document.getElementById(id);
const startPanel = $('start-panel');
const toolbar = $('toolbar');
const switchBtn = $('switch-btn');
const fileInput = $('file-input');

// True when the camera was running as the page went to the background.
let resumeOnShow = false;

const camera = createCamera({
  video: $('video'),
  image: $('image'),
  onEnded(err) {
    // Some phones cut the camera off themselves when the app goes to the background.
    // That is expected, so resume on return instead of showing an error.
    if (document.hidden) resumeOnShow = true;
    else showStart(err);
  },
});

function showStart(err) {
  const message = $('message');
  message.hidden = !err;
  if (err) {
    const { title, help } = describeError(err);
    $('message-title').textContent = title;
    $('message-help').textContent = help;
  }
  startPanel.hidden = false;
  toolbar.hidden = true;
}

function showLive() {
  startPanel.hidden = true;
  toolbar.hidden = false;
}

// Runs a camera or file action and updates the screen when it settles.
// A false result means a newer action replaced this one, so there is nothing to show.
async function run(action) {
  try {
    if (!(await action())) return;
    showLive();
    switchBtn.hidden = !(camera.source === 'camera' && (await camera.hasMultipleCameras()));
  } catch (err) {
    showStart(err);
  }
}

$('start-btn').addEventListener('click', () => run(() => camera.start()));
switchBtn.addEventListener('click', () => run(() => camera.switchFacing()));
$('stop-btn').addEventListener('click', () => {
  camera.stop();
  showStart();
});

for (const button of document.querySelectorAll('.file-btn')) {
  button.addEventListener('click', () => fileInput.click());
}
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  fileInput.value = ''; // so picking the same file again still fires "change"
  if (file) run(() => camera.openFile(file));
});

// Release the camera in the background (battery, privacy, lets other apps use it) and
// reopen it on return. Test files are left alone.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (camera.source === 'camera') {
      resumeOnShow = true;
      camera.stop();
    }
  } else if (resumeOnShow) {
    resumeOnShow = false;
    run(() => camera.start());
  }
});
