import {VERSION,CASES,evaluate,metrics} from './domain.mjs';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type, apikey, x-session-id, x-session-token','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
const base=Deno.env.get('SUPABASE_URL')!;
const secret=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function db(path:string,method='GET',body?:unknown){
 if(!secret)throw new Error('server_not_configured');
 const headers:Record<string,string>={apikey:secret,'Content-Type':'application/json'};
 if(secret.startsWith('ey'))headers.Authorization=`Bearer ${secret}`;
 const r=await fetch(`${base}/rest/v1/${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok){const t=await r.text();for(const code of ['window_not_finished','task_not_active'])if(t.includes(code))throw new Error(code);throw new Error('database_unavailable');}
 const t=await r.text();return t?JSON.parse(t):null;
}
async function authenticate(req:Request){const id=req.headers.get('x-session-id')||'',token=req.headers.get('x-session-token')||'';if(!uuid.test(id)||token.length<60)throw new Error('unauthorized');const s=await db(`sb_plan_sessions?id=eq.${id}&token_hash=eq.${await hash(token)}&select=*`);if(!s?.length)throw new Error('unauthorized');return s[0];}
async function state(s:any){const tasks=await db(`sb_plan_tasks?session_id=eq.${s.id}&select=*&order=task_index`);const t=tasks.find((t:any)=>t.task_index===s.current_task);return{session:{id:s.id,label:s.label,status:s.status,is_test:s.is_test,version:s.version,window_ms:s.window_ms,current_task:s.current_task},current:s.status==='active'?{index:s.current_task,...CASES[s.current_task],active_ms:t.active_ms,input:t.input,downloaded:t.downloaded}:null};}
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 try{
  const route=new URL(req.url).pathname.split('/').pop();
  if(route==='health'&&req.method==='GET')return reply({ok:true,version:VERSION});
  if(route==='start'&&req.method==='POST'){
    const b=await req.json();if(b.consent!==true)return reply({error:'consent_required'},400);
    const id=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID();
    await db('rpc/sb_plan_begin','POST',{p_id:id,p_hash:await hash(token),p_label:'PLAN-'+id.slice(0,8).toUpperCase(),p_version:VERSION,p_test:b.is_test===true,p_window:b.is_test===true?3000:120000});
    const s=await db(`sb_plan_sessions?id=eq.${id}&select=*`);return reply({...await state(s[0]),token},201);
  }
  const s=await authenticate(req);
  if(route==='state'&&req.method==='GET')return reply(await state(s));
  if(route==='report'&&req.method==='GET'){
    const tasks=await db(`sb_plan_tasks?session_id=eq.${s.id}&select=task_index,input,correct,downloaded,first_download_ms,generate_count,download_count,active_ms,closed_at&order=task_index`);
    return reply({summary:metrics(s,tasks),tasks:tasks.map((t:any)=>({index:t.task_index,subject:CASES[t.task_index].subject,correct:t.correct,downloaded:t.downloaded,first_download_ms:t.first_download_ms,generate_count:t.generate_count,download_count:t.download_count,active_ms:t.active_ms,closed_at:t.closed_at})),updated_at:new Date().toISOString()});
  }
  if(route==='comparison'&&req.method==='GET'){
    if(s.status==='active')return reply({error:'session_not_finished'},403);
    const sessions=await db(`sb_plan_sessions?version=eq.${VERSION}&is_test=eq.false&select=id,label,status,version,is_test,started_at,ended_at&order=started_at.asc&limit=500`);
    const ids=sessions.map((x:any)=>x.id);const tasks=ids.length?await db(`sb_plan_tasks?session_id=in.(${ids.join(',')})&select=session_id,correct,downloaded,first_download_ms,active_ms&limit=2500`):[];
    return reply({version:VERSION,sessions:sessions.map((x:any)=>metrics(x,tasks.filter((t:any)=>t.session_id===x.id))),updated_at:new Date().toISOString()});
  }
  if(req.method!=='POST')return reply({error:'not_found'},404);
  if(Number(req.headers.get('content-length')||0)>16000)return reply({error:'payload_too_large'},413);
  const b=await req.json();const elapsed=Math.max(0,Math.floor(Number(b.elapsed_ms)||0));
  if(route==='event'){
   if(!uuid.test(b.id)||!['generate','download','heartbeat','hidden','visible'].includes(b.kind)||b.index!==s.current_task)return reply({error:'invalid_event'},400);
   let input:any={};let correct=false;
   if(b.kind==='generate'||b.kind==='download'){
     input={subject:String(b.input?.subject||'').slice(0,80),goal:String(b.input?.goal||'').trim().slice(0,180),materials:String(b.input?.materials||'').trim().slice(0,180),duration:Number(b.input?.duration)};
     if(!input.goal||!Number.isFinite(input.duration)||![30,45,60,90].includes(input.duration))return reply({error:'invalid_plan'},400);
     correct=evaluate(input,b.index,b.kind==='download');
   }
   await db('rpc/sb_plan_record','POST',{p_session:s.id,p_event:b.id,p_index:b.index,p_kind:b.kind,p_elapsed:elapsed,p_input:input,p_correct:correct});return reply({saved:true});
  }
  if(route==='close'){
    if(!Number.isInteger(b.index)||b.index<0||b.index>4)return reply({error:'invalid_task'},400);
    await db('rpc/sb_plan_close','POST',{p_session:s.id,p_index:b.index,p_elapsed:elapsed});const x=await db(`sb_plan_sessions?id=eq.${s.id}&select=*`);return reply(await state(x[0]));
  }
  if(route==='abandon'){await db('rpc/sb_plan_abandon','POST',{p_session:s.id,p_elapsed:elapsed});return reply({saved:true});}
  return reply({error:'not_found'},404);
 }catch(e){const code=e instanceof Error?e.message:'request_failed';return reply({error:code},code==='unauthorized'?401:['window_not_finished','task_not_active'].includes(code)?409:503);}
});
