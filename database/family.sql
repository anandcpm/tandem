-- Run once after all-spaces.sql, before adding any new household members.
begin;
alter table public.tandem_members drop constraint tandem_members_seat_check,
  add constraint positive_seat check (seat>=0),
  add column display_name text check (length(trim(display_name)) between 1 and 60);
grant update(display_name) on public.tandem_members to authenticated;
create policy own_name on public.tandem_members for update to authenticated
  using (account=auth.uid()) with check (account=auth.uid());

create function public.tandem_directory()
returns table(account uuid,label text,display_name text)
language sql stable security definer set search_path='' as $$
  select m.account,coalesce(m.display_name,u.email,'Family member'),m.display_name
  from public.tandem_members m join auth.users u on u.id=m.account
  where exists(select from public.tandem_members me where me.account=auth.uid())
  order by m.seat
$$;
revoke all on function public.tandem_directory() from public,anon;
grant execute on function public.tandem_directory() to authenticated;

alter table public.tandem_tasks add column assignees uuid[] not null default '{}';
-- Legacy 2 meant the original pair, never future members.
update public.tandem_tasks t set assignees=array(
  select account from public.tandem_members where seat in (0,1) and (t.who=2 or seat=t.who)
) where space=1;
alter policy task_visibility on public.tandem_tasks
 using (case when space=1 then (select auth.uid())=any(assignees) else owner_id=(select auth.uid()) end)
 with check (case when space=1 then (select auth.uid())=any(assignees) else owner_id=(select auth.uid()) end);

-- Support original clients without letting them change a multi-person assignment.
create function public.tandem_legacy_assign() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  if new.space=1 and (cardinality(new.assignees)=0 or
     (tg_op='UPDATE' and old.who<>new.who and old.assignees=new.assignees)) then
    if tg_op='UPDATE' and exists(select from public.tandem_members where seat>1 and account=any(old.assignees)) then
      raise exception 'Refresh Tandem to edit this assignment';
    end if;
    new.assignees:=array(select account from public.tandem_members
      where seat in (0,1) and (new.who=2 or seat=new.who));
  end if;
  return new;
end $$;
revoke all on function public.tandem_legacy_assign() from public,anon,authenticated;
create trigger legacy_assign before insert or update on public.tandem_tasks
  for each row execute function public.tandem_legacy_assign();

-- A caller can hand off a task without retaining read access. Never return task data.
create function public.tandem_share(task_id uuid,expected integer,fields jsonb,recipients uuid[])
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); legacy integer; keep_sample boolean;
begin
  if not exists(select from public.tandem_members where account=actor)
    or coalesce(cardinality(recipients),0)=0
    or (select count(*) from public.tandem_members where account=any(recipients))<>cardinality(recipients)
    then raise exception 'Select valid household members'; end if;
  select case when count(*)=1 and min(seat)<2 then min(seat) else 2 end into legacy
    from public.tandem_members where account=any(recipients);
  keep_sample:=coalesce((fields->>'sample')::boolean,false);
  if expected is null then
    insert into public.tandem_tasks(id,owner_id,title,note,date,done,star,space,who,assignees,sample)
    values(task_id,actor,fields->>'title',fields->>'note',(fields->>'date')::date,
      (fields->>'done')::boolean,(fields->>'star')::boolean,1,legacy,recipients,false);
  else
    update public.tandem_tasks set title=fields->>'title',note=fields->>'note',date=(fields->>'date')::date,
      done=(fields->>'done')::boolean,star=(fields->>'star')::boolean,
      space=1,who=legacy,assignees=recipients,sample=keep_sample
    where id=task_id and revision=expected
      and (case when space=1 then actor=any(assignees) else owner_id=actor end);
  end if;
  return found;
end $$;
revoke all on function public.tandem_share(uuid,integer,jsonb,uuid[]) from public,anon;
grant execute on function public.tandem_share(uuid,integer,jsonb,uuid[]) to authenticated;
commit;
