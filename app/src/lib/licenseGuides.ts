import { LICENSE_FAQS } from './licenseGuideFaqs';

export interface LicenseFaq {
  pregunta: string;
  respuesta: string;
}

export interface LicenseCrumb {
  label: string;
  href?: string;
}

export interface LicensePracticeLink {
  label: string;
  href?: string;
  soon?: boolean;
  notice?: string;
}

export interface LicenseGuideMeta {
  id: string;
  pathname: string;
  title: string;
  description: string;
  h1: string;
  dateModified: string;
  /** Resumen de una línea para el hub, tomado del intro de cada guía. */
  hubSummary: string;
  hubLabel: string;
  breadcrumbs: LicenseCrumb[];
  practice: LicensePracticeLink[];
  faq: LicenseFaq[];
}

/**
 * Metadatos de /licencia/.
 * title/description/h1 se pisan con el front matter del markdown en el layout.
 * hubSummary: una línea del intro de cada guía, sin datos regulatorios nuevos.
 * faq: copia exacta del front matter del borrador (ver licenseGuideFaqs.ts).
 */
export const LICENSE_GUIDES: LicenseGuideMeta[] = [
  {
    id: 'caba',
    pathname: '/licencia/caba/',
    title: 'Licencia de conducir en CABA: requisitos, examen y sedes',
    description:
      'Cómo sacar la licencia de conducir en CABA: requisitos, curso de educación vial, examen teórico de 40 preguntas, turnos y sedes donde se tramita.',
    h1: 'Licencia de conducir en CABA: cómo sacarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'CABA',
    hubSummary:
      'Trámite online con miBA, curso de educación vial de 3 horas y teórico de 40 preguntas (85 %, 45 minutos).',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'CABA' },
    ],
    practice: [
      { label: 'Test de conducir de CABA', href: '/test-de-conducir/caba/' },
      { label: 'Simulacro cronometrado de CABA', href: '/simulacro/caba/' },
    ],
    faq: LICENSE_FAQS.caba,
  },
  {
    id: 'buenos-aires',
    pathname: '/licencia/buenos-aires/',
    title: 'Licencia de conducir en Provincia de Buenos Aires: guía',
    description:
      'Cómo sacar la licencia en la Provincia de Buenos Aires: trámite en tu municipio, CEPAT y CENAT, curso de 5 horas, examen teórico y costos publicados.',
    h1: 'Licencia de conducir en la Provincia de Buenos Aires: requisitos y trámite',
    dateModified: '2026-12-27',
    hubLabel: 'Provincia de Buenos Aires',
    hubSummary:
      'Trámite en el Centro Emisor del municipio: CEPAT, CENAT, curso de 5 horas y teórico con al menos 40 preguntas (75 %).',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Buenos Aires' },
    ],
    practice: [
      { label: 'Test de conducir de la Provincia', soon: true },
      { label: 'Simulacro de la Provincia', soon: true },
    ],
    faq: LICENSE_FAQS['buenos-aires'],
  },
  {
    id: 'santa-fe',
    pathname: '/licencia/santa-fe/',
    title: 'Licencia de conducir Santa Fe: requisitos, costos y centros',
    description:
      'Cómo sacar la licencia en la provincia de Santa Fe: requisitos, curso de formación vial, teórico de 20 preguntas, costos por municipio y centros.',
    h1: 'Licencia de conducir en Santa Fe: guía para tramitarla en tu municipio',
    dateModified: '2026-12-27',
    hubLabel: 'Santa Fe',
    hubSummary:
      'La otorgan municipios autorizados por la APSV; en Rosario, Rafaela y Funes el teórico es de 20 preguntas (hasta 2 errores).',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Santa Fe' },
    ],
    practice: [
      { label: 'Test de conducir de Santa Fe', href: '/test-de-conducir/santa-fe/' },
      {
        label: 'Simulacro cronometrado de Santa Fe',
        href: '/simulacro/santa-fe/',
        notice:
          'Formato estimado, sin distribución ni tiempo oficial publicados. No es un examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['santa-fe'],
  },
  {
    id: 'santa-fe-rosario',
    pathname: '/licencia/santa-fe/rosario/',
    title: 'Licencia de conducir en Rosario: requisitos, turnos y costos',
    description:
      'Cómo sacar la licencia de conducir en Rosario: etapas, curso online sin turno, examen de 20 preguntas, costos por edad y dónde se rinde cada examen.',
    h1: 'Licencia de conducir en Rosario: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Rosario',
    hubSummary:
      'Municipalidad de Rosario: curso online sin turno, teórico de 20 preguntas y turnos por Perfil Digital.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Santa Fe', href: '/licencia/santa-fe/' },
      { label: 'Rosario' },
    ],
    practice: [
      { label: 'Test de conducir de Santa Fe', href: '/test-de-conducir/santa-fe/' },
      {
        label: 'Simulacro cronometrado de Santa Fe',
        href: '/simulacro/santa-fe/',
        notice:
          'Formato estimado, sin distribución ni tiempo oficial publicados. No es un examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['santa-fe-rosario'],
  },
];

export function getLicenseGuide(id: string): LicenseGuideMeta {
  const guide = LICENSE_GUIDES.find((item) => item.id === id);
  if (!guide) throw new Error(`Guía de licencia desconocida: ${id}`);
  return guide;
}

export function getLicenseGuideByPath(pathname: string): LicenseGuideMeta {
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const guide = LICENSE_GUIDES.find((item) => item.pathname === normalized);
  if (!guide) throw new Error(`Guía de licencia sin metadatos para ${pathname}`);
  return guide;
}

export function licenseGuideJsonLd(guide: LicenseGuideMeta): Record<string, unknown> {
  const origin = 'https://www.practicavial.com.ar';
  const url = `${origin}${guide.pathname}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: guide.title,
        description: guide.description,
        inLanguage: 'es-AR',
        dateModified: guide.dateModified,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          name: 'Práctica Vial',
          url: `${origin}/`,
        },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: { '@id': `${url}#faq` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: guide.faq.map((item) => ({
          '@type': 'Question',
          name: item.pregunta,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.respuesta,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: guide.breadcrumbs.map((crumb, index) => {
          const item: Record<string, unknown> = {
            '@type': 'ListItem',
            position: index + 1,
            name: crumb.label,
          };
          const href =
            crumb.href ?? (index === guide.breadcrumbs.length - 1 ? guide.pathname : undefined);
          if (href) item.item = `${origin}${href}`;
          return item;
        }),
      },
    ],
  };
}
