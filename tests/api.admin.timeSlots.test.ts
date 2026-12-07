// tests/api.admin.timeSlots.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, POST, PUT, DELETE } from "@/app/api/admin/time-slots/route";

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
import {
  updateTimeSlotAdmin,
  createTimeSlotAdmin,
  deleteTimeSlotAdmin,
} from "@/lib/application/admin.service";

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

describe("API layer – admin time-slots GET (retrieval)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns 403 when authenticated but not admin", async () => {
    mockUser({
      status: "ok" as const,
      user: { id: "u" },
      profile: { id: "p", role: "customer" as const },
    });
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("returns 200 with a mapped slot list for an admin", async () => {
    mockUser(adminUser);
    const { listTimeSlotsAdmin } = await import("@/lib/application/admin.service");
    (listTimeSlotsAdmin as ReturnType<typeof vi.fn>).mockResolvedValue([
      {
        id: SLOT_ID,
        therapist_id: "t1",
        start_time: "2026-03-05T09:00:00.000Z",
        end_time: "2026-03-05T10:00:00.000Z",
        is_available: true,
      },
    ]);
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual([
      {
        id: SLOT_ID,
        therapist_id: "t1",
        start_time: "2026-03-05T09:00:00.000Z",
        end_time: "2026-03-05T10:00:00.000Z",
        is_available: true,
      },
    ]);
  });
});

describe("API layer – admin time-slots POST and DELETE guards", () => {
  const customerUser = {
    status: "ok" as const,
    user: { id: "u" },
    profile: { id: "p", role: "customer" as const },
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  function makePOST(body: unknown) {
    return new Request("http://localhost/api/admin/time-slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  function makeDELETE(body: unknown) {
    return new Request("http://localhost/api/admin/time-slots", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("POST returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await POST(
      makePOST({ therapistId: "t1", start_time: "a", end_time: "b" }),
    );
    expect(res.status).toBe(401);
    expect(createTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("POST returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await POST(
      makePOST({ therapistId: "t1", start_time: "a", end_time: "b" }),
    );
    expect(res.status).toBe(403);
    expect(createTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("POST returns 400 when a required field is missing", async () => {
    mockUser(adminUser);
    const res = await POST(makePOST({ therapistId: "t1", start_time: "a" }));
    expect(res.status).toBe(400);
    expect(createTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("POST returns 201 and creates a slot for an admin", async () => {
    mockUser(adminUser);
    (createTimeSlotAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const res = await POST(
      makePOST({ therapistId: "t1", start_time: "a", end_time: "b" }),
    );
    expect(res.status).toBe(201);
    expect(createTimeSlotAdmin).toHaveBeenCalledWith(
      { therapistId: "t1", start_time: "a", end_time: "b" },
      { userId: "u", role: "admin" },
    );
  });

  it("DELETE returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await DELETE(makeDELETE({ id: SLOT_ID }));
    expect(res.status).toBe(403);
    expect(deleteTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("DELETE returns 400 for a non-uuid id", async () => {
    mockUser(adminUser);
    const res = await DELETE(makeDELETE({ id: "nope" }));
    expect(res.status).toBe(400);
    expect(deleteTimeSlotAdmin).not.toHaveBeenCalled();
  });

  it("DELETE returns 200 and deletes for an admin", async () => {
    mockUser(adminUser);
    (deleteTimeSlotAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const res = await DELETE(makeDELETE({ id: SLOT_ID }));
    expect(res.status).toBe(200);
    expect(deleteTimeSlotAdmin).toHaveBeenCalledWith(SLOT_ID, {
      userId: "u",
      role: "admin",
    });
  });
});