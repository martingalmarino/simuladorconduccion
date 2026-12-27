import type { JurisdictionId, LicenseClass } from './content';

export type PassMarkType = 'min_correct';

export interface ExamProfileSource {
  title: string;
  url: string;
  locator?: string;
  accessedAt?: string;
}

export interface ExamProfile {
  id: string;
  jurisdictionId: JurisdictionId;
  licenseClass: LicenseClass;
  verified: boolean;
  questionCount: number | null;
  timeLimitSeconds: number | null;
  passMark: number | null;
  passMarkType: PassMarkType | null;
  sources: ExamProfileSource[];
  verifiedAt: string | null;
  notes?: string;
}

export interface ExamPracticeDefaults {
  questionCount: number;
  timeLimitSeconds: number | null;
  label: string;
  rationale: string;
}

export interface ExamProfilesConfig {
  schemaVersion: number;
  description?: string;
  practiceDefaults: ExamPracticeDefaults;
  profiles: ExamProfile[];
}

export type SimulacroRunMode = 'official' | 'practice-timed';

export interface ResolvedSimulacroConfig {
  mode: SimulacroRunMode;
  profileId: string | null;
  questionCount: number;
  timeLimitSeconds: number | null;
  passMark: number | null;
  passMarkType: PassMarkType | null;
  label: string;
  sources: ExamProfileSource[];
  verifiedAt: string | null;
  usesOfficialThreshold: boolean;
  rationale?: string;
}
