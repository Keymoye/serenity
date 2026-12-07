// tests/api.admin.serviceImages.test.ts
//
// Route-level tests for /api/admin/services/[id]/images. Kept separate from
// api.admin.services.test.ts because that file mocks the whole admin.service
// module, which would make these assertions vacuous.
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import {
  GET,
  POST,
  DELETE,
} from "@/app/api/admin/services/[id]/images/route";
import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import {
  addServiceImageAdmin,
  deleteServiceImageAdmin,
  listServiceImagesAdmin,
} from "@/lib/application/admin.service";

vi.mock("@/lib/infra/supabase/currentUser", () => ({
  getCurrentUser: vi.fn(),
  getCurrentUserResultCached: vi.fn(),
}));
vi.mock("@/lib/application/admin.service", () => ({
  addServiceImageAdmin: vi.fn(),
  deleteServiceImageAdmin: vi.fn(),
  listServiceImagesAdmin: vi.fn(),
}));

const adminUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "admin" as const },
};
const signedOut = { status: "no-user" as const };
const customerUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "customer" as const },
};
const SERVICE_ID = "11111111-1111-4111-8111-111111111111";
const IMAGE_ID = "22222222-2222-4222-8222-222222222222";

function mockUser(user: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(user);
}

function ctx(id = SERVICE_ID) {
  return { params: Promise.resolve({ id }) };
}

function req(method: string, body?: unknown) {
  return new Request("http://localhost/api/admin/services/x/images", {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }) as NextRequest;
}

describe("API layer – admin service images", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("GET returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await GET(req("GET"), ctx());
    expect(res.status).toBe(401);
    expect(listServiceImagesAdmin).not.toHaveBeenCalled();
  });

  it("GET returns 403 for a customer and never reads images", async () => {
    mockUser(customerUser);
    const res = await GET(req("GET"), ctx());
    expect(res.status).toBe(403);
    expect(listServiceImagesAdmin).not.toHaveBeenCalled();
  });

  it("GET returns the images for an admin", async () => {
    mockUser(adminUser);
    const images = [{ id: IMAGE_ID, image_url: "https://cdn.test/a.png" }];
    (listServiceImagesAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(images);
    const res = await GET(req("GET"), ctx());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ images });
    expect(listServiceImagesAdmin).toHaveBeenCalledWith(SERVICE_ID, {
      userId: "u",
      role: "admin",
    });
  });

  it("POST returns 403 for a customer and never writes", async () => {
    mockUser(customerUser);
    const res = await POST(
      req("POST", { image_url: "https://cdn.test/a.png" }),
      ctx(),
    );
    expect(res.status).toBe(403);
    expect(addServiceImageAdmin).not.toHaveBeenCalled();
  });

  it("POST returns 400 for a non-url image_url", async () => {
    mockUser(adminUser);
    const res = await POST(req("POST", { image_url: "nope" }), ctx());
    expect(res.status).toBe(400);
    expect(addServiceImageAdmin).not.toHaveBeenCalled();
  });

  it("POST returns 201 and forwards the service id for an admin", async () => {
    mockUser(adminUser);
    (addServiceImageAdmin as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: IMAGE_ID,
    });
    const res = await POST(
      req("POST", { image_url: "https://cdn.test/a.png", sort_order: 2 }),
      ctx(),
    );
    expect(res.status).toBe(201);
    expect(addServiceImageAdmin).toHaveBeenCalledWith(
      expect.objectContaining({ service_id: SERVICE_ID, image_url: "https://cdn.test/a.png" }),
      { userId: "u", role: "admin" },
    );
  });

  it("DELETE returns 403 for a customer and never writes", async () => {
    mockUser(customerUser);
    const res = await DELETE(req("DELETE", { image_id: IMAGE_ID }), ctx());
    expect(res.status).toBe(403);
    expect(deleteServiceImageAdmin).not.toHaveBeenCalled();
  });

  it("DELETE returns 400 when image_id is not a uuid", async () => {
    mockUser(adminUser);
    const res = await DELETE(req("DELETE", { image_id: "nope" }), ctx());
    expect(res.status).toBe(400);
    expect(deleteServiceImageAdmin).not.toHaveBeenCalled();
  });

  it("DELETE forwards only image_id even for a mismatched service (documents F-4)", async () => {
    mockUser(adminUser);
    (deleteServiceImageAdmin as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
    const res = await DELETE(req("DELETE", { image_id: IMAGE_ID }), ctx("other-service"));
    expect(res.status).toBe(200);
    // No ownership comparison is made against the route's service id.
    expect(deleteServiceImageAdmin).toHaveBeenCalledWith(
      IMAGE_ID,
      "other-service",
      { userId: "u", role: "admin" },
    );
  });
});