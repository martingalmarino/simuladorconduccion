// Prompts for recalling the distinction behind each answer. The explanation and
// the correct option always come from the same question snapshot as the grade.
const cues: Record<string, string> = {
  'caba-b1-003': 'Compará dos luces intermitentes. ¿Qué maniobra distingue la roja de la amarilla?',
  'caba-b1-004': 'Ordená las indicaciones del agente y del semáforo. ¿Cuál resuelve la contradicción?',
  'caba-b1-005': 'Antes de pensar si viene otro auto, mirá qué línea tendrías que cruzar.',
  'caba-b1-006': 'Recorré mentalmente cada asiento ocupado, incluidos los de atrás.',
  'caba-b1-007': '¿Qué te mantiene sujeto al asiento y qué amortigua el impacto? Son funciones distintas.',
  'caba-b1-009': 'Imaginá el trayecto desde el garaje hasta la calle. ¿Qué espacio cruzás primero y quién lo usa?',
  'caba-b1-011': 'Separá el aviso de la maniobra. ¿Qué falta comprobar después de poner el giro?',
  'caba-b1-012': 'Imaginá el recorrido hasta la siguiente salida. ¿Podés corregir el rumbo sin retroceder?',
  'caba-b1-015': 'La consigna pide tiempo. ¿En qué unidad tendrías que medir la separación?',
  'caba-b1-016': 'Ubicá primero al vehículo que ya circula dentro de la rotonda y después al que quiere entrar.',
  'caba-b1-018': 'Subrayá “calle común”. ¿Qué cambiaría si la pregunta dijera “avenida”?',
  'caba-b1-027': 'Quitá “un minuto” del enunciado. ¿Cambia el lugar en el que queda el auto?',
  'caba-b1-019': '¿Qué diferencia hay entre estar por empezar el cruce y haberlo iniciado?',
  'caba-b1-023': 'Reconstruí un viaje largo por tramos. ¿En qué momento incluirías cada pausa?',
  'caba-b1-029': 'Ubicá la esquina y retrocedé mentalmente hasta el punto de aviso. ¿Cuántos metros hay entre ambos?',
  'caba-b1-031': 'Te piden el saldo inicial, antes de cualquier descuento o recuperación de puntos.',
  'caba-b1-035': 'Comprobá los dos datos del enunciado juntos, la edad y la altura.',
  'caba-b1-036': 'Imaginá la escena desde arriba. La distancia pedida es lateral, no la que dejás al seguir a otro vehículo.',
  'argentina-b1-002': 'Hacé dos controles mentales, uno sobre quien conduce y otro sobre el estado del vehículo.',
  'argentina-b1-003': 'Compará la clase que figura en la licencia con el vehículo del ejemplo.',
  'argentina-b1-004': 'Separá qué documento se pide de los formatos admitidos para mostrarlo.',
  'argentina-b1-005': 'Imaginá que tenés que leer la patente de otro vehículo. ¿Qué podría impedirte identificarlo?',
  'argentina-b1-006': 'Repasá la lista completa. ¿Qué elemento falta en cada una de las otras alternativas?',
  'argentina-b1-007': 'Contá también a quien conduce al calcular cuántas personas viajan en el auto.',
  'argentina-b1-008': 'Recorré mentalmente ambas filas de asientos. ¿A quién deja afuera cada opción?',
  'argentina-b1-009': 'Identificá la edad del pasajero, el asiento y la protección que menciona la respuesta.',
  'argentina-b1-010': 'Separá el estado del dibujo de la cubierta de la presión de inflado.',
  'argentina-b1-016': 'Ubicate detrás del vehículo. ¿Por qué lado lo pasarías según la regla general?',
  'argentina-b1-017': 'Reconstruí las comprobaciones previas sin empezar todavía a cambiar de carril.',
  'argentina-b1-018': 'Pensá qué parte del camino queda oculta por la curva.',
  'argentina-b1-019': 'Dividí el sobrepaso en tres momentos. El enunciado te pregunta por el regreso al carril.',
  'argentina-b1-020': 'Cambiá de perspectiva. Esta vez manejás el vehículo al que van a pasar.',
  'argentina-b1-025': 'Imaginá dónde quedaría el auto si la fila siguiera detenida al cambiar el semáforo.',
  'argentina-b1-026': 'Visto desde arriba, ¿dónde queda tu auto respecto de las líneas que dividen los carriles?',
  'argentina-b1-027': 'Ordená el aviso y el desplazamiento lateral. ¿Qué debería ver primero quien viene detrás?',
  'argentina-b1-028': 'Identificá en qué parte de la autopista se plantea la detención y por qué motivo.',
  'argentina-b1-029': 'Compará una bicicleta y un automóvil. ¿La vía del ejemplo habilita a ambos?',
  'argentina-b1-030': 'Ubicá la avería y la salida de la autopista. ¿Hasta dónde se plantea el remolque?',
  'argentina-b1-031': 'Compará la misma vía con lluvia y en seco. ¿Qué cambia aunque el cartel siga indicando la misma máxima?',
  'argentina-b1-042': 'Imaginá la maniobra desde el vehículo de atrás. ¿Qué aviso recibe quien lo conduce?',
  'argentina-b1-046': 'Releé la condición “no existe una emergencia”. ¿Qué uso del espacio se está evaluando?',
  'argentina-b1-047': 'Te preguntan por tiempo, no por metros. Elegí un punto fijo para imaginar el intervalo entre los dos autos.',
  'argentina-b1-048': 'Distinguí el momento en que la barrera empieza a bajar del momento en que ya está horizontal.',
  'argentina-b1-050': 'Agrupá los datos según identifiquen a la persona, el vehículo o la cobertura.',
  'santa-fe-001': '¿Te piden el número de la norma nacional o el de la ley de adhesión provincial?',
  'santa-fe-002': 'Buscá la función exacta del organismo. Aplicar la normativa y mantener los caminos son tareas distintas.',
  'santa-fe-003': 'Distinguí al organismo que define las reglas del que emite la licencia.',
  'santa-fe-018': 'Fijate en la localidad. La pregunta pide el formato de Rosario.',
  'santa-fe-019': 'Buscá una cantidad de aciertos en Rafaela. No la confundas con el total de preguntas.',
  'santa-fe-025': 'Distinguí negarse a la prueba del resultado que arrojaría una medición.',
  'santa-fe-034': 'Te preguntan quién retrocede. Revisá que no estés eligiendo a quien tiene prioridad.',
  'santa-fe-036': 'Ubicá el punto de giro y medí hacia atrás la distancia que pide el enunciado.',
  'santa-fe-038': 'Prestá atención a la palabra “comienzo”. ¿A qué señal equivale ese momento?',
  'santa-fe-045': 'Compará la separación entre ambos vehículos con el tiempo disponible para reaccionar.',
  'pba-001': 'La pregunta pide la duración total. ¿Desde qué momento empieza a contarse?',
  'pba-002': 'Ubicá el día de la primera licencia en un calendario. ¿Hasta cuándo corresponde llevar la identificación?',
  'pba-003': 'Separá el plazo de renovación del permiso para seguir manejando.',
  'pba-004': 'El dato clave es que la licencia ya venció. ¿Te preguntan por renovar o por circular?',
  'pba-007': 'Dibujá las calles de igual jerarquía y ubicá cada auto desde el punto de vista del conductor.',
  'pba-018': 'Subrayá “sin semáforo”. ¿Se pregunta por el tramo de calle o por el cruce?',
  'pba-019': 'Enfocate en el límite específico de la intersección sin control.',
  'pba-020': '¿Reducir la velocidad y detener completamente el vehículo significan lo mismo?',
  'pba-024': 'Ordená las indicaciones por jerarquía. Si dos se contradicen, ¿cuál se aplica primero?',
  'pba-026': 'Seguí con la vista las líneas en el centro de la calzada. ¿Qué maniobra las atravesaría?',
  'pba-028': 'Imaginá que la orden del agente y el semáforo no coinciden. ¿Cuál prevalece?',
  'pba-021': 'Decí en voz alta la maniobra y el punto exacto en que debe terminar.',
  'pba-027': 'Identificá a quién está reservado el espacio que ocupa la senda.',
  'pba-029': 'Diferenciá la cobertura del seguro del comprobante que la acredita.',
  'pba-031': 'Dividí la frase en dos. ¿Qué pasa con el plazo y qué consecuencia tiene para circular?',
  'pba-036': 'La pregunta trata del uso de auriculares. ¿Qué sentido queda fuera de la explicación que solo considera la vista?',
  'pba-038': 'Revisá si la frase da por sentada una excepción que la explicación realmente admite.',
  'pba-042': 'Ubicá la ruta en la jurisdicción indicada antes de elegir las luces.',
  'pba-044': 'Reemplazá “optativo” por “queda a elección de quien maneja”. ¿La afirmación sigue siendo válida?',
  'pba-048': 'Identificá la acción que tiene un plazo y el hecho a partir del cual se cuenta.',
  'pba-049': 'Clasificá las alternativas por factor humano, estado de la vía y estado del vehículo.',
  'pba-053': 'Compará las características de un ciclomotor con las de una motocicleta.',
  'pba-056': 'La pregunta pide la ley que introdujo la medida, no la cifra de alcoholemia.',
  'pba-059': 'Distinguí la cantidad mínima de preguntas de la cantidad de aciertos para aprobar.',
  'pba-060': '¿Se pide una cantidad de preguntas o una proporción del examen?',
  'pba-061': 'Separá el tiempo para resolver el examen de la vigencia del resultado.',
  'pba-062': 'Ubicá en el calendario el intento desaprobado y la siguiente oportunidad.',
  'pba-063': 'El plazo empieza con el examen aprobado. ¿Hasta cuándo sirve ese resultado?',
  'moto-a-18': 'Contá cuántas personas viajan en la moto y a quién incluye cada opción.',
  'moto-a-19': 'Si quitás el parabrisas, ¿qué parte de la cara queda expuesta?',
  'moto-a-23': 'Volvé a leer el “NO”. Buscá la excepción en lugar de enumerar el equipo obligatorio.',
  'moto-a-25': 'Separá la obligación de tener cobertura de las formas de acreditarla.',
  'moto-a-37': 'Anotá el tipo de vehículo antes de recordar la medida del dibujo en milímetros.',
  'moto-a-38': 'Compará las medidas de ciclomotor y motocicleta. ¿Cuál pide el enunciado?',
  'moto-a-01': 'Agrupá los vehículos por tipo antes de asociarlos con la categoría de licencia.',
};

