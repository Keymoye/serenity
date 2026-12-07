// tests/api.admin.bookings.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, PUT, DELETE } from "@/app/api/admin/bookings/route";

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
  return { listAdminBookingRows: vi.fn(), updateBookingStatusAdmin: vi.fn() };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import { listAdminBookingRows, updateBookingStatusAdmin } from "@/lib/application/admin.service";

const adminUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "admin" as const },
};
const signedOut = { status: "no-user" as const };

function mockUser(user: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(user);
}

function makeRequest(url: string) {
  return new Request(url, {
    method: "GET",
  });
}

describe("API layer – admin bookings GET with filters", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await GET(makeRequest("http://localhost"));
    expect(res.status).toBe(401);
  });

  it("returns 403 when authenticated but not admin", async () => {
    mockUser({
      status: "ok" as const,
      user: { id: "u" },
      profile: { id: "p", role: "customer" as const },
    });
    const res = await GET(makeRequest("http://localhost"));
    expect(res.status).toBe(403);
  });

  it("applies date filters and pagination correctly", async () => {
    mockUser(adminUser);
    const sample = [
      { id: "1", customer_name: "A", status: "pending", created_at: "2026-03-01T00:00:00Z" },
      { id: "2", customer_name: "B", status: "pending", created_at: "2026-03-05T00:00:00Z" },
      { id: "3", customer_name: "C", status: "pending", created_at: "2026-03-10T00:00:00Z" },
    ];
    (listAdminBookingRows as ReturnType<typeof vi.fn>).mockResolvedValue(sample);

    // filter startDate -> should include rows with date >= 2026-03-05
    let res = await GET(makeRequest("http://localhost?startDate=2026-03-05"));
    expect(res.status).toBe(200);
    let json = await res.json();
    expect(json).toEqual([sample[1], sample[2]]);

    // filter endDate -> <= 2026-03-05
    res = await GET(makeRequest("http://localhost?endDate=2026-03-05"));
    json = await res.json();
    expect(json).toEqual([sample[0], sample[1]]);

    // pagination with limit/offset works after filtering
    res = await GET(makeRequest("http://localhost?startDate=2026-03-01&limit=1&offset=1"));
    json = await res.json();
    // first filter leaves all three, then slice offset 1 limit1 -> second item
    expect(json).toEqual([sample[1]]);
  });
});

describe("API layer – admin bookings mutations are admin-only", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  const customerUser = {
    status: "ok" as const,
    user: { id: "u" },
    profile: { id: "p", role: "customer" as const },
  };

  it("PUT returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await PUT(
      new Request("http://localhost", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: "b1", status: "confirmed" }),
      }),
    );
    expect(res.status).toBe(403);
    expect(updateBookingStatusAdmin).not.toHaveBeenCalled();
  });

  it("PUT returns 401 when unauthenticated and never reaches the service", async () => {
    mockUser(signedOut);
    const res = await PUT(
      new Request("http://localhost", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: "b1", status: "confirmed" }),
      }),
    );
    expect(res.status).toBe(401);
    expect(updateBookingStatusAdmin).not.toHaveBeenCalled();
  });

  it("PUT rejects an unknown status with 400 and does not mutate", async () => {
    mockUser(adminUser);
    const res = await PUT(
      new Request("http://localhost", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: "b1", status: "not-a-status" }),
      }),
    );
    expect(res.status).toBe(400);
    expect(updateBookingStatusAdmin).not.toHaveBeenCalled();
  });

  it("DELETE returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await DELETE(new Request("http://localhost?id=b1", { method: "DELETE" }));
    expect(res.status).toBe(403);
  });

  it("DELETE returns 400 when the id is missing from the JSON body", async () => {
    mockUser(adminUser);
    const res = await DELETE(
      new Request("http://localhost", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("DELETE takes the id from the JSON body, not the query string (documents F-10)", async () => {
    // The handler never reads req.url, so an ?id=... request fails to parse and
    // maps to a 500 instead of deleting or returning 400.
    mockUser(adminUser);
    const res = await DELETE(new Request("http://localhost?id=b1", { method: "DELETE" }));
    expect(res.status).toBe(500);
  });
});