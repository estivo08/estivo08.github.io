export const VERSION='SB-PTP-2.0.0';
export const profiles=[{id:1,name:'Alex',initials:'AL',subject:'Matemáticas',mode:'Presencial',slots:[['Lunes','15:00','17:00'],['Miércoles','16:00','18:00']]},{id:2,name:'Mariana',initials:'MA',subject:'Finanzas',mode:'En línea',slots:[['Martes','17:00','19:00'],['Jueves','16:00','18:00']]},{id:3,name:'Diego',initials:'DI',subject:'Programación',mode:'En línea',slots:[['Lunes','18:00','20:00'],['Viernes','15:00','17:00']]},{id:4,name:'Sofía',initials:'SO',subject:'Contabilidad',mode:'Presencial',slots:[['Martes','15:00','17:00'],['Miércoles','17:00','19:00']]},{id:5,name:'Pablo',initials:'PA',subject:'Matemáticas',mode:'En línea',slots:[['Jueves','16:00','18:00'],['Viernes','16:00','18:00']]},{id:6,name:'Valeria',initials:'VA',subject:'Finanzas',mode:'Presencial',slots:[['Lunes','16:00','18:00'],['Miércoles','15:00','17:00']]}];
export const mins=t=>Number(t.split(':')[0])*60+Number(t.split(':')[1]);
export const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
export function compare(p,u){
 const valid=Number.isFinite(mins(u.start))&&Number.isFinite(mins(u.end))&&mins(u.end)>mins(u.start)&&[30,45,60,90].includes(Number(u.minimum));
 const slots=valid?p.slots.filter(s=>s[0]===u.day).map(s=>[Math.max(mins(s[1]),mins(u.start)),Math.min(mins(s[2]),mins(u.end))]).filter(s=>s[1]-s[0]>=Number(u.minimum)):[];
 const checks={materia:p.subject===u.subject,modalidad:p.mode===u.mode,dia:p.slots.some(s=>s[0]===u.day),duracion:slots.length>0};
 return{valid,checks,slots,compatible:valid&&Object.values(checks).every(Boolean)};
}
export function makePlan(v){
 const goal=v.goal.trim(),materials=v.materials.trim(),total=Number(v.duration);
 if(goal.length<8)throw Error('Escribe una meta concreta de al menos ocho caracteres, por ejemplo Resolver cinco ejercicios.');
 if(materials.length<3)throw Error('Indica los materiales que necesitas.');
 if(!['Matemáticas','Finanzas','Programación','Contabilidad'].includes(v.subject)||![30,45,60,90].includes(total))throw Error('Revisa la materia y la duración.');
 const review=Math.round(total*.15),close=Math.round(total*.15),practice=total-review-close;
 return{subject:v.subject,goal,materials,total,review,practice,close,text:`PLAN DE ESTUDIO\nMateria: ${v.subject}\nMeta: ${goal}\nDuración: ${total} minutos\nMateriales: ${materials}\n\nRepaso: ${review} min\nPráctica: ${practice} min\nRevisión: ${close} min\nTotal verificado: ${review+practice+close} min\n\nAl terminar, comprueben si alcanzaron la meta.`};
}
