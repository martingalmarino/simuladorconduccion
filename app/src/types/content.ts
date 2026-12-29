export type JurisdictionId =
  | 'ar-caba'
  | 'ar-x-cordoba-capital'
  | 'ar-nacional'
  | 'ar-santa-fe'
  | 'ar-pba';

export type QuestionOrigen = 'oficial' | 'elaborada';

export interface ContradictionSource {
  title: string;
  url: string;
  locator?: string;
}

export type ScopeKind = 'local' | 'national-framework';

export type LicenseClass = 'B1';

export type PracticeModeId = 'learn' | 'practice' | 'simulacro';

export type FeedbackTiming = 'immediate' | 'at-end';

export interface AnswerOption {
  id: string;
  text: string;
}

export interface QuestionSourceRef {
  sourceId: string;
  locator: string;
}

export interface Question {
  id: string;
  jurisdictionId: JurisdictionId;
  licenseClasses: LicenseClass[];
  topic: string;
  prompt: string;
  /** Cantidad variable por pregunta (CABA/PBA research: 2–4). No asumir un fijo. */
  options: AnswerOption[];
  correctOptionId: string;
  explanation: string;
  imageId: string | null;
  sources: QuestionSourceRef[];
  contentStatus: 'source-checked-draft';
  sourceCheckedAt: string;
  humanReviewedAt: string | null;
  humanReviewer: string | null;
  authorship: 'original-editorial';
  version: number;
  scopeKind?: ScopeKind;
  scopeNote?: string;
  /** Solo si el banco lo marca (p. ej. PBA). No inventar. */
  eliminatoria?: boolean;
  /** Bloque de composición (p. ej. provincial / municipal-rosario). */
  blockId?: string | null;
  /** Origen editorial (PBA: oficial vs elaborada). */
  origen?: QuestionOrigen | null;
  /** Contrastado con la fuente citada. */
  verificado?: boolean;
  /**
   * Contradicción detectada en la fuente oficial.
   * Solo válido con verificado=false; nunca entra al simulacro ni al pool eliminatorio.
   */
  contradiccion_fuente?: boolean;
  /** Texto de aviso para la UI (práctica por tema). */
  nota_contradiccion?: string | null;
  /** Fuentes del aviso de contradicción (no hardcodear en el componente). */
  fuentes_contradiccion?: ContradictionSource[] | null;
  /** Fecha de consulta del aviso de contradicción (texto para la UI). */
  fecha_consulta_contradiccion?: string | null;
}

export type BankPublicationStatus = 'published' | 'draft';

export interface QuestionBank {
  schemaVersion: string;
  bankId: string;
  title: string;
  coverage: string;
  expectedQuestionCount: number;
  status: BankPublicationStatus;
  questions: Question[];
  scopeKind?: ScopeKind;
  scopeNote?: string;
}

export interface Source {
  id: string;
  title: string;
  publisher: string;
  jurisdictionId: JurisdictionId;
  url: string;
  type: string;
  accessedAt: string;
  usage?: string;
}

export type SignFamily = 'P' | 'R' | 'I' | 'H' | 'S' | 'T' | 'F' | 'group';

export type SignShape =
  | 'circle'
  | 'diamond'
  | 'triangle'
  | 'inverted-triangle'
  | 'octagon'
  | 'rectangle'
  | 'cross'
  | 'chevron'
  | 'shield'
  | 'post'
  | 'road-marking'
  | 'device';

export interface Asset {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  origin: string;
  createdAt: string;
  note?: string;
  sourceId?: string;
  locator?: string;
  /** Catálogo de señales aún no referenciado por un banco publicado. */
  usageStatus?: 'catalog';
  license?: string;
  /** Familia del Anexo L / catálogo ANSV. */
  signFamily?: SignFamily;
  /** Silueta de la placa o del dispositivo. */
  shape?: SignShape;
  /** Colores declarados de la señal (nombres, no hex). */
  colors?: string[];
}

export interface PracticeModeConfig {
  id: PracticeModeId;
  label: string;
  feedback: FeedbackTiming;
  questionCounts: number[];
  timeLimitSeconds: number | null;
}

export interface JurisdictionPageCopy {
  title: string;
  h1: string;
  description: string;
  intro: string;
  notice: string;
  scopeLabel: string;
  sourceCheckedAt: string;
}

export interface JurisdictionConfig {
  id: JurisdictionId;
  label: string;
  slug: string;
  bankId: string;
  geographicScope: string;
  licenseClasses: LicenseClass[];
  fullSyllabus: boolean;
  scopeKind?: ScopeKind;
  practiceModes?: PracticeModeConfig[];
  notice?: string;
  contextLabel?: string;
  page?: JurisdictionPageCopy;
}

