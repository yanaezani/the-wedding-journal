import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormActions, MoneyField, SelectField, TextareaField, TextField } from '@/components/ui/FormFields';
import { EVENT_CATEGORY_LABELS, EVENT_STATUS_LABELS, toOptions } from '@/constants/labels';
import { getErrorMessage } from '@/lib/errors';
import { eventSchema, type EventFormInput, type EventInput } from '@/schemas/event';

interface EventFormProps {
  defaultValues: EventFormInput;
  submitLabel: string;
  onSubmit: (values: EventInput) => Promise<void>;
  onCancel: () => void;
}

export function EventForm({ defaultValues, submitLabel, onSubmit, onCancel }: EventFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EventFormInput, unknown, EventInput>({ resolver: zodResolver(eventSchema), defaultValues });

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
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="event-name" label="Event name" error={errors.name?.message} {...register('name')} />
        <SelectField
          id="event-category"
          label="Type"
          options={toOptions(EVENT_CATEGORY_LABELS)}
          error={errors.category?.message}
          {...register('category')}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id="event-date"
          label="Date"
          type="date"
          optional
          error={errors.eventDate?.message}
          {...register('eventDate')}
        />
        <TextField
          id="event-start"
          label="Start time"
          type="time"
          optional
          error={errors.startTime?.message}
          {...register('startTime')}
        />
        <TextField
          id="event-end"
          label="End time"
          type="time"
          optional
          error={errors.endTime?.message}
          {...register('endTime')}
        />
      </div>
      <TextField
        id="event-venue"
        label="Venue"
        optional
        error={errors.venue?.message}
        {...register('venue')}
      />
      <TextareaField
        id="event-address"
        label="Full address"
        optional
        rows={2}
        error={errors.address?.message}
        {...register('address')}
      />
      <TextField
        id="event-maps"
        label="Google Maps link"
        optional
        type="url"
        inputMode="url"
        placeholder="https://maps.app.goo.gl/…"
        error={errors.mapsUrl?.message}
        {...register('mapsUrl')}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id="event-guests"
          label="Expected guests"
          optional
          inputMode="numeric"
          error={errors.expectedGuests?.message}
          {...register('expectedGuests')}
        />
        <MoneyField
          id="event-budget"
          label="Estimated budget (RM)"
          optional
          error={errors.estimatedBudget?.message}
          {...register('estimatedBudget')}
        />
        <SelectField
          id="event-status"
          label="Status"
          options={toOptions(EVENT_STATUS_LABELS)}
          error={errors.status?.message}
          {...register('status')}
        />
      </div>
      <TextareaField
        id="event-description"
        label="Description"
        optional
        error={errors.description?.message}
        {...register('description')}
      />
      <TextareaField
        id="event-notes"
        label="Private notes"
        optional
        hint="Only the two of you can see these, even if the event is published."
        error={errors.privateNotes?.message}
        {...register('privateNotes')}
      />
      <Checkbox
        id="event-public"
        label="Show on the public invitation"
        description="Guests will see the name, date, time, venue, address, map link and description."
        {...register('isPublic')}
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
