import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ALLOWED_PATHS = [
  '/temas/senales-de-transito/',
  '/temas/senales-de-transito/reglamentarias/',
  '/temas/senales-de-transito/preventivas/',
  '/temas/senales-de-transito/informativas/',
  '/temas/senales-de-transito/demarcacion-horizontal/',
  '/temas/senales-de-transito/semaforos/',
  '/temas/senales-de-transito/transitorias/',
  '/temas/senales-de-transito/test/',
] as const;

type AllowedPath = (typeof ALLOWED_PATHS)[number];

function isAllowedSenalesHref(href: string): boolean {
  const [pathPart, hash = ''] = href.split('#');
  if (!ALLOWED_PATHS.includes(pathPart as AllowedPath)) {
    return false;
  }
  if (hash && !/^[a-z0-9-]+$/.test(hash)) return false;
  return true;
}

function collectMarkdownFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...collectMarkdownFiles(full));
    else if (name.endsWith('.md') || name.endsWith('.astro')) out.push(full);
  }
  return out;
}

function hrefsFromSource(text: string): string[] {
  const hrefs: string[] = [];
  const mdLink = /\]\((\/temas\/senales-de-transito\/[^)]*)\)/g;
  const htmlLink = /href="(\/temas\/senales-de-transito\/[^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = mdLink.exec(text))) hrefs.push(m[1]);
  while ((m = htmlLink.exec(text))) hrefs.push(m[1]);
  return hrefs;
}

function sourceFileForPath(temasRoot: string, path: AllowedPath): string {
  if (path === '/temas/senales-de-transito/') {
    return join(temasRoot, 'index.md');
  }
  const slug = path.replace('/temas/senales-de-transito/', '').replace(/\/$/, '');
  const md = join(temasRoot, slug, 'index.md');
  if (existsSync(md)) return md;
  return join(temasRoot, slug, 'index.astro');
}

/** Ids explícitos (`id="…"` / `<a id="…">`) y slugs típicos de headings markdown. */
function idsDeclaredInSource(text: string): Set<string> {
  const ids = new Set<string>();
  const attr = /\bid\s*=\s*["']([a-z0-9-]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = attr.exec(text))) ids.add(m[1]);

  // Astro/GitHub-style slug de ## / ### (sin acentos → ASCII aproximado)
  for (const line of text.split('\n')) {
    const hm = /^(#{2,6})\s+(.+?)\s*$/.exec(line);
    if (!hm) continue;
    const raw = hm[2]
      .replace(/<[^>]+>/g, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (raw) ids.add(raw);
  }
  return ids;
}

function idsInHtml(html: string): Set<string> {
  const ids = new Set<string>();
  const attr = /\bid\s*=\s*["']([a-z0-9-]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = attr.exec(html))) ids.add(m[1]);
  return ids;
}

describe('temas/senales-de-transito hrefs', () => {
  const temasRoot = resolve(process.cwd(), 'src/pages/temas/senales-de-transito');

  it('en fuentes markdown/astro solo enlaza a las ocho rutas publicadas (y anclas)', () => {
    const files = collectMarkdownFiles(temasRoot);
    expect(files.length).toBeGreaterThan(0);
    const bad: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const href of hrefsFromSource(text)) {
        if (!isAllowedSenalesHref(href)) {
          bad.push(`${file}: ${href}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('cada enlace con #ancla entre las páginas publicadas apunta a un id declarado en el destino', () => {
    const files = collectMarkdownFiles(temasRoot);
    const idsByPath = new Map<AllowedPath, Set<string>>();
    for (const path of ALLOWED_PATHS) {
      const src = sourceFileForPath(temasRoot, path);
      expect(existsSync(src), `falta ${src}`).toBe(true);
      idsByPath.set(path, idsDeclaredInSource(readFileSync(src, 'utf8')));
    }

    // Anclas que el hub y las subguías deben poder resolver (redactor / TOC).
    for (const id of ['prohibicion', 'restriccion', 'prioridad', 'fin-de-prescripcion']) {
      expect(
        idsByPath.get('/temas/senales-de-transito/reglamentarias/')?.has(id),
        `reglamentarias debe declarar id=${id}`,
      ).toBe(true);
    }
    expect(
      idsByPath.get('/temas/senales-de-transito/preventivas/')?.has('carteles-ferroviarios'),
      'preventivas debe declarar id=carteles-ferroviarios',
    ).toBe(true);

    const missing: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const href of hrefsFromSource(text)) {
        if (!href.includes('#')) continue;
        const [pathPart, hash] = href.split('#') as [AllowedPath, string];
        const ids = idsByPath.get(pathPart);
        if (!ids?.has(hash)) {
          missing.push(`${file} → ${href}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('en dist/ (si existe) las páginas de señales solo enlazan a rutas permitidas y las anclas existen', () => {
    const distRoot = resolve(process.cwd(), 'dist');
    if (!existsSync(distRoot)) return;

    const bad: string[] = [];
    const htmlByPath = new Map<AllowedPath, string>();
    for (const path of ALLOWED_PATHS) {
      const file = resolve(distRoot, path.replace(/^\//, ''), 'index.html');
      if (!existsSync(file)) {
        bad.push(`${path} (missing build)`);
        continue;
      }
      htmlByPath.set(path, readFileSync(file, 'utf8'));
    }
    if (bad.some((b) => b.includes('missing'))) {
      // Build incompleto: no fallar el suite unitario sin dist de estas páginas.
      return;
    }

    for (const [path, html] of htmlByPath) {
      const htmlLink = /href="(\/temas\/senales-de-transito\/[^"]*)"/g;
      let m: RegExpExecArray | null;
      while ((m = htmlLink.exec(html))) {
        const href = m[1];
        if (!isAllowedSenalesHref(href)) {
          bad.push(`${path}: href no permitido ${href}`);
          continue;
        }
        if (!href.includes('#')) continue;
        const [dest, hash] = href.split('#') as [AllowedPath, string];
        const destHtml = htmlByPath.get(dest) ?? '';
        if (!idsInHtml(destHtml).has(hash)) {
          bad.push(`${path}: ancla rota ${href}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
