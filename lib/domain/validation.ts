/**
 * Shared password policy — single source of truth for every place that
 * validates a password (login, register, reset, change-password).
 *
 * Lives in the domain layer (zero framework imports) so both the zod schemas
 * in `lib/utils/validation.ts` and the application services can use it without
 * the rules drifting apart.
 */
export const PASSWORD_POLICY = {
  /** Minimum number of characters. */
  minLength: 8,
  /** At least one letter and one number. */
  pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/,
  minLengthMessage: "Password must be at least 8 characters long.",
  complexityMessage:
    "Password must contain at least one letter and one number.",
} as const;

/**
 * Validate a password against {@link PASSWORD_POLICY}.
 *
 * @returns an error message when the password is unacceptable, or `null` when
 * it satisfies the policy.
 */
export function validatePassword(password: string): string | null {
  if (!password || password.length < PASSWORD_POLICY.minLength) {
    return PASSWORD_POLICY.minLengthMessage;
  }
  if (!PASSWORD_POLICY.pattern.test(password)) {
    return PASSWORD_POLICY.complexityMessage;
  }
  return null;
}
