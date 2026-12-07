import type { TimeSlotId, TherapistId } from "./brand";

export interface TimeSlot {
  id: TimeSlotId;
  therapist_id: TherapistId;
  start_time: string;
  end_time: string;
  is_available: boolean;
  locked_until: string | null;
  /**
   * The auth user id that currently holds the lock, or null when the slot
   * is not locked. Ownership prevents one user from confirming a lock that
   * another user placed (S2).
   */
  locked_by: string | null;
}