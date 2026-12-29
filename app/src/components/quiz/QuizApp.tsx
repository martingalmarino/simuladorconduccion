import PracticeActions from './PracticeActions';
import { watchPracticeDeletion } from '../../lib/practiceActions';
import Lesson from './Lesson';
import Readiness from './Readiness';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type {
  JurisdictionConfig,
  PracticeHistoryEntry,
  PracticeModeId,
  PracticeSession,
  SiteConfig,
} from '../../types/content';
import type { ResolvedSimulacroConfig } from '../../types/exam';
import { formatTimer, gradeAnswer } from '../../lib/engine';
import {
  createPracticeSession,
  type PreparedQuestion,
} from '../../lib/createSession';
import {
  clearHistory,
  clearSession,
  loadHistory,
  loadSession,
  saveSession,
} from '../../lib/session';
import {
  collectAvailableQuestionIds,
  decideSessionResume,
  sessionHasValidQuestionIds,
} from '../../lib/sessionResume';
import {
  markSessionFinished,
  persistFinishedAttempt,
} from '../../lib/finishAttempt';
import {
  formatFinishAnnounce,
  formatUmbralBanner,
  TIMEOUT_RESULT_MESSAGE,
  usesEstimatedFormat,
} from '../../lib/resultCopy';
import {
  loadErrorQueue,
  saveErrorQueue,
  upsertMissedQuestions,
} from '../../lib/errorQueue';
import { buildAttemptResult, type AttemptResult } from '../../lib/scoring';
import {
  defaultQuestionCount,
  fallbackQuestionCount,
} from '../../lib/practiceCount';
import { origenLabel, topicLabel } from '../../lib/topics';

import './quiz.css';

export interface QuizAppProps {
  jurisdiction: JurisdictionConfig;
  /** URL estática del banco preparado (evita inlinear ~60 KB en el HTML). */
  questionsUrl: string;
  practiceModes: SiteConfig['practiceModes'];
  contentVersion: string;
  notice: string;
  /** Arranca directo en una modalidad (p. ej. página /simulacro/). */
  initialMode?: PracticeModeId;
  /** Filtra el banco a un tema (práctica por tema). */
  initialTopic?: string | null;
  /** Config resuelta del simulacro (oficial o práctica cronometrada). */
  simulacroConfig?: ResolvedSimulacroConfig | null;
  /** Si true, salta el setup e inicia al montar. */
  autostart?: boolean;
  /** Embebido en una landing: el setup usa h2 para no duplicar el H1 de la página. */
  embedded?: boolean;
  /** Etiqueta del filtro opcional (p. ej. Familia en el test de señales). */
  topicFilterLabel?: string;
  /** CTA de resultados: estudiar. Null oculta el botón. */
  resultsStudyHref?: string | null;
  /** CTA de resultados: simulacro. False lo oculta. */
  showSimulacroLink?: boolean;
  /** CTA de resultados: seguir con el tema filtrado. */
  showTopicContinueLink?: boolean;
}

type Phase = 'setup' | 'active' | 'results' | 'cleared';

function resultFromSession(session: PracticeSession): AttemptResult {
  const correctById = new Map(
    session.questions.map((q) => [q.id, q.correctOptionId]),
  );
  const topicsById = new Map(session.questions.map((q) => [q.id, q.topic]));
  const eliminatoryQuestionIds = session.questions
    .filter((q) => q.eliminatoria === true)
    .map((q) => q.id);
  return buildAttemptResult({
    questionIds: session.questionIds,
    answers: session.answers,
    correctById,
    topicsById,
    passMark: session.passMark,
    usesOfficialThreshold: session.usesOfficialThreshold,
    eliminatoriaRule: session.eliminatoriaRule,
    eliminatoryQuestionIds,
  });
}

function IndependenceNote() {
  return (
    <p className="independence-note">
      Sitio independiente de práctica. No es el examen oficial ni un organismo público.{' '}
      <a href="/aviso-legal/">Ver aviso legal.</a>
    </p>
  );
}

function FormatDisclaimerNote({ text }: { text: string }) {
  return (
    <p className="storage-note" role="note">
      {text}. Detalle en{' '}
      <a href="/fuentes-y-metodologia/">Fuentes y metodología</a>.
    </p>
  );
}

function modeHelp(
  mode: PracticeModeId,
  simulacroConfig: ResolvedSimulacroConfig | null | undefined,
): string {
  if (mode === 'learn') {
    return 'Sin tiempo. Corrección y explicación después de cada respuesta.';
  }
  if (mode === 'practice') {
    return 'Sin tiempo. Corrección al final. Es práctica, no un examen oficial.';
  }
  if (simulacroConfig?.usesOfficialThreshold) {
    const timeBit = simulacroConfig.timerIsOfficial
      ? `Tiempo oficial: ${Math.round((simulacroConfig.timeLimitSeconds ?? 0) / 60)} min.`
      : simulacroConfig.timeEstimated && simulacroConfig.timeLimitSeconds != null
        ? `Tiempo estimado: ${Math.round(simulacroConfig.timeLimitSeconds / 60)} min (sin tope oficial publicado).`
        : 'Sin tiempo límite oficial publicado: el intento corre sin cronómetro obligatorio.';
    const formatBit = simulacroConfig.formatDisclaimer
      ? ` ${simulacroConfig.formatDisclaimer}.`
      : '';
    return `No se revela si acertaste hasta el final. Umbral verificado: ${simulacroConfig.passMark} correctas de ${simulacroConfig.questionCount}${simulacroConfig.passPercent ? ` (${simulacroConfig.passPercent}%)` : ''}. ${timeBit}${formatBit}`;
  }
  return (
    simulacroConfig?.rationale ??
    'Práctica cronometrada. No es el examen oficial: no mostramos umbral de aprobado porque el formato aún no está verificado en nuestros datos.'
  );
}

