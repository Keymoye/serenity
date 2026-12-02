import { z } from "zod";
import type {
  ServiceId,
  TherapistId,
  TimeSlotId,
  BookingId,
  ProfileId,
} from "./brand";
import {
  bookingConfirmSchema as baseBookingConfirmSchema,
  type BookingConfirmInput as BaseBookingConfirmInput,
} from "../utils/validation";

export type BookingStatus = "confirmed" | "cancelled" | "pending" | "completed" | "no_show";

export interface Booking {
  id: BookingId;
  customer_id: ProfileId;
  service_id: ServiceId;
  therapist_id: TherapistId | null;
  time_slot_id: TimeSlotId;
  status: BookingStatus;
  reference_code: string;
  notes: string | null;
  created_at: string;
}

export interface BookingSummary {
  id: BookingId;
  service_id: ServiceId;
  therapist_id: TherapistId | null;
  time_slot_id: TimeSlotId;
  status: BookingStatus;
  reference_code: string;
  created_at: string;
}

export const bookingConfirmSchema = baseBookingConfirmSchema;

export type BookingConfirmInput = BaseBookingConfirmInput &
  z.infer<typeof bookingConfirmSchema>;
