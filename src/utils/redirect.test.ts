import { describe, expect, it } from 'vitest';
import { safeRedirectPath, withNext } from '@/utils/redirect';

describe('safeRedirectPath', () => {
  it('allows in-app paths', () => {
    expect(safeRedirectPath('/app/settings')).toBe('/app/settings');
    expect(safeRedirectPath('/join/abc?x=1')).toBe('/join/abc?x=1');
  });

  it('blocks open redirects and falls back', () => {
    expect(safeRedirectPath('https://evil.example')).toBe('/app');
    expect(safeRedirectPath('//evil.example')).toBe('/app');
    expect(safeRedirectPath('/\\evil.example')).toBe('/app');
    expect(safeRedirectPath('javascript:alert(1)')).toBe('/app');
    expect(safeRedirectPath('/app\n/evil')).toBe('/app');
  });

  it('uses the fallback for empty values', () => {
    expect(safeRedirectPath(null, '/onboarding')).toBe('/onboarding');
    expect(safeRedirectPath('', '/onboarding')).toBe('/onboarding');
  });
});

describe('withNext', () => {
  it('appends an encoded next parameter for safe paths only', () => {
    expect(withNext('/login', '/join/a b')).toBe('/login?next=%2Fjoin%2Fa%20b');
    expect(withNext('/login', 'https://evil.example')).toBe('/login');
    expect(withNext('/login', null)).toBe('/login');
  });
});
