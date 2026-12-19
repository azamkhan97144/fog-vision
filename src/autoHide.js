// Fades the controls out after a few seconds without interaction, so the picture is
// unobstructed. Any touch, mouse movement or key press brings them back. The CSS does the
// fading, from the "idle" class on <body>.

const DELAY_MS = 4000;
const WAKE_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'input'];

// keepVisible(): true while the controls must stay, e.g. while a sheet is open.
export function createAutoHide({ keepVisible }) {
  let active = false;
  let timer = null;

  function wake() {
    if (!active) return;
    document.body.classList.remove('idle');
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (keepVisible()) wake(); // check again later
      else document.body.classList.add('idle');
    }, DELAY_MS);
  }

  // A tap on faded controls should only bring them back. But the browser aims a tap's click
  // (and the mousedown it makes from the tap) after the tap has woken them, so it would also
  // press the button or move the slider under the finger. Both are cancelled. Each new touch
  // resets this, so a tap that ends without a click (a drag) doesn't swallow the next one.
  // Added before wake's listener: it must see "idle" before wake removes it.
  let dropClick = false;
  document.addEventListener('pointerdown', (event) => {
    dropClick = active && document.body.classList.contains('idle');
    if (dropClick) event.preventDefault(); // cancels the tap's mousedown/mouseup
  }, { capture: true });
  document.addEventListener('click', (event) => {
    if (!dropClick) return;
    dropClick = false;
    event.stopPropagation();
    event.preventDefault();
  }, { capture: true });

  // Capture phase: hears every interaction first, even ones a control handles itself.
  for (const type of WAKE_EVENTS) document.addEventListener(type, wake, { capture: true, passive: true });

  return {
    // Only on the live view: the start and safety screens never fade.
    start() {
      active = true;
      wake();
    },
    stop() {
      active = false;
      clearTimeout(timer);
      document.body.classList.remove('idle');
    },
  };
}
