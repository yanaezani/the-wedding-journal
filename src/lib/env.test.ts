import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/lib/env';

const validEnv = {
  VITE_SUPABASE_URL: 'https://example.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'anon',
  VITE_APP_URL: 'https://journal.example',
};

describe('parseEnv', () => {
  it('parses valid configuration and defaults invite emails to off', () => {
    expect(parseEnv(validEnv)).toEqual({ ...validEnv, VITE_ENABLE_INVITE_EMAILS: false });
  });

  it('parses the invite email flag', () => {
    expect(parseEnv({ ...validEnv, VITE_ENABLE_INVITE_EMAILS: 'true' }).VITE_ENABLE_INVITE_EMAILS).toBe(true);
  });

  it('names missing variables without echoing values', () => {
    expect(() => parseEnv({ VITE_SUPABASE_ANON_KEY: 'secret-value' })).toThrow(/VITE_SUPABASE_URL/);
    expect(() => parseEnv({ VITE_SUPABASE_ANON_KEY: 'secret-value' })).not.toThrow(/secret-value/);
  });
});
