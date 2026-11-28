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
      await lock.release().catch(() => {});
    }
  } catch {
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
  }
}
