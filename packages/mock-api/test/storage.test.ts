import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRecords, memoryStore, PREFIX, StorageError, withText } from '../src/storage';

const guard = withText<{ id: string }>('id');
beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe('mock storage', () => {
  it('writes each record under the prefix and lists them', () => {
    const store = memoryStore();
    const records = createRecords(store, '1');
    records.write('action:a', { id: 'a' });
    records.write('action:b', { id: 'b' });

    expect(store.keys()).toContain(`${PREFIX}action:a`);
    expect(records.list('action:', guard)).toEqual([{ id: 'a' }, { id: 'b' }]);
  });

  it('keeps nothing of a refused write', () => {
    const store = memoryStore();
    const records = createRecords(store, '1');
    records.write('action:a', { id: 'a' });
    const full = {
      ...store,
      set: () => {
        throw new Error('quota');
      },
    };

    expect(() => createRecords(full, '1').write('action:b', { id: 'b' })).toThrow(StorageError);
    expect(records.list('action:', guard)).toEqual([{ id: 'a' }]);
    expect(console.error).toHaveBeenCalled();
  });

  it.each([
    ['another seed version', `${PREFIX}version`, '0'],
    ['text that is not JSON', `${PREFIX}action:a`, '{'],
    ['a record of the wrong shape', `${PREFIX}action:a`, '{"id":1}'],
  ])('asks for a reset and discards nothing for %s', (_case, key, value) => {
    const store = memoryStore();
    store.set(key, value);
    const records = createRecords(store, '1');

    const readAll = () => {
      records.list('action:', guard);
      records.read('action:a', guard);
    };
    expect(readAll).toThrow('Reset the demo data');
    expect(store.get(key)).toBe(value);
  });

  it('clears only its own keys', () => {
    const store = memoryStore();
    store.set('other', 'kept');
    const records = createRecords(store, '1');
    records.write('action:a', { id: 'a' });
    records.clear();

    expect(store.keys()).toEqual(['other']);
  });
});
