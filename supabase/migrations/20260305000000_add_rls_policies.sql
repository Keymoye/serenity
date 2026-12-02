-- S3: Row Level Security policies
--
-- Enforces authorization at the database layer so that even if an
-- application-layer check is bypassed, Supabase rejects unauthorized
-- queries. All customer-scoped operations go through the Supabase user
-- client (anon/authenticated role); admin operations use the service_role
-- client which bypasses RLS but is only reachable from trusted server code.
--
-- Tables covered: profiles, bookings, time_slots, services, therapists.

-- ─── Enable RLS ─────────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.time_slots enable row level security;
alter table public.services enable row level security;
alter table public.therapists enable row level security;

-- ─── profiles ───────────────────────────────────────────────────────────────
-- Customers read/update their own row. Admins (service_role) bypass RLS.

create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ( auth.uid() = id );

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ( auth.uid() = id )
  with check ( auth.uid() = id );

-- ─── bookings ───────────────────────────────────────────────────────────────
-- Customers read/create their own bookings. Admins bypass RLS.

create policy "bookings_select_own"
  on public.bookings
  for select
  to authenticated
  using ( auth.uid() = customer_id );

create policy "bookings_insert_own"
  on public.bookings
  for insert
  to authenticated
  with check ( auth.uid() = customer_id );

create policy "bookings_update_own"
  on public.bookings
  for update
  to authenticated
  using ( auth.uid() = customer_id )
  with check ( auth.uid() = customer_id );

create policy "bookings_delete_own"
  on public.bookings
  for delete
  to authenticated
  using ( auth.uid() = customer_id );

-- ─── time_slots ─────────────────────────────────────────────────────────────
-- Public read (availability). Customer lock/update via RPC (security definer).
-- Admin writes via service_role bypass RLS.

create policy "time_slots_select_public"
  on public.time_slots
  for select
  to anon, authenticated
  using ( true );

-- ─── services ───────────────────────────────────────────────────────────────
-- Public read. Admin writes via service_role bypass RLS.

create policy "services_select_public"
  on public.services
  for select
  to anon, authenticated
  using ( true );

-- ─── therapists ─────────────────────────────────────────────────────────────
-- Public read. Admin writes via service_role bypass RLS.

create policy "therapists_select_public"
  on public.therapists
  for select
  to anon, authenticated
  using ( true );

-- ─── Revoke direct table access from anon/authenticated where appropriate ─
-- The user client (authenticated role) can only access rows matching the
-- policies above. The service_role client (admin) bypasses RLS entirely
-- and is used only from trusted server-side admin route handlers.
