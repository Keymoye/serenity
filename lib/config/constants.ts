/** Pagination limits */
export const ADMIN_LIST_LIMIT = 200
export const ADMIN_BOOKING_LIMIT = 500
export const CUSTOMER_BOOKING_LIMIT = 50

/** Auth & roles */
export const ADMIN_ROLE = "admin" as const
export const CUSTOMER_ROLE = "customer" as const

/** Booking statuses */
export const BOOKING_STATUS = {
  CONFIRMED: "confirmed",
  PENDING: "pending",
  CANCELLED: "cancelled",
  COMPLETED: "completed",
  NO_SHOW: "no_show",
} as const

/** Booking rules */
export const LOCK_TIMEOUT_MS = 30 * 1000
export const LATE_CANCELLATION_HOURS = 24
export const MIN_PASSWORD_LENGTH = 8

/** Rate limiting */
export const AUTH_RATE_LIMIT_REQUESTS = 10
export const AUTH_RATE_LIMIT_WINDOW = "15 m"

/** Booking rate limiting — per IP, guards slot lock + confirm */
export const BOOKING_RATE_LIMIT_REQUESTS = 20
export const BOOKING_RATE_LIMIT_WINDOW = "15 m"

/** File upload */
export const MAX_GALLERY_IMAGES = 8

/** Currency */
export const CURRENCY_LOCALE = 'en-KE'
export const CURRENCY_CODE = 'KES'
