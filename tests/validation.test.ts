import { describe, it, expect } from 'vitest';
import {
  contactFormSchema,
  adminServiceSchema,
  loginSchema,
  registerSchema,
  resetPasswordConfirmSchema,
  changePasswordSchema,
} from '../lib/utils/validation';

describe('validation schemas', () => {
  it('accepts a valid contact form', () => {
    const valid = {
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      subject: 'Booking question',
      message: 'I have a question about booking availability.'
    };
    const result = contactFormSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('rejects an invalid contact form (short message)', () => {
    const invalid = {
      fullName: 'J',
      email: 'not-an-email',
      subject: 'Hi',
      message: 'short'
    };
    const result = contactFormSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('validates admin service schema', () => {
    const ok = {
      name: 'Swedish Massage',
      duration_minutes: 60,
      price: 120
    };
    const result = adminServiceSchema.safeParse(ok);
    expect(result.success).toBe(true);
  });

  describe('password policy consistency (U6)', () => {
    const validPassword = 'Secret123';
    const shortPassword = 'a1'; // too short
    const noNumber = 'secretword';
    const noLetter = '12345678';

    it('login enforces the shared policy', () => {
      expect(loginSchema.safeParse({ email: 'a@b.com', password: validPassword }).success).toBe(true);
      expect(loginSchema.safeParse({ email: 'a@b.com', password: shortPassword }).success).toBe(false);
      expect(loginSchema.safeParse({ email: 'a@b.com', password: noNumber }).success).toBe(false);
      expect(loginSchema.safeParse({ email: 'a@b.com', password: noLetter }).success).toBe(false);
    });

    it('register enforces the shared policy', () => {
      const base = {
        email: 'a@b.com',
        name: 'Jane',
        confirmPassword: validPassword,
      };
      expect(registerSchema.safeParse({ ...base, password: validPassword }).success).toBe(true);
      expect(registerSchema.safeParse({ ...base, password: shortPassword, confirmPassword: shortPassword }).success).toBe(false);
      expect(registerSchema.safeParse({ ...base, password: noNumber, confirmPassword: noNumber }).success).toBe(false);
      expect(registerSchema.safeParse({ ...base, password: noLetter, confirmPassword: noLetter }).success).toBe(false);
    });

    it('reset-password confirm enforces the shared policy', () => {
      expect(resetPasswordConfirmSchema.safeParse({ password: validPassword, confirmPassword: validPassword }).success).toBe(true);
      expect(resetPasswordConfirmSchema.safeParse({ password: shortPassword, confirmPassword: shortPassword }).success).toBe(false);
      expect(resetPasswordConfirmSchema.safeParse({ password: noNumber, confirmPassword: noNumber }).success).toBe(false);
      expect(resetPasswordConfirmSchema.safeParse({ password: noLetter, confirmPassword: noLetter }).success).toBe(false);
    });

    it('change-password enforces the shared policy + match', () => {
      const ok = {
        currentPassword: 'OldPass1',
        newPassword: validPassword,
        confirmPassword: validPassword,
      };
      expect(changePasswordSchema.safeParse(ok).success).toBe(true);
      expect(changePasswordSchema.safeParse({ ...ok, newPassword: shortPassword, confirmPassword: shortPassword }).success).toBe(false);
      expect(changePasswordSchema.safeParse({ ...ok, newPassword: noNumber, confirmPassword: noNumber }).success).toBe(false);
      expect(changePasswordSchema.safeParse({ ...ok, newPassword: validPassword, confirmPassword: 'Different1' }).success).toBe(false);
      expect(changePasswordSchema.safeParse({ ...ok, currentPassword: '' }).success).toBe(false);
    });
  });
});