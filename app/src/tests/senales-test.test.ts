import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAllPreparedQuestionsForClient, getBank, getSiteConfig, getTopicBankBySlug } from '../lib/content';
import { INDEXABLE_PATHS } from '../lib/sitemapPaths';

describe('test de señales de tránsito', () => {
  it('carga el banco senales-b1 con 25 preguntas e imágenes existentes', () => {
    const topic = getTopicBankBySlug('senales');
    expect(topic?.bankId).toBe('senales-b1');
    expect(topic?.expectedQuestionCount).toBe(25);

    const bank = getBank('senales-b1');
    expect(bank.questions).toHaveLength(25);
    expect(bank.expectedQuestionCount).toBe(25);
    expect(bank.status).toBe('published');

    const assets = JSON.parse(
      readFileSync(resolve(process.cwd(), '../data/assets.json'), 'utf8'),
    ) as Array<{ id: string; src: string }>;
    const byId = new Map(assets.map((a) => [a.id, a]));

    for (const question of bank.questions) {
      expect(question.imageId, question.id).toBeTruthy();
      const asset = byId.get(question.imageId!);
      expect(asset, `asset ${question.imageId}`).toBeTruthy();
      const file = resolve(process.cwd(), 'public', asset!.src.replace(/^\//, ''));
      expect(existsSync(file), file).toBe(true);
    }
  });

  it('la página del test es indexable (sin noindex) y está en el sitemap', () => {
    expect(INDEXABLE_PATHS).toContain('/temas/senales-de-transito/test/');
    expect(INDEXABLE_PATHS).toHaveLength(52);

    const distPage = resolve(
      process.cwd(),
      'dist/temas/senales-de-transito/test/index.html',
    );
    if (!existsSync(distPage)) return;

    const html = readFileSync(distPage, 'utf8');
    expect(html).not.toMatch(/content=["']noindex/i);
    expect(html).toMatch(/content=["']index\s*,\s*follow["']/i);
    expect(html).not.toContain('<!-- Nota para el desarrollador');
    expect(html).not.toContain('<!-- Desarrollador:');
    expect(html).not.toContain('preguntas-senales-borrador.json');
  });

  it('topicBanks incluye senales en la config cargada', () => {
    const config = getSiteConfig();
    expect(config.topicBanks?.some((t) => t.bankId === 'senales-b1')).toBe(true);
  });

  it('senales-b1 tiene un único modo learn con 25 preguntas e immediate', () => {
    const topic = getTopicBankBySlug('senales');
    expect(topic).toBeTruthy();
    const modes = topic!.practiceModes ?? [];
    expect(modes).toHaveLength(1);
    expect(modes[0]).toMatchObject({
      id: 'learn',
      feedback: 'immediate',
      questionCounts: [25],
      timeLimitSeconds: null,
    });
    expect(modes.some((m) => m.id === 'practice' || m.id === 'simulacro')).toBe(false);
  });
});

it('incluye las señales con sus imágenes en el repaso de errores', () => {
  const review = getAllPreparedQuestionsForClient();
  const signals = review.filter(q => q.bankId === 'senales-b1');
  expect(signals.map(q => q.id)).toEqual(getBank('senales-b1').questions.map(q => q.id));
  expect(signals.every(q => q.image)).toBe(true);
  expect(new Set(review.map(q => q.id)).size).toBe(review.length);
});
