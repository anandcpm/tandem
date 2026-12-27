-- Run once in a new, dedicated Supabase project.
begin;
create table public.tandem_members (
  account uuid primary key references auth.users(id) on delete cascade,
  seat integer unique not null check (seat in (0,1))
);
create table public.tandem_tasks (
  id uuid primary key,
  title text not null check (length(trim(title)) between 1 and 200),
  note text not null check (length(note)<=4000),
  date date,
  who integer not null check (who between 0 and 2),
  done boolean not null,
  star boolean not null,
  revision integer not null default 1
);
alter table public.tandem_members enable row level security;
alter table public.tandem_tasks enable row level security;
revoke all on public.tandem_members, public.tandem_tasks from public, anon, authenticated;
grant select on public.tandem_members to authenticated;
grant select, delete, insert(id,title,note,date,who,done,star), update(title,note,date,who,done,star)
  on public.tandem_tasks to authenticated;
create policy own_membership on public.tandem_members for select to authenticated
  using (account = (select auth.uid()));
create policy household on public.tandem_tasks for all to authenticated
  using (exists (select 1 from public.tandem_members where account = (select auth.uid())))
  with check (exists (select 1 from public.tandem_members where account = (select auth.uid())));
create function public.tandem_revision() returns trigger language plpgsql set search_path='' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;
create trigger bump_revision before update on public.tandem_tasks
  for each row execute function public.tandem_revision();
commit;
