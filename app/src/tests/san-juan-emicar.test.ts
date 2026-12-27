import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const HREF_RE = /href\s*=\s*["']([^"']+)["']/gi;
const MD_LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

function collectHrefLike(text: string): string[] {
  const urls: string[] = [];
  for (const match of text.matchAll(HREF_RE)) {
    urls.push(match[1]);
  }
  for (const match of text.matchAll(MD_LINK_RE)) {
    urls.push(match[1]);
  }
  return urls;
}

function isBareEmicar(url: string): boolean {
  // Solo el sitio en vivo (http/https). mailto: al correo de Emicar no es el portal con spam.
  const isHttp = /^https?:/i.test(url) || url.includes('emicar.com.ar/');
  return isHttp && url.includes('emicar.com.ar') && !url.includes('web.archive.org');
}

describe('San Juan: Emicar solo vía archive.org', () => {
  it('ningún href a emicar.com.ar sin web.archive.org en la guía fuente', () => {
    const md = readFileSync(
      resolve(process.cwd(), 'src/pages/licencia/san-juan/index.md'),
      'utf8',
    );
    const offenders = collectHrefLike(md).filter(isBareEmicar);
    expect(offenders).toEqual([]);
  });

  it('ningún href a emicar.com.ar sin web.archive.org en dist/ (si hay build)', () => {
    const distRoot = resolve(process.cwd(), 'dist');
    const candidates = [
      resolve(distRoot, 'licencia/san-juan/index.html'),
      resolve(distRoot, 'licencia/san-juan.html'),
    ];
    const file = candidates.find((p) => existsSync(p));
    if (!file) return;

    const html = readFileSync(file, 'utf8');
    const offenders = collectHrefLike(html).filter(isBareEmicar);
    expect(offenders).toEqual([]);
  });

  it('ningún href a emicar.com.ar sin web.archive.org en páginas de licencia del dist/', () => {
    const distLicencia = resolve(process.cwd(), 'dist/licencia');
    if (!existsSync(distLicencia)) return;

    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.html')) {
          const html = readFileSync(full, 'utf8');
          for (const url of collectHrefLike(html).filter(isBareEmicar)) {
            offenders.push(`${full}: ${url}`);
          }
        }
      }
    };
    walk(distLicencia);
    expect(offenders).toEqual([]);
  });
});
