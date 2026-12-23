import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormActions, SelectField, TextareaField, TextField } from '@/components/ui/FormFields';
import {
  GUEST_CATEGORY_LABELS,
  GUEST_INVITATION_STATUS_LABELS,
  RSVP_STATUS_LABELS,
  SIDE_LABELS,
  toOptions,
} from '@/constants/labels';
import { getErrorMessage } from '@/lib/errors';
import { guestSchema, type GuestFormInput, type GuestInput } from '@/schemas/guest';

interface GuestFormProps {
  defaultValues: GuestFormInput;
  submitLabel: string;
  onSubmit: (values: GuestInput) => Promise<void>;
  onCancel: () => void;
}

export function GuestForm({ defaultValues, submitLabel, onSubmit, onCancel }: GuestFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GuestFormInput, unknown, GuestInput>({ resolver: zodResolver(guestSchema), defaultValues });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      setError('root', { message: getErrorMessage(error) });
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
      <TextField
        id="guest-name"
        label="Full name"
        autoComplete="off"
        error={errors.fullName?.message}
        {...register('fullName')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="guest-phone"
          label="Phone"
          type="tel"
          inputMode="tel"
          optional
          hint="Used for the WhatsApp shortcut."
          error={errors.phone?.message}
          {...register('phone')}
        />
        <TextField
          id="guest-email"
          label="Email"
          type="email"
          optional
          error={errors.email?.message}
          {...register('email')}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="guest-side" label="Side" options={toOptions(SIDE_LABELS)} {...register('side')} />
        <SelectField
          id="guest-category"
          label="Category"
          options={toOptions(GUEST_CATEGORY_LABELS)}
          {...register('category')}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id="guest-companions"
          label="Accompanying guests"
          type="number"
          inputMode="numeric"
          min={0}
          error={errors.companions?.message}
          {...register('companions')}
        />
        <SelectField
          id="guest-rsvp"
          label="RSVP"
          options={toOptions(RSVP_STATUS_LABELS)}
          {...register('rsvpStatus')}
        />
        <SelectField
          id="guest-invitation"
          label="Invitation"
          options={toOptions(GUEST_INVITATION_STATUS_LABELS)}
          {...register('invitationStatus')}
        />
      </div>
      <TextField
        id="guest-dietary"
        label="Dietary requirements"
        optional
        error={errors.dietaryRequirements?.message}
        {...register('dietaryRequirements')}
      />
      <TextareaField
        id="guest-notes"
        label="Private notes"
        optional
        hint="Only the two of you can see this."
        error={errors.privateNotes?.message}
        {...register('privateNotes')}
      />
      <FormActions>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </FormActions>
    </form>
  );
}
