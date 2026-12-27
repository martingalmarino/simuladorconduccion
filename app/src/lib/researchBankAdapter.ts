/**
 * Adaptador de bancos de investigación → forma usable por el motor.
 * No reescribe el contenido: solo normaliza IDs/opciones/flags presentes en el JSON.
 */

import type { SelectableExamQuestion } from '../types/examComposition';

export interface ResearchOptionObject {
  id?: string;
  texto?: string;
  text?: string;
}

export interface ResearchQuestion {
  id: string;
  pregunta: string;
  opciones: Array<string | ResearchOptionObject>;
  respuesta_correcta: string | number;
  respuesta_correcta_texto?: string;
  explicacion?: string;
  categoria?: string;
  alcance?: string;
  origen?: string;
  eliminatoria_en_bateria?: boolean | null;
  verificado?: boolean;
  contradiccion_fuente?: boolean | null;
}

export interface ResearchBankFile {
  jurisdiccion?: string;
  jurisdiccion_id?: string;
  total?: number;
  formato_examen?: string;
  preguntas: ResearchQuestion[];
}

export interface AdaptedResearchQuestion extends SelectableExamQuestion {
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation: string;
  eliminatoria: boolean;
  blockId: string | null;
}

function letterId(index: number): string {
  return String.fromCharCode(97 + index); // a, b, c...
}

export function adaptResearchQuestion(raw: ResearchQuestion): AdaptedResearchQuestion {
  const options = raw.opciones.map((opt, index) => {
    if (typeof opt === 'string') {
      return { id: letterId(index), text: opt };
    }
    const id = opt.id?.trim() || letterId(index);
    const text = (opt.texto ?? opt.text ?? '').trim();
    return { id, text };
  });

  if (options.length < 2) {
    throw new Error(`Pregunta ${raw.id} tiene menos de 2 opciones.`);
  }

  let correctOptionId: string;
  if (typeof raw.respuesta_correcta === 'number') {
    const idx = raw.respuesta_correcta;
    if (idx < 0 || idx >= options.length) {
      throw new Error(`respuesta_correcta numérica fuera de rango en ${raw.id}`);
    }
    correctOptionId = options[idx].id;
  } else {
    const token = String(raw.respuesta_correcta).trim();
    const byId = options.find((o) => o.id === token);
    if (byId) {
      correctOptionId = byId.id;
    } else {
      const byText = options.find((o) => o.text === token);
      if (!byText) {
        throw new Error(`No se resolvió respuesta_correcta en ${raw.id}`);
      }
      correctOptionId = byText.id;
    }
  }

  return {
    id: raw.id,
    topic: raw.categoria ?? 'sin-tema',
    blockId: raw.alcance ?? null,
    eliminatoria: raw.eliminatoria_en_bateria === true,
    optionCount: options.length,
    meta: {
      alcance: raw.alcance ?? null,
      origen: raw.origen ?? null,
      contradiccion_fuente: raw.contradiccion_fuente === true,
      verificado: raw.verificado ?? null,
    },
    prompt: raw.pregunta,
    options,
    correctOptionId,
    explanation: raw.explicacion ?? '',
  };
}

export function adaptResearchBank(file: ResearchBankFile): AdaptedResearchQuestion[] {
  return file.preguntas.map(adaptResearchQuestion);
}
