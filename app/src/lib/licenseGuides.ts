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
  /**
   * Alcance editorial (opcional): p. ej. costos/sedes de la capital solamente.
   * Coincide con `scopeNote` del front matter cuando la guía lo declara.
   */
  scopeNote?: string;
  breadcrumbs: LicenseCrumb[];
  practice: LicensePracticeLink[];
  faq: LicenseFaq[];
  /** Subguías de ciudad a listar en grilla (p. ej. en la guía provincial). */
  childGuideIds?: string[];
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
      { label: 'Test de conducir de la Provincia', href: '/test-de-conducir/buenos-aires/' },
      {
        label: 'Simulacro cronometrado de la Provincia',
        href: '/simulacro/buenos-aires/',
        notice:
          'Aproximación no oficial de las 5 eliminatorias. No es el examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['buenos-aires'],
    childGuideIds: [
      'buenos-aires-mar-del-plata',
      'buenos-aires-san-isidro',
      'buenos-aires-moron',
      'buenos-aires-quilmes',
      'buenos-aires-lomas-de-zamora',
      'buenos-aires-lanus',
    ],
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
  {
    id: 'mendoza',
    pathname: '/licencia/mendoza/',
    title: 'Licencia de conducir Mendoza: requisitos, turnos y costos',
    description:
      'Cómo sacar la licencia en Mendoza: quién la emite, turnos en Ciudad de Mendoza, curso presencial, costos, edades y la licencia de 17 años.',
    h1: 'Licencia de conducir en Mendoza: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Mendoza',
    hubSummary:
      'Trámite en el municipio del domicilio; en Capital, Centro Emisor en 9 de Julio 500 con turno por teléfono, CAM o chatbot.',
    scopeNote:
      'Marco normativo de la provincia de Mendoza. Los costos, sedes, turnos y requisitos municipales son de la Ciudad de Mendoza y no valen para el resto de la provincia.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Mendoza' },
    ],
    practice: [
      { label: 'Test de conducir de Argentina', href: '/test-de-conducir/argentina/' },
    ],
    faq: LICENSE_FAQS.mendoza,
  },
  {
    id: 'salta',
    pathname: '/licencia/salta/',
    title: 'Licencia de conducir Salta: requisitos, turnos y costos',
    description:
      'Cómo sacar la licencia en Salta Capital: inicio online, centros emisores, curso, licencia desde los 17, costos, alcohol cero y reglas de principiante.',
    h1: 'Licencia de conducir en Salta: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Salta',
    hubSummary:
      'En Salta Capital el trámite de principiante empieza online; hay licencia desde los 17 y rige alcohol cero.',
    scopeNote:
      'Marco normativo de la provincia de Salta. Los costos, sedes, turnos y requisitos municipales son de la Ciudad de Salta y no valen para el resto de la provincia.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Salta' },
    ],
    practice: [
      { label: 'Test de conducir de Argentina', href: '/test-de-conducir/argentina/' },
    ],
    faq: LICENSE_FAQS.salta,
  },
  {
    id: 'neuquen',
    pathname: '/licencia/neuquen/',
    title: 'Licencia de conducir Neuquén: examen teórico y requisitos',
    description:
      'Cómo sacar la licencia en Neuquén Capital: examen teórico de 50 preguntas, turnos por MUNI EXPRESS, delegaciones, edades y costos 2027.',
    h1: 'Licencia de conducir en Neuquén: examen teórico, requisitos y costos',
    dateModified: '2026-12-27',
    hubLabel: 'Neuquén',
    hubSummary:
      'En Neuquén Capital, turno por MUNI EXPRESS y teórico propio (50 preguntas A/B); rige alcohol cero.',
    scopeNote:
      'Marco normativo de la provincia del Neuquén. Los costos, sedes, turnos, requisitos municipales y el formato del examen teórico son de Neuquén Capital y no valen para el resto de la provincia.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Neuquén' },
    ],
    practice: [
      { label: 'Test de conducir de Argentina', href: '/test-de-conducir/argentina/' },
    ],
    faq: LICENSE_FAQS.neuquen,
  },
  {
    id: 'tucuman',
    pathname: '/licencia/tucuman/',
    title: 'Licencia de conducir Tucumán: requisitos, turnos y costos',
    description:
      'Cómo sacar la licencia en San Miguel de Tucumán: turno por Ciudadano Digital, oficinas del trámite, requisitos, edades desde 16 y 17 años y costos.',
    h1: 'Licencia de conducir en Tucumán: cómo tramitarla en San Miguel de Tucumán',
    dateModified: '2026-12-27',
    hubLabel: 'Tucumán',
    hubSummary:
      'En San Miguel de Tucumán, turno online como Ciudadano Digital; rige alcohol cero provincial.',
    scopeNote:
      'Marco normativo de la provincia de Tucumán. Los costos, la sede, los turnos y los requisitos municipales son de San Miguel de Tucumán y no valen para el resto de la provincia.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Tucumán' },
    ],
    practice: [
      { label: 'Test de conducir de Argentina', href: '/test-de-conducir/argentina/' },
    ],
    faq: LICENSE_FAQS.tucuman,
  },
  {
    id: 'corrientes',
    pathname: '/licencia/corrientes/',
    title: 'Licencia de conducir Corrientes: requisitos, turnos y costos',
    description:
      'Cómo sacar la licencia en la Ciudad de Corrientes: curso de Seguridad Vial gratis, inicio online o turno, CEL de Av. Raúl Alfonsín y costos.',
    h1: 'Licencia de conducir en Corrientes: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Corrientes',
    hubSummary:
      'En la Ciudad de Corrientes, curso de Seguridad Vial gratuito y trámite online o con turno en el CEL.',
    scopeNote:
      'Marco normativo de la provincia de Corrientes. Los costos, la sede, los turnos y los requisitos municipales son de la Ciudad de Corrientes y no valen para el resto de la provincia.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Corrientes' },
    ],
    practice: [
      { label: 'Test de conducir de Argentina', href: '/test-de-conducir/argentina/' },
    ],
    faq: LICENSE_FAQS.corrientes,
  },
  {
    id: 'buenos-aires-mar-del-plata',
    pathname: '/licencia/buenos-aires/mar-del-plata/',
    title: 'Licencia de conducir Mar del Plata: turnos, sedes y costos',
    description:
      'Cómo sacar la licencia de conducir en Mar del Plata: turno por MDQ Digital, las 7 sedes del listado oficial, dos charlas obligatorias, examen y costos.',
    h1: 'Licencia de conducir en Mar del Plata: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Mar del Plata',
    hubSummary:
      'Turnos por MDQ Digital, sedes municipales y dos charlas obligatorias de educación vial.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Buenos Aires', href: '/licencia/buenos-aires/' },
      { label: 'Mar del Plata' },
    ],
    practice: [
      { label: 'Test de conducir de la Provincia', href: '/test-de-conducir/buenos-aires/' },
      {
        label: 'Simulacro cronometrado de la Provincia',
        href: '/simulacro/buenos-aires/',
        notice:
          'Aproximación no oficial de las 5 eliminatorias. No es el examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['buenos-aires-mar-del-plata'],
  },
  {
    id: 'buenos-aires-san-isidro',
    pathname: '/licencia/buenos-aires/san-isidro/',
    title: 'Licencia de conducir San Isidro: turnos en TESI y costos',
    description:
      'Cómo sacar la licencia de conducir en San Isidro: turno prepago en TESI, sede de Dardo Rocha 3444 en Martínez, práctico en el Hipódromo, examen y costos.',
    h1: 'Licencia de conducir en San Isidro: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'San Isidro',
    hubSummary:
      'Turno prepago en TESI, sede en Dardo Rocha 3444 (Martínez) y práctico en el Hipódromo.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Buenos Aires', href: '/licencia/buenos-aires/' },
      { label: 'San Isidro' },
    ],
    practice: [
      { label: 'Test de conducir de la Provincia', href: '/test-de-conducir/buenos-aires/' },
      {
        label: 'Simulacro cronometrado de la Provincia',
        href: '/simulacro/buenos-aires/',
        notice:
          'Aproximación no oficial de las 5 eliminatorias. No es el examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['buenos-aires-san-isidro'],
  },
  {
    id: 'buenos-aires-moron',
    pathname: '/licencia/buenos-aires/moron/',
    title: 'Licencia de conducir Morón: turnos, requisitos y costos',
    description:
      'Cómo sacar la licencia de conducir en Morón: turno en el portal municipal, sede de Rivadavia 17399, curso de los martes y costos desde el 01/10/2026.',
    h1: 'Licencia de conducir en Morón: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Morón',
    hubSummary:
      'Turno en el portal municipal y trámite en Rivadavia 17399, con curso los martes.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Buenos Aires', href: '/licencia/buenos-aires/' },
      { label: 'Morón' },
    ],
    practice: [
      { label: 'Test de conducir de la Provincia', href: '/test-de-conducir/buenos-aires/' },
      {
        label: 'Simulacro cronometrado de la Provincia',
        href: '/simulacro/buenos-aires/',
        notice:
          'Aproximación no oficial de las 5 eliminatorias. No es el examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['buenos-aires-moron'],
  },
  {
    id: 'buenos-aires-quilmes',
    pathname: '/licencia/buenos-aires/quilmes/',
    title: 'Licencia de conducir Quilmes: sede, turnos y costos',
    description:
      'Cómo sacar la licencia de conducir en Quilmes: turno en Mi Quilmes Digital, sede de Av. Calchaquí 3049, curso presencial de 2 horas y costos.',
    h1: 'Licencia de conducir en Quilmes: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Quilmes',
    hubSummary:
      'Turno en Mi Quilmes Digital y sede en Av. Calchaquí 3049, Quilmes Oeste.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Buenos Aires', href: '/licencia/buenos-aires/' },
      { label: 'Quilmes' },
    ],
    practice: [
      { label: 'Test de conducir de la Provincia', href: '/test-de-conducir/buenos-aires/' },
      {
        label: 'Simulacro cronometrado de la Provincia',
        href: '/simulacro/buenos-aires/',
        notice:
          'Aproximación no oficial de las 5 eliminatorias. No es el examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['buenos-aires-quilmes'],
  },
  {
    id: 'buenos-aires-lomas-de-zamora',
    pathname: '/licencia/buenos-aires/lomas-de-zamora/',
    title: 'Licencia de conducir Lomas de Zamora: turnos y costos',
    description:
      'Cómo sacar la licencia de conducir en Lomas de Zamora: turno online en Comunidad Lomas, Polo Vial de Las Heras 2200, curso en el Teatro Municipal y costos.',
    h1: 'Licencia de conducir en Lomas de Zamora: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Lomas de Zamora',
    hubSummary:
      'Turno en Comunidad Lomas y trámite en el Polo Vial de Las Heras 2200.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Buenos Aires', href: '/licencia/buenos-aires/' },
      { label: 'Lomas de Zamora' },
    ],
    practice: [
      { label: 'Test de conducir de la Provincia', href: '/test-de-conducir/buenos-aires/' },
      {
        label: 'Simulacro cronometrado de la Provincia',
        href: '/simulacro/buenos-aires/',
        notice:
          'Aproximación no oficial de las 5 eliminatorias. No es el examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['buenos-aires-lomas-de-zamora'],
  },
  {
    id: 'buenos-aires-lanus',
    pathname: '/licencia/buenos-aires/lanus/',
    title: 'Licencia de conducir Lanús: turnos, requisitos y costos',
    description:
      'Cómo sacar la licencia de conducir en Lanús: turno por Lanús Digital o en la sede de 29 de Septiembre 3130, curso online y costos 2026 y 2027.',
    h1: 'Licencia de conducir en Lanús: cómo tramitarla paso a paso',
    dateModified: '2026-12-27',
    hubLabel: 'Lanús',
    hubSummary:
      'Turno por Lanús Digital o en 29 de Septiembre 3130, con sellados en la sede.',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Licencia', href: '/licencia/' },
      { label: 'Buenos Aires', href: '/licencia/buenos-aires/' },
      { label: 'Lanús' },
    ],
    practice: [
      { label: 'Test de conducir de la Provincia', href: '/test-de-conducir/buenos-aires/' },
      {
        label: 'Simulacro cronometrado de la Provincia',
        href: '/simulacro/buenos-aires/',
        notice:
          'Aproximación no oficial de las 5 eliminatorias. No es el examen oficial ni garantiza la aprobación.',
      },
    ],
    faq: LICENSE_FAQS['buenos-aires-lanus'],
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
