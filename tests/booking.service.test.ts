import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  confirmBooking,
  getAvailability,
  listCustomerBookings,
  lockSlot,
} from "@/lib/application/booking.service";
import type { BookingDependencies } from "@/lib/application/booking.service";
import { ConflictError, ValidationError } from "@/lib/domain/errors";
import { toServiceId, toTherapistId, toTimeSlotId, toProfileId } from "@/lib/domain/brand";

const ctx = { userId: "u1", customerProfileId: toProfileId("p1") };

function createDeps(overrides: Partial<BookingDependencies> = {}): BookingDependencies {
  return {
    timeSlotRepo: {
      findForTherapistOnDate: vi.fn().mockResolvedValue([]),
      findForServiceOnDate: vi.fn().mockResolvedValue([]),
      lockSlot: vi.fn().mockResolvedValue(true),
      tryMarkAsBooked: vi.fn().mockResolvedValue(true),
      setAvailable: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn(),
      listTimeSlots: vi.fn(),
      createTimeSlot: vi.fn(),
      deleteTimeSlot: vi.fn(),
      reopenTimeSlot: vi.fn().mockResolvedValue(true),
    },
    bookingRepo: {
      createBooking: vi.fn().mockResolvedValue({ id: "b1" }),
      listCustomerBookingRows: vi.fn().mockResolvedValue([]),
      listBookings: vi.fn().mockResolvedValue([]),
      listAdminBookingRows: vi.fn().mockResolvedValue([]),
      countBookingsSince: vi.fn().mockResolvedValue(0),
      countConfirmedBookingsWithSlotBetween: vi.fn().mockResolvedValue(0),
      findBookingById: vi.fn().mockResolvedValue(null),
      findBookingIdByTimeSlotId: vi.fn().mockResolvedValue(null),
      updateBooking: vi.fn().mockResolvedValue({} as any),
      deleteBooking: vi.fn().mockResolvedValue(undefined),
      cancelCustomerBooking: vi.fn().mockResolvedValue(null),
    },
    serviceRepo: {
      isTherapistAssignedToService: vi.fn().mockResolvedValue(true),
      listActiveServices: vi.fn().mockResolvedValue([]),
      listPublicServiceSummaries: vi.fn().mockResolvedValue([]),
      getPublicServiceDetail: vi.fn().mockResolvedValue({ service: null, images: [], therapists: [] }),
      listTherapistsForService: vi.fn().mockResolvedValue([]),
      listServicesForTherapist: vi.fn().mockResolvedValue([]),
      listAllServicesWithFirstImage: vi.fn().mockResolvedValue([]),
      listAllServices: vi.fn().mockResolvedValue([]),
      createService: vi.fn().mockResolvedValue({} as any),
      updateService: vi.fn().mockResolvedValue({} as any),
      deleteService: vi.fn().mockResolvedValue(undefined),
      assignServicesToTherapist: vi.fn().mockResolvedValue(undefined),
      assignTherapistsToService: vi.fn().mockResolvedValue(undefined),
      listAllServicesAdmin: vi.fn().mockResolvedValue([]),
      listAllTherapistsAdmin: vi.fn().mockResolvedValue([]),
      addServiceImage: vi.fn().mockResolvedValue({} as any),
      deleteServiceImage: vi.fn().mockResolvedValue(undefined),
      listServiceImages: vi.fn().mockResolvedValue([]),
    },
    ...overrides,
  } as BookingDependencies;
}

