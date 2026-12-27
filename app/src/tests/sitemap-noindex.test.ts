import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INDEXABLE_PATHS, LASTMOD_BY_PATH } from '../lib/sitemapPaths';

describe('sitemap indexable paths', () => {
  it('tiene 34 URLs (+5 ola 4) y no incluye simulacros (noindex)', () => {
    expect(INDEXABLE_PATHS).toHaveLength(34);
    expect(INDEXABLE_PATHS).toContain('/test-de-conducir/buenos-aires/');
    expect(INDEXABLE_PATHS).toContain('/licencia/mendoza/');
    expect(INDEXABLE_PATHS).toContain('/licencia/salta/');
    expect(INDEXABLE_PATHS).toContain('/licencia/neuquen/');
    expect(INDEXABLE_PATHS).toContain('/licencia/tucuman/');
    expect(INDEXABLE_PATHS).toContain('/licencia/corrientes/');
    expect(INDEXABLE_PATHS).toContain('/licencia/catamarca/');
    expect(INDEXABLE_PATHS).toContain('/licencia/chaco/');
    expect(INDEXABLE_PATHS).toContain('/licencia/formosa/');
    expect(INDEXABLE_PATHS).toContain('/licencia/jujuy/');
    expect(INDEXABLE_PATHS).toContain('/licencia/santiago-del-estero/');
    expect(INDEXABLE_PATHS).not.toContain('/simulacro/buenos-aires/');
    for (const path of INDEXABLE_PATHS) {
      expect(path.startsWith('/simulacro/'), `${path} no debe ser simulacro`).toBe(
        false,
      );
    }
    expect(LASTMOD_BY_PATH['/simulacro/buenos-aires/']).toBeUndefined();
  });

  it('ninguna ruta del sitemap renderiza noindex en dist/ (si el build es indexable)', () => {
    const distRoot = resolve(process.cwd(), 'dist');
    if (!existsSync(distRoot)) {
      // En CI de vitest unitario el dist puede no existir; el check vive también
      // cuando hay build previo (npm run build && npm test).
      return;
    }

    const sample = resolve(distRoot, 'index.html');
    if (!existsSync(sample)) return;

    const sampleHtml = readFileSync(sample, 'utf8');
    const buildIsIndexable = !/name="robots"\s+content="noindex/i.test(sampleHtml);
    if (!buildIsIndexable) {
      // Preview/local builds force noindex globally; skip HTML assertion.
      expect(INDEXABLE_PATHS.every((p) => !p.startsWith('/simulacro/'))).toBe(true);
      return;
    }

    const offenders: string[] = [];
    for (const path of INDEXABLE_PATHS) {
      const file =
        path === '/'
          ? resolve(distRoot, 'index.html')
          : resolve(distRoot, path.replace(/^\//, ''), 'index.html');
      if (!existsSync(file)) {
        offenders.push(`${path} (missing ${file})`);
        continue;
      }
      const html = readFileSync(file, 'utf8');
      if (/name="robots"\s+content="noindex/i.test(html)) {
        offenders.push(path);
      }
    }
    expect(offenders).toEqual([]);
  });
});