const byTopic: Record<string,string> = {
  'velocidad|velocidades': 'Identificá la vía, el vehículo y la situación especial. Después recordá la cifra y su unidad.',
  'semaforos|semaforos-y-vias|senales-semaforos': 'Describí el color, si la luz es fija o intermitente y qué movimiento regula.',
  'prioridades|prioridades-y-maniobras|peatones|giros': 'Dibujá las trayectorias. ¿Quién llega desde cada lado y qué señal o condición decide el paso?',
  'luces': 'Identificá la vía y la visibilidad. Después pensá para qué sirve cada luz de las opciones.',
  'adelantamiento|distancia|bicicletas': 'Ubicá los vehículos antes y después de la maniobra. ¿Qué espacio queda entre ellos?',
  'estacionamiento': 'Compará el lugar y la maniobra. ¿La pregunta habla de detenerse, de estacionar o de ambas acciones?',
  'alcohol|fatiga|distracciones|riesgos-y-convivencia': 'Identificá qué se está evaluando. ¿Es una condición para manejar, un efecto en la atención o una consecuencia de la conducta?',
  'licencia|documentación|documentacion|requisitos|clases|marco-y-requisitos|tramite_pba|principiantes|edad': 'Identificá para quién es el requisito, qué habilita y en qué momento se exige.',
  'normativa-provincial|normativa_provincial|normas-locales|sanciones|scoring|examen': 'Marcá la jurisdicción y distinguí la regla general del requisito concreto que se pregunta.',
  'seguridad|seguridad_vial|seguridad-pasiva|seguridad-vehicular|casco|vehículo|motos': 'Explicá a quién protege la medida y en qué situación se aplica.',
  'siniestros|incidentes': 'Reconstruí la secuencia. ¿Qué acción pide la consigna y a quién está dirigida?',
  'senales|senalizacion|senales-reglamentarias|senales-informativas|senales-preventivas|senales-transitorias':
    'Describí primero la forma y el símbolo. ¿La señal da una orden, advierte un riesgo o brinda información?',
  'senales-horizontal': 'Ubicá la marca sobre la calzada. ¿Dónde queda el vehículo respecto de esa marca?',
  'circulacion|circulación|autopistas|conduccion-preventiva|adversas': 'Imaginá la escena desde el asiento del conductor. ¿Qué cambia si quitás la condición especial del enunciado?',
  'definiciones': 'Buscá la característica que distingue este vehículo del más parecido entre las opciones.',
};

