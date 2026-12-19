// Bottom bar: a chip per mode, the selected mode's description and its Strength slider.
export function createModeBar({ filters, onModeChange, onStrengthChange }) {
  const chips = document.getElementById('mode-chips');
  const description = document.getElementById('mode-description');
  const strengthRow = document.getElementById('strength-row');
  const strength = slider('strength', (value) => `${value}%`, onStrengthChange);

  const buttons = new Map();
  for (const filter of filters) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.textContent = filter.name;
    button.addEventListener('click', () => onModeChange(filter));
    chips.append(button);
    buttons.set(filter, button);
  }

  // Marks `filter` as selected and puts `value` (0..1) on the Strength slider.
  function show(filter, value) {
    for (const [f, button] of buttons) button.setAttribute('aria-pressed', String(f === filter));
    description.textContent = filter.description;
    strengthRow.hidden = filter.defaultStrength === undefined; // e.g. Original has nothing to adjust
    strength.set(value);
  }

  return { show };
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
