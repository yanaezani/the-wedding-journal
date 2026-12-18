import { useContext } from 'react';
import { WorkspaceContext } from '@/contexts/workspaceContext';
import type { Workspace } from '@/types/domain';

export function useCurrentWorkspace(): Workspace {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error('useCurrentWorkspace must be used inside <RequireWedding>');
  return workspace;
}
