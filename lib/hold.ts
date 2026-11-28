export interface Hold {
  press(now: number): void;
  release(now: number): void;
  progress(now: number): number;
  reset(): void;
}

export function createHold(totalMs: number): Hold {
  let banked = 0;
  let pressedAt: number | null = null;
  return {
    press(now) {
      if (pressedAt === null) pressedAt = now;
    },
    release(now) {
      if (pressedAt === null) return;
      banked += Math.max(0, now - pressedAt);
      pressedAt = null;
    },
    progress(now) {
      const live = pressedAt === null ? 0 : Math.max(0, now - pressedAt);
      return Math.min(1, (banked + live) / totalMs);
    },
    reset() {
      banked = 0;
      pressedAt = null;
    },
  };
}
