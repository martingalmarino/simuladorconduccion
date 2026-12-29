import { ERROR_QUEUE_KEY, ERROR_QUEUE_LEGACY_KEY } from './errorQueue';
import type {
  PracticeHistoryEntry,
  PracticeSession,
  SessionAnswerMap,
} from '../types/content';

/** Clave versionada: subir aquí + schemaVersion al cambiar el shape persistido. */
const SESSION_PREFIX = 'tdc.session.v3.';
const SESSION_LEGACY_PREFIXES = ['tdc.session.v2.', 'tdc.session.v1.'] as const;
const HISTORY_KEY = 'tdc.history.v1';
export const CURRENT_SESSION_SCHEMA = 3;

export type StorageResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: 'unavailable' | 'corrupt' | 'incompatible' };

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const testKey = '__tdc_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sessionStorageKey(jurisdictionSlug: string): string {
  return `${SESSION_PREFIX}${jurisdictionSlug}`;
}

function legacySessionKeys(jurisdictionSlug: string): string[] {
  return SESSION_LEGACY_PREFIXES.map((prefix) => `${prefix}${jurisdictionSlug}`);
}

export function loadSession(
  jurisdictionSlug: string,
  expectedContentVersion: string,
): StorageResult<PracticeSession | null> {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };

  const key = sessionStorageKey(jurisdictionSlug);
  const legacyKeys = legacySessionKeys(jurisdictionSlug);
  const raw = storage.getItem(key) ?? legacyKeys.map((k) => storage.getItem(k)).find(Boolean) ?? null;
  if (!raw) return { ok: true, value: null };

  try {
    const parsed = JSON.parse(raw) as PracticeSession & { schemaVersion?: number };
    if (parsed.schemaVersion !== CURRENT_SESSION_SCHEMA) {
      storage.removeItem(key);
      for (const legacyKey of legacyKeys) storage.removeItem(legacyKey);
      return { ok: false, reason: 'incompatible' };
    }
    if (parsed.contentVersion !== expectedContentVersion) {
      storage.removeItem(key);
      for (const legacyKey of legacyKeys) storage.removeItem(legacyKey);
      return { ok: false, reason: 'incompatible' };
    }
    if (parsed.jurisdictionSlug !== jurisdictionSlug) {
      storage.removeItem(key);
      for (const legacyKey of legacyKeys) storage.removeItem(legacyKey);
      return { ok: false, reason: 'corrupt' };
    }
    for (const legacyKey of legacyKeys) {
      if (storage.getItem(legacyKey)) {
        storage.removeItem(legacyKey);
        storage.setItem(key, JSON.stringify(parsed));
      }
    }
    return { ok: true, value: parsed };
  } catch {
    try {
      storage.removeItem(key);
      for (const legacyKey of legacyKeys) storage.removeItem(legacyKey);
    } catch {
      /* ignore */
    }
    return { ok: false, reason: 'corrupt' };
  }
}

export function saveSession(session: PracticeSession): StorageResult<true> {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    storage.setItem(sessionStorageKey(session.jurisdictionSlug), JSON.stringify(session));
    return { ok: true, value: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export function clearSession(jurisdictionSlug: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(sessionStorageKey(jurisdictionSlug));
    for (const legacyKey of legacySessionKeys(jurisdictionSlug)) {
      storage.removeItem(legacyKey);
    }
  } catch {
    /* ignore */
  }
}

export function loadHistory(): StorageResult<PracticeHistoryEntry[]> {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  const raw = storage.getItem(HISTORY_KEY);
  if (!raw) return { ok: true, value: [] };
  try {
    const parsed = JSON.parse(raw) as PracticeHistoryEntry[];
    if (!Array.isArray(parsed)) {
      storage.removeItem(HISTORY_KEY);
      return { ok: false, reason: 'corrupt' };
    }
    return { ok: true, value: parsed };
  } catch {
    try {
      storage.removeItem(HISTORY_KEY);
    } catch {
      /* ignore */
    }
    return { ok: false, reason: 'corrupt' };
  }
}

export function appendHistory(entry: PracticeHistoryEntry): StorageResult<true> {
  const current = loadHistory();
  if (!current.ok) return { ok: false, reason: current.reason };
  // Idempotente: un mismo attemptId no se duplica al recargar resultados.
  if (current.value.some((item) => item.attemptId === entry.attemptId)) {
    return { ok: true, value: true };
  }
  const next = [entry, ...current.value].slice(0, 20);
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    storage.setItem(HISTORY_KEY, JSON.stringify(next));
    return { ok: true, value: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export function clearHistory(): StorageResult<true> {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  try {
    storage.removeItem(HISTORY_KEY);
    return { ok: true, value: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export function emptyAnswers(questionIds: readonly string[]): SessionAnswerMap {
  return Object.fromEntries(questionIds.map((id) => [id, null]));
}

/** Only remove practice data, including sessions from older releases. */
export function clearPracticeData(): StorageResult<true> {
  try {
    const storage = window.localStorage;
    const prefixes = [SESSION_PREFIX, ...SESSION_LEGACY_PREFIXES];
    const keys = [HISTORY_KEY, ERROR_QUEUE_KEY, ERROR_QUEUE_LEGACY_KEY];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && prefixes.some(prefix => key.startsWith(prefix))) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
    return { ok: true, value: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
