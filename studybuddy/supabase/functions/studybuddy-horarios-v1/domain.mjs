export const VERSION='SB-HORARIOS-1.0.0';
export const SCENARIOS=[
 {subject:'Matemáticas',mode:'Presencial',day:'Lunes',start:'15:00',end:'17:00',minimum:60,candidates:[
  {id:'a',name:'Alex',subject:'Matemáticas',mode:'Presencial',day:'Lunes',start:'15:30',end:'16:30'},
  {id:'b',name:'María',subject:'Finanzas',mode:'Presencial',day:'Lunes',start:'15:00',end:'17:00'},
  {id:'c',name:'Carlos',subject:'Matemáticas',mode:'En línea',day:'Lunes',start:'15:00',end:'17:00'},
  {id:'d',name:'Dana',subject:'Matemáticas',mode:'Presencial',day:'Lunes',start:'16:45',end:'17:15'}]},
 {subject:'Finanzas',mode:'En línea',day:'Martes',start:'17:00',end:'18:30',minimum:45,candidates:[
  {id:'a',name:'Bruno',subject:'Finanzas',mode:'En línea',day:'Jueves',start:'17:00',end:'19:00'},
  {id:'b',name:'Camila',subject:'Finanzas',mode:'En línea',day:'Martes',start:'16:00',end:'17:30'},
  {id:'c',name:'Irene',subject:'Finanzas',mode:'En línea',day:'Martes',start:'17:45',end:'19:00'},
  {id:'d',name:'Luis',subject:'Finanzas',mode:'Presencial',day:'Martes',start:'17:00',end:'18:30'}]},
 {subject:'Programación',mode:'Presencial',day:'Miércoles',start:'16:00',end:'17:00',minimum:30,candidates:[
  {id:'a',name:'Diego',subject:'Programación',mode:'Presencial',day:'Miércoles',start:'17:00',end:'18:00'},
  {id:'b',name:'Elena',subject:'Programación',mode:'Presencial',day:'Miércoles',start:'15:00',end:'16:15'},
  {id:'c',name:'Fernanda',subject:'Programación',mode:'En línea',day:'Miércoles',start:'16:00',end:'17:00'},
  {id:'d',name:'Gabriel',subject:'Contabilidad',mode:'Presencial',day:'Miércoles',start:'16:00',end:'17:00'}]},
 {subject:'Contabilidad',mode:'Presencial',day:'Jueves',start:'14:00',end:'16:00',minimum:60,candidates:[
  {id:'a',name:'Hugo',subject:'Contabilidad',mode:'Presencial',day:'Jueves',start:'13:00',end:'14:30'},
  {id:'b',name:'Renata',subject:'Contabilidad',mode:'Presencial',day:'Jueves',start:'15:00',end:'16:00'},
  {id:'c',name:'Jimena',subject:'Contabilidad',mode:'En línea',day:'Jueves',start:'14:00',end:'16:00'},
  {id:'d',name:'Jorge',subject:'Contabilidad',mode:'Presencial',day:'Viernes',start:'14:00',end:'16:00'}]},
 {subject:'Matemáticas',mode:'En línea',day:'Viernes',start:'18:00',end:'20:00',minimum:90,candidates:[
  {id:'a',name:'Lucía',subject:'Matemáticas',mode:'En línea',day:'Viernes',start:'19:00',end:'20:00'},
  {id:'b',name:'Nicolás',subject:'Matemáticas',mode:'Presencial',day:'Viernes',start:'18:00',end:'20:00'},
  {id:'c',name:'Paula',subject:'Matemáticas',mode:'En línea',day:'Viernes',start:'16:00',end:'18:00'},
  {id:'d',name:'Mateo',subject:'Matemáticas',mode:'En línea',day:'Viernes',start:'18:30',end:'20:00'}]}
];
export const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
export const clock=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
export function overlap(task,c){if(task.day!==c.day)return null;const start=Math.max(minutes(task.start),minutes(c.start)),end=Math.min(minutes(task.end),minutes(c.end));return end>start?{start:clock(start),end:clock(end),minutes:end-start}:null;}
export function expected(task){const candidates=task.candidates.filter(c=>c.subject===task.subject&&c.mode===task.mode&&(overlap(task,c)?.minutes??0)>=task.minimum);if(candidates.length>1)throw new Error('Scenario must have one correct answer at most');return candidates[0]?.id??'none';}
export function median(values){if(!values.length)return null;const s=[...values].sort((a,b)=>a-b);return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2;}
export function metrics(session,tasks){const answers=tasks.filter(t=>t.answer_id!==null),correct=tasks.filter(t=>t.answer_id!==null&&t.answer_id===t.correct_answer).length,active=tasks.reduce((n,t)=>n+t.active_ms,0);return{label:session.label,status:session.status,version:session.version,is_test:session.is_test,started_at:session.started_at,ended_at:session.ended_at,correct,total:5,accuracy_pct:correct*20,answered:answers.length,incomplete:5-answers.length,active_ms:active,median_first_answer_ms:median(answers.map(t=>t.first_answer_ms).filter(n=>n!==null)),timed_answers:answers.filter(t=>t.first_answer_ms!==null).length,answer_submissions:tasks.reduce((n,t)=>n+t.answer_changes,0),meets_criterion:session.status==='completed'&&active>=600000&&correct>=4};}
