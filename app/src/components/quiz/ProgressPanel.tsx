import Readiness from './Readiness';
import { useEffect, useState } from 'react';
import { loadHistory, clearHistory } from '../../lib/session';
import type { PracticeHistoryEntry } from '../../types/content';
import type { ErrorQueueItem } from '../../lib/errorQueue';
import { practiceList, progress } from '../../lib/progress';
import { topicLabel } from '../../lib/topics';

export default function ProgressPanel({ items, start }: {
  items: ErrorQueueItem[];
  start: (ids:string[]) => void;
}) {
  const [history,setHistory] = useState<PracticeHistoryEntry[]>([]);
  const [bank,setBank] = useState('');
  const [topic,setTopic] = useState('');
  const [limit,setLimit] = useState(5);
  useEffect(() => {
    const result = loadHistory();
    if (result.ok) setHistory(result.value);
  }, []);
  const banks = new Map(history.map(h => [h.bankId,h.jurisdictionLabel]));
  for (const i of items) if (!banks.has(i.bankId)) banks.set(i.bankId,i.jurisdictionSlug);
  const entries = history.filter(h => !bank || bank === h.bankId);
  const { correct,total,weak,unanswered } = progress(entries);
  const topics = [...new Set(practiceList(items,bank).map(i => i.topic))];
  const selected = practiceList(items,bank,topic,limit);
  return <section className="card pv-dashboard" id="progreso">
    <h1>Mi progreso</h1>
    <p className="muted">Últimos 20 intentos en este navegador. El repaso de errores se guarda por separado.</p>
    {banks.size > 1 && <label>Test
      <select value={bank} onChange={e => {setBank(e.target.value);setTopic('')}}>
        <option value="">Todos los tests</option>
        {[...banks].map(([id,name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>}
    <Readiness entries={entries} bank={bank} />
    {total > 0 ? <>
      <p><strong>{Math.round(100*correct/total)}% de aciertos</strong> · {correct} de {total} preguntas · {unanswered} sin responder</p>
      <h2>Evolución por intento</h2>
      <div className="pv-bars">
        {entries.slice(0,6).reverse().map(h => <div key={h.attemptId} title={h.jurisdictionLabel}>
          <b>{h.percentage}%</b>
          <div><span style={{height:h.percentage+'%'}} /></div>
          <small>{new Date(h.finishedAt).toLocaleDateString('es-AR',{day:'numeric',month:'numeric'})}</small>
        </div>)}
      </div>
      <details>
        <summary>Historial completo ({entries.length})</summary>
        {entries.map(h => <p key={h.attemptId}>{new Date(h.finishedAt).toLocaleString('es-AR')} · {h.jurisdictionLabel} · {h.mode === 'simulacro' ? 'Simulacro' : h.mode === 'learn' ? 'Aprendizaje' : 'Práctica'} · {h.correctCount}/{h.questionCount}</p>)}
        <button type="button" onClick={() => {
          if (window.confirm('¿Borrar el historial de todos los tests? Tus errores pendientes se conservan.') && clearHistory().ok) {
            setHistory([]);setBank('');setTopic('');
          }
        }}>Borrar historial</button>
      </details>
      {weak.length > 0 && <><h2>Temas para reforzar</h2>
        <p className="muted">Por cantidad de errores en intentos con detalle por tema. Se excluyen las preguntas sin responder.</p>
        {weak.slice(0,3).map(row => {
          const pending = practiceList(items,row.bankId,row.topic);
          return <div className="pv-weak" key={row.bankId+row.topic}>
            <div><strong>{topicLabel(row.topic)}</strong><br/>{row.label} · Fallaste {row.wrong} de {row.answered}</div>
            {pending.length ? <button type="button" onClick={() => start(pending.map(i=>i.questionId))}>Repasar ({pending.length})</button> : <small>Sin pendientes</small>}
          </div>;
        })}
      </>}
    </> : <p>Completá un test para ver tu evolución.</p>}
    {items.length > 0 && <>
      <h2>Práctica personalizada</h2>
      <p className="muted">Primero aparecen las preguntas que más veces fallaste o dejaste en blanco.</p>
      <div className="pv-practice-filters">
        <label>Tema<select value={topic} onChange={e=>setTopic(e.target.value)}>
          <option value="">Todos los temas</option>
          {topics.map(t => <option key={t} value={t}>{topicLabel(t)}</option>)}
        </select></label>
        <label>Cantidad<select value={limit} onChange={e=>setLimit(Number(e.target.value))}>
          <option value="5">Hasta 5</option><option value="10">Hasta 10</option><option value="0">Todas</option>
        </select></label>
      </div>
      <button type="button" className="btn btn--primary" disabled={!selected.length}
        onClick={()=>start(selected.map(i=>i.questionId))}>Practicar ({selected.length})</button>
    </>}
  </section>;
}
