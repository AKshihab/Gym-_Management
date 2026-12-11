-- Fixes from the pre-launch review.

-- A trainer counts as staff only while their trainer record is active. Marking a trainer
-- Inactive or On leave removes every staff permission (RLS and RPCs both go through auth_role).
create or replace function public.auth_role() returns public.app_role
language sql stable security definer set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and (
      p.role <> 'trainer'
      or exists (select 1 from public.trainers t where t.user_id = p.id and t.status = 'active')
    )
$$;

-- A member's photo must live in that member's own storage folder. Without this, a member could
-- point photo_path at another member's photo, and replacing or deleting their own photo with
-- admin rights would then delete the other member's file.
alter table public.members
  add constraint members_photo_in_own_folder
  check (photo_path is null or photo_path like id::text || '/%');
