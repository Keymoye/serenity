"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { logger } from "@/lib/utils/logger";
import type { BookingConfirmInput } from "@/lib/utils/validation";
import { apiFetch, postJson, AuthError } from "@/lib/utils/api";
import { useToast } from "@/components/ui/Toast";
import { LOCK_TIMEOUT_MS } from "@/lib/config/constants";
import { getTodayLocalDate } from "@/lib/utils/date";

// ─── Booking context persistence (survives redirect to login/register) ────────

const BOOKING_CTX_KEY = "serenity:booking:context";

export interface BookingContextSnapshot {
  step: WizardStep;
  selectedServiceId: string | null;
  selectedTherapistId: string | null;
  selectedDate: string;
  selectedTimeSlotId: string | null;
  notes: string;
}

/** Read the persisted booking context, if any. */
export function getPersistedBookingContext(): BookingContextSnapshot | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(BOOKING_CTX_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BookingContextSnapshot;
  } catch {
    return null;
  }
}

/** Persist the current booking context to sessionStorage. */
function persistBookingContext(snapshot: BookingContextSnapshot) {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(BOOKING_CTX_KEY, JSON.stringify(snapshot));
  } catch {
    // sessionStorage unavailable or quota exceeded — silently ignore.
  }
}

/** Clear the persisted booking context (call after a successful booking). */
export function clearPersistedBookingContext() {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(BOOKING_CTX_KEY);
  } catch {
    // ignore
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type WizardStep = 0 | 1 | 2 | 3;

export type WizardService = {
  id: string;
  name: string;
  category: string | null;
  duration_minutes: number | null;
  first_image_url: string | null;
};

export type WizardTherapist = {
  id: string;
  name: string;
  title: string | null;
  photo_url: string | null;
};

export type WizardTimeSlot = {
  id: string;
  start_time: string;
  end_time: string;
};

export interface UseBookingWizardOptions {
  /** Pre-select a service when the wizard mounts. */
  initialServiceId?: string;
  /** Pre-select a therapist once their service's therapist list is loaded. */
  initialTherapistId?: string;
}

export interface UseBookingWizardResult {
  step: WizardStep;
  services: WizardService[];
  therapists: WizardTherapist[];
  slots: WizardTimeSlot[];

  selectedServiceId: string | null;
  selectedTherapistId: string | null;
  selectedDate: string;
  selectedTimeSlotId: string | null;
  notes: string;

  loadingServices: boolean;
  loadingTherapists: boolean;
  loadingSlots: boolean;
  submitting: boolean;
  error: string | null;
  lockExpiry: number | null;
  remainingSeconds: number | null;

  currentService: WizardService | null;
  currentTherapist: WizardTherapist | null;
  currentSlot: WizardTimeSlot | null;

  goNext: () => void;
  goBack: () => void;
  selectService: (id: string) => void;
  selectTherapist: (id: string) => void;
  selectDate: (date: string) => void;
  setNotes: (notes: string) => void;
  handleSelectSlot: (slotId: string) => Promise<void>;
  handleConfirm: () => Promise<void>;
}

// ─── Query keys (stable, shareable across components) ────────────────────────

const servicesKey = ["services"] as const;
const therapistsKey = (serviceId: string) =>
  ["therapists", serviceId] as const;
const availabilityKey = (
  serviceId: string | null,
  therapistId: string | null,
  date: string,
  refreshKey: number,
) => ["availability", serviceId, therapistId, date, refreshKey] as const;

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useBookingWizard({
  initialServiceId,
  initialTherapistId,
}: UseBookingWizardOptions = {}): UseBookingWizardResult {
  const router = useRouter();
  const pushToast = useToast();
  const handleSessionExpired = (err: AuthError) => {
    pushToast("error", err.message || "Your session has expired. Please sign in again.");
    router.push("/auth/login");
  };

  /** Route auth-related errors: 401 → login, 403/profile-missing → setup. Returns true if handled. */
  const handleAuthError = (err: unknown): boolean => {
    if (err instanceof AuthError) {
      handleSessionExpired(err);
      return true;
    }
    const apiErr = err as { status?: number; code?: string; message?: string } | undefined;
    if (apiErr?.status === 403 || apiErr?.code === "FORBIDDEN" || apiErr?.code === "PROFILE_MISSING") {
      pushToast("error", "Please complete your profile before booking.");
      router.push("/auth/setup");
      return true;
    }
    return false;
  };

  // Wizard state — initialize from persisted context when returning from
  // login/registration, otherwise fall back to the provided initial props.
  const persisted = getPersistedBookingContext();
  const persistedStep = persisted?.step ?? 0;
  const persistedServiceId = persisted?.selectedServiceId ?? null;
  const persistedTherapistId = persisted?.selectedTherapistId ?? null;
  const persistedDate = persisted?.selectedDate ?? getTodayLocalDate();
  const persistedTimeSlotId = persisted?.selectedTimeSlotId ?? null;
  const persistedNotes = persisted?.notes ?? "";

  const [step, setStep] = useState<WizardStep>(persistedStep);

  // Selections
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    persistedServiceId ?? initialServiceId ?? null
  );
  const [selectedTherapistId, setSelectedTherapistId] = useState<string | null>(
    persistedTherapistId ?? initialTherapistId ?? null
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    persistedDate ?? getTodayLocalDate()
  );
  const [selectedTimeSlotId, setSelectedTimeSlotId] = useState<string | null>(
    persistedTimeSlotId ?? null
  );
  const [notes, setNotes] = useState(persistedNotes ?? "");

  // Loading / error
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [lockExpiry, setLockExpiry] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  // ── Persist booking context to sessionStorage on every change ──────────────

  const ctx = {
    step,
    selectedServiceId,
    selectedTherapistId,
    selectedDate,
    selectedTimeSlotId,
    notes,
  };
  useEffect(() => {
    persistBookingContext(ctx);
  }, [step, selectedServiceId, selectedTherapistId, selectedDate, selectedTimeSlotId, notes]);

  // Bumped to force a fresh availability fetch (e.g. after a lock conflict or
  // an expired hold). Part of the query key, so React Query refetches.
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);

  // ── Data fetching (React Query) ──────────────────────────────────────────────

  /** Active services — cached app-wide; step-back navigation never refetches. */
  const servicesQuery = useQuery({
    queryKey: servicesKey,
    queryFn: () => apiFetch<WizardService[]>("/api/services"),
  });

  /** Therapists for the selected service — keyed per service. */
  const therapistsQuery = useQuery({
    queryKey: therapistsKey(selectedServiceId ?? ""),
    queryFn: () =>
      apiFetch<WizardTherapist[]>(
        `/api/services/${encodeURIComponent(selectedServiceId!)}/therapists`
      ),
    enabled: !!selectedServiceId,
  });

  /** Availability for the selected service/therapist/date. */
  const availabilityQuery = useQuery({
    queryKey: availabilityKey(
      selectedServiceId,
      selectedTherapistId,
      selectedDate,
      slotRefreshKey
    ),
    queryFn: async () => {
      const payload: Record<string, unknown> = {
        serviceId: selectedServiceId,
        date: selectedDate,
      };
      if (selectedTherapistId && selectedTherapistId !== "ANY") {
        payload.therapistId = selectedTherapistId;
      }
      const data = await postJson<{ slots: WizardTimeSlot[] }>(
        "/api/booking/availability",
        payload
      );
      return data.slots;
    },
    enabled: !!selectedServiceId && !!selectedDate,
  });

  const services = servicesQuery.data ?? [];
  const therapists = therapistsQuery.data ?? [];
  const slots = availabilityQuery.data ?? [];

  const loadingServices = servicesQuery.isLoading;
  const loadingTherapists = therapistsQuery.isLoading;
  const loadingSlots = availabilityQuery.isLoading;

  // ── Derived ─────────────────────────────────────────────────────────────────

  const currentService =
    services.find((s) => s.id === selectedServiceId) ?? null;
  const currentTherapist =
    therapists.find((t) => t.id === selectedTherapistId) ?? null;
  const currentSlot =
    slots.find((s) => s.id === selectedTimeSlotId) ?? null;

  // ── Error surfacing ─────────────────────────────────────────────────────────

  // Show the error of the query relevant to the current step (React Query
  // clears it automatically when a refetch starts), plus wizard-level errors
  // raised by lock/confirm actions.
  const queryError =
    step === 0
      ? servicesQuery.error?.message ?? null
      : step === 1
        ? therapistsQuery.error?.message ?? null
        : step === 2
          ? availabilityQuery.error?.message ?? null
          : null;

  const error = localError ?? queryError;

  // A fresh availability fetch starting clears any stale wizard-level error
  // (mirrors the old "setError(null) at load start" behavior).
  useEffect(() => {
    if (availabilityQuery.isFetching) setLocalError(null);
  }, [availabilityQuery.isFetching]);

  // AUTO-SELECT THERAPIST WHEN A LIST ARRIVES
  const initialTherapistSet = useRef(false);
  useEffect(() => {
    const list = therapistsQuery.data;
    if (!list || list.length === 0) return;
    if (
      !initialTherapistSet.current &&
      initialTherapistId &&
      list.some((t) => t.id === initialTherapistId)
    ) {
      setSelectedTherapistId(initialTherapistId);
      initialTherapistSet.current = true;
    } else if (!selectedTherapistId) {
      // Fresh list (new service) — default to the first therapist, matching
      // the pre-React-Query behavior.
      setSelectedTherapistId(list[0].id);
    }
  }, [therapistsQuery.data, initialTherapistId, selectedTherapistId]);

  // Navigation
  const goNext = () => {
    setLocalError(null);
    setStep((prev) => (prev < 3 ? ((prev + 1) as WizardStep) : prev));
  };

  const goBack = () => {
    setLocalError(null);
    setStep((prev) => (prev > 0 ? ((prev - 1) as WizardStep) : prev));
  };

  // Selection helpers
  const selectService = (id: string) => {
    setSelectedServiceId(id);
    setSelectedTherapistId(null);
    setSelectedTimeSlotId(null);
    setLocalError(null);
  };

  const selectTherapist = (id: string) => {
    setSelectedTherapistId(id);
  };

  const selectDate = (date: string) => {
    setSelectedDate(date);
  };

  /** Lock a time slot via the API, then record the selection. */
  const handleSelectSlot = async (slotId: string) => {
    setLocalError(null);
    setSelectedTimeSlotId(null);
    // REMOVE: setLockExpiry(null);   // <-- premature nulling removed
    try {
      await postJson("/api/booking/lock", { timeSlotId: slotId });
      setSelectedTimeSlotId(slotId);
      const lockSeconds = LOCK_TIMEOUT_MS / 1000;
      const lockLabel = lockSeconds >= 60
        ? `${Math.floor(lockSeconds / 60)} minutes`
        : `${lockSeconds} seconds`;
      const expiry = Date.now() + LOCK_TIMEOUT_MS;
      setLockExpiry(expiry);
      setRemainingSeconds(Math.ceil((expiry - Date.now()) / 1000));
      pushToast("success", `Time slot locked for ${lockLabel}`);
    } catch (err: unknown) {
      logger.warn("Slot lock failed", { error: String(err) });
      if (handleAuthError(err)) return;

      const bodyCode = (err as { code?: unknown } | null)?.code;
      if (bodyCode === "SLOT_TAKEN") {
        pushToast("error", "This time slot was just taken. Please choose another slot.");
        setLocalError("This time slot was just taken. Please choose another slot.");
      } else {
        const message = err instanceof Error ? err.message : "Unable to lock this time slot. Please try again.";
        pushToast("error", message);
        setLocalError(message);
      }

      // Re-fetch availability so a just-taken slot is no longer selectable.
      setSlotRefreshKey((k) => k + 1);
    }
  };

  // Countdown timer effect
  useEffect(() => {
    if (!lockExpiry) {
      setRemainingSeconds(null);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockExpiry - Date.now()) / 1000));
      setRemainingSeconds(rem);
      if (rem <= 0) {
        // Clear lock, return user to slot picker, notify, and refresh availability
        setLockExpiry(null);
        setSelectedTimeSlotId(null);
        setStep(2);
        pushToast("error", "Your held slot expired — please choose a new time.");
        setSlotRefreshKey((k) => k + 1);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockExpiry]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Confirm the booking via the API and redirect on success. */
  const handleConfirm = async () => {
    if (!selectedServiceId || !selectedTherapistId || !selectedTimeSlotId) {
      setLocalError("Please complete all steps before confirming.");
      return;
    }

    const payload: BookingConfirmInput = {
      serviceId: selectedServiceId,
      therapistId: selectedTherapistId,
      timeSlotId: selectedTimeSlotId,
      notes,
    };

    setSubmitting(true);
    setLocalError(null);

    try {
      await postJson("/api/booking/confirm", payload);
      clearPersistedBookingContext();
      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      logger.error("Booking confirmation failed", err);
      if (handleAuthError(err)) return;
      const bodyCode = (err as { code?: unknown } | null)?.code;
      if (bodyCode === "SLOT_TAKEN" || bodyCode === "SLOT_ALREADY_BOOKED") {
        setLocalError("The selected time slot is no longer available. Please choose another slot.");
        pushToast("error", "The selected time slot is no longer available.");
        setStep(2);
        setSelectedTimeSlotId(null);
        setSlotRefreshKey((k) => k + 1);
        setLockExpiry(null);
      } else {
        const msg = err instanceof Error ? err.message : "Unable to confirm booking. Please try again.";
        setLocalError(msg);
        pushToast("error", msg);
      }
    } finally {
      // Always clear the submitting state, even if navigation is deferred or
      // the request threw before reaching the catch's reset.
      setSubmitting(false);
    }
  };

  return {
    step,
    services,
    therapists,
    slots,
    selectedServiceId,
    selectedTherapistId,
    selectedDate,
    selectedTimeSlotId,
    notes,
    loadingServices,
    loadingTherapists,
    loadingSlots,
    submitting,
    error,
    lockExpiry,
    remainingSeconds,
    currentService,
    currentTherapist,
    currentSlot,
    goNext,
    goBack,
    selectService,
    selectTherapist,
    selectDate,
    setNotes,
    handleSelectSlot,
    handleConfirm,
  };
}