/** FAQ exactas del front matter de los borradores SEO. */

export interface LicenseFaqCopy {
  pregunta: string;
  respuesta: string;
}

export const LICENSE_FAQS: Record<string, LicenseFaqCopy[]> = {
  "caba": [
    { pregunta: "¿Cuántas preguntas tiene el examen teórico en CABA y cuánto necesitás para aprobar?", respuesta: "El examen teórico de CABA tiene 40 preguntas elegidas al azar, con 3 opciones cada una. Para aprobar necesitás al menos el 85 %, es decir, 34 de 40 correctas, y tenés 45 minutos." },
    { pregunta: "¿Qué pasa si desaprobás el teórico en CABA?", respuesta: "Si desaprobás el examen teórico o el práctico, podés pedir la reevaluación, que es gratuita. Para hacerla tenés que estar dentro de los 180 días corridos desde que iniciaste el trámite y no haber desaprobado más de 3 veces; si desaprobaste más de 3 veces, tenés que iniciar el trámite desde el comienzo. Después de reprobar, tenés que esperar 5 días hábiles desde la fecha de reprobación para volver a rendir. Tenés 3 oportunidades por cada clase." },
    { pregunta: "¿El curso de la ANSV sirve para la licencia en CABA?", respuesta: "No. El curso de la ANSV no es válido en CABA. Para sacar la licencia tenés que hacer el curso de educación vial de la Ciudad, que dura 3 horas y puede ser virtual o presencial en la Sede Roca, o hacerlo en una academia habilitada." },
    { pregunta: "¿Desde qué edad podés sacar la licencia en CABA?", respuesta: "Según la Ley 2148 (art. 3.2.4), desde los 16 años para ciclomotores, desde los 17 para el resto de las clases y desde los 21 para las clases profesionales C, D y E." },
    { pregunta: "¿Cuánto dura la licencia en CABA?", respuesta: "Para las clases particulares A, B y G, dura 10 años entre los 16 y los 39, 6 años entre los 40 y los 49, 4 años entre los 50 y los 69 y 2 años desde los 70. Para las profesionales C, D y E, dura 5 años entre los 21 y los 45, 4 años entre los 46 y los 59, 3 años entre los 60 y los 69 y 2 años desde los 70." },
    { pregunta: "¿Cuánto cuesta sacar la licencia en CABA desde 2027?", respuesta: "Desde el 01/01/2027, el otorgamiento, la renovación, la ampliación y el canje de la licencia en CABA cuestan 36 UF, y el duplicado y la modificación de datos, 20 UF, según la Ley 7021 (art. 21). El CENAT se paga aparte: $10.150, monto publicado por el GCBA al 27/12/2026." },
    { pregunta: "¿Cuánto tiempo tenés para terminar el trámite?", respuesta: "Tenés 180 días corridos para finalizar el trámite de otorgamiento." },
  ],
  "buenos-aires": [
    { pregunta: "¿Dónde saco la licencia en la Provincia de Buenos Aires?", respuesta: "En el Centro Emisor de Licencias del municipio que corresponde al domicilio de tu DNI. La Provincia emite la Licencia Nacional de Conducir, pero el otorgamiento está delegado en los 135 municipios." },
    { pregunta: "¿Qué son el CEPAT y el CENAT y cuándo hay que pagarlos?", respuesta: "El CEPAT es el Certificado Provincial de Antecedentes de Tránsito y el CENAT es el Certificado Nacional de Antecedentes de Tránsito. Las boletas se generan en Licencias BA y tenés que pagarlas al menos 96 horas hábiles antes del turno. Una vez abonadas, valen 60 días para presentarlas en el centro emisor." },
    { pregunta: "¿Cuántas preguntas tiene el examen teórico en la Provincia y cuánto se necesita para aprobar?", respuesta: "El examen tiene al menos 40 preguntas, clasificadas por clase de licencia, y 5 de ellas son eliminatorias. Para aprobar necesitás el 75 % y, además, responder bien las 5 preguntas eliminatorias." },
    { pregunta: "¿Cuánto dura el examen teórico?", respuesta: "La duración máxima es de 2 horas. Cuando se cumple el tiempo, se evalúan las preguntas que contestaste." },
    { pregunta: "¿Cuántas veces podés rendir el teórico?", respuesta: "Tenés 3 oportunidades por año, con al menos 30 días corridos entre exámenes. Si desaprobás 3 veces, no podés volver a solicitar la licencia hasta dentro de un año." },
    { pregunta: "¿Cuántas horas dura el curso de Educación Vial?", respuesta: "Si es tu primera licencia, el curso de Educación Vial es obligatorio y presencial en el municipio, con un mínimo de 5 horas." },
    { pregunta: "¿Cuánto cuesta la licencia en la Provincia de Buenos Aires?", respuesta: "El costo provincial total (tasa provincial más CEPAT) para original, renovación o reemplazo es de $5.747,50, monto publicado por Seguridad Vial PBA al 27/12/2026. A eso se suman el CENAT, de $10.150 desde el 07/07/2026, y la tasa municipal, que fija cada municipio." },
    { pregunta: "¿Hasta cuándo podés renovar la licencia?", respuesta: "Podés renovar desde 30 días antes del vencimiento y hasta 90 días corridos después. Ese plazo no te autoriza a conducir con la licencia vencida. Si pasaron más de 90 días, el trámite se hace como original y tenés que rendir todos los exámenes." },
  ],
  "santa-fe": [
    { pregunta: "¿Dónde se saca la licencia en Santa Fe?", respuesta: "En el Centro de Habilitación de Conductores del municipio o la comuna que corresponde a tu domicilio real. Si se emite en otro centro, la licencia es nula. La APSV informa 105 Centros de Emisión de Licencias en la provincia." },
    { pregunta: "¿Cuántas preguntas tiene el examen teórico en Santa Fe?", respuesta: "En Rosario, Rafaela y Funes son 20 preguntas y se aprueba con hasta 2 errores, es decir, 18 de 20 correctas. Alcorta indica que hay que responder bien el 90 %. El simulador oficial de la APSV aclara que la cantidad de preguntas depende de la clase." },
    { pregunta: "¿Cuánto cuesta la licencia en Santa Fe?", respuesta: "Depende del municipio, porque el valor lo determina cada Centro de Habilitación de Conductores como tasa municipal. Por ejemplo, Santa Fe capital publica $63.400 para una licencia nueva de 21 a 65 años, más el CENAT, y Rafaela publica $70.179,23 con CENAT para una licencia de 5 años. Son montos publicados por cada municipio al 27/12/2026." },
    { pregunta: "¿Desde qué edad podés sacar la licencia en Santa Fe?", respuesta: "Desde los 18 años en general, y desde los 21 para las clases profesionales C, D y E, que además piden 1 año de antigüedad en la clase inferior." },
    { pregunta: "¿Qué pasa si reprobás el examen dos veces?", respuesta: "Si reprobás los exámenes teóricos o prácticos por segunda vez, tenés que hacer un curso de recuperación. Según el Decreto 2570/2015, no podés volver a rendir antes de 10 días, y tres reprobaciones te impiden iniciar una nueva solicitud de igual o superior clase durante 90 días." },
    { pregunta: "¿Cuánto dura la licencia en Santa Fe?", respuesta: "Para particulares, la primera licencia entre los 18 y los 20 años dura 1 año y la renovación siguiente, 3 años. De 21 a 65 años dura 5 años, de 66 a 70 dura 3 años y desde los 71, 1 año." },
    { pregunta: "¿Los jóvenes de 18 a 21 tienen que hacer algún curso?", respuesta: "Sí. Entre los 18 y los 21 años se pide el curso nacional Mi Primera Licencia, de la ANSV, además del curso de formación vial." },
  ],
  "santa-fe-rosario": [
    { pregunta: "¿Cómo saco turno para la licencia en Rosario?", respuesta: "Los turnos se gestionan con el Perfil Digital de la Municipalidad de Rosario. Desde ahí iniciás el trámite y agendás el turno para el examen psicofísico. Te llega un mail como constancia, que indica qué llevar y dónde presentarte." },
    { pregunta: "¿El curso de educación vial de Rosario necesita turno?", respuesta: "Para las licencias particulares, no. La página oficial dice que el Curso de Educación y Seguridad Vial es asincrónico y sin turno, y que podés hacerlo antes o después del psicofísico. Si sos profesional y vas a ampliar tu licencia, confirmá la modalidad en la página oficial, porque las páginas municipales no coinciden." },
    { pregunta: "¿Cuántas preguntas tiene el examen teórico en Rosario?", respuesta: "Son 20 preguntas aleatorias y se aprueba con hasta 2 errores, es decir, con al menos 18 de 20 correctas. La Municipalidad no publica cuánto tiempo dura el examen." },
    { pregunta: "¿Cuánto cuesta la licencia en Rosario?", respuesta: "Para una licencia particular de 21 a 64 años, el sellado municipal es de $78.742,60, monto publicado por la Municipalidad de Rosario al 27/12/2026. El sellado no incluye el CENAT, que cuesta $10.150 y se paga aparte, así que el total es de $88.892,60." },
    { pregunta: "¿Dónde se rinde en Rosario?", respuesta: "El psicofísico se rinde en el Centro Municipal de Distrito correspondiente, que te indica el mail del turno. Si elegís rendir el teórico y el práctico el mismo día, moto rinde en el Distrito Sudoeste (Av. Francia 4435) y auto en el Distrito Noroeste (Av. Provincias Unidas 150 bis). El teórico profesional se rinde en la Dirección General de Tránsito, Moreno 2510." },
    { pregunta: "¿Cuánto tiempo tenés para completar el trámite?", respuesta: "Todas las etapas deben cumplirse en un año calendario. Si no, el trámite caduca y tenés que empezarlo de nuevo." },
    { pregunta: "¿Cuándo podés renovar en Rosario?", respuesta: "Corresponde renovación si tu licencia está vigente o vencida hace menos de un año y fue emitida en la Provincia de Santa Fe. Si venció hace más de un año o fue emitida en otra provincia, se tramita como licencia nueva." },
    { pregunta: "¿Rige alcohol cero en Rosario?", respuesta: "Sí. La Ordenanza 10.182/2021 prohíbe conducir cualquier vehículo a motor con más de 0 g/l de alcohol en sangre en Rosario. El examen teórico, en cambio, se toma en la plataforma provincial de la APSV, que usa como base la Ley 13.133." },
  ],
};

