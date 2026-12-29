import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type {
  Asset,
  JurisdictionConfig,
  Question,
  QuestionBank,
  ResolvedSource,
  SessionQuestion,
  SiteConfig,
  Source,
  UpcomingTest,
} from '../types/content';
import { getExamProfile } from './examProfiles';
import { validateContentBundle } from './validate';

/** Datos del paquete padre; el cwd de npm scripts es siempre `app/`. */
const DATA_ROOT = path.resolve(process.cwd(), '../data');

function readJson<T>(relativePath: string): T {
  const fullPath = path.join(DATA_ROOT, relativePath);
  return JSON.parse(readFileSync(fullPath, 'utf8')) as T;
}

let cached:
  | {
      siteConfig: SiteConfig;
      sources: Source[];
      assets: Asset[];
      banks: Map<string, QuestionBank>;
      sourceById: Map<string, Source>;
      assetById: Map<string, Asset>;
      contentVersion: string;
    }
  | undefined;

function loadBundle() {
  if (cached) return cached;

  const siteConfig = readJson<SiteConfig>('site-config.json');
  const sources = readJson<Source[]>('sources.json');
  const assets = readJson<Asset[]>('assets.json');
  const banksList = siteConfig.jurisdictions.map((j) =>
    readJson<QuestionBank>(`${j.bankId}.json`),
  );
  const topicBanksList = (siteConfig.topicBanks ?? []).map((entry) =>
    readJson<QuestionBank>(`${entry.bankId}.json`),
  );
  const archivedBanksList = (siteConfig.archivedBanks ?? []).map((entry) =>
    readJson<QuestionBank>(`${entry.bankId}.json`),
  );

  validateContentBundle({
    siteConfig,
    sources,
    assets,
    banks: [...banksList, ...topicBanksList, ...archivedBanksList],
  });

  // Bancos activos (jurisdicciones + temáticos); los archivados solo pasan validación.
  const banks = new Map(
    [...banksList, ...topicBanksList].map((b) => [b.bankId, b]),
  );
  const sourceById = new Map(sources.map((s) => [s.id, s]));
  const assetById = new Map(assets.map((a) => [a.id, a]));

  const versionParts = [...banksList, ...topicBanksList].flatMap((bank) =>
    bank.questions.map((q) => `${q.id}:${q.version}`),
  );
  versionParts.sort();
  // Hash corto para no inlinear un string enorme en las islas del simulador.
  const contentVersion = `1.0.0:${createHash('sha256').update(versionParts.join('|')).digest('hex').slice(0, 16)}`;

  cached = {
    siteConfig,
    sources,
    assets,
    banks,
    sourceById,
    assetById,
    contentVersion,
  };
  return cached;
}

export function getSiteConfig(): SiteConfig {
  return loadBundle().siteConfig;
}

export function getSources(): Source[] {
  const { sources, siteConfig } = loadBundle();
  const activeJurisdictionIds = new Set(siteConfig.jurisdictions.map((j) => j.id));
  // No publicar fuentes de jurisdicciones archivadas (p. ej. Córdoba → guiadelconductor.ar).
  return sources.filter((source) => activeJurisdictionIds.has(source.jurisdictionId));
}

export function getAssets(): Asset[] {
  return loadBundle().assets;
}

export function getContentVersion(): string {
  return loadBundle().contentVersion;
}

export function getUpcomingTests(): UpcomingTest[] {
  return getSiteConfig().upcomingTests;
}

export function getUpcomingTestBySlug(slug: string): UpcomingTest | undefined {
  return getUpcomingTests().find((test) => test.slug === slug);
}

export function getJurisdictionBySlug(slug: string): JurisdictionConfig | undefined {
  return getSiteConfig().jurisdictions.find((j) => j.slug === slug);
}

export function requireJurisdiction(slug: string): JurisdictionConfig {
  const jurisdiction = getJurisdictionBySlug(slug);
  if (!jurisdiction) {
    throw new Error(`Jurisdicción desconocida: ${slug}`);
  }
  return jurisdiction;
}

export function getBank(bankId: string): QuestionBank {
  const bank = loadBundle().banks.get(bankId);
  if (!bank) {
    throw new Error(`Banco desconocido: ${bankId}`);
  }
  return bank;
}

export function getBankForSlug(slug: string): QuestionBank {
  const jurisdiction = requireJurisdiction(slug);
  return getBank(jurisdiction.bankId);
}

export function getQuestionsForSlug(slug: string): Question[] {
  return getBankForSlug(slug).questions;
}

export function getTopicBankBySlug(slug: string) {
  return getSiteConfig().topicBanks?.find((entry) => entry.slug === slug);
}

export function requireTopicBank(slug: string) {
  const entry = getTopicBankBySlug(slug);
  if (!entry) {
    throw new Error(`Banco temático desconocido: ${slug}`);
  }
  return entry;
}

/** JurisdictionConfig sintético para QuizApp sobre un banco temático. */
export function topicBankAsJurisdiction(slug: string): JurisdictionConfig {
  const entry = requireTopicBank(slug);
  return {
    id: entry.jurisdictionId,
    label: entry.label,
    slug: entry.slug,
    bankId: entry.bankId,
    geographicScope: entry.geographicScope,
    licenseClasses: entry.licenseClasses,
    fullSyllabus: false,
    scopeKind: 'national-framework',
    notice: entry.notice,
    practiceModes: entry.practiceModes,
  };
}

