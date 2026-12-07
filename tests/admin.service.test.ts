// tests/admin.service.test.ts
//
// Unit tests for the admin application layer (`lib/application/admin.service.ts`).
//
// Architectural boundary: the repositories are the ports of the hexagonal
// layer, so they are the correct thing to mock here. `assertAdmin` is NOT
// mocked — it runs for real, which is the whole point of the authorization
// cases below.
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  addServiceImageAdmin,
  assignServicesToTherapistAdmin,
  assignTherapistsToServiceAdmin,
  createServiceAdmin,
  createTherapistAdmin,
  createTimeSlotAdmin,
  deleteBookingAdmin,
  deleteServiceAdmin,
  deleteServiceImageAdmin,
  deleteTherapistAdmin,
  deleteTimeSlotAdmin,
  getAdminMetrics,
  listAdminBookingRows,
  listAllServicesForAssignment,
  listAllTherapistsForAssignment,
  listBookingsAdmin,
  listMessagesAdmin,
  listServiceImagesAdmin,
  listServices,
  listTherapistsAdmin,
  listTimeSlotsAdmin,
  toggleMessageReadAdmin,
  updateBookingStatusAdmin,
  updateServiceAdmin,
  updateTherapistAdmin,
  updateTimeSlotAdmin,
  type AdminContext,
  type AdminDependencies,
} from "@/lib/application/admin.service";
import { UnauthorizedError, ValidationError } from "@/lib/domain/errors";

const ADMIN: AdminContext = { userId: "u1", role: "admin" };
const CUSTOMER: AdminContext = { userId: "u2", role: "customer" };
const GUEST: AdminContext = { userId: "", role: "guest" };

/**
 * Full `AdminDependencies` stub. Every method is a `vi.fn()` so tests can
 * assert both the returned value and the exact payload handed to the port.
 */
function createDeps(
  overrides: Partial<Record<keyof AdminDependencies, unknown>> = {},
): AdminDependencies {
  return {
    serviceRepo: {
      listAllServices: vi.fn().mockResolvedValue([]),
      listAllServicesWithFirstImage: vi.fn().mockResolvedValue([]),
      createService: vi.fn().mockResolvedValue({ id: "s1" }),
      updateService: vi.fn().mockResolvedValue({ id: "s1" }),
      deleteService: vi.fn().mockResolvedValue(undefined),
      assignServicesToTherapist: vi.fn().mockResolvedValue(undefined),
      assignTherapistsToService: vi.fn().mockResolvedValue(undefined),
      listAllServicesAdmin: vi.fn().mockResolvedValue([]),
      listAllTherapistsAdmin: vi.fn().mockResolvedValue([]),
      addServiceImage: vi.fn().mockResolvedValue({ id: "img1" }),
      deleteServiceImage: vi.fn().mockResolvedValue(undefined),
      listServiceImages: vi.fn().mockResolvedValue([]),
    },
    therapistRepo: {
      listTherapists: vi.fn().mockResolvedValue([]),
      createTherapist: vi.fn().mockResolvedValue({ id: "t1" }),
      updateTherapist: vi.fn().mockResolvedValue({ id: "t1" }),
      deleteTherapist: vi.fn().mockResolvedValue(undefined),
    },
    bookingRepo: {
      listBookings: vi.fn().mockResolvedValue([]),
      listAdminBookingRows: vi.fn().mockResolvedValue([]),
      countBookingsSince: vi.fn().mockResolvedValue(0),
      countConfirmedBookingsWithSlotBetween: vi.fn().mockResolvedValue(0),
      updateBooking: vi.fn().mockResolvedValue({ id: "b1" }),
      deleteBooking: vi.fn().mockResolvedValue(undefined),
    },
    timeSlotRepo: {
      listTimeSlots: vi.fn().mockResolvedValue([]),
      createTimeSlot: vi.fn().mockResolvedValue(undefined),
      updateTimeSlot: vi.fn().mockResolvedValue(undefined),
      deleteTimeSlot: vi.fn().mockResolvedValue(undefined),
    },
    messageRepo: {
      listMessages: vi.fn().mockResolvedValue([]),
      countUnreadMessages: vi.fn().mockResolvedValue(0),
      setMessageRead: vi.fn().mockResolvedValue(undefined),
    },
    ...overrides,
  } as unknown as AdminDependencies;
}

