import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';
import type { Database } from '@/types/database';

/**
 * Browser Supabase client. Uses the public anon key only; every request is
 * authorised by Row Level Security in the database.
 *
 * The implicit flow is used (not PKCE) so that confirmation and invitation
 * links still work when opened on a different device from the one used to sign up.
 */
export const supabase = createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'implicit',
  },
});
