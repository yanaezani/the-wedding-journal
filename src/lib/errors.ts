/**
 * Central error handling. Every service converts Supabase/network errors into
 * an AppError with a stable `code` and a user-friendly `message`, so UI
 * components never show raw database errors.
 */

export const ERROR_MESSAGES = {
  // Database function keys (raised by supabase/migrations/*_workspace_functions.sql)
  not_authenticated: 'Please sign in to continue.',
  not_a_member: 'You are not part of this wedding journal.',
  already_in_wedding: 'This account already belongs to a wedding journal.',
  wedding_name_required: 'Please give your wedding journal a name.',
  invalid_email: 'Please enter a valid email address.',
  cannot_invite_self: 'You cannot invite your own email address.',
  wedding_full: 'Your partner has already joined this wedding journal.',
  invitation_rate_limited: 'Too many invitations were sent today. Please try again tomorrow.',
  invitation_already_pending: 'An invitation is already waiting. Send a new link to replace it.',
  invitation_invalid: 'This invitation link is not valid.',
  invitation_revoked: 'This invitation was cancelled. Ask your partner to send a new one.',
  invitation_expired: 'This invitation has expired. Ask your partner to send a new one.',
  invitation_email_mismatch:
    'This invitation was sent to a different email address. Sign in with the invited email to accept it.',
  email_not_confirmed: 'Please confirm your email address first, then try again.',
  // Supabase Auth codes
  invalid_credentials: 'The email or password is incorrect.',
  user_already_exists: 'An account with this email already exists. Try signing in instead.',
  weak_password: 'Please choose a stronger password.',
  same_password: 'Your new password must be different from the current one.',
  over_email_send_rate_limit: 'Too many emails were requested. Please wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a moment and try again.',
  // Generic
  permission_denied: 'You do not have permission to do that.',
  not_found: 'We could not find what you were looking for.',
  duplicate: 'That already exists.',
  invalid_input: 'Some details are not valid. Please check and try again.',
  network_error: 'We could not reach the server. Check your connection and try again.',
  email_delivery_failed: 'The invitation was created but the email could not be sent.',
  unexpected_error: 'Something went wrong. Please try again.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export class AppError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, options?: { cause?: unknown }) {
    super(ERROR_MESSAGES[code], options);
    this.name = 'AppError';
    this.code = code;
  }
}

const POSTGRES_CODE_MAP: Record<string, ErrorCode> = {
  '42501': 'permission_denied',
  PGRST116: 'not_found',
  PGRST301: 'not_authenticated',
  '23505': 'duplicate',
  '23503': 'invalid_input',
  '23514': 'invalid_input',
  '22P02': 'invalid_input',
};

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && Object.hasOwn(ERROR_MESSAGES, value);
}

function readStringProperty(value: object, key: string): string | undefined {
  const property: unknown = (value as Record<string, unknown>)[key];
  return typeof property === 'string' ? property : undefined;
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
    return new AppError('network_error', { cause: error });
  }

  if (typeof error === 'object' && error !== null) {
    const message = readStringProperty(error, 'message');
    const code = readStringProperty(error, 'code');

    if (isErrorCode(message)) return new AppError(message, { cause: error });
    if (isErrorCode(code)) return new AppError(code, { cause: error });
    if (code && POSTGRES_CODE_MAP[code]) return new AppError(POSTGRES_CODE_MAP[code], { cause: error });
    if (message && /failed to fetch|network/i.test(message))
      return new AppError('network_error', { cause: error });
  }

  return new AppError('unexpected_error', { cause: error });
}

/** Converts and logs (in development only) an error, then throws it. */
export function raise(error: unknown): never {
  const appError = toAppError(error);
  if (import.meta.env.DEV && appError.code === 'unexpected_error') {
    console.error('[AppError]', error);
  }
  throw appError;
}

export function getErrorMessage(error: unknown): string {
  return toAppError(error).message;
}
