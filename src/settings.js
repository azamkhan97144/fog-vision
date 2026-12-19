// What the app remembers between visits, kept in localStorage (on this device only).

const KEY = 'fogvision-settings';
const SAVE_DELAY_MS = 300;

const DEFAULTS = {
  safetyAccepted: false,
  group: 'Fog', // group name
  groupModes: {}, // group name -> id of the mode last used in it
  strengths: {}, // mode id -> 0..1
  brightness: 0, // -1..1
  sharpness: 0, // 0..1
  showStats: false,
};

// The saved settings, with the default for anything missing or of the wrong type (an older
// version's data, or a hand-edited value). Callers still range-check numbers they use.
export function loadSettings() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    // Storage blocked (some private modes) or corrupt: start from the defaults.
  }
  const settings = {};
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = saved[key];
    settings[key] = typeof value === typeof fallback && value !== null ? value : fallback;
  }
  return settings;
}

let pending = null;

// Saves after a short pause, so dragging a slider doesn't write on every step.
export function saveSettings(settings) {
  clearTimeout(pending?.timer);
  pending = { settings, timer: setTimeout(flush, SAVE_DELAY_MS) };
}

function flush() {
  if (!pending) return;
  clearTimeout(pending.timer);
  try {
    localStorage.setItem(KEY, JSON.stringify(pending.settings));
  } catch {
    // Storage full or blocked: the app still works, it just won't remember.
  }
  pending = null;
}

// Don't lose the last change when the page is closed or sent to the background mid-pause.
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
});
