import { clearPracticeData } from './session';

const channel = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
  ? new BroadcastChannel('pv-clear-practice') : null;

// Other tabs must not write an old attempt back on the next answer or timeout.
export function watchPracticeDeletion(onClear: () => void) {
  const receive = (event: MessageEvent) => {
    if (event.data === 'cleared') {
      document.querySelector<HTMLDialogElement>('dialog.pv-confirm')?.close();
      onClear();
    }
  };
  channel?.addEventListener('message', receive);
  return () => channel?.removeEventListener('message', receive);
}

function confirmAction(title: string, message: string, label: string, action: () => boolean,
  destructive = false, configure?: () => void) {
  const dialog = document.createElement('dialog');
  dialog.className = 'pv-confirm';
  dialog.setAttribute('aria-labelledby', 'pv-confirm-title');
  dialog.setAttribute('aria-describedby', 'pv-confirm-copy');
  const heading = document.createElement('h2');
  heading.id = 'pv-confirm-title';
  heading.textContent = title;
  const text = document.createElement('p');
  text.id = 'pv-confirm-copy';
  text.textContent = message;
  const error = document.createElement('p');
  error.setAttribute('role','alert');
  const buttons = document.createElement('div');
  const add = (name: string, css: string, handle: () => void) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = css;
    button.textContent = name;
    button.onclick = handle;
    buttons.append(button);
    return button;
  };
  add('Cancelar', 'btn btn--secondary', () => dialog.close()).autofocus = true;
  add(label, destructive ? 'btn pv-destructive' : 'btn btn--primary', () => {
    if (action()) dialog.close();
    else error.textContent = 'No se pudo completar el borrado. Revisá los permisos de almacenamiento del navegador.';
  });
  if (configure) add('Cambiar configuración', 'btn btn--ghost', () => {
    dialog.close();
    configure();
  });
  dialog.append(heading, text, error, buttons);
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}

export function requestRestart(restart: () => void, configure?: () => void) {
  confirmAction('¿Reiniciar este test?',
    'Vas a volver a la primera pregunta con la misma configuración. Se descartan las respuestas y marcas de este intento. Conservás tu historial y los errores guardados.',
    'Reiniciar', () => { restart(); return true; }, false, configure);
}

export function requestDeletion(onClear: () => void) {
  confirmAction('¿Borrar los datos de todos los tests?',
    'Se eliminarán los intentos guardados, las marcas, el historial, las estadísticas y los errores de todas las categorías en este navegador. No se puede deshacer.',
    'Borrar todo', () => {
      if (!clearPracticeData().ok) return false;
      channel?.postMessage('cleared');
      onClear();
      return true;
    }, true);
}
