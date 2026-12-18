import type { Session } from '@supabase/supabase-js';
import { appUrl } from '@/lib/env';
import { raise } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { LoginValues, RegisterValues } from '@/schemas/auth';
import { safeRedirectPath } from '@/utils/redirect';

export interface SignUpResult {
  /** False when email confirmation is required before the user can sign in. */
  signedIn: boolean;
}

export async function signIn({ email, password }: LoginValues): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) raise(error);
  return data.session;
}

export async function signUp(values: RegisterValues, next: string | null): Promise<SignUpResult> {
  const redirectPath = safeRedirectPath(next, '/onboarding');
  const { data, error } = await supabase.auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { display_name: values.displayName },
      emailRedirectTo: `${appUrl}${redirectPath}`,
    },
  });
  if (error) raise(error);
  return { signedIn: data.session !== null };
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) raise(error);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/reset-password`,
  });
  if (error) raise(error);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) raise(error);
}
