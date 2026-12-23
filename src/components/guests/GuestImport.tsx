import { useId, useState, type ChangeEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormActions } from '@/components/ui/FormFields';
import { SIDE_LABELS } from '@/constants/labels';
import { getErrorMessage } from '@/lib/errors';
import type { GuestInput } from '@/schemas/guest';
import { MAX_IMPORT_ROWS, parseGuestCsv, type GuestImportResult } from '@/utils/guestCsv';

const MAX_FILE_BYTES = 1024 * 1024;
const PREVIEW_ROWS = 8;

interface GuestImportProps {
  onImport: (guests: GuestInput[]) => Promise<void>;
  onCancel: () => void;
}

/** CSV import with a preview and per-line errors. Nothing is saved until the user confirms. */
export function GuestImport({ onImport, onCancel }: GuestImportProps) {
  const inputId = useId();
  const [result, setResult] = useState<GuestImportResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setResult(null);
    setFileError(null);
    setSaveError(null);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setFileError('This file is larger than 1 MB. Split it into smaller files.');
      return;
    }
    setResult(parseGuestCsv(await file.text()));
  };

  const confirm = async () => {
    if (!result || result.guests.length === 0) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await onImport(result.guests);
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink-muted">
        Use a CSV file with a <strong className="font-medium text-ink">Full name</strong> column. Optional
        columns: Phone, Email, Side, Category, Accompanying guests, RSVP, Invitation, Dietary requirements and
        Private notes. Up to {MAX_IMPORT_ROWS} guests at a time. Tip: export your list first to get a
        ready-made template.
      </p>
      <div>
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
          CSV file
        </label>
        <input
          id={inputId}
          type="file"
          accept=".csv,text/csv"
          className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-cream file:px-4 file:py-2 file:text-ink"
          onChange={(event) => void onFile(event)}
        />
      </div>
      {fileError && <Alert tone="error">{fileError}</Alert>}
      {saveError && <Alert tone="error">{saveError}</Alert>}

      {result && (
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className="text-sm">
            <strong className="font-medium">{result.guests.length}</strong> guest
            {result.guests.length === 1 ? '' : 's'} ready to import
            {result.errors.length > 0 && (
              <>
                , <strong className="font-medium text-danger">{result.errors.length}</strong> line
                {result.errors.length === 1 ? '' : 's'} skipped
              </>
            )}
            .
          </p>
          {result.guests.length > 0 && (
            <div className="relative overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <caption className="sr-only">Preview of guests to import</caption>
                <thead className="bg-cream/60 text-left text-xs text-ink-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Name
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Side
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Phone
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {result.guests.slice(0, PREVIEW_ROWS).map((guest, index) => (
                    <tr key={`${String(index)}-${guest.fullName}`}>
                      <td className="px-3 py-2">{guest.fullName}</td>
                      <td className="px-3 py-2">{SIDE_LABELS[guest.side]}</td>
                      <td className="px-3 py-2">{guest.phone || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.guests.length > PREVIEW_ROWS && (
                <p className="px-3 py-2 text-xs text-ink-muted">
                  and {result.guests.length - PREVIEW_ROWS} more
                </p>
              )}
            </div>
          )}
          {result.errors.length > 0 && (
            <ul className="max-h-40 overflow-y-auto rounded-xl bg-danger-soft/50 px-4 py-3 text-sm text-danger">
              {result.errors.slice(0, 50).map((error) => (
                <li key={error.line}>
                  Line {error.line}: {error.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <FormActions>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          isLoading={isSaving}
          disabled={!result || result.guests.length === 0}
          onClick={() => void confirm()}
        >
          Import {result && result.guests.length > 0 ? result.guests.length : ''} guests
        </Button>
      </FormActions>
    </div>
  );
}