describe("booking.service", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-03T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("getAvailability queries the requested calendar day verbatim (no UTC round-trip)", async () => {
    const deps = createDeps();
    await getAvailability(
      { serviceId: toServiceId("s1"), date: "2026-03-05" },
      { userId: "u1" },
      deps,
    );
    // The day key must be used as-is. Round-tripping through `new Date(...)`
    // shifts it back a day in negative-offset timezones and returns no slots.
    expect(deps.timeSlotRepo.findForServiceOnDate).toHaveBeenCalledWith(
      "s1",
      "2026-03-05T00:00:00.000Z",
      "2026-03-05T23:59:59.999Z",
    );
  });

  it("lockSlot throws ValidationError when missing timeSlotId", async () => {
    const deps = createDeps();
    await expect(
      lockSlot({ timeSlotId: toTimeSlotId("") }, ctx, deps),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("lockSlot passes the user id to the repository (S2)", async () => {
    const deps = createDeps();
    await lockSlot({ timeSlotId: toTimeSlotId("ts1") }, ctx, deps);
    expect(deps.timeSlotRepo.lockSlot).toHaveBeenCalledWith(
      "ts1",
      expect.any(String),
      expect.any(String),
      "u1",
    );
  });

  it("lockSlot throws ConflictError SLOT_TAKEN when repo can't lock", async () => {
    const deps = createDeps();
    deps.timeSlotRepo.lockSlot = vi.fn().mockResolvedValue(false);

    await expect(
      lockSlot({ timeSlotId: toTimeSlotId("ts1") }, ctx, deps),
    ).rejects.toMatchObject({ code: "SLOT_TAKEN" });
  });

  it("confirmBooking gates with atomic slot update", async () => {
    const deps = createDeps();
    deps.timeSlotRepo.tryMarkAsBooked = vi.fn().mockResolvedValue(false);

    await expect(
      confirmBooking(
        { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), timeSlotId: toTimeSlotId("ts1"), notes: "" },
        ctx,
        deps,
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("confirmBooking only lets the lock owner confirm (S2)", async () => {
    const deps = createDeps();
    await confirmBooking(
      { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), timeSlotId: toTimeSlotId("ts1"), notes: "" },
      ctx,
      deps,
    );
    // the ownership gate must be checked against the requesting user
    expect(deps.timeSlotRepo.tryMarkAsBooked).toHaveBeenCalledWith("ts1", "u1");
  });

  it("confirmBooking rejects a lock held by another user (S2)", async () => {
    const deps = createDeps({
      timeSlotRepo: {
        ...createDeps().timeSlotRepo,
        // simulates the DB gate: slot is locked by u2, so u1 cannot confirm
        tryMarkAsBooked: vi.fn().mockResolvedValue(false),
      },
    });

    await expect(
      confirmBooking(
        { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), timeSlotId: toTimeSlotId("ts1"), notes: "" },
        ctx,
        deps,
      ),
    ).rejects.toMatchObject({ code: "SLOT_ALREADY_BOOKED" });
  });

  it("confirmBooking rolls back slot availability when insert fails", async () => {
    const deps = createDeps();
    deps.bookingRepo.createBooking = vi.fn().mockRejectedValue(new Error("db down"));

    await expect(
      confirmBooking(
        { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), timeSlotId: toTimeSlotId("ts1"), notes: "" },
        ctx,
        deps,
      ),
    ).rejects.toMatchObject({ code: "INSERT_FAILED" });

    expect(deps.timeSlotRepo.setAvailable).toHaveBeenCalledWith("ts1");
  });

  it("confirmBooking prevents duplicate bookings under concurrent confirmation (NFR-082)", async () => {
    const deps = createDeps();
    // Simulate the DB atomic gate: first caller wins, second is rejected
    deps.timeSlotRepo.tryMarkAsBooked = vi.fn()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const results = await Promise.allSettled([
      confirmBooking(
        { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), timeSlotId: toTimeSlotId("ts1"), notes: "" },
        ctx,
        deps,
      ),
      confirmBooking(
        { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), timeSlotId: toTimeSlotId("ts1"), notes: "" },
        ctx,
        deps,
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({ code: "SLOT_ALREADY_BOOKED" });
    expect(deps.bookingRepo.createBooking).toHaveBeenCalledTimes(1);
  });

  it("getAvailability filters by availability and lock expiry", async () => {
    const deps = createDeps({
      serviceRepo: {
        ...createDeps().serviceRepo,
        isTherapistAssignedToService: vi.fn().mockResolvedValue(true),
      },
      timeSlotRepo: {
        ...createDeps().timeSlotRepo,
        findForTherapistOnDate: vi.fn().mockResolvedValue([
          {
            id: "a",
            therapist_id: "t1",
            start_time: "2026-03-03T10:00:00.000Z",
            end_time: "2026-03-03T11:00:00.000Z",
            is_available: true,
            locked_until: null,
            locked_by: null,
          },
          {
            id: "b",
            therapist_id: "t1",
            start_time: "2026-03-03T11:00:00.000Z",
            end_time: "2026-03-03T12:00:00.000Z",
            is_available: true,
            locked_until: "2026-03-03T12:30:00.000Z",
            locked_by: null,
          },
          {
            id: "c",
            therapist_id: "t1",
            start_time: "2026-03-03T12:00:00.000Z",
            end_time: "2026-03-03T13:00:00.000Z",
            is_available: false,
            locked_until: null,
            locked_by: null,
          },
        ]),
      },
    });

    const slots = await getAvailability(
      { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), date: "2026-03-03" },
      { userId: "u1" },
      deps,
    );

    // slot b is locked into the future (not bookable); slot c is not available
    expect(slots.map((s) => s.id)).toEqual(["a"]);
  });

  it("getAvailability hides slots locked by other users but shows own (S2)", async () => {
    const deps = createDeps({
      serviceRepo: {
        ...createDeps().serviceRepo,
        isTherapistAssignedToService: vi.fn().mockResolvedValue(true),
      },
      timeSlotRepo: {
        ...createDeps().timeSlotRepo,
        findForTherapistOnDate: vi.fn().mockResolvedValue([
          {
            id: "free",
            therapist_id: "t1",
            start_time: "2026-03-03T10:00:00.000Z",
            end_time: "2026-03-03T11:00:00.000Z",
            is_available: true,
            locked_until: null,
            locked_by: null,
          },
          {
            id: "mine",
            therapist_id: "t1",
            start_time: "2026-03-03T11:00:00.000Z",
            end_time: "2026-03-03T12:00:00.000Z",
            is_available: true,
            locked_until: "2026-03-03T12:30:00.000Z",
            locked_by: "u1",
          },
          {
            id: "theirs",
            therapist_id: "t1",
            start_time: "2026-03-03T12:00:00.000Z",
            end_time: "2026-03-03T13:00:00.000Z",
            is_available: true,
            locked_until: "2026-03-03T12:30:00.000Z",
            locked_by: "u2",
          },
          {
            id: "theirs-expired",
            therapist_id: "t1",
            start_time: "2026-03-03T13:00:00.000Z",
            end_time: "2026-03-03T14:00:00.000Z",
            is_available: true,
            locked_until: "2026-03-03T11:00:00.000Z",
            locked_by: "u2",
          },
        ]),
      },
    });

    const slots = await getAvailability(
      { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), date: "2026-03-03" },
      { userId: "u1" },
      deps,
    );

    // own lock still visible; foreign active lock hidden; foreign expired lock
    // visible again; free slot visible
    expect(slots.map((s) => s.id)).toEqual(["free", "mine", "theirs-expired"]);
  });

  it("getAvailability throws THERAPIST_NOT_ASSIGNED when therapist not linked", async () => {
    const deps = createDeps();
    deps.serviceRepo.isTherapistAssignedToService = vi.fn().mockResolvedValue(false);

    await expect(
      getAvailability(
        { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), date: "2026-03-03" },
        { userId: "u1" },
        deps,
      ),
    ).rejects.toMatchObject({ code: "THERAPIST_NOT_ASSIGNED" });
  });

  it("getAvailability hides a slot locked by another user", async () => {
    const deps = createDeps();
    const future = new Date(Date.now() + 30_000).toISOString();
    deps.timeSlotRepo.findForTherapistOnDate = vi.fn().mockResolvedValue([
      {
        id: toTimeSlotId("ts1"),
        therapist_id: toTherapistId("t1"),
        start_time: "2026-03-03T10:00:00.000Z",
        end_time: "2026-03-03T10:30:00.000Z",
        is_available: true,
        locked_until: future,
        locked_by: "someone-else",
      },
    ]);
    deps.serviceRepo.isTherapistAssignedToService = vi.fn().mockResolvedValue(true);

    const slots = await getAvailability(
      { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), date: "2026-03-03" },
      { userId: "u1" },
      deps,
    );
    expect(slots).toEqual([]);
  });

  it("getAvailability shows a slot locked by the current user", async () => {
    const deps = createDeps();
    const future = new Date(Date.now() + 30_000).toISOString();
    deps.timeSlotRepo.findForTherapistOnDate = vi.fn().mockResolvedValue([
      {
        id: toTimeSlotId("ts1"),
        therapist_id: toTherapistId("t1"),
        start_time: "2026-03-03T10:00:00.000Z",
        end_time: "2026-03-03T10:30:00.000Z",
        is_available: true,
        locked_until: future,
        locked_by: "u1",
      },
    ]);
    deps.serviceRepo.isTherapistAssignedToService = vi.fn().mockResolvedValue(true);

    const slots = await getAvailability(
      { serviceId: toServiceId("s1"), therapistId: toTherapistId("t1"), date: "2026-03-03" },
      { userId: "u1" },
      deps,
    );
    expect(slots.map((s) => s.id)).toEqual([toTimeSlotId("ts1")]);
  });

  it("listCustomerBookings calls repository with profile id", async () => {
    const deps = createDeps();
    await listCustomerBookings(ctx, deps);
    expect(deps.bookingRepo.listCustomerBookingRows).toHaveBeenCalledWith("p1");
  });
});