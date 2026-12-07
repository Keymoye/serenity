"use client";

import { useMemo } from "react";
import { formatLocalDateKey } from "@/lib/utils/date";

interface CalendarPickerProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

// simple month calendar; doesn't handle localization or week start days
export function CalendarPicker({ selectedDate, onSelectDate }: CalendarPickerProps) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < firstDay; i++) arr.push("");
    for (let d = 1; d <= daysInMonth; d++) arr.push(String(d).padStart(2, "0"));
    return arr;
  }, [year, month, firstDay, daysInMonth]);

  const isSelected = (d: string) => d && formatLocalDateKey(new Date(year, month, parseInt(d, 10))) === selectedDate;

  return (
    <div className="p-3 sm:p-4 border border-slate-200 rounded-xl bg-white">
      <div className="grid grid-cols-7 gap-1 text-xs text-slate-600 mb-2">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div key={day} className="text-center">{day}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          if (!d) return <div key={d} />;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${d}`;
          const selected = isSelected(d);
          return (
            <button
              key={d}
              onClick={() => onSelectDate(dateStr)}
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full text-xs ${selected ? "bg-sky-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}