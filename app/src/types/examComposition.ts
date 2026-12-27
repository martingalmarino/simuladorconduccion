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

export interface ExamCompositionConfig {
  strategy: 'single-bank' | 'multi-block';
  /** Total esperado del examen cuando está definido. */
  total: number | null;
  blocks: CompositionBlockConfig[];
  /**
   * Si el formato oficial exige N eliminatorias en el intento (PBA = 5).
   * Solo se usan preguntas con eliminatoria=true ya marcadas en el banco.
   */
  eliminatoryQuota?: number | null;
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
