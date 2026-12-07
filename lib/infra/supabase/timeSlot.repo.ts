import type { TimeSlot } from "../../domain/timeSlot.types";
import type { TimeSlotId, TherapistId } from "../../domain/brand";
import { getSupabaseUserClient } from "./userClient";
import { getSupabaseAdminClient } from "@/lib/infra/supabase/adminClient";

export interface TimeSlotRepository {
  findById(id: TimeSlotId): Promise<TimeSlot | null>;
  findForTherapistOnDate(therapistId: TherapistId, startOfDayIso: string, endOfDayIso: string): Promise<TimeSlot[]>;
  findForServiceOnDate(serviceId: string, startOfDayIso: string, endOfDayIso: string): Promise<TimeSlot[]>;
  listTimeSlots(): Promise<TimeSlot[]>;
  createTimeSlot(payload: { therapist_id: TherapistId; start_time: string; end_time: string }): Promise<void>;
  updateTimeSlot(id: TimeSlotId, payload: { therapist_id?: TherapistId; start_time?: string; end_time?: string }): Promise<void>;
  deleteTimeSlot(id: TimeSlotId): Promise<void>;
  lockSlot(timeSlotId: TimeSlotId, lockUntilIso: string, nowIso: string, userId: string): Promise<boolean>;
  tryMarkAsBooked(timeSlotId: TimeSlotId, userId: string): Promise<boolean>;
  setAvailable(timeSlotId: TimeSlotId): Promise<void>;
  reopenTimeSlot(timeSlotId: TimeSlotId): Promise<boolean>;
}

export function createTimeSlotRepository(): TimeSlotRepository {
  return {
    async findById(id) {
      const supabase = await getSupabaseUserClient();
      const { data, error } = await supabase
        .from("time_slots")
        .select("id, therapist_id, start_time, end_time, is_available, locked_until, locked_by")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as TimeSlot | null) ?? null;
    },

    async findForTherapistOnDate(therapistId, startOfDayIso, endOfDayIso) {
      const supabase = await getSupabaseUserClient();
      const { data, error } = await supabase
        .from("time_slots")
        .select("id, therapist_id, start_time, end_time, is_available, locked_until, locked_by")
        .eq("therapist_id", therapistId)
        .gte("start_time", startOfDayIso)
        .lte("start_time", endOfDayIso)
        .order("start_time", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TimeSlot[];
    },

    async findForServiceOnDate(serviceId, startOfDayIso, endOfDayIso) {
      const supabase = await getSupabaseUserClient();
      // Get therapist IDs assigned to this service
      const { data: therapistRows, error: therapistError } = await supabase
        .from("therapist_service")
        .select("therapist_id")
        .eq("service_id", serviceId);
      if (therapistError) throw therapistError;

      const therapistIds = (therapistRows ?? []).map((r) => r.therapist_id);
      if (therapistIds.length === 0) {
        return [];
      }

      const { data, error } = await supabase
        .from("time_slots")
        .select("id, therapist_id, start_time, end_time, is_available, locked_until, locked_by")
        .in("therapist_id", therapistIds)
        .gte("start_time", startOfDayIso)
        .lte("start_time", endOfDayIso)
        .order("start_time", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TimeSlot[];
    },

    async listTimeSlots() {
      const supabase = await getSupabaseAdminClient();
      const { data, error } = await supabase
        .from("time_slots")
        .select("id, therapist_id, start_time, end_time, is_available, locked_until, locked_by")
        .order("start_time", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TimeSlot[];
    },

    async createTimeSlot(payload) {
      const supabase = await getSupabaseAdminClient();
      const { error } = await supabase.from("time_slots").insert(payload);
      if (error) throw error;
    },

    async updateTimeSlot(id, payload) {
      const supabase = await getSupabaseAdminClient();
      const { error } = await supabase.from("time_slots").update(payload).eq("id", id);
      if (error) throw error;
    },

    async deleteTimeSlot(id) {
      const supabase = await getSupabaseAdminClient();
      const { error } = await supabase.from("time_slots").delete().eq("id", id);
      if (error) throw error;
    },

    async lockSlot(timeSlotId, lockUntilIso, nowIso, userId) {
      const supabase = await getSupabaseUserClient();
      const { data, error } = await supabase.rpc('try_lock_slot', {
        slot: timeSlotId,
        lock_until: lockUntilIso,
        now_ts: nowIso,
        p_locked_by: userId,
      });
      if (error) throw error;
      return Boolean(data);
    },
    async tryMarkAsBooked(timeSlotId, userId) {
      const supabase = await getSupabaseUserClient();
      // Ownership gate (S2): only the user who holds the lock can convert it
      // into a booking. The slot must still be available and the lock must
      // belong to this user — any other state (taken, locked by someone
      // else, never locked) fails the update and returns false.
      const { data, error } = await supabase
        .from("time_slots")
        .update({ is_available: false })
        .eq("id", timeSlotId)
        .eq("is_available", true)
        .eq("locked_by", userId)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },

    async setAvailable(timeSlotId) {
      const supabase = await getSupabaseAdminClient();
      const { error } = await supabase
        .from("time_slots")
        .update({ is_available: true })
        .eq("id", timeSlotId);
      if (error) throw error;
    },

    async reopenTimeSlot(timeSlotId) {
      const supabase = await getSupabaseAdminClient();
      // Clear ownership along with the lock: a reopened slot must not stay
      // attributed to the user who cancelled, otherwise a stale `locked_by`
      // would make the slot look held (and let that user re-confirm without
      // acquiring a fresh lock).
      const { data, error } = await supabase
        .from("time_slots")
        .update({ is_available: true, locked_until: null, locked_by: null })
        .eq("id", timeSlotId)
        .eq("is_available", false)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },
  };
}