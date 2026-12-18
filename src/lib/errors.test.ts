import { describe, expect, it } from 'vitest';
import { AppError, ERROR_MESSAGES, getErrorMessage, toAppError } from '@/lib/errors';

describe('toAppError', () => {
  it('maps database function keys raised in messages', () => {
    const error = toAppError({ message: 'invitation_expired', code: 'P0001' });
    expect(error.code).toBe('invitation_expired');
    expect(error.message).toBe(ERROR_MESSAGES.invitation_expired);
  });

  it('maps Supabase Auth error codes', () => {
    expect(toAppError({ message: 'Invalid login credentials', code: 'invalid_credentials' }).code).toBe(
      'invalid_credentials',
    );
  });

  it('maps Postgres error codes without exposing the raw message', () => {
    const error = toAppError({ message: 'new row violates row-level security policy', code: '42501' });
    expect(error.code).toBe('permission_denied');
    expect(error.message).not.toContain('row-level');
  });

  it('detects network failures', () => {
    expect(toAppError(new TypeError('Failed to fetch')).code).toBe('network_error');
  });

  it('falls back to a generic message for unknown errors', () => {
    expect(toAppError('boom').code).toBe('unexpected_error');
    expect(toAppError({ message: 'relation "x" does not exist', code: '42P01' }).code).toBe(
      'unexpected_error',
    );
    expect(getErrorMessage(null)).toBe(ERROR_MESSAGES.unexpected_error);
  });

  it('returns AppError instances unchanged', () => {
    const original = new AppError('wedding_full');
    expect(toAppError(original)).toBe(original);
  });
});
