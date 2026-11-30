/** Mock data lives under one prefix, one key per record (research R3). */
export const PREFIX = 'inventory-mock:';

export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
}

export function memoryStore(): KeyValueStore {
  const entries = new Map<string, string>();
  return {
    get: (key) => entries.get(key) ?? null,
    set: (key, value) => void entries.set(key, value),
    remove: (key) => void entries.delete(key),
    keys: () => [...entries.keys()],
  };
}

export function localStore(storage: Storage): KeyValueStore {
  return {
    get: (key) => storage.getItem(key),
    set: (key, value) => storage.setItem(key, value),
    remove: (key) => storage.removeItem(key),
    keys: () => Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? ''),
  };
}

/** The message is safe to return to the caller. */
export class StorageError extends Error {
  override readonly name = 'StorageError';
}

const UNREADABLE = 'The demo data cannot be read. Reset the demo data.';
const REFUSED = 'The change could not be saved in this browser.';

function fail(message: string, detail: unknown): never {
  console.error(`inventory mock: ${message}`, detail);
  throw new StorageError(message);
}

export type Guard<T> = (value: unknown) => value is T;

/** Accepts an object that has a text value for each named field. */
export function withText<T>(...fields: (keyof T & string)[]): Guard<T> {
  return (value): value is T =>
    typeof value === 'object' &&
    value !== null &&
    fields.every((field) => typeof (value as Record<string, unknown>)[field] === 'string');
}

/**
 * Reads and writes records. Data of another seed version, or that cannot be read,
 * is reported and left alone: nothing is discarded except by clear().
 */
export function createRecords(store: KeyValueStore, seedVersion: string) {
  const versionKey = `${PREFIX}version`;

  function checkVersion(): string | null {
    const stored = store.get(versionKey);
    if (stored !== null && stored !== seedVersion) fail(UNREADABLE, `seed version ${stored}`);
    return stored;
  }

  function read<T>(key: string, guard: Guard<T>): T | null {
    checkVersion();
    const text = store.get(PREFIX + key);
    if (text === null) return null;
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch (error) {
      fail(UNREADABLE, error);
    }
    if (!guard(value)) fail(UNREADABLE, key);
    return value;
  }

  return {
    read,
    list<T>(keyPrefix: string, guard: Guard<T>): T[] {
      checkVersion();
      return store
        .keys()
        .filter((key) => key.startsWith(PREFIX + keyPrefix))
        .flatMap((key) => read(key.slice(PREFIX.length), guard) ?? []);
    },
    /** One write per record, so a refused write leaves nothing partly saved. */
    write(key: string, value: unknown): void {
      const stored = checkVersion();
      try {
        if (stored === null) store.set(versionKey, seedVersion);
        store.set(PREFIX + key, JSON.stringify(value));
      } catch (error) {
        fail(REFUSED, error);
      }
    },
    remove(key: string): void {
      store.remove(PREFIX + key);
    },
    /** Removes all mock data, and only that (constitution II). */
    clear(): void {
      for (const key of store.keys()) if (key.startsWith(PREFIX)) store.remove(key);
    },
  };
}

export type Records = ReturnType<typeof createRecords>;
