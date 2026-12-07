"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { logger } from "@/lib/utils/logger";
import type { BookingConfirmInput } from "@/lib/utils/validation";
import { apiFetch, postJson, AuthError } from "@/lib/utils/api";
import { useToast } from "@/components/ui/Toast";

export function useBookingWizard() {
  const router = useRouter();
  const pushToast = useToast();
  const [step, setStep] = useState<"service" | "therapist" | "date" | "slot" | "confirm">("service");
  const [currentService, setCurrentService] = useState<{ id: string; name: string; price: number | null; duration_minutes: number | null } | null>(null);
  const [currentTherapist, setCurrentTherapist] = useState<{ id: string; name: string; title: string | null } | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<{ id: string; start_time: string; end_time: string } | null>(null);
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { data: services } = useQuery({
    queryKey: ["services"],
    queryFn: async () => {
      const res = await apiFetch("/api/services");
      return res;
    },
  });

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setStep("slot");
  };

  const handleSelectSlot = (slot: { id: string; start_time: string; end_time: string }) => {
    setSelectedSlot(slot);
    setStep("confirm");
  };

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      await postJson("/api/bookings", {
        serviceId: currentService?.id,
        therapistId: currentTherapist?.id,
        timeSlotId: selectedSlot?.id,
        notes,
      });
      pushToast("success", "Booking confirmed.");
      router.push("/dashboard");
    } catch (error) {
      logger.error("Booking confirmation failed", error);
      pushToast("error", "Booking failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    step,
    currentService,
    currentTherapist,
    selectedDate,
    selectedSlot,
    notes,
    isLoading,
    setNotes,
    setSelectedDate,
    handleSelectDate,
    handleSelectSlot,
    handleConfirm,
  };
}
