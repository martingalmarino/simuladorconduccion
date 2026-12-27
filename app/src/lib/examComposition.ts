import { selectQuestionIds, shuffleCopy } from './engine';
import type {
  CompositionBlockConfig,
  ExamCompositionConfig,
  SelectableExamQuestion,
} from '../types/examComposition';

export interface CompositionBlockPool {
  id: string;
  count: number;
  questions: SelectableExamQuestion[];
}

export function filterQuestionsByBlockFilter(
  questions: readonly SelectableExamQuestion[],
  filter?: CompositionBlockConfig['filter'],
): SelectableExamQuestion[] {
  if (!filter) return [...questions];
  return questions.filter((q) => {
    if (filter.blockId && q.blockId !== filter.blockId) return false;
    for (const [key, value] of Object.entries(filter)) {
      if (key === 'blockId' || value == null) continue;
      const metaVal = q.meta?.[key];
      if (metaVal == null) {
        if (key === 'alcance' && q.blockId === value) continue;
        return false;
      }
      if (String(metaVal) !== value) return false;
    }
    return true;
  });
}

/**
 * Arma pools listos para seleccionar a partir de una composition y un mapa sourceRef→preguntas.
 * Falla si algún bloque tiene count null o pool insuficiente.
 */
export function buildCompositionPools(
  composition: ExamCompositionConfig,
  questionsBySource: ReadonlyMap<string, readonly SelectableExamQuestion[]>,
): CompositionBlockPool[] {
  return composition.blocks.map((block) => {
    if (block.count == null) {
      throw new Error(
        `El bloque "${block.id}" no tiene count definido; no se inventa la cantidad.`,
      );
    }
    const source = questionsBySource.get(block.sourceRef);
    if (!source) {
      throw new Error(`Fuente desconocida para el bloque "${block.id}": ${block.sourceRef}`);
    }
    const filtered = filterQuestionsByBlockFilter(source, block.filter);
    if (filtered.length < block.count) {
      throw new Error(
        `El bloque "${block.id}" pide ${block.count} preguntas pero el pool tiene ${filtered.length}.`,
      );
    }
    return { id: block.id, count: block.count, questions: filtered };
  });
}

/** Selección multi-bloque sin reemplazo global de IDs. */
export function selectQuestionIdsFromBlocks(
  blocks: readonly CompositionBlockPool[],
  random: () => number = Math.random,
): string[] {
  const selected: string[] = [];
  const seen = new Set<string>();

  for (const block of blocks) {
    const available = block.questions.filter((q) => !seen.has(q.id));
    const ids = selectQuestionIds(
      available.map((q) => ({ id: q.id, topic: q.topic })),
      block.count,
      random,
    );
    for (const id of ids) {
      if (seen.has(id)) {
        throw new Error(`ID duplicado entre bloques: ${id}`);
      }
      seen.add(id);
      selected.push(id);
    }
  }

  return shuffleCopy(selected, random);
}

export interface EliminatoryQuotaOptions {
  /** Pool explícito de IDs (PBA). Si falta, usa eliminatoria===true. */
  eliminatoryPool?: readonly string[] | null;
  /** IDs que no pueden entrar al simulacro. */
  excludeFromSimulacro?: readonly string[] | null;
}

/**
 * Selección con cupo de eliminatorias (p. ej. PBA: 5 del pool + resto no eliminatorias).
 * Con pool explícito no inventa flags: solo sortea de esa lista.
 * Sin pool, usa `eliminatoria === true`.
 * Excluye IDs de `excludeFromSimulacro` y preguntas con meta.contradiccion_fuente.
 */
