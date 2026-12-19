// Split view's divider. The renderer draws the split itself, in its last shader pass, from one
// number: where across the picture the divider is (0 = left edge, 1 = right edge). This module
// lets you drag the divider and turns its screen position into that number.

const KEY_STEP = 0.05; // arrow keys move the divider 5%

export function createSplitView({ canvas, handle, onChange }) {
  let position = 0.5;
  let enabled = false;

  // object-fit: contain centres the picture inside the canvas element, with bars at the sides
  // or top and bottom. This is the picture's own box on screen.
  function pictureBox() {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / canvas.width, box.height / canvas.height);
    const width = canvas.width * scale;
    const height = canvas.height * scale;
    return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
  }

  function move(to) {
    position = Math.min(1, Math.max(0, to));
    handle.setAttribute('aria-valuenow', String(Math.round(position * 100)));
    place();
    onChange(position);
  }

  // Puts the handle over the divider, from the picture's top to its bottom. Called again
  // whenever the picture's box may change.
  function place() {
    if (!enabled || !canvas.width) return;
    const { left, top, width, height } = pictureBox();
    handle.style.left = `${left + position * width}px`;
    handle.style.top = `${top}px`;
    handle.style.height = `${height}px`;
  }

  // Pointer capture keeps the drag going even when the finger slides off the thin handle.
  handle.addEventListener('pointerdown', (event) => handle.setPointerCapture(event.pointerId));
  handle.addEventListener('pointermove', (event) => {
    if (!handle.hasPointerCapture(event.pointerId)) return;
    const { left, width } = pictureBox();
    move((event.clientX - left) / width);
  });
  handle.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key];
    if (step) move(position + step);
  });
  addEventListener('resize', place);

  return {
    place,
    get enabled() {
      return enabled;
    },
    setEnabled(on) {
      enabled = on;
      handle.hidden = !on;
      place();
      onChange(on ? position : null);
    },
  };
}
