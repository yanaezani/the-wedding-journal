import { createContext } from 'react';
import type { Workspace } from '@/types/domain';

/** Provided by <RequireWedding>, so pages inside /app can rely on a loaded workspace. */
export const WorkspaceContext = createContext<Workspace | null>(null);
