import test from 'node:test';
import assert from 'node:assert/strict';
import {CASES,distribute,buildPlan,evaluate,metrics} from '../domain.mjs';
test('five cases have valid durations and unambiguous fields',()=>{assert.equal(CASES.length,5);for(const c of CASES){assert.ok(c.goal&&c.materials&&c.subject);assert.ok([30,45,60,90].includes(c.duration));}});
test('distributions sum to full session',()=>{for(const n of [30,45,60,90])assert.equal(Object.values(distribute(n)).reduce((a,b)=>a+b,0),n);});
test('valid downloaded plans count, partial plans do not',()=>{for(let i=0;i<5;i++){assert.equal(evaluate(CASES[i],i,true),true);assert.equal(evaluate(CASES[i],i,false),false);assert.equal(evaluate({...CASES[i],duration:30===CASES[i].duration?45:30},i,true),false);}});
test('plan includes all required inputs',()=>{const t=buildPlan(CASES[0]);for(const x of ['Matemáticas','Resolver 5 ejercicios','Cuaderno y calculadora','30 minutos'])assert.ok(t.includes(x));});
test('criterion excludes incomplete sessions',()=>{const session={label:'T',status:'completed',version:'SB-PLAN-1.0.0',is_test:false};const rows=Array.from({length:5},(_,i)=>({correct:i<4,downloaded:i<4,active_ms:120000,first_download_ms:23000}));assert.equal(metrics(session,rows).meets_criterion,true);assert.equal(metrics({...session,status:'active'},rows).meets_criterion,false);});
