import { afterEach, describe, expect, it } from 'vitest';
import { createPracticeSession, type PreparedQuestion } from '../lib/createSession';
import {
  markSessionFinished,
  persistFinishedAttempt,
} from '../lib/finishAttempt';
import {
  formatUmbralBanner,
  TIMEOUT_RESULT_MESSAGE,
  usesEstimatedFormat,
} from '../lib/resultCopy';
import { buildAttemptResult } from '../lib/scoring';
import {
  clearSession,
  loadHistory,
  loadSession,
  saveSession,
  sessionStorageKey,
} from '../lib/session';
import {
  FINISHED_RESULT_TTL_MS,
  collectAvailableQuestionIds,
  decideSessionResume,
  isDeadlineExpired,
  isFinishedResultExpired,
  resolveFinishedAtMs,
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
  /** Seed del RNG; distinto evita attemptId colisionando si Date.now() no avanza. */
  seed?: number;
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
    random: seededRandom(overrides?.seed ?? 21),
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

  it('Nuevo intento limpia el finished y deja fresh', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    const finished = markSessionFinished(session, false);
    saveSession(finished);
    expect(
      decideSessionResume({
        jurisdictionSlug: 'caba',
        contentVersion: 'v1',
        availableQuestionIds: collectAvailableQuestionIds(questions),
        expectedMode: 'simulacro',
      }).action,
    ).toBe('show-results');

    clearSession('caba');
    expect(loadSession('caba', 'v1')).toEqual({ ok: true, value: null });
    const afterClear = decideSessionResume({
      jurisdictionSlug: 'caba',
      contentVersion: 'v1',
      availableQuestionIds: collectAvailableQuestionIds(questions),
      expectedMode: 'simulacro',
    });
    expect(afterClear.action).toBe('fresh');
    if (afterClear.action === 'fresh') expect(afterClear.reason).toBe('empty');
  });

  it('sessionHasValidQuestionIds exige orden e IDs presentes', () => {
    const { session, questions } = makeSimulacroSession();
    const ids = collectAvailableQuestionIds(questions);
    expect(sessionHasValidQuestionIds(session, ids)).toBe(true);
    expect(sessionHasValidQuestionIds(session, new Set(['otro']))).toBe(false);
  });
});

function summaryFromSession(session: PracticeSession) {
  const correctById = new Map(
    session.questions.map((q) => [q.id, q.correctOptionId]),
  );
  const topicsById = new Map(session.questions.map((q) => [q.id, q.topic]));
  return buildAttemptResult({
    questionIds: session.questionIds,
    answers: session.answers,
    correctById,
    topicsById,
    passMark: session.passMark,
    usesOfficialThreshold: session.usesOfficialThreshold,
    eliminatoriaRule: session.eliminatoriaRule,
    eliminatoryQuestionIds: session.questions
      .filter((q) => q.eliminatoria === true)
      .map((q) => q.id),
  });
}

function reloadDecision(
  questions: PreparedQuestion[],
  nowMs?: number,
) {
  return decideSessionResume({
    jurisdictionSlug: 'caba',
    contentVersion: 'v1',
    availableQuestionIds: collectAvailableQuestionIds(questions),
    expectedMode: 'simulacro',
    nowMs,
  });
}

