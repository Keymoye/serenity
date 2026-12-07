"use client";

import React, { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api";

export default function SchedulePage() {
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/admin/time-slots").then((data: any) => {
      setSlots(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-4 animate-pulse rounded-xl bg-slate-100 h-32" />;
  if (slots.length === 0) return <div className="p-4 text-sm text-slate-600">No time slots.</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-slate-900">Schedule</h2>

      {/* Table view: md+ */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
        <table className="w-full text-left border-collapse border border-slate-200">
          <thead>
            <tr className="bg-slate-50 text-xs text-slate-600">
              <th className="p-3 border-b border-slate-200">Therapist</th>
              <th className="p-3 border-b border-slate-200">Start</th>
              <th className="p-3 border-b border-slate-200">End</th>
              <th className="p-3 border-b border-slate-200">Status</th>
            </tr>
          </thead>
          <tbody>
            {slots.map((slot: any) => (
              <tr key={slot.id} className="border-b border-slate-100">
                <td className="p-3 text-sm text-slate-900">{slot.therapist_name}</td>
                <td className="p-3 text-sm text-slate-600">{slot.start_time}</td>
                <td className="p-3 text-sm text-slate-600">{slot.end_time}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs ${slot.is_available ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-500"}`}>
                    {slot.is_available ? "Available" : "Booked"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Card view: below md */}
      <div className="md:hidden space-y-3">
        {slots.map((slot: any) => (
          <div key={slot.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 truncate">{slot.therapist_name}</p>
                <p className="text-xs text-slate-700">{slot.start_time} - {slot.end_time}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs ${slot.is_available ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-500"}`}>
                {slot.is_available ? "Available" : "Booked"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
