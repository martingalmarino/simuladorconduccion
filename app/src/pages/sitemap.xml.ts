import type { APIRoute } from 'astro';
import { getSiteRuntime, withTrailingSlash } from '../lib/site';

const INDEXABLE_PATHS = [
  '/',
  '/test-de-conducir/',
  '/test-de-conducir/argentina/',
  '/test-de-conducir/caba/',
  '/test-de-conducir/santa-fe/',
  '/test-de-conducir/buenos-aires/',
  '/test-de-conducir/categoria-a/',
  '/simulacro/buenos-aires/',
  '/licencia/',
  '/licencia/caba/',
  '/licencia/buenos-aires/',
  '/licencia/buenos-aires/mar-del-plata/',
  '/licencia/buenos-aires/san-isidro/',
  '/licencia/buenos-aires/moron/',
  '/licencia/buenos-aires/quilmes/',
  '/licencia/buenos-aires/lomas-de-zamora/',
  '/licencia/buenos-aires/lanus/',
  '/licencia/santa-fe/',
  '/licencia/santa-fe/rosario/',
  '/fuentes-y-metodologia/',
  '/privacidad/',
  '/terminos/',
  '/acerca/',
  '/contacto/',
  '/aviso-legal/',
];

/** Fecha real de publicación del sitio en el dominio, no la hora del build. */
const LASTMOD = '2026-10-22';
const LASTMOD_BY_PATH: Record<string, string> = {
  '/test-de-conducir/santa-fe/': '2026-12-27',
  '/test-de-conducir/buenos-aires/': '2026-12-27',
  '/simulacro/buenos-aires/': '2026-12-27',
  '/test-de-conducir/categoria-a/': '2026-10-23',
  '/licencia/': '2026-12-27',
  '/licencia/caba/': '2026-12-27',
  '/licencia/buenos-aires/': '2026-12-27',
  '/licencia/buenos-aires/mar-del-plata/': '2026-12-27',
  '/licencia/buenos-aires/san-isidro/': '2026-12-27',
  '/licencia/buenos-aires/moron/': '2026-12-27',
  '/licencia/buenos-aires/quilmes/': '2026-12-27',
  '/licencia/buenos-aires/lomas-de-zamora/': '2026-12-27',
  '/licencia/buenos-aires/lanus/': '2026-12-27',
  '/licencia/santa-fe/': '2026-12-27',
  '/licencia/santa-fe/rosario/': '2026-12-27',
  '/fuentes-y-metodologia/': '2026-12-27',
  '/privacidad/': '2026-10-23',
  '/terminos/': '2026-10-23',
  '/acerca/': '2026-10-23',
  '/contacto/': '2026-10-23',
  '/aviso-legal/': '2026-10-23',
};

export const GET: APIRoute = () => {
  const runtime = getSiteRuntime();

  if (!runtime.indexable || !runtime.siteUrl) {
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n`,
      {
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'X-Robots-Tag': 'noindex',
        },
      },
    );
  }

  const urls = INDEXABLE_PATHS.map((path) => {
    const loc = new URL(withTrailingSlash(path), runtime.siteUrl!).toString();
    const lastmod = LASTMOD_BY_PATH[path] ?? LASTMOD;
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
  }).join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
