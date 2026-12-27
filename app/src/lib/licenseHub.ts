/** Metadatos y FAQ del hub /licencia/ (borrador SEO final). */

export interface LicenseHubFaq {
  pregunta: string;
  respuesta: string;
}

export interface LicenseHubFuente {
  nombre: string;
  url: string;
  fecha_consulta: string;
}

export const LICENSE_HUB = {
  title: "Licencia de conducir argentina: requisitos, CENAT y guías",
  description: "Cómo sacar la licencia de conducir en Argentina: quién la otorga, requisitos, CENAT y qué cambia en CABA, Buenos Aires, Santa Fe y Rosario.",
  h1: "Licencia de conducir en Argentina: requisitos y guías por jurisdicción",
  pathname: "/licencia/",
  dateModified: "2026-12-27",
  keyword: "licencia de conducir argentina",
  faq: [
    { pregunta: "¿Qué es la Licencia Nacional de Conducir?", respuesta: "Es la licencia de conducir nacional, regulada por la Ley 24.449 y la Ley 26.363. La Agencia Nacional de Seguridad Vial (ANSV) fija sus características y los procedimientos de otorgamiento, y autoriza a provincias, municipios y a la Ciudad de Buenos Aires a otorgarla (Ley 26.363, art. 4). La emiten los centros emisores de cada jurisdicción." },
    { pregunta: "¿Dónde se saca la licencia de conducir?", respuesta: "En el centro emisor de la jurisdicción donde tenés tu domicilio. No hay una sede nacional que emita licencias: la sede de la ANSV es administrativa. Cada jurisdicción define sus turnos, sedes y tasas." },
    { pregunta: "¿Cuánto cuesta el CENAT?", respuesta: "El CENAT cuesta $10.150, vigente desde el 07/07/2026 según la Disposición ANSV 202/2026. Es un arancel nacional y se paga además de la tasa que cobra la jurisdicción que emite la licencia." },
    { pregunta: "¿Cuántas preguntas tiene el examen teórico de conducir?", respuesta: "El estándar nacional para las clases A, B y G es de 40 preguntas de opción múltiple, con 90 % para aprobar (36 de 40) y un máximo de 1 hora 15 minutos. Algunas jurisdicciones aplican formatos propios: CABA aprueba con el 85 %, la Provincia de Buenos Aires con el 75 % más 5 preguntas eliminatorias, y en Santa Fe el examen es de 20 preguntas con hasta 2 errores en Rosario, Rafaela y Funes." },
    { pregunta: "¿Desde qué edad se puede sacar la licencia de conducir?", respuesta: "La edad mínima depende de la clase y de la jurisdicción. Por ejemplo, Santa Fe pide 18 años en general, mientras que CABA y la Provincia de Buenos Aires piden 16 para ciclomotores y 17 para las demás clases. Consultá la guía de tu jurisdicción." },
    { pregunta: "¿La licencia de conducir digital tiene la misma validez que la física?", respuesta: "Sí. La Licencia Nacional de Conducir digital tiene igual validez que la física. La física no tiene un vencimiento propio: vale mientras valga la digital. La digital se descarga con la aplicación que dispone la ANSV y lleva un código QR que vale 24 horas desde la descarga." },
    { pregunta: "¿Cómo se renueva la licencia de conducir?", respuesta: "Para las clases A, B y G, la renovación pide DNI, la licencia y el CENAT ante el centro emisor de la jurisdicción de tu domicilio, y una constancia de aptitud psicofísica. La renovación se puede iniciar en forma remota en la plataforma de la Licencia Nacional de Conducir con usuario Mi Argentina. Los plazos para renovar después del vencimiento los define cada jurisdicción." },
  ] as LicenseHubFaq[],
  fuentes: [
    { nombre: "Ley 24.449 de Tránsito, texto actualizado", url: "https://www.argentina.gob.ar/normativa/nacional/ley-24449-818/actualizacion", fecha_consulta: "2026-12-27" },
    { nombre: "Ley 26.363: creación de la Agencia Nacional de Seguridad Vial", url: "https://www.argentina.gob.ar/normativa/nacional/norma-140098/texto", fecha_consulta: "2026-12-27" },
    { nombre: "Decreto 779/95, Anexo 1: reglamentación de la Ley 24.449 (texto actualizado)", url: "https://www.argentina.gob.ar/normativa/recurso/30389/texactdto779-1995-anexo1/htm", fecha_consulta: "2026-12-27" },
    { nombre: "Decreto 196/2025", url: "https://www.argentina.gob.ar/normativa/nacional/norma-410682/texto", fecha_consulta: "2026-12-27" },
    { nombre: "Disposición ANSV 219/2025, Anexo I: reglamento del Sistema Nacional de Licencias de Conducir", url: "https://www.boletinoficial.gob.ar/detalleAviso/primera/333382/20251024", fecha_consulta: "2026-12-27" },
    { nombre: "Disposición ANSV 55/2025: Licencia Nacional de Conducir digital", url: "https://www.boletinoficial.gob.ar/detalleAviso/primera/322786/20250320", fecha_consulta: "2026-12-27" },
    { nombre: "Disposición ANSV 59/2026: domicilio electrónico", url: "https://www.boletinoficial.gob.ar/detalleAviso/primera/338596/20260220", fecha_consulta: "2026-12-27" },
    { nombre: "Disposición ANSV 202/2026: valor del CENAT", url: "https://www.argentina.gob.ar/normativa/nacional/norma-427473/texto", fecha_consulta: "2026-12-27" },
    { nombre: "ANSV: Licencia Nacional de Conducir, clases y subclases", url: "https://www.argentina.gob.ar/seguridadvial/licencianacional/clasesysubclases", fecha_consulta: "2026-12-27" },
    { nombre: "ANSV: Renovar y/o ampliar la Licencia Nacional de Conducir", url: "https://www.argentina.gob.ar/servicio/renovar-yo-ampliar-la-licencia-nacional-de-conducir", fecha_consulta: "2026-12-27" },
    { nombre: "ANSV: Municipios que otorgan la Licencia Nacional de Conducir", url: "https://www.argentina.gob.ar/seguridadvial/municipios-licencia-nacional", fecha_consulta: "2026-12-27" },
    { nombre: "GCBA: Otorgamiento de licencia de conducir", url: "https://buenosaires.gob.ar/tramites/otorgamiento-de-licencia-de-conducir", fecha_consulta: "2026-12-27" },
    { nombre: "Ley 7021 (CABA): Ley Arancelaria 2027, Anexo I, art. 21", url: "https://boletinoficial.buenosaires.gob.ar/normativaba/norma/891840", fecha_consulta: "2026-12-27" },
    { nombre: "Ley 15.558: Ley Impositiva 2026, arts. 53 y 61", url: "https://normas.gba.gob.ar/documentos/Bd5moXfD.html", fecha_consulta: "2026-12-27" },
    { nombre: "Seguridad Vial PBA: Licencias de conducir", url: "https://gba.gob.ar/seguridadvial/licencias_de_conducir", fecha_consulta: "2026-12-27" },
    { nombre: "Santa Fe: Gestiones Ciudadanas, licencia de conducir", url: "https://www.santafe.gob.ar/gestionesciudadanas/tramite/691c72c1ef16502286e1ad74", fecha_consulta: "2026-12-27" },
    { nombre: "Municipalidad de Rosario: Licencia de conducir particular", url: "https://www.rosario.gob.ar/inicio/licencia-de-conducir-particular", fecha_consulta: "2026-12-27" },
    { nombre: "Ordenanza Municipal de Rosario 10.722/2024", url: "https://www.rosario.gob.ar/normativa/verArchivo?tipo=pdf&id=239324&modo=attachment", fecha_consulta: "2026-12-27" },
  ] as LicenseHubFuente[],
} as const;