export function recallCue(id:string, topic:string, chosen = '') {
  if (/^moto-a-0[2-8]$/.test(id)) return 'Primero reconocé el tipo de vehículo y si tiene cabina. Recién después ubicá la cilindrada en la subclase correspondiente.';
  if (/^santa-fe-02[0-4]$/.test(id)) return 'Antes de recordar el límite, identificá si el enunciado cita la provincia o la ciudad de Rosario y para qué conductor.';
  switch (id) {
    case 'senales-001': return /reducir/i.test(chosen)
      ? 'Reducir la velocidad todavía permite seguir en movimiento. ¿En qué momento se cumple la detención total?'
      : 'Imaginá el mismo cruce vacío. ¿Qué parte de la indicación de PARE sigue vigente?';
    case 'senales-002': return /siempre/i.test(chosen)
      ? 'La palabra “siempre” describe una detención obligatoria. Compará esa idea con ceder la prioridad.'
      : 'Leé la señal como una instrucción dirigida a vos. ¿Quién cede el paso?';
    case 'caba-b1-001': return /sobre la senda/i.test(chosen)
      ? 'Si un peatón llega después de que frenaste, ¿la senda quedó libre para cruzar?'
      : 'Dibujá la línea, la senda y la esquina en ese orden. ¿Dónde debe quedar el frente del auto?';
    case 'caba-b1-002': return /verde/i.test(chosen)
      ? 'Estás interpretando el amarillo intermitente como una autorización de paso. ¿Qué riesgo te pide evaluar?'
      : 'Pensá en la diferencia entre atravesar el cruce más rápido y tener tiempo para reaccionar.';
    case 'argentina-b1-001': return /adelante/i.test(chosen)
      ? 'El auto de adelante también puede equivocarse. Identificá quién está dirigiendo el tránsito.'
      : 'Compará la luz verde con la orden concreta del agente. ¿Cuál aparece primero en el orden de prioridad?';
  }
  return cues[id] ?? Object.entries(byTopic).find(([keys]) => keys.split('|').includes(topic.toLowerCase()))?.[1]
    ?? '¿Qué dato de la consigna te permite descartar la otra opción?';
}
