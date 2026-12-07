// tests/api.admin.settings.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import { GET, PUT } from "@/app/api/admin/settings/route";

vi.mock("@/lib/infra/supabase/currentUser", () => {
  return {
    getCurrentUser: vi.fn(),
    getCurrentUserResultCached: vi.fn(),
  };
});
vi.mock("@/lib/application/siteSettings.service", () => {
  return {
    getPublicSiteSettings: vi.fn(),
    updateSiteSettingsAdmin: vi.fn(),
  };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import { getPublicSiteSettings, updateSiteSettingsAdmin } from "@/lib/application/siteSettings.service";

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

describe("API layer – admin settings", () => {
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

  it("GET returns 200 with settings for an admin", async () => {
    mockUser(adminUser);
    const sample = { spa_name: "Serenity Spa", contact_email: "hello@example.com" };
    (getPublicSiteSettings as ReturnType<typeof vi.fn>).mockResolvedValue(sample);
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ settings: sample });
  });

  it("PUT returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await PUT(
      makeRequest("http://localhost/api/admin/settings", { spa_name: "New" }, "PUT") as unknown as NextRequest,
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
      makeRequest("http://localhost/api/admin/settings", { spa_name: "New" }, "PUT") as unknown as NextRequest,
    );
    expect(res.status).toBe(403);
  });

  it("PUT returns 400 when no valid fields provided", async () => {
    mockUser(adminUser);
    const res = await PUT(
      makeRequest("http://localhost/api/admin/settings", { brand_name: "New" }, "PUT") as unknown as NextRequest,
    );
    expect(res.status).toBe(400);
    expect(updateSiteSettingsAdmin).not.toHaveBeenCalled();
  });

  it("PUT surfaces a malformed JSON body as a 500 (documents F-11)", async () => {
    // request.json() throws a SyntaxError, which mapErrorToResponse classifies
    // as internal rather than a 400 validation failure.
    mockUser(adminUser);
    const res = await PUT(
      new Request("http://localhost/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: "{not-json",
      }) as unknown as NextRequest,
    );
    expect(res.status).toBe(500);
    expect(updateSiteSettingsAdmin).not.toHaveBeenCalled();
  });

  it("PUT returns 200 and updates settings for an admin", async () => {
    mockUser(adminUser);
    (updateSiteSettingsAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const res = await PUT(
      makeRequest("http://localhost/api/admin/settings", { spa_name: "New" }, "PUT") as unknown as NextRequest,
    );
    expect(res.status).toBe(200);
    expect(updateSiteSettingsAdmin).toHaveBeenCalledWith(
      { spa_name: "New" },
    );
  });

  it("PUT strips unknown keys and forwards only allow-listed ones", async () => {
    mockUser(adminUser);
    (updateSiteSettingsAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const res = await PUT(
      makeRequest(
        "http://localhost/api/admin/settings",
        {
          spa_name: "New",
          opening_hours: [{ day: "Mon", open: "09:00", close: "18:00" }],
          is_admin: true,
          role: "admin",
        },
        "PUT",
      ) as unknown as NextRequest,
    );
    expect(res.status).toBe(200);
    expect(updateSiteSettingsAdmin).toHaveBeenCalledWith({
      spa_name: "New",
      opening_hours: [{ day: "Mon", open: "09:00", close: "18:00" }],
    });
  });

  it("PUT maps a service failure to a 500 response", async () => {
    mockUser(adminUser);
    (updateSiteSettingsAdmin as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("write failed"),
    );
    const res = await PUT(
      makeRequest(
        "http://localhost/api/admin/settings",
        { spa_name: "New" },
        "PUT",
      ) as unknown as NextRequest,
    );
    expect(res.status).toBe(500);
  });
});
