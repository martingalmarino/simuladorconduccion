import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type {
  Asset,
  QuestionBank,
  SiteConfig,
  Source,
} from '../types/content';

const APP_ROOT = process.cwd();
const PUBLIC_ROOT = path.join(APP_ROOT, 'public');

export class ContentValidationError extends Error {
  constructor(messages: string[]) {
    super(`Validación de contenido fallida:\n- ${messages.join('\n- ')}`);
    this.name = 'ContentValidationError';
  }
}

export function validateContentBundle(input: {
  siteConfig: SiteConfig;
  sources: Source[];
  assets: Asset[];
  banks: QuestionBank[];
}): void {
  const errors: string[] = [];
  const sourceById = new Map(input.sources.map((s) => [s.id, s]));
  const assetById = new Map(input.assets.map((a) => [a.id, a]));
  const bankById = new Map(input.banks.map((b) => [b.bankId, b]));
  const usedAssets = new Set<string>();
  const allQuestionIds = new Set<string>();

  if (input.sources.length !== sourceById.size) {
    errors.push('Hay IDs de fuente duplicados.');
  }
  if (input.assets.length !== assetById.size) {
    errors.push('Hay IDs de imagen duplicados.');
  }
  if (!sourceById.has('ar-anexo-l-decreto-196-2025')) {
    errors.push('Falta la fuente requerida ar-anexo-l-decreto-196-2025.');
  }

  const missingAssetFiles = new Set<string>();
  for (const asset of input.assets) {
    if (!asset.src.startsWith('/images/questions/')) {
      errors.push(`Ruta de imagen inesperada: ${asset.id}`);
      continue;
    }
    const filePath = path.resolve(PUBLIC_ROOT, asset.src.replace(/^\//, ''));
    if (!filePath.startsWith(PUBLIC_ROOT + path.sep) && filePath !== PUBLIC_ROOT) {
      errors.push(`La imagen escapa de public/: ${asset.id}`);
    }
    if (!existsSync(filePath)) {
      missingAssetFiles.add(asset.id);
    }
    if (!asset.alt.trim()) {
      errors.push(`Falta texto alternativo: ${asset.id}`);
    }
  }

  for (const jurisdiction of input.siteConfig.jurisdictions) {
    const bank = bankById.get(jurisdiction.bankId);
    if (!bank) {
      errors.push(`Banco ausente para ${jurisdiction.id}: ${jurisdiction.bankId}`);
      continue;
    }
    const bankStatus = bank.status === 'draft' ? 'draft' : 'published';
    const reportMissingImage = (message: string) => {
      if (bankStatus === 'draft') {
        // Draft banks: missing assets are non-blocking in the app bundle check.
        return;
      }
      errors.push(message);
    };
    if (!['1.0.0', '1.1.0'].includes(bank.schemaVersion)) {
      errors.push(`Schema desconocido en ${bank.bankId}: ${bank.schemaVersion}`);
    }
    if (bank.questions.length < 1) {
      errors.push(`El banco ${bank.bankId} no tiene preguntas.`);
    }
    if (
      typeof bank.expectedQuestionCount !== 'number' ||
      bank.expectedQuestionCount < 1
    ) {
      errors.push(`Falta expectedQuestionCount en ${bank.bankId}.`);
    } else if (bank.questions.length !== bank.expectedQuestionCount) {
      errors.push(
        `Cantidad de preguntas distinta a la configurada en ${bank.bankId}: esperaba ${bank.expectedQuestionCount}, hay ${bank.questions.length}.`,
      );
    }
    if (bank.status !== 'published' && bank.status !== 'draft') {
      errors.push(`Estado de banco inválido en ${bank.bankId}.`);
    }
    if (bank.bankId === 'argentina-b1') {
      if (bank.schemaVersion !== '1.1.0') {
        errors.push('El banco nacional debe usar schema 1.1.0.');
      }
      if (bank.scopeKind !== 'national-framework') {
        errors.push('El banco nacional debe declarar scopeKind national-framework.');
      }
    }
    for (const question of bank.questions) {
      if (allQuestionIds.has(question.id)) {
        errors.push(`ID de pregunta duplicado: ${question.id}`);
      }
      allQuestionIds.add(question.id);

      if (question.jurisdictionId !== jurisdiction.id) {
        errors.push(`Pregunta de otra jurisdicción: ${question.id}`);
      }

      const optionIds = question.options.map((o) => o.id);
      if (new Set(optionIds).size !== optionIds.length) {
        errors.push(`Opciones duplicadas: ${question.id}`);
      }
      if (!optionIds.includes(question.correctOptionId)) {
        errors.push(`correctOptionId no resuelve en ${question.id}`);
      }

      if (bank.schemaVersion === '1.1.0') {
        if (question.scopeKind !== 'national-framework') {
          errors.push(`Falta scopeKind en ${question.id}`);
        }
        if (!question.scopeNote?.trim()) {
          errors.push(`Falta scopeNote en ${question.id}`);
        }
      }

      for (const ref of question.sources) {
        const source = sourceById.get(ref.sourceId);
        if (!source) {
          errors.push(`Fuente inexistente ${ref.sourceId} en ${question.id}`);
        } else if (source.jurisdictionId !== jurisdiction.id) {
          errors.push(`Fuente de otra jurisdicción en ${question.id}`);
        }
        if (!ref.locator.trim()) {
          errors.push(`Localizador vacío en ${question.id}`);
        }
      }

      if (question.imageId) {
        if (!assetById.has(question.imageId)) {
          reportMissingImage(`Imagen desconocida ${question.imageId} en ${question.id}`);
        } else {
          usedAssets.add(question.imageId);
          if (missingAssetFiles.has(question.imageId)) {
            const asset = assetById.get(question.imageId)!;
            reportMissingImage(
              `Falta el archivo de imagen: ${question.imageId} (${asset.src}) en ${question.id}`,
            );
          }
        }
      }

      if (question.contradiccion_fuente === true) {
        if (question.verificado !== false) {
          errors.push(
            `contradiccion_fuente solo se admite con verificado=false: ${question.id}`,
          );
        }
        if (!question.nota_contradiccion?.trim()) {
          errors.push(`Falta nota_contradiccion en ${question.id}`);
        }
        if (!question.fuentes_contradiccion?.length) {
          errors.push(`Faltan fuentes_contradiccion en ${question.id}`);
        }
        if (!question.fecha_consulta_contradiccion?.trim()) {
          errors.push(`Falta fecha_consulta_contradiccion en ${question.id}`);
        }
      }

      if (
        bank.bankId === 'buenos-aires-b1' &&
        question.origen === 'elaborada' &&
        question.eliminatoria === true
      ) {
        errors.push(`Una elaborada no puede ser eliminatoria: ${question.id}`);
      }
    }

    if (bank.bankId === 'buenos-aires-b1') {
      if (bank.status !== 'published') {
        errors.push('El banco PBA debe estar published.');
      }
      if (bank.expectedQuestionCount !== 69) {
        errors.push('El banco PBA debe declarar expectedQuestionCount 69.');
      }
      const elimCount = bank.questions.filter((q) => q.eliminatoria === true).length;
      if (elimCount < 5) {
        errors.push(
          `El banco PBA necesita al menos 5 eliminatorias marcadas; hay ${elimCount}.`,
        );
      }
    }
  }

  for (const topicBank of input.siteConfig.topicBanks ?? []) {
    const bank = bankById.get(topicBank.bankId);
    if (!bank) {
      errors.push(`Banco temático ausente: ${topicBank.bankId}`);
      continue;
    }
    const bankStatus = bank.status === 'draft' ? 'draft' : 'published';
    const reportMissingImage = (message: string) => {
      if (bankStatus === 'draft') return;
      errors.push(message);
    };
    if (!['1.0.0', '1.1.0'].includes(bank.schemaVersion)) {
      errors.push(`Schema desconocido en ${bank.bankId}: ${bank.schemaVersion}`);
    }
    if (bank.questions.length < 1) {
      errors.push(`El banco ${bank.bankId} no tiene preguntas.`);
    }
    if (
      typeof bank.expectedQuestionCount !== 'number' ||
      bank.expectedQuestionCount < 1
    ) {
      errors.push(`Falta expectedQuestionCount en ${bank.bankId}.`);
    } else if (bank.questions.length !== bank.expectedQuestionCount) {
      errors.push(
        `Cantidad de preguntas distinta a la configurada en ${bank.bankId}: esperaba ${bank.expectedQuestionCount}, hay ${bank.questions.length}.`,
      );
    }
    if (
      typeof topicBank.expectedQuestionCount === 'number' &&
      topicBank.expectedQuestionCount !== bank.questions.length
    ) {
      errors.push(
        `Cantidad distinta a topicBanks.expectedQuestionCount en ${bank.bankId}: esperaba ${topicBank.expectedQuestionCount}, hay ${bank.questions.length}.`,
      );
    }
    if (bank.status !== 'published' && bank.status !== 'draft') {
      errors.push(`Estado de banco inválido en ${bank.bankId}.`);
    }
    if (bank.bankId === 'senales-b1') {
      if (bank.schemaVersion !== '1.1.0') {
        errors.push('El banco de señales debe usar schema 1.1.0.');
      }
      if (bank.scopeKind !== 'national-framework') {
        errors.push('El banco de señales debe declarar scopeKind national-framework.');
      }
      if (bank.expectedQuestionCount !== 25) {
        errors.push('El banco de señales debe declarar expectedQuestionCount 25.');
      }
    }
    for (const question of bank.questions) {
      if (allQuestionIds.has(question.id)) {
        errors.push(`ID de pregunta duplicado: ${question.id}`);
      }
      allQuestionIds.add(question.id);

      if (question.jurisdictionId !== topicBank.jurisdictionId) {
        errors.push(`Pregunta de otra jurisdicción: ${question.id}`);
      }

      const optionIds = question.options.map((o) => o.id);
      if (new Set(optionIds).size !== optionIds.length) {
        errors.push(`Opciones duplicadas: ${question.id}`);
      }
      if (!optionIds.includes(question.correctOptionId)) {
        errors.push(`correctOptionId no resuelve en ${question.id}`);
      }

      if (bank.schemaVersion === '1.1.0') {
        if (question.scopeKind !== 'national-framework') {
          errors.push(`Falta scopeKind en ${question.id}`);
        }
        if (!question.scopeNote?.trim()) {
          errors.push(`Falta scopeNote en ${question.id}`);
        }
      }

      for (const ref of question.sources) {
        const source = sourceById.get(ref.sourceId);
        if (!source) {
          errors.push(`Fuente inexistente ${ref.sourceId} en ${question.id}`);
        } else if (source.jurisdictionId !== topicBank.jurisdictionId) {
          errors.push(`Fuente de otra jurisdicción en ${question.id}`);
        }
        if (!ref.locator.trim()) {
          errors.push(`Localizador vacío en ${question.id}`);
        }
      }

      if (bank.bankId === 'senales-b1' && !question.imageId) {
        errors.push(`Pregunta de señales sin imageId: ${question.id}`);
      }

      if (question.imageId) {
        if (!assetById.has(question.imageId)) {
          reportMissingImage(`Imagen desconocida ${question.imageId} en ${question.id}`);
        } else {
          usedAssets.add(question.imageId);
          if (missingAssetFiles.has(question.imageId)) {
            const asset = assetById.get(question.imageId)!;
            reportMissingImage(
              `Falta el archivo de imagen: ${question.imageId} (${asset.src}) en ${question.id}`,
            );
          }
        }
      }
    }
  }

  const activeBankIds = new Set([
    ...input.siteConfig.jurisdictions.map((j) => j.bankId),
    ...(input.siteConfig.topicBanks ?? []).map((t) => t.bankId),
  ]);
  for (const archived of input.siteConfig.archivedBanks ?? []) {
    if (activeBankIds.has(archived.bankId)) {
      errors.push(`Banco archivado todavía activo: ${archived.bankId}`);
    }
    const bank = bankById.get(archived.bankId);
    if (!bank) {
      errors.push(`Banco archivado ausente: ${archived.bankId}`);
      continue;
    }
    for (const question of bank.questions) {
      if (question.imageId) {
        if (!assetById.has(question.imageId)) {
          errors.push(`Imagen desconocida ${question.imageId} en banco archivado ${question.id}`);
        } else {
          usedAssets.add(question.imageId);
        }
      }
    }
  }

  for (const asset of input.assets) {
    const referenced = usedAssets.has(asset.id);
    if (asset.usageStatus === 'catalog') {
      if (referenced) {
        errors.push(
          `Imagen de catálogo referenciada por preguntas (quitá usageStatus catalog): ${asset.id}`,
        );
      }
      continue;
    }
    if (!referenced) {
      errors.push(`Imagen sin referencias: ${asset.id}`);
    }
  }

  if (input.siteConfig.officialExamMode.enabled) {
    // Los perfiles verificados viven en data/exam-profiles.json (no en site-config.profiles).
    try {
      const examProfilesPath = path.resolve(APP_ROOT, '../data/exam-profiles.json');
      const raw = JSON.parse(readFileSync(examProfilesPath, 'utf8')) as {
        profiles?: Array<{
          enabled?: boolean;
          verified?: boolean;
          questionCount?: number | null;
          passMark?: number | null;
          jurisdictionId?: string | null;
        }>;
      };
      const usable = (raw.profiles ?? []).filter(
        (profile) =>
          profile.enabled !== false &&
          profile.verified === true &&
          typeof profile.questionCount === 'number' &&
          typeof profile.passMark === 'number' &&
          Boolean(profile.jurisdictionId),
      );
      if (usable.length === 0) {
        errors.push('El modo de examen oficial está habilitado sin perfiles verificados.');
      }
    } catch {
      errors.push('No se pudo leer data/exam-profiles.json para validar el modo oficial.');
    }
  }

  const jurisdictionSlugs = new Set(input.siteConfig.jurisdictions.map((j) => j.slug));
  const upcomingSlugs = new Set<string>();
  for (const test of input.siteConfig.upcomingTests) {
    if (test.status !== 'proximamente') {
      errors.push(`Estado inesperado en test anunciado: ${test.id}`);
    }
    if (!test.slug.trim() || !test.title.trim() || !test.subtitle.trim()) {
      errors.push(`Faltan datos del test anunciado: ${test.id}`);
    }
    if (upcomingSlugs.has(test.slug) || jurisdictionSlugs.has(test.slug)) {
      errors.push(`Slug de test anunciado en conflicto: ${test.slug}`);
    }
    upcomingSlugs.add(test.slug);
  }

  if (errors.length > 0) {
    throw new ContentValidationError(errors);
  }
}

export function assertProductionReadiness(env: {
  siteUrl: string | null | undefined;
  indexableProduction: boolean;
}): { ok: boolean; messages: string[] } {
  const messages: string[] = [];
  if (env.indexableProduction) {
    if (!env.siteUrl) {
      messages.push('INDEXABLE_PRODUCTION=true requiere SITE_URL absoluto HTTPS.');
    } else {
      try {
        const url = new URL(env.siteUrl);
        if (url.protocol !== 'https:') {
          messages.push('SITE_URL debe usar HTTPS en producción indexable.');
        }
        if (url.pathname !== '/' && url.pathname !== '') {
          messages.push('SITE_URL no debe incluir una ruta distinta de /.');
        }
      } catch {
        messages.push('SITE_URL no es una URL válida.');
      }
    }
  }
  return { ok: messages.length === 0, messages };
}
