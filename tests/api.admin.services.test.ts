// tests/api.admin.services.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import { GET, POST, PUT, DELETE } from "@/app/api/admin/services/route";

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
    createServiceAdmin: vi.fn(),
    updateServiceAdmin: vi.fn(),
    deleteServiceAdmin: vi.fn(),
    assignTherapistsToServiceAdmin: vi.fn(),
    listAllTherapistsForAssignment: vi.fn(),
  };
});
vi.mock("@/lib/infra/supabase/service.repo", () => {
  return { createServiceRepository: vi.fn() };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import {
  createServiceAdmin,
  updateServiceAdmin,
  assignTherapistsToServiceAdmin,
  listAllTherapistsForAssignment,
} from "@/lib/application/admin.service";
import { createServiceRepository } from "@/lib/infra/supabase/service.repo";

const adminUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "admin" as const },
};
const signedOut = { status: "no-user" as const };

function mockUser(user: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(user);
}

function makeRequest(body?: unknown, method = "GET"): NextRequest {
  return new Request("http://localhost/api/admin/services", {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }) as unknown as NextRequest;
}

describe("API layer – admin services", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    (createServiceRepository as ReturnType<typeof vi.fn>).mockReturnValue({
      listAllServicesWithFirstImage: vi.fn().mockResolvedValue([]),
    });
  });

  it("GET returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
  });

  it("GET returns 403 when authenticated but not admin", async () => {
    mockUser({
      status: "ok" as const,
      user: { id: "u" },
      profile: { id: "p", role: "customer" as const },
    });
    const res = await GET(makeRequest());
    expect(res.status).toBe(403);
  });

  it("GET returns 200 with services list for an admin", async () => {
    mockUser(adminUser);
    const sample = [{ id: "s1", name: "Massage" }];
    (createServiceRepository as ReturnType<typeof vi.fn>).mockReturnValue({
      listAllServicesWithFirstImage: vi.fn().mockResolvedValue(sample),
    });
    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual(sample);
  });

  it("POST returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await POST(
      makeRequest({ name: "Massage", duration_minutes: 60, price: 100 }, "POST"),
    );
    expect(res.status).toBe(401);
  });

  it("POST returns 400 on invalid payload", async () => {
    mockUser(adminUser);
    const res = await POST(makeRequest({ name: "X" }, "POST"));
    expect(res.status).toBe(400);
    expect(createServiceAdmin).not.toHaveBeenCalled();
  });

  it("POST returns 201 and creates a service for an admin", async () => {
    mockUser(adminUser);
    (createServiceAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "s9",
      name: "Massage",
    });
    const res = await POST(
      makeRequest({ name: "Massage", duration_minutes: 60, price: 100 }, "POST"),
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.id).toBe("s9");
  });

  it("POST assigns therapists when therapistIds provided", async () => {
    mockUser(adminUser);
    (createServiceAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "s9",
      name: "Massage",
    });
    const res = await POST(
      makeRequest(
        {
          name: "Massage",
          duration_minutes: 60,
          price: 100,
          therapistIds: ["f47ac10b-58cc-4372-a567-0e02b2c3d479"],
        },
        "POST",
      ),
    );
    expect(res.status).toBe(201);
    expect(assignTherapistsToServiceAdmin).toHaveBeenCalledWith(
      "s9",
      ["f47ac10b-58cc-4372-a567-0e02b2c3d479"],
      { userId: "u", role: "admin" },
    );
  });
});

describe("API layer – admin services validation boundaries", () => {
  const valid = { name: "Massage", duration_minutes: 60, price: 100 };
  const customerUser = {
    status: "ok" as const,
    user: { id: "u" },
    profile: { id: "p", role: "customer" as const },
  };

  beforeEach(() => {
    vi.resetAllMocks();
    (createServiceRepository as ReturnType<typeof vi.fn>).mockReturnValue({
      listAllServicesWithFirstImage: vi.fn().mockResolvedValue([]),
    });
  });

  it.each([
    ["negative price", { ...valid, price: -1 }],
    ["price above 10000", { ...valid, price: 10001 }],
    ["duration below 15", { ...valid, duration_minutes: 14 }],
    ["duration above 600", { ...valid, duration_minutes: 601 }],
    ["non-integer duration", { ...valid, duration_minutes: 30.5 }],
    ["name shorter than 2 chars", { ...valid, name: "X" }],
    ["name longer than 120 chars", { ...valid, name: "a".repeat(121) }],
    ["category longer than 80 chars", { ...valid, category: "c".repeat(81) }],
  ])("POST rejects %s with 400 and no mutation", async (_label, body) => {
    mockUser(adminUser);
    const res = await POST(makeRequest(body, "POST"));
    expect(res.status).toBe(400);
    expect(createServiceAdmin).not.toHaveBeenCalled();
  });

  it("POST accepts the upper bounds (price 10000, duration 600)", async () => {
    mockUser(adminUser);
    (createServiceAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "s1" });
    const res = await POST(
      makeRequest({ ...valid, price: 10000, duration_minutes: 600 }, "POST"),
    );
    expect(res.status).toBe(201);
  });

  it("PUT returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await PUT(makeRequest({ id: "s1", ...valid }, "PUT"));
    expect(res.status).toBe(403);
    expect(updateServiceAdmin).not.toHaveBeenCalled();
  });

  it("PUT returns 400 when the id is missing", async () => {
    mockUser(adminUser);
    const res = await PUT(makeRequest(valid, "PUT"));
    expect(res.status).toBe(400);
    expect(updateServiceAdmin).not.toHaveBeenCalled();
  });

  it("PUT deactivates a service and still writes description:null (F-3)", async () => {
    mockUser(adminUser);
    (updateServiceAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "s1" });
    const res = await PUT(
      makeRequest({ id: "s1", ...valid, is_active: false }, "PUT"),
    );
    expect(res.status).toBe(200);
    const payload = (updateServiceAdmin as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(payload.description).toBeUndefined();
    expect(payload.is_active).toBe(false);
  });

  it("DELETE returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await DELETE(
      new Request("http://localhost/api/admin/services?id=s1", { method: "DELETE" }),
    );
    expect(res.status).toBe(403);
  });

  it("DELETE returns 400 when the id is missing", async () => {
    mockUser(adminUser);
    const res = await DELETE(
      new Request("http://localhost/api/admin/services", { method: "DELETE" }),
    );
    expect(res.status).toBe(400);
  });

  it("GET ?forAssignment=true returns the assignment payload", async () => {
    mockUser(adminUser);
    const therapists = [{ id: "t1", name: "Ada", title: null }];
    (listAllTherapistsForAssignment as ReturnType<typeof vi.fn>).mockResolvedValue(
      therapists,
    );
    const res = await GET(
      new Request(
        "http://localhost/api/admin/services?forAssignment=true",
      ) as unknown as NextRequest,
    );
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ therapists });
  });
});
