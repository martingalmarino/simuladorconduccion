/**
 * Composición genérica de un simulacro a partir de uno o varios bloques/bancos.
 * Los `count` null significan “aún no definido por producto”; el motor exige number al seleccionar.
 */

export type EliminatoriaRule = 'all_must_be_correct';

export interface CompositionBlockFilter {
  /** Coincide con Question.blockId / alcance de investigación. */
  blockId?: string;
  /** Filtros libres (p. ej. { alcance: "provincial" } en bancos de investigación). */
  [key: string]: string | undefined;
}

export interface CompositionBlockConfig {
  id: string;
  label: string;
  /** Referencia a bankId de producción o `research:<carpeta>`. */
  sourceRef: string;
  /**
   * Cantidad a tomar de este bloque.
   * null = pendiente de definición (no inventar en config; el motor no selecciona hasta que sea number).
   */
  count: number | null;
  filter?: CompositionBlockFilter | null;
}

export interface ExamCompositionExcludedQuestion {
  id: string;
  motivo: string;
}

export interface ExamCompositionConfig {
  strategy: 'single-bank' | 'multi-block';
  /** Total esperado del examen cuando está definido. */
  total: number | null;
  blocks: CompositionBlockConfig[];
  /**
   * Si el formato oficial exige N eliminatorias en el intento (PBA = 5).
   * Con `eliminatoryPool`, se sortean solo de esa lista explícita.
   * Sin pool, se usan preguntas con eliminatoria=true ya marcadas en el banco.
   */
  eliminatoryQuota?: number | null;
  /**
   * Pool explícito de IDs elegibles como eliminatorias (PBA: 10 de la batería).
   * No se deriva solo de eliminatoria_en_bateria.
   */
  eliminatoryPool?: string[] | null;
  /** IDs excluidos del pool (con motivo), p. ej. pba-018. */
  excludedFromEliminatoryPool?: ExamCompositionExcludedQuestion[] | null;
  /** IDs que nunca entran al sorteo del simulacro (ni como regulares). */
  excludeFromSimulacro?: string[] | null;
  notes?: string;
}

export interface SelectableExamQuestion {
  id: string;
  topic: string;
  blockId?: string | null;
  eliminatoria?: boolean;
  /** Cantidad de opciones (el motor no asume un fijo). */
  optionCount: number;
  meta?: Record<string, string | number | boolean | null>;
}
