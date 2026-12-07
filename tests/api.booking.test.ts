// tests/api.booking.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST as availabilityPOST } from "@/app/api/booking/availability/route";
import { POST as lockPOST } from "@/app/api/booking/lock/route";
import { POST as confirmPOST } from "@/app/api/booking/confirm/route";
import { ValidationError, ConflictError } from "@/lib/domain/errors";

// The routes call requireCustomer() from the auth facade, which in turn calls
// getCurrentUserResultCached() from the infra layer. We mock that infra
// function; the facade does the guard logic for real.
vi.mock("@/lib/infra/supabase/currentUser", () => {
  return {
    getCurrentUser: vi.fn(),
    getCurrentUserResultCached: vi.fn(),
  };
});

vi.mock("@/lib/application/booking.service", () => {
  return {
    getAvailability: vi.fn(),
    lockSlot: vi.fn(),
    confirmBooking: vi.fn(),
  };
});

// Rate limiting — by default allow; specific tests flip `blocked` to true.
vi.mock("@/lib/infra/upstash/ratelimit", () => {
  return {
    authRatelimit: null,
    bookingRatelimit: null,
    checkRateLimit: vi.fn(),
  };
});

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import { getAvailability, lockSlot, confirmBooking } from "@/lib/application/booking.service";
import { checkRateLimit } from "@/lib/infra/upstash/ratelimit";

const signedIn = (userId = "u", profileId = "p") => ({
  status: "ok" as const,
  user: { id: userId },
  profile: { id: profileId, role: "customer" as const },
});
const signedOut = { status: "no-user" as const };

