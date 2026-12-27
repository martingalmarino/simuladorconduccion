import type { ScoreSummary, SessionAnswerMap } from '../types/content';
import type { EliminatoriaRule } from '../types/examComposition';
import { computeScore, gradeAnswer } from './engine';
import { evaluateAttemptOutcome } from './examProfiles';

export interface TopicPerformance {
  topic: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
}

export interface AttemptResult extends ScoreSummary {
  topicPerformance: TopicPerformance[];
  outcome: 'pass' | 'fail' | 'none';
  passMark: number | null;
  usesOfficialThreshold: boolean;
  failedEliminatoryIds: string[];
}

export function computeTopicPerformance(
  questionIds: readonly string[],
  answers: SessionAnswerMap,
  correctById: ReadonlyMap<string, string>,
  topicsById: ReadonlyMap<string, string>,
): TopicPerformance[] {
  const byTopic = new Map<string, TopicPerformance>();

  for (const id of questionIds) {
    const topic = topicsById.get(id) ?? 'sin-tema';
    const row = byTopic.get(topic) ?? {
      topic,
      total: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
    };
    row.total += 1;
    const selected = answers[id];
    const expected = correctById.get(id);
    if (expected === undefined || selected == null) {
      row.unanswered += 1;
    } else if (gradeAnswer(selected, expected)) {
      row.correct += 1;
    } else {
      row.incorrect += 1;
    }
    byTopic.set(topic, row);
  }

  return [...byTopic.values()].sort((a, b) => a.topic.localeCompare(b.topic, 'es'));
}

export function buildAttemptResult(input: {
  questionIds: readonly string[];
  answers: SessionAnswerMap;
  correctById: ReadonlyMap<string, string>;
  topicsById: ReadonlyMap<string, string>;
  passMark: number | null;
  usesOfficialThreshold: boolean;
  eliminatoriaRule?: EliminatoriaRule | null;
  eliminatoryQuestionIds?: readonly string[];
}): AttemptResult {
  const summary = computeScore(
    input.questionIds,
    input.answers,
    input.correctById,
    input.topicsById,
  );
  const { outcome, failedEliminatoryIds } = evaluateAttemptOutcome({
    correct: summary.correct,
    passMark: input.passMark,
    usesOfficialThreshold: input.usesOfficialThreshold,
    eliminatoriaRule: input.eliminatoriaRule ?? null,
    eliminatoryQuestionIds: input.eliminatoryQuestionIds ?? [],
    answers: input.answers,
    correctById: input.correctById,
  });
  return {
    ...summary,
    topicPerformance: computeTopicPerformance(
      input.questionIds,
      input.answers,
      input.correctById,
      input.topicsById,
    ),
    outcome,
    passMark: input.passMark,
    usesOfficialThreshold: input.usesOfficialThreshold,
    failedEliminatoryIds,
  };
}
