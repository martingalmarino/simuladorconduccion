import type { PracticeModeId, PracticeSession } from '../types/content';
import { clearSession, loadSession, type StorageResult } from './session';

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
}): ResumeDecision {
  const load = input.load ?? loadSession;
  const clear = input.clear ?? clearSession;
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

  if (session.status === 'finished') {
    // Resultado persistido hasta “Nuevo intento”: no arrancar timer ni fresh.
    if (
      input.expectedMode != null &&
      session.mode !== input.expectedMode
    ) {
      clear(input.jurisdictionSlug);
      return { action: 'fresh', reason: 'mode-mismatch' };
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

  if (
    input.topicFilter !== undefined &&
    input.topicFilter != null &&
    session.topicFilter !== input.topicFilter
  ) {
    clear(input.jurisdictionSlug);
    return { action: 'fresh', reason: 'topic-mismatch' };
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