/** Asserts the guard rejects a non-admin before any port is touched. */
async function expectUnauthorized(
  call: (deps: AdminDependencies) => Promise<unknown>,
  deps: AdminDependencies,
) {
  await expect(call(deps)).rejects.toBeInstanceOf(UnauthorizedError);
  for (const group of Object.values(deps)) {
    for (const fn of Object.values(group as Record<string, unknown>)) {
      if (typeof fn === "function" && "mock" in (fn as object)) {
        expect(fn).not.toHaveBeenCalled();
      }
    }
  }
}

describe("admin.service – authorization (assertAdmin)", () => {
  it("rejects every read for a customer", async () => {
    const deps = createDeps();
    await expectUnauthorized((d) => listServices(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listTherapistsAdmin(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listBookingsAdmin(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listAdminBookingRows(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listTimeSlotsAdmin(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listMessagesAdmin(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listAllServicesForAssignment(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listAllTherapistsForAssignment(CUSTOMER, d), deps);
    await expectUnauthorized((d) => listServiceImagesAdmin("s1", CUSTOMER, d), deps);
    await expectUnauthorized((d) => getAdminMetrics(CUSTOMER, d), deps);
  });

  it("rejects every mutation for a customer, without writing", async () => {
    const deps = createDeps();
    await expectUnauthorized(
      (d) => createServiceAdmin({ name: "Massage", duration_minutes: 60, price: 100 }, CUSTOMER, d),
      deps,
    );
    await expectUnauthorized(
      (d) =>
        updateServiceAdmin(
          "s1",
          { name: "Massage", duration_minutes: 60, price: 100 },
          CUSTOMER,
          d,
        ),
      deps,
    );
    await expectUnauthorized((d) => deleteServiceAdmin("s1", CUSTOMER, d), deps);
    await expectUnauthorized(
      (d) =>
        createTherapistAdmin({ name: "Ada" }, CUSTOMER, d),
      deps,
    );
    await expectUnauthorized(
      (d) => updateTherapistAdmin("t1", { name: "Ada" }, CUSTOMER, d),
      deps,
    );
    await expectUnauthorized((d) => deleteTherapistAdmin("t1", CUSTOMER, d), deps);
    await expectUnauthorized(
      (d) =>
        updateBookingStatusAdmin({ bookingId: "b1", status: "confirmed" }, CUSTOMER, d),
      deps,
    );
    await expectUnauthorized((d) => deleteBookingAdmin("b1", CUSTOMER, d), deps);
    await expectUnauthorized(
      (d) =>
        createTimeSlotAdmin(
          { therapistId: "t1", start_time: "a", end_time: "b" },
          CUSTOMER,
          d,
        ),
      deps,
    );
    await expectUnauthorized((d) => updateTimeSlotAdmin({ id: "ts1", start_time: "a" }, CUSTOMER, d), deps);
    await expectUnauthorized((d) => deleteTimeSlotAdmin("ts1", CUSTOMER, d), deps);
    await expectUnauthorized(
      (d) => toggleMessageReadAdmin({ messageId: "m1", isRead: true }, CUSTOMER, d),
      deps,
    );
    await expectUnauthorized(
      (d) => assignServicesToTherapistAdmin("t1", ["s1"], CUSTOMER, d),
      deps,
    );
    await expectUnauthorized(
      (d) => assignTherapistsToServiceAdmin("s1", ["t1"], CUSTOMER, d),
      deps,
    );
    await expectUnauthorized(
      (d) =>
        addServiceImageAdmin({ image_url: "https://x.test/a.png" }, CUSTOMER, d),
      deps,
    );
    await expectUnauthorized(
      (d) => deleteServiceImageAdmin("img1", "s1", CUSTOMER, d),
      deps,
    );
  });

  it("rejects a guest", async () => {
    const deps = createDeps();
    await expectUnauthorized((d) => listServices(GUEST, d), deps);
  });

  it("reports the offending role on the error details", async () => {
    await expect(listServices(CUSTOMER, createDeps())).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      details: { role: "customer" },
    });
  });
});

describe("admin.service – services CRUD", () => {
  beforeEach(() => vi.resetAllMocks());

  it("lists services through the repository", async () => {
    const deps = createDeps();
    (deps.serviceRepo.listAllServices as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: "s1" },
    ]);
    await expect(listServices(ADMIN, deps)).resolves.toEqual([{ id: "s1" }]);
  });

  it("rejects a create with a blank name before touching the repo", async () => {
    const deps = createDeps();
    await expect(
      createServiceAdmin({ name: "", duration_minutes: 60, price: 10 }, ADMIN, deps),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(deps.serviceRepo.createService).not.toHaveBeenCalled();
  });

  it("defaults is_active to true and nulls empty optionals on create", async () => {
    const deps = createDeps();
    await createServiceAdmin(
      { name: "Massage", duration_minutes: 60, price: 100, category: "", description: "" },
      ADMIN,
      deps,
    );
    expect(deps.serviceRepo.createService).toHaveBeenCalledWith({
      name: "Massage",
      category: null,
      duration_minutes: 60,
      price: 100,
      description: null,
      is_active: true,
    });
  });

  it("preserves an explicit is_active=false on create", async () => {
    const deps = createDeps();
    await createServiceAdmin(
      { name: "Massage", duration_minutes: 60, price: 100, is_active: false },
      ADMIN,
      deps,
    );
    expect(deps.serviceRepo.createService).toHaveBeenCalledWith(
      expect.objectContaining({ is_active: false }),
    );
  });

  it("requires an id on update and delete", async () => {
    const deps = createDeps();
    await expect(
      updateServiceAdmin("", { name: "Massage", duration_minutes: 60, price: 1 }, ADMIN, deps),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(deleteServiceAdmin("", ADMIN, deps)).rejects.toBeInstanceOf(ValidationError);
    expect(deps.serviceRepo.updateService).not.toHaveBeenCalled();
    expect(deps.serviceRepo.deleteService).not.toHaveBeenCalled();
  });

  it("update writes description:null when the field is omitted (regression: F-3)", async () => {
    // The services page sends only is_active/name/category/duration/price when
    // toggling visibility, so an omitted description currently nulls the column.
    const deps = createDeps();
    await updateServiceAdmin(
      "s1",
      { name: "Massage", category: "Body", duration_minutes: 60, price: 100, is_active: false },
      ADMIN,
      deps,
    );
    const payload = (deps.serviceRepo.updateService as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(payload.description).toBeNull();
  });

  it("propagates repository failures unchanged", async () => {
    const deps = createDeps();
    (deps.serviceRepo.createService as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("db down"),
    );
    await expect(
      createServiceAdmin({ name: "Massage", duration_minutes: 60, price: 1 }, ADMIN, deps),
    ).rejects.toThrow("db down");
  });
});

describe("admin.service – therapists CRUD", () => {
  beforeEach(() => vi.resetAllMocks());

  it("requires a name and an id", async () => {
    const deps = createDeps();
    await expect(createTherapistAdmin({ name: "" }, ADMIN, deps)).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(
      updateTherapistAdmin("", { name: "Ada" }, ADMIN, deps),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(deleteTherapistAdmin("", ADMIN, deps)).rejects.toBeInstanceOf(ValidationError);
  });

  it("defaults is_active to true on create", async () => {
    const deps = createDeps();
    await createTherapistAdmin({ name: "Ada Lovelace" }, ADMIN, deps);
    expect(deps.therapistRepo.createTherapist).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Ada Lovelace", is_active: true, title: null }),
    );
  });

  it("deactivates through updateTherapist (partial update path)", async () => {
    const deps = createDeps();
    await updateTherapistAdmin("t1", { name: "Ada Lovelace", is_active: false }, ADMIN, deps);
    expect(deps.therapistRepo.updateTherapist).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ is_active: false }),
    );
  });
});

describe("admin.service – bookings", () => {
  beforeEach(() => vi.resetAllMocks());

  it("requires a bookingId before changing status", async () => {
    const deps = createDeps();
    await expect(
      updateBookingStatusAdmin({ bookingId: "", status: "confirmed" }, ADMIN, deps),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(deps.bookingRepo.updateBooking).not.toHaveBeenCalled();
  });

  it("writes the requested status verbatim (no transition guard)", async () => {
    // Documents current behaviour: BR-034/BR-035 transitions are not enforced
    // at the application layer.
    const deps = createDeps();
    await updateBookingStatusAdmin({ bookingId: "b1", status: "pending" }, ADMIN, deps);
    expect(deps.bookingRepo.updateBooking).toHaveBeenCalledWith("b1", { status: "pending" });
  });

  it("requires an id before deleting", async () => {
    const deps = createDeps();
    await expect(deleteBookingAdmin("", ADMIN, deps)).rejects.toBeInstanceOf(ValidationError);
    expect(deps.bookingRepo.deleteBooking).not.toHaveBeenCalled();
  });

  it("hard-deletes through the repository (documents F-7)", async () => {
    const deps = createDeps();
    await deleteBookingAdmin("b1", ADMIN, deps);
    expect(deps.bookingRepo.deleteBooking).toHaveBeenCalledWith("b1");
  });
});

describe("admin.service – time slots", () => {
  beforeEach(() => vi.resetAllMocks());

  it("rejects incomplete create input", async () => {
    const deps = createDeps();
    await expect(
      createTimeSlotAdmin({ therapistId: "", start_time: "a", end_time: "b" }, ADMIN, deps),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(deps.timeSlotRepo.createTimeSlot).not.toHaveBeenCalled();
  });

  it("creates with branded therapist id", async () => {
    const deps = createDeps();
    await createTimeSlotAdmin(
      { therapistId: "t1", start_time: "2026-03-05T09:00:00.000Z", end_time: "2026-03-05T10:00:00.000Z" },
      ADMIN,
      deps,
    );
    expect(deps.timeSlotRepo.createTimeSlot).toHaveBeenCalledWith({
      therapist_id: "t1",
      start_time: "2026-03-05T09:00:00.000Z",
      end_time: "2026-03-05T10:00:00.000Z",
    });
  });

  it("rejects an update with no fields", async () => {
    const deps = createDeps();
    await expect(updateTimeSlotAdmin({ id: "ts1" }, ADMIN, deps)).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(deps.timeSlotRepo.updateTimeSlot).not.toHaveBeenCalled();
  });

  it("sends only the provided fields on a partial update", async () => {
    const deps = createDeps();
    await updateTimeSlotAdmin({ id: "ts1", start_time: "2026-03-05T11:00:00.000Z" }, ADMIN, deps);
    expect(deps.timeSlotRepo.updateTimeSlot).toHaveBeenCalledWith("ts1", {
      start_time: "2026-03-05T11:00:00.000Z",
    });
  });

  it("requires an id before deleting", async () => {
    const deps = createDeps();
    await expect(deleteTimeSlotAdmin("", ADMIN, deps)).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("admin.service – messages", () => {
  beforeEach(() => vi.resetAllMocks());

  it("requires a messageId", async () => {
    const deps = createDeps();
    await expect(
      toggleMessageReadAdmin({ messageId: "", isRead: true }, ADMIN, deps),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(deps.messageRepo.setMessageRead).not.toHaveBeenCalled();
  });

  it("forwards the read flag", async () => {
    const deps = createDeps();
    await toggleMessageReadAdmin({ messageId: "m1", isRead: false }, ADMIN, deps);
    expect(deps.messageRepo.setMessageRead).toHaveBeenCalledWith("m1", false);
  });
});

describe("admin.service – assignments and service images", () => {
  beforeEach(() => vi.resetAllMocks());

  it("maps string ids to branded ids when assigning services", async () => {
    const deps = createDeps();
    await assignServicesToTherapistAdmin("t1", ["s1", "s2"], ADMIN, deps);
    expect(deps.serviceRepo.assignServicesToTherapist).toHaveBeenCalledWith("t1", ["s1", "s2"]);
  });

  it("clears assignments when given an empty array", async () => {
    const deps = createDeps();
    await assignServicesToTherapistAdmin("t1", [], ADMIN, deps);
    expect(deps.serviceRepo.assignServicesToTherapist).toHaveBeenCalledWith("t1", []);
  });

  it("maps therapist ids when assigning to a service", async () => {
    const deps = createDeps();
    await assignTherapistsToServiceAdmin("s1", ["t1"], ADMIN, deps);
    expect(deps.serviceRepo.assignTherapistsToService).toHaveBeenCalledWith("s1", ["t1"]);
  });

  it("ignores serviceId when deleting an image (documents F-4)", async () => {
    // deleteServiceImageAdmin accepts `serviceId` but never forwards it, so the
    // route cannot detect an image that belongs to a different service.
    const deps = createDeps();
    await deleteServiceImageAdmin("img1", "s-other", ADMIN, deps);
    expect(deps.serviceRepo.deleteServiceImage).toHaveBeenCalledWith("img1");
  });

  it("lists images for a service", async () => {
    const deps = createDeps();
    await listServiceImagesAdmin("s1", ADMIN, deps);
    expect(deps.serviceRepo.listServiceImages).toHaveBeenCalledWith("s1");
  });

  it("adds an image with the raw payload", async () => {
    const deps = createDeps();
    const input = { image_url: "https://cdn.test/a.png", sort_order: 1 };
    await addServiceImageAdmin(input, ADMIN, deps);
    expect(deps.serviceRepo.addServiceImage).toHaveBeenCalledWith(input);
  });
});

describe("admin.service – getAdminMetrics", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-15T12:00:00.000Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("aggregates the three counters and a 7-day series", async () => {
    const deps = createDeps();
    (deps.bookingRepo.countBookingsSince as ReturnType<typeof vi.fn>).mockResolvedValue(42);
    (deps.messageRepo.countUnreadMessages as ReturnType<typeof vi.fn>).mockResolvedValue(7);
    (deps.bookingRepo.countConfirmedBookingsWithSlotBetween as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(3) // upcomingToday
      .mockResolvedValue(1); // each of the 7 days

    const metrics = await getAdminMetrics(ADMIN, deps);

    expect(metrics.bookingsThisMonth).toBe(42);
    expect(metrics.unreadMessages).toBe(7);
    expect(metrics.upcomingToday).toBe(3);
    expect(metrics.bookingsLast7Days).toHaveLength(7);
    expect(metrics.bookingsLast7Days.every((d) => d.count === 1)).toBe(true);
  });

  it("queries the month from the local first day of the month", async () => {
    const deps = createDeps();
    await getAdminMetrics(ADMIN, deps);
    const since = (deps.bookingRepo.countBookingsSince as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(since).toBe("2026-03-01T00:00:00.000Z");
  });

  it("produces a contiguous 7-day window ending today", async () => {
    const deps = createDeps();
    const { bookingsLast7Days } = await getAdminMetrics(ADMIN, deps);
    expect(bookingsLast7Days.map((d) => d.date)).toEqual([
      "2026-03-09",
      "2026-03-10",
      "2026-03-11",
      "2026-03-12",
      "2026-03-13",
      "2026-03-14",
      "2026-03-15",
    ]);
  });

  it("returns zeros for an empty dataset", async () => {
    const metrics = await getAdminMetrics(ADMIN, createDeps());
    expect(metrics).toEqual({
      bookingsThisMonth: 0,
      upcomingToday: 0,
      unreadMessages: 0,
      bookingsLast7Days: expect.arrayContaining([{ date: "2026-03-15", count: 0 }]),
    });
  });

  it("uses a UTC-anchored day window (documents F-5 for UTC+3 locales)", async () => {
    const deps = createDeps();
    await getAdminMetrics(ADMIN, deps);
    const [start, end] = (
      deps.bookingRepo.countConfirmedBookingsWithSlotBetween as ReturnType<typeof vi.fn>
    ).mock.calls[0];
    expect(start).toBe("2026-03-15T00:00:00.000Z");
    expect(end).toBe("2026-03-15T23:59:59.999Z");
  });

  it("propagates a failed counter query", async () => {
    const deps = createDeps();
    (deps.bookingRepo.countBookingsSince as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("count failed"),
    );
    await expect(getAdminMetrics(ADMIN, deps)).rejects.toThrow("count failed");
  });
});