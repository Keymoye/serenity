-- S2 follow-up: make slot locking actually callable, and let the owner
-- convert a held lock into a booking.
--
-- The previous migration (20260304000000_add_slot_lock_ownership.sql) added
-- `time_slots.locked_by` and rewrote `try_lock_slot`, but left two gaps that
-- break the booking flow at the database layer:
--
--  1. It ran `revoke execute ... from anon, authenticated`, yet
--     `lockSlot()` in lib/infra/supabase/timeSlot.repo.ts calls the RPC
--     through the *user* client (authenticated role). Every lock attempt
--     would fail with 42501 "permission denied for function try_lock_slot".
--
--  2. RLS is enabled on `time_slots` (20260305000000) with only a SELECT
--     policy, so an authenticated UPDATE affects zero rows.
--     `tryMarkAsBooked()` uses the user client, so confirmation would
--     always report SLOT_ALREADY_BOOKED and no booking could be created.
--
-- This migration is additive and non-destructive: it only adds grants and a
-- policy. No data is modified and no column/function is dropped.

-- ─── 1. Restore EXECUTE for the role that actually calls the RPC ─────────────
-- `security definer` + the WHERE clause in try_lock_slot is what enforces
-- ownership; the grant simply lets the authenticated user reach it.
-- anon stays revoked: locks require a signed-in user.

revoke execute on function public.try_lock_slot(uuid, timestamptz, timestamptz, uuid) from anon;
grant execute on function public.try_lock_slot(uuid, timestamptz, timestamptz, uuid) to authenticated;

-- ─── 2. Allow the lock owner to flip their own held slot to booked ───────────
-- Ownership is enforced twice: by this policy (row-level) and by the explicit
-- `locked_by = <session user>` predicate in tryMarkAsBooked(). The session
-- user id comes from the server-side Supabase session, never from the client
-- payload, so it cannot be spoofed.

create policy "time_slots_update_own_lock"
  on public.time_slots
  for update
  to authenticated
  using ( locked_by = auth.uid() )
  with check ( locked_by = auth.uid() );