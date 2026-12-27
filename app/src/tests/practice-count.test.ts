import { describe, expect, it } from 'vitest';
import { getPracticeModesForJurisdiction, getSiteConfig } from '../lib/content';
import {
  defaultQuestionCount,
  fallbackQuestionCount,
} from '../lib/practiceCount';

describe('defaultQuestionCount', () => {
  it('prefiere 10 cuando está en los questionCounts', () => {
    expect(defaultQuestionCount([10, 20, 50])).toBe(10);
    expect(defaultQuestionCount([10, 20, 48])).toBe(10);
    expect(defaultQuestionCount([10, 20, 69])).toBe(10);
  });

  it('usa la primera opción si 10 no está', () => {
    expect(defaultQuestionCount([25])).toBe(25);
    expect(defaultQuestionCount([20, 50])).toBe(20);
  });

  it('cae a 10 con lista vacía', () => {
    expect(defaultQuestionCount([])).toBe(10);
  });
});

describe('fallbackQuestionCount (reset al cambiar modo)', () => {
  it('elige la última opción, como el comportamiento histórico', () => {
    expect(fallbackQuestionCount([10, 20, 50])).toBe(50);
    expect(fallbackQuestionCount([25])).toBe(25);
    expect(fallbackQuestionCount([])).toBe(10);
  });
});

describe('cantidades iniciales por banco (config real)', () => {
  it('argentina, santa-fe y buenos-aires arrancan en 10; senales en 25', () => {
    const config = getSiteConfig();
    const bySlug = Object.fromEntries(
      config.jurisdictions.map((j) => [j.slug, j]),
    );

    for (const slug of ['argentina', 'santa-fe', 'buenos-aires'] as const) {
      const modes = getPracticeModesForJurisdiction(bySlug[slug]);
      const learn = modes.find((m) => m.id === 'learn') ?? modes[0];
      expect(defaultQuestionCount(learn.questionCounts), slug).toBe(10);
    }

    const senales = config.topicBanks?.find((t) => t.bankId === 'senales-b1');
    expect(senales).toBeTruthy();
    const senalesModes = senales!.practiceModes ?? [];
    expect(senalesModes).toHaveLength(1);
    expect(defaultQuestionCount(senalesModes[0].questionCounts)).toBe(25);
  });
});
