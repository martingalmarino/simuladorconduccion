/**
 * Rutas indexables del sitemap. Solo páginas con robots indexables;
 * los simulacros son noindex y no deben figurar acá.
 */
export const INDEXABLE_PATHS = [
  '/',
  '/test-de-conducir/',
  '/test-de-conducir/argentina/',
  '/test-de-conducir/caba/',
  '/test-de-conducir/santa-fe/',
  '/test-de-conducir/buenos-aires/',
  '/test-de-conducir/categoria-a/',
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
] as const;

/** Fecha real de publicación del sitio en el dominio, no la hora del build. */
export const SITEMAP_LASTMOD_DEFAULT = '2026-10-22';

export const LASTMOD_BY_PATH: Record<string, string> = {
  '/test-de-conducir/santa-fe/': '2026-12-27',
  '/test-de-conducir/buenos-aires/': '2026-12-27',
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
