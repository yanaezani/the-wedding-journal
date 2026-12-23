import { useState } from 'react';

/**
 * Tracks which record (if any) is being created, edited or deleted on a CRUD page.
 * `editing` is 'new' for a create dialog, the record for an edit dialog, or null.
 */
export function useEditorState<T>() {
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  return {
    editing,
    deleting,
    openCreate: () => {
      setEditing('new');
    },
    openEdit: (record: T) => {
      setEditing(record);
    },
    openDelete: (record: T) => {
      setDeleting(record);
    },
    closeEditor: () => {
      setEditing(null);
    },
    closeDelete: () => {
      setDeleting(null);
    },
  };
}
