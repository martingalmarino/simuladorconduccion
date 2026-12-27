export interface TopicFaq {
  pregunta: string;
  respuesta: string;
}

export interface TopicCrumb {
  label: string;
  href?: string;
}

export interface TopicGuideMeta {
  id: string;
  pathname: string;
  title: string;
  description: string;
  h1: string;
  dateModified: string;
  breadcrumbs: TopicCrumb[];
  faq: TopicFaq[];
}

/** Quita enlaces markdown para texto plano en JSON-LD (conserva el texto del enlace). */
export function faqAnswerPlainText(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
}

export const TOPIC_GUIDES: TopicGuideMeta[] = [
  {
    id: 'senales-de-transito',
    pathname: '/temas/senales-de-transito/',
    title: 'Señales de tránsito argentinas: tipos y significado',
    description:
      'Señales de tránsito argentinas según el Anexo L vigente: reglamentarias, preventivas, informativas, horizontales, semáforos, transitorias y ferroviales.',
    h1: 'Señales de tránsito argentinas: tipos, significado y cómo reconocerlas',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito' },
    ],
    faq: [
      {
        pregunta: '¿Cuántos tipos de señales de tránsito hay en Argentina?',
        respuesta:
          'El Anexo L vigente del Decreto 779/95 organiza el sistema en señales reglamentarias o prescriptivas, preventivas, informativas, señalamiento horizontal, señalamiento luminoso y señalamiento transitorio, además de los carteles preventivos especiales para cruces ferroviales y pasos peatonales a nivel.',
      },
      {
        pregunta: '¿Qué norma regula las señales de tránsito en Argentina?',
        respuesta:
          'La Ley 24.449 (art. 22) establece que la vía pública se señaliza y demarca conforme al sistema uniforme que se reglamente. Ese sistema es el Anexo L del Decreto 779/95, vigente en el texto sustituido por el Decreto 196/2025.',
      },
      {
        pregunta: '¿Las señales preventivas obligan o solo advierten?',
        respuesta:
          'Advierten. Según el Anexo L, avisan de la proximidad de una circunstancia o variación de la vía que puede resultar sorpresiva o peligrosa. No imparten directivas, pero ante una advertencia se debe adoptar una actitud o conducta adecuada.',
      },
      {
        pregunta: '¿Qué tiene prioridad: el agente, el semáforo o la señal?',
        respuesta:
          'El art. 36 de la Ley 24.449 fija este orden de prioridad: primero las indicaciones de la autoridad de comprobación o aplicación, después las señales del tránsito y por último las normas legales.',
      },
      {
        pregunta: '¿Las órdenes de las señales son obligatorias?',
        respuesta:
          'Sí. El Anexo L (punto 3) establece que las órdenes transmitidas por el sistema son obligatorias para el usuario al que están destinadas, y que no cumplirlas constituye contravención, siempre que las señales se ajusten al sistema.',
      },
      {
        pregunta: '¿De qué color son las señales de obra?',
        respuesta:
          'Las señales transitorias de prevención tienen fondo naranja reflectante, con símbolo o mensaje en negro y un borde negro fino. En general son rombos, aunque la T.1, la T.2, la T.3 y la T.9 son rectangulares según las figuras oficiales del Anexo L.',
      },
      {
        pregunta: '¿Dónde puedo hacer un test de señales de tránsito?',
        respuesta:
          'Podés hacer el [test de señales de tránsito](/temas/senales-de-transito/test/) con 25 preguntas con imagen y respuestas explicadas. También podés practicar con el [test de conducir de Argentina](/test-de-conducir/argentina/), que incluye semáforos y prioridades.',
      },
    ],
  },
  {
    id: 'senales-test',
    pathname: '/temas/senales-de-transito/test/',
    title: 'Test de señales de tránsito: 25 preguntas con imagen',
    description:
      'Test de señales de tránsito: 25 preguntas con imagen de reglamentarias, preventivas, informativas, demarcación, semáforos y transitorias, con explicación.',
    h1: 'Test de señales de tránsito: practicá con 25 preguntas con imagen',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito', href: '/temas/senales-de-transito/' },
      { label: 'Test' },
    ],
    faq: [],
  },
  {
    id: 'senales-reglamentarias',
    pathname: '/temas/senales-de-transito/reglamentarias/',
    title: 'Señales reglamentarias: prohibición, restricción y prioridad',
    description:
      'Señales reglamentarias según el Anexo L vigente: prohibición (R.1 a R.10), restricción (R.11 a R.26), prioridad (PARE, CEDA EL PASO) y fin de prescripción.',
    h1: 'Señales reglamentarias o prescriptivas: prohibición, restricción y prioridad',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito', href: '/temas/senales-de-transito/' },
      { label: 'Reglamentarias' },
    ],
    faq: [
      {
        pregunta: '¿Qué diferencia hay entre una señal de prohibición y una de restricción?',
        respuesta:
          'Las dos son reglamentarias. Las de prohibición (R.1 a R.10) son círculos blancos con borde rojo y una banda cruzada, y la figura negra indica qué está prohibido. Las de restricción (R.11 a R.26) indican límites de velocidad, peso y dimensiones, y límites de uso en estacionamientos y carriles exclusivos.',
      },
      {
        pregunta: '¿Qué forma tiene la señal de PARE?',
        respuesta:
          'Es un octógono regular rojo con un ribete blanco en el borde y la palabra PARE en blanco en el centro. Obliga a detener totalmente la marcha antes de la encrucijada, aunque nadie circule por la vía transversal.',
      },
      {
        pregunta: '¿Cuál es la diferencia entre PARE y CEDA EL PASO?',
        respuesta:
          'Con PARE la detención es obligatoria siempre. Con CEDA EL PASO perdés la prioridad de paso, pero no hace falta detenerte si asegurás el paso de quien cruza por la vía transversal.',
      },
      {
        pregunta: '¿No estacionar y no estacionar ni detenerse son lo mismo?',
        respuesta:
          'No. Con NO ESTACIONAR (R.8) se admite la detención para carga y descarga de mercaderías o para que suban y bajen pasajeros. Con NO ESTACIONAR NI DETENERSE (R.9) no se admite ni siquiera esa detención; solo la que obedece a motivos de la circulación.',
      },
      {
        pregunta: '¿Qué significa la señal con una banda gris cruzada?',
        respuesta:
          'Es el fin de la prescripción. Según el Anexo L, a partir de esa señal termina la prohibición, imposición u orden representada por la figura tachada.',
      },
      {
        pregunta: '¿Es obligatorio circular con las luces bajas encendidas?',
        respuesta:
          'En rutas nacionales, sí. El art. 47 de la Ley 24.449, en el texto vigente fijado por la Ley 27.425, establece que mientras el vehículo transita por rutas nacionales las luces bajas o las luces diurnas (DRL) deben permanecer encendidas, de día y de noche, excepto cuando corresponda la luz alta y en cruces ferroviales. Es una obligación legal, no una señal R del Anexo L.',
      },
      {
        pregunta: '¿La señal de velocidad máxima es reglamentaria?',
        respuesta:
          'Sí. El límite de velocidad máxima (R.15) es una señal de restricción, dentro de las reglamentarias o prescriptivas, e indica la velocidad máxima a la que se puede circular en el tramo señalizado.',
      },
    ],
  },
  {
    id: 'senales-preventivas',
    pathname: '/temas/senales-de-transito/preventivas/',
    title: 'Señales de tránsito preventivas: cuáles son y significado',
    description:
      'Señales de tránsito preventivas según el Anexo L vigente: máximo peligro, curvas, cruces y riesgos eventuales (P.1 a P.34), con su significado.',
    h1: 'Señales de tránsito preventivas: cuáles son y qué significan',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito', href: '/temas/senales-de-transito/' },
      { label: 'Preventivas' },
    ],
    faq: [
      {
        pregunta: '¿De qué color son las señales preventivas en Argentina?',
        respuesta:
          'La señal preventiva genérica es un rombo amarillo con una línea negra alrededor y símbolo negro. Las de máximo peligro son un triángulo blanco con borde rojo, y hay señales especiales con otras formas, como la cruz de San Andrés, los paneles de prevención y las flechas direccionales.',
      },
      {
        pregunta: '¿Las señales preventivas son obligatorias?',
        respuesta:
          'Según el Anexo L, las preventivas advierten y no imparten directivas, pero ante una advertencia se debe adoptar una actitud o conducta adecuada. Las órdenes obligatorias las dan las señales reglamentarias.',
      },
      {
        pregunta: '¿Qué forma tiene la señal de cruce ferroviario?',
        respuesta:
          'La señal P.1, cruce ferrovial, es un triángulo blanco con borde rojo y la figura negra de una locomotora a vapor vista de costado. Advierte la proximidad de un cruce ferrovial a nivel. La cruz de San Andrés (P.3) señala el límite de la zona del cruce.',
      },
      {
        pregunta: '¿Qué significa la señal Atención?',
        respuesta:
          'La señal P.6, Atención, es un triángulo blanco con borde rojo y un signo de admiración. Según el Anexo L, alerta sobre un mensaje especial y se le agrega un panel con texto aclaratorio del riesgo próximo.',
      },
      {
        pregunta: '¿Qué indica la cruz de San Andrés?',
        respuesta:
          'Señala el límite de la zona del cruce ferrovial, dentro de la cual rige la prioridad de paso del ferrocarril. Si se aproxima un tren, el vehículo debe detenerse fuera de esa zona hasta que el tren deje el paso y mientras no se aproxime otro.',
      },
      {
        pregunta: '¿Qué diferencia hay entre señales preventivas y reglamentarias?',
        respuesta:
          'Las reglamentarias transmiten órdenes de cumplimiento obligatorio. Las preventivas advierten la proximidad de una circunstancia o variación de la vía que puede resultar sorpresiva o peligrosa, sin impartir directivas.',
      },
    ],
  },
  {
    id: 'senales-informativas',
    pathname: '/temas/senales-de-transito/informativas/',
    title: 'Señales informativas: nomenclatura, destinos y servicios',
    description:
      'Señales informativas según el Anexo L vigente: nomenclatura, destinos y distancias, características de la vía, servicios, turismo y señales educativas.',
    h1: 'Señales informativas: nomenclatura, destinos, servicios y turismo',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito', href: '/temas/senales-de-transito/' },
      { label: 'Informativas' },
    ],
    faq: [],
  },
  {
    id: 'senales-demarcacion-horizontal',
    pathname: '/temas/senales-de-transito/demarcacion-horizontal/',
    title: 'Demarcación horizontal: líneas, sendas y marcas viales',
    description:
      'Demarcación horizontal según el Anexo L vigente: línea continua, doble línea, línea de detención, senda peatonal, flechas y cordones pintados.',
    h1: 'Demarcación horizontal: líneas, sendas peatonales y marcas en la calzada',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito', href: '/temas/senales-de-transito/' },
      { label: 'Demarcación horizontal' },
    ],
    faq: [],
  },
  {
    id: 'senales-semaforos',
    pathname: '/temas/senales-de-transito/semaforos/',
    title: 'Semáforos y señales luminosas: qué significa cada luz',
    description:
      'Semáforos según el Anexo L vigente y la Ley 24.449: luz verde, roja, amarilla e intermitentes, flechas, semáforos peatonales y ferroviarios.',
    h1: 'Semáforos y señales luminosas: qué significa cada luz',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito', href: '/temas/senales-de-transito/' },
      { label: 'Semáforos' },
    ],
    faq: [],
  },
  {
    id: 'senales-transitorias',
    pathname: '/temas/senales-de-transito/transitorias/',
    title: 'Señales transitorias: obras, desvíos y trabajos en la vía',
    description:
      'Señales transitorias según el Anexo L vigente: calle en construcción, desvío, banderillero, hombres trabajando, vallas, conos y tambores.',
    h1: 'Señales transitorias: obras, desvíos y trabajos en la vía',
    dateModified: '2026-12-27',
    breadcrumbs: [
      { label: 'Inicio', href: '/' },
      { label: 'Señales de tránsito', href: '/temas/senales-de-transito/' },
      { label: 'Transitorias' },
    ],
    faq: [],
  },
];

