import {
  CURRENCY_LOCALE,
  CURRENCY_CODE,
} from "@/lib/config/constants"

const DATE_LOCALE = "en-GB";

/** Cached formatters to avoid per-call allocation. */
const priceFormatter = new Intl.NumberFormat(CURRENCY_LOCALE, {
  style: "currency",
  currency: CURRENCY_CODE,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * Formats a price value as Kenyan Shillings.
 * Returns "—" for null/undefined prices.
 *
 * @param price - Numeric price or null
 * @returns Formatted string e.g. "KSh 2,500"
 */
export function formatPrice(
  price: number | null | undefined
): string {
  if (price == null) return "—"
  return priceFormatter.format(price)
}

/** Single source of truth for the app's date/time locale. */
export const DATE_LOCALE_EXPORT = DATE_LOCALE;

/** Returns true when the Date is valid (not NaN). */
function isValidDate(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

/** Format an ISO date string, e.g. "10 March 2026". */
export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (!isValidDate(date)) return "—";
  return dateFormatter.format(date);
}

/** Format an ISO date-time string, e.g. "10 March 2026 at 14:30". */
export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (!isValidDate(date)) return "—";
  return dateTimeFormatter.format(date);
}

/** Format an ISO time string, e.g. "14:30". */
export function formatTime(isoString: string): string {
  const date = new Date(isoString);
  if (!isValidDate(date)) return "—";
  return timeFormatter.format(date);
}