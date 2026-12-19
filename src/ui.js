// Bottom bar: a chip per mode, the selected mode's description and its Strength slider.
export function createModeBar({ filters, onModeChange, onStrengthChange }) {
  const chips = document.getElementById('mode-chips');
  const description = document.getElementById('mode-description');
  const strengthRow = document.getElementById('strength-row');
  const slider = document.getElementById('strength');
  const readout = document.getElementById('strength-value');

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

  // "input" fires continuously while dragging, so the image follows the thumb live.
  slider.addEventListener('input', () => {
    readout.textContent = `${slider.value}%`;
    onStrengthChange(slider.value / 100);
  });

  // Marks `filter` as selected and puts `strength` (0..1) on the slider.
  function show(filter, strength) {
    for (const [f, button] of buttons) button.setAttribute('aria-pressed', String(f === filter));
    description.textContent = filter.description;
    strengthRow.hidden = filter.defaultStrength === undefined; // e.g. Original has nothing to adjust
    slider.value = Math.round(strength * 100);
    readout.textContent = `${slider.value}%`;
  }

  return { show };
}
