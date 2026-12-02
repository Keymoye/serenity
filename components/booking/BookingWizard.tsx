"use client";

import { CalendarPicker } from "./CalendarPicker";
import { useBookingWizard } from "./useBookingWizard";
import { Spinner } from "@/components/ui/Spinner";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";

// ─── Step labels ─────────────────────────────────────────────────────────────

const STEP_LABELS = ["Service", "Therapist", "Date & time", "Review"] as const;

// ─── Component ───────────────────────────────────────────────────────────────

export function BookingWizard({
  initialServiceId,
  initialTherapistId,
}: {
  /** Pre-select a service when the wizard mounts. */
  initialServiceId?: string;
  /** Pre-select a therapist once their service's therapist list is loaded. */
  initialTherapistId?: string;
}) {
  const wizard = useBookingWizard({ initialServiceId, initialTherapistId });
  const {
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
  } = wizard;

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

      {/* ── Step indicator ─────────────────────────────────────────────────── */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-0">
          {STEP_LABELS.map((label, i) => (
            <div key={label} className="flex items-center gap-2 sm:gap-0">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium transition-colors duration-200 ${
                  step === i
                    ? "border-sky-600 bg-sky-600 text-white"
                    : step > i
                    ? "border-sky-600 bg-white text-sky-600"
                    : "border-slate-300 bg-white text-slate-500"
                } ${step === i ? "ring-2 ring-sky-200" : ""}`}
                aria-current={step === i ? "step" : "false"}
              >
                {i + 1}
              </div>
              {i < STEP_LABELS.length - 1 && (
                <div
                  className={`hidden sm:block h-0.5 flex-1 transition-colors duration-200 ${
                    step > i ? "bg-sky-600" : "bg-slate-200"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs sm:hidden">
          {STEP_LABELS.map((label, i) => (
            <span
              key={label}
              className={`text-slate-500 ${
                step === i
                  ? "text-sky-600 font-medium"
                  : step > i
                  ? "text-sky-600"
                  : "text-slate-400"
              }`}
            >
              {label}
            </span>
          ))}
        </div>
        <p className="sm:block hidden text-right text-xs text-slate-500">
          {STEP_LABELS[step]}
        </p>
      </div>

      {/* ── Error banner ───────────────────────────────────────────────────── */}
      <div aria-live="polite" role="alert">
        {error && (
          <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* ── Step content ───────────────────────────────────────────────────── */}
      <div key={step} className="transition-opacity duration-300">

        {/* Step 0 — Service selection */}
        {step === 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Choose a service
            </h2>
            {loadingServices ? (
              <div className="flex items-center gap-2">
                <Spinner size={5} />
                <span className="text-sm text-slate-600">
                  Loading services…
                </span>
              </div>
            ) : services.length === 0 ? (
              <p className="text-sm text-slate-600">
                No services are currently available to book.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {services.map((service) => {
                  const isSelected = selectedServiceId === service.id;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => selectService(service.id)}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left text-sm transition ${
                        isSelected
                          ? "border-sky-600 bg-sky-50"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <span className="font-medium text-slate-900">
                        {service.name}
                      </span>
                      <span className="mt-1 text-xs text-slate-500">
                        {service.duration_minutes
                          ? `${service.duration_minutes} minutes`
                          : "Custom duration"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 1 — Therapist selection */}
        {step === 1 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Choose a therapist
            </h2>
            {loadingTherapists ? (
              <div className="flex items-center gap-2">
                <Spinner size={5} />
                <span className="text-sm text-slate-600">
                  Loading therapists…
                </span>
              </div>
            ) : therapists.length === 0 ? (
              <p className="text-sm text-slate-600">
                There are no therapists assigned to this service yet.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <button
                    type="button"
                    onClick={() => selectTherapist("ANY")}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left text-sm transition ${selectedTherapistId === "ANY" ? "border-sky-600 bg-sky-50" : "border-slate-200 hover:bg-slate-50"}`}
                  >
                    <span className="font-medium text-slate-900">Any available</span>
                    <span className="mt-1 text-xs text-slate-500">Match any available therapist</span>
                  </button>
                </div>
                {therapists.map((therapist) => {
                  const isSelected = selectedTherapistId === therapist.id;
                  return (
                    <button
                      key={therapist.id}
                      type="button"
                      onClick={() => selectTherapist(therapist.id)}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left text-sm transition ${
                        isSelected
                          ? "border-sky-600 bg-sky-50"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <Avatar
                        src={therapist.photo_url}
                        name={therapist.name}
                        size="sm"
                      />
                      <span className="font-medium text-slate-900">
                        {therapist.name}
                      </span>
                      {therapist.title && (
                        <span className="mt-1 text-xs text-slate-500">
                          {therapist.title}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 2 — Date & time selection */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Choose a date
              </h2>
              <div className="flex flex-col items-start gap-2">
                <CalendarPicker
                  selectedDate={selectedDate}
                  onSelectDate={selectDate}
                />
                <button
                  type="button"
                  onClick={() =>
                    selectDate(new Date().toISOString().slice(0, 10))
                  }
                  className="text-xs text-slate-500 hover:underline"
                >
                  Jump to today
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Available time slots
              </h3>
              {loadingSlots ? (
                <div className="flex items-center gap-2">
                  <Spinner size={5} />
                  <span className="text-sm text-slate-600">
                    Loading availability…
                  </span>
                </div>
              ) : slots.length === 0 ? (
                <p className="text-sm text-slate-600">
                  No available slots for this date. Try another day.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {slots.map((slot) => {
                    const isSelected = selectedTimeSlotId === slot.id;
                    const label = new Date(slot.start_time).toLocaleTimeString(
                      [],
                      { hour: "2-digit", minute: "2-digit" }
                    );
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => handleSelectSlot(slot.id)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          isSelected
                            ? "border-sky-600 bg-sky-50 text-sky-700"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
              {selectedTimeSlotId && remainingSeconds !== null && (
                <p className="text-xs text-slate-600 mt-2" aria-live="polite" aria-atomic="true">Locked for: {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, '0')}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 3 — Review & confirm */}
        {step === 3 && (
          <div className="space-y-4">
            {remainingSeconds !== null && (
              <div className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-800" aria-live="polite" aria-atomic="true">
                Your slot is held for {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, '0')} — complete your booking before it expires.
              </div>
            )}
            <h2 className="text-sm font-semibold text-slate-900">
              Review your booking
            </h2>

            <dl className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 [&_dt]:font-semibold">
              <div className="flex gap-1">
                <dt>Service:</dt>
                <dd>{currentService?.name ?? "Not selected"}</dd>
              </div>
              <div className="flex gap-1">
                <dt>Therapist:</dt>
                <dd>{currentTherapist?.name ?? "Not selected"}</dd>
              </div>
              <div className="flex gap-1">
                <dt>Date:</dt>
                <dd>{selectedDate || "Not selected"}</dd>
              </div>
              <div className="flex gap-1">
                <dt>Time:</dt>
                <dd>
                  {currentSlot
                    ? new Date(currentSlot.start_time).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Not selected"}
                </dd>
              </div>
            </dl>

            <TextArea
              id="notes"
              label="Notes (optional)"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add preferences or areas of focus for your therapist."
            />
          </div>
        )}
      </div>

      {/* ── Navigation footer ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs">
        <Button
          variant="ghost"
          size="sm"
          disabled={step === 0}
          onClick={goBack}
        >
          Back
        </Button>

        <div className="flex items-center gap-2">
          {step < 3 && (
            <Button
              size="sm"
              disabled={
                (step === 0 && !selectedServiceId) ||
                (step === 1 && !selectedTherapistId) ||
                (step === 2 && !selectedTimeSlotId)
              }
              onClick={goNext}
            >
              Next
            </Button>
          )}

          {step === 3 && (
            <Button
              size="sm"
              disabled={submitting}
              aria-busy={submitting}
              onClick={handleConfirm}
            >
              {submitting ? (
                <>
                  <Spinner size={4} />
                  Confirming…
                </>
              ) : (
                "Confirm booking"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