describe('resultado persistente tras finish / timeout', () => {
  it('timeout + 2 recargas muestran el mismo resultado y no duplican historial', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    const q0 = session.questionIds[0];
    session.answers[q0] = session.questions[0].correctOptionId;

    const finishedAt = '2026-01-01T12:00:00.000Z';
    const withinTtlMs = Date.parse(finishedAt) + 60_000;
    const finished = markSessionFinished(session, true, finishedAt);
    const summary = summaryFromSession(finished);
    persistFinishedAttempt(finished, {
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    });

    expect(finished.timedOut).toBe(true);
    expect(TIMEOUT_RESULT_MESSAGE).toMatch(/Se acabó el tiempo/i);

    const firstReload = reloadDecision(questions, withinTtlMs);
    expect(firstReload.action).toBe('show-results');
    if (firstReload.action !== 'show-results') return;
    expect(firstReload.session.attemptId).toBe(finished.attemptId);
    expect(firstReload.session.timedOut).toBe(true);
    expect(firstReload.session.answers[q0]).toBe(session.questions[0].correctOptionId);
    expect(summaryFromSession(firstReload.session)).toMatchObject({
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    });

    // Segunda recarga: mismo resultado, sin re-finalizar.
    const secondReload = reloadDecision(questions, withinTtlMs);
    expect(secondReload.action).toBe('show-results');
    if (secondReload.action !== 'show-results') return;
    expect(secondReload.session.attemptId).toBe(finished.attemptId);
    expect(summaryFromSession(secondReload.session).correct).toBe(summary.correct);

    // Re-persistir (como si finish se llamara de nuevo) no duplica historial.
    persistFinishedAttempt(finished, {
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    });
    const hist = loadHistory();
    expect(hist.ok).toBe(true);
    if (hist.ok) {
      expect(hist.value.filter((e) => e.attemptId === finished.attemptId)).toHaveLength(1);
    }
  });

  it('finish normal + recarga muestra el resultado (sin timer / sin timedOut)', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    for (const id of session.questionIds) {
      const q = session.questions.find((item) => item.id === id)!;
      session.answers[id] = q.correctOptionId;
    }
    const finishedAt = '2026-01-01T12:30:00.000Z';
    const finished = markSessionFinished(session, false, finishedAt);
    const summary = summaryFromSession(finished);
    persistFinishedAttempt(finished, {
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    });

    const decision = reloadDecision(questions, Date.parse(finishedAt) + 60_000);
    expect(decision.action).toBe('show-results');
    if (decision.action !== 'show-results') return;
    expect(decision.session.timedOut).toBe(false);
    expect(decision.session.status).toBe('finished');
    expect(decision.session.deadlineAt).toBe(session.deadlineAt);
    // show-results (no resume/timeout): el caller no arranca el cronómetro.
    expect(summaryFromSession(decision.session).correct).toBe(summary.correct);
    expect(summary.correct).toBe(40);
  });

  it('Nuevo intento borra el resultado y un intento activo nuevo no hereda el finished', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    const finished = markSessionFinished(session, true);
    const summary = summaryFromSession(finished);
    persistFinishedAttempt(finished, {
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    });

    clearSession('caba');
    expect(loadSession('caba', 'v1')).toEqual({ ok: true, value: null });

    const { session: next } = makeSimulacroSession({
      startedAt: '2026-01-02T10:00:00.000Z',
      seed: 22,
    });
    saveSession(next);
    const decision = reloadDecision(questions, Date.parse(next.startedAt) + 1_000);
    expect(decision.action).toBe('resume');
    if (decision.action === 'resume') {
      expect(decision.session.attemptId).not.toBe(finished.attemptId);
      expect(decision.session.status).toBe('active');
    }

    // El historial del intento anterior se conserva (solo se limpia la sesión).
    const hist = loadHistory();
    expect(hist.ok).toBe(true);
    if (hist.ok) {
      expect(hist.value.some((e) => e.attemptId === finished.attemptId)).toBe(true);
    }
  });

  it('historial no se duplica al “finalizar” dos veces el mismo attemptId', () => {
    stubStorage();
    const { session } = makeSimulacroSession();
    const finished = markSessionFinished(session, false);
    const summary = summaryFromSession(finished);
    const payload = {
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    };
    persistFinishedAttempt(finished, payload);
    persistFinishedAttempt(finished, payload);
    persistFinishedAttempt(finished, payload);
    const hist = loadHistory();
    expect(hist.ok).toBe(true);
    if (hist.ok) {
      expect(hist.value).toHaveLength(1);
      expect(hist.value[0].attemptId).toBe(finished.attemptId);
    }
  });
});

