import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  resolveExamQuestionIds,
  selectQuestionIdsWithEliminatoryQuota,
} from '../lib/examComposition';
import { evaluateAttemptOutcome } from '../lib/examOutcome';
import { getExamProfile, resolveSimulacroConfig } from '../lib/examProfiles';
import { adaptResearchBank, type ResearchBankFile } from '../lib/researchBankAdapter';
import { buildAttemptResult } from '../lib/scoring';
import type { QuestionBank } from '../types/content';
import type { SelectableExamQuestion } from '../types/examComposition';

const DATA_ROOT = path.resolve(process.cwd(), '../data');
const RESEARCH_ROOT = path.join(DATA_ROOT, 'research');

const PBA_POOL = [
  'pba-002',
  'pba-007',
  'pba-019',
  'pba-021',
  'pba-027',
  'pba-029',
  'pba-031',
  'pba-033',
  'pba-038',
  'pba-042',
] as const;

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function loadBank(): QuestionBank {
  return JSON.parse(
    readFileSync(path.join(DATA_ROOT, 'buenos-aires-b1.json'), 'utf8'),
  ) as QuestionBank;
}

function toSelectable(bank: QuestionBank): SelectableExamQuestion[] {
  return bank.questions.map((q) => ({
    id: q.id,
    topic: q.topic,
    eliminatoria: q.eliminatoria === true,
    optionCount: q.options.length,
    meta: {
      origen: q.origen ?? null,
      contradiccion_fuente: q.contradiccion_fuente === true,
    },
  }));
}

describe('PBA simulacro composition', () => {
  it('perfil ar-pba-b1: 40 preguntas, 7200s, 30/40, pool de 10, pba-018 excluida', () => {
    const profile = getExamProfile('ar-pba', 'B1');
    expect(profile?.enabled).toBe(true);
    expect(profile?.questionCount).toBe(40);
    expect(profile?.timeLimitSeconds).toBe(7200);
    expect(profile?.passMark).toBe(30);
    expect(profile?.eliminatoriaRule).toBe('all_must_be_correct');
    expect(profile?.composition?.eliminatoryQuota).toBe(5);
    expect(profile?.composition?.eliminatoryPool).toEqual([...PBA_POOL]);
    expect(profile?.composition?.excludeFromSimulacro).toContain('pba-018');

    const resolved = resolveSimulacroConfig('ar-pba', 69, {
      officialExamModeEnabled: true,
    });
    expect(resolved.usesOfficialThreshold).toBe(true);
    expect(resolved.questionCount).toBe(40);
    expect(resolved.timeLimitSeconds).toBe(7200);
    expect(resolved.passMark).toBe(30);
    expect(resolved.timerIsOfficial).toBe(true);
    expect(resolved.claimsFullOfficialEquivalence).toBe(false);
    expect(resolved.eliminatoryNote).toMatch(/aproximación no oficial/i);
  });

  it('el sorteo da 40 únicas con exactamente 5 del pool y ninguna elaborada eliminatoria', () => {
    const bank = loadBank();
    const selectable = toSelectable(bank);
    const byId = new Map(bank.questions.map((q) => [q.id, q]));

    for (let seed = 1; seed <= 8; seed += 1) {
      const ids = selectQuestionIdsWithEliminatoryQuota(
        selectable,
        40,
        5,
        seededRandom(seed),
        {
          eliminatoryPool: PBA_POOL,
          excludeFromSimulacro: ['pba-018'],
        },
      );
      expect(ids).toHaveLength(40);
      expect(new Set(ids).size).toBe(40);
      expect(ids).not.toContain('pba-018');

      const elimDrawn = ids.filter((id) => (PBA_POOL as readonly string[]).includes(id));
      expect(elimDrawn).toHaveLength(5);
      for (const id of elimDrawn) {
        expect(byId.get(id)?.origen).toBe('oficial');
        expect(byId.get(id)?.origen).not.toBe('elaborada');
        expect(byId.get(id)?.contradiccion_fuente).not.toBe(true);
      }
    }
  });

  it('resolveExamQuestionIds con composition del perfil nunca incluye pba-018', () => {
    const bank = loadBank();
    const profile = getExamProfile('ar-pba', 'B1');
    expect(profile?.composition).toBeTruthy();
    const ids = resolveExamQuestionIds({
      questions: toSelectable(bank),
      questionCount: 40,
      composition: profile!.composition,
      random: seededRandom(42),
    });
    expect(ids).toHaveLength(40);
    expect(ids).not.toContain('pba-018');
    const elim = ids.filter((id) => (PBA_POOL as readonly string[]).includes(id));
    expect(elim).toHaveLength(5);
  });

  it('pool research adaptado: 10 del pool, pba-018 con contradicción y fuera del sorteo', () => {
    const research = JSON.parse(
      readFileSync(path.join(RESEARCH_ROOT, 'buenos-aires/preguntas.json'), 'utf8'),
    ) as ResearchBankFile;
    const adapted = adaptResearchBank(research);
    expect(adapted).toHaveLength(69);
    const p18 = adapted.find((q) => q.id === 'pba-018');
    expect(p18?.eliminatoria).toBe(true);
    expect(p18?.meta?.contradiccion_fuente).toBe(true);

    const ids = selectQuestionIdsWithEliminatoryQuota(adapted, 40, 5, seededRandom(3), {
      eliminatoryPool: PBA_POOL,
      excludeFromSimulacro: ['pba-018'],
    });
    expect(ids).not.toContain('pba-018');
  });
});

