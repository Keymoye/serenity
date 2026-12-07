// tests/admin.repo.test.ts
//
// Repository query-composition tests for the reads/writes the admin area
// depends on. The Supabase client is the boundary, so it is mocked — these are
// mocked integration tests of repository composition, NOT database tests.
//
// Unlike tests/infra.repo.test.ts, the chain here records call ORDER, so a
// malformed query (e.g. a filter applied before `from`) fails the assertion.
import { describe, it, expect, vi, beforeEach } from "vitest";

type ChainResult = { data?: unknown; error?: unknown; count?: number | null };

/**
 * Records every builder call in order. Awaiting the chain resolves to `result`
 * (mimicking a thenable PostgREST builder).
 */
function makeChain(result: ChainResult = { data: null, error: null }) {
  const calls: Array<[string, unknown[]]> = [];
  const chain: Record<string, any> = {};
  const methods = [
    "from",
    "select",
    "eq",
    "neq",
    "in",
    "gte",
    "lte",
    "order",
    "limit",
    "update",
    "insert",
    "delete",
  ];
  methods.forEach((m) => {
    chain[m] = vi.fn((...args: unknown[]) => {
      calls.push([m, args]);
      return chain;
    });
  });
  // Terminal await
  chain.then = (resolve: (v: unknown) => unknown) =>
    resolve({ data: result.data ?? null, error: result.error ?? null, count: result.count ?? null });
  return { chain, calls };
}

vi.mock("@/lib/infra/supabase/userClient");
vi.mock("@/lib/infra/supabase/adminClient");

import { getSupabaseAdminClient } from "@/lib/infra/supabase/adminClient";
import { createBookingRepository } from "@/lib/infra/supabase/booking.repo";
import { createMessageRepository } from "@/lib/infra/supabase/message.repo";
import { BOOKING_STATUS } from "@/lib/config/constants";

describe("admin repositories – booking reads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listAdminBookingRows selects the joins, orders by created_at desc, and maps slot_start", async () => {
    const row = {
      id: "b1",
      reference_code: "REF-1",
      status: null,
      created_at: "2026-03-01T10:00:00.000Z",
      profiles: { name: "Ada" },
      services: { name: "Massage" },
      therapists: { name: "Grace" },
      time_slots: { start_time: "2026-03-05T09:00:00.000Z" },
    };
    const { chain, calls } = makeChain({ data: [row], error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(chain);

    const rows = await createBookingRepository().listAdminBookingRows();

    expect(rows).toEqual([
      {
        id: "b1",
        reference_code: "REF-1",
        customer_name: "Ada",
        service_name: "Massage",
        therapist_name: "Grace",
        slot_start: "2026-03-05T09:00:00.000Z",
        status: "pending",
        created_at: "2026-03-01T10:00:00.000Z",
      },
    ]);
    expect(calls.map((c) => c[0])).toEqual(["from", "select", "order", "limit"]);
    expect(calls[1][1][0]).toContain("time_slots!time_slot_id(start_time)");
    expect(calls[2][1]).toEqual(["created_at", { ascending: false }]);
  });

  it("listAdminBookingRows tolerates missing joins (null names, no slot)", async () => {
    const row = {
      id: "b2",
      reference_code: null,
      status: "confirmed",
      created_at: null,
      profiles: null,
      services: null,
      therapists: null,
      time_slots: null,
    };
    const { chain } = makeChain({ data: [row], error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(chain);

    const [mapped] = await createBookingRepository().listAdminBookingRows();
    expect(mapped.customer_name).toBeNull();
    expect(mapped.slot_start).toBeNull();
    expect(mapped.created_at).toBeNull();
    expect(mapped.status).toBe("confirmed");
  });

  it("listAdminBookingRows throws the Supabase error", async () => {
    const { chain } = makeChain({ data: null, error: new Error("join failed") });
    (getSupabaseAdminClient as any).mockResolvedValue(chain);
    await expect(
      createBookingRepository().listAdminBookingRows(),
    ).rejects.toThrow("join failed");
  });

  it("countBookingsSince counts with gte on created_at", async () => {
    const { chain, calls } = makeChain({ count: 12, error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(chain);

    const n = await createBookingRepository().countBookingsSince("2026-03-01T00:00:00.000Z");
    expect(n).toBe(12);
    expect(calls.map((c) => c[0])).toEqual(["from", "select", "gte"]);
    expect(calls[1][1]).toEqual(["id", { count: "exact", head: true }]);
    expect(calls[2][1]).toEqual(["created_at", "2026-03-01T00:00:00.000Z"]);
  });

  it("countConfirmedBookingsWithSlotBetween short-circuits to 0 when no slots exist", async () => {
    const { chain, calls } = makeChain({ data: [], error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(chain);

    const n = await createBookingRepository().countConfirmedBookingsWithSlotBetween(
      "2026-03-05T00:00:00.000Z",
      "2026-03-05T23:59:59.999Z",
    );
    expect(n).toBe(0);
    // Only the time_slots lookup ran (from, select, gte, lte); no second query.
    expect(calls).toHaveLength(4);
    expect(calls[0]).toEqual(["from", ["time_slots"]]);
  });
});

describe("admin repositories – message reads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("countUnreadMessages filters on is_read and counts", async () => {
    const { chain, calls } = makeChain({ count: 3, error: null });
    (getSupabaseAdminClient as any).mockResolvedValue(chain);

    const n = await createMessageRepository().countUnreadMessages();
    expect(n).toBe(3);
    expect(calls.map((c) => c[0])).toEqual(["from", "select", "eq"]);
    expect(calls[2][1]).toEqual(["is_read", false]);
  });
});

describe("admin repositories – booking status constants", () => {
  it("countConfirmedBookingsWithSlotBetween filters on the confirmed status", async () => {
    const slots = makeChain({ data: [{ id: "ts1" }], error: null });
    const bookings = makeChain({ count: 1, error: null });
    const admin = getSupabaseAdminClient as any;
    admin
      .mockResolvedValueOnce(slots.chain)
      .mockResolvedValueOnce(bookings.chain);

    const n = await createBookingRepository().countConfirmedBookingsWithSlotBetween(
      "2026-03-05T00:00:00.000Z",
      "2026-03-05T23:59:59.999Z",
    );
    expect(n).toBe(1);
    expect(bookings.calls.map((c) => c[0])).toEqual(["from", "select", "eq", "in"]);
    expect(bookings.calls[2][1]).toEqual(["status", BOOKING_STATUS.CONFIRMED]);
    expect(bookings.calls[3][1]).toEqual(["time_slot_id", ["ts1"]]);
  });
});