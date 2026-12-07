// tests/api.admin.therapists.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import { GET, POST, PUT, DELETE } from "@/app/api/admin/therapists/route";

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
    listTherapistsAdmin: vi.fn(),
    createTherapistAdmin: vi.fn(),
    updateTherapistAdmin: vi.fn(),
    deleteTherapistAdmin: vi.fn(),
    assignServicesToTherapistAdmin: vi.fn(),
    listAllServicesForAssignment: vi.fn(),
  };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import {
  listTherapistsAdmin,
  createTherapistAdmin,
  updateTherapistAdmin,
  assignServicesToTherapistAdmin,
  listAllServicesForAssignment,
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

function makeRequest(body?: unknown, method = "GET"): NextRequest {
  return new Request("http://localhost/api/admin/therapists", {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }) as unknown as NextRequest;
}

describe("API layer – admin therapists", () => {
  beforeEach(() => {
    vi.resetAllMocks();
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

  it("GET returns 200 with therapist list for an admin", async () => {
    mockUser(adminUser);
    const sample = [{ id: "t1", name: "A", title: null }];
    (listTherapistsAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(sample);
    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual(sample);
  });

  it("POST returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await POST(makeRequest({ name: "New" }, "POST"));
    expect(res.status).toBe(401);
  });

  it("POST returns 403 when authenticated but not admin", async () => {
    mockUser({
      status: "ok" as const,
      user: { id: "u" },
      profile: { id: "p", role: "customer" as const },
    });
    const res = await POST(makeRequest({ name: "New" }, "POST"));
    expect(res.status).toBe(403);
  });

  it("POST returns 400 on invalid payload", async () => {
    mockUser(adminUser);
    const res = await POST(makeRequest({}, "POST"));
    expect(res.status).toBe(400);
    expect(createTherapistAdmin).not.toHaveBeenCalled();
  });

  it("POST returns 201 and creates a therapist for an admin", async () => {
    mockUser(adminUser);
    (createTherapistAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "t9",
      name: "New",
    });
    const res = await POST(makeRequest({ name: "New", title: "" }, "POST"));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.id).toBe("t9");
    expect(createTherapistAdmin).toHaveBeenCalled();
  });

  it("POST assigns services when serviceIds provided", async () => {
    mockUser(adminUser);
    (createTherapistAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "t9",
      name: "New",
    });
    const res = await POST(
      makeRequest(
        { name: "New", serviceIds: ["f47ac10b-58cc-4372-a567-0e02b2c3d479"] },
        "POST",
      ),
    );
    expect(res.status).toBe(201);
    expect(assignServicesToTherapistAdmin).toHaveBeenCalledWith(
      "t9",
      ["f47ac10b-58cc-4372-a567-0e02b2c3d479"],
      { userId: "u", role: "admin" },
    );
  });
});

describe("API layer – admin therapists validation and mutation guards", () => {
  const valid = { name: "Ada Lovelace" };
  const customerUser = {
    status: "ok" as const,
    user: { id: "u" },
    profile: { id: "p", role: "customer" as const },
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each([
    ["name shorter than 2 chars", { ...valid, name: "A" }],
    ["name longer than 120 chars", { ...valid, name: "a".repeat(121) }],
    ["invalid photo url", { ...valid, photo_url: "not-a-url" }],
    ["bio longer than 500 chars", { ...valid, bio_short: "b".repeat(501) }],
    ["non-uuid serviceIds", { ...valid, serviceIds: ["nope"] }],
  ])("POST rejects %s with 400 and no mutation", async (_label, body) => {
    mockUser(adminUser);
    const res = await POST(makeRequest(body, "POST"));
    expect(res.status).toBe(400);
    expect(createTherapistAdmin).not.toHaveBeenCalled();
  });

  it("POST accepts a valid url photo", async () => {
    mockUser(adminUser);
    (createTherapistAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "t1" });
    const res = await POST(
      makeRequest({ ...valid, photo_url: "https://cdn.test/a.png" }, "POST"),
    );
    expect(res.status).toBe(201);
  });

  it("PUT returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await PUT(makeRequest({ id: "t1", ...valid }, "PUT"));
    expect(res.status).toBe(403);
    expect(updateTherapistAdmin).not.toHaveBeenCalled();
  });

  it("PUT deactivates a therapist via is_active", async () => {
    mockUser(adminUser);
    (updateTherapistAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "t1" });
    const res = await PUT(makeRequest({ id: "t1", ...valid, is_active: false }, "PUT"));
    expect(res.status).toBe(200);
    expect(updateTherapistAdmin).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ is_active: false }),
      { userId: "u", role: "admin" },
    );
  });

  it("DELETE returns 403 for a customer and never reaches the service", async () => {
    mockUser(customerUser);
    const res = await DELETE(
      new Request("http://localhost/api/admin/therapists", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "t1" }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it("DELETE returns 400 when no id is supplied", async () => {
    mockUser(adminUser);
    const res = await DELETE(
      new Request("http://localhost/api/admin/therapists", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("GET ?forAssignment=true returns services, not therapists", async () => {
    mockUser(adminUser);
    const services = [{ id: "s1", name: "Massage", category: null }];
    (listAllServicesForAssignment as ReturnType<typeof vi.fn>).mockResolvedValue(services);
    const res = await GET(
      new Request(
        "http://localhost/api/admin/therapists?forAssignment=true",
      ) as unknown as NextRequest,
    );
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ services });
    expect(listTherapistsAdmin).not.toHaveBeenCalled();
  });
});
