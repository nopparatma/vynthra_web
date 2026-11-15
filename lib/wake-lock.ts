/**
 * Keeps the screen on while the cards are being laid and turned (Screen Wake Lock API).
 * The browser drops the lock when the tab is hidden, so it is asked for again on return.
 * Every failure is swallowed: an unsupported browser simply lets the screen sleep.
 */

let wanted = false;
let sentinel: WakeLockSentinel | null = null;
let requesting = false;
let listening = false;

function onVisibility() {
  if (wanted && document.visibilityState === 'visible') void acquire();
}

async function acquire() {
  if (requesting || (sentinel && !sentinel.released)) return;
  const api = typeof navigator === 'undefined' ? undefined : navigator.wakeLock;
  if (!api) return;
  requesting = true;
  try {
    const lock = await api.request('screen');
    if (wanted) {
      sentinel = lock;
    } else {
      // switched off while the request was pending
      await lock.release().catch(() => {});
    }
  } catch {
    // not allowed (hidden tab, low battery, no user gesture...) or not supported
  } finally {
    requesting = false;
  }
}

function release() {
  const lock = sentinel;
  sentinel = null;
  if (lock && !lock.released) lock.release().catch(() => {});
}

export function setWakeLock(on: boolean): void {
  try {
    wanted = on;
    if (typeof document === 'undefined') return;
    if (on) {
      if (!listening) {
        document.addEventListener('visibilitychange', onVisibility);
        listening = true;
      }
      void acquire();
    } else {
      if (listening) {
        document.removeEventListener('visibilitychange', onVisibility);
        listening = false;
      }
      release();
    }
  } catch {
    // ignore
  }
}