describe('PBA verdict boundaries', () => {
  const elimIds = ['e1', 'e2', 'e3', 'e4', 'e5'];
  const regularIds = Array.from({ length: 35 }, (_, i) => `r${i + 1}`);
  const allIds = [...elimIds, ...regularIds];

  function answersWith(
    correctCount: number,
    failedElimIds: string[] = [],
  ): Record<string, string | null> {
    const failed = new Set(failedElimIds);
    const answers: Record<string, string | null> = {};
    let remaining = correctCount;
    for (const id of allIds) {
      if (failed.has(id)) {
        answers[id] = `${id}-bad`;
        continue;
      }
      if (remaining > 0) {
        answers[id] = `${id}-ok`;
        remaining -= 1;
      } else {
        answers[id] = `${id}-bad`;
      }
    }
    return answers;
  }

  it('30 correctas con 5 eliminatorias bien = pass', () => {
    const correctById = new Map(allIds.map((id) => [id, `${id}-ok`]));
    // 5 elim ok + 25 regular ok = 30
    const answers = answersWith(30);
    const result = evaluateAttemptOutcome({
      correct: 30,
      passMark: 30,
      usesOfficialThreshold: true,
      eliminatoriaRule: 'all_must_be_correct',
      eliminatoryQuestionIds: elimIds,
      answers,
      correctById,
    });
    expect(result.outcome).toBe('pass');
    expect(result.failedEliminatoryIds).toEqual([]);
  });

  it('29 correctas = fail', () => {
    const correctById = new Map(allIds.map((id) => [id, `${id}-ok`]));
    const result = evaluateAttemptOutcome({
      correct: 29,
      passMark: 30,
      usesOfficialThreshold: true,
      eliminatoriaRule: 'all_must_be_correct',
      eliminatoryQuestionIds: elimIds,
      answers: answersWith(29),
      correctById,
    });
    expect(result.outcome).toBe('fail');
  });

  it('35 correctas con una eliminatoria mal = fail', () => {
    const correctById = new Map(allIds.map((id) => [id, `${id}-ok`]));
    const answers = answersWith(35, ['e2']);
    // force e2 wrong while keeping 35 correct overall is tricky; evaluate uses correct count separately
    const result = evaluateAttemptOutcome({
      correct: 35,
      passMark: 30,
      usesOfficialThreshold: true,
      eliminatoriaRule: 'all_must_be_correct',
      eliminatoryQuestionIds: elimIds,
      answers,
      correctById,
    });
    expect(result.outcome).toBe('fail');
    expect(result.failedEliminatoryIds).toEqual(['e2']);
  });

  it('timeout: solo evalúa las contestadas (sin responder no suman)', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const correctById = new Map(ids.map((id) => [id, `${id}-ok`]));
    const result = buildAttemptResult({
      questionIds: ids,
      answers: { a: 'a-ok', b: 'b-ok', c: null, d: null },
      correctById,
      topicsById: new Map(ids.map((id) => [id, 't'])),
      passMark: 3,
      usesOfficialThreshold: true,
      eliminatoriaRule: 'all_must_be_correct',
      eliminatoryQuestionIds: [],
    });
    expect(result.correct).toBe(2);
    expect(result.unanswered).toBe(2);
    expect(result.outcome).toBe('fail');
  });
});

describe('PBA bank invariants', () => {
  it('69 preguntas published; ninguna elaborada eliminatoria; pba-018 contradicción', () => {
    const bank = loadBank();
    expect(bank.status).toBe('published');
    expect(bank.expectedQuestionCount).toBe(69);
    expect(bank.questions).toHaveLength(69);
    expect(
      bank.questions.filter((q) => q.origen === 'elaborada' && q.eliminatoria),
    ).toEqual([]);
    const p18 = bank.questions.find((q) => q.id === 'pba-018');
    expect(p18?.verificado).toBe(false);
    expect(p18?.contradiccion_fuente).toBe(true);
    expect(p18?.nota_contradiccion).toBe(
      "Atención: la batería oficial de la Provincia de Buenos Aires marca como correcta 'a no más de 10 km/h' (pregunta 96, de carácter eliminatorio). Sin embargo, la misma batería indica 30 km/h en la pregunta 134, y la Ley Nacional de Tránsito 24.449 (art. 51, inc. e, punto 1) fija 30 km/h como velocidad máxima en esta situación. Es una contradicción de la fuente oficial: la ley vigente dice 30 km/h. Si te toca en el examen, consultá en tu centro emisor qué respuesta toman como válida.",
    );
    expect(p18?.fecha_consulta_contradiccion).toBe('27/12/2026');
    expect(p18?.fuentes_contradiccion).toEqual([
      {
        title: 'Cuestionario oficial de PBA',
        url: 'https://www.gba.gob.ar/static/seguridadvial/docs/cuestionario.pdf',
        locator: 'preguntas 96 y 134',
      },
      {
        title: 'Ley 24.449, art. 51',
        url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/818/texact.htm',
        locator: 'art. 51, inc. e, punto 1',
      },
    ]);
    for (const id of PBA_POOL) {
      const q = bank.questions.find((item) => item.id === id);
      expect(q?.origen).toBe('oficial');
    }
  });
});