export default function QuizApp(props: QuizAppProps) {
  const {
    jurisdiction,
    questionsUrl,
    practiceModes,
    contentVersion,
    notice,
    initialMode = 'learn',
    initialTopic = null,
    simulacroConfig = null,
    autostart = false,
    embedded = false,
    topicFilterLabel = 'Tema (opcional)',
    resultsStudyHref,
    showSimulacroLink = true,
    showTopicContinueLink = true,
  } = props;
  const studyHref =
    resultsStudyHref === undefined
      ? `/test-de-conducir/${jurisdiction.slug}/`
      : resultsStudyHref;

  const [questions, setQuestions] = useState<PreparedQuestion[] | null>(null);
  const [compositionSources, setCompositionSources] = useState<
    ReadonlyMap<string, readonly PreparedQuestion[]>
  >(new Map());
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [questionsError, setQuestionsError] = useState<string | null>(null);

  const topicOptions = useMemo(() => {
    if (!questions) return [];
    const set = new Set(questions.map((q) => q.topic));
    return [...set].sort((a, b) => topicLabel(a).localeCompare(topicLabel(b), 'es'));
  }, [questions]);

  const [phase, setPhase] = useState<Phase>(autostart ? 'active' : 'setup');
  const [mode, setMode] = useState<PracticeModeId>(initialMode);
  const [topic, setTopic] = useState<string | null>(initialTopic);
  const [count, setCount] = useState(() => {
    if (initialMode === 'simulacro' && simulacroConfig) return simulacroConfig.questionCount;
    const initialModeConfig =
      practiceModes.find((m) => m.id === initialMode) ?? practiceModes[0];
    return defaultQuestionCount(initialModeConfig?.questionCounts ?? [10]);
  });
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [storageMessage, setStorageMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<PracticeHistoryEntry[]>([]);
  const [onlyFlags, setOnlyFlags] = useState(false);
  const [onlyMisses, setOnlyMisses] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [timerAnnounce, setTimerAnnounce] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [errorQueueCount, setErrorQueueCount] = useState(0);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const finishingRef = useRef(false);
  const didAutostart = useRef(false);

  useEffect(() => {
    // Evita que el browser restaure el scroll al medio al recargar un intento.
    const previous = window.history.scrollRestoration;
    try {
      window.history.scrollRestoration = 'manual';
    } catch {
      /* ignore */
    }
    return () => {
      try {
        window.history.scrollRestoration = previous;
      } catch {
        /* ignore */
      }
    };
  }, []);

  const modesForUi = practiceModes;
  const modeConfig = modesForUi.find((m) => m.id === mode) ?? modesForUi[0];
  const availableCounts =
    mode === 'simulacro' && simulacroConfig
      ? [simulacroConfig.questionCount]
      : topic && questions
        ? [questions.filter((q) => q.topic === topic).length]
        : (modeConfig?.questionCounts ?? [10]);

  const refreshErrorCount = () => {
    const queue = loadErrorQueue();
    if (queue.ok) setErrorQueueCount(queue.value.items.length);
  };

  useEffect(() => {
    let cancelled = false;
    setQuestions(null);
    setQuestionsError(null);
    didAutostart.current = false;
    fetch(questionsUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<
          | PreparedQuestion[]
          | {
              questions: PreparedQuestion[];
              compositionSources?: Record<string, PreparedQuestion[]>;
            }
        >;
      })
      .then((data) => {
        if (cancelled) return;
        const bank = Array.isArray(data) ? data : data.questions;
        if (!Array.isArray(bank) || !bank.length) throw new Error('Banco vacío');
        if (Array.isArray(data)) {
          setQuestions(data);
          setCompositionSources(new Map());
          return;
        }
        setQuestions(data.questions);
        setCompositionSources(
          new Map(Object.entries(data.compositionSources ?? {})),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setQuestionsError(
            'No se pudieron cargar las preguntas. Recargá la página o probá de nuevo en unos segundos.',
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [questionsUrl, loadAttempt]);

  useEffect(() => {
    if (autostart) return;
    const loaded = loadSession(jurisdiction.slug, contentVersion);
    if (!loaded.ok) {
      if (loaded.reason === 'incompatible') {
        setStorageMessage(
          'Había una práctica a medias de una versión anterior. Empezá una nueva.',
        );
      } else if (loaded.reason === 'corrupt') {
        setStorageMessage(
          'No se pudo leer un intento guardado. Empezá una práctica nueva.',
        );
      } else {
        setStorageMessage(
          'El almacenamiento local no está disponible. Podés practicar igual, pero el progreso no se guardará al refrescar.',
        );
      }
    } else if (loaded.value && loaded.value.status === 'active') {
      if (initialTopic && loaded.value.topicFilter !== initialTopic) {
        clearSession(jurisdiction.slug);
      } else if (initialMode === 'simulacro' && loaded.value.mode !== 'simulacro') {
        clearSession(jurisdiction.slug);
      } else {
        setSession(loaded.value);
        setPhase('active');
        setMode(loaded.value.mode);
        setTopic(loaded.value.topicFilter);
        const current = loaded.value.questions[loaded.value.currentIndex];
        setSelected(current ? loaded.value.answers[current.id] : null);
      }
    } else if (loaded.value && loaded.value.status === 'finished') {
      setSession(loaded.value);
      setPhase('results');
      setMode(loaded.value.mode);
    }

    const hist = loadHistory();
    if (hist.ok) setHistory(hist.value);
    refreshErrorCount();
  }, [jurisdiction.slug, contentVersion, autostart, initialTopic, initialMode]);

  useEffect(() => {
    if (!availableCounts.includes(count)) {
      // Comportamiento previo al cambiar de modo/tema: última opción válida.
      setCount(fallbackQuestionCount(availableCounts));
    }
  }, [mode, availableCounts, count]);

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const persist = (next: PracticeSession) => {
    setSession(next);
    const saved = saveSession(next);
    if (!saved.ok && !storageMessage) {
      setStorageMessage(
        'No se pudo guardar el intento en este dispositivo. Seguí practicando; al refrescar puede perderse el progreso.',
      );
    }
  };

  const persistMisses = (finished: PracticeSession, summary: AttemptResult) => {
    const missedIds = [...summary.missedQuestionIds, ...summary.unansweredQuestionIds];
    if (missedIds.length === 0) {
      refreshErrorCount();
      return;
    }
    const queue = loadErrorQueue();
    if (!queue.ok) return;
    const misses = missedIds.map((questionId) => {
      const q = finished.questions.find((item) => item.id === questionId);
      return {
        questionId,
        bankId: finished.bankId,
        jurisdictionId: finished.jurisdictionId,
        jurisdictionSlug: finished.jurisdictionSlug,
        topic: q?.topic ?? 'sin-tema',
      };
    });
    const next = upsertMissedQuestions(queue.value, misses);
    saveErrorQueue(next);
    setErrorQueueCount(next.items.length);
  };

  const finish = (
    force = false,
    timedOut = false,
    sessionOverride?: PracticeSession,
  ) => {
    const currentSession = sessionOverride ?? sessionRef.current;
    if (!currentSession || finishingRef.current) return;
    // Ya cerrado (p. ej. resultado restaurado): no re-finalizar ni duplicar historial.
    if (currentSession.status === 'finished') {
      sessionRef.current = currentSession;
      setSession(currentSession);
      setPhase('results');
      setRemainingSeconds(null);
      return;
    }
    const unanswered = currentSession.questionIds.filter(
      (id) => currentSession.answers[id] == null,
    );
    if (!force && !timedOut && unanswered.length > 0) {
      const ok = window.confirm(
        `Tenés ${unanswered.length} pregunta${unanswered.length === 1 ? '' : 's'} sin responder. ¿Terminás igual? Las sin responder cuentan como no acertadas.`,
      );
      if (!ok) return;
    }
    finishingRef.current = true;
    const finished = markSessionFinished(currentSession, timedOut);
    sessionRef.current = finished;
    setSession(finished);
    const summary = resultFromSession(finished);
    persistMisses(finished, summary);
    const committed = persistFinishedAttempt(finished, summary);
    if (!committed.save.ok && !storageMessage) {
      setStorageMessage(
        'No se pudo guardar el resultado en este dispositivo. Al refrescar puede perderse.',
      );
    }
    const hist = loadHistory();
    if (hist.ok) setHistory(hist.value);
    setPhase('results');
    setRemainingSeconds(null);
    setAnnounce(
      formatFinishAnnounce({
        timedOut,
        correct: summary.correct,
        total: summary.total,
        percentage: summary.percentage,
        outcome: summary.outcome,
        session: finished,
      }),
    );
    finishingRef.current = false;
  };

  const startNew = (override?: {
    mode?: PracticeModeId;
    count?: number;
    topic?: string | null;
  }) => {
    if (!questions?.length) return;
    const nextMode = override?.mode ?? mode;
    const nextTopic = override?.topic !== undefined ? override.topic : topic;
    const nextCount =
      override?.count ??
      (nextMode === 'simulacro' && simulacroConfig
        ? simulacroConfig.questionCount
        : nextTopic
          ? questions.filter((q) => q.topic === nextTopic).length
          : count);

    const next = createPracticeSession({
      questions,
      jurisdiction,
      mode: nextMode,
      questionCount: nextCount,
      contentVersion,
      practiceModes,
      topicFilter: nextTopic,
      simulacro: nextMode === 'simulacro' ? simulacroConfig : null,
      compositionSources:
        nextMode === 'simulacro' && compositionSources.size > 0
          ? compositionSources
          : undefined,
    });
    clearSession(jurisdiction.slug);
    finishingRef.current = false;
    persist(next);
    setOnlyFlags(false);
    setOnlyMisses(false);
    setSelected(null);
    setPhase('active');
    setMode(nextMode);
    setTopic(nextTopic);
    setCount(next.questionCount);
    setAnnounce(
      nextMode === 'simulacro'
        ? 'Simulacro iniciado. Las respuestas no se corrigen hasta el final.'
        : 'Práctica iniciada.',
    );
  };

  useEffect(() => {
    if (!autostart || didAutostart.current || !questions?.length) return;
    didAutostart.current = true;

    const availableIds = collectAvailableQuestionIds(questions, compositionSources);
    const decision = decideSessionResume({
      jurisdictionSlug: jurisdiction.slug,
      contentVersion,
      availableQuestionIds: availableIds,
      expectedMode: initialMode,
      topicFilter: initialTopic,
    });

    if (decision.action === 'show-results') {
      const restored = decision.session;
      setSession(restored);
      sessionRef.current = restored;
      setPhase('results');
      setMode(restored.mode);
      setTopic(restored.topicFilter);
      setCount(restored.questionCount);
      setSelected(null);
      setRemainingSeconds(null);
      const summary = resultFromSession(restored);
      setAnnounce(
        formatFinishAnnounce({
          timedOut: restored.timedOut,
          correct: summary.correct,
          total: summary.total,
          percentage: summary.percentage,
          outcome: summary.outcome,
          session: restored,
        }),
      );
      const hist = loadHistory();
      if (hist.ok) setHistory(hist.value);
      refreshErrorCount();
      return;
    }

    if (decision.action === 'resume' || decision.action === 'timeout') {
      const restored = decision.session;
      setSession(restored);
      sessionRef.current = restored;
      setPhase('active');
      setMode(restored.mode);
      setTopic(restored.topicFilter);
      setCount(restored.questionCount);
      const currentQ = restored.questions[restored.currentIndex];
      setSelected(currentQ ? restored.answers[currentQ.id] : null);
      setAnnounce(
        decision.action === 'resume'
          ? restored.mode === 'simulacro'
            ? 'Simulacro reanudado. Las respuestas se corrigen al final.'
            : 'Práctica reanudada.'
          : '',
      );
      if (decision.action === 'timeout') {
        finish(true, true, restored);
      }
      return;
    }

    startNew({
      mode: initialMode,
      topic: initialTopic,
      count:
        initialMode === 'simulacro' && simulacroConfig
          ? simulacroConfig.questionCount
          : initialTopic
            ? questions.filter((q) => q.topic === initialTopic).length
            : count,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- autostart once questions are ready
  }, [autostart, questions, compositionSources]);

  // Práctica (sin autostart): si el banco cambió y los IDs ya no existen, empezar de cero.
  useEffect(() => {
    if (autostart || !questions?.length || !session || session.status !== 'active') {
      return;
    }
    const availableIds = collectAvailableQuestionIds(questions, compositionSources);
    if (!sessionHasValidQuestionIds(session, availableIds)) {
      clearSession(jurisdiction.slug);
      setSession(null);
      setSelected(null);
      setPhase('setup');
      setStorageMessage(
        'Había una práctica a medias con preguntas que ya no están en el banco. Empezá una nueva.',
      );
    }
  }, [
    autostart,
    questions,
    compositionSources,
    session,
    jurisdiction.slug,
  ]);

  useEffect(() => {
    if (phase === 'active' && questionHeadingRef.current) {
      questionHeadingRef.current.focus({ preventScroll: true });
      const card = questionHeadingRef.current.closest('.quiz-card');
      (card ?? questionHeadingRef.current).scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }
    if (phase === 'results') {
      if (embedded) {
        resultsHeadingRef.current?.focus({ preventScroll: true });
        resultsHeadingRef.current?.scrollIntoView({ block: 'start' });
        return;
      }
      // Ir al tope del documento (no scrollIntoView del h1: deja el banner a media altura).
      const goTop = () => {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        resultsHeadingRef.current?.focus({ preventScroll: true });
      };
      goTop();
      const raf = window.requestAnimationFrame(goTop);
      const t = window.setTimeout(goTop, 50);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(t);
      };
    }
  }, [embedded, phase, session?.currentIndex, session?.attemptId, session?.timedOut]);

  const goTo = (index: number) => {
    const currentSession = sessionRef.current;
    if (!currentSession || index === currentSession.currentIndex || index < 0 || index >= currentSession.questionCount) return;
    if (currentSession.feedback === 'immediate' && index > currentSession.currentIndex &&
        currentSession.questionIds.slice(0, index).some(id => !currentSession.submittedLearn[id])) {
      setAnnounce('Confirmá la respuesta para avanzar.');
      return;
    }
    const next = { ...currentSession, currentIndex: index };
    persist(next);
    const q = next.questions[index];
    setSelected(q ? next.answers[q.id] : null);
  };

  useEffect(() => {
    if (phase !== 'active') return;
    const onKey = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const currentSession = sessionRef.current;
      if (!currentSession) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowLeft' && currentSession.currentIndex > 0) {
        event.preventDefault();
        goTo(currentSession.currentIndex - 1);
      }
      if (
        event.key === 'ArrowRight' &&
        currentSession.currentIndex < currentSession.questionCount - 1
      ) {
        event.preventDefault();
        goTo(currentSession.currentIndex + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'active' || !session?.deadlineAt) {
      setRemainingSeconds(null);
      return;
    }
    const tick = () => {
      const left = Math.max(
        0,
        Math.ceil((Date.parse(session.deadlineAt!) - Date.now()) / 1000),
      );
      setRemainingSeconds(left);
      if (left === 0) {
        finish(true, true);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- finish closes over latest via refs
  }, [phase, session?.deadlineAt, session?.attemptId]);

  useEffect(() => {
    if (remainingSeconds == null) return;
    if (remainingSeconds === 60) setTimerAnnounce('Queda 1 minuto.');
    if (remainingSeconds === 10) setTimerAnnounce('Quedan 10 segundos.');
  }, [remainingSeconds]);

  const current = session?.questions[session.currentIndex];
  const isLearn = session?.feedback === 'immediate';
  const isSimulacro = session?.mode === 'simulacro';
  const learnSubmitted = current
    ? Boolean(session?.submittedLearn[current.id])
    : false;

  const submitLearn = () => {
    if (!session || !current || !selected) return;
    const next: PracticeSession = {
      ...session,
      answers: { ...session.answers, [current.id]: selected },
      submittedLearn: { ...session.submittedLearn, [current.id]: true },
    };
    persist(next);
    const ok = gradeAnswer(selected, current.correctOptionId);
    setAnnounce(ok ? 'Respuesta correcta.' : 'Respuesta incorrecta.');
  };

  const savePracticeAnswer = (optionId: string) => {
    if (!session || !current) return;
    setSelected(optionId);
    const next: PracticeSession = {
      ...session,
      answers: { ...session.answers, [current.id]: optionId },
    };
    persist(next);
  };

  const resetAttempt = () => {
    clearSession(jurisdiction.slug);
    setSession(null);
    setSelected(null);
    finishingRef.current = false;
    if (autostart) {
      startNew({
        mode: initialMode,
        topic: initialTopic,
      });
      return;
    }
    setPhase('setup');
    requestAnimationFrame(() => document.getElementById(headingId)?.scrollIntoView({ block: 'start' }));
    setAnnounce('Listo para un nuevo intento.');
  };

  const onClear = () => {
    didAutostart.current = true;
    sessionRef.current = null;
    finishingRef.current = true;
    setSession(null);
    setSelected(null);
    setHistory([]);
    setErrorQueueCount(0);
    setPhase('cleared');
    requestAnimationFrame(() => document.getElementById(headingId)?.focus());
  };
  useEffect(() => watchPracticeDeletion(onClear), []);

  const restart = () => {
    if (!session || sessionRef.current?.attemptId !== session.attemptId) return;
    startNew({ mode: session.mode, count: session.questionCount, topic: session.topicFilter });
  };

  const onClearHistory = () => {
    if (!window.confirm('¿Borrar solo el historial y las estadísticas de todos los tests? Conservás los intentos y errores guardados.')) return;
    if (!clearHistory().ok) {
      setStorageMessage('No se pudo borrar el historial.');
      return;
    }
    setHistory([]);
  };

  const summary = useMemo(
    () => (session && phase === 'results' ? resultFromSession(session) : null),
    [session, phase],
  );

  const flags = session?.flaggedIds ?? [];
  const firstOpen = session?.questionIds.findIndex(id => !session.submittedLearn[id]) ?? -1;
  const pending = session?.questionIds.flatMap((id, index) =>
    session.answers[id] == null ? [index] : [],
  ) ?? [];
  // Priorizar las que el usuario ya dejó atrás, sin duplicar el botón Siguiente.
  const nextPending = pending.find(i => i < (session?.currentIndex ?? 0));

  const confirmFinishEarly = () => {
    const ok = window.confirm(
      pending.length
        ? `Te quedan ${pending.length} sin responder. Cuentan como incorrectas. ¿Terminás el simulacro?`
        : '¿Entregás el simulacro para ver tu resultado?',
    );
    if (ok) finish(true, false);
  };

  const loadError = questionsError && (
    <div role="alert" className="storage-note">
      <p>{questionsError}</p>
      <button className="btn btn--secondary" type="button"
        onClick={() => setLoadAttempt(previous => previous + 1)}>
        Reintentar carga
      </button>
    </div>
  );

  if (phase === 'cleared') return (
    <div className="quiz-app">
      <section className="card quiz-setup">
        <h2 id={headingId} tabIndex={-1}>Datos de práctica borrados</h2>
        <p>Ya podés empezar de cero en este navegador.</p>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
          Volver a empezar
        </button>
      </section>
    </div>
  );

  const reserveExamSpace = autostart && initialMode === 'simulacro';

  return (
    <div
      className={`quiz-app${reserveExamSpace ? ' quiz-app--simulacro' : ''}`}
    >
      <div className="quiz-meta" aria-live="polite">
        <span>{jurisdiction.label}</span>
        <span>Autos · {jurisdiction.licenseClasses.join(', ')}</span>
        {jurisdiction.contextLabel ? <span>{jurisdiction.contextLabel}</span> : null}
        {session && (
          <span>
            {(session.simulacroLabel ??
              practiceModes.find((m) => m.id === session.mode)?.label ??
              (session.mode === 'learn'
                ? 'Aprender'
                : session.mode === 'simulacro'
                  ? 'Simulacro'
                  : 'Práctica'))}{' '}
            · {session.questionCount} preguntas
            {session.topicFilter ? ` · ${topicLabel(session.topicFilter)}` : ''}
          </span>
        )}
        {!session && reserveExamSpace && simulacroConfig ? (
          <span>
            {(simulacroConfig.label ?? 'Simulacro')} · {simulacroConfig.questionCount}{' '}
            preguntas
          </span>
        ) : null}
      </div>

      {storageMessage && <p className="storage-note">{storageMessage}</p>}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <p className="sr-only" aria-live="polite">
        {timerAnnounce}
      </p>

      {phase === 'setup' && (
        <section className="card quiz-setup" aria-labelledby={headingId}>
          {embedded ? (
            <h2 id={headingId} style={{ maxWidth: 'none', fontSize: '1.6rem' }}>
              Configurá tu práctica
            </h2>
          ) : (
            <h1 id={headingId} style={{ maxWidth: 'none', fontSize: '1.6rem' }}>
              Configurá tu práctica
            </h1>
          )}
          <PracticeActions onClear={onClear} />
          {!embedded && <IndependenceNote />}
          {(embedded || !notice.startsWith("Práctica independiente del teórico.")) && <p className="muted">{notice}</p>}
          {loadError}
          <p className="muted" role="status">
            {questions
              ? `Banco de ${questions.length} preguntas.`
              : questionsError
                ? null
                : 'Cargando preguntas…'}
          </p>

          {modesForUi.length > 1 ? (
            <>
              <label id="mode-label">Modalidad</label>
              <div className="mode-grid" role="group" aria-labelledby="mode-label">
                {modesForUi.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="quiz-choice"
                    disabled={!questions?.length}
                    aria-pressed={mode === item.id}
                    onClick={() => {
                      setMode(item.id);
                      if (!item.questionCounts.includes(count)) {
                        setCount(defaultQuestionCount(item.questionCounts));
                      }
                      if (item.id === 'simulacro') setTopic(null);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <p className="muted" style={{ marginTop: modesForUi.length > 1 ? '-0.35rem' : 0, marginBottom: '1rem' }}>
            {modeHelp(mode, simulacroConfig)}
            {modesForUi.length === 1 && availableCounts.length === 1 && !topic
              ? ` · ${availableCounts[0]} preguntas.`
              : null}
          </p>

          {mode !== 'simulacro' && (
            <>
              <label className="pv-filter">
                {topicFilterLabel}
                <select disabled={!questions?.length} value={topic ?? ''} onChange={(event) => setTopic(event.target.value || null)}>
                  <option value="">{topicFilterLabel.toLowerCase().includes('familia')
                    ? 'Todas las familias' : 'Todos los temas'}</option>
                  {topicOptions.map((item) => (
                    <option key={item} value={item}>{topicLabel(item)}</option>
                  ))}
                </select>
              </label>
            </>
          )}

          {mode !== 'simulacro' && !topic && availableCounts.length > 1 ? (
            <>
              <label id="count-label">Cantidad</label>
              <div className="count-grid" role="group" aria-labelledby="count-label">
                {availableCounts.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="quiz-choice"
                    disabled={!questions?.length}
                    aria-pressed={count === n}
                    onClick={() => setCount(n)}
                  >
                    {n} preguntas
                    {questions && n === questions.length ? ' (todas)' : ''}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {mode === 'simulacro' && simulacroConfig && (
            <div className="simulacro-brief">
              <p className="muted" style={{ marginBottom: '0.5rem' }}>
                {simulacroConfig.questionCount} preguntas
                {simulacroConfig.timeLimitSeconds != null
                  ? ` · ${Math.round(simulacroConfig.timeLimitSeconds / 60)} min${
                      simulacroConfig.timerIsOfficial
                        ? ''
                        : simulacroConfig.timeEstimated
                          ? ' (estimado)'
                          : ' (timer de práctica, no oficial)'
                    }`
                  : ' · sin cronómetro (no hay tiempo oficial publicado)'}
                {simulacroConfig.usesOfficialThreshold
                  ? ` · umbral ${simulacroConfig.passMark}/${simulacroConfig.questionCount}`
                  : ' · sin umbral oficial'}
              </p>
              {simulacroConfig.formatDisclaimer ? (
                <FormatDisclaimerNote text={simulacroConfig.formatDisclaimer} />
              ) : null}
              {simulacroConfig.passMarkText && (
                <p className="muted" style={{ fontSize: '0.92rem' }}>
                  {simulacroConfig.passMarkText}
                </p>
              )}
              {simulacroConfig.eliminatoryNote && (
                <p className="storage-note" style={{ marginTop: '0.75rem' }} role="note">
                  {simulacroConfig.eliminatoryNote}{' '}
                  <a href="/fuentes-y-metodologia/">Fuentes y metodología</a>.
                </p>
              )}
              {simulacroConfig.sources.length > 0 && (
                <ul className="source-list" style={{ marginTop: '0.75rem' }}>
                  {simulacroConfig.sources.map((source) => (
                    <li key={`${source.url}-${source.title}`}>
                      <a href={source.url} rel="noopener noreferrer" target="_blank">
                        {source.title}
                      </a>
                      {source.locator ? (
                        <span className="muted"> ({source.locator})</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="btn-row">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => startNew()}
              disabled={!questions?.length}
            >
              {!questions
                ? questionsError ? 'Preguntas no disponibles' : 'Cargando…'
                : mode === 'simulacro'
                  ? 'Empezar simulacro'
                  : 'Empezar a practicar'}
            </button>
            {studyHref ? (
              <a className="btn btn--secondary" href={studyHref}>
                {embedded ? 'Volver a la guía de señales' : 'Estudiar las preguntas'}
              </a>
            ) : null}
            {errorQueueCount > 0 && (
              <a className="btn btn--secondary" href="/repaso/">
                Repasar mis errores ({errorQueueCount})
              </a>
            )}
          </div>

          {history.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h2 style={{ fontSize: '1.1rem' }}>Historial en este dispositivo</h2>
              <a href="/repaso/#progreso">Ver mi progreso</a>
              <ul className="muted" style={{ paddingLeft: '1.1rem' }}>
                {history
                  .filter((h) => h.bankId === jurisdiction.bankId)
                  .slice(0, 5)
                  .map((h) => (
                    <li key={h.attemptId}>
                      {new Date(h.finishedAt).toLocaleString('es-AR')}: {h.correctCount}/
                      {h.questionCount} ({h.percentage}%)
                    </li>
                  ))}
              </ul>
              <button type="button" className="btn btn--ghost" onClick={onClearHistory}>
                Borrar historial local
              </button>
            </div>
          )}
        </section>
      )}

      {phase === 'active' && !session && (
        <section
          className={`card${reserveExamSpace ? ' quiz-card quiz-card--skeleton' : ' quiz-setup'}`}
          aria-labelledby={headingId}
          aria-busy={!questionsError}
        >
          {reserveExamSpace && !questionsError ? (
            <>
              <div className="quiz-progress" aria-hidden="true">
                <div className="quiz-progress__row">
                  <p className="muted" style={{ margin: '0 0 0.4rem' }}>
                    Preparando simulacro…
                  </p>
                </div>
                <div className="quiz-progress__bar">
                  <div className="quiz-progress__fill" style={{ width: '0%' }} />
                </div>
              </div>
              <h2 id={headingId} className="quiz-skeleton-title">
                Cargando primera pregunta…
              </h2>
              <p className="sr-only" role="status">
                Cargando preguntas del simulacro…
              </p>
              <div className="quiz-options" aria-hidden="true">
                <div className="quiz-option quiz-option--skeleton" />
                <div className="quiz-option quiz-option--skeleton" />
                <div className="quiz-option quiz-option--skeleton" />
                <div className="quiz-option quiz-option--skeleton" />
              </div>
              <div className="btn-row" aria-hidden="true">
                <span className="quiz-skeleton-btn" />
                <span className="quiz-skeleton-btn" />
              </div>
            </>
          ) : (
            <>
              <h1 id={headingId} style={{ maxWidth: 'none', fontSize: '1.6rem' }}>
                {questionsError ? 'No se pudo iniciar' : 'Preparando práctica…'}
              </h1>
              {questionsError ? loadError : (
                <p className="muted" role="status">
                  Cargando preguntas…
                </p>
              )}
            </>
          )}
        </section>
      )}

      {phase === 'active' && session && current && (
        <section className="card quiz-card" data-active-test aria-labelledby={headingId}>
          <div className="quiz-progress">
            <PracticeActions restart={questions?.length ? restart : undefined}
              configure={autostart ? undefined : resetAttempt} onClear={onClear} />
            <div className="quiz-progress__row">
              <p className="muted" style={{ margin: '0 0 0.4rem' }}>
                Pregunta {session.currentIndex + 1} de {session.questionCount} ·{' '}
                {topicLabel(current.topic)}
              </p>
              {remainingSeconds != null && (
                <p
                  className={`quiz-timer-badge${remainingSeconds <= 60 ? ' quiz-timer-badge--warn' : ''}`}
                  role="timer" aria-label="Tiempo restante"
                >
                  {formatTimer(remainingSeconds)}
                </p>
              )}
            </div>
            <div
              className="quiz-progress__bar"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={session.questionCount}
              aria-valuenow={session.currentIndex + 1}
              aria-label="Progreso de la práctica"
            >
              <div
                className="quiz-progress__fill"
                style={{
                  width: `${((session.currentIndex + 1) / session.questionCount) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="pv-tools">
            <details key={session.currentIndex}>
              <summary>Preguntas · {flags.length} ★</summary>
              <p>Azul claro = respondida · ★ = marcada{isLearn && ' · Confirmá para avanzar'}</p>
              <div className="pv-map">
                {session.questionIds.map((id,i) => {
                  const answered = isLearn ? session.submittedLearn[id] : session.answers[id] != null;
                  const marked = flags.includes(id);
                  return <button type="button" key={id} data-answered={!!answered}
                    aria-label={`Pregunta ${i+1}, ${answered ? 'respondida' : 'sin responder'}${marked ? ', marcada' : ''}`}
                    aria-current={i === session.currentIndex ? 'step' : undefined}
                    disabled={isLearn && firstOpen >= 0 && i > firstOpen}
                    onClick={event => {
                      event.currentTarget.closest('details')!.open = false;
                      goTo(i);
                      questionHeadingRef.current?.focus({preventScroll:true});
                    }}>{i+1}{marked && '★'}</button>;
                })}
              </div>
            </details>
            <button type="button" aria-pressed={flags.includes(current.id)}
              onClick={() => persist({...session, flaggedIds: flags.includes(current.id)
                ? flags.filter(id => id !== current.id) : [...flags,current.id]})}>
              {flags.includes(current.id) ? '★ Marcada' : '☆ Marcar'}
            </button>
          </div>
          {!isLearn && (
            <div className="pv-pending">
              <span role="status">{pending.length ? `Sin responder: ${pending.length}` : 'Todas respondidas'}</span>
              {nextPending != null && (
                <button type="button" onClick={() => goTo(nextPending)}>
                  Volver a la {nextPending + 1} →
                </button>
              )}
            </div>
          )}
          {isSimulacro && (
            <details className="pv-rules">
              <summary>{session.timeEstimated ? 'Tiempo estimado · ' : ''}Reglas y formato del simulacro</summary>
              <p className="muted" style={{ fontSize: '0.92rem', margin: '0 0 0.35rem' }}>
                Durante el simulacro no mostramos si acertaste. Podés terminar antes cuando quieras.
                {session.usesOfficialThreshold
                  ? ` Umbral: ${session.passMark}/${session.questionCount}${session.passPercent ? ` (${session.passPercent}%)` : ''}.`
                  : ' Sin umbral oficial.'}
                {session.timeLimitSeconds == null
                  ? ' Sin cronómetro oficial.'
                  : session.timerIsOfficial
                    ? ` Tiempo máximo: ${Math.round(session.timeLimitSeconds / 60)} min.`
                    : session.timeEstimated
                      ? ' El tiempo es estimado.'
                      : ' El timer es de práctica (no oficial).'}
              </p>
              {session.formatDisclaimer ? (
                <FormatDisclaimerNote text={session.formatDisclaimer} />
              ) : null}
              {session.eliminatoryNote ? (
                <p className="storage-note" role="note" style={{ marginTop: '0.5rem' }}>
                  {session.eliminatoryNote}{' '}
                  <a href="/fuentes-y-metodologia/">Fuentes y metodología</a>.
                </p>
              ) : null}
              {session.examSources[0] && (
                <p className="muted" style={{ fontSize: '0.85rem', margin: 0 }}>
                  Formato según{' '}
                  <a href={session.examSources[0].url} rel="noopener noreferrer" target="_blank">
                    {session.examSources[0].title}
                  </a>
                  .
                </p>
              )}
            </details>
          )}

          <h2 id={headingId} tabIndex={-1} ref={questionHeadingRef}>
            {current.prompt}
          </h2>
          {!isSimulacro && origenLabel(current.origen) ? (
            <p className="muted" style={{ fontSize: '0.9rem', marginTop: '-0.35rem' }}>
              {origenLabel(current.origen)}
            </p>
          ) : null}

          {current.image && (
            <figure className="question-image">
              <img
                src={current.image.src}
                alt={current.image.alt}
                width={current.image.width}
                height={current.image.height}
                decoding="async"
                loading={session.currentIndex === 0 ? 'eager' : 'lazy'}
                fetchPriority={session.currentIndex === 0 ? 'high' : 'auto'}
              />
            </figure>
          )}

          <fieldset className="quiz-options">
            <legend>Elegí una opción</legend>
            {current.options.map((option, index) => {
              const isSelected = selected === option.id;
              let state: 'correct' | 'incorrect' | undefined;
              if (isLearn && learnSubmitted) {
                if (option.id === current.correctOptionId) state = 'correct';
                else if (isSelected) state = 'incorrect';
              }
              return (
                <button
                  key={option.id}
                  type="button"
                  className="quiz-option"
                  data-selected={isSelected}
                  data-state={state}
                  disabled={isLearn && learnSubmitted}
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (isLearn && learnSubmitted) return;
                    if (isLearn) setSelected(option.id);
                    else savePracticeAnswer(option.id);
                  }}
                >
                  <span className="pv-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
                  <span>{option.text}</span>
                </button>
              );
            })}
          </fieldset>

          {isLearn && learnSubmitted && (
            <div
              className={`quiz-feedback ${
                gradeAnswer(selected, current.correctOptionId)
                  ? 'quiz-feedback--ok'
                  : 'quiz-feedback--err'
              }`}
              role="status"
            >
              <p>
                <strong>
                  {gradeAnswer(selected, current.correctOptionId)
                    ? 'Correcto'
                    : 'Incorrecto'}
                </strong>
              </p>
              {gradeAnswer(selected,current.correctOptionId)
                ? <p>{current.explanation}</p>
                : <Lesson question={current} answer={selected} />}
              {current.scopeNote ? (
                <p className="muted" style={{ fontSize: '0.92rem' }}>
                  {current.scopeNote}
                </p>
              ) : null}
              {current.contradiccion_fuente && current.nota_contradiccion ? (
                <div className="callout callout--warning" role="note">
                  <p style={{ margin: '0 0 0.75rem' }}>{current.nota_contradiccion}</p>
                  <ul className="source-list" style={{ margin: 0 }}>
                    {(current.fuentes_contradiccion ?? []).map((fuente) => (
                      <li key={`${fuente.url}-${fuente.title}`}>
                        <a href={fuente.url} rel="noopener noreferrer" target="_blank">
                          {fuente.title}
                        </a>
                        {fuente.locator ? (
                          <span className="muted"> ({fuente.locator})</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {current.fecha_consulta_contradiccion ? (
                    <p className="muted" style={{ margin: '0.75rem 0 0', fontSize: '0.9rem' }}>
                      Fecha de consulta: {current.fecha_consulta_contradiccion}
                    </p>
                  ) : null}
                </div>
              ) : null}
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                Consulta de fuente: {current.sourceCheckedAt}
              </p>
              <ul className="source-list">
                {current.sources.map((source) => (
                  <li key={`${source.sourceId}-${source.locator}`}>
                    <a href={source.url} rel="noopener noreferrer" target="_blank">
                      {source.title}
                    </a>{' '}
                    <span className="muted">
                      ({source.locator} · {source.publisher})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isLearn && session.currentIndex === session.questionCount - 1 && learnSubmitted &&
            nextPending != null && (
              <button className="btn btn--secondary" type="button" onClick={() => goTo(nextPending)}>
                Volver a la pregunta pendiente {nextPending + 1}
              </button>
            )}
          <div className="quiz-nav">
            <button
              type="button"
              className="btn btn--secondary"
              disabled={session.currentIndex === 0}
              onClick={() => goTo(session.currentIndex - 1)}
            >
              Anterior
            </button>

            {isLearn && !learnSubmitted && (
              <button
                type="button"
                className="btn btn--primary"
                disabled={!selected}
                onClick={submitLearn}
              >
                Responder
              </button>
            )}

            {isLearn && learnSubmitted && session.currentIndex < session.questionCount - 1 && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => goTo(session.currentIndex + 1)}
              >
                Siguiente
              </button>
            )}

            {isLearn && learnSubmitted && session.currentIndex === session.questionCount - 1 && (
              <button type="button" className="btn btn--primary" onClick={() => finish(false)}>
                Ver resultados
              </button>
            )}

            {!isLearn && session.currentIndex < session.questionCount - 1 && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => goTo(session.currentIndex + 1)}
              >
                Siguiente
              </button>
            )}

            {!isLearn && (
              <button
                type="button"
                className={session.currentIndex === session.questionCount - 1 ? 'btn btn--primary' : 'btn btn--secondary'}
                onClick={() => (isSimulacro ? confirmFinishEarly() : finish(false))}
              >
                {isSimulacro ? 'Terminar simulacro' : 'Terminar práctica'}
              </button>
            )}
          </div>

          {!isLearn && (
            <p className="muted" style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
              Podés volver a preguntas anteriores antes de terminar. Las sin responder se cuentan como
              no acertadas.
            </p>
          )}
        </section>
      )}

      {phase === 'results' && session && summary && (
        <section className="card results-summary" aria-labelledby={headingId}>
          <h1
            id={headingId}
            ref={resultsHeadingRef}
            tabIndex={-1}
            style={{ maxWidth: 'none', fontSize: '1.6rem' }}
          >
            {isSimulacro ? 'Resultado del simulacro' : 'Resultado de la práctica'}
          </h1>
          <PracticeActions restart={questions?.length ? restart : undefined} finished onClear={onClear} />
          <IndependenceNote />
          {session.formatDisclaimer ? (
            <FormatDisclaimerNote text={session.formatDisclaimer} />
          ) : null}

          {session.timedOut ? (
            <p className="result-banner result-banner--timeout" role="status">
              {TIMEOUT_RESULT_MESSAGE}
            </p>
          ) : null}

          {summary.outcome === 'pass' && summary.passMark != null && (
            <p className="result-banner result-banner--pass" role="status">
              {formatUmbralBanner({
                outcome: 'pass',
                correct: summary.correct,
                passMark: summary.passMark,
                passPercent: session.passPercent,
                estimatedFormat: usesEstimatedFormat(session),
                claimsFullOfficialEquivalence: session.claimsFullOfficialEquivalence,
              })}
            </p>
          )}
          {summary.outcome === 'fail' &&
            summary.failedEliminatoryIds.length === 0 &&
            summary.passMark != null && (
              <p className="result-banner result-banner--fail" role="status">
                {formatUmbralBanner({
                  outcome: 'fail',
                  correct: summary.correct,
                  passMark: summary.passMark,
                  passPercent: session.passPercent,
                  estimatedFormat: usesEstimatedFormat(session),
                  claimsFullOfficialEquivalence: session.claimsFullOfficialEquivalence,
                })}
              </p>
            )}
          {summary.outcome === 'fail' &&
            summary.failedEliminatoryIds.length > 0 &&
            summary.passMark != null &&
            summary.correct >= summary.passMark && (
              <p className="result-banner result-banner--fail" role="status">
                Llegaste al puntaje numérico ({summary.correct} ≥ {summary.passMark}
                {session.passPercent ? ` · ${session.passPercent}%` : ''}
                {usesEstimatedFormat(session) ? ', formato estimado' : ''}), pero fallaste{' '}
                {summary.failedEliminatoryIds.length} pregunta
                {summary.failedEliminatoryIds.length === 1 ? '' : 's'} eliminatoria
                {summary.failedEliminatoryIds.length === 1 ? '' : 's'}. Con la regla
                oficial, eso desaprueba el examen.
              </p>
            )}
          {summary.outcome === 'fail' &&
            summary.failedEliminatoryIds.length > 0 &&
            (summary.passMark == null || summary.correct < summary.passMark) && (
              <p className="result-banner result-banner--fail" role="status">
                {summary.passMark != null
                  ? `${formatUmbralBanner({
                      outcome: 'fail',
                      correct: summary.correct,
                      passMark: summary.passMark,
                      passPercent: session.passPercent,
                      estimatedFormat: usesEstimatedFormat(session),
                      claimsFullOfficialEquivalence: session.claimsFullOfficialEquivalence,
                    }).replace(/\.$/, '')} y además fallaste `
                  : `No alcanzaste el umbral${usesEstimatedFormat(session) ? ' verificado, formato estimado' : ' verificado'} y además fallaste `}
                {summary.failedEliminatoryIds.length} eliminatoria
                {summary.failedEliminatoryIds.length === 1 ? '' : 's'}.
              </p>
            )}
          {summary.outcome === 'none' && (
            <p className="muted">
              Esto es un ejercicio de repaso
              {isSimulacro ? ' cronometrado' : ''}. No usamos un umbral de “aprobado” porque el
              formato oficial aún no está verificado para este banco.
            </p>
          )}
          {session.passMarkText && summary.outcome !== 'none' && (
            <p className="muted" style={{ fontSize: '0.92rem' }}>
              {session.passMarkText}
            </p>
          )}
          {session.eliminatoryNote && (
            <p className="storage-note" role="note">
              {session.eliminatoryNote}{' '}
              <a href="/fuentes-y-metodologia/">Fuentes y metodología</a>.
            </p>
          )}
          {session.examSources.length > 0 && (
            <div style={{ marginTop: '0.75rem' }}>
              <h2 style={{ fontSize: '1.05rem' }}>Fuente del formato</h2>
              <ul className="source-list">
                {session.examSources.map((source) => (
                  <li key={`${source.url}-${source.title}`}>
                    <a href={source.url} rel="noopener noreferrer" target="_blank">
                      {source.title}
                    </a>
                    {source.locator ? <span className="muted"> ({source.locator})</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pv-score" aria-hidden="true">
            <span style={{ width: `${summary.percentage}%` }} />
          </div>
          <dl>
            <dt>Aciertos</dt>
            <dd>
              {summary.correct} de {summary.total} ({summary.percentage}%)
            </dd>
            <dt>Incorrectas</dt>
            <dd>{summary.incorrect}</dd>
            <dt>Sin responder</dt>
            <dd>{summary.unanswered}</dd>
            {summary.topicsToReview.length > 0 && (
              <>
                <dt>Temas para repasar</dt>
                <dd>{summary.topicsToReview.map(topicLabel).join(', ')}</dd>
              </>
            )}
          </dl>

          <div className="btn-row" style={{ marginTop: '1.25rem' }}>
            <button type="button" className="btn btn--primary" onClick={resetAttempt}>
              {autostart ? 'Nuevo intento' : 'Configurar otra práctica'}
            </button>
            {errorQueueCount > 0 && (
              <a className="btn btn--secondary" href="/repaso/">
                Repasar mis errores ({errorQueueCount})
              </a>
            )}
            <a className="btn btn--secondary" href="/repaso/#progreso">Ver mi progreso</a>
            {showTopicContinueLink && session.topicFilter && !autostart && (
              <button
                type="button"
                className="btn btn--secondary"
                disabled={!questions?.length}
                onClick={() => startNew({ mode: 'learn', topic: session.topicFilter })}
              >
                Repetir este tema
              </button>
            )}
            {studyHref ? (
              <a className="btn btn--secondary" href={studyHref}>
                {embedded ? 'Volver a la guía de señales' : 'Estudiar las preguntas'}
              </a>
            ) : null}
            {showSimulacroLink && !isSimulacro ? (
              <a className="btn btn--ghost" href={`/simulacro/${jurisdiction.slug}/`}>
                Ir al simulacro
              </a>
            ) : null}
          </div>

          {isSimulacro && (history.some(h => h.attemptId === session.attemptId && h.exam)
            ? <Readiness entries={history} bank={session.bankId} />
            : <p className="muted">Este intento no tiene un resultado de aprobación guardado para estimar tu preparación.</p>)}
          {summary.topicPerformance.length > 0 && (
            <div style={{ marginTop: '1.25rem' }}>
              <h2 style={{ fontSize: '1.1rem' }}>Desempeño por tema</h2>
              <ul className="topic-perf-list">
                {summary.topicPerformance.map((row) => (
                  <li key={row.topic}>
                    <strong>{topicLabel(row.topic)}</strong>:{' '}
                    {row.correct}/{row.total} correctas
                    {row.unanswered > 0 ? ` · ${row.unanswered} sin responder` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ marginTop: '1.25rem' }}>
            <h2 style={{ fontSize: '1.1rem' }}>Detalle por pregunta</h2>
            {summary.correct < summary.total && summary.correct > 0 && (
              <label className="pv-misses">
                <input type="checkbox" checked={onlyMisses}
                  onChange={event => {setOnlyFlags(false); setOnlyMisses(event.target.checked)}} />
                Solo errores y preguntas sin responder ({summary.total - summary.correct})
              </label>
            )}
            {flags.length > 0 && <label className="pv-misses">
              <input type="checkbox" checked={onlyFlags}
                onChange={event => {setOnlyMisses(false); setOnlyFlags(event.target.checked)}} />
              Solo marcadas ({flags.length})
            </label>}
            <ul className="review-list">
              {session.questionIds.map((id, index) => {
                const q = session.questions.find((item) => item.id === id);
                if (!q) return null;
                const answered = session.answers[id];
                const unanswered = answered == null;
                const correct = !unanswered && gradeAnswer(answered, q.correctOptionId);
                if ((onlyMisses && correct) || (onlyFlags && !flags.includes(id))) return null;
                const origen = origenLabel(q.origen);
                return (
                  <li key={id} className="card" style={{ boxShadow: 'none' }}>
                    <p className="muted" style={{ margin: '0 0 0.35rem', fontSize: '0.85rem' }}>
                      #{index + 1} · {flags.includes(id) && '★ Marcada · '}
                      {unanswered ? 'Sin responder' : correct ? 'Correcta' : 'Incorrecta'} ·{' '}
                      {topicLabel(q.topic)}
                      {q.eliminatoria ? (
                        <>
                          {' '}
                          · <span className="quiz-badge quiz-badge--elim">Eliminatoria</span>
                        </>
                      ) : null}
                      {origen ? ` · ${origen}` : ''}
                    </p>
                    <p style={{ margin: '0 0 0.5rem', fontWeight: 600 }}>{q.prompt}</p>
                    {q.image && (
                      <img src={q.image.src} alt={q.image.alt} loading="lazy"
                        style={{ width: 'min(100%, 220px)', height: 'auto' }} />
                    )}
                    {!correct && (
                      <>
                        <Lesson question={q} answer={answered} />
                        {q.scopeNote && <p className="muted">{q.scopeNote}</p>}
                        {q.nota_contradiccion && <p className="callout callout--warning">{q.nota_contradiccion}</p>}
                        <ul className="source-list">
                          {q.sources.map((source) => (
                            <li key={`${source.sourceId}-${source.locator}`}>
                              <a href={source.url} rel="noopener noreferrer" target="_blank">
                                {source.title}
                              </a>{' '}
                              <span className="muted">({source.locator})</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {correct && (
                      <p className="muted" style={{ margin: 0 }}>
                        Respuesta correcta: {q.options.find(o => o.id === q.correctOptionId)?.text}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
