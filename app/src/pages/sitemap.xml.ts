import type { APIRoute } from 'astro';
import { getSiteRuntime, withTrailingSlash } from '../lib/site';
import {
  INDEXABLE_PATHS,
  LASTMOD_BY_PATH,
  SITEMAP_LASTMOD_DEFAULT,
} from '../lib/sitemapPaths';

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
    const lastmod = LASTMOD_BY_PATH[path] ?? SITEMAP_LASTMOD_DEFAULT;
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
  }).join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
