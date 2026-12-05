-- SB-PLAN-1.0.0: execute in the Supabase SQL editor before deploying the Edge Function.
-- Separate tables: Esteban's sb_sessions/sb_tasks/sb_events remain unchanged.
create table if not exists public.sb_plan_sessions (
 id uuid primary key, token_hash text not null, label text not null unique,
 version text not null, is_test boolean not null default false,
 window_ms integer not null check(window_ms in (3000,120000)),
 status text not null default 'active' check(status in ('active','completed','abandoned')),
 current_task integer not null default 0 check(current_task between 0 and 5),
 consent_at timestamptz not null default now(),started_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),ended_at timestamptz
);
create table if not exists public.sb_plan_tasks (
 session_id uuid not null references public.sb_plan_sessions(id) on delete cascade,
 task_index integer not null check(task_index between 0 and 4),
 input jsonb not null default '{}'::jsonb, correct boolean not null default false,
 downloaded boolean not null default false, first_download_ms integer,
 generate_count integer not null default 0, download_count integer not null default 0,
 active_ms integer not null default 0 check(active_ms>=0),
 opened_at timestamptz,closed_at timestamptz,
 primary key(session_id,task_index)
);
create table if not exists public.sb_plan_events (
 id uuid primary key,session_id uuid not null,task_index integer not null,
 kind text not null check(kind in ('generate','download','heartbeat','hidden','visible','close','abandon')),
 elapsed_ms integer not null check(elapsed_ms>=0),
 payload jsonb not null default '{}'::jsonb,recorded_at timestamptz not null default now(),
 foreign key(session_id,task_index) references public.sb_plan_tasks(session_id,task_index)
);
create index if not exists sb_plan_events_time on public.sb_plan_events(session_id,recorded_at);
create index if not exists sb_plan_sessions_filter on public.sb_plan_sessions(version,is_test,started_at);
alter table public.sb_plan_sessions enable row level security;
alter table public.sb_plan_tasks enable row level security;
alter table public.sb_plan_events enable row level security;
revoke all on public.sb_plan_sessions,public.sb_plan_tasks,public.sb_plan_events from anon,authenticated;
grant select,insert,update,delete on public.sb_plan_sessions,public.sb_plan_tasks,public.sb_plan_events to service_role;
create or replace function public.sb_plan_begin(p_id uuid,p_hash text,p_label text,p_version text,p_test boolean,p_window integer)
returns void language plpgsql security invoker set search_path = '' as $$
begin
 insert into public.sb_plan_sessions(id,token_hash,label,version,is_test,window_ms)
 values(p_id,p_hash,p_label,p_version,p_test,p_window);
 insert into public.sb_plan_tasks(session_id,task_index,opened_at)
 select p_id,n,case when n=0 then now() else null end from generate_series(0,4) n;
end;$$;
create or replace function public.sb_plan_record(p_session uuid,p_event uuid,p_index integer,p_kind text,p_elapsed integer,p_input jsonb default '{}'::jsonb,p_correct boolean default false)
returns void language plpgsql security invoker set search_path = '' as $$
declare s public.sb_plan_sessions%rowtype;t public.sb_plan_tasks%rowtype; bounded integer; inserted integer;
begin
 select * into s from public.sb_plan_sessions where id=p_session for update;
 if not found or s.status<>'active' or s.current_task<>p_index then raise exception 'task_not_active';end if;
 select * into t from public.sb_plan_tasks where session_id=p_session and task_index=p_index for update;
 bounded:=least(s.window_ms,greatest(0,p_elapsed),greatest(0,floor(extract(epoch from(now()-t.opened_at))*1000)::integer));
 insert into public.sb_plan_events(id,session_id,task_index,kind,elapsed_ms,payload)
 values(p_event,p_session,p_index,p_kind,bounded,case when p_kind in ('generate','download') then p_input else '{}'::jsonb end)
 on conflict(id) do nothing;
 get diagnostics inserted=row_count;
 if inserted=0 then return;end if;
 update public.sb_plan_tasks set
 active_ms=greatest(active_ms,bounded),
 input=case when p_kind in ('generate','download') then p_input else input end,
 generate_count=generate_count+case when p_kind='generate' then 1 else 0 end,
 download_count=download_count+case when p_kind='download' then 1 else 0 end,
 downloaded=downloaded or p_kind='download',
 first_download_ms=case when p_kind='download' then coalesce(first_download_ms,bounded) else first_download_ms end,
 correct=case when p_kind='download' then correct or p_correct else correct end
 where session_id=p_session and task_index=p_index;
 update public.sb_plan_sessions set updated_at=now() where id=p_session;
