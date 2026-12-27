import type { PracticeSession } from '../types/content';

export type ResultOutcome = 'pass' | 'fail' | 'none';

/** Mensaje visible (y coherente con la lógica: sin responder = no acertada). */
export const TIMEOUT_RESULT_MESSAGE =
  'Se acabó el tiempo: las preguntas sin responder cuentan como no acertadas.';

export function usesEstimatedFormat(session: {
  timeEstimated?: boolean;
  distributionEstimated?: boolean;
}): boolean {
  return session.timeEstimated === true || session.distributionEstimated === true;
}

export function formatUmbralBanner(input: {
  outcome: ResultOutcome;
  correct: number;
  passMark: number;
  passPercent: number | null;
  estimatedFormat: boolean;
  claimsFullOfficialEquivalence: boolean;
}): string {
  const estimatedBit = input.estimatedFormat ? ', formato estimado' : '';
  if (input.outcome === 'pass') {
    const percentBit = input.passPercent ? ` · ${input.passPercent}%` : '';
    const caveat = !input.claimsFullOfficialEquivalence
      ? ' Ojo: no equivale al veredicto oficial completo.'
      : '';
    return `Alcanzaste el umbral verificado${estimatedBit} (${input.correct} ≥ ${input.passMark}${percentBit}).${caveat}`;
  }
  if (input.outcome === 'fail') {
    const percentBit = input.passPercent ? `, ${input.passPercent}%` : '';
    return `No alcanzaste el umbral verificado${estimatedBit} (${input.correct} de ${input.passMark} necesarias${percentBit}).`;
  }
  return '';
}

export function formatUmbralAnnounce(input: {
  outcome: ResultOutcome;
  estimatedFormat: boolean;
}): string {
  if (input.outcome === 'pass') {
    return input.estimatedFormat
      ? 'Resultado: alcanzaste el umbral verificado, formato estimado.'
      : 'Resultado: alcanzaste el umbral verificado.';
  }
  if (input.outcome === 'fail') {
    return input.estimatedFormat
      ? 'Resultado: no alcanzaste el umbral verificado, formato estimado.'
      : 'Resultado: no alcanzaste el umbral verificado.';
  }
  return '';
}

export function formatFinishAnnounce(input: {
  timedOut: boolean;
  correct: number;
  total: number;
  percentage: number;
  outcome: ResultOutcome;
  session: Pick<PracticeSession, 'timeEstimated' | 'distributionEstimated'>;
}): string {
  const outcomeText = formatUmbralAnnounce({
    outcome: input.outcome,
    estimatedFormat: usesEstimatedFormat(input.session),
  });
  const timeoutPrefix = input.timedOut ? 'Se acabó el tiempo. ' : '';
  return `${timeoutPrefix}Finalizado. ${input.correct} de ${input.total} correctas (${input.percentage}%). ${outcomeText}`.trim();
}
