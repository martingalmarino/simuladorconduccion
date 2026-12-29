import PracticeActions from './PracticeActions';
import { watchPracticeDeletion } from '../../lib/practiceActions';
import Lesson from './Lesson';
import ProgressPanel from './ProgressPanel';
import { practiceList } from '../../lib/progress';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { PreparedQuestion } from '../../lib/createSession';
import {
  clearErrorQueue,
  loadErrorQueue,
  removeAnsweredFromQueue,
  saveErrorQueue,
  type ErrorQueueItem,
} from '../../lib/errorQueue';
import { gradeAnswer, shuffleOptions } from '../../lib/engine';
import { topicLabel } from '../../lib/topics';
import './quiz.css';

export interface ReviewQuestion extends PreparedQuestion {
  bankId: string;
  jurisdictionLabel: string;
  jurisdictionSlug: string;
}

interface Props {
  questions: ReviewQuestion[];
}

type Phase = 'empty' | 'active' | 'done';

export default function ErrorReviewApp({ questions }: Props) {
  const afterDeletion = () => window.location.reload();
  useEffect(() => watchPracticeDeletion(afterDeletion), []);
  const [queueItems, setQueueItems] = useState<ErrorQueueItem[]>([]);
  const [storageMessage, setStorageMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [optionOrder, setOptionOrder] = useState<Record<string, string[]>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();

  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const [selection,setSelection] = useState<string[] | null>(null);
  const activeQuestions = useMemo(() => {
    const pending = practiceList(queueItems);
    return (selection ? pending.filter(i => selection.includes(i.questionId)) : pending)
      .map((item) => {
        const q = byId.get(item.questionId);
        if (!q) return null;
        return { item, question: q };
      })
      .filter((row): row is { item: ErrorQueueItem; question: ReviewQuestion } => row != null);
  }, [queueItems, byId, selection]);

  const phase: Phase =
    activeQuestions.length === 0 ? (completed ? 'done' : 'empty') : 'active';

  const current = activeQuestions[index] ?? activeQuestions[0];

  useEffect(() => {
    const loaded = loadErrorQueue();
    if (!loaded.ok) {
      setStorageMessage(
        loaded.reason === 'corrupt'
          ? 'No se pudo leer la cola de errores. Empezá de nuevo practicando.'
          : 'El almacenamiento local no está disponible. El repaso no se puede persistir.',
      );
      setQueueItems([]);
      return;
    }
    // Drop IDs that no longer exist in banks.
    const valid = loaded.value.items.filter((item) => byId.has(item.questionId));
    if (valid.length !== loaded.value.items.length) {
      saveErrorQueue({ ...loaded.value, items: valid });
    }
    setQueueItems(valid);
  }, [byId]);

  useEffect(() => {
    if (!current) return;
    setSelected(null);
    setSubmitted(false);
    setOptionOrder((prev) => {
      if (prev[current.question.id]) return prev;
      return {
        ...prev,
        [current.question.id]: shuffleOptions(current.question.options).map((o) => o.id),
      };
    });
  }, [current?.question.id]);

  const options = useMemo(() => {
    if (!current) return [];
    const order = optionOrder[current.question.id];
    if (!order) return current.question.options;
    return order
      .map((id) => current.question.options.find((o) => o.id === id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));
  }, [current, optionOrder]);

  const submit = () => {
    if (!current || !selected) return;
    setSubmitted(true);
    const ok = gradeAnswer(selected, current.question.correctOptionId);
    if (ok) {
      const loaded = loadErrorQueue();
      if (loaded.ok) {
        const next = removeAnsweredFromQueue(loaded.value, current.question.id);
        if (!saveErrorQueue(next).ok) setStorageMessage('No se pudo guardar el avance en este dispositivo.');
      } else {
        setStorageMessage('No se pudo guardar el avance en este dispositivo.');
      }
      setAnnounce('Correcto. Sacamos esta pregunta de tu cola de errores.');

    } else {
      setAnnounce('Incorrecto. La pregunta sigue en tu cola de errores.');
    }
  };

  const solved = submitted && !!current && selected === current.question.correctOptionId;
  const remaining = activeQuestions.length - (solved ? 1 : 0);
  const available = solved ? queueItems.filter(i=>i.questionId !== current.question.id) : queueItems;
  const start = (ids:string[] | null) => {
    setQueueItems(available);
    setSelection(ids);
    setIndex(0);
    setSelected(null);
    setSubmitted(false);
    setCompleted(false);
    requestAnimationFrame(() => {
      headingRef.current?.focus({preventScroll:true});
      headingRef.current?.closest('section')?.scrollIntoView({block:'start'});
    });
  };
  const advance = () => {
    if (!current) return;
    if (solved) {
      setQueueItems(items => items.filter(item => item.questionId !== current.question.id));
      setIndex(index < remaining ? index : 0);
      if (!remaining) setCompleted(true);
    } else {
      setIndex((index + 1) % activeQuestions.length);
    }
    setSelected(null);
    setSubmitted(false);
    headingRef.current?.focus();
  };

  const onClear = () => {
    const ok = window.confirm('¿Borrás toda la cola de errores de este dispositivo?');
    if (!ok) return;
    clearErrorQueue();
    setSelection(null);
    setQueueItems([]);
    setAnnounce('Cola de errores vaciada.');
  };

  return (
    <div className="quiz-app">
      <PracticeActions onClear={afterDeletion} />
      <ProgressPanel items={available} start={start} />
      {selection && <button type="button" className="btn btn--secondary" onClick={()=>start(null)}>
        Volver a todos los errores ({available.length})
      </button>}
      <div className="quiz-meta" aria-live="polite">
        <span>Repaso de errores</span>
        <span>{remaining} en cola</span>
      </div>
      {storageMessage && <p className="storage-note">{storageMessage}</p>}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {phase === 'empty' && (
        <section className="card quiz-setup" aria-labelledby={headingId}>
          <h2 id={headingId} style={{ maxWidth: 'none', fontSize: '1.6rem' }}>
            No hay errores guardados
          </h2>
          <p className="muted">
            Cuando falles o dejes sin responder en una práctica o simulacro, las preguntas quedan
            acá en este dispositivo para repasarlas.
          </p>
          <div className="btn-row">
            <a className="btn btn--primary" href="/test-de-conducir/">
              Ir a los tests
            </a>
          </div>
        </section>
      )}

      {phase === 'done' && (
        <section className="card quiz-setup" aria-labelledby={headingId}>
          <h2 id={headingId} style={{ maxWidth: 'none', fontSize: '1.6rem' }}>
            Completaste el repaso
          </h2>
          <p className="muted">
            Resolviste todas las preguntas de esta práctica.
          </p>
          <div className="btn-row">
            <a className="btn btn--primary" href="/test-de-conducir/">
              Volver a practicar
            </a>
          </div>
        </section>
      )}

      {phase === 'active' && current && (
        <section className="card quiz-card" aria-labelledby={headingId}>
          <p className="muted" style={{ margin: '0 0 0.75rem' }}>
            {current.question.jurisdictionLabel} · {topicLabel(current.question.topic)} · falla #
            {current.item.missCount}
          </p>
          <h2 id={headingId} tabIndex={-1} ref={headingRef}>
            {current.question.prompt}
          </h2>

          {current.question.image && (
            <figure className="question-image">
              <img
                src={current.question.image.src}
                alt={current.question.image.alt}
                width={current.question.image.width}
                height={current.question.image.height}
                decoding="async"
              />
            </figure>
          )}

          <fieldset className="quiz-options">
            <legend>Elegí una opción</legend>
            {options.map((option, i) => {
              const isSelected = selected === option.id;
              let state: 'correct' | 'incorrect' | undefined;
              if (submitted) {
                if (option.id === current.question.correctOptionId) state = 'correct';
                else if (isSelected) state = 'incorrect';
              }
              return (
                <button
                  key={option.id}
                  type="button"
                  className="quiz-option"
                  data-selected={isSelected}
                  data-state={state}
                  disabled={submitted}
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (!submitted) setSelected(option.id);
                  }}
                >
                  <span className="pv-letter" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
                  <span>{option.text}</span>
                </button>
              );
            })}
          </fieldset>

          {submitted && (
            <div
              className={`quiz-feedback ${
                gradeAnswer(selected, current.question.correctOptionId)
                  ? 'quiz-feedback--ok'
                  : 'quiz-feedback--err'
              }`}
              role="status"
            >
              <p>
                <strong>
                  {gradeAnswer(selected, current.question.correctOptionId)
                    ? 'Correcto — sale de la cola'
                    : 'Incorrecto — sigue en la cola'}
                </strong>
              </p>
              {solved ? <p>{current.question.explanation}</p>
                : <Lesson question={current.question} answer={selected} />}
              {current.question.scopeNote && <p>{current.question.scopeNote}</p>}
              {current.question.nota_contradiccion && <p>{current.question.nota_contradiccion}</p>}
            </div>
          )}

          <div className="quiz-nav">
            {!submitted && (
              <button
                type="button"
                className="btn btn--primary"
                disabled={!selected}
                onClick={submit}
              >
                Responder
              </button>
            )}
            {submitted && activeQuestions.length > 0 && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={advance}
              >
                {!remaining ? 'Finalizar repaso' : !solved && remaining === 1 ? 'Reintentar' : 'Siguiente error'}
              </button>
            )}
            <button type="button" className="btn btn--ghost" onClick={onClear}>
              Vaciar cola
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
