import { z } from "zod";
import { PASSWORD_POLICY } from "@/lib/domain/validation";

// ---------- Auth Schemas ----------

/**
 * Shared password field — enforces the single domain password policy
 * (min length + letter & number) so every schema stays consistent.
 */
const passwordField = z
  .string()
  .min(PASSWORD_POLICY.minLength, PASSWORD_POLICY.minLengthMessage)
  .regex(PASSWORD_POLICY.pattern, PASSWORD_POLICY.complexityMessage);

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: passwordField,
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email: z.string().email("Please enter a valid email address."),
    password: passwordField,
    confirmPassword: z.string(),
    name: z
      .string()
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name must be at most 100 characters."),
    phone: z
      .string()
      .trim()
      .max(32, "Phone number is too long.")
      .optional()
      .or(z.literal("")),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const resetPasswordRequestSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export type ResetPasswordRequestInput = z.infer<
  typeof resetPasswordRequestSchema
>;

export const resetPasswordConfirmSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ResetPasswordConfirmInput = z.infer<
  typeof resetPasswordConfirmSchema
>;

/**
 * Change-password schema — the current password is verified server-side
 * (Supabase cannot change a password without confirming the current one for
 * cookie sessions), so it only needs to be present; the new password must
 * satisfy the shared domain policy.
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const profileUpdateSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  phone: z
    .string()
    .trim()
    .max(32, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
  avatar_url: z.string().nullable().optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

// ---------- Public / Contact Schemas ----------

export const contactFormSchema = z.object({
  fullName: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  email: z.string().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .max(32, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
  subject: z
    .string()
    .min(3, "Subject must be at least 3 characters.")
    .max(120, "Subject must be at most 120 characters."),
  message: z
    .string()
    .min(10, "Message must be at least 10 characters.")
    .max(2000, "Message must be at most 2000 characters."),
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;

// ---------- Booking Schemas ----------

export const bookingConfirmSchema = z.object({
  serviceId: z.string().min(1, "Service is required."),
  therapistId: z.string().min(1, "Therapist is required."),
  timeSlotId: z.string().min(1, "Time slot is required."),
  notes: z
    .string()
    .max(1000, "Notes must be at most 1000 characters.")
    .optional()
    .or(z.literal("")),
});

export type BookingConfirmInput = z.infer<typeof bookingConfirmSchema>;

export const bookingLockSchema = z.object({
  timeSlotId: z.string().uuid(),
});

export type BookingLockInput = z.infer<typeof bookingLockSchema>;

// ---------- Admin Schemas ----------

export const adminServiceSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name must be at most 120 characters."),
  category: z
    .string()
    .max(80, "Category must be at most 80 characters.")
    .optional()
    .or(z.literal("")),
  duration_minutes: z
    .number()
    .int()
    .min(15, "Duration must be at least 15 minutes.")
    .max(600, "Duration must be at most 600 minutes."),
  price: z
    .number()
    .min(0, "Price cannot be negative.")
    .max(10000, "Price seems too high."),
  is_active: z.boolean().optional(),
  therapistIds: z.array(z.string().uuid()).optional(),
  description: z.string().nullable().optional(),
});

export type AdminServiceInput = z.infer<typeof adminServiceSchema>;

export const adminTherapistSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name must be at most 120 characters."),
  title: z
    .string()
    .max(120, "Title must be at most 120 characters.")
    .optional()
    .or(z.literal("")),
  photo_url: z
    .string()
    .url("Please provide a valid URL.")
    .optional()
    .or(z.literal("")),
  bio_short: z
    .string()
    .max(500, "Bio must be at most 500 characters.")
    .optional()
    .or(z.literal("")),
  is_active: z.boolean().optional(),
  serviceIds: z.array(z.string().uuid()).optional(),
});

export type AdminTherapistInput = z.infer<typeof adminTherapistSchema>;

export const adminTimeSlotCreateSchema = z.object({
  therapistId: z.string().min(1, "Therapist is required."),
  start_time: z.string().min(1, "Start time is required."),
  end_time: z.string().min(1, "End time is required."),
});

export type AdminTimeSlotCreateInput = z.infer<
  typeof adminTimeSlotCreateSchema
>;

export const adminTimeSlotDeleteSchema = z.object({
  id: z.string().uuid(),
});

export type AdminTimeSlotDeleteInput = z.infer<typeof adminTimeSlotDeleteSchema>;

/**
 * Admin time-slot update (atomic PUT). All fields optional to support
 * partial updates, but at least one must be present. Times are validated
 * as ISO 8601 datetimes (the schedule UI sends `Date.toISOString()`), so
 * malformed payloads fail fast with a 400 instead of a DB error.
 */
export const adminTimeSlotUpdateSchema = z
  .object({
    id: z.string().uuid(),
    therapistId: z.string().min(1, "Therapist is required.").optional(),
    start_time: z.string().datetime().optional(),
    end_time: z.string().datetime().optional(),
  })
  .refine(
    (v) =>
      v.therapistId !== undefined || v.start_time !== undefined || v.end_time !== undefined,
    { message: "No fields to update." },
  );

export type AdminTimeSlotUpdateInput = z.infer<typeof adminTimeSlotUpdateSchema>;

export const adminBookingStatusSchema = z.object({
  bookingId: z.string().min(1, "Booking ID is required."),
  status: z.enum(["confirmed", "cancelled", "pending", "completed", "no_show"]),
});

export type AdminBookingStatusInput = z.infer<typeof adminBookingStatusSchema>;

export const adminBookingDeleteSchema = z.object({
  id: z.string().uuid(),
});

export type AdminBookingDeleteInput = z.infer<typeof adminBookingDeleteSchema>;

export const adminUploadSchema = z.object({
  bucket: z.enum(['therapist-photos', 'service-images', 'spa-hero', 'avatar-uploads']),
});

export type AdminUploadInput = z.infer<typeof adminUploadSchema>;

export const adminUploadDeleteSchema = z.object({
  url: z.string().url(),
  bucket: z.enum(['therapist-photos', 'service-images', 'spa-hero', 'avatar-uploads']),
});

export type AdminUploadDeleteInput = z.infer<typeof adminUploadDeleteSchema>;

export const serviceImageAddSchema = z.object({
  image_url: z.string().url(),
  sort_order: z.number().int().nullable().optional(),
});

export type ServiceImageAddInput = z.infer<typeof serviceImageAddSchema>;

export const serviceImageDeleteSchema = z.object({
  image_id: z.string().uuid(),
});

export type ServiceImageDeleteInput = z.infer<typeof serviceImageDeleteSchema>;

// ---------- Availability Schema ----------

export const availabilitySchema = z.object({
  serviceId: z.string().min(1, "Service is required."),
  therapistId: z.string().min(1, "Therapist is required.").optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."),
});

export type AvailabilityInput = z.infer<typeof availabilitySchema>;

