import { expect, it, vi, afterEach } from 'vitest';
import { clearPracticeData } from '../lib/session';

afterEach(() => vi.unstubAllGlobals());

it('borra solo los datos de práctica, incluidas las versiones anteriores', () => {
  const keys = ['tdc.session.v3.caba','tdc.session.v3.senales','tdc.session.v2.argentina',
    'tdc.session.v1.santa-fe','tdc.errorQueue','tdc.errorQueue.v1','tdc.history.v1',
    'tdc.preferences','cookie-consent'];
  vi.stubGlobal('window', { localStorage: {
    get length() { return keys.length; },
    key: (i:number) => keys[i],
    removeItem: (key:string) => { if (keys.includes(key)) keys.splice(keys.indexOf(key),1); },
  }});
  expect(clearPracticeData().ok).toBe(true);
  expect(keys).toEqual(['tdc.preferences','cookie-consent']);
});

it('informa cuando el navegador impide borrar', () => {
  vi.stubGlobal('window',{ get localStorage() { throw new Error('storage blocked'); }});
  expect(clearPracticeData().ok).toBe(false);
});
