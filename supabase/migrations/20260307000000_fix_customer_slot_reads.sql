-- Customer-side time_slot reads: fix the RLS/grant asymmetry.
--
-- Symptom: admin schedule reads/writes work, customer availability returns
-- no slots. Admin uses the service_role client (bypasses RLS); the customer
-- path uses the user client (anon/authenticated, RLS enforced) and touches
-- `therapist_service`, which no policy covered.
--
-- Additive and non-destructive: only grants and policies. No data is
-- modified, no column/function/policy is dropped.

-- 1. therapist_service must be readable by the customer availability path.
alter table public.therapist_service enable row level security;

create policy "therapist_service_select_public"
  on public.therapist_service
  for select
  to anon, authenticated
  using ( true );

grant select on public.therapist_service to anon, authenticated;

-- 2. time_slots: keep public read, and make the grant explicit so the
-- customer client can never lose SELECT.
create policy "time_slots_select_public"
  on public.time_slots
  for select
  to anon, authenticated
  using ( true );

grant select on public.time_slots to anon, authenticated;

-- 3. Locking: the RPC is called through the user client (authenticated).
revoke execute on function public.try_lock_slot(uuid, timestamptz, timestamptz, uuid) from anon;
grant execute on function public.try_lock_slot(uuid, timestamptz, timestamptz, uuid) to authenticated;

-- 4. The lock owner may convert their held lock into a booking.
create policy "time_slots_update_own_lock"
  on public.time_slots
  for update
  to authenticated
  using ( locked_by = auth.uid() )
  with check ( locked_by = auth.uid() );