export function getTopicGuide(id: string): TopicGuideMeta {
  const guide = TOPIC_GUIDES.find((item) => item.id === id);
  if (!guide) throw new Error(`Guía de tema desconocida: ${id}`);
  return guide;
}

export function getTopicGuideByPath(pathname: string): TopicGuideMeta {
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const guide = TOPIC_GUIDES.find((item) => item.pathname === normalized);
  if (!guide) throw new Error(`Guía de tema sin metadatos para ${pathname}`);
  return guide;
}

export function topicGuideJsonLd(
  guide: TopicGuideMeta & { title?: string; description?: string; dateModified?: string; faq?: TopicFaq[] },
): Record<string, unknown> {
  const origin = 'https://www.practicavial.com.ar';
  const url = `${origin}${guide.pathname}`;
  const title = guide.title;
  const description = guide.description;
  const dateModified = guide.dateModified;
  const faq = guide.faq ?? [];
  const breadcrumbs = guide.breadcrumbs;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: 'es-AR',
        dateModified,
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
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.pregunta,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faqAnswerPlainText(item.respuesta),
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: breadcrumbs.map((crumb, index) => {
          const item: Record<string, unknown> = {
            '@type': 'ListItem',
            position: index + 1,
            name: crumb.label,
          };
          const href =
            crumb.href ?? (index === breadcrumbs.length - 1 ? guide.pathname : undefined);
          if (href) item.item = `${origin}${href}`;
          return item;
        }),
      },
    ],
  };
}