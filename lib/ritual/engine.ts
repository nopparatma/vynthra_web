import type { Card, Position } from '../types';
import { HOUSE_COUNT, REVEAL_STEP_MS } from './constants';
import type { Sleep } from './fetch-reading';
import { revealOrder } from './houses';

export type Phase = 'revealing' | 'open';

export interface RitualSnapshot {
  cards: Card[];
  positions: Position[];
  focus: number | null;
  order: number[];
  revealed: number;
  phase: Phase;
  readSet: number[];
}

export interface RitualState extends RitualSnapshot {
  ready: boolean[];
  failed: boolean[];
}

export interface RitualDeps {
  fetchReading(i: number, isCancelled: () => boolean): Promise<string>;
  sleep: Sleep;
  now(): number;
  setAwake(on: boolean): void;
  save(s: RitualSnapshot): void;
}

export interface Ritual {
  getState(): RitualState;
  reading(i: number): string | null;
  subscribe(fn: () => void): () => void;
  start(): void;
  retry(i: number): void;
  markRead(i: number): void;
  dispose(): void;
}

export function newSnapshot(drawn: { cards: Card[]; positions: Position[] }, focus: number | null): RitualSnapshot {
  return {
    cards: drawn.cards,
    positions: drawn.positions,
    focus,
    order: revealOrder(focus),
    revealed: 0,
    phase: 'revealing',
    readSet: [],
  };
}

export function isRevealed(s: Pick<RitualSnapshot, 'order' | 'revealed'>, i: number): boolean {
  return s.order.indexOf(i) < s.revealed;
}

const SNAPSHOT_KEYS = ['revealed', 'phase', 'readSet'] as const;

export function createRitual(snapshot: RitualSnapshot, deps: RitualDeps): Ritual {
  let state: RitualState = {
    ...snapshot,
    order: [...snapshot.order],
    readSet: [...snapshot.readSet],
    ready: Array<boolean>(HOUSE_COUNT).fill(false),
    failed: Array<boolean>(HOUSE_COUNT).fill(false),
  };
  const readings: (string | null)[] = Array<string | null>(HOUSE_COUNT).fill(null);
  const inFlight = new Set<number>();
  const listeners = new Set<() => void>();
  let disposed = false;
  let started = false;
  let running = false;
  let awake = false;

  const isCancelled = () => disposed;

  function syncAwake() {
    if (!started || disposed) return;
    const waiting = state.ready.some((r, i) => !r && !state.failed[i]);
    const want = state.phase === 'revealing' || waiting;
    if (want === awake) return;
    awake = want;
    deps.setAwake(want);
  }

  function update(patch: Partial<RitualState>) {
    if (disposed) return;
    const keys = Object.keys(patch) as (keyof RitualState)[];
    if (keys.every((k) => state[k] === patch[k])) return;
    const snapshotChanged = SNAPSHOT_KEYS.some((k) => k in patch && state[k] !== patch[k]);
    state = { ...state, ...patch };
    if (snapshotChanged) {
      const { cards, positions, focus, order, revealed, phase, readSet } = state;
      deps.save({ cards, positions, focus, order, revealed, phase, readSet });
    }
    syncAwake();
    for (const fn of [...listeners]) fn();
  }

  function setAt(arr: boolean[], i: number, value: boolean): boolean[] {
    if (arr[i] === value) return arr;
    const next = [...arr];
    next[i] = value;
    return next;
  }

  function fetch(i: number) {
    if (readings[i] !== null || inFlight.has(i)) return;
    inFlight.add(i);
    update({ failed: setAt(state.failed, i, false) });
    deps.fetchReading(i, isCancelled).then(
      (text) => {
        inFlight.delete(i);
        if (disposed) return;
        readings[i] = text;
        update({ ready: setAt(state.ready, i, true) });
      },
      () => {
        inFlight.delete(i);
        if (disposed) return;
        update({ failed: setAt(state.failed, i, true) });
      },
    );
  }

  async function reveal() {
    if (state.revealed === 0) update({ revealed: 1 });
    while (state.revealed < HOUSE_COUNT) {
      await deps.sleep(REVEAL_STEP_MS);
      if (disposed) return;
      update({ revealed: state.revealed + 1 });
    }
    running = false;
    update({ phase: 'open' });
  }

  return {
    getState: () => state,
    reading: (i) => (disposed ? null : (readings[i] ?? null)),
    subscribe(fn) {
      if (disposed) return () => {};
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    start() {
      if (disposed) return;
      if (!started) {
        started = true;
        for (let i = 0; i < HOUSE_COUNT; i++) fetch(i);
      }
      syncAwake();
      if (state.phase !== 'revealing' || running) return;
      running = true;
      void reveal();
    },
    retry(i) {
      if (disposed || !state.failed[i]) return;
      fetch(i);
    },
    markRead(i) {
      if (state.readSet.includes(i)) return;
      update({ readSet: [...state.readSet, i].sort((a, b) => a - b) });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      if (awake) deps.setAwake(false);
      awake = false;
    },
  };
}
