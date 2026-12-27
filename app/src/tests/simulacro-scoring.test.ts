import { describe, expect, it } from 'vitest';
import { evaluatePassFail } from '../lib/examOutcome';
import {
  getExamProfile,
  getExamProfilesConfig,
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
        enabled: false,
        questionCount: 40,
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

  it('CABA verificado con officialExamMode usa 40/34 y 45 min (banco 49)', () => {
    const resolved = resolveSimulacroConfig('ar-caba', 49, {
      officialExamModeEnabled: true,
    });
    expect(resolved.mode).toBe('official');
    expect(resolved.usesOfficialThreshold).toBe(true);
    expect(resolved.questionCount).toBe(40);
    expect(resolved.passMark).toBe(34);
    expect(resolved.passPercent).toBe(85);
    expect(resolved.timeLimitSeconds).toBe(2700);
    expect(resolved.timerIsOfficial).toBe(true);
    expect(resolved.sources.length).toBeGreaterThan(0);
    expect(resolved.sources[0].title).toMatch(/562\/DGHC\/2025/);
  });

  it('Santa Fe: 20 preguntas, 18 para aprobar, 40 min estimados, no oficial', () => {
    const resolved = resolveSimulacroConfig('ar-santa-fe', 48, {
      officialExamModeEnabled: true,
    });
    expect(resolved.mode).toBe('official');
    expect(resolved.usesOfficialThreshold).toBe(true);
    expect(resolved.questionCount).toBe(20);
    expect(resolved.passMark).toBe(18);
    expect(resolved.passPercent).toBe(90);
    expect(resolved.timeLimitSeconds).toBe(2400);
    expect(resolved.timeEstimated).toBe(true);
    expect(resolved.distributionEstimated).toBe(true);
    expect(resolved.timerIsOfficial).toBe(false);
    expect(resolved.claimsFullOfficialEquivalence).toBe(false);
    expect(resolved.label).toMatch(/estimado/i);
    expect(resolved.formatDisclaimer).toMatch(/Formato estimado/);
    expect(resolved.composition?.strategy).toBe('multi-block');
    expect(resolved.composition?.blocks.map((b) => b.count)).toEqual([10, 10, 0]);
  });

  it('Nacional verificado usa 40/36 y 75 min, con caveat de eliminatorias', () => {
    const resolved = resolveSimulacroConfig('ar-nacional', 50, {
      officialExamModeEnabled: true,
    });
    expect(resolved.questionCount).toBe(40);
    expect(resolved.passMark).toBe(36);
    expect(resolved.timeLimitSeconds).toBe(4500);
    expect(resolved.claimsFullOfficialEquivalence).toBe(false);
    expect(resolved.eliminatoryNote).toBeTruthy();
    expect(resolved.sources[0].title).toMatch(/ANSV 219\/2025/);
  });

  it('jurisdicción sin perfil en exam-profiles cae a práctica cronometrada sin umbral', () => {
    const resolved = resolveSimulacroConfig('ar-x-cordoba-capital', 50, {
      officialExamModeEnabled: true,
    });
    expect(resolved.mode).toBe('practice-timed');
    expect(resolved.usesOfficialThreshold).toBe(false);
    expect(resolved.passMark).toBeNull();
    expect(resolved.profileId).toBeNull();
  });

  it('con officialExamMode deshabilitado no muestra umbral aunque el perfil esté verified', () => {
    const resolved = resolveSimulacroConfig('ar-caba', 50, {
      officialExamModeEnabled: false,
    });
    expect(resolved.usesOfficialThreshold).toBe(false);
    expect(resolved.passMark).toBeNull();
  });

  it('evaluatePassFail solo aplica con umbral habilitado', () => {
    expect(evaluatePassFail(34, 34, true)).toBe('pass');
    expect(evaluatePassFail(33, 34, true)).toBe('fail');
    expect(evaluatePassFail(40, 34, false)).toBe('none');
    expect(evaluatePassFail(40, null, true)).toBe('none');
  });

  it('Santa Fe y PBA habilitadas con formatos verificados', () => {
    const santaFe = getExamProfile('ar-santa-fe', 'B1');
    expect(santaFe?.enabled).toBe(true);
    expect(santaFe?.timeEstimated).toBe(true);
    expect(santaFe?.questionCount).toBe(20);
    expect(santaFe?.passMark).toBe(18);
    expect(santaFe?.timeLimitSeconds).toBe(2400);

    const pba = getExamProfilesConfig().profiles.find((p) => p.id === 'ar-pba-b1');
    expect(pba?.enabled).toBe(true);
    expect(pba?.jurisdictionId).toBe('ar-pba');
    expect(pba?.questionCount).toBe(40);
    expect(pba?.passMark).toBe(30);
    expect(pba?.timeLimitSeconds).toBe(7200);
    expect(pba?.composition?.eliminatoryPool).toHaveLength(10);
    expect(pba?.composition?.excludeFromSimulacro).toContain('pba-018');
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
  it('congela deadline oficial CABA y guarda fuentes', () => {
    const questions = Array.from({ length: 50 }, (_, i) =>
      makePrepared({ id: `q-${i}`, topic: `t-${i % 3}` }),
    );
    const simulacro = resolveSimulacroConfig('ar-caba', questions.length, {
      officialExamModeEnabled: true,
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
    expect(session.questionCount).toBe(40);
    expect(session.usesOfficialThreshold).toBe(true);
    expect(session.passMark).toBe(34);
    expect(session.timeLimitSeconds).toBe(2700);
    expect(session.deadlineAt).toBe('2026-10-21T12:45:00.000Z');
    expect(session.examSources[0].title).toMatch(/562\/DGHC\/2025/);
    expect(session.timerIsOfficial).toBe(true);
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
