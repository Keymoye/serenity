-- Read-only diagnostics for "customer time_slot reads return nothing".
-- Run in the Supabase SQL editor. Safe: SELECT only, no writes.

-- 1. Does locked_by exist? (42703 if not)
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'time_slots'
order by ordinal_position;

-- 2. Is RLS on, and which policies exist?
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('time_slots', 'therapist_service', 'services', 'therapists');

select tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename in ('time_slots', 'therapist_service')
order by tablename, policyname;

-- 3. Table grants for the customer roles
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated')
  and table_name in ('time_slots', 'therapist_service')
order by table_name, grantee, privilege_type;

-- 4. try_lock_slot signature + grants
select p.proname, pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'try_lock_slot';

select grantee, privilege_type
from information_schema.role_routine_grants
where routine_name = 'try_lock_slot';

-- 5. Are there rows the customer should see at all?
select count(*) as total_slots,
       count(*) filter (where is_available) as available_slots,
       min(start_time) as earliest, max(start_time) as latest
from public.time_slots;

-- 6. The exact join the customer path performs
select ts.id, ts.therapist_id, ts.start_time, ts.is_available
from public.time_slots ts
where ts.therapist_id in (
  select therapist_id from public.therapist_service where service_id = '<SERVICE_ID>'
)
order by ts.start_time
limit 20;