export function getPracticeModesForTopicBank(slug: string): SiteConfig['practiceModes'] {
  const entry = requireTopicBank(slug);
  return entry.practiceModes?.length
    ? entry.practiceModes
    : getSiteConfig().practiceModes.filter((mode) => mode.id !== 'simulacro');
}

export function getAsset(imageId: string | null): Asset | null {
  if (!imageId) return null;
  return loadBundle().assetById.get(imageId) ?? null;
}

export function resolveQuestionSources(question: Question): ResolvedSource[] {
  const { sourceById } = loadBundle();
  return question.sources.map((ref) => {
    const source = sourceById.get(ref.sourceId);
    if (!source) {
      throw new Error(`Fuente sin resolver: ${ref.sourceId}`);
    }
    return {
      sourceId: ref.sourceId,
      locator: ref.locator,
      title: source.title,
      publisher: source.publisher,
      url: source.url,
      accessedAt: source.accessedAt,
    };
  });
}

export function getPracticeModesForJurisdiction(
  jurisdiction: JurisdictionConfig,
): SiteConfig['practiceModes'] {
  const modes = jurisdiction.practiceModes?.length
    ? jurisdiction.practiceModes
    : getSiteConfig().practiceModes;
  const size = getBank(jurisdiction.bankId).questions.length;
  return modes.map((mode) =>
    mode.id === 'simulacro' ? mode : {
      ...mode,
      questionCounts: [...new Set(mode.questionCounts.map((n) => Math.min(n, size)))],
    },
  );
}

export function toSessionQuestion(
  question: Question,
  shuffledOptions: Question['options'],
): SessionQuestion {
  return {
    id: question.id,
    prompt: question.prompt,
    topic: question.topic,
    explanation: question.explanation,
    correctOptionId: question.correctOptionId,
    options: shuffledOptions,
    image: getAsset(question.imageId),
    sources: resolveQuestionSources(question),
    sourceCheckedAt: question.sourceCheckedAt,
    version: question.version,
    scopeNote: question.scopeNote ?? null,
  };
}

export function prepareQuestionsForClient(questions: Question[]) {
  return questions.map((question) => ({
    id: question.id,
    jurisdictionId: question.jurisdictionId,
    topic: question.topic,
    prompt: question.prompt,
    options: question.options,
    correctOptionId: question.correctOptionId,
    explanation: question.explanation,
    image: getAsset(question.imageId),
    sources: resolveQuestionSources(question),
    sourceCheckedAt: question.sourceCheckedAt,
    version: question.version,
    scopeNote: question.scopeNote ?? null,
    eliminatoria: question.eliminatoria === true,
    blockId: question.blockId ?? null,
    origen: question.origen ?? null,
    contradiccion_fuente: question.contradiccion_fuente === true,
    nota_contradiccion: question.nota_contradiccion ?? null,
    fuentes_contradiccion: question.fuentes_contradiccion ?? null,
    fecha_consulta_contradiccion: question.fecha_consulta_contradiccion ?? null,
  }));
}

export function sourcesForJurisdiction(jurisdictionId: string): Source[] {
  return getSources().filter((s) => s.jurisdictionId === jurisdictionId);
}

export function groupQuestionsByTopic(questions: Question[]): {
  topic: string;
  questions: Question[];
}[] {
  const map = new Map<string, Question[]>();
  for (const q of questions) {
    const list = map.get(q.topic) ?? [];
    list.push(q);
    map.set(q.topic, list);
  }
  return [...map.entries()].map(([topic, list]) => ({ topic, questions: list }));
}

export function getAllPreparedQuestionsForClient() {
  const config = getSiteConfig();
  const banks = [
    ...config.jurisdictions,
    ...(config.topicBanks ?? []).map(({ slug }) => topicBankAsJurisdiction(slug)),
  ];
  return banks.flatMap((jurisdiction) => {
    const prepared = prepareQuestionsForClient(getBank(jurisdiction.bankId).questions);
    return prepared.map((question) => ({
      ...question,
      bankId: jurisdiction.bankId,
      jurisdictionLabel: jurisdiction.label,
      jurisdictionSlug: jurisdiction.slug,
    }));
  });
}

/**
 * Fuentes adicionales para composition multi-bloque (sourceRef → preguntas preparadas).
 * Incluye bancos activos y el banco nacional cuando el perfil lo pide.
 */
export function getCompositionSourcesForSlug(
  slug: string,
): Record<string, ReturnType<typeof prepareQuestionsForClient>> {
  const jurisdiction = requireJurisdiction(slug);
  const profile = getExamProfile(jurisdiction.id, 'B1');
  const composition = profile?.composition;
  if (!composition || composition.strategy !== 'multi-block') {
    return {};
  }

  const result: Record<string, ReturnType<typeof prepareQuestionsForClient>> = {};
  for (const block of composition.blocks) {
    const ref = block.sourceRef;
    if (result[ref]) continue;
    if (ref.startsWith('research:')) continue;
    result[ref] = prepareQuestionsForClient(getBank(ref).questions);
  }
  return result;
}
