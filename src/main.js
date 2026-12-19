import { createCamera, describeError } from './camera.js';
import { createRenderer } from './renderer.js';
import { GROUPS, FILTERS } from './filters/index.js';
import { createModeBar, createSettings } from './ui.js';
import { loadSettings, saveSettings } from './settings.js';
import { createAutoHide } from './autoHide.js';
import { createSplitView } from './split.js';
import { downloadPng } from './snapshot.js';
import { createWakeLock } from './wakeLock.js';

const $ = (id) => document.getElementById(id);
const startPanel = $('start-panel');
const toolbar = $('toolbar');
const switchBtn = $('switch-btn');
const splitBtn = $('split-btn');
const fileInput = $('file-input');
const stats = $('stats');
const modeBarElement = $('mode-bar');

// Everything remembered between visits. Changes are made here, then saved.
const saved = loadSettings();
const remember = () => saveSettings(saved);

// True when the camera was running as the page went to the background.
let resumeOnShow = false;
let hasSource = false; // a camera or file is on screen

const renderer = startRenderer();
if (!renderer) {
  $('basic-notice').hidden = false;
  $('sharpness-row').hidden = true; // CSS filters cannot sharpen
  $('snapshot-btn').hidden = true; // the browser shows the video itself: no drawn frame to save
  document.body.classList.add('basic');
}
$('fullscreen-btn').hidden = !document.fullscreenEnabled; // e.g. iPhone Safari: no fullscreen for pages

// Each mode keeps its own Strength, since it means something different in each.
const strengths = new Map(FILTERS.map((f) => [f, Number.isFinite(saved.strengths[f.id]) ? saved.strengths[f.id] : (f.defaultStrength ?? 0)]));
// Each group remembers the mode last used in it, so Fog <-> Night returns to it.
const groupModes = new Map(GROUPS.map((g) => [g, g.filters.find((f) => f.id === saved.groupModes[g.name]) ?? g.main]));
let group = GROUPS.find((g) => g.name === saved.group) ?? GROUPS[0];
let mode = groupModes.get(group);

const modeBar = createModeBar({
  groups: GROUPS,
  filters: FILTERS,
  onGroupChange(next) {
    group = next;
    selectMode(groupModes.get(next));
  },
  onModeChange: selectMode,
  onStrengthChange(value) {
    strengths.set(mode, value);
    saved.strengths[mode.id] = value;
    remember();
    renderer?.setStrength(value);
  },
});
if (renderer) selectMode(mode);

function selectMode(filter) {
  mode = filter;
  groupModes.set(group, filter);
  const strength = modeBar.show(group, filter, strengths.get(filter)); // as range-checked by the slider
  strengths.set(filter, strength);
  renderer.setFilter(filter);
  renderer.setStrength(strength);
  $('split-mode').textContent = filter.name;
  saved.group = group.name;
  saved.groupModes[group.name] = filter.id;
  remember();
}

const settingsSheet = createSettings({
  values: saved,
  onBrightnessChange(value) {
    saved.brightness = value;
    remember();
    if (renderer) renderer.setBrightness(value);
    else document.body.style.setProperty('--brightness', 1 + value / 2); // basic mode: CSS brightness() scales
  },
  onSharpnessChange(value) {
    saved.sharpness = value;
    remember();
    renderer?.setSharpness(value);
  },
  onShowStatsChange(on) {
    saved.showStats = on;
    remember();
    updateStats();
  },
});

const autoHide = createAutoHide({ keepVisible: () => settingsSheet.isOpen });
const wakeLock = createWakeLock();

const split = createSplitView({
  canvas: $('canvas'),
  handle: $('split-handle'),
  onChange: (position) => renderer?.setSplit(position),
});
splitBtn.addEventListener('click', () => setSplit(!split.enabled));

function setSplit(on) {
  split.setEnabled(on);
  splitBtn.setAttribute('aria-pressed', String(on));
}

const camera = createCamera({
  video: $('video'),
  image: $('image'),
  onSourceChange(element) {
    renderer?.setSource(element);
    hasSource = Boolean(element);
    stats.textContent = renderer ? '– fps' : 'Basic mode';
    updateStats();
  },
  onEnded(err) {
    // Some phones cut the camera off themselves when the app goes to the background.
    // That is expected, so resume on return instead of showing an error.
    if (document.hidden) resumeOnShow = true;
    else showStart(err);
  },
});

function updateStats() {
  stats.hidden = !(hasSource && saved.showStats);
}

// Without a renderer the raw <video> stays visible: basic mode.
function startRenderer() {
  try {
    return createRenderer($('canvas'), {
      filters: FILTERS,
      onStats({ fps, resolution }) {
        stats.textContent = `${Math.round(fps)} fps · ${resolution}p`;
      },
      onResize: () => split.place(), // the picture's box moved: keep the divider on it
    });
  } catch (err) {
    console.error(err); // e.g. a shader this GPU's driver rejects
    return null;
  }
}

// First launch: the safety screen must be accepted before anything else.
if (saved.safetyAccepted) startPanel.hidden = false;
else $('safety-panel').hidden = false;
$('safety-accept').addEventListener('click', () => {
  saved.safetyAccepted = true;
  remember();
  $('safety-panel').hidden = true;
  startPanel.hidden = false;
});

// Hide controls: a clean view of the picture until Show is tapped. The fading is off meanwhile,
// so touching the screen (or dragging the split divider) doesn't bring the controls back.
// Focus moves to the button that is still on screen, for keyboard users.
$('hide-btn').addEventListener('click', () => {
  setControlsHidden(true);
  autoHide.stop();
  $('show-btn').focus();
});
$('show-btn').addEventListener('click', () => {
  setControlsHidden(false);
  autoHide.start();
  $('hide-btn').focus();
});

function setControlsHidden(hidden) {
  document.body.classList.toggle('controls-off', hidden);
  $('show-btn').hidden = !hidden;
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
  settingsSheet.close();
  setSplit(false);
  setControlsHidden(false); // the next live view starts with its controls
  autoHide.stop();
  wakeLock.set(false);
}

function showLive() {
  startPanel.hidden = true;
  toolbar.hidden = false;
  modeBarElement.hidden = !renderer; // basic mode has no modes to pick
  autoHide.start();
}

// Runs a camera or file action and updates the screen when it settles.
// A false result means a newer action replaced this one, so there is nothing to show.
async function run(action) {
  try {
    if (!(await action())) return;
    showLive();
    wakeLock.set(camera.source === 'camera'); // a test file doesn't need the screen kept on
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

$('snapshot-btn').addEventListener('click', async () => {
  const png = await renderer.snapshot();
  if (png) downloadPng(png); // null if the canvas had no size
});

$('fullscreen-btn').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  // Can be refused (e.g. by a browser setting); the app works the same without it.
  else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
});

for (const button of document.querySelectorAll('.file-btn')) {
  button.addEventListener('click', () => fileInput.click());
}
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  fileInput.value = ''; // so picking the same file again still fires "change"
  settingsSheet.close(); // when opened from Settings, show the file, not the sheet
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

// Offline support (public/sw.js). Production only: during development it would serve stale
// copies of the files being edited.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Offline support unavailable:', err));
}
