// tests/api.admin.messages.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import { GET, PUT } from "@/app/api/admin/messages/route";

vi.mock("@/lib/infra/supabase/currentUser", () => {
  return {
    getCurrentUser: vi.fn(),
    getCurrentUserResultCached: vi.fn(),
  };
});
vi.mock("@/lib/application/admin.service", () => {
  return {
    listMessagesAdmin: vi.fn(),
    toggleMessageReadAdmin: vi.fn(),
  };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import { listMessagesAdmin, toggleMessageReadAdmin } from "@/lib/application/admin.service";

const adminUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "admin" as const },
};
const signedOut = { status: "no-user" as const };

function mockUser(user: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(user);
}

function makeRequest(url: string, body?: unknown, method = "GET") {
  return new Request(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("API layer – admin messages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("GET returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("GET returns 403 when authenticated but not admin", async () => {
    mockUser({
      status: "ok" as const,
      user: { id: "u" },
      profile: { id: "p", role: "customer" as const },
    });
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("GET returns 200 with message list for an admin", async () => {
    mockUser(adminUser);
    const sample = [{ id: "m1", full_name: "A", is_read: false }];
    (listMessagesAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(sample);
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual(sample);
  });

  it("PUT returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await PUT(
      makeRequest("http://localhost/api/admin/messages", { id: "m1", is_read: true }, "PUT") as unknown as NextRequest,
    );
    expect(res.status).toBe(401);
  });

  it("PUT returns 403 when authenticated but not admin", async () => {
    mockUser({
      status: "ok" as const,
      user: { id: "u" },
      profile: { id: "p", role: "customer" as const },
    });
    const res = await PUT(
      makeRequest("http://localhost/api/admin/messages", { id: "m1", is_read: true }, "PUT") as unknown as NextRequest,
    );
    expect(res.status).toBe(403);
  });

  it("PUT returns 400 on invalid payload", async () => {
    mockUser(adminUser);
    const res = await PUT(
      makeRequest("http://localhost/api/admin/messages", {}, "PUT") as unknown as NextRequest,
    );
    expect(res.status).toBe(400);
    expect(toggleMessageReadAdmin).not.toHaveBeenCalled();
  });

  it("PUT returns 200 and toggles read for an admin", async () => {
    mockUser(adminUser);
    (toggleMessageReadAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const res = await PUT(
      makeRequest("http://localhost/api/admin/messages", { id: "m1", is_read: true }, "PUT") as unknown as NextRequest,
    );
    expect(res.status).toBe(200);
    expect(toggleMessageReadAdmin).toHaveBeenCalledWith(
      { isRead: true, messageId: "m1" },
      { userId: "u", role: "admin" },
    );
  });
});
