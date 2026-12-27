import { describe, expect, it } from 'vitest';
import {
  ERROR_QUEUE_KEY,
  ERROR_QUEUE_LEGACY_KEY,
  loadErrorQueue,
  migrateErrorQueueV1,
  parseErrorQueue,
  removeAnsweredFromQueue,
  saveErrorQueue,
  upsertMissedQuestions,
} from '../lib/errorQueue';

function stubStorage() {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  // @ts-expect-error test stub
  globalThis.window = { localStorage: storage };
  return store;
}

describe('error queue migration', () => {
  it('migra array v1 a schemaVersion 2', () => {
    const migrated = migrateErrorQueueV1(
      [
        {
          questionId: 'caba-q1',
          bankId: 'caba-b1',
          jurisdictionId: 'ar-caba',
          jurisdictionSlug: 'caba',
          topic: 'semaforos',
          addedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      '2026-10-21T00:00:00.000Z',
    );
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.items).toHaveLength(1);
    expect(migrated.items[0].missCount).toBe(1);
    expect(migrated.items[0].lastMissedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('parseErrorQueue migra objeto v1', () => {
    const raw = JSON.stringify({
      schemaVersion: 1,
      items: [
        {
          questionId: 'x1',
          bankId: 'caba-b1',
          jurisdictionId: 'ar-caba',
          jurisdictionSlug: 'caba',
          topic: 'luces',
        },
      ],
    });
    const store = parseErrorQueue(raw, '2026-10-21T12:00:00.000Z');
    expect(store.schemaVersion).toBe(2);
    expect(store.items[0].questionId).toBe('x1');
  });

  it('loadErrorQueue migra clave legacy y escribe v2', () => {
    const map = stubStorage();
    map.set(
      ERROR_QUEUE_LEGACY_KEY,
      JSON.stringify([
        {
          questionId: 'legacy-1',
          bankId: 'caba-b1',
          jurisdictionId: 'ar-caba',
          jurisdictionSlug: 'caba',
          topic: 'alcohol',
          addedAt: '2026-02-01T00:00:00.000Z',
        },
      ]),
    );

    const loaded = loadErrorQueue();
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.value.schemaVersion).toBe(2);
    expect(loaded.value.items[0].questionId).toBe('legacy-1');
    expect(map.has(ERROR_QUEUE_LEGACY_KEY)).toBe(false);
    expect(map.get(ERROR_QUEUE_KEY)).toContain('"schemaVersion":2');

    // @ts-expect-error cleanup
    delete globalThis.window;
  });
});

describe('error queue mutations', () => {
  it('upsert incrementa missCount y remove saca la pregunta', () => {
    let store = migrateErrorQueueV1([]);
    store = upsertMissedQuestions(
      store,
      [
        {
          questionId: 'q1',
          bankId: 'caba-b1',
          jurisdictionId: 'ar-caba',
          jurisdictionSlug: 'caba',
          topic: 'semaforos',
        },
      ],
      '2026-10-21T10:00:00.000Z',
    );
    store = upsertMissedQuestions(
      store,
      [
        {
          questionId: 'q1',
          bankId: 'caba-b1',
          jurisdictionId: 'ar-caba',
          jurisdictionSlug: 'caba',
          topic: 'semaforos',
        },
      ],
      '2026-10-21T11:00:00.000Z',
    );
    expect(store.items[0].missCount).toBe(2);
    expect(store.items[0].lastMissedAt).toBe('2026-10-21T11:00:00.000Z');

    store = removeAnsweredFromQueue(store, 'q1');
    expect(store.items).toHaveLength(0);
  });

  it('save/load redondo en localStorage', () => {
    stubStorage();
    const initial = migrateErrorQueueV1([
      {
        questionId: 'q2',
        bankId: 'argentina-b1',
        jurisdictionId: 'ar-nacional',
        jurisdictionSlug: 'argentina',
        topic: 'luces',
        addedAt: '2026-03-01T00:00:00.000Z',
      },
    ]);
    expect(saveErrorQueue(initial).ok).toBe(true);
    const loaded = loadErrorQueue();
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.value.items[0].questionId).toBe('q2');

    // @ts-expect-error cleanup
    delete globalThis.window;
  });
});
