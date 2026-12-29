import type { SessionQuestion } from '../../types/content';
import { recallCue } from '../../lib/lesson';

export default function Lesson({ question:q, answer }: {
  question: SessionQuestion;
  answer: string | null | undefined;
}) {
  const chosen = q.options.find(o => o.id === answer)?.text;
  const correct = q.options.find(o => o.id === q.correctOptionId)?.text;
  return <div className="pv-lesson">
    {chosen && <p><b>Tu respuesta</b>{chosen}</p>}
    <p className="pv-key"><b>Respuesta correcta</b>{correct}</p>
    <p><b>Por qué</b>{q.explanation}</p>
    <p className="pv-cue"><b>Para recordarlo</b>{recallCue(q.id,q.topic,chosen)}</p>
  </div>;
}
