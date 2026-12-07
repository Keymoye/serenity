import { DATE_LOCALE_EXPORT as DATE_LOCALE } from "./format";

/**
 * Formats a Date object as a local ISO date string (YYYY-MM-DD) in the app's locale.
 * This avoids timezone shifts that occur with toISOString().
 *
 * @param date - Date object (must be valid)
 * @returns String in format "YYYY-MM-DD" (local timezone)
 */
export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date object as a local ISO time string (HH:mm) in the app's locale.
 * @param date - Date object
 * @returns String in format "HH:mm" (24-hour)
 */
export function formatLocalTimeKey(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Formats a Date object as a local time string (e.g., "2:30 PM") in the app's locale.
 * @param date - Date object
 * @returns String in format "h:mm AM/PM"
 */
export function formatLocalTimeString(date: Date): string {
  return date.toLocaleTimeString(DATE_LOCALE, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Returns the current local date in ISO format (YYYY-MM-DD)
 */
export function getTodayLocalDate(): string {
  const now = new Date();
  return formatLocalDateKey(now);
}

/**
 * Returns the current local date and time in ISO format (YYYY-MM-DDTHH:mm:ssZ)
 * Note: This returns UTC, so use with caution in timezone-sensitive contexts.
 * For local date/time, use formatLocalDateKey and formatLocalTimeString together.
 */
export function getNowLocalDateTime(): string {
  const now = new Date();
  const datePart = formatLocalDateKey(now);
  const timePart = formatLocalTimeKey(now);
  return `${datePart}T${timePart}:00`;
}