describe('TTL 24 h del resultado finished', () => {
  it('FINISHED_RESULT_TTL_MS es 24 horas en ms', () => {
    expect(FINISHED_RESULT_TTL_MS).toBe(24 * 60 * 60 * 1000);
  });

  it('a las 23 h el resultado sigue visible', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    const finishedAt = '2026-06-01T10:00:00.000Z';
    const finished = markSessionFinished(session, false, finishedAt);
    const summary = summaryFromSession(finished);
    persistFinishedAttempt(finished, {
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    });

    const at23h = Date.parse(finishedAt) + 23 * 60 * 60 * 1000;
    expect(isFinishedResultExpired(Date.parse(finishedAt), at23h)).toBe(false);

    const decision = reloadDecision(questions, at23h);
    expect(decision.action).toBe('show-results');
    if (decision.action === 'show-results') {
      expect(decision.session.attemptId).toBe(finished.attemptId);
      expect(loadSession('caba', 'v1').ok).toBe(true);
      const loaded = loadSession('caba', 'v1');
      expect(loaded.ok && loaded.value?.attemptId).toBe(finished.attemptId);
    }

    // El historial no se toca.
    const hist = loadHistory();
    expect(hist.ok && hist.value.some((e) => e.attemptId === finished.attemptId)).toBe(true);
  });

  it('a las 25 h muestra el intro y limpia la sesión (historial intacto)', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    const finishedAt = '2026-06-01T10:00:00.000Z';
    const finished = markSessionFinished(session, true, finishedAt);
    const summary = summaryFromSession(finished);
    persistFinishedAttempt(finished, {
      correct: summary.correct,
      unanswered: summary.unanswered,
      percentage: summary.percentage,
    });

    const at25h = Date.parse(finishedAt) + 25 * 60 * 60 * 1000;
    expect(isFinishedResultExpired(Date.parse(finishedAt), at25h)).toBe(true);

    const decision = reloadDecision(questions, at25h);
    expect(decision.action).toBe('fresh');
    if (decision.action === 'fresh') expect(decision.reason).toBe('finished-expired');
    expect(loadSession('caba', 'v1')).toEqual({ ok: true, value: null });

    const hist = loadHistory();
    expect(hist.ok).toBe(true);
    if (hist.ok) {
      expect(hist.value.filter((e) => e.attemptId === finished.attemptId)).toHaveLength(1);
    }
  });

  it('datos viejos sin finishedAt usan deadlineAt y no rompen', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession({
      startedAt: '2026-06-01T09:00:00.000Z',
      timeLimitSeconds: 2700,
    });
    // Simula payload viejo: finished sin finishedAt.
    const legacy: PracticeSession = {
      ...session,
      status: 'finished',
      finishedAt: null,
      timedOut: true,
    };
    expect(legacy.deadlineAt).toBeTruthy();
    saveSession(legacy);

    const deadlineMs = Date.parse(legacy.deadlineAt!);
    expect(resolveFinishedAtMs(legacy)).toBe(deadlineMs);

    const withinTtl = deadlineMs + 60_000;
    const decision = reloadDecision(questions, withinTtl);
    expect(decision.action).toBe('show-results');
    if (decision.action === 'show-results') {
      expect(decision.session.finishedAt).toBe(new Date(deadlineMs).toISOString());
    }
    // Persistió finishedAt en la sesión, sin tocar historial.
    const reloaded = loadSession('caba', 'v1');
    expect(reloaded.ok && reloaded.value?.finishedAt).toBe(
      new Date(deadlineMs).toISOString(),
    );
    const hist = loadHistory();
    expect(hist.ok && hist.value).toEqual([]);
  });

  it('sin finishedAt ni deadlineAt ni historial → se trata como vencido', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession();
    const orphan: PracticeSession = {
      ...session,
      status: 'finished',
      finishedAt: null,
      deadlineAt: null,
      timedOut: false,
    };
    saveSession(orphan);
    expect(resolveFinishedAtMs(orphan)).toBeNull();

    const decision = reloadDecision(questions, Date.now());
    expect(decision.action).toBe('fresh');
    if (decision.action === 'fresh') expect(decision.reason).toBe('finished-expired');
    expect(loadSession('caba', 'v1')).toEqual({ ok: true, value: null });
  });

  it('sin finishedAt, usa el historial como referencia y no duplica entradas', () => {
    stubStorage();
    const { session, questions } = makeSimulacroSession({
      startedAt: '2026-06-01T09:00:00.000Z',
    });
    const histFinishedAt = '2026-06-01T10:05:00.000Z';
    const legacy: PracticeSession = {
      ...session,
      status: 'finished',
      finishedAt: null,
      deadlineAt: null,
      timedOut: false,
    };
    saveSession(legacy);
    // Historial ya tiene el intento (como en un finish previo).
    persistFinishedAttempt(
      { ...legacy, finishedAt: histFinishedAt },
      { correct: 10, unanswered: 0, percentage: 25 },
    );
    // Regrabar sesión sin finishedAt (solo historial como referencia).
    saveSession(legacy);

    const withinTtl = Date.parse(histFinishedAt) + 60_000;
    const decision = reloadDecision(questions, withinTtl);
    expect(decision.action).toBe('show-results');
    if (decision.action === 'show-results') {
      expect(decision.session.finishedAt).toBe(histFinishedAt);
    }

    const hist = loadHistory();
    expect(hist.ok).toBe(true);
    if (hist.ok) {
      expect(hist.value.filter((e) => e.attemptId === legacy.attemptId)).toHaveLength(1);
    }
  });
});

describe('Práctica por tema al volver desde resultados', () => {
  it('conserva el resultado al recargar y abre una práctica al cambiar el tema', () => {
    stubStorage();
    const { questions } = makeSimulacroSession();
    const attempt = createPracticeSession({
      questions, jurisdiction: cabaJurisdiction, mode: 'learn', topicFilter: 't-0',
      questionCount: 10, contentVersion: 'v1', practiceModes,
    });
    saveSession(markSessionFinished(attempt, false));
    const resume = (topicFilter: string) => decideSessionResume({
      jurisdictionSlug: 'caba', contentVersion: 'v1', topicFilter,
      availableQuestionIds: collectAvailableQuestionIds(questions), expectedMode: 'learn',
    });
    expect(resume('t-0').action).toBe('show-results');
    expect(resume('t-1')).toEqual({ action: 'fresh', reason: 'topic-mismatch' });
  });
});
