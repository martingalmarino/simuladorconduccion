import { afterEach, describe, expect, it } from 'vitest';
import { createPracticeSession, type PreparedQuestion } from '../lib/createSession';
import {
  formatUmbralBanner,
  TIMEOUT_RESULT_MESSAGE,
  usesEstimatedFormat,
} from '../lib/resultCopy';
import {
  clearSession,
  loadSession,
  saveSession,
  sessionStorageKey,
} from '../lib/session';
import {
  collectAvailableQuestionIds,
  decideSessionResume,
  isDeadlineExpired,
  sessionHasValidQuestionIds,
} from '../lib/sessionResume';
import { resolveSimulacroConfig } from '../lib/examProfiles';
import type { JurisdictionConfig, PracticeSession } from '../types/content';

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
        sourceId: 'src',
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
    questionCounts: [40],
    timeLimitSeconds: 2700,
  },
];

function stubStorage() {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  // @ts-expect-error test stub
  globalThis.window = { localStorage: storage };
  return store;
}

function makeSimulacroSession(overrides?: {
  startedAt?: string;
  timeLimitSeconds?: number;
  answers?: Record<string, string | null>;
}): { session: PracticeSession; questions: PreparedQuestion[] } {
  const questions = Array.from({ length: 40 }, (_, i) =>
    makePrepared({ id: `q-${i}`, topic: `t-${i % 4}` }),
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
    random: seededRandom(21),
    startedAt: overrides?.startedAt,
  });
  if (overrides?.answers) {
    for (const [id, value] of Object.entries(overrides.answers)) {
      session.answers[id] = value;
    }
  }
  return { session, questions };
}

afterEach(() => {
  // @ts-expect-error cleanup
  delete globalThis.window;
});

describe('timeout visible message', () => {
  it('usa un mensaje coherente con sin responder = no acertada', () => {
    expect(TIMEOUT_RESULT_MESSAGE).toMatch(/Se acabó el tiempo/i);
    expect(TIMEOUT_RESULT_MESSAGE).toMatch(/sin responder/i);
    expect(TIMEOUT_RESULT_MESSAGE).toMatch(/no acertad/i);
  });
});

describe('Santa Fe estimated umbral label', () => {
  it('deriva “formato estimado” de timeEstimated/distributionEstimated, no del slug', () => {
    expect(
      usesEstimatedFormat({ timeEstimated: true, distributionEstimated: false }),
    ).toBe(true);
    expect(
      usesEstimatedFormat({ timeEstimated: false, distributionEstimated: true }),
    ).toBe(true);
    expect(
      usesEstimatedFormat({ timeEstimated: false, distributionEstimated: false }),
    ).toBe(false);

    const santaFe = resolveSimulacroConfig('ar-santa-fe', 20, {
      officialExamModeEnabled: true,
    });
    expect(santaFe.timeEstimated).toBe(true);
    expect(santaFe.distributionEstimated).toBe(true);
    expect(usesEstimatedFormat(santaFe)).toBe(true);

    expect(
      formatUmbralBanner({
        outcome: 'pass',
        correct: 18,
        passMark: 18,
        passPercent: 90,
        estimatedFormat: true,
        claimsFullOfficialEquivalence: false,
      }),
    ).toBe(
      'Alcanzaste el umbral verificado, formato estimado (18 ≥ 18 · 90%). Ojo: no equivale al veredicto oficial completo.',
    );

    expect(
      formatUmbralBanner({
        outcome: 'fail',
        correct: 10,
        passMark: 18,
        passPercent: 90,
        estimatedFormat: true,
        claimsFullOfficialEquivalence: false,
      }),
    ).toBe(
      'No alcanzaste el umbral verificado, formato estimado (10 de 18 necesarias, 90%).',
    );

    expect(
      formatUmbralBanner({
        outcome: 'pass',
        correct: 34,
        passMark: 34,
        passPercent: 85,
        estimatedFormat: false,
        claimsFullOfficialEquivalence: true,
      }),
    ).toBe('Alcanzaste el umbral verificado (34 ≥ 34 · 85%).');
  });
});

