"use client";

import { CalendarPicker } from "./CalendarPicker";
import { useBookingWizard } from "./useBookingWizard";
import { Spinner } from "@/components/ui/Spinner";
import { formatPrice } from "@/lib/utils/format";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";

export function BookingWizard() {
  const { step, currentService, currentTherapist, selectedDate, selectedSlot, notes, isLoading, setNotes, setSelectedDate, handleSelectDate, handleSelectSlot, handleConfirm } = useBookingWizard();

  return (
    <div className="max-w-2xl mx-auto">
      {step === "service" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Choose a service</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentService ? (
              <div className="p-4 border border-slate-200 rounded-xl bg-white">
                <h3 className="text-sm font-semibold text-slate-900">{currentService.name}</h3>
                <p className="text-sm text-slate-600">{currentService.duration_minutes} min · {formatPrice(currentService.price)}</p>
              </div>
            ) : (
              <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
                <span className="text-sm text-slate-500">Loading services...</span>
              </div>
            )}
          </div>
        </div>
      )}
      {step === "therapist" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Choose a therapist</h2>
          {currentTherapist ? (
            <div className="p-4 border border-slate-200 rounded-xl bg-white">
              <h3 className="text-sm font-semibold text-slate-900">{currentTherapist.name}</h3>
              <p className="text-sm text-slate-600">{currentTherapist.title || "Therapist"}</p>
            </div>
          ) : (
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
              <span className="text-sm text-slate-500">Loading therapists...</span>
            </div>
          )}
        </div>
      )}
      {step === "date" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Choose a date</h2>
          <CalendarPicker selectedDate={selectedDate} onSelectDate={handleSelectDate} />
        </div>
      )}
      {step === "slot" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Choose a time</h2>
          {selectedSlot ? (
            <div className="p-4 border border-slate-200 rounded-xl bg-white">
              <p className="text-sm text-slate-900">{selectedSlot.start_time} - {selectedSlot.end_time}</p>
            </div>
          ) : (
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
              <span className="text-sm text-slate-500">Loading slots...</span>
            </div>
          )}
        </div>
      )}
      {step === "confirm" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Confirm booking</h2>
          <div className="p-4 border border-slate-200 rounded-xl bg-white">
            <p className="text-sm text-slate-900">{currentService?.name}</p>
            <p className="text-sm text-slate-600">{selectedDate} at {selectedSlot?.start_time}</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Notes</label>
            <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => {}}>Back</Button>
            <Button onClick={handleConfirm} loading={isLoading}>Confirm</Button>
          </div>
        </div>
      )}
      {isLoading && <Spinner />}
    </div>
  );
}