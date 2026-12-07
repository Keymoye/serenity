/**
 * Date formatting utilities for email templates and UI
 *
 * All formatting delegates to the locale-aware helpers in
 * `@/lib/utils/format` so dates/times render consistently
 * (see F-021: normalize date/time locale).
 */

import { formatDate, formatTime } from "@/lib/utils/format";

/**
 * Format ISO date string to human-readable appointment date
 * e.g. "2026-03-10T14:30:00Z" → "10 March 2026"
 */
export function formatAppointmentDate(isoString: string): string {
  return formatDate(isoString);
}

/**
 * Format ISO time string to human-readable appointment time
 * e.g. "2026-03-10T14:30:00Z" → "14:30"
 */
export function formatAppointmentTime(isoString: string): string {
  return formatTime(isoString);
}