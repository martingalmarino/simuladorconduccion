import type { PracticeModeId, PracticeSession } from '../types/content';
import {
  clearSession,
  loadHistory,
  loadSession,
  saveSession,
  type StorageResult,
} from './session';

/** Cuánto tiempo se reabre el resultado terminado tras recargar (24 h). */
export const FINISHED_RESULT_TTL_MS = 24 * 60 * 60 * 1000;

export type ResumeDecision =
  | { action: 'fresh'; reason: string }
  | { action: 'resume'; session: PracticeSession }
  | { action: 'timeout'; session: PracticeSession }
  /** Intento ya cerrado: volver a mostrar el resultado sin reiniciar el timer. */
  | { action: 'show-results'; session: PracticeSession };

export function sessionHasValidQuestionIds(
  session: PracticeSession,
  availableQuestionIds: ReadonlySet<string>,
): boolean {
  if (!Array.isArray(session.questionIds) || session.questionIds.length === 0) {
    return false;
  }
  if (!Array.isArray(session.questions) || session.questions.length === 0) {
    return false;
  }
  if (session.questionIds.length !== session.questions.length) {
    return false;
  }
  if (session.questionCount !== session.questionIds.length) {
    return false;
  }
  for (let i = 0; i < session.questionIds.length; i += 1) {
    const id = session.questionIds[i];
    if (!id || session.questions[i]?.id !== id) return false;
    if (!availableQuestionIds.has(id)) return false;
  }
  return true;
}

export function isDeadlineExpired(
  deadlineAt: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!deadlineAt) return false;
  const deadlineMs = Date.parse(deadlineAt);
  if (Number.isNaN(deadlineMs)) return true;
  return deadlineMs <= nowMs;
}

function parseTimestampMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Referencia de cierre del resultado: finishedAt, o deadlineAt / historial si faltaba.
 * Sin ninguna referencia válida → null (se trata como vencido).
 */
export function resolveFinishedAtMs(
  session: PracticeSession,
  historyFinishedAt?: string | null,
): number | null {
  return (
    parseTimestampMs(session.finishedAt) ??
    parseTimestampMs(session.deadlineAt) ??
    parseTimestampMs(historyFinishedAt) ??
    null
  );
}

export function isFinishedResultExpired(
  finishedAtMs: number | null,
  nowMs: number = Date.now(),
  ttlMs: number = FINISHED_RESULT_TTL_MS,
): boolean {
  if (finishedAtMs == null) return true;
  return nowMs - finishedAtMs > ttlMs;
}

/**
 * Decide si reanudar un intento activo, cortarlo por tiempo vencido o empezar de cero.
 * Ignora datos inválidos/stale con seguridad (limpia la clave versionada).
 */
export function decideSessionResume(input: {
  jurisdictionSlug: string;
  contentVersion: string;
  availableQuestionIds: ReadonlySet<string>;
  /** Si se indica, solo reanuda intentos de ese modo (p. ej. simulacro en /simulacro/). */
  expectedMode?: PracticeModeId;
  topicFilter?: string | null;
  nowMs?: number;
  load?: typeof loadSession;
  clear?: typeof clearSession;
  save?: typeof saveSession;
  history?: typeof loadHistory;
}): ResumeDecision {
  const load = input.load ?? loadSession;
  const clear = input.clear ?? clearSession;
  const save = input.save ?? saveSession;
  const historyLoader = input.history ?? loadHistory;
  const nowMs = input.nowMs ?? Date.now();

  const loaded: StorageResult<PracticeSession | null> = load(
    input.jurisdictionSlug,
    input.contentVersion,
  );

  if (!loaded.ok) {
    return { action: 'fresh', reason: loaded.reason };
  }
  if (!loaded.value) {
    return { action: 'fresh', reason: 'empty' };
  }

  const session = loaded.value;

  if (
    input.topicFilter !== undefined &&
    input.topicFilter != null &&
    session.topicFilter !== input.topicFilter
  ) {
    clear(input.jurisdictionSlug);
    return { action: 'fresh', reason: 'topic-mismatch' };
  }

  if (session.status === 'finished') {
    // Resultado persistido hasta “Nuevo intento” o hasta vencer el TTL de 24 h.
    if (
      input.expectedMode != null &&
      session.mode !== input.expectedMode
    ) {
      clear(input.jurisdictionSlug);
      return { action: 'fresh', reason: 'mode-mismatch' };
    }

    let historyFinishedAt: string | null = null;
    if (!parseTimestampMs(session.finishedAt)) {
      const hist = historyLoader();
      if (hist.ok) {
        historyFinishedAt =
          hist.value.find((entry) => entry.attemptId === session.attemptId)?.finishedAt ??
          null;
      }
    }

    const finishedAtMs = resolveFinishedAtMs(session, historyFinishedAt);
    if (isFinishedResultExpired(finishedAtMs, nowMs)) {
      clear(input.jurisdictionSlug);
      return { action: 'fresh', reason: 'finished-expired' };
    }

    // Datos viejos sin finishedAt: persistir la referencia resuelta (sin tocar historial).
    if (!parseTimestampMs(session.finishedAt) && finishedAtMs != null) {
      const withFinishedAt: PracticeSession = {
        ...session,
        finishedAt: new Date(finishedAtMs).toISOString(),
      };
      save(withFinishedAt);
      return { action: 'show-results', session: withFinishedAt };
    }

    return { action: 'show-results', session };
  }

  if (session.status !== 'active') {
    clear(input.jurisdictionSlug);
    return { action: 'fresh', reason: 'unknown-status' };
  }

  if (input.expectedMode != null && session.mode !== input.expectedMode) {
    clear(input.jurisdictionSlug);
    return { action: 'fresh', reason: 'mode-mismatch' };
  }

  if (!sessionHasValidQuestionIds(session, input.availableQuestionIds)) {
    clear(input.jurisdictionSlug);
    return { action: 'fresh', reason: 'stale-ids' };
  }

  if (isDeadlineExpired(session.deadlineAt, nowMs)) {
    return { action: 'timeout', session };
  }

  return { action: 'resume', session };
}

/** Construye el set de IDs disponibles del banco (+ fuentes de composición). */
export function collectAvailableQuestionIds(
  questions: readonly { id: string }[],
  compositionSources?: ReadonlyMap<string, readonly { id: string }[]>,
): Set<string> {
  const ids = new Set(questions.map((q) => q.id));
  if (compositionSources) {
    for (const sourceQuestions of compositionSources.values()) {
      for (const q of sourceQuestions) ids.add(q.id);
    }
  }
  return ids;
}
