/**
 * Branded ID types for the booking domain.
 *
 * A branded type is a `string` that carries a unique phantom property, so
 * the compiler can tell IDs of different entities apart. A plain `string`
 * is still assignable to a branded type (so existing call sites keep
 * working), but one branded type is NOT assignable to another — which
 * catches accidental cross-entity ID mixups at compile time.
 *
 * Use the `to*Id` helpers at the boundaries where raw strings enter the
 * system (API routes, URL params, DB rows) and the `*IdToString` helpers
 * where a branded ID must become a plain string (DB queries, logs, URLs).
 */

export type ServiceId = string & { readonly __brand: "ServiceId" };
export type TherapistId = string & { readonly __brand: "TherapistId" };
export type TimeSlotId = string & { readonly __brand: "TimeSlotId" };
export type BookingId = string & { readonly __brand: "BookingId" };
export type ProfileId = string & { readonly __brand: "ProfileId" };

export function toServiceId(id: string): ServiceId {
  return id as ServiceId;
}
export function toTherapistId(id: string): TherapistId {
  return id as TherapistId;
}
export function toTimeSlotId(id: string): TimeSlotId {
  return id as TimeSlotId;
}
export function toBookingId(id: string): BookingId {
  return id as BookingId;
}
export function toProfileId(id: string): ProfileId {
  return id as ProfileId;
}

export function serviceIdToString(id: ServiceId): string {
  return id;
}
export function therapistIdToString(id: TherapistId): string {
  return id;
}
export function timeSlotIdToString(id: TimeSlotId): string {
  return id;
}
export function bookingIdToString(id: BookingId): string {
  return id;
}
export function profileIdToString(id: ProfileId): string {
  return id;
}
