import type { JurisdictionId, LicenseClass } from './content';
import type { EliminatoriaRule, ExamCompositionConfig } from './examComposition';

export type PassMarkType = 'min_correct';

export type EliminatoriasExisten = true | false | 'posibles' | null;

export type { EliminatoriaRule, ExamCompositionConfig };

export interface ExamProfileSource {
  title: string;
  url: string;
  locator?: string;
  accessedAt?: string;
}

export interface ExamEliminatorias {
  existen: EliminatoriasExisten;
  cantidad: number | null;
  detalle: string | null;
}

export interface ExamProfile {
  id: string;
  /** null cuando la jurisdicción aún no tiene banco/página en el sitio. */
  jurisdictionId: JurisdictionId | null;
  researchJurisdictionId?: string | null;
  licenseClass: LicenseClass | 'A';
  /** Si false, no se ofrece simulacro cableado aunque esté verified. */
  enabled: boolean;
  verified: boolean;
  questionCount: number | null;
  timeLimitSeconds: number | null;
  passMark: number | null;
  passPercent: number | null;
  passMarkType: PassMarkType | null;
  passMarkText: string | null;
  eliminatorias: ExamEliminatorias | null;
  /**
   * Regla de scoring para eliminatorias marcadas en el banco.
   * PBA: all_must_be_correct (+ umbral 75%).
   */
  eliminatoriaRule?: EliminatoriaRule | null;
  /** Cantidad esperada de opciones (pista de UI); el motor acepta variable. */
  expectedOptionCount?: number | null;
  composition?: ExamCompositionConfig | null;
  claimsFullOfficialEquivalence: boolean;
  /** Tiempo publicado como estimado (no hay tope oficial). */
  timeEstimated?: boolean;
  /** Distribución de bloques estimada / no oficial. */
  distributionEstimated?: boolean;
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
  sourceFile?: string;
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
  passPercent: number | null;
  passMarkType: PassMarkType | null;
  passMarkText: string | null;
  label: string;
  sources: ExamProfileSource[];
  verifiedAt: string | null;
  usesOfficialThreshold: boolean;
  claimsFullOfficialEquivalence: boolean;
  eliminatoryNote: string | null;
  eliminatoriaRule: EliminatoriaRule | null;
  expectedOptionCount: number | null;
  composition: ExamCompositionConfig | null;
  timerIsOfficial: boolean;
  timeEstimated: boolean;
  distributionEstimated: boolean;
  formatDisclaimer?: string | null;
  rationale?: string;
  notes?: string | null;
}
