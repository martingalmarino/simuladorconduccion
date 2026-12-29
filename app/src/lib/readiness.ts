import type { PracticeHistoryEntry } from '../types/content';

type ExamEntry = PracticeHistoryEntry & { exam: NonNullable<PracticeHistoryEntry['exam']> };

// History is stored newest first. Keep a change of exam format from mixing two series.
export function readiness(entries: PracticeHistoryEntry[], bank: string) {
  const exams = entries.filter((h): h is ExamEntry =>
    h.bankId === bank && h.mode === 'simulacro' && !!h.exam);
  const latest = exams[0];
  if (!latest) return null;
  const { profile, minimum, eliminatoryRule, timeLimit } = latest.exam;
  const recent: ExamEntry[] = [];
  for (const h of exams) {
    if (recent.length === 3 || h.questionCount !== latest.questionCount ||
        h.exam.profile !== profile || h.exam.minimum !== minimum ||
        h.exam.eliminatoryRule !== eliminatoryRule || h.exam.timeLimit !== timeLimit) break;
    recent.push(h);
  }
  const passed = recent.filter(h => h.exam.passed).length;
  const solid = recent.filter(h => h.exam.passed && !h.exam.timedOut && h.unansweredCount === 0).length;
  const state = solid === 3 ? 'Preparación sostenida' :
    !latest.exam.passed ? 'Conviene reforzar' :
    recent.length < 3 ? 'Evaluación inicial' : 'En progreso';
  const next = latest.exam.failedEliminatory
    ? 'Repasá las eliminatorias que fallaste o dejaste en blanco. Cada una cuenta aunque alcances el mínimo.'
    : latest.exam.timedOut || latest.unansweredCount
    ? 'Practicá con el reloj a la vista e intentá responder todas las preguntas antes de que termine el tiempo.'
    : !latest.exam.passed
    ? `En el último intento te ${minimum - latest.correctCount === 1 ? 'faltó' : 'faltaron'} ${minimum - latest.correctCount} ${minimum - latest.correctCount === 1 ? 'acierto' : 'aciertos'}. Repasá tus errores antes de volver a intentarlo.`
    : solid === 3
    ? 'Mantuviste el resultado en los tres intentos. Volvé a practicar los temas que todavía te generan dudas.'
    : 'Volvé a hacer el simulacro para comprobar si podés sostener el resultado.';
  return { latest, recent, state, passed, solid, next };
}
