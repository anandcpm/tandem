-- Admin only. Verify the new account in Authentication > Users first.
insert into public.tandem_members(account,seat)
select 'NEW-USER-UUID'::uuid, greatest(2,coalesce(max(seat)+1,2))
from public.tandem_members;