function mockUser(user: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(user);
}

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("API layer – booking routes with mocked services", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    // Default: rate limiting allows the request.
    (checkRateLimit as ReturnType<typeof vi.fn>).mockResolvedValue({
      blocked: false,
      headers: {},
    });
  });

  // --- availability ---
  describe("POST /api/booking/availability", () => {
    it("returns slots when service succeeds", async () => {
      mockUser(signedIn("u1", "p1"));
      (getAvailability as ReturnType<typeof vi.fn>).mockResolvedValue([{ id: "1" }]);

      const res = await availabilityPOST(makeRequest({ serviceId: "s", therapistId: "t", date: "2026-03-03" }));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json).toEqual({ slots: [{ id: "1" }] });
    });

    it("returns 401 when user is unauthorized", async () => {
      mockUser(signedOut);
      const res = await availabilityPOST(makeRequest({}));
      expect(res.status).toBe(401);
    });

    it("maps service ValidationError to 400", async () => {
      mockUser(signedIn());
      (getAvailability as ReturnType<typeof vi.fn>).mockRejectedValue(new ValidationError("bad"));
      const res = await availabilityPOST(makeRequest({ serviceId: "", therapistId: "" }));
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json).toEqual({
        success: false,
        error: { code: "VALIDATION_ERROR", message: expect.any(String) },
      });
    });

    it("returns 200 when therapistId is omitted (any therapist)", async () => {
      mockUser(signedIn("u1", "p1"));
      (getAvailability as ReturnType<typeof vi.fn>).mockResolvedValue([{ id: "1" }, { id: "2" }]);

      const res = await availabilityPOST(makeRequest({ serviceId: "s", date: "2026-03-03" }));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json).toEqual({ slots: [{ id: "1" }, { id: "2" }] });
      expect(getAvailability).toHaveBeenCalledWith(
        expect.objectContaining({ serviceId: expect.anything(), therapistId: undefined, date: "2026-03-03" }),
        expect.anything(),
      );
    });

    it("returns 400 when therapistId is empty string", async () => {
      mockUser(signedIn("u1", "p1"));
      const res = await availabilityPOST(makeRequest({ serviceId: "s", therapistId: "", date: "2026-03-03" }));
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json).toEqual({
        success: false,
        error: { code: "VALIDATION_ERROR", message: expect.any(String) },
      });
      expect(getAvailability).not.toHaveBeenCalled();
    });
  });

  // --- lock ---
  describe("POST /api/booking/lock", () => {
    const slotUuid = "3f1e0b9c-2a4d-4e5f-9c6b-7d8e9f0a1b2c";

    it("responds success when lockSlot resolves", async () => {
      mockUser(signedIn());
      (lockSlot as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
      const res = await lockPOST(makeRequest({ timeSlotId: slotUuid }));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json).toEqual({ success: true });
    });

    it("maps service ConflictError to 409", async () => {
      mockUser(signedIn());
      (lockSlot as ReturnType<typeof vi.fn>).mockRejectedValue(new ConflictError("SLOT_TAKEN"));
      const res = await lockPOST(makeRequest({ timeSlotId: slotUuid }));
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json).toEqual({
        success: false,
        error: { code: "SLOT_TAKEN", message: expect.any(String) },
      });
    });

    it("returns 401 when unauthenticated", async () => {
      mockUser(signedOut);
      const res = await lockPOST(makeRequest({ timeSlotId: slotUuid }));
      expect(res.status).toBe(401);
    });

    it("returns 400 when timeSlotId is not a UUID", async () => {
      mockUser(signedIn());
      const res = await lockPOST(makeRequest({ timeSlotId: "not-a-uuid" }));
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.code).toBe("VALIDATION_ERROR");
      expect(lockSlot).not.toHaveBeenCalled();
    });

    it("returns 429 when rate limited (S4)", async () => {
      mockUser(signedIn());
      (checkRateLimit as ReturnType<typeof vi.fn>).mockResolvedValue({
        blocked: true,
        headers: { "X-RateLimit-Limit": "20" },
      });
      const res = await lockPOST(makeRequest({ timeSlotId: slotUuid }));
      expect(res.status).toBe(429);
      const json = await res.json();
      expect(json.error.code).toBe("RATE_LIMITED");
    });

    it("returns 403 when Origin does not match host (S5)", async () => {
      mockUser(signedIn());
      const res = await lockPOST(
        makeRequest({ timeSlotId: slotUuid }, { origin: "http://evil.com" }),
      );
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.error.code).toBe("FORBIDDEN");
    });
  });

  // --- confirm ---
  describe("POST /api/booking/confirm", () => {
    it("validates body and returns booking when service succeeds", async () => {
      mockUser(signedIn());
      (confirmBooking as ReturnType<typeof vi.fn>).mockResolvedValue({ booking: { id: "b" }, referenceCode: "XYZ" });
      const res = await confirmPOST(makeRequest({ serviceId: "s", therapistId: "t", timeSlotId: "ts" }));
      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.booking).toEqual({ id: "b" });
      expect(json.referenceCode).toBe("XYZ");
    });

    it("returns 400 when body fails Zod validation", async () => {
      mockUser(signedIn());
      const res = await confirmPOST(makeRequest({ serviceId: "" }));
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json).toEqual({
        success: false,
        error: { code: "VALIDATION_ERROR", message: expect.any(String) },
      });
    });

    it("maps service error to status", async () => {
      mockUser(signedIn());
      (confirmBooking as ReturnType<typeof vi.fn>).mockRejectedValue(new ConflictError("SLOT_ALREADY_BOOKED"));
      const res = await confirmPOST(makeRequest({ serviceId: "s", therapistId: "t", timeSlotId: "ts" }));
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json).toEqual({
        success: false,
        error: { code: "SLOT_ALREADY_BOOKED", message: expect.any(String) },
      });
    });

    it("returns 401 when unauthenticated", async () => {
      mockUser(signedOut);
      const res = await confirmPOST(makeRequest({ serviceId: "s" }));
      expect(res.status).toBe(401);
    });

    it("returns 429 when rate limited (S4)", async () => {
      mockUser(signedIn());
      (checkRateLimit as ReturnType<typeof vi.fn>).mockResolvedValue({
        blocked: true,
        headers: {},
      });
      const res = await confirmPOST(makeRequest({ serviceId: "s", therapistId: "t", timeSlotId: "ts" }));
      expect(res.status).toBe(429);
      const json = await res.json();
      expect(json.error.code).toBe("RATE_LIMITED");
    });

    it("returns 403 when Origin does not match host (S5)", async () => {
      mockUser(signedIn());
      const res = await confirmPOST(
        makeRequest({ serviceId: "s", therapistId: "t", timeSlotId: "ts" }, { origin: "http://evil.com" }),
      );
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.error.code).toBe("FORBIDDEN");
    });
  });
});