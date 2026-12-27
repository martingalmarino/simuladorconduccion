import type {
  AnswerOption,
  JurisdictionConfig,
  PracticeModeId,
  PracticeSession,
  SessionQuestion,
  SiteConfig,
} from '../types/content';
import type { ResolvedSimulacroConfig } from '../types/exam';
import {
  createAttemptId,
  selectQuestionIds,
  shuffleOptions,
} from './engine';
import { emptyAnswers } from './session';

/** Pregunta ya resuelta (imagen y fuentes) lista para el cliente. */
export interface PreparedQuestion {
  id: string;
  jurisdictionId: string;
  topic: string;
  prompt: string;
  options: AnswerOption[];
  correctOptionId: string;
  explanation: string;
  image: SessionQuestion['image'];
  sources: SessionQuestion['sources'];
  sourceCheckedAt: string;
  version: number;
  scopeNote?: string | null;
}

export function createPracticeSession(input: {
  questions: PreparedQuestion[];
  jurisdiction: JurisdictionConfig;
  mode: PracticeModeId;
  questionCount: number;
  contentVersion: string;
  practiceModes: SiteConfig['practiceModes'];
  random?: () => number;
  topicFilter?: string | null;
  simulacro?: ResolvedSimulacroConfig | null;
  startedAt?: string;
}): PracticeSession {
  const random = input.random ?? Math.random;
  const startedAt = input.startedAt ?? new Date().toISOString();

  const foreign = input.questions.find(
    (q) => q.jurisdictionId !== input.jurisdiction.id,
  );
  if (foreign) {
    throw new Error('Se detectaron preguntas de otra jurisdicción en el banco.');
  }

  let pool = input.questions;
  if (input.topicFilter) {
    pool = input.questions.filter((q) => q.topic === input.topicFilter);
    if (pool.length === 0) {
      throw new Error(`No hay preguntas para el tema: ${input.topicFilter}`);
    }
  }

  const modeConfig = input.practiceModes.find((m) => m.id === input.mode);
  if (!modeConfig && input.mode !== 'simulacro') {
    throw new Error(`Modalidad desconocida: ${input.mode}`);
  }

  let questionCount = input.questionCount;
  let timeLimitSeconds: number | null = modeConfig?.timeLimitSeconds ?? null;
  let feedback = modeConfig?.feedback ?? 'at-end';
  let examProfileId: string | null = null;
  let usesOfficialThreshold = false;
  let passMark: number | null = null;
  let passPercent: number | null = null;
  let passMarkText: string | null = null;
  let simulacroLabel: string | null = null;
  let claimsFullOfficialEquivalence = false;
  let eliminatoryNote: string | null = null;
  let timerIsOfficial = false;
  let examSources: PracticeSession['examSources'] = [];

  if (input.mode === 'simulacro') {
    feedback = 'at-end';
    const resolved = input.simulacro;
    if (!resolved) {
      throw new Error('Falta la configuración de simulacro.');
    }
    questionCount = Math.min(resolved.questionCount, pool.length);
    timeLimitSeconds = resolved.timeLimitSeconds;
    examProfileId = resolved.profileId;
    usesOfficialThreshold = resolved.usesOfficialThreshold;
    passMark = resolved.passMark;
    passPercent = resolved.passPercent;
    passMarkText = resolved.passMarkText;
    simulacroLabel = resolved.label;
    claimsFullOfficialEquivalence = resolved.claimsFullOfficialEquivalence;
    eliminatoryNote = resolved.eliminatoryNote;
    timerIsOfficial = resolved.timerIsOfficial;
    examSources = resolved.sources.map((source) => ({ ...source }));
  } else if (modeConfig) {
    if (!input.topicFilter && !modeConfig.questionCounts.includes(input.questionCount)) {
      throw new Error(
        `La modalidad ${input.mode} no admite ${input.questionCount} preguntas.`,
      );
    }
    if (input.topicFilter) {
      questionCount = Math.min(input.questionCount, pool.length);
    }
  }

  if (questionCount < 1) {
    throw new Error('La cantidad de preguntas debe ser al menos 1.');
  }
  if (questionCount > pool.length) {
    throw new Error(
      `Se pidieron ${questionCount} preguntas, pero el filtro solo tiene ${pool.length}.`,
    );
  }

  const questionIds = selectQuestionIds(
    pool.map((q) => ({ id: q.id, topic: q.topic })),
    questionCount,
    random,
  );

  const byId = new Map(input.questions.map((q) => [q.id, q]));
  const questions: SessionQuestion[] = questionIds.map((id) => {
    const question = byId.get(id);
    if (!question) throw new Error(`Pregunta no encontrada: ${id}`);
    return {
      id: question.id,
      prompt: question.prompt,
      topic: question.topic,
      explanation: question.explanation,
      correctOptionId: question.correctOptionId,
      options: shuffleOptions(question.options, random),
      image: question.image,
      sources: question.sources,
      sourceCheckedAt: question.sourceCheckedAt,
      version: question.version,
      scopeNote: question.scopeNote ?? null,
    };
  });

  const deadlineAt =
    timeLimitSeconds != null && timeLimitSeconds > 0
      ? new Date(Date.parse(startedAt) + timeLimitSeconds * 1000).toISOString()
      : null;

  return {
    schemaVersion: 2,
    contentVersion: input.contentVersion,
    attemptId: createAttemptId(random),
    bankId: input.jurisdiction.bankId,
    jurisdictionId: input.jurisdiction.id,
    jurisdictionSlug: input.jurisdiction.slug,
    jurisdictionLabel: input.jurisdiction.label,
    licenseClasses: [...input.jurisdiction.licenseClasses],
    mode: input.mode,
    feedback,
    questionCount,
    questionIds,
    questions,
    answers: emptyAnswers(questionIds),
    submittedLearn: {},
    currentIndex: 0,
    startedAt,
    finishedAt: null,
    status: 'active',
    topicFilter: input.topicFilter ?? null,
    timeLimitSeconds,
    deadlineAt,
    timedOut: false,
    examProfileId,
    usesOfficialThreshold,
    passMark,
    passPercent,
    passMarkText,
    simulacroLabel,
    claimsFullOfficialEquivalence,
    eliminatoryNote,
    timerIsOfficial,
    examSources,
  };
}
