-- S2: Slot-lock ownership
--
-- A slot lock must belong to the user who placed it. Previously any
-- authenticated user could lock a slot and *another* user could confirm it,
-- because `try_lock_slot` and the confirm path never tracked ownership.
--
-- Changes:
-- 1. Add `time_slots.locked_by uuid` — the auth user holding the lock (null
--    when the slot is free).
-- 2. Rewrite `try_lock_slot` to accept the locking user (`p_locked_by`) and
--    to only lock a slot that is free, whose previous lock has expired, or
--    that the same user already holds.
--
-- NOTE: the parameter is named `p_locked_by` because a parameter named
-- `locked_by` would be shadowed by the table column inside the UPDATE.

-- 1. Column
alter table public.time_slots
  add column if not exists locked_by uuid references auth.users (id) on delete set null;

create index if not exists time_slots_locked_by_idx
  on public.time_slots (locked_by)
  where locked_by is not null;

-- 2. Function (replaces the prior signature)
create or replace function public.try_lock_slot(
  slot uuid,
  lock_until timestamptz,
  now_ts timestamptz,
  p_locked_by uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  updated record;
begin
  update public.time_slots
     set locked_until = lock_until,
         locked_by    = p_locked_by
   where id = slot
     and is_available = true
     and (
           locked_until is null          -- never locked
       or  locked_until <= now_ts        -- previous lock expired
       or  locked_by = p_locked_by       -- same user re-locking
         )
  returning id into updated;

  return found;
end;
$$;

-- Revoke direct access; only the service-role path should call it.
revoke execute on function public.try_lock_slot(uuid, timestamptz, timestamptz, uuid) from anon, authenticated;
