import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema, resetPasswordSchema } from '@/schemas/auth';
import { partnerInvitationSchema } from '@/schemas/invitation';
import { createWeddingSchema } from '@/schemas/wedding';

const validWedding = {
  weddingName: 'Our Wedding',
  myRole: 'bride',
  myDisplayName: 'A',
  brideName: '',
  groomName: '',
  tunangDate: '',
  nikahDate: '',
  majlisDate: '',
};

describe('auth schemas', () => {
  it('trims and validates the login email', () => {
    expect(loginSchema.parse({ email: '  a@b.co ', password: 'x' }).email).toBe('a@b.co');
    expect(loginSchema.safeParse({ email: 'nope', password: 'x' }).success).toBe(false);
  });

  it('requires a strong password and matching confirmation', () => {
    const base = { displayName: 'A', email: 'a@b.co' };
    expect(registerSchema.safeParse({ ...base, password: 'short1', confirmPassword: 'short1' }).success).toBe(
      false,
    );
    expect(
      registerSchema.safeParse({ ...base, password: 'longpassword', confirmPassword: 'longpassword' })
        .success,
    ).toBe(false);
    const mismatch = registerSchema.safeParse({
      ...base,
      password: 'password1',
      confirmPassword: 'password2',
    });
    expect(mismatch.success).toBe(false);
    expect(mismatch.error?.issues[0]?.path).toEqual(['confirmPassword']);
    expect(
      registerSchema.safeParse({ ...base, password: 'password1', confirmPassword: 'password1' }).success,
    ).toBe(true);
  });

  it('validates password reset', () => {
    expect(
      resetPasswordSchema.safeParse({ password: 'password1', confirmPassword: 'password1' }).success,
    ).toBe(true);
  });
});

describe('createWeddingSchema', () => {
  it('accepts empty optional dates', () => {
    expect(createWeddingSchema.safeParse(validWedding).success).toBe(true);
  });

  it('rejects invalid dates and roles', () => {
    expect(createWeddingSchema.safeParse({ ...validWedding, nikahDate: '2027-02-30' }).success).toBe(false);
    expect(createWeddingSchema.safeParse({ ...validWedding, myRole: 'guest' }).success).toBe(false);
  });

  it('requires a journal name', () => {
    expect(createWeddingSchema.safeParse({ ...validWedding, weddingName: '   ' }).success).toBe(false);
  });
});

describe('partnerInvitationSchema', () => {
  it('validates the partner email', () => {
    expect(partnerInvitationSchema.safeParse({ email: 'partner@example.com' }).success).toBe(true);
    expect(partnerInvitationSchema.safeParse({ email: '' }).success).toBe(false);
    expect(partnerInvitationSchema.safeParse({ email: 'not-an-email' }).success).toBe(false);
  });
});
