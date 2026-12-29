const TOPIC_LABELS: Record<string, string> = {
  semaforos: 'Semáforos',
  senalizacion: 'Señalización',
  senales: 'Señales',
  adelantamiento: 'Adelantamiento',
  seguridad: 'Seguridad',
  seguridad_vial: 'Seguridad vial',
  circulacion: 'Circulación',
  autopistas: 'Autopistas',
  distancia: 'Distancia',
  prioridades: 'Prioridades',
  velocidad: 'Velocidad',
  peatones: 'Peatones',
  documentacion: 'Documentación',
  luces: 'Luces',
  giros: 'Giros',
  alcohol: 'Alcohol',
  fatiga: 'Fatiga',
  distracciones: 'Distracciones',
  estacionamiento: 'Estacionamiento',
  scoring: 'Scoring',
  incidentes: 'Incidentes',
  'seguridad-vehicular': 'Seguridad del vehículo',
  bicicletas: 'Bicicletas',
  adversas: 'Condiciones adversas',
  preventiva: 'Conducción preventiva',
  'conduccion-preventiva': 'Conducción preventiva',
  'normativa-provincial': 'Normativa provincial',
  'seguridad-pasiva': 'Seguridad pasiva',
  'normas-locales': 'Normas locales',
  'marco-y-requisitos': 'Marco y requisitos',
  'prioridades-y-maniobras': 'Prioridades y maniobras',
  'semaforos-y-vias': 'Semáforos y vías',
  velocidades: 'Velocidades',
  'riesgos-y-convivencia': 'Riesgos y convivencia',
  siniestros: 'Siniestros',
  licencia: 'Licencia',
  examen: 'Examen',
  tramite_pba: 'Trámite en PBA',
  motos: 'Motos',
  normativa_provincial: 'Normativa provincial',
  'senales-reglamentarias': 'Reglamentarias',
  'senales-preventivas': 'Preventivas',
  'senales-informativas': 'Informativas',
  'senales-horizontal': 'Demarcación horizontal',
  'senales-semaforos': 'Semáforos',
  'senales-transitorias': 'Transitorias',
};

export function origenLabel(origen: string | null | undefined): string | null {
  if (origen === 'oficial') return 'Pregunta oficial (IF-2019-33101289)';
  if (origen === 'elaborada') return 'Pregunta elaborada a partir de fuentes oficiales';
  return null;
}

export function topicLabel(topic: string): string {
  return TOPIC_LABELS[topic] ?? topic.charAt(0).toUpperCase() + topic.slice(1);
}
