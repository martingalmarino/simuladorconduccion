import { requestDeletion, requestRestart } from '../../lib/practiceActions';

export default function PracticeActions({ restart, configure, finished, onClear }: {
  restart?: () => void;
  configure?: () => void;
  finished?: boolean;
  onClear: () => void;
}) {
  return <div className="pv-actions">
    {restart && <button type="button" className="pv-restart"
      onClick={() => finished ? restart() : requestRestart(restart, configure)}>
      <span aria-hidden="true">↻</span> Reiniciar
    </button>}
    <button type="button" className="pv-delete" onClick={() => requestDeletion(onClear)}>
      Borrar datos
    </button>
  </div>;
}
