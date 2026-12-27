export const SITE = {
  name: 'Práctica Vial',
  url: 'https://www.practicavial.com.ar',
  contactEmail: 'm.galmarino@gmail.com',
  adsenseClient: 'ca-pub-6771833588582297',
  /** Contenedor de Google Tag Manager (GA4 se configura dentro de GTM). */
  gtmContainerId: 'GTM-MK8K3KPZ',
  ownerName: 'Practicavial',
  /** Vacío a propósito: no publicar ciudad hasta definirla. */
  ownerLocation: '',
  lastLegalUpdate: '27 de diciembre de 2026',
};

function isPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || trimmed.startsWith('TODO');
}

/** Si el responsable sigue sin cargar, las páginas legales hablan del equipo. */
export function responsibleName(): string {
  return isPlaceholder(SITE.ownerName) ? 'el equipo de Práctica Vial' : SITE.ownerName.trim();
}

export function hasOwnerName(): boolean {
  return !isPlaceholder(SITE.ownerName);
}

/** True solo cuando hay una ubicación real (no vacía ni TODO). */
export function hasOwnerLocation(): boolean {
  return !isPlaceholder(SITE.ownerLocation);
}

/**
 * Texto de ubicación listo para interpolar. Vacío si no hay location,
 * para no dejar "en ", comas, paréntesis ni campos JSON-LD vacíos.
 */
export function ownerLocationText(): string {
  return hasOwnerLocation() ? SITE.ownerLocation.trim() : '';
}
