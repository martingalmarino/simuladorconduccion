import type { PracticeHistoryEntry, PracticeSession } from '../types/content';
import { appendHistory, saveSession, type StorageResult } from './session';

/** Marca el intento como terminado (timeout o cierre normal) sin tocar storage. */
export function markSessionFinished(
  session: PracticeSession,
  timedOut: boolean,
  finishedAt: string = new Date().toISOString(),
): PracticeSession {
  return {
    ...session,
    status: 'finished',
    finishedAt,
    timedOut,
  };
}

export type FinishedAttemptSummary = {
  topicPerformance?: PracticeHistoryEntry['topicPerformance'];
  outcome?: 'pass' | 'fail' | 'none';
  failedEliminatoryIds?: string[];
  correct: number;
  unanswered: number;
  percentage: number;
};

/**
 * Persiste el resultado cerrado y registra el historial una sola vez por attemptId.
 * Las recargas posteriores deben reabrir este payload, no volver a finalizar.
 */
export function persistFinishedAttempt(
  finished: PracticeSession,
  summary: FinishedAttemptSummary,
): {
  save: StorageResult<true>;
  history: StorageResult<true>;
  historyEntry: PracticeHistoryEntry;
} {
  const historyEntry: PracticeHistoryEntry = {
    attemptId: finished.attemptId,
    exam: finished.mode === 'simulacro' && finished.usesOfficialThreshold &&
      finished.passMark != null && (summary.outcome === 'pass' || summary.outcome === 'fail')
      ? {
          profile: finished.examProfileId,
          minimum: finished.passMark,
          passed: summary.outcome === 'pass',
          failedEliminatory: summary.failedEliminatoryIds?.length ?? 0,
          eliminatoryRule: finished.eliminatoriaRule,
          timedOut: finished.timedOut,
          timeLimit: finished.timeLimitSeconds,
        }
      : undefined,
    bankId: finished.bankId,
    jurisdictionLabel: finished.jurisdictionLabel,
    mode: finished.mode,
    questionCount: finished.questionCount,
    topicPerformance: summary.topicPerformance,
    correctCount: summary.correct,
    unansweredCount: summary.unanswered,
    percentage: summary.percentage,
    finishedAt: finished.finishedAt ?? new Date().toISOString(),
  };
  const save = saveSession(finished);
  const history = appendHistory(historyEntry);
  return { save, history, historyEntry };
}
