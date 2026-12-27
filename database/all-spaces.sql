-- Apply once after setup.sql. Original rows are all shared.
begin;
alter table public.tandem_tasks
  add column space integer not null default 1 check (space in (0,1,2)),
  add column owner_id uuid default auth.uid(),
  add column sample boolean not null default false,
  add constraint private_owner check (space=1 or owner_id is not null);
grant insert(space,sample),update(space,sample) on public.tandem_tasks to authenticated;

-- The original household policy still requires membership for every operation.
create policy task_visibility on public.tandem_tasks as restrictive for all to authenticated
  using (space=1 or owner_id=(select auth.uid()))
  with check (space=1 or owner_id=(select auth.uid()));
create or replace function public.tandem_revision() returns trigger language plpgsql set search_path='' as $$
begin
  if old.space=1 and new.space<>1 then raise exception 'Shared tasks must stay shared'; end if;
  if not old.sample and new.sample then raise exception 'Cannot mark an existing task as a sample'; end if;
  new.revision := old.revision + 1;
  return new;
end;
$$;

-- Separate permanent markers prevent reseeding after the last sample is deleted.
create table public.tandem_starts (scope text primary key);
alter table public.tandem_starts enable row level security;
revoke all on public.tandem_starts from public,anon,authenticated;
grant select,insert on public.tandem_starts to authenticated;
create policy own_start on public.tandem_starts to authenticated
  using (scope in ('shared',auth.uid()::text) and exists(select from public.tandem_members))
  with check (scope in ('shared',auth.uid()::text) and exists(select from public.tandem_members));

create function public.tandem_start(examples jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare bucket text;
begin
  foreach bucket in array array['shared',auth.uid()::text] loop
    insert into public.tandem_starts values(bucket) on conflict do nothing;
    if found then
      insert into public.tandem_tasks(id,title,note,date,who,done,star,space,sample)
        select gen_random_uuid(),x.title,'',x.date,x.who,x.done,x.star,x.space,true
        from jsonb_to_recordset(examples) x(title text,date date,who int,done boolean,star boolean,space int)
        where (x.space=1)=(bucket='shared');
    end if;
  end loop;
end;
$$;
revoke all on function public.tandem_start(jsonb) from public,anon;
grant execute on function public.tandem_start(jsonb) to authenticated;
commit;
