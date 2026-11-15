export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

/** Storage can be missing or throw (private mode, blocked cookies); swallow it all. */
export function safeStore(storage: () => Storage): KeyValueStore {
  return {
    get(key) {
      try {
        return storage().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        storage().setItem(key, value);
      } catch {
        // ignore
      }
    },
    remove(key) {
      try {
        storage().removeItem(key);
      } catch {
        // ignore
      }
    },
  };
}
