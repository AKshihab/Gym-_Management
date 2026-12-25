-- Member search that forgives spacing and punctuation.
--
-- Staff type "akshihab" for a member saved as "Ak_ shihab", or part of an
-- email, phone or member ID. search_key is a PostgREST computed column on
-- member_overview: lower-cased name, email, phone and member code with
-- spaces and common punctuation removed, joined by "|". The app strips "|"
-- from what staff type, so one search never runs across two fields.
--
-- A function, not a stored generated column, because
-- members_self_update_guard compares whole rows: a generated column would
-- change with the phone and block members from editing their contact details.
-- Keep the character list in step with memberSearchTerm in
-- src/lib/domain/member-search.ts.

create function public.search_key(m public.member_overview) returns text
language sql immutable set search_path = ''
as $$
  select lower(regexp_replace(coalesce(m.full_name, ''), '[[:space:]_.,@+()''"/|#:;!?%*\\-]', '', 'g'))
    || '|' || lower(regexp_replace(coalesce(m.email, ''), '[[:space:]_.,@+()''"/|#:;!?%*\\-]', '', 'g'))
    || '|' || regexp_replace(coalesce(m.phone, ''), '[[:space:]_.,@+()''"/|#:;!?%*\\-]', '', 'g')
    || '|' || lower(regexp_replace(coalesce(m.member_code, ''), '[[:space:]_.,@+()''"/|#:;!?%*\\-]', '', 'g'))
$$;

grant execute on function public.search_key(public.member_overview) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
