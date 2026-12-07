// tests/infra.repo.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

// helper builder for fake supabase chain
function makeChain(result: unknown = { data: null, error: null }) {
  const chain: Record<string, any> = {};
  const methods = ["from", "select", "eq", "or", "update", "insert", "maybeSingle", "single", "order", "limit", "delete"];
  methods.forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  // final step needs to resolve to the result when awaited
  chain.maybeSingle = vi.fn().mockResolvedValue(result);
  chain.single = vi.fn().mockResolvedValue(result);
  return chain;
}

// Mock using the relative paths that repositories use
vi.mock("@/lib/infra/supabase/userClient");
vi.mock("@/lib/infra/supabase/adminClient");

import { getSupabaseAdminClient } from "@/lib/infra/supabase/adminClient";
import { getSupabaseUserClient } from "@/lib/infra/supabase/userClient";
import { createTimeSlotRepository } from "@/lib/infra/supabase/timeSlot.repo";
import { createBookingRepository } from "@/lib/infra/supabase/booking.repo";
import { createServiceRepository } from "@/lib/infra/supabase/service.repo";
import { toTimeSlotId, toServiceId, toTherapistId } from "@/lib/domain/brand";

describe("infrastructure repositories - query composition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("timeSlotRepo.lockSlot calls try_lock_slot rpc (user client, RLS enforced)", async () => {
    const fake = makeChain({ data: null, error: null });
    fake.rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    (getSupabaseUserClient as any).mockResolvedValue(fake);
    const repo = createTimeSlotRepository();

    const res = await repo.lockSlot(toTimeSlotId("ts1"), "lockUntil", "nowIso", "u1");
    expect(res).toBe(true);

    expect(fake.rpc).toHaveBeenCalledWith("try_lock_slot", {
      slot: "ts1",
      lock_until: "lockUntil",
      now_ts: "nowIso",
      p_locked_by: "u1",
    });
  });

  it("timeSlotRepo.tryMarkAsBooked gates on locked_by (user client)", async () => {
    const fake = makeChain({ data: { id: "ts1" }, error: null });
    (getSupabaseUserClient as any).mockResolvedValue(fake);
    const repo = createTimeSlotRepository();

    const res = await repo.tryMarkAsBooked(toTimeSlotId("ts1"), "u1");
    expect(res).toBe(true);

    expect(fake.eq).toHaveBeenCalledWith("locked_by", "u1");
    expect(fake.eq).toHaveBeenCalledWith("is_available", true);
    expect(fake.eq).toHaveBeenCalledWith("id", "ts1");
  });

  it("timeSlotRepo.reopenTimeSlot clears locked_by (admin client)", async () => {
    const fake = makeChain({ data: { id: "ts1" }, error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(fake);
    const repo = createTimeSlotRepository();

    const res = await repo.reopenTimeSlot(toTimeSlotId("ts1"));
    expect(res).toBe(true);

    expect(fake.eq).toHaveBeenCalledWith("is_available", false);
    expect(fake.update).toHaveBeenCalledWith(
      expect.objectContaining({ locked_by: null, locked_until: null }),
    );
  });

  it("bookingRepo.findBookingIdByTimeSlotId maps to BookingId", async () => {
    const fake = makeChain({ data: { id: "b1" }, error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(fake);
    const repo = createBookingRepository();

    const res = await repo.findBookingIdByTimeSlotId(toTimeSlotId("ts1"));
    expect(res).not.toBeNull();
    expect(res?.toString()).toBe("b1");
  });

  it("serviceRepo.listAllServicesAdmin maps ids to ServiceId", async () => {
    const fake = makeChain({ data: [{ id: "s1", name: "Massage", category: null }], error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(fake);
    const repo = createServiceRepository();

    const res = await repo.listAllServicesAdmin();
    expect(res[0].id.toString()).toBe("s1");
  });
});