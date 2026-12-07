// tests/api.admin.upload.test.ts
//
// The upload route consumes multipart/form-data (file, bucket, entityId) and
// a JSON body for DELETE ({url, bucket}) — see app/api/admin/upload/route.ts.
// Earlier revisions of this file posted JSON and asserted only status codes,
// which passed without ever exercising validation. These cases assert the
// documented error codes so a broken payload contract fails loudly.
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import { POST, DELETE } from "@/app/api/admin/upload/route";

vi.mock("@/lib/infra/supabase/currentUser", () => {
  return {
    getCurrentUser: vi.fn(),
    getCurrentUserResultCached: vi.fn(),
  };
});
vi.mock("@/lib/infra/supabase/storage.repo", () => {
  return {
    createStorageRepository: vi.fn(),
  };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import { createStorageRepository } from "@/lib/infra/supabase/storage.repo";

const adminUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "admin" as const },
};
const customerUser = {
  status: "ok" as const,
  user: { id: "u" },
  profile: { id: "p", role: "customer" as const },
};
const signedOut = { status: "no-user" as const };

function mockUser(user: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(user);
}

/** Builds a real multipart request so the route's formData() path runs. */
function makeMultipart(fields: Record<string, string | File | null>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === null) continue;
    if (value instanceof File) form.append(key, value);
    else form.append(key, value);
  }
  return new Request("http://localhost/api/admin/upload", { method: "POST", body: form });
}

function imageFile(type = "image/png", sizeBytes = 32) {
  // A File whose byte length matches sizeBytes so MAX_UPLOAD_SIZE_BYTES is testable.
  return new File([new Uint8Array(sizeBytes)], "photo.png", { type });
}

function validFields(overrides: Record<string, string | File | null> = {}) {
  return {
    bucket: "service-images",
    entityId: "11111111-1111-4111-8111-111111111111",
    file: imageFile(),
    ...overrides,
  };
}

function makeDelete(body: unknown): NextRequest {
  return new Request("http://localhost/api/admin/upload", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as NextRequest;
}

describe("API layer – admin upload POST (multipart)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await POST(makeMultipart(validFields()));
    expect(res.status).toBe(401);
  });

  it("returns 403 when authenticated but not admin", async () => {
    mockUser(customerUser);
    const res = await POST(makeMultipart(validFields()));
    expect(res.status).toBe(403);
  });

  it("returns INVALID_BUCKET when the bucket is missing", async () => {
    mockUser(adminUser);
    const res = await POST(makeMultipart(validFields({ bucket: null })));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      error: { code: "INVALID_BUCKET" },
    });
  });

  it("returns INVALID_BUCKET for an unknown bucket value", async () => {
    mockUser(adminUser);
    const res = await POST(makeMultipart(validFields({ bucket: "not-a-bucket" })));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      error: { code: "INVALID_BUCKET" },
    });
  });

  it("returns MISSING_FILE when no file part is present", async () => {
    mockUser(adminUser);
    const res = await POST(makeMultipart(validFields({ file: null })));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({ error: { code: "MISSING_FILE" } });
  });

  it("returns FILE_TOO_LARGE above the 2MB limit", async () => {
    mockUser(adminUser);
    const big = imageFile("image/png", 2 * 1024 * 1024 + 1);
    const res = await POST(makeMultipart(validFields({ file: big })));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({ error: { code: "FILE_TOO_LARGE" } });
  });

  it("accepts a file exactly at the 2MB limit", async () => {
    mockUser(adminUser);
    (createStorageRepository as ReturnType<typeof vi.fn>).mockReturnValue({
      uploadFile: vi.fn().mockResolvedValue("https://cdn.test/x.png"),
      deleteFile: vi.fn(),
    });
    const atLimit = imageFile("image/png", 2 * 1024 * 1024);
    const res = await POST(makeMultipart(validFields({ file: atLimit })));
    expect(res.status).toBe(201);
  });

  it("returns INVALID_TYPE for a non-image MIME type", async () => {
    mockUser(adminUser);
    const res = await POST(
      makeMultipart(validFields({ file: imageFile("text/plain", 10) })),
    );
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({ error: { code: "INVALID_TYPE" } });
  });

  it("returns MISSING_ENTITY_ID when entityId is absent", async () => {
    mockUser(adminUser);
    const res = await POST(makeMultipart(validFields({ entityId: null })));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      error: { code: "MISSING_ENTITY_ID" },
    });
  });

  it("returns MISSING_ENTITY_ID when entityId is whitespace only", async () => {
    mockUser(adminUser);
    const res = await POST(makeMultipart(validFields({ entityId: "   " })));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      error: { code: "MISSING_ENTITY_ID" },
    });
  });

  it("uploads to the bucket and returns 201 with the public url", async () => {
    mockUser(adminUser);
    const uploadFile = vi.fn().mockResolvedValue("https://cdn.test/service-images/x.png");
    (createStorageRepository as ReturnType<typeof vi.fn>).mockReturnValue({
      uploadFile,
      deleteFile: vi.fn(),
    });

    const res = await POST(makeMultipart(validFields()));
    expect(res.status).toBe(201);
    await expect(res.json()).resolves.toMatchObject({
      url: "https://cdn.test/service-images/x.png",
      bucket: "service-images",
    });

    const [bucket, filename, , mime] = uploadFile.mock.calls[0];
    expect(bucket).toBe("service-images");
    expect(filename).toMatch(/^service-11111111-1111-4111-8111-111111111111-\d+\.png$/);
    expect(mime).toBe("image/png");
  });

  it("maps a storage failure to a 500 response", async () => {
    mockUser(adminUser);
    (createStorageRepository as ReturnType<typeof vi.fn>).mockReturnValue({
      uploadFile: vi.fn().mockRejectedValue(new Error("storage down")),
      deleteFile: vi.fn(),
    });
    const res = await POST(makeMultipart(validFields()));
    expect(res.status).toBe(500);
  });
});

describe("API layer – admin upload DELETE", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockUser(signedOut);
    const res = await DELETE(
      makeDelete({ url: "https://cdn.test/a.png", bucket: "service-images" }),
    );
    expect(res.status).toBe(401);
  });

  it("returns 403 when authenticated but not admin", async () => {
    mockUser(customerUser);
    const res = await DELETE(
      makeDelete({ url: "https://cdn.test/a.png", bucket: "service-images" }),
    );
    expect(res.status).toBe(403);
  });

  it("returns 400 when the url is not a valid URL", async () => {
    mockUser(adminUser);
    const res = await DELETE(makeDelete({ url: "not-a-url", bucket: "service-images" }));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("returns 400 when the bucket is invalid", async () => {
    mockUser(adminUser);
    const res = await DELETE(
      makeDelete({ url: "https://cdn.test/a.png", bucket: "nope" }),
    );
    expect(res.status).toBe(400);
  });

  it("deletes the derived filename from the url", async () => {
    mockUser(adminUser);
    const deleteFile = vi.fn().mockResolvedValue(undefined);
    (createStorageRepository as ReturnType<typeof vi.fn>).mockReturnValue({
      uploadFile: vi.fn(),
      deleteFile,
    });

    const res = await DELETE(
      makeDelete({
        url: "https://cdn.test/service-images/service-abc-123.png",
        bucket: "service-images",
      }),
    );
    expect(res.status).toBe(200);
    expect(deleteFile).toHaveBeenCalledWith("service-images", "service-abc-123.png");
  });
});