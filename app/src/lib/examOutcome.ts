import type { SessionAnswerMap } from '../types/content';
import type { EliminatoriaRule } from '../types/examComposition';
import { gradeAnswer } from './engine';

export function evaluatePassFail(
  correct: number,
  passMark: number | null,
  usesOfficialThreshold: boolean,
): 'pass' | 'fail' | 'none' {
  if (!usesOfficialThreshold || passMark == null) return 'none';
  return correct >= passMark ? 'pass' : 'fail';
}

export function findFailedEliminatoryIds(input: {
  eliminatoryQuestionIds: readonly string[];
  answers: SessionAnswerMap;
  correctById: ReadonlyMap<string, string>;
}): string[] {
  const failed: string[] = [];
  for (const id of input.eliminatoryQuestionIds) {
    const expected = input.correctById.get(id);
    const selected = input.answers[id];
    if (expected === undefined || selected == null || !gradeAnswer(selected, expected)) {
      failed.push(id);
    }
  }
  return failed;
}

/**
 * Umbral numérico + regla opcional de eliminatorias.
 * Con `all_must_be_correct`, fallar una eliminatoria implica fail aunque se alcance el passMark.
 */
export function evaluateAttemptOutcome(input: {
  correct: number;
  passMark: number | null;
  usesOfficialThreshold: boolean;
  eliminatoriaRule: EliminatoriaRule | null;
  eliminatoryQuestionIds: readonly string[];
  answers: SessionAnswerMap;
  correctById: ReadonlyMap<string, string>;
}): {
  outcome: 'pass' | 'fail' | 'none';
  failedEliminatoryIds: string[];
} {
  const failedEliminatoryIds =
    input.eliminatoriaRule === 'all_must_be_correct'
      ? findFailedEliminatoryIds({
          eliminatoryQuestionIds: input.eliminatoryQuestionIds,
          answers: input.answers,
          correctById: input.correctById,
        })
      : [];

  if (!input.usesOfficialThreshold || input.passMark == null) {
    return { outcome: 'none', failedEliminatoryIds };
  }

  if (failedEliminatoryIds.length > 0) {
    return { outcome: 'fail', failedEliminatoryIds };
  }

  return {
    outcome: evaluatePassFail(input.correct, input.passMark, true),
    failedEliminatoryIds,
  };
}