export function selectQuestionIdsWithEliminatoryQuota(
  questions: readonly SelectableExamQuestion[],
  total: number,
  eliminatoryQuota: number,
  random: () => number = Math.random,
  options: EliminatoryQuotaOptions = {},
): string[] {
  if (eliminatoryQuota < 0) {
    throw new Error('eliminatoryQuota no puede ser negativo.');
  }
  if (eliminatoryQuota > total) {
    throw new Error('eliminatoryQuota no puede superar el total del examen.');
  }

  const excluded = new Set(options.excludeFromSimulacro ?? []);
  const usable = questions.filter(
    (q) => !excluded.has(q.id) && q.meta?.contradiccion_fuente !== true,
  );

  const pool = options.eliminatoryPool;
  let eliminatory: SelectableExamQuestion[];
  if (pool && pool.length > 0) {
    const poolSet = new Set(pool);
    for (const id of poolSet) {
      if (excluded.has(id)) {
        throw new Error(`El pool eliminatorio incluye un ID excluido del simulacro: ${id}`);
      }
    }
    eliminatory = usable.filter((q) => poolSet.has(q.id));
    if (eliminatory.length !== poolSet.size) {
      const found = new Set(eliminatory.map((q) => q.id));
      const missing = [...poolSet].filter((id) => !found.has(id));
      throw new Error(
        `El pool eliminatorio no coincide con el banco (faltan: ${missing.join(', ') || '—'}).`,
      );
    }
    const elaborada = eliminatory.find((q) => q.meta?.origen === 'elaborada');
    if (elaborada) {
      throw new Error(
        `Una pregunta elaborada no puede estar en el pool eliminatorio: ${elaborada.id}`,
      );
    }
  } else {
    eliminatory = usable.filter((q) => q.eliminatoria === true);
  }

  const eliminatoryIdSet = new Set(eliminatory.map((q) => q.id));
  const regular = usable.filter((q) => !eliminatoryIdSet.has(q.id));

  if (eliminatory.length < eliminatoryQuota) {
    throw new Error(
      `Se pidieron ${eliminatoryQuota} eliminatorias pero el pool solo tiene ${eliminatory.length}.`,
    );
  }
  const regularNeeded = total - eliminatoryQuota;
  if (regular.length < regularNeeded) {
    throw new Error(
      `Faltan preguntas no eliminatorias: se necesitan ${regularNeeded}, hay ${regular.length}.`,
    );
  }

  const elimIds = selectQuestionIds(
    eliminatory.map((q) => ({ id: q.id, topic: q.topic })),
    eliminatoryQuota,
    random,
  );
  const regularIds = selectQuestionIds(
    regular.map((q) => ({ id: q.id, topic: q.topic })),
    regularNeeded,
    random,
  );

  return shuffleCopy([...elimIds, ...regularIds], random);
}

export function resolveExamQuestionIds(input: {
  questions: readonly SelectableExamQuestion[];
  questionCount: number;
  composition?: ExamCompositionConfig | null;
  questionsBySource?: ReadonlyMap<string, readonly SelectableExamQuestion[]>;
  random?: () => number;
}): string[] {
  const random = input.random ?? Math.random;
  const composition = input.composition;

  if (composition?.strategy === 'multi-block') {
    if (!input.questionsBySource) {
      throw new Error('multi-block requiere questionsBySource.');
    }
    const pools = buildCompositionPools(composition, input.questionsBySource);
    return selectQuestionIdsFromBlocks(pools, random);
  }

  const quota = composition?.eliminatoryQuota;
  if (typeof quota === 'number' && quota > 0) {
    return selectQuestionIdsWithEliminatoryQuota(
      input.questions,
      input.questionCount,
      quota,
      random,
      {
        eliminatoryPool: composition?.eliminatoryPool,
        excludeFromSimulacro: composition?.excludeFromSimulacro,
      },
    );
  }

  const excluded = new Set(composition?.excludeFromSimulacro ?? []);
  const pool = input.questions.filter(
    (q) => !excluded.has(q.id) && q.meta?.contradiccion_fuente !== true,
  );
  return selectQuestionIds(
    pool.map((q) => ({ id: q.id, topic: q.topic })),
    input.questionCount,
    random,
  );
}

/** Utilidad: el banco admite N opciones variables (2+). */
export function assertVariableOptionCounts(
  questions: readonly { id: string; optionCount: number }[],
): void {
  for (const q of questions) {
    if (!Number.isInteger(q.optionCount) || q.optionCount < 2) {
      throw new Error(`Pregunta ${q.id} tiene optionCount inválido: ${q.optionCount}`);
    }
  }
}
