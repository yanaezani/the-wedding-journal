const FIRST_PRINTABLE_CHAR_CODE = 32;

/**
 * Returns a safe in-app path to redirect to after sign-in, preventing open
 * redirects (e.g. "//evil.com" or "https://evil.com").
 */
export function safeRedirectPath(candidate: string | null | undefined, fallback = '/app'): string {
  if (!candidate) return fallback;
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.startsWith('/\\'))
    return fallback;
  for (let index = 0; index < candidate.length; index += 1) {
    if (candidate.charCodeAt(index) < FIRST_PRINTABLE_CHAR_CODE) return fallback;
  }
  return candidate;
}

/** Builds "/login?next=..." style links while keeping the target safe. */
export function withNext(path: string, next: string | null | undefined): string {
  const safeNext = safeRedirectPath(next, '');
  return safeNext ? `${path}?next=${encodeURIComponent(safeNext)}` : path;
}
