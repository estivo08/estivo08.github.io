export const VERSION='SB-PLAN-1.0.0';
export const CASES=[
  {subject:'Matemáticas',goal:'Resolver 5 ejercicios de ecuaciones lineales',materials:'Cuaderno y calculadora',duration:30},
  {subject:'Finanzas',goal:'Practicar interés compuesto con 3 ejemplos',materials:'Calculadora y apuntes',duration:45},
  {subject:'Programación',goal:'Resolver 2 ejercicios de funciones',materials:'Laptop y guía de ejercicios',duration:60},
  {subject:'Contabilidad',goal:'Registrar 4 operaciones en el libro diario',materials:'Cuaderno y catálogo de cuentas',duration:90},
  {subject:'Matemáticas',goal:'Repasar 6 problemas de derivadas',materials:'Formulario y cuaderno',duration:60}
];
export function distribute(total){const review=Math.round(total*.15),close=Math.round(total*.15);return {review,practice:total-review-close,close};}
export function buildPlan(input){const {review,practice,close}=distribute(Number(input.duration));return `PLAN DE ESTUDIO\nMateria: ${input.subject}\nMeta: ${input.goal}\nDuración: ${input.duration} minutos\n\n1. Repaso y dudas: ${review} min\n2. Práctica en conjunto: ${practice} min\n3. Revisar respuestas y comprobar la meta: ${close} min\n\nMateriales: ${input.materials||'Por definir'}\n\nAl terminar: ¿logramos la meta? Anoten qué quedó pendiente.`;}
export function evaluate(input,index,downloaded){const expected=CASES[index];const normalized=x=>String(x||'').trim().toLocaleLowerCase('es-MX').replace(/\s+/g,' ');const match=normalized(input.subject)===normalized(expected.subject)&&normalized(input.goal)===normalized(expected.goal)&&normalized(input.materials)===normalized(expected.materials)&&Number(input.duration)===expected.duration;return !!downloaded&&match;}
export function median(xs){if(!xs.length)return null;const a=[...xs].sort((x,y)=>x-y),n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2;}
export function metrics(session,tasks){const correct=tasks.filter(t=>t.correct===true).length,active=tasks.reduce((s,t)=>s+(t.active_ms||0),0);const finished=tasks.filter(t=>t.downloaded).length;const times=tasks.filter(t=>t.downloaded&&t.first_download_ms!==null).map(t=>t.first_download_ms);return {label:session.label,status:session.status,version:session.version,is_test:session.is_test,correct,total:CASES.length,downloaded:finished,incomplete:CASES.length-finished,active_ms:active,median_first_download_ms:median(times),timed_downloads:times.length,meets_criterion:session.status==='completed'&&active>=600000&&correct>=4};}
