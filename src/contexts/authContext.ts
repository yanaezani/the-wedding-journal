import { createContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

export interface AuthState {
  session: Session | null;
  user: User | null;
  /** True until the stored session has been read on first load. */
  isLoading: boolean;
}

export const AuthContext = createContext<AuthState | null>(null);
