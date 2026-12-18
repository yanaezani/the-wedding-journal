import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import { AuthContext, type AuthState } from '@/contexts/authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({
    session: null,
    user: null,
    isLoading: true,
  });

  useEffect(() => {
    const applySession = (session: Session | null) => {
      setState({ session, user: session?.user ?? null, isLoading: false });
    };

    void supabase.auth.getSession().then(({ data }) => {
      applySession(data.session);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        // Never keep one person's wedding data in memory after sign-out.
        queryClient.clear();
      }
      applySession(session);
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [queryClient]);

  return <AuthContext value={state}>{children}</AuthContext>;
}
