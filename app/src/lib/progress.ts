import type { PracticeHistoryEntry } from '../types/content';
import type { ErrorQueueItem } from './errorQueue';

export function progress(entries: PracticeHistoryEntry[]) {
  const topics = new Map<string, { bankId:string; label:string; topic:string; wrong:number; answered:number }>();
  let correct = 0, total = 0, unanswered = 0;
  for (const entry of entries) {
    correct += entry.correctCount;
    total += entry.questionCount;
    unanswered += entry.unansweredCount;
    for (const row of entry.topicPerformance ?? []) {
      const key = JSON.stringify([entry.bankId, row.topic]);
      const item = topics.get(key) ?? { bankId: entry.bankId, label:entry.jurisdictionLabel,
        topic:row.topic, wrong:0, answered:0 };
      item.wrong += row.incorrect;
      item.answered += row.correct + row.incorrect;
      topics.set(key,item);
    }
  }
  const weak = [...topics.values()].filter(t => t.wrong > 0)
    .sort((a,b) => b.wrong - a.wrong || a.answered - b.answered);
  return { correct, total, unanswered, weak };
}

export function practiceList(items: ErrorQueueItem[], bankId = '', topic = '', limit = 0) {
  return items.filter(i => (!bankId || bankId === i.bankId) && (!topic || topic === i.topic))
    .sort((a,b) => b.missCount - a.missCount || b.lastMissedAt.localeCompare(a.lastMissedAt))
    .slice(0,limit || items.length);
}
