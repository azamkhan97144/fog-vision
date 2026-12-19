// Bottom bar: the Fog / Night switch, a chip per mode of the chosen group, the selected mode's
// description and its Strength slider.
export function createModeBar({ groups, filters, onGroupChange, onModeChange, onStrengthChange }) {
  const switcher = document.getElementById('group-switch');
  const chips = document.getElementById('mode-chips');
  const description = document.getElementById('mode-description');
  const strengthRow = document.getElementById('strength-row');
  const strength = slider('strength', (value) => `${value}%`, onStrengthChange);

  const groupButtons = new Map(groups.map((group) => [group, button(group.name, 'segment', () => onGroupChange(group))]));
  switcher.append(...groupButtons.values());
  // One chip per mode, even for modes in both groups; a group shows only its own.
  const chipButtons = new Map(filters.map((filter) => [filter, button(filter.name, 'chip', () => onModeChange(filter))]));
  chips.append(...chipButtons.values());

  // Shows `group`'s modes with `filter` selected, and puts `value` (0..1) on the Strength slider.
  function show(group, filter, value) {
    for (const [g, b] of groupButtons) b.setAttribute('aria-pressed', String(g === group));
    for (const [f, b] of chipButtons) {
      b.hidden = !group.filters.includes(f);
      b.setAttribute('aria-pressed', String(f === filter));
    }
    description.textContent = filter.description;
    strengthRow.hidden = filter.defaultStrength === undefined; // e.g. Original has nothing to adjust
    strength.set(value);
  }

  return { show };
}

function button(text, className, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

// Settings sheet: Brightness (-1..1) and Sharpness (0..1), applied after every mode.
export function createSettings({ onBrightnessChange, onSharpnessChange }) {
  const sheet = document.getElementById('settings');
  slider('brightness', (value) => (value > 0 ? `+${value}` : String(value)), onBrightnessChange);
  slider('sharpness', (value) => `${value}%`, onSharpnessChange);
  document.getElementById('settings-btn').addEventListener('click', () => {
    sheet.hidden = false;
  });
  const close = () => {
    sheet.hidden = true;
  };
  document.getElementById('settings-done').addEventListener('click', close);
  return { close };
}

// Wires a range input to its <output>: shows format(value) there and reports value / 100.
// "input" fires continuously while dragging, so the image follows the thumb live.
function slider(id, format, onChange) {
  const input = document.getElementById(id);
  const readout = document.querySelector(`output[for="${id}"]`);
  const showValue = () => {
    readout.textContent = format(Number(input.value));
  };
  input.addEventListener('input', () => {
    showValue();
    onChange(input.value / 100);
  });
  showValue();
  return {
    set(value) {
      input.value = Math.round(value * 100);
      showValue();
    },
  };
}
