import {VERSION,SCENARIOS,expected,metrics} from './domain.mjs';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type, apikey, x-session-id, x-session-token','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
const URL_BASE=Deno.env.get('SUPABASE_URL')!;
const secret=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function db(path:string,method='GET',body?:unknown){
 const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
 if(secret?.startsWith('ey'))headers.Authorization=`Bearer ${secret}`;
 const r=await fetch(`${URL_BASE}/rest/v1/${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok){const text=await r.text();if(text.includes('window_not_finished'))throw new Error('window_not_finished');if(text.includes('task_not_active'))throw new Error('task_not_active');throw new Error('database_unavailable');}
 const text=await r.text();return text?JSON.parse(text):null;
}
async function authenticate(req:Request){const id=req.headers.get('x-session-id')||'',token=req.headers.get('x-session-token')||'';if(!uuid.test(id)||token.length<60)throw new Error('unauthorized');const rows=await db(`sb_sessions?id=eq.${id}&token_hash=eq.${await hash(token)}&select=*`);if(!rows?.length)throw new Error('unauthorized');return rows[0];}
async function state(session:any){const tasks=await db(`sb_tasks?session_id=eq.${session.id}&select=*&order=task_index`);const current=tasks.find((t:any)=>t.task_index===session.current_task);return{session:{id:session.id,label:session.label,version:session.version,scenario_hash:session.scenario_hash,is_test:session.is_test,status:session.status,window_ms:session.window_ms,current_task:session.current_task},current:session.status==='active'?{...SCENARIOS[session.current_task],index:session.current_task,active_ms:current.active_ms,answer_id:current.answer_id}:null};}
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 try{
  const route=new URL(req.url).pathname.split('/').pop();
  if(route==='health'&&req.method==='GET')return reply({ok:true,version:VERSION,scenario_hash:await hash(JSON.stringify(SCENARIOS))});
  if(route==='start'&&req.method==='POST'){
   const body=await req.json();if(body.consent!==true)return reply({error:'consent_required'},400);
   const id=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID();
   await db('rpc/sb_begin','POST',{p_id:id,p_hash:await hash(token),p_label:'SB-'+id.slice(0,8).toUpperCase(),p_version:VERSION,p_scenario_hash:await hash(JSON.stringify(SCENARIOS)),p_test:body.is_test===true,p_window:body.is_test===true?3000:120000,p_answers:SCENARIOS.map(expected)});
   const sessions=await db(`sb_sessions?id=eq.${id}&select=*`);return reply({...await state(sessions[0]),token},201);
  }
  const session=route!=='health'?await authenticate(req):null;
  if(route==='comparison'&&req.method==='GET'){
   if(session.status==='active')return reply({error:'session_not_finished'},403);
   const sessions=await db(`sb_sessions?version=eq.${VERSION}&is_test=eq.false&select=id,label,version,is_test,status,started_at,ended_at&order=started_at.asc&limit=1000`);
   const ids=sessions.map((s:any)=>s.id);const tasks=ids.length?await db(`sb_tasks?session_id=in.(${ids.join(',')})&select=session_id,correct_answer,answer_id,first_answer_ms,answer_changes,active_ms&limit=5000`):[];
   const rows=sessions.map((s:any)=>metrics(s,tasks.filter((t:any)=>t.session_id===s.id)));return reply({version:VERSION,sessions:rows,updated_at:new Date().toISOString(),limit:1000});
  }
  if(route==='state'&&req.method==='GET')return reply(await state(session));
  if(route==='report'&&req.method==='GET'){
   const tasks=await db(`sb_tasks?session_id=eq.${session.id}&select=*&order=task_index`);
   return reply({summary:metrics(session,tasks),scenario_hash:session.scenario_hash,tasks:tasks.map((t:any)=>({index:t.task_index,answer_id:t.answer_id,first_answer_ms:t.first_answer_ms,answer_changes:t.answer_changes,active_ms:t.active_ms,closed_at:t.closed_at,...(session.status!=='active'?{correct:t.answer_id===t.correct_answer,correct_answer:t.correct_answer}:{})}))});
  }
  if(req.method!=='POST')return reply({error:'not_found'},404);
  if(Number(req.headers.get('content-length')||0)>16000)return reply({error:'payload_too_large'},413);
  const b=await req.json(),elapsed=Math.max(0,Math.floor(Number(b.elapsed_ms)||0));
  if(route==='event'){
   if(!uuid.test(b.id)||!['answer','filter','compare','heartbeat','hidden','visible'].includes(b.kind)||b.index!==session.current_task)return reply({error:'invalid_event'},400);
   const scenario=SCENARIOS[b.index];let payload={};let answer=null;
   if(b.kind==='answer'){if(!['none',...scenario.candidates.map((c:any)=>c.id)].includes(b.answer_id))return reply({error:'invalid_answer'},400);answer=b.answer_id;payload={answer_id:answer};}
   if(b.kind==='compare'){if(!scenario.candidates.some((c:any)=>c.id===b.candidate_id))return reply({error:'invalid_candidate'},400);payload={candidate_id:b.candidate_id};}
   if(b.kind==='filter'){payload={subject:String(b.subject||'').slice(0,30),mode:String(b.mode||'').slice(0,30)};}
   await db('rpc/sb_record','POST',{p_session:session.id,p_event:b.id,p_index:b.index,p_kind:b.kind,p_elapsed:elapsed,p_payload:payload,p_answer:answer});return reply({saved:true});
  }
  if(route==='close'){
   if(!Number.isInteger(b.index)||b.index<0||b.index>4)return reply({error:'invalid_task'},400);
   await db('rpc/sb_close','POST',{p_session:session.id,p_index:b.index,p_elapsed:elapsed});const s=await db(`sb_sessions?id=eq.${session.id}&select=*`);return reply(await state(s[0]));
  }
  if(route==='abandon'){await db('rpc/sb_abandon','POST',{p_session:session.id,p_elapsed:elapsed});return reply({saved:true});}
  return reply({error:'not_found'},404);
 }catch(error){const msg=error instanceof Error?error.message:'request_failed';return reply({error:msg},msg==='unauthorized'?401:['window_not_finished','task_not_active'].includes(msg)?409:503);}
});
