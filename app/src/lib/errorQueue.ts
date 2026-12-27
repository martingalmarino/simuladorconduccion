import type { JurisdictionId } from '../types/content';

export const ERROR_QUEUE_KEY = 'tdc.errorQueue';
export const ERROR_QUEUE_LEGACY_KEY = 'tdc.errorQueue.v1';
export const ERROR_QUEUE_SCHEMA_VERSION = 2 as const;

export interface ErrorQueueItem {
  questionId: string;
  bankId: string;
  jurisdictionId: JurisdictionId;
  jurisdictionSlug: string;
  topic: string;
  addedAt: string;
  lastMissedAt: string;
  missCount: number;
}

export interface ErrorQueueStore {
  schemaVersion: typeof ERROR_QUEUE_SCHEMA_VERSION;
  updatedAt: string;
  items: ErrorQueueItem[];
}

export type StorageResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: 'unavailable' | 'corrupt' };

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const testKey = '__tdc_error_queue_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

function emptyStore(now = new Date().toISOString()): ErrorQueueStore {
  return {
    schemaVersion: ERROR_QUEUE_SCHEMA_VERSION,
    updatedAt: now,
    items: [],
  };
}

/** Migra un payload v1 (array plano o { schemaVersion: 1, items }) a v2. */
export function migrateErrorQueueV1(raw: unknown, now = new Date().toISOString()): ErrorQueueStore {
  const items: ErrorQueueItem[] = [];

  const sourceItems = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === 'object' &&
        Array.isArray((raw as { items?: unknown }).items)
      ? (raw as { items: unknown[] }).items
      : [];

  for (const entry of sourceItems) {
    if (!entry || typeof entry !== 'object') continue;
    const row = entry as Record<string, unknown>;
    if (typeof row.questionId !== 'string' || typeof row.bankId !== 'string') continue;
    if (typeof row.jurisdictionId !== 'string' || typeof row.jurisdictionSlug !== 'string') {
      continue;
    }
    const addedAt =
      typeof row.addedAt === 'string'
        ? row.addedAt
        : typeof row.lastMissedAt === 'string'
          ? row.lastMissedAt
          : now;
    items.push({
      questionId: row.questionId,
      bankId: row.bankId,
      jurisdictionId: row.jurisdictionId as JurisdictionId,
      jurisdictionSlug: row.jurisdictionSlug,
      topic: typeof row.topic === 'string' ? row.topic : 'sin-tema',
      addedAt,
      lastMissedAt: typeof row.lastMissedAt === 'string' ? row.lastMissedAt : addedAt,
      missCount: typeof row.missCount === 'number' && row.missCount > 0 ? row.missCount : 1,
    });
  }

  return {
    schemaVersion: ERROR_QUEUE_SCHEMA_VERSION,
    updatedAt: now,
    items,
  };
}

export function parseErrorQueue(raw: string | null, now = new Date().toISOString()): ErrorQueueStore {
  if (!raw) return emptyStore(now);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('corrupt');
  }

  if (Array.isArray(parsed)) {
    return migrateErrorQueueV1(parsed, now);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('corrupt');
  }

  const obj = parsed as { schemaVersion?: unknown; items?: unknown };
  if (obj.schemaVersion === 1 || obj.schemaVersion === undefined) {
    return migrateErrorQueueV1(obj, now);
  }
  if (obj.schemaVersion !== ERROR_QUEUE_SCHEMA_VERSION) {
    throw new Error('incompatible');
  }
  if (!Array.isArray(obj.items)) {
    throw new Error('corrupt');
  }

  return migrateErrorQueueV1(
    { schemaVersion: 1, items: obj.items },
    typeof (obj as { updatedAt?: string }).updatedAt === 'string'
      ? (obj as { updatedAt: string }).updatedAt
      : now,
  );
}

export function loadErrorQueue(): StorageResult<ErrorQueueStore> {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };

  try {
    const current = storage.getItem(ERROR_QUEUE_KEY);
    const legacy = storage.getItem(ERROR_QUEUE_LEGACY_KEY);
    let store: ErrorQueueStore;

    if (current) {
      store = parseErrorQueue(current);
    } else if (legacy) {
      store = parseErrorQueue(legacy);
    } else {
      store = emptyStore();
    }

    // Persist migrated v2 and drop legacy key when needed.
    if (legacy || (current && !current.includes('"schemaVersion":2'))) {
      storage.setItem(ERROR_QUEUE_KEY, JSON.stringify(store));
      if (legacy) storage.removeItem(ERROR_QUEUE_LEGACY_KEY);
    }

    return { ok: true, value: store };
  } catch {
    try {
      storage.removeItem(ERROR_QUEUE_KEY);
      storage.removeItem(ERROR_QUEUE_LEGACY_KEY);
    } catch {
      /* ignore */
    }
    return { ok: false, reason: 'corrupt' };
  }
}

export function saveErrorQueue(store: ErrorQueueStore): StorageResult<true> {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    const next: ErrorQueueStore = {
      ...store,
      schemaVersion: ERROR_QUEUE_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(ERROR_QUEUE_KEY, JSON.stringify(next));
    storage.removeItem(ERROR_QUEUE_LEGACY_KEY);
    return { ok: true, value: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export function upsertMissedQuestions(
  store: ErrorQueueStore,
  misses: Omit<ErrorQueueItem, 'addedAt' | 'lastMissedAt' | 'missCount'>[],
  now = new Date().toISOString(),
): ErrorQueueStore {
  const byId = new Map(store.items.map((item) => [item.questionId, { ...item }]));
  for (const miss of misses) {
    const existing = byId.get(miss.questionId);
    if (existing) {
      existing.lastMissedAt = now;
      existing.missCount += 1;
      existing.topic = miss.topic;
      existing.bankId = miss.bankId;
      existing.jurisdictionId = miss.jurisdictionId;
      existing.jurisdictionSlug = miss.jurisdictionSlug;
      byId.set(miss.questionId, existing);
    } else {
      byId.set(miss.questionId, {
        ...miss,
        addedAt: now,
        lastMissedAt: now,
        missCount: 1,
      });
    }
  }
  return {
    schemaVersion: ERROR_QUEUE_SCHEMA_VERSION,
    updatedAt: now,
    items: [...byId.values()],
  };
}

export function removeAnsweredFromQueue(
  store: ErrorQueueStore,
  questionId: string,
  now = new Date().toISOString(),
): ErrorQueueStore {
  return {
    schemaVersion: ERROR_QUEUE_SCHEMA_VERSION,
    updatedAt: now,
    items: store.items.filter((item) => item.questionId !== questionId),
  };
}

export function clearErrorQueue(): StorageResult<true> {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    storage.removeItem(ERROR_QUEUE_KEY);
    storage.removeItem(ERROR_QUEUE_LEGACY_KEY);
    return { ok: true, value: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
