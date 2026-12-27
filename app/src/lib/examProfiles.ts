import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { JurisdictionId, LicenseClass } from '../types/content';
import type {
  ExamProfile,
  ExamProfilesConfig,
  ExamProfileSource,
  PassMarkType,
  ResolvedSimulacroConfig,
} from '../types/exam';
import type { EliminatoriaRule } from '../types/examComposition';
import type { SessionAnswerMap } from '../types/content';
import { gradeAnswer } from './engine';

const DATA_ROOT = path.resolve(process.cwd(), '../data');

let cached: ExamProfilesConfig | undefined;

function readExamProfiles(): ExamProfilesConfig {
  if (cached) return cached;
  const fullPath = path.join(DATA_ROOT, 'exam-profiles.json');
  cached = JSON.parse(readFileSync(fullPath, 'utf8')) as ExamProfilesConfig;
  return cached;
}

export function getExamProfilesConfig(): ExamProfilesConfig {
  return readExamProfiles();
}

export function getExamProfile(
  jurisdictionId: JurisdictionId,
  licenseClass: LicenseClass | 'A' = 'B1',
): ExamProfile | undefined {
  return getExamProfilesConfig().profiles.find(
    (profile) =>
      profile.jurisdictionId === jurisdictionId && profile.licenseClass === licenseClass,
  );
}

/**
 * Umbral oficial usable: verified + cantidad + passMark no nulos.
 * El tiempo puede ser null (examen sin límite publicado → sin timer oficial).
 */
export function isProfileUsableForOfficialThreshold(profile: {
  verified: boolean;
  enabled?: boolean;
  questionCount: number | null;
  passMark: number | null;
  timeLimitSeconds: number | null;
}): boolean {
  if (profile.enabled === false) return false;
  return (
    profile.verified === true &&
    typeof profile.questionCount === 'number' &&
    profile.questionCount > 0 &&
    typeof profile.passMark === 'number' &&
    profile.passMark > 0 &&
    (profile.timeLimitSeconds === null || typeof profile.timeLimitSeconds === 'number')
  );
}

function eliminatoryNoteFrom(profile: ExamProfile): string | null {
  const elim = profile.eliminatorias;
  if (!elim) return null;
  if (elim.existen === true) {
    return (
      elim.detalle ??
      `El examen oficial exige además ${elim.cantidad ?? 'varias'} preguntas eliminatorias correctas. Este simulacro no las marca en el banco, así que el umbral numérico no equivale al veredicto oficial completo.`
    );
  }
  if (elim.existen === 'posibles') {
    return (
      elim.detalle ??
      'La norma admite preguntas eliminatorias sin fijar cantidad. Este simulacro no las simula.'
    );
  }
  return elim.detalle;
}

/**
 * Decide cómo corre el simulacro para una jurisdicción.
 * Umbral solo si officialExamModeEnabled + perfil enabled/verified con campos no nulos.
 */
export function resolveSimulacroConfig(
  jurisdictionId: JurisdictionId,
  bankSize: number,
  options: {
    officialExamModeEnabled: boolean;
    licenseClass?: LicenseClass | 'A';
  },
): ResolvedSimulacroConfig {
  const config = getExamProfilesConfig();
  const licenseClass = options.licenseClass ?? 'B1';
  const profile = getExamProfile(jurisdictionId, licenseClass);
  const canUseOfficial =
    options.officialExamModeEnabled &&
    !!profile &&
    isProfileUsableForOfficialThreshold(profile);

  if (canUseOfficial && profile) {
    const questionCount = Math.min(profile.questionCount as number, bankSize);
    const timerIsOfficial = typeof profile.timeLimitSeconds === 'number';
    return {
      mode: 'official',
      profileId: profile.id,
      questionCount,
      timeLimitSeconds: profile.timeLimitSeconds,
      passMark: profile.passMark as number,
      passPercent: profile.passPercent,
      passMarkType: (profile.passMarkType ?? 'min_correct') as PassMarkType,
      passMarkText: profile.passMarkText,
      label: 'Simulacro (formato verificado)',
      sources: profile.sources as ExamProfileSource[],
      verifiedAt: profile.verifiedAt,
      usesOfficialThreshold: true,
      claimsFullOfficialEquivalence: profile.claimsFullOfficialEquivalence === true,
      eliminatoryNote: eliminatoryNoteFrom(profile),
      eliminatoriaRule: (profile.eliminatoriaRule ?? null) as EliminatoriaRule | null,
      expectedOptionCount: profile.expectedOptionCount ?? null,
      composition: profile.composition ?? null,
      timerIsOfficial,
      notes: profile.notes ?? null,
    };
  }

  const defaults = config.practiceDefaults;
  const questionCount = Math.min(Math.max(1, defaults.questionCount), Math.max(1, bankSize));
  return {
    mode: 'practice-timed',
    profileId: profile?.id ?? null,
    questionCount,
    timeLimitSeconds: defaults.timeLimitSeconds,
    passMark: null,
    passPercent: null,
    passMarkType: null,
    passMarkText: null,
    label: defaults.label,
    sources: [],
    verifiedAt: null,
    usesOfficialThreshold: false,
    claimsFullOfficialEquivalence: false,
    eliminatoryNote: null,
    eliminatoriaRule: null,
    expectedOptionCount: null,
    composition: profile?.composition ?? null,
    timerIsOfficial: false,
    rationale: profile?.notes
      ? `${defaults.rationale} ${profile.notes}`
      : defaults.rationale,
    notes: profile?.notes ?? null,
  };
}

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
