import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  assertVariableOptionCounts,
  resolveExamQuestionIds,
  selectQuestionIdsFromBlocks,
  selectQuestionIdsWithEliminatoryQuota,
} from '../lib/examComposition';
import {
  adaptResearchBank,
  type ResearchBankFile,
} from '../lib/researchBankAdapter';
import { evaluateAttemptOutcome } from '../lib/examOutcome';
import { gradeAnswer, shuffleOptions } from '../lib/engine';
import { buildAttemptResult } from '../lib/scoring';
import type { SelectableExamQuestion } from '../types/examComposition';

const RESEARCH_ROOT = path.resolve(process.cwd(), '../data/research');

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function loadResearch(folder: string): ResearchBankFile {
  return JSON.parse(
    readFileSync(path.join(RESEARCH_ROOT, folder, 'preguntas.json'), 'utf8'),
  ) as ResearchBankFile;
}

describe('variable option counts', () => {
  it('acepta 2–4 opciones y califica por ID tras shuffle', () => {
    const options = [
      { id: 'a', text: 'Uno' },
      { id: 'b', text: 'Dos' },
      { id: 'c', text: 'Tres' },
      { id: 'd', text: 'Cuatro' },
    ];
    const shuffled = shuffleOptions(options, seededRandom(4));
    expect(shuffled).toHaveLength(4);
    expect(gradeAnswer('c', 'c')).toBe(true);
    expect(gradeAnswer(shuffled[0].id, 'c')).toBe(shuffled[0].id === 'c');
  });

  it('el banco research de CABA tiene solo 3 opciones por pregunta', () => {
    const adapted = adaptResearchBank(loadResearch('caba'));
    expect(adapted.length).toBeGreaterThan(10);
    assertVariableOptionCounts(adapted);
    expect(adapted.every((q) => q.optionCount === 3)).toBe(true);
  });

  it('PBA research admite optionCount variable', () => {
    const adapted = adaptResearchBank(loadResearch('buenos-aires'));
    const counts = new Set(adapted.map((q) => q.optionCount));
    expect(counts.has(3)).toBe(true);
    expect([...counts].every((n) => n >= 2)).toBe(true);
  });
});

describe('eliminatorias all_must_be_correct', () => {
  it('adapta flags eliminatoria_en_bateria sin inventar', () => {
    const adapted = adaptResearchBank(loadResearch('buenos-aires'));
    const elim = adapted.filter((q) => q.eliminatoria);
    expect(elim.length).toBe(11); // incluye pba-018 (excluida del pool de simulacro)
    expect(adapted.some((q) => q.eliminatoria !== true)).toBe(true);
    expect(adapted.find((q) => q.id === 'pba-018')?.meta?.contradiccion_fuente).toBe(true);
  });

  it('desaprueba si falla una eliminatoria aunque el puntaje numérico alcance', () => {
    const ids = ['e1', 'e2', 'e3', 'e4', 'e5', 'r1', 'r2', 'r3'];
    const correctById = new Map(ids.map((id) => [id, `${id}-ok`]));
    const answers = Object.fromEntries(
      ids.map((id) => [id, id === 'e2' ? `${id}-bad` : `${id}-ok`]),
    );
    const result = evaluateAttemptOutcome({
      correct: 7,
      passMark: 6,
      usesOfficialThreshold: true,
      eliminatoriaRule: 'all_must_be_correct',
      eliminatoryQuestionIds: ['e1', 'e2', 'e3', 'e4', 'e5'],
      answers,
      correctById,
    });
    expect(result.outcome).toBe('fail');
    expect(result.failedEliminatoryIds).toEqual(['e2']);
  });

  it('aprueba solo si umbral y todas las eliminatorias están bien', () => {
    const ids = ['e1', 'e2', 'n1', 'n2'];
    const correctById = new Map(ids.map((id) => [id, `${id}-ok`]));
    const answers = Object.fromEntries(ids.map((id) => [id, `${id}-ok`]));
    const result = buildAttemptResult({
      questionIds: ids,
      answers,
      correctById,
      topicsById: new Map(ids.map((id) => [id, 't'])),
      passMark: 3,
      usesOfficialThreshold: true,
      eliminatoriaRule: 'all_must_be_correct',
      eliminatoryQuestionIds: ['e1', 'e2'],
    });
    expect(result.correct).toBe(4);
    expect(result.outcome).toBe('pass');
    expect(result.failedEliminatoryIds).toEqual([]);
  });

  it('selectQuestionIdsWithEliminatoryQuota toma exactamente N eliminatorias', () => {
    const adapted = adaptResearchBank(loadResearch('buenos-aires'));
    const ids = selectQuestionIdsWithEliminatoryQuota(adapted, 40, 5, seededRandom(9));
    expect(ids).toHaveLength(40);
    expect(new Set(ids).size).toBe(40);
    const byId = new Map(adapted.map((q) => [q.id, q]));
    const elimSelected = ids.filter((id) => byId.get(id)?.eliminatoria === true);
    expect(elimSelected).toHaveLength(5);
  });
});

