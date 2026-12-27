import type { ScoreSummary, SessionAnswerMap } from '../types/content';
import { computeScore, gradeAnswer } from './engine';
import { evaluatePassFail } from './examProfiles';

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
}): AttemptResult {
  const summary = computeScore(
    input.questionIds,
    input.answers,
    input.correctById,
    input.topicsById,
  );
  return {
    ...summary,
    topicPerformance: computeTopicPerformance(
      input.questionIds,
      input.answers,
      input.correctById,
      input.topicsById,
    ),
    outcome: evaluatePassFail(
      summary.correct,
      input.passMark,
      input.usesOfficialThreshold,
    ),
    passMark: input.passMark,
    usesOfficialThreshold: input.usesOfficialThreshold,
  };
}
