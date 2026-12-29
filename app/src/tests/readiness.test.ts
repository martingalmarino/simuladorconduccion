import { describe, expect, it } from 'vitest';
import { readiness } from '../lib/readiness';
import { recallCue } from '../lib/lesson';
import type { PracticeHistoryEntry } from '../types/content';

const exam = { profile:'pba', minimum:30, passed:true, failedEliminatory:0,
  eliminatoryRule:'all_must_be_correct' as const, timedOut:false, timeLimit:7200 };
const h: PracticeHistoryEntry = {
  bankId:'pba',jurisdictionLabel:'PBA',attemptId:'a',correctCount:39,questionCount:40,
  mode:'simulacro',percentage:98,unansweredCount:0,finishedAt:'2026-12-29',exam,
};
const b = {...h, attemptId:'b'};
const c = {...h, attemptId:'c'};

describe('Preparación por simulacro',()=>{
  it('excluye prácticas, otros bancos e historial sin criterio',()=>{
    expect(readiness([{...h,mode:'learn'}, {...b,bankId:'otro'}, {...c,exam:undefined}],'pba')).toBeNull();
  });
  it('necesita tres aprobaciones, no alcanza una sola',()=>{
    expect(readiness([h],'pba')?.state).toBe('Evaluación inicial');
    expect(readiness([h,b,c],'pba')?.state).toBe('Preparación sostenida');
  });
  it('respeta la eliminatoria aunque supere el mínimo',()=>{
    const r=readiness([{...h,exam:{...exam,passed:false,failedEliminatory:1}},b,c],'pba');
    expect(r?.passed).toBe(2);
    expect(r?.state).toBe('Conviene reforzar');
    expect(r?.next).toContain('eliminatorias');
  });
  it('separa aprobación de cumplimiento de tiempo y completitud',()=>{
    const r=readiness([{...h,exam:{...exam,timedOut:true}},{...b,unansweredCount:1},c],'pba');
    expect(r).toMatchObject({passed:3,solid:1,state:'En progreso'});
  });
  it('reinicia la serie al cambiar el formato',()=>{
    expect(readiness([h,{...b,exam:{...exam,minimum:31}},c],'pba')?.recent).toEqual([h]);
  });
  it('usa los tres más recientes y calcula el faltante en aciertos',()=>{
    const r=readiness([{...h,correctCount:29,exam:{...exam,passed:false}},b,c,h],'pba');
    expect(r?.recent).toHaveLength(3);
    expect(r?.next).toContain('1 acierto.');
  });
  it('adapta la pista de PARE al error elegido',()=>{
    expect(recallCue('senales-001','senales','Solo reducir la velocidad')).toContain('movimiento');
    expect(recallCue('senales-001','senales','Seguir si no viene nadie')).toContain('vacío');
  });
});