describe('composición multi-bloque (Santa Fe)', () => {
  it('perfil productivo: 10 nacional + 10 provincial + 0 rosario = 20', () => {
    const nacional = adaptResearchBank(loadResearch('nacional'));
    const santaFe = adaptResearchBank(loadResearch('santa-fe'));
    const ids = resolveExamQuestionIds({
      questions: [],
      questionCount: 20,
      composition: {
        strategy: 'multi-block',
        total: 20,
        blocks: [
          {
            id: 'nacional',
            label: 'Nacional',
            sourceRef: 'argentina-b1',
            count: 10,
            filter: null,
          },
          {
            id: 'provincial',
            label: 'Provincial',
            sourceRef: 'santa-fe-b1',
            count: 10,
            filter: { alcance: 'provincial' },
          },
          {
            id: 'rosario',
            label: 'Rosario',
            sourceRef: 'santa-fe-b1',
            count: 0,
            filter: { alcance: 'municipal-rosario' },
          },
        ],
      },
      questionsBySource: new Map([
        ['argentina-b1', nacional],
        ['santa-fe-b1', santaFe],
      ]),
      random: seededRandom(5),
    });
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
    const byId = new Map(santaFe.map((q) => [q.id, q]));
    const fromProv = ids.filter((id) => byId.get(id)?.blockId === 'provincial');
    const fromRos = ids.filter((id) => byId.get(id)?.blockId === 'municipal-rosario');
    const fromNac = ids.filter((id) => !byId.has(id));
    expect(fromNac).toHaveLength(10);
    expect(fromProv).toHaveLength(10);
    expect(fromRos).toHaveLength(0);
  });

  it('filtra por alcance provincial / rosario y combina con nacional', () => {
    const nacional = adaptResearchBank(loadResearch('nacional')).map((q) => ({
      ...q,
      blockId: 'nacional',
      meta: { ...q.meta, alcance: 'nacional' },
    }));
    const santaFe = adaptResearchBank(loadResearch('santa-fe'));
    const provincial = santaFe.filter((q) => q.blockId === 'provincial');
    const rosario = santaFe.filter((q) => q.blockId === 'municipal-rosario');
    expect(provincial.length).toBeGreaterThan(5);
    expect(rosario.length).toBeGreaterThan(2);

    const ids = selectQuestionIdsFromBlocks(
      [
        { id: 'nacional', count: 12, questions: nacional },
        { id: 'provincial', count: 6, questions: provincial },
        { id: 'rosario', count: 2, questions: rosario },
      ],
      seededRandom(2),
    );
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);

    const byId = new Map<string, SelectableExamQuestion>(
      [...nacional, ...provincial, ...rosario].map((q) => [q.id, q]),
    );
    const fromNac = ids.filter((id) => byId.get(id)?.blockId === 'nacional');
    const fromProv = ids.filter((id) => byId.get(id)?.blockId === 'provincial');
    const fromRos = ids.filter((id) => byId.get(id)?.blockId === 'municipal-rosario');
    expect(fromNac).toHaveLength(12);
    expect(fromProv).toHaveLength(6);
    expect(fromRos).toHaveLength(2);
  });

  it('resolveExamQuestionIds multi-block usa questionsBySource', () => {
    const nacional = adaptResearchBank(loadResearch('nacional'));
    const santaFe = adaptResearchBank(loadResearch('santa-fe'));
    const ids = resolveExamQuestionIds({
      questions: [],
      questionCount: 20,
      composition: {
        strategy: 'multi-block',
        total: 20,
        blocks: [
          {
            id: 'nacional',
            label: 'Nacional',
            sourceRef: 'argentina-b1',
            count: 10,
            filter: null,
          },
          {
            id: 'provincial',
            label: 'Provincial',
            sourceRef: 'research:santa-fe',
            count: 8,
            filter: { alcance: 'provincial' },
          },
          {
            id: 'rosario',
            label: 'Rosario',
            sourceRef: 'research:santa-fe',
            count: 2,
            filter: { alcance: 'municipal-rosario' },
          },
        ],
      },
      questionsBySource: new Map([
        ['argentina-b1', nacional],
        ['research:santa-fe', santaFe],
      ]),
      random: seededRandom(5),
    });
    expect(ids).toHaveLength(20);
  });

  it('no inventa counts: falla si un bloque tiene count null', () => {
    expect(() =>
      resolveExamQuestionIds({
        questions: [],
        questionCount: 20,
        composition: {
          strategy: 'multi-block',
          total: 20,
          blocks: [
            {
              id: 'nacional',
              label: 'Nacional',
              sourceRef: 'argentina-b1',
              count: null,
              filter: null,
            },
          ],
        },
        questionsBySource: new Map([
          ['argentina-b1', adaptResearchBank(loadResearch('nacional'))],
        ]),
      }),
    ).toThrow(/no tiene count definido/);
  });
});
