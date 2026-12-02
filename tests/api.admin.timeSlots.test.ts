// tests/api.admin.timeSlots.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { PUT } from "@/app/api/admin/time-slots/route";

// The route calls requireAdmin() from the auth facade, which in turn calls
// getCurrentUserResultCached() from the infra layer. We mock that infra
// function; the facade does the guard logic for real.
vi.mock("@/lib/infra/supabase/currentUser", () => {
  return {
    getCurrentUser: vi.fn(),
    getCurrentUserResultCached: vi.fn(),
  };
});
vi.mock("@/lib/application/admin.service", () => {
  return {
    listTimeSlotsAdmin: vi.fn(),
    createTimeSlotAdmin: vi.fn(),
    updateTimeSlotAdmin: vi.fn(),
    deleteTimeSlotAdmin: vi.fn(),
  };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import { updateTimeSlotAdmin } from "@/lib/application/admin.service";

const adminUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "admin" as const },
};
const signedOut = { status: "no-user" as const };

function mockUser(user: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(user);
}

function makePUT(body: unknown) {
  return new Request("http://localhost/api/admin/time-slots", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const SLOT_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("API layer – admin time-slots PUT (atomic update)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await PUT(makePUT({ id: SLOT_ID, start_time: "2026-03-05T09:00:00.000Z" }));
    expect(res.status).toBe(401);
  });

  it("returns 403 when authenticated but not admin", async () => {
    mockUser({
      status: "ok" as const,
      user: { id: "u" },
      profile: { id: "p", role: "customer" as const },
    });
    const res = await PUT(makePUT({ id: SLOT_ID, start_time: "2026-03-05T09:00:00.000Z" }));
    expect(res.status).toBe(403);
  });

  it("returns 400 when id is missing", async () => {
    mockUser(adminUser);
    const res = await PUT(makePUT({ start_time: "2026-03-05T09:00:00.000Z" }));
    expect(res.status).toBe(400);
    expect(updateTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("returns 400 when start_time is malformed", async () => {
    mockUser(adminUser);
    const res = await PUT(makePUT({ id: SLOT_ID, start_time: "not-a-date" }));
    expect(res.status).toBe(400);
    expect(updateTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("returns 400 when no fields to update", async () => {
    mockUser(adminUser);
    const res = await PUT(makePUT({ id: SLOT_ID }));
    expect(res.status).toBe(400);
    expect(updateTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("returns 200 and calls updateTimeSlotAdmin with parsed data on valid partial update", async () => {
    mockUser(adminUser);
    (updateTimeSlotAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const res = await PUT(makePUT({ id: SLOT_ID, end_time: "2026-03-05T10:00:00.000Z" }));
    expect(res.status).toBe(200);
    expect(updateTimeSlotAdmin).toHaveBeenCalledWith(
      expect.objectContaining({ id: SLOT_ID, end_time: "2026-03-05T10:00:00.000Z" }),
      { userId: "u", role: "admin" },
    );
  });
});
