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
  licenseClass: LicenseClass = 'B1',
): ExamProfile | undefined {
  return getExamProfilesConfig().profiles.find(
    (profile) =>
      profile.jurisdictionId === jurisdictionId && profile.licenseClass === licenseClass,
  );
}

export function isProfileUsableForOfficialThreshold(profile: {
  verified: boolean;
  questionCount: number | null;
  passMark: number | null;
  timeLimitSeconds: number | null;
}): boolean {
  return (
    profile.verified === true &&
    typeof profile.questionCount === 'number' &&
    profile.questionCount > 0 &&
    typeof profile.passMark === 'number' &&
    profile.passMark > 0 &&
    (profile.timeLimitSeconds === null || typeof profile.timeLimitSeconds === 'number')
  );
}

/**
 * Decide cómo corre el simulacro para una jurisdicción.
 * Solo usa umbral/cantidad/tiempo “oficiales” si officialExamModeEnabled
 * y el perfil tiene verified=true con campos numéricos completos.
 * Si no, usa practiceDefaults (práctica cronometrada no oficial, sin umbral).
 */
export function resolveSimulacroConfig(
  jurisdictionId: JurisdictionId,
  bankSize: number,
  options: {
    officialExamModeEnabled: boolean;
    licenseClass?: LicenseClass;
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
    return {
      mode: 'official',
      profileId: profile.id,
      questionCount,
      timeLimitSeconds: profile.timeLimitSeconds,
      passMark: profile.passMark as number,
      passMarkType: (profile.passMarkType ?? 'min_correct') as PassMarkType,
      label: 'Simulacro (formato verificado)',
      sources: profile.sources as ExamProfileSource[],
      verifiedAt: profile.verifiedAt,
      usesOfficialThreshold: true,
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
    passMarkType: null,
    label: defaults.label,
    sources: [],
    verifiedAt: null,
    usesOfficialThreshold: false,
    rationale: defaults.rationale,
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