export type UpcomingTestStatus = 'proximamente';

export interface UpcomingTest {
  id: string;
  slug: string;
  licenseClass: string;
  title: string;
  subtitle: string;
  status: UpcomingTestStatus;
}

/** Banco temático (p. ej. señales): no aparece en el launcher de jurisdicciones. */
export interface TopicBankConfig {
  bankId: string;
  slug: string;
  label: string;
  jurisdictionId: JurisdictionId;
  geographicScope: string;
  licenseClasses: LicenseClass[];
  notice?: string;
  expectedQuestionCount?: number;
  practiceModes?: PracticeModeConfig[];
}

export interface SiteConfig {
  siteName: string;
  locale: string;
  siteUrl: string | null;
  indexableProduction: boolean;
  officialExamMode: {
    enabled: boolean;
    reason: string;
    profiles: unknown[];
  };
  practiceModes: PracticeModeConfig[];
  jurisdictions: JurisdictionConfig[];
  /** Bancos de práctica por tema (señales, etc.), fuera del launcher jurisdiccional. */
  topicBanks?: TopicBankConfig[];
  plannedClasses: string[];
  upcomingTests: UpcomingTest[];
  /** Bancos que ya no se publican en este sitio (p. ej. Córdoba → guiadelconductor.ar). */
  archivedBanks?: { bankId: string; reason: string }[];
  notice: string;
  launchReview: {
    humanContentReviewComplete: boolean;
    note: string;
  };
}

export interface ResolvedSource {
  sourceId: string;
  locator: string;
  title: string;
  publisher: string;
  url: string;
  accessedAt: string;
}

export interface SessionQuestion {
  id: string;
  prompt: string;
  topic: string;
  explanation: string;
  correctOptionId: string;
  options: AnswerOption[];
  image: Asset | null;
  sources: ResolvedSource[];
  sourceCheckedAt: string;
  version: number;
  scopeNote?: string | null;
  eliminatoria?: boolean;
  blockId?: string | null;
  origen?: QuestionOrigen | null;
  contradiccion_fuente?: boolean;
  nota_contradiccion?: string | null;
  fuentes_contradiccion?: ContradictionSource[] | null;
  fecha_consulta_contradiccion?: string | null;
}

export type SessionAnswerMap = Record<string, string | null>;

export interface PracticeSession {
  schemaVersion: 3;
  contentVersion: string;
  attemptId: string;
  bankId: string;
  jurisdictionId: JurisdictionId;
  jurisdictionSlug: string;
  jurisdictionLabel: string;
  licenseClasses: LicenseClass[];
  mode: PracticeModeId;
  feedback: FeedbackTiming;
  questionCount: number;
  questionIds: string[];
  questions: SessionQuestion[];
  answers: SessionAnswerMap;
  flaggedIds?: string[];
  submittedLearn: Record<string, boolean>;
  currentIndex: number;
  startedAt: string;
  finishedAt: string | null;
  status: 'active' | 'finished';
  /** Tema fijo cuando la sesión es práctica por tema. */
  topicFilter: string | null;
  /** Límite de tiempo en segundos; null = sin cronómetro. */
  timeLimitSeconds: number | null;
  /** Instantánea ISO en la que vence el intento (solo si hay timeLimitSeconds). */
  deadlineAt: string | null;
  timedOut: boolean;
  /** Snapshot del perfil de simulacro al iniciar. */
  examProfileId: string | null;
  usesOfficialThreshold: boolean;
  passMark: number | null;
  passPercent: number | null;
  passMarkText: string | null;
  simulacroLabel: string | null;
  claimsFullOfficialEquivalence: boolean;
  eliminatoryNote: string | null;
  eliminatoriaRule: 'all_must_be_correct' | null;
  timerIsOfficial: boolean;
  timeEstimated: boolean;
  distributionEstimated: boolean;
  formatDisclaimer: string | null;
  examSources: Array<{
    title: string;
    url: string;
    locator?: string;
    accessedAt?: string;
  }>;
}

export interface PracticeHistoryEntry {
  exam?: {
    profile: string | null;
    minimum: number;
    passed: boolean;
    failedEliminatory: number;
    eliminatoryRule: PracticeSession['eliminatoriaRule'];
    timedOut: boolean;
    timeLimit: number | null;
  };
  topicPerformance?: import('../lib/scoring').TopicPerformance[];
  attemptId: string;
  bankId: string;
  jurisdictionLabel: string;
  mode: PracticeModeId;
  questionCount: number;
  correctCount: number;
  unansweredCount: number;
  percentage: number;
  finishedAt: string;
}

export interface ScoreSummary {
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  percentage: number;
  missedQuestionIds: string[];
  unansweredQuestionIds: string[];
  topicsToReview: string[];
}