end;$$;
create or replace function public.sb_plan_close(p_session uuid,p_index integer,p_elapsed integer)
returns void language plpgsql security invoker set search_path = '' as $$
declare s public.sb_plan_sessions%rowtype;t public.sb_plan_tasks%rowtype;
begin
 select * into s from public.sb_plan_sessions where id=p_session for update;
 if s.current_task>p_index then return;end if;
 if s.status<>'active' or s.current_task<>p_index then raise exception 'task_not_active';end if;
 select * into t from public.sb_plan_tasks where session_id=p_session and task_index=p_index for update;
 if p_elapsed<s.window_ms or now()<t.opened_at+make_interval(secs=>s.window_ms/1000.0) then raise exception 'window_not_finished';end if;
 update public.sb_plan_tasks set closed_at=now(),active_ms=s.window_ms where session_id=p_session and task_index=p_index;
 insert into public.sb_plan_events(id,session_id,task_index,kind,elapsed_ms) values(gen_random_uuid(),p_session,p_index,'close',s.window_ms);
 if p_index<4 then
   update public.sb_plan_tasks set opened_at=now() where session_id=p_session and task_index=p_index+1;
   update public.sb_plan_sessions set current_task=p_index+1,updated_at=now() where id=p_session;
 else
   update public.sb_plan_sessions set current_task=5,status='completed',ended_at=now(),updated_at=now() where id=p_session;
 end if;
end;$$;
create or replace function public.sb_plan_abandon(p_session uuid,p_elapsed integer)
returns void language plpgsql security invoker set search_path = '' as $$
declare s public.sb_plan_sessions%rowtype;t public.sb_plan_tasks%rowtype;bounded integer;
begin
 select * into s from public.sb_plan_sessions where id=p_session for update;
 if s.status<>'active' then return;end if;
 select * into t from public.sb_plan_tasks where session_id=p_session and task_index=s.current_task for update;
 bounded:=least(s.window_ms,greatest(0,p_elapsed),greatest(0,floor(extract(epoch from(now()-t.opened_at))*1000)::integer));
 update public.sb_plan_tasks set active_ms=greatest(active_ms,bounded) where session_id=p_session and task_index=s.current_task;
 insert into public.sb_plan_events(id,session_id,task_index,kind,elapsed_ms) values(gen_random_uuid(),p_session,s.current_task,'abandon',bounded);
 update public.sb_plan_sessions set status='abandoned',ended_at=now(),updated_at=now() where id=p_session;
end;$$;
revoke all on function public.sb_plan_begin(uuid,text,text,text,boolean,integer) from public,anon,authenticated;
revoke all on function public.sb_plan_record(uuid,uuid,integer,text,integer,jsonb,boolean) from public,anon,authenticated;
revoke all on function public.sb_plan_close(uuid,integer,integer) from public,anon,authenticated;
revoke all on function public.sb_plan_abandon(uuid,integer) from public,anon,authenticated;
grant execute on function public.sb_plan_begin(uuid,text,text,text,boolean,integer) to service_role;
grant execute on function public.sb_plan_record(uuid,uuid,integer,text,integer,jsonb,boolean) to service_role;
grant execute on function public.sb_plan_close(uuid,integer,integer) to service_role;
grant execute on function public.sb_plan_abandon(uuid,integer) to service_role;
