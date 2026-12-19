// Keeps the screen on while the camera runs, so a mounted phone doesn't dim or lock mid-drive.
// The browser drops the lock whenever the page is hidden, so it is asked for again on return.
// Where the Screen Wake Lock API is missing (e.g. iOS before 16.4) or refuses (e.g. battery
// saver), nothing happens: the screen just follows the phone's usual sleep timer.

export function createWakeLock() {
  let wanted = false;
  let lock = null; // the WakeLockSentinel while held
  let asking = false;

  async function acquire() {
    if (!wanted || lock || asking || document.hidden || !('wakeLock' in navigator)) return;
    asking = true;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      // Released by the browser (page hidden) or by us.
      sentinel.addEventListener('release', () => {
        if (lock === sentinel) lock = null;
      });
      lock = sentinel;
      if (!wanted) release(); // turned off while the request was pending
    } catch {
      // Refused: see above.
    } finally {
      asking = false;
    }
  }

  // Forgets the lock at once rather than when its "release" event comes, so a quick
  // off-then-on asks for a new one.
  function release() {
    const held = lock;
    lock = null;
    held?.release();
  }

  document.addEventListener('visibilitychange', acquire);

  return {
    set(on) {
      wanted = on;
      if (on) acquire();
      else release();
    },
  };
}
