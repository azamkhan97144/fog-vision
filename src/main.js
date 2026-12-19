import { createCamera, describeError } from './camera.js';
import { createRenderer } from './renderer.js';
import { GROUPS, FILTERS } from './filters/index.js';
import { createModeBar, createSettings } from './ui.js';

const $ = (id) => document.getElementById(id);
const startPanel = $('start-panel');
const toolbar = $('toolbar');
const switchBtn = $('switch-btn');
const fileInput = $('file-input');
const stats = $('stats');
const modeBarElement = $('mode-bar');

// True when the camera was running as the page went to the background.
let resumeOnShow = false;

const renderer = startRenderer();
if (!renderer) {
  $('basic-notice').hidden = false;
  $('sharpness-row').hidden = true; // CSS filters cannot sharpen
  document.body.classList.add('basic');
}

// Each mode keeps its own Strength, since it means something different in each.
const strengths = new Map(FILTERS.map((f) => [f, f.defaultStrength ?? 0]));
// Each group remembers the mode last used in it, so Fog <-> Night returns to it.
const groupMode = new Map(GROUPS.map((g) => [g, g.main]));
let group = GROUPS[0];
let mode = group.main;
const modeBar = createModeBar({
  groups: GROUPS,
  filters: FILTERS,
  onGroupChange(next) {
    group = next;
    selectMode(groupMode.get(next));
  },
  onModeChange: selectMode,
  onStrengthChange(value) {
    strengths.set(mode, value);
    renderer?.setStrength(value);
  },
});
if (renderer) selectMode(mode);

const settings = createSettings({
  onBrightnessChange(value) {
    if (renderer) renderer.setBrightness(value);
    else document.body.style.setProperty('--brightness', 1 + value / 2); // basic mode: CSS brightness() scales
  },
  onSharpnessChange: (value) => renderer?.setSharpness(value),
});

function selectMode(filter) {
  mode = filter;
  groupMode.set(group, filter);
  renderer.setFilter(filter);
  renderer.setStrength(strengths.get(filter));
  modeBar.show(group, filter, strengths.get(filter));
}

const camera = createCamera({
  video: $('video'),
  image: $('image'),
  onSourceChange(element) {
    renderer?.setSource(element);
    stats.hidden = !element;
    stats.textContent = renderer ? '– fps' : 'Basic mode';
  },
  onEnded(err) {
    // Some phones cut the camera off themselves when the app goes to the background.
    // That is expected, so resume on return instead of showing an error.
    if (document.hidden) resumeOnShow = true;
    else showStart(err);
  },
});

// Without a renderer the raw <video> stays visible: basic mode.
function startRenderer() {
  try {
    return createRenderer($('canvas'), {
      filters: FILTERS,
      onStats({ fps, resolution }) {
        stats.textContent = `${Math.round(fps)} fps · ${resolution}p`;
      },
    });
  } catch (err) {
    console.error(err); // e.g. a shader this GPU's driver rejects
    return null;
  }
}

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
  modeBarElement.hidden = true;
  settings.close();
}

function showLive() {
  startPanel.hidden = true;
  toolbar.hidden = false;
  modeBarElement.hidden = !renderer; // basic mode has no modes to pick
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
