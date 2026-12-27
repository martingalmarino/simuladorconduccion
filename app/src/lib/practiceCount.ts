/**
 * Cantidad inicial de práctica: preferí 10 si el modo la ofrece;
 * si no, la primera opción configurada.
 */
export function defaultQuestionCount(counts: readonly number[]): number {
  if (counts.includes(10)) return 10;
  return counts[0] ?? 10;
}

/**
 * Cuando la cantidad actual no es válida para el modo/tema, elegí un
 * reemplazo. Conserva el comportamiento histórico: última opción, o la
 * primera si no hay última.
 */
export function fallbackQuestionCount(counts: readonly number[]): number {
  if (counts.length === 0) return 10;
  return counts[counts.length - 1] ?? counts[0] ?? 10;
}
