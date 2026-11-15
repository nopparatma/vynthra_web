import type { Card, Position } from '../types';
import { DEAL_STEP_MS, HOUSE_COUNT, MIN_REVEAL_STEP_MS } from './constants';
import type { Sleep } from './fetch-reading';

export type Phase = 'dealing' | 'revealing' | 'paused' | 'open';

/** What is kept in sessionStorage. Reading text is not part of it (it lives in the reading cache). */
export interface RitualSnapshot {
  cards: Card[];
  positions: Position[];
  placed: number;
  revealed: number;
  phase: Phase;
  readSet: number[];
  selected: number | null;
}

export interface RitualState extends RitualSnapshot {
  /** ready[i]: the reading of house i has arrived. */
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
  resume(): void;
  tapCard(i: number): void;
  markRead(i: number): void;
  dispose(): void;
}

export function newSnapshot(drawn: { cards: Card[]; positions: Position[] }): RitualSnapshot {
  return {
    cards: drawn.cards,
    positions: drawn.positions,
    placed: 0,
    revealed: 0,
    phase: 'dealing',
    readSet: [],
    selected: null,
  };
}

const SNAPSHOT_KEYS = ['placed', 'revealed', 'phase', 'readSet', 'selected'] as const;

/**
 * The 12-house ritual, after HousesController in the Flutter app: lay the cards face down one by
 * one, then turn each over once its reading is in, never faster than MIN_REVEAL_STEP_MS.
 * A failed reading pauses the ritual until resume().
 */
export function createRitual(snapshot: RitualSnapshot, deps: RitualDeps): Ritual {
  let state: RitualState = {
    ...snapshot,
    readSet: [...snapshot.readSet],
    ready: Array<boolean>(HOUSE_COUNT).fill(false),
    failed: Array<boolean>(HOUSE_COUNT).fill(false),
  };
  const readings: (string | null)[] = Array<string | null>(HOUSE_COUNT).fill(null);
  const inFlight = new Set<number>();
  const listeners = new Set<() => void>();
  /** Loops waiting for "something arrived"; woken on any arrival, a new generation or dispose. */
  let waiters: (() => void)[] = [];
  let generation = 0;
  let disposed = false;
  /** A deal/reveal loop is going; a second start() must not restart it (that would skip the pacing). */
  let running = false;

  const isCancelled = () => disposed;
  const alive = (g: number) => !disposed && g === generation;

  function update(patch: Partial<RitualState>) {
    if (disposed) return;
    const keys = Object.keys(patch) as (keyof RitualState)[];
    if (keys.every((k) => state[k] === patch[k])) return;
    const snapshotChanged = SNAPSHOT_KEYS.some((k) => k in patch && state[k] !== patch[k]);
    state = { ...state, ...patch };
    if (snapshotChanged) {
      const { cards, positions, placed, revealed, phase, readSet, selected } = state;
      deps.save({ cards, positions, placed, revealed, phase, readSet, selected });
    }
    for (const fn of [...listeners]) fn();
  }

  function wake() {
    const ws = waiters;
    waiters = [];
    for (const w of ws) w();
  }

  const changed = () => new Promise<void>((resolve) => waiters.push(resolve));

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
        wake();
      },
      () => {
        inFlight.delete(i);
        if (disposed) return;
        update({ failed: setAt(state.failed, i, true) });
        wake();
      },
    );
  }

  async function run(g: number) {
    if (state.placed < HOUSE_COUNT) update({ phase: 'dealing' });
    while (state.placed < HOUSE_COUNT) {
      await deps.sleep(DEAL_STEP_MS);
      if (!alive(g)) return;
      update({ placed: state.placed + 1 });
    }
    await revealFrom(g, state.revealed);
  }

  async function revealFrom(g: number, start: number) {
    update({ phase: 'revealing' });
    for (let i = start; i < HOUSE_COUNT; i++) {
      const shown = deps.now();
      while (readings[i] === null && !state.failed[i]) {
        await changed();
        if (!alive(g)) return;
      }
      if (readings[i] === null) {
        running = false;
        update({ phase: 'paused' });
        deps.setAwake(false);
        return;
      }
      const waited = deps.now() - shown;
      if (i > start && waited < MIN_REVEAL_STEP_MS) {
        await deps.sleep(MIN_REVEAL_STEP_MS - waited);
        if (!alive(g)) return;
      }
      update({ revealed: i + 1 });
    }
    running = false;
    update({ phase: 'open' });
    deps.setAwake(false);
  }

  function newGeneration(): number {
    generation++;
    wake();
    return generation;
  }

  function resume() {
    if (disposed || state.phase !== 'paused') return;
    for (let i = 0; i < HOUSE_COUNT; i++) fetch(i);
    const g = newGeneration();
    running = true;
    deps.setAwake(true);
    void revealFrom(g, state.revealed);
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
      if (state.phase === 'open') {
        // After a reload the snapshot has no text; bring it back (from cache) and stay put.
        for (let i = 0; i < state.revealed; i++) fetch(i);
        return;
      }
      if (state.phase === 'paused') {
        resume();
        return;
      }
      if (running) return; // already dealing/revealing: readings are already being fetched
      for (let i = 0; i < HOUSE_COUNT; i++) fetch(i);
      const g = newGeneration();
      running = true;
      deps.setAwake(true);
      void run(g);
    },
    resume,
    tapCard(i) {
      if (state.phase !== 'open') return;
      update({ selected: state.selected === i ? null : i });
    },
    markRead(i) {
      if (state.readSet.includes(i)) return;
      update({ readSet: [...state.readSet, i].sort((a, b) => a - b) });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      wake();
      deps.setAwake(false);
    },
  };
}
