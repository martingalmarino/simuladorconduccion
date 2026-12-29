import { describe, expect, it } from 'vitest';
import { practiceList, progress } from '../lib/progress';
import type { PracticeHistoryEntry } from '../types/content';
import type { ErrorQueueItem } from '../lib/errorQueue';

const entry: PracticeHistoryEntry = {
  attemptId:'old', bankId:'a', jurisdictionLabel:'CABA', mode:'learn',
  questionCount:10, correctCount:10, unansweredCount:0, percentage:100, finishedAt:'2026-12-28',
};
const row = { topic:'luces', total:4, correct:1, incorrect:1, unanswered:2 };
const item: ErrorQueueItem = {
  questionId:'a1',bankId:'a',jurisdictionId:'ar-caba',jurisdictionSlug:'caba',
  topic:'luces',addedAt:'2026-12-01',lastMissedAt:'2026-12-02',missCount:1,
};

describe('Progreso personal', () => {
  it('incluye el historial anterior sin inventar temas ni promediar porcentajes', () => {
    const result = progress([entry,{...entry,attemptId:'new',questionCount:4,correctCount:1,
      unansweredCount:2,percentage:25,topicPerformance:[row]}]);
    expect(result).toMatchObject({total:14,correct:11,unanswered:2});
    expect(result.weak).toMatchObject([{wrong:1,answered:2}]);
  });
  it('distingue bancos y excluye temas con solo omisiones', () => {
    const result = progress([{...entry,topicPerformance:[row,row]},
      {...entry,bankId:'b',topicPerformance:[row,{...row,topic:'otros',incorrect:0,correct:0,unanswered:4}]}]);
    expect(result.weak).toMatchObject([{bankId:'a',wrong:2},{bankId:'b',wrong:1}]);
  });
  it('elige los errores más frecuentes sin modificar la cola original', () => {
    const queue = [item,{...item,questionId:'a2',missCount:3},{...item,bankId:'b',missCount:4},
      {...item,topic:'otros',missCount:5}];
    expect(practiceList(queue,'a','luces',1)).toEqual([queue[1]]);
    expect(queue[0]).toBe(item);
    expect(practiceList(queue)).toHaveLength(4);
  });
});
