-- StudyBuddy experimental version 1.0.0. Tables are accessible only by the backend.
create table public.sb_sessions (
  id uuid primary key,
  token_hash text not null,
  label text not null unique,
  version text not null,
  scenario_hash text not null,
  is_test boolean not null default false,
  window_ms integer not null check (window_ms in (3000,120000)),
  status text not null default 'active' check (status in ('active','completed','abandoned')),
  current_task integer not null default 0 check (current_task between 0 and 5),
  consent_at timestamptz not null default now(),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz
);
create table public.sb_tasks (
  session_id uuid not null references public.sb_sessions(id) on delete cascade,
  task_index integer not null check (task_index between 0 and 4),
  correct_answer text not null,
  answer_id text,
  first_answer_ms integer,
  answer_changes integer not null default 0,
  active_ms integer not null default 0 check (active_ms >= 0),
  opened_at timestamptz,
  closed_at timestamptz,
  primary key(session_id,task_index)
);
create table public.sb_events (
  id uuid primary key,
  session_id uuid not null references public.sb_sessions(id) on delete cascade,
  task_index integer not null,
  kind text not null check (kind in ('answer','filter','compare','heartbeat','hidden','visible','close','abandon')),
  elapsed_ms integer not null check (elapsed_ms >= 0),
  payload jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default now(),
  foreign key(session_id,task_index) references public.sb_tasks(session_id,task_index)
);
create index sb_events_session_time on public.sb_events(session_id,recorded_at);
create index sb_sessions_version_test on public.sb_sessions(version,is_test,started_at);
alter table public.sb_sessions enable row level security;
alter table public.sb_tasks enable row level security;
alter table public.sb_events enable row level security;
revoke all on public.sb_sessions,public.sb_tasks,public.sb_events from anon,authenticated;
grant select,insert,update,delete on public.sb_sessions,public.sb_tasks,public.sb_events to service_role;

create function public.sb_begin(p_id uuid,p_hash text,p_label text,p_version text,p_scenario_hash text,p_test boolean,p_window integer,p_answers jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.sb_sessions(id,token_hash,label,version,scenario_hash,is_test,window_ms)
  values(p_id,p_hash,p_label,p_version,p_scenario_hash,p_test,p_window);
  insert into public.sb_tasks(session_id,task_index,correct_answer,opened_at)
  select p_id,(x.ordinality-1)::integer,x.answer,case when x.ordinality=1 then now() else null end
  from jsonb_array_elements_text(p_answers) with ordinality as x(answer,ordinality);
end; $$;

create function public.sb_record(p_session uuid,p_event uuid,p_index integer,p_kind text,p_elapsed integer,p_payload jsonb,p_answer text default null)
returns void language plpgsql security invoker set search_path = '' as $$
declare s public.sb_sessions%rowtype; t public.sb_tasks%rowtype; bounded integer; inserted integer;
begin
  select * into s from public.sb_sessions where id=p_session for update;
  if s.status<>'active' or s.current_task<>p_index then raise exception 'task_not_active'; end if;
  select * into t from public.sb_tasks where session_id=p_session and task_index=p_index for update;
  bounded := least(s.window_ms,greatest(0,p_elapsed),greatest(0,floor(extract(epoch from(now()-t.opened_at))*1000)::integer));
  insert into public.sb_events(id,session_id,task_index,kind,elapsed_ms,payload)
  values(p_event,p_session,p_index,p_kind,bounded,p_payload) on conflict(id) do nothing;
  get diagnostics inserted = row_count;
  if inserted=0 then return; end if;
  update public.sb_tasks set active_ms=greatest(active_ms,bounded),
    answer_id=case when p_kind='answer' then p_answer else answer_id end,
    first_answer_ms=case when p_kind='answer' then coalesce(first_answer_ms,bounded) else first_answer_ms end,
    answer_changes=answer_changes+case when p_kind='answer' then 1 else 0 end
  where session_id=p_session and task_index=p_index;
  update public.sb_sessions set updated_at=now() where id=p_session;
end; $$;

create function public.sb_close(p_session uuid,p_index integer,p_elapsed integer)
returns void language plpgsql security invoker set search_path = '' as $$
declare s public.sb_sessions%rowtype; t public.sb_tasks%rowtype;
begin
  select * into s from public.sb_sessions where id=p_session for update;
  if s.current_task>p_index then return; end if;
  if s.status<>'active' or s.current_task<>p_index then raise exception 'task_not_active'; end if;
  select * into t from public.sb_tasks where session_id=p_session and task_index=p_index for update;
  if p_elapsed<s.window_ms or now()<t.opened_at+make_interval(secs=>s.window_ms/1000.0) then raise exception 'window_not_finished'; end if;
  update public.sb_tasks set closed_at=now(),active_ms=s.window_ms where session_id=p_session and task_index=p_index;
  insert into public.sb_events(id,session_id,task_index,kind,elapsed_ms) values(gen_random_uuid(),p_session,p_index,'close',s.window_ms);
  if p_index<4 then
    update public.sb_tasks set opened_at=now() where session_id=p_session and task_index=p_index+1;
    update public.sb_sessions set current_task=p_index+1,updated_at=now() where id=p_session;
  else
    update public.sb_sessions set current_task=5,status='completed',ended_at=now(),updated_at=now() where id=p_session;
  end if;
end; $$;

create function public.sb_abandon(p_session uuid,p_elapsed integer)
returns void language plpgsql security invoker set search_path = '' as $$
declare s public.sb_sessions%rowtype; t public.sb_tasks%rowtype; bounded integer;
begin
  select * into s from public.sb_sessions where id=p_session for update;
  if s.status<>'active' then return; end if;
  select * into t from public.sb_tasks where session_id=p_session and task_index=s.current_task for update;
  bounded:=least(s.window_ms,greatest(0,p_elapsed),greatest(0,floor(extract(epoch from(now()-t.opened_at))*1000)::integer));
  update public.sb_tasks set active_ms=greatest(active_ms,bounded) where session_id=p_session and task_index=s.current_task;
  insert into public.sb_events(id,session_id,task_index,kind,elapsed_ms) values(gen_random_uuid(),p_session,s.current_task,'abandon',bounded);
  update public.sb_sessions set status='abandoned',ended_at=now(),updated_at=now() where id=p_session;
end; $$;

revoke all on function public.sb_begin(uuid,text,text,text,text,boolean,integer,jsonb) from public,anon,authenticated;
revoke all on function public.sb_record(uuid,uuid,integer,text,integer,jsonb,text) from public,anon,authenticated;
revoke all on function public.sb_close(uuid,integer,integer) from public,anon,authenticated;
revoke all on function public.sb_abandon(uuid,integer) from public,anon,authenticated;
grant execute on function public.sb_begin(uuid,text,text,text,text,boolean,integer,jsonb) to service_role;
grant execute on function public.sb_record(uuid,uuid,integer,text,integer,jsonb,text) to service_role;
grant execute on function public.sb_close(uuid,integer,integer) to service_role;
grant execute on function public.sb_abandon(uuid,integer) to service_role;
