import type { PracticeHistoryEntry } from '../../types/content';
import { readiness } from '../../lib/readiness';

export default function Readiness({ entries, bank }: { entries: PracticeHistoryEntry[]; bank: string }) {
  const banks = bank ? [bank] : [...new Set(entries.map(h => h.bankId))];
  const groups = banks.map(id => readiness(entries,id)).filter(g => g !== null);
  return <section className="pv-ready">
    <h2>Preparación para rendir</h2>
    {!groups.length && <p>Para empezar, completá un simulacro con criterio de aprobación.
      Las prácticas por tema y los intentos sin ese dato quedan fuera del cálculo.{' '}
      <a href="/test-de-conducir/">Elegir test</a></p>}
    {groups.map(({latest, recent, state, passed, solid, next}) =>
      <div className="pv-series" key={latest.bankId}>
        <strong>{latest.jurisdictionLabel} · {state}</strong>
        <p>Aprobaste {passed} de {recent.length} · Mínimo de {latest.exam.minimum} sobre {latest.questionCount}
          {latest.exam.eliminatoryRule && ' y todas las eliminatorias correctas'}.</p>
        <ol aria-label="Simulacros del más antiguo al más reciente">
          {[...recent].reverse().map(h => <li key={h.attemptId} data-pass={h.exam.passed}>
            <small>{new Date(h.finishedAt).toLocaleDateString('es-AR',{day:'numeric',month:'numeric'})}</small>
            <b>{h.correctCount}/{h.questionCount}</b>
            <span>{h.exam.passed ? 'Aprobado' : 'No aprobado'}</span>
            {!!h.exam.failedEliminatory && <small>Eliminatorias pendientes o falladas ({h.exam.failedEliminatory})</small>}
            {h.exam.timedOut && <small>Tiempo agotado</small>}
            {!!h.unansweredCount && <small>En blanco ({h.unansweredCount})</small>}
          </li>)}
        </ol>
        <p><b>{solid}/3</b> aprobados sin omisiones y a tiempo. {next}</p>
      </div>)}
    <details>
      <summary>Cómo se calcula</summary>
      <p>Tomamos hasta tres simulacros recientes del mismo test y formato entre los últimos 20 intentos guardados.
        La preparación se considera sostenida al aprobar los tres sin dejar preguntas en blanco ni agotar el tiempo.
        Solo cuentan los simulacros que guardaron el criterio y el resultado de aprobación.</p>
    </details>
    <small>Indicador orientativo de Práctica Vial. El resultado del examen real puede variar.</small>
  </section>;
}
