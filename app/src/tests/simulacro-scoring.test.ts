import { describe, expect, it } from 'vitest';
import {
  evaluatePassFail,
  isProfileUsableForOfficialThreshold,
  resolveSimulacroConfig,
} from '../lib/examProfiles';
import { buildAttemptResult } from '../lib/scoring';
import { createPracticeSession, type PreparedQuestion } from '../lib/createSession';
import type { JurisdictionConfig } from '../types/content';

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function makePrepared(
  overrides: Partial<PreparedQuestion> & { id: string; topic: string },
): PreparedQuestion {
  return {
    jurisdictionId: 'ar-caba',
    prompt: `Pregunta ${overrides.id}`,
    options: [
      { id: `${overrides.id}-o1`, text: 'A' },
      { id: `${overrides.id}-o2`, text: 'B' },
      { id: `${overrides.id}-o3`, text: 'C' },
    ],
    correctOptionId: `${overrides.id}-o1`,
    explanation: 'Explicación',
    image: null,
    sources: [
      {
        sourceId: 'caba-2148',
        locator: 'art 1',
        title: 'Fuente',
        publisher: 'Test',
        url: 'https://example.com',
        accessedAt: '2026-10-20',
      },
    ],
    sourceCheckedAt: '2026-10-20',
    version: 1,
    ...overrides,
  };
}

const cabaJurisdiction: JurisdictionConfig = {
  id: 'ar-caba',
  label: 'CABA',
  slug: 'caba',
  bankId: 'caba-b1',
  geographicScope: 'CABA',
  licenseClasses: ['B1'],
  fullSyllabus: false,
};

const practiceModes = [
  {
    id: 'learn' as const,
    label: 'Aprender',
    feedback: 'immediate' as const,
    questionCounts: [10, 20, 50],
    timeLimitSeconds: null,
  },
  {
    id: 'practice' as const,
    label: 'Práctica',
    feedback: 'at-end' as const,
    questionCounts: [20, 50],
    timeLimitSeconds: null,
  },
  {
    id: 'simulacro' as const,
    label: 'Simulacro',
    feedback: 'at-end' as const,
    questionCounts: [20],
    timeLimitSeconds: 2400,
  },
];

describe('threshold gating', () => {
  it('rechaza perfiles no verificados o incompletos', () => {
    expect(
      isProfileUsableForOfficialThreshold({
        verified: false,
        questionCount: 40,
        passMark: 34,
        timeLimitSeconds: 2400,
      }),
    ).toBe(false);

    expect(
      isProfileUsableForOfficialThreshold({
        verified: true,
        questionCount: null,
        passMark: 34,
        timeLimitSeconds: 2400,
      }),
    ).toBe(false);

    expect(
      isProfileUsableForOfficialThreshold({
        verified: true,
        questionCount: 40,
        passMark: 34,
        timeLimitSeconds: null,
      }),
    ).toBe(true);
  });

  it('sin officialExamMode ni verified usa práctica cronometrada sin umbral', () => {
    const resolved = resolveSimulacroConfig('ar-caba', 50, {
      officialExamModeEnabled: false,
    });
    expect(resolved.mode).toBe('practice-timed');
    expect(resolved.usesOfficialThreshold).toBe(false);
    expect(resolved.passMark).toBeNull();
    expect(resolved.questionCount).toBe(20);
    expect(resolved.timeLimitSeconds).toBe(2400);
  });

  it('evaluatePassFail solo aplica con umbral habilitado', () => {
    expect(evaluatePassFail(34, 34, true)).toBe('pass');
    expect(evaluatePassFail(33, 34, true)).toBe('fail');
    expect(evaluatePassFail(40, 34, false)).toBe('none');
    expect(evaluatePassFail(40, null, true)).toBe('none');
  });
});

describe('scoring + topic performance', () => {
  it('arma resultado con desempeño por tema y outcome', () => {
    const result = buildAttemptResult({
      questionIds: ['a', 'b', 'c', 'd'],
      answers: { a: 'a-ok', b: 'b-wrong', c: null, d: 'd-ok' },
      correctById: new Map([
        ['a', 'a-ok'],
        ['b', 'b-ok'],
        ['c', 'c-ok'],
        ['d', 'd-ok'],
      ]),
      topicsById: new Map([
        ['a', 'semaforos'],
        ['b', 'semaforos'],
        ['c', 'prioridades'],
        ['d', 'prioridades'],
      ]),
      passMark: 3,
      usesOfficialThreshold: true,
    });

    expect(result.correct).toBe(2);
    expect(result.outcome).toBe('fail');
    expect(result.topicPerformance).toEqual([
      {
        topic: 'prioridades',
        total: 2,
        correct: 1,
        incorrect: 0,
        unanswered: 1,
      },
      {
        topic: 'semaforos',
        total: 2,
        correct: 1,
        incorrect: 1,
        unanswered: 0,
      },
    ]);
  });
});

describe('createPracticeSession simulacro + tema', () => {
  it('congela deadline y no usa umbral si el perfil no está verificado', () => {
    const questions = Array.from({ length: 20 }, (_, i) =>
      makePrepared({ id: `q-${i}`, topic: `t-${i % 3}` }),
    );
    const simulacro = resolveSimulacroConfig('ar-caba', questions.length, {
      officialExamModeEnabled: false,
    });
    const session = createPracticeSession({
      questions,
      jurisdiction: cabaJurisdiction,
      mode: 'simulacro',
      questionCount: simulacro.questionCount,
      contentVersion: 'v1',
      practiceModes,
      simulacro,
      random: seededRandom(3),
      startedAt: '2026-10-21T12:00:00.000Z',
    });

    expect(session.schemaVersion).toBe(2);
    expect(session.mode).toBe('simulacro');
    expect(session.feedback).toBe('at-end');
    expect(session.usesOfficialThreshold).toBe(false);
    expect(session.passMark).toBeNull();
    expect(session.timeLimitSeconds).toBe(2400);
    expect(session.deadlineAt).toBe('2026-10-21T12:40:00.000Z');
  });

  it('filtra por tema', () => {
    const questions = [
      ...Array.from({ length: 5 }, (_, i) =>
        makePrepared({ id: `s-${i}`, topic: 'semaforos' }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makePrepared({ id: `p-${i}`, topic: 'prioridades' }),
      ),
    ];
    const session = createPracticeSession({
      questions,
      jurisdiction: cabaJurisdiction,
      mode: 'learn',
      questionCount: 5,
      contentVersion: 'v1',
      practiceModes,
      topicFilter: 'semaforos',
      random: seededRandom(1),
    });
    expect(session.questionCount).toBe(5);
    expect(session.questions.every((q) => q.topic === 'semaforos')).toBe(true);
    expect(session.topicFilter).toBe('semaforos');
  });
});