describe('simulacro persistence / resume', () => {
  it('reanuda un intento activo con respuestas y deadline absoluto', () => {
    const store = stubStorage();
    const { session, questions } = makeSimulacroSession();
    const q0 = session.questionIds[0];
    session.answers[q0] = session.questions[0].correctOptionId;
    session.currentIndex = 3;
    expect(saveSession(session).ok).toBe(true);
    expect(store.has(sessionStorageKey('caba'))).toBe(true);

    const decision = decideSessionResume({
      jurisdictionSlug: 'caba',
      contentVersion: 'v1',
      availableQuestionIds: collectAvailableQuestionIds(questions),
      expectedMode: 'simulacro',
      nowMs: Date.parse(session.startedAt) + 60_000,
    });

    expect(decision.action).toBe('resume');
    if (decision.action === 'resume') {
      expect(decision.session.answers[q0]).toBe(session.questions[0].correctOptionId);
      expect(decision.session.currentIndex).toBe(3);
      expect(decision.session.deadlineAt).toBe(session.deadlineAt);
      expect(isDeadlineExpired(decision.session.deadlineAt, Date.parse(session.startedAt) + 60_000)).toBe(
        false,
      );
    }
  });

  it('si el deadline ya pasó, decide timeout (corte por tiempo)', () => {
    stubStorage();
    const startedAt = '2026-01-01T10:00:00.000Z';
    const { session, questions } = makeSimulacroSession({ startedAt });
    const q0 = session.questionIds[0];
    session.answers[q0] = session.questions[0].options[1].id;
    saveSession(session);

    const afterDeadline = Date.parse(session.deadlineAt!) + 5_000;
    const decision = decideSessionResume({
      jurisdictionSlug: 'caba',
      contentVersion: 'v1',
      availableQuestionIds: collectAvailableQuestionIds(questions),
      expectedMode: 'simulacro',
      nowMs: afterDeadline,
    });

    expect(decision.action).toBe('timeout');
    if (decision.action === 'timeout') {
      expect(decision.session.answers[q0]).toBe(session.questions[0].options[1].id);
      expect(isDeadlineExpired(decision.session.deadlineAt, afterDeadline)).toBe(true);
    }
  });

  it('datos inválidos o IDs fuera del banco → fresh start y limpia storage', () => {
    const store = stubStorage();
    const { session, questions } = makeSimulacroSession();
    session.questionIds[0] = 'id-que-ya-no-existe';
    session.questions[0] = { ...session.questions[0], id: 'id-que-ya-no-existe' };
    saveSession(session);

    const decision = decideSessionResume({
      jurisdictionSlug: 'caba',
      contentVersion: 'v1',
      availableQuestionIds: collectAvailableQuestionIds(questions),
      expectedMode: 'simulacro',
    });

    expect(decision.action).toBe('fresh');
    if (decision.action === 'fresh') expect(decision.reason).toBe('stale-ids');
    expect(loadSession('caba', 'v1')).toEqual({ ok: true, value: null });
    expect(store.has(sessionStorageKey('caba'))).toBe(false);
  });

  it('JSON corrupto o schema viejo → fresh / incompatible sin tirar', () => {
    const store = stubStorage();
    store.set(sessionStorageKey('caba'), '{no-json');
    expect(loadSession('caba', 'v1').ok).toBe(false);

    store.set(
      sessionStorageKey('caba'),
      JSON.stringify({ schemaVersion: 2, jurisdictionSlug: 'caba', contentVersion: 'v1' }),
    );
    const loaded = loadSession('caba', 'v1');
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.reason).toBe('incompatible');

    const decision = decideSessionResume({
      jurisdictionSlug: 'caba',
      contentVersion: 'v1',
      availableQuestionIds: new Set(['q-0']),
      expectedMode: 'simulacro',
    });
    expect(decision.action).toBe('fresh');
  });

  it('se limpia al reiniciar (Nuevo intento) y no reanuda un finished', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    saveSession(session);
    clearSession('caba');
    expect(loadSession('caba', 'v1')).toEqual({ ok: true, value: null });

    const finished: PracticeSession = {
      ...session,
      status: 'finished',
      finishedAt: new Date().toISOString(),
      timedOut: false,
    };
    saveSession(finished);
    const decision = decideSessionResume({
      jurisdictionSlug: 'caba',
      contentVersion: 'v1',
      availableQuestionIds: collectAvailableQuestionIds(questions),
      expectedMode: 'simulacro',
    });
    expect(decision.action).toBe('fresh');
    expect(loadSession('caba', 'v1')).toEqual({ ok: true, value: null });
  });

  it('sessionHasValidQuestionIds exige orden e IDs presentes', () => {
    const { session, questions } = makeSimulacroSession();
    const ids = collectAvailableQuestionIds(questions);
    expect(sessionHasValidQuestionIds(session, ids)).toBe(true);
    expect(sessionHasValidQuestionIds(session, new Set(['otro']))).toBe(false);
  });
});
